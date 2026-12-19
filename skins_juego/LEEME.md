# Skins del juego (con modelo, estilo Fortnite)

No son personajes: son aspectos que se ponen sobre **cualquier** peleador (pestaña SKIN → "SKINS DEL JUEGO")
y usan todas sus animaciones, armas y cosméticos. Los demás jugadores también la ven (va en la presencia como `sm`).

## Agregar una skin nueva (un solo comando)

```
python tools/skin_modelo.py <modelo.bbmodel> <id> "<Nombre>"            # sale en la lista de skins
python tools/skin_modelo.py <modelo.bbmodel> <id> "<Nombre>" --oculta   # no sale en la lista: solo la usa el código
```

Eso es todo: copia el modelo y la textura a `skins_juego/<id>/`, escribe `js/graficos/skins_modelo.js`, sube solo su
versión en `index.html` y al final lista las **piezas sueltas** que encontró (las que tendrán cara o física).
No hace falta abrir el `.bbmodel` ni tocar JS.

**Requisitos del modelo** (el mismo rig de Ali/Noa/Chara):
- Huesos `head`, `body` con `torso`, `right_arm`, `left_arm`, `right_leg`, `left_leg` (antebrazo, canilla, etc. se hornean).
- **Ojos y cara (automáticos)**: si los huesos se llaman `eye_right_rig`/`eye_left_rig`, `pupil_rig_right/left`,
  `eyelid_upper_right/left` (y opcional `eyelid_lower_*`), `eyebrow_right/left` y `mouth_rig`, parpadean, miran, ponen
  caras según lo que hace el peleador y siguen la animación de ojos de los clips, emotes y cinemáticas (como la ulti de Rocket).
- **Física (automática por nombre del hueso)**, en `skmFisDe` de `js/graficos/materiales_peleador.js`:
  | nombre del hueso | cómo se mueve |
  |---|---|
  | `skirt_front/back/right/left` | falda: cae, se abre y la empujan las piernas |
  | `hair_back*`, `ponytail`, `braid`, `tail`, `cape`/`capa`, `cola` | largo: se queda atrás y cuelga |
  | `hair_side*`, `ear_*`, `oreja` | costados: se abren hacia afuera |
  | `bangs_rig` | flequillo: poco |
  | `necktie*`, `*locket`, `pendant`, `scarf`/`bufanda` | cuelga adelante y se balancea |
  | `ribbon*`, `bow*` | moño: rebota |
  Una pieza de física dentro de otra se mueve junto con la de afuera (la corbata entera). Para algo especial, agregar el
  nombre a `SKM_FIS` (manda sobre la regla automática) y, si el tool no la detecta, a `MOVIBLES` en `tools/skin_modelo.py`.
- Modelos más altos (como Noa) funcionan igual: los pies quedan en el piso y el cuerpo sube.

Skins actuales: **Ali** (`ali`), **Noa** (`noa`). Ocultas: **Chara** (`chara`, la usa la ulti de Rocket).

## Cambiar de modelo en medio de la pelea
`CF_SKM.montar(modelo, id)` pone una skin con modelo sobre un peleador ya armado y `CF_SKM.quitar(modelo)` lo deja como
estaba. Así Rocket pasa a **Chara** al despertar (`updateCharaFx` en `js/graficos/despertar_fx.js`, con cualquier skin)
y vuelve a su aspecto al terminar. La cinemática de la ulti también arma a Chara con este modelo.

## Vida de la skin (js/graficos/materiales_peleador.js)

- **Piezas sueltas**: los sub-huesos de `MOVIBLES` en `tools/skin_modelo.py` (pelo, falda, moño, ojos, cejas, boca) quedan
  como grupos aparte. `SKM_FIS` les da física (se quedan atrás al acelerar, cuelgan con la gravedad; la falda la empujan las piernas).
- **Ojos**: parpadean (a veces dos veces), miran de reojo o a la cámara y se entrecierran al recibir un golpe.
- **Estilo**: `SKM_ESTILO.<id>` se suma a la pose de TODAS las animaciones (Ali: caderas, rodillas juntas, cabeza ladeada).
- **Clips propios** (`js/graficos/skins_ali.js`, `clip(nombre, personaje)`): Ali reemplaza solo los básicos —idle, caminar/correr
  (adelante, atrás, izquierda, derecha), dashes (`esquive*`) y los M1 (`combo_*`, sacados del combo de Javi pero torpes y sin
  girar la lanza)—. Habilidades, ulti y lo demás siguen con los clips del personaje. `sinGiroLanza: true` apaga el giro de la lanza.
- Probar desde la consola: `CF_SKM_COMPORT.ali.probar(modelo, 'caida' | 'malabar' | 'lentes' | ...)`.

## Personalidad (clips propios) de cada skin
Cada skin puede tener su archivo `js/graficos/skins_<id>.js` que registra `CF_SKM_COMPORT.<id>` (cargarlo en `index.html`):
- `clip(nombre, personaje)`: devuelve clips con los nombres de Javi (`idle*`, `caminar*`, `correr*`, `esquive*`, `salto`, `caida`,
  `aterrizaje*`, M1 `combo_*`, `lucimiento`, `entrada_*`); lo que no devuelve sigue con el clip del personaje.
- `tick(m, dt, f)`: estado (tics del idle, cara: `m.skmS.cierre`, `pupX/pupY`, `boca`, `abiertos`).
- `estilo(m, pose)`: se suma a TODAS las animaciones (postura de la personalidad).
- Para una skin nueva: copiar `skins_noa.js` (el más simple), cambiar el id y ajustar poses y tics.

Hechas: **Ali** (`skins_ali.js`: tímida y torpe) y **Noa** (`skins_noa.js`: desvelado y calmado — encorvado, ojos a media
asta, se rasca la nuca, suspira, se pone los audífonos, cabecea dormido, se encoge de hombros; camina sin ganas, corre
eficiente, dashes y saltos suaves, M1 que carga lento y golpea seco; lucimiento: se acomoda la corbata).

## Con la ulti de Rocket
Cuando Chara toma el control, **cualquier aspecto** (Rocket normal, skin propia, Ali, Noa…) pasa al modelo de Chara, y al
terminar el despertar vuelve el que tenías (`updateCharaFx` en `js/graficos/despertar_fx.js`).

## Voces, entradas y caras
- **Sin voces:** con cualquier skin del juego puesta no suenan las voces del personaje (casi todas dicen su nombre): ni en la pelea, ni en las habilidades, ni en el menú. Los efectos de sonido sí.
- **Entradas propias:** si el comportamiento de la skin (`CF_SKM_COMPORT.<id>.clip`) devuelve `entrada_mundo`, `entrada_menu` o `lucimiento`, reemplazan a la entrada al mundo, la del selector y el lucimiento del personaje. Ali tiene las tres en `js/graficos/skins_ali.js`.
- **Caras:** `skmExpresion` (en `materiales_peleador.js`) mueve párpados, cejas y pupilas de la skin según, en este orden:
  1. la cara del clip propio (`clip.ojos(t)`, por ejemplo con `conCara` en `skins_ali.js`);
  2. los ojos de los clips del personaje y de los emotes (`f.eyeAnim`, el formato de los ojos de Javi);
  3. lo que está haciendo: enojada al atacar, ojos chinos felices en el lucimiento o la victoria, mareada, susto cuando la agarran o sale volando.
