/* Habilidad 2: Rebote Táctico · personaje: redbird · movimiento: rbRicochet
   Dispara al piso y el láser rebota abierto en abanico de 3 rayos (el del centro busca al rival); el que recibe el central
   queda marcado y un segundo rayo lo atrae hacia Redbird. Todo lo que toca deja Quemaduras.
   En el aire: dispara en picada, el impacto deja un anillo de brasas y los rayos salen hacia arriba.
   Variante de muerte "Triángulo Mortal": lo encierra en un triángulo de rebotes y el último lo corta en dos por la cintura. */
CF.mover('rbRicochet', function (f, o) {
  const col = o.color || RB_COL;
  const dmg = o.dmg || 11.5;
  const inAir = !f.onGround && (f.pos.y - groundAt(f.pos.x, f.pos.z)) >= 1.1;

  let b1Done = false, b2Done = false, b3Done = false, firedAir = false;
  let bGroundPt = null, lockTg = null, pullDir = null, lados = null, lados2 = false;
  let finActive = false, finTg = null, finT0 = 0, finCenter = null, finDir = null;
  let finS1 = false, finS2 = false, finS3 = false, finPause = false, finShot = false;
  let finCamPos = null, finCamLook = null;

  const stopCam = () => { if (G.camScript && G.camScript._rbH2Fin) G.camScript = null; };
  const releaseFin = () => { grabVictimRelease(f, finTg); finTg = null; };

  const startCam = () => {
    if (!f.isPlayer || G.camScript) return;
    finCamPos = camera.position.clone();
    finCamLook = chestOf(f).clone();
    G.camScript = {
      _rbH2Fin: true,
      fn(dt) {
        if (!finActive || !f.alive || !f.action) return false;
        const fk = f.action.t - finT0;
        const F0 = finDir, R0 = new V3(-F0.z, 0, F0.x);
        const focus = finTg && finTg.alive ? chestOf(finTg).clone().lerp(finCenter, .4) : finCenter.clone();
        const ang = fk < .96 ? fk * 1.4 : 1.4;
        const dist = fk >= .96 ? 6.2 : 4.8;
        const wantPos = new V3(focus.x - F0.x * dist * Math.cos(ang) + R0.x * dist * Math.sin(ang), focus.y + 1.8, focus.z - F0.z * dist * Math.cos(ang) + R0.z * dist * Math.sin(ang));
        finCamPos.lerp(wantPos, Math.min(1, dt * 11));
        finCamLook.lerp(focus, Math.min(1, dt * 14));
        camera.position.copy(finCamPos);
        camera.lookAt(finCamLook);
        camera.fov += ((fk >= .82 && fk < .96 ? 48 : fk >= .96 ? 70 : 58) - camera.fov) * Math.min(1, dt * 10);
        camera.updateProjectionMatrix();
        return true;
      },
      cleanup: stopCam,
    };
  };

  const syncFinVictim = (fk, dt) => {
    if (!finTg || !finTg.alive || fk >= 1.00) return;
    const jx = fk < .96 ? Math.sin(fk * 22) * .22 : 0;
    const jy = 1.15 + (fk < .96 ? Math.sin(fk * 14) * .18 : 0);
    finTg.pos.set(finCenter.x + jx, groundAt(finCenter.x, finCenter.z, finCenter.y + .6) + jy, finCenter.z);
    finTg.yaw = Math.atan2(-finDir.x, -finDir.z);
    finTg.vel.set(0, 0, 0);
    finTg.onGround = false;
    if (!finTg.remote) finTg.stun = Math.max(finTg.stun, 1.8);
    if (finTg.choreTrack && finTg.anim && dt > 0) {
      finTg.anim.bbR6 = true;
      finTg.anim.play(finTg.choreTrack, Math.min(1.44, fk), dt, true);
      finTg.choreTime = Math.min(1.44, fk);
      finTg.choreFrame = G.time;
    }
    if (finTg.model && finTg.model.root) {
      finTg.model.root.position.copy(finTg.pos);
      finTg.model.root.rotation.y = finTg.yaw;
      finTg.model.root.updateMatrixWorld(true);
    }
  };

  const enterFinisher = (tg, centerPt, dirV) => {
    finActive = true;
    finTg = tg;
    finT0 = act.t;
    finCenter = centerPt.clone();
    finDir = dirV.clone();
    act.bbClip = 'habilidad_2_finisher';
    act.bbStart = act.t;
    act.dur = act.t + 1.44;
    act.noControl = true;
    act.lockYaw = true;
    act.armor = true;
    f.iframes = Math.max(f.iframes, 1.6);
    act.postPose = (_a, _t, dt2) => { if (finActive) syncFinVictim(Math.max(0, _t - finT0), dt2); };
    grabVictimStart(f, tg, 'habilidad_2_finisher_victima', 2.4);
    startCam();
  };

  if (inAir) {
    const airAct = {
      name: 'rbRicochet',
      bbClip: 'habilidad_2_rebote_aereo',
      bbStart: 0,
      dur: .90,
      aim: true,
      eyes: true,
      speedMul: .25,
      start: () => {
        if (!f.remote) f.vel.y = Math.max(f.vel.y, 4.2);
        rbPlayOpticSfx('charge', f.pos, .85);
        animeEyeGlint(rbVisorOrigin(f), col, .22);
      },
      tick: (a, t, dt) => {
        f.yaw = angLerp(f.yaw, aimYawFor(f), Math.min(1, dt * 12));
        if (!f.remote && t < .32) f.vel.y = Math.max(f.vel.y, 1.2);
        if (!firedAir && t >= .20) {
          firedAir = true;
          const F = fwd(f.yaw), orig = rbVisorOrigin(f);
          const tg = findTarget(f, 20);
          const bankPt = tg ? new V3(tg.pos.x - F.x * 1.6, groundAt(tg.pos.x, tg.pos.z, tg.pos.y + .5), tg.pos.z - F.z * 1.6)
            : new V3(f.pos.x + F.x * 6.5, groundAt(f.pos.x + F.x * 6.5, f.pos.z + F.z * 6.5, f.pos.y + .5), f.pos.z + F.z * 6.5);
          rbOpticLaser(orig, bankPt, .24, col, .24);
          rbScorchCrater(bankPt, col, 2.3);
          for (let i = 0; i < 7; i++) { const an = i / 7 * TAU; rbSurco(f, new V3(bankPt.x + Math.cos(an) * 1.6, bankPt.y, bankPt.z + Math.sin(an) * 1.6), col); }
          rbPlayOpticSfx('snap', bankPt, .95);
          const hitPt = tg && tg.alive ? chestOf(tg) : bankPt.clone().add(new V3(F.x * 5, 2.5, F.z * 5));
          later(.08, () => {
            rbOpticLaser(bankPt.clone().add(new V3(0, .2, 0)), hitPt, .26, '#ff5a7a', .24);
            for (const sd of [-1, 1]) { const R = new V3(-F.z, 0, F.x).multiplyScalar(sd * 3.2); rbOpticLaser(bankPt.clone().add(new V3(0, .2, 0)), hitPt.clone().add(R).add(new V3(0, 1.2, 0)), .16, col, .2); }
            rbGolpe(hitPt, true);
            if (!f.remote) {
              for (const g of enemiesOf(f)) {
                if (!g.alive || g.iframes > 0) continue;
                if (chestOf(g).distanceTo(hitPt) < 2.6 + (g.hitR || 0) || segDist(chestOf(g), bankPt, hitPt) < 1.35) {
                  if (applyHit(f, g, { dmg: dmg * .9, kb: 4, up: 8.5, stun: .9, guardBreak: false, dir: F, color: col, hitstop: .06, shake: .28 }) === true) rbQuemar(g, 1);
                }
              }
            }
          });
        }
      },
    };
    startAction(f, airAct);
    return;
  }

  const act = {
    name: 'rbRicochet',
    bbClip: 'habilidad_2_rebote',
    bbStart: 0,
    dur: 1.08,
    aim: true,
    eyes: true,
    speedMul: .35,
    onNet(ev) {
      if (!ev || ev.m !== 'rb2f' || finActive) return;
      const tg = fighterByNetId(ev.v);
      if (tg && tg.alive) enterFinisher(tg, new V3(+ev.cx || tg.pos.x, +ev.cy || tg.pos.y, +ev.cz || tg.pos.z), new V3(+ev.dx || 0, 0, +ev.dz || 1).normalize());
    },
    start: () => {
      rbPlayOpticSfx('charge', f.pos, .9);
      animeEyeGlint(rbVisorOrigin(f), col, .24);
    },
    tick: (a, t, dt) => {
      if (finActive) {
        const fk = t - finT0;
        const F0 = finDir, R0 = new V3(-F0.z, 0, F0.x);
        const orig = rbVisorOrigin(f);
        const pGround = new V3(finCenter.x + R0.x * 2.1, groundAt(finCenter.x, finCenter.z, finCenter.y + .6) + .1, finCenter.z + R0.z * 2.1);
        const pLeft = new V3(finCenter.x - R0.x * 2.8, pGround.y + 2.2, finCenter.z - R0.z * 2.8);
        const pTop = new V3(finCenter.x + F0.x * 1.4, pGround.y + 3.6, finCenter.z + F0.z * 1.4);
        const vc = finTg && finTg.alive ? chestOf(finTg) : finCenter.clone().add(new V3(0, 1.3, 0));

        if (!finS1 && fk >= .16) {
          finS1 = true;
          rbOpticLaser(orig, pGround, .22, col, .26);
          rbOpticLaser(pGround, vc, .24, '#ff7a92', .26);
          rbScorchCrater(pGround, col, 1.9);
          rbPlayOpticSfx('snap', pGround, .9);
          if (finTg && finTg.alive) applyHit(f, finTg, { dmg: .15, kb: 0, up: 0, stun: 2.0, otg: true, dir: F0, color: col, hitstop: .03, shake: .2 });
        }
        if (!finS2 && fk >= .38) {
          finS2 = true;
          rbOpticLaser(pGround, pLeft, .24, col, .26);
          rbOpticLaser(pLeft, vc, .26, '#ffffff', .26);
          sphereFlash(pLeft, col, 1.3, .22);
          rbPlayOpticSfx('snap', pLeft, .95);
          if (finTg && finTg.alive) applyHit(f, finTg, { dmg: .15, kb: 0, up: 0, stun: 2.0, otg: true, dir: F0, color: col, hitstop: .03, shake: .22 });
        }
        if (!finS3 && fk >= .62) {
          finS3 = true;
          rbOpticLaser(pLeft, pTop, .26, col, .28);
          rbOpticLaser(pTop, vc, .28, '#ffe14d', .28);
          sphereFlash(pTop, '#ffe14d', 1.5, .24);
          rbPlayOpticSfx('snap', pTop, 1.0);
        }
        if (!finPause && fk >= .84) {
          finPause = true;
          animeEyeGlint(orig, '#ffffff', .26);
          rbPlayOpticSfx('charge', f.pos, 1.0);
        }
        if (!finShot && fk >= .96) {
          finShot = true;
          const tgSnap = finTg;
          releaseFin();
          { const R0 = new V3(-F0.z, 0, F0.x), a = vc.clone().addScaledVector(R0, -2.4), b = vc.clone().addScaledVector(R0, 2.4);   // el último rebote cruza de lado a lado a la altura de la cintura
            rbOpticLaser(pTop, a, .3, col, .3); rbOpticLaser(a, b, .5, col, .36); rbOpticLaser(a, b, .2, '#ffffff', .36); }
          if (tgSnap && tgSnap.alive) {
            rbScorchCrater(tgSnap.pos, col, 3.8);
            if (typeof VFX3D !== 'undefined') {
              VFX3D.sonicCone3D(orig, F0, col, { scale: 1.75, dur: .42 });
              VFX3D.awakenBurst3D(vc, col, { scale: 1.15, dur: .70 });
            }
            rbImpacto(tgSnap && tgSnap.pos ? chestOf(tgSnap) : f.pos.clone().add(new V3(0, 1, 0)));
            rbCorteMitad(tgSnap, F0, col);
            applyHit(f, tgSnap, { dmg: Math.max(22, tgSnap.hp * 3), kb: 0, up: 0, ragdoll: 0, guardBreak: true, noRC: true, otg: true, dir: F0, color: col, hitstop: .12, shake: .58, sound: 'm1_4' });
            rbPlayOpticSfx('cannon', vc, 1.0);
            if (f.isPlayer) { impactFrame(col, .11); screenFlash(.20); camWarp(.80, 1); G.slowT = Math.max(G.slowT || 0, .24); }
          }
        }
        return;
      }

      if (t < .38) f.yaw = angLerp(f.yaw, aimYawFor(f), Math.min(1, dt * 12));
      const F = fwd(f.yaw), orig = rbVisorOrigin(f);

      if (!b1Done && t >= .14) {
        b1Done = true;
        const hitG = new V3(f.pos.x + F.x * 3.8, groundAt(f.pos.x + F.x * 3.8, f.pos.z + F.z * 3.8, f.pos.y + .6), f.pos.z + F.z * 3.8);
        bGroundPt = hitG;
        rbOpticLaser(orig, hitG, .24, col, .24);
        rbScorchCrater(hitG, col, 2.2);
        rbPlayOpticSfx('snap', hitG, .95);
        lockTg = findTarget(f, 18);
      }

      if (!b2Done && t >= .28) {
        b2Done = true;
        const start = bGroundPt ? bGroundPt.clone().add(new V3(0, .18, 0)) : front(f, 3.5, .2);
        const hitPt = lockTg && lockTg.alive ? chestOf(lockTg) : start.clone().add(new V3(F.x * 9, 1.3, F.z * 9));
        rbOpticLaser(start, hitPt, .28, '#ff5a7a', .26);
        rbGolpe(hitPt, false);
        // abanico: dos rayos más, abiertos ±24°, que pegan a los demás que estén en el cono
        lados = [];
        for (const sd of [-1, 1]) {
          const base = hitPt.clone().sub(start), an = sd * .42, c = Math.cos(an), s2 = Math.sin(an);
          const dir2 = new V3(base.x * c - base.z * s2, base.y, base.x * s2 + base.z * c);
          const pEnd = start.clone().add(dir2.setLength(Math.max(7, base.length())));
          rbOpticLaser(start, pEnd, .18, col, .24); lados.push(pEnd);
        }
        rbPlayOpticSfx('snap', hitPt, .95);

        if (!f.remote) {
          for (const g of enemiesOf(f)) {
            if (!g.alive || g.iframes > 0) continue;
            if (chestOf(g).distanceTo(hitPt) < 2.2 + (g.hitR || 0) || segDist(chestOf(g), start, hitPt) < 1.35) {
              if (!g.isBoss && g.hp <= rbUmbralRemate(g, 16) && !g.blocking) {
                if (g.ragdoll > 0) g.ragdoll = 0;
                const res = applyHit(f, g, { dmg: Math.max(.15, Math.min(1.5, g.hp * .3)), stun: 2.2, kb: 0, up: 0, guardBreak: true, otg: true, dir: F, color: col, hitstop: .05, shake: .24 });
                if (res === true && g.alive) {
                  const cpt = g.pos.clone();
                  enterFinisher(g, cpt, F);
                  sendActionNet(f, { m: 'rb2f', v: netFighterId(g), cx: r2(cpt.x), cy: r2(cpt.y), cz: r2(cpt.z), dx: r2(F.x), dz: r2(F.z) });
                  return;
                }
              }
              if (applyHit(f, g, { dmg: dmg * .45, stun: .9, kb: 2, up: 2.5, dir: F, color: col, hitstop: .045, shake: .22 }) === true) rbQuemar(g, 1);
              lockTg = g;
              break;
            }
          }
        }
      }

      if (b2Done && !lados2 && lados) {   // los rayos del costado pegan a los que no recibieron el central
        lados2 = true;
        if (!f.remote) for (const pEnd of lados) for (const g of enemiesOf(f)) {
          if (!g.alive || g.iframes > 0 || g === lockTg) continue;
          if (segDist(chestOf(g), bGroundPt || f.pos, pEnd) < 1.2 + (g.hitR || 0)) {
            if (applyHit(f, g, { dmg: dmg * .35, stun: .6, kb: 3, up: 3.5, dir: F, color: col, hitstop: .03, shake: .18 }) === true) rbQuemar(g, 1);
          }
        }
      }
      if (!b3Done && t >= .54) {
        b3Done = true;
        const fromPt = lockTg && lockTg.alive ? chestOf(lockTg) : front(f, 10, 1.3);
        const wallBack = fromPt.clone().addScaledVector(F, 3.4);
        wallBack.y = Math.max(groundAt(wallBack.x, wallBack.z) + 1.4, fromPt.y + .4);
        rbOpticLaser(fromPt, wallBack, .22, col, .20);
        sphereFlash(wallBack, col, 1.4, .22);
        rbOpticLaser(wallBack, fromPt, .30, '#ffffff', .24);
        rbPlayOpticSfx('beam', fromPt, .9);
        pullDir = f.pos.clone().sub(fromPt).setY(0);
        if (pullDir.lengthSq() < .01) pullDir.copy(F.clone().negate());
        else pullDir.normalize();

        if (!f.remote) {
          for (const g of enemiesOf(f)) {
            if (!g.alive || g.iframes > 0) continue;
            if (g === lockTg || chestOf(g).distanceTo(fromPt) < 2.5 + (g.hitR || 0)) {
              if (applyHit(f, g, { dmg: dmg * .55, stun: 1.05, kb: 10.5, up: 2.0, dir: pullDir, guardBreak: false, color: col, hitstop: .06, shake: .28 }) === true) rbQuemar(g, 1);
              rbGolpe(chestOf(g), true);
            }
          }
        }
      }
    },
    onEnd: () => {
      finActive = false;
      stopCam();
      releaseFin();
    },
  };
  startAction(f, act);
});
