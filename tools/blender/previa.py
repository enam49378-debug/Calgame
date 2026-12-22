"""
Visor rápido de la animación de Caída Libre (sin Blender): hojas de cuadros o video de los dos personajes.

  python tools/blender/previa.py hoja <salida.jpg> <t0> <t1> [n=12] [vista=lado|34|atras|arriba] [cols=6]
  python tools/blender/previa.py video <salida.mp4> <t0> <t1> [vista=34] [vel=1]
"""
import math
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import caida_libre_autor as AA  # noqa: E402
import cine_comun as C  # noqa: E402

RAIZ = os.path.abspath(os.path.join(AQUI, "..", ".."))
UV = {"head": ((0, 0), (32, 0), 8, 8, 8, -4, 0, -4), "body": ((16, 16), (16, 32), 8, 12, 4, -4, -12, -2),
      "right_arm": ((40, 16), (40, 32), 4, 12, 4, -2, -10, -2), "left_arm": ((32, 48), (48, 48), 4, 12, 4, -2, -10, -2),
      "right_leg": ((0, 16), (0, 32), 4, 12, 4, -2, -12, -2), "left_leg": ((16, 48), (0, 48), 4, 12, 4, -2, -12, -2)}


def quads(skin):
    im = np.array(Image.open(skin).convert("RGBA")).astype(float)
    out = {}
    for b, (o, o2, w, h, d, x0, y0, z0) in UV.items():
        P, N, K = [], [], []

        def cara(u0, v0, nu, nv, f, n):
            for i in range(nu):
                for j in range(nv):
                    c = im[o[1] + v0 + j, o[0] + u0 + i]
                    c2 = im[o2[1] + v0 + j, o2[0] + u0 + i]
                    P.append([f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1)])
                    N.append(n)
                    K.append((c2 if c2[3] > 128 else c)[:3])
        x1, y1, z1 = x0 + w, y0 + h, z0 + d
        cara(d, d, w, h, lambda i, j: (x0 + i, y1 - j, z1), (0, 0, 1))
        cara(2 * d + w, d, w, h, lambda i, j: (x1 - i, y1 - j, z0), (0, 0, -1))
        cara(0, d, d, h, lambda i, j: (x0, y1 - j, z0 + i), (-1, 0, 0))
        cara(d + w, d, d, h, lambda i, j: (x1, y1 - j, z1 - i), (1, 0, 0))
        cara(d, 0, w, d, lambda i, j: (x0 + i, y1, z0 + j), (0, 1, 0))
        cara(d + w, 0, w, d, lambda i, j: (x0 + i, y0, z1 - j), (0, -1, 0))
        out[b] = (np.array(P, float), np.array(N, float), np.array(K, float))
    return out


def lanza():
    P, N, K = [], [], []
    for z0, z1, r, col in ((-11, 17, .5, (143, 99, 57)), (17, 18, 1.5, (201, 169, 74)), (18, 22, 2, (43, 179, 168)), (22, 27, .8, (159, 247, 239))):
        for n in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0)):
            for a in range(int(z0), int(z1), 2):
                b = min(z1, a + 2)
                if n[0]:
                    q = [(n[0] * .5, -r, a), (n[0] * .5, r, a), (n[0] * .5, r, b), (n[0] * .5, -r, b)]
                else:
                    q = [(-.5, n[1] * r, a), (.5, n[1] * r, a), (.5, n[1] * r, b), (-.5, n[1] * r, b)]
                P.append(q); N.append(n); K.append(col)
    return np.array(P, float), np.array(N, float), np.array(K, float)


class Visor:
    def __init__(self, w=300, h=260):
        self.w, self.h = w, h
        self.sk = {"j": quads(os.path.join(RAIZ, "personajes", "javi", "skin.png")), "v": quads(os.path.join(RAIZ, "personajes", "randi", "skin.png"))}
        self.sk["j"]["right_arm_item"] = lanza()

    def cuadro(self, WJ, WV, ojo, mira, fov, pisos, texto="", extra=()):
        w, h = self.w, self.h
        im = Image.new("RGB", (w, h), (92, 98, 112))
        dr = ImageDraw.Draw(im)
        f = np.array(mira, float) - ojo
        f /= np.linalg.norm(f)
        r = np.cross(f, (0, 1, 0))
        r /= np.linalg.norm(r) or 1
        u = np.cross(r, f)
        esc = h / 2 / math.tan(math.radians(fov) / 2)

        def pr(P):
            q = P - ojo
            z = q @ f
            zz = np.maximum(z, 1.0)
            return np.stack([w / 2 + (q @ r) / zz * esc, h / 2 - (q @ u) / zz * esc], -1), z
        for y, cx, cz in pisos:
            g = 16
            cx, cz = round(cx / g) * g, round(cz / g) * g
            for a in range(-4, 5):
                for b in range(-4, 5):
                    P = np.array([[cx + a * g, y, cz + b * g], [cx + a * g + g, y, cz + b * g], [cx + a * g + g, y, cz + b * g + g], [cx + a * g, y, cz + b * g + g]], float)
                    s, z = pr(P)
                    if z.min() > 4 and ojo[1] > y:
                        c = (122, 116, 106) if (a + b + int(cx / g + cz / g)) % 2 else (110, 104, 96)
                        dr.polygon([tuple(p) for p in s], fill=c)
        for W, sk, y in ((WJ, self.sk["j"], pisos[0][0]), (WV, self.sk["v"], pisos[-1][0])):     # sombra
            if W is None:
                continue
            for b in sk:
                M = np.asarray(W[b])
                P = np.array([[x, yy, zz] for x in (-2, 2) for yy in (-10, 0) for zz in (-2, 2)], float) @ M[:3, :3].T + M[:3, 3]
                if P[:, 1].min() > y + 45 or ojo[1] < y:
                    continue
                c = P.mean(0)
                R = np.abs(P - c).max(0)
                S = np.array([[c[0] + math.cos(a) * R[0], y + .05, c[2] + math.sin(a) * R[2]] for a in np.linspace(0, 6.28, 10)])
                s, z = pr(S)
                if z.min() > 4:
                    dr.polygon([tuple(p) for p in s], fill=(78, 74, 70))
        lote = []
        luz = np.array([-.45, .8, .5]) / np.linalg.norm([.45, .8, .5])
        for W, sk in ((WJ, self.sk["j"]), (WV, self.sk["v"])):
            if W is None:
                continue
            for b, (P, N, K) in sk.items():
                M = np.asarray(W[b])
                Q = P @ M[:3, :3].T + M[:3, 3]
                n = N @ M[:3, :3].T
                c = Q.mean(1)
                ok = ((ojo - c) * n).sum(1) > 0
                if not ok.any():
                    continue
                s, z = pr(Q[ok])
                k = K[ok] * (.55 + .5 * np.clip(n[ok] @ luz, 0, 1))[:, None]
                for ss, zz, kk in zip(s, z, k):
                    if zz.min() > 2:
                        lote.append((float(zz.mean()), ss, kk))
        lote.sort(key=lambda x: -x[0])
        for _, ss, kk in lote:
            dr.polygon([tuple(p) for p in ss], fill=tuple(int(min(255, x)) for x in kk))
        if texto:
            dr.text((5, 4), texto, fill=(255, 255, 255))
        return im


def camara(J, V, t, vista, mem={}):
    ej, WJ = J.mundo(t)
    ev, WV = V.mundo(t)
    a = np.array([WJ["body"][k][3] for k in range(3)])
    b = np.array([WV["body"][k][3] for k in range(3)])
    la = np.array([WJ["low_body"][k][3] for k in range(3)])
    lb = np.array([WV["low_body"][k][3] for k in range(3)])
    a, b = (a + la) / 2, (b + lb) / 2
    junto = ej == ev and np.linalg.norm(a - b) < 90
    foco = vista.split(":")[1] if ":" in vista else None
    modo = vista.split(":")[0]
    c = a if foco == "j" else b if foco == "v" else (a + b) / 2 if junto else a
    d = b - a
    d[1] = 0
    if np.linalg.norm(d) < 5 or not junto:
        d = np.array(mem.get("d", (1.0, 0, 0)))
    d = d / np.linalg.norm(d)
    if "d" in mem:
        if np.dot(d, mem["d"]) < 0 and modo == "lado":
            pass
        d = d * .25 + np.array(mem["d"]) * .75
        d /= np.linalg.norm(d) or 1
    mem["d"] = d
    lat = np.array([-d[2], 0, d[0]])
    dist = 62 + (np.linalg.norm(a - b) if junto and not foco else 0) * .75
    if modo == "lado":
        ojo = c + lat * dist + (0, 9, 0)
    elif modo == "otro":
        ojo = c - lat * dist + (0, 9, 0)
    elif modo == "arriba":
        ojo = c + lat * 12 + (0, dist, 0)
    elif modo == "atras":
        ojo = c - d * dist * .8 + lat * dist * .45 + (0, 22, 0)
    else:
        ojo = c + (d * .55 + lat * .8) * dist + (0, 24, 0)
    return WJ, (WV if junto else None if foco != "v" else WV), ojo, c, 46


def pisos_de(J, V, t):
    out = []
    for P in (J, V):
        _, W = P.mundo(t)
        y = P.piso_real(t)
        out.append((y, W["low_body"][0][3], W["low_body"][2][3]))
    return out


if __name__ == "__main__":
    modo, sal = sys.argv[1], sys.argv[2]
    t0, t1 = float(sys.argv[3]), float(sys.argv[4])
    op = dict(a.split("=") for a in sys.argv[5:])
    J, V, T = AA.construir()
    vis = Visor(*((300, 260) if modo == "hoja" else (640, 480)))
    if modo == "hoja":
        n, cols = int(op.get("n", 12)), int(op.get("cols", 6))
        vistas = op.get("vista", "34").split(",")
        tira = []
        for v in vistas:
            for k in range(n):
                t = t0 + (t1 - t0) * k / max(1, n - 1)
                WJ, WV, ojo, c, fov = camara(J, V, t, v)
                tira.append(vis.cuadro(WJ, WV, ojo, c, fov, pisos_de(J, V, t), f"{t:.2f}"))
        filas = math.ceil(len(tira) / cols)
        hoja = Image.new("RGB", (cols * vis.w, filas * vis.h))
        for k, im in enumerate(tira):
            hoja.paste(im, (k % cols * vis.w, k // cols * vis.h))
        hoja.save(sal, quality=86)
        print("HOJA", sal, hoja.size)
    else:
        vel, v = float(op.get("vel", 1)), op.get("vista", "34")
        p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{vis.w}x{vis.h}", "-r", "24", "-i", "-",
                              "-pix_fmt", "yuv420p", "-crf", "23", sal], stdin=subprocess.PIPE)
        for k in range(int((t1 - t0) * 24 / vel)):
            t = t0 + k / 24 * vel
            WJ, WV, ojo, c, fov = camara(J, V, t, v)
            p.stdin.write(np.array(vis.cuadro(WJ, WV, ojo, c, fov, pisos_de(J, V, t), f"{t:.2f}")).tobytes())
        p.stdin.close()
        p.wait()
        print("VIDEO", sal)
