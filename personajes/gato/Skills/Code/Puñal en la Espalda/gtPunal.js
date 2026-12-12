/* Habilidad 3: Puñal en la Espalda · personaje: gato · movimiento: gtPunal
   Se lanza a agarrarlo... pero el que lo agarra es una ilusión que se rompe en cristales. El verdadero ya está detrás:
   lo sujeta del hombro, lo apuñala tres veces con el tridente y lo despide de una patada. No se puede bloquear.
   Remate (vida baja): la tercera puñalada lo cristaliza. */
CF.mover('gtPunal', function (f, o) {
  const col = o.color || GT_COL;
  gtEquipar(f, 'punal');
  let tg = null, D = null, rem = false, fallo = false;
  const soltar = () => { if (tg && !tg.remote && tg.cineLock === f) grabVictimRelease(f, tg); };
  const punalada = (n) => {
    if (!tg || !tg.alive || rem) return;
    const p = chestOf(tg);
    if (n === 3 && gtRematar(f, tg, D.clone().negate(), o.remate || 18, { gb: true })) { rem = true; soltar(); return; }
    gtHitMarca(f, tg, { dmg: o.dmgPunal || 3.2, kb: 0, up: 0, stun: 1.2, guardBreak: true, dir: D.clone().negate(), color: col, hitstop: .06, shake: .25, noRC: true }, 1, o.remate || 18);
    gtGolpe(p, n === 3); burst(p, 10, GT_ORO, 5, .08, .25, -.1);
    try { sfx('an_shing', p, .6 + n * .1); } catch (e) { }
  };

  startAction(f, {
    name: 'gtPunal', bbClip: 'h3_punal', bbStart: 0, dur: 1.45, aim: true, noControl: true, speedMul: 0, armor: true,
    onNet: gtNetCristal,
    steps: [
      { at: .20, fn: () => {
        const F = fwd(f.yaw), c = front(f, 1.2, 1.1);
        for (const g of enemiesOf(f)) {
          if (!g.alive || g.isBoss || g.iframes > 0 || g.cineLock) continue;
          if (chestOf(g).distanceTo(c) < 1.9 + (g.hitR || 0)) { tg = g; break; }
        }
        if (!tg) { fallo = true; f.action && (f.action.dur = .5); return; }
        D = new V3(tg.pos.x - f.pos.x, 0, tg.pos.z - f.pos.z); if (D.lengthSq() < 1e-4) D.copy(F); D.normalize();
        // la ilusión que lo agarró se rompe
        const h = gtIlusion(f, f.pos.clone(), f.yaw, .3, { op: .7 }); h.romper(4);
        // el verdadero, por la espalda
        const back = new V3(tg.pos.x + D.x * 1.05, tg.pos.y, tg.pos.z + D.z * 1.05);
        back.y = groundAt(back.x, back.z, back.y + 1);
        gtTeleport(f, back, Math.atan2(-D.x, -D.z));
        if (!tg.remote) { grabVictimStart(f, tg, 'h3_punal_victima', 1.6); tg.yaw = Math.atan2(-D.x, -D.z); }
        f.iframes = Math.max(f.iframes, 1.1);
      } },
      { at: .50, fn: () => punalada(1) },
      { at: .70, fn: () => punalada(2) },
      { at: .90, fn: () => punalada(3) },
      { at: 1.14, fn: () => {
        if (fallo || rem || !tg || !tg.alive) return;
        soltar();
        const F = D.clone().negate();
        applyHit(f, tg, { dmg: o.dmg || 6, kb: 16, up: 6, ragdoll: 1.2, guardBreak: true, dir: F, color: col, hitstop: .1, shake: .5, sound: 'heavy' });
        gtImpacto(chestOf(tg), .8);
      } },
    ],
    postPose: (a, t) => {
      if (!tg || rem || fallo || t < .2 || t >= 1.14 || !tg.alive) return;
      gtVicT(tg, t);
      const F = D.clone().negate();   // hacia donde mira Gato (la espalda del rival)
      gtSujetar(tg, new V3(f.pos.x + F.x * 1.0, groundAt(f.pos.x, f.pos.z, f.pos.y + 1), f.pos.z + F.z * 1.0), Math.atan2(F.x, F.z) + Math.PI);
      if (tg.model && tg.model.root) tg.model.root.rotation.y = Math.atan2(F.x, F.z);
    },
    onEnd: soltar,
  });
});
