# Sistema BBS (mod BBS CML → CalFight)

Las animaciones grandes del juego (cinemáticas, ultis, emotes, ataques con víctima) se animan en el mod **BBS CML** de Minecraft
y se pasan al juego con scripts de `tools/`. Este documento explica todo el recorrido.

- **Perfil del mod:** `F:\Modrinth app\profiles\bbs cml 3.0` (jar activo: `mods/bbs-cml-3.0-beta-14-1.21.1.jar`).
- **Películas:** `saves/Calfigts/bbs/films/` (las de `CalFight/` las crea y lee el puente). Las carpetas `_nombre/` son copias
  de seguridad que BBS guarda solo, y los scripts las ignoran.
- **Formato:** un `.dat` es "BBS1" + gzip con datos tipados. `tools/bbsparse.py` lo lee (`load(ruta)[0]` devuelve la película).
  Nunca hace falta abrir el `.dat` a mano.

## Recorrido

| Paso | Herramienta | Qué hace |
|---|---|---|
| Juego → BBS | `tools/bbs_puente/a_bbs.py [personajes] [--exacto]` | Crea una película por clip del juego, ordenada como en el juego (`CalFight/<Personaje>/{General, Ataques basicos, Habilidades/<hab>, Ulti}/`). Los clips con víctima dan una película con dos actores. Las películas que ya existen no se tocan (salvo `--forzar`). |
| Revisar | `tools/bbs_revisar.py [carpeta\|.dat]` | Antes de importar, dice qué interpolaciones usa cada película, si alguna es desconocida y qué pistas no pasan al clip (`color`, `visible`, `actions`...). |
| BBS → juego | `tools/bbs_puente/a_juego.py --cambiadas` (o una ruta, `--probar` para ver sin cambiar) | Vuelve a convertir las películas que tocaste. El actor 1 va al clip del atacante y el actor 2 a `<anim>_victima.json`. Guarda una copia del clip viejo en `tools/bbs_puente/respaldos/` y conserva lo que el clip tenía aparte de la animación. |
| Conversor | `tools/bbs_a_clip.py <pelicula.dat> <salida.json> [loop\|once] [replay=N] [desde=T] [ruta=F] [avance] [--sin-suelo]` | El corazón del sistema: lee la película con las mismas reglas que BBS y escribe un clip de 60 fps. |
| Escenas | `tools/bbs_escena.py` | Película con dos réplicas y cámara → recorridos `BB_APOS`/`BB_VPOS` y cámara `BB_CAM` de una coreografía. |
| Emotes | `tools/emote_rapido.py <Nombre>` (ver `emotes/LEEME.md`) | Un comando por emote: animación, ojos y la música que la película tiene en BBS (tramo exacto). |
| Cinemática de Rocket | `tools/bake_rocket_ulti_bbs.py [salida.js]` | Hornea `js/graficos/rocket_ulti_bbs.js`: cámara, cuerpos, ojos, color, cuchillo y carteles. |
| Cabezas | `tools/cabeza_bbs.py` | Pasa la cabeza completa de un `.bbmodel` (boca, dientes, pelo). |

Después de importar: `python tools/actualizar_personajes.py` (o `actualizar_emotes.py`) y subir la `?v=` del archivo en `index.html`.

## Qué respeta el conversor

- **20 ticks por segundo** y ticks fraccionarios, muestreados a 60 cuadros por segundo.
- **Segmentos** igual que `KeyframeChannel.findSegment` y `KeyframeSegment`:
  - antes del primer cuadro clave y después del último se mantiene el valor;
  - la "duración" de un cuadro clave acorta el segmento;
  - los vecinos que faltan repiten el borde.
- **Pistas de pose:**
  - `pose`, `pose_overlay`, `pose_overlay0..N` se suman en ese orden;
  - un hueso con `fix` distinto de 0 hace que esa capa reemplace en vez de sumar;
  - en las escenas también se suman `0/pose`, `1/pose`, etc.
- **Pistas de transform:** `transform` y `transform_overlay*` mueven y giran el cuerpo entero. El giro se hace alrededor de los pies, como en BBS.
- **Matrices:**
  - cada hueso usa T·T(pivote)·R·S·T(−pivote), con la rotación ZYX de BBS;
  - el resultado se conjuga 180° en Y (BBS mira a −Z, el juego a +Z);
  - la matriz entera se pasa a XYZ de three.js.
- **Ojos 3D** (pupilas, párpados, cejas) por el nombre de los huesos.

## Interpolaciones: las 44 de BBS, exactas

`tools/bbs_interp.py` tiene las fórmulas sacadas del jar de beta-14 (con `javap` sobre `mchorse/bbs_mod/utils/interps/*`).
Todos los conversores lo usan: `bbs_a_clip.py`, `bbs_escena.py` y `bake_rocket_ulti_bbs.py`.

| Familia | Nombres | Argumentos (v1..v4) |
|---|---|---|
| Básicas | `linear`, `constant`, `smoothstep`, `smootherstep` | — |
| Escalones | `step` | v1 = escalones (con 1 o menos se queda quieto), v2 = sesgo −1..1, v3 = redondeo (+ arriba, − al más cercano, 0 abajo) |
| Easings | `sine`, `circle`, `quad`, `cubic`, `quart`, `quint`, `exp`, `back`, `elastic`, `bounce`, cada uno `_in` / `_out` / `_inout` | back: v1 suma al rebote 1.70158 · elastic: v1 suma a 10 · bounce: v1 suma a 4.5, v2 suma a 5 |
| Curvas con vecinos | `cubic`, `hermite` (Catmull-Rom por índice, no por tiempo), `bspline`, `akima`, `makima`, `monotone` | cubic: v1 y v2 empujan los vecinos |
| Con parámetros | `tcb` (tensión v1, continuidad v2, sesgo v3), `nurbs` (pesos en v3, v1, v2, v4) | — |
| Bézier | `bezier` | — |

- **Bézier:**
  - en poses y transform, BBS la calcula como `hermite`;
  - en pistas de un solo número (cámara, fov, visibilidad...) usa las manijas del cuadro clave (`rx`/`ry` del de la izquierda, `lx`/`ly` del de la derecha; por defecto 5 y 0). `interp_numero` y `muestrear_numero` lo hacen así.
- **Cómo se guarda la interpolación en el `.dat`:** puede ser un texto (`"hermite"`), un mapa `{"key": "tcb", "args": [v1, v2, v3, v4]}` o una lista `["tcb", v1, v2, v3, v4]`. Los tres funcionan. Un nombre desconocido se toma como `linear`, igual que BBS, y el conversor avisa.
- **`nurbs`:** usa los bordes de la pista, porque al principio y al final el vecino que falta se refleja.

### Comprobar contra el mod

```
python tools/pruebas_bbs/comparar_interp.py
```

Compila `tools/pruebas_bbs/OraculoInterp.java` contra el jar (necesita un JDK 21) y evalúa con el mod real:
- las 44 interpolaciones con argumentos, bordes y pesos al azar;
- la bézier con manijas.

Después compara con `bbs_interp.py`. Debe decir `distintas: 0`. Si una beta nueva de BBS cambia algo, este es el primer paso.
Con otro jar: `python tools/pruebas_bbs/comparar_interp.py "ruta/al/jar"`.

## Qué cambió en esta mejora (beta-14)

- El conversor solo entendía 12 interpolaciones. Las otras (`back_inout`, `bezier`, `circle_*`, `elastic_*`, `bounce_*`, `tcb`, `nurbs`...) caían en hermite.
- `step` era "constante" y `monotone` era "hermite": ahora son las de verdad.
- Los argumentos de curva (`args`) se ignoraban. Ahora se respetan.
- La cámara de `bbs_escena.py` y la cinemática de Rocket usan ahora la bézier con manijas y la hermite de BBS. Antes, el horneador tenía una hermite ponderada por tiempo y `circle_out`/`bezier` lineales, así que la cámara de la ulti se desviaba hasta ~6° y ~0.5 m en algunos tramos.
- Las películas que solo usan `linear`/`hermite`/`akima`/`back_out` dan exactamente el mismo clip que antes (probado con idle de Rocket, combo_1 de Javi, Agarrarecena2 y BIRDBRAIN: diferencia 0).

## Ojos (parte 0 del actor: modelo `player/eyes` de BBS)

- **Qué sale:** el conversor escribe `clip.eyes = { hueso: [[t, x, y, escala y, giro z, escala x], ...] }`.
  - Las piezas son `pupil_*`, `eyelid_*t/b`, `eyebrow_*` y las puntas `eyebrow_e*`.
  - El valor es la suma de las capas `0/pose` y `0/pose_overlay*`, con la interpolación exacta.
  - La x y el giro ya van con el signo del juego (BBS mira a −Z).
  - Si una pieza no gira ni se escala en x, queda el formato corto `[t, x, y, escala y]` de antes.
- **Puntos que se guardan:**
  - En los tramos quietos se guardan muy pocos puntos.
  - En los tramos que se mueven, el conversor nunca deja dos puntos a más de 1/15 s. El juego une en recta los puntos cercanos y en curva suave los separados (eso es para los clips viejos de un punto por cuadro clave), así que un tramo en movimiento con puntos separados se vería más blando que en BBS.
- **En el juego:** `js/graficos/expresiones.js` (`ojoPoner`) pone cada pieza como BBS: T(pivote)·T(d)·R·S·T(−pivote).
  - Los pivotes (`OJOS_PIV`) son los del modelo `player/eyes` del jar.
  - La punta de la ceja es hija de la ceja (`OJOS_PAR`): gira con ella alrededor del pivote de la ceja.
  - Lo mismo vale para los ojos de Javi/Gato/Rocket y para los ojos 3D de las skins personalizadas.
  - Las skins con modelo (Ali, Noa, Chara) toman el giro real de la ceja y la escala de la pupila (`materiales_peleador.js`, `skmExpresion`).
- **Prueba:** `node tests/ojos_bbs.test.js` compara `ojoPoner` con la matriz de BBS (debe dar 200/200).
- **Para volver a sacar solo los ojos de un clip ya instalado** sin tocar el resto: convertir la película con los mismos argumentos (`replay=`, `desde=`, `loop|once`) y reemplazar solo la clave `eyes`. Así se actualizaron:
  - `emotes/wait` y `emotes/teto_birdbrain`;
  - `agarrar_sekza` (desde `Agarrarecena1`, `replay=0 desde=19`);
  - la ulti de Rocket (`bake_rocket_ulti_bbs.py`).

  `emotes/aura` es intro + bucle (`emote_intro_bucle.py`) y quedó como estaba.

## Lo que no pasa al clip (por ahora)

`bbs_revisar.py` lo lista por película:
- `color` y `visible` de la réplica: la cinemática de Rocket sí los hornea, a su manera;
- `actions`: golpes e ítems de Minecraft;
- el modelo de la forma, y las partículas y sonidos de la película.

Los sonidos se sincronizan aparte, en el código de cada habilidad.
