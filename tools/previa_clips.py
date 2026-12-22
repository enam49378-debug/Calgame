"""Visor rápido de clips del juego (personajes/<id>/**/Animation/*.json), sin abrir el juego: hoja de cuadros o video.

  python tools/previa_clips.py hoja  <salida.jpg> <clip.json> [<clip.json> ...] [n=8] [vista=lado|34|frente|atras] [paso=5.03]
  python tools/previa_clips.py video <salida.mp4> <clip.json> [<clip.json> ...] [vel=8.08] [paso=5.03] [vista=lado,34] [seg=3]
  python tools/previa_clips.py medir <clip.json> [...] [paso=...]        cuánto patina cada pie y si se hunde o flota

`paso` = bloques que avanza el personaje en un ciclo (si el clip trae "paso", se usa ese). Con vel=0 se queda en el lugar (idle).
La dirección sale del nombre: *_atras, *_izq, *_der.
"""
import json
import math
import os
import subprocess
import sys

import numpy as np
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, 'blender'))
sys.path.insert(0, os.path.join(AQUI, 'bbs_puente'))
from conversion import rot_xyz_three as R3  # noqa: E402


def mat(R, p):
    M = np.eye(4); M[:3, :3] = R; M[:3, 3] = p
    return M


def mundo(v, x=0.0, z=0.0, armado=True):
    """valores del clip -> matrices de cada parte en px (frente = +z), con la raíz en (x, 0, z)"""
    g = lambda k, d=0.0: v.get(k, d)
    I = mat(R3([g('ix'), g('iy'), g('iz')]), [x + g('bx'), 16 + g('by'), z + g('bz')])
    T = I @ mat(R3([g('tx'), g('ty'), g('tz')]), [g('tpx'), -4 + g('tpy'), g('tpz')])
    W = {'body': T @ mat(np.eye(3), [0, 12, 0]), 'head': T @ mat(R3([g('hx'), g('hy'), g('hz')]), [g('hpx'), 12 + g('hpy'), g('hpz')])}
    for s, p, b in ((-1, 'ar', 'right_arm'), (1, 'al', 'left_arm')):
        W[b] = T @ mat(R3([g(p + 'x'), g(p + 'y'), g(p + 'z')]), [s * 6 + g(p + 'px'), 10 + g(p + 'py'), g(p + 'pz')])
    for s, p, b in ((-1, 'lr', 'right_leg'), (1, 'll', 'left_leg')):
        W[b] = I @ mat(R3([g(p + 'x'), g(p + 'y'), g(p + 'z')]), [s * 2 + g(p + 'px'), -4 + g(p + 'py'), g(p + 'pz')])
    if armado:
        W['right_arm_item'] = W['right_arm'] @ mat(R3([g('sx'), g('sy'), g('sz')]), [0, -10, 0])
    else:                                          # en la espalda, cruzada
        W['right_arm_item'] = W['body'] @ mat(R3([math.pi / 2, 0, 0]) @ R3([0, .5, 0]), [0, -5, -3])
    return W


class Clip:
    def __init__(self, ruta, paso=None):
        self.d = json.load(open(ruta, encoding='utf-8')); self.n = os.path.splitext(os.path.basename(ruta))[0]
        self.L = self.d['length']; A = np.array(self.d['samples'], float); self.t, self.A = A[:, 0], A[:, 1:]
        self.paso = self.d.get('paso') or paso or 0
        self.dir = (0, -1) if '_atras' in self.n else (1, 0) if '_izq' in self.n else (-1, 0) if '_der' in self.n else (0, 1)
        self.armado = not self.n.endswith('_sin_arma')

    def valores(self, u):
        t = (u % 1.0) * self.L
        return {c: float(np.interp(t, self.t, self.A[:, i])) for i, c in enumerate(self.d['channels'])}

    def pose(self, u):
        s = u * self.paso * 16 if self.d.get('loop') else 0
        return mundo(self.valores(u), self.dir[0] * s, self.dir[1] * s, self.armado), (self.dir[0] * s, self.dir[1] * s)


def dibujar(vis, c, u, vista, texto='', dist=64):
    W, (x, z) = c.pose(u)
    a = {'lado': (1, 0, .10), '34': (.72, .72, .28), 'frente': (.12, 1, .16), 'atras': (.35, -1, .3), 'otro': (-1, 0.05, .1)}[vista]
    d = np.array([a[0], 0, a[1]]) / math.hypot(a[0], a[1])
    m = np.array([x, 14.5, z]); ojo = m + d * dist + [0, dist * a[2], 0]
    return vis.cuadro(W, None, ojo, m, 40, [(0, x, z)], texto)


def medir(c):
    """patinado: velocidad del pie apoyado respecto del piso, en % de la velocidad del personaje; y altura del pie más bajo"""
    N = 240; F = {k: [] for k in ('right_leg', 'left_leg')}; low = []
    for i in range(N + 1):
        W, _ = c.pose(i / N)
        lo = []
        for k in F:
            e = np.array([(W[k] @ [sx, -12, sz, 1])[:3] for sx in (-2, 2) for sz in (-2, 2)])
            F[k].append((e.mean(0), e[:, 1].min())); lo.append(e[:, 1].min())
        low.append(min(lo))
    out = []
    for k, f in F.items():
        P = np.array([a for a, _ in f]); y = np.array([b for _, b in f])
        ap = (y[:-1] < .6) & (y[1:] < .6)
        v = np.linalg.norm((P[1:] - P[:-1])[:, [0, 2]], axis=1) * N
        out.append('%s apoyado %d%% patina %d%%' % (k[:5], ap.mean() * 100, 100 * (v[ap].mean() if ap.any() else 0) / max(1e-6, c.paso * 16) if c.paso else 0))
    print('%-20s paso %.2f · %s · pie más bajo entre %.2f y %.2f px' % (c.n, c.paso, ' · '.join(out), min(low), max(low)))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    if len(sys.argv) < 3:
        print(__doc__); sys.exit()
    op = {a.split('=')[0]: a.split('=')[1] for a in sys.argv[2:] if '=' in a and not a.endswith('.json')}
    pos = [a for a in sys.argv[2:] if '=' not in a or a.endswith('.json')]
    paso = float(op['paso']) if 'paso' in op else None
    if sys.argv[1] == 'medir':
        for p in pos:
            medir(Clip(p, paso))
        sys.exit()
    from previa import Visor  # noqa: E402
    sal, clips = pos[0], [Clip(p, paso) for p in pos[1:]]
    vistas = op.get('vista', '34' if sys.argv[1] == 'hoja' else 'lado,34').split(',')
    if sys.argv[1] == 'hoja':
        n = int(op.get('n', 8)); vis = Visor(230, 230)
        im = Image.new('RGB', (230 * n, 230 * len(clips) * len(vistas)))
        for r, (c, v) in enumerate((c, v) for c in clips for v in vistas):
            for i in range(n):
                im.paste(dibujar(vis, c, i / n, v, '%s %d%%' % (c.n if i == 0 else '', 100 * i / n)), (230 * i, 230 * r))
        im.save(sal, quality=90)
    else:
        seg, vel, FPS = float(op.get('seg', 3)), float(op.get('vel', 8.08)), 30; w = int(op.get('w', 360)); vis = Visor(w, w)
        S = (w * len(clips), w * len(vistas))
        p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '%dx%d' % S, '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', sal], stdin=subprocess.PIPE)
        for f in range(int(seg * FPS)):
            im = Image.new('RGB', S)
            for i, c in enumerate(clips):
                u = f / FPS * vel / c.paso if c.paso and vel else f / FPS / c.L
                for j, v in enumerate(vistas):
                    im.paste(dibujar(vis, c, u, v, c.n if j == 0 else ''), (w * i, w * j))
            p.stdin.write(im.tobytes())
        p.stdin.close(); p.wait()
    print('listo:', sal)
