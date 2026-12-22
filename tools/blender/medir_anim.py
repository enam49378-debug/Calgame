"""
Mide la calidad de la animación de Caída Libre (sin Blender): python tools/blender/medir_anim.py [--todo]
  - pies: cuánto patina el pie apoyado (u por cuadro)
  - tirones: cuadros donde un hueso cambia de velocidad de golpe fuera de un golpe marcado
  - choque: cuánto se mete un cuerpo dentro del otro (px)
  - quieto: ratos en los que un personaje no mueve nada (se ve muerto)
"""
import math
import sys

import caida_libre_anim as A
import caida_libre_autor as AA
import cine_comun as C

U = 16.0
J, V, T = AA.construir()
N = int(round(T["dur"] * 24))
ts = [i / 24 for i in range(N + 1)]
FR = {"j": [J.mundo(t) for t in ts], "v": [V.mundo(t) for t in ts]}
GOLPES = [T[k] for k in ("lanza", "aterriza22", "agarre", "gira")] + [x[0] for x in T["impactos"]] + [T[k] for k in ("h1", "h2", "h3", "h4", "b21", "b20", "b18", "b17", "b16", "l19", "l15", "cutIn", "back")]


def mv(M, v):
    return tuple(M[i][0] * v[0] + M[i][1] * v[1] + M[i][2] * v[2] + M[i][3] for i in range(3))


def cerca(t, d=.1):
    return any(abs(t - g) < d for g in GOLPES)


def rangos(xs, junta=.13):
    out = []
    for t, v in xs:
        if out and t - out[-1][1] <= junta:
            out[-1][1] = t
            out[-1][2] = max(out[-1][2], v)
        else:
            out.append([t, t, v])
    return out


def pies():
    print("== pies que patinan (u/s con el pie en el piso)")
    for n, act in (("j", J), ("v", V)):
        mal = []
        for i in range(1, N + 1):
            t = ts[i]
            if not any(a <= t <= b and m == "pies" for a, b, m in act.suelo) or FR[n][i][0] != FR[n][i - 1][0]:
                continue
            vel = []
            for leg in ("right_leg", "left_leg"):
                p, q = mv(FR[n][i - 1][1][leg], (0, -12, 0)), mv(FR[n][i][1][leg], (0, -12, 0))
                vel.append((min(p[1], q[1]), math.dist((p[0], p[2]), (q[0], q[2])) / U * 24))
            piso = act.piso_real(t) if hasattr(act, "piso_real") else min(v[0] for v in vel)
            ap = [v[1] for v in vel if v[0] < piso + .8]      # si los dos están en el aire (zancada, salto) no patina
            if ap and min(ap) > .8:
                mal.append((t, min(ap)))
        for a, b, v in rangos(mal):
            print(f"  {n} {a:5.2f}-{b:5.2f}  {v:4.1f}")


def tirones():
    print("== tirones (grados/cuadro² fuera de golpes)")
    for n in ("j", "v"):
        for h in ("low_body", "head", "right_arm", "left_arm", "right_leg", "left_leg"):
            mal = []
            dirs = []
            for esp, W in FR[n]:
                M = W[h]
                dirs.append((M[0][1], M[1][1], M[2][1]))
            for i in range(2, N + 1):
                a = [2 * dirs[i - 1][k] - dirs[i - 2][k] - dirs[i][k] for k in range(3)]
                g = math.degrees(math.sqrt(sum(x * x for x in a)))
                if g > 38 and not cerca(ts[i]):
                    mal.append((ts[i], g))
            for a, b, v in rangos(mal):
                print(f"  {n} {h:10s} {a:5.2f}-{b:5.2f}  {v:4.0f}")


def dentro(M, caja, p):
    I = C.inv_rigid(M)
    q = mv(I, p)
    x0, x1, y0, y1, z0, z1 = caja
    return min(q[0] - x0, x1 - q[0], q[1] - y0, y1 - q[1], q[2] - z0, z1 - q[2])


def choque():
    print("== un cuerpo metido en el otro (px)")
    mal = []
    for i in range(N + 1):
        (ej, Wj), (ev, Wv) = FR["j"][i], FR["v"][i]
        if ej != ev or T["pv"] < ts[i] < T["back"] + .1:
            continue
        peor, quien = 0, ""
        for X, Y, tag in ((Wj, Wv, "j>v"), (Wv, Wj, "v>j")):
            for h, (x0, x1, y0, y1, z0, z1) in AA.CAJAS.items():
                for fx in (.15, .5, .85):
                    for fy in (.05, .35, .65, .95):
                        for fz in (.15, .5, .85):
                            p = mv(X[h], (x0 + (x1 - x0) * fx, y0 + (y1 - y0) * fy, z0 + (z1 - z0) * fz))
                            for h2 in ("body", "head"):
                                d = dentro(Y[h2], AA.CAJAS[h2], p)
                                if d > peor:
                                    peor, quien = d, f"{tag} {h}>{h2}"
        if peor > .7:
            mal.append((ts[i], peor, quien))
    r = []
    for t, v, q in mal:
        if r and t - r[-1][1] < .13 and r[-1][3] == q:
            r[-1][1], r[-1][2] = t, max(r[-1][2], v)
        else:
            r.append([t, t, v, q])
    for a, b, v, q in r:
        print(f"  {a:5.2f}-{b:5.2f}  {v:3.1f}  {q}")


def quieto():
    print("== quietos (nada se mueve)")
    for n in ("j", "v"):
        mal = []
        for i in range(1, N + 1):
            m = 0
            for h in ("head", "right_arm", "left_arm", "body"):
                p, q = mv(FR[n][i - 1][1][h], (0, -8, 0)), mv(FR[n][i][1][h], (0, -8, 0))
                m = max(m, math.dist(p, q))
            if m < .05:
                mal.append((ts[i], 1))
        for a, b, _ in rangos(mal, .06):
            if b - a > .25:
                print(f"  {n} {a:5.2f}-{b:5.2f}  ({b - a:.1f}s)")


if __name__ == "__main__":
    pies(); tirones(); choque(); quieto()
