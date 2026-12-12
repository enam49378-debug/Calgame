/* Habilidades de Seb0lla y Verity · personaje: sebolla
   Extraídas de js/game.js para mantener el motor desacoplado de personajes individuales. */
(function () {
  const sebClip = n => (bbSet('sebolla') && bbSet('sebolla')[n]) ? n : null;

  // Paquete Sorpresa: caja que cae, tiembla y explota
  CF.mover('sebPackage', function (f, o) {
    const tg = findTarget(f, 22), F = fwd(f.yaw);
    startAction(f, {
      name: 'sebPackage', bbClip: sebClip('habilidad_1_paquete'), dur: .6, speedMul: .25, aim: true,
      anim: [[0, 'throwW', 500], [.25, 'throw', 700]],
      steps: [{ at: .25, fn: () => {
        const dest = clampArena(tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 11, 0, f.pos.z + F.z * 11), 1.5); dest.y = groundAt(dest.x, dest.z);
        const start = front(f, .8, 2.0), T = .8, grp = new THREE.Group(), bg = new THREE.BoxGeometry(.8, .8, .8), bm = new THREE.MeshBasicMaterial({ color: '#b08040' }), rg = new THREE.BoxGeometry(.84, .16, .84), rm = new THREE.MeshBasicMaterial({ color: '#ffffff' });
        const r1 = new THREE.Mesh(rg, rm), r2 = new THREE.Mesh(rg, rm); r2.rotation.y = Math.PI / 2; grp.add(new THREE.Mesh(bg, bm), r1, r2); grp.position.copy(start); scene.add(grp);
        sfx('swing', f.pos); warnCircle(dest, 3.6, o.color, T + .8); let t = 0, landed = false, wait = 0, closed = false, untrack = () => {};
        const done = () => { if (closed) return; closed = true; untrack(); scene.remove(grp); bg.dispose(); bm.dispose(); rg.dispose(); rm.dispose(); };
        untrack = trackSkillObj(f, 3.0, done);
        const nd = ndt(); const tick = () => { if (closed) return; const dt = nd();
          t += dt;
          if (!landed) {
            const u = Math.min(1, t / T); grp.position.set(start.x + (dest.x - start.x) * u, start.y + (dest.y + .4 - start.y) * u + 4.5 * Math.sin(Math.PI * u), start.z + (dest.z - start.z) * u); grp.rotation.x += .25; grp.rotation.z += .17;
            if (u >= 1) { landed = true; grp.rotation.set(0, 0, 0); sfx('hit', dest, .6); burst(new V3(dest.x, dest.y + .3, dest.z), 8, '#d8d0c0', 3, .2, .4, .5); }
          } else {
            wait += dt; grp.position.y = dest.y + .4 + Math.abs(Math.sin(wait * 30)) * .08 * wait; grp.rotation.y = Math.sin(wait * 40) * .25;
            if (wait >= .8) {
              const c = new V3(dest.x, dest.y + .6, dest.z); explode(f, c, 3.6, { dmg: o.dmg || 8, stun: 1.0, kb: 8, up: 9, ragdoll: .5, color: o.color, hitstop: .08, shake: .4 });
              popText(c, '¡SORPRESA!', '#ffd91a', 24); burst(c, 30, '#ffd91a', 9, .22, .6, .5); done(); return;
            }
          }
          if (G.state === 'play') later(0, tick); else done();
        };
        tick();
      } }],
    });
  });

  // Perla de Ender: se teletransporta a donde cae
  CF.mover('sebPearl', function (f, o) {
    const tg = findTarget(f, 24), F = fwd(f.yaw);
    startAction(f, {
      name: 'sebPearl', bbClip: sebClip('habilidad_2_perla'), dur: .45, speedMul: .3, aim: true,
      anim: [[0, 'throwW', 500], [.18, 'throw', 700]],
      steps: [{ at: .18, fn: () => {
        const dest = tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 12, 0, f.pos.z + F.z * 12);
        if (tg) { const back = new V3(f.pos.x - dest.x, 0, f.pos.z - dest.z).normalize(); dest.addScaledVector(back, 2); }
        clampArena(dest, 1.5); dest.y = groundAt(dest.x, dest.z);
        const start = front(f, .8, 1.6), T = .55, bg = new THREE.SphereGeometry(.24, 10, 8), bm = glowMat('#2fe0b0', .95), ball = new THREE.Mesh(bg, bm); ball.position.copy(start); scene.add(ball); sfx('tp', f.pos); let t = 0, closed = false, untrack = () => {};
        const done = () => { if (closed) return; closed = true; untrack(); scene.remove(ball); bg.dispose(); bm.dispose(); };
        untrack = trackSkillObj(f, 2.0, done);
        const nd = ndt(); const tick = () => { if (closed) return; const dt = nd();
          t += dt; const u = Math.min(1, t / T);
          ball.position.set(start.x + (dest.x - start.x) * u, start.y + (dest.y + .5 - start.y) * u + 3 * Math.sin(Math.PI * u), start.z + (dest.z - start.z) * u);
          emit(ball.position.x, ball.position.y, ball.position.z, rand(-1, 1), rand(-1, 1), rand(-1, 1), '#b57aff', .14, .3, 0, 0);
          if (u < 1 && G.state === 'play') { later(0, tick); return; }
          done();
          if (G.state !== 'play') return;
          ghost(f, '#b57aff', .6, .4); burst(chestOf(f), 22, '#b57aff', 6, .2, .5, -.2);
          if (!f.remote) { f.pos.set(dest.x, dest.y, dest.z); f.vel.set(0, 0, 0); }
          ringAt(new V3(dest.x, dest.y + .1, dest.z), '#b57aff', 3, .4); sfx('tp', dest);
          explode(f, new V3(dest.x, dest.y + .8, dest.z), 2.4, { dmg: o.dmg || 5, stun: .6, kb: 5, up: 4, color: '#b57aff', hitstop: .06, shake: .25 });
        };
        tick();
      } }],
    });
  });

  // Creeper: "ssssss" mientras carga (no lo pueden interrumpir) y explota
  CF.mover('sebCreeper', function (f, o) {
    const R = o.r || 5.5;
    startAction(f, {
      name: 'sebCreeper', bbClip: sebClip('habilidad_3_creeper'), dur: 1.0, speedMul: .1, armor: true, aim: true,
      anim: [[0, 'charge', 500], [.85, 'castUp', 900]],
      start: () => { popText(chestOf(f), 'Ssssss…', '#7dff6a', 22); sfx('zap', f.pos); warnCircle(new V3(f.pos.x, groundAt(f.pos.x, f.pos.z), f.pos.z), R, '#7dff6a', .95); },
      tick: (a, t) => { f.flashT = Math.floor(t * 10) % 2 === 0 ? .08 : 0; if (Math.random() < .5) emit(f.pos.x + rand(-.4, .4), f.pos.y + rand(.5, 1.8), f.pos.z + rand(-.4, .4), 0, rand(1, 3), 0, '#7dff6a', .16, .4, 0, 1); },
      steps: [{ at: .9, fn: () => {
        const c = new V3(f.pos.x, f.pos.y + 1, f.pos.z); popText(chestOf(f), '¡BOOM!', '#ffb03a', 28);
        explode(f, c, R, { dmg: o.dmg || 12, kb: 12, up: 9, ragdoll: 1, color: '#ffb03a', guardBreak: true, hitstop: .12, shake: .6 }); burst(c, 40, '#7dff6a', 10, .25, .7, .3);
      } }],
    });
  });

  // Yunque: la marca sigue al rival un momento y cae un yunque
  CF.mover('sebAnvil', function (f, o) {
    const tg = findTarget(f, 22), F = fwd(f.yaw), P = clampArena(tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 8, 0, f.pos.z + F.z * 8), 1.5);
    startAction(f, {
      name: 'sebAnvil', bbClip: sebClip('habilidad_4_yunque'), dur: .7, speedMul: .2, aim: true,
      anim: [[0, 'point', 500]],
      steps: [{ at: .3, fn: () => {
        const bg = new THREE.BoxGeometry(1.3, .5, .9), tg2 = new THREE.BoxGeometry(.8, .45, .6), bm = new THREE.MeshBasicMaterial({ color: '#4a505c' }), an = new THREE.Group(), b = new THREE.Mesh(bg, bm), t2 = new THREE.Mesh(tg2, bm); t2.position.y = .45; an.add(b, t2); scene.add(an);
        sfx('whoosh', P); let t = 0, warned = false, closed = false, untrack = () => {}; const R = 2.6;
        const done = () => { if (closed) return; closed = true; untrack(); scene.remove(an); bg.dispose(); tg2.dispose(); bm.dispose(); };
        untrack = trackSkillObj(f, 2.5, done);
        const nd = ndt(); const tick = () => { if (closed) return; const dt = nd();
          t += dt;
          if (t < .6 && tg && tg.alive) { P.x += (tg.pos.x - P.x) * .08; P.z += (tg.pos.z - P.z) * .08; }
          P.y = groundAt(P.x, P.z);
          if (!warned) { warned = true; warnCircle(P, R, '#cfd3da', .9); }
          const u = clamp((t - .6) / .35, 0, 1); an.position.set(P.x, P.y + .3 + 16 * (1 - u * u), P.z);
          if (t >= .95) {
            const c = new V3(P.x, P.y + .8, P.z); explode(f, c, R, { dmg: o.dmg || 11, kb: 2, up: 3, ragdoll: 1.2, color: '#cfd3da', guardBreak: true, hitstop: .12, shake: .6 }); crackDecal(new V3(P.x, P.y, P.z), 3); sfx('heavy', c); popText(c, '¡CLONC!', '#ffffff', 24);
            later(.6, done); return;
          }
          if (G.state === 'play') later(0, tick); else done();
        };
        tick();
      } }],
    });
  });

  // Rayo de Verity (despierta): Verity se pone delante, se enfada y dispara
  CF.mover('sebBeam', function (f, o) {
    verityGo(f, () => front(f, 3.4, 2.4), 2.1, 1.5, 'angry');
    MOVES.beam(f, { eyes: false, len: 30, width: 1.1, dur: 1.2, dmg: o.dmg || 3, charge: .7, push: 8, gb: true, color: '#ffd91a', fromFn: () => (f.verity ? f.verity.pos.clone() : front(f, 3.4, 2.4)), bbClip: sebClip('despertar_rayo') });
  });

  // Variantes (despierta): Lovity lo cura y Antiverity dispara sombras
  CF.mover('sebVariants', function (f, o) {
    startAction(f, {
      name: 'sebVariants', bbClip: sebClip('despertar_variantes'), dur: .9, speedMul: .15, aim: true,
      anim: [[0, 'castUp', 500]],
      steps: [{ at: .38, fn: () => {
        const dur = o.dur || 9, ents = ['love', 'anti'].map((k, i) => { const v = makeVerity(k); v.g.scale.setScalar(.01); v.pos = new V3(f.pos.x, f.pos.y + 2, f.pos.z); scene.add(v.g); return { v, kind: k, ang: i * Math.PI, cd: .8 + i * .4 }; });
        sfx('tp', f.pos); burst(chestOf(f), 20, '#ff7ab8', 6, .2, .5, .3); popText(chestOf(f), '¡Mis amigas!', '#ff7ab8', 20); let t = 0, closed = false, untrack = () => {};
        const stop = () => { if (closed) return; closed = true; untrack(); ents.forEach(e => disposeVerity(e.v)); };
        untrack = trackSkillObj(f, dur + 1.0, stop);
        const nd = ndt(); const loop = () => { if (closed) return; const dt = nd();
          t += dt;
          for (const e of ents) {
            e.ang += dt * 2.2; const tx = f.pos.x + Math.cos(e.ang) * 2.3, tz = f.pos.z + Math.sin(e.ang) * 2.3, ty = f.pos.y + 2 + .4 * Math.sin(t * 3 + e.ang);
            e.v.pos.lerp(new V3(tx, ty, tz), Math.min(1, dt * 8)); e.v.g.position.copy(e.v.pos); e.v.g.scale.setScalar(Math.max(.01, Math.min(1, t * 3) * .55 * (t > dur - 1 ? Math.max(0, dur - t) : 1))); verityBillboard(e.v);
            e.cd -= dt;
            if (e.cd <= 0 && f.alive) {
              if (e.kind === 'love') { e.cd = 1; if (f.hp < f.maxHp) { f.hp = Math.min(f.maxHp, f.hp + 1.5); burst(chestOf(f), 5, '#ff7ab8', 3, .14, .4, 1); } }
              else {
                let best = null, bd = 20; for (const g of enemiesOf(f)) { const d = chestOf(g).distanceTo(e.v.pos); if (d < bd) { bd = d; best = g; } }
                if (best) { e.cd = 1.1; const c = chestOf(best); spawnProj(f, Math.atan2(c.x - e.v.pos.x, c.z - e.v.pos.z), { from: e.v.pos.clone(), color: '#7a5cff', speed: 34, size: .28, long: 1.4, homing: 3.5, range: 24, dmg: 3, stun: .35, kb: 2 }); sfx('zap', e.v.pos, .4); } else e.cd = .3;
              }
            }
          }
          if (t < dur && f.alive && G.state === 'play') later(0, loop); else stop();
        };
        loop();
      } }],
    });
  });

  // Eclipse (despierta): Verity se hace enorme sobre el rival y cae de golpe
  CF.mover('sebEclipse', function (f, o) {
    const tg = findTarget(f, 22), F = fwd(f.yaw), C = clampArena(tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 8, 0, f.pos.z + F.z * 8), 2), R = o.r || 6.5; C.y = groundAt(C.x, C.z);
    startAction(f, {
      name: 'sebEclipse', bbClip: sebClip('despertar_eclipse'), dur: 2.2, speedMul: .15, aim: true, armor: true,
      anim: [[0, 'castUp', 500], [1.75, 'slamDown', 900]],
      steps: [
        { at: .4, fn: () => { verityGo(f, () => new V3(C.x, C.y + 9, C.z), 1.4, 3.4, 'open'); warnCircle(C, R, '#ffd91a', 1.45); sfx('whoosh', C); popText(chestOf(f), '¡Eclipse!', '#ffd91a', 24); screenFlash(.2); } },
        { at: 1.75, fn: () => verityGo(f, () => new V3(C.x, C.y + 1.4, C.z), .35, 3.4, 'angry') },
        { at: 1.9, fn: () => { explode(f, new V3(C.x, C.y + 1, C.z), R, { dmg: o.dmg || 14, kb: 10, up: 12, ragdoll: 1.2, color: '#ffd91a', guardBreak: true, hitstop: .12, shake: .6 }); lightColumn(C, '#ffd91a', 24); screenFlash(.5); sfx('boom', C); } },
      ],
    });
  });

  // Control Remoto: manejas a Verity con el teclado mientras Seb0lla se queda quieto
  CF.mover('sebRemote', function (f, o) {
    const dur = o.dur || 3.4;
    startAction(f, {
      name: 'sebRemote', dur: dur + .5, noControl: true, speedMul: 0, anim: [[0, 'point', 500]],
      start: () => {
        popText(chestOf(f), '¡Control remoto!', '#ffd91a', 20); sfx('tp', f.pos);
        const P = front(f, 1.5, 2.2); f.sebRem = { pos: P.clone(), t: 0, dur, hit: new Map(), dmg: o.dmg || 3.5 };
        verityGo(f, () => (f.sebRem ? f.sebRem.pos : front(f, .4, 2.6)), dur + .3, 1.1, 'open');
      },
      onEnd: () => { f.sebRem = null; if (f.verity) f.verity.ov = null; },
    });
  });

  // Ruleta de Verity: apuesta con resultado al azar
  CF.mover('sebRoulette', function (f, o) {
    const tg = findTarget(f, 22), F = fwd(f.yaw), C = tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 6, f.pos.y, f.pos.z + F.z * 6);
    startAction(f, {
      name: 'sebRoulette', dur: 1.5, noControl: true, speedMul: 0, aim: true, anim: [[0, 'castUp', 500]],
      start: () => {
        popText(chestOf(f), '¡Gira, Verity!', '#ffd91a', 20); sfx('whoosh', f.pos);
        const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g2 = cv.getContext('2d'), cols = ['#ff4d4d', '#4dd2ff', '#ffd91a', '#7dff6a', '#b06bff'];
        for (let i = 0; i < 5; i++) { g2.fillStyle = cols[i]; g2.beginPath(); g2.moveTo(64, 64); g2.arc(64, 64, 62, i / 5 * TAU, (i + 1) / 5 * TAU); g2.fill(); }
        g2.strokeStyle = '#fff'; g2.lineWidth = 5; g2.beginPath(); g2.arc(64, 64, 61, 0, TAU); g2.stroke(); g2.fillStyle = '#1b1306'; g2.beginPath(); g2.arc(64, 64, 9, 0, TAU); g2.fill();
        const tex = new THREE.CanvasTexture(cv), ge = new THREE.CircleGeometry(1.2, 20), ma = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide }), wh = new THREE.Mesh(ge, ma);
        addFx(wh, 1.2, (ob, k) => { ob.position.set(f.pos.x, f.pos.y + 3.6, f.pos.z); ob.quaternion.copy(camera.quaternion); ob.rotateZ(-(1 - Math.pow(1 - k, 3)) * 22); const sc = k < .15 ? k / .15 : k > .85 ? 1 + (k - .85) * 2 : 1; ob.scale.setScalar(Math.max(.01, sc)); ma.opacity = k > .9 ? (1 - k) / .1 : 1; }, () => { ge.dispose(); ma.dispose(); tex.dispose(); });
      },
      steps: [{ at: 1.2, fn: () => {
        const r = Math.random() * 100;
        if (r < 28) { popText(chestOf(f), '¡BOOM!', '#ff4d4d', 28); explode(f, new V3(C.x, groundAt(C.x, C.z) + 1, C.z), 4.2, { dmg: o.dmg || 11, kb: 10, up: 11, ragdoll: 1, color: '#ff4d4d', guardBreak: true, hitstop: .1, shake: .5 }); }
        else if (r < 50) { popText(chestOf(f), '¡CURA!', '#4dd2ff', 28); f.hp = Math.min(f.maxHp, f.hp + 26); burst(chestOf(f), 24, '#4dd2ff', 6, .2, .6, .4); ringAt(new V3(f.pos.x, f.pos.y + .1, f.pos.z), '#4dd2ff', 3, .5); }
        else if (r < 72) { popText(chestOf(f), '¡TURBO!', '#ffd91a', 28); f.turbo = 6; burst(chestOf(f), 24, '#ffd91a', 8, .2, .6, .4); }
        else if (r < 92) { popText(chestOf(f), '¡ESCUDO!', '#7dff6a', 28); f.sebShield = 20; f.sebShieldT = 5; f.sebAbs = 0; burst(chestOf(f), 24, '#7dff6a', 6, .2, .6, .4); }
        else { popText(chestOf(f), 'Nada…', '#b06bff', 24); burst(chestOf(f), 8, '#b06bff', 4, .15, .5, .3); }
        sfx('tp', f.pos);
      } }],
    });
  });

  // Cuenta Regresiva: calcomanía-bomba que se contagia
  CF.mover('sebBomb', function (f, o) {
    const tg = findTarget(f, 22); if (!tg) return false;
    startAction(f, {
      name: 'sebBomb', dur: .8, speedMul: .2, aim: true, anim: [[0, 'throw', 500]],
      start: () => popText(chestOf(f), '¡Pégate, Verity!', '#ffd91a', 20),
      steps: [
        { at: .2, fn: () => { verityGo(f, () => chestOf(tg).add(new V3(0, .8, 0)), .55, .9, 'angry'); slashLine(chestOf(f), chestOf(tg), '#ffd91a', .3, .12); sfx('whoosh', f.pos); } },
        { at: .55, fn: () => { if (tg.alive) { tg.sebBomb = { t: 3.4, by: f, dmg: o.dmg || 12 }; popText(chestOf(tg), '¡3!', '#ffd91a', 30); burst(chestOf(tg), 14, '#ffd91a', 6, .18, .4, .2); sfx('hit', tg.pos); } } },
      ],
    });
  });

  // Buffering: círculo de carga sobre todos los rivales
  CF.mover('sebBuffer', function (f, o) {
    startAction(f, {
      name: 'sebBuffer', dur: 1.0, noControl: true, speedMul: 0, armor: true, anim: [[0, 'castUp', 500]],
      start: () => popText(chestOf(f), 'Cargando…', '#ffd91a', 22),
      steps: [{ at: .4, fn: () => {
        const dur = o.dur || 3.5; verityGo(f, () => new V3(f.pos.x, f.pos.y + 6, f.pos.z), 1.2, 2.2, 'open'); screenFlash(.2); sfx('ult', f.pos);
        for (const g of enemiesOf(f)) { if (Math.hypot(g.pos.x - f.pos.x, g.pos.z - f.pos.z) > 32) continue; g.buf = dur; popText(chestOf(g), '⌛', '#ffd91a', 24); ringAt(new V3(g.pos.x, g.pos.y + .1, g.pos.z), '#ffd91a', 2.5, .6); }
      } }],
    });
  });

  // Verity Rebotona: pelota que rebota por el piso y las paredes y vuelve
  CF.mover('sebBounce', function (f, o) {
    startAction(f, {
      name: 'sebBounce', dur: .6, speedMul: .25, aim: true, anim: [[0, 'throw', 500]],
      start: () => popText(chestOf(f), '¡Verity, rebota!', '#ffd91a', 20),
      steps: [{ at: .2, fn: () => {
        const F = fwd(f.yaw), pos = front(f, .8, 1.6), vel = new V3(F.x * 21, 5, F.z * 21), hit = new Map(), nd = ndt(); let bounces = 0, life = 0, back = false, done = false;
        verityGo(f, () => pos, 7, .9, 'open'); sfx('whoosh', pos);
        const end = () => { if (done) return; done = true; if (f.verity) f.verity.ov = null; };
        const tick = () => {
          const dt = nd(); life += dt;
          if (!back) {
            vel.y -= 24 * dt; pos.addScaledVector(vel, dt);
            const gy = groundAt(pos.x, pos.z) + .5;
            if (pos.y < gy) {
              pos.y = gy; vel.y = Math.abs(vel.y) * .88 + 3; bounces++;
              ringAt(new V3(pos.x, gy - .4, pos.z), '#ffd91a', 2.4, .3); burst(pos, 8, '#ffd91a', 5, .14, .3, .2); sfx('hit', pos, .5);
              hitArea(f, pos, 2.1, { dmg: o.dmg || 4, kb: 5, up: 7, stun: .3, color: '#ffd91a', hitstop: .03 });
            }
            if (groundAt(pos.x + vel.x * dt * 3, pos.z + vel.z * dt * 3) > pos.y + .1) { vel.x *= -.9; vel.z *= -.9; }
            for (const t of enemiesOf(f)) if (chestOf(t).distanceTo(pos) < 1.4 && G.time - (hit.get(t) || -9) > .45) { hit.set(t, G.time); if (applyHit(f, t, { dmg: o.dmg || 4, kb: 7, up: 6, stun: .3, color: '#ffd91a', hitstop: .04 }) && f.verity) f.verity.angryT = .4; }
            if (bounces >= 5 || life > 2.8) back = true;
          } else {
            const d = chestOf(f).sub(pos); if (d.length() < 1.3) { end(); return; } pos.addScaledVector(d.normalize(), 28 * dt);
          }
          emit(pos.x, pos.y, pos.z, rand(-1, 1), rand(0, 1), rand(-1, 1), '#ffd91a', .12, .3, 0, 1);
          if (f.alive && G.state === 'play' && life < 6) later(0, tick); else end();
        };
        tick();
      } }],
    });
  });

  // Sonrisa Eterna: pozo de gravedad con Verity gigante que sonríe y luego parpadea
  CF.mover('sebStare', function (f, o) {
    const tg = findTarget(f, 22), F = fwd(f.yaw), C = clampArena(tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 8, 0, f.pos.z + F.z * 8), 2), R = o.r || 5; C.y = groundAt(C.x, C.z);
    startAction(f, {
      name: 'sebStare', dur: .9, speedMul: .2, aim: true, anim: [[0, 'point', 500]],
      start: () => popText(chestOf(f), '¡Sonríe!', '#ffd91a', 22),
      steps: [{ at: .35, fn: () => {
        verityGo(f, () => new V3(C.x, C.y + 3.4, C.z), 2.9, 2.6, 'happy'); warnCircle(C, R, '#ffd91a', 2.6); sfx('whoosh', C);
        const nd = ndt(); let t = 0, blinked = false;
        const tick = () => {
          const dt = nd(); t += dt;
          for (const g of enemiesOf(f)) {
            if (g.remote || g.ragdoll > 0 || g.cineLock) continue;
            const dx = C.x - g.pos.x, dz = C.z - g.pos.z, d = Math.hypot(dx, dz);
            if (d < R && d > .7) { const st = Math.min(d - .6, 6 * dt); g.pos.x += dx / d * st; g.pos.z += dz / d * st; }
          }
          if (Math.random() < .5) { const a = rand(0, TAU), r = rand(R * .5, R); emit(C.x + Math.cos(a) * r, C.y + .3, C.z + Math.sin(a) * r, -Math.cos(a) * 5, rand(0, 2), -Math.sin(a) * 5, '#ffd91a', .14, .4, 0, 1); }
          if (t > 2.1 && !blinked) { blinked = true; verityGo(f, () => new V3(C.x, C.y + 1.8, C.z), .7, 3, 'angry'); popText(new V3(C.x, C.y + 3, C.z), '*parpadea*', '#ffd91a', 20); }
          if (t >= 2.5) { explode(f, new V3(C.x, C.y + 1, C.z), R, { dmg: o.dmg || 10, kb: 9, up: 12, ragdoll: 1.2, color: '#ffd91a', guardBreak: true, hitstop: .1, shake: .5 }); lightColumn(C, '#ffd91a', 18); return; }
          if (f.alive && G.state === 'play') later(0, tick);
        };
        tick();
      } }],
    });
  });

  // ¡Cámbiame, Verity!: Verity vuela y Seb0lla se cambia de lugar con ella (o con el rival que esté ahí)
  CF.mover('sebSwap', function (f, o) {
    const tg = findTarget(f, 26), F = fwd(f.yaw), dest = clampArena(tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 12, 0, f.pos.z + F.z * 12), 1.5); dest.y = groundAt(dest.x, dest.z);
    const from = f.pos.clone();
    startAction(f, {
      name: 'sebSwap', dur: .75, speedMul: .2, aim: true, anim: [[0, 'point', 500]],
      start: () => popText(chestOf(f), '¡Cámbiame, Verity!', '#ffd91a', 20),
      steps: [
        { at: .15, fn: () => { verityGo(f, () => new V3(dest.x, dest.y + 1.6, dest.z), .55, 1.1, 'angry'); ringAt(new V3(dest.x, dest.y + .1, dest.z), '#ffd91a', 3, .4); slashLine(chestOf(f), new V3(dest.x, dest.y + 1.6, dest.z), '#ffd91a', .3, .15); sfx('whoosh', dest); } },
        { at: .45, fn: () => {
          const sw = enemiesOf(f).find(g => !g.remote && g.alive && Math.hypot(g.pos.x - dest.x, g.pos.z - dest.z) < 2.7);
          burst(chestOf(f), 22, '#ffd91a', 7, .2, .5, .2); ringAt(new V3(from.x, from.y + .1, from.z), '#ffd91a', 2.5, .4);
          f.pos.set(dest.x, dest.y, dest.z); f.vel.set(0, 0, 0); burst(chestOf(f), 22, '#ffffff', 7, .2, .5, .2); sfx('tp', f.pos);
          if (sw) { sw.pos.set(from.x, from.y, from.z); sw.vel.set(0, 0, 0); applyHit(f, sw, { dmg: o.dmg || 6, stun: .9, kb: 0, up: 4, color: '#ffd91a', guardBreak: true, hitstop: .08 }); popText(chestOf(sw), '¡CAMBIADO!', '#ffd91a', 22); }
          else explode(f, new V3(dest.x, dest.y + 1, dest.z), 3.2, { dmg: o.dmg || 6, stun: .8, kb: 6, up: 6, color: '#ffd91a' });
          verityGo(f, () => front(f, .4, 2.6), .6, 1, 'happy');
        } },
      ],
    });
  });

  // Muro de Risa: escudo que absorbe y devuelve en una onda
  CF.mover('sebWall', function (f, o) {
    startAction(f, {
      name: 'sebWall', dur: .75, speedMul: .3, anim: [[0, 'castUp', 500]],
      start: () => popText(chestOf(f), '¡Muro de risa!', '#ffd91a', 20),
      steps: [{ at: .3, fn: () => {
        const dur = o.dur || 4; f.sebShield = o.hp || 28; f.sebShieldT = dur; f.sebAbs = 0; sfx('tp', f.pos);
        verityGo(f, () => { const a = G.time * 5; return new V3(f.pos.x + Math.cos(a) * 1.7, f.pos.y + 1.4 + Math.sin(a * 1.3) * .3, f.pos.z + Math.sin(a) * 1.7); }, dur, 1.1, 'happy');
        const g = new THREE.SphereGeometry(1.7, 18, 12), mt = glowMat('#ffd91a', .22), sh = new THREE.Mesh(g, mt);
        addFx(sh, dur + .1, (o2, k) => { o2.position.set(f.pos.x, f.pos.y + 1.1, f.pos.z); mt.opacity = f.sebShield > 0 ? .12 + .14 * Math.sin(k * 60) * .5 + .1 * (f.sebShield / (o.hp || 28)) : 0; }, () => { g.dispose(); mt.dispose(); });
      } }],
    });
  });

  // Mirada Fija (despierta): paraliza al rival con la mirada y lo fulmina
  CF.mover('sebGaze', function (f, o) {
    const tg = findTarget(f, 24); if (!tg) return false;
    startAction(f, {
      name: 'sebGaze', dur: 2.4, speedMul: .1, aim: true, armor: true, anim: [[0, 'point', 500]],
      start: () => popText(chestOf(f), '¡Mírame!', '#ffd91a', 22),
      steps: [
        { at: .3, fn: () => {
          const dir = new V3(f.pos.x - tg.pos.x, 0, f.pos.z - tg.pos.z).normalize();
          verityGo(f, () => new V3(tg.pos.x + dir.x * 2.8, tg.pos.y + 2.2, tg.pos.z + dir.z * 2.8), 1.9, 1.8, 'open');
          if (!tg.remote) { tg.stun = Math.max(tg.stun, 1.55); tg.vel.set(0, 0, 0); }
          popText(chestOf(tg), '¡TE VEO!', '#ffd91a', 24); warnCircle(tg.pos, 2.2, '#ffd91a', 1.4); sfx('whoosh', tg.pos);
        } },
        { at: 1.7, fn: () => {
          const vp = f.verity ? f.verity.pos.clone() : front(f, 3, 2.4), c = chestOf(tg);
          if (f.verity) f.verity.angryT = .6; slashLine(vp, c, '#ffd91a', .5, 1.1); slashLine(vp, c, '#ffffff', .4, .45); sfx('beam', c); screenFlash(.35);
          applyHit(f, tg, { dmg: o.dmg || 14, kb: 10, up: 10, ragdoll: 1.2, guardBreak: true, color: '#ffd91a', hitstop: .12, shake: .6 });
          lightColumn(new V3(tg.pos.x, tg.pos.y, tg.pos.z), '#ffd91a', 16);
        } },
      ],
    });
  });

  // Coro de Veritys (despierta): seis mini Veritys que disparan
  CF.mover('sebChoir', function (f, o) {
    startAction(f, {
      name: 'sebChoir', dur: 1.0, speedMul: .15, aim: true, anim: [[0, 'castUp', 500]],
      steps: [{ at: .4, fn: () => {
        const dur = o.dur || 8, ents = [];
        for (let i = 0; i < 6; i++) { const v = makeVerity('verity'); v.g.scale.setScalar(.01); v.pos = new V3(f.pos.x, f.pos.y + 2, f.pos.z); scene.add(v.g); ents.push({ v, ang: i / 6 * TAU, cd: .5 + i * .18 }); }
        sfx('tp', f.pos); burst(chestOf(f), 24, '#ffd91a', 7, .2, .5, .3); popText(chestOf(f), '¡Coro!', '#ffd91a', 22); let t = 0, done = false, untrack = () => {};
        const nd = ndt(), stop = () => { if (done) return; done = true; untrack(); ents.forEach(e => disposeVerity(e.v)); };
        untrack = trackSkillObj(f, dur + 2, stop);
        const tick = () => {
          if (done) return;
          const dt = nd(); t += dt;
          for (const e of ents) {
            e.ang += dt * 1.9; const R = 2.9, tx = f.pos.x + Math.cos(e.ang) * R, tz = f.pos.z + Math.sin(e.ang) * R, ty = f.pos.y + 1.9 + .5 * Math.sin(t * 3 + e.ang * 2);
            e.v.pos.lerp(new V3(tx, ty, tz), Math.min(1, dt * 8)); e.v.g.position.copy(e.v.pos); e.v.g.scale.setScalar(Math.max(.01, Math.min(1, t * 3) * .4 * (t > dur - 1 ? Math.max(0, dur - t) : 1))); verityBillboard(e.v);
            e.cd -= dt;
            if (e.cd <= 0 && f.alive) {
              let best = null, bd = 22; for (const g of enemiesOf(f)) { const d = chestOf(g).distanceTo(e.v.pos); if (d < bd) { bd = d; best = g; } }
              if (best) { e.cd = 1.4; const c = chestOf(best); verityFace(e.v, 'angry'); spawnProj(f, Math.atan2(c.x - e.v.pos.x, c.z - e.v.pos.z), { from: e.v.pos.clone(), color: '#ffd91a', speed: 36, size: .26, long: 1.3, homing: 3.2, range: 26, dmg: 1.8, stun: .25, kb: 2 }); sfx('zap', e.v.pos, .35); } else e.cd = .3;
            } else if (e.cd < .9) verityFace(e.v, 'happy');
          }
          if (t < dur && f.alive && !f._disposed && G.state === 'play') later(0, tick); else stop();
        };
        tick();
      } }],
    });
  });

  // Error Analógico (despierta): zona de VHS dañado que teletransporta a saltos
  CF.mover('sebGlitch', function (f, o) {
    const tg = findTarget(f, 22), F = fwd(f.yaw), C = clampArena(tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 9, 0, f.pos.z + F.z * 9), 2), R = o.r || 5.5; C.y = groundAt(C.x, C.z);
    startAction(f, {
      name: 'sebGlitch', dur: 1.0, speedMul: .15, aim: true, armor: true, anim: [[0, 'castUp', 500]],
      start: () => popText(chestOf(f), '¡Error!', '#7af7ff', 22),
      steps: [{ at: .35, fn: () => {
        verityGo(f, () => new V3(C.x, C.y + 4, C.z), 4.6, 1.6, 'angry'); warnCircle(C, R, '#7af7ff', 1); sfx('zap', C);
        const nd = ndt(); let t = 0, acc = 0, ring = 0;
        const tick = () => {
          const dt = nd(); t += dt; acc += dt; ring += dt;
          for (let i = 0; i < 4; i++) { const a = rand(0, TAU), r = rand(0, R); emit(C.x + Math.cos(a) * r, C.y + rand(.2, 3), C.z + Math.sin(a) * r, 0, rand(0, 2), 0, ['#7af7ff', '#ff3df0', '#ffffff'][Math.random() * 3 | 0], rand(.2, .5), .25, 0, 1); }
          if (ring > .9) { ring = 0; warnCircle(C, R, '#7af7ff', .9); }
          if (acc >= .5) {
            acc = 0;
            for (const g of enemiesOf(f)) {
              if (Math.hypot(g.pos.x - C.x, g.pos.z - C.z) > R || !g.alive) continue;
              applyHit(f, g, { dmg: o.dmg || 1.8, stun: .25, kb: 0, up: 0, color: '#7af7ff', hitstop: .02, noPico: true });
              if (!g.remote && g.ragdoll <= 0) { const a = rand(0, TAU), d = rand(1.5, 3), nx = g.pos.x + Math.cos(a) * d, nz = g.pos.z + Math.sin(a) * d; if (Math.hypot(nx - C.x, nz - C.z) < R + 1 && groundAt(nx, nz) <= g.pos.y + .2) { burst(chestOf(g), 8, '#ff3df0', 6, .2, .3, 0); g.pos.x = nx; g.pos.z = nz; burst(chestOf(g), 8, '#7af7ff', 6, .2, .3, 0); } }
            }
          }
          if (t < 4.5 && f.alive && G.state === 'play') later(0, tick);
        };
        tick();
      } }],
    });
  });

  // Todo lo Ve (despierta): marca a todos los rivales
  CF.mover('sebSee', function (f, o) {
    startAction(f, {
      name: 'sebSee', dur: 1.1, speedMul: .15, armor: true, anim: [[0, 'castUp', 500]],
      start: () => popText(chestOf(f), '¡Todo lo ve!', '#ffd91a', 24),
      steps: [{ at: .4, fn: () => {
        const dur = o.dur || 7; verityGo(f, () => new V3(f.pos.x, f.pos.y + 8, f.pos.z), dur * .6, 3.2, 'open'); screenFlash(.3); sfx('ult', f.pos);
        for (const g of enemiesOf(f)) { g.seen = dur; g.seenBy = f; popText(chestOf(g), 'OBSERVADO', '#ffd91a', 16); burst(chestOf(g), 10, '#ffd91a', 5, .16, .4, 0); }
      } }],
    });
  });
})();
