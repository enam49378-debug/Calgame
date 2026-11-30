/* Habilidad: Asalto de Pértiga (Continuidad fluida con peso, acoplamiento exacto Javi<->Víctima con 0 desfase de vk, cero teleports al finalizar)  ·  personaje: javi  ·  movimiento: whirl */
CF.mover('whirl', function (f, o) {
    const col = o.color || f.ch.color;
    let planted = false, pulled = false, swingFx = false, comboSwitched = false, chaseDone = false;
    let plantedSpear = null, plantPos = null, anchorA = null, F0 = null, R0 = null;
    let hitTg = null, kickAt = -1, kickDir = null, vStartPos = null, chaseStartPos = null;
    let b2 = false, b3 = false, b4 = false, apexDone = false, b5 = false, finisherDone = false;
    let pairOrigin = null, pairDir = null, advCur = 0, advTarget = 0, gapCur = 1.85, gapTarget = 1.85;

    const smooth = u => { const c = clamp(u, 0, 1); return c * c * (3 - 2 * c); };
    const mix = (a, b, u) => a + (b - a) * u;
    const rightDir = y => new V3(-Math.cos(y), 0, Math.sin(y));
    const spearPt = zOff => {
      if (!f.model || !f.model.root) return chestOf(f);
      f.model.root.updateMatrixWorld(true);
      return f.spear && f.spearOut && f.spear.visible ? f.spear.localToWorld(new V3(0, 0, zOff * PX)) : chestOf(f);
    };

    const unplantSpear = () => {
      if (plantedSpear) {
        scene.remove(plantedSpear);
        plantedSpear = null;
      }
      if (f.spear) f.spear.visible = true;
    };

    const releaseVictim = () => {
      if (hitTg && !hitTg.remote) {
        hitTg.grabbed = false;
        hitTg.cineLock = null;
        hitTg.forcePose = null;
        hitTg.choreTrack = null;
        hitTg.choreTime = 0;
        hitTg.choreFrame = 0;
        if (hitTg.anim) hitTg.anim.bbR6 = false;
      }
    };

    const triggerFinisher = (g, F) => {
      if (finisherDone || !g) return;
      finisherDone = true;
      const p = chestOf(g);
      animeImpactSequence('#38f5d2');
      hab3CycloneVortex(g.pos, '#38f5d2', { r: 3.9, h: 4.3, dur: .90 });
      hab3CycloneCatch(p, F, '#ffffff', { heavy: true, size: 3.0, dur: .36 });
      lightColumn(g.pos, '#38f5d2');
      popText(p, '¡ASALTO DE PÉRTIGA!', '#5ff0ff', 28);
      if (f.isPlayer) G.slowT = Math.max(G.slowT, .24);
    };

    const strikeFollow = (distF, rad, hitOpts, isFinal) => {
      const F = fwd(f.yaw), center = front(f, distF, 1.15);
      const hitSet = new Set();
      let killed = null;

      const doHit = g => {
        if (!g || !g.alive || hitSet.has(g)) return;
        hitSet.add(g);
        const wasAlive = g.alive;
        if (g.ragdoll > 0 && !isFinal) g.ragdoll = 0;
        const res = applyHit(f, g, hitOpts);
        if (res === true) {
          f.lastM1Target = g;
          f.lastM1Time = G.time;
          if (!isFinal) hab3CycloneCatch(chestOf(g), F, col, { size: 1.95, dur: .24 });
          if (wasAlive && !g.alive && !killed) killed = g;
        }
      };

      if (hitTg && hitTg.alive) doHit(hitTg);
      for (const g of enemiesOf(f)) {
        if (hitSet.has(g) || !g.alive) continue;
        if (chestOf(g).distanceTo(center) < rad + (g.hitR || 0)) doHit(g);
      }
      if (killed) {
        if (!isFinal) releaseVictim();
        triggerFinisher(killed, F);
      }
    };

    startAction(f, {
      name: 'whirl',
      bbClip: 'habilidad_3_torbellino',
      bbStart: 0,
      dur: 1.92,
      aim: true,
      noControl: true,
      lockYaw: true,
      speedMul: 0,
      start: () => {
        f.vel.set(0, 0, 0);
        sfx('an_swing_heavy', f.pos, .55);
        animeEyeGlint(front(f, .18, 1.54), '#8cf6ff', .24);
        for (const g of G.fighters) if (g !== f && g.alive && dist2d(f, g) < 14) javiSpeak(g, 'reac_torbellino');
      },
      onEnd: () => {
        unplantSpear();
        releaseVictim();
        f.vel.x = 0; f.vel.z = 0;
      },
      postPose: (_act, _t, dt) => {
        if (!hitTg || !hitTg.alive || !hitTg.choreTrack || hitTg.remote) return;
        // Mantiene 0.000s de desfase entre el clip de Javi (t>=1.32s) y los impactos de la víctima!
        const vk = _act.t < 1.32
          ? .24 * clamp((_act.t - kickAt) / Math.max(.05, 1.32 - kickAt), 0, 1)
          : clamp(.24 + (_act.t - 1.32), 0, 2.26);
        if (hitTg.anim) {
          hitTg.anim.bbR6 = true;
          hitTg.anim.play(hitTg.choreTrack, vk, dt, true);
        }
        hitTg.choreTime = vk;
        hitTg.choreFrame = G.time;
        hitTg.yaw = wrapA(f.yaw + Math.PI);
        hitTg.stun = Math.max(hitTg.stun, .45);
        hitTg.vel.set(0, 0, 0);
        if (hitTg.model && hitTg.model.root) {
          hitTg.model.root.position.copy(hitTg.pos);
          hitTg.model.root.rotation.y = hitTg.yaw;
          hitTg.model.root.updateMatrixWorld(true);
        }
      },
      tick: (a, t, dt) => {
        if (t < .34) f.yaw = angLerp(f.yaw, aimYawFor(f), Math.min(1, dt * 8));
        const F = fwd(f.yaw);

        // Movimiento REAL en mapa 0.00s -> 0.44s: carrerita corta hacia adelante
        if (t < .44) {
          const spd = 6.2 * Math.sin(clamp(t / .44, 0, 1) * Math.PI);
          f.vel.x = F.x * spd; f.vel.z = F.z * spd;
        } else if (!planted) {
          f.vel.x = 0; f.vel.z = 0;
        }

        // 1) Clava la lanza justo delante de f.pos (0.44s)
        if (!planted && t >= .44) {
          planted = true;
          anchorA = f.pos.clone();
          F0 = F.clone();
          R0 = rightDir(f.yaw);
          plantPos = anchorA.clone().addScaledVector(F0, .90);
          const gy = groundAt(plantPos.x, plantPos.z, anchorA.y + .4);
          plantPos.y = gy;
          if (f.spear) f.spear.visible = false;
          plantedSpear = buildSpear(1.0);
          plantedSpear.rotation.order = 'YXZ';
          plantedSpear.rotation.y = f.yaw;
          plantedSpear.rotation.x = Math.PI * .5 - .14;
          plantedSpear.position.set(plantPos.x, gy + 21 * PX * Math.sin(Math.PI * .5 - .14), plantPos.z);
          scene.add(plantedSpear);
          hab3GroundCrater(plantPos, F0, col, { r: 2.2, dur: .46, noCrack: false, rocks: 8 });
          hab3ApexHalo(new V3(plantPos.x, gy + .45, plantPos.z), col);
          sfx('an_pierce', plantPos); sfx('an_debris', plantPos, .7);
        }

        // Rodeo por la DERECHA alrededor de la lanza clavada (0.54s -> 1.32s)
        if (anchorA && F0 && R0 && t >= .54 && t <= 1.32) {
          let offR, offF;
          if (t <= 1.08) {
            const u = smooth((t - .54) / .54);
            offR = .86 * Math.sin(Math.PI * u * .86);
            offF = 1.25 * u;
          } else {
            const u2 = smooth((t - 1.08) / .24);
            const rStart = .86 * Math.sin(Math.PI * .86);
            offR = mix(rStart, .36, u2);
            offF = mix(1.25, 1.32, u2);
          }
          const nx = anchorA.x + R0.x * offR + F0.x * offF;
          const nz = anchorA.z + R0.z * offR + F0.z * offF;
          f.pos.set(nx, groundAt(nx, nz, f.pos.y + .5), nz);
          f.vel.set(0, 0, 0);
        }

        if (plantedSpear && t >= .48 && t <= 1.16) {
          plantedSpear.rotation.x = (Math.PI * .5 - .14) + Math.sin((t - .48) * 12) * .095;
        }
        if (!swingFx && t >= .68) {
          swingFx = true;
          const pFx = { pos: (plantPos || f.pos).clone(), yaw: f.yaw };
          hab3WhirlBlade(pFx, '#6ef3ff', { tilt: .26, r: 2.55, y: 1.65, len: TAU * .78, dur: .36, dir: 1 });
          ghost(f, '#38f5d2', .24, .14);
          sfx('an_swing', f.pos, .70);
        }

        // 2) Patada Voladora en el aire (1.02s - 1.22s)
        if (!hitTg && !comboSwitched && t >= 1.02 && t <= 1.22) {
          const center = front(f, 1.35, 1.15);
          let best = null, bestD = 1e9;
          for (const g of enemiesOf(f)) {
            if (!g.alive) continue;
            const d = chestOf(g).distanceTo(center);
            if (d < 2.35 + (g.hitR || 0) && d < bestD) { best = g; bestD = d; }
          }
          if (best) {
            const wasAlive = best.alive;
            if (best.ragdoll > 0) best.ragdoll = 0;
            f.yaw = yawTo(f, best);
            const dAim = fwd(f.yaw);
            const res = applyHit(f, best, { dmg: 4.5, stun: 3.3, kb: 0, up: 0, otg: true, dir: dAim, color: col, hitstop: .075, shake: .32, sound: 'm1_4' });
            if (res === true) {
              f.lastM1Target = best; f.lastM1Time = G.time;
              hab3CycloneCatch(chestOf(best), dAim, '#6ef3ff', { heavy: true, size: 2.5, dur: .34 });
              ghost(f, '#38f5d2', .28, .15);
              if (wasAlive && !best.alive) {
                triggerFinisher(best, dAim);
              } else if (best.alive) {
                hitTg = best;
                kickAt = t;
                kickDir = dAim.clone();
                vStartPos = best.pos.clone();
                a.dur = 3.90;
                if (!hitTg.remote) {
                  endAction(hitTg);
                  hitTg.blocking = false;
                  hitTg.cineLock = f;
                  hitTg.grabbed = true;
                  hitTg.ragdoll = 0;
                  hitTg.stun = 3.3;
                  hitTg.choreTrack = javiBBTrack('habilidad_3_impulso_victima', 'javi');
                  hitTg.choreTime = 0;
                  if (hitTg.anim) hitTg.anim.bbR6 = true;
                }
              }
            }
          }
        }

        // Rama Fallo: recoge tranquilo la lanza (1.54s) y frena en sitio (1.92s)
        if (!hitTg) {
          if (t > 1.32 && t <= 1.66) {
            const spd = 2.4 * Math.sin(clamp((t - 1.32) / .34, 0, 1) * Math.PI);
            f.vel.x = F.x * spd; f.vel.z = F.z * spd;
          } else if (t > 1.66) {
            f.vel.x *= .7; f.vel.z *= .7;
          }
          if (!pulled && t >= 1.54) {
            pulled = true;
            const pp = plantPos || f.pos;
            unplantSpear();
            hab3GroundCrater(pp, F, col, { r: 1.8, dur: .34, noCrack: true, rocks: 4 });
            sfx('an_shing', pp);
          }
          return;
        }

        // =========================================================================
        // RAMA ACIERTO -> CAMBIA A 2.ª ANIMACIÓN (`habilidad_3_impulso_combo`) EN 1.32s!
        // =========================================================================
        if (!comboSwitched && t >= 1.32) {
          comboSwitched = true;
          a.bbClip = 'habilidad_3_impulso_combo';
          a.bbStart = 1.32;
          a.dur = 3.90;
        }

        // Víctima tambalea atrás ~1.75 bloques tras la patada (kickAt -> 1.58s)
        if (hitTg.alive && vStartPos && kickDir && !chaseDone && t <= 1.60) {
          const pushU = smooth((t - kickAt) / Math.max(.1, 1.58 - kickAt));
          const distPush = 1.75 * pushU;
          const tx = vStartPos.x + kickDir.x * distPush;
          const tz = vStartPos.z + kickDir.z * distPush;
          hitTg.pos.set(tx, groundAt(tx, tz, hitTg.pos.y + .5), tz);
        }

        // 3) Arranca la lanza del suelo con fuerza al hombro (k=0.26s -> t=1.58s)
        if (!pulled && t >= 1.58) {
          pulled = true;
          const pp = plantPos || f.pos;
          unplantSpear();
          chaseStartPos = f.pos.clone();
          if (hitTg.alive) {
            f.yaw = yawTo(f, hitTg);
            kickDir = fwd(f.yaw);
          }
          hab3CycloneVortex(pp, '#38f5d2', { r: 2.6, h: 2.9, dur: .60 });
          hab3GroundCrater(pp, F, col, { r: 2.4, dur: .42, noCrack: true, rocks: 10 });
          animeEyeGlint(front(f, .18, 1.54), '#8cf6ff', .28);
          animeSpearRibbon(() => spearPt(24), () => spearPt(6), '#38f5d2', 2.05);
          ghost(f, '#38f5d2', .30, .16);
          sfx('an_shing', pp); sfx('an_debris', pp, .8);
        }

        // Cierre suave hacia exactamente 1.85 bloques detrás de la víctima (1.60s -> 1.86s)
        if (pulled && !chaseDone && t >= 1.60 && chaseStartPos && hitTg.alive) {
          const cu = smooth((t - 1.60) / .26);
          f.yaw = yawTo(f, hitTg);
          kickDir = fwd(f.yaw);
          const stopPos = hitTg.pos.clone().addScaledVector(kickDir, -1.85);
          const nx = mix(chaseStartPos.x, stopPos.x, cu);
          const nz = mix(chaseStartPos.z, stopPos.z, cu);
          f.pos.set(nx, groundAt(nx, nz, f.pos.y + .5), nz);
          f.vel.set(0, 0, 0);
          if (cu >= 1) {
            chaseDone = true;
            pairOrigin = f.pos.clone();
            pairDir = kickDir.clone();
            advCur = advTarget = 0;
            gapCur = gapTarget = 1.85;
          }
        }

        // Pareja acoplada Javi <-> Víctima: mantiene punta en contacto exacto sin traspasar ni alejarse!
        if (chaseDone && pairOrigin && pairDir) {
          const kRate = Math.min(1, dt * 15);
          advCur = mix(advCur, advTarget, kRate);
          gapCur = mix(gapCur, gapTarget, kRate);
          const fx = pairOrigin.x + pairDir.x * advCur;
          const fz = pairOrigin.z + pairDir.z * advCur;
          f.pos.set(fx, groundAt(fx, fz, f.pos.y + .5), fz);
          f.vel.set(0, 0, 0);
          if (hitTg && hitTg.alive && !b5) {
            const vx = fx + pairDir.x * gapCur;
            const vz = fz + pairDir.z * gapCur;
            hitTg.pos.set(vx, groundAt(vx, vz, hitTg.pos.y + .5), vz);
          }
        }

        // 4) Golpe 2 (k=0.56s -> t=1.88s): Barrido Ascendente con paso e impulso arriba (I->D)
        if (!b2 && t >= 1.88) {
          b2 = true;
          advTarget += .35;
          gapTarget = 1.75;
          sfx('an_swing', f.pos, .92);
          hab3WhirlBlade(f, '#6ef3ff', { tilt: .56, r: 2.95, y: 1.40, len: TAU * .66, dur: .28, dir: -1 });
          strikeFollow(1.80, 2.25, { dmg: 3.5, stun: 2.1, kb: 0, up: 0, otg: true, dir: F, color: col, hitstop: .045, shake: .20, sound: 'm1_1' }, false);
        }

        // 5) Golpe 3 (k=0.98s -> t=2.30s): Corte Diagonal Pesado cayendo con peso (D->I)
        if (!b3 && t >= 2.30) {
          b3 = true;
          advTarget += .35;
          gapTarget = 1.78;
          sfx('an_swing_heavy', f.pos, .95);
          hab3WhirlBlade(f, '#38f5d2', { tilt: -.48, r: 3.10, y: 1.25, len: TAU * .72, dur: .28, dir: 1 });
          strikeFollow(1.80, 2.30, { dmg: 4.0, stun: 1.9, kb: 0, up: 0, otg: true, dir: F, color: col, hitstop: .05, shake: .25, sound: 'm1_2' }, false);
        }

        // 6) Golpe 4 (k=1.30s -> t=2.62s): Contracorte Horizontal fluido (I->D)
        if (!b4 && t >= 2.62) {
          b4 = true;
          advTarget += .30;
          gapTarget = 1.82;
          sfx('an_swing', f.pos, .92);
          hab3WhirlBlade(f, '#a2ffef', { tilt: .10, r: 3.05, y: 1.25, len: TAU * .76, dur: .28, dir: -1 });
          ghost(f, '#7ef6ff', .24, .12);
          strikeFollow(1.82, 2.30, { dmg: 4.0, stun: 1.6, kb: 0, up: 0, otg: true, dir: F, color: col, hitstop: .05, shake: .24, sound: 'm1_3' }, false);
        }

        // Carga celeste en la contracción (k=1.56s -> t=2.88s)
        if (!apexDone && t >= 2.88) {
          apexDone = true;
          gapTarget = 1.95;
          hab3ApexHalo(spearPt(22), '#38f5d2');
          animeEyeGlint(front(f, .18, 1.54), '#ffffff', .26);
          sfx('an_elec_charge', f.pos, .8);
        }

        // Proyección firme adelante hacia la estocada final (2.94s -> 3.08s)
        if (apexDone && !b5 && t >= 2.94) {
          advTarget = Math.max(advTarget, 1.55);
        }

        // 7) Golpe 5 REMATE (k=1.76s -> t=3.08s): Estocada Meteórica Final al pecho -> ragdoll!
        if (!b5 && t >= 3.08) {
          b5 = true;
          releaseVictim();
          startTwirl(f, 1, .30);
          sfx('an_pierce', f.pos); sfx('an_zap', f.pos, .7);
          hab3GroundCrater(front(f, 1.75, 0), F, '#38f5d2', { r: 3.9, dur: .62, rocks: 14 });
          hab3CycloneCatch(front(f, 1.85, 1.15), F, '#ffffff', { heavy: true, size: 2.95, dur: .38 });
          strikeFollow(1.85, 2.45, { dmg: 8.5, kb: 22.0, up: 6.8, ragdoll: 1.4, otg: true, dir: F, color: col, guardBreak: true, hitstop: .10, shake: .48, sound: 'm1_4' }, true);
        }
      },
    });
  });
