# -*- coding: utf-8 -*-
"""
Caída Libre (despierto 3 de Javicubito): la cinemática del rascacielos, animada en Blockbench.

Usa el motor de tools/autor_javi_ulti_anime.py (P, Timeline, spline "sp", LAG, suelo, choques de brazos, lanza)
y escribe las dos animaciones en  blockbench/Javicubito/Javicubito_Edificio_Editar.bbmodel  (para verlas y retocarlas
en Blockbench). Con --y-importar las compila a personajes/javi/Skills/Animation/Caída Libre/ y regenera el juego.

  cine_edificio      (15.6 s) Javi: agarra del cuello -> portal -> la levanta sobre su cabeza -> la estrella contra el piso
                               -> mira por el agujero -> salta y la pisa (atraviesan 4 pisos) -> aterrizaje de superhéroe
                               -> la hace girar y la tira por la ventana -> camina hasta la ventana y mira abajo, serio
                               -> se da vuelta y entra al portal -> sale en el mapa en guardia.
  cine_vic_edificio  (15.6 s) Víctima: colgando y pataleando -> de espaldas atravesando pisos -> aplastada por el pisotón
                               -> girada como un martillo -> cae dando vueltas en cámara lenta -> la espalda rota sobre el auto.

Los tiempos coinciden con personajes/javi/Skills/Animation/Caída Libre/javiEdificio.coreografia.js (BEATS, T_IN, T_BACK).
Convención interna (docs/ANIMACION_ANIME.md §3.1): rot X + = torso adelante / brazo o pierna atrás; −90 = brazo al frente; −180 = arriba.

Uso:
  python tools/autor_javi_edificio.py --render hoja.png   (solo hoja de cuadros)
  python tools/autor_javi_edificio.py --y-importar        (escribe el .bbmodel y lo lleva al juego)
"""
import json
import math
import subprocess
import sys
import time
import uuid
from pathlib import Path

TOOLS = Path(__file__).resolve().parent
sys.path.insert(0, str(TOOLS))
import autor_javi_ulti_anime as A
from autor_javi_ulti_anime import P, Timeline, bake, shake, add, LEGS

REPO = TOOLS.parent
TEMPLATE = REPO / "blockbench" / "Javicubito" / "Javicubito_Ulti_Editar.bbmodel"
OUT = REPO / "blockbench" / "Javicubito" / "Javicubito_Edificio_Editar.bbmodel"
DST = REPO / "personajes" / "javi" / "Skills" / "Animation" / "Caída Libre"

L = 15.6
BEATS = [2.33, 4.45, 6.65, 9.35]   # golpes (la secuencia de botones del código cae aquí)
HZ_CLIP = 60                        # muestras por segundo en el juego (los clips largos a 120 pesan el doble)


# ----------------------------------------------------------------------------- caminar
def walk(t0, n, ds, first="left", lb=8, hd=10, lift=2.4):
    """n pasos de ds s desde t0. Devuelve (keys, intervalos [(t0,t1,pierna_apoyada)])."""
    keys, plant = [], []
    lead = first
    for i in range(n):
        a = t0 + i * ds
        back = "right" if lead == "left" else "left"
        # contacto: pierna 'lead' delante (rot X −), la otra atrás
        lk = {"rl": (22, 0, 4), "ll": (-24, 0, -4)} if lead == "left" else {"rl": (-24, 0, 4), "ll": (22, 0, -4)}
        keys.append((a, "sp", P(lb=(lb, 0, 0), hd=(hd, 0, 0), rlp=(0, 0, 0), llp=(0, 0, 0), **lk)))
        # media zancada: la de atrás pasa por abajo de la cadera, recogida (rodilla)
        mid = a + ds * 0.5
        sw = {"rl": (-6, 0, 4), "rlp": (0, lift, 0), "ll": (6, 0, -4), "llp": (0, 0, 0)} if back == "right" else \
             {"ll": (-6, 0, -4), "llp": (0, lift, 0), "rl": (6, 0, 4), "rlp": (0, 0, 0)}
        keys.append((mid, "sp", P(lb=(lb + 2, 0, 0), **sw)))
        plant.append((a + 0.04, a + ds - 0.04, lead))
        lead = back
    return keys, plant


# ----------------------------------------------------------------------------- JAVI
def bake_javi():
    keys = [
        # --- en el mapa: agarra del cuello, la levanta y la empuja al portal
        (0.00, "sp", P(la=(0, 0, 0), lap=(0, 0, 0), lb=(8, 10, 0), lbp=(0, 0, 0), bd=(0, 4, 0), hd=(-6, -6, 0),
                       al=(-70, -6, -6), alp=(0, 0, 0), ra=(-8, 4, 14), rap=(0, 0, 0), it=(0, 0, 0), it_sp=(60, 0, 0),
                       rl=(14, 0, 4), rlp=(0, 0, 0), ll=(-18, 0, -3), llp=(0, 0, 0))),
        (0.14, "out", P(lb=(16, -6, 0), al=(-104, 4, -4), hd=(2, 4, 0))),
        (0.46, "sp", P(lb=(-6, -4, 0), bd=(-4, -6, 0), al=(-158, 6, -6), hd=(-18, 4, 0))),
    ]
    k, p1 = walk(0.50, 2, 0.225, "left", lb=-4, hd=-16)
    keys += k
    # --- sale del portal en la oficina (piso 22) con ella en alto
    k, p2 = walk(0.97, 2, 0.39, "right", lb=-4, hd=-16, lift=2.0)
    keys += k
    keys += [
        (1.76, "sp", P(lb=(-4, 0, 0), rl=(10, 0, 4), ll=(-12, 0, -4), rlp=(0, 0, 0), llp=(0, 0, 0))),
        # anticipación: la sube por encima de la cabeza, se arquea hacia atrás, lanza atrás para equilibrar
        (2.05, "in", P(la=(-4, 0, 0), lb=(-20, 18, 0), bd=(-8, 14, 0), hd=(-24, 10, 0), al=(-196, 10, -14),
                       ra=(34, -6, 38), it_sp=(150, 0, 0), rl=(-14, 0, 8), ll=(22, 0, -8))),
        (2.20, "sp", P(la=(-6, 0, 0), lb=(-26, 22, 0), al=(-204, 10, -16))),
        # GOLPE 1: la estrella contra el piso
        (2.33, "out", P(la=(10, 0, 0), lb=(46, -14, 0), bd=(12, -12, 0), hd=(22, -6, 0), al=(-38, -8, -8),
                        ra=(58, 10, 34), it_sp=(160, 0, 0), rl=(-38, 0, 6), ll=(34, 0, -6))),
        (2.48, "sp", P(la=(13, 0, 0), lb=(52, -16, 0), al=(-24, -8, -10))),
        # se asoma al agujero
        (2.85, "io", P(la=(6, 0, 0), lb=(38, -8, 0), bd=(6, -6, 0), hd=(34, 0, 0), al=(-30, 0, -14), ra=(20, 6, 24),
                       it_sp=(120, 0, 0), rl=(-30, 0, 6), ll=(26, 0, -6))),
        (3.45, "sp", P(hd=(44, 4, 4), lb=(40, -6, 0))),
        # carga y salta al agujero
        (3.62, "in", P(la=(4, 0, 0), lb=(34, 0, 0), hd=(30, 0, 0), al=(40, -6, -16), ra=(44, 6, 20),
                       rlp=(0, 3.2, 0), llp=(0, 3.2, 0), rl=(-28, 0, 4), ll=(-24, 0, -4))),
        (3.80, "out", P(la=(-6, 0, 0), lb=(-8, 0, 0), hd=(-6, 0, 0), al=(-150, 0, -24), ra=(-150, 0, 24), it_sp=(-80, 0, 0),
                        rlp=(0, 0, 0), llp=(0, 0, 0), rl=(14, 0, 0), ll=(10, 0, 0))),
        (3.96, "sp", P(la=(16, 0, 0), lb=(20, 0, 0), hd=(40, 0, 0), al=(-60, 0, -50), ra=(-40, 0, 20), it_sp=(90, 0, 0))),
        (4.30, "sp", P(la=(4, 0, 0), lb=(14, 0, 0), hd=(46, 0, 0), al=(-110, 0, -40), ra=(-30, 0, 14), it_sp=(92, 0, 0),
                       rlp=(0, 3.5, 0), llp=(0, 3.5, 0), rl=(-50, 0, 4), ll=(-46, 0, -4))),
        # GOLPE 2: pisotón
        (4.45, "out", P(la=(8, 0, 0), lb=(30, 0, 0), hd=(30, 0, 0), al=(-20, 0, -80), ra=(-60, 0, 40), it_sp=(95, 0, 0),
                        rlp=(0, 0, 0), llp=(0, 0, 0), rl=(-6, 0, 6), ll=(4, 0, -6))),
        (4.70, "sp", P(lb=(34, 4, 0), al=(-30, 0, -86), ra=(-50, 0, 60), rlp=(0, 2, 0), llp=(0, 2, 0), rl=(-20, 0, 8), ll=(-14, 0, -8))),
        # aterrizaje de superhéroe en el piso 15
        (5.00, "out", P(la=(10, 0, 0), lb=(52, 6, 0), bd=(8, 0, 0), hd=(16, 0, 0), al=(-58, 0, -12), ra=(44, 8, 34),
                        it_sp=(150, 0, 0), rlp=(0, 4.5, 0), llp=(0, 1.5, 0), rl=(-46, 0, 6), ll=(30, 0, -4))),
        (5.35, "io", P(la=(9, 0, 0), lb=(50, 6, 0))),
        # se levanta despacio entre el polvo
        (5.85, "sp", P(la=(0, 0, 0), lb=(10, 0, 0), bd=(0, 0, 0), hd=(24, 0, 0), al=(-10, 0, -8), ra=(-6, 4, 12), it_sp=(100, 0, 0),
                       rlp=(0, 0, 0), llp=(0, 0, 0), rl=(12, 0, 4), ll=(-14, 0, -4))),
        (6.00, "out", P(lb=(32, -6, 0), hd=(30, 0, 0), al=(-80, 0, -8))),
        # la hace girar (contrapeso hacia atrás)
        (6.15, "sp", P(la=(-6, 0, 0), lb=(-14, -10, 0), bd=(-6, -10, 0), hd=(6, -20, 0), al=(-92, -10, -12), ra=(-24, 0, 58),
                       it_sp=(30, 0, 0), rl=(8, 0, 10), ll=(-12, 0, -10))),
        (6.50, "sp", P(la=(-8, 0, 0), lb=(-18, -16, 0), bd=(-8, -14, 0), hd=(4, -26, 0), al=(-96, -14, -14))),
        # GOLPE 3: la suelta hacia la ventana
        (6.65, "out", P(la=(8, 0, 0), lb=(30, 24, 0), bd=(14, 20, 0), hd=(10, 14, 0), al=(-120, 18, -20), ra=(40, 0, 40),
                        it_sp=(150, 0, 0), rl=(30, 0, 6), ll=(-36, 0, -6))),
        (6.95, "sp", P(la=(4, 0, 0), lb=(22, 14, 0), al=(-70, 8, -14))),
        (7.15, "io", P(la=(0, 0, 0), lb=(6, 0, 0), bd=(0, 0, 0), hd=(18, 0, 0), al=(4, 0, -8), ra=(-4, 2, 12), it_sp=(112, 0, 0),
                       rl=(8, 0, 3), ll=(-8, 0, -3))),
    ]
    k, p3 = walk(7.20, 4, 0.35, "left", lb=8, hd=16)
    keys += k
    keys += [
        # en la ventana: mira abajo, serio (la lanza clavada apuntando al piso)
        (8.62, "io", P(la=(0, 0, 0), lb=(6, 0, 0), bd=(2, 0, 0), hd=(40, 2, 0), al=(6, 0, -10), ra=(-12, 2, 14), it_sp=(88, 0, 0),
                       rl=(6, 0, 4), ll=(-6, 0, -4), rlp=(0, 0, 0), llp=(0, 0, 0))),
        (10.8, "sp", P(hd=(44, -4, 2))),
        (12.0, "sp", P(hd=(46, -6, 6), lb=(8, 0, 0))),
        (13.4, "io", P(hd=(46, -6, 6))),
        (13.75, "sp", P(hd=(8, 0, 0), lb=(4, 0, 0))),
    ]
    k, p4 = walk(13.95, 2, 0.22, "left", lb=6, hd=6)
    keys += k
    # en el mapa: sale del portal, dos pasos y guardia
    k, p5 = walk(14.62, 2, 0.24, "right", lb=6, hd=0)
    keys += k
    keys += [
        (15.18, "out", P(la=(6, 0, 0), lb=(24, 18, 0), bd=(6, 8, 0), hd=(-6, -18, 0), ra=(-30, 4, 20), it_sp=(10, 0, 0),
                         al=(-48, -10, 4), rl=(20, 8, 5), ll=(-26, 12, -3), rlp=(0, 1.5, 0), llp=(0, 0, 0))),
        (L, "io", A.GUARD),
    ]
    steps = p1 + p2 + p3 + p4 + p5

    def planted(t):
        if 3.78 <= t <= 4.45:
            return []
        for a, b, leg in steps:
            if a <= t <= b:
                return [leg + "_leg"]
        return list(LEGS)

    def extra(t, p):
        # respiración pesada y viento en la ventana; vibración al sostenerla en alto
        if 1.6 <= t <= 2.3:
            add(p, "left_arm", "rot", (shake(t, 2.2), 0, shake(t, 1.4, 2)))
        if 8.6 <= t <= 13.5:
            b = math.sin(2 * math.pi * t / 2.6)
            add(p, "low_body", "rot", (0.8 * b, 0, 0))
            add(p, "head", "rot", (shake(t * .35, 1.2, 3), shake(t * .3, 1.6, 4), 0))
        if 12.0 <= t <= 12.6:
            add(p, "body", "rot", (shake(t, 0.8, 5), 0, 0))

    return bake(Timeline(keys), L, False, planted, extra, free_air=True)


# ----------------------------------------------------------------------------- VÍCTIMA
def bake_free(tl, length, extra_fn=None):
    """Sin solver de suelo: el pivote (los pies) lo pone el código en el mundo. Acostada de espaldas (la X = −90) el cuerpo
    queda a la altura del pivote, así el código sabe exactamente dónde apoyarla (piso, techo del auto)."""
    n = int(math.floor(length * A.FPS + 1e-6))
    times = [i / A.FPS for i in range(n + 1)]
    if abs(times[-1] - length) > 1e-6:
        times.append(length)
    frames = []
    for t in times:
        p = tl.pose(t)
        if extra_fn:
            extra_fn(t, p)
        frames.append([t, p])
    A.resolve_arm_collisions(frames, False)
    return frames


def bake_vic():
    keys = [
        (0.00, "sp", P(la=(0, 0, 0), lap=(0, 0, 0), lb=(0, 0, 0), lbp=(0, 0, 0), bd=(0, 0, 0), hd=(0, 0, 0),
                       ra=(-10, 0, 8), rap=(0, 0, 0), al=(-10, 0, -8), alp=(0, 0, 0), it=(0, 0, 0),
                       rl=(0, 0, 3), rlp=(0, 0, 0), ll=(0, 0, -3), llp=(0, 0, 0))),
        # la agarran del cuello: manos a la muñeca de Javi, cabeza atrás, pies colgando
        (0.14, "out", P(lb=(-10, 0, 0), hd=(-30, 0, 0), ra=(-140, -10, -8), al=(-140, 10, 8))),
        (0.50, "sp", P(lb=(-6, 0, 0), hd=(-36, 6, 0), rl=(-14, 0, 4), ll=(10, 0, -4))),
        (1.90, "sp", P(lb=(-8, 0, 0), hd=(-38, -6, 0))),
        # en alto, sobre la cabeza de Javi: se arquea y manotea
        (2.20, "sp", P(lb=(-30, 0, 0), hd=(-40, 0, 0), ra=(-60, 0, 70), al=(-60, 0, -70), rl=(-30, 0, 20), ll=(20, 0, -20))),
        # GOLPE 1: de espaldas contra el piso, los brazos y piernas latigan
        (2.33, "out", P(la=(-90, 0, 0), lb=(-6, 0, 0), hd=(-10, 0, 0), ra=(-120, 0, 30), al=(-120, 0, -30), rl=(-40, 0, 10), ll=(-30, 0, -10))),
        (2.60, "sp", P(la=(-96, 0, 0), ra=(-150, 0, 40), al=(-150, 0, -40), rl=(-70, 0, 12), ll=(-60, 0, -12), hd=(14, 0, 0))),
        # cae en el piso 19
        (2.85, "out", P(la=(-90, 0, 0), lb=(10, 0, 0), hd=(26, 0, 0), ra=(-30, 0, 70), al=(-30, 0, -70), rl=(-10, 0, 8), ll=(-6, 0, -8))),
        (2.98, "sp", P(lb=(-12, 0, 0), hd=(-22, 8, 0), ra=(-60, 0, 84), al=(-70, 0, -80))),
        (3.20, "io", P(lb=(0, 0, 0), hd=(-8, 14, 0), ra=(-14, 0, 62), al=(-20, 0, -58), rl=(0, 0, 10), ll=(4, 0, -8))),
        (3.95, "sp", P(hd=(22, 0, 0))),
        # ve a Javi cayendo: se cubre
        (4.30, "io", P(ra=(-130, 0, 10), al=(-110, 0, -10), hd=(26, 0, 0), rlp=(0, 2, 0), rl=(-30, 0, 8))),
        # GOLPE 2: el pisotón la dobla
        (4.45, "out", P(lb=(42, 0, 0), hd=(44, 0, 0), ra=(-120, 0, 50), al=(-120, 0, -50), rl=(-80, 0, 10), ll=(-76, 0, -10), rlp=(0, 0, 0))),
        (4.70, "sp", P(lb=(30, 0, 0), hd=(30, 0, 0), ra=(-150, 0, 60), al=(-150, 0, -60), rl=(-70, 0, 14), ll=(-64, 0, -14))),
        (5.00, "out", P(lb=(18, 0, 0), hd=(20, 0, 0), ra=(-20, 0, 80), al=(-20, 0, -80), rl=(-14, 0, 10), ll=(-10, 0, -10))),
        (5.15, "sp", P(lb=(-8, 0, 0), hd=(-16, 0, 0))),
        (5.50, "io", P(lb=(4, 0, 0), hd=(10, -10, 0), ra=(-30, 0, 40), al=(-10, 0, -60), rlp=(0, 3, 0), rl=(-40, 0, 6))),
        (5.90, "sp", P(hd=(18, 10, 0), al=(-40, 0, -40))),
        # la agarra del cuello otra vez y la hace girar
        (6.02, "out", P(la=(-84, 0, 0), lb=(-10, 0, 0), hd=(-34, 0, 0), ra=(-150, 0, 0), al=(-150, 0, 0), rlp=(0, 0, 0),
                        rl=(-20, 0, 10), ll=(-10, 0, -10))),
        (6.40, "sp", P(la=(-82, 0, 0), lb=(-6, 0, 0), ra=(-160, 0, -10), al=(-160, 0, 10), rl=(8, 0, 18), ll=(4, 0, -18), hd=(-40, 0, 0))),
        # GOLPE 3: sale volando por la ventana
        (6.65, "out", P(la=(-80, 0, 0), ra=(-120, 0, 60), al=(-120, 0, -60), hd=(-20, 0, 0))),
        # caída en cámara lenta: da una vuelta y media hacia atrás, brazos y piernas abiertos
        (7.20, "sp", P(la=(-160, 0, 0), lb=(-14, 0, 0), ra=(-90, 0, 80), al=(-90, 0, -80), rl=(-20, 0, 22), ll=(16, 0, -22), hd=(-30, 0, 0))),
        (8.00, "sp", P(la=(-260, 0, 0), lb=(-20, 0, 0), ra=(-70, 0, 90), al=(-100, 0, -86), rl=(-34, 0, 18), ll=(24, 0, -26))),
        (8.80, "sp", P(la=(-360, 0, 0), lb=(-10, 0, 0), ra=(-110, 0, 70), al=(-80, 0, -90), rl=(-10, 0, 26), ll=(20, 0, -18))),
        (9.25, "sp", P(la=(-438, 0, 0), lb=(-6, 0, 0), ra=(-140, 0, 50), al=(-140, 0, -50), rl=(-40, 0, 14), ll=(-30, 0, -14), hd=(10, 0, 0))),
        # GOLPE 4: el auto. La espalda se dobla hacia atrás sobre el techo
        (9.35, "out", P(la=(-450, 0, 0), lb=(-40, 0, 0), hd=(-50, 0, 0), ra=(50, 0, 60), al=(50, 0, -60), rl=(40, 0, 10), ll=(46, 0, -10))),
        (9.47, "sp", P(lb=(-20, 0, 0), hd=(-30, 0, 0), ra=(20, 0, 70), al=(24, 0, -70), rl=(20, 0, 10), ll=(24, 0, -10))),
        (9.70, "io", P(lb=(-38, 0, 0), hd=(-48, 10, 0), ra=(46, 0, 62), al=(50, 0, -64), rl=(38, 0, 10), ll=(44, 0, -12))),
        (L, "io", P(lb=(-38, 0, 0), hd=(-48, 10, 0))),
    ]

    def extra(t, p):
        if 0.25 <= t <= 2.25:   # patalea colgando del cuello
            add(p, "right_leg", "rot", (shake(t * 1.3, 18, 1), 0, 0))
            add(p, "left_leg", "rot", (shake(t * 1.3, 18, 7), 0, 0))
            add(p, "right_arm", "rot", (shake(t, 6, 2), 0, shake(t, 4, 3)))
            add(p, "left_arm", "rot", (shake(t, 6, 4), 0, shake(t, 4, 5)))
        if 6.7 <= t <= 9.2:     # manotea en el aire
            add(p, "right_arm", "rot", (shake(t * .6, 14, 6), 0, shake(t * .5, 8, 1)))
            add(p, "left_arm", "rot", (shake(t * .6, 14, 9), 0, shake(t * .5, 8, 2)))
            add(p, "right_leg", "rot", (shake(t * .5, 12, 3), 0, 0))
            add(p, "left_leg", "rot", (shake(t * .5, 12, 8), 0, 0))
        if 10.35 <= t <= 10.75:  # espasmo
            add(p, "right_arm", "rot", (shake(t * 2, 6, 2), 0, 0))
            add(p, "head", "rot", (shake(t * 2, 3, 1), 0, 0))

    return bake_free(Timeline(keys), L, extra)


# ----------------------------------------------------------------------------- escribir / importar
def write_bbmodel(all_frames):
    data = json.loads(TEMPLATE.read_text(encoding="utf-8"))
    group_uuid = {gr["name"]: gr["uuid"] for gr in data["groups"]}
    anims = []
    for name, fr in all_frames.items():
        existing = {group_uuid[b]: {"name": b} for b in A.BONES}
        anims.append({
            "uuid": str(uuid.uuid5(uuid.NAMESPACE_URL, "blockstrike/javi_edificio/" + name)),
            "name": name, "loop": "once", "override": False,
            "length": round(fr[-1][0], 5), "snapping": 24,
            "selected": False, "group_name": "", "scope": 0, "anim_time_update": "", "blend_weight": "",
            "start_delay": "", "loop_delay": "",
            "animators": A.frames_to_animators(fr, fr[-1][0], existing),
        })
        print(f"  {name:20s} largo={fr[-1][0]:.2f}s")
    data["animations"] = anims
    data["name"] = "Javicubito_Edificio_Editar"
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("Escrito", OUT.relative_to(REPO))


def importar():
    import autor_javi_m1_bg as m1
    from importar_javi_ulti_bbmodel import editar_a_juego
    data = json.loads(OUT.read_text(encoding="utf-8"))
    DST.mkdir(parents=True, exist_ok=True)
    for anim in data["animations"]:
        name = anim["name"]
        contacts = BEATS[:3] if name == "cine_edificio" else []
        clip = m1.compile_clip(editar_a_juego(anim), contacts, custom_gait=False)
        # 60 muestras/s (+ los contactos): la mitad de peso y sigue igual de suave
        keep, last = [], -1.0
        for row in clip["samples"]:
            t = row[0]
            if t - last >= 1 / HZ_CLIP - 1e-6 or any(abs(t - c) < 1e-6 for c in clip["contacts"]) or abs(t - clip["length"]) < 1e-6:
                keep.append([round(v, 4) for v in row]); last = t
        clip["samples"] = keep
        dst = DST / f"{name}.json"
        dst.write_text(json.dumps(clip, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"  -> {dst.relative_to(REPO)}  {clip['length']}s  {len(keep)} muestras  {dst.stat().st_size // 1024} KB")
    for _ in range(5):
        r = subprocess.run([sys.executable, str(TOOLS / "actualizar_personajes.py")])
        if r.returncode == 0:
            break
        time.sleep(1.0)


def render_sheet(frames_by_name, path):
    """Hoja de cuadros (vista lateral) para revisar las poses sin abrir Blockbench."""
    from PIL import Image, ImageDraw
    cols, W, H = 14, 90, 120
    names = list(frames_by_name)
    img = Image.new("RGB", (cols * W, len(names) * 2 * H), (24, 26, 34))
    d = ImageDraw.Draw(img)
    segs = [("low_body", (0, 0, 0), (0, 12, 0)), ("head", (0, 0, 0), (0, 8, 0)), ("right_arm", (0, 0, 0), (0, -12, 0)),
            ("left_arm", (0, 0, 0), (0, -12, 0)), ("right_leg", (0, 0, 0), (0, -12, 0)), ("left_leg", (0, 0, 0), (0, -12, 0))]
    for r, name in enumerate(names):
        fr = frames_by_name[name]
        for row in range(2):
            for c in range(cols):
                t = (row * cols + c) * L / (2 * cols - 1)
                p = min(fr, key=lambda f: abs(f[0] - t))[1]
                W_ = A.fk(p)
                ox, oy = c * W + W // 2, (r * 2 + row) * H + H - 22
                d.text((c * W + 3, (r * 2 + row) * H + 3), f"{t:.2f}", fill=(160, 170, 190))
                for bone, a, b in segs:
                    M = W_[bone]
                    pa, pb = A.mvec(M, a), A.mvec(M, b)
                    col = (240, 200, 90) if "right" in bone else (120, 190, 255) if "left" in bone else (230, 230, 230)
                    d.line([(ox - pa[2] * 2, oy - pa[1] * 2), (ox - pb[2] * 2, oy - pb[1] * 2)], fill=col, width=3)
    img.save(path)
    print("Hoja:", path)


def main():
    frames = {"cine_edificio": bake_javi(), "cine_vic_edificio": bake_vic()}
    if "--render" in sys.argv:
        render_sheet(frames, sys.argv[sys.argv.index("--render") + 1])
        if "--solo-render" in sys.argv:
            return
    write_bbmodel(frames)
    if "--y-importar" in sys.argv:
        importar()


if __name__ == "__main__":
    main()
