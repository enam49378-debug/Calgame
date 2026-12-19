/* Habilidad: Corte de Alma  ·  personaje: rocket  ·  movimiento: rkWeb
   Temática Undertale (Forma Base · Alma Roja de Determinación):
   Lanza un corte de energía roja en media luna hacia adelante estilo barra de ataque de Undertale.
   Lógica Battlegrounds: es el iniciador a distancia. Aturde y deja al rival cerca (sin empujarlo lejos) para entrar con Paso de Determinación o M1. */
CF.mover('rkWeb', function (f, o) {
  const COL = o.color || '#ff1e38';
  startAction(f, {
    name: 'rkWeb', bbClip: 'habilidad_1_tela', dur: .46, speedMul: .32, aim: true,
    steps: [{ at: .15, fn: () => {
      const from = front(f, .9, 1.35);
      const R = rightOf(f.yaw);
      slashLine(
        new V3(from.x - R.x * 1.4, from.y + .25, from.z - R.z * 1.4),
        new V3(from.x + R.x * 1.4, from.y - .25, from.z + R.z * 1.4),
        COL, .24, .18
      );
      spawnProj(f, f.yaw, {
        color: COL, speed: 44, size: .42, long: 1.9, homing: .9, range: 22, from,
        onHit: g => {
          if (applyHit(f, g, { dmg: o.dmg || 6.5, stun: .85, kb: 1.2, color: COL, hitstop: .06, shake: .22 }) === true) {
            const c = chestOf(g);
            // Clásico corte vertical/diagonal de Undertale al impactar
            slashLine(new V3(c.x - .65, c.y + 1.05, c.z), new V3(c.x + .65, c.y - 1.05, c.z), '#ffffff', .22, .22);
            slashLine(new V3(c.x - .65, c.y + 1.05, c.z), new V3(c.x + .65, c.y - 1.05, c.z), COL, .3, .36);
            impactStar(c, COL, 1.8, .22);
            burst(c, 14, COL, 6, .12, .35, 0);
            popText(c, '¡DETERMINACIÓN!', '#ff4d6d', 17);
          }
        },
      });
      sfx('slash', f.pos, .85);
    } }],
  });
});
