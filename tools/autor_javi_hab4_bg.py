# -*- coding: utf-8 -*-
"""
Autor de animación estilo Anime / Roblox Battlegrounds para Habilidad 4 de Javicubito:
  "Lanza Meteórica desde el Cielo" (Picado del Dragón)

  IMPORTANTE: El desplazamiento real (impulso hacia atrás+arriba, suspensión aérea y
  trayectoria real de la lanza meteórica) lo controla `javiDive.js` mediante `f.vel` / `f.pos`
  y física real. Por eso `low_anchor.position` se mantiene en (0, 0, 0) para evitar desfasaje
  visual entre cámara, sombra y colisiones.
  El mortal hacia atrás usa rotación pura en X (`low_anchor.rx: 0 -> -360°`, `ry=rz=0`) para
  evitar bloqueo gimbal de Euler XYZ y empatar suavemente con Idle (`-360° ≡ 0°`).

Clips generados (BBS + R6):
  1) habilidad_4_picado_del_dragón (1.48s) -> mortal atrás, carga aérea de jabalina, lanzamiento meteórico y aterrizaje con recepción
  2) habilidad_4_aerea_meteoro     (1.04s) -> variante aérea rápida (suspensión directa + carga + lanzamiento meteórico + caída/recepción)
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
HAB4_ANIM_DIR = REPO / "personajes" / "javi" / "Skills" / "Animation" / "Picado del Dragón"
BBS_BBMODEL = m1_bg.BBS_BBMODEL
R6_BBMODEL = m1_bg.R6_BBMODEL
BASE_BBMODEL = m1_bg.BASE_BBMODEL
SCRATCH_DIR = m1_bg.SCRATCH_DIR
make_leg_pts = m1_bg.make_leg_pts


def author_javi_bg_hab4(bone_uuids):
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

    # Compensación exacta de pivote low_anchor (y=0 en BBS -> m.inner está a y=16px):
    # Rotar rx rad alrededor de y=0 mueve (0,16,0) a (0, 16*cos, 16*sin); compensamos para
    # mantener el centro de masa en (0, 0, 0) durante todo el mortal atrás (-360° en X puro).
    import math
    def flip_pos(t, rx_deg):
        r = math.radians(rx_deg)
        return (t, 0.0, round(16.0 * (1.0 - math.cos(r)), 3), round(16.0 * math.sin(r), 3))

    # =========================================================================
    # 1) TERRESTRE: MORTAL ATRÁS + SUSPENSIÓN + LANZA METEÓRICA (1.48s)
    # =========================================================================
    L1 = 1.48
    tracks_ground = {
        "low_anchor": {
            "position": [
                (0.00, 0.0, 0.0, 0.0),
                (0.10, 0.0, 0.0, 0.0),
                flip_pos(0.16,  -52.0),
                flip_pos(0.22, -110.0),
                flip_pos(0.28, -172.0),
                flip_pos(0.34, -235.0),
                flip_pos(0.40, -298.0),
                (0.46, 0.0, 0.0, 0.0),
                (L1,   0.0, 0.0, 0.0),
            ],
            "rotation": [
                (0.00,    0.0, 0.0, 0.0),
                (0.10,    0.0, 0.0, 0.0),   # Agachado cargando impulso
                (0.22, -110.0, 0.0, 0.0),   # Despegue en mortal hacia atrás (eje X puro!)
                (0.34, -235.0, 0.0, 0.0),   # Invertido en pleno mortal
                (0.46, -360.0, 0.0, 0.0),   # Completa 360° limpio sin gimbal lock
                (L1,   -360.0, 0.0, 0.0),   # Mantiene -360° ≡ 0° hasta el final
            ],
        },
        "low_body": {
            "rotation": [
                (0.00, *i0["low_body"]["rotation"]),
                (0.10,  26.0, -16.0,   2.0),  # Compresión profunda antes del salto
                (0.22, -24.0,  -6.0,   0.0),  # Se ovilla arqueando en despegue
                (0.34, -28.0,  -4.0,   0.0),  # Mortal compactado
                (0.48, -14.0, -34.0,   4.0),  # Abre en postura aérea de jabalina
                (0.72, -18.0, -42.0,   6.0),  # Tensión máxima cargando el brazo derecho
                (0.78,  28.0,  34.0,  -6.0),  # Latigazo explosivo hacia abajo-frente!
                (0.92,  22.0,  22.0,  -4.0),  # Follow-through suspendido mirando abajo
                (1.10,  26.0, -12.0,   2.0),  # Amortigua aterrizaje ágil
                (1.22,   8.0, -24.0,   4.0),  # Atrapada elegante de lanza
                (1.36,   4.0, -22.0,   3.0),
                (L1,   *i0["low_body"]["rotation"]),
            ],
            "position": [
                (0.00, *i0["low_body"]["position"]),
                (0.10,  0.10, -2.35, -0.45),  # Flexión fuerte para saltar
                (0.22,  0.00,  0.40,  0.20),
                (0.34,  0.00,  0.60,  0.15),
                (0.48,  0.14,  0.55,  0.30),
                (0.72,  0.16,  0.70,  0.50),  # Echa cadera atrás cargando lanza
                (0.78,  0.20, -0.25, -1.25),  # Proyecta peso adelante-abajo
                (0.92,  0.16, -0.35, -0.95),
                (1.10,  0.18, -2.40, -0.65),  # Aterrizaje flexionado absorber impacto
                (1.22,  0.22, -0.45, -0.25),
                (L1,   *i0["low_body"]["position"]),
            ],
        },
        "body": {
            "rotation": [
                (0.00, *i0["body"]["rotation"]),
                (0.10,  18.0,  -6.0,   1.0),
                (0.22, -22.0,   0.0,   0.0),
                (0.34, -24.0,   0.0,   0.0),
                (0.48, -10.0, -16.0,   3.0),
                (0.72, -14.0, -22.0,   5.0),  # Abre pecho preparando disparo meteórico
                (0.78,  20.0,  22.0,  -6.0),  # Descarga dorsal violenta
                (0.92,  14.0,  14.0,  -4.0),
                (1.10,  16.0,  -4.0,   1.0),
                (1.22,   0.0,  -2.0,   2.0),
                (L1,   *i0["body"]["rotation"]),
            ],
        },
        "head": {
            "rotation": [
                (0.00, *i0["head"]["rotation"]),
                (0.10, -14.0,  14.0,  -1.0),
                (0.22, -18.0,   4.0,   0.0),
                (0.34,  10.0,   0.0,   0.0),
                (0.48,  18.0,  46.0,  -4.0),  # Mira fijo hacia abajo-al frente al objetivo
                (0.72,  20.0,  56.0,  -6.0),
                (0.78,  14.0, -42.0,   6.0),  # Compensa torsión mirando el suelo!
                (0.92,  16.0, -28.0,   4.0),
                (1.10,  -8.0,  14.0,  -1.0),
                (1.22,  -4.0,  22.0,  -2.0),
                (L1,   *i0["head"]["rotation"]),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00, *i0["right_arm"]["rotation"]),
                (0.10,  26.0, -14.0,  14.0),  # Impulso de brazos hacia atrás al despegar
                (0.22, -74.0, -18.0,  16.0),  # Recoge lanza en el giro
                (0.34, -124.0,-18.0,  18.0),
                (0.48, -146.0,-16.0,  18.0),  # Brazo arriba-atrás en pose de jabalina!
                (0.72, -162.0,-18.0,  20.0),  # Sobrecarga máxima detrás de la oreja!
                (0.78, -36.0,  16.0, -18.0),  # Latigazo explosivo apuntando hacia abajo!
                (0.92, -32.0,  12.0, -12.0),  # Sigue trayectoria tras soltar
                (1.10, -76.0, -14.0,  12.0),  # Mano derecha sube esperando retorno de lanza
                (1.22, -62.0, -22.0,  14.0),  # ¡ATRAPA la lanza al volver!
                (1.36, -48.0, -19.0,  14.0),
                (L1,   *i0["right_arm"]["rotation"]),
            ],
            "position": [
                (0.00, *i0["right_arm"]["position"]),
                (0.10, -0.06,  0.34,  0.45),
                (0.22, -0.10,  0.54,  0.10),
                (0.48, -0.22,  0.76,  0.65),
                (0.72, -0.26,  0.82,  0.88),
                (0.78,  0.18,  0.22, -1.25),
                (0.92,  0.12,  0.24, -1.05),
                (1.10, -0.04,  0.48, -0.78),
                (1.22, -0.14,  0.46, -0.68),
                (L1,   *i0["right_arm"]["position"]),
            ],
        },
        "right_arm_item": {
            "rotation": [
                (0.00, *g_item),
                (0.10, -18.0, -10.0,   0.0),
                (0.22, -45.0,  -6.0,   0.0),
                (0.48, -94.0,  -4.0,   0.0),  # Punta hacia adelante-abajo en postura jabalina!
                (0.72, -102.0, -4.0,   0.0),
                (0.78,  70.0,   0.0,   0.0),
                (1.10,   4.0,  -8.0,   0.0),
                (1.22,  26.0,  -8.0,   0.0),  # Impacto sutil al atraparla
                (L1,   *g_item),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00, *i0["left_arm"]["rotation"]),
                (0.10,  36.0,  16.0, -20.0),
                (0.22, -88.0,  22.0, -18.0),
                (0.34, -96.0,  20.0, -18.0),
                (0.48, -74.0,  14.0,  -8.0),  # Brazo izquierdo extendido apuntando al objetivo!
                (0.72, -68.0,  16.0,  -6.0),  # Sigue apuntando mientras carga
                (0.78,  52.0,  20.0, -34.0),  # Retroceso enérgico al lanzar!
                (0.92,  40.0,  16.0, -28.0),
                (1.10, -38.0,  18.0, -28.0),  # Equilibrio al aterrizar
                (1.22,  14.0,  16.0, -24.0),
                (L1,   *i0["left_arm"]["rotation"]),
            ],
            "position": [
                (0.00, *i0["left_arm"]["position"]),
                (0.10,  0.04,  0.34,  0.55),
                (0.22,  0.08,  0.56, -0.25),
                (0.48,  0.12,  0.58, -1.45),
                (0.72,  0.14,  0.56, -1.55),
                (0.78, -0.06,  0.36,  0.75),
                (0.92, -0.04,  0.36,  0.55),
                (1.10,  0.10,  0.38, -0.45),
                (1.22,  0.02,  0.40,  0.20),
                (L1,   *i0["left_arm"]["position"]),
            ],
        },
        "right_leg": make_leg_pts([
            (0.00, -12.5, 14.0,  6.5, -0.55, -1.40, 0.0),
            (0.10, -44.0, 10.0,  8.0, -0.50, -2.55, 0.0),  # Rodillas bien dobladas para saltar
            (0.22, -62.0,  6.0,  8.0, -0.45, -2.90, 0.0),  # Piernas recogidas en el mortal
            (0.34, -64.0,  6.0,  8.0, -0.45, -2.90, 0.0),
            (0.48, -28.0, 12.0,  8.0, -0.50, -1.65, 0.0),  # Pose aérea dinámica: delantera doblada
            (0.72, -34.0, 14.0,  9.0, -0.50, -1.95, 0.0),
            (0.78,  26.0, 10.0,  8.0, -0.50,  1.25, 0.0),  # Patada trasera contrapeso al lanzar!
            (0.92, -16.0, 12.0,  7.5, -0.52, -0.80, 0.0),
            (1.10, -46.0, 12.0,  8.5, -0.50, -2.60, 0.0),  # Flexión de aterrizaje
            (1.22, -18.0, 14.0,  7.0, -0.54, -1.65, 0.0),
            (L1,   -12.5, 14.0,  6.5, -0.55, -1.40, 0.0),
        ]),
        "left_leg": make_leg_pts([
            (0.00,  11.5,-18.0, -9.0,  0.48,  1.30, 0.0),
            (0.10,  42.0,-14.0, -9.5,  0.46,  2.35, 0.0),
            (0.22, -56.0,-10.0, -8.0,  0.45, -2.65, 0.0),  # Ambo pies recogidos en mortal
            (0.34, -58.0,-10.0, -8.0,  0.45, -2.65, 0.0),
            (0.48,  24.0,-16.0,-10.0,  0.48,  1.45, 0.0),  # Trasera extendida con elegancia
            (0.72,  30.0,-16.0,-10.0,  0.48,  1.75, 0.0),
            (0.78, -32.0,-14.0, -9.0,  0.48, -1.85, 0.0),  # Se adelanta al descargar lanzamiento!
            (0.92,  16.0,-16.0, -9.0,  0.48,  1.15, 0.0),
            (1.10,  40.0,-16.0,-10.0,  0.46,  2.30, 0.0),
            (1.22,  16.0,-18.0, -9.0,  0.48,  1.50, 0.0),
            (L1,    11.5,-18.0, -9.0,  0.48,  1.30, 0.0),
        ]),
    }
    anims.append(make_anim("Skill 4 Meteor Lance", L1, False, bone_uuids, tracks_ground))
    sample_map["Skill 4 Meteor Lance"] = [0.10, 0.22, 0.48, 0.72, 0.78, 1.10, 1.22]

    # =========================================================================
    # 2) VARIANTE AÉREA: SUSPENSIÓN INMEDIATA + LANZA METEÓRICA (1.04s)
    # =========================================================================
    L2 = 1.04
    tracks_air = {
        "low_anchor": {
            "position": [
                (0.00, 0.0, 0.0, 0.0),
                (L2,   0.0, 0.0, 0.0),
            ],
            "rotation": [
                (0.00, 0.0, 0.0, 0.0),
                (L2,   0.0, 0.0, 0.0),
            ],
        },
        "low_body": {
            "rotation": [
                (0.00, *i0["low_body"]["rotation"]),
                (0.10, -14.0, -34.0,   4.0),  # Arquea rápido en el aire en jabalina
                (0.28, -20.0, -44.0,   6.0),  # Tensión aérea máxima!
                (0.34,  28.0,  34.0,  -6.0),  # Latigazo explosivo hacia el suelo!
                (0.50,  22.0,  20.0,  -4.0),
                (0.68,  26.0, -12.0,   2.0),  # Aterrizaje amortiguado
                (0.80,   8.0, -24.0,   4.0),  # Atrapa la lanza!
                (L2,   *i0["low_body"]["rotation"]),
            ],
            "position": [
                (0.00, *i0["low_body"]["position"]),
                (0.10,  0.14,  0.55,  0.30),
                (0.28,  0.16,  0.75,  0.52),
                (0.34,  0.20, -0.25, -1.25),
                (0.50,  0.16, -0.35, -0.95),
                (0.68,  0.18, -2.35, -0.65),
                (0.80,  0.22, -0.45, -0.25),
                (L2,   *i0["low_body"]["position"]),
            ],
        },
        "body": {
            "rotation": [
                (0.00, *i0["body"]["rotation"]),
                (0.10, -10.0, -16.0,   3.0),
                (0.28, -14.0, -24.0,   5.0),
                (0.34,  20.0,  22.0,  -6.0),
                (0.50,  14.0,  14.0,  -4.0),
                (0.68,  16.0,  -4.0,   1.0),
                (0.80,   0.0,  -2.0,   2.0),
                (L2,   *i0["body"]["rotation"]),
            ],
        },
        "head": {
            "rotation": [
                (0.00, *i0["head"]["rotation"]),
                (0.10,  18.0,  46.0,  -4.0),
                (0.28,  20.0,  58.0,  -6.0),
                (0.34,  14.0, -42.0,   6.0),
                (0.50,  16.0, -28.0,   4.0),
                (0.68,  -8.0,  14.0,  -1.0),
                (0.80,  -4.0,  22.0,  -2.0),
                (L2,   *i0["head"]["rotation"]),
            ],
        },
        "right_arm": {
            "rotation": [
                (0.00, *i0["right_arm"]["rotation"]),
                (0.10, -146.0,-16.0,  18.0),
                (0.28, -164.0,-18.0,  20.0),
                (0.34,  -36.0, 16.0, -18.0),
                (0.50,  -32.0, 12.0, -12.0),
                (0.68,  -76.0,-14.0,  12.0),
                (0.80,  -62.0,-22.0,  14.0),
                (L2,   *i0["right_arm"]["rotation"]),
            ],
            "position": [
                (0.00, *i0["right_arm"]["position"]),
                (0.10, -0.22,  0.76,  0.65),
                (0.28, -0.26,  0.84,  0.90),
                (0.34,  0.18,  0.22, -1.25),
                (0.50,  0.12,  0.24, -1.05),
                (0.68, -0.04,  0.48, -0.78),
                (0.80, -0.14,  0.46, -0.68),
                (L2,   *i0["right_arm"]["position"]),
            ],
        },
        "right_arm_item": {
            "rotation": [
                (0.00, *g_item),
                (0.10, -94.0,  -4.0,   0.0),
                (0.28, -102.0, -4.0,   0.0),
                (0.34,  70.0,   0.0,   0.0),
                (0.68,   4.0,  -8.0,   0.0),
                (0.80,  26.0,  -8.0,   0.0),
                (L2,   *g_item),
            ],
        },
        "left_arm": {
            "rotation": [
                (0.00, *i0["left_arm"]["rotation"]),
                (0.10, -74.0,  14.0,  -8.0),
                (0.28, -68.0,  16.0,  -6.0),
                (0.34,  52.0,  20.0, -34.0),
                (0.50,  40.0,  16.0, -28.0),
                (0.68, -38.0,  18.0, -28.0),
                (0.80,  14.0,  16.0, -24.0),
                (L2,   *i0["left_arm"]["rotation"]),
            ],
            "position": [
                (0.00, *i0["left_arm"]["position"]),
                (0.10,  0.12,  0.58, -1.45),
                (0.28,  0.14,  0.56, -1.55),
                (0.34, -0.06,  0.36,  0.75),
                (0.50, -0.04,  0.36,  0.55),
                (0.68,  0.10,  0.38, -0.45),
                (0.80,  0.02,  0.40,  0.20),
                (L2,   *i0["left_arm"]["position"]),
            ],
        },
        "right_leg": make_leg_pts([
            (0.00, -12.5, 14.0,  6.5, -0.55, -1.40, 0.0),
            (0.10, -28.0, 12.0,  8.0, -0.50, -1.65, 0.0),
            (0.28, -36.0, 14.0,  9.0, -0.50, -2.00, 0.0),
            (0.34,  26.0, 10.0,  8.0, -0.50,  1.25, 0.0),
            (0.50, -16.0, 12.0,  7.5, -0.52, -0.80, 0.0),
            (0.68, -46.0, 12.0,  8.5, -0.50, -2.60, 0.0),
            (0.80, -18.0, 14.0,  7.0, -0.54, -1.65, 0.0),
            (L2,   -12.5, 14.0,  6.5, -0.55, -1.40, 0.0),
        ]),
        "left_leg": make_leg_pts([
            (0.00,  11.5,-18.0, -9.0,  0.48,  1.30, 0.0),
            (0.10,  24.0,-16.0,-10.0,  0.48,  1.45, 0.0),
            (0.28,  32.0,-16.0,-10.0,  0.48,  1.80, 0.0),
            (0.34, -32.0,-14.0, -9.0,  0.48, -1.85, 0.0),
            (0.50,  16.0,-16.0, -9.0,  0.48,  1.15, 0.0),
            (0.68,  40.0,-16.0,-10.0,  0.46,  2.30, 0.0),
            (0.80,  16.0,-18.0, -9.0,  0.48,  1.50, 0.0),
            (L2,    11.5,-18.0, -9.0,  0.48,  1.30, 0.0),
        ]),
    }
    anims.append(make_anim("Skill 4 Air Meteor", L2, False, bone_uuids, tracks_air))
    sample_map["Skill 4 Air Meteor"] = [0.10, 0.28, 0.34, 0.68, 0.80]

    return anims, sample_map


def main():
    bbs_model = json.loads(BBS_BBMODEL.read_text(encoding="utf-8"))
    uuids_bbs = javi_mod.collect_bone_uuids(bbs_model["outliner"])
    hab_anims, sample_map = author_javi_bg_hab4(uuids_bbs)
    by_bbs = {a["name"]: a for a in hab_anims}

    specs = [
        ("Skill 4 Meteor Lance", "habilidad_4_picado_del_dragón", [0.10, 0.48, 0.72, 0.78, 1.10]),
        ("Skill 4 Air Meteor", "habilidad_4_aerea_meteoro", [0.10, 0.28, 0.34, 0.68]),
    ]
    bbs_names = {s[0] for s in specs}

    m1_bg.upsert_animations(bbs_model, hab_anims, bbs_names | {"Skill 4 Dragon Dive"})
    BBS_BBMODEL.write_text(json.dumps(bbs_model, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Actualizado {BBS_BBMODEL.name} ({len(bbs_model['animations'])} animaciones)")

    HAB4_ANIM_DIR.mkdir(parents=True, exist_ok=True)
    for bbs_name, clip_name, contacts in specs:
        anim_bbs = by_bbs[bbs_name]
        clip_json = m1_bg.compile_clip(anim_bbs, contacts, custom_gait=False)
        out_f = HAB4_ANIM_DIR / f"{clip_name}.json"
        out_f.write_text(json.dumps(clip_json, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        ch = clip_json["channels"]
        s = clip_json["samples"]
        rng = {k: [round(min(r[ch.index(k) + 1] for r in s), 2), round(max(r[ch.index(k) + 1] for r in s), 2)]
               for k in ("bx", "by", "bz", "ix", "iy", "iz") if k in ch}
        print(f"  -> {out_f.name}: len={clip_json['length']}s, range={rng}")

    r6_names = {s[1] for s in specs}
    for r6_path in (R6_BBMODEL, BASE_BBMODEL):
        if not r6_path.exists():
            continue
        r6_data = json.loads(r6_path.read_text(encoding="utf-8"))
        r6_uuids = m1_bg.collect_r6_uuids(r6_data.get("outliner", []))
        r6_anims = [m1_bg.frame_to_r6_bb_anim(clip_name, by_bbs[bbs_name], r6_uuids) for bbs_name, clip_name, _ in specs]
        m1_bg.upsert_animations(r6_data, r6_anims, r6_names)
        r6_path.write_text(json.dumps(r6_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Actualizado {r6_path.name} ({len(r6_data['animations'])} animaciones)")

    SCRATCH_DIR.mkdir(parents=True, exist_ok=True)
    sheet_path = SCRATCH_DIR / "javi_hab4_bg_sheet.png"
    old_m1.render_javi_m1_sheet(hab_anims, sample_map, sheet_path)
    print(f"Hoja de contacto guardada: {sheet_path}")


if __name__ == "__main__":
    main()
