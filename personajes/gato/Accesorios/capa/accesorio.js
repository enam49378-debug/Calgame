/* Capa verde del Dios del Engaño con borde dorado, cuello alto y hombreras doradas.
   La capa son tres tiras con física (se abre al correr, flamea con el viento y se moja con la lluvia).
   Sistema: js/accesorios.js · Guía: docs/ACCESORIOS.md */
(function () {
  const VERDE = ['#1e6b3a', '#195c32', '#164f2b'], ORO = '#d4a017';
  const tira = (x, dx) => ({
    hueso: 'torso', pos: [x, 11.2, -2.6], dir: [dx, -1, -0.1], segmentos: 7, largo: 2.7, ancho: 3.3, grosor: 0.55, afinar: 0,
    colores: VERDE, punta: ORO, estilo: 'costura', rigidez: 0.008, rigidezPunta: 0.5, peso: 1.1, aire: 0.9, aleteo: 1.2,
    colision: ['torso', 'legL', 'legR'],
  });
  CF_ACCESORIO({
    id: 'capa', personaje: 'gato', brillo: 0.45,
    piezas: [
      // cuello alto de la capa (hueso torso: la cintura está en y = 0 y el cuello en y = 12)
      { hueso: 'torso', pos: [0, 12.4, -2.4], tam: [8.6, 2.2, 0.8], color: '#164f2b', estilo: 'costura' },
      { hueso: 'torso', pos: [3.6, 12.0, 0], tam: [1.2, 1.4, 4.6], color: '#195c32' },
      { hueso: 'torso', pos: [-3.6, 12.0, 0], tam: [1.2, 1.4, 4.6], color: '#195c32' },
      // broches dorados con gema
      { hueso: 'torso', pos: [2.7, 10.6, 2.45], tam: [1.8, 1.8, 0.6], color: ORO },
      { hueso: 'torso', pos: [-2.7, 10.6, 2.45], tam: [1.8, 1.8, 0.6], color: ORO },
      { hueso: 'torso', pos: [2.7, 10.6, 2.8], tam: [0.9, 0.9, 0.3], color: '#1fd16a', estilo: 'lente', luz: true },
      { hueso: 'torso', pos: [-2.7, 10.6, 2.8], tam: [0.9, 0.9, 0.3], color: '#1fd16a', estilo: 'lente', luz: true },
      // hombreras doradas en capas (hueso del brazo: el hombro está en y ≈ 2)
      { hueso: 'armL', pos: [0.5, 2.2, 0], tam: [5.0, 1.4, 5.0], color: ORO, estilo: 'rayas' },
      { hueso: 'armL', pos: [0.9, 0.9, 0], tam: [4.6, 1.2, 4.8], color: '#b8860b' },
      { hueso: 'armR', pos: [-0.5, 2.2, 0], tam: [5.0, 1.4, 5.0], color: ORO, estilo: 'rayas' },
      { hueso: 'armR', pos: [-0.9, 0.9, 0], tam: [4.6, 1.2, 4.8], color: '#b8860b' },
    ],
    cadenas: [tira(-2.9, -0.12), tira(0, 0), tira(2.9, 0.12)],
  });
})();
