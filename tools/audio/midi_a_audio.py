# -*- coding: utf-8 -*-
"""Convierte uno o varios .mid en un audio .ogg (sintetizador propio, sin paquetes extra: numpy + ffmpeg).

Uso:  python tools/audio/midi_a_audio.py <salida.ogg> <a.mid> [b.mid ...] [--vueltas N] [--vol 0.9] [--estilo reggaeton] [--bucle S]

Cada pista suena según su nombre o canal (estilo chiptune, combina con un juego de bloques):
  · batería (canal 10 o pista "drum")     bombo, caja, platillos y toms sintetizados
  · bajo ("bass")                         triángulo con un poco de onda cuadrada
  · voz ("voice" / "vocal" / "voz")       voz "aah" con formantes y vibrato (canta la melodía)
  · melodía ("melody" / "lead")           onda cuadrada con pulso del 25 %
  · resto (acompañamiento, pads)          diente de sierra suave con envolvente de pluck
--vueltas repite la canción N veces seguidas (para emotes en bucle no hace falta: el juego la repite).
--bucle S   deja el audio de S segundos exactos y lo que sobra al final (colas de notas) se suma al principio:
            al repetirse no hay corte ni silencio (emote_rapido lo usa solo con el largo del emote).
--estilo reggaeton   mismas notas, otros instrumentos (urbano):
  · batería: bombo 808 con golpe, caja "tak" del dembow (cuerpo + chasquido + palma), hi-hat metálico
  · bajo: 808 (seno grave con un poco de saturación, sustenido)
  · melodía: pluck brillante (armónicos que se apagan rápido, como sinte de reggaetón)
  · acompañamiento: acordes pluck suaves, abiertos en estéreo
  · todo lo melódico "respira" con el bombo (sidechain) y lleva una sala corta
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


# ---------- estilo reggaeton (mismas notas, sonido urbano) ----------
def _pluck(f, dur, vel, brillo, apagado, arm=14, det=0.0, sus=.0):
    """pluck aditivo: cada armónico se apaga más rápido que el anterior (como un filtro que se cierra)."""
    n = int((dur + .35) * SR); t = np.arange(n) / SR
    x = np.zeros(n)
    for k in range(1, arm + 1):
        if f * k > 15000: break
        a = (1 / k ** brillo) * np.exp(-t * apagado * (1 + .55 * (k - 1)))
        x += a * np.sin(2 * np.pi * f * k * t * (1 + det * (k % 2 * 2 - 1)))
    cuerpo = np.where(t < dur, 1.0, np.exp(-(t - dur) / .07))
    x = x * (1 - sus + sus * cuerpo)
    x *= np.clip(t / .003, 0, 1) * cuerpo
    return x * vel


def rg_melodia(f, dur, vel):
    return _pluck(f, dur, vel, .85, 3.2, 18, sus=.35) * .3


def rg_acordes(f, dur, vel):
    return (_pluck(f, dur, vel, 1.05, 5.0, 12, .0015) + _pluck(f * 1.003, dur, vel, 1.05, 5.0, 12)) * .075


def rg_bajo(f, dur, vel):
    while f > 110: f /= 2                                            # 808: siempre en la zona grave
    n = int((dur + .12) * SR); t = np.arange(n) / SR
    fi = f * (1 + .5 * np.exp(-t * 60))                              # pequeño golpe de tono al inicio
    x = np.sin(2 * np.pi * np.cumsum(fi) / SR)
    x = np.tanh(x * 1.8) / np.tanh(1.8)                              # saturación: se oye en parlantes chicos
    e = np.clip(t / .004, 0, 1) * np.where(t < dur, .75 + .25 * np.exp(-t * 6), .75 * np.exp(-(t - dur) / .05))
    return x * e * .5 * vel


def rg_bateria(nota, vel):
    rng = np.random.default_rng(nota * 7 + int(vel * 100))
    if nota in (35, 36):                                             # bombo 808 con golpe
        n = int(.45 * SR); t = np.arange(n) / SR
        f = 48 + 140 * np.exp(-t * 38)
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)
        click = rng.normal(0, 1, n) * np.exp(-t * 400) * .35
        return np.tanh((x + click) * 1.6) * .95 * vel
    if nota in (38, 40, 37, 39):                                     # caja del dembow: "tak" seco
        n = int(.2 * SR); t = np.arange(n) / SR
        r = rng.normal(0, 1, n); r = r - np.convolve(r, np.ones(4) / 4, 'same')
        cuerpo = (np.sin(2 * np.pi * 235 * t) + .5 * np.sin(2 * np.pi * 340 * t)) * np.exp(-t * 32)
        palma = sum(np.where(t >= d, 1, 0) * np.exp(-np.maximum(0, t - d) * (95 if d < .02 else 30)) for d in (0, .009, .018))
        return (cuerpo * .5 + r * .85 * palma / 2) * .75 * vel
    if nota in (42, 44, 46):                                         # hi-hat metálico
        largo = .28 if nota == 46 else .055
        n = int(largo * SR); t = np.arange(n) / SR
        m = sum(np.sign(np.sin(2 * np.pi * fr * t)) for fr in (205.3, 304.4, 369.6, 522.7, 540, 800))
        m = np.diff(np.concatenate([[0], m + rng.normal(0, 1.5, n)]))
        return m * .17 * np.exp(-t * (9 if nota == 46 else 75)) * vel
    return bateria(nota, vel)


ESTILOS = {
    'reggaeton': {'inst': {'cuadrada': rg_melodia, 'sierra': rg_acordes, 'bajo': rg_bajo, 'voz': inst_voz}, 'bateria': rg_bateria,
                  'vol': {'bateria': .75, 'bajo': .55, 'voz': 1.0, 'cuadrada': 2.4, 'sierra': 2.6},
                  'pan': {'bateria': 0, 'bajo': 0, 'voz': 0, 'cuadrada': -.1, 'sierra': .35}, 'sidechain': .45, 'eco': .1},
}


def tipo_de(p):
    nm = p['nombre'].lower()
    if p['canal'] == 9 or 'drum' in nm or 'bater' in nm or 'perc' in nm: return 'bateria'
    if 'bass' in nm or 'bajo' in nm: return 'bajo'
    if 'voice' in nm or 'vocal' in nm or 'voz' in nm: return 'voz'
    if 'melod' in nm or 'lead' in nm: return 'cuadrada'
    return 'sierra'


INST = {'cuadrada': inst_cuadrada, 'sierra': inst_sierra, 'bajo': inst_bajo, 'voz': inst_voz}
VOL = {'bateria': .9, 'bajo': .85, 'voz': 1.0, 'cuadrada': .55, 'sierra': .6}


def render(pistas, estilo=None):
    E = ESTILOS.get(estilo) if estilo else None
    inst, bat = (E['inst'], E['bateria']) if E else (INST, bateria)
    vols = E['vol'] if E else VOL
    pans = E['pan'] if E else {'bateria': 0, 'bajo': 0, 'voz': 0, 'cuadrada': -.25, 'sierra': .3}
    fin = max((z for p in pistas for _, z, *_r in p['notas']), default=1) + 1.0
    N = int(fin * SR) + SR
    mix = np.zeros((N, 2)); melo = np.zeros((N, 2)); golpes = []
    for p in pistas:
        tp = tipo_de(p)
        pan = pans[tp]
        gL, gR = np.sqrt(.5 * (1 - pan)), np.sqrt(.5 * (1 + pan))
        dst = melo if (E and tp in ('cuadrada', 'sierra', 'voz')) else mix
        for a, z, nota, vel, _ch in p['notas']:
            v = (vel / 127) ** 1.2 * vols[tp]
            x = bat(nota, v) if tp == 'bateria' else inst[tp](hz(nota), max(.05, z - a), v)
            if tp == 'bateria' and nota in (35, 36): golpes.append(a)
            i0 = int(a * SR); i1 = min(N, i0 + len(x)); x = x[:i1 - i0]
            dst[i0:i1, 0] += x * gL; dst[i0:i1, 1] += x * gR
    if E:
        if golpes and E.get('sidechain'):                             # lo melódico baja un poco con cada bombo
            g = np.ones(N); t = np.arange(int(.25 * SR)) / SR; curva = 1 - E['sidechain'] * np.exp(-t / .07)
            for a in golpes:
                i0 = int(a * SR); i1 = min(N, i0 + len(curva)); g[i0:i1] = np.minimum(g[i0:i1], curva[:i1 - i0])
            melo *= g[:, None]
        for d_, k_ in ((.037, .22), (.061, .16), (.089, .1)):          # sala corta, un poco abierta
            d = int(d_ * SR); melo[d:, 0] += melo[:-d, 1] * k_; melo[d:, 1] += melo[:-d, 0] * k_
        mix += melo
        d = int(.11 * SR); mix[d:] += mix[:-d] * E['eco']
    else:
        # eco corto (sala pequeña) y compresión suave
        d = int(.11 * SR); mix[d:] += mix[:-d] * .18
    mix = np.tanh(mix * 1.3) / np.tanh(1.3)
    ult = np.nonzero(np.abs(mix).max(axis=1) > 1e-3)[0]
    if len(ult): mix = mix[:ult[-1] + int(.3 * SR)]
    return mix


def main():
    args = sys.argv[1:]
    vueltas = int(args[args.index('--vueltas') + 1]) if '--vueltas' in args else 1
    estilo = args[args.index('--estilo') + 1] if '--estilo' in args else None
    vol = float(args[args.index('--vol') + 1]) if '--vol' in args else (.8 if estilo else .9)
    bucle = float(args[args.index('--bucle') + 1]) if '--bucle' in args else 0
    if estilo and estilo not in ESTILOS: sys.exit('estilo desconocido: %s (hay: %s)' % (estilo, ', '.join(ESTILOS)))
    libres = [a for i, a in enumerate(args) if not a.startswith('--') and (i == 0 or args[i - 1] not in ('--vueltas', '--vol', '--estilo', '--bucle'))]
    salida, mids = libres[0], libres[1:]
    pistas = [p for m in mids for p in leer_midi(m) if p['notas']]
    mix = render(pistas, estilo)
    if bucle > 0:                                                    # largo exacto; la cola vuelve al principio
        L = int(round(bucle * SR))
        if len(mix) < L: mix = np.concatenate([mix, np.zeros((L - len(mix), 2))])
        cola = mix[L:]; mix = mix[:L].copy()
        while len(cola): k = min(len(cola), L); mix[:k] += cola[:k]; cola = cola[k:]
    if vueltas > 1: mix = np.concatenate([mix] * vueltas)
    mix = mix / (np.abs(mix).max() + 1e-9) * vol
    tmp = os.path.join(tempfile.gettempdir(), 'midi_a_audio.wav')
    with wave.open(tmp, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((mix * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-c:a', 'libvorbis', '-q:a', '5', salida], check=True)
    os.remove(tmp)
    print('audio: %s  %.2f s%s  pistas: %s' % (salida, len(mix) / SR, ('  estilo ' + estilo) if estilo else '', ', '.join('%s=%s' % (p['nombre'] or '?', tipo_de(p)) for p in pistas)))


if __name__ == '__main__':
    main()
