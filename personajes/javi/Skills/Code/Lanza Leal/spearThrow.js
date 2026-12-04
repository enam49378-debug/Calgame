/* Habilidad: Ráfaga de Estocadas (TSB Mini-Combo anime de 4 tiempos + Variante S1->S2 Arrastre Relámpago con VFX exclusivos, piedritas físicas y humo denso)  ·  personaje: javi  ·  movimiento: spearThrow */
CF.mover('spearThrow', function (f, o) {
    if (f.spearThrown) return false;
    const col = o.color || f.ch.color;
    const linkTarget = (f.s1LinkTarget && f.s1LinkTarget.alive && G.time <= (f.s1LinkUntil || 0)) ? f.s1LinkTarget : null;
    const linkReady = !!linkTarget;
    f.s1LinkUntil = 0;

    let dragTg = null, dragStart = -1, dragThrown = false, scrapeIdx = 0;
    let slamDone = false, chargeFxDone = false, brakeFxDone = false, pantFxDone = false, stepFxT = 0, ghostFxT = 0, dragSndT = 0, stepSndT = 0;
    let dragSnap = null; // { k, yawTarget, flatOnGround, liftY }
    let finTg = null, finStart = -1, finThrown = false, finDrillT = 0, finRingDone = false, finShingDone = false;
    let finCamPos = null, finCamLook = null, finCamRoll = 0, finBaseYaw = f.yaw;
    let dragFinActive = false, dragFinT0 = 0, dragFinSpinSfx = false, dragFinRageFx = false, dragFinGlint = false;

    const smooth = u => { const c = clamp(u, 0, 1); return c * c * (3 - 2 * c); };
    const spearPt = zOff => {
      if (!f.model || !f.model.root) return chestOf(f);
      f.model.root.updateMatrixWorld(true);
      return f.spear && f.spearOut ? f.spear.localToWorld(new V3(0, 0, zOff * PX)) : chestOf(f);
    };
    const leftHandPt = () => {
      if (!f.model || !f.model.armL) return chestOf(f);
      f.model.root.updateMatrixWorld(true);
      return f.model.armL.localToWorld(new V3(0, -10.5 * PX, 0));
    };

    const releaseDrag = () => {
      dragSnap = null;
      if (dragTg && !dragTg.remote) {
        dragTg.grabbed = false;
        dragTg.cineLock = null;
        dragTg.forcePose = null;
        dragTg.choreTrack = null;
        dragTg.choreTime = 0;
        dragTg.choreFrame = 0;
        if (dragTg.anim) dragTg.anim.bbR6 = false;
      }
    };
    const releaseH2Finisher = () => {
      if (finTg && !finTg.remote) {
        finTg.grabbed = false;
        finTg.cineLock = null;
        finTg.forcePose = null;
        finTg.choreTrack = null;
        finTg.choreTime = 0;
        finTg.choreFrame = 0;
        if (finTg.anim) finTg.anim.bbR6 = false;
      }
      finTg = null;
    };
    const stopH2FinCam = () => {
      if (G.camScript && (G.camScript._javiH2Fin || G.camScript._javiH2DragFin)) G.camScript = null;
    };
    const startDragFinCam = () => {
      if (!f.isPlayer || G.camScript) return;
      finCamPos = camera.position.clone();
      finCamLook = chestOf(f).clone();
      finCamRoll = 0;
      finBaseYaw = f.yaw;
      G.camScript = {
        _javiH2DragFin: true,
        fn(dt) {
          if (!dragFinActive || !f.alive || !f.action) return false;
          const fk = Math.max(0, f.action.t - dragFinT0);
          const F0 = fwd(f.yaw), R0 = rightOf(f.yaw);
          const wantPos = new V3(), wantLook = chestOf(f).clone();
          let wantFov = 60, wantRoll = 0, lerpSpd = 11;

          if (fk < 0.56) {
            // Plano orbital bajo viendo a Javi frenar y girar en martillo 360° con la víctima
            const u = smooth(fk / 0.56);
            const ang = (u - 0.3) * 1.4;
            wantPos.copy(f.pos).addScaledVector(R0, 5.4 * Math.cos(ang)).addScaledVector(F0, 5.4 * Math.sin(ang));
            wantPos.y = f.pos.y + 1.85;
            wantFov = 62 + u * 6;
            wantRoll = -0.045 * Math.sin(u * Math.PI);
            lerpSpd = 12;
          } else if (fk < 0.78) {
            // Plano cerrado cargado de rabia mientras estira el brazo atrás
            const u = smooth((fk - 0.56) / 0.22);
            wantPos.copy(f.pos).addScaledVector(R0, 4.2 - u * 0.7).addScaledVector(F0, -2.2 + u * 0.4);
            wantPos.y = f.pos.y + 1.75;
            wantLook.copy(chestOf(f));
            wantFov = 64 - u * 6;
            wantRoll = -0.05 * u;
            lerpSpd = 14;
          } else {
            // Pullback épico viendo volar lejos a la víctima atravesando edificios/paredes!
            const u = Math.min(1, (fk - 0.78) / 0.88);
            const ezU = 1 - Math.pow(1 - u, 3);
            wantPos.copy(f.pos).addScaledVector(R0, 3.5 + ezU * 2.2).addScaledVector(F0, -3.2 - ezU * 1.2);
            wantPos.y = f.pos.y + 2.1 + ezU * 0.6;
            if (dragTg && !dragTg.alive && dist2d(f, dragTg) < 42) {
              wantLook.copy(chestOf(f)).lerp(chestOf(dragTg), 0.55 * (1 - ezU * 0.4));
            } else {
              wantLook.copy(chestOf(f)).addScaledVector(F0, 8.0 * (1 - ezU * 0.6));
            }
            wantFov = 74 - ezU * 14;
            wantRoll = 0.04 * (1 - ezU);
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
        cleanup: stopH2FinCam,
      };
    };
    const startH2FinCam = () => {
      if (!f.isPlayer || G.camScript) return;
      finCamPos = camera.position.clone();
      finCamLook = chestOf(f).clone();
      finCamRoll = 0;
      finBaseYaw = f.yaw;
      G.camScript = {
        _javiH2Fin: true,
        fn(dt) {
          if (!finTg && !finThrown) return false;
          if (!f.alive || !f.action || finStart < 0) return false;
          const k = Math.max(0, f.action.t - finStart);
          const F0 = fwd(finBaseYaw), R0 = rightOf(finBaseYaw);
          const anchorP = chestOf(f).clone().addScaledVector(F0, 1.35);
          const wantPos = new V3(), wantLook = anchorP.clone();
          let wantFov = 58, wantRoll = 0, lerpSpd = 12;

          if (k < 0.74) {
            // Plano cerrado 3/4 acercándose mientras el taladro sónico gira dentro de la víctima
            const u = smooth(k / 0.74);
            wantPos.copy(anchorP).addScaledVector(R0, 4.4 - u * 1.05).addScaledVector(F0, -1.6 + u * 0.6);
            wantPos.y = anchorP.y + 0.35 + u * 0.45;
            wantLook.copy(anchorP).add(new V3(0, 0.35 * u, 0));
            wantFov = 58 - u * 8;
            wantRoll = -0.04 * u;
            lerpSpd = 14;
          } else {
            // Pullback explosivo en la detonación espiral -> calma épica con el floreo
            const u = smooth((k - 0.74) / 0.64);
            wantPos.copy(anchorP).addScaledVector(R0, 3.35 + u * 3.2).addScaledVector(F0, -1.0 - u * 1.4);
            wantPos.y = anchorP.y + 0.8 + u * 0.5;
            wantFov = 68 - u * 10;
            wantRoll = 0.03 * (1 - u);
            lerpSpd = 10;
          }
          const lk = Math.min(1, dt * lerpSpd);
          finCamPos.lerp(wantPos, lk);
          finCamLook.lerp(wantLook, lk);
          finCamRoll += (wantRoll - finCamRoll) * Math.min(1, dt * 10);
          camera.position.copy(finCamPos);
          if (G.shake > 0) {
            const sh = G.shake * 0.25;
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
        cleanup: stopH2FinCam,
      };
    };
    const alignH2FinVictim = (k, dt) => {
      if (!finTg || finThrown || finTg.remote || !finTg.alive) return;
      const F0 = fwd(f.yaw);
      const liftU = k < 0.18 ? smooth(k / 0.18) : 1;
      const dist = 2.05 - 0.12 * liftU;
      const vx = f.pos.x + F0.x * dist, vz = f.pos.z + F0.z * dist;
      const gy = groundAt(vx, vz, f.pos.y + 0.5);
      const jitter = k >= 0.18 ? Math.sin(k * 58) * 0.045 : 0;
      finTg.pos.set(vx, gy + liftU * 1.05 + jitter, vz);
      finTg.yaw = f.yaw + Math.PI;
      finTg.vel.set(0, 0, 0);
      finTg.onGround = false;
      finTg.stun = Math.max(finTg.stun, 1.8);
      if (finTg.choreTrack && finTg.anim && dt > 0) {
        finTg.anim.bbR6 = true;
        finTg.anim.play(finTg.choreTrack, Math.min(1.38, k), dt, true);
        finTg.choreTime = Math.min(1.38, k);
        finTg.choreFrame = G.time;
      }
      if (finTg.model && finTg.model.root) {
        finTg.model.root.position.copy(finTg.pos);
        finTg.model.root.rotation.y = finTg.yaw;
        finTg.model.root.updateMatrixWorld(true);
      }
    };

    const triggerFinisher = (g, F) => {
      const gc = chestOf(g);
      animeImpactSequence('#6ef3ff');
      hab2WindGuard(g.pos, '#7ef6ff', { r: 4.5, dur: .65 });
      hab2SpiralThrust(chestOf(f), F, '#7ef6ff', { len: 7.2, r: 1.45, dur: .42, rings: 5, heavy: true });
      hab2ImpactPrism(gc, F, '#8cf6ff', { size: 3.4, dur: .38, heavy: true });
      hab2DragGroundFx(g.pos, F.clone().negate(), col, { sprint: true, smoke: 9, rocks: 14, sparks: 10 });
      lightColumn(g.pos, col);
      popText(gc, '¡PERFORACIÓN TOTAL!', '#6ef3ff', 28);
      if (f.isPlayer) G.slowT = Math.max(G.slowT, .22);
    };

    const strikeFront = (distF, rad, hitOpts, isFinal) => {
      const F = fwd(f.yaw);
      const center = front(f, distF, 1.15);
      let firstHit = null, finisherTarget = null;
      for (const g of enemiesOf(f)) {
        if (!g.alive || g.iframes > 0 || Math.abs(g.pos.y - f.pos.y) > 2.3) continue;
        if (!hitOpts.otg && g.ragdoll > 0 && g.onGround) continue;
        if (chestOf(g).distanceTo(center) < rad + (g.hitR || 0)) {
          const wasAlive = g.alive;
          // Si no es el golpe final y la víctima tiene poca vida (<=15 HP), suavizamos golpes 1-3 para
          // no matarla antes del beat 4 y así lucir la Variante de Muerte en el golpe sónico final!
          let opts = { ...hitOpts, dir: F, color: col };
          if (!isFinal && !g.remote && g.hp <= 16) {
            const safeDmg = g.hp > 1.8 ? Math.min(opts.dmg, Math.max(0.25, g.hp - 1.5)) : Math.max(0.1, g.hp * 0.25);
            opts = { ...opts, dmg: safeDmg, kb: Math.min(opts.kb || 0, 0.45), up: 0 };
          }
          const res = applyHit(f, g, opts);
          const gc = chestOf(g);
          hab2ImpactPrism(gc, F, isFinal ? '#7ef6ff' : col, {
            heavy: !!isFinal,
            size: isFinal ? 2.8 : 1.75,
            dur: isFinal ? .32 : .22,
          });
          if (res === true) {
            if (!firstHit || g === linkTarget) firstHit = g;
            if (!isFinal && g.ragdoll > 0) g.ragdoll = 0;
            f.lastM1Target = g; f.lastM1Time = G.time;
            if (isFinal && wasAlive && !g.alive && !finisherTarget) finisherTarget = g;
          }
        }
      }
      if (finisherTarget) triggerFinisher(finisherTarget, F);
      return firstHit;
    };

    const steerDuringDrag = dt => {
      if (!f.isPlayer) return;
      const mx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
      const mz = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
      if (mx || mz) {
        const targetYaw = cam.yaw + Math.atan2(-mx, mz);
        f.yaw = angLerp(f.yaw, targetYaw, Math.min(1, dt * 4.8));
      } else if (G.shiftLock) {
        f.yaw = angLerp(f.yaw, cam.yaw, Math.min(1, dt * 4.2));
      }
    };

    const alignVictimPostPose = dt => {
      if (!dragSnap || !dragTg || dragThrown || dragTg.remote || !dragTg.alive) return;
      if (!f.model || !f.model.armL || !dragTg.model || !dragTg.model.armR) return;
      const { k, animT, yawTarget, flatOnGround, liftY } = dragSnap;

      const attClipName = dragFinActive ? 'habilidad_2_arrastre_finisher' : 'habilidad_2_arrastre';
      const maxT = dragFinActive ? 1.66 : 3.75;
      const playT = Math.min(maxT, animT != null ? animT : k);
      const attTrack = javiBBTrack(attClipName, 'javi');
      if (attTrack && f.anim) {
        f.anim.bbR6 = true;
        f.anim.play(attTrack, playT, dt, true);
      }
      f.model.root.position.copy(f.pos);
      f.model.root.rotation.y = f.yaw;
      f.model.root.updateMatrixWorld(true);
      const jHand = f.model.armL.localToWorld(new V3(0, -10.5 * PX, 0));

      dragTg.yaw = yawTarget;
      dragTg.vel.set(0, 0, 0);
      dragTg.stun = Math.max(dragTg.stun, 1.5);
      if (dragTg.choreTrack && dragTg.anim) {
        dragTg.anim.bbR6 = true;
        dragTg.anim.play(dragTg.choreTrack, playT, dt, true);
        dragTg.choreTime = playT;
        dragTg.choreFrame = G.time;
      }
      dragTg.model.root.position.copy(dragTg.pos);
      dragTg.model.root.rotation.y = dragTg.yaw;
      dragTg.model.root.updateMatrixWorld(true);
      const vHand = dragTg.model.armR.localToWorld(new V3(0, -10.5 * PX, 0));

      dragTg.pos.x += jHand.x - vHand.x;
      dragTg.pos.z += jHand.z - vHand.z;
      const dy = jHand.y - vHand.y;
      const floorY = groundAt(dragTg.pos.x, dragTg.pos.z);
      if (flatOnGround) {
        dragTg.pos.y = clamp(dragTg.pos.y + dy, floorY, floorY + .22);
      } else {
        dragTg.pos.y = Math.max(floorY + (liftY || 0), dragTg.pos.y + dy);
      }
      dragTg.model.root.position.copy(dragTg.pos);
      dragTg.model.root.updateMatrixWorld(true);
    };

    const steps = [
      // 1) Estocada helicoidal de apertura (0.20s)
      {
        at: .20, fn: () => {
          const F = fwd(f.yaw);
          f.vel.x = F.x * 9.0; f.vel.z = F.z * 9.0;
          sfx('an_pierce', f.pos, .88); sfx('an_zap', f.pos, .38);
          hab2SpiralThrust(chestOf(f), F, '#6ef3ff', { len: 3.9, r: .62, dur: .24, rings: 2 });
          if (f.onGround) hab2SlideBrakeFx(f.pos, F, col, {});
          strikeFront(2.05, 1.75, { dmg: 3.2, stun: .58, kb: 1.2, up: 0, otg: true, hitstop: .035, shake: .16, sound: 'm1_1' }, false);
        },
      },
      // 2) Filo cruzado gemelo I->D (0.50s)
      {
        at: .50, fn: () => {
          const F = fwd(f.yaw);
          f.vel.x = F.x * 7.8; f.vel.z = F.z * 7.8;
          sfx('an_swing', f.pos, .88);
          hab2RazorCross(f, col, { tilt: -.14, r: 2.68, dir: -1, dur: .24 });
          strikeFront(2.10, 1.75, { dmg: 3.2, stun: .58, kb: 1.1, up: 0, hitstop: .035, shake: .16, sound: 'm1_2' }, false);
        },
      },
      // 3) Filo cruzado ascendente D->I (0.80s)
      {
        at: .80, fn: () => {
          const F = fwd(f.yaw);
          f.vel.x = F.x * 7.2; f.vel.z = F.z * 7.2;
          sfx('an_swing', f.pos, .92); sfx('an_zap', f.pos, .42);
          hab2RazorCross(f, '#6ef3ff', { tilt: .56, r: 2.75, y: 1.32, dir: 1, dur: .26 });
          if (f.onGround) hab2SlideBrakeFx(f.pos, F, col, {});
          strikeFront(2.05, 1.75, { dmg: 3.4, stun: .66, kb: 1.0, up: .5, hitstop: .04, shake: .18, sound: 'm1_3' }, false);
        },
      },
      // Carga espiral en contracción (1.02s)
      {
        at: 1.02, fn: () => {
          f.vel.x *= .16; f.vel.z *= .16;
          sfx('an_elec_charge', f.pos, .7);
          animeEyeGlint(front(f, .20, 1.54), '#8cf6ff', .22);
          hab2WindGuard(f.pos, '#6ef3ff', { r: 2.65, dur: .24, contract: true });
          hab2ImpactPrism(spearPt(22), fwd(f.yaw), '#7ef6ff', { size: 1.15, dur: .22 });
        },
      },
      // 4) Estocada sónica perforante final (1.22s): si viene encadenada desde S1, activa Arrastre Relámpago
      {
        at: 1.22, fn: (a) => {
          const F = fwd(f.yaw);
          f.vel.x = F.x * 13.0; f.vel.z = F.z * 13.0;
          sfx('an_pierce', f.pos, 1.0); sfx('an_zap', f.pos, .78);
          ghost(f, col, .34, .18);
          hab2SpiralThrust(chestOf(f), F, '#6ef3ff', { len: 5.7, r: 1.08, dur: .34, rings: 4, heavy: true });
          hab2WindGuard(front(f, 1.4, 0), col, { r: 2.85, dur: .38 });
          if (f.onGround) hab2DragGroundFx(f.pos, F.clone().negate(), col, { sprint: false, smoke: 4, rocks: 5, sparks: 3 });

          if (linkReady) {
            const caught = strikeFront(2.55, 1.90, { dmg: 2.2, stun: 3.8, kb: 0, up: 0, hitstop: .055, shake: .28, sound: 'm1_3' }, false);
            if (caught && caught.alive) {
              dragTg = caught;
              dragStart = a.t;
              dragFinActive = false; dragFinSpinSfx = false; dragFinRageFx = false; dragFinGlint = false;
              scrapeIdx = 0;
              slamDone = false;
              chargeFxDone = false;
              brakeFxDone = false;
              pantFxDone = false;
              stepFxT = 0;
              ghostFxT = 0;
              a.bbClip = 'habilidad_2_arrastre';
              a.bbStart = a.t;
              a.dur = a.t + 3.75;
              a.noControl = true;
              a.lockYaw = true;
              a.invuln = true;
              a.postPose = (_act, _t, dt) => alignVictimPostPose(dt);
              if (!dragTg.remote) {
                endAction(dragTg);
                dragTg.blocking = false;
                dragTg.cineLock = f;
                dragTg.grabbed = true;
                dragTg.ragdoll = 0;
                dragTg.stun = 4.2;
                dragTg.choreTrack = javiBBTrack('habilidad_2_arrastre_victima', 'javi');
                dragTg.choreTime = 0;
                if (dragTg.anim) dragTg.anim.bbR6 = true;
              }
              const lhp = leftHandPt(), gc = chestOf(dragTg);
              animeEyeGlint(front(f, .20, 1.54), '#8cf6ff', .24);
              hab2GrabLockFx(lhp, gc, '#6ef3ff');
              popText(gc, '¡AGARRE!', '#6ef3ff', 22);
              sfx('an_grab', f.pos);
              return;
            }
          }
          // Variante de Muerte H2 ("Ejecución en Espiral"): si conecta el golpe 4 sobre víctima con poca vida (<= 9 HP)
          let deathCand = null;
          for (const g of enemiesOf(f)) {
            if (!g.alive || g.remote || g.iframes > 0 || Math.abs(g.pos.y - f.pos.y) > 2.3) continue;
            if (g.hp <= 9.0 && chestOf(g).distanceTo(front(f, 2.55, 1.15)) < 1.90 + (g.hitR || 0)) {
              deathCand = g; break;
            }
          }
          if (deathCand) {
            const stageDmg = Math.max(0.1, Math.min(1.5, deathCand.hp * 0.35));
            const res = applyHit(f, deathCand, { dmg: stageDmg, stun: 2.2, kb: 0, up: 0, otg: true, dir: F, color: '#7ef6ff', hitstop: .05, shake: .28, sound: 'm1_3' });
            if (res === true && deathCand.alive) {
              finTg = deathCand;
              finStart = a.t;
              finThrown = false;
              finDrillT = 0;
              finRingDone = false;
              finShingDone = false;
              a.bbClip = 'habilidad_2_finisher';
              a.bbStart = a.t;
              a.dur = a.t + 1.38;
              a.noControl = true;
              a.lockYaw = true;
              a.armor = true;
              f.iframes = Math.max(f.iframes, 1.45);
              a.postPose = (_act, _t, dt2) => {
                if (finTg && !finThrown) alignH2FinVictim(Math.max(0, _t - finStart), dt2);
              };
              endAction(finTg);
              finTg.blocking = false;
              finTg.cineLock = f;
              finTg.grabbed = true;
              finTg.ragdoll = 0;
              finTg.stun = 2.4;
              finTg.choreTrack = javiBBTrack('habilidad_2_finisher_victima', 'javi');
              finTg.choreTime = 0;
              finTg.choreFrame = G.time;
              if (finTg.anim) finTg.anim.bbR6 = true;
              const gc = chestOf(finTg);
              hab2GrabLockFx(spearPt(22), gc, '#7ef6ff');
              if (typeof VFX3D !== 'undefined') VFX3D.sonicCone3D(gc, F, '#7be9ff', { scale: 1.25, dur: .34 });
              sfx('an_pierce', f.pos, 1.0); sfx('an_elec_charge', f.pos, .88);
              startH2FinCam();
              return;
            }
          }
          strikeFront(2.55, 1.85, { dmg: 6.2, kb: 19, up: 5.8, ragdoll: 1.0, hitstop: .08, shake: .36, sound: 'm1_4' }, true);
        },
      },
    ];

    startAction(f, {
      name: 'sthrow', bbClip: 'habilidad_2_lanza_leal', bbStart: 0, dur: 1.60, aim: true, speedMul: .20,
      start: () => {
        sfx('an_swing', f.pos, .62);
        animeEyeGlint(front(f, .18, 1.54), '#7ef6ff', .22);
        hab2WindGuard(f.pos, col, { r: 2.35, dur: .42 });
        animeSpearRibbon(() => spearPt(24), () => spearPt(5), '#6ef3ff', 1.52);
      },
      steps,
      tick: (a, t, dt) => {
        // Variante de Muerte H2 ("Ejecución en Espiral", 1.38s)
        if (finStart >= 0) {
          const k = t - finStart;
          const F = fwd(f.yaw);
          f.vel.x *= .82; f.vel.z *= .82;
          if (!finThrown && finTg && finTg.alive) {
            alignH2FinVictim(k, 0);
            const gc = chestOf(finTg);
            if (!finRingDone && k >= 0.22) {
              finRingDone = true;
              if (typeof VFX3D !== 'undefined') VFX3D.vortexCharge3D(gc, '#38c8ff', { scale: 1.15, dur: .52 });
            }
            if (k >= 0.18 && k < 0.72) {
              finDrillT -= dt;
              if (finDrillT <= 0) {
                finDrillT = 0.08;
                hab2SpiralThrust(chestOf(f), F, '#7ef6ff', { len: 4.6, r: .88, dur: .22, rings: 3 });
                animeNeedles(gc, '#ffd86b', { n: 6, dir: F, speed: 12, len: 1.3, spread: .65, dur: .20 });
                animeLightning(spearPt(8), gc, '#9ef9ff', { dur: .12, segs: 6, thick: .028, branches: 1 });
                sfx('an_zap', gc, .52);
              }
            }
            if (k >= 0.74) {
              finThrown = true;
              const tgSnap = finTg;
              releaseH2Finisher();
              if (tgSnap && tgSnap.alive) {
                applyHit(f, tgSnap, { dmg: 22, kb: 27, up: 10.5, ragdoll: 1.85, guardBreak: true, noRC: true, otg: true, dir: F, color: '#6ef3ff', hitstop: .095, shake: .55, sound: 'm1_4' });
              }
              if (typeof VFX3D !== 'undefined') {
                VFX3D.awakenBurst3D(gc, col, { scale: 1.15, dur: .78 });
                VFX3D.sonicCone3D(gc, F, '#7be9ff', { scale: 1.65, dur: .48 });
                VFX3D.slashArc3D(chestOf(f), f.yaw, '#ffd86b', { scale: 1.65, tilt: .16, dir: 1, dur: .28 });
              }
              triggerFinisher(tgSnap, F);
              sfx('tsb_boom_epic', gc, 1.0); sfx('an_explosion', gc, 1.0); sfx('an_thunder', gc, 1.0);
              if (f.isPlayer) {
                impactFrame('#5ff0ff', .10);
                screenFlash(.18);
                camWarp(.76, 1);
                G.fovKick = Math.max(G.fovKick || 0, 14);
                G.shake = Math.max(G.shake, .64);
                G.linesI = 1;
              }
            }
          } else if (!finShingDone && k >= 0.94) {
            finShingDone = true;
            sfx('an_shing', f.pos, .85);
            sfx('tsb_glint', f.pos, .75);
          }
          return;
        }
        if (!dragTg) return;
        const k = t - dragStart;

        // Post-lanzamiento: humo y piedras al deslizar frenando + vaho al respirar cansado (2.94-3.75s)
        if (dragThrown) {
          const F = fwd(f.yaw);
          if (k < 3.38) {
            const bu = smooth((k - 2.94) / .44);
            const inertiaSpd = 15.5 * (1 - bu) + 1.8;
            f.vel.x = F.x * inertiaSpd; f.vel.z = F.z * inertiaSpd;
            stepFxT -= dt;
            if (stepFxT <= 0 && bu < .88) {
              stepFxT = .085;
              hab2SlideBrakeFx(f.pos, F, col, { heavy: bu > .55 });
            }
            if (!brakeFxDone && bu >= .65) {
              brakeFxDone = true;
              sfx('an_swing_heavy', f.pos, .68);
              hab2SlideBrakeFx(f.pos, F, col, { heavy: true });
            }
          } else {
            f.vel.x *= .78; f.vel.z *= .78;
            if (!pantFxDone) {
              pantFxDone = true;
              hab2SlideBrakeFx(f.pos, F, col, { exhale: true });
            }
          }
          return;
        }

        if (!dragTg.alive) { releaseDrag(); dragThrown = true; return; }

        // Fase A (0.00-0.18s): Mano izquierda agarra la muñeca derecha
        if (k < .18) {
          const F = fwd(f.yaw);
          const u = smooth(k / .18);
          f.vel.x = F.x * (5.0 * (1 - u)); f.vel.z = F.z * (5.0 * (1 - u));
          dragSnap = { k, yawTarget: f.yaw + Math.PI, flatOnGround: false, liftY: 0 };
          return;
        }

        // Fase B (0.18-0.48s): Jalón atrás y azote contra el suelo detrás de él
        if (k < .48) {
          const F = fwd(f.yaw);
          const u = smooth((k - .18) / .30);
          f.vel.x = F.x * (3.0 + u * 2.0); f.vel.z = F.z * (3.0 + u * 2.0);
          dragSnap = { k, yawTarget: f.yaw + Math.PI * (1 - u), flatOnGround: u > .68, liftY: Math.sin(u * Math.PI) * .18 };
          return;
        }

        // Fase C (0.48-2.38s): CAMINATA PESADA -> CARRERA ANIME FURIOSA CON PIEDRITAS Y HUMO DENSO
        if (k < 2.38) {
          a.lockYaw = false;
          steerDuringDrag(dt);
          const F = fwd(f.yaw);
          const back = F.clone().negate();
          const sprintPhase = k >= 1.36;

          if (!slamDone) {
            slamDone = true;
            const sp0 = new V3(dragTg.pos.x, dragTg.pos.y + .10, dragTg.pos.z);
            hab2DragGroundFx(sp0, back, col, { sprint: true, smoke: 6, rocks: 9, sparks: 6 });
            hab2WindGuard(sp0, col, { r: 2.6, dur: .42 });
            animeSpearRibbon(() => spearPt(24), () => spearPt(6), '#5ce8ff', 1.85);
            sfx('an_body_fall', dragTg.pos, 1.0);   // lo azota contra el suelo
          }

          let spd;
          if (!sprintPhase) {
            const wu = smooth((k - .48) / .88);
            const stomp = Math.sin((k - .48) * 9.8);
            spd = 3.8 + wu * 5.2 + stomp * 1.1;
          } else {
            const su = smooth((k - 1.36) / .85);
            const sprintStride = Math.sin((k - 1.36) * 16.0);
            spd = 9.4 + su * 12.6 + sprintStride * 2.4;
          }
          f.vel.x = F.x * spd; f.vel.z = F.z * spd;
          dragSnap = { k, yawTarget: f.yaw, flatOnGround: true, liftY: 0 };

          if (sprintPhase) {
            ghostFxT -= dt;
            if (ghostFxT <= 0) {
              ghostFxT = .085;
              ghost(f, '#5ce8ff', .28, .15);
            }
          }

          // Piedritas físicas rebotando y nubes de humo saliendo continuamente debajo de la víctima arrastrada
          stepFxT -= dt;
          if (stepFxT <= 0) {
            stepFxT = sprintPhase ? .048 : .095;
            const vp = new V3(dragTg.pos.x, dragTg.pos.y + .06, dragTg.pos.z);
            hab2DragGroundFx(vp, back, col, { sprint: sprintPhase });
          }
          // sonido real del arrastre (raspado continuo) y de las pisadas de Javi
          dragSndT -= dt;
          if (dragSndT <= 0) { dragSndT = .45; sfx('an_drag', dragTg.pos, sprintPhase ? 1.0 : .7); }
          stepSndT -= dt;
          if (stepSndT <= 0) { stepSndT = sprintPhase ? .2 : .32; sfx('an_step', f.pos, sprintPhase ? .8 : .6); }

          const scrapeTimes = [.90, 1.34, 1.76, 2.16];
          if (scrapeIdx < scrapeTimes.length && k >= scrapeTimes[scrapeIdx]) {
            scrapeIdx++;
            const sp = new V3(dragTg.pos.x, dragTg.pos.y + .10, dragTg.pos.z);
            const scrapeDmg = (!dragTg.remote && dragTg.hp <= 15)
              ? (dragTg.hp > 1.8 ? Math.min(1.0, Math.max(0.2, dragTg.hp - 1.5)) : Math.max(0.1, dragTg.hp * 0.25))
              : 1.0;
            applyHit(f, dragTg, { dmg: scrapeDmg, stun: 2.0, kb: 0, up: 0, guardBreak: true, dir: F, color: col, hitstop: .018, shake: sprintPhase ? .18 : .10, sound: 'm1_1' });
            crackDecal(sp, sprintPhase ? 1.55 : 1.15); sfx('an_debris', sp, sprintPhase ? .9 : .6);
            hab2DragGroundFx(sp, back, col, { sprint: sprintPhase, smoke: sprintPhase ? 6 : 4, rocks: sprintPhase ? 9 : 5, sparks: sprintPhase ? 6 : 3 });
          }
          return;
        }

        // Variante de Muerte de 1+2 (Arrastre): si al terminar la carrera la víctima tiene poca vida (<= 11.5 HP)
        if (!dragFinActive && !dragTg.remote && dragTg.alive && dragTg.hp <= 11.5) {
          dragFinActive = true;
          dragFinT0 = t;
          a.bbClip = 'habilidad_2_arrastre_finisher';
          a.bbStart = t;
          a.dur = t + 1.66;
          a.armor = true;
          a.lockYaw = true;
          f.iframes = Math.max(f.iframes, 1.75);
          dragTg.choreTrack = javiBBTrack('habilidad_2_arrastre_finisher_victima', 'javi');
          dragTg.choreTime = 0;
          dragTg.choreFrame = G.time;
          if (dragTg.anim) dragTg.anim.bbR6 = true;
          startDragFinCam();
        }
        if (dragFinActive) {
          const fk = t - dragFinT0;
          const F = fwd(f.yaw);
          if (fk < 0.78) {
            if (!dragFinSpinSfx && fk >= 0.14) {
              dragFinSpinSfx = true;
              sfx('tsb_whoosh', f.pos, 1.0); sfx('an_elec_charge', f.pos, .95);
            }
            const dec = Math.max(0, 1 - fk / 0.24);
            f.vel.x = F.x * (18.0 * dec); f.vel.z = F.z * (18.0 * dec);
            if (fk >= 0.16 && fk < 0.56) {
              stepFxT -= dt;
              if (stepFxT <= 0) {
                stepFxT = .065;
                hab2DragGroundFx(f.pos, F.clone().negate(), '#7ef6ff', { sprint: true, smoke: 4, rocks: 5 });
              }
            }
            if (!dragFinRageFx && fk >= 0.56) {
              dragFinRageFx = true;
              sfx('tsb_charge', f.pos, .95); sfx('an_zap', f.pos, .85);
              animeEyeGlint(front(f, .20, 1.54), '#ff6b6b', .30);
              if (typeof VFX3D !== 'undefined') VFX3D.vortexCharge3D(chestOf(f), '#ff5252', { scale: 1.25, dur: .34 });
              hab2GrabLockFx(leftHandPt(), chestOf(dragTg), '#ff6b6b');
            }
            const u = smooth(fk / 0.78);
            dragSnap = { k: fk, animT: fk, yawTarget: f.yaw + u * 0.4, flatOnGround: false, liftY: 0.42 + 0.48 * Math.sin(Math.min(1, fk / 0.58) * Math.PI) };
            return;
          }
          if (!dragThrown) {
            dragThrown = true;
            const tgSnap = dragTg;
            releaseDrag();
            f.vel.set(0, 0, 0);
            crackDecal(new V3(f.pos.x, groundAt(f.pos.x, f.pos.z) + .02, f.pos.z), 4.2);
            const gc = chestOf(tgSnap);
            hab2ThrowLaunchFx(f.pos, chestOf(f), new V3(F.x, .30, F.z), '#ff6b6b', {});
            if (typeof VFX3D !== 'undefined') {
              VFX3D.sonicCone3D(chestOf(f), new V3(F.x, .24, F.z), '#5ff0ff', { scale: 2.2, dur: .55 });
              VFX3D.awakenBurst3D(gc, '#ff5252', { scale: 1.25, dur: .80 });
            }
            animeImpactSequence('#ff5252');
            applyHit(f, tgSnap, { dmg: 26, kb: 48, up: 13.5, ragdoll: 2.8, guardBreak: true, noRC: true, otg: true, dir: F, color: '#ff6b6b', hitstop: .10, shake: .65, sound: 'm1_4' });
            popText(gc, '¡FURIA RELÁMPAGO!', '#ff6b6b', 30);
            sfx('tsb_boom_epic', gc, 1.0); sfx('an_explosion', gc, 1.0); sfx('an_thunder', gc, 1.0); sfx('an_swing_heavy', f.pos, 1.0);
            if (f.isPlayer) {
              impactFrame('#ff5252', .12);
              screenFlash(.22);
              camWarp(.90, 1);
              G.fovKick = Math.max(G.fovKick || 0, 16);
              G.shake = Math.max(G.shake, .80);
              G.linesI = 1;
              G.slowT = Math.max(G.slowT || 0, .24);
            }
          } else {
            f.vel.x *= .80; f.vel.z *= .80;
            if (!dragFinGlint && fk >= 1.24) {
              dragFinGlint = true;
              sfx('an_shing', f.pos, .85);
              sfx('tsb_glint', f.pos, .75);
              hab2SlideBrakeFx(f.pos, F, col, { exhale: true });
            }
          }
          return;
        }

        // Fase D (2.38-2.82s): Carga SIN frenar mientras prepara el lanzamiento
        if (k < 2.82) {
          a.lockYaw = false;
          steerDuringDrag(dt);
          const F = fwd(f.yaw);
          const u = smooth((k - 2.38) / .44);
          if (!chargeFxDone && k >= 2.52) {
            chargeFxDone = true;
            sfx('an_elec_charge', f.pos, .8);
            const lhp = leftHandPt(), gc = chestOf(dragTg);
            animeEyeGlint(front(f, .20, 1.54), '#8cf6ff', .24);
            hab2GrabLockFx(lhp, gc, '#7ef6ff');
            hab2WindGuard(f.pos, '#6ef3ff', { r: 2.9, dur: .34, contract: true });
          }
          const runChargeSpd = 20.5 - u * 4.5;
          f.vel.x = F.x * runChargeSpd; f.vel.z = F.z * runChargeSpd;
          dragSnap = { k, yawTarget: f.yaw - u * .45, flatOnGround: false, liftY: u * .45 };
          return;
        }

        // Fase E (2.82-2.94s): Latigazo en carrera
        if (k < 2.94) {
          const F = fwd(f.yaw);
          const u = clamp((k - 2.82) / .12, 0, 1);
          f.vel.x = F.x * 16.5; f.vel.z = F.z * 16.5;
          dragSnap = { k, yawTarget: f.yaw - .45 * (1 - u), flatOnGround: false, liftY: .45 + u * .55 };
          return;
        }

        // Fase F (2.94s): ¡LANZAMIENTO CORRIENDO CON TÚNEL SÓNICO Y EXPLOSIÓN DE PIEDRAS/HUMO!
        dragThrown = true;
        const F = fwd(f.yaw);
        const wasAlive = dragTg.alive;
        releaseDrag();
        f.vel.x = F.x * 15.5; f.vel.z = F.z * 15.5;
        stepFxT = .04;
        sfx('an_swing_heavy', f.pos, 1.0); sfx('an_debris', f.pos, .9); sfx('an_zap', f.pos, .4);
        ghost(f, col, .36, .18);
        const gc = chestOf(dragTg);
        hab2ThrowLaunchFx(f.pos, chestOf(f), new V3(F.x, .38, F.z), '#6ef3ff', {});
        const res = applyHit(f, dragTg, { dmg: 6.2, kb: 28, up: 11.5, ragdoll: 1.85, dir: F, color: '#6ef3ff', hitstop: .085, shake: .45, sound: 'm1_4' });
        hab2ImpactPrism(gc, F, '#8cf6ff', { heavy: true, size: 3.1, dur: .32 });
        popText(gc, '¡ARRASTRE RELÁMPAGO!', '#6ef3ff', 26);
        if (res === true && wasAlive && !dragTg.alive) triggerFinisher(dragTg, F);
      },
      onEnd: () => {
        dragFinActive = false;
        releaseDrag();
        releaseH2Finisher();
        stopH2FinCam();
        f.vel.x *= .25; f.vel.z *= .25;
      },
    });
  });
