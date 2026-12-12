# Carpeta de Emotes (`emotes/`)

## Forma rápida (un solo comando)

```powershell
python tools/emote_rapido.py Wait --musica fondo.mid voz.mid
```

Busca `Wait.dat` en la carpeta de emotes de BBS (o pásale la ruta completa del `.dat`), convierte la animación, sintetiza los MIDI
(o convierte un mp3/ogg/wav) a `assets/musica.ogg`, crea `emotes/<slug>/emote.js`, compila y sube las versiones.
Los ojos animados de la película (pupilas, párpados, cejas) entran solos y los usan todos los ojos 3D del juego.
Por defecto el emote y su música van en **bucle**; `--una-vez` los hace sonar una sola vez.
Opciones: `--nombre "Texto"`, `--ico 🎵`, `--bucle`, `--una-vez`, `--kills N`, `--id N`, `--desde TICK`, `--ruta`. Volver a correrlo actualiza el emote.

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
