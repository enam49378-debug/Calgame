"""
Caída Libre v3 · animación HECHA A MANO (poses clave propias, estilo anime).

Las películas BBS del usuario quedan solo como referencia de estilo y de timing: acá no se copia ni se
coloca ningún clip. Cada momento es una pose clave escrita con las herramientas del generador anime del
proyecto (tools/autor_javi_ulti_anime.py: P(), Timeline con spline continuo, follow-through por hueso,
ease "out"/"in"/"back"), más:
  - Raiz: camino de la raíz (pies) con Hermite, arcos de salto, curvas de caída y tramos con función
    (giro gigante, vuelo por la ventana).
  - Suelo: solver que apoya los pies ("pies") o el punto más bajo del cuerpo ("cuerpo") en la altura de
    la raíz, así se puede agachar, arrodillar o tirar al piso sin que nada se hunda ni flote.

Interfaz igual que caida_libre_anim.construir(): devuelve (J, V, T).
Guion (mismos momentos que usan las cámaras, la destrucción y el QTE):
  A mapa: Javi carga y la taclea contra el portal.
  B piso 22: caen montados; él le pega, ella bloquea y esquiva, lo agarra y le hace un tomoe nage;
    Javi gira, cae de pie en el TECHO, se impulsa y aterriza de superhéroe. Ella se levanta de un kip-up,
    carga con un rodillazo volador, él lo esquiva y la ahorca por la espalda; ella le da un codazo;
    él la levanta sobre la cabeza y la estrella contra el piso (h1).
  C ella cae 22 -> 19. Javi mira desde el borde, se tira al hueco girando y la encuentra de pie:
    la pisa (h2) y "surfea" encima de ella atravesando 18, 17 y 16 hasta el 15.
  D piso 15: mortal atrás. Ella se levanta furiosa, le pega en la cara, gira y le tira una patada;
    él le atrapa la pierna, la hace girar (giro gigante) y la suelta contra la ventana (h3).
  E cae dando vueltas sobre el auto (h4). Javi camina a la ventana y mira. Portales. Vuelta al mapa.
"""
import math
import os
import sys

import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(AQUI))
import autor_javi_ulti_anime as AU  # noqa: E402
import cine_comun as C  # noqa: E402
import caida_libre_guion as G  # noqa: E402
import caida_libre_anim as A  # noqa: E402

P, U, PI = AU.P, 16.0, math.pi
FH = G.FH
F15, F16, F17, F18, F19, F20, F21, F22 = (k * FH for k in (15, 16, 17, 18, 19, 20, 21, 22))
HZ, CAR, PIV = G.HZ, G.CAR, G.PIV
TECHO22 = 23 * FH - .4          # cara de abajo de la losa 23
BZ = G.BZ


# ============================================================================= poses
def K(*partes, **kw):
    """pose completa: todos los huesos en 0 + las partes (dicts de P o de K) + atajos P(**kw)"""
    out = {b: {"rot": (0.0, 0.0, 0.0), "pos": (0.0, 0.0, 0.0)} for b in AU.BONES}
    g = kw.pop("g", None)
    if g is not None:
        partes = partes + (ag(g),)
    for p in partes + (P(**kw),):
        for b, ch in p.items():
            for c, v in ch.items():
                if c in ("rot", "pos"):
                    out[b][c] = tuple(float(x) for x in v)
    return out


def ag(k):
    """agacharse: piernas más cortas (el solver de suelo baja la cadera)"""
    return P(rlp=(0, k, 0), llp=(0, k, 0))


# Javi: guardia de lancero (la misma del generador anime)
GUARDIA = K(g=1.5, lb=(5, 20, 0), lbp=(0, 0, -.3), bd=(2, 6, 0), hd=(-4, -22, 0),
            ra=(-12, 4, 16), al=(-38, -10, 4), rl=(16, 8, 5), ll=(-20, 12, -3))
# ella: guardia de puños
PUNOS = K(g=1.5, lb=(8, -15, 0), bd=(0, -5, 0), hd=(5, 15, 0), ra=(-75, -20, 0), al=(-95, 22, 0),
          rl=(-15, -10, -4), ll=(18, -8, 4))
SERIO = K(lb=(3, 0, 0), hd=(6, 0, 0), ra=(-4, 0, 6), al=(-4, 0, -6), rl=(0, 0, 2), ll=(0, 0, -2))
BOCA_ARRIBA = K(an=(-90, 0, 0), hd=(-12, 0, 0), ra=(-18, 0, 70), al=(-18, 0, -70), rl=(0, 0, 10), ll=(0, 0, -10))


class Cuerpo:
    """poses clave de un personaje. vueltas = grados que se suman al anchor X (mortales acumulados)"""

    def __init__(self):
        self.keys, self.vueltas, self.d = [], 0.0, 0.0     # d = segundos que se suman a todo lo que viene

    def k(self, t, e, pose):
        po = {b: dict(v) for b, v in pose.items()}
        a = po["anchor"]["rot"]
        po["anchor"]["rot"] = (a[0] + self.vueltas, a[1], a[2])
        self.keys.append((t + self.d, e, po))
        return self

    def correr(self, t0, t1, ciclo=.34, fase=0.0, extra=None):
        """carrera procedural del generador (piernas que aterrizan adelante, contra-rotación)"""
        n = max(2, int(round((t1 - t0) / ciclo * 6)))
        for i in range(n + 1):
            t = t0 + (t1 - t0) * i / n
            pose = K(AU.run_pose((fase + (t - t0) / ciclo) % 1.0), extra or {})
            self.k(t, "sp", pose)

    def caminar(self, t0, t1, paso=.46, base=None, cab=(6, 0, 0), lanza=(0, 0, 0)):
        """caminata seria: contacto/paso alternado, la cadera sube y baja sola por el solver"""
        n = max(2, int(round((t1 - t0) / (paso / 2))))
        for i in range(n + 1):
            t = t0 + (t1 - t0) * i / n
            s = 1 if i % 2 == 0 else -1
            if i == n:
                s = 0
            self.k(t, "sp", K(base or SERIO, lb=(6, 5 * s, 0), hd=cab, rl=(-26 * s, 0, 3), ll=(26 * s, 0, -3),
                              ra=(20 * s, 0, 6), al=(-20 * s, 0, -6), it=lanza))

    def timeline(self):
        return AU.Timeline(self.keys)


class Raiz:
    """camino de la raíz. tipo de cada clave: 'sp' (pasa sin frenar), 'para' (frena), 'golpe' (llega con
    velocidad y frena en seco), 'sale' (arranca de golpe). curva = ease del tramo que llega (ignora tangentes).
    alto = arco de salto del tramo que llega."""

    def __init__(self):
        self.ks, self.fns, self.d = [], [], 0.0

    def k(self, t, esp, pos, yaw, tipo="sp", curva=None, alto=0.0):
        self.ks.append((t + self.d, esp, tuple(pos), float(yaw), tipo, curva, alto))
        return self

    def fn(self, t0, t1, esp, f):
        d = self.d
        self.fns.append((t0 + d, t1 + d, esp, (lambda t: f(t - d)) if d else f))
        return self

    def _v(self, i):
        t, esp, p, y = self.ks[i][:4]
        return (p[0], p[1], p[2], y)

    def _tan(self, i):
        ks, n = self.ks, len(self.ks)
        tipo = ks[i][4]
        same_p = i > 0 and ks[i - 1][1] == ks[i][1]
        same_n = i < n - 1 and ks[i + 1][1] == ks[i][1]
        cero = (0.0, 0.0, 0.0, 0.0)

        def dif(a, b):
            va, vb = self._v(a), self._v(b)
            dt = ks[b][0] - ks[a][0]
            return tuple((vb[j] - va[j]) / dt for j in range(4))
        izq = dif(i - 1, i) if same_p else None
        der = dif(i, i + 1) if same_n else None
        if tipo == "para":
            return cero, cero
        if tipo == "golpe":
            return (izq or cero), cero
        if tipo == "sale":
            return cero, (der or cero)
        if izq and der:
            c = dif(i - 1, i + 1)
            return c, c
        m = izq or der or cero
        return m, m

    def __call__(self, t):
        for t0, t1, esp, f in self.fns:
            if t0 <= t < t1:
                p, y = f(t)
                return esp, p, y
        ks = self.ks
        if t <= ks[0][0]:
            v = self._v(0)
            return ks[0][1], v[:3], v[3]
        for i in range(len(ks) - 1):
            a, b = ks[i], ks[i + 1]
            if a[0] <= t < b[0]:
                if a[1] != b[1]:
                    v = self._v(i)
                    return a[1], v[:3], v[3]
                h = b[0] - a[0]
                u = (t - a[0]) / h
                va, vb = self._v(i), self._v(i + 1)
                if b[5]:
                    kk = AU.ease(b[5], u)
                    r = [va[j] + (vb[j] - va[j]) * kk for j in range(4)]
                else:
                    m0, m1 = self._tan(i)[1], self._tan(i + 1)[0]
                    h00, h10, h01, h11 = 2 * u ** 3 - 3 * u * u + 1, u ** 3 - 2 * u * u + u, -2 * u ** 3 + 3 * u * u, u ** 3 - u * u
                    r = [h00 * va[j] + h10 * h * m0[j] + h01 * vb[j] + h11 * h * m1[j] for j in range(4)]
                if b[6]:
                    r[1] += 4 * b[6] * u * (1 - u)
                return a[1], tuple(r[:3]), r[3]
        v = self._v(len(ks) - 1)
        return ks[-1][1], v[:3], v[3]


# cajas de cada parte (px, en el marco del hueso) para el solver de suelo
CAJAS = {"right_leg": (-2, 2, -12, 0, -2, 2), "left_leg": (-2, 2, -12, 0, -2, 2), "body": (-4, 4, -12, 0, -2, 2),
         "head": (-4, 4, 0, 8, -4, 4), "right_arm": (-2, 2, -10, 2, -2, 2), "left_arm": (-2, 2, -10, 2, -2, 2)}


def minimo(W, modo):
    huesos = ("right_leg", "left_leg") if modo == "pies" else tuple(CAJAS)
    m = 1e9
    for b in huesos:
        x0, x1, y0, y1, z0, z1 = CAJAS[b]
        M = W[b]
        for x in (x0, x1):
            for y in ((y0,) if modo == "pies" else (y0, y1)):
                for z in (z0, z1):
                    m = min(m, M[1][0] * x + M[1][1] * y + M[1][2] * z + M[1][3])
    return m


class Actor:
    def __init__(self, nombre, raiz, cuerpo, suelo, vida=()):
        raiz.ks.sort(key=lambda k: k[0])
        self.vida = vida
        self.nombre, self.raiz, self.tl, self.suelo = nombre, raiz, cuerpo.timeline(), suelo

    def mundo(self, t):
        esp, p, yaw = self.raiz(t)
        pose = self.tl.pose(t)
        for t0, t1, amp, hz in self.vida:          # respiración: nadie queda congelado
            w = max(0.0, min(1.0, (t - t0) / .3, (t1 - t) / .3)) * amp
            if w > 0:
                a = math.sin(2 * PI * hz * t) * w
                b = math.sin(2 * PI * hz * t - .7) * w
                AU.add(pose, "body", "rot", (-1.5 * a, .5 * math.sin(1.9 * t) * w, 0))
                AU.add(pose, "head", "rot", (1.3 * b, 1.4 * math.sin(.9 * t + 1) * w, .6 * math.sin(1.3 * t) * w))
                AU.add(pose, "right_arm", "rot", (1.2 * b, 0, 1.6 * a))
                AU.add(pose, "left_arm", "rot", (1.2 * b, 0, -1.6 * a))
                AU.add(pose, "right_arm", "pos", (0, .25 * a, 0))
                AU.add(pose, "left_arm", "pos", (0, .25 * a, 0))
        W = C.world(pose)
        off = 0.0
        for t0, t1, modo in self.suelo:
            if t0 <= t <= t1:
                w = min(1.0, (t - t0) / .05 if t0 > 0 else 1.0, (t1 - t) / .05)
                off += max(0.0, w) * -minimo(W, modo)
        Rt = C.mmul([[1, 0, 0, p[0] * U], [0, 1, 0, p[1] * U + off], [0, 0, 1, p[2] * U], [0, 0, 0, 1]], C.ry(yaw))
        return esp, {b: C.mmul(Rt, W[b]) for b in C.ORDER}

    def pose(self, t):
        esp, W = self.mundo(t)
        return esp, A.local_de_mundo(W)


def unit(dx, dz):
    l = math.hypot(dx, dz) or 1.0
    return dx / l, dz / l


# ============================================================================= guion
def guion_crudo():
    """las poses clave y los caminos, en tiempo de guion (sin ritmo ni física)"""
    # tiempos de la parte nueva (mapa y cielo), en segundos desde el principio
    N = dict(gancho=.70, apice=1.12, martillo=1.52, hueco=1.64, cutIn=2.02, jSale=2.30, despierta=2.86, aire1=3.20, aire2=3.58,
             aire3=3.80, choqueP=4.12, impulso=4.40, palma=4.60, azotea=5.25, b25=5.33, b24=5.41, b23=5.49, choque22=5.57, arrastre=5.94)
    # tiempos de la pelea en el edificio (se corren DX segundos: antes empezaba a los 1.2 s)
    T = dict(vuelta=1.70, lanza=2.30, techo=2.50, aterriza22=2.92,
             carga=3.07, esquive=3.52, agarre=3.90, ahogo=4.15, codazo=4.53, h1=5.07, b21=5.21, b20=5.35, l19=5.51,
             levanta19=5.96, salto=6.41, h2=7.03, b18=7.15, b17=7.27, b16=7.39, l15=7.53, levanta15=7.95,
             golpe15=9.13, golpe15b=9.61, agarra2=9.77, gira=10.62, h3=11.37, camina=11.92, borde=13.15, h4=13.92)
    J, V = Cuerpo(), Cuerpo()
    RJ, RV = Raiz(), Raiz()
    m, s = "mapa", "set"

    # ------------------------------------------------------------------ A. mapa: gancho para arriba y martillazo contra el piso
    RJ.k(0, m, (0, 0, -1.5), 0, "para").k(.24, m, (0, 0, -1.52), 0, "para").k(.34, m, (0, 0, -1.05), 0, "sale")
    RJ.k(.52, m, (0, 0, .35), 0, "sp").k(.62, m, (0, 0, .98), 0, "sp").k(.70, m, (0, .04, 1.18), 0, "golpe")
    RJ.k(.74, m, (0, .22, 1.20), 0, "sale").k(.92, m, (0, 3.1, 1.22), 0, "sp").k(1.12, m, (0, 5.0, 1.22), 0, "sp")
    RJ.k(1.30, m, (0, 5.55, 1.28), 0, "sp").k(1.45, m, (0, 5.6, 1.30), 0, "para").k(1.52, m, (0, 4.98, 1.66), 0, "golpe", curva="in")
    RJ.k(1.62, m, (0, 5.25, 1.72), 0, "para").k(2.00, m, (0, -3.2, 2.30), 0, "golpe", curva="in")
    J.k(0, "io", GUARDIA).k(.10, "sp", K(GUARDIA, bd=(5, 6, 0)))
    J.k(.24, "in", K(g=5.5, la=(10, 0, 0), lb=(36, 0, 0), bd=(5, 0, 0), hd=(-28, 0, 0), ra=(58, 0, 12), al=(58, 0, -12),
                     rl=(-25, 0, 3), ll=(25, 0, -3)))
    ninja = lambda sgn: K(g=2, la=(24, 0, 0), lb=(32, 0, 0), bd=(4, 0, 0), hd=(-22, 0, 0), ra=(74, 0, 8), al=(76, 0, -8),
                          rl=(-48 * sgn, 0, 2), ll=(44 * sgn, 0, -2))
    J.k(.34, "out", ninja(1)).k(.44, "sp", ninja(-1)).k(.53, "sp", ninja(1))
    J.k(.61, "io", K(g=7, la=(6, 0, 0), lb=(34, 44, 0), bd=(4, 12, 0), hd=(-22, -34, 0), ra=(38, 0, 14), al=(-70, 12, 0), rl=(20, 0, 5), ll=(-34, 0, -4)))
    GANCHO = K(la=(-4, 0, 0), lb=(-16, -34, 0), bd=(-8, -14, 0), hd=(-34, 28, 0), ra=(-168, 0, -4), al=(34, 0, -26), rl=(6, 0, 3), ll=(38, 0, -3))
    J.k(.70, "out", GANCHO).k(.84, "sp", K(GANCHO, lb=(-20, -44, 0), ra=(-178, 0, -6), rl=(14, 0, 3), ll=(-55, 0, -3), llp=(0, 4, 0)))
    J.k(1.02, "sp", K(g=4, lb=(6, -8, 0), hd=(12, 4, 0), ra=(-140, 0, -14), al=(-110, 0, 20), rl=(-50, 0, 6), ll=(-70, 0, -6)))
    ARCO = K(an=(-18, 0, 0), lb=(-34, 0, 0), bd=(-10, 0, 0), hd=(44, 0, 0), ra=(-196, -6, 12), al=(-196, 6, -12), rl=(46, 0, 8), ll=(34, 0, -8), rlp=(0, 3, 0))
    J.k(1.18, "sp", K(ARCO, an=(-8, 0, 0), lb=(-20, 0, 0), ra=(-172, -4, 4), al=(-172, 4, -4), rl=(10, 0, 8), ll=(-10, 0, -8)))
    J.k(1.44, "io", ARCO)
    MARTILLO = K(an=(38, 0, 0), lb=(52, 0, 0), bd=(12, 0, 0), hd=(8, 0, 0), ra=(-58, -14, 0), al=(-58, 14, 0), rl=(18, 0, 7), ll=(-24, 0, -7), llp=(0, 4, 0))
    J.k(1.52, "out", MARTILLO).k(1.61, "io", K(MARTILLO, an=(70, 0, 0), lb=(58, 0, 0), ra=(-40, -14, 0), al=(-40, 14, 0)))
    BALA = K(an=(158, 0, 0), lb=(4, 0, 0), hd=(-34, 0, 0), ra=(16, 0, 9), al=(16, 0, -9), rl=(4, 0, 3), ll=(-6, 0, -3))
    J.k(1.80, "io", BALA).k(2.00, "sp", BALA)

    RV.k(0, m, (0, 0, 1.9), PI, "para").k(.69, m, (0, 0, 1.94), PI, "para").k(.74, m, (0, .5, 2.02), PI, "sale")
    RV.k(.92, m, (0, 3.35, 2.18), PI, "sp").k(1.12, m, (0, 4.5, 2.30), PI, "sp").k(1.30, m, (0, 4.72, 2.36), PI, "sp")
    RV.k(1.50, m, (0, 4.6, 2.40), PI, "para").k(1.53, m, (0, 4.3, 2.41), PI, "sale").k(1.64, m, (0, -.86, 2.45), PI, "sp", curva="lin")
    RV.k(1.74, m, (0, -4.5, 2.45), PI, "sp").k(2.00, m, (0, -14, 2.45), PI, "sp")
    V.k(0, "io", PUNOS).k(.24, "sp", K(PUNOS, bd=(3, -5, 0))).k(.44, "io", K(PUNOS, g=2.5, hd=(-10, 10, 0)))
    V.k(.62, "in", K(PUNOS, g=3.5, hd=(-14, 0, 0), ra=(-100, -25, 0), al=(-105, 25, 0)))
    V.k(.69, "in", K(PUNOS, g=3.5, hd=(-16, 0, 0), ra=(-108, -28, 0), al=(-112, 28, 0)))
    VOLADA = K(an=(-30, 0, 0), lb=(-26, 0, 0), bd=(-8, 0, 0), hd=(-52, 0, 0), ra=(-40, 0, 48), al=(-34, 0, -52), rl=(26, 0, 7), ll=(40, 0, -7))
    V.k(.76, "out", VOLADA).k(.94, "sp", K(VOLADA, an=(-62, 0, 0), ra=(-10, 0, 60), al=(0, 0, -62), rl=(34, 0, 9), ll=(18, 0, -9)))
    FLOJA = K(BOCA_ARRIBA, lb=(-24, 0, 0), hd=(-40, 6, 0), ra=(24, 0, 58), al=(34, 0, -52), rl=(38, 0, 8), ll=(24, 0, -10))
    V.k(1.16, "sp", FLOJA).k(1.40, "sp", K(FLOJA, an=(-97, 0, 0), hd=(-46, 10, 0), ra=(32, 0, 50), rl=(30, 0, 8), ll=(38, 0, -10))).k(1.50, "sp", FLOJA)
    PARTIDA = K(BOCA_ARRIBA, lb=(34, 0, 0), bd=(8, 0, 0), hd=(26, 0, 0), ra=(-96, 0, 12), al=(-88, 0, -14), rl=(-58, 0, 8), ll=(-46, 0, -8))
    V.k(1.535, "out", PARTIDA).k(1.64, "out", K(BOCA_ARRIBA, lb=(-14, 0, 0), hd=(-30, 0, 0), ra=(-20, 0, 78), al=(-16, 0, -80), rl=(6, 0, 12), ll=(2, 0, -12)))
    CAE = K(BOCA_ARRIBA, hd=(-30, 0, 0), ra=(-125, 0, 30), al=(-118, 0, -30), rl=(-45, 0, 8), ll=(-30, 0, -8))
    LATIGO = K(BOCA_ARRIBA, hd=(-5, 0, 0), ra=(-55, 0, 55), al=(-60, 0, -55), rl=(-15, 0, 8), ll=(-5, 0, -8))
    PLANA = K(BOCA_ARRIBA, hd=(-25, 0, 0), ra=(-12, 0, 78), al=(-12, 0, -78), rl=(2, 0, 12), ll=(2, 0, -12))
    V.k(1.76, "sp", CAE).k(2.00, "io", CAE)

    # ------------------------------------------------------------------ B. el cielo de la ciudad: se rompe como un vidrio y caen peleando
    XC, ZC, HV = G.HUECO_B[0], G.HUECO_B[1], F22 - .87
    CAIDA = [[2.02, 231], [2.30, 226.5], [2.86, 214.5], [3.40, 199], [3.90, 183.5], [4.30, 170], [4.62, 158.5], [4.95, 137], [5.25, 26 * FH + .8 - .87]]
    base = lambda t: G.cr(CAIDA, t)[0]

    def vuelta_par(t):          # los dos giran uno alrededor del otro mientras se pegan
        return 2 * PI * AU.ease("io", (t - 3.02) / 1.02)

    def en_caida(rel):
        """camino relativo a la caída (rel: x = lado Javi/víctima, y = arriba), girando con el par"""
        def f(t):
            _, p, y = rel(t)
            a = vuelta_par(t)
            c, sn = math.cos(a), math.sin(a)
            return (XC + p[0] * c + p[2] * sn, base(t) + p[1], ZC - p[0] * sn + p[2] * c), y + a
        return f
    fr_ = lambda d, lat=0.0: (.64 * d, .77 * d, lat)          # d = distancia entre los dos cuerpos (ella inclinada 50 grados hacia atrás)
    oJ, oV = Raiz(), Raiz()
    oJ.k(2.02, s, (1.6, 9.5, .4), -PI / 2).k(2.30, s, (1.5, 6.3, .35), -PI / 2, "sp").k(2.70, s, (1.3, 4.4, .25), -PI / 2, "sp").k(3.02, s, (1.05, 2.1, .1), -PI / 2, "sp")
    oJ.k(3.20, s, fr_(.84), -PI / 2, "golpe").k(3.31, s, fr_(.98), -PI / 2, "sp").k(3.40, s, fr_(.86), -PI / 2, "golpe").k(3.52, s, fr_(.92), -PI / 2, "sp")
    oJ.k(3.58, s, fr_(.94), -PI / 2, "sale").k(3.70, s, fr_(1.14, .1), -PI / 2, "para").k(3.79, s, fr_(1.02), -PI / 2, "sp").k(3.92, s, fr_(2.5), -PI / 2, "sp")
    oJ.k(4.02, s, fr_(2.45), -PI / 2, "sp").k(4.12, s, fr_(1.62), -PI / 2, "golpe").k(4.17, s, fr_(1.66), -PI / 2, "sale").k(4.34, s, (1.5, 4.3, 0), -PI / 2, "sp")
    oJ.k(4.42, s, (1.35, 4.5, 0), -PI / 2, "para").k(4.60, s, (-.10, 1.16, 0), -PI / 2, "golpe", curva="in").k(4.95, s, (-.14, 1.12, 0), -PI / 2, "sp").k(5.25, s, (-.10, 1.10, 0), -PI / 2, "sp")
    oV.k(2.02, s, (0, 0, 0), PI / 2).k(3.19, s, (0, 0, 0), PI / 2, "para").k(3.26, s, (-.14, -.22, 0), PI / 2, "sp").k(3.40, s, (0, 0, 0), PI / 2, "sp")
    oV.k(3.58, s, (.10, .10, 0), PI / 2, "sp").k(3.80, s, (0, 0, 0), PI / 2, "sp").k(3.92, s, (-.3, -.4, 0), PI / 2, "sp").k(4.04, s, (-.12, -.15, 0), PI / 2, "sp").k(4.12, s, (.05, .08, 0), PI / 2, "golpe")
    oV.k(4.17, s, (0, 0, 0), PI / 2, "sale").k(4.34, s, (-.9, -1.3, 0), PI / 2, "sp").k(4.59, s, (0, 0, 0), PI / 2, "para").k(4.68, s, (0, -.25, 0), PI / 2, "sp").k(4.95, s, (0, 0, 0), PI / 2, "sp").k(5.25, s, (0, 0, 0), PI / 2, "sp")
    RJ.fn(N["cutIn"], 5.25, s, en_caida(oJ))
    RV.fn(N["cutIn"], 5.25, s, en_caida(oV))
    # --- ella: sale dormida, da una vuelta, se despierta, abre los brazos y se cubre
    V.vueltas = 360.0
    V.k(2.03, "io", K(CAE, an=(-84, 0, 0))).k(2.34, "sp", K(CAE, an=(-128, 0, 10), ra=(-140, 0, 40), al=(-90, 0, -44), rl=(-70, 0, 8), ll=(-20, 0, -8)))
    V.k(2.62, "sp", K(CAE, an=(-112, 0, -8), ra=(-104, 0, 34), al=(-136, 0, -26), rl=(-26, 0, 8), ll=(-62, 0, -8), hd=(-10, 14, 0)))
    ABIERTA = K(an=(-52, 0, 0), lb=(10, 0, 0), hd=(22, 0, 0), ra=(-70, 0, 62), al=(-70, 0, -62), rl=(-34, 0, 20), ll=(-48, 0, -20))
    V.k(2.88, "sp", ABIERTA).k(3.02, "io", K(ABIERTA, lb=(4, 0, 0), hd=(6, 0, 0), ra=(-86, 0, 30), al=(-90, 0, -30)))
    CRUZ = K(an=(-50, 0, 0), lb=(16, 0, 0), bd=(6, 0, 0), hd=(14, 0, 0), ra=(-94, -30, 0), al=(-94, 30, 0), rl=(-62, 0, 9), rlp=(0, 3, 0), ll=(-30, 0, -9))
    V.k(3.13, "out", CRUZ).k(3.20, "io", CRUZ).k(3.25, "out", K(CRUZ, lb=(4, 0, 0), hd=(2, 0, 0), ra=(-108, -34, 0), al=(-108, 34, 0), rl=(-80, 0, 9)))
    V.k(3.33, "io", K(CRUZ, lb=(8, -10, 0), hd=(8, -10, 0), ra=(-70, -14, 0), al=(-84, 20, 0)))
    V.k(3.40, "out", K(CRUZ, lb=(-4, 26, 6), hd=(-4, 40, 24), ra=(-40, 0, 24), al=(-70, 10, 0), rl=(-40, 0, 12)))          # le saca la cabeza al segundo puño
    V.k(3.50, "io", K(CRUZ, lb=(6, 48, 0), bd=(0, 12, 0), hd=(6, -36, 0), ra=(44, 0, 20), al=(-88, 14, 0), rl=(-10, 0, 9), ll=(-58, 0, -9)))
    V.k(3.58, "out", K(an=(-42, 0, 0), lb=(16, -46, 0), bd=(4, -14, 0), hd=(8, 48, 0), ra=(-100, -6, 0), al=(26, 0, -24), rl=(20, 0, 8), ll=(-52, 0, -8)))
    V.k(3.70, "in", K(an=(-62, 0, 0), g=6, lb=(26, -10, 0), hd=(20, 8, 0), ra=(-30, 0, 34), al=(-20, 0, -34), rl=(-104, 0, 5), ll=(-104, 0, -5)))
    V.k(3.80, "out", K(an=(-66, 0, 0), lb=(-14, 0, 0), hd=(20, 0, 0), ra=(20, 0, 42), al=(20, 0, -42), rl=(-92, 0, 4), ll=(-86, 0, -4)))
    V.k(3.94, "sp", K(an=(-58, 0, 0), lb=(8, 30, 0), hd=(10, -24, 0), ra=(20, 0, 24), al=(-80, 14, 0), rl=(-30, 0, 8), ll=(-56, 0, -8)))
    V.k(4.04, "io", K(an=(-54, 0, 0), lb=(2, 50, 0), bd=(-4, 14, 0), hd=(10, -40, 0), ra=(56, 0, 16), al=(-90, 16, 0), rl=(14, 0, 8), ll=(-52, 0, -8)))
    CHOQUE_V = K(an=(-46, 0, 0), lb=(16, -48, 0), bd=(6, -14, 0), hd=(6, 46, 0), ra=(-98, -4, 0), al=(34, 0, -26), rl=(24, 0, 8), ll=(-46, 0, -8))
    V.k(4.12, "out", CHOQUE_V).k(4.17, "io", K(CHOQUE_V, lb=(20, -52, 0)))
    V.k(4.26, "out", K(an=(-90, 0, 0), lb=(-20, 10, 0), hd=(-30, 0, 0), ra=(-150, 0, 40), al=(-130, 0, -46), rl=(-46, 0, 10), ll=(-70, 0, -10)))
    V.k(4.38, "sp", K(an=(-240, 0, 0), g=3, lb=(20, 0, 0), hd=(10, 0, 0), ra=(-100, 0, 50), al=(-70, 0, -60), rl=(-70, 0, 10), ll=(-40, 0, -10)))
    V.k(4.50, "sp", K(an=(-400, 0, 0), lb=(4, 0, 0), hd=(12, 0, 0), ra=(-60, 0, 60), al=(-90, 0, -50), rl=(-40, 0, 12), ll=(-60, 0, -12))).vueltas = 0.0
    AGARRADA = K(BOCA_ARRIBA, lb=(-12, 0, 0), hd=(-34, 0, 0), ra=(-128, -26, 0), al=(-116, 24, 0), rl=(-66, 0, 10), ll=(-40, 0, -10))
    V.k(4.61, "out", AGARRADA)
    for i, tt in enumerate((4.72, 4.83, 4.94, 5.05, 5.16)):
        sg = 1 if i % 2 == 0 else -1
        V.k(tt, "sp", K(AGARRADA, an=(-90 - 2 * sg, 0, 2 * sg), rl=(-70 - 14 * sg, 0, 10), ll=(-58 + 18 * sg, 0, -10), al=(-122 - 8 * sg, 24, 0)))
    # --- Javi: baja en picada, la alcanza, pega, recibe, sale volando, choca puños con ella y la agarra de la cara
    J.vueltas = 360.0
    J.k(2.03, "io", BALA).k(2.60, "sp", K(BALA, an=(150, 8, 0))).k(2.90, "sp", K(BALA, an=(128, 0, 0), hd=(-40, 0, 0)))
    J.k(3.08, "io", K(an=(62, 0, 0), lb=(2, 46, 0), bd=(-4, 14, 0), hd=(-14, -40, 0), ra=(64, 0, 14), al=(-86, 14, 0), rl=(22, 0, 8), ll=(-46, 0, -6), llp=(0, 3, 0)))
    J.k(3.20, "out", K(an=(52, 0, 0), lb=(20, -44, 0), bd=(6, -14, 0), hd=(-6, 42, 0), ra=(-96, -6, 0), al=(36, 0, -20), rl=(-30, 0, 8), rlp=(0, 3, 0), ll=(34, 0, -8)))
    J.k(3.31, "io", K(an=(50, 0, 0), lb=(4, 40, 0), bd=(0, 12, 0), hd=(-8, -38, 0), ra=(-70, 0, 10), al=(52, 0, -14), rl=(20, 0, 8), ll=(-24, 0, -8)))
    J.k(3.40, "out", K(an=(50, 0, 0), lb=(18, 44, 0), bd=(6, 14, 0), hd=(-6, -40, 0), ra=(34, 0, 20), al=(-98, 4, 0), rl=(34, 0, 8), ll=(-28, 0, -8)))
    J.k(3.55, "io", K(an=(50, 0, 0), lb=(6, 10, 0), hd=(-8, -8, 0), ra=(-40, 0, 22), al=(-46, 0, -20), rl=(10, 0, 8), ll=(-10, 0, -8)))
    J.k(3.62, "out", K(an=(40, 0, 0), lb=(-20, 34, -8), bd=(-8, 12, 0), hd=(-24, 48, -10), ra=(-60, 0, 54), al=(-70, 0, -58), rl=(-20, 0, 8), ll=(-40, 0, -8)))
    J.k(3.75, "io", K(an=(46, 0, 0), lb=(2, 0, 0), hd=(0, 0, 0), ra=(-52, 0, 30), al=(-56, 0, -30), rl=(6, 0, 8), ll=(-16, 0, -8)))
    J.k(3.83, "out", K(an=(40, 0, 0), lb=(58, 0, 0), bd=(12, 0, 0), hd=(26, 0, 0), ra=(-108, 0, -6), al=(-104, 0, 6), rl=(-62, 0, 6), ll=(-54, 0, -6)))
    J.k(3.93, "sp", K(an=(-130, 0, 0), g=5, lb=(40, 0, 0), hd=(10, 0, 0), ra=(-80, 0, 20), al=(-80, 0, -20), rl=(-86, 0, 6), ll=(-86, 0, -6)))
    J.k(4.04, "sp", K(an=(-300, 0, 0), lb=(0, 48, 0), bd=(-4, 14, 0), hd=(-12, -42, 0), ra=(62, 0, 14), al=(-90, 14, 0), rl=(24, 0, 8), ll=(-50, 0, -6), llp=(0, 3, 0))).vueltas = 0.0
    CHOQUE_J = K(an=(50, 0, 0), lb=(20, -48, 0), bd=(6, -14, 0), hd=(-6, 46, 0), ra=(-96, -4, 0), al=(40, 0, -22), rl=(-34, 0, 8), rlp=(0, 3, 0), ll=(40, 0, -8))
    J.k(4.12, "out", CHOQUE_J).k(4.17, "io", K(CHOQUE_J, lb=(24, -52, 0)))
    J.k(4.27, "out", K(an=(10, 0, 0), lb=(-22, 20, 0), hd=(-10, 0, 0), ra=(-120, 0, 66), al=(-100, 0, -70), rl=(-10, 0, 14), ll=(-40, 0, -14)))
    J.k(4.41, "io", K(an=(74, 0, 0), g=8, lb=(40, 0, 0), hd=(-30, 0, 0), ra=(66, 0, 14), al=(70, 0, -14), rl=(-40, 0, 6), ll=(-24, 0, -6)))          # se encoge: pisa el aire
    METEORO = K(an=(112, 0, 0), lb=(6, -14, 0), bd=(2, -8, 0), hd=(-34, 14, 0), ra=(-158, -6, 0), al=(38, 0, -20), rl=(18, 0, 6), ll=(-22, 0, -6), llp=(0, 3, 0))
    J.k(4.52, "out", K(METEORO, an=(118, 0, 0), ra=(-140, 0, 0), rl=(6, 0, 4), ll=(-4, 0, -4), llp=(0, 0, 0))).k(4.61, "out", METEORO)
    for i, tt in enumerate((4.74, 4.87, 5.00, 5.13)):
        sg = 1 if i % 2 == 0 else -1
        J.k(tt, "sp", K(METEORO, an=(112 + 2 * sg, 0, 2 * sg), al=(44 - 8 * sg, 0, -22), rl=(16 + 7 * sg, 0, 6), ll=(-20 - 7 * sg, 0, -6)))
    J.k(5.25, "sp", METEORO)
    # --- atraviesan la azotea y los pisos 25, 24 y 23; caen en el 22 y ella sigue de largo, arrastrada por el piso
    for tb, fy in ((5.25, 26 * FH + .8), (5.33, 25 * FH), (5.41, 24 * FH), (5.49, 23 * FH), (5.57, F22)):
        RV.k(tb, s, (XC, fy - .87, ZC), PI / 2, "golpe", curva="in" if tb > 5.25 else None)
        RJ.k(tb, s, (XC - .10 + .5 * max(0, (tb - 5.41) / .16), fy + .23 - .55 * max(0, (tb - 5.41) / .16), ZC), -PI / 2, "golpe", curva="in" if tb > 5.25 else None)
    for tb in (5.25, 5.33, 5.41, 5.49):
        V.k(tb, "out", K(LATIGO, ra=(-90, -20, 20), al=(-70, 10, -40))).k(tb + .04, "sp", K(CAE, ra=(-128, -26, 0), al=(-116, 24, 0)))
    J.k(5.34, "sp", K(METEORO, an=(100, 0, 0))).k(5.45, "sp", K(METEORO, an=(70, 0, 0), lb=(16, -14, 0), ra=(-120, -6, 0), rl=(30, 0, 14), ll=(10, 0, -14)))
    # montado arriba de ella (rodillas en el piso)
    MONTA = K(lb=(22, 0, 0), bd=(6, 0, 0), hd=(26, 0, 0), ra=(-48, -12, 0), al=(-48, 12, 0),
              rl=(62, 0, 34), ll=(62, 0, -34), it=(185, 0, 0))
    ARRASTRA = K(MONTA, lb=(46, -24, 0), bd=(10, -10, 0), hd=(-2, 20, 0), ra=(-78, -8, 0), al=(30, 0, -44))
    J.k(5.57, "out", K(ARRASTRA, lb=(58, -24, 0), hd=(10, 20, 0))).k(5.70, "io", ARRASTRA).k(5.85, "sp", K(ARRASTRA, lb=(40, -20, 0), al=(20, 0, -52)))
    J.k(5.99, "back", K(MONTA, lb=(26, 0, 0), hd=(26, 0, 0)))
    V.k(5.57, "out", K(PLANA, hd=(-20, 0, 0))).k(5.66, "sp", K(PLANA, hd=(-6, 0, 0), ra=(-34, 0, 60), al=(-40, 0, -58), rl=(-30, 0, 12), ll=(-22, 0, -12)))
    V.k(5.80, "sp", K(PLANA, hd=(-14, 0, 0), ra=(20, 0, 36), al=(22, 0, -40), rl=(-8, 0, 10), ll=(-14, 0, -10)))
    V.k(5.97, "io", K(BOCA_ARRIBA, hd=(-2, 0, 0), ra=(-35, 0, 60), al=(-35, 0, -60)))
    RV.k(5.62, s, (XC - .36, F22, ZC), PI / 2, "sp").k(5.94, s, (1.2, F22, ZC), PI / 2, "para", curva="out")
    RJ.k(5.62, s, (XC + .26, F22, ZC), -PI / 2, "sp").k(5.94, s, (1.78, F22, ZC), -PI / 2, "para", curva="out")

    # ------------------------------------------------------------------ C. la pelea en el piso 22 (de acá en más, los tiempos son los de T)
    for q in (J, V, RJ, RV):
        q.d = DX
    # puño derecho: carga y baja; ella bloquea con los antebrazos
    J.k(1.28, "in", K(MONTA, lb=(6, 32, 0), bd=(-4, 14, 0), hd=(34, -20, 0), ra=(-172, 0, -12)))
    J.k(1.38, "out", K(MONTA, lb=(40, -26, 0), bd=(10, -14, 0), hd=(20, 18, 0), ra=(-62, -10, 0)))
    V.k(1.30, "io", K(BOCA_ARRIBA, hd=(6, 0, 0), ra=(-92, -28, 0), al=(-92, 28, 0)))
    V.k(1.38, "out", K(BOCA_ARRIBA, hd=(-6, 0, 0), ra=(-70, -32, 0), al=(-70, 32, 0), rl=(-10, 0, 10)))
    # puño izquierdo: ella esquiva (gira la cabeza) y el puño parte el piso; lo agarra de la ropa
    J.k(1.47, "in", K(MONTA, lb=(6, -32, 0), bd=(-4, -14, 0), hd=(34, 20, 0), ra=(-50, -12, 0), al=(-172, 0, 12)))
    J.k(1.55, "out", K(MONTA, lb=(46, 26, 0), bd=(12, 14, 0), hd=(20, -18, 0), ra=(-50, -12, 0), al=(-52, 14, 0)))
    V.k(1.48, "io", K(BOCA_ARRIBA, hd=(4, 15, 0), ra=(-80, -20, 0), al=(-75, 20, 0)))
    V.k(1.55, "out", K(BOCA_ARRIBA, hd=(0, 65, 0), ra=(-118, -12, 0), al=(-118, 12, 0)))
    J.k(1.62, "io", K(MONTA, lb=(30, 8, 0), hd=(12, 0, 0), ra=(-50, -12, 0), al=(-50, 14, 0)))
    V.k(1.62, "in", K(BOCA_ARRIBA, hd=(10, 20, 0), ra=(-125, -10, 0), al=(-125, 10, 0), rl=(-110, 0, 0), rlp=(0, 4, 0), ll=(-25, 0, -6)))
    # ---- tomoe nage: ella rueda atrás con el pie en la panza de Javi y lo pasa por arriba
    RJ.k(1.62, s, (1.85, F22, -3.2), -PI / 2, "para").k(1.70, s, (1.78, F22 + .05, -3.2), -PI / 2, "sp")
    RJ.k(1.95, s, (1.25, F22 + .6, -3.2), -PI / 2, "sp").k(2.15, s, (.85, F22 + 1.05, -3.2), -PI / 2, "sp")
    RJ.k(2.30, s, (.6, F22 + 1.35, -3.2), -PI / 2, "sp")
    RJ.k(2.50, s, (.35, TECHO22 - 1.66, -3.2), -PI / 2, "golpe").k(2.62, s, (.33, TECHO22 - 1.68, -3.2), -PI / 2, "para")
    J.k(1.70, "in", K(an=(60, 0, 0), lb=(30, 0, 0), hd=(5, 0, 0), ra=(-120, -10, 0), al=(-120, 10, 0), rl=(20, 0, 0), ll=(30, 0, 0), it=(185, 0, 0)))
    J.k(1.95, "sp", K(an=(110, 0, 0), lb=(20, 0, 0), hd=(-20, 0, 0), ra=(-160, 0, -30), al=(-150, 0, 30), rl=(40, 0, 10), ll=(10, 0, -10), it=(185, 0, 0)))
    J.k(2.15, "sp", K(an=(140, 0, 0), lb=(5, 0, 0), hd=(-25, 0, 0), ra=(-120, 0, -50), al=(-110, 0, 50), rl=(25, 0, 6), ll=(5, 0, -6), it=(185, 0, 0)))
    J.k(2.30, "out", K(an=(160, 0, 0), lb=(-15, 0, 0), hd=(-30, 0, 0), ra=(-70, 0, 70), al=(-70, 0, -70), rl=(5, 0, 4), ll=(-5, 0, -4), it=(185, 0, 0)))
    # cae de pie en el TECHO (cabeza abajo), se comprime y se impulsa
    TECHO = K(an=(180, 0, 0), lb=(30, 0, 0), bd=(5, 0, 0), hd=(-38, 0, 0), ra=(-20, 0, 60), al=(-20, 0, -60),
              rl=(-10, 0, 4), ll=(10, 0, -4), rlp=(0, 6, 0), llp=(0, 6, 0), it=(185, 0, 0))
    J.k(2.42, "sp", K(TECHO, an=(172, 0, 0), rlp=(0, 3, 0), llp=(0, 3, 0)))
    J.k(2.50, "out", TECHO).k(2.60, "in", K(TECHO, lb=(46, 0, 0), rlp=(0, 9, 0), llp=(0, 9, 0), hd=(-30, 0, 0)))
    J.k(2.66, "out", K(an=(195, 0, 0), lb=(-5, 0, 0), hd=(-25, 0, 0), ra=(-170, 0, -12), al=(-170, 0, 12), rl=(5, 0, 0), ll=(-5, 0, 0), it=(185, 0, 0)))
    J.k(2.78, "sp", K(an=(275, 0, 0), g=6, lb=(30, 0, 0), hd=(10, 0, 0), ra=(-60, -30, 0), al=(-60, 30, 0), rl=(-90, 0, 0), ll=(-90, 0, 0), it=(185, 0, 0)))
    J.k(2.88, "sp", K(an=(345, 0, 0), g=3, lb=(25, 0, 0), hd=(10, 0, 0), ra=(-40, 0, 30), al=(30, 0, -40), rl=(-30, 0, 0), ll=(-50, 0, 0), it=(185, 0, 0)))
    # aterrizaje de superhéroe (rodilla y puño en el piso)
    HEROE = K(an=(360, 0, 0), lb=(44, 14, 0), bd=(8, 6, 0), hd=(10, -14, 0), rl=(58, 0, 14), rlp=(0, 5.5, 0),
              ll=(-34, 0, -12), llp=(0, 6.5, 0), ra=(38, 0, 62), al=(-48, 6, -6), it=(-4, 0, 0))
    J.k(2.92, "out", HEROE).vueltas = 360.0
    J.k(3.05, "out", K(HEROE, an=(0, 0, 0), hd=(-34, -16, 0)))
    RJ.k(2.92, s, (-.1, F22, -3.2), PI / 2, "golpe", curva="in").k(3.15, s, (-.1, F22, -3.2), PI / 2, "para")
    # ella: sigue rodando atrás y hace un kip-up girando para quedar de frente a Javi
    V.k(1.70, "out", K(an=(-120, 0, 0), hd=(25, 0, 0), ra=(-160, -10, 0), al=(-160, 10, 0), rl=(-150, 0, 0), rlp=(0, 2, 0), ll=(-40, 0, -6)))
    V.k(1.95, "sp", K(an=(-140, 0, 0), hd=(28, 0, 0), ra=(-150, -10, 0), al=(-150, 10, 0), rl=(-172, 0, 0), ll=(-80, 0, -6)))
    V.k(2.15, "sp", K(an=(-150, 0, 0), hd=(28, 0, 0), ra=(-120, 0, 10), al=(-120, 0, -10), rl=(-182, 0, 0), ll=(-120, 0, 0)))
    V.k(2.30, "out", K(an=(-145, 0, 0), hd=(20, 0, 0), ra=(-60, 0, 40), al=(-60, 0, -40), rl=(-190, 0, 0), ll=(-160, 0, 0)))
    V.k(2.45, "io", K(an=(-130, 0, 0), hd=(25, 0, 0), ra=(-20, 0, 30), al=(-20, 0, -30), rl=(-170, 0, 4), ll=(-170, 0, -4)))
    V.k(2.56, "in", K(an=(-150, 0, 0), hd=(30, 0, 0), ra=(-160, 0, 0), al=(-160, 0, 0), rl=(-200, 0, 0), ll=(-200, 0, 0)))
    V.k(2.68, "out", K(an=(-55, 0, 0), lb=(20, 0, 0), hd=(15, 0, 0), ra=(30, 0, 25), al=(30, 0, -25), rl=(-25, 0, 4), ll=(-10, 0, -4)))
    AGACHADA = K(g=6, lb=(35, 0, 0), hd=(-12, 0, 0), ra=(-30, 0, 22), al=(-20, 0, -22), rl=(-20, 0, 6), ll=(25, 0, -6))
    V.k(2.80, "out", AGACHADA).k(2.98, "io", K(PUNOS, g=3, lb=(18, -10, 0), hd=(-6, 10, 0)))
    RV.k(1.70, s, (1.35, F22, -3.2), PI / 2, "para").k(2.30, s, (1.15, F22, -3.2), PI / 2, "para")
    RV.k(2.56, s, (1.15, F22, -3.2), PI / 2, "para").k(2.68, s, (1.75, F22 + .55, -3.2), PI / 2 + 1.9, "sp")
    RV.k(2.80, s, (2.25, F22, -3.2), 3 * PI / 2, "golpe")
    # ---- la carga con rodillazo volador; Javi esquiva a su derecha
    J.k(3.18, "io", K(HEROE, an=(0, 0, 0), lb=(24, 24, 0), hd=(-10, -26, 0), rl=(28, 0, 10), rlp=(0, 4, 0), ll=(-24, 0, -8), llp=(0, 4, 0), ra=(10, 0, 40), al=(-40, 0, -8), it=(20, 0, 0)))
    J.k(3.35, "io", K(GUARDIA, lb=(5, 80, 0), hd=(-4, -70, 0), bd=(2, 10, 0)))
    J.k(3.44, "in", K(GUARDIA, g=3, lb=(14, 30, 0), hd=(-8, -26, 0)))
    LIMBO = K(g=3.5, lb=(-70, 0, 0), bd=(-8, 0, 0), hd=(6, 0, 0), ra=(-15, 0, 78), al=(-15, 0, -78), rl=(12, 0, 11), ll=(12, 0, -11), it=(8, 0, 0))
    J.k(3.51, "out", LIMBO).k(3.60, "sp", K(LIMBO, lb=(-74, -8, 0), hd=(-22, 0, 0)))
    J.k(3.71, "io", K(g=4, lb=(12, -20, 0), hd=(0, -40, 0), ra=(-10, 0, 40), al=(-30, 0, -40), rl=(-10, 0, 8), ll=(10, 0, -8), it=(8, 0, 0)))
    J.k(3.82, "in", K(g=3, lb=(26, 0, 0), hd=(-2, 0, 0), ra=(-70, 10, 0), al=(-70, -10, 0), rl=(-30, 0, 4), ll=(30, 0, -4)))
    RJ.k(3.44, s, (-.1, F22, -3.2), PI / 2, "para").k(3.51, s, (.06, F22, -3.2), PI / 2, "para").k(3.61, s, (.02, F22, -3.18), PI / 2, "para")
    RJ.k(3.74, s, (-.12, F22, -3.12), 3 * PI / 2, "sp").k(3.90, s, (-.60, F22, -3.0), 3 * PI / 2, "golpe")
    V.k(3.07, "in", K(g=4, lb=(38, 0, 0), hd=(-10, 0, 0), ra=(45, 0, 10), al=(45, 0, -10), rl=(-20, 0, 4), ll=(25, 0, -4)))
    V.correr(3.12, 3.36, ciclo=.32, extra=P(hd=(-8, 0, 0)))
    RODILLA = K(lb=(12, 0, 0), hd=(-5, 0, 0), rl=(-100, 0, 0), rlp=(0, 6, 0), ll=(35, 0, 0), ra=(40, 0, 22), al=(-85, 12, 0))
    V.k(3.44, "out", RODILLA).k(3.57, "sp", K(RODILLA, lb=(30, 0, 0), hd=(24, 0, 0)))
    V.k(3.70, "out", K(g=5, lb=(42, 0, 0), hd=(12, 0, 0), ra=(-60, 0, 30), al=(-70, 0, -25), rl=(-30, 0, 4), ll=(30, 0, -4)))
    V.k(3.82, "io", K(g=3, lb=(18, -22, 0), hd=(0, -65, 0), ra=(-30, 0, 20), al=(-40, 0, -15)))
    RV.k(3.07, s, (2.3, F22, -3.2), 3 * PI / 2, "para").k(3.12, s, (2.2, F22, -3.2), 3 * PI / 2, "sale")
    RV.k(3.36, s, (1.15, F22, -3.2), 3 * PI / 2, "sp").k(3.53, s, (.02, F22 + 1.02, -3.2), 3 * PI / 2, "sp")
    RV.k(3.69, s, (-1.02, F22, -3.2), 3 * PI / 2, "golpe").k(3.86, s, (-1.18, F22, -3.2), 3 * PI / 2, "para")
    # ---- la ahorca por la espalda, la levanta; ella le da un codazo
    AHORCA = K(g=2, la=(-4, 0, 0), lb=(-4, -26, 0), bd=(0, -10, 0), hd=(8, 30, 0), ra=(-95, -55, 0), al=(-125, 40, 0),
               rl=(-12, 0, 5), ll=(18, 0, -5), it=(185, 0, 0))
    J.k(3.90, "out", AHORCA).k(4.15, "io", K(AHORCA, g=3, la=(-10, 0, 0), lb=(-12, -28, 0)))
    J.k(4.30, "sp", K(AHORCA, g=3, la=(-8, 0, 0), lb=(-10, -34, 4), bd=(0, -12, 0)))
    J.k(4.45, "sp", K(AHORCA, g=3, la=(-10, 0, 0), lb=(-14, -24, -3), hd=(4, 24, 0)))
    J.k(4.53, "out", K(AHORCA, la=(-6, 0, 0), lb=(-25, 5, 0), bd=(-12, 15, 0), hd=(-42, 25, 0), ra=(-60, -20, 0), al=(-40, 10, 20)))
    J.k(4.62, "io", K(g=4, lb=(12, 0, 0), hd=(5, 0, 0), ra=(-62, -30, 0), al=(-62, 30, 0), rl=(-15, 0, 5), ll=(15, 0, -5), it=(185, 0, 0)))
    J.k(4.72, "in", K(g=1, lb=(-8, 0, 0), hd=(-10, 0, 0), ra=(-150, -15, 0), al=(-150, 15, 0), rl=(-12, 0, 6), ll=(12, 0, -6), it=(185, 0, 0)))
    ARRIBA = K(la=(-5, 0, 0), lb=(-18, 0, 0), hd=(-28, 0, 0), ra=(-178, -5, 0), al=(-178, 5, 0), rl=(-12, 0, 6), ll=(12, 0, -6), it=(185, 0, 0))
    J.k(4.88, "out", ARRIBA).k(4.97, "in", K(ARRIBA, lb=(-26, 0, 0), la=(-8, 0, 0)))
    ESTRELLA = K(g=4, la=(12, 0, 0), lb=(58, 0, 0), bd=(12, 0, 0), hd=(40, 0, 0), ra=(-45, -10, 0), al=(-45, 10, 0),
                 rl=(-40, 0, 4), ll=(35, 0, -4), it=(185, 0, 0))
    J.k(5.07, "out", ESTRELLA).k(5.30, "io", K(ESTRELLA, lb=(50, 0, 0), bd=(6, 0, 0)))
    RJ.k(4.15, s, (-.62, F22, -2.98), 3 * PI / 2, "para").k(4.53, s, (-.62, F22, -2.98), 3 * PI / 2, "para")
    RJ.k(4.62, s, (-.82, F22, -3.2), 3 * PI / 2, "para").k(4.97, s, (-.8, F22, -3.2), 3 * PI / 2, "para")
    RJ.k(5.07, s, (-.88, F22, -3.2), 3 * PI / 2, "golpe", curva="out")
    AHOGADA = K(lb=(-15, 0, 0), bd=(-5, 0, 0), hd=(-22, 0, 0), ra=(-122, -32, 0), al=(-122, 32, 0), rl=(-15, 0, 4), ll=(10, 0, -4))
    V.k(3.90, "out", AHOGADA)
    V.k(4.15, "io", K(AHOGADA, hd=(-28, 0, 0), ra=(-135, -35, 0), al=(-110, 25, 0), rl=(-35, 0, 5), ll=(20, 0, -5)))
    V.k(4.25, "sp", K(AHOGADA, hd=(-26, 6, 0), ra=(-128, -30, 0), al=(-118, 28, 0), rl=(20, 0, 5), ll=(-40, 0, -5)))
    V.k(4.35, "sp", K(AHOGADA, hd=(-30, -4, 0), ra=(-136, -36, 0), al=(-112, 26, 0), rl=(-42, 0, 5), ll=(25, 0, -5)))
    V.k(4.45, "in", K(AHOGADA, lb=(6, -30, 0), hd=(-20, -10, 0), ra=(-100, 0, 15), rl=(-10, 0, 5), ll=(5, 0, -5)))
    V.k(4.53, "out", K(AHOGADA, lb=(-12, 52, 0), bd=(0, 18, 0), ra=(120, 0, 30), al=(-60, 20, 0), hd=(-6, 40, 0)))
    V.k(4.62, "out", K(g=4, lb=(22, 14, 0), hd=(5, 10, 0), ra=(-20, 0, 20), al=(-40, 0, -20), rl=(-20, 0, 5), ll=(20, 0, -5)))
    V.k(4.68, "io", K(g=2, lb=(-5, 0, 0), hd=(-22, 0, 0), ra=(-120, 0, -20), al=(-120, 0, 20)))
    LEVANTADA = K(an=(-90, 0, 0), lb=(-14, 0, 0), hd=(-26, 0, 0), ra=(20, 0, 60), al=(35, 0, -50), rl=(24, 0, 6), ll=(8, 0, -6))
    V.k(4.80, "sp", LEVANTADA).k(4.94, "sp", K(LEVANTADA, an=(-94, 0, 0), lb=(-20, 0, 0), hd=(-34, 0, 0), ra=(-60, 0, 40), al=(20, 0, -70), rl=(10, 0, 6), ll=(28, 0, -6)))
    ESTRELLADA = K(BOCA_ARRIBA, lb=(-22, 0, 0), hd=(-32, 0, 0), ra=(-8, 0, 82), al=(-8, 0, -82), rl=(12, 0, 10), ll=(12, 0, -10))
    V.k(5.07, "out", ESTRELLADA)
    RV.k(3.90, s, (-1.1, F22, -3.2), 3 * PI / 2, "golpe").k(4.12, s, (-1.1, F22, -3.2), 3 * PI / 2, "para")
    RV.k(4.20, s, (-1.08, F22 + .3, -3.2), 3 * PI / 2, "sp").k(4.53, s, (-1.08, F22 + .3, -3.2), 3 * PI / 2, "para")
    RV.k(4.62, s, (-1.25, F22, -3.2), 3 * PI / 2, "golpe", curva="in").k(4.68, s, (-1.2, F22, -3.2), 3 * PI / 2, "para")
    RV.k(4.80, s, (-.72, F22 + 1.05, -3.2), 2 * PI - .25, "sp").k(4.88, s, (-.52, F22 + 1.28, -3.2), 2 * PI, "sp")
    RV.k(4.97, s, (-.40, F22 + 1.24, -3.2), 2 * PI + .06, "para")
    RV.k(5.07, s, (-2.9, F22, -3.2), 3 * PI / 2, "golpe", curva="in")

    # ------------------------------------------------------------------ C. 22 -> 19 -> 15
    V.k(5.14, "sp", CAE).k(5.21, "out", LATIGO).k(5.28, "sp", CAE).k(5.35, "out", LATIGO).k(5.43, "sp", CAE)
    V.k(5.51, "out", PLANA).k(5.62, "sp", K(PLANA, ra=(-45, 0, 70), al=(-40, 0, -70), rl=(-20, 0, 12), hd=(-8, 0, 0)))
    V.k(5.76, "io", PLANA)
    xc, zc = -2.95, -3.2       # centro del hueco
    RV.k(5.13, s, (-2.92, F22 - .3, zc), 3 * PI / 2, "sp").k(5.21, s, (xc, F21, zc), 3 * PI / 2, "golpe", curva="in")
    RV.k(5.35, s, (xc, F20, zc), 3 * PI / 2, "golpe", curva="in").k(5.51, s, (xc, F19, zc), 3 * PI / 2, "golpe", curva="in")
    RV.k(5.62, s, (xc, F19 + .22, zc), 3 * PI / 2, "para", curva="out").k(5.76, s, (xc, F19, zc), 3 * PI / 2, "para", curva="in")
    # se levanta mareada (sentada, en cuclillas, de pie girando hacia arriba/Javi)
    V.k(5.96, "in", K(PLANA, hd=(18, 0, 0), ra=(15, 0, 35), al=(15, 0, -35)))
    V.k(6.12, "io", K(an=(-38, 0, 0), lb=(18, 0, 0), hd=(12, 0, 0), ra=(38, 0, 16), al=(38, 0, -16), rl=(-52, 0, 8), ll=(-58, 0, -8)))
    V.k(6.28, "io", K(g=7, la=(10, 0, 0), lb=(45, 0, 0), hd=(-5, 0, 0), ra=(-25, 0, 10), al=(-30, 0, -15), rl=(-15, 0, 6), ll=(20, 0, -6)))
    MAREO = K(g=1, lb=(8, 0, 10), hd=(-10, 0, 12), ra=(-5, 0, 12), al=(-5, 0, -12), rl=(0, 0, 6), ll=(0, 0, -6))
    V.k(6.45, "out", MAREO).k(6.60, "sp", K(MAREO, lb=(5, 0, -10), hd=(-5, 0, -10)))
    V.k(6.75, "sp", K(MAREO, lb=(-10, 0, 4), hd=(-45, 0, 0), ra=(-40, 0, 12), al=(-40, 0, -12)))
    BLOQ = K(g=2, lb=(-8, 0, 0), hd=(-38, 0, 0), ra=(-165, 0, 18), al=(-165, 0, -18), rl=(-8, 0, 6), ll=(8, 0, -6))
    V.k(6.88, "out", BLOQ)
    V.k(7.03, "out", K(BLOQ, g=6, an=(-40, 0, 0), hd=(-22, 0, 0), ra=(-140, 0, 25), al=(-140, 0, -25)))
    RV.k(5.96, s, (xc, F19, zc), 3 * PI / 2, "para").k(6.12, s, (-3.05, F19, zc), 3 * PI / 2, "para")
    RV.k(6.28, s, (-3.2, F19, zc), 2 * PI, "para").k(6.45, s, (-3.2, F19, zc), 5 * PI / 2, "para")
    RV.k(7.03, s, (-3.15, F19, zc), 5 * PI / 2, "para")
    # Javi: mira desde el borde, se agacha, salta, gira y cae de pie con la lanza abajo
    BORDE = K(g=5, lb=(35, 0, 0), hd=(38, 0, 0), ra=(-15, 0, 10), al=(-25, 0, -10), rl=(-10, 0, 5), ll=(10, 0, -5), it=(90, 0, 0))
    J.k(5.45, "io", BORDE).k(5.80, "sp", K(BORDE, hd=(44, 6, 0))).k(5.96, "io", K(BORDE, g=2, lb=(20, 0, 0), hd=(30, 0, 0)))
    J.k(6.20, "in", K(g=8, la=(8, 0, 0), lb=(45, 0, 0), hd=(20, 0, 0), ra=(60, 0, 10), al=(60, 0, -10), rl=(-10, 0, 5), ll=(10, 0, -5), it=(110, 0, 0)))
    J.k(6.41, "out", K(lb=(-10, 0, 0), hd=(-10, 0, 0), ra=(-170, 0, -10), al=(-170, 0, 10), rl=(25, 0, 0), ll=(10, 0, 0), it=(185, 0, 0)))
    J.k(6.60, "sp", K(an=(90, 0, 0), g=6, lb=(25, 0, 0), hd=(15, 0, 0), ra=(-60, -30, 0), al=(-60, 30, 0), rl=(-80, 0, 0), ll=(-80, 0, 0), it=(185, 0, 0)))
    J.k(6.72, "sp", K(an=(220, 0, 0), g=6, lb=(25, 0, 0), hd=(15, 0, 0), ra=(-60, -30, 0), al=(-60, 30, 0), rl=(-80, 0, 0), ll=(-80, 0, 0), it=(185, 0, 0)))
    PICADO = K(an=(360, 0, 0), lb=(10, 0, 0), hd=(26, 0, 0), ra=(-10, 0, 10), al=(-165, 0, 15), rl=(-5, 0, 3), ll=(5, 0, -3), it=(100, 0, 0))
    J.k(6.84, "out", PICADO).vueltas = 720.0
    J.k(6.95, "sp", K(PICADO, an=(0, 0, 0), g=2))
    SURF = K(g=1.5, lb=(6, 0, 10), bd=(2, 0, 0), hd=(34, 22, 0), ra=(-18, 0, 84), al=(-22, 0, -70), rl=(0, 0, 24), ll=(0, 0, -24), it=(0, 0, 0))
    J.k(7.03, "out", K(PICADO, an=(0, 0, 0), g=5, lb=(30, 0, 0), ra=(5, 0, 8)))
    J.k(7.10, "sp", SURF)
    for tb in (7.15, 7.27, 7.39):
        J.k(tb, "out", K(SURF, g=4, lb=(16, 0, 10), ra=(-18, 0, 66), al=(-22, 0, -52))).k(tb + .06, "sp", SURF)
    J.k(7.53, "out", K(SURF, g=6, lb=(34, 0, 6), hd=(20, 10, 0), ra=(-18, 0, 50), al=(-22, 0, -40)))
    J.k(7.62, "in", K(g=6, lb=(35, 0, 0), hd=(10, 0, 0), ra=(30, 0, 10), al=(30, 0, -10), it=(110, 0, 0)))
    J.k(7.68, "out", K(lb=(-15, 0, 0), hd=(-12, 0, 0), ra=(-170, 0, -10), al=(-170, 0, 10), it=(185, 0, 0)))
    J.k(7.80, "sp", K(an=(-180, 0, 0), g=6, lb=(25, 0, 0), ra=(-60, -30, 0), al=(-60, 30, 0), rl=(-80, 0, 0), ll=(-80, 0, 0), it=(185, 0, 0)))
    J.k(7.91, "sp", K(an=(-330, 0, 0), g=3, lb=(15, 0, 0), ra=(-40, 0, 30), al=(-40, 0, -30), rl=(-25, 0, 0), ll=(-10, 0, 0), it=(110, 0, 0)))
    J.k(7.95, "out", K(GUARDIA, g=5, an=(-360, 0, 0), lb=(25, 20, 0))).vueltas = 360.0
    # piso 15: dónde pasa la pelea
    PJ = (-3.12, F15, -5.2)                      # Javi en el giro gigante
    cx, cz = -2.95, -3.2                         # cráter (ella)
    a0 = math.atan2(cx - PJ[0], cz - PJ[2])      # dirección de Javi hacia ella
    ux, uz = math.sin(a0), math.cos(a0)
    q15 = (PJ[0] - ux * .1, F15, PJ[2] - uz * .1)
    yj = a0 + 2 * PI
    RJ.k(5.30, s, (-.85, F22, -3.2), 3 * PI / 2, "para").k(5.45, s, (-.95, F22, -3.2), 3 * PI / 2, "para")
    RJ.k(6.20, s, (-.95, F22, -3.2), 3 * PI / 2, "para").k(6.41, s, (-1.05, F22, -3.2), 3 * PI / 2, "sale")
    RJ.k(6.62, s, (-2.6, F22 + 1.3, -3.2), 3 * PI / 2, "sp")
    RJ.k(7.03, s, (-3.0, F19 + 2.25, -3.2), 3 * PI / 2, "golpe", curva="in")
    sup = .25       # Javi parado arriba del pecho de ella
    RJ.k(7.10, s, (-3.02, F19 - .45 + sup, -3.2), 2 * PI - .25, "sp", curva="in")
    for tb, fy in ((7.15, F18), (7.27, F17), (7.39, F16), (7.53, F15)):
        RJ.k(tb, s, (-3.02, fy + sup, -3.2), 2 * PI - .25, "golpe", curva="in")
    RJ.k(7.62, s, (-3.02, F15 + sup, -3.2), 2 * PI - .2, "sale")
    RJ.k(7.95, s, q15, yj, "golpe", alto=1.3)
    RV.k(7.10, s, (xc, F19 - .45, zc), 5 * PI / 2, "sp", curva="in")
    for tb, fy in ((7.15, F18), (7.27, F17), (7.39, F16), (7.53, F15)):
        RV.k(tb, s, (xc, fy, zc), 5 * PI / 2, "golpe", curva="in")
    RV.k(7.62, s, (xc, F15 + .2, zc), 5 * PI / 2, "para", curva="out").k(7.74, s, (xc, F15, zc), 5 * PI / 2, "para", curva="in")
    V.k(7.08, "sp", K(CAE, hd=(-10, 0, 0)))
    for tb in (7.15, 7.27, 7.39):
        V.k(tb, "out", LATIGO).k(tb + .06, "sp", CAE)
    V.k(7.53, "out", PLANA).k(7.62, "sp", K(PLANA, ra=(-45, 0, 70), al=(-40, 0, -70), rl=(-20, 0, 12), hd=(-8, 0, 0)))
    V.k(7.76, "io", PLANA)

    # ------------------------------------------------------------------ D. piso 15: ella pelea, él la revolea
    yv = a0 + PI + 2 * PI                        # ella mirando a Javi (continuo con 5π/2)
    p_stop = (q15[0] + ux * 1.05, F15, q15[2] + uz * 1.05)
    V.k(7.95, "in", K(PLANA, hd=(22, 30, 0), ra=(10, 0, 40)))
    V.k(8.10, "io", K(an=(-38, 0, 0), lb=(20, 0, 0), hd=(20, 0, 0), ra=(38, 0, 16), al=(38, 0, -16), rl=(-52, 0, 8), ll=(-58, 0, -8)))
    V.k(8.26, "io", K(lb=(35, 0, 0), hd=(25, 0, 0), rl=(80, 0, 6), rlp=(0, 6, 0), ll=(-70, 0, -6), llp=(0, 4, 0), ra=(-20, 0, 10), al=(-35, 0, -10)))
    FURIA = K(g=1.5, lb=(16, 0, 0), hd=(28, 0, 0), ra=(-10, 0, 16), al=(-10, 0, -16), rl=(0, 0, 5), ll=(0, 0, -5))
    V.k(8.42, "io", FURIA).k(8.55, "out", K(FURIA, g=3, lb=(22, 0, 0), hd=(-6, 0, 0), ra=(-28, 0, 10), al=(-28, 0, -10)))
    V.correr(8.60, 8.92, ciclo=.32, fase=.5, extra=P(hd=(-10, 0, 0)))
    V.k(8.97, "in", K(g=3, lb=(18, 40, 0), bd=(0, 10, 0), hd=(-5, -30, 0), ra=(48, 0, 12), al=(-85, 16, 0), rl=(25, 0, 4), ll=(-35, 0, -4)))
    PUNO = K(g=2, lb=(10, -44, 0), bd=(2, -14, 0), hd=(2, 50, 0), ra=(-98, -8, 0), al=(28, 0, -22), rl=(38, 0, 4), ll=(-34, 0, -4))
    V.k(9.13, "out", PUNO).k(9.24, "io", K(PUNO, lb=(16, -58, 0), hd=(2, 56, 0), ra=(-86, 26, 0)))
    V.k(9.34, "in", K(g=3, lb=(10, 0, 0), hd=(0, 45, 0), ra=(-60, -22, 0), al=(-60, 22, 0), rl=(-60, 0, 0), rlp=(0, 5, 0), ll=(5, 0, 0)))
    V.k(9.52, "sp", K(g=2, lb=(25, 0, 0), hd=(0, 80, 0), ra=(-40, 0, 30), al=(-40, 0, -30), rl=(40, 0, 0), rlp=(0, 3, 0)))
    PATADA = K(g=1.5, la=(10, 0, 0), lb=(45, 0, 0), hd=(-12, 70, 0), ra=(-30, 0, 40), al=(-30, 0, -40), rl=(95, 0, 0), ll=(-10, 0, 0))
    V.k(9.61, "out", PATADA)
    V.k(9.77, "out", K(PATADA, hd=(-22, 80, 0), ra=(-120, 0, -20), al=(-110, 0, 20)))
    V.k(9.90, "io", K(an=(30, 0, 0), lb=(30, 0, 0), hd=(-20, 0, 0), ra=(-140, 0, -20), al=(-130, 0, 20), rl=(0, 0, 0), ll=(-30, 0, -8)))
    VUELA = K(an=(90, 0, 0), hd=(-30, 0, 0), ra=(-165, 0, -30), al=(-155, 0, 30), rl=(0, 0, 0), ll=(-25, 0, -10))
    V.k(10.10, "sp", VUELA)
    for i, tt in enumerate((10.45, 10.8, 11.1)):
        sg = 1 if i % 2 == 0 else -1
        V.k(tt, "sp", K(VUELA, hd=(-20, 0, 0), ra=(-175, 0, -8 * sg), al=(-172, 0, 8 * sg), ll=(-15 + 8 * sg, 0, -6)))
    V.k(11.37, "out", K(VUELA, hd=(-35, 0, 0), ra=(-178, 0, 0), al=(-178, 0, 0), ll=(0, 0, -4)))
    RV.k(7.95, s, (xc, F15, zc), 5 * PI / 2, "para").k(8.10, s, (xc, F15, zc), 5 * PI / 2, "para")
    RV.k(8.26, s, (-2.95, F15, -3.35), yv, "para").k(8.60, s, (-2.97, F15, -3.4), yv, "para")
    RV.k(8.95, s, p_stop, yv, "golpe")
    lunge = (p_stop[0] + ux * -.25, F15, p_stop[2] + uz * -.25)
    RV.k(9.13, s, lunge, yv, "golpe", curva="out").k(9.32, s, lunge, yv, "para")
    RV.k(9.52, s, lunge, yv + PI, "sp").k(9.61, s, lunge, yv + PI + .04, "golpe").k(9.77, s, lunge, yv + PI, "para")
    # Javi: guardia, recibe el puño, bloquea la patada, le agarra la pierna
    CALMA = K(g=.5, lb=(-3, 20, 0), hd=(8, -20, 0), ra=(-2, 0, 9), al=(-4, 0, -9), rl=(8, 0, 6), ll=(-10, 0, -6))
    J.k(8.12, "io", CALMA).k(8.26, "io", K(CALMA, al=(-84, 8, -4), hd=(2, -20, 0)))
    J.k(8.34, "io", K(CALMA, al=(-108, 8, -4), hd=(-6, -20, 0))).k(8.41, "io", K(CALMA, al=(-84, 8, -4), hd=(0, -20, 0)))     # "vení"
    J.k(8.48, "io", K(CALMA, al=(-108, 8, -4), hd=(-6, -20, 0))).k(8.60, "io", K(CALMA, al=(-40, 0, -8)))
    J.k(8.95, "io", K(CALMA, g=2, lb=(2, 14, 0), hd=(-2, -14, 0), ra=(-30, 0, 14), al=(-45, 0, -14)))
    J.k(9.125, "io", K(CALMA, g=2, lb=(4, 10, 0), hd=(0, -10, 0), ra=(-34, 0, 14), al=(-55, 0, -12)))
    J.k(9.19, "out", K(g=2, la=(-8, 0, 0), lb=(-25, 28, 0), bd=(-10, 10, 0), hd=(-45, 30, 0), ra=(-30, 0, 45), al=(-60, 0, -40), rl=(-25, 0, 6), ll=(20, 0, -6), it=(30, 0, 0)))
    J.k(9.32, "io", K(CALMA, g=3, lb=(14, 30, 0), hd=(4, 10, 6), ra=(-20, 0, 20), al=(-50, 10, -10)))
    J.k(9.45, "io", K(g=3, lb=(10, -10, 0), hd=(0, 0, 0), ra=(-20, 0, 15), al=(-110, 35, 0), rl=(-15, 0, 5), ll=(15, 0, -5)))
    J.k(9.61, "out", K(g=3, lb=(-12, -15, 0), hd=(-12, 0, 0), ra=(-20, 0, 25), al=(-100, 42, 0), rl=(-20, 0, 6), ll=(20, 0, -6)))
    J.k(9.70, "in", K(g=3, lb=(15, 0, 0), ra=(-70, -15, 0), al=(-70, 15, 0), rl=(-20, 0, 5), ll=(20, 0, -5)))
    AGARRA = K(g=3, la=(-5, 0, 0), lb=(5, 0, 0), hd=(5, 0, 0), ra=(-82, -12, 0), al=(-82, 12, 0), rl=(-15, 0, 6), ll=(15, 0, -6), it=(185, 0, 0))
    J.k(9.77, "out", AGARRA).k(9.95, "io", K(AGARRA, g=4, la=(-12, 0, 0), lb=(-15, 0, 0)))
    J.k(10.30, "sp", K(AGARRA, la=(-18, 0, 0), lb=(-20, 0, 0), hd=(-5, 0, 0), rl=(-10, 0, 10), ll=(10, 0, -10)))
    J.k(10.62, "sp", K(AGARRA, la=(-22, 0, 0), lb=(-20, 0, 0), ra=(-88, -8, 0), al=(-88, 8, 0), rl=(-10, 0, 10), ll=(10, 0, -10)))
    J.k(11.00, "sp", K(AGARRA, la=(-24, 0, 0), lb=(-22, 0, 0), ra=(-88, -8, 0), al=(-88, 8, 0), rl=(-12, 0, 12), ll=(12, 0, -12)))
    J.k(11.30, "in", K(AGARRA, la=(-20, 0, 0), lb=(-15, -25, 0), ra=(-80, -10, 0), al=(-80, 10, 0)))
    SUELTA = K(g=2, la=(5, 0, 0), lb=(25, 35, 0), bd=(5, 10, 0), hd=(0, 25, 0), ra=(-110, -20, 0), al=(-100, 20, 0),
               rl=(-25, 0, 10), ll=(25, 0, -10), it=(185, 0, 0))
    J.k(11.37, "out", SUELTA).k(11.55, "io", K(SUELTA, lb=(15, 25, 0), ra=(-70, -10, 0), al=(-60, 10, 0)))
    J.k(11.85, "io", K(SERIO, it=(20, 0, 0)))
    RJ.k(8.15, s, q15, yj, "para").k(9.05, s, q15, yj, "para")
    kb1 = (q15[0] - ux * .35, F15, q15[2] - uz * .35)
    kb2 = (kb1[0] - ux * .2, F15, kb1[2] - uz * .2)
    RJ.k(9.135, s, q15, yj, "sale").k(9.30, s, kb1, yj - .3, "para").k(9.45, s, kb1, yj, "para")
    RJ.k(9.61, s, kb1, yj, "sale").k(9.70, s, kb2, yj, "para").k(9.77, s, PJ, yj, "para")

    # giro gigante: la agarra del tobillo y la revolea (sentido horario), suelta mirando a la ventana
    h3, D = T["h3"], T["h3"] - T["agarra2"]
    lv = (lunge[0], lunge[2])
    R0 = math.hypot(lv[0] - PJ[0], lv[1] - PJ[2])
    a_cat = math.atan2(lv[0] - PJ[0], lv[1] - PJ[2])
    a_fin = -PI / 2 - .1 - 2 * PI
    TH = a_cat - a_fin
    w_fin = 11.0
    pexp = w_fin * D / TH
    off_v = (yv + PI) - a_cat

    def ang(t):
        u = max(0.0, min(1.0, (t - T["agarra2"]) / D))
        return a_cat - TH * u ** pexp

    PJ2 = (-3.35, F15, -3.95)        # mientras gira camina hacia el medio: así no pega contra la ventana ni las columnas

    def centro(t):
        k = AU.ease("io", (t - T["agarra2"]) / .72)
        return tuple(PJ[q] + (PJ2[q] - PJ[q]) * k for q in range(3))

    def giro_v(t):
        a, c = ang(t), centro(t)
        k = AU.ease("io", (t - T["agarra2"]) / .38)
        R = R0 + (1.03 - R0) * k
        return (c[0] + math.sin(a) * R, F15 + .15 * k + .55 * AU.ease("io", (t - 10.5) / .8), c[2] + math.cos(a) * R), a + off_v
    RV.fn(T["agarra2"], h3, s, giro_v)
    RJ.fn(T["agarra2"], h3, s, lambda t: (centro(t), ang(t) + 2 * PI))
    PJ = PJ2
    RJ.k(h3, s, PJ, a_fin + 2 * PI, "sp")

    # ------------------------------------------------------------------ E. vuela por la ventana y cae sobre el auto
    p0, y0 = giro_v(h3 - 1e-4)
    pa, _ = giro_v(h3 - .02)
    vel = ((p0[0] - pa[0]) / .02, (p0[2] - pa[2]) / .02)
    kd = 2.0
    car = (CAR["x"], .2, CAR["z"])
    H4 = T["h4"]
    DF = H4 - h3
    dec = (1 - math.exp(-kd * DF)) / kd
    corr = (car[0] - p0[0] - vel[0] * dec, car[2] - p0[2] - vel[1] * dec)
    # cuándo cruza el vidrio (z = -BZ): sin la corrección (que todavía es casi 0 ahí)
    t_v = h3
    while t_v < H4:
        tau = t_v - h3
        zz = p0[2] + vel[1] * (1 - math.exp(-kd * tau)) / kd + corr[1] * AU.ease("io", tau / DF)
        if zz <= -BZ:
            break
        t_v += .002
    T["vidrio"] = round(t_v, 3)
    t_cae = t_v + .1
    y_car = car[1]
    y_fin = y0 + 2 * PI * 0 + (PI - (y0 % (2 * PI)))       # termina mirando -z (a lo largo del auto: atravesada)

    def vuelo(t):
        tau = t - h3
        e = (1 - math.exp(-kd * tau)) / kd
        c = AU.ease("io", tau / DF)
        x = p0[0] + vel[0] * e + corr[0] * c
        z = p0[2] + vel[1] * e + corr[1] * c
        uy = max(0.0, (t - t_cae) / (H4 - t_cae))
        y = p0[1] + (y_car - p0[1]) * uy ** 2 if t > t_cae else p0[1] + .25 * math.sin(min(1.0, tau / .3) * PI / 2)
        return (x, y, z), y0 + (y_fin - y0) * AU.ease("io", tau / DF)
    RV.fn(h3, H4, s, vuelo)
    # da vueltas en el aire (1.5 mortales) moviendo brazos y piernas
    V.vueltas = 0.0
    for i, (tt, ang_x) in enumerate(((11.6, 130), (12.0, 220), (12.4, 330), (12.8, 420), (13.2, 520), (13.6, 600))):
        sg = 1 if i % 2 == 0 else -1
        V.k(tt, "sp", K(an=(ang_x, 0, 0), lb=(-10 * sg, 0, 0), hd=(-25 * sg, 0, 0), ra=(-150 + 40 * sg, 0, -40 * sg),
                        al=(-120 - 30 * sg, 0, 35 * sg), rl=(-40 + 30 * sg, 0, 10), ll=(-10 - 35 * sg, 0, -10)))
    ROTA = K(an=(630, 0, 0), lb=(-16, 0, 0), hd=(-12, 0, 0), ra=(25, 0, 75), al=(25, 0, -75), rl=(35, 0, 8), ll=(35, 0, -8))
    V.k(H4, "out", ROTA).k(H4 + .13, "sp", K(ROTA, lb=(-25, 0, 0), ra=(-20, 0, 70), al=(-15, 0, -70), rl=(10, 0, 8)))
    V.k(H4 + .3, "io", ROTA).k(H4 + .75, "io", K(ROTA, hd=(-14, 10, 0), al=(30, 0, -80)))
    V.k(H4 + 1.0, "in", K(ROTA, hd=(-16, 34, 0), al=(62, 0, -62), ra=(28, 0, 72))).k(H4 + 1.12, "back", K(ROTA, hd=(-18, 46, 0), al=(66, 0, -58), ra=(28, 0, 72)))
    TIRADA = K(ROTA, hd=(-18, 44, 0), al=(66, 0, -58), ra=(28, 0, 72))
    V.k(15.85, "sp", TIRADA).k(15.93, "out", K(TIRADA, lb=(-4, 0, 0), hd=(-4, 36, 0), ra=(4, 0, 66), rl=(24, 0, 8))).k(16.15, "io", TIRADA)
    V.k(16.30, "sp", TIRADA).k(16.36, "out", K(TIRADA, lb=(-9, 0, 0), hd=(-10, 40, 0), ra=(16, 0, 70))).k(16.55, "io", TIRADA).k(17.6, "sp", TIRADA)
    RV.k(H4, s, car, y_fin, "golpe").k(H4 + .13, s, (car[0], car[1] + .12, car[2]), y_fin, "para", curva="out")
    RV.k(H4 + .3, s, car, y_fin, "para", curva="in")
    T["pv"] = 17.67
    # el portal se abre arriba del auto y la chupa: primero flota despacio, colgando floja, y después se va de golpe
    FLOTA = K(an=(630, 0, 0), lb=(-16, 0, 0), hd=(-40, 12, 0), ra=(72, 0, 26), al=(64, 0, -22), rl=(46, 0, 7), ll=(34, 0, -7))
    V.k(T["pv"], "sp", TIRADA).k(T["pv"] + .36, "io", FLOTA).k(T["pv"] + .75, "in", K(FLOTA, lb=(-30, 0, 0), hd=(-52, 6, 0), ra=(100, 0, 12), al=(94, 0, -10), rl=(66, 0, 5), ll=(56, 0, -5)))
    RV.k(T["pv"], s, car, y_fin, "para").k(T["pv"] + .06, s, car, y_fin, "para").k(T["pv"] + .42, s, (car[0], car[1] + .75, car[2]), y_fin + .12, "sp", curva="io")
    RV.k(T["pv"] + .75, s, (car[0], G.PORT_V - .55, car[2]), y_fin + .5, "sale", curva="in")
    # Javi camina a la ventana y mira para abajo, serio
    ventana = (PIV["x"] + .1, F15, -BZ + .55)
    yw = -PI
    J.caminar(T["camina"], T["borde"] - .1, paso=.42, cab=(10, 0, 0), lanza=(0, 0, 0))
    MIRA = K(la=(3, 0, 0), lb=(22, 6, 0), bd=(6, 0, 0), hd=(14, -4, 0), ra=(-6, 0, 8), al=(-50, 8, -6), rl=(6, 0, 4), ll=(-8, 0, -4))
    J.k(T["borde"], "io", MIRA).k(13.50, "sp", K(MIRA, hd=(26, -2, 0))).k(13.80, "sp", K(MIRA, lb=(26, 6, 0), hd=(38, -2, 0)))   # la sigue con la mirada
    J.k(14.02, "out", K(MIRA, lb=(25, 6, 0), hd=(40, -2, 0))).k(14.7, "sp", K(MIRA, lb=(23, 5, 0), hd=(42, -3, 0)))
    ERGUIDO = K(lb=(2, 0, 0), hd=(34, 0, 0), ra=(-3, 0, 8), al=(-3, 0, -8), rl=(3, 0, 3), ll=(-4, 0, -3))
    J.k(15.15, "io2", K(ERGUIDO, lb=(-5, 0, 0), bd=(-4, 0, 0), hd=(30, 0, 0), ra=(2, 0, 13), al=(2, 0, -13)))      # toma aire
    J.k(15.60, "io2", K(ERGUIDO, lb=(5, 0, 0), bd=(3, 0, 0), hd=(38, 0, 0)))                                        # y lo suelta
    J.k(15.95, "io", K(ERGUIDO, hd=(24, 6, 20))).k(16.12, "back", K(ERGUIDO, hd=(20, 8, 27)))                       # se truena el cuello
    J.k(16.45, "io", K(ERGUIDO, hd=(24, -6, -16))).k(16.60, "back", K(ERGUIDO, hd=(22, -8, -24)))
    J.k(16.92, "io2", K(ERGUIDO, hd=(36, 0, 0)))
    J.k(17.10, "in", K(ERGUIDO, hd=(38, 0, 0))).k(17.32, "out", K(ERGUIDO, lb=(-2, 0, 0), hd=(3, 0, 0)))            # levanta la mirada: ojos
    J.k(17.95, "sp", K(ERGUIDO, lb=(-1, 0, 0), hd=(5, 3, 0)))
    RJ.k(11.55, s, PJ, a_fin + 2 * PI - .5, "para").k(T["camina"], s, PJ, a_fin + 2 * PI - .6, "para")
    yd = math.atan2(ventana[0] - PJ[0], ventana[2] - PJ[2])
    yd = yd + 2 * PI * round(((a_fin + 2 * PI - .6) - yd) / (2 * PI))
    RJ.k(T["camina"] + .12, s, PJ, yd, "sale").k(T["borde"] - .1, s, ventana, yd, "golpe").k(T["borde"] + .15, s, ventana, yw, "para")
    # el portal: se da vuelta y camina hacia el portal (z = -4.5)
    T["pj"] = 18.60
    RJ.k(T["pj"] + .03, s, ventana, yw, "para").k(T["pj"] + .28, s, ventana, 0.0, "para")
    RJ.k(T["pj"] + 1.3, s, (PIV["x"] + .05, F15, -4.6), 0.0, "sp")
    J.k(T["pj"] + .03, "io", K(SERIO, hd=(10, -34, 0))).k(T["pj"] + .25, "io", K(SERIO, hd=(5, -26, 0), lb=(3, -10, 0)))
    J.caminar(T["pj"] + .3, T["pj"] + 1.3, paso=.5, cab=(4, 0, 0), lanza=(0, 0, 0))

    # ------------------------------------------------------------------ F. vuelta al mapa
    T["back"] = T["pj"] + 1.5
    back = T["back"]
    AP = G.PORT_M - 1.0                      # altura de los pies cuando el centro del cuerpo está en el portal
    RV.k(back, m, (0, AP + .4, 1.3), y_fin, "sale").k(back + .34, m, (0, -.86, 1.0), y_fin, "golpe", curva="in")
    RV.k(back + .39, m, (0, 0, .98), y_fin, "sp").k(back + .50, m, (0, .34, .93), y_fin, "para", curva="out").k(back + .64, m, (0, -.1, .88), y_fin, "para", curva="in")
    V.k(back, "sp", K(ROTA, an=(560, 0, 0), lb=(-10, 0, 0), ra=(-120, 0, 20), al=(-110, 0, -20)))
    KO = K(PLANA, an=(630, 0, 0), hd=(30, 18, 0))      # la cabeza un poco levantada: la espalda queda apoyada de verdad
    V.k(back + .20, "sp", K(CAE, an=(618, 0, 0))).k(back + .34, "out", KO).k(back + .48, "sp", K(KO, hd=(-4, 30, 0), ra=(-52, 0, 64), al=(-46, 0, -62), rl=(-30, 0, 12), ll=(-20, 0, -12)))
    V.k(back + .66, "io", KO)
    # él baja después, derecho, y cae agachado al lado de ella
    pj_m = (.5, 0, 2.45)
    RJ.k(back, m, (.5, AP + 1.6, 2.45), PI, "para").k(back + .56, m, (.5, AP + 1.2, 2.45), PI, "sale").k(back + .86, m, pj_m, PI, "golpe", curva="in")
    RJ.k(back + 1.25, m, pj_m, PI, "para")
    BAJA = K(lb=(6, 0, 0), hd=(20, 0, 0), ra=(-20, 0, 38), al=(-20, 0, -42), rl=(8, 0, 6), ll=(-26, 0, -5), llp=(0, 3, 0))
    J.k(back, "io", BAJA).k(back + .70, "sp", BAJA)
    J.k(back + .86, "out", K(g=6.5, lb=(40, 10, 0), hd=(-14, -8, 0), ra=(20, 0, 44), al=(-46, 0, -20), rl=(24, 0, 8), ll=(-30, 0, -8)))
    J.k(back + 1.02, "io", K(g=5, lb=(30, 6, 0), hd=(-4, -4, 0), ra=(4, 0, 30), al=(-36, 0, -16), rl=(18, 0, 7), ll=(-24, 0, -7)))
    FINAL = K(lb=(5, -15, 0), hd=(26, 10, 0), ra=(-150, 0, -25), it=(-30, 0, 0), al=(10, 0, -30), rl=(5, 0, 4), ll=(-5, 0, -4))
    J.k(back + 1.42, "io2", K(SERIO, hd=(24, 0, 0), it=(60, 0, 0))).k(back + 1.72, "back", FINAL).k(back + 2.15, "sp", K(FINAL, hd=(28, 12, 0)))
    T["dur"] = back + 2.42

    # suelo (qué parte toca la altura de la raíz)
    sj = [(.80, 1.70, "cuerpo"), (2.92, 3.15, "cuerpo"), (3.15, 6.41, "pies"), (7.05, 7.62, "pies"),
          (7.95, back - .01, "pies"), (back + .86, T["dur"] + 1, "pies")]
    sv = [(.77, 2.56, "cuerpo"), (2.78, 3.38, "pies"), (3.67, 4.12, "pies"), (4.58, 4.68, "pies"),
          (5.06, 6.28, "cuerpo"), (6.28, 7.06, "pies"), (7.06, 8.26, "cuerpo"), (8.26, 9.85, "pies"),
          (back + .34, T["dur"] + 1, "cuerpo")]
    mas = lambda xs: [(a + DX, b + DX) + tuple(r) for a, b, *r in xs]
    sj, sv = [(0, .66, "pies")] + mas(sj), [(0, .69, "pies")] + mas(sv)
    Ja = Actor("Javi", RJ, J, sj, mas([(2.9, 3.4, 1.6, 1.1), (5.3, 6.1, 1.8, 1.0), (8.0, 9.0, 1.0, .6), (11.7, 18.3, 1.5, .42), (back + 1.2, 40, 1.4, .5)]))
    Va = Actor("Victima", RV, V, sv, mas([(5.55, 7.0, 1.6, 1.4), (7.7, 8.7, 2.0, 1.5), (H4 + .6, 17.6, 1.3, .9), (back + .8, 40, .8, .7)]))

    # ------------------------------------------------------------------ marcas que usan las cámaras, el set y el juego
    T["_javi_agarre15"] = PJ
    T["_orbita0"] = .9
    T["caida"] = T["vidrio"] + .2
    T["silencio"] = H4 - .4
    T["alarma"] = H4 + .15
    T["ojos"] = 17.02
    T["pvOff"] = T["pv"] + .75
    T["alarmaOff"] = T["pv"] + .1
    T["vHide"] = T["pv"] + .73
    T["pjOff"] = T["pj"] + 1.3
    T["jHide0"] = T["pj"] + 1.28
    T["jHide1"] = back + .56
    T["cae2"] = back + .34       # ella pega contra el piso del mapa
    T["pisa2"] = back + .86      # él cae parado
    T["final"] = back + 1.76     # el golpe final llega cuando él apoya la lanza en el hombro (ella ya está tirada)
    T["pin2"] = back - .3
    T["pin2Off"] = back + .95
    T["lineas"] = [[2.3, 2.5], [2.62, 2.92], [T["h1"], T["l19"]], [T["salto"], T["l15"]],
                   [T["gira"], T["vidrio"] + .2], [T["vidrio"] + .8, H4]]
    # lanza en la espalda mientras usa las manos (el juego la guarda y la saca en estos tiempos)
    T["espalda"] = [[.24 - DX, 2.64], [3.70, 5.60], [7.80, back + 1.12]]
    # expresiones (estados de cara del juego: js/graficos/expresiones.js)
    T["caras_j"] = [[1.28, "attackShout"], [1.62, "stun"], [1.72, "ragdoll"], [2.42, "attack"],
                    [2.62, "attackShout"], [3.0, "attack"], [3.47, "glanceU"], [3.70, "attack"], [4.53, "hurt"], [4.64, "attackShout"], [5.25, "glanceD"],
                    [6.15, "attack"], [6.38, "attackShout"], [7.10, "attack"], [8.0, "idle"], [8.24, "happy"], [8.62, "idle"], [9.13, "hurt"], [9.33, "attack"],
                    [9.72, "attackShout"], [11.6, "attack"], [12.0, "idle"], [13.4, "glanceD"], [15.1, "blink"], [15.6, "glanceD"], [16.05, "blink"],
                    [16.35, "glanceD"], [17.12, "glow"], [18.60, "idle"]]
    T["caras_v"] = [[1.26, "block"], [1.47, "grabbed"], [1.60, "attack"], [2.10, "attackShout"], [2.45, "attack"],
                    [3.05, "attackShout"], [3.70, "stun"], [3.90, "grabbed"], [4.44, "attackShout"], [4.62, "stun"], [4.70, "grabbed"], [5.07, "hurt"], [5.51, "ko"],
                    [5.92, "stun"], [6.66, "grabbed"], [6.86, "block"], [7.03, "hurt"], [7.53, "ko"], [7.95, "lowhp"], [8.28, "attack"], [8.55, "attackShout"],
                    [9.24, "attack"], [9.50, "attackShout"], [9.77, "stun"], [9.95, "grabbed"], [11.37, "ragdoll"], [13.92, "hurt"], [14.75, "ko"]]
    T["impactos"] = [[1.38, "tinta", "v"], [1.55, "tinta", "j"],
                     [2.30, "golpe", "j"], [2.50, "fuerte", "j"], [2.92, "choque", "j"], [4.53, "golpe", "j"],
                     [9.13, "fuerte", "j"], [9.61, "golpe", "j"], [9.77, "tinta", "v"]]
    # ------------------------------------------------------------------ todo a la misma línea de tiempo (la parte nueva + la pelea corrida)
    for k, v in list(T.items()):
        if k in ("lineas", "espalda"):
            T[k] = [[a + DX, b + DX] for a, b in v]
        elif k in ("caras_j", "caras_v", "impactos"):
            T[k] = [[x[0] + DX] + list(x[1:]) for x in v]
        elif isinstance(v, (int, float)) and not k.startswith("_"):
            T[k] = v + DX
    T.update(N)
    T["_caida"] = CAIDA
    T["lineas"] = [[.26, .70], [1.52, 2.02], [2.30, 3.10], [4.42, 5.60]] + T["lineas"]
    T["caras_j"] = [[0, "attack"], [.24, "attackShout"], [.86, "attack"], [1.20, "glow"], [1.47, "attackShout"], [2.02, "attack"], [3.08, "attackShout"], [3.60, "hurt"],
                    [3.70, "attack"], [3.82, "stun"], [3.98, "attackShout"], [4.24, "attack"], [4.44, "glow"], [4.56, "attackShout"], [5.62, "attack"]] + T["caras_j"]
    T["caras_v"] = [[0, "block"], [.50, "stun"], [.71, "hurt"], [1.05, "ko"], [1.40, "stun"], [1.53, "hurt"], [2.02, "ko"], [2.80, "stun"], [2.98, "block"], [3.30, "stun"],
                    [3.44, "attack"], [3.54, "attackShout"], [3.70, "attack"], [3.78, "attackShout"], [4.18, "hurt"], [4.40, "stun"], [4.60, "grabbed"], [5.25, "hurt"], [5.70, "grabbed"]] + T["caras_v"]
    T["impactos"] = [[.70, "golpe", "v"], [1.52, "fuerte", "v"], [3.20, "tinta", "v"], [3.58, "golpe", "j"], [3.80, "golpe", "j"], [4.12, "fuerte", "p"], [4.60, "tinta", "v"]] + T["impactos"]
    return Ja, Va, T


# ============================================================================= ritmo + física
# velocidad del tiempo por tramo (tiempo de guion): < 1 = se estira (cámara lenta, poses que se leen), > 1 = apura
DX = 4.8        # cuánto se corre la pelea del edificio (la parte nueva del mapa y el cielo dura eso + 1.2 s)
RITMO_A = [
    (.70, .745, .35), (.98, 1.14, .8), (1.16, 1.46, .62), (1.525, 1.545, .4),          # gancho · flota arriba con los puños en alto · martillazo
    (2.04, 2.30, .8), (2.34, 2.84, .62), (3.20, 3.235, .4), (3.36, 3.44, .7), (3.58, 3.625, .35), (3.80, 3.84, .45),   # la pelea en el aire
    (3.98, 4.10, .75), (4.12, 4.175, .22), (4.34, 4.44, .6), (4.60, 4.65, .35), (4.68, 5.12, .62),       # choque de puños · pisa el aire · la agarra de la cara
    (5.13, 5.24, .7),
]
RITMO = [
    (1.12, 1.30, .75), (1.30, 1.40, .8), (1.40, 1.62, .75),            # forcejeo en el piso
    (1.66, 2.10, .85), (2.10, 2.24, .45), (2.24, 2.50, .95),           # tomoe nage: cuelga en el aire
    (2.52, 2.62, .5), (2.93, 3.08, .4),                                # se comprime en el techo · pose de héroe
    (3.40, 3.50, .7), (3.50, 3.58, .22), (3.58, 3.66, .7),             # esquive en cámara lenta: la rodilla pasa por la cara
    (3.90, 4.44, .85), (4.54, 4.64, .6), (4.70, 4.86, .75), (4.86, 4.97, .4),   # la ahorca · codazo · la sostiene arriba
    (5.08, 5.12, .6), (6.45, 6.72, .5), (7.04, 7.07, .4),              # salto al hueco flotando
    (7.55, 7.62, .6), (9.13, 9.20, .3), (9.20, 9.34, .8), (9.44, 9.60, .8), (9.61, 9.68, .45), (9.77, 9.95, .5),
    (11.38, 11.44, .5), (11.46, 11.75, 1.35),
    (13.94, 14.02, .5), (14.95, 16.95, 1.6), (18.95, 19.85, 1.3),
]


def construir():
    """resultado final (con ritmo y física). Se guarda en disco: si no cambió nada, no se recalcula"""
    import hashlib
    import pickle
    h = hashlib.sha1()
    for f in ("caida_libre_autor.py", "caida_libre_fisica.py", "caida_libre_guion.py", "cine_comun.py"):
        h.update(open(os.path.join(AQUI, f), "rb").read())
    cache = os.path.join(AQUI, "..", "..", "blender", "javi_caida_libre", "_revision", "anim_cache.pkl")
    try:
        clave, res = pickle.load(open(cache, "rb"))
        if clave == h.hexdigest():
            return res
    except Exception:
        pass
    res = _construir()
    for P in res[:2]:
        P.actor = None       # tiene funciones: no se puede guardar
    try:
        os.makedirs(os.path.dirname(cache), exist_ok=True)
        pickle.dump((h.hexdigest(), res), open(cache, "wb"))
    except Exception as e:
        print("AVISO sin caché:", e)
    return res


def _construir():
    import caida_libre_fisica as F
    Ja, Va, T0 = guion_crudo()
    R0 = F.Ritmo(RITMO_A + [(a + DX, b + DX, k) for a, b, k in RITMO], T0["dur"])
    R = lambda t: R0(t + DX)          # los tiempos escritos acá abajo son los de la pelea del edificio
    T = {}
    for k, v in T0.items():
        if k == "lineas":
            T[k] = [[R0(a), R0(b)] for a, b in v]
        elif k in ("impactos", "caras_j", "caras_v"):
            T[k] = [[R0(x[0])] + list(x[1:]) for x in v]
        elif k == "espalda":
            T[k] = [[R0(a), R0(b)] for a, b in v]
        elif isinstance(v, (int, float)) and not k.startswith("_"):
            T[k] = R0(v)
        else:
            T[k] = v
    J, V = F.Pista(Ja, R0, T["dur"]), F.Pista(Va, R0, T["dur"])
    tr = lambda xs: [(R(x[0]), R(x[1])) + tuple(x[2:]) for x in xs]
    grip = F.agarre_lanza(J)
    TR = F.TRONCO
    F.separar(J, V, tr([
        (.66 - DX, .80 - DX, "v", "h", TR, TR), (3.10 - DX, 3.90 - DX, "j", "y+", TR, TR), (4.55 - DX, 5.56 - DX, "j", "y+", TR, TR), (.80, 1.66, "j", "y+", TR, TR), (1.70, 2.2, "j", "y+", TR, TR),
        (3.34, 3.70, "j", "h", TR, TR), (3.84, 4.62, "j", "h", TR, TR), (4.74, 5.0, "v", "y-", TR, TR), (8.70, 9.76, "v", "h", TR, TR)]))
    F.pasos(J, corre=tr([(.32 - DX, .62 - DX)]))
    F.pasos(V, corre=tr([(3.10, 3.38), (8.58, 8.94)]))
    B, PI_ = ("right_arm", "left_arm"), ("right_leg", "left_leg")
    F.inercia(J, tr([(.72 - DX, 1.0 - DX, ("left_arm",), .35), (2.3 - DX, 2.95 - DX, B + PI_, .3), (3.60 - DX, 3.74 - DX, B + ("head",), .5), (3.82 - DX, 3.98 - DX, B + PI_, .5),
                     (4.18 - DX, 4.38 - DX, B + PI_, .55), (4.56 - DX, 5.56 - DX, ("left_arm",) + PI_, .3), (1.74, 2.46, B, .5), (1.80, 2.42, PI_, .35), (2.66, 2.86, B, .3), (3.50, 3.68, B, .3), (4.53, 4.66, ("head",), .5), (6.50, 6.98, B, .25),
                     (7.68, 7.92, B, .3), (9.12, 9.36, B + ("head",), .5), (9.61, 9.70, ("head",), .4), (11.37, 11.7, B, .4)]))
    F.inercia(V, tr([(.72 - DX, 1.50 - DX, B + PI_, .75), (.72 - DX, 1.50 - DX, ("head",), .5), (1.54 - DX, 2.0 - DX, B + PI_, .5), (2.03 - DX, 2.80 - DX, B + PI_ + ("head",), .6),
                     (4.18 - DX, 4.52 - DX, B + PI_, .7), (4.62 - DX, 5.56 - DX, PI_, .45), (.78, 1.12, B + PI_, .7), (.78, 1.12, ("head",), .4), (4.16, 4.44, PI_, .35), (4.70, 5.05, B + PI_, .75), (4.70, 5.05, ("head",), .5),
                     (5.08, 5.94, B + PI_, .8), (5.08, 5.94, ("head",), .45), (7.05, 7.90, B + PI_, .85), (7.05, 7.90, ("head",), .5),
                     (9.86, 11.40, B, .6), (9.86, 11.40, ("head",), .35), (11.42, 13.9, B + PI_, .5), (13.93, 15.2, B + PI_, .8), (13.93, 15.2, ("head",), .6),
                     (T0["back"] + .1 - DX, T0["back"] + .75 - DX, B + PI_, .7)]))
    de = lambda W, h, p: (lambda i: F.punto(W, i, h, p))
    j, v = J.W, V.W

    def piso(W, h):
        """debajo de la mano, en el piso"""
        def f(i):
            q = F.punto(W, i, h, F.PUNTA[h])
            return np.array([q[0], J.piso[i] + .5, q[2]])
        return f
    F.INFORME.clear()

    def ag_(P, xs):
        F.agarrar(P, [(h, R(a), R(b), fn, en, sa, nom) for h, a, b, fn, en, sa, nom in xs])
    def antepecho(i):
        q = F.punto(J.W, i, "body", (7.5, -11, 0))
        return np.array([q[0], (F15 + .9) * U + 1.0, (-BZ + .1) * U])
    # primero lo que no depende de brazos/piernas ajenos (manos contra troncos), después lo demás
    ag_(V, [
        ("right_arm", 1.32, 1.44, de(v, "head", (1.6, 3.2, 6.4)), .10, .08, "bloquea el puño (cruza los brazos)"),
        ("left_arm", 1.32, 1.44, de(v, "head", (-1.6, 4.4, 6.6)), .10, .08, "bloquea el puño (cruza los brazos)"),
        ("right_arm", 1.64, 2.02, de(j, "body", (3.0, -2.5, 2.4)), .08, .10, "lo agarra de la ropa"),
        ("left_arm", 1.64, 2.02, de(j, "body", (-3.0, -2.5, 2.4)), .08, .10, "lo agarra de la ropa"),
        ("right_leg", 1.72, 2.27, de(j, "low_body", (0, 3.0, 2.2)), .10, .08, "pie en la panza"),
    ])
    n_ = lambda t: t - DX
    def nudillos(i):          # punto medio entre los dos puños cuando chocan
        return (F.punto(j, i, "right_arm", (0, -11.0, 0)) + F.punto(v, i, "right_arm", (0, -11.0, 0))) / 2
    ag_(V, [
        ("right_arm", n_(3.14), n_(3.24), de(v, "head", (1.6, 3.0, 6.2)), .08, .07, "se cubre la cara en el aire"),
        ("left_arm", n_(3.14), n_(3.24), de(v, "head", (-1.6, 4.2, 6.4)), .08, .07, "se cubre la cara en el aire"),
    ])
    ag_(J, [
        ("right_arm", n_(.695), n_(.735), de(v, "head", (.6, .2, 3.6)), .04, .10, "gancho en la pera"),
        ("right_arm", n_(1.515), n_(1.56), de(v, "body", (.9, -7.0, 2.6)), .03, .06, "martillazo en la panza"),
        ("left_arm", n_(1.515), n_(1.56), de(v, "body", (-.9, -7.0, 2.6)), .03, .06, "martillazo en la panza"),
        ("right_arm", n_(3.195), n_(3.235), de(v, "head", (0, 3.6, 8.2)), .035, .06, "puño contra la guardia"),
        ("left_arm", n_(3.395), n_(3.43), de(v, "head", (-7.5, 4.5, 2.0)), .035, .06, "segundo puño, al aire"),
        ("right_arm", n_(4.115), n_(4.17), nudillos, .04, .04, "choque de puños"),
        ("right_arm", n_(4.595), 1.12, de(v, "head", (0, 3.4, 4.6)), .05, .07, "la palma en la cara"),
        ("left_arm", 1.18, 1.42, de(v, "body", (-1.6, -3.0, 2.4)), .06, .05, "la agarra de la ropa"),
        ("right_arm", 1.375, 1.40, de(v, "head", (0, 3.8, 8.6)), .035, .05, "puño contra los antebrazos"),
        ("right_arm", 1.48, 1.62, de(v, "body", (1.6, -3.0, 2.4)), .06, .05, "la agarra de la ropa"),
        ("left_arm", 1.545, 1.62, de(v, "body", (-7.5, 4.0, -1.0)), .035, .06, "puño al piso"),
        ("left_arm", 2.93, 3.10, piso(j, "left_arm"), .04, .10, "puño en el piso"),
        ("right_arm", 3.91, 4.52, de(v, "body", (1.2, .9, 3.4)), .10, .06, "antebrazo en el cuello"),
        ("left_arm", 3.96, 4.50, de(v, "head", (4.4, 5.0, -2.0)), .10, .06, "la empuja de la nuca"),
        ("right_arm", 4.64, 4.72, de(v, "low_body", (4.2, 1.0, 0)), .06, .05, "la toma de la cintura"),
        ("left_arm", 4.64, 4.72, de(v, "low_body", (-4.2, 1.0, 0)), .06, .05, "la toma de la cintura"),
        ("right_arm", 4.81, 5.00, de(v, "body", (0, -2.5, -2.3)), .10, .05, "la sostiene en alto (espalda)"),
        ("left_arm", 4.81, 5.00, de(v, "low_body", (0, -1.0, -2.3)), .10, .05, "la sostiene en alto (cadera)"),
        ("left_arm", 12.30, 12.62, de(j, "head", (1.0, .8, 4.8)), .22, .30, "se limpia la boca"),
        ("left_arm", 13.22, 14.72, antepecho, .20, .35, "se apoya en la ventana"),
        ("right_leg", 7.10, 7.60, de(v, "body", (0, -2.5, 2.1)), .06, .06, "pisa el pecho"),
        ("left_leg", 7.10, 7.60, de(v, "low_body", (0, .5, 2.1)), .06, .06, "pisa la cadera"),
        ("right_arm", 9.77, 11.36, de(v, "right_leg", (-1.2, -9.5, 0)), .07, .05, "le agarra el tobillo"),
        ("left_arm", 9.77, 9.94, de(v, "right_leg", (1.2, -7.0, 0)), .07, .05, "le agarra la pierna"),
        ("left_arm", 10.08, 11.36, de(v, "left_leg", (1.2, -9.5, 0)), .10, .05, "le agarra el otro tobillo"),
    ])
    ag_(V, [
        ("right_arm", 3.96, 4.43, de(j, "right_arm", (0, -5.5, 2.6)), .12, .08, "se agarra del brazo que la ahorca"),
        ("left_arm", 3.96, 4.50, de(j, "right_arm", (0, -9.0, 2.6)), .12, .08, "se agarra del brazo que la ahorca"),
        ("right_arm", n_(3.575), n_(3.62), de(j, "head", (1.4, 2.6, 4.2)), .035, .06, "gancho en la mejilla (aire)"),
        ("right_leg", n_(3.79), n_(3.835), de(j, "body", (1.6, -8.0, 2.2)), .05, .05, "patada doble en la panza"),
        ("left_leg", n_(3.79), n_(3.835), de(j, "body", (-1.6, -8.0, 2.2)), .05, .05, "patada doble en la panza"),
        ("right_arm", n_(4.115), n_(4.17), nudillos, .04, .04, "choque de puños"),
        ("right_arm", n_(4.66), n_(5.56), de(j, "right_arm", (0, -6.0, 2.4)), .10, .06, "le agarra la muñeca"),
        ("left_arm", n_(4.70), n_(5.24), de(j, "right_arm", (0, -8.0, 2.4)), .10, .06, "le agarra la muñeca"),
        ("right_arm", 4.525, 4.56, de(j, "head", (0, 2.5, 4.4)), .03, .06, "codazo en la cara"),
        ("right_arm", 9.125, 9.17, de(j, "head", (-1.0, 2.8, 4.3)), .035, .06, "puño en la cara"),
    ])
    F.rehacer_lanza(J, grip)
    F.lanza_espalda(J, T["espalda"])
    F.lanza_piso(J, T["espalda"])
    _, Wv = V.mundo(T["h1"] + .02)
    T["_slam"] = A.cadera(Wv)
    T["_ritmo"] = R0
    return J, V, T


if __name__ == "__main__":
    import json
    J, V, T = construir()
    for k, v in sorted(((k, v) for k, v in T.items() if isinstance(v, (int, float))), key=lambda kv: kv[1]):
        print(f"{k:12s} {v:6.2f}")
    print(json.dumps({k: T[k] for k in ("_slam", "_javi_agarre15")}))
    import caida_libre_fisica as F
    if not F.INFORME:
        _construir()
    print("== agarres: px que le faltan a la mano para tocar (0 = toca)")
    for q in F.INFORME:
        print(f"  {q[0]:8s} {q[1]:10s} {q[2]:5.2f}-{q[3]:5.2f}  {q[6]:4.1f} (peor {q[4]:4.1f})  {q[5]}")
