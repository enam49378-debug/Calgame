/* Habilidad: Paso de Determinación  ·  personaje: rocket  ·  movimiento: rkZip
   Temática Undertale (Forma Base · Alma Roja):
   Destella el Alma Roja y embiste a gran velocidad hacia el rival, rompiendo guardia con un corte cruzado. */
CF.mover('rkZip', function (f, o) {
  const COL = o.color || '#ff1e38';
  const tg = findTarget(f, 22);
  let hit = false;
  startAction(f, {
    name: 'rkZip', bbClip: 'habilidad_2_gancho', dur: .78, noControl: true, armor: true, aim: true,
    steps: [
      { at: .08, fn: () => {
        if (tg && tg.alive) f.yaw = yawTo(f.pos, tg.pos);
        ringAt(chestOf(f), COL, 2.2, .3, 'face');
        burst(chestOf(f), 14, COL, 6, .13, .32, 0);
        sfx('whoosh', f.pos, .85);
        // Pequeño corazón 3D que queda atrás como rastro del dash
        if (typeof makePixelHeart === 'function') {
          const h = makePixelHeart(.9, COL);
          h.grp.position.copy(chestOf(f));
          addFx(h.grp, .42, (g, k) => {
            g.scale.setScalar(1 + k * .6);
            h.mat.opacity = .9 * (1 - k);
            h.hiMat.opacity = h.mat.opacity;
          }, h.dispose);
        }
      } },
      { at: .16, fn: () => {
        const F = fwd(f.yaw);
        f.vel.x = F.x * 34; f.vel.z = F.z * 34;
        if (f.onGround) f.vel.y = 3.2;
      } },
    ],
    tick: (a, t, dt) => {
      if (t >= .16 && t <= .52 && !hit) {
        if (tg && tg.alive) {
          f.yaw = yawTo(f.pos, tg.pos);
          const F = fwd(f.yaw);
          f.vel.x = F.x * 32; f.vel.z = F.z * 32;
        }
        if (Math.random() < dt * 40) {
          emit(f.pos.x + rand(-.3, .3), f.pos.y + rand(.4, 1.5), f.pos.z + rand(-.3, .3), 0, .5, 0, COL, .14, .25, 0, 1);
        }
        for (const g of enemiesOf(f)) {
          if (dist2d(f.pos, g.pos) < 2.2 && Math.abs(f.pos.y - g.pos.y) < 2.2) {
            hit = true;
            f.vel.x *= .2; f.vel.z *= .2;
            const c = chestOf(g), F = fwd(f.yaw);
            applyHit(f, g, { dmg: o.dmg || 8, kb: 10, up: 4.5, stun: .65, guardBreak: true, dir: F, color: COL, hitstop: .09, shake: .32 });
            slashLine(new V3(c.x - 1, c.y + .9, c.z), new V3(c.x + 1, c.y - .9, c.z), COL, .26, .28);
            slashLine(new V3(c.x + 1, c.y + .9, c.z), new V3(c.x - 1, c.y - .9, c.z), '#ffffff', .2, .16);
            impactStar(c, COL, 2.2, .25);
            sfx('hit', g.pos, .95);
            break;
          }
        }
      } else if (t > .52) {
        f.vel.x *= .86; f.vel.z *= .86;
      }
    },
  });
});
