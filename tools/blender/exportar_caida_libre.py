"""Exporta la escena de Blender al juego (correr con: python tools/blender_cine.py exportar).

Escribe en la carpeta que se le pasa:
  animaciones.json   pose de Javi y de la víctima cuadro a cuadro (valores del juego) -> .bbmodel y clips
  caida_libre.json   lo que lee el .coreografia.js: recorrido, cámara, cortes, marcadores, piezas con física y el auto
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import caida_libre_guion as G  # noqa: E402
import cine_comun as C  # noqa: E402
import rig_bb as R  # noqa: E402

OUT = sys.argv[sys.argv.index("--") + 1]
sc = bpy.context.scene
FPS = sc.render.fps / sc.render.fps_base
DUR = float(sc.get("dur", G.DUR))
RIGS = {"Javi": "cine_edificio", "Victima": "cine_vic_edificio"}

marcas = {m.name: round(m.frame / FPS, 4) for m in sc.timeline_markers if not m.camera}
cortes = sorted((m.frame / FPS, m.camera) for m in sc.timeline_markers if m.camera)
T_IN, T_BACK = marcas.get("cutIn", G.T_IN), marcas.get("back", G.T_BACK)
mapa = bpy.data.objects["MAPA"]
MINV = mapa.matrix_world.inverted()
MROT = MINV.to_3x3().normalized()


def espacio(t):
    return "m" if (t < T_IN - 1e-6 or t >= T_BACK - 1e-6) else "s"


def pos_juego(sp, v):
    return C.b2g(MINV @ v if sp == "m" else v)


def dir_juego(sp, d):
    return C.b2g(MROT @ d if sp == "m" else d)


def r3(v, n=3):
    return [round(float(x), n) for x in v]


def quat_juego(R3):
    """orientación de un objeto/cámara en Blender -> cuaternión en ejes del juego (x, y, z, w de three.js)"""
    Rg = R.RBt @ R3 @ R.RB
    q = Rg.to_quaternion()
    return [q.x, q.y, q.z, q.w]


def quat_cam(R3):
    """la cámara mira por su -Z local en los dos programas: solo se cambian los ejes del mundo"""
    q = (R.RBt @ R3).to_quaternion()
    return [q.x, q.y, q.z, q.w]


def srgb_hex(lin):
    def f(c):
        c = max(0.0, min(1.0, c))
        return c * 12.92 if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055
    return "#%02x%02x%02x" % tuple(int(round(f(c) * 255)) for c in lin[:3])


PAL = []


def color_idx(m):
    h = srgb_hex(m.diffuse_color) if m else "#888888"
    if h not in PAL:
        PAL.append(h)
    return PAL.index(h)


def geometria(ob, shape=None):
    me = ob.data
    vs = me.vertices if shape is None else shape.data
    v = []
    for p in vs:
        v += r3(C.b2g(p.co), 4)
    f = []
    for poly in me.polygons:
        m = me.materials[poly.material_index] if me.materials else None
        f.append([color_idx(m)] + list(poly.vertices))
    return v, f


piezas = [o for o in bpy.data.collections["Escombros"].all_objects if o.type == "MESH" and o.rigid_body and o.rigid_body.type == "ACTIVE"]
auto = bpy.data.objects.get("Auto")
TIMES = C.frame_times(DUR, FPS)
prev = {k: {} for k in RIGS}
anims = {RIGS[k]: [] for k in RIGS}
raiz = {k: {"e": "", "p": []} for k in RIGS}
cam = {"e": "", "p": [], "n": []}
pistas = {o.name: [] for o in piezas}
auto_w = []
prevq = {}
for t in TIMES:
    f = t * FPS
    sc.frame_set(int(math.floor(f + 1e-6)), subframe=f - math.floor(f + 1e-6))
    dg = bpy.context.evaluated_depsgraph_get()
    sp = espacio(t)
    for nm, clip in RIGS.items():
        ae = bpy.data.objects[nm].evaluated_get(dg)
        pose = C.pose_from_world(R.read_world(ae), prev[nm])
        anims[clip].append([round(t, 5), {b: {"rot": r3(v["rot"], 4), "pos": r3(v["pos"], 4)} for b, v in pose.items() if b in C.BONES}])
        mw = ae.matrix_world
        d = dir_juego(sp, mw.to_3x3().normalized() @ Vector((0, -1, 0)))
        raiz[nm]["e"] += sp
        raiz[nm]["p"] += r3(pos_juego(sp, mw.translation)) + [round(math.atan2(d[0], d[2]), 4)]
    # cámara activa: la del último corte
    co = None
    for tc, c in cortes:
        if tc <= t + 1e-6:
            co = c
    co = co or sc.camera
    ce = co.evaluated_get(dg)
    cd = ce.data
    if cd.sensor_fit == "VERTICAL":
        fov = 2 * math.degrees(math.atan(cd.sensor_height / 2 / cd.lens))
    else:
        hf = 2 * math.atan(cd.sensor_width / 2 / cd.lens)
        fov = 2 * math.degrees(math.atan(math.tan(hf / 2) * 9 / 16))
    csp = {"mapa": "m", "set": "s"}.get(co.get("espacio", ""), sp)
    R3 = ce.matrix_world.to_3x3().normalized()
    if csp == "m":
        R3 = MROT @ R3
    q = quat_cam(R3)
    if "cam" in prevq and sum(a * b for a, b in zip(q, prevq["cam"])) < 0:
        q = [-x for x in q]
    prevq["cam"] = q
    cam["e"] += csp
    cam["p"] += r3(pos_juego(csp, ce.matrix_world.translation)) + r3(q, 4) + [round(fov, 2)]
    for o in piezas:
        oe = o.evaluated_get(dg)
        mw = oe.matrix_world
        q = quat_juego(mw.to_3x3().normalized())
        k = prevq.get(o.name)
        if k and sum(a * b for a, b in zip(q, k)) < 0:
            q = [-x for x in q]
        prevq[o.name] = q
        pistas[o.name].append(r3(C.b2g(mw.translation)) + r3(q, 4))
    if auto and auto.data.shape_keys:
        auto_w.append(round(auto.data.shape_keys.key_blocks["Aplastado"].value, 3))

# piezas: solo los cuadros en que se mueven
out_piezas, movidas, caida = [], 0, 0.0
for o in piezas:
    tr = pistas[o.name]
    p0 = tr[0]
    mov = [i for i, x in enumerate(tr) if max(abs(a - b) for a, b in zip(x, p0)) > 2e-3]
    v, fcs = geometria(o)
    item = {"n": o.name, "v": v, "f": fcs, "p0": p0}
    if mov:
        s = max(0, mov[0] - 1)
        # termina cuando ya quedó quieta (1 cm / 0.01 de giro respecto de su pose final)
        e = len(tr) - 1
        while e > s and max(max(abs(a - b) for a, b in zip(tr[e][:3], tr[-1][:3])), max(abs(a - b) for a, b in zip(tr[e][3:], tr[-1][3:]))) < .01:
            e -= 1
        e = min(len(tr) - 1, e + 1)
        item["s"] = s
        item["k"] = [round(x, 2) for fr in tr[s:e + 1] for x in fr[:3]]
        item["q"] = [round(x, 3) for fr in tr[s:e + 1] for x in fr[3:]]
        movidas += 1
        caida = max(caida, p0[1] - tr[-1][1])
    out_piezas.append(item)
print(f"FISICA: {movidas}/{len(piezas)} piezas se mueven; la que más cae baja {caida:.1f} m")
for o in piezas[:3]:
    tr = pistas[o.name]
    print(f"FISICA {o.name}: y inicio {tr[0][1]:.2f} -> y final {tr[-1][1]:.2f}")

data = {"v": 1, "fps": FPS, "dur": DUR, "t": [round(t, 5) for t in TIMES], "marcas": marcas,
        "cortes": [round(tc, 4) for tc, _ in cortes], "raiz": {"javi": raiz["Javi"], "victima": raiz["Victima"]},
        "cam": cam, "piezas": out_piezas}
if auto:
    sk = auto.data.shape_keys.key_blocks if auto.data.shape_keys else None
    v, fcs = geometria(auto, sk["Base"] if sk else None)
    data["auto"] = {"p": r3(C.b2g(auto.matrix_world.translation)), "q": r3(quat_juego(auto.matrix_world.to_3x3().normalized()), 4),
                    "v": v, "f": fcs, "w": auto_w}
    if sk:
        data["auto"]["m"] = geometria(auto, sk["Aplastado"])[0]
# la ciudad de alrededor (para que el juego ponga los edificios donde están en Blender: las cámaras no quedan adentro de uno)
ciudad = []
for o in bpy.data.collections["Ciudad"].all_objects:
    if o.type == "MESH" and (o.name.startswith("Ciudad_") or o.name.startswith("Frente_")):
        bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
        lo = C.b2g(Vector((min(v.x for v in bb), min(v.y for v in bb), min(v.z for v in bb))))
        hi = C.b2g(Vector((max(v.x for v in bb), max(v.y for v in bb), max(v.z for v in bb))))
        mn = [min(lo[i], hi[i]) for i in range(3)]
        mx = [max(lo[i], hi[i]) for i in range(3)]
        ciudad.append(r3([(mn[i] + mx[i]) / 2 for i in range(3)] + [mx[i] - mn[i] for i in range(3)], 2))
data["ciudad"] = ciudad
data["lejos"] = [r3([o.location.x, *C.b2g(o.location)[1:], o.dimensions.x, o.dimensions.z, o.dimensions.y], 1) for o in bpy.data.collections["Ciudad"].all_objects if o.name.startswith("Lejos_")]
data["impactos"] = json.loads(sc.get("impactos", "[]"))
data["lineas"] = json.loads(sc.get("lineas", "[]"))
data["caras"] = json.loads(sc.get("caras", "{}"))
data["espalda"] = json.loads(sc.get("espalda", "[]"))
data["pal"] = PAL
os.makedirs(OUT, exist_ok=True)
with open(os.path.join(OUT, "animaciones.json"), "w", encoding="utf-8") as fh:
    json.dump(anims, fh, separators=(",", ":"))
with open(os.path.join(OUT, "caida_libre.json"), "w", encoding="utf-8") as fh:
    json.dump(data, fh, separators=(",", ":"))
print("EXPORT_OK", len(TIMES), "cuadros,", len(out_piezas), "piezas")
