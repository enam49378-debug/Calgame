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
