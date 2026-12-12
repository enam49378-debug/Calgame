/* Ayudas visuales y sonoras exclusivas de Redbird ("Visor Carmesí" / Cíclope)
   Se carga antes que las habilidades de Redbird (carpeta 00_RedbirdFX). */
const RB_COL = '#ff2d55';
const RB_GLOW = '#ff5a7a';

function rbVisorOrigin(f) {
  if (f && f.model && f.model.eyes && f.model.root) {
    f.model.root.updateMatrixWorld(true);
    return f.model.eyes.getWorldPosition(new V3());
  }
  return front(f, .34, 1.72);
}

function rbOpticLaser(a, b, w = .26, col = RB_COL, dur = .22) {
  laserLeg(a, b, col, w, dur);
  laserLeg(a, b, '#ffffff', w * .38, dur * .8);   // núcleo blanco: el láser se lee caliente
  sphereFlash(a, '#ffd6de', w * 3.2, .08);         // destello en el visor
  sphereFlash(b, col, w * 5, .14);                 // y en la punta
  // chispas blancas a lo largo del rayo (estilo battlegrounds: luz y chispas, nada dibujado)
  const d = b.clone().sub(a), L = d.length(); d.normalize();
  for (let i = 0; i < 5; i++) { const p = a.clone().addScaledVector(d, rand(0, L)); emit(p.x, p.y, p.z, d.x * 9 + rand(-2, 2), d.y * 9 + rand(-1, 3), d.z * 9 + rand(-2, 2), Math.random() < .5 ? '#ffffff' : col, rand(.05, .09), rand(.12, .22), .3, 3); }
}

function rbScorchCrater(p, col = RB_COL, rad = 2.8) {
  const gp = new V3(p.x, groundAt(p.x, p.z, p.y + .6), p.z);
  crackDecal(new V3(gp.x, gp.y + .02, gp.z), rad);
  ringAt(new V3(gp.x, gp.y + .06, gp.z), col, rad * 1.15, .36);
  burst(new V3(gp.x, gp.y + .2, gp.z), 12, '#ff6a33', 7, .16, .42, .35);
  return gp;
}

// golpe y remate al estilo battlegrounds (capas de destello, onda y polvo; sin textos ni viñetas de cómic)
function rbGolpe(p, fuerte = false) { try { VFXTSB.small(new V3(p.x, p.y - .6, p.z), { scale: fuerte ? .95 : .6, pal: 'redbird' }); } catch (e) { } }
function rbImpacto(p, s = 1) {
  try {
    VFXTSB.impactFrames(RB_COL); VFXTSB.small(new V3(p.x, p.y - .6, p.z), { scale: 1.3 * s, pal: 'redbird' });
    ringAt(new V3(p.x, groundAt(p.x, p.z, p.y) + .06, p.z), RB_COL, 3.4 * s, .3);
    // golpe de cámara solo si el jugador está cerca del impacto
    if (G.player && G.player.pos.distanceTo(p) < 16) camPunch(.5 * s, Math.random() < .5 ? 1 : -1);
  } catch (e) { }
}

function rbPlayOpticSfx(kind, pos, vol = .9) {
  try {
    if (kind === 'charge') { sfx('tsb_glint', pos, vol * .9); sfx('an_elec_charge', pos, vol * .7); return; }
    if (kind === 'snap') { sfx('an_shing', pos, vol * .85); sfx('zap', pos, vol * .75); return; }
    if (kind === 'beam') { sfx('beam', pos, vol); sfx('an_pierce', pos, vol * .7); return; }
    if (kind === 'cannon') { sfx('beam', pos, vol); sfx('an_explosion', pos, vol * .9); sfx('an_thunder', pos, vol * .75); return; }
    sfx('zap', pos, vol * .8);
  } catch (e) { }
}

/* ---------- Quemadura Carmesí ----------
   Cada golpe de rayo deja marcas de quemadura en el rival (hasta 3, duran 4,5 s): echa brasas y humo,
   y con más marcas los remates (variantes de muerte) se activan con más vida. */
const RB_QUEMA_DUR = 4.5;
function rbQuemaduras(g) { return g && g.rbQT > G.time ? (g.rbQ || 0) : 0; }
function rbQuemar(g, n = 1) {
  if (!g || !g.alive || g.isBoss) return 0;
  g.rbQ = Math.min(3, rbQuemaduras(g) + n); g.rbQT = G.time + RB_QUEMA_DUR;
  const c = chestOf(g);
  burst(c, 5 + g.rbQ * 3, '#ff7a2a', 4.5, .1, .35, -.4);
  if (g._rbQFx && g._rbQFx.fin >= g.rbQT) return g.rbQ;
  const yo = g._rbQFx = { fin: G.time + RB_QUEMA_DUR + .5 };   // un solo emisor por peleador
  let last = G.time;
  addFx(new THREE.Group(), RB_QUEMA_DUR + .5, () => {
    if (g._rbQFx !== yo) return;
    const dt = Math.min(.1, G.time - last); last = G.time;
    const q = rbQuemaduras(g);
    if (!q || !g.alive || G.time > g.rbQT - .05) { g._rbQFx = null; return; }
    if (!g.model || !g.model.root || !g.model.root.visible) return;
    const p = chestOf(g);
    if (Math.random() < dt * (5 + q * 7)) emit(p.x + rand(-.35, .35), p.y + rand(-.6, .5), p.z + rand(-.35, .35), rand(-.6, .6), rand(1.2, 2.8), rand(-.6, .6), Math.random() < .6 ? '#ff6a2a' : '#ffd27a', rand(.06, .11), rand(.35, .7), -.3, 1.5);
    if (Math.random() < dt * q * 3.5) emit(p.x + rand(-.3, .3), p.y + rand(0, .6), p.z + rand(-.3, .3), rand(-.3, .3), rand(.8, 1.6), rand(-.3, .3), '#3a2e2a', rand(.16, .26), rand(.6, 1.1), -.15, 1.2);
  });
  return g.rbQ;
}
// vida con la que se activa la variante de muerte (sube 4 por cada quemadura)
function rbUmbralRemate(g, base) { return base + rbQuemaduras(g) * 4; }

/* ---------- Corte Carmesí (variante de muerte) ----------
   El rayo parte al rival por la cintura: del torso para arriba se carboniza y se deshace en trozos y cenizas,
   y las piernas se quedan paradas un momento con el corte al rojo vivo antes de caer.
   Solo visual: se llama en todos los clientes desde el remate (el daño lo aplica applyHit como siempre). */
const _rbCorteGeo = new THREE.BoxGeometry(1, 1, 1); _rbCorteGeo.userData.shared = true;
function rbCorteMitad(v, dir, col = RB_COL, opt = {}) {
  const m = v && v.model;
  if (!m || !m.torso || !m.inner || v.isBoss || v.rbCorteT > G.time) return false;
  m.root.updateMatrixWorld(true);
  const D = (dir ? dir.clone() : new V3(0, 0, 1)).setY(0); if (D.lengthSq() < 1e-4) D.set(0, 0, 1); D.normalize();
  v.rbPie = opt.pie === false ? 0 : G.time + 1.3; v.rbCorteT = G.time + 3.4;   // pie:false si quedó acostado (las piernas no se levantan)
  v.vel.x = v.vel.z = 0;
  const cintura = m.torso.getWorldPosition(new V3());
  // los lentes y demás accesorios que se caen salen volando
  try { const AC = window.CF_A && CF_A.ACCESORIOS; if (AC && v.acc) for (const it of v.acc.items) if (it.def.caida) AC.soltar(v, it.def.id); } catch (e) { }

  // trozos carbonizados del torso, la cabeza y los brazos (en px del torso: y 0 cintura .. 12 cuello .. 20 cabeza)
  const N = 46, im = new THREE.InstancedMesh(_rbCorteGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), N);
  im.frustumCulled = false;
  const P = [], V = [], S = [], W = [], heavy = [], c = new THREE.Color(), q = new THREE.Quaternion(), e = new THREE.Euler(), M = new THREE.Matrix4();
  for (let i = 0; i < N; i++) {
    const r = Math.random(); let lx, ly, lz;
    if (r < .45) { lx = rand(-4, 4); ly = rand(0, 12); lz = rand(-2, 2); }             // torso
    else if (r < .72) { lx = rand(-4, 4); ly = rand(12, 20); lz = rand(-4, 4); }       // cabeza
    else { lx = (Math.random() < .5 ? -1 : 1) * rand(4.5, 7.5); ly = rand(-1, 11); lz = rand(-2, 2); }   // brazos
    P.push(m.torso.localToWorld(new V3(lx * PX, ly * PX, lz * PX)));
    const h = i < N * .45;   // trozos pesados (caen) y cenizas (suben)
    heavy.push(h);
    V.push(h ? new V3(D.x * rand(2, 6) + rand(-2.5, 2.5), rand(2.5, 7), D.z * rand(2, 6) + rand(-2.5, 2.5))
             : new V3(D.x * rand(.5, 2) + rand(-1, 1), rand(1, 3), D.z * rand(.5, 2) + rand(-1, 1)));
    S.push(h ? rand(.09, .2) : rand(.05, .11));
    W.push(new V3(rand(-12, 12), rand(-12, 12), rand(-12, 12)));
  }
  m.torso.visible = false;
  // destello del corte
  sphereFlash(cintura, '#ffffff', 1.1, .16); sphereFlash(cintura, col, 1.8, .3);
  ringAt(cintura, col, 2.2, .3, 'flat'); ringAt(cintura, '#ffd27a', 1.4, .22, 'flat');
  burst(cintura, 26, '#ff6a2a', 9, .14, .5, -.2); burst(cintura, 14, '#ffffff', 7, .1, .3, 0);
  burst(cintura.clone().add(new V3(0, .6, 0)), 18, '#2b211d', 3.5, .25, 1.0, -.25);
  try { VFXTSB.small(new V3(cintura.x, cintura.y - .6, cintura.z), { scale: 1.1, pal: 'redbird' }); } catch (err) { }
  try { sfx('an_shing', cintura, 1); sfx('an_explosion', cintura, .7); sfx('zap', cintura, .8); } catch (err) { }

  let last = G.time;
  addFx(im, 2.2, (o, k) => {
    const dt = Math.min(.05, G.time - last); last = G.time;
    for (let i = 0; i < N; i++) {
      const p = P[i], vv = V[i];
      vv.y -= (heavy[i] ? 16 : -1.2) * dt; vv.multiplyScalar(heavy[i] ? 1 : Math.pow(.35, dt));
      p.addScaledVector(vv, dt);
      const gy = groundAt(p.x, p.z, p.y + .5) + S[i] * .5;
      if (p.y < gy) { p.y = gy; vv.y *= -.25; vv.x *= .5; vv.z *= .5; W[i].multiplyScalar(.5); }
      const kk = clamp(k * (heavy[i] ? 1 : 1.4), 0, 1);
      // al rojo vivo -> brasa -> carbón -> se deshace
      if (kk < .12) c.set('#fff2c2'); else if (kk < .35) c.set('#ff7a2a').lerp(new THREE.Color('#2a1a14'), (kk - .12) / .23); else c.set('#241612');
      if (heavy[i] && kk > .35 && (i % 4 === 0)) c.set('#ff5a1f').lerp(new THREE.Color('#241612'), clamp((kk - .35) * 1.6, 0, 1));   // algunas brasas siguen encendidas
      const sc = S[i] * (kk < .7 ? 1 : 1 - (kk - .7) / .3);
      e.set(W[i].x * k, W[i].y * k, W[i].z * k); q.setFromEuler(e);
      M.compose(p, q, new V3(sc, sc, sc)); o.setMatrixAt(i, M); o.setColorAt(i, c);
      if (heavy[i] && Math.random() < dt * 2.5) emit(p.x, p.y, p.z, rand(-.2, .2), rand(.6, 1.4), rand(-.2, .2), '#3a2e2a', rand(.1, .18), rand(.4, .8), -.1, 1);
    }
    o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true;
  }, () => { im.material.dispose(); im.dispose && im.dispose(); });

  // el corte de la cintura queda al rojo vivo y echa humo (sigue a las piernas cuando caen)
  const tapa = new THREE.Mesh(_rbCorteGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  tapa.scale.set(8.3 * PX, .7 * PX, 4.3 * PX); tapa.position.copy(m.torso.position); tapa.position.y += .35 * PX;
  const tw = new V3(); let last2 = G.time;
  addFx(tapa, 3.3, (o, k) => {
    const dt = Math.min(.05, G.time - last2); last2 = G.time;
    if (!v.model || v.model !== m) { o.visible = false; return; }
    o.material.color.set(k < .08 ? '#ffffff' : k < .5 ? '#ff8a3a' : '#ff3a14').lerp(new THREE.Color('#3a0d08'), clamp((k - .5) * 2, 0, 1));
    o.getWorldPosition(tw);
    if (Math.random() < dt * 22 * (1 - k)) emit(tw.x + rand(-.2, .2), tw.y + .05, tw.z + rand(-.12, .12), rand(-.4, .4), rand(.8, 2.2), rand(-.4, .4), Math.random() < .55 ? '#ff6a2a' : '#ffd27a', rand(.05, .09), rand(.3, .6), -.4, 1.5);
    if (Math.random() < dt * 9) emit(tw.x + rand(-.15, .15), tw.y + .1, tw.z + rand(-.1, .1), rand(-.2, .2), rand(.7, 1.3), rand(-.2, .2), '#40342f', rand(.18, .3), rand(.8, 1.4), -.12, 1.1);
  }, () => { tapa.material.dispose(); if (v.alive && v.model === m) m.torso.visible = true; }, m.inner);   // si sobrevivió (modo dios), vuelve entero
  return true;
}

/* ---------- Surco ardiente ----------
   Por donde el rayo toca el piso queda una línea de brasas (2,6 s): quien la pisa se quema. */
function rbSurco(f, p, col = RB_COL) {
  const gy = groundAt(p.x, p.z, p.y + .6);
  const t = new THREE.Mesh(_rbCorteGeo, new THREE.MeshBasicMaterial({ color: 0xff6a2a, transparent: true, opacity: .95, depthWrite: false, toneMapped: false }));
  const sz = rand(.55, .8); t.position.set(p.x, gy + .025, p.z); t.rotation.y = rand(0, TAU); t.scale.set(sz, .04, sz);
  let last = G.time, tick = 0;
  addFx(t, 2.6, (o, k) => {
    const dt = Math.min(.05, G.time - last); last = G.time;
    o.material.color.set(k < .1 ? '#fff0c0' : '#ff6a2a').lerp(new THREE.Color('#3a0d08'), clamp((k - .3) / .7, 0, 1));
    o.material.opacity = k < .75 ? .95 : .95 * (1 - (k - .75) / .25);
    if (Math.random() < dt * 4 * (1 - k)) emit(o.position.x + rand(-.25, .25), gy + .1, o.position.z + rand(-.25, .25), rand(-.2, .2), rand(.8, 1.8), rand(-.2, .2), Math.random() < .5 ? '#ff6a2a' : '#ffd27a', rand(.05, .09), rand(.3, .6), -.4, 1.5);
    tick -= dt;
    if (f.remote || tick > 0 || k > .85) return;
    tick = .5;
    for (const g of enemiesOf(f)) {
      if (!g.alive || g.iframes > 0 || Math.abs(g.pos.y - gy) > .5) continue;
      if (Math.hypot(g.pos.x - o.position.x, g.pos.z - o.position.z) < sz * .5 + .45) {
        applyHit(f, g, { dmg: 1.2, stun: .12, kb: 0, up: 0, dir: fwd(f.yaw), color: '#ff6a2a', hitstop: 0, shake: .05 });
        rbQuemar(g, 1);
      }
    }
  });
}

/* ---------- Remate con corte (para las habilidades del despertar) ----------
   Si el rival tiene poca vida (base + 4 por quemadura) lo parte en dos y lo mata; avisa a los demás jugadores con 'rbcut'.
   La acción que lo llama debe tener onNet: ev => rbNetCorte(ev). */
function rbRematar(f, g, dir, base = 18, opt = {}) {
  if (f.remote || !g || !g.alive || g.isBoss || g.iframes > 0 || g.hp > rbUmbralRemate(g, base)) return false;
  if (g.blocking && !opt.gb) return false;
  rbCorteMitad(g, dir, RB_COL, opt);
  applyHit(f, g, { dmg: Math.max(25, g.hp * 3), kb: 0, up: 0, ragdoll: 0, guardBreak: true, noRC: true, otg: true, dir, color: RB_COL, hitstop: .1, shake: .5, sound: 'm1_4' });
  sendActionNet(f, { m: 'rbcut', v: netFighterId(g), dx: r2(dir.x), dz: r2(dir.z), p: opt.pie === false ? 0 : 1 });
  return true;
}
function rbNetCorte(ev) {
  if (!ev || ev.m !== 'rbcut') return;
  const g = fighterByNetId(ev.v);
  if (g) rbCorteMitad(g, new V3(+ev.dx || 0, 0, +ev.dz || 1), RB_COL, { pie: ev.p !== 0 });
}
