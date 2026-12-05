"""Imágenes para el canal de YouTube de CalFight.

Uso:  python tools/trailer/canal_youtube.py
Genera en trailer/:
  youtube_banner.jpg  2560×1440: lo importante va en la franja central de 1546×423 (lo único que se ve en el celular)
  youtube_icono.png   800×800:   el logo entero dentro del círculo de la foto de perfil
Usa trailer/portada.jpg (foto del juego) y assets/calfight_logo.png.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance

ROOT = Path(__file__).resolve().parents[2]
T = ROOT / 'trailer'
FOTO = T / 'portada.jpg'
LOGO = ROOT / 'assets' / 'calfight_logo.png'
FONT = 'C:/Windows/Fonts/seguibli.ttf'
AMA = (255, 212, 0)


def logo_con_brillo(lw, blur=22, col=(56, 200, 255, 220)):
    logo = Image.open(LOGO).convert('RGBA')
    logo = logo.resize((lw, int(logo.height * lw / logo.width)), Image.LANCZOS)
    pad = blur * 3
    capa = Image.new('RGBA', (logo.width + pad * 2, logo.height + pad * 2), (0, 0, 0, 0))
    sombra = Image.new('RGBA', capa.size, (0, 0, 0, 0))
    sombra.paste(col, (pad, pad), logo.split()[3])
    capa.alpha_composite(sombra.filter(ImageFilter.GaussianBlur(blur)))
    capa.alpha_composite(logo, (pad, pad))
    return capa, pad


def banner():
    W, H = 2560, 1440
    SX0, SY0, SX1, SY1 = (W - 1546) // 2, (H - 423) // 2, (W + 1546) // 2, (H + 423) // 2   # zona segura
    foto = Image.open(FOTO).convert('RGB')
    foto = ImageEnhance.Contrast(ImageEnhance.Color(foto).enhance(1.18)).enhance(1.06)
    # la foto se corre a la derecha para dejar lugar al logo a la izquierda
    s = 1.15
    fw, fh = int(foto.width * s), int(foto.height * s)
    f = foto.resize((fw, fh), Image.LANCZOS)
    mid = int(.52 * fw)                       # centro de los dos personajes en la foto
    ox, oy = 1640 - mid, (H - fh) // 2 + 30
    # fondo: la misma foto agrandada, desenfocada y oscurecida (cubre todo el banner, sin bordes duros)
    k = max(W / foto.width, H / foto.height) * 1.08
    bg = foto.resize((int(foto.width * k), int(foto.height * k)), Image.LANCZOS)
    bx, by = (bg.width - W) // 2, (bg.height - H) // 2
    bg = bg.crop((bx, by, bx + W, by + H)).filter(ImageFilter.GaussianBlur(34))
    out = Image.blend(bg, Image.new('RGB', (W, H), (6, 12, 30)), .5)
    # la foto nítida encima, con los bordes difuminados
    m = Image.new('L', (fw, fh), 0)
    ImageDraw.Draw(m).rectangle((90, 90, fw - 90, fh - 90), fill=255)
    out.paste(f, (ox, oy), m.filter(ImageFilter.GaussianBlur(70)))
    out = out.convert('RGBA')
    # degradé oscuro a la izquierda (detrás del logo) y en los bordes
    g = Image.new('L', (W, 1), 0)
    for x in range(W):
        u = 1 - min(1.0, max(0.0, (x - 300) / 900))
        g.putpixel((x, 0), int(235 * u ** 1.3))
    out = Image.composite(Image.new('RGBA', (W, H), (6, 12, 30, 255)), out, g.resize((W, H)))
    v = Image.new('L', (W, H), 0); ImageDraw.Draw(v).ellipse((-500, -350, W + 500, H + 350), fill=255)
    out = Image.composite(out, Image.new('RGBA', (W, H), (6, 12, 30, 255)), v.filter(ImageFilter.GaussianBlur(160)))
    # logo + textos dentro de la zona segura (izquierda)
    lg, pad = logo_con_brillo(380)
    lh = lg.height - pad * 2
    lx, ly = SX0 + 20 - pad, SY0 + 4 - pad
    out.alpha_composite(lg, (lx, ly))
    d = ImageDraw.Draw(out)
    ty = SY0 + 4 + lh + 30
    d.text((SX0 + 210, ty), 'PELEAS ANIME 3D · GRATIS', font=ImageFont.truetype(FONT, 40), fill=(255, 255, 255), stroke_width=7, stroke_fill=(7, 8, 13), anchor='mm')
    d.text((SX0 + 210, ty + 50), 'calfight.vercel.app', font=ImageFont.truetype(FONT, 36), fill=AMA, stroke_width=6, stroke_fill=(7, 8, 13), anchor='mm')
    out.convert('RGB').save(T / 'youtube_banner.jpg', quality=92)
    # vista de control con la zona segura marcada (no se sube)
    chk = out.convert('RGB').copy(); ImageDraw.Draw(chk).rectangle((SX0, SY0, SX1, SY1), outline=(255, 0, 0), width=6)
    chk.resize((1280, 720)).save(T / '_banner_zona_segura.jpg', quality=80)


def icono():
    S = 800
    fondo = Image.new('RGB', (S, S), (6, 12, 30))
    # degradé radial azul
    r = Image.new('L', (S, S), 0); ImageDraw.Draw(r).ellipse((-120, -40, S + 120, S + 200), fill=255)
    fondo = Image.composite(Image.new('RGB', (S, S), (24, 70, 150)), fondo, r.filter(ImageFilter.GaussianBlur(170)))
    out = fondo.convert('RGBA')
    lg, pad = logo_con_brillo(560, blur=18)
    lw, lh = lg.width - pad * 2, lg.height - pad * 2
    out.alpha_composite(lg, ((S - lw) // 2 - pad, (S - lh) // 2 - pad + 10))
    out.save(T / 'youtube_icono.png')


if __name__ == '__main__':
    banner()
    icono()
    print('Listo:', T / 'youtube_banner.jpg', 'y', T / 'youtube_icono.png')
