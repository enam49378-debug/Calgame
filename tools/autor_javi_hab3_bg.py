# -*- coding: utf-8 -*-
"""
Autor de animación estilo Anime / Roblox Battlegrounds para Habilidad 3 de Javicubito:
  "Asalto de Pértiga" — Versión pulida (Root Motion real por código):

  IMPORTANTE: El desplazamiento horizontal XZ (carrerita, rodeo por la derecha de la lanza,
  persecución y proyección en golpes) lo ejecuta `whirl.js` moviendo REALMENTE `f.pos` y `hitTg.pos`,
  de modo que sombra, cámara, colisiones, VFX de botas y posición final coinciden 1:1 y NUNCA
  retrocede ni hace teleport al terminar la animación!

  Aquí autoramos:
    * Elevación vertical real (`low_anchor.y`) en vuelo de pértiga y saltos aéreos.
    * Giros completos limpios en Y (`low_anchor.ry`, sin gimbal lock).
    * Poses asimétricas, contramovimientos de cadera/torso/hombros/cabeza, arcos elegantes y holds.

Clips generados (BBS + R6):
  1) habilidad_3_torbellino (1.92s)       -> 0.00-1.32s pértiga+patada+caída | 1.32-1.92s recogida si falla
  2) habilidad_3_impulso_combo (2.80s)    -> empieza en pose exacta de t=1.32s (k=0.00 -> 2.80 => fin t=4.12s)
  3) habilidad_3_impulso_victima (2.52s)  -> reacción expresiva desde patada (t=1.08s) hasta remate (t=3.44s)
"""
import json
import sys
from pathlib import Path

TOOLS_DIR = Path(__file__).resolve().parent
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

import gen_javicubito_movement as javi_mod
import gen_javicubito_m1 as old_m1
import autor_javi_m1_bg as m1_bg

REPO = TOOLS_DIR.parent
HAB3_ANIM_DIR = REPO / "personajes" / "javi" / "Skills" / "Animation" / "Torbellino"
BBS_BBMODEL = m1_bg.BBS_BBMODEL
R6_BBMODEL = m1_bg.R6_BBMODEL
BASE_BBMODEL = m1_bg.BASE_BBMODEL
SCRATCH_DIR = m1_bg.SCRATCH_DIR
make_leg_pts = m1_bg.make_leg_pts


def author_javi_bg_hab3(bone_uuids):
    make_anim = javi_mod.make_bb_anim
    anims = []
    sample_map = {}

    i0 = {
        "low_body": {"rotation": (3.0, -20.0, 2.5), "position": (0.25, 0.52, 0.10)},
        "body": {"rotation": (-2.5, 5.0, 1.5)},
        "head": {"rotation": (-2.0, 15.0, -1.5)},
        "right_arm": {"rotation": (-44.0, -18.0, 14.0), "position": (-0.18, 0.45, -0.60)},
        "left_arm": {"rotation": (22.0, 16.0, -24.0), "position": (0.0, 0.40, 0.30)},
    }
    g_item = (8.0, -10.0, 0.0)

    # Pose exacta de empalme al aterrizar tomando el asta clavada (t=1.32s del Clip 1 == k=0.00s de Clip 2)
    catch_anchor_pos = (0.0, 1.40, 0.0)
    catch_lb_rot = (22.0, -34.0, -4.0)
    catch_lb_pos = (0.18, -1.95, -0.95)
    catch_b_rot = (16.0, -14.0, -4.0)
    catch_h_rot = (-14.0, 26.0, 3.0)
    catch_ra_rot = (-48.0, -24.0, 12.0)
    catch_ra_pos = (-0.04, 0.28, -0.82)
    catch_ri_rot = (36.0, -6.0, 0.0)
    catch_la_rot = (-28.0, 18.0, -24.0)
    catch_la_pos = (0.04, 0.32, -0.35)
    catch_rl = (-32.0, 14.0, 9.0, -0.50, -2.00, 0.0)
    catch_ll = (34.0, -16.0, -9.5, 0.46, 2.05, 0.0)

    # =========================================================================
    # 1) FASE PÉRTIGA + PATADA + CAÍDA (1.92s; si acierta salta a Clip 2 en 1.32s)
    # =========================================================================
    L1 = 1.92
    tracks_p1 = {
        "low_anchor": {
            "position": [
                (0.00, 0.0,  0.00, 0.0),
                (0.14, 0.0,  1.20, 0.0),   # Zancada 1 corriendo (salto liviano de paso)
                (0.28, 0.0,  1.80, 0.0),   # Zancada 2 alzando lanza alta
                (0.44, 0.0,  2.60, 0.0),   # Clava lanza (compensa inclinación para y0=0)
                (0.54, 0.0,  2.40, 0.0),   # Hold de clavada firme
                (0.68, 0.0, 14.50, 0.0),   # Despega apoyando brazos en mango clavado (f.pos rodea derecha!)
                (0.84, 0.0, 22.00, 0.0),   # Ápice volando muy alto en el aire (+1.38 blq)!
                (0.98, 0.0, 18.00, 0.0),   # Desciende rotando para descargar la patada
                (1.08, 0.0, 13.50, 0.0),   # ¡PATADA VOLADORA ANIME EN EL AIRE!
                (1.18, 0.0, 11.50, 0.0),   # Hold de impacto aéreo
                (1.32, *catch_anchor_pos), # Aterriza mirando hacia el asta clavada (EMPALME)
                (1.54, 0.0,  0.40, 0.0),   # (Fallo) arranca tranquilo la lanza y vuelve a guardia
                (1.74, 0.0,  0.00, 0.0),
                (L1,   0.0,  0.00, 0.0),
            ],
            "rotation": [
                (0.00, 0.0,    0.0, 0.0),
                (0.14, 0.0,    0.0, 0.0),
                (0.28, 0.0,    0.0, 0.0),
                (0.44, 0.0,    0.0, 0.0),
                (0.54, 0.0,    0.0, 0.0),
                (0.68, 0.0,  -80.0, 0.0),   # Gira mirando hacia el centro mientras pasa a la derecha
                (0.84, 0.0, -180.0, 0.0),   # Mitad del rodeo aéreo alrededor del mango
                (0.98, 0.0, -285.0, 0.0),
                (1.08, 0.0, -346.0, 0.0),   # Perfil limpio de patada voladora
                (1.18, 0.0, -350.0, 0.0),
                (1.32, 0.0, -360.0, 0.0),   # 360° exacto al aterrizar
                (1.54, 0.0, -360.0, 0.0),
                (L1,   0.0, -360.0, 0.0),
            ],
        },
        "low_body": {
            "rotation": [
                (0.00,   3.0, -20.0,   2.5),
                (0.14,  18.0,  14.0,  -3.0),  # Paso 1 expresivo con giro de cadera
                (0.28,   8.0, -26.0,   5.0),  # Paso 2 abre cadera alzando lanza
                (0.44,  30.0,  -8.0,  -4.0),  # Clavada potente
                (0.54,  28.0, -10.0,  -3.5),
                (0.68,  34.0,  -6.0,  16.0),  # Se tira al frente apoyado en brazos
                (0.84,  22.0,  -4.0,  32.0),  # Cuerpo inclinado volando elegante!
                (0.98, -14.0, -14.0,  14.0),
                (1.08, -28.0, -26.0,  12.0),  # Contrapeso elegante para la patada alta!
                (1.18, -26.0, -26.0,  10.0),
                (1.32, *catch_lb_rot),
                (1.54, -10.0, -18.0,   2.0),
                (1.74,   2.0, -20.0,   2.5),
                (L1,    *i0["low_body"]["rotation"]),
            ],
            "position": [
                (0.00,  0.25,  0.52,  0.10),
                (0.14,  0.14, -0.55, -0.45),
                (0.28,  0.10, -0.35, -0.30),
                (0.44,  0.18, -2.05, -1.35),
                (0.54,  0.18, -1.95, -1.25),
                (0.68,  0.08, -0.25, -0.20),
                (0.84,  0.06,  0.00,  0.00),
                (0.98,  0.08, -0.10,  0.15),
                (1.08,  0.12, -0.15,  0.20),
                (1.18,  0.12, -0.15,  0.15),
                (1.32, *catch_lb_pos),
                (1.54,  0.16, -0.45, -0.10),
                (1.74,  0.22,  0.25,  0.05),
                (L1,   *i0["low_body"]["position"]),
            ],
        },
        "body": {
            "rotation": [
                (0.00,  -2.5,   5.0,   1.5),
                (0.14,  14.0,  -8.0,   2.0),
                (0.28, -14.0, -16.0,   5.0),
                (0.44,  20.0,   8.0,  -4.0),
                (0.54,  18.0,   8.0,  -4.0),
                (0.68,  18.0,  12.0,   8.0),
                (0.84,  16.0,   8.0,  12.0),
                (0.98,  -8.0, -10.0,   8.0),
                (1.08, -18.0, -22.0,   8.0),
                (1.18, -16.0, -20.0,   6.0),
                (1.32, *catch_b_rot),
                (1.54, -10.0,  -4.0,   2.0),
                (1.74,  -4.0,   2.0,   1.5),
                (L1,    *i0["body"]["rotation"]),
            ],
        },
        "head": {
            "rotation": [
                (0.00,  -2.0,  15.0,  -1.5),
                (0.14, -14.0,  -8.0,  -1.0),
                (0.28,  10.0,  26.0,  -3.0),
                (0.44, -20.0,   6.0,   2.0),
                (0.54, -18.0,   6.0,   2.0),
                (0.68, -22.0, -14.0,  -4.0),
                (0.84, -14.0, -18.0,  -6.0),
                (0.98,  10.0,  18.0,  -4.0),
                (1.08,  22.0,  40.0,  -6.0),
                (1.18,  20.0,  38.0,  -5.0),
                (1.32, *catch_h_rot),
                (1.54,   6.0,  20.0,  -2.0),
                (1.74,   0.0,  16.0,  -1.5),
                (L1,    *i0["head"]["rotation"]),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00,  -44.0, -18.0,  14.0),
                (0.14, -102.0, -14.0,  14.0),
                (0.28, -150.0, -10.0,  16.0),  # Alza alta limpia
                (0.44,  -54.0,  -8.0,   6.0),
                (0.54,  -56.0,  -8.0,   6.0),
                (0.68, -104.0,  14.0, -14.0),  # Apoya firme brazos hacia el mango clavado
                (0.84, -112.0,  18.0, -18.0),
                (0.98,  -46.0, -12.0,  16.0),
                (1.08,   44.0, -20.0,  28.0),  # Equilibrio atrás elegante al patear
                (1.18,   40.0, -20.0,  26.0),
                (1.32, *catch_ra_rot),
                (1.54,  -98.0, -16.0,  14.0),
                (1.74,  -56.0, -18.0,  14.0),
                (L1,    *i0["right_arm"]["rotation"]),
            ],
            "position": [
                (0.00, -0.18, 0.45, -0.60),
                (0.14, -0.12, 0.56, -0.45),
                (0.28, -0.06, 0.76, -0.22),
                (0.44,  0.04, 0.22, -1.05),
                (0.54,  0.04, 0.22, -1.05),
                (0.68, -0.04, 0.50, -0.95),
                (0.84, -0.06, 0.54, -1.05),
                (0.98,  0.04, 0.42, -0.45),
                (1.08,  0.20, 0.36,  0.50),
                (1.18,  0.18, 0.36,  0.46),
                (1.32, *catch_ra_pos),
                (1.54, -0.12, 0.58, -0.45),
                (1.74, -0.16, 0.48, -0.56),
                (L1,    *i0["right_arm"]["position"]),
            ],
        },
        "right_arm_item": {
            "rotation": [
                (0.00,   8.0, -10.0,   0.0),
                (0.14,  42.0,   0.0,   0.0),
                (0.28,  58.0,   0.0,   0.0),
                (0.44,  46.0,   0.0,   0.0),
                (0.54,  46.0,   0.0,   0.0),
                (0.68,  42.0,   0.0,   0.0),
                (0.84,  40.0,   0.0,   0.0),
                (0.98,  38.0,   0.0,   0.0),
                (1.08,  38.0,   0.0,   0.0),
                (1.18,  38.0,   0.0,   0.0),
                (1.32, *catch_ri_rot),
                (1.54, -14.0,  -6.0,   0.0),
                (1.74,   4.0,  -9.0,   0.0),
                (L1,    *g_item),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00,  22.0,  16.0, -24.0),
                (0.14,  34.0,  14.0, -20.0),  # Balanceo opuesto de brazo al correr
                (0.28, -124.0, 22.0, -12.0),  # Sube con derecha para clavar
                (0.44, -56.0,  16.0, -12.0),
                (0.54, -58.0,  16.0, -12.0),
                (0.68, -106.0,-14.0,  14.0),  # Dos manos firmes en el mango
                (0.84, -114.0,-16.0,  18.0),
                (0.98, -68.0,  16.0, -24.0),
                (1.08, -62.0,  24.0, -36.0),  # Guardia delante en patada
                (1.18, -58.0,  22.0, -34.0),
                (1.32, *catch_la_rot),
                (1.54,  10.0,  16.0, -22.0),
                (1.74,  18.0,  16.0, -24.0),
                (L1,    *i0["left_arm"]["rotation"]),
            ],
            "position": [
                (0.00,  0.00, 0.40,  0.30),
                (0.14,  0.08, 0.36,  0.35),
                (0.28,  0.14, 0.64, -0.25),
                (0.44,  0.10, 0.24, -0.90),
                (0.54,  0.10, 0.24, -0.90),
                (0.68,  0.04, 0.50, -0.95),
                (0.84,  0.06, 0.54, -1.05),
                (0.98, -0.04, 0.44, -0.68),
                (1.08, -0.14, 0.44, -0.62),
                (1.18, -0.12, 0.44, -0.58),
                (1.32, *catch_la_pos),
                (1.54,  0.02, 0.38,  0.10),
                (1.74,  0.00, 0.40,  0.24),
                (L1,    *i0["left_arm"]["position"]),
            ],
        },
        "right_leg": make_leg_pts([
            (0.00, -12.5,  14.0,   6.5, -0.55, -1.40, 0.0),
            (0.14,  42.0,  10.0,   7.5, -0.52,  2.35, 0.0),   # Zancada 1
            (0.28, -48.0,  10.0,   8.5, -0.50, -2.85, 0.0),   # Zancada 2
            (0.44, -40.0,  10.0,   9.5, -0.48, -2.75, 0.0),
            (0.54, -38.0,  10.0,   9.5, -0.48, -2.65, 0.0),
            (0.68,  48.0,  12.0,  10.0, -0.50,  1.85, 0.0),   # Tijera asimétrica bonita en el aire!
            (0.84,  64.0,  14.0,  12.0, -0.50,  2.35, 0.0),
            (0.98,  20.0,  10.0,  10.0, -0.50,  0.90, 0.0),
            (1.08, -96.0,  -8.0,  12.0, -0.48,  1.90, -1.35), # ¡PATADA VOLADORA!
            (1.18, -92.0,  -8.0,  12.0, -0.48,  1.80, -1.30),
            (1.32, *catch_rl),
            (1.54,  14.0,  14.0,   7.5, -0.53,  0.80, 0.0),
            (1.74, -14.0,  14.0,   6.8, -0.55, -1.45, 0.0),
            (L1,   -12.5,  14.0,   6.5, -0.55, -1.40, 0.0),
        ]),
        "left_leg": make_leg_pts([
            (0.00,  11.5, -18.0,  -9.0,  0.48,  1.30, 0.0),
            (0.14, -44.0, -14.0,  -8.0,  0.48, -2.50, 0.0),
            (0.28,  48.0, -15.0,  -9.0,  0.46,  2.65, 0.0),
            (0.44,  38.0, -15.0,  -9.5,  0.46,  2.45, 0.0),
            (0.54,  36.0, -15.0,  -9.5,  0.46,  2.35, 0.0),
            (0.68,  22.0, -14.0, -10.0,  0.48,  1.05, 0.0),   # Asimetría parkour en piernas!
            (0.84,  38.0, -14.0, -12.0,  0.46,  1.50, 0.0),
            (0.98,  46.0, -14.0, -10.0,  0.46,  1.40, 0.0),
            (1.08,  60.0, -14.0, -10.0,  0.46,  1.40, 0.0),
            (1.18,  56.0, -14.0, -10.0,  0.46,  1.30, 0.0),
            (1.32, *catch_ll),
            (1.54, -14.0, -17.0,  -9.0,  0.48, -0.90, 0.0),
            (1.74,  13.0, -18.0,  -9.0,  0.48,  1.35, 0.0),
            (L1,    11.5, -18.0,  -9.0,  0.48,  1.30, 0.0),
        ]),
    }
    anims.append(make_anim("Skill 3 Pole Vault", L1, False, bone_uuids, tracks_p1))
    sample_map["Skill 3 Pole Vault"] = [0.44, 0.84, 1.08, 1.32, 1.54, 1.92]

    # =========================================================================
    # 2) SEGUNDA ANIMACIÓN: CONTINUIDAD FLUIDA CON PESO (2.58s, k=0.00 -> 2.58)
    #    Flujo continuo sin saltos ni giros bruscos:
    #      k=0.00: toma asta clavada -> 0.26: arrancada al hombro cargando envión
    #      k=0.56: Golpe 2 - Barrido ascendente diagonal con paso firme (I->D)
    #      k=0.98: Golpe 3 - Pivote con peso + corte diagonal descendente (D->I)
    #      k=1.30: Golpe 4 - Contracorte rápido horizontal (I->D) retrayendo arma
    #      k=1.56: Contracción pesada cargando atrás -> 1.76: Estocada Final + hold 2.10 -> Idle 2.58
    # =========================================================================
    L2 = 2.58
    tracks_p2 = {
        "low_anchor": {
            "position": [
                (0.00, *catch_anchor_pos),   # Empalme exacto (t=1.32s)
                (0.14, 0.0, 0.60, 0.0),      # Se apoya atrás cargando el tirón
                (0.28, 0.0, 1.00, 0.0),      # Arranca la lanza al hombro con impulso!
                (0.42, 0.0, 0.40, 0.0),      # Baja el centro de gravedad en zancada hacia la víctima
                (0.56, 0.0, 4.20, 0.0),      # Golpe 2: Tajo ascendente con leve impulso arriba!
                (0.68, 0.0, 3.60, 0.0),      # Hold / flotación corta tras el tajo
                (0.84, 0.0, 1.60, 0.0),      # Carga arriba-derecha bajando pie de apoyo
                (0.98, 0.0, 0.80, 0.0),      # Golpe 3: Corte cruzado pesado clavando peso en el piso!
                (1.10, 0.0, 0.80, 0.0),      # Hold con peso
                (1.30, 0.0, 1.80, 0.0),      # Golpe 4: Contracorte horizontal fluido enlazando carga!
                (1.56, 0.0, 1.20, 0.0),      # Contracción tensa muy marcada atrás (ápice celeste!)
                (1.76, 0.0, 2.80, 0.0),      # Golpe 5 REMATE: ¡ESTOCADA METEÓRICA CON TODO EL CUERPO!
                (2.10, 0.0, 2.20, 0.0),      # Hold heroico congelando el remate (0.34s!)
                (2.36, 0.0, 0.50, 0.0),
                (L2,   0.0, 0.00, 0.0),
            ],
            "rotation": [
                (0.00, 0.0,   0.0, 0.0),
                (0.28, 0.0,  16.0, 0.0),     # Abre hombros ligeramente a la izquierda al arrancar
                (0.42, 0.0,  26.0, 0.0),     # Carga cadera atrás-izquierda para barrer ascendente
                (0.56, 0.0, -24.0, 0.0),     # Gira natural al frente-derecha en tajo ascendente
                (0.68, 0.0, -28.0, 0.0),
                (0.84, 0.0, -34.0, 0.0),
                (0.98, 0.0,  34.0, 0.0),     # Pivota firme 68° de golpe descargando corte pesado D->I!
                (1.10, 0.0,  36.0, 0.0),
                (1.30, 0.0, -22.0, 0.0),     # Contracorte fluido abriendo al lado derecho
                (1.56, 0.0, -48.0, 0.0),     # Carga profunda de costado derecho antes de estocar
                (1.76, 0.0,  18.0, 0.0),     # Proyecta el torso en línea al pecho del rival!
                (2.10, 0.0,  16.0, 0.0),
                (2.36, 0.0,   6.0, 0.0),
                (L2,   0.0,   0.0, 0.0),     # CERO giro 360° loco — pivotes con peso marcial real!
            ],
        },
        "low_body": {
            "rotation": [
                (0.00, *catch_lb_rot),
                (0.14,  12.0, -24.0,  -2.0),
                (0.28, -16.0, -14.0,   4.0),  # Se arquea atrás sacando la lanza con fuerza
                (0.42,  22.0,  18.0,  -4.0),  # Se agacha cargando impulso adelante
                (0.56, -12.0, -18.0,  -6.0),  # Golpe 2: sube pecho acompañando el tajo ascendente!
                (0.68, -10.0, -16.0,  -5.0),
                (0.84,  -6.0, -14.0,  -4.0),
                (0.98,  24.0,  18.0,   6.0),  # Golpe 3: cae con peso en el corte cruzado D->I!
                (1.10,  22.0,  18.0,   5.0),
                (1.30,  14.0, -16.0,  -4.0),  # Golpe 4: contracorte fluido I->D
                (1.56,  18.0, -24.0,   5.0),  # Contracción tensa retrasando cadera derecha
                (1.76,  26.0, -26.0,  -5.0),  # Golpe 5: clava peso adelante en la estocada!
                (2.10,  22.0, -24.0,  -4.0),
                (2.36,  10.0, -22.0,   0.0),
                (L2,   *i0["low_body"]["rotation"]),
            ],
            "position": [
                (0.00, *catch_lb_pos),
                (0.14,  0.14, -1.35, -0.35),
                (0.28,  0.10, -0.35,  0.25),
                (0.42,  0.20, -1.65, -0.95),
                (0.56,  0.14, -0.45, -0.70),
                (0.68,  0.14, -0.55, -0.70),
                (0.84,  0.16, -0.80, -0.75),
                (0.98,  0.22, -1.85, -1.35),  # Flexión fuerte clavando el golpe con peso!
                (1.10,  0.22, -1.75, -1.25),
                (1.30,  0.18, -1.15, -1.05),
                (1.56,  0.12, -2.10,  0.30),  # Se encoge bien abajo antes de explotar!
                (1.76,  0.26, -1.50, -2.05),
                (2.10,  0.24, -1.35, -1.85),
                (2.36,  0.22, -0.30, -0.50),
                (L2,   *i0["low_body"]["position"]),
            ],
        },
        "body": {
            "rotation": [
                (0.00, *catch_b_rot),
                (0.14,  10.0, -10.0,  -2.0),
                (0.28, -16.0,  -6.0,   4.0),
                (0.42,  16.0,  16.0,  -4.0),
                (0.56, -14.0, -18.0,  -6.0),
                (0.68, -12.0, -16.0,  -4.0),
                (0.84,  -8.0, -14.0,  -4.0),
                (0.98,  20.0,  20.0,   6.0),
                (1.10,  18.0,  18.0,   5.0),
                (1.30,  10.0, -18.0,  -4.0),
                (1.56,  12.0, -22.0,   5.0),
                (1.76,  18.0,  22.0,  -5.0),
                (2.10,  14.0,  18.0,  -3.0),
                (2.36,   4.0,  10.0,   0.0),
                (L2,   *i0["body"]["rotation"]),
            ],
        },
        "head": {
            "rotation": [
                (0.00, *catch_h_rot),
                (0.14,  -8.0,  18.0,   2.0),
                (0.28,  12.0,  20.0,  -3.0),
                (0.42, -16.0, -12.0,   3.0),
                (0.56,  -8.0,  26.0,   4.0),  # Sigue la trayectoria al frente
                (0.68,  -8.0,  24.0,   3.0),
                (0.84, -10.0,  22.0,   3.0),
                (0.98, -18.0, -24.0,  -4.0),  # Clavada la mirada al frente compensando giro torso
                (1.10, -16.0, -24.0,  -3.0),
                (1.30, -12.0,  24.0,   3.0),
                (1.56, -14.0,  34.0,  -4.0),  # Mira fijo al blanco desde perfil derecho
                (1.76, -20.0,  -4.0,   4.0),  # Mira recto por la lanza al clavar remate!
                (2.10, -18.0,  -4.0,   3.0),
                (2.36,  -6.0,   8.0,  -1.0),
                (L2,   *i0["head"]["rotation"]),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00, *catch_ra_rot),
                (0.14, -64.0, -18.0,   8.0),
                (0.28, -126.0,-10.0,  16.0),  # Arranca la lanza al hombro con fuerza
                (0.42,  -18.0,  24.0,  14.0),  # Baja lanza abajo-izquierda preparando arco
                (0.56, -126.0, -16.0, -22.0),  # Golpe 2: barre arriba-derecha en tajo ascendente!
                (0.68, -122.0, -14.0, -20.0),  # Follow-through fluido
                (0.84, -134.0, -10.0,  12.0),  # Toma altura derecha para bajar cortando
                (0.98,  -36.0,  38.0,  16.0),  # Golpe 3: corta diagonal abajo-izquierda con peso!
                (1.10,  -38.0,  36.0,  14.0),
                (1.30,  -94.0, -48.0, -18.0),  # Golpe 4: barre horizontal de vuelta I->D!
                (1.56,   36.0, -24.0,  28.0),  # Retrae atrás al costado derecho cargando estocada
                (1.76, -106.0,   8.0,   0.0),  # Golpe 5: ESTOCADA RECTA AL PECHO con todo el brazo!
                (2.10, -102.0,   6.0,   0.0),
                (2.36,  -58.0, -12.0,  10.0),
                (L2,   *i0["right_arm"]["rotation"]),
            ],
            "position": [
                (0.00, *catch_ra_pos),
                (0.14, -0.02, 0.42, -0.75),
                (0.28, -0.08, 0.74, -0.34),
                (0.42,  0.08, 0.34,  0.40),
                (0.56, -0.18, 0.76, -0.58),
                (0.68, -0.18, 0.72, -0.52),
                (0.84, -0.12, 0.76, -0.38),
                (0.98,  0.16, 0.32, -0.95),
                (1.10,  0.14, 0.32, -0.90),
                (1.30, -0.22, 0.48, -0.88),
                (1.56,  0.16, 0.28,  1.25),
                (1.76, -0.26, 0.46, -2.05),
                (2.10, -0.22, 0.46, -1.85),
                (2.36, -0.18, 0.46, -0.85),
                (L2,   *i0["right_arm"]["position"]),
            ],
        },
        "right_arm_item": {
            "rotation": [
                (0.00, *catch_ri_rot),
                (0.14,  18.0,   0.0,   0.0),
                (0.28, -16.0,   8.0,   0.0),
                (0.42,  32.0,   6.0,   4.0),
                (0.56,  28.0,  -4.0,  -6.0),  # Hoja siguiendo arco ascendente natural
                (0.68,  28.0,  -4.0,  -6.0),
                (0.84,  38.0,   0.0,   0.0),
                (0.98,  52.0,  16.0,   8.0),  # Hoja siguiendo arco descendente
                (1.10,  52.0,  14.0,   8.0),
                (1.30,  72.0, -18.0,  -8.0),  # Hoja horizontal barriendo I->D
                (1.56,  62.0,  -6.0,   4.0),  # Punta ya apuntando al rival en la contracción
                (1.76,  54.0,   0.0,   0.0),  # Lanza 100% RECTA clavada al pecho en estocada final!
                (2.10,  52.0,   0.0,   0.0),
                (2.36,  24.0,  -8.0,   0.0),
                (L2,   *g_item),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00, *catch_la_rot),
                (0.14, -48.0,  18.0, -20.0),
                (0.28, -104.0, 20.0, -18.0),
                (0.42, -52.0,  22.0, -26.0),
                (0.56,  38.0,  18.0, -34.0),  # Brazo izquierdo contrapesa abajo-atrás
                (0.68,  34.0,  18.0, -30.0),
                (0.84, -46.0,  22.0, -24.0),
                (0.98,  42.0,  20.0, -36.0),
                (1.10,  38.0,  20.0, -32.0),
                (1.30,  36.0,  20.0, -34.0),
                (1.56, -72.0,  28.0, -18.0),  # Mano izquierda guía delante en la carga
                (1.76,  52.0,  24.0, -44.0),  # Se abre fuerte atrás dando empuje a la estocada
                (2.10,  44.0,  22.0, -38.0),
                (2.36,  24.0,  16.0, -24.0),
                (L2,   *i0["left_arm"]["rotation"]),
            ],
            "position": [
                (0.00, *catch_la_pos),
                (0.14,  0.06, 0.42, -0.35),
                (0.28,  0.12, 0.56, -0.42),
                (0.42, -0.04, 0.42, -0.42),
                (0.56,  0.14, 0.34,  0.68),
                (0.68,  0.12, 0.34,  0.60),
                (0.84, -0.02, 0.42, -0.42),
                (0.98,  0.16, 0.34,  0.72),
                (1.10,  0.14, 0.34,  0.65),
                (1.30,  0.14, 0.34,  0.68),
                (1.56,  0.12, 0.44, -0.78),
                (1.76,  0.24, 0.34,  0.90),
                (2.10,  0.18, 0.36,  0.75),
                (2.36,  0.04, 0.40,  0.40),
                (L2,   *i0["left_arm"]["position"]),
            ],
        },
        "right_leg": make_leg_pts([
            (0.00, *catch_rl),
            (0.14, -22.0, 12.0,  8.5, -0.50, -1.65, 0.0),
            (0.28,  26.0, 14.0,  8.0, -0.52,  1.75, 0.0),
            (0.42,  32.0, 12.0,  8.5, -0.50,  2.05, 0.0),
            (0.56, -30.0, 12.0,  8.5, -0.50, -1.95, 0.0),
            (0.68, -26.0, 12.0,  8.5, -0.50, -1.75, 0.0),
            (0.84,  24.0, 12.0,  8.0, -0.52,  1.60, 0.0),
            (0.98,  34.0, 12.0,  9.0, -0.50,  2.20, 0.0),
            (1.10,  32.0, 12.0,  9.0, -0.50,  2.10, 0.0),
            (1.30, -28.0, 12.0,  9.0, -0.50, -1.95, 0.0),
            (1.56,  34.0, 14.0,  8.5, -0.52,  2.15, 0.0),
            (1.76, -44.0, 10.0,  9.5, -0.48, -3.00, 0.0),
            (2.10, -38.0, 10.0,  9.0, -0.49, -2.65, 0.0),
            (2.36, -20.0, 13.0,  7.5, -0.53, -1.70, 0.0),
            (L2,   -12.5, 14.0,  6.5, -0.55, -1.40, 0.0),
        ]),
        "left_leg": make_leg_pts([
            (0.00, *catch_ll),
            (0.14,  24.0, -16.0, -9.0, 0.46,  1.65, 0.0),
            (0.28, -26.0, -16.0, -8.5, 0.48, -1.75, 0.0),
            (0.42, -32.0, -15.0, -9.0, 0.46, -2.10, 0.0),
            (0.56,  30.0, -15.0, -9.0, 0.46,  1.90, 0.0),
            (0.68,  26.0, -15.0, -9.0, 0.46,  1.70, 0.0),
            (0.84, -22.0, -16.0, -8.5, 0.48, -1.50, 0.0),
            (0.98, -36.0, -15.0, -9.0, 0.46, -2.35, 0.0),
            (1.10, -34.0, -15.0, -9.0, 0.46, -2.25, 0.0),
            (1.30,  28.0, -15.0, -9.0, 0.46,  1.90, 0.0),
            (1.56, -36.0, -16.0, -9.0, 0.48, -2.25, 0.0),
            (1.76,  44.0, -15.0, -9.5, 0.46,  2.85, 0.0),
            (2.10,  38.0, -15.0, -9.5, 0.46,  2.45, 0.0),
            (2.36,  18.0, -17.0, -9.0, 0.48,  1.55, 0.0),
            (L2,    11.5, -18.0, -9.0, 0.48,  1.30, 0.0),
        ]),
    }
    anims.append(make_anim("Skill 3 Pole Vault Combo", L2, False, bone_uuids, tracks_p2))
    sample_map["Skill 3 Pole Vault Combo"] = [0.00, 0.28, 0.56, 0.98, 1.30, 1.56, 1.76]

    # =========================================================================
    # 3) REACCIÓN VÍCTIMA (2.26s) — Direcciones y signos 100% COHERENTES con cada golpe!
    #    Recuerda en BBS: rot_cal.y = -ry -> ry > 0 gira hacia SU derecha (-X),
    #                     rx < 0 echa hacia ATRÁS (impacto frontal!), NEVER rx > 0 contra golpe frontal!
    #    vk = 0.00 (patada) | 0.24 (empalme 1.32s) | 0.80 (k=0.56 asc.) |
    #         1.22 (k=0.98 corte D->I) | 1.54 (k=1.30 corte I->D) | 2.00 (k=1.76 remate!)
    # =========================================================================
    LV = 2.26
    tracks_vic = {
        "low_anchor": {
            "position": [
                (0.00, 0.0, 0.00, 0.0),    # Recibe patada voladora en el pecho!
                (0.24, 0.0, 0.90, 0.0),    # Retroceso tambaleando
                (0.56, 0.0, 0.00, 0.0),    # Recibe equilibrio aturdida mirando a Javi
                (0.80, 0.0, 4.40, 0.0),    # Golpe 2 (ascendente I->D): la despega del piso hacia atrás-arriba!
                (1.04, 0.0, 1.20, 0.0),    # Cae desbalanceada
                (1.22, 0.0, 0.80, 0.0),    # Golpe 3 (corte diagonal D->I de Javi): gira hacia SU izquierda (-ry -> +iy? NO: Javi va I<-D = golpea costado DER de victima!)
                (1.54, 0.0, 1.40, 0.0),    # Golpe 4 (contracorte I->D): empuja hacia el otro costado!
                (1.80, 0.0, 0.60, 0.0),
                (2.00, 0.0, 2.80, 0.0),    # Golpe 5 (ESTACADA AL PECHO): la levanta arqueada atrás antes de salir en ragdoll!
                (LV,   0.0, 2.60, 0.0),
            ],
            "rotation": [
                # En Three.js: ix<0 echa cuerpo ATRÁS (-Z en víctima = lejos de Javi!), iy>0 gira a SU izquierda (+X), iy<0 gira a SU derecha (-X)
                # En BBS rot_cal = (+rx, -ry, -rz): rx<0 echa ATRÁS; ry>0 -> iy<0 (gira a SU derecha); ry<0 -> iy>0 (gira a SU izquierda)
                (0.00, -24.0,   0.0,   0.0),  # Impacto de patada: echa atrás!
                (0.24, -26.0,  10.0,  -4.0),
                (0.56,  -4.0,   0.0,   0.0),  # Endereza aturdida sin meterse dentro de Javi!
                (0.80, -30.0,  22.0,  -8.0),  # Golpe 2 ascendente I->D (entra por izq de Javi -> der de víctima = mueve hacia SU izq ry<0? No: Javi izq->der = -X_javi -> +X_vic = izq_vic => ry<0!)
                (1.04, -14.0,  -8.0,   2.0),
                (1.22, -20.0,  34.0, -14.0),  # Golpe 3 D->I de Javi (+X_javi -> -X_vic = derecha de víctima => ry > 0!)
                (1.54, -22.0, -32.0,  12.0),  # Golpe 4 I->D de Javi (-X_javi -> +X_vic = izquierda de víctima => ry < 0!)
                (1.80, -12.0, -10.0,   4.0),  # Tiembla aturdida antes de recibir la estocada final
                (2.00, -36.0,   6.0,  -4.0),  # Golpe 5 ESTOCADA FINAL: violento latigazo HACIA ATRÁS!
                (LV,   -38.0,   6.0,  -4.0),
            ],
        },
        "low_body": {
            "rotation": [
                (0.00, -12.0,   0.0,   2.0),
                (0.24, -12.0,   4.0,   2.0),
                (0.56,   4.0,   0.0,   0.0),
                (0.80, -14.0,  -8.0,  -4.0),
                (1.04,  -6.0,   4.0,   2.0),
                (1.22, -10.0,  14.0,  -6.0),
                (1.54, -10.0, -14.0,   6.0),
                (1.80,  -4.0,  -4.0,   2.0),
                (2.00, -14.0,   4.0,  -2.0),
                (LV,   -14.0,   4.0,  -2.0),
            ],
            "position": [
                (0.00,  0.0, -0.45,  0.40),
                (0.24,  0.0, -0.75,  0.55),
                (0.56,  0.0, -0.85,  0.20),
                (0.80,  0.0, -0.35,  0.35),
                (1.04,  0.0, -0.85,  0.25),
                (1.22,  0.0, -0.95,  0.25),
                (1.54,  0.0, -0.75,  0.25),
                (1.80,  0.0, -1.00,  0.15),
                (2.00,  0.0, -0.30,  0.50),
                (LV,    0.0, -0.30,  0.55),
            ],
        },
        "body": {
            "rotation": [
                (0.00, -16.0,   0.0,   2.0),
                (0.24, -18.0,   6.0,   3.0),
                (0.56,   8.0,   0.0,   0.0),
                (0.80, -20.0, -12.0,  -6.0),
                (1.04,  -6.0,   6.0,   2.0),
                (1.22, -12.0,  22.0,  -8.0),
                (1.54, -12.0, -22.0,   8.0),
                (1.80,  -4.0,  -6.0,   2.0),
                (2.00, -24.0,   6.0,  -4.0),
                (LV,   -28.0,   6.0,  -4.0),
            ],
        },
        "head": {
            "rotation": [
                (0.00, -26.0,   8.0,  -4.0),
                (0.24, -22.0,  10.0,  -6.0),
                (0.56,  16.0,   0.0,   0.0),
                (0.80, -30.0,  14.0,   6.0),
                (1.04,  10.0,  -8.0,  -2.0),
                (1.22, -18.0, -26.0,  10.0),
                (1.54, -18.0,  26.0, -10.0),
                (1.80,   8.0,   8.0,  -2.0),
                (2.00, -32.0,  -6.0,   6.0),
                (LV,   -34.0,  -6.0,   6.0),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00, -56.0, -28.0,  42.0),
                (0.24, -36.0, -22.0,  48.0),
                (0.56, -52.0,  24.0, -18.0),  # Se sujeta el pecho dolorido aturdido
                (0.80, -122.0,-22.0,  50.0),  # Brazos lanzados arriba-atrás al recibir tajo ascendente!
                (1.04, -52.0, -28.0,  40.0),
                (1.22, -48.0, -34.0,  54.0),
                (1.54, -56.0, -36.0,  58.0),
                (1.80, -36.0,  16.0,  22.0),
                (2.00, -112.0,-30.0,  62.0),
                (LV,   -118.0,-32.0,  64.0),
            ],
            "position": [
                (0.00,  0.0, 0.35, -0.35),
                (0.56, -0.1, 0.25, -0.50),
                (0.80,  0.1, 0.45,  0.10),
                (1.22,  0.1, 0.35, -0.20),
                (1.54,  0.1, 0.35, -0.20),
                (2.00,  0.15,0.45,  0.20),
                (LV,    0.15,0.45,  0.20),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00, -54.0,  26.0, -42.0),
                (0.24, -34.0,  22.0, -46.0),
                (0.56, -50.0, -24.0,  18.0),
                (0.80, -120.0, 22.0, -48.0),
                (1.04, -50.0,  26.0, -38.0),
                (1.22, -52.0,  32.0, -52.0),
                (1.54, -46.0,  34.0, -54.0),
                (1.80, -34.0, -14.0, -22.0),
                (2.00, -114.0, 28.0, -60.0),
                (LV,   -120.0, 30.0, -62.0),
            ],
            "position": [
                (0.00,  0.0, 0.35, -0.35),
                (0.56,  0.1, 0.25, -0.50),
                (0.80, -0.1, 0.45,  0.10),
                (1.22, -0.1, 0.35, -0.20),
                (1.54, -0.1, 0.35, -0.20),
                (2.00, -0.15,0.45,  0.20),
                (LV,   -0.15,0.45,  0.20),
            ],
        },
        "right_leg": make_leg_pts([
            (0.00,  18.0,  8.0,  8.0, -0.52,  1.10, 0.0),
            (0.24, -22.0,  8.0,  8.0, -0.52, -1.55, 0.0),
            (0.56,  20.0,  8.0,  8.0, -0.50,  1.25, 0.0),
            (0.80, -24.0, 10.0,  9.0, -0.50, -1.55, 0.0),
            (1.04,  18.0, 10.0,  8.0, -0.52,  1.20, 0.0),
            (1.22,  24.0, 12.0, 10.0, -0.50,  1.60, 0.0),
            (1.54, -22.0, 12.0, 10.0, -0.50, -1.55, 0.0),
            (1.80,  16.0, 10.0,  8.0, -0.52,  1.10, 0.0),
            (2.00, -28.0, 10.0, 10.0, -0.50, -1.80, 0.0),
            (LV,   -30.0, 10.0, 10.0, -0.50, -1.90, 0.0),
        ]),
        "left_leg": make_leg_pts([
            (0.00, -16.0, -8.0, -8.0, 0.48, -1.10, 0.0),
            (0.24,  24.0, -8.0, -8.0, 0.48,  1.55, 0.0),
            (0.56, -20.0, -8.0, -8.0, 0.48, -1.25, 0.0),
            (0.80,  26.0,-10.0, -9.0, 0.46,  1.60, 0.0),
            (1.04, -18.0,-10.0, -8.0, 0.48, -1.20, 0.0),
            (1.22, -22.0,-12.0,-10.0, 0.46, -1.55, 0.0),
            (1.54,  24.0,-12.0,-10.0, 0.46,  1.60, 0.0),
            (1.80, -14.0,-10.0, -8.0, 0.48, -1.10, 0.0),
            (2.00,  26.0,-10.0,-10.0, 0.46,  1.70, 0.0),
            (LV,    28.0,-10.0,-10.0, 0.46,  1.80, 0.0),
        ]),
    }
    anims.append(make_anim("Skill 3 Pole Vault Victim", LV, False, bone_uuids, tracks_vic))
    sample_map["Skill 3 Pole Vault Victim"] = [0.00, 0.80, 1.22, 1.54, 2.00]

    return anims, sample_map


def main():
    bbs_model = json.loads(BBS_BBMODEL.read_text(encoding="utf-8"))
    uuids_bbs = javi_mod.collect_bone_uuids(bbs_model["outliner"])
    hab_anims, sample_map = author_javi_bg_hab3(uuids_bbs)
    by_bbs = {a["name"]: a for a in hab_anims}

    specs = [
        ("Skill 3 Pole Vault", "habilidad_3_torbellino", [0.44, 1.08, 1.54]),
        ("Skill 3 Pole Vault Combo", "habilidad_3_impulso_combo", [0.28, 0.56, 0.98, 1.30, 1.76]),
        ("Skill 3 Pole Vault Victim", "habilidad_3_impulso_victima", [0.00, 0.80, 1.22, 1.54, 2.00]),
    ]
    bbs_names = {s[0] for s in specs}

    m1_bg.upsert_animations(bbs_model, hab_anims, bbs_names | {"Skill 3 Cyclone", "Skill 3 Pole Vault Miss"})
    BBS_BBMODEL.write_text(json.dumps(bbs_model, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Actualizado {BBS_BBMODEL.name} ({len(bbs_model['animations'])} animaciones)")

    HAB3_ANIM_DIR.mkdir(parents=True, exist_ok=True)
    for bbs_name, clip_name, contacts in specs:
        anim_bbs = by_bbs[bbs_name]
        clip_json = m1_bg.compile_clip(anim_bbs, contacts, custom_gait=False)
        out_f = HAB3_ANIM_DIR / f"{clip_name}.json"
        out_f.write_text(json.dumps(clip_json, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        ch = clip_json["channels"]
        s = clip_json["samples"]
        rng = {k: [round(min(r[ch.index(k) + 1] for r in s), 2), round(max(r[ch.index(k) + 1] for r in s), 2)]
               for k in ("bx", "by", "bz", "iy") if k in ch}
        print(f"  -> {out_f.name}: len={clip_json['length']}s, range={rng}")

    r6_names = {s[1] for s in specs}
    for r6_path in (R6_BBMODEL, BASE_BBMODEL):
        if not r6_path.exists():
            continue
        r6_data = json.loads(r6_path.read_text(encoding="utf-8"))
        r6_uuids = m1_bg.collect_r6_uuids(r6_data.get("outliner", []))
        r6_anims = [m1_bg.frame_to_r6_bb_anim(clip_name, by_bbs[bbs_name], r6_uuids) for bbs_name, clip_name, _ in specs]
        m1_bg.upsert_animations(r6_data, r6_anims, r6_names | {"habilidad_3_torbellino_fallo"})
        r6_path.write_text(json.dumps(r6_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Actualizado {r6_path.name} ({len(r6_data['animations'])} animaciones)")

    SCRATCH_DIR.mkdir(parents=True, exist_ok=True)
    sheet_path = SCRATCH_DIR / "javi_hab3_bg_sheet.png"
    old_m1.render_javi_m1_sheet(hab_anims, sample_map, sheet_path)
    print(f"Hoja de contacto guardada: {sheet_path}")


if __name__ == "__main__":
    main()
