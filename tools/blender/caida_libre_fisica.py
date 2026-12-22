"""
Capa física de Caída Libre: toma las poses clave escritas a mano (caida_libre_autor.py) y les da cuerpo.

  1. Ritmo      cámara lenta y golpes secos: estira o apura el tiempo por tramos (todo lo demás lo sigue).
  2. Separar    dos cuerpos no pueden ocupar el mismo lugar: empuja al que se indica, lo justo y suave.
  3. Pasos      los pies que pisan quedan CLAVADOS en el piso; cuando el cuerpo se va, dan un paso (levantan y apoyan).
                La cadera baja lo necesario para que la pierna llegue (péndulo invertido: sube y baja sola).
  4. Inercia    brazos, cabeza y piernas colgando siguen la pose con resorte: llegan después, se pasan y vuelven;
                al caer, el aire los arrastra. "suelto" 0 = firme, 1 = muñeco de trapo.
  5. Agarres    la mano (o el pie) va al punto exacto del otro cuerpo; el hombro se estira unos px si hace falta.
  6. Lanza      en la espalda mientras usa las dos manos.

Unidades: px del modelo (16 px = 1 u). Todo en ejes del juego. Se hornea a HZ cuadros por segundo.
"""
import math

import numpy as np

import cine_comun as C

U, HZ = 16.0, 72
CAJAS = {"right_leg": (-2, 2, -12, 0, -2, 2), "left_leg": (-2, 2, -12, 0, -2, 2), "body": (-4, 4, -12, 0, -2, 2),
         "head": (-4, 4, 0, 8, -4, 4), "right_arm": (-2, 2, -10, 2, -2, 2), "left_arm": (-2, 2, -10, 2, -2, 2)}
PUNTA = {"right_arm": np.array([0, -9.0, 0]), "left_arm": np.array([0, -9.0, 0]), "head": np.array([0, 8.0, 0]),
         "right_leg": np.array([0, -12.0, 0]), "left_leg": np.array([0, -12.0, 0])}
CADERA = {"right_leg": np.array([-1.9, 12.0, 0, 1]), "left_leg": np.array([1.9, 12.0, 0, 1])}
ESPALDA = np.array(C.mmul(C.mmul(C.mmul([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, -2.9], [0, 0, 0, 1]], C.rz(.6)), C.rx(-math.pi / 2)),
                          [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, -7], [0, 0, 0, 1]]))


def suave(u):
    u = np.clip(u, 0, 1)
    return u * u * (3 - 2 * u)


def gauss(x, sigma):
    """suaviza una señal por cuadro (sigma en segundos)"""
    s = sigma * HZ
    n = int(max(1, round(3 * s)))
    k = np.exp(-.5 * (np.arange(-n, n + 1) / s) ** 2)
    k /= k.sum()
    p = np.pad(x, [(n, n)] + [(0, 0)] * (x.ndim - 1), mode="edge")
    return np.apply_along_axis(lambda c: np.convolve(c, k, "valid"), 0, p)


def dilatar(x, dur):
    n = int(round(dur * HZ))
    return np.array([x[max(0, i - n):i + n + 1].max() for i in range(len(x))])


# ============================================================================= 1. ritmo
class Ritmo:
    """tramos [(t0, t1, velocidad)] en tiempo de guion; velocidad .5 = cámara lenta al doble"""

    def __init__(self, tramos, fin, sigma=.025):
        self.dt = .001
        t = np.arange(0, fin + 1, self.dt)
        v = np.ones_like(t)
        for a, b, k in tramos:
            v[(t >= a) & (t < b)] = k
        s = sigma / self.dt
        n = int(3 * s)
        g = np.exp(-.5 * (np.arange(-n, n + 1) / s) ** 2)
        g /= g.sum()
        inv = np.convolve(np.pad(1 / v, n, mode="edge"), g, "valid")
        self.t = t
        self.n = np.concatenate([[0], np.cumsum(inv[:-1] * self.dt)])

    def __call__(self, t):
        return float(np.interp(t, self.t, self.n))

    def guion(self, t):
        return float(np.interp(t, self.n, self.t))


# ============================================================================= rotaciones
def rot_entre(a, b):
    """rotación mínima que lleva la dirección a a la b (3x3)"""
    a, b = a / (np.linalg.norm(a) or 1), b / (np.linalg.norm(b) or 1)
    v, c = np.cross(a, b), float(np.dot(a, b))
    if c < -.9999:
        ax = np.cross(a, [1, 0, 0]) if abs(a[0]) < .9 else np.cross(a, [0, 0, 1])
        ax /= np.linalg.norm(ax)
        return 2 * np.outer(ax, ax) - np.eye(3)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K + K @ K / (1 + c)


def rot_parcial(R, w):
    """la fracción w de una rotación"""
    ang = math.acos(max(-1.0, min(1.0, (np.trace(R) - 1) / 2)))
    if ang < 1e-5 or w >= .9999:
        return R if w >= .9999 else np.eye(3) + (R - np.eye(3)) * w
    if w <= 0:
        return np.eye(3)
    ax = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]])
    s = np.linalg.norm(ax)
    if s < 1e-6:
        w1, vec = np.linalg.eigh((R + np.eye(3)) / 2)
        ax = vec[:, -1]
    else:
        ax = ax / s
    K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]])
    a = ang * w
    return np.eye(3) + math.sin(a) * K + (1 - math.cos(a)) * K @ K


def punto(W, i, hueso, p):
    M = W[hueso][i]
    return M[:3, :3] @ np.asarray(p, float) + M[:3, 3]


# ============================================================================= pista horneada
class Pista:
    """personaje horneado: esp[i] y W[hueso][i] (4x4 mundo, px)"""

    def __init__(self, actor, ritmo, dur):
        self.nombre, self.actor, self.ritmo, self.dur = actor.nombre, actor, ritmo, dur
        self.n = int(math.ceil(dur * HZ)) + 2
        self.t = np.arange(self.n) / HZ
        self.esp, self.piso = [], np.zeros(self.n)
        W = {b: np.zeros((self.n, 4, 4)) for b in C.ORDER}
        for i in range(self.n):
            tg = ritmo.guion(self.t[i])
            esp, w = actor.mundo(tg)
            self.esp.append(esp)
            self.piso[i] = actor.raiz(tg)[1][1] * U
            for b in C.ORDER:
                W[b][i] = w[b]
        self.W = W
        self.suelo = [(ritmo(a), ritmo(b) if b < 90 else b, m) for a, b, m in actor.suelo]
        self.pisando = np.zeros((self.n, 2))

    def mover(self, d):
        """traslada todo el cuerpo (n,3)"""
        for b in C.ORDER:
            self.W[b][:, :3, 3] += d

    def i(self, t):
        return int(max(0, min(self.n - 1, round(t * HZ))))

    def mundo(self, t):
        i = self.i(t)
        return self.esp[i], {b: self.W[b][i].tolist() for b in C.ORDER}

    def pose(self, t):
        import caida_libre_anim as A
        esp, W = self.mundo(t)
        return esp, A.local_de_mundo(W)

    def piso_real(self, t):
        return float(self.piso[self.i(t)])

    def cortes(self):
        """cuadros donde cambia de lugar (portales)"""
        return [i for i in range(1, self.n) if self.esp[i] != self.esp[i - 1]]


# ============================================================================= 2. separar
def _muestras(cajas, nx=3, ny=5, nz=3):
    out = {}
    for h in cajas:
        x0, x1, y0, y1, z0, z1 = CAJAS[h]
        g = np.array([[x, y, z, 1] for x in np.linspace(x0, x1, nx) for y in np.linspace(y0, y1, ny) for z in np.linspace(z0, z1, nz)], float)
        out[h] = g
    return out


def hundido(WA, WB, i, ha, hb, off=None):
    """profundidad (px) de las muestras de las cajas ha de A dentro de las cajas hb de B"""
    peor = 0.0
    for h in ha:
        P = (WA[h][i] @ _MU[h].T).T[:, :3]
        if off is not None:
            P = P + off
        for k in hb:
            M = WB[k][i]
            q = (P - M[:3, 3]) @ M[:3, :3]
            x0, x1, y0, y1, z0, z1 = CAJAS[k]
            d = np.minimum.reduce([q[:, 0] - x0, x1 - q[:, 0], q[:, 1] - y0, y1 - q[:, 1], q[:, 2] - z0, z1 - q[:, 2]])
            peor = max(peor, float(d.max()))
    return peor


_MU = _muestras(CAJAS)
TRONCO = ("body", "head")


def separar(J, V, reglas, tol=.35):
    """reglas [(t0, t1, quien 'j'|'v'|'jv', eje 'h'|'y', cajas_j, cajas_v)] en tiempo final"""
    n = J.n
    for t0, t1, quien, eje, hj, hv in reglas:
        falta = np.zeros(n)
        dirs = np.zeros((n, 3))
        i0, i1 = J.i(t0), J.i(t1)
        for i in range(i0, i1 + 1):
            if J.esp[i] != V.esp[i]:
                continue
            a, b = J.W["body"][i][:3, 3], V.W["body"][i][:3, 3]
            ca = J.W["low_body"][i][:3, 3]
            cb = V.W["low_body"][i][:3, 3]
            if eje in ("y+", "y-"):       # y+ = Javi arriba de ella, y- = ella arriba de Javi
                d = np.array([0, -1.0 if eje == "y+" else 1.0, 0])
            else:
                d = (b + cb) / 2 - (a + ca) / 2
                d[1] = 0
                d /= (np.linalg.norm(d) or 1)
            dirs[i] = d

            pares = []
            for WA, WB, ha, hb, sg in ((V.W, J.W, hv, hj, 1), (J.W, V.W, hj, hv, -1)):
                PA = np.concatenate([_MU[h] @ WA[h][i][:3].T for h in ha])
                for k_ in hb:
                    M = WB[k_][i]
                    x0, x1, y0, y1, z0, z1 = CAJAS[k_]
                    pares.append(((PA - M[:3, 3]) @ M[:3, :3], sg * d @ M[:3, :3], np.array([x0, y0, z0]), np.array([x1, y1, z1])))

            def mal(k):
                return max(float(np.minimum(q + e * k - lo_, hi_ - q - e * k).min(1).max()) for q, e, lo_, hi_ in pares)
            if mal(0) > tol:
                lo, hi = 0.0, 1.0
                while mal(hi) > tol and hi < 16:
                    lo, hi = hi, hi * 1.6
                for _ in range(5):
                    m = (lo + hi) / 2
                    lo, hi = (m, hi) if mal(m) > tol else (lo, m)
                falta[i] = hi
        # se adelanta y se suaviza: no pega saltos
        f = gauss(dilatar(falta, .04), .03)
        rampa = suave(np.minimum((J.t - t0 + .08) / .08, (t1 + .1 - J.t) / .1))
        f = f * rampa
        dirs[:i0], dirs[i1 + 1:] = dirs[i0], dirs[i1]
        ds = gauss(dirs, .04)
        for i in range(n):
            if J.esp[i] != V.esp[i]:
                f[i] = 0
        kj = {"j": 1.0, "v": 0.0, "jv": .5}[quien]
        J.mover(-ds * (f * kj)[:, None])
        V.mover(ds * (f * (1 - kj))[:, None])


# ============================================================================= 3. pasos
def pasos(P, corre=(), libres=()):
    """clava los pies y da pasos. corre/libres: tramos (t0, t1) en tiempo final"""
    n, dt = P.n, 1 / HZ
    huesos = ("right_leg", "left_leg")
    cad = np.zeros((n, 2, 3))
    pie = np.zeros((n, 2, 3))
    for j, h in enumerate(huesos):
        cad[:, j] = np.einsum("nij,j->ni", P.W["low_anchor"], CADERA[h])[:, :3]
        pie[:, j] = np.einsum("nij,j->ni", P.W[h], np.array([0, -12.0, 0, 1]))[:, :3]
    mano = (cad[:, 0] + cad[:, 1]) / 2
    v = np.gradient(mano, dt, axis=0)
    for c in P.cortes():
        v[max(0, c - 2):c + 2] = 0
    v[:, 1] = 0
    v = gauss(np.clip(v, -160, 160), .03)
    rap = np.linalg.norm(v, axis=1)
    en = lambda t, tr: any(a <= t <= b for a, b in tr)
    for t0, t1, modo in P.suelo:
        if modo != "pies":
            continue
        i0, i1 = P.i(max(0, t0)), P.i(min(P.dur + 1, t1))
        fija = [None, None]          # posición clavada (xz)
        paso = [None, None]          # (i_inicio, dur, desde, hasta)
        obj = np.zeros((n, 2, 3))
        apoyo = np.zeros((n, 2))
        alto = np.zeros((n, 2))

        def deseo(i, j):
            i = min(max(i, i0), i1)
            q = pie[i, j].copy()
            k = float(suave((rap[i] - 10) / 25))
            if k > 0:        # en movimiento: debajo de la cadera, adelantado según la velocidad
                u = v[i] / (rap[i] or 1)
                nb = cad[i, j] + u * min(6.5, rap[i] * .075)
                q = q * (1 - k) + nb * k
            return np.array([q[0], 0, q[2]])
        for i in range(i0, i1 + 1):
            t = P.t[i]
            cor = en(t, corre)
            for j in range(2):
                h = pie[i, j, 1] - P.piso[i]
                libre = (h > 2.6 and not cor and rap[i] < 60) or en(t, libres)
                if libre and paso[j] is None:
                    fija[j] = None
                    obj[i, j] = pie[i, j]
                    continue
                if fija[j] is None and paso[j] is None:
                    if i == i0:
                        fija[j] = np.array([pie[i, j, 0], 0, pie[i, j, 2]])
                    else:            # venía en el aire: apoya con un paso corto
                        paso[j] = (i, max(2, int(.08 * HZ)), np.array([pie[i, j, 0], 0, pie[i, j, 2]]), h)
                if paso[j] is not None:
                    a, m, desde, h0 = paso[j]
                    u = (i - a) / m
                    hasta = deseo(a + m, j)
                    e = suave(np.array(u))
                    q = desde * (1 - e) + hasta * e
                    d = np.linalg.norm(hasta - desde)
                    lift = min(5.5, 1.2 + .34 * d) * math.sin(math.pi * min(1, u)) + h0 * (1 - e)
                    obj[i, j] = (q[0], P.piso[i] + lift, q[2])
                    alto[i, j] = lift
                    if u >= 1:
                        fija[j], paso[j] = hasta, None
                        obj[i, j] = (hasta[0], P.piso[i], hasta[2])
                        apoyo[i, j] = 1
                    continue
                L = fija[j]
                D = deseo(i, j)
                err = np.linalg.norm(D - L)
                atras = np.linalg.norm(np.array([cad[i, j, 0] - L[0], 0, cad[i, j, 2] - L[2]]))
                umbral = 2.6 + min(6.0, .07 * rap[i])
                otro = 1 - j
                puede = paso[otro] is None or (rap[i] > 55 and i - paso[otro][0] > paso[otro][1] * .7)
                # de los dos, sale primero el que está más corrido
                if err > umbral and puede and fija[otro] is not None:
                    e2 = np.linalg.norm(deseo(i, otro) - fija[otro])
                    if e2 > err + .2 and paso[otro] is None:
                        puede = False
                if (err > umbral or atras > 9.5) and puede:
                    dur = .17 - .07 * float(suave((rap[i] - 10) / 60))
                    paso[j] = (i, max(3, int(dur * HZ)), L.copy(), 0.0)
                obj[i, j] = (L[0], P.piso[i], L[2])
                apoyo[i, j] = 1
        # la cadera baja lo justo para que las piernas lleguen
        dy = np.zeros(n)
        for i in range(i0, i1 + 1):
            for j in range(2):
                if apoyo[i, j] or alto[i, j] > 0:
                    d2 = (obj[i, j, 0] - cad[i, j, 0]) ** 2 + (obj[i, j, 2] - cad[i, j, 2]) ** 2
                    lim = math.sqrt(max(30.0, 144 - d2)) + obj[i, j, 1]
                    dy[i] = min(dy[i], lim + .15 - cad[i, j, 1]) if apoyo[i, j] else min(dy[i], (lim + .15 - cad[i, j, 1]) * .5)
        dy = np.clip(dy, -4.5, 0)
        dy[i0:i1 + 1] = gauss(dy[i0:i1 + 1], .03)
        for i in range(i0, i1 + 1):
            t = P.t[i]
            w = float(suave(min(1.0 if t0 <= 0 else (t - t0) / .07, 1.0 if t1 > P.dur else (t1 - t) / .07)))
            if w <= 0:
                continue
            for b in C.ORDER:
                P.W[b][i][1, 3] += dy[i] * w
            for j, h in enumerate(huesos):
                if not apoyo[i, j] and alto[i, j] <= 0:
                    continue          # pie en el aire a propósito (patada, rodillazo)
                M = P.W[h][i]
                cadera = cad[i, j] + (0, dy[i] * w, 0)
                pie0 = M[:3, :3] @ PUNTA[h] + M[:3, 3]
                meta = pie0 * (1 - w) + obj[i, j] * w
                eje = meta - cadera
                R = rot_entre(M[:3, :3] @ np.array([0, -1.0, 0]), eje) @ M[:3, :3]
                largo = min(12.0, np.linalg.norm(eje) + 12.0)
                M[:3, :3] = R
                M[:3, 3] = meta + R @ np.array([0, largo, 0])
                P.pisando[i, j] = apoyo[i, j]


# ============================================================================= 4. inercia
def inercia(P, sueltos, base=None):
    """sueltos [(t0, t1, huesos, cuanto)] en tiempo final"""
    base = base or {"right_arm": .16, "left_arm": .16, "head": .10, "right_leg": 0.0, "left_leg": 0.0}
    n, sub = P.n, 4
    tg = np.array([P.ritmo.guion(t) for t in P.t])
    lento = np.clip(np.gradient(tg) * HZ, .15, 2.0)       # en cámara lenta la física también va lenta
    cortes = set(P.cortes())
    for h, s0 in base.items():
        s = np.full(n, s0)
        for t0, t1, hs, k in sueltos:
            if h in hs:
                m = (P.t >= t0) & (P.t <= t1)
                s[m] = k
        s = gauss(s, .03)
        if s.max() < .02:
            continue
        L = np.linalg.norm(PUNTA[h])
        piv = P.W[h][:, :3, 3].copy()
        dir0 = np.einsum("nij,j->ni", P.W[h][:, :3, :3], PUNTA[h] / L)
        f = 9.0 + (1.5 - 9.0) * np.clip(s, 0, 1) ** .7
        w0 = 2 * math.pi * f
        z = .72 + (.32 - .72) * np.clip(s, 0, 1)
        aire = .4 + 2.2 * np.clip(s, 0, 1)
        nuevo = dir0.copy()
        PV, D0 = piv.tolist(), dir0.tolist()
        x = [PV[0][k] + D0[0][k] * L for k in range(3)]
        vel = [0.0, 0.0, 0.0]
        for i in range(1, n):
            if i in cortes:
                x, vel = [PV[i][k] + D0[i][k] * L for k in range(3)], [0.0, 0.0, 0.0]
                continue
            if s[i] < .01:       # hueso firme: el resorte lo sigue exacto
                x = [PV[i][k] + D0[i][k] * L for k in range(3)]
                vel = [(PV[i][k] - PV[i - 1][k] + (D0[i][k] - D0[i - 1][k]) * L) * HZ for k in range(3)]
                continue
            si, zi, wi, ai = float(s[i]), float(z[i]), float(w0[i]), float(aire[i])
            adel = 2 * zi / wi * (1 - min(1, si * 1.4))     # la firmeza mira un poco adelante: el golpe llega a tiempo
            ia = min(n - 1, i + int(round(adel * HZ)))
            if any(i < c <= ia for c in cortes):
                ia = i
            li = float(lento[i])
            dt = li / HZ / sub
            p0, p1, dd = PV[i - 1], PV[i], D0[ia]
            vp = [(p1[k] - p0[k]) * HZ / li for k in range(3)]
            g = (0.0, 90.0 * si, 0.0)
            for q in range(sub):
                u = (q + 1) / sub
                pv = [p0[k] + (p1[k] - p0[k]) * u for k in range(3)]
                for k in range(3):
                    a = wi * wi * (pv[k] + dd[k] * L - x[k]) - 2 * zi * wi * (vel[k] - vp[k]) - ai * vel[k] - g[k]
                    vel[k] += a * dt
                    x[k] += vel[k] * dt
                d = [x[k] - pv[k] for k in range(3)]
                rr = math.sqrt(d[0] ** 2 + d[1] ** 2 + d[2] ** 2) or 1.0
                d = [c / rr for c in d]
                x = [pv[k] + d[k] * L for k in range(3)]
                m = sum((vel[k] - vp[k]) * d[k] for k in range(3))
                vel = [vel[k] - d[k] * m for k in range(3)]
            nuevo[i] = d
        for i in range(n):
            if s[i] < .01:
                continue
            k = float(np.clip(s[i] / .06, 0, 1))
            R = rot_parcial(rot_entre(dir0[i], nuevo[i]), k)
            P.W[h][i][:3, :3] = R @ P.W[h][i][:3, :3]


# ============================================================================= 5. agarres
INFORME = []


def agarrar(P, reglas, estira=(-3.0, 4.2)):
    """reglas [(hueso, t0, t1, fn(i) -> punto px, entra, sale, nombre)] en tiempo final"""
    for h, t0, t1, fn, ent, sal, nombre in reglas:
        i0, i1 = P.i(t0 - ent), P.i(t1 + sal)
        L = np.linalg.norm(PUNTA[h])
        peor, suma, cnt = 0.0, 0.0, 0
        for i in range(i0, i1 + 1):
            t = P.t[i]
            w = float(suave(min((t - t0 + ent) / ent if ent else 1.0, (t1 + sal - t) / sal if sal else 1.0, 1.0)))
            if w <= 0:
                continue
            q = fn(i)
            if q is None:
                continue
            M = P.W[h][i]
            s = M[:3, 3].copy()
            d = q - s
            dist = np.linalg.norm(d) or 1
            R = rot_parcial(rot_entre(M[:3, :3] @ PUNTA[h], d), w)
            dn = R @ M[:3, :3] @ PUNTA[h] / L
            corr = max(estira[0], min(estira[1], dist - L)) * w
            M[:3, :3] = R @ M[:3, :3]
            M[:3, 3] = s + dn * corr
            if t0 <= t <= t1:
                e = abs(dist - L - max(estira[0], min(estira[1], dist - L)))
                peor, suma, cnt = max(peor, e), suma + e, cnt + 1
        INFORME.append((P.nombre, h, t0, t1, peor, nombre, suma / max(1, cnt)))


# ============================================================================= 6. lanza en la espalda
def lanza_espalda(P, tramos):
    for i in range(P.n):
        if any(a <= P.t[i] < b for a, b in tramos):
            P.W["right_arm_item"][i] = P.W["body"][i] @ ESPALDA


def rehacer_lanza(P, antes):
    """después de mover el brazo derecho, la lanza sigue pegada a la mano"""
    for i in range(P.n):
        P.W["right_arm_item"][i] = P.W["right_arm"][i] @ antes[i]


def agarre_lanza(P):
    return np.einsum("nij,njk->nik", np.linalg.inv(P.W["right_arm"]), P.W["right_arm_item"])


def lanza_piso(P, fuera):
    """con la lanza en la mano, ninguna de las dos puntas atraviesa el piso: se levanta lo justo"""
    corr = []
    for i in range(P.n):
        t = P.t[i]
        R = np.eye(3)
        if not any(a <= t < b for a, b in fuera) and any(a <= t <= b for a, b, _ in P.suelo):
            M = P.W["right_arm_item"][i]
            o, z = M[:3, 3], M[:3, :3] @ np.array([0, 0, 1.0])
            for sg, L in ((1, 27.5), (-1, 11.5)):
                d = z * sg
                falta = (P.piso[i] + .6 - o[1]) / L
                if d[1] < falta:
                    y = max(-.98, min(.98, falta))
                    h = np.array([d[0], 0, d[2]])
                    nh = np.linalg.norm(h)
                    h = h / nh if nh > .05 else np.array([M[0, 0], 0, M[2, 0]])
                    R = rot_entre(d, h * math.sqrt(1 - y * y) + np.array([0, y, 0]))
                    break
        corr.append(R)
    A = gauss(np.array(corr).reshape(P.n, 9), .02).reshape(P.n, 3, 3)
    for i in range(P.n):
        u, _, vt = np.linalg.svd(A[i])
        R = u @ np.diag([1, 1, np.linalg.det(u @ vt)]) @ vt
        P.W["right_arm_item"][i][:3, :3] = R @ P.W["right_arm_item"][i][:3, :3]
