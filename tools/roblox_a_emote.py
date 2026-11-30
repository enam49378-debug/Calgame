"""Convierte una animación de Roblox Studio (.json de exportar_emote_roblox.lua o .rbxmx XML)
en un emote permanente para CalFight dentro de js/roblox_emotes.js (sin tocar tus emotes de Blockbench).

Uso:
  python tools/roblox_a_emote.py mi_baile.json --nombre "Teto Birdbrain" --ico "💃" --loop
  python tools/roblox_a_emote.py mi_baile.rbxmx --nombre "Baile Roblox" --ico "🕺"
"""
import argparse, json, math, os, re, sys, xml.etree.ElementTree as ET

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
TARGET_JS = os.path.join(ROOT, 'js', 'roblox_emotes.js')
STUD_TO_PX = 6.4
DEF_VAL = {'alz': 0.06, 'arz': -0.06}

def I3(): return [1.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 1.0]

def mul3(A, B):
    return [
        A[0]*B[0] + A[1]*B[3] + A[2]*B[6], A[0]*B[1] + A[1]*B[4] + A[2]*B[7], A[0]*B[2] + A[1]*B[5] + A[2]*B[8],
        A[3]*B[0] + A[4]*B[3] + A[5]*B[6], A[3]*B[1] + A[4]*B[4] + A[5]*B[7], A[3]*B[2] + A[4]*B[5] + A[5]*B[8],
        A[6]*B[0] + A[7]*B[3] + A[8]*B[6], A[6]*B[1] + A[7]*B[4] + A[8]*B[7], A[6]*B[2] + A[7]*B[5] + A[8]*B[8],
    ]

def flip_y180(R):
    return [R[0], -R[1], R[2], -R[3], R[4], -R[5], R[6], -R[7], R[8]]

def rot_xyz(x, y, z):
    cx, sx, cy, sy, cz, sz = math.cos(x), math.sin(x), math.cos(y), math.sin(y), math.cos(z), math.sin(z)
    return [
        cy * cz, -cy * sz, sy,
        sx * sy * cz + cx * sz, -sx * sy * sz + cx * cz, -sx * cy,
        -cx * sy * cz + sx * sz, cx * sy * sz + sx * cz, cx * cy,
    ]

def euler_xyz(M):
    m02 = max(-1.0, min(1.0, M[2]))
    y = math.asin(m02)
    if abs(m02) < 0.999999:
        x = math.atan2(-M[5], M[8])
        z = math.atan2(-M[1], M[0])
    else:
        x = math.atan2(M[7], M[4])
        z = 0.0
    return (x, y, z)

def mat_to_quat(M):
    t = M[0] + M[4] + M[8]
    if t > 0:
        s = 0.5 / math.sqrt(t + 1.0)
        w, x, y, z = 0.25 / s, (M[7] - M[5]) * s, (M[2] - M[6]) * s, (M[3] - M[1]) * s
    elif M[0] > M[4] and M[0] > M[8]:
        s = 2.0 * math.sqrt(1.0 + M[0] - M[4] - M[8])
        w, x, y, z = (M[7] - M[5]) / s, 0.25 * s, (M[1] + M[3]) / s, (M[2] + M[6]) / s
    elif M[4] > M[8]:
        s = 2.0 * math.sqrt(1.0 + M[4] - M[0] - M[8])
        w, x, y, z = (M[2] - M[6]) / s, (M[1] + M[3]) / s, 0.25 * s, (M[5] + M[7]) / s
    else:
        s = 2.0 * math.sqrt(1.0 + M[8] - M[0] - M[4])
        w, x, y, z = (M[3] - M[1]) / s, (M[2] + M[6]) / s, (M[5] + M[7]) / s, 0.25 * s
    l = math.sqrt(w*w + x*x + y*y + z*z) or 1.0
    return (x / l, y / l, z / l, w / l)

def quat_to_mat(q):
    x, y, z, w = q
    xx, yy, zz, xy, xz, yz, wx, wy, wz = x*x, y*y, z*z, x*y, x*z, y*z, w*x, w*y, w*z
    return [
        1 - 2*(yy + zz), 2*(xy - wz), 2*(xz + wy),
        2*(xy + wz), 1 - 2*(xx + zz), 2*(yz - wx),
        2*(xz - wy), 2*(yz + wx), 1 - 2*(xx + yy),
    ]

def slerp_quat(a, b, t):
    bx, by, bz, bw = b
    dot = a[0]*bx + a[1]*by + a[2]*bz + a[3]*bw
    if dot < 0:
        dot, bx, by, bz, bw = -dot, -bx, -by, -bz, -bw
    if dot > 0.9995:
        rx, ry, rz, rw = a[0]+(bx-a[0])*t, a[1]+(by-a[1])*t, a[2]+(bz-a[2])*t, a[3]+(bw-a[3])*t
        l = math.sqrt(rx*rx + ry*ry + rz*rz + rw*rw) or 1.0
        return (rx/l, ry/l, rz/l, rw/l)
    th = math.acos(max(-1.0, min(1.0, dot)))
    st = math.sin(th)
    wa, wb = math.sin((1.0 - t) * th) / st, math.sin(t * th) / st
    return (a[0]*wa + bx*wb, a[1]*wa + by*wb, a[2]*wa + bz*wb, a[3]*wa + bw*wb)

def scale_rot(M, w):
    if w <= 0: return I3()
    if w >= 1: return M
    return quat_to_mat(slerp_quat((0.0, 0.0, 0.0, 1.0), mat_to_quat(M), w))

def mul_vec(M, v):
    return (M[0]*v[0] + M[1]*v[1] + M[2]*v[2], M[3]*v[0] + M[4]*v[1] + M[5]*v[2], M[6]*v[0] + M[7]*v[1] + M[8]*v[2])

def lowest_y(v):
    g = lambda k, d=0.0: v.get(k, d)
    Ri = rot_xyz(g('ix'), g('iy'), g('iz'))
    Pi = (g('bx'), 16.0 + g('by'), g('bz'))
    Rt = mul3(Ri, rot_xyz(g('tx'), g('ty'), g('tz')))
    ot = mul_vec(Ri, (0.0, -4.0, 0.0))
    Pt = (Pi[0]+ot[0], Pi[1]+ot[1], Pi[2]+ot[2])
    oh = mul_vec(Rt, (0.0, 12.0, 0.0))
    parts = [
        (Pt, Rt, (8.0, 12.0, 4.0), 6.0),
        ((Pt[0]+oh[0], Pt[1]+oh[1], Pt[2]+oh[2]), mul3(Rt, rot_xyz(g('hx'), g('hy'), g('hz'))), (8.0, 8.0, 8.0), 4.0),
    ]
    for sg, pre in ((-1, 'ar'), (1, 'al')):
        o = mul_vec(Rt, (sg * 6.0, 10.0, 0.0))
        parts.append(((Pt[0]+o[0], Pt[1]+o[1], Pt[2]+o[2]), mul3(Rt, rot_xyz(g(pre+'x'), g(pre+'y'), g(pre+'z', -0.06 * sg))), (4.0, 12.0, 4.0), -4.0))
    for sg, pre in ((-1, 'lr'), (1, 'll')):
        o = mul_vec(Ri, (sg * 2.0, -4.0, 0.0))
        parts.append(((Pi[0]+o[0], Pi[1]+o[1], Pi[2]+o[2]), mul3(Ri, rot_xyz(g(pre+'x'), g(pre+'y'), g(pre+'z'))), (4.0, 12.0, 4.0), -6.0))
    lo = 1e9
    for P, M, sz, cy in parts:
        for sx in (-0.5, 0.5):
            for sy in (-0.5, 0.5):
                for szz in (-0.5, 0.5):
                    pt = mul_vec(M, (sx * sz[0], cy + sy * sz[1], szz * sz[2]))
                    lo = min(lo, P[1] + pt[1])
    return lo

def parse_rbxmx(text):
    root = ET.fromstring(text)
    kfs = None
    for item in root.iter('Item'):
        if item.attrib.get('class') == 'KeyframeSequence':
            kfs = item
            break
    if kfs is None:
        raise ValueError('No se encontró KeyframeSequence en .rbxmx (para CurveAnimation binario usa tools/exportar_emote_roblox.lua en Studio)')
    def prop(el, name, default=''):
        pr = el.find('Properties')
        if pr is None: return default
        for ch in pr:
            if ch.attrib.get('name') == name:
                return ch.text or default
        return default
    def cframe(el, name='CFrame'):
        pr = el.find('Properties')
        if pr is None: return None
        for ch in pr:
            if ch.attrib.get('name') == name:
                gf = lambda tag, d=0.0: float(ch.findtext(tag, str(d)))
                return {
                    'p': [gf('X'), gf('Y'), gf('Z')],
                    'r': [gf('R00', 1), gf('R01'), gf('R02'), gf('R10'), gf('R11', 1), gf('R12'), gf('R20'), gf('R21'), gf('R22', 1)],
                }
        return None
    name = prop(kfs, 'Name', 'Emote Roblox')
    loop = prop(kfs, 'Loop', 'true').lower() != 'false'
    frames = []
    for kf in kfs.findall('Item'):
        if kf.attrib.get('class') != 'Keyframe': continue
        t = float(prop(kf, 'Time', '0') or 0)
        bones = {}
        def walk(node):
            for ch in node.findall('Item'):
                if ch.attrib.get('class') == 'Pose':
                    bn = prop(ch, 'Name')
                    w = float(prop(ch, 'Weight', '1') or 1)
                    cf = cframe(ch)
                    if bn and cf and w > 0.001:
                        bones[bn] = cf
                    walk(ch)
        walk(kf)
        frames.append({'t': t, 'bones': bones})
    frames.sort(key=lambda f: f['t'])
    return {'name': name, 'loop': loop, 'length': frames[-1]['t'] if frames else 1.0, 'frames': frames}

def sample_bone(frames, bname, t):
    prev = nxt = None
    for f in frames:
        if bname in f['bones']:
            if f['t'] <= t + 1e-6: prev = f
            if f['t'] >= t - 1e-6 and nxt is None: nxt = f
    if prev is None and nxt is None: return None
    if prev is None: return nxt['bones'][bname]
    if nxt is None or prev is nxt: return prev['bones'][bname]
    u = (t - prev['t']) / (nxt['t'] - prev['t']) if nxt['t'] > prev['t'] else 0.0
    a, b = prev['bones'][bname], nxt['bones'][bname]
    p = [a['p'][i] + (b['p'][i] - a['p'][i]) * u for i in range(3)]
    r = quat_to_mat(slerp_quat(mat_to_quat(a['r']), mat_to_quat(b['r']), u))
    return {'p': p, 'r': r}

def retarget(raw, fps=30, lower_blend=0.42, force_loop=None):
    frames = []
    for f in raw.get('frames', []):
        bones = {}
        for k, v in (f.get('bones') or {}).items():
            if isinstance(v, list) and len(v) == 12:
                bones[k] = {'p': v[:3], 'r': v[3:12]}
            elif isinstance(v, dict) and 'p' in v and 'r' in v:
                bones[k] = v
        frames.append({'t': float(f.get('t', 0)), 'bones': bones})
    frames.sort(key=lambda f: f['t'])
    if not frames: raise ValueError('Sin fotogramas en la animación')
    length = max(0.25, float(raw.get('length') or frames[-1]['t'] or 1.0))
    loop = force_loop if force_loop is not None else bool(raw.get('loop', True))
    all_b = {k for f in frames for k in f['bones']}
    is_r15 = bool(all_b & {'LowerTorso', 'UpperTorso', 'LeftUpperArm', 'RightUpperArm'})

    CHANS = ['bx', 'by', 'bz', 'ix', 'iy', 'iz', 'tx', 'ty', 'tz', 'hx', 'hy', 'hz',
             'alx', 'aly', 'alz', 'arx', 'ary', 'arz', 'llx', 'lly', 'llz', 'lrx', 'lry', 'lrz']
    steps = max(2, int(round(length * fps)))
    unw = {}
    def unwrap(k, v):
        if k in unw:
            while v - unw[k] > math.pi: v -= 2 * math.pi
            while v - unw[k] < -math.pi: v += 2 * math.pi
        unw[k] = v
        return v
    rot_of = lambda b: flip_y180(b['r']) if b else I3()
    pos_of = lambda b: (-b['p'][0]*STUD_TO_PX, b['p'][1]*STUD_TO_PX, -b['p'][2]*STUD_TO_PX) if b else (0.0, 0.0, 0.0)

    rows = []
    min_floor = 1e9
    for i in range(steps + 1):
        t = min(i / fps, length)
        get_b = lambda n: sample_bone(frames, n, t)
        hrp = get_b('HumanoidRootPart')
        R_torso = I3()
        if is_r15:
            lt, ut = get_b('LowerTorso'), get_b('UpperTorso')
            R_inner = mul3(rot_of(hrp), rot_of(lt))
            pH, pL = pos_of(hrp), pos_of(lt)
            P_inner = (pH[0]+pL[0], pH[1]+pL[1], pH[2]+pL[2])
            R_torso = rot_of(ut)
            R_head = rot_of(get_b('Head'))
            R_al = mul3(rot_of(get_b('LeftUpperArm')), scale_rot(rot_of(get_b('LeftLowerArm')), lower_blend))
            R_ar = mul3(rot_of(get_b('RightUpperArm')), scale_rot(rot_of(get_b('RightLowerArm')), lower_blend))
            R_ll = mul3(rot_of(get_b('LeftUpperLeg')), scale_rot(rot_of(get_b('LeftLowerLeg')), lower_blend))
            R_lr = mul3(rot_of(get_b('RightUpperLeg')), scale_rot(rot_of(get_b('RightLowerLeg')), lower_blend))
        else:
            tr = get_b('Torso')
            R_inner = mul3(rot_of(hrp), rot_of(tr))
            pH, pT = pos_of(hrp), pos_of(tr)
            P_inner = (pH[0]+pT[0], pH[1]+pT[1], pH[2]+pT[2])
            R_head = rot_of(get_b('Head'))
            R_al = rot_of(get_b('Left Arm'))
            R_ar = rot_of(get_b('Right Arm'))
            R_ll = rot_of(get_b('Left Leg'))
            R_lr = rot_of(get_b('Right Leg'))

        vals = {'bx': P_inner[0], 'by': P_inner[1], 'bz': P_inner[2]}
        for keys, M in (
            (('ix', 'iy', 'iz'), R_inner), (('tx', 'ty', 'tz'), R_torso), (('hx', 'hy', 'hz'), R_head),
            (('alx', 'aly', 'alz'), R_al), (('arx', 'ary', 'arz'), R_ar),
            (('llx', 'lly', 'llz'), R_ll), (('lrx', 'lry', 'lrz'), R_lr),
        ):
            e = euler_xyz(M)
            for idx, kn in enumerate(keys):
                vals[kn] = unwrap(kn, e[idx])
        min_floor = min(min_floor, lowest_y(vals))
        rows.append((t, vals))

    lift = -min_floor if (min_floor < 0 or min_floor > 2.5) else 0.0
    for _, v in rows: v['by'] += lift
    used = [c for c in CHANS if any(abs(v.get(c, 0.0) - DEF_VAL.get(c, 0.0)) > 1e-3 for _, v in rows)]
    samples = [[round(t, 3)] + [round(v.get(c, 0.0), 3) for c in used] for t, v in rows]
    return {'length': round(length, 3), 'loop': loop, 'contacts': [], 'channels': used, 'samples': samples}

def install_into_js(name, ico, clip):
    src = open(TARGET_JS, encoding='utf-8').read()
    m = re.search(r'/\* CF_ROBLOX_BUNDLED_BEGIN \*/([\s\S]*?)/\* CF_ROBLOX_BUNDLED_END \*/', src)
    if not m:
        raise RuntimeError('No se encontraron los marcadores CF_ROBLOX_BUNDLED en js/roblox_emotes.js')
    body = m.group(1).strip()
    arr = json.loads('[' + body.rstrip(',') + ']') if body else []
    existing = next((i for i, e in enumerate(arr) if e['n'].lower() == name.lower()), -1)
    if existing >= 0:
        eid = arr[existing]['id']
        arr[existing] = {'id': eid, 'n': name, 'ico': ico, 'clipName': f'rbx_{eid}', 'clip': clip}
    else:
        eid = 300 + len(arr)
        arr.append({'id': eid, 'n': name, 'ico': ico, 'clipName': f'rbx_{eid}', 'clip': clip})
    serialized = ',\n    '.join(json.dumps(e, ensure_ascii=False, separators=(',', ':')) for e in arr)
    rep = f'/* CF_ROBLOX_BUNDLED_BEGIN */\n    {serialized}\n    /* CF_ROBLOX_BUNDLED_END */'
    new_src = src[:m.start()] + rep + src[m.end():]
    open(TARGET_JS, 'w', encoding='utf-8').write(new_src)
    return eid, len(arr)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('entrada', help='Archivo .json (exportar_emote_roblox.lua) o .rbxmx de Roblox Studio')
    ap.add_argument('--nombre', default=None, help='Nombre del emote en CalFight')
    ap.add_argument('--ico', default='🕺', help='Emoji/icono')
    ap.add_argument('--loop', action='store_true', default=None, help='Forzar bucle infinito')
    ap.add_argument('--once', action='store_true', help='Reproducir una sola vez')
    args = ap.parse_args()

    raw_text = open(args.entrada, encoding='utf-8').read().strip()
    m = re.search(r'CALFIGHT_RBX_EMOTE_START([\s\S]*?)CALFIGHT_RBX_EMOTE_END', raw_text)
    if m: raw_text = m.group(1).strip()

    if raw_text.startswith('<'):
        raw = parse_rbxmx(raw_text)
    else:
        raw = json.loads(raw_text)
    force_loop = False if args.once else (True if args.loop else None)
    clip = retarget(raw, force_loop=force_loop)
    name = args.nombre or raw.get('name') or os.path.splitext(os.path.basename(args.entrada))[0]
    eid, total = install_into_js(name, args.ico, clip)
    print(f'OK: "{name}" instalado como id={eid} ({clip["length"]}s, {len(clip["samples"])} frames, {len(clip["channels"])} canales). Total emotes Roblox: {total}.')

if __name__ == '__main__':
    main()
