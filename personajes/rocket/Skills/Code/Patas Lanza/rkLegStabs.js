/* Habilidad (Despertar · Chara): Corte Infinito  ·  personaje: rocket  ·  movimiento: rkLegStabs
   Lógica Battlegrounds (entrada + ráfaga atrapando): Chara se lanza hacia adelante con el Cuchillo Real.
   Si alcanza a alguien lo ATRAPA y lo mantiene delante con 6 tajos rojos en X; el último rompe guardia
   y lo manda a volar. Si no alcanza a nadie, frena y queda expuesta. */
CF.mover('rkLegStabs', function (f, o) {
  const COL = '#ff1133';
  const tg = findTarget(f, 10);
  let n = 0, presa = null, tc = -1, fallo = false;
  const sujetar = g => {
    const F = fwd(f.yaw);
    g.pos.set(f.pos.x + F.x * 1.7, Math.max(g.pos.y - .2, f.pos.y), f.pos.z + F.z * 1.7);
    g.vel.set(0, 0, 0); g.yaw = f.yaw + Math.PI;
  };
  const soltar = () => { if (presa) { grabVictimRelease(f, presa); presa = null; } };
  const tajo = (a, last) => {
    const F = fwd(f.yaw), R = rightOf(f.yaw);
    const c = presa ? chestOf(presa) : front(f, last ? 2.8 : 2.3, 1.25);
    const sg = n % 2 ? 1 : -1, w = last ? 3.2 : 2.1, h = last ? 1.8 : 1.15;
    const A = new V3(c.x - R.x * w * sg, c.y + h, c.z - R.z * w * sg), B = new V3(c.x + R.x * w * sg, c.y - h, c.z + R.z * w * sg);
    slashLine(A, B, COL, last ? .45 : .28, last ? .35 : .2);
    slashLine(A, B, '#ffffff', last ? .22 : .12, last ? .16 : .09);
    if (last) {
      slashLine(new V3(c.x + R.x * w, c.y + h, c.z + R.z * w), new V3(c.x - R.x * w, c.y - h, c.z - R.z * w), COL, .45, .35);
      ringAt(c, COL, 4.2, .35, 'face'); impactStar(c, COL, 3.0, .28); burst(c, 26, COL, 10, .15, .45, 0);
    }
    sfx(last ? 'hit' : 'slash', f.pos, last ? 1.0 : .8);
    const fin = { dmg: o.dmg2 || 7.5, kb: 16, up: 9, ragdoll: 1.0, guardBreak: true, color: COL, hitstop: .11, shake: .45, dir: F };
    const golpe = { dmg: o.dmg || 2.3, stun: .6, kb: 0, dir: F, color: COL, hitstop: .04, shake: .14 };
    if (presa) {
      if (last) { const g = presa; soltar(); if (applyHit(f, g, fin) === true) popText(new V3(c.x, c.y + .7, c.z), '9999', COL, 24); }
      else applyHit(f, presa, golpe);
    } else hitArea(f, c, last ? 3.1 : 2.5, last ? fin : golpe);
  };
  startAction(f, {
    name: 'rkLegStabs', noBB: true, dur: .55, armor: true, aim: true, eyes: true, noControl: true,
    anim: [[.05, 'dash', 1300]],
    steps: [{ at: .04, fn: () => {
      if (tg && tg.alive) f.yaw = yawTo(f, tg);
      ringAt(chestOf(f), COL, 2.4, .28, 'face'); sfx('whoosh', f.pos, .9);
    } }],
    tick: (a, t, dt) => {
      if (tc < 0) {   // entrada: se lanza hasta alcanzar a alguien
        if (fallo) { f.vel.x *= .82; f.vel.z *= .82; return; }
        if (t < .06) return;
        if (tg && tg.alive) f.yaw = yawTo(f, tg);
        const F = fwd(f.yaw); f.vel.x = F.x * 30; f.vel.z = F.z * 30;
        if (Math.random() < dt * 50) emit(f.pos.x + rand(-.3, .3), f.pos.y + rand(.4, 1.5), f.pos.z + rand(-.3, .3), 0, .4, 0, COL, .14, .25, 0, 1);
        let g = null;
        if (!f.remote) for (const e of enemiesOf(f)) if (e.alive && e.iframes <= 0 && !e.cineLock && dist2d(f, e) < 2.3 && Math.abs(f.pos.y - e.pos.y) < 2.2) { g = e; break; }
        if (g || t > .36) {
          if (!g) { fallo = true; return; }
          tc = t; f.vel.x = f.vel.z = 0;
          if (!g.isBoss) { presa = g; grabVictimStart(f, g, null, 1.6); sujetar(g); }
          a.noBB = false; a.bbStart = t - .14; a.dur = t + 1.0;   // los tajos del clip empiezan justo al atraparlo
          popText(chestOf(g), '=)', COL, 22);
        }
        return;
      }
      f.vel.x = f.vel.z = 0;
      if (presa) { if (presa.alive) sujetar(presa); else soltar(); }
      const u = t - tc, want = u < .04 ? 0 : Math.min(6, Math.floor((u - .04) / .135) + 1);
      while (n < want) { n++; tajo(a, n === 6); }
    },
    onEnd: soltar,
  });
});
