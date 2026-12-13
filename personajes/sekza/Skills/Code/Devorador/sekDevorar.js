/* Despertar 2: Devorador · personaje: sekza · movimiento: sekDevorar
   Salta sobre el rival más cercano con la boca abierta al máximo y, si lo atrapa, lo mastica tres veces y lo escupe lejos.
   Si no atrapa a nadie, solo cae mordiendo el aire. Tiempos = animación a2_devorar (1.8 s):
   salto .26-.5 · mordida .52 · mascadas .8 / 1.05 / 1.3 · escupe 1.52. */
CF.mover('sekDevorar', function (f, o) {
  const yaw = aimYawFor(f), F = fwd(yaw);
  const tg = sekPresa(f, o.range || 9, yaw, 1.4);
  const ini = f.pos.clone();
  const dst = tg ? tg.pos.clone().addScaledVector(new V3(ini.x - tg.pos.x, 0, ini.z - tg.pos.z).normalize(), 1.1) : new V3(f.pos.x + F.x * 4, f.pos.y, f.pos.z + F.z * 4);
  dst.y = groundAt(dst.x, dst.z, dst.y + 2);
  let presa = null;
  const masca = (n) => {
    if (!presa || !presa.alive) return;
    sekGolpe(f, presa, { dmg: o.dmgMasca || 4, stun: .7, kb: 0, up: 0, guardBreak: true, hitstop: .06, shake: .25, noRC: n < 2 });
    burst(chestOf(presa), 10, SEK_ROJO, 6, .07, .3, .2); popText(chestOf(presa), ['ÑAM', 'ÑAM', '¡ÑAM!'][n], SEK_ROJO, 18 + n * 3);
    try { sfx('an_hit_mid', presa.pos, .9); } catch (e) { }
    if (f.isPlayer) G.shake = Math.max(G.shake || 0, .2 + n * .1);
  };
  startAction(f, {
    name: 'sekDevorar', bbClip: 'a2_devorar', bbStart: 0, dur: 1.8, aim: false, noControl: true, speedMul: 0, armor: true,
    start: () => { f.iframes = Math.max(f.iframes, .55); },
    steps: [
      { at: .26, fn: () => { ringAt(new V3(ini.x, ini.y + .1, ini.z), SEK_COL, 2, .35); try { sfx('whoosh', f.pos, 1); } catch (e) { } } },
      { at: .52, fn: () => {
        const p = sekBocaPos(f, 1.2, 1);
        try { sfx('m1_4', p, 1); sfx('heavy', p, .7); } catch (e) { }
        burst(p, 12, '#ffffff', 7, .07, .35, .2);
        if (f.remote) return;
        if (tg && tg.alive && dist2d(f, tg) < 2.6 + (tg.hitR || 0)) {
          presa = tg; sekVicIni(f, presa, 'a2_devorar_victima', 2);
          sekGolpe(f, presa, { dmg: o.dmg || 6, stun: 1.2, kb: 0, up: 0, guardBreak: true, hitstop: .12, shake: .45 });
          sekImpacto(chestOf(presa), 1); popText(chestOf(presa), '¡ATRAPADO!', SEK_COL, 20);
        }
      } },
      { at: .80, fn: () => masca(0) },
      { at: 1.05, fn: () => masca(1) },
      { at: 1.30, fn: () => masca(2) },
      { at: 1.52, fn: () => {
        sekVicFin(f, presa);
        if (!presa || !presa.alive) return;
        const D = fwd(f.yaw);
        burst(sekBocaPos(f, 1.3, 1.6), 18, SEK_ROJO, 9, .08, .4, .2); sekOnda(sekBocaPos(f, 1, 1.6), f.yaw, SEK_ROJO, 12, .4);
        try { sfx('tsb_boom_epic', f.pos, .7); } catch (e) { }
        sekGolpe(f, presa, { dmg: o.dmgEscupe || 8, kb: 20, up: 9, ragdoll: 1.4, guardBreak: true, dir: D, hitstop: .1, shake: .5 });
        presa = null;
      } },
    ],
    tick: (a, t, dt) => {
      sekAlas(f, t, [[.18, .55, 'dive'], [1.42, 1.62, 'flap']]);
      sekVicT(presa, t);
      if (f.remote) return;
      if (t >= .26 && t <= .5) {   // salto en arco hasta la presa
        const u = (t - .26) / .24;
        f.pos.set(ini.x + (dst.x - ini.x) * u, ini.y + (dst.y - ini.y) * u + 3.2 * Math.sin(u * Math.PI), ini.z + (dst.z - ini.z) * u);
        f.vel.set(0, 0, 0); f.onGround = false;
        if (tg && tg.alive) f.yaw = yawTo(f, tg);
      }
      if (presa && t > .52 && t < 1.52) {
        const nod = Math.max(0, Math.sin((t - .52) * TAU / .25)) * .25;   // sube y baja con cada mascada
        sekSujetar(presa, sekBocaPos(f, 1.25, .35 + nod), f.yaw + Math.PI);
      }
    },
    onEnd: () => { f.alasAnim = null; sekVicFin(f, presa); presa = null; },
  });
});
