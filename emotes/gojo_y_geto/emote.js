/* Emote: Gojo y Geto · carpeta: emotes/gojo_y_geto · id: 305 · la caminata viral, de DOS personas (tools/emote_rapido.py gojo.geto --duo --lider 2)
   animacion.json = quien pone el emote: el de ADELANTE, encorvado («Persona 2» en la película), que pasea libre (`camina`).
   animacion_2.json = quien toca «Unirse»: el de ATRÁS, el de la lata («Persona 1» en la película), que lo sigue a la fuerza.
   `duo` dice dónde va el segundo mirando desde el primero (negativo = detrás) y sale solo de la película. La lata (Calgame/Emotes/Bebida de BBS)
   va pegada a su mano izquierda con el mismo transform que en la película.
   camina: vel = metros por segundo · ritmo = cuánto se apura la animación al avanzar (quieto va a su velocidad original). */
(function () {
  // [desde, tamaño, uv de cada cara (+x -x +y -y +z -z), pivote y giro en grados si lo tiene]
  const CUBOS = [
    [[-1.6,0,-1.6],[3.2,0.5,3.2],[[288,272,416,400],[288,272,416,400],[288,272,416,400],[288,272,416,400],[288,272,416,400],[288,272,416,400]]],
    [[-2,0.5,-2],[4,6.25,4],[[320,0,480,256],[320,0,480,256],[0,272,128,400],[144,272,272,400],[160,0,320,256],[0,0,160,256]]],
    [[-1.7,6.75,-1.7],[3.4,0.5,3.4],[[288,272,416,400],[288,272,416,400],[0,272,128,400],[144,272,272,400],[288,272,416,400],[288,272,416,400]]],
    [[-1.85,7.25,-1.85],[3.7,0.3,0.3],[[288,272,416,400],[288,272,416,400],[288,272,416,400],[288,272,416,400],[288,272,416,400],[288,272,416,400]]],
    [[-1.85,7.25,1.55],[3.7,0.3,0.3],[[288,272,416,400],[288,272,416,400],[288,272,416,400],[288,272,416,400],[288,272,416,400],[288,272,416,400]]],
    [[-1.85,7.25,-1.55],[0.3,0.3,3.1],[[288,272,416,400],[288,272,416,400],[288,272,416,400],[288,272,416,400],[288,272,416,400],[288,272,416,400]]],
    [[1.55,7.25,-1.55],[0.3,0.3,3.1],[[288,272,416,400],[288,272,416,400],[288,272,416,400],[288,272,416,400],[288,272,416,400],[288,272,416,400]]],
    [[-0.55,7.35,-0.15],[1.1,0.25,1.5],[[288,272,416,400],[288,272,416,400],[288,272,416,400],[288,272,416,400],[288,272,416,400],[288,272,416,400]],[0,7.35,0.1],[26,0,0]]
  ];
  let tex = null;
  function lata() {
    const T = THREE, K = 1 / 16, mano = new T.Group(), modelo = new T.Group();
    if (!tex) { tex = new T.TextureLoader().load('emotes/gojo_y_geto/assets/lata.png?v=1'); tex.magFilter = T.NearestFilter; }
    const mat = new T.MeshLambertMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .3 }), geos = [];
    // hueso left_arm_item (la mano) · T(0, 0, .09375 bloques)·Rz·Ry·Rx(-80°, 180°, 0)·S(.75) · BBS dibuja cada modelo girado 180°.
    // (la pista «1/transform» de la película es de una parte vacía: no mueve la lata)
    mano.position.set(.5 * K, -10 * K, 1.5 * K); mano.rotation.set(-1.3962635, Math.PI, 0, 'ZYX'); mano.scale.setScalar(.75);
    modelo.rotation.y = Math.PI; mano.add(modelo);
    for (const [de, tam, uv, piv, giro] of CUBOS) {
      const g = new T.BoxGeometry(tam[0] * K, tam[1] * K, tam[2] * K), a = g.attributes.uv;
      for (let c = 0; c < 6; c++) { const [u0, v0, u1, v1] = uv[c]; [[u0, v0], [u1, v0], [u0, v1], [u1, v1]].forEach((q, i) => a.setXY(c * 4 + i, q[0] / 512, 1 - q[1] / 512)); }
      const m = new T.Mesh(g, mat), o = piv || [0, 0, 0], p = new T.Group(); geos.push(g);
      p.position.set(o[0] * K, o[1] * K, o[2] * K); if (giro) p.rotation.set(giro[0] * Math.PI / 180, giro[1] * Math.PI / 180, giro[2] * Math.PI / 180, 'ZYX');
      m.position.set((de[0] + tam[0] / 2 - o[0]) * K, (de[1] + tam[1] / 2 - o[1]) * K, (de[2] + tam[2] / 2 - o[2]) * K); m.castShadow = true; p.add(m); modelo.add(p);
    }
    return { mano, geos, mat };
  }
  CF_EMOTE.definir({
    id: 305, n: "Gojo y Geto", ico: "🥤", k: 150, clip: "em_305", len: 6.4, dur: 3600, loop: true, exact: true, beta: true, sinArma: true,
    camina: { vel: 2.2, ritmo: 1.9 },
    duo: {"clip": "em_305_2", "adelante": -1.9, "lado": 0.0, "giro": 0.0, "lider": 2},
    onStart(f, a) {
      if (a.rol !== 2 || !f.model || !f.model.armL) return;      // la lata es del que se une
      a.lata = lata(); f.model.armL.add(a.lata.mano);
    },
    onTick(f, a, t) { if (a.lata) a.lata.mano.scale.setScalar(.75 * Math.min(1, .2 + t / .18)); },   // aparece en la mano con la entrada del emote
    onEnd(f, a) {
      const L = a && a.lata; if (!L) return; a.lata = null;
      if (L.mano.parent) L.mano.parent.remove(L.mano);
      for (const g of L.geos) g.dispose(); L.mat.dispose();
    },
  });
})();
