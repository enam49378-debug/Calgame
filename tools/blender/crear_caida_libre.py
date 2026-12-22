"""Arma blender/javi_caida_libre/caida_libre.blend (correr con: python tools/blender_cine.py crear).

Escena completa de la ulti "Caída Libre": rascacielos con los pisos 15-23 por dentro, losas pre-fracturadas
(Voronoi) con física, ventana que estalla, auto que se hunde (shape key), los dos personajes con la skin del juego,
su animación (sale del .bbmodel _Editar la primera vez), el recorrido, 22 cámaras con cortes (marcadores) y
los eventos del juego como marcadores. Después de esto se edita en Blender y se exporta con `exportar`.
"""
import json
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import bmesh  # noqa: E402
from mathutils import Matrix, Quaternion, Vector  # noqa: E402

import caida_libre_guion as G  # noqa: E402
import caida_libre_anim as A  # noqa: E402
import cine_comun as C  # noqa: E402
import rig_bb as R  # noqa: E402

# la animación (v2) sale de las películas BBS del usuario: fija los tiempos del guion (golpes, roturas, eventos)
A_T, A_TIMES, A_FR = A.aplicar(G)
G.SHOTS = G.planos(G.T)

argv = sys.argv[sys.argv.index("--") + 1:]
BBMODEL, OUT, SKIN_J, SKIN_V = argv[0], argv[1], argv[2], argv[3]
FPS = C.FPS
MAP_OFF = Vector((600.0, 0.0, 0.0))   # el "mapa" de prueba queda lejos del edificio


def fr(t):
    return t * FPS


def gb(p):
    return Vector(C.g2b(p))


def to_world(space, p):
    v = gb(p)
    return v + MAP_OFF if space == "mapa" else v


# ----------------------------------------------------------------------------- escena vacía
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.name = "CaidaLibre"
sc.render.fps = FPS
sc.frame_start, sc.frame_end = 0, int(math.ceil(G.DUR * FPS))
sc.render.resolution_x, sc.render.resolution_y = 1280, 720
try:
    sc.render.engine = "BLENDER_EEVEE"
except Exception:
    pass


def coll(name, parent=None):
    c = bpy.data.collections.new(name)
    (parent or sc.collection).children.link(c)
    return c


COL = {n: coll(n) for n in ("Personajes", "Edificio", "Escombros", "Auto", "Ciudad", "Camaras", "Mapa", "Fisica", "Portales")}
UB = None


def mat(name, hexcol, emit=0.0, alpha=1.0, rough=.6):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = R._color_material(name, R.hex_rgb(hexcol), emit)
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = rough
    if alpha < 1:
        bsdf.inputs["Alpha"].default_value = alpha
        try:
            m.surface_render_method = "BLENDED"
        except Exception:
            pass
    return m


def box(name, size, pos, m, col, rot_z=0.0):
    """caja en coordenadas del JUEGO (tamaño x,y,z y centro), convertida a Blender"""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], -v.co.z * size[2], v.co.y * size[1]))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(m)
    ob = bpy.data.objects.new(name, me)
    ob.location = gb(pos)
    ob.rotation_euler.z = rot_z
    col.objects.link(ob)
    return ob


def rigid(ob, kind="PASSIVE", shape="BOX", mass=1.0, friction=.6, bounce=.1, kinematic=False, damp=(.05, .12)):
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    with bpy.context.temp_override(object=ob, active_object=ob, selected_objects=[ob], selected_editable_objects=[ob]):
        bpy.ops.rigidbody.object_add(type=kind)
    rb = ob.rigid_body
    rb.collision_shape, rb.mass, rb.friction, rb.restitution = shape, mass, friction, bounce
    rb.kinematic = kinematic
    rb.collision_margin = .01
    if kind == "ACTIVE":
        rb.linear_damping, rb.angular_damping = damp
        rb.use_deactivation = False
    return rb


# ----------------------------------------------------------------------------- mundo: atardecer
world = bpy.data.worlds.new("Atardecer")
sc.world = world
world.use_nodes = True
wn = world.node_tree
bg = wn.nodes.get("Background")
tc = wn.nodes.new("ShaderNodeTexCoord")
sep = wn.nodes.new("ShaderNodeSeparateXYZ")
ramp = wn.nodes.new("ShaderNodeValToRGB")
wn.links.new(tc.outputs["Generated"], sep.inputs[0])
mapr = wn.nodes.new("ShaderNodeMapRange")
wn.links.new(sep.outputs["Z"], mapr.inputs["Value"])
mapr.inputs["From Min"].default_value, mapr.inputs["From Max"].default_value = -.05, .6
wn.links.new(mapr.outputs["Result"], ramp.inputs["Fac"])
cr_ = ramp.color_ramp
cr_.elements[0].position, cr_.elements[0].color = 0.0, (*R.hex_rgb("#ffb86b"), 1)
cr_.elements[1].position, cr_.elements[1].color = 1.0, (*R.hex_rgb("#1b2350"), 1)
e = cr_.elements.new(.35)
e.color = (*R.hex_rgb("#e0715a"), 1)
e = cr_.elements.new(.65)
e.color = (*R.hex_rgb("#5a3f7a"), 1)
wn.links.new(ramp.outputs["Color"], bg.inputs["Color"])
bg.inputs["Strength"].default_value = 1.0
# en el mundo, Generated = dirección de la vista (Z: -1 abajo .. 1 arriba)
sun_d = bpy.data.lights.new("Sol", "SUN")
sun_d.energy, sun_d.color, sun_d.angle = 3.2, R.hex_rgb("#ffb070"), math.radians(3)
sun = bpy.data.objects.new("Sol", sun_d)
sc.collection.objects.link(sun)
sun.rotation_euler = Vector((60, -50, -40)).to_track_quat("-Z", "Y").to_euler()   # misma luz que el código: desde el noroeste, baja

# ----------------------------------------------------------------------------- calle y rascacielos (medidas = el código del juego)
FH, BX, BZ, HX, HZ, PATCH, NF = G.FH, G.BX, G.BZ, G.HX, G.HZ, G.PATCH, G.NF
cE, cC = COL["Edificio"], COL["Ciudad"]
M_suelo, M_calle, M_vereda = mat("Suelo", "#2c3038"), mat("Calle", "#23262d"), mat("Vereda", "#8a8f98")
M_fach, M_losa, M_losa2 = mat("Fachada", "#28303f", rough=.4), mat("Losa", "#8b8790"), mat("Losa2", "#918a84")
M_int, M_techo, M_col = mat("Concreto_interior", "#6f6a62", rough=.95), mat("Techo", "#d9d4cc"), mat("Columna", "#b8b0a2")
M_vid = mat("Vidrio", "#9fd4ff", alpha=.25, rough=.05)
M_marco, M_luz = mat("Marco", "#2b303a"), mat("Luz_techo", "#fff4dc", emit=6)
suelo = box("Suelo", (900, 10, 900), (0, -5, 0), M_suelo, cC)   # grueso: nada lo atraviesa
rigid(suelo)
box("Calle", (140, .02, 14), (0, .005, -18.5), M_calle, cC)
for z, nm in ((-9.6, "Vereda_norte"), (-27.4, "Vereda_sur")):
    v = box(nm, (140, .18, 3.2), (0, .09, z), M_vereda, cC)
    rigid(v)
for x in range(-66, 67, 6):
    box(f"Linea_{x}", (3, .03, .2), (x, .03, -18.5), mat("Pintura", "#efe6c4"), cC)
H = NF * FH
for nm, s, p in (("Pared_oeste", (.35, H, BZ * 2), (-BX, H / 2, 0)), ("Pared_este", (.35, H, BZ * 2), (BX, H / 2, 0)),
                 ("Pared_sur", (BX * 2, H, .35), (0, H / 2, BZ)), ("Fachada_baja", (BX * 2, 15 * FH, .35), (0, 15 * FH / 2, -BZ)),
                 ("Fachada_alta", (BX * 2, (NF - 23) * FH, .35), (0, 23 * FH + (NF - 23) * FH / 2, -BZ))):
    rigid(box(nm, s, p, M_fach, cE))
M_azo = mat("Azotea", "#3a3f48")
rigid(box("Marquesina", (6, .6, 3), (0, 3.3, -9.2), mat("Marquesina", "#5a5d64"), cE))

PATCH_SLABS = {}          # piso -> (centro x, altura, centro z, grosor) del trozo que se rompe
for k in range(1, NF + 1):
    azo = k == NF           # la azotea también se rompe: por ahí entran
    th = .8 if azo else .4
    y = k * FH + (.8 if azo else 0)
    ys = y - th / 2
    Ml = M_azo if azo else M_losa if k % 2 else M_losa2
    if 16 <= k <= NF:
        hx, hz = (HX, HZ) if k <= 22 else G.HUECO_B
        x0, x1, z0, z1 = hx - PATCH / 2, hx + PATCH / 2, hz - PATCH / 2, hz + PATCH / 2
        for nm, s, p in ((f"Losa_{k}_O", (x0 + BX, th, BZ * 2), ((-BX + x0) / 2, ys, 0)), (f"Losa_{k}_E", (BX - x1, th, BZ * 2), ((x1 + BX) / 2, ys, 0)),
                         (f"Losa_{k}_N", (PATCH, th, z0 + BZ), (hx, ys, (-BZ + z0) / 2)), (f"Losa_{k}_S", (PATCH, th, BZ - z1), (hx, ys, (z1 + BZ) / 2))):
            rigid(box(nm, s, p, Ml, cE))
        PATCH_SLABS[k] = (hx, ys, hz, th)
    else:
        rigid(box(f"Losa_{k}", (BX * 2, th, BZ * 2), (0, ys, 0), Ml, cE))
    if not (15 <= k <= 22):
        continue
    # fachada norte: antepecho, vidrios por vano y parteluces
    rigid(box(f"Antepecho_{k}", (BX * 2, .9, .35), (0, y + .45, -BZ), M_marco, cE))
    rigid(box(f"Dintel_{k}", (BX * 2, .5, .35), (0, y + FH - .25, -BZ), M_marco, cE))
    for b, bx in enumerate(G.BAYS):
        if not (k == 15 and b == G.THROW_BAY):
            box(f"Vidrio_{k}_{b}", (G.BAY_W - .25, FH - 1.4, .06), (bx, y + .9 + (FH - 1.4) / 2, -BZ), M_vid, cE)
            tope = box(f"Tope_ventana_{k}_{b}", (G.BAY_W, FH - 1.4, .3), (bx, y + .9 + (FH - 1.4) / 2, -BZ), M_vid, COL["Fisica"])
            tope.display_type, tope.hide_render = "WIRE", True   # los escombros no salen por las ventanas
            rigid(tope)
        rigid(box(f"Parteluz_{k}_{b}", (.25, FH - 1.4, .4), (bx - G.BAY_W / 2, y + .9 + (FH - 1.4) / 2, -BZ), M_marco, cE))
    for cx, cz in ((-7.4, -6.0), (-7.4, 4.2), (1.2, -6.0), (1.2, 4.2), (7.6, -6.0), (7.6, 4.2)):
        rigid(box(f"Columna_{k}_{cx}_{cz}", (.7, FH - .4, .7), (cx, y + (FH - .4) / 2, cz), M_col, cE))
    for lx in (-8, -1, 6):
        for lz in (-6.6, 1.2, 5.8):
            if not (HX - PATCH / 2 - 1.2 < lx < HX + PATCH / 2 + 1.2 and HZ - PATCH / 2 - 1.2 < lz < HZ + PATCH / 2 + 1.2):
                box(f"Panel_{k}_{lx}_{lz}", (2.2, .06, .55), (lx, y + FH - .43, lz), M_luz, cE)
    if k in (22, 19, 15):
        L = bpy.data.lights.new(f"Oficina_{k}", "AREA")
        L.energy, L.size, L.color = 900, 14, R.hex_rgb("#ffe2c0")
        lo = bpy.data.objects.new(f"Luz_oficina_{k}", L)
        lo.location = gb((0, y + FH - .6, 0))
        cE.objects.link(lo)

# ----------------------------------------------------------------------------- escritorios (los que están al borde del agujero caen con física)
M_mad, M_met, M_mon, M_pan = mat("Madera", "#6b4f3a"), mat("Metal", "#2b2f37"), mat("Monitor", "#15181e"), mat("Pantalla", "#6aa8ff", emit=4)


def escritorio(name, x, y, z, ry, col):
    bm = bmesh.new()
    parts = [((1.7, .07, .85), (0, .76, 0), 0), ((.07, .74, .8), (-.8, .37, 0), 1), ((.07, .74, .8), (.8, .37, 0), 1),
             ((.62, .4, .05), (0, 1.02, .22), 2), ((.58, .34, .02), (0, 1.02, .19), 3), ((.45, .03, .16), (0, .8, -.1), 1)]
    for s, p, mi in parts:
        r = bmesh.ops.create_cube(bm, size=1.0)
        for v in r["verts"]:
            v.co = Vector((v.co.x * s[0] + p[0], -(v.co.z * s[2] + p[2]), v.co.y * s[1] + p[1] - .5))
        for f in {f for v in r["verts"] for f in v.link_faces}:
            f.material_index = mi
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in (M_mad, M_met, M_mon, M_pan):
        me.materials.append(m)
    ob = bpy.data.objects.new(name, me)
    ob.location = gb((x, y + .5, z))
    ob.rotation_euler.z = ry
    col.objects.link(ob)
    return ob


for k in (22, 19, 15, 21, 18):
    y = k * FH
    for x, z in ((4.5, 3.0), (7.0, 3.0), (4.5, -1.0), (7.0, -1.0), (-8.2, 2.4), (-8.2, -1.2), (-5.6, 5.4), (2.8, 6.2)):
        if k == 22 and (x, z) == (4.5, -1.0):
            continue        # ahí cae el techo
        escritorio(f"Escritorio_{k}_{x}_{z}", x, y, z, math.pi if z > 1 else 0, cE)
    if k >= 16:   # este queda medio sobre el agujero: se va para abajo cuando se rompe el piso
        d = escritorio(f"Caer_escritorio_{k}", HX - 1.3, y, HZ + 1.3, 0, COL["Escombros"])
        rigid(d, "ACTIVE", "CONVEX_HULL", mass=40, friction=.5)

# ----------------------------------------------------------------------------- losas fracturadas (Voronoi) y vidrio de la ventana
def voronoi(size, seeds):
    """celdas convexas de una caja (size, centrada en 0) cortada por los planos medios entre semillas"""
    sx, sy, sz = (s / 2 for s in size)
    base = [(Vector((1, 0, 0)), sx), (Vector((-1, 0, 0)), sx), (Vector((0, 1, 0)), sy), (Vector((0, -1, 0)), sy), (Vector((0, 0, 1)), sz), (Vector((0, 0, -1)), sz)]
    cells = []
    for i, s in enumerate(seeds):
        planes = list(base)
        for j, o in enumerate(seeds):
            if j != i:
                n = (o - s).normalized()
                planes.append((n, n.dot((o + s) / 2)))
        pts, P = [], len(planes)
        for a in range(P):
            for b in range(a + 1, P):
                for c in range(b + 1, P):
                    n1, d1 = planes[a]
                    n2, d2 = planes[b]
                    n3, d3 = planes[c]
                    det = n1.dot(n2.cross(n3))
                    if abs(det) < 1e-9:
                        continue
                    x = (d1 * n2.cross(n3) + d2 * n3.cross(n1) + d3 * n1.cross(n2)) / det
                    if all(n.dot(x) <= d + 1e-5 for n, d in planes):
                        if all((x - q).length > 1e-4 for q in pts):
                            pts.append(x)
        if len(pts) >= 4:
            cells.append(pts)
    return cells


def chunk_obj(name, pts_game, center_game, col, mats_by_normal):
    """celda (puntos en px? no: unidades del juego, relativos al centro de la caja) -> objeto con origen en su centroide"""
    cen = sum(pts_game, Vector()) / len(pts_game)
    bm = bmesh.new()
    for p in pts_game:
        q = (p - cen) * .95   # más chica que su hueco: no se traban entre ellas ni con el borde al caer
        bm.verts.new(Vector(C.g2b(q)))
    r = bmesh.ops.convex_hull(bm, input=bm.verts)
    bmesh.ops.delete(bm, geom=r["geom_interior"] + r["geom_unused"], context="VERTS")
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(1.0), verts=bm.verts, edges=bm.edges)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.normal_update()
    for f in bm.faces:
        nz = f.normal.z
        f.material_index = 0 if nz > .9 else (1 if nz < -.9 else 2)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in mats_by_normal:
        me.materials.append(m)
    ob = bpy.data.objects.new(name, me)
    ob.location = gb(center_game + cen)
    col.objects.link(ob)
    return ob


def key_release(ob, t):
    f = int(round(fr(t)))
    ob.rigid_body.kinematic = True
    ob.keyframe_insert("rigid_body.kinematic", frame=f - 1)
    ob.rigid_body.kinematic = False
    ob.keyframe_insert("rigid_body.kinematic", frame=f)
    ob.rigid_body.kinematic = True   # el valor de "ahora" (cuadro 0)


rnd = random.Random(2026)
cX = COL["Escombros"]
for k, (hx, ys, hz, th) in PATCH_SLABS.items():
    seeds = [Vector((rnd.uniform(-1.7, 1.7), rnd.uniform(-.05, .05), rnd.uniform(-1.7, 1.7))) for _ in range(13)]
    cells = voronoi((PATCH, th, PATCH), seeds)
    Ml = M_azo if k == NF else M_losa if k % 2 else M_losa2
    for i, pts in enumerate(cells):
        ob = chunk_obj(f"Pieza_losa_{k}_{i:02d}", pts, Vector((hx, ys, hz)), cX, (Ml, M_techo, M_int))
        rigid(ob, "ACTIVE", "CONVEX_HULL", mass=180, friction=.5, bounce=.08, kinematic=True, damp=(.15, .3))
        key_release(ob, G.ROTURAS[k])

# vidrio del piso 15 (vano por donde sale la víctima): plano fracturado en 26 pedazos
gx, gy = G.BAYS[G.THROW_BAY], 15 * FH + .9 + (FH - 1.4) / 2
gseeds = [Vector((rnd.uniform(-1.5, 1.5), rnd.uniform(-1.3, 1.3), rnd.uniform(-.01, .01))) for _ in range(26)]
for i, pts in enumerate(voronoi((G.BAY_W - .25, FH - 1.4, .05), gseeds)):
    ob = chunk_obj(f"Vidrio_ventana_{i:02d}", pts, Vector((gx, gy, -BZ)), cX, (M_vid, M_vid, M_vid))
    rigid(ob, "ACTIVE", "CONVEX_HULL", mass=3, friction=.4, bounce=.2, kinematic=True, damp=(.45, .3))
    key_release(ob, G.VIDRIO_T)

# empuje invisible que saca todos los vidrios hacia afuera cuando pasa el cuerpo (que no quede ninguno parado en el marco)
emp = box("Empuje_vidrio", (G.BAY_W - .4, FH - 1.6, .2), (gx, gy, -BZ + .45), M_vid, COL["Fisica"])
emp.display_type, emp.hide_render = "WIRE", True
rigid(emp, "ACTIVE", "BOX", mass=50, kinematic=True)
for t, z in ((G.VIDRIO_T - .04, -BZ + .45), (G.VIDRIO_T + .1, -BZ - 1.2)):
    emp.location = gb((gx, gy, z))
    emp.keyframe_insert("location", frame=fr(t))
emp.location = gb((gx + 300, gy, -BZ - 1.2))
emp.keyframe_insert("location", frame=fr(G.VIDRIO_T + .14))
emp.location = gb((gx, gy, -BZ + .45))
for fc in (emp.animation_data.action.layers[0].strips[0].channelbags[0].fcurves if hasattr(emp.animation_data.action, "layers") else emp.animation_data.action.fcurves):
    for kp in fc.keyframe_points:
        kp.interpolation = "LINEAR"

# ----------------------------------------------------------------------------- que los escombros no tapen ni atraviesen a nadie
def solido(name, pts, pos):
    """tope invisible convexo (puntos en coordenadas del juego, relativos a pos)"""
    bm = bmesh.new()
    for p in pts:
        bm.verts.new(gb(p))
    bmesh.ops.convex_hull(bm, input=bm.verts)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    ob.location = gb(pos)
    ob.display_type, ob.hide_render = "WIRE", True
    COL["Fisica"].objects.link(ob)
    rigid(ob, "ACTIVE", "CONVEX_HULL", mass=500, friction=.05, bounce=.2, kinematic=True)
    return ob


def mover_en(ob, claves):
    """claves [(segundos, (x, y, z) del juego)] en línea recta"""
    for t, p in claves:
        ob.location = gb(p)
        ob.keyframe_insert("location", frame=fr(t))
    act = ob.animation_data.action
    for fc in (act.layers[0].strips[0].channelbags[0].fcurves if hasattr(act, "layers") else act.fcurves):
        for kp in fc.keyframe_points:
            kp.interpolation = "LINEAR"


def anillo(r, y, n=14):
    return [(math.cos(i / n * 2 * math.pi) * r, y, math.sin(i / n * 2 * math.pi) * r) for i in range(n)]


F15_, F19_, F22_ = 15 * FH, 19 * FH, 22 * FH
# piso 22: rampa que manda lo que cae del techo para el lado de afuera (la pelea es del otro lado)
ramp = solido("Tope_rampa_22", [(2.75, 0, -6), (2.75, 0, -.4), (.9, 3.7, -6), (.9, 3.7, -.4), (-1.0, 0, -6), (-1.0, 0, -.4), (-1.0, 3.7, -6), (-1.0, 3.7, -.4)], (0, F22_, 0))
mover_en(ramp, [(0, (0, F22_, 0)), (G.BEATS[0] - .1, (0, F22_, 0)), (G.BEATS[0] - .05, (300, F22_, 0))])
# piso 19: un cono finito alrededor de ella
c19 = solido("Tope_cono_19", anillo(1.45, 0) + [(0, 3.6, 0)], (-3.05, F19_ - 4, HZ))
mover_en(c19, [(G.T["l19"] - .02, (-3.05, F19_ - 4, HZ)), (G.T["l19"] + .16, (-3.05, F19_, HZ)), (G.BEATS[1] - .08, (-3.05, F19_, HZ)), (G.BEATS[1] - .04, (300, F19_, HZ))])
# piso 15: la onda del aterrizaje barre los escombros hacia los costados (un cono que sube desde abajo) y queda libre la pelea y el camino a la ventana
c15 = solido("Tope_onda_15", anillo(3.75, 0) + anillo(3.75, .25) + [(0, 7.5, 0)], (-3.15, F15_ - 8, -3.75))
mover_en(c15, [(G.T["l15"] - .03, (-3.15, F15_ - 8, -3.75)), (G.T["l15"] + .26, (-3.15, F15_, -3.75))])
p15 = solido("Tope_pasillo_15", [(-1.45, 0, -3.9), (1.45, 0, -3.9), (-1.45, 0, 2.2), (1.45, 0, 2.2), (0, 3.4, -3.9), (0, 3.4, 2.2)], (-4.1, F15_ - 4, -4.0))
mover_en(p15, [(G.T["l15"] - .03, (-4.1, F15_ - 4, -4.0)), (G.T["l15"] + .26, (-4.1, F15_, -4.0))])

# ----------------------------------------------------------------------------- el auto (rojo) con su "aplastado" (shape key)
cA = COL["Auto"]
M_auto, M_goma, M_vauto = mat("Auto_rojo", "#b3202a", rough=.3), mat("Goma", "#121418"), mat("Vidrio_auto", "#9fd4ff", alpha=.55, rough=.05)
# chasis + cabina con subdivisión (para que el hundido sea suave)
bm = bmesh.new()
geo_parts = [((4.4, .7, 1.9), (0, .62, 0)), ((2.3, .5, 1.72), (-.25, 1.22, 0))]
for s, p in geo_parts:
    n0 = len(bm.verts)   # los vértices nuevos (cubo + subdivisión) quedan al final: se transforman solo esos
    r = bmesh.ops.create_cube(bm, size=1.0)
    edges = list({e for v in r["verts"] for e in v.link_edges})
    bmesh.ops.subdivide_edges(bm, edges=edges, cuts=5, use_grid_fill=True)
    bm.verts.ensure_lookup_table()
    for v in bm.verts[n0:]:
        v.co = Vector((v.co.x * s[0] + p[0], -(v.co.z * s[2] + p[2]), v.co.y * s[1] + p[1]))
me = bpy.data.meshes.new("Auto")
bm.to_mesh(me)
bm.free()
me.materials.append(M_auto)
auto = bpy.data.objects.new("Auto", me)
auto.location = gb((G.CAR["x"], 0, G.CAR["z"]))
cA.objects.link(auto)
auto.shape_key_add(name="Base")
sk = auto.shape_key_add(name="Aplastado")   # la forma se calcula más abajo, con el cuerpo de la víctima encima
kb = auto.data.shape_keys.key_blocks["Aplastado"]
for t, val in ((G.BEATS[3] - 1 / FPS, 0), (G.BEATS[3] + .02, .85), (G.BEATS[3] + .1, 1.08), (G.BEATS[3] + .22, .96), (G.BEATS[3] + .4, 1.0)):
    kb.value = val
    kb.keyframe_insert("value", frame=fr(t))
kb.value = 0
rigid(auto, "PASSIVE", "BOX")
vauto = box("Vidrios_auto", (2.0, .36, 1.74), (G.CAR["x"] - .25, 1.22, G.CAR["z"]), M_vauto, cA)
vauto.hide_render = False
for t, hide in ((G.BEATS[3] - 1 / FPS, False), (G.BEATS[3], True)):
    vauto.hide_viewport = vauto.hide_render = hide
    vauto.keyframe_insert("hide_viewport", frame=fr(t))
    vauto.keyframe_insert("hide_render", frame=fr(t))
vauto.hide_viewport = vauto.hide_render = False
for i, (a, b) in enumerate(((-1.4, -.95), (1.4, -.95), (-1.4, .95), (1.4, .95))):
    bpy.ops.mesh.primitive_cylinder_add(radius=.38, depth=.28, vertices=14, location=(0, 0, 0))
    w = bpy.context.active_object
    w.name = f"Rueda_{i}"
    w.data.materials.append(M_goma)
    w.rotation_euler.x = math.pi / 2
    w.location = gb((G.CAR["x"] + a, .38, G.CAR["z"] + b))
    for c in w.users_collection:
        c.objects.unlink(w)
    cA.objects.link(w)
for x, colr in ((-15, "#e8e8ea"), (9, "#2d4f8a")):
    box(f"Auto_{x}", (4.4, 1.2, 1.9), (x, .7, -15.6), mat(f"Auto_{colr}", colr, rough=.3), cA)

# ----------------------------------------------------------------------------- la ciudad (cajas con ventanas)
M_win = bpy.data.materials.new("Edificio_ciudad")
M_win.use_nodes = True
nt = M_win.node_tree
bsdf = nt.nodes.get("Principled BSDF")
brick = nt.nodes.new("ShaderNodeTexBrick")
brick.inputs["Color1"].default_value = (*R.hex_rgb("#ffd58a"), 1)
brick.inputs["Color2"].default_value = (*R.hex_rgb("#56688a"), 1)
brick.inputs["Mortar"].default_value = (*R.hex_rgb("#28303f"), 1)
brick.inputs["Scale"].default_value = .9
brick.inputs["Mortar Size"].default_value = .05
tco = nt.nodes.new("ShaderNodeTexCoord")
nt.links.new(tco.outputs["Object"], brick.inputs["Vector"])
nt.links.new(brick.outputs["Color"], bsdf.inputs["Base Color"])
nt.links.new(brick.outputs["Color"], bsdf.inputs["Emission Color"])
bsdf.inputs["Emission Strength"].default_value = .6
for i in range(34):
    a = i / 34 * math.pi * 2 + rnd.random() * .2
    d = 40 + rnd.random() * 115
    x, z = math.cos(a) * d, math.sin(a) * d
    if -62 < z < -4 and abs(x) < 34:
        continue
    w, h = 10 + rnd.random() * 14, 30 + rnd.random() * 120
    box(f"Ciudad_{i}", (w, h, w * (.8 + rnd.random() * .4)), (x, h / 2, z), M_win, cC)
rl = random.Random(77)
for i in range(150):          # más lejos: la ciudad que se ve desde el cielo
    a, d = rl.random() * math.pi * 2, 165 + 300 * math.sqrt(rl.random())
    w, h = 14 + rl.random() * 20, 18 + rl.random() ** 2 * 120
    x, z = round(math.cos(a) * d / 34) * 34, round(math.sin(a) * d / 34) * 34
    box(f"Lejos_{i}", (w, h, w * (.8 + rl.random() * .4)), (x, h / 2, z), M_win, cC)
for i in range(12):
    x, w, h = -60 + i * 11 + rnd.random() * 3, 8 + rnd.random() * 3, 14 + rnd.random() * 40
    box(f"Frente_{i}", (w, h, 10), (x, h / 2, -40 - rnd.random() * 4), M_win, cC)

# ----------------------------------------------------------------------------- mapa de prueba (antes y después del portal)
pm = box("Mapa_suelo", (40, .2, 40), (0, -.1, 0), mat("Mapa", "#4f6b4a"), COL["Mapa"])
pm.location += MAP_OFF
mapa = bpy.data.objects.new("MAPA", None)
mapa.empty_display_type, mapa.empty_display_size = "SINGLE_ARROW", 1.0
mapa.location = MAP_OFF
COL["Mapa"].objects.link(mapa)

# ----------------------------------------------------------------------------- portales (solo para ver; en el juego los dibuja el código)
M_port, M_obs = mat("Portal", "#b04dff", emit=8), mat("Obsidiana", "#241038")


def portal(name, pos_world, rz, flat, apariciones):
    g = bpy.data.objects.new(name, None)
    g.location = pos_world
    g.rotation_euler.z = rz
    COL["Portales"].objects.link(g)
    for nm, s, p, m in (("plano", (2.2, 3.2, .05), (0, 2.05, 0), M_port), ("izq", (.45, 4.1, .45), (-1.32, 2.05, 0), M_obs),
                        ("der", (.45, 4.1, .45), (1.32, 2.05, 0), M_obs), ("arriba", (3.1, .45, .45), (0, 3.9, 0), M_obs),
                        ("abajo", (3.1, .45, .45), (0, .22, 0), M_obs)):
        o = box(f"{name}_{nm}", s, p, m, COL["Portales"])
        o.parent = g
    if flat:
        g.rotation_euler.x = -math.pi / 2
        for o in g.children:            # acostado: centrado en el punto
            o.location.z -= 2.05
    g.scale = (.001, .001, .001)
    for t0, t1 in apariciones:
        for t, s in ((t0, .001), (t0 + .2, 1.0), (t1, 1.0), (t1 + .2, .001)):
            g.scale = (s, s, s)
            g.keyframe_insert("scale", frame=fr(t))
    return g


T_ = G.T
portal("Portal_mapa", MAP_OFF + gb((0, G.PORT_M, 1.9)), 0, True, [(T_["pin2"], T_["pin2Off"])])
portal("Portal_victima", gb((G.CAR["x"], G.PORT_V, G.CAR["z"])), 0, True, [(T_["pv"], T_["pvOff"])])
portal("Portal_javi", gb((G.PIV["x"], G.F15, -4.5)), math.pi, False, [(T_["pj"], T_["pjOff"])])

# el agujero del mapa y la rotura del cielo (solo para ver; en el juego los dibuja el código)
def roto(name, pos_world, r, m, t0, t1, seed):
    q = random.Random(seed)
    n = 22
    bm = bmesh.new()
    vs = [bm.verts.new(((r * (1.0 if i % 2 else .62) * q.uniform(.8, 1.15)) * math.cos(i / n * 2 * math.pi), (r * (1.0 if i % 2 else .62) * q.uniform(.8, 1.15)) * math.sin(i / n * 2 * math.pi), 0)) for i in range(n)]
    bm.faces.new(vs)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(m)
    ob = bpy.data.objects.new(name, me)
    ob.location = pos_world
    COL["Portales"].objects.link(ob)
    for t, sc_ in ((0, .001), (t0 - .01, .001), (t0 + .06, 1), (t1, 1), (t1 + .1, .001)):
        ob.scale = (sc_, sc_, sc_)
        ob.keyframe_insert("scale", frame=fr(t))
    return ob


roto("Agujero_mapa", MAP_OFF + gb((0, .02, 2.45)), 2.0, mat("Agujero", "#e0715a", emit=1.2), T_["hueco"], T_["cutIn"] + .3, 3)
roto("Cielo_roto", gb((G.HUECO_B[0], G.CIELO_Y, G.HUECO_B[1])), 5.5, mat("Cielo_roto", "#dff2ff", emit=5), T_["cutIn"], T_["azotea"] + .3, 5)

# ----------------------------------------------------------------------------- personajes y su animación (tramos de las películas BBS)
javi = R.crear_rig("Javi", SKIN_J, COL["Personajes"], lanza=True)
vic = R.crear_rig("Victima", SKIN_V, COL["Personajes"], lanza=False)
TIMES = A_TIMES
POSES, ROOT = {}, {}
for arm in (javi, vic):
    arm.animation_data_create()
    prevq = {}
    POSES[arm.name] = [w for (_, _, _, w) in A_FR[arm.name]]
    ROOT[arm.name] = [(sp, r, y) for (sp, r, y, _) in A_FR[arm.name]]
    for t, W in zip(TIMES, POSES[arm.name]):
        R.keyframe_pose(arm, fr(t), W, prevq)
    act = arm.animation_data.action
    act.name = arm.name + "_CaidaLibre"
sc["dur"] = G.DUR
sc["impactos"] = json.dumps(G.T["impactos"])
sc["lineas"] = json.dumps(G.T["lineas"])
sc["caras"] = json.dumps({"j": G.T.get("caras_j", []), "v": G.T.get("caras_v", [])})
sc["espalda"] = json.dumps(G.T.get("espalda", []))

# recorrido (raíz) cuadro a cuadro: posición y giro del objeto armature
for arm in (javi, vic):
    prev = None
    for t, (sp, p, yaw) in zip(TIMES, ROOT[arm.name]):
        if prev is not None:
            yaw = prev + ((yaw - prev + math.pi) % (2 * math.pi) - math.pi)
        prev = yaw
        arm.location = to_world(sp, p)
        arm.rotation_euler = (0, 0, yaw)
        arm.keyframe_insert("location", frame=fr(t), group="Recorrido")
        arm.keyframe_insert("rotation_euler", frame=fr(t), group="Recorrido")


def joint_world(nm, i, b, local=(0, 0, 0)):
    """punto de un hueso (px en su marco) en coordenadas de Blender, en el cuadro i"""
    W = POSES[nm][i][b]
    c = [sum(W[r][k] * (*local, 1)[k] for k in range(4)) * C.PX for r in range(3)]
    sp, p, yaw = ROOT[nm][i]
    cy, sy = math.cos(yaw), math.sin(yaw)
    return to_world(sp, (p[0] + c[0] * cy + c[2] * sy, p[1] + c[1], p[2] - c[0] * sy + c[2] * cy))


# aplastado del auto: el techo se hunde con la forma del cuerpo que cae encima (pies-cadera-cuello-cabeza)
i_car = min(range(len(TIMES)), key=lambda i: abs(TIMES[i] - (G.BEATS[3] + .3)))
inv = auto.matrix_world.inverted()
cuerpo = [inv @ joint_world("Victima", i_car, b, l) for b, l in (("right_leg", (0, -12, 0)), ("left_leg", (0, -12, 0)), ("low_body", (0, 0, 0)),
                                                                  ("body", (0, -6, 0)), ("head", (0, 0, 0)), ("head", (0, 8, 0)))]
segs = [(cuerpo[0], cuerpo[2]), (cuerpo[1], cuerpo[2]), (cuerpo[2], cuerpo[3]), (cuerpo[3], cuerpo[4]), (cuerpo[4], cuerpo[5])]


def bajo_cuerpo(c):
    """(distancia en planta al cuerpo, altura del cuerpo ahí)"""
    best = (9e9, 0.0)
    for a, b in segs:
        ab = (b - a).xy
        u = 0.0 if ab.length_squared < 1e-9 else max(0.0, min(1.0, (c.xy - a.xy).dot(ab) / ab.length_squared))
        q = a.lerp(b, u)
        d = (c.xy - q.xy).length
        if d < best[0]:
            best = (d, q.z)
    return best


for i, v in enumerate(auto.data.vertices):
    c = v.co
    d, zc = bajo_cuerpo(c)
    w = max(0.0, 1 - d / 1.35) ** 1.3
    techo = c.z > .95
    meta = zc - .2                     # el techo queda justo debajo de la espalda
    dz = min(0.0, meta - c.z) * w if techo else (-.16 * w if c.z > .3 else 0.0)
    if techo and d < 1.6:
        dz = min(dz, -.08 * (1 - d / 1.6))   # todo el techo se arruga un poco
    bulge = .07 * w if .3 < c.z < 1.0 else 0.0
    sk.data[i].co = Vector((c.x, c.y * (1 + bulge), c.z + dz))
print("AVISO aplastado: cuerpo a", round(min(p.z for p in cuerpo), 2), "-", round(max(p.z for p in cuerpo), 2), "m sobre el auto")


def chest_game(Ws, root, i):
    """pecho (torso local (0,-6,0) px del hueso body) en coordenadas del juego del espacio actual"""
    W = Ws[i]["body"]
    c = [sum(W[r][k] * (0, -6, 0, 1)[k] for k in range(4)) * C.PX for r in range(3)]
    sp, p, yaw = root[i]
    cy, sy = math.cos(yaw), math.sin(yaw)
    return sp, (p[0] + c[0] * cy + c[2] * sy, p[1] + c[1], p[2] - c[0] * sy + c[2] * cy)


class _Suj:
    pass


CH = {nm: [chest_game(POSES[nm], ROOT[nm], i)[1] for i in range(len(TIMES))] for nm in ("Javi", "Victima")}
RT = {nm: [r for (_, r, _) in ROOT[nm]] for nm in ("Javi", "Victima")}


def _suave(lst, i, r=3):
    """promedio centrado (±r cuadros, triangular) sin cruzar un cambio de espacio"""
    sp = ROOT["Javi"][i][0]
    acc, n = [0.0, 0.0, 0.0], 0.0
    for j in range(i - r, i + r + 1):
        if 0 <= j < len(lst) and ROOT["Javi"][j][0] == sp:
            w = 1 - abs(j - i) / (r + 1)
            acc = [acc[k] + lst[j][k] * w for k in range(3)]
            n += w
    return tuple(a / n for a in acc)


SM = {nm: [_suave(CH[nm], i) for i in range(len(TIMES))] for nm in CH}
SR = {nm: [_suave(RT[nm], i) for i in range(len(TIMES))] for nm in RT}


def sujetos(t):
    i = min(len(TIMES) - 2, int(t * FPS))
    u = max(0.0, min(1.0, t * FPS - i))
    mismo = ROOT["Javi"][i][0] == ROOT["Javi"][i + 1][0]

    def L(a, b):
        return a if not mismo else tuple(a[k] + (b[k] - a[k]) * u for k in range(3))
    S = _Suj()
    S.A, S.V = L(SM["Javi"][i], SM["Javi"][i + 1]), L(SM["Victima"][i], SM["Victima"][i + 1])
    S.J, S.VR = L(SR["Javi"][i], SR["Javi"][i + 1]), L(SR["Victima"][i], SR["Victima"][i + 1])
    yj, yv = ROOT["Javi"][i][2], ROOT["Victima"][i][2]
    S.jy = yj + ((ROOT["Javi"][i + 1][2] - yj) * u if mismo else 0)
    S.vy = yv + ((ROOT["Victima"][i + 1][2] - yv) * u if mismo else 0)
    S.M = tuple((S.A[k] + S.V[k]) / 2 for k in range(3))
    return S


# ----------------------------------------------------------------------------- cámaras: una por plano, cortes con marcadores
starts = [round(s[0] * FPS) / FPS for s in G.SHOTS]
G.SHOTS = [(st,) + tuple(s[1:]) for st, s in zip(starts, G.SHOTS)]
samples = G.bake_camera(sujetos, dt=1 / 120)
by_frame = {f: samples[5 * f] for f in range(sc.frame_end + 1) if 5 * f < len(samples)}   # 120 Hz / 24 = 5
cams = []
for i, (t0, nombre, sp) in enumerate(s[:3] for s in G.SHOTS):
    cd = bpy.data.cameras.new(f"Cam_{i:02d}_{nombre}")
    cd.sensor_fit, cd.sensor_height, cd.clip_start, cd.clip_end = "VERTICAL", 24.0, .05, 1200
    co = bpy.data.objects.new(f"Cam_{i:02d}_{nombre}", cd)
    COL["Camaras"].objects.link(co)
    co.rotation_mode = "QUATERNION"
    co["espacio"] = sp
    cams.append(co)
    f0 = int(round(t0 * FPS))
    f1 = int(round(G.SHOTS[i + 1][0] * FPS)) if i + 1 < len(G.SHOTS) else sc.frame_end
    prevq = None
    for f in range(f0, max(f0 + 1, f1)):
        if f not in by_frame:
            continue
        t, si, p, l, fov, rl = by_frame[f]
        P, Lk = to_world(sp, p), to_world(sp, l)
        fwd = (Lk - P).normalized()
        right = fwd.cross(Vector((0, 0, 1)))
        if right.length < 1e-6:
            right = Vector((1, 0, 0))
        right.normalize()
        up = right.cross(fwd)
        M = Matrix((right, up, -fwd)).transposed() @ Matrix.Rotation(rl, 3, "Z")
        q = M.to_quaternion()
        if prevq is not None and prevq.dot(q) < 0:
            q.negate()
        prevq = q
        co.location, co.rotation_quaternion = P, q
        cd.lens = 12.0 / math.tan(math.radians(fov) / 2)
        co.keyframe_insert("location", frame=f)
        co.keyframe_insert("rotation_quaternion", frame=f)
        cd.keyframe_insert("lens", frame=f)
    m = sc.timeline_markers.new(f"cam_{i:02d}", frame=f0)
    m.camera = co
sc.camera = cams[0]

# eventos del juego (marcadores; se exportan por nombre)
for nm, t in G.EVENTOS.items():
    sc.timeline_markers.new(nm, frame=int(round(t * FPS)))
for k, t in G.ROTURAS.items():
    if f"b{k}" not in G.EVENTOS:
        sc.timeline_markers.new(f"b{k}", frame=int(round(t * FPS)))

# ----------------------------------------------------------------------------- colisión del cuerpo de la víctima (sigue al hueso low_body)
bm = bmesh.new()
bmesh.ops.create_cube(bm, size=1.0)
for v in bm.verts:
    v.co = Vector((v.co.x * .5, v.co.y * 1.9, v.co.z * .3))   # ejes del hueso: Y = a lo largo del cuerpo
me = bpy.data.meshes.new("Colision_victima")
bm.to_mesh(me)
bm.free()
colv = bpy.data.objects.new("Colision_victima", me)
COL["Fisica"].objects.link(colv)
colv.display_type = "WIRE"
colv.hide_render = True
bone = vic.data.bones["low_body"]
colv.parent, colv.parent_type, colv.parent_bone = vic, "BONE", "low_body"
colv.matrix_parent_inverse = Matrix.Identity(4)
colv.matrix_basis = Matrix.Translation((0, .25 - bone.length, 0))
rigid(colv, "ACTIVE", "BOX", mass=80, kinematic=True)

# ----------------------------------------------------------------------------- mundo de física
rbw = sc.rigidbody_world
rbw.substeps_per_frame, rbw.solver_iterations = 12, 20
rbw.point_cache.frame_start, rbw.point_cache.frame_end = 1, sc.frame_end
rbw.time_scale = 1.0

sc.frame_set(0)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=OUT)
try:
    bpy.ops.file.make_paths_relative()
    bpy.ops.wm.save_mainfile()
except Exception as ex:
    print("rutas relativas:", ex)
print("ESCENA_OK", OUT, "objetos:", len(bpy.data.objects))
