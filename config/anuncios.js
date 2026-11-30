/* ===== ANUNCIOS (config) =====
   proveedor:
     'ninguno'  -> no se muestra ningun anuncio ni el boton de apoyar (asi queda hasta tener cuenta en una red de anuncios)
     'prueba'   -> anuncio falso de 5 s para probar como se ve (en localhost siempre se usa este)
     'adsense'  -> Google AdSense (cuenta ca-pub-3852843220372937; el codigo esta en index.html y ads.txt en la raiz).
                   Los anuncios del juego usan los "Ad placements" de AdSense para juegos H5 (adBreak): poner juegos: true
                   recien cuando Google apruebe el sitio Y habilite los anuncios para juegos. Mientras sea false no sale nada.
     'adinplay' -> red de anuncios para juegos web (completar pub y tag con lo que da AdinPlay al abrir la cuenta)
   La cuenta en la red de anuncios tiene que estar a nombre de un adulto. */
window.CF_ANUNCIOS_CFG = {
  proveedor: 'adsense',
  adsense: { juegos: false },
  adinplay: { pub: '', tag: '' },
  // anuncio en la pantalla de carga antes de la pelea: nunca en la primera de la sesion y despues cada N entradas
  cargaCadaN: 3,
  // anuncio con premio (boton del menu de inicio): espera entre uno y otro y maximo por dia
  premioEsperaMin: 10,
  premioMaxDia: 3
};
