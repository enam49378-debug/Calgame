# Carpeta de Emotes (`emotes/`)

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
