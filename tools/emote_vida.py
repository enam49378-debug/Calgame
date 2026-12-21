"""Le da VIDA a un emote exacto de BBS (animacion.json) sin tocar la película: acento, retraso y aplastar/estirar.

Uso normal (recomendado):  python tools/emote_rapido.py <Nombre> --vivo [fuerza]     (reconvierte de BBS y aplica; lo recuerda)
Suelto:                     python tools/emote_vida.py <carpeta del emote | animacion.json> [fuerza]
  fuerza: 1 = normal, .5 = suave, 1.5 = mucho. Para quitarla o cambiarla: volver a correr emote_rapido (--vivo 0 la quita).

Los clips exactos se reproducen sin los "extras" del juego (aplastar/estirar, estirón al moverse rápido), por eso un baile
hecho en BBS se puede ver más rígido que en la referencia. Esto agrega, sobre las MISMAS poses:
  1. Acento: cada giro se aleja un poco más de su promedio cercano (0.3 s) -> las poses "pegan" y el movimiento rápido
     se nota más, pero la pose media no cambia (los pies no se van, los brazos no cruzan el cuerpo).
  2. Retraso (follow-through): la cabeza y los brazos siguen el giro del cuerpo con un pequeño atraso.
  3. Aplastar y estirar: al subir o bajar rápido el cuerpo se estira; al llegar abajo (cada paso, cada golpe de ritmo) se
     aplasta. Los pies quedan en el suelo (se compensa la altura del cuerpo).
Se aplica siempre sobre la conversión limpia de BBS (el clip queda marcado con "vivo": fuerza; no se aplica dos veces).
"""
import json
import os
import sys

import numpy as np

ROT = ['ix', 'iy', 'iz', 'tx', 'ty', 'tz', 'hx', 'hy', 'hz', 'alx', 'aly', 'alz', 'arx', 'ary', 'arz', 'llx', 'lly', 'llz', 'lrx', 'lry', 'lrz']
PIERNAS = {'llx', 'lly', 'llz', 'lrx', 'lry', 'lrz'}


def suave(x, n, bucle):
    """promedio centrado de n muestras (envuelve si el clip es en bucle)."""
    if n <= 1: return x.copy()
    k = np.ones(n) / n
    if bucle:
        p = n // 2 + 1
        return np.convolve(np.concatenate([x[-p:], x, x[:p]]), k, 'same')[p:-p]
    return np.convolve(np.pad(x, n // 2, mode='edge'), k, 'valid')[:len(x)]


def atraso(x, n, bucle):
    if n <= 0: return x.copy()
    return np.concatenate([x[-n:], x[:-n]]) if bucle else np.concatenate([np.full(n, x[0]), x[:-n]])


def cerrar_bucle(clip, seg=.15):
    """Emotes en bucle: si la última pose de la película no coincide con la primera, el salto se reparte suave en los
    últimos `seg` segundos (los giros de vuelta entera no cuentan como salto). Devuelve (clip, salto máximo que había)."""
    if not clip.get('loop') or len(clip['samples']) < 4: return clip, 0.0
    S = np.array(clip['samples'], dtype=float); t = S[:, 0]
    d = S[0, 1:] - S[-1, 1:]
    for i, n in enumerate(clip['channels']):
        if n in ROT: d[i] -= 2 * np.pi * np.round(d[i] / (2 * np.pi))
    salto = float(np.abs(d).max())
    if salto < 1e-3: return clip, salto
    u = np.clip((t - (t[-1] - seg)) / seg, 0, 1); u = u * u * (3 - 2 * u)
    S[:, 1:] += u[:, None] * d[None, :]
    clip = dict(clip); clip['samples'] = [[round(float(r[0]), 4)] + [round(float(x), 4) for x in r[1:]] for r in S]
    return clip, salto


def aplicar(clip, fuerza=1.0):
    ch = list(clip['channels']); S = np.array(clip['samples'], dtype=float); t = S[:, 0]
    dt = float(np.median(np.diff(t))) if len(t) > 1 else 1 / 60
    bucle = bool(clip.get('loop'))
    col = lambda n: S[:, ch.index(n) + 1] if n in ch else None

    def poner(n, v, defecto=0.0):
        if n not in ch:
            ch.append(n); S_ext = np.full((len(S), 1), defecto)
            nonlocal_S[0] = np.hstack([nonlocal_S[0], S_ext])
        nonlocal_S[0][:, ch.index(n) + 1] = v
    nonlocal_S = [S]

    w = max(3, int(round(.3 / dt)) | 1)
    # 1) acento
    for n in ROT:
        x = col(n)
        if x is None: continue
        k = .28 * fuerza * (.5 if n in PIERNAS else 1)
        poner(n, x + k * (x - suave(x, w, bucle)))
    S = nonlocal_S[0]
    # 2) retraso de cabeza y brazos respecto del giro del cuerpo (tronco + cuerpo entero)
    lag = max(1, int(round(.07 / dt)))
    for eje in 'xyz':
        cuerpo = sum(c for c in (col('i' + eje), col('t' + eje)) if c is not None)
        if not isinstance(cuerpo, np.ndarray): continue
        d = np.clip(atraso(cuerpo, lag, bucle) - cuerpo, -.4, .4)      # con giros grandes del cuerpo (volteretas) el retraso no se dispara
        if col('h' + eje) is not None: poner('h' + eje, col('h' + eje) + .45 * fuerza * d)
        for b in ('al', 'ar'):
            if col(b + eje) is not None: poner(b + eje, col(b + eje) + .25 * fuerza * d)
        S = nonlocal_S[0]
    # 3) aplastar y estirar con la velocidad y la aceleración vertical del cuerpo
    by = col('by')
    if by is not None:
        v = np.gradient(suave(by, 3, bucle), dt); a = np.gradient(suave(v, 5, bucle), dt)
        estira = np.minimum(.08, np.abs(v) / 600)
        aplasta = np.minimum(.09, np.maximum(0, a) / 6000)
        sq = suave((aplasta - estira) * fuerza, max(3, int(round(.05 / dt)) | 1), bucle)
        poner('bsy', 1 - sq, 1.0); poner('bsx', 1 + .5 * sq, 1.0); poner('bsz', 1 + .5 * sq, 1.0)
        poner('by', by - 16 * sq)                                    # los pies quedan donde estaban
    S = nonlocal_S[0]
    clip = dict(clip)
    clip['channels'] = ch
    clip['samples'] = [[round(float(t_), 4)] + [round(float(x), 4) for x in fila[1:]] for t_, fila in zip(t, S)]
    clip['vivo'] = round(fuerza, 3)
    return clip


def main():
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    if not a: print(__doc__); sys.exit(1)
    ruta = a[0] if a[0].endswith('.json') else os.path.join(a[0], 'animacion.json')
    fuerza = float(a[1].split('=')[-1]) if len(a) > 1 else 1.0
    clip = json.load(open(ruta, encoding='utf-8'))
    if clip.get('vivo'): sys.exit('Este clip ya tiene vida (%s). Para cambiarla: python tools/emote_rapido.py <Nombre> --vivo %s' % (clip['vivo'], fuerza))
    if fuerza <= 0: print('fuerza 0: sin cambios'); return
    json.dump(aplicar(clip, fuerza), open(ruta, 'w', encoding='utf-8'), separators=(',', ':'), ensure_ascii=False)
    print('vida %.2f -> %s' % (fuerza, ruta))


if __name__ == '__main__':
    main()
