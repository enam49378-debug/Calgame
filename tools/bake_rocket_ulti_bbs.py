"""Hornea la cinemática completa de Despertar de Rocket/Chara desde BBS (.dat) a js/graficos/rocket_ulti_bbs.js.
Usa tools/bbs_a_clip.py (fórmulas exactas del mod bbs-cml-3.0) para los cuerpos y ojos de Rocket y Chara,
y añade las nuevas funciones BBS del juego:
  - Color y transparencia (ARGB -> r, g, b, a)
  - Visibilidad y transformación de props adjuntos (Cuchillo BBS de Chara)
  - Imágenes/billboards relativas a la cámara (Relativismo: FIGHT, ACT, ITEM, MERCY)
  - Oscurecimiento total en tick 8 (0.40s) solo para el cliente local
"""
import bisect
import json
import math
import subprocess
import sys
import tempfile
from pathlib import Path

TOOLS = Path(__file__).resolve().parent
sys.path.insert(0, str(TOOLS))
from bbsparse import load

FILM_PATH = Path(r"f:\Modrinth app\profiles\bbs cml 3.0\saves\Calfigts\bbs\films\CalFight\Rocket\Ulti\cinematica_ulti.2026_12_17_20_17_07.2026_12_17_20_53_46.2026_12_17_21_49_35.dat")
OUT_PATH = Path(r"F:\blockstrike\js\graficos\rocket_ulti_bbs.js")

TPS = 20.0
FPS = 30.0
TR_TRACKS = ("transform", "transform_overlay", "transform_overlay0", "transform_overlay1", "transform_overlay2", "transform_overlay3", "transform_overlay4")
PROP0_TR = ("0/transform", "0/transform_overlay", "0/transform_overlay0", "0/transform_overlay1")
FIELDS = ("t", "r", "s")
DEFAULT = (0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 1.0, 1.0)

UI_TEX_MAP = {
    "assets:fight_normal.png": "assets/ui_undertale/fight_normal.png",
    "assets:act_normal.png": "assets/ui_undertale/act_normal.png",
    "assets:item_normal.png": "assets/ui_undertale/item_normal.png",
    "assets:mercy_normal.png": "assets/ui_undertale/mercy_normal.png",
}


def cubic_hermite(w, x, y, z, u, m, n):
    return (
        (2 * u**3 - 3 * u * u + 1) * x
        + (u**3 - 2 * u * u + u) * (y - w) * m
        + (-2 * u**3 + 3 * u * u) * y
        + (u**3 - u * u) * (z - x) * n
    )


def ease(kind, u):
    u = max(0.0, min(1.0, u))
    if kind in ("constant", "const", "step"):
        return 0.0
    if kind == "smoothstep":
        return u * u * (3.0 - 2.0 * u)
    if kind == "smootherstep":
        return u * u * u * (u * (6.0 * u - 15.0) + 10.0)
    if kind == "exp_out":
        return 1.0 if u >= 1.0 else (1.0 - math.pow(2.0, -10.0 * u)) / (1.0 - math.pow(2.0, -10.0))
    if kind == "exp_in":
        return 0.0 if u <= 0.0 else (math.pow(2.0, 10.0 * (u - 1.0)) - math.pow(2.0, -10.0)) / (1.0 - math.pow(2.0, -10.0))
    if kind == "back_out":
        c1 = 1.70158
        c3 = c1 + 1.0
        return 1.0 + c3 * math.pow(u - 1.0, 3) + c1 * math.pow(u - 1.0, 2)
    if kind == "back_in":
        c1 = 1.70158
        c3 = c1 + 1.0
        return c3 * u * u * u - c1 * u * u
    if kind == "back_in_out":
        c1 = 1.70158
        c2 = c1 * 1.525
        if u < 0.5:
            return (math.pow(2 * u, 2) * ((c2 + 1) * 2 * u - c2)) / 2
        return (math.pow(2 * u - 2, 2) * ((c2 + 1) * (u * 2 - 2) + c2) + 2) / 2
    return u


def sample_pose_track(frames, tick):
    if not frames:
        return DEFAULT
    frames = sorted(frames, key=lambda q: q["tick"])

    def get_val(fr):
        v = fr.get("value") or {}
        return tuple(val for f, st in zip(FIELDS, (0, 3, 6)) for val in v.get(f, DEFAULT[st:st + 3]))

    times = [fr["tick"] for fr in frames]
    i = bisect.bisect_right(times, tick) - 1
    if i < 0:
        return get_val(frames[0])
    if i >= len(frames) - 1:
        return get_val(frames[-1])
    a, b = get_val(frames[i]), get_val(frames[i + 1])
    h = times[i + 1] - times[i]
    if h <= 0:
        return b
    u = (tick - times[i]) / h
    kind = frames[i].get("interp") or "linear"
    if kind == "hermite":
        before = max(i - 1, 0)
        after = min(i + 2, len(frames) - 1)
        prev, nxt = get_val(frames[before]), get_val(frames[after])
        m = h / (times[i + 1] - times[before]) if times[i + 1] != times[before] else 1.0
        n = h / (times[after] - times[i]) if times[after] != times[i] else 1.0
        return tuple(cubic_hermite(w, x, y, z, u, m, n) for w, x, y, z in zip(prev, a, b, nxt))
    e = ease(kind, u)
    return tuple(x + (y - x) * e for x, y in zip(a, b))


def combine(a, b):
    return tuple(x + y if i < 6 else x * y for i, (x, y) in enumerate(zip(a, b)))


def sample_scalar(kfs, tick, default=0.0):
    if not kfs:
        return default
    kfs = sorted(kfs, key=lambda q: q["tick"])
    times = [q["tick"] for q in kfs]
    i = bisect.bisect_right(times, tick) - 1
    if i < 0:
        return float(kfs[0]["value"])
    if i >= len(kfs) - 1:
        return float(kfs[-1]["value"])
    a, b = kfs[i], kfs[i + 1]
    dur = float(a.get("duration") or 0) or (b["tick"] - a["tick"])
    if dur <= 0:
        return float(b["value"])
    u = max(0.0, min(1.0, (tick - a["tick"]) / dur))
    kind = a.get("interp") or "linear"
    va, vb = float(a["value"]), float(b["value"])
    if kind in ("hermite", "monotone"):
        pre = float(kfs[max(i - 1, 0)]["value"])
        nxt = float(kfs[min(i + 2, len(kfs) - 1)]["value"])
        t_prev = kfs[max(i - 1, 0)]["tick"]
        t_next = kfs[min(i + 2, len(kfs) - 1)]["tick"]
        m = dur / (b["tick"] - t_prev) if b["tick"] != t_prev else 1.0
        n = dur / (t_next - a["tick"]) if t_next != a["tick"] else 1.0
        return cubic_hermite(pre, va, vb, nxt, u, m, n)
    return va + (vb - va) * ease(kind, u)


def argb_to_rgba(v):
    iv = int(v) & 0xFFFFFFFF
    return (((iv >> 16) & 0xFF) / 255.0, ((iv >> 8) & 0xFF) / 255.0, (iv & 0xFF) / 255.0, ((iv >> 24) & 0xFF) / 255.0)


def sample_color(kfs, tick, default=-1):
    if not kfs:
        return argb_to_rgba(default)
    kfs = sorted(kfs, key=lambda q: q["tick"])
    times = [q["tick"] for q in kfs]
    i = bisect.bisect_right(times, tick) - 1
    if i < 0:
        return argb_to_rgba(kfs[0]["value"])
    if i >= len(kfs) - 1:
        return argb_to_rgba(kfs[-1]["value"])
    a, b = argb_to_rgba(kfs[i]["value"]), argb_to_rgba(kfs[i + 1]["value"])
    h = times[i + 1] - times[i]
    if h <= 0:
        return b
    u = max(0.0, min(1.0, (tick - times[i]) / h))
    e = ease(kfs[i].get("interp") or "linear", u)
    return tuple(max(0.0, min(1.0, x + (y - x) * e)) for x, y in zip(a, b))


def rn(v, d=3):
    return 0 if abs(v) < 1e-4 else round(v, d)


def run_bbs_clip(replay_idx):
    with tempfile.NamedTemporaryFile(suffix=".json", delete=False) as tf:
        tmp = Path(tf.name)
    try:
        subprocess.run(
            [sys.executable, str(TOOLS / "bbs_a_clip.py"), str(FILM_PATH), str(tmp), "once", f"replay={replay_idx}", "avance", "--sin-suelo"],
            check=True,
        )
        c = json.loads(tmp.read_text(encoding="utf-8"))
    finally:
        tmp.unlink(missing_ok=True)
    # Compactar a 30 fps (cada 2 muestras + última) para mantener liviano el JS
    s = c["samples"]
    c["samples"] = [[rn(x, 3) for x in row] for row in (s[::2] + ([s[-1]] if (len(s) - 1) % 2 else []))]
    return c


def main():
    film, consumed, total, _ = load(str(FILM_PATH))
    assert consumed == total, f"incomplete read {consumed}/{total}"

    cam_clip = film["camera"][0]
    cam_t0 = float(cam_clip.get("tick") or 0)
    total_ticks = float(cam_clip.get("duration") or 204.0)
    dur_sec = total_ticks / TPS
    n_frames = int(round(dur_sec * FPS))

    r0 = film["replays"][0]
    rk0 = r0["keyframes"]
    Y0 = float(rk0["yaw"]["keyframes"][0]["value"])
    OX = float(rk0["x"]["keyframes"][0]["value"])
    OY = float(rk0["y"]["keyframes"][0]["value"])
    OZ = float(rk0["z"]["keyframes"][0]["value"])
    sy, cy = math.sin(math.radians(Y0)), math.cos(math.radians(Y0))

    def to_local(wx, wy, wz):
        dx, dz = wx - OX, wz - OZ
        fwd_v = dx * -sy + dz * cy
        left_v = dx * cy + dz * sy
        return -left_v, wy - OY, fwd_v

    # 1. Cámara exacta BBS (mismo marco que bbs_escena.py y game.js case 'bb')
    c_ch = {k: cam_clip[k]["keyframes"] for k in ("x", "y", "z", "yaw", "pitch", "roll", "fov")}
    cam_frames = []
    for fi in range(n_frames + 1):
        tk = fi * TPS / FPS - cam_t0
        rx, ry, rz = to_local(sample_scalar(c_ch["x"], tk), sample_scalar(c_ch["y"], tk), sample_scalar(c_ch["z"], tk))
        cam_frames.append([
            rn(rx, 4), rn(ry, 4), rn(rz, 4),
            rn(sample_scalar(c_ch["yaw"], tk) + 180.0 - Y0, 4),
            rn(sample_scalar(c_ch["pitch"], tk), 4),
            rn(sample_scalar(c_ch["roll"], tk), 4),
            rn(sample_scalar(c_ch["fov"], tk, 45.0), 4),
        ])

    # 2. Clips EXACTOS del mod BBS via tools/bbs_a_clip.py (cuerpo entero + huesos + ojos 3D)
    rkt_clip = run_bbs_clip(0)
    chr_clip = run_bbs_clip(1)

    # 3. Color/Transparencia ARGB y Cuchillo BBS de Chara (Replay 1)
    r1 = film["replays"][1]
    p1 = {k: v["keyframes"] for k, v in (r1.get("properties") or {}).items() if isinstance(v, dict) and v.get("keyframes")}
    k_layers = [p1[k] for k in PROP0_TR if p1.get(k)]
    k_vis_kfs = p1.get("0/visible", [])
    col_kfs = p1.get("color", [])
    chr_rgba, chr_kvis, chr_ktr = [], [], []
    for fi in range(n_frames + 1):
        tk = fi * TPS / FPS
        chr_rgba.append([rn(v, 3) for v in sample_color(col_kfs, tk, -1)])
        chr_kvis.append(1 if sample_scalar(k_vis_kfs, tk, 1.0) >= 0.5 else 0)
        kv = DEFAULT
        for frames in k_layers:
            kv = combine(kv, sample_pose_track(frames, tk))
        chr_ktr.append([rn(v, 3) for v in kv])

    # 4. Billboards relativos a la cámara (FIGHT, ACT, ITEM, MERCY)
    billboards = []
    for rp in film["replays"][2:]:
        f = rp.get("form", {})
        if f.get("id") != "bbs:billboard":
            continue
        props = {k: v["keyframes"] for k, v in (rp.get("properties") or {}).items() if isinstance(v, dict) and v.get("keyframes")}
        tr_layers = [props[k] for k in TR_TRACKS if props.get(k)]
        vis_kfs = props.get("visible", [])
        col_kfs = props.get("color", [])
        ro = rp.get("relativeOffset") or {}
        rel_off = [rn(float(ro.get("x", 0))), rn(float(ro.get("y", 0))), rn(float(ro.get("z", 0.75)))]
        tex = UI_TEX_MAP.get(f.get("texture", ""), f.get("texture", ""))
        frames_out = []
        for fi in range(n_frames + 1):
            tk = fi * TPS / FPS
            vis = 1 if sample_scalar(vis_kfs, tk, 1.0) >= 0.5 else 0
            fv = DEFAULT
            for frames in tr_layers:
                fv = combine(fv, sample_pose_track(frames, tk))
            a = sample_color(col_kfs, tk, f.get("color", -1))[3] if col_kfs else 1.0
            frames_out.append([vis, rn(a, 3)] + [rn(v, 3) for v in fv])
        billboards.append({"tex": tex, "rel": int(rp.get("relative") or 0), "relOff": rel_off, "frames": frames_out})

    payload = {
        "fps": FPS,
        "dur": round(dur_sec, 4),
        "blackoutAt": 8.0 / TPS,
        "cam": cam_frames,
        "rktClip": rkt_clip,
        "chrClip": chr_clip,
        "chrRgba": chr_rgba,
        "chrKnifeVis": chr_kvis,
        "chrKnifeTr": chr_ktr,
        "ui": billboards,
    }
    OUT_PATH.write_text(
        "// Cinemática BBS exacta de Despertar de Rocket -> Chara (generado por tools/bake_rocket_ulti_bbs.py).\n"
        "window.CF_ROCKET_ULTI_BBS = " + json.dumps(payload, separators=(",", ":")) + ";\n",
        encoding="utf-8",
    )
    print(f"OK -> {OUT_PATH} ({OUT_PATH.stat().st_size // 1024} KB), dur={dur_sec:.2f}s, ui={len(billboards)}")


if __name__ == "__main__":
    main()
