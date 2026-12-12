/* Despertar de elGatopro300 (activación de la ulti) · movimiento: gatoDespertar
   game.js lo usa solo al activar la ulti (busca MOVES[id + 'Despertar']).
   Estilo battlegrounds: en el mismo mapa, con cámara propia (solo para quien la activa) y efectos en capas.
   Tiempos = clip despertar_activacion (tools/autor_gato_anime.py):
     0.00 guardia · 0.32 tridente vertical delante, cabeza baja
     0.32–1.24 carga: baja la luz, llamas verdes suben en espiral, runas doradas en el piso, la corona brilla
     1.24 se encoge · 1.36 ESTALLIDO: tridente al cielo, columna de luz, aparecen seis ilusiones en círculo
     1.36–2.10 las ilusiones lo rodean · 2.10 se rompen en cristales · 2.80 empieza el despertar */
CF.mover('gatoDespertar', function (f) {
  try { javiActivateVoice(f, true); } catch (e) { }
  const COL = GT_COL, DUR = 2.8, T_BOOM = 1.36, T_ROMPE = 2.1;
  gtEquipar(f, 'tridente');
  f.vel.x = f.vel.z = 0; f.blocking = false;
  f.iframes = Math.max(f.iframes, DUR + .35);
  const local = !!f.isPlayer;
  const atm = { hemi: HEMI.intensity, sun: sun.intensity };
  const flags = {}, ilus = [];
  const once = (k, t, T) => { if (!flags[k] && t >= T) { flags[k] = true; return true; } return false; };
  const brillo = v => { if (f.model && f.model.mats) f.model.mats.forEach(m => { if (m.emissive) m.emissive.set(COL).multiplyScalar(v); }); };
  const corona = () => { const p = chestOf(f); p.y += .95; return p; };

  // ---------- cámara (igual que la de Redbird, con otros planos) ----------
  const _p = new V3(), _l = new V3();
  const ez = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3), sm = k => { const u = clamp(k, 0, 1); return u * u * (3 - 2 * u); };
  const place = (ang, d, h, lookH) => {
    const F = fwd(f.yaw), R = rightOf(f.yaw), c = Math.cos(ang), s = Math.sin(ang);
    _p.set(f.pos.x + (F.x * c + R.x * s) * d, f.pos.y + h, f.pos.z + (F.z * c + R.z * s) * d);
    _l.set(f.pos.x, f.pos.y + lookH, f.pos.z);
  };
  const fit = () => {
    const gy = groundAt(_p.x, _p.z, f.pos.y + 1.8);
    if (gy > f.pos.y + 1.2) _p.lerpVectors(_l, _p, .35);
    else if (_p.y < gy + .25) _p.y = gy + .25;
    const wt = citySegment(_l, _p, .25, true);
    if (wt < 1) _p.lerpVectors(_l, _p, Math.max(.28, wt - .06));
  };
  const shot = t => {
    if (t < 1.24) { const k = sm(t / 1.24); place(-.5 + k * .3, 6 - k * 2, 1.0 + k * .5, 1.4 + k * .3); return 44 - k * 8; }   // gira despacio desde abajo
    if (t < T_BOOM) { const k = ez((t - 1.24) / .12); place(-.2, 4 - k * .6, 1.7, 1.85); return 34 - k * 4; }                // la corona
    if (t < T_ROMPE) { const k = ez((t - T_BOOM) / .3), k2 = sm((t - T_BOOM) / (T_ROMPE - T_BOOM)); place(-.2 + k2 * .5, 2.5 + k * 6, .4 + k * .6, 1.8 + k * 1.2); return 32 + k * 30; }   // contrapicado amplio con las ilusiones
    const k = sm((t - T_ROMPE) / (DUR - T_ROMPE)), pitch = .22, dG = cam.dist * Math.cos(pitch), hG = 1.7 + Math.sin(pitch) * cam.dist;
    const a0 = .3, a1 = Math.PI;
    place(a0 + (a1 - a0) * k, 8.5 + (dG - 8.5) * k, 1 + (hG - 1) * k, 3 + (1.7 - 3) * k); return 62 + (cam.fov - 62) * k;
  };
  if (local) {
    document.body.classList.add('cine');
    G.camScript = {
      fn(dt) {
        const a = f.action;
        if (!f.alive || !a || a.name !== 'gtAwaken') return false;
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
    name: 'gtAwaken', bbClip: 'despertar_activacion', bbStart: 0, dur: DUR,
    noControl: true, armor: true, speedMul: 0, eyes: false,
    tick(a, t, dt) {
      f.vel.x = f.vel.z = 0;
      a.eyes = t >= .32;
      const gy = groundAt(f.pos.x, f.pos.z, f.pos.y + .5);
      if (t < T_BOOM) {
        const k = clamp((t - .32) / (T_BOOM - .32), 0, 1);
        if (local) { HEMI.intensity = atm.hemi * (1 - .55 * k); sun.intensity = atm.sun * (1 - .65 * k); G.shake = Math.max(G.shake, t > .32 ? .03 + k * .07 : 0); }
        brillo(.03 + k * .14);
        if (once('carga', t, .32)) { try { sfx('an_elec_charge', f.pos, .8); sfx('tp', f.pos, .6); } catch (e) { } ringAt(new V3(f.pos.x, gy + .06, f.pos.z), GT_ORO, 2.6, .5, 'flat'); }
        // llamas verdes que suben en espiral
        if (t > .32) for (let i = 0; i < 2; i++) if (Math.random() < dt * (30 + 70 * k)) {
          const an = t * 7 + i * Math.PI + rand(-.3, .3), r = 1.3 - k * .4;
          emit(f.pos.x + Math.cos(an) * r, gy + rand(0, .4), f.pos.z + Math.sin(an) * r, -Math.sin(an) * 1.5, rand(2.5, 4.5) * (1 + k), Math.cos(an) * 1.5, Math.random() < .25 ? GT_ORO : Math.random() < .5 ? COL : GT_GLOW, rand(.1, .18), rand(.45, .7), -.2, 1.4);
        }
        // la corona junta la energía
        if (t > .6 && Math.random() < dt * 30 * k) { const c = corona(), an = rand(0, TAU), r = rand(1.2, 2.4), p = new V3(c.x + Math.cos(an) * r, c.y + rand(-.6, 1), c.z + Math.sin(an) * r), v = c.clone().sub(p).multiplyScalar(3.4); emit(p.x, p.y, p.z, v.x, v.y, v.z, Math.random() < .4 ? '#ffffff' : GT_ORO, rand(.05, .09), .3, 0, 0); }
        if (once('pulso', t, .9)) { ringAt(new V3(f.pos.x, gy + .06, f.pos.z), COL, 3.4, .4, 'flat'); if (local) G.shake = Math.max(G.shake, .15); }
        if (once('brillo', t, 1.2)) { try { animeEyeGlint(corona(), '#ffffff', .3); sfx('tsb_glint', f.pos, 1); } catch (e) { } }
        return;
      }
      if (once('boom', t, T_BOOM)) {
        const P0 = new V3(f.pos.x, gy, f.pos.z);
        try { VFXTSB.explosion(P0, { scale: 1.1, pal: 'gato', frameCol: COL }); } catch (e) { }
        lightColumn(P0, COL, 40, { r: 1.5, dur: .9 });
        gtFragmentos(new V3(P0.x, P0.y + 1.2, P0.z), 40, 9, { dur: 1.6 });
        ringAt(new V3(P0.x, P0.y + .08, P0.z), GT_ORO, 5, .5, 'flat');
        try { sfx('ult', f.pos, 1); sfx('an_shing', f.pos, 1); } catch (e) { }
        if (local) { G.shake = Math.max(G.shake, .7); G.fovKick = Math.max(G.fovKick || 0, 10); G.slowT = Math.max(G.slowT || 0, .12); }
        // seis ilusiones aparecen alrededor
        for (let i = 0; i < 6; i++) {
          const an = f.yaw + i / 6 * TAU + Math.PI / 6, p = new V3(f.pos.x + Math.sin(an) * 3.2, 0, f.pos.z + Math.cos(an) * 3.2);
          p.y = groundAt(p.x, p.z, f.pos.y + 1);
          ilus.push(gtIlusion(f, p, an + Math.PI, T_ROMPE - T_BOOM + .3, { op: .5 }));
        }
        try {
          const tt = $('cinetitle'); tt.style.setProperty('--cc', COL);
          $('ctwho').textContent = `${f.ch.name.toUpperCase()} · ${f.ch.title.toUpperCase()}`; $('ctult').textContent = f.ch.ult.n.toUpperCase();
          if (local) { tt.classList.remove('show'); void tt.offsetWidth; tt.classList.add('show'); }
        } catch (e) { }
        for (const g of enemiesOf(f)) {
          if (!g.alive || g.isBoss) continue;
          const dx = g.pos.x - f.pos.x, dz = g.pos.z - f.pos.z, d = Math.hypot(dx, dz);
          if (d > 7) continue;
          const dir = d > 1e-3 ? new V3(dx / d, 0, dz / d) : fwd(f.yaw);
          if (g.remote) applyHit(f, g, { dmg: 1, kb: 15, up: 5, ragdoll: .8, guardBreak: true, color: COL, dir });
          else { g.vel.x = dir.x * 15; g.vel.z = dir.z * 15; g.vel.y = Math.max(g.vel.y, 5); g.onGround = false; g.blocking = false; startRagdoll(g, .8); }
        }
      }
      if (local) { const k = clamp((t - T_BOOM) / 1.1, 0, 1); HEMI.intensity = atm.hemi * (.45 + .55 * k); sun.intensity = atm.sun * (.35 + .65 * k); }
      const prevAwak = f.awak; f.awak = Math.max(f.awak, 1); updateAura(f, dt, t); f.awak = prevAwak;
      if (t < T_ROMPE) {
        brillo(.3 + .12 * Math.sin(t * 22));
        if (local) G.shake = Math.max(G.shake, .12);
        if (Math.random() < dt * 30) { const an = rand(0, TAU), r = rand(.6, 3); emit(f.pos.x + Math.cos(an) * r, gy + .1, f.pos.z + Math.sin(an) * r, 0, rand(3, 7), 0, Math.random() < .5 ? COL : GT_ORO, rand(.08, .15), rand(.5, .9), .3, 1); }
      }
      if (once('rompe', t, T_ROMPE)) { for (const h of ilus) h.romper(6); try { sfx('an_shing', f.pos, 1); } catch (e) { } if (local) G.shake = Math.max(G.shake, .35); }
      if (t > T_ROMPE) brillo(.12 * (1 - (t - T_ROMPE) / (DUR - T_ROMPE)));
    },
    onEnd() {
      brillo(0);
      for (const h of ilus) if (h.vivo) h.romper(3);
      if (local) { HEMI.intensity = atm.hemi; sun.intensity = atm.sun; try { $('cinetitle').classList.remove('show'); } catch (e) { } }
      if (f.alive) { runUlt(f, true); G.fovKick = Math.max(G.fovKick || 0, 7); }
    },
  });
});
