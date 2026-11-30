#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Convierte uno o dos archivos MIDI (.mid música + .mid vocales opcionales) a OGG/MP3
usando el SoundFont General MIDI de Windows (gm.dls) y FFmpeg, con soporte de loop perfecto.

Uso:
  python tools/midi_a_mp3.py <music.mid> <salida.ogg|mp3> [--vocals vocals.mid] [--loop-dur 23.8]
"""
from __future__ import annotations

import argparse
import math
import struct
import subprocess
import tempfile
import wave
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from scipy.signal import lfilter

DEFAULT_DLS = Path(r"C:\Windows\System32\drivers\gm.dls")
SR = 48000


@dataclass
class WaveSample:
    pcm: np.ndarray
    sr: int
    unity: int
    fine_cents: int
    attenuation_db: float
    loop_start: int | None
    loop_len: int | None


@dataclass
class Region:
    key_lo: int
    key_hi: int
    vel_lo: int
    vel_hi: int
    wave_idx: int
    unity: int | None
    fine_cents: int
    attenuation_db: float
    loop_start: int | None
    loop_len: int | None
    has_wsmp: bool


def _iter_chunks(buf: bytes, start: int, end: int):
    p = start
    while p + 8 <= end:
        cid, csz = struct.unpack_from("<4sI", buf, p)
        yield cid, p + 8, min(end, p + 8 + csz)
        p += 8 + csz + (csz & 1)


def _parse_wsmp(raw: bytes | None):
    if not raw or len(raw) < 20:
        return 60, 0, 0.0, None, None
    cb, unity, fine, latten, _opt, nloops = struct.unpack_from("<IHhiII", raw, 0)
    atten_db = latten / 655360.0
    lstart = llen = None
    if nloops > 0 and len(raw) >= cb + 16:
        _lcb, _ltype, ls, ll = struct.unpack_from("<IIII", raw, cb)
        if ll > 8:
            lstart, llen = ls, ll
    return unity, fine, atten_db, lstart, llen


def load_dls_bank(dls_path: Path = DEFAULT_DLS):
    buf = dls_path.read_bytes()
    waves: list[WaveSample] = []
    melodic: dict[int, list[Region]] = {}
    drums: dict[int, list[Region]] = {}

    for cid, s0, s1 in _iter_chunks(buf, 12, len(buf)):
        if cid == b"LIST" and buf[s0 : s0 + 4] == b"wvpl":
            for wc, w0, w1 in _iter_chunks(buf, s0 + 4, s1):
                if wc != b"LIST" or buf[w0 : w0 + 4] != b"wave":
                    continue
                fmt_raw = pcm_raw = wsmp_raw = None
                for xc, x0, x1 in _iter_chunks(buf, w0 + 4, w1):
                    if xc == b"fmt ":
                        fmt_raw = buf[x0:x1]
                    elif xc == b"data":
                        pcm_raw = buf[x0:x1]
                    elif xc == b"wsmp":
                        wsmp_raw = buf[x0:x1]
                _, ch, sr, _, _, bits = struct.unpack_from("<HHIIHH", fmt_raw, 0)
                assert bits == 16 and ch == 1
                pcm = np.frombuffer(pcm_raw, dtype="<i2").astype(np.float32) / 32768.0
                unity, fine, atten_db, ls, ll = _parse_wsmp(wsmp_raw)
                waves.append(WaveSample(pcm, sr, unity, fine, atten_db, ls, ll))
        elif cid == b"LIST" and buf[s0 : s0 + 4] == b"lins":
            for ic, i0, i1 in _iter_chunks(buf, s0 + 4, s1):
                if ic != b"LIST" or buf[i0 : i0 + 4] != b"ins ":
                    continue
                bank = prog = 0
                regs: list[Region] = []
                for jc, j0, j1 in _iter_chunks(buf, i0 + 4, i1):
                    if jc == b"insh":
                        _, bank, prog = struct.unpack_from("<III", buf, j0)
                    elif jc == b"LIST" and buf[j0 : j0 + 4] == b"lrgn":
                        for rc, r0, r1 in _iter_chunks(buf, j0 + 4, j1):
                            if rc != b"LIST" or buf[r0 : r0 + 4] != b"rgn ":
                                continue
                            kl, kh, vl, vh = 0, 127, 0, 127
                            widx = 0
                            r_wsmp = None
                            for zc, z0, z1 in _iter_chunks(buf, r0 + 4, r1):
                                if zc == b"rgnh":
                                    kl, kh, vl, vh = struct.unpack_from("<HHHH", buf, z0)
                                elif zc == b"wlnk":
                                    _, _, _, widx = struct.unpack_from("<HHII", buf, z0)
                                elif zc == b"wsmp":
                                    r_wsmp = buf[z0:z1]
                            u, fc, adb, ls, ll = _parse_wsmp(r_wsmp)
                            regs.append(Region(kl, kh, vl, vh, widx, u if r_wsmp else None, fc, adb, ls, ll, r_wsmp is not None))
                is_drum = bool(bank & 0x80000000)
                target = drums if is_drum else melodic
                if (bank & 0x7FFF7FFF) == 0:
                    target[prog] = regs
                elif prog not in target:
                    target[prog] = regs
    return waves, melodic, drums


def parse_midi(mid_path: Path):
    data = mid_path.read_bytes()
    assert data[:4] == b"MThd", f"Archivo MIDI invalido: {mid_path}"
    _, ntrks, ppq = struct.unpack(">HHH", data[8:14])
    pos = 14
    tempos: list[tuple[int, int]] = [(0, 500000)]
    events: list[tuple[int, int, str, int, int, int]] = []

    for ti in range(ntrks):
        assert data[pos : pos + 4] == b"MTrk"
        tlen = struct.unpack(">I", data[pos + 4 : pos + 8])[0]
        trk = data[pos + 8 : pos + 8 + tlen]
        pos += 8 + tlen
        p = 0
        last_st = 0
        ticks = 0
        while p < len(trk):
            dt = 0
            while True:
                b = trk[p]
                p += 1
                dt = (dt << 7) | (b & 0x7F)
                if not (b & 0x80):
                    break
            ticks += dt
            if p >= len(trk):
                break
            st = trk[p]
            if st < 0x80:
                st = last_st
            else:
                p += 1
            if st == 0xFF:
                mt = trk[p]
                p += 1
                ml = 0
                while True:
                    b = trk[p]
                    p += 1
                    ml = (ml << 7) | (b & 0x7F)
                    if not (b & 0x80):
                        break
                pl = trk[p : p + ml]
                p += ml
                if mt == 0x51 and ml == 3:
                    tempos.append((ticks, (pl[0] << 16) | (pl[1] << 8) | pl[2]))
                if mt == 0x2F:
                    break
            elif st in (0xF0, 0xF7):
                sl = 0
                while True:
                    b = trk[p]
                    p += 1
                    sl = (sl << 7) | (b & 0x7F)
                    if not (b & 0x80):
                        break
                p += sl
            else:
                last_st = st
                tp = st & 0xF0
                ch = st & 0x0F
                if tp == 0xC0:
                    events.append((ticks, ti, "prog", ch, trk[p], 0))
                    p += 1
                elif tp == 0xD0:
                    p += 1
                else:
                    d1, d2 = trk[p], trk[p + 1]
                    p += 2
                    if tp == 0x90 and d2 > 0:
                        events.append((ticks, ti, "on", ch, d1, d2))
                    elif tp == 0x80 or (tp == 0x90 and d2 == 0):
                        events.append((ticks, ti, "off", ch, d1, 0))
                    elif tp == 0xB0:
                        events.append((ticks, ti, "cc", ch, d1, d2))

    tempos.sort(key=lambda x: x[0])
    seg_times: list[tuple[int, float, int]] = []
    cur_t = 0
    cur_sec = 0.0
    cur_us = 500000
    for tk, us in tempos:
        if tk > cur_t:
            cur_sec += ((tk - cur_t) / ppq) * (cur_us / 1e6)
            cur_t = tk
        cur_us = us
        if seg_times and seg_times[-1][0] == tk:
            seg_times[-1] = (tk, cur_sec, cur_us)
        else:
            seg_times.append((tk, cur_sec, cur_us))

    def tick_to_sec(tk: int) -> float:
        lo = seg_times[0]
        for s in seg_times:
            if s[0] <= tk:
                lo = s
            else:
                break
        return lo[1] + ((tk - lo[0]) / ppq) * (lo[2] / 1e6)

    progs = {i: 0 for i in range(16)}
    pans = {i: 64 for i in range(16)}
    active: dict[tuple[int, int, int], tuple[float, int, int]] = {}
    notes = []
    for tk, ti, kind, ch, d1, d2 in sorted(events, key=lambda e: e[0]):
        sec = tick_to_sec(tk)
        if kind == "prog":
            progs[ch] = d1
        elif kind == "cc" and d1 == 10:
            pans[ch] = d2
        elif kind == "on":
            key = (ti, ch, d1)
            if key in active:
                t0, v0, pr0 = active.pop(key)
                notes.append((t0, max(t0 + 0.04, sec), ti, ch, pr0, d1, v0, pans[ch]))
            active[key] = (sec, d2, progs[ch])
        elif kind == "off":
            key = (ti, ch, d1)
            if key in active:
                t0, v0, pr0 = active.pop(key)
                notes.append((t0, max(t0 + 0.05, sec), ti, ch, pr0, d1, v0, pans[ch]))
    last_t = max((tick_to_sec(e[0]) for e in events), default=1.0)
    for (ti, ch, note), (t0, v0, pr0) in active.items():
        notes.append((t0, max(t0 + 0.25, last_t), ti, ch, pr0, note, v0, pans[ch]))
    notes.sort(key=lambda n: n[0])
    return notes, last_t


def _find_region(regs: list[Region], key: int, vel: int) -> Region | None:
    for r in regs:
        if r.key_lo <= key <= r.key_hi and r.vel_lo <= vel <= r.vel_hi:
            return r
    for r in regs:
        if r.key_lo <= key <= r.key_hi:
            return r
    return regs[0] if regs else None


def render_note(
    reg: Region,
    ws: WaveSample,
    note: int,
    vel: int,
    dur: float,
    is_drum: bool,
    style: str = "piano",
) -> np.ndarray:
    unity = reg.unity if reg.unity is not None else ws.unity
    fine = reg.fine_cents if reg.has_wsmp else ws.fine_cents
    atten_db = reg.attenuation_db if reg.has_wsmp else ws.attenuation_db
    lstart = reg.loop_start if (reg.has_wsmp and reg.loop_len) else ws.loop_start
    llen = reg.loop_len if (reg.has_wsmp and reg.loop_len) else ws.loop_len

    ratio = (ws.sr / SR) * (2.0 ** ((note - unity + fine / 100.0) / 12.0))
    vel_gain = ((vel / 127.0) ** 1.35) * (10.0 ** (atten_db / 20.0))

    if is_drum:
        out_n = max(int(0.08 * SR), int(len(ws.pcm) / max(0.25, ratio)) + 1)
        pos = np.arange(out_n, dtype=np.float64) * ratio
        pos = np.clip(pos, 0, len(ws.pcm) - 1.001)
        out = np.interp(pos, np.arange(len(ws.pcm)), ws.pcm).astype(np.float32)
        fade_len = min(out_n, int(0.025 * SR))
        out[-fade_len:] *= np.linspace(1.0, 0.0, fade_len, dtype=np.float32)
        return out * float(vel_gain)

    rel_sec = 0.16 if style == "vocal" else 0.30
    hold_n = max(1, int(round(dur * SR)))
    rel_n = int(round(rel_sec * SR))
    total_n = hold_n + rel_n
    pos = np.arange(total_n, dtype=np.float64) * ratio

    if lstart is not None and llen is not None and lstart + llen <= len(ws.pcm):
        mask = pos >= lstart
        pos_loop = np.where(mask, lstart + np.mod(pos - lstart, float(llen)), pos)
    else:
        pos_loop = np.clip(pos, 0, len(ws.pcm) - 1.001)

    sig = np.interp(pos_loop, np.arange(len(ws.pcm)), ws.pcm).astype(np.float32)

    env = np.ones(total_n, dtype=np.float32)
    if style == "vocal":
        # Envolvente cantada expresiva: ataque suave 12ms, sostenimiento firme y release limpio
        atk_n = min(hold_n, max(8, int(0.014 * SR)))
        env[:atk_n] = np.linspace(0.0, 1.0, atk_n, dtype=np.float32)
        t_hold = np.arange(hold_n, dtype=np.float32) / SR
        env[:hold_n] *= np.exp(-0.35 * t_hold)
        rel_start = float(env[hold_n - 1])
        t_rel = np.arange(rel_n, dtype=np.float32) / SR
        env[hold_n:] = rel_start * np.exp(-16.0 * t_rel)
    else:
        atk_n = min(total_n, max(8, int(0.003 * SR)))
        env[:atk_n] = np.linspace(0.0, 1.0, atk_n, dtype=np.float32)
        t_hold = np.arange(hold_n, dtype=np.float32) / SR
        decay_rate = 1.45 + max(0, note - 60) * 0.035
        env[:hold_n] *= np.exp(-decay_rate * t_hold)
        rel_start = float(env[hold_n - 1])
        t_rel = np.arange(rel_n, dtype=np.float32) / SR
        env[hold_n:] = rel_start * np.exp(-11.0 * t_rel)

    tail_fade = min(240, total_n)
    env[-tail_fade:] *= np.linspace(1.0, 0.0, tail_fade, dtype=np.float32)
    return sig * env * float(vel_gain)


def add_room_reverb(stereo: np.ndarray) -> np.ndarray:
    taps = [
        (int(0.019 * SR), 0.14, 0.06),
        (int(0.031 * SR), 0.05, 0.13),
        (int(0.047 * SR), 0.10, 0.04),
        (int(0.068 * SR), 0.03, 0.09),
        (int(0.097 * SR), 0.06, 0.05),
    ]
    wet = np.zeros_like(stereo)
    n = len(stereo)
    for d, gL, gR in taps:
        if d < n:
            wet[d:, 0] += stereo[:-d, 0] * gL + stereo[:-d, 1] * (gL * 0.35)
            wet[d:, 1] += stereo[:-d, 1] * gR + stereo[:-d, 0] * (gR * 0.35)
    b = np.array([0.28], dtype=np.float32)
    a = np.array([1.0, -0.72], dtype=np.float32)
    wet[:, 0] = lfilter(b, a, wet[:, 0])
    wet[:, 1] = lfilter(b, a, wet[:, 1])
    return stereo + wet * 0.42


def mix_notes_into(
    buf: np.ndarray,
    notes: list,
    waves,
    melodic,
    drums,
    track_cfg: dict[int, tuple[float, float, int | None, str]],
    cutoff: float | None = None,
):
    for t0, t1, ti, ch, prog, note, vel, pan_cc in notes:
        if cutoff is not None and t0 >= cutoff - 0.035:
            continue
        is_drum = ch == 9
        t_gain, t_pan, force_prog, style = track_cfg.get(ti, (1.0, (pan_cc - 64) / 64.0 * 0.35, None, "piano"))
        use_prog = force_prog if force_prog is not None else prog
        regs = drums.get(0, []) if is_drum else melodic.get(use_prog, melodic.get(0, []))
        reg = _find_region(regs, note, vel)
        if not reg or reg.wave_idx >= len(waves):
            continue

        note_t1 = min(t1, cutoff - 0.015) if cutoff is not None else t1
        dur = max(0.05, note_t1 - t0)
        ws = waves[reg.wave_idx]
        snd = render_note(reg, ws, note, vel, dur, is_drum, style=style)

        if is_drum:
            if note == 36:
                gain, pan = t_gain * 1.12, 0.0
            elif note in (38, 40):
                gain, pan = t_gain * 0.94, -0.06
            else:
                gain, pan = t_gain * 0.74, 0.24
        else:
            spread = 0.10 * max(-1.0, min(1.0, (note - 64) / 24.0)) if ti == 2 else 0.0
            gain = t_gain
            pan = max(-0.8, min(0.8, t_pan + spread))

        angle = (pan + 1.0) * (math.pi / 4.0)
        gL = float(gain * math.cos(angle))
        gR = float(gain * math.sin(angle))

        i0 = int(round(t0 * SR))
        i1 = min(len(buf), i0 + len(snd))
        if i1 <= i0:
            continue
        sl = snd[: i1 - i0]
        buf[i0:i1, 0] += sl * gL
        buf[i0:i1, 1] += sl * gR


def make_seamless_loop(stereo: np.ndarray, loop_dur: float) -> np.ndarray:
    """Envuelve la cola de reverb/release mas alla de loop_dur circularmente al inicio y suaviza el empalme."""
    n_loop = int(round(loop_dur * SR))
    out = stereo[:n_loop].copy()
    if len(stereo) > n_loop:
        tail = stereo[n_loop:]
        m = min(len(tail), n_loop)
        # Atenuar suavemente la cola envolvente para no provocar saltos al entrar al segundo 0
        fade_in = np.linspace(0.0, 1.0, min(m, int(0.012 * SR)), dtype=np.float32)
        tail = tail[:m].copy()
        tail[: len(fade_in)] *= fade_in[:, None]
        out[:m] += tail
    # Crossfade lineal/coseno ultracorto de 8ms en la costura entre el final y el inicio
    cf = min(n_loop // 4, int(0.008 * SR))
    if cf > 4:
        w = (0.5 - 0.5 * np.cos(np.linspace(0.0, math.pi, cf, dtype=np.float32)))[:, None]
        head = out[:cf].copy()
        tail_edge = out[-cf:].copy()
        blended = tail_edge * (1.0 - w) + head * w
        out[:cf] = blended * 0.65 + head * 0.35
        out[-cf:] = tail_edge * 0.35 + blended * 0.65
    return out


def convert_midi(
    music_mid: Path,
    out_path: Path,
    vocals_mid: Path | None = None,
    loop_dur: float | None = None,
    dls_path: Path = DEFAULT_DLS,
):
    waves, melodic, drums = load_dls_bank(dls_path)
    notes_m, end_m = parse_midi(music_mid)
    end_t = end_m
    notes_v = []
    if vocals_mid is not None:
        notes_v, end_v = parse_midi(vocals_mid)
        end_t = max(end_t, end_v)

    render_sec = (loop_dur + 1.1) if loop_dur else (end_t + 0.70)
    buf = np.zeros((int(math.ceil(render_sec * SR)) + 2048, 2), dtype=np.float32)

    music_cfg = {
        1: (0.95,  0.10, 0, "piano"),    # Piano melódico base
        2: (0.78, -0.22, 0, "piano"),    # Acompañamiento estéreo
        3: (0.96,  0.00, 0, "piano"),    # Bajo firme centrado
        4: (0.92,  0.00, 0, "drum"),     # Batería
    }
    mix_notes_into(buf, notes_m, waves, melodic, drums, music_cfg, cutoff=loop_dur)

    if notes_v:
        # Vocal principal con Solo Vox (85) + calidez Voice Oohs (53) y brillo sutil Square (80)
        vox_lead = {
            1: (1.20,  0.00, 85, "vocal"),
            2: (0.62, -0.14, 53, "vocal"),
        }
        vox_warm = {
            1: (0.58, -0.06, 53, "vocal"),
            2: (0.36,  0.14, 80, "vocal"),
        }
        mix_notes_into(buf, notes_v, waves, melodic, drums, vox_lead, cutoff=loop_dur)
        mix_notes_into(buf, notes_v, waves, melodic, drums, vox_warm, cutoff=loop_dur)

    buf = add_room_reverb(buf)
    if loop_dur:
        buf = make_seamless_loop(buf, loop_dur)

    # Normalizacion RMS limpia (~ -16 LUFS) sin padding de filtro que desalinee el loop
    rms = float(np.sqrt(np.mean(buf * buf)) + 1e-8)
    target_rms = 10.0 ** (-16.0 / 20.0)
    gain = min(target_rms / rms, 0.94 / (float(np.max(np.abs(buf))) + 1e-8))
    buf = np.tanh(buf * gain) / math.tanh(1.0)
    peak = float(np.max(np.abs(buf)))
    if peak > 0.90:
        buf *= 0.90 / peak

    if loop_dur:
        # Garantizar continuidad exacta tras limitación suave
        buf[-1] = 0.5 * (buf[-2] + buf[0])

    pcm16 = np.clip(buf * 32767.0, -32767.0, 32767.0).astype("<i2")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmpd:
        wav_p = Path(tmpd) / "render.wav"
        with wave.open(str(wav_p), "wb") as wf:
            wf.setnchannels(2)
            wf.setsampwidth(2)
            wf.setframerate(SR)
            wf.writeframes(pcm16.tobytes())

        ext = out_path.suffix.lower()
        codec_args = ["-c:a", "libvorbis", "-q:a", "6"] if ext == ".ogg" else ["-c:a", "libmp3lame", "-b:a", "192k"]
        cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(wav_p), *codec_args, str(out_path)]
        subprocess.run(cmd, check=True)

    dur_final = len(buf) / SR
    print(f"[midi_a_mp3] -> {out_path} ({out_path.stat().st_size} bytes, {dur_final:.3f}s, loop={bool(loop_dur)})")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("music_mid", type=Path)
    ap.add_argument("output", type=Path)
    ap.add_argument("--vocals", type=Path, default=None)
    ap.add_argument("--loop-dur", type=float, default=None)
    args = ap.parse_args()
    convert_midi(args.music_mid, args.output, vocals_mid=args.vocals, loop_dur=args.loop_dur)
