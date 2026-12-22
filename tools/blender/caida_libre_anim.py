"""Animación de "Caída Libre" (v2) armada con las películas BBS del usuario (blender/bbs_biblioteca/*.json).

Cada personaje tiene una pista de tramos: un tramo es un pedazo de una película (clip, actor, desde s0, a qué
velocidad) colocado en el edificio o en el mapa. Las películas de dos actores (agarre de Rocket, placaje de
Sekza) se colocan con la misma transformación para los dos, así el contacto queda como el usuario lo animó.
Entre tramos se mezcla suave (raíz en el mundo + cada hueso en su espacio local, con cuaterniones).
Encima de un tramo se puede cambiar el recorrido de la cadera (caídas, vuelos), girar el cuerpo entero
(volteretas) o sumar giros a un hueso (cabeza mirando abajo).

Sin bpy: se usa desde crear_caida_libre.py y para revisar (python tools/blender/caida_libre_anim.py).
Unidades: las del juego (16 px). Espacios: 'mapa' (relativo al agarre, Javi mirando a +Z) y 'set' (edificio).
"""
import json
import math
import os

import caida_libre_guion as G
import cine_comun as C

AQUI = os.path.dirname(os.path.abspath(__file__))
BIB = os.path.abspath(os.path.join(AQUI, "..", "..", "blender", "bbs_biblioteca"))
FPS = C.FPS
U = 16.0
PI = math.pi


# ----------------------------------------------------------------------------- cuaterniones (w, x, y, z)
def q_of(M):
    m00, m01, m02 = M[0][0], M[0][1], M[0][2]
    m10, m11, m12 = M[1][0], M[1][1], M[1][2]
    m20, m21, m22 = M[2][0], M[2][1], M[2][2]
    tr = m00 + m11 + m22
    if tr > 0:
        s = math.sqrt(tr + 1.0) * 2
        q = (.25 * s, (m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s)
    elif m00 > m11 and m00 > m22:
        s = math.sqrt(1.0 + m00 - m11 - m22) * 2
        q = ((m21 - m12) / s, .25 * s, (m01 + m10) / s, (m02 + m20) / s)
    elif m11 > m22:
        s = math.sqrt(1.0 + m11 - m00 - m22) * 2
        q = ((m02 - m20) / s, (m01 + m10) / s, .25 * s, (m12 + m21) / s)
    else:
        s = math.sqrt(1.0 + m22 - m00 - m11) * 2
        q = ((m10 - m01) / s, (m02 + m20) / s, (m12 + m21) / s, .25 * s)
    n = math.sqrt(sum(c * c for c in q))
    return tuple(c / n for c in q)


def m_of(q, t=(0, 0, 0)):
    w, x, y, z = q
    return [[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), t[0]],
            [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), t[1]],
            [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y), t[2]],
            [0, 0, 0, 1]]


def q_mul(a, b):
    aw, ax, ay, az = a
    bw, bx, by, bz = b
    return (aw * bw - ax * bx - ay * by - az * bz, aw * bx + ax * bw + ay * bz - az * by,
            aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw)


def q_axis(ax, ang):
    n = math.sqrt(sum(c * c for c in ax)) or 1
    s = math.sin(ang / 2)
    return (math.cos(ang / 2), ax[0] / n * s, ax[1] / n * s, ax[2] / n * s)


def q_rot(q, v):
    M = m_of(q)
    return tuple(M[i][0] * v[0] + M[i][1] * v[1] + M[i][2] * v[2] for i in range(3))


def slerp(a, b, u):
    d = sum(a[i] * b[i] for i in range(4))
    if d < 0:
        b, d = tuple(-c for c in b), -d
    if d > .9995:
        r = tuple(a[i] + (b[i] - a[i]) * u for i in range(4))
    else:
        th = math.acos(d)
        s0, s1 = math.sin((1 - u) * th) / math.sin(th), math.sin(u * th) / math.sin(th)
        r = tuple(a[i] * s0 + b[i] * s1 for i in range(4))
    n = math.sqrt(sum(c * c for c in r))
    return tuple(c / n for c in r)


def sm(k):
    k = max(0.0, min(1.0, k))
    return k * k * (3 - 2 * k)


def lerp(a, b, k):
    return a + (b - a) * k


# ----------------------------------------------------------------------------- poses locales {hueso: (q, t px)}
def local_de_mundo(W):
    out = {}
    for b in C.ORDER:
        par = C.TREE[b][1]
        L = W[b] if par is None else C.mmul(C.inv_rigid(W[par]), W[b])
        out[b] = (q_of(L), (L[0][3], L[1][3], L[2][3]))
    return out


def mundo_de_local(P):
    W = {}
    for b in C.ORDER:
        q, t = P[b]
        L = m_of(q, t)
        par = C.TREE[b][1]
        W[b] = L if par is None else C.mmul(W[par], L)
    return W


def mezcla(P0, P1, u):
    return {b: (slerp(P0[b][0], P1[b][0], u), tuple(lerp(P0[b][1][i], P1[b][1][i], u) for i in range(3))) for b in C.ORDER}


def cadera(W):
    M = W["low_body"]
    return (M[0][3] / U, M[1][3] / U, M[2][3] / U)


def rumbo(W):
    """yaw del frente de la cadera (frente = +Z del modelo); None si está muy inclinada"""
    M = W["low_body"]
    fx, fy, fz = M[0][2], M[1][2], M[2][2]
    if abs(fy) > .8:
        return None
    return math.atan2(fx, fz)


def mover(P, q, p_px, piv=(0, 0, 0)):
    """aplica a toda la pose: rotación q alrededor de piv (px) y luego traslación p_px"""
    qa, ta = P["anchor"]
    rel = (ta[0] - piv[0], ta[1] - piv[1], ta[2] - piv[2])
    r = q_rot(q, rel)
    out = dict(P)
    out["anchor"] = (q_mul(q, qa), (r[0] + piv[0] + p_px[0], r[1] + piv[1] + p_px[1], r[2] + piv[2] + p_px[2]))
    return out


# ----------------------------------------------------------------------------- biblioteca
_CLIPS = {}


class Clip:
    def __init__(self, nombre):
        d = json.load(open(os.path.join(BIB, nombre + ".json"), encoding="utf-8"))
        self.nombre, self.largo = nombre, d["largo"]
        self.act = []
        for a in d["actores"]:
            self.act.append([local_de_mundo(C.world(p)) for _, p in a["poses"]])

    def pose(self, a, s):
        P = self.act[a]
        x = max(0.0, min(len(P) - 1.0, s * FPS))
        i = min(len(P) - 2, int(x))
        u = x - i
        return P[i] if u < 1e-4 else (P[i + 1] if u > 1 - 1e-4 else mezcla(P[i], P[i + 1], u))

    def cadera(self, a, s):
        return cadera(mundo_de_local(self.pose(a, s)))

    def rumbo(self, a, s):
        return rumbo(mundo_de_local(self.pose(a, s)))


def clip(n):
    if n not in _CLIPS:
        _CLIPS[n] = Clip(n)
    return _CLIPS[n]


# ----------------------------------------------------------------------------- colocación (una para todos los actores de una película)
class Lugar:
    def __init__(self, espacio, psi, x, y, z):
        self.espacio, self.psi, self.p = espacio, psi, (x, y, z)
        self.q = q_axis((0, 1, 0), psi)

    def aplicar(self, P):
        return mover(P, self.q, (self.p[0] * U, self.p[1] * U, self.p[2] * U))

    def punto(self, v):
        """punto de la película (unidades) -> espacio"""
        r = q_rot(self.q, v)
        return (r[0] + self.p[0], v[1] + self.p[1], r[2] + self.p[2])


def lugar(cl, actor, s, X, Z, suelo, espacio="set", yaw=None, dir=None):
    """la cadera del actor en el segundo s cae en (X, Z); su frente mira a yaw, o el recorrido s->s2 va hacia dir"""
    c = clip(cl)
    h = c.cadera(actor, s)
    if dir is not None:
        s2, ang = dir
        h2 = c.cadera(actor, s2)
        psi = ang - math.atan2(h2[0] - h[0], h2[2] - h[2])
    else:
        psi = (yaw if yaw is not None else 0.0) - (c.rumbo(actor, s) or 0.0)
    cs, sn = math.cos(psi), math.sin(psi)
    rx, rz = h[0] * cs + h[2] * sn, -h[0] * sn + h[2] * cs
    return Lugar(espacio, psi, X - rx, suelo, Z - rz)


# ----------------------------------------------------------------------------- tramos y pistas
class Tramo:
    def __init__(self, t0, cl, actor, s0, lug, rate=1.0, s1=None, b=.16, raiz=None, giro=None, extra=None, curva=None):
        self.t0, self.cl, self.actor, self.s0, self.lug, self.rate = t0, clip(cl), actor, s0, lug, rate
        self.s1 = s1 if s1 is not None else self.cl.largo
        self.b, self.raiz, self.giro, self.extra, self.curva = b, raiz, giro, extra or {}, curva

    def s_en(self, t):
        u = t - self.t0
        s = self.curva(u) if self.curva else self.s0 + u * self.rate
        return max(0.0, min(self.s1, s))

    def pose(self, t):
        P = self.lug.aplicar(self.cl.pose(self.actor, self.s_en(t)))
        if self.extra:
            P = dict(P)
            for b, fn in self.extra.items():
                r = fn(t)
                if r:
                    q, tt = P[b]
                    P[b] = (q_mul(q, q_axis(r[0], r[1])), tt)
        if self.raiz or self.giro:
            h = cadera(mundo_de_local(P))
            if self.giro:
                r = self.giro(t)
                if r:
                    P = mover(P, q_axis(r[0], r[1]), (0, 0, 0), (h[0] * U, h[1] * U, h[2] * U))
            if self.raiz:
                d = self.raiz(t, h)
                if d:
                    P = mover(P, (1, 0, 0, 0), tuple(0 if d[i] is None else (d[i] - h[i]) * U for i in range(3)))
        return P


class Pista:
    def __init__(self, nombre):
        self.nombre, self.tramos = nombre, []

    def add(self, *a, **k):
        tr = Tramo(*a, **k)
        self.tramos.append(tr)
        return tr

    def pose(self, t):
        T = self.tramos
        i = 0
        for j, tr in enumerate(T):
            if tr.t0 <= t:
                i = j
        tr = T[i]
        P = tr.pose(t)
        if i > 0 and t < tr.t0 + tr.b and T[i - 1].lug.espacio == tr.lug.espacio:
            P = mezcla(T[i - 1].pose(t), P, sm((t - tr.t0) / tr.b))
        return tr.lug.espacio, P

    def cadera(self, t):
        return cadera(mundo_de_local(self.pose(t)[1]))

    def rumbo(self, t):
        return rumbo(mundo_de_local(self.pose(t)[1]))


def arco(t0, p0, t1, p1, alto=0.0, ease=None):
    """recorrido de la cadera de p0 a p1 (x, z lineales; y con parábola de 'alto')"""
    def f(t, h):
        k = max(0.0, min(1.0, (t - t0) / (t1 - t0)))
        ke = ease(k) if ease else k
        return (lerp(p0[0], p1[0], ke), lerp(p0[1], p1[1], k) + alto * 4 * k * (1 - k), lerp(p0[2], p1[2], ke))
    return f


def caida_pisos(t0, x, z, pisos, tl, dy=.12):
    """cae atravesando pisos (cada tramo acelera), como vic_fall_y del v1"""
    n = len(pisos) - 1
    seg = (tl - t0) / n

    def f(t, h):
        i = int(max(0, min(n - 1, math.floor((t - t0) / seg))))
        u = max(0.0, min(1.0, (t - t0 - i * seg) / seg))
        return (x, lerp(pisos[i] * G.FH, pisos[i + 1] * G.FH, u ** 1.5) + dy, z)
    return f


# ============================================================================= el guion v2
def construir():
    F22, F19, F15, HZ = G.F22, G.F19, G.F15, G.HZ
    J, V = Pista("Javi"), Pista("Victima")
    T = {}

    # ---------------------------------------------------------------- A. mapa: Javi se agacha y se lanza en placaje; los dos entran al portal
    sek = lugar("sekza_agarre1", 1, 0.0, 0.0, 1.9, 0.0, "mapa", yaw=PI)     # la víctima, parada a 1.9 frente a Javi
    sek = Lugar("mapa", sek.psi, sek.p[0], 0.0, sek.p[2])
    T["pin"], T["cutIn"] = .3, 1.0
    J.add(0.0, "sekza_agarre1", 0, .15, sek, b=0)
    V.add(0.0, "sekza_agarre1", 1, .15, sek, b=0)
    T["contacto0"] = .85 + .0

    # ---------------------------------------------------------------- B. piso 22: salen volando del portal y caen enredados
    # en la película el portal del mapa quedó en z = 1.9 + .8 - (desplazamiento) -> se calcula el cruce
    film_port = 2.7 - sek.p[2]        # z de la película donde estaba el portal del mapa (a 2.7 de Javi)
    psi22 = -PI / 2                   # +Z de la película -> -X del edificio
    cs, sn = math.cos(psi22), math.sin(psi22)
    # el punto de la película film_port cae en (PORT22.x - .25, HZ)
    px = (G.PORT22["x"] - .25) - (0 * cs + film_port * sn)
    pz = HZ - (-0 * sn + film_port * cs)
    b22 = Lugar("set", psi22, px, F22, pz)
    J.add(T["cutIn"], "sekza_agarre1", 0, .15 + T["cutIn"], b22, b=0)
    V.add(T["cutIn"], "sekza_agarre1", 1, .15 + T["cutIn"], b22, b=0)
    T["choque22"] = T["cutIn"] + (1.25 - 1.15)

    # vuelta en el piso: ahora ella queda arriba (se defiende) -> mismos lugares, papeles cambiados
    t = 1.7
    T["vuelta"] = t
    J.add(t, "sekza_agarre1", 1, 1.95, b22, b=.22)
    V.add(t, "sekza_agarre1", 0, 1.95, b22, b=.22)
    # ella lo levanta y lo lanza contra el techo
    t_lanza = t + (2.55 - 1.95)
    T["lanza"] = t_lanza
    h0 = J.cadera(t_lanza)
    techo = F22 + G.FH - 1.0
    t_techo = t_lanza + .2
    T["techo"] = t_techo
    pland = (h0[0] - 1.6, F22 + .55, h0[2] + .25)
    t_suelo = t_techo + .42
    T["aterriza22"] = t_suelo

    def vuelo(tt, h):
        if tt <= t_techo:
            k = (tt - t_lanza) / (t_techo - t_lanza)
            return (lerp(h0[0], h0[0] - .7, k), lerp(h0[1], techo, 1 - (1 - k) ** 2), lerp(h0[2], h0[2] + .1, k))
        if tt <= t_techo + .07:
            return (h0[0] - .7, techo, h0[2] + .1)
        k = min(1.0, (tt - t_techo - .07) / (t_suelo - t_techo - .07))
        return (lerp(h0[0] - .7, pland[0], k), lerp(techo, pland[1], k * k), lerp(h0[2] + .1, pland[2], k))
    J.add(t_lanza, "sekza_agarre1", 1, 2.55, b22, rate=.9, s1=3.1, b=.06, raiz=vuelo,
          giro=lambda tt: ((0, 0, 1), -2 * PI * sm((tt - t_lanza - .04) / (t_suelo - t_lanza - .02))))
    # cae parado: aterrizaje de héroe con la lanza
    la = lugar("javi_aterrizaje", 0, 0.0, pland[0], pland[2], F22, yaw=PI / 2)
    J.add(t_suelo - .04, "javi_aterrizaje", 0, 0.0, la, b=.08)

    # ella se para (sigue la película de Sekza) y corre a placarlo
    V.add(t_lanza, "sekza_agarre1", 0, 2.55, b22, s1=3.38, b=.1)
    # Javi: guardia de combate mientras ella viene
    t_guard = t_suelo + .5
    gu = lugar("javi_idle_combate", 0, 0.3, pland[0], pland[2], F22, yaw=PI / 2)
    J.add(t_guard, "javi_idle_combate", 0, .3, gu, b=.2)

    # ---- el agarre por la espalda y la estrellada (película de Rocket). Se ancla donde cae ella: el agujero.
    SLAM = (-2.35, HZ)
    # el recorrido de ella del agarre (2.62) a la estrellada (4.2) va hacia -X... por eso dir es desde 4.2 hacia 2.62 = +X
    roc = lugar("rocket_cinematica", 0, 4.2, SLAM[0], SLAM[1], F22, dir=(2.62, PI / 2))
    pv_agarre = roc.punto(clip("rocket_cinematica").cadera(0, 2.62))
    pj_agarre = roc.punto(clip("rocket_cinematica").cadera(1, 2.62))
    # ella: placaje (Sekza sin agarre) que termina donde la agarran
    t_carga = t_suelo + .15
    T["carga"] = t_carga
    hv = V.cadera(t_carga)
    yaw_v = math.atan2(pland[0] - hv[0], pland[2] - hv[2])
    ca = lugar("sekza_sin_agarre", 0, .15, hv[0], hv[2], F22, yaw=yaw_v)
    V.add(t_carga, "sekza_sin_agarre", 0, .15, ca, s1=.98, rate=1.15, b=.15)
    t_cruce = t_carga + (.9 - .15) / 1.15
    # Javi la esquiva (paso al costado) y se le pone atrás
    es = lugar("javi_esquive_der", 0, 0.0, pland[0], pland[2], F22, yaw=PI / 2)
    J.add(t_cruce - .2, "javi_esquive_der", 0, 0.0, es, b=.08)
    T["esquive"] = t_cruce - .2
    t_agarre = t_cruce + .18
    T["agarre"] = t_agarre
    RATE_AG = 1.25
    J.add(t_agarre, "rocket_cinematica", 1, 2.62, roc, rate=RATE_AG, b=.22)
    V.add(t_agarre, "rocket_cinematica", 0, 2.62, roc, rate=RATE_AG, b=.22)
    T["ahogo"] = t_agarre + .25
    T["codazo"] = t_agarre + (3.4 - 2.62) / RATE_AG
    T["h1"] = t_agarre + (4.08 - 2.62) / RATE_AG          # GOLPE 1: contra el piso, que se rompe
    h1 = T["h1"]
    T["_slam"] = roc.punto(clip("rocket_cinematica").cadera(0, 4.29))

    # (piso 15) la película de Rocket (levantar, girar, lanzar) se ancla en la ventana: el lanzamiento (7.75 -> 8.1) va a -Z por el vano
    RATE_T = 1.2
    c = clip("rocket_cinematica")
    a0, a1 = c.cadera(0, 7.75), c.cadera(0, 8.1)
    psi = PI - math.atan2(a1[0] - a0[0], a1[2] - a0[2])
    cs, sn = math.cos(psi), math.sin(psi)
    w = c.cadera(0, 8.1)
    wx, wz = w[0] * cs + w[2] * sn, -w[0] * sn + w[2] * cs
    rt = Lugar("set", psi, G.PIV["x"] - wx, F15, -G.BZ - 1.5 - wz)
    pj2, pv2 = rt.punto(c.cadera(1, 5.83)), rt.punto(c.cadera(0, 5.83))
    T["_javi_agarre15"] = pj2
    T["_orbita0"] = .9   # empieza del lado +X y pasa por el lado de la ventana (-Z), lejos del cráter
    ux, uz = pv2[0] - pj2[0], pv2[2] - pj2[2]
    n = math.hypot(ux, uz)
    ux, uz = ux / n, uz / n
    yj = math.atan2(ux, uz)                       # Javi mira hacia ella
    # ---------------------------------------------------------------- C. cae del 22 al 19
    T["b21"], T["b20"], T["l19"] = h1 + .14, h1 + .28, h1 + .44
    vx, vz = roc.punto(clip("rocket_cinematica").cadera(0, 4.29))[0], roc.punto(clip("rocket_cinematica").cadera(0, 4.29))[2]
    fall1 = caida_pisos(h1 + .04, vx, vz, [22, 21, 20, 19], T["l19"], dy=.16)

    def rebote19(tt, h):
        if tt < T["l19"]:
            return fall1(tt, h)
        k = (tt - T["l19"]) / .3
        return (vx, F19 + .16 + (math.sin(min(1, k) * PI) * .35 if k < 1 else 0), vz)
    V.add(h1 + .04, "rocket_cinematica", 0, 4.08, roc, rate=.8, s1=4.3, b=.06, raiz=rebote19,
          giro=lambda tt: ((1, 0, 0), .5 * math.sin(max(0, tt - h1) * 9) * max(0, 1 - (tt - h1) / .5)))
    # Javi queda arriba al borde, mirando para abajo
    borde = J.cadera(h1 + .2)
    J.add(h1 + .2, "rocket_cinematica", 1, 4.08 + .2 * RATE_AG, roc, rate=.7, s1=4.7, b=.25,
          raiz=lambda tt, h: (lerp(borde[0], -1.22, sm((tt - h1 - .2) / .35)), None, borde[2]),
          extra={"head": lambda tt: ((1, 0, 0), .55 * sm((tt - h1 - .2) / .4))})
    # ella se levanta mareada en el 19
    t_lev = T["l19"] + .45
    hv = (vx, F19, vz)
    jx = J.cadera(t_lev)
    yv = math.atan2(jx[0] - vx, jx[2] - vz)
    lv = lugar("javi_levantarse", 0, 0.0, vx, vz, F19, yaw=yv)
    V.add(t_lev, "javi_levantarse", 0, 0.0, lv, b=.18)
    T["levanta19"] = t_lev
    mr = lugar("javi_mareado", 0, 0.0, vx, vz, F19, yaw=yv)
    V.add(t_lev + .5, "javi_mareado", 0, 0.0, mr, b=.15,
          extra={"head": lambda tt: ((1, 0, 0), -.7 * sm((tt - t_lev - .75) / .25))})
    # Javi salta al vacío: picado del dragón, cae con la lanza sobre ella (GOLPE 2)
    t_salto = t_lev + .45
    T["salto"] = t_salto
    T["h2"] = h2 = t_salto + .62
    js = J.cadera(t_salto)
    pic = lugar("javi_picado", 0, .06, js[0], js[2], F22, yaw=math.atan2(vx - js[0], vz - js[2]))

    def picado_s(u):     # 0.06 -> 0.3 (salto y giro) despacio en el aire, y la estocada al llegar
        if u < .5:
            return .06 + .24 * sm(u / .5)
        if u < .62:
            return .3 + .03 * (u - .5) / .12
        return .33 + (u - .62) * .9

    def picado_r(tt, h):
        if tt < t_salto + .1:
            return None
        k = min(1.0, (tt - t_salto - .1) / (h2 - t_salto - .1))
        y = lerp(F22 + 1.15, F19 + 1.0, k ** 2.2) + 1.1 * math.sin(min(1, k * 2.2) * PI) * (1 - k)
        if tt > h2:                       # atraviesan 19..16 juntos y caen en el 15
            k2 = min(1.0, (tt - h2) / (T_L15(h2) - h2))
            return (lerp(vx + .55, q15[0], sm(k2)), lerp(F19 + 1.0, F15 + .9, k2 ** 1.4), lerp(vz, q15[1], sm(k2)))
        return (lerp(js[0], vx + .55, sm(k)), y, lerp(js[2], vz, sm(k)))
    J.add(t_salto, "javi_picado", 0, .06, pic, curva=picado_s, b=.12, raiz=picado_r)

    # ---------------------------------------------------------------- C2. del 19 al 15
    T["b18"], T["b17"], T["b16"] = h2 + .12, h2 + .24, h2 + .36
    T["l15"] = T_L15(h2)
    fall2 = caida_pisos(h2 + .02, vx, vz, [19, 18, 17, 16, 15], T["l15"], dy=.16)

    def rebote15(tt, h):
        if tt < T["l15"]:
            return fall2(tt, h)
        k = (tt - T["l15"]) / .28
        return (vx, F15 + .16 + (math.sin(min(1, k) * PI) * .3 if k < 1 else 0), vz)
    V.add(h2 - .02, "rocket_cinematica", 0, 4.04, roc, rate=.6, s1=4.3, b=.05, raiz=rebote15,
          giro=lambda tt: ((0, 0, 1), .4 * sm((tt - h2) / .3)))

    # ---------------------------------------------------------------- D. piso 15: aterriza, ella pelea, la agarra, gira y la tira por la ventana
    t15 = T["l15"]
    q15 = (pj2[0] + ux * .45, pj2[2] + uz * .45)   # donde cae él (después ella lo empuja hasta pj2)
    ja = lugar("javi_aterrizaje", 0, 0.0, q15[0], q15[1], F15, yaw=yj)
    J.add(t15 - .05, "javi_aterrizaje", 0, 0.0, ja, b=.06)
    # ella se levanta y lo ataca: combo de golpes; él recibe el primero (lo empuja) y esquiva el segundo
    t_lev2 = t15 + .42
    yv2 = math.atan2(q15[0] - vx, q15[1] - vz)
    lv2 = lugar("javi_levantarse", 0, 0.0, vx, vz, F15, yaw=yv2)
    V.add(t_lev2, "javi_levantarse", 0, 0.0, lv2, rate=1.5, b=.15)
    T["levanta15"] = t_lev2
    # se levanta, camina hacia él (tambaleando) y le tira el combo; cada golpe la acerca hasta pv2 (donde la agarran)
    P1 = (q15[0] + ux * 1.05, q15[1] + uz * 1.05)
    t_cam1 = t_lev2 + .26
    t_c1 = t_cam1 + max(.35, math.hypot(P1[0] - vx, P1[1] - vz) / 3.8)
    yv3 = math.atan2(q15[0] - P1[0], q15[1] - P1[1])

    def avance(tt, h):
        if tt < t_c1 + .08:
            k = sm((tt - t_cam1) / (t_c1 + .08 - t_cam1))
            return (lerp(vx, P1[0], k), None, lerp(vz, P1[1], k))
        k = sm((tt - t_c1 - .08) / .7)
        return (lerp(P1[0], pv2[0], k), None, lerp(P1[1], pv2[2], k))
    cv = lugar("javi_caminar", 0, 0.0, vx, vz, F15, yaw=yv3)
    V.add(t_cam1, "javi_caminar", 0, 0.0, cv, curva=lambda u: (u * 1.3) % .78, b=.15, raiz=avance)
    for k, (nm, dt) in enumerate((("randi_combo1", 0.0), ("randi_combo2", .26), ("randi_combo4", .52))):
        lg = lugar(nm, 0, 0.0, vx, vz, F15, yaw=yv3)
        V.add(t_c1 + dt, nm, 0, 0.0, lg, b=.1 if k == 0 else .08, raiz=avance)
    T["golpe15"] = t_c1 + .14
    T["golpe15b"] = t_c1 + .62
    g1 = lugar("javi_golpeado", 0, 0.0, q15[0], q15[1], F15, yaw=yj)
    retro = arco(T["golpe15"], (q15[0], 0, q15[1]), T["golpe15"] + .3, (pj2[0], 0, pj2[2]), ease=lambda k: 1 - (1 - k) ** 3)
    J.add(T["golpe15"], "javi_golpeado", 0, 0.0, g1, b=.05, raiz=lambda tt, h: (retro(tt, h)[0], None, retro(tt, h)[2]))
    e2 = lugar("javi_esquive_der", 0, 0.0, pj2[0], pj2[2], F15, yaw=yj)
    J.add(T["golpe15"] + .36, "javi_esquive_der", 0, 0.0, e2, b=.08)
    # el tercero lo ataja y la agarra: la levanta, gira con ella y la lanza (película de Rocket)
    t_ag2 = t_c1 + .78
    T["agarra2"] = t_ag2
    J.add(t_ag2, "rocket_cinematica", 1, 5.83, rt, rate=RATE_T, b=.3)
    V.add(t_ag2, "rocket_cinematica", 0, 5.83, rt, rate=RATE_T, b=.3)
    T["gira"] = t_ag2 + (6.85 - 5.83) / RATE_T
    T["h3"] = h3 = t_ag2 + (7.75 - 5.83) / RATE_T          # GOLPE 3: la suelta hacia la ventana
    s_v = 7.75
    while s_v < 8.3 and rt.punto(c.cadera(0, s_v))[2] > -G.BZ:
        s_v += 1 / 96
    T["vidrio"] = t_ag2 + (s_v - 5.83) / RATE_T

    # ---------------------------------------------------------------- E. la caída por la fachada hasta el auto
    t_sale = T["vidrio"] + .1
    T["caida"] = t_sale + .1
    T["h4"] = h4 = t_sale + 2.3
    T["silencio"] = h4 - .4
    s_sale = min(8.3, 5.83 + (t_sale - t_ag2) * RATE_T)
    pw = rt.punto(c.cadera(0, s_sale))
    FALL = [[t_sale, pw[0], pw[1], pw[2]], [t_sale + .25, pw[0] - .1, F15 + .6, pw[2] - 1.1],
            [t_sale + .6, pw[0] - .2, F15 - 3.3, pw[2] - 2.2], [t_sale + 1.6, G.CAR["x"] + .5, 30, -13.6],
            [h4 - .35, G.CAR["x"] + .8, 8, -15.0], [h4, G.CAR["x"] + .9, G.CAR["roof"] - .28, G.CAR["z"]]]

    def caer(tt, h):
        if tt < t_sale:
            return None
        if tt >= h4:
            k = (tt - h4) / .25
            return (G.CAR["x"] + .9, G.CAR["roof"] - .28 + (math.sin(min(1, k) * PI) * .3 if k < 1 else 0), G.CAR["z"])
        return tuple(G.cr(FALL, tt))
    V.add(t_sale, "rocket_cinematica", 0, s_sale, rt, rate=1.0, s1=8.25, b=.06, raiz=caer)
    # en el aire: patalea (película de caída) y gira lento
    fl = lugar("javi_caida", 0, 0.0, pw[0], pw[2], 0.0, yaw=0.0)
    V.add(t_sale + .3, "javi_caida", 0, 0.0, fl, curva=lambda u: (u * .8) % .55, b=.25, raiz=caer,
          giro=lambda tt: ((1, 0, 0), -1.2 * (tt - t_sale) - .8))
    # justo antes del auto: de espaldas
    V.add(h4 - .3, "rocket_cinematica", 0, 4.04, Lugar("set", PI / 2, 0, 0, 0), rate=.5, s1=4.3, b=.22, raiz=caer)
    # sobre el auto: tirada, inmóvil
    V.add(h4 + .3, "rocket_cinematica", 0, 4.3, Lugar("set", PI / 2, 0, 0, 0), rate=.2, s1=4.6, b=.3, raiz=caer)

    # Javi después de tirarla: se queda, se da vuelta y camina a la ventana rota
    t_cam = h3 + .55
    T["camina"] = t_cam
    jh = J.cadera(t_cam)
    ventana = (G.PIV["x"] + .1, -G.BZ + .55)
    yv = math.atan2(ventana[0] - jh[0], ventana[1] - jh[2])
    dist = math.hypot(ventana[0] - jh[0], ventana[1] - jh[2])
    t_llega = t_cam + max(.5, dist / 2.4)
    cw = lugar("javi_caminar", 0, 0.0, jh[0], jh[2], F15, yaw=yv)
    J.add(t_cam, "javi_caminar", 0, 0.0, cw, curva=lambda u: (u * 1.1) % .78, b=.25,
          raiz=lambda tt, h: (lerp(jh[0], ventana[0], sm((tt - t_cam) / (t_llega - t_cam))), None,
                              lerp(jh[2], ventana[1], sm((tt - t_cam) / (t_llega - t_cam)))))
    # al borde: pose seria con la lanza, mirando abajo
    T["borde"] = t_llega
    en = lugar("javi_entrada", 0, 1.6, ventana[0], ventana[1], F15, yaw=PI)
    T["ojos"] = h4 + 3.1
    J.add(t_llega - .1, "javi_entrada", 0, 1.45, en, rate=.4, b=.35,
          extra={"head": lambda tt: ((1, 0, 0), .75 * sm((tt - t_llega) / .5))})

    # ---------------------------------------------------------------- F. portales y vuelta al mapa
    T["alarma"] = h4 + .15
    T["pv"] = h4 + 3.75
    T["pvOff"] = T["pv"] + .75
    T["alarmaOff"] = T["pv"] + .1
    T["pj"] = T["pv"] + .65
    t_vuelta = T["pj"] + .05
    # ella se hunde en el portal del auto
    V.add(T["pv"] + .05, "rocket_cinematica", 0, 4.6, Lugar("set", PI / 2, 0, 0, 0), rate=0, b=.1,
          raiz=lambda tt, h: (G.CAR["x"] + .9, G.CAR["roof"] - .28 - 2.4 * sm((tt - T["pv"] - .05) / .7) ** 2, G.CAR["z"]))
    # Javi se da vuelta y entra al portal que se abrió detrás
    vj = J.cadera(t_vuelta)
    pport = (G.PIV["x"], -4.5)
    cw2 = lugar("javi_caminar", 0, 0.0, vj[0], vj[2], F15, yaw=0.0)
    T["pjOff"] = T["pj"] + 1.3
    T["jHide0"] = T["pj"] + 1.28
    J.add(t_vuelta, "javi_caminar", 0, 0.0, cw2, curva=lambda u: (u * 1.1) % .78, b=.3,
          raiz=lambda tt, h: (vj[0], None, lerp(vj[2], pport[1] + .2, sm((tt - t_vuelta - .15) / 1.2))))
    T["vHide"] = T["pv"] + .73
    T["back"] = T_BACK = T["pj"] + 1.5
    T["jHide1"] = T_BACK + .22
    T["final"] = T_BACK + .06
    T["pin2"], T["pin2Off"] = T_BACK - .3, T_BACK + .55
    # en el mapa: ella sale despedida del portal y él sale caminando
    sal = lugar("rocket_cinematica", 0, 8.17, 0.0, 2.2, 0.0, "mapa", dir=(8.58, PI))
    V.add(T_BACK, "rocket_cinematica", 0, 8.17, sal, rate=.9, s1=8.58, b=0,
          raiz=lambda tt, h: (None, h[1] + .5 * max(0, 1 - (tt - T_BACK) / .3), None))
    sj = lugar("javi_entrada", 0, .6, 0.0, 3.0, 0.0, "mapa", yaw=PI)
    J.add(T_BACK, "javi_entrada", 0, .6, sj, rate=1.0, b=0)
    T["dur"] = T_BACK + 1.25
    # golpes con impact frame (además de los 4 de la secuencia)
    T["lineas"] = [[T["contacto0"] - .25, T["cutIn"] + .15], [T["lanza"], T["techo"]], [h1, T["l19"]], [T["salto"] + .1, T["l15"]],
                   [T["gira"], T["vidrio"] + .2], [T["caida"] + .6, T["h4"]]]
    T["impactos"] = [[T["contacto0"], "golpe", "v"], [T["choque22"], "choque", "v"], [T["techo"], "fuerte", "j"],
                     [T["aterriza22"], "choque", "j"], [T["codazo"], "golpe", "j"], [T["golpe15"], "fuerte", "j"], [T["golpe15b"], "golpe", "j"]]
    return J, V, T


def T_L15(h2):
    return h2 + .5


# ----------------------------------------------------------------------------- muestreo para Blender / el juego
def raiz_de(W, prev_yaw):
    h = cadera(W)
    y = rumbo(W)
    if y is None:
        y = prev_yaw if prev_yaw is not None else 0.0
    if prev_yaw is not None:
        y = prev_yaw + ((y - prev_yaw + PI) % (2 * PI) - PI)
    return (h[0], h[1] - .75, h[2]), y


FUENTE = "autor"


def muestrear(dur=None):
    """-> T, {nombre: [(espacio, raiz (u), yaw, W_modelo)]} por cuadro de 24 fps"""
    if FUENTE == "autor":      # v3: animación hecha a mano con poses clave propias (caida_libre_autor.py)
        import caida_libre_autor
        J, V, T = caida_libre_autor.construir()
    else:                      # v2 (vieja): clips de la biblioteca BBS colocados
        J, V, T = construir()
    dur = dur or T["dur"]
    tiempos = C.frame_times(dur)
    out = {}
    for pista in (J, V):
        crudo = []
        prev = None
        for t in tiempos:
            sp, P = pista.pose(t)
            W = mundo_de_local(P)
            r, y = raiz_de(W, prev if (crudo and crudo[-1][0] == sp) else None)
            prev = y
            crudo.append((sp, r, y, W))
        # el giro de la raíz se suaviza (los huesos compensan: la pose del mundo no cambia)
        ys = [c[2] for c in crudo]
        suav = []
        for i in range(len(crudo)):
            acc, n = 0.0, 0
            for j in range(i - 4, i + 5):
                if 0 <= j < len(crudo) and crudo[j][0] == crudo[i][0]:
                    acc += ys[j]
                    n += 1
            suav.append(acc / n)
        fr = []
        for (sp, r, _, W), y in zip(crudo, suav):
            Rt = C.mmul([[1, 0, 0, r[0] * U], [0, 1, 0, r[1] * U], [0, 0, 1, r[2] * U], [0, 0, 0, 1]], C.ry(y))
            Ri = C.inv_rigid(Rt)
            Wm = {b: C.mmul(Ri, W[b]) for b in C.ORDER}
            fr.append(("mapa" if sp == "mapa" else "set", r, y, Wm))
        out[pista.nombre] = fr
    return T, tiempos, out


def aplicar(G_):
    """reemplaza los tiempos del guion por los de esta animación y devuelve los cuadros"""
    T, tiempos, fr = muestrear()
    G_.DUR, G_.T_IN, G_.T_BACK = T["dur"], T["cutIn"], T["back"]
    G_.BEATS = [T["h1"], T["h2"], T["h3"], T["h4"]]
    G_.ROTURAS = {22: T["h1"], 21: T["b21"], 20: T["b20"], 19: T["h2"], 18: T["b18"], 17: T["b17"], 16: T["b16"],
                  26: T["azotea"] - .03, 25: T["b25"] - .03, 24: T["b24"] - .03, 23: T["b23"] - .03}
    G_.VIDRIO_T = T["vidrio"] - .02
    G_.EVENTOS = {k: v for k, v in T.items() if isinstance(v, (int, float)) and not k.startswith("_") and k != "dur"}
    G_.T = T

    def place(t):
        i = max(0, min(len(tiempos) - 2, int(t * FPS)))
        u = max(0.0, min(1.0, t * FPS - i))
        res = []
        for nm in ("Javi", "Victima"):
            a, b = fr[nm][i], fr[nm][i + 1]
            if a[0] != b[0]:
                u2 = 0.0
            else:
                u2 = u
            res.append((a[0], tuple(lerp(a[1][k], b[1][k], u2) for k in range(3)), lerp(a[2], b[2], u2)))
        return res[0][0], res[0][1], res[0][2], res[1][1], res[1][2]
    G_.place = place
    G_.espacio = lambda t: "mapa" if (t < T["cutIn"] or t >= T["back"]) else "set"
    return T, tiempos, fr


def a_biblioteca(ruta):
    """guarda el resultado como una película más (para ver_biblioteca.py)"""
    T, tiempos, fr = muestrear()
    acts = []
    for k, nm in enumerate(("Javi", "Victima")):
        prev, poses = {}, []
        for t, (sp, r, y, Wm) in zip(tiempos, fr[nm]):
            Rt = C.mmul([[1, 0, 0, r[0] * U], [0, 1, 0, r[1] * U], [0, 0, 1, r[2] * U], [0, 0, 0, 1]], C.ry(y))
            W = {b: C.mmul(Rt, Wm[b]) for b in C.ORDER}
            p = C.pose_from_world(W, prev)
            poses.append([round(t, 4), {b: {"rot": [round(x, 3) for x in v["rot"]], "pos": [round(x, 3) for x in v["pos"]]} for b, v in p.items()}])
        acts.append({"replay": k, "largo": tiempos[-1], "poses": poses})
    json.dump({"fuente": "caida libre v2", "fps": FPS, "largo": tiempos[-1], "actores": acts}, open(ruta, "w"), separators=(",", ":"))
    return T


if __name__ == "__main__":
    import sys
    T = a_biblioteca(os.path.join(BIB, "_v3.json"))
    for k, v in sorted(((k, v) for k, v in T.items() if isinstance(v, (int, float))), key=lambda kv: kv[1]):
        print(f"{k:12s} {v:6.2f}")
    print("javi agarre 15:", T["_javi_agarre15"])
