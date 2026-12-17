/* Habilidad (Despertar · Chara): Corte Infinito  ·  personaje: rocket  ·  movimiento: rkLegStabs
   Chara desata 6 tajos rojos gigantes en X con el Cuchillo Real al frente; el último rompe guardia y manda a volar. */
CF.mover('rkLegStabs', function (f, o) {
  const COL = '#ff1133';
  let n = 0;
  startAction(f, {
    name: 'rkLegStabs', bbClip: 'despertar_patas', dur: 1.18, speedMul: .2, aim: true, armor: true, eyes: true,
    tick: (a, t) => {
      const want = t < .18 ? 0 : Math.min(6, Math.floor((t - .18) / .135) + 1);
      while (n < want) {
        n++;
        const last = n === 6;
        const F = fwd(f.yaw), R = rightOf(f.yaw);
        const c = front(f, last ? 2.8 : 2.3, 1.25);
        const sg = n % 2 ? 1 : -1;
        const w = last ? 3.2 : 2.1, h = last ? 1.8 : 1.15;
        slashLine(
          new V3(c.x - R.x * w * sg, c.y + h, c.z - R.z * w * sg),
          new V3(c.x + R.x * w * sg, c.y - h, c.z + R.z * w * sg),
          COL, last ? .45 : .28, last ? .35 : .2
        );
        slashLine(
          new V3(c.x - R.x * w * sg, c.y + h, c.z - R.z * w * sg),
          new V3(c.x + R.x * w * sg, c.y - h, c.z + R.z * w * sg),
          '#ffffff', last ? .22 : .12, last ? .16 : .09
        );
        if (last) {
          // Segundo corte en X para el remate
          slashLine(
            new V3(c.x + R.x * w, c.y + h, c.z + R.z * w),
            new V3(c.x - R.x * w, c.y - h, c.z - R.z * w),
            COL, .45, .35
          );
          ringAt(c, COL, 4.2, .35, 'face');
          impactStar(c, COL, 3.0, .28);
          burst(c, 26, COL, 10, .15, .45, 0);
        }
        sfx(last ? 'hit' : 'slash', f.pos, last ? 1.0 : .8);
        f.vel.x = F.x * (last ? 10 : 4); f.vel.z = F.z * (last ? 10 : 4);
        const hit = hitArea(f, c, last ? 3.1 : 2.5, last
          ? { dmg: o.dmg2 || 7.5, kb: 16, up: 9, ragdoll: 1.0, guardBreak: true, color: COL, hitstop: .11, shake: .45, dir: F }
          : { dmg: o.dmg || 2.3, stun: .45, kb: 1.4, dir: F, color: COL, hitstop: .04, shake: .14 }
        );
        if (last && hit) popText(new V3(c.x, c.y + .7, c.z), '9999', '#ff1133', 24);
      }
    },
  });
});
