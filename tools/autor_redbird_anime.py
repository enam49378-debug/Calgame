# -*- coding: utf-8 -*-
"""
Animaciones ANIME estilo Battlegrounds para Redbird ("Visor Carmesí" / Cíclope).
Reutiliza el motor de spline, suelo, colisión de brazos y exportador de
tools/autor_javi_ulti_anime.py y tools/autor_javi_m1_bg.py.

Clips generados en personajes/redbird/:
  Ataques basicos/Animation/ : combo_1..4, combo_4_arriba, combo_4_abajo
  Skills/Animation/Rayo Óptico/ : habilidad_1_rayo, habilidad_1_finisher, _victima
  Skills/Animation/Rebote Táctico/ : habilidad_2_rebote, habilidad_2_rebote_aereo, habilidad_2_finisher, _victima
  Skills/Animation/Furia del Visor/ : habilidad_3_furia, habilidad_3_furia_combo, _victima, habilidad_3_finisher, _victima
  Skills/Animation/Retroceso Láser/ : habilidad_4_retroceso, habilidad_4_picado, habilidad_4_finisher, _victima

Uso:
  python tools/autor_redbird_anime.py --solo despertar_guadana,despertar_prision --y-importar
      (genera solo esos clips, los mezcla en el .bbmodel sin tocar los demás y los lleva al juego)
  python tools/autor_redbird_anime.py --revisar
  python tools/autor_redbird_anime.py --render <ruta.png> --solo-render
  python tools/autor_redbird_anime.py
  python tools/autor_redbird_anime.py --importar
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
OUT = REPO / "blockbench" / "Redbird" / "Redbird_Anime_Editar.bbmodel"
ANIM_DIR = REPO / "personajes" / "redbird"
BACKUP = REPO / "blockbench" / "Redbird" / "_respaldo_anim"

CLIP_FOLDER = {
    "combo_1": "Ataques basicos/Animation",
    "combo_2": "Ataques basicos/Animation",
    "combo_3": "Ataques basicos/Animation",
    "combo_4": "Ataques basicos/Animation",
    "combo_4_arriba": "Ataques basicos/Animation",
    "combo_4_abajo": "Ataques basicos/Animation",
    "habilidad_1_rayo": "Skills/Animation/Rayo Óptico",
    "habilidad_1_finisher": "Skills/Animation/Rayo Óptico",
    "habilidad_1_finisher_victima": "Skills/Animation/Rayo Óptico",
    "habilidad_2_rebote": "Skills/Animation/Rebote Táctico",
    "habilidad_2_rebote_aereo": "Skills/Animation/Rebote Táctico",
    "habilidad_2_finisher": "Skills/Animation/Rebote Táctico",
    "habilidad_2_finisher_victima": "Skills/Animation/Rebote Táctico",
    "habilidad_3_furia": "Skills/Animation/Furia del Visor",
    "habilidad_3_furia_combo": "Skills/Animation/Furia del Visor",
    "habilidad_3_furia_combo_victima": "Skills/Animation/Furia del Visor",
    "habilidad_3_finisher": "Skills/Animation/Furia del Visor",
    "habilidad_3_finisher_victima": "Skills/Animation/Furia del Visor",
    "habilidad_4_retroceso": "Skills/Animation/Retroceso Láser",
    "habilidad_4_picado": "Skills/Animation/Retroceso Láser",
    "habilidad_4_finisher": "Skills/Animation/Retroceso Láser",
    "habilidad_4_finisher_victima": "Skills/Animation/Retroceso Láser",
    # Locomoción y Esquives Battlegrounds
    "idle": "Animation",
    "idle_combate": "Animation",
    "caminar": "Animation",
    "caminar_atras": "Animation",
    "caminar_izq": "Animation",
    "caminar_der": "Animation",
    "correr": "Animation",
    "correr_atras": "Animation",
    "correr_izq": "Animation",
    "correr_der": "Animation",
    "salto": "Animation",
    "caida": "Animation",
    "aterrizaje": "Animation",
    "aterrizaje_duro": "Animation",
    "esquive": "Animation",
    "esquive_atras": "Animation",
    "esquive_izq": "Animation",
    "esquive_der": "Animation",
    "wall_combo": "Animation",
    "wall_combo_victima": "Animation",
    # despertar (ulti): activación y habilidades nuevas
    "despertar_activacion": "Skills/Ulti/Animation",
    "despertar_guadana": "Skills/Animation/Guadaña Carmesí",
    "despertar_fantasma_tajo": "Skills/Animation/Ejecutor Fantasma",
    "despertar_fantasma_final": "Skills/Animation/Ejecutor Fantasma",
    "despertar_prision": "Skills/Animation/Prisión de Láser",
}

LOOP_CLIPS = {
    "idle", "idle_combate",
    "caminar", "caminar_atras", "caminar_izq", "caminar_der",
    "correr", "correr_atras", "correr_izq", "correr_der",
    "caida",
}

CUSTOM_GAIT_CLIPS = {
    "caminar", "caminar_atras", "caminar_izq", "caminar_der",
    "correr", "correr_atras", "correr_izq", "correr_der",
}

# Guardia marcial Battlegrounds de Redbird (sin arma, puños listos, peso firme y atlético)
RB_GUARD = P(
    la=(3, 0, 0),
    lb=(8, 22, 0),
    bd=(3, 10, 0),
    hd=(-6, -24, 0),
    ra=(-52, -16, 18),
    rap=(-0.2, 0.2, -0.3),
    al=(-70, 24, -16),
    alp=(0.2, 0.2, -0.3),
    rl=(16, 8, 5),
    ll=(-20, 10, -4),
    rlp=(0, 0.4, 0),
    llp=(0, 0.4, 0),
)

# Pose de Cíclope tocándose el visor con la mano derecha (sin atravesar la cabeza)
VISOR_TOUCH_R = P(
    la=(2, 0, 0),
    lb=(8, -14, 0),
    bd=(2, -8, 0),
    hd=(-6, 18, 0),
    ra=(-128, -28, -26),
    rap=(-0.9, 1.4, -0.5),
    al=(18, 0, -14),
    rl=(16, 4, 5),
    ll=(-18, 6, -4),
)


def g_copy():
    return copy.deepcopy(RB_GUARD)


def vt_copy():
    return copy.deepcopy(VISOR_TOUCH_R)


# ============================================================================= M1 COMBO (4 golpes + arriba + abajo)
def bake_combo1():
    L = 0.36
    keys = [
        (0.00, "sp", g_copy()),
        # Anticipación rápida recogiendo hombro izquierdo con giro seco de cadera
        (0.052, "sp", P(lb=(10, -32, 0), bd=(4, -18, 0), hd=(-8, 34, 0),
                        al=(-48, 12, -26), ra=(-26, -8, 18), rl=(-14, 0, 5), ll=(18, 0, -4))),
        # Jab izquierdo recto explosivo con proyección de hombro
        (0.115, "out", P(la=(10, 0, 0), lb=(14, 38, 0), bd=(5, 22, 0), hd=(-12, -38, 0),
                         al=(-96, -12, -4), alp=(0, 0.4, -1.4), ra=(32, 0, 20),
                         rl=(28, 4, 5), ll=(-30, 8, -4), llp=(0, 0.9, 0))),
        (0.22, "sp", P(la=(4, 0, 0), lb=(10, 24, 0), hd=(-8, -24, 0), al=(-72, 0, -10), ra=(-22, -6, 16))),
        (L, "io", g_copy()),
    ]
    return bake(Timeline(keys), L, False, lambda t: list(LEGS))


def bake_combo2():
    L = 0.36
    keys = [
        (0.00, "sp", g_copy()),
        # Giro de cadera derecha atrás cargando el cruzado
        (0.056, "sp", P(lb=(10, 38, 0), bd=(4, 22, 0), hd=(-8, -38, 0),
                        ra=(-34, 14, 28), al=(-76, 14, -14), rl=(22, 0, 6), ll=(-24, 0, -5))),
        # Cruzado derecho pesado con extensión plena
        (0.12, "out", P(la=(12, 0, 0), lb=(16, -42, 0), bd=(6, -24, 0), hd=(-12, 42, 0),
                        ra=(-98, 16, 8), rap=(0, 0.4, -1.4), al=(38, 0, -22),
                        rl=(-32, -8, 5), ll=(30, -4, -4), rlp=(0, 0.9, 0))),
        (0.23, "sp", P(la=(4, 0, 0), lb=(10, -20, 0), hd=(-6, 18, 0), ra=(-64, 0, 14), al=(-34, 10, -14))),
        (L, "io", g_copy()),
    ]
    return bake(Timeline(keys), L, False, lambda t: list(LEGS))


def bake_combo3():
    L = 0.40
    keys = [
        (0.00, "sp", g_copy()),
        # Pre-giro cargando patada circular alta
        (0.058, "sp", P(lb=(10, 42, -8), bd=(4, 20, 0), hd=(-6, -42, 0),
                        ra=(-48, 0, 28), al=(-48, 0, -26), rl=(26, 0, 6), ll=(-16, 0, -5), rlp=(0, 1.3, 0))),
        # Patada alta extendida girando con inclinación acrobática
        (0.135, "out", P(la=(-10, 0, -14), lb=(-16, -34, 16), bd=(0, -16, 0), hd=(8, 32, -8),
                         ra=(-32, 0, 44), al=(26, 0, -38),
                         rl=(-92, -14, 18), ll=(24, 0, -6), rlp=(0, 1.5, 0), llp=(0, 0, 0))),
        (0.26, "sp", P(la=(4, 0, 0), lb=(10, -12, 0), hd=(-6, 12, 0), rl=(-18, 0, 6), ll=(16, 0, -4), rlp=(0, 0.8, 0))),
        (L, "io", g_copy()),
    ]
    planted = lambda t: [] if 0.10 < t < 0.24 else list(LEGS)
    air = lambda t: 0.50 * math.sin(math.pi * (t - 0.10) / 0.14) if 0.10 < t < 0.24 else 0.0
    return bake(Timeline(keys), L, False, planted, None, air)


def bake_combo4():
    L = 0.54
    keys = [
        (0.00, "sp", g_copy()),
        # Carga recogiendo brazo izquierdo + tocando visor con el derecho
        (0.08, "sp", P(lb=(12, -22, 0), bd=(4, -10, 0), hd=(-10, 22, 0),
                       ra=(-124, -26, -24), rap=(-0.8, 1.3, -0.5),
                       al=(36, 0, -24), rl=(24, 0, 6), ll=(-26, 0, -4))),
        # Golpe doble: puño izquierdo al pecho + destello láser a quemarropa del visor
        (0.155, "out", P(la=(10, 0, 0), lb=(16, 26, 0), bd=(4, 16, 0), hd=(-12, -26, 0),
                         al=(-96, 0, -6), alp=(0, 0.3, -1.2),
                         ra=(-128, -28, -28), rap=(-0.9, 1.4, -0.5),
                         rl=(32, 6, 6), ll=(-34, 6, -5))),
        (0.32, "sp", P(la=(6, 0, 0), lb=(10, 14, 0), hd=(-6, -12, 0), al=(-58, 8, -16), ra=(-64, -10, 18), rap=(0, 0, 0))),
        (L, "io", g_copy()),
    ]
    def extra(t, p):
        if 0.14 <= t <= 0.28:
            add(p, "head", "rot", (shake(t, 1.8), shake(t, 1.2, 1), 0))
    return bake(Timeline(keys), L, False, lambda t: list(LEGS), extra)


def bake_combo4_arriba():
    L = 0.54
    keys = [
        (0.00, "sp", g_copy()),
        # Agacha profundo preparando uppercut + visor
        (0.075, "sp", P(lb=(18, -28, 0), bd=(4, -14, 0), hd=(10, 24, 0),
                        ra=(24, 0, 18), al=(42, 0, -20),
                        rl=(38, 6, 6), ll=(-32, 6, -5), rlp=(0, 2.0, 0), llp=(0, 2.0, 0))),
        # Uppercut brutal derecho + cabeza alzada mirando arriba con destello óptico
        (0.15, "out", P(la=(-12, 0, 0), lb=(-14, 34, 0), bd=(-4, 22, 0), hd=(-42, -24, 0),
                        ra=(-164, 16, -24), rap=(0, 0.8, -0.6), al=(36, 0, -22),
                        rl=(-22, 0, 6), ll=(24, 0, -5), rlp=(0, 1.0, 0), llp=(0, 0.2, 0))),
        (0.34, "sp", P(la=(-2, 0, 0), lb=(4, 14, 0), hd=(-16, -14, 0), ra=(-76, 0, 18), rap=(0, 0, 0), al=(-40, 12, -16))),
        (L, "io", g_copy()),
    ]
    planted = lambda t: [] if 0.13 < t < 0.34 else list(LEGS)
    air = lambda t: 1.45 * math.sin(math.pi * (t - 0.13) / 0.21) if 0.13 < t < 0.34 else 0.0
    return bake(Timeline(keys), L, False, planted, None, air)


def bake_combo4_abajo():
    L = 0.58
    keys = [
        (0.00, "sp", P(la=(-12, 0, 0), lb=(-12, 0, 0), hd=(14, 0, 0),
                       ra=(-136, 12, -28), al=(-136, -12, 28),
                       rl=(-42, 0, 8), ll=(34, 0, -8), rlp=(0, 1.8, 0), llp=(0, 1.2, 0))),
        # Mortal/martillo descendente clavando talón + mirada al suelo
        (0.155, "out", P(la=(24, 0, 0), lb=(28, 12, 0), bd=(6, 8, 0), hd=(26, -10, 0),
                         ra=(46, 0, 34), al=(46, 0, -34),
                         rl=(-64, 0, 8), ll=(48, 0, -8), rlp=(0, 1.4, 0), llp=(0, 0.8, 0))),
        # Impacto en suelo
        (0.32, "io", P(la=(4, 0, 0), lb=(18, 10, 0), hd=(14, -8, 0),
                       ra=(28, 0, 26), al=(-22, 0, -24),
                       rl=(38, 0, 8), ll=(-34, 0, -6), rlp=(0, 2.0, 0), llp=(0, 1.8, 0))),
        (L, "io", g_copy()),
    ]
    return bake(Timeline(keys), L, False, lambda t: [], free_air=True)


# ============================================================================= HABILIDAD 1: RAYO ÓPTICO (CÍCLOPE)
def bake_h1():
    L = 1.36
    fire_pose = P(
        la=(4, 0, 0), lb=(14, -10, 0), bd=(2, -6, 0), hd=(-10, 14, 0),
        ra=(-130, -26, -26), rap=(-0.9, 1.4, -0.5),
        al=(24, 0, -20), rl=(26, 6, 8), ll=(-28, 8, -7),
        rlp=(0, 0.8, 0), llp=(0, 0.8, 0),
    )
    keys = [
        (0.00, "sp", g_copy()),
        # Sube los 2 dedos al borde derecho del visor y abre base
        (0.18, "sp", vt_copy()),
        # Tensión máxima antes del disparo
        (0.27, "out", copy.deepcopy(fire_pose)),
        # Sostiene rayo óptico con firmeza (retroceso pesado en cuerpo y visor)
        (0.68, "sp", P(la=(6, 0, 0), lb=(16, -10, 0), bd=(2, -6, 0), hd=(-14, 14, 0),
                       ra=(-132, -26, -28), rap=(-0.9, 1.4, -0.5),
                       al=(30, 0, -24), rl=(28, 6, 8), ll=(-30, 8, -7), rlp=(0, 1.0, 0), llp=(0, 1.0, 0))),
        (1.06, "io", copy.deepcopy(fire_pose)),
        # Corta el visor y vuelve limpio a guardia
        (1.20, "sp", P(lb=(8, 6, 0), hd=(-6, -6, 0), ra=(-70, -10, 22), rap=(0, 0, 0), al=(-46, 12, -16))),
        (L, "io", g_copy()),
    ]
    def extra(t, p):
        if 0.27 <= t <= 1.08:
            add(p, "head", "rot", (shake(t, 2.2), shake(t, 1.5, 1), 0))
            add(p, "low_body", "rot", (shake(t, 1.1, 2), 0, 0))
            add(p, "right_arm", "rot", (shake(t, 1.2, 3), 0, 0))
    return bake(Timeline(keys), L, False, lambda t: list(LEGS), extra)


def bake_h1_finisher():
    L = 1.50
    keys = [
        (0.00, "sp", vt_copy()),
        # Baja centro y se abre con toda la potencia en el visor
        (0.18, "out", P(la=(8, 0, 0), lb=(18, -16, 0), bd=(4, -10, 0), hd=(-14, 20, 0),
                        ra=(-132, -26, -28), rap=(-0.9, 1.4, -0.5),
                        al=(38, 0, -28), rl=(34, 8, 9), ll=(-34, 10, -8), rlp=(0, 1.4, 0), llp=(0, 1.4, 0))),
        # Descarga continua empujando con ambos hombros abiertos
        (0.75, "sp", P(la=(10, 0, 0), lb=(20, -14, 0), bd=(4, -8, 0), hd=(-18, 18, 0),
                       ra=(-134, -26, -28), al=(46, 0, -34))),
        # PICO FINAL DE DESINTEGRACIÓN (1.06s): cabeza echada hacia atrás del retroceso brutal
        (1.06, "out", P(la=(-4, 0, 0), lb=(-8, -10, 0), bd=(-2, -6, 0), hd=(-26, 12, 0),
                        ra=(-140, -20, -30), al=(62, 0, -38), rl=(26, 6, 8), ll=(-30, 8, -7), rlp=(0, 0.8, 0), llp=(0, 0.8, 0))),
        # Baja la mano tranquilo limpiando el visor
        (1.26, "sp", P(lb=(4, 4, 0), hd=(-4, -6, 0), ra=(-116, -20, -22), rap=(-0.6, 1.0, -0.4), al=(-18, 6, -12))),
        (L, "io", g_copy()),
    ]
    def extra(t, p):
        if 0.18 <= t <= 1.08:
            add(p, "head", "rot", (shake(t, 2.8), shake(t, 1.8, 1), 0))
            add(p, "body", "rot", (shake(t, 1.4, 2), 0, 0))
    return bake(Timeline(keys), L, False, lambda t: list(LEGS), extra)


def bake_h1_finisher_victima():
    L = 1.50
    keys = [
        (0.00, "sp", P(lb=(-12, 0, 0), hd=(-18, 0, 0), ra=(-48, 0, 32), al=(-48, 0, -32), rl=(12, 0, 6), ll=(-12, 0, -6))),
        # Empujado y doblado hacia atrás por la presión del rayo continuo
        (0.24, "sp", P(la=(-14, 0, 0), lb=(-26, 8, 0), hd=(-34, -8, 0),
                       ra=(-82, 0, 48), al=(-82, 0, -48), rl=(26, 0, 8), ll=(16, 0, -8), rlp=(0, 1.4, 0), llp=(0, 1.0, 0))),
        (0.95, "sp", P(la=(-18, 0, 0), lb=(-32, -8, 0), hd=(-38, 10, 0),
                       ra=(-96, 0, 56), al=(-96, 0, -56), rl=(34, 0, 10), ll=(22, 0, -10))),
        # Sale volando horizontalmente a 1.06s
        (1.12, "out", P(la=(-52, 0, 0), lb=(-28, 0, 0), hd=(-34, 0, 0),
                        ra=(-110, 0, 62), al=(-110, 0, -62), rl=(44, 0, 12), ll=(36, 0, -12))),
        (L, "io", P(la=(-68, 0, 0), lb=(-24, 0, 0), hd=(-28, 0, 0),
                    ra=(-116, 0, 56), al=(-116, 0, -56), rl=(32, 0, 10), ll=(28, 0, -10))),
    ]
    def extra(t, p):
        if 0.16 <= t <= 1.05:
            add(p, "low_body", "rot", (shake(t, 2.6), shake(t, 2.0, 1), 0))
    return bake(Timeline(keys), L, False, lambda t: [], extra, free_air=True)


# ============================================================================= HABILIDAD 2: REBOTE TÁCTICO
def bake_h2():
    L = 1.08
    keys = [
        (0.00, "sp", g_copy()),
        # Mirada rápida abajo al suelo para calcular ángulo de rebote
        (0.14, "out", P(la=(6, 0, 0), lb=(16, -20, 0), bd=(4, -10, 0), hd=(38, 18, 0),
                        ra=(-126, -26, -24), rap=(-0.9, 1.4, -0.5),
                        al=(-36, 10, -18), rl=(26, 4, 6), ll=(-26, 6, -5), rlp=(0, 1.0, 0), llp=(0, 1.0, 0))),
        # Rebote ascendente conecta: alza la cabeza y acompaña el tirón
        (0.38, "sp", P(la=(2, 0, 0), lb=(8, 16, 0), bd=(2, 10, 0), hd=(-14, -18, 0),
                       ra=(-90, -12, 14), rap=(0, 0, 0), al=(-62, 16, -14))),
        # Cierra paso firme con gancho/palma de control mientras el láser encierra al rival
        (0.58, "out", P(la=(8, 0, 0), lb=(12, 30, 0), bd=(4, 16, 0), hd=(-10, -28, 0),
                        al=(-94, 0, -8), alp=(0, 0.3, -1.0), ra=(24, 0, 22),
                        rl=(28, 4, 6), ll=(-28, 8, -5))),
        (0.84, "sp", P(la=(4, 0, 0), lb=(6, 12, 0), hd=(-6, -12, 0), al=(-52, 14, -16), ra=(-36, -8, 18))),
        (L, "io", g_copy()),
    ]
    return bake(Timeline(keys), L, False, lambda t: list(LEGS))


def bake_h2_aereo():
    L = 0.90
    keys = [
        (0.00, "sp", P(la=(-8, 0, 0), lb=(10, -12, 0), hd=(22, 10, 0),
                       ra=(-126, -24, -24), rap=(-0.8, 1.3, -0.4), al=(24, 0, -26),
                       rl=(28, 0, 8), ll=(-36, 0, -8), rlp=(0, 1.6, 0), llp=(0, 2.2, 0))),
        # Disparo oblicuo en picada desde el aire
        (0.20, "out", P(la=(-14, 0, 0), lb=(18, -16, 0), hd=(38, 14, 0),
                        ra=(-130, -24, -26), al=(46, 0, -34),
                        rl=(34, 0, 8), ll=(-44, 0, -8))),
        # Suspensión tras retroceso aéreo
        (0.50, "sp", P(la=(-6, 0, 0), lb=(-4, 8, 0), hd=(-10, -6, 0),
                       ra=(-62, 0, 26), rap=(0, 0, 0), al=(-54, 0, -24),
                       rl=(18, 0, 6), ll=(-26, 0, -6))),
        (L, "io", g_copy()),
    ]
    return bake(Timeline(keys), L, False, lambda t: [], free_air=True)


def bake_h2_finisher():
    L = 1.44
    keys = [
        (0.00, "sp", g_copy()),
        # Disparo 1 (abajo derecha)
        (0.16, "out", P(lb=(10, -24, 0), hd=(28, 22, 0), ra=(-126, -26, -24), rap=(-0.9, 1.4, -0.5), al=(24, 0, -18))),
        # Disparo 2 (lado izquierdo girando cadera)
        (0.38, "out", P(lb=(10, 24, 0), hd=(-6, -24, 0), ra=(-126, -26, -24), al=(34, 0, -24))),
        # Disparo 3 (techo/ángulo alto)
        (0.62, "out", P(lb=(-6, -12, 0), hd=(-32, 12, 0), ra=(-128, -26, -26), al=(-44, 0, -22))),
        # Pausa tensa con ambos dedos al visor apuntando al centro del triángulo
        (0.84, "io", vt_copy()),
        # TIRO DE GRACIA (0.96s)
        (0.96, "out", P(la=(6, 0, 0), lb=(16, -12, 0), bd=(2, -6, 0), hd=(-10, 14, 0),
                        ra=(-132, -26, -26), rap=(-0.9, 1.4, -0.5), al=(46, 0, -28),
                        rl=(30, 4, 6), ll=(-32, 6, -5))),
        (1.22, "sp", P(lb=(6, 6, 0), hd=(-6, -6, 0), ra=(-80, -8, 22), rap=(0, 0, 0), al=(-42, 12, -16))),
        (L, "io", g_copy()),
    ]
    return bake(Timeline(keys), L, False, lambda t: list(LEGS))


def bake_h2_finisher_victima():
    L = 1.44
    keys = [
        (0.00, "sp", P(lb=(6, 0, 0), hd=(8, 0, 0), ra=(-24, 0, 18), al=(-24, 0, -18))),
        (0.18, "out", P(la=(-14, 0, 6), lb=(-16, 18, 0), hd=(-22, -16, 0), ra=(-76, 0, 46), al=(-46, 0, -34), rl=(20, 0, 8), ll=(-14, 0, -8))),
        (0.40, "out", P(la=(-10, 0, -8), lb=(12, -26, 0), hd=(-14, 24, 0), ra=(-42, 0, 32), al=(-86, 0, -50), rl=(-16, 0, 6), ll=(24, 0, -8))),
        (0.64, "out", P(la=(-18, 0, 0), lb=(-24, 0, 0), hd=(-28, 0, 0), ra=(-104, 0, 56), al=(-104, 0, -56), rl=(26, 0, 8), ll=(22, 0, -8))),
        (0.86, "io", P(la=(-16, 0, 0), lb=(-20, 0, 0), hd=(-22, 0, 0), ra=(-90, 0, 50), al=(-90, 0, -50))),
        # Lanzado atrás en explosión triangular (0.98s)
        (1.06, "out", P(la=(-58, 0, 0), lb=(-32, 0, 0), hd=(-36, 0, 0), ra=(-116, 0, 64), al=(-116, 0, -64), rl=(38, 0, 12), ll=(34, 0, -12))),
        (L, "io", P(la=(-72, 0, 0), lb=(-26, 0, 0), hd=(-30, 0, 0), ra=(-118, 0, 58), al=(-118, 0, -58))),
    ]
    return bake(Timeline(keys), L, False, lambda t: [], free_air=True)


# ============================================================================= HABILIDAD 3: FURIA DEL VISOR
def bake_h3_furia():
    L = 0.68
    keys = [
        (0.00, "sp", g_copy()),
        # Carga baja para embestida de agarre
        (0.08, "sp", P(lb=(18, -20, 0), hd=(-12, 20, 0), ra=(34, 0, 18), al=(28, 0, -16), rl=(30, 0, 6), ll=(-26, 0, -5), rlp=(0, 1.4, 0), llp=(0, 1.4, 0))),
        # Arremetida tendida con brazo izquierdo abierto al cuello
        (0.18, "out", P(la=(20, 0, 0), lb=(22, 28, 0), bd=(4, 16, 0), hd=(-28, -26, 0),
                        al=(-88, 0, -12), alp=(0, 0.3, -1.2), ra=(46, 0, 24),
                        rl=(48, 0, 5), ll=(-42, 0, -5), rlp=(0, 0, 0), llp=(0, 1.2, 0))),
        (0.32, "sp", P(la=(14, 0, 0), lb=(16, 18, 0), hd=(-18, -16, 0), al=(-82, 0, -14), ra=(34, 0, 20))),
        # Frenada
        (0.46, "out", P(la=(-4, 0, 0), lb=(8, 10, 0), hd=(-6, -10, 0), al=(-38, 8, -18), ra=(-30, -8, 18), rl=(26, 0, 6), ll=(-30, 0, -5))),
        (L, "io", g_copy()),
    ]
    planted = lambda t: [] if 0.14 < t < 0.34 else list(LEGS)
    air = lambda t: 0.55 * math.sin(math.pi * (t - 0.14) / 0.20) if 0.14 < t < 0.34 else 0.0
    return bake(Timeline(keys), L, False, planted, None, air)


def bake_h3_furia_combo():
    L = 1.92
    keys = [
        (0.00, "sp", P(la=(8, 0, 0), lb=(14, 20, 0), hd=(-10, -20, 0), al=(-84, 0, -10), alp=(0, 0.4, -1.0), ra=(24, 0, 22))),
        # Tira al rival con la izquierda y carga puñetazo derecho al estómago (0.20 -> 0.32)
        (0.20, "sp", P(lb=(12, 32, 0), bd=(4, 16, 0), hd=(-10, -30, 0), al=(-74, 0, -12), ra=(36, 0, 28))),
        (0.32, "out", P(la=(10, 0, 0), lb=(16, -34, 0), bd=(4, -18, 0), hd=(-12, 34, 0),
                        ra=(-96, 12, 8), rap=(0, 0.4, -1.2), al=(-52, 10, -16), alp=(0, 0, 0),
                        rl=(-26, 0, 6), ll=(26, 0, -5))),
        # Prepara rodillazo/patada lanzadora hacia arriba (0.48 -> 0.60)
        (0.48, "sp", P(lb=(10, 18, 0), hd=(-8, -16, 0), ra=(-30, 0, 26), al=(-30, 0, -26), rl=(20, 0, 5), ll=(-10, 0, -5))),
        (0.60, "out", P(la=(-10, 0, 0), lb=(-12, -20, 0), hd=(-16, 18, 0), ra=(32, 0, 30), al=(32, 0, -30),
                        rl=(-88, 0, 10), ll=(16, 0, -6), rlp=(0, 2.0, 0))),
        # Salto atrás separándose (0.76 -> 0.94)
        (0.82, "sp", P(la=(-6, 0, 0), lb=(8, 0, 0), hd=(-8, 0, 0), ra=(-52, 0, 24), al=(-52, 0, -24), rl=(18, 0, 6), ll=(-20, 0, -6), rlp=(0, 1.2, 0))),
        # Aterriza tocando el visor listo para cañonazo carmesí (1.02)
        (1.02, "io", vt_copy()),
        # CAÑÓN ÓPTICO A QUEMARROPA (1.14s -> 1.48s)
        (1.14, "out", P(la=(6, 0, 0), lb=(16, -12, 0), bd=(4, -6, 0), hd=(-14, 16, 0),
                        ra=(-132, -26, -28), rap=(-0.9, 1.4, -0.5), al=(44, 0, -30),
                        rl=(32, 6, 7), ll=(-34, 8, -6))),
        (1.48, "io", P(la=(4, 0, 0), lb=(12, -10, 0), hd=(-12, 12, 0), ra=(-128, -24, -24), al=(30, 0, -24))),
        (L, "io", g_copy()),
    ]
    def planted(t):
        if 0.54 < t < 0.94:
            return []
        return list(LEGS)
    def air(t):
        if 0.54 < t < 0.68:
            return 0.65 * math.sin(math.pi * (t - 0.54) / 0.14)
        if 0.74 < t < 0.94:
            return 0.95 * math.sin(math.pi * (t - 0.74) / 0.20)
        return 0.0
    def extra(t, p):
        if 1.14 <= t <= 1.48:
            add(p, "head", "rot", (shake(t, 2.5), shake(t, 1.5, 1), 0))
    return bake(Timeline(keys), L, False, planted, extra, air)


def bake_h3_furia_combo_victima():
    L = 1.92
    keys = [
        (0.00, "sp", P(lb=(-10, 0, 0), hd=(-12, 0, 0), ra=(-48, 0, 26), al=(-48, 0, -26))),
        # Recibe el gancho en el estómago (0.32s): se dobla hacia adelante
        (0.32, "out", P(la=(6, 0, 0), lb=(44, 8, 0), hd=(30, -8, 0), ra=(24, 0, 24), al=(24, 0, -24), rl=(-14, 0, 5), ll=(-14, 0, -5))),
        # Patada lanzadora (0.60s): arquea espalda arriba en el aire
        (0.62, "out", P(la=(-22, 0, 0), lb=(-28, -10, 0), hd=(-34, 12, 0), ra=(-88, 0, 50), al=(-88, 0, -50), rl=(22, 0, 8), ll=(-26, 0, -8))),
        # Suspendido desorientado frente a Redbird (1.02s)
        (1.04, "io", P(la=(-14, 0, 0), lb=(-16, 0, 0), hd=(-18, 0, 0), ra=(-64, 0, 40), al=(-64, 0, -40))),
        # Cañonazo a quemarropa (1.14s): catapultado atrás
        (1.22, "out", P(la=(-64, 0, 0), lb=(-32, 0, 0), hd=(-38, 0, 0), ra=(-116, 0, 62), al=(-116, 0, -62), rl=(42, 0, 12), ll=(34, 0, -12))),
        (L, "io", P(la=(-76, 0, 0), lb=(-24, 0, 0), hd=(-28, 0, 0), ra=(-112, 0, 54), al=(-112, 0, -54))),
    ]
    return bake(Timeline(keys), L, False, lambda t: [], free_air=True)


def bake_h3_finisher():
    L = 1.62
    keys = [
        (0.00, "sp", g_copy()),
        # Azota abajo y pisa firme encima del rival (0.26s)
        (0.24, "out", P(la=(4, 0, 0), lb=(16, -8, 0), hd=(36, 8, 0),
                        ra=(-32, 0, 22), al=(-32, 0, -22),
                        rl=(-48, 0, 6), ll=(22, 0, -6), rlp=(0, 1.4, 0), llp=(0, 0, 0))),
        # Mantiene bota en el pecho y lleva 2 dedos al visor mirando abajo (0.48 -> 0.84)
        (0.48, "io", P(la=(2, 0, 0), lb=(12, -12, 0), hd=(52, 14, 0),
                       ra=(-122, -26, -24), rap=(-0.9, 1.4, -0.5), al=(18, 0, -16),
                       rl=(-44, 0, 6), ll=(18, 0, -6), rlp=(0, 1.4, 0))),
        (0.84, "io", P(la=(2, 0, 0), lb=(14, -12, 0), hd=(58, 12, 0),
                       ra=(-124, -26, -26), rap=(-0.9, 1.4, -0.5), al=(24, 0, -20),
                       rl=(-44, 0, 6), ll=(18, 0, -6), rlp=(0, 1.4, 0))),
        # DESCARGA VERTICAL DEVASTADORA (0.90 -> 1.24s)
        (0.92, "out", P(la=(4, 0, 0), lb=(20, -12, 0), hd=(66, 12, 0),
                        ra=(-126, -26, -26), al=(42, 0, -28),
                        rl=(-40, 0, 6), ll=(22, 0, -6), rlp=(0, 1.2, 0))),
        (1.22, "io", P(la=(4, 0, 0), lb=(18, -10, 0), hd=(60, 10, 0),
                       ra=(-124, -24, -24), al=(34, 0, -24))),
        # Da un paso atrás tranquilo
        (L, "io", g_copy()),
    ]
    def extra(t, p):
        if 0.88 <= t <= 1.24:
            add(p, "head", "rot", (shake(t, 3.0), shake(t, 2.0, 1), 0))
            add(p, "low_body", "rot", (shake(t, 1.4, 2), 0, 0))
    return bake(Timeline(keys), L, False, lambda t: ["left_leg"] if t < 1.25 else list(LEGS), extra)


def bake_h3_finisher_victima():
    L = 1.62
    rest = P(la=(-86, 0, 0), lb=(4, 0, 0), hd=(10, 0, 0),
             ra=(-16, 0, 38), al=(-16, 0, -38), rl=(6, 0, 8), ll=(6, 0, -8))
    keys = [
        (0.00, "sp", P(la=(-38, 0, 0), lb=(-14, 0, 0), hd=(-10, 0, 0), ra=(-64, 0, 42), al=(-64, 0, -42))),
        # Tumbado boca arriba en el piso bajo la bota de Redbird
        (0.24, "out", copy.deepcopy(rest)),
        (0.84, "io", P(la=(-86, 0, 0), lb=(8, 0, 0), hd=(18, 0, 0), ra=(-42, 0, 30), al=(-42, 0, -30), rl=(12, 0, 8), ll=(12, 0, -8))),
        # Aplastado y hundido por el rayo vertical (0.90 -> 1.62)
        (0.94, "out", P(la=(-90, 0, 0), lb=(2, 0, 0), hd=(-8, 0, 0), ra=(-12, 0, 62), al=(-12, 0, -62), rl=(4, 0, 12), ll=(4, 0, -12))),
        (L, "io", P(la=(-90, 0, 0), lb=(2, 0, 0), hd=(-6, 0, 0), ra=(-10, 0, 66), al=(-10, 0, -66), rl=(4, 0, 14), ll=(4, 0, -14))),
    ]
    def extra(t, p):
        if 0.88 <= t <= 1.32:
            add(p, "low_body", "rot", (shake(t, 2.2), shake(t, 2.2, 1), 0))
    return bake(Timeline(keys), L, False, lambda t: [], extra, free_air=True)


# ============================================================================= HABILIDAD 4: RETROCESO & PICADO LÁSER
def bake_h4_retroceso():
    L = 1.10
    keys = [
        (0.00, "sp", g_copy()),
        # Se encoge y baja la mirada al suelo frente a sus pies (0.14s)
        (0.14, "out", P(lb=(22, -12, 0), hd=(54, 12, 0),
                        ra=(-126, -24, -24), rap=(-0.9, 1.4, -0.5), al=(24, 0, -22),
                        rl=(38, 6, 6), ll=(-32, 6, -5), rlp=(0, 2.0, 0), llp=(0, 2.0, 0))),
        # Disparo al piso + despegue hacia atrás (0.20s)
        (0.24, "out", P(la=(-38, 0, 0), lb=(12, 0, 0), hd=(38, 0, 0),
                        ra=(-76, 0, 30), rap=(0, 0, 0), al=(-76, 0, -30),
                        rl=(-42, 0, 6), ll=(-36, 0, -6), rlp=(0, 2.4, 0), llp=(0, 2.2, 0))),
        # Cumbre del mortal atrás en el aire mirando abajo (0.50s)
        (0.50, "sp", P(la=(-210, 0, 0), lb=(24, 0, 0), hd=(24, 0, 0),
                       ra=(-46, 0, 34), al=(-46, 0, -34), rl=(-54, 0, 8), ll=(-50, 0, -8))),
        # Termina giro aterrizando listo (0.82s)
        (0.82, "out", P(la=(-352, 0, 0), lb=(16, 0, 0), hd=(-14, 0, 0),
                        ra=(-48, -10, 22), al=(-56, 14, -20),
                        rl=(28, 6, 6), ll=(-28, 6, -5), rlp=(0, 1.4, 0), llp=(0, 1.4, 0))),
        (L, "io", P(la=(-360, 0, 0), lb=(6, 18, 0), bd=(2, 8, 0), hd=(-5, -20, 0),
                    ra=(-48, -14, 18), al=(-66, 22, -16), rl=(14, 8, 5), ll=(-18, 10, -4), rlp=(0, 0.3, 0), llp=(0, 0.3, 0))),
    ]
    return bake(Timeline(keys), L, False, lambda t: [], free_air=True)


def bake_h4_picado():
    L = 1.06
    keys = [
        (0.00, "sp", P(la=(-6, 0, 0), lb=(10, -14, 0), hd=(26, 12, 0),
                       ra=(-126, -24, -24), rap=(-0.9, 1.4, -0.5), al=(-38, 0, -24),
                       rl=(26, 0, 8), ll=(-32, 0, -8), rlp=(0, 1.6, 0), llp=(0, 2.0, 0))),
        # Suspensión apuntando abajo con la mira
        (0.24, "io", P(la=(4, 0, 0), lb=(16, -16, 0), hd=(44, 16, 0),
                       ra=(-128, -26, -26), rap=(-0.9, 1.4, -0.5), al=(36, 0, -28),
                       rl=(32, 0, 8), ll=(-38, 0, -8))),
        # PICADO METEÓRICO DISPARANDO CAÑÓN ÓPTICO HACIA ABAJO (0.30 -> 0.64s)
        (0.32, "out", P(la=(38, 0, 0), lb=(24, 0, 0), hd=(22, 0, 0),
                        ra=(54, 0, 28), rap=(0, 0, 0), al=(54, 0, -28),
                        rl=(34, 0, 8), ll=(-42, 0, -8))),
        (0.64, "out", P(la=(12, 0, 0), lb=(32, 8, 0), hd=(26, -8, 0),
                        ra=(42, 0, 32), al=(-52, 0, -28),
                        rl=(42, 4, 8), ll=(-38, 4, -8), rlp=(0, 2.4, 0), llp=(0, 2.0, 0))),
        (L, "io", g_copy()),
    ]
    def extra(t, p):
        if 0.26 <= t <= 0.64:
            add(p, "head", "rot", (shake(t, 2.4), shake(t, 1.5, 1), 0))
    return bake(Timeline(keys), L, False, lambda t: [], extra, free_air=True)


def bake_h4_finisher():
    L = 1.52
    keys = [
        (0.00, "sp", P(la=(4, 0, 0), lb=(14, 0, 0), hd=(44, 0, 0),
                       ra=(-124, -26, -24), rap=(-0.9, 1.4, -0.5), al=(-124, 26, 24), alp=(0.9, 1.4, 0.5),
                       rl=(24, 0, 8), ll=(-24, 0, -8), rlp=(0, 1.4, 0), llp=(0, 1.4, 0))),
        # Enfoque láser orbital concentrándose desde arriba (0.44 -> 0.86s)
        (0.46, "io", P(la=(8, 0, 0), lb=(18, 0, 0), hd=(64, 0, 0),
                       ra=(-126, -26, -26), rap=(-0.9, 1.4, -0.5), al=(-126, 26, 26), alp=(0.9, 1.4, 0.5),
                       rl=(28, 0, 8), ll=(-28, 0, -8))),
        (0.84, "io", P(la=(10, 0, 0), lb=(20, 0, 0), hd=(70, 0, 0),
                       ra=(-128, -26, -26), al=(-128, 26, 26))),
        # Caída aplastante dentro del pilar láser (0.92s)
        (0.94, "out", P(la=(16, 0, 0), lb=(34, 8, 0), hd=(18, -8, 0),
                        ra=(44, 0, 34), rap=(0, 0, 0), al=(44, 0, -34), alp=(0, 0, 0),
                        rl=(42, 4, 8), ll=(-38, 4, -8), rlp=(0, 2.2, 0), llp=(0, 2.0, 0))),
        (1.22, "sp", P(la=(4, 0, 0), lb=(12, 10, 0), hd=(-6, -10, 0), ra=(-48, -10, 20), al=(-58, 16, -18), rlp=(0, 0.6, 0), llp=(0, 0.6, 0))),
        (L, "io", g_copy()),
    ]
    def extra(t, p):
        if 0.44 <= t <= 0.90:
            add(p, "head", "rot", (shake(t, 2.6), shake(t, 1.6, 1), 0))
    return bake(Timeline(keys), L, False, lambda t: [], extra, free_air=True)


def bake_h4_finisher_victima():
    L = 1.52
    keys = [
        (0.00, "sp", P(la=(-76, 0, 0), lb=(6, 0, 0), hd=(12, 0, 0), ra=(-32, 0, 36), al=(-32, 0, -36))),
        (0.46, "sp", P(la=(-86, 0, 0), lb=(4, 0, 0), hd=(10, 0, 0), ra=(-22, 0, 42), al=(-22, 0, -42))),
        (0.88, "io", P(la=(-88, 0, 0), lb=(8, 0, 0), hd=(16, 0, 0), ra=(-40, 0, 32), al=(-40, 0, -32))),
        # Impacto orbital aplastante (0.92s)
        (0.96, "out", P(la=(-90, 0, 0), lb=(2, 0, 0), hd=(-10, 0, 0), ra=(-10, 0, 64), al=(-10, 0, -64), rl=(4, 0, 14), ll=(4, 0, -14))),
        (L, "io", P(la=(-90, 0, 0), lb=(2, 0, 0), hd=(-8, 0, 0), ra=(-10, 0, 66), al=(-10, 0, -66), rl=(4, 0, 14), ll=(4, 0, -14))),
    ]
    def extra(t, p):
        if 0.46 <= t <= 1.15:
            add(p, "low_body", "rot", (shake(t, 2.2), shake(t, 2.0, 1), 0))
    return bake(Timeline(keys), L, False, lambda t: [], extra, free_air=True)


# ============================================================================= LOCOMOCIÓN ANIME BATTLEGROUNDS
def _full_pose(src=None):
    p = {b: {"rot": (0, 0, 0), "pos": (0, 0, 0)} for b in A.BONES}
    p["right_arm_item"]["spear"] = (0, 0, 0)
    if src:
        for b, ch in src.items():
            for k, v in ch.items():
                p[b][k] = tuple(v)
    return p


def _bake_cycle(length, pose_fn, planted_fn, air_fn):
    n = int(math.floor(length * A.FPS + 1e-6))
    times = [i / A.FPS for i in range(n + 1)]
    if abs(times[-1] - length) > 1e-9:
        times.append(length)
    frames = []
    for t in times:
        phi = 0.0 if abs(t - length) < 1e-9 else (t / length) % 1.0
        frames.append([t, pose_fn(phi)])
    return A.finish_frames(
        frames,
        lambda t: planted_fn(0.0 if abs(t - length) < 1e-9 else (t / length) % 1.0),
        lambda t: air_fn((t / length) % 1.0),
        loop=True,
    )


def bake_idle():
    L = 1.80
    def pose(phi):
        w = 2 * math.pi * phi
        b = math.sin(w)
        p = _full_pose(RB_GUARD)
        p["low_body"]["rot"] = (7 + 1.5 * b, 20 + 2.0 * math.cos(w), 0)
        p["low_body"]["pos"] = (0, -0.35 * (1 + b) * 0.5, 0)
        p["body"]["rot"] = (3 + 1.5 * b, 10 - 2.0 * b, 0)
        p["head"]["rot"] = (-5 - 1.2 * b, -22 - 3.0 * math.sin(w * 0.5), 0)
        p["right_arm"]["rot"] = (-50 - 3.0 * b, -16 + 2.0 * b, 18 - 1.5 * b)
        p["left_arm"]["rot"] = (-68 + 3.0 * b, 22 - 2.0 * b, -16 + 1.5 * b)
        return p
    return _bake_cycle(L, pose, lambda phi: list(LEGS), lambda phi: 0.0)


def bake_idle_combate():
    L = 1.36
    def pose(phi):
        w = 2 * math.pi * phi
        b = math.sin(w)
        b2 = math.cos(2 * w)
        p = _full_pose(RB_GUARD)
        p["low_body"]["rot"] = (12 + 2.2 * b2, 26 + 3.0 * b, 0)
        p["low_body"]["pos"] = (0, -0.65 - 0.35 * b2, 0)
        p["body"]["rot"] = (5 + 2.0 * b2, 12 - 3.0 * b, 0)
        p["head"]["rot"] = (-8 - 1.8 * b2, -26 - 2.0 * b, 0)
        p["right_arm"]["rot"] = (-58 - 4.5 * b, -18, 18 - 2.0 * b2)
        p["right_arm"]["pos"] = (-0.2, 0.35 + 0.18 * b, -0.45)
        p["left_arm"]["rot"] = (-78 + 4.5 * b, 24, -14 + 2.0 * b2)
        p["left_arm"]["pos"] = (0.2, 0.35 - 0.18 * b, -0.45)
        p["right_leg"]["rot"] = (20 + 2 * b2, 10, 6)
        p["left_leg"]["rot"] = (-24 - 2 * b2, 12, -5)
        return p
    return _bake_cycle(L, pose, lambda phi: list(LEGS), lambda phi: 0.0)


def _walk_run_forward(L, lean, stride_mul, squat, lift_h, arm_amp, flight):
    def pose(phi):
        W2 = 2 * math.pi
        ph_b, ph_h, ph_a = phi - 0.03, phi - 0.07, phi - 0.05
        s_b = math.sin(W2 * ph_b)
        c2_b = math.cos(2 * W2 * (ph_b - 0.04))
        s_a = math.sin(W2 * ph_a)
        p = _full_pose()
        p["low_anchor"]["rot"] = (lean, 0, 0)
        p["low_body"]["rot"] = (10 + 3.0 * c2_b, -10 * s_b, 2.5 * s_b)
        p["low_body"]["pos"] = (0, 0, -0.6)
        p["body"]["rot"] = (4 + 2.0 * c2_b, 16 * math.sin(W2 * (ph_b - 0.02)), -2.5 * s_b)
        p["head"]["rot"] = (-(lean * 0.72) - 2.5 * math.cos(2 * W2 * (ph_h - 0.04)), 8 * math.sin(W2 * ph_h), -2 * math.sin(W2 * ph_h))
        # Brazos boxeador/marcial anime (guardia alta o braceo potente)
        p["right_arm"]["rot"] = (-38 + arm_amp * s_a, -12 + 6 * s_a, 18)
        p["right_arm"]["pos"] = (-0.15, 0.30, -0.35 - 0.25 * s_a)
        p["left_arm"]["rot"] = (-42 - arm_amp * s_a, 12 + 6 * s_a, -18)
        p["left_arm"]["pos"] = (0.15, 0.30, -0.35 + 0.25 * s_a)
        for leg, ph, side in (("right_leg", phi, 1), ("left_leg", (phi + 0.5) % 1.0, -1)):
            w = A.leg_world(ph) * stride_mul
            lift = lift_h * (math.sin(math.pi * (ph - 0.36) / 0.52) ** 1.5) if 0.36 < ph < 0.88 else 0.0
            p[leg]["rot"] = (w - lean, 0, side * 3.5)
            p[leg]["pos"] = (0, squat + 0.55 * (c2_b + 1) / 2 + lift, 0)
        return p
    def planted(phi):
        pl = []
        if phi <= 0.30 or phi >= 0.999:
            pl.append("right_leg")
        if 0.50 <= phi <= 0.80:
            pl.append("left_leg")
        return pl
    def air(phi):
        if flight <= 0:
            return 0.0
        a = 0.0
        for c in (0.40, 0.90):
            d = min(abs(phi - c), 1 - abs(phi - c))
            if d < 0.10:
                a += flight * math.cos(math.pi * d / 0.20) ** 2
        return a
    return _bake_cycle(L, pose, planted, air)


def _walk_run_back(L, lean_back, stride_mul, squat, lift_h, arm_amp):
    def pose(phi):
        W2 = 2 * math.pi
        s_b = math.sin(W2 * phi)
        c2_b = math.cos(2 * W2 * phi)
        p = _full_pose()
        p["low_anchor"]["rot"] = (lean_back, 0, 0)
        p["low_body"]["rot"] = (-4 + 2.5 * c2_b, 10 * s_b, -2 * s_b)
        p["body"]["rot"] = (6 + 2.0 * c2_b, -12 * s_b, 2 * s_b)
        p["head"]["rot"] = (-lean_back * 0.65 + 4, 6 * s_b, 0)
        p["right_arm"]["rot"] = (-56 + arm_amp * 0.55 * s_b, -14, 18)
        p["right_arm"]["pos"] = (-0.2, 0.32, -0.42)
        p["left_arm"]["rot"] = (-68 - arm_amp * 0.55 * s_b, 20, -16)
        p["left_arm"]["pos"] = (0.2, 0.32, -0.45)
        for leg, ph, side in (("right_leg", phi, 1), ("left_leg", (phi + 0.5) % 1.0, -1)):
            # Ciclo limpio hacia atrás: pie atrás apoya (0.0..0.38) y se recoge arriba (0.36..0.94)
            w = -34 * stride_mul * math.cos(W2 * ph)
            lift = lift_h * (math.sin(math.pi * (ph - 0.32) / 0.62) ** 1.3) if 0.32 < ph < 0.94 else 0.0
            p[leg]["rot"] = (w - lean_back, 0, side * 4)
            p[leg]["pos"] = (0, squat + 0.45 * (c2_b + 1) / 2 + lift, 0)
        return p
    def planted(phi):
        pl = []
        if phi <= 0.32 or phi >= 0.999:
            pl.append("right_leg")
        if 0.50 <= phi <= 0.82:
            pl.append("left_leg")
        return pl
    def air(phi):
        a = 0.0
        for c in (0.41, 0.91):
            d = min(abs(phi - c), 1 - abs(phi - c))
            if d < 0.09:
                a += 0.45 * math.cos(math.pi * d / 0.18) ** 2
        return a
    return _bake_cycle(L, pose, planted, air)


def _strafe_cycle(L, side_sign, hip_yaw, bank_roll, swing_z, step_x, squat, lift_h, bob):
    # side_sign = -1 (izquierda +X), +1 (derecha -X)
    def pose(phi):
        W2 = 2 * math.pi
        s = math.sin(W2 * phi)
        c2 = math.cos(2 * W2 * phi)
        s_half_r = math.sin(math.pi * (phi - 0.32) / 0.62) ** 1.3 if 0.32 < phi < 0.94 else 0.0
        l_ph = (phi + 0.5) % 1.0
        s_half_l = math.sin(math.pi * (l_ph - 0.32) / 0.62) ** 1.3 if 0.32 < l_ph < 0.94 else 0.0
        p = _full_pose()
        p["low_anchor"]["rot"] = (10, 0, 0)
        p["low_body"]["rot"] = (4 + 2.0 * c2, side_sign * hip_yaw + 4 * s, -side_sign * bank_roll)
        p["body"]["rot"] = (4 + 1.5 * c2, -side_sign * (hip_yaw * 0.55) - 4 * s, side_sign * (bank_roll * 0.5))
        p["head"]["rot"] = (-10 - 1.5 * c2, -side_sign * (hip_yaw * 0.45), side_sign * (bank_roll * 0.35))
        p["right_arm"]["rot"] = (-54 + 8 * s, -14, 18 - side_sign * 4)
        p["right_arm"]["pos"] = (-0.2, 0.34, -0.45)
        p["left_arm"]["rot"] = (-68 - 8 * s, 20, -16 - side_sign * 4)
        p["left_arm"]["pos"] = (0.2, 0.34, -0.45)
        # Piernas alternando zancada lateral limpia sin enterrarse
        rx_a = 8 + 10 * math.cos(W2 * phi)
        lx_a = 8 + 10 * math.cos(W2 * l_ph)
        p["right_leg"]["rot"] = (rx_a, -side_sign * 10, 5 + swing_z * s)
        p["right_leg"]["pos"] = (-step_x * s, squat + bob * (1 - c2) * 0.5 + lift_h * s_half_r, 0)
        p["left_leg"]["rot"] = (lx_a, -side_sign * 10, -5 - swing_z * s)
        p["left_leg"]["pos"] = (step_x * s, squat + bob * (1 - c2) * 0.5 + lift_h * s_half_l, 0)
        return p
    def planted(phi):
        pl = []
        if phi <= 0.32 or phi >= 0.999:
            pl.append("right_leg")
        if 0.50 <= phi <= 0.82:
            pl.append("left_leg")
        return pl
    def air(phi):
        a = 0.0
        for c in (0.41, 0.91):
            d = min(abs(phi - c), 1 - abs(phi - c))
            if d < 0.09:
                a += 0.45 * math.cos(math.pi * d / 0.18) ** 2
        return a
    return _bake_cycle(L, pose, planted, air)


def bake_caminar():      return _walk_run_forward(0.76, 8.0, 0.62, 0.6, 1.3, 28.0, 0.0)
def bake_correr():       return _walk_run_forward(0.58, 22.0, 1.00, 1.8, 2.3, 46.0, 0.48)
def bake_caminar_atras():return _walk_run_back(0.76, -4.0, 0.58, 0.6, 1.2, 16.0)
def bake_correr_atras(): return _walk_run_back(0.58, -10.0, 0.90, 1.4, 2.0, 26.0)
def bake_caminar_izq():  return _strafe_cycle(0.72, -1.0, 22.0, 6.0, 12.0, 0.55, 0.8, 1.2, 0.4)
def bake_caminar_der():  return _strafe_cycle(0.72,  1.0, 22.0, 6.0, 12.0, 0.55, 0.8, 1.2, 0.4)
def bake_correr_izq():   return _strafe_cycle(0.58, -1.0, 30.0, 11.0, 18.0, 0.85, 1.4, 2.0, 0.6)
def bake_correr_der():   return _strafe_cycle(0.58,  1.0, 30.0, 11.0, 18.0, 0.85, 1.4, 2.0, 0.6)


def bake_salto():
    L = 0.62
    keys = [
        (0.00, "sp", P(lb=(18, 14, 0), hd=(-10, -14, 0), ra=(-30, -10, 20), al=(-46, 14, -18),
                       rl=(32, 6, 6), ll=(-28, 6, -5), rlp=(0, 1.6, 0), llp=(0, 1.6, 0))),
        (0.14, "out", P(la=(-10, 0, 0), lb=(-8, 8, 0), hd=(-18, -8, 0), ra=(-64, -12, 28), al=(-74, 16, -26),
                        rl=(-56, 0, 8), ll=(34, 0, -6), rlp=(0, 2.2, 0), llp=(0, 0.8, 0))),
        (0.38, "sp", P(la=(-6, 0, 0), lb=(4, 12, 0), hd=(-10, -10, 0), ra=(-52, -12, 24), al=(-62, 16, -22),
                       rl=(-42, 0, 8), ll=(26, 0, -6), rlp=(0, 1.8, 0), llp=(0, 0.6, 0))),
        (L, "io", P(la=(4, 0, 0), lb=(8, 10, 0), hd=(8, -10, 0), ra=(-42, -8, 28), al=(-42, 8, -28),
                    rl=(-28, 0, 8), ll=(22, 0, -8), rlp=(0, 1.4, 0), llp=(0, 0.6, 0))),
    ]
    return bake(Timeline(keys), L, False, lambda t: [], free_air=True)


def bake_caida():
    L = 0.75
    def pose(phi):
        w = 2 * math.pi * phi
        s = math.sin(w)
        c = math.cos(w)
        p = _full_pose(RB_GUARD)
        p["low_anchor"]["rot"] = (10 + 3 * s, 0, 0)
        p["low_body"]["rot"] = (12, 8 + 4 * c, 3 * s)
        p["body"]["rot"] = (6, -6 - 3 * c, -2 * s)
        p["head"]["rot"] = (14 + 3 * s, 0, 0)
        p["right_arm"]["rot"] = (-44 + 8 * s, -8, 36 + 5 * c)
        p["left_arm"]["rot"] = (-44 - 8 * s, 8, -36 - 5 * c)
        p["right_leg"]["rot"] = (-34 + 6 * s, 0, 10)
        p["right_leg"]["pos"] = (0, 1.6, 0)
        p["left_leg"]["rot"] = (24 - 6 * s, 0, -10)
        p["left_leg"]["pos"] = (0, 0.8, 0)
        return p
    n = int(math.floor(L * A.FPS + 1e-6))
    times = [i / A.FPS for i in range(n + 1)]
    frames = [[t, pose(0.0 if abs(t - L) < 1e-9 else (t / L) % 1.0)] for t in times]
    out = A.finish_frames(frames, lambda t: [], lambda t: 0.0, loop=False, free_air=True)
    out[-1][1] = copy.deepcopy(out[0][1])
    return out


def bake_aterrizaje():
    L = 0.26
    keys = [
        (0.00, "out", P(lb=(18, 12, 0), hd=(6, -12, 0), ra=(-36, -10, 26), al=(-52, 14, -24),
                        rl=(34, 6, 7), ll=(-30, 8, -6), rlp=(0, 1.8, 0), llp=(0, 1.8, 0))),
        (0.11, "sp", P(lb=(22, 16, 0), hd=(-2, -16, 0), ra=(-42, -12, 22), al=(-58, 18, -20),
                       rl=(38, 6, 7), ll=(-34, 8, -6), rlp=(0, 2.0, 0), llp=(0, 2.0, 0))),
        (L, "io", g_copy()),
    ]
    return bake(Timeline(keys), L, False, lambda t: list(LEGS))


def bake_aterrizaje_duro():
    L = 0.50
    keys = [
        (0.00, "out", P(la=(10, 0, 0), lb=(32, -18, 0), hd=(22, 16, 0),
                        ra=(-54, 0, 24), al=(38, 0, -28),
                        rl=(48, 6, 8), ll=(-42, 6, -6), rlp=(0, 2.6, 0), llp=(0, 2.4, 0))),
        (0.18, "sp", P(la=(12, 0, 0), lb=(36, -16, 0), hd=(18, 14, 0),
                       ra=(-62, 0, 20), al=(44, 0, -24),
                       rl=(52, 6, 8), ll=(-46, 6, -6), rlp=(0, 2.8, 0), llp=(0, 2.6, 0))),
        (0.34, "io", P(lb=(16, 8, 0), hd=(-4, -8, 0), ra=(-52, -10, 20), al=(-62, 16, -18),
                       rl=(24, 6, 6), ll=(-26, 8, -5), rlp=(0, 1.0, 0), llp=(0, 1.0, 0))),
        (L, "io", g_copy()),
    ]
    return bake(Timeline(keys), L, False, lambda t: list(LEGS))


# ============================================================================= 4 ESQUIVES DIRECCIONALES (Battlegrounds)
def bake_esquive():
    L = 0.56
    keys = [
        (0.00, "sp", g_copy()),
        # Salida baja explosiva adelante (0.08 -> 0.34)
        (0.10, "out", P(la=(16, 0, 0), lb=(24, -18, 0), bd=(6, 12, 0), hd=(-26, 8, 0),
                        ra=(44, -10, 28), al=(48, 10, -28),
                        rl=(34, 6, 6), ll=(-38, 6, -5), rlp=(0, 1.4, 0), llp=(0, 1.8, 0))),
        (0.32, "sp", P(la=(12, 0, 0), lb=(20, -14, 0), bd=(4, 10, 0), hd=(-20, 6, 0),
                       ra=(32, -8, 24), al=(-54, 14, -22),
                       rl=(-28, 8, 6), ll=(26, 8, -5), rlp=(0, 1.0, 0), llp=(0, 1.4, 0))),
        # Desacelera entrando directo en guardia marcial (0.46 -> 0.56)
        (0.46, "io", P(la=(4, 0, 0), lb=(12, 18, 0), hd=(-8, -18, 0),
                       ra=(-50, -14, 20), al=(-66, 20, -18), rl=(22, 8, 6), ll=(-24, 8, -5))),
        (L, "io", g_copy()),
    ]
    planted = lambda t: [] if 0.06 < t < 0.42 else list(LEGS)
    air = lambda t: 0.70 * math.sin(math.pi * (t - 0.06) / 0.36) if 0.06 < t < 0.42 else 0.0
    return bake(Timeline(keys), L, False, planted, None, air)


def bake_esquive_atras():
    L = 0.42
    keys = [
        (0.00, "sp", g_copy()),
        # Impulso acrobático hacia atrás mirando al frente con mano cerca del visor
        (0.14, "out", P(la=(-10, 0, 0), lb=(-18, -16, 0), bd=(4, 12, 0), hd=(16, 6, 0),
                        ra=(-116, -24, -22), rap=(-0.8, 1.3, -0.4), al=(24, 0, -28),
                        rl=(36, 10, 8), ll=(-28, -10, -8), rlp=(0, 2.0, 0), llp=(0, 1.4, 0))),
        (0.28, "sp", P(la=(4, 0, 0), lb=(10, -10, 0), hd=(-8, 8, 0),
                       ra=(-68, -14, 18), rap=(0, 0, 0), al=(-56, 18, -18),
                       rl=(-24, 10, 6), ll=(24, -12, -6))),
        (L, "io", g_copy()),
    ]
    planted = lambda t: [] if 0.05 < t < 0.28 else list(LEGS)
    air = lambda t: 0.90 * math.sin(math.pi * (t - 0.05) / 0.23) if 0.05 < t < 0.28 else 0.0
    return bake(Timeline(keys), L, False, planted, None, air)


def _bake_esquive_lateral(sign_left):
    # sign_left = +1 (izq) | -1 (der)
    L = 0.34
    s = sign_left
    keys = [
        (0.00, "sp", g_copy()),
        (0.11, "out", P(la=(6, 0, 0), lb=(14, -32 * s, 20 * s), bd=(4, 18 * s, -10 * s), hd=(-8, 14 * s, -8 * s),
                        ra=(-58 if s > 0 else 28, -16, -22 if s > 0 else 28),
                        al=(28 if s > 0 else -58, 16, -28 if s > 0 else 22),
                        rl=(-22 if s > 0 else 20, 8, 22 if s < 0 else -10),
                        ll=(20 if s > 0 else -22, -8, -22 if s > 0 else 10),
                        rlp=(-0.6 * (-s), 1.4, 0), llp=(0.6 * s, 1.4, 0))),
        (0.22, "sp", P(lb=(10, -10 * s, 8 * s), bd=(4, 8 * s, 0), hd=(-6, 6 * s, 0),
                       ra=(-52, -16, 18), al=(-68, 22, -16), rl=(-16, 10, 6), ll=(18, -10, -5))),
        (L, "io", g_copy()),
    ]
    planted = lambda t: [] if 0.04 < t < 0.22 else list(LEGS)
    air = lambda t: 0.75 * math.sin(math.pi * (t - 0.04) / 0.18) if 0.04 < t < 0.22 else 0.0
    return bake(Timeline(keys), L, False, planted, None, air)


def bake_esquive_izq(): return _bake_esquive_lateral(1.0)
def bake_esquive_der(): return _bake_esquive_lateral(-1.0)


# ============================================================================= WALL COMBO REDBIRD ("VISOR CARMESÍ", 1.80s)
def bake_wall_combo():
    L = 1.80
    keys = [
        (0.00, "sp", g_copy()),
        # Armado rápido gancho izquierdo al costado
        (0.08, "sp", P(lb=(12, -30, 0), bd=(4, -14, 0), hd=(-8, 30, 0),
                       al=(-36, 14, -26), ra=(-34, -8, 18), rl=(-14, 0, 5), ll=(16, 0, -4))),
        # HIT 1 (0.18s): Gancho izquierdo pesado hundiendo costillas contra el muro
        (0.18, "out", P(la=(8, 0, 0), lb=(16, 36, 0), bd=(6, 20, 0), hd=(-10, -34, 0),
                        al=(-94, -12, -6), alp=(0, 0.4, -1.2), ra=(28, 0, 20),
                        rl=(26, 6, 5), ll=(-28, 8, -4))),
        # Recoil giro derecho
        (0.30, "sp", P(lb=(12, 36, 0), bd=(4, 18, 0), hd=(-8, -34, 0),
                       ra=(-30, 14, 28), al=(-68, 16, -16), rl=(22, 0, 6), ll=(-24, 0, -5))),
        # HIT 2 (0.42s): Derechazo cruzado ascendiendo al mentón contra el ladrillo
        (0.42, "out", P(la=(8, 0, 0), lb=(14, -40, 0), bd=(4, -22, 0), hd=(-14, 38, 0),
                        ra=(-116, 16, 6), rap=(0, 0.5, -1.2), al=(34, 0, -22),
                        rl=(-28, -8, 5), ll=(28, -4, -4))),
        # Prepara rodillazo/patada frontal aplastante (0.55s)
        (0.55, "sp", P(lb=(10, 20, 0), hd=(-8, -18, 0), ra=(-42, 0, 26), al=(-42, 0, -26), rl=(24, 0, 6), ll=(-14, 0, -5))),
        # HIT 3 (0.68s): Rodillazo / patada clavándolo plano en el muro
        (0.68, "out", P(la=(-10, 0, 0), lb=(-12, -16, 0), bd=(2, -10, 0), hd=(-12, 16, 0),
                        ra=(32, 0, 32), al=(32, 0, -32),
                        rl=(-88, 0, 8), ll=(20, 0, -6), rlp=(0, 2.0, 0), llp=(0, 0.0, 0))),
        # Paso atrás frío y 2 dedos al borde del visor concentrando rayo carmesí (0.94 -> 1.24s)
        (0.94, "sp", vt_copy()),
        (1.22, "io", P(la=(4, 0, 0), lb=(12, -16, 0), bd=(4, -8, 0), hd=(-6, 18, 0),
                       ra=(-128, -28, -26), rap=(-0.9, 1.4, -0.5), al=(24, 0, -18),
                       rl=(24, 6, 7), ll=(-24, 8, -6), rlp=(0, 0.8, 0), llp=(0, 0.8, 0))),
        # HIT FINAL (1.32s): CAÑÓN ÓPTICO A QUEMARROPA QUE ESTALLA LA PARED
        (1.32, "out", P(la=(8, 0, 0), lb=(18, -14, 0), bd=(4, -8, 0), hd=(-18, 16, 0),
                        ra=(-134, -26, -28), rap=(-0.9, 1.4, -0.5), al=(48, 0, -32),
                        rl=(32, 6, 8), ll=(-34, 8, -7), rlp=(0, 1.2, 0), llp=(0, 1.2, 0))),
        (1.54, "sp", P(lb=(6, 4, 0), hd=(-8, -4, 0), ra=(-110, -16, -18), rap=(-0.4, 0.8, -0.3), al=(-32, 10, -16))),
        (L, "io", g_copy()),
    ]
    def planted(t):
        if 0.60 < t < 0.78:
            return []
        return list(LEGS)
    def air(t):
        if 0.60 < t < 0.78:
            return 0.55 * math.sin(math.pi * (t - 0.60) / 0.18)
        return 0.0
    def extra(t, p):
        if 1.00 <= t <= 1.50:
            mag = 2.8 if t >= 1.30 else 1.2
            add(p, "head", "rot", (shake(t, mag), shake(t, 0.7 * mag, 1), 0))
    return bake(Timeline(keys), L, False, planted, extra, air)


def bake_wall_combo_victima():
    L = 1.80
    keys = [
        (0.00, "sp", P(la=(-12, 0, 0), lb=(-14, 0, 0), bd=(6, 0, 0), hd=(10, 0, 0),
                       ra=(-18, 0, 48), al=(-18, 0, -48), rl=(12, 0, 6), ll=(12, 0, -6))),
        # Hit 1 (0.18s): costado izquierdo
        (0.18, "out", P(la=(-14, 0, 0), lb=(-16, 16, 0), bd=(20, -14, -8), hd=(-24, -16, -10),
                        ra=(-32, 0, 58), al=(-22, 0, -52), rl=(-10, 0, 10), ll=(-8, 0, -10))),
        # Hit 2 (0.42s): mentón derecho arriba
        (0.42, "out", P(la=(-14, 0, 0), lb=(-18, -18, 0), bd=(18, 16, 8), hd=(-36, 22, 12),
                        ra=(-26, 0, 54), al=(-36, 0, -60), rl=(-12, 0, 10), ll=(-10, 0, -10))),
        # Hit 3 (0.68s): pecho aplastado al muro
        (0.68, "out", P(la=(-16, 0, 0), lb=(-18, 0, 0), bd=(26, 0, 0), hd=(-28, 0, 0),
                        ra=(-40, 0, 62), al=(-40, 0, -62), rl=(-16, 0, 12), ll=(-14, 0, -12))),
        # Desesperado pegado al muro mirando la carga del visor (0.94 -> 1.26)
        (0.96, "io", P(la=(-10, 0, 0), lb=(8, 0, 0), bd=(16, 0, 0), hd=(18, 0, 0),
                       ra=(10, 0, 30), al=(10, 0, -30), rl=(-22, 0, 8), ll=(-22, 0, -8))),
        (1.24, "sp", P(la=(-12, 0, 0), lb=(-12, 0, 0), bd=(4, 0, 0), hd=(-14, 0, 0),
                       ra=(-46, 0, 36), al=(-46, 0, -36))),
        # IMPACTO ÓPTICO FINAL (1.32s): Empotrado y reventado hacia afuera
        (1.34, "out", P(la=(-24, 0, 0), lb=(-28, 0, 0), bd=(-22, 0, 0), hd=(-52, 0, 0),
                        ra=(-50, 0, 74), al=(-50, 0, -74), rl=(-26, 0, 14), ll=(-22, 0, -14))),
        (L, "io", P(la=(-30, 0, 0), lb=(-24, 0, 0), bd=(-16, 0, 0), hd=(-36, 0, 0),
                    ra=(-38, 0, 66), al=(-38, 0, -66), rl=(-20, 0, 14), ll=(-18, 0, -14))),
    ]
    def extra(t, p):
        for c in (0.18, 0.42, 0.68, 1.32):
            if c <= t <= c + 0.12:
                a = 1 - (t - c) / 0.12
                mag = 3.4 if c == 1.32 else 1.8
                add(p, "low_body", "rot", (shake(t, mag * a), shake(t, mag * a, 1), 0))
    return bake(Timeline(keys), L, False, lambda t: [], extra, free_air=True)



# ============================================================================= DESPERTAR (ULTI)
# Activación (2.90 s) · sincronizada con personajes/redbird/Skills/Ulti/Code/despertar_redbird.js:
#   0.00 guardia · 0.30 baja la cabeza y lleva la mano al visor · 0.30–1.20 carga encorvado (la vibración crece)
#   1.20 anticipación (se hunde) · 1.42 ESTALLIDO: cabeza atrás, pecho afuera, brazo izq. abierto (rayo al cielo)
#   1.42–2.25 sostiene el rayo temblando · 2.50 corta y mira al frente · 2.90 guardia
def bake_despertar_activacion():
    L = 2.90
    keys = [
        (0.00, "sp", g_copy()),
        (0.30, "sp", P(la=(2, 0, 0), lb=(14, -10, 0), bd=(4, -6, 0), hd=(14, 14, 0),
                       ra=(-128, -28, -26), rap=(-0.9, 1.4, -0.5), al=(10, 0, -10),
                       rl=(18, 4, 6), ll=(-22, 6, -5), rlp=(0, 0.8, 0), llp=(0, 0.8, 0))),
        (0.80, "sp", P(lb=(18, -6, 0), bd=(5, -4, 0), hd=(16, 10, 0), al=(20, 6, -18), rlp=(0, 1.4, 0), llp=(0, 1.4, 0))),
        (1.20, "in", P(la=(4, 0, 0), lb=(22, -4, 0), bd=(6, 0, 0), hd=(18, 6, 0), al=(28, 8, -22),
                       rl=(22, 4, 8), ll=(-26, 6, -7), rlp=(0, 2.2, 0), llp=(0, 2.2, 0))),
        (1.42, "out", P(la=(-6, 0, 0), lb=(-18, 0, 0), bd=(-8, 0, 0), hd=(-42, 8, 0),
                        ra=(-140, -26, -28), al=(-20, 10, -95),
                        rl=(10, 4, 14), ll=(-14, 6, -14), rlp=(0, 0.4, 0), llp=(0, 0.4, 0))),
        (1.75, "sp", P(lb=(-20, 0, 0), hd=(-46, 6, 0), al=(-24, 10, -100))),
        (2.25, "io", P(lb=(-18, 0, 0), hd=(-44, 6, 0), al=(-22, 10, -98))),
        (2.50, "out", P(la=(2, 0, 0), lb=(14, 8, 0), bd=(3, 6, 0), hd=(4, -10, 0), ra=(-96, -20, 4), rap=(-0.3, 0.6, -0.2),
                        al=(-58, 20, -20), rl=(16, 6, 6), ll=(-20, 8, -5), rlp=(0, 0.8, 0), llp=(0, 0.8, 0))),
        (L, "io", g_copy()),
    ]
    def extra(t, p):
        if 0.30 <= t <= 1.20:   # la vibración crece mientras carga
            k = (t - 0.30) / 0.90
            add(p, "head", "rot", (shake(t, 1.6 * k), shake(t, 1.2 * k, 1), 0))
            add(p, "low_body", "rot", (shake(t, 1.1 * k, 2), 0, 0))
            add(p, "left_arm", "rot", (shake(t, 2.4 * k, 3), 0, shake(t, 1.6 * k, 4)))
        if 1.42 <= t <= 2.25:   # sostiene el rayo: tiembla fuerte
            add(p, "head", "rot", (shake(t, 2.4), shake(t, 1.4, 5), 0))
            add(p, "low_body", "rot", (shake(t, 1.4, 6), 0, 0))
            add(p, "left_arm", "rot", (shake(t, 2.6, 7), 0, shake(t, 2.2, 8)))
    return bake(Timeline(keys), L, False, lambda t: list(LEGS), extra)


# Guadaña Carmesí (1.62 s) · rbGuadana: carga hasta 0.42, vueltas 0.42–0.92 y 0.92–1.42 (el giro lo hace el código con f.yaw)
def bake_despertar_guadana():
    L = 1.62
    keys = [
        (0.00, "sp", g_copy()),
        (0.18, "sp", P(la=(4, 0, 0), lb=(24, -30, 0), bd=(6, -20, 0), hd=(14, 30, 0),
                       ra=(-128, -28, -26), rap=(-0.9, 1.4, -0.5), al=(30, 10, -30),
                       rl=(20, 6, 14), ll=(-24, 6, -14), rlp=(0, 1.8, 0), llp=(0, 1.8, 0))),
        (0.36, "in", P(lb=(30, -40, 0), bd=(8, -26, 0), hd=(20, 36, 0), rlp=(0, 2.4, 0), llp=(0, 2.4, 0))),
        (0.44, "out", P(la=(2, 0, -5), lb=(16, 24, 0), bd=(4, 18, 0), hd=(-4, -10, 0), al=(-10, 0, -92), rlp=(0, 2.0, 0), llp=(0, 2.0, 0))),
        (0.90, "sp", P(lb=(18, 26, 0), al=(-12, 0, -96))),
        (0.97, "out", P(la=(4, 0, -7), lb=(26, 30, 0), bd=(6, 20, 0), hd=(2, -12, 0), al=(-16, 0, -100), rlp=(0, 2.6, 0), llp=(0, 2.6, 0))),
        (1.42, "io", P(lb=(24, 28, 0), al=(-14, 0, -98))),
        (L, "io", g_copy()),
    ]
    def extra(t, p):
        if t < 0.42:
            add(p, "head", "rot", (shake(t, 1.4 * t / .42), shake(t, 1.0 * t / .42, 1), 0))
        if 0.44 <= t <= 1.42:
            add(p, "head", "rot", (shake(t, 1.8, 2), shake(t, 1.2, 3), 0))
            add(p, "left_arm", "rot", (shake(t, 1.6, 4), 0, shake(t, 2.4, 5)))
            add(p, "low_body", "rot", (shake(t, 1.0, 6), 0, 0))
    return bake(Timeline(keys), L, False, lambda t: list(LEGS), extra)


# Ejecutor Fantasma · tajo (0.30 s): dos latigazos de cabeza en X con la mano en el visor (rayos a 0.06 y 0.15)
def bake_despertar_fantasma_tajo():
    L = 0.30
    base = dict(lb=(20, 0, 0), bd=(4, 0, 0), ra=(-128, -28, -26), rap=(-0.9, 1.4, -0.5), al=(30, 6, -24),
                rl=(30, 6, 6), ll=(-34, 8, -6), rlp=(0, 1.2, 0), llp=(0, 1.2, 0))
    keys = [
        (0.00, "sp", P(hd=(-24, -26, 0), **base)),
        (0.065, "out", P(hd=(26, 24, 0), lb=(26, 10, 0))),
        (0.10, "sp", P(hd=(-22, 24, 0), lb=(22, 6, 0))),
        (0.155, "out", P(hd=(26, -24, 0), lb=(28, -10, 0))),
        (L, "io", P(hd=(6, 0, 0), lb=(20, 0, 0))),
    ]
    return bake(Timeline(keys), L, False, lambda t: list(LEGS))


# Ejecutor Fantasma · final (1.30 s): se toca el visor despacio, brillo a 0.35, CHASQUIDO a 0.62 (las X detonan)
def bake_despertar_fantasma_final():
    L = 1.30
    keys = [
        (0.00, "sp", g_copy()),
        (0.35, "io", P(la=(2, 0, 0), lb=(10, -14, 0), bd=(2, -8, 0), hd=(10, 18, 0),
                       ra=(-128, -28, -26), rap=(-0.9, 1.4, -0.5), al=(18, 0, -14),
                       rl=(16, 4, 5), ll=(-18, 6, -4), rlp=(0, 0.6, 0), llp=(0, 0.6, 0))),
        (0.54, "in", P(hd=(20, 18, 0), lb=(14, -14, 0), rlp=(0, 1.0, 0), llp=(0, 1.0, 0))),
        (0.62, "out", P(la=(-2, 0, 0), lb=(-4, -26, 0), bd=(0, -14, 0), hd=(-12, -20, 0),
                        ra=(-30, 0, 85), rap=(0, 0, 0), al=(-30, 10, -14), rlp=(0, 0.3, 0), llp=(0, 0.3, 0))),
        (0.95, "sp", P(ra=(-26, 0, 80), hd=(-10, -18, 0))),
        (L, "io", g_copy()),
    ]
    def extra(t, p):
        if 0.35 <= t <= 0.6:
            add(p, "head", "rot", (shake(t, 1.6), shake(t, 1.0, 1), 0))
    return bake(Timeline(keys), L, False, lambda t: list(LEGS), extra)


# Prisión de Láser (2.50 s) · rbPrision: 8 barrotes entre 0.00 y 0.35 (la cabeza barre de derecha a izquierda),
# sostiene la jaula con el brazo izquierdo que se va cerrando hasta 1.90, TIRÓN a 1.92 (el anillo corta)
def bake_despertar_prision():
    L = 2.50
    keys = [(0.00, "sp", P(la=(2, 0, 0), lb=(12, 20, 0), bd=(3, 12, 0), hd=(-6, 40, 0),
                           ra=(-128, -28, -26), rap=(-0.9, 1.4, -0.5), al=(20, 0, -16),
                           rl=(18, 4, 8), ll=(-22, 6, -6), rlp=(0, 0.8, 0), llp=(0, 0.8, 0)))]
    for i in range(8):
        u = (i + .5) / 8
        keys.append((u * .35, "sp", P(hd=(6 if i % 2 == 0 else -6, 40 - 80 * u, 0), lb=(12, 20 - 40 * u, 0), bd=(3, 12 - 24 * u, 0))))
    keys += [
        (0.42, "out", P(lb=(14, 0, 0), bd=(4, 0, 0), hd=(0, 0, 0), al=(-90, 0, -30),
                        rl=(18, 4, 10), ll=(-22, 6, -10), rlp=(0, 1.2, 0), llp=(0, 1.2, 0))),
        (1.85, "in", P(lb=(20, 0, 0), hd=(8, 0, 0), al=(-96, 0, -4), rlp=(0, 1.8, 0), llp=(0, 1.8, 0))),
        (1.92, "out", P(lb=(30, -14, 0), bd=(8, -10, 0), hd=(18, 6, 0), al=(30, 0, -10), rlp=(0, 2.6, 0), llp=(0, 2.6, 0))),
        (2.20, "sp", P(lb=(22, -8, 0), hd=(10, 4, 0), al=(20, 0, -12), rlp=(0, 2.0, 0), llp=(0, 2.0, 0))),
        (L, "io", g_copy()),
    ]
    def extra(t, p):
        if 0.42 <= t <= 1.9:   # cuanto más se cierra la jaula, más tiembla el brazo
            k = (t - 0.42) / 1.48
            add(p, "left_arm", "rot", (shake(t, 3.0 * k, 1), shake(t, 1.6 * k, 2), shake(t, 2.4 * k, 3)))
            add(p, "head", "rot", (shake(t, 1.0 * k, 4), 0, 0))
            add(p, "low_body", "rot", (shake(t, .8 * k, 5), 0, 0))
    return bake(Timeline(keys), L, False, lambda t: list(LEGS), extra)


BUILDERS = {
    "combo_1": bake_combo1,
    "combo_2": bake_combo2,
    "combo_3": bake_combo3,
    "combo_4": bake_combo4,
    "combo_4_arriba": bake_combo4_arriba,
    "combo_4_abajo": bake_combo4_abajo,
    "habilidad_1_rayo": bake_h1,
    "habilidad_1_finisher": bake_h1_finisher,
    "habilidad_1_finisher_victima": bake_h1_finisher_victima,
    "habilidad_2_rebote": bake_h2,
    "habilidad_2_rebote_aereo": bake_h2_aereo,
    "habilidad_2_finisher": bake_h2_finisher,
    "habilidad_2_finisher_victima": bake_h2_finisher_victima,
    "habilidad_3_furia": bake_h3_furia,
    "habilidad_3_furia_combo": bake_h3_furia_combo,
    "habilidad_3_furia_combo_victima": bake_h3_furia_combo_victima,
    "habilidad_3_finisher": bake_h3_finisher,
    "habilidad_3_finisher_victima": bake_h3_finisher_victima,
    "habilidad_4_retroceso": bake_h4_retroceso,
    "habilidad_4_picado": bake_h4_picado,
    "habilidad_4_finisher": bake_h4_finisher,
    "habilidad_4_finisher_victima": bake_h4_finisher_victima,
    "idle": bake_idle,
    "idle_combate": bake_idle_combate,
    "caminar": bake_caminar,
    "caminar_atras": bake_caminar_atras,
    "caminar_izq": bake_caminar_izq,
    "caminar_der": bake_caminar_der,
    "correr": bake_correr,
    "correr_atras": bake_correr_atras,
    "correr_izq": bake_correr_izq,
    "correr_der": bake_correr_der,
    "salto": bake_salto,
    "caida": bake_caida,
    "aterrizaje": bake_aterrizaje,
    "aterrizaje_duro": bake_aterrizaje_duro,
    "esquive": bake_esquive,
    "esquive_atras": bake_esquive_atras,
    "esquive_izq": bake_esquive_izq,
    "esquive_der": bake_esquive_der,
    "wall_combo": bake_wall_combo,
    "wall_combo_victima": bake_wall_combo_victima,
    "despertar_activacion": bake_despertar_activacion,
    "despertar_guadana": bake_despertar_guadana,
    "despertar_fantasma_tajo": bake_despertar_fantasma_tajo,
    "despertar_fantasma_final": bake_despertar_fantasma_final,
    "despertar_prision": bake_despertar_prision,
}


def write_bbmodel(all_frames, mezclar=False):
    # mezclar: conserva las demás animaciones del .bbmodel (por si alguna se retocó a mano) y solo reemplaza estas
    data = json.loads((OUT if mezclar and OUT.exists() else TEMPLATE).read_text(encoding="utf-8"))
    viejas = [a for a in data.get("animations", []) if a["name"] not in all_frames] if mezclar else []
    group_uuid = {g["name"]: g["uuid"] for g in data["groups"]}
    anims = []
    for name, fr in all_frames.items():
        existing = {group_uuid[b]: {"name": b} for b in A.BONES}
        anims.append({
            "uuid": str(uuid.uuid5(uuid.NAMESPACE_URL, "blockstrike/redbird_anime/" + name)),
            "name": name, "loop": "loop" if name in LOOP_CLIPS else "once", "override": False,
            "length": round(fr[-1][0], 5), "snapping": 24,
            "selected": False, "group_name": "", "scope": 0, "anim_time_update": "", "blend_weight": "",
            "start_delay": "", "loop_delay": "",
            "animators": A.frames_to_animators(fr, fr[-1][0], existing),
        })
        print(f"  {name:32s} largo={fr[-1][0]:.2f}s  keyframes={sum(len(x['keyframes']) for x in anims[-1]['animators'].values())}")
    data["animations"] = viejas + anims
    data["name"] = "Redbird_Anime_Editar"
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
            bk = BACKUP / f"{name}.json"
            if not bk.exists():
                shutil.copy2(dst, bk)
        clip = m1.compile_clip(editar_a_juego(anim), contacts, custom_gait=(name in CUSTOM_GAIT_CLIPS))
        dst.write_text(json.dumps(clip, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"  -> {folder}/{name}.json  len={clip['length']}s  loop={clip['loop']}")
    for _ in range(5):
        r = subprocess.run([sys.executable, str(TOOLS / "actualizar_personajes.py")])
        if r.returncode == 0:
            break
        time.sleep(1.0)
    print("Listo: animaciones de Redbird actualizadas en el juego.")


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
    write_bbmodel(frames, mezclar=bool(solo))
    if solo and "--y-importar" in sys.argv:
        importar(solo)


if __name__ == "__main__":
    main()
