/* Habilidad 4: Retroceso & Picado Láser (Mortal atrás propulsado por disparo al piso + Picado Aéreo con cámara + Juicio Orbital) · personaje: redbird · movimiento: rbRecoilDive */
CF.mover('rbRecoilDive', function (f, o) {
  const col = o.color || RB_COL;
  const dmg = o.dmg || 16.5;
  const airMode = !f.onGround || G.time <= (f._rbAirDiveUntil || 0);
  f._rbAirDiveUntil = 0;

  let shotBack = false, diveStarted = false, diveLanded = false, beamMesh = null, aimPt = null;
  let finActive = false, finTg = null, finT0 = 0, finPin = null, finDir = null;
  let finFocus = false, finCrush = false, finCamPos = null, finCamLook = null, beamOrbG = null;

  const disposeBeam = () => {
    if (beamMesh) { scene.remove(beamMesh); beamMesh.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); }); beamMesh = null; }
    if (beamOrbG) { scene.remove(beamOrbG); beamOrbG.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); }); beamOrbG = null; }
  };
  const stopCam = () => { if (G.camScript && G.camScript._rbH4Fin) G.camScript = null; };
  const releaseFin = () => { grabVictimRelease(f, finTg); finTg = null; };

  const startCam = () => {
    if (!f.isPlayer || G.camScript) return;
    finCamPos = camera.position.clone();
    finCamLook = chestOf(f).clone();
    G.camScript = {
      _rbH4Fin: true,
      fn(dt) {
        if (!finActive || !f.alive || !f.action) return false;
        const fk = f.action.t - finT0;
        const F0 = finDir, R0 = new V3(-F0.z, 0, F0.x);
        const focus = finPin.clone().add(new V3(0, fk < .88 ? 2.4 : .8, 0));
        const wantPos = new V3(finPin.x - F0.x * 4.8 + R0.x * 3.4, finPin.y + (fk < .88 ? 3.2 : 2.2), finPin.z - F0.z * 4.8 + R0.z * 3.4);
        finCamPos.lerp(wantPos, Math.min(1, dt * 11));
        finCamLook.lerp(focus, Math.min(1, dt * 14));
        camera.position.copy(finCamPos);
        camera.lookAt(finCamLook);
        camera.fov += ((fk >= .90 ? 74 : 56) - camera.fov) * Math.min(1, dt * 10);
        camera.updateProjectionMatrix();
        return true;
      },
      cleanup: stopCam,
    };
  };

  const syncFinActors = (fk, dt) => {
    if (!finActive || !finPin) return;
    const F0 = finDir;
    const hoverY = finPin.y + (fk < .86 ? 4.4 : fk < .94 ? 4.4 * (1 - clamp((fk - .86) / .08, 0, 1)) : 0);
    f.pos.set(finPin.x - F0.x * (fk >= .94 ? .9 : .3), hoverY, finPin.z - F0.z * (fk >= .94 ? .9 : .3));
    f.vel.set(0, 0, 0);
    f.onGround = fk >= .94;
    f.yaw = Math.atan2(F0.x, F0.z);
    if (f.model && f.model.root) {
      f.model.root.position.copy(f.pos);
      f.model.root.rotation.y = f.yaw;
      f.model.root.updateMatrixWorld(true);
    }
    if (finTg && finTg.alive && fk < 1.05) {
      finTg.pos.set(finPin.x, finPin.y + .14, finPin.z);
      finTg.yaw = f.yaw;
      finTg.vel.set(0, 0, 0);
      finTg.onGround = true;
      if (!finTg.remote) finTg.stun = Math.max(finTg.stun, 1.8);
      if (finTg.choreTrack && finTg.anim && dt > 0) {
        finTg.anim.bbR6 = true;
        finTg.anim.play(finTg.choreTrack, Math.min(1.52, fk), dt, true);
        finTg.choreTime = Math.min(1.52, fk);
        finTg.choreFrame = G.time;
      }
      if (finTg.model && finTg.model.root) {
        finTg.model.root.position.copy(finTg.pos);
        finTg.model.root.rotation.y = finTg.yaw;
        finTg.model.root.updateMatrixWorld(true);
      }
    }
  };

  const enterFinisher = (tg, pinPt, dirV, actRef) => {
    finActive = true;
    finTg = tg;
    finT0 = actRef.t;
    finPin = pinPt.clone();
    finDir = dirV.clone();
    actRef.bbClip = 'habilidad_4_finisher';
    actRef.bbStart = actRef.t;
    actRef.dur = actRef.t + 1.52;
    actRef.noControl = true;
    actRef.lockYaw = true;
    actRef.armor = true;
    f.iframes = Math.max(f.iframes, 1.65);
    actRef.postPose = (_a, _t, dt2) => { if (finActive) syncFinActors(Math.max(0, _t - finT0), dt2); };
    grabVictimStart(f, tg, 'habilidad_4_finisher_victima', 2.6);
    startCam();
    popText(chestOf(tg), '¡JUICIO ORBITAL!', '#ff2d55', 26);
  };

  const resolveAim = () => {
    const F = fwd(f.yaw);
    const camP = f.isPlayer ? cam?.pitch : (typeof f._netPitch === 'number' ? f._netPitch : .35);
    const pNorm = clamp(-((camP || .35)), -.25, 1.1);
    const dist = clamp(5.5 + Math.cos(pNorm) * 6.5, 4.0, 13.0);
    const tg = findTarget(f, 16);
    if (tg) {
      const p = clampArena(tg.pos.clone(), .9);
      return new V3(p.x, groundAt(p.x, p.z, tg.pos.y + .6), p.z);
    }
    const p = clampArena(new V3(f.pos.x + F.x * dist, f.pos.y, f.pos.z + F.z * dist), .9);
    return new V3(p.x, groundAt(p.x, p.z, f.pos.y + .6), p.z);
  };

  if (airMode) {
    const diveAct = {
      name: 'rbRecoilDive',
      bbClip: 'habilidad_4_picado',
      bbStart: 0,
      dur: 1.06,
      aim: true,
      eyes: true,
      noControl: true,
      lockYaw: true,
      onNet(ev) {
        if (!ev || ev.m !== 'rb4f' || finActive) return;
        const tg = fighterByNetId(ev.v);
        if (tg && tg.alive) enterFinisher(tg, new V3(+ev.px || tg.pos.x, +ev.py || tg.pos.y, +ev.pz || tg.pos.z), new V3(+ev.dx || 0, 0, +ev.dz || 1).normalize(), diveAct);
      },
      start: () => {
        if (!f.remote) { f.vel.y = Math.max(f.vel.y, 4.5); f.vel.x *= .3; f.vel.z *= .3; }
        rbPlayOpticSfx('charge', f.pos, .95);
        animeEyeGlint(rbVisorOrigin(f), col, .24);
      },
      tick: (a, t, dt) => {
        if (finActive) {
          const fk = t - finT0;
          if (!finFocus && fk >= .44) {
            finFocus = true;
            const vis = rbVisorOrigin(f), endP = finPin.clone();
            beamOrbG = new THREE.Group();
            const o1 = new THREE.Mesh(new THREE.CylinderGeometry(.55, .28, 1, 10), glowMat(col, .65));
            const c1 = new THREE.Mesh(new THREE.CylinderGeometry(.22, .12, 1, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
            beamOrbG.add(o1, c1);
            scene.add(beamOrbG);
            warnCircle(endP, 3.6, col, .45);
            rbPlayOpticSfx('beam', f.pos, 1.0);
          }
          if (beamOrbG && fk < .92) {
            const vis = rbVisorOrigin(f), dy = Math.max(.5, vis.y - finPin.y);
            beamOrbG.position.set(finPin.x, finPin.y + dy * .5, finPin.z);
            beamOrbG.scale.set(1 + Math.sin(fk * 45) * .12, dy, 1 + Math.sin(fk * 45) * .12);
          } else if (beamOrbG) beamOrbG.visible = false;

          if (!finCrush && fk >= .92) {
            finCrush = true;
            disposeBeam();
            const tgSnap = finTg;
            releaseFin();
            rbScorchCrater(finPin, col, 5.2);
            lightColumn(finPin, col, 32, { r: 3.2, dur: .72 });
            if (typeof VFX3D !== 'undefined') VFX3D.awakenBurst3D(finPin, col, { scale: 1.35, dur: .82 });
            animeImpactSequence(col);
            rbPlayOpticSfx('cannon', finPin, 1.0);
            if (tgSnap && tgSnap.alive) {
              applyHit(f, tgSnap, { dmg: 26, kb: 28, up: 13, ragdoll: 2.3, guardBreak: true, noRC: true, otg: true, dir: finDir, color: col, hitstop: .12, shake: .68, sound: 'm1_4' });
            }
            if (f.isPlayer) { impactFrame(col, .12); screenFlash(.24); camWarp(.90, 1); G.slowT = Math.max(G.slowT || 0, .24); }
          }
          return;
        }

        if (t < .26) {
          f.yaw = angLerp(f.yaw, aimYawFor(f), Math.min(1, dt * 14));
          if (!f.remote) f.vel.y = 1.8;
          aimPt = resolveAim();
          return;
        }
        if (!diveStarted) {
          diveStarted = true;
          aimPt = aimPt || resolveAim();
          const dirV = aimPt.clone().sub(f.pos);
          const distH = Math.hypot(dirV.x, dirV.z) || 1;
          if (!f.remote) f.vel.set((dirV.x / distH) * 20, -28, (dirV.z / distH) * 20);
          beamMesh = new THREE.Group();
          const outM = new THREE.Mesh(new THREE.BoxGeometry(.85, .85, 22), glowMat(col, .6));
          const inM = new THREE.Mesh(new THREE.BoxGeometry(.38, .38, 22), new THREE.MeshBasicMaterial({ color: 0xffffff }));
          outM.position.z = inM.position.z = 11; beamMesh.add(outM, inM); scene.add(beamMesh);
          rbPlayOpticSfx('beam', f.pos, 1.0);
        }

        if (!diveLanded) {
          const orig = rbVisorOrigin(f);
          if (beamMesh) {
            beamMesh.position.copy(orig);
            beamMesh.lookAt(aimPt || new V3(f.pos.x, groundAt(f.pos.x, f.pos.z), f.pos.z));
          }
          if (Math.random() < dt * 20) ghost(f, col, .30, .14);
          const gY = groundAt(f.pos.x, f.pos.z, f.pos.y + .6);
          if (f.onGround || f.pos.y <= gY + .35 || t >= .64) {
            diveLanded = true;
            if (beamMesh) beamMesh.visible = false;
            f.pos.y = gY; f.vel.set(0, 0, 0); f.onGround = true;
            const gp = new V3(f.pos.x, gY, f.pos.z);
            rbScorchCrater(gp, col, 4.6);
            if (typeof VFX3D !== 'undefined') VFX3D.awakenBurst3D(gp, col, { scale: 1.15, dur: .65 });
            animeSlam(gp, col, { r: 4.5, shards: 10, needles: 16, fins: 10 });
            rbPlayOpticSfx('cannon', gp, 1.0);
            if (typeof worldDamage === 'function') worldDamage(gp, 4.4, 1.2, dmg, f.destPow || 1);

            if (!f.remote) {
              const foes = [];
              for (const g of enemiesOf(f)) {
                if (!g.alive || g.iframes > 0) continue;
                const d = Math.hypot(g.pos.x - gp.x, g.pos.z - gp.z);
                if (d <= 4.5 + (g.hitR || 0) && Math.abs(g.pos.y - gp.y) <= 3.2) foes.push({ g, d });
              }
              foes.sort((x, y) => x.d - y.d);
              const finCand = foes.find(v => !v.g.isBoss && v.g.hp <= 19.0 && !v.g.blocking)?.g || null;
              if (finCand) {
                if (finCand.ragdoll > 0) finCand.ragdoll = 0;
                const pinRaw = clampArena(finCand.pos.clone(), .9);
                const pinPt = new V3(pinRaw.x, groundAt(pinRaw.x, pinRaw.z, gp.y + .6), pinRaw.z);
                const stDmg = Math.max(.15, Math.min(3.5, finCand.hp * .35));
                const res = applyHit(f, finCand, { dmg: stDmg, kb: 0, up: 0, guardBreak: true, otg: true, stun: 2.6, dir: fwd(f.yaw), color: col, hitstop: .06, shake: .32 });
                if (res === true && finCand.alive) {
                  for (const { g } of foes) {
                    if (g !== finCand) applyHit(f, g, { dmg, kb: 16, up: 9.5, ragdoll: 1.3, guardBreak: true, otg: true, dir: new V3(g.pos.x - gp.x, 0, g.pos.z - gp.z), color: col });
                  }
                  const F0 = fwd(f.yaw);
                  enterFinisher(finCand, pinPt, F0, diveAct);
                  sendActionNet(f, { m: 'rb4f', v: netFighterId(finCand), px: r2(pinPt.x), py: r2(pinPt.y), pz: r2(pinPt.z), dx: r2(F0.x), dz: r2(F0.z) });
                  return;
                }
              }
              for (const { g } of foes) {
                const dirK = new V3(g.pos.x - gp.x, 0, g.pos.z - gp.z);
                if (dirK.lengthSq() < .01) dirK.copy(fwd(f.yaw));
                applyHit(f, g, { dmg, kb: 17, up: 10, ragdoll: 1.35, guardBreak: true, otg: true, dir: dirK, color: col, hitstop: .09, shake: .45, sound: 'm1_4' });
              }
            }
          }
        }
      },
      onEnd: () => {
        finActive = false;
        stopCam();
        releaseFin();
        disposeBeam();
      },
    };
    startAction(f, diveAct);
    return;
  }

  // Variante Terrestre: Voltereta Atrás Propulsada por Disparo al Piso (1.10s)
  startAction(f, {
    name: 'rbRecoilDive',
    bbClip: 'habilidad_4_retroceso',
    bbStart: 0,
    dur: 1.10,
    aim: true,
    eyes: true,
    noControl: true,
    lockYaw: true,
    start: () => {
      rbPlayOpticSfx('charge', f.pos, .85);
      animeEyeGlint(rbVisorOrigin(f), col, .20);
    },
    tick: (a, t) => {
      const F = fwd(f.yaw);
      if (!shotBack && t >= .16) {
        shotBack = true;
        const orig = rbVisorOrigin(f);
        const gp = new V3(f.pos.x + F.x * 1.4, groundAt(f.pos.x + F.x * 1.4, f.pos.z + F.z * 1.4, f.pos.y + .6), f.pos.z + F.z * 1.4);
        rbOpticLaser(orig, gp, .38, col, .28);
        rbScorchCrater(gp, col, 3.2);
        rbPlayOpticSfx('cannon', gp, .95);
        if (!f.remote) {
          explode(f, new V3(gp.x, gp.y + .6, gp.z), 3.4, { dmg: dmg * .55, kb: 14, up: 10.5, ragdoll: 1.0, guardBreak: true, otg: true, color: col, hitstop: .07, shake: .38, sound: 'm1_4' });
          f.vel.set(-F.x * 8.5, 16.5, -F.z * 8.5);
          f.onGround = false;
          f.iframes = Math.max(f.iframes, .36);
          f._rbAirDiveUntil = G.time + 1.25;
        }
      }
      if (t >= .18 && t <= .82 && Math.random() < .35) ghost(f, col, .26, .14);
    },
  });
});
