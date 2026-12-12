/* Efectos compartidos de elGatopro300 (Dios del Engaño) · estilo Battlegrounds (sin textos de cómic)
   - Marca del Engaño: cada golpe de una ilusión deja una marca (máx. 3) que sube el umbral del remate.
   - Remate "Cristalizado": la víctima queda congelada en cristal esmeralda y estalla en fragmentos.
   - Ilusiones de cristal, tridente volador, fragmentos y golpes TSB con la paleta verde y dorada. */
const GT_COL = '#3ddc84';
const GT_GLOW = '#8fffc0';
const GT_ORO = '#ffd54f';

function gtGolpe(p, fuerte = false) { try { VFXTSB.small(new V3(p.x, p.y - .6, p.z), { scale: fuerte ? .95 : .6, pal: 'gato' }); } catch (e) { } }
function gtImpacto(p, s = 1) { try { VFXTSB.impactFrames(GT_COL); VFXTSB.small(new V3(p.x, p.y - .6, p.z), { scale: 1.3 * s, pal: 'gato' }); } catch (e) { } }

// punta del tridente en el mundo (si lo tiene en la mano), si no, delante del pecho
function gtPunta(f, d = 1.7) {
  try {
    if (f.spear && f.spearOut && f.spear.parent) { f.spear.updateMatrixWorld(true); return f.spear.localToWorld(new V3(0, 0, 30 * PX)); }
  } catch (e) { }
  return front(f, d, 1.25);
}

/* ---------- Marca del Engaño ---------- */
const GT_MARCA_DUR = 5;
function gtMarcas(g) { return g && g.gtMarcaT > G.time ? (g.gtMarca || 0) : 0; }
function gtMarcar(g, n = 1) {
  if (!g || !g.alive || g.isBoss) return;
  g.gtMarca = Math.min(3, gtMarcas(g) + n); g.gtMarcaT = G.time + GT_MARCA_DUR;
  if (g._gtMFx && g._gtMFx.fin > G.time) { g._gtMFx.fin = g.gtMarcaT; return; }
  const tok = { fin: g.gtMarcaT }; g._gtMFx = tok;
  const o = new THREE.Object3D(); let last = G.time, an = 0;
  addFx(o, 60, () => {
    const dt = Math.min(.05, G.time - last); last = G.time;
    if (g._gtMFx !== tok || tok.fin < G.time || !g.alive) { o.visible = false; return; }
    an += dt * 4; const n2 = gtMarcas(g), c = chestOf(g);
    for (let i = 0; i < n2; i++) if (Math.random() < dt * 14) {
      const a2 = an + i / Math.max(1, n2) * TAU;
      emit(c.x + Math.cos(a2) * .75, c.y + .35 + Math.sin(an * 1.7 + i) * .25, c.z + Math.sin(a2) * .75, 0, rand(.2, .7), 0, i % 2 ? GT_ORO : GT_COL, rand(.07, .11), rand(.25, .45), -.1, 1.2);
    }
  }, null);
}
function gtUmbralRemate(g, base) { return base + gtMarcas(g) * 4; }

/* ---------- Fragmentos de cristal ---------- */
const _gtShardGeo = new THREE.BoxGeometry(1, 1, 1); _gtShardGeo.userData.shared = true;
const _gtCols = ['#1fd16a', '#3ddc84', '#8fffc0', '#d8ffe8', '#14a04f'];
function gtFragmentos(p, n = 24, fuerza = 6, opt = {}) {
  const im = new THREE.InstancedMesh(_gtShardGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .92, toneMapped: false }), n);
  im.frustumCulled = false;
  const P = [], V = [], S = [], W = [], C = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  const src = opt.puntos;
  for (let i = 0; i < n; i++) {
    P.push(src ? src[i % src.length].clone() : p.clone().add(new V3(rand(-.3, .3), rand(-.3, .3), rand(-.3, .3))));
    const d = new V3(rand(-1, 1), rand(-.2, 1), rand(-1, 1)).normalize();
    if (opt.dir) d.addScaledVector(opt.dir, .8).normalize();
    V.push(d.multiplyScalar(fuerza * rand(.5, 1.2)).add(new V3(0, rand(1, 4), 0)));
    const s = rand(.06, .16) * (opt.escala || 1); S.push(new V3(s * rand(.6, 1.4), s * rand(1.3, 2.6), s * .35));
    W.push(new V3(rand(-14, 14), rand(-14, 14), rand(-14, 14)));
    C.push(_gtCols[i % _gtCols.length]);
  }
  const dur = opt.dur || 1.6; let last = G.time;
  addFx(im, dur, (o, k) => {
    const dt = Math.min(.05, G.time - last); last = G.time;
    for (let i = 0; i < n; i++) {
      const pp = P[i], vv = V[i];
      vv.y -= 15 * dt; pp.addScaledVector(vv, dt);
      const gy = groundAt(pp.x, pp.z, pp.y + .5) + .03;
      if (pp.y < gy) { pp.y = gy; vv.y *= -.3; vv.x *= .55; vv.z *= .55; W[i].multiplyScalar(.5); }
      e.set(W[i].x * k, W[i].y * k, W[i].z * k); q.setFromEuler(e);
      const sh = k < .75 ? 1 : 1 - (k - .75) / .25;
      M.compose(pp, q, S[i].clone().multiplyScalar(Math.max(.01, sh))); o.setMatrixAt(i, M);
      c.set(k < .06 ? '#ffffff' : C[i]); o.setColorAt(i, c);
    }
    o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true;
  }, () => { im.material.dispose(); im.dispose && im.dispose(); });
}

/* ---------- Ilusión de cristal ----------
   Una copia verde translúcida en la pose actual de f. Devuelve { obj, pos, romper() }. */
function gtIlusion(f, pos, yaw, life = 1.2, opt = {}) {
  const g = f.model.root.clone(true), mat = glowMat(opt.color || GT_COL, .55);
  g.traverse(m => { if (m.isMesh) { if (m.material === OUTLINE_MAT || m.userData.fx) m.visible = false; else { m.material = mat; m.castShadow = false; } } });
  g.position.copy(pos); g.rotation.y = yaw;
  const h = { obj: g, pos: pos.clone(), vivo: true, romper: null };
  h.romper = (fuerza = 5) => {
    if (!h.vivo) return; h.vivo = false; g.visible = false;
    const c = new V3(h.pos.x, h.pos.y + 1.1, h.pos.z);
    gtFragmentos(c, 18, fuerza, { dur: 1.1 });
    sphereFlash(c, GT_GLOW, 1.1, .16);
    try { sfx('an_shing', c, .6); } catch (e) { }
  };
  let lastK = 0;
  addFx(g, life, (obj, k) => {
    const dt = (k - lastK) * life; lastK = k;
    if (!h.vivo) { obj.visible = false; return; }
    obj.position.copy(h.pos);
    mat.opacity = (opt.op || .55) * (k < .1 ? k / .1 : k > .8 ? (1 - k) / .2 : 1) * (.85 + .15 * Math.sin(k * life * 28));
    if (Math.random() < dt * 10) emit(h.pos.x + rand(-.3, .3), h.pos.y + rand(.2, 1.8), h.pos.z + rand(-.3, .3), 0, rand(.4, 1.4), 0, Math.random() < .3 ? GT_ORO : GT_COL, .08, .35, -.1, 1);
    if (opt.tick) opt.tick(h, k, dt);
  }, () => { mat.dispose(); if (h.vivo && opt.romperAlFinal) h.romper(3); });
  return h;
}

/* ---------- Tridente volador ----------
   Vuela de a hacia b en dur segundos, apuntando con las puntas. alLlegar(p) al final. */
function gtTridenteVuela(a, b, dur = .22, alLlegar = null, opt = {}) {
  const m = buildScepter(); m.scale.setScalar(opt.escala || 1.2);
  m.position.copy(a); m.lookAt(b);
  let lastK = 0, done = false;
  const total = dur + Math.max(.06, opt.queda || 0);   // un poquito más para que llegue antes de borrarse
  addFx(m, total, (o, k) => {
    const tt = k * total, u = Math.min(1, tt / dur);
    const p = a.clone().lerp(b, u); o.position.copy(p);
    if (u < 1) { o.lookAt(b); if (Math.random() < .9) emit(p.x, p.y, p.z, 0, 0, 0, Math.random() < .5 ? GT_COL : GT_ORO, rand(.08, .14), .25, 0, 1); }
    if (u >= 1 && !done) { done = true; if (alLlegar) alLlegar(b.clone()); }
    lastK = k;
  }, () => { m.material.dispose(); });
  return m;
}

/* ---------- Remate: Cristalizado ----------
   La víctima se congela en la pose en la que está, se vuelve cristal esmeralda que se agrieta y a los 0,55 s estalla. */
function gtCristalizar(v, dir, opt = {}) {
  const m = v && v.model;
  if (!m || !m.root || v.isBoss || v.gtCristalT > G.time) return false;
  const D = (dir ? dir.clone() : new V3(0, 0, 1)).setY(0); if (D.lengthSq() < 1e-4) D.set(0, 0, 1); D.normalize();
  const T_ROMPE = opt.t || .55;
  v.gtCristalT = G.time + T_ROMPE; v.vel.set(0, 0, 0); v.ragdoll = 0;
  try { const AC = window.CF_A && CF_A.ACCESORIOS; if (AC && v.acc) for (const it of v.acc.items) if (it.def.caida) AC.soltar(v, it.def.id); } catch (e) { }
  // materiales de cristal
  const cris = new THREE.MeshBasicMaterial({ color: new THREE.Color('#2bd67a'), transparent: true, opacity: .82, toneMapped: false });
  const orig = [];
  m.root.traverse(o => { if (o.isMesh && o.visible && o.material !== OUTLINE_MAT && !o.userData.fx) { orig.push([o, o.material]); o.material = cris; } });
  const restaurar = () => { for (const [o, mt] of orig) o.material = mt; orig.length = 0; v._gtMats = null; };
  v._gtMats = restaurar;
  m.root.updateMatrixWorld(true);
  const c = chestOf(v);
  sphereFlash(c, '#ffffff', 1.2, .14); ringAt(c, GT_COL, 2.0, .3, 'flat');
  try { sfx('an_shing', c, 1); sfx('zap', c, .6); } catch (e) { }
  // grietas que avanzan: chispas blancas sobre el cuerpo
  const pts = [];
  m.root.traverse(o => { if (o.isMesh && orig.find(x => x[0] === o)) { const wp = o.getWorldPosition(new V3()); pts.push(wp); } });
  const pivot = new THREE.Object3D(); let last = G.time;
  addFx(pivot, T_ROMPE, (o, k) => {
    const dt = Math.min(.05, G.time - last); last = G.time;
    cris.color.set('#2bd67a').lerp(new THREE.Color('#d8ffe8'), k * k);
    if (pts.length && Math.random() < dt * 40) { const p = pts[(Math.random() * pts.length) | 0]; emit(p.x + rand(-.25, .25), p.y + rand(-.3, .3), p.z + rand(-.25, .25), rand(-1, 1), rand(-1, 1), rand(-1, 1), '#ffffff', rand(.05, .09), .2, 0, 1); }
  }, () => {
    // estalla
    if (v.model !== m) { restaurar(); return; }
    m.root.updateMatrixWorld(true);
    const puntos = [];
    m.root.traverse(o => { if (o.isMesh && orig.find(x => x[0] === o)) for (let i = 0; i < 3; i++) puntos.push(o.getWorldPosition(new V3()).add(new V3(rand(-.2, .2), rand(-.3, .3), rand(-.2, .2)))); });
    const c2 = chestOf(v);
    gtFragmentos(c2, 64, 7, { puntos: puntos.length ? puntos : null, dir: D, dur: 2.2, escala: 1.3 });
    gtImpacto(c2, 1.1);
    sphereFlash(c2, GT_GLOW, 2.2, .25); ringAt(c2, GT_COL, 3.2, .35, 'flat'); ringAt(new V3(v.pos.x, v.pos.y + .1, v.pos.z), GT_ORO, 2.6, .4, 'flat');
    burst(c2, 30, '#d8ffe8', 8, .12, .4, -.2);
    try { sfx('an_explosion', c2, .8); sfx('an_shing', c2, 1.1); } catch (e) { }
    if (v.alive) restaurar();          // sobrevivió (modo dios): vuelve normal
    else { m.root.visible = false; restaurar(); }
  });
  return true;
}

function gtRematar(f, g, dir, base = 18, opt = {}) {
  if (f.remote || !g || !g.alive || g.isBoss || g.iframes > 0 || g.hp > gtUmbralRemate(g, base)) return false;
  if (g.blocking && !opt.gb) return false;
  if (!g.remote && g.cineLock === f) grabVictimRelease(f, g);   // si lo tenía agarrado, lo suelta (si no, queda bloqueado al reaparecer)
  gtCristalizar(g, dir, opt);
  applyHit(f, g, { dmg: Math.max(25, g.hp * 3), kb: 0, up: 0, ragdoll: 0, guardBreak: true, noRC: true, otg: true, dir, color: GT_COL, hitstop: .1, shake: .5, sound: 'm1_4' });
  g.ragdoll = 0; g.vel.set(0, 0, 0);
  sendActionNet(f, { m: 'gtcris', v: netFighterId(g), dx: r2(dir.x), dz: r2(dir.z) });
  return true;
}
function gtNetCristal(ev) {
  if (!ev || ev.m !== 'gtcris') return;
  const g = fighterByNetId(ev.v);
  if (g) { gtCristalizar(g, new V3(+ev.dx || 0, 0, +ev.dz || 1)); g.ragdoll = 0; }
}

// golpe de ilusión: daño + marca
// remate: si se pasa la base y el rival ya está en rango de remate, este golpe no lo mata (se guarda para el remate)
function gtHitMarca(f, g, o, marca = 1, remate = 0) {
  if (remate && g && g.hp <= gtUmbralRemate(g, remate) + 1) o = Object.assign({}, o, { dmg: .01 });
  const r = applyHit(f, g, o);
  if (r === true) gtMarcar(g, marca);
  return r;
}

// sujeta a una víctima local en un punto (el atacante la mueve); las remotas las mueve su dueño
function gtSujetar(tg, p, yaw) {
  if (!tg || !tg.alive || tg.remote) return;
  tg.pos.copy(p); tg.vel.set(0, 0, 0); tg.onGround = false;
  if (yaw != null) tg.yaw = yaw;
  if (tg.model && tg.model.root) { tg.model.root.position.copy(tg.pos); tg.model.root.rotation.y = tg.yaw; }
}
// saca el tridente a la mano si estaba guardado
function gtSacar(f) { try { if (f.spear && !f.spearOut) setSpear(f, true); if (f.spear) f.spear.visible = true; } catch (e) { } }
// teletransporte con estela de cristal
function gtTeleport(f, p, yaw) {
  try { ghost(f, GT_COL, .5, .3); } catch (e) { }
  const a = chestOf(f);
  burst(a, 12, GT_COL, 4, .1, .35, -.1);
  f.pos.copy(p); f.vel.set(0, 0, 0); if (yaw != null) f.yaw = yaw;
  if (f.model && f.model.root) { f.model.root.position.copy(f.pos); f.model.root.rotation.y = f.yaw; }
  const b = chestOf(f);
  burst(b, 16, GT_GLOW, 5, .1, .35, -.1); sphereFlash(b, GT_COL, .9, .14);
  try { sfx('tp', f.pos, .8); } catch (e) { }
}

/* ---------- Dos armas: Tridente de las Mentiras y Puñal del Engaño ----------
   El arma que no usa queda en el cuerpo: el tridente en la espalda y el puñal en su funda de la cadera.
   Al cambiar, la nueva vuela a la mano y la otra se guarda (con su propio deslizamiento). El M1 cambia según el arma. */
function gtEquipar(f, arma = 'tridente', dur = .14) {
  if (!f || !f.model || !f.spear) return;
  if (!f.arma2) { gtSacar(f); return; }
  const A = f._gtA || (f._gtA = { tridente: f.spear, punal: f.arma2 });
  arma = arma === 'punal' ? 'punal' : 'tridente';
  const actual = f.spear === A.punal ? 'punal' : 'tridente';
  f.m1set = arma === 'punal' ? (f.ch.m1setDaga || null) : null;
  f.m1Pre = arma === 'punal' ? 'daga_' : '';
  f.m1speed = arma === 'punal' ? .82 : null;
  f.gtArma = arma;
  if (actual === arma) { gtSacar(f); return; }
  const viejo = f.spear, nuevo = A[arma], m = f.model;
  // el arma que se va, a su lugar en el cuerpo
  f.spearGlide = null; f._spearPending = null;
  if (viejo.userData.guante) {   // el guante de Gato se queda puesto en el brazo: solo entra el puñal a la mano
    f.spear = nuevo; f.spearOut = false; nuevo.visible = true;
    try { glideSpear(f, true, dur); } catch (e) { setSpear(f, true); }
    const g = m._guante; if (g && viejo.parent !== g) { g.add(viejo); viejo.position.set(0, 0, 0); viejo.quaternion.set(0, 0, 0, 1); } viejo.visible = true;
    try { sfx('draw', f.pos, .8); } catch (e) { }
    return;
  }
  const funda = viejo.userData.funda || m.backHold;
  m.root.updateMatrixWorld(true);
  const wp = viejo.getWorldPosition(new V3()), wq = viejo.getWorldQuaternion(new THREE.Quaternion());
  funda.add(viejo); funda.updateMatrixWorld(true);
  const fromPos = funda.worldToLocal(wp.clone()), fromQuat = funda.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(wq);
  const toPos = new V3(0, 0, viejo.userData.funda ? 0 : -7 * PX), idQ = new THREE.Quaternion();
  viejo.position.copy(fromPos); viejo.quaternion.copy(fromQuat); viejo.visible = true;
  let tt = 0, last = G.time;
  addFx(new THREE.Object3D(), .3, () => {
    if (viejo.parent !== funda) return;
    tt += Math.min(.05, G.time - last); last = G.time;
    const u = clamp(tt / .22, 0, 1), w = 1 - Math.pow(1 - u, 3);
    viejo.position.lerpVectors(fromPos, toPos, w); viejo.quaternion.slerpQuaternions(fromQuat, idQ, w);
  }, () => { if (viejo.parent === funda) { viejo.position.copy(toPos); viejo.quaternion.set(0, 0, 0, 1); } });
  // la nueva, a la mano
  f.spear = nuevo; f.spearOut = false; nuevo.visible = true;
  try { glideSpear(f, true, dur); } catch (e) { setSpear(f, true); }
  const c = chestOf(f);
  burst(c, 8, arma === 'punal' ? '#dfe8f2' : GT_ORO, 4, .08, .25, -.1);
  try { sfx('draw', f.pos, .8); } catch (e) { }
}

// Animación de víctima: los clips *_victima se escribieron en el tiempo de la habilidad, así que basta con avanzar choreTime.
function gtVicT(g, t) { if (g && g.choreTrack && !g.remote) g.choreTime = t; }
