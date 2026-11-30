"""Convierte f:/descargas de go/Entradaepica.dat en la entrada al mundo de ItzUkyo (ukyo).

Soporta:
  - Propiedades modernas de BBS por hueso: `pose_overlay:<hueso>` (head, left_arm, right_arm, left_leg, right_leg, anchor)
  - Rotacion secundaria `r2` (`rot_zyx(r) @ rot_zyx(r2)`)
  - `transform` + `transform_overlay` (giro del cuerpo entero `iy` y squash `bsx/bsy/bsz`)
  - Retorno suave al frente (2.70s -> 3.05s) para enlazar sin saltos con la camara del juego.
Genera:
  - personajes/ukyo/Animation/entrada_mundo.json
  - Imprime los cuadros clave de camara listos para js/combate/intro_entrada.js
"""
import json
import math
import os
import sys
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from bbsparse import load

DAT_SRC = r'f:\descargas de go\Entradaepica.dat'
OUT_JSON = os.path.join(ROOT, 'personajes', 'ukyo', 'Animation', 'entrada_mundo.json')
TPS = 20.0
HIP = 16.0
CLIP_END_TICK = 54.0   # ultimo keyframe de Entradaepica.dat (2.70s)
TAIL_SEC = 0.35        # transicion suave de regreso al frente (2.70s -> 3.05s)
LEN = CLIP_END_TICK / TPS + TAIL_SEC

# Cargar helpers de interpolacion exacta de BBS desde tools/bbs_a_clip.py
_clip_src = open(os.path.join(ROOT, 'tools', 'bbs_a_clip.py'), encoding='utf-8').read()
_head = _clip_src.split('# ======================= lectura de pistas')[0]
_ns = {'__file__': os.path.join(ROOT, 'tools', 'bbs_a_clip.py')}
_old_argv = sys.argv
sys.argv = ['bake_ukyo_entrada', DAT_SRC, OUT_JSON]
try:
    exec(compile(_head, 'bbs_a_clip_head', 'exec'), _ns)
finally:
    sys.argv = _old_argv

Chan = _ns['Chan']
film = _ns['film']
rp = film['replays'][0]
props = rp['properties']

DEF = {'r': 0.0, 'r2': 0.0, 't': 0.0, 's': 1.0, 'p': 0.0}
BONES = ['head', 'low_body', 'left_arm', 'right_arm', 'left_leg', 'right_leg']
C = np.diag([-1.0, 1.0, -1.0])


def rot_zyx(r):
    cx, sx, cy, sy, cz, sz = math.cos(r[0]), math.sin(r[0]), math.cos(r[1]), math.sin(r[1]), math.cos(r[2]), math.sin(r[2])
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Rz @ Ry @ Rx


def euler_xyz(M):
    y = math.asin(max(-1.0, min(1.0, M[0, 2])))
    if abs(M[0, 2]) < 0.9999999:
        x = math.atan2(-M[1, 2], M[2, 2])
        z = math.atan2(-M[0, 1], M[0, 0])
    else:
        x = math.atan2(M[2, 1], M[1, 1])
        z = 0.0
    return np.array([x, y, z])


def rot_xyz_three(a):
    cx, sx, cy, sy, cz, sz = math.cos(a[0]), math.sin(a[0]), math.cos(a[1]), math.sin(a[1]), math.cos(a[2]), math.sin(a[2])
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Rx @ Ry @ Rz


def comp_chans(prop, bone=None):
    kfs = prop['keyframes']
    out_ = {}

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
    return out_


def order_key(name):
    base = name.split(':')[0].split('.bones.')[0]
    if '_overlay' not in base:
        return -1
    suf = base.split('_overlay')[1]
    return 0 if suf == '' else int(suf) + 1


bone_tracks = {b: [] for b in BONES}
anchor_tracks = []
pose_props = sorted(
    [n for n, p in props.items() if n.startswith('pose') and not n.split('/')[0].isdigit() and p.get('keyframes')],
    key=order_key,
)
for n in pose_props:
    if ':' in n:
        bo = n.split(':', 1)[1]
        if bo == 'anchor':
            anchor_tracks.append(comp_chans(props[n]))
        elif bo in bone_tracks:
            bone_tracks[bo].append(comp_chans(props[n]))
        # Nombres de capas/facciones que no existen en R6 base (Boobs, LeftFist, etc.) se omiten si son vacíos.
        continue
    if '.bones.' in n:
        if n.split('.bones.')[1] == 'anchor':
            anchor_tracks.append(comp_chans(props[n]))
        continue
    used = {bo for kf in props[n]['keyframes'] for bo in ((kf.get('value') or {}).get('pose') or {})}
    for bo in used:
        if bo in bone_tracks:
            bone_tracks[bo].append(comp_chans(props[n], bo))

tr_props = sorted(
    [n for n, p in props.items() if n.startswith('transform') and not n.split('/')[0].isdigit() and p.get('keyframes')],
    key=order_key,
)
root_tracks = [comp_chans(props[n]) for n in tr_props]


def combine(chs, tick):
    t = np.zeros(3)
    s = np.ones(3)
    R_tot = np.eye(3)
    p = np.zeros(3)
    for k, ch in enumerate(chs):
        ot = np.array([ch[('t', i)].sample(tick) for i in range(3)])
        os_ = np.array([ch[('s', i)].sample(tick) for i in range(3)])
        orr = np.array([ch[('r', i)].sample(tick) for i in range(3)])
        orr2 = np.array([ch[('r2', i)].sample(tick) for i in range(3)])
        op = np.array([ch[('p', i)].sample(tick) for i in range(3)])
        Rk = rot_zyx(orr) @ rot_zyx(orr2)
        fix = ch['fix'].sample(tick) if k > 0 else 0.0
        if fix != 0:
            t = t + (ot - t) * fix
            s = s + (os_ - s) * fix
            R_tot = Rk if fix >= 0.999 else R_tot
        else:
            t = t + ot
            s = s + os_ - 1
            R_tot = R_tot @ Rk
        p = p + op
    return t, s, R_tot, p


ROT = {'head': ['hx', 'hy', 'hz'], 'low_body': ['tx', 'ty', 'tz'], 'left_arm': ['alx', 'aly', 'alz'], 'right_arm': ['arx', 'ary', 'arz'],
       'left_leg': ['llx', 'lly', 'llz'], 'right_leg': ['lrx', 'lry', 'lrz']}
POS = {'head': ['hpx', 'hpy', 'hpz'], 'low_body': ['tpx', 'tpy', 'tpz'], 'left_arm': ['alpx', 'alpy', 'alpz'], 'right_arm': ['arpx', 'arpy', 'arpz'],
       'left_leg': ['llpx', 'llpy', 'llpz'], 'right_leg': ['lrpx', 'lrpy', 'lrpz']}
SCALE = {'head': ('hscx', 'hscy', 'hscz'), 'low_body': ('tscx', 'tscy', 'tscz')}
SCALE1 = {'left_arm': 'als', 'right_arm': 'ars', 'left_leg': 'lls', 'right_leg': 'lrs'}
chan_names = []
for b in BONES:
    chan_names += ROT[b] + POS[b]
    if b in SCALE:
        chan_names += list(SCALE[b])
    if b in SCALE1:
        chan_names.append(SCALE1[b])
chan_names = sorted(set(chan_names + ['ix', 'iy', 'iz', 'bx', 'by', 'bz', 'bsx', 'bsy', 'bsz']))


def lowest(vals):
    g = lambda k, d=0.0: vals.get(k, d)
    Ri = rot_xyz_three([g('ix'), g('iy'), g('iz')])
    Si = np.diag([g('bsx', 1.0), g('bsy', 1.0), g('bsz', 1.0)])
    RiS = Ri @ Si
    Pi = np.array([g('bx'), 16 + g('by'), g('bz')])
    Rt = RiS @ rot_xyz_three([g('tx'), g('ty'), g('tz')])
    St = np.diag([g('tscx', 1), g('tscy', 1), g('tscz', 1)])
    Pt = Pi + RiS @ np.array([g('tpx'), -4 + g('tpy'), g('tpz')])
    parts = [(Pt, Rt @ St, (8, 12, 4), 6)]
    ph = Pt + Rt @ St @ np.array([g('hpx'), 12 + g('hpy'), g('hpz')])
    parts.append((ph, Rt @ St @ rot_xyz_three([g('hx'), g('hy'), g('hz')]) @ np.diag([g('hscx', 1), g('hscy', 1), g('hscz', 1)]), (8, 8, 8), 4))
    for sg, pre in ((-1, 'ar'), (1, 'al')):
        pa = Pt + Rt @ St @ np.array([sg * 6 + g(pre + 'px'), 10 + g(pre + 'py'), g(pre + 'pz')])
        parts.append((pa, Rt @ St @ rot_xyz_three([g(pre + 'x'), g(pre + 'y'), g(pre + 'z', 0.06 * -sg)]) @ np.diag([1, g(pre[0] + ('r' if sg < 0 else 'l') + 's', 1), 1]), (4, 12, 4), -4))
    for sg, pre in ((-1, 'lr'), (1, 'll')):
        pl = Pi + RiS @ np.array([sg * 2 + g(pre + 'px'), -4 + g(pre + 'py'), g(pre + 'pz')])
        parts.append((pl, RiS @ rot_xyz_three([g(pre + 'x'), g(pre + 'y'), g(pre + 'z')]) @ np.diag([1, g(pre[0] + pre[1] + 's', 1), 1]), (4, 12, 4), -6))
    lo = 1e9
    for P, M, (w, h, d), cy in parts:
        for sx_ in (-0.5, 0.5):
            for sy_ in (-0.5, 0.5):
                for sz_ in (-0.5, 0.5):
                    lo = min(lo, (P + M @ np.array([sx_ * w, cy + sy_ * h, sz_ * d]))[1])
    return lo


def sample_pose_at(tick):
    vals = {}
    M_root = np.eye(4)
    rs = np.ones(3)
    if root_tracks:
        rt, rs, Rr, rpv = combine(root_tracks, tick)
        t_px = rt * 16.0
        p_px = rpv * 16.0
        M_root[:3, :3] = Rr
        M_root[:3, 3] = t_px + p_px - Rr @ p_px
    M_anc = np.eye(4)
    if anchor_tracks:
        ta, sa, Ra, pa = combine(anchor_tracks, tick)
        a0 = np.array([0.0, 16.0, 0.0])
        Mb = np.eye(4)
        Mb[:3, :3] = Ra
        Mb[:3, 3] = a0 + ta + pa - Ra @ (a0 + pa)
        Cc = np.eye(4)
        Cc[:3, :3] = C
        M_anc = Cc @ Mb @ Cc
    M_tot = M_root @ M_anc
    R_root = M_tot[:3, :3]
    hip0 = np.array([0.0, HIP, 0.0])
    d_root = R_root @ hip0 + M_tot[:3, 3] - hip0

    for b in BONES:
        chs = bone_tracks[b]
        if chs:
            t, s, Rb, p = combine(chs, tick)
        else:
            t, s, Rb, p = np.zeros(3), np.ones(3), np.eye(3), np.zeros(3)
        Rg = C @ Rb @ C
        o_bbs = t + p - Rb @ (np.diag(s) @ p)
        o_g = C @ o_bbs
        ang = euler_xyz(Rg)
        for i, nme in enumerate(ROT[b]):
            vals[nme] = float(ang[i])
        for i, nme in enumerate(POS[b]):
            vals[nme] = float(o_g[i])
        if b in SCALE:
            for i, nme in enumerate(SCALE[b]):
                vals[nme] = float(s[i])
        if b == 'low_body':
            ang_i = euler_xyz(R_root)
            for i, nme in enumerate(('ix', 'iy', 'iz')):
                vals[nme] = float(ang_i[i])
            for i, nme in enumerate(('bx', 'by', 'bz')):
                vals[nme] = float(d_root[i])
            vals['bsx'], vals['bsy'], vals['bsz'] = float(rs[0]), float(rs[1]), float(rs[2])
        if b in SCALE1:
            vals[SCALE1[b]] = float(s[1])
    return vals


n_frames = int(round(LEN * 60)) + 1
rows = []
unw = {}


def unwrap(key, v):
    prev = unw.get(key)
    if prev is not None:
        while v - prev > math.pi:
            v -= 2 * math.pi
        while v - prev < -math.pi:
            v += 2 * math.pi
    unw[key] = v
    return v


end_sec = CLIP_END_TICK / TPS
end_vals = sample_pose_at(CLIP_END_TICK)
for i in range(n_frames):
    tm = min(i / 60.0, LEN)
    if tm <= end_sec:
        vals = sample_pose_at(tm * TPS)
    else:
        # Cola suave 2.70s -> 3.05s: gira el cuerpo de +90 deg al frente (0 deg) y relaja a guardia neutra
        u = (tm - end_sec) / max(1e-6, TAIL_SEC)
        w = u * u * (3 - 2 * u)
        vals = {}
        for c in chan_names:
            defv = 1.0 if (c.startswith('bs') or c.startswith('tsc') or c.startswith('hsc') or c in ('als', 'ars', 'lls', 'lrs')) else 0.0
            vals[c] = end_vals.get(c, defv) * (1 - w) + defv * w
    for c in ('ix', 'iy', 'iz', 'tx', 'ty', 'tz', 'hx', 'hy', 'hz', 'alx', 'aly', 'alz', 'arx', 'ary', 'arz', 'llx', 'lly', 'llz', 'lrx', 'lry', 'lrz'):
        vals[c] = unwrap(c, vals.get(c, 0.0))
    rows.append([round(tm, 6)] + [round(vals.get(c, 0.0), 6) for c in chan_names])

# Ajuste de suelo para que los pies nunca se hundan ni floten durante la inclinacion del anchor
ci_by = chan_names.index('by') + 1
lows = [lowest(dict(zip(chan_names, r_[1:]))) for r_ in rows]
want = [-lo if lo < 0 else -lo * max(0.0, min(1.0, 1 - (lo - 1.0) / 5.0)) for lo in lows]
K = 2
sm = [sum(want[max(0, min(len(want) - 1, i + j))] for j in range(-K, K + 1)) / (2 * K + 1) for i in range(len(want))]
for i, r_ in enumerate(rows):
    d = max(sm[i], -lows[i]) if lows[i] < 0 else sm[i]
    r_[ci_by] = round(r_[ci_by] + d, 6)

clip = {'length': round(LEN, 4), 'loop': False, 'contacts': [], 'channels': chan_names, 'samples': rows}
os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
with open(OUT_JSON, 'w', encoding='utf-8') as f:
    json.dump(clip, f, ensure_ascii=False, separators=(',', ':'))

print(f'Guardado {OUT_JSON}: len={LEN:.2f}s, {len(rows)} cuadros, {len(chan_names)} canales')
print(f'Min foot y before clamp: {min(lows):.2f} px')
for t_chk in (0.0, 0.8, 1.05, 1.3, 1.85, 2.4, 2.7, 3.05):
    idx = min(len(rows) - 1, round(t_chk * 60))
    mp = dict(zip(chan_names, rows[idx][1:]))
    print(f'  t={rows[idx][0]:.2f}s: iy={mp["iy"]:.2f} bsy={mp["bsy"]:.2f} by={mp["by"]:.2f} ar=({mp["arx"]:.2f},{mp["ary"]:.2f},{mp["arz"]:.2f}) al=({mp["alx"]:.2f},{mp["aly"]:.2f},{mp["alz"]:.2f}) h=({mp["hx"]:.2f},{mp["hy"]:.2f},{mp["hz"]:.2f})')
