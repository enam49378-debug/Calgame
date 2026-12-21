# -*- coding: utf-8 -*-
"""
Animaciones estilo Battlegrounds para Sekza (Garra del Cielo): depredador aéreo con alas y una boca de monstruo
que se abre en bisagra (cabeza de js/graficos/cabezas_bbs.js). Pelea con garras, mordiscos y aleteos.
Usa el motor de tools/autor_javi_ulti_anime.py (P, Timeline, bake) y el importador de Redbird, como gato.

Convenciones (grados, como en docs/ANIMACION_ANIME.md):
  lb/bd X + = se inclina hacia adelante · hd X - = mira arriba · brazo X -90 = brazo al frente, -180 = arriba
  brazo der Z + = se abre · brazo izq Z - = se abre · pierna X - = hacia adelante
  BOCA[clip] = [(t, ángulo en grados), ...]: apertura de la boca (0 cerrada, 60 bien abierta, 80 al máximo).
  Va al clip como pista `boca` (radianes) y la usa el juego en la cabeza con bisagra.

Uso:
  python tools/autor_sekza_anime.py --revisar
  python tools/autor_sekza_anime.py --render <ruta.png> --solo-render
  python tools/autor_sekza_anime.py --y-importar      (todas)
  python tools/autor_sekza_anime.py --solo h1_mordida --y-importar
  (OJO: h1_mordida, h1_mordida_si y h1_mordida_victima ahora vienen de BBS; no volver a generarlas con este script)
"""
import copy
import json
import math
import shutil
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
OUT = REPO / "blockbench" / "Sekza" / "Sekza_Anime_Editar.bbmodel"
ANIM_DIR = REPO / "personajes" / "sekza"
BACKUP = REPO / "blockbench" / "Sekza" / "_respaldo_anim"

CLIP_FOLDER = {
    "h1_mordida": "Skills/Animation/Mordisco Rapaz",
    "h2_picada": "Skills/Animation/Picada de Halcón",
    "h3_plumas": "Skills/Animation/Plumas Filosas",
    "h4_rugido": "Skills/Animation/Rugido del Cielo",
    "a1_lluvia": "Skills/Animation/Lluvia de Plumas",
    "a2_devorar": "Skills/Animation/Devorador",
    "h1_mordida_victima": "Skills/Animation/Mordisco Rapaz",
    "h4_rugido_victima": "Skills/Animation/Rugido del Cielo",
    "a2_devorar_victima": "Skills/Animation/Devorador",
    "a4_fauces_victima": "Skills/Animation/Fauces del Cielo",
    "a4_fauces": "Skills/Animation/Fauces del Cielo",
    "despertar_accion": "Skills/Ulti/Animation",
}
M1 = "Ataques basicos/Animation"
CONTACTOS_M1 = {"combo_1": .12, "combo_2": .13, "combo_3": .16, "combo_4": .2, "combo_4_arriba": .16}
for _n in CONTACTOS_M1:
    CLIP_FOLDER[_n] = M1
LOOP_CLIPS = set()

# apertura de la boca por clip (grados)
BOCA = {
    "combo_4": [(0, 0), (.08, 55), (.18, 62), (.21, 0), (.34, 8), (.52, 0)],
    "h1_mordida": [(0, 0), (.12, 25), (.22, 70), (.48, 78), (.52, 0), (.6, 12), (.64, 0), (.7, 14), (.74, 0), (.8, 30), (.9, 0)],
    "h3_plumas": [(0, 0), (.26, 0), (.32, 28), (.45, 0)],
    "h4_rugido": [(0, 0), (.1, 10), (.3, 18), (.4, 80), (1.0, 76), (1.1, 10), (1.2, 0)],
    "a1_lluvia": [(0, 0), (.4, 0), (.5, 40), (.62, 10), (1.0, 0)],
    "a2_devorar": [(0, 0), (.2, 40), (.45, 80), (.52, 0), (.72, 50), (.8, 0), (.96, 50), (1.05, 0), (1.22, 55), (1.3, 0), (1.44, 30), (1.52, 72), (1.65, 20), (1.8, 0)],
    "a4_fauces": [(0, 0), (.25, 30), (.5, 80), (.86, 80), (.92, 0), (1.5, 0)],
    "despertar_accion": [(0, 0), (.3, 10), (.6, 80), (1.2, 80), (1.4, 0)],
}

# Guardia del depredador: agazapada, garras abiertas al frente, la cabeza adelantada como un ave de presa
SK_GUARD = P(la=(0, 0, 0), lap=(0, 0, 0),
             lb=(12, 16, 0), lbp=(0, 0, -0.3),
             bd=(4, 6, 0), hd=(-12, -16, 0),
             ra=(-46, 6, 30), rap=(0, 0, 0),
             al=(-62, -8, -24), alp=(0, 0, 0),
             it=(0, 0, 0), it_sp=(90, 0, 0),
             rl=(18, 8, 6), rlp=(0, 0.6, 0),
             ll=(-22, 12, -4), llp=(0, 0.4, 0))


def g():
    return copy.deepcopy(SK_GUARD)


PLANT = lambda t: list(LEGS)
ALAS = dict(ra=(30, 0, 70), al=(30, 0, -70))          # brazos abiertos atrás como alas
ALAS_ARRIBA = dict(ra=(-150, 0, -40), al=(-150, 0, 40))  # alas arriba (antes del aletazo)


# ============================================================================= ATAQUES BÁSICOS · garras y mordisco
# Cada golpe: anticipación clara → contacto con sobre-giro (overshoot) → seguimiento → vuelta a la guardia.
# Los brazos hacen de alas: se abren atrás en la carga y cortan cruzando el cuerpo.
def bake_combo1():
    # zarpazo diagonal con la derecha, el ala izquierda abierta para equilibrar
    L = 0.36
    keys = [
        (0.00, "sp", g()),
        (0.05, "in", P(la=(-2, 0, 0), lb=(2, 40, -4), bd=(0, 18, 0), hd=(-12, -34, 0), ra=(-166, 0, 54), al=(-30, -8, -60),
                       rl=(20, 6, 6), ll=(-20, 10, -4), rlp=(0, 0.6, 0))),
        (0.11, "out", P(la=(10, 0, 0), lb=(28, -36, 6), bd=(12, -20, 0), hd=(-16, 30, 0),
                        ra=(-44, 0, -44), al=(-10, 0, -70), rl=(-24, -6, 6), ll=(30, -4, -4), rlp=(0, 1.0, 0), llp=(0, .2, 0))),
        (0.15, "sp", P(lb=(30, -42, 6), ra=(-36, 0, -52))),   # overshoot
        (0.24, "io", P(lb=(20, -22, 0), bd=(8, -10, 0), hd=(-14, 18, 0), ra=(-50, 0, -24), al=(-50, 0, -40))),
        (L, "io", g()),
    ]
    def extra(t, p):
        if 0.11 <= t <= 0.2: add(p, "right_arm", "rot", (shake(t, 3.0), 0, shake(t, 2.0, 1)))
    return bake(Timeline(keys), L, False, PLANT, extra)


def bake_combo2():
    # zarpazo de revés con la izquierda, gira la cadera al otro lado
    L = 0.38
    keys = [
        (0.00, "sp", g()),
        (0.06, "in", P(la=(-2, 0, 0), lb=(2, -40, 4), bd=(0, -18, 0), hd=(-12, 30, 0), al=(-166, 0, -54), ra=(-30, 8, 60),
                       rl=(20, 6, 6), ll=(-16, 10, -4), llp=(0, 0.6, 0))),
        (0.12, "out", P(la=(10, 0, 0), lb=(28, 38, -6), bd=(12, 20, 0), hd=(-16, -30, 0),
                        al=(-44, 0, 44), ra=(-10, 0, 70), rl=(30, 6, 6), ll=(-36, 8, -5), llp=(0, 1.0, 0))),
        (0.16, "sp", P(lb=(30, 44, -6), al=(-36, 0, 52))),
        (0.26, "io", P(lb=(20, 22, 0), bd=(8, 10, 0), hd=(-14, -18, 0), al=(-50, 0, 24), ra=(-50, 0, 40))),
        (L, "io", g()),
    ]
    def extra(t, p):
        if 0.12 <= t <= 0.21: add(p, "left_arm", "rot", (shake(t, 3.0, 2), 0, shake(t, 2.0, 3)))
    return bake(Timeline(keys), L, False, PLANT, extra)


def bake_combo3():
    # salta un poco y baja las dos garras en X sobre el rival
    L = 0.46
    keys = [
        (0.00, "sp", g()),
        (0.07, "in", P(la=(6, 0, 0), lb=(30, 0, 0), bd=(8, 0, 0), hd=(-20, 0, 0), ra=(20, 0, 60), al=(20, 0, -60),
                       rl=(34, 6, 6), ll=(-30, 8, -5), rlp=(0, 2.0, 0), llp=(0, 1.6, 0))),
        (0.12, "out", P(la=(-6, 0, 0), lb=(-14, 0, 0), bd=(-6, 0, 0), hd=(-34, 0, 0),
                        ra=(-176, 0, 30), al=(-176, 0, -30), rl=(20, 6, 6), ll=(10, 8, -4), rlp=(0, .8, 0), llp=(0, .8, 0))),
        (0.18, "out", P(la=(12, 0, 0), lb=(44, 0, 0), bd=(14, 0, 0), hd=(-34, 0, 0),
                        ra=(-40, 0, -16), al=(-40, 0, 16), rl=(34, 6, 6), ll=(-38, 8, -5), rlp=(0, 2.0, 0), llp=(0, 1.4, 0))),
        (0.22, "sp", P(lb=(48, 0, 0), ra=(-30, 0, -24), al=(-30, 0, 24))),
        (0.32, "io", P(lb=(34, 0, 0), ra=(-44, 0, 10), al=(-44, 0, -10))),
        (L, "io", g()),
    ]
    planted = lambda t: [] if 0.09 <= t <= 0.16 else list(LEGS)
    return bake(Timeline(keys), L, False, planted, free_air=True)


def bake_combo4():
    # mordisco: se echa atrás tomando impulso, se lanza con la boca abierta y las alas atrás y cierra de golpe
    L = 0.52
    keys = [
        (0.00, "sp", g()),
        (0.09, "in", P(la=(-6, 0, 0), lb=(-14, 0, 0), bd=(-6, 0, 0), hd=(-36, 0, 0), ra=(-120, 0, 70), al=(-120, 0, -70),
                       rl=(16, 6, 6), ll=(-20, 8, -4))),
        (0.17, "out", P(la=(16, 0, 0), lb=(50, 0, 0), bd=(14, 0, 0), hd=(-50, 0, 0), ra=(40, 0, 60), al=(40, 0, -60),
                        rl=(36, 6, 6), ll=(-52, 8, -5), rlp=(0, 0.6, 0), llp=(0, 1.8, 0))),
        (0.20, "in", P(lb=(54, 0, 0), hd=(-56, 0, 0))),
        (0.22, "out", P(lb=(58, 0, 0), hd=(-14, 0, 0))),   # cierra la mandíbula: la cabeza baja de golpe
        (0.30, "sp", P(lb=(46, 6, 0), hd=(-20, 8, 0), ra=(-10, 0, 46), al=(-10, 0, -46))),
        (0.38, "io", P(lb=(36, -4, 0), hd=(-24, -4, 0))),
        (L, "io", g()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


def bake_combo4_arriba():
    # se agacha y sube con una garra que lanza al rival al aire, la otra ala abierta
    L = 0.5
    keys = [
        (0.00, "sp", g()),
        (0.08, "in", P(la=(8, 0, 0), lb=(36, 14, 0), bd=(10, 6, 0), hd=(-22, -8, 0), ra=(40, 0, 24), al=(-30, 0, -50),
                       rl=(34, 6, 6), ll=(-34, 8, -5), rlp=(0, 2.4, 0), llp=(0, 2.0, 0))),
        (0.15, "out", P(la=(-10, 0, 0), lb=(-20, -18, 0), bd=(-8, -8, 0), hd=(-40, 10, 0),
                        ra=(-180, 0, 4), al=(10, 0, -70), rl=(6, 6, 6), ll=(-12, 8, -5), rlp=(0, 0, 0), llp=(0, 0, 0))),
        (0.19, "sp", P(lb=(-24, -22, 0), ra=(-186, 0, 0))),
        (0.30, "io", P(lb=(-12, -10, 0), hd=(-30, 6, 0), ra=(-160, 0, 16), al=(-20, 0, -50))),
        (L, "io", g()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


# ============================================================================= HABILIDAD 1 · Mordisco Rapaz
def bake_h1_mordida():
    # 0-.18 se agacha y abre la boca · .2-.5 se lanza como flecha · .52 cierra la mordida · .56-.78 lo sacude · .82 lo tira arriba
    L = 1.0
    keys = [
        (0.00, "sp", g()),
        (0.08, "io", P(la=(-4, 0, 0), lb=(-8, 0, 0), bd=(-4, 0, 0), hd=(-30, 0, 0), ra=(-130, 0, 60), al=(-130, 0, -60))),   # se estira, toma aire
        (0.18, "in", P(la=(8, 0, 0), lb=(40, 0, 0), bd=(10, 0, 0), hd=(-38, 0, 0), ra=(50, 0, 46), al=(50, 0, -46),
                       rl=(38, 6, 6), ll=(-34, 8, -5), rlp=(0, 3.0, 0), llp=(0, 2.6, 0))),
        (0.24, "out", P(la=(26, 0, 0), lb=(58, 0, 0), bd=(12, 0, 0), hd=(-64, 0, 0), ra=(64, 0, 22), al=(64, 0, -22),
                        rl=(44, 0, 4), ll=(36, 0, -4), rlp=(0, 0.4, 0), llp=(0, 0.4, 0))),
        (0.46, "sp", P(la=(28, 0, 0), lb=(60, 0, 0), hd=(-66, 0, 0), ra=(-110, 0, 30), al=(-110, 0, -30))),   # garras al frente antes de morder
        (0.52, "out", P(la=(10, 0, 0), lb=(44, 0, 0), bd=(12, 0, 0), hd=(-16, 0, 0), ra=(-80, 0, 10), al=(-80, 0, -10),
                        rl=(30, 6, 6), ll=(-36, 8, -5), rlp=(0, 1.8, 0), llp=(0, 1.2, 0))),
        # lo sacude de lado a lado como un perro con un hueso (todo el cuerpo acompaña)
        (0.60, "sp", P(lb=(40, 26, -8), bd=(8, 12, 0), hd=(-18, 30, 6), ra=(-60, 0, 40), al=(-90, 0, -10))),
        (0.68, "sp", P(lb=(40, -26, 8), bd=(8, -12, 0), hd=(-18, -30, -6), ra=(-90, 0, 10), al=(-60, 0, -40))),
        (0.76, "sp", P(lb=(38, 12, -4), hd=(-20, 12, 0), ra=(-80, 0, 20), al=(-80, 0, -20))),
        # lo tira al cielo con un cabezazo
        (0.80, "in", P(la=(6, 0, 0), lb=(46, 0, 0), hd=(-6, 0, 0))),
        (0.84, "out", P(la=(-8, 0, 0), lb=(-18, 0, 0), bd=(-8, 0, 0), hd=(-52, 0, 0), ra=(-130, 0, 50), al=(-130, 0, -50),
                        rl=(10, 6, 6), ll=(-14, 8, -5), rlp=(0, 0.2, 0), llp=(0, 0.2, 0))),
        (0.92, "sp", P(lb=(-12, 0, 0), hd=(-40, 0, 0))),
        (L, "io", g()),
    ]
    def extra(t, p):
        if 0.24 <= t <= 0.46:   # vibración de velocidad
            add(p, "low_body", "rot", (shake(t, 1.5), shake(t, 1.5, 1), 0))
    planted = lambda t: [] if 0.22 <= t <= 0.48 else list(LEGS)
    return bake(Timeline(keys), L, False, planted, extra, free_air=True)


# ============================================================================= HABILIDAD 2 · Picada de Halcón
def bake_h2_picada():
    # .0-.2 carga · .22 despega con aletazo · .3-.55 sube encogida · .6-.86 picada de cabeza · .88 impacto · recupera
    L = 1.3
    keys = [
        (0.00, "sp", g()),
        (0.10, "io", P(la=(4, 0, 0), lb=(20, 0, 0), hd=(-30, 0, 0), ra=(10, 0, 70), al=(10, 0, -70))),   # mira arriba, alas atrás
        (0.19, "in", P(la=(8, 0, 0), lb=(34, 0, 0), bd=(8, 0, 0), hd=(-26, 0, 0), **ALAS_ARRIBA,
                       rl=(40, 6, 6), ll=(-36, 8, -5), rlp=(0, 3.4, 0), llp=(0, 3.0, 0))),
        (0.26, "out", P(la=(-6, 0, 0), lb=(-14, 0, 0), bd=(-6, 0, 0), hd=(-34, 0, 0), ra=(30, 0, 24), al=(30, 0, -24),
                        rl=(4, 0, 4), ll=(-4, 0, -4), rlp=(0, 0, 0), llp=(0, 0, 0))),
        (0.40, "io", P(lb=(4, 0, 0), hd=(-20, 0, 0), ra=(-120, 0, 70), al=(-120, 0, -70), rl=(40, 0, 6), ll=(30, 0, -6))),   # aletazo arriba
        (0.52, "sp", P(lb=(24, 0, 0), hd=(-8, 0, 0), ra=(-30, 0, 60), al=(-30, 0, -60), rl=(70, 0, 6), ll=(60, 0, -6), rlp=(0, 2.4, 0), llp=(0, 2.4, 0))),   # se encoge arriba
        (0.60, "in", P(la=(34, 0, 0), lb=(64, 0, 0), bd=(10, 0, 0), hd=(-54, 0, 0), **ALAS_ARRIBA)),
        (0.84, "sp", P(la=(44, 0, 0), lb=(70, 0, 0), hd=(-60, 0, 0), ra=(56, 0, 10), al=(56, 0, -10), rl=(14, 0, 2), ll=(14, 0, -2))),   # flecha
        (0.90, "out", P(la=(12, 0, 0), lb=(54, 0, 0), bd=(16, 0, 0), hd=(-30, 0, 0), ra=(-50, 0, 76), al=(-50, 0, -76),
                        rl=(48, 6, 10), ll=(-46, 8, -10), rlp=(0, 3.6, 0), llp=(0, 3.6, 0))),
        (0.96, "sp", P(lb=(58, 0, 0), hd=(-22, 0, 0), rlp=(0, 3.8, 0), llp=(0, 3.8, 0))),
        (1.10, "io", P(lb=(40, 0, 0), hd=(-26, 0, 0), ra=(-40, 0, 50), al=(-40, 0, -50), rlp=(0, 2.4, 0), llp=(0, 2.4, 0))),
        (L, "io", g()),
    ]
    def extra(t, p):
        if 0.62 <= t <= 0.86:
            add(p, "low_body", "rot", (shake(t, 2.0), 0, shake(t, 2.5, 1)))
            add(p, "right_arm", "rot", (shake(t, 3.0, 2), 0, 0)); add(p, "left_arm", "rot", (shake(t, 3.0, 3), 0, 0))
    planted = lambda t: list(LEGS) if t <= 0.22 or t >= 0.88 else []
    return bake(Timeline(keys), L, False, planted, extra, free_air=True)


# ============================================================================= HABILIDAD 3 · Plumas Filosas
def bake_h3_plumas():
    # alas arriba y atrás (se arquea) → aletazo al frente que dispara el abanico (.32) → rebote de las alas
    L = 0.72
    keys = [
        (0.00, "sp", g()),
        (0.20, "in", P(la=(-6, 0, 0), lb=(-16, 0, 0), bd=(-8, 0, 0), hd=(-28, 0, 0), ra=(-140, 0, 86), al=(-140, 0, -86),
                       rl=(14, 6, 6), ll=(-16, 8, -4))),
        (0.32, "out", P(la=(10, 0, 0), lb=(34, 0, 0), bd=(14, 0, 0), hd=(-32, 0, 0), ra=(-76, 0, -36), al=(-76, 0, 36),
                        rl=(32, 6, 6), ll=(-36, 8, -5), rlp=(0, 1.6, 0), llp=(0, 1.2, 0))),
        (0.36, "sp", P(ra=(-70, 0, -44), al=(-70, 0, 44))),
        (0.48, "io", P(lb=(22, 0, 0), ra=(-40, 0, 30), al=(-40, 0, -30))),   # las alas rebotan hacia afuera
        (L, "io", g()),
    ]
    def extra(t, p):
        if 0.06 <= t <= 0.2:
            add(p, "right_arm", "rot", (shake(t, 1.5), 0, shake(t, 1.5, 1))); add(p, "left_arm", "rot", (shake(t, 1.5, 2), 0, shake(t, 1.5, 3)))
        if 0.32 <= t <= 0.5:
            add(p, "right_arm", "rot", (shake(t, 2.0), 0, 0)); add(p, "left_arm", "rot", (shake(t, 2.0, 2), 0, 0))
    return bake(Timeline(keys), L, False, PLANT, extra)


# ============================================================================= HABILIDAD 4 · Rugido del Cielo
def bake_h4_rugido():
    # .0-.35 toma aire echándose atrás · .4-1.0 ruge con la boca al máximo: cada onda (.4/.62/.84) empuja el pecho adelante
    L = 1.25
    keys = [
        (0.00, "sp", g()),
        (0.20, "io", P(la=(-2, 0, 0), lb=(-6, 0, 0), hd=(-20, 0, 0), ra=(-20, 0, 30), al=(-20, 0, -30))),
        (0.34, "in", P(la=(-8, 0, 0), lb=(-22, 0, 0), bd=(-10, 0, 0), hd=(-40, 0, 0), ra=(-10, 0, 50), al=(-10, 0, -50),
                       rl=(14, 6, 6), ll=(-16, 8, -4))),
    ]
    for i, tp in enumerate((0.40, 0.62, 0.84)):
        f = 1 + i * .25
        keys.append((tp, "out", P(la=(8, 0, 0), lb=(int(28 * f), 0, 0), bd=(12, 0, 0), hd=(-38, 0, 0), ra=(40, 0, 80), al=(40, 0, -80),
                                  rl=(30, 6, 8), ll=(-34, 8, -8), rlp=(0, 1.8, 0), llp=(0, 1.4, 0))))
        keys.append((tp + 0.12, "io", P(lb=(int(18 * f), 0, 0), hd=(-34, 0, 0), ra=(30, 0, 70), al=(30, 0, -70))))
    keys += [
        (1.04, "sp", P(lb=(30, 0, 0), hd=(-30, 0, 0))),
        (1.14, "io", P(lb=(14, 0, 0), hd=(-16, 0, 0), ra=(-20, 0, 40), al=(-20, 0, -40))),
        (L, "io", g()),
    ]
    def extra(t, p):
        if 0.4 <= t <= 1.02:
            for b, s in (("low_body", 0), ("head", 1), ("right_arm", 2), ("left_arm", 3)):
                add(p, b, "rot", (shake(t, 1.8, s), shake(t, 1.2, s + 4), 0))
    return bake(Timeline(keys), L, False, PLANT, extra)


# ============================================================================= DESPERTAR
def bake_a1_lluvia():
    # salta, se queda arriba aleteando (el código la sostiene) y sacude las alas: llueven plumas · baja
    L = 1.5
    keys = [(0.00, "sp", g()),
            (0.16, "in", P(la=(6, 0, 0), lb=(32, 0, 0), hd=(-22, 0, 0), **ALAS_ARRIBA, rl=(38, 6, 6), ll=(-36, 8, -5), rlp=(0, 3.2, 0), llp=(0, 2.8, 0))),
            (0.26, "out", P(la=(-6, 0, 0), lb=(-14, 0, 0), bd=(-4, 0, 0), hd=(-40, 0, 0), ra=(20, 0, 60), al=(20, 0, -60),
                            rl=(30, 0, 6), ll=(20, 0, -6), rlp=(0, 1.6, 0), llp=(0, 1.2, 0)))]
    t = 0.36
    for i in range(5):   # aletazos: arriba lento, abajo rápido; el cuerpo sube y baja con cada uno
        keys.append((t, "io", P(ra=(-150, 0, 56), al=(-150, 0, -56), lb=(-14, 0, 0), hd=(-34, (-1) ** i * 10, 0), rl=(36, 0, 6), ll=(24, 0, -6))))
        keys.append((t + 0.09, "out", P(ra=(16, 0, 74), al=(16, 0, -74), lb=(-2, 0, 0), hd=(-24, 0, 0), rl=(20, 0, 6), ll=(40, 0, -6))))
        t += 0.2
    keys += [(1.38, "out", P(la=(10, 0, 0), lb=(44, 0, 0), bd=(12, 0, 0), hd=(-24, 0, 0), ra=(-40, 0, 56), al=(-40, 0, -56),
                             rl=(42, 6, 8), ll=(-42, 8, -8), rlp=(0, 3.0, 0), llp=(0, 3.0, 0))),
             (L, "io", g())]
    planted = lambda t: list(LEGS) if t <= 0.22 or t >= 1.36 else []
    return bake(Timeline(keys), L, False, planted, free_air=True)


def bake_a2_devorar():
    # salto a morder (.26-.5) · mordida .52 · tres mascadas .8/1.05/1.3 (cada vez más fuertes) · lo escupe 1.52
    L = 1.8
    keys = [
        (0.00, "sp", g()),
        (0.18, "in", P(la=(8, 0, 0), lb=(38, 0, 0), bd=(8, 0, 0), hd=(-40, 0, 0), ra=(50, 0, 44), al=(50, 0, -44),
                       rl=(38, 6, 6), ll=(-36, 8, -5), rlp=(0, 3.2, 0), llp=(0, 2.8, 0))),
        (0.26, "out", P(la=(18, 0, 0), lb=(50, 0, 0), bd=(10, 0, 0), hd=(-62, 0, 0), ra=(-156, 0, 44), al=(-156, 0, -44),
                        rl=(44, 0, 4), ll=(20, 0, -4), rlp=(0, 1.0, 0), llp=(0, 1.0, 0))),
        (0.48, "sp", P(lb=(58, 0, 0), hd=(-66, 0, 0), ra=(-104, 0, 30), al=(-104, 0, -30))),
        (0.52, "out", P(la=(6, 0, 0), lb=(42, 0, 0), bd=(12, 0, 0), hd=(-14, 0, 0), ra=(-84, 0, 8), al=(-84, 0, -8),
                        rl=(30, 6, 6), ll=(-34, 8, -5), rlp=(0, 2.0, 0), llp=(0, 1.6, 0))),
    ]
    for i, tc in enumerate((0.80, 1.05, 1.30)):   # mascadas: cabeza atrás abriendo, adelante cerrando; garras sujetando
        k = 1 + i * .3
        keys.append((tc - 0.1, "io", P(lb=(int(28 - 4 * i), 0, 0), hd=(int(-38 * k), (-1) ** i * 8, 0), ra=(-100, 0, 20), al=(-100, 0, -20))))
        keys.append((tc, "out", P(lb=(int(44 + 4 * i), 0, 0), hd=(-10, 0, 0), ra=(-74, 0, 4), al=(-74, 0, -4))))
    keys += [
        (1.44, "in", P(la=(-8, 0, 0), lb=(-18, 0, 0), bd=(-8, 0, 0), hd=(-44, 0, 0), ra=(10, 0, 56), al=(10, 0, -56))),
        (1.52, "out", P(la=(12, 0, 0), lb=(40, 0, 0), bd=(14, 0, 0), hd=(-30, 0, 0), ra=(34, 0, 76), al=(34, 0, -76),
                        rl=(30, 6, 6), ll=(-38, 8, -5), rlp=(0, 1.4, 0), llp=(0, 0.8, 0))),
        (1.58, "sp", P(lb=(44, 0, 0))),
        (1.68, "io", P(lb=(28, 0, 0), hd=(-20, 0, 0))),
        (L, "io", g()),
    ]
    planted = lambda t: [] if 0.24 <= t <= 0.5 else list(LEGS)
    return bake(Timeline(keys), L, False, planted, free_air=True)


def bake_a4_fauces():
    # levanta las garras al cielo (invoca la boca gigante), las abre como mandíbulas y las cierra de golpe cuando la boca muerde (.9)
    L = 1.5
    keys = [
        (0.00, "sp", g()),
        (0.14, "in", P(la=(6, 0, 0), lb=(30, 0, 0), hd=(-14, 0, 0), ra=(20, 0, 30), al=(20, 0, -30), rlp=(0, 1.2, 0), llp=(0, 1.0, 0))),
        (0.30, "out", P(la=(-6, 0, 0), lb=(-18, 0, 0), bd=(-8, 0, 0), hd=(-42, 0, 0), ra=(-176, 0, -30), al=(-176, 0, 30),
                        rl=(16, 6, 6), ll=(-18, 8, -4), rlp=(0, 0.2, 0), llp=(0, 0.2, 0))),
        (0.55, "io", P(lb=(-14, 0, 0), ra=(-150, 0, 40), al=(-150, 0, -40))),   # abre las garras como mandíbulas
        (0.80, "sp", P(lb=(-22, 0, 0), hd=(-46, 0, 0), ra=(-178, 0, 56), al=(-178, 0, -56))),
        (0.92, "out", P(la=(10, 0, 0), lb=(40, 0, 0), bd=(14, 0, 0), hd=(-26, 0, 0), ra=(-70, 0, -24), al=(-70, 0, 24),
                        rl=(36, 6, 6), ll=(-38, 8, -5), rlp=(0, 2.2, 0), llp=(0, 1.8, 0))),
        (0.98, "sp", P(lb=(44, 0, 0), ra=(-64, 0, -30), al=(-64, 0, 30))),
        (1.16, "io", P(lb=(30, 0, 0))),
        (L, "io", g()),
    ]
    def extra(t, p):
        if 0.3 <= t <= 0.88:
            add(p, "right_arm", "rot", (shake(t, 1.8), 0, shake(t, 1.2, 1)))
            add(p, "left_arm", "rot", (shake(t, 1.8, 2), 0, shake(t, 1.2, 3)))
    return bake(Timeline(keys), L, False, PLANT, extra)


def bake_despertar_accion():
    # despertar: se encorva, abre las alas y ruge al cielo
    L = 1.6
    keys = [
        (0.00, "sp", g()),
        (0.30, "in", P(la=(6, 0, 0), lb=(44, 0, 0), bd=(12, 0, 0), hd=(-8, 0, 0), ra=(24, 0, 16), al=(24, 0, -16),
                       rl=(30, 6, 6), ll=(-30, 8, -5), rlp=(0, 2.4, 0), llp=(0, 2.0, 0))),
        (0.60, "out", P(la=(-6, 0, 0), lb=(-22, 0, 0), bd=(-8, 0, 0), hd=(-52, 0, 0), ra=(-60, 0, 104), al=(-60, 0, -104),
                        rl=(14, 6, 8), ll=(-16, 8, -8), rlp=(0, 0.2, 0), llp=(0, 0.2, 0))),
        (1.20, "sp", P(lb=(-16, 0, 0), hd=(-46, 0, 0))),
        (L, "io", g()),
    ]
    def extra(t, p):
        if 0.6 <= t <= 1.2:
            for b, s in (("low_body", 0), ("head", 1), ("right_arm", 2), ("left_arm", 3)):
                add(p, b, "rot", (shake(t, 1.5, s), shake(t, .8, s + 4), 0))
    return bake(Timeline(keys), L, False, PLANT, extra)


# ============================================================================= VÍCTIMAS
# Se escriben en el tiempo de la habilidad (el código pone tg.choreTime = t). Pose base floja; sin pies plantados.
VIC = P(la=(0, 0, 0), lb=(2, 0, 0), bd=(0, 0, 0), hd=(0, 0, 0),
        ra=(-10, 0, 10), al=(-10, 0, -10), rl=(6, 0, 4), ll=(-6, 0, -4))
FLOJO = lambda t: []


def v():
    return copy.deepcopy(VIC)


def _pataleo(t, p, amp=8.0, s=0):
    add(p, "right_leg", "rot", (shake(t, amp, s), 0, shake(t, amp * .4, s + 1)))
    add(p, "left_leg", "rot", (shake(t, amp, s + 2), 0, shake(t, amp * .4, s + 3)))


def bake_h1_mordida_victima():
    # mordida en la cintura: se dobla sobre la boca, patalea, la sacuden como trapo y sale volando arqueado
    L = 1.0
    keys = [
        (0.00, "sp", v()),
        (0.30, "io", P(lb=(-8, 0, 0), hd=(-10, 0, 0), ra=(-100, 0, 30), al=(-100, 0, -30))),   # se cubre al verla venir
        (0.52, "out", P(la=(10, 0, 0), lb=(40, 0, 0), bd=(16, 0, 0), hd=(26, 0, 0), ra=(-40, 0, 50), al=(-40, 0, -50),
                        rl=(-30, 0, 8), ll=(-20, 0, -8))),
        (0.60, "sp", P(lb=(34, -20, 14), hd=(16, -24, 10), ra=(-10, 0, 80), al=(-110, 0, -20), rl=(-40, 0, 20), ll=(-10, 0, -4))),
        (0.68, "sp", P(lb=(34, 20, -14), hd=(16, 24, -10), ra=(-110, 0, 20), al=(-10, 0, -80), rl=(-10, 0, 4), ll=(-40, 0, -20))),
        (0.76, "sp", P(lb=(36, -8, 6), hd=(20, -10, 0), ra=(-50, 0, 60), al=(-50, 0, -60), rl=(-30, 0, 10), ll=(-30, 0, -10))),
        (0.84, "out", P(la=(-14, 0, 0), lb=(-30, 0, 0), bd=(-12, 0, 0), hd=(-40, 0, 0), ra=(-160, 0, 40), al=(-160, 0, -40),
                        rl=(30, 0, 12), ll=(20, 0, -12))),
        (L, "io", P(la=(-24, 0, 0), lb=(-24, 0, 0), hd=(-34, 0, 0), ra=(-140, 0, 60), al=(-140, 0, -60), rl=(40, 0, 16), ll=(30, 0, -16))),
    ]
    def extra(t, p):
        if 0.52 <= t <= 0.8: _pataleo(t, p, 9.0)
    return bake(Timeline(keys), L, False, FLOJO, extra, free_air=True)


def bake_h4_rugido_victima():
    # el rugido la aturde: se tapa los oídos, se encoge y retrocede con cada onda
    L = 1.25
    keys = [(0.00, "sp", v())]
    for i, tp in enumerate((0.40, 0.62)):
        keys.append((tp, "out", P(la=(-6, 0, 0), lb=(-18 - 4 * i, 0, 0), bd=(-8, 0, 0), hd=(-20, 0, 0), ra=(-150, 0, -40), al=(-150, 0, -(-40)),
                                  rl=(14, 0, 6), ll=(-14, 0, -6))))
        keys.append((tp + 0.14, "io", P(la=(4, 0, 0), lb=(20, 0, 0), bd=(10, 0, 0), hd=(24, 0, 0), ra=(-160, 0, -50), al=(-160, 0, 50),
                                        rl=(20, 0, 8), ll=(-10, 0, -8))))
    keys += [(0.84, "out", P(la=(-20, 0, 0), lb=(-30, 0, 0), bd=(-10, 0, 0), hd=(-34, 0, 0), ra=(-60, 0, 70), al=(-60, 0, -70),
                             rl=(30, 0, 12), ll=(10, 0, -12))),
             (L, "io", P(la=(-26, 0, 0), lb=(-24, 0, 0), ra=(-40, 0, 80), al=(-40, 0, -80)))]
    def extra(t, p):
        if 0.4 <= t <= 0.84:
            add(p, "head", "rot", (shake(t, 6.0), shake(t, 8.0, 1), 0))
            add(p, "low_body", "rot", (shake(t, 2.0, 2), 0, shake(t, 2.0, 3)))
    return bake(Timeline(keys), L, False, FLOJO, extra, free_air=True)


def bake_a2_devorar_victima():
    # atrapada en la boca: cada mascada la dobla, entre mascadas forcejea empujando la cabeza de Sekza; la escupe arqueada
    L = 1.8
    keys = [
        (0.00, "sp", v()),
        (0.40, "io", P(lb=(-12, 0, 0), hd=(-30, 0, 0), ra=(-150, 0, 40), al=(-150, 0, -40))),   # mira arriba: la ve caer encima
        (0.52, "out", P(la=(12, 0, 0), lb=(44, 0, 0), bd=(18, 0, 0), hd=(30, 0, 0), ra=(-30, 0, 60), al=(-30, 0, -60),
                        rl=(-34, 0, 10), ll=(-24, 0, -10))),
    ]
    for i, tc in enumerate((0.80, 1.05, 1.30)):
        keys.append((tc - 0.12, "io", P(lb=(10, 0, 0), bd=(0, 0, 0), hd=(-10, (-1) ** i * 20, 0), ra=(-120, 0, 10), al=(-120, 0, -10),
                                        rl=(-10, 0, 6), ll=(-40, 0, -6))))   # forcejea
        keys.append((tc, "out", P(lb=(46 + 4 * i, 0, 0), bd=(18, 0, 0), hd=(34, 0, 0), ra=(-20, 0, 70), al=(-20, 0, -70),
                                  rl=(-40, 0, 14), ll=(-30, 0, -14))))   # mascada: se dobla
    keys += [
        (1.52, "out", P(la=(-20, 0, 0), lb=(-34, 0, 0), bd=(-12, 0, 0), hd=(-44, 0, 0), ra=(-170, 0, 50), al=(-170, 0, -50),
                        rl=(36, 0, 14), ll=(26, 0, -14))),
        (L, "io", P(la=(-30, 0, 0), lb=(-26, 0, 0), ra=(-150, 0, 70), al=(-150, 0, -70))),
    ]
    def extra(t, p):
        if 0.52 <= t <= 1.5: _pataleo(t, p, 10.0, 2)
    return bake(Timeline(keys), L, False, FLOJO, extra, free_air=True)


def bake_a4_fauces_victima():
    # las fauces salen bajo sus pies: tambalea, mira arriba aterrada, intenta frenar la mandíbula de arriba y la aplastan
    L = 1.5
    keys = [
        (0.00, "sp", v()),
        (0.34, "out", P(la=(6, 0, 0), lb=(10, 0, 0), hd=(20, 0, 0), ra=(-40, 0, 70), al=(-40, 0, -70), rl=(10, 0, 14), ll=(-10, 0, -14))),   # mira abajo: ¿qué es eso?
        (0.50, "io", P(la=(-6, 0, 0), lb=(-14, 0, 0), hd=(-46, 0, 0), ra=(-120, 0, 50), al=(-120, 0, -50))),
        (0.70, "io", P(lb=(-8, 0, 0), hd=(-50, 0, 0), ra=(-176, 0, 14), al=(-176, 0, -14))),   # empuja la mandíbula de arriba
        (0.86, "sp", P(lb=(-4, 0, 0), hd=(-44, 0, 0), ra=(-168, 0, 24), al=(-168, 0, -24), rlp=(0, 1.6, 0), llp=(0, 1.6, 0))),
        (0.92, "out", P(la=(14, 0, 0), lb=(50, 0, 0), bd=(20, 0, 0), hd=(34, 0, 0), ra=(-20, 0, 80), al=(-20, 0, -80),
                        rl=(40, 0, 20), ll=(-40, 0, -20), rlp=(0, 4.0, 0), llp=(0, 4.0, 0))),   # aplastada
        (1.02, "out", P(la=(-20, 0, 0), lb=(-30, 0, 0), bd=(-10, 0, 0), hd=(-36, 0, 0), ra=(-160, 0, 50), al=(-160, 0, -50),
                        rl=(30, 0, 12), ll=(20, 0, -12), rlp=(0, 0, 0), llp=(0, 0, 0))),
        (L, "io", P(la=(-30, 0, 0), lb=(-26, 0, 0), ra=(-140, 0, 70), al=(-140, 0, -70))),
    ]
    def extra(t, p):
        if 0.5 <= t <= 0.88:
            add(p, "right_arm", "rot", (shake(t, 6.0), 0, shake(t, 3.0, 1)))
            add(p, "left_arm", "rot", (shake(t, 6.0, 2), 0, shake(t, 3.0, 3)))
            _pataleo(t, p, 4.0, 4)
    return bake(Timeline(keys), L, False, FLOJO, extra, free_air=True)


BUILDERS = {
    "combo_1": bake_combo1, "combo_2": bake_combo2, "combo_3": bake_combo3, "combo_4": bake_combo4, "combo_4_arriba": bake_combo4_arriba,
    "h1_mordida": bake_h1_mordida, "h2_picada": bake_h2_picada, "h3_plumas": bake_h3_plumas, "h4_rugido": bake_h4_rugido,
    "a1_lluvia": bake_a1_lluvia, "a2_devorar": bake_a2_devorar, "a4_fauces": bake_a4_fauces,
    "despertar_accion": bake_despertar_accion,
    "h1_mordida_victima": bake_h1_mordida_victima, "h4_rugido_victima": bake_h4_rugido_victima,
    "a2_devorar_victima": bake_a2_devorar_victima, "a4_fauces_victima": bake_a4_fauces_victima,
}


def write_bbmodel(all_frames, mezclar=True):
    data = json.loads((OUT if mezclar and OUT.exists() else TEMPLATE).read_text(encoding="utf-8"))
    viejas = [a for a in data.get("animations", []) if a["name"] not in all_frames] if (mezclar and OUT.exists()) else []
    group_uuid = {gr["name"]: gr["uuid"] for gr in data["groups"]}
    anims = []
    for name, fr in all_frames.items():
        existing = {group_uuid[b]: {"name": b} for b in A.BONES}
        anims.append({
            "uuid": str(uuid.uuid5(uuid.NAMESPACE_URL, "blockstrike/sekza_anime/" + name)),
            "name": name, "loop": "loop" if name in LOOP_CLIPS else "once", "override": False,
            "length": round(fr[-1][0], 5), "snapping": 24,
            "selected": False, "group_name": "", "scope": 0, "anim_time_update": "", "blend_weight": "",
            "start_delay": "", "loop_delay": "",
            "animators": A.frames_to_animators(fr, fr[-1][0], existing),
        })
        print(f"  {name:28s} largo={fr[-1][0]:.2f}s")
    data["animations"] = viejas + anims
    data["name"] = "Sekza_Anime_Editar"
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("Escrito", OUT)


def boca_track(name, length):
    ks = BOCA.get(name)
    if not ks: return None
    out = []
    n = int(round(length * 30))
    for i in range(n + 1):
        t = min(length, i / 30)
        if t <= ks[0][0]: v = ks[0][1]
        elif t >= ks[-1][0]: v = ks[-1][1]
        else:
            j = 0
            while ks[j + 1][0] < t: j += 1
            u = (t - ks[j][0]) / (ks[j + 1][0] - ks[j][0]); u = u * u * (3 - 2 * u)
            v = ks[j][1] + (ks[j + 1][1] - ks[j][1]) * u
        out.append([round(t, 4), round(math.radians(v), 4)])
    return out


def importar(solo=None):
    import autor_javi_m1_bg as m1
    from importar_javi_ulti_bbmodel import editar_a_juego
    data = json.loads(OUT.read_text(encoding="utf-8"))
    BACKUP.mkdir(parents=True, exist_ok=True)
    for anim in data["animations"]:
        name = anim["name"]
        folder = CLIP_FOLDER.get(name)
        if not folder or (solo and name not in solo):
            continue
        dst = ANIM_DIR / folder / f"{name}.json"
        dst.parent.mkdir(parents=True, exist_ok=True)
        contacts = []
        if dst.exists():
            contacts = json.loads(dst.read_text(encoding="utf-8")).get("contacts", [])
            bk = BACKUP / f"{name}.json"
            if not bk.exists():
                shutil.copy2(dst, bk)
        if name in CONTACTOS_M1:
            contacts = [CONTACTOS_M1[name]]
        clip = m1.compile_clip(editar_a_juego(anim), contacts, custom_gait=False)
        b = boca_track(name, clip["length"])
        if b: clip["boca"] = b
        dst.write_text(json.dumps(clip, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"  -> {folder}/{name}.json  len={clip['length']}s{'  + boca' if b else ''}")
    for _ in range(5):
        r = subprocess.run([sys.executable, str(TOOLS / "actualizar_personajes.py")])
        if r.returncode == 0:
            break
        time.sleep(1.0)
    print("Listo: animaciones de Sekza actualizadas en el juego.")


def main():
    solo = sys.argv[sys.argv.index("--solo") + 1].split(",") if "--solo" in sys.argv else None
    if "--importar" in sys.argv:
        importar(solo)
        return
    frames = {k: fn() for k, fn in BUILDERS.items() if not solo or k in solo}
    if "--revisar" in sys.argv:
        A.revisar(frames)
        return
    if "--render" in sys.argv:
        A.render(frames, Path(sys.argv[sys.argv.index("--render") + 1]), cols=10, views=((90, 0), (35, 10)))
        if "--solo-render" in sys.argv:
            return
    write_bbmodel(frames)
    if "--y-importar" in sys.argv:
        importar(solo)


if __name__ == "__main__":
    main()
