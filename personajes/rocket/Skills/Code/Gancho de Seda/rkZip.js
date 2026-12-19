/* Habilidad: Paso de Determinación  ·  personaje: rocket  ·  movimiento: rkZip
   Temática Undertale (Forma Base · Alma Roja) · lógica Battlegrounds (acercamiento con agarre):
   Destella el Alma Roja y embiste. Si choca con alguien lo ATRAPA: dos cortes cruzados con el rival sujeto
   delante y una patada que lo manda a volar. Si falla, se pasa de largo y queda expuesto un instante. */
CF.mover('rkZip', function (f, o) {
  const COL = o.color || '#ff1e38';
  const tg = findTarget(f, 22);
  const DMG = o.dmg || 8;
  let presa = null, tc = 0, golpes = 0, fallo = false;
  const sujetar = (g, d) => {
    const F = fwd(f.yaw);
    g.pos.set(f.pos.x + F.x * d, Math.max(g.pos.y - .2, f.pos.y), f.pos.z + F.z * d);
    g.vel.set(0, 0, 0); g.yaw = f.yaw + Math.PI;
  };
  const golpe = i => {
    const g = presa; if (!g) return;
    const F = fwd(f.yaw), R = rightOf(f.yaw), c = chestOf(g);
    if (i < 2) {
      const s = i ? -1 : 1;
      if (g.alive) sujetar(g, 1.45);
      applyHit(f, g, { dmg: DMG * .19, stun: .8, kb: 0, dir: F, color: COL, hitstop: .05, shake: .18 });
      slashLine(new V3(c.x - R.x * 1.1 * s, c.y + .9, c.z - R.z * 1.1 * s), new V3(c.x + R.x * 1.1 * s, c.y - .8, c.z + R.z * 1.1 * s), COL, .24, .2);
      slashLine(new V3(c.x - R.x * 1.1 * s, c.y + .9, c.z - R.z * 1.1 * s), new V3(c.x + R.x * 1.1 * s, c.y - .8, c.z + R.z * 1.1 * s), '#ffffff', .12, .12);
      sfx('slash', f.pos, .85);
    } else {   // patada: suelta y manda a volar
      grabVictimRelease(f, g); presa = null;
      applyHit(f, g, { dmg: DMG * .45, kb: 14, up: 5.5, ragdoll: .9, guardBreak: true, dir: F, color: COL, hitstop: .11, shake: .42 });
      impactStar(c, COL, 2.4, .26); ringAt(c, COL, 2.8, .3, 'face');
      burst(c, 18, COL, 8, .14, .4, 0);
      sfx('hit', g.pos, 1);
    }
  };
  startAction(f, {
    name: 'rkZip', bbClip: 'habilidad_2_gancho', dur: .78, noControl: true, armor: true, aim: true,
    steps: [
      { at: .08, fn: () => {
        if (tg && tg.alive) f.yaw = yawTo(f, tg);
        ringAt(chestOf(f), COL, 2.2, .3, 'face');
        burst(chestOf(f), 14, COL, 6, .13, .32, 0);
        sfx('whoosh', f.pos, .85);
        if (typeof makePixelHeart === 'function') {   // corazón que queda atrás como rastro del dash
          const h = makePixelHeart(.9, COL);
          h.grp.position.copy(chestOf(f));
          addFx(h.grp, .42, (g, k) => { g.scale.setScalar(1 + k * .6); h.mat.opacity = .9 * (1 - k); h.hiMat.opacity = h.mat.opacity; }, h.dispose);
        }
      } },
      { at: .16, fn: () => { const F = fwd(f.yaw); f.vel.x = F.x * 34; f.vel.z = F.z * 34; if (f.onGround) f.vel.y = 3.2; } },
    ],
    tick: (a, t, dt) => {
      if (presa || golpes) {   // combo con el rival atrapado
        f.vel.x = f.vel.z = 0;
        if (presa && presa.alive) sujetar(presa, 1.45);
        const T = [.07, .22, .4];
        while (golpes < 3 && t - tc >= T[golpes]) golpe(golpes++);
        return;
      }
      if (t >= .16 && t <= .5 && !fallo) {
        if (tg && tg.alive) { f.yaw = yawTo(f, tg); const F = fwd(f.yaw); f.vel.x = F.x * 32; f.vel.z = F.z * 32; }
        if (Math.random() < dt * 40) emit(f.pos.x + rand(-.3, .3), f.pos.y + rand(.4, 1.5), f.pos.z + rand(-.3, .3), 0, .5, 0, COL, .14, .25, 0, 1);
        if (f.remote) return;
        for (const g of enemiesOf(f)) {
          if (!g.alive || g.iframes > 0 || g.cineLock || dist2d(f, g) > 2.2 || Math.abs(f.pos.y - g.pos.y) > 2.2) continue;
          const F = fwd(f.yaw), c = chestOf(g);
          const r = applyHit(f, g, { dmg: DMG * .17, stun: 1.2, kb: 0, guardBreak: true, dir: F, color: COL, hitstop: .08, shake: .3 });
          impactStar(c, COL, 1.8, .2); sfx('hit', g.pos, .8);
          if (r === true && g.alive && !g.isBoss) {
            presa = g; tc = t; golpes = 0;
            grabVictimStart(f, g, null, 1.4);
            sujetar(g, 1.45);
            f.vel.set(0, f.vel.y, 0);
            a.dur = t + .72; a.noBB = true; a.trackSrc = null;
            a.anim = [[t + .03, 'slashW', 1500], [t + .08, 'slash', 1800], [t + .16, 'slashW', 1500], [t + .23, 'slash', 1800], [t + .33, 'kick_w', 1300], [t + .41, 'kick', 1800], [t + .66, 'ninja', 600]];
            popText(c, '¡ATRAPADO!', '#ff4d6d', 17);
          } else fallo = true;
          break;
        }
      } else if (t > .5) { f.vel.x *= .86; f.vel.z *= .86; }
    },
    onEnd: () => { if (presa) { grabVictimRelease(f, presa); presa = null; } },
  });
});
