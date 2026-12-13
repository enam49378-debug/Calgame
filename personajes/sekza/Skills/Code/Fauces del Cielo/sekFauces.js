/* Despertar 4: Fauces del Cielo · personaje: sekza · movimiento: sekFauces
   Levanta las garras al cielo y unas fauces gigantes salen del suelo alrededor del rival (o adelante): la mandíbula de
   arriba baja abierta siguiéndolo y se cierra de golpe cuando Sekza baja las garras. Rompe la guardia y lo lanza.
   Tiempos = animación a4_fauces (1.5 s): salen en .3, muerden en .9. */
CF.mover('sekFauces', function (f, o) {
  const yaw = aimYawFor(f), F = fwd(yaw), tg = sekPresa(f, o.range || 25, yaw, 1.4);
  const c = tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 10, f.pos.y, f.pos.z + F.z * 10);
  c.y = groundAt(c.x, c.z, c.y + 2);
  const T_SALE = .3, T_MUERDE = .9, RAD = o.radio || 2.6;
  let J = null, cerro = false, presa = null;
  startAction(f, {
    name: 'sekFauces', bbClip: 'a4_fauces', bbStart: 0, dur: 1.5, aim: true, noControl: true, speedMul: 0, armor: true,
    steps: [
      { at: .1, fn: () => { try { sfx('tsb_charge', f.pos, .9); } catch (e) { } } },
      { at: T_SALE, fn: () => {
        J = sekFauces(o.escala || 1);
        J.grp.position.copy(c); J.grp.rotation.y = Math.atan2(f.pos.x - c.x, f.pos.z - c.z);
        ringAt(new V3(c.x, c.y + .08, c.z), SEK_ROJO, 3.4, .5); burst(new V3(c.x, c.y + .3, c.z), 20, '#5a2a14', 8, .1, .5, -.3);
        try { sfx('an_debris', c, 1); } catch (e) { }
        let t0 = G.time;
        addFx(J.grp, 1.5 - T_SALE, (g, k) => {
          const t = G.time - t0 + T_SALE;
          if (!cerro && tg && tg.alive && !f.remote) { c.x += (tg.pos.x - c.x) * .06; c.z += (tg.pos.z - c.z) * .06; }   // la sigue un poco
          g.position.x = c.x; g.position.z = c.z;
          const sube = Math.min(1, (t - T_SALE) / .18);
          g.position.y = c.y - 1.8 * (1 - sube) - (t > 1.25 ? (t - 1.25) * 9 : 0);
          J.abrir(t < T_MUERDE - .04 ? Math.min(1, (t - T_SALE) / .25) : Math.max(0, 1 - (t - (T_MUERDE - .04)) / .05));
        }, () => { J.mats.forEach(m => m.dispose()); });
      } },
      { at: .45, fn: () => {   // si el rival quedó dentro de las fauces, queda atrapado (forcejea mirando la mandíbula de arriba)
        if (!f.remote && tg && tg.alive && !tg.cineLock && Math.hypot(tg.pos.x - c.x, tg.pos.z - c.z) < RAD + (tg.hitR || 0) && sekVicIni(f, tg, 'a4_fauces_victima', 1)) presa = tg;
      } },
      { at: T_MUERDE, fn: () => {
        cerro = true; sekVicFin(f, presa); presa = null;
        const p = new V3(c.x, c.y + 1.4, c.z);
        sekImpacto(p, 1.3); sphereFlash(p, SEK_ROJO, 2.4, .2); burst(p, 30, '#ffffff', 10, .1, .5, .1); burst(p, 20, SEK_ROJO, 8, .1, .5, .2);
        ringAt(new V3(c.x, c.y + .1, c.z), SEK_COL, 4.5, .5);
        try { sfx('tsb_boom_epic', p, 1); sfx('m1_4', p, 1); } catch (e) { }
        if (f.isPlayer) G.shake = Math.max(G.shake || 0, .6);
        if (!f.remote) for (const g of enemiesOf(f)) {
          if (!g.alive || Math.hypot(g.pos.x - c.x, g.pos.z - c.z) > RAD + (g.hitR || 0)) continue;
          sekGolpe(f, g, { dmg: o.dmg || 13, stun: .6, kb: 6, up: 14, ragdoll: 1.3, guardBreak: true, dir: new V3(g.pos.x - f.pos.x, 0, g.pos.z - f.pos.z).normalize(), hitstop: .14, shake: .6 });
          popText(chestOf(g), '¡CRUNCH!', SEK_ROJO, 24);
        }
      } },
    ],
    tick: (a, t) => {
      sekAlas(f, t, [[.3, .95, 'soar']]);
      if (presa) { sekVicT(presa, t); sekSujetar(presa, new V3(c.x, c.y + .45, c.z), Math.atan2(f.pos.x - c.x, f.pos.z - c.z)); }
    },
    onEnd: () => { f.alasAnim = null; sekVicFin(f, presa); presa = null; },
  });
});
