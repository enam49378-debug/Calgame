/* Fin del despertar de Chara (Rocket sale de su espalda y la mata). Animaciones: tools/autor_chara_fin.py (rocket_fin_*, chara_fin_*).
   Rocket es el peleador de siempre (cámara normal, sin cinemática): solo se bloquea su control mientras dura. Chara es un actor aparte (modelo 'chara')
   que se crea aquí. Lo corre CADA cliente al ver que el despertar terminó (el dueño en updateFighter; los demás en proxyUpdate, donde awak llega por red),
   así que todos ven lo mismo. Línea de tiempo (s):
     0.0 Chara pierde el control · 0.6 Rocket sale de su espalda · 1.4 el cuchillo se le escapa y se clava hacia arriba · 1.45 ella cae de cara
     2.2 Rocket se levanta · 3.2 ve el cuchillo · 4.25 lo agarra · 4.0 Chara se voltea y se defiende · 4.8 Rocket avanza · 6.2 alza el cuchillo
     6.9 puñalada, Chara muere · 7.6-8.4 se deshace en pétalos y su corazón se rompe · 8.4 vuelve el control */
CF.mover('rkCharaFin', function (f) {
  if (!f || f._finEsc || !f.alive) return;
  const D = bbSet(f.ch.id);
  if (!D || !D.chara_fin_desplome || !D.chara_fin_defiende || !D.rocket_fin_mata) return;
  f._finEsc = true;
  const DUR = 8.4, T_SALE = .6, T_CAE = 1.45, T_LEV = 2.2, T_MIRA = 3.2, T_AGARRA = 4.25, T_DEF = 4.0, T_ACECHA = 4.8, T_MATA = 6.2, T_STAB = 6.9;
  const P0 = f.pos.clone(), Y0 = f.yaw, F = fwd(Y0), R = rightOf(Y0);
  const K = P0.clone().addScaledVector(F, 1.55).addScaledVector(R, .8);       // donde se clava el cuchillo
  const toTrack = clip => clip.samples.map(row => ({ t: row[0], p: Object.fromEntries(clip.channels.map((k, i) => [k, row[i + 1]])) }));
  const tracks = {}; for (const n of ['chara_fin_desplome', 'chara_fin_defiende', 'chara_fin_muere']) { tracks[n] = toTrack(D[n]); tracks[n].cinematic = true; }

  // actor de Chara
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const cx = cv.getContext('2d'); cx.fillStyle = '#2e7d32'; cx.fillRect(0, 0, 64, 64);
  let pm = null;
  const img = new Image(); img.onload = () => { cx.clearRect(0, 0, 64, 64); cx.drawImage(img, 0, 0, 64, 64); if (pm && pm.tex) pm.tex.needsUpdate = true; }; img.src = 'personajes/rocket/skin_chara.png';
  pm = buildFighterModel(f.ch, cv, cv, true, scene, window.CF_SKINS_MODELO && CF_SKINS_MODELO.chara ? { skinModelo: 'chara' } : null);
  scene.add(pm.root);
  const pa = new Animator(pm); pa.bbR6 = true;
  const pf = { alive: true, action: { name: 'awaken' } };
  const knife = buildKnife(1.0); if (pm.gripRot) pm.gripRot.add(knife); else pm.root.add(knife);
  let knifeFree = false, kv = null, kt = 0, kLand = false, kGone = false;
  let cName = 'chara_fin_desplome', cT0 = 0, cPos = P0.clone(), cYaw = Y0, vivo = true, dead = false, heart = null;
  const sh = (p, a) => { if (typeof shakeFrom === 'function') shakeFrom(p, a); };

  f.cineHide = true; f._charaFace = false; f._charaKnife = false; f.iframes = Math.max(f.iframes, DUR + .4); f.vel.set(0, f.vel.y, 0);
  let seg = -1, flash = false, landed = false, stabbed = false, gone = false;
  const setClip = (name, start) => { const a = f.action; if (a) { a.bbClip = name; a.bbStart = start; } };

  startAction(f, {
    name: 'rkCharaFin', bbClip: 'rocket_fin_sale', dur: DUR, noControl: true, speedMul: 0, armor: true, aim: false,
    tick: (a, t, dt) => {
      // ---- Rocket (el peleador real)
      if (t < T_SALE) { f.cineHide = true; f.pos.x = P0.x; f.pos.z = P0.z; f.vel.x = f.vel.z = 0; f.yaw = Y0; }
      else {
        if (seg < 0) {   // sale de la espalda de Chara
          seg = 0; f.cineHide = false; f.pos.set(P0.x - F.x * .35, P0.y, P0.z - F.z * .35); f.yaw = Y0; setClip('rocket_fin_sale', T_SALE);
          const c0 = new V3(P0.x, P0.y + 1.2, P0.z);
          ringAt(c0, '#ffffff', 3.4, .55, 'flat'); ringAt(c0, f.ch.color || '#46c8ff', 2.4, .7, 'face'); sh(P0, .55); sfx('whoosh', P0, 1);
          for (let i = 0; i < 28; i++) emit(c0.x - F.x * .3, c0.y + rand(-.4, .5), c0.z - F.z * .3, -F.x * rand(1, 4) + rand(-1.5, 1.5), rand(0, 3), -F.z * rand(1, 4) + rand(-1.5, 1.5), Math.random() < .5 ? (f.ch.color || '#46c8ff') : '#ffffff', rand(.1, .2), .6, -.2, 1);
        }
        if (t < T_SALE + .45) { const u = 1 - (t - T_SALE) / .45; f.vel.x = -F.x * 3.2 * u; f.vel.z = -F.z * 3.2 * u; }
        else if (t >= T_MIRA && t < T_AGARRA) {   // camina hacia el cuchillo
          const dx = K.x - f.pos.x, dz = K.z - f.pos.z, d = Math.hypot(dx, dz);
          f.yaw = Math.atan2(dx, dz); if (d > .55 && t < T_MIRA + .95) { f.vel.x = dx / d * 1.9; f.vel.z = dz / d * 1.9; } else f.vel.x = f.vel.z = 0;
        } else if (t >= T_ACECHA && t < T_MATA) {   // se da la vuelta y avanza hacia Chara
          const S = new V3(cPos.x + F.x * .3, 0, cPos.z + F.z * .3), dx = S.x - f.pos.x, dz = S.z - f.pos.z, d = Math.hypot(dx, dz);
          f.yaw = Y0 + Math.PI * clamp((t - T_ACECHA) / .4, 0, 1);
          const sp = clamp(d / Math.max(.3, T_MATA - t), 0, 3.2); f.vel.x = (d > .05 ? dx / d : 0) * sp; f.vel.z = (d > .05 ? dz / d : 0) * sp;
        } else if (t >= T_MATA) { f.vel.x = f.vel.z = 0; f.yaw = Y0 + Math.PI; }
        const nx = t >= T_MATA ? 'rocket_fin_mata' : t >= T_ACECHA ? 'rocket_fin_acecha' : t >= T_MIRA ? 'rocket_fin_mira' : t >= T_LEV ? 'rocket_fin_levanta' : 'rocket_fin_sale';
        if (a.bbClip !== nx) {
          const start = nx === 'rocket_fin_levanta' ? T_LEV - .9 : nx === 'rocket_fin_mira' ? T_MIRA : nx === 'rocket_fin_acecha' ? T_ACECHA : nx === 'rocket_fin_mata' ? T_MATA : T_SALE;
          setClip(nx, start);
        }
      }
      if (t >= T_AGARRA && !kGone) { kGone = true; knife.visible = false; f._charaKnife = true; const q = new V3(f.pos.x, f.pos.y + .6, f.pos.z); for (let i = 0; i < 12; i++) emit(K.x, K.y + .4, K.z, rand(-1, 1), rand(.5, 2), rand(-1, 1), '#ff1133', .1, .4, -.1, 1); ringAt(new V3(K.x, K.y + .2, K.z), '#ff1133', 1.4, .35, 'flat'); sfx('draw', q, .8); }

      // ---- Chara (actor)
      if (t >= T_DEF && cName === 'chara_fin_desplome') { cName = 'chara_fin_defiende'; cT0 = T_DEF; }
      if (t >= T_STAB && cName !== 'chara_fin_muere') { cName = 'chara_fin_muere'; cT0 = T_STAB; stabbed = true; }
      const sc = cName === 'chara_fin_defiende' ? clamp((t - T_DEF - 1.2) / 1.4, 0, 1) : cName === 'chara_fin_muere' ? 1 : 0;
      cPos.set(P0.x - F.x * .9 * sc, P0.y, P0.z - F.z * .9 * sc);
      if (cName === 'chara_fin_desplome' && t > T_SALE) { /* sigue en su sitio */ }
      pm.root.position.copy(cPos); pm.root.rotation.y = cYaw;
      const clipD = D[cName], ct = Math.min(Math.max(0, t - cT0), clipD.length);
      pa.bbR6 = true; pa.play(tracks[cName], ct, dt, true);
      if (pm.skmVida) { try { pm.skmVida(dt, camera, pf); } catch (e) { } }
      if (t < T_SALE) pm.root.visible = true;
      // impacto contra el piso
      if (!landed && t >= T_CAE) { landed = true; sfx('land', P0, 1); sh(P0, .6); for (let i = 0; i < 16; i++) emit(P0.x + F.x * rand(.3, 1.6) + rand(-.4, .4), P0.y + .1, P0.z + F.z * rand(.3, 1.6) + rand(-.4, .4), rand(-1.5, 1.5), rand(.3, 1.6), rand(-1.5, 1.5), Math.random() < .5 ? '#c8bfb0' : '#ff1133', rand(.1, .2), .5, -.2, 1); }
      // cuchillo: se le escapa a Chara, vuela hacia un costado y se clava con la hoja hacia arriba
      if (!knifeFree && t >= 1.38) {
        knifeFree = true; pm.root.updateMatrixWorld(true);
        const w = knife.getWorldPosition(new V3()); scene.add(knife); knife.position.copy(w); knife.quaternion.identity(); knife.scale.set(1, 1, 1);
        kv = new V3((K.x - w.x) / .5, 0, (K.z - w.z) / .5); kt = 0; kv.y = ((K.y + .25) - w.y) / .5 + 4.9 * .5;
      }
      if (knifeFree && !kLand && !kGone) {
        kt += dt; knife.position.x += kv.x * dt; knife.position.z += kv.z * dt; kv.y -= 9.8 * dt; knife.position.y += kv.y * dt;
        knife.rotation.set(-Math.PI / 2 * Math.min(1, kt / .5) + kt * 14, 0, 0, 'XYZ');
        if (kt >= .5) { kLand = true; knife.position.set(K.x, K.y + .18, K.z); knife.rotation.set(-Math.PI / 2, 0, 0); sfx('hit', K, .6); for (let i = 0; i < 8; i++) emit(K.x, K.y + .1, K.z, rand(-1, 1), rand(.5, 1.8), rand(-1, 1), '#d8d0c0', .1, .3, -.1, 1); }
      } else if (kLand && !kGone) { const w = Math.max(0, 1 - (t - 1.95) / .6); knife.rotation.set(-Math.PI / 2, Math.sin(t * 38) * .12 * w, Math.sin(t * 31) * .1 * w); }
      // muerte: puñalada, corazón que se rompe y se deshace en pétalos
      if (stabbed && !flash) {
        flash = true; const c = new V3(cPos.x - F.x * .45, cPos.y + .6, cPos.z - F.z * .45);
        ringAt(c, '#ff1133', 3, .45, 'face'); ringAt(c, '#ffffff', 2, .3, 'flat'); sh(c, .8); sfx('hit', c, 1.2); if (typeof impactStar === 'function') impactStar(c, '#ff1133', 1.4);
        for (let i = 0; i < 30; i++) emit(c.x, c.y, c.z, rand(-3, 3), rand(.5, 4), rand(-3, 3), Math.random() < .7 ? '#ff1133' : '#14000a', rand(.1, .22), .6, -.3, 1);
        popText(new V3(c.x, c.y + .8, c.z), '9999', '#ff1133', 26);
      }
      if (t >= 7.6 && !gone) {
        const u = clamp((t - 7.6) / .8, 0, 1), c = new V3(cPos.x - F.x * .45, cPos.y + .45, cPos.z - F.z * .45);
        if (!heart) { heart = makePixelHeart(1.3, '#ff1133'); scene.add(heart.grp); }
        heart.grp.position.set(c.x, c.y + .3 + u * .9, c.z); heart.grp.lookAt(camera.position); heart.grp.scale.setScalar(1 + .15 * Math.sin(t * 20));
        pm.root.scale.set(1 - u * .15, 1 - u * .9, 1 - u * .15);
        if (Math.random() < .8) emit(c.x + rand(-.4, .4), c.y + rand(0, .3), c.z + rand(-.4, .4), rand(-.5, .5), rand(.6, 1.8), rand(-.5, .5), Math.random() < .6 ? '#ffd23a' : '#7fc850', rand(.07, .13), 1.1, 0, 1);
        if (u >= 1) { gone = true; pm.root.visible = false; const q = heart.grp.position; heart.grp.visible = false; for (let i = 0; i < 40; i++) emit(q.x, q.y, q.z, rand(-4, 4), rand(-1, 5), rand(-4, 4), Math.random() < .7 ? '#ff1133' : '#ffb3c1', rand(.1, .2), .9, -.5, 1); ringAt(q, '#ff1133', 3.4, .5, 'face'); sfx('land', q, .8); sh(q, .4); }
      }
    },
    onEnd: () => {
      f.cineHide = false; f._charaKnife = false; f._charaFace = false; f._finEsc = false;
      try { disposeModel(pm, scene); } catch (e) { scene.remove(pm.root); }
      scene.remove(knife); if (heart) { scene.remove(heart.grp); heart.dispose(); }
    },
  });
});
