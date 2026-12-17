// ============================================================================
// js/combate/elrandi_fx.js
// Invocaciones, efectos y cinemática 3D de ElRandi y Capitán Perú:
// - Palomas (jlPigeon), marca Picoteado (addPico / picoMul)
// - Cuyes explosivos (randiCuy), Cóndor (randiCondorFly), Perros (randiDog), Tinku (randiTinku)
// - Transformación a Capitán Perú (morphFighter), Adaptación tipo Mahoraga (adaptMul, updateCapitan, capHud, capEnd)
// - Expansión de Dominio 3D con animales del Perú y ruptura de cristal (DOM_ANIMALS, domShatter, randiDomainFx, randiSummon, randiRelease)
// ============================================================================
window.CF_COMBATE = window.CF_COMBATE || {};

CF_COMBATE.crearElRandiFx = function (dep) {
  const {
    THREE, V3, TAU, $,
    scene, camera, rand, clamp, fwd, rightOf, groundAt, dist2d,
    addFx, emit, burst, ringAt, glowMat, warnCircle, lightColumn, impactStar,
    cineGrade, screenFlash, shakeFrom,
    makeSkinCanvas, buildModel, disposeModel,
    headPortrait, popText, showBanner, sfx,
  } = dep;

  // Helpers tardíos (se resuelven al momento de ejecutarse porque se declaran más abajo en game.js)
  const clampArena = (p, m) => dep.clampArena(p, m);
  const copyCanvas = c => dep.copyCanvas(c);
  const setupFace = (f, c, p) => dep.setupFace(f, c, p);
  const chestOf = f => dep.chestOf(f);
  const enemiesOf = f => dep.enemiesOf(f);
  const ndt = () => dep.ndt();
  const later = (t, fn) => dep.later(t, fn);
  const trackSkillObj = (f, t, fn) => dep.trackSkillObj(f, t, fn);
  const applyHit = (a, b, o) => dep.applyHit(a, b, o);
  const hitArea = (a, c, r, o) => dep.hitArea(a, c, r, o);
  const explode = (a, c, r, o) => dep.explode(a, c, r, o);
  const kill = (v, k) => dep.kill(v, k);
  const startAction = (f, a) => dep.startAction(f, a);
  const endAction = f => dep.endAction(f);
  const runChore = (f, tg, D) => dep.runChore(f, tg, D);
  const aiParams = l => dep.aiParams(l);
  const buildSkillBar = f => dep.buildSkillBar(f);

  const PIG_MATS = {};
  const dxz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  // Paloma perseguidora de ElRandi
  function jlPigeon(f, i, o) {
    const mat = c => PIG_MATS[c] || (PIG_MATS[c] = new THREE.MeshLambertMaterial({ color: c })), g = new THREE.Group();
    const part = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); g.add(m); return m; };
    part(.34, .24, .55, '#98a2ad', 0, 0, 0);
    part(.2, .2, .2, '#7f8a96', 0, .1, .34);
    part(.06, .05, .12, '#f0a830', 0, .08, .46);
    part(.24, .1, .2, '#6f56a6', 0, .12, .18);
    const wing = sg => {
      const w = new THREE.Group(), a = new THREE.Mesh(new THREE.BoxGeometry(.55, .05, .32), mat('#b4bcc6'));
      a.position.x = sg * .28; w.add(a); w.position.set(sg * .15, .08, 0); g.add(w); return w;
    };
    const wl = wing(-1), wr = wing(1);
    const a0 = rand(0, TAU), pos = new V3(f.pos.x + Math.cos(a0) * 1.1, f.pos.y + 1.8 + rand(0, .8), f.pos.z + Math.sin(a0) * 1.1);
    g.position.copy(pos); scene.add(g);
    const nd = ndt(); let life = 0, dir = fwd(f.yaw), done = false, untrack = () => {};
    dir = new V3(dir.x, .15, dir.z).normalize();
    const end = () => { if (done) return; done = true; untrack(); g.traverse(q => { if (q.isMesh && q.geometry) q.geometry.dispose(); }); scene.remove(g); };
    untrack = trackSkillObj(f, 3.5, end);
    const tick = () => {
      if (done) return;
      const dt = nd(); life += dt;
      let best = null, bd = 1e9;
      for (const t of enemiesOf(f)) { const d = chestOf(t).distanceTo(pos); if (d < 22 && d < bd) { bd = d; best = t; } }
      if (best) dir.lerp(chestOf(best).sub(pos).normalize(), Math.min(1, (life < .2 ? 2 : o.fast ? 14 : 9) * dt)).normalize();
      pos.addScaledVector(dir, (o.fast ? 25 : 17) * dt);
      pos.y += Math.sin(life * 14 + i) * .02;
      g.position.copy(pos); g.lookAt(pos.clone().add(dir));
      const fl = Math.sin(life * 40) * .7; wl.rotation.z = fl; wr.rotation.z = -fl;
      if (best && chestOf(best).distanceTo(pos) < 1) {
        if (applyHit(f, best, { dmg: o.dmg || 2.8, stun: .3, kb: 3, up: 1, color: '#cfd6df' }) && o.marks) addPico(f, best, o.marks);
        burst(pos.clone(), 10, '#e8ecf0', 5, .12, .4, 0);
        popText(chestOf(best), ['¡Plaf!', '¡Currrr!', '¡Picotazo!'][i % 3], '#e8ecf0', 16);
        sfx('hit', pos, .5);
        end(); return;
      }
      if (life > 2.6 || groundAt(pos.x, pos.z) > pos.y) { burst(pos.clone(), 5, '#e8ecf0', 4, .1, .3, 0); end(); return; }
      if (dep.G.state === 'play') later(0, tick); else end();
    };
    later(0, tick);
  }

  // Cambia el personaje de un peleador sin crear otro (la invocación: ElRandi <-> Capitán Perú)
  function morphFighter(f, key) {
    const ch = dep.CHARS[key]; if (!ch) return;
    const skin = ch.skinCanvas || makeSkinCanvas(Object.assign({}, ch.skin)), faceC = copyCanvas(skin);
    if (f.wheel) { scene.remove(f.wheel.mesh); f.wheel.mesh.geometry.dispose(); f.wheel.mat.dispose(); f.wheel.tex.dispose(); f.wheel = null; }
    try { disposeModel(f.model); } catch (e) { }
    f.model = buildModel(faceC, !!ch.slim, scene); f.ch = ch; f.skin = skin; setupFace(f, faceC, true); f.anim = new dep.Animator(f.model);
    f.model.root.visible = true;
    if (f.plate) f.plate.querySelector('span').style.color = ch.color;
    if (f.isPlayer) { buildSkillBar(f); $('hud').style.setProperty('--c', ch.color); headPortrait(f.skin, $('hface')); }
  }

  // Adaptación tipo Mahoraga de Capitán Perú
  function adaptMul(t, att) {
    if (!t.ch.adapt) return 1;
    const key = att.peer || att.name, A = t.adapt || (t.adapt = {}), e = A[key] || (A[key] = { hits: 0, lvl: 0 });
    e.hits++;
    if (t.capDef > 0) {
      t.capDef = 0; e.lvl = Math.min(3, e.lvl + 1); t.hp = Math.min(t.maxHp, t.hp + 15);
      popText(chestOf(t), '¡ADAPTADO! +15', '#ffd23f', 24); t.wheelPulse = 1; sfx('counter', t.pos);
    } else if (e.hits % 4 === 0 && e.lvl < 3) {
      e.lvl++; popText(chestOf(t), 'Adaptación ' + e.lvl, '#ffd23f', 18); t.wheelPulse = 1;
    }
    t.adaptLvl = Math.max(t.adaptLvl || 0, e.lvl);
    return 1 - [0, .25, .45, .6][e.lvl];
  }

  function capHud(f) {
    let h = document.getElementById('caphud');
    if (!h) {
      h = document.createElement('div'); h.id = 'caphud';
      h.style.cssText = 'position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:31;pointer-events:none;text-align:center;font:700 18px "Chakra Petch",sans-serif;color:#fff;text-shadow:0 2px 6px #000a;display:none';
      h.innerHTML = '<div id="caphudt"></div><div style="width:260px;height:10px;background:#0008;border:2px solid #ffd23f;margin:4px auto 0"><i id="caphudb" style="display:block;height:100%;background:linear-gradient(90deg,#d6222c,#ffd23f)"></i></div>';
      document.body.appendChild(h);
    }
    const on = f && f.isPlayer && f.capRandi && f.capT > 0;
    h.style.display = on ? 'block' : 'none';
    if (on) {
      document.getElementById('caphudt').textContent = 'CAPITÁN PERÚ · ' + f.capT.toFixed(1) + ' s';
      document.getElementById('caphudb').style.width = Math.min(100, f.capT / 45 * 100) + '%';
    }
  }

  function updateCapitan(f, m, dt, T) {
    if (f.isPlayer) capHud(f);
    if (!f.ch.adapt) {
      if (f.wheel) { scene.remove(f.wheel.mesh); f.wheel.mesh.geometry.dispose(); f.wheel.mat.dispose(); f.wheel.tex.dispose(); f.wheel = null; }
      return;
    }
    let w = f.wheel;
    if (!w) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 128;
      const g = cv.getContext('2d'); g.translate(64, 64); g.strokeStyle = '#ffd23f'; g.fillStyle = '#ffd23f'; g.lineWidth = 7;
      g.beginPath(); g.arc(0, 0, 44, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, 10, 0, TAU); g.fill();
      for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); g.fillRect(-4, -62, 8, 20); g.fillRect(-3, -40, 6, 30); }
      const tex = new THREE.CanvasTexture(cv);
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), mat);
      scene.add(mesh); w = f.wheel = { mesh, mat, tex, a: 0 };
    }
    w.mesh.visible = f.alive;
    w.a += dt * (1.2 + (f.adaptLvl || 0) * 1.6 + (f.capDef > 0 ? 5 : 0) + (f.wheelPulse || 0) * 8);
    f.wheelPulse = Math.max(0, (f.wheelPulse || 0) - dt * 2);
    w.mesh.position.set(f.pos.x, f.pos.y + 3.05, f.pos.z);
    w.mesh.quaternion.copy(camera.quaternion);
    w.mesh.rotateZ(w.a);
    const sc = 1 + (f.wheelPulse || 0) * .5 + (f.capDef > 0 ? .15 : 0);
    w.mesh.scale.setScalar(sc);
    w.mat.color.setHex(f.capDef > 0 ? 0xffffff : 0xffe58a);
  }

  // Capitán Perú cae (se acabó su tiempo o lo derrotaron): ElRandi vuelve un instante y cae con él
  const capEnd = f => {
    const rs = f.capRandi; if (!rs) return;
    if (f.domeBreak) f.domeBreak();
    burst(chestOf(f), 44, '#e63946', 12, .26, .8, .3);
    ringAt(new V3(f.pos.x, f.pos.y + .1, f.pos.z), '#e63946', 6, .6);
    popText(chestOf(f), 'Capitán Perú cae…', '#ffb3b8', 24);
    sfx('ko', f.pos);
    morphFighter(f, rs.key);
    f.maxHp = rs.maxHp; f.cd = [0, 0, 0, 0]; f.awak = 0; f.capT = 0; f.capRandi = null; f.adapt = null; f.adaptLvl = 0; f.capDef = 0;
    if (f.isPlayer) showBanner('CAPITÁN PERÚ CAE', '#d6222c', 'ElRandi cae con él: reapareces');
    kill(f, f);
  };

  // Picoteado: marca de las palomas (hasta ×3, 7 s). Cada marca sube un 12% el daño; los cuyes la gastan.
  function addPico(att, t, n) {
    if (!t || !t.alive) return;
    const q = t.pico && t.pico.t > 0 ? t.pico : (t.pico = { n: 0, t: 0 });
    q.n = Math.min(3, q.n + n); q.t = 7;
    popText(chestOf(t), 'PICOTEADO ×' + q.n, '#e6ecf2', 15 + q.n * 2);
    burst(chestOf(t), 8, '#e8ecf0', 5, .12, .4, .2);
  }
  const picoMul = (t, att, o) => att.ch && att.ch.id === 'randi' && !(o && o.noPico) && t.pico && t.pico.t > 0 ? 1 + .12 * t.pico.n : 1;

  // Línea dorada en el suelo
  function randiGlyph(p, dur) {
    const g = new THREE.CircleGeometry(.5, 14), m = glowMat('#ffd23f', .8), d = new THREE.Mesh(g, m);
    d.rotation.x = -Math.PI / 2; d.position.set(p.x, p.y + .06, p.z);
    addFx(d, Math.max(.3, dur), (o, k) => {
      m.opacity = .85 * (1 - k * .5) * (.7 + .3 * Math.sin(k * 40));
      o.scale.setScalar(1 + k * .3);
    }, () => { g.dispose(); m.dispose(); });
  }

  // Cuy explosivo teledirigido
  function randiCuy(f, off, o) {
    const g = new THREE.Group(), mt = c => new THREE.MeshLambertMaterial({ color: c });
    const bx = (w, h, d, c, x, y, z) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mt(c)); q.position.set(x, y, z); g.add(q); return q; };
    bx(.3, .26, .5, '#b98552', 0, .2, 0); bx(.22, .22, .22, '#c8955f', 0, .24, .3);
    bx(.07, .1, .05, '#e8b4a0', -.1, .4, .26); bx(.07, .1, .05, '#e8b4a0', .1, .4, .26);
    bx(.1, .06, .06, '#3a2418', 0, .22, .42);
    const dir0 = fwd(f.yaw), c0 = Math.cos(off), s0 = Math.sin(off);
    const dir = new V3(dir0.x * c0 - dir0.z * s0, 0, dir0.x * s0 + dir0.z * c0).normalize();
    const pos = new V3(f.pos.x + dir.x * 1, 0, f.pos.z + dir.z * 1); pos.y = groundAt(pos.x, pos.z);
    scene.add(g);
    const nd = ndt(); let life = 0, done = false, untrack = () => {};
    const end = () => { if (done) return; done = true; untrack(); g.traverse(q => { if (q.isMesh) { q.geometry.dispose(); q.material.dispose(); } }); scene.remove(g); };
    untrack = trackSkillObj(f, 3.0, end);
    const tick = () => {
      if (done) return;
      const dt = nd(); life += dt; let best = null, bd = 14;
      for (const t of enemiesOf(f)) { const d = dxz(t.pos, pos); if (d < bd) { bd = d; best = t; } }
      if (best) { const want = new V3(best.pos.x - pos.x, 0, best.pos.z - pos.z).normalize(); dir.lerp(want, Math.min(1, 3.2 * dt)).normalize(); }
      pos.x += dir.x * 10 * dt; pos.z += dir.z * 10 * dt;
      const gy = groundAt(pos.x, pos.z); pos.y = gy + Math.abs(Math.sin(life * 15)) * .35;
      g.position.copy(pos); g.rotation.y = Math.atan2(dir.x, dir.z);
      if (Math.random() < dt * 25) emit(pos.x, gy + .1, pos.z, rand(-1, 1), rand(0, 1), rand(-1, 1), '#c8955f', .1, .3, 0, 1);
      if ((best && bd < 1.4 && Math.abs(best.pos.y - gy) < 2.2) || life > 1.8) {
        const c = new V3(pos.x, gy + .5, pos.z);
        for (const t of enemiesOf(f)) if (t.pico && t.pico.t > 0 && dxz(t.pos, c) < 2.8) {
          const n = t.pico.n;
          applyHit(f, t, { dmg: 2.8 * n, stun: .2, color: '#e6ecf2', noPico: true });
          t.pico = null; popText(chestOf(t), '¡CUY-BOOM! ×' + n, '#ffd23f', 22);
        }
        explode(f, c, 2.5, { dmg: o.dmg || 4.2, kb: 4, up: 5, stun: .35, color: '#d9a05b', hitstop: .05, shake: .2 });
        burst(c, 16, '#c8955f', 8, .18, .5, .3); burst(c, 8, '#ffd23f', 6, .14, .4, .3); sfx('hit', c, .7);
        end(); return;
      }
      if (dep.G.state === 'play') later(0, tick); else end();
    };
    later(0, tick);
  }

  // Cóndor que baja en picada, levanta rivales y los suelta
  function randiCondorFly(f, dest, o) {
    const g = new THREE.Group(), mt = c => new THREE.MeshLambertMaterial({ color: c });
    const bx = (w, h, d, c, x, y, z, par) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mt(c)); q.position.set(x, y, z); (par || g).add(q); return q; };
    bx(.8, .55, 1.7, '#2a2430', 0, 0, 0); bx(.7, .3, .45, '#f2f0ee', 0, .12, .8);
    bx(.4, .4, .42, '#a33a3a', 0, .22, 1.15); bx(.1, .1, .22, '#f0a830', 0, .15, 1.45); bx(.45, .2, .5, '#2a2430', 0, 0, -1.0);
    const wing = sg => {
      const w = new THREE.Group();
      bx(2.4, .08, 1.2, '#1f1a24', sg * 1.2, 0, 0, w); bx(1.2, .09, .5, '#f2f0ee', sg * 2.0, .02, -.1, w);
      w.position.set(sg * .4, .15, 0); g.add(w); return w;
    };
    const wl = wing(-1), wr = wing(1);
    const F = fwd(f.yaw), land = new V3(dest.x, dest.y + 1.4, dest.z);
    const start = new V3(dest.x - F.x * 18, dest.y + 24, dest.z - F.z * 18);
    g.position.copy(start); warnCircle(dest, 2.8, '#ffd23f', 1.1); sfx('whoosh', dest);
    const nd = ndt(); let t = 0, phase = 0, victims = [], tt = 0, done = false, untrack = () => {};
    const end = () => { if (done) return; done = true; untrack(); g.traverse(q => { if (q.isMesh) { q.geometry.dispose(); q.material.dispose(); } }); scene.remove(g); };
    scene.add(g);
    untrack = trackSkillObj(f, 4.5, end);
    const tick = () => {
      if (done) return;
      const dt = nd(); t += dt; const fl = Math.sin(t * 18) * .6; wl.rotation.z = fl; wr.rotation.z = -fl;
      if (phase === 0) {
        const u = Math.min(1, t / 1.0); g.position.lerpVectors(start, land, u * u); g.lookAt(land);
        if (Math.random() < .6) emit(g.position.x, g.position.y, g.position.z, rand(-1, 1), rand(-1, 1), rand(-1, 1), '#e8ecf0', .12, .4, 0, 1);
        if (u >= 1) {
          phase = 1; tt = 0; sfx('heavy', land); burst(land, 20, '#e8ecf0', 9, .2, .5, .4); ringAt(new V3(dest.x, dest.y + .1, dest.z), '#ffd23f', 4, .4);
          for (const q of enemiesOf(f)) if (dxz(q.pos, dest) < 2.8 && Math.abs(q.pos.y - dest.y) < 2.6 && applyHit(f, q, { dmg: o.dmg || 9, kb: 0, up: 14, ragdoll: 2, rag: 1.2, guardBreak: true, color: '#ffd23f', hitstop: .08, shake: .4 })) {
            victims.push(q); popText(chestOf(q), '¡GARRAS!', '#ffd23f', 24);
          }
        }
      } else if (phase === 1) {
        tt += dt; g.position.y += 9 * dt; g.lookAt(g.position.x + F.x, g.position.y + 4, g.position.z + F.z);
        if (tt > .75) {
          phase = 2; tt = 0;
          for (const q of victims) if (q.alive && !q.remote && q.pos.y > 1.2) { q.vel.set(0, -36, 0); popText(chestOf(q), '¡Suelta!', '#e8ecf0', 20); }
        }
      } else {
        tt += dt; g.position.y += 16 * dt; g.position.x += F.x * 8 * dt; g.position.z += F.z * 8 * dt;
        if (victims.length && tt > .12) {
          for (const q of victims) if (q.alive && !q.remote && q.onGround) {
            q.hp -= 5 * dep.DMG_GLOBAL; q.flashT = .12;
            ringAt(new V3(q.pos.x, q.pos.y + .1, q.pos.z), '#e8ecf0', 3, .4);
            burst(new V3(q.pos.x, q.pos.y + .3, q.pos.z), 18, '#e8ecf0', 9, .2, .5, .5);
            sfx('heavy', q.pos);
            if (q.hp <= 0) kill(q, f);
          }
          victims = [];
        }
        if (tt > 1.0) { end(); return; }
      }
      if (dep.G.state === 'play') later(0, tick); else end();
    };
    later(0, tick);
  }

  // Perros peruanos acompañantes
  function randiDog(f, side, T) {
    const g = new THREE.Group(), mt = c => new THREE.MeshLambertMaterial({ color: c });
    const bx = (w, h, d, c, x, y, z) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mt(c)); q.position.set(x, y, z); g.add(q); return q; };
    const skin = side < 0 ? '#9a8c92' : '#8a7f86';
    bx(.42, .4, 1.0, skin, 0, .62, 0); bx(.38, .36, .42, skin, 0, .8, .62);
    bx(.18, .14, .22, '#6c5a60', 0, .74, .9);
    bx(.1, .34, .1, '#b58f95', -.14, 1.1, .56); bx(.1, .34, .1, '#b58f95', .14, 1.1, .56);
    bx(.09, .09, .35, skin, 0, .78, -.62);
    const legs = [];
    for (const [x, z] of [[-.15, .35], [.15, .35], [-.15, -.35], [.15, -.35]]) legs.push(bx(.11, .46, .11, skin, x, .22, z));
    const pos = new V3(f.pos.x + side * 1.4, f.pos.y, f.pos.z), nd = ndt();
    scene.add(g); burst(new V3(pos.x, pos.y + .6, pos.z), 12, '#c9b0b8', 6, .14, .4, .3);
    let life = 0, bite = .4, done = false, untrack = () => {}; const dir = fwd(f.yaw).clone();
    const end = () => { if (done) return; done = true; untrack(); burst(new V3(pos.x, pos.y + .6, pos.z), 14, '#c9b0b8', 6, .14, .4, .3); g.traverse(q => { if (q.isMesh) { q.geometry.dispose(); q.material.dispose(); } }); scene.remove(g); };
    untrack = trackSkillObj(f, (T || 7) + 1.5, end);
    const tick = () => {
      if (done) return;
      const dt = nd(); life += dt; bite -= dt; let best = null, bd = 40;
      for (const t of enemiesOf(f)) { const d = dxz(t.pos, pos); if (d < bd) { bd = d; best = t; } }
      const goal = best || f;
      const off = best ? rightOf(Math.atan2(best.pos.x - pos.x, best.pos.z - pos.z)).clone().multiplyScalar(side * 1.3 * Math.min(1, bd / 5)) : new V3(side * 1.6, 0, 0);
      const want = new V3(goal.pos.x + off.x - pos.x, 0, goal.pos.z + off.z - pos.z), dd = want.length();
      if (dd > .6) {
        want.normalize(); dir.lerp(want, Math.min(1, 9 * dt)).normalize();
        const sp = best ? (dd > 2 ? 12.5 : 6) : Math.min(12, dd * 4);
        pos.x += dir.x * sp * dt; pos.z += dir.z * sp * dt;
      }
      pos.y = groundAt(pos.x, pos.z); g.position.copy(pos); g.rotation.y = Math.atan2(dir.x, dir.z);
      const sw = Math.sin(life * 22) * .7;
      legs[0].rotation.x = sw; legs[1].rotation.x = -sw; legs[2].rotation.x = -sw; legs[3].rotation.x = sw;
      if (best && bite <= 0 && bd < 1.8 && Math.abs(best.pos.y - pos.y) < 2.2) {
        bite = .9; g.position.y += .25;
        if (hitArea(f, new V3(best.pos.x, best.pos.y + .8, best.pos.z), 1.1, { dmg: 2.2, stun: .25, kb: 3, up: 2, color: '#e6b8b8', hitstop: .03 })) {
          popText(chestOf(best), '¡Grrr!', '#e6b8b8', 16); sfx('hit', pos, .6);
        }
      }
      if (life > T || !f.alive || dep.G.state !== 'play') { end(); return; }
      later(0, tick);
    };
    later(0, tick);
  }

  // Anillo de rocas Tinku (arena cerrada temporal)
  function randiTinku(f) {
    const c = f.pos.clone(), R = 7.5, T = 6.5;
    const trapped = [f, ...enemiesOf(f).filter(t => !t.remote && dist2d(t, f) < R + 3)];
    f.tinku = T; sfx('break', c);
    ringAt(new V3(c.x, c.y + .1, c.z), '#ffd23f', R, .7);
    ringAt(new V3(c.x, c.y + .1, c.z), '#ff7a1a', R * .6, .5);
    dep.G.shake = Math.max(dep.G.shake, .4);
    const grp = new THREE.Group(), geo = new THREE.BoxGeometry(.8, 1.8, .8), mat = new THREE.MeshLambertMaterial({ color: '#8a7a63' }), N = 28, rocks = [];
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU, r = new THREE.Mesh(geo, mat);
      r.position.set(Math.cos(a) * R, .9, Math.sin(a) * R); r.rotation.y = rand(0, TAU); r.scale.y = .01; r.userData.h = rand(.7, 1.15);
      grp.add(r); rocks.push(r);
    }
    grp.position.set(c.x, c.y, c.z);
    addFx(grp, T, (g, k) => {
      const u = k < .08 ? k / .08 : k > .9 ? (1 - k) / .1 : 1;
      for (const r of rocks) { r.scale.y = Math.max(.01, u * r.userData.h); r.position.y = .9 * r.scale.y; }
    }, () => { geo.dispose(); mat.dispose(); });
    const nd = ndt(); let t = 0;
    const tick = () => {
      t += nd();
      for (const q of trapped) {
        if (!q.alive || q.remote) continue;
        const dx = q.pos.x - c.x, dz = q.pos.z - c.z, d = Math.hypot(dx, dz);
        if (d > R - .7) { const k = (R - .7) / d; q.pos.x = c.x + dx * k; q.pos.z = c.z + dz * k; q.vel.x *= .2; q.vel.z *= .2; }
      }
      if (Math.random() < .5) {
        const a = rand(0, TAU);
        emit(c.x + Math.cos(a) * R, c.y + .2, c.z + Math.sin(a) * R, 0, rand(2, 5), 0, '#ffd23f', .14, .6, -.1, 1);
      }
      if (t < T && f.alive && dep.G.state === 'play') later(0, tick); else f.tinku = 0;
    };
    later(0, tick);
  }

  // ===== Expansión de dominio de ElRandi (cinemática 3D) =====
  const bxg = parts => {
    const g = new THREE.Group();
    for (const [w, h, d, c, x, y, z] of parts) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: c }));
      m.position.set(x, y, z); g.add(m);
    }
    return g;
  };
  const DOM_ANIMALS = [
    () => bxg([[.9, 1, 1.8, '#efe3c8', 0, 1.5, 0], [.35, 1.3, .35, '#efe3c8', 0, 2.5, .8], [.45, .5, .7, '#efe3c8', 0, 3.3, 1], [.12, .3, .12, '#efe3c8', -.15, 3.65, .85], [.12, .3, .12, '#efe3c8', .15, 3.65, .85], [.25, 1.1, .25, '#d8c9a6', -.3, .55, .6], [.25, 1.1, .25, '#d8c9a6', .3, .55, .6], [.25, 1.1, .25, '#d8c9a6', -.3, .55, -.6], [.25, 1.1, .25, '#d8c9a6', .3, .55, -.6], [.2, .3, .4, '#d8c9a6', 0, 1.9, -1]]),
    () => bxg([[.9, .7, 2, '#25202c', 0, 1.2, 0], [.8, .35, .5, '#f2f0ee', 0, 1.4, .9], [.5, .5, .5, '#b33a3a', 0, 1.55, 1.3], [.12, .12, .28, '#f0a830', 0, 1.45, 1.65], [3.4, .1, 1.4, '#1f1a24', -2.2, 1.3, 0], [3.4, .1, 1.4, '#1f1a24', 2.2, 1.3, 0], [1.5, .11, .6, '#f2f0ee', -3.6, 1.32, -.1], [1.5, .11, .6, '#f2f0ee', 3.6, 1.32, -.1]]),
    () => bxg([[1.4, 1.1, 2.2, '#b98552', 0, .8, 0], [1, .9, .9, '#c8955f', 0, 1, 1.3], [.2, .35, .12, '#e8b4a0', -.3, 1.6, 1.2], [.2, .35, .12, '#e8b4a0', .3, 1.6, 1.2], [.4, .25, .2, '#3a2418', 0, .9, 1.8], [.8, .8, .8, '#f2e6d6', 0, 1, -.3]]),
    () => bxg([[.8, .8, 2, '#9a8c92', 0, 1.5, 0], [.7, .7, .8, '#9a8c92', 0, 1.8, 1.3], [.3, .25, .4, '#6c5a60', 0, 1.65, 1.8], [.2, .7, .2, '#b58f95', -.25, 2.4, 1.15], [.2, .7, .2, '#b58f95', .25, 2.4, 1.15], [.2, 1.2, .2, '#9a8c92', -.25, .6, .7], [.2, 1.2, .2, '#9a8c92', .25, .6, .7], [.2, 1.2, .2, '#9a8c92', -.25, .6, -.7], [.2, 1.2, .2, '#9a8c92', .25, .6, -.7], [.15, .15, .8, '#9a8c92', 0, 1.7, -1.3]]),
    () => bxg([[.9, .9, 2.4, '#e0a830', 0, 1.3, 0], [.8, .8, .8, '#e0a830', 0, 1.6, 1.5], [.2, .2, .2, '#e0a830', -.3, 2.1, 1.5], [.2, .2, .2, '#e0a830', .3, 2.1, 1.5], [.25, 1, .25, '#d09a28', -.3, .5, .8], [.25, 1, .25, '#d09a28', .3, .5, .8], [.25, 1, .25, '#d09a28', -.3, .5, -.8], [.25, 1, .25, '#d09a28', .3, .5, -.8], [.2, .2, 1.4, '#e0a830', 0, 1.5, -1.9], [.2, .2, .2, '#1a1208', -.3, 1.8, .3], [.2, .2, .2, '#1a1208', .3, 1.6, -.4], [.2, .2, .2, '#1a1208', 0, 1.8, -.7]]),
    () => bxg([[.8, .8, 1.4, '#ff8fb1', 0, 2.2, 0], [.2, 1.8, .2, '#ff8fb1', 0, 3.1, .7], [.4, .35, .6, '#ff6f9a', 0, 4.1, .9], [.15, .15, .3, '#222222', 0, 4, 1.3], [.1, 2, .1, '#ff7da4', -.2, 1, 0], [.1, 2, .1, '#ff7da4', .2, 1, 0], [.3, .12, .5, '#ff7da4', -.2, .05, .2], [.3, .12, .5, '#ff7da4', .2, .05, .2]]),
    () => bxg([[1.1, 1.7, .8, '#1c2230', 0, 1.3, 0], [.8, 1.3, .1, '#f4f4f4', 0, 1.2, .42], [.7, .7, .7, '#1c2230', 0, 2.5, .1], [.2, .12, .3, '#f0a830', 0, 2.45, .6], [.15, 1, .6, '#1c2230', -.65, 1.4, 0], [.15, 1, .6, '#1c2230', .65, 1.4, 0], [.3, .1, .5, '#f0a830', -.25, .05, .2], [.3, .1, .5, '#f0a830', .25, .05, .2]]),
    () => bxg([[.9, 1.2, .7, '#5a3a22', 0, 1.6, 0], [.7, .7, .7, '#5a3a22', 0, 2.6, .1], [.5, .4, .3, '#d9b48c', 0, 2.5, .5], [.2, 1.1, .2, '#5a3a22', -.65, 1.5, 0], [.2, 1.1, .2, '#5a3a22', .65, 1.5, 0], [.25, .9, .25, '#5a3a22', -.25, .45, 0], [.25, .9, .25, '#5a3a22', .25, .45, 0], [.15, .15, 1.4, '#5a3a22', 0, 1.1, -.9]]),
  ];

  function domFloorTex() {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d', { willReadFrequently: true }); g.translate(256, 256); g.lineCap = 'round'; g.shadowColor = '#d6222c'; g.shadowBlur = 16;
    g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 170, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, 36, 0, TAU); g.stroke();
    g.strokeStyle = '#d6222c'; g.lineWidth = 5;
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 36, Math.sin(a) * 36); g.lineTo(Math.cos(a) * 170, Math.sin(a) * 170); g.stroke(); }
    return new THREE.CanvasTexture(c);
  }

  function domFlagTex() {
    const c = document.createElement('canvas'); c.width = 384; c.height = 256;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#d91023'; g.fillRect(0, 0, 128, 256); g.fillRect(256, 0, 128, 256);
    g.fillStyle = '#ffffff'; g.fillRect(128, 0, 128, 256);
    g.fillStyle = '#2e7d32'; g.beginPath(); g.arc(192, 128, 34, 0, TAU); g.fill();
    g.fillStyle = '#e9c13a'; g.beginPath(); g.arc(192, 128, 16, 0, TAU); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.strokeRect(3, 3, 378, 250);
    return new THREE.CanvasTexture(c);
  }

  const DOM_SHARD_GEO = new THREE.CircleGeometry(1, 3);
  const _domM4 = new THREE.Matrix4(), _domE = new THREE.Euler(), _domQ = new THREE.Quaternion(), _domP = new THREE.Vector3(), _domS = new THREE.Vector3(), _domC = new THREE.Color();

  function domShatter(c, R) {
    sfx('break', c); sfx('heavy', c); dep.G.shake = Math.max(dep.G.shake, .8);
    ringAt(new V3(c.x, c.y + .1, c.z), '#cfd8ff', R, .7);
    burst(new V3(c.x, c.y + 1, c.z), 40, '#cfd8ff', 12, .25, .8, .5);
    const N = 90;
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide, depthWrite: false });
    const im = new THREE.InstancedMesh(DOM_SHARD_GEO, mat, N);
    im.frustumCulled = false;
    const shards = new Array(N);
    for (let i = 0; i < N; i++) {
      const a = rand(0, TAU), el = rand(.04, 1.35), ce = Math.cos(el);
      const dx = Math.cos(a) * ce, dy = Math.sin(el), dz = Math.sin(a) * ce;
      shards[i] = { x0: c.x + dx * R, y0: c.y + dy * R, z0: c.z + dz * R, dx, dy, dz, sp: rand(2, 7), sc: rand(.5, 1.5), rx: rand(0, TAU), ry: rand(0, TAU), rz: rand(0, TAU), sx: rand(-6, 6), sy: rand(-6, 6) };
      im.setColorAt(i, _domC.set(i % 3 ? '#cfd8ff' : '#0b0b14'));
    }
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    addFx(im, 1.7, (o, k) => {
      const tt = k * 1.7;
      for (let i = 0; i < N; i++) {
        const sh = shards[i];
        sh.rx += sh.sx * .016; sh.ry += sh.sy * .016;
        _domE.set(sh.rx, sh.ry, sh.rz); _domQ.setFromEuler(_domE);
        _domP.set(sh.x0 + sh.dx * sh.sp * tt, Math.max(c.y + .05, sh.y0 + sh.dy * sh.sp * tt - 9 * tt * tt), sh.z0 + sh.dz * sh.sp * tt);
        _domS.setScalar(sh.sc);
        _domM4.compose(_domP, _domQ, _domS);
        o.setMatrixAt(i, _domM4);
      }
      o.instanceMatrix.needsUpdate = true;
      mat.opacity = 1 - k * k;
    }, () => { mat.dispose(); });
  }

  let DOMX = null;
  function randiDomainFx(st, kind) {
    if (kind === 'close') {
      if (!DOMX) return;
      const x = DOMX; DOMX = null; x.g.visible = false;
      domShatter(x.c, 15); cineGrade(false); screenFlash(.7);
      return;
    }
    const f = st.f, tg = st.tg, F = fwd(st.yaw);
    const C = new V3(st.origin.x + F.x * 1.6, st.origin.y, st.origin.z + F.z * 1.6);
    const T = st.D.dur - st.t, g = new THREE.Group(), geos = [], mats = [];
    g.position.copy(C); cineGrade(true, f); sfx('ult', C);
    const mk = (geo, mat) => { geos.push(geo); mats.push(mat); return new THREE.Mesh(geo, mat); };
    const dome = mk(new THREE.SphereGeometry(17, 32, 20), new THREE.MeshBasicMaterial({ color: 0x020206, side: THREE.BackSide, fog: false }));
    g.add(dome);
    const ftex = domFloorTex(), disc = mk(new THREE.CircleGeometry(12, 48), new THREE.MeshBasicMaterial({ map: ftex, transparent: true, depthWrite: false, opacity: 0 }));
    disc.rotation.x = -Math.PI / 2; disc.position.y = .07; g.add(disc); mats.push(ftex);
    const N = 300, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const a = rand(0, TAU), z = rand(-.2, 1), q = Math.sqrt(1 - z * z); pos[i * 3] = Math.cos(a) * q * 16.2; pos[i * 3 + 1] = z * 16.2; pos[i * 3 + 2] = Math.sin(a) * q * 16.2; }
    const stG = new THREE.BufferGeometry(); stG.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const stM = new THREE.PointsMaterial({ color: 0xffffff, size: .3, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
    geos.push(stG); mats.push(stM); g.add(new THREE.Points(stG, stM));
    const animals = DOM_ANIMALS.map(fn => { const a = fn(); a.visible = false; g.add(a); return a; });
    const ftx = domFlagTex(), flagM = new THREE.MeshBasicMaterial({ map: ftx, side: THREE.DoubleSide, transparent: true, fog: false });
    const flag = mk(new THREE.PlaneGeometry(6, 4), flagM); flag.position.y = 7; flag.visible = false; g.add(flag); mats.push(ftx);
    const glow = mk(new THREE.CircleGeometry(5.2, 28), new THREE.MeshBasicMaterial({ color: 0xff2a3a, transparent: true, opacity: .35, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    glow.position.y = 7; glow.visible = false; g.add(glow);
    const ob = u => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
    DOMX = { g, c: C };
    addFx(g, T + .4, (o, k) => {
      const t = k * (T + .4), pr = clamp(t / Math.max(1, T - 1.2), 0, 1), Rr = 11 - 5.8 * pr * pr * (3 - 2 * pr);
      disc.scale.setScalar(Rr / 8); disc.material.opacity = clamp(t / .8, 0, 1); stM.opacity = .5 + .5 * Math.sin(t * 6);
      animals.forEach((a, i) => {
        const u = clamp((t - (.6 + i * .45)) / .5, 0, 1), ang = i / 8 * TAU;
        a.visible = u > 0; a.position.set(Math.cos(ang) * Rr, Math.sin(t * 2 + i) * .18, Math.sin(ang) * Rr);
        a.rotation.y = Math.atan2(-a.position.x, -a.position.z); a.scale.setScalar(Math.max(.01, ob(u)));
      });
      const uf = clamp((t - 4) / .7, 0, 1);
      flag.visible = glow.visible = uf > 0;
      flag.scale.setScalar(Math.max(.01, ob(uf)) * (1 + .03 * Math.sin(t * 5)));
      glow.scale.setScalar(Math.max(.01, uf) * (1 + .1 * Math.sin(t * 4)));
      flag.quaternion.copy(camera.quaternion); glow.quaternion.copy(camera.quaternion);
      for (const q of dep.G.fighters) {
        if (q === f || q === tg || q.remote || !q.alive) continue;
        const dx = q.pos.x - C.x, dz = q.pos.z - C.z, d = Math.hypot(dx, dz) || .01;
        if (d < 18) { q.frozen = Math.max(q.frozen, .3); if (d < 15.8) { const kk = 15.8 / d; q.pos.x = C.x + dx * kk; q.pos.z = C.z + dz * kk; } }
      }
    }, () => { geos.forEach(x => x.dispose()); mats.forEach(x => x.dispose()); if (DOMX && DOMX.g === g) { DOMX = null; cineGrade(false); } });
  }

  function randiSummon(f, tg) {
    const D = dep.CHORE.randiDomain;
    if (tg && tg.alive) { runChore(f, tg, D); later(D.dur + .12, () => randiRelease(f)); }
    else { f.iframes = Math.max(f.iframes, 1); later(.3, () => randiRelease(f)); }
  }

  function randiRelease(f) {
    if (dep.G.state !== 'play' || !f.alive) return;
    const F = fwd(f.yaw), P = new V3(f.pos.x - F.x * 3.4, f.pos.y, f.pos.z - F.z * 3.4); clampArena(P, 2);
    f.iframes = Math.max(f.iframes, 3);
    startAction(f, { name: 'randiSummon', dur: 2.2, noControl: true, armor: true, speedMul: 0, aim: false, anim: [[0, 'castUp', 600], [.7, 'vpose', 1200]] });
    popText(chestOf(f), 'Gran General del Perú…', '#ffb3b8', 22);
    const ring = new THREE.Mesh(new THREE.CircleGeometry(3.6, 36), new THREE.MeshBasicMaterial({ color: 0x0a0a10, transparent: true, opacity: .75, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(P.x, groundAt(P.x, P.z) + .06, P.z);
    addFx(ring, 2.0, (o, k) => { o.scale.setScalar(Math.min(1, k * 6)); o.material.opacity = .75 * (k > .8 ? (1 - k) / .2 : 1); });
    let cap = null;
    later(.1, () => {
      if (dep.G.state !== 'play') return;
      cap = new dep.Fighter({ name: 'Capitán Perú', ch: dep.CHARS.capitan, lvlVar: 0 });
      cap.dummy = 'cap'; cap.iframes = 1e9; cap.flourT = 1e9; cap.ai.P = aiParams(1);
      cap.pos.set(P.x, groundAt(P.x, P.z), P.z); cap.yaw = cap.prevYaw = Math.atan2(f.pos.x - P.x, f.pos.z - P.z); dep.G.fighters.push(cap);
      lightColumn(P, '#e63946', 18); ringAt(new V3(P.x, P.y + .1, P.z), '#ffffff', 6, .6); burst(new V3(P.x, P.y + 1, P.z), 40, '#e63946', 10, .22, .7, .3); shakeFrom(P, .5); sfx('boom', P);
      popText(new V3(P.x, P.y + 2.6, P.z), '¡CAPITÁN PERÚ!', '#ffffff', 30);
    });
    later(.65, () => {
      if (!cap || dep.G.state !== 'play') return;
      startAction(cap, { name: 'capKick', dur: .7, speedMul: 0, anim: [[0, 'kickRush', 600], [.15, 'kick', 700]] });
      later(.18, () => {
        if (!cap) return;
        const d = new V3(f.pos.x - cap.pos.x, 0, f.pos.z - cap.pos.z).normalize();
        burst(chestOf(f), 24, '#e63946', 10, .22, .5, .4); impactStar(chestOf(f), '#ffffff', 3, .3); shakeFrom(f.pos, .6); sfx('heavy', f.pos);
        popText(chestOf(cap), '¡Patada Peruana!', '#ffffff', 26);
        if (!f.remote) { f.vel.set(d.x * 17, 8, d.z * 17); f.onGround = false; f.ragdoll = Math.max(f.ragdoll, .9); f.ragPow = 1.6; }
      });
    });
    later(1.55, () => {
      if (dep.G.state !== 'play') return;
      const at = cap ? cap.pos.clone() : P.clone();
      if (cap) { cap.dispose(); const k = dep.G.fighters.indexOf(cap); if (k >= 0) dep.G.fighters.splice(k, 1); cap = null; }
      if (f.remote || !f.alive) return;
      const key = Object.keys(dep.CHARS).find(k => dep.CHARS[k] === f.ch);
      f.capRandi = { key, hp: f.hp, maxHp: f.maxHp, cd: f.cd.slice() };
      morphFighter(f, 'capitan'); f.maxHp = dep.CHARS.capitan.hp; f.hp = f.maxHp; f.cd = [0, 0, 0, 0]; f.capT = 22; f.adapt = {}; f.adaptLvl = 0; f.capDef = 0;
      if (f.action) endAction(f);
      f.pos.set(at.x, groundAt(at.x, at.z), at.z); f.vel.set(0, 0, 0); f.ragdoll = 0; f.stun = 0; f.iframes = Math.max(f.iframes, .8);
      lightColumn(f.pos, '#e63946', 16); ringAt(new V3(f.pos.x, f.pos.y + .1, f.pos.z), '#e63946', 7, .6); burst(chestOf(f), 40, '#ffffff', 11, .24, .7, .3); sfx('ult', f.pos);
      if (f.isPlayer) showBanner('CAPITÁN PERÚ', '#e63946', 'Golpear y matar suma tiempo · se adapta a los golpes · si se acaba, cae y ElRandi con él');
    });
  }

  return {
    DOM_ANIMALS, dxz,
    jlPigeon, morphFighter, adaptMul, capHud, updateCapitan, capEnd,
    addPico, picoMul, randiGlyph, randiCuy, randiCondorFly, randiDog, randiTinku,
    domShatter, randiDomainFx, randiSummon, randiRelease,
  };
};
