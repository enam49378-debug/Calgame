/* Habilidad (Despertar · Chara): Pero Se Negó  ·  personaje: rocket  ·  movimiento: rkSwarm
   Chara dispara una lluvia de 6 cuchillos rojos perseguidores mientras destella con energía de Determinación.
   Lógica Battlegrounds: cada cuchillo ARRASTRA al rival hacia Chara (iniciador a distancia: después entra Corte Infinito). */
CF.mover('rkSwarm', function (f, o) {
  const COL = '#ff1133';
  const N = o.n || 6;
  let fired = 0;
  startAction(f, {
    name: 'rkSwarm', bbClip: 'despertar_enjambre', dur: .78, speedMul: .35, aim: true, eyes: true,
    steps: [{ at: .08, fn: () => {
      ringAt(chestOf(f), COL, 2.8, .3, 'face');
      popText(chestOf(f), 'PERO SE NEGÓ', '#ff1e38', 19);
      sfx('ult', f.pos, .5);
    } }],
    tick: (a, t) => {
      const want = t < .14 ? 0 : Math.min(N, Math.floor((t - .14) / .085) + 1);
      while (fired < want) {
        const i = fired++;
        const R = rightOf(f.yaw);
        const side = (i % 2 ? 1 : -1) * (.85 + Math.floor(i / 2) * .45);
        const h = 1.25 + (i % 3) * .35;
        const from = front(f, .7, h).addScaledVector(R, side);
        burst(from, 6, COL, 4, .1, .22, 0);
        sfx('slash', f.pos, .65);
        spawnProj(f, f.yaw + side * .06, {
          color: COL, speed: 34, size: .3, long: 1.5, homing: 2.2, range: 24, from,
          onHit: g => {
            const tira = new V3(f.pos.x - g.pos.x, 0, f.pos.z - g.pos.z), lejos = tira.length() > 3.2;
            if (tira.length() > .1) tira.normalize();
            if (applyHit(f, g, { dmg: o.dmg || 2.1, stun: .55, kb: lejos ? 5.5 : 0, dir: tira, color: COL, hitstop: .03, shake: .1 }) === true) {
              const c = chestOf(g);
              slashLine(new V3(c.x - .5, c.y + .6, c.z), new V3(c.x + .5, c.y - .6, c.z), COL, .2, .16);
              impactStar(c, COL, 1.3, .16);
            }
          },
        });
      }
    },
  });
});
