# Registro de versiones

El número de versión tiene tres partes: **grande.medio.pequeño** (por ejemplo 1.6.0).
- **Pequeño** (1.6.1): arreglos.
- **Medio** (1.7.0): contenido o funciones nuevas.
- **Grande** (2.0.0): un cambio de fondo en el juego.

El número actual se ve abajo a la derecha del juego y se manda a los demás jugadores de la sala:
si dos jugadores tienen versiones distintas, el juego avisa para que recarguen con **Ctrl+F5**.
Cada actualización se sube con su número en el mensaje del commit (por ejemplo `v1.6.1: ...`).
Para cambiar la versión: `GAME_VERSION` en `js/game.js`, el texto de `#gamever` en `index.html` y una entrada nueva aquí.

---

## v1.17.1 · 2026-12-05 · Cartel con memes, videos y GIF
- **Cartel del centro comercial**: 22 anuncios nuevos de la comunidad (memes y capturas).
- **Videos y GIF en el cartel**: acepta video MP4/WebM (sin sonido, en bucle, se pausa al cambiar) y GIF o WebP animado (antes solo se veía el primer cuadro). Cada anuncio puede tener su propia duración (`dur`). Desde la consola: `CF_CARTEL.agregar({...})` y `CF_CARTEL.mostrar(n)`.

## v1.17.0 · 2026-12-05 · Redbird rehecho, ragdolls naturales y tráiler
- **Redbird rehecho**: animaciones anime en combos, esquives y habilidades; habilidades nuevas (Rayo Óptico, Rebote Táctico, Furia del Visor, Retroceso Láser) con remates y efectos propios.
- **Wall combo**: Javicubito y Redbird tienen remate contra la pared, sincronizado en multijugador.
- **Ejército de Lanzas (ulti 2 de Javi)**: antes de saltar, Javi se prepara: dos saltitos, respira hondo y se agacha como un resorte (animación nueva `awk2_ejercito_prep`).
- **Ragdolls más naturales**: caen con más peso, sin sacudidas frenéticas, giran menos en el aire y rebotan menos contra los muros.
- **Carga de la pelea**: ya no se congela si cambias de pestaña mientras carga.
- **Buscadores**: robots.txt, sitemap, verificación de Google Search Console y metadatos para calfight.vercel.app.
- **Tráiler**: herramientas para grabar el tráiler desde el propio juego (`tools/trailer/`): pelea jugada, cinemáticas, montaje, miniaturas e imágenes para YouTube. Guía de publicidad en `docs/PUBLICIDAD.md`.

## v1.16.0 · 2026-12-03 · Rendimiento, gráficos y efectos anime
- **Rendimiento para cualquier equipo**: nuevo `js/graficos/rendimiento.js`. El juego detecta tu equipo (GPU, núcleos, RAM, teléfono) y elige solo la calidad: **Ultra** (nuevo), Alta, Media, Baja, Mínima o Ultra baja.
- **Más FPS**: distancia de dibujado por calidad (lo lejano se tapa con niebla y no se dibuja), las matrices de lo oculto que no se mueve ya no se recalculan (de 3,5 ms a ~1 ms por cuadro), partículas en lotes instanciados (235 partículas en 26 llamadas de dibujo), faroles invisibles de día ya no se dibujan, props más cerca en calidades bajas y mar/playa/tráfico a medio ritmo en Mínima y Ultra baja.
- **Sin tirones**: el modo Auto, en plena pelea, primero baja la resolución y recorta distancia, partículas y sombras sin recompilar shaders; cambiar de nivel queda para el final.
- **Precarga al entrar a la primera pelea**: texturas, shaders del mapa y peleadores, efectos, sombras y posprocesado se preparan en la pantalla de carga (girar la cámara al empezar: de 27 ms de pico a 13 ms).
- **Límite de FPS arreglado**: ya no queda trabado en 60. Por defecto va sin límite (lo que dé tu pantalla) y el límite es una opción aparte del preset (30 a 240 FPS).
- **Menú de gráficos**: Ultra, distancia de dibujado, cantidad de partículas, resolución dinámica, escala 50–100 %, y una línea con tu equipo, el nivel recomendado y los FPS en vivo.
- **CalFight.exe**: abre Chrome/Edge sin tope de 60 FPS, con la GPU dedicada en laptops y sin ahorro de energía (`tools/launcher/CalFight.cs`).
- **Efectos de partículas estilo Roblox**: emisor nuevo (`js/graficos/emisor_rbx.js`) con texturas dibujadas (`assets/vfx_dibujadas/`) y el comportamiento exacto de 230 efectos (`js/graficos/vfx_rbx_datos.js`, generado con `tools/vfx/rbxl_a_vfx.py`).
- **Cráteres**: rocas que se apoyan en el suelo o el muro de verdad, con 6 formas distintas (anillo, roto, medio anillo, astillas, fisuras, doble) que dependen de la fuerza del golpe; los golpes débiles no levantan rocas. Sale humo del color del material golpeado.
- **Javi**: animaciones estilo anime en habilidades, ulti e intro; Ejército de Lanzas mejorado (salto, cámara táctica, lluvia de lanzas, caída) y nuevos remates.

## v1.15.1 · 2026-12-01 · CalFight Studio: editor de mapa
- **Rediseño de menús, etapa 1 (selector de personajes)**: nuevo estilo base `css/tema_bg.css` con el look del inicio (vidrio azul de noche, bordes de cristal, amarillo para la acción principal, esquinas cortadas en diagonal). El selector de agentes, su ficha (Base, Habilidades, Skin y Sala), la tira de cambio rápido y PELEAR ya lo usan; las funciones tipo Zenless Zone Zero no cambian. También en celular.
- **Rediseño de menús, etapa 2**: Skin y Sala, el Libro de habilidades (Guía de combate) y Ajustes pasan al tema battlegrounds. El acento verde lima de todos los menús viejos ahora es amarillo y sus fondos son vidrio azul (variables `--hot` y `--panel` en `css/tema_bg.css`); campos, selectores, casillas, botones y ventanas comparten el mismo estilo y entran con una animación corta.
- **Rediseño de menús, etapa 3**: Pausa (título "PARTIDA EN PAUSA", opciones en fila que se deslizan con flecha y entran escalonadas), Resultados ("RESULTADOS" + título que entra con golpe, tabla en vidrio con tu fila resaltada en dorado y filas escalonadas) y Salir de la sala (vidrio con acento rojo de peligro). Los botones de las ventanas de JUGAR también pasan a esquinas cortadas.
- **Rediseño de menús, etapa 4**: las pantallas de carga (al abrir el juego y al entrar a partida) pasan de atardecer morado a noche azul: ciudad con ventanas azules y doradas, luna de cristal, cubos azules y barra amarilla. Amigos, Cuenta (iniciar sesión, crear cuenta, tarjeta de perfil y editor) y la ficha pública de jugador cambian el verde lima por amarillo y los grises por azul noche, con ventanas de vidrio.
- **Menú principal nuevo (estilo battlegrounds)**: el fondo ahora es la Plaza del Cristal de noche (antes era la playa al atardecer). Dos tomas con el botón ESCENA: Javi sentado en la plaza mirando el Cristal Aurora, o en una banca del borde con el Cristal a lo lejos. Los rayos de luz salen del Cristal y el color es frío de noche. Se quitaron del inicio las gaviotas, el vuelo de Sekza y los cameos de la playa. Interfaz: logo arriba a la izquierda, cuenta arriba a la derecha con un panel de NOVEDADES, JUGAR grande abajo al centro con AJUSTES · ESCENA · AMIGOS debajo, anuncio y Discord abajo a la izquierda y la música abajo a la derecha; todo con vidrio oscuro y bordes de cristal azul, y la ventana de JUGAR con el mismo estilo. En celular se mantiene el diseño de siempre.
- **Aura y partículas de energía (Javi)**: nuevo módulo `js/graficos/aura_aaa.js`. Al despertar con la ulti, Javi se envuelve en llamas azules que siguen la silueta exacta de su cuerpo y de su lanza (se dibuja la silueta en una textura aparte, se difumina y se deforma con ruido hacia arriba), con contorno blanco brillante, lenguas de fuego que se sueltan, brasas, rayos que saltan del cuerpo con ramas y destellos, brillo en el suelo y una corona de llamas al encenderse. Sus golpes sueltan destello, chispas, llamas y rayos; las estocadas dejan fuego a lo largo de la lanza. Partículas instanciadas en una sola llamada de dibujo, que se estiran con el movimiento y respetan el hitstop. En gráficos bajos se reduce y en los mínimos se apaga el aura de silueta. Banco de pruebas: `tools/vfx_lab.html`. Cualquier personaje con `auraAAA: true` usa el aura con su color. Además: el aura se aviva con cada golpe y estocada, sus llamas quedan atrás como estela al correr o embestir, se desprenden lenguas sueltas por arriba, rayos finos recorren la superficie del cuerpo todo el tiempo y suben partículas de energía desde el suelo.
- **Exportar a Roblox**: botón "A Roblox" en CalFight Studio. Descarga `CalFight_Aurora.rbxlx` (proyecto de Roblox con cajas, cilindros, esferas y planos como piezas nativas, ordenadas en modelos con el nombre de cada objeto) y `CalFight_Aurora_mallas.glb` (lo demás: edificios, copas, adornos, con colores y texturas) para el Importador 3D. Escala x2.65.
- **CalFight Studio** (`editor.html`, o `Abrir_Studio.bat`): el editor de mapa ahora es una página aparte con diseño tipo Roblox Studio. Usa el mismo motor del juego, así que los modelos se ven igual que en la partida. Barra de herramientas por grupos (Archivo, Edición, Transformar, Ver), **Explorador** en árbol con búsqueda y etiquetas (copia, borrado, movido), panel de **Propiedades** (posición, giro y acciones) y barra de estado con cambios sin guardar. Guarda en `config/mapa.json`; **Probar** abre el juego en otra pestaña con el editor abierto. Solo el dueño (localhost o clave de desarrollador).
- Primera etapa: mueve, gira, duplica y borra edificios y props de Blockbench, con deshacer y rehacer. Siguientes etapas: que también se muevan los árboles, farolas, bancas y lugares generados por código, y una biblioteca para agregar piezas.
- **El editor ahora muestra el mapa nuevo** (muralla, Cristal Aurora, caminos, lugares nuevos y sin playa); antes mostraba el viejo.
- **Se pueden elegir y mover más cosas con el clic:** props de la ciudad (hidrantes, tachos, conos, cajas, macetas, sillas), bancas, farolas, arcos de acceso, obeliscos, antorchas, carpas, fogata, troncos, cajas, columnas y altar de las ruinas, portales y farolillos de las puertas, y el Ring de Práctica. Aparecen en el Explorador en «Objetos del mapa»; al moverlos o girarlos su colisión los acompaña, y al borrarlos desaparecen del juego. Duplicarlos llega en la siguiente etapa; los árboles todavía no se pueden elegir.
- **Lo que guardas en el editor ahora lo ven todos los jugadores:** `config/mapa.json` lo lee cualquiera (antes solo el dueño).
- **Movimiento en tiempo real:** los modelos que tenían la matriz congelada (edificios y props de Blockbench) ahora se mueven mientras los arrastras.
- **Tamaño en X, Y y Z:** los objetos del mapa se pueden agrandar y achicar (panel Propiedades, con opción Proporcional, botones Agrandar y Achicar 10%, o las teclas `[` y `]`). La colisión cambia de tamaño con ellos y todo se guarda en `config/mapa.json`.
- **Más cosas para mover:** todos los **árboles** del mapa (cada uno con su tronco, raíz, copas y colisión), el **monumento de campeones** con su cartel, además de lo anterior.
- **Sistema de caminos:** el paseo sur, las calles este y oeste y el camino perimetral ahora son caminos editables. Botón **Camino** (tecla `C`): haz clic en el suelo para poner puntos, doble clic o Enter para terminar. Cada camino tiene ancho, material (asfalto, losas, concreto, tierra o césped), borde de neón y marcas doradas; se mueve y gira entero, se arrastran sus puntos (bolitas amarillas), se agregan puntos con doble clic y se pueden duplicar. **Reemplazar:** borra uno de los caminos originales y traza el tuyo, o cámbiale el material. Los caminos creados salen para todos los jugadores.

## v1.15.0 · 2026-11-29 · Rediseño: Ciudad Aurora estilo Battlegrounds
- **Mapa rediseñado:** Cristal Aurora animado en el centro de la plaza (gira, flota, anillos orbitales, fragmentos que orbitan y haz de luz), 4 arcos redondeados de acceso, 4 obeliscos, líneas de energía en el suelo, cintas de aurora boreal que se mueven y luciérnagas de energía.
- **Muralla del mundo:** pared alta y larga alrededor de todo el mapa (64 tramos, pilares con cristal y franjas de neón) que tapa el borde; lomas verdes al pie, camino perimetral con farolas y más de 90 árboles.
- **Muralla sólida:** ya no se puede atravesar ni subir a las lomas de afuera (anillo de colisión de 80 m de alto).
- **Modelos:** árboles, arbustos, muros y monolitos de la arena, bancas y props mantienen sus modelos originales; los árboles nuevos de la muralla y del Paseo Sur usan el mismo modelo de la ciudad.
- **Destinos y claros con sentido:**
  - **Puerta Sakura** (final de la calle oeste): plaza de losas, torii con cartel, cerezo con pétalos que caen, farolillos de piedra y bancas.
  - **Puerta de la Selva** (final de la calle este): portal de troncos con cartel, árbol anciano rodeado de piedras, antorchas con fuego animado y troncos para sentarse.
  - **Claro de las Ruinas** (noroeste): columnata rota de 8 columnas (con dos huecos), altar escalonado, obelisco inclinado, columna caída y escombros.
  - **Campamento** (noreste): fogata animada, dos carpas, troncos para sentarse, cajas y antorchas.
  - **Detrás de la Torre Aurora:** paseo corto con farolas hasta el Lago Aurora.
  - **Ring de Práctica** (lona azul, postes y cuerdas) con gradas a los lados, en su propio claro al este del parque (antes chocaba con el Lago Aurora).
  - Todo con colisión, sin tapar los puntos de aparición, y el bosque se abre alrededor (zonas reservadas).
- Carpas del campamento con forma de carpa de verdad (prisma con entrada), fogata con tres llamas y brasas, cerezo de la Puerta Sakura más chico y de rosa más claro.
- Las bancas del Barrio Sakura (vista privada) ya no aparecen sobre la calle oeste en la partida, y ninguna banca pública se pone sobre un camino.
- **Arreglo: la canción del emote Teto Birdbrain no sonaba.** Al arrancar el audio se borraba quién estaba bailando y al cuadro siguiente la canción se daba por terminada.
- **Nada choca con los caminos:** el bosque, arbustos, rocas, ruinas y troncos caídos ya no se plantan sobre el camino perimetral, el paseo sur ni las calles este/oeste (zonas reservadas con margen según el tamaño de cada cosa). Las farolas de los caminos usan el mismo modelo que las de la plaza y no caen en los cruces.
- **Caminos que conectan:** el paseo sur y nuevas calles este y oeste salen de las puertas de la plaza y desembocan en el camino perimetral. El viejo paseo marítimo ya no llega a chocar con la muralla y se quitó la cubierta de madera del muelle.
- **Muralla sólida y fiel al modelo:** el anillo de colisión ahora sigue exactamente la cara interior de la muralla y los pilares también son macizos.
- Arreglo: error al cargar (`CapsuleGeometry` no existe en esta versión de three.js); las gaviotas ya no aparecen en la partida.
- **Paseo Sur coherente:** se quitó el arco del muelle y el sur ahora continúa el eje de la plaza: paseo con neón y marcas doradas, farolas, hileras de árboles, jardineras redondas y una puerta en arco al fondo, espejo de la Torre Aurora (se reemplazó el estanque).
- La playa también deja de bloquear con colisiones invisibles (muelle, etc.).
- **Sin playa en la partida:** la playa, el mar y sus eventos ya no existen en Ciudad Aurora (siguen en el título). El sur ahora es césped con un estanque con isla. El sistema de eventos sigue funcionando.
- **Props:** ahora son macizos (colisión), más grandes y anchos (a la altura del jugador), con ubicaciones nuevas, y **ya no salen volando al caminar o correr contra ellos**: solo reaccionan a los ataques y a los lanzamientos.
- **Colisiones:** pedestal y cristal, pilares de arcos, obeliscos, farolas, árboles y borde del estanque son sólidos.
- **Javicubito: sonidos anime (estilo Battlegrounds), no más tonos de arcade.** Motor nuevo `js/audio/sfx_anime.js`: cada sonido se arma en capas (aire filtrado, metal de lanza, golpe grave con saturación, chisporroteo eléctrico, trueno y reverb corta) y se prepara una sola vez. Javi los usa en el combo M1 (corte de lanza e impactos ligero, medio y pesado), en sus 4 habilidades y en la ulti (silbido de cada lanza que cae, perforación, y meteoro, explosión y trueno de la lanza gigante). Cada sonido `an_*` se puede reemplazar por un archivo real desde el editor de audio.
- **Javicubito: cada sonido según lo que hace la habilidad y en el momento de la animación.** Cargas eléctricas suenan a carga, las estocadas a perforación, los barridos pesados a corte pesado, el lanzamiento en picado a meteoro y los remates de rayo a trueno. Todos los golpes de sus habilidades (y de las de despertar y sus coreografías) usan los impactos anime en vez de `hit`/`heavy` de arcade.
- **Javicubito: sonidos más realistas (anime, pero no fantasía).** Cortes como aire real, golpes con chasquido y golpe sordo (sin tanto bajo de explosión) y lo eléctrico queda de fondo. Sonidos reales nuevos: arrastre del cuerpo raspando el suelo, cuerpo que cae, agarre de ropa, pisadas y piedritas/escombros. En la variante 1→2 (Arrastre Relámpago) se oye el agarre, el azote contra el suelo, el raspado continuo, las pisadas de Javi y las piedras en cada raspón; clavar o arrancar la lanza, los cráteres y las lanzas de la ulti también levantan escombros.
- **Todos los sonidos del juego, realistas.** Se rehicieron los que aún sonaban a fantasía (shing de lanza, estocada, carga y chispazo eléctrico como arco real, trueno, caída de meteoro como ráfaga de aire, explosión contra el suelo, lanza que vuelve con palmada al atraparla) y se reemplazaron los sonidos de arcade generales del juego: bloqueo, bloqueo pesado, guardia rota, contraataque, dashes (con pisada y grava), salto, KO (cuerpo que cae), activar la ulti, teletransporte, rayo, fuego y hielo. Si una clave tiene un archivo propio en el editor de audio, se respeta.
- **Javicubito: efectos pulidos.** Chispas eléctricas en cada golpe limpio del M1 y destello de impacto en el remate; la lanza gigante de la ulti deja un cráter de grietas.
- **Anuncios que no molestan (preparados, apagados hasta tener cuenta).** Solo en dos lugares: en la pantalla de carga antes de la pelea (nunca en la primera de la sesión, después cada 3 entradas, saltable a los 3 s) y en el botón del menú de inicio «VER ANUNCIO · APOYAR EL JUEGO», que da un emote o cosmético al azar que aún no tengas (cada 10 min, máximo 3 por día). Nada a los costados ni durante la pelea. Se configura en `config/anuncios.js` (`proveedor: 'ninguno'` hasta tener la red de anuncios); en localhost se ve un anuncio de prueba. Si el anuncio no carga, el juego sigue igual.
  - **Google AdSense conectado:** código de verificación en `index.html`, `ads.txt` en la raíz y dominios de Google permitidos en la seguridad de la página. Los anuncios automáticos de AdSense quedan apagados. Los del juego usan los anuncios para juegos de AdSense (`adBreak`: «next» en la carga y «reward» en el botón), y se encienden con `adsense.juegos: true` en `config/anuncios.js` cuando Google los habilite. Mientras corre un anuncio, el juego se calla.
- **Rediseño de personajes:** por ahora solo Javicubito está activo; los demás están desactivados (no borrados). Para volver a activarlos: `ROSTER_ACTIVO` en `js/game.js`.

## v1.14.0 · 2026-11-23 · Código ordenado y arreglos
- **Código más ordenado:** `js/game.js` bajó de 17.700 a unas 15.400 líneas. Las partes que estaban mezcladas ahora viven en su propio archivo, con el mismo patrón de `js/graficos/` (fábricas que `game.js` crea en su lugar, sin exponer nada en la consola):
  - `js/ui/`: ventanitas (alert, confirm y prompt) y minimapa.
  - `js/editores/`: editores de mapa, audio, animaciones y expresiones (modo desarrollador).
  - `js/modos/voley.js`: el minijuego de vóley playa.
  - `js/graficos/armas.js`: lanza, cetro, espada de vóxeles y ojos brillantes (antes estaban metidos dentro del editor de expresiones).
- **Clima: un solo código para el juego y el servidor** (`js/ambiente.js`). Antes eran dos copias que se habían separado.
- **Arreglo: el clima en multijugador en Selva Esmeralda y Valle Sakura.** El juego usaba el ciclo de clima del mapa y el servidor el de Ciudad Aurora, así que entre paquete y paquete el clima saltaba. Ahora el ciclo viaja dentro del estado y todos usan el mismo.
- **Arreglo: el botón para llamar a la ballena** tiraba un error si el juego estaba en pausa.
- **Arreglo: el número del zoom del minimapa** en Opciones no cambiaba al mover el control.
- **Arreglo: cerrar el editor de animaciones** sin haberlo abierto tiraba un error.
- Limpieza: se quitó la sala P2P vieja (usaba una librería que ya no se carga y nadie la llamaba), una propiedad rota de la API de habilidades (`_v`) y entradas repetidas en esa API.
- Nuevo efecto para coreografías: `fx: 'screenbreak'` (la pantalla se rompe como vidrio y se desvanece).
- Herramientas nuevas en `tools/refactor/` para seguir separando `game.js` de forma segura, y `npm run revisar` para buscar nombres que no existen (errores que solo saltan al ejecutarse esa línea).
- Servidor: `servidor_oracle/subir_a_oracle.ps1` ahora también sube `js/ambiente.js` (hay que volver a correrlo para que el servidor use el clima compartido).

## v1.13.0 · 2026-11-21 · Cielo, nubes, sombras y arreglos
- **Arreglo: el botón Amigos no aparecía** dentro de la partida (la pantalla de título lo dejaba invisible). Ahora sale en la barra de arriba junto a Guía.
- **Arreglo: el cielo rojo de Redbird (Ojo del Cosmos)** se veía como un disco rojo cortado porque la cúpula del cielo crecía más allá de lo que alcanza la cámara. Ahora no cambia de tamaño.
- **Delay entre jugadores:** los ataques y habilidades de los demás ahora se muestran con el mismo retraso que su cuerpo (antes salían un poco adelantados y parecía que el jugador iba atrasado).
- **Sombras:** cubren una zona más grande alrededor del jugador, así que de lejos ya no desaparecen tan pronto.
- **Playa:** menos brillo en la arena y en objetos claros (menos bloom de día y arena un poco más oscura).
- **Cielo y ciclo día/noche:**
  - Las transiciones de color del cielo, la niebla y las nubes son continuas (antes cambiaban de golpe al pasar de día a noche).
  - El atardecer y el amanecer duran más (unas 2 horas del juego en vez de 1).
- **Nubes nuevas:** 30 racimos de bloques con base y bultos, más altas y repartidas por un área más grande. Cambian de color con la hora (blancas, rosadas al atardecer, azules de noche, grises con tormenta) y se mueven más rápido con viento.
- Servidor: el instalador funciona también en máquinas ARM y ajusta el límite de memoria según la RAM.

## v1.12.2 · 2026-11-21 · Arreglo: conexión al servidor global
- La política de seguridad de la página (CSP) bloqueaba las consultas al servidor de Oracle y por eso el juego no lo detectaba y seguía usando los relés. Ahora la dirección del servidor está permitida.
- Si algún día cambia la dirección del servidor en `config/servidor.js`, también hay que ponerla en `connect-src` de `index.html`.

## v1.12.1 · 2026-11-21 · IP fija del servidor
- El servidor de Oracle ahora tiene una **IP pública reservada** (163.176.41.73), que no cambia aunque se apague la máquina. El juego usa `https://163-176-41-73.sslip.io`.

## v1.12.0 · 2026-11-21 · Inmunidad, ping y protección
- **Arreglo: inmunidad al minimizar o salir de la ventana.** Cuando el navegador frenaba el juego, el jugador se quedaba congelado con su tiempo de invulnerabilidad y su ragdoll, y nadie podía pegarle ni matarlo. Ahora, en línea, el juego sigue simulando lo que pasa en segundo plano (por ejemplo, los tiempos y la vida siguen corriendo), así que sigue recibiendo golpes y puede morir.
- **Arreglo: inmunidad con la Guía abierta en línea.** Abrir la Guía ya no da invulnerabilidad en una sala en línea (en solo sigue igual).
- **Ragdoll con límite:** un ragdoll no dura más de unos 3 s para quien lo ve ni para el servidor, aunque el otro jugador se quede congelado o haga trampa.
- **Ping y delays:** con servidor se mandan 30 actualizaciones por segundo (antes 25) y el retraso de suavizado de los otros jugadores es menor; el servidor de Oracle usa una red más rápida (BBR).
- **Protección del servidor:**
  - Detrás de Caddy todos los jugadores parecían venir de la misma IP (127.0.0.1), lo que rompía los límites por IP. Ahora se lee la IP real.
  - Máximo de 12 conexiones por IP y solo las páginas autorizadas (`ALLOWED_ORIGINS`) pueden abrir salas.
  - El puerto 8080 queda cerrado al exterior (solo se entra por HTTPS), el servicio corre con límites (memoria, permisos) y se instalan fail2ban (contra intentos de entrar por SSH) y actualizaciones automáticas de seguridad.
  - El árbitro ya no deja a nadie en ragdoll para siempre.

## v1.11.0 · 2026-11-21 · Sala global
- Botón nuevo en el menú de jugar: **SALA GLOBAL**. Te mete directo en una partida en línea con gente de todo el mundo, sin códigos.
  - Son copias de la misma sala (`global-1`, `global-2`, ...) con hasta 10 jugadores cada una.
  - Entra a la sala global que ya tiene más gente y todavía no está llena; si todas están llenas (o no hay ninguna), abre la siguiente.
  - Las salas globales son públicas y siempre con bots que rellenan los lugares libres.
- Las salas públicas y privadas con código siguen igual que antes.

## v1.10.1 · 2026-11-21 · Servidor de Oracle conectado
- El juego en internet ya usa el servidor de salas de Oracle Cloud (São Paulo) en `https://167-234-237-155.sslip.io`. Es la dirección de `config/servidor.js`.
- Si la IP pública de la máquina cambia (por ejemplo, al apagarla y encenderla), hay que actualizar esa dirección. Para evitarlo se puede reservar la IP.
- Si el servidor no responde, el juego sigue funcionando por relés como antes.

## v1.10.0 · 2026-11-21 · Servidor global configurable
- El juego ya puede conectarse a un servidor de salas que esté en otro sitio que la página (por ejemplo, la página en Vercel y el servidor en Oracle Cloud).
  - La dirección se pone en `config/servidor.js` (vacía = mismo sitio, como antes) o en el link con `?srv=https://...`. En localhost se sigue usando el servidor local.
  - Si el servidor configurado no responde, el juego sigue funcionando como antes (relés).
- El servidor responde con permiso de otros orígenes (CORS) también en las listas de salas, la información de sala y la comprobación de entrada.

## v1.9.1 · 2026-11-21 · Salto para combos
- **Cansancio de salto:** si saltas muchas veces seguidas, cada salto pierde fuerza (hasta la mitad). Se recupera si dejas de saltar un par de segundos. Así no se puede hacer bunny hop alto para escapar.
- **Salto guardado:** si pulsas saltar mientras estás en medio de un golpe, el salto se guarda 0,3 s y sale en cuanto termina el golpe.
- **Golpes en el aire:** mientras pegas en el aire caes muy despacio y avanzas un poco, para poder encadenar combos en el aire (con el uppercut y el downslam).
- El combo se reinicia si pasa más de 1,5 s sin pegar (antes 1,3 s).
- Referencia: se revisó el código de un battleground de Roblox (archivo bat.rbxl del usuario) para tomar valores y reglas, sin copiar su código.

## v1.9.0 · 2026-11-21 · Golpes básicos (M1) mejorados: downslam y uppercut
Inspirado en los battlegrounds de Roblox. Referencias: rblxguide.com (techs) y guías de combos de la comunidad. Los tiempos son una adaptación mía, no datos oficiales.
- **El cuarto golpe del combo ahora puede cambiar** (tras tres golpes):
  - **Downslam:** en el aire, cayendo (o con la tecla C), una patada hacia abajo que ignora el bloqueo y clava al rival en el suelo en ragdoll. Es un golpe de caída: impide el ragdoll cancel.
  - **Uppercut:** con el salto sostenido, subiendo (o en el suelo), un puño hacia arriba que levanta al rival y tú subes con él.
- **Ritmo del combo (cooldowns del M1):**
  - Golpes 1 a 3 más rápidos (0,29 s a 0,27 s) y más tiempo para continuar el combo (1,3 s).
  - Tras el cuarto golpe hay más recuperación (1,0 s); si el cuarto golpe falla, 0,3 s más. Un dash la acorta a 0,25 s.
  - Si pulsas el golpe un poco antes de poder, se guarda y sale en cuanto se puede (buffer de 0,16 s).
  - Cada personaje puede tener su propia velocidad de M1: Soru San (maza) más lento, SoyFrann y Berpol más rápidos.
- Arreglo: Frann y Berpol no tenían definido el uppercut y fallaba al saltar y golpear al cuarto golpe. Ahora usan uno genérico.
- La guía de controles incluye el uppercut y el downslam.

## v1.8.0 · 2026-11-21 · Bloqueo perfecto, Black Flash y embestida
Inspirado en los battlegrounds de Roblox. Las ventanas de tiempo son una adaptación mía de lo que cuentan guías de la comunidad, no datos oficiales.
- **Bloqueo perfecto:** si pulsas bloquear justo antes de recibir un golpe (ventana de 0,22 s desde que empiezas a bloquear), no recibes daño, el rival queda aturdido medio segundo y apareces con chispas rojas.
  - Para evitar el abuso de tocar bloquear sin parar, hace falta haber soltado el bloqueo al menos 0,5 s antes.
  - No funciona contra golpes que rompen la guardia.
- **Black Flash:** después de un bloqueo perfecto, tu siguiente golpe básico (M1) que conecta es un Black Flash durante 4 s: 2,4 veces el daño, rompe la guardia y tira al rival, con rayos negros y rojos y marco de impacto negro.
- **Embestida (dash de frente):** si el dash hacia adelante choca con un rival, le hace daño, lo aturde y lo arrastra mientras dura el dash. Si venías de tres golpes básicos (M1), lo manda rodando (*shove*).
- La guía de controles incluye las tres cosas.

## v1.7.0 · 2026-11-21 · Técnicas de movimiento y cámara
Inspirado en los battlegrounds de Roblox (The Strongest Battlegrounds). Referencias: rblxguide.com (guía de techs y de ragdoll cancel).
- **Dash cancel:** si haces dash y usas una habilidad (o la ulti) enseguida, la habilidad corta el resto del dash y sale al instante.
  - Dash hacia atrás (backdash cancel): conservas parte del retroceso; en el aire llegas más lejos.
  - Dash de lado (micro dash): el impulso queda más corto y rápido.
  - Los golpes M1 no cancelan el dash, y justo al terminar el dash hay una breve recuperación en la que no se puede pegar con M1.
  - Aparece un aviso (BACKDASH CANCEL, MICRO DASH o DASH CANCEL).
- **Ragdoll cancel:** estando tirado en el suelo, un dash de lado o hacia atrás (Q + A, D o S) te levanta al instante. Se puede usar una vez cada 30 s. El dash hacia adelante no sirve.
  - Los golpes pesados de caída (Mazazo, Ban Hammer, Hoja en Blanco y el salto con golpe al suelo de varios personajes) lo impiden.
  - Los bots también lo hacen, de vez en cuando.
- **Cámara que sigue la cabeza:** la cámara acompaña la cabeza del jugador, también durante sus animaciones. En cinemáticas y escenas no la sigue, y al volver al juego se recupera de forma suave. Se puede quitar con `camaraCabeza(false)` en la consola.
- La guía de controles del menú incluye las dos técnicas nuevas.
- Nota: el tiempo exacto de las ventanas y el enfriamiento del ragdoll cancel (30 s) salen de guías de la comunidad y no son datos oficiales del otro juego; se pueden ajustar.

## v1.6.2 · 2026-11-21 · Sombras e iluminación
- Las sombras ya no parpadean: la dirección del sol solo se actualiza en saltos invisibles en vez de rotar un poco en cada cuadro.
- Las sombras de los personajes se actualizan en cada cuadro cuando el juego va fluido (antes cada 2 o 3 cuadros, lo que las hacía temblar al moverse).
- En equipos buenos las sombras suaves usan el doble de resolución.
- Un poco más de luz de relleno y menos dureza del sol: las sombras ya no quedan tan oscuras.
- Nitidez por defecto más baja (de 0.9 a 0.45). Se cambia con `nitidez(valor)` en la consola.

## v1.6.1 · 2026-11-21 · Conexión
- Al entrar a una sala, si el primer intento de conexión falla se reintenta dos veces antes de mostrar el error.
- Se comprobó con dos jugadores en la misma sala que las habilidades, despertares y ultis de Soru San y SoyFrann se ven en el otro jugador sin errores.

## v1.6.0 · 2026-11-21 · Red y multijugador
- Ahora cada jugador manda su número de versión: si alguien tiene una versión distinta (o la caché vieja) aparece un aviso en el feed. Es la causa más común de modelos o habilidades que no se ven.
- Los emotes tienen respaldo: si el aviso de la acción se pierde por la red, el estado del jugador lo reproduce igual en los demás.
- Los cosméticos se vuelven a poner solos cuando el modelo del jugador cambia (transformaciones, skin que llega tarde) en vez de desaparecer.
- Reconexión más clara: avisa "Conexión perdida: reconectando…" y "Conexión recuperada", con espera creciente entre intentos.
- Número de versión visible en el juego y este registro de versiones.

## v1.5.2 · 2026-11-21 · Berpol y habilidades originales
- Personaje nuevo: **Berpol**, ataques de garabatos (todo se dibuja con tinta antes de hacer efecto).
- Soru San y SoyFrann con habilidades rehechas: mecánicas y animaciones por fases, originales.
- Se corrigió que el Faro de Soru y el Wallhack de SoyFrann ralentizaban en vez de acelerar.

## v1.5.1 · 2026-11-21 · Soru San y SoyFrann
- Personajes nuevos: **Soru San** (técnico de Minecraft vanilla, con maza) y **SoyFrann** (hacker).

## v1.5.0 · 2026-11-21 · Lanzamiento público y salas sincronizadas
- Todo lo de la vista privada pasa a ser público.
- Los bots de sala funcionan también sin servidor propio (por relés).
- Cambio de mapa, portales y eventos sincronizados en las salas; los bots hacen sus acciones visibles para todos.

## v1.4.0 · 2026-11-20 · Multijugador con código y capucha
- Entrar a una sala con código (con datos de la sala), crear sala con o sin bots, máximo 10 jugadores.
- Capucha de Javicubito con física y lluvia.
- Proyecto de Roblox con la ciudad exportada.

## v1.3.0 · 2026-11-18 a 2026-11-19 · Mapas y portales
- Tres mapas independientes (Ciudad, Selva, Valle) con rotación por tiempo.
- Portales del multiverso y más vida en los mapas.
- El Owner puede lanzar el portal cuando quiera; inicio con mejor color e iluminación.

## v1.2.0 · 2026-11-15 · Mundo ampliado
- Mapa grande con biomas y agua nadable tierra adentro.
- Ascensor vertical en la Torre Aurora y zonas nuevas; arreglos de choques entre edificios.
- Rendimiento: ocultar lo que no se ve, agrupar objetos y ajustar sombras.

## v1.1.0 · 2026-11-11 a 2026-11-14 · Estilo urbano
- Estilo visual urbano con sombreado de dibujo animado, niebla por altura, bloom, reflejos de lluvia y charcos de neón.
- Efectos de combate, impactos y paneles de cómic en la ulti.
- Puerta de actualizaciones privadas para el Owner.

## v1.0.0 · hasta 2026-11-10 · Base
- Peleadores, habilidades, ciudad en bloques, multijugador por salas, ranking, emotes y cosméticos.
- Texturas de la ciudad rehechas y colisiones de modelos ajustadas.
