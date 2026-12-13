/* Habilidad 4: Rugido del Cielo · personaje: sekza · movimiento: sekRugido
   Toma aire echándose atrás y ruge con la boca abierta al máximo: tres ondas de sonido salen en cono, aturden a los de
   enfrente y la última los empuja lejos. Rompe la guardia. Tiempos = animación h4_rugido (1.25 s): ondas en .4 / .62 / .84. */
CF.mover('sekRugido', function (f, o) {
  const largo = o.range || 8, cono = o.cono || .62, aturdidos = [];
  const soltar = () => { for (const g of aturdidos) sekVicFin(f, g); aturdidos.length = 0; };
  const pulso = (fuerte) => {
    const yaw = f.yaw, p = new V3(f.pos.x, f.pos.y + 1.75, f.pos.z), F = fwd(yaw);
    sekOnda(p.clone().addScaledVector(F, .6), yaw, fuerte ? '#ffffff' : SEK_CIELO, 16, .5);
    for (let i = 0; i < 10; i++) emit(p.x + F.x, p.y + rand(-.3, .3), p.z + F.z, F.x * rand(8, 14) + rand(-2, 2), rand(-1, 2), F.z * rand(8, 14) + rand(-2, 2), Math.random() < .5 ? SEK_CIELO : '#ffffff', rand(.06, .12), .4, 0, 1);
    try { sfx(fuerte ? 'tsb_boom_epic' : 'an_zap', f.pos, fuerte ? .7 : .6); } catch (e) { }
    if (f.isPlayer) G.shake = Math.max(G.shake || 0, fuerte ? .45 : .2);
    if (fuerte) soltar();
    if (f.remote) return;
    for (const g of enemiesOf(f)) {
      if (!g.alive) continue;
      const dx = g.pos.x - f.pos.x, dz = g.pos.z - f.pos.z, d = Math.hypot(dx, dz);
      if (d > largo + (g.hitR || 0)) continue;
      const da = Math.atan2(Math.sin(Math.atan2(dx, dz) - yaw), Math.cos(Math.atan2(dx, dz) - yaw));
      if (Math.abs(da) > cono && d > 1.2) continue;
      const dir = new V3(dx, 0, dz).normalize();
      if (fuerte) sekGolpe(f, g, { dmg: o.dmg || 4, kb: 16, up: 6, ragdoll: .8, guardBreak: true, dir, hitstop: .08, shake: .35 });
      else {
        sekGolpe(f, g, { dmg: o.dmgPulso || 1.5, stun: .55, kb: 2, up: 0, guardBreak: true, dir, hitstop: .03, shake: .12, noRC: true });
        if (!aturdidos.includes(g) && !g.cineLock && sekVicIni(f, g, 'h4_rugido_victima', .7)) { aturdidos.push(g); g.yaw = Math.atan2(-dx, -dz); }   // se tapa los oídos
      }
    }
  };
  startAction(f, {
    name: 'sekRugido', bbClip: 'h4_rugido', bbStart: 0, dur: 1.25, aim: true, noControl: true, speedMul: 0, armor: true,
    steps: [
      { at: .1, fn: () => { try { sfx('tsb_charge', f.pos, .6); } catch (e) { } } },
      { at: .40, fn: () => pulso(false) },
      { at: .62, fn: () => pulso(false) },
      { at: .84, fn: () => pulso(true) },
    ],
    onEnd: () => { f.alasAnim = null; soltar(); },
    tick: (a, t) => {
      sekAlas(f, t, [[.34, 1.05, 'soar']]);
      for (const g of aturdidos) sekVicT(g, t);
      if (t > .4 && t < 1.0 && Math.random() < .5) { const p = sekBocaPos(f, .7, 1.75); emit(p.x, p.y, p.z, rand(-.5, .5), rand(0, .8), rand(-.5, .5), SEK_ROJO, rand(.05, .08), .25, 0, 1); }
    },
  });
});
