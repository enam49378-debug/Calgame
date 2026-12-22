"""Guion de "Caída Libre" (Javi, despierto 3) para Blender: medidas del escenario, recorrido de los dos
personajes, los 22 planos de cámara y los eventos. Es la versión en Python de lo que hacía
personajes/javi/Skills/Animation/Caída Libre/javiEdificio.coreografia.js antes de pasar a Blender:
sirve para armar la escena la primera vez. Después, la escena de Blender manda (ver LEEME.md).

Coordenadas: las del juego (Y arriba). "set" = relativas al origen del edificio (O en el código);
"mapa" = relativas al punto del agarre M, con el frente de Javi hacia +Z (Y0 = 0).
"""
import math

DUR, T_IN, T_BACK = 15.6, 0.95, 14.4
BEATS = [2.33, 4.45, 6.65, 9.35]
FH, NF, BX, BZ, HX, HZ, PATCH = 4.2, 26, 11.2, 8.0, -3.0, -3.2, 3.6
F22, F19, F15 = 22 * FH, 19 * FH, 15 * FH
BAYS = [-7.8, -4.4, -1.0, 2.4, 5.8, 9.2]
BAY_W, THROW_BAY = 3.4, 1
CAR = {"x": -4.0, "z": -15.5, "roof": 1.48}
HUECO_B = (3.4, -3.2)   # por donde entran: agujero en la azotea y los pisos 25, 24 y 23
CIELO_Y = 232.0         # altura de la rotura del cielo
PORT_M = 6.0            # altura del portal del mapa (acostado) por el que vuelven
PORT_V = 4.1      # altura del portal que se lleva a la víctima (acostado, arriba del auto)
PIV = {"x": -4.4, "z": HZ}
PORT22 = {"x": 2.9, "z": HZ}
LY = 0.1
PI = math.pi

# rotura de cada piso (segundos): el cuerpo los atraviesa
ROTURAS = {22: 2.33, 21: 2.48, 20: 2.63, 19: 4.45, 18: 4.57, 17: 4.69, 16: 4.81}
VIDRIO_T = 6.72

# eventos que el código del juego dispara (nombre -> segundos). En Blender son marcadores de la línea de tiempo.
EVENTOS = {
    "pin": 0.30, "cutIn": T_IN, "ahogo": 1.20, "carga": 2.05,
    "h1": BEATS[0], "b21": 2.48, "b20": 2.63, "l19": 2.78, "salto": 3.78,
    "h2": BEATS[1], "b18": 4.57, "b17": 4.69, "b16": 4.81, "l15": 4.95,
    "agarra2": 5.95, "gira": 6.10, "h3": BEATS[2], "vidrio": 6.74, "caida": 7.0, "silencio": 8.95,
    "h4": BEATS[3], "alarma": 9.5, "ojos": 12.1, "pv": 12.75, "alarmaOff": 12.9, "pj": 13.5,
    "back": T_BACK, "final": T_BACK + 0.06,
}


def sm(k):
    k = max(0.0, min(1.0, k))
    return k * k * (3 - 2 * k)


def lerp(a, b, k):
    return a + (b - a) * k


def clamp(v, a, b):
    return max(a, min(b, v))


def cr(keys, t):
    """Catmull-Rom no uniforme por claves [t, v0, v1, ...] (igual que cr() del .coreografia.js)"""
    n, m = len(keys), len(keys[0])
    if t <= keys[0][0]:
        return list(keys[0][1:])
    if t >= keys[-1][0]:
        return list(keys[-1][1:])
    i = 0
    while i < n - 2 and t > keys[i + 1][0]:
        i += 1
    k0, k1, k2, k3 = keys[max(0, i - 1)], keys[i], keys[i + 1], keys[min(n - 1, i + 2)]
    h = k2[0] - k1[0]
    u = (t - k1[0]) / h
    u2, u3 = u * u, u * u * u
    out = []
    for j in range(1, m):
        m1 = 0 if i == 0 else (k2[j] - k0[j]) / (k2[0] - k0[0]) * h
        m2 = 0 if i + 2 >= n else (k3[j] - k1[j]) / (k3[0] - k1[0]) * h
        out.append((2 * u3 - 3 * u2 + 1) * k1[j] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * k2[j] + (u3 - u2) * m2)
    return out


def fwd(yaw):
    return (math.sin(yaw), 0.0, math.cos(yaw))


def right_of(yaw):
    return (-math.cos(yaw), 0.0, math.sin(yaw))


def vadd(a, b, s=1.0):
    return (a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s)


def vsub(a, b):
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def vlerp(a, b, k):
    return tuple(lerp(a[i], b[i], k) for i in range(3))


# Javi termina al borde mismo del agujero (x -1.05; el agujero empieza en -1.2): desde el piso 19 se le ve asomarse
JK = [[T_IN, 2.5, F22, HZ], [1.36, .9, F22, HZ], [1.75, -.5, F22, HZ], [2.2, -.9, F22, HZ], [2.33, -1.05, F22, HZ], [3.78, -1.05, F22, HZ]]
JUMP = [[3.78, -1.05, F22, HZ], [3.95, -1.5, F22 + 1.0, HZ], [4.12, -2.4, F22 - .7, HZ], [4.45, -2.85, F19 + LY + .3, HZ]]
FALL = [[6.65, PIV["x"], F15 + LY + .8, PIV["z"] - 2.8, 3 * PI], [6.8, PIV["x"] - .1, F15 + 1.25, -8.9, 3 * PI],
        [7.0, PIV["x"] - .2, F15 - .2, -10.6, 2.95 * PI], [8.3, -3.6, 36, -13.6, 2.7 * PI], [9.0, -3.2, 14, -15.0, 2.56 * PI],
        [9.35, CAR["x"] + 1.0, CAR["roof"] - .3, CAR["z"], 2.5 * PI]]


def vic_fall_y(t, t0, floors, tland):
    n = len(floors) - 1
    seg = (tland - t0) / n
    i = int(clamp(math.floor((t - t0) / seg), 0, n - 1))
    u = clamp((t - t0 - i * seg) / seg, 0, 1)
    return lerp(floors[i] * FH, floors[i + 1] * FH, u ** 1.5)


def spin_a(t):
    k = clamp((t - 6.02) / (6.65 - 6.02), 0, 1)
    return PI / 2 + (3 * PI - PI / 2) * (k * k * (1.6 - .6 * k))


def espacio(t):
    return "mapa" if (t < T_IN or t >= T_BACK) else "set"


def place(t):
    """-> (espacio, pos_javi, yaw_javi, pos_victima, yaw_victima). Mismo recorrido que place() del .coreografia.js."""
    F0 = (0.0, 0.0, 1.0)
    if t < T_IN:
        k = sm((t - .45) / .5)
        jp = vadd((0, 0, 0), F0, 1.6 * k)
        vp = vadd(jp, F0, .62)
        vp = (vp[0], vp[1] + .55 * sm((t - .1) / .4), vp[2])
        return "mapa", jp, 0.0, vp, PI
    if t >= T_BACK:
        k = sm((t - 14.62) / .5)
        jp = vadd((0, 0, 0), F0, lerp(2.7, 1.3, k))
        vp = vadd((0, 0, 0), F0, 2.3)
        vp = (vp[0], vp[1] + .6, vp[2])
        return "mapa", jp, PI, vp, 0.0
    jy, vy = -PI / 2, PI / 2
    if t < 3.78:
        J = cr(JK, t)
    elif t < 4.45:
        J = cr(JUMP, t)
    elif t < 5.35:
        J = [-2.85, 0, HZ]
    elif t < 5.85:
        k = sm((t - 5.35) / .5)
        J = [lerp(-2.85, PIV["x"], k), F15 + math.sin(k * PI) * .25, HZ]
        jy = lerp(-PI / 2, -PI * 1.5, k)
    elif t < 6.65:
        J = [PIV["x"], F15, PIV["z"]]
        jy = -PI * 1.5 if t < 6.02 else spin_a(t) - 2 * PI
    elif t < 7.2:
        J = [PIV["x"], F15, PIV["z"]]
        jy = PI
    elif t < 13.6:
        k = clamp((t - 7.2) / 1.4, 0, 1)
        J = [PIV["x"], F15, lerp(PIV["z"], -7.7, k)]   # pegado al antepecho de la ventana rota
        jy = PI
    else:
        kt, kw = sm((t - 13.6) / .35), clamp((t - 13.95) / .44, 0, 1)
        J = [PIV["x"], F15, lerp(-7.7, -4.4, kw)]
        jy = lerp(PI, 2 * PI, kt)
    if t < 2.2:
        V = [J[0] - .62, F22 + .55 + .45 * sm((t - 1.76) / .44), J[2]]
    elif t < 2.33:
        k = (t - 2.2) / .13
        V = [lerp(J[0] - .62, -1.6, k * k), lerp(F22 + 1.0, F22 + LY, k * k), HZ]
    elif t < 2.78:
        V = [-1.6, vic_fall_y(t, 2.33, [22, 21, 20, 19], 2.78) + LY, HZ]
    elif t < 4.45:
        V = [-1.6, F19 + LY + (max(0, math.sin(clamp((t - 2.78) / .32, 0, 1) * PI) * .42) if t < 3.1 else 0), HZ]
    elif t < 4.95:
        V = [-1.6, vic_fall_y(t, 4.45, [19, 18, 17, 16, 15], 4.95) + LY, HZ]
    elif t < 6.02:
        V = [-1.6, F15 + LY + (math.sin(clamp((t - 4.95) / .25, 0, 1) * PI) * .28 if t < 5.2 else 0), HZ]
    elif t < 6.65:
        a = spin_a(t)
        k = sm((t - 6.02) / .18)
        fw = fwd(a)
        V = [PIV["x"] + fw[0] * 2.8, F15 + LY + .8 * k, PIV["z"] + fw[2] * 2.8]
        vy = a
    elif t < 9.35:
        c = cr(FALL, t)
        V = c[:3]
        vy = c[3]
    elif t < 12.7:
        V = [CAR["x"] + 1.0, CAR["roof"] - .3 + (math.sin((t - 9.35) / .25 * PI) * .3 if t < 9.6 else 0), CAR["z"]]
        vy = 2.5 * PI
    else:
        k = clamp((t - 12.7) / .8, 0, 1)
        V = [CAR["x"] + 1.0, CAR["roof"] - .3 - 2.2 * k * k, CAR["z"]]
        vy = 2.5 * PI
    if 4.45 <= t < 5.35:
        J[1] = V[1] - LY + .3
    return "set", tuple(J), jy, tuple(V), vy


# ----------------------------------------------------------------------------- cámara (v2): planos con motivo, movimiento suave
# Cada plano: (inicio, nombre, espacio, fn(k, t, S) -> (pos, mira, fov, roll)). k = 0..1 dentro del plano (sin suavizar:
# cada plano elige su curva). S = sujetos suavizados en el tiempo: A / V = pecho de Javi / víctima, J / VR = raíces,
# jy / vy = hacia dónde miran, M = punto medio. Se corta en la acción (golpes, choques); dentro del plano no hay
# amortiguación: la cámara va exactamente por su curva (sin tirones), con un leve pulso de cámara en mano.
def ease(k):
    k = clamp(k, 0, 1)
    return k * k * k * (k * (k * 6 - 15) + 10)


def out3(k):
    k = clamp(k, 0, 1)
    return 1 - (1 - k) ** 3


def rot_y(v, a):
    c, s = math.cos(a), math.sin(a)
    return (v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c)


def unit(v):
    n = math.sqrt(sum(c * c for c in v)) or 1
    return tuple(c / n for c in v)


def planos(T):
    S_ = []
    F0, R0 = (0.0, 0.0, 1.0), right_of(0.0)
    Pv = (PIV["x"], F15, -BZ)

    def add(t0, nombre, sp, fn, mano=.035):
        S_.append((t0, nombre, sp, fn, mano))

    def lado(S, d=1.0):
        """vector horizontal perpendicular a la línea Javi-víctima"""
        a = unit((S.V[0] - S.A[0], 0, S.V[2] - S.A[2]))
        return (-a[2] * d, 0, a[0] * d)

    def hacia(a, b):
        return unit((b[0] - a[0], 0, b[2] - a[2]))

    XC, ZC = HUECO_B
    AZ = NF * FH + .8                     # piso de la azotea
    tramo = lambda t, a, b: clamp((t - a) / (b - a), 0, 1)

    # ---- mapa: arranca, gancho para arriba (la cámara sube con ellos), martillazo y se tiran por el agujero
    add(0.0, "mapa_arranque", "mapa", lambda k, t, S: ((-3.5 + .7 * ease(k), .55 - .12 * k, S.A[2] + .5 + .55 * ease(k)),
                                                       vadd(vlerp(S.A, S.V, .3 + .25 * ease(k)), (0, .05, 0)), 60 - 8 * ease(k), .05))

    def sube(k, t, S):
        e = ease(k)
        return (-2.7 + .5 * e, max(.4, S.M[1] - .9 - .9 * e), S.M[2] + 1.2 - 1.9 * e), vadd(S.M, (0, .1, 0)), 64 - 4 * e, -.10 + .16 * e
    add(T["gancho"] - .02, "mapa_sube", "mapa", sube, .05)
    add(T["apice"] + .10, "mapa_apice", "mapa", lambda k, t, S: (vadd(S.V, (2.15 - .35 * ease(k), -1.15 + .15 * k, .95 - .75 * ease(k))), vlerp(S.V, S.A, .62), 58 - 10 * ease(k), .13 - .08 * k), .02)

    def martillo(k, t, S):
        return (-3.5, 1.3 - .2 * k, 4.2), vlerp(vadd(S.V, (0, .35, 0)), S.V, k), 50, -.08
    add(T["martillo"] - .03, "mapa_martillo", "mapa", martillo, .0)

    def al_hueco(k, t, S):           # se queda temblando y después se tira detrás de Javi, para adentro del agujero
        e = tramo(t, T["hueco"] + .12, T["cutIn"]) ** 2.2
        return vlerp((-3.1, .75, 4.9), (-.25, .9, 2.75), e), vlerp((0, 1.7 - .4 * k, 2.45), (0, -3.0, 2.40), e), 64 + 30 * e, -.05 + .5 * e
    add(T["hueco"] + .03, "mapa_hueco", "mapa", al_hueco, .03)

    # ---- el cielo se rompe: se la ve salir desde abajo y pasar al lado de la cámara; atrás sale Javi en picada
    add(T["cutIn"], "cielo_roto", "set", lambda k, t, S: ((XC - 2.9, CIELO_Y - 7.0 - 5.5 * ease(k), ZC + 3.4),
                                                         vlerp((XC, CIELO_Y - .5, ZC), vadd(S.V, (0, 1.0, 0)), .25 + .5 * ease(k)), 66 - 6 * k, .16 - .1 * k), .03)

    def panorama(k, t, S):           # la ciudad entera abajo, el sol atrás; la cámara da la vuelta y se acerca
        a, d = lerp(1.05, .55, ease(k)), lerp(8.4, 4.8, ease(k))
        return vadd(S.M, (math.sin(a) * d, 2.9 - 1.6 * ease(k), math.cos(a) * d)), vadd(S.M, (0, .25, 0)), 66 - 8 * k, -.12 + .1 * k
    add(T["jSale"] + .16, "panorama", "set", panorama, .05)

    def duelo(k, t, S):              # pelean girando: la cámara gira con ellos (un poco más lento) y la ciudad da vueltas atrás
        u = clamp((T["_ritmo"].guion(t) - 3.02) / 1.02, 0, 1)
        a = 2 * PI * u * u * (3 - 2 * u) * .88 + .40          # de costado casi todo el tiempo: se ven los dos perfiles
        return vadd(S.M, (math.sin(a) * 3.3, .30 - .45 * ease(k), math.cos(a) * 3.3)), S.M, 58 - 6 * ease(k), -.16 + .34 * k
    add(T["aire1"] - .17, "duelo", "set", duelo, .03)
    add(T["aire3"] - .03, "patada_doble", "set", lambda k, t, S: (vadd(S.V, (-1.9, -1.0 + .2 * k, 2.2)), vlerp(S.V, S.A, .55), 64 + 6 * k, .22), .04)

    def choque(k, t, S):             # los dos puños: quieto y cerca; cuando revienta, la cámara sale despedida hacia atrás
        e = out3(tramo(t, T["choqueP"] + .10, T["choqueP"] + .55))
        return vadd(S.M, (.1, .05 + .5 * e, 4.1 + 3.6 * e)), S.M, 48 + 10 * e, .10 - .2 * e
    add(T["choqueP"] - .24, "choque_punos", "set", choque, .02)
    # pisa el aire y se le viene encima: desde ella, mirando para arriba
    add(T["impulso"] - .14, "se_viene", "set", lambda k, t, S: (vadd(S.V, (-1.55 + .2 * k, .10, 1.15)), vlerp(S.A, S.V, .10 + .22 * ease(k)), 50 + 22 * ease(k), .2 - .2 * k), .03)
    add(T["palma"] - .05, "meteoro_lado", "set", lambda k, t, S: (vadd(S.M, (-1.35 + .5 * ease(k), -.35 + .5 * k, 2.7)), vadd(S.M, (-.15, 0, 0)), 58 + 6 * k, .42 - .12 * k), .06)
    add(T["palma"] + .40, "meteoro_arriba", "set", lambda k, t, S: (vadd(S.A, (1.3, 2.5 - .5 * ease(k), 1.0)), vadd(S.V, (-.5, -3.5, -.4)), 70 + 10 * ease(k), .25 + .25 * k), .05)

    def azotea(k, t, S):             # parado en la azotea mirando para arriba: el meteorito llega
        e = tramo(t, T["azotea"] - .34, T["azotea"])
        return (XC - 5.6, AZ + .55, ZC + 4.4), vlerp((XC + .3, S.V[1], ZC), (XC, max(S.V[1], AZ + .8), ZC), e), 34 + 24 * ease(e), -.10
    add(T["azotea"] - .36, "azotea", "set", azotea, .02)
    add(T["azotea"] + .07, "pisos_cenital", "set", lambda k, t, S: ((XC + .35, S.V[1] + 4.4, ZC + .5), S.V, 74, .3 + k * .9), .0)

    def rompe_techo(k, t, S):        # al ras del piso 22: revienta el techo, caen y vienen arrastrándose hacia la cámara
        e = out3(tramo(t, T["choque22"] - .05, T["arrastre"]))
        return (.9 - 1.9 * e, F22 + .38 + .12 * e, ZC + 2.0 - .1 * e), vlerp((XC - .2, F22 + 1.5, ZC), vadd(S.M, (-.2, .05, 0)), min(1, e * 1.5)), 74 - 16 * e, -.06
    add(T["choque22"] - .10, "rompe_techo", "set", rompe_techo, .02)

    # ---- piso 22: el forcejeo y la vuelta, en un solo plano que rodea
    def forcejeo(k, t, S):
        a = lerp(-.85, .12, ease(k))
        d = 2.9 + .75 * ease(clamp((k - .3) / .5, 0, 1))      # se aleja cuando ella lo levanta: entran los dos enteros
        return vadd(S.M, (math.sin(a) * d, .5 - .25 * k, math.cos(a) * d)), vadd(S.M, (0, .12, 0)), 54 + 2 * k, .06
    add(T["arrastre"] + .06, "forcejeo", "set", forcejeo)
    # la víctima lo lanza: desde el piso mirando arriba (contrapicado), sigue a Javi hasta el techo
    add(T["lanza"] - .08, "lanzado_contrapicado", "set", lambda k, t, S: ((S.VR[0] - .6, F22 + .45, S.VR[2] + 2.6),
                                                                          vlerp(S.V, S.A, .75), 70 + 6 * k, .1), .05)
    # cae y aterriza: de frente, bajo; se acerca mientras se levanta
    def heroe(k, t, S):
        f = hacia(S.J, S.V)
        return vadd(vadd(vadd(S.J, f, 1.7 - .3 * ease(k)), (f[2], 0, -f[0]), 1.9 - .3 * ease(k)), (0, .4 + .25 * k, 0)), vadd(S.A, (0, .1 + .1 * k, 0)), 58 - 10 * ease(k), -.05
    add(T["techo"] + .1, "aterrizaje_heroe", "set", heroe)
    # ella carga: sobre el hombro de Javi
    def hombro(k, t, S):
        f = hacia(S.A, S.V)
        return vadd(vadd(vadd(S.A, f, -1.35 + .5 * ease(k)), (f[2], 0, -f[0]), -2.7), (0, .1, 0)), vlerp(S.V, S.A, .45), 54 - 4 * k, .05
    add(T["carga"], "carga_hombro", "set", hombro)
    # esquive y agarre: lateral amplio que acompaña
    add(T["esquive"] - .04, "esquive_lateral", "set", lambda k, t, S: ((S.M[0] + .4 - .5 * ease(k), F22 + 1.35, HZ + 4.6), S.M, 54, 0))
    # ahorcado: de frente a ella, con Javi atrás; empuje lento
    def ahorcado(k, t, S):
        f = fwd(S.vy)
        return vadd(vadd(vadd(S.V, f, 2.5 - .5 * ease(k)), (f[2], 0, -f[0]), 1.9 - .4 * k), (0, .2, 0)), vadd(vlerp(S.V, S.A, .5), (0, .15, 0)), 44 - 6 * k, .03
    add(T["agarre"] + .16, "ahorcado_frente", "set", ahorcado)
    add(T["codazo"] - .06, "codazo", "set", lambda k, t, S: ((S.M[0] - .5, F22 + 1.15, S.M[2] + 2.9), vadd(S.M, (0, .05, 0)), 48, .1), .05)
    # la levanta sobre la cabeza y la estrella hacia la cámara: contrapicado, casi al ras del piso
    SL = (T["_slam"][0], F22, T["_slam"][2])

    def press(k, t, S):
        return (SL[0] - 1.25, F22 + 1.3 - .25 * ease(k), SL[2] + 1.3), vlerp(vadd(S.M, (0, .3, 0)), vadd(SL, (0, .6, 0)), ease(clamp((t - T["h1"] + .16) / .16, 0, 1)) * .55), 56 + 6 * k, .1
    add(T["h1"] - .62, "press_contrapicado", "set", press, .03)
    # cae con ella por el túnel de pisos
    add(T["h1"] + .07, "tunel", "set", lambda k, t, S: ((S.V[0] - .35, max(S.V[1] + 4.3, F19 + 4.0), S.V[2] + .45), S.V, 76, .3 + k * .8), .0)
    # ---- piso 19: cenital por el hueco: ella tres pisos abajo, él asomado al borde
    add(T["l19"] + .04, "desde_arriba", "set", lambda k, t, S: ((HX + .35, F22 + 3.35 - .5 * ease(k), HZ + 1.0 - .2 * k), vlerp((HX + .25, F19, HZ), S.V, ease(k)), 62 - 20 * ease(k), .10 - .1 * k), .02)
    # ella se levanta mareada y mira arriba (cámara arriba de ella, en el hueco)
    add(T["levanta19"] - .05, "ella_mira_arriba", "set", lambda k, t, S: ((S.VR[0] + 1.25, F19 + 2.9 - .3 * k, S.VR[2] + 2.1), vadd(S.V, (0, .15, 0)), 46, -.06), .02)
    # Javi en el borde: contrapicado desde el aire del hueco; salta y pasa por encima de la cámara
    add(T["salto"] - .25, "javi_salta", "set", lambda k, t, S: ((HX - .6, F22 - .3, HZ + 1.3), vadd(S.A, (0, .1, 0)), 58 + 14 * ease(k), .06), .02)
    # adentro del hueco, entre los pisos: pasa como un rayo y la cámara lo barre hasta ella
    def barrido(k, t, S):
        return (HX - 1.35, min(S.A[1] + 2.4, F22 + 3.35), HZ + 1.35), vlerp(S.A, S.V, .14 + .14 * ease(k)), 74, -.16 + .3 * k
    add(T["salto"] + .3, "barrido_hueco", "set", barrido, .02)
    # atraviesan los pisos: la cámara cae arriba de los dos, girando
    add(T["h2"] + .04, "atraviesan", "set", lambda k, t, S: (vadd(S.M, (1.15, 2.2, .45)), S.M, 82, .2 + .9 * k), .0)
    # ---- piso 15
    def polvo(k, t, S):
        # de lejos y del lado de adentro: se ve la onda que barre los escombros
        return (2.7 - .7 * ease(k), F15 + 1.75 - .35 * ease(k), -.9), vlerp((HX, max(F15 + 1.2, S.M[1]), HZ), vadd(S.M, (0, .1, 0)), ease(k)), 56 - 12 * ease(k), -.05
    add(T["l15"] - .04, "polvo_aterrizaje", "set", polvo)
    # todo el piso 15 se filma del lado -x (afuera de la pila de escombros): Javi a la izquierda, ella a la derecha
    add(T["levanta15"], "ella_se_levanta", "set", lambda k, t, S: ((S.M[0] - 2.7, F15 + 1.0, S.M[2] - 1.1), vadd(vlerp(S.V, S.A, .4), (0, .05, 0)), 52 - 4 * k, .04))
    # él la provoca: por arriba del hombro de ella, se va cerrando
    add(T["levanta15"] + .19, "javi_provoca", "set", lambda k, t, S: (vadd(S.A, (-1.0 + .15 * ease(k), .2, 1.75)), vadd(S.A, (.05, .12, 0)), 58 - 12 * ease(k), .03), .02)

    def cara(k, t, S):   # carrera y puñetazo en el mismo plano, tres cuartos desde la ventana
        return (S.M[0] - 2.85, F15 + 1.5 - .3 * ease(k), S.M[2] - .75 + .55 * ease(k)), vadd(vlerp(S.A, S.V, .4), (0, .12, 0)), 52 - 6 * ease(k), -.08
    add(T["golpe15"] - .40, "golpe_cara", "set", cara, .06)
    # la patada y el agarre: abajo, del mismo lado
    add(T["golpe15"] + .4, "patada_ataja", "set", lambda k, t, S: ((S.M[0] - 2.75, F15 + 1.75 - .2 * k, S.M[2] + 1.0), vadd(S.M, (0, -.05, 0)), 56, .07))
    PJ = T["_javi_agarre15"]

    def orbita(k, t, S):
        a = -.75 - 1.15 * ease(k)       # sigue del mismo lado (-x) y termina mirando a la ventana
        return (PJ[0] + math.sin(a) * 3.3, F15 + 2.1 - .5 * k, PJ[2] + math.cos(a) * 3.3), vadd(vlerp(S.M, vadd(PJ, (0, 1.3, 0)), .5), (0, 0, 0)), 62, .08
    add(T["agarra2"] + .1, "giro_orbita", "set", orbita, .02)
    # ---- la ventana y la caída
    # la suelta: desde atrás de él se la ve irse derecho a la ventana; el corte para afuera cae justo cuando revienta
    add(T["h3"] - .16, "la_suelta", "set", lambda k, t, S: ((PJ[0] + 1.75 - .3 * k, F15 + 1.55, PJ[2] + 2.0 - .7 * ease(k)), vlerp(S.A, S.V, .45 + .35 * ease(k)), 60 - 8 * k, .07), .04)
    add(T["vidrio"] - .10, "ventana_afuera", "set", lambda k, t, S: ((PIV["x"] + 1.3, F15 + 1.3, -12.5 + .6 * k), vlerp(S.V, Pv, .3), 56, -.06), .02)
    add(T["vidrio"] + .28, "caida_sigue", "set", lambda k, t, S: (vadd(S.V, (2.4, .7 - k * .4, -4.6)), S.V, 50, .1 + k * .12), .03)
    add(T["h4"] - .72, "calle_pov", "set", lambda k, t, S: ((CAR["x"] + 4.2, .5, CAR["z"] - 4.4), S.V, 26 + 34 * k ** 2, -.05), .01)
    add(T["h4"] + .01, "auto_impacto", "set", lambda k, t, S: ((CAR["x"] + 6.5, 3.7, CAR["z"] - 4.6), (CAR["x"] - .3, 1.0, CAR["z"]), 28 + 8 * out3(k * 3), .04), .0)
    add(T["h4"] + .6, "auto_cerca", "set", lambda k, t, S: ((CAR["x"] + 1.3 - k * .4, 4.0 - k * .3, CAR["z"] - 2.0 + k * .2), vadd(S.V, (0, -.05, 0)), 46 - k * 6, -.12))
    # tele desde el edificio de enfrente (a la altura de Javi): él quieto en la ventana rota, mirando abajo
    add(T["h4"] + 1.20, "tele_enfrente", "set", lambda k, t, S: ((S.J[0] + 2.5, F15 - 4.0, -36), vadd(S.A, (0, .3, 0)), 9 - k * 2, 0), .004)

    def vertigo(k, t, S):   # justo afuera de la ventana, arriba del hombro de Javi, mirando el auto (dolly zoom)
        base = vadd(S.J, (.3, 2.3, -1.6))
        car = (CAR["x"] - .3, .8, CAR["z"])
        d = vsub(car, base)
        L = math.sqrt(sum(c * c for c in d)) or 1
        return vadd(base, d, ease(k) * 2.2 / L), car, 24 + 30 * ease(k), 0
    add(T["h4"] + 1.80, "vertigo_ventana", "set", vertigo, .0)

    def ojos(k, t, S):
        h = vadd(S.A, (0, .5, 0))
        return vadd(h, (.25, -.3, -2.4 + k * .35)), h, 30, .04
    add(T["ojos"] - .1, "ojos", "set", ojos, .01)
    add(T["pv"] + .05, "portal_victima", "set", lambda k, t, S: ((CAR["x"] + 3.9, 1.0, CAR["z"] - 4.4), (CAR["x"], 2.5, CAR["z"]), 56 - k * 4, .05))
    add(T["pj"] - .05, "portal_javi", "set", lambda k, t, S: ((PIV["x"] + 3.7 - k * .5, F15 + 1.35, -7.25), vadd(S.A, (-.1, .12, .55 + .5 * k)), 58, .03 - .05 * k))

    # ---- vuelta al mapa: el portal se abre en el cielo, ella cae como una bolsa; después baja él, tranquilo
    def cae_mapa(k, t, S):
        e = ease(tramo(t, T["back"], T["cae2"] + .05))
        return (-3.4, .55 + .15 * k, -1.9), vlerp((0, PORT_M - 1.2, 1.6), (0, .5, 1.35), e), 64 - 10 * k, .06
    add(T["back"], "vuelta_mapa", "mapa", cae_mapa, .03)

    def remate(k, t, S):
        e = ease(tramo(t, T["pisa2"] - .24, T["final"]))
        z = tramo(t, T["final"] - .03, T["final"] + .42)
        z = 1 - (1 - z) ** 3                                  # con el golpe final la cámara sale para atrás: la explosión se ve entera
        b = ease(tramo(t, T["pisa2"] - .22, T["pisa2"]))
        return (-1.75 - .35 * e - 3.1 * z, .42 + .55 * e + .95 * z, -.95 - .3 * e - 4.4 * z), vlerp((0, 3.0, 2.5), (.05, .85 + .35 * e + .35 * z, 2.1), b), 60 - 12 * e + 8 * z, -.05 + .07 * e
    add(T["pisa2"] - .24, "remate", "mapa", remate, .02)
    return S_


SHOTS = []


def mano(t, a):
    """cámara en mano: ruido lento y suave (suma de senos)"""
    return (a * (math.sin(t * 1.7) * .6 + math.sin(t * 3.1 + 1.3) * .4), a * .7 * (math.sin(t * 2.3 + .5) * .6 + math.sin(t * 4.1) * .4),
            a * (math.sin(t * 1.3 + 2.1) * .6 + math.sin(t * 2.9 + .7) * .4))


def bake_camera(sujetos, dt=1 / 120):
    """sujetos(t) -> objeto con A, V, J, VR, jy, vy, M (ya suavizados). Devuelve [(t, plano, pos, mira, fov, roll)] cada dt."""
    out = []
    n = int(round((DUR + .05) / dt))
    for i in range(n + 1):
        t = min(DUR, i * dt)
        si = 0
        for j, s in enumerate(SHOTS):
            if t >= s[0]:
                si = j
        t0 = SHOTS[si][0]
        t1 = SHOTS[si + 1][0] if si + 1 < len(SHOTS) else DUR + .3
        k = clamp((t - t0) / (t1 - t0), 0, 1)
        S = sujetos(t)
        p, l, f, r = SHOTS[si][3](k, t, S)
        a = SHOTS[si][4] if len(SHOTS[si]) > 4 else .03
        if a:
            p = vadd(p, mano(t, a))
            l = vadd(l, mano(t + 7.3, a * .6))
        out.append((t, si, p, l, f, r))
    return out
