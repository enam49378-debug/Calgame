# -*- coding: utf-8 -*-
"""
Autor de la animación de inicio / guardia del Parry del Dragón (Ranura 4 Despierto de Javicubito):
  Clip: personajes/javi/Skills/Animation/Parry del Dragón/parry_del_dragon_inicio.json (2.00s)

  Coreografía de entrada estilo TSB Battlegrounds:
    - 0.00s - 0.14s: Paso atrás de anticipación recogiendo la lanza a la cadera derecha.
    - 0.14s - 0.30s: Látigo diagonal explosivo — planta el pie delantero firme y cruza la lanza
                     en guardia del Dragón (diagonal de abajo-derecha a arriba-izquierda) con la
                     mano izquierda sujetando el asta y la mirada fija desde abajo.
    - 0.30s - 1.72s: Guardia marcial viva con respiración, cambio de peso sutil y tensión
                     eléctrica esperando el impacto del rival (jamás congelada).
    - 1.72s - 2.00s: Salida serena si nadie atacó, volviendo limpio a guardia de lancero.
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
PARRY_ANIM_DIR = REPO / "personajes" / "javi" / "Skills" / "Animation" / "Parry del Dragón"
BBS_BBMODEL = m1_bg.BBS_BBMODEL
R6_BBMODEL = m1_bg.R6_BBMODEL
BASE_BBMODEL = m1_bg.BASE_BBMODEL
SCRATCH_DIR = m1_bg.SCRATCH_DIR
make_leg_pts = m1_bg.make_leg_pts

DUR = 2.00


def build_parry_intro(bone_uuids):
    i0 = {
        "low_body": {"rotation": (3.0, -20.0, 2.5), "position": (0.25, 0.52, 0.10)},
        "body": {"rotation": (-2.5, 5.0, 1.5)},
        "head": {"rotation": (-2.0, 15.0, -1.5)},
        "right_arm": {"rotation": (-44.0, -18.0, 14.0), "position": (-0.18, 0.45, -0.60)},
        "left_arm": {"rotation": (22.0, 16.0, -24.0), "position": (0.0, 0.40, 0.30)},
    }
    g_item = (8.0, -10.0, 0.0)

    s = {
        "lb_rot": [], "lb_pos": [], "bd_rot": [], "hd_rot": [],
        "ra_rot": [], "ra_pos": [], "la_rot": [], "la_pos": [],
        "sp_rot": [], "rl_pts": [], "ll_pts": [],
    }

    def add(
        t, *, lbr, lbp, bdr, hdr, rar,
        rap=(-0.18, 0.45, -0.50),
        lar=(20.0, 14.0, -20.0),
        lap=(0.0, 0.40, 0.25),
        spr=(8.0, -10.0, 0.0),
        rl=(-12.5, 14.0, 6.5, -0.55, -1.40, 0.0),
        ll=(11.5, -18.0, -9.0, 0.48, 1.30, 0.0),
    ):
        t = round(float(t), 4)
        s["lb_rot"].append((t, *lbr))
        s["lb_pos"].append((t, *lbp))
        s["bd_rot"].append((t, *bdr))
        s["hd_rot"].append((t, *hdr))
        s["ra_rot"].append((t, *rar))
        s["ra_pos"].append((t, *rap))
        s["la_rot"].append((t, *lar))
        s["la_pos"].append((t, *lap))
        s["sp_rot"].append((t, *spr))
        s["rl_pts"].append((t, *rl))
        s["ll_pts"].append((t, *ll))

    # 0.00s: Inicio desde guardia de lancero
    add(0.00,
        lbr=i0["low_body"]["rotation"], lbp=i0["low_body"]["position"],
        bdr=i0["body"]["rotation"], hdr=i0["head"]["rotation"],
        rar=i0["right_arm"]["rotation"], rap=i0["right_arm"]["position"],
        lar=i0["left_arm"]["rotation"], lap=i0["left_arm"]["position"], spr=g_item)

    # 0.12s: Anticipación — recoge el pie trasero y carga la lanza en diagonal baja atrás
    add(0.12,
        lbr=(10.0, -34.0, -4.0), lbp=(0.0, -1.75, -0.35),
        bdr=(8.0, -22.0, -4.0), hdr=(-8.0, 38.0, 3.0),
        rar=(-32.0, -12.0, 26.0), rap=(-0.22, 0.36, 0.15),
        lar=(-54.0, 18.0, -18.0), lap=(0.12, 0.40, -0.70),
        spr=(-24.0, -10.0, 0.0),
        rl=(-24.0, 14.0, 7.5, -0.54, -1.65, 0.0),
        ll=(34.0, -16.0, -9.0, 0.48, 2.05, 0.0))

    # 0.24s: SNAP EXPLOSIVO DE GUARDIA DRAGÓN!
    # Planta el pie delantero fuerte, cruza la lanza diagonal frente al pecho (abajo-der -> arriba-izq)
    # con mano izquierda sujetando el asta y cabeza baja mirando retador!
    add(0.24,
        lbr=(14.0, 22.0, 4.0), lbp=(0.0, -3.15, 0.35),
        bdr=(12.0, 16.0, 3.0), hdr=(-18.0, -28.0, -4.0),
        rar=(-62.0, -24.0, 20.0), rap=(-0.22, 0.42, -0.78),
        lar=(-88.0, 26.0, 28.0), lap=(0.18, 0.50, -1.10),
        spr=(22.0, 46.0, 18.0),
        rl=(42.0, 14.0, 8.0, -0.52, 2.35, 0.0),
        ll=(-48.0, -14.0, -8.0, 0.48, -2.55, 0.0))

    # 0.36s: Asienta la guardia firme tras el golpe de entrada (overshoot -> settle)
    add(0.36,
        lbr=(11.0, 16.0, 2.5), lbp=(0.0, -2.45, 0.20),
        bdr=(9.0, 12.0, 2.0), hdr=(-14.0, -22.0, -2.5),
        rar=(-56.0, -20.0, 18.0), rap=(-0.20, 0.42, -0.70),
        lar=(-82.0, 24.0, 24.0), lap=(0.16, 0.48, -1.00),
        spr=(18.0, 42.0, 14.0),
        rl=(34.0, 14.0, 7.5, -0.52, 2.05, 0.0),
        ll=(-40.0, -14.0, -7.5, 0.48, -2.20, 0.0))

    # 0.68s -> 1.04s -> 1.40s -> 1.72s: Respiración marcial viva + cambio de peso sutil
    sways = [
        (0.68,  1.0),   # comprime bajo
        (1.04, -0.6),   # respira y eleva un poco la hoja
        (1.40,  0.9),   # vuelve a hundirse listo para contragolpear
        (1.72,  0.2),   # mantiene tensión final
    ]
    for ts, k in sways:
        add(ts,
            lbr=(11.5 + 3.0 * k, 16.0 + 5.0 * k, 2.5 + 1.2 * k),
            lbp=(0.0, -2.45 - 0.55 * k, 0.20 + 0.12 * k),
            bdr=(9.0 + 2.5 * k, 12.0 + 4.0 * k, 2.0 + 1.0 * k),
            hdr=(-14.0 - 3.0 * k, -22.0 - 6.0 * k, -2.5 - 1.0 * k),
            rar=(-56.0 - 4.0 * k, -20.0 - 3.0 * k, 18.0 - 2.0 * k),
            rap=(-0.20, 0.42 - 0.03 * k, -0.70 - 0.06 * k),
            lar=(-82.0 - 4.0 * k, 24.0 + 3.0 * k, 24.0 + 3.0 * k),
            lap=(0.16, 0.48 - 0.03 * k, -1.00 - 0.08 * k),
            spr=(18.0 + 3.5 * k, 42.0 + 4.0 * k, 14.0 + 2.5 * k),
            rl=(34.0 + 6.0 * k, 14.0, 7.5, -0.52, 2.05 + 0.25 * k, 0.0),
            ll=(-40.0 - 6.0 * k, -14.0, -7.5, 0.48, -2.20 - 0.25 * k, 0.0))

    # 2.00s: Salida serena a guardia de lancero si nadie golpeó
    add(DUR,
        lbr=i0["low_body"]["rotation"], lbp=i0["low_body"]["position"],
        bdr=i0["body"]["rotation"], hdr=i0["head"]["rotation"],
        rar=i0["right_arm"]["rotation"], rap=i0["right_arm"]["position"],
        lar=i0["left_arm"]["rotation"], lap=i0["left_arm"]["position"], spr=g_item)

    tracks = {
        "low_anchor": {
            "position": [(0.0, 0.0, 0.0, 0.0), (DUR, 0.0, 0.0, 0.0)],
            "rotation": [(0.0, 0.0, 0.0, 0.0), (DUR, 0.0, 0.0, 0.0)],
        },
        "low_body": {"rotation": s["lb_rot"], "position": s["lb_pos"]},
        "body": {"rotation": s["bd_rot"]},
        "head": {"rotation": s["hd_rot"]},
        "right_arm": {"rotation": s["ra_rot"], "position": s["ra_pos"]},
        "left_arm": {"rotation": s["la_rot"], "position": s["la_pos"]},
        "right_arm_item": {"rotation": s["sp_rot"]},
        "right_leg": make_leg_pts(s["rl_pts"]),
        "left_leg": make_leg_pts(s["ll_pts"]),
    }

    return javi_mod.make_bb_anim("Parry Dragon Inicio TSB", DUR, False, bone_uuids, tracks)


def main():
    bbs_model = json.loads(BBS_BBMODEL.read_text(encoding="utf-8"))
    uuids_bbs = javi_mod.collect_bone_uuids(bbs_model["outliner"])
    anim_bbs = build_parry_intro(uuids_bbs)

    m1_bg.upsert_animations(bbs_model, [anim_bbs], {"Parry Dragon Inicio TSB"})
    BBS_BBMODEL.write_text(json.dumps(bbs_model, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Actualizado {BBS_BBMODEL.name} ({len(bbs_model['animations'])} animaciones)")

    PARRY_ANIM_DIR.mkdir(parents=True, exist_ok=True)
    clip_json = m1_bg.compile_clip(anim_bbs, [0.12, 0.24, 0.68, 1.40], custom_gait=False)
    out_f = PARRY_ANIM_DIR / "parry_del_dragon_inicio.json"
    out_f.write_text(json.dumps(clip_json, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"  -> {out_f.name}: len={clip_json['length']}s, samples={len(clip_json['samples'])}")

    for r6_path in (R6_BBMODEL, BASE_BBMODEL):
        if not r6_path.exists():
            continue
        r6_data = json.loads(r6_path.read_text(encoding="utf-8"))
        r6_uuids = m1_bg.collect_r6_uuids(r6_data.get("outliner", []))
        r6_anim = m1_bg.frame_to_r6_bb_anim("parry_del_dragon_inicio", anim_bbs, r6_uuids)
        m1_bg.upsert_animations(r6_data, [r6_anim], {"parry_del_dragon_inicio"})
        r6_path.write_text(json.dumps(r6_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Actualizado {r6_path.name} ({len(r6_data['animations'])} animaciones)")

    SCRATCH_DIR.mkdir(parents=True, exist_ok=True)
    sheet_path = SCRATCH_DIR / "javi_parry_bg_sheet.png"
    old_m1.render_javi_m1_sheet([anim_bbs], {"Parry Dragon Inicio TSB": [0.12, 0.24, 0.68, 1.40, 1.95]}, sheet_path)
    print(f"Hoja de contacto guardada: {sheet_path}")


if __name__ == "__main__":
    main()
