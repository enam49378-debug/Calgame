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
