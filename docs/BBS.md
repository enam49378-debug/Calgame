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
| Caída Libre por partes | `tools/bbs_puente/cine_partes.py crear \| traer \| quitar N \| estado` | La cinemática de Javi (30 s) en 5 películas de 5 a 8 s para animar solo las poses; el recorrido y la cámara los pone el código. Ver más abajo. |
| Cinemática de Rocket | `tools/bake_rocket_ulti_bbs.py [salida.js]` | Hornea `js/graficos/rocket_ulti_bbs.js`: cámara, cuerpos, ojos, color, cuchillo y carteles. |
| Cabezas | `tools/cabeza_bbs.py` | Pasa la cabeza completa de un `.bbmodel` (boca, dientes, pelo). |

Después de importar: `python tools/actualizar_personajes.py` (o `actualizar_emotes.py`) y subir la `?v=` del archivo en `index.html`.

## Caída Libre en partes (animar a mano, sin mover el transform)

`CalFight/Javi/Ulti Caida Libre/Parte 1..5`. Cada película trae a **Javi** y **Victima** ya moviéndose por el escenario, la cámara del
juego y dos actores **GUIA** apagados con la animación completa de ahora (para mirarla de referencia, se prenden).

- Las pistas siguen el orden con el que anima el usuario (con nombre y color en BBS): `pose` = cabeza, `pose_overlay` = torso,
  `pose_overlay0` = los dos brazos, `pose_overlay1` = las dos piernas, `pose_overlay2` = giro del cuerpo entero (`anchor`).
- Se animan solo esas pistas de `Javi` y `Victima`. Lo que se cambie en x, y, z, yaw o en la cámara no pasa al juego.
- Se pueden agregar, borrar o mover keyframes. Conviene dejar parecidos el primero y el último, para que pegue con la parte de al lado
  (si no pega, `traer` lo une en 0.15 s).
- Guardar en BBS y correr `python tools/bbs_puente/cine_partes.py traer` (o `traer 1`). Donde no se tocó nada queda la animación original.
- `quitar 1` devuelve esa parte a como estaba. `crear 1 --forzar` rehace la película y **borra lo animado en ella**.
- Lo importado queda en `blender/javi_caida_libre/partes_bbs/` y `tools/blender_cine.py exportar` lo vuelve a poner encima.
- La altura en BBS es de mentira: el piso donde pelean está siempre a ras del suelo y cambia en los cortes de cámara.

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

## Habilidad con dos películas: agarra / falla (Mordisco Rapaz)

Una habilidad puede tener dos animaciones del atacante que comparten el arranque: `h1_mordida` (falla, 1,2 s) y `h1_mordida_si` (agarra, 1,95 s), más `h1_mordida_victima`.
En `sekMordida.js` la acción empieza con la de falla y, en el momento de la mordida, si hay presa cambia `A.bbClip` y `A.dur` a la de agarre (sirve porque los primeros .55 s son idénticos).
El desplazamiento lateral (`bx`) de la víctima se invirtió al importar: en el juego la presa mira al atacante (yaw+π) y la película lo traía al revés.

## Vida extra en ataques (M1 de Sekza)

`python tools/emote_vida.py <clip.json> [fuerza]` también sirve para clips de ataque: acento en los giros, seguimiento de cabeza y brazos y
aplastar/estirar, sin mover el momento del golpe (se comprobó que los picos de movimiento quedan en el mismo segundo). El retraso está limitado
a ±0,4 rad para que las volteretas (golpe 4) no lo disparen. El clip queda con `"vivo": fuerza`, y `a_juego.py` lo reaplica al reconvertir desde BBS.
Copias sin vida: `tools/bbs_puente/respaldos/personajes/sekza/Ataques basicos/Animation/*.sinvida.json`.

## Partes extra del actor (Nalgas de Sekza, etc.)

Además de los ojos (parte 0), una película puede llevar otros modelos pegados a un hueso (`parts` del actor). Sus pistas son `N/pose*`
(un hueso del modelo: rota, escala y mueve cada cubo) y `N/transform*` (la parte entera). El conversor las guarda en `clip.partes`:
`{ "N": { "<hueso>" | "_raiz": [[t, tx, ty, tz, r(x,y,z), r2(x,y,z), s(x,y,z)], ...] } }` (posición en px, giros en radianes, sin mezclar `r` y `r2`).
En el juego las aplica `js/accesorios.js` (`animarPartes`) al accesorio cuyo `modelo.parte` sea ese índice: gira cada grupo alrededor de su origen como BBS.
Ejemplo: `personajes/sekza/Accesorios/nalgas/` con `parte: 1` (solo el golpe 4 las mueve). Para un modelo nuevo basta ponerle `parte: N`.

## Lo que no pasa al clip (por ahora)

`bbs_revisar.py` lo lista por película:
- `color` y `visible` de la réplica: la cinemática de Rocket sí los hornea, a su manera;
- `actions`: golpes e ítems de Minecraft;
- el modelo de la forma, y las partículas y sonidos de la película.

Los sonidos se sincronizan aparte, en el código de cada habilidad.

## Agujero negro de la ulti de Rocket (entrada / salida)

Dos películas de `CalFight/Rocket/Ulti/`: `Animacionserverentrada.dat` (Rocket cae al agujero) y `Animacionserversalida.dat` (Chara sale con el cuchillo).
`python tools/autor_rocket_salida.py` las convierte (`avance --sin-suelo`: el cuerpo baja bajo el piso) y escribe en `personajes/rocket/Skills/Ulti/Animation/`:
- `ulti_entrada_hoyo` (tal cual la película);
- `ulti_salida_chara`: la película pulida (más aire, anticipación, piernas, caída con peso, cuchillada y asentamiento). `T_CAIDA`/`T_AGARRE` del script deben coincidir con los de `rocketDespertar.js`.
El agujero y el cuchillo volador son efectos del código (`rocketDespertar.js`, `holeTick`/`knifeTick`/`emergeTick`): los demás jugadores ven la entrada, el dueño ve la intro en el vacío, y al acabar la intro todos ven salir a Chara.
Los remotos esconden el cuerpo con `px.cineHide` (`proxyUpdate`).

## Animaciones de Chara y laboratorio de pruebas

- `python tools/autor_chara_anim.py` crea los clips `chara_*` (idle/caminar/correr con lados y atrás, dash, salto, caída, aterrizajes y el combo M1) desde los de Rocket, con postura de Chara y `emote_vida`; mismas duraciones. `javiBBSelection` (js/game.js) los usa cuando `f.awak > 0` y el peleador es `chara`.
- Salida de la ulti: el cuchillo cae en la mano izquierda (`T_AGARRE`), se lanza a la derecha (`T_PASE`) y la derecha lo recibe (`T_MANO`); ver `tools/autor_rocket_salida.py` y `rocketDespertar.js`.
- Arena de pruebas (`?test=1`): escalera, torres de salto de 1.5/3/6/12 m, pista de 48 m, muro de rebote y placas de física (ragdoll, golpe, guardia rota, mareo, K.O.). Código: `js/mundo/arena_pruebas.js` (estaciones) y `js/mundo/arena_pruebas_lab.js` (placas).

## Fin del despertar de Chara (animado a mano)
`tools/autor_chara_fin.py` genera `chara_fin_desplome` (2.8 s) y `rocket_fin_levanta` (1.9 s) siguiendo `docs/ANIMACION_ANIME.md`: spline Catmull-Rom continuo (`cr`), anticipación, `LAG` entre partes, peso en el impacto y ruido suave (`ruido`). Se reproducen desde `charaPerderControl` (`js/game.js`) junto con el corazón que se rompe y el alma de Rocket. Ojo: **no** poner `f.stun` durante la acción: `javiBBSelection` da prioridad a `mareado` y el clip no se vería. Después: `python tools/actualizar_personajes.py`.
