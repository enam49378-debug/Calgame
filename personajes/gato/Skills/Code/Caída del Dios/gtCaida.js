/* Habilidad 4: Caída del Dios · personaje: gato · movimiento: gtCaida
   Gancho al cielo con el tridente, salta tras él, tres tajos girando en el aire y lo clava contra el piso:
   onda de choque verde y cristales que salen del suelo. Remate (vida baja): el golpe al piso lo cristaliza. */
CF.mover('gtCaida', function (f, o) {
  const col = o.color || GT_COL;
  gtEquipar(f, 'tridente');
  let tg = null, F = null, rem = false, y0 = 0, base = null;
  const ALTO = 5.2;
  const altura = (t) => {
    if (t < .22) return 0;
    if (t < .46) { const k = (t - .22) / .24; return ALTO * (1 - (1 - k) * (1 - k)); }
    if (t < 1.08) return ALTO + Math.sin((t - .46) * 5) * .15;
    if (t < 1.20) { const k = (t - 1.08) / .12; return ALTO * (1 - k * k); }
    return 0;
  };
  const soltar = () => { if (tg && !tg.remote && tg.cineLock === f) grabVictimRelease(f, tg); };
  const tajo = (n) => {
    if (!tg || !tg.alive) return;
    const p = chestOf(tg);
    gtHitMarca(f, tg, { dmg: 2.6, kb: 0, up: 0, stun: 1.2, guardBreak: true, dir: F, color: col, hitstop: .05, shake: .2, noRC: true }, n === 3 ? 1 : 0, o.remate || 18);
    gtGolpe(p, false);
    try { arcSlash(f, col, { tilt: n % 2 ? .6 : -.6, r: 2, w: .5, len: 2.4, dur: .18 }); } catch (e) { }
  };

  startAction(f, {
    name: 'gtCaida', bbClip: 'h4_caida', bbStart: 0, dur: 1.6, aim: true, noControl: true, speedMul: 0, armor: true,
    onNet: gtNetCristal,
    start: () => { y0 = groundAt(f.pos.x, f.pos.z, f.pos.y + 1); base = f.pos.clone(); },
    steps: [
      { at: .22, fn: () => {
        F = fwd(f.yaw); const c = front(f, 1.4, 1.1);
        for (const g of enemiesOf(f)) {
          if (!g.alive || g.isBoss || g.iframes > 0 || g.cineLock) continue;
          if (chestOf(g).distanceTo(c) < 2.1 + (g.hitR || 0)) { tg = g; break; }
        }
        try { sfx('swing', f.pos, 1); } catch (e) { }
        if (!tg) { f.action && (f.action.dur = .62); return; }
        if (tg.blocking) { applyHit(f, tg, { dmg: 3, kb: 4, up: 0, color: col, dir: F }); tg = null; f.action && (f.action.dur = .62); return; }
        if (!tg.remote) grabVictimStart(f, tg, 'h4_caida_victima', 2);
        gtHitMarca(f, tg, { dmg: o.dmgGancho || 4, kb: 0, up: tg.remote ? 14 : 0, stun: 1.6, guardBreak: true, dir: F, color: col, hitstop: .08, shake: .35, noRC: true }, 0, o.remate || 18);
        gtImpacto(chestOf(tg), .7);
      } },
      { at: .52, fn: () => tajo(1) },
      { at: .76, fn: () => tajo(2) },
      { at: .96, fn: () => tajo(3) },
      { at: 1.20, fn: () => {
        if (!tg) return;
        const p = new V3(f.pos.x + F.x * 1.3, y0, f.pos.z + F.z * 1.3);
        gtImpacto(new V3(p.x, p.y + 1, p.z), 1.1);
        ringAt(new V3(p.x, p.y + .1, p.z), col, 4.2, .45, 'flat'); ringAt(new V3(p.x, p.y + .1, p.z), GT_ORO, 2.6, .35, 'flat');
        gtFragmentos(new V3(p.x, p.y + .1, p.z), 26, 7, { dur: 1.3 });
        try { crackDecal(p, 3.2); } catch (e) { }
        try { sfx('heavy', p, 1); sfx('an_explosion', p, .6); } catch (e) { }
        if (involvesPlayerNear(f)) G.shake = Math.max(G.shake || 0, .55);
        if (tg && tg.alive) {
          soltar();
          gtSujetar(tg, new V3(p.x, y0, p.z), null);   // lo clava contra el piso
          if (!gtRematar(f, tg, F, o.remate || 18, { gb: true, pie: false }))
            applyHit(f, tg, { dmg: o.dmg || 8, kb: 6, up: 3, ragdoll: 1.4, guardBreak: true, dir: F, color: col, hitstop: .12, shake: .7, sound: 'heavy' });
        }
        // los que estén cerca del impacto
        for (const g of enemiesOf(f)) if (g !== tg && g.alive && Math.hypot(g.pos.x - p.x, g.pos.z - p.z) < 3.6)
          gtHitMarca(f, g, { dmg: 5, kb: 10, up: 6, ragdoll: .8, color: col, dir: new V3(g.pos.x - p.x, 0, g.pos.z - p.z).normalize() });
      } },
    ],
    tick: (a, t, dt) => {
      if (!tg || f.remote) return;
      if (t >= .22 && t < 1.24) {
        f.pos.y = y0 + altura(t); f.vel.set(0, 32 * G.rules.grav * dt, 0); f.onGround = false;
      }
    },
    postPose: (a, t) => {
      if (!tg || !tg.alive || t < .22 || t >= 1.2 || rem) return;
      gtVicT(tg, t);
      const h = altura(t) + (t < 1.08 ? .45 : 0);
      gtSujetar(tg, new V3(f.pos.x + F.x * 1.35, y0 + h, f.pos.z + F.z * 1.35), Math.atan2(-F.x, -F.z));
    },
    onEnd: soltar,
  });
});
