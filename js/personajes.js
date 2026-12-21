// GENERADO por tools/actualizar_personajes.py  ·  NO editar a mano
// Edita personajes/<id>/personaje.js y personajes/<id>/Ataques basicos/Code/*.js

/* Registro de personajes. Se carga ANTES que cada personajes/<id>/personaje.js y js/game.js.
   CF_ORDEN define el orden en el que salen en el menú. Para añadir un personaje nuevo:
   crea personajes/<id>/personaje.js, añade el id aquí y su <script> en index.html. */
window.CF_PERSONAJES = {};
window.CF_ORDEN = ["javi", "redbird", "gato", "sekza", "rocket", "ukyo", "mattux", "sebolla", "randi", "capitan", "jesuluto", "sunn"];


/* ===== personajes/javi/personaje.js ===== */
/* =============================================================================
   PERSONAJE · Javicubito  (id: javi)
   Todo lo de este personaje vive en la carpeta personajes/javi/
     personaje.js  este archivo: estadísticas, habilidades, despertar, consejos
     skin.png      su skin (se puede reemplazar sin tocar código)
   Para cambiar el equilibrio (vida, velocidad, daño, recargas) edita los números de aquí.
   Los movimientos (k: ...) están implementados en js/game.js dentro de MOVES.
   ============================================================================= */
(function () {
  const TAU = Math.PI * 2;
  CF_PERSONAJES['javi'] = {
    name: 'Javicubito', title: 'Lancero Cúbico', role: 'LANCERO', color: '#3fa9ff', hp: 92, spd: 0.88, ai: 'melee', stance: 'lancer', weapon: 'spear', m1set: [] /* ver Ataques basicos/Code/ataques-basicos.js */, introDraw: .15,
    desc: 'Pelea con una lanza de Minecraft que lleva en la espalda y saca al atacar. Golpea de lejos, embiste y arroja una lanza que vuelve sola a su mano.',
    stats: [3, 4, 3, 4, 3],
    skinData: 'personajes/javi/skin.png?v=2',
    skin: { skin: '#c8a07a', hair: '#4a2f1b', eye: '#3b82f6', shirt: '#2f6fd6', pants: '#22324d', shoes: '#333333', sleeve: 12 },
    skills: [
      { n: 'Lanza Relámpago', d: 'Combo Extender: estocada perforante que engancha con barrido relámpago para M1×3. Variante de Muerte (poca vida): lanza al rival al cielo, lo caza con 2 cortes en el aire y lo estrella en cráter meteórico. En el aire: caída meteórica rompe-guardia.', k: 'lunge', cd: 14, o: { dmg: 12 }, r: [2, 13], tags: 'gap close' },
      { n: 'Ráfaga de Estocadas', d: 'Mini-combo anime de 4 tiempos con remate perforante (Variante de Muerte: Taladro Espiral). Variante 1→2: arrastre por el suelo y lanzamiento en ragdoll; si tiene poca vida, gira en martillo con rabia y lo arroja mucho más lejos.', k: 'spearThrow', cd: 13, o: { dmg: 16 }, r: [0, 4.5], tags: 'close' },
      { n: 'Asalto de Pértiga', d: 'Clava la lanza para impulsar una patada voladora; si conecta, encadena 3 cortes y estocada rompe-guardia. Variante de Muerte (poca vida): barre al suelo, orbita en tornado al ras del piso en pértiga y dispara a la víctima con un batazo homerun.', k: 'whirl', cd: 16, o: {}, r: [0, 4.5], tags: 'gap close gb' },
      { n: 'Picado del Dragón', d: 'Mortal atrás con suspensión en el aire y lanzamiento meteórico rompe-guardia. Variante de Muerte (poca vida): clava a la víctima con la jabalina, cae encima del asta y hunde el Juicio del Dragón con pilar dorado.', k: 'javiDive', cd: 18, o: { radius: 4.0, dmg: 16 }, r: [2, 15], tags: 'proj aoe gb' },
    ],
    ult: { n: 'Lluvia de Lanzas', d: 'Salta y hace llover lanzas sobre la zona; la última es gigante.', k: 'spearRain', o: {}, r: [0, 18] },
    intro: [[0, 'reach', 700], [.3, 'thrust_w', 800], [.45, 'thrust', 1100], [.75, 'sweep_w', 800], [.88, 'sweep', 1100], [1.25, 'lancer', 400]],
    cine: [[0, 'jAwkBow'], [1.34, 'jAwkSnap'], [1.54, 'jAwkCoil'], [2.10, 'jAwkHero']],
    cineTwirl: [], cineContacts: [.18, .68, .98, 1.34, 1.76], cineEyes: 1.54, cineDur: 2.10,
    awakenMove: 'javiDespertar',
    flourish: { dur: 1.1, anim: [[0, 'twirlPose', 600], [.45, 'lancerAlt', 700], [.85, 'lancer', 400]], twirl: [2, .45], needWeapon: true },
    // Habilidades que reemplazan a las normales al despertar (ulti)
    awk: [
    { n: 'Embestida Relámpago', d: 'Relámpago Zig-Zag en tiempo real (sin cinemática): dispara 3 embestidas eléctricas rapidísimas hacia donde miras con la cámara, atravesando rivales y rematando con un barrido rompe-guardia. En el aire: picada diagonal meteórica con cráter eléctrico.', k: 'javiAwkDash', cd: 11, o: {}, r: [0, 14], tags: 'gap aoe gb' },
    { n: 'Ejército de Lanzas', d: 'Se prepara con unos saltitos, respira hondo y salta hasta el cielo rodeado de un ejército de 16 lanzas y te deja elegir la zona del mapa con WASD + Clic (o cae donde la activaste). Desata una lluvia de lanzas y luego cae en picada formando un cráter explosivo con piedras y losas.', k: 'javiSpearArmy', cd: 15, o: {}, r: [0, 26], tags: 'proj aoe gb' },
    { n: 'Caída Libre', d: 'Lo agarra del cuello y un portal los lleva a un edificio: lo tira piso por piso, lo lanza por la ventana sobre un auto y lo mira desde arriba. Acertá las 4 teclas que salen en pantalla y es muerte instantánea; si fallás, igual hace mucho daño.', k: 'chore', cd: 16, o: { id: 'javiEdificio' }, r: [0, 3.5], tags: 'close gb', cine: 1 },
    { n: 'Parry del Dragón', d: 'Planta la guardia diagonal del Dragón con sello eléctrico durante 1.85 s: si lo golpean, desvía el ataque con distorsión de impacto y desata un duelo anime devastador.', k: 'javiParry', cd: 14, o: { window: 1.85 }, r: [0, 4], tags: 'counter close gb' },
    ],
    // Consejos de uso que salen en el Libro de habilidades (S1-S4 normales, A1-A4 despierto, F sin lanza, U ulti)
    consejos: {
      'S1': 'Usala para cerrar distancia o rematar a alguien que huye. Engancha con estocada relámpago para continuar M1×3, desde el aire para romper guardia, o encadenada tras 4 para activar Picado Relámpago.',
      'S2': 'Mini-combo de cerca. Tip secreto: si conectás Lanza Relámpago (1) y enseguida tirás 2, se activa la variante de agarre, arrastre por el suelo y lanzamiento en ragdoll.',
      'S3': 'Clava la lanza y patea en arco hacia adelante; si acierta la patada, saca la lanza del suelo, persigue al rival y remata rompiendo guardia (ideal para Wall Combo).',
      'S4': 'Salta atrás en mortal y suspéndete en el aire para lanzar la lanza meteórica. Tip secreto: si apretás 1 mientras estás arriba en el aire de Picado del Dragón (4→1), desatás un picado eléctrico con combo continuado al caer.',
      'A1': 'Ataque en tiempo real sin cinemática: gira la cámara entre cada una de las 3 embestidas para hacer zig-zag, perseguir o barrer grupos y romper guardia al final. En el aire cae en picada eléctrica.',
      'A2': 'Salta al cielo e invoca 16 lanzas: mueve la zona de impacto con WASD y confirma con Clic o Espacio (si se acaba el tiempo cae sola). Luego Javi baja en picada creando un cráter explosivo rompe-guardia.',
      'A3': 'Caída Libre: pegate al rival y apretá a tiempo la tecla que aparece en cada golpe (Q, E, R o F; en el celular, tocá el botón). Las 4 bien lo matan.',
      'A4': 'Planta la guardia diagonal del Dragón durante 1,85 s: si alguien te golpea, desvías el ataque con impact frame y desatás un duelo anime devastador. Ideal como remate defensivo en la ranura 4.',
      'U': 'Cubre una zona grande: usala cuando varios rivales estén juntos. La última lanza, la gigante, es la que más pega.',
      'F1': 'Golpe rápido para empezar combos cuando no tenés la lanza.',
      'F2': 'Apretá otra vez la tecla (o clic) justo cuando el puño toca: si acertás hace 26 de daño y rompe guardia; si fallás es un golpe normal.',
      'F3': 'La tercera patada lanza al rival: saltá enseguida para seguir el combo en el aire.',
      'F4': 'Pega a todos los que tengas adelante: buena cuando te rodean.',
      'AF1': 'Tres oportunidades de Destello Negro seguidas: tocá en cada impacto. Cuantos más aciertes, más daño.',
      'AF2': 'Destroza el piso y lo que haya alrededor: usala en grupos o para romper coberturas.',
      'AF3': 'Como la Embestida con lanza, pero a puño: rompe guardia y arrolla a todos en línea.',
      'AF4': 'La cinemática más fuerte sin lanza: agarre de cerca y remate con Destello Negro garantizado.',
    },
    // Multiplicador de daño ajustado con duelos de bots (1 = normal)
    dmgMul: .9,
    // Habilidades sin la lanza (cuando la pierde): normales y al despertar
    fist: [
  { n: 'Puño Divergente', d: 'Un puñetazo que golpea dos veces: el segundo impacto llega un instante después, más fuerte.', k: 'fistDiv', cd: 6, o: {}, r: [0, 3.2], tags: 'close' },
  { n: 'Destello Negro', d: 'Carga el puño y vuelve a pulsar la tecla (o clic) justo al impactar: ¡Destello Negro! Si fallas el momento, golpe normal.', k: 'blackFlash', cd: 9, o: { dmg: 26 }, r: [0, 3.4], tags: 'close gb' },
  { n: 'Patada Giratoria', d: 'Tres patadas seguidas; la última lo lanza por los aires.', k: 'manjiKick', cd: 8, o: {}, r: [0, 3], tags: 'close' },
  { n: 'Ráfaga de Puños', d: 'Una lluvia de puñetazos veloces y un gancho que lo manda arriba.', k: 'fistFlurry', cd: 11, o: {}, r: [0, 3], tags: 'close aoe' },
    ],
    awkFist: [
  { n: 'Destellos Encadenados', d: 'Tres Destellos Negros seguidos: acierta el momento de cada uno (pulsa la tecla o clic en cada impacto).', k: 'bf3', cd: 12, o: {}, r: [0, 3.4], tags: 'close gb' },
  { n: 'Rompe Suelo', d: 'Salta y estrella el puño contra el piso: onda de choque que lo destroza todo alrededor.', k: 'groundBreak', cd: 11, o: {}, r: [0, 6], tags: 'aoe close' },
  { n: 'Embestida de Hombro', d: 'Carga con el hombro y arrolla a todos en el camino.', k: 'shoulderDash', cd: 8, o: {}, r: [2, 12], tags: 'gap gb' },
  { n: 'Furia del Destello', d: 'Coreografía: lo agarra, diez puñetazos seguidos, un gancho que lo sube y un Destello Negro que lo manda a volar.', k: 'chore', cd: 15, o: { id: 'javiFury' }, r: [0, 3.5], tags: 'close gb', cine: 1 },
    ],
  };
})();

/* ===== personajes/javi/Ataques basicos/Code/ataques-basicos.js ===== */
/* Ataques básicos de Javicubito (combo de 5 golpes del clic izquierdo)
   Cada golpe: anim = animación, arc = estela del golpe, reach/r = alcance y radio, spin = giro. */
(function () {
  const TAU = Math.PI * 2;
  CF_PERSONAJES['javi'].m1set = [
  { anim: [[0, 'thrust_w', 900], [.115, 'thrust', 1300], [.23, 'thrustRec', 500]], stab: true, reach: 1.95, r: 1.2 },
  { anim: [[0, 'sweep_w', 900], [.12, 'sweep', 1300], [.24, 'sweepRec', 500]], arc: { tilt: .08, len: 2.8, r: 2.25, w: .55, dir: 1 }, reach: 1.55, r: 1.6 },
  { anim: [[0, 'sweep_w', 900], [.135, 'sweep', 1300], [.26, 'sweepRec', 500]], arc: { tilt: -.48, len: 2.75, r: 2.25, w: .55, dir: -1 }, reach: 1.75, r: 1.55 },
  { anim: [[0, 'thrust_w', 900], [.155, 'thrust', 1300], [.34, 'thrustRec', 500]], stab: true, reach: 2.1, r: 1.35 },
  { anim: [[0, 'thrust_w', 900], [.15, 'upthrust', 1300]], arc: { tilt: 1.57, len: 1.8, r: 2.2, dir: 1 }, reach: 1.65, r: 1.35 },
  ];
})();

/* ===== personajes/redbird/personaje.js ===== */
/* =============================================================================
   PERSONAJE · Redbird  (id: redbird)
   Todo lo de este personaje vive en la carpeta personajes/redbird/
     personaje.js  este archivo: estadísticas, habilidades, despertar, consejos
     skin.png      su skin (se puede reemplazar sin tocar código)
   Para cambiar el equilibrio (vida, velocidad, daño, recargas) edita los números de aquí.
   Los movimientos (k: ...) están implementados en js/game.js dentro de MOVES.
   ============================================================================= */
(function () {
  const TAU = Math.PI * 2;
  CF_PERSONAJES['redbird'] = {
    name: 'Redbird', title: 'Visor Carmesí', role: 'LÁSER', color: '#ff2d55', hp: 95, spd: 1, ai: 'ranged', stance: 'redStance', eyeLaser: true, m1set: [] /* ver Ataques basicos/Code/ataques-basicos.js */,
    desc: 'Visor Carmesí estilo Cíclope: sus rayos dejan Quemaduras (hasta 3) y sus remates parten al rival en dos por la cintura. Rayo continuo, rebote en abanico, agarre con tajo láser y retroceso acrobático con picado.',
    stats: [3, 4, 4, 5, 3],
    skinData: 'personajes/redbird/skin.png',
    skin: { skin: '#e8c79c', hair: '#3e9b35', eye: '#ff2020', shirt: '#2b5fbf', pants: '#f0b400', shoes: '#1d3a8a', sleeve: 12, goggles: '#ff2020' },
    skills: [
      { n: 'Rayo Óptico', d: 'Rayo carmesí continuo que se hace más grueso mientras dura, quema al rival y deja surcos ardientes en el piso; al final detona. A poca vida lo parte en dos (Corte Carmesí).', k: 'rbBeam', cd: 12, o: { len: 24, dmg: 2.1, width: .52 }, r: [2, 22], tags: 'proj' },
      { n: 'Rebote Táctico', d: 'Dispara al suelo y el láser rebota abierto en tres rayos; el central atrae al rival hacia ti. En el aire cae en picada y deja un anillo de brasas. Remate: Triángulo Mortal.', k: 'rbRicochet', cd: 8, o: { dmg: 11.5 }, r: [2, 18], tags: 'proj gap' },
      { n: 'Furia del Visor', d: 'Embestida que agarra al rival, lo golpea en combo y cierra con el Tajo Visor: un barrido láser en abanico que pega a todos los de adelante. Remate: Ejecución.', k: 'rbVisorGrab', cd: 11, o: { dmg: 16 }, r: [0, 7.5], tags: 'close' },
      { n: 'Retroceso Láser', d: 'En suelo: dispara al piso, rompe guardias y salta en mortal atrás. En el aire: picado meteórico láser.', k: 'rbRecoilDive', cd: 9, o: { dmg: 16.5 }, r: [0, 14], tags: 'close aoe gb' },
    ],
    ult: { n: 'Visor Máximo', d: 'Abre el visor del todo: un rayo gigante que rompe guardias.', k: 'beam', o: { eyes: true, len: 38, width: 1.6, dur: 1.4, dmg: 2.4, gb: true, push: 8, charge: .9 }, r: [2, 28] },
    intro: [[0, 'visorTouch', 600], [.6, 'point', 600], [1.1, 'loose', 400]],
    cine: [[0, 'redStance'], [.5, 'visorTouch'], [.78, 'lookDown'], [1.0, 'charge'], [1.35, 'point'], [1.6, 'redHero']],
    cineEyes: .5,
    flourish: { dur: 1.0, anim: [[0, 'visorTouch', 600], [.55, 'point', 600], [.85, 'redStance', 400]], eyes: true },
    // Habilidades que reemplazan a las normales al despertar (ulti)
    awk: [
    { n: 'Guadaña Carmesí', d: 'Gira sobre sí mismo con un láser gigante a la altura del pecho: dos vueltas completas que queman, rompen guardias y dejan surcos ardientes. Parte en dos a los que tengan poca vida.', k: 'rbGuadana', cd: 11, o: { radio: 12 }, r: [0, 12], tags: 'aoe gb' },
    { n: 'Ejecutor Fantasma', d: 'Se teletransporta detrás de hasta 4 rivales y les marca una X ardiente; al tocarse el visor, todas detonan a la vez. Parte en dos a los marcados con poca vida.', k: 'rbFantasma', cd: 12, o: { alcance: 22 }, r: [2, 22], tags: 'gap aoe gb' },
    { n: 'Prisión de Láser', d: 'Clava 8 rayos alrededor del rival como una jaula que gira y se cierra; tocar los barrotes quema. Al final se juntan en un anillo que corta a los de adentro.', k: 'rbPrision', cd: 13, o: { alcance: 24 }, r: [3, 24], tags: 'proj aoe gb' },
    { n: 'Ojo del Cosmos', d: 'Redbird camina hasta quedar frente a la cámara, cae de rodillas y suelta un rayo gigante desde el visor. Si el rayo mata a 2 rivales o más, el cosmos responde: el rayo se vuelve más fuerte, rompe un trozo de la Tierra y la cámara baja entre nubes hasta volver a la pelea.', k: 'rbCosmos', cd: 40, o: { need: 2, dmg: 8.5 }, r: [0, 40], tags: 'proj aoe gb' },
    ],
    // Consejos de uso que salen en el Libro de habilidades (S1-S4 normales, A1-A4 despierto, F sin lanza, U ulti)
    consejos: {
      'S1': 'Apuntá con la cámara mientras dura el rayo: cada 3 toques quema al rival y se pone más fuerte al final. Pasalo por el piso delante del rival para dejarle surcos ardientes. Cada Quemadura hace que el remate funcione con más vida.',
      'S2': 'Los tres rayos del rebote cubren bastante: sirve contra grupos. El rival del centro viene directo a tus golpes básicos.',
      'S3': 'Úsala de cerca: el combo quema al rival agarrado y el Tajo Visor pega también a los que estén alrededor por delante. Si tiene poca vida lo clava al piso y lo parte en dos.',
      'S4': 'En suelo esquiva en mortal atrás rompiendo guardias cercanas; en el aire o justo tras saltar vuelve a activarla para caer en picado láser.',
      'A1': 'Úsala rodeado: la primera vuelta quema y la segunda rompe guardias y lanza. Con rivales quemados y poca vida los parte en dos.',
      'A2': 'Mientras salta de rival en rival es casi intocable. Las X detonan juntas: ideal para rematar a varios a la vez.',
      'A3': 'Apuntá al rival antes de soltarla: la jaula sale donde está. No lo deja escapar, y el anillo final corta a todos los que quedaron adentro.',
      'A4': 'Cinemática: Redbird carga y dispara un rayo gigante (no puedes moverte). Si el rayo mata a 2 rivales o más, la escena sigue en el espacio. Apunta hacia donde haya más rivales juntos.',
      'U': 'Un rayo gigante que rompe guardias: apuntalo a una fila de rivales.',
    },
    // Multiplicador de daño ajustado con duelos de bots (1 = normal)
    dmgMul: .85,
  };
})();

/* ===== personajes/redbird/Ataques basicos/Code/ataques-basicos.js ===== */
/* Ataques básicos de Redbird (combo Battlegrounds de 4 golpes + Uppercut + Downslam)
   Cada golpe: anim = clip BB, reach/r = alcance y radio, eyeStab = destello óptico del visor en el remate. */
(function () {
  const TAU = Math.PI * 2;
  CF_PERSONAJES['redbird'].m1set = [
    { anim: [[0, 'jabR_w', 900], [.05, 'jabR', 1400], [.15, 'redStance', 500]], arc: { tilt: .14, len: 2.2, r: 1.75, w: .48, dir: 1 }, reach: 1.35, r: 1.35 },
    { anim: [[0, 'kick_w', 900], [.06, 'kick', 1400]], arc: { tilt: -.35, r: 1.9, w: .62, len: 2.5, dir: -1 }, reach: 1.45, r: 1.40 },
    { anim: [[0, 'kick_w', 900], [.05, 'kickHigh', 1400]], spin: TAU / .26, arc: { tilt: -.12, len: TAU * .88, r: 2.05, w: .55 }, reach: 1.25, r: 1.65 },
    { anim: [[0, 'visorTouch', 900], [.09, 'kickHigh', 1400], [.26, 'redHero', 450]], eyeStab: true, arc: { tilt: -.45, r: 2.1, w: .72, len: 2.75, dir: -1 }, reach: 1.65, r: 1.50 },
    { anim: [[0, 'upper_w', 900], [.08, 'upper', 1400]], eyeStab: true, arc: { tilt: 1.57, r: 1.7, len: 2.35 }, reach: 1.45, r: 1.38 },
  ];
})();

/* ===== personajes/gato/personaje.js ===== */
/* =============================================================================
   PERSONAJE · elGatopro300  (id: gato)
   Todo lo de este personaje vive en la carpeta personajes/gato/
     personaje.js  este archivo: estadísticas, habilidades, despertar, consejos
     skin.png      su skin (se puede reemplazar sin tocar código)
   Para cambiar el equilibrio (vida, velocidad, daño, recargas) edita los números de aquí.
   Los movimientos (k: ...) están implementados en js/game.js dentro de MOVES.
   ============================================================================= */
(function () {
  const TAU = Math.PI * 2;
  CF_PERSONAJES['gato'] = {
    name: 'elGatopro300', title: 'Dios del Engaño', role: 'ILUSIONISTA', color: '#3ddc84', hp: 92, spd: 1.08, ai: 'mid', stance: 'elegant', weapon: 'scepter', weapon2: 'daga', m1set: [] /* ver Ataques basicos/Code/ataques-basicos.js */, introDraw: .45,
    desc: 'El Dios del Engaño pelea con el Tridente de las Mentiras y nunca está donde crees: deja ilusiones de cristal, aparece a tu espalda y cada golpe de sus copias te deja una Marca del Engaño. Con poca vida, sus remates te cristalizan y te rompen en pedazos. Al despertar, su corona brilla y llama al árbol del mundo.',
    stats: [2, 4, 4, 4, 5],
    skinData: 'personajes/gato/skin.png',
    skin: { skin: '#f3bdab', hair: '#ebebeb', eye: '#4c3b3b', shirt: '#84292d', pants: '#48698c', shoes: '#2e2728', sleeve: 12 },
    skills: [
      { n: 'Tridente Traicionero', d: 'Lanza el tridente como jabalina. Si pega, aparece junto al rival, lo empala, lo levanta clavado en las puntas y lo estrella contra el piso. Si falla, se teletransporta hasta donde se clavó. Remate: lo cristaliza.', k: 'gtTridente', cd: 8, o: { dmg: 6, alcance: 24, remate: 16 }, r: [3, 22], tags: 'proj gap' },
      { n: 'Paso Fantasma', d: 'Deja una ilusión de cristal que estalla si la tocan, avanza invisible y reaparece a la espalda del rival más cercano para clavarle el tridente. Desde atrás no se puede bloquear. Remate: lo cristaliza.', k: 'gtPaso', cd: 9, o: { dmg: 9, alcance: 8, remate: 15 }, r: [2, 10], tags: 'gap gb' },
      { n: 'Puñal en la Espalda', d: 'Se lanza a agarrarlo, pero el que lo agarra es una ilusión que se rompe: el verdadero ya está detrás, lo apuñala tres veces y lo despide de una patada. No se puede bloquear. Remate: la tercera puñalada lo cristaliza.', k: 'gtPunal', cd: 12, o: { dmg: 6, remate: 18 }, r: [0, 3.2], tags: 'close gb' },
      { n: 'Caída del Dios', d: 'Gancho al cielo con el tridente, salta tras él, tres tajos girando en el aire y lo clava contra el piso con una onda de cristales. Remate: el golpe al piso lo cristaliza.', k: 'gtCaida', cd: 10, o: { dmg: 8, remate: 18 }, r: [0, 3.2], tags: 'close' },
    ],
    ult: { n: 'Rey de los Engaños', d: 'Su corona brilla, llamas verdes lo rodean y alza el tridente al cielo: aparecen seis ilusiones a su alrededor y despierta su poder.', k: 'illusion', o: { count: 5, dmg: 5.5, speed: 14, life: 3, army: true }, r: [0, 22] },
    intro: [[0, 'cross', 500], [.45, 'signs', 600], [.8, 'point', 700], [1.2, 'elegant', 400]],
    cine: [[0, 'signs'], [.5, 'cross'], [.78, 'magicPalm'], [1.0, 'scepterW'], [1.35, 'bow'], [1.6, 'gatoHero']],
    cineTwirl: [[1.0, 1, .4], [1.6, 2, .45]],
    flourish: { dur: 1.3, anim: [[0, 'cross', 500], [.4, 'magicPalm', 700], [.8, 'bow', 500], [1.1, 'elegant', 400]], twirl: [1, .4], needWeapon: true, magic: .45 },
    // Habilidades que reemplazan a las normales al despertar (ulti)
    awk: [
    { n: 'Lluvia de Tridentes', d: 'Seis ilusiones aparecen en círculo alrededor del rival y le lanzan sus tridentes una tras otra. Cierra él con un lanzamiento que revienta el piso. Remate: lo cristaliza.', k: 'gtLluvia', cd: 11, o: { n: 6, radio: 5, alcance: 24, dmg: 9, remate: 20 }, r: [0, 22], tags: 'proj' },
    { n: 'Ejército de Ilusiones', d: 'Abre los brazos y salen seis copias de cristal con tridente: cada una persigue a un rival distinto, lo apuñala y se rompe. Remate: la copia lo cristaliza.', k: 'gtEjercito', cd: 12, o: { n: 6, alcance: 26, dmg: 5.5, remate: 16 }, r: [0, 24], tags: 'proj' },
    { n: 'Cadena del Embustero', d: 'Lanza una cadena dorada, atrapa al rival y lo arrastra hasta él. Golpecito en la frente, reverencia burlona... y estalla. No se puede bloquear. Remate: se cristaliza.', k: 'gtCadena', cd: 12, o: { alcance: 20, dmg: 12, remate: 22 }, r: [3, 20], tags: 'proj gap gb' },
    { n: 'Expansión de Dominio', d: 'Junta las manos, alza el guante y encierra a todos en una cúpula: adentro es el Estudio del Animador. Un cursor gigante te cliquea y te arrastra, un lápiz traza líneas que explotan y el cabezal de la línea de tiempo congela al que toca. Nadie sale. Al final la cúpula se agrieta y estalla. Remate: los cristaliza.', k: 'gtDominio', cd: 24, o: { radio: 17, dura: 7.2, dmg: 10, dmgCursor: 5, dmgLapiz: 8, dmgCabezal: 3, remate: 24 }, r: [0, 15], tags: 'close' },
    ],
    // Consejos de uso que salen en el Libro de habilidades (S1-S4 normales, A1-A4 despierto, F sin lanza, U ulti)
    consejos: {
      'S1': 'Sirve para atacar y para escapar: si falla, igual apareces donde se clavó el tridente.',
      'S2': 'Deja la ilusión donde te van a perseguir: si la tocan, estalla. Tu estocada por la espalda no se bloquea.',
      'S3': 'Agarre de cerca que no se bloquea. Tres puñaladas dejan Marca del Engaño para que el remate entre antes.',
      'S4': 'Combo aéreo de cerca. El golpe al piso también le pega a los que estén alrededor.',
      'A1': 'Seis tridentes desde todos los lados: cada uno deja una marca, y con tres marcas el remate entra con más vida.',
      'A2': 'Cada copia persigue a un rival distinto: ideal cuando hay varios enemigos.',
      'A3': 'Atrapa a uno de lejos y lo trae: perfecto para el que huye. No se puede bloquear.',
      'A4': 'Lánzala con varios rivales cerca: los que queden adentro no pueden salir. Esquiva las líneas del lápiz cuando parpadean y aléjate del cabezal rojo.',
      'U': 'Activa el despertar: te cura y cambia tus habilidades por las del Rey de los Engaños.',
    },
    // Multiplicador de daño ajustado con duelos de bots (1 = normal)
    dmgMul: 1,
  };
})();

/* ===== personajes/gato/Ataques basicos/Code/ataques-basicos.js ===== */
/* Ataques básicos de elGatopro300 (combo de 5 golpes del clic izquierdo)
   Cada golpe: anim = animación, arc = estela del golpe, reach/r = alcance y radio, spin = giro. */
(function () {
  const TAU = Math.PI * 2;
  CF_PERSONAJES['gato'].m1set = [
  { anim: [[0, 'scepterW', 900], [.06, 'sweep', 1400], [.17, 'sweepRec', 500]], arc: { tilt: .5, len: 2.6, r: 2.1, w: .45, dir: 1 }, reach: 1.5, r: 1.5, magic: true },
  { anim: [[0, 'sweep_w', 900], [.06, 'thrust', 1400], [.16, 'thrustRec', 500]], stab: true, reach: 1.9, r: 1.15, magic: true },
  { anim: [[0, 'twirlPose', 800], [.07, 'magicPalm', 1400]], palm: true, reach: 1.6, r: 1.4 },
  { anim: [[0, 'scepterW', 900], [.09, 'scepterSmash', 1400], [.26, 'gatoHero', 450]], arc: { tilt: 1.4, len: 2.4, r: 2.2, w: .7, dir: -1 }, reach: 1.6, r: 1.6, magic: true, twirl: true },
  { anim: [[0, 'thrust_w', 900], [.08, 'upthrust', 1400]], arc: { tilt: 1.57, len: 1.6, r: 2.2 }, reach: 1.6, r: 1.3, magic: true, twirl: true },
  ];
  // Combo con el Puñal del Engaño en la mano (tras usar Paso Fantasma o Puñal en la Espalda): más rápido y corto, cortes y estocadas.
  CF_PERSONAJES['gato'].m1setDaga = [
  { anim: [[0, 'sweep_w', 1100], [.05, 'sweep', 1600], [.14, 'sweepRec', 600]], arc: { tilt: .35, len: 1.7, r: 1.4, w: .3, dir: 1 }, reach: 1.25, r: 1.3, lunge: 2.8 },
  { anim: [[0, 'scepterW', 1100], [.05, 'sweep', 1600], [.14, 'sweepRec', 600]], arc: { tilt: -.45, len: 1.7, r: 1.4, w: .3, dir: -1 }, reach: 1.25, r: 1.3, lunge: 2.8 },
  { anim: [[0, 'thrust_w', 1100], [.05, 'thrust', 1700], [.14, 'thrustRec', 600]], stab: true, reach: 1.6, r: 1.05, lunge: 3.2 },
  { anim: [[0, 'sweep_w', 900], [.08, 'thrust', 1500], [.24, 'thrustRec', 450]], stab: true, reach: 1.7, r: 1.2, lunge: 3.6, magic: true },
  { anim: [[0, 'thrust_w', 900], [.08, 'upthrust', 1400]], arc: { tilt: 1.57, len: 1.5, r: 1.6 }, reach: 1.4, r: 1.25, magic: true },
  ];
})();

/* ===== personajes/sekza/personaje.js ===== */
/* =============================================================================
   PERSONAJE · Sekza  (id: sekza)
   Todo lo de este personaje vive en la carpeta personajes/sekza/
     personaje.js  este archivo: estadísticas, habilidades, despertar, consejos
     skin.png      su skin (se puede reemplazar sin tocar código)
   Para cambiar el equilibrio (vida, velocidad, daño, recargas) edita los números de aquí.
   Los movimientos (k: ...) están implementados en js/game.js dentro de MOVES.
   ============================================================================= */
(function () {
  const TAU = Math.PI * 2;
  CF_PERSONAJES['sekza'] = {
    name: 'Sekza', title: 'Garra del Cielo', role: 'AÉREO', color: '#ffb020', hp: 92, spd: 1.1, ai: 'mid', stance: 'ninja', m1set: [] /* ver Ataques basicos/Code/ataques-basicos.js */, wings: true,
    special: {n:'Especial · Corriente del Cielo',key:'R',d:'R: vuela brevemente con WASD; Espacio sube y C baja. Doble R en la playa: ordena a las gaviotas atacar a rivales cercanos.'},
    desc: 'Un ave de presa con una boca de monstruo: zarpazos veloces, mordiscos que atrapan y sacuden, plumas que persiguen y un rugido que aturde. Al despertar se vuelve un depredador del cielo que devora a sus presas.',
    stats: [3, 4, 4, 3, 3],
    skin: { skin: '#fcd39d', hair: '#111010', eye: '#3b82f6', shirt: '#6d2225', pants: '#3d6676', shoes: '#191516', sleeve: 12 },
    skinData: 'personajes/sekza/skin.png',
    skills: [
      { n: 'Mordisco Rapaz', d: 'Sale disparada con la boca abierta: al primero que alcanza lo muerde, lo sacude de lado a lado y lo tira al cielo de un cabezazo.', k: 'sekMordida', cd: 7, o: { dmg: 7, dmgSacudir: 1.2, dmgTiro: 4, vel: 26 }, r: [1, 9], tags: 'gap close' },
      { n: 'Picada de Halcón', d: 'Marca el piso donde está el rival, despega de un aletazo y cae en picada de cabeza: el impacto rompe la guardia y lanza a todos por el aire.', k: 'sekPicada', cd: 9, o: { dmg: 9, r: 3.2, range: 18 }, r: [4, 18], tags: 'gap gb aoe' },
      { n: 'Plumas Filosas', d: 'De un aletazo dispara un abanico de plumas filosas que persiguen al rival más cercano.', k: 'sekPlumas', cd: 5, o: { dmg: 2.4, n: 7, range: 16 }, r: [3, 16], tags: 'proj' },
      { n: 'Rugido del Cielo', d: 'Toma aire y ruge con la boca abierta al máximo: tres ondas de sonido aturden a los de enfrente y la última los empuja lejos. Rompe la guardia.', k: 'sekRugido', cd: 11, o: { dmg: 4, dmgPulso: 1.5, range: 8 }, r: [0, 8], tags: 'aoe gb' },
    ],
    ult: { n: 'Alas del Águila', d: 'Le salen alas: durante el despertar planea en el aire (mantené Espacio al caer) y sus habilidades se vuelven una tormenta.', k: 'serious', o: {}, r: [0, 12] },
    intro: [[0, 'ninja', 500], [.5, 'castUp', 700], [1.0, 'point', 500], [1.4, 'idle', 400]],
    cine: [[0, 'charge', 400], [.7, 'castUp', 600], [1.2, 'jump', 500]],
    // Habilidades que reemplazan a las normales al despertar (ulti)
    awk: [
    { n: 'Lluvia de Plumas', d: 'Se queda suspendida aleteando sobre el campo: cada aletazo hace llover plumas filosas sobre la zona del rival.', k: 'sekLluvia', cd: 11, o: { dmg: 2.2, radio: 5, range: 20 }, r: [3, 20], tags: 'aoe' },
    { n: 'Devorador', d: 'Salta sobre el rival con la boca abierta al máximo: si lo atrapa lo mastica tres veces y lo escupe lejos.', k: 'sekDevorar', cd: 14, o: { dmg: 6, dmgMasca: 4, dmgEscupe: 8, range: 9 }, r: [1, 9], tags: 'close gap gb' },
    { n: 'Vuelo Sin Retorno', d: 'Se lanza en un dash para agarrar a alguien (si no atrapa a nadie, falla). Si lo agarra: lo hace girar, lo lanza al cielo, lo golpea con pajarones, lo patea dentro de un avión, lo persigue por el pasillo y lo estrella contra el suelo.', k: 'sekAbduct', cd: 15, o: { range: 9 }, r: [2, 9], tags: 'close gap gb', cine: 1 },
    { n: 'Fauces del Cielo', d: 'Levanta las garras al cielo: unas fauces gigantes salen del suelo bajo el rival y se cierran de golpe sobre él.', k: 'sekFauces', cd: 15, o: { dmg: 13, radio: 2.6, range: 25 }, r: [3, 25], tags: 'gb aoe' },
    ],
    // Consejos de uso que salen en el Libro de habilidades (S1-S4 normales, A1-A4 despierto, F sin lanza, U ulti)
    consejos: {
      'S1': 'Si no alcanza a nadie solo da un mordisco al aire: usala con el rival a menos de 9 bloques. Después del cabezazo queda en el aire: seguí con el combo o con Plumas Filosas.',
      'S2': 'Marca el piso donde está el rival: rompe guardia y pega a todos los que estén cerca de la marca.',
      'S3': 'Las plumas persiguen al rival más cercano del frente: buena para cortar a uno que huye.',
      'S4': 'Las dos primeras ondas aturden y la tercera empuja lejos: usala de cerca y mirando al rival.',
      'A1': 'Te deja arriba un rato sin que te alcancen de cerca: cubre toda la zona del rival.',
      'A2': 'Si no lo atrapa en el salto, falla. Atrapado no puede escapar hasta que lo escupe.',
      'A3': 'Dash para agarrar: si no atrapa a nadie falla y se recarga rápido. Si lo atrapa, empieza una cinemática larga que termina con el rival estrellado contra el suelo. Usala con el rival a menos de 9 bloques.',
      'A4': 'Las fauces siguen un poco al rival mientras se abren: si se aleja rápido puede salvarse.',
      'U': 'Durante el despertar mantené Espacio al caer para planear. Atacar desde el aire es su punto fuerte.',
    },
    // Multiplicador de daño ajustado con duelos de bots (1 = normal)
    dmgMul: 1.7,
  };
})();

/* ===== personajes/sekza/Ataques basicos/Code/ataques-basicos.js ===== */
/* Ataques básicos de Sekza (combo de 5 golpes del clic izquierdo)
   Cada golpe: anim = animación, arc = estela del golpe, reach/r = alcance y radio, spin = giro. */
(function () {
  const TAU = Math.PI * 2;
  CF_PERSONAJES['sekza'].m1set = [
  { anim: [[0, 'jabR_w', 900], [.05, 'jabR', 1400], [.15, 'ninja', 500]], arc: { tilt: .35, dir: 1, len: 2.2 }, reach: 1.3, r: 1.3 },
  { anim: [[0, 'jabL_w', 900], [.05, 'jabL', 1400], [.15, 'ninja', 500]], arc: { tilt: -.35, dir: -1, len: 2.2 }, reach: 1.3, r: 1.3 },
  { anim: [[0, 'kick_w', 900], [.06, 'kick', 1400], [.16, 'ninja', 500]], arc: { tilt: -.5, dir: 1, len: 2.4, r: 1.9 }, reach: 1.5, r: 1.4 },
  { anim: [[0, 'kick_w', 900], [.08, 'kickHigh', 1400], [.26, 'ninja', 450]], arc: { tilt: .9, len: 2.8, r: 2.1, w: .6, dir: -1 }, reach: 1.7, r: 1.5 },
  { anim: [[0, 'upper_w', 900], [.08, 'upper', 1400]], arc: { tilt: 1.57, r: 1.6, len: 2.4 }, reach: 1.5, r: 1.3 },
  ];
})();

/* ===== personajes/rocket/personaje.js ===== */
/* =============================================================================
   PERSONAJE · Rocket  (id: rocket)
   Temática Undertale: en forma base pelea con el Alma Roja de Determinación;
   al despertar, Chara toma el control de su cuerpo con el Cuchillo Real.
   Todo lo de este personaje vive en la carpeta personajes/rocket/
     personaje.js  este archivo: estadísticas, habilidades, despertar, consejos
     skin.png      su skin (se puede reemplazar sin tocar código)
   ============================================================================= */
(function () {
  const TAU = Math.PI * 2;
  CF_PERSONAJES['rocket'] = {
    name: 'Rocket', title: 'Alma Determinada', role: 'DETERMINACIÓN', color: '#ff1e38', hp: 95, spd: 1.07, ai: 'mid', stance: 'ninja', m1set: [] /* ver Ataques basicos/Code/ataques-basicos.js */, weapon: 'knife', chara: true,
    desc: 'En forma base pelea con el poder del Alma Roja de Determinación: cortes de energía, embestidas que atrapan y un contraataque SAVE / LOAD. Al despertar, Chara domina su cuerpo con el Cuchillo Real y desata la Ruta Genocida.',
    stats: [3, 5, 4, 3, 4],
    skin: { skin: '#c8b898', hair: '#14181f', eye: '#ff1e38', shirt: '#1d252e', pants: '#12181f', shoes: '#141414', sleeve: 12 },
    skinData: 'personajes/rocket/skin.png',
    skills: [
      { n: 'Corte de Alma', d: 'Lanza un tajo rojo de Determinación a distancia. Aturde al rival y lo deja cerca para entrar con tu combo.', k: 'rkWeb', cd: 6.5, o: { dmg: 6.5 }, r: [3, 22], tags: 'proj' },
      { n: 'Paso de Determinación', d: 'Embiste con el Alma Roja. Si lo alcanzas lo atrapas: dos cortes cruzados y una patada que rompe guardia y lo manda a volar.', k: 'rkZip', cd: 8, o: { dmg: 8 }, r: [4, 22], tags: 'gap gb' },
      { n: 'Ráfaga del Alma', d: 'Atrapa al rival con el primer golpe y lo empuja con una ráfaga; el último corte lo lanza al aire para seguir el combo.', k: 'rkBite', cd: 8.5, o: { dmg: 2, dmg2: 4.5 }, r: [0, 4.5], tags: 'close' },
      { n: 'SAVE / LOAD', d: 'Contraataque: toca una Estrella de Guardado. Si te golpean mientras brilla, cargas la partida: apareces a su espalda, te curas +5 y le rompes la guardia.', k: 'rkTraps', cd: 12, o: { dmg: 7.5, heal: 5, window: .95 }, r: [0, 3.5], tags: 'counter' },
    ],
    ult: { n: 'Chara: Toma de Control', d: 'Chara domina el cuerpo de Rocket: ojos rojos, sonrisa oscura, Cuchillo Real y el poder brutal de la Ruta Genocida (LV 20).', k: 'serious', o: {}, r: [0, 12] },
    intro: [[0, 'ninja', 500], [.5, 'castUp', 700], [1.0, 'point', 500], [1.4, 'idle', 400]],
    cine: [[0, 'charge', 400], [.7, 'castUp', 600], [1.2, 'jump', 500]],
    // Habilidades que reemplazan a las normales cuando Chara domina a Rocket (Despertar)
    awk: [
      { n: 'Corte Infinito', d: 'Chara se lanza al frente; si alcanza al rival lo atrapa con seis tajos carmesí en X y el último rompe guardia y lo manda a volar.', k: 'rkLegStabs', cd: 10.5, o: { dmg: 2.3, dmg2: 7.5 }, r: [1, 9], tags: 'close gap gb' },
      { n: 'ERASE (999999999)', d: 'Cinemática: congela al rival, pregunta si borrar este mundo y lo parte con un corte gigante de 999999999.', k: 'chore', cd: 16, o: { id: 'rkCocoon' }, r: [0, 4.5], tags: 'close gap gb', cine: 1 },
      { n: 'Juicio de Cuchillos', d: 'Ocho Cuchillos Reales rodean al rival: quien queda dentro no puede escapar y lo levantan al clavarse.', k: 'rkWebField', cd: 14, o: { dmg: 9.5, r: 5.2 }, r: [0, 16], tags: 'aoe gb' },
      { n: 'Pero Se Negó', d: 'Seis cuchillos perseguidores que arrastran al rival hacia Chara para seguir con Corte Infinito.', k: 'rkSwarm', cd: 11, o: { n: 6, dmg: 2.1 }, r: [2, 24], tags: 'proj' },
    ],
    // Consejos de uso que salen en el Libro de habilidades (S1-S4 normales, A1-A4 despierto, U ulti)
    consejos: {
      'S1': 'Iniciador a distancia: si pega, el rival queda aturdido y cerca. Sigue con Paso de Determinación o M1.',
      'S2': 'Acercamiento con agarre: si conecta haces un mini combo que rompe guardia. Si fallas quedas expuesto.',
      'S3': 'Úsalo después de un M1: lo atrapa, lo empuja y lo lanza arriba. Remata en el aire con Corte de Alma.',
      'S4': 'Contraataque: actívalo justo antes de que te peguen. Si nadie ataca, quedas abierto un momento.',
      'A1': 'Entra rápido y atrapa: seis tajos con el rival sujeto; el sexto rompe guardia y lo manda a volar.',
      'A2': 'Cinemática de Chara de cerca: atrapa al rival y lo borra con un corte 999999999.',
      'A3': 'Si el rival está dentro del círculo no puede escapar: úsalo de cerca o después de aturdirlo.',
      'A4': 'Lánzalos de lejos: arrastran al rival hacia ti y lo dejan listo para Corte Infinito.',
      'U': 'Al despertar, Chara toma el control de Rocket y saca el Cuchillo Real: tus ataques se vuelven letales.',
    },
    // Multiplicador de daño ajustado con duelos de bots (1 = normal)
    dmgMul: 1,
  };
})();

/* ===== personajes/rocket/Ataques basicos/Code/ataques-basicos.js ===== */
/* Ataques básicos de Rocket (combo de 5 golpes del clic izquierdo)
   Cada golpe: anim = animación, arc = estela del golpe, reach/r = alcance y radio, spin = giro. */
(function () {
  const TAU = Math.PI * 2;
  CF_PERSONAJES['rocket'].m1set = [
  { anim: [[0, 'jabR_w', 900], [.05, 'hook', 1400], [.15, 'ninja', 500]], arc: { tilt: .1, dir: 1, len: 2.4, r: 1.7 }, reach: 1.35, r: 1.35 },
  { anim: [[0, 'jabL', 900], [.05, 'jabL', 1400], [.15, 'ninja', 500]], arc: { tilt: -.3, dir: -1, len: 2.4 }, reach: 1.35, r: 1.35 },
  { anim: [[0, 'kick_w', 900], [.06, 'kick', 1400], [.16, 'ninja', 500]], arc: { tilt: -.5, dir: 1, len: 2.4, r: 1.9 }, reach: 1.5, r: 1.4 },
  { anim: [[0, 'kick_w', 900], [.08, 'kickHigh', 1400], [.26, 'ninja', 450]], arc: { tilt: .9, len: 2.8, r: 2.1, w: .6, dir: -1 }, reach: 1.7, r: 1.5 },
  { anim: [[0, 'upper_w', 900], [.08, 'upper', 1400]], arc: { tilt: 1.57, r: 1.6, len: 2.4 }, reach: 1.5, r: 1.3 },
  ];
})();

/* ===== personajes/ukyo/personaje.js ===== */
/* =============================================================================
   PERSONAJE · ItzUkyo  (id: ukyo)
   Todo lo de este personaje vive en la carpeta personajes/ukyo/
     personaje.js  este archivo: estadísticas, habilidades, despertar, consejos
     skin.png      su skin (se puede reemplazar sin tocar código)
   Para cambiar el equilibrio (vida, velocidad, daño, recargas) edita los números de aquí.
   Los movimientos (k: ...) están implementados en js/game.js dentro de MOVES.
   ============================================================================= */
(function () {
  const TAU = Math.PI * 2;
  CF_PERSONAJES['ukyo'] = {
    name: 'ItzUkyo', title: 'Espada Carmesí', role: 'ESPADACHÍN', color: '#e0263a', hp: 112, spd: 1.09, ai: 'melee', stance: 'idle', weapon: 'sword', m1set: [] /* ver Ataques basicos/Code/ataques-basicos.js */, introDraw: .2, fireSword: true,
    desc: 'Espadachín de fuego: barre el piso con la hoja, atraviesa a los rivales de una estocada, lanza cuchillas que vuelven solas y escupe bolas de fuego que dejan el suelo ardiendo. Al despertar su espada se envuelve en llamas.',
    stats: [3, 4, 4, 3, 3],
    skin: { skin: '#ffcdc5', hair: '#2e0300', eye: '#e0263a', shirt: '#16142b', pants: '#2b2d3b', shoes: '#150100', sleeve: 12 },
    skinData: 'personajes/ukyo/skin.png',
    skills: [
      { n: 'Barrido', d: 'Barre la espada a ras del piso: una onda baja viaja hacia delante y hace caer a todos los que toca.', k: 'ukSweep', cd: 6, o: { dmg: 7, range: 12 }, r: [2, 12], tags: 'proj aoe' },
      { n: 'Estocada', d: 'Sale disparado con la punta al frente: atraviesa al primer rival, lo arrastra clavado y lo lanza al final del tramo.', k: 'ukLunge', cd: 7, o: { dmg: 8, dmg2: 6, dist: 9 }, r: [3, 11], tags: 'gap gb' },
      { n: 'Cuchillas arrojadizas', d: 'Lanza tres cuchillas en abanico. Las que aciertan se quedan clavadas y, al rato, vuelven a su mano atravesando otra vez al rival.', k: 'ukKnives', cd: 5, o: { dmg: 4, count: 3 }, r: [3, 22], tags: 'proj' },
      { n: 'Bola de fuego', d: 'Escupe una bola de fuego que explota al chocar y deja el suelo ardiendo unos segundos: quien lo pise se quema.', k: 'ukFireball', cd: 8, o: { dmg: 10 }, r: [3, 26], tags: 'proj aoe' },
    ],
    ult: { n: 'Fénix Carmesí', d: 'Su espada arde en llamas: durante el despertar sus golpes prenden fuego a los rivales y sus habilidades se vuelven fuego puro.', k: 'serious', o: {}, r: [0, 12] },
    intro: [[0, 'idle', 500], [.5, 'scepterW', 700], [1.0, 'sweep', 500], [1.4, 'idle', 400]],
    cine: [[0, 'charge', 400], [.7, 'castUp', 600], [1.2, 'jump', 500]],
    // Habilidades que reemplazan a las normales al despertar (ulti)
    awk: [
    { n: 'Corte Solar', d: 'Alza la espada ardiendo y baja un arco de fuego enorme que atraviesa a todos los que encuentra y los lanza al aire.', k: 'ukSun', cd: 8, o: { dmg: 9 }, r: [3, 20], tags: 'proj' },
    { n: 'Corte Instantáneo', d: 'Se queda inmóvil, desaparece en un tajo y vuelve a envainar. El rival tarda un instante en notar que ya está cortado.', k: 'chore', cd: 14, o: { id: 'ukIai' }, r: [0, 5], tags: 'close gap gb', cine: 1 },
    { n: 'Espada de Fénix', d: 'Clava la espada y la enciende: durante 12 s corre más rápido y cada golpe que da prende fuego al rival.', k: 'ukPhoenix', cd: 14, o: { dur: 12 }, r: [0, 12], tags: 'close' },
    { n: 'Anillo Ígneo', d: 'Clava la espada en el piso y suelta dos olas de fuego seguidas que empujan, queman y lanzan a los rivales cercanos.', k: 'ukRing', cd: 11, o: { dmg: 7 }, r: [0, 6], tags: 'aoe gb' },
    ],
    // Consejos de uso que salen en el Libro de habilidades (S1-S4 normales, A1-A4 despierto, F sin lanza, U ulti)
    consejos: {
      'S1': 'Hace caer a todos los que toca: buena para empezar combos o frenar a un grupo.',
      'S2': 'Atraviesa al primero y lo arrastra clavado: rompe guardia y te aleja del peligro.',
      'S3': 'Las cuchillas que se clavan vuelven a tu mano y pegan otra vez: tiralas y alejate.',
      'S4': 'El piso queda ardiendo unos segundos: tirala por donde el rival tenga que pasar.',
      'A1': 'Atraviesa a todos en línea y los lanza al aire: apuntá a los grupos.',
      'A2': 'Cinemática: el corte llega antes de que se vea. Usala de cerca.',
      'A3': 'Durante 12 s corrés más y cada golpe prende fuego: activala antes de lanzarte con el combo.',
      'A4': 'Dos olas de fuego alrededor tuyo: perfecta cuando te rodean.',
      'U': 'Todo prende fuego durante el despertar: el combo normal se vuelve mucho más peligroso.',
    },
    // Multiplicador de daño ajustado con duelos de bots (1 = normal)
    dmgMul: .86,
  };
})();

/* ===== personajes/ukyo/Ataques basicos/Code/ataques-basicos.js ===== */
/* Ataques básicos de ItzUkyo (combo de 5 golpes del clic izquierdo)
   Cada golpe: anim = animación, arc = estela del golpe, reach/r = alcance y radio, spin = giro. */
(function () {
  const TAU = Math.PI * 2;
  CF_PERSONAJES['ukyo'].m1set = [
  { anim: [[0, 'scepterW', 900], [.06, 'sweep', 1400], [.17, 'sweepRec', 500]], arc: { tilt: .5, len: 2.6, r: 2.1, w: .45, dir: 1 }, reach: 1.6, r: 1.5 },
  { anim: [[0, 'sweep', 900], [.06, 'sweep_w', 1400], [.17, 'sweepRec', 500]], arc: { tilt: -.4, len: 2.6, r: 2.1, w: .45, dir: -1 }, reach: 1.6, r: 1.5 },
  { anim: [[0, 'thrust_w', 900], [.06, 'thrust', 1400], [.16, 'thrustRec', 500]], stab: true, reach: 1.95, r: 1.15 },
  { anim: [[0, 'scepterW', 900], [.09, 'scepterSmash', 1400], [.26, 'gatoHero', 450]], arc: { tilt: 1.4, len: 2.4, r: 2.2, w: .7, dir: -1 }, reach: 1.7, r: 1.6 },
  { anim: [[0, 'thrust_w', 900], [.08, 'upthrust', 1400]], arc: { tilt: 1.57, len: 1.6, r: 2.2 }, reach: 1.6, r: 1.3 },
  ];
})();

/* ===== personajes/mattux/personaje.js ===== */
/* =============================================================================
   PERSONAJE · Mattux  (id: mattux)
   Todo lo de este personaje vive en la carpeta personajes/mattux/
     personaje.js  este archivo: estadísticas, habilidades, despertar, consejos
     skin.png      su skin (se puede reemplazar sin tocar código)
   Para cambiar el equilibrio (vida, velocidad, daño, recargas) edita los números de aquí.
   Los movimientos (k: ...) están implementados en js/game.js dentro de MOVES.
   ============================================================================= */
(function () {
  const TAU = Math.PI * 2;
  CF_PERSONAJES['mattux'] = {
    name: 'Mattux', title: 'Velocista Sónico', role: 'VELOCISTA', color: '#2f6bff', hp: 88, spd: 1.16, ai: 'melee', stance: 'idle',
    desc: 'El más rápido del juego: corre, rueda y rebota. Se hace bola en un Spin Dash, salta de rival en rival con el ataque teledirigido, lanza ondas sónicas y levanta un tornado con el Ciclón Sónico. Al despertar se vuelve Súper: dorado, más veloz y con el poder de las esmeraldas.',
    stats: [3, 3, 5, 3, 4],
    skin: { skin: '#f0c9a8', hair: '#1c2e8c', eye: '#2f6bff', shirt: '#2f6bff', pants: '#2f6bff', shoes: '#c4162a', sleeve: 12 },
    skinData: 'personajes/mattux/skin.png',
    skills: [
      { n: 'Spin Dash', d: 'Se hace bola, carga un instante y sale disparado girando: arrolla a todos los que toca en el camino.', k: 'sonSpin', cd: 8, o: { dmg: 6.5 }, r: [3, 14], tags: 'gap gb' },
      { n: 'Ataque Teledirigido', d: 'Salta hacia el rival más cercano convertido en bola y rebota para encadenar hasta tres rivales.', k: 'sonHoming', cd: 8, o: { dmg: 6.5 }, r: [3, 18], tags: 'gap proj' },
      { n: 'Onda Sónica', d: 'Dos tajos de viento azul salen en abanico y cortan todo a su paso.', k: 'sonBoom', cd: 9, o: { dmg: 5.5 }, r: [2, 24], tags: 'proj' },
      { n: 'Ciclón Sónico', d: 'Corre en círculos a la velocidad de la luz y levanta un tornado azul: arrastra a los rivales hacia dentro, los golpea sin parar y al final los lanza por los aires. No lo interrumpen los golpes; para librarte, aléjate del círculo.', k: 'sonCyclone', cd: 13, o: { dmg: 2.4 }, r: [0, 7], tags: 'aoe close gb' },
    ],
    ult: { n: 'Súper Mattux', d: 'Se vuelve dorado: más velocidad y habilidades nuevas con el poder del caos.', k: 'serious', o: {}, r: [0, 15] },
    intro: [[0, 'idle', 400], [.45, 'jabR_w', 600], [.65, 'jabR', 900], [1.2, 'idle', 400]],
    cine: [[0, 'charge', 400], [.7, 'castUp', 600], [1.2, 'jump', 500]],
    // Habilidades que reemplazan a las normales al despertar (ulti)
    awk: [
    { n: 'Súper Spin Dash', d: 'Un Spin Dash enorme y dorado que dura más y golpea más fuerte.', k: 'sonSpin', cd: 7, o: { dmg: 10, sup: 1 }, r: [3, 18], tags: 'gap gb' },
    { n: 'Aceleración Sónica', d: 'Corre más rápido que el sonido atravesando a todos y cierra con una onda de choque.', k: 'sonBoost', cd: 9, o: { dmg: 10 }, r: [3, 22], tags: 'gap gb' },
    { n: 'Lanzas del Caos', d: 'Cinco lanzas de energía dorada giran a tu alrededor y salen solas hacia los rivales.', k: 'orbitals', cd: 10, o: { n: 5, kind: 'shard', dur: 7, rate: .42, proj: { speed: 44, dmg: 5, stun: .5, size: .3, long: 4, homing: 3 } }, r: [0, 14], tags: 'proj' },
    { n: 'Explosión del Caos', d: 'Carga toda la energía de las esmeraldas y la libera en una explosión que lanza a todos por los aires.', k: 'sonBlast', cd: 13, o: { dmg: 18 }, r: [0, 9], tags: 'aoe close gb' },
    ],
    // Consejos de uso que salen en el Libro de habilidades (S1-S4 normales, A1-A4 despierto, F sin lanza, U ulti)
    consejos: {
      'S1': 'Carga un instante y sale disparado: arrolla a todos en línea y rompe guardia.',
      'S2': 'Busca solo al rival más cercano y rebota hasta tres: genial contra grupos.',
      'S3': 'Dos tajos en abanico a distancia: sirven para pegar sin acercarte.',
      'S4': 'Un tornado azul que arrastra a los rivales cercanos y los lanza por los aires: no te lo cancelan, úsalo cuando te rodeen.',
      'A1': 'Más largo y más fuerte que el normal: cruza media ciudad.',
      'A2': 'Atraviesa a todos y cierra con una onda de choque: también sirve para escapar.',
      'A3': 'Cinco lanzas doradas disparan solas durante 7 s mientras peleás.',
      'A4': '18 de daño a todos alrededor: metete en el medio y soltala.',
      'U': 'Más velocidad y habilidades nuevas: no te quedes quieto.',
    },
    // Multiplicador de daño ajustado con duelos de bots (1 = normal)
    dmgMul: .95,
  };
})();

/* ===== personajes/sebolla/personaje.js ===== */
/* =============================================================================
   PERSONAJE · Seb0lla  (id: sebolla)
   Todo lo de este personaje vive en la carpeta personajes/sebolla/
     personaje.js  este archivo: estadísticas, habilidades, despertar, consejos
     skin.png      su skin (se puede reemplazar sin tocar código)
   Para cambiar el equilibrio (vida, velocidad, daño, recargas) edita los números de aquí.
   Los movimientos (k: ...) están implementados en js/game.js dentro de MOVES.
   ============================================================================= */
(function () {
  const TAU = Math.PI * 2;
  CF_PERSONAJES['sebolla'] = {
    name: 'Seb0lla', title: 'El del Paquete Misterioso', role: 'HUMORISTA', color: '#fa6c00', hp: 100, spd: 1.05, ai: 'mid', stance: 'idle', verity: true,
    desc: 'Humorista de Minecraft y mejor amigo de Verity, la esfera sonriente que lo sabe todo y lo acompaña siempre. En su estado normal pelea a puñetazo limpio con ella (Paliza, Pelota y Sándwich) y se defiende con un Parry. Al despertar Verity se pone seria y todo se vuelve cinemática: Dúo Dinámico, Rayo a Quemarropa, Maratón y la gran Verity Gigante, un humanoide enorme al que monta como a un caballo.',
    stats: [3, 4, 4, 3, 4],
    skin: { skin: '#a97864', hair: '#664b3d', eye: '#464a99', shirt: '#fa6c00', pants: '#464a99', shoes: '#a0a3ad', sleeve: 12 },
    skinData: 'personajes/sebolla/skin.png',
    // golpes basicos de Seb0lla: mas alcance y avanzan hacia el rival (antes solo pegaban pegado a el)
    m1set: [
      { anim: [[0, 'jabR_w', 800], [.05, 'jabR', 1100]], arc: { tilt: .25, dir: 1 }, reach: 1.9, r: 1.65, lunge: 6.5 },
      { anim: [[0, 'jabL_w', 800], [.05, 'jabL', 1100]], arc: { tilt: -.25, dir: -1 }, reach: 1.9, r: 1.65, lunge: 6.5 },
      { anim: [[0, 'hook_w', 800], [.06, 'hook', 1100]], arc: { tilt: .08, dir: 1, len: 2.9, r: 1.75, w: .6 }, reach: 2.1, r: 1.95, lunge: 7 },
      { anim: [[0, 'kick_w', 800], [.08, 'kick', 1100]], arc: { tilt: -.45, r: 1.95, w: .75, len: 2.8, dir: -1 }, reach: 2.3, r: 2.05, lunge: 7 },
      { anim: [[0, 'upper_w', 800], [.08, 'upper', 1100]], arc: { tilt: 1.57, r: 1.6, len: 2.4 }, reach: 2.0, r: 1.85, lunge: 5 },
    ],
    skills: [
      { n: 'Paliza de Verity', d: 'Se lanza sobre el rival y le da una lluvia de puñetazos; Verity entra con un cabezazo y un gancho final lo manda por los aires.', k: 'sebBrawlA', cd: 9, o: {}, r: [0, 6], tags: 'close gap gb' },
      { n: 'Pelota de Verity', d: 'Patea al rival al cielo y Verity lo remata desde arriba, estampándolo contra el piso con una onda de choque.', k: 'sebBallA', cd: 11, o: {}, r: [0, 4], tags: 'close gb' },
      { n: 'Sándwich', d: 'Verity aparece detrás del rival: Seb0lla y ella se lo pasan de golpe en golpe como ping-pong y lo aplastan con un aplauso explosivo.', k: 'sebSandA', cd: 10, o: {}, r: [0, 4], tags: 'close gb' },
      { n: 'Parry', d: 'Se cubre con los brazos 0.5 s: si lo golpean, Verity aparece frente al atacante, lo aturde, lo empuja y Seb0lla se cura un poco.', k: 'sebParry', cd: 8, o: {}, r: [0, 4], tags: 'counter' },
    ],
    ult: { n: 'Verity™', d: 'Abre un paquete misterioso y Verity despierta: se agranda, lo cura todo y empieza a atacar sola. Sus habilidades pasan a ser cinemáticas de pelea: Dúo Dinámico, Rayo a Quemarropa, Maratón de Verity y Verity Gigante.', k: 'serious', o: {}, r: [0, 12] },
    intro: [[0, 'idle', 500], [.5, 'castUp', 700], [1.0, 'point', 500], [1.4, 'idle', 400]],
    cine: [[0, 'charge', 400], [.7, 'castUp', 600], [1.2, 'jump', 500]],
    // Habilidades que reemplazan a las normales al despertar (ulti)
    awk: [
    { n: 'Verity Gigante', d: 'Verity se transforma en una criatura humanoide enorme, Seb0lla se sube a su cabeza y la conduces como a un caballo 12 s: sus pasos aplastan con un radio enorme, destruyen edificios y puedes embestir con Q.', k: 'sebMount', cd: 20, o: { dur: 12 }, r: [0, 40], tags: '' },
    { n: 'Dúo Dinámico', d: 'Ráfaga de más de diez golpes a toda velocidad (¡ORA ORA ORA!) y Verity cae desde el cielo con un puñetazo gigante que parte el piso.', k: 'chore', cd: 14, o: { id: 'sebDuo' }, r: [0, 5], tags: 'close gap gb', cine: 1 },
    { n: 'Rayo a Quemarropa', d: 'Lo agarra del cuello, lo golpea tres veces mientras Verity carga, y lo lanza de cabeza contra su rayo.', k: 'chore', cd: 13, o: { id: 'sebPoint' }, r: [0, 5], tags: 'close gap gb', cine: 1 },
    { n: 'Maratón de Verity', d: 'Se teletransporta alrededor del rival golpeándolo desde todos los lados sin parar y lo remata con una patada voladora.', k: 'chore', cd: 12, o: { id: 'sebMarathon' }, r: [0, 5], tags: 'close gap gb', cine: 1 },
    ],
    // Consejos de uso que salen en el Libro de habilidades (S1-S4 normales, A1-A4 despierto, F sin lanza, U ulti)
    consejos: {
      'S1': 'Se lanza sobre el rival: buena para empezar la pelea, y rompe guardia.',
      'S2': 'Patea al rival al cielo y Verity lo estampa: usala de cerca.',
      'S3': 'Verity aparece atrás del rival: no tiene a dónde escapar.',
      'S4': 'Activala justo antes de que te peguen: si aciertan, Verity los aturde y vos te curás.',
      'A1': 'Durante 12 s manejás a Verity gigante: caminá encima de los rivales y usá Q para embestir.',
      'A2': '¡ORA ORA ORA!: cinemática de cerca con más de diez golpes.',
      'A3': 'Lo agarra del cuello y lo lanza de cabeza contra el rayo de Verity.',
      'A4': 'Lo golpea desde todos los lados y remata con una patada voladora.',
      'U': 'Verity se agranda, te cura del todo y ataca sola: tus habilidades pasan a ser cinemáticas.',
    },
    // Multiplicador de daño ajustado con duelos de bots (1 = normal)
    dmgMul: .95,
  };
})();

/* ===== personajes/randi/personaje.js ===== */
/* =============================================================================
   PERSONAJE · ElRandi  (id: randi)
   Todo lo de este personaje vive en la carpeta personajes/randi/
     personaje.js  este archivo: estadísticas, habilidades, despertar, consejos
     skin.png      su skin (se puede reemplazar sin tocar código)
   Para cambiar el equilibrio (vida, velocidad, daño, recargas) edita los números de aquí.
   Los movimientos (k: ...) están implementados en js/game.js dentro de MOVES.
   ============================================================================= */
(function () {
  const TAU = Math.PI * 2;
  CF_PERSONAJES['randi'] = {
    name: 'ElRandi', title: 'Invocador del Perú', role: 'INVOCADOR', color: '#d6222c', hp: 100, spd: 1.03, ai: 'mid', stance: 'idle',
    desc: 'Peruano y maestro de las sombras (a lo Megumi). Sus palomas MARCAN al rival (Picoteado) y el resto de habilidades se aprovecha de esas marcas; corre dibujando líneas de Nazca y se toma un pisco para chispearse. Al despertar (G) gana Cóndor, Perros viringos, el duelo Tinku y la gran invocación: acércate a un rival y llama a Capitán Perú.',
    stats: [3, 3, 4, 3, 4],
    skin: { skin: '#c99a7b', hair: '#8b3a12', eye: '#2b1a10', shirt: '#1b1517', pants: '#1b1517', shoes: '#1b1517', sleeve: 12 },
    skinData: 'personajes/randi/skin.png',
    skills: [
      { n: 'Paloma Mensajera', d: 'Una paloma veloz persigue al rival y lo marca con PICOTEADO (hasta ×3, 7 s). Cada marca hace que sus habilidades le peguen un 12 % más fuerte.', k: 'randiPaloma', cd: 5, o: { dmg: 3.2 }, r: [3, 26], tags: 'proj' },
      { n: 'Cuyes Bomba', d: 'Suelta cuatro cuyes que corren por el suelo, saltan y estallan junto al rival. Si estaba marcado con Picoteado, gasta las marcas y sufre daño extra.', k: 'randiCuyes', cd: 9, o: { dmg: 2.8 }, r: [2, 16], tags: 'aoe' },
      { n: 'Estampida Andina', d: 'Llama a una manada de llamas que carga en línea recta arrasando todo a su paso: lanza por los aires a quien toquen y rompe lo que encuentre.', k: 'randiLlamas', cd: 11, o: { dmg: 6 }, r: [2, 16], tags: 'proj gap' },
      { n: 'Pisco Sour', d: 'Se toma un pisco sour: 7 s CHISPEADO, más rápido (×1.3), pega un 20 % más y se cura un poco con cada golpe.', k: 'randiPisco', cd: 16, o: { dur: 7 }, r: [0, 14], tags: 'buff' },
    ],
    ult: { n: 'Sombras del Perú', d: 'ElRandi despierta 30 s: se cura del todo y sus habilidades cambian por otras más fuertes, entre ellas la invocación de Capitán Perú (cerca de un rival; gasta 12 s de despertar).', k: 'serious', o: {}, r: [0, 12] },
    intro: [[0, 'idle', 500], [.5, 'castUp', 700], [1.0, 'point', 500], [1.4, 'idle', 400]],
    cine: [[0, 'charge', 400], [.7, 'castUp', 600], [1.2, 'jump', 500]],
    // Habilidades que reemplazan a las normales al despertar (ulti)
    awk: [
    { n: 'Capitán Perú', d: 'La gran invocación (necesita un rival cerca y gasta 12 s de despertar): Capitán Perú patea a ElRandi y pasas a controlarlo. Matar y golpear le suma tiempo; cuando se acaba, Capitán Perú cae y ElRandi con él.', k: 'randiMahoraga', cd: 3, o: {}, r: [0, 9], tags: 'close' },
    { n: 'Cóndor de los Andes', d: 'Un cóndor cae del cielo sobre el rival, lo atrapa y lo sube; un instante después lo suelta contra el piso.', k: 'randiCondor', cd: 10, o: { dmg: 9 }, r: [3, 24], tags: 'proj gap' },
    { n: 'Perros Viringos', d: 'Dos perros peruanos sin pelo salen corriendo y muerden al rival por los dos lados durante 9 s.', k: 'randiPerros', cd: 14, o: {}, r: [0, 22], tags: 'proj' },
    { n: 'Tinku', d: 'Levanta un círculo de piedras: tú y el rival quedan encerrados 6 s en un duelo andino. Mientras dure, pegas un 20 % más fuerte.', k: 'randiTinku', cd: 18, o: {}, r: [0, 7], tags: 'close' },
    ],
    // Consejos de uso que salen en el Libro de habilidades (S1-S4 normales, A1-A4 despierto, F sin lanza, U ulti)
    consejos: {
      'S1': 'Empezá siempre por acá: cada marca de Picoteado hace que tus habilidades peguen un 12 % más (hasta ×3).',
      'S2': 'Si el rival tiene marcas, las gasta para hacer daño extra: tirala después de 2 o 3 palomas.',
      'S3': 'Las llamas arrasan en línea recta y rompen lo que encuentran: buena contra grupos.',
      'S4': '7 s más rápido y pegando un 20 % más: tomalo antes de lanzarte a pelear.',
      'A1': 'Necesitás un rival cerca y gasta 12 s de despertar: pasás a controlar a Capitán Perú, que se vuelve más resistente con cada golpe que recibe.',
      'A2': 'Atrapa al rival desde el cielo y lo suelta contra el piso: funciona de lejos.',
      'A3': 'Dos perros lo muerden por los dos lados durante 9 s: soltalos y seguí peleando.',
      'A4': 'Te encierra con el rival 6 s y pegás un 20 % más: usala contra el más débil para que no escape.',
      'U': 'Te cura del todo y dura 30 s: es el momento de invocar a Capitán Perú.',
    },
    // Multiplicador de daño ajustado con duelos de bots (1 = normal)
    dmgMul: 1.05,
  };
})();

/* ===== personajes/capitan/personaje.js ===== */
/* =============================================================================
   PERSONAJE · Capitán Perú  (id: capitan)
   Todo lo de este personaje vive en la carpeta personajes/capitan/
     personaje.js  este archivo: estadísticas, habilidades, despertar, consejos
     skin.png      su skin (se puede reemplazar sin tocar código)
   Para cambiar el equilibrio (vida, velocidad, daño, recargas) edita los números de aquí.
   Los movimientos (k: ...) están implementados en js/game.js dentro de MOVES.
   ============================================================================= */
(function () {
  const TAU = Math.PI * 2;
  CF_PERSONAJES['capitan'] = {
    name: 'Capitán Perú', title: 'Héroe de la Patria', role: 'INVOCACIÓN', color: '#e63946', hp: 160, spd: 1.08, ai: 'melee', stance: 'idle', hidden: true, adapt: true, noUlt: true,
    desc: 'El Gran General invocado por ElRandi. Pega duro y se adapta: cada golpe que recibe lo hace más resistente a ese rival.', stats: [5, 3, 4, 2, 4],
    skin: { skin: '#c99a7b', hair: '#1c1616', eye: '#2b1a10', shirt: '#d6222c', pants: '#f0eee8', shoes: '#d6222c', sleeve: 12 },
    skinData: 'personajes/capitan/skin.png',
    skills: [
      { n: 'Patada Peruana', d: 'Sale disparado con una patada voladora que lanza al rival muy lejos.', k: 'rush', cd: 7, o: { dmg: 10, kb: 20, up: 7, ragdoll: 1.1, pose: 'kickRush', hitPose: 'kick' }, r: [2, 12], tags: 'gap gb' },
      { n: '¡Fuerza Peruana!', d: 'Salta y cae con un impacto que aplasta todo alrededor.', k: 'slam', cd: 9, o: { radius: 5, dmg: 12 }, r: [0, 5], tags: 'aoe gb' },
      { n: 'Combo Bicolor', d: 'Gancho al cielo, salto y remate rojiblanco.', k: 'airCombo', cd: 8, o: { dmg: 13 }, r: [0, 3], tags: 'close' },
      { n: 'Rueda de Adaptación', d: 'Modo defensa 3.5 s: el próximo golpe que reciba lo recupera 15 de vida y lo hace mucho más resistente a ese rival.', k: 'capAdapt', cd: 12, o: {}, r: [0, 8], tags: 'counter' },
    ],
    ult: { n: '—', d: '', k: 'serious', o: {}, r: [0, 0] }, intro: [], cine: [],
    // Multiplicador de daño ajustado con duelos de bots (1 = normal)
    dmgMul: 1.1,
  };
})();

/* ===== personajes/jesuluto/personaje.js ===== */
/* =============================================================================
   PERSONAJE · Jesuluto  (id: jesuluto)
   Todo lo de este personaje vive en la carpeta personajes/jesuluto/
     personaje.js  este archivo: estadísticas, habilidades, despertar, consejos
     skin.png      su skin (se puede reemplazar sin tocar código)
   Para cambiar el equilibrio (vida, velocidad, daño, recargas) edita los números de aquí.
   Los movimientos (k: ...) están implementados en js/game.js dentro de MOVES.
   ============================================================================= */
(function () {
  const TAU = Math.PI * 2;
  CF_PERSONAJES['jesuluto'] = {
    name: 'Jesuluto', title: 'Computadora del Caos', role: 'ORDENADOR', color: '#0078d7', hp: 100, spd: 1, ai: 'mid', stance: 'idle', screenHead: true, bsod: true,
    desc: 'Una computadora con vida propia. Su pantalla le cambia la cara según la pelea: lanza ventanas de error, vuelve atrás en el tiempo con Ctrl+Z, formatea el piso y siempre lo acompaña Clippy, el asistente que ataca solo. Al despertar llega la Pantalla Azul.',
    stats: [3, 3, 4, 4, 3],
    skin: { skin: '#f2b07a', hair: '#e8a860', eye: '#6bff3a', shirt: '#f0a84e', pants: '#f0a84e', shoes: '#f0c9a0', sleeve: 12 },
    slim: true, skinData: 'personajes/jesuluto/skin.png',
    skills: [
      { n: 'Ventanas de Error', d: 'Lanza cuatro ventanas de error que persiguen al rival; las tres primeras aturden y la última es enorme: «ERROR FATAL», lo lanza por los aires.', k: 'jlError', cd: 7, o: { dmg: 4.5 }, r: [3, 20], tags: 'proj' },
      { n: 'Clipazo', d: '«¡Parece que estás atacando!» Clippy sale disparado, golpea y aturde al rival y vuelve emocionado: durante 6 s ayuda mucho más con cada golpe tuyo.', k: 'jlClippy', cd: 11, o: { dmg: 8, dur: 6 }, r: [2, 22], tags: 'gap' },
      { n: 'Ctrl + Z', d: 'Deshace los últimos 3 segundos: vuelve a donde estabas y recupera vida. La copia que deja atrás estalla.', k: 'jlUndo', cd: 11, o: {}, r: [0, 4], tags: 'gap' },
      { n: 'Formatear C:', d: 'Empieza a formatear el piso a su alrededor (¡sin apagar!). Al llegar al 100 % estalla, rompe guardias y lanza a los rivales.', k: 'jlFormat', cd: 10, o: { dmg: 11, r: 6.2 }, r: [0, 6], tags: 'close aoe gb' },
    ],
    ult: { n: 'Pantalla Azul', d: 'Se cuelga con una Pantalla Azul de la Muerte que lanza una onda y llena todo de errores. Al despertar se cura del todo, Clippy crece y sus habilidades se vuelven puro caos de Windows.', k: 'serious', o: {}, r: [0, 12] },
    intro: [[0, 'idle', 500], [.5, 'castUp', 700], [1.0, 'point', 500], [1.4, 'idle', 400]],
    cine: [[0, 'idle'], [4.80, 'idle'], [4.86, 'jJlGlitchRise'], [5.26, 'jJlGlitchHero'], [5.58, 'jJlGlitchStand']],
    cineDur: 5.75, cineNoBB: true,
    // Habilidades que reemplazan a las normales al despertar (ulti)
    awk: [
    { n: 'Lluvia de Errores', d: 'Marca una zona y le llueven ventanas de error del cielo: cada una explota al caer.', k: 'jlRain', cd: 11, o: { dmg: 3.6 }, r: [3, 24], tags: 'aoe' },
    { n: 'Clippy Gigante', d: 'Clippy se hace enorme, se lanza sobre el rival y cae de golpe lanzándolo por los aires.', k: 'jlGiant', cd: 13, o: { dmg: 13 }, r: [3, 22], tags: 'gap gb' },
    { n: 'No Responde', d: 'Una barra de progreso gigante avanza arrasando: quien toca queda congelado «sin responder» y con la guardia rota.', k: 'jlWave', cd: 11, o: { dmg: 7 }, r: [3, 22], tags: 'proj gb' },
    { n: 'Virus.exe', d: 'Cinco virus orbitan a tu alrededor y salen a infectar al rival; cada uno estalla al tocar.', k: 'orbitals', cd: 9, o: { n: 5, kind: 'orb', dur: 7, rate: .55, proj: { speed: 30, dmg: 5, size: .45, explode: 2.2, homing: 2 } }, r: [0, 25], tags: 'proj' },
    ],
    // Consejos de uso que salen en el Libro de habilidades (S1-S4 normales, A1-A4 despierto, F sin lanza, U ulti)
    consejos: {
      'S1': 'Las tres primeras ventanas aturden y la última, ERROR FATAL, lo lanza: tirala desde lejos.',
      'S2': 'Además de pegar, Clippy te ayuda más durante 6 s: usala antes de empezar el combo.',
      'S3': 'Te devuelve adonde estabas hace 3 s y te cura: usala cuando te estén ganando.',
      'S4': 'Tarda en cargar: plantate en el medio de un grupo y que no te saquen antes del 100 %.',
      'A1': 'Llueve sobre la zona marcada: buena contra grupos o rivales quietos.',
      'A2': 'Clippy cae encima del rival y lo lanza: rompe guardia.',
      'A3': 'Congela a quien toca y le rompe la guardia: tirala a una fila de rivales.',
      'A4': 'Cinco virus disparan solos durante 7 s: activala y seguí atacando.',
      'U': 'Te cura del todo y Clippy crece: tus habilidades pasan a ser puro caos de Windows.',
    },
    // Multiplicador de daño ajustado con duelos de bots (1 = normal)
    dmgMul: .9,
  };
})();

/* ===== personajes/sunn/personaje.js ===== */
/* =============================================================================
   PERSONAJE · Sunn  (id: sunn)  ·  tematica Iron Man
   Todo lo de este personaje vive en la carpeta personajes/sunn/
     personaje.js  este archivo: estadisticas, habilidades, despertar, consejos
     skin.png      su skin (se puede reemplazar sin tocar codigo)
   Lo acompana MINI, su companera pequena (js/mini.js): sigue a Sunn y le ayuda a disparar.
   Los movimientos (k: ...) estan implementados en js/game.js dentro de MOVES.
   ============================================================================= */
(function () {
  CF_PERSONAJES['sunn'] = {
    name: 'Sunn', title: 'Armadura Escarlata', role: 'ARMADURA', color: '#d4202c', hp: 98, spd: 1.04, ai: 'ranged', stance: 'idle', miniCompanion: true, canFly: true,
    desc: 'Un genio con armadura escarlata y dorada. Dispara repulsores desde las palmas, lanza salvas de misiles que persiguen, marca el suelo para un impacto orbital y vuela con los propulsores. Siempre lo acompaña Mini, su pequeña ayudante cabezona, que ataca con él. Al despertar la armadura se sobrecarga.',
    stats: [4, 3, 4, 5, 3],
    skinData: 'personajes/sunn/skin.png',
    skin: { skin: '#e8c79c', hair: '#3a2418', eye: '#7df9ff', shirt: '#c0262e', pants: '#c0262e', shoes: '#d4a017', sleeve: 12 },
    skills: [
      { n: 'Repulsores Gemelos', d: 'Dispara dos rayos de energía, uno por cada palma, que persiguen un poco al rival.', k: 'sunnTwin', cd: 6, o: { dmg: 5.5 }, r: [3, 26], tags: 'proj' },
      { n: 'Salva Stark', d: 'Cinco misiles salen de la armadura, buscan al rival y explotan al tocarlo.', k: 'sunnMissiles', cd: 9, o: { dmg: 5, n: 5 }, r: [4, 30], tags: 'proj aoe' },
      { n: 'Mini al ataque', d: 'Mini corre hasta el rival y lo golpea sin parar; el último golpe lo lanza por los aires.', k: 'sunnMiniStrike', cd: 11, o: { dmg: 2.8, dmg2: 6 }, r: [3, 24], tags: 'gap' },
      { n: 'Mini bombardea', d: 'Marca una zona: Mini sale volando con las botas y deja caer tres bombas rosadas.', k: 'sunnMiniBomb', cd: 12, o: { dmg: 5.5 }, r: [3, 24], tags: 'aoe' },
    ],
    ult: { n: 'Protocolo Casa Vacía', d: 'Sunn alza el vuelo y Mini lo acompaña: una lluvia de misiles cae sobre todos los rivales cercanos.', k: 'sunnUlt', o: { n: 11, dmg: 6.5 }, r: [0, 30] },
    intro: [[0, 'idle', 400], [.45, 'castUp', 600], [1.1, 'idle', 400]],
    cine: [[0, 'charge', 400], [.7, 'castUp', 600], [1.2, 'jump', 500]],
    flourish: { dur: 1.0, anim: [[0, 'charge', 500], [.55, 'castUp', 600], [.85, 'idle', 400]] },
    awk: [
      { n: 'Unirrayo Estelar', d: 'Carga el reactor y barre la arena con un rayo dorado enorme que rompe guardias.', k: 'sunnUnibeam', cd: 11, o: { dmg: 2.9 }, r: [4, 32], tags: 'proj gb' },
      { n: 'Enjambre de Drones', d: 'Cuatro drones orbitan a tu alrededor y disparan solos al rival durante varios segundos.', k: 'sunnDrones', cd: 12, o: { n: 10, dmg: 3.4 }, r: [0, 32], tags: 'proj' },
      { n: 'Misil Estelar', d: 'Marca una gran zona: dos segundos después cae un misil que lanza a todos por los aires.', k: 'sunnNuke', cd: 14, o: { dmg: 20 }, r: [4, 34], tags: 'aoe gb' },
      { n: 'Armadura Reforzada', d: 'La armadura se refuerza: te cura y te vuelve invulnerable unos segundos.', k: 'sunnShield', cd: 16, o: { heal: 18, time: 2.5 }, r: [0, 10], tags: 'close' },
    ],
    consejos: {
      'S1': 'Dos rayos rápidos: ideal para pegar de lejos y empujar.',
      'S2': 'Los misiles buscan solos: úsalos cuando el rival se mueve mucho.',
      'S3': 'Mini ataca por ti: tú sigues moviéndote y puedes pegar a la vez.',
      'S4': 'Marca bien la zona: Mini tarda un instante en soltar las bombas.',
      'A1': 'Barre un arco enorme: ponte de frente a una fila de rivales.',
      'A2': 'Los drones disparan solos mientras tú peleas o huyes.',
      'A3': 'La marca avisa 2 s antes: obliga a moverse o úsalo con el rival atrapado.',
      'A4': 'Úsala cuando estés a punto de perder: te cura y no te pueden golpear un momento.',
      'U': 'Cae una lluvia de misiles sobre todos los rivales cercanos. R: vuelo con la armadura (WASD, Espacio sube, C baja).',
    },
    dmgMul: .9,
  };
})();

/* ===== sonidos propios de cada habilidad (personajes/<id>/Skills/Sound/<Habilidad>/) ===== */
window.CF_SONIDOS_HAB = {};
