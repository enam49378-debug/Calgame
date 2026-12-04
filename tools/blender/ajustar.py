# Ayuda para alinear manos con puntos del cuerpo del otro personaje (búsqueda numérica). Se usa dentro de Blender.
import random, math
from motor_escena import *

def punto(pose, pos, yaw, pieza, y_px, z_px=0, x_px=0):
    return (rig_matrices(pose, pos, yaw)[pieza] @ Vector((x_px * PX, y_px * PX, z_px * PX)))

def ajustar(pose, claves, costo, iters=6000, paso=.25, seed=1):
    """Mueve las claves (con límites) de `pose` para minimizar costo(pose). Devuelve el costo final."""
    rnd = random.Random(seed); mejor = costo(pose)
    for it in range(iters):
        k, lo, hi = rnd.choice(claves); old = pose[k]
        pose[k] = max(lo, min(hi, old + rnd.gauss(0, paso * (1 - it / iters) + .01)))
        c = costo(pose)
        if c < mejor: mejor = c
        else: pose[k] = old
    return mejor
