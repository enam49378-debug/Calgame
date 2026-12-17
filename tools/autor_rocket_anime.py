# -*- coding: utf-8 -*-
"""
Animaciones estilo Battlegrounds para Rocket (Undertale Base -> Posesión de Chara al Despertar).
Usa el motor de tools/autor_javi_ulti_anime.py (P, Timeline, bake) y compila directo a personajes/rocket/.

Uso:
  python tools/autor_rocket_anime.py --y-importar
"""
import copy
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
OUT = REPO / "blockbench" / "Rocket" / "Rocket_Chara_Editar.bbmodel"
ANIM_DIR = REPO / "personajes" / "rocket"

CLIP_FOLDER = {
    "idle": "Animation",
    "idle_combate": "Animation",
    "idle_despierto": "Animation",
    "entrada_menu": "Animation",
    "combo_1": "Ataques basicos/Animation",
    "combo_2": "Ataques basicos/Animation",
    "combo_3": "Ataques basicos/Animation",
    "combo_4": "Ataques basicos/Animation",
    "combo_4_arriba": "Ataques basicos/Animation",
    "habilidad_1_tela": "Skills/Animation/Telaraña",
    "habilidad_2_gancho": "Skills/Animation/Gancho de Seda",
    "habilidad_3_picadura": "Skills/Animation/Picadura Venenosa",
    "habilidad_4_trampas": "Skills/Animation/Trampas de Seda",
    "despertar_accion": "Skills/Ulti/Animation",
    "despertar_patas": "Skills/Animation/Patas Lanza",
    "cine_capullo": "Skills/Animation/Capullo Mortal",
    "cine_vic_capullo": "Skills/Animation/Capullo Mortal",
    "despertar_red": "Skills/Animation/Red Gigante",
    "despertar_enjambre": "Skills/Animation/Enjambre",
}

CONTACTS = {
    "combo_1": [0.11],
    "combo_2": [0.115],
    "combo_3": [0.13],
    "combo_4": [0.15],
    "combo_4_arriba": [0.145],
    "habilidad_1_tela": [0.15],
    "habilidad_2_gancho": [0.16],
    "habilidad_3_picadura": [0.16, 0.30, 0.44, 0.58],
    "habilidad_4_trampas": [0.20],
    "despertar_patas": [0.18, 0.315, 0.45, 0.585, 0.72, 0.855],
    "despertar_red": [0.22],
    "despertar_enjambre": [0.14],
}

LOOP_CLIPS = {"idle", "idle_combate", "idle_despierto"}

# Guardia base de Rocket (Alma Determinada: ágil, decidida, sin pose de araña)
RK_BASE = P(
    la=(0, 0, 0), lap=(0, 0, 0),
    lb=(4, 14, 0), lbp=(0, 0, -0.2),
    bd=(2, 4, 0), hd=(-3, -14, 0),
    ra=(-32, 6, 12), rap=(0, 0, 0),
    al=(-42, -8, -10), alp=(0, 0, 0),
    it=(0, 0, 0), it_sp=(32, 0, 0),
    rl=(12, 6, 4), rlp=(0, 0, 0),
    ll=(-14, 8, -4), llp=(0, 0, 0),
)

# Guardia de Chara (Despertar: fría, cabeza ladeada siniestra, Cuchillo Real bajo-adelante)
CH_GUARD = P(
    la=(0, 0, 0), lap=(0, 0, 0),
    lb=(10, 22, 0), lbp=(0, 0, -0.35),
    bd=(4, 6, 0), hd=(8, -18, 10),
    ra=(-48, 8, 18), rap=(0, 0, 0),
    al=(-10, -4, -14), alp=(0, 0, 0),
    it=(0, 0, 0), it_sp=(65, 0, 0),
    rl=(16, 8, 5), rlp=(0, 0, 0),
    ll=(-18, 10, -5), llp=(0, 0, 0),
)

PLANT = lambda t: list(LEGS)
def rb(): return copy.deepcopy(RK_BASE)
def cg(): return copy.deepcopy(CH_GUARD)


# ===================================================================== IDLES & MENU
def bake_idle():
    L = 1.8
    p0 = P(la=(0, 0, 0), lb=(2, 8, 0), bd=(1, 2, 0), hd=(-2, -8, 0),
           ra=(-14, 4, 8), al=(-18, -4, -8), it_sp=(20, 0, 0),
           rl=(6, 4, 3), ll=(-8, 5, -3))
    p1 = P(la=(0, 0, 0), lb=(4, 10, 0), lbp=(0, -0.35, 0), bd=(3, 3, 0), hd=(-4, -10, 2),
           ra=(-20, 6, 11), al=(-24, -6, -11), it_sp=(24, 0, 0),
           rl=(8, 4, 3), ll=(-10, 5, -3))
    return bake(Timeline([(0.0, "io", p0), (0.9, "io", p1), (L, "io", p0)]), L, True, PLANT)


def bake_idle_combate():
    L = 1.5
    p0 = rb()
    p1 = P(lb=(8, 16, 0), lbp=(0, -0.45, -0.2), bd=(4, 5, 0), hd=(-5, -16, 0),
           ra=(-40, 8, 15), al=(-50, -10, -12), it_sp=(38, 0, 0),
           rl=(15, 6, 4), ll=(-17, 8, -4))
    return bake(Timeline([(0.0, "io", p0), (0.75, "io", p1), (L, "io", p0)]), L, True, PLANT)


def bake_idle_despierto():
    L = 1.8
    p0 = cg()
    p1 = P(lb=(13, 24, 0), lbp=(0, -0.4, -0.35), bd=(6, 7, 0), hd=(12, -20, 14),
           ra=(-54, 10, 22), al=(-14, -6, -18), it_sp=(75, 0, 0),
           rl=(18, 8, 5), ll=(-20, 10, -5))
    return bake(Timeline([(0.0, "io", p0), (0.9, "io", p1), (L, "io", p0)]), L, True, PLANT)


def bake_entrada_menu():
    L = 1.6
    keys = [
        (0.00, "sp", P(lb=(14, -22, 0), lbp=(0, -0.8, 0), hd=(12, 16, 0),
                       ra=(-18, 0, 10), al=(-22, 0, -10), rl=(-16, 0, 4), ll=(18, 0, -4))),
        (0.45, "io", P(lb=(4, 6, 0), bd=(2, 2, 0), hd=(-4, -6, 0),
                       ra=(-78, -28, -12), al=(-18, 0, -10), rl=(10, 4, 4), ll=(-12, 6, -4))),
        (0.95, "sp", P(lb=(2, 10, 0), bd=(1, 4, 0), hd=(-8, -10, 0),
                       ra=(-82, -32, -14), al=(-24, -6, -14), rl=(12, 5, 4), ll=(-14, 6, -4))),
        (L, "io", rb()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


# ===================================================================== M1 COMBO
def bake_combo_1():
    L = 0.36
    keys = [
        (0.00, "sp", rb()),
        (0.06, "in", P(lb=(6, 36, 0), bd=(3, 14, 0), hd=(-4, -34, 0),
                       ra=(-112, 18, 36), it_sp=(80, 0, 0), al=(-38, 0, -14))),
        (0.12, "out", P(lb=(18, -34, 0), bd=(8, -14, 0), hd=(-8, 22, 0),
                        ra=(-62, -32, -18), it_sp=(100, 0, 0), al=(14, 0, -34),
                        rl=(22, 6, 5), ll=(-24, 8, -4))),
        (0.21, "sp", P(lb=(16, -30, 0), ra=(-56, -28, -14))),
        (L, "io", rb()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


def bake_combo_2():
    L = 0.36
    keys = [
        (0.00, "sp", rb()),
        (0.06, "in", P(lb=(8, -32, 0), bd=(3, -12, 0), hd=(-4, 24, 0),
                       al=(-110, -18, -34), ra=(-36, 10, 22), it_sp=(50, 0, 0))),
        (0.12, "out", P(lb=(18, 36, 0), bd=(8, 14, 0), hd=(-8, -26, 0),
                        al=(-64, 32, 18), ra=(16, 0, 34), it_sp=(70, 0, 0),
                        rl=(-22, 6, 5), ll=(24, 8, -4))),
        (0.22, "sp", P(lb=(15, 32, 0), al=(-58, 28, 14))),
        (L, "io", rb()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


def bake_combo_3():
    L = 0.40
    keys = [
        (0.00, "sp", rb()),
        (0.07, "in", P(lb=(12, 42, 0), hd=(-6, -36, 0), ra=(-48, 0, 28), al=(-48, 0, -28),
                       rl=(-14, 0, 4), ll=(22, 0, -4))),
        (0.14, "out", P(lb=(-10, -40, -14), bd=(-6, -14, -8), hd=(6, 30, 10),
                        ra=(24, 0, 42), al=(-56, 0, -32), it_sp=(60, 0, 0),
                        rl=(-92, 16, 14), ll=(20, 6, -6), rlp=(0, 1.4, 0))),
        (0.24, "sp", P(lb=(-6, -34, -10), rl=(-76, 12, 10))),
        (L, "io", rb()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


def bake_combo_4():
    L = 0.46
    keys = [
        (0.00, "sp", rb()),
        (0.09, "in", P(lb=(-8, 48, 0), bd=(-4, 18, 0), hd=(-6, -42, 0),
                       ra=(-152, 16, 32), it_sp=(110, 0, 0), al=(-74, -12, -16),
                       rl=(24, 8, 5), ll=(-26, 10, -5))),
        (0.16, "out", P(lb=(28, -42, 0), lbp=(0, -0.6, 0.3), bd=(12, -18, 0), hd=(-12, 26, 0),
                        ra=(-44, -44, -22), it_sp=(120, 0, 0), al=(24, 0, -48),
                        rl=(30, 6, 6), ll=(-34, 8, -5))),
        (0.28, "sp", P(lb=(24, -36, 0), ra=(-42, -36, -18))),
        (L, "io", rb()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


def bake_combo_4_arriba():
    L = 0.45
    keys = [
        (0.00, "sp", rb()),
        (0.08, "in", P(lb=(26, 28, 0), lbp=(0, -1.4, 0), bd=(10, 10, 0), hd=(-14, -20, 0),
                       ra=(14, 12, 22), it_sp=(35, 0, 0), al=(-22, 0, -24),
                       rl=(28, 6, 5), ll=(-30, 8, -5))),
        (0.15, "out", P(lb=(-18, -28, 0), lbp=(0, 0.6, 0), bd=(-10, -12, 0), hd=(-22, 18, 0),
                        ra=(-168, -16, 14), it_sp=(135, 0, 0), al=(20, 0, -46),
                        rl=(14, 6, 5), ll=(-22, 8, -5))),
        (0.26, "sp", P(lb=(-12, -22, 0), ra=(-154, -12, 12))),
        (L, "io", rb()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


# ===================================================================== BASE SKILLS
def bake_h1_corte_alma():
    L = 0.46
    keys = [
        (0.00, "sp", rb()),
        (0.10, "in", P(lb=(4, 52, 0), bd=(2, 18, 0), hd=(-6, -46, 0),
                       ra=(-96, 48, 38), it_sp=(90, 0, 0), al=(-68, -18, -18),
                       rl=(22, 8, 6), ll=(-24, 10, -5))),
        (0.16, "out", P(lb=(24, -48, 0), bd=(10, -18, 0), hd=(-10, 32, 0),
                        ra=(-82, -52, -24), it_sp=(115, 0, 0), al=(22, 0, -48),
                        rl=(28, 6, 6), ll=(-32, 8, -5))),
        (0.28, "sp", P(lb=(20, -40, 0), ra=(-76, -44, -18))),
        (L, "io", rb()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


def bake_h2_paso_det():
    L = 0.78
    keys = [
        (0.00, "sp", rb()),
        (0.08, "in", P(lb=(34, 12, 0), lbp=(0, -1.8, 0), bd=(14, 4, 0), hd=(-22, -10, 0),
                       ra=(28, 0, 24), al=(28, 0, -24), rl=(34, 6, 5), ll=(-36, 8, -5))),
        # Dash aerodinámico hacia adelante
        (0.18, "out", P(lb=(48, 0, 0), lbp=(0, -0.6, 0.5), bd=(16, 0, 0), hd=(-34, 0, 0),
                        ra=(54, 0, 26), al=(54, 0, -26), rl=(44, 0, 4), ll=(-24, 0, -4))),
        (0.44, "sp", P(lb=(44, 10, 0), bd=(14, 4, 0), hd=(-30, -8, 0),
                       ra=(46, 0, 28), al=(-40, 0, -24), rl=(38, 0, 4), ll=(-26, 0, -4))),
        # Corte cruzado rompe-guardia
        (0.54, "out", P(lb=(18, -36, 0), lbp=(0, 0, 0.2), bd=(8, -14, 0), hd=(-10, 24, 0),
                        ra=(-118, -32, -14), al=(-106, 26, 12), it_sp=(100, 0, 0),
                        rl=(24, 6, 5), ll=(-28, 8, -5))),
        (L, "io", rb()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


def bake_h3_rafaga_alma():
    L = 0.86
    keys = [
        (0.00, "sp", rb()),
        (0.10, "in", P(lb=(10, 24, 0), ra=(-64, 16, 20), al=(-52, -12, -18))),
        # 1 der
        (0.17, "out", P(lb=(18, -28, 0), bd=(6, -10, 0), hd=(-8, 18, 0),
                        ra=(-88, -12, 8), al=(10, 0, -26))),
        # 2 izq
        (0.30, "out", P(lb=(18, 28, 0), bd=(6, 10, 0), hd=(-8, -18, 0),
                        al=(-88, 12, -8), ra=(10, 0, 26))),
        # 3 der
        (0.44, "out", P(lb=(22, -32, 0), bd=(8, -12, 0), hd=(-10, 22, 0),
                        ra=(-96, -20, 4), al=(16, 0, -32))),
        # 4 pulso doble palma con Alma Roja
        (0.52, "in", P(lb=(-6, 0, 0), bd=(-4, 0, 0), hd=(-4, 0, 0),
                       ra=(-46, -24, 14), al=(-46, 24, -14))),
        (0.60, "out", P(lb=(26, 0, 0), lbp=(0, -0.4, 0.3), bd=(12, 0, 0), hd=(-14, 0, 0),
                        ra=(-92, 6, 18), al=(-92, -6, -18), rl=(26, 6, 5), ll=(-28, 8, -5))),
        (0.72, "sp", P(lb=(20, 0, 0), ra=(-82, 4, 14), al=(-82, -4, -14))),
        (L, "io", rb()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


def bake_h4_save():
    L = 0.55
    keys = [
        (0.00, "sp", rb()),
        # Toca la Estrella Dorada SAVE frente a ella
        (0.14, "io", P(lb=(6, 10, 0), bd=(2, 4, 0), hd=(-8, -10, 0),
                       ra=(-102, -8, 10), al=(-32, -8, -16))),
        (0.22, "out", P(lb=(-6, 0, 0), bd=(-4, 0, 0), hd=(-12, 0, 0),
                        ra=(-116, 12, 34), al=(-116, -12, -34),
                        rl=(14, 6, 4), ll=(-16, 8, -4))),
        (0.36, "sp", P(lb=(-4, 0, 0), ra=(-104, 10, 28), al=(-104, -10, -28))),
        (L, "io", rb()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


# ===================================================================== AWAKENING (CHARA TAKEOVER)
def bake_despertar_accion():
    L = 2.85
    keys = [
        (0.00, "sp", rb()),
        # 0.25-1.08: Rocket se agarra la cabeza luchando contra la posesión de Chara
        (0.32, "io", P(lb=(18, -6, 0), lbp=(0, -0.7, 0), bd=(10, 0, 0), hd=(22, 6, -8),
                       ra=(-132, -32, -22), al=(-132, 32, 22), rl=(18, 6, 5), ll=(-16, 8, -5))),
        (0.78, "io", P(lb=(28, 4, 0), lbp=(0, -1.2, 0), bd=(14, 0, 0), hd=(34, -4, 6),
                       ra=(-138, -36, -26), al=(-138, 36, 26), rl=(24, 6, 6), ll=(-22, 8, -6))),
        (1.10, "in", P(lb=(32, 0, 0), lbp=(0, -1.4, 0), bd=(16, 0, 0), hd=(38, 0, 0),
                       ra=(-128, -30, -20), al=(-128, 30, 20))),
        # 1.18: POSESIÓN — Chara levanta el rostro lentamente con sonrisa oscura y saca el Cuchillo Real
        (1.24, "out", P(lb=(-4, 16, 0), lbp=(0, 0, 0), bd=(-2, 6, 0), hd=(10, -14, 14),
                        ra=(-42, 10, 22), it_sp=(72, 0, 0), al=(-8, -4, -18),
                        rl=(14, 6, 5), ll=(-16, 8, -5))),
        (1.52, "in", P(lb=(-8, 44, 0), bd=(-4, 16, 0), hd=(6, -34, 12),
                       ra=(-148, 22, 36), it_sp=(115, 0, 0), al=(-22, -6, -24))),
        # 1.62: ESTALLIDO — Tajo gigante en X carmesí (LV 20)
        (1.66, "out", P(lb=(26, -42, 0), lbp=(0, -0.5, 0.2), bd=(12, -16, 0), hd=(-10, 28, 6),
                        ra=(-42, -46, -24), it_sp=(125, 0, 0), al=(24, 0, -52),
                        rl=(28, 8, 6), ll=(-32, 10, -6))),
        (2.15, "sp", P(lb=(18, -28, 0), hd=(-4, 18, 8), ra=(-48, -30, -12), it_sp=(95, 0, 0))),
        (L, "io", cg()),
    ]
    def extra(t, p):
        if 0.25 <= t <= 1.12:
            add(p, "head", "rot", (shake(t, 3.2), shake(t, 2.4, 1), shake(t, 2.0, 2)))
            add(p, "body", "rot", (shake(t, 1.4, 3), 0, 0))
    return bake(Timeline(keys), L, False, PLANT, extra)


# ===================================================================== CHARA AWAKENING SKILLS
def bake_a1_corte_infinito():
    L = 1.18
    keys = [
        (0.00, "sp", cg()),
        (0.12, "in", P(lb=(8, 42, 0), ra=(-132, 20, 34), it_sp=(100, 0, 0), al=(-24, 0, -24))),
        # 5 cortes veloces alternados
        (0.20, "out", P(lb=(18, -36, 0), ra=(-52, -38, -18), it_sp=(115, 0, 0), al=(16, 0, -34))),
        (0.33, "out", P(lb=(16, 40, 0), ra=(-136, 26, 36), it_sp=(95, 0, 0), al=(-30, 0, -22))),
        (0.46, "out", P(lb=(20, -40, 0), ra=(-46, -42, -22), it_sp=(120, 0, 0), al=(20, 0, -38))),
        (0.59, "out", P(lb=(16, 42, 0), ra=(-142, 28, 38), it_sp=(100, 0, 0), al=(-28, 0, -22))),
        (0.72, "out", P(lb=(22, -44, 0), ra=(-44, -44, -22), it_sp=(122, 0, 0), al=(24, 0, -42))),
        # 6to corte ascendente masivo (9999)
        (0.80, "in", P(lb=(28, 34, 0), lbp=(0, -1.2, 0), ra=(18, 16, 24), it_sp=(45, 0, 0))),
        (0.88, "out", P(lb=(-16, -34, 0), lbp=(0, 0.4, 0.2), bd=(-8, -14, 0), hd=(-18, 22, 8),
                        ra=(-166, -18, 16), it_sp=(140, 0, 0), al=(24, 0, -52),
                        rl=(22, 6, 5), ll=(-26, 8, -5))),
        (1.02, "sp", P(lb=(-10, -26, 0), ra=(-148, -12, 14))),
        (L, "io", cg()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


def bake_a2_erase_att():
    L = 3.30
    keys = [
        (0.00, "sp", cg()),
        # 0.12-1.15: Alza mano izquierda congelando al rival en el aire
        (0.28, "io", P(lb=(6, -18, 0), bd=(2, -6, 0), hd=(6, 16, 10),
                       al=(-98, 6, -12), ra=(-36, 8, 20), it_sp=(65, 0, 0))),
        (1.15, "sp", P(lb=(4, -14, 0), hd=(8, 14, 14), al=(-106, 8, -14), ra=(-42, 10, 22), it_sp=(70, 0, 0))),
        # 1.45-2.08: Carga brutal del Cuchillo Real sobre el hombro (ERASE =))
        (1.65, "io", P(lb=(-10, 48, 0), bd=(-6, 18, 0), hd=(4, -38, 12),
                       ra=(-164, 24, 34), it_sp=(125, 0, 0), al=(-62, -16, -24),
                       rl=(24, 8, 6), ll=(-26, 10, -6))),
        (2.08, "in", P(lb=(-14, 56, 0), bd=(-8, 22, 0), hd=(6, -44, 14),
                       ra=(-174, 28, 38), it_sp=(135, 0, 0), al=(-70, -20, -26))),
        # 2.18: CORTE GIGANTE 999999999
        (2.22, "out", P(lb=(34, -52, 0), lbp=(0, -0.9, 0.35), bd=(14, -20, 0), hd=(-12, 36, 4),
                        ra=(-32, -52, -26), it_sp=(135, 0, 0), al=(28, 0, -56),
                        rl=(32, 8, 6), ll=(-36, 10, -6))),
        (2.75, "sp", P(lb=(26, -40, 0), hd=(-4, 26, 8), ra=(-36, -40, -18), it_sp=(110, 0, 0))),
        (L, "io", cg()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


def bake_a2_erase_vic():
    L = 3.30
    keys = [
        (0.00, "sp", P(lb=(0, 0, 0), hd=(0, 0, 0), ra=(-10, 0, 10), al=(-10, 0, -10))),
        # Suspendido congelado en el aire
        (0.55, "io", P(lb=(-12, 0, 0), hd=(-14, 0, 8), ra=(-54, 0, 46), al=(-54, 0, -46),
                       rl=(16, 0, 8), ll=(-12, 0, -8))),
        (1.60, "io", P(lb=(-18, 0, 6), hd=(-18, 8, -10), ra=(-72, 0, 58), al=(-72, 0, -58),
                       rl=(22, 0, 10), ll=(-18, 0, -10))),
        # 2.18: Impacto masivo 999999999 — cuerpo arqueado hacia atrás
        (2.22, "out", P(lb=(-44, 18, -12), bd=(-22, 10, -6), hd=(-36, -14, 18),
                        ra=(-128, 0, 66), al=(-128, 0, -66), rl=(-34, 0, 14), ll=(-24, 0, -14))),
        (L, "io", P(lb=(-38, 12, -8), hd=(-28, -10, 12), ra=(-112, 0, 52), al=(-112, 0, -52))),
    ]
    def extra(t, p):
        if 0.50 <= t <= 2.12:
            add(p, "body", "rot", (shake(t, 2.0), shake(t, 2.0, 1), 0))
    return bake(Timeline(keys), L, False, PLANT, extra)


def bake_a3_juicio():
    L = 0.72
    keys = [
        (0.00, "sp", cg()),
        # Alza el Cuchillo Real invocando el círculo de 8 cuchillos
        (0.16, "io", P(lb=(-10, 14, 0), bd=(-6, 6, 0), hd=(-14, -10, 8),
                       ra=(-166, 6, 22), it_sp=(135, 0, 0), al=(-124, -12, -28))),
        # Baja el brazo dando la orden de ejecución (=))
        (0.26, "out", P(lb=(22, -22, 0), bd=(8, -8, 0), hd=(6, 16, 12),
                        ra=(-54, -18, 12), it_sp=(80, 0, 0), al=(-32, 8, -22))),
        (0.48, "sp", P(lb=(16, -16, 0), hd=(8, 12, 12), ra=(-52, -12, 14))),
        (L, "io", cg()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


def bake_a4_pero_se_nego():
    L = 0.78
    keys = [
        (0.00, "sp", cg()),
        (0.10, "in", P(lb=(10, 26, 0), hd=(6, -20, 10), ra=(-88, 14, 22), it_sp=(88, 0, 0), al=(-76, -12, -18))),
        # Barridos rápidos lanzando los 6 cuchillos perseguidores
        (0.24, "out", P(lb=(16, -24, 0), ra=(-92, -18, 10), it_sp=(95, 0, 0), al=(-22, 0, -34))),
        (0.40, "out", P(lb=(16, 24, 0), al=(-94, 18, -10), ra=(-36, 12, 26), it_sp=(65, 0, 0))),
        (0.56, "out", P(lb=(20, -28, 0), ra=(-98, -22, 8), it_sp=(102, 0, 0), al=(-16, 0, -38))),
        (L, "io", cg()),
    ]
    return bake(Timeline(keys), L, False, PLANT)


BUILDERS = {
    "idle": bake_idle,
    "idle_combate": bake_idle_combate,
    "idle_despierto": bake_idle_despierto,
    "entrada_menu": bake_entrada_menu,
    "combo_1": bake_combo_1,
    "combo_2": bake_combo_2,
    "combo_3": bake_combo_3,
    "combo_4": bake_combo_4,
    "combo_4_arriba": bake_combo_4_arriba,
    "habilidad_1_tela": bake_h1_corte_alma,
    "habilidad_2_gancho": bake_h2_paso_det,
    "habilidad_3_picadura": bake_h3_rafaga_alma,
    "habilidad_4_trampas": bake_h4_save,
    "despertar_accion": bake_despertar_accion,
    "despertar_patas": bake_a1_corte_infinito,
    "cine_capullo": bake_a2_erase_att,
    "cine_vic_capullo": bake_a2_erase_vic,
    "despertar_red": bake_a3_juicio,
    "despertar_enjambre": bake_a4_pero_se_nego,
}


def write_bbmodel(all_frames):
    data = json.loads(TEMPLATE.read_text(encoding="utf-8"))
    group_uuid = {gr["name"]: gr["uuid"] for gr in data["groups"]}
    anims = []
    for name, fr in all_frames.items():
        existing = {group_uuid[b]: {"name": b} for b in A.BONES}
        anims.append({
            "uuid": str(uuid.uuid5(uuid.NAMESPACE_URL, "blockstrike/rocket_chara/" + name)),
            "name": name, "loop": "loop" if name in LOOP_CLIPS else "once", "override": False,
            "length": round(fr[-1][0], 5), "snapping": 24,
            "selected": False, "group_name": "", "scope": 0, "anim_time_update": "", "blend_weight": "",
            "start_delay": "", "loop_delay": "",
            "animators": A.frames_to_animators(fr, fr[-1][0], existing),
        })
        print(f"  {name:24s} largo={fr[-1][0]:.2f}s")
    data["animations"] = anims
    data["name"] = "Rocket_Chara_Editar"
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("Escrito", OUT)


def importar():
    import autor_javi_m1_bg as m1
    from importar_javi_ulti_bbmodel import editar_a_juego
    data = json.loads(OUT.read_text(encoding="utf-8"))
    for anim in data["animations"]:
        name = anim["name"]
        folder = CLIP_FOLDER.get(name)
        if not folder:
            continue
        dst = ANIM_DIR / folder / f"{name}.json"
        dst.parent.mkdir(parents=True, exist_ok=True)
        contacts = CONTACTS.get(name, [])
        clip = m1.compile_clip(editar_a_juego(anim), contacts, custom_gait=False)
        dst.write_text(json.dumps(clip, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"  -> {folder}/{name}.json  len={clip['length']}s")
    for _ in range(5):
        r = subprocess.run([sys.executable, str(TOOLS / "actualizar_personajes.py")])
        if r.returncode == 0:
            break
        time.sleep(1.0)
    print("Listo: animaciones Undertale/Chara de Rocket actualizadas en el juego.")


def main():
    frames = {k: fn() for k, fn in BUILDERS.items()}
    write_bbmodel(frames)
    if "--y-importar" in sys.argv:
        importar()


if __name__ == "__main__":
    main()
