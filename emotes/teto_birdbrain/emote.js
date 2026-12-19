/* Emote: Teto Birdbrain · carpeta: emotes/teto_birdbrain · id: 300 */
CF_EMOTE.definir({
  id: 300,
  n: 'Teto Birdbrain',
  ico: '💃',
  k: 185,
  clip: 'em_300',
  len: 23.8,
  dur: 3600,
  loop: true,
  sound: 'emotes/teto_birdbrain/assets/cancion.ogg',
  exact: true,
  freeCam: true,          // Sin Shift Lock no fuerza f.yaw hacia la cámara: la cámara orbita libre y mira hacia donde iba el personaje
  useRoute: true,         // Usa `route` (transform de BBS) para mover físicamente f.pos por código
  onStart(f, a, clip) {
    a.emRouteInit = false;
    a.emRoutePrev = [0, 0, 0];
    a.emLastLt = 0;
    a.emRoute = !!(clip && clip.route && clip.route.length);
  },
  onTick(f, a, t, dt, H) {
    // Movemos la posición real en el mundo siguiendo el transform exportado de BBS
    if (a.emRoute && !f.remote) H.applyClipRoute(f, a, t, dt);
  },
  onEnd(f) {
    if (f.model && f.model.jlBirdFace) f.model.jlBirdFace.visible = false;
  },
});
