/* Habilidad: Lanza Relámpago (TSB Combo Extender + Air Variant + Genshin Anime VFX)  ·  personaje: javi  ·  movimiento: lunge */
CF.mover('lunge', function (f, o) {
    const col = o.color || f.ch.color;
    const spearPt = zOff => {
      if (!f.model || !f.model.root) return chestOf(f);
      f.model.root.updateMatrixWorld(true);
      return f.spear && f.spearOut ? f.spear.localToWorld(new V3(0, 0, zOff * PX)) : chestOf(f);
    };

    // VARIANTE COMBO 4 -> 1: Picado Relámpago desde el salto de Picado del Dragón
    const s4Link = !f.onGround && G.time <= (f.s4LinkUntil || 0);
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
        if (caughtAir && !caughtAir.remote) {
          caughtAir.grabbed = false;
          caughtAir.cineLock = null;
        }
        caughtAir = null;
      };
      const releaseComboVictim = () => {
        comboReleased = true;
        if (comboTg && !comboTg.remote) {
          comboTg.grabbed = false;
          comboTg.cineLock = null;
          comboTg.forcePose = null;
          comboTg.choreTrack = null;
          comboTg.choreTime = 0;
          comboTg.choreFrame = 0;
          if (comboTg.anim) comboTg.anim.bbR6 = false;
        }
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
        if (!comboTg || comboReleased || comboTg.remote || !comboTg.alive) return;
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

      const act41 = {
        name: 'lunge', bbClip: 'habilidad_4_combo_picado', bbStart: 0, dur: 1.15, aim: true, noControl: true, lockYaw: true, ghost: true,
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
              if (!caughtAir) {
                const probe = front(f, 0.95, 0.65);
                for (const g of enemiesOf(f)) {
                  if (!g.alive || g.iframes > 0) continue;
                  if (chestOf(g).distanceTo(probe) < 1.95 + (g.hitR || 0)) {
                    const resAir = applyHit(f, g, { dmg: 3.5, stun: 1.6, kb: 0, up: 0, otg: true, dir: F, color: '#7ef6ff', set: airSet, hitstop: .035, shake: .20, sound: 'm1_1' });
                    animeHitFlare(chestOf(g), new V3(F.x, -1, F.z), '#ffd86b', { heavy: false, size: 2.1, dur: .22 });
                    if (resAir === true && g.alive && !g.remote) {
                      caughtAir = g;
                      endAction(g);
                      if (g.ragdoll > 0) g.ragdoll = 0;
                      g.grabbed = true; g.cineLock = f; g.blocking = false;
                    }
                    break;
                  }
                }
              } else if (caughtAir.alive) {
                const carryPt = front(f, 1.35, 0);
                const cFloor = groundAt(carryPt.x, carryPt.z, f.pos.y + 0.5);
                caughtAir.pos.set(carryPt.x, Math.max(cFloor + 0.1, f.pos.y - 0.15), carryPt.z);
                caughtAir.vel.set(0, 0, 0);
                caughtAir.stun = Math.max(caughtAir.stun, 0.9);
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
                    } else if (mainTg.alive) {
                      chainedCombo = true;
                      comboTg = mainTg; comboReleased = false;
                      a.armor = true; a.postPose = (_act, _t, dt2) => alignComboVictim(dt2);
                      if (!comboTg.remote) {
                        endAction(comboTg); comboTg.blocking = false;
                        comboTg.cineLock = f; comboTg.grabbed = true; comboTg.ragdoll = 0;
                        comboTg.stun = 2.1;
                        comboTg.choreTrack = javiBBTrack('habilidad_4_combo_victima', 'javi');
                        comboTg.choreTime = 0;
                        if (comboTg.anim) comboTg.anim.bbR6 = true;
                      }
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

                if (chainedCombo) {
                  a.bbClip = 'habilidad_4_combo_remate';
                  a.bbStart = t;
                  a.dur = t + 1.44;
                  popText(chestOf(f), '¡CADENA DEL DRAGÓN!', '#7ef6ff', 22);
                } else {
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

    // VARIANTE EN SUELO: Lanza Relámpago (Combo Extender veloz -> barrido eléctrico 180° -> M1×3)
    let caught = null, hit1T = -1, hit2Done = false, stopped = false, dashStarted = false, trailT = 0;
    startAction(f, {
      name: 'lunge', bbClip: 'habilidad_1_embestida', bbStart: 0, dur: .64, aim: true, noControl: true, lockYaw: true, ghost: true,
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
          for (const g of enemiesOf(f)) {
            if (!g.alive || g.iframes > 0 || Math.abs(g.pos.y - f.pos.y) > 2.0) continue;
            if (g.ragdoll > 0 && g.onGround) continue;
            const d = chestOf(g).distanceTo(front(f, 1.45, 1.1));
            if (d < 1.65 + (g.hitR || 0)) {
              stopped = true; a.ghost = false; hit1T = t;
              f.vel.x = F.x * 2.5; f.vel.z = F.z * 2.5;
              const r = applyHit(f, g, { dmg: 5.5, stun: .72, kb: 2.0, up: 0, dir: F, color: col, hitstop: .055, shake: .24, sound: 'm1_2' });
              const gc = chestOf(g);
              animeHitFlare(gc, F, col, { heavy: true, cross: true, size: 2.25, dur: .24 });
              animeLightning(spearPt(24), gc, '#8ff7ff', { dur: .18, segs: 8, thick: .030, branches: 2 });
              animeSigilFlash(gc, '#7ef6ff', { r: 1.9, dur: .24, mode: 'vert', yaw: f.yaw });
              if (r === true) {
                caught = g;
                if (g.ragdoll > 0) g.ragdoll = 0;
                f.lastM1Target = g; f.lastM1Time = G.time;
                f.s1LinkTarget = g; f.s1LinkUntil = G.time + 2.8;
                a.bbClip = 'habilidad_1_combo'; a.bbStart = t;
                a.dur = Math.max(a.dur, t + .46);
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
      onEnd: () => { f.vel.x *= .25; f.vel.z *= .25; },
    });
  });
