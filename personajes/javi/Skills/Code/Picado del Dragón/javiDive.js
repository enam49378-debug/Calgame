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
      // Sin enemigo al frente: apunta según pitch de cámara o 9.5 bloques delante
      const lookPitch = cam && typeof cam.pitch === 'number' ? clamp(-cam.pitch, -0.2, 1.15) : 0.52;
      const dist = clamp(6.0 + Math.cos(lookPitch) * 6.5, 4.5, 13.5);
      const p = clampArena(new V3(fromPos.x + F.x * dist, fromPos.y, fromPos.z + F.z * dist), 0.9);
      return { gp: new V3(p.x, groundAt(p.x, p.z, fromPos.y + 0.5), p.z), direct: null };
    };

    const triggerMeteorExplosion = (gp) => {
      if (exploded) return;
      exploded = true;
      const hitCenter = new V3(gp.x, gp.y, gp.z);
      hab4MeteorExplosion(hitCenter, col, rad);
      sfx('an_explosion', hitCenter); sfx('an_debris', hitCenter, 1.0);
      sfx('an_hit_heavy', hitCenter);
      shakeFrom(hitCenter, 0.64);
      if (typeof worldDamage === 'function') worldDamage(hitCenter, rad, 1, dmg, f.destPow || 1);

      for (const g of enemiesOf(f)) {
        if (!g.alive) continue;
        const c = chestOf(g);
        const horizDist = Math.hypot(c.x - hitCenter.x, c.z - hitCenter.z);
        const vertDist = Math.abs(c.y - hitCenter.y);
        if (horizDist <= rad + 0.65 && vertDist <= rad + 2.2) {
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
            if (G) G.slowT = Math.max(G.slowT || 0, 0.28);
          }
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
