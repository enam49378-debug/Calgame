# -*- coding: utf-8 -*-
"""
Animaciones estilo Battlegrounds para elGatopro300 (Dios del Engaño, con el Tridente de las Mentiras).
Usa el motor de tools/autor_javi_ulti_anime.py (P, Timeline, bake) y el importador de Redbird.

Convenciones (grados, como en docs/ANIMACION_ANIME.md):
  lb/bd X + = se inclina hacia adelante · hd X - = mira arriba · brazo X -90 = brazo al frente, -180 = arriba
  brazo der Z + = se abre · brazo izq Z - = se abre · pierna X - = hacia adelante
  it_sp = giro del tridente en la mano. Con el brazo en X=a y el tridente en X=i, el tridente apunta
  hacia arriba (a+i) * -1 grados: a+i = 0 al frente, -90 arriba, +90 abajo.

Uso:
  python tools/autor_gato_anime.py --solo h1_lanzar,h1_empalar --y-importar
  python tools/autor_gato_anime.py --revisar
  python tools/autor_gato_anime.py --render <ruta.png> --solo-render
  python tools/autor_gato_anime.py --y-importar      (todas)
"""
import copy
import json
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
OUT = REPO / "blockbench" / "elGatopro300" / "Gato_Anime_Editar.bbmodel"
ANIM_DIR = REPO / "personajes" / "gato"
BACKUP = REPO / "blockbench" / "elGatopro300" / "_respaldo_anim"

H1 = "Skills/Animation/Tridente Traicionero"
H2 = "Skills/Animation/Paso Fantasma"
H3 = "Skills/Animation/Puñal en la Espalda"
H4 = "Skills/Animation/Caída del Dios"
CLIP_FOLDER = {
    "h1_lanzar": H1, "h1_empalar": H1,
    "h2_paso": H2,
    "h3_punal": H3,
    "h4_caida": H4,
    "a1_lluvia": "Skills/Animation/Lluvia de Tridentes",
    "a2_ejercito": "Skills/Animation/Ejército de Ilusiones",
    "a3_cadena": "Skills/Animation/Cadena del Embustero",
    "a4_yggdrasil": "Skills/Animation/Yggdrasil",
    "a4_dominio": "Skills/Animation/Expansión de Dominio",
    "despertar_activacion": "Skills/Ulti/Animation",
    "h1_empalar_victima": H1, "h3_punal_victima": H3, "h4_caida_victima": H4,
    "a3_cadena_victima": "Skills/Animation/Cadena del Embustero",
    "a4_raices_victima": "Skills/Animation/Yggdrasil",
}
M1 = "Ataques basicos/Animation"
CONTACTOS_M1 = {"combo_1": .115, "combo_2": .12, "combo_3": .135, "combo_4": .155, "combo_4_arriba": .15,
                "daga_combo_1": .094, "daga_combo_2": .098, "daga_combo_3": .11, "daga_combo_4": .127, "daga_combo_4_arriba": .123}
for _n in CONTACTOS_M1:
    CLIP_FOLDER[_n] = M1
LOOP_CLIPS = set()

# Guardia del Dios del Engaño: elegante, de perfil, tridente bajo apuntando al rival, mano libre abierta
GT_GUARD = P(la=(0, 0, 0), lap=(0, 0, 0),
             lb=(5, 20, 0), lbp=(0, 0, -0.3),
             bd=(2, 6, 0), hd=(-4, -22, 0),
             ra=(-44, 4, 20), rap=(0, 0, 0),
             al=(-58, -10, -8), alp=(0, 0, 0),
             it=(0, 0, 0), it_sp=(44, 0, 0),
             rl=(16, 8, 5), rlp=(0, 0, 0),
             ll=(-20, 12, -3), llp=(0, 0, 0))


def g():
    return copy.deepcopy(GT_GUARD)


PLANT = lambda t: list(LEGS)


# ============================================================================= HABILIDAD 1 · Tridente Traicionero
def bake_h1_lanzar():
    L = 0.55
    keys = [
        (0.00, "sp", g()),
        # carga de jabalina: tridente atrás sobre el hombro, mano libre apuntando
        (0.16, "sp", P(la=(-2, 0, 0), lb=(-8, 34, 0), bd=(-4, 14, 0), hd=(-6, -40, 0),
                       ra=(-160, 0, 18), it_sp=(160, 0, 0), al=(-88, 0, -12),
                       rl=(22, 8, 6), ll=(-24, 10, -4), rlp=(0, 0.8, 0), llp=(0, 0.4, 0))),
        # último tirón hacia atrás (anticipación que se lee)
        (0.21, "in", P(la=(-4, 0, 0), lb=(-14, 44, 0), bd=(-6, 18, 0), hd=(-8, -48, 0),
                       ra=(-172, 0, 24), it_sp=(168, 0, 0), al=(-96, 0, -8), rlp=(0, 1.0, 0))),
        # suelta: todo el cuerpo gira y se lanza adelante
        (0.26, "out", P(la=(6, 0, 0), lb=(30, -32, 0), bd=(12, -14, 0), hd=(-12, 18, 0),
                        ra=(-88, 0, 6), it_sp=(96, 0, 0), al=(20, 0, -40),
                        rl=(30, 6, 6), ll=(-36, 8, -5), rlp=(0, 1.5, 0), llp=(0, 0.7, 0))),
        (0.34, "sp", P(lb=(28, -30, 0), hd=(-14, 18, 0))),   # se queda mirando el tiro
        (0.44, "sp", P(lb=(16, -18, 0), ra=(-70, 0, 14), al=(8, 0, -30))),
        (L, "io", g()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


def bake_h1_empalar():
    L = 0.80
    keys = [
        # aparece agachado junto al tridente y lo agarra
        (0.00, "sp", P(la=(4, 0, 0), lb=(22, 10, 0), bd=(6, 4, 0), hd=(-14, -6, 0),
                       ra=(-40, 0, 12), it_sp=(40, 0, 0), al=(-30, 0, -22),
                       rl=(28, 6, 6), ll=(-30, 8, -5), rlp=(0, 1.8, 0), llp=(0, 1.4, 0))),
        (0.07, "in", P(lb=(16, 24, 0), hd=(-12, -16, 0), ra=(-18, 0, 22), it_sp=(18, 0, 0), al=(-40, 0, -18))),
        # estocada al pecho
        (0.12, "out", P(la=(8, 0, 0), lb=(34, -18, 0), bd=(10, -8, 0), hd=(-14, 12, 0),
                        ra=(-90, 0, 6), it_sp=(90, 0, 0), al=(16, 0, -48),
                        rl=(30, 6, 6), ll=(-36, 8, -5), rlp=(0, 1.4, 0), llp=(0, 0.8, 0))),
        # lo levanta clavado en las puntas
        (0.36, "io", P(la=(-4, 0, 0), lb=(-12, -6, 0), bd=(-6, -4, 0), hd=(-24, 6, 0),
                       ra=(-158, 0, 10), it_sp=(116, 0, 0), al=(22, 0, -62),
                       rl=(14, 6, 6), ll=(-18, 8, -5), rlp=(0, 0.3, 0), llp=(0, 0.3, 0))),
        (0.52, "in", P(lb=(-18, -14, 0), bd=(-8, -6, 0), ra=(-170, 0, 12), hd=(-30, 10, 0))),
        # lo arroja al piso de un latigazo
        (0.58, "out", P(la=(8, 0, 0), lb=(36, 26, 0), bd=(12, 12, 0), hd=(-6, -20, 0),
                        ra=(-44, 0, 24), it_sp=(66, 0, 0), al=(-6, 0, -46),
                        rl=(30, 8, 6), ll=(-34, 10, -5), rlp=(0, 2.0, 0), llp=(0, 1.2, 0))),
        (0.66, "sp", P(lb=(34, 24, 0), rlp=(0, 1.9, 0))),   # aguanta el impacto
        (L, "io", g()),
    ]
    def extra(t, p):
        if 0.36 <= t <= 0.52:
            add(p, "right_arm", "rot", (shake(t, 2.0), 0, shake(t, 1.2, 1)))
    return bake(Timeline(keys), L, False, PLANT, extra)


# ============================================================================= HABILIDAD 2 · Paso Fantasma
def bake_h2_paso():
    L = 0.78
    keys = [
        (0.00, "sp", g()),
        (0.05, "sp", P(lb=(6, -20, 0), ra=(-16, -10, -36), it_sp=(150, 0, 0), hd=(-10, 16, 0))),
        # se agacha para salir disparado (la ilusión se queda en esta pose)
        (0.10, "sp", P(la=(8, 0, 0), lb=(30, 6, 0), bd=(8, 2, 0), hd=(-22, -4, 0),
                       ra=(24, 0, 22), it_sp=(-20, 0, 0), al=(30, 0, -20),
                       rl=(34, 6, 6), ll=(-28, 8, -5), rlp=(0, 2.2, 0), llp=(0, 1.8, 0))),
        (0.36, "sp", P(lb=(26, 6, 0), ra=(28, 0, 24), al=(34, 0, -22))),
        # reaparece por la espalda: carga la estocada
        (0.42, "out", P(la=(0, 0, 0), lb=(4, 34, 0), bd=(2, 14, 0), hd=(-6, -36, 0),
                        ra=(-30, 0, 26), it_sp=(30, 0, 0), al=(-70, 0, -14),
                        rl=(18, 8, 6), ll=(-22, 10, -4), rlp=(0, 0.8, 0), llp=(0, 0.6, 0))),
        (0.46, "in", P(lb=(0, 42, 0), bd=(0, 18, 0), hd=(-6, -42, 0), ra=(-22, 0, 32), it_sp=(22, 0, 0), al=(-78, 0, -10))),
        # estocada
        (0.50, "out", P(la=(8, 0, 0), lb=(34, -22, 0), bd=(12, -10, 0), hd=(-12, 14, 0),
                        ra=(-92, 0, 4), it_sp=(92, 0, 0), al=(20, 0, -46),
                        rl=(34, 6, 6), ll=(-40, 8, -5), rlp=(0, 1.7, 0), llp=(0, 0.9, 0))),
        (0.57, "sp", P(lb=(32, -20, 0))),   # aguanta la estocada
        (0.66, "sp", P(lb=(22, -12, 0), ra=(-86, 0, 8))),
        (L, "io", g()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


# ============================================================================= HABILIDAD 3 · Puñal en la Espalda
def bake_h3_punal():
    L = 1.45
    stab_up = dict(ra=(-168, 0, 10), it_sp=(190, 0, 0), lb=(4, 6, 0), hd=(-14, 0, 0))
    stab_dn = dict(ra=(-98, 0, 8), it_sp=(190, 0, 0), lb=(22, -4, 0), hd=(6, 0, 0))
    keys = [
        (0.00, "sp", g()),
        # saca el puñal de la cadera
        (0.07, "sp", P(lb=(6, -24, 0), bd=(2, -10, 0), hd=(-10, 18, 0),
                       ra=(-16, -10, -38), it_sp=(150, 0, 0), al=(-40, 0, -24))),
        # se lanza a agarrarlo (esta es la ilusión que se rompe)
        (0.18, "out", P(la=(6, 0, 0), lb=(24, 0, 0), bd=(6, 0, 0), hd=(-12, 0, 0),
                        ra=(-30, 0, 18), it_sp=(30, 0, 0), al=(-96, 0, -6),
                        rl=(30, 6, 6), ll=(-34, 8, -5), rlp=(0, 1.2, 0), llp=(0, 0.8, 0))),
        # el verdadero, por la espalda: lo sujeta del hombro y levanta el tridente
        (0.30, "out", P(la=(2, 0, 0), bd=(4, 0, 0), al=(-82, 0, -8),
                        rl=(20, 6, 6), ll=(-24, 8, -5), rlp=(0, 1.0, 0), llp=(0, 0.6, 0), **stab_up)),
        (0.44, "sp", P(**stab_up)),
        (0.50, "out", P(**stab_dn)),
        (0.62, "sp", P(**stab_up)),
        (0.70, "out", P(**stab_dn)),
        (0.82, "sp", P(**stab_up)),
        (0.90, "out", P(**dict(stab_dn, lb=(28, -6, 0), rlp=(0, 1.6, 0)))),
        # suelta y patada
        (1.04, "sp", P(la=(-4, 0, 0), lb=(-10, 8, 0), bd=(-4, 4, 0), hd=(-6, -6, 0),
                       ra=(-40, 0, 26), it_sp=(40, 0, 0), al=(-20, 0, -40),
                       rl=(18, 8, 6), ll=(10, 8, -5), rlp=(0, 0.6, 0), llp=(0, 1.2, 0))),
        (1.14, "out", P(la=(-10, 0, 0), lb=(-18, 6, 0), bd=(-6, 4, 0), hd=(4, -6, 0),
                        al=(-10, 0, -60), ll=(-92, 6, -4), llp=(0, 0.4, 0))),
        (1.26, "sp", P(ll=(-70, 6, -4))),
        (L, "io", g()),
    ]
    planted = lambda t: ["right_leg"] if 1.0 <= t <= 1.36 else list(LEGS)
    return bake(Timeline(keys), L, False, planted)


# ============================================================================= HABILIDAD 4 · Caída del Dios
def bake_h4_caida():
    L = 1.60
    keys = [
        (0.00, "sp", g()),
        (0.12, "sp", P(la=(6, 0, 0), lb=(26, 10, 0), bd=(8, 4, 0), hd=(-18, -6, 0),
                       ra=(-10, 0, 20), it_sp=(30, 0, 0), al=(20, 0, -24),
                       rl=(30, 6, 6), ll=(-30, 8, -5), rlp=(0, 2.0, 0), llp=(0, 1.6, 0))),
        # gancho al cielo con el tridente
        (0.22, "out", P(la=(-6, 0, 0), lb=(-14, -10, 0), bd=(-6, -4, 0), hd=(-30, 6, 0),
                        ra=(-176, 0, 10), it_sp=(86, 0, 0), al=(-10, 0, -50),
                        rl=(10, 6, 6), ll=(-14, 8, -5), rlp=(0, 0.2, 0), llp=(0, 0.2, 0))),
        # en el aire: tres tajos girando
        (0.42, "sp", P(la=(0, 0, 0), lb=(8, 54, 0), bd=(4, 20, 0), hd=(-10, -34, 0),
                       ra=(-100, 0, 76), it_sp=(90, 0, 0), al=(-40, 0, -40),
                       rl=(40, 0, 8), ll=(-10, 0, -8), rlp=(0, 1.6, 0), llp=(0, 2.0, 0))),
        (0.52, "out", P(lb=(14, -52, 0), bd=(8, -20, 0), hd=(-10, 30, 0), ra=(-80, 0, -20), al=(-30, 0, -70))),
        (0.66, "sp", P(lb=(8, 52, 0), bd=(4, 18, 0), ra=(-110, 0, 80))),
        (0.76, "out", P(lb=(16, -54, 0), bd=(8, -20, 0), ra=(-76, 0, -24))),
        (0.88, "sp", P(lb=(6, 50, 0), ra=(-108, 0, 78))),
        (0.96, "out", P(lb=(18, -56, 0), ra=(-80, 0, -20))),
        # sobre la cabeza y picada
        (1.08, "sp", P(la=(-6, 0, 0), lb=(-16, 0, 0), bd=(-6, 0, 0), hd=(-24, 0, 0),
                       ra=(-176, 0, 6), it_sp=(160, 0, 0), al=(-170, 0, -8),
                       rl=(30, 0, 6), ll=(-30, 0, -6), rlp=(0, 1.6, 0), llp=(0, 1.6, 0))),
        (1.15, "in", P(lb=(-22, 0, 0), bd=(-10, 0, 0), hd=(-30, 0, 0), ra=(-180, 0, 4), al=(-176, 0, -6))),
        (1.22, "out", P(la=(12, 0, 0), lb=(46, 0, 0), bd=(12, 0, 0), hd=(-32, 0, 0),
                        ra=(-64, 0, 8), it_sp=(160, 0, 0), al=(-56, 0, -16),
                        rl=(40, 6, 8), ll=(-40, 8, -8), rlp=(0, 3.0, 0), llp=(0, 3.0, 0))),
        (1.32, "sp", P(lb=(44, 0, 0), rlp=(0, 2.9, 0), llp=(0, 2.9, 0))),   # aguanta la caída
        (1.44, "sp", P(lb=(34, 0, 0), hd=(-24, 0, 0), rlp=(0, 2.0, 0), llp=(0, 2.0, 0))),
        (L, "io", g()),
    ]
    planted = lambda t: list(LEGS) if t <= 0.24 or t >= 1.2 else []
    return bake(Timeline(keys), L, False, planted, free_air=True)


# ============================================================================= DESPERTAR
def bake_a1_lluvia():
    L = 1.50
    keys = [
        (0.00, "sp", g()),
        # alza el tridente y con la otra mano ordena a las ilusiones
        (0.22, "sp", P(la=(-2, 0, 0), lb=(-6, 8, 0), bd=(-2, 4, 0), hd=(-18, -10, 0),
                       ra=(-176, 0, 8), it_sp=(86, 0, 0), al=(-104, 0, -34),
                       rl=(16, 8, 6), ll=(-20, 10, -4))),
        (0.50, "sp", P(lb=(-10, 18, 0), hd=(-22, -18, 0), al=(-100, 0, -58))),   # barre el cielo con la mano
        (0.80, "io", P(lb=(-8, -6, 0), hd=(-22, 4, 0), al=(-112, 0, -22))),
        # lanzamiento final del verdadero
        (0.96, "sp", P(la=(-2, 0, 0), lb=(-10, 34, 0), bd=(-4, 14, 0), hd=(-8, -40, 0),
                       ra=(-160, 0, 18), it_sp=(160, 0, 0), al=(-86, 0, -12),
                       rl=(22, 8, 6), ll=(-24, 10, -4), rlp=(0, 0.8, 0), llp=(0, 0.4, 0))),
        (1.03, "in", P(lb=(-14, 44, 0), bd=(-6, 18, 0), hd=(-8, -48, 0), ra=(-172, 0, 24), it_sp=(168, 0, 0))),
        (1.08, "out", P(la=(6, 0, 0), lb=(30, -32, 0), bd=(12, -14, 0), hd=(-12, 18, 0),
                        ra=(-88, 0, 6), it_sp=(96, 0, 0), al=(20, 0, -40),
                        rl=(30, 6, 6), ll=(-36, 8, -5), rlp=(0, 1.5, 0), llp=(0, 0.7, 0))),
        (1.16, "sp", P(lb=(28, -30, 0))),
        (1.28, "sp", P(lb=(18, -18, 0), ra=(-72, 0, 14))),
        (L, "io", g()),
    ]
    def extra(t, p):
        if 0.22 <= t <= 0.9:
            add(p, "right_arm", "rot", (shake(t, 1.4), 0, 0))
            add(p, "left_arm", "rot", (shake(t, 1.8, 2), 0, shake(t, 1.2, 3)))
    return bake(Timeline(keys), L, False, PLANT, extra)


def bake_a2_ejercito():
    L = 1.05
    keys = [
        (0.00, "sp", g()),
        (0.20, "sp", P(la=(4, 0, 0), lb=(16, 0, 0), bd=(6, 0, 0), hd=(6, 0, 0),
                       ra=(-30, 0, 12), it_sp=(40, 0, 0), al=(-40, 0, 20),
                       rl=(20, 6, 6), ll=(-22, 8, -5), rlp=(0, 1.2, 0), llp=(0, 1.0, 0))),
        # abre los brazos: salen las copias
        (0.32, "out", P(la=(-6, 0, 0), lb=(-14, 0, 0), bd=(-6, 0, 0), hd=(-22, 0, 0),
                        ra=(-110, 0, 82), it_sp=(110, 0, 0), al=(-110, 0, -82),
                        rl=(14, 8, 8), ll=(-18, 10, -8), rlp=(0, 0.2, 0), llp=(0, 0.2, 0))),
        (0.62, "sp", P(lb=(-12, 0, 0), ra=(-112, 0, 84), al=(-112, 0, -84))),
        (0.68, "in", P(lb=(-10, -18, 0), hd=(-18, 16, 0), al=(-60, 0, 30), ra=(-120, 0, 70))),
        # apunta: ¡a por ellos!
        (0.74, "out", P(la=(4, 0, 0), lb=(16, 30, 0), bd=(6, 12, 0), hd=(-10, -34, 0),
                        ra=(-30, 0, 34), it_sp=(30, 0, 0), al=(-94, 0, -2),
                        rl=(24, 8, 6), ll=(-30, 10, -4), rlp=(0, 1.2, 0), llp=(0, 0.6, 0))),
        (0.86, "sp", P(lb=(14, 28, 0), al=(-92, 0, -2))),
        (L, "io", g()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


def bake_a3_cadena():
    L = 1.70
    keys = [
        (0.00, "sp", g()),
        (0.10, "in", P(lb=(-6, -22, 0), bd=(-2, -8, 0), hd=(-10, 12, 0), al=(-40, 0, 34))),
        # dispara la cadena con la mano libre
        (0.16, "out", P(la=(2, 0, 0), lb=(14, 30, 0), bd=(4, 12, 0), hd=(-6, -34, 0),
                        ra=(-20, 0, 24), it_sp=(30, 0, 0), al=(-96, 0, -4),
                        rl=(22, 8, 6), ll=(-28, 10, -4), rlp=(0, 1.0, 0), llp=(0, 0.6, 0))),
        (0.30, "sp", P(al=(-94, 0, -4))),
        # tira de la cadena
        (0.42, "out", P(la=(-10, 0, 0), lb=(-20, 36, 0), bd=(-8, 14, 0), hd=(-2, -32, 0),
                        al=(-18, 0, -30), rl=(8, 8, 6), ll=(-40, 10, -4), rlp=(0, 1.6, 0), llp=(0, 0.2, 0))),
        (0.86, "sp", P(lb=(-10, 26, 0), al=(-40, 0, -20))),
        # golpecito en la frente
        (1.00, "out", P(la=(2, 0, 0), lb=(8, 10, 0), bd=(2, 4, 0), hd=(4, -10, 0),
                        ra=(-14, 0, 18), it_sp=(24, 0, 0), al=(-118, 0, -4),
                        rl=(16, 8, 6), ll=(-20, 10, -4), rlp=(0, 0.4, 0), llp=(0, 0.4, 0))),
        (1.12, "sp", P(al=(-116, 0, -4))),
        # reverencia burlona mientras estalla
        (1.32, "out", P(la=(10, 0, 0), lb=(42, 0, 0), bd=(12, 0, 0), hd=(12, 0, 0),
                        ra=(-30, 0, 40), it_sp=(40, 0, 0), al=(30, 0, -50),
                        rl=(10, 8, 6), ll=(-14, 10, -4), rlp=(0, 0.6, 0), llp=(0, 0.6, 0))),
        (1.50, "sp", P(lb=(30, 0, 0))),
        (L, "io", g()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


def bake_a4_yggdrasil():
    L = 2.60
    keys = [
        (0.00, "sp", g()),
        # alza el tridente con las dos manos
        (0.40, "sp", P(la=(-4, 0, 0), lb=(-14, 0, 0), bd=(-6, 0, 0), hd=(-30, 0, 0),
                       ra=(-174, 0, 4), it_sp=(160, 0, 0), al=(-170, 0, -6),
                       rl=(16, 6, 8), ll=(-18, 8, -8), rlp=(0, 0.2, 0), llp=(0, 0.2, 0))),
        (0.80, "io", P(lb=(-16, 0, 0), hd=(-34, 0, 0))),
        (0.88, "in", P(la=(-6, 0, 0), lb=(-22, 0, 0), bd=(-10, 0, 0), hd=(-36, 0, 0), rlp=(0, -0.2, 0), llp=(0, -0.2, 0))),
        # lo clava en el suelo
        (0.94, "out", P(la=(12, 0, 0), lb=(46, 0, 0), bd=(12, 0, 0), hd=(-28, 0, 0),
                        ra=(-58, 0, 6), it_sp=(160, 0, 0), al=(-58, 0, -6),
                        rl=(40, 6, 8), ll=(-40, 8, -8), rlp=(0, 3.0, 0), llp=(0, 3.0, 0))),
        (1.04, "sp", P(lb=(44, 0, 0), rlp=(0, 2.9, 0), llp=(0, 2.9, 0))),
        (1.60, "sp", P(lb=(38, 0, 0), hd=(-30, 0, 0))),
        # se levanta y abre los brazos: el árbol aplasta
        (1.84, "out", P(la=(-6, 0, 0), lb=(-18, 0, 0), bd=(-6, 0, 0), hd=(-34, 0, 0),
                        ra=(-150, 0, 70), it_sp=(60, 0, 0), al=(-150, 0, -70),
                        rl=(14, 8, 8), ll=(-18, 10, -8), rlp=(0, 0.2, 0), llp=(0, 0.2, 0))),
        (2.25, "sp", P(lb=(-16, 0, 0), ra=(-148, 0, 72), al=(-148, 0, -72))),
        (L, "io", g()),
    ]
    def extra(t, p):
        if 0.94 <= t <= 1.6:
            k = (t - 0.94) / 0.66
            add(p, "low_body", "rot", (shake(t, 1.2 * k), 0, 0))
            add(p, "head", "rot", (shake(t, 1.6 * k, 1), shake(t, 1.0 * k, 2), 0))
    return bake(Timeline(keys), L, False, PLANT, extra)


# ============================================================================= DESPERTAR 4 · Expansión de Dominio
# 0.00 guardia · 0.30 sello de manos frente al pecho (vibra) · 0.95 guante al cielo, cabeza atrás
# 1.60 la cúpula se cierra: brazos abiertos de par en par · 2.20 vuelve a la guardia (ver gtDominio.js: T_SELLO, T_ALZA, T_CIERRA, DUR)
def bake_a4_dominio():
    L = 2.2
    sello = dict(la=(0, 0, 0), lb=(8, 0, 0), bd=(4, 0, 0), hd=(12, 0, 0),
                 ra=(-78, 0, -30), rap=(0, 0.3, -0.6), al=(-78, 0, 30), alp=(0, 0.3, -0.6),
                 rl=(4, 0, 4), ll=(-4, 0, -4), rlp=(0, 0.6, 0), llp=(0, 0.6, 0), it_sp=(0, 0, 0))
    keys = [
        (0.00, "sp", g()),
        (0.14, "in", P(lb=(-4, 10, 0), bd=(-2, 6, 0), hd=(-6, -6, 0), ra=(-30, 0, 34), al=(-30, 0, -34), rap=(0, 0, 0), alp=(0, 0, 0))),
        (0.30, "out", P(**sello)),
        (0.78, "io", P(**dict(sello, lb=(10, 0, 0), hd=(16, 0, 0)))),
        (0.95, "out", P(la=(-4, 0, 0), lb=(-14, 0, 0), bd=(-6, 0, 0), hd=(-30, 0, 0),
                        ra=(-176, 0, -6), rap=(0, 0.4, 0), it_sp=(-90, 0, 0), al=(-40, 0, -58), alp=(0, 0, 0),
                        rl=(10, 0, 6), ll=(-10, 0, -6), rlp=(0, 0.2, 0), llp=(0, 0.2, 0))),
        (1.45, "io", P(lb=(-18, 0, 0), hd=(-34, 0, 0), ra=(-178, 0, -4), al=(-46, 0, -62))),
        (1.60, "out", P(la=(0, 0, 0), lb=(-6, 0, 0), bd=(-2, 0, 0), hd=(-14, 0, 0),
                        ra=(-96, 0, 74), rap=(0, 0, 0), it_sp=(96, 0, 0), al=(-96, 0, -74),
                        rl=(14, 0, 12), ll=(-14, 0, -12), rlp=(0, 1.0, 0), llp=(0, 1.0, 0))),
        (1.92, "io", P(lb=(-4, 0, 0), ra=(-90, 0, 70), al=(-90, 0, -70), rlp=(0, 0.5, 0), llp=(0, 0.5, 0))),
        (L, "io", g()),
    ]
    def extra(t, p):
        if 0.30 <= t <= 0.92:   # energía contenida en el sello
            k = min(1.0, (t - 0.30) / 0.2) * min(1.0, (0.92 - t) / 0.1)
            add(p, "right_arm", "rot", (shake(t, 1.4 * k), 0, shake(t, 0.8 * k, 1)))
            add(p, "left_arm", "rot", (shake(t, 1.4 * k, 2), 0, shake(t, 0.8 * k, 3)))
            add(p, "body", "rot", (shake(t, 0.6 * k, 4), 0, 0))
        if 0.95 <= t <= 1.55:
            add(p, "right_arm", "rot", (shake(t, 1.0, 5), 0, 0))
    return bake(Timeline(keys), L, False, PLANT, extra)


def bake_despertar_activacion():
    L = 2.80
    keys = [
        (0.00, "sp", g()),
        # tridente vertical delante, cabeza baja, mano al pecho
        (0.32, "sp", P(la=(2, 0, 0), lb=(8, 0, 0), bd=(4, 0, 0), hd=(22, 0, 0),
                       ra=(-78, 0, 4), it_sp=(-12, 0, 0), al=(-62, 0, 30),
                       rl=(16, 6, 6), ll=(-18, 8, -5), rlp=(0, 0.6, 0), llp=(0, 0.6, 0))),
        (1.10, "io", P(lb=(12, 0, 0), hd=(26, 0, 0), rlp=(0, 1.2, 0), llp=(0, 1.2, 0))),
        (1.24, "in", P(la=(4, 0, 0), lb=(16, 0, 0), hd=(30, 0, 0), rlp=(0, 1.6, 0), llp=(0, 1.6, 0))),
        # estalla: tridente al cielo, cabeza atrás, brazo abierto
        (1.36, "out", P(la=(-6, 0, 0), lb=(-18, 0, 0), bd=(-8, 0, 0), hd=(-40, 0, 0),
                        ra=(-176, 0, 14), it_sp=(86, 0, 0), al=(-40, 0, -96),
                        rl=(12, 6, 12), ll=(-14, 8, -12), rlp=(0, 0.3, 0), llp=(0, 0.3, 0))),
        (2.10, "io", P(lb=(-16, 0, 0), hd=(-38, 0, 0), al=(-44, 0, -98))),
        (2.40, "out", P(la=(2, 0, 0), lb=(14, 14, 0), bd=(4, 6, 0), hd=(0, -14, 0),
                        ra=(-30, 0, 20), it_sp=(30, 0, 0), al=(-60, 0, -20))),
        (L, "io", g()),
    ]
    def extra(t, p):
        if 0.32 <= t <= 1.24:
            k = (t - 0.32) / 0.92
            add(p, "head", "rot", (shake(t, 1.4 * k), shake(t, 1.0 * k, 1), 0))
            add(p, "right_arm", "rot", (shake(t, 1.6 * k, 3), 0, shake(t, 1.2 * k, 4)))
        if 1.36 <= t <= 2.1:
            add(p, "head", "rot", (shake(t, 2.0, 5), shake(t, 1.2, 6), 0))
            add(p, "left_arm", "rot", (shake(t, 2.0, 7), 0, shake(t, 1.6, 8)))
    return bake(Timeline(keys), L, False, PLANT, extra)


# ============================================================================= M1 · TRIDENTE (rehecho, ritmo Battlegrounds)
# Golpes: 1 barrido, 2 estocada, 3 palma mágica, 4 golpe de arriba abajo, 4 arriba = estocada al cielo.
def bake_combo1():
    # Jab del guante: el puño sale recto, los dedos del guante al frente
    L = 0.36
    keys = [
        (0.00, "sp", g()),
        (0.05, "sp", P(lb=(8, 30, 0), bd=(4, 14, 0), hd=(-8, -30, 0),
                       ra=(-52, 8, 30), it_sp=(52, 0, 0), al=(-78, -10, -14), rl=(20, 6, 6), ll=(-20, 10, -4))),
        (0.11, "out", P(la=(8, 0, 0), lb=(14, -34, 0), bd=(6, -20, 0), hd=(-10, 30, 0),
                        ra=(-92, -16, -8), rap=(0, 0.2, -1.8), it_sp=(92, 0, 0), al=(-70, 0, -24),
                        rl=(-24, -6, 6), ll=(26, -4, -4), rlp=(0, 0.8, 0))),
        (0.20, "sp", P(lb=(10, -26, 0), ra=(-86, -10, -6), rap=(0, 0.1, -0.8), hd=(-8, 24, 0))),
        (L, "io", g()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


def bake_combo2():
    # Directo: giro de cadera completo, el guante embiste con todo el hombro
    L = 0.38
    keys = [
        (0.00, "sp", g()),
        (0.06, "sp", P(lb=(-2, 40, 0), bd=(-2, 18, 0), hd=(-6, -38, 0),
                       ra=(-40, 0, 36), it_sp=(40, 0, 0), al=(-84, -6, -10), rl=(20, 6, 6), ll=(-16, 10, -4))),
        (0.12, "out", P(la=(10, 0, 0), lb=(24, -36, 0), bd=(10, -22, 0), hd=(-14, 30, 0),
                        ra=(-94, -6, 0), rap=(0, 0.4, -2.2), it_sp=(94, 0, 0), al=(10, 0, -44),
                        rl=(30, 6, 6), ll=(-40, 8, -5), llp=(0, 0.9, 0))),
        (0.23, "sp", P(lb=(18, -26, 0), ra=(-88, -4, 4), rap=(0, 0.2, -1.0))),
        (L, "io", g()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


def bake_combo3():
    # Gancho: el guante entra de costado, en arco
    L = 0.42
    keys = [
        (0.00, "sp", g()),
        (0.065, "sp", P(lb=(8, 38, 0), bd=(4, 18, 0), hd=(-8, -32, 0),
                        ra=(-80, 70, 40), it_sp=(80, 0, 0), al=(-70, -10, -10),
                        rl=(-14, 0, 5), ll=(18, 0, -4))),
        (0.135, "out", P(la=(10, 0, 0), lb=(16, -44, 0), bd=(6, -26, 0), hd=(-12, 34, 0),
                         ra=(-88, -30, 14), rap=(0, 0.2, -1.4), it_sp=(88, 0, 0), al=(-40, 0, -30),
                         rl=(28, 4, 5), ll=(-32, 8, -4), llp=(0, 0.9, 0))),
        (0.25, "sp", P(lb=(12, -32, 0), ra=(-84, -14, 10))),
        (L, "io", g()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


def bake_combo4():
    # Martillazo: el guante cae desde arriba con todo el cuerpo y suelta una onda
    L = 0.56
    keys = [
        (0.00, "sp", g()),
        (0.085, "sp", P(la=(-4, 0, 0), lb=(-16, 10, 0), bd=(-6, 4, 0), hd=(-26, -8, 0),
                        ra=(-176, 0, 12), it_sp=(176, 0, 0), al=(-120, 0, -24),
                        rl=(14, 6, 6), ll=(-10, 8, -4), llp=(0, 0.8, 0))),
        (0.155, "out", P(la=(12, 0, 0), lb=(40, -6, 0), bd=(12, -2, 0), hd=(-30, 4, 0),
                         ra=(-62, 0, 8), it_sp=(62, 0, 0), al=(-40, 0, -40),
                         rl=(34, 6, 8), ll=(-44, 8, -6), rlp=(0, 1.8, 0), llp=(0, 1.2, 0))),
        (0.30, "sp", P(lb=(36, -4, 0), ra=(-58, 0, 10), hd=(-26, 4, 0))),
        (0.42, "io", P(la=(4, 0, 0), lb=(14, 10, 0), ra=(-40, 0, 14), it_sp=(40, 0, 0), rlp=(0, 0.6, 0), llp=(0, 0.4, 0))),
        (L, "io", g()),
    ]
    def extra(t, p):
        if 0.155 <= t <= 0.26:
            add(p, "right_arm", "rot", (shake(t, 2.0), 0, shake(t, 1.0, 1)))
    return bake(Timeline(keys), L, False, PLANT, extra)


def bake_combo4_arriba():
    # Gancho ascendente: puño desde abajo hacia el cielo
    L = 0.56
    keys = [
        (0.00, "sp", g()),
        (0.08, "sp", P(la=(8, 0, 0), lb=(28, 10, 0), bd=(8, 4, 0), hd=(-20, -6, 0),
                       ra=(-14, 0, 22), it_sp=(14, 0, 0), al=(16, 0, -26),
                       rl=(32, 6, 6), ll=(-30, 8, -5), rlp=(0, 2.2, 0), llp=(0, 1.8, 0))),
        (0.15, "out", P(la=(-6, 0, 0), lb=(-18, -8, 0), bd=(-6, -4, 0), hd=(-34, 6, 0),
                        ra=(-174, 0, 8), it_sp=(174, 0, 0), al=(-20, 0, -56),
                        rl=(8, 6, 6), ll=(-16, 8, -5), rlp=(0, 0.1, 0), llp=(0, 0.6, 0))),
        (0.30, "sp", P(lb=(-12, -6, 0), ra=(-168, 0, 10), hd=(-28, 4, 0))),
        (L, "io", g()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


# ============================================================================= M1 · PUÑAL (más rápido y corto)
# Agarre normal, punta al frente. Golpes: 1 tajo, 2 revés, 3 estocada, 4 estocada con estirada, 4 arriba = tajo ascendente.
def bake_daga_combo1():
    L = 0.31
    keys = [
        (0.00, "sp", g()),
        (0.045, "sp", P(lb=(10, 34, 0), bd=(4, 16, 0), hd=(-8, -32, 0),
                        ra=(-64, 6, 62), it_sp=(62, 0, 0), al=(-50, 0, -20), rl=(20, 6, 6), ll=(-20, 10, -4))),
        (0.094, "out", P(la=(8, 0, 0), lb=(18, -36, 0), bd=(6, -20, 0), hd=(-12, 34, 0),
                         ra=(-86, -20, -30), it_sp=(86, 0, 0), al=(-30, 0, -46),
                         rl=(-22, -6, 6), ll=(26, -4, -4), rlp=(0, 0.8, 0))),
        (0.18, "sp", P(lb=(14, -28, 0), ra=(-80, -14, -24))),
        (L, "io", g()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


def bake_daga_combo2():
    L = 0.31
    keys = [
        (0.00, "sp", g()),
        (0.045, "sp", P(lb=(10, -36, 0), bd=(4, -18, 0), hd=(-8, 34, 0),
                        ra=(-96, -10, -46), it_sp=(96, 0, 0), al=(-30, 0, -40), rl=(-16, 0, 5), ll=(20, 0, -4))),
        (0.098, "out", P(la=(8, 0, 0), lb=(16, 40, 0), bd=(6, 22, 0), hd=(-12, -36, 0),
                         ra=(-80, 14, 72), it_sp=(80, 0, 0), al=(-60, 0, -14),
                         rl=(26, 4, 5), ll=(-28, 8, -4), llp=(0, 0.8, 0))),
        (0.19, "sp", P(lb=(12, 30, 0), ra=(-74, 10, 64))),
        (L, "io", g()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


def bake_daga_combo3():
    L = 0.34
    keys = [
        (0.00, "sp", g()),
        (0.05, "sp", P(lb=(0, 30, 0), bd=(0, 14, 0), hd=(-6, -30, 0),
                       ra=(-26, 0, 24), it_sp=(26, 0, 0), al=(-84, 0, -8), rl=(20, 6, 6), ll=(-16, 10, -4))),
        (0.11, "out", P(la=(10, 0, 0), lb=(26, -22, 0), bd=(8, -12, 0), hd=(-16, 20, 0),
                        ra=(-96, 0, 0), rap=(0, 0.4, -1.8), it_sp=(96, 0, 0), al=(26, 0, -46),
                        rl=(30, 6, 6), ll=(-42, 8, -5), llp=(0, 0.9, 0))),
        (0.20, "sp", P(lb=(20, -16, 0), rap=(0, 0.2, -0.9))),
        (L, "io", g()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


def bake_daga_combo4():
    L = 0.46
    keys = [
        (0.00, "sp", g()),
        # se agacha muy bajo, puñal escondido detrás
        (0.07, "sp", P(la=(10, 0, 0), lb=(30, 26, 0), bd=(8, 12, 0), hd=(-22, -24, 0),
                       ra=(10, 0, 30), it_sp=(-10, 0, 0), al=(-60, 0, -20),
                       rl=(36, 6, 6), ll=(-30, 8, -5), rlp=(0, 2.4, 0), llp=(0, 2.0, 0))),
        # estocada estirándose todo el cuerpo
        (0.127, "out", P(la=(14, 0, 0), lb=(36, -18, 0), bd=(10, -10, 0), hd=(-26, 16, 0),
                         ra=(-98, 0, 0), rap=(0, 0.5, -2.0), it_sp=(98, 0, 0), al=(40, 0, -56),
                         rl=(44, 6, 8), ll=(-56, 8, -6), rlp=(0, 1.6, 0), llp=(0, 1.4, 0))),
        (0.26, "sp", P(lb=(32, -14, 0), ra=(-94, 0, 2), rap=(0, 0.3, -1.4))),
        (0.36, "io", P(la=(4, 0, 0), lb=(12, 10, 0), rap=(0, 0, 0), rlp=(0, 0.6, 0), llp=(0, 0.4, 0))),
        (L, "io", g()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


def bake_daga_combo4_arriba():
    L = 0.46
    keys = [
        (0.00, "sp", g()),
        (0.07, "sp", P(la=(8, 0, 0), lb=(30, -10, 0), bd=(8, -4, 0), hd=(-20, 8, 0),
                       ra=(-20, 0, -20), it_sp=(40, 0, 0), al=(10, 0, -30),
                       rl=(32, 6, 6), ll=(-30, 8, -5), rlp=(0, 2.2, 0), llp=(0, 1.8, 0))),
        (0.123, "out", P(la=(-8, 0, 0), lb=(-20, 16, 0), bd=(-6, 8, 0), hd=(-34, -10, 0),
                         ra=(-176, 0, 30), it_sp=(110, 0, 0), al=(-20, 0, -60),
                         rl=(6, 6, 6), ll=(-14, 8, -5), rlp=(0, 0.1, 0), llp=(0, 0.5, 0))),
        (0.26, "sp", P(lb=(-14, 12, 0), ra=(-168, 0, 26))),
        (L, "io", g()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


# ============================================================================= VÍCTIMAS (tiempo = tiempo de la habilidad)
VIC = P(la=(0, 0, 0), lb=(2, 0, 0), bd=(0, 0, 0), hd=(0, 0, 0),
        ra=(-10, 0, 10), al=(-10, 0, -10), rl=(6, 0, 4), ll=(-6, 0, -4))
FLOJO = lambda t: []


def v():
    return copy.deepcopy(VIC)


def bake_h1_empalar_victima():
    L = 0.80
    keys = [
        (0.00, "sp", v()),
        # clavado en el pecho: se dobla sobre el tridente
        (0.12, "out", P(la=(14, 0, 0), lb=(34, 0, 0), bd=(12, 0, 0), hd=(20, 0, 0),
                        ra=(-60, 0, 40), al=(-60, 0, -40), rl=(-20, 0, 6), ll=(-10, 0, -6))),
        (0.20, "sp", P(lb=(28, 0, 0), hd=(10, 0, 0), ra=(-80, 0, 30), al=(-80, 0, -30))),
        # levantado: se arquea hacia atrás, brazos y piernas colgando
        (0.40, "io", P(la=(-10, 0, 0), lb=(-24, 0, 0), bd=(-8, 0, 0), hd=(-36, 0, 0),
                       ra=(-30, 0, 50), al=(-30, 0, -50), rl=(14, 0, 8), ll=(24, 0, -8))),
        (0.56, "sp", P(lb=(-28, 6, 0), hd=(-40, 4, 0), ra=(-20, 0, 56), al=(-20, 0, -56))),
        # azotado contra el piso
        (0.64, "out", P(la=(-30, 0, 0), lb=(-30, 0, 0), hd=(-30, 0, 0),
                        ra=(-140, 0, 60), al=(-140, 0, -60), rl=(40, 0, 12), ll=(30, 0, -12))),
        (L, "io", P(la=(-40, 0, 0), lb=(-20, 0, 0), ra=(-120, 0, 50), al=(-120, 0, -50))),
    ]
    def extra(t, p):
        if 0.20 <= t <= 0.56:
            add(p, "right_leg", "rot", (shake(t, 6.0), 0, 0))
            add(p, "left_leg", "rot", (shake(t, 6.0, 1), 0, 0))
            add(p, "head", "rot", (shake(t, 3.0, 2), shake(t, 3.0, 3), 0))
    return bake(Timeline(keys), L, False, FLOJO, extra, free_air=True)


def _apunalado(t0):
    # un golpe por la espalda: se arquea, cabeza atrás, brazos se abren
    return [
        (t0, "out", P(la=(-6, 0, 0), lb=(-26, 0, 0), bd=(-10, 0, 0), hd=(-30, 0, 0),
                      ra=(-50, 0, 54), al=(-50, 0, -54), rlp=(0, 0.8, 0), llp=(0, 0.8, 0))),
        (t0 + 0.09, "sp", P(lb=(-10, 0, 0), bd=(-4, 0, 0), hd=(-10, 0, 0),
                            ra=(-36, 0, 36), al=(-36, 0, -36), rlp=(0, 0.4, 0), llp=(0, 0.4, 0))),
    ]


def bake_h3_punal_victima():
    L = 1.45
    keys = [
        (0.00, "sp", v()),
        # lo agarran por el hombro: sorpresa
        (0.24, "out", P(la=(-4, 0, 0), lb=(-8, 10, 0), hd=(-12, 20, 0),
                        ra=(-30, 0, 30), al=(-40, 0, -24), rlp=(0, 0.4, 0), llp=(0, 0.4, 0))),
        (0.44, "sp", P(lb=(-4, 14, 0), hd=(-6, 26, 0), ra=(-40, 0, 24), al=(-60, 0, -20))),
        *_apunalado(0.50), *_apunalado(0.70), *_apunalado(0.90),
        (1.06, "io", P(la=(4, 0, 0), lb=(10, 0, 0), bd=(4, 0, 0), hd=(14, 0, 0),
                       ra=(-20, 0, 20), al=(-20, 0, -20), rlp=(0, 1.2, 0), llp=(0, 1.2, 0))),
        # la patada en la espalda: sale disparado al frente
        (1.18, "out", P(la=(30, 0, 0), lb=(30, 0, 0), bd=(10, 0, 0), hd=(-30, 0, 0),
                        ra=(40, 0, 50), al=(40, 0, -50), rl=(30, 0, 8), ll=(40, 0, -8), rlp=(0, 0, 0), llp=(0, 0, 0))),
        (L, "io", P(la=(40, 0, 0), lb=(20, 0, 0), hd=(-24, 0, 0), ra=(60, 0, 60), al=(60, 0, -60))),
    ]
    def extra(t, p):
        if 0.50 <= t <= 1.0:
            add(p, "right_arm", "rot", (shake(t, 5.0, 4), 0, shake(t, 4.0, 5)))
            add(p, "left_arm", "rot", (shake(t, 5.0, 6), 0, shake(t, 4.0, 7)))
    return bake(Timeline(keys), L, False, FLOJO, extra, free_air=True)


def bake_h4_caida_victima():
    L = 1.60
    tajo = lambda t0, s: [
        (t0, "out", P(lb=(-10, 30 * s, 14 * s), bd=(-4, 14 * s, 0), hd=(-16, 30 * s, 10 * s),
                      ra=(-80, 0, 70), al=(-80, 0, -70), rl=(30, 0, 10), ll=(10, 0, -10))),
        (t0 + 0.1, "sp", P(lb=(-14, 10 * s, 4 * s), bd=(-4, 4 * s, 0), hd=(-20, 8 * s, 0),
                           ra=(-90, 0, 50), al=(-90, 0, -50))),
    ]
    keys = [
        (0.00, "sp", v()),
        # el gancho: cabeza atrás, cuerpo despega
        (0.22, "out", P(la=(-20, 0, 0), lb=(-30, 0, 0), bd=(-10, 0, 0), hd=(-44, 0, 0),
                        ra=(-140, 0, 40), al=(-140, 0, -40), rl=(30, 0, 8), ll=(20, 0, -8))),
        (0.42, "sp", P(la=(-14, 0, 0), lb=(-20, 0, 0), hd=(-30, 0, 0), ra=(-110, 0, 56), al=(-110, 0, -56),
                       rl=(40, 0, 8), ll=(10, 0, -8))),
        *tajo(0.52, 1), *tajo(0.76, -1), *tajo(0.96, 1),
        # picada: doblado como un saco
        (1.12, "sp", P(la=(20, 0, 0), lb=(30, 0, 0), bd=(10, 0, 0), hd=(20, 0, 0),
                       ra=(-170, 0, 44), al=(-170, 0, -44), rl=(-30, 0, 8), ll=(-20, 0, -8))),
        (1.22, "out", P(la=(-50, 0, 0), lb=(-30, 0, 0), bd=(-10, 0, 0), hd=(-34, 0, 0),
                        ra=(-160, 0, 70), al=(-160, 0, -70), rl=(50, 0, 14), ll=(40, 0, -14))),
        (L, "io", P(la=(-70, 0, 0), lb=(-20, 0, 0), hd=(-20, 0, 0), ra=(-150, 0, 60), al=(-150, 0, -60))),
    ]
    return bake(Timeline(keys), L, False, FLOJO, None, free_air=True)


def bake_a3_cadena_victima():
    L = 1.70
    atado = P(la=(0, 0, 0), lb=(-6, 0, 0), bd=(0, 0, 0), hd=(-10, 0, 0),
              ra=(-4, 0, -6), al=(-4, 0, 6), rl=(2, 0, -2), ll=(-2, 0, 2))
    keys = [
        (0.00, "sp", v()),
        # la cadena lo enrolla: brazos pegados al cuerpo
        (0.20, "out", atado),
        (0.40, "sp", P(lb=(-2, 14, 0), hd=(-4, 24, 0))),
        # la cadena lo arrastra hacia Gato: se va de boca, pies arrastrando
        (0.50, "out", P(la=(20, 0, 0), lb=(24, 0, 0), hd=(-20, 0, 0), rl=(30, 0, -2), ll=(24, 0, 2))),
        (0.86, "sp", P(la=(14, 0, 0), lb=(18, -6, 0), hd=(-16, 0, 0), rl=(36, 0, -2), ll=(30, 0, 2))),
        (0.94, "io", P(la=(4, 0, 0), lb=(4, 0, 0), hd=(-2, 0, 0), rl=(0, 0, -2), ll=(0, 0, 2))),
        # golpecito en la frente
        (1.00, "out", P(lb=(-10, 0, 0), hd=(-34, 0, 0))),
        (1.20, "sp", P(lb=(-6, 0, 0), hd=(-14, 0, 0))),
        # remate: sale volando
        (1.38, "out", P(la=(-40, 0, 0), lb=(-30, 0, 0), hd=(-36, 0, 0),
                        ra=(-120, 0, 60), al=(-120, 0, -60), rl=(40, 0, 12), ll=(30, 0, -12))),
        (L, "io", P(la=(-60, 0, 0), lb=(-24, 0, 0), ra=(-130, 0, 56), al=(-130, 0, -56))),
    ]
    def extra(t, p):
        if 0.20 <= t <= 0.42 or 0.94 <= t <= 1.3:   # forcejea dentro de la cadena
            add(p, "low_body", "rot", (shake(t, 2.0, 1), shake(t, 4.0, 2), 0))
            add(p, "right_leg", "rot", (shake(t, 8.0, 3), 0, 0))
            add(p, "left_leg", "rot", (shake(t, 8.0, 4), 0, 0))
    return bake(Timeline(keys), L, False, FLOJO, extra, free_air=True)


def bake_a4_raices_victima():
    L = 2.60
    keys = [
        (0.00, "sp", v()),
        # las raíces lo atrapan: piernas trabadas, intenta zafarse
        (0.10, "out", P(la=(6, 0, 0), lb=(16, 0, 0), hd=(14, 0, 0), ra=(-40, 0, 40), al=(-40, 0, -40),
                        rl=(10, 0, 10), ll=(-10, 0, -10), rlp=(0, 0.8, 0), llp=(0, 0.8, 0))),
        (0.60, "sp", P(lb=(10, 20, 0), hd=(-10, 30, 0), ra=(-120, 0, 30), al=(-30, 0, -50))),
        (1.10, "sp", P(lb=(10, -20, 0), hd=(-10, -30, 0), ra=(-30, 0, 50), al=(-120, 0, -30))),
        (1.60, "io", P(lb=(-10, 0, 0), hd=(-34, 0, 0), ra=(-150, 0, 30), al=(-150, 0, -30))),
        # aplastado por el árbol
        (1.84, "out", P(la=(30, 0, 0), lb=(40, 0, 0), bd=(14, 0, 0), hd=(30, 0, 0),
                        ra=(-160, 0, 60), al=(-160, 0, -60), rl=(-40, 0, 10), ll=(-40, 0, -10),
                        rlp=(0, 2.4, 0), llp=(0, 2.4, 0))),
        (L, "io", P(la=(40, 0, 0), lb=(30, 0, 0), hd=(20, 0, 0))),
    ]
    def extra(t, p):
        if 0.10 <= t <= 1.80:
            add(p, "low_body", "rot", (shake(t, 3.0, 1), shake(t, 5.0, 2), 0))
            add(p, "right_arm", "rot", (shake(t, 6.0, 3), 0, shake(t, 5.0, 4)))
            add(p, "left_arm", "rot", (shake(t, 6.0, 5), 0, shake(t, 5.0, 6)))
    return bake(Timeline(keys), L, False, FLOJO, extra, free_air=True)


BUILDERS = {
    "h1_lanzar": bake_h1_lanzar,
    "h1_empalar": bake_h1_empalar,
    "h2_paso": bake_h2_paso,
    "h3_punal": bake_h3_punal,
    "h4_caida": bake_h4_caida,
    "a1_lluvia": bake_a1_lluvia,
    "a2_ejercito": bake_a2_ejercito,
    "a3_cadena": bake_a3_cadena,
    "a4_yggdrasil": bake_a4_yggdrasil,
    "a4_dominio": bake_a4_dominio,
    "despertar_activacion": bake_despertar_activacion,
    "combo_1": bake_combo1, "combo_2": bake_combo2, "combo_3": bake_combo3,
    "combo_4": bake_combo4, "combo_4_arriba": bake_combo4_arriba,
    "daga_combo_1": bake_daga_combo1, "daga_combo_2": bake_daga_combo2, "daga_combo_3": bake_daga_combo3,
    "daga_combo_4": bake_daga_combo4, "daga_combo_4_arriba": bake_daga_combo4_arriba,
    "h1_empalar_victima": bake_h1_empalar_victima, "h3_punal_victima": bake_h3_punal_victima,
    "h4_caida_victima": bake_h4_caida_victima, "a3_cadena_victima": bake_a3_cadena_victima,
    "a4_raices_victima": bake_a4_raices_victima,
}


def write_bbmodel(all_frames, mezclar=True):
    data = json.loads((OUT if mezclar and OUT.exists() else TEMPLATE).read_text(encoding="utf-8"))
    viejas = [a for a in data.get("animations", []) if a["name"] not in all_frames] if (mezclar and OUT.exists()) else []
    group_uuid = {gr["name"]: gr["uuid"] for gr in data["groups"]}
    anims = []
    for name, fr in all_frames.items():
        existing = {group_uuid[b]: {"name": b} for b in A.BONES}
        anims.append({
            "uuid": str(uuid.uuid5(uuid.NAMESPACE_URL, "blockstrike/gato_anime/" + name)),
            "name": name, "loop": "loop" if name in LOOP_CLIPS else "once", "override": False,
            "length": round(fr[-1][0], 5), "snapping": 24,
            "selected": False, "group_name": "", "scope": 0, "anim_time_update": "", "blend_weight": "",
            "start_delay": "", "loop_delay": "",
            "animators": A.frames_to_animators(fr, fr[-1][0], existing),
        })
        print(f"  {name:28s} largo={fr[-1][0]:.2f}s")
    data["animations"] = viejas + anims
    data["name"] = "Gato_Anime_Editar"
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("Escrito", OUT)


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
            old = json.loads(dst.read_text(encoding="utf-8"))
            contacts = old.get("contacts", [])
        if name in CONTACTOS_M1:
            contacts = [CONTACTOS_M1[name]]
            bk = BACKUP / f"{name}.json"
            if not bk.exists():
                try:
                    shutil.copy2(dst, bk)
                except OSError as e:
                    print("  (sin respaldo de", name, "-", e, ")")
        clip = m1.compile_clip(editar_a_juego(anim), contacts, custom_gait=False)
        dst.write_text(json.dumps(clip, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"  -> {folder}/{name}.json  len={clip['length']}s")
    for _ in range(5):
        r = subprocess.run([sys.executable, str(TOOLS / "actualizar_personajes.py")])
        if r.returncode == 0:
            break
        time.sleep(1.0)
    print("Listo: animaciones de elGatopro300 actualizadas en el juego.")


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
