# -*- coding: utf-8 -*-
"""Pasa la CABEZA ENTERA de un .bbmodel de personaje (boca con bisagra, dientes, lengua, pelo...) al juego.

Uso:  python tools/cabeza_bbs.py <modelo.bbmodel> <id_personaje>

Escribe o actualiza la entrada <id> de js/graficos/cabezas_bbs.js (window.CF_CABEZAS). El juego, al armar a ese
personaje con su skin, esconde la cabeza de caja normal y pone estas piezas colgando del mismo hueso `head`.
Cada grupo del .bbmodel bajo `head` queda como un grupo del juego con su pivote, así se pueden animar
(la boca abre girando el grupo 'Top Head' o 'Mouth').

La textura es la skin del personaje (la misma de siempre), así que las UV del .bbmodel deben ser de 64x64.
Ejes: BBS mira a -Z y el juego a +Z → posición (x, y, z) → (-x, y, -z) (es un giro de 180°, no espeja).
"""
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / 'js' / 'graficos' / 'cabezas_bbs.js'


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


def main():
    src, cid = sys.argv[1], sys.argv[2]
    d = json.load(open(src, encoding='utf-8'))
    tex = d['textures'][0]; TW, TH = tex.get('uv_width', tex['width']), tex.get('uv_height', tex['height'])
    G = {g['uuid']: g for g in d.get('groups', [])}
    E = {e['uuid']: e for e in d['elements']}

    def buscar(nodos, nombre):
        for c in nodos:
            if isinstance(c, dict):
                if G.get(c['uuid'], {}).get('name') == nombre: return c
                r = buscar(c.get('children', []), nombre)
                if r: return r
        return None
    cab = buscar(d['outliner'], 'head')
    if not cab: sys.exit('El modelo no tiene grupo "head"')
    piv_cab = G[cab['uuid']]['origin']
    grupos = []

    def juego(p, piv):   # punto de Blockbench → juego, relativo al pivote del grupo (px)
        return [round(-(p[0] - piv[0]), 4), round(p[1] - piv[1], 4), round(-(p[2] - piv[2]), 4)]

    def armar(nodo, padre, piv_padre):
        g = G[nodo['uuid']]; piv = g.get('origin', [0, 0, 0])
        if any(abs(a) > 1e-6 for a in g.get('rotation', [0, 0, 0])): print('AVISO: el grupo', g['name'], 'tiene rotación (no se usa)')
        caras_p, caras_u = [], []   # cuerpo (opaco, con contorno) y capas infladas (pelo, aretes: recorte)
        for k in nodo.get('children', []):
            if not isinstance(k, str) or k not in E: continue
            e = E[k]
            if e.get('visibility') is False: continue
            if any(abs(a) > 1e-6 for a in (e.get('rotation') or [0, 0, 0])): print('AVISO: el cubo', e['name'], 'tiene rotación (no se usa)')
            inf = e.get('inflate', 0) or 0
            f = [e['from'][i] - inf for i in range(3)]; t = [e['to'][i] + inf for i in range(3)]
            for cara, info in e['faces'].items():
                if info.get('texture') is None or not info.get('uv'): continue
                u0, v0, u1, v1 = info['uv']
                uv = [(u0, v0), (u1, v0), (u0, v1), (u1, v1)]
                giro = int(info.get('rotation', 0) or 0) // 90 % 4
                for _ in range(giro): uv = [uv[2], uv[0], uv[3], uv[1]]
                p = [c for q in esquinas(f, t, cara) for c in juego(q, piv)]
                u = [c for (a, b) in uv for c in (round(a / TW, 5), round(1 - b / TH, 5))]
                if inf <= 0: caras_p.append((p, u))
                else: caras_u.append((p, u))
        grupos.append({'n': g['name'], 'padre': padre, 'piv': juego(piv, piv_padre),
                       'cuerpo': [x for c in caras_p for x in c[0]], 'uvc': [x for c in caras_p for x in c[1]],
                       'capa': [x for c in caras_u for x in c[0]], 'uvk': [x for c in caras_u for x in c[1]]})
        for k in nodo.get('children', []):
            if isinstance(k, dict): armar(k, g['name'], piv)

    armar(cab, None, piv_cab)
    grupos[0]['piv'] = [0, 0, 0]
    datos = {'grupos': grupos, 'boca': next((n for n in ('Top Head', 'Mouth') if any(g['n'] == n for g in grupos)), None)}

    txt = SALIDA.read_text(encoding='utf-8') if SALIDA.exists() else ''
    m = re.search(r'window\.CF_CABEZAS = (\{.*\});', txt, re.S)
    todas = json.loads(m.group(1)) if m else {}
    todas[cid] = datos
    SALIDA.write_text('// GENERADO por tools/cabeza_bbs.py · NO editar a mano\n'
                      '// Cabezas enteras de .bbmodel (boca, dientes, lengua, pelo): las monta js/graficos/materiales_peleador.js\n'
                      'window.CF_CABEZAS = ' + json.dumps(todas, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    print('OK cabeza de "%s": %d grupos (%s) · boca: %s -> %s' % (cid, len(grupos), ', '.join(g['n'] for g in grupos), datos['boca'], SALIDA.relative_to(RAIZ)))


if __name__ == '__main__':
    main()
