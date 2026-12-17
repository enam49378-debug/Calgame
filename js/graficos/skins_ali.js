/* ===== ALI (skin del juego): cómo se mueve =====
   Se suma encima de CUALQUIER animación del peleador que la lleve (js/graficos/materiales_peleador.js llama a
   tick() cada cuadro y a estilo() justo después de que el Animator pone la pose).
   - Idle propio (reemplaza el idle de todos los personajes): parada tímida, respira, mira alrededor y cada tanto
     se acomoda los lentes, se estira con bostezo, se mece en los talones o saluda.
   - Torpe: la lanza le tiembla en las manos, cierra los ojos al atacar, se tambalea al terminar, a veces hace
     malabares con la lanza, a veces SE LE CAE (cae al piso, rebota y se agacha a buscarla) y a veces tropieza al correr.
   Todo es visual: no cambia daño, alcance ni tiempos de las habilidades.
*/
(function () {
  const C = window.CF_SKM_COMPORT = window.CF_SKM_COMPORT || {};
  const PX = 1 / 16, TAU = Math.PI * 2;
  const cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const suave = u => { u = cl(u, 0, 1); return u * u * (3 - 2 * u); };
  const env = (u, a, b) => suave(u / a) * (1 - suave((u - b) / (1 - b)));   // sube hasta a, se mantiene, baja desde b
  const rnd = (a, b) => a + Math.random() * (b - a);
  const rot = (o, x, y, z, w) => { if (!o || w <= 0) return; const r = o.rotation; r.x = lerp(r.x, x, w); r.y = lerp(r.y, y, w); r.z = lerp(r.z, z, w); };
  let _v = null, _q = null;

  const FIDGETS = [
    { k: 'lentes', dur: 1.8, p: 3 },     // se acomoda los lentes (se le van bajando de a poco)
    { k: 'estirar', dur: 2.3, p: 1.2 },  // se estira y bosteza
    { k: 'mirar', dur: 2.6, p: 1.6 },    // mira a los lados, curiosa
    { k: 'talones', dur: 2.4, p: 1.3 },  // manos atrás, se mece en los talones
    { k: 'saludo', dur: 1.9, p: .8 },    // saludito tímido
  ];
  const elegir = prev => { const L = FIDGETS.filter(f => f.k !== prev); let s = L.reduce((a, f) => a + f.p, 0) * Math.random(); for (const f of L) if ((s -= f.p) <= 0) return f; return L[0]; };

  function soltarLanza(m, f, S) {
    const s = f.spear; if (!s || !m.root.parent) return false;
    if (!_v) { _v = new THREE.Vector3(); _q = new THREE.Quaternion(); }
    s.updateWorldMatrix(true, false);
    const c = s.clone(); c.matrixAutoUpdate = true;
    s.matrixWorld.decompose(c.position, c.quaternion, c.scale);
    m.root.parent.add(c);
    setTimeout(() => { if (c.parent) c.parent.remove(c); }, 2600);   // por si el modelo se desarma antes (cambio de peleador, salir de la partida)
    const yaw = m.root.rotation.y + rnd(-.6, .6);
    S.fum = {
      k: 'caida', t: 0, dur: 1.75, c, piso: m.root.position.y + .05,
      v: new THREE.Vector3(Math.sin(yaw) * 1.6 + rnd(-.8, .8), 3.2, Math.cos(yaw) * 1.6 + rnd(-.8, .8)),
      w: new THREE.Vector3(rnd(-9, 9), rnd(-4, 4), rnd(-9, 9)), plano: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rnd(0, TAU), 0)), suelo: false,
    };
    return true;
  }
  function quitarClon(S) { if (S.fum && S.fum.c) { S.fum.c.parent && S.fum.c.parent.remove(S.fum.c); S.fum.c = null; } }

  // ================= CLIPS PROPIOS de Ali (mismos nombres que los de Javi: el juego los usa en su lugar) =================
  // Solo los básicos: idle, caminar/correr (adelante, atrás, izquierda, derecha), dashes (esquive) y los M1 (combo).
  // Todo lo demás (habilidades, ulti, golpeado, saltos…) sigue con los clips de Javi.
  const CANALES = ['by', 'alpy', 'alpz', 'alx', 'aly', 'alz', 'arpx', 'arpy', 'arpz', 'arx', 'ary', 'arz', 'hpx', 'hpy', 'hpz', 'hx', 'hy', 'hz', 'llpx', 'llpy', 'llpz', 'llx', 'lly', 'llz', 'lrpx', 'lrpy', 'lrpz', 'lrx', 'lry', 'lrz', 'sx', 'sy', 'sz', 'tpx', 'tpy', 'tpz', 'tx', 'ty', 'tz'];
  const LANZA = { sx: -1.35, sy: 0, sz: .28 };   // la lanza parada en la mano, apoyada (sin girarla nunca)
  function hacer(len, loop, contacts, fn) {
    const n = Math.max(2, Math.round(len * 60)), samples = [];
    for (let i = 0; i <= n; i++) { const t = i / n * len, v = Object.assign({}, LANZA, fn(t, t / len)); samples.push([t, ...CANALES.map(k => +(v[k] || 0))]); }
    if (loop) samples[n] = [len, ...samples[0].slice(1)];
    return { length: len, loop, contacts: contacts || [], channels: CANALES, samples };
  }
  // ---- idle: parada tímida, respira, la otra mano en la panza ----
  const idle = () => hacer(2.4, true, [], (t, u) => {
    const b = Math.sin(u * TAU), b2 = Math.sin(u * TAU * 2);
    return { tx: -.03 + b * .018, ty: Math.sin(u * TAU) * .04, tz: -.05, tpy: b * .12, hx: .12 + b2 * .02, hy: Math.sin(u * TAU) * .12, hz: .13,
      arx: -.14 + b * .02, arz: .17, alx: -.55, aly: .25, alz: -.42, lrx: -.04, lry: .22, lrz: .07, llx: .05, lly: -.1, llz: -.03 };
  });
  // ---- caminar: pasitos, caderas, brazos chiquitos con las manos hacia afuera ----
  const caminar = (dir, corre) => hacer(1, true, [], (t, u) => {
    const p = u * TAU * (dir === 'atras' ? -1 : 1), s = Math.sin(p), c = Math.cos(p), A = corre ? 1.7 : 1;
    if (dir === 'izq' || dir === 'der') {   // pasitos de costado: abre y cierra las piernas, se inclina hacia donde va
      const d = dir === 'izq' ? 1 : -1, ab = Math.max(0, s), ci = Math.max(0, -s);
      return { tz: d * .1 * A, tx: .04, ty: d * .1, by: -Math.abs(s) * .4 * A, hx: .06, hz: -d * .06, hy: d * .12,
        lrz: -.28 * A * ab, llz: .28 * A * ci, lrx: -.08 * ab, llx: -.08 * ci,
        arx: -.2 + s * .1, arz: -.28 - .12 * A * ab, alx: -.2 - s * .1, alz: .28 + .12 * A * ci };
    }
    if (corre) {   // corre como chica de anime: brazos abiertos hacia los costados que aletean, torso derechito
      const k = dir === 'atras' ? -.6 : 1;
      return { tx: .1 * k, ty: s * .08, tz: s * .04, by: -Math.abs(s) * .8, hx: -.06, hz: -s * .05,
        lrx: .78 * s * (dir === 'atras' ? .7 : 1), llx: -.78 * s * (dir === 'atras' ? .7 : 1),
        arx: -.25 + .3 * s, arz: -.75 + .18 * Math.sin(p * 2), ary: .2, alx: -.25 - .3 * s, alz: .75 - .18 * Math.sin(p * 2), aly: -.2 };
    }
    // caminar normal: pasos parejos, el cuerpo entero baja un poquito en cada paso (sin despegar el torso de la cadera),
    // los hombros giran al revés que las piernas y los brazos se balancean sueltos con las manos un poco afuera
    const k = dir === 'atras' ? .75 : 1, apoyo = Math.abs(s);
    return { by: -.45 * apoyo, tx: dir === 'atras' ? -.04 : .05, ty: -s * .07, hx: .05, hy: s * .05, hz: .02 * s,
      lrx: .48 * s * k, llx: -.48 * s * k,
      arx: -.34 * s * k, alx: .34 * s * k, arz: -.1 - .04 * apoyo, alz: .1 + .04 * apoyo };
  });
  // ---- dashes: torpes, con los brazos al aire ----
  const esquive = dir => {
    const len = dir === 'adelante' ? .56 : dir === 'atras' ? .42 : .34;
    return hacer(len, false, [], (t, u) => {
      const w = env(u, .18, .7), tem = Math.sin(t * 40) * .12 * w;
      if (dir === 'adelante') return { tx: .55 * w, hx: -.25 * w, tpy: -.6 * w, arx: 1.05 * w + tem, alx: 1.15 * w - tem, arz: -.35 * w, alz: .35 * w, lrx: -.6 * w, llx: .55 * w };
      if (dir === 'atras') return { tx: -.25 * w, hx: .28 * w, tpy: .5 * w, arx: -1.45 * w + tem, alx: -1.55 * w - tem, arz: .3 * w, alz: -.3 * w, lrx: .3 * w, llx: -.25 * w };
      const d = dir === 'izq' ? 1 : -1;
      return { tz: d * .22 * w, ty: d * .15 * w, hz: -d * .15 * w, tpy: .6 * w, arx: -2.3 * w + tem, alx: -2.3 * w - tem, arz: -.35 * w, alz: .35 * w, lrz: -.3 * w, llz: .3 * w };
    });
  };
  // ---- M1: el combo de Javi, pero dudando al empezar, apurada al golpe, temblando y tambaleándose después; la lanza no gira ----
  function m1(nombre) {
    const J = window.JAVI_BB_DATA && JAVI_BB_DATA[nombre]; if (!J) return null;
    const ci = Object.fromEntries(J.channels.map((k, i) => [k, i + 1])), R = J.samples, L = J.length, c = (J.contacts && J.contacts[0]) || L * .3;
    const muestra = (k, tt) => {
      const i0 = ci[k]; if (!i0) return 0;
      let i = 0; while (i < R.length - 2 && R[i + 1][0] <= tt) i++;
      const a = R[i], b = R[Math.min(R.length - 1, i + 1)], h = b[0] - a[0] || 1, s = cl((tt - a[0]) / h, 0, 1);
      return a[i0] + (b[i0] - a[i0]) * s;
    };
    const s0 = { sx: muestra('sx', 0), sy: muestra('sy', 0), sz: muestra('sz', 0) };
    return hacer(L, false, J.contacts, t => {
      const tt = t < c ? c * Math.pow(t / c, 1.35) : t;   // duda al principio y llega justo al golpe
      const v = {}; for (const k of CANALES) v[k] = muestra(k, tt);
      for (const k of ['sx', 'sy', 'sz']) { let d = v[k] - s0[k]; d = Math.atan2(Math.sin(d), Math.cos(d)); v[k] = s0[k] + cl(d, -.7, .7) * .65; }   // sin vueltas de lanza
      const tras = t > c ? Math.exp(-(t - c) * 6) : 0, tem = Math.sin(t * 29) * .06;
      v.arx += tem; v.alx -= tem; v.arz += Math.sin(t * 17) * .04;
      v.tz += Math.sin((t - c) * 22) * .13 * tras; v.ty += Math.sin((t - c) * 15) * .1 * tras;   // se tambalea después del golpe
      v.hx += .1; v.lrx *= .85; v.llx *= .85;
      return v;
    });
  }
  // ---- entradas (menú, mundo) y lucimiento: poses clave + su cara ----
  // claves([[t, {canal: valor}], ...]) interpola suave entre poses; el canal que falta en una pose vale 0
  const claves = K => t => {
    let i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++;
    const [ta, a] = K[i], [tb, b] = K[Math.min(K.length - 1, i + 1)], u = tb > ta ? suave((t - ta) / (tb - ta)) : 1, o = {};
    for (const k in Object.assign({}, a, b)) o[k] = lerp(a[k] || 0, b[k] || 0, u);
    return o;
  };
  // cara: ce cierra, cb ojos chinos (felices), by alto de cejas, br giro de cejas (+ preocupada, - enojada), gl guiño (ojo izquierdo), boca
  const conCara = (clip, E) => {
    const k = claves(E);
    clip.ojos = t => { const c = k(t), l = Object.assign({}, c, { ce: Math.max(c.ce || 0, c.gl || 0) }); return { right: c, left: l, boca: c.boca || 0 }; };
    return clip;
  };
  const IDLE0 = { tx: -.03, tz: -.05, hx: .12, hz: .13, arx: -.14, arz: .17, alx: -.55, aly: .25, alz: -.42, lrx: -.04, lry: .22, lrz: .07, llx: .05, lly: -.1, llz: -.03 };
  const LENTES = { alx: -2.05, alz: -.6, hx: .26, hy: -.08, hz: .1, arx: -.14, arz: .17, lry: .22, lly: -.1 };
  const FELIZ = { cb: .85, by: .15, boca: .4 };
  // en el mundo: cae del cielo de cola (torpe), se soba la cabeza, se para, se acomoda los lentes y se pone decidida
  const entradaMundo = () => {
    const sentada = { by: -9, lrx: -1.45, llx: -1.35, lrz: .12, llz: -.12, tx: -.12, arx: .3, arz: -.45, hx: .12 };
    const K = claves([
      [0, { by: 40, lrx: -.5, llx: .3, arx: -2.6, arz: -.5, alx: -2.4, alz: .6, hx: -.3, tx: -.1 }],
      [.3, { by: 7, lrx: -.9, llx: -.6, arx: -2.8, arz: -.9, alx: -2.8, alz: .9, hx: -.2 }],
      [.42, { by: -10, lrx: -1.5, llx: -1.4, lrz: .15, llz: -.15, tx: -.25, arx: .3, arz: -.7, alx: .3, alz: .7, hx: .3 }],
      [.62, Object.assign({}, sentada, { alx: .2, alz: .5 })],
      [.85, Object.assign({}, sentada, { alx: -2.6, alz: -.3, hz: .14 })],
      [1.1, Object.assign({}, sentada, { alx: -2.5, alz: -.2, hz: -.06 })],
      [1.38, { by: -4, lrx: -.9, llx: .25, lrz: .06, tx: .38, arx: -.3, arz: -.3, alx: .1, alz: .35, hx: .3 }],
      [1.62, Object.assign({}, IDLE0, { by: .5 })],
      [1.8, LENTES], [2.08, LENTES],
      [2.4, { tx: .08, hx: -.06, hz: .04, arx: -.45, arz: .1, alx: -1.35, aly: .2, alz: .12, lrx: -.12, llx: .1, lry: .15, lly: -.1 }],
      [2.55, { tx: .06, hx: -.04, arx: -.45, arz: .1, alx: -1.05, aly: .2, alz: .12, lrx: -.12, llx: .1, lry: .15, lly: -.1 }],
      [2.9, IDLE0],
    ]);
    return conCara(hacer(2.9, false, [], t => K(t)), [
      [0, { by: .3, br: .25, boca: .6 }], [.38, { by: .3, br: .25, boca: .6 }],
      [.46, { ce: 1, by: -.1, br: .32, boca: .2 }], [1.15, { ce: 1, by: -.1, br: .32, boca: .2 }],
      [1.4, {}], [1.85, { ce: .5 }], [2.05, { ce: .5 }], [2.2, {}],
      [2.35, { ce: .2, by: -.3, br: -.42 }], [2.7, { ce: .2, by: -.3, br: -.42 }], [2.9, {}],
    ]);
  };
  // en el menú (después de caer al aro): se tambalea, se acomoda los lentes y hace la V con un guiño
  const entradaMenu = () => {
    const V = { alx: -2.55, aly: .3, alz: .45, arx: -.18, arz: .22, hz: .2, hx: .05, tz: -.06, ty: .1, llx: .65, lrx: -.05, lry: .2 };
    const K = claves([
      [0, { by: -5, lrx: -.55, llx: -.5, tx: .4, arx: -.2, arz: -1.1, alx: -.2, alz: 1.1, hx: -.1 }],
      [.25, { by: -1, tx: .05, tz: .18, arz: -1.3, alz: .9, llz: -.12, hz: -.1 }],
      [.45, { tz: -.18, arz: -.9, alz: 1.3, lrz: .12, hz: .12 }],
      [.65, IDLE0], [.85, LENTES], [1.05, LENTES], [1.3, V], [1.65, V], [1.9, IDLE0],
    ]);
    return conCara(hacer(1.9, false, [], t => K(t)), [
      [0, { ce: .9, br: .3 }], [.2, { ce: .9, br: .3 }], [.3, { by: .25, br: .25, boca: .5 }], [.55, { by: .2, br: .2 }],
      [.7, {}], [.85, { ce: .45 }], [1.05, { ce: .45 }], [1.2, {}],
      [1.35, Object.assign({ gl: 1 }, FELIZ)], [1.7, Object.assign({ gl: 1 }, FELIZ)], [1.9, {}],
    ]);
  };
  // lucimiento: saltito de anime con los pies para atrás y pose con la V
  const lucimiento = () => {
    const V = { alx: -2.55, aly: .3, alz: .45, arx: -.2, arz: .25, hz: .2, hx: .05, tz: -.06, ty: .1, llx: .65, lrx: -.05, lry: .2 };
    const K = claves([
      [0, IDLE0], [.18, { by: -3, tx: .18, lrx: -.35, llx: -.35, arx: .3, arz: -.25, alx: .3, alz: .25 }],
      [.45, { by: 9, tx: -.05, lrx: .9, llx: .9, arx: -2.7, arz: -.5, alx: -2.7, alz: .5, hx: -.15 }],
      [.62, { by: -2, tx: .1, lrx: -.2, llx: -.2, arz: -.6, alz: .6 }],
      [.85, V], [1.35, V], [1.6, IDLE0],
    ]);
    return conCara(hacer(1.6, false, [], t => K(t)), [
      [0, {}], [.3, FELIZ], [.7, FELIZ], [.85, Object.assign({ gl: 1 }, FELIZ)], [1.4, Object.assign({ gl: 1 }, FELIZ)], [1.6, {}],
    ]);
  };
  const FABRICA = {
    entrada_mundo: entradaMundo, entrada_menu: entradaMenu, lucimiento,
    idle, idle_combate: idle, idle_despierto: idle, idle_sin_arma: idle,
    caminar: () => caminar('adelante'), caminar_sin_arma: () => caminar('adelante'), caminar_despierto: () => caminar('adelante'),
    caminar_atras: () => caminar('atras'), caminar_izq: () => caminar('izq'), caminar_der: () => caminar('der'),
    correr: () => caminar('adelante', 1), correr_sin_arma: () => caminar('adelante', 1), correr_despierto: () => caminar('adelante', 1),
    correr_atras: () => caminar('atras', 1), correr_izq: () => caminar('izq', 1), correr_der: () => caminar('der', 1),
    esquive: () => esquive('adelante'), esquive_atras: () => esquive('atras'), esquive_izq: () => esquive('izq'), esquive_der: () => esquive('der'),
  };
  const M1 = ['combo_1', 'combo_2', 'combo_3', 'combo_4', 'combo_4_abajo', 'combo_4_arriba'];
  const CACHE = {};
  function clipDe(nombre, personaje) {
    const esM1 = M1.includes(nombre);
    if (esM1 && personaje !== 'javi') return null;   // los M1 salen del combo de la lanza de Javi
    if (!esM1 && !FABRICA[nombre]) return null;
    if (!(nombre in CACHE)) {
      const clip = esM1 ? m1(nombre) : FABRICA[nombre]();
      if (!clip) { CACHE[nombre] = null; return null; }
      const track = clip.samples.map(r => ({ t: r[0], p: Object.fromEntries(clip.channels.map((k, i) => [k, r[i + 1]])) }));
      track.cinematic = true; track.contacts = clip.contacts; track.loopLen = clip.loop ? clip.length : 0;
      track.esBase = /^(idle|caminar|correr)/.test(nombre);
      CACHE[nombre] = { clip, track };
    }
    return CACHE[nombre];
  }

  C.ali = {
    clip: clipDe,
    sinGiroLanza: true,
    // para probar desde la consola: CF_SKM_COMPORT.ali.probar(modelo, 'caida' | 'malabar' | 'tropiezo' | 'lentes' | 'estirar' | 'mirar' | 'talones' | 'saludo')
    probar(m, k) {
      const S = m.skmS; if (!S) return false;
      if (k === 'caida') { const s = m.gripRot && m.gripRot.children[0]; return !!s && soltarLanza(m, { spear: s }, S); }
      if (k === 'malabar') { S.fum = { k, t: 0, dur: .95 }; return true; }
      if (k === 'tropiezo') { S.trip = { t: 0, dur: .85 }; return true; }
      const fi = FIDGETS.find(x => x.k === k); if (fi) { S.fid = { k, t: 0, dur: fi.dur }; return true; }
      return false;
    },
    tick(m, dt, f) {
      const S = m.skmS || (m.skmS = { t: 0, idleW: 0, vel: 0, prev: null, sigFid: rnd(2.5, 5), fid: null, ultFid: '', rec: 0, actT: 0, era: false, eraEmote: false, fum: null, ultFum: -9, trip: null, gafas: 0, cierre: 0, pupX: 0, pupY: 0, boca: 1, abiertos: false });
      S.t += dt;
      if (!_v) { _v = new THREE.Vector3(); _q = new THREE.Quaternion(); }
      m.root.getWorldPosition(_v);
      if (S.prev) { const d = Math.hypot(_v.x - S.prev.x, _v.z - S.prev.z) / Math.max(dt, 1e-3); S.vel += (Math.min(d, 30) - S.vel) * (1 - Math.exp(-dt * 8)); }
      else S.prev = new THREE.Vector3();
      S.prev.copy(_v);
      const pista = performance.now() - (m._pista || 0) < 160;   // el Animator está reproduciendo una animación (intro, golpe, emote…)
      const a = f ? f.action : null, act = f ? !!a : pista, emote = !!(a && a.isEmote);
      const m1 = !!(a && a.name === 'm1');
      S.hab = !!(a && !m1 && !emote);   // habilidades, ulti, etc.: se quedan con el movimiento de Javi (sin nada encima)
      const idle = !act && !pista && S.vel < .7 && (!f || (f.alive && f.onGround !== false && !f.blocking && !(f.ragdoll > 0) && !f.cineLock));
      S.idleW += ((idle ? 1 : 0) - S.idleW) * (1 - Math.exp(-dt * (idle ? 3 : 10)));
      // --- golpes: cierra los ojos al empezar, tiembla, y al terminar se tambalea (y a veces la lanza se le escapa) ---
      if (act && !S.era) { S.actT = 0; if (m1) S.cierre = .85; if (S.fum && S.fum.k === 'caida' && S.fum.t > .15) { quitarClon(S); S.fum = null; } }
      if (act) S.actT += dt;
      if (!act && S.era && S.eraM1 && f && !f.remote) {
        S.rec = .75;
        if (f.spear && f.spearOut && !S.fum && S.t - S.ultFum > 3.5) {
          const r = Math.random();
          if (r < .08) { if (soltarLanza(m, f, S)) S.ultFum = S.t; }
          else if (r < .26) { S.fum = { k: 'malabar', t: 0, dur: .95 }; S.ultFum = S.t; }
        }
      }
      S.era = act; S.eraEmote = emote; S.eraM1 = m1; S.m1 = m1;
      S.rec = Math.max(0, S.rec - dt);
      S.cierre = Math.max(0, S.cierre - dt * 2.2);
      // --- se tropieza corriendo (solo local; los remotos copian skf) ---
      if (f && !f.remote && !act && !S.trip && !S.fum && S.vel > 4 && f.onGround !== false && Math.random() < dt * .045) S.trip = { t: 0, dur: .85 };
      if (S.trip && (S.trip.t += dt) > S.trip.dur) S.trip = null;
      // --- lanza: malabares o caída al piso ---
      S.abiertos = false; S.pupY = 0;
      const F = S.fum;
      if (F) {
        F.t += dt;
        if (F.k === 'malabar') { S.abiertos = true; S.pupY = .16 * Math.sin(Math.PI * cl(F.t / F.dur, 0, 1)); }
        if (F.k === 'caida' && F.c) {
          const c = F.c;
          if (!F.suelo) {
            F.v.y -= 24 * dt; c.position.addScaledVector(F.v, dt);
            _q.setFromEuler(new THREE.Euler(F.w.x * dt, F.w.y * dt, F.w.z * dt)); c.quaternion.multiply(_q);
            if (c.position.y < F.piso) { c.position.y = F.piso; F.v.y *= -.32; F.v.x *= .5; F.v.z *= .5; if (Math.abs(F.v.y) < 1.2) F.suelo = true; }
          } else c.quaternion.slerp(F.plano, 1 - Math.exp(-dt * 14));
          S.cierre = Math.max(S.cierre, F.t > .5 ? .35 : 0);
        }
        if (F.t > F.dur || (f && !f.spearOut)) { quitarClon(S); S.fum = null; }
      }
      if (f && !f.alive) { quitarClon(S); S.fum = null; S.trip = null; }
      // --- idle: tics (en jugadores remotos se sincroniza 1:1 desde f.net.skf) ---
      if (f && f.remote) {
        const skf = f.net && Array.isArray(f.net.skf) ? f.net.skf : null;
        if (skf && typeof skf[0] === 'string') {
          const k = skf[0], nt = +skf[1] || 0;
          if (k === 'trip') { if (!S.trip) S.trip = { t: nt, dur: .85 }; else S.trip.t = nt; S.fid = null; }
          else if (k === 'malabar') { if (!S.fum || S.fum.k !== 'malabar') S.fum = { k: 'malabar', t: nt, dur: .95 }; else S.fum.t = nt; S.fid = null; }
          else if (k === 'caida') { if (!S.fum || S.fum.k !== 'caida') soltarLanza(m, f, S); S.fid = null; }
          else {
            const fi = FIDGETS.find(x => x.k === k);
            if (fi) { if (!S.fid || S.fid.k !== k) S.fid = { k, t: nt, dur: fi.dur }; else S.fid.t = nt; }
          }
        } else {
          S.fid = null;
        }
      } else {
        if (S.idleW > .85 && !S.fid) { S.sigFid -= dt; if (S.sigFid <= 0) { const k = elegir(S.ultFid); S.fid = { k: k.k, t: 0, dur: k.dur }; S.ultFid = k.k; S.sigFid = rnd(3.5, 7.5); } }
        if (S.fid) { S.fid.t += dt; if (S.fid.t > S.fid.dur || S.idleW < .5) S.fid = null; }
        if (f) {
          if (S.trip) f._skmFid = ['trip', Math.round(S.trip.t * 100) / 100];
          else if (S.fum) f._skmFid = [S.fum.k, Math.round(S.fum.t * 100) / 100];
          else if (S.fid) f._skmFid = [S.fid.k, Math.round(S.fid.t * 100) / 100];
          else f._skmFid = null;
        }
      }
      // los lentes se le van bajando solos; al acomodárselos vuelven arriba
      const fi = S.fid, u = fi ? fi.t / fi.dur : 0;
      if (fi && fi.k === 'lentes' && u > .42) S.gafas = Math.max(0, S.gafas - dt * 3);
      else S.gafas = Math.min(.38, S.gafas + dt * .045);
      S.pupX = fi && fi.k === 'mirar' ? Math.sin(u * TAU) * .36 : 0;
      S.boca = fi && fi.k === 'estirar' ? 1 + 1.4 * env(u, .3, .7) : 1;
      if (fi && fi.k === 'estirar') S.cierre = Math.max(S.cierre, env(u, .35, .7) * .95);
      if (fi && fi.k === 'lentes') S.cierre = Math.max(S.cierre, env((u - .4) / .25, .3, .6) * .5);
    },

    // la lanza se toca al final del cuadro (después de los giros de lucimiento del selector y del juego)
    post(m) {
      const S = m.skmS, g = m.gripRot; if (!S || !g) return;
      const t = S.t, F = S.fum;
      if (S.idleW > .001) rot(g, -1.35, 0, .28, S.idleW);   // en el idle la lanza queda parada, apoyada
      if (S.m1) { const k = Math.min(1, S.actT * 4); g.rotation.z += Math.sin(t * 23) * .13 * k; g.rotation.x += Math.sin(t * 19.4) * .07 * k; }   // le tiembla
      if (F && F.k === 'malabar') { const u = cl(F.t / F.dur, 0, 1), w = Math.sin(Math.PI * u); g.rotation.x += Math.sin(u * 19) * .55 * w; g.rotation.z += Math.sin(u * 13) * .4 * w; g.position.y += Math.abs(Math.sin(u * 9)) * 2.5 * w * PX; }   // se le escapa y la ataja a los tumbos (sin girarla)
      if (F && F.k === 'caida' && F.c) g.scale.setScalar(1e-4);   // la de la mano no está: está en el piso
      g.updateMatrixWorld(true);
    },

    estilo(m, x) {
      const S = m.skmS || {}, t = S.t || 0;
      if (S.hab) return;   // habilidades: tal cual Javi
      // ---- base femenina (en todo momento): caderas, rodillas juntas, puntas adentro, cabeza ladeada ----
      const sw = cl((x.lrx || 0) - (x.llx || 0), -1.4, 1.4), quieto = Math.max(0, 1 - Math.abs(sw) * 3);
      m.inner.rotation.z += sw * .045 + quieto * .035;
      m.inner.position.x += (sw * .25 + quieto * .35) * PX;
      m.torso.rotation.z -= sw * .07 + quieto * .05;
      m.legR.rotation.x *= .88; m.legL.rotation.x *= .88;
      m.legR.rotation.z += .05; m.legL.rotation.z -= .05;
      m.legR.rotation.y += .16 * quieto; m.legL.rotation.y -= .16 * quieto;   // puntas adentro solo quieta (caminando se ve torcido)
      const chico = v => Math.abs(v) < 1 ? v * .8 : v;
      m.armR.rotation.x = chico(m.armR.rotation.x); m.armL.rotation.x = chico(m.armL.rotation.x);
      m.armR.rotation.z -= .1; m.armL.rotation.z += .1;
      m.armR.rotation.y -= .12 * quieto; m.armL.rotation.y += .12 * quieto;
      m.head.rotation.z += .09 - sw * .03; m.head.rotation.x += .03;

      // ---- torpe con la lanza mientras ataca: le tiembla todo (no en los emotes) ----
      if (S.m1) {
        const k = Math.min(1, (S.actT || 0) * 4);
        m.armR.rotation.x += (Math.sin(t * 31) * .05 + Math.sin(t * 17.3) * .04) * k;
        m.armL.rotation.x += (Math.sin(t * 27.1) * .05 + Math.sin(t * 13.7) * .04) * k;
        m.armR.rotation.z += Math.sin(t * 21.7) * .04 * k;
        m.torso.rotation.y += Math.sin(t * 9) * .04 * k;
        if (S.actT < .3) m.inner.rotation.x -= .08 * (1 - S.actT / .3);   // se echa un poco atrás al empezar (miedito)
      }
      // ---- después de atacar: se tambalea, brazos para mantener el equilibrio ----
      if (S.rec > 0) {
        const k = S.rec / .75;
        m.torso.rotation.z += Math.sin(t * 15) * .14 * k;
        m.armL.rotation.z += .55 * k; m.armR.rotation.z -= .35 * k;
        m.head.rotation.z -= Math.sin(t * 12) * .1 * k;
        m.inner.position.x += Math.sin(t * 15) * .6 * k * PX;
      }
      // ---- tropiezo corriendo ----
      if (S.trip) {
        const u = S.trip.t / S.trip.dur, w = Math.sin(Math.PI * u);
        m.torso.rotation.x += Math.sin(Math.PI * Math.min(1, u * 1.6)) * .6;
        m.armR.rotation.x = lerp(m.armR.rotation.x, -2.1 + Math.sin(u * 22) * 1.1, w);
        m.armL.rotation.x = lerp(m.armL.rotation.x, -2.1 + Math.sin(u * 22 + 2) * 1.1, w);
        m.armR.rotation.z -= .5 * w; m.armL.rotation.z += .5 * w;
        m.legR.rotation.x -= .6 * w; m.legL.rotation.x += .4 * w;
        m.inner.position.y -= 1.4 * w * PX; m.head.rotation.x += .3 * w;
      }
      // ---- la lanza: malabares o se le cae ----
      const F = S.fum;
      if (F && F.k === 'malabar') {
        const u = cl(F.t / F.dur, 0, 1), w = Math.sin(Math.PI * u);
        m.armR.rotation.x -= w * 1.25; m.armL.rotation.x -= w * 1.7; m.armL.rotation.z -= w * .35;
        m.head.rotation.x -= w * .28; m.torso.rotation.x -= w * .1;
        m.inner.position.y += w * .8 * PX;
      }
      if (F && F.k === 'caida') {
        const u = F.t;
        const susto = env(u / .55, .2, .7), agache = env((u - .45) / 1.15, .3, .75);
        m.armR.rotation.x -= susto * 1.6; m.armL.rotation.x -= susto * 1.9; m.armR.rotation.z -= susto * .4; m.armL.rotation.z += susto * .4;
        m.head.rotation.x += susto * .35;
        rot(m.torso, .95, 0, 0, agache); rot(m.head, .35, 0, .15, agache);
        rot(m.armR, -.35, 0, .05, agache); rot(m.armL, -.2, 0, -.15, agache);
        rot(m.legR, -.55, .2, .05, agache); rot(m.legL, .35, -.1, -.05, agache);
        m.inner.position.y -= agache * 2.2 * PX;
      }

      // ---- IDLE propio: reemplaza el idle de todos los personajes ----
      const W = S.idleW || 0;
      if (W > .001) {
        const br = Math.sin(t * 2.1);   // respiración
        rot(m.inner, 0, 0, .05 + Math.sin(t * .5) * .015, W);
        m.inner.position.x += .35 * W * PX; m.inner.position.y += br * .12 * W * PX;
        rot(m.torso, -.03 + br * .018, Math.sin(t * .35) * .05, -.05, W);
        rot(m.head, .12 + Math.sin(t * .6) * .03, Math.sin(t * .27) * .22, .13, W);
        rot(m.armR, -.14 + br * .02, 0, .17, W);        // la mano de la lanza, flojita
        rot(m.armL, -.55, .25, -.42, W);                // la otra mano delante de la panza
        rot(m.legR, -.04, .22, .07, W); rot(m.legL, .05, -.1, -.03, W);
        const fi = S.fid, u = fi ? cl(fi.t / fi.dur, 0, 1) : 0;
        if (fi && fi.k === 'lentes') {
          const w = env(u, .25, .72) * W;
          rot(m.armL, -2.05, 0, -.6, w); m.armL.scale.y = lerp(m.armL.scale.y, .74, w);
          rot(m.head, .26, -.08, .1, w);
        }
        if (fi && fi.k === 'estirar') {
          const w = env(u, .3, .72) * W;
          rot(m.armR, -2.95, 0, .3, w); rot(m.armL, -2.95, 0, -.3, w);
          rot(m.torso, -.17, 0, 0, w); rot(m.head, -.3, 0, .05, w);
          m.inner.position.y += w * .5 * PX;
        }
        if (fi && fi.k === 'mirar') {
          const w = env(u, .12, .88) * W;
          rot(m.head, .02, Math.sin(u * TAU) * .62, .05 - Math.sin(u * TAU) * .1, w);
          m.torso.rotation.y += Math.sin(u * TAU) * .12 * w;
        }
        if (fi && fi.k === 'talones') {
          const w = env(u, .18, .82) * W, r = Math.sin(u * TAU * 2);
          rot(m.armR, .55, 0, .3, w); rot(m.armL, .55, 0, -.3, w);
          m.inner.rotation.x += r * .06 * w; m.inner.position.y += Math.max(0, r) * .7 * w * PX;
          m.head.rotation.z += Math.sin(u * TAU) * .14 * w;
        }
        if (fi && fi.k === 'saludo') {
          const w = env(u, .2, .78) * W;
          rot(m.armL, -2.55, 0, .25 + Math.sin(t * 13) * .32, w);
          m.head.rotation.z += .1 * w;
        }
      }
    },
  };
})();
