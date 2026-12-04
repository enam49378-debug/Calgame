# -*- coding: utf-8 -*-
"""
Re-autoría ANIME de las 5 animaciones del Ulti de Javicubito, escritas directo en:
  blockbench/Javicubito/Javicubito_Ulti_Editar.bbmodel

GUÍA COMPLETA DEL ESTILO Y DEL SISTEMA: docs/ANIMACION_ANIME.md (leerla antes de tocar esto).

Convención INTERNA de este script (= juego / Javicubito_BBS.bbmodel):
  rot X +  -> el torso/cabeza se inclina ADELANTE ; brazos/piernas colgando van ATRÁS
  rot Y +  -> gira hacia la derecha del personaje
  rot Z +  -> brazo der. COLGANDO se abre hacia afuera (izq. con Z -); con el brazo
              LEVANTADO el sentido se invierte
  pos Z -  -> adelante ; pos Y + -> arriba ; pos X + -> hacia la izquierda del personaje
Al escribir el _Ulti_Editar.bbmodel se espeja con to_editar(): rot (-x,-y,z), pos (-x,y,z).

Cada animación se diseña con poses clave unidas por spline (con frenos/snaps donde se
pide), se muestrea a 24 fps, se resuelve el contacto de los pies con el suelo, se
desvían los brazos que atraviesan cabeza/torso, se orienta la lanza y se escribe un
keyframe por cuadro.

Uso:
  python tools/autor_javi_ulti_anime.py                         -> escribe el .bbmodel (+ backup)
  python tools/autor_javi_ulti_anime.py --revisar               -> solo informa (pies, choques)
  python tools/autor_javi_ulti_anime.py --render X.png --solo-render -> hoja de cuadros, sin escribir
Después:  python tools/importar_javi_ulti_bbmodel.py  (lleva las animaciones al juego)
"""
import json
import math
import shutil
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
BBMODEL = REPO / "blockbench" / "Javicubito" / "Javicubito_Ulti_Editar.bbmodel"
FPS = 24
CADA_CUADRO = True   # True = un keyframe en cada cuadro (24 por segundo), como "frames intermedios"

TREE = {
    "anchor":     ((0.0, 16.0, 0.0), None),
    "low_anchor": ((0.0, 0.0, 0.0), "anchor"),
    "low_body":   ((0.0, 12.0, 0.0), "low_anchor"),
    "body":       ((0.0, 24.0, 0.0), "low_body"),
    "torso":      ((0.0, 24.0, 0.0), "body"),
    "right_arm":  ((6.0, 22.0, 0.0), "body"),
    "left_arm":   ((-6.0, 22.0, 0.0), "body"),
    "head":       ((0.0, 24.0, 0.0), "low_body"),
    "right_leg":  ((1.9, 12.0, 0.0), "low_anchor"),
    "left_leg":   ((-1.9, 12.0, 0.0), "low_anchor"),
}
ORDER = ["anchor", "low_anchor", "low_body", "body", "torso", "right_arm", "left_arm", "head", "right_leg", "left_leg"]
BONES = ["anchor", "low_anchor", "low_body", "body", "head", "right_arm", "left_arm", "right_arm_item", "right_leg", "left_leg"]
LEGS = ("right_leg", "left_leg")

# ----------------------------------------------------------------------------- matemática
def mmul(A, B):
    return [[sum(A[i][k] * B[k][j] for k in range(4)) for j in range(4)] for i in range(4)]


def mvec(M, v, w=1.0):
    return [M[i][0] * v[0] + M[i][1] * v[1] + M[i][2] * v[2] + M[i][3] * w for i in range(3)]


def rx(a):
    c, s = math.cos(a), math.sin(a)
    return [[1, 0, 0, 0], [0, c, -s, 0], [0, s, c, 0], [0, 0, 0, 1]]


def ry(a):
    c, s = math.cos(a), math.sin(a)
    return [[c, 0, s, 0], [0, 1, 0, 0], [-s, 0, c, 0], [0, 0, 0, 1]]


def rz(a):
    c, s = math.cos(a), math.sin(a)
    return [[c, -s, 0, 0], [s, c, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]


def trs(pos, rot_deg):
    """Igual que el importador del juego: rot (x, -y, -z), pos z invertida; frente = +Z del juego."""
    R = mmul(rz(-math.radians(rot_deg[2])), mmul(ry(-math.radians(rot_deg[1])), rx(math.radians(rot_deg[0]))))
    R[0][3], R[1][3], R[2][3] = pos
    return R


def fk(pose):
    W = {}
    for b in ORDER:
        (ox, oy, oz), par = TREE[b]
        if par is None:
            bind, PM = (0.0, oy, 0.0), None
        else:
            px, py, pz = TREE[par][0]
            bind, PM = (px - ox, oy - py, oz - pz), W[par]
        p = pose.get(b, {}).get("pos", (0, 0, 0))
        r = pose.get(b, {}).get("rot", (0, 0, 0))
        L = trs((bind[0] + p[0], bind[1] + p[1], bind[2] - p[2]), r)
        W[b] = L if PM is None else mmul(PM, L)
    return W


def hand_matrix(W, pose):
    r = pose.get("right_arm_item", {}).get("rot", (0, 0, 0))
    return mmul(W["right_arm"], trs((0.0, -10.0, 0.0), r))


def foot_min_y(W, leg):
    return min(mvec(W[leg], (x, -12.0, z))[1] for x in (-2, 2) for z in (-2, 2))


def norm(v):
    l = math.sqrt(sum(c * c for c in v)) or 1.0
    return [c / l for c in v]


# ----------------------------------------------------------------------------- easing
def ease(kind, u):
    u = max(0.0, min(1.0, u))
    if kind == "lin":
        return u
    if kind == "io":
        return u * u * (3 - 2 * u)
    if kind == "io2":
        return u * u * u * (u * (6 * u - 15) + 10)
    if kind == "out":       # snap: llega rápido y frena
        return 1 - (1 - u) ** 3
    if kind == "out5":
        return 1 - (1 - u) ** 5
    if kind == "in":        # anticipación: arranca lento y acelera
        return u * u * u
    if kind == "back":      # se pasa un poco y vuelve (overshoot anime)
        c1 = 1.15
        c3 = c1 + 1
        return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2
    if kind == "hold":
        return 0.0
    raise ValueError(kind)


def lerp3(a, b, k):
    return tuple(a[i] + (b[i] - a[i]) * k for i in range(3))


# Retraso por hueso (acción superpuesta / follow-through): la cabeza y los brazos llegan un poquito después
LAG = {"low_anchor": 0.0, "low_body": 0.0, "right_leg": 0.0, "left_leg": 0.0,
       "body": 0.025, "head": 0.05, "right_arm": 0.045, "left_arm": 0.06, "right_arm_item": 0.07}


class Timeline:
    """Lista de poses clave. Cada pose: (t, ease_para_llegar, {hueso: {"rot":..,"pos":..,"spear":..}})."""

    def __init__(self, keys):
        self.keys = sorted(keys, key=lambda k: k[0])
        # completa cada pose heredando lo que no cambia
        full, prev = [], {}
        for t, ek, pose in self.keys:
            cur = {b: dict(v) for b, v in prev.items()}
            for b, ch in pose.items():
                cur.setdefault(b, {}).update(ch)
            full.append((t, ek, cur))
            prev = cur
        self.full = full

    def _val(self, i, bone, ch, default):
        return self.full[i][2].get(bone, {}).get(ch, default)

    def _tangent(self, i, bone, ch, default):
        """Tangente Catmull-Rom (por segundo) en la pose i; 0 si alguno de sus tramos es un 'freno'."""
        ks = self.full
        n = len(ks)
        if i <= 0 or i >= n - 1:
            return (0.0, 0.0, 0.0)
        if ks[i][1] != "sp" or ks[i + 1][1] != "sp":
            return (0.0, 0.0, 0.0)
        a, b = self._val(i - 1, bone, ch, default), self._val(i + 1, bone, ch, default)
        if a is None or b is None:
            return (0.0, 0.0, 0.0)
        dt = ks[i + 1][0] - ks[i - 1][0]
        return tuple((b[j] - a[j]) / dt for j in range(3))

    def chan(self, bone, ch, t, default=None):
        # el retraso se apaga en los últimos 0.2s: todas las partes llegan a la pose final del clip
        t_end = self.full[-1][0]
        t = t - LAG.get(bone, 0.0) * max(0.0, min(1.0, (t_end - t) / 0.2))
        ks = self.full
        if t <= ks[0][0]:
            return ks[0][2].get(bone, {}).get(ch, default)
        for i in range(len(ks) - 1):
            t0, _, p0 = ks[i]
            t1, ek, p1 = ks[i + 1]
            if t0 <= t <= t1:
                a = p0.get(bone, {}).get(ch, default)
                b = p1.get(bone, {}).get(ch, default)
                if a is None or b is None:
                    return b if a is None else a
                h = t1 - t0
                u = (t - t0) / h if h > 0 else 1.0
                if ek == "sp" and ch != "spear":
                    m0 = self._tangent(i, bone, ch, default)
                    m1 = self._tangent(i + 1, bone, ch, default)
                    h00, h10, h01, h11 = 2*u**3 - 3*u*u + 1, u**3 - 2*u*u + u, -2*u**3 + 3*u*u, u**3 - u*u
                    return tuple(h00*a[j] + h10*h*m0[j] + h01*b[j] + h11*h*m1[j] for j in range(3))
                k = ease("io" if ek == "sp" else ek, u)
                return lerp3(a, b, k)
        return ks[-1][2].get(bone, {}).get(ch, default)

    def pose(self, t):
        out = {}
        for b in BONES:
            out[b] = {"rot": self.chan(b, "rot", t, (0, 0, 0)), "pos": self.chan(b, "pos", t, (0, 0, 0))}
            sp = self.chan(b, "spear", t, None)
            if sp is not None:
                out[b]["spear"] = sp
        return out


def shake(t, amp, seed=0):
    """Vibración de poder suave (ruido continuo, no salta cuadro a cuadro)."""
    w = 2 * math.pi
    return amp * (0.55 * math.sin(w * 6.3 * t + seed * 1.7) + 0.30 * math.sin(w * 9.7 * t + seed * 2.9)
                  + 0.15 * math.sin(w * 14.1 * t + seed * 0.6))


def add(p, bone, ch, d):
    v = p[bone][ch]
    p[bone][ch] = (v[0] + d[0], v[1] + d[1], v[2] + d[2])


# ----------------------------------------------------------------------------- solvers
def solve_spear(pose, prev_x):
    """Ajusta right_arm_item X para que la lanza apunte en la dirección pedida.
    spear = (pitch, spin, mode): pitch en grados (+ punta abajo, - punta arriba) hacia adelante;
    mode 'back' = la punta apunta hacia atrás. spin = giros extra (molinete)."""
    sp = pose["right_arm_item"].get("spear")
    if sp is None:
        return pose["right_arm_item"]["rot"][0]
    theta, spin = sp[0], sp[1]
    W = fk(pose)
    if len(sp) > 2 and sp[2] > 0.5:
        # lanza CLAVADA (bastón): el ángulo se calcula para que la punta entre apenas 1.5 px en el suelo
        hand_y = mvec(hand_matrix(W, pose), (0, 0, 0))[1]
        theta = math.degrees(math.asin(max(0.05, min(1.0, (hand_y + 1.5) / 22.0))))
    # theta: 0 = punta al frente horizontal, 90 = abajo, -90 = arriba, 180/-180 = atrás
    tgt = norm([0.0, -math.sin(math.radians(theta)), math.cos(math.radians(theta))])
    base = pose["right_arm_item"]["rot"]
    best, bd = 0.0, 9.0
    for a10 in range(-1800, 1800, 10):
        a = a10 / 10.0
        pose["right_arm_item"]["rot"] = (a, base[1], base[2])
        d = norm(mvec(hand_matrix(W, pose), (0, 0, 1), 0.0))
        err = 1 - sum(d[i] * tgt[i] for i in range(3))
        if err < bd:
            bd, best = err, a
    best += spin
    if prev_x is not None:  # continuidad (sin saltos de 360)
        while best - prev_x > 180:
            best -= 360
        while best - prev_x < -180:
            best += 360
        if abs(spin) > 1e-6:
            pass
    pose["right_arm_item"]["rot"] = (best, base[1], base[2])
    return best


def ground_offsets(pose, planted):
    """Devuelve (dy_low_anchor, {leg: dy}) para que los pies plantados toquen el suelo."""
    W = fk(pose)
    f = {leg: foot_min_y(W, leg) for leg in LEGS}
    if not planted:
        return None, {}
    top = max(f[l] for l in planted)
    legs_dy = {l: top - f[l] for l in planted}  # la pierna más 'larga' se mete un poco en la cadera
    return -top, legs_dy


def warp(anchors):
    """Mapa de tiempo nuevo -> tiempo de diseño (lineal por tramos entre anclas (nuevo, diseño))."""
    def f(t):
        for (n0, o0), (n1, o1) in zip(anchors, anchors[1:]):
            if n0 <= t <= n1:
                return o0 + (o1 - o0) * (t - n0) / (n1 - n0)
        return anchors[-1][1] if t > anchors[-1][0] else anchors[0][1]
    return f


def bake(tl, length, loop, planted_fn, extra_fn=None, air_fn=None, tmap=None, free_air=False):
    """tmap: convierte el tiempo real del clip al tiempo en que se diseñaron las poses (para alargar)."""
    tm = tmap or (lambda t: t)
    n = int(math.floor(length * FPS + 1e-6))
    times = [i / FPS for i in range(n + 1)]
    if abs(times[-1] - length) > 1e-6:
        times.append(length)
    frames = []
    for t in times:
        p = tl.pose(tm(t))
        if extra_fn:
            extra_fn(tm(t), p)
        frames.append([t, p])
    air = air_fn or (lambda t: 0.0)
    return finish_frames(frames, lambda t: planted_fn(tm(t)), lambda t: air(tm(t)), loop, free_air)


# ----------------------------------------------------------------------------- reducción de keyframes
def cat_bb(p0, p1, p2, p3, u):
    return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3)


def eval_keys_bb(keys, t):
    ts = [k[0] for k in keys]
    if t <= ts[0]:
        return keys[0][1]
    if t >= ts[-1]:
        return keys[-1][1]
    i = max(j for j in range(len(ts) - 1) if ts[j] <= t)
    g = lambda j: keys[min(max(j, 0), len(keys) - 1)][1]
    u = (t - ts[i]) / (ts[i + 1] - ts[i])
    return tuple(cat_bb(g(i - 1)[c], g(i)[c], g(i + 1)[c], g(i + 2)[c], u) for c in range(3))


def eval_keys_game(keys, t):
    ts = [k[0] for k in keys]
    vs = [k[1] for k in keys]
    n = len(keys)
    if t <= ts[0]:
        return vs[0]
    if t >= ts[-1]:
        return vs[-1]
    idx = max(j for j in range(n - 1) if ts[j] <= t)
    g = lambda k: (ts[min(max(k, 0), n - 1)], vs[min(max(k, 0), n - 1)])
    (t0, p0), (t1, p1), (tm, pm), (tp, pp) = g(idx), g(idx + 1), g(idx - 1), g(idx + 2)
    h = t1 - t0
    u = (t - t0) / h
    out = []
    for j in range(3):
        m0 = (p1[j] - pm[j]) / ((t1 - tm) or 1.0) * h if idx > 0 else 0.0
        m1 = (pp[j] - p0[j]) / ((tp - t0) or 1.0) * h if idx + 2 < n else 0.0
        out.append((2 * u ** 3 - 3 * u * u + 1) * p0[j] + (u ** 3 - 2 * u * u + u) * m0 + (-2 * u ** 3 + 3 * u * u) * p1[j] + (u ** 3 - u * u) * m1)
    return tuple(out)


def reduce_keys(samples, tol):
    keys = list(samples)
    changed = True
    while changed and len(keys) > 2:
        changed = False
        best_i, best_err = None, None
        for i in range(1, len(keys) - 1):
            trial = keys[:i] + keys[i + 1:]
            err = 0.0
            for t, v in samples:
                a = eval_keys_bb(trial, t)
                b = eval_keys_game(trial, t)
                err = max(err, max(abs(a[c] - v[c]) for c in range(3)), max(abs(b[c] - v[c]) for c in range(3)))
                if err > tol:
                    break
            if err <= tol and (best_err is None or err < best_err):
                best_i, best_err = i, err
        if best_i is not None:
            keys.pop(best_i)
            changed = True
    if all(max(abs(k[1][c] - keys[0][1][c]) for c in range(3)) < 1e-3 for k in keys):
        keys = [keys[0], keys[-1]]
    return keys


# ----------------------------------------------------------------------------- poses base
def P(**kw):
    """Atajo: P(lb=(rx,ry,rz), lbp=(x,y,z), ...)."""
    names = {"an": "anchor", "la": "low_anchor", "lb": "low_body", "bd": "body", "hd": "head", "ra": "right_arm",
             "al": "left_arm", "it": "right_arm_item", "rl": "right_leg", "ll": "left_leg"}
    out = {}
    for k, v in kw.items():
        ch = "rot"
        if k.endswith("p") and k[:-1] in names:
            k, ch = k[:-1], "pos"
        elif k.endswith("_sp"):
            k, ch = k[:-3], "spear"
        out.setdefault(names[k], {})[ch] = v
    return out


# Guardia de lancero (inicio del intro = final de "serio"): hombro izquierdo al frente,
# pie izquierdo adelante, lanza baja apuntando al rival, mano izquierda abierta en guardia.
GUARD = P(la=(0, 0, 0), lap=(0, 0, 0),
          lb=(5, 20, 0), lbp=(0, 0, -0.3),
          bd=(2, 6, 0), hd=(-4, -22, 0),
          ra=(-12, 4, 16), rap=(0, 0, 0),
          al=(-38, -10, 4), alp=(0, 0, 0),
          it=(0, 0, 0), it_sp=(22, 0, 0),
          rl=(16, 8, 5), rlp=(0, 0, 0),
          ll=(-20, 12, -3), llp=(0, 0, 0))


# ============================================================================= 1) CORRER (loop)
# El juego avanza este clip con velocidad creciente (x1.0 -> x1.85), así que 0.60s por ciclo
# empieza con zancadas pesadas y termina en sprint (~0.32s por ciclo).
RUN_LEN = 0.66
RUN_LEAN = 15.0   # inclinación de todo el cuerpo desde los pies (carrera baja y agresiva)
RUN_SQUAT = 1.6   # piernas "dobladas" todo el ciclo: la cadera va baja, pegada al suelo

LEG_PTS = [(0.00, -42), (0.16, -4), (0.32, 42), (0.46, 66), (0.64, 26), (0.80, -58), (0.92, -52)]


def periodic_spline(pts, phi):
    """Catmull-Rom periódico: curva continua sin frenos en cada punto."""
    n = len(pts)
    phi %= 1.0
    for i in range(n):
        t0, v0 = pts[i]
        t1, v1 = pts[(i + 1) % n]
        if i == n - 1:
            t1 += 1.0
        tt = phi if phi >= t0 else phi + 1.0
        if t0 <= tt <= t1:
            tm, vm = pts[i - 1]
            if i - 1 < 0:
                tm -= 1.0
            tp, vp = pts[(i + 2) % n]
            if i + 2 >= n:
                tp += 1.0
            h = t1 - t0
            u = (tt - t0) / h
            m0 = (v1 - vm) / (t1 - tm) * h
            m1 = (vp - v0) / (tp - t0) * h
            return (2*u**3 - 3*u*u + 1) * v0 + (u**3 - 2*u*u + u) * m0 + (-2*u**3 + 3*u*u) * v1 + (u**3 - u*u) * m1
    return pts[0][1]


def leg_world(phi):
    """Ángulo de la pierna (grados, + = atrás). Contacto en phi=0 con el pie ADELANTE de la cadera."""
    return periodic_spline(LEG_PTS, phi)


def leg_lift(phi):
    # en la recuperación la pierna "se dobla" (se acorta metiéndose en la cadera)
    if 0.36 < phi < 0.88:
        return 2.4 * math.sin(math.pi * (phi - 0.36) / 0.52) ** 1.5
    return 0.0


def run_pose(phi):
    W2 = 2 * math.pi
    # cada parte va un poquito atrasada respecto a las piernas (peso / arrastre)
    ph_b, ph_h, ph_a = phi - 0.03, phi - 0.07, phi - 0.06
    s_b = math.sin(W2 * ph_b)
    c2_b = math.cos(2 * W2 * (ph_b - 0.04))   # rebote: más abajo justo después del apoyo
    p = {b: {"rot": (0, 0, 0), "pos": (0, 0, 0)} for b in BONES}
    p["low_anchor"]["rot"] = (RUN_LEAN, 0, 0)
    # cadera sigue a la pierna que avanza, hombros contra-rotan (torsión de sprint)
    p["low_body"]["rot"] = (28 + 4 * c2_b, -9 * s_b, 2 * s_b)
    p["low_body"]["pos"] = (0, 0, -1.0)
    p["body"]["rot"] = (6 + 2 * c2_b, 17 * math.sin(W2 * (ph_b - 0.02)), -2.5 * s_b)
    p["head"]["rot"] = (-38 - 3 * math.cos(2 * W2 * (ph_h - 0.04)), 9 * math.sin(W2 * ph_h), -2 * math.sin(W2 * ph_h))
    # brazo derecho: lanza en ristre a la cintura, se mece con el paso
    p["right_arm"]["rot"] = (0 + 6 * math.sin(2 * W2 * ph_a), 6, 18 + 2.5 * math.cos(2 * W2 * ph_a))
    p["right_arm"]["pos"] = (0, 0.25 * math.cos(2 * W2 * ph_a), 0)
    p["right_arm_item"]["rot"] = (0, 0, 0)
    p["right_arm_item"]["spear"] = (4 + 3 * math.cos(2 * W2 * (ph_a - 0.03)), 0, 0)
    # brazo izquierdo: estilo ninja, estirado atrás, flamea con el viento
    p["left_arm"]["rot"] = (72 + 7 * math.sin(2 * W2 * (ph_a - 0.05)), -8, -16 - 4 * math.cos(2 * W2 * ph_a))
    for leg, ph, side in (("right_leg", phi, 1), ("left_leg", (phi + 0.5) % 1.0, -1)):
        w = leg_world(ph)
        p[leg]["rot"] = (w - RUN_LEAN, 0, side * 3)
        # rodillas dobladas siempre + se hunde más justo después de pisar (amortigua el peso)
        p[leg]["pos"] = (0, RUN_SQUAT + 0.7 * (c2_b + 1) / 2 + leg_lift(ph), 0)
    return p


def run_planted(phi):
    pl = []
    if phi <= 0.30 or phi >= 0.999:
        pl.append("right_leg")
    if 0.5 <= phi <= 0.80:
        pl.append("left_leg")
    return pl


def run_air(phi):
    # vuelo entre pasos (fase de flotación del sprint)
    a = 0.0
    for c in (0.40, 0.90):
        d = abs(phi - c)
        d = min(d, 1 - d)
        if d < 0.10:
            a += 0.5 * math.cos(math.pi * d / 0.20) ** 2
    return a


def bake_run():
    n = int(math.floor(RUN_LEN * FPS + 1e-6))
    times = [i / FPS for i in range(n + 1)]
    if abs(times[-1] - RUN_LEN) > 1e-9:
        times.append(RUN_LEN)
    frames = []
    for t in times:
        phi = 0.0 if abs(t - RUN_LEN) < 1e-9 else (t / RUN_LEN) % 1.0
        frames.append([t, run_pose(phi)])
    planted = lambda t: run_planted(0.0 if abs(t - RUN_LEN) < 1e-9 else (t / RUN_LEN) % 1.0)
    air = lambda t: run_air((t / RUN_LEN) % 1.0)
    return finish_frames(frames, planted, air, loop=True)


# ----------------------------------------------------------------------------- choques del cuerpo
ARM_R = 2.0          # medio grosor del brazo
PEN_TOL = 0.5        # cuánto se permite "rozar" (px)
HEAD_BOX = ((-4, 0, -4), (4, 8, 4))
TORSO_BOX = ((-4, -12, -2), (4, 0, 2))


def inv_rigid(M):
    R = [[M[j][i] for j in range(3)] for i in range(3)]
    t = [M[0][3], M[1][3], M[2][3]]
    return [[R[i][0], R[i][1], R[i][2], -sum(R[i][k] * t[k] for k in range(3))] for i in range(3)] + [[0, 0, 0, 1]]


def _box_depth(p, box, r):
    mn, mx = box
    return max(0.0, min(min(p[i] - (mn[i] - r), (mx[i] + r) - p[i]) for i in range(3)))


def arm_penetration(W, arm, arm_local):
    """Cuánto se mete el brazo (con su grosor) dentro de la cabeza o el torso."""
    (ox, oy, oz), par = TREE[arm]
    px, py, pz = TREE[par][0]
    p, r = arm_local["pos"], arm_local["rot"]
    M = mmul(W[par], trs((px - ox + p[0], oy - py + p[1], oz - pz - p[2]), r))
    Hi, Ti = W["_head_inv"], W["_torso_inv"]
    d = 0.0
    for y in (-10, -9, -8, -7, -6, -5, -4, -3):
        w = mvec(M, (0, y, 0))
        d = max(d, _box_depth(mvec(Hi, w), HEAD_BOX, ARM_R))
        if y < -4:
            d = max(d, _box_depth(mvec(Ti, w), TORSO_BOX, ARM_R))
    return d


def _solve_arm(W, arm, local):
    """Busca el desvío de rotación más chico (X, Z) que saca al brazo de la cabeza/torso."""
    if arm_penetration(W, arm, local) <= PEN_TOL:
        return (0.0, 0.0)
    best, bc = (0.0, 0.0), None
    rx, ry, rz = local["rot"]
    for dx in range(-45, 46, 5):
        for dz in range(-80, 81, 5):
            c = dx * dx + 0.7 * dz * dz
            if bc is not None and c >= bc:
                continue
            trial = {"pos": local["pos"], "rot": (rx + dx, ry, rz + dz)}
            if arm_penetration(W, arm, trial) <= PEN_TOL:
                best, bc = (float(dx), float(dz)), c
    return best


def _smooth(vals, loop, passes=3):
    n = len(vals)
    for _ in range(passes):
        out = []
        for i in range(n):
            if loop:
                a, b = vals[(i - 1) % (n - 1)], vals[(i + 1) % (n - 1)]
            else:
                a, b = vals[max(0, i - 1)], vals[min(n - 1, i + 1)]
            v = vals[i]
            # suaviza pero nunca reduce un desvío necesario (envolvente)
            s = tuple(0.25 * a[k] + 0.5 * v[k] + 0.25 * b[k] for k in range(2))
            out.append(tuple(s[k] if abs(s[k]) >= abs(v[k]) else v[k] * 0.5 + s[k] * 0.5 for k in range(2)))
        vals = out
    return vals


def resolve_arm_collisions(frames, loop):
    """Los brazos no atraviesan la cabeza ni el torso: se desvían lo mínimo y de forma suave."""
    for _pass in range(6):
        final = _pass >= 4      # las últimas pasadas corrigen exacto lo poco que quede
        deltas = {arm: [] for arm in ("right_arm", "left_arm")}
        for t, p in frames:
            W = fk(p)
            W["_head_inv"], W["_torso_inv"] = inv_rigid(W["head"]), inv_rigid(W["torso"])
            for arm in deltas:
                deltas[arm].append(_solve_arm(W, arm, p[arm]))
        if all(d == (0.0, 0.0) for ds in deltas.values() for d in ds):
            return
        for arm, ds in deltas.items():
            ds = _smooth(ds, loop, passes=1 if final else 3)
            for (t, p), (dx, dz) in zip(frames, ds):
                add(p, arm, "rot", (dx, 0, dz))
        if loop:
            frames[-1][1] = json.loads(json.dumps(frames[0][1]))


def body_min_y(W):
    """Punto más bajo de TODO el cuerpo (piernas, torso, cabeza y brazos), para giros y mortales."""
    pts = [mvec(W[l], (x, -12.0, z)) for l in LEGS for x in (-2, 2) for z in (-2, 2)]
    pts += [mvec(W["head"], (x, y, z)) for x in (-4, 4) for y in (0, 8) for z in (-4, 4)]
    pts += [mvec(W["torso"], (x, y, z)) for x in (-4, 4) for y in (-12, 0) for z in (-2, 2)]
    pts += [mvec(W[a], (0, -10, 0)) for a in ("right_arm", "left_arm")]
    return min(q[1] for q in pts)


def finish_frames(frames, planted_fn, air_fn, loop, free_air=False):
    """free_air: el salto lo hace la física del juego; en el aire el cuerpo gira libre y solo se
    levanta si alguna parte (cabeza incluida) se metería en el suelo."""
    solved = []
    for t, p in frames:
        pl = planted_fn(t)
        dy, legs_dy = ground_offsets(p, pl)
        if not pl and not loop:
            if free_air:
                dy = max(0.0, -body_min_y(fk(p)))
            else:
                # en el aire: la altura parte del pie más bajo apoyado en el suelo (+ el arco del salto)
                dy = -min(foot_min_y(fk(p), l) for l in LEGS)
        for l, d in legs_dy.items():
            add(p, l, "pos", (0, d, 0))
        if pl and len(pl) > 1:
            # 2.ª pasada: con el cuerpo inclinado la corrección de la pierna no es del todo vertical
            dy2, legs_dy2 = ground_offsets(p, pl)
            for l, d in legs_dy2.items():
                add(p, l, "pos", (0, d / max(0.5, math.cos(math.radians(p["low_anchor"]["rot"][0]))), 0))
            dy2b, _ = ground_offsets(p, pl)
            dy = dy2b if dy2b is not None else dy
        solved.append(dy)
    m = len(frames) - 1
    idx = [i for i, d in enumerate(solved) if d is not None]
    out = list(solved)
    for i, d in enumerate(solved):
        if d is not None:
            continue
        before = [j for j in idx if j < i]
        after = [j for j in idx if j > i]
        if loop and (not before or not after):
            if not before:
                j0, j1 = after[-1] - m, after[0]
            else:
                j0, j1 = before[-1], before[0] + m
            d0, d1 = solved[j0 % m], solved[j1 % m]
        else:
            j0 = before[-1] if before else after[0]
            j1 = after[0] if after else before[-1]
            d0, d1 = solved[j0], solved[j1]
        k = 0 if j1 == j0 else (i - j0) / (j1 - j0)
        out[i] = d0 + (d1 - d0) * ease("io", k)
    for (t, p), d in zip(frames, out):
        add(p, "low_anchor", "pos", (0, d + air_fn(t), 0))
    resolve_arm_collisions(frames, loop)
    prev = None
    for t, p in frames:
        prev = solve_spear(p, prev)
    if loop:
        frames[-1][1] = json.loads(json.dumps(frames[0][1]))
    return frames


def run_key(phi=0.0):
    p = run_pose(phi)
    out = {}
    for b, ch in p.items():
        out[b] = {"rot": ch["rot"], "pos": ch["pos"]}
        if "spear" in ch:
            out[b]["spear"] = ch["spear"]
    return out


def arc(t, t0, t1, h):
    """Altura de un salto (parábola) entre despegue t0 y aterrizaje t1."""
    if t0 < t < t1:
        u = (t - t0) / (t1 - t0)
        return 4 * h * u * (1 - u)
    return 0.0


# ============================================================================= 2) INTRO
# Sincronizado con personajes/javi/Skills/Ulti/Code/despertar_javi.js (T_INTRO = 3.40):
#   0.00-1.18 se estira (brazo arriba agarrado por la otra mano, a un lado y al otro)
#   salto 1: despega 1.30 / cae 1.58     salto 2: despega 1.72 / cae 2.04
#   2.16 saca la lanza de la espalda    2.36 latigazo    2.66 se tira abajo (sello en el suelo)
INTRO_LEN = 3.40
RELAX = P(la=(0, 0, 0), lap=(0, 0, 0), lb=(3, 0, 0), lbp=(0, 0, 0), bd=(0, 0, 0), hd=(-2, 0, 0),
          ra=(2, 0, 8), rap=(0, 0, 0), al=(2, 0, -8), alp=(0, 0, 0), it=(0, 0, 0),
          rl=(5, 0, 3), rlp=(0, 0, 0), ll=(-5, 0, -3), llp=(0, 0, 0))


def stretch(side, k):
    """Brazo de `side` estirado arriba y cruzado sobre la cabeza; la otra mano lo agarra y jala.
    side=+1: sube el DERECHO y se inclina a la izquierda. k = profundidad (0..1)."""
    up, grab = (("ra", "al") if side > 0 else ("al", "ra"))
    sz = 1 if side > 0 else -1          # signo de Z 'hacia afuera' del brazo que sube
    d = {
        "lb": (-3 - 3 * k, 0, sz * (8 + 8 * k)),
        "lbp": (-sz * (0.4 + 0.4 * k), 0, 0),
        "bd": (-2, sz * 4, sz * (3 + 3 * k)),
        "hd": (-6 + 6 * k, -sz * 8, -sz * (4 + 5 * k)),
        # Pose base ajustada a mano en Blockbench (primer estiramiento, 0.46-0.75s):
        # el brazo que sube va detrás de la cabeza (pos Z +4.25) y la otra mano pasa
        # por encima de la cabeza a agarrarlo.
        up: (-172, 0, sz * (16 + 10 * k)),
        up + "p": (0, 0.6 + 0.4 * k, 3.0 + 1.25 * k),
        grab: (-202.6, sz * 5.2, -sz * 78.5),
        grab + "p": (-sz * 0.75, 0.29, 2.0),
        "rl": (5, 0, 3 + (2 if side < 0 else 0)),
        "ll": (-5, 0, -3 - (2 if side > 0 else 0)),
    }
    return P(**d)


def bake_intro():
    keys = [
        (0.00, "sp", RELAX),
        # sube el brazo derecho y la mano izquierda va a buscarlo
        (0.22, "sp", P(lb=(0, 0, 2), hd=(-6, 0, 0), ra=(-110, 0, 6), al=(-70, -6, -2))),
        (0.42, "io", stretch(+1, 0.3)),
        (0.62, "sp", stretch(+1, 1.0)),     # jala: se inclina más hacia la izquierda
        (0.70, "io", stretch(+1, 0.85)),
        # cambia de lado pasando por el centro con los dos brazos arriba
        (0.82, "sp", P(lb=(-6, 0, 0), lbp=(0, 0, 0), bd=(-3, 0, 0), hd=(-14, 0, 0), ra=(-172, 0, 6), al=(-172, 0, -6),
                       rap=(0, 0.7, 0), alp=(0, 0.7, 0))),
        (0.96, "io", stretch(-1, 0.4)),
        (1.08, "sp", stretch(-1, 1.0)),
        # suelta y sacude los brazos
        (1.20, "sp", P(lb=(4, 0, 0), lbp=(0, 0, 0), bd=(0, 0, 0), hd=(-2, 0, 0), ra=(-26, 0, 46), al=(-26, 0, -46),
                       rap=(0, 0, 0), alp=(0, 0, 0), rl=(5, 0, 3), ll=(-5, 0, -3))),
        # --- salto 1: carga (se agacha, brazos atrás)
        (1.27, "sp", P(lb=(16, 0, 0), bd=(4, 0, 0), hd=(-12, 0, 0), ra=(42, 0, 14), al=(42, 0, -14),
                       rlp=(0, 2.4, 0), llp=(0, 2.4, 0), rl=(6, 0, 3), ll=(-6, 0, -3))),
        (1.30, "sp", P(lb=(6, 0, 0), hd=(-6, 0, 0), ra=(-40, 0, 18), al=(-40, 0, -18),
                       rlp=(0, 0, 0), llp=(0, 0, 0), rl=(10, 0, 3), ll=(4, 0, -3))),
        (1.44, "sp", P(lb=(0, 0, 0), hd=(-4, 0, 0), ra=(-95, 0, 28), al=(-95, 0, -28),
                       rlp=(0, 1.4, 0), llp=(0, 1.4, 0), rl=(-8, 0, 4), ll=(-14, 0, -4))),
        (1.58, "sp", P(lb=(5, 0, 0), ra=(-45, 0, 30), al=(-45, 0, -30),
                       rlp=(0, 0, 0), llp=(0, 0, 0), rl=(5, 0, 3), ll=(-5, 0, -3))),
        # aterriza: absorbe el peso
        (1.64, "sp", P(lb=(15, 0, 0), bd=(4, 0, 0), hd=(-10, 0, 0), ra=(30, 0, 22), al=(30, 0, -22),
                       rlp=(0, 2.2, 0), llp=(0, 2.2, 0))),
        # --- salto 2 (más alto, brazos en V)
        (1.72, "sp", P(lb=(4, 0, 0), bd=(0, 0, 0), hd=(-8, 0, 0), ra=(-128, 0, -34), al=(-128, 0, 34),
                       rlp=(0, 0, 0), llp=(0, 0, 0), rl=(10, 0, 3), ll=(4, 0, -3))),
        (1.88, "sp", P(lb=(-6, 0, 0), bd=(-3, 0, 0), hd=(-18, 0, 0), ra=(-158, 0, -46), al=(-158, 0, 46),
                       rlp=(0, 1.8, 0), llp=(0, 1.8, 0), rl=(-16, 0, 5), ll=(-6, 0, -5))),
        (2.04, "sp", P(lb=(4, 0, 0), bd=(0, 0, 0), hd=(-6, 0, 0), ra=(-150, -8, 10), al=(-70, 0, -45),
                       rlp=(0, 0, 0), llp=(0, 0, 0), rl=(8, 0, 4), ll=(-8, 0, -4))),
        # cae y ya lleva la mano a la espalda a buscar la lanza
        (2.10, "sp", P(lb=(13, -6, 0), bd=(3, -10, 0), hd=(-8, 6, 0), ra=(-172, -10, -18), al=(10, 0, -28),
                       rlp=(0, 1.8, 0), llp=(0, 1.8, 0))),
        # 2.16: la lanza aparece en la mano (punta hacia arriba-atrás)
        (2.16, "sp", P(lb=(10, -8, 0), bd=(2, -12, 0), ra=(-176, -6, -14), it_sp=(-115, 0, 0),
                       rlp=(0, 1.2, 0), llp=(0, 1.2, 0))),
        # --- latigazo: la lanza da una vuelta y cae al frente; pisa en guardia
        (2.36, "sp", P(lb=(12, 14, 0), bd=(6, 14, 0), hd=(-12, -14, 0), ra=(-44, -8, 36), al=(-20, 0, -30),
                       it_sp=(30, 360, 0), rlp=(0, 0, 0), llp=(0, 0, 0), rl=(16, 6, 5), ll=(-20, 10, -3))),
        (2.52, "sp", P(lb=(9, 12, 0), bd=(4, 10, 0), hd=(-8, -12, 0), ra=(-30, -6, 30), al=(-34, -6, -6),
                       it_sp=(24, 360, 0))),
        # --- 2.66: se tira abajo a la pose de velocista (mano izq. al suelo, lanza atrás)
        (2.70, "sp", P(la=(14, 0, 0), lb=(34, 0, 0), bd=(6, 0, 0), hd=(-42, 0, 0),
                       ra=(32, 0, 14), al=(-62, 6, 8), it_sp=(-168, 360, 0),
                       ll=(-70, 0, -6), rl=(52, 0, 6), rlp=(0, 0.9, 0), llp=(0, 0.9, 0))),
        # absorbe la caída y queda cargando, cada vez más abajo, mirada al frente
        (2.82, "sp", P(la=(15, 0, 0), lb=(36, 0, 0), hd=(-38, 0, 0), rlp=(0, 0.3, 0), llp=(0, 0.3, 0))),
        (3.12, "sp", P(la=(16, 0, 0), lb=(37, 0, 0), hd=(-44, 0, 0), bd=(7, 0, 0))),
        (INTRO_LEN, "io", P(la=(17, 0, 0), lb=(38, 0, 0), hd=(-47, 0, 0), bd=(8, 0, 0),
                            rlp=(0, 0.6, 0), llp=(0, 0.6, 0))),
    ]
    tl = Timeline(keys)

    def extra(t, p):
        # respiración tranquila mientras se estira
        if t < 1.2:
            add(p, "body", "rot", (1.0 * math.sin(2 * math.pi * t / 1.1), 0, 0))
        # carga de energía en la pose baja (vibración suave que va creciendo)
        if t >= 2.70:
            a = 0.3 + 0.9 * (t - 2.70) / (INTRO_LEN - 2.70)
            add(p, "low_body", "rot", (shake(t, a), shake(t, a * 0.5, 2), 0))
            add(p, "head", "rot", (shake(t, a * 0.6, 3), shake(t, a * 0.7, 1), 0))
            add(p, "left_arm", "rot", (0, 0, shake(t, a * 0.6, 4)))

    def planted(t):
        if 1.30 < t < 1.58 or 1.72 < t < 2.04:
            return []
        return list(LEGS)

    def air(t):
        return arc(t, 1.30, 1.58, 3.8) + arc(t, 1.72, 2.04, 5.2)

    return bake(tl, INTRO_LEN, False, planted, extra, air)


# ============================================================================= 3) IMPULSO
# El juego lo usa en ventanas fijas de 0.55s (4 impulsos durante la carrera).
# Las poses se diseñaron en 0.42s (D) y se estiran al largo real.
IMP_LEN = 0.55
D = 0.42


def bake_impulso():
    R0 = run_key(0.0)
    keys = [
        (0.00, "sp", R0),
        # se encoge (carga)
        (0.09, "sp", P(la=(13, 0, 0), lb=(32, 0, 0), bd=(6, 0, 0), hd=(-34, 0, 0),
                       ra=(26, 0, 14), al=(34, 0, -12), it_sp=(10, 0, 0),
                       rl=(-22, 0, 4), rlp=(0, 1.0, 0), ll=(18, 0, -4), llp=(0, 1.0, 0))),
        # DARDO: cuerpo casi horizontal, lanza proyectada al frente, piernas estiradas atrás
        (0.17, "sp", P(la=(28, 0, 0), lb=(30, 0, 0), bd=(4, 0, 0), hd=(-44, 0, 0),
                       ra=(-124, 0, 6), rap=(0, 0.4, -0.6), al=(48, 0, -10), it_sp=(-2, 0, 0),
                       rl=(28, 0, 4), rlp=(0, 0, 0), ll=(4, 0, -4), llp=(0, 1.4, 0))),
        (0.29, "sp", P(la=(30, 0, 0), lb=(31, 0, 0), hd=(-46, 0, 0), ra=(-128, 0, 6), al=(54, 0, -10),
                       rl=(32, 0, 4), ll=(8, 0, -4))),
        (D, "io", R0),
    ]
    tl = Timeline(keys)

    def extra(t, p):
        if 0.15 <= t <= 0.34:  # vibración del viento
            a = math.sin(math.pi * (t - 0.15) / 0.19)
            add(p, "low_body", "rot", (shake(t, 0.7 * a), shake(t, 0.5 * a, 1), 0))
            add(p, "left_arm", "rot", (shake(t, 3.0 * a, 2), 0, 0))

    def planted(t):
        if t <= 0.11:
            return list(LEGS)
        if t >= D - 1e-6:
            return ["right_leg"]
        return []

    def air(t):
        if 0.11 < t < D:
            u = (t - 0.11) / (D - 0.11)
            return 2.4 * math.sin(math.pi * u) ** 0.8
        return 0.0

    return bake(tl, IMP_LEN, False, planted, extra, air, tmap=lambda t: t * D / IMP_LEN)


# ============================================================================= 4) CANSADO
# Juego (2.20s): derrape 0.00-0.50s, vaho de los jadeos en 1.25 / 1.70 / 2.10 (exhalaciones).
# Las poses se diseñaron en 1.60s y se estiran con estas anclas (real, diseño):
CANS_LEN = 1.6
CANS_REAL = 2.2
CANS_WARP = [(0.0, 0.0), (0.50, 0.38), (1.25, 0.92), (1.70, 1.24), (2.10, 1.52), (2.20, 1.60)]
HUNCH = P(la=(0, 0, 0), lap=(0, 0, 0), lb=(40, 6, 0), lbp=(0, 0, 0), bd=(10, 0, 4), hd=(18, -4, 0),
          ra=(-34, 10, 6), rap=(0, 0, 0), it_sp=(52, 0, 0),
          al=(-62, -4, 12), alp=(0, 0, 0),
          rl=(22, 0, 7), rlp=(0, 0, 0), ll=(-26, 0, -5), llp=(0, 0, 0))


# Agotado EN EL SUELO: cae de rodillas sentado sobre los talones (las dos piernas dobladas hacia
# atrás, juntas, apoyadas en el piso), apoyado en la lanza clavada como bastón, cabeza colgando,
# la otra mano sobre el muslo.
KNEEL = P(la=(0, 0, 0), lap=(0, 0, 0), lb=(30, 4, 0), lbp=(0, 0, 0.6), bd=(14, 0, 4), hd=(30, -4, 0),
          ra=(-112, 6, 10), rap=(0, 0, 0), it_sp=(75, 0, 1),
          al=(-36, -4, 18), alp=(0, 0, 0),
          rl=(84, 0, 4), rlp=(0, 0.6, 0), ll=(82, 0, -4), llp=(0, 0.6, 0))


def breath_k(k):
    """Jadeo de rodillas. k=0 exhalado (colgando), k=1 inhalando (sube pecho, hombros y cabeza)."""
    return P(lb=(32 - 6 * k, 4, 0), bd=(14 - 7 * k, 0, 4), hd=(30 - 14 * k, -4 + 2 * k, 0),
             rap=(0, 0.6 * k, 0), alp=(0, 0.6 * k, 0), ra=(-112 + 4 * k, 6, 10), al=(-46 + 4 * k, -4, 14))


def breath(base, k):
    """k=0 exhalado (encorvado), k=1 inhalando (sube pecho y hombros)."""
    return P(lb=(40 - 8 * k, 6, 0), bd=(10 - 7 * k, 0, 4), hd=(18 - 15 * k, -4 + 2 * k, 0),
             rap=(0, 0.6 * k, 0), alp=(0, 0.6 * k, 0), ra=(-34 + 3 * k, 10, 6), al=(-62 + 4 * k, -4, 12))


def bake_cansado():
    R0 = run_key(0.0)
    keys = [
        (0.00, "sp", R0),
        # FRENADA: se echa atrás, pie izq. clavado adelante, lanza al suelo, brazo izq. abierto
        (0.13, "sp", P(la=(-9, 0, 0), lb=(-9, 4, 0), bd=(-4, 4, 0), hd=(6, -4, 0),
                       ra=(-44, 8, 10), it_sp=(50, 0, 1), al=(10, 0, -58),
                       ll=(-38, 0, -5), llp=(0, 0, 0), rl=(30, 0, 7), rlp=(0, 0, 0))),
        (0.30, "sp", P(la=(-7, 0, 0), lb=(-5, 4, 0), hd=(4, -4, 0), ra=(-42, 8, 10), it_sp=(52, 0, 1),
                       al=(4, 0, -50), rlp=(0, 0.8, 0), llp=(0, 0.8, 0))),
        # la inercia lo dobla sobre la lanza (se pasa un poco y se asienta)
        (0.42, "sp", P(la=(0, 0, 0), lb=(18, 5, 0), bd=(5, 0, 2), hd=(10, -4, 0), al=(-30, -2, -10))),
        # las piernas no aguantan: se doblan...
        (0.53, "sp", P(lb=(40, 6, 0), bd=(12, 0, 4), hd=(20, -4, 0), ra=(-80, 10, 8), al=(-56, -4, 12), it_sp=(60, 0, 1),
                       rlp=(0, 2.6, 0), llp=(0, 2.6, 0), rl=(30, 0, 6), ll=(12, 0, -5))),
        # ...y CAE de rodilla, sosteniéndose con la lanza clavada (golpe seco y rebote del peso)
        (0.62, "out", KNEEL),
        (0.70, "sp", breath_k(0.0)),
    ]
    for tin, tout, k in ((0.82, 0.92, 1.0), (1.12, 1.24, 0.85), (1.42, 1.52, 0.7)):
        keys.append((tin, "sp", breath_k(k)))
        keys.append((tout, "sp", breath_k(0.0)))
    keys.append((CANS_LEN, "io", breath_k(0.15)))
    tl = Timeline(keys)

    def extra(t, p):
        if 0.10 <= t <= 0.36:  # derrape: el piso tiembla bajo los pies
            a = math.sin(math.pi * (t - 0.10) / 0.26)
            add(p, "low_body", "rot", (shake(t, a), 0, shake(t, 0.8 * a, 1)))
            add(p, "head", "rot", (shake(t, 1.2 * a, 2), 0, 0))
        if 0.62 <= t <= 0.70:  # impacto de la rodilla contra el suelo
            a = 1 - (t - 0.62) / 0.08
            add(p, "low_body", "rot", (2.5 * a, 0, 0))
        if t >= 0.6:  # temblor leve de agotamiento
            add(p, "right_arm", "rot", (shake(t, 0.5, 1), 0, 0))
            add(p, "left_arm", "rot", (0, 0, shake(t, 0.5, 3)))

    def planted(t):
        return list(LEGS) if t >= 0.07 else ["right_leg"]

    return bake(tl, CANS_REAL, False, planted, extra, tmap=warp(CANS_WARP))


# ============================================================================= 5) SERIO
# Juego (1.60s): brillo de ojos en 0.52s (cabeza arriba de golpe), estallido en 1.10s.
SER_LEN = 1.15
SER_REAL = 1.6
SER_WARP = [(0.0, 0.0), (0.52, 0.38), (1.10, 0.80), (1.60, 1.15)]


def bake_serio():
    start = json.loads(json.dumps(KNEEL))
    for bn, ch in breath_k(0.15).items():
        start.setdefault(bn, {}).update({k: tuple(v) for k, v in ch.items()})
    keys = [
        (0.00, "sp", start),
        (0.27, "io", P(hd=(34, -4, 0), lb=(33, 4, 0), bd=(15, 0, 4))),
        # la cabeza se levanta DE GOLPE desde el suelo (mirada furiosa, brillo de ojos)
        (0.34, "out", P(hd=(-14, -6, 0), bd=(10, 0, 4))),
        # agarra la lanza con fuerza y carga el peso en ella
        (0.44, "sp", P(lb=(30, 10, 0), hd=(-18, -8, 0), ra=(-100, 8, 12), rap=(0, -0.4, 0), al=(-40, -4, 14))),
        # se impulsa con la lanza como BASTÓN: media altura
        (0.56, "sp", P(lb=(18, 8, 0), bd=(8, 2, 2), hd=(-20, -6, 0), ra=(-66, 8, 14), rap=(0, -0.2, 0), it_sp=(82, 0, 1),
                       al=(-20, 0, -10), rl=(66, 0, 6), rlp=(0, 1.0, 0), ll=(-42, 0, -6), llp=(0, 2.0, 0))),
        # de pie, todavía apoyado en el bastón, respirando furia
        (0.64, "sp", P(lb=(4, 6, 0), bd=(0, 0, 0), hd=(-10, -4, 0), ra=(-44, 6, 16), rap=(0, 0, 0), it_sp=(84, 0, 1),
                       al=(10, 0, -22), rl=(12, 0, 6), rlp=(0, 0, 0), ll=(-12, 0, -4), llp=(0, 0, 0))),
        # RUGIDO al cielo: pecho arqueado, cabeza atrás, lanza girando arriba (a un costado), brazo izq. abierto arriba
        (0.71, "sp", P(lb=(-16, 0, 0), bd=(-8, 0, 0), hd=(-34, 0, 0), ra=(-160, 0, -38), rap=(0, 0.4, 0),
                       it_sp=(-80, 360, 0), al=(-150, 0, 40), alp=(0, 0.4, 0),
                       rl=(10, 0, 6), ll=(-10, 0, -6), rlp=(0, 0, 0), llp=(0, 0, 0))),
        # se recoge un instante (anticipación del golpe)
        (0.76, "sp", P(lb=(8, 0, 0), bd=(2, 0, 0), hd=(-22, 0, 0), ra=(-140, 0, -20), it_sp=(-60, 600, 0),
                       al=(-40, 0, -18), alp=(0, 0, 0), rlp=(0, 1.6, 0), llp=(0, 1.6, 0))),
        # 0.80: ESTALLIDO: postura ancha y baja, clava la lanza en el suelo, brazo izquierdo abierto de golpe
        (0.80, "out", P(lb=(24, 8, 0), lbp=(0, 0, -0.4), bd=(8, 6, 0), hd=(-30, -8, 0),
                        ra=(-34, 0, 24), rap=(0, 0, 0), it_sp=(80, 720, 1), al=(-10, 0, -85),
                        rl=(28, 8, 14), ll=(-30, 12, -14), rlp=(0, 2.0, 0), llp=(0, 2.0, 0))),
        (0.94, "sp", P(lb=(20, 10, 0), bd=(6, 6, 0), hd=(-26, -10, 0), ra=(-30, 2, 24), al=(-12, -4, -78), it_sp=(82, 720, 1),
                       rlp=(0, 1.5, 0), llp=(0, 1.5, 0))),
    ]
    keys.append((1.04, "sp", P(ra=(-118, 4, 30), rap=(0, 0.5, 0), it_sp=(-40, 900, 0), lb=(12, 14, 0), hd=(-14, -18, 0))))
    g = json.loads(json.dumps(GUARD))
    g["right_arm_item"]["spear"] = (22, 1080, 0)
    keys.append((SER_LEN, "io", g))
    tl = Timeline(keys)

    def extra(t, p):
        if t <= 0.30:
            add(p, "body", "rot", (1.2 * math.sin(2 * math.pi * t / 0.6), 0, 0))
        if 0.44 <= t <= 0.64:  # se levanta temblando de esfuerzo y rabia
            a = math.sin(math.pi * (t - 0.44) / 0.20)
            add(p, "body", "rot", (shake(t, 1.0 * a), 0, shake(t, 0.7 * a, 2)))
            add(p, "right_arm", "rot", (shake(t, 1.5 * a, 1), 0, 0))
        if 0.66 <= t <= 0.76:  # rugido: tiembla de poder
            a = (t - 0.66) / 0.10
            add(p, "body", "rot", (shake(t, 1.2 * a), 0, shake(t, 0.8 * a, 1)))
            add(p, "head", "rot", (shake(t, 1.5 * a, 2), 0, 0))
        if 0.80 <= t <= 1.0:   # onda del estallido
            a = 1 - (t - 0.80) / 0.20
            add(p, "low_body", "rot", (shake(t, 1.4 * a), 0, 0))
            add(p, "head", "rot", (0, shake(t, 1.2 * a, 2), 0))

    return bake(tl, SER_REAL, False, lambda t: list(LEGS), extra, tmap=warp(SER_WARP))


# ----------------------------------------------------------------------------- escritura
def to_editar(ch, v):
    """Javicubito_Ulti_Editar.bbmodel usa los ejes espejados respecto al juego/BBS
    (ahí X negativo = inclinarse adelante): rot (x,y,z)->(-x,-y,z), pos (x,y,z)->(-x,y,z).
    La conversión es su propia inversa (el importador aplica la misma)."""
    if ch == "rotation":
        return (-v[0], -v[1], v[2])
    return (-v[0], v[1], v[2])


def frames_to_animators(frames, length, existing_animators):
    by_name = {v["name"]: k for k, v in existing_animators.items()}
    tracks = {}
    for b in BONES:
        for ch, key in (("rotation", "rot"), ("position", "pos")):
            samples = [(round(t, 5), tuple(p[b][key])) for t, p in frames]
            if all(max(abs(c) for c in v) < 1e-4 for _, v in samples):
                continue
            tol = 0.45 if ch == "rotation" else 0.04
            keys = samples if CADA_CUADRO else reduce_keys(samples, tol)
            tracks.setdefault(b, []).extend((ch, k) for k in keys)
    animators = {}
    for b, kl in tracks.items():
        kfs = []
        for i, (ch, (t, v)) in enumerate(kl):
            v = to_editar(ch, v)
            kfs.append({
                "channel": ch,
                "data_points": [{"x": round(v[0], 3), "y": round(v[1], 3), "z": round(v[2], 3)}],
                "uuid": _uuid(b, ch, i, t),
                "time": round(t, 5),
                "color": -1,
                "interpolation": "catmullrom",
                "easing": "linear",
                "easingArgs": [],
            })
        animators[by_name[b]] = {"name": b, "type": "bone", "rotation_global": False,
                                 "quaternion_interpolation": False, "keyframes": kfs}
    return animators


_UID = [0]


def _uuid(*parts):
    import uuid
    _UID[0] += 1
    return str(uuid.uuid5(uuid.NAMESPACE_URL, "blockstrike/javi_ulti_anime/" + "/".join(map(str, parts)) + f"/{_UID[0]}"))


BUILDERS = {
    "ulti_intro": bake_intro,
    "ulti_correr": bake_run,
    "ulti_impulso": bake_impulso,
    "ulti_cansado": bake_cansado,
    "ulti_serio": bake_serio,
}


def build_all():
    return {name: fn() for name, fn in BUILDERS.items()}


def write_bbmodel(all_frames):
    data = json.loads(BBMODEL.read_text(encoding="utf-8"))
    group_uuid = {g["name"]: g["uuid"] for g in data["groups"]}
    backup = BBMODEL.with_name(BBMODEL.stem + ".antes_anime.bbmodel")
    if not backup.exists():
        shutil.copy2(BBMODEL, backup)
    total = 0
    for anim in data["animations"]:
        fr = all_frames.get(anim["name"])
        if fr is None:
            continue
        existing = {group_uuid[b]: {"name": b} for b in BONES}
        anim["length"] = round(fr[-1][0], 5)
        anim["animators"] = frames_to_animators(fr, anim["length"], existing)
        total += sum(len(a["keyframes"]) for a in anim["animators"].values())
        print(f"  {anim['name']:14s} len={anim['length']}  keyframes={sum(len(a['keyframes']) for a in anim['animators'].values())}")
    BBMODEL.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Escrito {BBMODEL} ({total} keyframes). Backup: {backup.name}")


# ----------------------------------------------------------------------------- render de control
BOX = {"torso": ((-4, -12, -2), (4, 0, 2), (45, 76, 168)), "head": ((-4, 0, -4), (4, 8, 4), (235, 194, 168)),
       "right_arm": ((-2, -10, -2), (2, 2, 2), (235, 178, 56)), "left_arm": ((-2, -10, -2), (2, 2, 2), (76, 134, 232)),
       "right_leg": ((-2, -12, -2), (2, 0, 2), (36, 52, 84)), "left_leg": ((-2, -12, -2), (2, 0, 2), (90, 120, 170))}
QUADS = [([0, 1, 2, 3], 1.0), ([5, 4, 7, 6], .55), ([4, 0, 3, 7], .78), ([1, 5, 6, 2], .84), ([3, 2, 6, 7], 1.08), ([4, 5, 1, 0], .45)]


def render(all_frames, out_path, cols=8, views=((90, 6), (35, 12))):
    from PIL import Image, ImageDraw
    cw, chh = 150, 190
    rows = []
    for name, frames in all_frames.items():
        for yaw, pitch in views:
            rows.append((name, frames, yaw, pitch))
    img = Image.new("RGB", (cols * cw, len(rows) * chh), (20, 24, 34))
    dr = ImageDraw.Draw(img)
    for r, (name, frames, yaw, pitch) in enumerate(rows):
        length = frames[-1][0]
        cyw, syw = math.cos(math.radians(yaw)), math.sin(math.radians(yaw))
        cp, sp = math.cos(math.radians(pitch)), math.sin(math.radians(pitch))
        for c in range(cols):
            t = length * c / (cols - 1)
            p = min(frames, key=lambda f: abs(f[0] - t))[1]
            tt = min(frames, key=lambda f: abs(f[0] - t))[0]
            cx, fy = c * cw + cw // 2, r * chh + chh - 30

            def pr(v):
                x, y, z = v
                X = x * cyw - z * syw
                Z = x * syw + z * cyw
                Y = y * cp - Z * sp
                D = y * sp + Z * cp
                return (cx + X * 3.0, fy - Y * 3.0, D)

            dr.line([pr((-14, 0, 0))[:2], pr((14, 0, 0))[:2]], fill=(60, 70, 95))
            dr.line([pr((0, 0, -14))[:2], pr((0, 0, 14))[:2]], fill=(60, 95, 95))
            W = fk(p)
            W["torso_box"] = mmul(W["torso"], trs((0, 0, 0), (0, 0, 0)))
            polys = []
            for b, (mn, mx, col) in BOX.items():
                M = W[b] if b != "torso" else W["low_body"] if False else W["torso"]
                if b == "torso":
                    M = mmul(W["torso"], trs((0, 0, 0), (0, 0, 0)))
                x0, y0, z0 = mn
                x1, y1, z1 = mx
                cl = [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), (x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)]
                pts = [pr(mvec(M, q)) for q in cl]
                for ids, sh in QUADS:
                    p2 = [pts[k][:2] for k in ids]
                    ax, ay = p2[1][0] - p2[0][0], p2[1][1] - p2[0][1]
                    bx, by = p2[2][0] - p2[0][0], p2[2][1] - p2[0][1]
                    if ax * by - ay * bx >= 0:
                        continue
                    colr = tuple(min(255, int(k * sh)) for k in col)
                    if b == "head" and ids == [0, 1, 2, 3]:
                        colr = (120, 200, 255)
                    polys.append((sum(pts[k][2] for k in ids) / 4, p2, colr))
            H = hand_matrix(W, p)
            a, bb = pr(mvec(H, (0, 0, -11))), pr(mvec(H, (0, 0, 22)))
            polys.append(((a[2] + bb[2]) / 2 - 0.5, "spear", (a, bb)))
            polys.sort(key=lambda q: q[0])
            for d, pts2, colr in polys:
                if pts2 == "spear":
                    a, bb = colr
                    dr.line([a[:2], bb[:2]], fill=(150, 100, 55), width=3)
                    dr.ellipse([bb[0] - 3, bb[1] - 3, bb[0] + 3, bb[1] + 3], fill=(80, 230, 215))
                else:
                    dr.polygon(pts2, fill=colr, outline=(10, 12, 20))
            fmin = min(foot_min_y(W, l) for l in LEGS)
            tip_y = mvec(H, (0, 0, 22))[1]
            if c == 0:
                dr.text((c * cw + 4, r * chh + 3), name, fill=(240, 240, 255))
            dr.text((c * cw + 4, r * chh + chh - 26), f"t={tt:.2f} pie={fmin:+.1f}", fill=(170, 190, 220))
            dr.text((c * cw + 4, r * chh + chh - 14), f"punta={tip_y:+.1f}", fill=(170, 190, 220))
    img.save(out_path)
    print("render:", out_path)


def revisar(all_frames):
    """Informe de calidad: pies vs suelo y brazos dentro de cabeza/torso."""
    ok = True
    for name, frames in all_frames.items():
        pie_min, pie_max, pen_max, peor = 99.0, -99.0, 0.0, None
        for t, p in frames:
            W = fk(p)
            W["_head_inv"], W["_torso_inv"] = inv_rigid(W["head"]), inv_rigid(W["torso"])
            f = min(foot_min_y(W, l) for l in LEGS)
            pie_min, pie_max = min(pie_min, f), max(pie_max, f)
            for arm in ("right_arm", "left_arm"):
                d = arm_penetration(W, arm, p[arm])
                if d > pen_max:
                    pen_max, peor = d, (round(t, 3), arm)
        bad = pie_min < -0.3 or pen_max > PEN_TOL + 0.1
        ok = ok and not bad
        print(f"  {'MAL' if bad else 'ok '} {name:14s} largo={frames[-1][0]:.2f}s  pie min={pie_min:+.2f} max={pie_max:+.2f}"
              f"  choque brazo max={pen_max:.2f}px {peor if pen_max > PEN_TOL else ''}")
    print("Todo en orden." if ok else "Hay problemas: revisa las lineas MAL.")
    return ok


def main():
    frames = build_all()
    if "--revisar" in sys.argv:      # solo informa, no escribe nada
        revisar(frames)
        return
    if "--render" in sys.argv:
        out = Path(sys.argv[sys.argv.index("--render") + 1])
        render(frames, out)
        if "--solo-render" in sys.argv:
            return
    write_bbmodel(frames)


if __name__ == "__main__":
    main()
