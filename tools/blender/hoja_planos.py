"""Arma una hoja con las fotos de `video_caida_libre.py planos:N`: python hoja_planos.py <carpeta> <salida.jpg> [columnas] [desde] [hasta]"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw

fs = sorted(Path(sys.argv[1]).glob("*.png"))
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 6
a, b = (float(x) for x in (sys.argv[4:6] if len(sys.argv) > 5 else (0, 99)))
fs = [f for f in fs if a <= float(f.name[:5]) < b]
W, H = Image.open(fs[0]).size
im = Image.new("RGB", (W * cols, H * ((len(fs) + cols - 1) // cols)))
for i, f in enumerate(fs):
    q = Image.open(f).convert("RGB")
    ImageDraw.Draw(q).text((5, 4), f.stem.replace("_Cam", " "), fill=(255, 255, 0), stroke_width=1, stroke_fill=(0, 0, 0))
    im.paste(q, (W * (i % cols), H * (i // cols)))
im.save(sys.argv[2], quality=85)
print("HOJA", sys.argv[2], im.size, len(fs))
