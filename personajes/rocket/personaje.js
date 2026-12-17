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
    desc: 'En forma base pelea con el poder del Alma Roja de Determinación: cortes de energía, embestidas rápidas y Estrellas de Guardado. Al despertar, Chara domina su cuerpo con el Cuchillo Real y desata la Ruta Genocida.',
    stats: [3, 5, 4, 3, 4],
    skin: { skin: '#c8b898', hair: '#14181f', eye: '#ff1e38', shirt: '#1d252e', pants: '#12181f', shoes: '#141414', sleeve: 12 },
    skinData: 'personajes/rocket/skin.png',
    skills: [
      { n: 'Corte de Alma', d: 'Lanza un tajo rojo de Determinación hacia adelante estilo barra de ataque. Al impactar corta con un destello carmesí.', k: 'rkWeb', cd: 6.5, o: { dmg: 6.5 }, r: [3, 22], tags: 'proj' },
      { n: 'Paso de Determinación', d: 'Destella el Alma Roja y embiste a gran velocidad hacia el rival, rompiendo guardia con un corte cruzado.', k: 'rkZip', cd: 8, o: { dmg: 8 }, r: [4, 22], tags: 'gap gb' },
      { n: 'Ráfaga del Alma', d: 'Desata cuatro impactos rápidos de Determinación al frente; el cuarto libera un pulso dorado-carmesí que lanza al rival.', k: 'rkBite', cd: 8.5, o: { dmg: 2, dmg2: 4.5 }, r: [0, 4.5], tags: 'close' },
      { n: 'Estrella de Guardado', d: 'Planta una Estrella Dorada de SAVE que cura +5 HP a Rocket y explota con Determinación si un rival se acerca.', k: 'rkTraps', cd: 12, o: { dmg: 7.5, root: 1.35, heal: 5 }, r: [0, 10], tags: 'aoe' },
    ],
    ult: { n: 'Chara: Toma de Control', d: 'Chara domina el cuerpo de Rocket: ojos rojos, sonrisa oscura, Cuchillo Real y el poder brutal de la Ruta Genocida (LV 20).', k: 'serious', o: {}, r: [0, 12] },
    intro: [[0, 'ninja', 500], [.5, 'castUp', 700], [1.0, 'point', 500], [1.4, 'idle', 400]],
    cine: [[0, 'charge', 400], [.7, 'castUp', 600], [1.2, 'jump', 500]],
    // Habilidades que reemplazan a las normales cuando Chara domina a Rocket (Despertar)
    awk: [
      { n: 'Corte Infinito', d: 'Chara desata seis tajos carmesí en X con el Cuchillo Real al frente; el último rompe guardia y manda a volar.', k: 'rkLegStabs', cd: 10.5, o: { dmg: 2.3, dmg2: 7.5 }, r: [1, 8], tags: 'close gb' },
      { n: 'ERASE (999999999)', d: 'Cinemática: congela al rival, pregunta si borrar este mundo y lo parte con un corte gigante de 999999999.', k: 'chore', cd: 16, o: { id: 'rkCocoon' }, r: [0, 4.5], tags: 'close gap gb', cine: 1 },
      { n: 'Juicio de Cuchillos', d: 'Invoca ocho Cuchillos Reales en círculo alrededor del rival que se clavan todos hacia el centro al mismo tiempo.', k: 'rkWebField', cd: 14, o: { dmg: 9.5, r: 5.2 }, r: [0, 16], tags: 'aoe gb' },
      { n: 'Pero Se Negó', d: 'Dispara una ráfaga de seis cuchillos rojos perseguidores imbuidos de Determinación hacia el rival.', k: 'rkSwarm', cd: 11, o: { n: 6, dmg: 2.1 }, r: [2, 24], tags: 'proj' },
    ],
    // Consejos de uso que salen en el Libro de habilidades (S1-S4 normales, A1-A4 despierto, U ulti)
    consejos: {
      'S1': 'Rápido y directo: úsalo a media distancia para presionar y abrir combos.',
      'S2': 'Rompe guardia al instante y acorta distancia: ideal contra rivales que bloquean mucho.',
      'S3': 'Cuatro golpes rápidos de cerca; el cuarto empuja con fuerza para darte espacio.',
      'S4': 'Te cura un poco al plantarla y protege tu zona: si el rival entra, explota y rompe guardia.',
      'A1': 'Seis tajos veloces con el Cuchillo Real: el sexto rompe guardia y remata hacia arriba.',
      'A2': 'Cinemática de Chara de cerca: atrapa al rival y lo borra con un corte 999999999.',
      'A3': 'Rodea al rival con 8 cuchillos y se cierran al centro: brutal cuando intenta esquivar.',
      'A4': 'Los 6 cuchillos persiguen solos: suéltalos mientras avanzas con Corte Infinito.',
      'U': 'Al despertar, Chara toma el control de Rocket y saca el Cuchillo Real: tus ataques se vuelven letales.',
    },
    // Multiplicador de daño ajustado con duelos de bots (1 = normal)
    dmgMul: 1,
  };
})();
