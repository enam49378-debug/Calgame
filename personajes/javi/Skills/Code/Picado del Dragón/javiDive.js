/* Habilidad 4: Lanza Meteórica desde el Cielo (Mortal atrás, suspensión aérea, lanzamiento meteórico AOE rompe-guardia y variante aérea) · personaje: javi · movimiento: javiDive */
CF.mover('javiDive', function (f, o) {
    const col = o.color || f.ch.color;
    const rad = o.radius || 4.0;
    const dmg = o.dmg || 16;
    const airStart = !f.onGround;
    const dur = airStart ? 1.04 : 1.48;
    const bbClip = airStart ? 'habilidad_4_aerea_meteoro' : 'habilidad_4_picado_del_dragón';
    const tJump = airStart ? 0.0 : 0.06;
    const tCharge = airStart ? 0.04 : 0.42;
    const tThrow = airStart ? 0.32 : 0.76;
    const tCatch = airStart ? 0.80 : 1.22;

    let jumped = false, charged = false, thrown = false, caught = false, exploded = false, finisherDone = false, handedOff = false;
    let spearMesh = null, launchPos = null, impactPos = null, aimPt = null, directTarget = null;
    let flightT = 0, flightDur = 0.18, trailAcc = 0;
    let finActive = false, finT0 = 0, finTg = null, finStartPos = null, finPinPos = null, finDir = null;
    let finLand = false, finBlast = false, finPull = false, finSpkT = 0;
    let finCamPos = null, finCamLook = null, finCamRoll = 0;
    const smooth = u => { const c = clamp(u, 0, 1); return c * c * (3 - 2 * c); };
    const ez = u => 1 - Math.pow(1 - clamp(u, 0, 1), 3);

    const releaseH4Fin = () => {
      grabVictimRelease(f, finTg);
      finTg = null;
    };
    const stopH4FinCam = () => {
      if (G.camScript && G.camScript._javiH4Fin) G.camScript = null;
    };
    const startH4FinCam = () => {
      if (!f.isPlayer || G.camScript) return;
      finCamPos = camera.position.clone();
      finCamLook = chestOf(f).clone();
      finCamRoll = 0;
      G.camScript = {
        _javiH4Fin: true,
        fn(dt) {
          if (!finActive || !f.alive || !f.action) return false;
          const fk = Math.max(0, f.action.t - finT0);
          const F0 = finDir, R0 = new V3(-F0.z, 0, F0.x);
          const wantPos = new V3(), wantLook = finPinPos.clone().add(new V3(0, 0.9, 0));
          let wantFov = 60, wantRoll = 0, lerpSpd = 12;

          if (fk < 0.34) {
            // Sigue la caída directa de Javi hasta clavarse sobre la jabalina
            const u = ez(fk / 0.34);
            wantPos.copy(finPinPos).addScaledVector(R0, 5.2 - u * 0.9).addScaledVector(F0, -2.4 + u * 0.4);
            wantPos.y = mix(finStartPos.y + 1.4, finPinPos.y + 1.85, u);
            wantLook.copy(finPinPos).lerp(chestOf(f), 0.35 * (1 - u)).add(new V3(0, 0.85, 0));
            wantFov = 66 - u * 6;
            wantRoll = -0.035 * u;
            lerpSpd = 13;
          } else if (fk < 0.72) {
            // Contrapicado cerrado mostrando a Javi hundiendo la estaca dorada
            const u = smooth((fk - 0.34) / 0.38);
            wantPos.copy(finPinPos).addScaledVector(R0, 4.3 - u * 0.85).addScaledVector(F0, -2.0 + u * 0.4);
            wantPos.y = finPinPos.y + 1.65 - u * 0.35;
            wantLook.copy(finPinPos).add(new V3(0, 0.95, 0));
            wantFov = 60 - u * 8;
            wantRoll = -0.04 * u;
            lerpSpd = 11;
          } else {
            // Pullback amplio mostrando el pilar dorado + mortal atrás arrancando la lanza
            const u = ez((fk - 0.72) / 0.84);
            wantPos.copy(finPinPos).addScaledVector(R0, 3.45 + u * 4.2).addScaledVector(F0, -1.6 - u * 2.2);
            wantPos.y = finPinPos.y + 1.3 + u * 1.4;
            wantLook.copy(finPinPos).lerp(chestOf(f), 0.45).add(new V3(0, 1.0, 0));
            wantFov = 74 - u * 14;
            wantRoll = 0.04 * (1 - u);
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
        cleanup: stopH4FinCam,
      };
    };
    const syncH4FinActors = (fk, dt) => {
      if (!finActive || !finPinPos) return;
      const F0 = finDir;
      const standRaw = clampArena(new V3(finPinPos.x - F0.x * 0.65, finPinPos.y, finPinPos.z - F0.z * 0.65), 0.9);
      standRaw.y = groundAt(standRaw.x, standRaw.z, finPinPos.y + 0.6);
      const backRaw = clampArena(new V3(finPinPos.x - F0.x * 2.55, finPinPos.y, finPinPos.z - F0.z * 2.55), 0.9);
      backRaw.y = groundAt(backRaw.x, backRaw.z, finPinPos.y + 0.6);

      if (fk < 0.34) {
        const u = clamp(fk / 0.34, 0, 1);
        const k2 = u * u;
        f.pos.set(mix(finStartPos.x, standRaw.x, u), mix(finStartPos.y, standRaw.y, k2), mix(finStartPos.z, standRaw.z, u));
        f.onGround = false;
      } else if (fk < 0.94) {
        f.pos.copy(standRaw);
        f.onGround = true;
      } else if (fk < 1.28) {
        const u = smooth((fk - 0.94) / 0.34);
        f.pos.set(mix(standRaw.x, backRaw.x, u), mix(standRaw.y, backRaw.y, u) + 1.65 * Math.sin(u * Math.PI), mix(standRaw.z, backRaw.z, u));
        f.onGround = false;
      } else {
        f.pos.copy(backRaw);
        f.onGround = true;
      }
      f.vel.set(0, 0, 0);
      f.yaw = Math.atan2(F0.x, F0.z);
      if (f.model && f.model.root) {
        f.model.root.position.copy(f.pos);
        f.model.root.rotation.y = f.yaw;
        f.model.root.updateMatrixWorld(true);
      }
      if (finTg && finTg.alive && fk < 0.72) {
        finTg.pos.copy(finPinPos);
        finTg.vel.set(0, 0, 0);
        finTg.onGround = true;
        finTg.stun = Math.max(finTg.stun, 1.8);
        finTg.yaw = Math.atan2(-F0.x, -F0.z);
        if (finTg.choreTrack && finTg.anim && dt > 0) {
          finTg.anim.bbR6 = true;
          finTg.anim.play(finTg.choreTrack, Math.min(1.56, fk), dt, true);
          finTg.choreTime = Math.min(1.56, fk);
          finTg.choreFrame = G.time;
        }
        if (finTg.model && finTg.model.root) {
          finTg.model.root.position.copy(finTg.pos);
          finTg.model.root.rotation.y = finTg.yaw;
          finTg.model.root.updateMatrixWorld(true);
        }
      }
    };

    const mix = (a, b, u) => a + (b - a) * u;

    const disposeSpearMesh = (mesh) => {
      if (!mesh) return;
      scene.remove(mesh);
      mesh.traverse((n) => {
        if (n.userData && n.userData._diveOrb) {
          if (n.geometry) n.geometry.dispose();
          if (n.material) n.material.dispose();
        }
      });
    };

    const cleanupSpear = () => {
      if (spearMesh) {
        disposeSpearMesh(spearMesh);
        spearMesh = null;
      }
      if (typeof act !== 'undefined') act._hideSpear = false;
      if (f.spear) f.spear.visible = true;
      f.spearOut = true;
    };

    const resolveAimTarget = (fromPos) => {
      const F = fwd(f.yaw);
      let best = null, bestScore = 1e9;
      for (const g of enemiesOf(f)) {
        if (!g.alive) continue;
        const cp = chestOf(g);
        const dx = cp.x - fromPos.x, dz = cp.z - fromPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 1.2 || dist > 16.5) continue;
        const dot = (dx * F.x + dz * F.z) / dist;
        if (dot < 0.30) continue;
        const sc = dist * (1.35 - dot * 0.65);
        if (sc < bestScore) { bestScore = sc; best = g; }
      }
      if (best) {
        directTarget = best;
        const bp = chestOf(best);
        const gp = clampArena(new V3(bp.x, bp.y, bp.z), 0.8);
        return { gp: new V3(gp.x, groundAt(gp.x, gp.z, bp.y + 0.5), gp.z), direct: best };
      }
      // Sin enemigo al frente: apunta según pitch de cámara (o pitch recibido en red)
      const netPitch = f.isPlayer ? cam?.pitch : (typeof f._netPitch === 'number' ? f._netPitch : null);
      const lookPitch = typeof netPitch === 'number' ? clamp(-netPitch, -0.2, 1.15) : 0.52;
      const dist = clamp(6.0 + Math.cos(lookPitch) * 6.5, 4.5, 13.5);
      const p = clampArena(new V3(fromPos.x + F.x * dist, fromPos.y, fromPos.z + F.z * dist), 0.9);
      return { gp: new V3(p.x, groundAt(p.x, p.z, fromPos.y + 0.5), p.z), direct: null };
    };

    const enterH4Finisher = (finCand, pinPt, toPinDir) => {
      hab4JumpHalo(pinPt, '#ffd86b');
      sfx('an_pierce', pinPt, 1.0); sfx('an_hit_heavy', pinPt, .95);
      if (!spearMesh) spearMesh = buildSpear(1.42);
      spearMesh.position.set(pinPt.x, pinPt.y + 1.15, pinPt.z);
      spearMesh.quaternion.setFromUnitVectors(new V3(0, 0, 1), new V3(0, -1, 0));
      if (f.spear) f.spear.visible = false;
      f.spearOut = false;
      act._hideSpear = true;

      finActive = true;
      finT0 = act.t;
      finTg = finCand;
      finStartPos = f.pos.clone();
      finPinPos = pinPt.clone();
      finDir = toPinDir.clone();
      finLand = finBlast = finPull = false; finSpkT = 0;

      act.bbClip = 'habilidad_4_finisher';
      act.bbStart = act.t;
      act.dur = act.t + 1.56;
      act.armor = true;
      f.iframes = Math.max(f.iframes, 1.65);
      caught = true;
      act.postPose = (_a, _t, dt2) => {
        if (finActive) syncH4FinActors(Math.max(0, _t - finT0), dt2);
      };
      grabVictimStart(f, finTg, 'habilidad_4_finisher_victima', 2.6);
      startH4FinCam();
    };

    const triggerMeteorExplosion = (gp) => {
      if (exploded) return;
      exploded = true;
      const hitCenter = new V3(gp.x, gp.y, gp.z);
      const victims = [];
      for (const g of enemiesOf(f)) {
        if (!g.alive) continue;
        const c = chestOf(g);
        const horizDist = Math.hypot(c.x - hitCenter.x, c.z - hitCenter.z);
        const vertDist = Math.abs(c.y - hitCenter.y);
        if (horizDist <= rad + 0.65 && vertDist <= rad + 2.2) {
          victims.push({ g, dist: horizDist });
        }
      }
      victims.sort((a, b) => a.dist - b.dist);
      // Variante de Muerte H4 ("Estaca Celestial"): si la jabalina impacta directamente a una víctima con poca vida (<= 19 HP)
      let finCand = null;
      if (!f.remote && !handedOff && !finActive && act.t > 0) {
        const bestEntry = victims.find(v => !v.g.isBoss && v.g.hp <= 19 && !v.g.blocking);
        if (bestEntry) finCand = bestEntry.g;
      }
      if (finCand) {
        const pinRaw = clampArena(finCand.pos.clone(), 0.9);
        const pinY = groundAt(pinRaw.x, pinRaw.z, gp.y + 0.6);
        const pinPt = new V3(pinRaw.x, pinY, pinRaw.z);
        const stageDmg = Math.max(0.15, Math.min(3.5, finCand.hp * 0.35));
        if (finCand.ragdoll > 0) finCand.ragdoll = 0;
        const resPin = applyHit(f, finCand, { dmg: stageDmg, kb: 0, up: 0, guardBreak: true, otg: true, stun: 2.6, color: '#ffd86b', hitstop: .065, shake: .36, sound: 'm1_3', dir: fwd(f.yaw) });
        if (resPin === true && finCand.alive) {
          for (const { g } of victims) {
            if (g === finCand || !g.alive) continue;
            const outDir = new V3(g.pos.x - hitCenter.x, 0, g.pos.z - hitCenter.z);
            if (outDir.lengthSq() < 0.01) outDir.copy(fwd(f.yaw));
            applyHit(f, g, { dmg, kb: 16, up: 9.8, ragdoll: 1.3, guardBreak: true, noRC: true, otg: true, color: col, hitstop: 0.11, shake: 0.52, sound: 'm1_4', dir: outDir });
          }
          if (typeof worldDamage === 'function') worldDamage(pinPt, rad * 0.75, 1, dmg * 0.5, f.destPow || 1);
          const toPin = pinPt.clone().sub(f.pos); toPin.y = 0;
          const dirPin = toPin.lengthSq() > 0.05 ? toPin.normalize() : fwd(f.yaw);
          enterH4Finisher(finCand, pinPt, dirPin);
          sendActionNet(f, { m: 'd4f', v: netFighterId(finCand), px: r2(pinPt.x), py: r2(pinPt.y), pz: r2(pinPt.z), dx: r2(dirPin.x), dz: r2(dirPin.z) });
          return;
        }
      }

      hab4MeteorExplosion(hitCenter, col, rad);
      sfx('an_explosion', hitCenter); sfx('an_debris', hitCenter, 1.0);
      sfx('an_hit_heavy', hitCenter);
      shakeFrom(hitCenter, 0.64);
      if (typeof worldDamage === 'function') worldDamage(hitCenter, rad, 1, dmg, f.destPow || 1);

      for (const { g } of victims) {
        if (!g.alive) continue;
        const outDir = new V3(g.pos.x - hitCenter.x, 0, g.pos.z - hitCenter.z);
        if (outDir.lengthSq() < 0.01) outDir.copy(fwd(f.yaw));
        const wasAlive = g.alive;
        applyHit(f, g, {
          dmg,
          kb: 16,
          up: 9.8,
          ragdoll: 1.3,
          guardBreak: true,
          noRC: true,
          otg: true,
          color: col,
          hitstop: 0.11,
          shake: 0.52,
          sound: 'm1_4',
          dir: outDir
        });
        if (wasAlive && !g.alive && !finisherDone) {
          finisherDone = true;
          impactFrame('#38e8ff', 0.12);
          lightColumn(hitCenter, '#ffd86b', 24, { r: 2.8, dur: 0.65 });
          popText(new V3(hitCenter.x, hitCenter.y + 2.2, hitCenter.z), '¡LANZA METEÓRICA!', '#ffd86b');
          if (f.isPlayer) G.slowT = Math.max(G.slowT || 0, 0.28);
        }
      }
    };

    const handOrigin = () => {
      if (f.model && f.model.root && f.spear && f.spear.visible) {
        f.model.root.updateMatrixWorld(true);
        return f.spear.getWorldPosition(new V3());
      }
      const F = fwd(f.yaw);
      return new V3(f.pos.x + F.x * 0.45, f.pos.y + 2.15, f.pos.z + F.z * 0.45);
    };

    const handoffS4Spear = () => {
      handedOff = true;
      const linkPt = impactPos || aimPt || resolveAimTarget(f.pos).gp;
      f.s4LinkUntil = G.time + 0.85;
      f.s4LinkCtx = { aimPt: linkPt, thrown, direct: directTarget };
      if (spearMesh && thrown && !exploded && impactPos) {
        const detached = spearMesh;
        spearMesh = null;
        const startPos = detached.position.clone();
        const targetPos = impactPos.clone();
        const flyDir = targetPos.clone().sub(startPos).normalize();
        const remDur = Math.max(0.05, flightDur - flightT);
        let detTrail = 0;
        addFx(detached, remDur, (g, k) => {
          if (exploded) return;
          const cur = startPos.clone().lerp(targetPos, k);
          g.position.copy(cur);
          g.rotateZ(0.28);
          if (++detTrail % 2 === 0) hab4MeteorTrail(cur, flyDir, col, 3.6);
          for (const enemy of enemiesOf(f)) {
            if (!enemy.alive) continue;
            if (chestOf(enemy).distanceTo(cur) <= 1.35) {
              triggerMeteorExplosion(cur);
              break;
            }
          }
          if (!exploded && k >= 0.96) {
            g.position.copy(targetPos);
            triggerMeteorExplosion(targetPos);
          }
        }, () => {
          if (!exploded) triggerMeteorExplosion(targetPos);
          disposeSpearMesh(detached);
        });
      }
      if (f.spear) f.spear.visible = true;
      f.spearOut = true;
    };

    const act = {
      name: 'javiDive',
      bbClip,
      bbStart: 0,
      dur,
      noControl: true,
      aim: true,
      speedMul: 0.15,
      s4LinkReady: () => !f.onGround && (airStart ? act.t >= 0.08 : jumped && act.t >= 0.18),
      handoffS4Spear,
      onNet(ev) {
        if (!ev || ev.m !== 'd4f' || finActive || handedOff) return;
        const tg = fighterByNetId(ev.v);
        if (!tg || !tg.alive) return;
        exploded = true;
        enterH4Finisher(tg, new V3(+ev.px || tg.pos.x, +ev.py || tg.pos.y, +ev.pz || tg.pos.z), new V3(+ev.dx || 0, 0, +ev.dz || 1).normalize());
      },
      start() {
        f.s4LinkUntil = airStart ? G.time + 1.15 : 0;
        f.s4LinkCtx = null;
        if (airStart) {
          jumped = true;
          f.vel.y = Math.max(f.vel.y, 7.6);
          f.vel.x *= 0.48;
          f.vel.z *= 0.48;
          hab4JumpHalo(f.pos, col);
          sfx('an_jump_air', f.pos);
        } else {
          f.vel.set(0, 0, 0);
          sfx('an_swing_heavy', f.pos, 0.55);
        }
      },
      tick(a, t, dt) {
        if (finActive) {
          const fk = t - finT0;
          syncH4FinActors(fk, 0);
          if (!finLand && fk >= 0.34) {
            finLand = true;
            sfx('tsb_spear_plant', finPinPos, 1.0); sfx('an_elec_charge', finPinPos, .95);
            if (typeof VFX3D !== 'undefined') VFX3D.vortexCharge3D(finPinPos, '#ffd86b', { scale: 1.25, dur: .42 });
            animeDustRing(finPinPos, 14, 3.4, '#ffd86b');
            if (f.isPlayer) G.shake = Math.max(G.shake, .34);
          }
          if (fk >= 0.34 && fk < 0.72) {
            finSpkT -= dt;
            if (finSpkT <= 0) {
              finSpkT = 0.085;
              animeLightning(new V3(finPinPos.x + rand(-.9, .9), finPinPos.y + 2.4, finPinPos.z + rand(-.9, .9)), finPinPos, '#ffd86b', { dur: .14, segs: 6, thick: .03, branches: 1 });
              sfx('an_zap', finPinPos, .52);
            }
          }
          if (!finBlast && fk >= 0.72) {
            finBlast = true;
            const tgSnap = finTg;
            const gp = finPinPos.clone();
            releaseH4Fin();
            if (tgSnap) {
              tgSnap.pos.copy(gp);
              if (tgSnap.alive) {
                applyHit(f, tgSnap, { dmg: 26, kb: 19, up: 10.5, ragdoll: 1.85, guardBreak: true, noRC: true, otg: true, dir: finDir, color: '#ffd86b', hitstop: .11, shake: .62, sound: 'm1_4' });
              }
            }
            crackDecal(new V3(gp.x, gp.y + .02, gp.z), 5.2);
            hab4MeteorExplosion(gp, '#ffd86b', rad * 1.2);
            if (typeof VFX3D !== 'undefined') {
              VFX3D.awakenBurst3D(gp, '#ffd86b', { scale: 1.35, dur: .90 });
              VFX3D.pillar3D(gp, '#ffd86b', { height: 28, radius: 1.9, dur: .78 });
              VFX3D.slashArc3D(new V3(gp.x, gp.y + 1.0, gp.z), f.yaw, '#7be9ff', { scale: 1.9, tilt: -.10, dir: 1, dur: .30 });
            }
            animeImpactSequence('#ffd86b');
            lightColumn(gp, '#ffd86b', 28, { r: 3.1, dur: .72 });
            worldDamage(gp, rad * 1.1, 1.5, 18, f.destPow || 1);
            sfx('tsb_boom_epic', gp, 1.0); sfx('an_explosion', gp, 1.0); sfx('an_thunder', gp, 1.0); sfx('an_debris', gp, 1.0);
            popText(new V3(gp.x, gp.y + 2.3, gp.z), '¡JUICIO DEL DRAGÓN!', '#ffd86b', 30);
            if (f.isPlayer) {
              impactFrame('#ffd86b', .12);
              screenFlash(.24);
              camWarp(.88, 1);
              G.fovKick = Math.max(G.fovKick || 0, 16);
              G.shake = Math.max(G.shake, .82);
              G.linesI = 1;
              G.slowT = Math.max(G.slowT || 0, .26);
            }
          }
          if (!finPull && fk >= 0.92) {
            finPull = true;
            cleanupSpear();
            sfx('an_shing', f.pos, .95); sfx('an_jump_air', f.pos, .90); sfx('tsb_glint', f.pos, .80);
          }
          return;
        }
        if ((airStart ? t >= 0.08 : jumped && t >= 0.18) && !f.onGround) {
          f.s4LinkUntil = G.time + 0.90;
          f.s4LinkCtx = { aimPt: impactPos || aimPt, thrown, direct: directTarget };
        }

        // 1) Despegue mortal atrás (terrestre)
        if (!jumped && t >= tJump) {
          jumped = true;
          const F = fwd(f.yaw);
          f.vel.set(-F.x * 4.6, 14.2, -F.z * 4.6);
          f.onGround = false;
          hab4JumpHalo(f.pos, col);
          sfx('an_jump_air', f.pos);
        }

        // 2) Apuntado y suspensión aérea durante carga de jabalina
        if (t >= tCharge && t < tThrow) {
          f.yaw = angLerp(f.yaw, aimYawFor(f), Math.min(1, 14 * dt));
          f.vel.y = mix(f.vel.y, 1.35, Math.min(1, dt * 15));
          f.vel.x *= Math.max(0, 1 - dt * 5.2);
          f.vel.z *= Math.max(0, 1 - dt * 5.2);

          if (!charged) {
            charged = true;
            const aim = resolveAimTarget(f.pos);
            aimPt = aim.gp;
            const aimDir = aimPt.clone().sub(f.pos).normalize();
            hab4AirCharge(new V3(f.pos.x, f.pos.y + 1.95, f.pos.z), col, Math.max(0.22, tThrow - t), { aimDir });
            hab4TargetMark(aimPt, col, rad, Math.max(0.24, tThrow - t + 0.14));
            sfx('an_elec_charge', f.pos);
          }
        }

        // 3) Lanzamiento de la lanza meteórica hacia abajo
        if (!thrown && t >= tThrow) {
          thrown = true;
          act._hideSpear = true;
          const aim = resolveAimTarget(f.pos);
          impactPos = aim.gp;
          launchPos = handOrigin();
          if (f.spear) f.spear.visible = false;
          f.spearOut = false;

          // Leve retroceso aéreo al lanzar con fuerza
          f.vel.y = Math.max(f.vel.y, 3.2);
          sfx('an_pierce', launchPos); sfx('an_meteor', launchPos, .8);

          spearMesh = buildSpear(1.42);
          spearMesh.position.copy(launchPos);
          const dir = impactPos.clone().sub(launchPos);
          const dist = Math.max(1.5, dir.length());
          dir.normalize();
          spearMesh.quaternion.setFromUnitVectors(new V3(0, 0, 1), dir);
          const orbMat = new THREE.MeshBasicMaterial({
            color: col,
            transparent: true,
            opacity: 0.72,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          });
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), orbMat);
          orb.position.set(0, 0, 0.78);
          orb.userData._diveOrb = true;
          spearMesh.add(orb);
          scene.add(spearMesh);

          flightT = 0;
          flightDur = clamp(dist / 36, 0.16, 0.30);
          trailAcc = 0;
        }

        // 4) Vuelo en tiempo real de la lanza meteórica y colisión contra el suelo
        if (thrown && spearMesh && !exploded) {
          flightT += dt;
          trailAcc += dt;
          const u = clamp(flightT / flightDur, 0, 1);
          const cur = launchPos.clone().lerp(impactPos, u);
          const dir = impactPos.clone().sub(launchPos).normalize();
          spearMesh.position.copy(cur);
          spearMesh.rotateZ(dt * 24);
          if (trailAcc >= 0.024) {
            trailAcc = 0;
            hab4MeteorTrail(cur, dir, col, 3.8);
          }
          // Chequeo de impacto directo en el aire contra enemigos cerca del trazado
          for (const g of enemiesOf(f)) {
            if (!g.alive) continue;
            if (chestOf(g).distanceTo(cur) <= 1.35) {
              triggerMeteorExplosion(cur);
              break;
            }
          }
          if (!exploded && u >= 1) {
            spearMesh.position.copy(impactPos);
            triggerMeteorExplosion(impactPos);
          }
        }

        // 5) Recepción y retorno de lanza a la mano
        if (!caught && t >= tCatch) {
          caught = true;
          cleanupSpear();
          animePierce(new V3(f.pos.x, f.pos.y + 1.3, f.pos.z), fwd(f.yaw), '#38e8ff', { len: 1.8, r: 0.45, dur: 0.2 });
          sfx('an_return', f.pos);
        }
      },
      onEnd() {
        finActive = false;
        stopH4FinCam();
        releaseH4Fin();
        cleanupSpear();
        if (!handedOff) {
          if (!f.onGround && (airStart || jumped)) {
            f.s4LinkUntil = Math.max(f.s4LinkUntil || 0, G.time + 0.75);
          } else if (f.onGround) {
            f.s4LinkUntil = 0;
            f.s4LinkCtx = null;
          }
        }
      }
    };
    startAction(f, act);
});
