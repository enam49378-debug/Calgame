/* Habilidad 2: Paso Fantasma · personaje: gato · movimiento: gtPaso
   Deja una ilusión de cristal donde estaba (estalla si un rival la toca), se vuelve invisible, avanza a toda velocidad
   y reaparece a la espalda del rival más cercano para clavarle el tridente. Desde atrás no se puede bloquear.
   Remate (vida baja): la estocada lo cristaliza. */
CF.mover('gtPaso', function (f, o) {
  const col = o.color || GT_COL;
  gtEquipar(f, 'punal');
  const F0 = fwd(aimYawFor(f));
  let tg = null, ilu = null, oculto = false;
  const mostrar = () => { if (oculto) { f.cineHide = false; oculto = false; } };

  startAction(f, {
    name: 'gtPaso', bbClip: 'h2_paso', bbStart: 0, dur: .78, aim: true, noControl: true, speedMul: 0, armor: true,
    onNet: gtNetCristal,
    steps: [
      { at: .10, fn: () => {
        // la ilusión trampa
        const p0 = f.pos.clone();
        ilu = gtIlusion(f, p0, f.yaw, o.vidaIlusion || 3.2, {
          op: .6,
          tick: (h) => {
            if (!h.vivo || f.remote) return;
            for (const g of enemiesOf(f)) if (g.alive && Math.hypot(g.pos.x - h.pos.x, g.pos.z - h.pos.z) < 1.7) { boom(h); return; }
          },
        });
        function boom(h) {
          const c = new V3(h.pos.x, h.pos.y + 1, h.pos.z); h.romper(7);
          gtImpacto(c, .8);
          for (const g of enemiesOf(f)) if (g.alive && chestOf(g).distanceTo(c) < 3 + (g.hitR || 0))
            gtHitMarca(f, g, { dmg: o.dmgIlusion || 7, kb: 10, up: 7, ragdoll: .8, guardBreak: true, color: col, hitstop: .08, shake: .4, dir: new V3(g.pos.x - c.x, 0, g.pos.z - c.z).normalize() });
        }
        // se esfuma
        f.cineHide = true; oculto = true;
        f.iframes = Math.max(f.iframes, .45);
        burst(chestOf(f), 18, GT_GLOW, 6, .1, .3, -.1);
        try { sfx('tp', f.pos, .9); } catch (e) { }
      } },
      { at: .38, fn: () => {
        // reaparece a la espalda del más cercano (desde donde terminó el avance)
        let best = null, bd = o.alcance || 8;
        for (const g of enemiesOf(f)) { if (!g.alive || g.isBoss) continue; const d = dist2d(f, g); if (d < bd) { bd = d; best = g; } }
        tg = best;
        if (tg) {
          const back = fwd(tg.yaw);   // detrás = contrario a donde mira
          const p = new V3(tg.pos.x - back.x * 1.3, tg.pos.y, tg.pos.z - back.z * 1.3);
          p.y = groundAt(p.x, p.z, p.y + 1);
          f.pos.copy(p); f.yaw = yawTo(f, tg);
        }
        mostrar();
        const c = chestOf(f); burst(c, 18, GT_GLOW, 6, .1, .35, -.1); sphereFlash(c, col, .9, .14);
        try { sfx('tp', f.pos, .9); } catch (e) { }
      } },
      { at: .50, fn: () => {
        const F = fwd(f.yaw), p = front(f, 1.5, 1.2);
        try { sfx('swing', f.pos, .9); } catch (e) { }
        if (tg && tg.alive && dist2d(f, tg) < 3.2) {
          if (gtRematar(f, tg, F, o.remate || 15, { gb: true })) return;
          gtHitMarca(f, tg, { dmg: o.dmg || 9, kb: 9, up: 5, ragdoll: .7, stun: .5, guardBreak: true, dir: F, color: col, hitstop: .1, shake: .45 });
          gtImpacto(chestOf(tg), .8);
        } else hitArea(f, p, 1.6, { dmg: o.dmg || 9, kb: 8, up: 4, stun: .4, color: col, set: new Set() });
      } },
    ],
    tick: (a, t, dt) => {
      if (t >= .10 && t < .38 && !f.remote) {
        // avance invisible
        f.vel.x = F0.x * 34; f.vel.z = F0.z * 34;
        if (Math.random() < .8) emit(f.pos.x + rand(-.3, .3), f.pos.y + rand(.3, 1.6), f.pos.z + rand(-.3, .3), 0, rand(0, .6), 0, Math.random() < .3 ? GT_ORO : GT_COL, rand(.06, .1), .3, 0, 1);
      } else if (t >= .38 && !f.remote) { f.vel.x *= .5; f.vel.z *= .5; }
    },
    onEnd: () => mostrar(),
  });
});
