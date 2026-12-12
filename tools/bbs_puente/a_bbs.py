"""Pasa las animaciones de CalFight a películas de BBS, en el mundo Calfigts, ordenadas como en el juego.

Uso (desde la carpeta del juego):
  python tools/bbs_puente/a_bbs.py                  todo (emotes y todos los personajes)
  python tools/bbs_puente/a_bbs.py javi gato        solo esos personajes
  python tools/bbs_puente/a_bbs.py emotes           solo los emotes
  python tools/bbs_puente/a_bbs.py --forzar ...     reescribe también las películas que ya existen (¡pierdes lo editado en BBS!)
  python tools/bbs_puente/a_bbs.py --exacto ...     más keyframes, casi idéntico al clip (~0.3° en vez de ~1°)

Carpetas en BBS (películas del mundo, carpeta CalFight/):
  Emotes/<emote>
  <Personaje>/General/<anim>            personajes/<id>/Animation
  <Personaje>/Ataques basicos/<anim>    personajes/<id>/Ataques basicos/Animation
  <Personaje>/Habilidades/<hab>/<anim>  personajes/<id>/Skills/Animation/<hab>
  <Personaje>/Ulti/<anim>               personajes/<id>/Skills/Ulti/Animation

Una animación con víctima (<anim>.json + <anim>_victima.json) es UNA película con dos actores: el atacante y, enfrente,
la víctima (a VICTIMA_DISTANCIA bloques, mirándolo). Cada actor es el rig Rigs/alex_A&S con la skin del personaje
(personajes/<id>/skin.png, copiada a los assets de BBS como CalFight/skins/<id>.png).

Las películas que ya existen NO se tocan (pueden tener tus arreglos), salvo con --forzar.
Para devolver una película arreglada al juego: tools/bbs_puente/a_juego.py
"""
import copy
import json
import math
import os
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bbsdata  # noqa: E402
from bbsdata import B, D, F, I, L, M, S  # noqa: E402
import conversion  # noqa: E402
from conversion import ORDER, clip_to_keys  # noqa: E402

JUEGO = os.path.abspath(os.path.join(HERE, '..', '..'))
PERFIL = 'F:/Modrinth app/profiles/bbs cml 3.0'
MUNDO = PERFIL + '/saves/Calfigts'
PELICULAS = MUNDO + '/bbs/films/CalFight'
ASSETS = PERFIL + '/config/bbs/assets'
MANIFIESTO = os.path.join(HERE, 'exportado.json')
PLANTILLA = os.path.join(HERE, 'plantilla.dat')
VICTIMA_DISTANCIA = 1.5
VICTIMA_SKIN = 'gato'          # skin de la víctima (otra si el atacante es este)
VICTIMA_SKIN_2 = 'javi'
SUFIJO_VICTIMA = '_victima'
MARCA = 'calfight'


def nombre_personaje(pid):
    return pid[:1].upper() + pid[1:]


def fuentes(filtro):
    """[(carpeta de la película, nombre, clip atacante, clip víctima o None, id del personaje o None)]"""
    out = []
    quiere = lambda k: not filtro or k in filtro
    if quiere('emotes'):
        base = os.path.join(JUEGO, 'emotes')
        for e in sorted(os.listdir(base)):
            p = os.path.join(base, e, 'animacion.json')
            if os.path.isfile(p):
                out.append(('Emotes', e, p, None, None))
    base = os.path.join(JUEGO, 'personajes')
    for pid in sorted(os.listdir(base)):
        raiz = os.path.join(base, pid)
        if not os.path.isdir(raiz) or pid.startswith('_') or not quiere(pid):
            continue
        nom = nombre_personaje(pid)
        grupos = [('General', os.path.join(raiz, 'Animation')),
                  ('Ataques basicos', os.path.join(raiz, 'Ataques basicos', 'Animation')),
                  ('Ulti', os.path.join(raiz, 'Skills', 'Ulti', 'Animation'))]
        hab = os.path.join(raiz, 'Skills', 'Animation')
        if os.path.isdir(hab):
            grupos += [('Habilidades/' + h, os.path.join(hab, h)) for h in sorted(os.listdir(hab)) if os.path.isdir(os.path.join(hab, h))]
        for carpeta, d in grupos:
            if not os.path.isdir(d):
                continue
            nombres = {f[:-5] for f in os.listdir(d) if f.endswith('.json')}
            for n in sorted(nombres):
                if n.endswith(SUFIJO_VICTIMA) and n[:-len(SUFIJO_VICTIMA)] in nombres:
                    continue                                  # va dentro de la película del atacante
                vic = n + SUFIJO_VICTIMA
                out.append((nom + '/' + carpeta, n, os.path.join(d, n + '.json'),
                            os.path.join(d, vic + '.json') if vic in nombres else None, pid))
    return out


def es_clip(d):
    return isinstance(d, dict) and 'samples' in d and 'channels' in d


def pista_pose(keys):
    kfs = []
    for tick, pose in keys:
        huesos = {}
        for b in ORDER:
            r, t, s = pose[b]
            huesos[b] = M(r=L([F(x) for x in r]), s=L([F(x) for x in s]), visible=B(1), t=L([F(x) for x in t]),
                          fix=F(0.0), color=I(-1), lighting=F(0.0))
        kfs.append(M(interp=S('linear'), tick=F(round(tick, 4)), value=M(pose=M(**huesos))))
    return M(keyframes=L(kfs), type=S('pose'))


def un_valor(track, valor):
    kf = track.v['keyframes'].v
    track.v['keyframes'] = L(kf[:1])
    if kf:
        kf[0].v['value'] = D(valor) if kf[0].v['value'].t == 8 else F(valor)


def preparar_actor(base, nombre, textura, keys, x, y, z, yaw, piezas):
    rp = copy.deepcopy(base)
    form = rp.v['form'].v
    form['name'] = S(nombre)
    form['texture'] = S(textura)
    if not piezas:
        form['parts'] = L([])
    rp.v['properties'] = M(pose=pista_pose(keys))
    for k, track in rp.v['keyframes'].v.items():
        track.v['keyframes'] = L(track.v['keyframes'].v[:1])
    kf = rp.v['keyframes'].v
    for k, val in (('x', x), ('y', y), ('z', z), ('yaw', yaw), ('headYaw', yaw), ('bodyYaw', yaw), ('pitch', 0.0)):
        un_valor(kf[k], val)
    rp.v['label'] = S(nombre)
    return rp


def textura_de(pid):
    if pid is None:
        return None
    src = os.path.join(JUEGO, 'personajes', pid, 'skin.png')
    if not os.path.isfile(src):
        return None
    dst = os.path.join(ASSETS, 'CalFight', 'skins', pid + '.png')
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    shutil.copyfile(src, dst)
    return 'assets:CalFight/skins/%s.png' % pid


def armar(plantilla, nombre, ataque, victima, pid):
    """Devuelve (película Val, avisos, info)"""
    film = copy.deepcopy(plantilla)
    base = film.v['replays'].v[0]
    k_a, w_a = clip_to_keys(ataque)
    avisos = ['canales que no se pasan: ' + ', '.join(w_a)] if w_a else []
    kf = base.v['keyframes'].v
    x, y, z, yaw = (kf[k].v['keyframes'].v[0].v['value'].v for k in ('x', 'y', 'z', 'yaw'))
    es_javi = pid == 'javi'
    tex = textura_de(pid) or base.v['form'].v['texture'].v
    actores = [preparar_actor(base, nombre_personaje(pid) if pid else 'Javi', tex, k_a, x, y, z, yaw, es_javi or pid is None)]
    largo = ataque['length']
    if victima is not None:
        k_v, w_v = clip_to_keys(victima)
        if w_v:
            avisos.append('canales de la víctima que no se pasan: ' + ', '.join(w_v))
        a = math.radians(yaw)
        vx, vz = x - math.sin(a) * VICTIMA_DISTANCIA, z + math.cos(a) * VICTIMA_DISTANCIA
        piel_v = textura_de(VICTIMA_SKIN if pid != VICTIMA_SKIN else VICTIMA_SKIN_2) or tex
        actores.append(preparar_actor(base, 'Victima', piel_v, k_v, vx, y, vz, yaw + 180.0, False))
        largo = max(largo, victima['length'])
    film.v['replays'] = L(actores)
    cam = film.v['camera'].v[:1]
    if cam:
        cam[0].v['duration'] = I(max(1, int(math.ceil(largo * 20.0))))
    film.v['camera'] = L(cam)
    for extra in ('eyes', 'route', 'jlBbs', 'jlEyes'):
        if extra in ataque:
            avisos.append('"%s" del clip no se pasa (ojos/ruta especial)' % extra)
    return film, avisos


def main():
    args = [a for a in sys.argv[1:]]
    forzar = '--forzar' in args
    filtro = {a.lower() for a in args if not a.startswith('--')}
    if '--exacto' in args:
        conversion.TOL_R, conversion.TOL_T, conversion.TOL_S = conversion.TOL_EXACTO
    plantilla, _ = bbsdata.read(PLANTILLA)
    manifiesto = json.load(open(MANIFIESTO, encoding='utf-8')) if os.path.isfile(MANIFIESTO) else {}
    hechas = saltadas = 0
    problemas = []
    for carpeta, nombre, p_a, p_v, pid in fuentes(filtro):
        rel = carpeta + '/' + nombre
        destino = os.path.join(PELICULAS, carpeta, nombre + '.dat')
        if os.path.exists(destino) and not forzar:
            saltadas += 1
            continue
        ataque = json.load(open(p_a, encoding='utf-8'))
        victima = json.load(open(p_v, encoding='utf-8')) if p_v else None
        if not es_clip(ataque) or (victima is not None and not es_clip(victima)):
            problemas.append('%s: no es un clip de animación (formato distinto), no se pasa' % rel)
            continue
        film, avisos = armar(plantilla, nombre, ataque, victima, pid)
        relj = lambda p: os.path.relpath(p, JUEGO).replace(os.sep, '/') if p else ''
        film.v['description'] = S('%s|%s|%s|%s' % (MARCA, relj(p_a), relj(p_v), 'loop' if ataque.get('loop') else 'once'))
        os.makedirs(os.path.dirname(destino), exist_ok=True)
        bbsdata.write(destino, film)
        manifiesto['CalFight/' + rel] = {'mtime': os.path.getmtime(destino), 'atacante': relj(p_a), 'victima': relj(p_v)}
        hechas += 1
        for a in avisos:
            problemas.append('%s: %s' % (rel, a))
    json.dump(manifiesto, open(MANIFIESTO, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('películas creadas: %d · ya existían (no se tocaron): %d' % (hechas, saltadas))
    print('carpeta:', PELICULAS)
    for p in problemas:
        print('AVISO:', p)


if __name__ == '__main__':
    main()
