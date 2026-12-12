/* Habilidad 1: Tridente Traicionero · personaje: gato · movimiento: gtTridente
   Lanza el tridente como jabalina. Si pega, aparece junto al rival, lo empala, lo levanta clavado en las puntas
   y lo estrella contra el piso. Si falla, se teletransporta igual hasta donde se clavó (sirve para escapar).
   Remate (vida baja): al empalarlo lo cristaliza y estalla. */
CF.mover('gtTridente', function (f, o) {
  const col = o.color || GT_COL, dmg = o.dmg || 6;
  gtEquipar(f, 'tridente');
  let vic = null, D = null, lanzado = false;

  const empalar = (tg, dir) => {
    const F = dir.clone(); let rem = false, alto = false;
    const yawG = Math.atan2(F.x, F.z);
    gtTeleport(f, new V3(tg.pos.x - F.x * 1.35, tg.pos.y, tg.pos.z - F.z * 1.35), yawG);
    if (f.spear) f.spear.visible = true;
    if (!tg.remote) grabVictimStart(f, tg, 'h1_empalar_victima', 1.4);
    const base = tg.pos.clone();
    startAction(f, {
      name: 'gtTridenteEmpalar', bbClip: 'h1_empalar', bbStart: 0, dur: .8, noControl: true, lockYaw: true, armor: true, speedMul: 0,
      onNet: gtNetCristal,
      steps: [
        { at: .12, fn: () => {
          const p = chestOf(tg);
          if (gtRematar(f, tg, F, o.remate || 16, { gb: true })) { rem = true; return; }
          gtHitMarca(f, tg, { dmg: 4, kb: 0, up: 0, stun: 1.2, guardBreak: true, dir: F, color: col, hitstop: .08, shake: .3 });
          gtGolpe(p, true); burst(p, 14, GT_ORO, 6, .1, .3, -.1);
          try { sfx('an_shing', p, .8); } catch (e) { }
        } },
        { at: .58, fn: () => {
          if (rem || !tg.alive) return;
          if (!tg.remote) grabVictimRelease(f, tg);
          const p = new V3(tg.pos.x, groundAt(tg.pos.x, tg.pos.z, tg.pos.y + 1), tg.pos.z);
          applyHit(f, tg, { dmg: 6, kb: 9, up: 2, ragdoll: 1.3, guardBreak: true, dir: F, color: col, hitstop: .1, shake: .5, sound: 'heavy' });
          gtImpacto(p.clone().add(new V3(0, .8, 0)), .9);
          gtFragmentos(p.clone().add(new V3(0, .2, 0)), 16, 5, { dur: 1 });
          ringAt(new V3(p.x, p.y + .1, p.z), col, 2.8, .35, 'flat');
        } },
      ],
      postPose: (a, t) => {
        if (rem || !tg.alive || t >= .58) return;
        gtVicT(tg, t);
        // clavado en las puntas: sube con el tridente
        const k = t < .12 ? 0 : Math.min(1, (t - .12) / .24);
        const y = groundAt(base.x, base.z, base.y + 1) + k * k * 1.7;
        gtSujetar(tg, new V3(f.pos.x + F.x * (1.35 - k * .2), y, f.pos.z + F.z * (1.35 - k * .2)), Math.atan2(-F.x, -F.z));
        alto = true;
      },
      onEnd: () => { if (tg && !tg.remote && tg.cineLock === f) grabVictimRelease(f, tg); },
    });
  };

  startAction(f, {
    name: 'gtTridente', bbClip: 'h1_lanzar', bbStart: 0, dur: .55, aim: true, speedMul: .2, onNet: gtNetCristal,
    steps: [{ at: .26, fn: () => {
      lanzado = true;
      f.yaw = aimYawFor(f); const F = fwd(f.yaw);
      const from = front(f, .6, 1.6);
      const tg = findTarget(f, o.alcance || 24);
      let to;
      if (tg && tg.alive) { const c = chestOf(tg); const d = new V3(c.x - from.x, 0, c.z - from.z).normalize(); if (d.dot(F) > .55) { to = c; D = d; vic = tg; } }
      if (!to) { to = from.clone().addScaledVector(F, o.alcance || 22); to.y = groundAt(to.x, to.z, to.y) + .4; D = F.clone(); }
      // los que estén en el camino
      if (!vic) for (const g of enemiesOf(f)) { if (g.alive && g.iframes <= 0 && segDist(chestOf(g), from, to) < 1.1 + (g.hitR || 0)) { vic = g; to = chestOf(g); break; } }
      if (f.spear) f.spear.visible = false;
      const dur = Math.max(.08, from.distanceTo(to) / 60);
      try { sfx('swing', f.pos, .9); sfx('zap', f.pos, .5); } catch (e) { }
      gtTridenteVuela(from, to, dur, (p) => {
        if (!f.alive || f.action && f.action.name !== 'gtTridente' && f.action.name !== 'gtTridenteEspera') { if (f.spear) f.spear.visible = true; return; }
        if (vic && vic.alive && chestOf(vic).distanceTo(p) < 2.6 + (vic.hitR || 0)) {
          gtHitMarca(f, vic, { dmg, kb: 0, up: 0, stun: 1.0, guardBreak: false, dir: D, color: col, hitstop: .06, shake: .25 }, 1, o.remate || 16);
          gtGolpe(p, true);
          if (vic.blocking) { if (f.spear) f.spear.visible = true; return; }
          empalar(vic, D);
        } else {
          // falló: se clava y él aparece ahí
          sphereFlash(p, col, .8, .2); gtFragmentos(p, 10, 3, { dur: .8 });
          later(.08, () => { if (!f.alive) return; gtTeleport(f, new V3(p.x - D.x * .8, groundAt(p.x, p.z, p.y + 1), p.z - D.z * .8), Math.atan2(D.x, D.z)); if (f.spear) f.spear.visible = true; });
        }
      }, { escala: 1.25 });
      // si la habilidad termina antes de que llegue, espera un instante
      if (dur > .2) a_esperar(dur);
    } }],
    onEnd: () => { if (!lanzado && f.spear) f.spear.visible = true; },
  });
  function a_esperar(dur) {
    const a = f.action; if (a && a.name === 'gtTridente') a.dur = Math.max(a.dur, a.t + dur + .05);
  }
});
