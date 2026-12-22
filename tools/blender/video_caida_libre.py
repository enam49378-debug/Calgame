"""Video o fotos de prueba de la cinemática, con las cámaras y cortes de la escena (corre dentro de Blender).

argumentos:  <salida.mp4 | carpeta>  <modo>
  modo "0"            video 1280x720 con EEVEE
  modo "1"            video rápido 854x480 (menos muestras)
  modo "fotos:1.2,2.4"  una foto PNG por cada segundo indicado, en la carpeta de salida
  modo "planos:3"      3 fotos chicas por plano (motor rápido, sin luces): para revisar encuadres en un minuto
"""
import math
import os
import sys

import bpy

argv = sys.argv[sys.argv.index("--") + 1:]
OUT, MODO = argv[0], argv[1]
sc = bpy.context.scene
FPS = sc.render.fps
cortes = sorted((m.frame, m.camera) for m in sc.timeline_markers if m.camera)
for o in bpy.data.objects:
    if o.type == "ARMATURE":
        o.hide_render = True


def camara(f):
    c = None
    for fc, cam in cortes:
        if fc <= f:
            c = cam
    return c or sc.camera


rapido = MODO == "1"
sc.render.resolution_x, sc.render.resolution_y = (854, 480) if (rapido or MODO.startswith("fotos")) else (1280, 720)
sc.render.resolution_percentage = 100
try:
    sc.eevee.taa_render_samples = 8 if rapido else 24
except Exception:
    pass
sc.render.film_transparent = False

if MODO.startswith("planos"):
    os.makedirs(OUT, exist_ok=True)
    n = int(MODO.split(":")[1])
    fin = [c[0] for c in cortes[1:]] + [sc.frame_end + 1]
    quiero = {}
    for (f0, cam), f1 in zip(cortes, fin):
        for i in range(n):
            quiero[min(f1 - 1, int(f0 + (f1 - f0) * (i + .5) / n))] = cam
    sc.render.engine = "BLENDER_WORKBENCH"
    sc.display.shading.light = "STUDIO"
    sc.display.shading.color_type = "TEXTURE"
    sc.display.shading.show_shadows = True
    sc.render.resolution_x, sc.render.resolution_y = 427, 240
    sc.render.image_settings.file_format = "PNG"
    for f in range(sc.frame_start, max(quiero) + 1):
        sc.frame_set(f)
        if f in quiero:
            sc.camera = quiero[f]
            sc.render.filepath = os.path.join(OUT, f"{f / FPS:05.2f}_{quiero[f].name}.png")
            bpy.ops.render.render(write_still=True)
    print("VIDEO_OK planos", len(quiero))
elif MODO.startswith("fotos"):
    os.makedirs(OUT, exist_ok=True)
    quiero = sorted({int(round(float(x) * FPS)) for x in MODO.split(":", 1)[1].split(",")})
    sc.render.image_settings.file_format = "PNG"
    for f in range(sc.frame_start, max(quiero) + 1):   # en orden: la física se calcula cuadro a cuadro
        sc.frame_set(f)
        if f in quiero:
            sc.camera = camara(f)
            sc.render.filepath = os.path.join(OUT, f"foto_{f / FPS:05.2f}.png")
            bpy.ops.render.render(write_still=True)
    print("VIDEO_OK fotos", len(quiero))
else:
    try:
        sc.render.image_settings.media_type = "VIDEO"
    except Exception:
        pass
    sc.render.image_settings.file_format = "FFMPEG"
    sc.render.ffmpeg.format = "MPEG4"
    sc.render.ffmpeg.codec = "H264"
    sc.render.ffmpeg.constant_rate_factor = "MEDIUM"
    sc.render.filepath = OUT
    # cámaras: el render de animación cambia solo con los marcadores
    # la física se calcula y se deja horneada antes: el render en segundo plano no la calcula solo
    rbw = sc.rigidbody_world
    if rbw:
        with bpy.context.temp_override(scene=sc, point_cache=rbw.point_cache):
            bpy.ops.ptcache.bake(bake=True)
        print("FISICA horneada:", rbw.point_cache.is_baked)
    bpy.ops.render.render(animation=True)
    print("VIDEO_OK", OUT)
