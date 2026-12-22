"""Matemática compartida del puente Blender <-> juego (sin bpy: sirve dentro y fuera de Blender).

Esqueleto: el mismo de BBS / Javicubito_*_Editar.bbmodel, en el espacio del modelo del juego
(píxeles, Y arriba, frente = +Z, brazo derecho en -X), igual que eval_bbs_world_matrices de
tools/gen_elrandi_movement.py y fk de tools/autor_javi_ulti_anime.py.

Valores "del juego" (convención interna de los generadores): rot en grados, pos en píxeles.
  local = T(bind + (px, py, -pz)) · Rz(-rz) · Ry(-ry) · Rx(rx)
El .bbmodel _Editar guarda rot (-x, -y, z) y pos (-x, y, z) de esos valores (ver to_editar).

Blender: 1 unidad = 1 unidad del juego (16 px). Ejes: juego (x, y, z) -> Blender (x, -z, y).
"""
import math

PX = 1.0 / 16.0
FPS = 24

TREE = {
    "anchor":         ((0.0, 16.0, 0.0), None),
    "low_anchor":     ((0.0, 0.0, 0.0), "anchor"),
    "low_body":       ((0.0, 12.0, 0.0), "low_anchor"),
    "body":           ((0.0, 24.0, 0.0), "low_body"),
    "right_arm":      ((6.0, 22.0, 0.0), "body"),
    "right_arm_item": ((6.0, 12.0, 0.0), "right_arm"),
    "left_arm":       ((-6.0, 22.0, 0.0), "body"),
    "head":           ((0.0, 24.0, 0.0), "low_body"),
    "right_leg":      ((1.9, 12.0, 0.0), "low_anchor"),
    "left_leg":       ((-1.9, 12.0, 0.0), "low_anchor"),
}
ORDER = ["anchor", "low_anchor", "low_body", "body", "right_arm", "right_arm_item", "left_arm", "head", "right_leg", "left_leg"]
# los que se animan en el .bbmodel (mismo orden que autor_javi_ulti_anime.BONES)
BONES = ["anchor", "low_anchor", "low_body", "body", "head", "right_arm", "left_arm", "right_arm_item", "right_leg", "left_leg"]


def bind_of(b):
    (ox, oy, oz), par = TREE[b]
    if par is None:
        return (0.0, oy, 0.0)
    px, py, pz = TREE[par][0]
    return (px - ox, oy - py, oz - pz)


# ----------------------------------------------------------------------------- matrices 4x4 (listas)
def mmul(A, B):
    b0, b1, b2, b3 = B
    return [[a[0] * b0[0] + a[1] * b1[0] + a[2] * b2[0] + a[3] * b3[0], a[0] * b0[1] + a[1] * b1[1] + a[2] * b2[1] + a[3] * b3[1],
             a[0] * b0[2] + a[1] * b1[2] + a[2] * b2[2] + a[3] * b3[2], a[0] * b0[3] + a[1] * b1[3] + a[2] * b2[3] + a[3] * b3[3]] for a in A]


def rx(a):
    c, s = math.cos(a), math.sin(a)
    return [[1, 0, 0, 0], [0, c, -s, 0], [0, s, c, 0], [0, 0, 0, 1]]


def ry(a):
    c, s = math.cos(a), math.sin(a)
    return [[c, 0, s, 0], [0, 1, 0, 0], [-s, 0, c, 0], [0, 0, 0, 1]]


def rz(a):
    c, s = math.cos(a), math.sin(a)
    return [[c, -s, 0, 0], [s, c, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]


def inv_rigid(M):
    R = [[M[j][i] for j in range(3)] for i in range(3)]
    t = [-(R[i][0] * M[0][3] + R[i][1] * M[1][3] + R[i][2] * M[2][3]) for i in range(3)]
    return [R[0] + [t[0]], R[1] + [t[1]], R[2] + [t[2]], [0, 0, 0, 1]]


def local_matrix(b, rot, pos):
    bx, by, bz = bind_of(b)
    M = mmul(rz(-math.radians(rot[2])), mmul(ry(-math.radians(rot[1])), rx(math.radians(rot[0]))))
    M[0][3], M[1][3], M[2][3] = bx + pos[0], by + pos[1], bz - pos[2]
    return M


def world(pose):
    """pose = {hueso: {"rot": (x,y,z), "pos": (x,y,z)}} -> {hueso: matriz mundo (px)}"""
    W = {}
    for b in ORDER:
        p = pose.get(b, {})
        L = local_matrix(b, p.get("rot", (0, 0, 0)), p.get("pos", (0, 0, 0)))
        par = TREE[b][1]
        W[b] = L if par is None else mmul(W[par], L)
    return W


def _wrap(a):
    return (a + math.pi) % (2.0 * math.pi) - math.pi


def euler_zyx(M, prev=None):
    """R = Rz(c)·Ry(b)·Rx(a) -> (a, b, c) en radianes, eligiendo la rama más cercana a prev (sin saltos de 360)."""
    r20 = max(-1.0, min(1.0, M[2][0]))
    b = -math.asin(r20)
    if abs(r20) < 0.999999:
        a = math.atan2(M[2][1], M[2][2])
        c = math.atan2(M[1][0], M[0][0])
    else:   # gimbal: se fija c al anterior
        c = prev[2] if prev else 0.0
        a = math.atan2(-M[1][2], M[1][1]) + (c if r20 < 0 else -c)
    if prev is None:
        return (a, b, c)
    best, bd = None, 1e18
    for ca, cb, cc in ((a, b, c), (a + math.pi, math.pi - b, c + math.pi)):
        u = (prev[0] + _wrap(ca - prev[0]), prev[1] + _wrap(cb - prev[1]), prev[2] + _wrap(cc - prev[2]))
        d = sum((u[i] - prev[i]) ** 2 for i in range(3))
        if d < bd:
            best, bd = u, d
    return best


def pose_from_world(W, prev=None):
    """Inversa de world(): matrices mundo -> valores del juego. prev = {hueso: (a,b,c)} para continuidad (se actualiza)."""
    out = {}
    for b in ORDER:
        par = TREE[b][1]
        L = W[b] if par is None else mmul(inv_rigid(W[par]), W[b])
        e = euler_zyx(L, prev.get(b) if prev is not None else None)
        if prev is not None:
            prev[b] = e
        bx, by, bz = bind_of(b)
        out[b] = {"rot": (math.degrees(e[0]), -math.degrees(e[1]), -math.degrees(e[2])),
                  "pos": (L[0][3] - bx, L[1][3] - by, -(L[2][3] - bz))}
    return out


# ----------------------------------------------------------------------------- .bbmodel _Editar <-> valores del juego
def eval_catmull(kfs, t):
    """Igual que eval_channel_catmull (gen_elrandi_movement.py) para animaciones que no son bucle."""
    if not kfs:
        return None
    pts = sorted(((k["time"], k["data_points"][0]) for k in kfs), key=lambda p: p[0])
    ts = [p[0] for p in pts]
    vs = [(float(p[1].get("x", 0) or 0), float(p[1].get("y", 0) or 0), float(p[1].get("z", 0) or 0)) for p in pts]
    n = len(ts)
    if n == 1 or t <= ts[0]:
        return vs[0]
    if t >= ts[-1]:
        return vs[-1]
    i = 0
    for j in range(n - 1):
        if ts[j] <= t + 1e-7:
            i = j
    g = lambda k: (ts[min(max(k, 0), n - 1)], vs[min(max(k, 0), n - 1)])
    (t0, p0), (t1, p1), (tm, pm), (tp, pp) = g(i), g(i + 1), g(i - 1), g(i + 2)
    h = t1 - t0
    u = 0.0 if h < 1e-7 else max(0.0, min(1.0, (t - t0) / h))
    u2, u3 = u * u, u * u * u
    out = []
    for j in range(3):
        m0 = (p1[j] - pm[j]) / ((t1 - tm) or 1.0) * h if i > 0 else 0.0
        m1 = (pp[j] - p0[j]) / ((tp - t0) or 1.0) * h if i + 2 < n else 0.0
        out.append((2 * u3 - 3 * u2 + 1) * p0[j] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * p1[j] + (u3 - u2) * m1)
    return tuple(out)


def pose_from_editar(anim, t):
    """animación del .bbmodel _Editar en el tiempo t -> valores del juego"""
    by = {a["name"]: a.get("keyframes", []) for a in anim.get("animators", {}).values()}
    pose = {}
    for b in BONES:
        kf = by.get(b, [])
        r = eval_catmull([k for k in kf if k.get("channel") == "rotation"], t) or (0.0, 0.0, 0.0)
        p = eval_catmull([k for k in kf if k.get("channel") == "position"], t) or (0.0, 0.0, 0.0)
        pose[b] = {"rot": (-r[0], -r[1], r[2]), "pos": (-p[0], p[1], p[2])}
    return pose


def frame_times(length, fps=FPS):
    n = int(math.floor(length * fps + 1e-6))
    ts = [i / fps for i in range(n + 1)]
    if length - ts[-1] > 1e-4:
        ts.append(length)
    return ts


# ----------------------------------------------------------------------------- ejes
def g2b(v):
    """juego -> Blender"""
    return (v[0], -v[2], v[1])


def b2g(v):
    """Blender -> juego"""
    return (v[0], v[2], -v[1])
