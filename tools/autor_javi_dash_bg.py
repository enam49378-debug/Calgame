# -*- coding: utf-8 -*-
"""
Autor de animaciones de Dash estilo Roblox Battlegrounds para Javicubito ("Lancero Cúbico").
Mismo pipeline limpio que M1 (`autor_javi_m1_bg.py`) y movimiento (`autor_javi_mov_bg.py`):
  - Cero squash/stretch cartoon (`scale = 1.0` uniforme en todos los huesos).
  - Siluetas aéreas/rasantes estilo Battlegrounds, lanza portada en mano o en guardia lista para punisher M1.
  - Sincronizado con `secuencias.js`:
      * Dash front (`esquive`): 0.56s (`dur = 0.56s`)
      * Dash back (`esquive_atras`): 0.42s (impulso 0.28s + aterrizaje)
      * Dash left (`esquive_izq`): 0.34s (side-dash 0.22s + plantado listo para Side M1)
      * Dash right (`esquive_der`): 0.34s

Actualiza simultáneamente:
  1) personajes/javi/Animation/esquive*.json
  2) blockbench/Javicubito/Javicubito_BBS.bbmodel
  3) blockbench/Javicubito/Javicubito-R6.bbmodel y Javicubito.bbmodel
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
DASH_ANIM_DIR = REPO / "personajes" / "javi" / "Animation"
BBS_BBMODEL = m1_bg.BBS_BBMODEL
R6_BBMODEL = m1_bg.R6_BBMODEL
BASE_BBMODEL = m1_bg.BASE_BBMODEL
SCRATCH_DIR = m1_bg.SCRATCH_DIR
make_leg_pts = m1_bg.make_leg_pts


def author_javi_bg_dashes(bone_uuids):
    """Genera los 4 clips Battlegrounds de Dash (Front / Back / Left / Right)."""
    make_anim = javi_mod.make_bb_anim
    anims = []
    sample_map = {}

    # Pose final alineada con Idle (`autor_javi_mov_bg.py`) para mezcla invisible al terminar
    idle_end_lb_rot = (3.0, -20.0, 2.5)
    idle_end_lb_pos = (0.25, 0.52, 0.10)
    idle_end_b_rot = (-2.5, 5.0, 1.5)
    idle_end_b_pos = (0.0, 0.38, 0.0)
    idle_end_h_rot = (-2.0, 15.0, -1.5)
    idle_end_ra_rot = (-44.0, -18.0, 14.0)
    idle_end_ra_pos = (-0.18, 0.45, -0.60)
    idle_end_ri_rot = (8.0, -10.0, 0.0)
    idle_end_la_rot = (22.0, 16.0, -24.0)
    idle_end_la_pos = (0.0, 0.40, 0.30)

    def make_side_legs(pts_r, pts_l):
        return make_leg_pts(pts_r), make_leg_pts(pts_l)

    # =========================================================================
    # 1. DASH FRONT (`esquive`) — 0.56s (exacto con front dash dur = 0.56s)
    # Salto rasante tipo torpedo con lanza aerodinámica atrás -> frenado deslizado
    # =========================================================================
    LF = 0.56
    rl_f, ll_f = make_side_legs(
        [
            (0.00, -34.0,  8.0,  6.0, -0.25, -0.95, 0.35),
            (0.12, -42.0,  8.0,  6.0, -0.20, -1.05, 1.15),
            (0.26, -44.0,  8.0,  6.0, -0.20, -1.00, 1.25),
            (0.40,  36.0, 10.0,  6.0, -0.45,  0.70, 0.00),
            (LF,   -13.0, 14.0,  6.5, -0.55, -1.45, 0.00),
        ],
        [
            (0.00,  36.0, -14.0, -8.0, 0.35, 1.25, 1.25),
            (0.12,  44.0, -14.0, -8.0, 0.35, 1.35, 0.90),
            (0.26,  42.0, -14.0, -8.0, 0.35, 1.30, 0.80),
            (0.40, -26.0, -14.0, -8.0, 0.40, -0.80, 0.00),
            (LF,    12.0, -18.0, -9.0, 0.48, 1.35, 0.00),
        ],
    )
    front_tracks = {
        "low_body": {
            "rotation": [
                (0.00, 10.0, -24.0, 2.0),
                (0.12, 18.0, -28.0, 4.0),
                (0.26, 17.0, -27.0, 3.5),
                (0.40,  8.0, -20.0, 2.0),
                (LF,   *idle_end_lb_rot),
            ],
            "position": [
                (0.00, 0.20, -1.35,  0.15),
                (0.12, 0.25, -1.55, -0.30),
                (0.26, 0.25, -1.45, -0.25),
                (0.40, 0.22, -1.90,  0.10),
                (LF,   *idle_end_lb_pos),
            ],
        },
        "body": {
            "rotation": [
                (0.00, 16.0, 20.0, -3.0),
                (0.12, 28.0, 24.0, -5.0),
                (0.26, 26.0, 22.0, -4.5),
                (0.40, 10.0, 10.0, -2.0),
                (LF,   *idle_end_b_rot),
            ],
            "position": [
                (0.00, 0.0, 0.20, -0.15),
                (0.18, 0.0, 0.10, -0.25),
                (0.40, 0.0, 0.25,  0.00),
                (LF,   *idle_end_b_pos),
            ],
        },
        "head": {
            "rotation": [
                (0.00, -18.0,  4.0, 1.0),
                (0.12, -34.0,  4.0, 2.0),
                (0.26, -32.0,  5.0, 1.5),
                (0.40, -12.0, 10.0,-1.0),
                (LF,   *idle_end_h_rot),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00,  22.0, -16.0, -26.0),
                (0.12,  52.0, -14.0, -34.0),
                (0.26,  46.0, -14.0, -30.0),
                (0.40, -64.0, -20.0,  14.0),
                (LF,   *idle_end_ra_rot),
            ],
            "position": [
                (0.00, -0.34, 0.16,  0.25),
                (0.18, -0.52, 0.12,  0.65),
                (0.40, -0.18, 0.40, -0.60),
                (LF,   *idle_end_ra_pos),
            ],
        },
        "right_arm_item": {
            "rotation": [
                (0.00,  96.0,  14.0, -22.0),
                (0.18,  68.0,  18.0, -24.0),
                (0.40,  16.0, -10.0,   0.0),
                (LF,   *idle_end_ri_rot),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00, -58.0, 18.0, -26.0),
                (0.12, -68.0, 20.0, -32.0),
                (0.26, -62.0, 18.0, -28.0),
                (0.40,  32.0, 16.0, -30.0),
                (LF,   *idle_end_la_rot),
            ],
            "position": [
                (0.00, 0.10, 0.25, -0.55),
                (0.18, 0.15, 0.15, -0.75),
                (0.40, 0.05, 0.30,  0.35),
                (LF,   *idle_end_la_pos),
            ],
        },
        "right_leg": rl_f,
        "left_leg": ll_f,
    }
    anims.append(make_anim("Dash front", LF, False, bone_uuids, front_tracks))
    sample_map["Dash front"] = [0.00, 0.12, 0.26, 0.40, LF]

    # =========================================================================
    # 2. DASH BACK (`esquive_atras`) — 0.42s
    # Salto acrobático atrás en suspensión + guardia diagonal con la lanza
    # =========================================================================
    LB = 0.42
    rl_b, ll_b = make_side_legs(
        [
            (0.00,  28.0, 12.0,  6.0, -0.40,  0.50, 0.45),
            (0.14,  38.0, 12.0,  8.0, -0.45,  0.45, 2.35),
            (0.28, -26.0, 14.0,  8.0, -0.55, -0.60, 0.00),
            (LB,   -13.0, 14.0,  6.5, -0.55, -1.45, 0.00),
        ],
        [
            (0.00, -22.0, -14.0, -8.0, 0.35, -0.60, 0.65),
            (0.14, -28.0, -14.0, -8.0, 0.40, -0.50, 1.65),
            (0.28,  24.0, -18.0,-10.0, 0.48,  0.65, 0.00),
            (LB,    12.0, -18.0, -9.0, 0.48,  1.35, 0.00),
        ],
    )
    back_tracks = {
        "low_body": {
            "rotation": [
                (0.00,  -8.0, -18.0, -2.0),
                (0.14, -18.0, -22.0, -4.0),
                (0.28,   8.0, -20.0,  2.0),
                (LB,    *idle_end_lb_rot),
            ],
            "position": [
                (0.00, 0.20, -1.45, 0.25),
                (0.14, 0.22,  1.55, 0.35),
                (0.28, 0.22, -1.80, 0.15),
                (LB,   *idle_end_lb_pos),
            ],
        },
        "body": {
            "rotation": [
                (0.00, -10.0, 16.0,  2.0),
                (0.14, -18.0, 18.0,  4.0),
                (0.28,  10.0,  8.0, -2.0),
                (LB,    *idle_end_b_rot),
            ],
            "position": [
                (0.00, 0.0, 0.25, 0.05),
                (0.14, 0.0, 0.28, 0.10),
                (0.28, 0.0, 0.25, 0.00),
                (LB,   *idle_end_b_pos),
            ],
        },
        "head": {
            "rotation": [
                (0.00,  14.0,  6.0,  0.0),
                (0.14,  26.0,  8.0, -1.0),
                (0.28, -10.0, 10.0, -1.0),
                (LB,    *idle_end_h_rot),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00, -64.0, -22.0, -14.0),
                (0.14, -52.0, -18.0, -22.0),
                (0.28, -48.0, -18.0,  16.0),
                (LB,   *idle_end_ra_rot),
            ],
            "position": [
                (0.00, -0.28, 0.38, -0.60),
                (0.14, -0.36, 0.40, -0.48),
                (0.28, -0.18, 0.42, -0.58),
                (LB,   *idle_end_ra_pos),
            ],
        },
        "right_arm_item": {
            "rotation": [
                (0.00, 12.0, -18.0, -16.0),
                (0.14,  8.0, -22.0, -22.0),
                (0.28, 10.0, -12.0,   6.0),
                (LB,   *idle_end_ri_rot),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00, -54.0, 12.0, -30.0),
                (0.14,  36.0, 18.0, -38.0),
                (0.28,  26.0, 16.0, -28.0),
                (LB,   *idle_end_la_rot),
            ],
            "position": [
                (0.00, 0.10, 0.30, -0.45),
                (0.14, 0.05, 0.32,  0.35),
                (0.28, 0.00, 0.35,  0.30),
                (LB,   *idle_end_la_pos),
            ],
        },
        "right_leg": rl_b,
        "left_leg": ll_b,
    }
    anims.append(make_anim("Dash back", LB, False, bone_uuids, back_tracks))
    sample_map["Dash back"] = [0.00, 0.07, 0.14, 0.28, LB]

    # =========================================================================
    # 3 & 4. DASH LEFT / RIGHT (`esquive_izq`, `esquive_der`) — 0.34s
    # Patinada explosiva lateral estilo Battlegrounds (fácil para Side-Dash M1)
    # =========================================================================
    LS = 0.34
    def build_side_dash(name, sign_left):
        # sign_left = +1 para Left (+X), -1 para Right (-X)
        s = sign_left
        # Pierna líder se abre hacia la dirección del dash y se recoge al plantar; la contraria empuja atrás
        rl_s, ll_s = make_side_legs(
            [
                (0.00,  14.0 if s > 0 else -18.0,  10.0,  22.0 if s < 0 else -10.0, -1.60 if s < 0 else -0.40, 0.30, 0.70 if s < 0 else 0.15),
                (0.11, -24.0 if s > 0 else  22.0,   8.0,  26.0 if s < 0 else -14.0, -1.90 if s < 0 else -0.50, -0.45, 0.90 if s < 0 else 0.65),
                (0.22, -18.0,                      12.0,  12.0 if s < 0 else   6.0, -0.75, -0.75, 0.00),
                (LS,   -13.0,                      14.0,   6.5,                      -0.55, -1.45, 0.00),
            ],
            [
                (0.00, -18.0 if s > 0 else  14.0, -10.0, -22.0 if s > 0 else  10.0,  1.60 if s > 0 else  0.40, 0.30, 0.70 if s > 0 else 0.15),
                (0.11,  22.0 if s > 0 else -24.0,  -8.0, -26.0 if s > 0 else  14.0,  1.90 if s > 0 else  0.50, -0.45, 0.90 if s > 0 else 0.65),
                (0.22,  16.0,                     -16.0, -12.0 if s > 0 else  -6.0,  0.70,  0.75, 0.00),
                (LS,    12.0,                     -18.0,  -9.0,                       0.48,  1.35, 0.00),
            ],
        )
        # En BBS: low_body Z positivo inclina hacia Izquierda (+X); negativo hacia Derecha (-X)
        # Y negativo gira caderas hacia Izquierda (+X); positivo hacia Derecha (-X)
        bank_z = 22.0 * s
        hip_yaw = -34.0 * s - (10.0 if s < 0 else 0.0)
        tr_yaw = 16.0 * s
        hd_yaw = 12.0 * s + 6.0
        # Brazo con lanza: en dash der abre lanza aerodinámica atrás-afuera y cierra en guardia lista;
        # en dash izq cruza firme en guardia media listo para castigar con M1
        ra_rot = [
            (0.00, -58.0 if s > 0 else  24.0, -20.0, -20.0 if s > 0 else -28.0),
            (0.11, -68.0 if s > 0 else  38.0, -18.0, -24.0 if s > 0 else -32.0),
            (0.22, -52.0,                      -20.0,  14.0),
            (LS,   *idle_end_ra_rot),
        ]
        ra_pos = [
            (0.00, -0.28 if s > 0 else -0.24, 0.35, -0.55 if s > 0 else  0.34),
            (0.11, -0.38 if s > 0 else -0.32, 0.30, -0.66 if s > 0 else  0.55),
            (0.22, -0.20, 0.42, -0.58),
            (LS,   *idle_end_ra_pos),
        ]
        ri_rot = [
            (0.00,  -6.0 if s > 0 else 80.0, -14.0 if s > 0 else  14.0, -12.0 if s > 0 else -20.0),
            (0.11, -12.0 if s > 0 else 62.0, -16.0 if s > 0 else  16.0, -18.0 if s > 0 else -20.0),
            (0.22,  12.0,                    -10.0,                      4.0),
            (LS,   *idle_end_ri_rot),
        ]
        la_rot = [
            (0.00,  28.0 if s > 0 else -48.0, 16.0, -34.0),
            (0.11,  42.0 if s > 0 else -62.0, 18.0, -40.0),
            (0.22,  26.0,                     16.0, -28.0),
            (LS,   *idle_end_la_rot),
        ]
        tracks = {
            "low_body": {
                "rotation": [
                    (0.00, 10.0, hip_yaw * 0.75, bank_z * 0.72),
                    (0.11, 14.0, hip_yaw,        bank_z),
                    (0.22,  6.0, -22.0,          bank_z * 0.32),
                    (LS,   *idle_end_lb_rot),
                ],
                "position": [
                    (0.00, 0.35 * s, -1.20, -0.10),
                    (0.11, 0.55 * s, -1.45, -0.20),
                    (0.22, 0.30 * s, -1.05,  0.00),
                    (LS,   *idle_end_lb_pos),
                ],
            },
            "body": {
                "rotation": [
                    (0.00,  8.0, tr_yaw * 0.8, -5.0 * s),
                    (0.11, 14.0, tr_yaw,       -6.0 * s),
                    (0.22,  4.0,  8.0,          0.0),
                    (LS,   *idle_end_b_rot),
                ],
                "position": [
                    (0.00, 0.0, 0.25, -0.10),
                    (0.11, 0.0, 0.15, -0.18),
                    (LS,   *idle_end_b_pos),
                ],
            },
            "head": {
                "rotation": [
                    (0.00, -10.0, hd_yaw * 0.8, -4.0 * s),
                    (0.11, -14.0, hd_yaw,       -7.0 * s),
                    (0.22,  -6.0, 14.0,         -2.5),
                    (LS,   *idle_end_h_rot),
                ],
            },
            "right_arm": {"rotation": ra_rot, "position": ra_pos},
            "right_arm_item": {"rotation": ri_rot},
            "left_arm": {"rotation": la_rot, "position": [(0.00, 0.0, 0.35, 0.20), (0.11, 0.12 * s, 0.25, 0.35 if s > 0 else -0.45), (LS, *idle_end_la_pos)]},
            "right_leg": rl_s,
            "left_leg": ll_s,
        }
        anims.append(make_anim(name, LS, False, bone_uuids, tracks))
        sample_map[name] = [0.00, 0.06, 0.11, 0.22, LS]

    build_side_dash("Dash left", +1.0)
    build_side_dash("Dash right", -1.0)

    return anims, sample_map


def main():
    bbs_model = json.loads(BBS_BBMODEL.read_text(encoding="utf-8"))
    uuids_bbs = javi_mod.collect_bone_uuids(bbs_model["outliner"])
    dash_anims, sample_map = author_javi_bg_dashes(uuids_bbs)
    by_bbs = {a["name"]: a for a in dash_anims}

    specs = [
        ("Dash front", ["esquive"],       False),
        ("Dash back",  ["esquive_atras"], False),
        ("Dash left",  ["esquive_izq"],   False),
        ("Dash right", ["esquive_der"],   False),
    ]

    # 1. Guardar en Javicubito_BBS.bbmodel
    replace_bbs = {s[0] for s in specs}
    m1_bg.upsert_animations(bbs_model, dash_anims, replace_bbs)
    BBS_BBMODEL.write_text(json.dumps(bbs_model, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Actualizado {BBS_BBMODEL.name} ({len(bbs_model['animations'])} animaciones)")

    # 2. Compilar JSONs de runtime en personajes/javi/Animation/esquive*.json
    DASH_ANIM_DIR.mkdir(parents=True, exist_ok=True)
    replace_r6 = set()
    r6_anim_src = []
    for bbs_name, out_names, cg in specs:
        anim_bbs = by_bbs[bbs_name]
        clip_json = m1_bg.compile_clip(anim_bbs, [], custom_gait=cg)
        for out_name in out_names:
            replace_r6.add(out_name)
            r6_anim_src.append((out_name, anim_bbs))
            out_f = DASH_ANIM_DIR / f"{out_name}.json"
            out_f.write_text(json.dumps(clip_json, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
            print(f"  -> {out_f.name}: len={clip_json['length']}s, loop={clip_json['loop']}, chans={len(clip_json['channels'])}")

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

    # 4. Hoja de contacto 3D
    SCRATCH_DIR.mkdir(parents=True, exist_ok=True)
    sheet_path = SCRATCH_DIR / "javi_dash_bg_sheet.png"
    old_m1.render_javi_m1_sheet(dash_anims, sample_map, sheet_path)
    print(f"Hoja de contacto guardada: {sheet_path}")


if __name__ == "__main__":
    main()
