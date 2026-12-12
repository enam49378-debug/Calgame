"""Convierte un modelo de objeto BBS (model.bbs.json, Blockbench/BBS) a una malla lista para el juego.
Uso: python tools/armas/bbs_a_malla.py <model.bbs.json> <salida.js> <ruta_textura> [--var N]
Deja el modelo en la postura de reposo, con el agarre en z=0 y la punta hacia +z (como las armas de vóxeles).
Salida: window.CF_GUANTE = { p: posiciones (en píxeles), u: uv, i: índices, tex: ruta }"""
import json, math, sys

def rot(v, e, order='ZYX'):
    x, y, z = v
    rx, ry, rz = [math.radians(a) for a in e]
    def RX(x, y, z): c, s = math.cos(rx), math.sin(rx); return x, y*c - z*s, y*s + z*c
    def RY(x, y, z): c, s = math.cos(ry), math.sin(ry); return x*c + z*s, y, -x*s + z*c
    def RZ(x, y, z): c, s = math.cos(rz), math.sin(rz); return x*c - y*s, x*s + y*c, z
    # orden ZYX de three: R = Rz·Ry·Rx (primero X)
    return RZ(*RY(*RX(x, y, z)))

def main():
    src, out, tex = sys.argv[1:4]
    var = int(sys.argv[sys.argv.index('--var') + 1]) if '--var' in sys.argv else 0
    j = json.load(open(src, encoding='utf-8')); G = j['model']['groups']; TW, TH = j['model']['texture']
    def chain(n):
        c = []
        while n: c.append(n); n = G[n].get('parent')
        return c
    P, U, I = [], [], []
    for name, g in G.items():
        if 'VFX' in chain(name): continue   # anillos de efecto: los dibuja el juego aparte
        for c in g.get('cubes', []):
            f, s, uvs = c['from'], c['size'], c['uvs']
            x0, y0, z0 = f; x1, y1, z1 = x0 + s[0], y0 + s[1], z0 + s[2]
            # caras: (clave, 4 vértices [arriba-izq, arriba-der, abajo-der, abajo-izq] vistos desde fuera)
            neg, pos = ('front', 'back') if var == 0 else ('back', 'front')
            lr = ('right', 'left') if var < 2 else ('left', 'right')
            faces = {
                neg: [(x1, y1, z0), (x0, y1, z0), (x0, y0, z0), (x1, y0, z0)],   # -z visto desde -z (derecha = -x)
                pos: [(x0, y1, z1), (x1, y1, z1), (x1, y0, z1), (x0, y0, z1)],
                lr[0]: [(x0, y1, z0), (x0, y1, z1), (x0, y0, z1), (x0, y0, z0)],  # -x
                lr[1]: [(x1, y1, z1), (x1, y1, z0), (x1, y0, z0), (x1, y0, z1)],  # +x
                'top': [(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)],
                'bottom': [(x0, y0, z1), (x1, y0, z1), (x1, y0, z0), (x0, y0, z0)],
            }
            for k, vs in faces.items():
                if k not in uvs: continue
                a, b, cc, d = uvs[k]
                uv = [(a, b), (cc, b), (cc, d), (a, d)]
                base = len(P) // 3
                for v, (uu, vv) in zip(vs, uv):
                    for n in chain(name):
                        gg = G[n]
                        if gg.get('rotate'):
                            o = gg['origin']; v = tuple(a_ + b_ for a_, b_ in zip(rot(tuple(v[i] - o[i] for i in range(3)), gg['rotate']), o))
                    P += list(v); U += [uu / TW, 1 - vv / TH]
                I += [base, base + 1, base + 2, base, base + 2, base + 3]
    # fuera: la punta (dedos, -z en BBS) pasa a +z → giro de 180° en Y; centro en x,y de la mano y agarre en z=0
    xs, ys, zs = P[0::3], P[1::3], P[2::3]
    fist = G['Fist']['origin']
    ab = G['armBrace']['origin']; cx, cy, cz = ab[0], ab[1], fist[2]   # eje del brazo = centro del brazal; z en el puño
    Q = []
    for i in range(0, len(P), 3):
        Q += [-(P[i] - cx), P[i+1] - cy, -(P[i+2] - cz)]
    r = lambda a: [round(x, 3) for x in a]
    open(out, 'w', encoding='utf-8').write(
        '// Guante del Baneo (Mago del Tiempo) para elGatopro300. Generado por tools/armas/bbs_a_malla.py (no editar a mano).\n'
        'window.CF_GUANTE = ' + json.dumps({'p': r(Q), 'u': r(U), 'i': I, 'tex': tex}, separators=(',', ':')) + ';\n')
    print('vertices', len(Q) // 3, 'caras', len(I) // 3, 'bbox x', round(min(Q[0::3]), 1), round(max(Q[0::3]), 1), 'y', round(min(Q[1::3]), 1), round(max(Q[1::3]), 1), 'z', round(min(Q[2::3]), 1), round(max(Q[2::3]), 1))
main()
