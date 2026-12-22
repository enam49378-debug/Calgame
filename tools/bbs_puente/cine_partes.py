"""Caída Libre (Javi, despierto 3) en PARTES de 5 a 8 segundos para animarlas a mano en BBS.

En BBS solo se tocan las poses (brazos, piernas, cabeza, cuerpo): el recorrido por el escenario, los giros del
personaje entero y la cámara los pone el código del juego. Cada parte es una película con:
  Javi, Victima                 los que se animan: pocos keyframes hermite (las poses clave de ahora), repartidos en pistas como anima el usuario:
                                pose = cabeza · pose_overlay = torso · pose_overlay0 = los dos brazos · pose_overlay1 = las dos piernas ·
                                pose_overlay2 = giro del cuerpo entero (volteretas, acostado, agachado)
  GUIA Javi, GUIA Victima       la animación actual completa, semitransparente y apagada (se prende si hace falta)
  cámara                        la misma del juego
El recorrido (x, y, z, yaw) ya viene puesto para ver a los dos donde van, pero lo que se cambie ahí NO pasa al juego.

Uso (desde la carpeta del juego):
  python tools/bbs_puente/cine_partes.py crear [N ...] [--forzar]   crea las películas (las que existen no se tocan sin --forzar)
  python tools/bbs_puente/cine_partes.py traer [N ...]              mete en el juego las partes que cambiaste (sin N: todas las cambiadas)
  python tools/bbs_puente/cine_partes.py quitar N ...               vuelve esa parte a la animación de antes
  python tools/bbs_puente/cine_partes.py estado                     qué partes hay y cuáles están hechas

Qué hace `traer`:
  - compara la película con la que se creó: donde no tocaste nada queda la animación original tal cual;
  - si cambiaste los pies o el cuerpo, los apoya en el piso (misma regla que tools/bbs_a_clip.py);
  - si el principio o el final no pega con la parte de al lado, lo une en 0.15 s;
  - la mano de la lanza (sx, sy, sz) queda como estaba.
Lo importado se guarda en blender/javi_caida_libre/partes_bbs/ y se vuelve a poner solo cuando se exporta de nuevo desde Blender.
"""
import copy
import json
import math
import os
import re
import shutil
import subprocess
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.dirname(HERE))
import bbs_interp as BI  # noqa: E402
import bbsdata  # noqa: E402
import conversion as CV  # noqa: E402
from a_bbs import JUEGO, PELICULAS, PLANTILLA, preparar_actor, textura_de  # noqa: E402
from bbsdata import B, D, F, I, L, M, S  # noqa: E402

CARPETA = os.path.join(PELICULAS, 'Javi', 'Ulti Caida Libre')
DATOS = os.path.join(JUEGO, 'blender', 'javi_caida_libre', 'partes_bbs')
CLIPS = os.path.join(JUEGO, 'personajes', 'javi', 'Skills', 'Animation', 'Caída Libre')
CINE = os.path.join(JUEGO, 'personajes', 'javi', 'Skills', 'Cinematicas', 'caida_libre.json')
ACTORES = {'javi': ('Javi', 'cine_edificio'), 'victima': ('Victima', 'cine_vic_edificio')}
# (número, nombre, desde, hasta): los límites caen en cortes de cámara
PARTES = [(1, 'Mapa y caida del cielo', 0.0, 7.65), (2, 'Pelea en el piso 22', 7.65, 13.1), (3, 'Hueco y piso 15', 13.1, 18.5),
          (4, 'Giro, ventana y auto', 18.5, 23.35), (5, 'Portales y final', 23.35, None)]
TPS, HZ, PX = 20.0, 60.0, 16.0
FH = 4.2
TOL_GRADOS, TOL_PX, TOL_HUESO = 13.0, 1.3, 7.0         # cuánto pueden separarse las poses clave (hermite) de la animación completa
POR_SEGUNDO, SEPARAR = 4.0, 2         # como mucho tantas poses clave por segundo, a no menos de tantos ticks: lo demás lo cuenta la GUIA
JUNTA = .15
ORDER = CV.ORDER
# en qué pista va cada parte del cuerpo (el orden con el que anima el usuario): (pista, huesos, nombre que se ve en BBS, color)
PISTAS = [('pose', ['head'], 'Cabeza', 0xFF5AD2), ('pose_overlay', ['low_body'], 'Torso', 0xFFB020),
          ('pose_overlay0', ['right_arm', 'left_arm'], 'Brazos', 0xFF4040), ('pose_overlay1', ['right_leg', 'left_leg'], 'Piernas', 0x40A0FF),
          ('pose_overlay2', ['anchor'], 'Cuerpo entero (giros)', 0xC8C8C8)]


# ============================================================================= datos del juego
def leer(p):
    return json.load(open(p, encoding='utf-8'))


def base(clip):
    """la animación sin las partes de BBS (se copia la primera vez y cada vez que se exporta desde Blender)"""
    p = os.path.join(DATOS, 'base', clip + '.json')
    if not os.path.isfile(p):
        os.makedirs(os.path.dirname(p), exist_ok=True)
        shutil.copyfile(os.path.join(CLIPS, clip + '.json'), p)
    return leer(p)


def ruta_en(cine, quien, ts):
    """recorrido del código en los tiempos ts: (espacio 'm'/'s', x, y, z, yaw)"""
    r, T = cine['raiz'][quien], np.array(cine['t'])
    P = np.array(r['p']).reshape(-1, 4)
    P[:, 3] = np.unwrap(P[:, 3])
    e = r['e']
    i = np.clip(np.searchsorted(T, ts, 'right') - 1, 0, len(T) - 1)
    j = np.minimum(i + 1, len(T) - 1)
    u = np.where(T[j] > T[i], (ts - T[i]) / np.maximum(T[j] - T[i], 1e-9), 0.0)
    igual = np.array([e[a] == e[b] for a, b in zip(i, j)])
    u = np.where(igual, u, 0.0)[:, None]
    return np.array([e[a] for a in i]), P[i] + (P[j] - P[i]) * u


def mas_bajo(v):
    """altura (px) del punto más bajo del modelo respecto de la raíz (igual que lowest() de bbs_a_clip.py)"""
    g = lambda k, d=0.0: v.get(k, d)
    R3 = CV.rot_xyz_three
    Ri = R3([g('ix'), g('iy'), g('iz')]); Pi = np.array([g('bx'), 16 + g('by'), g('bz')])
    Rt = Ri @ R3([g('tx'), g('ty'), g('tz')])
    Pt = Pi + Ri @ np.array([g('tpx'), -4 + g('tpy'), g('tpz')])
    cajas = [(Pt, Rt, (8, 12, 4), 6), (Pt + Rt @ np.array([g('hpx'), 12 + g('hpy'), g('hpz')]), Rt @ R3([g('hx'), g('hy'), g('hz')]), (8, 8, 8), 4)]
    for sg, p in ((-1, 'ar'), (1, 'al')):
        cajas.append((Pt + Rt @ np.array([sg * 6 + g(p + 'px'), 10 + g(p + 'py'), g(p + 'pz')]), Rt @ R3([g(p + 'x'), g(p + 'y'), g(p + 'z')]), (4, 12, 4), -4))
    for sg, p in ((-1, 'lr'), (1, 'll')):
        cajas.append((Pi + Ri @ np.array([sg * 2 + g(p + 'px'), -4 + g(p + 'py'), g(p + 'pz')]), Ri @ R3([g(p + 'x'), g(p + 'y'), g(p + 'z')]), (4, 12, 4), -6))
    lo = 1e9
    for P, R, (w, h, d), cy in cajas:
        lo = min(lo, P[1] + R[1, 1] * cy - abs(R[1, 0]) * w / 2 - abs(R[1, 1]) * h / 2 - abs(R[1, 2]) * d / 2)
    return lo


def pisos(m, dur):
    """en qué momentos hay piso abajo de cada uno, y a qué altura (bloques)"""
    F22, F19, F15 = 22 * FH, 19 * FH, 15 * FH
    return {'javi': [(0, m['cutIn'], 0.0), (m['choque22'], m['salto'] + .2, F22), (m['l15'], m['back'], F15), (m['back'], dur + 1, 0.0)],
            'victima': [(0, m['hueco'], 0.0), (m['choque22'], m['h1'] + .05, F22), (m['l19'], m['h2'] - .08, F19), (m['l15'], m['vidrio'], F15), (m['cae2'], dur + 1, 0.0)]}


class Escena:
    """todo lo que hace falta saber de la cinemática, muestreado a 60 por segundo"""

    def __init__(self):
        self.cine = leer(CINE)
        self.m, self.dur = self.cine['marcas'], self.cine['dur']
        self.clip = {q: base(c) for q, (_, c) in ACTORES.items()}
        self.t = np.array([r[0] for r in self.clip['javi']['samples']])
        P = pisos(self.m, self.dur)
        self.esp, self.raiz, self.ent, self.piso, self.val = {}, {}, {}, {}, {}
        for q in ACTORES:
            c = self.clip[q]
            tq = np.array([r[0] for r in c['samples']]); A = np.array([r[1:] for r in c['samples']], float)
            A = np.stack([np.interp(self.t, tq, A[:, i]) for i in range(A.shape[1])], 1)
            self.val[q] = [dict(zip(c['channels'], f)) for f in A.tolist()]
            self.esp[q], self.raiz[q] = ruta_en(self.cine, q, self.t)
            low = np.array([mas_bajo(v) for v in self.val[q]]) / PX + self.raiz[q][:, 1]
            piso = np.full(len(self.t), np.nan)
            for a, b, y in P[q]:
                piso[(self.t >= a - 1e-6) & (self.t < b)] = y
            # apoyado: la altura del personaje es la del piso y el agacharse queda en la pose (como en cualquier película)
            d = np.abs(low - np.nan_to_num(piso, nan=1e6)) * PX
            c_ = np.where(np.isnan(piso), 0.0, np.clip(1 - (d - 1.5) / 4, 0, 1))
            n = 3
            s = np.convolve(np.pad(c_, n, 'edge'), np.ones(2 * n + 1) / (2 * n + 1), 'valid')
            s = np.where(np.isnan(piso), 0.0, s)
            y = self.raiz[q][:, 1]
            self.piso[q], self.ent[q] = piso, np.where(np.isnan(piso), y, s * np.nan_to_num(piso) + (1 - s) * y)
        self._bases()

    def en(self, a, t):
        return float(np.interp(t, self.t, a))

    def _bases(self):
        """altura que se le resta a todo (los dos y la cámara) en BBS: el piso donde pelean queda a ras del suelo del mundo y las
        caídas largas pasan en el lugar. Solo cambia de golpe en un corte de cámara, así el encuadre es siempre el del juego"""
        m, t = self.m, self.t
        F22, F19, F15 = 22 * FH, 19 * FH, 15 * FH
        vy = self.raiz['victima'][:, 1]
        auto = self.en(vy, 24.0) + mas_bajo(self.val['victima'][int(np.searchsorted(t, 24.0))]) / PX
        T, C = np.array(self.cine['t']), np.array(self.cine['cam']['p']).reshape(-1, 8)
        cortes = list(self.cine['cortes'])
        self.base = np.zeros(len(t))
        for a, z in zip(cortes, cortes[1:] + [1e9]):
            k = (t >= a - 1e-6) & (t < z - 1e-6); c = (T >= a - 1e-6) & (T < z - 1e-6)
            if not k.any():
                continue
            aire = self.esp['victima'][k][0] == 's' and a < m['choque22'] and z < m['choque22'] or m['hueco'] <= a < m['cutIn'] - .01
            if aire:
                b = vy[k] - 2.0 if a >= m['cutIn'] - .01 else np.zeros(k.sum())
                hay = min([(np.interp(T[c], t[k], b) * -1 + C[c, 1]).min()] + [(self.ent[q][k] - b).min() for q in ACTORES])
                b = b - max(0.0, .4 - hay)              # que ni ellos ni la cámara queden bajo tierra
            elif self.esp['victima'][k][0] == 'm':
                b = 0.0
            elif z <= m['h2'] + .1:
                b = F22 if z <= m['h1'] + .1 else F19
            elif a < m['l15'] - .05:
                b = vy[k] - (self.en(vy, m['h2']) - F19) + (t[k] - a) / (z - a) * (self.en(vy, m['h2']) - F19 - self.en(vy, m['l15']) + F15)
            else:
                b = F15 if a < m['vidrio'] + .1 else auto
            self.base[k] = b
        self.cortes = cortes

    def corrimiento(self, t0, t1):
        """x, z que se restan en cada espacio para que todo pase cerca del mismo lugar y sin saltos al cambiar de mapa"""
        k = np.where((self.t >= t0 - 1e-6) & (self.t <= t1 + 1e-6))[0]
        e = self.esp['javi'][k]
        cen = (self.raiz['javi'][k[0]][[0, 2]] + self.raiz['victima'][k[0]][[0, 2]]) / 2
        if t0 > 20:
            cen = self.raiz['javi'][k[0]][[0, 2]]
        ref = {e[0]: cen}
        for a, b in zip(k[:-1], k[1:]):
            ea, eb = self.esp['javi'][a], self.esp['javi'][b]
            if ea != eb and eb not in ref:
                q = 'victima' if self.t[b] < 10 else 'javi'
                ref[eb] = self.raiz[q][b][[0, 2]] - self.raiz[q][a][[0, 2]] + ref[ea]
        return ref


# ============================================================================= poses clave
def _rama(r, prev):
    """el mismo giro ZYX escrito lo más cerca posible del cuadro anterior (sin saltos de 180 ni de 360)"""
    if prev is None:
        return list(r)
    mejor, dm = None, 1e18
    for c in (r, [r[0] + math.pi, math.pi - r[1], r[2] + math.pi]):
        u = [p + (x - p + math.pi) % (2 * math.pi) - math.pi for x, p in zip(c, prev)]
        d = sum((x - p) ** 2 for x, p in zip(u, prev))
        if d < dm:
            mejor, dm = u, d
    return mejor


def vectores(vals, dy):
    """valores del clip -> matriz (cuadros x 63) con r, t, s de cada hueso de BBS. dy = px que se pasan de la raíz a la pose"""
    out, prev = [], {}
    for v, d in zip(vals, dy):
        w = dict(v); w['by'] = w.get('by', 0.0) + d
        p = CV.row_to_pose(w); fila = []
        for b in ORDER:
            r, t, s = p[b]
            r = prev[b] = _rama(r, prev.get(b))
            fila += list(r) + list(t) + list(s)
        out.append(fila)
    return np.array(out)


def _mats(r):
    """ángulos ZYX (n,3) -> matrices (n,3,3)"""
    a, b, c = r[:, 0], r[:, 1], r[:, 2]
    ca, sa, cb, sb, cc, sc = np.cos(a), np.sin(a), np.cos(b), np.sin(b), np.cos(c), np.sin(c)
    return np.stack([np.stack([cc * cb, cc * sb * sa - sc * ca, cc * sb * ca + sc * sa], 1),
                     np.stack([sc * cb, sc * sb * sa + cc * ca, sc * sb * ca - cc * sa], 1),
                     np.stack([-sb, cb * sa, cb * ca], 1)], 1)


def evaluar(ticks, V, x):
    """pista hermite de BBS en los ticks x"""
    K = np.array(ticks, float); n = len(K)
    i = np.clip(np.searchsorted(K, x, 'right') - 1, 0, n - 2); j = i + 1
    u = np.clip((x - K[i]) / (K[j] - K[i]), 0, 1)[:, None]
    return BI.evaluar('hermite', (0, 0, 0, 0), V[np.maximum(i - 1, 0)], V[i], V[j], V[np.minimum(i + 2, n - 1)], u)


def error(A, Bv):
    """separación entre dos animaciones, cuadro por cuadro (1 = la tolerancia)"""
    e = np.zeros(len(A))
    for k in range(A.shape[1] // 9):
        c = np.clip((np.einsum('nij,nij->n', _mats(A[:, k * 9:k * 9 + 3]), _mats(Bv[:, k * 9:k * 9 + 3])) - 1) / 2, -1, 1)
        e = np.maximum(e, np.degrees(np.arccos(c)) / TOL_GRADOS)
        e = np.maximum(e, np.abs(A[:, k * 9 + 3:k * 9 + 6] - Bv[:, k * 9 + 3:k * 9 + 6]).max(1) / TOL_PX)
    return e


def poses_clave(x, V, n_ticks):
    """las poses que más cuentan la animación (de a una, donde la curva hermite de BBS más se separa del original)"""
    en = lambda ks: np.stack([np.interp(ks, x, V[:, c]) for c in range(V.shape[1])], 1)
    medir = lambda ks: error(evaluar(ks, en(ks), x), V)
    ks, tope = [0, n_ticks], max(4, int(round(n_ticks / TPS * POR_SEGUNDO)))
    libre = lambda k: all(abs(k - a) >= SEPARAR for a in ks)
    while len(ks) < tope:
        e = medir(ks)
        e = np.convolve(np.pad(np.minimum(e, 8), 3, 'edge'), np.ones(7) / 7, 'valid')       # error de la zona, no de un cuadro suelto
        if e.max() <= 1:
            break
        for f in np.argsort(-e):
            c = [k for k in (int(round(x[f])), int(round(x[f])) - 1, int(round(x[f])) + 1) if 0 < k < n_ticks and libre(k)]
            if c:
                break
        else:
            break
        ks = min((sorted(ks + [k]) for k in c), key=lambda q: np.minimum(medir(q), 8).mean())
    for _ in range(3):                            # acomoda cada pose un tick antes o después si así cuenta mejor
        cambio = False
        for i in range(1, len(ks) - 1):
            op = [ks[:i] + [k] + ks[i + 1:] for k in (ks[i], ks[i] - 1, ks[i] + 1) if k - ks[i - 1] >= SEPARAR and ks[i + 1] - k >= SEPARAR or k == ks[i]]
            m = min(op, key=lambda q: np.minimum(medir(q), 8).mean())
            cambio |= m != ks
            ks = m
        if not cambio:
            break
    return ks, en(ks), float(np.minimum(medir(ks), 14).mean() * TOL_GRADOS)


def poses_pista(x, V, juntas, n_ticks):
    """las poses de una pista (uno o dos huesos): usa los mismos ticks que las demás (juntas) donde alcanza, y agrega propias donde se separa"""
    en = lambda ks: np.stack([np.interp(ks, x, V[:, c]) for c in range(V.shape[1])], 1)
    medir = lambda ks: error(evaluar(ks, en(ks), x), V) * (TOL_GRADOS / TOL_HUESO)
    costo = lambda ks: np.minimum(medir(ks), 12).mean()
    ks, tope = list(juntas), max(4, int(round(n_ticks / TPS * POR_SEGUNDO)))
    while len(ks) < tope + 1:
        e = medir(ks)
        if e.max() <= 1:
            break
        op = [k for f in np.argsort(-e)[:12] for k in (int(round(x[f])),) if 0 < k < n_ticks and all(abs(k - a) >= SEPARAR for a in ks)]
        if not op:
            break
        ks = min((sorted(ks + [k]) for k in set(op)), key=costo)
    while len(ks) > 2:                            # las que sobran: las que casi no cambian la curva
        base_, op = medir(ks), []
        for i in range(1, len(ks) - 1):
            q = ks[:i] + ks[i + 1:]
            e = medir(q)
            if (e <= np.maximum(1, base_ + .15)).all():
                op.append((np.minimum(e, 12).mean(), q))
        if not op:
            break
        ks = min(op, key=lambda o: o[0])[1]
    return ks, en(ks), float(np.minimum(medir(ks), 14).mean() * TOL_HUESO)


def pista_pose(ticks, V, interp, huesos=ORDER):
    kfs = []
    for tk, v in zip(ticks, V):
        h = {}
        for k, b in enumerate(huesos):
            q = [float(a) for a in v[k * 9:k * 9 + 9]]
            h[b] = M(r=L([F(a) for a in q[0:3]]), s=L([F(a) for a in q[6:9]]), visible=B(1), t=L([F(a) for a in q[3:6]]), fix=F(0.0), color=I(-1), lighting=F(0.0))
        kfs.append(M(interp=S(interp), tick=F(round(float(tk), 4)), value=M(pose=M(**h))))
    return M(keyframes=L(kfs), type=S('pose'))


def numeros(pista, ticks, vals, tol, cortes=()):
    """pista de un número con keyframes lineales, sin los que sobran"""
    kf = pista.v['keyframes'].v
    mk = D if not kf or kf[0].v['value'].t == 8 else F
    pts, sig = list(zip(ticks, vals)), set(cortes)
    keep = [0]; i = 0
    while i < len(pts) - 1:
        j = i + 1
        while j + 1 < len(pts) and j not in sig:
            k = j + 1; x0, y0 = pts[i]; x1, y1 = pts[k]
            if any(abs(y0 + (y1 - y0) * (x - x0) / max(1e-9, x1 - x0) - y) > tol for x, y in pts[i + 1:k]):
                break
            j = k
        keep.append(j); i = j
    pista.v['keyframes'] = L([M(tick=F(round(float(pts[q][0]), 4)), interp=S('linear'), value=mk(float(pts[q][1]))) for q in keep])
    return len(keep)


# ============================================================================= crear
def grados_mc(yaw):
    return -np.degrees(yaw)


def camara(E, clip, t0, t1, ref, org):
    """la cámara del juego en la pista de cámara de la película"""
    T = np.array(E.cine['t']); P = np.array(E.cine['cam']['p']).reshape(-1, 8); esp = E.cine['cam']['e']
    cortes = E.cine['cortes']
    toma = np.array([sum(c <= t + 1e-6 for c in cortes) for t in T])
    k = [i for i in range(len(T)) if t0 - .045 <= T[i] <= t1 + .045]
    filas, marcas = [], []
    yaw_prev = None
    for i in k:
        x, y, z, qx, qy, qz, qw, fov = P[i]
        f = min(len(E.t) - 1, int(np.searchsorted(E.t, T[i] - 1e-4)))
        y -= E.base[f]
        R = np.array([[1 - 2 * (qy * qy + qz * qz), 2 * (qx * qy - qz * qw), 2 * (qx * qz + qy * qw)],
                      [2 * (qx * qy + qz * qw), 1 - 2 * (qx * qx + qz * qz), 2 * (qy * qz - qx * qw)],
                      [2 * (qx * qz - qy * qw), 2 * (qy * qz + qx * qw), 1 - 2 * (qx * qx + qy * qy)]])
        d = -R[:, 2]
        yaw = math.degrees(math.atan2(-d[0], d[2])); pit = -math.degrees(math.asin(max(-1, min(1, d[1]))))
        der = np.cross(d, [0, 1, 0]); der /= max(1e-9, np.linalg.norm(der)); arr = np.cross(der, d)
        roll = math.degrees(math.atan2(float(R[:, 0] @ arr), float(R[:, 0] @ der)))
        yaw += 180.0                               # BBS guarda la cámara con el giro al revés que Minecraft
        if yaw_prev is not None:
            yaw = yaw_prev + (yaw - yaw_prev + 180) % 360 - 180
        yaw_prev = yaw
        e = esp[i]
        fila = [x - ref[e][0] + org[0], max(y, .15) + org[1], z - ref[e][1] + org[2], yaw, pit, roll, fov]
        tk = max(0.0, (T[i] - t0) * TPS)
        if filas and toma[i] != toma[k[k.index(i) - 1]]:
            marcas += [len(filas)]; filas.append([max(filas[-1][0], tk - .02)] + filas[-1][1:]); marcas += [len(filas)]
        filas.append([tk] + fila)
    A = np.array(filas)
    v = clip.v
    for c, nom in enumerate(('x', 'y', 'z', 'yaw', 'pitch', 'roll', 'fov')):
        numeros(v[nom], A[:, 0], A[:, c + 1], .01 if c < 3 else .25, marcas)
    v['tick'], v['duration'], v['title'] = I(0), I(int(math.ceil((t1 - t0) * TPS))), S('Camara del juego')


def crear(cuales, forzar):
    E = Escena()
    plantilla, _ = bbsdata.read(PLANTILLA)
    man = manifiesto()
    os.makedirs(CARPETA, exist_ok=True); os.makedirs(os.path.join(DATOS, 'original'), exist_ok=True)
    pieles = {'javi': textura_de('javi'), 'victima': textura_de('randi')}
    for n, nombre, t0, t1 in PARTES:
        if cuales and n not in cuales:
            continue
        t1 = t1 if t1 is not None else math.floor(E.dur * TPS) / TPS
        arch = 'Parte %d - %s' % (n, nombre)
        destino = os.path.join(CARPETA, arch + '.dat')
        og = os.path.join(DATOS, 'original', 'parte_%d.dat' % n)
        intacta = os.path.isfile(og) and os.path.exists(destino) and open(og, 'rb').read() == open(destino, 'rb').read()
        if os.path.exists(destino) and not forzar and not intacta:
            print('%s: ya existe, no la toco (con --forzar se rehace y se pierde lo que animaste ahí)' % arch); continue
        film = copy.deepcopy(plantilla)
        molde = film.v['replays'].v[0]
        kf = molde.v['keyframes'].v
        org = [kf[c].v['keyframes'].v[0].v['value'].v for c in ('x', 'y', 'z')]
        ref = E.corrimiento(t0, t1)
        nt = int(round((t1 - t0) * TPS))
        k = np.where((E.t >= t0 - 1e-6) & (E.t <= t1 + 1e-6))[0]
        x = (E.t[k] - t0) * TPS
        editables, guias, info = [], [], []
        for q, (etiqueta, _) in ACTORES.items():
            dy = (E.raiz[q][k, 1] - E.ent[q][k]) * PX
            V = vectores([E.val[q][i] for i in k], dy)
            juntas, _, _ = poses_clave(x, V, nt)
            pistas, cuenta = {}, []
            for pista, huesos, _, _ in PISTAS:
                cols = [ORDER.index(h) * 9 + c for h in huesos for c in range(9)]
                ks, vk, dif = poses_pista(x, V[:, cols], juntas, nt)
                pistas[pista] = pista_pose(ks, vk, 'hermite', huesos); cuenta.append((len(ks), dif))
            info.append('%s %s keyframes por pista (~%.0f° de la guía)' % (etiqueta, '/'.join(str(a) for a, _ in cuenta), np.mean([d for _, d in cuenta])))
            for guia in (False, True):
                rp = preparar_actor(molde, ('GUIA ' if guia else '') + etiqueta, pieles[q], [], 0, 0, 0, 0, q == 'javi')
                if guia:
                    dens = CV._reduce(list(x), [list(f) for f in V])
                    rp.v['properties'] = M(pose=pista_pose(x[dens], V[dens], 'linear'))
                    rp.v['enabled'] = B(0); rp.v['form'].v['color'] = I(0x70FFFFFF)
                else:
                    rp.v['properties'] = M(**pistas)
                    rp.v['custom_sheet_titles'] = M(**{pi: S(nom) for pi, _, nom, _ in PISTAS})
                    rp.v['sheet_colors'] = M(**{pi: I(col) for pi, _, _, col in PISTAS})
                P = E.raiz[q][k]
                rx = np.array([ref[e][0] for e in E.esp[q][k]]); rz = np.array([ref[e][1] for e in E.esp[q][k]])
                pos = {'x': P[:, 0] - rx + org[0], 'y': E.ent[q][k] - E.base[k] + org[1], 'z': P[:, 2] - rz + org[2]}
                yaw = grados_mc(P[:, 3]); yaw = yaw - 360 * round((yaw[0]) / 360)
                salto = [i for i in range(1, len(k)) if E.esp[q][k[i]] != E.esp[q][k[i - 1]] or abs(E.base[k[i]] - E.base[k[i - 1]]) > .5 and any(E.t[k[i - 1]] < c - 1e-6 <= E.t[k[i]] for c in E.cortes)]
                corte = sorted(set(salto) | {i - 1 for i in salto})
                for c, val in pos.items():
                    numeros(rp.v['keyframes'].v[c], x, val, .012, corte)
                for c in ('yaw', 'headYaw', 'bodyYaw'):
                    numeros(rp.v['keyframes'].v[c], x, yaw, .6, corte)
                (guias if guia else editables).append(rp)
        film.v['replays'] = L(editables + guias)
        cam = film.v['camera'].v[0]
        camara(E, cam, t0, t1, ref, org)
        film.v['camera'] = L([cam])
        film.v['description'] = S('caida_libre|%d|%.4f|%.4f' % (n, t0, t1))
        bbsdata.write(destino, film)
        shutil.copyfile(destino, os.path.join(DATOS, 'original', 'parte_%d.dat' % n))
        man[str(n)] = {'pelicula': arch, 't0': t0, 't1': t1, 'dur': E.dur}
        guardar_manifiesto(man)
        print('%s: %.1f s (del segundo %.2f al %.2f) · %s' % (arch, t1 - t0, t0, t1, ' · '.join(info)))
    print('carpeta en BBS: CalFight/Javi/Ulti Caida Libre')


# ============================================================================= traer
def manifiesto():
    p = os.path.join(DATOS, 'partes.json')
    return leer(p) if os.path.isfile(p) else {}


def guardar_manifiesto(m):
    os.makedirs(DATOS, exist_ok=True)
    json.dump(m, open(os.path.join(DATOS, 'partes.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


def actor_de(film, etiqueta, i):
    rps = film.v['replays'].v
    for j, r in enumerate(rps):
        if r.v.get('label') is not None and r.v['label'].v.strip().lower() == etiqueta.lower():
            return j
    return i if i < len(rps) else None


def convertir(dat, j):
    """un actor de la película -> (tiempos, [valores del clip]) con el conversor de siempre, sin su recorrido"""
    tmp = os.path.join(DATOS, '_tmp'); os.makedirs(tmp, exist_ok=True)
    sal, ruta = os.path.join(tmp, 'clip.json'), os.path.join(tmp, 'ruta.json')
    if os.path.exists(sal):
        os.remove(sal)
    r = subprocess.run([sys.executable, os.path.join(JUEGO, 'tools', 'bbs_a_clip.py'), dat, sal, 'once', 'replay=%d' % j, 'ruta=' + ruta, '--sin-suelo'],
                       capture_output=True, text=True, encoding='utf-8', errors='replace', cwd=JUEGO, env=dict(os.environ, PYTHONIOENCODING='utf-8'))
    if r.returncode or not os.path.isfile(sal):
        raise SystemExit('no se pudo leer la película:\n' + (r.stderr or r.stdout)[-900:])
    c = leer(sal)
    shutil.rmtree(tmp, ignore_errors=True)
    return np.array([f[0] for f in c['samples']]), c['channels'], np.array([f[1:] for f in c['samples']], float), [ln for ln in r.stdout.splitlines() if ln.startswith('AVISO') and 'cámara' not in ln]


HUESOS = [('ix', 'iy', 'iz')] + [CV.ROT[b] for b in CV.BONES]
GIROS = {c for h in HUESOS for c in h}
ESCALAS = ('hscx', 'hscy', 'hscz', 'tscx', 'tscy', 'tscz', 'als', 'ars', 'lls', 'lrs')


def normal(c):
    """valor de un canal que el clip no trae: las escalas valen 1"""
    return 1.0 if c in ESCALAS else 0.0


def quat(M3):
    t = M3[0, 0] + M3[1, 1] + M3[2, 2]
    K = np.array([[M3[0, 0] - M3[1, 1] - M3[2, 2], 0, 0, 0], [M3[0, 1] + M3[1, 0], M3[1, 1] - M3[0, 0] - M3[2, 2], 0, 0],
                  [M3[0, 2] + M3[2, 0], M3[1, 2] + M3[2, 1], M3[2, 2] - M3[0, 0] - M3[1, 1], 0], [M3[2, 1] - M3[1, 2], M3[0, 2] - M3[2, 0], M3[1, 0] - M3[0, 1], t]]) / 3
    w, v = np.linalg.eigh(K)
    return v[:, -1]


def mezclar(a, b, u):
    """pose entre a y b (giros por el camino corto)"""
    if u <= 0:
        return dict(a)
    if u >= 1:
        return dict(b)
    o = {c: a.get(c, normal(c)) + (b.get(c, normal(c)) - a.get(c, normal(c))) * u for c in set(a) | set(b) if c not in GIROS}
    for h in HUESOS:
        qa, qb = (quat(CV.rot_xyz_three([p.get(c, 0.0) for c in h])) for p in (a, b))
        d = float(qa @ qb)
        if d < 0:
            qb, d = -qb, -d
        if d > .9995:
            q = qa + (qb - qa) * u
        else:
            w = math.acos(d); q = (math.sin((1 - u) * w) * qa + math.sin(u * w) * qb) / math.sin(w)
        x, y, z, w = q / np.linalg.norm(q)
        s = max(-1.0, min(1.0, 2 * (x * z + y * w)))
        o[h[0]], o[h[1]], o[h[2]] = math.atan2(-2 * (y * z - x * w), 1 - 2 * (x * x + y * y)), math.asin(s), math.atan2(-2 * (x * y - z * w), 1 - 2 * (y * y + z * z))
    return o


def separacion(a, b):
    """(grados, px) entre dos poses del clip"""
    g = 0.0
    for h in HUESOS:
        Ra, Rb = (CV.rot_xyz_three([p.get(c, 0.0) for c in h]) for p in (a, b))
        g = max(g, math.degrees(math.acos(max(-1.0, min(1.0, (float(np.sum(Ra * Rb)) - 1) / 2)))))
    return g, max([abs(a.get(c, normal(c)) - b.get(c, normal(c))) * (8 if c in ESCALAS else 1) for c in set(a) | set(b) if c not in GIROS and c not in ('sx', 'sy', 'sz')] or [0.0])


def importar(E, n, info, q, dat, j, orig, jo):
    """la parte n de un actor -> guarda partes_bbs/hechas/parte_n_q.json"""
    t0, t1 = info['t0'], info['t1']
    k = np.where((E.t >= t0 - 1e-6) & (E.t <= t1 + 1e-6))[0]
    x = E.t[k] - t0

    def leer_en(d, i):
        ts, ch, A, av = convertir(d, i)
        return [dict(zip(ch, f)) for f in np.stack([np.interp(x, ts, A[:, c]) for c in range(len(ch))], 1).tolist()], av
    mio, avisos = leer_en(dat, j)
    viejo, _ = leer_en(orig, jo)
    toque = np.array([(lambda s: s[0] > .4 or s[1] > .06)(separacion(a, b)) for a, b in zip(mio, viejo)])
    if not toque.any():
        return None
    peso = np.convolve(np.pad(toque.astype(float), 6, 'edge'), np.ones(13), 'valid') > 0
    peso = np.convolve(np.pad(peso.astype(float), 4, 'edge'), np.ones(9) / 9, 'valid')
    peso[toque] = 1.0
    # piso: que no se hunda (más que en la animación de antes: hay momentos en que atraviesa el suelo) ni flote
    ent, piso = E.ent[q][k], E.piso[q][k]
    antes = np.array([mas_bajo(E.val[q][f]) for f in k]) + np.nan_to_num((E.raiz[q][k, 1] - piso) * PX, nan=0.0)
    lo = np.array([mas_bajo(v) for v in mio]) + np.nan_to_num((ent - piso) * PX, nan=99.0) - np.minimum(antes, 0)
    quiere = np.where(lo < 0, -lo, -lo * np.clip(1 - (lo - 1) / 5, 0, 1))
    quiere = np.where(np.isnan(piso), 0.0, quiere)
    sm = np.convolve(np.pad(quiere, 2, 'edge'), np.ones(5) / 5, 'valid')
    sm = np.where(np.isnan(piso), 0.0, np.where(lo < 0, np.maximum(sm, -lo), sm))
    filas = []
    for i, f in enumerate(k):
        v = {c: a for c, a in mio[i].items()}
        v['by'] = v.get('by', 0.0) + sm[i] + (ent[i] - E.raiz[q][f, 1]) * PX
        filas.append([round(float(E.t[f]), 5), round(float(peso[i]), 3), {c: round(float(a), 5) for c, a in v.items()}])
    p = os.path.join(DATOS, 'hechas', 'parte_%d_%s.json' % (n, q))
    os.makedirs(os.path.dirname(p), exist_ok=True)
    json.dump({'t0': t0, 't1': t1, 'dur': E.dur, 'filas': filas}, open(p, 'w', encoding='utf-8'), separators=(',', ':'))
    a, b = E.t[k][toque][0], E.t[k][toque][-1]
    return 'cambios entre %.2f y %.2f s%s' % (a, b, ''.join('\n      ' + w for w in avisos))


def aplicar(escribir=True):
    """base + partes hechas -> clips del juego. Devuelve cuántas partes entraron"""
    total = 0
    for q, (_, clip) in ACTORES.items():
        c = base(clip)
        T = [r[0] for r in c['samples']]
        P = [dict(zip(c['channels'], r[1:])) for r in c['samples']]
        bordes = []
        for n, *_ in PARTES:
            f = os.path.join(DATOS, 'hechas', 'parte_%d_%s.json' % (n, q))
            if not os.path.isfile(f):
                continue
            d = leer(f)
            if abs(d['dur'] - c['length']) > .02:
                print('AVISO: la parte %d (%s) se hizo cuando la escena duraba %.2f s y ahora dura %.2f: revisala' % (n, q, d['dur'], c['length']))
            ts = np.array([r[0] for r in d['filas']])
            for i, t in enumerate(T):
                if d['t0'] - 1e-4 <= t < d['t1'] - 1e-4 or (t <= d['t1'] + 1e-4 and d['t1'] >= c['length'] - .05):
                    r = d['filas'][int(np.argmin(np.abs(ts - t)))]
                    nuevo = dict(P[i]); nuevo.update(r[2])
                    P[i] = mezclar(P[i], nuevo, r[1])
            bordes += [d['t0'], d['t1']]; total += 1
        for b in sorted(set(bordes)):                 # uniones entre partes
            i = next((i for i, t in enumerate(T) if t >= b - 1e-4), None)
            if not i:
                continue
            g, px = separacion(P[i - 1], P[i])
            g0, px0 = separacion(P[i - 2], P[i - 1]) if i > 1 else (0, 0)
            if g < g0 + 6 and px < px0 + 1.0:
                continue
            quieto = P[i - 1]
            for j in range(i, len(T)):
                u = (T[j] - b) / JUNTA
                if u >= 1:
                    break
                P[j] = mezclar(quieto, P[j], u * u * (3 - 2 * u))
        esc = [x for x in ESCALAS if any(abs(p.get(x, 1.0) - 1) > 1e-3 for p in P)]
        ch = c['channels'] + [x for x in esc if x not in c['channels']]
        prev = {}
        filas = []
        for t, p in zip(T, P):
            for h in HUESOS:                           # sin saltos de 180 / 360 entre cuadros
                r = [p.get(x, 0.0) for x in h]
                r = prev[h] = _rama(r, prev.get(h))
                for x, a in zip(h, r):
                    p[x] = a
            filas.append([t] + [round(float(p.get(x, 1.0 if x in esc else 0.0)), 4) for x in ch])
        c['channels'], c['samples'] = ch, filas
        if escribir:
            json.dump(c, open(os.path.join(CLIPS, clip + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    return total


def al_juego():
    subprocess.run([sys.executable, os.path.join(JUEGO, 'tools', 'actualizar_personajes.py')], cwd=JUEGO, stdout=subprocess.DEVNULL)
    p = os.path.join(JUEGO, 'index.html')
    s = open(p, encoding='utf-8', newline='').read()
    s2 = re.sub(r'(js/animations\.js\?v=)(\d+)\.(\d+)', lambda m: '%s%s.%0*d' % (m[1], m[2], len(m[3]), int(m[3]) + 1), s)
    if s2 != s:
        open(p, 'w', encoding='utf-8', newline='').write(s2)


def despues_de_exportar():
    """lo llama tools/blender_cine.py exportar: la base pasa a ser la nueva y se vuelven a poner las partes hechas en BBS"""
    if not os.path.isdir(os.path.join(DATOS, 'base')):
        return
    for _, clip in ACTORES.values():
        shutil.copyfile(os.path.join(CLIPS, clip + '.json'), os.path.join(DATOS, 'base', clip + '.json'))
    n = aplicar()
    if n:
        al_juego()
        print('  partes animadas en BBS vueltas a poner: %d' % n)


def traer(cuales):
    man = manifiesto()
    E = Escena()
    cambios = 0
    for n, *_ in PARTES:
        info = man.get(str(n))
        if not info or (cuales and n not in cuales):
            continue
        dat, orig = os.path.join(CARPETA, info['pelicula'] + '.dat'), os.path.join(DATOS, 'original', 'parte_%d.dat' % n)
        if not os.path.isfile(dat):
            print('Parte %d: no encuentro la película "%s"' % (n, info['pelicula'])); continue
        film, _ = bbsdata.read(dat); fo, _ = bbsdata.read(orig)
        for i, (q, (etiqueta, _)) in enumerate(ACTORES.items()):
            j, jo = actor_de(film, etiqueta, i), actor_de(fo, etiqueta, i)
            if j is None:
                print('Parte %d: falta el actor %s, queda como estaba' % (n, etiqueta)); continue
            if bbsdata.plain(film.v['replays'].v[j].v['properties']) == bbsdata.plain(fo.v['replays'].v[jo].v['properties']):
                continue
            r = importar(E, n, info, q, dat, j, orig, jo)
            if r:
                cambios += 1; print('Parte %d · %s: %s' % (n, etiqueta, r))
    if not cambios:
        print('No encontré cambios. ¿Guardaste la película en BBS?'); return
    aplicar(); al_juego()
    print('Listo: ya está en el juego. Recargá la página para verlo.')


def quitar(cuales):
    for n in cuales:
        for q in ACTORES:
            f = os.path.join(DATOS, 'hechas', 'parte_%d_%s.json' % (n, q))
            if os.path.isfile(f):
                os.remove(f); print('Parte %d (%s): vuelve la animación de antes' % (n, q))
    aplicar(); al_juego()


def estado():
    man = manifiesto()
    for n, nombre, *_ in PARTES:
        i = man.get(str(n))
        hechas = [ACTORES[q][0] for q in ACTORES if os.path.isfile(os.path.join(DATOS, 'hechas', 'parte_%d_%s.json' % (n, q)))]
        print('Parte %d - %-24s %s · en el juego: %s' % (n, nombre, 'película creada' if i else 'sin crear', ', '.join(hechas) or 'la original'))


if __name__ == '__main__':
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    a = sys.argv[1:] or ['?']
    nums = [int(x) for x in a[1:] if x.isdigit()]
    if a[0] == 'crear':
        crear(nums, '--forzar' in a)
    elif a[0] == 'traer':
        traer(nums)
    elif a[0] == 'quitar' and nums:
        quitar(nums)
    elif a[0] == 'estado':
        estado()
    else:
        print(__doc__.strip())
