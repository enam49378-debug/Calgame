/* Habilidad Despierta 1: Embestida Relámpago (Relámpago Zig-Zag · Triple Blitz)
   personaje: javi · movimiento: javiAwkDash · SIN cinemática (cámara 100% libre estilo TSB)
   - En suelo (1.58s, awk1_relampago_zigzag): 3 embestidas relámpago seguidas hacia donde miras
     con la cámara (re-apunta al lanzar cada blitz), atravesando rivales con rayos y rematando con
     una onda giratoria rompe-guardia + distorsión de campo (camWarp).
   - En el aire (1.05s, awk1_relampago_aereo): suspensión breve apuntando y picada diagonal
     meteórica con cráter eléctrico rompe-guardia al impactar el suelo. */
CF.mover('javiAwkDash', function (f, o) {
  const col = (o && o.color) || f.ch.color || '#38c8ff';
  const airH = f.pos.y - groundAt(f.pos.x, f.pos.z);
  const inAir = !f.onGround && airH >= 1.35;

  prepWeapon(f);

  // =========================================================================
  // VARIANTE AÉREA: Picada Diagonal Meteórica (1.05s)
  // =========================================================================
  if (inAir) {
    sfx('an_elec_charge', f.pos, .90);
    sfx('an_zap', f.pos, .80);
    animeGroundSeal(new V3(f.pos.x, f.pos.y - .2, f.pos.z), col, 2.4, .26, undefined, { noCrack: true });
    ringAt(chestOf(f), '#7be9ff', 2.8, .22);

    startAction(f, {
      name: 'javiAwkDashAir',
      bbClip: 'awk1_relampago_aereo',
      dur: 1.05,
      noControl: true,
      armor: true,
      aim: true,
      speedMul: 0,
      eyes: true,
      landed: false,
      flags: {},
      ghostT: 0,
      tick(a, t, dt) {
        const once = (k, T) => { if (!a.flags[k] && t >= T) { a.flags[k] = true; return true; } return false; };
        if (t < .22) {
          f.yaw = aimYawFor(f);
          f.vel.x *= Math.exp(-10 * dt);
          f.vel.z *= Math.exp(-10 * dt);
          f.vel.y = 1.6;
          return;
        }
        if (once('dive', .22)) {
          f.yaw = aimYawFor(f);
          const dir = fwd(f.yaw);
          f.vel.set(dir.x * 24, -34, dir.z * 24);
          animeSpearRibbon(
            () => f.spear && f.spearOut ? (f.model.root.updateMatrixWorld(true), f.spear.localToWorld(new V3(0, 0, 25 * PX))) : null,
            () => f.spear && f.spearOut ? f.spear.localToWorld(new V3(0, 0, 19 * PX)) : null,
            col, .48
          );
          animePierce(chestOf(f), new V3(dir.x, -.9, dir.z).normalize(), col, { len: 4.5, r: .95, dur: .24, needles: 10 });
          sfx('an_pierce', f.pos, 1.0);
          sfx('whoosh', f.pos, 1.0);
          if (f.isPlayer) { camWarp(.55, 1); G.fovKick = Math.max(G.fovKick, 11); G.linesI = Math.max(G.linesI, .90); }
        }
        if (!a.landed) {
          a.ghostT += dt;
          if (a.ghostT >= .045) { a.ghostT = 0; ghost(f, '#7be9ff', .42, .18); }
          const gY = groundAt(f.pos.x, f.pos.z);
          if (f.onGround || f.pos.y <= gY + .35 || t >= .58) {
            a.landed = true;
            f.pos.y = gY;
            f.vel.set(0, 0, 0);
            f.onGround = true;
            a.bbTime = .62;
            const gp = new V3(f.pos.x, gY, f.pos.z);
            crackDecal(new V3(gp.x, gp.y + .02, gp.z), 4.6);
            animeSlam(gp, col, { r: 5.8, shards: 12, needles: 20, fins: 12, dur: .40, noDome: true });
            animeHitFlare(new V3(gp.x, gp.y + .35, gp.z), fwd(f.yaw), '#ffffff', { heavy: true, size: 2.8, cross: true });
            for (let i = 0; i < 4; i++) {
              const ang = f.yaw + (i / 4) * TAU, rr = rand(2.2, 4.2);
              const sp = new V3(gp.x + Math.cos(ang) * rr, gp.y, gp.z + Math.sin(ang) * rr);
              animeLightning(new V3(sp.x + rand(-.9, .9), gp.y + 14, sp.z + rand(-.9, .9)), sp, col, { dur: .24, segs: 11, thick: .034, branches: 2 });
            }
            if (f.isPlayer) {
              impactFrame(col, .08);
              camWarp(.85, -1);
              G.fovKick = Math.max(G.fovKick, 14);
              G.shake = Math.max(G.shake, .72);
              G.linesI = 1;
            }
            sfx('an_thunder', gp, 1.0);
            sfx('boom', gp, 1.0);
            worldDamage(gp, 4.2, 1.4, f);
            for (const g of enemiesOf(f)) {
              if (!g.alive || g.remote || g.iframes > 0) continue;
              const d = Math.hypot(g.pos.x - gp.x, g.pos.z - gp.z);
              if (d <= 5.5 && Math.abs(g.pos.y - gp.y) <= 3.2) {
                const dir = d > 1e-3 ? new V3((g.pos.x - gp.x) / d, 0, (g.pos.z - gp.z) / d) : fwd(f.yaw);
                applyHit(f, g, { dmg: 24, kb: 17, up: 8.5, ragdoll: 1.1, guardBreak: true, hitstop: .06, shake: .45, color: col, dir });
              }
            }
          }
        } else {
          a.bbTime = Math.min(1.05, (a.bbTime || .62) + dt);
          f.vel.x *= Math.exp(-14 * dt);
          f.vel.z *= Math.exp(-14 * dt);
        }
      },
    });
    return;
  }

  // =========================================================================
  // VERSIÓN TERRESTRE: Relámpago Zig-Zag · Triple Blitz (1.58s)
  // =========================================================================
  const DASHES = [
    { id: 'd1', t0: .18, t1: .42, spd: 28, dmg: 10, stun: .42, kb: 7, up: 1.5, warp: .42, bank:  1, tilt:  .28 },
    { id: 'd2', t0: .56, t1: .80, spd: 31, dmg: 11, stun: .45, kb: 8, up: 2.0, warp: .56, bank: -1, tilt: -.32 },
    { id: 'd3', t0: .96, t1: 1.22, spd: 35, dmg: 10, stun: .50, kb: 9, up: 2.5, warp: .76, bank:  1, tilt:  .22 },
  ];

  sfx('an_elec_charge', f.pos, .85);
  animeGroundSeal(f.pos, col, 2.8, .35, undefined, { noCrack: true });
  animeDustRing(f.pos, 10, 2.2, '#8fa3b8');

  startAction(f, {
    name: 'javiAwkDash',
    bbClip: 'awk1_relampago_zigzag',
    dur: 1.58,
    noControl: true,
    armor: true,
    aim: true,
    speedMul: 0,
    eyes: true,
    flags: {},
    hitSets: { d1: new Set(), d2: new Set(), d3: new Set() },
    ghostT: 0,
    arcT: 0,
    tick(a, t, dt) {
      const once = (k, T) => { if (!a.flags[k] && t >= T) { a.flags[k] = true; return true; } return false; };

      // Carga inicial (0.00 - 0.18s)
      if (t < .18) {
        f.yaw = aimYawFor(f);
        const fr = Math.exp(-12 * dt);
        f.vel.x *= fr; f.vel.z *= fr;
        if (Math.random() < dt * 24) {
          const ang = rand(0, TAU), r = rand(1.4, 2.6);
          const p0 = new V3(f.pos.x + Math.cos(ang) * r, f.pos.y + rand(.2, 1.2), f.pos.z + Math.sin(ang) * r);
          animeNeedles(p0, col, { n: 1, dir: chestOf(f).sub(p0), speed: 14, len: .8, spread: .1, dur: .14 });
        }
        return;
      }

      // Cinta luminosa continua en la hoja durante los 3 blitz
      if (once('ribbon', .18)) {
        animeSpearRibbon(
          () => f.spear && f.spearOut ? (f.model.root.updateMatrixWorld(true), f.spear.localToWorld(new V3(0, 0, 25 * PX))) : null,
          () => f.spear && f.spearOut ? f.spear.localToWorld(new V3(0, 0, 19 * PX)) : null,
          col, 1.15
        );
      }

      // Buscar si estamos en alguno de los 3 blitz activos
      let cur = null;
      for (const ds of DASHES) {
        if (once(ds.id, ds.t0)) {
          // Re-apunta libremente hacia donde mira la cámara en el inicio de cada blitz!
          f.yaw = aimYawFor(f);
          const dir = fwd(f.yaw);
          animePierce(chestOf(f), dir, col, { len: 3.6 + ds.warp * 2.0, r: .85, dur: .20, needles: 10 });
          animeSlash(f, '#7be9ff', { tilt: ds.tilt, r: 2.35, w: .28, len: 2.6, dur: .18, dir: ds.bank, y: 1.15 });
          animeDustRing(f.pos, 10, 2.2, '#8fa3b8');
          sfx('dash_side', f.pos, 1.0);
          sfx('an_pierce', f.pos, .95);
          sfx('an_zap', f.pos, .85);
          if (f.isPlayer) {
            camWarp(ds.warp, ds.bank);
            G.fovKick = Math.max(G.fovKick, 10 + ds.warp * 10);
            G.shake = Math.max(G.shake, .22 + ds.warp * .18);
            G.linesI = Math.max(G.linesI, .88);
          }
        }
        if (t >= ds.t0 && t < ds.t1) cur = ds;
      }

      if (cur) {
        // Permite girar suavemente con la cámara incluso en pleno blitz
        const want = aimYawFor(f);
        f.yaw += wrapA(want - f.yaw) * Math.min(1, dt * 4.5);
        const dir = fwd(f.yaw);
        f.vel.x = dir.x * cur.spd;
        f.vel.z = dir.z * cur.spd;

        a.ghostT += dt;
        if (a.ghostT >= .042) { a.ghostT = 0; ghost(f, '#7be9ff', .42, .16); }
        a.arcT += dt;
        if (a.arcT >= .07) {
          a.arcT = 0;
          const a1 = rand(0, TAU);
          animeLightning(
            new V3(f.pos.x + Math.cos(a1) * .6, f.pos.y + rand(.3, 1.4), f.pos.z + Math.sin(a1) * .6),
            new V3(f.pos.x - dir.x * 1.8 + rand(-.4, .4), f.pos.y + rand(.2, 1.5), f.pos.z - dir.z * 1.8 + rand(-.4, .4)),
            col, { dur: .12, segs: 7, thick: .024, branches: 1 }
          );
        }

        // Hitbox perforante a lo largo del blitz
        const hitSet = a.hitSets[cur.id];
        for (const g of enemiesOf(f)) {
          if (!g.alive || g.remote || g.iframes > 0 || hitSet.has(g)) continue;
          const dx = g.pos.x - f.pos.x, dz = g.pos.z - f.pos.z, dy = Math.abs(g.pos.y - f.pos.y);
          if (dy > 2.3) continue;
          const d = Math.hypot(dx, dz);
          if (d > 3.35) continue;
          const dot = d > 1e-3 ? (dx * dir.x + dz * dir.z) / d : 1;
          if (dot < .05 && d > 1.55) continue;
          hitSet.add(g);
          applyHit(f, g, { dmg: cur.dmg, kb: cur.kb, up: cur.up, stun: cur.stun, hitstop: .03, shake: .24, color: col, dir });
          animeHitFlare(chestOf(g), dir, '#7be9ff', { heavy: true, size: 1.65, cross: true });
          animeLightning(chestOf(f), chestOf(g), '#ffffff', { dur: .14, segs: 8, thick: .026, branches: 1 });
          sfx('an_zap', g.pos, .85);
        }
        return;
      }

      // REMATE BARRIDO 360° ROMPE-GUARDIA al terminar Blitz #3 (1.22s)
      if (once('finisher', 1.22)) {
        const gp = new V3(f.pos.x, groundAt(f.pos.x, f.pos.z), f.pos.z);
        const dir = fwd(f.yaw);
        crackDecal(new V3(gp.x, gp.y + .02, gp.z), 4.2);
        animeSlash(f, '#38c8ff', { tilt: -.12, r: 3.1, w: .38, len: 4.8, dur: .24, dir: -1, y: 1.1 });
        animeSlam(gp, col, { r: 5.2, shards: 10, needles: 18, fins: 10, dur: .36, noDome: true });
        animeHitFlare(front(f, 1.4, 1.2), dir, '#ffffff', { heavy: true, size: 2.5, cross: true });
        for (let i = 0; i < 3; i++) {
          const ang = f.yaw + (i / 3) * TAU, rr = rand(2.2, 3.8);
          const sp = new V3(gp.x + Math.cos(ang) * rr, gp.y, gp.z + Math.sin(ang) * rr);
          animeLightning(new V3(sp.x + rand(-.8, .8), gp.y + 13, sp.z + rand(-.8, .8)), sp, col, { dur: .22, segs: 10, thick: .032, branches: 2 });
        }
        if (f.isPlayer) {
          impactFrame(col, .07);
          camWarp(.84, -1);
          G.fovKick = Math.max(G.fovKick, 15);
          G.shake = Math.max(G.shake, .65);
          G.linesI = 1;
        }
        sfx('an_thunder', gp, 1.0);
        sfx('m1_4', gp, 1.0);
        worldDamage(gp, 4.0, 1.2, f);
        for (const g of enemiesOf(f)) {
          if (!g.alive || g.remote || g.iframes > 0) continue;
          const d = Math.hypot(g.pos.x - gp.x, g.pos.z - gp.z);
          if (d <= 4.8 && Math.abs(g.pos.y - gp.y) <= 2.6) {
            const kDir = d > 1e-3 ? new V3((g.pos.x - gp.x) / d, 0, (g.pos.z - gp.z) / d) : dir;
            applyHit(f, g, { dmg: 14, kb: 18, up: 7.5, ragdoll: 1.0, guardBreak: true, hitstop: .055, shake: .42, color: col, dir: kDir });
          }
        }
      }

      // Pivotes entre dashes y frenada final: fricción suave manteniendo control de mira
      if (t < 1.22) f.yaw = aimYawFor(f);
      const fr = Math.exp(-10 * dt);
      f.vel.x *= fr; f.vel.z *= fr;
    },
  });
});
