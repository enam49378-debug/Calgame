"""
¿Alguien atraviesa algo? (sin Blender)   python tools/blender/revisar_choques.py [piezas]
  - paredes, ventanas, columnas, escritorios, pisos y techos del edificio contra las cajas de los dos cuerpos
  - con "piezas": también los escombros, con el recorrido que ya calculó Blender (blender/javi_caida_libre/export/caida_libre.json)
Dice cuánto se mete (px, 16 = 1 bloque), cuándo y con qué. Los agujeros cuentan como agujero desde que se rompe cada piso.
"""
import json
import math
import os
import sys

import numpy as np

import caida_libre_autor as AA
import caida_libre_guion as G

U = 16.0
CAJAS = {"right_leg": (-2, 2, -12, 0, -2, 2), "left_leg": (-2, 2, -12, 0, -2, 2), "body": (-4, 4, -12, 0, -2, 2),
         "head": (-4, 4, 0, 8, -4, 4), "right_arm": (-2, 2, -10, 2, -2, 2), "left_arm": (-2, 2, -10, 2, -2, 2)}
MU = {h: np.array([[x, y, z, 1] for x in np.linspace(a, b, 3) for y in np.linspace(c, d, 5) for z in np.linspace(e, f, 3)], float)
      for h, (a, b, c, d, e, f) in CAJAS.items()}
FH, BX, BZ, HX, HZ, PP = G.FH, G.BX, G.BZ, G.HX, G.HZ, G.PATCH / 2


def cajas(T):
    """[(nombre, min, max, desde, hasta)] en bloques; vale solo entre desde y hasta"""
    out = []

    def c(n, x0, x1, y0, y1, z0, z1, a=0, b=99):
        out.append((n, np.array([x0, y0, z0]) * U, np.array([x1, y1, z1]) * U, a, b))
    H = G.NF * FH
    c("pared oeste", -BX - .5, -BX + .17, 0, H, -BZ, BZ), c("pared este", BX - .17, BX + .5, 0, H, -BZ, BZ), c("pared sur", -BX, BX, 0, H, BZ - .17, BZ + .5)
    rot = {22: T["h1"], 21: T["b21"], 20: T["b20"], 19: T["h2"], 18: T["b18"], 17: T["b17"], 16: T["b16"]}
    rotb = {26: T["azotea"], 25: T["b25"], 24: T["b24"], 23: T["b23"]}
    for k in range(15, 27):
        y1 = k * FH + (.8 if k == 26 else 0)
        y0 = k * FH - .4
        cx, cz = (HX, HZ) if k <= 22 else G.HUECO_B
        t = rot.get(k, rotb.get(k, 99))
        c(f"losa {k} (entera)", cx - PP, cx + PP, y0, y1, cz - PP, cz + PP, 0, t - .02)
        c(f"losa {k}", -BX, cx - PP, y0, y1, -BZ, BZ), c(f"losa {k}", cx + PP, BX, y0, y1, -BZ, BZ)
        c(f"losa {k}", cx - PP, cx + PP, y0, y1, -BZ, cz - PP), c(f"losa {k}", cx - PP, cx + PP, y0, y1, cz + PP, BZ)
    for k in range(15, 23):
        y = k * FH
        c(f"antepecho {k}", -BX, BX, y, y + .9, -BZ - .17, -BZ + .17), c(f"dintel {k}", -BX, BX, y + FH - .5, y + FH, -BZ - .17, -BZ + .17)
        for b, bx in enumerate(G.BAYS):
            c(f"vidrio {k}", bx - 1.57, bx + 1.57, y + .9, y + FH - .5, -BZ - .03, -BZ + .03, 0, T["vidrio"] - .03 if k == 15 and b == G.THROW_BAY else 99)
            c(f"parteluz {k}", bx - G.BAY_W / 2 - .125, bx - G.BAY_W / 2 + .125, y + .9, y + FH - .5, -BZ - .2, -BZ + .2)
        for x, z in ((-7.4, -6.0), (-7.4, 4.2), (1.2, -6.0), (1.2, 4.2), (7.6, -6.0), (7.6, 4.2)):
            c(f"columna {k}", x - .35, x + .35, y, y + FH - .4, z - .35, z + .35)
        if k in (15, 18, 19, 21, 22):
            for x, z in ((4.5, 3.0), (7.0, 3.0), (4.5, -1.0), (7.0, -1.0), (-8.2, 2.4), (-8.2, -1.2), (-5.6, 5.4), (2.8, 6.2)):
                if not (k == 22 and (x, z) == (4.5, -1.0)):
                    c(f"escritorio {k}", x - .85, x + .85, y, y + 1.22, z - .42, z + .42)
    return out


def dentro_caja(P, lo, hi):
    return float(np.minimum(P - lo, hi - P).min(1).max())


def rangos(mal):
    r = []
    for t, v, q in sorted(mal, key=lambda x: (x[2], x[0])):
        if r and r[-1][3] == q and t - r[-1][1] < .1:
            r[-1][1], r[-1][2] = t, max(r[-1][2], v)
        else:
            r.append([t, t, v, q])
    return sorted(r)


def main():
    J, V, T = AA.construir()
    B = cajas(T)
    ts = np.arange(0, T["dur"], 1 / 48)
    mal = []
    cuerpos = []
    for t in ts:
        fila = {}
        for nm, P in (("Javi", J), ("Víctima", V)):
            esp, W = P.mundo(t)
            if esp != "set" or (nm == "Víctima" and T["vHide"] < t < T["back"]):
                continue
            Q = {h: MU[h] @ np.array(W[h])[:3].T for h in CAJAS}
            fila[nm] = (W, Q)
            todo = np.concatenate(list(Q.values()))
            a, b = todo.min(0), todo.max(0)
            for n, lo, hi, t0, t1 in B:
                if not t0 <= t <= t1 or (a > hi).any() or (b < lo).any():
                    continue
                for h in CAJAS:
                    d = dentro_caja(Q[h], lo, hi)
                    if d > 1.0:
                        mal.append((float(t), d, f"{nm} {h} en {n}"))
        cuerpos.append(fila)
    print("== contra el edificio (px)")
    for a, b, v, q in rangos(mal):
        print(f"  {a:5.2f}-{b:5.2f}  {v:4.1f}  {q}")
    if "piezas" not in sys.argv:
        return
    D = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "blender", "javi_caida_libre", "export", "caida_libre.json")))
    fps, mal = D["fps"], []
    pz = []
    for p in D["piezas"]:
        if p["n"].startswith("Vidrio"):
            continue
        v = np.array(p["v"]).reshape(-1, 3) * U
        pz.append((p, v))
    for t, fila in zip(ts, cuerpos):
        fi = t * fps
        for p, v in pz:
            if "k" in p:
                j = min(max(0, int(round(fi - p["s"]))), len(p["k"]) // 3 - 1)
                c, q = np.array(p["k"][j * 3:j * 3 + 3]), p["q"][j * 4:j * 4 + 4]
            else:
                c, q = np.array(p["p0"][:3]), p["p0"][3:]
            x, y, z, w = q
            R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                          [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
            P = v @ R.T + c * U
            for nm, (W, Q) in fila.items():
                todo = Q["body"]
                if np.abs(P.mean(0) - todo.mean(0)).max() > 45:
                    continue
                peor = 0
                for h, (x0, x1, y0, y1, z0, z1) in CAJAS.items():
                    M = np.array(W[h])
                    # muestras del pedazo (vértices, centro y mitades) adentro de la caja del cuerpo
                    S = np.concatenate([P, (P + P.mean(0)) / 2, P.mean(0)[None]])
                    q_ = (S - M[:3, 3]) @ M[:3, :3]
                    peor = max(peor, float(np.minimum.reduce([q_[:, 0] - x0, x1 - q_[:, 0], q_[:, 1] - y0, y1 - q_[:, 1], q_[:, 2] - z0, z1 - q_[:, 2]]).max()))
                    # y muestras del cuerpo adentro del pedazo (convexo): con las normales de sus caras
                if peor > .8:
                    mal.append((float(t), peor, f"{nm} con {p['n'].rsplit('_', 1)[0]}"))
    print("== contra los escombros (px)")
    for a, b, v, q in rangos(mal):
        print(f"  {a:5.2f}-{b:5.2f}  {v:4.1f}  {q}")


if __name__ == "__main__":
    main()
