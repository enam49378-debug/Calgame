# -*- coding: utf-8 -*-
"""
Autor de animaciones M1 estilo Roblox Battlegrounds para Javicubito ("Lancero Cúbico").
Elimina squash/stretch cartoon, agrega peso marcial de torso/cadera, giro 360° en M1 #3,
agarre a dos manos en M1 #4, Uppercut limpio y Downslam aéreo (`combo_4_abajo`).

Actualiza simultáneamente:
  1) personajes/javi/Ataques basicos/Animation/combo_*.json
  2) blockbench/Javicubito/Javicubito_BBS.bbmodel (formato BBS)
  3) blockbench/Javicubito/Javicubito-R6.bbmodel y Javicubito.bbmodel (modelo base R6)
"""
import copy
import json
import math
import sys
from pathlib import Path
from uuid import uuid5, NAMESPACE_URL

TOOLS_DIR = Path(__file__).resolve().parent
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

import gen_javicubito_movement as javi_mod
import gen_javicubito_m1 as old_m1
import gen_voice_idles as voice_mod

REPO = TOOLS_DIR.parent
OUT_ANIM_DIR = REPO / "personajes" / "javi" / "Ataques basicos" / "Animation"
BBS_BBMODEL = REPO / "blockbench" / "Javicubito" / "Javicubito_BBS.bbmodel"
R6_BBMODEL = REPO / "blockbench" / "Javicubito" / "Javicubito-R6.bbmodel"
BASE_BBMODEL = REPO / "blockbench" / "Javicubito" / "Javicubito.bbmodel"
SCRATCH_DIR = Path(r"C:\Users\jesul\.gemini\antigravity\brain\93af0205-b28b-4875-83d0-3aa7ac983135\scratch")

DEG = 180.0 / math.pi


def make_leg_pts(spec):
    rot, pos = [], []
    for t_s, rx, ry, rz, px, pz, lift_y in spec:
        py = javi_mod.leg_py_for_clearance(rx, ry, rz, lift_y)
        rot.append((round(t_s, 5), rx, ry, rz))
        pos.append((round(t_s, 5), px, py, pz))
    return {"rotation": rot, "position": pos}


def uid(tag: str) -> str:
    return str(uuid5(NAMESPACE_URL, "blockstrike/javi_bg_m1/" + tag))


def _wrap(a: float) -> float:
    return (a + math.pi) % (2.0 * math.pi) - math.pi


def decompose_xyz_continuous(M, prev=None):
    """Extrae Euler XYZ eligiendo entre ambas ramas equivalentes para evitar flips de gimbal en giros 360°."""
    pos, (rx, ry, rz), scl = javi_mod.decompose_xyz(M)
    if prev is None:
        return pos, (rx, ry, rz), scl

    def nearest_branch(ang_tuple):
        ax, ay, az = ang_tuple
        cands = [
            (ax, ay, az),
            (ax + math.pi, math.pi - ay, az + math.pi),
        ]
        best = None
        best_d = 1e18
        for cx, cy, cz in cands:
            ux = prev[0] + _wrap(cx - prev[0])
            uy = prev[1] + _wrap(cy - prev[1])
            uz = prev[2] + _wrap(cz - prev[2])
            d = (ux - prev[0]) ** 2 + (uy - prev[1]) ** 2 + (uz - prev[2]) ** 2
            if d < best_d:
                best_d = d
                best = (ux, uy, uz)
        return best

    return pos, nearest_branch((rx, ry, rz)), scl


def eval_frame_continuous(anim, t, prev_eulers=None):
    W = javi_mod.eval_bbs_world_matrices(anim, t)
    by_name = {b["name"]: b["keyframes"] for b in anim["animators"].values()}
    kfs_item = by_name.get("right_arm_item", [])
    length = anim["length"]
    loop_flag = anim.get("loop") == "loop"
    rot_it = javi_mod.eval_channel_catmull([k for k in kfs_item if k["channel"] == "rotation"], t, length, loop_flag) or (0.0, 0.0, 0.0)
    rot_it_cal = (math.radians(rot_it[0]), -math.radians(rot_it[1]), -math.radians(rot_it[2]))
    M_item_local = javi_mod.mat_trs_zyx((0.0, -10.0, 0.0), rot_it_cal, (1.0, 1.0, 1.0))
    _, r_it_xyz, _ = decompose_xyz_continuous(M_item_local, prev_eulers.get("item") if prev_eulers else None)

    T_shift_torso = [[1, 0, 0, 0], [0, 1, 0, -12.0], [0, 0, 1, 0], [0, 0, 0, 1]]
    M_inner = javi_mod.mat_mul(W["low_anchor"], [[1, 0, 0, 0], [0, 1, 0, 16.0], [0, 0, 1, 0], [0, 0, 0, 1]])
    p_in, r_in, _ = decompose_xyz_continuous(M_inner, prev_eulers.get("in") if prev_eulers else None)
    M_inner_inv = javi_mod.mat_inv_rigid_uniform_or_diag(M_inner)

    M_torso_world = javi_mod.mat_mul(W["torso"], T_shift_torso)
    p_tr, r_tr, _ = decompose_xyz_continuous(javi_mod.mat_mul(M_inner_inv, M_torso_world), prev_eulers.get("tr") if prev_eulers else None)
    M_torso_world_inv = javi_mod.mat_inv_rigid_uniform_or_diag(M_torso_world)

    p_hd, r_hd, _ = decompose_xyz_continuous(javi_mod.mat_mul(M_torso_world_inv, W["head"]), prev_eulers.get("hd") if prev_eulers else None)
    p_ar, r_ar, _ = decompose_xyz_continuous(javi_mod.mat_mul(M_torso_world_inv, W["right_arm"]), prev_eulers.get("ar") if prev_eulers else None)
    p_al, r_al, _ = decompose_xyz_continuous(javi_mod.mat_mul(M_torso_world_inv, W["left_arm"]), prev_eulers.get("al") if prev_eulers else None)
    p_lr, r_lr, _ = decompose_xyz_continuous(javi_mod.mat_mul(M_inner_inv, W["right_leg"]), prev_eulers.get("lr") if prev_eulers else None)
    p_ll, r_ll, _ = decompose_xyz_continuous(javi_mod.mat_mul(M_inner_inv, W["left_leg"]), prev_eulers.get("ll") if prev_eulers else None)

    if prev_eulers is not None:
        prev_eulers.update({"item": r_it_xyz, "in": r_in, "tr": r_tr, "hd": r_hd, "ar": r_ar, "al": r_al, "lr": r_lr, "ll": r_ll})

    frame = {
        "bx": p_in[0], "by": p_in[1] - 16.0, "bz": p_in[2],
        "ix": r_in[0], "iy": r_in[1], "iz": r_in[2],
        "tpx": p_tr[0], "tpy": p_tr[1] + 4.0, "tpz": p_tr[2],
        "tx": r_tr[0], "ty": r_tr[1], "tz": r_tr[2],
        "hpx": p_hd[0], "hpy": p_hd[1] - 12.0, "hpz": p_hd[2],
        "hx": r_hd[0], "hy": r_hd[1], "hz": r_hd[2],
        "arpx": p_ar[0] + 6.0, "arpy": p_ar[1] - 10.0, "arpz": p_ar[2],
        "arx": r_ar[0], "ary": r_ar[1], "arz": r_ar[2],
        "sx": r_it_xyz[0], "sy": r_it_xyz[1], "sz": r_it_xyz[2],
        "alpx": p_al[0] - 6.0, "alpy": p_al[1] - 10.0, "alpz": p_al[2],
        "alx": r_al[0], "aly": r_al[1], "alz": r_al[2],
        "lrpx": p_lr[0] + 2.0, "lrpy": p_lr[1] + 4.0, "lrpz": p_lr[2],
        "lrx": r_lr[0], "lry": r_lr[1], "lrz": r_lr[2],
        "llpx": p_ll[0] - 2.0, "llpy": p_ll[1] + 4.0, "llpz": p_ll[2],
        "llx": r_ll[0], "lly": r_ll[1], "llz": r_ll[2],
    }
    return W, frame


def compile_clip(anim, contacts, custom_gait=False):
    length = anim["length"]
    is_loop = anim.get("loop") == "loop"
    n_samples = int(round(length * 120)) + 1
    times = sorted(set([round(min(length, i / 120.0), 6) for i in range(n_samples)] + [round(c, 6) for c in contacts] + [round(length, 6)]))
    prev_eulers = {}
    all_frames = [(t, eval_frame_continuous(anim, t, prev_eulers)[1]) for t in times]

    defaults = {"alz": 0.06, "arz": -0.06}
    chans = sorted(k for k in all_frames[0][1].keys() if any(abs(fr[k] - defaults.get(k, 0.0)) > 1e-4 for _, fr in all_frames))
    samples = []
    for t, fr in all_frames:
        row = [t] + [round(fr[ch], 5) for ch in chans]
        samples.append(row)

    clip = {
        "length": round(length, 4),
        "loop": is_loop,
        "contacts": list(contacts),
        "channels": chans,
        "samples": samples,
    }
    if custom_gait:
        clip["customGait"] = True
    return clip


def author_javi_bg_m1(bone_uuids):
    """
    Diseña las 6 animaciones M1 estilo Roblox Battlegrounds sin deformación squash/stretch:
      - M1 1 (combo_1):       Estocada diagonal seca + recuperación contenida (0.38s)
      - M1 2 (combo_2):       Corte cruzado horizontal I->D (0.38s)
      - M1 3 (combo_3):       Tajo inverso diagonal D->I sin giro 360° (0.42s)
      - M1 4 (combo_4):       Estocada pesada a dos manos con peso y hold épico (0.56s)
      - M1 4 Arriba:          Tajo ascendente en espiral (Uppercut, 0.56s)
      - M1 4 Abajo:           Clavada vertical aérea en picada (Downslam, 0.58s)
    """
    i0 = voice_mod.javi_idle0()
    make_anim = javi_mod.make_bb_anim
    anims = []
    sample_map = {}

    # Guardia lista: lanza diagonal despejando el rostro
    g_item = (6.0, -10.0, 0.0)
    # Semiguardia adelantada intermedia para fluidez continua entre M1s y retorno natural a idle
    mid_lb_rot = (6.0, -14.0, 2.0)
    mid_lb_pos = (0.14, -0.25, -0.55)

    # =========================================================================
    # 1. M1 1 (`combo_1`, len=0.38s, hit=0.115s) — Estocada Diagonal de Apertura
    # =========================================================================
    L1 = 0.38
    c1_tracks = {
        "low_body": {
            "rotation": [
                (0.00, *i0["low_body"]["rotation"]),
                (0.07, 10.0,  28.0, -4.0),
                (0.115,15.0, -34.0,  5.0),
                (0.23, 16.0, -36.0,  5.0),
                (L1,   *mid_lb_rot),
            ],
            "position": [
                (0.00, *i0["low_body"]["position"]),
                (0.07, -0.30, -0.75,  0.50),
                (0.115, 0.25, -0.95, -2.10),
                (0.23,  0.28, -0.95, -2.15),
                (L1,   *mid_lb_pos),
            ],
        },
        "body": {
            "rotation": [
                (0.00, *i0["body"]["rotation"]),
                (0.07,  3.0,  14.0, -2.0),
                (0.115, 4.0, -16.0,  3.0),
                (0.23,  4.5, -18.0,  3.0),
                (L1,    1.5,  -3.0,  1.0),
            ],
        },
        "head": {
            "rotation": [
                (0.00, *i0["head"]["rotation"]),
                (0.07,  -4.0, -30.0,  3.0),
                (0.115,-10.0,  44.0, -4.5),
                (0.23, -10.0,  46.0, -4.5),
                (L1,    -3.0,  16.0, -1.5),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00, *i0["right_arm"]["rotation"]),
                (0.07,  28.0,  12.0,  24.0),
                (0.115,-98.0,  42.0,   6.0),
                (0.23,-100.0,  44.0,   4.0),
                (L1,   -64.0,  12.0,  14.0),
            ],
            "position": [
                (0.00, *i0["right_arm"]["position"]),
                (0.07, -0.35,  0.32,  1.10),
                (0.115, 0.40,  0.45, -1.95),
                (0.23,  0.42,  0.42, -2.00),
                (L1,    0.10,  0.40, -0.80),
            ],
        },
        "right_arm_item": {
            "rotation": [
                (0.00, *g_item),
                (0.07, -36.0, -18.0,   0.0),
                (0.115, 76.0,   4.0,  -4.0),
                (0.23,  78.0,   4.0,  -4.0),
                (L1,    34.0,   2.0,   0.0),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00, *i0["left_arm"]["rotation"]),
                (0.07, -52.0, -18.0, -16.0),
                (0.115, 42.0,  18.0, -38.0),
                (0.23,  46.0,  20.0, -40.0),
                (L1,    18.0,  14.0, -18.0),
            ],
            "position": [
                (0.00, *i0["left_arm"]["position"]),
                (0.115, 0.25,  0.35,  0.75),
                (L1,    0.06,  0.36,  0.20),
            ],
        },
        "right_leg": make_leg_pts([
            (0.00, -12.5, 14.0,  6.5, -0.55, -1.40, 0.0),
            (0.07,  -6.0, 14.0,  7.5, -0.55, -0.80, 0.0),
            (0.115,-28.0, 10.0,  9.0, -0.50, -2.45, 0.0),
            (0.23, -29.0, 10.0,  9.0, -0.50, -2.50, 0.0),
            (L1,   -16.0, 13.0,  7.0, -0.53, -1.65, 0.0),
        ]),
        "left_leg": make_leg_pts([
            (0.00,  11.5,-18.0, -9.0,  0.48,  1.30, 0.0),
            (0.07,  18.0,-18.0, -9.5,  0.48,  1.65, 0.0),
            (0.115, 31.0,-15.0, -9.0,  0.46,  2.15, 0.0),
            (0.23,  32.0,-15.0, -9.0,  0.46,  2.20, 0.0),
            (L1,    16.0,-17.5, -8.8,  0.48,  1.50, 0.0),
        ]),
    }
    anims.append(make_anim("M1 1", L1, False, bone_uuids, c1_tracks))
    sample_map["M1 1"] = [0.00, 0.07, 0.115, 0.23, L1]

    # =========================================================================
    # 2. M1 2 (`combo_2`, len=0.38s, hit=0.12s) — Tajo Cruzado Horizontal (I->D)
    # =========================================================================
    L2 = 0.38
    c2_tracks = {
        "low_body": {
            "rotation": [
                (0.00, *mid_lb_rot),
                (0.075,11.0, -40.0,  5.5),   # Carga cruzada sobre hombro izquierdo
                (0.12, 12.0,  10.0, -3.0),   # ¡Corta horizontal limpio frente al pecho!
                (0.24, 12.0,  36.0, -5.5),   # Abre ancho hacia derecha preparando M1 #3
                (L2,    8.0,  22.0, -3.5),
            ],
            "position": [
                (0.00, *mid_lb_pos),
                (0.075, 0.40, -0.95, -1.00),
                (0.12,  0.00, -1.00, -1.70),
                (0.24, -0.35, -0.95, -1.55),
                (L2,   -0.18, -0.45, -0.65),
            ],
        },
        "body": {
            "rotation": [
                (0.00,  1.5,  -3.0,  1.0),
                (0.075, 3.0, -20.0,  3.5),
                (0.12,  3.0,   8.0, -2.0),
                (0.24,  3.0,  22.0, -4.0),
                (L2,    2.0,  10.0, -2.0),
            ],
        },
        "head": {
            "rotation": [
                (0.00, -3.0,  16.0, -1.5),
                (0.075,-8.0,  50.0, -4.5),
                (0.12, -8.0, -16.0,  2.5),
                (0.24, -8.0, -46.0,  5.0),
                (L2,   -4.0, -22.0,  2.5),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00, -64.0,  12.0,  14.0),
                (0.075,-104.0,-22.0,  26.0),  # Alto-cruzado al lado izquierdo
                (0.12,-100.0,  10.0, -12.0),  # Barrido frontal horizontal nivel pecho!
                (0.24, -98.0,  28.0, -40.0),  # Abierto a la derecha siempre elevado!
                (L2,   -74.0,  18.0, -24.0),
            ],
            "position": [
                (0.00,  0.10,  0.40, -0.80),
                (0.075, 0.85,  0.55, -1.25),
                (0.12,  0.20,  0.52, -1.60),
                (0.24, -0.55,  0.50, -1.00),
                (L2,   -0.30,  0.45, -0.45),
            ],
        },
        "right_arm_item": {
            "rotation": [
                (0.00, 34.0,  2.0,   0.0),
                (0.075,84.0, 32.0, -12.0),
                (0.12, 84.0,  4.0,  -4.0),
                (0.24, 82.0,-26.0,   8.0),
                (L2,   54.0,-16.0,   4.0),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00,  18.0,  14.0, -18.0),
                (0.075,-72.0, -24.0,  16.0),
                (0.12, -74.0,  18.0,  16.0),
                (0.24, -42.0,  22.0,  22.0),
                (L2,   -20.0,  14.0,  10.0),
            ],
            "position": [
                (0.00,  0.06,  0.36,  0.20),
                (0.075, 0.35,  0.45, -0.90),
                (0.12,  0.10,  0.42, -0.80),
                (L2,    0.04,  0.38, -0.25),
            ],
        },
        "right_leg": make_leg_pts([
            (0.00, -16.0, 13.0,  7.0, -0.53, -1.65, 0.0),
            (0.075,-22.0, 14.0,  9.5, -0.55, -2.00, 0.0),
            (0.12, -25.0, 10.0, 11.0, -0.60, -2.15, 0.0),
            (0.24, -24.0,  8.0, 12.5, -0.68, -1.90, 0.0),
            (L2,   -16.0, 13.0,  8.5, -0.58, -1.55, 0.0),
        ]),
        "left_leg": make_leg_pts([
            (0.00,  16.0,-17.5, -8.8,  0.48,  1.50, 0.0),
            (0.075, 24.0,-15.0,-10.0,  0.52,  1.85, 0.0),
            (0.12,  27.0,-12.0,-11.0,  0.65,  1.95, 0.0),
            (0.24,  25.0,-14.0,-11.5,  0.72,  1.80, 0.0),
            (L2,    16.0,-16.5, -9.2,  0.52,  1.42, 0.0),
        ]),
    }
    anims.append(make_anim("M1 2", L2, False, bone_uuids, c2_tracks))
    sample_map["M1 2"] = [0.00, 0.075, 0.12, 0.24, L2]

    # =========================================================================
    # 3. M1 3 (`combo_3`, len=0.42s, hit=0.135s) — Tajo Inverso Diagonal (D->Arriba-I)
    # Cero giro 360°: torso limpio entre +40° y -36°, cero flips Euler!
    # =========================================================================
    L3 = 0.42
    c3_tracks = {
        "low_body": {
            "rotation": [
                (0.00,  8.0,  22.0, -3.5),   # Exacto donde acabó M1 2
                (0.085,12.0,  40.0, -5.5),   # Carga derecha profunda (torsión limpia)
                (0.135,14.0, -18.0,  3.5),   # ¡Corta diagonal frente al rival (D->Arriba-I)!
                (0.26, 14.0, -36.0,  5.5),   # Follow-through cruzado al hombro izquierdo
                (L3,   *i0["low_body"]["rotation"]),
            ],
            "position": [
                (0.00, -0.18, -0.45, -0.65),
                (0.085,-0.45, -1.10, -0.25),
                (0.135, 0.15, -1.00, -1.95),
                (0.26,  0.28, -0.95, -2.05),
                (L3,   *i0["low_body"]["position"]),
            ],
        },
        "body": {
            "rotation": [
                (0.00,  2.0,  10.0, -2.0),
                (0.085, 3.0,  18.0, -3.5),
                (0.135, 3.5, -10.0,  2.5),
                (0.26,  4.5, -20.0,  4.0),
                (L3,   *i0["body"]["rotation"]),
            ],
        },
        "head": {
            "rotation": [
                (0.00, -4.0, -22.0,  2.5),
                (0.085,-7.0, -40.0,  4.0),
                (0.135,-10.0, 26.0, -3.5),
                (0.26, -11.0, 42.0, -4.5),
                (L3,   *i0["head"]["rotation"]),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00, -74.0,  18.0, -24.0),
                (0.085,-108.0, 24.0, -40.0), # Lanza alta lista atrás-derecha
                (0.135,-106.0, 12.0,  16.0), # Barrido diagonal nivel pecho->arriba al frente!
                (0.26, -118.0, 28.0,  28.0), # Follow-through arriba-izquierda
                (L3,   *i0["right_arm"]["rotation"]),
            ],
            "position": [
                (0.00, -0.30,  0.45, -0.45),
                (0.085,-0.55,  0.50, -0.45),
                (0.135, 0.40,  0.52, -1.75),
                (0.26,  0.65,  0.55, -1.80),
                (L3,   *i0["right_arm"]["position"]),
            ],
        },
        "right_arm_item": {
            "rotation": [
                (0.00,  54.0, -16.0,   4.0),
                (0.085, 86.0, -24.0,   8.0),
                (0.135, 84.0,   4.0,  -4.0),
                (0.26,  80.0,  16.0,  -8.0),
                (L3,   *g_item),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00, -20.0,  14.0,  10.0),
                (0.085,-56.0, -20.0,  18.0),
                (0.135, 38.0,  16.0, -34.0),
                (0.26,  42.0,  18.0, -36.0),
                (L3,   *i0["left_arm"]["rotation"]),
            ],
            "position": [
                (0.00,  0.04,  0.38, -0.25),
                (0.085, 0.20,  0.35, -0.55),
                (0.135, 0.25,  0.35,  0.70),
                (L3,   *i0["left_arm"]["position"]),
            ],
        },
        "right_leg": make_leg_pts([
            (0.00, -16.0, 13.0,  8.5, -0.58, -1.55, 0.0),
            (0.085,-22.0, 14.0, 11.0, -0.60, -1.75, 0.0),
            (0.135,-28.0, 10.0, 10.5, -0.55, -2.35, 0.0),
            (0.26, -29.0, 10.0, 10.5, -0.55, -2.40, 0.0),
            (L3,   -12.5, 14.0,  6.5, -0.55, -1.40, 0.0),
        ]),
        "left_leg": make_leg_pts([
            (0.00,  16.0,-16.5, -9.2,  0.52,  1.42, 0.0),
            (0.085, 24.0,-15.0,-10.5,  0.58,  1.80, 0.0),
            (0.135, 30.0,-14.0, -9.5,  0.50,  2.15, 0.0),
            (0.26,  31.0,-14.0, -9.5,  0.50,  2.20, 0.0),
            (L3,    11.5,-18.0, -9.0,  0.48,  1.30, 0.0),
        ]),
    }
    anims.append(make_anim("M1 3", L3, False, bone_uuids, c3_tracks))
    sample_map["M1 3"] = [0.00, 0.085, 0.135, 0.26, L3]

    # =========================================================================
    # 4. M1 4 (`combo_4`, len=0.56s, hit=0.155s) — Estocada Pesada a Dos Manos
    # =========================================================================
    L4 = 0.56
    c4_tracks = {
        "low_body": {
            "rotation": [
                (0.00, *i0["low_body"]["rotation"]),
                (0.095,-6.0,  38.0, -5.5),
                (0.155,20.0, -34.0,  5.5),
                (0.34, 21.0, -35.0,  5.5),
                (0.45, 12.0, -22.0,  3.5),
                (L4,   *i0["low_body"]["rotation"]),
            ],
            "position": [
                (0.00, *i0["low_body"]["position"]),
                (0.095,-0.35,-1.55,  1.25),
                (0.155, 0.22,-1.85, -2.85),
                (0.34,  0.26,-1.80, -2.95),
                (0.45,  0.20,-0.80, -1.25),
                (L4,   *i0["low_body"]["position"]),
            ],
        },
        "body": {
            "rotation": [
                (0.00, *i0["body"]["rotation"]),
                (0.095,-4.0,  18.0, -3.0),
                (0.155, 6.0, -16.0,  3.0),
                (0.34,  6.5, -17.0,  3.0),
                (0.45,  2.5,  -6.0,  1.5),
                (L4,   *i0["body"]["rotation"]),
            ],
        },
        "head": {
            "rotation": [
                (0.00, *i0["head"]["rotation"]),
                (0.095, 6.0, -36.0,  4.0),
                (0.155,-16.0, 44.0, -5.5),
                (0.34,-17.0,  46.0, -5.5),
                (0.45, -8.0,  22.0, -2.5),
                (L4,   *i0["head"]["rotation"]),
            ],
        },
        "right_arm": {
            # Brazo derecho nivelado directo al objetivo en estocada pesada
            "rotation": [
                (0.00, *i0["right_arm"]["rotation"]),
                (0.095, 42.0,  12.0,  18.0),
                (0.155,-114.0, 40.0,   4.0),
                (0.34,-116.0,  42.0,   4.0),
                (0.45, -72.0,  14.0,  10.0),
                (L4,   *i0["right_arm"]["rotation"]),
            ],
            "position": [
                (0.00, *i0["right_arm"]["position"]),
                (0.095,-0.40, 0.20,  1.55),
                (0.155, 0.48, 0.42, -2.30),
                (0.34,  0.50, 0.42, -2.35),
                (L4,   *i0["right_arm"]["position"]),
            ],
        },
        "right_arm_item": {
            # +85° alinea la lanza casi horizontal recta al pecho enemigo (~22px)!
            "rotation": [
                (0.00, *g_item),
                (0.095,-44.0,-16.0,   0.0),
                (0.155, 85.0,  2.0,   0.0),
                (0.34,  86.0,  2.0,   0.0),
                (0.45,  24.0,  0.0,   0.0),
                (L4,   *g_item),
            ],
        },
        "left_arm": {
            # Brazo izquierdo cruzando firme al asta trasera (agarre real a dos manos!)
            "rotation": [
                (0.00, *i0["left_arm"]["rotation"]),
                (0.095,-92.0,  86.0, -34.0),
                (0.155,-138.0, 68.0, -48.0),
                (0.34,-140.0,  70.0, -49.0),
                (0.45, -62.0,  34.0, -24.0),
                (L4,   *i0["left_arm"]["rotation"]),
            ],
            "position": [
                (0.00, *i0["left_arm"]["position"]),
                (0.095,-0.90, 0.10, -0.60),
                (0.155,-1.15, 0.25, -1.85),
                (0.34, -1.15, 0.25, -1.85),
                (L4,   *i0["left_arm"]["position"]),
            ],
        },
        "right_leg": make_leg_pts([
            (0.00, -12.5, 14.0,  6.5, -0.55, -1.40, 0.0),
            (0.095,  6.0, 14.0,  7.0, -0.55, -0.45, 0.0),
            (0.155,-34.0,  8.0, 11.0, -0.48, -2.85, 0.0),
            (0.34, -36.0,  8.0, 11.5, -0.48, -2.95, 0.0),
            (0.45, -22.0, 12.0,  8.5, -0.52, -2.05, 0.0),
            (L4,   -12.5, 14.0,  6.5, -0.55, -1.40, 0.0),
        ]),
        "left_leg": make_leg_pts([
            (0.00,  11.5,-18.0, -9.0,  0.48,  1.30, 0.0),
            (0.095, 22.0,-16.0, -9.5,  0.50,  1.55, 0.0),
            (0.155, 38.0,-14.0,-10.0,  0.48,  2.55, 0.0),
            (0.34,  40.0,-14.0,-10.0,  0.48,  2.65, 0.0),
            (0.45,  24.0,-16.0, -9.5,  0.48,  1.85, 0.0),
            (L4,    11.5,-18.0, -9.0,  0.48,  1.30, 0.0),
        ]),
    }
    anims.append(make_anim("M1 4", L4, False, bone_uuids, c4_tracks))
    sample_map["M1 4"] = [0.00, 0.095, 0.155, 0.34, 0.45, L4]

    # =========================================================================
    # 5. M1 4 ARRIBA (`combo_4_arriba`, len=0.56s, hit=0.15s) — Uppercut Dragón
    # =========================================================================
    c4u_tracks = {
        "low_body": {
            "rotation": [
                (0.00, *i0["low_body"]["rotation"]),
                (0.09,  17.0,  26.0, -4.5),
                (0.15, -16.0, -32.0,  5.5),
                (0.33, -18.0, -34.0,  6.0),
                (0.45,  10.0, -20.0,  2.5),
                (L4,   *i0["low_body"]["rotation"]),
            ],
            "position": [
                (0.00, *i0["low_body"]["position"]),
                (0.09, -0.30, -2.15,  0.45),
                (0.15,  0.25,  2.15, -1.35),
                (0.33,  0.30,  1.75, -1.40),
                (0.45,  0.20, -1.05, -0.35),
                (L4,   *i0["low_body"]["position"]),
            ],
        },
        "body": {
            "rotation": [
                (0.00, *i0["body"]["rotation"]),
                (0.09,  5.0,  14.0, -2.5),
                (0.15, -9.0, -16.0,  3.5),
                (0.33,-10.0, -18.0,  4.0),
                (0.45,  2.0,  -2.0,  1.0),
                (L4,   *i0["body"]["rotation"]),
            ],
        },
        "head": {
            "rotation": [
                (0.00, *i0["head"]["rotation"]),
                (0.09,   6.0, -28.0,  3.0),
                (0.15, -24.0,  36.0, -4.5),
                (0.33, -25.0,  38.0, -5.0),
                (0.45,  -4.0,  16.0, -1.5),
                (L4,   *i0["head"]["rotation"]),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00, *i0["right_arm"]["rotation"]),
                (0.09,  32.0,  14.0,  24.0),
                (0.15,-146.0,  26.0, -16.0),
                (0.33,-150.0,  28.0, -16.0),
                (0.45, -56.0, -10.0,  18.0),
                (L4,   *i0["right_arm"]["rotation"]),
            ],
            "position": [
                (0.00, *i0["right_arm"]["position"]),
                (0.09, -0.25, -0.85,  0.55),
                (0.15,  0.22,  1.45, -1.25),
                (0.33,  0.24,  1.50, -1.20),
                (L4,   *i0["right_arm"]["position"]),
            ],
        },
        "right_arm_item": {
            "rotation": [
                (0.00, *g_item),
                (0.09, -88.0, -18.0,  0.0),
                (0.15,  92.0,   0.0,  0.0),
                (0.33,  94.0,   0.0,  0.0),
                (0.45,  10.0,   0.0,  0.0),
                (L4,   *g_item),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00, *i0["left_arm"]["rotation"]),
                (0.09, -38.0,  18.0, -22.0),
                (0.15,  44.0,  18.0, -42.0),
                (0.33,  48.0,  20.0, -44.0),
                (0.45,  20.0,  14.0, -20.0),
                (L4,   *i0["left_arm"]["rotation"]),
            ],
            "position": [
                (0.00, *i0["left_arm"]["position"]),
                (0.15,  0.25, -0.15, 0.70),
                (L4,   *i0["left_arm"]["position"]),
            ],
        },
        "right_leg": make_leg_pts([
            (0.00, -12.5, 14.0,  6.5, -0.55, -1.40, 0.00),
            (0.09, -22.0, 14.0,  9.5, -0.60, -1.70, 0.00),
            (0.15, -42.0, 10.0,  8.0, -0.45, -1.90, 2.90),
            (0.33, -34.0, 10.0,  8.0, -0.48, -1.60, 2.20),
            (0.45, -18.0, 14.0,  8.0, -0.55, -1.60, 0.00),
            (L4,   -12.5, 14.0,  6.5, -0.55, -1.40, 0.00),
        ]),
        "left_leg": make_leg_pts([
            (0.00,  11.5,-18.0, -9.0,  0.48,  1.30, 0.00),
            (0.09,  20.0,-18.0,-10.0,  0.55,  1.60, 0.00),
            (0.15,  18.0,-12.0, -6.5,  0.38,  0.55, 1.65),
            (0.33,  14.0,-12.0, -7.0,  0.42,  0.40, 1.25),
            (0.45,  15.0,-18.0, -9.2,  0.49,  1.45, 0.00),
            (L4,    11.5,-18.0, -9.0,  0.48,  1.30, 0.00),
        ]),
    }
    anims.append(make_anim("M1 4 Arriba", L4, False, bone_uuids, c4u_tracks))
    sample_map["M1 4 Arriba"] = [0.00, 0.09, 0.15, 0.33, 0.45, L4]

    # =========================================================================
    # 6. M1 4 ABAJO (`combo_4_abajo`, len=0.58s, hit=0.155s) — Downslam Aéreo
    # =========================================================================
    L4D = 0.58
    c4d_tracks = {
        "low_body": {
            "rotation": [
                (0.00,  -8.0, -10.0,  0.0),
                (0.095,-14.0,  22.0, -4.0),
                (0.155, 22.0, -26.0,  4.5),      # En vuelo picando hacia adelante
                (0.35,  24.0, -28.0,  5.0),      # Aterrizaje rodilla flexionada
                (0.47,  12.0, -18.0,  2.5),
                (L4D,   *i0["low_body"]["rotation"]),
            ],
            "position": [
                (0.00,  0.00,  1.25,  0.00),
                (0.095,-0.20,  2.40,  0.45),     # Arriba en el aire antes de clavar
                (0.155, 0.20, -0.60, -1.90),     # Impacto descendiendo limpio
                (0.35,  0.22, -1.85, -2.05),     # Recepción de aterrizaje estable
                (0.47,  0.15, -0.75, -0.80),
                (L4D,   *i0["low_body"]["position"]),
            ],
        },
        "body": {
            "rotation": [
                (0.00, -4.0,  0.0,   0.0),
                (0.095,-6.0, 12.0,  -2.0),
                (0.155, 8.0,-14.0,   3.0),
                (0.35,  9.0,-15.0,   3.0),
                (0.47,  3.0, -4.0,   1.0),
                (L4D,  *i0["body"]["rotation"]),
            ],
        },
        "head": {
            "rotation": [
                (0.00,  8.0,  10.0,  0.0),
                (0.095, 6.0, -20.0,  2.5),
                (0.155,-20.0, 32.0, -4.0),
                (0.35, -22.0, 34.0, -4.0),
                (0.47,  -8.0, 16.0, -1.5),
                (L4D,   *i0["head"]["rotation"]),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00, -96.0,  10.0,  12.0),
                (0.095,-154.0, 16.0,  10.0),     # Lanza alta sobre cabeza
                (0.155,-100.0, 26.0,   6.0),     # Golpea diagonal abajo sin clavar bajo piso!
                (0.35, -104.0, 26.0,   6.0),
                (0.47,  -56.0,  0.0,  12.0),
                (L4D,   *i0["right_arm"]["rotation"]),
            ],
            "position": [
                (0.00,  0.00,  0.80, -0.50),
                (0.095,-0.15,  1.35, -0.20),
                (0.155, 0.35,  0.42, -1.75),
                (0.35,  0.35,  0.42, -1.75),
                (L4D,   *i0["right_arm"]["position"]),
            ],
        },
        "right_arm_item": {
            # Torso +30°, brazo -100° -> arm world -70°; item +92° -> punta ~+22° picando limpio encima de y=+3px!
            "rotation": [
                (0.00,  16.0,  0.0,  0.0),
                (0.095, 44.0,  0.0,  0.0),
                (0.155, 92.0,  4.0,  0.0),
                (0.35,  86.0,  4.0,  0.0),
                (0.47,  18.0,  0.0,  0.0),
                (L4D,   *g_item),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00, -88.0, -18.0, -10.0),
                (0.095,-144.0,-20.0, -14.0),
                (0.155, -88.0,-32.0,  12.0),
                (0.35,  -84.0,-34.0,  12.0),
                (0.47,   10.0, 12.0, -14.0),
                (L4D,   *i0["left_arm"]["rotation"]),
            ],
            "position": [
                (0.00,  0.15,  0.65, -0.35),
                (0.095, 0.25,  1.25, -0.35),
                (0.155, 0.55,  0.38, -1.55),
                (L4D,   *i0["left_arm"]["position"]),
            ],
        },
        "right_leg": make_leg_pts([
            (0.00, -24.0, 10.0,  6.0, -0.45, -1.10, 1.40),
            (0.095,-36.0, 10.0,  8.0, -0.45, -1.40, 2.20),
            (0.155,-34.0, 10.0, 10.0, -0.50, -2.55, 0.40),
            (0.35, -36.0, 10.0, 10.5, -0.50, -2.65, 0.00),
            (0.47, -20.0, 12.0,  8.0, -0.52, -1.85, 0.00),
            (L4D,  -12.5, 14.0,  6.5, -0.55, -1.40, 0.00),
        ]),
        "left_leg": make_leg_pts([
            (0.00,  16.0,-12.0, -6.0,  0.42,  0.90, 1.10),
            (0.095, 28.0,-12.0, -8.0,  0.45,  1.25, 1.60),
            (0.155, 36.0,-14.0,-10.0,  0.48,  2.35, 0.30),
            (0.35,  38.0,-14.0,-10.5,  0.48,  2.45, 0.00),
            (0.47,  20.0,-16.0, -9.5,  0.48,  1.70, 0.00),
            (L4D,   11.5,-18.0, -9.0,  0.48,  1.30, 0.00),
        ]),
    }
    anims.append(make_anim("M1 4 Abajo", L4D, False, bone_uuids, c4d_tracks))
    sample_map["M1 4 Abajo"] = [0.00, 0.095, 0.155, 0.35, 0.47, L4D]

    return anims, sample_map


def frame_to_r6_bb_anim(clip_name, anim, bone_uuids):
    """Convierte el clip evaluado continuo directamente al formato R6 de Blockbench (Javicubito-R6.bbmodel y Javicubito.bbmodel)."""
    length = anim["length"]
    # Muestrea a 60 Hz con keyframes clave limpios
    n = int(round(length * 60)) + 1
    times = sorted(set([round(min(length, i / 60.0), 5) for i in range(n)] + [round(c, 5) for c in (anim.get("contacts") or [length * 0.25])] + [round(length, 5)]))
    prev = {}
    frames = [(t, eval_frame_continuous(anim, t, prev)[1]) for t in times]

    def rot_deg(rx, ry, rz):
        return [round(-rx * DEG, 4), round(-ry * DEG, 4), round(rz * DEG, 4)]

    # Mapeo inverso de export-blockbench.js + game.js
    track_spec = {}
    for t, fr in frames:
        lie = min(1.0, abs(math.sin(fr["ix"])))
        by_bb = (16.0 + fr["by"]) * (1.0 - lie * 0.78) - 16.0
        vals = {
            "body_root": {
                "rotation": rot_deg(fr["ix"], fr["iy"], fr["iz"]),
                "position": [round(-fr["bx"], 4), round(by_bb, 4), round(fr["bz"], 4)],
            },
            "torso": {
                "rotation": rot_deg(fr["tx"], fr["ty"], fr["tz"]),
                "position": [round(-fr["tpx"], 4), round(fr["tpy"], 4), round(fr["tpz"], 4)],
            },
            "head": {
                "rotation": rot_deg(fr["hx"], fr["hy"], fr["hz"]),
                "position": [round(-fr["hpx"], 4), round(fr["hpy"], 4), round(fr["hpz"], 4)],
            },
            "rightArm": {
                "rotation": rot_deg(fr["arx"], fr["ary"], fr["arz"]),
                "position": [round(-fr["arpx"], 4), round(fr["arpy"], 4), round(fr["arpz"], 4)],
            },
            "leftArm": {
                "rotation": rot_deg(fr["alx"], fr["aly"], fr["alz"]),
                "position": [round(-fr["alpx"], 4), round(fr["alpy"], 4), round(fr["alpz"], 4)],
            },
            "rightLeg": {
                "rotation": rot_deg(fr["lrx"], fr["lry"], fr["lrz"]),
                "position": [round(-fr["lrpx"], 4), round(fr["lrpy"], 4), round(fr["lrpz"], 4)],
            },
            "leftLeg": {
                "rotation": rot_deg(fr["llx"], fr["lly"], fr["llz"]),
                "position": [round(-fr["llpx"], 4), round(fr["llpy"], 4), round(fr["llpz"], 4)],
            },
            "weapon": {
                "rotation": rot_deg(fr["sx"], fr["sy"], fr["sz"]),
            },
        }
        for bname, bmap in vals.items():
            track_spec.setdefault(bname, {"rotation": [], "position": []})
            for ch_name, vec in bmap.items():
                track_spec[bname][ch_name].append((t, vec[0], vec[1], vec[2]))

    animators = {}
    for bname, chs in track_spec.items():
        buuid = bone_uuids.get(bname)
        if not buuid:
            continue
        kfs = []
        for ch_name in ("rotation", "position"):
            pts = chs.get(ch_name, [])
            if not pts or all(abs(p[1]) < 0.04 and abs(p[2]) < 0.04 and abs(p[3]) < 0.04 for p in pts):
                continue
            # Mantiene todos los keyframes pares/extremos + reduce colineales dentro de 0.35° / 0.05px para edición limpia
            keep = [True] * len(pts)
            tol = 0.35 if ch_name == "rotation" else 0.05
            for idx in range(1, len(pts) - 1):
                a_i = idx - 1
                while not keep[a_i]:
                    a_i -= 1
                b_i = idx + 1
                dt = pts[b_i][0] - pts[a_i][0]
                k = (pts[idx][0] - pts[a_i][0]) / dt if dt > 1e-6 else 0.0
                if all(abs(pts[idx][c] - (pts[a_i][c] + (pts[b_i][c] - pts[a_i][c]) * k)) < tol for c in (1, 2, 3)):
                    keep[idx] = False
            for idx, (t, vx, vy, vz) in enumerate(pts):
                if keep[idx]:
                    kfs.append({
                        "channel": ch_name,
                        "data_points": [{"x": vx, "y": vy, "z": vz}],
                        "uuid": uid(f"r6/{clip_name}/{bname}/{ch_name}/{idx}"),
                        "time": round(t, 4),
                        "color": -1,
                        "interpolation": "catmullrom",
                    })
        if kfs:
            animators[buuid] = {"name": bname, "type": "bone", "keyframes": kfs}

    return {
        "uuid": uid("r6/anim/" + clip_name),
        "name": clip_name,
        "loop": anim.get("loop", "once"),
        "override": False,
        "length": round(length, 4),
        "snapping": 60,
        "selected": False,
        "anim_time_update": "",
        "blend_weight": "",
        "start_delay": "",
        "loop_delay": "",
        "codex_contacts": anim.get("contacts", []),
        "animators": animators,
    }


def collect_r6_uuids(outliner):
    out = {}
    for node in outliner:
        if isinstance(node, dict):
            if "name" in node and "uuid" in node:
                out[node["name"]] = node["uuid"]
            out.update(collect_r6_uuids(node.get("children", [])))
    return out


def upsert_animations(bb_data, new_anims, replace_names):
    kept = [a for a in (bb_data.get("animations") or []) if a.get("name") not in replace_names]
    bb_data["animations"] = kept + new_anims
    return bb_data


def main():
    bbs_model = json.loads(BBS_BBMODEL.read_text(encoding="utf-8"))
    uuids_bbs = javi_mod.collect_bone_uuids(bbs_model["outliner"])
    m1_anims, sample_map = author_javi_bg_m1(uuids_bbs)

    spec_list = [
        ("M1 1", "combo_1", [0.115]),
        ("M1 2", "combo_2", [0.12]),
        ("M1 3", "combo_3", [0.135]),
        ("M1 4", "combo_4", [0.155]),
        ("M1 4 Arriba", "combo_4_arriba", [0.15]),
        ("M1 4 Abajo", "combo_4_abajo", [0.155]),
    ]
    by_bbs_name = {a["name"]: a for a in m1_anims}
    for bbs_name, _, cts in spec_list:
        by_bbs_name[bbs_name]["contacts"] = cts

    # 1. Guardar Javicubito_BBS.bbmodel con las nuevas M1 1..M1 4 Abajo
    bbs_names = {s[0] for s in spec_list}
    upsert_animations(bbs_model, m1_anims, bbs_names)
    BBS_BBMODEL.write_text(json.dumps(bbs_model, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Actualizado {BBS_BBMODEL} ({len(bbs_model['animations'])} animaciones)")

    # 2. Compilar JSONs del juego en personajes/javi/Ataques basicos/Animation/
    OUT_ANIM_DIR.mkdir(parents=True, exist_ok=True)
    for bbs_name, clip_name, cts in spec_list:
        clip_json = compile_clip(by_bbs_name[bbs_name], cts)
        out_f = OUT_ANIM_DIR / f"{clip_name}.json"
        out_f.write_text(json.dumps(clip_json, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"  -> {out_f.name}: len={clip_json['length']}s, frames={len(clip_json['samples'])}, chans={len(clip_json['channels'])}")

    # 3. Guardar animaciones en los modelos base R6 (Javicubito-R6.bbmodel y Javicubito.bbmodel)
    r6_names = {s[1] for s in spec_list}
    for r6_path in (R6_BBMODEL, BASE_BBMODEL):
        if not r6_path.exists():
            continue
        r6_data = json.loads(r6_path.read_text(encoding="utf-8"))
        r6_uuids = collect_r6_uuids(r6_data.get("outliner", []))
        r6_anims = [
            frame_to_r6_bb_anim(clip_name, by_bbs_name[bbs_name], r6_uuids)
            for bbs_name, clip_name, _ in spec_list
        ]
        upsert_animations(r6_data, r6_anims, r6_names)
        r6_path.write_text(json.dumps(r6_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Actualizado {r6_path.name} ({len(r6_data['animations'])} animaciones)")

    # 4. Hoja de contacto matemática con lanza 3D
    SCRATCH_DIR.mkdir(parents=True, exist_ok=True)
    sheet_path = SCRATCH_DIR / "javi_m1_bg_sheet.png"
    old_m1.render_javi_m1_sheet(m1_anims, sample_map, sheet_path)
    print(f"Hoja de contacto guardada: {sheet_path}")


if __name__ == "__main__":
    main()
