# -*- coding: utf-8 -*-
"""
Animaciones ANIME de las habilidades normales de Javicubito (las 4 teclas sin ulti), con el mismo
motor que el Ulti (tools/autor_javi_ulti_anime.py): poses clave unidas por spline, retraso de
cabeza/brazos/lanza, pies en el suelo, brazos que no atraviesan el cuerpo y lanza orientada sola.
Guía del estilo y del sistema: docs/ANIMACION_ANIME.md

Clips (los tiempos salen del código de cada habilidad en personajes/javi/Skills/Code/):
  habilidad_1_embestida   (0.64s) Lanza Relámpago: carga eléctrica -> embestida a 30 m/s (0.11-0.32) -> frena
  habilidad_1_combo       (0.46s) Lanza Relámpago al conectar: estocada clavada -> barrido 180° (0.22)
  habilidad_2_lanza_leal  (1.60s) Ráfaga de Estocadas: espiral (0.20), cruzado I->D (0.50), ascendente D->I (0.80),
                                  carga (1.02), estocada sónica (1.22)
  habilidad_3_torbellino  (1.92s) Asalto de Pértiga: carrerita, clava la lanza (0.44), gira colgado de ella,
                                  patada voladora (1.02-1.22), cae, arranca la lanza (1.54)
  habilidad_4_picado_del_dragón (1.48s) Picado del Dragón: salto mortal atrás (0.06), suspensión apuntando (0.42-0.76),
                                  lanzamiento meteórico (0.76), recibe la lanza (1.22)

Uso:
  python tools/autor_javi_habilidades_anime.py --revisar            -> informe (pies, choques)
  python tools/autor_javi_habilidades_anime.py --render X.png       -> hoja de cuadros
  python tools/autor_javi_habilidades_anime.py                      -> escribe blockbench/Javicubito/Javicubito_Habilidades_Editar.bbmodel
  python tools/autor_javi_habilidades_anime.py --importar           -> lleva al juego lo que haya en ese .bbmodel
                                                                       (respeta retoques hechos a mano en Blockbench)
"""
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
from autor_javi_ulti_anime import P, Timeline, bake, shake, add, LEGS, GUARD

REPO = TOOLS.parent
TEMPLATE = REPO / "blockbench" / "Javicubito" / "Javicubito_Ulti_Editar.bbmodel"
OUT = REPO / "blockbench" / "Javicubito" / "Javicubito_Habilidades_Editar.bbmodel"
ANIM_DIR = REPO / "personajes" / "javi"
BACKUP = REPO / "blockbench" / "Javicubito" / "_respaldo_habilidades"
CLIP_FOLDER = {   # carpeta de cada clip dentro de personajes/javi/
    "habilidad_1_embestida": "Skills/Animation/Embestida",
    "habilidad_1_combo": "Skills/Animation/Embestida",
    "habilidad_1_finisher": "Skills/Animation/Embestida",
    "habilidad_1_finisher_victima": "Skills/Animation/Embestida",
    "habilidad_2_lanza_leal": "Skills/Animation/Lanza Leal",
    "habilidad_2_finisher": "Skills/Animation/Lanza Leal",
    "habilidad_2_finisher_victima": "Skills/Animation/Lanza Leal",
    "habilidad_2_arrastre_finisher": "Skills/Animation/Lanza Leal",
    "habilidad_2_arrastre_finisher_victima": "Skills/Animation/Lanza Leal",
    "habilidad_3_torbellino": "Skills/Animation/Torbellino",
    "habilidad_3_finisher": "Skills/Animation/Torbellino",
    "habilidad_3_finisher_victima": "Skills/Animation/Torbellino",
    "habilidad_4_picado_del_dragón": "Skills/Animation/Picado del Dragón",
    "habilidad_4_finisher": "Skills/Animation/Picado del Dragón",
    "habilidad_4_finisher_victima": "Skills/Animation/Picado del Dragón",
    "entrada_mundo": "Animation",
    "wall_combo": "Animation",
    "wall_combo_victima": "Animation",
    "awk2_ejercito_prep": "Skills/Animation/Cadena de Lanza",
    "awk2_ejercito_salto": "Skills/Animation/Cadena de Lanza",
    "awk2_ejercito_lanzar": "Skills/Animation/Cadena de Lanza",
    "awk2_ejercito_caida": "Skills/Animation/Cadena de Lanza",
}

G0 = json.loads(json.dumps(GUARD))
G0["right_arm_item"]["spear"] = (22, 0, 0)


def guard(spin=0):
    g = json.loads(json.dumps(GUARD))
    g["right_arm_item"]["spear"] = (22, spin, 0)
    return g


# ============================================================================= 1) LANZA RELÁMPAGO
def bake_h1():
    L = 0.64
    keys = [
        (0.00, "sp", G0),
        # carga: se encoge y echa la lanza atrás como un taco, mano izquierda apuntando al rival
        (0.08, "sp", P(lb=(12, 30, 0), bd=(4, 10, 0), hd=(-10, -30, 0),
                       ra=(38, 0, 20), it_sp=(0, 0, 0), al=(-70, 0, -8),
                       rl=(34, 8, 6), ll=(-30, 10, -4), rlp=(0, 1.6, 0), llp=(0, 1.6, 0))),
        # EMBESTIDA: sale disparado con la lanza al frente, cuerpo tendido, brazo izquierdo atrás
        (0.12, "out", P(la=(22, 0, 0), lb=(20, -8, 0), bd=(4, -6, 0), hd=(-40, 6, 0),
                        ra=(-86, 0, 6), rap=(0, 0.3, -0.6), it_sp=(2, 0, 0), al=(62, 0, -16),
                        rl=(52, 0, 4), ll=(-46, 0, -4), rlp=(0, 0, 0), llp=(0, 1.2, 0))),
        (0.28, "sp", P(la=(24, 0, 0), lb=(21, -8, 0), hd=(-42, 6, 0), ra=(-88, 0, 6), al=(66, 0, -16),
                       rl=(56, 0, 4), ll=(-40, 0, -4))),
        # frenada: clava los talones y se echa atrás, polvo
        (0.36, "out", P(la=(-6, 0, 0), lb=(4, -14, 0), bd=(0, -4, 0), hd=(-6, 10, 0),
                        ra=(-62, 0, 10), rap=(0, 0, 0), al=(20, 0, -40),
                        rl=(30, 0, 6), ll=(-40, 0, -4), rlp=(0, 1.2, 0), llp=(0, 0.6, 0))),
        # se recupera girando la lanza (floreo) hasta la guardia
        (0.48, "sp", P(la=(0, 0, 0), lb=(6, 8, 0), hd=(-6, -12, 0), ra=(-40, 2, 14), it_sp=(-20, 200, 0),
                       al=(-20, -4, -10), rlp=(0, 0.4, 0), llp=(0, 0.2, 0))),
        (L, "io", guard(360)),
    ]
    tl = Timeline(keys)

    def extra(t, p):
        if t < 0.11:   # chispa de carga: tiembla de tensión
            add(p, "body", "rot", (shake(t, 1.2), 0, 0))
            add(p, "right_arm", "rot", (shake(t, 1.5, 2), 0, 0))
        if 0.12 <= t <= 0.30:   # vibración de velocidad
            add(p, "low_body", "rot", (shake(t, 0.8), shake(t, 0.6, 1), 0))
            add(p, "left_arm", "rot", (shake(t, 3.0, 2), 0, 0))

    def planted(t):
        if 0.12 < t < 0.31:
            return []
        return list(LEGS)

    def air(t):
        return 0.9 * math.sin(math.pi * (t - 0.12) / 0.19) if 0.12 < t < 0.31 else 0.0

    return bake(tl, L, False, planted, extra, air)


def bake_h1_combo():
    """Se reproduce desde el impacto de la embestida: clavada -> barrido relámpago 180° (0.22) -> listo para M1."""
    L = 0.46
    keys = [
        # clavado en el rival (sigue la pose de la embestida, ya frenado)
        (0.00, "sp", P(la=(14, 0, 0), lb=(18, -8, 0), bd=(4, -6, 0), hd=(-34, 6, 0),
                       ra=(-86, 0, 6), rap=(0, 0.3, -0.4), it_sp=(2, 0, 0), al=(50, 0, -16),
                       rl=(44, 0, 4), ll=(-38, 0, -4), rlp=(0, 0.8, 0), llp=(0, 0.8, 0))),
        # se carga para el barrido: gira el torso a la derecha llevando la lanza atrás-derecha
        (0.14, "in", P(la=(4, 0, 0), lb=(10, 44, 0), bd=(4, 18, 0), hd=(-14, -46, 0),
                       ra=(-80, 0, 18), rap=(0, 0, 0), it_sp=(4, 0, 0), al=(-40, 0, -30),
                       rl=(30, 10, 6), ll=(-32, 14, -4), rlp=(0, 1.4, 0), llp=(0, 1.4, 0))),
        # BARRIDO 180°: de derecha a izquierda, lanza horizontal, cuerpo bajo
        (0.19, "out", P(lb=(14, -48, 0), bd=(6, -20, 0), hd=(-18, 40, 0),
                        ra=(-84, 0, 4), it_sp=(6, 0, 0), al=(30, 0, -50),
                        rl=(30, -10, 6), ll=(-32, -6, -4))),
        (0.32, "sp", P(lb=(12, -52, 0), bd=(6, -22, 0), ra=(-80, 0, 2), al=(34, 0, -54))),
        # vuelve a guardia lista para el M1
        (L, "io", G0),
    ]
    tl = Timeline(keys)

    def extra(t, p):
        if 0.22 <= t <= 0.30:
            a = 1 - (t - 0.22) / 0.08
            add(p, "low_body", "rot", (shake(t, 1.0 * a), 0, 0))

    return bake(tl, L, False, lambda t: list(LEGS), extra)


# ============================================================================= 2) RÁFAGA DE ESTOCADAS
def bake_h2():
    L = 1.60
    keys = [
        (0.00, "sp", G0),
        # 1) se arma: torso girado, lanza atrás horizontal
        (0.12, "sp", P(lb=(10, 28, 0), bd=(4, 10, 0), hd=(-8, -30, 0),
                       ra=(34, 0, 18), it_sp=(0, 0, 0), al=(-60, 0, -8),
                       rl=(26, 8, 6), ll=(-26, 10, -4), rlp=(0, 1.0, 0), llp=(0, 1.0, 0))),
        # ESTOCADA EN ESPIRAL (0.20): la lanza gira sobre su eje al salir
        (0.17, "out", P(la=(8, 0, 0), lb=(16, -12, 0), bd=(4, -6, 0), hd=(-20, 8, 0),
                        ra=(-90, 0, 4), rap=(0, 0.2, -0.6), it_sp=(2, 360, 0), al=(50, 0, -16),
                        rl=(40, 0, 6), ll=(-38, 0, -4), rlp=(0, 1.2, 0), llp=(0, 0.8, 0))),
        (0.32, "sp", P(la=(4, 0, 0), lb=(10, -8, 0), ra=(-70, 0, 8), rap=(0, 0, 0), al=(30, 0, -20))),
        # 2) se carga arriba a la izquierda para el corte cruzado
        (0.44, "in", P(la=(0, 0, 0), lb=(4, -34, 0), bd=(0, -14, 0), hd=(-6, 30, 0),
                       ra=(-140, 0, 22), it_sp=(-30, 360, 0), al=(-30, 0, -20),
                       rl=(22, -6, 6), ll=(-24, -4, -4), rlp=(0, 0.8, 0), llp=(0, 0.8, 0))),
        # CORTE CRUZADO izquierda -> derecha, en diagonal hacia abajo (0.50)
        (0.47, "out", P(lb=(14, 38, 0), bd=(4, 16, 0), hd=(-14, -34, 0),
                        ra=(-60, 0, 46), it_sp=(30, 360, 0), al=(20, 0, -46),
                        rl=(26, 12, 6), ll=(-30, 14, -4))),
        (0.60, "sp", P(lb=(12, 40, 0), ra=(-52, 0, 50), al=(24, 0, -48))),
        # 3) baja la lanza a la derecha para el corte ascendente
        (0.72, "in", P(lb=(14, 34, 0), bd=(4, 14, 0), hd=(-10, -30, 0),
                       ra=(-24, 0, 40), it_sp=(50, 360, 0), al=(-20, 0, -20),
                       rlp=(0, 1.4, 0), llp=(0, 1.4, 0))),
        # CORTE ASCENDENTE derecha -> izquierda (0.80): sube de abajo a arriba, casi salta
        (0.77, "out", P(la=(-4, 0, 0), lb=(-8, -36, 0), bd=(-4, -16, 0), hd=(-24, 30, 0),
                        ra=(-160, 0, 16), it_sp=(-60, 360, 0), al=(30, 0, -60),
                        rl=(14, -8, 6), ll=(-18, -6, -4), rlp=(0, 0, 0), llp=(0, 0, 0))),
        (0.90, "sp", P(lb=(-6, -38, 0), ra=(-166, 0, 18), al=(34, 0, -62))),
        # 4) CARGA en espiral: se recoge bajo, lanza atrás, mano adelante apuntando (1.02-1.20)
        (1.04, "sp", P(la=(4, 0, 0), lb=(18, 30, 0), bd=(6, 12, 0), hd=(-22, -32, 0),
                       ra=(44, 0, 16), it_sp=(0, 360, 0), al=(-72, 0, -6),
                       rl=(36, 10, 6), ll=(-34, 12, -4), rlp=(0, 2.0, 0), llp=(0, 2.0, 0))),
        (1.15, "sp", P(lb=(20, 32, 0), ra=(48, 0, 16), rlp=(0, 2.2, 0), llp=(0, 2.2, 0))),
        # ESTOCADA SÓNICA (1.22): estirado al máximo, casi en el aire
        (1.19, "out", P(la=(22, 0, 0), lb=(20, -14, 0), bd=(4, -8, 0), hd=(-40, 10, 0),
                        ra=(-90, 0, 4), rap=(0, 0.4, -0.8), it_sp=(0, 720, 0), al=(66, 0, -14),
                        rl=(56, 0, 4), ll=(-50, 0, -4), rlp=(0, 0, 0), llp=(0, 1.0, 0))),
        (1.38, "sp", P(la=(18, 0, 0), lb=(18, -12, 0), ra=(-86, 0, 6), al=(60, 0, -16))),
        (L, "io", guard(720)),
    ]
    tl = Timeline(keys)

    def extra(t, p):
        if 1.04 <= t <= 1.21:   # carga: tiembla de poder
            a = (t - 1.04) / 0.17
            add(p, "body", "rot", (shake(t, 1.4 * a), 0, shake(t, 0.8 * a, 1)))
            add(p, "right_arm", "rot", (shake(t, 1.8 * a, 2), 0, 0))
        for c in (0.20, 0.50, 0.80, 1.22):   # sacudida del golpe
            if c <= t <= c + 0.08:
                a = 1 - (t - c) / 0.08
                add(p, "low_body", "rot", (shake(t, 1.0 * a), 0, 0))

    def planted(t):
        return [] if 1.23 < t < 1.36 else list(LEGS)

    def air(t):
        return 0.8 * math.sin(math.pi * (t - 1.23) / 0.13) if 1.23 < t < 1.36 else 0.0

    return bake(tl, L, False, planted, extra, air)


# ============================================================================= 2F) VARIANTE DE MUERTE H2: EJECUCIÓN EN ESPIRAL (1.38s)
# Empalma desde la estocada sónica de 1.22s -> alza clavada a la víctima -> giro taladro 720°
# -> detonación en túnel sónico (0.74s) -> floreo de limpieza y guardia (1.38s)
def bake_h2_finisher():
    L = 1.38
    keys = [
        # arranque idéntico a la estocada sónica de `habilidad_2_lanza_leal` (1.22s)
        (0.00, "sp", P(la=(22, 0, 0), lb=(20, -14, 0), bd=(4, -8, 0), hd=(-40, 10, 0),
                       ra=(-90, 0, 4), rap=(0, 0.4, -0.8), it_sp=(0, 0, 0), al=(66, 0, -14),
                       rl=(56, 0, 4), ll=(-50, 0, -4), rlp=(0, 0, 0), llp=(0, 1.0, 0))),
        # CLAVA Y ALZA en alto con ambas manos haciendo palanca en la lanza
        (0.18, "out", P(la=(4, 0, 0), lb=(-4, -10, 0), bd=(-2, -6, 0), hd=(-20, 8, 0),
                        ra=(-118, 0, 6), rap=(0, 0.3, -0.4), it_sp=(-24, 0, 0), al=(-58, 0, -14),
                        rl=(26, 0, 6), ll=(-28, 0, -6), rlp=(0, 0.8, 0), llp=(0, 0.8, 0))),
        # TALADRO SÓNICO: se hunde firme aguantando la carga mientras la lanza gira 720°!
        (0.56, "sp", P(la=(6, 0, 0), lb=(6, -14, 0), bd=(4, -8, 0), hd=(-18, 10, 0),
                       ra=(-116, 0, 8), rap=(0, 0.3, -0.4), it_sp=(-24, 720, 0), al=(-62, 0, -12),
                       rl=(32, 0, 6), ll=(-32, 0, -6), rlp=(0, 1.2, 0), llp=(0, 1.2, 0))),
        # retuerce cadera preparando el latigazo de detonación
        (0.66, "in", P(la=(4, 0, 0), lb=(10, -24, 0), bd=(4, -12, 0), hd=(-16, 20, 0),
                       ra=(-106, 0, 12), it_sp=(-20, 900, 0), al=(-46, 0, -22))),
        # ¡DETONACIÓN EN ESPIRAL! (0.74): suelta izquierda atrás y dispara la lanza al frente-derecha
        (0.74, "out", P(la=(12, 0, 0), lb=(16, 28, 0), bd=(6, 12, 0), hd=(-16, -24, 0),
                        ra=(-76, 0, 38), rap=(0, 0.2, -0.5), it_sp=(10, 1080, 0), al=(52, 0, -48),
                        rl=(34, 8, 6), ll=(-36, 10, -4), rlp=(0, 1.0, 0), llp=(0, 1.0, 0))),
        # absorbe el retroceso y sacude la lanza limpiando la energía (floreo)
        (0.94, "sp", P(la=(2, 0, 0), lb=(8, 12, 0), bd=(2, 6, 0), hd=(-8, -14, 0),
                       ra=(-50, 4, 24), rap=(0, 0, 0), it_sp=(28, 1260, 0), al=(-26, -6, -12),
                       rl=(20, 6, 6), ll=(-22, 8, -4), rlp=(0, 0.4, 0), llp=(0, 0.4, 0))),
        (1.14, "sp", P(lb=(5, 16, 0), hd=(-6, -18, 0), ra=(-22, 4, 18), it_sp=(22, 1440, 0))),
        (L, "io", guard(1440)),
    ]
    tl = Timeline(keys)

    def extra(t, p):
        if 0.18 <= t <= 0.66:
            a = (t - 0.18) / 0.48
            add(p, "body", "rot", (shake(t, 1.6 * a), 0, shake(t, 1.0 * a, 1)))
            add(p, "right_arm", "rot", (shake(t, 2.0 * a, 2), 0, 0))
            add(p, "left_arm", "rot", (shake(t, 1.5 * a, 3), 0, 0))
        if 0.74 <= t <= 0.86:
            a = 1 - (t - 0.74) / 0.12
            add(p, "low_body", "rot", (shake(t, 1.8 * a), 0, 0))

    return bake(tl, L, False, lambda t: list(LEGS), extra)


def bake_h2_finisher_victima():
    """Víctima empalada en el aire (0.00-0.74s) y eyectada por el taladro sónico en 0.74s."""
    L = 1.38
    keys = [
        # impacto inicial en el pecho
        (0.00, "sp", P(la=(-6, 0, 0), lb=(16, 0, 0), bd=(8, 0, 0), hd=(-22, 0, 0),
                       ra=(-52, 0, 34), al=(-52, 0, -34), rl=(16, 0, 6), ll=(-18, 0, -6))),
        # levantada en el aire colgando de la punta de la lanza
        (0.18, "out", P(la=(-18, 0, 0), lb=(-24, 6, 0), bd=(-10, 4, 0), hd=(-34, 0, 0),
                        ra=(-112, 0, -44), al=(-112, 0, 44), rl=(24, 0, 10), ll=(34, 0, -12),
                        rlp=(0, 1.2, 0), llp=(0, 2.0, 0))),
        # sacudida convulsa por el taladro sónico
        (0.56, "sp", P(la=(-20, 12, 8), lb=(-26, -12, -6), hd=(-38, 14, 0),
                       ra=(-124, 10, -48), al=(-124, -10, 48))),
        # ¡EYECTADA ATRÁS EN LA DETONACIÓN! (0.74)
        (0.74, "out", P(la=(-42, 0, 0), lb=(-18, -16, 0), bd=(-8, -10, 0), hd=(-28, 18, 0),
                        ra=(-146, 0, -52), al=(-146, 0, 52), rl=(32, 0, 14), ll=(24, 0, -14))),
        (L, "io", P(la=(-52, 0, 0), lb=(-12, -16, 0), hd=(-22, 18, 0), ra=(-152, 0, -56), al=(-152, 0, 56))),
    ]
    tl = Timeline(keys)

    def extra(t, p):
        if 0.18 <= t <= 0.72:
            a = 0.5 + 0.5 * ((t - 0.18) / 0.54)
            add(p, "low_body", "rot", (shake(t, 2.2 * a), shake(t, 2.0 * a, 1), shake(t, 1.4 * a, 2)))
            add(p, "head", "rot", (shake(t, 1.8 * a, 3), 0, 0))

    return bake(tl, L, False, lambda t: [], extra, free_air=True)


# ============================================================================= 2DF) VARIANTE DE MUERTE DE S1->S2 (ARRASTRE): LANZAMIENTO MARTILLO FURIOSO (1.66s)
# Empalma desde k=2.38s de `habilidad_2_arrastre` (corriendo arrastrando por el brazo):
#   0.16s frena clavando talones -> 0.46s giro martillo 360° tomando fuerza ->
#   0.68s carga extrema arqueado atrás -> 0.78s ¡LANZAMIENTO DE RABIA EXTREMA! -> 1.66s calma
def bake_h2_drag_finisher():
    L = 1.66
    keys = [
        # arranque desde carrera de arrastre: cuerpo inclinado al frente, mano izquierda atrás sosteniendo muñeca
        (0.00, "sp", P(la=(10, 0, 0), lb=(18, 22, 0), bd=(8, 12, 0), hd=(-14, -22, 0),
                       ra=(-18, 0, 26), it_sp=(20, 0, 0), al=(30, 18, -32),
                       rl=(26, 8, 6), ll=(-28, 10, -4), rlp=(0, 1.2, 0), llp=(0, 1.2, 0))),
        # clava talones contrapesando a la víctima para girar
        (0.16, "out", P(la=(4, 0, 0), lb=(6, 34, 0), bd=(4, 16, 0), hd=(-10, -34, 0),
                        ra=(-28, 0, 32), it_sp=(18, 0, 0), al=(14, 24, -64),
                        rl=(34, 12, 8), ll=(-36, 14, -6), rlp=(0, 1.6, 0), llp=(0, 1.6, 0))),
        # GIRO MARTILLO 360° (0.46): cuerpo echado atrás en contrapeso centrífugo girando a la víctima!
        (0.46, "sp", P(la=(-8, 220, -10), lb=(-14, 28, -8), bd=(-6, 14, 0), hd=(-14, -24, 0),
                       ra=(-36, 0, 40), it_sp=(16, 0, 0), al=(-58, 18, -42),
                       rl=(-26, 8, 10), ll=(24, -6, -10), rlp=(0, 1.2, 0), llp=(0, 1.4, 0))),
        # DOBLE CARGA EXTREMA (0.68 -> 360°): retuerce cadera, hombros y brazo izq atrás al máximo con rabia
        (0.68, "in", P(la=(0, 360, 0), lb=(24, 56, 0), bd=(10, 26, 0), hd=(-14, -52, 0),
                       ra=(-46, 0, 44), it_sp=(14, 0, 0), al=(22, 34, -76),
                       rl=(38, 14, 8), ll=(-40, 14, -6), rlp=(0, 2.0, 0), llp=(0, 2.0, 0))),
        # ¡LANZAMIENTO FURIA EXTREMA! (0.78): latigazo brutal disparando a la víctima a través del mapa
        (0.78, "out", P(la=(6, 360, 0), lb=(22, -52, 0), bd=(10, -24, 0), hd=(-16, 42, 0),
                        ra=(48, 0, 36), it_sp=(44, 0, 0), al=(-138, -28, 22),
                        rl=(-36, -12, 8), ll=(38, -10, -8), rlp=(0, 1.2, 0), llp=(0, 1.8, 0))),
        # seguimiento mirando a lo lejos cómo vuela por el mapa
        (1.00, "sp", P(la=(0, 360, 0), lb=(14, -36, 0), bd=(6, -16, 0), hd=(-12, 28, 0),
                       ra=(18, 0, 26), al=(-116, -22, 16), rl=(-24, -8, 6), ll=(24, -6, -6),
                       rlp=(0, 0.6, 0), llp=(0, 0.8, 0))),
        # baja el pecho respirando agitado y sacude la lanza
        (1.26, "sp", P(la=(0, 360, 0), lb=(12, 8, 0), bd=(6, 4, 0), hd=(6, -10, 0),
                       ra=(-52, 4, 22), it_sp=(18, 200, 0), al=(-22, 10, -18),
                       rl=(18, 6, 6), ll=(-20, 8, -4), rlp=(0, 0.6, 0), llp=(0, 0.6, 0))),
        (L, "io", dict(guard(360), low_anchor={"rot": (0, 360, 0), "pos": (0, 0, 0)})),
    ]
    tl = Timeline(keys)

    def extra(t, p):
        if 0.44 <= t <= 0.72:
            a = (t - 0.44) / 0.28
            add(p, "body", "rot", (shake(t, 2.0 * a), 0, shake(t, 1.2 * a, 1)))
            add(p, "left_arm", "rot", (shake(t, 2.2 * a, 2), 0, 0))
            add(p, "head", "rot", (shake(t, 1.2 * a, 3), 0, 0))
        if 0.78 <= t <= 0.92:
            a = 1 - (t - 0.78) / 0.14
            add(p, "low_body", "rot", (shake(t, 2.2 * a), 0, 0))

    def planted(t):
        if 0.24 < t < 0.56:
            return []
        return list(LEGS)

    return bake(tl, L, False, planted, extra, free_air=True)


def bake_h2_drag_finisher_victima():
    """Víctima levantada en giro de martillo olímpico (0.00-0.78s) y eyectada con fuerza brutal en 0.78s."""
    L = 1.66
    keys = [
        # arrastrada boca abajo agarrada del brazo derecho
        (0.00, "sp", P(la=(78, 0, 0), lb=(6, 0, 0), bd=(4, 0, 0), hd=(-38, 0, 0),
                       ra=(-168, 0, 8), al=(-156, 0, -24), rl=(18, 0, 8), ll=(14, 0, -8))),
        # levantada horizontalmente al empezar el giro martillo
        (0.24, "sp", P(la=(74, -18, 12), lb=(-8, -14, -8), hd=(-34, 16, 0),
                       ra=(-168, 0, 12), al=(-144, 0, -34), rl=(26, 0, 12), ll=(18, 0, -12))),
        (0.56, "sp", P(la=(80, 16, -12), lb=(-14, 16, 8), hd=(-38, -18, 0),
                       ra=(-170, 0, 10), al=(-148, 0, -38), rl=(30, 0, 14), ll=(22, 0, -14))),
        # ¡EYECTADA COMO PROYECTIL CON FURIA! (0.78)
        (0.78, "out", P(la=(-26, 0, 0), lb=(-18, -12, 0), bd=(-8, -6, 0), hd=(-34, 10, 0),
                        ra=(-154, 0, -44), al=(-144, 0, 44), rl=(34, 0, 16), ll=(26, 0, -16))),
        (L, "io", P(la=(-36, 0, 0), lb=(-14, -12, 0), hd=(-26, 10, 0), ra=(-154, 0, -52), al=(-148, 0, 52))),
    ]
    tl = Timeline(keys)

    def extra(t, p):
        if 0.16 <= t <= 0.76:
            a = 0.4 + 0.6 * ((t - 0.16) / 0.60)
            add(p, "low_body", "rot", (shake(t, 2.0 * a), shake(t, 1.8 * a, 1), 0))

    return bake(tl, L, False, lambda t: [], extra, free_air=True)


# ============================================================================= 3) ASALTO DE PÉRTIGA
def bake_h3():
    L = 1.92
    keys = [
        (0.00, "sp", G0),
        # carrerita con la lanza en alto, punta abajo, lista para clavar
        (0.14, "sp", P(la=(8, 0, 0), lb=(14, 0, 0), hd=(-18, 0, 0),
                       ra=(-150, 0, 8), it_sp=(70, 0, 0), al=(30, 0, -20),
                       rl=(30, 0, 4), ll=(-34, 0, -4))),
        (0.28, "sp", P(rl=(-34, 0, 4), ll=(30, 0, -4), lb=(16, 0, 0))),
        (0.38, "sp", P(rl=(28, 0, 4), ll=(-30, 0, -4), ra=(-168, 0, 6), lb=(10, 0, 0), hd=(-22, 0, 0))),
        # CLAVA la lanza delante (0.44): golpe hacia abajo con todo el cuerpo
        (0.41, "out", P(la=(10, 0, 0), lb=(26, 0, 0), bd=(8, 0, 0), hd=(-30, 0, 0),
                        ra=(-60, 0, 8), it_sp=(82, 0, 1), al=(-60, 0, -10),
                        rl=(30, 0, 6), ll=(-28, 0, -4), rlp=(0, 1.6, 0), llp=(0, 1.6, 0))),
        # se cuelga de la lanza con las dos manos y despega (la lanza queda clavada en el mapa)
        (0.54, "sp", P(la=(-6, 0, 10), lb=(6, -20, 6), bd=(0, -10, 0), hd=(-14, 20, 0),
                       ra=(-120, 0, -16), al=(-130, 0, 18), rlp=(0, 1.0, 0), llp=(0, 2.0, 0),
                       rl=(10, 0, 20), ll=(-30, 0, 6))),
        # gira colgado alrededor de la pértiga: cuerpo tendido de costado, piernas volando hacia afuera
        (0.78, "sp", P(la=(-4, 0, 24), lb=(-4, -30, 10), bd=(-4, -12, 0), hd=(-8, 34, -6),
                       ra=(-140, 0, -24), al=(-150, 0, 22), rl=(-10, 0, 34), ll=(-40, 0, 24),
                       rlp=(0, 0.6, 0), llp=(0, 1.8, 0))),
        # se suelta y se arma para la patada (pierna derecha recogida)
        (0.96, "in", P(la=(-10, 0, 10), lb=(-14, -10, 4), bd=(-6, -4, 0), hd=(-6, 10, 0),
                       ra=(-100, 0, -10), al=(-90, 0, 10), rl=(-60, 0, 8), ll=(30, 0, -6),
                       rlp=(0, 3.0, 0), llp=(0, 2.4, 0))),
        # PATADA VOLADORA (1.02-1.22): pierna derecha estirada al frente, cuerpo echado atrás, brazos atrás
        (1.01, "out", P(la=(-18, 0, 0), lb=(-22, 0, 0), bd=(-8, 0, 0), hd=(14, 0, 0),
                        ra=(40, 0, 40), al=(40, 0, -40), rl=(-96, 0, 6), ll=(40, 0, -6),
                        rlp=(0, 0, 0), llp=(0, 2.6, 0))),
        (1.20, "sp", P(la=(-16, 0, 0), rl=(-90, 0, 6), ll=(36, 0, -6), hd=(12, 0, 0))),
        # cae agachado absorbiendo el peso
        (1.34, "out", P(la=(0, 0, 0), lb=(22, 0, 0), bd=(6, 0, 0), hd=(-20, 0, 0),
                        ra=(-30, 0, 30), al=(-30, 0, -30), rl=(26, 0, 8), ll=(-30, 0, -6),
                        rlp=(0, 2.0, 0), llp=(0, 2.0, 0))),
        # va por la lanza: estira la mano hacia adelante-abajo
        (1.48, "sp", P(lb=(26, 0, 0), hd=(-26, 0, 0), ra=(-70, 0, 10), al=(-10, 0, -20),
                       rl=(20, 0, 6), ll=(-24, 0, -4), rlp=(0, 1.2, 0), llp=(0, 1.2, 0))),
        # ARRANCA la lanza (1.54) de un tirón hacia arriba y la hace girar a la guardia
        (1.53, "out", P(la=(-4, 0, 0), lb=(-6, 0, 0), bd=(-4, 0, 0), hd=(-14, 0, 0),
                        ra=(-160, 0, 12), it_sp=(-70, 0, 0), al=(20, 0, -30),
                        rl=(10, 0, 6), ll=(-10, 0, -4), rlp=(0, 0, 0), llp=(0, 0, 0))),
        (1.74, "sp", P(lb=(4, 12, 0), hd=(-8, -14, 0), ra=(-80, 0, 20), it_sp=(-10, 360, 0), al=(-20, 0, -10))),
        (L, "io", guard(360)),
    ]
    tl = Timeline(keys)

    def extra(t, p):
        if 0.44 <= t <= 0.52:   # golpe de la lanza contra el suelo
            a = 1 - (t - 0.44) / 0.08
            add(p, "low_body", "rot", (shake(t, 1.2 * a), 0, 0))

    def planted(t):
        if 0.50 < t < 1.32:
            return []
        return list(LEGS)

    def air(t):
        # vuela colgado de la pértiga y luego en la patada
        if 0.50 < t < 1.32:
            u = (t - 0.50) / 0.82
            return 7.0 * math.sin(math.pi * u) ** 0.8
        return 0.0

    return bake(tl, L, False, planted, extra, air)


# ============================================================================= 3F) VARIANTE DE MUERTE H3: TORNADO ANCLADO (1.48s — ZERO picada aérea!)
# Totalmente distinto a H1: pelea a ras del suelo alrededor de la pértiga -> 3 vueltas centrífugas -> BATAZO HORIZONTAL!
#   0.00-0.18 barrido bajo al piso + clava pértiga   0.22-0.78 tornado horizontal girando con la mano en el eje
#   0.86 arranca la lanza con impulso   1.00 ¡BATAZO HOMERUN HORIZONTAL!   1.48 calma en guardia
def bake_h3_finisher():
    L = 1.48
    keys = [
        (0.00, "sp", P(la=(0, 0, 0), lb=(24, 32, 0), bd=(8, 12, 0), hd=(-24, -30, 0),
                       ra=(38, 0, 20), it_sp=(-14, 0, 0), al=(-66, -12, -10),
                       rl=(32, 8, 6), ll=(-34, 10, -4), rlp=(0, 2.0, 0), llp=(0, 2.0, 0))),
        # BARRIDO BAJO (0.16): zancadilla/golpe rasante derrumbando al rival y preparando giro
        (0.16, "out", P(la=(6, 40, 12), lb=(28, -32, 8), bd=(10, -14, 0), hd=(-20, 24, 0),
                        ra=(-64, 0, 22), it_sp=(64, 0, 0), al=(-94, 0, 14),
                        rl=(38, 0, 12), ll=(-86, 0, -10), rlp=(0, 2.0, 0), llp=(0, 0.2, 0))),
        # TORNADO EN PÉRTIGA — VUELTA 1 (0.36): cuerpo inclinado en ángulo centrífugo barriendo patas al ras del piso
        (0.36, "sp", P(la=(4, 240, 22), lb=(10, -24, 10), bd=(6, -10, 0), hd=(-14, 28, 0),
                       ra=(-96, 0, -20), it_sp=(18, 180, 0), al=(-116, 0, 18),
                       rl=(-76, 0, 16), ll=(24, 0, -16), rlp=(0, 0.4, 0), llp=(0, 1.8, 0))),
        # VUELTA 2 (0.56): pasa por el otro lado estirado en órbita turquesa (540°)
        (0.56, "sp", P(la=(6, 540, 24), lb=(12, -26, 12), bd=(6, -12, 0), hd=(-16, 30, 0),
                       ra=(-92, 0, -24), it_sp=(16, 540, 0), al=(-118, 0, 18),
                       rl=(28, 0, 16), ll=(-78, 0, -14), rlp=(0, 1.8, 0), llp=(0, 0.4, 0))),
        # VUELTA 3 Y DESENGANCHE (0.76 -> 720°): planta los pies frenando en el eje
        (0.76, "out", P(la=(0, 720, 0), lb=(22, 46, 0), bd=(8, 22, 0), hd=(-18, -44, 0),
                        ra=(-76, 0, 42), it_sp=(12, 720, 0), al=(-46, 0, -28),
                        rl=(34, 12, 8), ll=(-36, 14, -6), rlp=(0, 1.6, 0), llp=(0, 1.6, 0))),
        # CARGA BATEO A DOS MANOS ATRÁS (0.88): recoge toda la torsión para el homerun!
        (0.88, "in", P(la=(0, 720, 0), lb=(20, 58, 0), bd=(8, 28, 0), hd=(-16, -54, 0),
                       ra=(-82, 0, 48), rap=(0, 0.2, -0.2), it_sp=(8, 720, 0), al=(-74, 0, 8),
                       rl=(36, 14, 8), ll=(-38, 14, -6), rlp=(0, 1.8, 0), llp=(0, 1.8, 0))),
        # ¡BATAZO HORIZONTAL HOMERUN! (1.00): latigazo lateral 180° disparando a la víctima como misil!
        (1.00, "out", P(la=(0, 720, 0), lb=(16, -58, 0), bd=(6, -26, 0), hd=(-14, 48, 0),
                        ra=(-86, 0, -42), rap=(0, 0.3, -0.5), it_sp=(6, 720, 0), al=(38, 0, -56),
                        rl=(-34, -12, 8), ll=(36, -10, -6), rlp=(0, 1.2, 0), llp=(0, 1.2, 0))),
        (1.16, "sp", P(la=(0, 720, 0), lb=(12, -52, 0), ra=(-78, 0, -36), al=(32, 0, -48))),
        # limpia con giro de muñeca y vuelve tranquilo a guardia
        (1.32, "sp", P(la=(0, 720, 0), lb=(6, 10, 0), hd=(-8, -14, 0), ra=(-48, 4, 22),
                       it_sp=(18, 920, 0), al=(-28, -6, -12), rlp=(0, 0.4, 0), llp=(0, 0.4, 0))),
        (L, "io", dict(guard(1080), low_anchor={"rot": (0, 720, 0), "pos": (0, 0, 0)})),
    ]
    tl = Timeline(keys)

    def extra(t, p):
        if 0.80 <= t <= 0.92:
            a = (t - 0.80) / 0.12
            add(p, "body", "rot", (shake(t, 1.3 * a), 0, shake(t, 0.8 * a, 1)))
        for c in (0.16, 0.36, 0.56, 1.00):
            if c <= t <= c + 0.09:
                a = 1 - (t - c) / 0.09
                add(p, "low_body", "rot", (shake(t, (2.0 if c > 0.9 else 1.0) * a), 0, 0))

    def planted(t):
        if 0.18 < t < 0.74:
            return []
        return list(LEGS)

    return bake(tl, L, False, planted, extra, free_air=True)


def bake_h3_finisher_victima():
    """Víctima derribada al piso -> sacudida por los 3 barridos en el tornado -> lanzada horizontal a 1.00s!"""
    L = 1.48
    keys = [
        (0.00, "sp", P(la=(6, 0, 0), lb=(14, 0, 0), bd=(4, 0, 0), hd=(12, 0, 0),
                       ra=(-36, 0, 32), al=(-36, 0, -32), rl=(12, 0, 4), ll=(-14, 0, -4))),
        # zancadilla / barrida al ras del suelo (0.16): cae sentada/tumbada
        (0.16, "out", P(la=(-48, 0, 0), lb=(18, 0, 0), bd=(8, 0, 0), hd=(-18, 0, 0),
                        ra=(-62, 0, 48), al=(-62, 0, -48), rl=(18, 0, 12), ll=(-20, 0, -12),
                        rlp=(0, 0.6, 0), llp=(0, 0.6, 0))),
        # golpe #1 en el tornado (0.36): gira tumbada sobre su costado derecho
        (0.36, "sp", P(la=(-64, -36, -18), lb=(-10, -24, -10), bd=(-4, -16, 0), hd=(-24, 28, 12),
                       ra=(-96, 12, -52), al=(22, -10, -52), rl=(24, -8, 14), ll=(-26, -8, -14))),
        # golpe #2 en el tornado (0.56): sacudida hacia el lado izquierdo
        (0.56, "sp", P(la=(-68, 36, 18), lb=(-12, 24, 10), bd=(-6, 16, 0), hd=(-26, -28, -12),
                       ra=(22, 12, 52), al=(-104, -14, 52), rl=(-24, 8, 14), ll=(26, 8, -14))),
        # rebota semiarrodillada mirando en pánico justo frente al bateo (0.84)
        (0.84, "sp", P(la=(-24, 0, 0), lb=(16, 0, 0), bd=(8, 0, 0), hd=(-24, 0, 0),
                       ra=(-78, 0, 38), al=(-78, 0, -38), rl=(28, 0, 10), ll=(-16, 0, -10),
                       rlp=(0, 1.6, 0), llp=(0, 1.6, 0))),
        # ¡DISPARADA HORIZONTALMENTE POR EL BATAZO! (1.00)
        (1.00, "out", P(la=(-14, -72, 28), lb=(-16, -26, -12), bd=(-8, -18, 0), hd=(-24, 34, 14),
                        ra=(-132, 0, -54), al=(-132, 0, 54), rl=(34, 0, 16), ll=(26, 0, -16))),
        (L, "io", P(la=(-22, -88, 34), lb=(-12, -22, -10), hd=(-20, 30, 12), ra=(-142, 0, -58), al=(-142, 0, 58))),
    ]
    tl = Timeline(keys)

    def extra(t, p):
        for c in (0.16, 0.36, 0.56, 1.00):
            if c <= t <= c + 0.09:
                a = 1 - (t - c) / 0.09
                add(p, "low_body", "rot", (shake(t, 1.6 * a), shake(t, 1.2 * a, 1), 0))

    return bake(tl, L, False, lambda t: [], extra, free_air=True)


# ============================================================================= 4F) VARIANTE DE MUERTE H4: ESTACA CELESTIAL / JUICIO DEL DRAGÓN (1.56s)
# Cuando la jabalina meteórica de H4 impacta a una víctima con poca vida:
#   0.00-0.30s Javi cae desde el aire directísimo sobre el asta de la lanza clavada en el pecho de la víctima
#   0.32-0.66s Aterriza de rodilla/pie cargando todo el peso y empuja el asta con ambas manos (vibración dorada!)
#   0.72s ¡DETONACIÓN CELESTIAL! (pilar dorado del dragón) -> 0.96s salto atrás arrancando la lanza -> 1.56s guardia
def bake_h4_finisher():
    L = 1.56
    keys = [
        # descendiendo limpio desde el salto aéreo de Picado del Dragón
        (0.00, "sp", P(la=(-10, 0, 0), lb=(-8, 0, 0), bd=(-4, 0, 0), hd=(22, 0, 0),
                       ra=(-34, 0, 38), al=(-34, 0, -38), rl=(-32, 0, 8), ll=(20, 0, -8),
                       rlp=(0, 2.2, 0), llp=(0, 1.0, 0))),
        (0.22, "in", P(la=(12, 0, 0), lb=(16, 0, 0), bd=(6, 0, 0), hd=(16, 0, 0),
                       ra=(-60, 0, 16), al=(-60, 0, -16), rl=(-20, 0, 6), ll=(16, 0, -6),
                       rlp=(0, 1.6, 0), llp=(0, 0.8, 0))),
        # ¡ATERRIZA DIRECTO SOBRE EL ASTA CLAVADA! (0.34): agarra la lanza vertical a dos manos
        (0.34, "out", P(la=(0, 0, 0), lb=(24, -12, 0), bd=(8, -6, 0), hd=(14, 10, 0),
                        ra=(-96, 0, 4), rap=(0, 0.2, -0.3), it_sp=(75, 0, 1), al=(-92, 0, -6),
                        rl=(32, -4, 8), ll=(-32, -4, -8), rlp=(0, 1.2, 0), llp=(0, 1.2, 0))),
        # empuja con fuerza todo el cuerpo hundiendo la estaca (0.34-0.66: vibración dorada!)
        (0.64, "sp", P(la=(0, 0, 0), lb=(34, -16, 0), bd=(14, -8, 0), hd=(18, 12, 0),
                       ra=(-78, 0, 6), rap=(0, 0.2, -0.3), it_sp=(78, 0, 1), al=(-74, 0, -8),
                       rl=(40, -4, 8), ll=(-38, -4, -8), rlp=(0, 2.0, 0), llp=(0, 2.0, 0))),
        # ¡JUICIO DEL DRAGÓN! (0.72): estaca clavada hasta el fondo -> detonación + empuje brutal abajo
        (0.72, "out", P(la=(0, 0, 0), lb=(42, -16, 0), bd=(16, -8, 0), hd=(8, 12, 0),
                        ra=(-60, 0, 10), rap=(0, 0.1, -0.2), it_sp=(82, 0, 1), al=(-62, 0, -12),
                        rl=(48, -4, 10), ll=(-44, -4, -10), rlp=(0, 2.6, 0), llp=(0, 2.6, 0))),
        # hold de héroe mirando el impacto
        (0.90, "sp", P(lb=(38, -16, 0), hd=(-16, 12, 0), ra=(-64, 0, 10), al=(24, 0, -34))),
        # SALTO ATRÁS ARRANCANDO LA LANZA CON UNA SOLA MANO (1.08)
        (1.08, "out", P(la=(-12, 0, 0), lb=(-10, 10, 0), bd=(-4, 6, 0), hd=(-18, -10, 0),
                        ra=(-152, 0, -14), rap=(0, 0, 0), it_sp=(-50, 0, 0), al=(30, 0, -36),
                        rl=(-24, 0, 6), ll=(16, 0, -6), rlp=(0, 1.4, 0), llp=(0, 0.8, 0))),
        # aterriza girando la lanza a guardia
        (1.28, "sp", P(la=(0, 0, 0), lb=(10, 18, 0), bd=(4, 8, 0), hd=(-8, -16, 0),
                       ra=(-62, 4, 22), it_sp=(16, 220, 0), al=(-32, -6, -14),
                       rl=(24, 8, 6), ll=(-26, 10, -4), rlp=(0, 1.0, 0), llp=(0, 1.0, 0))),
        (L, "io", guard(360)),
    ]
    tl = Timeline(keys)

    def extra(t, p):
        if 0.34 <= t <= 0.66:
            a = (t - 0.34) / 0.32
            add(p, "body", "rot", (shake(t, 1.8 * a), 0, shake(t, 1.0 * a, 1)))
            add(p, "right_arm", "rot", (shake(t, 2.0 * a, 2), 0, 0))
            add(p, "left_arm", "rot", (shake(t, 1.8 * a, 3), 0, 0))
        if 0.72 <= t <= 0.86:
            a = 1 - (t - 0.72) / 0.14
            add(p, "low_body", "rot", (shake(t, 2.2 * a), 0, 0))

    def planted(t):
        if t < 0.32 or (0.96 < t < 1.24):
            return []
        return list(LEGS)

    return bake(tl, L, False, planted, extra, free_air=True)


def bake_h4_finisher_victima():
    """Víctima clavada de espaldas bajo la jabalina meteórica (0.00-0.72s) y pulverizada en 0.72s."""
    L = 1.56
    keys = [
        # clavada contra el suelo al recibir la jabalina meteórica
        (0.00, "sp", P(la=(-74, 0, 0), lb=(-14, 0, 0), bd=(-4, 0, 0), hd=(-24, 0, 0),
                       ra=(-84, 0, 56), al=(-84, 0, -56), rl=(12, 0, 16), ll=(8, 0, -16),
                       rlp=(0, 0.4, 0), llp=(0, 0.4, 0))),
        # trata de agarrar el asta desesperada mientras Javi cae encima (0.34)
        (0.34, "out", P(la=(-70, 0, 0), lb=(-18, 0, 0), bd=(-6, 0, 0), hd=(-30, 0, 0),
                        ra=(-96, -14, 24), al=(-96, 14, -24), rl=(20, 0, 18), ll=(16, 0, -18))),
        # apretada contra el cráter cuando Javi empuja la estaca (0.64)
        (0.64, "sp", P(la=(-76, 0, 0), lb=(-14, 0, 0), hd=(-34, 0, 0),
                       ra=(-90, -18, 18), al=(-90, 18, -18), rl=(14, 0, 20), ll=(10, 0, -20))),
        # ¡EXPLOSIÓN DEL PILAR DORADO! (0.72)
        (0.72, "out", P(la=(-80, 0, 0), lb=(-24, 0, 0), hd=(-38, 0, 0),
                        ra=(-130, 0, 62), al=(-130, 0, -62), rl=(28, 0, 22), ll=(22, 0, -22))),
        (L, "io", P(la=(-80, 0, 0), lb=(-20, 0, 0), hd=(-30, 0, 0), ra=(-130, 0, 64), al=(-130, 0, -64))),
    ]
    tl = Timeline(keys)

    def extra(t, p):
        if 0.34 <= t <= 0.70:
            a = (t - 0.34) / 0.36
            add(p, "low_body", "rot", (shake(t, 2.0 * a), shake(t, 1.6 * a, 1), 0))
            add(p, "head", "rot", (shake(t, 1.8 * a, 2), 0, 0))

    return bake(tl, L, False, lambda t: [], extra, free_air=True)


# ============================================================================= 4) PICADO DEL DRAGÓN
def bake_h4():
    L = 1.48
    keys = [
        (0.00, "sp", G0),
        # se agacha para saltar
        (0.05, "out", P(lb=(18, 0, 0), bd=(6, 0, 0), hd=(-14, 0, 0), ra=(30, 0, 20), al=(30, 0, -20),
                        rl=(16, 0, 6), ll=(-18, 0, -4), rlp=(0, 2.6, 0), llp=(0, 2.6, 0))),
        # despega (0.06) y hace el MORTAL ATRÁS recogido (rodillas al pecho)
        (0.12, "sp", P(an=(-60, 0, 0), lb=(-10, 0, 0), bd=(-4, 0, 0), hd=(-16, 0, 0),
                       ra=(-60, 0, 20), al=(-60, 0, -20), rl=(10, 0, 6), ll=(-6, 0, -4),
                       rlp=(0, 0.4, 0), llp=(0, 0.4, 0))),
        (0.26, "sp", P(an=(-220, 0, 0), lb=(26, 0, 0), bd=(10, 0, 0), hd=(10, 0, 0),
                       ra=(-30, 0, 30), al=(-40, 0, -24), rl=(-70, 0, 8), ll=(-70, 0, -8),
                       rlp=(0, 3.2, 0), llp=(0, 3.2, 0))),
        # termina la vuelta y se abre en el aire: pose de jabalina
        (0.42, "sp", P(an=(-360, 0, 0), lb=(-14, 18, 0), bd=(-8, 10, 0), hd=(-10, -22, 0),
                       ra=(-176, 0, -14), it_sp=(40, 0, 0), al=(-70, 0, -14),
                       rl=(34, 0, 6), ll=(-40, 0, -4), rlp=(0, 0, 0), llp=(0, 2.0, 0))),
        # suspensión apuntando: se arquea más hacia atrás (tensión del lanzamiento)
        (0.67, "sp", P(an=(-360, 0, 0), lb=(-22, 24, 0), bd=(-12, 14, 0), hd=(-6, -26, 0),
                       ra=(-196, 0, -16), it_sp=(46, 0, 0), al=(-76, 0, -16),
                       rl=(40, 0, 6), ll=(-44, 0, -4))),
        # LANZAMIENTO METEÓRICO (0.76): latigazo de todo el cuerpo hacia abajo-adelante
        (0.74, "out", P(an=(-360, 0, 0), lb=(30, -18, 0), bd=(12, -10, 0), hd=(-30, 18, 0),
                        ra=(-40, 0, 14), it_sp=(60, 0, 0), al=(40, 0, -30),
                        rl=(56, 0, 6), ll=(20, 0, -4), rlp=(0, 0, 0), llp=(0, 0, 0))),
        (0.92, "sp", P(an=(-360, 0, 0), lb=(18, -10, 0), bd=(6, -6, 0), hd=(-20, 10, 0),
                       ra=(-10, 0, 40), al=(10, 0, -50), rl=(30, 0, 8), ll=(0, 0, -6))),
        # cae preparando el aterrizaje
        (1.08, "sp", P(an=(-360, 0, 0), lb=(8, 0, 0), bd=(2, 0, 0), hd=(-10, 0, 0),
                       ra=(-20, 0, 30), al=(-20, 0, -30), rl=(12, 0, 6), ll=(-14, 0, -4),
                       rlp=(0, 1.2, 0), llp=(0, 1.2, 0))),
        # RECIBE la lanza (1.22) con la mano arriba y la gira a la guardia
        (1.20, "out", P(an=(-360, 0, 0), lb=(14, 6, 0), hd=(-20, -6, 0), ra=(-150, 0, 14), it_sp=(-60, 0, 0),
                        al=(-10, 0, -24), rlp=(0, 1.8, 0), llp=(0, 1.8, 0))),
        (1.36, "sp", P(an=(-360, 0, 0), lb=(8, 14, 0), ra=(-70, 2, 20), it_sp=(-10, 300, 0), rlp=(0, 0.6, 0), llp=(0, 0.6, 0))),
        (L, "io", dict(guard(360), anchor={"rot": (-360, 0, 0), "pos": (0, 0, 0)})),
    ]
    tl = Timeline(keys)

    def extra(t, p):
        if 0.44 <= t <= 0.75:   # suspensión: tiembla de tensión
            a = (t - 0.44) / 0.31
            add(p, "body", "rot", (shake(t, 1.2 * a), 0, shake(t, 0.6 * a, 1)))
            add(p, "right_arm", "rot", (shake(t, 1.6 * a, 2), 0, 0))

    def planted(t):
        # el salto es físico (lo mueve el juego); en el aire se deja el cuerpo libre
        if 0.06 < t < 1.10:
            return []
        return list(LEGS)

    return bake(tl, L, False, planted, extra, free_air=True)


# ============================================================================= ENTRADA AL MUNDO
# Sincronizada con js/combate/intro_entrada.js (INTROS.javi, dur 3.2):
#   0.00-0.30 la lanza cae del cielo y se clava   0.30-0.78 Javi cae del cielo (la altura la pone `apos`)
#   0.78 aterrizaje de superhéroe   1.18 levanta la mirada   1.30-1.58 camina hasta la lanza
#   1.62 la arranca y la hace girar   2.20 guardia con pisotón   hasta 3.20 respira en guardia
def bake_entrada():
    L = 3.2
    FALL = P(lb=(-8, 0, 0), bd=(-4, 0, 0), hd=(30, 0, 0),
             ra=(-140, 0, -40), al=(-140, 0, 40), it=(0, 0, 0),
             rl=(20, 0, 6), rlp=(0, 1.5, 0), ll=(-30, 0, -6), llp=(0, 2.5, 0))
    LAND = P(la=(0, 0, 0), lb=(40, 0, 0), bd=(10, 0, 0), hd=(12, 0, 0),
             ra=(40, 0, 50), al=(-74, 0, 8),
             rl=(70, 0, 8), rlp=(0, 1.0, 0), ll=(-70, 0, -8), llp=(0, 2.4, 0))
    keys = [
        (0.00, "sp", FALL),
        (0.30, "sp", P(lb=(-4, 0, 0), hd=(24, 0, 0), ra=(-120, 0, -30), al=(-120, 0, 30))),
        # se prepara para caer: piernas abajo, brazos arriba atrás
        (0.66, "sp", P(lb=(6, 0, 0), hd=(14, 0, 0), ra=(-60, 0, 40), al=(-60, 0, -40),
                       rl=(12, 0, 6), rlp=(0, 0.4, 0), ll=(-16, 0, -6), llp=(0, 0.6, 0))),
        # ATERRIZAJE DE SUPERHÉROE (0.78): agachado, puño izquierdo al suelo, brazo derecho atrás
        (0.78, "out", LAND),
        (0.86, "sp", P(lb=(44, 0, 0), hd=(16, 0, 0), rlp=(0, 1.6, 0), llp=(0, 3.0, 0))),
        (1.10, "sp", P(lb=(40, 0, 0), hd=(8, 0, 0), rlp=(0, 1.2, 0), llp=(0, 2.6, 0))),
        # levanta la mirada DE GOLPE (brillo de ojos)
        (1.18, "out", P(hd=(-36, 0, 0), bd=(6, 0, 0))),
        # se incorpora
        (1.32, "sp", P(lb=(16, 0, 0), bd=(4, 0, 0), hd=(-16, 0, 0), ra=(10, 0, 20), al=(-20, 0, -14),
                       rl=(28, 0, 6), rlp=(0, 0.8, 0), ll=(-30, 0, -6), llp=(0, 0.8, 0))),
        # camina hasta la lanza (dos pasos)
        (1.44, "sp", P(lb=(8, 0, 0), hd=(-8, 0, 0), rl=(-22, 0, 4), ll=(24, 0, -4), rlp=(0, 0.3, 0), llp=(0, 0.3, 0),
                       ra=(-20, 0, 14), al=(20, 0, -14))),
        # estira la mano hacia la lanza clavada
        (1.56, "sp", P(lb=(16, 0, 0), hd=(-16, 0, 0), ra=(-74, 0, 14), al=(10, 0, -20), rl=(18, 0, 6), ll=(-20, 0, -4))),
        # la ARRANCA de un tirón hacia arriba (1.62)
        (1.63, "out", P(lb=(-6, 0, 0), bd=(-4, 0, 0), hd=(-18, 0, 0), ra=(-166, 0, 10), it_sp=(-70, 0, 0),
                        al=(20, 0, -30), rl=(12, 0, 6), ll=(-12, 0, -4))),
        # la hace girar alrededor del cuerpo (por arriba, por la espalda y de vuelta al frente)
        (1.80, "sp", P(lb=(2, 10, 0), bd=(0, 10, 0), hd=(-10, -10, 0), ra=(-120, 0, 30), it_sp=(-20, 360, 0))),
        (1.98, "sp", P(lb=(6, 24, 0), bd=(2, 18, 0), hd=(-8, -24, 0), ra=(20, 0, 40), it_sp=(10, 720, 0), al=(-30, 0, -20))),
        (2.12, "sp", P(lb=(8, 10, 0), bd=(2, 6, 0), hd=(-8, -12, 0), ra=(-60, 0, 30), it_sp=(20, 900, 0))),
        # GUARDIA con pisotón (2.20), un poco exagerada y se asienta
        (2.20, "out", P(lb=(10, 24, 0), lbp=(0, 0, -0.5), bd=(4, 9, 0), hd=(-8, -26, 0),
                        ra=(-16, 4, 18), al=(-48, -12, 4), it_sp=(24, 1080, 0),
                        rl=(20, 8, 5), rlp=(0, 1.0, 0), ll=(-24, 12, -3), llp=(0, 1.0, 0))),
    ]
    g = guard(1080)
    keys.append((2.45, "sp", g))
    g2 = guard(1080)
    keys.append((L, "io", g2))
    tl = Timeline(keys)

    def extra(t, p):
        if t < 0.70:   # cayendo: tela y brazos flamean con el viento
            add(p, "right_arm", "rot", (shake(t, 3.0), 0, shake(t, 2.0, 1)))
            add(p, "left_arm", "rot", (shake(t, 3.0, 2), 0, shake(t, 2.0, 3)))
            add(p, "head", "rot", (shake(t, 1.0, 4), 0, 0))
        if 0.78 <= t <= 0.90:   # impacto del aterrizaje
            a = 1 - (t - 0.78) / 0.12
            add(p, "low_body", "rot", (shake(t, 1.6 * a), 0, 0))
        if 2.45 <= t:   # respira en guardia
            add(p, "body", "rot", (1.2 * math.sin(2 * math.pi * (t - 2.45) / 0.9), 0, 0))

    def planted(t):
        return [] if t < 0.77 else list(LEGS)

    return bake(tl, L, False, planted, extra, free_air=True)


# ============================================================================= EJÉRCITO DE LANZAS (despertar 2)
# personajes/javi/Skills/Code/Cadena de Lanza/javiSpearArmy.js reproduce estos clips con su propio reloj:
#   prep:   bbTime = min(1.60, st.pt) -> saltitos de calentamiento -> respira -> se agacha como resorte
#   salto:  bbTime = min(.70, t*.78) mientras sube 54 m (0.90s)
#   lanzar: apuntando usa bbTime .04-.20 (oscila: flota comandando) / lluvia: .26 -> 1.35
#   caida:  bbTime = min(1.10, t*.92); el impacto real es a 0.45s -> 0.42 del clip
def bake_awk2_prep():
    L = 1.60
    keys = [
        (0.00, "sp", G0),
        # Baja lanza a un costado relajando hombros para empezar a entrar en calor (0.10s)
        (0.10, "sp", P(lb=(8, 12, 0), bd=(2, 6, 0), hd=(-4, -10, 0),
                       ra=(-26, 0, 18), it_sp=(14, 0, 0), al=(-52, 14, -20),
                       rl=(16, 4, 5), ll=(-18, 6, -4), rlp=(0, 0.5, 0), llp=(0, 0.5, 0))),
        # Saltito #1 (0.14 -> 0.36): rebote ligero sacudiendo hombro/brazo izquierdo
        (0.24, "sp", P(lb=(6, -10, 0), bd=(4, -6, 0), hd=(4, 10, 0),
                       ra=(-18, 0, 22), it_sp=(10, 0, 0), al=(-38, 10, -24),
                       rl=(-14, 0, 6), ll=(16, 0, -5), rlp=(0, 0.8, 0), llp=(0, 0.8, 0))),
        (0.36, "out", P(lb=(12, 10, 0), bd=(4, 6, 0), hd=(-4, -8, 0),
                        ra=(-30, 0, 18), it_sp=(16, 0, 0), al=(-56, 12, -18),
                        rl=(20, 4, 6), ll=(-20, 6, -5), rlp=(0, 1.0, 0), llp=(0, 1.0, 0))),
        # Saltito #2 (0.40 -> 0.64): segundo saltito más ágil soltando tensión del cuerpo
        (0.52, "sp", P(lb=(8, 14, 0), bd=(4, 8, 0), hd=(-6, -12, 0),
                       ra=(-34, 0, 20), it_sp=(8, 0, 0), al=(-44, 14, -22),
                       rl=(18, 0, 6), ll=(-16, 0, -5), rlp=(0, 0.9, 0), llp=(0, 0.9, 0))),
        (0.64, "out", P(lb=(12, 0, 0), bd=(4, 0, 0), hd=(2, 0, 0),
                        ra=(-16, 0, 16), it_sp=(14, 0, 0), al=(-28, 8, -16),
                        rl=(18, 0, 5), ll=(-18, 0, -5), rlp=(0, 0.8, 0), llp=(0, 0.8, 0))),
        # Enfoque mental y respiración profunda (0.74 -> 1.24): pies firmes, pecho se abre e inhala calma
        (0.76, "io", P(lb=(2, 0, 0), bd=(-2, 0, 0), hd=(10, 0, 0),
                       ra=(10, 0, 18), it_sp=(-14, 0, 0), al=(10, 0, -18),
                       rl=(8, 0, 4), ll=(-8, 0, -4), rlp=(0, 0.2, 0), llp=(0, 0.2, 0))),
        (0.96, "io", P(lb=(-8, 0, 0), bd=(-16, 0, 0), hd=(16, 0, 0),
                       ra=(14, 0, 24), it_sp=(-18, 0, 0), al=(14, 0, -24),
                       rl=(6, 0, 4), ll=(-6, 0, -4), rlp=(0, 0.1, 0), llp=(0, 0.1, 0))),
        # Exhala tranquilo y fija la vista arriba al cielo (1.16s)
        (1.16, "io", P(lb=(8, 0, 0), bd=(8, 0, 0), hd=(-14, 0, 0),
                       ra=(22, 0, 18), it_sp=(-6, 0, 0), al=(20, 0, -18),
                       rl=(10, 0, 5), ll=(-10, 0, -4), rlp=(0, 0.4, 0), llp=(0, 0.4, 0))),
        # Agachada profunda como resorte cargando el supersalto al cielo (empalma exacto con awk2_ejercito_salto!)
        (1.40, "sp", P(lb=(22, 0, 0), bd=(8, 0, 0), hd=(-18, 0, 0),
                       ra=(36, 0, 22), it_sp=(140, 0, 0), al=(36, 0, -22),
                       rl=(18, 0, 6), ll=(-20, 0, -4), rlp=(0, 2.4, 0), llp=(0, 2.4, 0))),
        (L, "out", P(lb=(20, 0, 0), bd=(6, 0, 0), hd=(-22, 0, 0),
                     ra=(40, 0, 22), it_sp=(160, 0, 0), al=(40, 0, -22),
                     rl=(16, 0, 6), ll=(-18, 0, -4), rlp=(0, 2.6, 0), llp=(0, 2.6, 0))),
    ]
    tl = Timeline(keys)

    def planted(t):
        if 0.14 < t < 0.35 or 0.40 < t < 0.63:
            return []
        return list(LEGS)

    def air(t):
        return A.arc(t, 0.14, 0.35, 4.5) + A.arc(t, 0.40, 0.63, 5.5)

    def extra(t, p):
        if 1.34 <= t <= 1.60:
            a = (t - 1.34) / 0.26
            add(p, "body", "rot", (shake(t, 0.9 * a), 0, 0))

    return bake(tl, L, False, planted, extra, air)


def bake_awk2_salto():
    L = 0.70
    keys = [
        (0.00, "sp", P(lb=(20, 0, 0), bd=(6, 0, 0), hd=(-22, 0, 0), ra=(40, 0, 22), it_sp=(160, 0, 0), al=(40, 0, -22),
                       rl=(16, 0, 6), rlp=(0, 2.6, 0), ll=(-18, 0, -4), llp=(0, 2.6, 0))),
        # despegue explosivo: estirado como una flecha, lanza al cielo
        (0.12, "out", P(lb=(-6, 0, 0), bd=(-4, 0, 0), hd=(-24, 0, 0), ra=(-176, 0, 8), it_sp=(-88, 0, 0), al=(8, 0, -8),
                        rl=(6, 0, 3), rlp=(0, 0, 0), ll=(-4, 0, -3), llp=(0, 0, 0))),
        # sube girando en espiral
        (0.40, "sp", P(an=(0, 200, 0), lb=(-8, 0, 0), rl=(10, 0, 4), ll=(-14, 0, -4), llp=(0, 1.2, 0))),
        (L, "io", P(an=(0, 360, 0), lb=(-6, 0, 0), hd=(-18, 0, 0), rl=(4, 0, 3), ll=(-8, 0, -3))),
    ]
    tl = Timeline(keys)
    return bake(tl, L, False, lambda t: list(LEGS) if t < 0.1 else [], None, free_air=True)


def bake_awk2_lanzar():
    L = 1.35
    HOVER = P(an=(0, 0, 0), lb=(-4, 0, 0), bd=(-2, 0, 0), hd=(12, 0, 0),
              ra=(-16, 0, 72), it_sp=(0, 0, 0), al=(-16, 0, -72),
              rl=(22, 0, 6), rlp=(0, 1.6, 0), ll=(-10, 0, -4), llp=(0, 0.4, 0))
    keys = [
        # flota comandando el ejército: brazos abiertos, mira el campo de batalla (oscila entre .04 y .20)
        (0.00, "sp", HOVER),
        (0.12, "sp", P(lb=(-6, 0, 0), ra=(-20, 0, 76), al=(-20, 0, -76), hd=(14, 0, 0))),
        (0.22, "sp", P(lb=(-3, 0, 0), ra=(-14, 0, 70), al=(-14, 0, -70), hd=(10, 0, 0))),
        # alza la lanza al cielo
        (0.34, "sp", P(lb=(-12, 0, 0), bd=(-6, 0, 0), hd=(-22, 0, 0), ra=(-178, 0, 6), it_sp=(-88, 0, 0), al=(-60, 0, -40))),
        # ¡ORDEN!: barre la lanza hacia abajo apuntando a la zona; las lanzas caen
        (0.46, "out", P(lb=(24, 0, 0), bd=(8, 0, 0), hd=(8, 0, 0), ra=(-74, 0, 10), it_sp=(52, 0, 0), al=(40, 0, -44),
                        rl=(40, 0, 6), rlp=(0, 2.0, 0), ll=(-12, 0, -4), llp=(0, 0.6, 0))),
        (0.62, "sp", P(lb=(20, 0, 0), ra=(-70, 0, 12), al=(36, 0, -40))),
        # pequeños golpes de mando mientras llueven las lanzas
        (0.80, "sp", P(lb=(24, 0, 0), ra=(-80, 0, 10), it_sp=(58, 0, 0))),
        (0.96, "sp", P(lb=(20, 0, 0), ra=(-68, 0, 12), it_sp=(50, 0, 0))),
        (1.12, "out", P(lb=(26, 0, 0), ra=(-84, 0, 10), it_sp=(60, 0, 0), hd=(12, 0, 0))),
        (L, "io", P(lb=(20, 0, 0), ra=(-72, 0, 12), it_sp=(52, 0, 0), hd=(8, 0, 0))),
    ]
    tl = Timeline(keys)

    def extra(t, p):
        if t >= 0.46:   # tiembla de poder mientras manda la lluvia
            add(p, "body", "rot", (shake(t, 1.0), 0, shake(t, 0.6, 1)))
            add(p, "right_arm", "rot", (shake(t, 1.4, 2), 0, 0))
        else:           # pelo / ropa con el viento de las alturas
            add(p, "left_arm", "rot", (shake(t, 1.2, 3), 0, 0))

    return bake(tl, L, False, lambda t: [], extra, free_air=True)


def bake_awk2_caida():
    L = 1.10
    keys = [
        # cae como meteoro: recogido, lanza abajo apuntando al suelo
        (0.00, "sp", P(lb=(22, 0, 0), bd=(6, 0, 0), hd=(20, 0, 0), ra=(-10, 0, 14), it_sp=(88, 0, 0), al=(30, 0, -30),
                       rl=(-30, 0, 6), rlp=(0, 2.4, 0), ll=(-40, 0, -6), llp=(0, 2.4, 0))),
        (0.34, "sp", P(lb=(16, 0, 0), hd=(14, 0, 0), ra=(-4, 0, 12), rl=(-10, 0, 6), rlp=(0, 1.0, 0), ll=(-22, 0, -6), llp=(0, 1.0, 0))),
        # ¡IMPACTO! (0.42): aterrizaje de héroe con la lanza clavada al frente
        (0.42, "out", P(lb=(30, 0, 0), bd=(14, 0, 0), hd=(6, 0, 0), ra=(-56, 0, 10), it_sp=(75, 0, 1), al=(-74, 0, 8),
                        rl=(38, 0, 8), rlp=(0, 1.0, 0), ll=(-26, 0, -8), llp=(0, 1.8, 0))),
        (0.52, "sp", P(lb=(34, 0, 0), bd=(16, 0, 0), hd=(12, 0, 0), rlp=(0, 1.4, 0), llp=(0, 2.2, 0))),
        (0.72, "sp", P(lb=(30, 0, 0), hd=(-20, 0, 0))),   # levanta la mirada
        # arranca la lanza y vuelve a la guardia
        (0.88, "sp", P(lb=(10, 8, 0), bd=(2, 4, 0), hd=(-10, -10, 0), ra=(-150, 0, 14), it_sp=(-60, 0, 0), al=(10, 0, -20),
                       rl=(20, 0, 6), rlp=(0, 0.6, 0), ll=(-22, 0, -4), llp=(0, 0.6, 0))),
        (0.98, "out", dict(guard(360))),
        (L, "io", guard(360)),
    ]
    tl = Timeline(keys)

    def extra(t, p):
        if t < 0.40:
            add(p, "left_arm", "rot", (shake(t, 3.0), 0, shake(t, 2.0, 1)))
            add(p, "head", "rot", (shake(t, 1.0, 2), 0, 0))
        if 0.42 <= t <= 0.54:
            a = 1 - (t - 0.42) / 0.12
            add(p, "low_body", "rot", (shake(t, 1.8 * a), 0, 0))

    return bake(tl, L, False, lambda t: [] if t < 0.41 else list(LEGS), extra, free_air=True)


# ============================================================================= 1F) VARIANTE DE MUERTE H1: CAZA EN EL AIRE (OPCIÓN C)
# Sincronizada con personajes/javi/Skills/Code/Embestida/lunge.js (L = 1.68s):
#   0.00-0.14 gancho ascendente lanza a la víctima arriba   0.18-0.34 paso relámpago detrás en el aire
#   0.42 corte aéreo #1 (D->I)   0.66 corte/estocada aérea #2 (I->D)   0.80 alza lanza encima
#   1.06 impacto meteórico en cráter + ejecución   1.30 arranca lanza -> 1.68 guardia
def bake_h1_finisher():
    L = 1.68
    keys = [
        (0.00, "sp", P(la=(14, 0, 0), lb=(18, -8, 0), bd=(4, -6, 0), hd=(-34, 6, 0),
                       ra=(-86, 0, 6), rap=(0, 0.3, -0.4), it_sp=(2, 0, 0), al=(50, 0, -16),
                       rl=(44, 0, 4), ll=(-38, 0, -4), rlp=(0, 0.8, 0), llp=(0, 0.8, 0))),
        # se agacha cargando la lanza abajo a la derecha
        (0.06, "in", P(la=(4, 0, 0), lb=(24, 34, 0), bd=(8, 14, 0), hd=(-24, -32, 0),
                       ra=(-18, 0, 34), rap=(0, 0, 0), it_sp=(44, 0, 0), al=(-52, 0, -24),
                       rl=(34, 10, 6), ll=(-36, 12, -4), rlp=(0, 2.2, 0), llp=(0, 2.2, 0))),
        # GANCHO ASCENDENTE (0.14): lanza a la víctima hacia el cielo
        (0.14, "out", P(la=(-8, 0, 0), lb=(-12, -32, 0), bd=(-6, -14, 0), hd=(-28, 28, 0),
                        ra=(-162, 0, -14), it_sp=(-68, 0, 0), al=(46, 0, -48),
                        rl=(16, -8, 6), ll=(-20, -6, -4), rlp=(0, 0, 0), llp=(0, 1.2, 0))),
        # despegue relámpago aerodinámico apareciendo detrás en el aire
        (0.24, "sp", P(la=(18, 0, 0), lb=(24, 0, 0), bd=(8, 0, 0), hd=(-30, 0, 0),
                       ra=(28, 0, 18), it_sp=(120, 0, 0), al=(56, 0, -24),
                       rl=(-24, 0, 6), ll=(-42, 0, -6), rlp=(0, 2.2, 0), llp=(0, 2.8, 0))),
        # carga aérea #1 arriba-derecha
        (0.33, "in", P(la=(4, 0, -8), lb=(10, 40, -6), bd=(4, 18, 0), hd=(10, -42, 0),
                       ra=(-146, 0, -28), it_sp=(-24, 0, 0), al=(-38, 0, -34),
                       rl=(-34, 6, 8), ll=(24, -4, -6), rlp=(0, 2.6, 0), llp=(0, 1.4, 0))),
        # CORTE AÉREO #1 (0.42): tajo diagonal D -> I
        (0.42, "out", P(la=(14, 0, 10), lb=(20, -44, 8), bd=(8, -22, 0), hd=(-8, 38, 0),
                        ra=(-56, 0, -34), it_sp=(28, 360, 0), al=(44, 0, -56),
                        rl=(32, -8, 8), ll=(-36, -6, -6), rlp=(0, 1.2, 0), llp=(0, 2.4, 0))),
        (0.50, "sp", P(la=(10, 0, 8), lb=(16, -40, 6), ra=(-42, 0, -38), al=(48, 0, -52))),
        # carga aérea #2 abajo-izquierda
        (0.58, "in", P(la=(8, 0, 8), lb=(14, -38, 6), bd=(6, -16, 0), hd=(6, 34, 0),
                       ra=(-28, 0, -40), it_sp=(52, 360, 0), al=(-54, 0, -18),
                       rl=(-30, -6, 6), ll=(26, -4, -6), rlp=(0, 2.2, 0), llp=(0, 1.4, 0))),
        # ESTOCADA / CORTE AÉREO #2 (0.66): I -> D subiendo por encima
        (0.66, "out", P(la=(18, 0, -4), lb=(16, 26, -6), bd=(6, 12, 0), hd=(16, -24, 0),
                        ra=(-94, 0, 12), rap=(0, 0.3, -0.6), it_sp=(18, 720, 0), al=(62, 0, -24),
                        rl=(44, 6, 6), ll=(-40, 4, -6), rlp=(0, 0.8, 0), llp=(0, 2.2, 0))),
        # apex meteórico: alza la lanza cargando la picada mortal
        (0.80, "sp", P(la=(-14, 0, 0), lb=(-18, 12, 0), bd=(-8, 6, 0), hd=(24, -10, 0),
                       ra=(-186, 0, -10), rap=(0, 0.2, 0.1), it_sp=(-50, 720, 0), al=(-82, 0, -12),
                       rl=(-32, 6, 6), ll=(22, -4, -6), rlp=(0, 2.4, 0), llp=(0, 1.2, 0))),
        # picada en caída libre: lanza apuntando verticalmente hacia la víctima
        (0.94, "in", P(la=(26, 0, 0), lb=(24, 0, 0), bd=(8, 0, 0), hd=(12, 0, 0),
                       ra=(-64, 0, 12), rap=(0, 0.1, -0.2), it_sp=(78, 720, 0), al=(48, 0, -34),
                       rl=(-24, 0, 6), ll=(22, 0, -6), rlp=(0, 2.0, 0), llp=(0, 1.2, 0))),
        # ¡IMPACTO METEÓRICO EN EL CRÁTER! (1.06)
        (1.06, "out", P(la=(0, 0, 0), lb=(32, -16, 0), bd=(12, -8, 0), hd=(10, 14, 0),
                        ra=(-52, 0, 10), rap=(0, 0, 0), it_sp=(75, 720, 1), al=(52, 0, -44),
                        rl=(40, -6, 8), ll=(-30, -8, -8), rlp=(0, 1.2, 0), llp=(0, 2.0, 0))),
        (1.16, "sp", P(lb=(36, -16, 0), hd=(14, 14, 0), rlp=(0, 1.8, 0), llp=(0, 2.5, 0))),
        # arranca la lanza del suelo
        (1.30, "out", P(la=(-2, 0, 0), lb=(-4, 8, 0), bd=(-2, 4, 0), hd=(-14, -10, 0),
                        ra=(-154, 0, -10), it_sp=(-58, 720, 0), al=(14, 0, -24),
                        rl=(14, 4, 6), ll=(-16, 6, -4), rlp=(0, 0.4, 0), llp=(0, 0.4, 0))),
        # floreo 360° regresando a la guardia
        (1.48, "sp", P(lb=(4, 16, 0), hd=(-6, -18, 0), ra=(-60, 4, 22), it_sp=(-12, 920, 0),
                       al=(-28, -4, -14), rlp=(0, 0.4, 0), llp=(0, 0.4, 0))),
        (L, "io", guard(1080)),
    ]
    tl = Timeline(keys)

    def extra(t, p):
        if 0.76 <= t <= 0.92:
            a = (t - 0.76) / 0.16
            add(p, "body", "rot", (shake(t, 1.4 * a), 0, shake(t, 0.8 * a, 1)))
            add(p, "right_arm", "rot", (shake(t, 1.8 * a, 2), 0, 0))
        for c in (0.14, 0.42, 0.66, 1.06):
            if c <= t <= c + 0.09:
                a = 1 - (t - c) / 0.09
                add(p, "low_body", "rot", (shake(t, (1.8 if c > 1.0 else 1.1) * a), 0, 0))

    def planted(t):
        if 0.14 < t < 1.05:
            return []
        return list(LEGS)

    return bake(tl, L, False, planted, extra, free_air=True)


def bake_h1_finisher_victima():
    """Víctima sincronizada con `habilidad_1_finisher` (1.68s): gancho -> corte 1 -> corte 2 -> estrellada al suelo."""
    L = 1.68
    keys = [
        # golpeada por la estocada inicial
        (0.00, "sp", P(la=(-6, 0, 0), lb=(-14, 0, 0), bd=(-6, 0, 0), hd=(-18, 0, 0),
                       ra=(-42, 0, 28), al=(-42, 0, -28), rl=(12, 0, 4), ll=(-14, 0, -4))),
        # lanzada al cielo por el gancho ascendente
        (0.14, "out", P(la=(-18, 0, 0), lb=(-24, 8, 0), bd=(-10, 4, 0), hd=(-36, 0, 0),
                        ra=(-132, 0, -38), al=(-132, 0, 38), rl=(-28, 0, 10), ll=(16, 0, -10),
                        rlp=(0, 1.8, 0), llp=(0, 0.8, 0))),
        # flotando aturdida en el ápice antes del primer corte
        (0.32, "sp", P(la=(-12, 16, 4), lb=(10, 8, 0), bd=(4, 4, 0), hd=(18, -12, 0),
                       ra=(-64, 0, 46), al=(-64, 0, -46), rl=(-24, 0, 12), ll=(-36, 0, -12),
                       rlp=(0, 1.8, 0), llp=(0, 2.2, 0))),
        # AZOTADA POR CORTE #1 (D->I)
        (0.42, "out", P(la=(-8, -28, -14), lb=(-12, -26, -10), bd=(-6, -18, 0), hd=(-26, 30, 12),
                        ra=(-118, 12, -48), al=(28, -10, -54), rl=(28, -8, 12), ll=(-34, -8, -12),
                        rlp=(0, 1.0, 0), llp=(0, 1.6, 0))),
        (0.56, "sp", P(la=(12, 0, 6), lb=(8, 12, 6), hd=(20, -10, -6), ra=(-44, 0, 52), al=(-52, 0, -52))),
        # ATRAVESADA POR CORTE #2 (I->D)
        (0.66, "out", P(la=(-16, 32, 12), lb=(-18, 28, 10), bd=(-8, 18, 0), hd=(-34, -34, -10),
                        ra=(24, 10, 56), al=(-126, -14, 48), rl=(-32, 6, 12), ll=(34, 8, -12))),
        # mirando arriba en caída libre boca arriba
        (0.86, "sp", P(la=(-32, 0, 0), lb=(-18, 0, 0), bd=(-8, 0, 0), hd=(-22, 0, 0),
                       ra=(-136, 0, -42), al=(-136, 0, 42), rl=(26, 0, 14), ll=(16, 0, -14))),
        # ¡APLASTADA CONTRA EL CRÁTER! (1.06)
        (1.06, "out", P(la=(-72, 0, 0), lb=(-14, 0, 0), bd=(-4, 0, 0), hd=(-24, 0, 0),
                        ra=(-82, 0, 58), al=(-82, 0, -58), rl=(12, 0, 16), ll=(8, 0, -16),
                        rlp=(0, 0.4, 0), llp=(0, 0.4, 0))),
        (L, "io", P(la=(-78, 0, 0), lb=(-10, 0, 0), hd=(-18, 0, 0), ra=(-76, 0, 64), al=(-76, 0, -64))),
    ]
    tl = Timeline(keys)

    def extra(t, p):
        for c in (0.14, 0.42, 0.66, 1.06):
            if c <= t <= c + 0.09:
                a = 1 - (t - c) / 0.09
                add(p, "low_body", "rot", (shake(t, 1.5 * a), shake(t, 1.2 * a, 1), 0))

    return bake(tl, L, False, lambda t: [], extra, free_air=True)


# ============================================================================= WALL COMBO (Javi)
def bake_wall_combo():
    L = 1.72
    tl = Timeline([
        (0.00, "sp", G0),
        # Coiled rapid thrust prep (0.06s)
        (0.06, "sp", P(lb=(12, -32, 0), bd=(8, -12, 0), hd=(-10, 32, 0),
                       ra=(32, -16, 18), it_sp=(0, 0, 0), al=(-58, 14, -18),
                       rl=(24, -16, 5), ll=(-26, 8, -5), rlp=(0, 0.8, 0), llp=(0, 0.4, 0))),
        # HIT 1 (0.15s): Estocada fulminante al abdomen contra el muro
        (0.15, "out", P(lb=(20, 26, 0), bd=(12, 16, 0), hd=(-14, -30, 0),
                        ra=(-92, 10, 6), it_sp=(8, 0, 0), al=(34, -12, -18),
                        rl=(-28, 12, 5), ll=(26, -12, -4), rlp=(0, 0.3, 0), llp=(0, 0.9, 0))),
        # Recoil + armar corte cruzado (0.27s)
        (0.27, "sp", P(lb=(12, 34, 0), bd=(8, 14, 0), hd=(-10, -34, 0),
                       ra=(-62, -26, 26), it_sp=(18, 0, 0), al=(-46, 20, -18),
                       rl=(20, 14, 5), ll=(-24, -10, -5))),
        # HIT 2 (0.39s): Corte diagonal ascendente con lanza
        (0.39, "out", P(lb=(22, -28, 0), bd=(12, -14, 0), hd=(-16, 28, 0),
                        ra=(-116, -24, 24), it_sp=(12, 0, 0), al=(-68, 12, -20),
                        rl=(-26, -10, 5), ll=(28, 10, -4))),
        # Armado amplio izquierda (0.54s)
        (0.54, "sp", P(lb=(14, -40, 0), bd=(10, -16, 0), hd=(-12, 40, 0),
                       ra=(-44, -42, 42), it_sp=(24, 0, 0), al=(-48, 22, -16),
                       rl=(26, -14, 6), ll=(-24, 12, -5))),
        # HIT 3 (0.67s): Barrido horizontal demoledor aplastando contra la pared
        (0.67, "out", P(lb=(20, 38, 0), bd=(12, 18, 0), hd=(-16, -38, 0),
                        ra=(-82, 48, 36), it_sp=(10, 0, 0), al=(38, -18, -22),
                        rl=(-28, 14, 5), ll=(28, -14, -5))),
        # Paso atrás + giro heroico de lanza cargando el golpe final (0.84 -> 1.12s)
        (0.84, "io", P(lb=(6, -24, 0), bd=(4, -10, 0), hd=(-8, 24, 0),
                       ra=(-128, 0, 26), it_sp=(36, 0, 0), al=(-54, 16, -18),
                       rl=(28, -8, 6), ll=(-28, 8, -5), rlp=(0, 1.4, 0), llp=(0, 0.8, 0))),
        (1.06, "sp", P(lb=(-10, -48, 0), bd=(-6, -16, 0), hd=(10, 46, 0),
                       ra=(52, -28, 22), it_sp=(0, 0, 0), al=(-82, 12, -8),
                       rl=(-32, -14, 6), ll=(34, 12, -6), rlp=(0, 1.2, 0), llp=(0, 0.4, 0))),
        # HIT FINAL (1.29s): EMPALAMIENTO DEVASTADOR A DOS MANOS QUE REVIENTA EL MURO
        (1.29, "out", P(lb=(34, 34, 0), bd=(14, 14, 0), hd=(-26, -34, 0),
                        ra=(-92, 16, 6), it_sp=(6, 0, 0), al=(-86, -20, -14),
                        rl=(-38, 12, 6), ll=(36, -12, -5), rlp=(0, 0.5, 0), llp=(0, 1.4, 0))),
        (1.48, "sp", P(lb=(26, 28, 0), bd=(10, 10, 0), hd=(-20, -28, 0),
                       ra=(-88, 14, 8), it_sp=(8, 0, 0), al=(-76, -16, -16))),
        (L, "io", GUARD),
    ])
    def extra(t, p):
        for c in (0.15, 0.39, 0.67, 1.29):
            if c <= t <= c + 0.08:
                a = 1 - (t - c) / 0.08
                mag = 2.6 if c == 1.29 else 1.4
                add(p, "low_body", "rot", (shake(t, mag * a), shake(t, 0.8 * mag * a, 1), 0))
    return bake(tl, L, False, lambda t: LEGS if (0.0 <= t <= 0.72 or 1.24 <= t <= 1.72) else [], extra)


def bake_wall_combo_victima():
    L = 1.72
    # Víctima empotrada de espaldas contra la pared mirando hacia el atacante
    tl = Timeline([
        (0.00, "sp", P(la=(-12, 0, 0), lb=(-14, 0, 0), bd=(6, 0, 0), hd=(10, 0, 0),
                       ra=(-18, 0, 48), al=(-18, 0, -48), rl=(12, 0, 6), ll=(12, 0, -6))),
        # Golpe 1 (0.15s)
        (0.15, "out", P(la=(-14, 0, 0), lb=(-18, -12, 0), bd=(20, 10, 0), hd=(-28, 14, -8),
                        ra=(-34, 0, 58), al=(-22, 0, -52), rl=(-10, 0, 10), ll=(-8, 0, -10))),
        # Golpe 2 (0.39s)
        (0.39, "out", P(la=(-14, 0, 0), lb=(-18, 14, 0), bd=(22, -14, 0), hd=(-30, -18, 10),
                        ra=(-24, 0, 52), al=(-38, 0, -60), rl=(-12, 0, 10), ll=(-10, 0, -10))),
        # Golpe 3 (0.67s)
        (0.67, "out", P(la=(-16, 0, 0), lb=(-20, -28, 0), bd=(-10, 22, 0), hd=(-22, -32, 14),
                        ra=(-42, 0, 64), al=(-30, 0, -58), rl=(-16, 0, 12), ll=(-14, 0, -12))),
        # Aturdido jadeando pegado al muro (0.90 -> 1.20s)
        (0.96, "io", P(la=(-8, 0, 0), lb=(10, 0, 0), bd=(18, 0, 0), hd=(26, 0, 0),
                       ra=(12, 0, 28), al=(12, 0, -28), rl=(-24, 0, 8), ll=(-24, 0, -8))),
        (1.20, "sp", P(la=(-10, 0, 0), lb=(8, 0, 0), bd=(16, 0, 0), hd=(22, 0, 0),
                       ra=(10, 0, 32), al=(10, 0, -32))),
        # IMPACTO FINAL (1.29s): Estampado con fuerza brutal contra el muro antes de salir volando
        (1.29, "out", P(la=(-22, 0, 0), lb=(-26, 0, 0), bd=(-22, 0, 0), hd=(-48, 0, 0),
                        ra=(-48, 0, 72), al=(-48, 0, -72), rl=(-26, 0, 14), ll=(-22, 0, -14))),
        (L, "io", P(la=(-26, 0, 0), lb=(-22, 0, 0), bd=(-14, 0, 0), hd=(-34, 0, 0),
                    ra=(-36, 0, 66), al=(-36, 0, -66), rl=(-20, 0, 14), ll=(-18, 0, -14))),
    ])
    def extra(t, p):
        for c in (0.15, 0.39, 0.67, 1.29):
            if c <= t <= c + 0.10:
                a = 1 - (t - c) / 0.10
                mag = 3.2 if c == 1.29 else 1.8
                add(p, "low_body", "rot", (shake(t, mag * a), shake(t, mag * a, 1), 0))
    return bake(tl, L, False, lambda t: [], extra, free_air=True)


BUILDERS = {
    "awk2_ejercito_prep": bake_awk2_prep,
    "awk2_ejercito_salto": bake_awk2_salto,
    "awk2_ejercito_lanzar": bake_awk2_lanzar,
    "awk2_ejercito_caida": bake_awk2_caida,
    "entrada_mundo": bake_entrada,
    "wall_combo": bake_wall_combo,
    "wall_combo_victima": bake_wall_combo_victima,
    "habilidad_1_embestida": bake_h1,
    "habilidad_1_combo": bake_h1_combo,
    "habilidad_1_finisher": bake_h1_finisher,
    "habilidad_1_finisher_victima": bake_h1_finisher_victima,
    "habilidad_2_lanza_leal": bake_h2,
    "habilidad_2_finisher": bake_h2_finisher,
    "habilidad_2_finisher_victima": bake_h2_finisher_victima,
    "habilidad_2_arrastre_finisher": bake_h2_drag_finisher,
    "habilidad_2_arrastre_finisher_victima": bake_h2_drag_finisher_victima,
    "habilidad_3_torbellino": bake_h3,
    "habilidad_3_finisher": bake_h3_finisher,
    "habilidad_3_finisher_victima": bake_h3_finisher_victima,
    "habilidad_4_picado_del_dragón": bake_h4,
    "habilidad_4_finisher": bake_h4_finisher,
    "habilidad_4_finisher_victima": bake_h4_finisher_victima,
}


# ----------------------------------------------------------------------------- escribir / importar
def write_bbmodel(all_frames):
    data = json.loads(TEMPLATE.read_text(encoding="utf-8"))
    group_uuid = {g["name"]: g["uuid"] for g in data["groups"]}
    anims = []
    for name, fr in all_frames.items():
        existing = {group_uuid[b]: {"name": b} for b in A.BONES}
        anims.append({
            "uuid": str(uuid.uuid5(uuid.NAMESPACE_URL, "blockstrike/javi_hab_anime/" + name)),
            "name": name, "loop": "once", "override": False, "length": round(fr[-1][0], 5), "snapping": 24,
            "selected": False, "group_name": "", "scope": 0, "anim_time_update": "", "blend_weight": "",
            "start_delay": "", "loop_delay": "",
            "animators": A.frames_to_animators(fr, fr[-1][0], existing),
        })
        print(f"  {name:30s} largo={fr[-1][0]:.2f}s  keyframes={sum(len(x['keyframes']) for x in anims[-1]['animators'].values())}")
    data["animations"] = anims
    data["name"] = "Javicubito_Habilidades_Editar"
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("Escrito", OUT)


def importar():
    import autor_javi_m1_bg as m1
    from importar_javi_ulti_bbmodel import editar_a_juego
    data = json.loads(OUT.read_text(encoding="utf-8"))
    BACKUP.mkdir(parents=True, exist_ok=True)
    for anim in data["animations"]:
        name = anim["name"]
        folder = CLIP_FOLDER.get(name)
        if not folder:
            continue
        dst = ANIM_DIR / folder / f"{name}.json"
        contacts = []
        if dst.exists():
            old = json.loads(dst.read_text(encoding="utf-8"))
            contacts = old.get("contacts", [])
            bk = BACKUP / f"{name}.json"
            if not bk.exists():
                shutil.copy2(dst, bk)   # copia del clip anterior (una sola vez)
        clip = m1.compile_clip(editar_a_juego(anim), contacts)
        dst.write_text(json.dumps(clip, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"  -> {folder}/{name}.json  len={clip['length']}s  contacts={contacts}")
    for i in range(5):   # Windows a veces tiene js/animations.js tomado un instante
        r = subprocess.run([sys.executable, str(TOOLS / "actualizar_personajes.py")])
        if r.returncode == 0:
            break
        time.sleep(1.0)
    print("Listo: habilidades actualizadas en el juego. Copia de los clips anteriores en", BACKUP)


def main():
    if "--importar" in sys.argv:
        importar()
        return
    frames = {k: fn() for k, fn in BUILDERS.items()}
    if "--revisar" in sys.argv:
        A.revisar(frames)
        return
    if "--render" in sys.argv:
        A.render(frames, Path(sys.argv[sys.argv.index("--render") + 1]), cols=10, views=((90, 0), (35, 10)))
        if "--solo-render" in sys.argv:
            return
    write_bbmodel(frames)


if __name__ == "__main__":
    main()
