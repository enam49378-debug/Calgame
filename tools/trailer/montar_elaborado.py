"""Monta el tráiler completo: clips cinemáticos (trailer/clips/*) + cortes de la pelea (trailer/frames)
-> trailer/CalFight_trailer.mp4 (1920×1080) y trailer/CalFight_trailer_vertical.mp4 (1080×1920)

Uso:  python tools/trailer/montar_elaborado.py [musica/calfight_intro.mp3]
El orden y los cortes están en SECUENCIA. "destello" mete un flash blanco al empezar ese tramo.
"""
import shutil
import subprocess
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
T = ROOT / 'trailer'
OUTD = T / 'montaje_elab'
FPS = 30
MUSICA = ROOT / (sys.argv[1] if len(sys.argv) > 1 else 'musica/calfight_intro.mp3')

# (carpeta, desde, hasta (sin incluir), destello)
SECUENCIA = [
    ('clips/vuelo', 0, 180, False),           # noche: la ciudad y el logo
    ('clips/entrada_javi', 0, 132, True),     # Javi cae del cielo y arranca su lanza
    ('clips/entrada_rb', 25, 120, True),      # Redbird (sin el primer plano demasiado pegado)
    ('frames', 80, 190, True),                # pelea: se acercan, combo, bloqueo
    ('frames', 290, 336, False),              # Rayo Óptico
    ('frames', 356, 406, False),              # Lanza Relámpago
    ('frames', 470, 540, False),              # Furia del Visor
    ('frames', 655, 712, False),              # Picado del Dragón: cráter
    ('clips/satelite', 0, 132, True),         # Bombardeo Orbital
    ('clips/ulti_javi', 0, 198, True),        # Despertar
    ('clips/ejercito', 0, 258, False),        # Ejército de Lanzas
    ('clips/cosmos', 0, 285, True),           # Ojo del Cosmos
    ('frames', 1191, 1308, False),            # cierre: logo y link
]


def ffmpeg():
    for p in (shutil.which('ffmpeg'), r'F:\ffmpeg-7.0-full_build\bin\ffmpeg.exe', r'F:\ffmpeg-6.1-full_build\bin\ffmpeg.exe'):
        if p and Path(p).exists():
            return p
    sys.exit('No encontré ffmpeg')


def armar():
    if OUTD.exists():
        shutil.rmtree(OUTD)
    OUTD.mkdir(parents=True)
    n = 0
    for carpeta, a, b, flash in SECUENCIA:
        src = T / carpeta
        for k in range(a, b):
            f = src / f'f{k:05d}.jpg'
            if not f.exists():
                print('falta', f)
                continue
            dst = OUTD / f'f{n:05d}.jpg'
            if flash and k - a < 4:
                im = Image.open(f).convert('RGB')
                im = Image.blend(im, Image.new('RGB', im.size, (255, 255, 255)), [0.85, 0.55, 0.3, 0.12][k - a])
                im.save(dst, quality=93)
            else:
                shutil.copyfile(f, dst)
            n += 1
    return n


def main():
    n = armar()
    dur = n / FPS
    ff = ffmpeg()
    fo = max(0.0, dur - 2.5)
    base = [ff, '-y', '-hide_banner', '-loglevel', 'error', '-framerate', str(FPS), '-i', str(OUTD / 'f%05d.jpg')]
    afil = f'[1:a]atrim=0:{dur:.2f},afade=t=in:d=0.4,afade=t=out:st={fo:.2f}:d=2.5,volume=0.95[a]'
    video = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-shortest']
    aud = ['-map', '[a]', '-c:a', 'aac', '-b:a', '192k']
    out = T / 'CalFight_trailer.mp4'
    subprocess.run(base + ['-i', str(MUSICA), '-filter_complex', afil, '-map', '0:v'] + aud + video + [str(out)], check=True)
    outv = T / 'CalFight_trailer_vertical.mp4'
    subprocess.run(base + ['-i', str(MUSICA), '-filter_complex', '[0:v]crop=608:1080:656:0,scale=1080:1920:flags=lanczos[v];' + afil, '-map', '[v]'] + aud + video + [str(outv)], check=True)
    print(f'Listo: {out} ({dur:.1f} s, {n} cuadros)')
    print(f'Vertical: {outv}')


if __name__ == '__main__':
    main()
