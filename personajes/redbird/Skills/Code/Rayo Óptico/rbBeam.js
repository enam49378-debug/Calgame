/* Habilidad 1: Rayo Óptico (Cíclope) · personaje: redbird · movimiento: rbBeam
   Mantiene la esencia clásica de Cíclope tocándose el visor con un rayo carmesí continuo que empuja,
   con puntería por cámara/yaw, quemaduras de suelo con losas cúbicas y Variante de Muerte "Vaporización Carmesí". */
CF.mover('rbBeam', function (f, o) {
  const col = o.color || RB_COL;
  const len = o.len || 24;
  const w = o.width || .52;
  const dmg = o.dmg || 2.1;
  const chargeT = .27;
  const fireEnd = 1.08;
  const dur = 1.36;

  let grp = null, outerM = null, coreM = null, acc = 0, shotStarted = false;
  let finActive = false, finTg = null, finT0 = 0, finDir = null, finOrigin = null;
  let finBurstDone = false, finCamPos = null, finCamLook = null;

  const disposeBeam = () => {
    if (!grp) return;
    scene.remove(grp);
    grp.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); });
    grp = outerM = coreM = null;
  };
  const stopCam = () => { if (G.camScript && G.camScript._rbH1Fin) G.camScript = null; };
  const releaseFin = () => { grabVictimRelease(f, finTg); finTg = null; };

  const startCam = () => {
    if (!f.isPlayer || G.camScript) return;
    finCamPos = camera.position.clone();
    finCamLook = chestOf(f).clone();
    G.camScript = {
      _rbH1Fin: true,
      fn(dt) {
        if (!finActive || !f.alive || !f.action) return false;
        const fk = f.action.t - finT0;
        const F0 = finDir, R0 = new V3(-F0.z, 0, F0.x);
        const focus = finTg && finTg.alive ? chestOf(finTg).clone().lerp(chestOf(f), .35) : chestOf(f).clone().addScaledVector(F0, 3);
        const side = fk < .95 ? 2.4 : 3.2, back = fk < .95 ? 2.8 : 4.6, up = fk < .95 ? 1.55 : 2.1;
        const wantPos = new V3(f.pos.x - F0.x * back + R0.x * side, f.pos.y + up, f.pos.z - F0.z * back + R0.z * side);
        finCamPos.lerp(wantPos, Math.min(1, dt * 11));
        finCamLook.lerp(focus, Math.min(1, dt * 14));
        camera.position.copy(finCamPos);
        camera.lookAt(finCamLook);
        camera.fov += ((fk >= .95 ? 68 : 54) - camera.fov) * Math.min(1, dt * 10);
        camera.updateProjectionMatrix();
        return true;
      },
      cleanup: stopCam,
    };
  };

  const syncFinVictim = (fk, dt) => {
    if (!finTg || !finTg.alive || fk >= 1.08) return;
    const F0 = finDir;
    const pushDist = 2.6 + clamp(fk / 1.06, 0, 1) * 3.8;
    const vx = finOrigin.x + F0.x * pushDist, vz = finOrigin.z + F0.z * pushDist;
    const gy = groundAt(vx, vz, finOrigin.y + .6);
    finTg.pos.set(vx, gy + .12 * Math.sin(fk * 18), vz);
    finTg.yaw = Math.atan2(-F0.x, -F0.z);
    finTg.vel.set(0, 0, 0);
    if (!finTg.remote) finTg.stun = Math.max(finTg.stun, 1.8);
    if (finTg.choreTrack && finTg.anim && dt > 0) {
      finTg.anim.bbR6 = true;
      finTg.anim.play(finTg.choreTrack, Math.min(1.50, fk), dt, true);
      finTg.choreTime = Math.min(1.50, fk);
      finTg.choreFrame = G.time;
    }
    if (finTg.model && finTg.model.root) {
      finTg.model.root.position.copy(finTg.pos);
      finTg.model.root.rotation.y = finTg.yaw;
      finTg.model.root.updateMatrixWorld(true);
    }
  };

  const enterFinisher = (tg, dirV) => {
    finActive = true;
    finTg = tg;
    finT0 = act.t;
    finDir = dirV.clone();
    finOrigin = f.pos.clone();
    act.bbClip = 'habilidad_1_finisher';
    act.bbStart = act.t;
    act.dur = act.t + 1.50;
    act.noControl = true;
    act.lockYaw = true;
    act.armor = true;
    f.iframes = Math.max(f.iframes, 1.6);
    act.postPose = (_a, _t, dt2) => { if (finActive) syncFinVictim(Math.max(0, _t - finT0), dt2); };
    grabVictimStart(f, tg, 'habilidad_1_finisher_victima', 2.2);
    startCam();
    popText(chestOf(tg), '¡VAPORIZACIÓN!', '#ff5a7a', 24);
  };

  const getPitch = () => {
    const raw = f.isPlayer ? cam?.pitch : (typeof f._netPitch === 'number' ? f._netPitch : .08);
    return clamp((raw || .08) - .06, -.55, .65);
  };

  const act = {
    name: 'rbBeam',
    bbClip: 'habilidad_1_rayo',
    bbStart: 0,
    dur,
    aim: true,
    eyes: true,
    speedMul: .14,
    onNet(ev) {
      if (!ev || ev.m !== 'rb1f' || finActive) return;
      const tg = fighterByNetId(ev.v);
      if (tg && tg.alive) enterFinisher(tg, new V3(+ev.dx || 0, 0, +ev.dz || 1).normalize());
    },
    start: () => {
      rbPlayOpticSfx('charge', f.pos, .95);
      animeEyeGlint(rbVisorOrigin(f), col, .28);
    },
    tick: (a, t, dt) => {
      if (finActive) {
        const fk = t - finT0;
        f.vel.set(0, 0, 0);
        const orig = rbVisorOrigin(f), F = finDir;
        if (!grp) {
          grp = new THREE.Group();
          outerM = new THREE.Mesh(new THREE.BoxGeometry(w * 3.4, w * 3.4, 34), glowMat(col, .65));
          coreM = new THREE.Mesh(new THREE.BoxGeometry(w * 1.5, w * 1.5, 34), new THREE.MeshBasicMaterial({ color: 0xffffff }));
          outerM.position.z = coreM.position.z = 17; grp.add(outerM, coreM); scene.add(grp);
        }
        if (fk < 1.10) {
          grp.visible = true;
          grp.position.copy(orig);
          grp.rotation.set(0, f.yaw, 0);
          const sc = fk >= .95 ? 1.75 : 1.15 + Math.sin(fk * 52) * .18;
          grp.scale.set(sc, sc, 1);
          if (finTg && Math.random() < dt * 26) {
            const vc = chestOf(finTg);
            animeHitFlare(vc, F, col, { size: 1.5, dur: .14 });
            emit(vc.x, vc.y, vc.z, rand(-5, 5), rand(1, 6), rand(-5, 5), col, .22, .32, .4);
          }
        } else grp.visible = false;

        if (!finBurstDone && fk >= 1.06) {
          finBurstDone = true;
          const tgSnap = finTg;
          releaseFin();
          if (tgSnap && tgSnap.alive) {
            const gc = chestOf(tgSnap);
            rbScorchCrater(tgSnap.pos, col, 4.2);
            if (typeof VFX3D !== 'undefined') {
              VFX3D.sonicCone3D(orig, F, col, { scale: 1.9, dur: .46 });
              VFX3D.awakenBurst3D(gc, col, { scale: 1.15, dur: .75 });
            }
            animeImpactSequence(col);
            applyHit(f, tgSnap, { dmg: 22, kb: 42, up: 11.5, ragdoll: 2.2, guardBreak: true, noRC: true, otg: true, dir: F, color: col, hitstop: .10, shake: .62, sound: 'm1_4' });
            popText(gc, '¡RAYO CARMESÍ FINAL!', '#ff5a7a', 28);
            rbPlayOpticSfx('cannon', gc, 1.0);
            if (f.isPlayer) { impactFrame(col, .11); screenFlash(.20); camWarp(.82, 1); G.slowT = Math.max(G.slowT || 0, .24); }
          }
        }
        return;
      }

      const origin = rbVisorOrigin(f);
      if (t < chargeT) {
        f.yaw = angLerp(f.yaw, aimYawFor(f), Math.min(1, dt * 16));
        const an = rand(0, TAU);
        emit(origin.x + Math.cos(an) * .9, origin.y + rand(-.4, .4), origin.z + Math.sin(an) * .9, -Math.cos(an) * 5.5, rand(-1.5, 1.5), -Math.sin(an) * 5.5, col, .15, .18, 0, 0);
        return;
      }
      if (t > fireEnd) {
        if (grp) grp.visible = false;
        f.vel.x *= .8; f.vel.z *= .8;
        return;
      }

      f.yaw = angLerp(f.yaw, aimYawFor(f), Math.min(1, dt * 8.5));
      const pitch = getPitch();
      const Fh = fwd(f.yaw), cp = Math.cos(pitch), sp = -Math.sin(pitch);
      const beamDir = new V3(Fh.x * cp, sp, Fh.z * cp).normalize();
      if (!shotStarted) {
        shotStarted = true;
        grp = new THREE.Group();
        outerM = new THREE.Mesh(new THREE.BoxGeometry(w * 2.1, w * 2.1, len), glowMat(col, .58));
        coreM = new THREE.Mesh(new THREE.BoxGeometry(w * .92, w * .92, len), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        outerM.position.z = coreM.position.z = len * .5;
        grp.add(outerM, coreM);
        scene.add(grp);
        ringAt(origin, col, 2.4, .34, 'face', f.yaw);
        if (typeof VFX3D !== 'undefined') VFX3D.sonicCone3D(origin, beamDir, col, { scale: 1.15, dur: .32 });
        rbPlayOpticSfx('beam', f.pos, .95);
      }

      grp.visible = true;
      grp.position.copy(origin);
      grp.lookAt(origin.clone().add(beamDir));
      const pul = 1 + Math.sin(t * 54) * .14;
      outerM.scale.set(pul, pul, 1);

      const end = origin.clone().addScaledVector(beamDir, len);
      // Si toca el piso, quema el suelo con escombros y chispas
      if (beamDir.y < -.08) {
        const hitT = clamp((groundAt(origin.x + beamDir.x * 8, origin.z + beamDir.z * 8) - origin.y) / beamDir.y, .8, len);
        const gp = origin.clone().addScaledVector(beamDir, hitT);
        if (Math.random() < dt * 20) {
          emit(gp.x, gp.y + .15, gp.z, rand(-5, 5), rand(2, 7), rand(-5, 5), col, .24, .34, .5);
          if (Math.random() < .18) crackDecal(new V3(gp.x, gp.y + .02, gp.z), 1.8);
        }
      } else if (Math.random() < dt * 18) {
        emit(end.x, end.y, end.z, rand(-6, 6), rand(0, 5), rand(-6, 6), col, .25, .28, .4);
      }
      if (involvesPlayerNear(f)) G.shake = Math.max(G.shake, .14);

      acc += dt;
      while (acc >= .10) {
        acc -= .10;
        if (!f.remote) {
          for (const g of enemiesOf(f)) {
            if (!g.alive || g.iframes > 0) continue;
            const c = chestOf(g);
            if (segDist(c, origin, end) < w + .75 && (c.x - origin.x) * beamDir.x + (c.y - origin.y) * beamDir.y + (c.z - origin.z) * beamDir.z > -.4) {
              if (!g.isBoss && g.hp <= 15.0 && !g.blocking) {
                if (g.ragdoll > 0) g.ragdoll = 0;
                const res = applyHit(f, g, { dmg: Math.max(.15, Math.min(1.5, g.hp * .3)), stun: 1.8, kb: 0, up: 0, guardBreak: true, otg: true, dir: Fh, color: col, hitstop: .04, shake: .22 });
                if (res === true && g.alive) {
                  enterFinisher(g, Fh);
                  sendActionNet(f, { m: 'rb1f', v: netFighterId(g), dx: r2(Fh.x), dz: r2(Fh.z) });
                  return;
                }
              }
              applyHit(f, g, { dmg, stun: .38, kb: 4.8, up: 1.1, dir: Fh, guardBreak: !!o.gb, color: col, hitstop: 0, shake: .16 });
            }
          }
          if (typeof worldDamage === 'function') worldDamage(origin.clone().addScaledVector(Fh, 5), 2.5, .4, 4, .4);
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
  startAction(f, act);
});
