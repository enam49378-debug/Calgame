# -*- coding: utf-8 -*-
"""
Autor de animaciones estilo Anime / Roblox Battlegrounds para Habilidad 2 de Javicubito:
  1) "Ráfaga de Estocadas" (`habilidad_2_lanza_leal`, 1.60s, contacts=[0.20, 0.50, 0.80, 1.22])
     - Versión pulida más expresiva (inclinaciones de cabeza, contrapeso del brazo libre y arcos anime)
       con anclaje total de cadera-piernas (`low_body.position.y` en -0.42..-1.10).
  2) Variante en cadena S1->S2: "Arrastre Relámpago" (`habilidad_2_arrastre`, 1.24s, contacts=[0.06, 0.24, 0.44, 0.64, 0.88])
     - Empalma sin cortes desde la estocada final (1.22s) de `habilidad_2_lanza_leal`:
       * 0.00-0.16s: clava y presiona a la víctima contra el piso con la lanza.
       * 0.16-0.72s: carrera baja de arrastre con pasos firmes llevando a la víctima por el suelo.
       * 0.72-0.88s: impulso ascendente explosivo lanzando a la víctima al aire (ragdoll).
       * 0.88-1.24s: pose heroica expresiva y retorno fluido a Idle.

Actualiza simultáneamente:
  1) personajes/javi/Skills/Animation/Lanza Leal/habilidad_2_lanza_leal.json
  2) personajes/javi/Skills/Animation/Lanza Leal/habilidad_2_arrastre.json
  3) blockbench/Javicubito/Javicubito_BBS.bbmodel
  4) blockbench/Javicubito/Javicubito-R6.bbmodel y Javicubito.bbmodel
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
HAB2_ANIM_DIR = REPO / "personajes" / "javi" / "Skills" / "Animation" / "Lanza Leal"
BBS_BBMODEL = m1_bg.BBS_BBMODEL
R6_BBMODEL = m1_bg.R6_BBMODEL
BASE_BBMODEL = m1_bg.BASE_BBMODEL
SCRATCH_DIR = m1_bg.SCRATCH_DIR
make_leg_pts = m1_bg.make_leg_pts


def author_javi_bg_hab2(bone_uuids):
    make_anim = javi_mod.make_bb_anim
    anims = []
    sample_map = {}

    # Pose base Idle (idéntica a autor_javi_mov_bg.py)
    i0 = {
        "low_body": {"rotation": (3.0, -20.0, 2.5), "position": (0.25, 0.52, 0.10)},
        "body": {"rotation": (-2.5, 5.0, 1.5)},
        "head": {"rotation": (-2.0, 15.0, -1.5)},
        "right_arm": {"rotation": (-44.0, -18.0, 14.0), "position": (-0.18, 0.45, -0.60)},
        "left_arm": {"rotation": (22.0, 16.0, -24.0), "position": (0.0, 0.40, 0.30)},
    }
    g_item = (8.0, -10.0, 0.0)

    # Pose compartida de estocada perforante (1.22s de Flurry = 0.00s de Drag Variant)
    f4_lb_rot = (18.0, -38.0, 5.5)
    f4_lb_pos = (0.28, -1.10, -2.15)
    f4_b_rot = (6.5, -18.0, 3.5)
    f4_h_rot = (-15.0, 50.0, -6.5)
    f4_ra_rot = (-100.0, 44.0, 4.0)
    f4_ra_pos = (0.42, 0.46, -2.05)
    f4_ri_rot = (78.0, 4.0, -4.0)
    f4_la_rot = (56.0, 22.0, -46.0)
    f4_la_pos = (0.26, 0.34, 0.88)
    f4_rl = (-33.0, 10.0, 9.5, -0.48, -2.60, 0.0)
    f4_ll = (34.0, -15.0, -9.5, 0.46, 2.30, 0.0)

    # =========================================================================
    # 1. SKILL 2 BASE (`habilidad_2_lanza_leal`, 1.60s) — Pulido más expresivo
    # =========================================================================
    L = 1.60
    tracks = {
        "low_anchor": {
            "position": [
                (0.00, 0.0, 0.00, 0.0),
                (0.11, 0.0, 0.00, 0.0),
                (0.20, 0.0, 0.45, 0.0),
                (0.38, 0.0, 0.00, 0.0),
                (0.50, 0.0, 0.35, 0.0),
                (0.69, 0.0, 0.00, 0.0),
                (0.80, 0.0, 0.85, 0.0),
                (1.05, 0.0, 0.00, 0.0),
                (1.22, 0.0, 0.55, 0.0),
                (1.42, 0.0, 0.00, 0.0),
                (L,    0.0, 0.00, 0.0),
            ],
        },
        "low_body": {
            "rotation": [
                (0.00, *i0["low_body"]["rotation"]),
                (0.11, 11.0,  32.0, -5.0),   # Carga 1 más expresiva
                (0.20, 16.0, -36.0,  5.5),   # Golpe 1: estocada de apertura
                (0.29, 15.0, -38.0,  5.5),   # Hold anime
                (0.38, 12.0, -40.0,  5.5),   # Carga 2 desde la izquierda
                (0.50, 12.0,  36.0, -6.0),   # Golpe 2: tajo cruzado ancho I->D
                (0.59, 10.0,  40.0, -6.0),   # Follow-through expresivo
                (0.69, 13.0,  32.0, -4.5),   # Toma impulso desde la derecha
                (0.80,  5.0, -32.0,  5.5),   # Golpe 3: corte ascendente D->I
                (0.89,  7.0, -26.0,  4.0),   # Arco superior fluido
                (1.00, 13.0,  36.0, -5.5),   # Carga anime profunda
                (1.10, 15.0,  40.0, -6.0),   # Tensión viva antes de disparar
                (1.22, *f4_lb_rot),          # Golpe 4: estocada perforante final
                (1.36, 17.0, -36.0,  5.0),   # Hold heroico
                (1.48,  8.0, -16.0,  2.0),   # Recuperación fluida
                (L,    *i0["low_body"]["rotation"]),
            ],
            "position": [
                (0.00, *i0["low_body"]["position"]),
                (0.11, -0.26, -0.78,  0.38),
                (0.20,  0.24, -0.95, -1.95),
                (0.29,  0.26, -0.95, -2.00),
                (0.38,  0.34, -0.95, -1.10),
                (0.50, -0.30, -0.95, -1.55),
                (0.59, -0.34, -0.88, -1.42),
                (0.69, -0.26, -0.95, -0.75),
                (0.80,  0.22, -0.42, -1.60),
                (0.89,  0.18, -0.52, -1.35),
                (1.00, -0.32, -1.00,  0.48),
                (1.10, -0.36, -1.08,  0.58),
                (1.22, *f4_lb_pos),
                (1.36,  0.28, -1.05, -2.18),
                (1.48,  0.16, -0.35, -0.60),
                (L,    *i0["low_body"]["position"]),
            ],
        },
        "body": {
            "rotation": [
                (0.00, *i0["body"]["rotation"]),
                (0.11,  3.5,  16.0, -2.5),
                (0.20,  5.0, -18.0,  3.5),
                (0.29,  5.0, -18.0,  3.5),
                (0.38,  4.0, -16.0,  3.0),
                (0.50,  4.0,  18.0, -3.5),
                (0.59,  3.5,  20.0, -3.5),
                (0.69,  4.0,  16.0, -2.5),
                (0.80, -4.5, -16.0,  3.5),
                (0.89, -2.0, -12.0,  2.5),
                (1.00,  5.0,  18.0, -3.5),
                (1.10,  6.0,  20.0, -4.0),
                (1.22, *f4_b_rot),
                (1.36,  5.5, -16.0,  3.0),
                (1.48,  2.0,  -4.0,  1.0),
                (L,    *i0["body"]["rotation"]),
            ],
        },
        "head": {
            "rotation": [
                (0.00, *i0["head"]["rotation"]),
                (0.11,  -5.0, -38.0,  4.5),  # Inclinación expresiva mirando fijo al rival
                (0.20, -12.0,  46.0, -6.0),
                (0.29, -11.0,  48.0, -5.5),
                (0.38,  -9.0,  46.0, -5.0),
                (0.50,  -8.0, -44.0,  5.5),
                (0.59,  -7.0, -48.0,  5.5),
                (0.69,  -9.0, -38.0,  4.5),
                (0.80,  -6.0,  40.0, -6.0),  # Sigue el corte ascendente con actitud
                (0.89,  -5.0,  34.0, -4.5),
                (1.00,  -9.0, -46.0,  5.5),
                (1.10, -12.0, -50.0,  6.5),
                (1.22, *f4_h_rot),
                (1.36, -13.0,  46.0, -5.5),
                (1.48,  -4.0,  18.0, -2.0),
                (L,    *i0["head"]["rotation"]),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00, *i0["right_arm"]["rotation"]),
                (0.11,  28.0,  14.0,  26.0),
                (0.20, -98.0,  42.0,   6.0),
                (0.29, -98.0,  44.0,   4.0),
                (0.38, -82.0,  54.0, -16.0),
                (0.50, -86.0, -46.0,  38.0),
                (0.59, -76.0, -54.0,  44.0),
                (0.69, -46.0, -38.0,  36.0),
                (0.80,-120.0,  36.0,  -8.0),
                (0.89,-108.0,  28.0,  -2.0),
                (1.00,  26.0,  14.0,  28.0),
                (1.10,  32.0,  16.0,  30.0),
                (1.22, *f4_ra_rot),
                (1.36, -98.0,  44.0,   4.0),
                (1.48, -64.0,  10.0,  14.0),
                (L,    *i0["right_arm"]["rotation"]),
            ],
            "position": [
                (0.00, *i0["right_arm"]["position"]),
                (0.11, -0.36,  0.32,  1.10),
                (0.20,  0.40,  0.45, -1.88),
                (0.29,  0.42,  0.42, -1.92),
                (0.38,  0.54,  0.48, -1.35),
                (0.50, -0.44,  0.44, -1.25),
                (0.59, -0.50,  0.42, -0.95),
                (0.69, -0.44,  0.32, -0.25),
                (0.80,  0.36,  0.64, -1.58),
                (0.89,  0.26,  0.54, -1.25),
                (1.00, -0.38,  0.30,  1.25),
                (1.10, -0.42,  0.28,  1.40),
                (1.22, *f4_ra_pos),
                (1.36,  0.42,  0.44, -2.05),
                (1.48,  0.08,  0.40, -0.75),
                (L,    *i0["right_arm"]["position"]),
            ],
        },
        "right_arm_item": {
            "rotation": [
                (0.00, *g_item),
                (0.11, -36.0, -16.0,   0.0),
                (0.20,  76.0,   4.0,  -4.0),
                (0.29,  76.0,   4.0,  -4.0),
                (0.38,  46.0,  24.0, -30.0),
                (0.50,  56.0, -26.0,  36.0),
                (0.59,  48.0, -30.0,  38.0),
                (0.69,  16.0, -16.0,  14.0),
                (0.80,  62.0,  14.0, -20.0),
                (0.89,  48.0,  10.0, -12.0),
                (1.00, -38.0, -18.0,   0.0),
                (1.10, -42.0, -18.0,   0.0),
                (1.22, *f4_ri_rot),
                (1.36,  78.0,   4.0,  -4.0),
                (1.48,  32.0,   2.0,   0.0),
                (L,    *g_item),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00, *i0["left_arm"]["rotation"]),
                (0.11, -58.0, -20.0, -18.0),
                (0.20,  48.0,  20.0, -42.0),
                (0.29,  52.0,  22.0, -44.0),
                (0.38,  34.0,  18.0, -32.0),
                (0.50, -54.0, -18.0, -32.0),
                (0.59, -60.0, -20.0, -36.0),
                (0.69, -46.0, -16.0, -24.0),
                (0.80,  58.0,  22.0, -46.0),
                (0.89,  40.0,  18.0, -34.0),
                (1.00, -68.0, -18.0, -14.0),
                (1.10, -74.0, -20.0, -14.0),
                (1.22, *f4_la_rot),
                (1.36,  52.0,  20.0, -42.0),
                (1.48,  18.0,  14.0, -18.0),
                (L,    *i0["left_arm"]["rotation"]),
            ],
            "position": [
                (0.00, *i0["left_arm"]["position"]),
                (0.11, -0.05,  0.38, -0.40),
                (0.20,  0.24,  0.35,  0.76),
                (0.38,  0.18,  0.36,  0.50),
                (0.50, -0.10,  0.38, -0.46),
                (0.69, -0.08,  0.36, -0.35),
                (0.80,  0.26,  0.34,  0.80),
                (1.00, -0.08,  0.38, -0.58),
                (1.10, -0.08,  0.38, -0.66),
                (1.22, *f4_la_pos),
                (1.36,  0.26,  0.34,  0.80),
                (1.48,  0.06,  0.36,  0.20),
                (L,    *i0["left_arm"]["position"]),
            ],
        },
        "right_leg": make_leg_pts([
            (0.00, -12.5, 14.0,  6.5, -0.55, -1.40, 0.0),
            (0.11,  -6.0, 14.0,  7.5, -0.55, -0.65, 0.0),
            (0.20, -28.0, 10.0,  9.0, -0.50, -2.35, 0.0),
            (0.29, -29.0, 10.0,  9.0, -0.50, -2.40, 0.0),
            (0.38, -22.0, 12.0,  8.5, -0.50, -1.75, 0.0),
            (0.50,  22.0, 14.0,  8.0, -0.52,  1.25, 0.0),
            (0.59,  24.0, 14.0,  8.0, -0.52,  1.35, 0.0),
            (0.69,  16.0, 14.0,  7.5, -0.52,  0.90, 0.0),
            (0.80, -22.0, 12.0,  8.0, -0.50, -1.95, 0.0),
            (0.89, -18.0, 12.0,  7.5, -0.50, -1.65, 0.0),
            (1.00,  14.0, 14.0,  8.0, -0.52,  1.05, 0.0),
            (1.10,  18.0, 14.0,  8.5, -0.52,  1.30, 0.0),
            (1.22, *f4_rl),
            (1.36, -32.0, 10.0,  9.5, -0.48, -2.55, 0.0),
            (1.48, -16.0, 13.0,  7.0, -0.53, -1.60, 0.0),
            (L,    -12.5, 14.0,  6.5, -0.55, -1.40, 0.0),
        ]),
        "left_leg": make_leg_pts([
            (0.00,  11.5,-18.0, -9.0,  0.48,  1.30, 0.0),
            (0.11,  18.0,-18.0, -9.5,  0.48,  1.60, 0.0),
            (0.20,  30.0,-15.0, -9.0,  0.46,  2.05, 0.0),
            (0.29,  31.0,-15.0, -9.0,  0.46,  2.10, 0.0),
            (0.38,  20.0,-16.0, -9.0,  0.48,  1.40, 0.0),
            (0.50, -24.0,-14.0, -8.5,  0.48, -1.95, 0.0),
            (0.59, -26.0,-14.0, -8.5,  0.48, -2.05, 0.0),
            (0.69, -18.0,-16.0, -8.5,  0.48, -1.45, 0.0),
            (0.80,  22.0,-16.0, -9.0,  0.46,  1.60, 0.0),
            (0.89,  18.0,-16.0, -9.0,  0.46,  1.40, 0.0),
            (1.00, -18.0,-16.0, -9.0,  0.48, -1.25, 0.0),
            (1.10, -20.0,-16.0, -9.0,  0.48, -1.35, 0.0),
            (1.22, *f4_ll),
            (1.36,  33.0,-15.0, -9.5,  0.46,  2.25, 0.0),
            (1.48,  16.0,-17.5, -8.8,  0.48,  1.50, 0.0),
            (L,     11.5,-18.0, -9.0,  0.48,  1.30, 0.0),
        ]),
    }
    anims.append(make_anim("Skill 2 Flurry", L, False, bone_uuids, tracks))
    sample_map["Skill 2 Flurry"] = [0.20, 0.50, 0.80, 1.05, 1.22]

    # =========================================================================
    # 2. VARIANTE S1->S2: AGARRE, CAMINATA PESADA -> CARRERA FURIOSA CON SALTITOS -> LANZAMIENTO CORRIENDO -> FRENADO CANSADO (`habilidad_2_arrastre`, 3.75s)
    #    - Cabeza siempre estable mirando al frente (cancela suavemente el giro del torso, sin sacudidas).
    #    - 2.38-2.94s: carga y LANZA MIENTRAS SIGUE CORRIENDO (sin frenar en seco!).
    #    - 2.94-3.34s: sigue con inercia 2 zancadas y clava frenado con polvo.
    #    - 3.34-3.75s: respiro cansado / asentamiento anime viendo volar a la víctima -> Idle.
    # =========================================================================
    LD = 3.75

    la_pos_drag = [(0.00, 0.0, 0.0, 0.0), (0.18, 0.0, 0.0, 0.0), (0.42, 0.0, 0.0, 0.0)]
    lb_rot_drag = [(0.00, *f4_lb_rot), (0.18, 15.0, 28.0, -4.5), (0.42, 17.0, -16.0, 3.5)]
    lb_pos_drag = [(0.00, *f4_lb_pos), (0.18, -0.22, -0.95, -1.65), (0.42, 0.14, -1.00, -1.25)]
    b_rot_drag  = [(0.00, *f4_b_rot), (0.18, 5.0, 16.0, -3.0), (0.42, 6.0, -8.0, 2.0)]
    h_rot_drag  = [(0.00, *f4_h_rot), (0.18, -10.0, -36.0, 3.5), (0.42, -12.0, 20.0, -2.0)]
    ra_rot_drag = [(0.00, *f4_ra_rot), (0.18, -36.0, -22.0, 28.0), (0.42, 14.0, -18.0, 26.0)]
    ra_pos_drag = [(0.00, *f4_ra_pos), (0.18, -0.34, 0.34, 0.25), (0.42, -0.38, 0.32, 0.55)]
    ri_rot_drag = [(0.00, *f4_ri_rot), (0.18, -4.0, -12.0, 6.0), (0.42, -46.0, -14.0, 10.0)]
    lf_rot_drag = [(0.00, *f4_la_rot), (0.18, -96.0, -12.0, -8.0), (0.42, 20.0, 10.0, -12.0)]
    lf_pos_drag = [(0.00, *f4_la_pos), (0.18, -0.20, 0.46, -1.65), (0.42, 0.22, -0.48, 0.55)]
    rl_drag     = [(0.00, *f4_rl), (0.18, 18.0, 14.0, 8.0, -0.52, 1.20, 0.0), (0.42, -22.0, 12.0, 8.5, -0.50, -1.75, 0.0)]
    ll_drag     = [(0.00, *f4_ll), (0.18, -26.0, -14.0, -8.5, 0.48, -2.05, 0.0), (0.42, 22.0, -15.0, -9.0, 0.46, 1.65, 0.0)]

    # Helper: cabeza estable mirando recto al frente (cancela suavemente el giro del torso)
    def steady_head(lb_x, lb_y, b_x, b_y, pitch_off=-2.0, roll=0.0):
        return (round(-(lb_x + b_x) * 0.65 + pitch_off, 2), round(-(lb_y + b_y) * 0.88, 2), round(roll, 2))

    # 3 pasos de caminata pesada amenazante (0.48 -> 1.36s)
    walk_steps = [
        (0.48, 0.78,  1, 0.20),
        (0.78, 1.08, -1, 0.55),
        (1.08, 1.36,  1, 0.90),
    ]
    for t0, t1, side, intens in walk_steps:
        tm1 = round(t0 + (t1 - t0) * 0.35, 3)
        tm2 = round(t0 + (t1 - t0) * 0.72, 3)
        lbx1, lby1 = 18.0 + 3.0 * intens, -18.0 - 4.0 * side
        bx1, by1   = 7.0 + 2.0 * intens, -9.0 - 3.0 * side
        la_pos_drag.append((tm1, 0.0, 0.0, 0.0))
        lb_rot_drag.append((tm1, lbx1, lby1, 3.5 * side))
        lb_pos_drag.append((tm1, 0.18, -1.06 - 0.08 * intens, -1.35 - 0.18 * intens))
        b_rot_drag.append((tm1, bx1, by1, 2.5 * side))
        h_rot_drag.append((tm1, *steady_head(lbx1, lby1, bx1, by1, -3.0, -1.5 * side)))
        ra_rot_drag.append((tm1, 18.0 + 10.0 * side * intens, -16.0, 26.0 + 4.0 * intens))
        ra_pos_drag.append((tm1, -0.40, 0.30, 0.55 + 0.18 * side))
        ri_rot_drag.append((tm1, -48.0 - 6.0 * side, -14.0, 12.0))
        lf_rot_drag.append((tm1, 20.0 + 4.0 * intens, 10.0, -14.0))
        lf_pos_drag.append((tm1, 0.24, -0.58, 0.65 + 0.10 * intens))
        rl_drag.append((tm1,  24.0 * side, 13.0, 8.2, -0.51,  1.55 * side, 0.0))
        ll_drag.append((tm1, -24.0 * side, -15.0, -8.8, 0.47, -1.75 * side, 0.0))

        lbx2, lby2 = 16.0 + 3.0 * intens, -16.0
        bx2, by2   = 6.0 + 2.0 * intens, -7.0
        la_pos_drag.append((tm2, 0.0, 0.35 + 0.45 * intens, 0.0))
        lb_rot_drag.append((tm2, lbx2, lby2, 1.8 * side))
        lb_pos_drag.append((tm2, 0.16, -0.72, -1.25 - 0.15 * intens))
        b_rot_drag.append((tm2, bx2, by2, 1.2 * side))
        h_rot_drag.append((tm2, *steady_head(lbx2, lby2, bx2, by2, -2.0, -0.8 * side)))
        ra_rot_drag.append((tm2, 10.0 - 6.0 * side, -16.0, 24.0))
        ra_pos_drag.append((tm2, -0.36, 0.34, 0.38))
        ri_rot_drag.append((tm2, -42.0, -14.0, 10.0))
        lf_rot_drag.append((tm2, 18.0 + 4.0 * intens, 10.0, -12.0))
        lf_pos_drag.append((tm2, 0.22, -0.52, 0.58 + 0.08 * intens))
        rl_drag.append((tm2,  -6.0 * side, 13.0, 8.0, -0.51, -0.35 * side, 0.0))
        ll_drag.append((tm2,   6.0 * side, -15.0, -8.5, 0.48,  0.35 * side, 0.0))

    # 5 zancadas de CARRERA ANIME FURIOSA CON SALTITOS REALES (1.36 -> 2.38s) + cabeza 100% estable al frente!
    sprint_steps = [
        (1.36, 1.56, -1, 0.70),
        (1.56, 1.76,  1, 0.88),
        (1.76, 1.96, -1, 1.00),
        (1.96, 2.16,  1, 1.00),
        (2.16, 2.38, -1, 0.96),
    ]
    for t0, t1, side, fury in sprint_steps:
        tc = round(t0 + (t1 - t0) * 0.22, 3)
        tp = round(t0 + (t1 - t0) * 0.58, 3)   # Saltito en el aire
        td = round(t0 + (t1 - t0) * 0.88, 3)
        # 1) Contacto / Squash furioso (lanza en guardia diagonal trasera)
        lbx_c, lby_c = 26.0, -22.0 - 7.0 * side
        bx_c, by_c   = 11.0, -14.0 - 5.0 * side
        la_pos_drag.append((tc, 0.0, 0.0, 0.0))
        lb_rot_drag.append((tc, lbx_c, lby_c, 5.5 * side))
        lb_pos_drag.append((tc, 0.22, -1.20, -1.80))
        b_rot_drag.append((tc, bx_c, by_c, 4.5 * side))
        h_rot_drag.append((tc, *steady_head(lbx_c, lby_c, bx_c, by_c, -3.5, -1.8 * side)))
        ra_rot_drag.append((tc, 32.0 + 10.0 * side, -16.0, 32.0 + 5.0 * fury))
        ra_pos_drag.append((tc, -0.44, 0.28, 0.72 + 0.14 * side))
        ri_rot_drag.append((tc, -52.0 - 5.0 * side, -14.0, 12.0))
        lf_rot_drag.append((tc, 22.0 + 4.0 * side, 12.0, -14.0))
        lf_pos_drag.append((tc, 0.26, -0.62, 0.72))
        rl_drag.append((tc,  38.0 * side, 12.0, 8.8, -0.50,  2.35 * side, 0.0))
        ll_drag.append((tc, -38.0 * side, -14.5, -9.0, 0.46, -2.55 * side, 0.0))
        # 2) ¡SALTITO EN EL AIRE! (cabeza firme mirando al horizonte, lanza tensa atrás)
        lbx_p, lby_p = 22.0, -18.0 + 5.0 * side
        bx_p, by_p   = 8.5, -10.0 + 4.0 * side
        la_pos_drag.append((tp, 0.0, 2.0 + 0.6 * fury, 0.0))
        lb_rot_drag.append((tp, lbx_p, lby_p, -4.0 * side))
        lb_pos_drag.append((tp, 0.18, -0.65, -1.64))
        b_rot_drag.append((tp, bx_p, by_p, -3.0 * side))
        h_rot_drag.append((tp, *steady_head(lbx_p, lby_p, bx_p, by_p, -1.5, 1.2 * side)))
        ra_rot_drag.append((tp, 16.0 - 6.0 * side, -18.0, 30.0))
        ra_pos_drag.append((tp, -0.40, 0.34, 0.42))
        ri_rot_drag.append((tp, -40.0, -14.0, 10.0))
        lf_rot_drag.append((tp, 18.0, 10.0, -14.0))
        lf_pos_drag.append((tp, 0.24, -0.58, 0.65))
        rl_drag.append((tp, -46.0 * side, 11.0, 9.2, -0.49, -2.65 * side, 0.0))
        ll_drag.append((tp,  44.0 * side, -15.0, -9.2, 0.46,  2.45 * side, 0.0))
        # 3) Descenso entrando al próximo paso
        lbx_d, lby_d = 24.5, -20.0
        bx_d, by_d   = 10.0, -12.0
        la_pos_drag.append((td, 0.0, 0.35, 0.0))
        lb_rot_drag.append((td, lbx_d, lby_d, 1.5 * side))
        lb_pos_drag.append((td, 0.20, -0.96, -1.72))
        b_rot_drag.append((td, bx_d, by_d, 1.5 * side))
        h_rot_drag.append((td, *steady_head(lbx_d, lby_d, bx_d, by_d, -2.5, -0.8 * side)))
        ra_rot_drag.append((td, 24.0, -16.0, 30.0))
        ra_pos_drag.append((td, -0.42, 0.32, 0.56))
        ri_rot_drag.append((td, -46.0, -14.0, 10.0))
        lf_rot_drag.append((td, 20.0, 11.0, -14.0))
        lf_pos_drag.append((td, 0.25, -0.60, 0.68))
        rl_drag.append((td, -24.0 * side, 12.0, 8.6, -0.50, -1.65 * side, 0.0))
        ll_drag.append((td,  24.0 * side, -15.0, -8.8, 0.47,  1.65 * side, 0.0))

    # --- CARGA EN CARRERA (2.38-2.80s) -> LANZAMIENTO CORRIENDO (2.94s) -> 2 PASOS DE INERCIA + FRENADO CANSADO CON RESPIRO (2.94-3.75s) ---
    la_pos_drag.extend([
        (2.48, 0.0, 0.95, 0.0),   # Sigue corriendo mientras abre brazo izquierdo para cargar
        (2.64, 0.0, 0.00, 0.0),   # Pisada fuerte en carrera
        (2.80, 0.0, 1.15, 0.0),   # Último impulso corriendo antes de soltar
        (2.94, 0.0, 1.45, 0.0),   # ¡LANZA EN PLENA CARRERA CON SALTO DE INERCIA!
        (3.04, 0.0, 0.95, 0.0),   # Follow-through aéreo corto
        (3.12, 0.0, 0.00, 0.0),   # Aterriza siguiendo la inercia (paso 1)
        (3.26, 0.0, 0.45, 0.0),   # Paso 2 frenando
        (3.40, 0.0, 0.00, 0.0),   # Clava frenado cansado
        (3.54, 0.0, 0.00, 0.0),   # Respira hondo cansado
        (3.66, 0.0, 0.00, 0.0),   # Exhala
        (LD,   0.0, 0.00, 0.0),
    ])
    lb_rot_drag.extend([
        (2.54, 21.0, -34.0,  5.5),
        (2.74, 20.0, -44.0,  6.5),
        (2.84, 19.0, -48.0,  7.0),
        (2.94, 14.0,  42.0, -6.5),
        (3.04, 12.0,  46.0, -6.0),  # Follow-through expresivo tras soltar
        (3.12, 18.0,  26.0, -4.0),
        (3.26, 16.0,   8.0, -2.0),
        (3.42, 15.0, -10.0,  2.0),  # Se inclina tomando aire
        (3.54, 13.0, -13.0,  2.0),  # Inhala
        (3.66,  8.0, -17.0,  2.0),  # Exhala volviendo a guardia
        (LD,   *i0["low_body"]["rotation"]),
    ])
    lb_pos_drag.extend([
        (2.54, 0.24, -1.04, -1.55),
        (2.74, 0.28, -1.10, -1.30),
        (2.84, 0.30, -1.02, -1.25),
        (2.94,-0.24, -0.58, -1.95),
        (3.04,-0.22, -0.68, -1.85),
        (3.12,-0.16, -0.94, -1.65),
        (3.26, 0.04, -1.08, -1.20),
        (3.42, 0.16, -0.98, -0.65),  # Jadeo bajo
        (3.54, 0.18, -0.78, -0.50),  # Sube pecho al inhalar
        (3.66, 0.21, -0.45, -0.25),  # Relaja
        (LD,   *i0["low_body"]["position"]),
    ])
    b_rot_drag.extend([
        (2.54,  8.0, -18.0,  4.0),
        (2.74,  8.5, -22.0,  5.0),
        (2.84,  8.5, -24.0,  5.5),
        (2.94, -2.5,  22.0, -5.0),
        (3.04, -1.5,  24.0, -4.5),
        (3.12,  6.0,  14.0, -2.5),
        (3.26,  8.0,   4.0, -1.0),
        (3.42, 11.5,  -2.0,  1.0),   # Pecho cansado cayendo hacia adelante
        (3.54,  8.5,   0.0,  1.0),   # Se abre al inhalar
        (3.66,  3.0,   3.0,  1.0),
        (LD,   *i0["body"]["rotation"]),
    ])
    h_rot_drag.extend([
        (2.54, -14.0,  44.0, -4.0),
        (2.74, -14.0,  54.0, -5.0),
        (2.84, -14.0,  58.0, -5.5),
        (2.94, -12.0, -48.0,  5.0),
        (3.04, -13.0, -42.0,  4.5),
        (3.12, -14.0, -28.0,  3.0),
        (3.26, -12.0, -10.0,  1.5),
        (3.42,   8.0,   8.0, -2.0),   # Baja la cabeza recuperando el aliento
        (3.54,   4.0,  10.0, -2.0),   # Levanta la vista al inhalar
        (3.66,   0.0,  13.0, -1.5),
        (LD,   *i0["head"]["rotation"]),
    ])
    ra_rot_drag.extend([
        (2.54, -24.0, -24.0,  34.0),
        (2.74, -44.0, -26.0,  42.0),
        (2.84, -50.0, -28.0,  44.0),
        (2.94,  48.0, -18.0,  38.0),
        (3.04,  52.0, -18.0,  36.0),
        (3.12,  26.0, -16.0,  26.0),
        (3.26,  -8.0, -16.0,  20.0),
        (3.42, -22.0, -16.0,  16.0),
        (3.54, -30.0, -17.0,  15.0),
        (3.66, -38.0, -18.0,  14.0),
        (LD,   *i0["right_arm"]["rotation"]),
    ])
    ra_pos_drag.extend([
        (2.54, -0.38,  0.36, -0.15),
        (2.74, -0.42,  0.38, -0.45),
        (2.84, -0.44,  0.38, -0.55),
        (2.94, -0.34,  0.30,  0.88),
        (3.04, -0.34,  0.32,  0.80),
        (3.12, -0.32,  0.34,  0.45),
        (3.26, -0.26,  0.38, -0.15),
        (3.42, -0.22,  0.32, -0.35),
        (3.54, -0.20,  0.38, -0.45),
        (3.66, -0.19,  0.42, -0.54),
        (LD,   *i0["right_arm"]["position"]),
    ])
    ri_rot_drag.extend([
        (2.54, -16.0, -12.0,   8.0),
        (2.74,  -8.0, -14.0,   6.0),
        (2.84,  -6.0, -14.0,   6.0),
        (2.94, -58.0, -14.0,  12.0),
        (3.04, -54.0, -14.0,  10.0),
        (3.12, -42.0, -12.0,   8.0),
        (3.26, -12.0, -10.0,   4.0),
        (3.42,  -4.0, -10.0,   2.0),
        (3.54,   2.0, -10.0,   0.0),
        (3.66,   6.0, -10.0,   0.0),
        (LD,   *g_item),
    ])
    lf_rot_drag.extend([
        (2.54,  36.0,  24.0, -44.0),
        (2.74,  18.0,  30.0, -60.0),
        (2.84,   8.0,  34.0, -70.0),
        (2.94,-134.0, -38.0,  18.0),
        (3.04,-142.0, -40.0,  20.0),  # Apex follow-through tras arrojar
        (3.12, -86.0, -20.0,   4.0),
        (3.26, -18.0,   6.0, -24.0),
        (3.42,  10.0,  12.0, -18.0),
        (3.54,  15.0,  14.0, -20.0),
        (3.66,  19.0,  15.0, -22.0),
        (LD,   *i0["left_arm"]["rotation"]),
    ])
    lf_pos_drag.extend([
        (2.54,  0.36,  0.34,  0.65),
        (2.74,  0.44,  0.36,  0.35),
        (2.84,  0.48,  0.38,  0.18),
        (2.94, -0.28,  0.60, -1.72),
        (3.04, -0.30,  0.62, -1.75),
        (3.12, -0.14,  0.46, -0.95),
        (3.26,  0.02,  0.36,  0.05),
        (3.42,  0.02,  0.30,  0.18),
        (3.54,  0.01,  0.34,  0.22),
        (3.66,  0.00,  0.38,  0.26),
        (LD,   *i0["left_arm"]["position"]),
    ])
    rl_drag.extend([
        (2.54,  28.0, 14.0,  8.5, -0.50,  1.85, 0.0),  # Sigue corriendo en carga
        (2.74, -32.0, 10.0,  9.0, -0.50, -2.25, 0.0),
        (2.84, -26.0, 12.0,  9.0, -0.50, -1.85, 0.0),
        (2.94,  34.0, 14.0,  8.5, -0.50,  2.15, 0.0),  # Empuje de lanzamiento corriendo
        (3.10, -30.0, 12.0,  8.5, -0.50, -2.15, 0.0),  # Paso de inercia 1
        (3.26,  20.0, 14.0,  8.0, -0.52,  1.35, 0.0),  # Paso de frenado 2
        (3.42, -26.0, 12.0,  8.5, -0.50, -1.95, 0.0),  # Clava pie derecho frenando cansado
        (3.58, -18.0, 13.0,  7.5, -0.53, -1.60, 0.0),
        (LD,   -12.5, 14.0,  6.5, -0.55, -1.40, 0.0),
    ])
    ll_drag.extend([
        (2.54, -28.0,-14.0, -8.5,  0.48, -2.05, 0.0),
        (2.74,  32.0,-15.0, -9.0,  0.46,  2.10, 0.0),
        (2.84,  28.0,-15.0, -9.0,  0.46,  1.95, 0.0),
        (2.94, -36.0,-14.0, -9.0,  0.46, -2.55, 0.0),
        (3.10,  28.0,-15.0, -9.0,  0.46,  1.95, 0.0),
        (3.26, -24.0,-14.0, -8.5,  0.48, -1.85, 0.0),
        (3.42,  24.0,-16.0, -9.0,  0.47,  1.75, 0.0),
        (3.58,  16.0,-17.5, -8.8,  0.48,  1.50, 0.0),
        (LD,    11.5,-18.0, -9.0,  0.48,  1.30, 0.0),
    ])

    drag_tracks = {
        "low_anchor": {"position": la_pos_drag},
        "low_body": {"rotation": lb_rot_drag, "position": lb_pos_drag},
        "body": {"rotation": b_rot_drag},
        "head": {"rotation": h_rot_drag},
        "right_arm": {"rotation": ra_rot_drag, "position": ra_pos_drag},
        "right_arm_item": {"rotation": ri_rot_drag},
        "left_arm": {"rotation": lf_rot_drag, "position": lf_pos_drag},
        "right_leg": make_leg_pts(rl_drag),
        "left_leg": make_leg_pts(ll_drag),
    }
    anims.append(make_anim("Skill 2 Drag Throw", LD, False, bone_uuids, drag_tracks))
    sample_map["Skill 2 Drag Throw"] = [0.72, 1.67, 2.74, 2.94, 3.42]

    # =========================================================================
    # 3. ANIMACIÓN BBS->R6 DE LA VÍCTIMA (`habilidad_2_arrastre_victima`, 3.75s)
    # =========================================================================
    v_la_rot = [(0.00, 4.0, 0.0, 0.0), (0.18, 14.0, -10.0, 3.0), (0.48, 78.0, -4.0, 4.0)]
    v_la_pos = [(0.00, 0.0, 0.0, 0.0), (0.18, 0.0, 0.2, 0.0), (0.48, 0.0, 2.2, 0.0)]
    v_h_rot  = [(0.00, 4.0, 0.0, 0.0), (0.18, 12.0, 12.0, -4.0), (0.48, -46.0, 14.0, -6.0)]
    v_rl_rot = [(0.00, 6.0, 0.0, 4.0), (0.18, 14.0, 0.0, 6.0), (0.48, 12.0, 4.0, 6.0)]
    v_ll_rot = [(0.00, -6.0, 0.0, -4.0), (0.18, -12.0, 0.0, -6.0), (0.48, 22.0, -4.0, -6.0)]

    for t0, t1, side, intens in walk_steps:
        tm1 = round(t0 + (t1 - t0) * 0.40, 3)
        tm2 = round(t0 + (t1 - t0) * 0.80, 3)
        v_la_rot.append((tm1, 79.0, 5.0 * side, -4.5 * side))
        v_la_pos.append((tm1, 0.0, 2.4 + 0.4 * intens, 0.0))
        v_h_rot.append((tm1, -42.0, -10.0 * side, 4.0 * side))
        v_rl_rot.append((tm1, 18.0 + 8.0 * side, -4.0 * side, 8.0))
        v_ll_rot.append((tm1, 18.0 - 8.0 * side, 4.0 * side, -8.0))
        v_la_rot.append((tm2, 77.0, -4.0 * side, 4.0 * side))
        v_la_pos.append((tm2, 0.0, 2.1, 0.0))
        v_h_rot.append((tm2, -48.0, 10.0 * side, -4.0 * side))
        v_rl_rot.append((tm2, 14.0 - 6.0 * side, 4.0 * side, 6.0))
        v_ll_rot.append((tm2, 14.0 + 6.0 * side, -4.0 * side, -6.0))

    for t0, t1, side, fury in sprint_steps:
        tc = round(t0 + (t1 - t0) * 0.25, 3)
        tp = round(t0 + (t1 - t0) * 0.62, 3)
        v_la_rot.append((tc, 81.0, 8.0 * side, -6.5 * side))
        v_la_pos.append((tc, 0.0, 2.1, 0.0))
        v_h_rot.append((tc, -36.0, -14.0 * side, 5.5 * side))
        v_rl_rot.append((tc, 22.0 + 14.0 * side, -6.0 * side, 10.0))
        v_ll_rot.append((tc, 22.0 - 14.0 * side, 6.0 * side, -10.0))
        v_la_rot.append((tp, 74.0, -7.0 * side, 6.0 * side))
        v_la_pos.append((tp, 0.0, 3.3 + 0.5 * fury, 0.0))
        v_h_rot.append((tp, -48.0, 14.0 * side, -5.5 * side))
        v_rl_rot.append((tp, 10.0 - 12.0 * side, 6.0 * side, 8.0))
        v_ll_rot.append((tp, 10.0 + 12.0 * side, -6.0 * side, -8.0))

    v_la_rot.extend([(2.38, 76.0, -6.0, 5.0), (2.64, 38.0, -16.0, 8.0), (2.82, 16.0, -24.0, 10.0), (2.94, -20.0, 18.0, -8.0), (LD, -24.0, 20.0, -8.0)])
    v_la_pos.extend([(2.38, 0.0, 2.4, 0.0), (2.64, 0.0, 3.2, 0.0), (2.82, 0.0, 2.8, 0.0), (2.94, 0.0, 1.0, 0.0), (LD, 0.0, 1.0, 0.0)])
    v_h_rot.extend([(2.38, -32.0, 12.0, -5.0), (2.64, 14.0, 22.0, -7.0), (2.82, 24.0, 26.0, -8.0), (2.94, -28.0, -18.0, 8.0), (LD, -30.0, -18.0, 8.0)])
    v_rl_rot.extend([(2.38, 14.0, 4.0, 8.0), (2.64, -30.0, 6.0, 10.0), (2.82, -46.0, 8.0, 12.0), (2.94, 28.0, -4.0, 10.0), (LD, 30.0, -4.0, 10.0)])
    v_ll_rot.extend([(2.38, 20.0, -4.0, -8.0), (2.64, -22.0, -6.0, -10.0), (2.82, -38.0, -8.0, -12.0), (2.94, 22.0, 4.0, -10.0), (LD, 24.0, 4.0, -10.0)])

    vic_tracks = {
        "low_anchor": {"rotation": v_la_rot, "position": v_la_pos},
        "low_body": {
            "rotation": [
                (0.00,  4.0,   0.0,  0.0),
                (0.18,  8.0,  -8.0,  2.0),
                (0.48, -8.0,  -4.0,  3.0),
                (1.56,-10.0,   6.0, -4.0),
                (2.38, -6.0,  -6.0,  4.0),
                (2.82, 12.0, -10.0,  5.0),
                (2.94,-12.0,  10.0, -5.0),
                (LD,  -12.0,  10.0, -5.0),
            ],
        },
        "body": {
            "rotation": [
                (0.00,  2.0,   0.0,  0.0),
                (0.18,  8.0,  -8.0,  2.0),
                (0.48, -6.0,  -4.0,  2.0),
                (1.20, -4.0,   5.0, -3.0),
                (1.88, -8.0,  -6.0,  4.0),
                (2.38, -4.0,   6.0, -3.0),
                (2.82, 20.0, -14.0,  6.0),
                (2.94,-14.0,  14.0, -6.0),
                (LD,  -14.0,  14.0, -6.0),
            ],
        },
        "head": {"rotation": v_h_rot},
        "right_arm": {
            "rotation": [
                (0.00, -45.0,  0.0,  10.0),
                (0.18,-104.0,  6.0,   8.0),
                (0.48,-212.0,  4.0,   6.0),  # Sube hacia atrás-arriba en el mundo (= adelante-arriba al ir acostada) para tocar la mano de Javi!
                (1.20,-214.0, -4.0,   6.0),
                (1.88,-210.0,  4.0,   6.0),
                (2.38,-208.0,  6.0,   8.0),
                (2.64,-176.0, 10.0,  12.0),
                (2.82,-152.0, 12.0,  14.0),
                (2.94,-154.0,  4.0,  16.0),
                (LD,  -154.0,  4.0,  16.0),
            ],
            "position": [
                (0.00,  0.0,  0.0,  0.0),
                (0.18,  0.0,  0.2, -0.45),
                (0.48,  0.0,  0.55,-0.55),
                (2.38,  0.0,  0.55,-0.55),
                (2.82,  0.0,  0.25,-0.20),
                (LD,    0.0,  0.20,-0.20),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00, -18.0,  0.0, -14.0),
                (0.18, -80.0, 34.0,  34.0),
                (0.48,-168.0, 38.0,  48.0),
                (1.20,-172.0, 36.0,  46.0),
                (1.88,-166.0, 40.0,  50.0),
                (2.38,-164.0, 38.0,  48.0),
                (2.64,-138.0, 44.0,  52.0),
                (2.82,-112.0, 52.0,  56.0),
                (2.94, -74.0, 10.0, -36.0),
                (LD,   -68.0, 10.0, -40.0),
            ],
            "position": [
                (0.00,  0.0,  0.0,  0.0),
                (0.18, -0.35, 0.25,-0.35),
                (0.48, -0.52, 0.35,-0.55),
                (2.38, -0.52, 0.35,-0.55),
                (2.82, -0.56, 0.35,-0.50),
                (2.94,  0.10, 0.20, 0.15),
                (LD,    0.10, 0.20, 0.15),
            ],
        },
        "right_leg": {"rotation": v_rl_rot},
        "left_leg": {"rotation": v_ll_rot},
    }
    anims.append(make_anim("Skill 2 Drag Victim", LD, False, bone_uuids, vic_tracks))
    sample_map["Skill 2 Drag Victim"] = [0.18, 0.84, 1.67, 2.78, 2.94]

    return anims, sample_map


def main():
    bbs_model = json.loads(BBS_BBMODEL.read_text(encoding="utf-8"))
    uuids_bbs = javi_mod.collect_bone_uuids(bbs_model["outliner"])
    hab_anims, sample_map = author_javi_bg_hab2(uuids_bbs)
    by_bbs = {a["name"]: a for a in hab_anims}

    exports = [
        ("Skill 2 Flurry", "habilidad_2_lanza_leal", [0.20, 0.50, 0.80, 1.22]),
        ("Skill 2 Drag Throw", "habilidad_2_arrastre", [0.18, 0.90, 1.56, 2.02, 2.94]),
        ("Skill 2 Drag Victim", "habilidad_2_arrastre_victima", [0.18, 0.90, 1.56, 2.02, 2.94]),
    ]

    # 1. Guardar en Javicubito_BBS.bbmodel y duplicar modelo dedicado para la víctima (Victima_BBS.bbmodel)
    m1_bg.upsert_animations(bbs_model, hab_anims, {n for n, _, _ in exports})
    BBS_BBMODEL.write_text(json.dumps(bbs_model, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Actualizado {BBS_BBMODEL.name} ({len(bbs_model['animations'])} animaciones)")

    vic_bbmodel_path = BBS_BBMODEL.parent / "Victima_BBS.bbmodel"
    vic_model = json.loads(json.dumps(bbs_model))
    vic_model["name"] = "Victima_BBS"
    vic_model["animations"] = [by_bbs["Skill 2 Drag Victim"]]
    vic_bbmodel_path.write_text(json.dumps(vic_model, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Actualizado {vic_bbmodel_path.name} (modelo duplicado de víctima con Skill 2 Drag Victim)")

    # 2. Compilar JSONs de runtime en personajes/javi/Skills/Animation/Lanza Leal/
    HAB2_ANIM_DIR.mkdir(parents=True, exist_ok=True)
    for bbs_name, r6_name, contacts in exports:
        anim_bbs = by_bbs[bbs_name]
        clip_json = m1_bg.compile_clip(anim_bbs, contacts, custom_gait=False)
        out_f = HAB2_ANIM_DIR / f"{r6_name}.json"
        out_f.write_text(json.dumps(clip_json, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"  -> {out_f.name}: len={clip_json['length']}s, loop={clip_json['loop']}, contacts={clip_json['contacts']}, chans={len(clip_json['channels'])}")

    # 3. Guardar animaciones en los modelos base R6 (Javicubito-R6.bbmodel y Javicubito.bbmodel)
    for r6_path in (R6_BBMODEL, BASE_BBMODEL):
        if not r6_path.exists():
            continue
        r6_data = json.loads(r6_path.read_text(encoding="utf-8"))
        r6_uuids = m1_bg.collect_r6_uuids(r6_data.get("outliner", []))
        r6_anims = [m1_bg.frame_to_r6_bb_anim(r6_name, by_bbs[bbs_name], r6_uuids) for bbs_name, r6_name, _ in exports]
        m1_bg.upsert_animations(r6_data, r6_anims, {r6_name for _, r6_name, _ in exports})
        r6_path.write_text(json.dumps(r6_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Actualizado {r6_path.name} ({len(r6_data['animations'])} animaciones)")

    # 4. Hoja de contacto 3D
    SCRATCH_DIR.mkdir(parents=True, exist_ok=True)
    sheet_path = SCRATCH_DIR / "javi_hab2_bg_sheet.png"
    old_m1.render_javi_m1_sheet(hab_anims, sample_map, sheet_path)
    print(f"Hoja de contacto guardada: {sheet_path}")


if __name__ == "__main__":
    main()
