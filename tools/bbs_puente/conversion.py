"""Clip del juego -> keyframes de pose de BBS (rig Rigs/alex_A&S).

Es la cuenta inversa EXACTA de tools/bbs_a_clip.py (sin pista `transform`, usando el hueso `anchor`):
  - hueso b:  Rg = euler XYZ de three.js (canales hx/hy/hz, alx...);  Rb = C·Rg·C;  r = ángulos ZYX de BBS de Rb
              posición del juego o = (hpx, hpy, hpz) -> t de BBS = (o.x, o.y, -o.z)   (bbs_a_clip: o = C·(-t.x, t.y, t.z))
  - cuerpo entero (ix/iy/iz + bx/by/bz) -> hueso `anchor` (gira alrededor de la cintura, a 16 px):
              rotación = C·R(ix,iy,iz)·C en ZYX;  t = (bx, by, -bz)
Así, al devolver la película con bbs_a_clip.py sale el mismo clip (salvo el ajuste al suelo, que ese script hace solo).

Para que se pueda editar a mano, los 60 cuadros por segundo del clip se reducen a los keyframes necesarios: se quita todo
cuadro que la interpolación lineal entre sus vecinos ya reproduce dentro de la tolerancia.
"""
import math

import numpy as np

TPS = 20.0
C = np.diag([-1.0, 1.0, -1.0])

BONES = ['head', 'low_body', 'left_arm', 'right_arm', 'left_leg', 'right_leg']
ROT = {'head': ('hx', 'hy', 'hz'), 'low_body': ('tx', 'ty', 'tz'), 'left_arm': ('alx', 'aly', 'alz'),
       'right_arm': ('arx', 'ary', 'arz'), 'left_leg': ('llx', 'lly', 'llz'), 'right_leg': ('lrx', 'lry', 'lrz')}
POS = {'head': ('hpx', 'hpy', 'hpz'), 'low_body': ('tpx', 'tpy', 'tpz'), 'left_arm': ('alpx', 'alpy', 'alpz'),
       'right_arm': ('arpx', 'arpy', 'arpz'), 'left_leg': ('llpx', 'llpy', 'llpz'), 'right_leg': ('lrpx', 'lrpy', 'lrpz')}
SCALE3 = {'head': ('hscx', 'hscy', 'hscz'), 'low_body': ('tscx', 'tscy', 'tscz')}
SCALE1 = {'left_arm': 'als', 'right_arm': 'ars', 'left_leg': 'lls', 'right_leg': 'lrs'}
KNOWN = {c for b in BONES for c in ROT[b] + POS[b]} | {c for v in SCALE3.values() for c in v} | set(SCALE1.values()) \
    | {'ix', 'iy', 'iz', 'bx', 'by', 'bz'}

# tolerancias de la reducción de keyframes (radianes, píxeles, escala): ~1° y 0.1 px no se notan a la vista.
# a_bbs.py --exacto usa TOL_EXACTO (más keyframes, ~0.3°).
TOL_R, TOL_T, TOL_S = 0.02, 0.1, 0.005
TOL_EXACTO = (0.006, 0.03, 0.003)


def rot_xyz_three(a):
    cx, sx, cy, sy, cz, sz = math.cos(a[0]), math.sin(a[0]), math.cos(a[1]), math.sin(a[1]), math.cos(a[2]), math.sin(a[2])
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Rx @ Ry @ Rz


def zyx_angles(M):
    """M = Rz(c)·Ry(b)·Rx(a)  ->  [a, b, c]  (el orden de rotación de BBS)"""
    sb = max(-1.0, min(1.0, -M[2, 0]))
    b = math.asin(sb)
    if abs(sb) < 0.9999999:
        a = math.atan2(M[2, 1], M[2, 2])
        c = math.atan2(M[1, 0], M[0, 0])
    else:
        a = math.atan2(-M[1, 2], M[1, 1])
        c = 0.0
    return [a, b, c]


def row_to_pose(vals):
    """Un cuadro del clip (dict canal -> valor) -> {hueso: (r[3], t[3], s[3])} de BBS"""
    g = lambda k, d=0.0: float(vals.get(k, d))
    pose = {}
    for b in BONES:
        Rg = rot_xyz_three([g(c) for c in ROT[b]])
        r = zyx_angles(C @ Rg @ C)
        o = [g(c) for c in POS[b]]
        t = [o[0], o[1], -o[2]]
        if b in SCALE3:
            s = [g(c, 1.0) for c in SCALE3[b]]
        elif b in SCALE1:
            s = [1.0, g(SCALE1[b], 1.0), 1.0]
        else:
            s = [1.0, 1.0, 1.0]
        pose[b] = (r, t, s)
    Rg = rot_xyz_three([g('ix'), g('iy'), g('iz')])
    pose['anchor'] = (zyx_angles(C @ Rg @ C), [g('bx'), g('by'), -g('bz')], [1.0, 1.0, 1.0])
    return pose


ORDER = ['anchor'] + BONES


def _vector(pose):
    out = []
    for b in ORDER:
        r, t, s = pose[b]
        out += r + t + s
    return out


def _kinds():
    return ([TOL_R] * 3 + [TOL_T] * 3 + [TOL_S] * 3) * len(ORDER)


def clip_to_keys(clip):
    """Clip del juego -> lista [(tick, {hueso: (r, t, s)})] ya reducida, y la lista de avisos."""
    chans = clip['channels']
    warn = sorted({c for c in chans if c not in KNOWN})
    rows = clip['samples']
    times, vecs = [], []
    prev = None
    for row in rows:
        vec = _vector(row_to_pose(dict(zip(chans, row[1:]))))
        if prev is not None:                                  # ángulos sin saltos de 2π entre cuadros
            for i in range(len(vec)):
                if i % 9 < 3:
                    while vec[i] - prev[i] > math.pi:
                        vec[i] -= 2 * math.pi
                    while vec[i] - prev[i] < -math.pi:
                        vec[i] += 2 * math.pi
        times.append(float(row[0]))
        vecs.append(vec)
        prev = vec
    keep = _reduce(times, vecs)
    keys = []
    for i in keep:
        v = vecs[i]
        pose = {}
        for k, b in enumerate(ORDER):
            q = v[k * 9:(k + 1) * 9]
            pose[b] = (q[0:3], q[3:6], q[6:9])
        keys.append((times[i] * TPS, pose))
    return keys, warn


def _reduce(times, vecs):
    """Índices de los cuadros que hacen falta para que la interpolación lineal reproduzca todos los demás."""
    n = len(times)
    if n <= 2:
        return list(range(n))
    tol = _kinds()
    A = np.array(vecs)
    T = np.array(times)
    keep = [0]
    i = 0
    while i < n - 1:
        j = i + 1
        while j + 1 < n:
            k = j + 1                                         # ¿se puede saltar de i a k sin pasarse en los de en medio?
            span = T[k] - T[i]
            if span <= 0:
                break
            mid = A[i + 1:k]
            w = ((T[i + 1:k] - T[i]) / span)[:, None]
            lerp = A[i] + (A[k] - A[i]) * w
            if np.any(np.abs(lerp - mid) > tol):
                break
            j = k
        keep.append(j)
        i = j
    return keep
