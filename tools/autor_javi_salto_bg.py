# -*- coding: utf-8 -*-
"""
Autor de animaciones de Salto, Caída y Aterrizajes estilo Roblox Battlegrounds
para Javicubito ("Lancero Cúbico").
  - Cero squash/stretch cartoon (`scale = 1.0` uniforme en todos los huesos).
  - `salto` (0.68s, fullJump=True): impulso resorte -> rodilla anime en ápice (0.36s) -> empalme con caída.
  - `caida` (0.60s, loop=True): planeo aéreo vivo sin congelarse en caídas largas.
  - `aterrizaje` (0.26s): amortiguación atlética rápida + retorno limpio a `idle` / `correr`.
  - `aterrizaje_duro` (0.50s, contacts=[0.06]): superhero landing profundo tras caer de alturas.

Actualiza simultáneamente:
  1) personajes/javi/Animation/{salto,caida,aterrizaje,aterrizaje_duro}.json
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
ANIM_DIR = REPO / "personajes" / "javi" / "Animation"
BBS_BBMODEL = m1_bg.BBS_BBMODEL
R6_BBMODEL = m1_bg.R6_BBMODEL
BASE_BBMODEL = m1_bg.BASE_BBMODEL
SCRATCH_DIR = m1_bg.SCRATCH_DIR
make_leg_pts = m1_bg.make_leg_pts


def make_air_leg_tracks(pts):
    """Pistas de pierna en el aire sin `leg_py_for_clearance`, manteniendo la cadera unida al torso."""
    rot_pts = [(t, rx, ry, rz) for (t, rx, ry, rz, px, py, pz) in pts]
    pos_pts = [(t, px, py, pz) for (t, rx, ry, rz, px, py, pz) in pts]
    return {"rotation": rot_pts, "position": pos_pts}


def author_javi_bg_jumps(bone_uuids):
    """Genera los 4 clips Battlegrounds de salto, caída y aterrizajes."""
    make_anim = javi_mod.make_bb_anim
    anims = []
    sample_map = {}

    # Pose final compartida con Idle (`autor_javi_mov_bg.py`)
    idle_lb_rot = (3.0, -20.0, 2.5)
    idle_lb_pos = (0.25, 0.52, 0.10)
    idle_b_rot = (-2.5, 5.0, 1.5)
    idle_b_pos = (0.0, 0.38, 0.0)
    idle_h_rot = (-2.0, 15.0, -1.5)
    idle_ra_rot = (-44.0, -18.0, 14.0)
    idle_ra_pos = (-0.18, 0.45, -0.60)
    idle_ri_rot = (8.0, -10.0, 0.0)
    idle_la_rot = (22.0, 16.0, -24.0)
    idle_la_pos = (0.0, 0.40, 0.30)

    # Pose compartida entre fin de Jump (0.62s) y ciclo de Fall (0.00s <-> 0.60s)
    # Cadera + muslos unidos (`py <= 0.35`), brazos abiertos hacia AFUERA (cero cruce al pecho)
    fall0_lb_rot = (6.0, -20.0, 2.0)
    fall0_lb_pos = (0.22, 0.10, 0.05)
    fall0_b_rot = (10.0, 10.0, -1.5)
    fall0_b_pos = (0.0, 0.28, 0.0)
    fall0_h_rot = (-8.0, 12.0, -1.0)
    fall0_ra_rot = (-38.0, -16.0, 22.0)
    fall0_ra_pos = (-0.18, 0.38, -0.45)
    fall0_ri_rot = (14.0, -10.0, 4.0)
    fall0_la_rot = (-14.0, 14.0, -46.0)
    fall0_la_pos = (0.06, 0.38, -0.15)
    # (t, rx, ry, rz, px, py, pz) en hueso leg
    fall0_rl = (-22.0, 14.0, 8.0, -0.45, 0.05, -0.45)
    fall0_ll = (34.0, -16.0, -10.0, 0.45, 0.35, 0.70)

    # =========================================================================
    # 1. JUMP (`salto`) — 0.62s (fullJump=True, once)
    # Despegue limpio al aire (sin agache hundido en t=0) -> rodilla arriba en ápice -> caída
    # =========================================================================
    LJ = 0.62
    jump_tracks = {
        "low_body": {
            "rotation": [
                (0.00,  4.0, -22.0, 2.0),
                (0.16, -4.0, -24.0, 3.0),
                (0.34,  3.0, -20.0, 2.0),
                (LJ,   *fall0_lb_rot),
            ],
            "position": [
                (0.00, 0.22, -0.25, 0.10),
                (0.16, 0.22,  0.45, 0.05),
                (0.34, 0.22,  0.65, 0.00),
                (LJ,   *fall0_lb_pos),
            ],
        },
        "body": {
            "rotation": [
                (0.00,  8.0, 12.0, -2.0),
                (0.16,  6.0, 16.0, -3.0),
                (0.34,  7.0, 12.0, -2.0),
                (LJ,   *fall0_b_rot),
            ],
            "position": [
                (0.00, 0.0, 0.30, -0.05),
                (0.24, 0.0, 0.32, -0.03),
                (LJ,   *fall0_b_pos),
            ],
        },
        "head": {
            "rotation": [
                (0.00, -10.0, 10.0, -1.0),
                (0.16, -12.0,  8.0,  0.0),
                (0.34,  -4.0, 10.0, -1.0),
                (LJ,    *fall0_h_rot),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00,  -30.0, -16.0, 22.0),
                (0.16,  -28.0, -18.0, 28.0),
                (0.34,  -36.0, -18.0, 24.0),
                (LJ,    *fall0_ra_rot),
            ],
            "position": [
                (0.00, -0.18, 0.36, -0.38),
                (0.16, -0.22, 0.36, -0.32),
                (0.34, -0.20, 0.38, -0.40),
                (LJ,   *fall0_ra_pos),
            ],
        },
        "right_arm_item": {
            "rotation": [
                (0.00,  8.0, -12.0, 4.0),
                (0.16,  4.0, -12.0, 6.0),
                (0.34, 12.0, -10.0, 6.0),
                (LJ,   *fall0_ri_rot),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00, -48.0, 14.0, -34.0),
                (0.16, -78.0, 12.0, -42.0),
                (0.34, -34.0, 14.0, -48.0),
                (LJ,   *fall0_la_rot),
            ],
            "position": [
                (0.00, 0.04, 0.36, -0.25),
                (0.16, 0.08, 0.42, -0.38),
                (0.34, 0.06, 0.40, -0.22),
                (LJ,   *fall0_la_pos),
            ],
        },
        "right_leg": make_air_leg_tracks([
            (0.00, -24.0, 12.0,  6.0, -0.45,  0.00, -0.45),
            (0.16, -32.0, 12.0,  8.0, -0.45,  0.10, -0.55),
            (0.34, -26.0, 12.0,  8.0, -0.45,  0.10, -0.50),
            (LJ,   *fall0_rl),
        ]),
        "left_leg": make_air_leg_tracks([
            (0.00,  32.0, -14.0, -8.0, 0.45,  0.25,  0.65),
            (0.16,  46.0, -14.0,-10.0, 0.45,  0.45,  0.90),
            (0.34,  40.0, -16.0,-10.0, 0.45,  0.40,  0.80),
            (LJ,   *fall0_ll),
        ]),
    }
    anims.append(make_anim("Jump", LJ, False, bone_uuids, jump_tracks))
    sample_map["Jump"] = [0.00, 0.16, 0.34, 0.48, LJ]

    # =========================================================================
    # 2. FALL (`caida`) — 0.60s loop (suspensión aérea limpia y viva)
    # =========================================================================
    LF = 0.60
    fall_tracks = {
        "low_body": {
            "rotation": [
                (0.00, *fall0_lb_rot),
                (0.30,  9.0, -22.0, 3.0),
                (LF,   *fall0_lb_rot),
            ],
            "position": [
                (0.00, *fall0_lb_pos),
                (0.30, 0.24, 0.30, 0.08),
                (LF,   *fall0_lb_pos),
            ],
        },
        "body": {
            "rotation": [
                (0.00, *fall0_b_rot),
                (0.30, 14.0, 12.0, -2.5),
                (LF,   *fall0_b_rot),
            ],
            "position": [
                (0.00, *fall0_b_pos),
                (0.30, 0.0, 0.24, -0.04),
                (LF,   *fall0_b_pos),
            ],
        },
        "head": {
            "rotation": [
                (0.00, *fall0_h_rot),
                (0.30, -11.0, 14.0, -1.5),
                (LF,   *fall0_h_rot),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00, *fall0_ra_rot),
                (0.30, -34.0, -16.0, 30.0),
                (LF,   *fall0_ra_rot),
            ],
            "position": [
                (0.00, *fall0_ra_pos),
                (0.30, -0.20, 0.40, -0.42),
                (LF,   *fall0_ra_pos),
            ],
        },
        "right_arm_item": {
            "rotation": [
                (0.00, *fall0_ri_rot),
                (0.30, 18.0, -12.0, 6.0),
                (LF,   *fall0_ri_rot),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00, *fall0_la_rot),
                (0.30, -20.0, 14.0, -56.0),
                (LF,   *fall0_la_rot),
            ],
            "position": [
                (0.00, *fall0_la_pos),
                (0.30, 0.08, 0.40, -0.18),
                (LF,   *fall0_la_pos),
            ],
        },
        "right_leg": make_air_leg_tracks([
            (0.00, *fall0_rl),
            (0.30, -28.0, 14.0, 10.0, -0.45, 0.12, -0.55),
            (LF,   *fall0_rl),
        ]),
        "left_leg": make_air_leg_tracks([
            (0.00, *fall0_ll),
            (0.30,  42.0, -16.0, -12.0, 0.45, 0.42, 0.85),
            (LF,   *fall0_ll),
        ]),
    }
    anims.append(make_anim("Fall", LF, True, bone_uuids, fall_tracks))
    sample_map["Fall"] = [0.00, 0.15, 0.30, 0.45, LF]

    # =========================================================================
    # 3. LAND (`aterrizaje`) — 0.24s (once)
    # Compresión atlética veloz al tocar suelo + subida directa a `Idle`
    # =========================================================================
    LL = 0.24
    land_tracks = {
        "low_body": {
            "rotation": [
                (0.00, 10.0, -22.0, 3.0),
                (0.08, 15.0, -24.0, 3.5),
                (0.16,  8.0, -21.0, 3.0),
                (LL,   *idle_lb_rot),
            ],
            "position": [
                (0.00, 0.22, -1.45, 0.14),
                (0.08, 0.24, -1.95, 0.12),
                (0.16, 0.24, -0.60, 0.11),
                (LL,   *idle_lb_pos),
            ],
        },
        "body": {
            "rotation": [
                (0.00, 14.0, 12.0, -2.5),
                (0.08, 20.0, 10.0, -2.0),
                (0.16,  8.0,  7.0, -0.5),
                (LL,   *idle_b_rot),
            ],
            "position": [
                (0.00, 0.0, 0.24, -0.04),
                (0.08, 0.0, 0.20, -0.06),
                (LL,   *idle_b_pos),
            ],
        },
        "head": {
            "rotation": [
                (0.00, -12.0, 10.0, -1.0),
                (0.08, -18.0, 12.0, -1.2),
                (LL,   *idle_h_rot),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00, -48.0, -16.0, 20.0),
                (0.08, -52.0, -16.0, 24.0),
                (LL,   *idle_ra_rot),
            ],
            "position": [
                (0.00, -0.20, 0.38, -0.52),
                (0.08, -0.22, 0.36, -0.56),
                (LL,   *idle_ra_pos),
            ],
        },
        "right_arm_item": {
            "rotation": [
                (0.00,  2.0, -10.0, 2.0),
                (0.08, -2.0, -10.0, 4.0),
                (LL,   *idle_ri_rot),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00, 24.0, 16.0, -40.0),
                (0.08, 32.0, 18.0, -48.0),
                (LL,   *idle_la_rot),
            ],
            "position": [
                (0.00, 0.04, 0.34, 0.24),
                (0.08, 0.06, 0.30, 0.30),
                (LL,   *idle_la_pos),
            ],
        },
        "right_leg": make_leg_pts([
            (0.00, -24.0, 14.0, 7.5, -0.50, -0.80, 0.00),
            (0.08, -30.0, 14.0, 8.5, -0.48, -0.95, 0.00),
            (0.16, -20.0, 14.0, 7.0, -0.52, -1.20, 0.00),
            (LL,   -13.0, 14.0, 6.5, -0.55, -1.45, 0.00),
        ]),
        "left_leg": make_leg_pts([
            (0.00,  26.0, -18.0, -11.0, 0.50, 0.90, 0.00),
            (0.08,  34.0, -18.0, -12.0, 0.48, 1.05, 0.00),
            (0.16,  22.0, -18.0, -10.0, 0.48, 1.20, 0.00),
            (LL,    12.0, -18.0,  -9.0, 0.48, 1.35, 0.00),
        ]),
    }
    anims.append(make_anim("Land", LL, False, bone_uuids, land_tracks))
    sample_map["Land"] = [0.00, 0.06, 0.08, 0.16, LL]

    # =========================================================================
    # 4. HARD LAND (`aterrizaje_duro`) — 0.50s (once, contacts=[0.06])
    # Aterrizaje pesado tipo Battlegrounds desde alturas con pausa épica
    # =========================================================================
    LH = 0.50
    hard_tracks = {
        "low_body": {
            "rotation": [
                (0.00, 14.0, -24.0, 4.0),
                (0.07, 18.0, -28.0, 5.0),
                (0.22, 16.0, -26.0, 4.5),
                (0.36, 10.0, -22.0, 3.0),
                (LH,   *idle_lb_rot),
            ],
            "position": [
                (0.00, 0.22, -2.50, 0.15),
                (0.07, 0.25, -4.10, 0.20),
                (0.22, 0.25, -3.70, 0.18),
                (0.36, 0.24, -1.60, 0.14),
                (LH,   *idle_lb_pos),
            ],
        },
        "body": {
            "rotation": [
                (0.00, 22.0, 18.0, -4.0),
                (0.07, 32.0, 22.0, -6.0),
                (0.22, 28.0, 18.0, -5.0),
                (0.36, 12.0, 10.0, -2.0),
                (LH,   *idle_b_rot),
            ],
            "position": [
                (0.00, 0.0, 0.20, -0.10),
                (0.07, 0.0, 0.05, -0.25),
                (0.22, 0.0, 0.10, -0.20),
                (LH,   *idle_b_pos),
            ],
        },
        "head": {
            "rotation": [
                (0.00, -20.0, 10.0, -1.5),
                (0.07, -34.0, 10.0, -2.0),
                (0.22, -30.0, 12.0, -2.0),
                (0.36, -12.0, 14.0, -1.5),
                (LH,   *idle_h_rot),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00,  34.0, -14.0, -34.0),
                (0.07,  48.0, -12.0, -42.0),
                (0.22,  42.0, -12.0, -38.0),
                (0.36, -34.0, -16.0,   4.0),
                (LH,   *idle_ra_rot),
            ],
            "position": [
                (0.00, -0.34, 0.24,  0.30),
                (0.07, -0.44, 0.18,  0.48),
                (0.22, -0.40, 0.20,  0.42),
                (0.36, -0.20, 0.42, -0.45),
                (LH,   *idle_ra_pos),
            ],
        },
        "right_arm_item": {
            "rotation": [
                (0.00, 78.0,  14.0, -20.0),
                (0.07, 72.0,  16.0, -24.0),
                (0.22, 66.0,  14.0, -22.0),
                (0.36, 12.0, -10.0,  -4.0),
                (LH,   *idle_ri_rot),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00, -44.0, 18.0, -32.0),
                (0.07, -64.0, 20.0, -36.0),
                (0.22, -56.0, 18.0, -32.0),
                (0.36,  10.0, 16.0, -26.0),
                (LH,   *idle_la_rot),
            ],
            "position": [
                (0.00, 0.10, 0.25, -0.40),
                (0.07, 0.16, 0.12, -0.60),
                (0.22, 0.14, 0.16, -0.52),
                (LH,   *idle_la_pos),
            ],
        },
        "right_leg": make_leg_pts([
            (0.00, -32.0, 14.0,  8.0, -0.48, -0.95, 0.00),
            (0.07, -44.0, 16.0, 10.0, -0.42, -1.10, 0.00),
            (0.22, -40.0, 16.0, 10.0, -0.45, -1.05, 0.00),
            (0.36, -24.0, 14.0,  8.0, -0.52, -1.30, 0.00),
            (LH,   -13.0, 14.0,  6.5, -0.55, -1.45, 0.00),
        ]),
        "left_leg": make_leg_pts([
            (0.00,  34.0, -18.0, -12.0, 0.48, 1.05, 0.00),
            (0.07,  46.0, -20.0, -12.0, 0.42, 1.15, 0.00),
            (0.22,  42.0, -20.0, -12.0, 0.45, 1.10, 0.00),
            (0.36,  24.0, -18.0, -10.0, 0.48, 1.25, 0.00),
            (LH,    12.0, -18.0,  -9.0, 0.48, 1.35, 0.00),
        ]),
    }
    anims.append(make_anim("Hard Land", LH, False, bone_uuids, hard_tracks))
    sample_map["Hard Land"] = [0.00, 0.07, 0.22, 0.36, LH]

    return anims, sample_map


def main():
    bbs_model = json.loads(BBS_BBMODEL.read_text(encoding="utf-8"))
    uuids_bbs = javi_mod.collect_bone_uuids(bbs_model["outliner"])
    jump_anims, sample_map = author_javi_bg_jumps(uuids_bbs)
    by_bbs = {a["name"]: a for a in jump_anims}

    specs = [
        ("Jump",      ["salto"],           []),
        ("Fall",      ["caida"],           []),
        ("Land",      ["aterrizaje"],      []),
        ("Hard Land", ["aterrizaje_duro"], [0.06]),
    ]

    # 1. Guardar en Javicubito_BBS.bbmodel
    replace_bbs = {s[0] for s in specs}
    m1_bg.upsert_animations(bbs_model, jump_anims, replace_bbs)
    BBS_BBMODEL.write_text(json.dumps(bbs_model, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Actualizado {BBS_BBMODEL.name} ({len(bbs_model['animations'])} animaciones)")

    # 2. Compilar JSONs de runtime en personajes/javi/Animation/*.json
    ANIM_DIR.mkdir(parents=True, exist_ok=True)
    replace_r6 = set()
    r6_anim_src = []
    for bbs_name, out_names, contacts in specs:
        anim_bbs = by_bbs[bbs_name]
        clip_json = m1_bg.compile_clip(anim_bbs, contacts, custom_gait=False)
        if bbs_name == "Jump":
            clip_json["fullJump"] = True
        for out_name in out_names:
            replace_r6.add(out_name)
            r6_anim_src.append((out_name, anim_bbs))
            out_f = ANIM_DIR / f"{out_name}.json"
            out_f.write_text(json.dumps(clip_json, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
            print(f"  -> {out_f.name}: len={clip_json['length']}s, loop={clip_json['loop']}, chans={len(clip_json['channels'])}")

    # 3. Guardar animaciones en modelos base R6 (Javicubito-R6.bbmodel y Javicubito.bbmodel)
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
    sheet_path = SCRATCH_DIR / "javi_salto_bg_sheet.png"
    old_m1.render_javi_m1_sheet(jump_anims, sample_map, sheet_path)
    print(f"Hoja de contacto guardada: {sheet_path}")


if __name__ == "__main__":
    main()
