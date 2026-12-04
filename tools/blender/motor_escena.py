# Motor para ver las cinemáticas de CalFight en Blender, fuera del juego.
# Reproduce el rig del juego (js/graficos/materiales_peleador.js + Animator.apply en js/game.js): mismas piezas, mismas articulaciones,
# mismo orden de rotación y las mismas unidades (1 px = 1/16). Las poses son las MISMAS que usa el juego, así lo que se ve aquí es lo que se verá allí.
# Ejes: el juego usa three.js (x, y arriba, z adelante). Blender usa (x, -z, y): la conversión se hace en C.
import bpy, math, os, sys
from mathutils import Matrix, Vector, Quaternion

PX = 1 / 16
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))   # three -> blender
Ci = C.inverted()

BASE = dict(ix=0, iy=0, iz=0, tx=0, ty=0, tz=0, hx=0, hy=0, hz=0, bx=0, by=-1.4, bz=0, alx=-.85, aly=.15, alz=-.25, arx=-.85, ary=-.15, arz=.18,
            llx=-.32, lly=0, llz=.10, lrx=.28, lry=0, lrz=-.10, sx=.85, sy=0, sz=0, spx=0, spy=0, spz=0, ssc=1,
            tpx=0, tpy=0, tpz=0, hpx=0, hpy=0, hpz=0, alpx=0, alpy=0, alpz=0, arpx=0, arpy=0, arpz=0, llpx=0, llpy=0, llpz=0, lrpx=0, lrpy=0, lrpz=0,
            als=1, ars=1, lls=1, lrs=1, tscx=1, tscy=1, tscz=1, hscx=1, hscy=1, hscz=1)
JOINTS = list(BASE)


def P(**o):
    d = dict(BASE); d.update(o); return d


# ---------- interpolación (misma que el juego: Hermite con tangentes monótonas) ----------
def _slope(t0, t1, t2, v0, v1, v2):
    h0, h1 = t1 - t0, t2 - t1
    if h0 <= 0 or h1 <= 0: return 0
    d0, d1 = (v1 - v0) / h0, (v2 - v1) / h1
    if d0 * d1 <= 0: return 0
    w0, w1 = 2 * h1 + h0, h1 + 2 * h0
    return (w0 + w1) / (w0 / d0 + w1 / d1)


def herm(keys, t, get, n):
    """keys = [(t, ...)], get(k, j) valor del canal j de la clave k."""
    N = len(keys)
    if t <= keys[0][0]: return [get(keys[0], j) for j in range(n)]
    if t >= keys[-1][0]: return [get(keys[-1], j) for j in range(n)]
    i = 0
    while i < N - 2 and t >= keys[i + 1][0]: i += 1
    k0, k1, k2, k3 = keys[max(0, i - 1)], keys[i], keys[i + 1], keys[min(N - 1, i + 2)]
    h = k2[0] - k1[0]; s = (t - k1[0]) / h; s2 = s * s; s3 = s2 * s
    h00, h10, h01, h11 = 2 * s3 - 3 * s2 + 1, s3 - 2 * s2 + s, -2 * s3 + 3 * s2, s3 - s2
    out = []
    for j in range(n):
        p1, p2 = get(k1, j), get(k2, j)
        m1 = 0 if i == 0 else _slope(k0[0], k1[0], k2[0], get(k0, j), p1, p2) * h
        m2 = 0 if i + 2 >= N else _slope(k1[0], k2[0], k3[0], p1, p2, get(k3, j)) * h
        out.append(h00 * p1 + h10 * m1 + h01 * p2 + h11 * m2)
    return out


def sample_pose(keys, t):
    v = herm(keys, t, lambda k, j: k[1].get(JOINTS[j], BASE[JOINTS[j]]), len(JOINTS))
    return dict(zip(JOINTS, v))


def sample_pos(keys, t):
    return herm(keys, t, lambda k, j: k[1 + j], 4)   # x, y, z, yaw


# ---------- matrices three.js ----------
def T(x, y, z): return Matrix.Translation((x, y, z))
def Rx(a): return Matrix.Rotation(a, 4, 'X')
def Ry(a): return Matrix.Rotation(a, 4, 'Y')
def Rz(a): return Matrix.Rotation(a, 4, 'Z')
def Rxyz(a, b, c): return Rx(a) @ Ry(b) @ Rz(c)        # three.js Euler 'XYZ'
def S(x, y, z): return Matrix(((x, 0, 0, 0), (0, y, 0, 0), (0, 0, z, 0), (0, 0, 0, 1)))


def rig_matrices(x, pos, yaw, slim=False, vel=None):
    """Devuelve {pieza: matriz three-space del ORIGEN de la pieza} para una pose x en la posición pos (x,y,z) y giro yaw."""
    aw = 3 if slim else 4; ax = 4 + aw / 2
    root = T(*pos) @ Ry(yaw)
    lie = min(1, abs(math.sin(x['ix'])))
    vel = vel or {}; sm = lambda j: 1 + min(.32, abs(vel.get(j, 0)) / 48)   # smear y aplastado: igual que Animator.apply del juego
    sq = max(-.07, min(.11, -x['by'] / 40 - vel.get('by', 0) / 900))
    inner = root @ T(x['bx'] * PX, (16 + x['by']) * PX * (1 - lie * .78), x['bz'] * PX) @ Rxyz(x['ix'], x['iy'], x['iz']) @ S(1 + sq * .6, 1 - sq, 1 + sq * .6)
    torso = inner @ T(x['tpx'] * PX, (-4 + x['tpy']) * PX, x['tpz'] * PX) @ Rxyz(x['tx'], x['ty'], x['tz']) @ S(x['tscx'], x['tscy'], x['tscz'])
    head = torso @ T(x['hpx'] * PX, (12 + x['hpy']) * PX, x['hpz'] * PX) @ Rxyz(x['hx'], x['hy'], x['hz']) @ S(x['hscx'], x['hscy'], x['hscz'])
    armR = torso @ T((-ax + x['arpx']) * PX, (10 + x['arpy']) * PX, x['arpz'] * PX) @ Rxyz(x['arx'], x['ary'], x['arz']) @ S(1, x['ars'] * sm('arx'), 1)
    armL = torso @ T((ax + x['alpx']) * PX, (10 + x['alpy']) * PX, x['alpz'] * PX) @ Rxyz(x['alx'], x['aly'], x['alz']) @ S(1, x['als'] * sm('alx'), 1)
    legR = inner @ T((-2 + x['lrpx']) * PX, (-4 + x['lrpy']) * PX, x['lrpz'] * PX) @ Rxyz(x['lrx'], x['lry'], x['lrz']) @ S(1, x['lrs'] * sm('lrx'), 1)
    legL = inner @ T((2 + x['llpx']) * PX, (-4 + x['llpy']) * PX, x['llpz'] * PX) @ Rxyz(x['llx'], x['lly'], x['llz']) @ S(1, x['lls'] * sm('llx'), 1)
    hand = armR @ T(0, -10 * PX, 0)
    grip = hand @ T(x['spx'] * PX, x['spy'] * PX, x['spz'] * PX) @ Rxyz(x['sx'], x['sy'], x['sz']) @ S(x['ssc'], x['ssc'], x['ssc'])
    return dict(inner=inner, torso=torso, head=head, armR=armR, armL=armL, legR=legR, legL=legL, spear=grip)


# ---------- modelos ----------
def face_rects(u, v, w, h, d):
    return dict(right=(u, v + d, d, h), front=(u + d, v + d, w, h), left=(u + d + w, v + d, d, h), back=(u + 2 * d + w, v + d, w, h), top=(u + d, v, w, d), bottom=(u + d + w, v, w, d))


def box_mesh(name, w, h, d, u, v, offy, inflate, mat):
    """Caja con el UV de skin de Minecraft (igual que boxUV del juego). Centrada en x/z; offy = centro en y (px)."""
    import bmesh
    mesh = bpy.data.meshes.new(name); bm = bmesh.new(); uvl = bm.loops.layers.uv.new('uv')
    hw, hh, hd = (w + inflate) / 2 * PX, (h + inflate) / 2 * PX, (d + inflate) / 2 * PX; cy = offy * PX
    R = face_rects(u, v, w, h, d)
    # (cara, normal, 4 vértices en three-space, fn(vértice)->(fracción horizontal, fracción vertical))
    def corner(sx, sy, sz): return (sx * hw, cy + sy * hh, sz * hd)
    faces = [
        ('front', [(-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)], lambda p: ((p[0] + hw) / (2 * hw), (cy + hh - p[1]) / (2 * hh))),
        ('back', [(1, -1, -1), (-1, -1, -1), (-1, 1, -1), (1, 1, -1)], lambda p: ((hw - p[0]) / (2 * hw), (cy + hh - p[1]) / (2 * hh))),
        ('left', [(1, -1, 1), (1, -1, -1), (1, 1, -1), (1, 1, 1)], lambda p: ((hd - p[2]) / (2 * hd), (cy + hh - p[1]) / (2 * hh))),   # cara +x usa el rect "left"
        ('right', [(-1, -1, -1), (-1, -1, 1), (-1, 1, 1), (-1, 1, -1)], lambda p: ((p[2] + hd) / (2 * hd), (cy + hh - p[1]) / (2 * hh))),
        ('top', [(-1, 1, 1), (1, 1, 1), (1, 1, -1), (-1, 1, -1)], lambda p: ((p[0] + hw) / (2 * hw), (hd - p[2]) / (2 * hd))),
        ('bottom', [(-1, -1, -1), (1, -1, -1), (1, -1, 1), (-1, -1, 1)], lambda p: ((p[0] + hw) / (2 * hw), (p[2] + hd) / (2 * hd))),
    ]
    for fname, vs, fn in faces:
        verts = [bm.verts.new(Vector(corner(*c))) for c in vs]
        f = bm.faces.new(verts); x0, y0, fw, fh = R[fname]
        for lp, vt in zip(f.loops, verts):
            fx, fy = fn(vt.co); ix, iy = x0 + fx * fw, y0 + fy * fh
            lp[uvl].uv = (ix / 64, 1 - iy / 64)
    bm.normal_update(); bm.to_mesh(mesh); bm.free()
    ob = bpy.data.objects.new(name, mesh); ob.data.materials.append(mat); bpy.context.scene.collection.objects.link(ob)
    for p in mesh.polygons: p.use_smooth = False
    return ob


def skin_material(name, path, cutout=False):
    img = bpy.data.images.load(path, check_existing=True); img.alpha_mode = 'STRAIGHT'
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); bs = nt.nodes.new('ShaderNodeBsdfPrincipled'); tx = nt.nodes.new('ShaderNodeTexImage')
    tx.image = img; tx.interpolation = 'Closest'
    bs.inputs['Roughness'].default_value = .85
    nt.links.new(tx.outputs['Color'], bs.inputs['Base Color'])
    if cutout: nt.links.new(tx.outputs['Alpha'], bs.inputs['Alpha'])
    nt.links.new(bs.outputs['BSDF'], out.inputs['Surface'])
    try: m.surface_render_method = 'DITHERED'
    except Exception: pass
    if cutout:
        try: m.blend_method = 'CLIP'
        except Exception: pass
    return m


def color_material(name, rgb, emit=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; bs = m.node_tree.nodes['Principled BSDF']
    bs.inputs['Base Color'].default_value = (*rgb, 1); bs.inputs['Roughness'].default_value = .8
    if emit:
        for k in ('Emission Color', 'Emission'):
            if k in bs.inputs: bs.inputs[k].default_value = (*rgb, 1); break
        if 'Emission Strength' in bs.inputs: bs.inputs['Emission Strength'].default_value = emit
    return m


class Peleador:
    def __init__(self, nombre, skin_path, spear=False, slim=False):
        self.slim = slim; aw = 3 if slim else 4
        base = skin_material(nombre + '_skin', skin_path); over = skin_material(nombre + '_over', skin_path, True)
        self.parts = {}; self.over = {}
        spec = {'torso': (8, 12, 4, 16, 16, 16, 32, 6), 'head': (8, 8, 8, 0, 0, 32, 0, 4), 'armR': (aw, 12, 4, 40, 16, 40, 32, -4), 'armL': (aw, 12, 4, 32, 48, 48, 48, -4),
                'legR': (4, 12, 4, 0, 16, 0, 32, -6), 'legL': (4, 12, 4, 16, 48, 0, 48, -6)}
        for k, (w, h, d, u, v, ou, ov, oy) in spec.items():
            self.parts[k] = box_mesh(nombre + '_' + k, w, h, d, u, v, oy, 0, base)
            self.over[k] = box_mesh(nombre + '_' + k + '_cap', w, h, d, ou, ov, oy, 1 if k == 'head' else .5, over)
        self.spear = build_spear() if spear else None

    def poner(self, x, pos, yaw, vel=None):
        M = rig_matrices(x, pos, yaw, self.slim, vel)
        # las cajas están hechas con números en ejes del juego: su matriz es C @ M; la lanza (hijos ya en ejes de Blender) usa C @ M @ Ci
        for k, ob in self.parts.items(): ob.matrix_world = C @ M[k]
        for k, ob in self.over.items(): ob.matrix_world = C @ M[k]
        if self.spear: self.spear.matrix_world = (C @ M['spear']) @ Ci

    def visible(self, v):
        for ob in list(self.parts.values()) + list(self.over.values()) + ([self.spear] if self.spear else []):
            ob.hide_render = not v; ob.hide_viewport = not v


def build_spear():
    # lanza del juego: asta de madera z -11..16 (px), cuera dorada, hoja cristalina z 18..26 (aplastada en x)
    parent = bpy.data.objects.new('lanza', None); bpy.context.scene.collection.objects.link(parent)
    wood1, wood2, dark, gold = color_material('w1', (.48, .32, .19)), color_material('w2', (.56, .39, .22)), color_material('dk', (.23, .16, .1)), color_material('gold', (.79, .66, .29))
    teal, glass = color_material('teal', (.17, .70, .66), .3), color_material('glass', (.62, .97, .94), .6)
    def vox(y, z, mat, sx=1):
        bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.active_object
        o.scale = (PX * sx, PX, PX); o.location = (0, y * PX, z * PX); o.data.materials.append(mat); o.parent = parent; return o
    for z in range(-11, 17): vox(0, z, gold if z == -11 else dark if -3 <= z <= 2 else (wood2 if z % 2 else wood1))
    for y, z in ((1, 16), (-1, 16), (1, 17), (-1, 17), (0, 17)): vox(y, z, gold)
    for i, w in enumerate((1, 2, 2, 2, 1, 1, 0, 0)):
        for y in range(-w, w + 1): vox(y, 18 + i, teal if (w and abs(y) == w) else (glass if y == 0 else teal))
    vox(0, 26, glass)
    # (los hijos de un objeto Blender usan coordenadas del padre en espacio Blender: ejes z/y del juego -> (x, -z, y))
    for ch in parent.children:
        l = ch.location.copy(); ch.location = (l.x, -l.z, l.y); s = ch.scale.copy(); ch.scale = (s.x, s.z, s.y)
    class G:   # envoltorio para tratarlo como un solo objeto
        def __init__(s): s.p = parent
        @property
        def matrix_world(s): return s.p.matrix_world
        @matrix_world.setter
        def matrix_world(s, m): s.p.matrix_world = m
        @property
        def hide_render(s): return s.p.hide_render
        @hide_render.setter
        def hide_render(s, v):
            s.p.hide_render = v
            for c in s.p.children: c.hide_render = v
        @property
        def hide_viewport(s): return s.p.hide_viewport
        @hide_viewport.setter
        def hide_viewport(s, v):
            s.p.hide_viewport = v
            for c in s.p.children: c.hide_viewport = v
    return G()


# ---------- escenario y cámara ----------
def escenario(rgb_suelo=(.62, .55, .40), edificios=True):
    sc = bpy.context.scene
    w = bpy.data.worlds.new('cielo'); w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (.45, .66, .95, 1); bg.inputs['Strength'].default_value = 1.0; sc.world = w
    bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, 0)); g = bpy.context.active_object; g.data.materials.append(color_material('suelo', rgb_suelo))
    sun = bpy.data.lights.new('sol', 'SUN'); sun.energy = 3.2; so = bpy.data.objects.new('sol', sun); so.rotation_euler = (math.radians(50), math.radians(10), math.radians(-30)); sc.collection.objects.link(so)
    if edificios:
        import random; rnd = random.Random(7); mats = [color_material('e%d' % i, c) for i, c in enumerate([(.62, .30, .28), (.82, .78, .70), (.35, .45, .60), (.70, .62, .45)])]
        for i in range(26):
            a = rnd.uniform(0, math.tau); r = rnd.uniform(14, 46); hgt = rnd.uniform(3, 12)
            bpy.ops.mesh.primitive_cube_add(size=1, location=(math.cos(a) * r, math.sin(a) * r, hgt / 2)); b = bpy.context.active_object
            b.scale = (rnd.uniform(3, 7), rnd.uniform(3, 7), hgt); b.data.materials.append(mats[i % 4])


def camara_bb(cam, K, t, origin=(0, 0, 0)):
    """Cámara 'bb' del juego: K = [[t, x(derecha de Javi), y, z(adelante), giro°, inclinación°, roll°, fov], ...] -> objeto de cámara de Blender."""
    i = 0
    while i < len(K) - 2 and t >= K[i + 1][0]: i += 1
    a, b = K[i], K[min(i + 1, len(K) - 1)]
    u = max(0, min(1, (t - a[0]) / (b[0] - a[0]))) if b[0] > a[0] else 0
    L = lambda j: a[j] + (b[j] - a[j]) * u
    perp, dirv = Vector((-1, 0, 0)), Vector((0, 0, 1))        # yaw de la escena = 0
    pos = Vector(origin) + perp * L(1) + dirv * L(3); pos.y += L(2)
    yw, pt = math.radians(L(4)), math.radians(L(5)); cp = math.cos(pt)
    look = pos + dirv * (math.cos(yw) * cp) + perp * (math.sin(yw) * cp); look.y -= math.sin(pt)
    f = (look - pos).normalized(); fb = Vector((f.x, -f.z, f.y)); pb = Vector((pos.x, -pos.z, pos.y))
    q = fb.to_track_quat('-Z', 'Y'); q = q @ Quaternion((0, 0, 1), math.radians(L(6)))    # roll
    cam.location = pb; cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = q
    cam.data.sensor_fit = 'VERTICAL'; cam.data.angle = math.radians(L(7))


def preparar_render(w=960, h=540):
    sc = bpy.context.scene
    for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT', 'BLENDER_WORKBENCH'):
        try: sc.render.engine = eng; break
        except Exception: continue
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100
    sc.render.image_settings.file_format = 'PNG'
    try: sc.view_settings.view_transform = 'Standard'
    except Exception: pass
    return sc


def nueva_escena():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.scene.collection.objects.link(cam); bpy.context.scene.camera = cam
    return cam
