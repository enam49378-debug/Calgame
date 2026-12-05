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
    desc: 'Visor Carmesí estilo Cíclope: rayo óptico continuo, disparos de rebote en el suelo, agarre con cañonazo a quemarropa y retroceso acrobático con picado láser.',
    stats: [3, 4, 4, 5, 3],
    skinData: 'personajes/redbird/skin.png',
    skin: { skin: '#e8c79c', hair: '#3e9b35', eye: '#ff2020', shirt: '#2b5fbf', pants: '#f0b400', shoes: '#1d3a8a', sleeve: 12, goggles: '#ff2020' },
    skills: [
      { n: 'Rayo Óptico', d: 'Láser carmesí continuo desde el visor que empuja y quema el suelo. Remate mortal a poca vida.', k: 'rbBeam', cd: 12, o: { len: 24, dmg: 2.1, width: .52 }, r: [2, 22], tags: 'proj' },
      { n: 'Rebote Táctico', d: 'Dispara al suelo para rebotar el láser en ángulo hacia el rival y atraerlo en combo (en el aire ataca en picada).', k: 'rbRicochet', cd: 8, o: { dmg: 11.5 }, r: [2, 18], tags: 'proj gap' },
      { n: 'Furia del Visor', d: 'Embestida que agarra al rival, lo golpea en combo y lo remata con un cañonazo óptico a quemarropa.', k: 'rbVisorGrab', cd: 11, o: { dmg: 16 }, r: [0, 7.5], tags: 'close' },
      { n: 'Retroceso Láser', d: 'En suelo: dispara al piso, rompe guardias y salta en mortal atrás. En el aire: picado meteórico láser.', k: 'rbRecoilDive', cd: 9, o: { dmg: 16.5 }, r: [0, 14], tags: 'close aoe gb' },
    ],
    ult: { n: 'Visor Máximo', d: 'Abre el visor del todo: un rayo gigante que rompe guardias.', k: 'beam', o: { eyes: true, len: 38, width: 1.6, dur: 1.4, dmg: 2.4, gb: true, push: 8, charge: .9 }, r: [2, 28] },
    intro: [[0, 'visorTouch', 600], [.6, 'point', 600], [1.1, 'loose', 400]],
    cine: [[0, 'redStance'], [.5, 'visorTouch'], [.78, 'lookDown'], [1.0, 'charge'], [1.35, 'point'], [1.6, 'redHero']],
    cineEyes: .5,
    flourish: { dur: 1.0, anim: [[0, 'visorTouch', 600], [.55, 'point', 600], [.85, 'redStance', 400]], eyes: true },
    // Habilidades que reemplazan a las normales al despertar (ulti)
    awk: [
    { n: 'Sobrecarga del Visor', d: 'Carga el visor al máximo y suelta un rayo enorme que rompe guardias y empuja muy lejos.', k: 'rbOverload', cd: 10, o: { hold: 1.95 }, r: [4, 26], tags: 'proj gb' },
    { n: 'Prismas Reflectantes', d: 'Deja tres prismas alrededor del rival y el rayo rebota en todos, pegando más fuerte en cada rebote.', k: 'rbMirrors', cd: 11, o: {}, r: [3, 24], tags: 'proj gap' },
    { n: 'Bombardeo Orbital', d: 'Una marca persigue al rival con retraso y el satélite dispara un pilar con dos ondas de columnas.', k: 'rbSatellite', cd: 14, o: { at: 1.7 }, r: [4, 26], tags: 'aoe' },
    { n: 'Ojo del Cosmos', d: 'Redbird camina hasta quedar frente a la cámara, cae de rodillas y suelta un rayo gigante desde el visor. Si el rayo mata a 2 rivales o más, el cosmos responde: el rayo se vuelve más fuerte, rompe un trozo de la Tierra y la cámara baja entre nubes hasta volver a la pelea.', k: 'rbCosmos', cd: 40, o: { need: 2, dmg: 8.5 }, r: [0, 40], tags: 'proj aoe gb' },
    ],
    // Consejos de uso que salen en el Libro de habilidades (S1-S4 normales, A1-A4 despierto, F sin lanza, U ulti)
    consejos: {
      'S1': 'Apuntá con la cámara mientras dura el rayo: empuja al rival y remata con Vaporización Carmesí si tiene poca vida.',
      'S2': 'Rebota el láser desde el suelo para agarrar al rival por la espalda y atraerlo directo a tus golpes básicos.',
      'S3': 'Úsala de cerca para atrapar al rival y encadenar el combo de furia; si tiene poca vida lo ejecuta a quemarropa.',
      'S4': 'En suelo esquiva en mortal atrás rompiendo guardias cercanas; en el aire o justo tras saltar vuelve a activarla para caer en picado láser.',
      'A1': 'Carga casi 2 s: no la uses con rivales encima. Desde lejos rompe guardias y los manda muy lejos.',
      'A2': 'Cada rebote pega más fuerte: funciona mejor contra un rival que se queda en el lugar.',
      'A3': 'La marca persigue con retraso: obligá al rival a moverse o usala cuando esté atrapado.',
      'A4': 'Cinemática: Redbird carga y dispara un rayo gigante (no puedes moverte). Si el rayo mata a 2 rivales o más, la escena sigue en el espacio. Apunta hacia donde haya más rivales juntos.',
      'U': 'Un rayo gigante que rompe guardias: apuntalo a una fila de rivales.',
    },
    // Multiplicador de daño ajustado con duelos de bots (1 = normal)
    dmgMul: .85,
  };
})();
