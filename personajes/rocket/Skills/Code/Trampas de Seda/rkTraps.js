/* Habilidad: Estrella de Guardado (SAVE)  ·  personaje: rocket  ·  movimiento: rkTraps
   Temática Undertale (Forma Base · Determinación):
   Planta una Estrella Dorada de Guardado 3D en el piso que cura un poco a Rocket (+5 HP)
   y explota en un destello dorado de Determinación si un rival se acerca. */
CF.mover('rkTraps', function (f, o) {
  const GOLD = '#ffd400', RED = o.color || '#ff1e38';
  startAction(f, {
    name: 'rkTraps', bbClip: 'habilidad_4_trampas', dur: .55, speedMul: .28, aim: true,
    steps: [{ at: .2, fn: () => {
      const F = fwd(f.yaw);
      const pos = clampArena(new V3(f.pos.x + F.x * 2.4, 0, f.pos.z + F.z * 2.4), 1.5);
      pos.y = groundAt(pos.x, pos.z);
      // Cura leve de Determinación al guardar punto
      if (f.alive && f.hp < f.maxHp) {
        f.hp = Math.min(f.maxHp, f.hp + (o.heal || 5));
      }
      popText(chestOf(f), '★ GUARDADO', GOLD, 18);
      ringAt(new V3(pos.x, pos.y + .1, pos.z), GOLD, 2.5, .4, 'flat');
      burst(new V3(pos.x, pos.y + 1.1, pos.z), 14, GOLD, 5, .13, .4, 0);
      sfx('ult', pos, .45);

      const star = typeof makeSaveStar === 'function' ? makeSaveStar(1.25) : null;
      const tr = { pos, dead: false };
      if (star) {
        star.grp.position.set(pos.x, pos.y + 1.15, pos.z);
        addFx(star.grp, 8.8, (g, k) => {
          if (tr.dead) { g.visible = false; return; }
          g.rotation.y += .07;
          g.position.y = pos.y + 1.15 + Math.sin(k * 36) * .16;
          const sc = 1 + .12 * Math.sin(k * 55);
          g.scale.setScalar(sc);
          star.mat.opacity = k > .85 ? (1 - k) / .15 : .95;
          star.mat2.opacity = star.mat.opacity;
        }, star.dispose);
      }

      let t = 0;
      const nd = ndt();
      const chk = () => {
        const dt = nd(); t += dt;
        if (!tr.dead) {
          for (const g of enemiesOf(f)) {
            if (g.alive && Math.hypot(g.pos.x - pos.x, g.pos.z - pos.z) < 2.2 && Math.abs(g.pos.y - pos.y) < 2.2) {
              tr.dead = true;
              const c = chestOf(g);
              applyHit(f, g, { dmg: o.dmg || 7.5, stun: o.root || 1.35, kb: 9, up: 5.5, guardBreak: true, color: GOLD, hitstop: .08, shake: .32, noCounter: true });
              ringAt(c, GOLD, 3.6, .35, 'face');
              ringAt(new V3(pos.x, pos.y + .1, pos.z), RED, 3.2, .35, 'flat');
              impactStar(c, GOLD, 2.6, .28);
              burst(c, 22, GOLD, 8, .15, .45, 0);
              sfx('hit', g.pos, .95);
              popText(c, '★ ¡DETERMINACIÓN!', GOLD, 19);
              break;
            }
          }
        }
        if (!tr.dead && t < 8.5 && G.state === 'play') later(0, chk);
        else tr.dead = true;
      };
      later(0, chk);
    } }],
  });
});
