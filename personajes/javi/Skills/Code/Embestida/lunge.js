/* Habilidad: Lanza Relámpago (TSB Combo Extender + Air Variant + Genshin Anime VFX)  ·  personaje: javi  ·  movimiento: lunge */
CF.mover('lunge', function (f, o) {
    const col = o.color || f.ch.color;
    const spearPt = zOff => {
      if (!f.model || !f.model.root) return chestOf(f);
      f.model.root.updateMatrixWorld(true);
      return f.spear && f.spearOut ? f.spear.localToWorld(new V3(0, 0, zOff * PX)) : chestOf(f);
    };

    // VARIANTE COMBO 4 -> 1: Picado Relámpago desde el salto de Picado del Dragón
    const s4Link = (!f.onGround || f._netS4Link) && G.time <= (f.s4LinkUntil || 0);
    f.s4LinkUntil = 0;
    const s4Ctx = f.s4LinkCtx || null;
    f.s4LinkCtx = null;
    if (s4Link) {
      const smooth = u => { const c = clamp(u, 0, 1); return c * c * (3 - 2 * c); };
      const resolveDiveAim = () => {
        const F0 = fwd(f.yaw);
        let best = (s4Ctx && s4Ctx.direct && s4Ctx.direct.alive && dist2d(f, s4Ctx.direct) < 20) ? s4Ctx.direct : null;
        let bestScore = 1e9;
        for (const g of enemiesOf(f)) {
          if (!g.alive) continue;
          const gp = chestOf(g);
          const dx = gp.x - f.pos.x, dz = gp.z - f.pos.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 20) continue;
          const dot = dist > 0.01 ? (dx * F0.x + dz * F0.z) / dist : 1;
          const nearAim = s4Ctx && s4Ctx.aimPt ? Math.hypot(gp.x - s4Ctx.aimPt.x, gp.z - s4Ctx.aimPt.z) : 99;
          if (dot < 0.05 && nearAim > 5.0) continue;
          const sc = dist * (1.25 - Math.max(0, dot) * 0.5) + (nearAim < 4.5 ? -3.0 : 0);
          if (sc < bestScore) { bestScore = sc; best = g; }
        }
        if (best) {
          const bp = chestOf(best);
          const cp = clampArena(new V3(bp.x, bp.y, bp.z), 0.9);
          return { pt: new V3(cp.x, groundAt(cp.x, cp.z, bp.y + 0.6), cp.z), target: best };
        }
        if (s4Ctx && s4Ctx.aimPt && Math.hypot(s4Ctx.aimPt.x - f.pos.x, s4Ctx.aimPt.z - f.pos.z) < 18) {
          const cp = clampArena(new V3(s4Ctx.aimPt.x, s4Ctx.aimPt.y, s4Ctx.aimPt.z), 0.9);
          return { pt: new V3(cp.x, groundAt(cp.x, cp.z, cp.y + 0.6), cp.z), target: null };
        }
        const hDist = clamp(4.5 + Math.max(0, f.pos.y - groundAt(f.pos.x, f.pos.z, f.pos.y + 0.5)) * 0.85, 4.5, 13.5);
        const p = clampArena(new V3(f.pos.x + F0.x * hDist, f.pos.y, f.pos.z + F0.z * hDist), 0.9);
        return { pt: new V3(p.x, groundAt(p.x, p.z, f.pos.y + 0.6), p.z), target: null };
      };

      const diveInfo = resolveDiveAim();
      let tgtPt = diveInfo.pt;
      const aimTarget = diveInfo.target;
      let launched = false, landed = false, landT = -1, trailT = 0;
      let caughtAir = null, comboTg = null, comboReleased = false;
      let beat2Done = false, beat3Done = false, beat4Done = false, finisherDone = false;
      const airSet = new Set();

      const releaseAir = () => {
        grabVictimRelease(f, caughtAir);
        caughtAir = null;
      };
      const releaseComboVictim = () => {
        comboReleased = true;
        grabVictimRelease(f, comboTg);
      };
      const trigger41Finisher = (g, pos, Fdir, label) => {
        if (finisherDone || !g) return;
        finisherDone = true;
        const gc = chestOf(g);
        animeImpactSequence('#7ef6ff');
        animeGroundSeal(pos, '#ffd86b', 4.6, 1.4);
        lightColumn(pos, '#ffd86b', 24, { r: 2.8, dur: .65 });
        hab4ComboFinisher(gc, Fdir, '#ffd86b');
        popText(gc, label || '¡TORMENTA DEL DRAGÓN!', '#ffd86b', 28);
        if (f.isPlayer) G.slowT = Math.max(G.slowT || 0, .28);
      };
      const alignComboVictim = (dt2) => {
        if (!comboTg || comboReleased || !comboTg.alive) return;
        const k = Math.max(0, act41.t - landT);
        const Fdir = fwd(f.yaw);
        const gap = k < 0.78 ? 1.65 : 1.65 + smooth((k - 0.78) / 0.14) * 0.45;
        const vx = f.pos.x + Fdir.x * gap, vz = f.pos.z + Fdir.z * gap;
        comboTg.pos.set(vx, groundAt(vx, vz, comboTg.pos.y + 0.6), vz);
        comboTg.yaw = f.yaw + Math.PI;
        comboTg.vel.set(0, 0, 0);
        comboTg.stun = Math.max(comboTg.stun, 1.5);
        if (comboTg.choreTrack && comboTg.anim) {
          comboTg.anim.bbR6 = true;
          comboTg.anim.play(comboTg.choreTrack, Math.min(1.44, k), dt2, true);
          comboTg.choreTime = k;
          comboTg.choreFrame = G.time;
        }
        if (comboTg.model && comboTg.model.root) {
          comboTg.model.root.position.copy(comboTg.pos);
          comboTg.model.root.rotation.y = comboTg.yaw;
          comboTg.model.root.updateMatrixWorld(true);
        }
      };

      const enterCombo41 = (tg, yawAim, landTime) => {
        landed = true;
        landT = landTime;
        if (isFinite(yawAim)) f.yaw = yawAim;
        comboTg = tg;
        comboReleased = false;
        act41.ghost = false;
        act41.speedMul = 0;
        act41.armor = true;
        act41.postPose = (_act, _t, dt2) => alignComboVictim(dt2);
        grabVictimStart(f, tg, 'habilidad_4_combo_victima', 2.1);
        act41.bbClip = 'habilidad_4_combo_remate';
        act41.bbStart = landTime;
        act41.dur = landTime + 1.44;
        popText(chestOf(f), '¡CADENA DEL DRAGÓN!', '#7ef6ff', 22);
      };

      const act41 = {
        name: 'lunge', bbClip: 'habilidad_4_combo_picado', bbStart: 0, dur: 1.15, aim: true, noControl: true, lockYaw: true, ghost: true,
        onNet(ev) {
          if (!ev) return;
          if (ev.m === 'l4c') {
            const tg = fighterByNetId(ev.v);
            if (tg && tg.alive) enterCombo41(tg, +ev.yw, landed ? landT : act41.t);
          } else if (ev.m === 'l4f') {
            const tg = fighterByNetId(ev.v) || f;
            trigger41Finisher(tg, new V3(+ev.px || f.pos.x, +ev.py || f.pos.y, +ev.pz || f.pos.z), fwd(f.yaw), '¡PICADO RELÁMPAGO!');
          }
        },
        start: () => {
          f.yaw = yawTo(f, { pos: tgtPt });
          f.vel.y = Math.max(f.vel.y, 3.0);
          f.vel.x *= .22; f.vel.z *= .22;
          sfx('an_meteor', f.pos); sfx('an_elec_charge', f.pos, .65);
          const p0 = chestOf(f), F0 = fwd(f.yaw);
          const aimDir = tgtPt.clone().sub(p0).normalize();
          hab4AirCharge(p0, '#ffd86b', .22, { aimDir });
          animeSigilFlash(p0, '#7ef6ff', { r: 2.55, dur: .28, mode: 'vert', yaw: f.yaw });
          hab4TargetMark(tgtPt, '#ffd86b', 4.1, .45);
          animeSparkles(p0, '#ffd86b', { n: 12, dir: F0, speed: 6.5, spread: 1.5, size: .55, dur: .42 });
          animeSpearRibbon(() => spearPt(24), () => spearPt(6), '#ffd86b', .68);
          popText(p0, '¡PICADO RELÁMPAGO!', '#ffd86b', 22);
        },
        tick: (a, t, dt) => {
          const F = fwd(f.yaw);
          if (!landed) {
            if (t >= 0.09) {
              if (!launched) {
                launched = true;
                const p0 = chestOf(f);
                const diveDir = tgtPt.clone().sub(p0).normalize();
                animePierce(p0, diveDir, '#7ef6ff', { len: 4.5, r: 1.05, dur: .28, needles: 12 });
                animeLightning(p0, front(f, 2.8, -.45), '#ffd86b', { dur: .20, segs: 8, thick: .034, branches: 2 });
              }
              if (aimTarget && aimTarget.alive) {
                const bp = chestOf(aimTarget);
                const cp = clampArena(new V3(bp.x, bp.y, bp.z), 0.9);
                tgtPt = new V3(cp.x, groundAt(cp.x, cp.z, bp.y + 0.6), cp.z);
              }
              const dx = tgtPt.x - f.pos.x, dz = tgtPt.z - f.pos.z;
              const hDist = Math.hypot(dx, dz);
              const floorY = groundAt(f.pos.x, f.pos.z, f.pos.y + 0.5);
              const height = Math.max(0.4, f.pos.y - tgtPt.y);
              const fallT = clamp(height / 30, 0.12, 0.44);
              const hSpd = hDist > 0.35 ? clamp(hDist / fallT, 10, 29) : 0;
              if (hDist > 0.35) {
                f.yaw = angLerp(f.yaw, Math.atan2(dx, dz), Math.min(1, dt * 16));
                const dF = new V3(dx / hDist, 0, dz / hDist);
                f.vel.x = dF.x * hSpd; f.vel.z = dF.z * hSpd;
              } else {
                f.vel.x *= .4; f.vel.z *= .4;
              }
              f.vel.y = -30;

              trailT -= dt;
              if (trailT <= 0) {
                trailT = .04;
                const tip = spearPt(24);
                const dVec = new V3(f.vel.x, f.vel.y, f.vel.z).normalize();
                ghost(f, '#6ef3ff', .32, .16);
                hab4MeteorTrail(tip, dVec, '#ffd86b', 3.4);
                animeLightning(tip, chestOf(f), '#9ef9ff', { dur: .12, segs: 5, thick: .024, branches: 1 });
              }

              // Enganche aéreo en plena caída: si atraviesa un enemigo suspendido, lo clava hasta el cráter
              if (!f.remote) {
                if (!caughtAir) {
                  const probe = front(f, 0.95, 0.65);
                  for (const g of enemiesOf(f)) {
                    if (!g.alive || g.iframes > 0) continue;
                    if (chestOf(g).distanceTo(probe) < 1.95 + (g.hitR || 0)) {
                      const resAir = applyHit(f, g, { dmg: 3.5, stun: 1.6, kb: 0, up: 0, otg: true, dir: F, color: '#7ef6ff', set: airSet, hitstop: .035, shake: .20, sound: 'm1_1' });
                      animeHitFlare(chestOf(g), new V3(F.x, -1, F.z), '#ffd86b', { heavy: false, size: 2.1, dur: .22 });
                      if (resAir === true && g.alive && !g.isBoss) {
                        caughtAir = g;
                        grabVictimStart(f, g, null, 1.8);
                      }
                      break;
                    }
                  }
                } else if (caughtAir.alive) {
                  const carryPt = front(f, 1.35, 0);
                  const cFloor = groundAt(carryPt.x, carryPt.z, f.pos.y + 0.5);
                  caughtAir.pos.set(carryPt.x, Math.max(cFloor + 0.1, f.pos.y - 0.15), carryPt.z);
                  caughtAir.vel.set(0, 0, 0);
                  if (!caughtAir.remote) caughtAir.stun = Math.max(caughtAir.stun, 0.9);
                }
              }

              // Llegada al suelo: ¡IMPACTO DE CRÁTER + TRANSICIÓN A COMBO!
              if (t >= 0.12 && (f.onGround || f.pos.y <= floorY + 0.25 || t > 0.72)) {
                landed = true; landT = t;
                a.ghost = false; a.speedMul = 0;
                f.pos.y = floorY; f.vel.set(0, 0, 0); f.onGround = true;

                const gp = new V3(f.pos.x + F.x * 1.15, groundAt(f.pos.x + F.x * 1.15, f.pos.z + F.z * 1.15, f.pos.y + 0.6), f.pos.z + F.z * 1.15);
                hab4ComboSlam(gp, col, 4.1);
                if (typeof worldDamage === 'function') worldDamage(gp, 4.1, 1, 14, f.destPow || 1);
                sfx('an_explosion', gp); sfx('an_hit_heavy', gp); sfx('an_debris', gp, 1.0); shakeFrom(gp, .56);

                if (f.remote) {
                  a.bbClip = 'habilidad_4_combo_vacio';
                  a.bbStart = t;
                  a.dur = t + 0.52;
                  return;
                }

                let mainTg = null, mainDist = 1e9;
                if (caughtAir && caughtAir.alive && Math.hypot(caughtAir.pos.x - gp.x, caughtAir.pos.z - gp.z) <= 5.2) {
                  mainTg = caughtAir;
                } else {
                  for (const g of enemiesOf(f)) {
                    if (!g.alive) continue;
                    const c = chestOf(g);
                    const hd = Math.hypot(c.x - gp.x, c.z - gp.z), vd = Math.abs(c.y - gp.y);
                    if (hd <= 4.1 + (g.hitR || 0) && vd <= 3.6 && hd < mainDist) { mainDist = hd; mainTg = g; }
                  }
                }
                releaseAir();

                let chainedCombo = false;
                if (mainTg && mainTg.alive) {
                  const wasAlive = mainTg.alive;
                  if (mainTg.ragdoll > 0) mainTg.ragdoll = 0;
                  f.yaw = yawTo(f, mainTg);
                  const resMain = applyHit(f, mainTg, { dmg: 6.0, stun: 2.2, kb: 0, up: 0, guardBreak: true, otg: true, dir: fwd(f.yaw), color: '#7ef6ff', hitstop: .065, shake: .36, sound: 'm1_3' });
                  hab2ImpactPrism(chestOf(mainTg), fwd(f.yaw), '#ffd86b', { heavy: true, size: 2.6, dur: .28 });
                  if (resMain === true) {
                    f.lastM1Target = mainTg; f.lastM1Time = G.time;
                    if (wasAlive && !mainTg.alive) {
                      trigger41Finisher(mainTg, gp, fwd(f.yaw), '¡PICADO RELÁMPAGO!');
                      sendActionNet(f, { m: 'l4f', v: netFighterId(mainTg), px: r2(gp.x), py: r2(gp.y), pz: r2(gp.z) });
                    } else if (mainTg.alive && !mainTg.isBoss) {
                      chainedCombo = true;
                      enterCombo41(mainTg, f.yaw, t);
                      sendActionNet(f, { m: 'l4c', v: netFighterId(mainTg), yw: r2(f.yaw) });
                    }
                  }
                }

                // Onda expansiva a enemigos secundarios dentro del radio del cráter
                for (const g of enemiesOf(f)) {
                  if (!g.alive || g === mainTg) continue;
                  const c = chestOf(g);
                  const hd = Math.hypot(c.x - gp.x, c.z - gp.z), vd = Math.abs(c.y - gp.y);
                  if (hd <= 4.1 + (g.hitR || 0) && vd <= 3.6) {
                    const outD = new V3(g.pos.x - gp.x, 0, g.pos.z - gp.z);
                    if (outD.lengthSq() < .01) outD.copy(F);
                    const wasA = g.alive;
                    applyHit(f, g, { dmg: 10.5, kb: 12.5, up: 7.8, ragdoll: 1.15, guardBreak: true, otg: true, dir: outD, color: col, hitstop: .06, shake: .30, sound: 'm1_4' });
                    if (wasA && !g.alive && !finisherDone && !chainedCombo) trigger41Finisher(g, gp, outD, '¡PICADO RELÁMPAGO!');
                  }
                }

                if (!chainedCombo) {
                  a.bbClip = 'habilidad_4_combo_vacio';
                  a.bbStart = t;
                  a.dur = t + 0.52;
                }
              }
            }
            return;
          }

          // Fase 2: Beats sincronizados de `habilidad_4_combo_remate` (0.28s, 0.48s, 0.80s)
          if (!comboTg) return;
          const k = t - landT;
          const strikeSubHit = (hitOpts, fxFn) => {
            const cPos = front(f, 1.75, 1.15);
            const hitSet = new Set();
            const doOne = (g) => {
              if (!g || !g.alive || hitSet.has(g)) return;
              hitSet.add(g);
              if (g.ragdoll > 0 && !hitOpts.ragdoll) g.ragdoll = 0;
              const wasA = g.alive;
              const res = applyHit(f, g, hitOpts);
              if (res === true) {
                f.lastM1Target = g; f.lastM1Time = G.time;
                if (fxFn) fxFn(g);
                if (wasA && !g.alive && g === comboTg && !hitOpts.finalBeat) releaseComboVictim();
              }
            };
            if (comboTg.alive) doOne(comboTg);
            for (const g of enemiesOf(f)) {
              if (hitSet.has(g) || !g.alive) continue;
              if (chestOf(g).distanceTo(cPos) < 2.25 + (g.hitR || 0)) doOne(g);
            }
          };

          if (!beat2Done && k >= 0.28) {
            beat2Done = true;
            sfx('an_swing', f.pos, .92); sfx('an_zap', f.pos, .62);
            animeSlash(f, '#7ef6ff', { tilt: -.58, r: 2.65, w: .68, len: 2.9, dur: .24, dir: -1 });
            animeLightning(front(f, .8, .4), front(f, 2.3, 2.1), '#ffd86b', { dur: .18, segs: 7, thick: .030, branches: 1 });
            strikeSubHit({ dmg: 3.5, stun: 1.5, kb: 0, up: 0, otg: true, dir: F, color: '#7ef6ff', hitstop: .045, shake: .22, sound: 'm1_2' },
              g => hab2ImpactPrism(chestOf(g), F, '#ffd86b', { size: 1.9, dur: .22 }));
          }
          if (!beat3Done && k >= 0.48) {
            beat3Done = true;
            sfx('an_swing', f.pos, .95); sfx('an_zap', f.pos, .70);
            hab2RazorCross(f, '#6ef3ff', { tilt: .12, r: 2.75, dir: 1, dur: .26 });
            animeNeedles(front(f, 1.5, 1.2), '#ffd86b', { n: 8, dir: F, speed: 12, len: 1.4, spread: .5, dur: .22 });
            strikeSubHit({ dmg: 3.5, stun: 1.5, kb: 0, up: 0, otg: true, dir: F, color: col, hitstop: .05, shake: .24, sound: 'm1_3' },
              g => hab3CycloneCatch(chestOf(g), F, '#7ef6ff', { size: 2.1, dur: .24 }));
          }
          if (!beat4Done && k >= 0.80) {
            beat4Done = true;
            const tgSnap = comboTg;
            releaseComboVictim();
            sfx('an_thunder', f.pos, .85); sfx('an_hit_heavy', f.pos); sfx('an_zap', f.pos, .90);
            const gpFin = front(f, 1.75, 1.15);
            hab4ComboFinisher(gpFin, F, '#ffd86b');
            animeSlam(front(f, 1.65, 0), '#7ef6ff', { r: 3.3, shards: 8, needles: 12, fins: 8 });
            shakeFrom(f.pos, .48);
            const killed = [];
            const hitSet = new Set();
            const doFin = (g) => {
              if (!g || !g.alive || hitSet.has(g)) return;
              hitSet.add(g);
              const wasA = g.alive;
              const res = applyHit(f, g, { dmg: 7.5, kb: 24, up: 10.2, ragdoll: 1.75, guardBreak: true, otg: true, dir: F, color: '#ffd86b', hitstop: .095, shake: .48, sound: 'm1_4' });
              if (res === true) {
                hab2ImpactPrism(chestOf(g), F, '#ffd86b', { heavy: true, size: 3.1, dur: .34 });
                if (wasA && !g.alive) killed.push(g);
              }
            };
            if (tgSnap && tgSnap.alive) doFin(tgSnap);
            for (const g of enemiesOf(f)) {
              if (!g.alive || hitSet.has(g)) continue;
              if (chestOf(g).distanceTo(gpFin) < 2.6 + (g.hitR || 0)) doFin(g);
            }
            if (killed.length > 0) {
              trigger41Finisher(killed[0], killed[0].pos.clone(), F, '¡TORMENTA DEL DRAGÓN!');
            } else if (tgSnap) {
              popText(chestOf(tgSnap), '¡RELÁMPAGO DRAGÓN!', '#ffd86b', 24);
            }
          }
        },
        onEnd: () => {
          releaseAir();
          releaseComboVictim();
          f.vel.x *= .20; f.vel.z *= .20;
        },
      };
      startAction(f, act41);
      return;
    }

    // VARIANTE AÉREA: Suspensión con sigilo celeste -> picado meteórico diagonal rompe-guardia
    if (!f.onGround) {
      let landed = false, launched = false, trailT = 0;
      const airSet = new Set();
      startAction(f, {
        name: 'lunge', bbClip: 'habilidad_1_aerea', bbStart: 0, dur: .86, aim: true, noControl: true, lockYaw: true, ghost: true,
        start: () => {
          f.vel.y = Math.max(f.vel.y, 2.5);
          sfx('an_jump_air', f.pos); sfx('an_elec_charge', f.pos, .45);
          const F = fwd(f.yaw), p0 = chestOf(f);
          animeSigilFlash(p0, col, { r: 2.35, dur: .28, mode: 'vert', yaw: f.yaw });
          animeSparkles(p0, col, { n: 10, dir: new V3(0, 1, 0), speed: 6.2, spread: 1.5, size: .54, dur: .42 });
          animeSpearRibbon(() => spearPt(24), () => spearPt(7), '#4ae8ff', .60);
        },
        tick: (a, t, dt) => {
          const F = fwd(f.yaw);
          if (!landed && t >= .09) {
            if (!launched) {
              launched = true;
              const p0 = chestOf(f);
              animePierce(p0, new V3(F.x, -1.05, F.z), '#5ce8ff', { len: 3.9, r: .96, dur: .28, needles: 10 });
              animeLightning(p0, front(f, 2.6, -.35), '#8af6ff', { dur: .18, segs: 8, thick: .030, branches: 1 });
            }
            f.vel.x = F.x * 25; f.vel.z = F.z * 25; f.vel.y = -26;
            trailT -= dt;
            if (trailT <= 0) {
              trailT = .05;
              const tip = spearPt(24);
              ghost(f, col, .32, .16);
              animeNeedles(chestOf(f), col, { n: 4, dir: new V3(-F.x, 1, -F.z), speed: 11, len: 1.25, spread: .38, dur: .18 });
              animeLightning(tip, tip.clone().add(new V3(rand(-.8, .8), .95, rand(-.8, .8))), '#7ef6ff', { dur: .12, segs: 5, thick: .022, branches: 0 });
            }
            if (hitArea(f, front(f, 1.3, .8), 1.45, { dmg: 6, stun: .45, kb: 4, up: -14, otg: true, color: col, set: airSet, hitstop: .04, shake: .20, sound: 'm1_2' })) {
              animeHitFlare(front(f, 1.3, .9), new V3(F.x, -1, F.z), '#6ff4ff', { heavy: false, size: 1.9, dur: .20 });
            }
            if (f.onGround || t > .54) {
              landed = true; a.ghost = false; f.vel.x *= .12; f.vel.z *= .12; f.vel.y = 0;
              a.bbClip = 'habilidad_1_aerea_impacto'; a.bbStart = t;
              const gp = new V3(f.pos.x + F.x * 1.15, groundAt(f.pos.x + F.x * 1.15, f.pos.z + F.z * 1.15), f.pos.z + F.z * 1.15);
              explode(f, new V3(gp.x, gp.y + .5, gp.z), 3.25, { dmg: o.dmg || 12, kb: 9.5, up: 6.8, ragdoll: 1.0, guardBreak: true, otg: true, color: col, hitstop: .09, shake: .44, sound: 'm1_4' });
              animeGroundSeal(gp, col, 3.6, .95);
              animeSlam(gp, col, { r: 3.45, shards: 8, needles: 14, fins: 9 });
              animeSigilFlash(new V3(gp.x, gp.y + .22, gp.z), '#7ef6ff', { r: 3.1, dur: .36, mode: 'flat' });
              animeSparkles(new V3(gp.x, gp.y + .55, gp.z), col, { n: 14, dir: new V3(0, 1, 0), speed: 8.2, spread: 1.7, size: .60, dur: .52 });
              for (let b = 0; b < 3; b++) {
                const ang = f.yaw + (b - 1) * 1.15;
                animeLightning(new V3(gp.x, gp.y + .15, gp.z), new V3(gp.x + Math.sin(ang) * 2.9, gp.y + 2.4, gp.z + Math.cos(ang) * 2.9), '#7ff6ff', { dur: .22, segs: 8, thick: .032, branches: 1 });
              }
              popText(chestOf(f), '¡CAÍDA RELÁMPAGO!', '#6ef3ff', 22);
              a.dur = Math.max(a.dur, t + .38);
            }
          }
        },
        onEnd: () => { f.vel.x *= .28; f.vel.z *= .28; },
      });
      return;
    }

    // VARIANTE EN SUELO: Lanza Relámpago (Combo Extender veloz -> barrido eléctrico 180° -> M1×3
    //                    + Variante de Muerte "Caza en el Aire" si conecta sobre víctima con poca vida!)
    let caught = null, hit1T = -1, hit2Done = false, stopped = false, dashStarted = false, trailT = 0;
    let finActive = false, finTg = null, finT0 = 0, finBase = null, finImpactPt = null, finDir = null;
    let finB1 = false, finB2 = false, finB3 = false, finB4 = false, finSlam = false;
    let finCamPos = null, finCamLook = null, finCamRoll = 0;
    const smFin = u => { const c = clamp(u, 0, 1); return c * c * (3 - 2 * c); };
    const ezFin = u => 1 - Math.pow(1 - clamp(u, 0, 1), 3);

    const releaseFinisherVictim = () => {
      grabVictimRelease(f, finTg);
      finTg = null;
    };
    const stopFinisherCam = () => {
      if (G.camScript && G.camScript._javiH1Fin) G.camScript = null;
    };

    const computeFinisherPos = (fk) => {
      const F0 = finDir;
      const R0 = new V3(-F0.z, 0, F0.x);
      const baseP = finBase;
      const impP = finImpactPt;

      // Posición víctima (solo hasta t=1.06s, luego queda liberada por el impacto)
      const vp = new V3();
      if (fk < 0.14) {
        const u = smFin(fk / 0.14);
        vp.set(baseP.x + F0.x * (1.7 + u * 0.35), 0, baseP.z + F0.z * (1.7 + u * 0.35));
        vp.y = groundAt(vp.x, vp.z, baseP.y + 0.5) + u * 0.35;
      } else if (fk < 0.34) {
        const u = ezFin((fk - 0.14) / 0.20);
        const cx = baseP.x + F0.x * (2.05 + u * 1.35);
        const cz = baseP.z + F0.z * (2.05 + u * 1.35);
        const gy = groundAt(cx, cz, baseP.y + 0.8);
        vp.set(cx, gy + 0.35 + u * 4.25, cz);
      } else if (fk < 0.82) {
        let sx = 0, sy = 4.6;
        if (fk >= 0.42 && fk < 0.66) {
          const u1 = ezFin(Math.min(1, (fk - 0.42) / 0.14));
          sx = -0.55 * u1;
          sy = 4.6 + 0.18 * Math.sin(u1 * Math.PI);
        } else if (fk >= 0.66) {
          const u2 = ezFin(Math.min(1, (fk - 0.66) / 0.14));
          sx = -0.55 + 0.90 * u2;
          sy = 4.6 + 0.45 * u2;
        }
        const cx = baseP.x + F0.x * 3.4 + R0.x * sx;
        const cz = baseP.z + F0.z * 3.4 + R0.z * sx;
        vp.set(cx, groundAt(cx, cz, baseP.y + 0.8) + sy, cz);
      } else {
        const u = clamp((fk - 0.82) / 0.24, 0, 1);
        const k2 = u * u;
        const sx = 0.35 * (1 - k2);
        const cx = (baseP.x + F0.x * 3.4) * (1 - k2) + impP.x * k2 + R0.x * sx;
        const cz = (baseP.z + F0.z * 3.4) * (1 - k2) + impP.z * k2 + R0.z * sx;
        const gy = groundAt(cx, cz, impP.y + 0.8);
        vp.set(cx, (gy + 5.05) * (1 - k2) + gy * k2, cz);
      }
      const vc = clampArena(vp, 0.9);
      vp.x = vc.x; vp.z = vc.z;

      // Posición atacante Javi (0..1.68s)
      const ap = new V3();
      if (fk < 0.14) {
        const u = smFin(fk / 0.14);
        ap.set(baseP.x + F0.x * (u * 0.65), 0, baseP.z + F0.z * (u * 0.65));
        ap.y = groundAt(ap.x, ap.z, baseP.y + 0.5);
      } else if (fk < 0.34) {
        // Flash step detrás de la víctima en el aire
        const u = ezFin((fk - 0.14) / 0.20);
        const goalX = vp.x + F0.x * 1.45, goalZ = vp.z + F0.z * 1.45;
        ap.set(
          (baseP.x + F0.x * 0.65) * (1 - u) + goalX * u,
          (baseP.y) * (1 - u) + (vp.y + 0.25) * u,
          (baseP.z + F0.z * 0.65) * (1 - u) + goalZ * u
        );
      } else if (fk < 0.52) {
        // Corte aéreo #1: cruza por la derecha-frente hacia la izquierda
        const u = smFin((fk - 0.34) / 0.18);
        ap.set(vp.x + F0.x * (1.45 - 1.9 * u) + R0.x * (u * 1.45), vp.y + 0.25 - 0.15 * u, vp.z + F0.z * (1.45 - 1.9 * u) + R0.z * (u * 1.45));
      } else if (fk < 0.72) {
        // Corte aéreo #2: pivotea al otro lado y sube por encima
        const u = smFin((fk - 0.52) / 0.20);
        ap.set(vp.x - F0.x * (0.45 + 0.75 * u) + R0.x * (1.45 - 2.65 * u), vp.y + 0.10 + 0.65 * u, vp.z - F0.z * (0.45 + 0.75 * u) + R0.z * (1.45 - 2.65 * u));
      } else if (fk < 0.86) {
        // Ápex encima-detrás cargando la lanza hacia abajo
        const u = smFin((fk - 0.72) / 0.14);
        const hx = impP.x - F0.x * 1.15, hz = impP.z - F0.z * 1.15;
        const hy = groundAt(hx, hz, impP.y + 0.8) + 6.1;
        ap.set(
          (vp.x - F0.x * 1.2 - R0.x * 1.2) * (1 - u) + hx * u,
          (vp.y + 0.75) * (1 - u) + hy * u,
          (vp.z - F0.z * 1.2 - R0.z * 1.2) * (1 - u) + hz * u
        );
      } else if (fk < 1.06) {
        // Picada meteórica al suelo
        const u = clamp((fk - 0.86) / 0.20, 0, 1);
        const k2 = u * u;
        const lx = impP.x - F0.x * 1.15, lz = impP.z - F0.z * 1.15;
        const gy = groundAt(lx, lz, impP.y + 0.8);
        ap.set(lx, (gy + 6.1) * (1 - k2) + gy * k2, lz);
      } else {
        const lx = impP.x - F0.x * 1.15, lz = impP.z - F0.z * 1.15;
        ap.set(lx, groundAt(lx, lz, impP.y + 0.8), lz);
      }
      const ac = clampArena(ap, 0.9);
      ap.x = ac.x; ap.z = ac.z;
      return { ap, vp };
    };

    const syncFinisherActors = (fk, dt2) => {
      if (!finActive || !finBase) return;
      const { ap, vp } = computeFinisherPos(fk);
      f.pos.copy(ap);
      f.vel.set(0, 0, 0);
      f.onGround = (fk <= 0.14 || fk >= 1.05);
      if (finTg && finTg.alive && fk < 1.06) {
        if (Math.hypot(vp.x - f.pos.x, vp.z - f.pos.z) > 0.25) {
          f.yaw = yawTo(f, { pos: vp });
        }
      } else if (fk >= 1.06) {
        f.yaw = Math.atan2(finDir.x, finDir.z);
      }
      if (f.model && f.model.root) {
        f.model.root.position.copy(f.pos);
        f.model.root.rotation.y = f.yaw;
        f.model.root.updateMatrixWorld(true);
      }
      if (finTg && finTg.alive && fk < 1.06) {
        finTg.pos.copy(vp);
        finTg.vel.set(0, 0, 0);
        finTg.onGround = (fk <= 0.14);
        if (!finTg.remote) finTg.stun = Math.max(finTg.stun, 1.8);
        finTg.yaw = Math.atan2(-finDir.x, -finDir.z);
        if (finTg.choreTrack && finTg.anim && dt2 > 0) {
          finTg.anim.bbR6 = true;
          finTg.anim.play(finTg.choreTrack, Math.min(1.68, fk), dt2, true);
          finTg.choreTime = Math.min(1.68, fk);
          finTg.choreFrame = G.time;
        }
        if (finTg.model && finTg.model.root) {
          finTg.model.root.position.copy(finTg.pos);
          finTg.model.root.rotation.y = finTg.yaw;
          finTg.model.root.updateMatrixWorld(true);
        }
      }
    };

    const startFinisherCam = () => {
      if (!f.isPlayer || G.camScript) return;
      finCamPos = camera.position.clone();
      finCamLook = chestOf(f).clone();
      finCamRoll = 0;
      G.camScript = {
        _javiH1Fin: true,
        fn(dt) {
          if (!finActive || !f.alive || !f.action) return false;
          const fk = Math.max(0, f.action.t - finT0);
          const F0 = finDir, R0 = new V3(-F0.z, 0, F0.x);
          const focusP = (finTg && finTg.alive && fk < 1.06)
            ? f.pos.clone().lerp(finTg.pos, 0.55).add(new V3(0, 1.0, 0))
            : finImpactPt.clone().add(new V3(0, 1.2, 0));
          const wantPos = new V3(), wantLook = focusP.clone();
          let wantFov = 60, wantRoll = 0, lerpSpd = 12;

          if (fk < 0.34) {
            // Contrapicado lateral siguiendo el gancho y el salto eléctrico al cielo
            const u = smFin(fk / 0.34);
            wantPos.copy(focusP).addScaledVector(R0, 5.2 + u * 1.2).addScaledVector(F0, -2.0 + u * 0.8);
            wantPos.y = Math.max(finBase.y + 1.4, focusP.y - 1.4 + u * 0.8);
            wantFov = 58 + u * 8;
            wantRoll = -0.04 * u;
            lerpSpd = 14;
          } else if (fk < 0.84) {
            // Órbita lateral rápida en el aire mostrando los 2 cortes eléctricos cruzados
            const u = smFin((fk - 0.34) / 0.50);
            const ang = (u - 0.5) * 0.85;
            const sideD = 5.8 * Math.cos(ang), backD = 5.8 * Math.sin(ang);
            wantPos.copy(focusP).addScaledVector(R0, sideD).addScaledVector(F0, backD);
            wantPos.y = focusP.y + 0.55 - u * 0.3;
            wantFov = 66 - u * 4;
            wantRoll = 0.035 * Math.sin(u * Math.PI);
            lerpSpd = 13;
          } else if (fk < 1.06) {
            // Baja con la picada meteórica hacia la zona del cráter
            const u = ezFin((fk - 0.84) / 0.22);
            wantPos.copy(focusP).addScaledVector(R0, 5.8 + u * 1.4).addScaledVector(F0, -2.2);
            wantPos.y = Math.max(finImpactPt.y + 2.0, focusP.y + 1.0 - u * 1.4);
            wantFov = 64 + u * 12;
            wantRoll = 0.05 * u;
            lerpSpd = 15;
          } else {
            // Cráter final y arranque heroico de lanza
            const u = ezFin((fk - 1.06) / 0.62);
            wantPos.copy(finImpactPt).addScaledVector(R0, 7.2 - u * 2.4).addScaledVector(F0, -3.4 - u * 0.8);
            wantPos.y = finImpactPt.y + 2.5 - u * 0.4;
            wantLook.copy(finImpactPt).lerp(chestOf(f), 0.35).add(new V3(0, 0.85, 0));
            wantFov = 74 - u * 14;
            wantRoll = 0.03 * (1 - u);
            lerpSpd = 9.5;
          }

          const lk = Math.min(1, dt * lerpSpd);
          finCamPos.lerp(wantPos, lk);
          finCamLook.lerp(wantLook, lk);
          finCamRoll += (wantRoll - finCamRoll) * Math.min(1, dt * 10);
          camera.position.copy(finCamPos);
          if (G.shake > 0) {
            const sh = G.shake * 0.28;
            camera.position.x += rand(-sh, sh); camera.position.y += rand(-sh, sh); camera.position.z += rand(-sh, sh);
          }
          camera.up.set(0, 1, 0);
          camera.lookAt(finCamLook);
          const tr = finCamRoll + (CAMFX.roll || 0);
          if (Math.abs(tr) > 1e-4) camera.rotateZ(tr);
          cam.fov += (wantFov - cam.fov) * Math.min(1, dt * 11);
          camera.fov = cam.fov;
          camera.updateProjectionMatrix();
          return true;
        },
        cleanup: stopFinisherCam,
      };
    };

    const enterH1Finisher = (g, basePt, dirV, impPt) => {
      stopped = true;
      finActive = true; finTg = g; finT0 = lungeAct.t;
      finDir = dirV.clone();
      finBase = basePt.clone();
      finImpactPt = impPt.clone();
      lungeAct.ghost = true; lungeAct.armor = true; lungeAct.lockYaw = false;
      lungeAct.bbClip = 'habilidad_1_finisher'; lungeAct.bbStart = lungeAct.t;
      lungeAct.dur = lungeAct.t + 1.68;
      f.iframes = Math.max(f.iframes, 1.75);
      lungeAct.postPose = (_act, _t, dt2) => {
        if (finActive) syncFinisherActors(Math.max(0, _t - finT0), dt2);
      };
      grabVictimStart(f, g, 'habilidad_1_finisher_victima', 2.6);
      startFinisherCam();
    };
    const enterH1Combo = (g, hitTime) => {
      stopped = true; hit1T = hitTime; caught = g;
      f.s1LinkTarget = g; f.s1LinkUntil = G.time + 2.8;
      lungeAct.ghost = false;
      lungeAct.bbClip = 'habilidad_1_combo'; lungeAct.bbStart = hitTime;
      lungeAct.dur = Math.max(lungeAct.dur, hitTime + .46);
    };

    const lungeAct = {
      name: 'lunge', bbClip: 'habilidad_1_embestida', bbStart: 0, dur: .64, aim: true, noControl: true, lockYaw: true, ghost: true,
      onNet(ev) {
        if (!ev) return;
        const tg = fighterByNetId(ev.v);
        if (ev.m === 'l1f' && !finActive && tg && tg.alive) {
          enterH1Finisher(tg, new V3(+ev.bx || f.pos.x, +ev.by || f.pos.y, +ev.bz || f.pos.z), new V3(+ev.dx || 0, 0, +ev.dz || 1).normalize(), new V3(+ev.ix || tg.pos.x, +ev.iy || tg.pos.y, +ev.iz || tg.pos.z));
        } else if (ev.m === 'l1c' && !caught && !finActive && tg && tg.alive) {
          enterH1Combo(tg, hit1T >= 0 ? hit1T : lungeAct.t);
        }
      },
      start: () => {
        f.vel.x *= .18; f.vel.z *= .18;
        sfx('an_elec_charge', f.pos, .7); sfx('an_shing', f.pos, .5);
        const p0 = chestOf(f);
        animeSigilFlash(p0, col, { r: 2.25, dur: .28, mode: 'vert', yaw: f.yaw });
        animeGroundSeal(f.pos, col, 2.5, .48, undefined, { noCrack: true });
        animeSparkles(p0, col, { n: 10, dir: fwd(f.yaw), speed: 5.5, spread: 1.45, size: .50, dur: .40 });
        const tip = spearPt(24), base = spearPt(-2);
        animeLightning(base, tip, '#9cf9ff', { dur: .14, segs: 7, thick: .028, branches: 1 });
      },
      tick: (a, t, dt) => {
        const F = fwd(f.yaw);

        // ---------------------------------------------------------------------
        // VARIANTE DE MUERTE (OPCIÓN C): CAZA EN EL AIRE (1.68s)
        // ---------------------------------------------------------------------
        if (finActive) {
          const fk = t - finT0;
          syncFinisherActors(fk, 0);

          // Beat 1 (t=0.14s): Gancho ascendente que catapulta a la víctima al aire
          if (!finB1 && fk >= 0.12) {
            finB1 = true;
            const launchPos = finTg ? chestOf(finTg) : front(f, 1.8, 1.3);
            sfx('an_swing_heavy', f.pos, 1.0); sfx('an_jump_air', f.pos, .95); sfx('an_zap', f.pos, .85);
            animeSlash(f, '#7ef6ff', { tilt: -1.15, r: 2.8, w: .72, len: 3.1, dur: .24, dir: -1 });
            if (typeof VFX3D !== 'undefined') VFX3D.slashArc3D(chestOf(f), f.yaw, '#7ef6ff', { scale: 1.35, tilt: -1.05, dir: -1, dur: .26 });
            animeDustRing(finBase, 14, 3.2, '#8fa3b8');
            animeLightning(finBase, launchPos.clone().add(new V3(0, 4.2, 0)), '#9ef9ff', { dur: .22, segs: 9, thick: .034, branches: 2 });
            if (f.isPlayer) G.shake = Math.max(G.shake, .28);
          }

          // Beat 2 (t=0.22s): Despegue relámpago apareciendo detrás en el aire
          if (!finB2 && fk >= 0.20) {
            finB2 = true;
            sfx('tsb_whoosh', f.pos, .90); sfx('an_elec_charge', f.pos, .75);
            ghost(f, '#7ef6ff', .50, .20);
            animeNeedles(chestOf(f), '#7ef6ff', { n: 8, dir: new V3(0, -1, 0), speed: 14, len: 1.4, spread: .45, dur: .20 });
            if (typeof VFX3D !== 'undefined') VFX3D.sonicCone3D(chestOf(f), new V3(0, 1, 0), '#7be9ff', { scale: .95, dur: .28 });
          }

          // Estela eléctrica mientras caza en el aire
          if (fk >= 0.18 && fk < 1.05) {
            trailT -= dt;
            if (trailT <= 0) {
              trailT = .052;
              ghost(f, '#6ef3ff', .36, .16);
              animeLightning(spearPt(24), chestOf(f), '#8ff7ff', { dur: .12, segs: 5, thick: .022, branches: 1 });
            }
          }

          // Beat 3 (t=0.42s): Corte aéreo #1 (D -> I)
          if (!finB3 && fk >= 0.42) {
            finB3 = true;
            sfx('an_swing', f.pos, 1.0); sfx('an_zap', f.pos, .90); sfx('an_hit_mid', f.pos, .90);
            animeSlash(f, '#7ef6ff', { tilt: .52, r: 2.75, w: .70, len: 3.1, dur: .22, dir: 1 });
            if (typeof VFX3D !== 'undefined') VFX3D.slashArc3D(chestOf(f), f.yaw, '#7ef6ff', { scale: 1.4, tilt: .55, dir: 1, dur: .24 });
            if (finTg && finTg.alive) {
              const vc = chestOf(finTg);
              applyHit(f, finTg, { dmg: 0.15, kb: 0, up: 0, stun: 1.8, otg: true, dir: finDir, color: '#7ef6ff', hitstop: .045, shake: .26, sound: 'm1_2' });
              hab2ImpactPrism(vc, finDir, '#ffd86b', { size: 2.2, dur: .22 });
              animeHitFlare(vc, finDir, '#7ef6ff', { heavy: false, cross: true, size: 2.4, dur: .22 });
            }
          }

          // Beat 4 (t=0.66s): Corte / estocada aérea #2 (I -> D)
          if (!finB4 && fk >= 0.66) {
            finB4 = true;
            sfx('an_pierce', f.pos, .95); sfx('an_thunder', f.pos, .75); sfx('an_zap', f.pos, .90);
            hab2RazorCross(f, '#7ef6ff', { tilt: -.42, r: 2.85, dir: -1, dur: .26 });
            if (typeof VFX3D !== 'undefined') VFX3D.slashArc3D(chestOf(f), f.yaw, '#ffd86b', { scale: 1.5, tilt: -.42, dir: -1, dur: .26 });
            if (finTg && finTg.alive) {
              const vc = chestOf(finTg);
              applyHit(f, finTg, { dmg: 0.15, kb: 0, up: 0, stun: 1.8, otg: true, dir: finDir, color: '#ffd86b', hitstop: .055, shake: .30, sound: 'm1_3' });
              animeNeedles(vc, '#ffd86b', { n: 10, dir: finDir, speed: 14, len: 1.5, spread: .55, dur: .24 });
              animeHitFlare(vc, finDir, '#ffd86b', { heavy: true, cross: true, size: 2.6, dur: .24 });
            }
            sfx('an_meteor', f.pos, .85);
          }

          // Beat 5 (t=1.06s): ¡IMPACTO METEÓRICO EN EL CRÁTER Y EJECUCIÓN FINAL!
          if (!finSlam && fk >= 1.06) {
            finSlam = true;
            a.ghost = false;
            const tgSnap = finTg;
            const gp = new V3(finImpactPt.x, groundAt(finImpactPt.x, finImpactPt.z, finImpactPt.y + 0.8), finImpactPt.z);
            releaseFinisherVictim();

            if (tgSnap) {
              tgSnap.pos.copy(gp);
              if (tgSnap.alive) {
                applyHit(f, tgSnap, { dmg: 22, kb: 17, up: 9.2, ragdoll: 1.6, guardBreak: true, noRC: true, otg: true, dir: finDir, color: '#6ef3ff', hitstop: .095, shake: .58, sound: 'm1_4' });
              }
            }

            crackDecal(new V3(gp.x, gp.y + .02, gp.z), 4.6);
            if (typeof VFX3D !== 'undefined') {
              VFX3D.awakenBurst3D(gp, col, { scale: 1.15, dur: .82 });
              VFX3D.pillar3D(gp, '#7be9ff', { height: 20, radius: 1.45, dur: .66 });
              VFX3D.slashArc3D(new V3(gp.x, gp.y + 1.0, gp.z), f.yaw, '#ffd86b', { scale: 1.75, tilt: -.12, dir: 1, dur: .30 });
            }
            animeImpactSequence('#6ef3ff');
            animeGroundSeal(gp, '#ffd86b', 4.6, 1.3);
            lightColumn(gp, '#7be9ff', 24, { r: 2.6, dur: .65 });
            animeSlam(gp, col, { r: 4.0, shards: 10, needles: 16, fins: 10 });
            animeDustRing(gp, 20, 5.4, '#8d99a8');
            animeHitFlare(new V3(gp.x, gp.y + .45, gp.z), new V3(0, 1, 0), '#ffffff', { heavy: true, size: 3.5, cross: true });
            for (let b = 0; b < 4; b++) {
              const ang = (b / 4) * TAU + rand(-.3, .3), rr = rand(1.8, 3.6);
              const sp = new V3(gp.x + Math.cos(ang) * rr, gp.y, gp.z + Math.sin(ang) * rr);
              animeLightning(new V3(sp.x + rand(-.8, .8), gp.y + 18, sp.z + rand(-.8, .8)), sp, '#9ef9ff', { dur: .28, segs: 10, thick: .042, branches: 2 });
            }
            worldDamage(gp, 4.8, 1.5, 16, f.destPow || 1);
            sfx('tsb_boom_epic', gp, 1.0);
            sfx('an_explosion', gp, 1.0);
            sfx('an_thunder', gp, 1.0);
            sfx('an_debris', gp, .95);
            sfx('tsb_spear_plant', gp, .95);
            popText(new V3(gp.x, gp.y + 2.1, gp.z), '¡CAZA RELÁMPAGO!', '#ffd86b', 28);
            if (f.isPlayer) {
              impactFrame('#5ff0ff', .11);
              screenFlash(.20);
              camWarp(.78, 1);
              G.fovKick = Math.max(G.fovKick || 0, 14);
              G.shake = Math.max(G.shake, .72);
              G.linesI = 1;
              G.slowT = Math.max(G.slowT || 0, .24);
            }
          }
          return;
        }

        if (!stopped && t >= .11 && t < .32) {
          if (!dashStarted) {
            dashStarted = true;
            sfx('an_pierce', f.pos); sfx('an_swing_heavy', f.pos, .6);
            animeDashBurst(f, col, 'front');
            animePierce(chestOf(f), F, '#5ce8ff', { len: 4.1, r: .92, dur: .25, needles: 10 });
            animeSpearRibbon(() => spearPt(24), () => spearPt(5), '#4ae8ff', .48);
          }
          f.vel.x = F.x * 30; f.vel.z = F.z * 30;
          trailT -= dt;
          if (trailT <= 0) {
            trailT = .048;
            const tip = spearPt(24);
            ghost(f, col, .36, .18);
            animeNeedles(chestOf(f), col, { n: 4, dir: F.clone().negate(), speed: 12, len: 1.3, spread: .34, dur: .18 });
            animeLightning(tip, chestOf(f), '#7ef6ff', { dur: .12, segs: 6, thick: .024, branches: 1 });
          }
          if (!f.remote) for (const g of enemiesOf(f)) {
            if (!g.alive || g.iframes > 0 || Math.abs(g.pos.y - f.pos.y) > 2.0) continue;
            if (g.ragdoll > 0 && g.onGround) continue;
            const d = chestOf(g).distanceTo(front(f, 1.45, 1.1));
            if (d < 1.65 + (g.hitR || 0)) {
              stopped = true; a.ghost = false; hit1T = t;
              f.vel.x = F.x * 2.5; f.vel.z = F.z * 2.5;
              const lowHpFinisher = !g.isBoss && g.hp <= 14;
              const hit1Dmg = lowHpFinisher ? Math.max(0.15, Math.min(3.5, g.hp * 0.35)) : 5.5;
              if (lowHpFinisher && g.ragdoll > 0) g.ragdoll = 0;
              const r = applyHit(f, g, { dmg: hit1Dmg, stun: .72, kb: lowHpFinisher ? 0 : 2.0, up: 0, dir: F, color: col, hitstop: .055, shake: .24, sound: 'm1_2' });
              const gc = chestOf(g);
              animeHitFlare(gc, F, col, { heavy: true, cross: true, size: 2.25, dur: .24 });
              animeLightning(spearPt(24), gc, '#8ff7ff', { dur: .18, segs: 8, thick: .030, branches: 2 });
              animeSigilFlash(gc, '#7ef6ff', { r: 1.9, dur: .24, mode: 'vert', yaw: f.yaw });
              if (r === true) {
                if (g.ragdoll > 0) g.ragdoll = 0;
                f.lastM1Target = g; f.lastM1Time = G.time;
                if (lowHpFinisher && g.alive) {
                  // Activa Variante de Muerte: Caza en el Aire!
                  const basePt = new V3(f.pos.x, groundAt(f.pos.x, f.pos.z, f.pos.y + 0.5), f.pos.z);
                  const impRaw = clampArena(new V3(basePt.x + F.x * 3.8, basePt.y, basePt.z + F.z * 3.8), 1.0);
                  const impPt = new V3(impRaw.x, groundAt(impRaw.x, impRaw.z, basePt.y + 0.8), impRaw.z);
                  enterH1Finisher(g, basePt, F, impPt);
                  sendActionNet(f, { m: 'l1f', v: netFighterId(g), bx: r2(basePt.x), by: r2(basePt.y), bz: r2(basePt.z), ix: r2(impPt.x), iy: r2(impPt.y), iz: r2(impPt.z), dx: r2(F.x), dz: r2(F.z) });
                } else {
                  enterH1Combo(g, t);
                  sendActionNet(f, { m: 'l1c', v: netFighterId(g) });
                }
              } else {
                // Bloqueada: breve castigo Battlegrounds
                f.cantBlockT = Math.max(f.cantBlockT || 0, .72);
                hit2Done = true;
                a.t = Math.max(a.t, a.dur - .22);
              }
              break;
            }
          }
        } else if (!stopped && t >= .32) {
          stopped = true; a.ghost = false; f.vel.x *= .18; f.vel.z *= .18;
          f.cantBlockT = Math.max(f.cantBlockT || 0, .62);
          animeNeedles(front(f, 1.6, 1.15), col, { n: 7, dir: F, speed: 12, len: 1.2, spread: .38, dur: .18 });
        }
        // Golpe 2 del Extender en 0.22s de `habilidad_1_combo`: barrido relámpago 180° para M1×3
        if (caught && !hit2Done && hit1T >= 0 && t >= hit1T + .21) {
          hit2Done = true;
          sfx('an_swing_heavy', f.pos, .8); sfx('an_zap', f.pos, .7);
          animeSlash(f, col, { tilt: .16, r: 2.55, w: .72, len: 3.1, dur: .24, dir: 1 });
          animeLightning(front(f, 1.2, 1.1), front(f, 2.5, 1.25).add(new V3(-F.z * 1.6, .35, F.x * 1.6)), '#9ef9ff', { dur: .18, segs: 8, thick: .030, branches: 2 });
          animeSparkles(front(f, 1.7, 1.2), col, { n: 12, dir: F, speed: 7.2, spread: 1.6, size: .56, dur: .48 });
          if (caught.alive && dist2d(f, caught) < 4.4) {
            const wasAlive = caught.alive;
            const res = applyHit(f, caught, { dmg: 6.5, stun: .88, kb: 2.6, up: 0, dir: F, color: col, hitstop: .07, shake: .32, sound: 'm1_3' });
            const gc = chestOf(caught);
            animeHitFlare(gc, F, col, { heavy: true, cross: true, size: 2.45, dur: .26 });
            if (res === true && caught.alive) { f.s1LinkTarget = caught; f.s1LinkUntil = G.time + 2.8; }
            if (res === true && wasAlive && !caught.alive) {
              // FINISHER DE LANZA RELÁMPAGO
              animeImpactSequence('#5ff0ff'); sfx('an_thunder', caught.pos, 1.0);
              animeGroundSeal(caught.pos, col, 4.2, 1.4);
              lightColumn(caught.pos, col);
              animePierce(chestOf(f), F, '#6ef3ff', { len: 6.5, r: 1.4, dur: .38, needles: 16 });
              animeHitFlare(gc, F, '#8cf6ff', { heavy: true, size: 3.4, cross: true });
              animeLightning(new V3(caught.pos.x + rand(-.9, .9), caught.pos.y + 15, caught.pos.z + rand(-.9, .9)), caught.pos.clone(), '#9ef9ff', { dur: .30, segs: 11, thick: .05, branches: 2 });
              popText(gc, '¡RELÁMPAGO FINAL!', '#6ef3ff', 28);
              if (f.isPlayer) G.slowT = Math.max(G.slowT, .22);
              a.dur = Math.max(a.dur, t + .38);
            }
          }
        }
      },
      onEnd: () => {
        finActive = false;
        stopFinisherCam();
        releaseFinisherVictim();
        f.vel.x *= .25; f.vel.z *= .25;
      },
    };
    startAction(f, lungeAct);
  });
