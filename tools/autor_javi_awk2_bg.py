# -*- coding: utf-8 -*-
"""
Autor de animaciones estilo TSB Battlegrounds para Habilidad 2 Despierta de Javicubito:
  "Ejército de Lanzas" (Salto al cielo -> Apuntado táctico -> Lluvia de lanzas -> Caída con cráter)

Clips generados en personajes/javi/Skills/Animation/Cadena de Lanza/:
  1) awk2_ejercito_salto.json  (0.70s): Agachada explosiva -> salto alto al cielo -> abre brazos invocando ejército.
  2) awk2_ejercito_lanzar.json (1.35s): Pose aérea apuntando con lanza en alto -> latigazo violento lanzando ->
                                        contempla la lluvia -> se recoge listo para caer.
  3) awk2_ejercito_caida.json  (1.10s): Picada meteórica vertical -> impacto brutal clavando lanza en cráter ->
                                        se incorpora a guardia despierta.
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
AWK2_ANIM_DIR = REPO / "personajes" / "javi" / "Skills" / "Animation" / "Cadena de Lanza"
BBS_BBMODEL = m1_bg.BBS_BBMODEL
R6_BBMODEL = m1_bg.R6_BBMODEL
BASE_BBMODEL = m1_bg.BASE_BBMODEL
SCRATCH_DIR = m1_bg.SCRATCH_DIR
make_leg_pts = m1_bg.make_leg_pts

I0 = {
    "low_body": {"rotation": (3.0, -20.0, 2.5), "position": (0.25, 0.52, 0.10)},
    "body": {"rotation": (-2.5, 5.0, 1.5)},
    "head": {"rotation": (-2.0, 15.0, -1.5)},
    "right_arm": {"rotation": (-44.0, -18.0, 14.0), "position": (-0.18, 0.45, -0.60)},
    "left_arm": {"rotation": (22.0, 16.0, -24.0), "position": (0.0, 0.40, 0.30)},
}
G_ITEM = (8.0, -10.0, 0.0)


def _new_builder():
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

    def to_tracks(dur):
        return {
            "low_anchor": {
                "position": [(0.0, 0.0, 0.0, 0.0), (dur, 0.0, 0.0, 0.0)],
                "rotation": [(0.0, 0.0, 0.0, 0.0), (dur, 0.0, 0.0, 0.0)],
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

    return add, to_tracks


def build_sky_leap(bone_uuids):
    """0.70s: Agachada explosiva -> ascenso al cielo -> pose flotante invocando el ejército de lanzas."""
    DUR = 0.70
    add, to_tracks = _new_builder()

    add(0.00, lbr=I0["low_body"]["rotation"], lbp=I0["low_body"]["position"],
        bdr=I0["body"]["rotation"], hdr=I0["head"]["rotation"],
        rar=I0["right_arm"]["rotation"], rap=I0["right_arm"]["position"],
        lar=I0["left_arm"]["rotation"], lap=I0["left_arm"]["position"], spr=G_ITEM)

    # 0.14s: Compresión profunda antes del gran salto al cielo
    add(0.14, lbr=(28.0, -16.0, 0.0), lbp=(0.0, -3.50, 0.20), bdr=(22.0, -12.0, 0.0), hdr=(-26.0, 18.0, 0.0),
        rar=(-36.0, -10.0, 22.0), rap=(-0.22, 0.34, 0.25), lar=(-52.0, 12.0, -18.0), lap=(0.10, 0.32, -0.85),
        spr=(-20.0, -8.0, 0.0),
        rl=(52.0, 10.0, 7.5, -0.50, 2.65, 0.0), ll=(-58.0, -12.0, -8.0, 0.48, -2.85, 0.0))

    # 0.36s: Despegue heroico ascendiendo en el cielo!
    add(0.36, lbr=(-18.0, -12.0, 3.0), lbp=(0.0, 1.15, -0.15), bdr=(-14.0, -10.0, 3.0), hdr=(-12.0, 14.0, -2.0),
        rar=(-140.0, -10.0, 26.0), rap=(-0.22, 0.66, -0.20), lar=(-42.0, 12.0, -44.0), lap=(0.14, 0.50, -0.60),
        spr=(28.0, -8.0, 0.0),
        rl=(-38.0, 10.0, 7.0, -0.52, -1.95, 0.0), ll=(22.0, -12.0, -7.5, 0.48, 1.35, 0.0))

    # 0.70s: Suspensión majestuosa — abre brazo izq apuntando abajo y levanta la lanza invocando el ejército!
    add(DUR, lbr=(-10.0, -28.0, 4.0), lbp=(0.0, 0.80, 0.0), bdr=(-8.0, -20.0, 4.0), hdr=(22.0, 34.0, -3.0),
        rar=(-150.0, -14.0, 24.0), rap=(-0.24, 0.70, -0.15), lar=(-68.0, 16.0, -14.0), lap=(0.14, 0.54, -1.20),
        spr=(22.0, -8.0, 0.0),
        rl=(-28.0, 12.0, 7.0, -0.52, -1.60, 0.0), ll=(24.0, -14.0, -8.0, 0.48, 1.45, 0.0))

    return javi_mod.make_bb_anim("Awk2 Ejercito Salto", DUR, False, bone_uuids, to_tracks(DUR))


def build_army_throw(bone_uuids):
    """1.35s: Apuntando desde el cielo -> latigazo violento lanzando -> sigue la lluvia -> se prepara a caer."""
    DUR = 1.35
    add, to_tracks = _new_builder()

    # 0.00s -> 0.24s: Apuntando majestuoso en el aire (se congela/oscila aquí mientras el jugador elige zona!)
    for ta, dy in ((0.00, 0.80), (0.24, 1.05)):
        add(ta, lbr=(-12.0, -30.0, 4.0), lbp=(0.0, dy, 0.0), bdr=(-10.0, -22.0, 4.0), hdr=(24.0, 36.0, -3.0),
            rar=(-152.0, -14.0, 24.0), rap=(-0.24, 0.70, -0.15), lar=(-70.0, 16.0, -14.0), lap=(0.14, 0.54, -1.22),
            spr=(22.0, -8.0, 0.0),
            rl=(-28.0, 12.0, 7.0, -0.52, -1.60, 0.0), ll=(24.0, -14.0, -8.0, 0.48, 1.45, 0.0))

    # 0.34s: Tensión máxima echando el brazo atrás antes de lanzar!
    add(0.34, lbr=(-22.0, -44.0, 8.0), lbp=(0.0, 1.10, -0.25), bdr=(-16.0, -30.0, 6.0), hdr=(28.0, 48.0, -5.0),
        rar=(-166.0, -18.0, 28.0), rap=(-0.26, 0.74, -0.05), lar=(-76.0, 18.0, -10.0), lap=(0.16, 0.58, -1.32),
        spr=(28.0, -8.0, 0.0),
        rl=(-36.0, 12.0, 7.5, -0.52, -1.95, 0.0), ll=(34.0, -14.0, -8.5, 0.48, 1.95, 0.0))

    # 0.46s: LATIGAZO EXPLOSIVO — lanza la lanza líder ordenando caer al ejército!
    add(0.46, lbr=(32.0, 36.0, -6.0), lbp=(0.0, 0.20, 0.55), bdr=(24.0, 28.0, -5.0), hdr=(10.0, -44.0, 4.0),
        rar=(-56.0, -24.0, 14.0), rap=(-0.22, 0.44, -1.15), lar=(56.0, 16.0, -34.0), lap=(-0.06, 0.38, 0.85),
        spr=(-14.0, -8.0, 0.0),
        rl=(34.0, 10.0, 7.0, -0.50, 1.85, 0.0), ll=(-42.0, -12.0, -7.5, 0.48, -2.15, 0.0))

    # 0.78s: Follow-through suspendido en el aire observando caer las lanzas abajo
    add(0.78, lbr=(16.0, 14.0, -2.0), lbp=(0.0, 0.55, 0.25), bdr=(12.0, 10.0, -2.0), hdr=(24.0, -18.0, 2.0),
        rar=(-66.0, -14.0, 20.0), rap=(-0.20, 0.46, -0.90), lar=(30.0, 12.0, -26.0), lap=(-0.02, 0.40, 0.45),
        spr=(4.0, -8.0, 0.0),
        rl=(-16.0, 12.0, 7.0, -0.52, -1.05, 0.0), ll=(20.0, -14.0, -8.0, 0.48, 1.25, 0.0))

    # 1.12s -> 1.35s: SE PREPARA PARA CAER — se encoge en el aire cargando la lanza hacia abajo!
    for tc in (1.12, DUR):
        add(tc, lbr=(-16.0, -24.0, 4.0), lbp=(0.0, 0.90, -0.15), bdr=(-12.0, -18.0, 4.0), hdr=(32.0, 28.0, -3.0),
            rar=(-142.0, -14.0, 22.0), rap=(-0.24, 0.66, -0.18), lar=(-62.0, 14.0, -18.0), lap=(0.12, 0.50, -1.05),
            spr=(20.0, -8.0, 0.0),
            rl=(-48.0, 12.0, 7.5, -0.52, -2.35, 0.0), ll=(42.0, -14.0, -8.5, 0.48, 2.15, 0.0))

    return javi_mod.make_bb_anim("Awk2 Ejercito Lanzar", DUR, False, bone_uuids, to_tracks(DUR))


def build_crater_drop(bone_uuids):
    """1.10s: Picada meteórica vertical -> clavada brutal en el cráter -> se yergue a guardia."""
    DUR = 1.10
    add, to_tracks = _new_builder()

    # 0.00s -> 0.36s: PICADA METEÓRICA — cae como un rayo lanza por delante!
    for tp in (0.00, 0.36):
        add(tp, lbr=(42.0, 16.0, 5.0), lbp=(0.0, -0.35, 0.45), bdr=(24.0, 14.0, 4.0), hdr=(-28.0, -22.0, -3.0),
            rar=(-112.0, -10.0, 14.0), rap=(-0.22, 0.56, -1.18), lar=(68.0, 12.0, -30.0), lap=(-0.08, 0.40, 1.05),
            spr=(10.0, -8.0, 0.0),
            rl=(50.0, 10.0, 6.5, -0.50, 2.40, 0.0), ll=(-36.0, -12.0, -7.0, 0.48, -1.90, 0.0))

    # 0.44s -> 0.72s: IMPACTO CRÁTER — clava la lanza profundamente en el piso con explosión!
    for ti in (0.44, 0.72):
        add(ti, lbr=(28.0, 22.0, 4.0), lbp=(0.0, -3.80, 0.30), bdr=(24.0, 18.0, 3.0), hdr=(-18.0, -28.0, -3.0),
            rar=(-40.0, -8.0, 18.0), rap=(-0.20, 0.34, -0.55), lar=(40.0, 10.0, -30.0), lap=(-0.04, 0.32, 0.72),
            spr=(36.0, -6.0, 0.0),
            rl=(56.0, 12.0, 8.0, -0.50, 2.75, 0.0), ll=(-62.0, -14.0, -8.5, 0.48, -2.95, 0.0))

    # 0.90s: Arranca la lanza del cráter con autoridad
    add(0.90, lbr=(8.0, -14.0, 1.5), lbp=(0.16, -0.80, 0.10), bdr=(6.0, -10.0, 1.0), hdr=(-6.0, 18.0, -1.0),
        rar=(-62.0, -14.0, 22.0), rap=(-0.20, 0.48, -0.78), lar=(-22.0, 12.0, -20.0), lap=(0.06, 0.44, -0.30),
        spr=(4.0, -10.0, 0.0),
        rl=(-16.0, 14.0, 7.0, -0.54, -1.55, 0.0), ll=(16.0, -16.0, -8.5, 0.48, 1.50, 0.0))

    # 1.10s: Guardia despierta
    add(DUR, lbr=I0["low_body"]["rotation"], lbp=I0["low_body"]["position"],
        bdr=I0["body"]["rotation"], hdr=I0["head"]["rotation"],
        rar=I0["right_arm"]["rotation"], rap=I0["right_arm"]["position"],
        lar=I0["left_arm"]["rotation"], lap=I0["left_arm"]["position"], spr=G_ITEM)

    return javi_mod.make_bb_anim("Awk2 Ejercito Caida", DUR, False, bone_uuids, to_tracks(DUR))


def main():
    bbs_model = json.loads(BBS_BBMODEL.read_text(encoding="utf-8"))
    uuids_bbs = javi_mod.collect_bone_uuids(bbs_model["outliner"])

    specs = [
        (build_sky_leap(uuids_bbs), "awk2_ejercito_salto", [0.14, 0.36, 0.70], [0.14, 0.36, 0.70]),
        (build_army_throw(uuids_bbs), "awk2_ejercito_lanzar", [0.24, 0.46, 1.12], [0.24, 0.46, 0.78, 1.12]),
        (build_crater_drop(uuids_bbs), "awk2_ejercito_caida", [0.20, 0.44, 0.90], [0.20, 0.44, 0.90, 1.08]),
    ]
    bbs_anims = [s[0] for s in specs]
    m1_bg.upsert_animations(bbs_model, bbs_anims, {a["name"] for a in bbs_anims})
    BBS_BBMODEL.write_text(json.dumps(bbs_model, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Actualizado {BBS_BBMODEL.name} ({len(bbs_model['animations'])} animaciones)")

    AWK2_ANIM_DIR.mkdir(parents=True, exist_ok=True)
    for anim_bbs, clip_name, contacts, _ in specs:
        clip_json = m1_bg.compile_clip(anim_bbs, contacts, custom_gait=False)
        out_f = AWK2_ANIM_DIR / f"{clip_name}.json"
        out_f.write_text(json.dumps(clip_json, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"  -> {out_f.name}: len={clip_json['length']}s, samples={len(clip_json['samples'])}")

    r6_names = {s[1] for s in specs}
    for r6_path in (R6_BBMODEL, BASE_BBMODEL):
        if not r6_path.exists():
            continue
        r6_data = json.loads(r6_path.read_text(encoding="utf-8"))
        r6_uuids = m1_bg.collect_r6_uuids(r6_data.get("outliner", []))
        r6_anims = [m1_bg.frame_to_r6_bb_anim(clip_name, anim_bbs, r6_uuids) for anim_bbs, clip_name, _, _ in specs]
        m1_bg.upsert_animations(r6_data, r6_anims, r6_names)
        r6_path.write_text(json.dumps(r6_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Actualizado {r6_path.name} ({len(r6_data['animations'])} animaciones)")

    SCRATCH_DIR.mkdir(parents=True, exist_ok=True)
    sheet_path = SCRATCH_DIR / "javi_awk2_bg_sheet.png"
    sample_map = {anim_bbs["name"]: times for anim_bbs, _, _, times in specs}
    old_m1.render_javi_m1_sheet(bbs_anims, sample_map, sheet_path)
    print(f"Hoja de contacto guardada: {sheet_path}")


if __name__ == "__main__":
    main()
