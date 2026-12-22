"""Biblioteca de movimientos BBS -> Blender.

Pasa películas hechas a mano en el mod BBS (las del usuario: intro de Chara, agarre de Sekza, cinemática de Rocket, entradas de Javi...)
a poses del esqueleto de Blender, para usarlas como BASE de las cinemáticas que se arman en Blender (tools/blender_cine.py).

Camino: película .dat -> tools/bbs_a_clip.py (las mismas reglas que BBS, `avance --sin-suelo`: el recorrido del cuerpo queda dentro)
-> canales del juego (60 fps) -> matrices de cada hueso (cinemática directa del modelo del juego) -> valores del esqueleto BBS (cine_comun).
Todos los actores de una película comparten el mismo origen (en BBS están parados en el mismo punto y se mueven con `transform`),
así que la distancia entre atacante y víctima se conserva.

Uso:  python tools/blender/bbs_biblioteca.py [nombre ...]      (sin nombres: toda la lista MOVS)
Salida: blender/bbs_biblioteca/<nombre>.json = {"fuente", "fps": 24, "largo", "actores": [{"replay", "poses": [[t, pose], ...]}]}
"""
import json, math, os, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import cine_comun as C

RAIZ = os.path.abspath(os.path.join(HERE, "..", ".."))
FILMS = os.environ.get("BBS_FILMS", r"F:/Modrinth app/profiles/bbs cml 3.0/saves/Calfigts/bbs/films")
SALIDA = os.path.join(RAIZ, "blender", "bbs_biblioteca")

# nombre -> (película relativa a FILMS, réplicas). Son las animaciones hechas a mano en BBS.
MOVS = {
    "chara_intro":       ("CalFight/Rocket/Ulti/Animacionserversalida.dat", [0]),
    "rocket_entrada":    ("CalFight/Rocket/Ulti/Animacionserverentrada.dat", [0]),
    "rocket_cinematica": ("CalFight/Rocket/Ulti/cinematica_ulti.2026_12_17_20_17_07.2026_12_17_20_53_46.2026_12_17_21_49_35.dat", [0, 1]),
    "sekza_agarre1":     ("Habilidades/Ulti/Sekza/3/Agarrarecena1.dat", [0, 1]),
    "sekza_agarre2":     ("Habilidades/Ulti/Sekza/3/Agarrarecena2_coreografia.dat", [0, 1]),
    "sekza_sin_agarre":  ("Habilidades/Ulti/Sekza/3/Sinagarrar.dat", [0, 1]),
    "gato_punal":        ("CalFight/Gato/Habilidades/Puñal en la Espalda/h3_punal.dat", [0, 1]),
    "javi_entrada":      ("Animaciondeentrada/Javi/1.dat", [0]),
    "javi_ulti":         ("Animicionesdeulti/Javi/1.dat", [0]),
    "aura":              ("CalFight/Emotes/Aura.dat", [0]),
    # movimientos generales de Javi (reacción, esquive, caídas)
    "javi_golpeado":     ("CalFight/Javi/General/golpeado_frente.dat", [0]),
    "javi_golpeado_b":   ("CalFight/Javi/General/golpeado_b.dat", [0]),
    "javi_esquive_der":  ("CalFight/Javi/General/esquive_der.dat", [0]),
    "javi_esquive_izq":  ("CalFight/Javi/General/esquive_izq.dat", [0]),
    "javi_aterrizaje":   ("CalFight/Javi/General/aterrizaje_duro.dat", [0]),
    "javi_caida":        ("CalFight/Javi/General/caida.dat", [0]),
    "javi_salto":        ("CalFight/Javi/General/salto.dat", [0]),
    "javi_levantarse":   ("CalFight/Javi/General/levantarse.dat", [0]),
    "javi_en_el_piso":   ("CalFight/Javi/General/en_el_piso.dat", [0]),
    "javi_mareado":      ("CalFight/Javi/General/mareado.dat", [0]),
    "javi_idle_combate": ("CalFight/Javi/General/idle_combate.dat", [0]),
    "javi_caminar":      ("CalFight/Javi/General/caminar.dat", [0]),
    "javi_picado":       ("CalFight/Javi/Habilidades/Picado del Dragón/habilidad_4_picado_del_dragón.dat", [0]),
    "randi_combo1":      ("CalFight/Randi/Ataques basicos/combo_1.dat", [0]),
    "randi_combo2":      ("CalFight/Randi/Ataques basicos/combo_2.dat", [0]),
    "randi_combo4":      ("CalFight/Randi/Ataques basicos/combo_4.dat", [0]),
}

DEF = {"alz": 0.06, "arz": -0.06}


def T(x, y, z):
    return [[1, 0, 0, x], [0, 1, 0, y], [0, 0, 1, z], [0, 0, 0, 1]]


def rxyz(a, b, c):
    """three.js Euler 'XYZ' (radianes): Rx·Ry·Rz"""
    return C.mmul(C.rx(a), C.mmul(C.ry(b), C.rz(c)))


def fk_juego(v):
    """canales de un clip del juego -> matrices mundo (px) del esqueleto BBS (inversa de compile_clip / eval_frame_continuous)"""
    g = lambda k: v.get(k, DEF.get(k, 0.0))
    R3 = lambda p: rxyz(g(p + "x"), g(p + "y"), g(p + "z"))
    M_in = C.mmul(T(g("bx"), 16 + g("by"), g("bz")), rxyz(g("ix"), g("iy"), g("iz")))
    M_t = C.mmul(M_in, C.mmul(T(g("tpx"), g("tpy") - 4, g("tpz")), rxyz(g("tx"), g("ty"), g("tz"))))
    W = {"anchor": M_in, "low_anchor": C.mmul(M_in, T(0, -16, 0)), "low_body": M_t, "body": C.mmul(M_t, T(0, 12, 0))}
    W["head"] = C.mmul(M_t, C.mmul(T(g("hpx"), g("hpy") + 12, g("hpz")), R3("h")))
    W["right_arm"] = C.mmul(M_t, C.mmul(T(g("arpx") - 6, g("arpy") + 10, g("arpz")), R3("ar")))
    W["left_arm"] = C.mmul(M_t, C.mmul(T(g("alpx") + 6, g("alpy") + 10, g("alpz")), R3("al")))
    W["right_arm_item"] = C.mmul(W["right_arm"], C.mmul(T(0, -10, 0), rxyz(g("sx"), g("sy"), g("sz"))))
    W["right_leg"] = C.mmul(M_in, C.mmul(T(g("lrpx") - 2, g("lrpy") - 4, g("lrpz")), R3("lr")))
    W["left_leg"] = C.mmul(M_in, C.mmul(T(g("llpx") + 2, g("llpy") - 4, g("llpz")), R3("ll")))
    return W


def muestra(clip, t):
    """canales del clip en el tiempo t (lineal entre muestras de 60 fps)"""
    S, ch = clip["samples"], clip["channels"]
    lo, hi = 0, len(S) - 1
    if t <= S[0][0]:
        return dict(zip(ch, S[0][1:]))
    if t >= S[-1][0]:
        return dict(zip(ch, S[-1][1:]))
    while hi - lo > 1:
        m = (lo + hi) // 2
        if S[m][0] <= t:
            lo = m
        else:
            hi = m
    a, b = S[lo], S[hi]
    u = (t - a[0]) / max(1e-9, b[0] - a[0])
    return {c: a[i + 1] + (b[i + 1] - a[i + 1]) * u for i, c in enumerate(ch)}


def convertir(nombre):
    rel, reps = MOVS[nombre]
    src = os.path.join(FILMS, rel)
    actores, largo = [], 0.0
    for r in reps:
        tmp = os.path.join(tempfile.gettempdir(), f"bbsbib_{nombre}_{r}.json")
        res = subprocess.run([sys.executable, os.path.join(RAIZ, "tools", "bbs_a_clip.py"), src, tmp, "once", f"replay={r}", "avance", "--sin-suelo"],
                             capture_output=True, text=True, encoding="utf-8", errors="replace")
        if res.returncode != 0 or not os.path.exists(tmp):
            raise SystemExit(f"{nombre} réplica {r}: bbs_a_clip falló\n{res.stdout[-800:]}\n{res.stderr[-800:]}")
        clip = json.load(open(tmp, encoding="utf-8"))
        L = clip["length"]
        largo = max(largo, L)
        prev, poses = {}, []
        for t in C.frame_times(L, C.FPS):
            pose = C.pose_from_world(fk_juego(muestra(clip, t)), prev)
            poses.append([round(t, 5), {b: {"rot": [round(x, 3) for x in v["rot"]], "pos": [round(x, 3) for x in v["pos"]]} for b, v in pose.items()}])
        actores.append({"replay": r, "largo": L, "poses": poses})
        os.remove(tmp)
    os.makedirs(SALIDA, exist_ok=True)
    out = os.path.join(SALIDA, nombre + ".json")
    json.dump({"fuente": rel, "fps": C.FPS, "largo": largo, "actores": actores}, open(out, "w", encoding="utf-8"), separators=(",", ":"))
    print(f"{nombre:18s} {largo:5.2f}s  {len(actores)} actor(es) -> {os.path.relpath(out, RAIZ)}")


if __name__ == "__main__":
    for n in (sys.argv[1:] or list(MOVS)):
        convertir(n)
