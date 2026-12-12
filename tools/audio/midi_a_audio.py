# -*- coding: utf-8 -*-
"""Convierte uno o varios .mid en un audio .ogg (sintetizador propio, sin paquetes extra: numpy + ffmpeg).

Uso:  python tools/audio/midi_a_audio.py <salida.ogg> <a.mid> [b.mid ...] [--vueltas N] [--vol 0.9]

Cada pista suena según su nombre o canal (estilo chiptune, combina con un juego de bloques):
  · batería (canal 10 o pista "drum")     bombo, caja, platillos y toms sintetizados
  · bajo ("bass")                         triángulo con un poco de onda cuadrada
  · voz ("voice" / "vocal" / "voz")       voz "aah" con formantes y vibrato (canta la melodía)
  · melodía ("melody" / "lead")           onda cuadrada con pulso del 25 %
  · resto (acompañamiento, pads)          diente de sierra suave con envolvente de pluck
--vueltas repite la canción N veces seguidas (para emotes en bucle no hace falta: el juego la repite).
"""
import os
import struct
import subprocess
import sys
import tempfile
import wave

import numpy as np

SR = 44100


# ------------------------------------------------------------------ lectura MIDI (formato 0 y 1)
def _vlq(b, i):
    v = 0
    while True:
        c = b[i]; i += 1
        v = (v << 7) | (c & 0x7F)
        if not c & 0x80:
            return v, i


def leer_midi(ruta):
    b = open(ruta, 'rb').read()
    assert b[:4] == b'MThd', 'no es un MIDI'
    hl = struct.unpack('>I', b[4:8])[0]
    _fmt, ntr, div = struct.unpack('>HHH', b[8:14])
    i = 8 + hl
    tempos = [(0, 500000)]
    pistas = []
    for _ in range(ntr):
        while b[i:i + 4] != b'MTrk':
            i += 1
        ln = struct.unpack('>I', b[i + 4:i + 8])[0]
        j, fin = i + 8, i + 8 + ln
        t, status, nombre, notas, abiertas, canal = 0, 0, '', [], {}, None
        while j < fin:
            d, j = _vlq(b, j); t += d
            c = b[j]
            if c == 0xFF:
                tipo = b[j + 1]; l, k = _vlq(b, j + 2); dato = b[k:k + l]; j = k + l
                if tipo == 0x03: nombre = dato.decode('latin1', 'ignore')
                elif tipo == 0x51: tempos.append((t, int.from_bytes(dato, 'big')))
                continue
            if c in (0xF0, 0xF7):
                l, k = _vlq(b, j + 1); j = k + l; continue
            if c & 0x80:
                status = c; j += 1
            ev, ch = status & 0xF0, status & 0x0F
            if ev in (0xC0, 0xD0):
                j += 1; continue
            p1, p2 = b[j], b[j + 1]; j += 2
            if ev == 0x90 and p2 > 0:
                abiertas.setdefault((ch, p1), []).append((t, p2)); canal = ch
            elif ev in (0x80, 0x90):
                lst = abiertas.get((ch, p1))
                if lst:
                    t0, vel = lst.pop(0); notas.append((t0, t, p1, vel, ch))
        pistas.append({'nombre': nombre, 'notas': notas, 'canal': canal})
        i = fin
    tempos.sort()

    def seg(tk):   # ticks -> segundos con cambios de tempo
        s, ult_t, ult_us = 0.0, 0, 500000
        for tt, us in tempos:
            if tt >= tk: break
            s += (tt - ult_t) * ult_us / div / 1e6; ult_t, ult_us = tt, us
        return s + (tk - ult_t) * ult_us / div / 1e6
    for p in pistas:
        p['notas'] = [(seg(a), seg(z), n, v, ch) for a, z, n, v, ch in p['notas']]
    return pistas


# ------------------------------------------------------------------ instrumentos
def hz(n): return 440.0 * 2 ** ((n - 69) / 12)


def env(n, a=.005, d=.08, s=.6, r=.08, dur=None):
    t = np.arange(n) / SR
    e = np.where(t < a, t / max(a, 1e-4), s + (1 - s) * np.exp(-(t - a) / max(d, 1e-4)))
    if dur is not None:
        rel = t > dur
        e = np.where(rel, e * np.exp(-(t - dur) / max(r, 1e-4)), e)
    return e


def fase(f, n, vib=0.0, vib_hz=5.5, retardo=.18):
    t = np.arange(n) / SR
    v = 1 + vib * np.sin(2 * np.pi * vib_hz * t) * np.clip((t - retardo) / .25, 0, 1)
    return np.cumsum(f * v / SR)


def inst_cuadrada(f, dur, vel):
    n = int((dur + .12) * SR); ph = fase(f, n, .006) % 1
    return np.where(ph < .25, 1.0, -1.0) * .22 * env(n, .004, .12, .55, .07, dur) * vel


def inst_sierra(f, dur, vel):
    n = int((dur + .25) * SR); ph = fase(f, n) % 1
    x = (2 * ph - 1) + .5 * (2 * ((ph * 2.003) % 1) - 1)
    x = np.convolve(x, np.ones(6) / 6, 'same')   # un poco más suave
    return x * .12 * env(n, .006, .25, .35, .18, dur) * vel


def inst_bajo(f, dur, vel):
    n = int((dur + .1) * SR); ph = fase(f, n) % 1
    tri = 4 * np.abs(ph - .5) - 1
    return (tri * .8 + np.where(ph < .5, .2, -.2)) * .34 * env(n, .004, .2, .7, .06, dur) * vel


def inst_voz(f, dur, vel):
    """Voz "aah": pulso glotal (sierra) por tres formantes resonantes, con vibrato y un poco de aire."""
    n = int((dur + .2) * SR); ph = fase(f, n, .012, 5.2, .15) % 1
    src = (2 * ph - 1) + np.random.default_rng(int(f)).normal(0, .04, n)
    out = np.zeros(n)
    for fc, bw, g in ((800, 80, 1.0), (1150, 90, .5), (2900, 120, .25)):   # formantes de la "a"
        r = np.exp(-np.pi * bw / SR); w = 2 * np.pi * fc / SR
        a1, a2 = -2 * r * np.cos(w), r * r
        y = np.zeros(n); y1 = y2 = 0.0
        x = src * (1 - r)
        for k in range(n):   # filtro de dos polos (resonador)
            y0 = x[k] - a1 * y1 - a2 * y2; y[k] = y0; y2, y1 = y1, y0
        out += g * y
    out /= (np.max(np.abs(out)) + 1e-9)
    return out * .30 * env(n, .04, .3, .85, .14, dur) * vel


def bateria(nota, vel):
    rng = np.random.default_rng(nota)
    if nota in (35, 36):   # bombo
        n = int(.35 * SR); t = np.arange(n) / SR
        f = 45 + 110 * np.exp(-t * 30)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) * .9 * vel
    if nota in (38, 40, 37, 39):   # caja / palmas
        n = int(.22 * SR); t = np.arange(n) / SR
        ruido = rng.normal(0, 1, n); ruido = ruido - np.convolve(ruido, np.ones(3) / 3, 'same')
        return (ruido * .5 * np.exp(-t * 18) + np.sin(2 * np.pi * 190 * t) * .4 * np.exp(-t * 25)) * .7 * vel
    if nota in (42, 44, 46):   # platillo cerrado / abierto
        n = int((.35 if nota == 46 else .07) * SR); t = np.arange(n) / SR
        ruido = rng.normal(0, 1, n); ruido = np.diff(np.concatenate([[0], ruido]))
        return ruido * .18 * np.exp(-t * (8 if nota == 46 else 60)) * vel
    if nota in (49, 51, 52, 55, 57, 59):   # crash / ride
        n = int(.9 * SR); t = np.arange(n) / SR
        ruido = np.diff(np.concatenate([[0], rng.normal(0, 1, n)]))
        return ruido * .16 * np.exp(-t * 4) * vel
    n = int(.3 * SR); t = np.arange(n) / SR   # toms
    f = hz(nota) * .5 * (1 + .5 * np.exp(-t * 20))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 10) * .5 * vel


def tipo_de(p):
    nm = p['nombre'].lower()
    if p['canal'] == 9 or 'drum' in nm or 'bater' in nm or 'perc' in nm: return 'bateria'
    if 'bass' in nm or 'bajo' in nm: return 'bajo'
    if 'voice' in nm or 'vocal' in nm or 'voz' in nm: return 'voz'
    if 'melod' in nm or 'lead' in nm: return 'cuadrada'
    return 'sierra'


INST = {'cuadrada': inst_cuadrada, 'sierra': inst_sierra, 'bajo': inst_bajo, 'voz': inst_voz}
VOL = {'bateria': .9, 'bajo': .85, 'voz': 1.0, 'cuadrada': .55, 'sierra': .6}


def render(pistas):
    fin = max((z for p in pistas for _, z, *_r in p['notas']), default=1) + 1.0
    mix = np.zeros((int(fin * SR) + SR, 2))
    for p in pistas:
        tp = tipo_de(p)
        pan = {'bateria': 0, 'bajo': 0, 'voz': 0, 'cuadrada': -.25, 'sierra': .3}[tp]
        gL, gR = np.sqrt(.5 * (1 - pan)), np.sqrt(.5 * (1 + pan))
        for a, z, nota, vel, _ch in p['notas']:
            v = (vel / 127) ** 1.2 * VOL[tp]
            x = bateria(nota, v) if tp == 'bateria' else INST[tp](hz(nota), max(.05, z - a), v)
            i0 = int(a * SR); i1 = min(len(mix), i0 + len(x)); x = x[:i1 - i0]
            mix[i0:i1, 0] += x * gL; mix[i0:i1, 1] += x * gR
    # eco corto (sala pequeña) y compresión suave
    d = int(.11 * SR); mix[d:] += mix[:-d] * .18
    mix = np.tanh(mix * 1.3) / np.tanh(1.3)
    ult = np.nonzero(np.abs(mix).max(axis=1) > 1e-3)[0]
    if len(ult): mix = mix[:ult[-1] + int(.3 * SR)]
    return mix


def main():
    args = sys.argv[1:]
    vueltas = int(args[args.index('--vueltas') + 1]) if '--vueltas' in args else 1
    vol = float(args[args.index('--vol') + 1]) if '--vol' in args else .9
    libres = [a for i, a in enumerate(args) if not a.startswith('--') and (i == 0 or args[i - 1] not in ('--vueltas', '--vol'))]
    salida, mids = libres[0], libres[1:]
    pistas = [p for m in mids for p in leer_midi(m) if p['notas']]
    mix = render(pistas)
    if vueltas > 1: mix = np.concatenate([mix] * vueltas)
    mix = mix / (np.abs(mix).max() + 1e-9) * vol
    tmp = os.path.join(tempfile.gettempdir(), 'midi_a_audio.wav')
    with wave.open(tmp, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((mix * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-c:a', 'libvorbis', '-q:a', '5', salida], check=True)
    os.remove(tmp)
    print('audio: %s  %.1f s  pistas: %s' % (salida, len(mix) / SR, ', '.join('%s=%s' % (p['nombre'] or '?', tipo_de(p)) for p in pistas)))


if __name__ == '__main__':
    main()
