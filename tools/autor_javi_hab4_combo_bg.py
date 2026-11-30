# -*- coding: utf-8 -*-
"""
Autor de animaciones estilo Anime / Roblox Battlegrounds para la Variante Combo 4 -> 1 de Javicubito:
  "Picado Relámpago" (Salto alto de Habilidad 4 encadenado a Picado Meteórico Eléctrico de Habilidad 1)

Clips generados (BBS + R6):
  1) habilidad_4_combo_picado  (0.60s, contacts=[0.14]) -> Giro espiral eléctrico aéreo y caída en picada con lanza
  2) habilidad_4_combo_remate  (1.44s, contacts=[0.04, 0.28, 0.48, 0.80]) -> Impacto de cráter + tajo ascendente + corte giratorio + remate celestial
  3) habilidad_4_combo_vacio   (0.52s, contacts=[0.04]) -> Clavada limpia en suelo vacío y recuperación fluida a Idle
  4) habilidad_4_combo_victima (1.44s, contacts=[0.04, 0.28, 0.48, 0.80]) -> Coreografía exacta de víctima sincronizada con Remate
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
import autor_javi_hab1_bg as hab1_bg

REPO = TOOLS_DIR.parent
HAB4_ANIM_DIR = REPO / "personajes" / "javi" / "Skills" / "Animation" / "Picado del Dragón"
BBS_BBMODEL = m1_bg.BBS_BBMODEL
R6_BBMODEL = m1_bg.R6_BBMODEL
BASE_BBMODEL = m1_bg.BASE_BBMODEL
SCRATCH_DIR = m1_bg.SCRATCH_DIR
make_leg_pts = m1_bg.make_leg_pts
make_air_leg_tracks = hab1_bg.make_air_leg_tracks


def author_javi_bg_hab4_combo(bone_uuids):
    make_anim = javi_mod.make_bb_anim
    anims = []
    sample_map = {}

    # Pose base Idle idéntica a autor_javi_hab4_bg.py / autor_javi_mov_bg.py
    i0 = {
        "low_body": {"rotation": (3.0, -20.0, 2.5), "position": (0.25, 0.52, 0.10)},
        "body": {"rotation": (-2.5, 5.0, 1.5)},
        "head": {"rotation": (-2.0, 15.0, -1.5)},
        "right_arm": {"rotation": (-44.0, -18.0, 14.0), "position": (-0.18, 0.45, -0.60)},
        "left_arm": {"rotation": (22.0, 16.0, -24.0), "position": (0.0, 0.40, 0.30)},
    }
    i0_rl = (-12.5, 14.0, 6.5, -0.55, -1.40, 0.0)
    i0_ll = (11.5, -18.0, -9.0, 0.48, 1.30, 0.0)
    g_item = (8.0, -10.0, 0.0)

    # Pose compartida de aterrizaje/impacto en t=0.04s entre remate y vacío
    slam_lb_rot = (22.0, -26.0, 5.0)
    slam_lb_pos = (0.24, -3.55, 0.12)
    slam_b_rot = (30.0, 20.0, -6.0)
    slam_b_pos = (0.0, 0.08, -0.22)
    slam_h_rot = (-30.0, 8.0, -2.0)
    slam_ra_rot = (-56.0, -12.0, 24.0)
    slam_ra_pos = (-0.22, 0.34, -0.64)
    slam_ri_rot = (14.0, -10.0, 4.0)
    slam_la_rot = (52.0, 18.0, -44.0)
    slam_la_pos = (0.08, 0.22, 0.44)
    slam_rl = (-40.0, 16.0, 10.0, -0.45, -1.10, 0.0)
    slam_ll = (42.0, -20.0, -12.0, 0.45, 1.15, 0.0)

    # =========================================================================
    # 1) PICADO AÉREO 4->1 (`habilidad_4_combo_picado`, 0.60s)
    # =========================================================================
    L1 = 0.60
    dive_tracks = {
        "low_anchor": {
            "position": [(0.00, 0.0, 0.0, 0.0), (L1, 0.0, 0.0, 0.0)],
            "rotation": [
                (0.00, 0.0,    0.0, 0.0),
                (0.07, 0.0, -180.0, 0.0),   # Giro espiral relámpago Y puro (sin gimbal lock)
                (0.14, 0.0, -360.0, 0.0),
                (L1,   0.0, -360.0, 0.0),
            ],
        },
        "low_body": {
            "rotation": [
                (0.00, -12.0, -32.0,  4.0),
                (0.07,  10.0, -26.0,  4.0),
                (0.14,  34.0, -22.0,  4.0),  # Cuerpo volcado en picada supersonica 45°
                (0.32,  36.0, -20.0,  4.0),
                (L1,    36.0, -20.0,  4.0),
            ],
            "position": [
                (0.00, 0.16,  0.48,  0.22),
                (0.14, 0.22, -0.25, -0.18),
                (L1,   0.22, -0.25, -0.18),
            ],
        },
        "body": {
            "rotation": [
                (0.00, -10.0, -16.0,  3.0),
                (0.07,  14.0,  10.0, -2.0),
                (0.14,  28.0,  18.0, -4.0),
                (L1,    30.0,  18.0, -4.0),
            ],
            "position": [
                (0.00, 0.0, 0.30,  0.00),
                (0.14, 0.0, 0.16, -0.16),
                (L1,   0.0, 0.16, -0.16),
            ],
        },
        "head": {
            "rotation": [
                (0.00,  16.0, 42.0, -4.0),
                (0.07, -14.0, 14.0, -1.0),
                (0.14, -32.0,  6.0,  1.0),  # Mirada fija abajo hacia el cráter/víctima
                (L1,   -32.0,  6.0,  1.0),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00, -120.0, -14.0, 18.0),  # Lanza cargada en espalda -> giro eléctrico
                (0.07,  -98.0, -12.0, 18.0),
                (0.14,  -84.0, -10.0, 14.0),  # Lanza extendida en vector de picada!
                (L1,    -82.0, -10.0, 14.0),
            ],
            "position": [
                (0.00, -0.22, 0.72,  0.30),
                (0.07, -0.20, 0.56, -0.35),
                (0.14, -0.18, 0.44, -0.86),
                (L1,   -0.18, 0.44, -0.86),
            ],
        },
        "right_arm_item": {
            "rotation": [
                (0.00, 44.0, -8.0, 4.0),
                (0.07, 40.0, -8.0, 4.0),
                (0.14, 34.0, -6.0, 2.0),
                (L1,   34.0, -6.0, 2.0),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00, -68.0, 14.0, -12.0),  # Mano izq apuntando objetivo
                (0.07,   8.0, 18.0, -34.0),
                (0.14,  54.0, 18.0, -44.0),  # Ala izq tendida atrás por velocidad
                (L1,    56.0, 18.0, -44.0),
            ],
            "position": [
                (0.00, 0.12, 0.50, -1.25),
                (0.07, 0.08, 0.34, -0.20),
                (0.14, 0.08, 0.24,  0.46),
                (L1,   0.08, 0.24,  0.46),
            ],
        },
        "right_leg": make_air_leg_tracks([
            (0.00, -32.0, 12.0, 8.0, -0.45,  0.15, -0.45),
            (0.14, -44.0, 12.0, 8.0, -0.45,  0.10, -0.70),
            (L1,   -44.0, 12.0, 8.0, -0.45,  0.10, -0.70),
        ]),
        "left_leg": make_air_leg_tracks([
            (0.00,  34.0, -16.0, -10.0, 0.45, 0.40, 0.75),
            (0.14,  42.0, -16.0, -10.0, 0.45, 0.34, 0.85),
            (L1,    42.0, -16.0, -10.0, 0.45, 0.34, 0.85),
        ]),
    }
    anims.append(make_anim("Skill 4 Combo Dive", L1, False, bone_uuids, dive_tracks))
    sample_map["Skill 4 Combo Dive"] = [0.00, 0.07, 0.14, 0.32, L1]

    # =========================================================================
    # 2) REMATE COMPLETO AL CAER (`habilidad_4_combo_remate`, 1.44s)
    #    0.04s: Clavada de cráter -> 0.28s: Tajo ascendente relámpago ->
    #    0.48s: Corte giratorio veloz -> 0.80s: Salto Dragoon + Empalamiento Final
    # =========================================================================
    L2 = 1.44
    remate_tracks = {
        "low_anchor": {
            "position": [
                (0.00, 0.0, 0.0, 0.0),
                (0.56, 0.0, 0.0, 0.0),
                (0.68, 0.0, 4.8, 0.0),   # Salto ágil preparando remate meteórico!
                (0.76, 0.0, 1.8, 0.0),
                (0.80, 0.0, 0.0, 0.0),   # Impacto pesado contra el suelo y la víctima!
                (L2,   0.0, 0.0, 0.0),
            ],
            "rotation": [
                (0.00, 0.0, 0.0, 0.0),
                (L2,   0.0, 0.0, 0.0),
            ],
        },
        "low_body": {
            "rotation": [
                (0.00,  20.0, -26.0,  5.0),
                (0.04, *slam_lb_rot),         # 1) Clavada Dragoon en cráter
                (0.14, *slam_lb_rot),
                (0.20,  16.0,  28.0, -5.0),   # Carga derecha para tajo ascendente
                (0.28, -10.0, -34.0,  6.0),   # 2) Tajo ascendente explosivo!
                (0.36, -12.0, -38.0,  6.0),
                (0.41,  10.0, -40.0,  6.0),   # Carga izquierda
                (0.48,  14.0,  42.0, -6.5),   # 3) Corte cruzado relámpago D<-I!
                (0.56,  12.0,  44.0, -6.5),
                (0.68, -14.0,  14.0, -3.0),   # Arquea en el aire cargando lanza a dos manos
                (0.80,  18.0, -32.0,  5.5),   # 4) ¡IMPACTO DRAGÓN FINAL!
                (0.96,  16.0, -30.0,  5.0),   # Hold épico tras el remate
                (1.18,   8.0, -22.0,  3.5),
                (L2,   *i0["low_body"]["rotation"]),
            ],
            "position": [
                (0.00,  0.24, -3.15,  0.12),
                (0.04, *slam_lb_pos),
                (0.14,  0.24, -3.45,  0.12),
                (0.20, -0.22, -1.65,  0.20),
                (0.28,  0.26, -0.35, -1.45),
                (0.36,  0.28, -0.30, -1.55),
                (0.41,  0.22, -0.95, -0.75),
                (0.48, -0.18, -0.75, -1.75),
                (0.56, -0.20, -0.75, -1.80),
                (0.68,  0.10,  0.35,  0.35),
                (0.80,  0.26, -1.35, -1.65),
                (0.96,  0.24, -1.30, -1.55),
                (1.18,  0.22, -0.60, -0.30),
                (L2,   *i0["low_body"]["position"]),
            ],
        },
        "body": {
            "rotation": [
                (0.00,  28.0,  20.0, -5.0),
                (0.04, *slam_b_rot),
                (0.14,  28.0,  18.0, -5.0),
                (0.20,  12.0,  18.0, -3.0),
                (0.28, -12.0, -18.0,  4.0),
                (0.36, -14.0, -20.0,  4.5),
                (0.41,   8.0, -20.0,  4.0),
                (0.48,  10.0,  24.0, -5.0),
                (0.56,   8.0,  26.0, -5.0),
                (0.68, -14.0,   6.0, -2.0),
                (0.80,  16.0, -16.0,  4.0),
                (0.96,  14.0, -14.0,  3.5),
                (1.18,   4.0,  -2.0,  2.0),
                (L2,   *i0["body"]["rotation"]),
            ],
            "position": [
                (0.00,  0.0,  0.10, -0.20),
                (0.04, *slam_b_pos),
                (0.28,  0.0,  0.32,  0.05),
                (0.48,  0.0,  0.24, -0.10),
                (0.68,  0.0,  0.36,  0.10),
                (0.80,  0.0,  0.18, -0.18),
                (L2,    0.0,  0.32,  0.00),
            ],
        },
        "head": {
            "rotation": [
                (0.00, -28.0,   8.0, -1.5),
                (0.04, *slam_h_rot),
                (0.14, -26.0,  10.0, -1.5),
                (0.20, -10.0, -34.0,  3.5),
                (0.28,   8.0,  46.0, -5.0),
                (0.36,  10.0,  48.0, -5.5),
                (0.41,  -8.0,  48.0, -4.5),
                (0.48, -12.0, -52.0,  6.0),
                (0.56, -12.0, -54.0,  6.0),
                (0.68,  14.0, -14.0,  1.5),
                (0.80, -16.0,  32.0, -4.0),
                (0.96, -14.0,  30.0, -3.5),
                (1.18,  -6.0,  20.0, -2.0),
                (L2,   *i0["head"]["rotation"]),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00, -52.0, -14.0,  22.0),
                (0.04, *slam_ra_rot),
                (0.14, -56.0, -12.0,  24.0),
                (0.20,  26.0,  16.0,  22.0),  # Recoge arma abajo-atrás
                (0.28,-108.0,  30.0, -14.0),  # Rip ascendente diagonal al pecho!
                (0.36,-112.0,  32.0, -16.0),
                (0.41, -96.0, -42.0,  32.0),  # Prepara arco izquierdo ancho a altura pecho
                (0.48,-104.0,  34.0, -18.0),  # Corte ancho I->D horizontal sin rozar suelo!
                (0.56,-100.0,  38.0, -20.0),
                (0.68,-154.0, -10.0,  14.0),  # Brazo arriba-atrás cargando lanza celestial!
                (0.80, -96.0,  34.0,  -4.0),  # Estocada perforante directo al pecho rival!
                (0.96, -94.0,  32.0,  -4.0),
                (1.18, -56.0, -12.0,  14.0),
                (L2,   *i0["right_arm"]["rotation"]),
            ],
            "position": [
                (0.00, -0.22,  0.36, -0.58),
                (0.04, *slam_ra_pos),
                (0.14, -0.22,  0.34, -0.64),
                (0.20, -0.32,  0.22,  0.90),
                (0.28,  0.30,  0.60, -1.65),
                (0.41, -0.28,  0.46, -0.55),
                (0.48,  0.44,  0.44, -1.90),
                (0.68, -0.10,  0.80,  0.48),
                (0.80,  0.38,  0.42, -1.95),
                (0.96,  0.36,  0.40, -1.90),
                (L2,   *i0["right_arm"]["position"]),
            ],
        },
        "right_arm_item": {
            "rotation": [
                (0.00,  12.0, -10.0,  4.0),
                (0.04, *slam_ri_rot),
                (0.14,  10.0, -10.0,  4.0),
                (0.20, -48.0, -18.0,  0.0),
                (0.28,  80.0,  -4.0,  4.0),
                (0.41,  84.0,   0.0,  0.0),
                (0.48,  86.0,   4.0,  0.0),
                (0.68, -48.0,  -6.0,  0.0),
                (0.80,  82.0,   2.0,  0.0),   # Lanza 100% alineada clavando al pecho!
                (0.96,  80.0,   2.0,  0.0),
                (L2,   *g_item),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00,  46.0,  16.0, -40.0),
                (0.04, *slam_la_rot),
                (0.14,  52.0,  18.0, -44.0),
                (0.20, -50.0,  20.0, -22.0),
                (0.28,  48.0,  16.0, -42.0),
                (0.41,  44.0,  18.0, -34.0),
                (0.48, -52.0,  20.0, -36.0),
                (0.68,-126.0,  24.0, -34.0),  # Mano izq alta despejando rostro!
                (0.80,  48.0,  18.0, -42.0),  # Contrabalance atrás en la clavada!
                (0.96,  42.0,  18.0, -38.0),
                (1.18,  14.0,  16.0, -24.0),
                (L2,   *i0["left_arm"]["rotation"]),
            ],
            "position": [
                (0.00,  0.06, 0.24,  0.38),
                (0.04, *slam_la_pos),
                (0.20,  0.14, 0.42, -0.60),
                (0.28,  0.22, 0.36,  0.72),
                (0.48,  0.24, 0.42, -0.95),
                (0.68,  0.18, 0.66, -0.82),
                (0.80,  0.22, 0.36,  0.82),
                (0.96,  0.18, 0.36,  0.70),
                (L2,   *i0["left_arm"]["position"]),
            ],
        },
        "right_leg": make_leg_pts([
            (0.00, -38.0, 16.0, 10.0, -0.45, -1.05, 0.0),
            (0.04, *slam_rl),
            (0.14, *slam_rl),
            (0.20, -26.0, 14.0,  8.0, -0.50, -1.80, 0.0),
            (0.28, -32.0, 12.0,  8.5, -0.50, -2.55, 0.0),
            (0.41, -24.0, 12.0,  8.5, -0.52, -1.90, 0.0),
            (0.48,  34.0, 12.0,  9.5, -0.50,  2.20, 0.0),
            (0.68, -42.0, 12.0,  8.0, -0.50, -2.10, 0.8),
            (0.80, -36.0, 12.0,  9.5, -0.50, -2.90, 0.0),
            (0.96, -34.0, 12.0,  9.0, -0.50, -2.75, 0.0),
            (1.18, -20.0, 14.0,  7.5, -0.53, -1.85, 0.0),
            (L2,   *i0_rl),
        ]),
        "left_leg": make_leg_pts([
            (0.00,  40.0, -20.0, -12.0, 0.45,  1.10, 0.0),
            (0.04, *slam_ll),
            (0.14, *slam_ll),
            (0.20,  28.0, -16.0, -9.5,  0.48,  1.80, 0.0),
            (0.28,  34.0, -14.0, -9.5,  0.48,  2.35, 0.0),
            (0.41,  26.0, -16.0, -9.5,  0.48,  1.75, 0.0),
            (0.48, -36.0, -14.0,-10.0,  0.48, -2.45, 0.0),
            (0.68,  38.0, -16.0, -9.5,  0.48,  1.95, 0.8),
            (0.80,  40.0, -14.0,-10.5,  0.48,  2.55, 0.0),
            (0.96,  38.0, -14.0,-10.0,  0.48,  2.45, 0.0),
            (1.18,  20.0, -17.5, -9.5,  0.48,  1.70, 0.0),
            (L2,   *i0_ll),
        ]),
    }
    anims.append(make_anim("Skill 4 Combo Finisher", L2, False, bone_uuids, remate_tracks))
    sample_map["Skill 4 Combo Finisher"] = [0.04, 0.28, 0.48, 0.68, 0.80, 1.18]

    # =========================================================================
    # 3) CLAVADA EN SUELO VACÍO (`habilidad_4_combo_vacio`, 0.52s)
    # =========================================================================
    L3 = 0.52
    whiff_tracks = {
        "low_anchor": {
            "position": [(0.00, 0.0, 0.0, 0.0), (L3, 0.0, 0.0, 0.0)],
        },
        "low_body": {
            "rotation": [
                (0.00,  20.0, -26.0,  5.0),
                (0.04, *slam_lb_rot),
                (0.14, *slam_lb_rot),
                (0.32,  10.0, -22.0,  3.5),
                (L3,   *i0["low_body"]["rotation"]),
            ],
            "position": [
                (0.00,  0.24, -3.15, 0.12),
                (0.04, *slam_lb_pos),
                (0.14,  0.24, -3.45, 0.12),
                (0.32,  0.24, -1.15, 0.10),
                (L3,   *i0["low_body"]["position"]),
            ],
        },
        "body": {
            "rotation": [
                (0.00,  28.0,  20.0, -5.0),
                (0.04, *slam_b_rot),
                (0.14,  28.0,  18.0, -5.0),
                (0.32,   8.0,  10.0, -1.5),
                (L3,   *i0["body"]["rotation"]),
            ],
            "position": [
                (0.00,  0.0,  0.10, -0.20),
                (0.04, *slam_b_pos),
                (0.32,  0.0,  0.24, -0.05),
                (L3,    0.0,  0.32,  0.00),
            ],
        },
        "head": {
            "rotation": [
                (0.00, -28.0,   8.0, -1.5),
                (0.04, *slam_h_rot),
                (0.14, -24.0,  10.0, -1.5),
                (0.32,  -8.0,  14.0, -1.5),
                (L3,   *i0["head"]["rotation"]),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00, -52.0, -14.0,  22.0),
                (0.04, *slam_ra_rot),
                (0.14, -56.0, -12.0,  24.0),
                (0.32, -64.0, -16.0,  18.0),
                (L3,   *i0["right_arm"]["rotation"]),
            ],
            "position": [
                (0.00, -0.22,  0.36, -0.58),
                (0.04, *slam_ra_pos),
                (0.14, -0.22,  0.34, -0.64),
                (L3,   *i0["right_arm"]["position"]),
            ],
        },
        "right_arm_item": {
            "rotation": [
                (0.00,  12.0, -10.0,  4.0),
                (0.04, *slam_ri_rot),
                (0.14,  10.0, -10.0,  4.0),
                (0.32,  18.0, -10.0,  2.0),
                (L3,   *g_item),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00,  46.0,  16.0, -40.0),
                (0.04, *slam_la_rot),
                (0.14,  52.0,  18.0, -44.0),
                (0.32,  30.0,  16.0, -30.0),
                (L3,   *i0["left_arm"]["rotation"]),
            ],
            "position": [
                (0.00,  0.06,  0.24,  0.38),
                (0.04, *slam_la_pos),
                (0.14,  0.08,  0.20,  0.44),
                (L3,   *i0["left_arm"]["position"]),
            ],
        },
        "right_leg": make_leg_pts([
            (0.00, -38.0, 16.0, 10.0, -0.45, -1.05, 0.0),
            (0.04, *slam_rl),
            (0.14, *slam_rl),
            (0.32, -22.0, 14.0,  8.0, -0.52, -1.25, 0.0),
            (L3,   *i0_rl),
        ]),
        "left_leg": make_leg_pts([
            (0.00,  40.0, -20.0, -12.0, 0.45, 1.10, 0.0),
            (0.04, *slam_ll),
            (0.14, *slam_ll),
            (0.32,  22.0, -18.0, -10.0, 0.48, 1.25, 0.0),
            (L3,   *i0_ll),
        ]),
    }
    anims.append(make_anim("Skill 4 Combo Empty", L3, False, bone_uuids, whiff_tracks))
    sample_map["Skill 4 Combo Empty"] = [0.00, 0.04, 0.14, 0.32, L3]

    # =========================================================================
    # 4) VÍCTIMA SINCRONIZADA (`habilidad_4_combo_victima`, 1.44s)
    # =========================================================================
    vic_tracks = {
        "low_anchor": {
            "position": [
                (0.00, 0.0, 0.0, 0.0),
                (0.04, 0.0, 0.6, 0.0),   # Aplastada contra el cráter inicial sin hundirse
                (0.28, 0.0, 3.2, 0.0),   # Levantada brevemente por tajo ascendente
                (0.40, 0.0, 0.4, 0.0),
                (0.48, 0.0, 1.0, 0.0),   # Tambalea por corte giratorio
                (0.68, 0.0, 0.4, 0.0),
                (0.80, 0.0, 4.2, 0.0),   # Elevación para no clipear pies en lanzamiento atrás!
                (1.10, 0.0, 6.2, 0.0),   # Sale despedida atrás por el aire!
                (L2,   0.0, 5.8, 0.0),
            ],
            "rotation": [
                (0.00,   0.0,   0.0,  0.0),
                (0.04, -10.0,   0.0,  0.0),
                (0.28, -14.0, -12.0,  4.0),
                (0.48,   8.0,  18.0, -5.0),
                (0.68,   6.0,   4.0,  2.0),
                (0.80, -22.0,   8.0, -4.0),
                (1.10, -34.0,  12.0, -5.0),
                (L2,   -36.0,  14.0, -5.0),
            ],
        },
        "low_body": {
            "rotation": [
                (0.00,  10.0,  0.0,  0.0),
                (0.04,  22.0,  0.0,  0.0),
                (0.28, -16.0,-22.0,  5.0),
                (0.48, -12.0, 28.0, -7.0),
                (0.68,  12.0,  6.0,  3.0),
                (0.80, -10.0, 10.0, -4.0),
                (L2,   -10.0, 10.0, -4.0),
            ],
            "position": [
                (0.00, 0.0,  0.0,  0.0),
                (0.04, 0.0, -1.1,  0.2),
                (0.28, 0.0,  0.3,  0.3),
                (0.48, 0.0, -0.4,  0.1),
                (0.68, 0.0, -0.8,  0.1),
                (0.80, 0.0,  0.2,  0.2),
                (L2,   0.0,  0.3,  0.2),
            ],
        },
        "body": {
            "rotation": [
                (0.00,  12.0,  0.0,  0.0),
                (0.04,  26.0,  0.0,  0.0),
                (0.28, -18.0,-24.0,  5.0),
                (0.48, -14.0, 32.0, -7.0),
                (0.68,  14.0,  8.0,  4.0),
                (0.80, -14.0, 12.0, -5.0),
                (L2,   -12.0, 12.0, -5.0),
            ],
        },
        "head": {
            "rotation": [
                (0.00,  14.0,   0.0,  0.0),
                (0.04, -22.0,   0.0,  0.0),
                (0.28, -28.0,  22.0, -6.0),
                (0.48, -20.0, -32.0,  8.0),
                (0.68,  28.0,  -8.0,  4.0),   # Mira aturdida hacia arriba antes del remate!
                (0.80, -34.0, -16.0,  6.0),
                (L2,   -30.0, -16.0,  6.0),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00,  24.0,  0.0,  14.0),
                (0.04, -56.0, -8.0,  26.0),
                (0.28,-132.0,-18.0,  34.0),
                (0.48, -88.0, 26.0,  38.0),
                (0.68, -42.0,-12.0,  22.0),
                (0.80,-148.0, -8.0,  42.0),
                (L2,  -142.0, -6.0,  40.0),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00,  24.0,  0.0, -14.0),
                (0.04, -56.0,  8.0, -26.0),
                (0.28,-126.0, 18.0, -34.0),
                (0.48, -82.0,-26.0, -38.0),
                (0.68, -38.0, 12.0, -22.0),
                (0.80,-148.0,  8.0, -42.0),
                (L2,  -142.0,  6.0, -40.0),
            ],
        },
        "right_leg": {
            "rotation": [
                (0.00,  -8.0,  0.0,  4.0),
                (0.04, -36.0,  6.0,  8.0),
                (0.28,  26.0,  8.0,  8.0),
                (0.48, -22.0, 10.0,  8.0),
                (0.68, -28.0,  6.0,  8.0),
                (0.80,  32.0, -4.0, 10.0),
                (L2,    36.0, -4.0, 10.0),
            ],
        },
        "left_leg": {
            "rotation": [
                (0.00,   8.0,  0.0, -4.0),
                (0.04,  34.0, -6.0, -8.0),
                (0.28, -22.0, -8.0, -8.0),
                (0.48,  24.0,-10.0, -8.0),
                (0.68,  28.0, -6.0, -8.0),
                (0.80,  28.0,  4.0,-10.0),
                (L2,    30.0,  4.0,-10.0),
            ],
        },
    }
    anims.append(make_anim("Skill 4 Combo Victim", L2, False, bone_uuids, vic_tracks))
    sample_map["Skill 4 Combo Victim"] = [0.04, 0.28, 0.48, 0.68, 0.80, L2]

    return anims, sample_map


def main():
    bbs_model = json.loads(BBS_BBMODEL.read_text(encoding="utf-8"))
    uuids_bbs = javi_mod.collect_bone_uuids(bbs_model["outliner"])
    hab_anims, sample_map = author_javi_bg_hab4_combo(uuids_bbs)
    by_bbs = {a["name"]: a for a in hab_anims}

    specs = [
        ("Skill 4 Combo Dive",     "habilidad_4_combo_picado",  [0.14]),
        ("Skill 4 Combo Finisher", "habilidad_4_combo_remate",  [0.04, 0.28, 0.48, 0.80]),
        ("Skill 4 Combo Empty",    "habilidad_4_combo_vacio",   [0.04]),
        ("Skill 4 Combo Victim",   "habilidad_4_combo_victima", [0.04, 0.28, 0.48, 0.80]),
    ]
    bbs_names = {s[0] for s in specs}

    m1_bg.upsert_animations(bbs_model, hab_anims, bbs_names)
    BBS_BBMODEL.write_text(json.dumps(bbs_model, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Actualizado {BBS_BBMODEL.name} ({len(bbs_model['animations'])} animaciones)")

    HAB4_ANIM_DIR.mkdir(parents=True, exist_ok=True)
    for bbs_name, clip_name, contacts in specs:
        anim_bbs = by_bbs[bbs_name]
        clip_json = m1_bg.compile_clip(anim_bbs, contacts, custom_gait=False)
        out_f = HAB4_ANIM_DIR / f"{clip_name}.json"
        out_f.write_text(json.dumps(clip_json, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        ch = clip_json["channels"]
        s = clip_json["samples"]
        rng = {k: [round(min(r[ch.index(k) + 1] for r in s), 2), round(max(r[ch.index(k) + 1] for r in s), 2)]
               for k in ("bx", "by", "bz", "ix", "iy", "iz") if k in ch}
        print(f"  -> {out_f.name}: len={clip_json['length']}s, contacts={clip_json['contacts']}, range={rng}")

    r6_names = {s[1] for s in specs}
    for r6_path in (R6_BBMODEL, BASE_BBMODEL):
        if not r6_path.exists():
            continue
        r6_data = json.loads(r6_path.read_text(encoding="utf-8"))
        r6_uuids = m1_bg.collect_r6_uuids(r6_data.get("outliner", []))
        r6_anims = [m1_bg.frame_to_r6_bb_anim(clip_name, by_bbs[bbs_name], r6_uuids) for bbs_name, clip_name, _ in specs]
        m1_bg.upsert_animations(r6_data, r6_anims, r6_names)
        r6_path.write_text(json.dumps(r6_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Actualizado {r6_path.name} ({len(r6_data['animations'])} animaciones)")

    SCRATCH_DIR.mkdir(parents=True, exist_ok=True)
    sheet_path = SCRATCH_DIR / "javi_hab4_combo_bg_sheet.png"
    old_m1.render_javi_m1_sheet(hab_anims, sample_map, sheet_path)
    print(f"Hoja de contacto guardada: {sheet_path}")


if __name__ == "__main__":
    main()
