# -*- coding: utf-8 -*-
"""
Autor modular (5 clips separados) del Ulti / Despertar jugable de Javicubito (estilo TSB):
  1) ulti_intro.json    (2.10s, once): Se estira soltando brazos y cuello -> da 2 saltitos
                                       atléticos de calentamiento -> desenfunda la lanza ->
                                       se agacha en pose baja de velocista listo para disparar.
  2) ulti_correr.json   (0.42s, loop): Ciclo de carrera anime limpio, natural y potente (sin
                                       doblarse en exceso ni desplazar Z), lanza horizontal a la
                                       cintura lista para embestir; la velocidad del loop escala
                                       en tiempo real con la aceleración.
  3) ulti_impulso.json  (0.42s, once): Impulso sónico anime (tuck aerodinámico -> dardo al
                                       frente con lanza proyectada y brazo izquierdo atrás).
  4) ulti_cansado.json  (1.60s, once): Frenada derrapando fuerte -> clava la lanza como bastón,
                                       mano en la rodilla y 3 jadeos profundos agotado.
  5) ulti_serio.json    (1.15s, once): Pausa fría -> levanta la cabeza de golpe con ojos
                                       encendidos -> se yergue -> arranca la lanza a guardia letal.

Compila todos los JSON en personajes/javi/Skills/Ulti/Animation/ y actualiza los .bbmodel.
"""
import json
import math
import sys
from pathlib import Path

TOOLS_DIR = Path(__file__).resolve().parent
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

import gen_javicubito_movement as javi_mod
import gen_javicubito_m1 as old_m1
import autor_javi_m1_bg as m1_bg

REPO = TOOLS_DIR.parent
ULTI_ANIM_DIR = REPO / "personajes" / "javi" / "Skills" / "Ulti" / "Animation"
BBS_BBMODEL = m1_bg.BBS_BBMODEL
R6_BBMODEL = m1_bg.R6_BBMODEL
BASE_BBMODEL = m1_bg.BASE_BBMODEL
SCRATCH_DIR = m1_bg.SCRATCH_DIR
make_leg_pts = m1_bg.make_leg_pts

I0 = {
    "low_body": {"rotation": (3.0, -20.0, 2.5), "position": (0.25, 0.52, 0.10)},
    "body": {"rotation": (-2.5, 5.0, 1.5)},
    "head": {"rotation": (-2.0, 15.0, -1.5)},
    "right_arm": {"rotation": (-44.0, -18.0, 14.0), "position": (-0.18, 0.45, -0.60)},
    "left_arm": {"rotation": (22.0, 16.0, -24.0), "position": (0.0, 0.40, 0.30)},
}
G_ITEM = (8.0, -10.0, 0.0)


def _new_builder():
    s = {
        "lb_rot": [], "lb_pos": [], "bd_rot": [], "hd_rot": [],
        "ra_rot": [], "ra_pos": [], "la_rot": [], "la_pos": [],
        "sp_rot": [], "rl_pts": [], "ll_pts": [],
    }

    def add(
        t, *, lbr, lbp, bdr, hdr, rar,
        rap=(-0.18, 0.45, -0.50),
        lar=(20.0, 14.0, -20.0),
        lap=(0.0, 0.40, 0.25),
        spr=(8.0, -10.0, 0.0),
        rl=(-12.5, 14.0, 6.5, -0.55, -1.40, 0.0),
        ll=(11.5, -18.0, -9.0, 0.48, 1.30, 0.0),
    ):
        t = round(float(t), 4)
        s["lb_rot"].append((t, *lbr))
        s["lb_pos"].append((t, *lbp))
        s["bd_rot"].append((t, *bdr))
        s["hd_rot"].append((t, *hdr))
        s["ra_rot"].append((t, *rar))
        s["ra_pos"].append((t, *rap))
        s["la_rot"].append((t, *lar))
        s["la_pos"].append((t, *lap))
        s["sp_rot"].append((t, *spr))
        s["rl_pts"].append((t, *rl))
        s["ll_pts"].append((t, *ll))

    def to_tracks(dur):
        return {
            "low_anchor": {
                "position": [(0.0, 0.0, 0.0, 0.0), (dur, 0.0, 0.0, 0.0)],
                "rotation": [(0.0, 0.0, 0.0, 0.0), (dur, 0.0, 0.0, 0.0)],
            },
            "low_body": {"rotation": s["lb_rot"], "position": s["lb_pos"]},
            "body": {"rotation": s["bd_rot"]},
            "head": {"rotation": s["hd_rot"]},
            "right_arm": {"rotation": s["ra_rot"], "position": s["ra_pos"]},
            "left_arm": {"rotation": s["la_rot"], "position": s["la_pos"]},
            "right_arm_item": {"rotation": s["sp_rot"]},
            "right_leg": make_leg_pts(s["rl_pts"]),
            "left_leg": make_leg_pts(s["ll_pts"]),
        }

    return add, to_tracks


def build_ulti_intro(bone_uuids):
    """2.10s: Se estira -> 2 saltitos de calentamiento -> saca lanza -> pose de velocista."""
    DUR = 2.10
    add, to_tracks = _new_builder()

    # 0.00s: Inicio suelto
    add(0.00, lbr=(2.0, -8.0, 0.0), lbp=(0.0, 0.25, 0.0), bdr=(0.0, 0.0, 0.0), hdr=(0.0, 6.0, 0.0),
        rar=(8.0, 0.0, 10.0), rap=(-0.10, 0.40, 0.0), lar=(8.0, 0.0, -10.0), lap=(0.10, 0.40, 0.0), spr=G_ITEM)

    # 0.18s: Se estira largo hacia arriba abriendo el pecho y crujiendo el cuello!
    add(0.18, lbr=(-10.0, 0.0, -4.0), lbp=(0.0, 0.85, -0.15), bdr=(-12.0, 0.0, -4.0), hdr=(-16.0, 6.0, 14.0),
        rar=(-166.0, 8.0, 16.0), rap=(-0.12, 0.72, -0.10), lar=(-166.0, -8.0, -16.0), lap=(0.12, 0.72, -0.10), spr=G_ITEM,
        rl=(-4.0, 8.0, 5.0, -0.50, -0.40, 0.0), ll=(-4.0, -8.0, -5.0, 0.50, -0.40, 0.0))

    # 0.38s: Estira inclinándose hacia el otro lado (super expresivo!)
    add(0.38, lbr=(-8.0, 4.0, 7.0), lbp=(0.15, 0.75, -0.10), bdr=(-10.0, 4.0, 8.0), hdr=(-12.0, -8.0, -15.0),
        rar=(-158.0, 6.0, 22.0), rap=(-0.12, 0.70, -0.10), lar=(-170.0, -10.0, -10.0), lap=(0.12, 0.70, -0.10), spr=G_ITEM,
        rl=(-6.0, 8.0, 5.5, -0.50, -0.50, 0.0), ll=(-6.0, -8.0, -5.5, 0.50, -0.50, 0.0))

    # 0.54s: Baja brazos soltando hombros y flexiona rodillas para dar el primer saltito!
    add(0.54, lbr=(12.0, -6.0, 0.0), lbp=(0.0, -1.65, 0.10), bdr=(10.0, -4.0, 0.0), hdr=(-8.0, 8.0, 0.0),
        rar=(-36.0, 0.0, 16.0), rap=(-0.14, 0.42, -0.30), lar=(-36.0, 0.0, -16.0), lap=(0.14, 0.42, -0.30), spr=G_ITEM,
        rl=(-32.0, 10.0, 6.5, -0.52, -1.85, 0.0), ll=(-30.0, -10.0, -6.5, 0.52, -1.75, 0.0))

    # 0.68s: SALTITOS DE CALENTAMIENTO #1 — en el aire, piernas sueltas, puños arriba!
    add(0.68, lbr=(-4.0, 8.0, -3.0), lbp=(0.0, 2.35, 0.0), bdr=(-4.0, 6.0, -2.0), hdr=(4.0, -8.0, 6.0),
        rar=(-52.0, -8.0, 18.0), rap=(-0.16, 0.50, -0.45), lar=(-48.0, 8.0, -18.0), lap=(0.16, 0.50, -0.45), spr=G_ITEM,
        rl=(-24.0, 8.0, 6.0, -0.50, -1.20, 0.0), ll=(16.0, -8.0, -6.0, 0.50, 0.90, 0.0))

    # 0.84s: Cae del saltito #1 con rebote elástico
    add(0.84, lbr=(14.0, 4.0, 0.0), lbp=(0.0, -1.75, 0.10), bdr=(10.0, 4.0, 0.0), hdr=(-10.0, -4.0, -4.0),
        rar=(-30.0, 0.0, 14.0), rap=(-0.14, 0.40, -0.25), lar=(-32.0, 0.0, -14.0), lap=(0.14, 0.40, -0.25), spr=G_ITEM,
        rl=(-30.0, 10.0, 6.5, -0.52, -1.75, 0.0), ll=(-34.0, -10.0, -6.5, 0.52, -1.90, 0.0))

    # 0.98s: SALTITOS DE CALENTAMIENTO #2 — más ágil y con ritmo!
    add(0.98, lbr=(-6.0, -10.0, 3.0), lbp=(0.0, 2.75, 0.0), bdr=(-5.0, -8.0, 3.0), hdr=(4.0, 10.0, -6.0),
        rar=(-56.0, 6.0, 20.0), rap=(-0.16, 0.52, -0.45), lar=(-52.0, -6.0, -20.0), lap=(0.16, 0.52, -0.45), spr=G_ITEM,
        rl=(18.0, 8.0, 6.0, -0.50, 1.00, 0.0), ll=(-26.0, -8.0, -6.0, 0.50, -1.30, 0.0))

    # 1.16s: Aterriza firme y gira hombro derecho para sacar la lanza de la espalda
    add(1.16, lbr=(10.0, -22.0, -2.0), lbp=(0.0, -1.35, 0.15), bdr=(10.0, -18.0, -2.0), hdr=(-6.0, 26.0, 3.0),
        rar=(-150.0, 12.0, 18.0), rap=(-0.22, 0.66, -0.20), lar=(-24.0, 10.0, -20.0), lap=(0.08, 0.44, -0.25), spr=(24.0, -8.0, 0.0),
        rl=(-24.0, 12.0, 7.0, -0.52, -1.75, 0.0), ll=(20.0, -14.0, -8.0, 0.48, 1.55, 0.0))

    # 1.34s: Saca la lanza con un látigo limpio hacia adelante-abajo
    add(1.34, lbr=(14.0, 14.0, 2.0), lbp=(0.0, -1.45, 0.25), bdr=(12.0, 12.0, 2.0), hdr=(-12.0, -16.0, -2.0),
        rar=(-64.0, -10.0, 20.0), rap=(-0.22, 0.46, -0.85), lar=(22.0, 8.0, -24.0), lap=(-0.02, 0.40, 0.35), spr=(-14.0, -10.0, 0.0),
        rl=(-20.0, 12.0, 7.0, -0.52, -1.65, 0.0), ll=(24.0, -14.0, -8.0, 0.48, 1.75, 0.0))

    # 1.54s: Baja fluido a POSE DE VELOCISTA (se prepara para salir disparado!)
    add(1.54, lbr=(26.0, -10.0, 0.0), lbp=(0.0, -3.20, 0.40), bdr=(22.0, -8.0, 0.0), hdr=(-32.0, 14.0, 0.0),
        rar=(-42.0, -6.0, 22.0), rap=(-0.22, 0.36, 0.25), lar=(-58.0, 10.0, -14.0), lap=(0.10, 0.30, -1.05), spr=(-22.0, -8.0, 0.0),
        rl=(48.0, 8.0, 6.5, -0.50, 2.55, 0.0), ll=(-56.0, -12.0, -7.5, 0.48, -2.75, 0.0))

    # 1.76s -> 1.92s -> 2.10s: Comprime energía eléctrica con micro-tensión lista para explotar
    for tk, sgn, dp in ((1.76, 1.0, -3.65), (1.92, -1.0, -3.80), (2.10, 0.0, -3.85)):
        add(tk,
            lbr=(30.0, -12.0 + 2.0 * sgn, 1.8 * sgn), lbp=(0.03 * sgn, dp, 0.35),
            bdr=(24.0, -10.0 + 2.0 * sgn, 1.5 * sgn), hdr=(-36.0, 16.0 - 2.5 * sgn, -2.0 * sgn),
            rar=(-38.0, -6.0, 24.0), rap=(-0.22, 0.32, 0.36),
            lar=(-62.0, 12.0, -16.0), lap=(0.10, 0.26, -1.12), spr=(-26.0, -8.0, 0.0),
            rl=(54.0, 8.0, 6.5, -0.50, 2.70, 0.0), ll=(-60.0, -12.0, -7.5, 0.48, -2.85, 0.0))

    return javi_mod.make_bb_anim("Ulti Intro TSB", DUR, False, bone_uuids, to_tracks(DUR))


def build_ulti_correr(bone_uuids):
    """0.42s LOOP PERFECTO: Carrera anime atlética, limpia, natural y rápida (sin doblarse raro)."""
    DUR = 0.42
    add, to_tracks = _new_builder()

    # 8 puntos equidistantes en el ciclo [0.00 -> 0.42] para curva suave sin saltos
    N = 8
    for i in range(N + 1):
        u = i / N
        t = u * DUR
        ph = u * 2.0 * math.pi
        s = math.sin(ph)          # +1 = pierna izq adelante / der atrás; -1 = pierna der adelante / izq atrás
        c = math.cos(ph)          # contacto en |s|=1, vuelo en c=±1

        # Rebote vertical real de velocista (baja en apoyo, sube en fase de vuelo!)
        py = -1.15 * abs(s) + 0.55 * (1.0 - abs(s))

        # Inclinación atlética limpia (~28° total, NUNCA doblado 70° en dos!)
        lbr_x = 18.0 + 2.5 * c
        bdr_x = 10.0 + 2.0 * c
        lbr_y = 13.0 * s
        bdr_y = 11.0 * s
        lbr_z = -3.5 * s

        # Cabeza estable mirando al frente
        hdr_x = -24.0 - 2.0 * c
        hdr_y = -18.0 * s
        hdr_z = 2.5 * s

        # Piernas: zancada amplia y limpia con pies siempre equilibrados
        rl_rx = 54.0 * s - 4.0
        ll_rx = -54.0 * s - 4.0
        rl_z = 2.55 * s
        ll_z = -2.55 * s

        # Brazo izquierdo: braceo potente natural en fase opuesta a la pierna izquierda
        la_rx = 52.0 * s - 10.0
        la_rz = -16.0 - 4.0 * abs(s)

        # Brazo derecho + lanza: agarre de lancero corriendo (lanza horizontal limpia al costado!)
        ra_rx = -48.0 - 10.0 * s
        ra_ry = -10.0 - 3.0 * s
        ra_rz = 20.0 + 2.5 * c
        sp_rx = -8.0 + 4.0 * s

        add(
            t,
            lbr=(lbr_x, lbr_y, lbr_z),
            lbp=(0.0, py, 0.0),
            bdr=(bdr_x, bdr_y, -2.5 * s),
            hdr=(hdr_x, hdr_y, hdr_z),
            rar=(ra_rx, ra_ry, ra_rz),
            rap=(-0.20, 0.44, -0.62 - 0.16 * s),
            lar=(la_rx, 6.0 * s, la_rz),
            lap=(0.06, 0.40, 0.58 * s),
            spr=(sp_rx, -8.0, 0.0),
            rl=(rl_rx, 10.0, 6.0, -0.50, rl_z, 0.0),
            ll=(ll_rx, -10.0, -6.0, 0.50, ll_z, 0.0),
        )

    return javi_mod.make_bb_anim("Ulti Correr TSB", DUR, True, bone_uuids, to_tracks(DUR))


def build_ulti_impulso(bone_uuids):
    """0.42s: Impulso sónico anime (tuck aerodinámico -> dardo veloz con lanza al frente)."""
    DUR = 0.42
    add, to_tracks = _new_builder()

    # 0.00s: Entrada desde carrera
    add(0.00, lbr=(20.0, -8.0, 0.0), lbp=(0.0, -0.60, 0.0), bdr=(11.0, -8.0, 0.0), hdr=(-26.0, 12.0, 0.0),
        rar=(-52.0, -10.0, 20.0), rap=(-0.20, 0.44, -0.68), lar=(-42.0, 6.0, -18.0), lap=(0.06, 0.40, -0.45), spr=(-8.0, -8.0, 0.0),
        rl=(-46.0, 10.0, 6.0, -0.50, -2.25, 0.0), ll=(48.0, -10.0, -6.0, 0.50, 2.35, 0.0))

    # 0.07s: Tuck compacto antes del estallido sónico
    add(0.07, lbr=(28.0, -14.0, 4.0), lbp=(0.0, -1.95, 0.15), bdr=(16.0, -12.0, 4.0), hdr=(-34.0, 18.0, -3.0),
        rar=(-58.0, -8.0, 22.0), rap=(-0.20, 0.38, -0.45), lar=(44.0, 10.0, -24.0), lap=(-0.05, 0.36, 0.72), spr=(-14.0, -8.0, 0.0),
        rl=(48.0, 8.0, 6.0, -0.50, 2.35, 0.0), ll=(-52.0, -10.0, -6.5, 0.50, -2.45, 0.0))

    # 0.16s -> 0.31s: DARDO SÓNICO — cuerpo elegante inclinado, lanza recta al frente, brazo izq barrido atrás!
    for tp, leg_s in ((0.16, 1.0), (0.31, -1.0)):
        add(tp,
            lbr=(32.0, 14.0, 7.0), lbp=(0.0, -0.65, 0.35),
            bdr=(16.0, 14.0, 6.0), hdr=(-38.0, -20.0, -5.0),
            rar=(-88.0, -10.0, 16.0), rap=(-0.22, 0.50, -1.12),
            lar=(58.0, 12.0, -26.0), lap=(-0.06, 0.38, 0.95), spr=(-6.0, -8.0, 0.0),
            rl=(-58.0 * leg_s, 10.0, 6.0, -0.50, -2.65 * leg_s, 0.0),
            ll=(58.0 * leg_s, -10.0, -6.0, 0.50, 2.65 * leg_s, 0.0))

    # 0.42s: Regreso suave a la zancada de carrera
    add(0.42, lbr=(20.0, 8.0, 0.0), lbp=(0.0, -0.60, 0.0), bdr=(11.0, 8.0, 0.0), hdr=(-26.0, -12.0, 0.0),
        rar=(-52.0, -10.0, 20.0), rap=(-0.20, 0.44, -0.68), lar=(42.0, 6.0, -18.0), lap=(0.06, 0.40, 0.45), spr=(-8.0, -8.0, 0.0),
        rl=(46.0, 10.0, 6.0, -0.50, 2.25, 0.0), ll=(-48.0, -10.0, -6.0, 0.50, -2.35, 0.0))

    return javi_mod.make_bb_anim("Ulti Impulso TSB", DUR, False, bone_uuids, to_tracks(DUR))


def build_ulti_cansado(bone_uuids):
    """1.60s: Frenada derrapando fuerte -> apoyado en la lanza y la rodilla con 3 jadeos pesados."""
    DUR = 1.60
    add, to_tracks = _new_builder()

    # 0.00s -> 0.14s: Clava talones echándose hacia atrás en derrape!
    add(0.00, lbr=(14.0, 6.0, 0.0), lbp=(0.0, -1.10, 0.15), bdr=(10.0, 6.0, 0.0), hdr=(-12.0, -8.0, 0.0),
        rar=(-46.0, -8.0, 24.0), rap=(-0.18, 0.44, -0.50), lar=(-34.0, 6.0, -22.0), lap=(0.08, 0.42, -0.40), spr=(4.0, -8.0, 0.0),
        rl=(-44.0, 12.0, 7.0, -0.52, -2.25, 0.0), ll=(34.0, -12.0, -7.5, 0.48, 1.95, 0.0))

    add(0.14, lbr=(-18.0, -14.0, 4.0), lbp=(0.0, -2.25, -0.45), bdr=(-14.0, -14.0, 4.0), hdr=(16.0, 22.0, -4.0),
        rar=(-32.0, -8.0, 32.0), rap=(-0.16, 0.50, -0.40), lar=(-50.0, 4.0, -34.0), lap=(0.14, 0.48, -0.68), spr=(18.0, -8.0, 0.0),
        rl=(-48.0, 12.0, 8.5, -0.52, -2.50, 0.0), ll=(28.0, -14.0, -8.5, 0.48, 1.85, 0.0))

    # 0.34s: Vence la inercia del derrape
    add(0.34, lbr=(-6.0, -8.0, 2.0), lbp=(0.0, -1.95, -0.15), bdr=(-4.0, -8.0, 2.0), hdr=(12.0, 10.0, -2.0),
        rar=(-28.0, -4.0, 20.0), rap=(-0.18, 0.42, -0.35), lar=(-42.0, 6.0, -16.0), lap=(0.10, 0.38, -0.50), spr=(26.0, -6.0, 0.0),
        rl=(-32.0, 12.0, 7.5, -0.53, -1.95, 0.0), ll=(6.0, -14.0, -8.0, 0.48, 0.45, 0.0))

    # 0.50s: Clava la lanza vertical en el suelo como bastón y apoya mano izquierda en la rodilla
    add(0.50, lbr=(16.0, 2.0, 2.0), lbp=(0.0, -1.90, 0.25), bdr=(22.0, 2.0, 2.0), hdr=(24.0, -4.0, 3.0),
        rar=(-25.0, 0.0, 15.0), rap=(-0.18, 0.36, -0.32), lar=(-46.0, 12.0, 12.0), lap=(0.12, 0.32, -0.58), spr=(28.0, -6.0, 0.0),
        rl=(-16.0, 14.0, 7.5, -0.55, -1.45, 0.0), ll=(-22.0, -14.0, -8.0, 0.48, -1.65, 0.0))

    # 0.64s -> 1.60s: 3 JADEOS PESADOS Y EXPRESIVOS
    breaths = [
        (0.66, 1.0), (0.82, 0.0), (0.98, 1.0),
        (1.14, 0.0), (1.30, 1.0), (1.46, 0.0), (DUR, 0.9),
    ]
    for tb, slump in breaths:
        add(tb,
            lbr=(14.0 + 7.5 * slump, 4.0 * slump, 1.5 + 1.0 * slump),
            lbp=(0.0, -1.35 - 0.72 * slump, 0.28 + 0.12 * slump),
            bdr=(18.0 + 10.0 * slump, 4.0 * slump, 1.5 + 1.0 * slump),
            hdr=(17.0 + 15.0 * slump, -5.0 * slump, 3.0 if slump < 0.5 else -3.0),
            rar=(-20.0 - 6.0 * slump, 0.0, 13.0 + 2.0 * slump),
            rap=(-0.18, 0.40 - 0.06 * slump, -0.28 - 0.04 * slump),
            lar=(-42.0 - 11.0 * slump, 14.0, 13.0 + 2.5 * slump),
            lap=(0.12, 0.34 - 0.06 * slump, -0.55 - 0.10 * slump),
            spr=(24.0 + 6.0 * slump, -6.0, 0.0),
            rl=(-13.0 - 5.0 * slump, 14.0, 7.5, -0.55, -1.30 - 0.22 * slump, 0.0),
            ll=(-18.0 - 6.0 * slump, -14.0, -8.0, 0.48, -1.50 - 0.25 * slump, 0.0))

    return javi_mod.make_bb_anim("Ulti Cansado TSB", DUR, False, bone_uuids, to_tracks(DUR))


def build_ulti_serio(bone_uuids):
    """1.15s: Pausa fría -> levanta la cabeza de golpe -> se yergue -> arranca la lanza serio."""
    DUR = 1.15
    add, to_tracks = _new_builder()

    # 0.00s -> 0.20s: Pausa fría encorvado (empata con el final de ulti_cansado)
    for t0 in (0.00, 0.20):
        add(t0, lbr=(20.0, 3.0, 2.0), lbp=(0.0, -1.95, 0.36), bdr=(26.0, 3.0, 2.0), hdr=(30.0, -4.0, 0.0),
            rar=(-25.0, 0.0, 14.5), rap=(-0.18, 0.35, -0.30), lar=(-51.0, 13.0, 15.0), lap=(0.12, 0.29, -0.62), spr=(29.0, -6.0, 0.0),
            rl=(-17.0, 14.0, 7.5, -0.55, -1.48, 0.0), ll=(-23.0, -14.0, -8.0, 0.48, -1.70, 0.0))

    # 0.40s: SNAP DE CABEZA — Levanta la mirada de golpe con ojos brillantes, puño izq cerrado!
    add(0.40, lbr=(12.0, 0.0, 0.0), lbp=(0.0, -1.10, 0.18), bdr=(13.0, 0.0, 0.0), hdr=(-10.0, 0.0, 0.0),
        rar=(-24.0, 0.0, 14.0), rap=(-0.18, 0.40, -0.30), lar=(-10.0, 4.0, -16.0), lap=(0.02, 0.40, -0.10), spr=(24.0, -6.0, 0.0),
        rl=(-11.0, 14.0, 7.0, -0.55, -1.20, 0.0), ll=(-13.0, -14.0, -7.5, 0.48, -1.30, 0.0))

    # 0.62s: Se yergue con presencia fría
    add(0.62, lbr=(1.0, -12.0, 0.0), lbp=(0.12, 0.32, 0.04), bdr=(0.0, -10.0, 0.0), hdr=(-4.0, 16.0, 0.0),
        rar=(-34.0, -6.0, 18.0), rap=(-0.18, 0.44, -0.45), lar=(16.0, 12.0, -18.0), lap=(0.0, 0.40, 0.22), spr=(16.0, -8.0, 0.0),
        rl=(-8.0, 14.0, 6.5, -0.55, -1.15, 0.0), ll=(8.0, -16.0, -8.5, 0.48, 1.10, 0.0))

    # 0.82s: Arranca la lanza del suelo en un chasquido limpio (overshoot anime!)
    add(0.82, lbr=(6.0, -24.0, 2.5), lbp=(0.24, -0.10, 0.12), bdr=(6.0, -18.0, 2.0), hdr=(-3.0, 28.0, -1.5),
        rar=(-66.0, -16.0, 26.0), rap=(-0.20, 0.50, -0.82), lar=(-26.0, 14.0, -22.0), lap=(0.06, 0.45, -0.35), spr=(2.0, -10.0, 0.0),
        rl=(-16.0, 14.0, 7.0, -0.55, -1.58, 0.0), ll=(16.0, -18.0, -9.0, 0.48, 1.52, 0.0))

    # 1.00s -> 1.15s: Guardia seria de lancero despierto (empata con idle)
    for t_end_pose in (1.00, DUR):
        add(t_end_pose,
            lbr=I0["low_body"]["rotation"], lbp=I0["low_body"]["position"],
            bdr=I0["body"]["rotation"], hdr=I0["head"]["rotation"],
            rar=I0["right_arm"]["rotation"], rap=I0["right_arm"]["position"],
            lar=I0["left_arm"]["rotation"], lap=I0["left_arm"]["position"], spr=G_ITEM)

    return javi_mod.make_bb_anim("Ulti Serio TSB", DUR, False, bone_uuids, to_tracks(DUR))


def main():
    bbs_model = json.loads(BBS_BBMODEL.read_text(encoding="utf-8"))
    uuids_bbs = javi_mod.collect_bone_uuids(bbs_model["outliner"])

    clips_spec = [
        (build_ulti_intro(uuids_bbs), "ulti_intro", [0.18, 0.68, 0.98, 1.34, 1.76], [0.18, 0.68, 1.34, 1.76]),
        (build_ulti_correr(uuids_bbs), "ulti_correr", [0.0, 0.21], [0.00, 0.105, 0.21, 0.315]),
        (build_ulti_impulso(uuids_bbs), "ulti_impulso", [0.07, 0.16, 0.31], [0.07, 0.16, 0.31]),
        (build_ulti_cansado(uuids_bbs), "ulti_cansado", [0.14, 0.50, 0.98, 1.30], [0.14, 0.66, 1.14, 1.30]),
        (build_ulti_serio(uuids_bbs), "ulti_serio", [0.40, 0.82], [0.20, 0.40, 0.82, 1.05]),
    ]

    bbs_anims = [c[0] for c in clips_spec]
    bbs_names = {a["name"] for a in bbs_anims} | {"Ulti Awakening TSB"}
    m1_bg.upsert_animations(bbs_model, bbs_anims, bbs_names)
    BBS_BBMODEL.write_text(json.dumps(bbs_model, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Actualizado {BBS_BBMODEL.name} ({len(bbs_model['animations'])} animaciones)")

    ULTI_ANIM_DIR.mkdir(parents=True, exist_ok=True)
    for anim_bbs, clip_name, contacts, _ in clips_spec:
        clip_json = m1_bg.compile_clip(anim_bbs, contacts, custom_gait=False)
        out_f = ULTI_ANIM_DIR / f"{clip_name}.json"
        out_f.write_text(json.dumps(clip_json, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"  -> {out_f.name}: len={clip_json['length']}s, loop={clip_json.get('loop')}, samples={len(clip_json['samples'])}")
        # También mantiene cinematica_ulti.json sincronizado con ulti_intro para el visor
        if clip_name == "ulti_intro":
            (ULTI_ANIM_DIR / "cinematica_ulti.json").write_text(
                json.dumps(clip_json, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
            )

    r6_names = {c[1] for c in clips_spec}
    for r6_path in (R6_BBMODEL, BASE_BBMODEL):
        if not r6_path.exists():
            continue
        r6_data = json.loads(r6_path.read_text(encoding="utf-8"))
        r6_uuids = m1_bg.collect_r6_uuids(r6_data.get("outliner", []))
        r6_anims = [m1_bg.frame_to_r6_bb_anim(clip_name, anim_bbs, r6_uuids) for anim_bbs, clip_name, _, _ in clips_spec]
        m1_bg.upsert_animations(r6_data, r6_anims, r6_names)
        r6_path.write_text(json.dumps(r6_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Actualizado {r6_path.name} ({len(r6_data['animations'])} animaciones)")

    SCRATCH_DIR.mkdir(parents=True, exist_ok=True)
    sheet_path = SCRATCH_DIR / "javi_ulti_bg_sheet.png"
    sample_map = {anim_bbs["name"]: times for anim_bbs, _, _, times in clips_spec}
    old_m1.render_javi_m1_sheet(bbs_anims, sample_map, sheet_path)
    print(f"Hoja de contacto guardada: {sheet_path}")


if __name__ == "__main__":
    main()
