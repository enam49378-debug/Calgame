/* Habilidad: Lluvia de Lanzas  ·  personaje: javi  ·  movimiento: spearRain
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('spearRain', function (f, o) {
    const tg = findTarget(f, 20), F = fwd(f.yaw);
    const c0 = tg ? new V3(tg.pos.x, 0, tg.pos.z) : new V3(f.pos.x + F.x * 8, 0, f.pos.z + F.z * 8);
    c0.y = groundAt(c0.x, c0.z);
    startAction(f, {
      name: 'rain', dur: 2.1, armor: true, noControl: true, aim: true, anim: [[0, 'stomp', 800], [.15, 'spearThrowW', 700], [.55, 'spearThrow', 1000], [1.1, 'spearThrowW', 800], [1.2, 'spearThrow', 1100]],
      start: () => {
        f.vel.set(0, 18.5, 0); f.onGround = false; f.iframes = 1.7; sfx('an_jump_air', f.pos, 3);
        animePierce(f.pos.clone().add(new V3(0, .6, 0)), new V3(0, 1, 0), '#38c8ff', { len: 4.8, r: 1.05, dur: .26, needles: 10 });
        animeDustRing(f.pos, 16, 3.2, '#7e8694');
        animeLightning(f.pos.clone(), f.pos.clone().add(new V3(rand(-.6, .6), 4.2, rand(-.6, .6))), '#38c8ff', { dur: .20, segs: 6, thick: .065, branches: 1 });
      },
      tick: (a, t) => { if (t > .42 && t < 1.62) f.vel.set(0, 0, 0); },
      steps: [
        { at: .55, fn: () => {
          const F1 = fwd(f.yaw), castP = chestOf(f).addScaledVector(F1, .8);
          animeSlash(f, '#38c8ff', { tilt: .45, r: 2.35, w: .48, len: 2.8, dur: .20, dir: 1, y: 1.1 });
          sfx('an_elec_charge', f.pos, 1.2); sfx('an_zap', f.pos, .9);
          animeHitFlare(castP, F1, '#38c8ff', { size: 2.2, dur: .22 });
          ringAt(chestOf(f), '#38c8ff', 4.6, .26, 'flat');
          for (let l = 0; l < 3; l++) animeLightning(castP, new V3(c0.x + rand(-4, 4), c0.y + 8, c0.z + rand(-4, 4)), '#38c8ff', { dur: .18, segs: 7, thick: .06, branches: 1 });
          for (let i = 0; i < 12; i++) { const an = rand(0, TAU), rr = rand(.5, 6.5), p = new V3(c0.x + Math.cos(an) * rr, 0, c0.z + Math.sin(an) * rr); if (Math.hypot(p.x, p.z) > ARENA) continue; p.y = groundAt(p.x, p.z); fallingSpear(f, p, .12 + i * .055, 1, o, false); }
        } },
        { at: 1.14, fn: () => { animeVortex(f, '#38c8ff', { r: 2.4, h: 2.2, dur: .34 }); sfx('an_swing_heavy', f.pos, 1.1); } },
        { at: 1.2, fn: () => {
          const F1 = fwd(f.yaw), castP = chestOf(f).addScaledVector(F1, .95);
          animeHitFlare(castP, new V3(0, -1, 0), '#ffffff', { heavy: true, size: 3.3, cross: true, dur: .26 });
          animeLightning(castP.clone().add(new V3(0, 6, 0)), castP, '#38c8ff', { dur: .24, segs: 8, thick: .085, branches: 2 });
          sfx('an_thunder', f.pos, 1.0); sfx('an_pierce', f.pos, 1.0);
          fallingSpear(f, c0.clone(), .30, 3.6, o, true);
        } },
      ],
    });
  });
