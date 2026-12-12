/* Lentes de Javicubito en 3D (antes venían pintados en la skin; se borraron de skin.png y la skin original quedó en
   skin_con_lentes_pintados.png). Modelo: model.bbs.json + texture.png (hechos en BBS).
   Se pueden caer: con un golpe fuerte, una habilidad o al quedar en ragdoll salen volando, rebotan en el piso
   y a los segundos vuelven a su cara. Sistema: js/accesorios.js · Guía: docs/ACCESORIOS.md */
CF_ACCESORIO({
  id: 'lentes', personaje: 'javi', brillo: 0.6,
  modelo: {
    json: 'personajes/javi/Accesorios/lentes/model.bbs.json',
    textura: 'personajes/javi/Accesorios/lentes/texture.png',
    hueso: 'head', pos: [0, 0, 0], escala: 1,   // misma altura en la que estaban pintados en la skin
  },
  // probabilidad de caerse: golpe normal / golpe de 10+ de daño (habilidades, remates) / al entrar en ragdoll; vuelve a los `vuelta` s
  caida: { golpe: 0.04, fuerte: 0.3, umbral: 10, ragdoll: 0.55, vuelta: 4.5 },
});
