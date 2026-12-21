# -*- coding: utf-8 -*-
"""Mete un emote nuevo en UN solo comando (pensado para gastar pocos pasos: nada de abrir archivos a mano).

Uso:
  python tools/emote_rapido.py <pelicula.dat | nombre> [--nombre "Texto"] [--ico 🎵] [--musica a.mid b.mid | a.mp3/.ogg/.wav]
                               [--una-vez] [--kills 0] [--id N] [--desde TICK] [--ruta]

  <pelicula.dat>  película de BBS. Si pones solo el nombre (p. ej. Wait) se busca en la carpeta de emotes de BBS:
                  F:/Modrinth app/profiles/bbs cml 3.0/saves/Calfigts/bbs/films/CalFight/Emotes/<nombre>.dat
  --musica        uno o más .mid (se sintetizan juntos con tools/audio/midi_a_audio.py) o un audio (se pasa a .ogg).
                  Sin --musica se usa SOLO la música que la película tiene puesta en BBS (clips de audio de la línea de
                  tiempo: archivo, desde qué segundo de la canción, cuánto dura, volumen): se corta exacto ese tramo.
  --sin-musica    no poner música aunque la película tenga
  --bucle         el emote y su música se repiten en bucle (es lo de siempre si no dices nada)
  --una-vez       el emote y su música suenan una sola vez
  --kills N       kills para desbloquearlo (0 = libre para todos, por defecto)
  --id N          id fijo (por defecto el siguiente libre a partir de 301)
  --desde TICK    la animación empieza en ese tick de la película
  --estilo X      con --musica .mid: instrumentos (reggaeton = batería 808/dembow, bajo 808, plucks). Ver tools/audio/midi_a_audio.py.
  --privada K     marca que Owner y Calsito oyen la canción original guardada en Firestore con la clave K (se sube en el juego con
                  /cancion K); el resto oye la música pública. Se recuerda al volver a convertir.
  --vivo [F]      le da vida al baile (acento, retraso de cabeza/brazos, aplastar y estirar): tools/emote_vida.py.
                  F = fuerza (1 normal, .5 suave, 1.5 mucho, 0 la quita). Se recuerda al volver a convertir.
  --ruta          el emote mueve al personaje por el mundo siguiendo el transform de BBS (como Teto Birdbrain)

Hace todo: convierte la animación con los OJOS animados de la película (pupilas, párpados y cejas: los usan todos los
ojos 3D del juego) (tools/bbs_a_clip.py), crea emotes/<slug>/ con emote.js, animacion.json y assets/musica.ogg,
regenera js/emote_list.js y js/emote_clips.js, y sube la versión de esos archivos en index.html.
Si el emote ya existe (misma carpeta) lo actualiza conservando su id, ícono y kills.
"""
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import unicodedata

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BBS_EMOTES = r'F:/Modrinth app/profiles/bbs cml 3.0/saves/Calfigts/bbs/films/CalFight/Emotes'
BBS_ASSETS = r'F:/Modrinth app/profiles/bbs cml 3.0/config/bbs/assets'
PY = sys.executable


def slug(t):
    t = unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '_', t).strip('_') or 'emote'


def opcion(args, nombre, n=1, defecto=None):
    if nombre not in args: return defecto
    i = args.index(nombre)
    if n == 0: return True
    vals = []
    for a in args[i + 1:]:
        if a.startswith('--'): break
        vals.append(a)
    return vals if n == '*' else (vals[0] if vals else defecto)


def ids_usados():
    usados = set()
    base = os.path.join(RAIZ, 'emotes')
    for d in os.listdir(base):
        p = os.path.join(base, d, 'emote.js')
        if os.path.isfile(p):
            m = re.search(r'["\']?\bid["\']?\s*:\s*(\d+)', open(p, encoding='utf-8').read())
            if m: usados.add(int(m.group(1)))
    return usados


def audio_de_pelicula(peli, desde, largo, dst):
    """Arma la música con los clips de audio (bbs:audio) de la película, como suenan en BBS. Devuelve un texto o None."""
    sys.path.insert(0, os.path.join(RAIZ, 'tools'))
    from bbsparse import load
    clips = [c for c in (load(peli)[0].get('camera') or []) if c.get('type') == 'bbs:audio' and c.get('audio') and c.get('enabled', 1)]
    if not clips: return None
    entradas, filtros, nota = [], [], []
    for c in clips:
        ruta = os.path.join(BBS_ASSETS, c['audio'].split(':', 1)[-1])
        if not os.path.isfile(ruta): print('  AVISO: no encuentro el audio de BBS ' + ruta); continue
        ini = (c.get('tick', 0) - desde) / 20.0                    # cuándo empieza a sonar en el emote (s)
        corte = c.get('offset', 0) / 20.0                           # desde qué segundo de la canción
        dur = c.get('duration', 0) / 20.0
        if ini < 0: corte -= ini; dur += ini; ini = 0.0
        dur = min(dur, largo - ini)
        if dur <= 0: continue
        k = len(entradas); entradas += ['-ss', '%.3f' % corte, '-t', '%.3f' % dur, '-i', ruta]
        filtros.append('[%d:a]volume=%.3f,adelay=%d:all=1[a%d]' % (k, float(c.get('volume', 1.0)), int(ini * 1000), k))
        nota.append('%s (desde %.1f s de la canción, %.1f s)' % (os.path.basename(ruta), corte, dur))
    if not entradas: return None
    n = len(filtros)
    mezcla = ';'.join(filtros) + ';' + ''.join('[a%d]' % i for i in range(n)) + ('amix=inputs=%d:normalize=0[o]' % n if n > 1 else 'anull[o]')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error'] + entradas + ['-filter_complex', mezcla, '-map', '[o]', '-c:a', 'libvorbis', '-q:a', '5', dst], check=True)
    return ' + '.join(nota)


def main():
    try: sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception: pass
    a = sys.argv[1:]
    if not a or a[0].startswith('--'):
        print(__doc__); sys.exit(1)
    peli = a[0]
    if not peli.lower().endswith('.dat'): peli = os.path.join(BBS_EMOTES, peli + '.dat')
    if not os.path.isfile(peli): sys.exit('No encuentro la película: ' + peli)
    nombre = opcion(a, '--nombre') or os.path.splitext(os.path.basename(peli))[0]
    carpeta = os.path.join(RAIZ, 'emotes', slug(nombre))
    previo = open(os.path.join(carpeta, 'emote.js'), encoding='utf-8').read() if os.path.isfile(os.path.join(carpeta, 'emote.js')) else ''
    if not opcion(a, '--nombre'):                                    # al actualizar se conserva el nombre que ya tenía
        m = re.search(r'["\']?\bn["\']?\s*:\s*"([^"]+)"', previo)
        if m: nombre = m.group(1)
    def de_previo(campo, defecto):
        m = re.search(r'["\']?\b' + campo + r'["\']?\s*:\s*("([^"]*)"|\'([^\']*)\'|-?\d+(?:\.\d+)?)', previo)
        if not m: return defecto
        if m.group(2) or m.group(3): return m.group(2) or m.group(3)
        return float(m.group(1)) if '.' in m.group(1) else int(m.group(1))
    eid = int(opcion(a, '--id') or de_previo('id', 0) or 0)
    if not eid:
        usados = ids_usados(); eid = 301
        while eid in usados: eid += 1
    ico = opcion(a, '--ico') or de_previo('ico', '🎵')
    kills = int(opcion(a, '--kills') or de_previo('k', 0))
    loop = not opcion(a, '--una-vez', 0, False)
    os.makedirs(carpeta, exist_ok=True)

    # 1) animación
    cmd = [PY, os.path.join(RAIZ, 'tools', 'bbs_a_clip.py'), peli, os.path.join(carpeta, 'animacion.json'), 'loop' if loop else 'once']
    if opcion(a, '--desde'): cmd.append('desde=' + opcion(a, '--desde'))
    r = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8', errors='replace')
    if not os.path.isfile(os.path.join(carpeta, 'animacion.json')):
        sys.exit('Falló la conversión:\n' + r.stdout[-800:] + r.stderr[-800:])
    clip = json.load(open(os.path.join(carpeta, 'animacion.json'), encoding='utf-8'))
    largo = round(clip['length'], 4)
    vivo = opcion(a, '--vivo', 1, None) if '--vivo' in a else None
    vivo = float(vivo if vivo not in (None, True) else 1) if '--vivo' in a else float(de_previo('vivo', 0) or 0)
    sys.path.insert(0, os.path.join(RAIZ, 'tools')); import emote_vida
    clip, salto = emote_vida.cerrar_bucle(clip)                      # bucle sin tirón: la última pose llega a la primera
    if salto >= 1e-3: print('  bucle: la película terminaba %.2f lejos de su primera pose; se cerró suave en los últimos 0.15 s' % salto)
    if vivo > 0: clip = emote_vida.aplicar(clip, vivo)              # vida sobre la conversión limpia de BBS
    json.dump(clip, open(os.path.join(carpeta, 'animacion.json'), 'w', encoding='utf-8'), separators=(',', ':'), ensure_ascii=False)
    avisos = [l for l in r.stdout.splitlines() if l.startswith('AVISO')]

    # 2) música
    sonido = None
    mus = opcion(a, '--musica', '*') or []
    desde = float(opcion(a, '--desde') or 0)
    ya_tiene = re.search(r"""["']?sound["']?\s*:\s*["']([^"']+)""", previo)
    if not mus and not ya_tiene and not opcion(a, '--sin-musica', 0, False):   # la música que la película tiene en BBS (solo la 1.ª vez)
        os.makedirs(os.path.join(carpeta, 'assets'), exist_ok=True)
        de_bbs = audio_de_pelicula(peli, desde, largo, os.path.join(carpeta, 'assets', 'musica.ogg'))
        if de_bbs: sonido = 'emotes/%s/assets/musica.ogg' % slug(nombre); print('  música de la película: ' + de_bbs)
    if mus:
        os.makedirs(os.path.join(carpeta, 'assets'), exist_ok=True)
        dst = os.path.join(carpeta, 'assets', 'musica.ogg')
        mids = [m for m in mus if m.lower().endswith(('.mid', '.midi'))]
        if mids:
            extra = (['--estilo', opcion(a, '--estilo')] if opcion(a, '--estilo') else []) + (['--bucle', str(largo)] if loop else [])
            r = subprocess.run([PY, os.path.join(RAIZ, 'tools', 'audio', 'midi_a_audio.py'), dst] + mids + extra, check=True, capture_output=True, text=True)
            print('  ' + r.stdout.strip().splitlines()[-1])
            for i_, m_ in enumerate(mids):                               # la MIDI queda guardada junto al emote (para volver a sintetizarla)
                shutil.copyfile(m_, os.path.join(carpeta, 'assets', 'musica%s.mid' % ('' if i_ == 0 else i_ + 1)))
        else:
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', mus[0], '-c:a', 'libvorbis', '-q:a', '5', dst], check=True)
        sonido = 'emotes/%s/assets/musica.ogg' % slug(nombre)
    elif not sonido and re.search(r"""["']?sound["']?\s*:\s*["']([^"']+)""", previo):   # al actualizar se conserva la música que ya tenía
        sonido = re.search(r"""["']?sound["']?\s*:\s*["']([^"']+)""", previo).group(1)

    if sonido and '?' not in sonido and os.path.isfile(os.path.join(RAIZ, sonido)):   # versión según el contenido: el navegador no usa la canción vieja
        sonido += '?v=' + hashlib.md5(open(os.path.join(RAIZ, sonido), 'rb').read()).hexdigest()[:6]

    # 3) emote.js (si ya tenía código propio onStart/onTick, solo se actualizan los datos básicos)
    datos = {'id': eid, 'n': nombre, 'ico': ico, 'k': kills, 'clip': 'em_%d' % eid, 'len': largo, 'loop': loop, 'exact': True}
    if sonido: datos['sound'] = sonido
    if vivo > 0: datos['vivo'] = vivo
    priv = opcion(a, '--privada') or de_previo('soundPrivate', '')    # canción original solo para Owner/Calsito (Firestore, ver emotes/LEEME.md)
    if priv: datos['soundPrivate'] = priv
    mp = re.search(r'"pistas"\s*:\s*(\[.*?\])\s*[,}]', previo, re.S)
    pistas = json.loads(mp.group(1)) if mp else None      # varias canciones a elegir (se editan a mano en emote.js, ver emotes/LEEME.md)
    if pistas: datos['pistas'] = pistas
    if opcion(a, '--ruta', 0, False): datos['useRoute'] = True; datos['freeCam'] = True
    js = '/* Emote: %s · carpeta: emotes/%s · id: %d · hecho con tools/emote_rapido.py */\n' % (nombre, slug(nombre), eid)
    if 'onTick' in previo or 'onStart' in previo:
        js = previo
        for k, v in datos.items():
            js = re.sub(r'(\b%s\s*:\s*)("[^"]*"|\'[^\']*\'|[\d.]+|true|false)' % k, lambda m: m.group(1) + json.dumps(v, ensure_ascii=False), js, count=1)
    elif datos.get('useRoute'):
        cuerpo = json.dumps(datos, ensure_ascii=False)[:-1]
        js += ('CF_EMOTE.definir(Object.assign(%s}, {\n  onStart(f, a, clip) { a.emRouteInit = false; a.emRoutePrev = [0, 0, 0]; a.emRoute = !!(clip && clip.route && clip.route.length); },\n'
               '  onTick(f, a, t, dt, H) { if (a.emRoute && !f.remote) H.applyClipRoute(f, a, t, dt); },\n}));\n') % cuerpo
    else:
        js += 'CF_EMOTE.definir(%s);\n' % json.dumps(datos, ensure_ascii=False)
    open(os.path.join(carpeta, 'emote.js'), 'w', encoding='utf-8').write(js)

    # 4) compilar y subir la versión en index.html
    subprocess.run([PY, os.path.join(RAIZ, 'tools', 'actualizar_emotes.py')], check=True, capture_output=True)
    idx = os.path.join(RAIZ, 'index.html'); h = open(idx, encoding='utf-8').read()
    def sube(m): return m.group(1) + str(int(m.group(2)) + 1)
    h = re.sub(r'(js/emote_list\.js\?v=(?:\d+\.)?)(\d+)', sube, h)
    h = re.sub(r'(js/emotes\.js\?v=(?:\d+\.)?)(\d+)', sube, h)   # js/emotes.js carga emote_clips.js con su propia versión
    open(idx, 'w', encoding='utf-8').write(h)
    em = os.path.join(RAIZ, 'js', 'emotes.js'); e = open(em, encoding='utf-8').read()
    open(em, 'w', encoding='utf-8').write(re.sub(r'(js/emote_clips\.js\?v=)(\d+)', sube, e))

    ojos = len(clip.get('eyes') or {})
    print('OK emote "%s" id=%d  %.2f s %s  %s  %s  -> emotes/%s/' % (nombre, eid, largo, 'BUCLE (animación y música)' if loop else 'UNA VEZ', ('música: ' + sonido) if sonido else 'sin música', ('ojos animados: %d piezas' % ojos) if ojos else 'sin ojos animados', slug(nombre)))
    for l in avisos: print('  ' + l)


if __name__ == '__main__':
    main()
