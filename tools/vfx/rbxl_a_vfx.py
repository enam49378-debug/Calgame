"""
rbxl_a_vfx.py — convierte los ParticleEmitter de un .rbxl de Roblox en datos para el juego.

Copia EXACTO el comportamiento de cada partícula (cuántas salen y cuándo, vida, velocidad,
dispersión, drag, aceleración, curvas de tamaño/transparencia/squash, color, giro, orientación,
flipbook, posición y dirección de cada emisor dentro del efecto). Las texturas NO se copian:
cada emisor recibe un "tipo de textura" que el juego dibuja (js/graficos/emisor_rbx.js).

Uso:
    python tools/vfx/rbxl_a_vfx.py RUTA.rbxl [--lista] [--salida js/graficos/vfx_rbx_datos.js]

Necesita los paquetes zstandard y lz4 (los chunks del .rbxl vienen comprimidos).
"""
import sys, os, struct, json, re, math, argparse
import zstandard, lz4.block

# ------------------------------------------------------------------ lector binario .rbxl
def rot_f(u):
    u = ((u >> 1) | (u << 31)) & 0xffffffff
    return struct.unpack('<f', struct.pack('<I', u))[0]

def deint(b, n, w=4):
    out = []
    for i in range(n):
        v = 0
        for k in range(w):
            v = (v << 8) | b[k * n + i]
        out.append(v)
    return out

def zz(u): return (u >> 1) ^ -(u & 1)

class R:
    def __init__(s, b): s.b, s.p = b, 0
    def u8(s): v = s.b[s.p]; s.p += 1; return v
    def u32(s): v = struct.unpack_from('<I', s.b, s.p)[0]; s.p += 4; return v
    def f32(s): v = struct.unpack_from('<f', s.b, s.p)[0]; s.p += 4; return v
    def raw(s, n): v = s.b[s.p:s.p + n]; s.p += n; return v
    def bstr(s): return s.raw(s.u32())

NORMAL = [(1, 0, 0), (0, 1, 0), (0, 0, 1), (-1, 0, 0), (0, -1, 0), (0, 0, -1)]  # Right Top Back Left Bottom Front

def basic_rot(i):   # orientaciones "básicas" de CFrame (id != 0)
    i -= 1
    x, y = NORMAL[i // 6], NORMAL[i % 6]
    z = (x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0])
    return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]   # matriz fila a fila (columnas = ejes)

def read_place(path):
    data = open(path, 'rb').read()
    assert data[:8] == b'<roblox!', 'no es un .rbxl binario'
    p = 32; D = zstandard.ZstdDecompressor()
    classes, insts, parent = {}, {}, {}
    while p < len(data):
        name = data[p:p + 4].rstrip(b'\0').decode(); cl, ul = struct.unpack_from('<II', data, p + 4); p += 16
        if cl == 0: body = data[p:p + ul]; p += ul
        else:
            c = data[p:p + cl]; p += cl
            body = D.decompress(c, max_output_size=ul) if c[:4] == b'\x28\xb5\x2f\xfd' else lz4.block.decompress(c, uncompressed_size=ul)
        r = R(body)
        if name == 'INST':
            cid = r.u32(); cname = r.bstr().decode(); r.u8(); n = r.u32()
            acc = 0; lst = []
            for v in deint(r.raw(4 * n), n): acc += zz(v); lst.append(acc)
            classes[cid] = (cname, lst)
            for ref in lst: insts[ref] = {'class': cname, 'props': {}, 'ref': ref}
        elif name == 'PROP':
            cid = r.u32(); pn = r.bstr().decode(); t = r.u8()
            cname, refs = classes[cid]; n = len(refs); vals = None
            try:
                if t == 0x01:
                    vals = [r.bstr() for _ in refs]
                    if pn != 'AttributesSerialize': vals = [v.decode('utf-8', 'replace') for v in vals]
                elif t == 0x02: vals = [bool(x) for x in r.raw(n)]
                elif t == 0x03: vals = [zz(x) for x in deint(r.raw(4 * n), n)]
                elif t == 0x04: vals = [rot_f(x) for x in deint(r.raw(4 * n), n)]
                elif t == 0x0C or t == 0x0E:
                    a, b, c = [deint(r.raw(4 * n), n) for _ in range(3)]
                    vals = [[rot_f(x), rot_f(y), rot_f(z)] for x, y, z in zip(a, b, c)]
                elif t == 0x10:   # CFrame
                    rots = []
                    for _ in refs:
                        i = r.u8()
                        rots.append(list(struct.unpack_from('<9f', r.raw(36))) if i == 0 else basic_rot(i))
                    a, b, c = [deint(r.raw(4 * n), n) for _ in range(3)]
                    vals = [{'r': ro, 'p': [rot_f(x), rot_f(y), rot_f(z)]} for ro, x, y, z in zip(rots, a, b, c)]
                elif t == 0x12: vals = deint(r.raw(4 * n), n)
                elif t == 0x15:
                    vals = []
                    for _ in refs:
                        k = r.u32(); vals.append([[r.f32(), r.f32(), r.f32()] for _ in range(k)])
                elif t == 0x16:
                    vals = []
                    for _ in refs:
                        k = r.u32(); vals.append([[r.f32(), r.f32(), r.f32(), r.f32(), r.f32()][:4] for _ in range(k)])
                elif t == 0x17: vals = [[r.f32(), r.f32()] for _ in refs]
                elif t == 0x22:   # Content
                    kinds = [zz(x) for x in deint(r.raw(4 * n), n)]
                    nu = r.u32(); uris = [r.bstr().decode('utf-8', 'replace') for _ in range(nu)]
                    vals = []; ui = 0
                    for k in kinds:
                        if k == 1 and ui < nu: vals.append(uris[ui]); ui += 1
                        else: vals.append('')
            except Exception:
                vals = None
            if vals is not None:
                for ref, v in zip(refs, vals): insts[ref]['props'][pn] = v
        elif name == 'PRNT':
            r.u8(); n = r.u32()
            ch = deint(r.raw(4 * n), n); pa = deint(r.raw(4 * n), n)
            a = b = 0
            for c, q in zip(ch, pa): a += zz(c); b += zz(q); parent[a] = b
        elif name == 'END': break
    for o in insts.values(): o['children'] = []; o['parent'] = None
    roots = []
    for ref, o in insts.items():
        q = parent.get(ref, -1)
        if q in insts: o['parent'] = insts[q]; insts[q]['children'].append(o)
        else: roots.append(o)
    return roots

def attributes(raw):
    """AttributesSerialize -> dict (solo números, strings y bools; lo demás se salta)."""
    out = {}
    if not raw: return out
    try:
        r = R(raw); n = r.u32()
        for _ in range(n):
            k = r.bstr().decode('utf-8', 'replace'); t = r.u8()
            if t == 0x02: out[k] = r.bstr().decode('utf-8', 'replace')
            elif t == 0x03: out[k] = bool(r.u8())
            elif t == 0x05: out[k] = r.f32()
            elif t == 0x06: out[k] = struct.unpack_from('<d', r.raw(8))[0]
            elif t == 0x11: out[k] = [r.f32(), r.f32(), r.f32()]
            elif t == 0x1B: out[k] = [r.f32(), r.f32()]
            else: break
    except Exception:
        pass
    return out

# ------------------------------------------------------------------ geometría
def mat_mul(a, b):
    return [sum(a[i * 3 + k] * b[k * 3 + j] for k in range(3)) for i in range(3) for j in range(3)]
def mat_vec(m, v): return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]]
def cf_mul(a, b): return {'r': mat_mul(a['r'], b['r']), 'p': [x + y for x, y in zip(a['p'], mat_vec(a['r'], b['p']))]}
IDENT = {'r': [1, 0, 0, 0, 1, 0, 0, 0, 1], 'p': [0, 0, 0]}

def world_cf(o):
    """CFrame en el mundo del objeto que contiene al emisor (Part, MeshPart o Attachment)."""
    if o is None: return IDENT
    c = o['props'].get('CFrame')
    if o['class'] == 'Attachment':
        par = o['parent']
        return cf_mul(world_cf(par), c or IDENT)
    if c: return c
    return world_cf(o['parent']) if o['parent'] else IDENT

# ------------------------------------------------------------------ tipo de textura (dibujada en el juego)
def tex_kind(name, e):
    s = name.lower()
    fb = e['props'].get('FlipbookLayout', 0) or 0
    o = e['props'].get('Orientation', 0) or 0
    col = (e['props'].get('Color') or [[0, 1, 1, 1]])[0]
    dark = (col[1] + col[2] + col[3]) / 3 < .25
    has = lambda *ws: any(w in s for w in ws)
    if has('crack', 'crater', 'ground10', 'decal'): return 'crack' if dark or 'crack' in s else 'impact4'
    if has('smoke', 'dust', 'cloud', 'fog', 'mist', 'smokey', 'puff'): return 'smoke4'
    if has('fire', 'flame', 'explo', 'boom', 'blast', 'burn', 'lava'): return 'fire4'
    if has('lightning', 'elec', 'bolt', 'thunder', 'volt', 'zap'): return 'bolt'
    if has('cresent', 'crescent', 'slash', 'cut', 'arc', 'half'): return 'crescent' if not has('half') else 'halfring'
    if has('wind', 'swirl', 'twirl', 'spiral', 'air', 'tornado', 'vortex'): return 'wind'
    if has('ring', 'shock', 'wave', 'circle', 'pulse'): return 'circle4' if fb else 'ring'
    if has('impact', 'hit', 'burst', 'spike', 'shatter', 'break', 'star', 'yars'):
        return 'impact4' if fb or not has('star') else 'star'
    if has('spark', 'speck', 'dot', 'ember', 'debris', 'rock', 'shard', 'mini', 'particle', 'detail', 'line', 'streak', 'speed'):
        return 'spark' if o == 2 or has('line', 'streak', 'speed') else 'dot'
    if has('flash', 'glow', 'core', 'light', 'glare', 'aura', 'blur', 'bloom', 'orb', 'ball', 'energy'): return 'glow'
    if fb: return 'impact4'
    if o == 2: return 'spark'
    if o == 3: return 'ring'
    return 'glow'

# ------------------------------------------------------------------ exportar
EXCLUIR = ('hollow', 'reversal', 'lapse', 'ampfilaction', 'hakari', 'goku', 'yuta', 'ssj', 'black flash', 'blackflash',
           'gojo', 'sukuna', 'itadori', 'toji', 'robux', 'pika', 'naruto', 'rasengan', 'kamehameha', 'saitama', 'luffy')

def R3(v, d=3):
    if isinstance(v, float): return round(v, d) if abs(v) < 1e5 else (1e5 if v > 0 else -1e5)
    if isinstance(v, list): return [R3(x, d) for x in v]
    return v

def seq(v):
    """NumberSequence -> [[t, v, env], ...] (sin env si es 0); constante -> número."""
    if not v: return 0
    out = [[R3(k[0]), R3(k[1])] + ([R3(k[2])] if abs(k[2]) > 1e-4 else []) for k in v]
    if len(out) == 2 and out[0][1:] == out[1][1:]: return out[0][1] if len(out[0]) == 2 else out
    return out

def emitter_data(e, origin):
    P = e['props']; at = attributes(P.get('AttributesSerialize'))
    par = e['parent']
    cf = world_cf(par)
    pos = [a - b for a, b in zip(cf['p'], origin)]
    nd = NORMAL[P.get('EmissionDirection', 1) or 0]
    d = mat_vec(cf['r'], nd)
    col = P.get('Color') or [[0, 1, 1, 1], [1, 1, 1, 1]]
    cs = [[R3(k[0]), R3(k[1]), R3(k[2]), R3(k[3])] for k in col]
    if len(cs) == 2 and cs[0][1:] == cs[1][1:]: cs = cs[0][1:]
    out = {
        'n': P.get('Name', ''), 'tx': tex_kind(P.get('Name', ''), e),
        'tid': re.sub(r'\D', '', P.get('TextureContent', '') or '')[:14],
        'p': R3(pos), 'd': R3(d),
        'life': R3(P.get('Lifetime', [1, 1])), 'rate': R3(P.get('Rate', 0)), 'spd': R3(P.get('Speed', [0, 0])),
        'spr': R3(P.get('SpreadAngle', [0, 0])), 'acc': R3(P.get('Acceleration', [0, 0, 0])), 'drag': R3(P.get('Drag', 0)),
        'o': P.get('Orientation', 0), 'le': R3(P.get('LightEmission', 0)), 'br': R3(P.get('Brightness', 1)),
        'z': R3(P.get('ZOffset', 0)), 'rot': R3(P.get('Rotation', [0, 0])), 'rs': R3(P.get('RotSpeed', [0, 0])),
        'sz': seq(P.get('Size')), 'tr': seq(P.get('Transparency')), 'sq': seq(P.get('Squash')), 'col': cs,
        'ts': R3(P.get('TimeScale', 1)), 'vi': R3(P.get('VelocityInheritance', 0)), 'lock': bool(P.get('LockedToPart', False)),
        'en': bool(P.get('Enabled', True)),
    }
    fl = P.get('FlipbookLayout', 0) or 0
    if fl in (1, 2, 3):
        out['fb'] = [fl, P.get('FlipbookMode', 0) or 0, R3(P.get('FlipbookFramerate', [30, 30])), bool(P.get('FlipbookStartRandom', False))]
    if par is not None and par['class'] in ('Part', 'MeshPart'):   # emite desde el volumen de la pieza
        sz = par['props'].get('size')
        if sz: out['box'] = R3(sz); out['shape'] = P.get('Shape', 0) or 0; out['style'] = P.get('ShapeStyle', 0) or 0
        out['br3'] = R3(cf['r'])
    for k_src, k_dst in (('EmitCount', 'ec'), ('EmitDelay', 'ed'), ('EmitDuration', 'edur')):
        if isinstance(at.get(k_src), (int, float)): out[k_dst] = R3(float(at[k_src]))
    for k in [k for k, v in out.items() if v in (0, [0, 0], [0, 0, 0], False) and k not in ('o', 'le', 'tr', 'en')]: del out[k]
    if out.get('ts') == 1: del out['ts']
    if out.get('br') == 1: del out['br']
    return out

def all_of(o, cls):
    if o['class'] == cls: yield o
    for c in o['children']: yield from all_of(c, cls)

def effect_roots(ws):
    """Cada efecto = hijo directo de las carpetas del pack, o pieza suelta en Workspace."""
    roots = []
    for c in ws['children']:
        if not any(True for _ in all_of(c, 'ParticleEmitter')): continue
        if c['class'] in ('Folder', 'Model') and len(c['children']) > 1 and c['props'].get('Name') not in ('Gravity',):
            for k in c['children']:
                if any(True for _ in all_of(k, 'ParticleEmitter')): roots.append((c['props'].get('Name', ''), k))
        else:
            roots.append(('', c))
    return roots

def slug(s):
    s = re.sub(r'[^a-zA-Z0-9]+', '_', s).strip('_').lower()
    return s or 'efecto'

def export(path, salida, lista=False):
    roots = read_place(path)
    ws = next(r for r in roots if r['class'] == 'Workspace')
    lib = {}; skipped = []
    for cat, r in effect_roots(ws):
        nm = r['props'].get('Name', '')
        full = (cat + ' ' + nm).lower()
        if any(x in full for x in EXCLUIR) or any(True for _ in all_of(r, 'Humanoid')):
            skipped.append(cat + '/' + nm); continue
        ems = list(all_of(r, 'ParticleEmitter'))
        if not ems: continue
        pts = [world_cf(e['parent'])['p'] for e in ems]
        origin = [sum(p[0] for p in pts) / len(pts), min(p[1] for p in pts), sum(p[2] for p in pts) / len(pts)]
        if nm in ('Part', 'Attachment', 'Model', 'Workspace') or not nm:
            nm = ems[0]['props'].get('Name', 'efecto')
        key = slug((cat + '_' if cat in ('Anime', 'Big', 'Auras', 'Beams', 'Heads', 'Explosions') else '') + nm)
        base, i = key, 2
        while key in lib: key = f'{base}_{i}'; i += 1
        lib[key] = {'cat': cat or 'suelto', 'em': [emitter_data(e, origin) for e in ems]}
    if lista:
        for k, v in lib.items(): print(f'{k:40} {v["cat"]:12} emisores={len(v["em"])}')
        print('excluidos (personajes/anime con nombre propio):', skipped)
    js = ('/* Generado por tools/vfx/rbxl_a_vfx.py desde ' + os.path.basename(path) + ' — NO editar a mano.\n'
          '   Comportamiento exacto de los ParticleEmitter (las texturas las dibuja js/graficos/emisor_rbx.js). */\n'
          'window.CF_VFX_RBX = ' + json.dumps(lib, separators=(',', ':'), ensure_ascii=False) + ';\n')
    open(salida, 'w', encoding='utf-8').write(js)
    print(f'{len(lib)} efectos, {sum(len(v["em"]) for v in lib.values())} emisores -> {salida} ({len(js) // 1024} KB)')

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('rbxl'); ap.add_argument('--salida', default=os.path.join(os.path.dirname(__file__), '..', '..', 'js', 'graficos', 'vfx_rbx_datos.js'))
    ap.add_argument('--lista', action='store_true')
    a = ap.parse_args()
    export(a.rbxl, os.path.normpath(a.salida), a.lista)
