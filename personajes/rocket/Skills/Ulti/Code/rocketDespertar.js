/* Despertar de Rocket: Chara toma el control (en el mismo mapa, estilo Battlegrounds)
   game.js lo llama al activar la ulti porque existe MOVES['rocketDespertar'].
   Secuencia (2.85s):
     0.00–1.18  Rocket intenta resistirse mientras el Alma Roja late con fuerza y oscurece la arena.
     1.18       POSESIÓN: Chara domina a Rocket (ojos rojos, sombra en el rostro, sonrisa =) y aparece el Cuchillo Real).
     1.62       ESTALLIDO: Tajo gigante en X carmesí y onda de Determinación (LV 20).
     2.85       Empieza el Despertar completo de Chara. */
CF.mover('rocketDespertar', function (f) {
  try { javiActivateVoice(f, true); } catch (e) { }
  const COL = '#ff1133', DUR = 2.85, T_TAKE = 1.18, T_BOOM = 1.62;
  f.vel.x = f.vel.z = 0; f.blocking = false;
  f.iframes = Math.max(f.iframes, DUR + .4);
  f._charaHeart = true;
  const local = !!f.isPlayer;
  const atm = { hemi: HEMI.intensity, sun: sun.intensity };
  const flags = {};
  const once = (k, t, T) => { if (!flags[k] && t >= T) { flags[k] = true; return true; } return false; };
  const brillo = v => { if (f.model && f.model.mats) f.model.mats.forEach(m => { if (m.emissive) m.emissive.set(COL).multiplyScalar(v); }); };

  const _p = new V3(), _l = new V3();
  const ez = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
  const sm = k => { const u = clamp(k, 0, 1); return u * u * (3 - 2 * u); };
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
    if (t < T_TAKE) {
      // Acercamiento tenso hacia el rostro de Rocket mientras el alma late
      const k = sm(t / T_TAKE);
      place(-.35 + k * .35, 5.2 - k * 2.5, 1.15 + k * .5, 1.45 + k * .25);
      return 46 - k * 14;
    }
    if (t < T_BOOM) {
      // Primer plano dramático de los ojos rojos y la sonrisa de Chara
      const k = ez((t - T_TAKE) / (T_BOOM - T_TAKE));
      place(.05 + k * .15, 2.55 - k * .25, 1.65, 1.72);
      return 30 - k * 4;
    }
    if (t < 2.25) {
      // Plano abierto contrapicado del tajo carmesí en X
      const k = ez((t - T_BOOM) / .35);
      place(.2 + k * .35, 2.6 + k * 5.2, .7 + k * .5, 1.65 + k * .4);
      return 34 + k * 26;
    }
    // Regreso suave detrás de Rocket-Chara
    const k = sm((t - 2.25) / (DUR - 2.25));
    const pitch = .22, dG = cam.dist * Math.cos(pitch), hG = 1.7 + Math.sin(pitch) * cam.dist;
    place(.55 + (Math.PI - .55) * k, 7.8 + (dG - 7.8) * k, 1.2 + (hG - 1.2) * k, 2.05 + (1.7 - 2.05) * k);
    return 60 + (cam.fov - 60) * k;
  };

  if (local) {
    document.body.classList.add('cine');
    G.camScript = {
      fn(dt) {
        const a = f.action;
        if (!f.alive || !a || a.name !== 'rkAwaken') return false;
        let fov = shot(a.t); fit();
        if (G.shake > 0) { const s = G.shake * .32; _p.x += rand(-s, s); _p.y += rand(-s, s); _p.z += rand(-s, s); G.shake = Math.max(0, G.shake - dt * 2.2); }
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
    name: 'rkAwaken', bbClip: 'despertar_accion', bbStart: 0, dur: DUR,
    noControl: true, armor: true, speedMul: 0, eyes: false,
    tick(a, t, dt) {
      f.vel.x = f.vel.z = 0;
      const gy = groundAt(f.pos.x, f.pos.z, f.pos.y + .5);
      if (t < T_TAKE) {
        const k = clamp(t / T_TAKE, 0, 1);
        if (local) {
          HEMI.intensity = atm.hemi * (1 - .62 * k);
          sun.intensity = atm.sun * (1 - .72 * k);
          G.shake = Math.max(G.shake, .02 + k * .08);
        }
        brillo(.04 + k * .15);
        if (once('resist', t, .15)) {
          popText(chestOf(f), '...¿Rocket?', '#ff8fa3', 19);
          ringAt(new V3(f.pos.x, gy + .08, f.pos.z), COL, 2.4, .55, 'flat');
          sfx('ult', f.pos, .65);
        }
        if (Math.random() < dt * 28) {
          emit(f.pos.x + rand(-1.4, 1.4), gy + rand(.1, 1.8), f.pos.z + rand(-1.4, 1.4),
            rand(-.3, .3), rand(1.5, 3.8), rand(-.3, .3), Math.random() < .65 ? COL : '#140006', rand(.1, .2), .45, -.1, 1);
        }
      } else if (t < T_BOOM) {
        if (once('takeover', t, T_TAKE)) {
          // ¡Chara toma el control de Rocket!
          f._charaFace = true;
          f._charaKnife = true;
          if (f.spear) { f.spear.visible = true; setSpear(f, true); }
          a.eyes = true;
          brillo(.45);
          if (local) { G.shake = Math.max(G.shake, .38); G.fovKick = 8; }
          const c = chestOf(f);
          ringAt(c, COL, 4.2, .35, 'face');
          impactStar(c, COL, 3.0, .28);
          burst(c, 26, COL, 9, .14, .45, 0);
          sfx('draw', f.pos, 1.0);
          sfx('slash', f.pos, .95);
          popText(new V3(c.x, c.y + .55, c.z), 'Desde ahora... YO tengo el control.', '#ff1e38', 22);
          try {
            const tt = $('cinetitle'); tt.style.setProperty('--cc', COL);
            $('ctwho').textContent = `${f.ch.name.toUpperCase()} · ${f.ch.title.toUpperCase()}`;
            $('ctult').textContent = f.ch.ult.n.toUpperCase();
            if (local) { tt.classList.remove('show'); void tt.offsetWidth; tt.classList.add('show'); }
          } catch (e) { }
        }
      } else {
        if (once('boom', t, T_BOOM)) {
          const c = chestOf(f), F = fwd(f.yaw), R = rightOf(f.yaw);
          if (local) { G.shake = Math.max(G.shake, .55); G.fovKick = 12; }
          // Tajo carmesí gigante en X al liberar la Ruta Genocida
          slashLine(new V3(c.x - R.x * 3.8, c.y + 2.4, c.z - R.z * 3.8), new V3(c.x + R.x * 3.8, c.y - 1.2, c.z + R.z * 3.8), COL, .55, .42);
          slashLine(new V3(c.x + R.x * 3.8, c.y + 2.4, c.z + R.z * 3.8), new V3(c.x - R.x * 3.8, c.y - 1.2, c.z - R.z * 3.8), '#ffffff', .35, .24);
          ringAt(new V3(f.pos.x, gy + .1, f.pos.z), COL, 7.5, .5, 'flat');
          ringAt(c, '#ffffff', 5.2, .35, 'face');
          burst(c, 36, COL, 12, .16, .6, 0);
          sfx('hit', f.pos, 1.0);
          popText(new V3(c.x, c.y + .7, c.z), 'LV 20  =)', '#ff1133', 26);
          // Empuje defensivo suave a enemigos pegados
          for (const g of enemiesOf(f)) {
            if (g.alive && dist2d(f.pos, g.pos) < 5.5) {
              applyHit(f, g, { dmg: 2.5, kb: 10, up: 3.5, stun: .45, color: COL, hitstop: .04, shake: .25, noCounter: true });
            }
          }
        }
        const k = clamp((t - T_BOOM) / (DUR - T_BOOM), 0, 1);
        if (local) {
          HEMI.intensity = atm.hemi * (.38 + .62 * k);
          sun.intensity = atm.sun * (.28 + .72 * k);
        }
        brillo(.22 * (1 - k));
      }
    },
    onEnd() {
      f._charaHeart = false;
      f._charaFace = false;
      f._charaKnife = false;
      brillo(0);
      if (local) {
        HEMI.intensity = atm.hemi;
        sun.intensity = atm.sun;
        document.body.classList.remove('cine');
        try { $('cinetitle').classList.remove('show'); } catch (e) { }
        if (G.camScript) G.camScript = null;
        cam.yaw = f.yaw; cam.pitch = .22;
      }
      if (f.alive) {
        runUlt(f, true);
        G.fovKick = Math.max(G.fovKick || 0, 7);
      }
    },
  });
});
