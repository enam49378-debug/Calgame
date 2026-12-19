/* Habilidad: SAVE / LOAD  ·  personaje: rocket  ·  movimiento: rkTraps
   Temática Undertale (Forma Base · Determinación) · lógica Battlegrounds (contraataque):
   Rocket toca una Estrella de Guardado ("SAVE") y se pone en guardia. Si lo golpean mientras brilla,
   "carga la partida" (LOAD): esquiva el golpe, reaparece a la espalda del atacante, se cura un poco
   y le parte la guardia con un tajo que lo manda a volar. Si nadie ataca, la estrella se apaga y queda expuesto. */
CF.mover('rkTraps', function (f, o) {
  const GOLD = '#ffd400', RED = o.color || '#ff1e38', VENT = o.window || .95;
  const st = { activo: true };
  startAction(f, {
    name: 'rkTraps', noBB: true, dur: VENT + .25, counter: true, speedMul: 0, aim: true,
    anim: [[.07, 'counter', 1500], [VENT, 'counter', 600], [VENT + .22, 'ninja', 700]],
    start: () => {
      const F = fwd(f.yaw), p = front(f, .95, 1.3);
      popText(chestOf(f), '★ SAVE', GOLD, 18);
      ringAt(new V3(f.pos.x, f.pos.y + .08, f.pos.z), GOLD, 2.1, .35, 'flat');
      sfx('ult', f.pos, .4);
      const star = typeof makeSaveStar === 'function' ? makeSaveStar(.8) : null;
      if (star) {
        star.grp.position.copy(p);
        addFx(star.grp, VENT, (g, k) => {
          if (!st.activo) { g.visible = false; return; }
          g.rotation.y += .12;
          g.position.set(p.x + F.x * Math.sin(k * 40) * .03, p.y + Math.sin(k * 30) * .06, p.z);
          g.scale.setScalar(1 + .1 * Math.sin(k * 60));
          star.mat.opacity = k > .8 ? (1 - k) / .2 : .95; star.mat2.opacity = star.mat.opacity;
        }, star.dispose);
      }
    },
    tick: (a, t, dt) => {
      if (t > VENT && a.counter) { a.counter = false; st.activo = false; }   // ventana cerrada: queda expuesto
      if (st.activo && Math.random() < dt * 18) emit(f.pos.x + rand(-.6, .6), f.pos.y + rand(.3, 1.8), f.pos.z + rand(-.6, .6), 0, .8, 0, GOLD, .1, .3, 0, 1);
    },
    onCounter: (t, att) => {
      st.activo = false;
      if (!att || !att.alive || att.cineLock || att.grabbed) { counterHit(t, att); return; }
      endAction(f);
      // LOAD: reaparece a la espalda del atacante
      const B = fwd(att.yaw);
      ghost(f, GOLD, .5, .3);
      burst(chestOf(f), 14, GOLD, 6, .12, .35, 0);
      f.pos.set(att.pos.x - B.x * 1.5, att.pos.y, att.pos.z - B.z * 1.5);
      f.yaw = yawTo(f, att); f.vel.set(0, 0, 0);
      f.iframes = Math.max(f.iframes || 0, .7);
      if (f.hp < f.maxHp) f.hp = Math.min(f.maxHp, f.hp + (o.heal || 5));
      if (!att.remote && att.action) endAction(att);
      if (!att.remote) att.stun = Math.max(att.stun || 0, .5);
      impactFrame(GOLD, .07);
      if (f.isPlayer || att.isPlayer) G.slowT = Math.max(G.slowT, .3);
      popText(chestOf(f), '★ LOAD', GOLD, 24);
      comicPop(chestOf(f), '¡LOAD!', 'burst-cyan', 34, rand(-10, 10));
      sfx('counter', f.pos);
      startAction(f, {
        name: 'rkLoad', noBB: true, dur: .5, noControl: true,
        anim: [[.04, 'slashW', 1500], [.12, 'slash', 1900], [.45, 'ninja', 700]],
        steps: [{ at: .12, fn: () => {
          if (!att.alive) return;
          const F = fwd(f.yaw), c = chestOf(att), R = rightOf(f.yaw);
          applyHit(f, att, { dmg: o.dmg || 7.5, kb: 15, up: 6, ragdoll: 1.1, guardBreak: true, noCounter: true, dir: F, color: RED, hitstop: .12, shake: .45 });
          slashLine(new V3(c.x - R.x * 1.4, c.y + 1.1, c.z - R.z * 1.4), new V3(c.x + R.x * 1.4, c.y - 1, c.z + R.z * 1.4), RED, .32, .3);
          slashLine(new V3(c.x - R.x * 1.4, c.y + 1.1, c.z - R.z * 1.4), new V3(c.x + R.x * 1.4, c.y - 1, c.z + R.z * 1.4), '#ffffff', .16, .18);
          impactStar(c, GOLD, 2.6, .28); ringAt(c, GOLD, 3.4, .35, 'face');
          burst(c, 22, GOLD, 8, .15, .45, 0);
          sfx('hit', att.pos, 1);
        } }],
      });
    },
  });
});
