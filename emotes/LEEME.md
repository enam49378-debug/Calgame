# Carpeta de Emotes (`emotes/`)

## Forma rápida (un solo comando) — la de siempre

Animás el emote en BBS, lo guardás en `CalFight/Emotes/<Nombre>.dat` y corrés:

```powershell
python tools/emote_rapido.py dare --nombre "Dare" --ico 😏
```

Con eso ya está en el juego.
- **Antes de correrlo, preguntar siempre: ¿el emote es en bucle o de una vez?** Bucle es lo de siempre; de una vez es `--una-vez`.
- **No hace falta abrir el `.dat`, el clip ni ningún JS.**
- **Para el asistente:** con este comando alcanza. No hay que leer el `.dat`, `animacion.json` ni `js/emote_clips.js`. Si algo sale mal, el comando lo dice en sus `AVISO`.

Lo que hace solo:

| Paso | Detalle |
|---|---|
| Película | Si pasás solo el nombre, busca `F:/Modrinth app/profiles/bbs cml 3.0/saves/Calfigts/bbs/films/CalFight/Emotes/<nombre>.dat`. También acepta la ruta completa. |
| Animación | `tools/bbs_a_clip.py`, exacta al mod (ver `docs/BBS.md`): las 44 interpolaciones, capas de pose, transform y suelo. |
| Ojos | Las pupilas, párpados y cejas de la película (incluidos el giro y la escala) entran solos y los usan todos los ojos 3D y las skins con modelo. |
| Música | **La que tiene la película en BBS**: lee los clips de audio de la línea de tiempo (archivo de `config/bbs/assets/audio/`, segundo de la canción, duración, volumen y momento en que empieza) y corta exactamente ese tramo a `assets/musica.ogg`. Si hay varios clips, los mezcla. |
| Archivos | Crea `emotes/<slug>/emote.js`, `animacion.json` y `assets/musica.ogg`; regenera `js/emote_list.js` y `js/emote_clips.js` y sube las versiones. |
| Bucle sin tirón | En los emotes en bucle, si la última pose de la película no coincide con la primera, el salto se reparte suave en los últimos 0.15 s (lo avisa con `bucle: ... se cerró suave`). |
| Id | El siguiente libre desde 301. Si el emote ya existe, lo actualiza y conserva su id, ícono, kills y música. |

Opciones:
- `--nombre "Texto"`, `--ico 😏`, `--kills N` (0 = libre), `--id N`.
- `--una-vez`: el emote y la música suenan una sola vez. Por defecto van en **bucle**.
- `--musica a.mid b.mid` o `--musica cancion.mp3`: otra música en vez de la de la película. Los MIDI se sintetizan juntos y quedan guardados en `assets/musica.mid`. En bucle, el audio queda del largo exacto del emote y las colas de notas pasan al principio, así no hay corte al repetirse.
- `--estilo reggaeton` (con MIDI): mismas notas, sonido urbano: bombo 808 y caja "tak" del dembow, hi-hat metálico, bajo 808, melodía y acordes pluck, sidechain con el bombo. Se agregan estilos en `tools/audio/midi_a_audio.py` (`ESTILOS`).
- `--privada clave`: **canción original solo para Owner y Calsito** (la pública sigue siendo la MIDI u otra libre). La original NO va en el repo: se guarda en Firestore (`cf_musica_privada/<clave>`, la regla de `firestore.rules` solo deja leerla a owner/calsito). Pasos: (1) `python tools/cancion_privada.py <emote>` deja `privado/canciones/<clave>.ogg` listo y sin salto al repetirse (mide el tempo con el bombo y ajusta el final ~1 % para caer en un golpe entero; ver `privado/LEEME.md`; carpeta ignorada por git, máx. ~650 KB); (2) `python tools/emote_rapido.py <emote> --privada <clave>`; (3) publicar `firestore.rules` en Firebase; (4) ya con la sesión de Owner, en el juego `/cancion <clave>` y elegir el archivo. Cada quien oye según SU cuenta (aunque baile alguien del público a su lado). Si falla la descarga suena la pública.
- **Varias canciones (`pistas`):** un emote puede tener `"pistas": [{"n": "Opción 1", "sound": "<ruta pública (MIDI)>", "priv": "<clave en Firestore>"}, ...]` en su `emote.js` (se edita a mano; `emote_rapido` lo conserva). La primera vez que el jugador usa el emote sale un panel para elegir; queda en `localStorage bsb_emote_pista` y se cambia con el engranaje ⚙ del slot en la rueda. La opción elegida viaja por la red (`emv`) y cada oyente la oye según SU rol: Owner/Calsito la canción original (`priv`, se sube con `/cancion <clave>`), el resto la versión pública. Dare: Opción 1 = Dare original (`dare_original`, MIDI público `musica_gorillaz`), Opción 2 = variante QLOO (`dare`, MIDI `musica_variante`). Fuentes privadas en `privado/` (`canciones/dare_original.ogg`). Ojo: `js/arbitro.js` también se copia al servidor de Oracle (campo nuevo `emv`).
- **Kills (`--kills N`):** los emotes se ganan con premios al azar cada 50 kills públicas, y solo entran al sorteo los de `k > 0`. Con `k: 0` el emote es gratis para todos (solo los 7 iniciales lo son: Saludo, Baile, Risa, Baile cruzado, Sentarse, Aplaudir, Pies alegres). La rareza sale de `k`: 30 o más épico, 80 o más legendario. Ya usados: 1 a 390; hoy Wait 110, Teto Birdbrain 185, Aura 300, Dare 400. Cambiarlo después: poner `"k"` en `emotes/<nombre>/emote.js` y correr `python tools/actualizar_emotes.py`.
- **Cartel Calsito:** los emotes con kills (`k > 0`) o de jefe se regalan a los Calsito para canjear. Los de `emote_rapido` (id 300 o más, `k: 0`, gratis para todos) no se canjean, pero el Calsito igual los ve una vez con la presentación "¡NUEVO! · NOVEDAD" (se anota en `localStorage cf_calsito_vistos`; lo hace `js/ui/rango_especial.js`, solo). Probarlo en local: `?calsito=1`. Ojo: lo canjeado y lo visto se guarda por navegador, no por cuenta: en un navegador donde ya lo viste no vuelve a salir.
- La música se conserva al volver a convertir: la de la película solo se usa la primera vez. Para cambiarla, `--musica`. La ruta lleva `?v=` según el contenido, para que nadie escuche la canción vieja guardada en el navegador.
- `--sin-musica`: sin música aunque la película tenga.
- `--desde TICK`: el emote empieza en ese tick de la película; la música se corta igual.
- `--vivo [F]`: le da vida al baile si en el juego se ve "apagado" comparado con la referencia (ver abajo). F = fuerza: 1 normal, .5 suave, 1.5 mucho, 0 la quita. Se recuerda al volver a convertir.
- `--ruta`: el emote mueve al personaje por el mundo siguiendo el transform de BBS (como Teto Birdbrain). Usalo si el recorrido que imprime el comando avanza varios metros.

Avisos normales que se pueden ignorar:
- `hay cámara de película (no se importa)`.
- `hueso "x" no existe en el juego`, cuando ese hueso casi no se mueve (por ejemplo `torso` del rig personal).

Después, probá el emote: entrá a una partida y abrí la rueda de emotes (B).

### Vida (`--vivo`): cuando el baile se ve apagado

Los clips exactos de BBS se reproducen sin los extras del juego (aplastar/estirar, estirón). Por eso un baile puede verse más rígido que en el video de referencia. `tools/emote_vida.py` agrega, sobre las mismas poses:

1. **Acento:** cada giro se aleja un poco más de su promedio cercano (0.3 s), así las poses pegan y el movimiento se nota. La pose media no cambia.
2. **Retraso:** la cabeza (45 %) y los brazos (25 %) siguen el giro del cuerpo con 0.07 s de atraso.
3. **Aplastar y estirar:** con la velocidad vertical del cuerpo, se estira al subir o bajar rápido y se aplasta al llegar abajo, en cada paso. Usa los canales `bsx/bsy/bsz`; los pies no se mueven del suelo.

Siempre se aplica sobre la conversión limpia de BBS (el clip queda con `"vivo": F`), nunca dos veces.

### Ejemplos

| Emote | Comando |
|---|---|
| Dare (id 303) | `python tools/emote_rapido.py dare --nombre "Dare" --ico 😏 --vivo 1`: la música salió sola de la película (23.5 s de la canción) |
| Cambiar solo la vida de Dare | `python tools/emote_rapido.py dare --vivo 1.4` (nombre, ícono y música se conservan) |
| Wait | `python tools/emote_rapido.py Wait --musica fondo.mid voz.mid` |
| Dare con MIDI propia estilo reggaetón | `python tools/emote_rapido.py dare --musica cancion.mid --estilo reggaeton` |
| Una sola vez y bloqueado hasta 10 kills | `python tools/emote_rapido.py Saludo --una-vez --kills 10` |

Cada emote vive en su propia subcarpeta `emotes/<nombre>/`, de forma equivalente a `personajes/<id>/`:

- `emote.js` **(obligatorio)**: metadata del emote (`id`, `n`, `ico`, `k`, `dur`, `loop`, `exact`, ...) y código opcional (`onStart`, `onTick`, `onEnd`) para movimiento por código (`applyClipRoute`), efectos o comportamiento exclusivo de personajes.
- `animacion.json` *(opcional)*: clip exportado (R6 / BBS exacto con `route`, `jlBbs`, `jlEyes`).
- `assets/` *(opcional)*: imágenes/texturas usadas por ese emote.

Al modificar o añadir una carpeta en `emotes/`, ejecuta:

```powershell
python tools/actualizar_emotes.py
```

(También se ejecuta automáticamente cuando corres `python tools/actualizar_personajes.py`.)
Esto regenera `js/emote_list.js` y `js/emote_clips.js`.

## Emote con intro + bucle (dos películas de BBS)

```powershell
python tools/emote_intro_bucle.py Aura Aura_parteloop aura
```

Une `Aura.dat` (intro, suena una vez) y `Aura_parteloop.dat` (bucle) en un solo clip con `loopFrom`. El emote debe existir antes (`emote_rapido.py`).
Los ojos de la película (pupilas, párpados, cejas) se exportan a 60 cuadros por segundo con la interpolación exacta de BBS.
Para que la música también repita solo un tramo: `soundLoop: [inicio, fin]` (segundos) en `emote.js`.

## Ojos animados en emotes sin ojos de BBS

Los emotes de Blockbench y los hechos en código no traen ojos. Sus caras están en `js/emote_ojos.js`, en la lista `LINEAS`, por nombre de carpeta:

- Cada emote es una línea de tiempo de expresiones, por ejemplo `[0, 'feliz'], [.5, 'guino']`. El número es la fracción del clip.
- Las expresiones están en `CARAS`.
- Salen como `f.eyeAnim`, así que las usan todos los ojos 3D (Javi, gato, skins con ojos, Jesuluto) y las skins del juego como Ali.
- Un emote nuevo sin ojos de BBS: agregalo a `LINEAS`. Si no está, queda con el parpadeo normal.
- Los ojos no quedan quietos:
  - cada tanto miran a otro lado;
  - el gesto se exagera un momento (feliz → risa, enojado → furia; ver `ACENTO`);
  - el parpadeo es irregular;
  - reaccionan al cuerpo: abren los ojos al subir, los aprietan al caer y las pupilas se atrasan al girar la cabeza.

## Suelo y giros

- Durante un emote, si alguna parte del cuerpo queda bajo el suelo, se sube todo el cuerpo (`emoteSueloMin` en `game.js`).
- Los giros de los clips se guardan continuos, sin saltos de media vuelta ni de vuelta entera.
- Al terminar el emote, `emoteNormalizarGiros` los devuelve a su forma normal, así el cuerpo no da la vuelta al revés.
