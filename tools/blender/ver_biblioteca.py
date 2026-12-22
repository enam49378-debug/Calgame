"""Renderiza hojas de contacto de la biblioteca BBS (blender/bbs_biblioteca/*.json) para ver qué movimiento tiene cada una.

Uso:  blender -b --python-exit-code 1 -P tools/blender/ver_biblioteca.py -- <carpeta_salida> [nombre ...] [n=8]
Escribe <carpeta_salida>/<nombre>_<i>.png (n cuadros parejos por movimiento; el actor 0 con la skin de Javi, el 1 con la de Randi).
"""
import json, math, os, sys
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import cine_comun as C
import rig_bb as R

RAIZ = os.path.abspath(os.path.join(HERE, "..", ".."))
args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
out = args[0]
N = next((int(a[2:]) for a in args if a.startswith("n=")), 8)
SUELOS = next(([float(x) for x in a[7:].split(",")] for a in args if a.startswith("suelos=")), [0.0])
nombres = [a for a in args[1:] if not a.startswith("n=") and not a.startswith("suelos=")] or sorted(f[:-5] for f in os.listdir(os.path.join(RAIZ, "blender", "bbs_biblioteca")) if f.endswith(".json"))
os.makedirs(out, exist_ok=True)
SKINS = [os.path.join(RAIZ, "personajes", "javi", "skin.png"), os.path.join(RAIZ, "personajes", "randi", "skin.png")]

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "BLENDER_EEVEE"
sc.render.resolution_x, sc.render.resolution_y = 480, 360
try:
    sc.eevee.taa_render_samples = 4
except Exception:
    pass
sc.render.fps = C.FPS
w = bpy.data.worlds.new("w")
w.color = (.32, .34, .38)
sc.world = w
coll = bpy.data.collections.new("Rigs")
sc.collection.children.link(coll)
sun = bpy.data.objects.new("Sol", bpy.data.lights.new("Sol", "SUN"))
sun.data.energy = 3.5
sun.rotation_euler = (math.radians(50), math.radians(10), math.radians(35))
sc.collection.objects.link(sun)
bpy.ops.mesh.primitive_grid_add(x_subdivisions=20, y_subdivisions=20, size=20)
piso = bpy.context.active_object
mp = bpy.data.materials.new("piso")
mp.diffuse_color = (.2, .22, .2, 1)
piso.data.materials.append(mp)
cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
cam.data.lens = 30
sc.collection.objects.link(cam)
sc.camera = cam

for pedido in nombres:   # "nombre" o "nombre@t0-t1" (solo ese tramo)
    pedido, sigue = (pedido.split(":") + [""])[:2]   # "nombre@t0-t1:1" = la cámara sigue solo al actor 1
    nombre, rango = (pedido.split("@") + [""])[:2]
    t0, t1 = (float(x) for x in rango.split("-")) if rango else (0.0, None)
    data = json.load(open(os.path.join(RAIZ, "blender", "bbs_biblioteca", nombre + ".json"), encoding="utf-8"))
    rigs, pecho, porf = [], [], {}
    for i, act in enumerate(data["actores"]):
        arm = R.crear_rig(f"{nombre}_{i}", SKINS[min(i, 1)], coll, lanza=(i == 0 and ("javi" in nombre or nombre.startswith("_"))))
        prevq = {}
        for t, pose in act["poses"]:
            W = C.world(pose)
            R.keyframe_pose(arm, round(t * C.FPS), W, prevq)
            p = [W["body"][r][3] * C.PX for r in range(3)]
            pecho.append(Vector(C.g2b(p)))
            if not sigue or int(sigue) == i:
                porf.setdefault(round(t * C.FPS), []).append(Vector(C.g2b(p)))
        rigs.append(arm)
    lo = Vector((min(v.x for v in pecho), min(v.y for v in pecho), min(v.z for v in pecho)))
    hi = Vector((max(v.x for v in pecho), max(v.y for v in pecho), max(v.z for v in pecho)))
    cen = (lo + hi) / 2
    ext = max(2.2, (hi - lo).length)
    # frente del juego (+Z) = -Y de Blender: cámara de 3/4 adelante-derecha
    cam.location = cen + Vector((-.75, -1.0, .35)).normalized() * (ext * 1.45 + 2.5)
    cam.rotation_euler = (cen - cam.location).to_track_quat("-Z", "Y").to_euler()
    nf = max(round(a["largo"] * C.FPS) for a in data["actores"])
    f0, f1 = round(t0 * C.FPS), (round(t1 * C.FPS) if t1 is not None else nf)
    for k in range(N):
        f = round(f0 + k * (f1 - f0) / max(1, N - 1))
        sc.frame_set(f)
        ps = porf.get(f) or porf[max(porf)]   # la cámara sigue a los actores en ese cuadro
        cen = sum(ps, Vector()) / len(ps)
        sep = max([(a - b).length for a in ps for b in ps] + [0])
        cam.location = cen + Vector((-.75, -1.0, .3)).normalized() * (4.2 + sep * 1.1)
        cam.rotation_euler = (cen - cam.location).to_track_quat("-Z", "Y").to_euler()
        piso.location.z = max([s for s in SUELOS if s <= min(v.z for v in ps) - .2] or [min(SUELOS)])
        sc.render.filepath = os.path.join(out, f"{nombre}{'@' + rango if rango else ''}_{k:02d}_{f / C.FPS:05.2f}.png".replace(":", "_"))
        bpy.ops.render.render(write_still=True)
    for arm in rigs:   # se esconden (borrarlos deja al view layer sin objeto activo)
        for o in [arm] + list(arm.children_recursive):
            o.hide_render = True
            o.hide_viewport = True
    print("VISTO", nombre, nf, "cuadros")
print("VER_OK")
