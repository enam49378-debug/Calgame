/* Habilidad: Ráfaga del Alma  ·  personaje: rocket  ·  movimiento: rkBite
   Temática Undertale (Forma Base · Alma Roja) · lógica Battlegrounds (ráfaga + lanzador):
   El primer golpe ATRAPA al rival y lo mantiene delante mientras Rocket avanza con tres golpes más;
   el último es un corte hacia arriba que lo LANZA al aire para seguir el combo (Corte de Alma, M1 aéreo). */
CF.mover('rkBite', function (f, o) {
  const COL = o.color || '#ff1e38';
  let hits = 0, presa = null;
  const sujetar = g => {
    const F = fwd(f.yaw);
    g.pos.set(f.pos.x + F.x * 1.6, Math.max(g.pos.y - .2, f.pos.y), f.pos.z + F.z * 1.6);
    g.vel.set(0, 0, 0); g.yaw = f.yaw + Math.PI;
  };
  const soltar = () => { if (presa) { grabVictimRelease(f, presa); presa = null; } };
  startAction(f, {
    name: 'rkBite', bbClip: 'habilidad_3_picadura', dur: .86, speedMul: .35, aim: true,
    tick: (a, t) => {
      if (presa) {
        if (!presa.alive) soltar();
        else { const F = fwd(f.yaw); f.vel.x = F.x * 2.4; f.vel.z = F.z * 2.4; sujetar(presa); }   // lo empuja mientras lo golpea
      }
      const want = t < .16 ? 0 : Math.min(4, Math.floor((t - .16) / .14) + 1);
      while (hits < want) {
        hits++;
        const last = hits === 4;
        const F = fwd(f.yaw), R = rightOf(f.yaw), c = presa ? chestOf(presa) : front(f, 1.9, 1.25);
        const col = last ? '#ffd400' : COL, sg = hits % 2 ? 1 : -1;
        if (last) {   // corte ascendente: de abajo hacia arriba
          slashLine(new V3(c.x + R.x * .4, c.y - 1.1, c.z + R.z * .4), new V3(c.x - R.x * .4, c.y + 1.6, c.z - R.z * .4), col, .34, .3);
          slashLine(new V3(c.x + R.x * .4, c.y - 1.1, c.z + R.z * .4), new V3(c.x - R.x * .4, c.y + 1.6, c.z - R.z * .4), '#ffffff', .16, .18);
          ringAt(c, '#ffd400', 2.8, .3, 'flat');
          impactStar(c, COL, 2.3, .24);
          burst(c, 16, COL, 7, .14, .38, 0);
        } else slashLine(new V3(c.x - R.x * 1.3 * sg, c.y + .7, c.z - R.z * 1.3 * sg), new V3(c.x + R.x * 1.3 * sg, c.y - .7, c.z + R.z * 1.3 * sg), col, .22, .15);
        sfx(last ? 'hit' : 'slash', f.pos, last ? .95 : .75);
        if (!presa) { f.vel.x = F.x * (last ? 6 : 5); f.vel.z = F.z * (last ? 6 : 5); }
        const fin = { dmg: o.dmg2 || 4.5, kb: 2.5, up: 11, stun: .95, color: col, hitstop: .09, shake: .3, dir: F };
        const golpe = { dmg: o.dmg || 2, kb: 0, stun: .7, color: col, hitstop: .04, shake: .12, dir: F };
        if (presa) {
          if (last) { const g = presa; soltar(); applyHit(f, g, fin); }
          else applyHit(f, presa, golpe);
        } else if (!f.remote) {
          // busca a quién atrapar con el golpe
          let atrapo = null;
          for (const g of enemiesOf(f)) {
            if (!g.alive || g.iframes > 0 || g.cineLock || chestOf(g).distanceTo(c) > 2.1) continue;
            const r = applyHit(f, g, last ? fin : golpe);
            if (r === true && !last && g.alive && !g.isBoss && !atrapo) atrapo = g;
          }
          if (atrapo) { presa = atrapo; grabVictimStart(f, atrapo, null, 1.2); sujetar(atrapo); }
        }
      }
    },
    onEnd: soltar,
  });
});
