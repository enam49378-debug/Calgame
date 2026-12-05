"""Monta el tráiler de gameplay: trailer/frames/f00000.jpg ... -> trailer/CalFight_gameplay.mp4

Uso:  python tools/trailer/montar.py [musica/pelea1.mp3]
- 30 FPS, H.264 (yuv420p, sirve para YouTube, TikTok, Discord y WhatsApp)
- música original de CalFight con entrada y salida suaves, recortada al largo del video
- además genera una versión vertical 9:16 (1080×1920) para TikTok / Shorts, centrada en la pelea
"""
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
FR = ROOT / 'trailer' / ('montaje' if (ROOT / 'trailer' / 'montaje').exists() else 'frames')   # montaje: cuadros elegidos y renumerados
OUT = ROOT / 'trailer' / 'CalFight_gameplay.mp4'
OUT_V = ROOT / 'trailer' / 'CalFight_gameplay_vertical.mp4'
MUSICA = ROOT / (sys.argv[1] if len(sys.argv) > 1 else 'musica/pelea1.mp3')
FPS = 30


def ffmpeg():
    for p in (shutil.which('ffmpeg'), r'F:\ffmpeg-7.0-full_build\bin\ffmpeg.exe', r'F:\ffmpeg-6.1-full_build\bin\ffmpeg.exe'):
        if p and Path(p).exists():
            return p
    sys.exit('No encontré ffmpeg')


def main():
    n = len(list(FR.glob('f*.jpg')))
    if not n:
        sys.exit('No hay cuadros en ' + str(FR))
    dur = n / FPS
    ff = ffmpeg()
    fade_out = max(0.0, dur - 2.2)
    base = [ff, '-y', '-hide_banner', '-loglevel', 'error', '-framerate', str(FPS), '-i', str(FR / 'f%05d.jpg')]
    audio = []
    if MUSICA.exists():
        audio = ['-i', str(MUSICA), '-filter_complex', f'[1:a]atrim=0:{dur:.2f},afade=t=in:d=0.6,afade=t=out:st={fade_out:.2f}:d=2.2,volume=0.9[a]',
                 '-map', '0:v', '-map', '[a]', '-c:a', 'aac', '-b:a', '192k']
    else:
        print('Aviso: no encontré la música', MUSICA, '- el video queda sin sonido')
    video = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-shortest']
    subprocess.run(base + audio + video + [str(OUT)], check=True)
    # vertical 9:16: recorte central de 608×1080 escalado a 1080×1920
    vf = ['-vf', 'crop=608:1080:656:0,scale=1080:1920:flags=lanczos']
    if audio:
        subprocess.run(base + ['-i', str(MUSICA), '-filter_complex', f'[0:v]crop=608:1080:656:0,scale=1080:1920:flags=lanczos[v];[1:a]atrim=0:{dur:.2f},afade=t=in:d=0.6,afade=t=out:st={fade_out:.2f}:d=2.2,volume=0.9[a]',
                            '-map', '[v]', '-map', '[a]', '-c:a', 'aac', '-b:a', '192k'] + video + [str(OUT_V)], check=True)
    else:
        subprocess.run(base + vf + video + [str(OUT_V)], check=True)
    print(f'Listo: {OUT} ({dur:.1f} s, {n} cuadros)')
    print(f'Vertical: {OUT_V}')


if __name__ == '__main__':
    main()
