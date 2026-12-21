"""Pule la animación de SALIDA de Chara (ulti de Rocket) y convierte la de ENTRADA de Rocket.

Fuente: las películas BBS del usuario (F:\\Modrinth app\\...\\films\\CalFight\\Rocket\\Ulti\\Animacionserversalida.dat / ...entrada.dat).
La idea de la película se respeta (Chara sale del agujero negro dando una vuelta, atrapa el cuchillo y queda en postura de estocada);
aquí se le agrega lo que le faltaba, sobre la conversión exacta de BBS:
  1. Tiempos: se acorta la espera bajo tierra y se alarga el vuelo (más "aire").
  2. Anticipación: asoma la cabeza, se encoge y sale disparada (los brazos se echan atrás antes del salto).
  3. Altura: sale por encima del borde del agujero (la película solo la subía hasta el suelo) y cae con peso.
  4. Piernas: en la película estaban rígidas. Ahora van en zancada en el aire, se doblan al aterrizar y quedan en estocada.
  5. Impacto: aplastar al caer, cuchillada rápida (se echa atrás y corta) y asentamiento con respiración al final.
El golpe de la caída queda en CAIDA_T (lo usa el código del juego para el polvo y el temblor) y el del cuchillo atrapado en AGARRE_T.

Uso:  python tools/autor_rocket_salida.py            (reconvierte las dos películas y escribe los clips)
Escribe en personajes/rocket/Skills/Ulti/Animation/: ulti_salida_chara.json y ulti_entrada_hoyo.json
"""
import json
import math
import os
import subprocess
import sys
import tempfile

import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
sys.path.insert(0, AQUI)
import emote_vida  # noqa: E402

FILMS = r'F:\Modrinth app\profiles\bbs cml 3.0\saves\Calfigts\bbs\films\CalFight\Rocket\Ulti'
SALIDA = os.path.join(FILMS, 'Animacionserversalida.dat')
ENTRADA = os.path.join(FILMS, 'Animacionserverentrada.dat')
DEST = os.path.join(RAIZ, 'personajes', 'rocket', 'Skills', 'Ulti', 'Animation')

LARGO = 2.4                    # duración del clip nuevo (s)
CAIDA_T = 1.34                 # aterriza (polvo, temblor)
AGARRE_T = 1.30                # el cuchillo llega a la mano IZQUIERDA
PASE_T = 1.46                  # lo lanza a la derecha
MANO_T = 1.60                  # la derecha lo recibe (desde aquí está en su mano de siempre)


def convertir(dat, replay):
    with tempfile.NamedTemporaryFile(suffix='.json', delete=False) as tf:
        tmp = tf.name
    try:
        subprocess.run([sys.executable, os.path.join(AQUI, 'bbs_a_clip.py'), dat, tmp, 'once', 'replay=%d' % replay, 'avance', '--sin-suelo'],
                       check=True, stdout=subprocess.DEVNULL)
        with open(tmp, encoding='utf-8') as f:
            return json.load(f)
    finally:
        os.unlink(tmp)


def curva(pts, t):
    """keyframes [(t, v), ...] con suavizado (smoothstep) entre cada par; antes y después se mantiene el valor."""
    ts = [p[0] for p in pts]
    vs = [p[1] for p in pts]
    out = np.empty_like(t)
    for i, x in enumerate(t):
        if x <= ts[0]:
            out[i] = vs[0]
        elif x >= ts[-1]:
            out[i] = vs[-1]
        else:
            k = int(np.searchsorted(ts, x) - 1)
            u = (x - ts[k]) / (ts[k + 1] - ts[k])
            u = u * u * (3 - 2 * u)
            out[i] = vs[k] + (vs[k + 1] - vs[k]) * u
    return out


def pulso(t, a, b, c):
    """campana suave: 0 en a, 1 en b, 0 en c."""
    return np.where(t < b, curva([(a, 0), (b, 1)], t), curva([(b, 1), (c, 0)], t))


def salida():
    base = convertir(SALIDA, 0)
    ch = base['channels']
    S = np.array(base['samples'], dtype=float)
    tb = S[:, 0]
    # reloj: tiempo nuevo -> tiempo de la película
    nuevo = [0.0, 0.78, 1.34, 1.42, LARGO]
    viejo = [0.0, 0.90, 1.40, 1.46, 1.46 + (LARGO - 1.42) * 0.55]
    n = int(round(LARGO * 60)) + 1
    t = np.arange(n) / 60.0
    b = np.interp(t, nuevo, viejo)

    def de_base(c):
        i = ch.index(c)
        v = np.interp(b, tb, S[:, 1 + i])
        # los giros de vuelta entera (ix/iz = ±π) no se interpolan: se toma el más cercano
        if c in ('ix', 'iz'):
            v = S[np.clip(np.searchsorted(tb, b), 0, len(tb) - 1), 1 + i]
        return v

    cols = {c: de_base(c) for c in ch}

    # --- altura: asoma, se encoge, sale disparada por encima del borde, cae con peso ---
    cols['by'] = curva([(0, -35), (0.50, -35), (0.72, -27.5), (0.80, -27.5), (0.86, -30.5),
                        (0.98, 11), (1.06, 22), (1.16, 24), (1.26, 12), (CAIDA_T, 0), (CAIDA_T + 0.05, -4.5),
                        (CAIDA_T + 0.17, 0.8), (CAIDA_T + 0.30, 0), (LARGO, 0)], t)
    # mientras sube de lado el cuerpo se va a donde terminaba la película (bx/bz ya vienen del reloj nuevo)
    # --- anticipación: brazos atrás y torso encogido justo antes del salto ---
    antic = pulso(t, 0.70, 0.86, 0.95)
    cols['alx'] += 0.9 * antic
    cols['arx'] += 0.9 * antic
    cols['alz'] += 0.35 * antic
    cols['arz'] -= 0.35 * antic
    cols['tx'] += 0.28 * antic
    cols['hx'] -= 0.20 * antic
    # --- asomarse: la cabeza mira alrededor mientras sube despacio ---
    asoma = pulso(t, 0.52, 0.70, 0.84)
    cols['hy'] += 0.45 * np.sin(np.clip((t - 0.55) / 0.3, 0, 1) * math.pi * 1.5) * asoma
    # --- piernas: zancada en el aire, encogidas al subir, abiertas para caer, estocada al aterrizar ---
    cols['llx'] = curva([(0, 0), (0.84, 0.25), (1.00, 0.9), (1.18, -0.9), (1.30, -1.15), (CAIDA_T, -0.8), (CAIDA_T + 0.12, -0.62), (LARGO, -0.62)], t)
    cols['lrx'] = curva([(0, 0), (0.84, 0.25), (1.00, 0.8), (1.18, 0.55), (1.30, 0.75), (CAIDA_T, 0.62), (CAIDA_T + 0.12, 0.5), (LARGO, 0.5)], t)
    cols['llz'] = curva([(0, 0), (1.1, 0.05), (1.26, 0.22), (CAIDA_T + 0.1, 0.12), (LARGO, 0.1)], t)
    cols['lrz'] = curva([(0, 0), (1.1, -0.05), (1.26, -0.22), (CAIDA_T + 0.1, -0.12), (LARGO, -0.1)], t)
    # --- impacto al caer: el torso se dobla hacia adelante y los brazos rebotan ---
    imp = pulso(t, CAIDA_T - 0.03, CAIDA_T + 0.06, CAIDA_T + 0.24)
    cols['tx'] += 0.30 * imp
    cols['hx'] += 0.18 * imp
    cols['alx'] += 0.35 * imp
    cols['arx'] += 0.35 * imp
    # --- el cuchillo cae en la mano IZQUIERDA (AGARRE_T), lo lanza a la derecha (PASE_T) y la derecha lo recibe (MANO_T) y corta ---
    cols['alx'] += curva([(1.28, 0), (1.34, -0.35), (1.46, -0.9), (1.60, 0.4), (1.85, 1.0), (LARGO, 1.0)], t)
    cols['alz'] += curva([(1.40, 0), (1.50, 0.7), (1.70, 0.2), (LARGO, 0.2)], t)
    cols['arx'] += curva([(1.38, 0), (1.58, -1.9), (1.66, -2.1), (1.78, -0.6), (1.95, -0.35), (LARGO, -0.35)], t)
    cols['ary'] += curva([(1.50, 0), (1.62, 0.35), (1.76, -0.3), (LARGO, -0.1)], t)
    cols['ty'] += curva([(1.38, 0), (1.52, 0.45), (1.70, -0.6), (1.95, -0.2), (LARGO, -0.2)], t)
    cols['tz'] += curva([(1.40, 0), (1.52, 0.08), (1.70, -0.14), (LARGO, -0.08)], t)
    cols['hy'] += curva([(1.40, 0), (1.55, -0.15), (1.72, 0.35), (LARGO, 0.2)], t)
    # --- asentarse: respira y el cuerpo se balancea muy poco ---
    asent = curva([(1.80, 0), (2.10, 1)], t)
    resp = np.sin((t - 1.8) * 5.2) * asent
    cols['tx'] += 0.028 * resp
    cols['alx'] += 0.04 * resp
    cols['arx'] -= 0.03 * resp
    cols['hx'] -= 0.02 * resp
    cols['bz'] += 0.0

    clip = {'length': round(LARGO, 4), 'loop': False, 'contacts': [], 'channels': ch,
            'samples': [[round(float(t[i]), 4)] + [round(float(cols[c][i]), 4) for c in ch] for i in range(n)]}
    # ojos: los tiempos pasan por el mismo reloj (inverso)
    ojos = {}
    for hueso, filas in (base.get('eyes') or {}).items():
        nf = []
        for fila in filas:
            tn = float(np.interp(fila[0], viejo, nuevo))
            if fila[0] > viejo[-1]:
                continue
            nf.append([round(tn, 4)] + fila[1:])
        ojos[hueso] = nf
    # los ojos duran hasta el final del clip nuevo
    for hueso, nf in ojos.items():
        if nf and nf[-1][0] < LARGO:
            ultima = list(nf[-1]); ultima[0] = round(LARGO, 4); nf.append(ultima)
    clip['eyes'] = ojos
    clip, _ = emote_vida.cerrar_bucle(clip)
    return clip


def entrada():
    clip = convertir(ENTRADA, 0)
    # Rocket cae al agujero: se queda en lo último y tapa al desaparecer (el juego lo oculta al llegar al fondo)
    return clip


def guardar(nombre, clip):
    os.makedirs(DEST, exist_ok=True)
    ruta = os.path.join(DEST, nombre + '.json')
    with open(ruta, 'w', encoding='utf-8') as f:
        json.dump(clip, f, separators=(',', ':'))
    print('ok', ruta, 'largo', clip['length'], 'cuadros', len(clip['samples']))


def main():
    guardar('ulti_salida_chara', salida())
    guardar('ulti_entrada_hoyo', entrada())


if __name__ == '__main__':
    main()
