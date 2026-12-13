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
