"""Fin del despertar de Chara (ver docs/ANIMACION_ANIME.md): dos animaciones hechas a mano con spline continuo (Catmull-Rom), anticipación,
retraso entre partes (LAG), peso al caer y ruido suave.

  chara_fin_desplome   (2.8 s) Chara pierde el control: espasmo hacia atrás -> tambaleo -> rodillas ceden -> cae de cara -> rebote -> queda tendida.
  rocket_fin_levanta   (1.9 s) Rocket recupera su alma: jadeo tendido -> manos al piso -> flexión -> se sienta sobre los talones -> se pone de pie tambaleando -> sacude la cabeza.

Canales (los del clip, no los del bbmodel): ix + = todo el cuerpo se inclina adelante; tx/hx + = torso/cabeza adelante; alx/arx − = brazo adelante, + = atrás;
llx/lrx + = pierna atrás; by = altura del cuerpo en px (− baja). Mundo del brazo = ix + alx (0 = cuelga hacia el piso).
Uso:  python tools/autor_chara_fin.py   y luego   python tools/actualizar_personajes.py
"""
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from autor_chara_anim import Clip, ojos, ANIM

FPS = 60
# retraso (s) de cada parte respecto a la cadera: la cadera manda y el resto llega después
LAG = {'cuerpo': 0.0, 'torso': .025, 'brazo': .05, 'cabeza': .05}


def cr(pts, t, lag=0.0):
    """spline Catmull-Rom no uniforme por los puntos (t, v): velocidad continua, no frena en cada pose. Fuera del rango mantiene el valor."""
    ts = np.array([p[0] for p in pts], float); vs = np.array([p[1] for p in pts], float)
    n = len(ts); m = np.zeros(n)
    for i in range(n):
        a, b = max(i - 1, 0), min(i + 1, n - 1)
        m[i] = (vs[b] - vs[a]) / max(ts[b] - ts[a], 1e-6) if b != a else 0
    out = np.empty_like(t)
    for k, x in enumerate(t - lag):
        if x <= ts[0]: out[k] = vs[0]
        elif x >= ts[-1]: out[k] = vs[-1]
        else:
            j = int(np.searchsorted(ts, x) - 1); h = ts[j + 1] - ts[j]; u = (x - ts[j]) / h
            h00 = 2*u**3 - 3*u**2 + 1; h10 = u**3 - 2*u**2 + u; h01 = -2*u**3 + 3*u**2; h11 = u**3 - u**2
            out[k] = h00*vs[j] + h10*h*m[j] + h01*vs[j + 1] + h11*h*m[j + 1]
    return out


def ruido(t, amp, f1, f2, ini, fin, semilla=0.0):
    """vibración suave y continua (nunca alterna +/- por cuadro), con entrada y salida suaves."""
    env = np.clip(np.minimum((t - ini) / .15, (fin - t) / .25), 0, 1)
    return amp * env * (np.sin(2*np.pi*f1*t + semilla) * .6 + np.sin(2*np.pi*f2*t + semilla * 1.7) * .4)


def armar(nombre, L, canales, ojos_kw, base_clip='chara_idle_despierto'):
    d = json.load(open(os.path.join(ANIM, base_clip + '.json'), encoding='utf-8')); d.pop('vivo', None)
    base = Clip(d)
    t = np.arange(int(L * FPS) + 1) / FPS
    c = Clip({'channels': base.ch, 'samples': [[float(x)] + [float(np.interp(x % base.t[-1], base.t, base.c[n])) for n in base.ch] for x in t], 'length': L, 'loop': False})
    c.d['length'] = L; c.d['loop'] = False; c.d['contacts'] = []
    for n, v in canales(t).items():
        if n not in c.ch: c.ch.append(n)
        c.c[n] = np.zeros_like(t) + v
    out = c.listo()
    out['eyes'] = ojos(t, **ojos_kw(t))
    json.dump(out, open(os.path.join(ANIM, nombre + '.json'), 'w', encoding='utf-8'), separators=(',', ':'))
    print('ok', nombre, 'largo', L, 'cuadros', len(t))


# ---------------------------------------------------------------- 1) Chara pierde el control
def desplome(t):
    Z = np.zeros_like(t)
    # espasmo (0-.3): se arquea hacia atrás de golpe, brazos abiertos (anticipación) -> tambaleo (.3-.85) -> rodillas ceden (.85-1.15)
    # -> cae de cara (1.15-1.45, acelera) -> impacto 1.45 con rebote -> tendida, respirando
    ix = cr([(0, .08), (.12, -.14), (.3, -.05), (.55, .1), (.8, .06), (.95, .12), (1.1, .3), (1.25, .75), (1.38, 1.35), (1.45, 1.56), (1.56, 1.38), (1.68, 1.46), (1.9, 1.42), (2.8, 1.42)], t)
    iz = cr([(0, 0), (.2, .06), (.4, .26), (.62, -.22), (.82, .17), (1.0, -.1), (1.2, .04), (1.45, 0), (2.8, 0)], t)
    by = cr([(0, 0), (.12, 1.2), (.3, 0), (.6, -1.2), (.85, -2), (1.0, -7), (1.12, -9.5), (1.3, -9), (1.45, -7.5), (1.56, -9), (1.8, -8.6), (2.8, -8.6)], t)
    tx = cr([(0, .1), (.12, -.3), (.3, -.05), (.6, .2), (.9, .3), (1.15, .55), (1.4, .6), (1.5, .45), (1.65, .52), (2.8, .5)], t, LAG['torso'])
    tz = cr([(0, 0), (.2, .1), (.42, -.2), (.64, .18), (.86, -.12), (1.1, .06), (1.45, 0), (2.8, 0)], t, LAG['torso'])
    ty = cr([(0, 0), (.12, .25), (.42, -.2), (.8, .22), (1.2, -.1), (1.5, 0), (2.8, 0)], t, LAG['torso'])
    hx = cr([(0, .12), (.12, -.75), (.3, -.45), (.6, .25), (.9, .5), (1.15, .35), (1.4, .1), (1.5, .55), (1.6, .78), (1.75, .62), (2.8, .66)], t, LAG['cabeza'])
    hz = cr([(0, 0), (.3, .4), (.6, -.5), (.9, .45), (1.15, -.3), (1.45, .05), (1.7, .22), (2.8, .2)], t, LAG['cabeza'])
    hy = cr([(0, 0), (.4, -.3), (.8, .3), (1.2, -.2), (1.6, .35), (2.8, .3)], t, LAG['cabeza'])
    # brazos: se abren de golpe, cuelgan flojos, y al caer van detrás del cuerpo (follow-through) y rebotan al golpear
    alx = cr([(0, -.5), (.12, .5), (.3, -.1), (.6, .1), (.9, -.05), (1.15, -.4), (1.3, -.9), (1.45, -1.5), (1.58, -1.0), (1.7, -1.25), (1.95, -1.2), (2.8, -1.2)], t, LAG['brazo'])
    arx = cr([(0, -.45), (.12, .5), (.3, -.15), (.6, .15), (.9, .0), (1.15, -.5), (1.3, -1.0), (1.45, -1.6), (1.58, -1.15), (1.7, -1.35), (1.95, -1.3), (2.8, -1.3)], t, LAG['brazo'])
    alz = cr([(0, .1), (.12, .85), (.4, .3), (.7, .12), (1.1, .25), (1.45, .7), (1.6, .55), (2.8, .6)], t, LAG['brazo'])
    arz = cr([(0, -.1), (.12, -.85), (.4, -.3), (.7, -.12), (1.1, -.25), (1.45, -.7), (1.6, -.55), (2.8, -.6)], t, LAG['brazo'])
    # piernas: arrastran los pies al tambalear, se doblan al ceder y quedan estiradas atrás
    llx = cr([(0, 0), (.3, -.25), (.6, .35), (.85, -.2), (1.0, 1.0), (1.12, 1.7), (1.4, 1.3), (1.56, .5), (1.8, .3), (2.8, .3)], t)
    lrx = cr([(0, 0), (.3, .3), (.6, -.3), (.85, .25), (1.0, 1.2), (1.12, 1.6), (1.4, 1.1), (1.56, .35), (1.8, .15), (2.8, .15)], t)
    # respiración débil al final y espasmo de dedos (brazo) decreciente
    resp = ruido(t, .035, .45, .8, 1.7, 2.8, 0)
    esp = ruido(t, .05, 7, 11, 1.65, 2.3, 1.3)
    return {'ix': ix, 'iz': iz, 'by': by, 'tx': tx + resp, 'tz': tz, 'ty': ty, 'hx': hx, 'hz': hz, 'hy': hy,
            'alx': alx + esp, 'arx': arx - esp * .6, 'alz': alz, 'arz': arz, 'llx': llx, 'lrx': lrx}


def ojos_desplome(t):
    return dict(brow_dy=cr([(0, -1), (.12, 1.4), (.6, .3), (1.2, 1.2), (2.8, 1.3)], t), brow_rz=cr([(0, .45), (.5, -.3), (1.2, -.5), (2.8, -.55)], t),
                pup=cr([(0, .4), (.12, 1.4), (.8, 1.0), (1.5, .8), (2.8, .8)], t), lid=cr([(0, .6), (.12, -.4), (.9, 0), (1.4, -.8), (1.6, -1.3), (2.8, -1.3)], t))


# ---------------------------------------------------------------- 2) Rocket recupera su alma y se levanta
def levanta(t):
    # parte de la pose final del desplome (tendido, ix 1.42). Mundo del brazo = ix + alx: con alx = -ix las manos apuntan al piso.
    ix = cr([(0, 1.42), (.2, 1.42), (.34, 1.46), (.55, 1.28), (.8, 1.0), (1.0, .72), (1.15, .38), (1.3, .08), (1.42, -.1), (1.56, .04), (1.7, 0), (1.9, 0)], t)
    by = cr([(0, -8.6), (.2, -8.6), (.34, -8.9), (.6, -8.4), (1.0, -9.2), (1.2, -8.8), (1.3, -4.5), (1.42, .5), (1.56, -.6), (1.7, 0), (1.9, 0)], t)
    tx = cr([(0, .5), (.15, .3), (.3, .55), (.55, .35), (.9, .3), (1.2, .15), (1.4, -.12), (1.56, .08), (1.75, .0), (1.9, 0)], t, LAG['torso'])
    ty = cr([(0, 0), (.9, 0), (1.15, .12), (1.4, -.1), (1.6, .06), (1.9, 0)], t, LAG['torso'])
    tz = cr([(0, 0), (.5, .08), (.8, -.08), (1.2, .05), (1.45, -.05), (1.7, 0), (1.9, 0)], t, LAG['torso'])
    iz = cr([(0, 0), (.6, .05), (.85, -.07), (1.25, .1), (1.42, -.08), (1.58, .03), (1.75, 0), (1.9, 0)], t)
    hx = cr([(0, .66), (.12, .85), (.3, .1), (.5, .5), (.9, .35), (1.25, .15), (1.42, -.3), (1.58, .08), (1.8, 0), (1.9, 0)], t, LAG['cabeza'])
    hy = cr([(0, .3), (.35, .15), (.7, 0), (1.3, 0), (1.55, .45), (1.68, -.4), (1.8, .12), (1.9, 0)], t, LAG['cabeza'])
    hz = cr([(0, .2), (.4, .1), (1.2, 0), (1.55, .15), (1.7, -.12), (1.85, 0), (1.9, 0)], t, LAG['cabeza'])
    # brazos: jadeo, manos al piso (alx = -ix), flexión, se sueltan y cuelgan, se sacuden el cuerpo al final
    alx = cr([(0, -1.2), (.2, -1.2), (.36, -.9), (.5, -1.55), (.8, -1.0), (1.0, -.72), (1.2, -.3), (1.32, .35), (1.5, -.2), (1.7, .05), (1.9, 0)], t, LAG['brazo'])
    arx = cr([(0, -1.3), (.2, -1.3), (.36, -1.0), (.5, -1.5), (.8, -.98), (1.0, -.72), (1.2, -.3), (1.32, .3), (1.5, -.25), (1.7, .03), (1.9, 0)], t, LAG['brazo'])
    alz = cr([(0, .6), (.4, .3), (.9, .12), (1.3, .25), (1.55, .14), (1.9, .1)], t, LAG['brazo'])
    arz = cr([(0, -.6), (.4, -.3), (.9, -.12), (1.3, -.25), (1.55, -.14), (1.9, -.1)], t, LAG['brazo'])
    llx = cr([(0, .3), (.5, 1.2), (1.0, 1.7), (1.18, 1.5), (1.3, .5), (1.42, -.5), (1.56, .1), (1.75, 0), (1.9, 0)], t)
    lrx = cr([(0, .15), (.5, 1.1), (1.0, 1.6), (1.18, 1.4), (1.3, .2), (1.42, -.2), (1.56, .12), (1.75, 0), (1.9, 0)], t)
    jad = ruido(t, .05, 1.6, 2.4, .05, .7, .4)          # jadeo: la espalda sube y baja tendido
    tem = ruido(t, .03, 6, 9.5, 1.3, 1.75, 2.1)         # temblor de las piernas al ponerse de pie
    return {'ix': ix, 'by': by + jad * 6, 'tx': tx + jad, 'ty': ty, 'tz': tz, 'iz': iz, 'hx': hx, 'hy': hy, 'hz': hz,
            'alx': alx, 'arx': arx, 'alz': alz, 'arz': arz, 'llx': llx + tem * 4, 'lrx': lrx - tem * 4}


def ojos_levanta(t):
    return dict(brow_dy=cr([(0, 1.3), (.3, .2), (.9, -.2), (1.4, 0), (1.9, -.3)], t), brow_rz=cr([(0, -.55), (.5, 0), (1.2, .1), (1.9, .15)], t),
                pup=cr([(0, .8), (.3, 1.3), (.9, 1.1), (1.5, 1.0), (1.9, 1.0)], t), lid=cr([(0, -1.3), (.25, -.3), (.6, .2), (1.2, 0), (1.5, .6), (1.9, 0)], t))


# ---------------------------------------------------------------- 3) Escena: Rocket sale de la espalda de Chara y la mata
# Línea de tiempo (s desde que acaba el despertar; la dirige personajes/rocket/Skills/Ulti/Code/charaFin.js):
#   0.0 Chara pierde el control (chara_fin_desplome) · 0.6 Rocket sale de su espalda (rocket_fin_sale) · 1.45 Chara cae de cara y el cuchillo sale volando y se clava
#   2.2 Rocket se levanta (rocket_fin_levanta desde 0.9) · 3.2 ve el cuchillo y lo agarra (rocket_fin_mira) · 3.6 Chara se da vuelta y se defiende (chara_fin_defiende)
#   4.2 Rocket avanza (rocket_fin_acecha) · 5.8 alza el cuchillo (rocket_fin_mata, puñalada a los 0.65 s = 6.45) · 6.45 Chara muere (chara_fin_muere)

def sale(t):
    ix = cr([(0, .1), (.15, -.32), (.4, -.02), (.7, .5), (1.0, 1.0), (1.25, 1.14), (1.6, 1.02)], t)
    by = cr([(0, 0), (.15, 2.5), (.4, 0), (.7, -4), (1.0, -8.5), (1.12, -9.3), (1.6, -8.8)], t)
    tx = cr([(0, .1), (.15, -.35), (.5, .1), (.9, .35), (1.3, .5), (1.6, .45)], t, LAG['torso'])
    ty = cr([(0, 0), (.2, .4), (.6, -.3), (1.0, .1), (1.6, 0)], t, LAG['torso'])
    hx = cr([(0, 0), (.15, -.7), (.5, -.2), (.9, .4), (1.3, .15), (1.6, .25)], t, LAG['cabeza'])
    hz = cr([(0, 0), (.3, .35), (.7, -.3), (1.2, .12), (1.6, .1)], t, LAG['cabeza'])
    alx = cr([(0, -.4), (.15, .9), (.45, -.8), (.85, -1.0), (1.1, -1.18), (1.6, -1.02)], t, LAG['brazo'])
    arx = cr([(0, -.4), (.15, .8), (.45, -1.2), (.85, -.95), (1.1, -1.15), (1.6, -1.0)], t, LAG['brazo'])
    alz = cr([(0, .1), (.15, .9), (.5, .5), (1.0, .15), (1.6, .1)], t, LAG['brazo'])
    arz = cr([(0, -.1), (.15, -.9), (.5, -.5), (1.0, -.15), (1.6, -.1)], t, LAG['brazo'])
    llx = cr([(0, 0), (.15, -.5), (.45, .3), (.8, 1.2), (1.1, 1.55), (1.6, 1.5)], t)
    lrx = cr([(0, 0), (.15, -.3), (.45, .5), (.8, 1.1), (1.1, 1.5), (1.6, 1.45)], t)
    jad = ruido(t, .04, 1.8, 2.7, 1.2, 1.6, .5)
    return {'ix': ix, 'by': by, 'tx': tx + jad, 'ty': ty, 'hx': hx, 'hz': hz, 'alx': alx, 'arx': arx, 'alz': alz, 'arz': arz, 'llx': llx, 'lrx': lrx}


def mira(t):
    # de pie tras levantarse: gira la cabeza al cuchillo, se agacha a agarrarlo con la derecha (1.05), se alza con él y mira a Chara con rabia
    by = cr([(0, 0), (.45, -.5), (.8, -5), (1.05, -6), (1.25, -2), (1.6, 0)], t)
    tx = cr([(0, 0), (.3, .12), (.8, .75), (1.05, .85), (1.3, .3), (1.6, .25)], t, LAG['torso'])
    ty = cr([(0, 0), (.4, -.25), (1.05, -.45), (1.35, 0), (1.6, 0)], t, LAG['torso'])
    hy = cr([(0, 0), (.25, -.55), (1.05, -.5), (1.35, .05), (1.6, 0)], t, LAG['cabeza'])
    hx = cr([(0, 0), (.5, .35), (1.05, .45), (1.3, .25), (1.6, .38)], t, LAG['cabeza'])
    arx = cr([(0, 0), (.5, -.3), (.85, -1.2), (1.05, -1.6), (1.15, -1.5), (1.4, -1.0), (1.6, -.95)], t, LAG['brazo'])
    arz = cr([(0, -.1), (.5, -.2), (.85, -.7), (1.05, -.95), (1.3, -.4), (1.6, -.15)], t, LAG['brazo'])
    alx = cr([(0, 0), (.6, -.3), (1.05, -.6), (1.4, 0), (1.6, .1)], t, LAG['brazo'])
    alz = cr([(0, .1), (1.0, .4), (1.6, .15)], t, LAG['brazo'])
    llx = cr([(0, 0), (.3, -.4), (.55, .3), (.8, -.7), (1.05, -.9), (1.3, -.2), (1.6, 0)], t)
    lrx = cr([(0, 0), (.3, .4), (.55, -.3), (.8, .6), (1.05, .9), (1.3, .2), (1.6, 0)], t)
    return {'by': by, 'tx': tx, 'ty': ty, 'hx': hx, 'hy': hy, 'arx': arx, 'arz': arz, 'alx': alx, 'alz': alz, 'llx': llx, 'lrx': lrx}


def acecha(t):
    # paso lento y amenazante: cabeza gacha, cuchillo bajo en la derecha, torso torcido con cada paso
    ph = np.sin(2*np.pi*t/1.1)
    return {'by': -1.0 + .6 * np.abs(ph) * -1 + ruido(t, .15, 1.1, 2.2, 0, 99), 'tx': .32 + .04 * ph, 'ty': -.2 * ph, 'tz': .06 * ph, 'hx': .38 + ruido(t, .03, 3, 5, 0, 99), 'hz': .1 * ph,
            'llx': .55 * ph, 'lrx': -.55 * ph, 'alx': -.45 * ph - .1, 'alz': .15, 'arx': -1.0 + .06 * ph, 'arz': -.2, 'ix': .06 + 0 * t}


def mata(t):
    # alza el cuchillo a dos manos (0-.55, riéndose), puñalada hacia abajo (.55-.7), se queda empujando y retorciendo (.7-1.25), saca y respira (1.25-1.9)
    ix = cr([(0, .06), (.5, -.12), (.62, .3), (.7, .55), (1.25, .5), (1.6, .15), (1.9, .08)], t)
    by = cr([(0, -1), (.5, 1.5), (.7, -5), (1.25, -5), (1.6, -1.5), (1.9, -1)], t)
    tx = cr([(0, .3), (.5, -.3), (.7, .8), (1.25, .75), (1.6, .3), (1.9, .25)], t, LAG['torso'])
    ty = cr([(0, 0), (.9, 0), (1.0, .25), (1.1, -.25), (1.2, .15), (1.5, 0)], t, LAG['torso'])
    hx = cr([(0, .35), (.5, -.45), (.75, .6), (1.25, .55), (1.9, .4)], t, LAG['cabeza'])
    arx = cr([(0, -1.0), (.5, -3.15), (.62, -2.2), (.72, -1.1), (1.25, -1.0), (1.6, -.6), (1.9, -.5)], t, LAG['brazo'])
    alx = cr([(0, -.3), (.5, -2.95), (.62, -2.1), (.72, -1.05), (1.25, -.98), (1.6, -.4), (1.9, -.1)], t, LAG['brazo'])
    arz = cr([(0, -.2), (.5, -.15), (.72, -.1), (1.9, -.15)], t, LAG['brazo'])
    alz = cr([(0, .15), (.5, .35), (.72, .1), (1.9, .15)], t, LAG['brazo'])
    llx = cr([(0, -.4), (.5, .5), (.72, -1.0), (1.25, -.95), (1.6, -.3), (1.9, 0)], t)
    lrx = cr([(0, .4), (.5, .9), (.72, .6), (1.25, .55), (1.6, .1), (1.9, 0)], t)
    riso = ruido(t, .05, 9, 13, .1, .5, .3)
    forc = ruido(t, .04, 8, 12, .75, 1.25, 1.1)
    return {'ix': ix, 'by': by, 'tx': tx + riso, 'ty': ty, 'hx': hx, 'arx': arx + forc, 'alx': alx + forc, 'arz': arz, 'alz': alz, 'llx': llx, 'lrx': lrx}


def defiende(t):
    # arranca como acaba chara_fin_desplome (tendida de cara). 0-.5 mira a Rocket · .5-1.3 se voltea y queda sentada apoyada atrás · 1.3-3 arrastra los pies hacia atrás y alza las manos temblando
    ix = cr([(0, 1.42), (.45, 1.42), (.8, .85), (1.05, .15), (1.3, -.45), (1.7, -.8), (3.0, -.8)], t)
    iy = cr([(0, 0), (.5, 0), (.8, 1.2), (1.3, 3.14), (3.0, 3.14)], t)
    by = cr([(0, -8.6), (.45, -8.6), (.9, -9.5), (1.3, -9.8), (3.0, -9.6)], t)
    tx = cr([(0, .5), (.4, .3), (.9, .1), (1.3, -.1), (3.0, -.1)], t, LAG['torso'])
    hx = cr([(0, .66), (.2, .2), (.7, .0), (1.3, -.15), (3.0, -.25)], t, LAG['cabeza'])
    hy = cr([(0, .3), (.3, -.5), (.6, .1), (3.0, 0)], t, LAG['cabeza'])
    hz = cr([(0, .2), (1.6, 0), (2.0, .25), (2.4, -.25), (3.0, .2)], t, LAG['cabeza'])
    alx = cr([(0, -1.2), (.45, -1.42), (.8, -.9), (1.1, -.3), (1.35, .45), (1.7, .5), (2.0, -1.4), (2.3, -2.3), (3.0, -2.3)], t, LAG['brazo'])
    arx = cr([(0, -1.3), (.45, -1.42), (.8, -.9), (1.1, -.3), (1.35, .4), (1.7, .45), (2.0, -1.3), (2.3, -2.15), (3.0, -2.15)], t, LAG['brazo'])
    alz = cr([(0, .6), (1.4, .3), (2.2, .38), (3.0, .38)], t, LAG['brazo'])
    arz = cr([(0, -.6), (1.4, -.3), (2.2, -.38), (3.0, -.38)], t, LAG['brazo'])
    pat = np.sin(2*np.pi*2.3*t) * np.clip((t - 1.2) / .3, 0, 1)
    llx = cr([(0, .3), (.8, -.2), (1.2, -1.4), (3.0, -1.35)], t) + .35 * pat
    lrx = cr([(0, .15), (.8, -.1), (1.2, -1.3), (3.0, -1.3)], t) - .35 * pat
    tem = ruido(t, .07, 8, 12.5, 1.9, 3.0, .4)
    return {'ix': ix, 'iy': iy, 'by': by, 'tx': tx, 'hx': hx, 'hy': hy, 'hz': hz, 'alx': alx + tem, 'arx': arx - tem, 'alz': alz, 'arz': arz, 'llx': llx, 'lrx': lrx}


def muere(t):
    ix = cr([(0, -.8), (.12, -.55), (.5, -1.2), (.9, -1.4), (1.8, -1.42)], t)
    by = cr([(0, -9.6), (.12, -7.5), (.5, -9), (1.8, -9)], t)
    tx = cr([(0, -.1), (.12, -.6), (.5, -.2), (1.8, -.15)], t, LAG['torso'])
    hx = cr([(0, -.25), (.12, -.95), (.55, -.7), (1.8, -.7)], t, LAG['cabeza'])
    hz = cr([(0, .2), (.4, .5), (1.8, .45)], t, LAG['cabeza'])
    alx = cr([(0, -2.3), (.12, -2.9), (.45, -1.0), (.9, .3), (1.8, .4)], t, LAG['brazo'])
    arx = cr([(0, -2.15), (.12, -2.7), (.5, -.8), (1.0, .25), (1.8, .3)], t, LAG['brazo'])
    alz = cr([(0, .38), (.12, 1.2), (.7, .7), (1.8, .65)], t, LAG['brazo'])
    arz = cr([(0, -.38), (.12, -1.2), (.7, -.7), (1.8, -.65)], t, LAG['brazo'])
    llx = cr([(0, -1.35), (.2, -1.0), (.8, -.4), (1.8, -.3)], t)
    lrx = cr([(0, -1.3), (.2, -.9), (.9, -.3), (1.8, -.2)], t)
    esp = ruido(t, .08, 9, 14, .15, 1.2, .8)
    return {'ix': ix, 'iy': 3.14 + 0 * t, 'by': by, 'tx': tx + esp, 'hx': hx, 'hz': hz + esp, 'alx': alx + esp, 'arx': arx - esp, 'alz': alz, 'arz': arz, 'llx': llx + esp, 'lrx': lrx - esp}


def ojos_cte(**kw):
    return lambda t: {k: (cr(v, t) if isinstance(v, list) else v) for k, v in kw.items()}


if __name__ == '__main__':
    armar('chara_fin_desplome', 2.8, desplome, ojos_desplome)
    armar('rocket_fin_levanta', 1.9, levanta, ojos_levanta)
    armar('rocket_fin_sale', 1.6, sale, ojos_cte(brow_dy=[(0, 1.2), (1.6, 0)], brow_rz=[(0, -.5), (1.6, .1)], pup=[(0, 1.4), (1.6, 1.0)], lid=[(0, -1.2), (1.6, .2)]), 'idle')
    armar('rocket_fin_mira', 1.6, mira, ojos_cte(brow_dy=[(0, 0), (1.0, -1.0), (1.6, -1.4)], brow_rz=[(0, 0), (1.0, .5), (1.6, .6)], pup=[(0, 1.0), (1.6, .35)], lid=[(0, .2), (1.6, .8)]), 'idle')
    armar('rocket_fin_acecha', 2.4, acecha, ojos_cte(brow_dy=-1.5, brow_rz=.6, pup=.3, lid=.9), 'idle')
    armar('rocket_fin_mata', 1.9, mata, ojos_cte(brow_dy=[(0, -1.5), (.6, 0), (.7, -1.8), (1.9, -.6)], brow_rz=[(0, .6), (.7, .8), (1.9, .2)], pup=[(0, .3), (.7, .2), (1.9, .8)], lid=[(0, .9), (.7, 1.2), (1.9, .2)]), 'idle')
    armar('chara_fin_defiende', 3.0, defiende, ojos_cte(brow_dy=[(0, 1.2), (1.3, 1.6), (3.0, 1.8)], brow_rz=[(0, -.5), (3.0, -.8)], pup=[(0, .8), (3.0, 1.5)], lid=[(0, -1.3), (1.3, -.6), (3.0, -.2)]))
    armar('chara_fin_muere', 1.8, muere, ojos_cte(brow_dy=[(0, 1.8), (.3, .5), (1.8, 0)], brow_rz=[(0, -.8), (1.8, -.3)], pup=[(0, 1.5), (.3, .3), (1.8, .15)], lid=[(0, -.2), (.5, .8), (1.0, 1.6), (1.8, 1.9)]))
