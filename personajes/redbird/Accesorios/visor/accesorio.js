/* Visor de Redbird: la correa táctica que sostiene el visor alrededor de la cabeza, con los dos emisores de rubí
   brillando en las sienes (de ahí sale el rayo óptico). Sistema: js/accesorios.js · Guía: docs/ACCESORIOS.md */
CF_ACCESORIO({
  id: 'visor', personaje: 'redbird', brillo: 0.5, luzFuerza: 1.8,
  piezas: [   // hueso head: y de 0 (cuello) a 8, el visor de la skin está a la altura de los ojos
    { hueso: 'head', pos: [4.65, 3.7, -0.6], tam: [0.9, 2.0, 7.6], color: '#2a2f3d', estilo: 'costura' },    // correa izquierda
    { hueso: 'head', pos: [-4.65, 3.7, -0.6], tam: [0.9, 2.0, 7.6], color: '#2a2f3d', estilo: 'costura' },   // correa derecha
    { hueso: 'head', pos: [0, 3.7, -4.65], tam: [9.2, 2.0, 0.9], color: '#2a2f3d', estilo: 'costura' },      // atrás
    { hueso: 'head', pos: [0, 3.7, -5.2], tam: [2.6, 2.6, 0.8], color: '#c9a227' },                          // hebilla dorada
    { hueso: 'head', pos: [4.75, 3.6, 3.0], tam: [1.4, 2.8, 2.6], color: '#8a8f9c' },                        // carcasa del emisor
    { hueso: 'head', pos: [-4.75, 3.6, 3.0], tam: [1.4, 2.8, 2.6], color: '#8a8f9c' },
    { hueso: 'head', pos: [5.5, 3.6, 3.0], tam: [0.4, 1.6, 1.6], color: '#ff2020', estilo: 'lente', luz: true },   // rubí que brilla
    { hueso: 'head', pos: [-5.5, 3.6, 3.0], tam: [0.4, 1.6, 1.6], color: '#ff2020', estilo: 'lente', luz: true },
  ],
});
