"""Esqueleto estilo juego dentro de Blender (se usa desde los scripts que corren en Blender).

Arma un armature con los huesos de BBS (anchor, low_anchor, low_body, body, head, brazos, piernas y
right_arm_item = la lanza) y las piezas del modelo R6 del juego con su skin (misma caja y mismas UV que
buildModel de js/graficos/materiales_peleador.js). Pasa poses entre Blender y los valores del juego.
"""
import math

import bpy
import bmesh
from mathutils import Matrix, Vector

import cine_comun as C

RB = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))   # juego -> Blender
RBt = RB.transposed()
_DOWN = Matrix(((-1, 0, 0), (0, -1, 0), (0, 0, 1)))   # el hueso apunta hacia abajo (brazos y piernas)
_FWD = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))     # el hueso apunta hacia +Z del juego (la lanza)
LEN = {"anchor": .3, "low_anchor": .25, "low_body": .7, "body": .3, "head": .5, "right_arm": .62, "left_arm": .62,
       "right_arm_item": 1.3, "right_leg": .75, "left_leg": .75}


def _O(b):
    if b in ("right_arm", "left_arm", "right_leg", "left_leg"):
        return _DOWN
    if b == "right_arm_item":
        return _FWD
    return Matrix.Identity(3)


def w_to_bone(Wl, b):
    """matriz mundo del juego (px) -> matriz del hueso en el espacio del armature (Blender)"""
    M3 = Matrix([row[:3] for row in Wl[:3]])
    out = (RB @ M3 @ _O(b)).to_4x4()
    out.translation = RB @ Vector((Wl[0][3], Wl[1][3], Wl[2][3])) * C.PX
    return out


def bone_to_w(Mb, b):
    R = RBt @ Mb.to_3x3().normalized() @ _O(b).transposed()
    t = RBt @ Mb.translation / C.PX
    return [[R[i][0], R[i][1], R[i][2], t[i]] for i in range(3)] + [[0.0, 0.0, 0.0, 1.0]]


# ----------------------------------------------------------------------------- cajas con UV de skin (BoxGeometry de three.js)
def _face_rects(u, v, w, h, d):
    return {"right": (u, v + d, d, h), "front": (u + d, v + d, w, h), "left": (u + d + w, v + d, d, h),
            "back": (u + 2 * d + w, v + d, w, h), "top": (u + d, v, w, d), "bottom": (u + d + w, v, w, d)}


# (ejes u, v, w, udir, vdir, ancho, alto, profundidad) igual que BoxGeometry: +X, -X, +Y, -Y, +Z, -Z
_PLANES = [("z", "y", "x", -1, -1, "d", "h", "w", 1), ("z", "y", "x", 1, -1, "d", "h", "w", -1),
           ("x", "z", "y", 1, 1, "w", "d", "h", 1), ("x", "z", "y", 1, -1, "w", "d", "h", -1),
           ("x", "y", "z", 1, -1, "w", "h", "d", 1), ("x", "y", "z", -1, -1, "w", "h", "d", -1)]


def skin_box(w, h, d, u, v, th, inflate, center):
    """-> (vértices en px del juego, caras, uv por esquina) de una caja con la skin del juego"""
    R = _face_rects(u, v, w, h, d)
    order = [R["left"], R["right"], R["top"], R["bottom"], R["front"], R["back"]]
    size = {"w": w + inflate, "h": h + inflate, "d": d + inflate}
    idx = {"x": 0, "y": 1, "z": 2}
    verts, faces, uvs, e = [], [], [], 0.02
    for fi, (ua, va, wa, ud, vd, sw, sh, sd, sgn) in enumerate(_PLANES):
        W, H, D = size[sw], size[sh], size[sd] * sgn
        base = len(verts)
        x0, y0, fw, fh = order[fi]
        corner_uv = []
        for iy in range(2):
            for ix in range(2):
                p = [0.0, 0.0, 0.0]
                p[idx[ua]] = (ix * W - W / 2) * ud
                p[idx[va]] = (iy * H - H / 2) * vd
                p[idx[wa]] = D / 2
                verts.append((p[0] + center[0], p[1] + center[1], p[2] + center[2]))
                a, b = ix, 1 - iy
                corner_uv.append(((x0 + e + a * (fw - 2 * e)) / 64.0, 1 - (y0 + e + (1 - b) * (fh - 2 * e)) / th))
        faces.append((base + 0, base + 2, base + 3, base + 1))
        uvs.append((corner_uv[0], corner_uv[2], corner_uv[3], corner_uv[1]))
    return verts, faces, uvs


def _skin_material(name, img):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image, tex.interpolation = img, "Closest"
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
    bsdf.inputs["Roughness"].default_value = .75
    try:
        mat.surface_render_method = "DITHERED"
    except Exception:
        pass
    return mat


def _color_material(name, rgb, emit=0.0):
    mat = bpy.data.materials.get(name)
    if mat:
        return mat
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*rgb, 1)
    bsdf.inputs["Roughness"].default_value = .6
    if emit:
        bsdf.inputs["Emission Color"].default_value = (*rgb, 1)
        bsdf.inputs["Emission Strength"].default_value = emit
    mat.diffuse_color = (*rgb, 1)
    return mat


def hex_rgb(h):
    h = h.lstrip("#")
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb)


# piezas del modelo R6 del juego: (hueso, tamaño, uv, centro en el marco del hueso (px), uv de la capa, inflado)
PARTS = [("body", (8, 12, 4), (16, 16), (0, -6, 0), (16, 32), .5),
         ("head", (8, 8, 8), (0, 0), (0, 4, 0), (32, 0), 1.0),
         ("right_arm", (4, 12, 4), (40, 16), (0, -4, 0), (40, 32), .5),
         ("left_arm", (4, 12, 4), (32, 48), (0, -4, 0), (48, 48), .5),
         ("right_leg", (4, 12, 4), (0, 16), (0, -6, 0), (0, 32), .5),
         ("left_leg", (4, 12, 4), (16, 48), (0, -6, 0), (0, 48), .5)]
LEGACY_UV = {"left_arm": (40, 16), "left_leg": (0, 16)}

# lanza de vóxeles (buildSpear de js/graficos/armas.js): (y, z, color) en px, x = 0, apunta a +Z del agarre
def spear_voxels():
    vox = []
    for z in range(-11, 17):
        vox.append((0, z, "#c9a94a" if z == -11 else ("#3b2a1a" if -3 <= z <= 2 else ("#7a5230" if z % 2 else "#8f6339"))))
    for y, z in ((1, 16), (-1, 16), (1, 17), (-1, 17), (0, 17)):
        vox.append((y, z, "#c9a94a"))
    for i, w in enumerate([1, 2, 2, 2, 1, 1, 0, 0]):
        for y in range(-w, w + 1):
            vox.append((y, 18 + i, "#2bb3a8" if (w and abs(y) == w) else ("#9ff7ef" if y == 0 else "#4ee6d6")))
    vox.append((0, 26, "#e0fffb"))
    return vox


def _parent_to_bone(obj, arm, b):
    bone = arm.data.bones[b]
    obj.parent, obj.parent_type, obj.parent_bone = arm, "BONE", b
    obj.matrix_parent_inverse = Matrix.Identity(4)
    obj.matrix_basis = Matrix.Translation((0, -bone.length, 0)) @ bone.matrix_local.inverted() @ Matrix.Translation(obj.location)


def crear_rig(name, skin_path, coll, lanza=False, tinte=None):
    """Crea el armature + las piezas con la skin. Devuelve el objeto armature."""
    arm_data = bpy.data.armatures.new(name)
    arm = bpy.data.objects.new(name, arm_data)
    coll.objects.link(arm)
    arm.show_in_front = True
    arm_data.display_type = "OCTAHEDRAL"
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")
    W0 = C.world({})
    for b in C.ORDER:
        eb = arm_data.edit_bones.new(b)
        eb.head, eb.tail = (0, 0, 0), (0, LEN[b], 0)
        eb.matrix = w_to_bone(W0[b], b)
        par = C.TREE[b][1]
        if par:
            eb.parent = arm_data.edit_bones[par]
            eb.use_connect = False
    bpy.ops.object.mode_set(mode="OBJECT")
    for pb in arm.pose.bones:
        pb.rotation_mode = "QUATERNION"

    img = bpy.data.images.load(skin_path, check_existing=True)
    th = img.size[1] or 64
    mat = _skin_material("Piel_" + name, img)
    if tinte:
        mat.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value = (*tinte, 1)
    for b, (w, h, d), uv, cen, ouv, infl in PARTS:
        if th == 32 and b in LEGACY_UV:
            uv = LEGACY_UV[b]
        Wb = W0[b]
        head_px = (Wb[0][3], Wb[1][3], Wb[2][3])
        V, F, U = [], [], []
        layers = [(uv, 0.0)] + ([] if th == 32 else [(ouv, infl)])
        for (uu, vv), inf in layers:
            v, f, u = skin_box(w, h, d, uu, vv, th, inf, cen)
            off = len(V)
            V += v
            F += [tuple(i + off for i in face) for face in f]
            U += u
        # px del hueso (en reposo, sin giro) -> Blender, relativo a la cabeza del hueso
        verts = [RB @ Vector(p) * C.PX for p in V]
        me = bpy.data.meshes.new(f"{name}_{b}")
        me.from_pydata([tuple(v) for v in verts], [], F)
        uvl = me.uv_layers.new(name="UV")
        li = 0
        for poly, cuv in zip(me.polygons, U):
            for k in range(poly.loop_total):
                uvl.data[poly.loop_start + k].uv = cuv[k]
                li += 1
        me.materials.append(mat)
        ob = bpy.data.objects.new(f"{name}_{b}", me)
        coll.objects.link(ob)
        ob.location = RB @ Vector(head_px) * C.PX
        _parent_to_bone(ob, arm, b)
    if lanza:
        bm = bmesh.new()
        mats = {}
        Wi = W0["right_arm_item"]
        for y, z, col in spear_voxels():
            if col not in mats:
                mats[col] = len(mats)
            r = bmesh.ops.create_cube(bm, size=C.PX)
            for vv in r["verts"]:
                vv.co += Vector((0, y * C.PX, z * C.PX))
            for fc in {f for vv in r["verts"] for f in vv.link_faces}:
                fc.material_index = mats[col]
        # marco del agarre (juego) -> Blender, en reposo
        R = RB @ Matrix([row[:3] for row in Wi[:3]])
        for vv in bm.verts:
            vv.co = R @ vv.co
        me = bpy.data.meshes.new(name + "_lanza")
        bm.to_mesh(me)
        bm.free()
        for col in mats:
            me.materials.append(_color_material("Lanza_" + col, hex_rgb(col), emit=2.0 if col in ("#9ff7ef", "#e0fffb", "#4ee6d6") else 0.0))
        ob = bpy.data.objects.new(name + "_lanza", me)
        coll.objects.link(ob)
        ob.location = RB @ Vector((Wi[0][3], Wi[1][3], Wi[2][3])) * C.PX
        _parent_to_bone(ob, arm, "right_arm_item")
    return arm


# ----------------------------------------------------------------------------- poses
def pose_matrices(arm, W):
    """matrices mundo del juego -> matrix_basis de cada hueso"""
    Pm = {b: w_to_bone(W[b], b) for b in C.ORDER}
    out = {}
    for b in C.ORDER:
        bone = arm.data.bones[b]
        if bone.parent:
            basis = (bone.parent.matrix_local.inverted() @ bone.matrix_local).inverted() @ Pm[bone.parent.name].inverted() @ Pm[b]
        else:
            basis = bone.matrix_local.inverted() @ Pm[b]
        out[b] = basis
    return out


def keyframe_pose(arm, frame, W, prevq):
    for b, basis in pose_matrices(arm, W).items():
        loc, q, _ = basis.decompose()
        if b in prevq and prevq[b].dot(q) < 0:
            q.negate()
        prevq[b] = q.copy()
        pb = arm.pose.bones[b]
        pb.location, pb.rotation_quaternion = loc, q
        pb.keyframe_insert("location", frame=frame, group=b)
        pb.keyframe_insert("rotation_quaternion", frame=frame, group=b)


def read_world(arm_eval):
    """armature evaluado -> {hueso: matriz mundo del juego (px)}"""
    return {b: bone_to_w(arm_eval.pose.bones[b].matrix, b) for b in C.ORDER}
