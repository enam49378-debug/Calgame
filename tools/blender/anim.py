# Motor de animación por capas para las cinemáticas de CalFight (se usa dentro de Blender, ver javi_intro.py).
# Cada personaje se anima con:
#   1) poses clave (intención: la línea de acción de cada momento), interpoladas con Hermite como en el juego
#   2) capas que nunca paran: respiración, balanceo de peso, micro-movimientos de cabeza, temblor por esfuerzo
#   3) locomoción procedural (carrera: piernas, brazos, rebote, inclinación según la velocidad real)
#   4) resortes por articulación: arrastre y rebote (follow-through / overlap) — cabeza y brazos llegan después que el cuerpo
#   5) IK: manos y pies van a puntos reales (el puño del otro, su cabeza, el piso) y los pies no resbalan
# Todo se "hornea" a 60 Hz; luego se renderiza (vista previa) o se exporta al juego como claves densas.
import math
from mathutils import Vector, Matrix
from motor_escena import P, BASE, JOINTS, PX, rig_matrices, herm, sample_pose

FPS_SIM = 60


def ruido(t, seed):
    return (math.sin(t * 1.31 + seed) * .5 + math.sin(t * 2.17 + seed * 1.7) * .3 + math.sin(t * 3.73 + seed * .37) * .2)


def suave(u):
    u = max(0., min(1., u)); return u * u * (3 - 2 * u)


def ventana(t, t0, t1, fin=.08, fout=.08):
    if t < t0 or t > t1: return 0.
    return suave((t - t0) / max(1e-4, fin)) * suave((t1 - t) / max(1e-4, fout))


def th(perp, z, y=0.):
    """posición three.js a partir de (derecha de Javi, adelante) con el yaw de escena = 0 (derecha = -x)."""
    return Vector((-perp, y, z))


# grupos de resortes: (frecuencia Hz, amortiguación). Más bajo = más arrastre y rebote.
RESORTES = {
    'i': (11, .8), 'b': (13, .85), 't': (9, .7), 'h': (6.5, .5), 'al': (7, .55), 'ar': (7, .55), 'll': (14, .9), 'lr': (14, .9), 's': (8, .6),
}


def grupo(j):
    for g in ('al', 'ar', 'll', 'lr'):
        if j.startswith(g): return g
    return j[0] if j[0] in 'ibths' else None


class Actor:
    def __init__(self, nombre, victima=False, seed=0.):
        self.nombre = nombre; self.victima = victima; self.seed = seed
        self.keys = []; self.root = []; self.ik = []; self.plants = []; self.runs = []; self.tiembla = []; self.capas = []
        self.resp = 1.0          # intensidad de la respiración
        self.ruido = 1.0         # intensidad de los micro-movimientos
        self.sin_resorte = set() # articulaciones que no pasan por resortes

    # --- autoría ---
    def k(self, t, pose): self.keys.append((t, pose)); return self
    def r(self, t, perp, y, z, yaw): self.root.append((t, perp, y, z, yaw)); return self
    def mano(self, brazo, t0, t1, objetivo, fin=.06, fout=.1, estirar=1.22):
        """IK: el extremo del brazo ('armL'/'armR') va a objetivo(estado) (punto three) entre t0 y t1."""
        self.ik.append(dict(parte=brazo, t0=t0, t1=t1, f=objetivo, fin=fin, fout=fout, maxs=estirar)); return self
    def pie(self, pierna, t0, t1, fin=.05, fout=.05, punto=None):
        """IK: el pie queda clavado en el piso entre t0 y t1 (si punto=None, donde estaba al empezar)."""
        self.plants.append(dict(parte=pierna, t0=t0, t1=t1, fin=fin, fout=fout, p=punto)); return self
    def correr(self, t0, t1, zancada=1.7, amp=1.0, fin=.12, fout=.2):
        self.runs.append((t0, t1, zancada, amp, fin, fout)); return self
    def temblar(self, t0, t1, amp=1.0, hz=14): self.tiembla.append((t0, t1, amp, hz)); return self
    def capa(self, fn): self.capas.append(fn); return self   # fn(t, x, actor) suma lo que quiera a x

    # --- evaluación ---
    def raiz(self, t):
        v = herm(self.root, t, lambda k, j: k[1 + j], 4)
        pos = th(v[0], v[2], v[1]); yaw = v[3] + (math.pi if self.victima else 0.)
        return pos, yaw

    def objetivo(self, t, dt):
        x = sample_pose(self.keys, t)
        s = self.seed
        # respiración (pecho sube y baja, hombros acompañan) y balanceo del peso
        b = math.sin(t * 2 * math.pi * .42 + s)
        x['tscy'] += .014 * b * self.resp; x['tscx'] -= .006 * b * self.resp; x['by'] += .18 * b * self.resp
        x['alz'] -= .025 * b * self.resp; x['arz'] += .025 * b * self.resp; x['hx'] -= .02 * b * self.resp
        n = self.ruido
        x['iz'] += .018 * ruido(t * .7, s + 1) * n; x['ix'] += .012 * ruido(t * .8, s + 2) * n
        x['hy'] += .05 * ruido(t * .9, s + 3) * n; x['hx'] += .03 * ruido(t * 1.1, s + 4) * n; x['hz'] += .02 * ruido(t, s + 5) * n
        x['alx'] += .04 * ruido(t * 1.2, s + 6) * n; x['arx'] += .04 * ruido(t * 1.15, s + 7) * n
        # temblor por esfuerzo (forcejeo)
        for t0, t1, a, hz in self.tiembla:
            w = ventana(t, t0, t1, .1, .1) * a
            if w:
                q = math.sin(t * hz * 2 * math.pi + s) * w; q2 = math.sin(t * hz * 1.7 * 2 * math.pi + s * 2) * w
                x['tx'] += .025 * q; x['tz'] += .02 * q2; x['hx'] += .04 * q2; x['by'] += .25 * q; x['alx'] += .05 * q; x['arx'] -= .05 * q2
        for fn in self.capas: fn(t, x, self)
        return x

    def locomocion(self, t, x, vel, dt):
        for t0, t1, zan, amp, fin, fout in self.runs:
            w = ventana(t, t0, t1, fin, fout)
            if not w: continue
            sp = vel.length
            self._fase = getattr(self, '_fase', 0.) + sp * dt / zan * 2 * math.pi
            f = self._fase; sn, cs = math.sin(f), math.cos(f); A = min(1., sp / 6.) * amp * w
            lean = min(.17, sp * .026) * w                     # inclinación moderada (antes parecía que gateaba)
            x['ix'] += lean; x['hx'] -= lean * .8
            # piernas: muslo adelante/atrás compensando la inclinación (quedan verticales respecto al piso);
            # la pierna que avanza por el aire se acorta para no rozar el piso
            x['llx'] += -sn * .9 * A - lean; x['lrx'] += sn * .9 * A - lean
            x['lls'] -= .1 * max(0., -cs) * A; x['lrs'] -= .1 * max(0., cs) * A
            x['llpz'] += -sn * 1.2 * A; x['lrpz'] += sn * 1.2 * A
            # brazos opuestos a las piernas, un poco abiertos; el torso gira con la zancada y la cabeza lo compensa
            x['alx'] += sn * .85 * A; x['arx'] += -sn * .85 * A; x['alz'] -= .12 * A; x['arz'] += .12 * A
            x['ty'] += -sn * .16 * A; x['hy'] += sn * .13 * A
            # rebote: abajo al pasar las piernas (apoyo), arriba con las piernas abiertas (vuelo)
            x['by'] -= (1 - abs(sn)) * 1.4 * A
            x['iz'] += sn * .025 * A


def _ik_dir(Mp, pivot_local, objetivo):
    piv = Mp @ pivot_local
    d = objetivo - piv; dist = d.length
    dl = (Mp.to_3x3().inverted() @ d).normalized()
    c = math.asin(max(-1., min(1., dl.x))); a = math.atan2(-dl.z, -dl.y)
    return a, c, dist


def ik_brazo(x, pos, yaw, brazo, objetivo, w, maxs=1.22, slim=False):
    aw = 3 if slim else 4; ax = 4 + aw / 2
    M = rig_matrices(x, pos, yaw, slim)
    p = 'ar' if brazo == 'armR' else 'al'; sx = -ax if brazo == 'armR' else ax
    pl = Vector(((sx + x[p + 'px']) * PX, (10 + x[p + 'py']) * PX, x[p + 'pz'] * PX))
    a, c, dist = _ik_dir(M['torso'], pl, objetivo)
    sc = max(.9, min(maxs, dist / (10 * PX)))
    x[p + 'x'] += (a - x[p + 'x']) * w; x[p + 'z'] += (c - x[p + 'z']) * w; x[p + 'y'] *= (1 - w); x[p + 's'] += (sc - x[p + 's']) * w


def ik_pierna(x, pos, yaw, pierna, objetivo, w, slim=False):
    M = rig_matrices(x, pos, yaw, slim)
    p = 'lr' if pierna == 'legR' else 'll'; sx = -2 if pierna == 'legR' else 2
    pl = Vector(((sx + x[p + 'px']) * PX, (-4 + x[p + 'py']) * PX, x[p + 'pz'] * PX))
    a, c, dist = _ik_dir(M['inner'], pl, objetivo)
    sc = max(.92, min(1.08, dist / (12 * PX)))
    x[p + 'x'] += (a - x[p + 'x']) * w; x[p + 'z'] += (c - x[p + 'z']) * w; x[p + 's'] += (sc - x[p + 's']) * w


def punto(estado, parte, y_px, z_px=0., x_px=0.):
    """punto local (px) de una pieza del estado horneado -> mundo (three)."""
    return estado['M'][parte] @ Vector((x_px * PX, y_px * PX, z_px * PX))


def hornear(actores, dur, fps=FPS_SIM):
    """Devuelve {nombre: [estado por cuadro]} con estado = dict(t, x, pos, yaw, M, vel). Los actores se evalúan en orden
    (el que se usa como objetivo de un IK va antes)."""
    dt = 1. / fps; n = int(round(dur * fps)) + 1
    out = {a.nombre: [] for a in actores}
    resorte = {a.nombre: None for a in actores}
    plants = {}
    for i in range(n):
        t = i * dt
        for a in actores:
            pos, yaw = a.raiz(t)
            pos0, _ = a.raiz(max(0., t - dt)); vel = (pos - pos0) / dt if t > 0 else Vector()
            tgt = a.objetivo(t, dt); a.locomocion(t, tgt, vel, dt)
            # resortes
            st = resorte[a.nombre]
            if st is None: st = resorte[a.nombre] = ({j: tgt[j] for j in JOINTS}, {j: 0. for j in JOINTS})
            xs, vs = st; x = {}
            for j in JOINTS:
                g = grupo(j)
                if g is None or j in a.sin_resorte or j.endswith(('px', 'py', 'pz')) or j.startswith(('tsc', 'hsc')) or j in ('als', 'ars', 'lls', 'lrs', 'ssc'):
                    xs[j] = tgt[j]; vs[j] = 0.; x[j] = tgt[j]; continue
                f, z = RESORTES[g]; w0 = 2 * math.pi * f; h = dt / 4
                for _ in range(4):
                    vs[j] += (w0 * w0 * (tgt[j] - xs[j]) - 2 * z * w0 * vs[j]) * h; xs[j] += vs[j] * h
                x[j] = xs[j]
            # IK de pies (clavados al piso)
            for k_, pl in enumerate(a.plants):
                w = ventana(t, pl['t0'], pl['t1'], pl['fin'], pl['fout'])
                key = (a.nombre, k_)
                if w <= 0: plants.pop(key, None); continue
                if key not in plants:
                    if pl['p'] is not None: plants[key] = Vector(pl['p'])
                    else:
                        M = rig_matrices(x, pos, yaw); q = M[pl['parte']] @ Vector((0, -12 * PX, 0)); q.y = 0.; plants[key] = q
                ik_pierna(x, pos, yaw, pl['parte'], plants[key], w)
            # IK de manos
            for e in a.ik:
                w = ventana(t, e['t0'], e['t1'], e['fin'], e['fout'])
                if w > 0:
                    objetivo = e['f'](out, i, t)
                    for _ in range(2): ik_brazo(x, pos, yaw, e['parte'], objetivo, w, e['maxs'])
            prev = out[a.nombre][-1]['x'] if out[a.nombre] else x
            v = {j: (x[j] - prev[j]) / dt * .5 for j in ('arx', 'alx', 'lrx', 'llx', 'by')}
            out[a.nombre].append(dict(t=t, x=x, pos=pos, yaw=yaw, M=rig_matrices(x, pos, yaw), vel=v))
    return out


# ---------- cámara ----------
class Camara:
    """Planos con claves [t, x derecha de Javi, y, z adelante, giro°, inclinación°, roll°, fov] (las mismas del modo 'bb' del juego),
    interpoladas con Hermite dentro del plano (movimiento suave), corte seco entre planos, más cámara en mano y sacudidas."""
    def __init__(self): self.planos = []; self.golpes = []
    def plano(self, t0, claves, mano=.6): self.planos.append((t0, claves, mano)); return self
    def golpe(self, t, amp, decae=7.): self.golpes.append((t, amp, decae)); return self
    def en(self, t, sacudidas=True):
        i = max(k for k, p in enumerate(self.planos) if t >= p[0] - 1e-6)
        t0, K, mano = self.planos[i]
        v = list(herm(K, t, lambda k, j: k[1 + j], 7)) if len(K) > 1 else list(K[0][1:])
        s = i * 7.1
        v[3] += .45 * ruido(t * 1.3, s) * mano; v[4] += .35 * ruido(t * 1.1, s + 2) * mano; v[5] += .4 * ruido(t * .9, s + 4) * mano
        v[0] += .006 * ruido(t * 1.7, s + 6) * mano; v[1] += .006 * ruido(t * 1.5, s + 8) * mano
        if sacudidas:
            for tg, amp, dk in self.golpes:
                if t >= tg:
                    e = amp * math.exp(-(t - tg) * dk)
                    v[3] += e * 2.2 * math.sin((t - tg) * 61); v[4] += e * 1.8 * math.sin((t - tg) * 47 + 1); v[5] += e * 3 * math.sin((t - tg) * 53 + 2)
        return [t] + v, i
