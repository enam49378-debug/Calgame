"""Busca desde dónde se ve mejor un plano (corre dentro de Blender): prueba posiciones alrededor del punto medio.

  blender -b caida_libre.blend --python-exit-code 1 -P tools/blender/buscar_camara.py -- 14:v 20:jv 26:v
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



pedidos = {int(a.split(":")[0]): a.split(":")[1] for a in argv}
import math  # noqa: E402
res = {}
for f in range(sc.frame_start, sc.frame_end + 1):
    sc.frame_set(f)
    idx = max([i for i, (fc, c) in enumerate(cortes) if fc <= f], default=-1)
    if idx not in pedidos:
        continue
    dg = bpy.context.evaluated_depsgraph_get()
    quien = [rigs[0]] * ("j" in pedidos[idx]) + [rigs[1]] * ("v" in pedidos[idx])
    Q = [pecho(a) for a in quien]
    M = sum(Q, Vector()) / len(Q)
    P0 = cortes[idx][1].matrix_world.translation.copy()
    d0 = P0 - M
    r = res.setdefault(idx, {"n": 0, "c": {}, "d0": (d0.length, math.degrees(math.atan2(d0.y, d0.x)), math.degrees(math.asin(d0.z / d0.length)))})
    r["n"] += 1
    for az in range(0, 360, 20):
        for el in (-14, -5, 5, 15, 25, 40, 60):
            for D in (2.0, 2.6, 3.2, 4.0):
                a, e = math.radians(az), math.radians(el)
                P = M + Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))) * D
                ok = 0
                for q in Q:
                    v = q - P
                    hit, loc, *_ = sc.ray_cast(dg, P, v.normalized(), distance=v.length)
                    ok += (not hit) or (loc - P).length > v.length - .35
                r["c"][(az, el, D)] = r["c"].get((az, el, D), 0) + ok / len(Q)
for idx, r in sorted(res.items()):
    print("PLANO", cortes[idx][1].name, "ahora dist %.1f az %.0f el %.0f (en Blender: x, -z)" % r["d0"])
    orden = sorted(r["c"].items(), key=lambda kv: (-round(kv[1] / r["n"], 1), abs((kv[0][0] - r["d0"][1] + 180) % 360 - 180) + abs(kv[0][1] - r["d0"][2])))
    print("   ", "  ".join(f"az{k[0]} el{k[1]} d{k[2]}={v / r['n']:.0%}" for k, v in orden[:14]))
print("BUSCAR_OK")
