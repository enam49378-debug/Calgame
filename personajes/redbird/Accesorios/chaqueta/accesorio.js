/* Equipo táctico de Redbird: hombreras, cinturón con hebilla de rubí y faldón de chaqueta con física.
   Sistema: js/accesorios.js · Guía: docs/ACCESORIOS.md */
CF_ACCESORIO({
  id: 'chaqueta', personaje: 'redbird', brillo: 0.35,
  piezas: [
    // hombreras (hueso del brazo: el hombro está en y ≈ 2, el brazo baja hasta y = -10)
    { hueso: 'armL', pos: [0.4, 2.0, 0], tam: [5.0, 1.6, 5.0], color: '#1d3a8a', estilo: 'costura' },
    { hueso: 'armL', pos: [0.4, 0.6, 0], tam: [4.8, 1.2, 4.8], color: '#f0b400' },
    { hueso: 'armR', pos: [-0.4, 2.0, 0], tam: [5.0, 1.6, 5.0], color: '#1d3a8a', estilo: 'costura' },
    { hueso: 'armR', pos: [-0.4, 0.6, 0], tam: [4.8, 1.2, 4.8], color: '#f0b400' },
    // cinturón (hueso torso: la cintura está en y = 0)
    { hueso: 'torso', pos: [0, 0.9, 0], tam: [8.8, 1.8, 4.8], color: '#1b1f2a', estilo: 'costura' },
    { hueso: 'torso', pos: [0, 0.9, 2.5], tam: [2.8, 2.2, 0.7], color: '#c9a227' },
    { hueso: 'torso', pos: [0, 0.9, 2.9], tam: [1.6, 1.4, 0.3], color: '#ff2020', estilo: 'lente', luz: true },
    { hueso: 'torso', pos: [3.4, 0.6, 2.6], tam: [1.6, 2.2, 1.0], color: '#2a2f3d' },   // bolsitas
    { hueso: 'torso', pos: [-3.4, 0.6, 2.6], tam: [1.6, 2.2, 1.0], color: '#2a2f3d' },
  ],
  cadenas: [   // faldón: dos paneles que cuelgan detrás de la cintura y se abren al correr y al saltar
    { hueso: 'torso', pos: [2.0, 0.4, -2.6], dir: [0.08, -1, -0.12], segmentos: 4, largo: 2.5, ancho: 3.8, grosor: 0.6, afinar: 0.05,
      colores: ['#18234f', '#141d42'], punta: '#f0b400', estilo: 'costura', rigidez: 0.012, peso: 1.3, aire: 0.9, aleteo: 0.8, colision: ['legL', 'legR', 'torso'] },
    { hueso: 'torso', pos: [-2.0, 0.4, -2.6], dir: [-0.08, -1, -0.12], segmentos: 4, largo: 2.5, ancho: 3.8, grosor: 0.6, afinar: 0.05,
      colores: ['#18234f', '#141d42'], punta: '#f0b400', estilo: 'costura', rigidez: 0.012, peso: 1.3, aire: 0.9, aleteo: 0.8, colision: ['legL', 'legR', 'torso'] },
  ],
});
