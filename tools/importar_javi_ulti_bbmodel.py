# -*- coding: utf-8 -*-
"""
Importa las 5 animaciones editadas manualmente en Blockbench desde:
  blockbench/Javicubito/Javicubito_Ulti_Editar.bbmodel

Uso:
  python tools/importar_javi_ulti_bbmodel.py

Qué hace:
  1. Compila ulti_intro, ulti_correr, ulti_impulso, ulti_cansado y ulti_serio
     a personajes/javi/Skills/Ulti/Animation/*.json.
  2. Sincroniza las animaciones en Javicubito_BBS.bbmodel, Javicubito-R6.bbmodel y Javicubito.bbmodel.
  3. Ejecuta tools/actualizar_personajes.py para regenerar js/animations.js.
"""
import json
import subprocess
import sys
from pathlib import Path

TOOLS_DIR = Path(__file__).resolve().parent
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

import autor_javi_m1_bg as m1_bg

REPO = TOOLS_DIR.parent
SRC_BBMODEL = REPO / "blockbench" / "Javicubito" / "Javicubito_Ulti_Editar.bbmodel"
ULTI_ANIM_DIR = REPO / "personajes" / "javi" / "Skills" / "Ulti" / "Animation"

TARGET_CLIPS = ("ulti_intro", "ulti_correr", "ulti_impulso", "ulti_cansado", "ulti_serio")


def editar_a_juego(anim):
    """El _Ulti_Editar.bbmodel tiene los ejes espejados respecto al juego/BBS
    (ahí X negativo = inclinarse adelante). Pasa a la convención del juego:
    rotación (x,y,z)->(-x,-y,z) y posición (x,y,z)->(-x,y,z)."""
    anim = json.loads(json.dumps(anim))
    for ani in anim.get("animators", {}).values():
        for kf in ani.get("keyframes", []):
            if kf.get("channel") not in ("rotation", "position"):
                continue
            for dp in kf.get("data_points", []):
                vals = {k: float(dp.get(k, 0) or 0) for k in ("x", "y", "z")}
                dp["x"] = -vals["x"]
                dp["y"] = -vals["y"] if kf["channel"] == "rotation" else vals["y"]
                dp["z"] = vals["z"]
    return anim


def main():
    if not SRC_BBMODEL.exists():
        raise SystemExit(f"No se encontró {SRC_BBMODEL}")

    data = json.loads(SRC_BBMODEL.read_text(encoding="utf-8"))
    by_name = {a.get("name"): a for a in data.get("animations", [])}

    ULTI_ANIM_DIR.mkdir(parents=True, exist_ok=True)
    imported = []
    for name in TARGET_CLIPS:
        anim = by_name.get(name)
        if not anim:
            print(f"AVISO: falta la animación '{name}' en {SRC_BBMODEL.name}")
            continue
        anim = editar_a_juego(anim)
        clip_json = m1_bg.compile_clip(anim, [], custom_gait=False)
        out_f = ULTI_ANIM_DIR / f"{name}.json"
        out_f.write_text(json.dumps(clip_json, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"  -> {out_f.name}: len={clip_json['length']}s, loop={clip_json.get('loop')}, samples={len(clip_json['samples'])}")
        if name == "ulti_intro":
            (ULTI_ANIM_DIR / "cinematica_ulti.json").write_text(
                json.dumps(clip_json, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
            )
        imported.append((name, anim))

    if not imported:
        raise SystemExit("No se importó ninguna animación.")

    # Sincroniza también en los modelos maestros R6
    r6_names = {n for n, _ in imported}
    for r6_path in (m1_bg.R6_BBMODEL, m1_bg.BASE_BBMODEL):
        if not r6_path.exists():
            continue
        r6_data = json.loads(r6_path.read_text(encoding="utf-8"))
        r6_uuids = m1_bg.collect_r6_uuids(r6_data.get("outliner", []))
        r6_anims = [m1_bg.frame_to_r6_bb_anim(n, a, r6_uuids) for n, a in imported]
        m1_bg.upsert_animations(r6_data, r6_anims, r6_names)
        r6_path.write_text(json.dumps(r6_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Sincronizado {r6_path.name}")

    subprocess.run([sys.executable, str(TOOLS_DIR / "actualizar_personajes.py")], check=True)
    print("Listo: animaciones del Ulti actualizadas en el juego.")


if __name__ == "__main__":
    main()
