/* Despertar 2: Ejército de Ilusiones · personaje: gato · movimiento: gtEjercito
   Abre los brazos y salen seis copias de cristal con tridente. Cada una persigue a un rival distinto, lo apuñala
   y se rompe en cristales (deja Marca del Engaño). Remate (vida baja): la estocada de la copia lo cristaliza. */
CF.mover('gtEjercito', function (f, o) {
  const col = o.color || GT_COL, N = o.n || 6;
  gtSacar(f);
  startAction(f, {
    name: 'gtEjercito', bbClip: 'a2_ejercito', bbStart: 0, dur: 1.05, aim: true, noControl: true, speedMul: 0, armor: true,
    onNet: gtNetCristal,
    steps: [{ at: .32, fn: () => {
      const rivales = enemiesOf(f).filter(g => g.alive && dist2d(f, g) < (o.alcance || 26)).sort((a, b) => dist2d(f, a) - dist2d(f, b));
      ringAt(new V3(f.pos.x, f.pos.y + .1, f.pos.z), col, 3.2, .45, 'flat');
      burst(chestOf(f), 30, GT_GLOW, 8, .12, .4, -.1);
      try { sfx('tp', f.pos, 1); sfx('an_shing', f.pos, .6); } catch (e) { }
      if (involvesPlayerNear(f)) G.shake = Math.max(G.shake || 0, .3);
      for (let i = 0; i < N; i++) {
        const an = f.yaw + (i - (N - 1) / 2) * .55, p = new V3(f.pos.x + Math.sin(an) * 2.4, f.pos.y, f.pos.z + Math.cos(an) * 2.4);
        p.y = groundAt(p.x, p.z, f.pos.y + 1);
        const obj = rivales.length ? rivales[i % rivales.length] : null;
        let dir = fwd(an), viva = 0;
        gtIlusion(f, p, an, o.vida || 2.6, {
          op: .62, romperAlFinal: true,
          tick: (h, k, dt) => {
            if (!h.vivo) return;
            viva += dt;
            if (viva < .12) return;
            const tgt = obj && obj.alive ? obj : null;
            if (tgt) { const dx = tgt.pos.x - h.pos.x, dz = tgt.pos.z - h.pos.z, d = Math.hypot(dx, dz) || 1; dir.set(dx / d, 0, dz / d);
              if (d < 1.4) {
                if (!f.remote) {
                  if (!gtRematar(f, tgt, dir, o.remate || 16, { gb: true }))
                    gtHitMarca(f, tgt, { dmg: o.dmg || 5.5, kb: 8, up: 6, ragdoll: .7, guardBreak: true, dir: dir.clone(), color: col, hitstop: .06, shake: .3 });
                }
                gtGolpe(chestOf(tgt), true); h.romper(6); return;
              } }
            const sp = o.velocidad || 15;
            h.pos.x += dir.x * sp * dt; h.pos.z += dir.z * sp * dt; h.pos.y = groundAt(h.pos.x, h.pos.z, h.pos.y + 1);
            h.obj.rotation.y = Math.atan2(dir.x, dir.z);
          },
        });
      }
    } }],
  });
});
