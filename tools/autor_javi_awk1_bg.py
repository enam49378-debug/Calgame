# -*- coding: utf-8 -*-
"""
Autor de animaciones estilo TSB Battlegrounds para Habilidad 1 Despierta de Javicubito:
  "Embestida Relámpago (Relámpago Zig-Zag · Triple Blitz)"

Clips generados en personajes/javi/Skills/Animation/Embestida Relámpago/:
  1) awk1_relampago_zigzag.json (1.58s):
       0.00-0.18 carga baja -> 0.18-0.42 Blitz #1 (banca der + estocada) ->
       0.42-0.56 pivote -> 0.56-0.80 Blitz #2 (banca izq + tajo-estocada) ->
       0.80-0.96 carga overdrive -> 0.96-1.24 Blitz #3 + barrido giratorio explosivo ->
       1.24-1.58 frenada y recuperación limpia a guardia.
  2) awk1_relampago_aereo.json (1.05s):
       Variante aérea: 0.00-0.22 suspensión apuntando lanza -> 0.22-0.58 picada diagonal
       meteórica -> 0.58-0.78 clavada en cráter -> 0.78-1.05 salida limpia.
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
AWK1_ANIM_DIR = REPO / "personajes" / "javi" / "Skills" / "Animation" / "Embestida Relámpago"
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


def build_zigzag_ground(bone_uuids):
    """1.58s: Carga -> Blitz #1 -> Pivote -> Blitz #2 -> Carga Overdrive -> Blitz #3 + Barrido 360° -> Guardia."""
    DUR = 1.58
    add, to_tracks = _new_builder()

    # 0.00s: Guardia inicial
    add(0.00, lbr=I0["low_body"]["rotation"], lbp=I0["low_body"]["position"],
        bdr=I0["body"]["rotation"], hdr=I0["head"]["rotation"],
        rar=I0["right_arm"]["rotation"], rap=I0["right_arm"]["position"],
        lar=I0["left_arm"]["rotation"], lap=I0["left_arm"]["position"], spr=G_ITEM)

    # 0.14s: Carga baja relámpago (resorte comprimido)
    add(0.14, lbr=(26.0, -24.0, -4.0), lbp=(0.0, -3.20, -0.25), bdr=(18.0, -16.0, -3.0), hdr=(-30.0, 32.0, 3.0),
        rar=(-34.0, -10.0, 24.0), rap=(-0.22, 0.34, 0.30), lar=(-56.0, 12.0, -16.0), lap=(0.12, 0.32, -0.95),
        spr=(-24.0, -8.0, 0.0),
        rl=(50.0, 10.0, 7.0, -0.50, 2.55, 0.0), ll=(-56.0, -12.0, -7.5, 0.48, -2.75, 0.0))

    # 0.22s -> 0.38s: BLITZ #1 — Dardo eléctrico con banca a la derecha y lanza recta al frente!
    for tb, ls in ((0.22, 1.0), (0.38, -0.8)):
        add(tb, lbr=(30.0, 18.0, 10.0), lbp=(0.12, -1.10, 0.35), bdr=(16.0, 16.0, 8.0), hdr=(-36.0, -26.0, -6.0),
            rar=(-88.0, -12.0, 16.0), rap=(-0.22, 0.50, -1.15), lar=(56.0, 12.0, -26.0), lap=(-0.06, 0.38, 0.90),
            spr=(-6.0, -8.0, 0.0),
            rl=(-56.0 * ls, 10.0, 6.0, -0.50, -2.55 * ls, 0.0), ll=(58.0 * ls, -10.0, -6.5, 0.50, 2.65 * ls, 0.0))

    # 0.50s: Pivote rápido — planta pie y tuerce el torso para disparar Blitz #2!
    add(0.50, lbr=(22.0, 28.0, -6.0), lbp=(-0.10, -2.75, -0.15), bdr=(16.0, 22.0, -5.0), hdr=(-24.0, -38.0, 4.0),
        rar=(-52.0, 14.0, 28.0), rap=(-0.18, 0.38, -0.25), lar=(-62.0, 16.0, 12.0), lap=(0.14, 0.40, -0.85),
        spr=(-18.0, 14.0, 0.0),
        rl=(-46.0, 12.0, 7.5, -0.52, -2.30, 0.0), ll=(48.0, -12.0, -7.5, 0.48, 2.40, 0.0))

    # 0.60s -> 0.76s: BLITZ #2 — Dardo eléctrico con banca a la izquierda y tajo-estocada!
    for tb, ls in ((0.60, -1.0), (0.76, 0.8)):
        add(tb, lbr=(32.0, -20.0, -12.0), lbp=(-0.14, -1.05, 0.35), bdr=(16.0, -18.0, -9.0), hdr=(-38.0, 28.0, 7.0),
            rar=(-92.0, -8.0, 18.0), rap=(-0.22, 0.52, -1.18), lar=(62.0, 10.0, -28.0), lap=(-0.08, 0.38, 0.98),
            spr=(-4.0, -10.0, 0.0),
            rl=(-58.0 * ls, 10.0, 6.0, -0.50, -2.60 * ls, 0.0), ll=(58.0 * ls, -10.0, -6.5, 0.50, 2.60 * ls, 0.0))

    # 0.90s: Carga Overdrive profunda antes del Blitz #3 final!
    add(0.90, lbr=(32.0, -30.0, -4.0), lbp=(0.0, -3.65, -0.20), bdr=(22.0, -20.0, -3.0), hdr=(-36.0, 40.0, 3.0),
        rar=(-30.0, -12.0, 28.0), rap=(-0.22, 0.30, 0.45), lar=(-64.0, 14.0, -18.0), lap=(0.12, 0.28, -1.10),
        spr=(-26.0, -8.0, 0.0),
        rl=(56.0, 10.0, 7.0, -0.50, 2.75, 0.0), ll=(-62.0, -12.0, -7.5, 0.48, -2.90, 0.0))

    # 0.98s -> 1.14s: BLITZ #3 OVERDRIVE — Máxima extensión horizontal perforante!
    add(0.98, lbr=(36.0, 22.0, 11.0), lbp=(0.14, -0.90, 0.45), bdr=(18.0, 18.0, 9.0), hdr=(-40.0, -30.0, -7.0),
        rar=(-96.0, -14.0, 14.0), rap=(-0.24, 0.54, -1.25), lar=(68.0, 14.0, -30.0), lap=(-0.08, 0.38, 1.05),
        spr=(-2.0, -8.0, 0.0),
        rl=(-62.0, 10.0, 6.0, -0.50, -2.80, 0.0), ll=(64.0, -10.0, -6.5, 0.50, 2.85, 0.0))

    add(1.14, lbr=(26.0, -10.0, 4.0), lbp=(0.0, -1.45, 0.25), bdr=(14.0, -10.0, 3.0), hdr=(-26.0, 14.0, -3.0),
        rar=(-82.0, 18.0, 26.0), rap=(-0.20, 0.48, -0.95), lar=(-42.0, 12.0, -22.0), lap=(0.10, 0.42, -0.55),
        spr=(10.0, 24.0, 0.0),
        rl=(-38.0, 12.0, 7.0, -0.52, -2.05, 0.0), ll=(42.0, -12.0, -7.5, 0.48, 2.20, 0.0))

    # 1.24s: REMATE BARRIDO EXPLOSIVO — abre el torso con corte amplio rompe-guardia!
    add(1.24, lbr=(12.0, 44.0, -6.0), lbp=(0.0, -2.40, 0.20), bdr=(10.0, 32.0, -4.0), hdr=(-12.0, -52.0, 4.0),
        rar=(-72.0, -36.0, 32.0), rap=(-0.24, 0.46, -0.90), lar=(36.0, 14.0, -34.0), lap=(-0.04, 0.38, 0.65),
        spr=(14.0, -28.0, 0.0),
        rl=(44.0, 14.0, 8.0, -0.52, 2.30, 0.0), ll=(-48.0, -14.0, -8.0, 0.48, -2.50, 0.0))

    # 1.38s: Frenada limpia con rebote elástico
    add(1.38, lbr=(8.0, 12.0, -2.0), lbp=(0.10, -1.35, 0.10), bdr=(6.0, 8.0, -1.0), hdr=(-6.0, -14.0, 1.0),
        rar=(-52.0, -16.0, 20.0), rap=(-0.18, 0.44, -0.65), lar=(10.0, 12.0, -24.0), lap=(0.02, 0.40, 0.15),
        spr=(10.0, -12.0, 0.0),
        rl=(-18.0, 14.0, 7.0, -0.54, -1.55, 0.0), ll=(18.0, -16.0, -8.5, 0.48, 1.55, 0.0))

    # 1.58s: Guardia despierta lista para continuar combo
    add(DUR, lbr=I0["low_body"]["rotation"], lbp=I0["low_body"]["position"],
        bdr=I0["body"]["rotation"], hdr=I0["head"]["rotation"],
        rar=I0["right_arm"]["rotation"], rap=I0["right_arm"]["position"],
        lar=I0["left_arm"]["rotation"], lap=I0["left_arm"]["position"], spr=G_ITEM)

    return javi_mod.make_bb_anim("Awk1 Relampago ZigZag", DUR, False, bone_uuids, to_tracks(DUR))


def build_aerial_dive(bone_uuids):
    """1.05s: Variante aérea — suspensión apuntando lanza -> picada diagonal -> impacto cráter -> guardia."""
    DUR = 1.05
    add, to_tracks = _new_builder()

    # 0.00s -> 0.20s: Suspensión aérea cargando la lanza hacia abajo-frente
    add(0.00, lbr=(-12.0, -26.0, 4.0), lbp=(0.0, 0.50, 0.0), bdr=(-10.0, -18.0, 4.0), hdr=(18.0, 30.0, -3.0),
        rar=(-132.0, -14.0, 22.0), rap=(-0.22, 0.62, -0.25), lar=(-64.0, 14.0, -18.0), lap=(0.12, 0.52, -1.10),
        spr=(18.0, -8.0, 0.0),
        rl=(-28.0, 12.0, 7.0, -0.52, -1.65, 0.0), ll=(24.0, -14.0, -8.0, 0.48, 1.45, 0.0))

    add(0.20, lbr=(-18.0, -34.0, 6.0), lbp=(0.0, 0.85, -0.15), bdr=(-14.0, -24.0, 6.0), hdr=(24.0, 38.0, -4.0),
        rar=(-146.0, -16.0, 24.0), rap=(-0.24, 0.68, -0.15), lar=(-72.0, 16.0, -14.0), lap=(0.14, 0.56, -1.25),
        spr=(22.0, -8.0, 0.0),
        rl=(-36.0, 12.0, 7.5, -0.52, -1.95, 0.0), ll=(32.0, -14.0, -8.5, 0.48, 1.85, 0.0))

    # 0.30s -> 0.54s: PICADA METEÓRICA DIAGONAL — cuerpo aerodinámico lanza por delante!
    for tp in (0.30, 0.54):
        add(tp, lbr=(38.0, 16.0, 6.0), lbp=(0.0, -0.45, 0.40), bdr=(22.0, 14.0, 4.0), hdr=(-30.0, -22.0, -4.0),
            rar=(-108.0, -10.0, 14.0), rap=(-0.22, 0.54, -1.15), lar=(64.0, 12.0, -28.0), lap=(-0.08, 0.40, 1.00),
            spr=(8.0, -8.0, 0.0),
            rl=(46.0, 10.0, 6.5, -0.50, 2.25, 0.0), ll=(-32.0, -12.0, -7.0, 0.48, -1.75, 0.0))

    # 0.62s -> 0.76s: IMPACTO CRÁTER — clava la lanza al suelo con flexión pesada!
    for ti in (0.62, 0.76):
        add(ti, lbr=(26.0, 20.0, 4.0), lbp=(0.0, -3.55, 0.25), bdr=(22.0, 16.0, 3.0), hdr=(-20.0, -26.0, -3.0),
            rar=(-42.0, -8.0, 18.0), rap=(-0.20, 0.36, -0.55), lar=(36.0, 10.0, -28.0), lap=(-0.04, 0.34, 0.65),
            spr=(34.0, -6.0, 0.0),
            rl=(52.0, 12.0, 8.0, -0.50, 2.65, 0.0), ll=(-58.0, -14.0, -8.5, 0.48, -2.85, 0.0))

    # 1.05s: Arranca la lanza y vuelve a guardia despierta
    add(DUR, lbr=I0["low_body"]["rotation"], lbp=I0["low_body"]["position"],
        bdr=I0["body"]["rotation"], hdr=I0["head"]["rotation"],
        rar=I0["right_arm"]["rotation"], rap=I0["right_arm"]["position"],
        lar=I0["left_arm"]["rotation"], lap=I0["left_arm"]["position"], spr=G_ITEM)

    return javi_mod.make_bb_anim("Awk1 Relampago Aereo", DUR, False, bone_uuids, to_tracks(DUR))


def main():
    bbs_model = json.loads(BBS_BBMODEL.read_text(encoding="utf-8"))
    uuids_bbs = javi_mod.collect_bone_uuids(bbs_model["outliner"])

    specs = [
        (build_zigzag_ground(uuids_bbs), "awk1_relampago_zigzag", [0.14, 0.22, 0.60, 0.98, 1.24], [0.14, 0.28, 0.66, 1.02, 1.24]),
        (build_aerial_dive(uuids_bbs), "awk1_relampago_aereo", [0.20, 0.36, 0.62], [0.20, 0.42, 0.66, 1.00]),
    ]
    bbs_anims = [s[0] for s in specs]
    m1_bg.upsert_animations(bbs_model, bbs_anims, {a["name"] for a in bbs_anims})
    BBS_BBMODEL.write_text(json.dumps(bbs_model, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Actualizado {BBS_BBMODEL.name} ({len(bbs_model['animations'])} animaciones)")

    AWK1_ANIM_DIR.mkdir(parents=True, exist_ok=True)
    for anim_bbs, clip_name, contacts, _ in specs:
        clip_json = m1_bg.compile_clip(anim_bbs, contacts, custom_gait=False)
        out_f = AWK1_ANIM_DIR / f"{clip_name}.json"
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
    sheet_path = SCRATCH_DIR / "javi_awk1_bg_sheet.png"
    sample_map = {anim_bbs["name"]: times for anim_bbs, _, _, times in specs}
    old_m1.render_javi_m1_sheet(bbs_anims, sample_map, sheet_path)
    print(f"Hoja de contacto guardada: {sheet_path}")


if __name__ == "__main__":
    main()
