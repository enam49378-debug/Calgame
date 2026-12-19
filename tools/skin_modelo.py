# -*- coding: utf-8 -*-
"""Pasa un .bbmodel de cuerpo entero a una SKIN DEL JUEGO con modelo (estilo Fortnite: no es un personaje, es un aspecto
que se pone sobre cualquier peleador y usa todas sus animaciones).

Uso:  python tools/skin_modelo.py <modelo.bbmodel> <id> "<Nombre>" [--oculta]
      --oculta: no sale en la lista de skins (modelos que solo usa el código, como Chara en la ulti de Rocket)

- Copia el .bbmodel y su textura a skins_juego/<id>/ (modelo.bbmodel y textura.png).
- Escribe/actualiza la entrada <id> en js/graficos/skins_modelo.js (window.CF_SKINS_MODELO).

El modelo debe tener los huesos de siempre: head, body (con torso dentro), right_arm, left_arm, right_leg, left_leg.
Cada pieza se cuelga del hueso del juego que le toca (head, torso, armR, armL, legR, legL), así que cualquier animación
del juego la mueve igual que al cuerpo normal. Los sub-huesos (antebrazo, falda, pelo...) se "hornean" con su rotación:
no se animan aparte. Se hornean también las rotaciones de los cubos y de los grupos.
Ejes: Blockbench mira a -Z y el juego a +Z → (x, y, z) → (-x, y, -z) relativo al pivote (giro de 180°, no espeja).
"""
import base64
import json
import math
import re
import shutil
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / 'js' / 'graficos' / 'skins_modelo.js'

# hueso del .bbmodel → parte del juego. Pivote de la parte del juego en coordenadas de Blockbench (px), brazo normal de 4 px.
PARTES = {'head': 'head', 'torso': 'torso', 'right_arm': 'armR', 'left_arm': 'armL', 'right_leg': 'legR', 'left_leg': 'legL'}
# sub-huesos que quedan como piezas aparte (con su pivote) para la física y la cara; el resto se hornea en su parte.
# Además de esta lista, se detectan SOLOS por el nombre (MOVIBLE_RE): pelo, flequillo, falda, moño, cola, capa, bufanda,
# corbata, colgante, orejas y todas las piezas de la cara. Así un modelo nuevo no necesita tocar nada.
MOVIBLE_RE = re.compile(r'^(hair_back|hair_side|hair_tail|ponytail|braid|trenza|bangs?_rig|skirt_(front|back|right|left)|ribbon|bow|'
                        r'tail|cola|cape|capa|scarf|bufanda|necktie|corbata|.*locket|pendant|colgante|ear_|oreja|'
                        r'eye_(right|left)_rig|eyelid_|pupil_rig_|eyebrow_|mouth_rig|glasses)')
CARA_RE = re.compile(r'^(eye_|eyelid_|pupil_|eyebrow_|mouth_)')   # las de la cara pueden ir una dentro de otra
MOVIBLES = {'hair_back_rig', 'hair_side_right', 'hair_side_left', 'bangs_rig', 'skirt_front', 'skirt_back', 'skirt_right', 'skirt_left',
            'ribbon_bow', 'bow_tail_right', 'bow_tail_left', 'eye_right_rig', 'eye_left_rig', 'eyelid_upper_right', 'eyelid_upper_left',
            'eyelid_lower_right', 'eyelid_lower_left', 'pupil_rig_right', 'pupil_rig_left', 'eyebrow_right', 'eyebrow_left', 'mouth_rig', 'glasses'}
PIVOTE = {'head': (0, 24, 0), 'torso': (0, 12, 0), 'armR': (6, 22, 0), 'armL': (-6, 22, 0), 'legR': (2, 12, 0), 'legL': (-2, 12, 0)}


def esquinas(f, t, cara):
    """4 esquinas (arriba-izq, arriba-der, abajo-izq, abajo-der) vistas desde afuera, en el espacio de Blockbench."""
    x0, y0, z0 = f; x1, y1, z1 = t
    return {
        'north': [(x1, y1, z0), (x0, y1, z0), (x1, y0, z0), (x0, y0, z0)],
        'south': [(x0, y1, z1), (x1, y1, z1), (x0, y0, z1), (x1, y0, z1)],
        'east':  [(x1, y1, z1), (x1, y1, z0), (x1, y0, z1), (x1, y0, z0)],
        'west':  [(x0, y1, z0), (x0, y1, z1), (x0, y0, z0), (x0, y0, z1)],
        'up':    [(x0, y1, z0), (x1, y1, z0), (x0, y1, z1), (x1, y1, z1)],
        'down':  [(x0, y0, z1), (x1, y0, z1), (x0, y0, z0), (x1, y0, z0)],
    }[cara]


def girar(p, rot, org):
    """Rotación de Blockbench (grados, orden ZYX como THREE.Euler 'ZYX': primero X, luego Y, luego Z) alrededor de org."""
    if not rot or not any(abs(a) > 1e-9 for a in rot): return p
    x, y, z = p[0] - org[0], p[1] - org[1], p[2] - org[2]
    rx, ry, rz = (math.radians(a) for a in rot)
    c, s = math.cos(rx), math.sin(rx); y, z = y * c - z * s, y * s + z * c
    c, s = math.cos(ry), math.sin(ry); x, z = x * c + z * s, -x * s + z * c
    c, s = math.cos(rz), math.sin(rz); x, y = x * c - y * s, x * s + y * c
    return (x + org[0], y + org[1], z + org[2])


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    src, sid, nombre = Path(args[0]), args[1], args[2]
    oculta = '--oculta' in sys.argv
    d = json.load(open(src, encoding='utf-8'))
    tex = d['textures'][0]; TW, TH = tex.get('uv_width', tex['width']), tex.get('uv_height', tex['height'])
    G = {g['uuid']: g for g in d.get('groups', [])}
    E = {e['uuid']: e for e in d['elements']}

    carpeta = RAIZ / 'skins_juego' / sid; carpeta.mkdir(parents=True, exist_ok=True)
    if src.resolve() != (carpeta / 'modelo.bbmodel').resolve(): shutil.copyfile(src, carpeta / 'modelo.bbmodel')
    fuente = tex.get('source', '')
    if fuente.startswith('data:image/png;base64,'):
        (carpeta / 'textura.png').write_bytes(base64.b64decode(fuente.split(',', 1)[1]))
    elif not (carpeta / 'textura.png').exists():
        sys.exit('La textura no viene dentro del .bbmodel: poné skins_juego/%s/textura.png a mano' % sid)

    partes = {p: {'cuerpo': [], 'uvc': [], 'det': [], 'uvd': [], 'subs': []} for p in PIVOTE}
    usados = set()

    def caras_de(e, cadena, parte, sub):
        """cadena: grupos desde el más interno al hueso de la parte (sus rotaciones se aplican en ese orden)."""
        if e.get('visibility') is False: return
        inf = e.get('inflate', 0) or 0
        f = [e['from'][i] - inf for i in range(3)]; t = [e['to'][i] + inf for i in range(3)]
        tam = min(t[i] - f[i] for i in range(3))
        piv, dst = (sub['_w'], sub) if sub else (PIVOTE[parte], partes[parte])
        # piezas grandes llevan contorno; las finitas (pestañas, cejas, moño) no, porque el contorno las engorda
        k_p, k_u = ('cuerpo', 'uvc') if tam >= .9 else ('det', 'uvd')
        for cara, info in e['faces'].items():
            if info.get('texture') is None or not info.get('uv'): continue
            u0, v0, u1, v1 = info['uv']
            if abs(u1 - u0) < 1e-9 and abs(v1 - v0) < 1e-9: continue
            uv = [(u0, v0), (u1, v0), (u0, v1), (u1, v1)]
            giro = int(info.get('rotation', 0) or 0) // 90 % 4
            for _ in range(giro): uv = [uv[2], uv[0], uv[3], uv[1]]
            pts = []
            for q in esquinas(f, t, cara):
                q = girar(q, e.get('rotation'), e.get('origin', [0, 0, 0]))
                for g in cadena: q = girar(q, g.get('rotation'), g.get('origin', [0, 0, 0]))
                pts += [round(-(q[0] - piv[0]), 4), round(q[1] - piv[1], 4), round(-(q[2] - piv[2]), 4)]
            dst[k_p] += pts
            dst[k_u] += [c for (a, b) in uv for c in (round(a / TW, 5), round(1 - b / TH, 5))]

    def recorrer(nodo, parte, cadena, sub=None):
        g = G[nodo['uuid']]; nom = g.get('name')
        if nom in PARTES: parte, cadena, sub = PARTES[nom], [g], None; usados.add(nom)
        elif parte:
            # una pieza de física dentro de otra se hornea en la de afuera (la corbata entera se mueve junta); las de la cara no
            if nom in MOVIBLES or (MOVIBLE_RE.match(nom) and (sub is None or CARA_RE.match(nom))):   # pivote en el mundo de Blockbench, con los giros de los grupos de arriba
                w = tuple(g.get('origin', [0, 0, 0]))
                for q in cadena: w = girar(w, q.get('rotation'), q.get('origin', [0, 0, 0]))
                pv = PIVOTE[parte]
                sub = {'n': nom, 'piv': [round(-(w[0] - pv[0]), 4), round(w[1] - pv[1], 4), round(-(w[2] - pv[2]), 4)],
                       'cuerpo': [], 'uvc': [], 'det': [], 'uvd': [], '_w': w}
                partes[parte]['subs'].append(sub)
            cadena = [g] + cadena
        for k in nodo.get('children', []):
            if isinstance(k, dict): recorrer(k, parte, cadena, sub)
            elif k in E:
                if parte: caras_de(E[k], cadena, parte, sub)
                else: print('AVISO: cubo fuera de las partes (no se usa):', E[k].get('name'))

    for n in d['outliner']:
        if isinstance(n, dict): recorrer(n, None, [])
    falta = [k for k in PARTES if k not in usados]
    if falta: sys.exit('Al modelo le faltan huesos: ' + ', '.join(falta))

    for p in partes.values():
        for sb in p['subs']: sb.pop('_w', None)
    datos = {'n': nombre, 'tex': 'skins_juego/%s/textura.png' % sid, 'partes': partes}
    if oculta: datos['oculta'] = True
    txt = SALIDA.read_text(encoding='utf-8') if SALIDA.exists() else ''
    m = re.search(r'window\.CF_SKINS_MODELO = (\{.*\});', txt, re.S)
    todas = json.loads(m.group(1)) if m else {}
    todas[sid] = datos
    SALIDA.write_text('// GENERADO por tools/skin_modelo.py · NO editar a mano\n'
                      '// Skins del juego con modelo propio (estilo Fortnite): las monta js/graficos/materiales_peleador.js\n'
                      'window.CF_SKINS_MODELO = ' + json.dumps(todas, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    caras = sum(len(p['cuerpo']) + len(p['det']) + sum(len(b['cuerpo']) + len(b['det']) for b in p['subs']) for p in partes.values()) // 12
    piezas = [b['n'] for p in partes.values() for b in p['subs']]
    print('OK skin "%s" (%s): %d caras -> %s' % (sid, nombre, caras, SALIDA.relative_to(RAIZ)))
    print('   piezas sueltas (física/cara):', ', '.join(piezas) or '(ninguna)')
    # sube solo la versión de skins_modelo.js en index.html (así el navegador no usa la vieja)
    idx = RAIZ / 'index.html'; h = idx.read_text(encoding='utf-8')
    h2 = re.sub(r'skins_modelo\.js\?v=(\d+)', lambda m: 'skins_modelo.js?v=%d' % (int(m.group(1)) + 1), h, count=1)
    if h2 != h: idx.write_text(h2, encoding='utf-8'); print('   index.html: versión de skins_modelo.js subida')


if __name__ == '__main__':
    main()
