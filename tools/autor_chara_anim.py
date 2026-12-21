"""Animaciones de CHARA (Rocket despierto): idle, caminar, correr (con sus lados y atrás), dash, salto, caída, aterrizaje y el combo M1.

Parte de las animaciones de Rocket (las del usuario, hechas en BBS) y les agrega el estilo de Chara, sin cambiar sus duraciones
(así los tiempos del juego —el golpe del M1, el dash— no se mueven):
  - Postura: encorvada hacia adelante, cabeza gacha y la mano derecha con el cuchillo recogida (no se columpia).
  - Zancada: el torso se tuerce con cada paso y el brazo libre balancea más.
  - Dash: estocada, con el cuchillo adelante y el cuerpo lanzado.
  - M1: el cuchillo se acentúa (brazo derecho más amplio), pausa de impacto (un instante congelado en el golpe) y más inclinación.
  - Vida: acento, retraso y aplastar/estirar (tools/emote_vida.py).
En el juego, `javiBBSelection` (js/game.js) cambia a `chara_<clip>` cuando el peleador es Chara (f.awak > 0) y el clip existe.

Uso:  python tools/autor_chara_anim.py
"""
import json
import os
import sys

import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
sys.path.insert(0, AQUI)
import emote_vida  # noqa: E402

ANIM = os.path.join(RAIZ, 'personajes', 'rocket', 'Animation')
BASICOS = os.path.join(RAIZ, 'personajes', 'rocket', 'Ataques basicos', 'Animation')
HAB = os.path.join(RAIZ, 'personajes', 'rocket', 'Skills', 'Animation')

# nombre nuevo -> (carpeta, clip de origen, familia)
# OJO: idle/caminar/correr_despierto de Rocket eran los de la ARAÑA (piernas fijas y cuerpo alzado para las patas): Chara parte de los normales, con piernas de verdad.
LISTA = {
    'chara_idle_despierto': (ANIM, 'idle', 'idle'),
    'chara_caminar_despierto': (ANIM, 'caminar', 'caminar'),
    'chara_correr_despierto': (ANIM, 'correr', 'correr'),
    'chara_caminar_atras': (ANIM, 'caminar_atras', 'caminar'),
    'chara_caminar_izq': (ANIM, 'caminar_izq', 'caminar'),
    'chara_caminar_der': (ANIM, 'caminar_der', 'caminar'),
    'chara_correr_atras': (ANIM, 'correr_atras', 'correr'),
    'chara_correr_izq': (ANIM, 'correr_izq', 'correr'),
    'chara_correr_der': (ANIM, 'correr_der', 'correr'),
    'chara_esquive': (ANIM, 'esquive', 'dash'),
    'chara_salto': (ANIM, 'salto', 'aire'),
    'chara_caida': (ANIM, 'caida', 'aire'),
    'chara_aterrizaje': (ANIM, 'aterrizaje', 'aterrizar'),
    'chara_aterrizaje_duro': (ANIM, 'aterrizaje_duro', 'aterrizar'),
    # habilidades despierto (antes eran las de la araña: patas, red, enjambre)
    'chara_despertar_patas': (os.path.join(HAB, 'Patas Lanza'), 'despertar_patas', 'skill'),
    'chara_despertar_red': (os.path.join(HAB, 'Red Gigante'), 'despertar_red', 'skill'),
    'chara_despertar_enjambre': (os.path.join(HAB, 'Enjambre'), 'despertar_enjambre', 'skill'),
    'chara_combo_1': (BASICOS, 'combo_1', 'm1:.11'),
    'chara_combo_2': (BASICOS, 'combo_2', 'm1:.115'),
    'chara_combo_3': (BASICOS, 'combo_3', 'm1:.13'),
    'chara_combo_4': (BASICOS, 'combo_4', 'm1:.15'),
    'chara_combo_4_arriba': (BASICOS, 'combo_4_arriba', 'm1:.145'),
}



# --- EXPRESIONES: pistas de ojos (el juego las aplica con cualquier clip: f.eyeAnim). Formato clip["eyes"][hueso] = [[t, x, y, escala y, giro z, escala x], ...]
def ojos(t, brow_dy=0, brow_rz=0, pup=1.0, pup_dx=0, pup_dy=0, lid=0):
    """cada argumento es un número o una curva (array) del largo de t. brow_rz: ceja izquierda +, derecha − (ceño fruncido si es positivo)."""
    z = np.zeros_like(t)
    a = lambda v: z + v
    bdy, brz, ps, pdx, pdy, ld = a(brow_dy), a(brow_rz), a(pup), a(pup_dx), a(pup_dy), a(lid)
    idx = list(range(0, len(t), 4))
    if idx[-1] != len(t) - 1: idx.append(len(t) - 1)
    r = lambda x: round(float(x), 4)
    out = {}
    out['eyebrow_l'] = [[r(t[i]), 0, r(bdy[i]), 1, r(brz[i]), 1] for i in idx]
    out['eyebrow_r'] = [[r(t[i]), 0, r(bdy[i]), 1, r(-brz[i]), 1] for i in idx]
    for b in ('pupil_l', 'pupil_r'):
        out[b] = [[r(t[i]), r(pdx[i]), r(pdy[i]), r(ps[i]), 0, r(ps[i])] for i in idx]
    for b in ('eyelid_lb', 'eyelid_rb'):
        out[b] = [[r(t[i]), 0, r(ld[i]), 1] for i in idx]
    return out


# expresión fija por familia: (ceja y, ceja giro, pupila, párpado)
EXPR = {'idle': (-.6, .25, .6, .3), 'caminar': (-1.0, .4, .5, .5), 'correr': (-1.4, .55, .4, .8), 'dash': (-1.6, .6, .35, 1.0),
        'aire': (-.8, .3, .55, .3), 'aterrizar': (-1.2, .45, .45, .6), 'skill': (-1.5, .55, .35, .9), 'm1': (-1.6, .6, .3, 1.0)}

def curva_suave(x):
    return x * x * (3 - 2 * x)


class Clip:
    def __init__(self, d):
        self.d = d
        self.ch = list(d['channels'])
        S = np.array(d['samples'], dtype=float)
        self.t = S[:, 0]
        self.c = {n: S[:, 1 + i].copy() for i, n in enumerate(self.ch)}

    def g(self, n):
        return self.c.get(n, np.zeros_like(self.t))

    def suma(self, n, v):
        if n not in self.c:
            self.ch.append(n)
            self.c[n] = np.zeros_like(self.t)
        self.c[n] = self.c[n] + v

    def mezcla(self, n, objetivo, w):
        """acerca el canal a un valor fijo (w=1: queda quieto en él)."""
        self.suma(n, 0)
        self.c[n] = self.c[n] * (1 - w) + objetivo * w

    def listo(self):
        d = dict(self.d)
        d['channels'] = self.ch
        d['samples'] = [[round(float(self.t[i]), 4)] + [round(float(self.c[n][i]), 4) for n in self.ch] for i in range(len(self.t))]
        return d


def paso(c):
    """fase del paso (-1..1) a partir de las piernas: sirve para torcer el torso con cada zancada."""
    ll = c.g('llx')
    m = np.abs(ll).max()
    return ll / m if m > 1e-3 else np.zeros_like(ll)


def postura(c, fam):
    p = paso(c)
    if fam == 'idle':
        c.suma('tx', .10); c.suma('hx', .12)
        c.mezcla('arx', -.55, .75); c.mezcla('arz', .12, .6)      # el cuchillo recogido junto a la cadera
        ph = np.sin(c.t / max(c.t[-1], 1e-3) * 2 * np.pi)
        c.suma('ty', .05 * ph); c.suma('hz', .16 * ph); c.suma('tz', .04 * ph)    # se mece y ladea la cabeza
    elif fam == 'caminar':
        c.suma('tx', .18); c.suma('hx', .20)
        c.mezcla('arx', -.45, .8); c.mezcla('arz', .12, .6)
        c.c['alx'] = c.g('alx') * 1.5
        c.suma('ty', -.18 * p)
        c.suma('hz', .26 * p); c.suma('hy', .10 * p)             # la cabeza se ladea con cada paso (yandere)
        c.suma('tz', .07 * p); c.suma('iz', .035 * p)            # se balancea como muñeca
        c.suma('arz', .22 * p); c.suma('alz', -.18 * p)          # los brazos cuelgan y se columpian
    elif fam == 'correr':
        c.suma('tx', .36); c.suma('hx', .22)
        c.mezcla('arx', -.55, .8); c.mezcla('arz', .5, .7)       # el cuchillo arrastrado hacia afuera, listo para cortar
        c.c['alx'] = c.g('alx') * 1.6
        c.suma('ty', -.26 * p)
        c.suma('iz', .07 * p); c.suma('hz', .32 * p); c.suma('hy', .14 * p)
        c.suma('tz', .10 * p); c.suma('alz', -.3 * p)
    elif fam == 'dash':
        n = len(c.t); u = np.linspace(0, 1, n)
        env = np.sin(np.clip(u, 0, 1) * np.pi) ** .6      # entra rápido, sale suave
        c.suma('tx', .42 * env); c.suma('hx', .22 * env)
        c.mezcla('arx', -1.35, .85 * env)                 # estocada con el cuchillo adelante
        c.suma('alx', .7 * env)
        c.suma('bz', 1.5 * env)
    elif fam == 'skill':
        c.suma('tx', .14); c.suma('hx', .10)
        c.mezcla('llx', -.45, .85); c.mezcla('lrx', .35, .85)    # zancada abierta (la de la araña dejaba las piernas rígidas)
        c.suma('llz', .06); c.suma('lrz', -.06)
        c.suma('by', -1.5)
    elif fam == 'aire':
        c.suma('tx', .12); c.suma('hx', .10)
        c.mezcla('arx', -.95, .6)
    elif fam == 'aterrizar':
        n = len(c.t); u = np.linspace(0, 1, n)
        c.suma('tx', .26 * np.sin(u * np.pi))
        c.suma('hx', .16 * np.sin(u * np.pi))
    return c


def m1(c, golpe):
    """acento del cuchillo, pausa de impacto y más inclinación al golpear."""
    t = c.t; L = t[-1]
    # pausa de impacto: se congela .035 s en el golpe (el resto se aprieta para no cambiar la duración)
    H = .035
    nuevo = np.where(t <= golpe, t, np.where(t <= golpe + H, golpe, golpe + (t - golpe - H) * (L - golpe) / (L - golpe - H)))
    nuevo = np.clip(nuevo, 0, L)
    for n in list(c.c):
        c.c[n] = np.interp(nuevo, t, c.c[n])
    # inclinación y cuchillo: crecen hacia el golpe y bajan después
    k = np.exp(-((t - golpe) / .09) ** 2)
    c.suma('tx', .16 * k); c.suma('hx', .12 * k)
    ar = c.g('arx')
    c.c['arx'] = ar - .35 * k * np.sign(ar - np.median(ar)) * 0 - .3 * k      # el brazo del cuchillo se extiende más en el golpe
    c.suma('bz', .8 * k)
    return c


# --- variantes de idle: acciones al azar de Chara (el juego las lanza solo cada 5-11 s, ver charaIdleVar en js/game.js) ---
def osc(t, f, a, ini, fin):
    """oscilación de frecuencia f (Hz) con envolvente suave entre ini y fin."""
    env = np.clip(np.minimum((t - ini) / .25, (fin - t) / .35), 0, 1)
    return a * np.sin(2 * np.pi * f * (t - ini)) * env * env * (3 - 2 * env)


def idle_var(nombre):
    d = json.load(open(os.path.join(ANIM, 'chara_idle_despierto.json'), encoding='utf-8'))
    d.pop('vivo', None)
    base = Clip(d)
    L = {'chara_idle_inclinar': 3.4, 'chara_idle_cuchillo': 3.0, 'chara_idle_risa': 3.2, 'chara_idle_arrastrar': 3.2, 'chara_idle_tic': 2.6,
         'chara_idle_mirar': 3.0, 'chara_idle_abrazo': 3.4, 'chara_idle_cortar': 2.4, 'chara_idle_lanzar': 2.6, 'chara_idle_sonrisa': 3.6}[nombre]
    t = np.arange(int(L * 60) + 1) / 60.0
    ph = (t % base.t[-1])
    c = Clip({'channels': base.ch, 'samples': [[float(x)] + [float(np.interp(p, base.t, base.c[n])) for n in base.ch] for x, p in zip(t, ph)], 'length': L, 'loop': False})
    c.d['length'] = L; c.d['loop'] = False; c.d['contacts'] = []
    k = lambda pts: curva(pts, t)
    if nombre == 'chara_idle_inclinar':       # cabeza ladeada, mirada fija y sonrisa lenta
        c.suma('hz', k([(0, 0), (.6, .55), (2.2, .55), (3.0, 0), (L, 0)]) + osc(t, 1.4, .05, .8, 2.4))
        c.suma('hx', k([(0, 0), (.6, .22), (2.4, .22), (3.0, 0), (L, 0)]))
        c.suma('hy', k([(0, 0), (.8, -.35), (1.6, .3), (2.4, -.1), (3.0, 0), (L, 0)]))
        c.suma('tz', k([(0, 0), (.6, .12), (2.4, .12), (3.0, 0), (L, 0)]))
        c.suma('tx', k([(0, 0), (.6, .12), (2.4, .12), (3.0, 0), (L, 0)]))
    elif nombre == 'chara_idle_cuchillo':     # se mira el cuchillo y lo gira entre los dedos
        c.suma('arx', k([(0, 0), (.4, -1.25), (2.5, -1.25), (3.0, 0), (L, 0)]))
        c.suma('ary', k([(0, 0), (.4, -.3), (2.5, -.3), (3.0, 0), (L, 0)]))
        c.suma('arz', osc(t, 2.2, .55, .5, 2.5))
        c.suma('hx', k([(0, 0), (.4, .3), (2.5, .3), (3.0, 0), (L, 0)]))
        c.suma('hy', k([(0, 0), (.4, .35), (2.5, .35), (3.0, 0), (L, 0)]))
        c.suma('hz', k([(0, 0), (.4, .2), (2.5, .2), (3.0, 0), (L, 0)]))
        c.suma('tx', k([(0, 0), (.4, .1), (2.5, .1), (3.0, 0), (L, 0)]))
    elif nombre == 'chara_idle_risa':         # risa temblorosa, cabeza hacia atrás
        c.suma('hx', k([(0, 0), (.3, -.42), (2.5, -.42), (3.0, 0), (L, 0)]))
        c.suma('tx', k([(0, 0), (.3, -.08), (2.5, -.08), (3.0, 0), (L, 0)]) + osc(t, 7, .06, .3, 2.6))
        c.suma('by', osc(t, 7, .7, .3, 2.6))
        c.suma('alx', k([(0, 0), (.3, -.4), (2.5, -.4), (3.0, 0), (L, 0)]) + osc(t, 7, .12, .3, 2.6))
        c.suma('arx', k([(0, 0), (.3, -.25), (2.5, -.25), (3.0, 0), (L, 0)]) + osc(t, 7, .1, .3, 2.6))
        c.suma('hz', osc(t, 3.5, .18, .3, 2.6))
    elif nombre == 'chara_idle_arrastrar':    # arrastra la punta del cuchillo por el piso, encorvada
        c.suma('tx', k([(0, 0), (.5, .38), (2.5, .38), (3.0, 0), (L, 0)]))
        c.suma('hx', k([(0, 0), (.5, .3), (2.5, .3), (3.0, 0), (L, 0)]))
        c.suma('arx', k([(0, 0), (.5, .75), (2.5, .75), (3.0, 0), (L, 0)]))
        c.suma('arz', osc(t, .9, .4, .5, 2.6))
        c.suma('ty', osc(t, .9, .12, .5, 2.6)); c.suma('hy', osc(t, .9, .22, .5, 2.6))
        c.suma('alx', k([(0, 0), (.5, .35), (2.5, .35), (3.0, 0), (L, 0)]))
    elif nombre == 'chara_idle_mirar':        # revisa nerviosa a los lados: cabeza rápida, pupilas que saltan
        c.suma('hy', k([(0, 0), (.2, 0), (.3, -.8), (.8, -.8), (.9, .85), (1.5, .85), (1.6, -.4), (2.0, -.4), (2.1, 0), (L, 0)]))
        c.suma('hx', k([(0, 0), (.3, .1), (2.4, .1), (2.8, 0), (L, 0)]))
        c.suma('ty', k([(0, 0), (.3, -.25), (.8, -.25), (.9, .28), (1.5, .28), (1.6, 0), (L, 0)]))
        c.suma('arx', k([(0, 0), (.3, -.3), (2.5, -.3), (2.9, 0), (L, 0)]))
    elif nombre == 'chara_idle_abrazo':       # se abraza a sí misma y se mece
        c.suma('alx', k([(0, 0), (.6, -1.1), (2.8, -1.1), (3.3, 0), (L, 0)])); c.suma('arx', k([(0, 0), (.6, -1.0), (2.8, -1.0), (3.3, 0), (L, 0)]))
        c.suma('alz', k([(0, 0), (.6, .9), (2.8, .9), (3.3, 0), (L, 0)])); c.suma('arz', k([(0, 0), (.6, -.9), (2.8, -.9), (3.3, 0), (L, 0)]))
        c.suma('hx', k([(0, 0), (.6, .3), (2.8, .3), (3.3, 0), (L, 0)])); c.suma('tx', k([(0, 0), (.6, .12), (2.8, .12), (3.3, 0), (L, 0)]))
        c.suma('tz', osc(t, .7, .09, .6, 3.0)); c.suma('hz', osc(t, .7, .14, .6, 3.0))
    elif nombre == 'chara_idle_cortar':       # dos tajos al aire y vuelve a la pose
        c.suma('arx', k([(0, 0), (.25, -1.6), (.45, -.2), (.9, -1.9), (1.1, .1), (1.6, 0), (L, 0)]))
        c.suma('ary', k([(0, 0), (.25, .5), (.45, -.5), (.9, -.6), (1.1, .5), (1.6, 0), (L, 0)]))
        c.suma('ty', k([(0, 0), (.25, .5), (.45, -.55), (.9, .6), (1.1, -.6), (1.6, 0), (L, 0)]))
        c.suma('tx', k([(0, 0), (.25, .1), (.45, .3), (.9, .1), (1.1, .35), (1.6, 0), (L, 0)]))
        c.suma('bz', k([(0, 0), (.45, 1.5), (1.1, 2.2), (1.7, 0), (L, 0)]))
    elif nombre == 'chara_idle_lanzar':       # lanza el cuchillo al aire con la mirada y lo atrapa
        c.suma('arx', k([(0, 0), (.3, .5), (.5, -2.4), (.65, -2.0), (1.55, -2.0), (1.75, -.4), (2.1, 0), (L, 0)]))
        c.suma('hx', k([(0, 0), (.3, .2), (.5, -.55), (1.5, -.55), (1.75, .1), (2.1, 0), (L, 0)]))
        c.suma('tx', k([(0, 0), (.3, .18), (.5, -.12), (1.5, -.12), (1.75, .15), (2.1, 0), (L, 0)]))
        c.suma('by', k([(0, 0), (.3, -1), (.5, 1.2), (.8, 0), (L, 0)]))
    elif nombre == 'chara_idle_sonrisa':      # sonrisa lenta y torcida, hombros encogidos, temblor leve
        c.suma('hx', k([(0, 0), (1.0, -.22), (3.0, -.22), (3.5, 0), (L, 0)])); c.suma('hz', k([(0, 0), (1.0, .3), (3.0, .3), (3.5, 0), (L, 0)]) + osc(t, 11, .02, 1.0, 3.0))
        c.suma('tx', k([(0, 0), (1.0, -.06), (3.0, -.06), (3.5, 0), (L, 0)])); c.suma('ty', k([(0, 0), (1.0, .12), (3.0, .12), (3.5, 0), (L, 0)]))
        c.suma('alx', k([(0, 0), (1.0, .2), (3.0, .2), (3.5, 0), (L, 0)])); c.suma('alz', k([(0, 0), (1.0, .3), (3.0, .3), (3.5, 0), (L, 0)]))
    else:                                      # tic: la cabeza se sacude de golpe a los lados
        c.suma('hy', k([(0, 0), (.25, 0), (.3, -.7), (.9, -.7), (.95, .6), (1.4, .6), (1.45, -.15), (1.8, 0), (L, 0)]))
        c.suma('hz', k([(0, 0), (.25, 0), (.3, .35), (.9, .35), (.95, -.4), (1.4, -.4), (1.5, 0), (L, 0)]))
        c.suma('tx', osc(t, 9, .04, .28, .5) + osc(t, 9, .04, .92, 1.1))
        c.suma('alx', k([(0, 0), (.3, -.5), (.6, -.3), (1.4, -.3), (1.8, 0), (L, 0)]))
    d = c.listo()
    pat = lambda pts: curva(pts, t)
    EX = {
        'chara_idle_inclinar': dict(brow_dy=pat([(0, -.3), (.6, -1.0), (2.4, -1.0), (3.0, -.3), (L, -.3)]), brow_rz=pat([(0, .2), (.6, .5), (2.4, .5), (3.0, .2), (L, .2)]), pup=.35, lid=.4),
        'chara_idle_cuchillo': dict(brow_dy=-.8, brow_rz=.3, pup=pat([(0, .6), (.4, 1.2), (2.5, 1.2), (3.0, .6), (L, .6)]), pup_dy=-1, lid=.2),
        'chara_idle_risa': dict(brow_dy=pat([(0, -.5), (.3, 1.2), (2.5, 1.2), (3.0, -.5), (L, -.5)]), brow_rz=pat([(0, .2), (.3, -.4), (2.5, -.4), (3.0, .2), (L, .2)]), pup=.3, lid=pat([(0, .3), (.3, 1.6), (2.5, 1.6), (3.0, .3), (L, .3)])),
        'chara_idle_arrastrar': dict(brow_dy=pat([(0, -.5), (.5, .4), (2.5, .4), (3.0, -.5), (L, -.5)]), brow_rz=pat([(0, .2), (.5, -.35), (2.5, -.35), (3.0, .2), (L, .2)]), pup=.7, pup_dy=-1.2, lid=1.0),
        'chara_idle_tic': dict(brow_dy=-1.3, brow_rz=.5, pup=pat([(0, .6), (.25, .6), (.3, .2), (1.45, .2), (1.6, .6), (L, .6)]), pup_dx=pat([(0, 0), (.3, -1.4), (.9, -1.4), (.95, 1.4), (1.4, 1.4), (1.5, 0), (L, 0)])),
        'chara_idle_mirar': dict(brow_dy=-.9, brow_rz=.2, pup=.45, pup_dx=pat([(0, 0), (.3, -1.5), (.8, -1.5), (.9, 1.5), (1.5, 1.5), (1.6, -.8), (2.0, -.8), (2.1, 0), (L, 0)]), lid=.5),
        'chara_idle_abrazo': dict(brow_dy=pat([(0, -.5), (.6, .6), (2.8, .6), (3.3, -.5), (L, -.5)]), brow_rz=pat([(0, .2), (.6, -.5), (2.8, -.5), (3.3, .2), (L, .2)]), pup=1.1, pup_dy=-.8, lid=.7),
        'chara_idle_cortar': dict(brow_dy=-1.5, brow_rz=.6, pup=.3, lid=pat([(0, .3), (.25, 1.0), (1.2, 1.0), (1.7, .3), (L, .3)])),
        'chara_idle_lanzar': dict(brow_dy=pat([(0, -.5), (.5, .8), (1.5, .8), (1.8, -.5), (L, -.5)]), brow_rz=.1, pup=.8, pup_dy=pat([(0, 0), (.5, 1.4), (1.5, 1.4), (1.8, 0), (L, 0)])),
        'chara_idle_sonrisa': dict(brow_dy=pat([(0, -.4), (1.0, -1.2), (3.0, -1.2), (3.5, -.4), (L, -.4)]), brow_rz=pat([(0, .2), (1.0, .6), (3.0, .6), (3.5, .2), (L, .2)]), pup=pat([(0, .6), (1.0, .25), (3.0, .25), (3.5, .6), (L, .6)]), lid=pat([(0, .3), (1.0, 1.4), (3.0, 1.4), (3.5, .3), (L, .3)])),
    }[nombre]
    d['eyes'] = ojos(t, **EX)
    return emote_vida.aplicar(d, .5)


def curva(pts, t):
    """keyframes [(t, v), ...] con smoothstep entre pares; fuera del rango se mantiene el valor."""
    ts = [q[0] for q in pts]; vs = [q[1] for q in pts]
    out = np.empty_like(t)
    for i, x in enumerate(t):
        if x <= ts[0]: out[i] = vs[0]
        elif x >= ts[-1]: out[i] = vs[-1]
        else:
            j = int(np.searchsorted(ts, x) - 1); u = (x - ts[j]) / (ts[j + 1] - ts[j]); u = u * u * (3 - 2 * u)
            out[i] = vs[j] + (vs[j + 1] - vs[j]) * u
    return out


def generar():
    for nuevo, (carpeta, origen, fam) in LISTA.items():
        ruta = os.path.join(carpeta, origen + '.json')
        if not os.path.exists(ruta):
            print('falta', ruta)
            continue
        d = json.load(open(ruta, encoding='utf-8'))
        d.pop('vivo', None)
        c = Clip(d)
        if fam.startswith('m1'):
            m1(c, float(fam.split(':')[1]))
        else:
            postura(c, fam)
        d = c.listo()
        ex = EXPR[fam.split(':')[0]]
        d['eyes'] = ojos(c.t, brow_dy=ex[0], brow_rz=ex[1], pup=ex[2], lid=ex[3])
        d = emote_vida.aplicar(d, .8 if fam.startswith('m1') or fam in ('dash', 'skill') else .6)
        d['loop'] = d.get('loop', False)
        out = os.path.join(carpeta, nuevo + '.json')
        json.dump(d, open(out, 'w', encoding='utf-8'), separators=(',', ':'))
        print('ok', nuevo, 'largo', d['length'], 'cuadros', len(d['samples']))

    for nombre in ('chara_idle_inclinar', 'chara_idle_cuchillo', 'chara_idle_risa', 'chara_idle_arrastrar', 'chara_idle_tic', 'chara_idle_mirar', 'chara_idle_abrazo', 'chara_idle_cortar', 'chara_idle_lanzar', 'chara_idle_sonrisa'):
        d = idle_var(nombre)
        json.dump(d, open(os.path.join(ANIM, nombre + '.json'), 'w', encoding='utf-8'), separators=(',', ':'))
        print('ok', nombre, 'largo', d['length'])

if __name__ == '__main__':
    generar()
