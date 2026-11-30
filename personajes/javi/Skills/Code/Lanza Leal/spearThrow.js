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
          const res = applyHit(f, g, { ...hitOpts, dir: F, color: col });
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
      const { k, yawTarget, flatOnGround, liftY } = dragSnap;

      const attTrack = javiBBTrack('habilidad_2_arrastre', 'javi');
      if (attTrack && f.anim) {
        f.anim.bbR6 = true;
        f.anim.play(attTrack, Math.min(3.75, k), dt, true);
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
        dragTg.anim.play(dragTg.choreTrack, Math.min(3.75, k), dt, true);
        dragTg.choreTime = k;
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
            applyHit(f, dragTg, { dmg: 1.0, stun: 2.0, kb: 0, up: 0, guardBreak: true, dir: F, color: col, hitstop: .018, shake: sprintPhase ? .18 : .10, sound: 'm1_1' });
            crackDecal(sp, sprintPhase ? 1.55 : 1.15); sfx('an_debris', sp, sprintPhase ? .9 : .6);
            hab2DragGroundFx(sp, back, col, { sprint: sprintPhase, smoke: sprintPhase ? 6 : 4, rocks: sprintPhase ? 9 : 5, sparks: sprintPhase ? 6 : 3 });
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
        releaseDrag();
        f.vel.x *= .25; f.vel.z *= .25;
      },
    });
  });
