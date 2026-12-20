# Versión móvil (teléfono)

- **Detección:** `TOUCH.enabled = matchMedia('(pointer: coarse)')` en `js/game.js` (sección "Controles táctiles"). Controles: `#touch-controls` (joystick, botones, menú ☰).
- **Estilos:** `css/mobile.css`. La sección 6 ("REDISEÑO MÓVIL v2", al final) manda sobre las anteriores:
  joystick izquierda; GOLPE/ESQUIVA/BLOQUEO/SALTO/ULTI a la derecha (≥54 px); habilidades 1-4 abajo al centro entre joystick y botones (en vertical, centradas encima de los botones); emotes (`#emtouch`) sobre el joystick; menú vertical con cabecera en dos filas y rejilla de una columna.
- **Cámara:** un dedo libre arrastra para mirar (`TOUCH.lookId`); un **segundo dedo** libre hace **zoom por pellizco** (`TOUCH.pinchId`), con los mismos límites que la rueda del mouse (`cam.dist` 2.8–14). Al soltar un dedo, el otro sigue mirando. Los dedos sobre joystick/botones no cuentan (cada puntero tiene su id).
- **Zoom nativo bloqueado:** viewport `user-scalable=no`, `touch-action` (`pan-x pan-y` en general, `none` en partida) y `gesturestart/change/end` con `preventDefault` (iOS Safari).
- Botones movibles: menú ☰ → "Ajustar botones" (se guarda en `cf_touch_layout_v1`).
- **Estilo boceto (v3):** los controles táctiles usan el mismo lenguaje que el HUD de PC (`css/hud_boceto.css`): fichas cuadradas inclinadas, borde negro de 3 px, sombra dura `4px 4px 0 #000` y el color del personaje (`--bk-acc`). Íconos en SVG de trazo grueso (`TOUCH_ICON` en `js/game.js`), sin emojis. Al apretar, la ficha "se hunde" (se mueve 3 px y pierde la sombra).
- **Paneles:** en pausa o con un panel abierto se oculta el HUD de PC que asomaba detrás; Opciones → Controles muestra cómo jugar con el dedo en vez de la lista de teclas; la rueda de emotes se achica para caber (`#emw .ring`); botón "Volver" de Jugadores sin "Tab / Esc" y de 44 px.
- La sensibilidad de cámara de Opciones también se aplica al arrastre táctil.
