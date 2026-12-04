/* Habilidad: Asalto de Pértiga (Continuidad fluida con peso, acoplamiento exacto Javi<->Víctima con 0 desfase de vk, cero teleports al finalizar)  ·  personaje: javi  ·  movimiento: whirl */
CF.mover('whirl', function (f, o) {
    const col = o.color || f.ch.color;
    let planted = false, pulled = false, swingFx = false, comboSwitched = false, chaseDone = false;
    let plantedSpear = null, plantPos = null, anchorA = null, F0 = null, R0 = null;
    let hitTg = null, kickAt = -1, kickDir = null, vStartPos = null, chaseStartPos = null;
    let b2 = false, b3 = false, b4 = false, apexDone = false, b5 = false, finisherDone = false;
    let pairOrigin = null, pairDir = null, advCur = 0, advTarget = 0, gapCur = 1.85, gapTarget = 1.85;
    let finActive = false, finT0 = 0, finOrigin = null, finImpactPt = null, finDir = null;
    let finB1 = false, finB2 = false, finB3 = false, finApex = false, finSlam = false, finPull = false;
    let finCamPos = null, finCamLook = null, finCamRoll = 0, finTrailT = 0;
    const ez = u => 1 - Math.pow(1 - clamp(u, 0, 1), 3);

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
      if (typeof w3Act !== 'undefined') w3Act._hideSpear = false;
      if (f.spear) f.spear.visible = true;
    };

    const releaseVictim = () => {
      grabVictimRelease(f, hitTg);
    };
    const stopH3FinCam = () => {
      if (G.camScript && G.camScript._javiH3Fin) G.camScript = null;
    };
    const startH3FinCam = () => {
      if (!f.isPlayer || G.camScript) return;
      finCamPos = camera.position.clone();
      finCamLook = chestOf(f).clone();
      finCamRoll = 0;
      G.camScript = {
        _javiH3Fin: true,
        fn(dt) {
          if (!finActive || !f.alive || !f.action) return false;
          const fk = Math.max(0, f.action.t - finT0);
          const F0 = finDir, R0 = new V3(-F0.z, 0, F0.x);
          const focusP = (hitTg && hitTg.alive && fk < 1.00)
            ? finImpactPt.clone().add(new V3(0, 0.85, 0))
            : chestOf(f).clone().addScaledVector(F0, 1.4);
          const wantPos = new V3(), wantLook = focusP.clone();
          let wantFov = 60, wantRoll = 0, lerpSpd = 12;

          if (fk < 0.78) {
            // Plano orbital bajo a ras del piso mostrando el tornado en pértiga (3 vueltas)
            const u = smooth(fk / 0.78);
            const ang = (u - 0.25) * 1.45;
            wantPos.copy(finImpactPt).addScaledVector(R0, 5.4 * Math.cos(ang)).addScaledVector(F0, 5.4 * Math.sin(ang));
            wantPos.y = finImpactPt.y + 1.9 + u * 0.6;
            wantFov = 60 + u * 6;
            wantRoll = -0.05 * Math.sin(u * Math.PI);
            lerpSpd = 13;
          } else if (fk < 1.02) {
            // Se pega al costado izquierdo de Javi viendo cargar y detonar el batazo horizontal
            const u = smooth((fk - 0.78) / 0.24);
            wantPos.copy(finImpactPt).addScaledVector(R0, 4.8 - u * 0.6).addScaledVector(F0, -2.6 + u * 0.6);
            wantPos.y = finImpactPt.y + 1.85;
            wantFov = 64 - u * 4;
            wantRoll = -0.04 * u;
            lerpSpd = 14;
          } else {
            // Sigue la dirección del misil horizontal + pullback con shockwave
            const u = ez((fk - 1.02) / 0.46);
            wantPos.copy(finImpactPt).addScaledVector(R0, 4.2 + u * 2.4).addScaledVector(F0, -2.0 - u * 1.4);
            wantPos.y = finImpactPt.y + 1.85 + u * 0.45;
            wantLook.copy(finImpactPt).addScaledVector(F0, 2.2 * (1 - u * 0.6)).add(new V3(0, 0.9, 0));
            wantFov = 74 - u * 14;
            wantRoll = 0.04 * (1 - u);
            lerpSpd = 10;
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
        cleanup: stopH3FinCam,
      };
    };
    const computeH3FinPos = (fk) => {
      const F0 = finDir, R0 = new V3(-F0.z, 0, F0.x);
      const imp = finImpactPt;
      const impGy = groundAt(imp.x, imp.z, imp.y + 0.8);
      // Víctima SIEMPRE en el suelo hasta el batazo horizontal en 1.00s (cero elevación aérea!)
      const vp = new V3(imp.x, impGy, imp.z);

      const ap = new V3();
      if (fk < 0.16) {
        const u = smooth(fk / 0.16);
        const sx = mix(finOrigin.x, imp.x - F0.x * 1.45, u);
        const sz = mix(finOrigin.z, imp.z - F0.z * 1.45, u);
        ap.set(sx, groundAt(sx, sz, finOrigin.y + 0.6), sz);
      } else if (fk < 0.76) {
        // 3 vueltas horizontales en órbita cerrada alrededor de la víctima caída
        const u = clamp((fk - 0.16) / 0.60, 0, 1);
        const ang = Math.PI + u * TAU * 1.85;
        const rad = 1.55;
        const ax = imp.x + F0.x * Math.cos(ang) * rad + R0.x * Math.sin(ang) * rad;
        const az = imp.z + F0.z * Math.cos(ang) * rad + R0.z * Math.sin(ang) * rad;
        ap.set(ax, groundAt(ax, az, impGy + 0.6) + 0.35 * Math.sin(u * Math.PI), az);
      } else {
        // Planta los pies atrás-izquierda para meter el batazo horizontal homerun hacia `finDir`
        const u = smooth(Math.min(1, (fk - 0.76) / 0.24));
        const lastAng = Math.PI + TAU * 1.85;
        const sx = imp.x + F0.x * Math.cos(lastAng) * 1.55 + R0.x * Math.sin(lastAng) * 1.55;
        const sz = imp.z + F0.z * Math.cos(lastAng) * 1.55 + R0.z * Math.sin(lastAng) * 1.55;
        const gx = imp.x - F0.x * 1.55, gz = imp.z - F0.z * 1.55;
        const px = mix(sx, gx, u), pz = mix(sz, gz, u);
        ap.set(px, groundAt(px, pz, impGy + 0.6), pz);
      }
      const ac = clampArena(ap, 0.9), vc = clampArena(vp, 0.9);
      ap.x = ac.x; ap.z = ac.z; vp.x = vc.x; vp.z = vc.z;
      return { ap, vp };
    };
    const syncH3FinActors = (fk, dt) => {
      if (!finActive || !finImpactPt) return;
      const { ap, vp } = computeH3FinPos(fk);
      f.pos.copy(ap);
      f.vel.set(0, 0, 0);
      f.onGround = (fk <= 0.18 || fk >= 0.74);
      if (fk < 0.78 && Math.hypot(vp.x - f.pos.x, vp.z - f.pos.z) > 0.20) {
        f.yaw = yawTo(f, { pos: vp });
      } else {
        f.yaw = Math.atan2(finDir.x, finDir.z);
      }
      if (f.model && f.model.root) {
        f.model.root.position.copy(f.pos);
        f.model.root.rotation.y = f.yaw;
        f.model.root.updateMatrixWorld(true);
      }
      if (hitTg && hitTg.alive && fk < 1.00) {
        hitTg.pos.copy(vp);
        hitTg.vel.set(0, 0, 0);
        hitTg.onGround = true;
        if (!hitTg.remote) hitTg.stun = Math.max(hitTg.stun, 1.8);
        hitTg.yaw = Math.atan2(-finDir.x, -finDir.z);
        if (hitTg.choreTrack && hitTg.anim && dt > 0) {
          hitTg.anim.bbR6 = true;
          hitTg.anim.play(hitTg.choreTrack, Math.min(1.48, fk), dt, true);
          hitTg.choreTime = Math.min(1.48, fk);
          hitTg.choreFrame = G.time;
        }
        if (hitTg.model && hitTg.model.root) {
          hitTg.model.root.position.copy(hitTg.pos);
          hitTg.model.root.rotation.y = hitTg.yaw;
          hitTg.model.root.updateMatrixWorld(true);
        }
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
        let opts = hitOpts;
        if (!isFinal && !g.isBoss && g.hp <= 22) {
          const safeDmg = g.hp > 2.0 ? Math.min(opts.dmg || 0, Math.max(0.25, g.hp - 1.5)) : Math.max(0.1, g.hp * 0.25);
          opts = { ...opts, dmg: safeDmg };
        }
        const res = applyHit(f, g, opts);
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

    const enterH3Combo = (best, dAim, tAt) => {
      hitTg = best;
      kickAt = tAt;
      kickDir = dAim.clone();
      vStartPos = best.pos.clone();
      w3Act.dur = 3.90;
      grabVictimStart(f, hitTg, 'habilidad_3_impulso_victima', 3.3);
    };
    const enterH3Finisher = (tAt, originPt, finDirV, impPt) => {
      finActive = true;
      finT0 = tAt;
      finOrigin = originPt.clone();
      finDir = finDirV.clone();
      finImpactPt = impPt.clone();
      w3Act.bbClip = 'habilidad_3_finisher';
      w3Act.bbStart = tAt;
      w3Act.dur = tAt + 1.48;
      w3Act.armor = true;
      f.iframes = Math.max(f.iframes, 1.68);
      if (hitTg) {
        hitTg.choreTrack = javiBBTrack('habilidad_3_finisher_victima', 'javi');
        hitTg.choreTime = 0;
        hitTg.choreFrame = G.time;
        if (!hitTg.remote) hitTg.stun = 2.6;
        if (hitTg.anim) hitTg.anim.bbR6 = true;
      }
      startH3FinCam();
    };

    const w3Act = {
      name: 'whirl',
      bbClip: 'habilidad_3_torbellino',
      bbStart: 0,
      dur: 1.92,
      aim: true,
      noControl: true,
      lockYaw: true,
      speedMul: 0,
      onNet(ev) {
        if (!ev) return;
        const tg = fighterByNetId(ev.v);
        if (ev.m === 'w3c' && !hitTg && tg && tg.alive) {
          enterH3Combo(tg, new V3(+ev.dx || 0, 0, +ev.dz || 1).normalize(), w3Act.t);
          hab3CycloneCatch(chestOf(tg), kickDir, '#6ef3ff', { heavy: true, size: 2.5, dur: .34 });
        } else if (ev.m === 'w3f' && !finActive) {
          if (!hitTg && tg && tg.alive) hitTg = tg;
          enterH3Finisher(w3Act.t, new V3(+ev.ox || f.pos.x, +ev.oy || f.pos.y, +ev.oz || f.pos.z), new V3(+ev.dx || 0, 0, +ev.dz || 1).normalize(), new V3(+ev.ix || f.pos.x, +ev.iy || f.pos.y, +ev.iz || f.pos.z));
        }
      },
      start: () => {
        f.vel.set(0, 0, 0);
        sfx('an_swing_heavy', f.pos, .55);
        animeEyeGlint(front(f, .18, 1.54), '#8cf6ff', .24);
        for (const g of G.fighters) if (g !== f && g.alive && dist2d(f, g) < 14) javiSpeak(g, 'reac_torbellino');
      },
      onEnd: () => {
        finActive = false;
        stopH3FinCam();
        unplantSpear();
        releaseVictim();
        f.vel.x = 0; f.vel.z = 0;
      },
      postPose: (_act, _t, dt) => {
        if (finActive) { syncH3FinActors(Math.max(0, _act.t - finT0), dt); return; }
        if (!hitTg || !hitTg.alive || !hitTg.choreTrack) return;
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
        if (!hitTg.remote) hitTg.stun = Math.max(hitTg.stun, .45);
        hitTg.vel.set(0, 0, 0);
        if (hitTg.model && hitTg.model.root) {
          hitTg.model.root.position.copy(hitTg.pos);
          hitTg.model.root.rotation.y = hitTg.yaw;
          hitTg.model.root.updateMatrixWorld(true);
        }
      },
      tick: (a, t, dt) => {
        if (finActive) {
          const fk = t - finT0;
          syncH3FinActors(fk, 0);
          // 0.16s: Barrido rasante derribando al rival + vórtice ciclónico alrededor
          if (!finB1 && fk >= 0.16) {
            finB1 = true;
            sfx('an_swing_heavy', f.pos, 1.0); sfx('tsb_whoosh', f.pos, .90);
            hab3WhirlBlade(f, '#38f5d2', { tilt: .08, r: 2.8, y: .45, len: TAU * .80, dur: .24, dir: -1 });
            hab3CycloneVortex(finImpactPt, '#38f5d2', { r: 3.4, h: 4.0, dur: .80 });
            if (typeof VFX3D !== 'undefined') VFX3D.vortexCharge3D(finImpactPt, '#38f5d2', { scale: 1.25, dur: .62 });
            if (hitTg && hitTg.alive) applyHit(f, hitTg, { dmg: 0.15, kb: 0, up: 0, stun: 2.0, otg: true, dir: finDir, color: '#38f5d2', hitstop: .035, shake: .22, sound: 'm1_2' });
          }
          // Estela continua mientras orbita en el suelo
          if (fk >= 0.18 && fk < 0.78) {
            finTrailT -= dt;
            if (finTrailT <= 0) {
              finTrailT = .052;
              ghost(f, '#38f5d2', .34, .14);
              animeDustRing(finImpactPt, 8, 2.6, '#7ef6ff');
            }
          }
          // 0.36s y 0.56s: Golpes 2 y 3 del tornado orbital al ras del suelo
          if (!finB2 && fk >= 0.36) {
            finB2 = true;
            sfx('an_swing', f.pos, .98); sfx('an_zap', f.pos, .85);
            hab3WhirlBlade(f, '#6ef3ff', { tilt: .12, r: 2.9, y: .55, len: TAU * .88, dur: .24, dir: 1 });
            if (typeof VFX3D !== 'undefined') VFX3D.slashArc3D(chestOf(f), f.yaw, '#38f5d2', { scale: 1.4, tilt: .12, dir: 1, dur: .22 });
            if (hitTg && hitTg.alive) {
              applyHit(f, hitTg, { dmg: 0.15, kb: 0, up: 0, stun: 2.0, otg: true, dir: finDir, color: '#38f5d2', hitstop: .035, shake: .24, sound: 'm1_3' });
              hab3CycloneCatch(chestOf(hitTg), finDir, '#38f5d2', { size: 2.1, dur: .20 });
            }
          }
          if (!finB3 && fk >= 0.56) {
            finB3 = true;
            sfx('an_swing_heavy', f.pos, .98); sfx('an_zap', f.pos, .90);
            hab3WhirlBlade(f, '#38f5d2', { tilt: -.12, r: 3.0, y: .60, len: TAU * .90, dur: .24, dir: -1 });
            if (typeof VFX3D !== 'undefined') VFX3D.slashArc3D(chestOf(f), f.yaw, '#6ef3ff', { scale: 1.45, tilt: -.12, dir: -1, dur: .22 });
            if (hitTg && hitTg.alive) {
              applyHit(f, hitTg, { dmg: 0.15, kb: 0, up: 0, stun: 2.0, otg: true, dir: finDir, color: '#38f5d2', hitstop: .04, shake: .28, sound: 'm1_3' });
              hab3CycloneCatch(chestOf(hitTg), finDir, '#ffd86b', { heavy: true, size: 2.4, dur: .22 });
            }
          }
          // 0.78s: Frena cargando el batazo homerun a dos manos
          if (!finApex && fk >= 0.78) {
            finApex = true;
            sfx('an_elec_charge', f.pos, .95); sfx('an_shing', f.pos, .85);
            hab3ApexHalo(spearPt(22), '#38f5d2');
            animeEyeGlint(front(f, .18, 1.54), '#ffffff', .24);
          }
          // 1.00s: ¡BATAZO HORIZONTAL HOMERUN! Dispara a la víctima en línea recta con túnel sónico!
          if (!finSlam && fk >= 1.00) {
            finSlam = true;
            const tgSnap = hitTg;
            const gp = finImpactPt.clone();
            releaseVictim();
            if (tgSnap) {
              tgSnap.pos.copy(gp);
              if (tgSnap.alive) {
                applyHit(f, tgSnap, { dmg: 24, kb: 36, up: 5.2, ragdoll: 1.9, guardBreak: true, noRC: true, otg: true, dir: finDir, color: '#38f5d2', hitstop: .10, shake: .58, sound: 'm1_4' });
              }
            }
            if (typeof VFX3D !== 'undefined') {
              VFX3D.sonicCone3D(chestOf(f).clone().addScaledVector(finDir, .8), finDir, '#38f5d2', { scale: 1.8, dur: .48 });
              VFX3D.slashArc3D(chestOf(f), f.yaw, '#ffd86b', { scale: 1.9, tilt: .08, dir: 1, dur: .30 });
              VFX3D.awakenBurst3D(gp, '#38f5d2', { scale: 1.1, dur: .74 });
            }
            animeImpactSequence('#38f5d2');
            hab3GroundCrater(f.pos.clone(), finDir.clone().negate(), col, { r: 3.4, dur: .55, rocks: 12 });
            hab3CycloneCatch(chestOf(f).clone().addScaledVector(finDir, 1.4), finDir, '#ffffff', { heavy: true, size: 3.2, dur: .36 });
            lightColumn(gp, '#38f5d2', 22, { r: 2.5, dur: .58 });
            sfx('tsb_boom_epic', gp, 1.0); sfx('an_explosion', gp, .95); sfx('an_thunder', gp, .95); sfx('an_swing_heavy', f.pos, 1.0);
            popText(new V3(gp.x, gp.y + 2.0, gp.z), '¡TORBELLINO IMPARABLE!', '#38f5d2', 28);
            if (f.isPlayer) {
              impactFrame('#38f5d2', .11);
              screenFlash(.20);
              camWarp(.80, 1);
              G.fovKick = Math.max(G.fovKick || 0, 14);
              G.shake = Math.max(G.shake, .72);
              G.linesI = 1;
              G.slowT = Math.max(G.slowT || 0, .22);
            }
          }
          if (!finPull && fk >= 1.24) {
            finPull = true;
            sfx('tsb_glint', f.pos, .75);
          }
          return;
        }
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
          w3Act._hideSpear = true;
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
        if (!f.remote && !hitTg && !comboSwitched && t >= 1.02 && t <= 1.22) {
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
            const lowHpKick = !best.isBoss && best.hp <= 22;
            const kickDmg = lowHpKick ? (best.hp > 2.0 ? Math.min(4.5, Math.max(0.25, best.hp - 1.5)) : Math.max(0.1, best.hp * 0.25)) : 4.5;
            const res = applyHit(f, best, { dmg: kickDmg, stun: 3.3, kb: 0, up: 0, otg: true, dir: dAim, color: col, hitstop: .075, shake: .32, sound: 'm1_4' });
            if (res === true) {
              f.lastM1Target = best; f.lastM1Time = G.time;
              hab3CycloneCatch(chestOf(best), dAim, '#6ef3ff', { heavy: true, size: 2.5, dur: .34 });
              ghost(f, '#38f5d2', .28, .15);
              if (wasAlive && !best.alive) {
                triggerFinisher(best, dAim);
              } else if (best.alive && !best.isBoss) {
                enterH3Combo(best, dAim, t);
                sendActionNet(f, { m: 'w3c', v: netFighterId(best), dx: r2(dAim.x), dz: r2(dAim.z) });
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

        // Rama de Muerte H3 ("Ciclón de Pértiga") tras la carga 2.88s si la víctima tiene poca vida (<= 13 HP)
        if (!f.remote && !finActive && apexDone && !b5 && t >= 3.00 && hitTg && !hitTg.isBoss && hitTg.alive && hitTg.hp <= 13.0) {
          const finD = fwd(f.yaw);
          const impRaw = clampArena(hitTg.pos.clone().addScaledVector(finD, 0.35), 1.0);
          const impPt = new V3(impRaw.x, groundAt(impRaw.x, impRaw.z, impRaw.y + 0.6), impRaw.z);
          enterH3Finisher(t, f.pos, finD, impPt);
          sendActionNet(f, { m: 'w3f', v: netFighterId(hitTg), ox: r2(f.pos.x), oy: r2(f.pos.y), oz: r2(f.pos.z), ix: r2(impPt.x), iy: r2(impPt.y), iz: r2(impPt.z), dx: r2(finD.x), dz: r2(finD.z) });
          return;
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
    };
    startAction(f, w3Act);
  });
