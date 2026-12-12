/* Corona del Dios del Engaño (elGatopro300): aro dorado con gema esmeralda y dos cuernos largos
   que se curvan hacia atrás. Sistema: js/accesorios.js · Guía: docs/ACCESORIOS.md */
(function () {
  const ORO = '#d4a017', ORO2 = '#ffd54f', ORO3 = '#b8860b', PUNTA = '#fff3c4';
  const piezas = [
    // aro (hueso head: el cuello está en y = 0 y la coronilla en y = 8)
    { hueso: 'head', pos: [0, 7.0, 4.35], tam: [8.8, 1.5, 0.7], color: ORO, estilo: 'rayas' },
    { hueso: 'head', pos: [0, 7.0, -4.35], tam: [8.8, 1.5, 0.7], color: ORO3 },
    { hueso: 'head', pos: [4.35, 7.0, 0], tam: [0.7, 1.5, 8.8], color: ORO3 },
    { hueso: 'head', pos: [-4.35, 7.0, 0], tam: [0.7, 1.5, 8.8], color: ORO3 },
    // pico frontal con la gema
    { hueso: 'head', pos: [0, 8.3, 4.4], tam: [2.4, 1.6, 0.7], color: ORO2 },
    { hueso: 'head', pos: [0, 9.3, 4.4], tam: [1.2, 1.0, 0.7], color: ORO2 },
    { hueso: 'head', pos: [0, 7.3, 4.85], tam: [1.4, 1.2, 0.4], color: '#1fd16a', estilo: 'lente', luz: true },
  ];
  // cuernos: cinco tramos que suben y se van curvando hacia atrás (rot en radianes)
  const tramos = [
    [3.0, 8.4, 3.0, 1.7, 2.2, -0.20, 0.16, ORO3],
    [3.3, 10.3, 2.5, 1.5, 2.2, -0.45, 0.22, ORO],
    [3.6, 12.0, 1.4, 1.3, 2.2, -0.85, 0.22, ORO],
    [3.8, 13.0, -0.3, 1.1, 2.0, -1.25, 0.18, ORO2],
    [3.9, 13.4, -2.1, 0.9, 1.9, -1.60, 0.10, ORO2],
    [3.9, 13.3, -3.6, 0.7, 1.4, -1.85, 0.05, PUNTA],
  ];
  for (const [x, y, z, w, h, rx, rz, c] of tramos) {
    piezas.push({ hueso: 'head', pos: [x, y, z], tam: [w, h, w], color: c, rot: [rx, 0, -rz] });
    piezas.push({ hueso: 'head', pos: [-x, y, z], tam: [w, h, w], color: c, rot: [rx, 0, rz] });
  }
  CF_ACCESORIO({ id: 'corona', personaje: 'gato', brillo: 0.7, piezas });
})();
