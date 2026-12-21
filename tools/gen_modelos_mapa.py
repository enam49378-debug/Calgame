"""Genera los objetos de calle de Ciudad Aurora como modelos de Blockbench (.bbmodel) en modelos/mapa/.
Escala: 1 m = 16 px (1 bloque). Postes, brazos y transformadores son cilindros (4 cubos girados 22.5 grados = 16 lados). Origen: base del objeto en el suelo, centrado; el brazo/frente mira a +Z (farola, poste)
o a +X (semaforo). Los cubos 'glow_*' son las partes que brillan. Mismas medidas que el codigo de ciudad_aurora_bg.js.
Uso: python tools/gen_modelos_mapa.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_modelos_abismo import Model

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'modelos', 'mapa'); os.makedirs(OUT, exist_ok=True)
ACERO, OSCURO, AMARILLO, MADERA, CERAMICA = '#7b838e', '#262b33', '#d99b26', '#4b3d33', '#9aa2ad'


def new(name):
    m = Model(name); m.out = OUT; m.bone('root', [0, 0, 0]); return m


def box(m, cx, y0, cz, w, h, d, color, name=None):   # centrado en x/z, desde y0 hacia arriba (px)
    return m.cube('root', [cx - w / 2, y0, cz - d / 2], [cx + w / 2, y0 + h, cz + d / 2], color, name)


ANG = (0, 22.5, 45, 67.5)   # 4 cubos girados = prisma de 16 lados, se ve redondo (como Roblox)


def cil(m, cx, y0, cz, r, h, color, name):   # cilindro vertical (r = radio en px)
    for i, a in enumerate(ANG):
        e = m.cube('root', [cx - r, y0 + i * .01, cz - r], [cx + r, y0 + h, cz + r], color, '%s_%d' % (name, i))
        e['origin'] = [cx, y0 + h / 2, cz]; e['rotation'] = [0, a, 0]


def cil_z(m, cx, cy, z0, r, L, color, name):   # cilindro horizontal a lo largo de Z
    for i, a in enumerate(ANG):
        e = m.cube('root', [cx - r, cy - r, z0 + i * .01], [cx + r, cy + r, z0 + L], color, '%s_%d' % (name, i))
        e['origin'] = [cx, cy, z0 + L / 2]; e['rotation'] = [0, 0, a]


def cil_x(m, x0, cy, cz, r, L, color, name):   # cilindro horizontal a lo largo de X
    for i, a in enumerate(ANG):
        e = m.cube('root', [x0 + i * .01, cy - r, cz - r], [x0 + L, cy + r, cz + r], color, '%s_%d' % (name, i))
        e['origin'] = [x0 + L / 2, cy, cz]; e['rotation'] = [a, 0, 0]


def farola():
    m = new('farola')
    cil(m, 0, 0, 0, 3.8, 6.4, OSCURO, 'base')
    cil(m, 0, 6.4, 0, 2.2, 24, ACERO, 'poste_bajo')
    cil(m, 0, 30.4, 0, 1.5, 69, ACERO, 'poste')
    cil_z(m, 0, 99.3, -1, .8, 30, ACERO, 'brazo')
    box(m, 0, 100.4, 26, 6.1, 2.0, 10, OSCURO, 'carcasa')
    box(m, 0, 99.6, 26, 4.6, 1.1, 8, '#fff1c4', 'glow_luz')
    m.save()


def semaforo():
    m = new('semaforo')
    cil(m, 0, 0, 0, 4.4, 7, OSCURO, 'base')
    cil(m, 0, 7, 0, 1.8, 95, ACERO, 'poste')
    cil_x(m, -1, 97.7, 0, 1.2, 91, ACERO, 'brazo')
    box(m, 16, 88, 0, 35, 1.3, 1.3, ACERO, 'tirante')
    for i, x in enumerate((38, 78)):
        box(m, x, 78, 0, 7.4, 20.5, 5.4, AMARILLO, 'cabezal%d' % i)
        box(m, x, 77.6, -2.4, 8.4, 21.5, 1, OSCURO, 'visera%d' % i)
        for dy, col, n in ((14.5, '#ff3344', 'rojo'), (8.5, '#ffcb38', 'ambar'), (2.5, '#34f576', 'verde')):
            box(m, x, 78 + dy, 2.9, 3.8, 3.8, 1.3, col, 'glow_%s%d' % (n, i))
    box(m, 3.5, 40, 0, 5, 8.4, 4.5, OSCURO, 'caja_peatonal')
    m.save()


def poste_electrico():
    m = new('poste_electrico')
    cil(m, 0, 0, 0, 2.7, 21, ACERO, 'zocalo')
    cil(m, 0, 21, 0, 2.3, 126, MADERA, 'poste')
    for k, y in enumerate((130, 141.5)):
        box(m, 0, y, 0, 38, 2.2, 2.6, MADERA, 'cruceta%d' % k)
        for j, x in enumerate((-16, 0, 16)):
            box(m, x, y + 2.2, 0, 1.4, 3.5, 1.4, CERAMICA, 'aislador%d_%d' % (k, j))
    for i, x in enumerate((-6.7, 6.7)):
        cil(m, x, 98, -5.8, 5.1, 18, CERAMICA, 'transformador%d' % i)
        cil(m, x, 116, -5.8, 5.6, 1.6, OSCURO, 'tapa%d' % i)
    cil_z(m, 0, 98.3, -1, .8, 31, ACERO, 'brazo_luz')
    box(m, 0, 100, 28, 6.7, 2.2, 11, OSCURO, 'carcasa')
    box(m, 0, 99.2, 28, 5.1, 1.3, 8.3, '#fff1c4', 'glow_luz')
    m.save()


def parada_bus():
    m = new('parada_bus')
    for sx in (-33.6, 33.6):
        for sz in (-12, 12): cil(m, sx, 0, sz, 1.1, 42.4, OSCURO, 'poste%d_%d' % (sx, sz))
    box(m, 0, 42.4, 1, 74.4, 2.6, 31, OSCURO, 'techo')
    box(m, 0, 6, -12, 64.8, 34.4, .8, '#8fb8d0', 'vidrio_fondo')
    box(m, -33.6, 6, 0, .8, 34.4, 22, '#8fb8d0', 'vidrio_lado')
    box(m, 33.6, 6, 0, 2.9, 34.4, 22, OSCURO, 'panel_lateral')
    box(m, 33.6, 7, 0, 3.4, 28, 18, '#e8506c', 'glow_cartel')
    box(m, -4, 9, -6.7, 44.8, 1.6, 7.4, '#8a5a35', 'banca')
    box(m, -21.6, 0, -6.7, 1.6, 8.8, 5.8, OSCURO, 'pata_banca1')
    box(m, 13.6, 0, -6.7, 1.6, 8.8, 5.8, OSCURO, 'pata_banca2')
    cil(m, -42.4, 0, 8.8, .8, 37.6, ACERO, 'poste_cartel')
    box(m, -42.4, 34, 8.8, 7.4, 10.9, .8, '#1d6fa5', 'cartel_bus')
    m.save()


if __name__ == '__main__':
    farola(); semaforo(); poste_electrico(); parada_bus()
