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
