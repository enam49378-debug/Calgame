# -*- coding: utf-8 -*-
"""
Autor de animaciones de movimiento estilo Roblox Battlegrounds para Javicubito ("Lancero Cúbico").
Mismo pipeline limpio que los M1 (`autor_javi_m1_bg.py`):
  - Cero squash/stretch cartoon (`scale = 1.0` uniforme en todos los huesos).
  - Peso marcial calmado, zancadas controladas con elevación real de pies y lanza 3D portada con criterio.
  - Ciclos completos para `idle*` y `caminar*` / `correr*` en las 4 direcciones (Frente, Atrás, Izq, Der) + Sin Arma.

Actualiza simultáneamente:
  1) personajes/javi/Animation/*.json (usado por `actualizar_personajes.py` -> `js/animations.js`)
  2) blockbench/Javicubito/Javicubito_BBS.bbmodel (formato BBS)
  3) blockbench/Javicubito/Javicubito-R6.bbmodel y Javicubito.bbmodel (modelos base R6)
"""
import json
import sys
from pathlib import Path

TOOLS_DIR = Path(__file__).resolve().parent
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

import gen_javicubito_movement as javi_mod
import gen_javicubito_m1 as old_m1
import autor_javi_m1_bg as m1_bg

REPO = TOOLS_DIR.parent
MOV_ANIM_DIR = REPO / "personajes" / "javi" / "Animation"
BBS_BBMODEL = m1_bg.BBS_BBMODEL
R6_BBMODEL = m1_bg.R6_BBMODEL
BASE_BBMODEL = m1_bg.BASE_BBMODEL
SCRATCH_DIR = m1_bg.SCRATCH_DIR
make_leg_pts = m1_bg.make_leg_pts


def make_loop_legs(l_pts, r_pts):
    return make_leg_pts(l_pts), make_leg_pts(r_pts)


def author_javi_bg_movement(bone_uuids):
    """Genera los 12 clips base de movimiento Battlegrounds (loop=True, cero scale cartoon)."""
    make_anim = javi_mod.make_bb_anim
    anims = []
    sample_map = {}

    # Guardia base Battlegrounds (alineada con el inicio/fin de M1 para transiciones sedosas)
    g_item = (6.0, -10.0, 0.0)
    r_leg0 = (-12.5, 14.0, 6.5, -0.55, -1.40, 0.0)
    l_leg0 = (11.5, -18.0, -9.0, 0.48, 1.30, 0.0)

    # =========================================================================
    # 1. IDLE (`idle`, `idle_combate`, `idle_despierto`) — 1.85s loop
    # Guardia anime de lancero: pecho vivo, perfil marcado y lanza respirando en mano.
    # =========================================================================
    LI = 1.85
    idle_tracks = {
        "low_body": {
            "rotation": [
                (0.00, 3.0, -20.0, 2.5),
                (0.46, 5.2, -22.5, 3.8),
                (0.92, 7.5, -25.0, 5.0),
                (1.38, 5.0, -22.2, 3.6),
                (LI,   3.0, -20.0, 2.5),
            ],
            "position": [
                (0.00, 0.25,  0.52,  0.10),
                (0.46, 0.38, -0.18, -0.05),
                (0.92, 0.50, -0.85, -0.20),
                (1.38, 0.36, -0.14, -0.04),
                (LI,   0.25,  0.52,  0.10),
            ],
        },
        "body": {
            "rotation": [
                (0.00, -2.5,  5.0,  1.5),
                (0.52, -0.5,  8.5, -0.5),
                (1.02,  1.5, 12.0, -2.2),
                (1.48, -0.6,  8.0, -0.2),
                (LI,   -2.5,  5.0,  1.5),
            ],
            "position": [
                (0.00, 0.0,  0.38, 0.0),
                (0.95, 0.0, -0.26, 0.0),
                (LI,   0.0,  0.38, 0.0),
            ],
        },
        "head": {
            "rotation": [
                (0.00, -2.0, 15.0, -1.5),
                (0.55,  1.2, 18.0, -2.8),
                (1.05,  3.8, 21.0, -4.0),
                (1.50,  0.8, 17.6, -2.5),
                (LI,   -2.0, 15.0, -1.5),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00, -44.0, -18.0, 14.0),
                (0.54, -37.0, -14.5, 17.0),
                (1.04, -30.0, -11.0, 20.0),
                (1.48, -37.5, -14.8, 16.5),
                (LI,   -44.0, -18.0, 14.0),
            ],
            "position": [
                (0.00, -0.18, 0.45, -0.60),
                (0.96, -0.05, 0.25, -0.45),
                (LI,   -0.18, 0.45, -0.60),
            ],
        },
        "right_arm_item": {
            "rotation": [
                (0.00,  8.0, -10.0, 0.0),
                (0.98, 22.0,  -6.0, 0.0),
                (LI,    8.0, -10.0, 0.0),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00, 22.0, 16.0, -24.0),
                (0.54, 15.0, 13.5, -20.0),
                (1.04,  8.0, 11.0, -16.0),
                (1.48, 15.5, 13.8, -20.5),
                (LI,   22.0, 16.0, -24.0),
            ],
            "position": [
                (0.00, 0.0, 0.40, 0.30),
                (0.96, 0.0, 0.22, 0.20),
                (LI,   0.0, 0.40, 0.30),
            ],
        },
        "right_leg": make_leg_pts([
            (0.00, -13.0, 14.0,  6.5, -0.55, -1.45, 0.0),
            (0.92, -16.5, 14.0,  9.2, -0.44, -1.45, 0.0),
            (LI,   -13.0, 14.0,  6.5, -0.55, -1.45, 0.0),
        ]),
        "left_leg": make_leg_pts([
            (0.00,  12.0,-18.0, -9.0,  0.48,  1.35, 0.0),
            (0.92,  15.5,-18.0, -6.2,  0.60,  1.35, 0.0),
            (LI,    12.0,-18.0, -9.0,  0.48,  1.35, 0.0),
        ]),
    }
    anims.append(make_anim("Idle", LI, True, bone_uuids, idle_tracks))
    sample_map["Idle"] = [0.00, 0.46, 0.92, 1.38, LI]

    # =========================================================================
    # 2. IDLE SIN ARMA (`idle_sin_arma`) — 1.85s loop
    # =========================================================================
    idle_unarmed_tracks = {
        "low_body": idle_tracks["low_body"],
        "body": idle_tracks["body"],
        "head": idle_tracks["head"],
        "right_arm": {
            "rotation": [
                (0.00, -18.0, -12.0, 14.0),
                (0.96,  -8.0,  -8.0, 18.0),
                (LI,   -18.0, -12.0, 14.0),
            ],
            "position": [
                (0.00, 0.0, 0.40, -0.20),
                (0.96, 0.0, 0.22, -0.08),
                (LI,   0.0, 0.40, -0.20),
            ],
        },
        "right_arm_item": {"rotation": [(0.00, *g_item), (LI, *g_item)]},
        "left_arm": idle_tracks["left_arm"],
        "right_leg": idle_tracks["right_leg"],
        "left_leg": idle_tracks["left_leg"],
    }
    anims.append(make_anim("Idle unarmed", LI, True, bone_uuids, idle_unarmed_tracks))
    sample_map["Idle unarmed"] = [0.00, 0.92, LI]

    # =========================================================================
    # Helper para construir ciclos expresivos estilo Anime Battlegrounds (Walk / Run)
    # =========================================================================
    def build_forward_cycle(name, L, lean_deg, stride_deg, leg_lift, bob_down, bob_up, yaw_amp, roll_amp, spear_mode):
        t0, t1, t2, t3, t4 = 0.0, L * 0.25, L * 0.50, L * 0.75, L
        r_leg = make_leg_pts([
            (t0, -stride_deg,        4.0,  3.5, -0.22, -0.55, 0.00),
            (t1,  6.0,               2.0,  2.5, -0.20,  0.00, 0.00),
            (t2,  stride_deg * 0.92, 2.0,  3.0, -0.22,  0.48, 0.00),
            (t3, -16.0,              4.0,  3.5, -0.20, -0.15, leg_lift),
            (t4, -stride_deg,        4.0,  3.5, -0.22, -0.55, 0.00),
        ])
        l_leg = make_leg_pts([
            (t0,  stride_deg * 0.92, -2.0, -3.0, 0.22,  0.48, 0.00),
            (t1, -16.0,              -4.0, -3.5, 0.20, -0.15, leg_lift),
            (t2, -stride_deg,        -4.0, -3.5, 0.22, -0.55, 0.00),
            (t3,  6.0,               -2.0, -2.5, 0.20,  0.00, 0.00),
            (t4,  stride_deg * 0.92, -2.0, -3.0, 0.22,  0.48, 0.00),
        ])
        if spear_mode == "sprint_back":
            # Sprint Anime Ninja/Battlegrounds: lanza lanzada atrás arriba con balanceo vivo y brazo izquierdo potente
            arm_r = {
                "rotation": [
                    (t0, 42.0, 12.0, -22.0),
                    (t1, 52.0, 16.0, -25.0),
                    (t2, 38.0, 10.0, -20.0),
                    (t3, 49.0, 15.0, -24.0),
                    (t4, 42.0, 12.0, -22.0),
                ],
                "position": [
                    (t0, -0.18, 0.42, 0.48),
                    (t2, -0.12, 0.48, 0.32),
                    (t4, -0.18, 0.42, 0.48),
                ],
            }
            item_r = {
                "rotation": [
                    (t0, 126.0, -12.0, -4.0),
                    (t1, 134.0, -15.0, -4.0),
                    (t2, 122.0, -10.0, -4.0),
                    (t3, 132.0, -14.0, -4.0),
                    (t4, 126.0, -12.0, -4.0),
                ],
            }
            arm_l = {
                "rotation": [
                    (t0,  46.0, -12.0, -18.0),
                    (t1,  -6.0,   0.0, -14.0),
                    (t2, -62.0,  18.0, -16.0),
                    (t3,  -4.0,   2.0, -14.0),
                    (t4,  46.0, -12.0, -18.0),
                ],
                "position": [
                    (t0, 0.0, 0.26,  0.38),
                    (t2, 0.0, 0.46, -0.55),
                    (t4, 0.0, 0.26,  0.38),
                ],
            }
        elif spear_mode == "walk_guard":
            # Caminar expresivo de combate anime: lanza balanceándose claro con la zancada y hombros activos!
            arm_r = {
                "rotation": [
                    (t0, -54.0, -14.0, -10.0),
                    (t1, -40.0,  -9.0,  -8.0),
                    (t2, -26.0,  -4.0,  -6.0),
                    (t3, -40.0,  -9.0,  -8.0),
                    (t4, -54.0, -14.0, -10.0),
                ],
                "position": [
                    (t0, -0.18, 0.48, -0.75),
                    (t2, -0.08, 0.36, -0.35),
                    (t4, -0.18, 0.48, -0.75),
                ],
            }
            item_r = {
                "rotation": [
                    (t0, 32.0, -12.0, 0.0),
                    (t2, 14.0,  -6.0, 0.0),
                    (t4, 32.0, -12.0, 0.0),
                ],
            }
            arm_l = {
                "rotation": [
                    (t0,  34.0, -10.0, -16.0),
                    (t1,   0.0,   0.0, -12.0),
                    (t2, -38.0,  14.0, -16.0),
                    (t3,   0.0,   0.0, -12.0),
                    (t4,  34.0, -10.0, -16.0),
                ],
                "position": [
                    (t0, 0.0, 0.30,  0.35),
                    (t2, 0.0, 0.44, -0.45),
                    (t4, 0.0, 0.30,  0.35),
                ],
            }
        else:
            amp = stride_deg * 1.05
            arm_r = {
                "rotation": [
                    (t0, -amp,        10.0, 15.0),
                    (t1,  0.0,         2.0, 12.0),
                    (t2,  amp * .88, -10.0, 15.0),
                    (t3,  0.0,         2.0, 12.0),
                    (t4, -amp,        10.0, 15.0),
                ],
                "position": [(t0, 0.0, 0.40, -0.38), (t2, 0.0, 0.30, 0.32), (t4, 0.0, 0.40, -0.38)],
            }
            item_r = {"rotation": [(t0, *g_item), (t4, *g_item)]}
            arm_l = {
                "rotation": [
                    (t0,  amp * .88,  10.0, -15.0),
                    (t1,  0.0,        -2.0, -12.0),
                    (t2, -amp,       -10.0, -15.0),
                    (t3,  0.0,        -2.0, -12.0),
                    (t4,  amp * .88,  10.0, -15.0),
                ],
                "position": [(t0, 0.0, 0.30, 0.32), (t2, 0.0, 0.40, -0.38), (t4, 0.0, 0.30, 0.32)],
            }

        tr = {
            "low_body": {
                "rotation": [
                    (t0, lean_deg,        yaw_amp, -roll_amp),
                    (t1, lean_deg - 2.5,  0.0,      roll_amp * .35),
                    (t2, lean_deg,       -yaw_amp,  roll_amp),
                    (t3, lean_deg - 2.5,  0.0,     -roll_amp * .35),
                    (t4, lean_deg,        yaw_amp, -roll_amp),
                ],
                "position": [
                    (t0,  0.22, bob_down, -0.45),
                    (t1,  0.04, bob_up,   -0.75),
                    (t2, -0.22, bob_down, -0.45),
                    (t3, -0.04, bob_up,   -0.75),
                    (t4,  0.22, bob_down, -0.45),
                ],
            },
            "body": {
                "rotation": [
                    (t0, lean_deg * .38, -yaw_amp * 1.25,  roll_amp * .65),
                    (t1, lean_deg * .28,  0.0,             0.0),
                    (t2, lean_deg * .38,  yaw_amp * 1.25, -roll_amp * .65),
                    (t3, lean_deg * .28,  0.0,             0.0),
                    (t4, lean_deg * .38, -yaw_amp * 1.25,  roll_amp * .65),
                ],
                "position": [(t0, 0.0, -0.10, -0.15), (t1, 0.0, 0.32, -0.25), (t2, 0.0, -0.10, -0.15), (t3, 0.0, 0.32, -0.25), (t4, 0.0, -0.10, -0.15)],
            },
            "head": {
                "rotation": [
                    (t0, -lean_deg * 0.92, -yaw_amp * .45,  roll_amp * .4),
                    (t1, -lean_deg * 0.78,  0.0,            0.0),
                    (t2, -lean_deg * 0.92,  yaw_amp * .45, -roll_amp * .4),
                    (t3, -lean_deg * 0.78,  0.0,            0.0),
                    (t4, -lean_deg * 0.92, -yaw_amp * .45,  roll_amp * .4),
                ],
            },
            "right_arm": arm_r,
            "right_arm_item": item_r,
            "left_arm": arm_l,
            "right_leg": r_leg,
            "left_leg": l_leg,
        }
        a = make_anim(name, L, True, bone_uuids, tr)
        sample_map[name] = [round(t0, 3), round(t1, 3), round(t2, 3), round(t3, 3), round(t4, 3)]
        return a

    # 3-6. Walk & Run Front (expresivos con balanceo visible de cadera, hombros y lanza)
    anims.append(build_forward_cycle("Walk front",   0.78,  8.5, 39.0, 1.75, -1.25, 0.85, 11.5, 4.2, "walk_guard"))
    anims.append(build_forward_cycle("Walk unarmed", 0.78,  8.5, 39.0, 1.75, -1.25, 0.85, 11.5, 4.2, "unarmed"))
    anims.append(build_forward_cycle("Run front",    0.58, 22.0, 52.0, 2.55, -1.60, 0.95, 13.0, 5.5, "sprint_back"))
    anims.append(build_forward_cycle("Run unarmed",  0.58, 22.0, 52.0, 2.55, -1.60, 0.95, 13.0, 5.5, "unarmed"))

    # =========================================================================
    # Helper para Retroceso Táctico Anime (`caminar_atras` / `correr_atras`)
    # =========================================================================
    def build_back_cycle(name, L, stride_deg, leg_lift, lean_deg, bob_d, bob_u):
        t0, t1, t2, t3, t4 = 0.0, L * 0.25, L * 0.50, L * 0.75, L
        r_leg = make_leg_pts([
            (t0,  stride_deg * .88, 10.0,  5.5, -0.45,  0.55, 0.00),
            (t1,  8.0,              10.0,  5.0, -0.42,  0.15, leg_lift),
            (t2, -stride_deg,       10.0,  5.5, -0.45, -0.60, 0.00),
            (t3, -6.0,              10.0,  5.0, -0.42,  0.00, 0.00),
            (t4,  stride_deg * .88, 10.0,  5.5, -0.45,  0.55, 0.00),
        ])
        l_leg = make_leg_pts([
            (t0, -stride_deg,       -12.0, -6.5, 0.45, -0.60, 0.00),
            (t1, -6.0,              -12.0, -6.0, 0.42,  0.00, 0.00),
            (t2,  stride_deg * .88, -12.0, -6.5, 0.45,  0.55, 0.00),
            (t3,  8.0,              -12.0, -6.0, 0.42,  0.15, leg_lift),
            (t4, -stride_deg,       -12.0, -6.5, 0.45, -0.60, 0.00),
        ])
        tr = {
            "low_body": {
                "rotation": [
                    (t0, lean_deg,       -24.0,  4.0),
                    (t1, lean_deg - 2.0, -14.0,  1.5),
                    (t2, lean_deg,        -6.0, -2.5),
                    (t3, lean_deg - 2.0, -14.0,  1.5),
                    (t4, lean_deg,       -24.0,  4.0),
                ],
                "position": [
                    (t0,  0.24, bob_d, 0.35),
                    (t1,  0.12, bob_u, 0.55),
                    (t2, -0.10, bob_d, 0.35),
                    (t3,  0.12, bob_u, 0.55),
                    (t4,  0.24, bob_d, 0.35),
                ],
            },
            "body": {
                "rotation": [
                    (t0, 3.5,  10.0, -1.5),
                    (t2, 3.5,  -8.0,  2.0),
                    (t4, 3.5,  10.0, -1.5),
                ],
            },
            "head": {
                "rotation": [
                    (t0, -lean_deg * .92, 18.0, -2.0),
                    (t2, -lean_deg * .92, 16.0, -1.5),
                    (t4, -lean_deg * .92, 18.0, -2.0),
                ],
            },
            "right_arm": {
                "rotation": [
                    (t0, -58.0, -16.0, 14.0),
                    (t2, -42.0,  -8.0, 18.0),
                    (t4, -58.0, -16.0, 14.0),
                ],
                "position": [(t0, -0.18, 0.45, -0.78), (t2, -0.08, 0.38, -0.50), (t4, -0.18, 0.45, -0.78)],
            },
            "right_arm_item": {
                "rotation": [(t0, 28.0, -12.0, 0.0), (t2, 18.0, -6.0, 0.0), (t4, 28.0, -12.0, 0.0)],
            },
            "left_arm": {
                "rotation": [
                    (t0, -40.0, 20.0, -16.0),
                    (t2, -16.0, 12.0, -24.0),
                    (t4, -40.0, 20.0, -16.0),
                ],
                "position": [(t0, 0.0, 0.40, -0.45), (t2, 0.0, 0.34, -0.08), (t4, 0.0, 0.40, -0.45)],
            },
            "right_leg": r_leg,
            "left_leg": l_leg,
        }
        a = make_anim(name, L, True, bone_uuids, tr)
        sample_map[name] = [round(t0, 3), round(t1, 3), round(t2, 3), round(t3, 3), round(t4, 3)]
        return a

    anims.append(build_back_cycle("Walk Back", 0.76, 36.0, 1.55, 11.5, -1.10, 0.65))
    anims.append(build_back_cycle("Run Back",  0.60, 46.0, 2.00, 16.5, -1.45, 0.85))

    # =========================================================================
    # Helper para Strafe Lateral Anime (`_izq` / `_der`) expresivo mirando al rival!
    # =========================================================================
    def build_strafe_cycle(name, side_sign, L, swing_z, step_x, yaw_deg, lift_y, bob_d, bob_u):
        # side_sign = -1 (izquierda) | +1 (derecha)
        t0, t1, t2, t3, t4 = 0.0, L * 0.25, L * 0.50, L * 0.75, L
        r_leg = make_leg_pts([
            (t0, -14.0, 10.0 * (-side_sign),  5.0 - swing_z, -step_x, -0.50, 0.00),
            (t1, -22.0,  6.0 * (-side_sign),  4.0,           -0.45,   -0.35, lift_y),
            (t2,  16.0, 10.0 * (-side_sign),  6.0 + swing_z,  0.30,    0.35, 0.00),
            (t3,   6.0,  6.0 * (-side_sign),  5.0,           -0.30,   -0.15, 0.00),
            (t4, -14.0, 10.0 * (-side_sign),  5.0 - swing_z, -step_x, -0.50, 0.00),
        ])
        l_leg = make_leg_pts([
            (t0,  16.0,-10.0 * (-side_sign), -6.0 - swing_z, -0.30,   0.35, 0.00),
            (t1,   6.0, -6.0 * (-side_sign), -5.0,            0.30,  -0.15, 0.00),
            (t2, -14.0,-10.0 * (-side_sign), -5.0 + swing_z,  step_x,-0.50, 0.00),
            (t3, -22.0, -6.0 * (-side_sign), -4.0,            0.45,  -0.35, lift_y),
            (t4,  16.0,-10.0 * (-side_sign), -6.0 - swing_z, -0.30,   0.35, 0.00),
        ])
        yaw_lb = side_sign * yaw_deg
        roll_lb = side_sign * (-7.5)
        arm_r_rot0 = (-50.0, -14.0 if side_sign < 0 else -4.0, -10.0 if side_sign < 0 else 8.0)
        arm_r_rot2 = (-36.0,  -6.0 if side_sign < 0 else  2.0,  -6.0 if side_sign < 0 else 12.0)
        tr = {
            "low_body": {
                "rotation": [
                    (t0, 12.0, yaw_lb,            roll_lb),
                    (t1,  9.5, yaw_lb * 0.72,     roll_lb * 0.6),
                    (t2, 12.0, yaw_lb * 1.12,     roll_lb * 1.15),
                    (t3,  9.5, yaw_lb * 0.72,     roll_lb * 0.6),
                    (t4, 12.0, yaw_lb,            roll_lb),
                ],
                "position": [
                    (t0, side_sign * 0.65, bob_d, -0.30),
                    (t1, side_sign * 0.20, bob_u, -0.45),
                    (t2, side_sign * 0.65, bob_d, -0.30),
                    (t3, side_sign * 0.20, bob_u, -0.45),
                    (t4, side_sign * 0.65, bob_d, -0.30),
                ],
            },
            "body": {
                "rotation": [
                    (t0, 4.0, -yaw_lb * 0.42, -roll_lb * 0.5),
                    (t2, 4.0, -yaw_lb * 0.26, -roll_lb * 0.5),
                    (t4, 4.0, -yaw_lb * 0.42, -roll_lb * 0.5),
                ],
            },
            "head": {
                "rotation": [
                    (t0, -11.0, -yaw_lb * 0.80, -roll_lb * 0.45),
                    (t2, -11.0, -yaw_lb * 0.85, -roll_lb * 0.45),
                    (t4, -11.0, -yaw_lb * 0.80, -roll_lb * 0.45),
                ],
            },
            "right_arm": {
                "rotation": [(t0, *arm_r_rot0), (t2, *arm_r_rot2), (t4, *arm_r_rot0)],
                "position": [(t0, -0.16, 0.45, -0.68), (t2, -0.08, 0.38, -0.42), (t4, -0.16, 0.45, -0.68)],
            },
            "right_arm_item": {
                "rotation": [(t0, 28.0, -10.0, 0.0), (t2, 16.0, -6.0, 0.0), (t4, 28.0, -10.0, 0.0)],
            },
            "left_arm": {
                "rotation": [
                    (t0, -34.0, 16.0, -22.0),
                    (t2, -14.0, 10.0, -28.0),
                    (t4, -34.0, 16.0, -22.0),
                ],
                "position": [(t0, 0.0, 0.38, -0.25), (t2, 0.0, 0.34, 0.05), (t4, 0.0, 0.38, -0.25)],
            },
            "right_leg": r_leg,
            "left_leg": l_leg,
        }
        a = make_anim(name, L, True, bone_uuids, tr)
        sample_map[name] = [round(t0, 3), round(t1, 3), round(t2, 3), round(t3, 3), round(t4, 3)]
        return a

    anims.append(build_strafe_cycle("Walk left",  -1.0, 0.72, 18.0, 1.50, 26.0, 1.65, -1.05, 0.65))
    anims.append(build_strafe_cycle("Run left",   -1.0, 0.58, 24.0, 1.85, 32.0, 2.25, -1.40, 0.85))
    anims.append(build_strafe_cycle("Walk Right",  1.0, 0.72, 18.0, 1.50, 26.0, 1.65, -1.05, 0.65))
    anims.append(build_strafe_cycle("Run Right",   1.0, 0.58, 24.0, 1.85, 32.0, 2.25, -1.40, 0.85))

    # =========================================================================
    # 13. GUARDAR LANZA (`guardar_lanza`) — 0.78s (no loop, contacts: [0.36])
    # Flujo anime fluido: giro limpio de muñeca -> enfunde diagonal detrás del
    # hombro derecho (0.36s) -> soltura natural hacia `idle_sin_arma`.
    # En movimiento, `playJaviBB` superpone solo tren superior sobre caminar/correr.
    # =========================================================================
    LS = 0.78
    stow_tracks = {
        "low_body": {
            "rotation": [
                (0.00, 3.0, -20.0, 2.5),
                (0.16, 4.0, -22.0, 2.8),
                (0.36, 5.0, -24.0, 3.0),
                (0.56, 3.5, -21.5, 2.7),
                (LS,   3.0, -20.0, 2.5),
            ],
            "position": [
                (0.00, 0.25, 0.52, 0.10),
                (0.36, 0.22, 0.36, 0.08),
                (LS,   0.25, 0.52, 0.10),
            ],
        },
        "body": {
            "rotation": [
                (0.00, -2.5,  5.0,  1.5),
                (0.14, -3.0, 12.0, -2.5),
                (0.36,  5.0, 20.0, -4.5),
                (0.56,  1.5, 10.0, -1.0),
                (LS,   -2.5,  5.0,  1.5),
            ],
            "position": [
                (0.00, 0.0, 0.38, 0.0),
                (0.36, 0.0, 0.32, 0.0),
                (LS,   0.0, 0.38, 0.0),
            ],
        },
        "head": {
            "rotation": [
                (0.00, -2.0, 15.0, -1.5),
                (0.14, -3.5, 18.0, -2.0),
                (0.36,  4.0, 15.0, -3.0),
                (0.56,  0.5, 15.0, -2.0),
                (LS,   -2.0, 15.0, -1.5),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00,  -44.0, -18.0,  14.0),
                (0.14, -108.0, -24.0, -24.0),
                (0.36, -204.0,  -8.0, -12.0),
                (0.56,  -82.0, -12.0,  -6.0),
                (LS,    -18.0, -12.0,  14.0),
            ],
            "position": [
                (0.00, -0.18, 0.45, -0.60),
                (0.14, -0.45, 0.58, -0.35),
                (0.36, -0.20, 0.42,  0.34),
                (0.56, -0.18, 0.48, -0.08),
                (LS,    0.00, 0.40, -0.20),
            ],
        },
        "right_arm_item": {
            "rotation": [
                (0.00,   8.0, -10.0,   0.0),
                (0.14,  58.0,  10.0,  16.0),
                (0.36, 110.0,  28.0,  34.0),
                (0.56,  24.0,   8.0,   8.0),
                (LS,     6.0, -10.0,   0.0),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00, 22.0, 16.0, -24.0),
                (0.14, 26.0, 18.0, -28.0),
                (0.36, 30.0, 14.0, -24.0),
                (0.56, 24.0, 15.0, -24.0),
                (LS,   22.0, 16.0, -24.0),
            ],
            "position": idle_tracks["left_arm"]["position"],
        },
        "right_leg": idle_tracks["right_leg"],
        "left_leg": idle_tracks["left_leg"],
    }
    anims.append(make_anim("Stow Spear", LS, False, bone_uuids, stow_tracks))
    sample_map["Stow Spear"] = [0.00, 0.14, 0.36, 0.56, LS]

    return anims, sample_map


def main():
    bbs_model = json.loads(BBS_BBMODEL.read_text(encoding="utf-8"))
    uuids_bbs = javi_mod.collect_bone_uuids(bbs_model["outliner"])
    mov_anims, sample_map = author_javi_bg_movement(uuids_bbs)
    by_bbs = {a["name"]: a for a in mov_anims}

    # Mapa de exportación: (nombre_bbs, nombre_r6_y_json, custom_gait)
    specs = [
        ("Idle",          ["idle", "idle_combate", "idle_despierto"], False),
        ("Idle unarmed",  ["idle_sin_arma"],                          False),
        ("Walk front",    ["caminar", "caminar_despierto"],           True),
        ("Walk unarmed",  ["caminar_sin_arma"],                       True),
        ("Run front",     ["correr", "correr_despierto"],             True),
        ("Run unarmed",   ["correr_sin_arma"],                        True),
        ("Walk Back",     ["caminar_atras"],                          True),
        ("Run Back",      ["correr_atras"],                           True),
        ("Walk left",     ["caminar_izq"],                            True),
        ("Run left",      ["correr_izq"],                             True),
        ("Walk Right",    ["caminar_der"],                            True),
        ("Run Right",     ["correr_der"],                             True),
        ("Stow Spear",    ["guardar_lanza"],                          False),
    ]
    contacts_map = {
        "Stow Spear": [0.36],
    }

    # 1. Guardar en Javicubito_BBS.bbmodel (reemplazando movimiento previo sin duplicados)
    replace_bbs = {s[0] for s in specs} | {
        "Walk Front", "Walk Back", "Walk Left", "Walk Right",
    }
    m1_bg.upsert_animations(bbs_model, mov_anims, replace_bbs)
    BBS_BBMODEL.write_text(json.dumps(bbs_model, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Actualizado {BBS_BBMODEL.name} ({len(bbs_model['animations'])} animaciones)")

    # 2. Compilar JSONs de runtime en personajes/javi/Animation/*.json
    MOV_ANIM_DIR.mkdir(parents=True, exist_ok=True)
    replace_r6 = set()
    r6_anim_src = []
    for bbs_name, out_names, cg in specs:
        anim_bbs = by_bbs[bbs_name]
        clip_json = m1_bg.compile_clip(anim_bbs, contacts_map.get(bbs_name, []), custom_gait=cg)
        for out_name in out_names:
            if out_name.startswith(("idle", "caminar", "correr")):   # ahora los hace tools/autor_javi_base.py: no pisarlos
                continue
            replace_r6.add(out_name)
            r6_anim_src.append((out_name, anim_bbs))
            out_f = MOV_ANIM_DIR / f"{out_name}.json"
            out_f.write_text(json.dumps(clip_json, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
            print(f"  -> {out_f.name}: len={clip_json['length']}s, loop={clip_json['loop']}, customGait={clip_json.get('customGait', False)}, chans={len(clip_json['channels'])}")

    # 3. Guardar animaciones en los modelos base R6 (Javicubito-R6.bbmodel y Javicubito.bbmodel)
    for r6_path in (R6_BBMODEL, BASE_BBMODEL):
        if not r6_path.exists():
            continue
        r6_data = json.loads(r6_path.read_text(encoding="utf-8"))
        r6_uuids = m1_bg.collect_r6_uuids(r6_data.get("outliner", []))
        r6_anims = [m1_bg.frame_to_r6_bb_anim(clip_name, anim_bbs, r6_uuids) for clip_name, anim_bbs in r6_anim_src]
        m1_bg.upsert_animations(r6_data, r6_anims, replace_r6)
        r6_path.write_text(json.dumps(r6_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Actualizado {r6_path.name} ({len(r6_data['animations'])} animaciones)")

    # 4. Hoja de contacto matemática 3D con lanza en mano (2 hojas para lectura cómoda)
    SCRATCH_DIR.mkdir(parents=True, exist_ok=True)
    sheet_path = SCRATCH_DIR / "javi_mov_bg_sheet.png"
    old_m1.render_javi_m1_sheet(mov_anims[:8], sample_map, sheet_path)
    sheet_path2 = SCRATCH_DIR / "javi_mov_bg_sheet2.png"
    old_m1.render_javi_m1_sheet(mov_anims[8:], sample_map, sheet_path2)
    print(f"Hojas de contacto guardadas:\n  {sheet_path}\n  {sheet_path2}")


if __name__ == "__main__":
    main()
