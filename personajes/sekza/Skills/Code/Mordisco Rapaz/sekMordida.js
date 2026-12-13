/* Habilidad 1: Mordisco Rapaz · personaje: sekza · movimiento: sekMordida
   Se agacha abriendo la boca, sale disparada como una flecha y al primer rival que alcanza le cierra las fauces encima:
   lo sacude de lado a lado y lo tira al cielo de un cabezazo. Tiempos = animación h1_mordida (1.0 s). */
CF.mover('sekMordida', function (f, o) {
  const F0 = fwd(aimYawFor(f));
  let presa = null, mordio = false;
  const T_SALE = .2, T_MUERDE = .52, T_TIRA = .82;

  startAction(f, {
    name: 'sekMordida', bbClip: 'h1_mordida', bbStart: 0, dur: 1.0, aim: true, noControl: true, speedMul: 0, armor: true,
    steps: [
      { at: .06, fn: () => { try { sfx('an_elec_charge', f.pos, .6); } catch (e) { } } },
      { at: T_SALE, fn: () => { f.iframes = Math.max(f.iframes, .28); try { sfx('whoosh', f.pos, 1); } catch (e) { } ringAt(new V3(f.pos.x, f.pos.y + .1, f.pos.z), SEK_COL, 1.6, .25); } },
      { at: T_MUERDE, fn: () => {
        mordio = true;
        const p = sekBocaPos(f, 1.2, 1.1);
        try { sfx('an_hit_mid', p, 1); sfx('m1_4', p, .8); } catch (e) { }
        if (presa && presa.alive) {
          sekGolpe(f, presa, { dmg: o.dmg || 7, stun: .8, kb: 0, up: 0, guardBreak: true, hitstop: .1, shake: .4, dir: F0 });
          sekImpacto(chestOf(presa), .8); popText(chestOf(presa), '¡ÑAM!', SEK_ROJO, 22);
        } else hitArea(f, p, 1.4, { dmg: o.dmg || 7, kb: 5, up: 3, stun: .3, color: SEK_COL, set: new Set() });
        burst(p, 10, '#ffffff', 6, .07, .3, .2);
      } },
      ...[.60, .68, .76].map(at => ({ at, fn: () => {
        if (!presa || !presa.alive) return;
        sekGolpe(f, presa, { dmg: o.dmgSacudir || 1.2, stun: .5, kb: 0, up: 0, hitstop: .03, shake: .12, noRC: true });
        burst(chestOf(presa), 5, SEK_ROJO, 4, .05, .25, .1);
      } })),
      { at: T_TIRA, fn: () => {
        sekVicFin(f, presa);
        if (!presa || !presa.alive) return;
        try { sfx('heavy', f.pos, .9); } catch (e) { }
        sekGolpe(f, presa, { dmg: o.dmgTiro || 4, kb: 3, up: 17, ragdoll: 1.1, guardBreak: true, hitstop: .08, shake: .35, dir: F0 });
        presa = null;
      } },
    ],
    tick: (a, t, dt) => {
      sekAlas(f, t, [[.16, .52, 'dive'], [.8, .95, 'flap']]);
      sekVicT(presa, t);
      if (t >= T_SALE && t < T_MUERDE - .02 && !presa) {
        if (!f.remote) { f.vel.x = F0.x * (o.vel || 26); f.vel.z = F0.z * (o.vel || 26); }
        if (Math.random() < .9) emit(f.pos.x + rand(-.3, .3), f.pos.y + rand(.5, 1.6), f.pos.z + rand(-.3, .3), -F0.x * 2, rand(0, .5), -F0.z * 2, Math.random() < .4 ? SEK_PLUMA : SEK_COL, rand(.06, .1), .3, 0, 1);
        if (!f.remote) {   // el primero que queda delante de la boca es la presa
          const p = sekBocaPos(f, 1.1, 0);
          for (const g of enemiesOf(f)) if (g.alive && !g.isBoss && Math.hypot(g.pos.x - p.x, g.pos.z - p.z) < 1.5 + (g.hitR || 0)) { presa = g; break; }
          if (presa) { f.vel.x = f.vel.z = 0; f.yaw = yawTo(f, presa); sekVicIni(f, presa, 'h1_mordida_victima', 1.2); }
        }
      } else if (t >= T_MUERDE - .02 && !f.remote) { f.vel.x *= .6; f.vel.z *= .6; }
      if (presa && t < T_TIRA && !f.remote) {
        const k = t > .56 && t < .8 ? Math.sin((t - .56) * 26) * .45 : 0;   // sacudida de lado a lado
        const R = rightOf(f.yaw), p = sekBocaPos(f, 1.25, mordio ? .3 : 0);
        p.x += R.x * k; p.z += R.z * k;
        sekSujetar(presa, p, f.yaw + Math.PI);
      }
    },
    onEnd: () => { f.alasAnim = null; sekVicFin(f, presa); presa = null; },
  });
});
