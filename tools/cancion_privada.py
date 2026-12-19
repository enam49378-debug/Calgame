# -*- coding: utf-8 -*-
"""Prepara la canción ORIGINAL de un emote en bucle para subirla a Firestore (solo Owner y Calsito): sin saltos al repetirse.

Uso:  python tools/cancion_privada.py <emote | pelicula.dat> [--clave dare] [--largo 23.5] [--ventana 10]
        [--base instrumental.mp3 --voz voz.mp3 [--fundido-voz 3] [--entrada-voz .3]]

Qué hace (la película de BBS debe tener UNA canción en la línea de tiempo):
  1. Toma el tramo exacto de la canción que suena en el emote (mismo segundo de inicio y volumen que en BBS: la sincronía
     con el baile no cambia).
  2. Mide el tempo con el BOMBO (toma un bombo real de la canción como plantilla y lo busca en todo el tramo: precisión de
     décimas de milisegundo). Un bucle de 23.5 s casi nunca cae en un número entero de golpes (aquí 46.2): al repetir, el
     último bombo y el primero quedaban a 0.62 s en vez de 0.51 s (un bache en el ritmo).
  3. Estira muy poco (sin cambiar el tono) los últimos --ventana segundos (10 por defecto) para que el final llegue justo a un
     golpe entero: ~1 % de tempo, casi no se nota. El baile y la música siguen empezando juntos; al final del bucle la música
     va unos 0.1 s atrás del baile y se reajusta sola al repetir.
  4. En la unión mezcla (0.35 s) el final con la música que viene ANTES del inicio en la canción original, así la frase
     musical entra sola al volver a empezar. Nada de cortes ni clics.
  5. Deja el .ogg del largo exacto del emote en privado/canciones/<clave>.ogg (mono, bajo ~650 KB: es el máximo para Firestore).
Con --base y --voz (la canción ya separada en instrumental y voz, ambas del MISMO tramo del emote y del mismo largo):
  el instrumental sigue sin cortes por la unión y la voz se va apagando en los últimos --fundido-voz s (3 por defecto) y
  vuelve a entrar suave (--entrada-voz) al repetir: el final se siente como una transición, no como un corte.
Después, en el juego con la cuenta Owner: /cancion <clave> y elegir ese archivo.
"""
import json
import os
import subprocess
import sys
import tempfile
import wave

import numpy as np

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(RAIZ, 'tools'))
SR = 44100
XF = .35          # mezcla en la unión (s)
MAX_KB = 650


def leer_audio(ruta, sr=SR):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', ruta, '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).astype(np.float64)


def tempo(x, ini, fin):
    """(periodo, fase) de la cuadrícula de golpes entre los segundos ini y fin de la señal x (a SR)."""
    sr2, h = 11025, 11025 // 200
    seg = x[int(max(0, ini) * SR):int(fin * SR)]
    seg = seg[::SR // sr2][:len(seg) // (SR // sr2)]
    n = len(seg) // h * h
    env = np.sqrt((seg[:n].reshape(-1, h) ** 2).mean(1)) + 1e-4
    on = np.maximum(0, np.diff(np.log(env))); on -= on.mean()
    t = (np.arange(len(on)) + .5) / 200.0 + max(0, ini)

    def puntaje(p, nb=100):
        b = ((t % p) / p * nb).astype(int) % nb
        h_ = np.bincount(b, weights=on, minlength=nb)
        h_ = h_ + np.roll(h_, 1) * .5 + np.roll(h_, -1) * .5
        return h_.max(), int(h_.argmax()) / nb * p
    mejor = max(((puntaje(60 / b)[0], b) for b in np.arange(80, 170, .02)))
    fino = max(((puntaje(60 / b, 200)[0], b) for b in np.arange(mejor[1] - .06, mejor[1] + .06, .0004)))
    p = 60 / fino[1]
    return p, puntaje(p, 200)[1], fino[1]


def pasa_bajos(x, fc=140):
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); F[f > fc] = 0
    return np.fft.irfft(F, len(x))


def bombos(x, ini, fin, plantilla=None, umbral=.75):
    """tiempos (s) de los bombos entre ini y fin. Sin plantilla, la toma del bombo más fuerte de los primeros 2 s.
    Devuelve (tiempos, plantilla)."""
    i = lambda t: int(round(t * SR))
    xl = pasa_bajos(x[i(ini - 1):i(fin + 1)]); off = ini - 1
    if plantilla is None:
        a = i(1); k0 = np.abs(xl[a:a + i(2)]).argmax() + a
        plantilla = xl[k0 - i(.02):k0 + i(.12)]; plantilla = plantilla - plantilla.mean()
    n = len(plantilla)
    c = np.correlate(xl, plantilla, 'valid')
    en = np.sqrt(np.convolve(xl ** 2, np.ones(n), 'valid') * (plantilla ** 2).sum()) + 1e-9
    r = c / en; v = i(.2); pk = []
    for k in np.nonzero(r > umbral)[0]:
        if r[k] == r[max(0, k - v):k + v].max(): pk.append(off + (k + i(.02)) / SR)
    return np.array(pk), plantilla


def tempo_bombo(x, ini, fin):
    """(periodo, primer bombo) ajustando una recta a todos los bombos; None si no hay suficientes."""
    pk, _ = bombos(x, ini, fin)
    if len(pk) < 10: return None
    p0 = np.median(np.diff(pk)[np.diff(pk) < 1.0])
    idx = np.round((pk - pk[0]) / p0).astype(int)
    A = np.vstack([idx, np.ones_like(idx)]).T
    p, b = np.linalg.lstsq(A, pk, rcond=None)[0]
    if np.abs(pk - A @ [p, b]).max() > .006: return None
    return p, pk[0]


def a_wav(x, ruta):
    with wave.open(ruta, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())


def estirar(x, ratio):
    """cambia la duración sin cambiar el tono: ratio = largo_entrada / largo_salida (atempo)."""
    d = tempfile.mkdtemp()
    a, b = os.path.join(d, 'a.wav'), os.path.join(d, 'b.wav')
    a_wav(x, a)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', a, '-af', 'atempo=%.6f' % ratio, b], check=True)
    y = leer_audio(b)
    os.remove(a); os.remove(b); os.rmdir(d)
    return y


def armar(x, c0, L, W, p, Lc, previo=None):
    """Bucle de L s a partir de x desde el segundo c0: el final se estira (últimos W s) hasta caer en golpe entero (Lc) y,
    si hay `previo` (lo que suena justo antes del inicio), se mezcla en la unión."""
    i = lambda t: int(round(t * SR))
    if abs(L - Lc) < .004:
        cuerpo = x[i(c0):i(c0) + i(L)].copy()
    else:
        A = x[i(c0):i(c0 + L - W + .03)]                              # sin tocar (+30 ms de solape)
        B_src = x[i(c0 + L - W):i(c0 + Lc)]
        B = estirar(B_src, len(B_src) / SR / W)
        B = B[:i(W)] if len(B) >= i(W) else np.concatenate([B, np.zeros(i(W) - len(B))])
        cuerpo = np.zeros(i(L)); ini_b = i(L - W); ov = i(.03)
        cuerpo[:i(L - W)] = A[:i(L - W)]
        f = np.linspace(0, np.pi / 2, ov)                             # mezcla de 30 ms entre lo intacto y lo estirado
        cuerpo[ini_b:ini_b + ov] = A[i(L - W):i(L - W) + ov] * np.cos(f) + B[:ov] * np.sin(f)
        cuerpo[ini_b + ov:] = B[ov:i(W)]
    if previo is not None:
        k = i(XF); f = np.linspace(0, np.pi / 2, k)
        cuerpo[-k:] = cuerpo[-k:] * np.cos(f) + previo[-k:] * np.sin(f)
    return cuerpo[:i(L)]


def main():
    try: sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    except Exception: pass
    a = [v for v in sys.argv[1:] if not v.startswith('--')]
    def op(n, d=None):
        return sys.argv[sys.argv.index(n) + 1] if n in sys.argv else d
    if not a: print(__doc__); sys.exit(1)
    import emote_rapido as ER
    from bbsparse import load
    i = lambda t: int(round(t * SR))
    peli = a[0] if a[0].lower().endswith('.dat') else os.path.join(ER.BBS_EMOTES, a[0] + '.dat')
    slug = op('--clave') or ER.slug(os.path.splitext(os.path.basename(peli))[0])
    clips = [c for c in (load(peli)[0].get('camera') or []) if c.get('type') == 'bbs:audio' and c.get('audio') and c.get('enabled', 1)]
    if len(clips) != 1: sys.exit('La película debe tener UNA canción en BBS (tiene %d).' % len(clips))
    c = clips[0]
    ruta = os.path.join(ER.BBS_ASSETS, c['audio'].split(':', 1)[-1])
    corte, vol = c.get('offset', 0) / 20.0, float(c.get('volume', 1.0))
    if c.get('tick', 0) != 0: print('  AVISO: la canción no empieza en el tick 0 de la película; se usa igual como inicio del emote')
    L = float(op('--largo') or 0)
    if not L:
        j = os.path.join(RAIZ, 'emotes', slug, 'animacion.json')
        L = json.load(open(j, encoding='utf-8'))['length'] if os.path.isfile(j) else min(c.get('duration', 0) / 20.0, 60)
    W = min(float(op('--ventana', 10)), L / 2)
    f_base, f_voz = op('--base'), op('--voz')
    if bool(f_base) != bool(f_voz): sys.exit('Para separar voz e instrumental hacen falta las dos: --base <instrumental> --voz <voz>')
    print('canción: %s · inicio %.2f s · largo del bucle %.2f s' % (os.path.basename(ruta), corte, L))

    if f_base:
        # pistas separadas (voz / instrumental) del MISMO tramo del emote: empiezan en el inicio del baile (c0 = 0)
        base, voz = leer_audio(f_base) * vol, leer_audio(f_voz) * vol
        mix = base + voz[:len(base)] if len(voz) >= len(base) else base[:len(voz)] + voz
        if min(len(base), len(voz)) / SR < L - .02: sys.exit('Las pistas duran menos que el emote (%.2f s).' % (min(len(base), len(voz)) / SR))
        orig = leer_audio(ruta)[i(corte):i(corte) + i(L)] * vol
        n_ = min(len(orig), len(mix)); mejor = (-1, 0)
        for lag in range(-i(.2), i(.2) + 1, 4):
            A_ = orig[max(0, lag):n_ + min(0, lag)]; B_ = mix[max(0, -lag):n_ - max(0, lag)]
            r_ = (A_ * B_).sum() / np.sqrt((A_ * A_).sum() * (B_ * B_).sum() + 1e-12)
            if r_ > mejor[0]: mejor = (r_, lag)
        print('pistas separadas: encajan con la canción (r=%.3f, desfase %+.0f ms)' % (mejor[0], mejor[1] / SR * 1000))
        if mejor[0] < .9: sys.exit('Las pistas no parecen ser de ese tramo de la canción (r=%.2f).' % mejor[0])
        if abs(mejor[1]) > i(.004):                                   # compensar un desfase (p. ej. el que mete el mp3)
            sh = -mejor[1]
            base = np.roll(base, sh); voz = np.roll(voz, sh)
            if sh > 0: base[:sh] = 0; voz[:sh] = 0
            else: base[sh:] = 0; voz[sh:] = 0
        ganancia = min(np.sqrt((orig ** 2).mean() / (mix ** 2).mean()), .98 / max(np.abs(mix).max(), 1e-9))
        x_t = np.concatenate([np.zeros(i(1.5)), base])                # relleno: el análisis de bombos mira 1 s antes
        tb = tempo_bombo(x_t, 1.5, 1.5 + L)
    else:
        x = leer_audio(ruta) * vol
        tb = tempo_bombo(x, corte, corte + L)
    if tb: p = tb[0]; print('tempo por bombos: %.3f bpm (golpe cada %.5f s)' % (60 / p, p))
    else:
        if f_base: sys.exit('No encuentro bombos claros en el instrumental para medir el tempo.')
        p, _f, bpm = tempo(x, corte - 30, corte + L + 30); print('AVISO: sin bombos claros; tempo por energía general %.2f bpm (menos preciso)' % bpm)
    n = round(L / p); Lc = n * p
    print('%.3f golpes en el bucle -> se ajusta a %d (diferencia %.0f ms)' % (L / p, n, (L - Lc) * 1000))
    print('  final estirado: últimos %.0f s a %.2f %% de tempo (sin cambiar el tono)' % (W, (Lc - (L - W)) / W * 100 - 100))

    if f_base:
        fv, ev = float(op('--fundido-voz', 3.0)), float(op('--entrada-voz', .3))
        ciclo = 16 * p                                                # el ritmo se repite cada 16 golpes: ese compás hace de "lo anterior"
        if ciclo - XF < 0 or ciclo > L: ciclo = 4 * p
        cb = armar(base, 0, L, W, p, Lc, base[i(ciclo) - i(XF):i(ciclo)])
        cv = armar(voz, 0, L, W, p, Lc, None)
        u = np.clip((np.arange(len(cv)) / SR - (L - .1 - fv)) / fv, 0, 1)
        cv = cv * (.5 + .5 * np.cos(np.pi * u))                       # la voz se va apagando hacia el final
        cv[:i(ev)] *= np.sin(np.linspace(0, np.pi / 2, i(ev))) ** 2   # y vuelve a entrar suave al repetir
        cuerpo = (cb + cv) * ganancia
        print('voz: se apaga en los últimos %.1f s y entra en %.2f s al repetir; el instrumental sigue sin cortes' % (fv, ev))
        ref, ref_ini = np.concatenate([np.zeros(i(1.5)), base]), 1.5
    else:
        if corte - XF < 0 or corte + Lc > len(x) / SR: sys.exit('El tramo se sale de la canción.')
        cuerpo = armar(x, corte, L, W, p, Lc, x[i(corte) - i(XF):i(corte)])
        ref, ref_ini = x, corte

    # comprobación con el bombo real: el hueco entre el último bombo del bucle y el primero de la repetición debe ser un golpe
    dob = np.concatenate([cuerpo, cuerpo])
    if tb:
        pk0, plant = bombos(ref, ref_ini, ref_ini + 2)
        pk, _ = bombos(dob, L - 3, L + 3, plant)
        duro = ref[i(ref_ini):i(ref_ini) + i(L)]
        antes, _ = bombos(np.concatenate([duro, duro]), L - 3, L + 3, plant)
        def hueco(v):
            a_ = v[v < L]; b_ = v[v >= L]
            return (b_[0] - a_[-1]) * 1000 if len(a_) and len(b_) else float('nan')
        print('hueco entre bombos en la unión: %.0f ms (ideal %.0f ms · con corte duro era %.0f ms)' % (hueco(pk), p * 1000, hueco(antes)))

    destino = os.path.join(RAIZ, 'privado', 'canciones'); os.makedirs(destino, exist_ok=True)
    salida = os.path.join(destino, slug + '.ogg')
    tmp = os.path.join(tempfile.gettempdir(), 'cancion_privada.wav'); a_wav(cuerpo * min(1.0, .94 / max(np.abs(cuerpo).max(), 1e-9)), tmp)
    for q in (5, 4, 3, 2):
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-c:a', 'libvorbis', '-q:a', str(q), salida], check=True)
        kb = os.path.getsize(salida) / 1024
        if kb <= MAX_KB: break
    os.remove(tmp)
    print('OK -> %s  (%.1f s, %.0f KB, calidad q%d)\n  En el juego con la cuenta Owner: /cancion %s  y elige ese archivo.' % (salida, L, kb, q, slug))


if __name__ == '__main__':
    main()
