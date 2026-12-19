"""Revisa películas de BBS (.dat) antes de pasarlas al juego: qué interpolaciones usan, si alguna es desconocida,
y qué pistas NO llegan al clip (bbs_a_clip.py solo lee pose*, transform* y los ojos).

Uso:  python tools/bbs_revisar.py                      todas las películas de CalFight (sin las copias de respaldo `_nombre/`)
      python tools/bbs_revisar.py <carpeta|pelicula.dat> [...]
      ... --todas    también las carpetas fuera de CalFight/
"""
import collections, glob, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bbsparse import load
import bbs_interp as BI

FILMS = r'F:/Modrinth app/profiles/bbs cml 3.0/saves/Calfigts/bbs/films'
LEE = ('pose', 'transform')                          # prefijos de pista que se convierten (con o sin '0/', '1/'... de la escena)


def peliculas(args):
    rutas = [a for a in args if not a.startswith('--')]
    if not rutas: rutas = [FILMS if '--todas' in args else os.path.join(FILMS, 'CalFight')]
    for r in rutas:
        if r.endswith('.dat'): yield r; continue
        for f in sorted(glob.glob(os.path.join(r, '**', '*.dat'), recursive=True)):
            if '/_' not in f.replace('\\', '/'): yield f


def revisar(f):
    usos = collections.Counter(); raras = set(); ignoradas = set(); args = 0
    film = load(f)[0]

    def kfs_de(o):
        if isinstance(o, dict):
            if 'tick' in o and 'interp' in o:
                yield o
            for v in o.values(): yield from kfs_de(v)
        elif isinstance(o, list):
            for v in o: yield from kfs_de(v)
    for kf in kfs_de(film):
        nombre, A = BI.norm(kf['interp'])
        usos[nombre] += 1
        if not BI.conocida(kf['interp']): raras.add(str(kf['interp']))
        if any(A): args += 1
    for rp in film.get('replays') or []:
        for p, prop in (rp.get('properties') or {}).items():
            base = p.split('/')[-1]
            if (prop or {}).get('keyframes') and not base.startswith(LEE): ignoradas.add(p)
    return usos, raras, ignoradas, args


def main():
    tot = collections.Counter(); n = 0; problemas = 0
    for f in peliculas(sys.argv[1:]):
        try: usos, raras, ign, args = revisar(f)
        except Exception as e:
            print('ERROR', os.path.relpath(f, FILMS), e); problemas += 1; continue
        n += 1; tot.update(usos)
        notas = []
        if raras: notas.append('interpolación desconocida (BBS la toma como linear): ' + ', '.join(sorted(raras)))
        if ign: notas.append('pistas que no pasan al clip: ' + ', '.join(sorted(ign)))
        if args: notas.append(f'{args} cuadros con argumentos de curva (se respetan)')
        if notas:
            print(os.path.relpath(f, FILMS)); [print('   ', x) for x in notas]
            problemas += bool(raras)
    print(f'\n{n} películas. Interpolaciones usadas: ' + ', '.join(f'{k} {v}' for k, v in tot.most_common()))
    print('Todas exactas al mod.' if not problemas else f'{problemas} con problemas.')


if __name__ == '__main__':
    main()
