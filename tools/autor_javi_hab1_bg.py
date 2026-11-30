# -*- coding: utf-8 -*-
"""
Autor de animaciones estilo Roblox Battlegrounds / Genshin para Habilidad 1 de Javicubito:
  "Lanza Relámpago" (antes Embestida):
    1) Skill 1 Rush (`habilidad_1_embestida`, 0.64s, contacts=[0.11, 0.28])
       Resorte eléctrico bajo -> estocada perforante horizontal veloz -> retorno a Idle.
    2) Skill 1 Combo (`habilidad_1_combo`, 0.46s, contacts=[0.06, 0.22])
       Se dispara al conectar golpe 1: enganche -> giro amplio de barrido horizontal 180° -> Idle.
    3) Skill 1 Air Dive (`habilidad_1_aerea`, 0.54s, contacts=[0.10])
       Suspensión aérea breve -> picado meteórico diagonal 45° con la lanza al frente.
    4) Skill 1 Air Impact (`habilidad_1_aerea_impacto`, 0.42s, contacts=[0.04])
       Impacto rompe-guardia al tocar suelo -> levantada épica a Idle.

Actualiza simultáneamente:
  1) personajes/javi/Skills/Animation/Embestida/*.json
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
HAB1_ANIM_DIR = REPO / "personajes" / "javi" / "Skills" / "Animation" / "Embestida"
BBS_BBMODEL = m1_bg.BBS_BBMODEL
R6_BBMODEL = m1_bg.R6_BBMODEL
BASE_BBMODEL = m1_bg.BASE_BBMODEL
SCRATCH_DIR = m1_bg.SCRATCH_DIR
make_leg_pts = m1_bg.make_leg_pts


def make_air_leg_tracks(pts):
    return {
        "rotation": [(t, rx, ry, rz) for (t, rx, ry, rz, px, py, pz) in pts],
        "position": [(t, px, py, pz) for (t, rx, ry, rz, px, py, pz) in pts],
    }


def author_javi_bg_hab1(bone_uuids):
    make_anim = javi_mod.make_bb_anim
    anims = []
    sample_map = {}

    # Pose base Idle (sincronizada con autor_javi_mov_bg.py)
    id_lb_rot = (3.0, -20.0, 2.5)
    id_lb_pos = (0.25, 0.52, 0.10)
    id_b_rot = (-2.5, 5.0, 1.5)
    id_b_pos = (0.0, 0.38, 0.0)
    id_h_rot = (-2.0, 15.0, -1.5)
    id_ra_rot = (-44.0, -18.0, 14.0)
    id_ra_pos = (-0.18, 0.45, -0.60)
    id_ri_rot = (8.0, -10.0, 0.0)
    id_la_rot = (22.0, 16.0, -24.0)
    id_la_pos = (0.0, 0.40, 0.30)
    id_rl = (-13.0, 14.0, 6.5, -0.55, -1.45, 0.0)
    id_ll = (12.0, -18.0, -9.0, 0.48, 1.35, 0.0)

    # Pose recta de estocada máxima (compartida entre peak de Rush 0.24s y inicio de Combo 0.00s)
    th_lb_rot = (22.0, 26.0, -2.0)
    th_lb_pos = (0.20, -1.35, -0.25)
    th_b_rot = (30.0, 28.0, -5.0)
    th_b_pos = (0.0, 0.14, -0.25)
    th_h_rot = (-30.0, -48.0, 4.0)
    th_ra_rot = (-94.0, -10.0, 14.0)
    th_ra_pos = (-0.16, 0.46, -0.82)
    th_ri_rot = (2.0, -4.0, 0.0)
    th_la_rot = (52.0, 16.0, -34.0)
    th_la_pos = (0.06, 0.24, 0.45)
    th_rl = (-42.0, 12.0, 8.0, -0.45, -0.85, 0.0)
    th_ll = (38.0, -16.0, -10.0, 0.45, 0.95, 0.0)

    # =========================================================================
    # 1. SKILL 1 RUSH (`habilidad_1_embestida`) — 0.64s (contacts=[0.11, 0.28])
    # =========================================================================
    LR = 0.64
    rush_tracks = {
        "low_body": {
            "rotation": [
                (0.00, *id_lb_rot),
                (0.11, 16.0, -36.0, 4.0),
                (0.24, *th_lb_rot),
                (0.38, 14.0,  -6.0, 1.5),
                (LR,   *id_lb_rot),
            ],
            "position": [
                (0.00, *id_lb_pos),
                (0.11, 0.24, -1.90, 0.15),
                (0.24, *th_lb_pos),
                (0.38, 0.22, -1.10, 0.05),
                (LR,   *id_lb_pos),
            ],
        },
        "body": {
            "rotation": [
                (0.00, *id_b_rot),
                (0.11, 20.0, -28.0, 5.0),
                (0.24, *th_b_rot),
                (0.38, 12.0,  14.0, -1.0),
                (LR,   *id_b_rot),
            ],
            "position": [
                (0.00, *id_b_pos),
                (0.11, 0.0, 0.18, -0.15),
                (0.24, *th_b_pos),
                (0.38, 0.0, 0.26, -0.05),
                (LR,   *id_b_pos),
            ],
        },
        "head": {
            "rotation": [
                (0.00, *id_h_rot),
                (0.11, -18.0, 56.0, -4.0),
                (0.24, *th_h_rot),
                (0.38, -10.0, -4.0,  0.0),
                (LR,   *id_h_rot),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00, *id_ra_rot),
                (0.11,  44.0, -12.0, -24.0),
                (0.24, *th_ra_rot),
                (0.38, -74.0, -16.0,  16.0),
                (LR,   *id_ra_rot),
            ],
            "position": [
                (0.00, *id_ra_pos),
                (0.11, -0.34, 0.24, 0.45),
                (0.24, *th_ra_pos),
                (0.38, -0.18, 0.42, -0.64),
                (LR,   *id_ra_pos),
            ],
        },
        "right_arm_item": {
            "rotation": [
                (0.00, *id_ri_rot),
                (0.11, -54.0,  10.0,  6.0),
                (0.24, *th_ri_rot),
                (0.38,   8.0, -10.0,  0.0),
                (LR,   *id_ri_rot),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00, *id_la_rot),
                (0.11, -64.0, 18.0, -22.0),
                (0.24, *th_la_rot),
                (0.38,  32.0, 16.0, -28.0),
                (LR,   *id_la_rot),
            ],
            "position": [
                (0.00, *id_la_pos),
                (0.11, 0.10, 0.30, -0.58),
                (0.24, *th_la_pos),
                (LR,   *id_la_pos),
            ],
        },
        "right_leg": make_leg_pts([
            (0.00, *id_rl),
            (0.11, -34.0, 12.0,  8.0, -0.50, -0.90, 0.0),
            (0.24, *th_rl),
            (0.38,  26.0, 12.0,  6.0, -0.52,  0.75, 0.0),
            (LR,   *id_rl),
        ]),
        "left_leg": make_leg_pts([
            (0.00, *id_ll),
            (0.11,  34.0, -16.0, -10.0, 0.48,  0.90, 0.0),
            (0.24, *th_ll),
            (0.38, -22.0, -16.0,  -8.0, 0.48, -0.80, 0.0),
            (LR,   *id_ll),
        ]),
    }
    anims.append(make_anim("Skill 1 Rush", LR, False, bone_uuids, rush_tracks))
    sample_map["Skill 1 Rush"] = [0.00, 0.11, 0.24, 0.38, LR]

    # =========================================================================
    # 2. SKILL 1 COMBO (`habilidad_1_combo`) — 0.46s (contacts=[0.06, 0.22])
    # Al conectar golpe 1: empuja estocada -> gira cadera para barrido relámpago -> Idle
    # =========================================================================
    LC = 0.46
    combo_tracks = {
        "low_body": {
            "rotation": [
                (0.00, *th_lb_rot),
                (0.09,  10.0,  28.0,  4.0),
                (0.22,  14.0, -44.0,  3.0),
                (0.34,   8.0, -30.0,  2.5),
                (LC,   *id_lb_rot),
            ],
            "position": [
                (0.00, *th_lb_pos),
                (0.09, 0.22, -1.25, 0.00),
                (0.22, 0.22, -1.45, -0.15),
                (0.34, 0.24, -0.35,  0.00),
                (LC,   *id_lb_pos),
            ],
        },
        "body": {
            "rotation": [
                (0.00, *th_b_rot),
                (0.09, 14.0, -36.0, 5.0),
                (0.22, 22.0, -28.0, -4.0),
                (0.34,  8.0,  -4.0,  0.0),
                (LC,   *id_b_rot),
            ],
            "position": [
                (0.00, *th_b_pos),
                (0.09, 0.0, 0.22, -0.10),
                (0.22, 0.0, 0.18, -0.15),
                (LC,   *id_b_pos),
            ],
        },
        "head": {
            "rotation": [
                (0.00, *th_h_rot),
                (0.09, -12.0, 12.0, -2.0),
                (0.22, -16.0, 62.0, -4.0),
                (0.34,  -6.0, 28.0, -2.0),
                (LC,   *id_h_rot),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00, *th_ra_rot),
                (0.09, -76.0, -46.0,  38.0),
                (0.22, -88.0,  28.0, -22.0),
                (0.34, -64.0,   4.0,  10.0),
                (LC,   *id_ra_rot),
            ],
            "position": [
                (0.00, *th_ra_pos),
                (0.09, -0.40, 0.42, -0.45),
                (0.22,  0.10, 0.46, -0.78),
                (0.34, -0.12, 0.44, -0.62),
                (LC,   *id_ra_pos),
            ],
        },
        "right_arm_item": {
            "rotation": [
                (0.00, *th_ri_rot),
                (0.09, 84.0, 12.0, -68.0),
                (0.22, 88.0, -8.0,  72.0),
                (0.34, 24.0, -8.0,  14.0),
                (LC,   *id_ri_rot),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00, *th_la_rot),
                (0.09, -32.0, 16.0, -34.0),
                (0.22,  42.0, 18.0, -42.0),
                (LC,   *id_la_rot),
            ],
            "position": [
                (0.00, *th_la_pos),
                (0.22, 0.08, 0.30, 0.40),
                (LC,   *id_la_pos),
            ],
        },
        "right_leg": make_leg_pts([
            (0.00, *th_rl),
            (0.09, -28.0, 14.0,  8.0, -0.52, -0.90, 0.0),
            (0.22,  32.0, 12.0,  8.0, -0.48,  0.90, 0.0),
            (0.34,  10.0, 14.0,  7.0, -0.52, -0.30, 0.0),
            (LC,   *id_rl),
        ]),
        "left_leg": make_leg_pts([
            (0.00, *th_ll),
            (0.09,  28.0, -18.0, -10.0, 0.48,  0.95, 0.0),
            (0.22, -28.0, -18.0, -10.0, 0.48, -0.95, 0.0),
            (0.34,  -6.0, -18.0,  -9.5, 0.48,  0.20, 0.0),
            (LC,   *id_ll),
        ]),
    }
    anims.append(make_anim("Skill 1 Combo", LC, False, bone_uuids, combo_tracks))
    sample_map["Skill 1 Combo"] = [0.00, 0.09, 0.22, 0.34, LC]

    # =========================================================================
    # 3. SKILL 1 AIR DIVE (`habilidad_1_aerea`) — 0.54s (contacts=[0.10])
    # Breve suspensión cargando lanza arriba -> picado meteórico diagonal 45°
    # =========================================================================
    LA = 0.54
    air_tracks = {
        "low_body": {
            "rotation": [
                (0.00,  -6.0, -24.0, 2.0),
                (0.10,   8.0, -24.0, 3.0),
                (0.22,  24.0, -20.0, 3.0),
                (LA,    26.0, -20.0, 3.0),
            ],
            "position": [
                (0.00, 0.22,  0.40, 0.05),
                (0.10, 0.22,  0.20, 0.00),
                (0.22, 0.22, -0.35,-0.15),
                (LA,   0.22, -0.35,-0.15),
            ],
        },
        "body": {
            "rotation": [
                (0.00, -8.0, 18.0, -2.0),
                (0.10, 18.0, 22.0, -4.0),
                (0.22, 32.0, 16.0, -4.0),
                (LA,   32.0, 16.0, -4.0),
            ],
            "position": [
                (0.00, 0.0, 0.32,  0.00),
                (0.22, 0.0, 0.18, -0.15),
                (LA,   0.0, 0.18, -0.15),
            ],
        },
        "head": {
            "rotation": [
                (0.00,  10.0,  6.0, -1.0),
                (0.10, -16.0,  6.0,  0.0),
                (0.22, -30.0,  6.0,  1.0),
                (LA,   -30.0,  6.0,  1.0),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00, -138.0, -14.0,  22.0),
                (0.10,  -78.0, -14.0,  18.0),
                (0.22,  -66.0, -12.0,  14.0),
                (LA,    -66.0, -12.0,  14.0),
            ],
            "position": [
                (0.00, -0.26, 0.72, -0.15),
                (0.10, -0.20, 0.52, -0.60),
                (0.22, -0.18, 0.42, -0.76),
                (LA,   -0.18, 0.42, -0.76),
            ],
        },
        "right_arm_item": {
            "rotation": [
                (0.00, 62.0, -10.0, 6.0),
                (0.10, 24.0,  -8.0, 4.0),
                (0.22, 16.0,  -6.0, 2.0),
                (LA,   16.0,  -6.0, 2.0),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00, -44.0, 14.0, -46.0),
                (0.10,  28.0, 16.0, -44.0),
                (0.22,  52.0, 16.0, -42.0),
                (LA,    52.0, 16.0, -42.0),
            ],
            "position": [
                (0.00, 0.08, 0.38, -0.25),
                (0.22, 0.06, 0.24,  0.42),
                (LA,   0.06, 0.24,  0.42),
            ],
        },
        "right_leg": make_air_leg_tracks([
            (0.00, -28.0, 12.0,  8.0, -0.45, 0.15, -0.50),
            (0.22, -40.0, 12.0,  8.0, -0.45, 0.10, -0.65),
            (LA,   -40.0, 12.0,  8.0, -0.45, 0.10, -0.65),
        ]),
        "left_leg": make_air_leg_tracks([
            (0.00,  46.0, -16.0, -10.0, 0.45, 0.42, 0.90),
            (0.22,  36.0, -16.0, -10.0, 0.45, 0.30, 0.70),
            (LA,    36.0, -16.0, -10.0, 0.45, 0.30, 0.70),
        ]),
    }
    anims.append(make_anim("Skill 1 Air Dive", LA, False, bone_uuids, air_tracks))
    sample_map["Skill 1 Air Dive"] = [0.00, 0.10, 0.22, 0.38, LA]

    # =========================================================================
    # 4. SKILL 1 AIR IMPACT (`habilidad_1_aerea_impacto`) — 0.42s (contacts=[0.04])
    # Clavado pesado al aterrizar del picado -> retorno fluido a Idle
    # =========================================================================
    LI = 0.42
    imp_tracks = {
        "low_body": {
            "rotation": [
                (0.00, 18.0, -28.0, 5.0),
                (0.08, 20.0, -28.0, 5.0),
                (0.24, 10.0, -22.0, 3.0),
                (LI,   *id_lb_rot),
            ],
            "position": [
                (0.00, 0.24, -3.50, 0.15),
                (0.08, 0.24, -3.80, 0.15),
                (0.24, 0.24, -1.40, 0.12),
                (LI,   *id_lb_pos),
            ],
        },
        "body": {
            "rotation": [
                (0.00, 28.0, 22.0, -5.0),
                (0.08, 32.0, 24.0, -6.0),
                (0.24, 12.0, 10.0, -2.0),
                (LI,   *id_b_rot),
            ],
            "position": [
                (0.00, 0.0, 0.10, -0.20),
                (0.08, 0.0, 0.06, -0.24),
                (LI,   *id_b_pos),
            ],
        },
        "head": {
            "rotation": [
                (0.00, -28.0,  8.0, -1.5),
                (0.08, -32.0,  8.0, -2.0),
                (0.24, -12.0, 14.0, -1.5),
                (LI,   *id_h_rot),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00, -52.0, -14.0, 22.0),
                (0.08, -56.0, -14.0, 26.0),
                (0.24, -46.0, -16.0, 18.0),
                (LI,   *id_ra_rot),
            ],
            "position": [
                (0.00, -0.22, 0.36, -0.58),
                (0.08, -0.24, 0.34, -0.62),
                (LI,   *id_ra_pos),
            ],
        },
        "right_arm_item": {
            "rotation": [
                (0.00, 10.0, -10.0, 4.0),
                (0.08,  6.0, -10.0, 4.0),
                (LI,   *id_ri_rot),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00,  46.0, 16.0, -40.0),
                (0.08,  54.0, 18.0, -46.0),
                (0.24,  28.0, 16.0, -30.0),
                (LI,   *id_la_rot),
            ],
            "position": [
                (0.00, 0.06, 0.24, 0.38),
                (0.08, 0.08, 0.20, 0.44),
                (LI,   *id_la_pos),
            ],
        },
        "right_leg": make_leg_pts([
            (0.00, -40.0, 16.0, 10.0, -0.45, -1.05, 0.0),
            (0.08, -42.0, 16.0, 10.0, -0.45, -1.10, 0.0),
            (0.16, -34.0, 15.0,  9.0, -0.48, -1.20, 0.0),
            (0.24, -22.0, 14.0,  8.0, -0.52, -1.30, 0.0),
            (LI,   *id_rl),
        ]),
        "left_leg": make_leg_pts([
            (0.00, 42.0, -20.0, -12.0, 0.45, 1.10, 0.0),
            (0.08, 44.0, -20.0, -12.0, 0.45, 1.15, 0.0),
            (0.16, 34.0, -19.0, -11.0, 0.47, 1.20, 0.0),
            (0.24, 22.0, -18.0, -10.0, 0.48, 1.25, 0.0),
            (LI,   *id_ll),
        ]),
    }
    anims.append(make_anim("Skill 1 Air Impact", LI, False, bone_uuids, imp_tracks))
    sample_map["Skill 1 Air Impact"] = [0.00, 0.08, 0.16, 0.28, LI]

    return anims, sample_map


def main():
    bbs_model = json.loads(BBS_BBMODEL.read_text(encoding="utf-8"))
    uuids_bbs = javi_mod.collect_bone_uuids(bbs_model["outliner"])
    hab_anims, sample_map = author_javi_bg_hab1(uuids_bbs)
    by_bbs = {a["name"]: a for a in hab_anims}

    specs = [
        ("Skill 1 Rush",       ["habilidad_1_embestida"],      [0.11, 0.28]),
        ("Skill 1 Combo",      ["habilidad_1_combo"],          [0.06, 0.22]),
        ("Skill 1 Air Dive",   ["habilidad_1_aerea"],          [0.10]),
        ("Skill 1 Air Impact", ["habilidad_1_aerea_impacto"],  [0.04]),
    ]

    # 1. Guardar en Javicubito_BBS.bbmodel
    replace_bbs = {s[0] for s in specs}
    m1_bg.upsert_animations(bbs_model, hab_anims, replace_bbs)
    BBS_BBMODEL.write_text(json.dumps(bbs_model, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Actualizado {BBS_BBMODEL.name} ({len(bbs_model['animations'])} animaciones)")

    # 2. Compilar JSONs de runtime en personajes/javi/Skills/Animation/Embestida/*.json
    HAB1_ANIM_DIR.mkdir(parents=True, exist_ok=True)
    replace_r6 = set()
    r6_anim_src = []
    for bbs_name, out_names, contacts in specs:
        anim_bbs = by_bbs[bbs_name]
        clip_json = m1_bg.compile_clip(anim_bbs, contacts, custom_gait=False)
        for out_name in out_names:
            replace_r6.add(out_name)
            r6_anim_src.append((out_name, anim_bbs))
            out_f = HAB1_ANIM_DIR / f"{out_name}.json"
            out_f.write_text(json.dumps(clip_json, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
            print(f"  -> {out_f.name}: len={clip_json['length']}s, loop={clip_json['loop']}, contacts={clip_json['contacts']}, chans={len(clip_json['channels'])}")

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
    sheet_path = SCRATCH_DIR / "javi_hab1_bg_sheet.png"
    old_m1.render_javi_m1_sheet(hab_anims, sample_map, sheet_path)
    print(f"Hoja de contacto guardada: {sheet_path}")


if __name__ == "__main__":
    main()
