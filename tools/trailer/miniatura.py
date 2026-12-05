"""Miniaturas del tráiler (portada del video).

Uso:  python tools/trailer/miniatura.py
Usa trailer/portada.jpg (foto limpia sacada del juego con CINE.foto('portada', 50, 'trailer/portada.jpg'),
ver tools/trailer/director_cine.js) y genera en trailer/:
  miniatura_youtube.jpg   1280×720  (YouTube, itch.io, Discord)
  miniatura_vertical.jpg  1080×1920 (portada de TikTok / Shorts / Reels)
Diseño: la foto de Javicubito y Redbird frente al Cristal Aurora, el logo grande abajo y la etiqueta TRÁILER.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance

ROOT = Path(__file__).resolve().parents[2]
T = ROOT / 'trailer'
FOTO = T / 'portada.jpg'
LOGO = ROOT / 'assets' / 'calfight_logo.png'
FONT = 'C:/Windows/Fonts/seguibli.ttf'   # Segoe UI Black Italic
AMA = (255, 212, 0)


def cubrir(im, w, h, cx=.5, cy=.5, zoom=1.0):
    W, H = im.size
    s = max(w / W, h / H) * zoom
    im = im.resize((int(W * s), int(H * s)), Image.LANCZOS)
    x = int(min(max(cx * im.width - w / 2, 0), im.width - w))
    y = int(min(max(cy * im.height - h / 2, 0), im.height - h))
    return im.crop((x, y, x + w, y + h))


def degradado_abajo(w, h, desde, alpha):
    g = Image.new('L', (1, h), 0)
    for y in range(h):
        u = max(0.0, (y - desde) / max(1, h - desde))
        g.putpixel((0, y), int(alpha * u ** 1.4))
    return g.resize((w, h))


def logo_con_brillo(lw):
    logo = Image.open(LOGO).convert('RGBA')
    logo = logo.resize((lw, int(logo.height * lw / logo.width)), Image.LANCZOS)
    pad = 60
    capa = Image.new('RGBA', (logo.width + pad * 2, logo.height + pad * 2), (0, 0, 0, 0))
    sombra = Image.new('RGBA', capa.size, (0, 0, 0, 0))
    a = logo.split()[3]
    sombra.paste((56, 200, 255, 220), (pad, pad), a)
    capa.alpha_composite(sombra.filter(ImageFilter.GaussianBlur(22)))
    capa.alpha_composite(logo, (pad, pad))
    return capa


def etiqueta(img, x, y, txt, size):
    """etiqueta amarilla en diagonal con texto negro"""
    f = ImageFont.truetype(FONT, size)
    d = ImageDraw.Draw(img)
    l, t, r, b = d.textbbox((0, 0), txt, font=f)
    w, h = r - l + size * .9, b - t + size * .5
    d.polygon([(x + h * .3, y), (x + w + h * .3, y), (x + w, y + h), (x, y + h)], fill=AMA)
    d.text((x + w / 2 + h * .15, y + h / 2), txt, font=f, fill=(7, 8, 13), anchor='mm')


def preparar(foto):
    foto = ImageEnhance.Color(foto).enhance(1.18)
    return ImageEnhance.Contrast(foto).enhance(1.08)


def youtube():
    W, H = 1280, 720
    out = cubrir(preparar(Image.open(FOTO).convert('RGB')), W, H, cy=.45, zoom=1.0).convert('RGBA')
    oscuro = Image.new('RGBA', (W, H), (4, 8, 20, 255))
    out = Image.composite(oscuro, out, degradado_abajo(W, H, int(H * .72), 200))
    # sombra suave arriba a la izquierda para que resalte el logo
    sc = Image.new('L', (W, H), 0); ImageDraw.Draw(sc).ellipse((-260, -220, 560, 330), fill=150)
    out = Image.composite(oscuro, out, sc.filter(ImageFilter.GaussianBlur(70)))
    lg = logo_con_brillo(370)
    out.alpha_composite(lg, (-30, -48))
    etiqueta(out, 30, H - 92, 'TRÁILER OFICIAL', 44)
    f = ImageFont.truetype(FONT, 34)
    d = ImageDraw.Draw(out)
    d.text((W - 36, H - 40), 'GRATIS · NAVEGADOR', font=f, fill=(255, 255, 255), stroke_width=6, stroke_fill=(7, 8, 13), anchor='rs')
    out.convert('RGB').save(T / 'miniatura_youtube.jpg', quality=94)


def vertical():
    W, H = 1080, 1920
    foto = preparar(Image.open(FOTO).convert('RGB'))
    # fondo: la misma foto agrandada, desenfocada y oscurecida
    fondo = cubrir(foto, W, H, cy=.5).filter(ImageFilter.GaussianBlur(28))
    fondo = Image.blend(fondo, Image.new('RGB', (W, H), (4, 8, 20)), .55).convert('RGBA')
    # la foto entera (los dos personajes completos) en el centro, con un poco de zoom
    fw = W + 260; fh = int(foto.height * fw / foto.width)
    centro = foto.resize((fw, fh), Image.LANCZOS).crop(((fw - W) // 2, 0, (fw - W) // 2 + W, fh))
    y = 610
    m = degradado_abajo(W, fh, int(fh * .80), 255)                      # funde abajo
    arriba = Image.new('L', (1, fh), 0)
    for yy in range(fh): arriba.putpixel((0, yy), int(255 * max(0.0, 1 - yy / (fh * .12))))
    alpha = Image.new('L', (W, fh), 255)
    alpha = Image.composite(Image.new('L', (W, fh), 0), alpha, m)
    alpha = Image.composite(Image.new('L', (W, fh), 0), alpha, arriba.resize((W, fh)))
    c = centro.convert('RGBA'); c.putalpha(alpha)
    fondo.alpha_composite(c, (0, y))
    out = fondo
    lg = logo_con_brillo(860)
    out.alpha_composite(lg, ((W - lg.width) // 2, 70))
    etiqueta(out, (W - 470) // 2, y + fh - 40, 'TRÁILER OFICIAL', 58)
    d = ImageDraw.Draw(out)
    d.text((W // 2, H - 300), 'PELEAS ANIME 3D', font=ImageFont.truetype(FONT, 96), fill=(255, 255, 255), stroke_width=11, stroke_fill=(7, 8, 13), anchor='mm')
    d.text((W // 2, H - 195), 'GRATIS EN TU NAVEGADOR', font=ImageFont.truetype(FONT, 60), fill=AMA, stroke_width=9, stroke_fill=(7, 8, 13), anchor='mm')
    d.text((W // 2, H - 100), 'calfight.vercel.app', font=ImageFont.truetype(FONT, 48), fill=(207, 233, 255), stroke_width=7, stroke_fill=(7, 8, 13), anchor='mm')
    out.convert('RGB').save(T / 'miniatura_vertical.jpg', quality=94)


if __name__ == '__main__':
    youtube()
    vertical()
    print('Listo:', T / 'miniatura_youtube.jpg', 'y', T / 'miniatura_vertical.jpg')
