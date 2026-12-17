/* Coreografía (cinemática · Despertar de Chara) · personaje: rocket · habilidad: ERASE (999999999) · id: rkCocoon
   Chara congela al rival con energía de Determinación, le pregunta si borrar este mundo y lo parte con un tajo 999999999. */
CF.coreografia('rkCocoon', function () {
  return {
    dur: 3.3, catch: 2.2, attClip: 'cine_capullo', vicClip: 'cine_vic_capullo',
    att: [[.1, 'aCatch'], [3.1, 'ninja']], vic: [[.1, 'vConfused'], [2.9, 'vBack']],
    apos: [[0, 0, 0, 0, 0]],
    vpos: [[0, 0, 0, 1.8, 0], [.45, 0, 0, 1.8, 0], [1.0, 0, 1.2, 1.9, .15], [1.85, 0, 1.6, 2.0, 0], [2.15, 0, 1.5, 2.1, 0], [2.4, 0, .4, 2.3, 0, 'i']],
    ev: [
      { t: .12, text: '¿BORRAR este mundo?', who: 'att', fx: 'ring', at: 'vic', r: 2.2, face: 1 },
      { t: .55, hit: 2.5, fx: 'impact', sfx: 'slash' },
      { t: .95, fx: 'ring', at: 'vic', r: 2.8, face: 1, sfx: 'ult' },
      { t: 1.45, text: 'ERASE  =)', who: 'att', fx: 'charge', at: 'att' },
      { t: 2.05, fx: 'line', at: 'vic', sfx: 'slash' },
      { t: 2.18, text: '999999999', who: 'vic', rel: { dmg: 12.5, kb: 16, up: 7, rag: 1.8 }, fx: 'boom', at: 'vic', r: 4.5, big: 1, slow: .18 },
      { t: 2.22, fx: 'crack', at: 'ground' },
    ],
    shots: [[0, 'two', { fov: 48 }], [.55, 'lowA'], [1.35, 'orbit', { r: 4.4, spd: 2.0, h: 1.2 }], [2.05, 'top'], [2.2, 'ground'], [2.75, 'hero']],
  };
});
