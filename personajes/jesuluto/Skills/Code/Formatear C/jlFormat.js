/* Habilidad: Formatear C:  ·  personaje: jesuluto  ·  movimiento: jlFormat
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('jlFormat', function (f, o) {
    const R = o.r || 6.2; let pct = 0;
    startAction(f, {
      name: 'jlFormat', dur: 1.9, speedMul: .12, armor: true, anim: [[0, 'charge', 500], [.5, 'vpose', 800]],
      start: () => { jlScreen(f, 'load', 2.0); animeVortex(f, '#0095ff', { r: R * .48, h: 2.6, dur: 1.65 }); popText(chestOf(f), 'Formateando C:\\ …', '#7ad7ff', 22); warnCircle(new V3(f.pos.x, groundAt(f.pos.x, f.pos.z), f.pos.z), R, '#0078d7', 1.7); sfx('zap', f.pos); },
      tick: (a, t) => {
        const k = clamp(t / 1.65, 0, 1), np = Math.floor(k * 10) * 10;
        if (np !== pct) { pct = np; popText(new V3(f.pos.x, f.pos.y + 2.4, f.pos.z), pct + ' %', '#7ad7ff', 16); sfx('select', f.pos, .5); jlSpawnErrorPopup3D(new V3(f.pos.x + rand(-1.8, 1.8), f.pos.y + rand(.8, 2.2), f.pos.z + rand(-1.8, 1.8)), { kind: np >= 60 ? 'glitch' : 'warn', scale: .46, dur: .45, quiet: true }); }
        if (Math.random() < .5) { const an = rand(0, TAU), rr = R * rand(.3, 1); animeNeedles(new V3(f.pos.x + Math.cos(an) * rr, f.pos.y + .3, f.pos.z + Math.sin(an) * rr), Math.random() < .35 ? '#ff2ae0' : '#00d4ff', { n: 1, dir: new V3(0, 1, 0), speed: 10, len: .9, spread: .25, dur: .22 }); }
      },
      steps: [{ at: 1.65, fn: () => {
        const c = new V3(f.pos.x, f.pos.y + 1, f.pos.z); popText(chestOf(f), '¡100 %!', '#ffffff', 26);
        explode(f, c, R, { dmg: o.dmg || 11, kb: 12, up: 7, ragdoll: .9, stun: .8, color: '#0095ff', guardBreak: true, hitstop: .1, shake: .5 });
        animePierce(new V3(f.pos.x, f.pos.y + .1, f.pos.z), new V3(0, 1, 0), '#00d4ff', { len: 12, r: 1.8, dur: .45, needles: 14 });
        animeHitFlare(c, fwd(f.yaw), '#ff2ae0', { heavy: true, size: 3.1, cross: true });
        sfx('boom', f.pos);
      } }],
    });
  });
