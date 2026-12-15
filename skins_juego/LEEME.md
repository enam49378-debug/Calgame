# Skins del juego (con modelo, estilo Fortnite)

No son personajes: son aspectos que se ponen sobre **cualquier** peleador (pestaña SKIN → "SKINS DEL JUEGO")
y usan todas sus animaciones, armas y cosméticos. Los demás jugadores también la ven (va en la presencia como `sm`).

## Agregar una skin nueva

```
python tools/skin_modelo.py <modelo.bbmodel> <id> "<Nombre>"
```

- El `.bbmodel` debe tener los huesos `head`, `body`/`torso`, `right_arm`, `left_arm`, `right_leg`, `left_leg`
  (los sub-huesos como antebrazo, falda o pelo se hornean dentro de su parte).
- Copia el modelo y la textura a `skins_juego/<id>/` y escribe `js/graficos/skins_modelo.js`.
- Después, subir la versión de `skins_modelo.js` en `index.html` (`?v=N`).

Skins actuales: **Ali** (`ali`).

## Vida de la skin (js/graficos/materiales_peleador.js)

- **Piezas sueltas**: los sub-huesos de `MOVIBLES` en `tools/skin_modelo.py` (pelo, falda, moño, ojos, cejas, boca) quedan
  como grupos aparte. `SKM_FIS` les da física (se quedan atrás al acelerar, cuelgan con la gravedad; la falda la empujan las piernas).
- **Ojos**: parpadean (a veces dos veces), miran de reojo o a la cámara y se entrecierran al recibir un golpe.
- **Estilo**: `SKM_ESTILO.<id>` se suma a la pose de TODAS las animaciones (Ali: caderas, rodillas juntas, cabeza ladeada).
- **Clips propios** (`js/graficos/skins_ali.js`, `clip(nombre, personaje)`): Ali reemplaza solo los básicos —idle, caminar/correr
  (adelante, atrás, izquierda, derecha), dashes (`esquive*`) y los M1 (`combo_*`, sacados del combo de Javi pero torpes y sin
  girar la lanza)—. Habilidades, ulti y lo demás siguen con los clips del personaje. `sinGiroLanza: true` apaga el giro de la lanza.
- Probar desde la consola: `CF_SKM_COMPORT.ali.probar(modelo, 'caida' | 'malabar' | 'lentes' | ...)`.

## Voces, entradas y caras
- **Sin voces:** con cualquier skin del juego puesta no suenan las voces del personaje (casi todas dicen su nombre): ni en la pelea, ni en las habilidades, ni en el menú. Los efectos de sonido sí.
- **Entradas propias:** si el comportamiento de la skin (`CF_SKM_COMPORT.<id>.clip`) devuelve `entrada_mundo`, `entrada_menu` o `lucimiento`, reemplazan a la entrada al mundo, la del selector y el lucimiento del personaje. Ali tiene las tres en `js/graficos/skins_ali.js`.
- **Caras:** `skmExpresion` (en `materiales_peleador.js`) mueve párpados, cejas y pupilas de la skin según, en este orden:
  1. la cara del clip propio (`clip.ojos(t)`, por ejemplo con `conCara` en `skins_ali.js`);
  2. los ojos de los clips del personaje y de los emotes (`f.eyeAnim`, el formato de los ojos de Javi);
  3. lo que está haciendo: enojada al atacar, ojos chinos felices en el lucimiento o la victoria, mareada, susto cuando la agarran o sale volando.
