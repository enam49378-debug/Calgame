/* Despertar de Redbird (activación de la ulti) · movimiento: redbirdDespertar
   game.js lo usa solo al activar la ulti (busca MOVES[id + 'Despertar']).
   Estilo battlegrounds: pasa en el mismo mapa, con cámara propia (solo para quien la activa) y efectos en capas.
   Tiempos = clip despertar_activacion (tools/autor_redbird_anime.py):
     0.00 guardia · 0.30 mano al visor y baja la cabeza
     0.30–1.20 carga: la luz baja, chispas entran al visor, el piso se agrieta y el polvo sube
     1.20 se hunde (anticipación) · 1.42 ESTALLIDO: rayo al cielo desde el visor, onda en el piso, los de cerca salen volando
     1.42–2.25 sostiene el rayo (tiembla, suben escombros) · 2.25 corta el rayo · 2.90 empieza el despertar */
CF.mover('redbirdDespertar', function (f) {
  javiActivateVoice(f, true);
  const COL = RB_COL, DUR = 2.9, T_BOOM = 1.42, T_CORTE = 2.25;
  f.vel.x = f.vel.z = 0; f.blocking = false;
  f.iframes = Math.max(f.iframes, DUR + .35);
  const local = !!f.isPlayer;
  const atm = { hemi: HEMI.intensity, sun: sun.intensity };
  const flags = {};
  const once = (k, t, T) => { if (!flags[k] && t >= T) { flags[k] = true; return true; } return false; };
  let rayo = null, rOut = null, rCore = null;
  const quitarRayo = () => {
    if (!rayo) return;
    scene.remove(rayo); rayo.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); }); rayo = null;
  };
  const brillo = v => { if (f.model && f.model.mats) f.model.mats.forEach(m => { if (m.emissive) m.emissive.set(COL).multiplyScalar(v); }); };

  // ---------- cámara ----------
  const _p = new V3(), _l = new V3();
  const ez = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3), sm = k => { const u = clamp(k, 0, 1); return u * u * (3 - 2 * u); };
  const place = (ang, d, h, lookH) => {
    const F = fwd(f.yaw), R = rightOf(f.yaw), c = Math.cos(ang), s = Math.sin(ang);
    _p.set(f.pos.x + (F.x * c + R.x * s) * d, f.pos.y + h, f.pos.z + (F.z * c + R.z * s) * d);
    _l.set(f.pos.x, f.pos.y + lookH, f.pos.z);
  };
  const fit = () => {   // sin meterse en el piso ni detrás de paredes
    const gy = groundAt(_p.x, _p.z, f.pos.y + 1.8);
    if (gy > f.pos.y + 1.2) _p.lerpVectors(_l, _p, .35);
    else if (_p.y < gy + .25) _p.y = gy + .25;
    const wt = citySegment(_l, _p, .25, true);
    if (wt < 1) _p.lerpVectors(_l, _p, Math.max(.28, wt - .06));
  };
  // ang 0 = de frente a Redbird, PI = detrás
  const shot = t => {
    if (t < 1.2) {           // carga: se acerca despacio de 3/4, desde abajo
      const k = sm(t / 1.2);
      place(.6 - k * .25, 5.6 - k * 1.8, 1.25 + k * .3, 1.45 + k * .2); return 44 - k * 8;
    }
    if (t < T_BOOM) {        // tensión: primer plano del visor
      const k = ez((t - 1.2) / .22);
      place(.35 - k * .15, 3.4 - k * .9, 1.5 + k * .1, 1.7 + k * .05); return 36 - k * 6;
    }
    if (t < T_CORTE) {       // estallido: se aleja de golpe a un contrapicado que mira el rayo subir
      const k = ez((t - T_BOOM) / .3), k2 = sm((t - T_BOOM) / (T_CORTE - T_BOOM));
      place(.2 + k * .35 + k2 * .15, 1.8 + k * 4.2, .35, 1.7 + k * 1.6 + k2 * .6); return 30 + k * 30;
    }
    // vuelve a la cámara de juego, detrás de Redbird
    const k = sm((t - T_CORTE) / (DUR - T_CORTE)), pitch = .22, dG = cam.dist * Math.cos(pitch), hG = 1.7 + Math.sin(pitch) * cam.dist;
    const a0 = .7, a1 = Math.PI;
    place(a0 + (a1 - a0) * k, 6 + (dG - 6) * k, .35 + (hG - .35) * k, 2.9 + (1.7 - 2.9) * k); return 60 + (cam.fov - 60) * k;
  };
  if (local) {
    document.body.classList.add('cine');
    G.camScript = {
      fn(dt) {
        const a = f.action;
        if (!f.alive || !a || a.name !== 'rbAwaken') return false;
        let fov = shot(a.t); fit();
        if (G.shake > 0) { const s = G.shake * .3; _p.x += rand(-s, s); _p.y += rand(-s, s); _p.z += rand(-s, s); G.shake = Math.max(0, G.shake - dt * 2.2); }
        fov += G.fovKick; G.fovKick = Math.max(0, G.fovKick - dt * 13);
        camera.position.copy(_p); camera.up.set(0, 1, 0); camera.lookAt(_l);
        if (CAMFX.roll) camera.rotateZ(CAMFX.roll);
        fov = clamp(fov, 18, 100); cam.fov = fov; camera.fov = fov; camera.updateProjectionMatrix();
        return true;
      },
      cleanup() { document.body.classList.remove('cine'); cam.yaw = f.yaw; cam.pitch = .22; },
    };
  }

  startAction(f, {
    name: 'rbAwaken', bbClip: 'despertar_activacion', bbStart: 0, dur: DUR,
    noControl: true, armor: true, speedMul: 0, eyes: false,
    tick(a, t, dt) {
      f.vel.x = f.vel.z = 0;
      a.eyes = t >= .3;
      const vis = rbVisorOrigin(f);
      // ---------------- carga ----------------
      if (t < T_BOOM) {
        const k = clamp((t - .3) / (T_BOOM - .3), 0, 1);
        if (local) { HEMI.intensity = atm.hemi * (1 - .55 * k); sun.intensity = atm.sun * (1 - .65 * k); }
        brillo(.03 + k * .12);
        if (once('carga', t, .3)) { rbPlayOpticSfx('charge', f.pos, 1); sfx('an_elec_charge', f.pos, .8); }
        if (t > .3 && Math.random() < dt * (20 + 60 * k)) {   // chispas que entran al visor
          const an = rand(0, TAU), r = rand(1.6, 3.2), y = rand(-1, 1.4);
          const p = new V3(vis.x + Math.cos(an) * r, vis.y + y, vis.z + Math.sin(an) * r), v = vis.clone().sub(p).multiplyScalar(rand(2.5, 4));
          emit(p.x, p.y, p.z, v.x, v.y, v.z, Math.random() < .35 ? '#ffffff' : COL, rand(.05, .1), rand(.25, .35), 0, 0);
        }
        if (t > .5 && Math.random() < dt * 14 * k) {   // polvo y piedritas que se levantan del piso
          const an = rand(0, TAU), r = rand(.8, 3.5), gy = groundAt(f.pos.x, f.pos.z, f.pos.y + .5);
          emit(f.pos.x + Math.cos(an) * r, gy + .05, f.pos.z + Math.sin(an) * r, 0, rand(.6, 2.2) * (1 + k), 0, Math.random() < .5 ? '#6d6560' : '#3b3532', rand(.07, .16), rand(.5, .9), -.25, 1.2);
        }
        if (once('pulso1', t, .75)) { ringAt(new V3(f.pos.x, groundAt(f.pos.x, f.pos.z, f.pos.y + .5) + .06, f.pos.z), COL, 2.4, .35); sfx('an_hit_heavy', f.pos, .45); if (local) G.shake = Math.max(G.shake, .12); }
        if (once('pulso2', t, 1.12)) { ringAt(new V3(f.pos.x, groundAt(f.pos.x, f.pos.z, f.pos.y + .5) + .06, f.pos.z), COL, 3.4, .35); if (local) G.shake = Math.max(G.shake, .2); }
        if (once('brillo', t, 1.24)) { animeEyeGlint(vis, '#ffffff', .3); sfx('tsb_glint', f.pos, 1); }
        if (local && t > .3) G.shake = Math.max(G.shake, .03 + k * .08);
        return;
      }
      // ---------------- estallido ----------------
      if (once('boom', t, T_BOOM)) {
        const gy = groundAt(f.pos.x, f.pos.z, f.pos.y + .5), P0 = new V3(f.pos.x, gy, f.pos.z);
        try { VFXTSB.explosion(P0, { scale: 1.15, pal: 'redbird', frameCol: COL }); } catch (e) { }
        rbScorchCrater(f.pos, COL, 5);
        lightColumn(P0, COL, 40, { r: 1.6, dur: .9 });
        rbPlayOpticSfx('cannon', f.pos, 1); sfx('ult', f.pos, 1);
        if (local) { G.shake = Math.max(G.shake, .7); G.fovKick = Math.max(G.fovKick || 0, 10); G.slowT = Math.max(G.slowT || 0, .12); }
        // el rayo al cielo
        rayo = new THREE.Group();
        rOut = new THREE.Mesh(new THREE.BoxGeometry(1.5, 90, 1.5), glowMat(COL, .7));
        rCore = new THREE.Mesh(new THREE.BoxGeometry(.6, 90, .6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        rOut.position.y = rCore.position.y = 45; rayo.add(rOut, rCore); scene.add(rayo);
        // título del despertar (como en la cinemática)
        try {
          const tt = $('cinetitle'); tt.style.setProperty('--cc', COL);
          $('ctwho').textContent = `${f.ch.name.toUpperCase()} · ${f.ch.title.toUpperCase()}`; $('ctult').textContent = f.ch.ult.n.toUpperCase();
          if (local) { tt.classList.remove('show'); void tt.offsetWidth; tt.classList.add('show'); }
        } catch (e) { }
        // los que están pegados salen volando
        for (const g of enemiesOf(f)) {
          if (!g.alive || g.isBoss) continue;
          const dx = g.pos.x - f.pos.x, dz = g.pos.z - f.pos.z, d = Math.hypot(dx, dz);
          if (d > 7) continue;
          const dir = d > 1e-3 ? new V3(dx / d, 0, dz / d) : fwd(f.yaw);
          if (g.remote) applyHit(f, g, { dmg: 1, kb: 15, up: 5, ragdoll: .8, guardBreak: true, color: COL, dir });
          else { g.vel.x = dir.x * 15; g.vel.z = dir.z * 15; g.vel.y = Math.max(g.vel.y, 5); g.onGround = false; g.blocking = false; startRagdoll(g, .8); }
        }
      }
      if (local) {   // la luz vuelve de a poco después del estallido
        const k = clamp((t - T_BOOM) / 1.1, 0, 1);
        HEMI.intensity = atm.hemi * (.45 + .55 * k); sun.intensity = atm.sun * (.35 + .65 * k);
      }
      const prevAwak = f.awak; f.awak = Math.max(f.awak, 1); updateAura(f, dt, t); f.awak = prevAwak;
      if (t < T_CORTE && rayo) {
        const u = (t - T_BOOM) / (T_CORTE - T_BOOM), grueso = (u < .1 ? 1.4 - u * 4 : 1 - u * .35) * (1 + Math.sin(t * 55) * .12);
        rayo.position.copy(vis); rayo.scale.set(grueso, 1, grueso);
        brillo(.35 + .15 * Math.sin(t * 22));
        if (local) G.shake = Math.max(G.shake, .18);
        if (Math.random() < dt * 30) {   // escombros que suben con el rayo y chispas que caen
          const an = rand(0, TAU), r = rand(1, 4), gy = groundAt(f.pos.x, f.pos.z, f.pos.y + .5);
          emit(f.pos.x + Math.cos(an) * r, gy + .1, f.pos.z + Math.sin(an) * r, 0, rand(4, 9), 0, Math.random() < .6 ? '#3b3532' : '#6d6560', rand(.1, .2), rand(.6, 1), .4, .5);
          emit(vis.x + rand(-.4, .4), vis.y + rand(2, 8), vis.z + rand(-.4, .4), rand(-3, 3), rand(-2, 1), rand(-3, 3), Math.random() < .5 ? '#ffffff' : COL, rand(.05, .09), rand(.3, .5), 1, 1);
        }
      }
      if (once('corte', t, T_CORTE)) {
        quitarRayo();
        ringAt(vis, COL, 2, .3, 'face', f.yaw); sfx('zap', f.pos, .9);
        burst(vis, 12, '#ffffff', 6, .1, .25, 0);
      }
      if (t > T_CORTE) brillo(.12 * (1 - (t - T_CORTE) / (DUR - T_CORTE)));
    },
    onEnd() {
      quitarRayo(); brillo(0);
      if (local) { HEMI.intensity = atm.hemi; sun.intensity = atm.sun; try { $('cinetitle').classList.remove('show'); } catch (e) { } }
      if (f.alive) { runUlt(f, true); G.fovKick = Math.max(G.fovKick || 0, 7); }
    },
  });
});
