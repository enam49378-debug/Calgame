"""Convierte una animación hecha en el mod BBS (un .dat de película) en un clip del juego (personajes/<id>/.../Animation/<nombre>.json),
leyendo la película con las MISMAS reglas que usa BBS al reproducirla (sacadas del propio mod: bbs-cml-3.0-beta-14, clases Interpolations,
SplineMath, KeyframeChannel/KeyframeSegment, ModelFormRenderer.applyPose, FormRenderer.createTransform y Transform.setupMatrix).

Uso:  python tools/bbs_a_clip.py <pelicula.dat> <salida.json> [loop|once] [replay=0] [desde=<tick>] [ruta=<archivo.json>] [--sin-suelo]
  desde=N  el clip empieza en el tick N de la película (t=0 del clip = tick N): sirve para escenas que arrancan a mitad de la animación.
  avance   el avance hacia adelante queda DENTRO del clip (para intros: el personaje llega volando o corriendo)
  ruta=F   el desplazamiento del cuerpo entero (transform) NO se mete en el clip: se guarda en F como [[t, derecha, altura, adelante], ...] para la
           coreografía (apos/vpos), que es quien mueve de verdad al luchador. El giro del cuerpo entero sí queda en el clip.

Qué se respeta (hasta el último detalle):
  - Los 20 ticks por segundo y el tick fraccionario: se muestrea a 60 cuadros por segundo reales.
  - Cada cuadro clave con SU interpolación (la del cuadro de la izquierda) y sus argumentos: las 44 de BBS beta-14 (linear, constant, step,
    smooth*, sine/circle/quad/cubic/quart/quint/exp/back/elastic/bounce _in/_out/_inout, cubic, hermite, bezier, bspline, akima, makima,
    tcb, nurbs, monotone), calculadas por tools/bbs_interp.py, y la "duración" de un cuadro clave.
    Antes del primer cuadro y después del último se mantiene el valor. Lo que falte en un cuadro clave (hueso, rotación…) es neutro.
  - Pistas de pose: `pose`, `pose_overlay`, `pose_overlay0..N` se SUMAN en ese orden (traslación suma, escala suma-1, rotación suma),
    salvo que un hueso tenga `fix` distinto de 0: entonces la capa REEMPLAZA con esa mezcla (igual que ModelFormRenderer.applyPose).
  - Pistas de transform del cuerpo entero: `transform`, `transform_overlay`, `transform_overlay0..N`, también sumadas.
  - Matriz de cada hueso = T(t)·T(p)·R·S·T(-p) (p = pivote), con la rotación en orden ZYX de BBS. BBS mira a -Z y el juego a +Z:
    se conjuga la rotación con el giro de 180° en Y, y el juego usa orden XYZ: se convierte la matriz completa (no ángulo por ángulo).
  - El cuerpo entero gira alrededor de LOS PIES en BBS y la cintura del juego está a 16 px: la cintura se mueve a donde quedaría.
    La rotación del cuerpo entero se compone con la de `low_body` (matriz por matriz).
  - El avance hacia adelante (z del cuerpo) lo hace el movimiento real del luchador: se imprime como RECORRIDO para copiarlo en el código.
Salida: {"length","loop","contacts","channels","samples":[[t, canal...]]} (el mismo formato de los demás clips) y un informe de lo que no se pudo usar."""
import json, math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bbsparse import load

TPS = 20.0
HIP = 16.0            # altura de la cintura del juego (px) = pivote de `inner`
src, out = sys.argv[1], sys.argv[2]
extra = sys.argv[3:]
mode = next((a for a in extra if a in ('loop', 'once')), 'once')
ridx = next((int(a.split('=')[1]) for a in extra if a.startswith('replay=')), 0)
DESDE = next((float(a.split('=')[1]) for a in extra if a.startswith('desde=')), 0.0)       # tick desde el que empieza el clip (el resto de la película no se usa)
RUTA = next((a.split('=', 1)[1] for a in extra if a.startswith('ruta=')), None)           # archivo donde se guarda el recorrido del cuerpo entero (x derecha, y altura, z adelante)
film = load(src)[0]
rp = film['replays'][ridx]
props = rp['properties']
warn = []


# ======================= interpolaciones exactas de BBS =======================
import bbs_interp as BI                                  # las 44 interpolaciones EXACTAS de BBS beta-14 (verificadas contra el jar)
_avisadas = set()


def interp(kind, a0, a, b, b0, x):
    """kind = lo guardado en el cuadro clave: 'hermite', {'key': 'tcb', 'args': [...]} o ['step', 4, 0, 0, 0]."""
    if not BI.conocida(kind) and str(kind) not in _avisadas:
        _avisadas.add(str(kind)); warn.append('interpolación "%s" desconocida: se usa linear (igual que BBS)' % (kind,))
    return BI.interp_pose(kind, a0, a, b, b0, x)


class Chan:
    """Una pista escalar: lista de cuadros clave (tick, interp, duracion, valor). sample(tick) sigue KeyframeChannel.findSegment/KeyframeSegment."""
    def __init__(self, keys): self.k = sorted(keys, key=lambda q: q[0])

    def sample(self, x):
        k = self.k; n = len(k)
        if n == 0: return 0.0
        if n == 1 or x < k[0][0]: return k[0][3]
        if x >= k[-1][0]: return k[-1][3]
        lo, hi = 0, n - 1
        while lo <= hi:                                    # primer cuadro con tick >= x
            mid = lo + (hi - lo) // 2
            if k[mid][0] < x: lo = mid + 1
            else: hi = mid - 1
        b_i = lo
        if k[b_i][0] == math.floor(x) and b_i < n - 1: b_i += 1       # justo sobre un cuadro entero: el segmento siguiente
        a_i = b_i - 1 if b_i - 1 >= 0 else b_i
        a, b = k[a_i], k[b_i]
        pre = k[a_i - 1] if a_i - 1 >= 0 else a                        # KeyframeSegment.fill: vecinos
        post = k[a_i + 2] if a_i + 2 < n else b
        dur = a[2] if a[2] > 0 else b[0] - a[0]
        t = 0.0 if dur == 0 else min(max((x - a[0]) / dur, 0.0), 1.0)
        return interp(a[1], pre[3], a[3], b[3], post[3], t)


# ======================= lectura de pistas =======================
DEF = {'r': 0.0, 'r2': 0.0, 't': 0.0, 's': 1.0, 'p': 0.0}
IS_FAKE_BBMODEL = (src == 'fake') or ('--bbmodel' in extra)


def comp_chans(prop, bone=None):
    """canales por componente de una pista: {('r',0): Chan, ('r2',0): Chan, ...} y 'fix'"""
    kfs = prop['keyframes']; out_ = {}

    def val(kf):
        v = kf.get('value') or {}
        return ((v.get('pose') or {}).get(bone) or {}) if bone is not None else v
    for field in ('r', 'r2', 't', 's', 'p'):
        for i in range(3):
            keys = []
            for kf in kfs:
                arr = val(kf).get(field)
                keys.append((kf['tick'], kf.get('interp') or 'linear', kf.get('duration') or 0, arr[i] if arr else DEF[field]))
            out_[(field, i)] = Chan(keys)
    out_['fix'] = Chan([(kf['tick'], kf.get('interp') or 'linear', kf.get('duration') or 0, float(val(kf).get('fix', 0.0))) for kf in kfs])
    for kf in kfs:
        if val(kf) and val(kf).get('visible', 1) in (0, False): warn.append('hueso %s con visible=0 (no se usa)' % bone)
    return out_


def order_key(name):
    name = name.split('.bones.')[0].split(':')[0]                     # 'pose_overlay0.bones.anchor' o 'pose_overlay0:anchor' -> capa 'pose_overlay0'
    if '_overlay' not in name: return -1
    suf = name.split('_overlay')[1]
    return 0 if suf == '' else int(suf) + 1


pose_props = sorted([n for n, p in props.items() if n.startswith('pose') and not n.split('/')[0].isdigit() and p['keyframes']], key=order_key)
tr_props = sorted([n for n, p in props.items() if n.startswith('transform') and not n.split('/')[0].isdigit() and p['keyframes']], key=order_key)
BONES = ['head', 'low_body', 'left_arm', 'right_arm', 'left_leg', 'right_leg']
bone_tracks = {b: [] for b in BONES}      # en orden: base y luego overlays
anchor_tracks = []                        # hueso `anchor` (raíz de todo el modelo)
extra_bone_tracks = {}                    # huesos extra del modelo (boca 'Top Head', 'Mouth'...): van aparte en el clip
low_anchor_tracks = []                    # hueso `low_anchor` (bajo `anchor`)
for n in pose_props:
    if '.bones.' in n or ':' in n:                                   # una pista por hueso ('pose:right_leg', formato nuevo de BBS)
        sub_b = n.split('.bones.')[1] if '.bones.' in n else n.split(':', 1)[1]
        if sub_b not in ('anchor', 'low_anchor') and sub_b not in bone_tracks:
            extra_bone_tracks.setdefault(sub_b, []).append((n, comp_chans(props[n]))); continue
        if sub_b == 'anchor': anchor_tracks.append((n, comp_chans(props[n])))
        elif sub_b == 'low_anchor': low_anchor_tracks.append((n, comp_chans(props[n])))
        elif sub_b in bone_tracks: bone_tracks[sub_b].append((n, comp_chans(props[n])))
        else: warn.append('pista %s no soportada' % n)
        continue
    used = {bo for kf in props[n]['keyframes'] for bo in ((kf.get('value') or {}).get('pose') or {})}
    for bo in used:
        if bo == 'anchor': anchor_tracks.append((n, comp_chans(props[n], bo)))
        elif bo == 'low_anchor': low_anchor_tracks.append((n, comp_chans(props[n], bo)))
        elif bo in bone_tracks: bone_tracks[bo].append((n, comp_chans(props[n], bo)))
        else: warn.append('hueso "%s" (pista %s) no existe en el juego: se ignora' % (bo, n))
root_tracks = [(n, comp_chans(props[n])) for n in tr_props]
last_tick = max([kf['tick'] for n in pose_props + tr_props for kf in props[n]['keyframes']] + [0])
LEN = last_tick / TPS - DESDE / TPS


def combine(chs, tick, overlay_pivot=False):
    """suma las capas de una lista de pistas en el orden de BBS: devuelve (t, s, r, r2, p)"""
    t = np.zeros(3); s = np.ones(3); r = np.zeros(3); r2 = np.zeros(3); p = np.zeros(3)
    for k, item in enumerate(chs):
        if isinstance(item, tuple):
            pname, ch = item
            is_ov = '_overlay' in pname.split('.bones.')[0]
        else:
            ch = item
            is_ov = k > 0
        ot = np.array([ch[('t', i)].sample(tick) for i in range(3)]); os_ = np.array([ch[('s', i)].sample(tick) for i in range(3)])
        orr = np.array([ch[('r', i)].sample(tick) for i in range(3)]); or2 = np.array([ch[('r2', i)].sample(tick) for i in range(3)])
        op = np.array([ch[('p', i)].sample(tick) for i in range(3)])
        fix = ch['fix'].sample(tick) if is_ov else 0.0
        if fix != 0:                                          # capa con `fix`: reemplaza mezclando
            t = t + (ot - t) * fix; s = s + (os_ - s) * fix; r = r + (orr - r) * fix; r2 = r2 + (or2 - r2) * fix
            if not is_ov or overlay_pivot: p = p + (op - p) * fix
        else:
            t = t + ot; s = s + os_ - 1; r = r + orr; r2 = r2 + or2
            if not is_ov or overlay_pivot: p = p + op
    return t, s, r, r2, p


def rot_zyx(r):                                           # BBS: toQuaternionZYXRadians -> matriz Rz·Ry·Rx
    cx, sx, cy, sy, cz, sz = math.cos(r[0]), math.sin(r[0]), math.cos(r[1]), math.sin(r[1]), math.cos(r[2]), math.sin(r[2])
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]); Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]); Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Rz @ Ry @ Rx


C = np.diag([-1.0, 1.0, -1.0])                            # BBS (frente -Z) -> juego (frente +Z)


def euler_xyz(M):                                         # three.js Euler 'XYZ' desde matriz (m = Rx·Ry·Rz)
    y = math.asin(max(-1.0, min(1.0, M[0, 2])))
    if abs(M[0, 2]) < .9999999:
        x = math.atan2(-M[1, 2], M[2, 2]); z = math.atan2(-M[0, 1], M[0, 0])
    else:
        x = math.atan2(M[2, 1], M[1, 1]); z = 0.0
    return np.array([x, y, z])


ROT = {'head': ['hx', 'hy', 'hz'], 'low_body': ['tx', 'ty', 'tz'], 'left_arm': ['alx', 'aly', 'alz'], 'right_arm': ['arx', 'ary', 'arz'],
       'left_leg': ['llx', 'lly', 'llz'], 'right_leg': ['lrx', 'lry', 'lrz']}
POS = {'head': ['hpx', 'hpy', 'hpz'], 'low_body': ['tpx', 'tpy', 'tpz'], 'left_arm': ['alpx', 'alpy', 'alpz'], 'right_arm': ['arpx', 'arpy', 'arpz'],
       'left_leg': ['llpx', 'llpy', 'llpz'], 'right_leg': ['lrpx', 'lrpy', 'lrpz']}
SCALE = {'head': ('hscx', 'hscy', 'hscz'), 'low_body': ('tscx', 'tscy', 'tscz')}
SCALE1 = {'left_arm': 'als', 'right_arm': 'ars', 'left_leg': 'lls', 'right_leg': 'lrs'}   # el juego solo estira el largo de las extremidades
chan_names = []
for b in BONES:
    chan_names += ROT[b] + POS[b]
    if b in SCALE: chan_names += list(SCALE[b])
    if b in SCALE1: chan_names.append(SCALE1[b])
chan_names = sorted(set(chan_names + ['ix', 'iy', 'iz', 'bx', 'by', 'bz']))

# ======================= contacto con el suelo =======================
def _R(a): return rot_xyz_three(a)


def rot_xyz_three(a):                                       # three.js Euler 'XYZ' -> Rx·Ry·Rz
    cx, sx, cy, sy, cz, sz = math.cos(a[0]), math.sin(a[0]), math.cos(a[1]), math.sin(a[1]), math.cos(a[2]), math.sin(a[2])
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]); Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]); Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Rx @ Ry @ Rz


def lowest(vals):
    """altura (px) del punto más bajo del modelo del juego con esos valores de canal (cinemática directa de buildModel/Animator.apply)"""
    g = lambda k, d=0.0: vals.get(k, d)
    Ri = rot_xyz_three([g('ix'), g('iy'), g('iz')]); Pi = np.array([g('bx'), 16 + g('by'), g('bz')])
    Rt = Ri @ rot_xyz_three([g('tx'), g('ty'), g('tz')]); St = np.diag([g('tscx', 1), g('tscy', 1), g('tscz', 1)])
    Pt = Pi + Ri @ np.array([g('tpx'), -4 + g('tpy'), g('tpz')])
    parts = [(Pt, Rt @ St, (8, 12, 4), 6)]
    ph = Pt + Rt @ St @ np.array([g('hpx'), 12 + g('hpy'), g('hpz')])
    parts.append((ph, Rt @ St @ rot_xyz_three([g('hx'), g('hy'), g('hz')]) @ np.diag([g('hscx', 1), g('hscy', 1), g('hscz', 1)]), (8, 8, 8), 4))
    for sg, pre, w in ((-1, 'ar', 4), (1, 'al', 4)):
        pa = Pt + Rt @ St @ np.array([sg * 6 + g(pre + 'px'), 10 + g(pre + 'py'), g(pre + 'pz')])
        parts.append((pa, Rt @ St @ rot_xyz_three([g(pre + 'x'), g(pre + 'y'), g(pre + 'z', .06 * -sg)]) @ np.diag([1, g(pre[0] + ('r' if sg < 0 else 'l') + 's', 1), 1]), (w, 12, 4), -4))
    for sg, pre in ((-1, 'lr'), (1, 'll')):
        pl = Pi + Ri @ np.array([sg * 2 + g(pre + 'px'), -4 + g(pre + 'py'), g(pre + 'pz')])
        parts.append((pl, Ri @ rot_xyz_three([g(pre + 'x'), g(pre + 'y'), g(pre + 'z')]) @ np.diag([1, g(pre[0] + pre[1] + 's', 1), 1]), (4, 12, 4), -6))
    lo = 1e9
    for P, M, (w, h, d), cy in parts:
        for sx_ in (-.5, .5):
            for sy_ in (-.5, .5):
                for sz_ in (-.5, .5):
                    lo = min(lo, (P + M @ np.array([sx_ * w, cy + sy_ * h, sz_ * d]))[1])
    return lo



n_frames = int(round(LEN * 60)) + 1
times = [min(i / 60.0, LEN) for i in range(n_frames)]   # tiempos del clip (0 = tick DESDE)
if times[-1] < LEN - 1e-9: times.append(LEN)
rows = []
unw = {}                                                    # continuidad de los ángulos (sin saltos de 2π)


def unwrap(key, v):
    prev = unw.get(key)
    if prev is not None:
        while v - prev > math.pi: v -= 2 * math.pi
        while v - prev < -math.pi: v += 2 * math.pi
    unw[key] = v
    return v


ruta_rows = []
for tm in times:
    tick = tm * TPS + DESDE
    vals = {}
    # ---- cuerpo entero (espacio de la entidad: frente +Z, sin conjugar). M = T(t)·T(p)·R·S·T(-p), en píxeles (1 bloque = 16)
    M_root = np.eye(4)
    if root_tracks:
        rt, rs, rr, rr2, rpv = combine(root_tracks, tick, overlay_pivot=True)
        if np.any(np.abs(rs - 1) > 1e-6): warn.append('escala del cuerpo entero ignorada')
        t_px = rt * 16.0 * (0.0 if RUTA else 1.0); p_px = rpv * 16.0
        if RUTA: ruta_rows.append([round(tm, 4), round(float(-rt[0]), 4), round(float(rt[1]), 4), round(float(rt[2]), 4)])
        R_tr = rot_zyx(rr) @ rot_zyx(rr2)
        M_root[:3, :3] = R_tr @ np.diag(rs); M_root[:3, 3] = t_px + p_px - M_root[:3, :3] @ p_px
    Cc = np.eye(4); Cc[:3, :3] = C                           # al espacio del juego (frente +Z)
    x_bbs = (lambda tv: tv if IS_FAKE_BBMODEL else np.array([-tv[0], tv[1], tv[2]]))
    M_anc = np.eye(4)
    if anchor_tracks:                                      # hueso anchor: gira/mueve TODO el modelo alrededor de (0, 16, 0)
        ta, sa, ra, ra2, pa = combine(anchor_tracks, tick, overlay_pivot=False)
        if np.any(np.abs(sa - 1) > 1e-6): warn.append('escala del hueso anchor ignorada')
        La = (rot_zyx(ra) @ rot_zyx(ra2)) @ np.diag(sa); a0 = np.array([0.0, 16.0, 0.0])
        Mb = np.eye(4); Mb[:3, :3] = La; Mb[:3, 3] = a0 + x_bbs(ta) + pa - La @ (a0 + pa)
        M_anc = Cc @ Mb @ Cc
    M_la = np.eye(4)
    if low_anchor_tracks:
        tl, sl, rl, rl2, pl = combine(low_anchor_tracks, tick, overlay_pivot=False)
        Ll = (rot_zyx(rl) @ rot_zyx(rl2)) @ np.diag(sl); l0 = np.array([0.0, 0.0, 0.0])
        Ml = np.eye(4); Ml[:3, :3] = Ll; Ml[:3, 3] = l0 + x_bbs(tl) + pl - Ll @ (l0 + pl)
        M_la = Cc @ Ml @ Cc
    M_tot = M_root @ M_anc @ M_la
    R_root = M_tot[:3, :3]
    hip0 = np.array([0.0, HIP, 0.0])
    d_root = M_tot[:3, :3] @ hip0 + M_tot[:3, 3] - hip0     # cuánto se mueve la cintura (x lateral, y altura, z adelante)
    d_root[2] -= (rt[2] * 16.0) if (root_tracks and not RUTA and 'avance' not in extra) else 0.0   # `avance`: el clip se lleva el recorrido (intros que llegan volando)          # el avance lo hace el luchador de verdad (ver RECORRIDO): queda solo el adelanto de la cintura por inclinarse
    for b in BONES:
        chs = bone_tracks[b]
        if chs: t, s, r, r2, p = combine(chs, tick, overlay_pivot=False)
        else: t = np.zeros(3); s = np.ones(3); r = np.zeros(3); r2 = np.zeros(3); p = np.zeros(3)
        Rb = rot_zyx(r) @ rot_zyx(r2)
        Rg = C @ Rb @ C                                     # rotación del hueso, ya en ejes del juego
        o_bbs = x_bbs(t) + p - Rb @ (np.diag(s) @ p)        # ICubicRenderer.translateGroup: (-t.x, +t.y, +t.z) antes de rotateY(PI)
        o_g = C @ o_bbs
        # (en BBS las piernas NO cuelgan de low_body sino de anchor_low: low_body mueve solo torso, cabeza y brazos = el `torso` del juego,
        #  cuyo origen está en la cadera a 12 px = pivote de low_body. El cuerpo entero (inner) lleva solo la transformación de la entidad.)
        ang = euler_xyz(Rg)
        for i, nme in enumerate(ROT[b]): vals[nme] = unwrap(nme, float(ang[i]))
        for i, nme in enumerate(POS[b]): vals[nme] = float(o_g[i])
        if b in SCALE:
            for i, nme in enumerate(SCALE[b]): vals[nme] = float(s[i])
        if b == 'low_body':                                 # el cuerpo entero (inner) solo lleva la transformación de la entidad
            ang_i = euler_xyz(R_root)
            for i, nme in enumerate(('ix', 'iy', 'iz')): vals[nme] = unwrap(nme, float(ang_i[i]))
            for i, nme in enumerate(('bx', 'by', 'bz')): vals[nme] = float(d_root[i])
        if b in SCALE1:
            vals[SCALE1[b]] = float(s[1])
            if abs(s[0] - 1) > 1e-6 or abs(s[2] - 1) > 1e-6: warn.append('escala X/Z de %s ignorada (el juego solo estira el largo)' % b)
    rows.append([round(tm, 6)] + [round(vals.get(c, 0.0), 6) for c in chan_names])

# ---- contacto con el suelo: el juego no tiene colisión por hueso, así que se calcula el punto más bajo del modelo en cada cuadro (cinemática directa)
#      y se sube/baja el cuerpo (`by`) para que nunca se hunda en el piso y, si está a ras de él, quede apoyado (sin flotar).
if '--sin-suelo' not in sys.argv and not RUTA:
    ci_by = chan_names.index('by') + 1
    lows = [lowest(dict(zip(chan_names, r_[1:]))) for r_ in rows]
    want = []
    for lo in lows:
        snap = max(0.0, min(1.0, 1 - (lo - 1.0) / 5.0))          # a menos de 1 px del piso: apoyado del todo; a más de 6 px: en el aire, no se toca
        want.append(-lo if lo < 0 else -lo * snap)
    K = 2
    sm = [sum(want[max(0, min(len(want) - 1, i + j))] for j in range(-K, K + 1)) / (2 * K + 1) for i in range(len(want))]
    worst = 0.0
    for i, r_ in enumerate(rows):
        d = max(sm[i], -lows[i]) if lows[i] < 0 else sm[i]       # nunca penetrar, aunque se suavice
        worst = max(worst, abs(d)); r_[ci_by] = round(r_[ci_by] + d, 6)
    print('suelo: corrección máxima %.2f px · hundimiento máximo antes %.2f px' % (worst, -min(lows)))


# ---- una voltereta completa termina en ±2π: visualmente es la pose de reposo, pero el juego la "desenrollaría" al terminar
for ci, c in enumerate(chan_names):
    if c not in ('ix', 'iy', 'iz', 'tx', 'ty', 'tz', 'hx', 'hy', 'hz', 'alx', 'aly', 'alz', 'arx', 'ary', 'arz', 'llx', 'lly', 'llz', 'lrx', 'lry', 'lrz'): continue
    fin = rows[-1][ci + 1]; k = round(fin / (2 * math.pi))
    if k == 0 or abs(fin - k * 2 * math.pi) > .25: continue
    i0 = len(rows) - 1
    while i0 > 0 and abs(rows[i0 - 1][ci + 1] - fin) < .03: i0 -= 1
    for i in range(i0, len(rows)): rows[i][ci + 1] = round(rows[i][ci + 1] - k * 2 * math.pi, 6)
    print('vuelta completa en', c, ': se quita', k, 'vuelta(s) desde t =', rows[i0][0])

# ---- ojos (parte 0 del formulario: pupilas, cejas y párpados): [t, x, y, escala y(, giro z, escala x)] por hueso
#      Se muestrean a 60 cuadros por segundo con LA MISMA interpolación de BBS que el cuerpo (constant, linear, hermite, cubic, akima...)
#      y se suman las capas (`0/pose` y `0/pose_overlay*`), igual que ModelFormRenderer. Antes solo se guardaba un punto por cuadro clave y el
#      juego los unía con una curva suave: los parpadeos "de golpe" (constant/step) se veían como una transición lenta y las pupilas se movían de más.
#      Luego se quitan los puntos que no aportan (rectas), asi el clip no engorda.
def _eye_tracks():
    names = sorted(n for n in props if n.startswith('0/pose') and props[n].get('keyframes'))
    return sorted(names, key=lambda n: order_key(n.split('/', 1)[1]))
eyes = {}
ENAMES = _eye_tracks()
EBONES = sorted({b for n in ENAMES for kf in props[n]['keyframes'] for b in ((kf.get('value') or {}).get('pose') or {})})
if ENAMES and EBONES:
    ELAST = max(kf['tick'] for n in ENAMES for kf in props[n]['keyframes'])
    ELEN = min(max(ELAST / TPS - DESDE / TPS, 0.0), LEN)
    NE = int(round(ELEN * 60)) + 1
    for b in EBONES:
        chs_e = [(n, comp_chans(props[n], b)) for n in ENAMES]
        dense = []
        for i_ in range(NE + 1):
            tm_ = min(i_ / 60, ELEN); tk = DESDE + tm_ * TPS
            t_, s_, r_, r2_, p_ = combine(chs_e, tk)
            # [t, x, y, escala y, giro z, escala x]: giro y x con signo del juego (BBS mira a -Z: x -> -x y el giro en Z cambia de signo)
            dense.append([round(tm_, 4), round(float(-t_[0]), 4), round(float(t_[1]), 4), round(float(s_[1]), 4),
                          round(float(-(r_[2] + r2_[2])), 4), round(float(s_[0]), 4)])
            if tm_ >= ELEN: break
        keep = [dense[0]]
        for i_ in range(1, len(dense) - 1):                       # quita el punto si la recta entre sus vecinos conservados lo reproduce
            a_, c_ = keep[-1], dense[i_ + 1]; u_ = (dense[i_][0] - a_[0]) / max(1e-9, c_[0] - a_[0])
            quieto = all(abs(c_[k] - a_[k]) < 1e-6 for k in (1, 2, 3, 4, 5))
            # el juego une en RECTA los puntos a <= .07 s y en curva suave los más separados (clips viejos): un tramo que se mueve
            # no puede quedar con puntos más separados que eso, o el juego lo suavizaría distinto que BBS
            if (not quieto and c_[0] - a_[0] > .066) or any(abs(a_[k] + (c_[k] - a_[k]) * u_ - dense[i_][k]) > 4e-4 for k in (1, 2, 3, 4, 5)): keep.append(dense[i_])
        if len(dense) > 1: keep.append(dense[-1])
        if not any(abs(r_[4]) + abs(r_[5] - 1) > 1e-6 for r_ in keep): keep = [r_[:4] for r_ in keep]   # sin giro ni escala x: formato corto de siempre
        if any(abs(r_[1]) + abs(r_[2]) + abs(r_[3] - 1) + (abs(r_[4]) + abs(r_[5] - 1) if len(r_) > 4 else 0) > 1e-6 for r_ in keep): eyes[b] = keep

# ---- partes extra del actor (índice 1, 2...: modelos pegados a un hueso, p. ej. las Nalgas de Sekza en `low_body`; la parte 0 son los ojos)
#      `N/pose*` mueve cada hueso del modelo de la parte y `N/transform*` mueve la parte entera. Se guardan SIN mezclar los dos giros:
#      clip.partes = { "N": { hueso | "_raiz": [[t, tx, ty, tz (px, x ya con el signo de BBS), r(x,y,z), r2(x,y,z), s(x,y,z)], ...] } }
#      El juego (js/accesorios.js) los aplica como BBS: T(t)·T(pivote)·Rz·Ry·Rx(r)·Rz·Ry·Rx(r2)·S·T(-pivote), sobre el hueso del modelo.
def _part_tracks(n_):
    pn = sorted((k for k in props if k.startswith('%d/pose' % n_) and props[k].get('keyframes')), key=lambda k: order_key(k.split('/', 1)[1]))
    tn = sorted((k for k in props if k.startswith('%d/transform' % n_) and props[k].get('keyframes')), key=lambda k: order_key(k.split('/', 1)[1]))
    return pn, tn
partes = {}
for n_ in sorted({int(k.split('/')[0]) for k in props if k.split('/')[0].isdigit() and int(k.split('/')[0]) >= 1 and props[k].get('keyframes')}):
    pn_, tn_ = _part_tracks(n_)
    bones_ = sorted({b for k in pn_ for kf in props[k]['keyframes'] for b in ((kf.get('value') or {}).get('pose') or {})})
    ultimo = max((kf['tick'] for k in pn_ + tn_ for kf in props[k]['keyframes']), default=0)
    PLEN = min(max(ultimo / TPS - DESDE / TPS, 0.0), LEN); NP = int(round(PLEN * 60)) + 1
    por_hueso = {}
    for b in bones_ + ['_raiz']:
        chs_p = [(k, comp_chans(props[k], b)) for k in pn_] if b != '_raiz' else [(k, comp_chans(props[k])) for k in tn_]
        if not chs_p: continue
        dense = []
        for i_ in range(NP + 1):
            tm_ = min(i_ / 60, PLEN); tk = DESDE + tm_ * TPS
            t_, s_, r_, r2_, p_ = combine(chs_p, tk, overlay_pivot=(b == '_raiz'))
            if np.any(np.abs(p_) > 1e-6): warn.append('parte %d / %s: pivote p ignorado' % (n_, b))
            dense.append([round(tm_, 4)] + [round(float(v), 4) for v in (-t_[0] * 16, t_[1] * 16, t_[2] * 16, *r_, *r2_, *s_)])
            if tm_ >= PLEN: break
        reposo = [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1]
        keep = [dense[0]]
        for i_ in range(1, len(dense) - 1):
            a_, c_ = keep[-1], dense[i_ + 1]; u_ = (dense[i_][0] - a_[0]) / max(1e-9, c_[0] - a_[0])
            if (c_[0] - a_[0] > .066 and any(abs(c_[k] - a_[k]) > 1e-6 for k in range(1, 13))) or any(abs(a_[k] + (c_[k] - a_[k]) * u_ - dense[i_][k]) > 4e-4 for k in range(1, 13)): keep.append(dense[i_])
        if len(dense) > 1: keep.append(dense[-1])
        if any(abs(r_[k] - reposo[k - 1]) > 1e-6 for r_ in keep for k in range(1, 13)): por_hueso[b] = keep
    if por_hueso: partes[str(n_)] = por_hueso

# ---- boca (hueso 'Top Head' o 'Mouth' del modelo): [t, ángulo en radianes] (+ = abre hacia arriba)
boca = None
for bn in ('Top Head', 'Mouth'):
    if bn in extra_bone_tracks:
        chs = extra_bone_tracks[bn]; filas = []
        for i_ in range(int(round(LEN * 30)) + 1):
            tk = DESDE + i_ / 30 * TPS; filas.append([round(i_ / 30, 4), round(float(combine(chs, tk)[2][0]), 4)])
        if any(abs(f_[1]) > 1e-4 for f_ in filas): boca = filas
        break

clip = {'length': round(LEN, 4), 'loop': mode == 'loop', 'contacts': [], 'channels': chan_names, 'samples': rows}
if eyes: clip['eyes'] = eyes
if boca: clip['boca'] = boca
if partes: clip['partes'] = partes
# alas (parte de la película con acciones, p. ej. 'Wigs Sekza'): [[t, animación del modelo de alas del juego]]
ALAS_MAP = {'flywalk': 'flap', 'fly': 'fly', 'dive': 'dive', 'soar': 'soar', 'flyup': 'flyup', 'flydown': 'flydown', 'flap': 'flap', 'walk': 'walk', 'idle': 'idle'}
for _k in sorted(props):
    if _k.endswith('/actions') and not IS_FAKE_BBMODEL:
        _al = []
        for _kf in props[_k]['keyframes']:
            _t = (_kf['tick'] - DESDE) / TPS
            if _t < 0 or _t > LEN: continue
            _a = ((_kf.get('value') or {}).get('idle')) or 'idle'
            _al.append([round(_t, 3), ALAS_MAP.get(_a, 'fly')])
        if _al: clip['alas'] = _al; print('alas:', _al)
        break
os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
json.dump(clip, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
if RUTA: json.dump(ruta_rows, open(RUTA, 'w'), separators=(',', ':')); print('ruta guardada:', RUTA, len(ruta_rows), 'puntos')
print('ok', os.path.basename(out), mode, round(LEN, 3), 's', len(rows), 'cuadros', len(chan_names), 'canales')
print('pistas de pose:', pose_props, '· pistas de transform:', tr_props)
extra_info = []
if film.get('camera'): extra_info.append('hay cámara de película (no se importa)')
if rp.get('actions') not in (None, '[]', []): extra_info.append('hay acciones/sonidos en el replay (no se importan)')
for m in sorted(set(warn)) + extra_info: print('AVISO:', m)
if root_tracks and not RUTA:
    zs = sorted({round(kf['tick'] / TPS, 3) for n in tr_props for kf in props[n]['keyframes']})
    prof = [[z, round(float(combine(root_tracks, z * TPS, overlay_pivot=True)[0][2]), 3)] for z in zs]
    print('RECORRIDO (segundos, metros hacia adelante):', json.dumps(prof))
if __name__ == '__main__' and '--suelo' in sys.argv:
    for r_ in rows[::6]:
        print('t=%.2f  punto más bajo = %.2f px' % (r_[0], lowest(dict(zip(chan_names, r_[1:])))))
