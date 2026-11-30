"""Importa una película BBS (.dat o JSON de bbsparse.py) a un clip CalFight usando todo el sistema BBS de tools/bbs_a_clip.py.

Soporta: pose + pose_overlay/pose_overlay0..N (sumados o con `fix`), transform/transform_overlay*,
duration por keyframe, interpolaciones exactas BBS (hermite, cubic, akima, makima, back_out, etc.),
pivote `p`, rotación secundaria `r2`, `anchor`, `low_anchor` y separación opcional de ruta.

Uso:
  python tools/import_bbs_clip.py <pelicula.dat|json> <salida.json> [loop|once|auto] [replay=0] [desde=<tick>] [ruta=<ruta.json>] [--sin-suelo]
"""
import json
import os
import runpy
import sys
import tempfile
import types

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bbsparse  # noqa: E402


def main():
    if len(sys.argv) < 3:
        print(__doc__.strip())
        sys.exit(2)
    src = sys.argv[1]
    out = sys.argv[2]
    extra = list(sys.argv[3:])
    if "auto" in extra:
        film = json.load(open(src, encoding="utf-8")) if src.lower().endswith(".json") else bbsparse.load(src)[0]
        ridx = next((int(a.split("=")[1]) for a in extra if a.startswith("replay=")), 0)
        props = film["replays"][ridx]["properties"]
        extra = [a for a in extra if a != "auto"] + ["once"]
        # auto-loop heurístico sobre base/overlay keyframes si no se indicó explícitamente
        kfs = props.get("pose", {}).get("keyframes", [])
        if len(kfs) > 1 and kfs[0].get("value") == kfs[-1].get("value"):
            extra[-1] = "loop"
    if src.lower().endswith(".json"):
        film = json.load(open(src, encoding="utf-8"))
        mod = types.ModuleType("bbsparse")
        mod.load = lambda _p: (film, 1, 1, [])
        sys.modules["bbsparse"] = mod
        src_arg = src
    else:
        src_arg = src

    if out.lower().endswith(".json"):
        out_path = out
    else:
        out_path = os.path.join(tempfile.gettempdir(), f"{out}.json")
        print(f"[import_bbs_clip] '{out}' no es .json; escribiendo clip en {out_path}")

    sys.argv = [os.path.join(HERE, "bbs_a_clip.py"), src_arg, out_path] + extra
    runpy.run_path(os.path.join(HERE, "bbs_a_clip.py"), run_name="__main__")


if __name__ == "__main__":
    main()
