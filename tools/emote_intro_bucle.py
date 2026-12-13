# -*- coding: utf-8 -*-
"""Emote con INTRO + BUCLE hecho con dos películas de BBS (como Aura / Aura_parteloop).

Uso:  python tools/emote_intro_bucle.py <intro.dat | nombre> <bucle.dat | nombre> <carpeta del emote>
      p. ej.  python tools/emote_intro_bucle.py Aura Aura_parteloop aura

Convierte las dos películas con tools/bbs_a_clip.py (cuerpo + ojos + boca, con la interpolación exacta de BBS) y las une en un solo clip:
la intro suena una vez y después se repite solo el tramo del bucle (`loopFrom` en el clip; js/emotes.js lo entiende).
Guarda emotes/<carpeta>/animacion.json, actualiza `len` en emote.js, regenera js/emote_list.js y js/emote_clips.js y sube las versiones.
El emote tiene que existir antes (python tools/emote_rapido.py <intro> --nombre ...); este script solo reemplaza la animación."""
import json, os, re, subprocess, sys, tempfile

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BBS = 'F:/Modrinth app/profiles/bbs cml 3.0/saves/Calfigts/bbs/films/CalFight/Emotes'
PY = sys.executable


def dat(n): return n if n.lower().endswith('.dat') else os.path.join(BBS, n + '.dat')


def convertir(peli, modo, tmp):
    out = os.path.join(tmp, os.path.basename(peli) + '.json')
    r = subprocess.run([PY, os.path.join(RAIZ, 'tools', 'bbs_a_clip.py'), peli, out, modo], capture_output=True, text=True, encoding='utf-8', errors='replace')
    if not os.path.isfile(out): sys.exit('Falló la conversión de %s:\n%s%s' % (peli, r.stdout[-600:], r.stderr[-600:]))
    return json.load(open(out, encoding='utf-8'))


def main():
    if len(sys.argv) < 4: print(__doc__); sys.exit(1)
    intro_dat, bucle_dat, carpeta = dat(sys.argv[1]), dat(sys.argv[2]), sys.argv[3]
    dest = os.path.join(RAIZ, 'emotes', carpeta)
    if not os.path.isfile(os.path.join(dest, 'emote.js')): sys.exit('No existe emotes/%s/emote.js (crealo primero con emote_rapido.py)' % carpeta)
    with tempfile.TemporaryDirectory() as tmp:
        a = convertir(intro_dat, 'once', tmp); b = convertir(bucle_dat, 'loop', tmp)
    if a['channels'] != b['channels']: sys.exit('Las dos películas no usan los mismos canales')
    L = a['length']
    rows = list(a['samples']) + [[round(r[0] + L, 4)] + r[1:] for r in b['samples'][1:]]      # el primer cuadro del bucle repite el último de la intro
    clip = {k: v for k, v in a.items() if k not in ('samples', 'eyes', 'boca', 'length', 'loop')}
    clip.update(length=round(L + b['length'], 4), loop=True, loopFrom=round(L, 4), samples=rows)
    ea, eb = a.get('eyes') or {}, b.get('eyes') or {}
    eyes = {}
    for k in sorted(set(ea) | set(eb)):
        r = list(ea.get(k, []))
        # en el bucle un hueso sin pista vuelve a la pose neutra (0, 0, escala 1), igual que en BBS
        rb = eb.get(k) or [[0.0, 0.0, 0.0, 1.0]]
        for x in rb: r.append([round(x[0] + L, 4)] + x[1:])
        eyes[k] = r
    if eyes: clip['eyes'] = eyes
    bo = list(a.get('boca') or []) + [[round(x[0] + L, 4)] + x[1:] for x in (b.get('boca') or [])]
    if bo: clip['boca'] = bo
    json.dump(clip, open(os.path.join(dest, 'animacion.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    ej = os.path.join(dest, 'emote.js'); js = open(ej, encoding='utf-8').read()
    js = re.sub(r'(\blen\s*:\s*)[\d.]+', lambda m: m.group(1) + str(clip['length']), js, count=1)
    open(ej, 'w', encoding='utf-8').write(js)
    subprocess.run([PY, os.path.join(RAIZ, 'tools', 'actualizar_emotes.py')], check=True, capture_output=True)
    def sube(m): return m.group(1) + str(int(m.group(2)) + 1)
    idx = os.path.join(RAIZ, 'index.html'); h = open(idx, encoding='utf-8').read()
    h = re.sub(r'(js/emote_list\.js\?v=(?:\d+\.)?)(\d+)', sube, h); h = re.sub(r'(js/emotes\.js\?v=(?:\d+\.)?)(\d+)', sube, h)
    open(idx, 'w', encoding='utf-8').write(h)
    em = os.path.join(RAIZ, 'js', 'emotes.js'); e = open(em, encoding='utf-8').read()
    open(em, 'w', encoding='utf-8').write(re.sub(r'(js/emote_clips\.js\?v=)(\d+)', sube, e))
    print('OK emotes/%s: %.2f s (intro %.2f + bucle %.2f) · %d cuadros · ojos: %d huesos' % (carpeta, clip['length'], L, b['length'], len(rows), len(eyes)))


main()
