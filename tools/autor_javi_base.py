# -*- coding: utf-8 -*-
"""Animaciones base de Javi (quieto, caminar y correr en las 4 direcciones, con lanza, sin lanza y despierto).

  python tools/autor_javi_base.py [--salida carpeta] [--revisar]      sin --salida escribe en personajes/javi/Animation
  python tools/previa_clips.py hoja|video|medir ...                   para verlas sin abrir el juego

Cómo están hechas (todo en la convención del juego: frente = +z, izquierda del personaje = +x, píxeles):
  - Los pies mandan. Cada pie apoyado va clavado al piso: el clip guarda `paso` (bloques que avanza por ciclo) y el juego adelanta el
    ciclo según la velocidad real, así no patina a ninguna velocidad. En el aire sigue una curva que sale y llega con la misma velocidad.
  - La cadera baja al recibir el peso y sube al empujar; los hombros giran al revés que la cadera y llegan un poco después; los brazos
    y la lanza todavía después; la cabeza queda quieta mirando al frente.
  - Las piernas del modelo no doblan: la rodilla se cuenta metiendo la pierna en la cadera (sin estirar ni aplastar nada).
  - En guardia (combate, de costado y hacia atrás) la lanza va cargada atrás y la mano izquierda adelante: de ahí sale la estocada.
"""
import json
import math
import os
import sys

import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, 'bbs_puente'))
from conversion import rot_xyz_three as R3  # noqa: E402

DESTINO = os.path.join(os.path.dirname(AQUI), 'personajes', 'javi', 'Animation')
TAU, G = 2 * math.pi, math.radians(1)
sen = lambda f, d=0.0: math.sin(TAU * (f - d))
cos = lambda f, d=0.0: math.cos(TAU * (f - d))


# ============================================================================= cuentas
def ypr(yaw, cabeceo=0.0, ladeo=0.0):
    """giro en el mundo, en grados: yaw + = hacia su izquierda · cabeceo + = adelante · ladeo + = hacia su derecha"""
    return R3([0, yaw * G, 0]) @ R3([cabeceo * G, 0, 0]) @ R3([0, 0, ladeo * G])


def euler(M, prev=None):
    """matriz -> ángulos de three.js (XYZ), en la rama más cercana al cuadro anterior"""
    sy = max(-1.0, min(1.0, M[0, 2])); b = math.asin(sy)
    a, c = (math.atan2(-M[1, 2], M[2, 2]), math.atan2(-M[0, 1], M[0, 0])) if abs(sy) < .99999 else (math.atan2(M[2, 1], M[1, 1]), 0.0)
    if prev is None:
        return [a, b, c]
    w = lambda x, p: p + (x - p + math.pi) % TAU - math.pi
    return min(([w(q[i], prev[i]) for i in range(3)] for q in ([a, b, c], [a + math.pi, math.pi - b, c + math.pi])), key=lambda q: sum((q[i] - prev[i]) ** 2 for i in range(3)))


def curva(f, claves, L=1.0):
    """curva que se repite (Hermite, tangentes por diferencia centrada). claves = [(fase, valor o tupla), ...]"""
    n = len(claves); f = f % L
    T = [k[0] for k in claves]; V = [np.atleast_1d(np.array(k[1], float)) for k in claves]
    i = max([j for j in range(n) if T[j] <= f + 1e-12], default=n - 1)
    t = lambda j: T[j % n] + L * (j // n)
    v = lambda j: V[j % n]
    if T[0] > f:
        f += L; i = n - 1
    m = lambda j: (v(j + 1) - v(j - 1)) / (t(j + 1) - t(j - 1))
    h = t(i + 1) - t(i); u = (f - t(i)) / h
    r = (2 * u ** 3 - 3 * u ** 2 + 1) * v(i) + (u ** 3 - 2 * u ** 2 + u) * h * m(i) + (3 * u ** 2 - 2 * u ** 3) * v(i + 1) + (u ** 3 - u ** 2) * h * m(i + 1)
    return r if len(r) > 1 else float(r[0])


def apuntar(d, frente):
    """giro cuyo -y (el largo del brazo o la pierna) apunta a d, con el frente lo más cerca posible de `frente`"""
    y = -np.asarray(d, float); y /= np.linalg.norm(y)
    z = np.asarray(frente, float) - y * float(np.dot(frente, y)); z /= np.linalg.norm(z)
    return np.stack([np.cross(y, z), y, z], 1)


class Pose:
    """arma un cuadro desde cosas del mundo (cadera, torso, manos, pies, lanza) y lo pasa a los canales del clip"""

    def __init__(self, prev):
        self.prev, self.v = prev, {}

    def _r(self, p, M):
        e = self.prev[p] = euler(M, self.prev.get(p))
        self.v.update({p + 'x': e[0], p + 'y': e[1], p + 'z': e[2]})

    def cadera(self, pos, R):
        """pos = centro de la cadera (de pie: y = 12)"""
        self.RI, self.H = R, np.array(pos, float); self._r('i', R)
        o = self.H + R @ [0, 4, 0]; self.v.update(bx=o[0], by=o[1] - 16, bz=o[2])

    def torso(self, R):
        self.RT = R; self._r('t', self.RI.T @ R)

    def cabeza(self, R):
        self._r('h', self.RT.T @ R)

    def hombro(self, s):
        return self.H + self.RT @ [s * 6, 10, 0]

    def brazo(self, s, adelante, abre, gira=0.0, sube=0.0, saca=0.0):
        """s = +1 izquierdo, -1 derecho. Respecto del torso: adelante + = hacia el frente, abre + = se separa, gira + = hacia adentro"""
        p = 'al' if s > 0 else 'ar'
        L = R3([0, -s * gira * G, 0]) @ R3([0, 0, s * abre * G]) @ R3([-adelante * G, 0, 0])
        self._r(p, L); self.v.update({p + 'py': sube, p + 'pz': saca})
        self._mano(s, self.RT @ L, np.array([0, sube, saca]))

    def brazo_a(self, s, d, sube=0.0, saca=0.0):
        """el brazo apunta a una dirección del mundo (para los que van casi horizontales)"""
        p = 'al' if s > 0 else 'ar'; R = apuntar(d, [0, 1, 0]); self._r(p, self.RT.T @ R); self.v.update({p + 'py': sube, p + 'pz': saca}); self._mano(s, R, np.array([0, sube, saca]))

    def _mano(self, s, R, off):
        if s < 0:
            self.RA, self.PD = R, self.hombro(s) + self.RT @ off + R @ [0, -10, 0]

    def mano(self, s, obj, estira=2.2, frente=None):
        """lleva la mano a un punto del mundo; el hombro acompaña hasta `estira` px. Devuelve lo que faltó"""
        p = 'al' if s > 0 else 'ar'; h = self.hombro(s); d = np.array(obj, float) - h; L = np.linalg.norm(d)
        R = apuntar(d, self.RT @ [0, 0, 1] if frente is None else frente); k = max(-estira, min(estira, L - 10)); off = self.RT.T @ (d / L * k)
        self._r(p, self.RT.T @ R); self.v.update({p + 'px': off[0], p + 'py': off[1], p + 'pz': off[2]}); self._mano(s, R, off)
        return abs(L - 10 - k)

    def lanza(self, d, corre=0.0):
        """d = hacia dónde apunta la punta en el mundo · corre = px que la mano agarra más cerca de la punta"""
        z = np.asarray(d, float) / np.linalg.norm(d); a = [0, 1, 0] if abs(z[1]) < .9 else self.RT @ [0, 0, -math.copysign(1, z[1])]
        x = np.cross(a, z); x /= np.linalg.norm(x); R = np.stack([x, np.cross(z, x), z], 1)
        self._r('s', self.RA.T @ R); self.DL = z; o = self.RA.T @ (-z * corre)
        self.corre = corre
        if corre or self.prev.get('corre'):
            self.prev['corre'] = True; self.v.update(spx=o[0], spy=o[1], spz=o[2])

    def asta(self, z):
        """punto de la lanza a z px de la mano derecha (+ hacia la punta)"""
        return self.PD + self.DL * z

    def pie(self, s, x, z, y=0.0, frente=None, corto=3.7):
        """suela en (x, z) con su punto más bajo a la altura y; la pierna se mete en la cadera lo que haga falta. Devuelve el error"""
        p = 'll' if s > 0 else 'lr'; h = self.H + self.RI @ [s * 2, 0, 0]; fr = self.RI @ [0, 0, 1] if frente is None else frente
        c = np.array([x, y, z], float); R = np.eye(3)
        for _ in range(12):
            R = apuntar(c - h, fr); c[1] = y + 2 * abs(R[1, 0]) + 2 * abs(R[1, 2])
        d = c - h; L = np.linalg.norm(d); k = max(0.0, min(corto, 12 - L)); off = self.RI.T @ (-d / L * k)
        self._r(p, self.RI.T @ R); self.v.update({p + 'px': off[0], p + 'py': off[1], p + 'pz': off[2]})
        return L - (12 - k)


def zancada(f, paso, apoyo, adelante, alto, patada, rodilla):
    """recorrido de un pie en la dirección en que avanza: (distancia desde la cadera, altura). f=0: pisa.
    adelante = dónde pisa · alto/patada/rodilla = altura al pasar por abajo, distancia hacia atrás y hacia adelante en el aire"""
    f %= 1.0; atras = adelante - paso * apoyo
    if f <= apoyo:
        return adelante - paso * f, 0.0
    u = (f - apoyo) / (1 - apoyo); vel = -paso * (1 - apoyo)
    K = [(0.0, atras, 0.0), (.20, atras - patada, alto * 1.25), (.50, atras * .1 + adelante * .1, alto), (.80, adelante + rodilla, alto * 1.0), (1.0, adelante, 0.0)]
    M = [(vel, alto * 3.4)] + [tuple((K[i + 1][c] - K[i - 1][c]) / (K[i + 1][0] - K[i - 1][0]) for c in (1, 2)) for i in (1, 2, 3)] + [(vel, -alto * 2.6)]
    i = max(j for j in range(4) if K[j][0] <= u + 1e-12); h = K[i + 1][0] - K[i][0]; w = (u - K[i][0]) / h
    H = (2 * w ** 3 - 3 * w ** 2 + 1, (w ** 3 - 2 * w ** 2 + w) * h, 3 * w ** 2 - 2 * w ** 3, (w ** 3 - w ** 2) * h)
    a, b = (H[0] * K[i][c + 1] + H[1] * M[i][c] + H[2] * K[i + 1][c + 1] + H[3] * M[i + 1][c] for c in (0, 1))
    return a, max(0.0, b)


FALLAS = []


def hornear(nombre, L, hz, fn, **extra):
    n = int(round(L * hz)); prev = {}
    for _ in range(2):                             # la primera vuelta solo deja la rama de los giros lista para que el bucle cierre
        filas = []
        for i in range(n + 1):
            p = Pose(prev); falta = fn(p, i / n)
            for q, e in (falta or {}).items():
                if e > .35:
                    FALLAS.append((nombre, q, round(i / n, 3), round(e, 2)))
            filas.append(p.v)
    ch = sorted({c for v in filas for c in v}); base = {'alz': .06, 'arz': -.06}
    A = np.array([[v.get(c, 0.0) for c in ch] for v in filas])
    for j, c in enumerate(ch):                     # vueltas enteras de más
        if c[-1] in 'xyz' and c[:-1] in ('i', 't', 'h', 'al', 'ar', 'll', 'lr', 's'):
            A[:, j] -= TAU * round(A[0, j] / TAU)
    A[-1] = A[0]
    ok = [j for j, c in enumerate(ch) if np.abs(A[:, j] - base.get(c, 0.0)).max() > 1e-4]
    return dict(length=round(L, 4), loop=True, contacts=[], channels=[ch[j] for j in ok],
                samples=[[round(L * i / n, 5)] + [round(float(A[i, j]), 5) for j in ok] for i in range(n + 1)], sinLag=True, **extra)


# ============================================================================= la lanza y las manos
def guardia(p, tor, alto=0.0, avanza=0.0, punta=(0.0, 0.0), izq=(0.0, 0.0)):
    """guardia de lancero: la lanza cargada atrás, a la altura de la cadera y apuntando al rival; la mano izquierda adelante midiendo
    la distancia. De acá sale la primera estocada. tor = hacia dónde mira el pecho (negativo: hombro izquierdo adelante)"""
    h = p.hombro(-1); a = ypr(tor * .5)
    f = {'mano d': p.mano(-1, h + a @ [-2.0, -8.7 + alto, -3.6 + avanza], estira=1.2)}
    p.lanza(ypr(3.5 + punta[0], 2.5 + punta[1]) @ [0, 0, 1])
    p.brazo_a(1, ypr(-7 + izq[0], 17 + izq[1]) @ [0, 0, 1], sube=.5 + alto * .5, saca=.9)
    return f


# ============================================================================= quieto
def respira(t, T, fuerza=1.0):
    """inhala en el 40 % del tiempo, exhala más lento: 0 = vacío, 1 = lleno"""
    return fuerza * curva(t % T, [(0, 0.0), (.40 * T, 1.0), (.52 * T, .97), (.86 * T, .08)], T)


def idle(p, u):
    """relajado, con la lanza parada en el piso al costado: el cuerpo respira y cambia el peso, la lanza no se mueve del lugar"""
    L = 5.6; t = u * L; r = respira(t, 2.8, .9 + .1 * sen(u)); peso = curva(u, [(0, 0.0), (.18, .15), (.42, 1.0), (.72, .9), (.92, .1)])
    mira = curva(u, [(0, 0.0), (.30, -1.0), (.44, -4.0), (.54, 21.0), (.72, 23.0), (.84, 3.0)]); r2 = respira(t - .16, 2.8)
    p.cadera([.9 - 1.5 * peso, 11.72 + .16 * r, .1], ypr(9, 1, -2.2 + 4.0 * peso))
    p.torso(ypr(12 + 1.5 * peso, 1.6 - 2.4 * r, 1.4 - 2.6 * peso))
    p.cabeza(ypr(4 + mira, 3.5 - 1.6 * r2, 1.2 - 2.0 * peso + .05 * mira))
    f = {'mano d': p.mano(-1, [-10.2, 13.2, 3.6], estira=2.6)}
    p.lanza([-.05, 1, .03], corre=2.1)
    p.brazo(1, 3 + 2.2 * r2 - 2 * peso, 8 + 1.6 * r2, 14, sube=.42 * r2)
    f['pie d'] = p.pie(-1, -3.4, 2.6, frente=ypr(-16) @ [0, 0, 1]); f['pie i'] = p.pie(1, 3.2, -1.6, frente=ypr(20) @ [0, 0, 1])
    return f


def idle_sin_arma(p, u):
    """lo mismo sin la lanza en la mano: suelto, cambia el peso y afloja el cuello una vez por vuelta"""
    L = 5.6; t = u * L; r = respira(t, 2.8, .9 + .1 * sen(u)); r2 = respira(t - .16, 2.8); peso = curva(u, [(0, 0.0), (.16, .1), (.40, 1.0), (.70, .92), (.90, .08)])
    cuello = curva(u, [(0, 0.0), (.50, 0.0), (.58, 1.0), (.66, .25), (.73, -.75), (.82, 0.0)]); mira = curva(u, [(0, 0.0), (.10, 0.0), (.20, -15.0), (.36, -16.0), (.46, 0.0), (.9, 0.0)])
    p.cadera([.9 - 1.8 * peso, 11.72 + .16 * r, 0], ypr(6 - 4 * peso, 1, -2.4 + 4.8 * peso))
    p.torso(ypr(8 - 7 * peso + .25 * mira, 1.8 - 2.6 * r, 1.6 - 3.2 * peso))
    p.cabeza(ypr(2 + mira, 4 - 1.6 * r2 - 2 * abs(cuello), 1.0 - 2.0 * peso + 11 * cuello))
    p.brazo(-1, 4 + 2.2 * r2 + 3 * peso, 8 + 1.6 * r2, 13, sube=.42 * r2 + .5 * max(0, cuello)); p.brazo(1, 7 + 2.2 * r2 - 4 * peso, 8 + 1.6 * r2, 13, sube=.42 * r2 + .5 * max(0, -cuello))
    return {'pie d': p.pie(-1, -3.2, 1.9, frente=ypr(-14) @ [0, 0, 1]), 'pie i': p.pie(1, 3.2, -1.5, frente=ypr(18) @ [0, 0, 1])}


def idle_combate(p, u):
    """guardia baja: rebota apenas en la punta de los pies, el peso va y viene y la punta de la lanza busca al rival"""
    b = curva(u * 2, [(0, 0.0), (.42, 1.0), (.55, .95)]); b2 = curva(u * 2 - .09, [(0, 0.0), (.42, 1.0), (.55, .95)]); av = sen(u, .04)
    p.cadera([.2 + .3 * cos(u), 9.7 + .62 * b, .3 + .8 * av], ypr(-24, 4, .8 * av))
    p.torso(ypr(-33 + 2.0 * av, 13 - 2.6 * b2 + 1.2 * av, 1.5))
    p.cabeza(ypr(-2, 5 - .8 * b2, 1.8 + 1.0 * sen(u, .2)))
    f = guardia(p, -33, alto=.4 * b2, avanza=.5 * sen(u, .10), punta=(1.8 * sen(u, .16), 1.7 * cos(u * 2, .16)), izq=(2.5 * sen(u, .13), 3.0 * cos(u * 2, .14)))
    f['pie d'] = p.pie(-1, -3.7, -6.0, frente=ypr(-48) @ [0, 0, 1]); f['pie i'] = p.pie(1, 3.0, 6.6, frente=ypr(-4) @ [0, 0, 1])
    return f


def idle_despierto(p, u):
    """con todo el poder: piernas abiertas, pecho afuera, la lanza baja al costado y la mirada fija por debajo de las cejas"""
    r = curva(u * 2, [(0, 0.0), (.38, 1.0), (.50, .96), (.85, .05)]); r2 = curva(u * 2 - .10, [(0, 0.0), (.38, 1.0), (.50, .96), (.85, .05)]); tiembla = .22 * sen(u * 19) + .16 * sen(u * 31, .3)
    p.cadera([0, 10.35 + .55 * r, .2], ypr(10, 3, .8 * sen(u)))
    p.torso(ypr(14 + 1.5 * sen(u, .1), 9 - 6.5 * r + tiembla, -1.0 + .8 * sen(u, .1)))
    p.cabeza(ypr(2, 11 - 2.2 * r2, 1.5 * sen(u, .2)))
    p.brazo(-1, -14 + 3 * r2, 34 + 4.5 * r2 + tiembla * 2, 0, sube=.7 * r2)
    p.lanza(ypr(-158 + 2.5 * sen(u, .15), 20 - 2.5 * r2 + tiembla) @ [0, 0, 1])
    p.brazo(1, 6 + 3 * r2, 30 + 5 * r2 - tiembla * 2, 16, sube=.7 * r2)
    return {'pie d': p.pie(-1, -5.0, 3.0, frente=ypr(-14) @ [0, 0, 1]), 'pie i': p.pie(1, 4.9, -2.6, frente=ypr(30) @ [0, 0, 1])}


# ============================================================================= correr
PASO_CORRER, PASO_CAMINAR, PASO_LADO, PASO_ATRAS = 4.0, 2.25, 2.55, 2.45
LARGO = {False: 1.10, True: 1.28}                  # zancada de costado y hacia atrás: caminando y corriendo (con shift lock va a 5.4 bloques/s caminando)


def correr(p, f, modo='lanza'):
    """carrera con vuelo: pisa adelante, se hunde, empuja y despega. f=0 pisa el derecho, f=.5 el izquierdo"""
    P, ap = PASO_CORRER * 16, .27; ninja = modo == 'ninja'; g = f * 2                    # g: dos golpes por ciclo
    Y = [(0, 10.55), (.20, 9.75), (.54, 9.95), (.79, 12.5)]; y = curva(g, Y); y2 = curva(g - .10, Y)
    p.cadera([.55 * -sen(f, .0), y, .4 * cos(g, .55)], ypr(15 * cos(f, .02), 9 + (3 if ninja else 0), -4.0 * sen(f, .02)))
    incl = (40 if ninja else 27) + 3.4 * cos(g, .22)
    p.torso(ypr((-9 if ninja else -15) * cos(f, .055), incl, 3.2 * sen(f, .06)))
    p.cabeza(ypr(2.5 * cos(f, .10), 5 + 1.1 * (11 - y2), 1.6 * sen(f, .10)))
    s1, s2 = cos(f, .045), cos(f, .545)
    pump = lambda s, k: p.brazo(s, 14 + 60 * k, 11 + 5 * abs(k), 20 * max(0, k) - 6 * max(0, -k), sube=.45 + .5 * max(0, k), saca=.9 * k)
    if modo == 'sin':
        pump(-1, s2); pump(1, s1)
    else:                                          # la lanza va tirada hacia atrás, a la altura de la cadera, y rebota después que el cuerpo
        reb = curva(g - .17, [(0, 0.0), (.24, -1.0), (.56, 0.0), (.80, 1.0)])
        p.brazo(-1, (-34 if ninja else -13) + 8 * s2 - 3 * reb, 25 + 3 * reb, -6, sube=.3 + .3 * reb, saca=-.5)
        p.lanza(ypr(180 + 13 + 5 * cos(f, .12), 3 - 5.0 * curva(g - .24, [(0, 0.0), (.24, -1.0), (.56, 0.0), (.80, 1.0)])) @ [0, 0, 1])
        if ninja:
            p.brazo(1, -40 + 7 * s1 - 3 * reb, 23 + 3 * reb, -6, sube=.3 + .3 * reb, saca=-.5)
        else:
            pump(1, s1)
    e = {}
    for s, ff in ((-1, f), (1, f + .5)):
        d, h = zancada(ff, P, ap, 8.5, 4.3, 3.4, 3.0)
        r = p.pie(s, s * 1.5, d, h, frente=[s * .05, 0, 1]); e['pie d' if s < 0 else 'pie i'] = r if ff % 1 <= ap else 0
    return e


# ============================================================================= caminar
def caminar(p, f, modo='lanza'):
    """camina con peso: talón, el cuerpo pasa por arriba de la pierna apoyada y los hombros acompañan al revés que la cadera"""
    P, ap = PASO_CAMINAR * 16, .5; g = f * 2; desp = modo == 'despierto'
    y = curva(g, [(0, 10.1), (.16, 10.05), (.55, 11.5), (.84, 10.75)])
    p.cadera([-1.0 * sen(f, .03), y, .25 * cos(g, .5)], ypr(11 * cos(f, .01), 2, -3.6 * sen(f, .02)))
    p.torso(ypr(-10 * cos(f, .05) + (6 if modo != 'sin' else 0), (12 if desp else 7) + 1.8 * cos(g, .14), 3.8 * sen(f, .06)))
    p.cabeza(ypr(1.5 * cos(f, .1), (9 if desp else 3.5) + .9 * cos(g, .22), 1.5 * sen(f, .1)))
    s1, s2 = cos(f, .05), cos(f, .55); reb = cos(g, .30)
    libre = lambda s, k: p.brazo(s, 5 + 33 * k, 8 + 2.5 * abs(k), 12 * max(0, k), sube=.25 + .2 * reb, saca=.5 * k)
    if modo == 'sin':
        libre(-1, s2)
    elif desp:                                     # la arrastra al costado, la punta atrás casi rozando el piso
        p.brazo(-1, -20 + 8 * s2, 26 + 1.5 * reb, 0, sube=.4 + .25 * reb); p.lanza(ypr(-162 + 4 * cos(f, .14), 17 + 1.6 * cos(g, .4)) @ [0, 0, 1])
    else:                                          # la lleva baja, lista, con la punta adelante
        p.brazo(-1, 24 + 13 * s2, 15 + 1.5 * reb, 6, sube=.35 + .25 * reb, saca=.5); p.lanza(ypr(7 + 4 * cos(f, .64), 15 + 3.0 * cos(g, .42) - 3 * s2) @ [0, 0, 1])
    libre(1, s1)
    e = {}
    for s, ff in ((-1, f), (1, f + .5)):
        d, h = zancada(ff, P, ap, 8.9, 1.6, .3, .6)
        r = p.pie(s, s * 1.8, d, h, frente=[s * .10, 0, 1]); e['pie d' if s < 0 else 'pie i'] = r if ff % 1 <= ap else 0
    return e


# ============================================================================= en guardia: atrás y a los costados
def moverse(p, f, dir_, rapido=False, arma=True):
    """se mueve sin dejar de mirar al rival: la cadera gira hacia donde va y la lanza sigue apuntando al frente.
    dir_ = 'atras', 'izq', 'der'"""
    k = LARGO[rapido]; P = (PASO_ATRAS if dir_ == 'atras' else PASO_LADO) * 16 * k; ap = .385 if not rapido else .33; g = f * 2; z = 1.0 if rapido else 0.0
    y = curva(g, [(0, 10.25), (.20, 9.6), (.55, 9.95), (.78 - .06 * z, 9.8), (.90 - .02 * z, 10.8 + .7 * z)]); av = curva(g - .1, [(0, 0.0), (.20, -1.0), (.60, .2), (.88, 1.0)])
    if dir_ == 'atras':
        m, giro, tor, inc, lad = np.array([0, -1.0]), -20, -31, 7, 0
    elif dir_ == 'izq':
        m, giro, tor, inc, lad = np.array([1.0, 0]), 44, -10, 12, -5
    else:
        m, giro, tor, inc, lad = np.array([-1.0, 0]), -56, -36, 12, 5
    if not arma:                                   # sin lanza no hay guardia: el pecho casi de frente y los brazos sueltos acompañan
        tor, inc = tor * .3 + giro * .22, inc - 2
    p.cadera([lad * -.06 - .5 * sen(f, .03), y, .4], ypr(0, 0, lad * .8) @ ypr(giro + 7 * cos(f, .02) * (-1 if dir_ == 'atras' else 1), 4 if dir_ != 'atras' else -2, 0))
    p.torso(ypr(tor - 4 * cos(f, .06), inc + 2.0 * cos(g, .2), lad + 1.8 * sen(f, .06)))
    p.cabeza(ypr(-2, 4 + .8 * cos(g, .25), lad * .3 + 1.0 * sen(f, .1)))
    if not arma:
        e = {}
        for s in (-1, 1):
            q = cos(f, .55 if s < 0 else .05) * (1 if dir_ != 'atras' else -1)
            p.brazo(s, 12 + (27 if rapido else 22) * q, 15 + 3 * abs(q) + 2 * av, 14 * max(0, q), sube=.35 + .3 * av, saca=.6 * q)
    else:
        e = guardia(p, tor, alto=.45 * av, punta=(2.4 * cos(f, .15), -1.6 * av), izq=(3 * cos(f, .12), -3.2 * av))
    for s, ff in ((-1, f), (1, f + .5)):
        d, h = zancada(ff, P, ap, 8.4, 2.4 * k, .8, .8)
        if dir_ == 'atras':
            q = m * d + [s * 2.1, .3]
        else:                                      # un pie pasa por adelante y el otro por atrás, sin chocarse
            q = m * d + [0, .3 + 1.7 * (1 if (s < 0) == (dir_ == 'izq') else -1)]
        r = p.pie(s, q[0], q[1], h, frente=ypr(giro) @ [0, 0, 1]); e['pie d' if s < 0 else 'pie i'] = r if ff % 1 <= ap else 0
    return e


def todos():
    c = {}
    c['idle'] = hornear('idle', 5.6, 30, idle); c['idle_sin_arma'] = hornear('idle_sin_arma', 5.6, 30, idle_sin_arma)
    c['idle_combate'] = hornear('idle_combate', 1.7, 60, idle_combate); c['idle_despierto'] = hornear('idle_despierto', 3.2, 60, idle_despierto)
    for n, m in (('caminar', 'lanza'), ('caminar_sin_arma', 'sin'), ('caminar_despierto', 'despierto')):
        c[n] = hornear(n, .72, 120, lambda p, f, m=m: caminar(p, f, m), customGait=True, paso=PASO_CAMINAR)
    for n, m in (('correr', 'lanza'), ('correr_sin_arma', 'sin'), ('correr_despierto', 'ninja')):
        c[n] = hornear(n, .50, 120, lambda p, f, m=m: correr(p, f, m), customGait=True, paso=PASO_CORRER)
    for d in ('atras', 'izq', 'der'):
        b = PASO_ATRAS if d == 'atras' else PASO_LADO
        c['caminar_' + d] = hornear('caminar_' + d, .60, 120, lambda p, f, d=d: moverse(p, f, d), customGait=True, paso=round(b * LARGO[False], 4))
        for n, r in (('caminar_', False), ('correr_', True)):
            c[n + d + '_sin_arma'] = hornear(n + d + '_sin_arma', .50 if r else .60, 120, lambda p, f, d=d, r=r: moverse(p, f, d, r, False), customGait=True, paso=round(b * LARGO[r], 4))
        c['correr_' + d] = hornear('correr_' + d, .50, 120, lambda p, f, d=d: moverse(p, f, d, True), customGait=True, paso=round(b * LARGO[True], 4))
    return c


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    a = sys.argv[1:]
    if any(x in ('-h', '--help') for x in a):
        print(__doc__); sys.exit()
    C = todos()
    if FALLAS:
        r = {}
        for n, q, f, e in FALLAS:
            k = r.setdefault((n, q), [0, 0, f]); k[0] += .5; k[1], k[2] = max((k[1], k[2]), (e, f))
        for (n, q), (c, e, f) in r.items():
            print('REVISAR %-18s %s: no llega en %d cuadros (hasta %.1f px, en %d%%)' % (n, q, c, e, f * 100))
    else:
        print('pies y manos llegan siempre')
    if '--revisar' not in a:
        d = a[a.index('--salida') + 1] if '--salida' in a else DESTINO; os.makedirs(d, exist_ok=True)
        for n, c in C.items():
            json.dump(c, open(os.path.join(d, n + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        print('%d clips en %s' % (len(C), d))
