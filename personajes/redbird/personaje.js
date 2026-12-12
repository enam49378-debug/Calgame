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
