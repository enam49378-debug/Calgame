#!/usr/bin/env python3
"""Compila las carpetas de emotes (emotes/<nombre>/) en js/emote_list.js y js/emote_clips.js.

Estructura esperada por cada emote en emotes/<nombre>/:
  emote.js        (obligatorio) registra el emote con CF_EMOTE.definir({...})
  animacion.json  (opcional) clip JSON exportado (R6 / BBS / ruta / ojos Jesuluto)
  animacion_2.json (opcional) el clip de la persona 2 en los emotes de dos personas (emote_rapido.py --duo): sale como <clip>_2
  assets/         (opcional) imágenes u otros recursos propios del emote

Uso:
  python tools/actualizar_emotes.py           regenera js/emote_list.js y js/emote_clips.js
  python tools/actualizar_emotes.py --migrar  crea carpetas emotes/<slug>/ desde js/emotes.js y js/emote_clips.js
"""
from __future__ import annotations

import json
import os
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EMOTES_DIR = ROOT / "emotes"
EMOTE_LIST_JS = ROOT / "js" / "emote_list.js"
EMOTE_CLIPS_JS = ROOT / "js" / "emote_clips.js"


def slugify(text: str) -> str:
    norm = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii").lower()
    s = re.sub(r"[^a-z0-9]+", "_", norm).strip("_")
    return s or "emote"


def _read_text(p: Path) -> str:
    return p.read_text(encoding="utf-8").replace("\r\n", "\n")


def _extract_id(code: str, folder_name: str) -> tuple[int, str]:
    m = re.search(r"\bid\s*:\s*(-?\d+)", code)
    eid = int(m.group(1)) if m else 999999
    return (eid, folder_name)


def migrar_legacy():
    """Separa los emotes históricos de js/emotes.js, js/emote_list.js y js/emote_clips.js en carpetas emotes/<slug>/."""
    EMOTES_DIR.mkdir(parents=True, exist_ok=True)
    created = 0

    # 1) Clásicos (0..14) y Jefe Kraken (200..202) desde js/emotes.js
    emotes_src = _read_text(ROOT / "js" / "emotes.js")
    for line in emotes_src.splitlines():
        st = line.strip()
        m = re.match(r"^(\{\s*id:\s*(\d+),\s*n:\s*'([^']+)'.*?\}),?$", st)
        if not m:
            continue
        obj_txt, eid_str, ename = m.group(1), m.group(2), m.group(3)
        slug = slugify(ename)
        edir = EMOTES_DIR / slug
        epath = edir / "emote.js"
        if not epath.exists():
            edir.mkdir(parents=True, exist_ok=True)
            content = (
                f"/* Emote: {ename} · id: {eid_str} */\n"
                f"CF_EMOTE.definir({obj_txt});\n"
            )
            epath.write_text(content, encoding="utf-8", newline="\n")
            created += 1

    # 2) Emotes Blockbench (100..144) desde js/emote_list.js + js/emote_clips.js
    el_path = ROOT / "js" / "emote_list.js"
    ec_path = ROOT / "js" / "emote_clips.js"
    el_txt = _read_text(el_path) if el_path.exists() else ""
    ec_txt = _read_text(ec_path) if ec_path.exists() else ""
    ml = re.search(r"window\.CF_EMOTE_LIST\s*=\s*(\[.*\]);", el_txt, re.S)
    mc = re.search(r"window\.CF_EMOTE_CLIPS\s*=\s*(\{.*\});", ec_txt, re.S)
    if ml:
        items = json.loads(ml.group(1))
        clips = json.loads(mc.group(1)) if mc else {}
        for item in items:
            slug = slugify(item["n"])
            edir = EMOTES_DIR / slug
            edir.mkdir(parents=True, exist_ok=True)
            clip_key = item.get("clip") or f"em_{item['id']}"
            anim_path = edir / "animacion.json"
            if clip_key in clips and not anim_path.exists():
                anim_path.write_text(json.dumps(clips[clip_key], ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
            epath = edir / "emote.js"
            if not epath.exists():
                meta = {
                    "id": item["id"],
                    "n": item["n"],
                    "ico": item.get("ico", "🕺"),
                    "k": item.get("k", 0),
                    "clip": clip_key,
                    "len": item.get("len", 1.5),
                    "loop": item.get("loop", True),
                }
                epath.write_text(
                    f"/* Emote: {item['n']} · id: {item['id']} */\n"
                    f"CF_EMOTE.definir({json.dumps(meta, ensure_ascii=False)});\n",
                    encoding="utf-8",
                    newline="\n",
                )
                created += 1
    print(f"[actualizar_emotes] migrados {created} emotes a {EMOTES_DIR}")


def _write_if_changed(path: Path, text: str):
    old = path.read_text(encoding="utf-8") if path.exists() else None
    if old != text:
        path.write_text(text, encoding="utf-8", newline="")
        print(f"{path.relative_to(ROOT).as_posix()} regenerado")


def _detect_audio_rel(d: Path) -> str | None:
    """Detecta un archivo de canción dentro de emotes/<slug>/assets/ o emotes/<slug>/."""
    exts = (".mp3", ".ogg", ".wav", ".m4a")
    stems = ("cancion", "song", "music", "audio", "sound")
    for base in (d / "assets", d):
        if not base.is_dir():
            continue
        for stem in stems:
            for ext in exts:
                cand = base / f"{stem}{ext}"
                if cand.is_file():
                    return cand.relative_to(ROOT).as_posix()
        # Respaldo: cualquier audio en esa carpeta (tomar el primero alfabéticamente)
        any_aud = sorted(p for p in base.iterdir() if p.is_file() and p.suffix.lower() in exts)
        if any_aud:
            return any_aud[0].relative_to(ROOT).as_posix()
    return None


def generar_todo() -> int:
    if not EMOTES_DIR.is_dir():
        return 0
    carpetas = [
        d for d in EMOTES_DIR.iterdir()
        if d.is_dir() and not d.name.startswith("_") and (d / "emote.js").is_file()
    ]
    registros = []
    clips = {}
    for d in carpetas:
        code = _read_text(d / "emote.js")
        sort_key = _extract_id(code, d.name)
        anim_file = d / "animacion.json"
        if anim_file.is_file():
            clip_data = json.loads(anim_file.read_text(encoding="utf-8"))
            m_clip = re.search(r"""\bclip\s*:\s*['"]([^'"]+)['"]""", code)
            if not m_clip:
                m_clip = re.search(r"""["']clip["']\s*:\s*["']([^"']+)["']""", code)
            clip_name = m_clip.group(1) if m_clip else f"em_{sort_key[0]}"
            clips[clip_name] = clip_data
            anim2 = d / "animacion_2.json"            # emotes de dos personas: el clip de quien se une
            if anim2.is_file():
                clips[f"{clip_name}_2"] = json.loads(anim2.read_text(encoding="utf-8"))
        audio_rel = _detect_audio_rel(d)
        registros.append((sort_key, d.name, code, audio_rel))

    registros.sort(key=lambda r: r[0])

    # Compilar js/emote_list.js con todos los módulos dentro de with(A) igual que js/habilidades.js
    partes = [
        "// GENERADO por tools/actualizar_emotes.py · NO editar a mano\n",
        "// Cada emote vive en emotes/<nombre>/emote.js (con animacion.json y assets/<cancion> opcionales).\n",
        "(window.CF_EMOTE_MODULES = window.CF_EMOTE_MODULES || []).push(function (A) {\n",
        "  with (A) {\n",
        "    let _curEmoteMeta = null;\n",
        "    const CF_EMOTE = { definir(def) { _REG_EMOTE(def, _curEmoteMeta); } };\n",
    ]
    for _, folder_name, code, audio_rel in registros:
        meta_js = json.dumps({"folder": folder_name, "audio": audio_rel}, ensure_ascii=False)
        partes.append(f"\n/* ===== emotes/{folder_name}/emote.js ===== */\n_curEmoteMeta = {meta_js};\n{code.rstrip()}\n")
    partes.append("\n  }\n});\n")
    _write_if_changed(EMOTE_LIST_JS, "".join(partes))

    # Compilar js/emote_clips.js con los animacion.json de todas las carpetas emotes/*/
    clips_txt = (
        "// GENERADO por tools/actualizar_emotes.py · NO editar a mano\n"
        f"window.CF_EMOTE_CLIPS = {json.dumps(clips, ensure_ascii=False, separators=(',', ':'))};\n"
    )
    _write_if_changed(EMOTE_CLIPS_JS, clips_txt)
    return 0


def main():
    args = sys.argv[1:]
    if "--migrar" in args:
        migrar_legacy()
    return generar_todo()


if __name__ == "__main__":
    sys.exit(main())
