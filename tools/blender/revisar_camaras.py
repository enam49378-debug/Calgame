"""Revisa las cámaras de la escena (corre dentro de Blender): por cada plano dice qué tanto se ve a Javi y a la víctima,
o si la cámara quedó adentro de algo (escritorio, losa, escombros, columna).

  blender -b blender/javi_caida_libre/caida_libre.blend --python-exit-code 1 -P tools/blender/revisar_camaras.py -- [salida.json]

Los cuadros se recorren en orden (la física de los escombros se calcula cuadro a cuadro). Los personajes no tapan.
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import cine_comun as C  # noqa: E402
import rig_bb as R  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
sc = bpy.context.scene
FPS = sc.render.fps
cortes = sorted((m.frame, m.camera) for m in sc.timeline_markers if m.camera)
rigs = [bpy.data.objects["Javi"], bpy.data.objects["Victima"]]
for a in rigs:
    for o in a.children_recursive:
        o.hide_viewport = True
for o in bpy.data.objects:
    if o.name.startswith("Portal") or o.name.startswith("Colision") or o.name.startswith("Empuje") or o.name.startswith("Tope_") or o.name.startswith("Vidrio"):
        o.hide_viewport = True


def pecho(arm):
    W = R.bone_to_w(arm.pose.bones["body"].matrix, "body")
    c = [sum(W[r][k] * (0, -6, 0, 1)[k] for k in range(4)) * C.PX for r in range(3)]
    return arm.matrix_world @ Vector(C.g2b(c))


stats = {}
for f in range(sc.frame_start, sc.frame_end + 1):
    sc.frame_set(f)
    cam, idx = None, -1
    for i, (fc, c) in enumerate(cortes):
        if fc <= f:
            cam, idx = c, i
    if cam is None:
        continue
    dg = bpy.context.evaluated_depsgraph_get()
    P = cam.matrix_world.translation.copy()
    s = stats.setdefault(cam.name, {"n": 0, "javi": 0, "vic": 0, "adentro": 0, "tapa": {}})
    s["n"] += 1
    adentro = False
    for key, arm in (("javi", rigs[0]), ("vic", rigs[1])):
        Q = pecho(arm)
        d = Q - P
        L = d.length
        if L < 1e-4:
            continue
        hit, loc, nor, _, ob, _ = sc.ray_cast(dg, P, d.normalized(), distance=L)
        if not hit or (loc - P).length > L - .35:
            s[key] += 1
        else:
            s["tapa"][ob.name.split("_")[0]] = s["tapa"].get(ob.name.split("_")[0], 0) + 1
            if nor.dot(d) > 0 and (loc - P).length < 3:
                adentro = True
    s["adentro"] += adentro
out = {}
for nm, s in stats.items():
    n = max(1, s["n"])
    tapa = ",".join(f"{k}:{v}" for k, v in sorted(s["tapa"].items(), key=lambda kv: -kv[1])[:3])
    out[nm] = {"javi": round(s["javi"] / n, 2), "vic": round(s["vic"] / n, 2), "adentro": round(s["adentro"] / n, 2), "tapa": tapa}
    print(f"{nm:34s} javi {s['javi'] / n:4.0%}  víctima {s['vic'] / n:4.0%}  adentro {s['adentro'] / n:4.0%}  {tapa}")
if argv:
    json.dump(out, open(argv[0], "w"), indent=1)
print("REVISAR_OK")
