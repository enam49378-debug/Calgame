"""Exporta los objetos de calle de Ciudad Aurora como .obj + .mtl (cilindros reales de 24 lados) en modelos/mapa/obj/.
Se abren en Blender, Blockbench (File > Import > OBJ), etc. Unidades: metros, Y hacia arriba, base en el suelo,
brazo de farola/poste hacia +Z, brazo del semaforo hacia +X. Materiales 'glow_*' = partes que brillan.
Uso: python tools/gen_obj_mapa.py"""
import math, os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'modelos', 'mapa', 'obj'); os.makedirs(OUT, exist_ok=True)
ACERO, OSCURO, AMARILLO, MADERA, CERAMICA = '#7b838e', '#262b33', '#d99b26', '#4b3d33', '#9aa2ad'
SEG = 24
S = 1 / 16.0   # las medidas estan en px (16 px = 1 m)


class Obj:
    def __init__(self, name): self.name = name; self.v = []; self.parts = []; self.mats = {}

    def mat(self, color, glow=False):
        key = ('glow_' if glow else 'm_') + color[1:]
        self.mats[key] = (color, glow); return key

    def _add(self, name, mat, verts, faces):
        base = len(self.v); self.v += verts
        self.parts.append((name, mat, [[base + i + 1 for i in f] for f in faces]))

    def box(self, cx, y0, cz, w, h, d, color, name):
        g = name.startswith('glow'); x0, x1, z0, z1, y1 = cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2, y0 + h
        v = [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), (x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)]
        f = [[0, 1, 2, 3][::-1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
        f = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
        self._add(name, self.mat(color, g), [tuple(c * S for c in p) for p in v], f)

    def cyl(self, axis, a, b, c, r, L, color, name):
        """axis 'y': base en (a, b=y0, c) sube L | 'z': centro (a, b=cy) desde z=c, largo L | 'x': desde x=a, centro (b=cy, c=cz)"""
        g = name.startswith('glow'); v = []; f = []
        for i in range(SEG):
            t = i / SEG * math.tau; u, w = math.cos(t) * r, math.sin(t) * r
            if axis == 'y': p0, p1 = (a + u, b, c + w), (a + u, b + L, c + w)
            elif axis == 'z': p0, p1 = (a + u, b + w, c), (a + u, b + w, c + L)
            else: p0, p1 = (a, b + u, c + w), (a + L, b + u, c + w)
            v += [p0, p1]
        for i in range(SEG):
            j = (i + 1) % SEG; f.append([2 * i, 2 * j, 2 * j + 1, 2 * i + 1])
        f.append([2 * i for i in range(SEG)][::-1]); f.append([2 * i + 1 for i in range(SEG)])
        self._add(name, self.mat(color, g), [tuple(q * S for q in p) for p in v], f)

    def save(self):
        with open(os.path.join(OUT, self.name + '.mtl'), 'w') as m:
            for k, (c, g) in self.mats.items():
                r, gg, bb = (int(c[i:i + 2], 16) / 255 for i in (1, 3, 5))
                m.write('newmtl %s\nKd %.3f %.3f %.3f\nKa 0 0 0\n%s\n' % (k, r, gg, bb, ('Ke %.3f %.3f %.3f' % (r, gg, bb)) if g else 'Ke 0 0 0'))
        with open(os.path.join(OUT, self.name + '.obj'), 'w') as o:
            o.write('# %s - Ciudad Aurora (metros, Y arriba)\nmtllib %s.mtl\n' % (self.name, self.name))
            for p in self.v: o.write('v %.4f %.4f %.4f\n' % p)
            for n, mt, fs in self.parts:
                o.write('o %s\nusemtl %s\n' % (n, mt))
                for f in fs: o.write('f ' + ' '.join(map(str, f)) + '\n')
        print(self.name, len(self.parts), 'piezas')


def farola():
    m = Obj('farola')
    m.cyl('y', 0, 0, 0, 3.8, 6.4, OSCURO, 'base'); m.cyl('y', 0, 6.4, 0, 2.2, 24, ACERO, 'poste_bajo'); m.cyl('y', 0, 30.4, 0, 1.5, 69, ACERO, 'poste')
    m.cyl('z', 0, 99.3, -1, .8, 30, ACERO, 'brazo')
    m.box(0, 100.4, 26, 6.1, 2.0, 10, OSCURO, 'carcasa'); m.box(0, 99.6, 26, 4.6, 1.1, 8, '#fff1c4', 'glow_luz')
    m.save()


def semaforo():
    m = Obj('semaforo')
    m.cyl('y', 0, 0, 0, 4.4, 7, OSCURO, 'base'); m.cyl('y', 0, 7, 0, 1.8, 95, ACERO, 'poste'); m.cyl('x', -1, 97.7, 0, 1.2, 91, ACERO, 'brazo')
    m.box(16, 88, 0, 35, 1.3, 1.3, ACERO, 'tirante')
    for i, x in enumerate((38, 78)):
        m.box(x, 78, 0, 7.4, 20.5, 5.4, AMARILLO, 'cabezal%d' % i); m.box(x, 77.6, -2.4, 8.4, 21.5, 1, OSCURO, 'visera%d' % i)
        for dy, col, n in ((14.5, '#ff3344', 'rojo'), (8.5, '#ffcb38', 'ambar'), (2.5, '#34f576', 'verde')):
            m.box(x, 78 + dy, 2.9, 3.8, 3.8, 1.3, col, 'glow_%s%d' % (n, i))
    m.box(3.5, 40, 0, 5, 8.4, 4.5, OSCURO, 'caja_peatonal')
    m.save()


def poste_electrico():
    m = Obj('poste_electrico')
    m.cyl('y', 0, 0, 0, 2.7, 21, ACERO, 'zocalo'); m.cyl('y', 0, 21, 0, 2.3, 126, MADERA, 'poste')
    for k, y in enumerate((130, 141.5)):
        m.box(0, y, 0, 38, 2.2, 2.6, MADERA, 'cruceta%d' % k)
        for j, x in enumerate((-16, 0, 16)): m.cyl('y', x, y + 2.2, 0, .7, 3.5, CERAMICA, 'aislador%d_%d' % (k, j))
    for i, x in enumerate((-6.7, 6.7)):
        m.cyl('y', x, 98, -5.8, 5.1, 18, CERAMICA, 'transformador%d' % i); m.cyl('y', x, 116, -5.8, 5.6, 1.6, OSCURO, 'tapa%d' % i)
    m.cyl('z', 0, 98.3, -1, .8, 31, ACERO, 'brazo_luz')
    m.box(0, 100, 28, 6.7, 2.2, 11, OSCURO, 'carcasa'); m.box(0, 99.2, 28, 5.1, 1.3, 8.3, '#fff1c4', 'glow_luz')
    m.save()


def parada_bus():
    m = Obj('parada_bus')
    for sx in (-33.6, 33.6):
        for sz in (-12, 12): m.cyl('y', sx, 0, sz, 1.1, 42.4, OSCURO, 'poste%d_%d' % (sx, sz))
    m.box(0, 42.4, 1, 74.4, 2.6, 31, OSCURO, 'techo')
    m.box(0, 6, -12, 64.8, 34.4, .8, '#8fb8d0', 'vidrio_fondo'); m.box(-33.6, 6, 0, .8, 34.4, 22, '#8fb8d0', 'vidrio_lado')
    m.box(33.6, 6, 0, 2.9, 34.4, 22, OSCURO, 'panel_lateral'); m.box(33.6, 7, 0, 3.4, 28, 18, '#e8506c', 'glow_cartel')
    m.box(-4, 9, -6.7, 44.8, 1.6, 7.4, '#8a5a35', 'banca'); m.box(-21.6, 0, -6.7, 1.6, 8.8, 5.8, OSCURO, 'pata_banca1'); m.box(13.6, 0, -6.7, 1.6, 8.8, 5.8, OSCURO, 'pata_banca2')
    m.cyl('y', -42.4, 0, 8.8, .8, 37.6, ACERO, 'poste_cartel'); m.box(-42.4, 34, 8.8, 7.4, 10.9, .8, '#1d6fa5', 'cartel_bus')
    m.save()


def bolardo():
    m = Obj('bolardo')
    m.cyl('y', 0, 0, 0, 1.9, 14.7, '#d8ab2e', 'cuerpo'); m.cyl('y', 0, 14.7, 0, 1.9, .5, '#a88418', 'tapa')
    m.cyl('y', 0, 10.6, 0, 2.0, 2.0, '#e6e9ee', 'banda_reflectante'); m.cyl('y', 0, 0, 0, 2.6, .8, OSCURO, 'base')
    m.save()


def cartel_calle():   # placa verde de nombre de calle (el texto va como textura aparte)
    m = Obj('cartel_calle')
    m.box(0, 0, 0, 33.6, 6.7, 1.1, '#155e3b', 'placa')
    m.box(0, 0.3, .7, 32.4, .5, .3, '#e6f4ea', 'borde_inferior'); m.box(0, 5.9, .7, 32.4, .5, .3, '#e6f4ea', 'borde_superior')
    m.box(-16, 0.3, .7, .5, 6.1, .3, '#e6f4ea', 'borde_izq'); m.box(16, 0.3, .7, .5, 6.1, .3, '#e6f4ea', 'borde_der')
    m.save()


def boca_tormenta():
    m = Obj('boca_tormenta')
    m.box(0, 0, 0, 24.8, 2.7, 8.3, '#3a4048', 'marco_bordillo')
    m.box(0, 2.7, 0, 22, .4, 5.6, OSCURO, 'fondo')
    for i in range(7): m.box(-9 + i * 3, 2.7, 0, 1.0, .9, 5.6, '#1a1e24', 'reja_barra%d' % i)
    m.save()


def tapa_alcantarilla():
    m = Obj('tapa_alcantarilla')
    m.cyl('y', 0, 0, 0, 10, .6, '#24272c', 'disco'); m.cyl('y', 0, .6, 0, 9.4, .25, '#3a3f46', 'borde_alto')
    m.cyl('y', 0, .6, 0, 8.6, .15, '#24272c', 'fondo_interior')
    for i in range(6):
        a = i * math.pi / 6; m.box(0, .75, 0, 17, .6, 1.1, '#3a3f46', 'costilla%d' % i) if i == 0 else None
    m.cyl('y', 0, .75, 0, 2.2, .5, '#3a3f46', 'centro')
    m.save()


def supermercado():
    """Aurora Market 17x12 m, origen = centro del edificio en el suelo, puerta al NORTE (-Z), estacionamiento hacia -Z."""
    m = Obj('supermercado'); P = 16.0
    def B(cx, y0, cz, w, h, d, c, n): m.box(cx * P, y0 * P, cz * P, w * P, h * P, d * P, c, n)
    W, D, H, wt, dw, dh = 17.0, 12.0, 5.2, .42, 4.4, 3.3; fz = -D / 2; sp = (W - dw) / 2
    CREMA, TRIM, ROJO, BLANCO, VIDRIO, ASF = '#f3f1ea', '#3b4350', '#dc2f3a', '#f6f7f9', '#9bdcff', '#3f4652'
    # exterior
    B(0, 0, (fz - 11.6) / 2 + 0, W + 4.2, .05, -(fz - 11.6) - 0, ASF, 'estacionamiento') if False else B(0, 0, fz - 6.0, W + 4.2, .05, 12.0, ASF, 'estacionamiento')
    B(0, 0, fz - 6.0 + 0, 7.2, .1, 5.4, ASF, 'rampa_avenida') if False else None
    B(0, 0, fz - 1.1, W + .8, .07, 2.2, '#8b8f99', 'vereda_frente')
    for i, lx in enumerate([x * 2.9 - 8.7 for x in range(7)]):
        if abs(lx) < 4.2: continue
        B(lx, .05, fz - 4.0, .14, .02, 4.6, BLANCO, 'linea_cajon%d' % i)
    for k in range(-3, 4): B(k * .9, .05, fz - 3.4, .5, .02, 2.3, BLANCO, 'paso_peatonal%d' % (k + 3))
    # estructura
    B(W / 2 - wt / 2, 0, 0, wt, H, D, CREMA, 'pared_este'); B(-W / 2 + wt / 2, 0, 0, wt, H, D, CREMA, 'pared_oeste'); B(0, 0, D / 2 - wt / 2, W, H, wt, CREMA, 'pared_sur_fondo')
    B(0, 0, 0, W + .12, .6, D + .12, TRIM, 'zocalo')
    for i, sg in enumerate((-1, 1)):
        cx = sg * (dw / 2 + sp / 2)
        B(cx, 0, fz + wt / 2, sp, .85, wt, TRIM, 'muro_bajo%d' % i); B(cx, .85, fz + wt / 2, sp - .5, 2.35, .12, VIDRIO, 'vitrina%d' % i)
        B(cx, 3.3, fz + wt / 2, sp, H - 3.3, wt, CREMA, 'frente_alto%d' % i); B(sg * dw / 2, 0, fz + wt / 2, .2, dh, .24, TRIM, 'marco_puerta%d' % i)
    B(0, dh, fz + wt / 2, dw, H - dh, wt, CREMA, 'dintel'); B(0, .1, fz + wt / 2, dw - .2, dh - .2, .08, VIDRIO, 'puerta_vidrio')
    B(0, H, 0, W + .8, .34, D + .8, TRIM, 'techo'); B(0, H - .65, 0, W + .85, .3, D + .85, ROJO, 'cornisa_roja'); B(0, H - .88, 0, W + .88, .2, D + .88, BLANCO, 'cornisa_blanca')
    for i, (ax, az) in enumerate([(-4.2, 2.0), (-.2, 2.6), (4.6, 1.6)]): B(ax, H + .34, az, 2.4, .9, 1.8, '#b8c0c9', 'aire_techo%d' % i)
    B(0, 3.53, fz - 1.3, dw + 4.4, .18, 2.6, ROJO, 'marquesina')
    for i, sg in enumerate((-1, 1)): B(sg * (dw / 2 + 2.0), 0, fz - 2.4, .22, 3.55, .22, TRIM, 'poste_marquesina%d' % i)
    B(0, H - .1, fz - .18, 9.4, 1.45, .22, '#16222b', 'letrero_AURORA_SUPERMERCADO_24H')
    B(W / 2 + 1.0, 0, 13.0 - 15.0 - 0 + 0 if False else fz - 8.0, .5, 7.0, .5, TRIM, 'totem_poste'); B(W / 2 + 1.0, 7.0, fz - 8.0, 3.2, 1.25, .22, '#16222b', 'totem_letrero')
    for k in range(4): B(4.2 + k * .55, .45, fz - 1.3, .48, .34, .8, '#9aa4af', 'carrito%d' % k)
    # interior
    B(0, 0, 0, W - .2, .1, D - .2, '#e9edf1', 'piso')
    for lx in (-5.5, 0, 5.5):
        for j, lz in enumerate((-2.6, 1.6)): B(lx, H - .38, lz, 3.4, .08, .9, '#fff7dc', 'glow_panel_led_%d_%d' % (int(lx), j))
    for i, cxo in enumerate((-6.5, -3.8, 3.8, 6.5)):
        cz = fz + 2.6; B(cxo, 0, cz, 2.2, 1.0, .95, '#7a5a3a', 'caja_mostrador%d' % i); B(cxo, 1.0, cz, 2.3, .08, 1.05, BLANCO, 'caja_tapa%d' % i)
        B(cxo - .6, 1.08, cz, .5, .4, .55, TRIM, 'caja_registradora%d' % i); B(cxo, 2.45, cz - .2, .06, .5, .06, TRIM, 'caja_poste%d' % i); B(cxo, 2.85, cz - .2, .5, .3, .08, ROJO, 'caja_cartel%d' % i)
    prod = ['#ef4444', '#f59e0b', '#3b82f6', '#22c55e', '#a855f7', '#facc15', '#f97316']
    for gi in range(2):
        gz = -.6 + gi * 2.75
        B(0, .1, gz, 11.2, 1.8, .3, TRIM, 'gondola%d_cuerpo' % gi); B(0, 0, gz, 11.4, .14, 1.3, TRIM, 'gondola%d_base' % gi); B(0, 1.87, gz, 11.3, .3, 1.2, ROJO, 'gondola%d_cabecera' % gi)
        for si, sy in enumerate((.42, .98, 1.54)):
            B(0, sy - .035, gz, 11.3, .07, 1.2, BLANCO, 'gondola%d_estante%d' % (gi, si))
            for pi, pk in enumerate([-5.2 + .8 * q for q in range(14)]):
                B(pk, sy + .04, gz - .38, .55, .34, .4, prod[(pi + gi + si) % 7], 'producto_g%d_s%d_a%d' % (gi, si, pi)); B(pk, sy + .04, gz + .38, .55, .34, .4, prod[(pi + gi + si + 2) % 7], 'producto_g%d_s%d_b%d' % (gi, si, pi))
    for k in range(2):
        tz = -.6 + k * 3.4; tx = -W / 2 + 1.1; B(tx, 0, tz, 1.0, .8, 2.6, '#7a5a3a', 'mesa_fruta%d' % k)
        for j in range(8): B(tx + ((j % 2) - .5) * .4, .8, tz - 1.0 + (j // 2) * .62, .34, .26, .34, prod[(j + k * 3) % 7], 'fruta%d_%d' % (k, j))
    rz = D / 2 - .95; B(0, 0, rz, W - 2.4, 3.2, .95, TRIM, 'refrigeradores_cuerpo')
    for i, fx in enumerate([-W / 2 + 2.1 + 2.1 * q for q in range(8)]):
        B(fx, .4, rz - .44, 1.75, 2.5, .14, '#cff2ff', 'glow_refri_puerta%d' % i)
    m.save()


if __name__ == '__main__':
    farola(); semaforo(); poste_electrico(); parada_bus(); bolardo(); cartel_calle(); boca_tormenta(); tapa_alcantarilla(); supermercado()
