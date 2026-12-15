# Arquitectura de Gráficos (`js/graficos/`)

Todo el sistema gráfico base se extrajo de `js/game.js` en **5 módulos autocontenidos** bajo `js/graficos/`, conectados mediante el espacio de nombres `window.CF_GRAFICOS`.

---

## 1. Mapa de módulos

| Archivo | Fábrica | Responsabilidad principal |
| :--- | :--- | :--- |
| [`motor_escena.js`](../js/graficos/motor_escena.js) | `CF_GRAFICOS.crearMotorEscena(dep)` | `WebGLRenderer`, mapeo de tonos (`TONOS`, `window.tonos`), `scene`, `camera`, luces base (`sun`, `HEMI`), domo de cielo anime (`skyDome`, `ANIME_SKY_TEX`, `skyFollow`), texturas procedurales (`noiseRect`, `pixTex`, `BLOCK_TEX`), uniforms `ZZZ_U` / `HOLE_U` / `CITY_CUT` y shader de ciudad `cityAnimeMaterial`. |
| [`materiales_peleador.js`](../js/graficos/materiales_peleador.js) | `CF_GRAFICOS.crearMaterialesPeleador(dep)` | Generación y normalización de skins (`makeSkinCanvas`, `normalizeSkin`, `detectSlim`, `headPortrait`), `TOON_GRAD`, `OUTLINE_MAT`, `boxUV`, shader de peleador cel-shaded `fighterToonMaterial` y constructores de rigs (`buildModel`, `disposeModel`, `buildJesulutoModel`, `buildFighterModel`). |
| [`escenario_ulti.js`](../js/graficos/escenario_ulti.js) | `CF_GRAFICOS.crearEscenarioUlti(dep)` | Escenario estilizado aislado para cinemáticas de ulti (`STAGE`, `initStage`, `stageEnter`, `stageExit`, `updateStage`) y oscurecimiento dramático del mundo (`cineGrade`). |
| [`efectos_combate.js`](../js/graficos/efectos_combate.js) | `CF_GRAFICOS.crearEfectosCombate(dep)` | Partículas instanciadas (`Parts`, `PS`, `emit`, `burst`), ciclo de efectos 3D (`FX`, `addFx`, `updateFx`, `removeFx`), destellos y cortes (`ringAt`, `sphereFlash`, `slashLine`, `impactStar`, `arcSlash`, `ghost`, `warnCircle`, `fireColumn`, `iceSpikes`, `iceBlock`), `IMPACT` / `impactFrame`, chispas, grietas, `updateAura`, números de daño y onomatopeyas (`popText`, `comicPop`, `updateNums`), sombras de contacto (`updateContactShadow`), auras de despertar (`updateAwakeningAura`) y polvo (`animeDustRing`, `animeDashSmoke`). |
| [`calidad_post.js`](../js/graficos/calidad_post.js) | `CF_GRAFICOS.crearCalidadYPost(dep)` | `EffectComposer` (`RenderPass`, `UnrealBloomPass`, `caPass` aberración cromática, `gradePass` gradación Zenless Urbano / clásica, `window.nitidez`), presets y escalado automático (`GFX`, `GFX_CFG`, `GFX_LIMIT`, `window.estiloVisual`, `gfxInit`, `gfxApply`, `gfxSet`, `gfxWatch`, `performanceDecorations`), render principal y paneles cómic (`renderView`, `renderPanels`, `drawPanelBorders`, `renderMain`), speedlines 2D (`LC`, `LG`, `drawLines`), contador `FPS` (`F2`) y resplandor solar (`updateGodRays`). |

---

## 2. Patrón de integración con `js/game.js` y `CF_A`

1. **Sin dependencias circulares al cargar**: Cada módulo se carga con `<script defer>` antes de `js/game.js` y únicamente define su constructor en `window.CF_GRAFICOS`.
2. **Inyección de dependencias (`dep`)**: `js/game.js` instancia cada fábrica pasando utilidades matemáticas/DOM y *getters* perezosos (`getG`, `getWX`, `getCITY`, `getSTAGE`, `getGFX`, `getGFX_CFG`, `getGradePass`, etc.) + *callbacks* (`onPasses`, `onPerf`) para sincronizar estados mutables.
3. **Compatibilidad total con habilidades y pruebas**:
   - Todos los símbolos usados por `personajes/*/Code`, `js/habilidades.js`, `js/abismo.js`, `js/muelle.js` y `js/bbmodelos.js` siguen expuestos en `CF_A`.
   - Variables reasignables en pruebas locales (`composer`, `gradePass`, `bloomPass`, `renderMain`, `renderView`, `PERF_FX`, `PERF_DEST`, `linesDrawn`) conservan sus enlaces en el cierre de `game.js`.

---

## 3. Dónde agregar mejoras gráficas futuras

- **Nuevos uniforms o pases de iluminación / toon / sombras de mundo**: [`motor_escena.js`](../js/graficos/motor_escena.js) (`ZZZ_U` y `cityAnimeMaterial`).
- **Sombras, contorno, Fresnel o materiales de personaje**: [`materiales_peleador.js`](../js/graficos/materiales_peleador.js) (`fighterToonMaterial` y `OUTLINE_MAT`).
- **Nuevos pases de posprocesado (`SSAOPass`, HDR/ACES custom, DOF, bloom avanzado, grading)**: [`calidad_post.js`](../js/graficos/calidad_post.js) (`initPostProcessing`, `renderView`, `GFX_CFG`).
- **Partículas, slashes o VFX de impacto**: [`efectos_combate.js`](../js/graficos/efectos_combate.js).
- **Texturas y detección de transparencia**: [`js/texturas.js`](../js/texturas.js).
- **Colores anime (viveza)**: capa "anime vivo" al final de `gradePass` (`uVivo`, en [`calidad_post.js`](../js/graficos/calidad_post.js)) + cielo, niebla y luz ambiente de día más azules en [`js/clima/atmosfera.js`](../js/clima/atmosfera.js) (`vz`). Se regula en Ajustes → *Colores anime* o con `vivo(0..1.5)` (se guarda en `bsb_vivo`; 0 = como antes). También la regula en el escenario (`ZZZ_U.vivo` en `cityAnimeMaterial`: bandas cel más marcadas, sombras frías/luces cálidas, caras superiores con sol y base de edificios teñida de cielo). Además hay un pase de **oclusión ambiental + tinta de contorno** (`aoPass` en `calidad_post.js`, justo después del `RenderPass` y antes del bloom): usa la profundidad de la escena (`DepthTexture` pegada a los dos buffers del composer), compensa el plano local para que pisos y paredes no se oscurezcan solos, oscurece rincones y bases en azul y dibuja una línea fina en las siluetas cercanas. El mismo pase suaviza lo lejano (fondo "pintado", más de ~45 m; solo mezcla con muestras también lejanas para no manchar a los peleadores). También dibuja **rayos de sol** (cuando el sol está en pantalla y es de día: desde cada píxel camina hacia el sol contando cielo libre; `aoEstado()` en la consola muestra su intensidad). Los peleadores (`fighterToonMaterial`) tienen un corte de sombra cel con sombra de color y más saturación en la luz (`uZzzVivo`). En `cityAnimeMaterial` el piso es satinado: refleja el cielo en ángulo rasante y tiene un brillo del sol (`uZzzSunDir`). Ojo: `ShaderPass` copia los uniforms, así que el valor se pasa cada cuadro en `renderView`.

---

## 4. Puerta Beta para Owner / Git local (`ZZZ_U.beta`)

Las mejoras visuales experimentales (sombras nítidas 2048/3072 con texel-snap y sombras de luna, terminador ZZZ en peleadores/armas, especular cel anime y contornos dinámicos) están protegidas por `ZZZ_U.beta`:

- **Activadas automáticamente**:
  - Cuando el juego se ejecuta localmente tras descargar el repositorio de Git (`localhost`, `127.0.0.1`, `[::1]` o `file:`).
  - En la web pública, **únicamente** para el **Owner** (cuenta verificada con correo Owner en Firebase Auth `SOC.owner` o desbloqueo `DEV.on` mediante la clave privada de `CLAVE_DUENO.txt`).
- **Para jugadores normales en la web pública**: `ZZZ_U.beta` permanece en `0`, manteniendo la iluminación, sombras (`1024×1024`), opciones de menú y shaders estables previos sin exponer la beta.
- **Comparar vistas como Owner**: Desde la consola del Owner (`F2`) puedes alternar en vivo entre vista beta y vista de jugador normal con el botón **Beta ZZZ** o el comando `/beta [on|off]`.

## Emisor estilo Roblox (`js/graficos/emisor_rbx.js`)
Réplica de la semántica de `ParticleEmitter` de Roblox, estudiada de un `.rbxl` con packs de VFX de la comunidad
(solo se copiaron los **parámetros**, no las texturas: todas se dibujan en canvas).
- Un efecto = varias capas (emisores) disparadas a la vez con `EmitCount` y `EmitDelay` (`n` y `d` en la receta).
- `size` / `tr` (transparencia) son curvas `[[t, valor, envelope], ...]`; `out(a, b)` = crece rápido y frena.
- `o`: 0 mira a la cámara · 1 igual pero con arriba fijo · 2 raya paralela a la velocidad · 3 anillo perpendicular a la velocidad.
- `drag` = pierde la mitad de la velocidad cada `1/drag` s · `sq` < 0 estira a lo alto · `le` ≥ .5 = brillo aditivo · `z` = acercar a la cámara.
- Flipbooks 4x4 en modo OneShot (`smoke4`, `fire4`, `impact4`, `circle4`).
- Recetas: `hitWind`, `boom`, `fireball`, `crater`, `ground`, `charge`, `elec`, `flash`. Paletas: `javi`, `fuego`, `morado`.
- Uso: `VFXTSB.rbx('boom', pos, { scale, pal: 'javi' })`. En local: `vfxRbx('charge', { pal: 'javi' })` en consola lo dispara delante del jugador.
- `VFXTSB.explosion` (ultis) y `VFXTSB.small` (cada lanza del Ejército) ya apilan estas recetas.

## Rendimiento y presets (`js/graficos/rendimiento.js` → `window.CF_PERF`)

Se carga antes de `calidad_post.js`. Niveles: **Ultra** (`'ultra'`, encima de Alta) · 0 Alta · 1 Media · 2 Baja · 3 Mínima · 4 Ultra baja. Los valores de cada uno están en `CF_PERF.PRESETS`.

| Técnica | Dónde | Qué hace |
|---|---|---|
| Detección del equipo | `CF_PERF.detectar(renderer)` | Puntaje por GPU (débil / integrada / dedicada potente / sin aceleración), móvil, núcleos, RAM, texturas máx. y pantallas 4K → nivel recomendado del modo Auto. |
| Distancia de dibujado | `CF_PERF.distancia()` (en `renderView`) | Recorta `camera.far` (400 → 115 m) y la niebla tapa el borde; los domos de cielo se achican para no cortarse. No toca cinemáticas que pidan `far` > 400. |
| Matrices ocultas | `Object3D.prototype.updateMatrixWorld` parcheado | Objetos con `cfSkip` (ciudad, props, mar, centro comercial, faroles) no se recalculan mientras están ocultos: de ~3,5 ms a ~1 ms por cuadro. Marcar más con `CF_PERF.estatico(obj)` **solo si es estático**. |
| Partículas | `emisor_rbx.js` | Pool de mallas (sin crear material/textura por partícula), hojas animadas con textura compartida (`onBeforeRender`), tope `700 × fx`. |
| Presupuesto de efectos | `CF_PERF.STATE.fx / dest` | Multiplica partículas y destrucción (`PERF_FX`, `PERF_DEST`) según el nivel o la opción «Partículas y efectos». |
| Sombras | `renderView` | Se recalculan cada `shEvery` cuadros (Ultra 1, Alta 2 salvo >90 FPS, Baja… 3). |
| Auto sin tirones | `gfxWatch` | En plena pelea primero baja resolución (DRS), después 2 pasos suaves (distancia ×0.78, partículas ×0.7, sombras más espaciadas, sin bloom). Cambiar de nivel recompila shaders, así que es lo último. |
| Medio ritmo | `CF_PERF.medioRitmo` / `MR()` en game.js | Mar, playa, cartel del mall y tráfico se actualizan 1 de cada 2 cuadros en Mínima/Ultra baja. |
| Faroles | `atmosfera.js` | Charcos/halos con opacidad 0 (de día) ya no se dibujan; en calidades bajas solo cerca. |
| Props | `cityCull0` | Bancos, conos, etc. a 80 % de distancia en Baja y 60 % en Mínima/Ultra baja. |

Menú (Ajustes → Gráficos): preset con Ultra, distancia de dibujado, partículas y efectos, resolución dinámica, escala 50–100 %, límite de 30/90 FPS y una línea con el equipo detectado, el nivel recomendado y los FPS en vivo (`#gfx-hw`).

### Precarga de shaders y texturas (`warmMatch` en game.js + `CF_CARGA.partida` en js/carga_partida.js)
La primera pelea de la sesión muestra la pantalla de carga mientras: sube todas las texturas de la escena (`renderer.initTexture`), compila los shaders de todo lo que hay en la escena aunque el culling lo tenga oculto (`renderer.compile`), dispara efectos de prueba delante de la cámara (explosión, golpes, recetas del emisor, cráter, decals) y dibuja dos cuadros completos con sombras y posprocesado; después adelanta esos efectos hasta que terminan. Las peleas siguientes solo hacen `renderer.compile` (lo nuevo), sin pantalla. Medido: girar la cámara al empezar bajó de 15 ms de promedio y 27 ms de pico a 7 y 13 ms; los primeros efectos de 22 a 12 ms. Estado en `window.CF_PRECARGA` (`ms`, `progs`).

### Partículas en lotes (`emisor_rbx.js`)
Cada partícula es un objeto liviano fuera de la escena; al final de `update()` se vuelcan en `InstancedMesh` agrupados por (textura, mezcla, orden). Color/opacidad (`iCol`) y cuadro de la hoja (`iUv`) van por instancia. Medido: 235 partículas en 26 draw calls (antes 1 por partícula).

### CalFight.exe (`tools/launcher/CalFight.cs`, C# .NET Framework)
Abre Chrome/Edge en modo app con flags de rendimiento: sin vsync ni tope de cuadros (el juego se limita solo a 240 si el jugador no eligió límite), GPU dedicada en laptops, sin lista negra de GPU, rasterización por GPU, sin frenado en segundo plano y sin ahorro de energía. Compilar:
`C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe /nologo /target:winexe /optimize+ /out:CalFight.exe /win32icon:assets\icon.ico /r:System.Windows.Forms.dll /r:Microsoft.CSharp.dll /r:System.Core.dll tools\launcher\CalFight.cs`

## Clima y ciclo día/noche (`js/clima/atmosfera.js` + `js/ambiente.js`)

- **El cielo es dinámico.** `js/ambiente.js` (compartido con el servidor) lleva la hora y el clima de la sala, y `atmosfera.js` los dibuja: cielo con degradé, sol, nubes, estrellas, luna, lluvia, nieve, niebla, viento y rayos.
  - El domo fijo de `motor_escena.js` (`skyDome`) solo se usa si el cielo del clima está apagado. Antes se dibujaba encima y dejaba el cielo azul de día a toda hora.
- **Velocidad.** Un día dura 20 minutos reales (`VELOCIDAD_HORA = .02` en `ambiente.js`). El clima llega a su objetivo en ~25 s, y además en pantalla se suaviza un poco más (`ease` en `advanceAtmosphere`).
- **Cambiar la hora no salta.** `setCityTime(h)` mueve `WX.hour` de inmediato (lo que viaja por la red), pero lo que se ve usa `WX.hourVis`, que avanza siempre hacia adelante como un time-lapse (~8 s) hasta alcanzarla; el reloj del HUD también usa `hourVis`. `setCityTime(h)` ya no apaga el ciclo (solo `setCityTime(h, false)`), y las configuraciones guardadas antes de `v:2` vuelven a tener el ciclo encendido.
- **El clima en los accesorios.** `js/accesorios.js` (`clima(f)`) toma la dirección del viento de `WX.rainUniforms.uWind` y la fuerza de `WX.wind`: las cadenas se van hacia ese lado con ráfagas, y con lluvia se mojan (`f.accMoj`), así que pesan más y flamean menos. Bajo techo (`WX.roof`) no hay ni viento ni lluvia. La capucha de Javi (`js/capucha.js`) también aletea con el viento.
  - Si se cambia `ambiente.js`, hay que volver a subir el servidor a Oracle. Si no, en las salas con servidor se sigue usando la velocidad vieja.
- **Fases del día:**
  - `day` va de -0,26 a 0,4 de altura del sol.
  - El atardecer y el amanecer (`sunset`) son rosados y naranjas.
  - La **hora azul** (`WX.blueHour`) deja el cielo violeta después de la puesta del sol.
  - La noche es azul y legible: luz de luna, ambiente azul y estrellas de colores con destellos.
- **Partículas:**
  - Lluvia según la intensidad: llovizna corta, hilos largos en tormenta, gotas más gruesas cerca de la cámara y brillo con los rayos.
  - Copos de nieve de 6 puntas que giran y se mecen, desenfocados cerca de la cámara.
  - Ráfagas de viento estilo anime (`WX.windMesh`), y hojas, o pétalos de sakura en el Valle (`WX.leaves`).
  - Estrella fugaz en noches despejadas (`WX.shooting`) y destello del rayo sobre las nubes (`uFlash`).
- **Rendimiento.** Todo baja la cantidad con `wxLite()` (calidad Ligera o preset bajo).
