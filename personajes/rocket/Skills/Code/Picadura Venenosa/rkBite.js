/* Habilidad: Ráfaga del Alma  ·  personaje: rocket  ·  movimiento: rkBite
   Temática Undertale (Forma Base · Alma Roja):
   Desata 4 impactos rápidos de energía de Determinación al frente; el cuarto libera un pulso rojo-dorado. */
CF.mover('rkBite', function (f, o) {
  const COL = o.color || '#ff1e38';
  let hits = 0;
  startAction(f, {
    name: 'rkBite', bbClip: 'habilidad_3_picadura', dur: .86, speedMul: .35, aim: true,
    tick: (a, t) => {
      const want = t < .16 ? 0 : Math.min(4, Math.floor((t - .16) / .14) + 1);
      while (hits < want) {
        hits++;
        const last = hits === 4;
        const F = fwd(f.yaw), R = rightOf(f.yaw), c = front(f, 1.9, 1.25);
        const col = last ? '#ffd400' : COL;
        const sg = hits % 2 ? 1 : -1;
        slashLine(
          new V3(c.x - R.x * 1.3 * sg, c.y + .7, c.z - R.z * 1.3 * sg),
          new V3(c.x + R.x * 1.3 * sg, c.y - .7, c.z + R.z * 1.3 * sg),
          col, last ? .3 : .22, last ? .26 : .15
        );
        if (last) {
          ringAt(c, '#ffd400', 2.8, .3, 'face');
          impactStar(c, COL, 2.3, .24);
          burst(c, 16, COL, 7, .14, .38, 0);
        }
        sfx(last ? 'hit' : 'slash', f.pos, last ? .95 : .75);
        f.vel.x = F.x * (last ? 9 : 5); f.vel.z = F.z * (last ? 9 : 5);
        hitArea(f, c, last ? 2.4 : 1.95, last
          ? { dmg: o.dmg2 || 4.5, kb: 11, up: 4.5, stun: .6, color: col, hitstop: .08, shake: .3, dir: F }
          : { dmg: o.dmg || 2, kb: 1.5, stun: .32, color: col, hitstop: .03, shake: .1, dir: F }
        );
      }
    },
  });
});
