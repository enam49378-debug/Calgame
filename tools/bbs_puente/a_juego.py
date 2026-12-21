"""Devuelve al juego las películas de CalFight que arreglaste en BBS (las creadas con a_bbs.py).

Uso (desde la carpeta del juego):
  python tools/bbs_puente/a_juego.py --cambiadas                 todas las películas que tocaste en BBS desde que se crearon
  python tools/bbs_puente/a_juego.py "Javi/Habilidades/Torbellino/habilidad_3_finisher"   una película (ruta dentro de CalFight/)
  ... --sin-suelo        no ajustar el cuerpo al suelo (bbs_a_clip.py lo hace por defecto)
  ... --probar           solo dice qué haría, sin cambiar nada

Cada película sabe de qué clip salió (lo guarda en su descripción). El actor 1 vuelve al clip del atacante y, si la
película tiene víctima, el actor 2 vuelve a <anim>_victima.json. La conversión la hace tools/bbs_a_clip.py, la de siempre.
Antes de reemplazar un clip se guarda una copia en tools/bbs_puente/respaldos/. Lo que el clip tenía aparte de la animación
(customGait, fullJump...) se conserva.

Después, como siempre: python tools/actualizar_personajes.py  (o actualizar_emotes.py para los emotes).
"""
import json
import os
import shutil
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bbsdata  # noqa: E402
from a_bbs import JUEGO, MANIFIESTO, MARCA, PELICULAS  # noqa: E402

CONVERSOR = os.path.join(JUEGO, 'tools', 'bbs_a_clip.py')
RESPALDOS = os.path.join(HERE, 'respaldos')
TMP = os.path.join(HERE, '_tmp')
ANIM = ('length', 'loop', 'contacts', 'channels', 'samples', 'eyes')


def cambiadas(manifiesto):
    out = []
    for rel, info in manifiesto.items():
        p = os.path.join(os.path.dirname(PELICULAS), rel + '.dat')
        if os.path.isfile(p) and os.path.getmtime(p) > info['mtime'] + 1:
            out.append(rel)
    return out


def devolver(rel, sin_suelo, probar):
    path = os.path.join(os.path.dirname(PELICULAS), rel + '.dat')
    root, _ = bbsdata.read(path)
    desc = root.v.get('description')
    partes = desc.v.split('|') if desc is not None else []
    if len(partes) != 4 or partes[0] != MARCA:
        return ['%s: no la creó a_bbs.py (no sé a qué clip volver)' % rel]
    _, atk, vic, modo = partes
    n_actores = len(root.v['replays'].v)
    hechos = []
    for i, clip_rel in enumerate([atk, vic]):
        if not clip_rel:
            continue
        if i >= n_actores:
            hechos.append('%s: la película ya no tiene el actor %d, no se toca %s' % (rel, i + 1, clip_rel))
            continue
        destino = os.path.join(JUEGO, clip_rel)
        if probar:
            hechos.append('%s (actor %d) -> %s' % (rel, i + 1, clip_rel))
            continue
        os.makedirs(TMP, exist_ok=True)
        tmp = os.path.join(TMP, 'clip.json')
        cmd = [sys.executable, CONVERSOR, path, tmp, modo, 'replay=%d' % i] + (['--sin-suelo'] if sin_suelo else [])
        res = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8', errors='replace', cwd=JUEGO)
        if res.returncode != 0 or not os.path.isfile(tmp):
            hechos.append('%s: falló la conversión del actor %d:\n%s' % (rel, i + 1, (res.stderr or res.stdout)[-800:]))
            continue
        nuevo = json.load(open(tmp, encoding='utf-8'))
        viejo = json.load(open(destino, encoding='utf-8')) if os.path.isfile(destino) else {}
        if viejo:
            copia = os.path.join(RESPALDOS, clip_rel.replace('/', os.sep)[:-5] + time.strftime('.%Y%m%d_%H%M%S') + '.json')
            os.makedirs(os.path.dirname(copia), exist_ok=True)
            shutil.copyfile(destino, copia)
        final = {k: v for k, v in viejo.items() if k not in ANIM}
        final.update(nuevo)
        if viejo.get('vivo'):                      # el clip tenía vida (tools/emote_vida.py): se vuelve a aplicar sobre la conversión limpia
            sys.path.insert(0, os.path.join(JUEGO, 'tools')); import emote_vida
            final = emote_vida.aplicar(final, viejo['vivo'])
        json.dump(final, open(destino, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        os.remove(tmp)
        hechos.append('%s (actor %d) -> %s  (%.2f s)' % (rel, i + 1, clip_rel, nuevo['length']))
    return hechos


def main():
    args = sys.argv[1:]
    sin_suelo = '--sin-suelo' in args
    probar = '--probar' in args
    manifiesto = json.load(open(MANIFIESTO, encoding='utf-8')) if os.path.isfile(MANIFIESTO) else {}
    pedidas = [a.replace('\\', '/').removesuffix('.dat') for a in args if not a.startswith('--')]
    pedidas = [p if p.startswith('CalFight/') else 'CalFight/' + p for p in pedidas]
    if '--cambiadas' in args:
        pedidas += cambiadas(manifiesto)
    if not pedidas:
        print(__doc__.strip())
        return
    for rel in pedidas:
        for linea in devolver(rel, sin_suelo, probar):
            print(linea)
        if not probar and rel in manifiesto:
            manifiesto[rel]['mtime'] = os.path.getmtime(os.path.join(os.path.dirname(PELICULAS), rel + '.dat'))
    if not probar:
        json.dump(manifiesto, open(MANIFIESTO, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print('Listo. Ahora: python tools/actualizar_personajes.py (o actualizar_emotes.py para emotes)')


if __name__ == '__main__':
    main()
