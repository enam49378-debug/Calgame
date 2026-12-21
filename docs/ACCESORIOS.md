# Accesorios con física

Sistema: `js/accesorios.js` (se ejecuta dentro de `game.js`, se actualiza cada cuadro desde la animación del personaje).
Cada personaje puede llevar varios accesorios: bufandas, capas, pelo, plumas, colas, cintas, colgantes, mochilas...
Lo nuevo va detrás de `CF_BETA` (si la vista privada está apagada no se crean).

## Crear un accesorio

1. Crea la carpeta `personajes/<id>/Accesorios/<nombre>/` con un `accesorio.js`:

```js
CF_ACCESORIO({
  id: 'chaqueta', personaje: 'redbird',
  piezas: [ /* cubos fijos */ ],
  cadenas: [ /* tiras con física */ ],
});
```

2. Agrégalo a `index.html` después de `js/accesorios.js` (y antes de `game.js`):

```html
<script defer src="personajes/<id>/Accesorios/<nombre>/accesorio.js?v=1"></script>
```

No hace falta tocar `game.js`.

## Coordenadas

En píxeles del hueso (1 px = 1/16 de bloque). `+z` es el frente del personaje y `+y` es arriba.

| hueso | rango |
|---|---|
| `torso` | y de 0 (cintura) a 12 (cuello) · x de -4 a 4 · z de -2 a 2 |
| `head` | y de 0 (cuello) a 8 · x de -4 a 4 · z de -4 a 4 |
| `armL`, `armR`, `legL`, `legR` | el origen está en el hombro o la cadera; el brazo baja hasta y = -12 |

## Piezas (fijas)

```js
{ hueso: 'torso', pos: [0, 11.2, 2.5], tam: [9.2, 2.6, 1.2], color: '#e0203f', estilo: 'rayas', rot: [0, 0, 0] }
```

- `pos`: el centro del cubo.
- `tam`: ancho, alto y fondo.
- `estilo`: `rayas`, `pluma` o `puntos` (es opcional).

Cada cubo se pinta pixelado, con luz arriba a la izquierda y sombra abajo a la derecha, y lleva el mismo contorno y material que el cuerpo.

## Cadenas (con física)

Una tira de `segmentos` cubitos que sale de `pos` hacia `dir`:

| campo | qué hace | valores típicos |
|---|---|---|
| `segmentos`, `largo` | cuántos cubitos y el largo de cada uno (px) | tela: 5–7 × 2–3 · pluma: 3–4 × 2 |
| `ancho`, `grosor`, `afinar` | tamaño del cubito; `afinar` lo achica hacia la punta (0–1) | |
| `dir`, `curva` | dirección de reposo y cuánto se dobla por segmento `[rx, rz]` | |
| `rigidez` | cuánto vuelve a su forma | tela que cuelga: 0.005–0.01 · pelo: 0.05–0.15 · plumas/antenas: 0.25–0.4 |
| `rigidezPunta` | la punta más blanda (0–1) | 0.4–0.6 |
| `peso` | gravedad | tela 1–1.2 · pluma 0.2–0.4 |
| `aire` | amortiguación (más bajo frena más rápido) | 0.85–0.95 |
| `aleteo` | cuánto flamea al correr | 0–1.5 |
| `colores`, `punta`, `estilo` | colores por segmento (se repiten); `punta` es el color del último | |
| `colision` | huesos que no debe atravesar | `['torso','head']` |
| `viento` | cuánto le afecta el viento del clima (0 = nada) | 1 (por defecto) · pelo corto 0.5 |

La física es Verlet en el mundo:
- la tira se queda atrás al arrancar y se pasa al frenar;
- sube al saltar y rebota al caer;
- la empuja el viento del clima en su dirección real (la misma de la lluvia), con ráfagas; con viento fuerte la punta aletea y se levanta;
- con lluvia la tela se moja de a poco: pesa más y flamea menos, y se seca lento cuando para;
- bajo techo no hay viento ni lluvia;
- no atraviesa el torso ni la cabeza;
- en las pausas de golpe se queda quieta;
- si el personaje se teletransporta, vuelve a su forma.

## Modelos hechos en BBS / Blockbench (`.bbs.json`)

Si el accesorio ya está modelado, se usa tal cual, con su textura:

```js
CF_ACCESORIO({
  id: 'lentes', personaje: 'javi',
  modelo: { json: 'personajes/javi/Accesorios/lentes/model.bbs.json', textura: 'personajes/javi/Accesorios/lentes/texture.png',
            hueso: 'head', pos: [0, 1, 0], escala: 1 },
});
```

- Se leen los cubos con su UV por cara (`front/back/left/right/top/bottom`) y los giros (`rotate`).
- El modelo BBS mira a -Z, así que se gira media vuelta solo.
- Con `pos` (en px) se acomoda si queda corrido; por ejemplo, los lentes de Javi necesitaron +1 en y.
- Si el modelo viene de una película de BBS (`parts` del actor, por ejemplo `Items Sekza/5 Cosmeticos/Nalgas` pegado al hueso `low_body`), se usa su `.bbs.json` y como textura la skin del personaje; `low_body` es el hueso `torso` con `pos: [0, 0, 0]` (y = 0 es la cintura). Ejemplo: `personajes/sekza/Accesorios/nalgas/`.
- Si el accesorio venía pintado en la skin, hay que borrarlo de `skin.png` y guardar la original en la carpeta del accesorio.

## Accesorios que se caen

Funciona con accesorios de tipo `modelo`. Se agrega `caida` al accesorio:

```js
caida: { golpe: 0.04, fuerte: 0.3, umbral: 10, ragdoll: 0.55, vuelta: 4.5 }
```

- **Probabilidad de caerse:** `golpe` es la de un golpe normal, `fuerte` la de un golpe de `umbral` o más de daño (habilidades, remates) y `ragdoll` la de cuando el personaje entra en ragdoll.
- **Al caerse:** sale volando con el impulso del personaje, gira, rebota en el piso y queda acostado.
- **Con viento:** mientras está en el aire, el viento lo arrastra un poco.
- **Al volver:** pasados `vuelta` segundos aparece otra vez en su lugar con un pequeño "pop". Después de volver tarda 2,5 s en poder caerse de nuevo.
- **Para probarlo:** `CF_A.ACCESORIOS.soltar(G.player, 'lentes')`, o `window.CF_FORZAR_CAIDA = true` hace que el próximo golpe lo tire seguro.

## Accesorios especiales (código propio)

Para algo que necesita lógica propia (como la capucha de Javi, que se pone sola cuando llueve):

```js
CF_ACCESORIO({ id: 'capucha', personaje: 'javi', update(f, m, dt, T) { /* ... */ } });
```

Si necesita las funciones de `game.js`, se registra desde un `CF_HABILIDADES` (ver `js/capucha.js`).

## Opciones de todo el accesorio

- `brillo`: brillo especular (por defecto 0.3).
- `emisivo: true`: brilla en la oscuridad con el bloom.
- `luz: true` (en una pieza o cadena): esa parte brilla siempre (lentes, rubíes, LEDs); `luzFuerza` en el accesorio la hace más fuerte (por defecto 1.6). Estilo `lente` para el punto blanco del centro.
- `cuando(f)`: devuelve `false` para ocultarlo; por ejemplo `f => f.awak > 0` para que solo salga en la ulti.

## Ejemplos

- `personajes/redbird/Accesorios/visor/`: correa del visor con emisores de rubí que brillan (`luz: true`).
- `personajes/redbird/Accesorios/chaqueta/`: hombreras, cinturón y faldón con física que no atraviesa las piernas.
- `js/capucha.js`: la capucha de Javi (accesorio especial).
