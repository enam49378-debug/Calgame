/* ===== NOA (skin del juego): cómo se mueve =====
   Personalidad: siempre desvelado (batería social al 20%), calma absoluta, humor seco, atento en silencio.
   - Idle propio: encorvado, manos flojas, ojos a media asta. Cada tanto se rasca la nuca, suspira, se acomoda los
     audífonos, se encoge de hombros o se queda dormido parado (cabecea y se despierta de golpe).
   - Camina sin ganas (pasos cortos, brazos casi quietos), corre eficiente (sin aspavientos), dashes suaves de "no me
     cuesta nada", saltos y caídas tranquilas. En los M1 se despierta: carga lento y golpea seco, sin temblar.
   - Lucimiento: se acomoda la corbata floja (solo cuando se pone serio) y asiente.
   Mismo formato que js/graficos/skins_ali.js (clips con los nombres de Javi + tick/estilo). Todo es visual.
*/
(function () {
  const C = window.CF_SKM_COMPORT = window.CF_SKM_COMPORT || {};
  const PX = 1 / 16, TAU = Math.PI * 2;
  const cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const suave = u => { u = cl(u, 0, 1); return u * u * (3 - 2 * u); };
  const env = (u, a, b) => suave(u / a) * (1 - suave((u - b) / (1 - b)));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const rot = (o, x, y, z, w) => { if (!o || w <= 0) return; const r = o.rotation; r.x = lerp(r.x, x, w); r.y = lerp(r.y, y, w); r.z = lerp(r.z, z, w); };
  let _v = null;

  const FIDGETS = [
    { k: 'nuca', dur: 2.0, p: 2.2 },       // se rasca la nuca
    { k: 'suspiro', dur: 2.2, p: 2 },      // sube los hombros, suspira y parpadea lento
    { k: 'audifonos', dur: 2.4, p: 1.6 },  // se lleva las manos a los audífonos y cabecea con la música
    { k: 'cabeceo', dur: 3.2, p: 1.2 },    // se queda dormido parado y se despierta de golpe
    { k: 'hombros', dur: 1.4, p: 1.3 },    // se encoge de hombros
  ];
  const elegir = prev => { const L = FIDGETS.filter(f => f.k !== prev); let s = L.reduce((a, f) => a + f.p, 0) * Math.random(); for (const f of L) if ((s -= f.p) <= 0) return f; return L[0]; };

  // ================= CLIPS PROPIOS (mismos nombres que los de Javi: el juego los usa en su lugar) =================
  const CANALES = ['by', 'alpy', 'alpz', 'alx', 'aly', 'alz', 'arpx', 'arpy', 'arpz', 'arx', 'ary', 'arz', 'hpx', 'hpy', 'hpz', 'hx', 'hy', 'hz', 'llpx', 'llpy', 'llpz', 'llx', 'lly', 'llz', 'lrpx', 'lrpy', 'lrpz', 'lrx', 'lry', 'lrz', 'sx', 'sy', 'sz', 'tpx', 'tpy', 'tpz', 'tx', 'ty', 'tz'];
  const LANZA = { sx: -1.35, sy: 0, sz: .28 };
  function hacer(len, loop, contacts, fn) {
    const n = Math.max(2, Math.round(len * 60)), samples = [];
    for (let i = 0; i <= n; i++) { const t = i / n * len, v = Object.assign({}, LANZA, fn(t, t / len)); samples.push([t, ...CANALES.map(k => +(v[k] || 0))]); }
    if (loop) samples[n] = [len, ...samples[0].slice(1)];
    return { length: len, loop, contacts: contacts || [], channels: CANALES, samples };
  }
  // ---- idle: encorvado, peso en una pierna, brazos colgando, respira lento ----
  const IDLE0 = { tx: .1, tz: .04, ty: -.06, hx: .16, hz: -.05, arx: .06, arz: .06, alx: .04, alz: -.05, lrx: -.02, lry: .1, lrz: .06, llx: .06, lly: -.12, llz: -.05 };
  const idle = () => hacer(3.2, true, [], (t, u) => {
    const b = Math.sin(u * TAU);
    return Object.assign({}, IDLE0, { tx: IDLE0.tx + b * .015, tpy: b * .1, hx: IDLE0.hx + Math.sin(u * TAU + .6) * .02, hy: Math.sin(u * TAU) * .06, arx: IDLE0.arx + b * .015, alx: IDLE0.alx + b * .015 });
  });
  // ---- caminar sin ganas / correr eficiente ----
  const caminar = (dir, corre) => hacer(corre ? .9 : 1.15, true, [], (t, u) => {
    const p = u * TAU * (dir === 'atras' ? -1 : 1), s = Math.sin(p), apoyo = Math.abs(s);
    if (dir === 'izq' || dir === 'der') {   // paso de costado tranquilo, casi sin levantar los pies
      const d = dir === 'izq' ? 1 : -1, ab = Math.max(0, s), ci = Math.max(0, -s), A = corre ? 1.5 : 1;
      return { tx: .1, tz: d * .06 * A, ty: d * .06, hx: .14, hy: d * .1, by: -apoyo * .3 * A,
        lrz: -.2 * A * ab, llz: .2 * A * ci, lrx: -.05 * ab, llx: -.05 * ci, arx: .05, alx: .05, arz: .08 + .05 * ab, alz: -.08 - .05 * ci };
    }
    if (corre) {   // corre inclinado, brazos doblados y cortos (no gasta energía de más)
      const k = dir === 'atras' ? .7 : 1;
      return { tx: (dir === 'atras' ? -.05 : .32), ty: s * .06, hx: dir === 'atras' ? .1 : -.08, hy: -s * .04, by: -apoyo * .7,
        lrx: .85 * s * k, llx: -.85 * s * k, lrpz: 0,
        arx: -.5 * s * k - .25, alx: .5 * s * k - .25, arz: .12, alz: -.12 };
    }
    // caminar: arrastra un poco los pies, hombros caídos, los brazos apenas se mueven, la cabeza se mece con el paso
    const k = dir === 'atras' ? .7 : 1;
    return { tx: dir === 'atras' ? .04 : .12, ty: -s * .05, hx: .15 + apoyo * .03, hy: s * .04, hz: s * .03, by: -.3 * apoyo,
      lrx: .36 * s * k, llx: -.36 * s * k, arx: -.14 * s * k + .04, alx: .14 * s * k + .04, arz: .07, alz: -.07 };
  });
  // ---- dashes: suaves, de "no me cuesta nada", sin brazos al aire ----
  const esquive = dir => {
    const len = dir === 'adelante' ? .5 : dir === 'atras' ? .42 : .34;
    return hacer(len, false, [], (t, u) => {
      const w = env(u, .2, .72);
      if (dir === 'adelante') return { tx: .5 * w, hx: -.15 * w, by: -1.5 * w, arx: .7 * w, alx: .7 * w, arz: .1 * w, alz: -.1 * w, lrx: -.45 * w, llx: .5 * w };
      if (dir === 'atras') return { tx: -.12 * w, hx: .2 * w, by: -1 * w, arx: -.35 * w, alx: -.35 * w, lrx: .35 * w, llx: -.2 * w };
      const d = dir === 'izq' ? 1 : -1;
      return { tz: d * .18 * w, ty: d * .25 * w, hz: -d * .08 * w, hy: -d * .2 * w, by: -1.2 * w, arz: d * .25 * w, alz: d * .25 * w, lrz: -.25 * w, llz: .25 * w };
    });
  };
  // ---- saltos: sin esfuerzo, rodillas apenas dobladas, cae suave ----
  const salto = () => hacer(.55, false, [], (t, u) => {
    const w = env(u, .25, .8);
    return { tx: .05, hx: .05, lrx: -.55 * w, llx: -.25 * w, lrpz: 0, arx: -.25 * w, alx: -.15 * w, arz: .25 * w, alz: -.25 * w, by: 0 };
  });
  const caida = () => hacer(1, true, [], (t, u) => {
    const b = Math.sin(u * TAU);
    return { tx: .02, hx: -.05, lrx: -.2 + b * .03, llx: .05 - b * .03, arx: -.2, alx: -.2, arz: .35 + b * .03, alz: -.35 - b * .03 };
  });
  const aterrizaje = duro => hacer(duro ? .45 : .3, false, [], (t, u) => {
    const w = 1 - suave(u);
    return { by: -(duro ? 3 : 1.6) * w, tx: .2 * w + .08, hx: .1, lrx: -.6 * w, llx: -.45 * w, arx: .2 * w, alx: .2 * w, arz: .15 * w, alz: -.15 * w };
  });
  // ---- M1: el combo de Javi, pero carga lento y golpea seco (se despierta para pelear); vuelve sin drama ----
  function m1(nombre) {
    const J = window.JAVI_BB_DATA && JAVI_BB_DATA[nombre]; if (!J) return null;
    const ci = Object.fromEntries(J.channels.map((k, i) => [k, i + 1])), R = J.samples, L = J.length, c = (J.contacts && J.contacts[0]) || L * .3;
    const muestra = (k, tt) => {
      const i0 = ci[k]; if (!i0) return 0;
      let i = 0; while (i < R.length - 2 && R[i + 1][0] <= tt) i++;
      const a = R[i], b = R[Math.min(R.length - 1, i + 1)], h = b[0] - a[0] || 1, s = cl((tt - a[0]) / h, 0, 1);
      return a[i0] + (b[i0] - a[i0]) * s;
    };
    return hacer(L, false, J.contacts, t => {
      const tt = t < c ? c * Math.pow(t / c, 1.7) : c + (t - c) * 1.15;   // carga lenta y golpe seco; después vuelve rápido a la calma
      const v = {}; for (const k of CANALES) v[k] = muestra(k, Math.min(L, tt));
      v.hx = (v.hx || 0) * .6 + .06;   // la cabeza casi no se mueve (calma)
      v.tz *= .8; v.ty *= .9;
      return v;
    });
  }
  // ---- lucimiento: se acomoda la corbata (se pone serio) y asiente ----
  const claves = K => t => {
    let i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++;
    const [ta, a] = K[i], [tb, b] = K[Math.min(K.length - 1, i + 1)], u = tb > ta ? suave((t - ta) / (tb - ta)) : 1, o = {};
    for (const k in Object.assign({}, a, b)) o[k] = lerp(a[k] || 0, b[k] || 0, u);
    return o;
  };
  const conCara = (clip, E) => { const k = claves(E); clip.ojos = t => { const c = k(t); return { right: c, left: c, boca: c.boca || 0 }; }; return clip; };
  const CORBATA = { arx: -1.55, ary: .35, arz: .55, alx: -1.35, aly: -.3, alz: -.5, hx: .32, tx: .05 };
  const lucimiento = () => {
    const K = claves([
      [0, IDLE0], [.35, CORBATA], [.6, Object.assign({}, CORBATA, { arx: -1.7, alx: -1.2 })], [.85, Object.assign({}, CORBATA, { hx: .1 })],
      [1.15, { tx: -.02, hx: -.08, arx: .02, alx: .02 }], [1.35, { tx: -.02, hx: .18 }], [1.55, { tx: -.02, hx: -.04 }], [1.9, IDLE0],
    ]);
    return conCara(hacer(1.9, false, [], t => K(t)), [
      [0, { ce: .35 }], [.3, { ce: .2, by: -.15 }], [.9, { ce: .1, by: -.25, br: -.2 }], [1.4, { ce: .1, by: -.2, br: -.15 }], [1.9, { ce: .35 }],
    ]);
  };
  const FABRICA = {
    lucimiento,
    idle, idle_combate: idle, idle_despierto: idle, idle_sin_arma: idle,
    caminar: () => caminar('adelante'), caminar_sin_arma: () => caminar('adelante'), caminar_despierto: () => caminar('adelante'),
    caminar_atras: () => caminar('atras'), caminar_izq: () => caminar('izq'), caminar_der: () => caminar('der'),
    correr: () => caminar('adelante', 1), correr_sin_arma: () => caminar('adelante', 1), correr_despierto: () => caminar('adelante', 1),
    correr_atras: () => caminar('atras', 1), correr_izq: () => caminar('izq', 1), correr_der: () => caminar('der', 1),
    esquive: () => esquive('adelante'), esquive_atras: () => esquive('atras'), esquive_izq: () => esquive('izq'), esquive_der: () => esquive('der'),
    salto, caida, aterrizaje: () => aterrizaje(false), aterrizaje_duro: () => aterrizaje(true),
  };
  const M1 = ['combo_1', 'combo_2', 'combo_3', 'combo_4', 'combo_4_abajo', 'combo_4_arriba'];
  const CACHE = {};
  function clipDe(nombre, personaje) {
    const esM1 = M1.includes(nombre);
    if (esM1 && personaje !== 'javi') return null;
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

  C.noa = {
    clip: clipDe,
    // para probar desde la consola: CF_SKM_COMPORT.noa.probar(modelo, 'nuca' | 'suspiro' | 'audifonos' | 'cabeceo' | 'hombros')
    probar(m, k) { const S = m.skmS, fi = FIDGETS.find(x => x.k === k); if (!S || !fi) return false; S.fid = { k, t: 0, dur: fi.dur }; return true; },
    tick(m, dt, f) {
      const S = m.skmS || (m.skmS = { t: 0, idleW: 0, vel: 0, prev: null, sigFid: rnd(2.5, 5), fid: null, ultFid: '', actT: 0, era: false, foco: 0, cierre: 0, pupX: 0, pupY: 0, boca: 1, abiertos: false });
      S.t += dt;
      if (!_v) _v = new THREE.Vector3();
      m.root.getWorldPosition(_v);
      if (S.prev) { const d = Math.hypot(_v.x - S.prev.x, _v.z - S.prev.z) / Math.max(dt, 1e-3); S.vel += (Math.min(d, 30) - S.vel) * (1 - Math.exp(-dt * 8)); }
      else S.prev = new THREE.Vector3();
      S.prev.copy(_v);
      const pista = performance.now() - (m._pista || 0) < 160;
      const a = f ? f.action : null, act = f ? !!a : pista, emote = !!(a && a.isEmote), m1 = !!(a && a.name === 'm1');
      S.hab = !!(a && !m1 && !emote);
      const idle = !act && !pista && S.vel < .7 && (!f || (f.alive && f.onGround !== false && !f.blocking && !(f.ragdoll > 0) && !f.cineLock));
      S.idleW += ((idle ? 1 : 0) - S.idleW) * (1 - Math.exp(-dt * (idle ? 2.5 : 10)));   // entra al idle lento (sin apuro)
      if (act && !S.era) S.actT = 0;
      if (act) S.actT += dt;
      S.era = act; S.m1 = m1;
      // pelear lo despierta: los ojos se abren mientras ataca o bloquea y después vuelven a media asta de a poco
      S.foco = (m1 || (f && f.blocking)) ? 1 : Math.max(0, S.foco - dt * .5);
      // --- tics del idle (los remotos copian skf, igual que Ali) ---
      if (f && f.remote) {
        const skf = f.net && Array.isArray(f.net.skf) ? f.net.skf : null;
        const fi = skf && typeof skf[0] === 'string' ? FIDGETS.find(x => x.k === skf[0]) : null;
        if (fi) { if (!S.fid || S.fid.k !== fi.k) S.fid = { k: fi.k, t: +skf[1] || 0, dur: fi.dur }; else S.fid.t = +skf[1] || 0; } else S.fid = null;
      } else {
        if (S.idleW > .85 && !S.fid) { S.sigFid -= dt; if (S.sigFid <= 0) { const k = elegir(S.ultFid); S.fid = { k: k.k, t: 0, dur: k.dur }; S.ultFid = k.k; S.sigFid = rnd(4, 8); } }
        if (S.fid) { S.fid.t += dt; if (S.fid.t > S.fid.dur || S.idleW < .5) S.fid = null; }
        if (f) f._skmFid = S.fid ? [S.fid.k, Math.round(S.fid.t * 100) / 100] : null;
      }
      // --- cara: ojos cansados a media asta, mira un poco abajo; más cerrados al suspirar y al quedarse dormido ---
      const fi = S.fid, u = fi ? fi.t / fi.dur : 0;
      let cierre = .34 * (1 - S.foco * .8);
      if (fi && fi.k === 'suspiro') cierre = Math.max(cierre, env((u - .35) / .45, .3, .7) * .85);
      if (fi && fi.k === 'cabeceo') cierre = Math.max(cierre, u < .78 ? suave(u / .5) : 0);   // se le cierran... y se despierta de golpe
      if (fi && fi.k === 'audifonos') cierre = Math.max(cierre, .55);
      S.cierre = cierre;
      S.abiertos = !!(fi && fi.k === 'cabeceo' && u >= .78 && u < .9);   // ¡despierto! (ojos bien abiertos un instante)
      S.pupY = -.06 * (1 - S.foco);
      S.pupX = fi && fi.k === 'nuca' ? -.12 : 0;
      S.boca = fi && fi.k === 'suspiro' ? 1 + .8 * env((u - .3) / .4, .3, .7) : 1;
    },
    estilo(m, x) {
      const S = m.skmS || {}, t = S.t || 0;
      if (S.hab) return;   // habilidades: tal cual el personaje
      // ---- base (siempre): hombros caídos, un poco encorvado, la cabeza baja ----
      const foco = S.foco || 0, flojo = 1 - foco * .6;
      m.torso.rotation.x += .07 * flojo;
      m.head.rotation.x += .07 * flojo;
      m.armR.rotation.z += .04; m.armL.rotation.z -= .04;   // brazos pegados al cuerpo
      const W = S.idleW || 0;
      if (W > .001) {
        const br = Math.sin(t * 1.4);   // respiración lenta
        rot(m.inner, 0, 0, -.035, W); m.inner.position.x -= .3 * W * PX; m.inner.position.y += br * .1 * W * PX;
        rot(m.torso, .1 + br * .015, Math.sin(t * .3) * .04, .04, W);
        rot(m.head, .16 + Math.sin(t * .45) * .03, Math.sin(t * .21) * .12, -.05, W);
        rot(m.armR, .06 + br * .015, 0, .06, W); rot(m.armL, .04 + br * .015, 0, -.05, W);
        rot(m.legR, -.02, .1, .06, W); rot(m.legL, .06, -.12, -.05, W);
        const fi = S.fid, u = fi ? cl(fi.t / fi.dur, 0, 1) : 0;
        if (fi && fi.k === 'nuca') {   // mano derecha atrás de la cabeza, rascando
          const w = env(u, .22, .78) * W, r = Math.sin(t * 22) * .12;
          rot(m.armR, -2.55 + r, -.5, -.55, w); rot(m.head, .3, -.15, .12, w);
        }
        if (fi && fi.k === 'suspiro') {   // sube los hombros, toma aire y los deja caer
          const sube = env(u / .45, .4, .8) * W, cae = env((u - .4) / .6, .2, .6) * W;
          m.inner.position.y += sube * .6 * PX; rot(m.head, -.12, 0, 0, sube);
          m.armR.rotation.z -= sube * .1; m.armL.rotation.z += sube * .1;
          rot(m.torso, .22, 0, 0, cae); rot(m.head, .32, 0, 0, cae);
        }
        if (fi && fi.k === 'audifonos') {   // manos a las orejas, cabecea con el ritmo
          const w = env(u, .18, .85) * W, beat = Math.max(0, Math.sin(t * 7.5));
          rot(m.armR, -2.4, -.3, -.95, w); rot(m.armL, -2.4, .3, .95, w);
          m.head.rotation.x += beat * .1 * w; m.torso.rotation.x += beat * .03 * w;
        }
        if (fi && fi.k === 'cabeceo') {   // se duerme parado: la cabeza cae despacio... y se despierta de un respingo
          const dorm = u < .78 ? suave(u / .7) : 0, resp = u >= .78 ? env((u - .78) / .22, .15, .5) : 0;
          rot(m.head, .55, .05, .1, dorm * W); rot(m.torso, .2, 0, 0, dorm * W);
          m.armR.rotation.z += dorm * .05 * W; m.armL.rotation.z -= dorm * .05 * W;
          rot(m.head, -.18, 0, 0, resp * W); m.inner.position.y += resp * .7 * W * PX;
        }
        if (fi && fi.k === 'hombros') {   // "meh"
          const w = env(u, .3, .65) * W;
          m.inner.position.y += w * .7 * PX; rot(m.armR, -.2, 0, -.45, w); rot(m.armL, -.2, 0, .45, w);
          rot(m.head, .08, 0, .14, w);
        }
      }
    },
  };
})();
