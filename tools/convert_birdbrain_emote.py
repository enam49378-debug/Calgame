#!/usr/bin/env python3
"""Exporta BIRDBRAIN.dat (BBS) con paridad exacta frame-a-frame a emotes/teto_birdbrain/animacion.json.

Respeta 100% la lógica real de BBS (`tools/bbs_a_clip.py` + `tools/bake_jesuluto_ulti.py`):
  - 20 TPS -> muestreo exacto a 60 fps (`exact: true`, sin lag de DRAG en el juego)
  - Canales por componente con `Chan` (duration, duplicate tick, linear/hermite/back_out/cubic/akima)
  - Pistas aditivas `pose`, `pose_overlay`, `pose_overlay0..N` (con `p` pivote y `fix`)
  - `transform` (`M_root`) SIN conjugar en espacio de entidad (+X izq, +Y arriba, +Z adelante)
  - `anchor` y huesos del esqueleto conjugados por C = diag(-1, 1, -1)
  - Separación limpia de desplazamiento físico en código (`route: [[t, right, up_hop, fwd], ...]`)
    para mover `f.pos` en el mundo sin doble conteo ni hundimiento bajo el suelo
  - Pista nativa exacta para Jesuluto (`jlBbs`) y ojos animados (`0/pose` con `r`+`r2`) + rostro `><` (`0/visible`, `1/visible`)
"""
from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path
import numpy as np

TOOLS_DIR = Path(__file__).resolve().parent
ROOT_DIR = TOOLS_DIR.parent
sys.path.insert(0, str(TOOLS_DIR))
import bbsparse  # noqa: E402

DEFAULT_DAT = Path(
    r"f:\Modrinth app\profiles\bbs cml 3.0\saves\Calfigts\bbs\films\emotes\Normales\BIRDBRAIN.dat"
)
DEFAULT_OUT = ROOT_DIR / "emotes" / "teto_birdbrain" / "animacion.json"
FACE_IMG = "emotes/teto_birdbrain/assets/birdbrain_face.png"

TPS = 20.0
FPS = 60.0
HIP = 16.0

C = np.diag([-1.0, 1.0, -1.0])
Cc4 = np.eye(4)
Cc4[:3, :3] = C


def fmt_num(v: float, dec: int = 4):
    rv = round(float(v), dec)
    if rv == 0.0:
        return 0
    iv = int(rv)
    return iv if rv == iv else rv


# -------------------- Interpolación exacta BBS (idéntica a tools/bbs_a_clip.py) --------------------
def hermite(p0, p1, m0, m1, x):
    x2 = x * x
    x3 = x2 * x
    return (2 * x3 - 3 * x2 + 1) * p0 + (-2 * x3 + 3 * x2) * p1 + (x3 - 2 * x2 + x) * m0 + (x3 - x2) * m1


def tangent(a, b, c, d):
    s = c + d
    return (a + b) / 2.0 if s < 1e-9 else (c * a + d * b) / s


def akima(a0, a, b, b0, x, modified=False):
    d0 = a - a0
    d1 = b - a
    d2 = b0 - b
    e0 = 2 * d0 - d1
    e1 = 2 * d2 - d1
    if modified:
        t0 = tangent(d0, d1, abs(d2 - d1) + abs(d2 + d1) / 2.0, abs(d0 - e0) + abs(d0 + e0) / 2.0)
        t1 = tangent(d1, d2, abs(e1 - d2) + abs(e1 + d2) / 2.0, abs(d1 - d0) + abs(d1 + d0) / 2.0)
    else:
        t0 = tangent(d0, d1, abs(d1 - d0), abs(e0 - d0))
        t1 = tangent(d1, d2, abs(d2 - d1), abs(d1 - d0))
    return hermite(a, b, t0, t1, x)


def cubic(p0, p1, p2, p3, x):
    A = p3 - p2 - p0 + p1
    B = p0 - p1 - A
    Cc = p2 - p0
    return ((A * x + B) * x + Cc) * x + p1


def cubic_hermite(p0, p1, p2, p3, x):
    h = -0.5 * p0 + 1.5 * p1 - 1.5 * p2 + 0.5 * p3
    j = p0 - 2.5 * p1 + 2.0 * p2 - 0.5 * p3
    k = -0.5 * p0 + 0.5 * p2
    return ((h * x + j) * x + k) * x + p1


def interp(kind, a0, a, b, b0, x):
    if kind == "linear":
        return a + (b - a) * x
    if kind in ("constant", "const", "step"):
        return a
    if kind == "smoothstep":
        return a + (b - a) * (x * x * (3.0 - 2.0 * x))
    if kind == "smootherstep":
        return a + (b - a) * (x * x * x * (x * (6.0 * x - 15.0) + 10.0))
    if kind in ("back_in", "back_out"):
        bk = lambda u: (1.70158 + 1.0) * u * u * u - 1.70158 * u * u
        return a + (b - a) * (bk(x) if kind == "back_in" else 1.0 - bk(1.0 - x))
    if kind == "cubic":
        return cubic(a0, a, b, b0, x)
    if kind in ("hermite", "monotone"):
        return cubic_hermite(a0, a, b, b0, x)
    if kind == "akima":
        return akima(a0, a, b, b0, x, False)
    if kind == "makima":
        return akima(a0, a, b, b0, x, True)
    return cubic_hermite(a0, a, b, b0, x)


class Chan:
    def __init__(self, keys):
        self.k = sorted(keys, key=lambda q: q[0])

    def sample(self, x):
        k = self.k
        n = len(k)
        if n == 0:
            return 0.0
        if n == 1 or x < k[0][0]:
            return k[0][3]
        if x >= k[-1][0]:
            return k[-1][3]
        lo, hi = 0, n - 1
        while lo <= hi:
            mid = lo + (hi - lo) // 2
            if k[mid][0] < x:
                lo = mid + 1
            else:
                hi = mid - 1
        b_i = lo
        if k[b_i][0] == math.floor(x) and b_i < n - 1:
            b_i += 1
        a_i = b_i - 1 if b_i - 1 >= 0 else b_i
        a, b = k[a_i], k[b_i]
        pre = k[a_i - 1] if a_i - 1 >= 0 else a
        post = k[a_i + 2] if a_i + 2 < n else b
        dur = a[2] if a[2] > 0 else b[0] - a[0]
        t = 0.0 if dur == 0 else min(max((x - a[0]) / dur, 0.0), 1.0)
        return interp(a[1], pre[3], a[3], b[3], post[3], t)


DEF = {"r": 0.0, "r2": 0.0, "t": 0.0, "s": 1.0, "p": 0.0}


def comp_chans(prop, bone=None):
    kfs = prop["keyframes"]
    out_ = {}

    def val(kf):
        v = kf.get("value") or {}
        return ((v.get("pose") or {}).get(bone) or {}) if bone is not None else v

    for field in ("r", "r2", "t", "s", "p"):
        for i in range(3):
            out_[(field, i)] = Chan(
                [
                    (
                        kf["tick"],
                        kf.get("interp") or "linear",
                        kf.get("duration") or 0,
                        (val(kf).get(field) or [DEF[field]] * 3)[i],
                    )
                    for kf in kfs
                ]
            )
    out_["fix"] = Chan(
        [(kf["tick"], kf.get("interp") or "linear", kf.get("duration") or 0, float(val(kf).get("fix", 0.0))) for kf in kfs]
    )
    return out_


def order_key(name):
    base = name.split(".bones.")[0]
    if "_overlay" not in base:
        return -1
    suf = base.split("_overlay")[1]
    return 0 if suf == "" else int(suf) + 1


def combine(chs, tick, overlay_pivot=True):
    """Combina base + overlays exactamente igual que `ModelFormRenderer.applyPose` / `FormRenderer.applyTransform`."""
    t = np.zeros(3)
    s = np.ones(3)
    r = np.zeros(3)
    r2 = np.zeros(3)
    p = np.zeros(3)
    for k, item in enumerate(chs):
        if isinstance(item, tuple):
            pname, ch = item
            is_overlay = "_overlay" in pname.split(".bones.")[0]
        else:
            ch = item
            is_overlay = k > 0
        ot = np.array([ch[("t", i)].sample(tick) for i in range(3)])
        os_ = np.array([ch[("s", i)].sample(tick) for i in range(3)])
        orr = np.array([ch[("r", i)].sample(tick) for i in range(3)])
        or2 = np.array([ch[("r2", i)].sample(tick) for i in range(3)])
        op = np.array([ch[("p", i)].sample(tick) for i in range(3)])
        fix = ch["fix"].sample(tick) if is_overlay else 0.0
        if fix != 0:
            t = t + (ot - t) * fix
            s = s + (os_ - s) * fix
            r = r + (orr - r) * fix
            r2 = r2 + (or2 - r2) * fix
            if not is_overlay or overlay_pivot:
                p = p + (op - p) * fix
        else:
            t = t + ot
            s = s + os_ - 1.0
            r = r + orr
            r2 = r2 + or2
            if not is_overlay or overlay_pivot:
                p = p + op
    return t, s, r, r2, p


def rot_zyx(r):
    cx, sx, cy, sy, cz, sz = math.cos(r[0]), math.sin(r[0]), math.cos(r[1]), math.sin(r[1]), math.cos(r[2]), math.sin(r[2])
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Rz @ Ry @ Rx


def euler_xyz(M):
    R = M[:3, :3]
    # Normalizar por si hay escala no unitaria
    sx = np.linalg.norm(R[:, 0]) or 1.0
    sy = np.linalg.norm(R[:, 1]) or 1.0
    sz = np.linalg.norm(R[:, 2]) or 1.0
    m00, m01, m02 = R[0, 0] / sx, R[0, 1] / sy, R[0, 2] / sz
    m12, m22 = R[1, 2] / sz, R[2, 2] / sz
    y = math.asin(max(-1.0, min(1.0, m02)))
    if abs(m02) < 0.999999:
        x = math.atan2(-m12, m22)
        z = math.atan2(-m01, m00)
    else:
        x = math.atan2(R[2, 1] / sy, R[1, 1] / sy)
        z = 0.0
    return np.array([x, y, z])


def euler_zyx(M):
    R = M[:3, :3]
    sy = max(-1.0, min(1.0, -R[2, 0]))
    y = math.asin(sy)
    if abs(sy) < 0.999999:
        x = math.atan2(R[2, 1], R[2, 2])
        z = math.atan2(R[1, 0], R[0, 0])
    else:
        x = 0.0
        z = math.atan2(-R[0, 1], R[1, 1])
    return np.array([x, y, z])


def m4(R, t):
    M = np.eye(4)
    M[:3, :3] = R
    M[:3, 3] = t
    return M


def m4t(x, y, z):
    return m4(np.eye(3), [x, y, z])


def eval_bool_intervals(kfs, length_sec):
    if not kfs:
        return []
    pts = sorted((float(kf["tick"]) / TPS, bool(kf.get("value", 0))) for kf in kfs)
    intervals = []
    cur_t = 0.0
    cur_val = pts[0][1]
    for t, val in pts:
        if val != cur_val:
            if cur_val and t > cur_t + 1e-4:
                intervals.append([fmt_num(cur_t, 4), fmt_num(t, 4)])
            cur_t = t
            cur_val = val
    if cur_val and length_sec > cur_t + 1e-4:
        intervals.append([fmt_num(cur_t, 4), fmt_num(length_sec, 4)])
    return intervals


def build_clip(dat_path: Path):
    film, consumed, total, _ = bbsparse.load(str(dat_path))
    assert consumed == total, f"Lectura incompleta {consumed}/{total}"
    rp = film["replays"][0]
    props = rp["properties"]

    pose_props = sorted(
        [n for n, p in props.items() if n.startswith("pose") and not n.split("/")[0].isdigit() and p.get("keyframes")],
        key=order_key,
    )
    tr_props = sorted(
        [n for n, p in props.items() if n.startswith("transform") and not n.split("/")[0].isdigit() and p.get("keyframes")],
        key=order_key,
    )

    last_tick = max(
        [kf["tick"] for n in (*pose_props, *tr_props, "0/pose", "0/visible", "1/visible", "2/visible") for kf in props.get(n, {}).get("keyframes", [])]
        + [0.0]
    )
    length = round(last_tick / TPS, 4)

    BONES = ["anchor", "low_anchor", "low_body", "body", "torso", "head", "right_arm", "left_arm", "right_leg", "left_leg"]
    bone_tracks = {b: [] for b in BONES}
    for n in pose_props:
        used = {bo for kf in props[n]["keyframes"] for bo in ((kf.get("value") or {}).get("pose") or {})}
        for bo in used:
            if bo in bone_tracks:
                bone_tracks[bo].append((n, comp_chans(props[n], bo)))
    tr_props = sorted(
        [n for n, p in props.items() if n.startswith("transform") and not n.split("/")[0].isdigit() and p.get("keyframes")],
        key=order_key,
    )
    tr_tracks = [(n, comp_chans(props[n])) for n in tr_props]

    eye_props = sorted(
        [n for n, p in props.items() if n.startswith("0/pose") and p.get("keyframes")],
        key=lambda n: order_key(n[2:]),
    )
    eye_tracks = {}
    for n in eye_props:
        used_e = {bo for kf in props[n]["keyframes"] for bo in ((kf.get("value") or {}).get("pose") or {})}
        for bn in ("anchor", "pupil_l", "pupil_r", "eyelid_lt", "eyelid_lb", "eyelid_rt", "eyelid_rb"):
            if bn in used_e:
                eye_tracks.setdefault(bn, []).append((n[2:], comp_chans(props[n], bn)))

    n_frames = int(round(length * FPS)) + 1
    times = [min(i / FPS, length) for i in range(n_frames)]
    if times[-1] < length - 1e-9:
        times.append(length)

    r6_rows = []
    route_rows = []
    jl_samples = []
    eye_samples = []

    unw = {}

    def unwrap(key, v):
        prev = unw.get(key)
        if prev is not None:
            while v - prev > math.pi:
                v -= 2.0 * math.pi
            while v - prev < -math.pi:
                v += 2.0 * math.pi
        unw[key] = v
        return v

    for tm in times:
        tick = tm * TPS

        # 1) Transform global (SIN conjugar: FormRenderer.applyTransforms usa MatrixStackUtils.applyTransform con +rt en espacio de entidad)
        if tr_tracks:
            rt, rs, rr, _, rpv = combine(tr_tracks, tick, overlay_pivot=True)
        else:
            rt, rs, rr, rpv = np.zeros(3), np.ones(3), np.zeros(3), np.zeros(3)
        R_tr = rot_zyx(rr) @ np.diag(rs)
        t_tr_px = rt * 16.0
        p_tr_px = rpv * 16.0
        t_tr_eff = t_tr_px + p_tr_px - R_tr @ p_tr_px
        M_root_full = m4(R_tr, t_tr_eff)

        # 2) Huesos del esqueleto BBS: en bytecode `ICubicRenderer.translateGroup` traslada (-t.x, +t.y, +t.z)
        #    y `moveToGroupPivot` usa +p, todo ANTES de `rotateY(PI)` (`Cc4`), por lo que tras conjugar X queda +t.x.
        bm = {}
        btf = {}
        for bn in BONES:
            if bone_tracks[bn]:
                t, s, r, r2, p = combine(bone_tracks[bn], tick, overlay_pivot=False)
            else:
                t, s, r, r2, p = np.zeros(3), np.ones(3), np.zeros(3), np.zeros(3), np.zeros(3)
            Rb = rot_zyx(r)
            if np.any(np.abs(r2) > 1e-6):
                Rb = Rb @ rot_zyx(r2)
                r_eff = euler_zyx(Rb)
            else:
                r_eff = r
            RS = Rb @ np.diag(s)
            t_eff = np.array([-t[0], t[1], t[2]]) + p - RS @ p
            bm[bn] = m4(RS, t_eff)
            btf[bn] = (t_eff, r_eff, s)

        # FK completa en espacio CalFight para calcular altura real del piso (`lo_px`)
        W_anc = M_root_full @ (Cc4 @ (m4t(0.0, 16.0, 0.0) @ bm["anchor"]) @ Cc4)
        loc = lambda bn, x, y, z: Cc4 @ (m4t(x, y, z) @ bm[bn]) @ Cc4
        W_la = W_anc @ loc("low_anchor", 0.0, -16.0, 0.0)
        W_lb = W_la @ loc("low_body", 0.0, 12.0, 0.0)
        W_ll = W_la @ loc("left_leg", -1.9, 12.0, 0.0)
        W_lr = W_la @ loc("right_leg", 1.9, 12.0, 0.0)
        W_hd = W_lb @ loc("head", 0.0, 12.0, 0.0)
        W_bd = W_lb @ loc("body", 0.0, 12.0, 0.0)
        W_ar = W_bd @ loc("right_arm", 5.0, -2.0, 0.0)
        W_al = W_bd @ loc("left_arm", -5.0, -2.0, 0.0)

        # Punto más bajo en pies (+ piernas) para separar salto real (`up_hop`) vs contacto con el piso (`lift_px`)
        lo_px = 1e9
        for W_leg in (W_ll, W_lr):
            for cx in (-2.0, 2.0):
                for cy in (-12.0, 0.0):
                    for cz in (-2.0, 2.0):
                        py = (W_leg @ np.array([cx, cy, cz, 1.0]))[1]
                        if py < lo_px:
                            lo_px = py

        hop_px = lo_px if lo_px > 0.35 else 0.0
        lift_px = -lo_px if lo_px < -0.02 else 0.0

        # Desplazamiento físico en código (`right = -rt[0]`, `up = hop_px/16`, `fwd = rt[2]`)
        route_rows.append([fmt_num(tm, 4), fmt_num(-rt[0], 4), fmt_num(hop_px / 16.0, 4), fmt_num(rt[2], 4)])

        # Quitamos `t_tr_px[0,2]` del modelo visual porque `f.pos` ya se mueve por código!
        # En Y visual queda `(t_tr_eff[1] + lift_px - hop_px)` para que el cuerpo se agache respecto a los pies en el piso.
        M_root_local = m4(R_tr, [t_tr_eff[0] - t_tr_px[0], t_tr_eff[1] + lift_px - hop_px, t_tr_eff[2] - t_tr_px[2]])
        W_anc_l = M_root_local @ (Cc4 @ (m4t(0.0, 16.0, 0.0) @ bm["anchor"]) @ Cc4)
        W_la_l = W_anc_l @ loc("low_anchor", 0.0, -16.0, 0.0)
        W_lb_l = W_la_l @ loc("low_body", 0.0, 12.0, 0.0)
        W_hd_l = W_lb_l @ loc("head", 0.0, 12.0, 0.0)
        W_bd_l = W_lb_l @ loc("body", 0.0, 12.0, 0.0)
        W_ar_l = W_bd_l @ loc("right_arm", 5.0, -2.0, 0.0)
        W_al_l = W_bd_l @ loc("left_arm", -5.0, -2.0, 0.0)
        W_lr_l = W_la_l @ loc("right_leg", 1.9, 12.0, 0.0)
        W_ll_l = W_la_l @ loc("left_leg", -1.9, 12.0, 0.0)

        # Proyección exacta a R6 (`inner` en +16; `torso` bajo `inner` con bind (0,-4,0); `head/arms` bajo `torso`; `legs` bajo `inner`)
        W_in = W_la_l @ m4t(0.0, 16.0, 0.0)
        bx, by, bz = W_in[0, 3], W_in[1, 3] - 16.0, W_in[2, 3]
        ix, iy, iz = euler_xyz(W_in)

        inv_in = np.linalg.inv(W_in)
        L_tr = inv_in @ W_lb_l
        tpx, tpy, tpz = L_tr[0, 3], L_tr[1, 3] + 4.0, L_tr[2, 3]
        tx, ty, tz = euler_xyz(L_tr)

        inv_tr = np.linalg.inv(W_lb_l)
        L_hd = inv_tr @ W_hd_l
        hpx, hpy, hpz = L_hd[0, 3], L_hd[1, 3] - 12.0, L_hd[2, 3]
        hx, hy, hz = euler_xyz(L_hd)

        L_al = inv_tr @ W_al_l
        alpx, alpy, alpz = L_al[0, 3] - 5.0, L_al[1, 3] - 10.0, L_al[2, 3]
        alx, aly, alz = euler_xyz(L_al)

        L_ar = inv_tr @ W_ar_l
        arpx, arpy, arpz = L_ar[0, 3] + 5.0, L_ar[1, 3] - 10.0, L_ar[2, 3]
        arx, ary, arz = euler_xyz(L_ar)

        L_ll = inv_in @ W_ll_l
        llpx, llpy, llpz = L_ll[0, 3] - 1.9, L_ll[1, 3] + 4.0, L_ll[2, 3]
        llx, lly, llz = euler_xyz(L_ll)

        L_lr = inv_in @ W_lr_l
        lrpx, lrpy, lrpz = L_lr[0, 3] + 1.9, L_lr[1, 3] + 4.0, L_lr[2, 3]
        lrx, lry, lrz = euler_xyz(L_lr)

        vals = {
            "bx": bx, "by": by, "bz": bz,
            "ix": unwrap("ix", ix), "iy": unwrap("iy", iy), "iz": unwrap("iz", iz),
            "tpx": tpx, "tpy": tpy, "tpz": tpz,
            "tx": unwrap("tx", tx), "ty": unwrap("ty", ty), "tz": unwrap("tz", tz),
            "hpx": hpx, "hpy": hpy, "hpz": hpz,
            "hx": unwrap("hx", hx), "hy": unwrap("hy", hy), "hz": unwrap("hz", hz),
            "alpx": alpx, "alpy": alpy, "alpz": alpz,
            "alx": unwrap("alx", alx), "aly": unwrap("aly", aly), "alz": unwrap("alz", alz),
            "arpx": arpx, "arpy": arpy, "arpz": arpz,
            "arx": unwrap("arx", arx), "ary": unwrap("ary", ary), "arz": unwrap("arz", arz),
            "llpx": llpx, "llpy": llpy, "llpz": llpz,
            "llx": unwrap("llx", llx), "lly": unwrap("lly", lly), "llz": unwrap("llz", llz),
            "lrpx": lrpx, "lrpy": lrpy, "lrpz": lrpz,
            "lrx": unwrap("lrx", lrx), "lry": unwrap("lry", lry), "lrz": unwrap("lrz", lrz),
        }
        r6_rows.append((tm, vals))

        # 3) Jesuluto `jlBbs`: `film_root` (SIN conjugar, con residual Y) + huesos BBS (CON conjugar al aplicar en JS)
        fr_row = [
            fmt_num(t_tr_eff[0] - t_tr_px[0], 3),
            fmt_num(t_tr_eff[1] + lift_px - hop_px, 3),
            fmt_num(t_tr_eff[2] - t_tr_px[2], 3),
            fmt_num(rr[0], 4), fmt_num(rr[1], 4), fmt_num(rr[2], 4),
        ]
        bone_seq = ["anchor", "low_anchor", "low_body", "head", "right_arm", "left_arm", "right_leg", "left_leg"]
        jl_row = [fmt_num(tm, 4)] + fr_row
        for bn in bone_seq:
            te, re, _ = btf[bn]
            jl_row.extend([fmt_num(te[0], 3), fmt_num(te[1], 3), fmt_num(te[2], 3), fmt_num(re[0], 4), fmt_num(re[1], 4), fmt_num(re[2], 4)])
        jl_samples.append(jl_row)

        # 4) Ojos 0/pose exclusivos de Jesuluto (misma regla ICubicRenderer: -et.x antes de Cc4 -> +et.x en Three.js)
        #    Si usa párpados (`player/eyes`: eyelid_lt/lb/rt/rb), traducir su cierre a aplastamiento Y de pupil_l/pupil_r.
        ep = {bn: (np.zeros(3), np.zeros(3), np.ones(3)) for bn in ("anchor", "pupil_l", "pupil_r", "eyelid_lt", "eyelid_lb", "eyelid_rt", "eyelid_rb")}
        for bn, chs in eye_tracks.items():
            et, es, er, er2, epv = combine(chs, tick, overlay_pivot=False)
            eR = rot_zyx(er)
            if np.any(np.abs(er2) > 1e-6):
                eR = eR @ rot_zyx(er2)
                er_eff = euler_zyx(eR)
            else:
                er_eff = er
            te = np.array([-et[0], et[1], et[2]]) + epv - (eR @ np.diag(es)) @ epv
            ep[bn] = (te, er_eff, es)
        for side, lt_k, lb_k in (("pupil_l", "eyelid_lt", "eyelid_lb"), ("pupil_r", "eyelid_rt", "eyelid_rb")):
            shut = min(1.0, (abs(ep[lt_k][0][1]) + abs(ep[lb_k][0][1])) / 1.89)
            if shut > 1e-3:
                pte, pre, pse = ep[side]
                ep[side] = (pte, pre, np.array([pse[0], pse[1] * (1.0 - 0.85 * shut), pse[2]]))
        eye_samples.append(
            [fmt_num(tm, 4)]
            + [fmt_num(v, 4) for v in ep["anchor"][0]]
            + [fmt_num(v, 4) for v in ep["pupil_l"][0]]
            + [fmt_num(v, 4) for v in ep["pupil_l"][1]]
            + [fmt_num(v, 4) for v in ep["pupil_l"][2]]
            + [fmt_num(v, 4) for v in ep["pupil_r"][0]]
            + [fmt_num(v, 4) for v in ep["pupil_r"][1]]
            + [fmt_num(v, 4) for v in ep["pupil_r"][2]]
        )

    all_chans = [
        "bx", "by", "bz", "ix", "iy", "iz",
        "tpx", "tpy", "tpz", "tx", "ty", "tz",
        "hpx", "hpy", "hpz", "hx", "hy", "hz",
        "alpx", "alpy", "alpz", "alx", "aly", "alz",
        "arpx", "arpy", "arpz", "arx", "ary", "arz",
        "llpx", "llpy", "llpz", "llx", "lly", "llz",
        "lrpx", "lrpy", "lrpz", "lrx", "lry", "lrz",
    ]
    used_chans = [c for c in all_chans if any(abs(r[1][c]) > 1e-3 for r in r6_rows)]
    r6_samples = [[fmt_num(t, 4)] + [fmt_num(vals[c], 4) for c in used_chans] for t, vals in r6_rows]

    eye_vis_kfs = props.get("0/visible", {}).get("keyframes", [])
    eye_vis = eval_bool_intervals(eye_vis_kfs, length) if eye_vis_kfs else None
    face_vis = eval_bool_intervals(props.get("1/visible", {}).get("keyframes", []), length)

    clip = {
        "length": fmt_num(length, 4),
        "loop": True,
        "exact": True,
        "fps": 60,
        "contacts": [],
        "channels": used_chans,
        "samples": r6_samples,
        "route": route_rows,
        "jlBbs": {
            "bones": ["film_root", "anchor", "low_anchor", "low_body", "head", "right_arm", "left_arm", "right_leg", "left_leg"],
            "samples": jl_samples,
        },
        "jlEyes": {
            "samples": eye_samples,
            "eyeVis": eye_vis,
            "faceVis": face_vis,
            "faceImg": FACE_IMG,
        },
    }
    print(f"[convert_birdbrain] length={clip['length']}s @ 60fps ({len(r6_samples)} frames), {len(used_chans)} R6 chans")
    return clip


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dat", type=Path, default=DEFAULT_DAT)
    ap.add_argument("--out", type=Path, default=DEFAULT_OUT)
    args = ap.parse_args()

    clip = build_clip(args.dat)
    # ojos para TODOS los personajes con ojos 3D (Javi, gato, skins con ojos): misma pista `eyes` que saca bbs_a_clip.py
    import subprocess, tempfile
    tmp = Path(tempfile.gettempdir()) / "birdbrain_ojos.json"
    subprocess.run([sys.executable, str(TOOLS_DIR / "bbs_a_clip.py"), str(args.dat), str(tmp), "loop"], capture_output=True)
    if tmp.is_file():
        ojos = json.loads(tmp.read_text(encoding="utf-8")).get("eyes")
        if ojos: clip["eyes"] = ojos; print(f"[convert_birdbrain] ojos animados: {len(ojos)} piezas")
        tmp.unlink()
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(clip, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"[convert_birdbrain] saved -> {args.out} ({args.out.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
