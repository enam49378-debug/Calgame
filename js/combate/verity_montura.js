// ============================================================================
// js/combate/verity_montura.js
// Mecánicas especiales de Seb0lla y Verity:
// - Montura humanoide gigante de Verity (makeGiantVerity, mountUpdate, mountEnd, disposeMount)
// - Control remoto de Verity (sebRemoteCtl)
// - Parry con Verity (sebCounter) y liberación de escudo (sebWallRelease)
// ============================================================================
window.CF_COMBATE = window.CF_COMBATE || {};

CF_COMBATE.crearVerityMontura = function (dep) {
  const {
    THREE, V3, scene, rand, clamp, angLerp, fwd, groundAt,
    addFx, emit, burst, ringAt, shakeFrom, screenFlash, impactFrame, popText, sfx,
  } = dep;

  const clampArena = (p, m) => dep.clampArena(p, m);

  const front = (f, d, y) => dep.front(f, d, y);
  const chestOf = f => dep.chestOf(f);
  const enemiesOf = f => dep.enemiesOf(f);
  const makeVerity = k => dep.makeVerity(k);
  const verityFace = (v, m) => dep.verityFace(v, m);
  const verityBillboard = v => dep.verityBillboard(v);
  const disposeVerity = v => dep.disposeVerity(v);
  const verityGo = (f, to, dur, sc, face) => dep.verityGo(f, to, dur, sc, face);
  const hitArea = (a, c, r, o) => dep.hitArea(a, c, r, o);
  const applyHit = (a, b, o) => dep.applyHit(a, b, o);
  const explode = (a, c, r, o) => dep.explode(a, c, r, o);
  const startAction = (f, a) => dep.startAction(f, a);
  const endAction = f => dep.endAction(f);
  const worldDamage = (c, r, p, d, dest) => dep.worldDamage(c, r, p, d, dest);

  function makeGiantVerity() {
    const g = new THREE.Group(), geos = [], mats = [];
    const box = (w, h, d, c, x, y, z, par, emis) => {
      const ge = new THREE.BoxGeometry(w, h, d);
      const ma = emis ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshLambertMaterial({ color: c });
      geos.push(ge); mats.push(ma);
      const m = new THREE.Mesh(ge, ma); m.position.set(x, y, z); m.castShadow = true; (par || g).add(m); return m;
    };
    const legs = [], arms = [];
    for (const sx of [-1, 1]) {
      const l = new THREE.Group(); l.position.set(sx * .85, 3.6, 0);
      box(.95, 3.6, .95, '#14131a', 0, -1.8, 0, l);
      box(1.15, .5, 1.7, '#0c0b10', 0, -3.65, .35, l);
      box(.97, .2, .97, '#ffd91a', 0, -.9, 0, l, 1);
      g.add(l); legs.push(l);
      const a = new THREE.Group(); a.position.set(sx * 1.85, 6.0, 0);
      box(.75, 3.9, .75, '#14131a', 0, -1.95, 0, a);
      box(.95, .95, .95, '#ffd91a', 0, -4.1, 0, a, 1);
      g.add(a); arms.push(a);
    }
    box(3.0, 2.9, 1.6, '#14131a', 0, 5.0, 0);
    box(.18, 2.6, .06, '#ffd91a', -.7, 5.0, .82, null, 1);
    box(.18, 2.6, .06, '#ffd91a', .7, 5.0, .82, null, 1);
    box(3.2, .4, 1.8, '#0c0b10', 0, 3.7, 0);
    const head = makeVerity('verity'); head.g.scale.setScalar(.02); verityFace(head, 'open'); scene.add(head.g);
    return { g, legs, arms, head, geos, mats };
  }

  // Libera inmediatamente una montura interrumpida para que nunca quede huérfana
  function disposeMount(f) {
    const M = f.mount; if (!M) return; f.mount = null;
    scene.remove(M.g); M.geos.forEach(g => g.dispose()); M.mats.forEach(m => m.dispose()); disposeVerity(M.head);
  }

  function mountStomp(f, M) {
    const F = fwd(M.yaw), c = new V3(M.pos.x + F.x * .8, 1, M.pos.z + F.z * .8);
    hitArea(f, c, 5.2, { dmg: 7.5, kb: 9, up: 8, ragdoll: .6, rag: 1.2, stun: .3, color: '#ffd91a', hitstop: .04 });
    shakeFrom(c, .35); ringAt(new V3(c.x, .15, c.z), '#ffd91a', 5, .3); burst(new V3(c.x, .3, c.z), 8, '#6b5a3e', 7, .25, .6, 1.2, 4); sfx('heavy', c, .8);
    worldDamage(new V3(c.x, 1.2, c.z), 4.4, 1, 10, 1.4);
  }

  function mountPose(M) {
    const sw = Math.sin(M.ph) * .75 * M.mv, bob = Math.abs(Math.sin(M.ph)) * .3 * M.mv;
    M.legs[0].rotation.x = sw; M.legs[1].rotation.x = -sw;
    M.arms[0].rotation.x = -sw * .8 - .15; M.arms[1].rotation.x = sw * .8 - .15;
    M.g.position.set(M.pos.x, M.pos.y + bob, M.pos.z); M.g.rotation.y = M.yaw;
    M.head.g.position.set(M.pos.x, M.pos.y + 7.7 * M.g.scale.y + bob, M.pos.z); verityBillboard(M.head);
  }

  function mountEnd(f) {
    const M = f.mount; if (!M) return; f.mount = null;
    const F = fwd(M.yaw), gy = groundAt(M.pos.x + F.x * 1.4, M.pos.z + F.z * 1.4);
    f.pos.set(M.pos.x + F.x * 1.4, gy, M.pos.z + F.z * 1.4); f.vel.set(0, -2, 0); f.onGround = false; f.iframes = Math.max(f.iframes, .7);
    if (f.action) endAction(f);
    ringAt(new V3(M.pos.x, .1, M.pos.z), '#ffd91a', 7, .6);
    burst(new V3(M.pos.x, 3, M.pos.z), 30, '#ffd91a', 9, .25, .7, .4);
    sfx('boom', M.pos); popText(chestOf(f), '¡Gracias, Verity!', '#ffd91a', 22);
    addFx(M.g, .6, (o, k) => {
      const sc = Math.max(.01, 1 - k);
      o.scale.set(sc, sc, sc);
      M.head.g.scale.setScalar(Math.max(.01, 2.3 * sc));
      M.head.g.position.set(M.pos.x, M.pos.y + 7.7 * sc, M.pos.z);
      verityBillboard(M.head);
    }, () => { M.geos.forEach(x => x.dispose()); M.mats.forEach(x => x.dispose()); disposeVerity(M.head); });
  }

  function mountUpdate(f, c, dt) {
    const M = f.mount; if (!M) return; M.t += dt;
    if (!f.alive || dep.G.state !== 'play') { mountEnd(f); return; }
    const ob = u => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
    if (M.phase === 'morph') {
      const u = clamp(M.t / 1.5, 0, 1), e = Math.max(.02, ob(u));
      M.g.scale.set(e, e, e); M.head.g.scale.setScalar(Math.max(.02, 2.3 * e)); M.mv = 0; mountPose(M);
      if (Math.random() < .6) emit(M.pos.x + rand(-2, 2), .2, M.pos.z + rand(-2, 2), rand(-2, 2), rand(2, 7), rand(-2, 2), Math.random() < .5 ? '#ffd91a' : '#6b5a3e', .2, .7, .6, 2);
      if (M.t > .3 && M.t < .35) screenFlash(.3);
      if (u >= 1) { M.phase = 'climb'; M.t = 0; M.from = f.pos.clone(); M.g.scale.set(1, 1, 1); M.head.g.scale.setScalar(2.3); popText(new V3(M.pos.x, 10.5, M.pos.z), '¡¿Humanoide?!', '#ffd91a', 24); }
      return;
    }
    if (M.phase === 'climb') {
      const u = clamp(M.t / 1.0, 0, 1), e = u * u * (3 - 2 * u), seat = new V3(M.pos.x, 9.05, M.pos.z);
      f.pos.lerpVectors(M.from, seat, e); f.pos.y += Math.sin(Math.PI * u) * 5; f.vel.set(0, 0, 0); f.onGround = true; M.mv = 0; mountPose(M); f.yaw = M.yaw;
      if (u >= 1) { M.phase = 'ride'; M.t = 0; if (f.action && f.action.name === 'sebMount') endAction(f); dep.G.shake = Math.max(dep.G.shake, .6); sfx('heavy', M.pos); ringAt(new V3(M.pos.x, .1, M.pos.z), '#ffd91a', 8, .5); popText(chestOf(f), '¡Arre, Verity!', '#ffd91a', 26); }
      return;
    }
    // Cabalgando: Seb0lla conduce a Verity con el teclado
    M.chargeCd -= dt;
    const moving = c.mx || c.mz;
    if (moving && M.charge <= 0) M.yaw = angLerp(M.yaw, Math.atan2(c.mx, c.mz), Math.min(1, 3.2 * dt));
    if (c.dash && M.chargeCd <= 0 && M.charge <= 0) { M.charge = .9; M.chargeCd = 3.2; popText(chestOf(f), '¡EMBESTIDA!', '#ffd91a', 26); sfx('dash', M.pos); dep.G.shake = Math.max(dep.G.shake, .5); }
    let sp = 0;
    if (M.charge > 0) { M.charge -= dt; sp = 26; } else if (moving) sp = 9.5;
    M.mv += ((sp > 0 ? Math.min(1.6, sp / 9.5) : 0) - M.mv) * Math.min(1, 6 * dt);
    const F = fwd(M.yaw);
    M.pos.x += F.x * sp * dt; M.pos.z += F.z * sp * dt; clampArena(M.pos, 2);
    const gy = groundAt(M.pos.x, M.pos.z); M.pos.y += ((gy < 1.5 ? gy : 0) - M.pos.y) * Math.min(1, 10 * dt);
    M.ph += (sp * .45 + .6) * dt;
    const sg = Math.sign(Math.sin(M.ph)); if (sg !== M.sign && sp > 2) { M.sign = sg; mountStomp(f, M); }
    if (M.charge > 0) { M.chT -= dt; if (M.chT <= 0) { M.chT = .16; hitArea(f, new V3(M.pos.x + F.x * 3, 1.2, M.pos.z + F.z * 3), 6, { dmg: 12, kb: 14, up: 10, ragdoll: 1.1, rag: 1.6, stun: .4, color: '#ffd91a', guardBreak: true, hitstop: .06, shake: .4 }); } }
    if (sp > 3) { M.wdT -= dt; if (M.wdT <= 0) { M.wdT = .32; worldDamage(new V3(M.pos.x + F.x * 3.2, 3.4, M.pos.z + F.z * 3.2), 3.8, 1, 16, 1.3); } }
    if (sp > 3 && Math.random() < .5) emit(M.pos.x + rand(-1.5, 1.5), .2, M.pos.z + rand(-1.5, 1.5), rand(-2, 2), rand(1, 4), rand(-2, 2), '#6b5a3e', .2, .5, .6, 2);
    mountPose(M);
    f.pos.set(M.pos.x, M.pos.y + 9.05 + Math.abs(Math.sin(M.ph)) * .3 * M.mv, M.pos.z); f.vel.set(0, 0, 0); f.onGround = true; f.yaw = M.yaw;
    if (M.t >= M.dur) mountEnd(f);
  }

  function sebRemoteCtl(f, c, dt) {
    const R = f.sebRem; R.t += dt; let mx = c.mx, mz = c.mz, vy = c.jump ? 1 : c.down ? -1 : 0;
    if (!f.isPlayer) {
      const t = f.ai && f.ai.target;
      if (t && t.alive) { const dx = t.pos.x - R.pos.x, dz = t.pos.z - R.pos.z, d = Math.hypot(dx, dz) || 1; mx = dx / d; mz = dz / d; vy = (t.pos.y + 1.2 - R.pos.y) > .5 ? 1 : -1; }
    }
    R.pos.x += mx * 16 * dt; R.pos.z += mz * 16 * dt;
    const gy = groundAt(R.pos.x, R.pos.z); R.pos.y = clamp(R.pos.y + vy * 8 * dt, gy + .7, gy + 7);
    const dx = R.pos.x - f.pos.x, dz = R.pos.z - f.pos.z, dd = Math.hypot(dx, dz);
    if (dd > 22) { R.pos.x = f.pos.x + dx / dd * 22; R.pos.z = f.pos.z + dz / dd * 22; }
    for (const t of enemiesOf(f)) if (chestOf(t).distanceTo(R.pos) < 1.9 && dep.G.time - (R.hit.get(t) || -9) > .5) {
      R.hit.set(t, dep.G.time);
      if (applyHit(f, t, { dmg: R.dmg, kb: 6, up: 4, stun: .25, color: '#ffd91a', hitstop: .04 }) && f.verity) f.verity.angryT = .4;
    }
    emit(R.pos.x, R.pos.y, R.pos.z, rand(-1, 1), rand(0, 1), rand(-1, 1), '#ffd91a', .12, .3, 0, 1);
    if (R.t >= R.dur && f.action && f.action.name === 'sebRemote') endAction(f);
  }

  // Parry de Seb0lla: Verity aparece frente al atacante
  function sebCounter(t, att) {
    endAction(t); t.iframes = Math.max(t.iframes, .6); t.hp = Math.min(t.maxHp, t.hp + 6);
    popText(chestOf(t), '¡TE VI VENIR!', '#ffd91a', 26); sfx('counter', t.pos); impactFrame('#ffd91a', .1);
    if (t.isPlayer || att.isPlayer) dep.G.slowT = .3;
    verityGo(t, () => front(att, 1.6, 1.8), .8, 2, 'open');
    ringAt(new V3(att.pos.x, att.pos.y + .1, att.pos.z), '#ffd91a', 3, .4);
    startAction(t, {
      name: 'sebCounter', dur: .55, noControl: true, speedMul: 0, anim: [[0, 'mega', 600]],
      steps: [{ at: .12, fn: () => applyHit(t, att, { dmg: 8, stun: 1.2, kb: 12, up: 6, color: '#ffd91a', noCounter: true, guardBreak: true, hitstop: .15, shake: .6 }) }],
    });
  }

  function sebWallRelease(f) {
    if (!(f.sebAbs > 0) && !(f.sebShield > 0)) return;
    const ab = f.sebAbs || 0; f.sebShield = 0; f.sebAbs = 0; f.sebShieldT = 0;
    explode(f, chestOf(f), 4.6, { dmg: 3 + ab * .6, kb: 12 + ab * .25, up: 7, ragdoll: .8, color: '#ffd91a', guardBreak: true, hitstop: .08, shake: .4 });
    popText(chestOf(f), '¡Risa!', '#ffd91a', 24);
  }

  return { makeGiantVerity, disposeMount, mountStomp, mountPose, mountEnd, mountUpdate, sebRemoteCtl, sebCounter, sebWallRelease };
};
