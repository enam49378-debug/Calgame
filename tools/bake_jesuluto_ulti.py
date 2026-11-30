"""Hornea animacion y camara exactas de 1.dat (BBS) para el Despertar de Jesuluto."""
import json
import math
import re
import sys
from pathlib import Path
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from bbsparse import load

FILM_PATH = Path(r"f:\Modrinth app\profiles\bbs cml 3.0\saves\Calfigts\bbs\films\Animicionesdeulti\Javi\1.dat")
OUT_PATH = Path(r"f:\blockstrike\js\graficos\jesuluto_ulti_clip.js")
REPO_ROOT = Path(r"f:\blockstrike")

TPS = 20.0
FPS = 60.0
BODY_TRACKS = ("pose", "pose_overlay", "pose_overlay0", "pose_overlay1", "pose_overlay2")
TR_TRACKS = ("transform", "transform_overlay", "transform_overlay0", "transform_overlay1", "transform_overlay2", "transform_overlay3", "transform_overlay4")
FIELDS = ("t", "r", "s")
DEFAULT = (0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 1.0, 1.0)
BONES = ("head", "low_body", "left_arm", "right_arm", "left_leg", "right_leg")


def cubic_hermite(w, x, y, z, u, m, n):
    return (
        (2 * u**3 - 3 * u * u + 1) * x
        + (u**3 - 2 * u * u + u) * (y - w) * m
        + (-2 * u**3 + 3 * u * u) * y
        + (u**3 - u * u) * (z - x) * n
    )


def sample_pose_track(frames, tick, bone):
    if not frames:
        return DEFAULT
    def get_val(fr):
        v = fr.get("value") or {}
        if bone is not None:
            v = (v.get("pose") or {}).get(bone) or {}
        return tuple(val for f, st in zip(FIELDS, (0, 3, 6)) for val in v.get(f, DEFAULT[st:st + 3]))

    times = [fr["tick"] for fr in frames]
    import bisect
    i = bisect.bisect_right(times, tick) - 1
    if i < 0:
        return get_val(frames[0])
    if i >= len(frames) - 1:
        return get_val(frames[-1])
    a = get_val(frames[i])
    b = get_val(frames[i + 1])
    h = times[i + 1] - times[i]
    if h <= 0:
        return b
    u = (tick - times[i]) / h
    kind = frames[i].get("interp") or "linear"
    if kind == "constant":
        return a
    if kind == "exp_out":
        e = 1.0 - math.pow(2.0, -10.0 * u) if u < 1.0 else 1.0
        return tuple(x + (y - x) * e for x, y in zip(a, b))
    if kind != "hermite":
        return tuple(x + (y - x) * u for x, y in zip(a, b))
    before = max(i - 1, 0)
    after = min(i + 2, len(frames) - 1)
    prev = get_val(frames[before])
    nxt = get_val(frames[after])
    m = h / (times[i + 1] - times[before]) if times[i + 1] != times[before] else 1.0
    n = h / (times[after] - times[i]) if times[after] != times[i] else 1.0
    return tuple(cubic_hermite(w, x, y, z, u, m, n) for w, x, y, z in zip(prev, a, b, nxt))


def combine(a, b):
    return tuple(x + y if i < 6 else x * y for i, (x, y) in enumerate(zip(a, b)))


def sample_scalar(kfs, tick, default=0.0):
    if not kfs:
        return default
    import bisect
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
    if kind in ("constant", "const", "step"):
        return va
    if kind == "smoothstep":
        e = u * u * (3.0 - 2.0 * u)
    elif kind == "smootherstep":
        e = u * u * u * (u * (6.0 * u - 15.0) + 10.0)
    elif kind == "exp_out":
        e = 1.0 if u >= 1.0 else (1.0 - math.pow(2.0, -10.0 * u)) / (1.0 - math.pow(2.0, -10.0))
    elif kind == "exp_in":
        e = 0.0 if u <= 0.0 else (math.pow(2.0, 10.0 * (u - 1.0)) - math.pow(2.0, -10.0)) / (1.0 - math.pow(2.0, -10.0))
    elif kind in ("hermite", "monotone"):
        pre = float(kfs[max(i - 1, 0)]["value"])
        nxt = float(kfs[min(i + 2, len(kfs) - 1)]["value"])
        t_prev = kfs[max(i - 1, 0)]["tick"]
        t_next = kfs[min(i + 2, len(kfs) - 1)]["tick"]
        m = dur / (b["tick"] - t_prev) if b["tick"] != t_prev else 1.0
        n = dur / (t_next - a["tick"]) if t_next != a["tick"] else 1.0
        return cubic_hermite(pre, va, vb, nxt, u, m, n)
    else:
        e = u
    return va + (vb - va) * e


def main():
    film, consumed, total, _ = load(str(FILM_PATH))
    assert consumed == total, f"incomplete read {consumed}/{total}"
    rp = film["replays"][1]
    assert rp["form"]["model"] == "Rigs personales/Yo"
    props = {k: v["keyframes"] for k, v in rp["properties"].items() if isinstance(v, dict) and v.get("keyframes")}

    cam_clip = film["camera"][0]
    cam_t0 = float(cam_clip.get("tick") or 0)
    cam_dur_ticks = float(cam_clip.get("duration") or 57.0)
    anim_max_tick = max(
        [kf["tick"] for k in BODY_TRACKS + TR_TRACKS for kf in props.get(k, [])] + [48.0]
    )
    total_ticks = max(cam_t0 + cam_dur_ticks, anim_max_tick)
    dur_sec = total_ticks / TPS
    n_frames = int(round(dur_sec * FPS))

    # 1. Hornear huesos + film_root (con transform * 16 px y ejes reales de entidad para jlBlendClip!)
    # En jlBlendClip: pos = bind + (-v0*PX, +v1*PX, -v2*PX), rot = Euler(-v3, +v4, -v5, 'ZYX')
    # Como BBS transform ya está en espacio de entidad (+X izq, +Y arriba, +Z adelante, rot +ZYX),
    # guardamos [-tx*16, +ty*16, -tz*16, -rx, +ry, -rz] para que al entrar en jlBlendClip quede (+tx, +ty, +tz, +rx, +ry, +rz)!
    pose_layers = {b: [] for b in BONES}
    for prop in BODY_TRACKS:
        frames = props.get(prop, [])
        used = {b for fr in frames for b in ((fr.get("value") or {}).get("pose") or {})}
        for b in BONES:
            if b in used:
                pose_layers[b].append((frames, b))

    tr_layers = [(props[prop], None) for prop in TR_TRACKS if props.get(prop)]

    bones_out = {b: [] for b in BONES}
    bones_out["film_root"] = []
    for fi in range(n_frames + 1):
        tk = fi * TPS / FPS
        for b in BONES:
            vals = DEFAULT
            for frames, target in pose_layers[b]:
                vals = combine(vals, sample_pose_track(frames, tk, target))
            bones_out[b].append([round(v, 4) if abs(v) > 1e-5 else 0 for v in vals])
        fr_vals = DEFAULT
        for frames, target in tr_layers:
            fr_vals = combine(fr_vals, sample_pose_track(frames, tk, target))
        # Convertir bloques -> píxeles y cancelar el -1 de jlBlendClip en x/z/rx/rz
        row = [
            round(-fr_vals[0] * 16.0, 4) if abs(fr_vals[0]) > 1e-5 else 0,
            round(fr_vals[1] * 16.0, 4) if abs(fr_vals[1]) > 1e-5 else 0,
            round(-fr_vals[2] * 16.0, 4) if abs(fr_vals[2]) > 1e-5 else 0,
            round(-fr_vals[3], 4) if abs(fr_vals[3]) > 1e-5 else 0,
            round(fr_vals[4], 4) if abs(fr_vals[4]) > 1e-5 else 0,
            round(-fr_vals[5], 4) if abs(fr_vals[5]) > 1e-5 else 0,
            round(fr_vals[6], 4),
            round(fr_vals[7], 4),
            round(fr_vals[8], 4),
        ]
        bones_out["film_root"].append(row)

    # 2. Hornear cámara exacta de 1.dat (mismo marco que bbs_escena.py + game.js case 'bb': [t, right, up, fwd, yawDeg, pitchDeg, rollDeg, fov])
    rkfs = rp["keyframes"]
    Y0 = float(rkfs["yaw"]["keyframes"][0]["value"])
    OX = float(rkfs["x"]["keyframes"][0]["value"])
    OY = float(rkfs["y"]["keyframes"][0]["value"])
    OZ = float(rkfs["z"]["keyframes"][0]["value"])
    sy, cy = math.sin(math.radians(Y0)), math.cos(math.radians(Y0))

    def to_local(wx, wy, wz):
        dx, dz = wx - OX, wz - OZ
        fwd_v = dx * -sy + dz * cy
        left_v = dx * cy + dz * sy
        return -left_v, wy - OY, fwd_v

    c_ch = {k: cam_clip[k]["keyframes"] for k in ("x", "y", "z", "yaw", "pitch", "roll", "fov")}

    def sample_cam(t_sec):
        tk = t_sec * TPS - cam_t0
        rx, ry, rz = to_local(
            sample_scalar(c_ch["x"], tk),
            sample_scalar(c_ch["y"], tk),
            sample_scalar(c_ch["z"], tk),
        )
        return [
            round(t_sec, 4),
            round(rx, 4),
            round(ry, 4),
            round(rz, 4),
            round(sample_scalar(c_ch["yaw"], tk) + 180.0 - Y0, 4),
            round(sample_scalar(c_ch["pitch"], tk), 4),
            round(sample_scalar(c_ch["roll"], tk), 4),
            round(sample_scalar(c_ch["fov"], tk, 45.0), 4),
        ]

    # Detectar cortes 'constant' para evitar interpolar entre planos al cruzar el corte
    cut_ticks = sorted({
        float(q2["tick"])
        for k in ("x", "y", "z", "yaw", "pitch")
        for idx, q in enumerate(sorted(c_ch[k], key=lambda w: w["tick"]))
        if (q.get("interp") in ("constant", "const", "step")) and idx + 1 < len(c_ch[k])
        for q2 in [sorted(c_ch[k], key=lambda w: w["tick"])[idx + 1]]
    })
    cam_keys = []
    times_cam = sorted({round(fi / FPS, 4) for fi in range(n_frames + 1)} | {round((cam_t0 + ct) / TPS - 1e-4, 4) for ct in cut_ticks} | {round((cam_t0 + ct) / TPS, 4) for ct in cut_ticks})
    for t_sec in times_cam:
        if 0.0 <= t_sec <= dur_sec + 1e-4:
            cam_keys.append(sample_cam(min(t_sec, dur_sec)))

    # 3. Verificación matemática rápida contra JESULUTO_BBS
    s_anim = (REPO_ROOT / "js" / "animations.js").read_text(encoding="utf-8")
    jbbs = json.loads(re.search(r"JESULUTO_BBS\s*=\s*(\{.*?\});", s_anim, re.S).group(1))
    src = jbbs["groups"]
    PX = 1.0 / 16.0

    def rot_zyx(x, y, z):
        cx, sx, cy_, sy_, cz, sz = math.cos(x), math.sin(x), math.cos(y), math.sin(y), math.cos(z), math.sin(z)
        Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
        Ry = np.array([[cy_, 0, sy_], [0, 1, 0], [-sy_, 0, cy_]])
        Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
        return Rz @ Ry @ Rx

    def rest_pos(name):
        b = src[name]
        pb = src.get(b.get("parent"))
        o = [0, 0, 0] if (not pb or (b.get("eye") and not pb.get("eye"))) else pb["origin"]
        return np.array([(o[0] - b["origin"][0]) * PX, (b["origin"][1] - o[1]) * PX, (o[2] - b["origin"][2]) * PX])

    def mk_m(t, r):
        M = np.eye(4)
        M[:3, :3] = rot_zyx(*r)
        M[:3, 3] = t
        return M

    # Evaluar en el último frame (t = 2.85s, fin de película) en Three.js f.yaw=0
    fi_last = len(bones_out["film_root"]) - 1
    fr = bones_out["film_root"][fi_last]
    lb = bones_out["low_body"][fi_last]
    hd = bones_out["head"][fi_last]
    M_fr = mk_m([-fr[0] * PX, fr[1] * PX, -fr[2] * PX], [-fr[3], fr[4], -fr[5]])
    M_anc = mk_m(rest_pos("anchor"), [0, 0, 0]) @ mk_m(rest_pos("low_anchor"), [0, 0, 0])
    M_lb = mk_m(rest_pos("low_body") + np.array([-lb[0] * PX, lb[1] * PX, -lb[2] * PX]), [-lb[3], lb[4], -lb[5]])
    M_hd = mk_m(rest_pos("head") + np.array([-hd[0] * PX, hd[1] * PX, -hd[2] * PX]), [-hd[3], hd[4], -hd[5]])
    M_tot = M_fr @ M_anc @ M_lb @ M_hd
    scr = (M_tot @ np.array([0, 4 * PX, 5.45 * PX, 1.0]))[:3]
    scr_n = (M_tot[:3, :3] @ np.array([0, 0, 1.0]))
    ck = cam_keys[-1]
    yw, pt = math.radians(ck[4]), math.radians(ck[5])
    cam_pos = np.array([-ck[1], ck[2], ck[3]])
    cam_dir = np.array([-math.sin(yw) * math.cos(pt), -math.sin(pt), math.cos(yw) * math.cos(pt)])
    t_ray = (cam_pos[1] - scr[1]) / (-cam_dir[1])
    ray_hit = cam_pos + cam_dir * t_ray
    err_cm = np.linalg.norm(ray_hit - scr) * 100.0
    print(f"FINAL FRAME (t={dur_sec:.2f}s): Screen={np.round(scr, 3)}, RayHit={np.round(ray_hit, 3)}, Error={err_cm:.1f} cm, ScreenNormal={np.round(scr_n, 3)}")

    clip_obj = {"dur": round(dur_sec, 4), "bones": bones_out}
    cam_obj = {"dur": round(dur_sec, 4), "keys": cam_keys}
    js_txt = (
        f"// Horneado desde BBS 1.dat (Despertar de Jesuluto: animacion + camara exactas · {dur_sec:.2f}s @ {int(FPS)}fps)\n"
        f"window.CF_JL_ULTI_CLIP = {json.dumps(clip_obj, separators=(',', ':'))};\n"
        f"window.CF_JL_ULTI_CAM = {json.dumps(cam_obj, separators=(',', ':'))};\n"
    )
    OUT_PATH.write_text(js_txt, encoding="utf-8")
    print(f"Escrito {OUT_PATH} ({len(js_txt)} bytes), camKeys={len(cam_keys)}, cut_ticks={cut_ticks}")


if __name__ == "__main__":
    main()
