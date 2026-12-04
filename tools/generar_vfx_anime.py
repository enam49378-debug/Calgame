# -*- coding: utf-8 -*-
"""
Generador de texturas y flipbooks VFX estilo Anime / Sakuga / TSB Battlegrounds
para F:/blockstrike/assets/vfx_dibujadas/

Genera máscaras RGBA monocromáticas (blanco/escala de grises con cel-shading y alfa limpio)
para que el motor pueda teñirlas a cualquier color (cian, fuego, dorado, abismo, etc.):
  - Flipbooks 4x4 en 1024x1024 (256px/cuadro, supersampling 2x):
      smoke4.png, fire4.png, impact4.png, circle4.png
  - Sprites anime en alta resolución:
      glow.png, ring.png, crescent.png, halfring.png, wind.png,
      dot.png, spark.png, star.png, bolt.png, crack.png
  - Hoja de vista previa: _vista_previa.png
"""
from __future__ import annotations

import math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT_DIR = Path(__file__).resolve().parent.parent / "assets" / "vfx_dibujadas"
TAU = math.tau


def _clamp(v, a, b):
    return a if v < a else (b if v > b else v)


def _smoothstep(a, b, x):
    diff = b - a
    denom = np.where(np.abs(diff) < 1e-6, 1e-6, diff)
    u = np.clip((x - a) / denom, 0.0, 1.0)
    return u * u * (3.0 - 2.0 * u)


def _rgba_from_la(lum: np.ndarray, alpha: np.ndarray) -> Image.Image:
    """Construye una imagen RGBA desde matrices float [0..1] de luminancia y alfa."""
    L = np.clip(lum * 255.0, 0, 255).astype(np.uint8)
    A = np.clip(alpha * 255.0, 0, 255).astype(np.uint8)
    arr = np.stack([L, L, L, A], axis=-1)
    return Image.fromarray(arr, mode="RGBA")


def _make_grid(size: int):
    c = np.linspace(-1.0, 1.0, size, dtype=np.float32)
    xx, yy = np.meshgrid(c, c)
    rr = np.sqrt(xx * xx + yy * yy)
    aa = np.arctan2(yy, xx)
    return xx, yy, rr, aa


def _fbm_angle(aa: np.ndarray, seed: float, freqs=(3, 5, 9, 13)) -> np.ndarray:
    v = np.zeros_like(aa)
    amp = 0.5
    for idx, f in enumerate(freqs):
        v += amp * np.sin(aa * f + seed * (1.7 + idx * 0.93) + idx * 1.1)
        amp *= 0.55
    return v


# =============================================================================
# 1) SMOKE4.PNG (4x4, 1024x1024) — Humo Sakuga cel-shaded con rizos y borde brillante
# =============================================================================
def gen_smoke4(cell: int = 256) -> Image.Image:
    sheet = Image.new("RGBA", (cell * 4, cell * 4), (0, 0, 0, 0))
    S = cell * 2  # 2x supersampling
    xx, yy, rr, aa = _make_grid(S)

    # Lóbulos base que evolucionan con continuidad entre los 16 cuadros
    lobes = [
        (0.00, -0.10, 0.42, 0.0, 0.15),
        (-0.32, 0.05, 0.34, -0.35, -0.05),
        (0.30, -0.02, 0.36, 0.36, -0.08),
        (-0.18, 0.28, 0.30, -0.22, 0.30),
        (0.22, 0.24, 0.29, 0.28, 0.28),
        (0.02, -0.32, 0.28, 0.04, -0.36),
        (-0.36, -0.22, 0.24, -0.42, -0.28),
        (0.36, -0.20, 0.23, 0.44, -0.24),
    ]
    # Huecos remolino que se abren desde el cuadro 5 en adelante para disolver el humo
    holes = [
        (-0.08, 0.04, 0.30),
        (0.18, 0.12, 0.26),
        (-0.22, -0.10, 0.22),
        (0.06, -0.18, 0.22),
        (0.28, -0.12, 0.18),
    ]

    for idx in range(16):
        u = idx / 15.0
        # Crecimiento rápido al inicio y expansión suave después
        grow = 0.52 + 0.52 * (1.0 - (1.0 - u) ** 2.4)
        # Campo de densidad suave de los lóbulos
        field = np.zeros((S, S), dtype=np.float32)
        shade_field = np.zeros((S, S), dtype=np.float32)
        rot = u * 0.45
        cr, sr = math.cos(rot), math.sin(rot)

        for li, (bx, by, br, dx, dy) in enumerate(lobes):
            # En cuadros finales algunos lóbulos se separan en rizos
            spread = grow * (1.0 + 0.45 * (u ** 1.7))
            px0 = bx * spread + dx * (u ** 1.4) * 0.42
            py0 = by * spread + dy * (u ** 1.4) * 0.42 - u * 0.08
            px = px0 * cr - py0 * sr
            py = px0 * sr + py0 * cr
            rad = br * grow * (1.0 - 0.48 * max(0.0, (u - 0.45) / 0.55) ** 1.4)
            if rad <= 0.02:
                continue
            d = np.sqrt((xx - px) ** 2 + (yy - py) ** 2)
            # Ligera ondulación orgánica en el borde del lóbulo
            ang = np.arctan2(yy - py, xx - px)
            rad_mod = rad * (1.0 + 0.08 * np.sin(ang * 3.0 + li * 1.7 + u * 2.0))
            contrib = np.clip(1.0 - d / np.maximum(1e-4, rad_mod), 0.0, 1.0)
            field = np.maximum(field, contrib)
            # Sombreado cel desplazado hacia arriba-izquierda (luz anime)
            d_lit = np.sqrt((xx - (px - rad * 0.24)) ** 2 + (yy - (py - rad * 0.26)) ** 2)
            lit = np.clip(1.0 - d_lit / np.maximum(1e-4, rad * 0.92), 0.0, 1.0)
            shade_field = np.maximum(shade_field, lit)

        # Recortes internos tipo anime (erosión en remolino en cuadros 4..15)
        if u > 0.22:
            hu = (u - 0.22) / 0.78
            for hi, (hx, hy, hr) in enumerate(holes):
                ang_h = hi * 1.3 + hu * 0.7
                hpx = hx * (0.65 + hu * 0.65) + math.cos(ang_h) * 0.06 * hu
                hpy = hy * (0.65 + hu * 0.65) + math.sin(ang_h) * 0.06 * hu
                hrad = hr * (hu ** 1.15) * (1.15 if hi == 0 else 0.95)
                dh = np.sqrt((xx - hpx) ** 2 + (yy - hpy) ** 2)
                cut = _smoothstep(hrad * 0.72, hrad * 1.08, dh)
                field *= cut

        # Máscara nítida estilo cel-shading anime
        alpha = _smoothstep(0.14, 0.24, field)
        # Desvanecimiento limpio en los últimos 3 cuadros
        fade = 1.0 - max(0.0, (u - 0.78) / 0.22) ** 1.6 * 0.65
        alpha *= fade

        # Cel-shading de 3 tonos: sombra base (0.62) -> cuerpo (0.86) -> borde de luz (1.0)
        rim_hi = _smoothstep(0.32, 0.44, shade_field)
        mid = _smoothstep(0.16, 0.28, shade_field)
        edge_boost = _smoothstep(0.24, 0.16, field) * 0.14  # contorno anime luminoso sutil
        lum = np.clip(0.58 + 0.24 * mid + 0.18 * rim_hi + edge_boost, 0.0, 1.0)

        tile = _rgba_from_la(lum, alpha).resize((cell, cell), Image.Resampling.LANCZOS)
        sheet.paste(tile, ((idx % 4) * cell, (idx // 4) * cell))

    return sheet


# =============================================================================
# 2) FIRE4.PNG (4x4, 1024x1024) — Llamas Sakuga afiladas (lenguas curvas + chispas)
# =============================================================================
def gen_fire4(cell: int = 256) -> Image.Image:
    sheet = Image.new("RGBA", (cell * 4, cell * 4), (0, 0, 0, 0))
    S = cell * 2
    xx, yy, rr, aa = _make_grid(S)

    for idx in range(16):
        u = idx / 15.0
        # Desplazamiento vertical de la llama subiendo
        y_off = 0.28 - u * 0.48
        # Torsión S-curve orgánica en X según la altura
        sway = 0.16 * np.sin((yy - y_off) * 4.5 + u * 6.5) * np.clip(0.5 - yy, 0.0, 1.2)
        fx = xx - sway
        fy = (yy - y_off)

        # Radio polar distorsionado en lenguas afiladas de fuego anime
        fr = np.sqrt((fx * 1.22) ** 2 + (fy * 0.88) ** 2)
        fa = np.arctan2(fy, fx)

        # Lenguas principales apuntando arriba (-pi/2) con picos afilados
        up_bias = np.clip(-fy, 0.0, 1.5)
        tongues = (
            0.22 * np.abs(np.sin(fa * 3.0 + u * 5.2)) ** 0.7
            + 0.16 * np.abs(np.cos(fa * 5.0 - u * 7.4)) ** 0.8
            + 0.26 * up_bias * (0.65 + 0.35 * np.sin(fx * 9.0 + u * 9.0))
        )

        base_r = (0.44 + 0.28 * math.sin(min(1.0, u * 1.45) * math.pi * 0.65)) * (1.0 - 0.55 * (u ** 1.8))
        shape = base_r + tongues * (0.85 - 0.35 * u) - fr

        # Recortes internos dinámicos estilo anime (en cuadros medios/finales se parten las lenguas)
        if u > 0.25:
            hu = (u - 0.25) / 0.75
            c1 = np.sqrt((fx - 0.12 * math.sin(u * 6)) ** 2 + (fy - (0.18 - hu * 0.45)) ** 2)
            c2 = np.sqrt((fx + 0.18) ** 2 + (fy - (0.05 - hu * 0.52)) ** 2)
            c3 = np.sqrt((fx - 0.22) ** 2 + (fy - (-0.08 - hu * 0.48)) ** 2)
            hole_mask = _smoothstep(0.18 * hu, 0.26 * hu, c1) * _smoothstep(0.16 * hu, 0.24 * hu, c2) * _smoothstep(0.14 * hu, 0.21 * hu, c3)
            shape = shape * hole_mask - (1.0 - hole_mask) * 0.25

        alpha = _smoothstep(0.02, 0.09, shape)
        # Chispas / brasas anime desprendiéndose hacia arriba en cuadros 5..15
        if u > 0.25:
            hu = (u - 0.25) / 0.75
            for si in range(6):
                sx = math.sin(si * 2.1 + 0.7) * (0.28 + hu * 0.34)
                sy = 0.05 - hu * (0.45 + (si % 3) * 0.22)
                srad = (0.055 + (si % 2) * 0.025) * (1.0 - hu * 0.75)
                if srad > 0.008:
                    sd = np.sqrt(((xx - sx) * 1.4) ** 2 + ((yy - sy) * 0.75) ** 2)
                    alpha = np.maximum(alpha, _smoothstep(srad, srad * 0.35, sd) * (1.0 - hu * 0.4))

        fade = 1.0 - max(0.0, (u - 0.76) / 0.24) ** 1.5 * 0.7
        alpha *= fade

        # Cel-shading de fuego: borde cálido (0.72) -> llama media (0.90) -> núcleo blanco puro (1.0)
        core = _smoothstep(0.14, 0.26, shape)
        mid = _smoothstep(0.05, 0.13, shape)
        lum = np.clip(0.68 + 0.20 * mid + 0.12 * core, 0.0, 1.0)

        tile = _rgba_from_la(lum, alpha).resize((cell, cell), Image.Resampling.LANCZOS)
        sheet.paste(tile, ((idx % 4) * cell, (idx // 4) * cell))

    return sheet


# =============================================================================
# 3) IMPACT4.PNG (4x4, 1024x1024) — Estallido Sakuga con púas asimétricas y agujas
# =============================================================================
def gen_impact4(cell: int = 256) -> Image.Image:
    sheet = Image.new("RGBA", (cell * 4, cell * 4), (0, 0, 0, 0))
    S = cell * 2
    xx, yy, rr, aa = _make_grid(S)

    # 16 púas anime con longitudes y grosores variados (4 rayos dominantes + 12 secundarios)
    angles = np.linspace(0, TAU, 16, endpoint=False)
    rng = np.random.default_rng(42)
    angles = angles + rng.uniform(-0.07, 0.07, size=16)
    lengths = np.array([1.0 if i % 4 == 0 else (0.76 if i % 2 == 0 else 0.56) for i in range(16)], dtype=np.float32)
    lengths *= rng.uniform(0.88, 1.12, size=16)

    for idx in range(16):
        u = idx / 15.0
        exp_r = 0.26 + 0.72 * (1.0 - (1.0 - u) ** 2.2)
        inner_r = max(0.0, (u - 0.14) / 0.86) ** 1.25 * 0.82

        # Corona de púas afiladas tipo manga/TSB
        spike_env = np.zeros((S, S), dtype=np.float32)
        for ang, ln in zip(angles, lengths):
            da = np.abs(np.arctan2(np.sin(aa - ang), np.cos(aa - ang)))
            width = (0.14 if ln > 0.85 else 0.10) * (1.0 - 0.35 * u)
            tip = np.clip(1.0 - da / width, 0.0, 1.0) ** 1.55
            spike_env = np.maximum(spike_env, tip * ln)

        outer_boundary = exp_r * (0.48 + 0.54 * spike_env)
        outer_mask = _smoothstep(outer_boundary + 0.025, outer_boundary - 0.02, rr)

        # Hueco interior que se abre en forma de estrella limpia
        inner_boundary = inner_r * (0.72 + 0.20 * spike_env)
        inner_mask = _smoothstep(inner_boundary - 0.02, inner_boundary + 0.03, rr) if inner_r > 0.01 else np.ones_like(rr)

        alpha = outer_mask * inner_mask

        # Anillo fino de choque interior en cuadros 1..7
        if 0.06 < u < 0.55:
            ru = (u - 0.06) / 0.49
            r_ring = 0.14 + ru * 0.68
            ring_w = 0.032 * (1.0 - ru * 0.65)
            ring = _smoothstep(ring_w, 0.0, np.abs(rr - r_ring)) * (1.0 - ru) * 0.9
            alpha = np.maximum(alpha, ring)

        # Agujas cinéticas rápidas saliendo hacia afuera en cuadros 3..14
        if u > 0.18:
            nu = (u - 0.18) / 0.82
            for k in range(8):
                n_ang = k * (TAU / 8.0) + 0.22
                da = np.abs(np.arctan2(np.sin(aa - n_ang), np.cos(aa - n_ang)))
                r_mid = 0.35 + nu * 0.56
                r_len = 0.16 * (1.0 - nu * 0.5)
                needle = _smoothstep(0.022, 0.005, da) * _smoothstep(r_len, 0.0, np.abs(rr - r_mid)) * (1.0 - nu * 0.75)
                alpha = np.maximum(alpha, needle)

        fade = 1.0 - max(0.0, (u - 0.72) / 0.28) ** 1.4 * 0.8
        alpha *= fade
        # Luminancia anime: blanco puro en el núcleo y puntas brillantes
        lum = np.clip(0.84 + 0.16 * _smoothstep(0.15, 0.65, spike_env), 0.0, 1.0)

        tile = _rgba_from_la(lum, alpha).resize((cell, cell), Image.Resampling.LANCZOS)
        sheet.paste(tile, ((idx % 4) * cell, (idx // 4) * cell))

    return sheet


# =============================================================================
# 4) CIRCLE4.PNG (4x4, 1024x1024) — Anillos caligráficos de tinta/viento anime
# =============================================================================
def gen_circle4(cell: int = 256) -> Image.Image:
    sheet = Image.new("RGBA", (cell * 4, cell * 4), (0, 0, 0, 0))
    S = cell * 2
    xx, yy, rr, aa = _make_grid(S)

    for idx in range(16):
        u = idx / 15.0
        r0 = 0.24 + 0.68 * (1.0 - (1.0 - u) ** 2.0)
        thick = (0.19 - 0.145 * u)
        rot = u * 1.45

        # Variación orgánica tipo pincelada sumi-e / anime
        ang_w = aa + rot
        w_mod = 0.62 + 0.38 * np.sin(ang_w * 2.0 + 0.6) + 0.22 * np.cos(ang_w * 5.0 - u * 4.0)
        local_w = np.maximum(0.008, thick * np.clip(w_mod, 0.18, 1.25))

        # Grietas caligráficas que rompen el anillo en 3 arcos afilados conforme se expande
        gap_cut = np.ones_like(aa)
        if u > 0.15:
            gu = (u - 0.15) / 0.85
            for gi in range(3):
                ga = gi * (TAU / 3.0) - rot * 0.7 + 0.4
                da = np.abs(np.arctan2(np.sin(aa - ga), np.cos(aa - ga)))
                gw = 0.06 + gu * (0.42 if gi == 0 else 0.30)
                gap_cut *= _smoothstep(gw * 0.65, gw * 1.15, da)

        ring1 = _smoothstep(local_w, local_w * 0.22, np.abs(rr - r0)) * gap_cut

        # Segundo arco interior más fino y rápido para profundidad anime
        r2 = r0 * 0.78
        w2 = local_w * 0.45
        arc2_mask = _smoothstep(-0.1, 0.45, np.sin(ang_w * 2.0 + 2.2))
        ring2 = _smoothstep(w2, w2 * 0.2, np.abs(rr - r2)) * arc2_mask * (1.0 - u * 0.65) * 0.78

        alpha = np.maximum(ring1, ring2)
        fade = 1.0 - max(0.0, (u - 0.75) / 0.25) ** 1.4 * 0.82
        alpha *= fade
        lum = np.clip(0.80 + 0.20 * _smoothstep(0.3, 0.9, ring1), 0.0, 1.0)

        tile = _rgba_from_la(lum, alpha).resize((cell, cell), Image.Resampling.LANCZOS)
        sheet.paste(tile, ((idx % 4) * cell, (idx // 4) * cell))

    return sheet


# =============================================================================
# 5) SPRITES INDIVIDUALES ANIME (alta resolución, supersampling 2x)
# =============================================================================
def gen_glow(size: int = 256) -> Image.Image:
    _, _, rr, _ = _make_grid(size)
    core = np.exp(-rr * rr * 9.5)
    halo = np.exp(-rr * rr * 2.8) * 0.55
    a = np.clip((core + halo) * _smoothstep(1.0, 0.72, rr), 0.0, 1.0)
    lum = np.clip(0.82 + 0.18 * core, 0.0, 1.0)
    return _rgba_from_la(lum, a)


def gen_dot(size: int = 128) -> Image.Image:
    _, _, rr, _ = _make_grid(size)
    a = np.clip(_smoothstep(0.88, 0.34, rr) * 0.75 + _smoothstep(0.46, 0.12, rr) * 0.55, 0.0, 1.0)
    lum = np.clip(0.85 + 0.15 * _smoothstep(0.45, 0.1, rr), 0.0, 1.0)
    return _rgba_from_la(lum, a)


def gen_ring(size: int = 512) -> Image.Image:
    _, _, rr, aa = _make_grid(size)
    striations = 0.88 + 0.12 * np.sin(aa * 24.0) * np.cos(aa * 7.0)
    outer_rim = _smoothstep(0.045, 0.0, np.abs(rr - 0.82))
    inner_glow = _smoothstep(0.56, 0.82, rr) * _smoothstep(0.92, 0.80, rr) * 0.72 * striations
    a = np.clip(np.maximum(outer_rim, inner_glow), 0.0, 1.0)
    lum = np.clip(0.76 + 0.24 * outer_rim, 0.0, 1.0)
    return _rgba_from_la(lum, a)


def gen_crescent(size: int = 512) -> Image.Image:
    """Corte anime afilado tipo hoja con filo blanco brillante y estelas suaves de velocidad."""
    xx, yy, rr, aa = _make_grid(size)
    r_out = np.sqrt((xx * 1.02) ** 2 + (yy - 0.22) ** 2)
    r_in = np.sqrt((xx * 0.94) ** 2 + (yy - 0.54) ** 2)
    body = _smoothstep(0.94, 0.87, r_out) * _smoothstep(0.70, 0.86, r_in) * _smoothstep(0.32, 0.04, yy)
    edge = _smoothstep(0.048, 0.0, np.abs(r_out - 0.90)) * _smoothstep(0.72, 0.82, r_in) * _smoothstep(0.28, 0.04, yy)
    # Estelas sutiles a lo largo del arco (suaves, sin bandas duras)
    streaks = 0.86 + 0.14 * np.sin(r_out * 38.0 + xx * 4.0) * _smoothstep(0.90, 0.72, r_out)
    a = np.clip(np.maximum(edge, body * streaks), 0.0, 1.0)
    lum = np.clip(0.74 + 0.26 * _smoothstep(0.76, 0.91, r_out) + 0.22 * edge, 0.0, 1.0)
    return _rgba_from_la(lum, a)


def gen_halfring(size: int = 512) -> Image.Image:
    """Arco caligráfico de tajo con puntas afiladas y doble cinta de viento."""
    xx, yy, rr, aa = _make_grid(size)
    theta = np.arctan2(-yy, xx)  # 0=der, pi/2=arriba, pi=izq
    taper = np.maximum(0.0, np.sin(np.clip((theta - 0.14) / (math.pi - 0.28), 0.0, 1.0) * math.pi)) ** 0.80
    valid = (theta > 0.14) & (theta < math.pi - 0.14) & (taper > 0.02)

    w1 = np.maximum(0.002, 0.082 * taper)
    arc1 = _smoothstep(w1, w1 * 0.22, np.abs(rr - 0.76)) * valid * _smoothstep(0.02, 0.14, taper)
    w2 = np.maximum(0.002, 0.040 * (taper ** 1.1))
    arc2 = _smoothstep(w2, w2 * 0.22, np.abs(rr - 0.63)) * valid * _smoothstep(0.05, 0.20, taper) * 0.72
    w3 = np.maximum(0.002, 0.024 * (taper ** 1.25))
    arc3 = _smoothstep(w3, w3 * 0.22, np.abs(rr - 0.86)) * valid * _smoothstep(0.05, 0.20, taper) * 0.62

    a = np.clip(np.maximum(arc1, np.maximum(arc2, arc3)), 0.0, 1.0)
    lum = np.clip(0.76 + 0.24 * arc1, 0.0, 1.0)
    return _rgba_from_la(lum, a)


def gen_wind(size: int = 512) -> Image.Image:
    """Remolino de cintas de viento anime con curvas caligráficas."""
    xx, yy, rr, aa = _make_grid(size)
    a = np.zeros_like(rr)
    ribbons = [
        (0.78, 0.052, 0.2, 3.8, 0.95),
        (0.62, 0.042, 1.8, 4.1, 0.85),
        (0.46, 0.032, 3.7, 3.5, 0.75),
        (0.86, 0.028, 4.8, 2.8, 0.65),
        (0.54, 0.024, 0.9, 2.9, 0.60),
    ]
    for r_base, w_base, a0, span, strength in ribbons:
        # Espiral sutil: radio varía ligeramente con ángulo
        da = (aa - a0) % TAU
        in_span = da < span
        u = np.clip(da / span, 0.0, 1.0)
        taper = np.maximum(0.0, np.sin(u * math.pi)) ** 0.8
        r_target = r_base - u * 0.14
        w = np.maximum(0.004, w_base * taper)
        rib = _smoothstep(w, w * 0.2, np.abs(rr - r_target)) * in_span * strength
        a = np.maximum(a, rib)
    lum = np.clip(0.80 + 0.20 * a, 0.0, 1.0)
    return _rgba_from_la(lum, a)


def gen_star(size: int = 256) -> Image.Image:
    """Destello anime 4 puntas + 4 diagonales con núcleo luminoso."""
    xx, yy, rr, _ = _make_grid(size)
    ax, ay = np.abs(xx), np.abs(yy)
    # Cruz principal ultra afilada
    h_ray = _smoothstep(0.11 * (1.0 - ax * 0.82), 0.008, ay) * _smoothstep(0.98, 0.12, ax)
    v_ray = _smoothstep(0.11 * (1.0 - ay * 0.82), 0.008, ax) * _smoothstep(0.98, 0.12, ay)
    # Diagonales secundarias
    d1 = np.abs(xx + yy) * 0.7071
    d2 = np.abs(xx - yy) * 0.7071
    diag1 = _smoothstep(0.055 * (1.0 - d2 * 1.4), 0.006, d1) * _smoothstep(0.54, 0.08, d2) * 0.78
    diag2 = _smoothstep(0.055 * (1.0 - d1 * 1.4), 0.006, d2) * _smoothstep(0.54, 0.08, d1) * 0.78
    core = np.exp(-rr * rr * 22.0)
    a = np.clip(np.maximum.reduce([h_ray, v_ray, diag1, diag2, core]), 0.0, 1.0)
    lum = np.clip(0.86 + 0.14 * core, 0.0, 1.0)
    return _rgba_from_la(lum, a)


def gen_spark(size: int = 128) -> Image.Image:
    """Aguja/chispa anime afilada con núcleo brillante."""
    xx, yy, _, _ = _make_grid(size)
    ax, ay = np.abs(xx), np.abs(yy)
    half_w = 0.22 * np.clip(1.0 - ay, 0.0, 1.0) ** 1.15
    body = _smoothstep(half_w + 0.025, half_w * 0.25, ax) * _smoothstep(0.98, 0.65, ay)
    core = _smoothstep(half_w * 0.45 + 0.01, 0.0, ax) * _smoothstep(0.80, 0.10, ay)
    a = np.clip(body, 0.0, 1.0)
    lum = np.clip(0.80 + 0.20 * core, 0.0, 1.0)
    return _rgba_from_la(lum, a)


def gen_bolt(size: int = 256) -> Image.Image:
    """Rayo anime quebrado con núcleo blanco, halo eléctrico y bifurcaciones afiladas."""
    S = size * 2
    glow_img = Image.new("L", (S, S), 0)
    core_img = Image.new("L", (S, S), 0)
    dg = ImageDraw.Draw(glow_img)
    dc = ImageDraw.Draw(core_img)

    main_pts = [
        (0.52, 0.04), (0.36, 0.21), (0.64, 0.35), (0.30, 0.54),
        (0.66, 0.69), (0.42, 0.85), (0.50, 0.97),
    ]
    branches = [
        [(0.36, 0.21), (0.19, 0.31), (0.14, 0.42)],
        [(0.64, 0.35), (0.82, 0.44), (0.87, 0.55)],
        [(0.30, 0.54), (0.16, 0.66), (0.20, 0.76)],
        [(0.66, 0.69), (0.80, 0.80)],
    ]

    def px(pts):
        return [(p[0] * S, p[1] * S) for p in pts]

    dg.line(px(main_pts), fill=220, width=int(S * 0.075), joint="curve")
    for br in branches:
        dg.line(px(br), fill=175, width=int(S * 0.036), joint="curve")
    glow_img = glow_img.filter(ImageFilter.GaussianBlur(radius=S * 0.022))

    dc.line(px(main_pts), fill=255, width=int(S * 0.030), joint="curve")
    for br in branches:
        dc.line(px(br), fill=230, width=int(S * 0.015), joint="curve")

    g_arr = np.asarray(glow_img, dtype=np.float32) / 255.0
    c_arr = np.asarray(core_img, dtype=np.float32) / 255.0
    a = np.clip(np.maximum(c_arr, g_arr * 0.92), 0.0, 1.0)
    lum = np.clip(0.75 + 0.25 * c_arr, 0.0, 1.0)
    return _rgba_from_la(lum, a).resize((size, size), Image.Resampling.LANCZOS)


def gen_crack(size: int = 512) -> Image.Image:
    """Grieta radial anime de cráter con fisuras principales gruesas y ramificaciones finas."""
    S = size * 2
    img = Image.new("L", (S, S), 0)
    d = ImageDraw.Draw(img)
    cx, cy = S * 0.5, S * 0.5
    rng = np.random.default_rng(77)

    # 9 grietas radiales principales con quiebres angulosos + ramas secundarias
    for i in range(9):
        base_a = (i / 9.0) * TAU + rng.uniform(-0.14, 0.14)
        max_r = S * rng.uniform(0.36, 0.47)
        segs = 6
        pts = [(cx, cy)]
        cur_a = base_a
        for k in range(1, segs + 1):
            r = max_r * (k / segs)
            cur_a += rng.uniform(-0.22, 0.22)
            pts.append((cx + math.cos(cur_a) * r, cy + math.sin(cur_a) * r))
        # Dibuja afinando del centro hacia la punta
        for k in range(len(pts) - 1):
            w = max(2, int((1.0 - k / len(pts)) * S * 0.022))
            d.line([pts[k], pts[k + 1]], fill=255, width=w)
            # Rama secundaria en segmentos intermedios
            if k in (1, 2, 3) and rng.random() < 0.78:
                ba = base_a + rng.choice([-1, 1]) * rng.uniform(0.42, 0.92)
                blen = S * rng.uniform(0.08, 0.16)
                p0 = pts[k + 1]
                p1 = (p0[0] + math.cos(ba) * blen * 0.55, p0[1] + math.sin(ba) * blen * 0.55)
                p2 = (p1[0] + math.cos(ba + rng.uniform(-0.3, 0.3)) * blen * 0.55, p1[1] + math.sin(ba + rng.uniform(-0.3, 0.3)) * blen * 0.55)
                d.line([p0, p1, p2], fill=220, width=max(2, int(w * 0.55)))

    # Centro de impacto quebrado
    cr = S * 0.048
    d.ellipse((cx - cr, cy - cr, cx + cr, cy + cr), fill=255)

    arr = np.asarray(img, dtype=np.float32) / 255.0
    return _rgba_from_la(np.ones_like(arr), arr).resize((size, size), Image.Resampling.LANCZOS)


# =============================================================================
# VISTA PREVIA COMPACTA (_vista_previa.png)
# =============================================================================
def build_preview(imgs: dict[str, Image.Image]) -> Image.Image:
    order = [
        ("glow", "glow"), ("ring", "ring"), ("crescent", "crescent"), ("halfring", "halfring"), ("wind", "wind"),
        ("smoke4", "smoke4 (4x4)"), ("fire4", "fire4 (4x4)"), ("impact4", "impact4 (4x4)"), ("circle4", "circle4 (4x4)"), ("dot", "dot"),
        ("spark", "spark"), ("star", "star"), ("bolt", "bolt"), ("crack", "crack"),
    ]
    cw, ch = 220, 244
    bg = Image.new("RGB", (cw * 5, ch * 3), (18, 22, 30))
    draw = ImageDraw.Draw(bg)
    for i, (key, label) in enumerate(order):
        gx, gy = (i % 5) * cw, (i // 5) * ch
        im = imgs[key].resize((196, 196), Image.Resampling.LANCZOS)
        bg.paste(im, (gx + 12, gy + 12), im)
        draw.text((gx + 14, gy + 216), label, fill=(185, 200, 220))
    return bg


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    imgs = {
        "smoke4": gen_smoke4(256),
        "fire4": gen_fire4(256),
        "impact4": gen_impact4(256),
        "circle4": gen_circle4(256),
        "glow": gen_glow(256),
        "ring": gen_ring(512),
        "crescent": gen_crescent(512),
        "halfring": gen_halfring(512),
        "wind": gen_wind(512),
        "dot": gen_dot(128),
        "spark": gen_spark(128),
        "star": gen_star(256),
        "bolt": gen_bolt(256),
        "crack": gen_crack(512),
    }
    for name, im in imgs.items():
        p = OUT_DIR / f"{name}.png"
        im.save(p, optimize=True)
        print(f"  -> {p.name:16s} {im.size[0]:4d}x{im.size[1]:4d} ({p.stat().st_size // 1024:3d} KB)")

    prev = build_preview(imgs)
    prev_p = OUT_DIR / "_vista_previa.png"
    prev.save(prev_p, optimize=True)
    print(f"Vista previa guardada: {prev_p}")


if __name__ == "__main__":
    main()
