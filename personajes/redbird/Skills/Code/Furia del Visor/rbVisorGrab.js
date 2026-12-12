/* Habilidad 3: Furia del Visor · personaje: redbird · movimiento: rbVisorGrab
   Embestida que agarra al rival, gancho y patada (cada golpe lo quema) y cierra con el "Tajo Visor":
   el rayo barre en abanico de lado a lado a la altura del pecho y pega a todos los que estén delante.
   Variante de muerte "Ejecución": lo clava al piso y el rayo lo corta en dos por la cintura. */
CF.mover('rbVisorGrab', function (f, o) {
  const col = o.color || RB_COL;
  const dmg = o.dmg || 16;

  let grabTg = null, grabReleased = false, comboT0 = 0;
  let cHook = false, cKick = false, cHop = false, cVisor = false, cBlast = false;
  let finActive = false, finT0 = 0, finOrigin = null, finDir = null;
  let finPin = false, finGlint = false, finPillar = false;
  let finCamPos = null, finCamLook = null;

  const stopCam = () => { if (G.camScript && G.camScript._rbH3Fin) G.camScript = null; };
  const releaseTarget = () => {
    grabReleased = true;
    grabVictimRelease(f, grabTg);
  };

  const startCam = () => {
    if (!f.isPlayer || G.camScript) return;
    finCamPos = camera.position.clone();
    finCamLook = chestOf(f).clone();
    G.camScript = {
      _rbH3Fin: true,
      fn(dt) {
        if (!finActive || !f.alive || !f.action) return false;
        const fk = f.action.t - finT0;
        const F0 = finDir, R0 = new V3(-F0.z, 0, F0.x);
        const focus = grabTg && grabTg.alive ? grabTg.pos.clone().add(new V3(0, .55, 0)) : f.pos.clone().addScaledVector(F0, 1.1);
        const side = fk < .86 ? 2.5 : 3.6, back = fk < .86 ? 1.8 : 3.2, up = fk < .86 ? 2.1 : 3.0;
        const wantPos = new V3(focus.x - F0.x * back + R0.x * side, focus.y + up, focus.z - F0.z * back + R0.z * side);
        finCamPos.lerp(wantPos, Math.min(1, dt * 11));
        finCamLook.lerp(focus, Math.min(1, dt * 14));
        camera.position.copy(finCamPos);
        camera.lookAt(finCamLook);
        camera.fov += ((fk >= .88 ? 72 : 52) - camera.fov) * Math.min(1, dt * 10);
        camera.updateProjectionMatrix();
        return true;
      },
      cleanup: stopCam,
    };
  };

  const alignComboVictim = (k, dt) => {
    if (!grabTg || grabReleased || !grabTg.alive) return;
    const F0 = fwd(f.yaw);
    let dist = 1.35, dy = 0;
    if (k < .60) {
      dist = 1.35;
    } else if (k < 1.14) {
      const u = clamp((k - .60) / .35, 0, 1);
      dist = 1.55 + u * 2.15;
      dy = Math.sin(clamp((k - .60) / .54, 0, 1) * Math.PI) * 1.15;
    } else {
      return;
    }
    const vx = f.pos.x + F0.x * dist, vz = f.pos.z + F0.z * dist;
    const gy = groundAt(vx, vz, f.pos.y + .6);
    grabTg.pos.set(vx, gy + dy, vz);
    grabTg.yaw = f.yaw + Math.PI;
    grabTg.vel.set(0, 0, 0);
    grabTg.onGround = dy <= .05;
    if (!grabTg.remote) grabTg.stun = Math.max(grabTg.stun, 1.8);
    if (grabTg.choreTrack && grabTg.anim && dt > 0) {
      grabTg.anim.bbR6 = true;
      grabTg.anim.play(grabTg.choreTrack, Math.min(1.92, k), dt, true);
      grabTg.choreTime = Math.min(1.92, k);
      grabTg.choreFrame = G.time;
    }
    if (grabTg.model && grabTg.model.root) {
      grabTg.model.root.position.copy(grabTg.pos);
      grabTg.model.root.rotation.y = grabTg.yaw;
      grabTg.model.root.updateMatrixWorld(true);
    }
  };

  const syncFinVictim = (fk, dt) => {
    if (!grabTg || !grabTg.alive) return;
    const F0 = finDir;
    const pinPos = finOrigin.clone().addScaledVector(F0, 1.05);
    const py = groundAt(pinPos.x, pinPos.z, finOrigin.y + .6);
    f.pos.set(finOrigin.x, py, finOrigin.z);
    f.yaw = Math.atan2(F0.x, F0.z);
    f.vel.set(0, 0, 0);
    if (f.model && f.model.root) {
      f.model.root.position.copy(f.pos);
      f.model.root.rotation.y = f.yaw;
      f.model.root.updateMatrixWorld(true);
    }
    if (fk < 1.30) {
      grabTg.pos.set(pinPos.x, py + .14, pinPos.z);
      grabTg.yaw = f.yaw;
      grabTg.vel.set(0, 0, 0);
      grabTg.onGround = true;
      if (!grabTg.remote) grabTg.stun = Math.max(grabTg.stun, 1.8);
      if (grabTg.choreTrack && grabTg.anim && dt > 0) {
        grabTg.anim.bbR6 = true;
        grabTg.anim.play(grabTg.choreTrack, Math.min(1.62, fk), dt, true);
        grabTg.choreTime = Math.min(1.62, fk);
        grabTg.choreFrame = G.time;
      }
      if (grabTg.model && grabTg.model.root) {
        grabTg.model.root.position.copy(grabTg.pos);
        grabTg.model.root.rotation.y = grabTg.yaw;
        grabTg.model.root.updateMatrixWorld(true);
      }
    }
  };

  const enterCombo = (tg, yawAim) => {
    grabTg = tg; grabReleased = false; comboT0 = act.t;
    if (isFinite(yawAim)) f.yaw = yawAim;
    act.bbClip = 'habilidad_3_furia_combo';
    act.bbStart = act.t;
    act.dur = act.t + 1.92;
    act.armor = true;
    act.lockYaw = true;
    act.ghost = false;
    f.vel.set(0, 0, 0);
    f.iframes = Math.max(f.iframes, 1.2);
    act.postPose = (_a, _t, dt2) => { if (!finActive && grabTg) alignComboVictim(Math.max(0, _t - comboT0), dt2); };
    grabVictimStart(f, tg, 'habilidad_3_furia_combo_victima', 2.5);
    sfx('an_grab', f.pos);
  };

  const enterFinisher = (tg, originPt, dirV) => {
    finActive = true; grabTg = tg; grabReleased = false; finT0 = act.t;
    finOrigin = originPt.clone(); finDir = dirV.clone();
    act.bbClip = 'habilidad_3_finisher';
    act.bbStart = act.t;
    act.dur = act.t + 1.62;
    act.armor = true;
    act.lockYaw = true;
    act.ghost = false;
    f.vel.set(0, 0, 0);
    f.iframes = Math.max(f.iframes, 1.7);
    act.postPose = (_a, _t, dt2) => { if (finActive) syncFinVictim(Math.max(0, _t - finT0), dt2); };
    grabVictimStart(f, tg, 'habilidad_3_finisher_victima', 2.6);
    startCam();
    sfx('an_grab', f.pos);
  };

  const act = {
    name: 'rbVisorGrab',
    bbClip: 'habilidad_3_furia',
    bbStart: 0,
    dur: .68,
    aim: true,
    eyes: true,
    noControl: true,
    lockYaw: true,
    ghost: true,
    onNet(ev) {
      if (!ev) return;
      const tg = fighterByNetId(ev.v);
      if (!tg || !tg.alive) return;
      if (ev.m === 'rb3c' && !grabTg && !finActive) {
        enterCombo(tg, +ev.yw);
      } else if (ev.m === 'rb3f' && !finActive) {
        enterFinisher(tg, new V3(+ev.ox || f.pos.x, +ev.oy || f.pos.y, +ev.oz || f.pos.z), new V3(+ev.dx || 0, 0, +ev.dz || 1).normalize());
      }
    },
    start: () => {
      sfx('an_swing_heavy', f.pos, .8);
      animeEyeGlint(rbVisorOrigin(f), col, .20);
    },
    tick: (a, t, dt) => {
      if (finActive) {
        const fk = t - finT0;
        const F0 = finDir;
        if (!finPin && fk >= .24) {
          finPin = true;
          const pFloor = finOrigin.clone().addScaledVector(F0, 1.05);
          rbScorchCrater(pFloor, col, 2.4);
          sfx('an_body_fall', pFloor, 1.0);
          sfx('an_hit_heavy', pFloor, .85);
          if (grabTg && grabTg.alive) applyHit(f, grabTg, { dmg: .15, kb: 0, up: 0, stun: 2.2, otg: true, dir: F0, color: col, hitstop: .04, shake: .25 });
        }
        if (!finGlint && fk >= .52) {
          finGlint = true;
          animeEyeGlint(rbVisorOrigin(f), '#ffffff', .28);
          rbPlayOpticSfx('charge', f.pos, 1.0);
        }
        if (!finPillar && fk >= .90) {
          finPillar = true;
          const tgSnap = grabTg;
          releaseTarget();
          const pImp = finOrigin.clone().addScaledVector(F0, 1.05);
          pImp.y = groundAt(pImp.x, pImp.z, finOrigin.y + .6);
          const vis = rbVisorOrigin(f);
          rbOpticLaser(vis, pImp, .58, col, .42);
          rbOpticLaser(vis, pImp, .24, '#ffffff', .42);
          { const R0 = new V3(-F0.z, 0, F0.x); rbOpticLaser(pImp.clone().addScaledVector(R0, -1.6).setY(pImp.y + .2), pImp.clone().addScaledVector(R0, 1.6).setY(pImp.y + .2), .4, '#ffffff', .3); }   // tajo que cruza la cintura
          lightColumn(pImp, col, 28, { r: 2.6, dur: .65 });
          rbScorchCrater(pImp, col, 4.6);
          if (typeof VFX3D !== 'undefined') VFX3D.awakenBurst3D(pImp, col, { scale: 1.25, dur: .78 });
          rbImpacto(tgSnap && tgSnap.pos ? chestOf(tgSnap) : f.pos.clone().add(new V3(0, 1, 0)));
          rbPlayOpticSfx('cannon', pImp, 1.0);
          if (tgSnap && tgSnap.alive) {
            rbCorteMitad(tgSnap, F0, col, { pie: false });
            applyHit(f, tgSnap, { dmg: Math.max(25, tgSnap.hp * 3), kb: 0, up: 0, ragdoll: 0, guardBreak: true, noRC: true, otg: true, dir: F0, color: col, hitstop: .12, shake: .65, sound: 'm1_4' });
          }
          if (f.isPlayer) { impactFrame(col, .12); screenFlash(.22); camWarp(.88, 1); G.slowT = Math.max(G.slowT || 0, .24); }
        }
        return;
      }

      if (grabTg) {
        const k = t - comboT0;
        const F0 = fwd(f.yaw);
        if (!cHook && k >= .32) {
          cHook = true;
          sfx('an_hit_mid', f.pos, .95);
          if (grabTg.alive) {
            rbGolpe(chestOf(grabTg));
            if (!f.remote) {
              const safeD = !grabTg.isBoss && grabTg.hp <= 15 ? Math.max(.15, Math.min(2.5, grabTg.hp * .25)) : dmg * .22;
              applyHit(f, grabTg, { dmg: safeD, stun: 2.0, kb: 0, up: 0, otg: true, dir: F0, color: col, hitstop: .045, shake: .24, sound: 'm1_2' });
              rbQuemar(grabTg, 1);
            }
          }
        }
        if (!cKick && k >= .60) {
          cKick = true;
          sfx('an_hit_heavy', f.pos, .95);
          if (grabTg.alive) {
            rbGolpe(chestOf(grabTg), true);
            if (!f.remote) {
              const safeD = !grabTg.isBoss && grabTg.hp <= 15 ? Math.max(.15, Math.min(2.5, grabTg.hp * .25)) : dmg * .24;
              applyHit(f, grabTg, { dmg: safeD, stun: 2.0, kb: 0, up: 0, otg: true, dir: F0, color: col, hitstop: .05, shake: .28, sound: 'm1_3' });
              rbQuemar(grabTg, 1);
            }
          }
        }
        if (!cHop && k >= .78) {
          cHop = true;
          if (!f.remote) { f.vel.x = -F0.x * 6.5; f.vel.z = -F0.z * 6.5; }
          sfx('dash_back', f.pos, .85);
        }
        if (k >= .95 && k < 1.14) { f.vel.x *= .6; f.vel.z *= .6; }
        if (!cVisor && k >= 1.00) {
          cVisor = true;
          animeEyeGlint(rbVisorOrigin(f), '#ffffff', .26);
          rbPlayOpticSfx('charge', f.pos, .95);
        }
        if (!cBlast && k >= 1.14) {
          cBlast = true;
          f.vel.set(0, 0, 0);
          const tgSnap = grabTg;
          releaseTarget();
          const vis = rbVisorOrigin(f);
          const tgtPt = tgSnap && tgSnap.alive ? chestOf(tgSnap) : front(f, 3.6, 1.3);
          // Tajo Visor: el rayo barre en abanico (de derecha a izquierda) a la altura del pecho
          const R0 = new V3(-F0.z, 0, F0.x), alto = vis.y - .25;
          for (let i = 0; i <= 8; i++) {
            const an = (-1 + i / 4) * 1.05, dirA = F0.clone().multiplyScalar(Math.cos(an)).addScaledVector(R0, Math.sin(an));
            const pA = new V3(f.pos.x + dirA.x * 6.5, alto, f.pos.z + dirA.z * 6.5);
            later(i * .022, () => { rbOpticLaser(rbVisorOrigin(f), pA, i === 4 ? .5 : .3, col, .2); if (i % 2 === 0) emit(pA.x, pA.y, pA.z, rand(-3, 3), rand(1, 4), rand(-3, 3), '#ff6a2a', .2, .3, .4); });
          }
          later(.1, () => rbOpticLaser(rbVisorOrigin(f), tgtPt, .22, '#ffffff', .3));
          ringAt(new V3(f.pos.x, alto, f.pos.z), col, 6.5, .3, 'flat');
          if (typeof VFX3D !== 'undefined') VFX3D.sonicCone3D(vis, F0, col, { scale: 1.65, dur: .40 });
          rbPlayOpticSfx('cannon', tgtPt, 1.0); rbPlayOpticSfx('snap', f.pos, .8);
          if (!f.remote) {
            const wasAlive = !!(tgSnap && tgSnap.alive);
            if (tgSnap && tgSnap.alive) { applyHit(f, tgSnap, { dmg: dmg * .54, kb: 22, up: 6.5, ragdoll: 1.65, guardBreak: true, otg: true, dir: F0, color: col, hitstop: .09, shake: .52, sound: 'm1_4' }); rbQuemar(tgSnap, 2); }
            if (wasAlive && !tgSnap.alive) rbImpacto(tgSnap && tgSnap.pos ? chestOf(tgSnap) : f.pos.clone().add(new V3(0, 1, 0)));
            for (const g of enemiesOf(f)) {   // los demás que estén delante, dentro del abanico
              if (g === tgSnap || !g.alive || g.iframes > 0) continue;
              const dx = g.pos.x - f.pos.x, dz = g.pos.z - f.pos.z, d = Math.hypot(dx, dz);
              if (d > 6.8 + (g.hitR || 0) || Math.abs(g.pos.y - f.pos.y) > 2.2 || (dx * F0.x + dz * F0.z) / (d || 1) < Math.cos(1.1)) continue;
              if (applyHit(f, g, { dmg: dmg * .4, kb: 12, up: 4, stun: .6, guardBreak: false, dir: new V3(dx, 0, dz).normalize(), color: col, hitstop: .05, shake: .3 }) === true) rbQuemar(g, 1);
            }
          }
        }
        return;
      }

      const F = fwd(f.yaw);
      if (t >= .08 && t <= .32) {
        if (!f.remote) {
          f.vel.x = F.x * 26; f.vel.z = F.z * 26;
          for (const g of enemiesOf(f)) {
            if (!g.alive || g.isBoss || g.iframes > 0 || Math.abs(g.pos.y - f.pos.y) > 2.2) continue;
            if (chestOf(g).distanceTo(front(f, 1.25, 1.1)) < 1.65 + (g.hitR || 0)) {
              const isLowFin = g.hp <= rbUmbralRemate(g, 16.5);
              if (g.ragdoll > 0) g.ragdoll = 0;
              const touchDmg = isLowFin ? Math.max(.15, Math.min(2.5, g.hp * .3)) : 2.5;
              const r = applyHit(f, g, { dmg: touchDmg, kb: 0, up: 0, stun: 2.2, otg: true, dir: F, color: col, hitstop: .05, shake: .25, sound: 'm1_1' });
              if (r === true && g.alive) {
                if (isLowFin) {
                  enterFinisher(g, f.pos, F);
                  sendActionNet(f, { m: 'rb3f', v: netFighterId(g), ox: r2(f.pos.x), oy: r2(f.pos.y), oz: r2(f.pos.z), dx: r2(F.x), dz: r2(F.z) });
                } else {
                  enterCombo(g, f.yaw);
                  sendActionNet(f, { m: 'rb3c', v: netFighterId(g), yw: r2(f.yaw) });
                }
                return;
              }
              break;
            }
          }
        }
      } else if (t > .32) {
        a.ghost = false;
        f.vel.x *= .8; f.vel.z *= .8;
      }
    },
    onEnd: () => {
      finActive = false;
      stopCam();
      releaseTarget();
      f.vel.x *= .25; f.vel.z *= .25;
    },
  };
  startAction(f, act);
});
