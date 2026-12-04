# Escena: intro del Parry del Dragón (Javi), animada por capas (ver anim.py). Vista previa en Blender:
#   blender -b -P tools/blender/javi_intro.py -- <salida> todo [fps] [desde] [hasta]   -> cuadros en tiempo real (con congelados de impacto)
#   blender -b -P tools/blender/javi_intro.py -- <salida> t <t1> <t2> ...               -> instantes sueltos (tiempo de animación)
# Lo mismo se exporta al juego con exportar_intro.py (claves densas), así lo que se ve aquí es lo que se ve allí.
import sys, os, math, json
sys.path.insert(0, os.path.dirname(__file__))
from motor_escena import *
from anim import Actor, Camara, hornear, punto, th

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DUR = 6.2
IMPACTOS = [(2.64, .10), (4.78, .16)]          # congelados de impacto (en el juego: hitstop de los eventos)
GRIETA = 4.78                                  # pantalla rota

SPEAR_ANG = 2.65   # lanza baja en la mano derecha, punta atrás cerca del piso (se compensa la inclinación del cuerpo y del brazo)
def Q(**o):
    d = P(**o); d['sx'] = SPEAR_ANG - (d['ix'] + d['tx'] + d['arx']); d['sz'] = .1; return d

# ======================= JAVI (atrapa y estampa con la mano IZQUIERDA; la derecha nunca suelta la lanza) =======================
J_IDLE = Q(ix=.02, tx=.04, hx=.24, by=-.8, arx=-.3, arz=.1, alx=-.1, alz=-.1, llx=-.06, lrx=.05, llz=.07, lrz=-.07)
J_LOOK = Q(ix=.02, tx=.04, hx=-.04, hy=-.05, by=-1.0, arx=-.3, arz=.12, alx=-.15, alz=-.1, llx=-.08, lrx=.06, llz=.07, lrz=-.07)
J_READY = Q(ix=.03, tx=.06, hx=-.08, hy=.05, by=-1.3, arx=-.32, arz=.14, alx=-.3, alz=-.12, llx=-.1, lrx=.1, llz=.08, lrz=-.08)
J_CATCH = Q(ix=-.04, tx=-.08, ty=-.22, hx=-.1, hy=.14, by=-2.1, bz=-.6, arx=-.35, arz=.25, alx=-1.4, llx=-.3, lrx=.38, llz=.1, lrz=-.1, tscx=1.03, tscy=.97)
J_HOLD = Q(ix=.03, tx=.02, ty=-.26, hx=-.13, hy=.1, hz=.07, by=-1.7, arx=-.32, arz=.22, alx=-1.4, llx=-.28, lrx=.34, llz=.1, lrz=-.1)
J_PULL = Q(ix=.24, tx=.15, ty=.36, hx=.08, hy=-.3, by=-3.3, bz=.4, arx=-.25, arz=.3, alx=-.8, llx=-.75, lrx=.6, llz=.18, lrz=-.18, tscx=1.05, tscy=.95)
J_TURN = Q(ix=.1, tx=.05, ty=.18, hx=-.02, hy=-.2, by=-2.4, arx=-.3, arz=.3, alx=-1.0, llx=-.25, lrx=.45, llz=.15, lrz=-.15)
J_GRAB = Q(ix=.05, tx=.02, ty=-.1, hx=.04, by=-1.6, arx=-.22, arz=.3, alx=-1.5, llx=-.35, lrx=.32, llz=.14, lrz=-.14)
J_WIND = Q(ix=-.12, tx=-.22, ty=.26, hx=-.06, by=-2.8, bz=-.4, arx=-.18, arz=.35, alx=-1.6, llx=-.55, lrx=.5, llz=.16, lrz=-.16, tscx=1.04, tscy=.96)
J_SLAM = Q(ix=.3, tx=.28, ty=-.32, hx=-.16, by=-2.3, bz=1.2, arx=-.2, arz=.4, alx=-1.5, llx=-1.1, lrx=.85, llz=.18, lrz=-.18, tscx=.96, tscy=1.05)
J_PRESS = Q(ix=.34, tx=.3, ty=-.34, hx=-.12, by=-2.5, bz=1.3, arx=-.2, arz=.4, alx=-1.5, llx=-1.05, lrx=.82, llz=.18, lrz=-.18)
J_STAND = Q(ix=0, tx=.02, ty=-.05, hx=.36, hy=.08, by=-.9, arx=-.3, arz=.15, alx=-.25, alz=-.12, llx=-.15, lrx=.12, llz=.08, lrz=-.08)
J_END = Q(ix=0, tx=.03, ty=-.04, hx=.3, hy=.04, hz=.1, by=-.8, arx=-.3, arz=.15, alx=-.2, alz=-.12, llx=-.15, lrx=.12, llz=.08, lrz=-.08)

javi = Actor('javi', seed=.3)
for t, p in [(0, J_IDLE), (1.9, J_IDLE), (2.15, J_LOOK), (2.48, J_READY), (2.66, J_CATCH), (3.0, J_HOLD), (3.32, J_HOLD), (3.5, J_PULL), (3.8, J_TURN),
             (4.05, J_GRAB), (4.32, J_GRAB), (4.62, J_WIND), (4.78, J_SLAM), (4.92, J_PRESS), (5.4, J_STAND), (6.2, J_END)]:
    javi.k(t, p)
for r in [(0, 30, 0, 0, 0), (1.08, 30, 0, 0, 0), (1.1, 0, 0, 0, 0), (3.45, 0, 0, 0, 0), (3.62, .12, 0, .08, -.7), (3.85, .38, 0, .18, -1.35), (4.0, .45, 0, .2, -1.57),
          (4.3, .5, 0, .2, -1.57), (4.62, .42, 0, .2, -1.57), (4.78, 1.55, 0, .2, -1.57), (4.92, 1.6, 0, .2, -1.57), (5.4, 1.45, 0, .2, -1.57), (6.2, 1.45, 0, .2, -1.57)]:
    javi.r(*r)
javi.pie('legL', 1.12, 3.52).pie('legR', 1.12, 3.6).pie('legL', 3.98, 4.66).pie('legR', 3.92, 4.7).pie('legL', 4.82, 6.2).pie('legR', 4.86, 6.2)
javi.temblar(2.7, 3.3, .25, 11)

# ======================= VÍCTIMA (golpea con la DERECHA) =======================
V_RUNB = P(ix=.04, tx=.06, hx=-.02, by=-.8, bz=.3, alx=-.2, arx=-.2, alz=-.2, arz=.2, llx=-.1, lrx=.1, llz=.08, lrz=-.08)
V_BRAKE = P(ix=.2, tx=.12, ty=-.5, hx=-.06, hy=.38, by=-2.9, bz=.5, arx=.85, arz=.35, ary=.2, alx=-1.2, alz=-.3, llx=-.8, lrx=.6, llz=.12, lrz=-.12, tscx=1.04, tscy=.96)
V_PUNCH = P(ix=.25, tx=.15, ty=.55, hx=-.15, hy=-.4, by=-3.2, bz=1.6, arx=-1.55, arz=-.05, ars=1.12, alx=.45, alz=-.3, llx=-.95, lrx=.7, llz=.14, lrz=-.14, tscx=.97, tscy=1.04)
V_STRAIN = P(ix=.04, tx=-.06, ty=.42, hx=-.12, hy=-.3, by=-2.7, bz=-.5, arx=-1.45, arz=-.05, ars=1.08, alx=-.9, alz=-.4, llx=-.5, lrx=.8, llz=.16, lrz=-.16)
V_STRAIN2 = P(ix=.0, tx=-.1, ty=.36, hx=-.2, hy=-.36, hz=.08, by=-3.0, bz=-.7, arx=-1.42, arz=-.05, ars=1.08, alx=-1.3, alz=-.55, llx=-.55, lrx=.85, llz=.16, lrz=-.16)
V_SPIN1 = P(ix=.45, tx=.1, ty=.2, tz=.3, hx=-.3, by=-1.6, arx=-1.3, alx=-2.2, alz=-.6, llx=.6, lrx=-.9, llz=.2, lrz=-.2)
V_SPIN2 = P(ix=-.1, tx=-.05, tz=-.25, hx=.2, by=-1.0, arx=-.8, arz=.3, alx=-1.6, alz=-1.0, llx=-.4, lrx=.5, llz=.2, lrz=-.2)
V_HELD = P(ix=.2, tx=.1, hx=.1, by=-1.6, alx=-.6, alz=-.5, arx=-.9, arz=.4, llx=-.3, lrx=.2, llz=.16, lrz=-.16)
V_BACK = P(ix=-.18, tx=-.25, hx=-.45, by=-1.0, alx=-.4, alz=-1.1, arx=-.4, arz=1.1, llx=-.5, lrx=.35, llz=.18, lrz=-.18)
V_FACE = P(ix=.157, tx=.5, hx=-.365, by=-.5, alx=.5, alz=-.9, arx=.5, arz=.9, llx=.3, lrx=-.6, llz=.2, lrz=-.2)
V_SQUISH = P(ix=.17, tx=.52, hx=-.37, by=-.5, alx=.55, alz=-.95, arx=.55, arz=.95, llx=.32, lrx=-.62, llz=.2, lrz=-.2, hscz=.82, hscx=1.08, hscy=1.06)
V_RECOIL = P(ix=-.3, tx=-.3, hx=-.5, by=-1.2, alx=-.8, alz=-.8, arx=-.8, arz=.8, llx=-.2, lrx=.2, llz=.2, lrz=-.2)
V_KNEE = P(ix=.5, tx=.3, hx=.45, by=-5.0, alx=.1, alz=-.25, arx=.1, arz=.25, llx=-1.2, lrx=.9, llz=.15, lrz=-.15)
V_DOWN = P(ix=1.42, tx=.15, hx=.25, by=-2.0, alx=-2.6, alz=-.3, arx=-2.6, arz=.3, llx=.05, lrx=-.05, llz=.1, lrz=-.1)

vic = Actor('gato', victima=True, seed=2.1)
for t, p in [(0, V_RUNB), (2.16, V_RUNB), (2.4, V_BRAKE), (2.52, V_BRAKE), (2.64, V_PUNCH), (2.8, V_STRAIN), (3.1, V_STRAIN2), (3.32, V_STRAIN), (3.62, V_SPIN1), (3.85, V_SPIN2),
             (4.05, V_HELD), (4.32, V_HELD), (4.62, V_BACK), (4.78, V_FACE), (4.86, V_SQUISH), (4.94, V_FACE), (5.08, V_RECOIL), (5.38, V_KNEE), (5.75, V_DOWN), (6.2, V_DOWN)]:
    vic.k(t, p)
for r in [(0, 30, 0, 9.5, 0), (1.08, 30, 0, 9.5, 0), (1.1, .25, 0, 8.6, 0), (2.12, .25, 0, 2.6, 0), (2.3, .25, 0, 1.85, 0), (2.46, .25, 0, 1.45, 0), (2.64, .25, 0, 1.15, 0),
          (3.0, .25, 0, 1.22, 0), (3.3, .25, 0, 1.25, 0), (3.5, .3, 0, 1.1, .15), (3.68, .7, .22, .75, .8), (3.85, 1.15, .05, .3, 1.45), (4.0, 1.3, 0, .2, 1.57),
          (4.3, 1.3, 0, .2, 1.57), (4.6, 1.2, 0, .2, 1.57), (4.78, 2.18, 0, .2, 1.57), (4.92, 2.2, 0, .2, 1.57), (5.1, 1.95, 0, .22, 1.5), (5.4, 1.9, 0, .3, 1.45), (5.75, 2.1, 0, .32, 1.5), (6.2, 2.1, 0, .32, 1.5)]:
    vic.r(*r)
vic.correr(1.1, 2.34, zancada=1.9, amp=1.0, fin=.05, fout=.16)
vic.pie('legL', 2.44, 2.62, fin=.03).pie('legL', 2.68, 3.42).pie('legR', 2.7, 3.4).pie('legL', 4.02, 4.64).pie('legR', 4.04, 4.62)
vic.temblar(2.72, 3.35, 1.0, 13)

# ---- IK de la mano izquierda de Javi: primero el puño de la víctima, después el costado de su cabeza ----
def puno_victima(out, i, t): return punto(out['gato'][i], 'armR', -10.6)
def cabeza_victima(out, i, t): return punto(out['gato'][i], 'head', 3, 0, 5.4)
javi.mano('armL', 2.57, 3.93, puno_victima, fin=.06, fout=.05)
javi.mano('armL', 3.96, 5.06, cabeza_victima, fin=.05, fout=.14)

# ======================= CÁMARA =======================
cam = Camara()
cam.plano(0, [(0, 1.0, .35, -.6, 4, -6, 0, 50), (1.1, 1.0, .38, -.2, 0, -5, -1, 48)], mano=.5)
cam.plano(1.1, [(1.1, 4.7, 1.05, 1.7, -90, 2, .5, 44), (2.46, 4.35, 1.08, 1.1, -90, 2, -.3, 40)], mano=.4)
cam.plano(2.46, [(2.46, 2.65, 1.1, 1.5, -106, 1, -3, 40), (2.7, 2.6, 1.1, 1.45, -106, 1, 2, 38), (3.3, 2.4, 1.1, 1.4, -108, 1, 0, 34)], mano=.7)
cam.plano(3.3, [(3.3, 4.2, 1.25, .5, -90, 2, 1, 46), (3.8, 4.1, 1.3, .45, -90, 2, -1, 46), (4.3, 4.0, 1.35, .3, -90, 1, 0, 44)], mano=.8)
cam.plano(4.3, [(4.3, 3.25, 1.48, .2, -90, 0, 0, 42), (4.62, 3.25, 1.48, .2, -90, 0, 0, 44), (4.78, 3.25, 1.47, .2, -90, 0, 0, 48), (4.92, 3.26, 1.45, .2, -90, 0, -2, 49)], mano=.3)
cam.plano(4.92, [(4.92, 3.26, 1.45, .2, -90, 0, -2, 49), (5.05, 3.32, 1.2, .22, -88, -6, -12, 50), (5.25, 3.45, .2, .3, -82, -16, -58, 54), (5.33, 3.47, .3, .31, -81, -14, -64, 54),
                 (5.45, 3.5, .18, .32, -80, -17, -70, 55), (6.2, 3.5, .18, .32, -79, -18, -71, 55)], mano=0)
cam.golpe(2.64, .5).golpe(4.78, 1.2, 9).golpe(5.25, .6, 10)

ACTORES = [vic, javi]   # la víctima primero: Javi la usa como objetivo de sus manos


def tiempo_real_a_anim(tr):
    """con congelados de impacto: el tiempo de animación se detiene durante cada congelado (solo en la vista previa)."""
    ta = tr
    for t0, d in IMPACTOS:
        if tr >= t0 + d: ta -= d
        elif tr >= t0: ta -= (tr - t0); break
    return ta


def poner_camara(cobj, v):
    perp, dirv = Vector((-1, 0, 0)), Vector((0, 0, 1))
    pos = perp * v[1] + dirv * v[3]; pos.y += v[2]
    yw, pt = math.radians(v[4]), math.radians(v[5]); cp = math.cos(pt)
    look = pos + dirv * (math.cos(yw) * cp) + perp * (math.sin(yw) * cp); look.y -= math.sin(pt)
    f = (look - pos).normalized(); fb = Vector((f.x, -f.z, f.y))
    q = fb.to_track_quat('-Z', 'Y') @ Quaternion((0, 0, 1), math.radians(v[6]))
    cobj.location = Vector((pos.x, -pos.z, pos.y)); cobj.rotation_mode = 'QUATERNION'; cobj.rotation_quaternion = q
    cobj.data.sensor_fit = 'VERTICAL'; cobj.data.angle = math.radians(v[7]); cobj.data.clip_start = .03


def main():
    args = sys.argv[sys.argv.index('--') + 1:]; out = args[0]; os.makedirs(out, exist_ok=True)
    B = hornear(ACTORES, DUR)
    cobj = nueva_escena(); escenario(); sc = preparar_render(int(os.environ.get('W', 960)), int(os.environ.get('H', 540)))
    pj = Peleador('javi', os.path.join(RAIZ, 'personajes', 'javi', 'skin.png'), spear=True)
    pv = Peleador('gato', os.path.join(RAIZ, 'personajes', 'gato', 'skin.png'))
    if args[1] == 'todo':
        fps = float(args[2]) if len(args) > 2 else 24.
        total = DUR + sum(d for _, d in IMPACTOS); a0 = float(args[3]) if len(args) > 3 else 0.; a1 = float(args[4]) if len(args) > 4 else total
        frames = [(i / fps, tiempo_real_a_anim(i / fps)) for i in range(int(total * fps) + 1) if a0 - 1e-6 <= i / fps <= a1 + 1e-6]
    else:
        frames = [(float(a), float(a)) for a in args[2:]]
    meta = []
    for k, (tr, ta) in enumerate(frames):
        i = min(len(B['javi']) - 1, int(round(ta * 60)))
        ej, ev = B['javi'][i], B['gato'][i]
        pj.poner(ej['x'], tuple(ej['pos']), ej['yaw'], ej['vel']); pv.poner(ev['x'], tuple(ev['pos']), ev['yaw'], ev['vel'])
        v, _ = cam.en(ta); poner_camara(cobj, v)
        nombre = 'f_%04d.png' % k if args[1] == 'todo' else 'f_%06.3f.png' % ta
        sc.render.filepath = os.path.join(out, nombre); bpy.ops.render.render(write_still=True)
        meta.append(dict(f=nombre, tr=tr, ta=ta))
    json.dump(dict(frames=meta, grieta=GRIETA, impactos=IMPACTOS), open(os.path.join(out, 'meta.json'), 'w'))
    print('LISTO', len(frames))


if __name__ == '__main__': main()
