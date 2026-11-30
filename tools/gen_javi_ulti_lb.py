# -*- coding: utf-8 -*-
"""Genera las animaciones R6 estilo Legends Battlegrounds (cero deformación cartoon,
cero extremidades separadas, holds de impacto Sakuga y poses siempre legibles en cámara)
para el Despertar / Ulti de Javicubito:
  - personajes/javi/Skills/Ulti/Animation/cinematica_ulti.json     (3.40 s)
  - personajes/javi/Skills/Ulti/Animation/ulti_lluvia_de_lanzas.json (2.10 s)
  - personajes/javi/Skills/Ulti/Animation/despertar_accion.json    (0.70 s)
"""
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / 'personajes' / 'javi' / 'Skills' / 'Ulti' / 'Animation'

CHANNELS = [
    'ix', 'iy', 'iz',
    'bx', 'by', 'bz',
    'tx', 'ty', 'tz',
    'hx', 'hy', 'hz',
    'alx', 'aly', 'alz',
    'arx', 'ary', 'arz',
    'llx', 'lly', 'llz',
    'lrx', 'lry', 'lrz',
    'sx', 'sy', 'sz',
]

DEF = {
    'ix': 0.0, 'iy': 0.0, 'iz': 0.0,
    'bx': 0.0, 'by': 0.0, 'bz': 0.0,
    'tx': 0.0, 'ty': 0.0, 'tz': 0.0,
    'hx': 0.0, 'hy': 0.0, 'hz': 0.0,
    'alx': 0.0, 'aly': 0.0, 'alz': 0.06,
    'arx': 0.0, 'ary': 0.0, 'arz': -0.06,
    'llx': 0.0, 'lly': 0.0, 'llz': 0.0,
    'lrx': 0.0, 'lry': 0.0, 'lrz': 0.0,
    'sx': 0.0, 'sy': 0.0, 'sz': 0.0,
}


def euler_xyz(rx, ry, rz):
    """Matriz 3x3 Euler('XYZ') idéntica a Three.js: R = Rx(rx) * Ry(ry) * Rz(rz)."""
    cx, sx = math.cos(rx), math.sin(rx)
    cy, sy = math.cos(ry), math.sin(ry)
    cz, sz = math.cos(rz), math.sin(rz)
    return (
        (cy * cz, -cy * sz, sy),
        (sx * sy * cz + cx * sz, -sx * sy * sz + cx * cz, -sx * cy),
        (-cx * sy * cz + sx * sz, cx * sy * sz + sx * cz, cx * cy),
    )


def mv(m, v):
    return (
        m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
        m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
        m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
    )


def mmul(a, b):
    return tuple(
        tuple(sum(a[i][k] * b[k][j] for k in range(3)) for j in range(3))
        for i in range(3)
    )


def vadd(a, b):
    return (a[0] + b[0], a[1] + b[1], a[2] + b[2])


def spear_fk(p):
    """Devuelve posiciones aproximadas en píxeles (16px=1m): tip_y, head_clear, tip_z."""
    ri = euler_xyz(p.get('ix', 0.0), p.get('iy', 0.0), p.get('iz', 0.0))
    pi = (p.get('bx', 0.0), 16.0 + p.get('by', 0.0), p.get('bz', 0.0))
    rt = euler_xyz(p.get('tx', 0.0), p.get('ty', 0.0), p.get('tz', 0.0))
    rit = mmul(ri, rt)
    pt = vadd(pi, mv(ri, (0.0, -4.0, 0.0)))

    rh = euler_xyz(p.get('hx', 0.0), p.get('hy', 0.0), p.get('hz', 0.0))
    ph = vadd(pt, mv(rit, (0.0, 12.0, 0.0)))
    phc = vadd(ph, mv(mmul(rit, rh), (0.0, 4.0, 0.0)))

    rar = euler_xyz(p.get('arx', 0.0), p.get('ary', 0.0), p.get('arz', 0.0))
    riar = mmul(rit, rar)
    par = vadd(pt, mv(rit, (-6.0, 10.0, 0.0)))
    phand = vadd(par, mv(riar, (0.0, -10.0, 0.0)))

    rs = euler_xyz(p.get('sx', 0.0), p.get('sy', 0.0), p.get('sz', 0.0))
    ris = mmul(riar, rs)
    tip = vadd(phand, mv(ris, (0.0, 0.0, 26.0)))
    tail = vadd(phand, mv(ris, (0.0, 0.0, -14.0)))

    # Distancia mínima segmento [tail, tip] al centro de la cabeza
    ab = (tip[0] - tail[0], tip[1] - tail[1], tip[2] - tail[2])
    ap = (phc[0] - tail[0], phc[1] - tail[1], phc[2] - tail[2])
    ab2 = max(1e-6, ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2])
    u = max(0.0, min(1.0, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / ab2))
    closest = (tail[0] + ab[0] * u, tail[1] + ab[1] * u, tail[2] + ab[2] * u)
    hclear = math.sqrt(sum((phc[i] - closest[i]) ** 2 for i in range(3)))
    return round(tip[1] / 16.0, 2), round(tip[2] / 16.0, 2), round(hclear, 1)


def ground_by(p, clearance=0.0):
    """Calcula `by` exacto en píxeles para que la suela más baja quede exactamente en y=0."""
    ri = euler_xyz(p.get('ix', 0.0), p.get('iy', 0.0), p.get('iz', 0.0))
    feet = []
    for px, prefix in ((2.0, 'll'), (-2.0, 'lr')):
        rl = euler_xyz(p.get(prefix + 'x', 0.0), p.get(prefix + 'y', 0.0), p.get(prefix + 'z', 0.0))
        for cx in (-2.0, 2.0):
            for cy in (-12.0, 0.0):
                for cz in (-2.0, 2.0):
                    lx, ly, lz = mv(rl, (cx, cy, cz))
                    _, vy, _ = mv(ri, (px + lx, -4.0 + ly, lz))
                    feet.append(vy)
    min_y = min(feet)
    return round(clearance - 16.0 - min_y, 3)


def pose(d, spear_up=None, grounded=True, clearance=0.0):
    p = dict(DEF)
    p.update(d)
    if spear_up is not None:
        p['sx'] = -(p['ix'] + p['tx'] + p['arx']) - spear_up
    if grounded and 'by' not in d:
        p['by'] = ground_by(p, clearance)
    return p


def ease_val(u, mode):
    u = max(0.0, min(1.0, u))
    if mode == 'hold':
        return 0.0
    if mode == 'snap':      # Quart-out explosivo con llegada limpia
        return 1.0 - (1.0 - u) ** 4
    if mode == 'fast':      # Cubic-out ágil
        return 1.0 - (1.0 - u) ** 3
    if mode == 'in':        # Quart-in hacia el impacto
        return u ** 4
    if mode == 'cubic_in':
        return u ** 3
    if mode == 'smooth':    # Smoothstep orgánico
        return u * u * (3.0 - 2.0 * u)
    return u


def sample_keyframes(keyframes, length, fps=60, post_jitter=None):
    n = int(round(length * fps))
    samples = []
    for k in range(n + 1):
        t = round(length if k == n else k / fps, 6)
        i = 0
        while i < len(keyframes) - 2 and t >= keyframes[i + 1][0]:
            i += 1
        t0, p0, mode = keyframes[i]
        t1, p1, _ = keyframes[min(i + 1, len(keyframes) - 1)]
        if t1 <= t0 + 1e-6 or t >= t1:
            u = 1.0 if t >= t1 else 0.0
        else:
            u = ease_val((t - t0) / (t1 - t0), mode)
        cur = {ch: p0[ch] + (p1[ch] - p0[ch]) * u for ch in CHANNELS}
        if post_jitter:
            post_jitter(t, cur)
        samples.append([t] + [round(cur[ch], 5) for ch in CHANNELS])
    return samples


def build_cinematica_ulti():
    """Cinemática Despertar Sakuga de Javi (3.40 s) — calibrada con FK real (sin cortes con cabeza ni lanza enterrada):
      0.00-0.14  Caída pesada a guardia baja con lanza diagonal atrás-arriba
      0.14-0.48  Asentamiento con peso + giro de hombro y vibración eléctrica viva
      0.48-0.76  Snap facial + ojos cian + extiende la lanza hacia adelante en diagonal limpia
      0.76-1.02  Anticipación atrás -> tajo diagonal ascendente izquierdo + overshoot vivo
      1.02-1.38  Ciclón horizontal con rotación corporal limpia + desaceleración
      1.38-1.54  Compresión profunda de piernas antes del salto
      1.54-1.82  Impulso limpio al cielo con lanza alzada al costado (cero cruce con cabeza)
      1.82-2.16  Apunta desde el cielo (deriva suave en ápice + torso listo para caer)
      2.16-2.30  Picada meteórica aerodinámica
      2.30-2.74  Clava la punta de la lanza en el cráter (tipY ~ +0.05m visible) + alivio pesado
      2.74-3.16  Arranca la lanza hacia arriba incorporándose hacia idle_despierto
      3.16-3.40  Respiración final en postura despierta para empatar sin saltos al juego
    """
    length = 3.40

    awk_idle = pose({
        'ix': -0.04, 'tx': -0.08, 'ty': 0.30,
        'hx': -0.12, 'hy': -0.25,
        'alx': -0.95, 'alz': -0.60,
        'arx': -1.35, 'arz': -0.18,
        'llx': -0.50, 'llz': 0.20,
        'lrx': 0.40, 'lrz': -0.20,
        'sx': 0.45, 'by': -2.40,
    }, grounded=False)

    awk_breathe = pose({
        'ix': -0.04, 'tx': -0.11, 'ty': 0.30,
        'hx': -0.14, 'hy': -0.25,
        'alx': -0.95, 'alz': -0.60,
        'arx': -1.39, 'arz': -0.19,
        'llx': -0.50, 'llz': 0.20,
        'lrx': 0.40, 'lrz': -0.20,
        'sx': 0.47, 'by': -2.30,
    }, grounded=False)

    k_start = pose({
        'ix': 0.04, 'tx': 0.08, 'ty': 0.28, 'hy': -0.22,
        'alx': -0.85, 'aly': 0.16, 'alz': -0.35,
        'arx': -0.85, 'ary': -0.16, 'arz': 0.22,
        'llx': -0.32, 'llz': 0.10, 'lrx': 0.28, 'lrz': -0.10,
        'sx': 0.60,
    })

    # Acto I: caída pesada con lanza diagonal atrás-arriba (libre de la cabeza)
    k_crouch_drop = pose({
        'ix': 0.26, 'tx': 0.32, 'ty': -0.30, 'bz': -0.4,
        'hx': 0.28, 'hy': 0.20,
        'arx': 0.68, 'ary': -0.22, 'arz': -0.68, 'sy': -0.18,
        'alx': -0.78, 'aly': 0.18, 'alz': 0.32,
        'llx': -0.62, 'llz': 0.16, 'lrx': 0.56, 'lrz': -0.16,
    }, spear_up=0.28)

    k_kneel_settle = pose({
        'ix': 0.29, 'tx': 0.36, 'ty': -0.42, 'bz': -0.6,
        'hx': 0.32, 'hy': 0.26,
        'arx': 0.76, 'ary': -0.26, 'arz': -0.74, 'sy': -0.22,
        'alx': -0.86, 'aly': 0.22, 'alz': 0.36,
        'llx': -0.68, 'llz': 0.18, 'lrx': 0.62, 'lrz': -0.18,
    }, spear_up=0.34)

    # Snap de ojos: cuerpo en guardia ¾ limpia, brazo derecho apunta la lanza diagonal al frente (sin tapar cara ni pecho)
    k_eye_snap = pose({
        'ix': 0.10, 'tx': 0.12, 'ty': 0.38, 'bz': 0.7,
        'hx': -0.06, 'hy': -0.32,
        'arx': -1.16, 'ary': 0.20, 'arz': -0.26, 'sy': 0.08,
        'alx': 0.42, 'alz': 0.46,
        'llx': -0.58, 'llz': 0.16, 'lrx': 0.48, 'lrz': -0.16,
    }, spear_up=-0.10)

    k_eye_follow = pose({
        'ix': 0.12, 'tx': 0.16, 'ty': 0.44, 'bz': 0.9,
        'hx': -0.08, 'hy': -0.36,
        'arx': -1.22, 'ary': 0.24, 'arz': -0.28, 'sy': 0.10,
        'alx': 0.48, 'alz': 0.50,
        'llx': -0.60, 'llz': 0.16, 'lrx': 0.50, 'lrz': -0.16,
    }, spear_up=-0.06)

    # Acto II: Anticipación atrás -> tajo diagonal alto -> seguimiento -> ciclón horizontal
    k_cut1_wind = pose({
        'ix': 0.26, 'tx': 0.28, 'ty': -0.78, 'bz': -0.5,
        'hx': 0.08, 'hy': 0.62,
        'arx': 0.62, 'ary': -0.32, 'arz': -0.44,
        'alx': -1.15, 'alz': 0.34,
        'llx': -0.74, 'llz': 0.16, 'lrx': 0.66, 'lrz': -0.16,
    }, spear_up=0.22)

    k_cut1_hit = pose({
        'ix': -0.12, 'iz': 0.06, 'tx': -0.10, 'ty': 0.78, 'bz': 1.2,
        'hx': -0.14, 'hy': -0.66,
        'arx': -2.35, 'ary': 0.42, 'arz': -0.68,
        'alx': 0.56, 'alz': 0.48,
        'llx': -0.66, 'llz': 0.16, 'lrx': 0.58, 'lrz': -0.16,
    }, spear_up=0.46)

    k_cut1_follow = pose({
        'ix': -0.15, 'iz': 0.08, 'tx': -0.14, 'ty': 0.86, 'bz': 1.3,
        'hx': -0.16, 'hy': -0.72,
        'arx': -2.42, 'ary': 0.46, 'arz': -0.72,
        'alx': 0.62, 'alz': 0.52,
        'llx': -0.68, 'llz': 0.16, 'lrx': 0.60, 'lrz': -0.16,
    }, spear_up=0.50)

    k_cut2_hit = pose({
        'ix': 0.20, 'iz': -0.06, 'tx': 0.18, 'ty': -0.64, 'bz': 0.8,
        'hx': -0.06, 'hy': 0.54,
        'arx': -1.36, 'ary': -0.56, 'arz': -0.88,
        'alx': 0.44, 'alz': 0.62,
        'llx': -0.76, 'llz': 0.18, 'lrx': 0.64, 'lrz': -0.18,
    }, spear_up=0.04)

    k_cut2_follow = pose({
        'ix': 0.24, 'iz': -0.08, 'tx': 0.22, 'ty': -0.74, 'bz': 0.6,
        'hx': -0.04, 'hy': 0.60,
        'arx': -1.30, 'ary': -0.62, 'arz': -0.94,
        'alx': 0.48, 'alz': 0.66,
        'llx': -0.78, 'llz': 0.18, 'lrx': 0.66, 'lrz': -0.18,
    }, spear_up=0.08)

    # Acto III: Compresión profunda -> vuelo limpio con lanza exterior -> apunte celestial claro
    k_vault_coil = pose({
        'ix': 0.36, 'tx': 0.38, 'ty': -0.14, 'bz': -0.5,
        'hx': -0.24, 'hy': 0.12,
        'arx': 0.28, 'ary': -0.18, 'arz': -0.56,
        'alx': -0.88, 'alz': 0.36,
        'llx': -0.92, 'llz': 0.18, 'lrx': 0.82, 'lrz': -0.18,
    }, spear_up=0.40)

    k_vault_up = pose({
        'ix': -0.14, 'tx': -0.12, 'ty': -0.34,
        'hx': -0.22, 'hy': 0.24,
        'arx': -2.48, 'ary': -0.24, 'arz': -0.68,
        'alx': -0.58, 'alz': 0.66,
        'llx': -0.82, 'llz': 0.14, 'lrx': 0.34, 'lrz': -0.14,
        'by': 0.3,
    }, spear_up=0.56, grounded=False)

    k_apex_aim = pose({
        'ix': 0.08, 'tx': 0.12, 'ty': 0.14,
        'hx': 0.20, 'hy': -0.12,
        'arx': -2.26, 'ary': -0.20, 'arz': -0.64, 'sy': -0.12,
        'alx': -1.25, 'alz': 0.32,
        'llx': -0.96, 'llz': 0.16, 'lrx': 0.22, 'lrz': -0.16,
        'by': 0.4,
    }, spear_up=-0.12, grounded=False)

    k_apex_crest = pose({
        'ix': 0.24, 'tx': 0.26, 'ty': 0.42,
        'hx': 0.32, 'hy': -0.34,
        'arx': -2.02, 'ary': -0.16, 'arz': -0.56, 'sy': -0.18,
        'alx': -1.48, 'alz': 0.26,
        'llx': -1.12, 'llz': 0.16, 'lrx': 0.38, 'lrz': -0.16,
        'by': 0.4,
    }, spear_up=-0.42, grounded=False)

    # Acto IV: Picada aerodinámica -> clavado diagonal VISIBLE sobre el piso (tipY ~ +0.05m) -> recuperación fluida
    k_plunge = pose({
        'ix': 0.48, 'tx': 0.34, 'ty': 0.08,
        'hx': 0.10, 'hy': -0.06,
        'arx': -1.68, 'ary': 0.06, 'arz': -0.20,
        'alx': 0.68, 'alz': 0.46,
        'llx': 0.38, 'llz': 0.14, 'lrx': 0.62, 'lrz': -0.14,
        'by': -0.2,
    }, spear_up=-1.18, grounded=False)

    k_slam = pose({
        'ix': 0.24, 'tx': 0.26, 'ty': 0.22, 'bz': 0.7,
        'hx': -0.06, 'hy': -0.18,
        'arx': -1.04, 'ary': 0.08, 'arz': -0.18,
        'alx': 0.56, 'alz': 0.48,
        'llx': -0.82, 'llz': 0.18, 'lrx': 0.74, 'lrz': -0.18,
    }, spear_up=-0.42)

    k_slam_settle = pose({
        'ix': 0.20, 'tx': 0.22, 'ty': 0.24, 'bz': 0.6,
        'hx': -0.10, 'hy': -0.20,
        'arx': -1.08, 'ary': 0.10, 'arz': -0.18,
        'alx': 0.48, 'alz': 0.44,
        'llx': -0.78, 'llz': 0.18, 'lrx': 0.70, 'lrz': -0.18,
    }, spear_up=-0.34)

    keyframes = [
        (0.00, k_start, 'snap'),
        (0.14, k_crouch_drop, 'smooth'),
        (0.24, k_kneel_settle, 'smooth'),
        (0.48, k_kneel_settle, 'snap'),
        (0.56, k_eye_snap, 'smooth'),
        (0.76, k_eye_follow, 'snap'),
        (0.85, k_cut1_wind, 'snap'),
        (0.94, k_cut1_hit, 'fast'),
        (1.02, k_cut1_follow, 'snap'),
        (1.16, k_cut2_hit, 'smooth'),
        (1.38, k_cut2_follow, 'fast'),
        (1.52, k_vault_coil, 'snap'),
        (1.80, k_vault_up, 'fast'),
        (1.92, k_apex_aim, 'smooth'),
        (2.16, k_apex_crest, 'in'),
        (2.27, k_plunge, 'snap'),
        (2.31, k_slam, 'smooth'),
        (2.74, k_slam_settle, 'smooth'),
        (3.16, awk_idle, 'smooth'),
        (3.40, awk_breathe, 'hold'),
    ]

    for lbl, kp in [
        ('kneel', k_kneel_settle),
        ('eye', k_eye_snap),
        ('cut1', k_cut1_hit),
        ('cut2', k_cut2_hit),
        ('coil', k_vault_coil),
        ('vault', k_vault_up),
        ('apex', k_apex_aim),
        ('slam', k_slam),
        ('idle', awk_idle),
    ]:
        ty_m, tz_m, hcl = spear_fk(kp)
        print(f'[fk] {lbl:5s}: by={kp["by"]:6.2f}px tipY={ty_m:5.2f}m tipZ={tz_m:5.2f}m headClear={hcl:4.1f}px')

    def jitter(t, cur):
        if 0.16 <= t <= 0.47:
            a = math.sin(t * 92.0) * 0.015
            b = math.cos(t * 76.0) * 0.011
            cur['hx'] += a
            cur['tz'] += b
            cur['arx'] += a * 0.5
        elif 2.31 <= t <= 2.48:
            d = 1.0 - (t - 2.31) / 0.17
            cur['tx'] += math.sin(t * 98.0) * 0.018 * d
            cur['arx'] += math.cos(t * 98.0) * 0.020 * d

    samples = sample_keyframes(keyframes, length, fps=60, post_jitter=jitter)
    return {
        'length': length,
        'loop': False,
        'contacts': [0.54, 0.94, 1.16, 1.54, 2.30],
        'channels': CHANNELS,
        'samples': samples,
    }


def build_ulti_lluvia_de_lanzas():
    """Lluvia de Lanzas (2.10 s) R6 rígida."""
    length = 2.10

    awk_idle = pose({
        'ix': -0.04, 'tx': -0.08, 'ty': 0.30,
        'hx': -0.12, 'hy': -0.25,
        'alx': -0.95, 'alz': -0.60,
        'arx': -1.35, 'arz': -0.18,
        'llx': -0.50, 'llz': 0.20,
        'lrx': 0.40, 'lrz': -0.20,
        'sx': 0.45, 'by': -2.40,
    }, grounded=False)

    k_coil = pose({
        'ix': 0.26, 'tx': 0.32, 'ty': -0.15,
        'hx': -0.10, 'hy': 0.12,
        'arx': -0.82, 'arz': -0.28,
        'alx': -0.95, 'alz': 0.35,
        'llx': -0.92, 'llz': 0.16, 'lrx': 0.82, 'lrz': -0.16,
    }, spear_up=0.25)

    k_wind1 = pose({
        'ix': -0.14, 'tx': -0.18, 'ty': -0.68,
        'hx': 0.18, 'hy': 0.56,
        'arx': -2.86, 'ary': -0.15, 'arz': -0.18,
        'alx': -1.25, 'alz': -0.22,
        'llx': -0.78, 'llz': 0.14, 'lrx': 0.34, 'lrz': -0.14,
        'by': 0.2,
    }, spear_up=-0.35, grounded=False)

    k_throw1 = pose({
        'ix': 0.28, 'tx': 0.24, 'ty': 0.72,
        'hx': 0.10, 'hy': -0.58,
        'arx': -1.24, 'ary': 0.10, 'arz': -0.12,
        'alx': 0.52, 'alz': 0.42,
        'llx': -0.82, 'llz': 0.14, 'lrx': 0.56, 'lrz': -0.14,
        'by': -0.4,
    }, spear_up=-0.72, grounded=False)

    k_wind2 = pose({
        'ix': -0.26, 'tx': -0.28, 'ty': -0.76,
        'hx': 0.24, 'hy': 0.62,
        'arx': -3.02, 'ary': -0.18, 'arz': -0.14,
        'alx': -2.25, 'alz': -0.18,
        'llx': -0.95, 'llz': 0.14, 'lrx': 0.20, 'lrz': -0.14,
        'by': 0.4,
    }, spear_up=-0.42, grounded=False)

    k_throw2 = pose({
        'ix': 0.44, 'tx': 0.34, 'ty': 0.78,
        'hx': 0.08, 'hy': -0.64,
        'arx': -1.32, 'ary': 0.14, 'arz': -0.06,
        'alx': 0.78, 'alz': 0.45,
        'llx': -0.68, 'llz': 0.14, 'lrx': 0.84, 'lrz': -0.14,
        'by': -0.8,
    }, spear_up=-0.95, grounded=False)

    k_land = pose({
        'ix': 0.22, 'tx': 0.20, 'ty': 0.20,
        'hx': -0.08, 'hy': -0.18,
        'arx': -1.25, 'arz': -0.24,
        'alx': -0.78, 'alz': -0.44,
        'llx': -0.78, 'llz': 0.18, 'lrx': 0.72, 'lrz': -0.18,
    }, spear_up=0.20)

    keyframes = [
        (0.00, awk_idle, 'snap'),
        (0.11, k_coil, 'fast'),
        (0.36, k_wind1, 'hold'),
        (0.48, k_wind1, 'snap'),
        (0.57, k_throw1, 'hold'),
        (0.78, k_throw1, 'fast'),
        (1.00, k_wind2, 'hold'),
        (1.13, k_wind2, 'snap'),
        (1.22, k_throw2, 'hold'),
        (1.56, k_throw2, 'in'),
        (1.76, k_land, 'smooth'),
        (2.10, awk_idle, 'hold'),
    ]
    samples = sample_keyframes(keyframes, length, fps=60)
    return {
        'length': length,
        'loop': False,
        'contacts': [0.55, 1.20],
        'channels': CHANNELS,
        'samples': samples,
    }


def build_despertar_accion():
    """Despertar rápido sin cinemática (0.70 s) en R6 rígido."""
    length = 0.70
    awk_idle = pose({
        'ix': -0.04, 'tx': -0.08, 'ty': 0.30,
        'hx': -0.12, 'hy': -0.25,
        'alx': -0.95, 'alz': -0.60,
        'arx': -1.35, 'arz': -0.18,
        'llx': -0.50, 'llz': 0.20,
        'lrx': 0.40, 'lrz': -0.20,
        'sx': 0.45, 'by': -2.40,
    }, grounded=False)

    k_coil = pose({
        'ix': 0.24, 'tx': 0.28, 'ty': -0.20,
        'hx': 0.32, 'hy': 0.16,
        'arx': -0.85, 'arz': 0.24,
        'alx': -0.92, 'alz': -0.32,
        'llx': -0.88, 'llz': 0.16, 'lrx': 0.78, 'lrz': -0.16,
    }, spear_up=-0.10)

    k_flare = pose({
        'ix': -0.16, 'tx': -0.18, 'ty': 0.18,
        'hx': -0.28, 'hy': -0.14,
        'arx': -2.42, 'arz': -0.48,
        'alx': -2.18, 'alz': 0.56,
        'llx': -0.56, 'llz': 0.20, 'lrx': 0.48, 'lrz': -0.20,
    }, spear_up=0.75)

    keyframes = [
        (0.00, awk_idle, 'snap'),
        (0.18, k_coil, 'snap'),
        (0.26, k_flare, 'hold'),
        (0.46, k_flare, 'smooth'),
        (0.70, awk_idle, 'hold'),
    ]
    samples = sample_keyframes(keyframes, length, fps=60)
    return {
        'length': length,
        'loop': False,
        'contacts': [0.25],
        'channels': CHANNELS,
        'samples': samples,
    }


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    clips = {
        'cinematica_ulti.json': build_cinematica_ulti(),
        'ulti_lluvia_de_lanzas.json': build_ulti_lluvia_de_lanzas(),
        'despertar_accion.json': build_despertar_accion(),
    }
    for name, clip in clips.items():
        path = OUT_DIR / name
        path.write_text(json.dumps(clip, separators=(',', ':')), encoding='utf-8')
        print(f'[ok] {name}: len={clip["length"]}s samples={len(clip["samples"])} channels={len(clip["channels"])}')


if __name__ == '__main__':
    main()
