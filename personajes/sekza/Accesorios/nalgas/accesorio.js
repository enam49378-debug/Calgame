/* Nalgas de Sekza (modelo de BBS: "Items Sekza/5 Cosmeticos/Nalgas", pegado al hueso low_body = cadera).
   Dos cubos de 4x4x4 con la textura de la skin de Sekza (UV de la parte alta de cada pierna). Modelo: model.bbs.json.
   Sistema: js/accesorios.js · Guía: docs/ACCESORIOS.md */
CF_ACCESORIO({
  id: 'nalgas', personaje: 'sekza', brillo: 0.3,
  modelo: {
    json: 'personajes/sekza/Accesorios/nalgas/model.bbs.json',
    textura: 'personajes/sekza/skin.png',
    hueso: 'torso', pos: [0, 0, 0], escala: 1, parte: 1,   // y = 0 es la cintura (igual que low_body en BBS); parte: 1 = su índice en la película (clip.partes)
  },
  // solo aparecen mientras un clip de BBS las anima (clip.partes: hoy el golpe 4) y un instante después; el resto del tiempo no están
  cuando: f => {
    const ahora = performance.now();
    if (f.partesAnim && f.partesAnim.d && f.partesAnim.d[1] && ahora - f.partesAnim.pt < 150) f._nalgasHasta = ahora + 250;
    return ahora < (f._nalgasHasta || 0);
  },
});
