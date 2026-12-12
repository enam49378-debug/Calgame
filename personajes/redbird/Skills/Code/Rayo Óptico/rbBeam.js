/* Habilidad 1: Rayo Óptico (Cíclope) · personaje: redbird · movimiento: rbBeam
   Rayo carmesí continuo que se apunta con la cámara y se va haciendo más grueso y fuerte mientras dura.
   Cada 3 toques seguidos deja una Quemadura en el rival; por donde roza el piso deja un surco ardiente.
   Al final se sobrecalienta y detona en la punta.
   Variante de muerte "Corte Carmesí": a poca vida (más vida si está quemado) lo empuja con el rayo y lo parte en dos por la cintura. */
CF.mover('rbBeam', function (f, o) {
  const col = o.color || RB_COL;
  const len = o.len || 24;
  const w = o.width || .52;
  const dmg = o.dmg || 2.1;
  const chargeT = .27;
  const fireEnd = 1.08;
  const dur = 1.36;

  let grp = null, outerM = null, coreM = null, haloM = null, bocaM = null, puntaM = null, acc = 0, shotStarted = false, surcoT = 0, detono = false, anilloT = 0;
  let beamEnd = null, beamR = .6;
  const toques = new Map();   // toques seguidos por rival (cada 3, una quemadura)
  let finActive = false, finTg = null, finT0 = 0, finDir = null, finOrigin = null;
  let finBurstDone = false, finCamPos = null, finCamLook = null;

  const disposeBeam = () => {
    if (!grp) return;
    scene.remove(grp);
    grp.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); });
    grp = outerM = coreM = haloM = bocaM = puntaM = null;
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
  };

  // ¿el rayo toca el cuerpo? Se prueba pies, pecho y cabeza contra el tramo visible del rayo (cortado en el piso)
  // distancia 3D de un punto al tramo a–b (segDist del juego mide solo en el piso y por eso pegaba al apuntar arriba o abajo)
  const segDist3 = (q, a, b) => {
    const ab = b.clone().sub(a), L = ab.lengthSq() || 1;
    const k = clamp(q.clone().sub(a).dot(ab) / L, 0, 1);
    return a.clone().addScaledVector(ab, k).distanceTo(q);
  };
  const tocaCuerpo = (g, a, b, dir, r) => {
    const c = chestOf(g), pts = [new V3(g.pos.x, g.pos.y + .35, g.pos.z), c, new V3(c.x, c.y + .55, c.z)];
    const rr = r + (g.hitR || 0) * .6;
    for (const q of pts) {
      if ((q.x - a.x) * dir.x + (q.y - a.y) * dir.y + (q.z - a.z) * dir.z < -.2) continue;
      if (segDist3(q, a, b) < rr) return true;
    }
    return false;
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
            rbImpacto(tgSnap && tgSnap.pos ? chestOf(tgSnap) : f.pos.clone().add(new V3(0, 1, 0)));
            rbCorteMitad(tgSnap, F, col);
            applyHit(f, tgSnap, { dmg: Math.max(22, tgSnap.hp * 3), kb: 0, up: 0, ragdoll: 0, guardBreak: true, noRC: true, otg: true, dir: F, color: col, hitstop: .12, shake: .62, sound: 'm1_4' });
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
        if (puntaM) puntaM.visible = false;
        if (!detono && shotStarted) {   // sobrecalentamiento: la punta del rayo detona
          detono = true;
          const Fh = fwd(f.yaw), pitch = getPitch(), cp = Math.cos(pitch);
          const bd = new V3(Fh.x * cp, -Math.sin(pitch), Fh.z * cp).normalize();
          const pt = beamEnd && beamEnd.distanceTo(origin) < 14 ? beamEnd.clone() : origin.clone().addScaledVector(bd, 14);
          if (puntaM) puntaM.visible = false;
          if (f.isPlayer) { camPunch(.55, Math.random() < .5 ? 1 : -1); impactFrame(col, .06); }
          sphereFlash(pt, '#ffffff', 1.2, .14); sphereFlash(pt, col, 2.6, .32); ringAt(pt, col, 3.2, .34);
          burst(pt, 26, '#ff6a2a', 10, .14, .45, -.1);
          rbPlayOpticSfx('cannon', pt, .75);
          if (!f.remote) for (const g of enemiesOf(f)) {
            if (!g.alive || g.iframes > 0 || chestOf(g).distanceTo(pt) > 1.4 + (g.hitR || 0) * .5) continue;
            applyHit(f, g, { dmg: 5, kb: 9, up: 4, stun: .5, dir: Fh, color: col, hitstop: .06, shake: .3 });
            rbQuemar(g, 1);
          }
        }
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
        haloM = new THREE.Mesh(new THREE.BoxGeometry(w * 3.6, w * 3.6, len), glowMat(col, .16));
        outerM.position.z = coreM.position.z = haloM.position.z = len * .5;
        bocaM = new THREE.Mesh(new THREE.SphereGeometry(w * 1.5, 12, 8), glowMat('#ffd0d8', .85));
        puntaM = new THREE.Mesh(new THREE.SphereGeometry(w * 1.7, 12, 8), glowMat(col, .7));
        grp.add(haloM, outerM, coreM, bocaM);
        scene.add(grp); scene.add(puntaM);
        ringAt(origin, col, 2.4, .34, 'face', f.yaw);
        sphereFlash(origin, '#ffffff', .9, .1);
        if (typeof VFX3D !== 'undefined') VFX3D.sonicCone3D(origin, beamDir, col, { scale: 1.15, dur: .32 });
        rbPlayOpticSfx('beam', f.pos, .95);
        if (f.isPlayer) { camPunch(.42, Math.random() < .5 ? 1 : -1); camWarp(.38, 1); }
      }

      grp.visible = true;
      grp.position.copy(origin);
      grp.lookAt(origin.clone().add(beamDir));
      const crece = .65 + clamp((t - chargeT) / (fireEnd - chargeT), 0, 1) * .7;   // se va engrosando
      const pul = (1 + Math.sin(t * 54) * .14) * crece;
      outerM.scale.set(pul, pul, 1); coreM.scale.set(crece, crece, 1);
      const hal = (1.05 + Math.sin(t * 23) * .12) * crece; haloM.scale.set(hal, hal, 1);
      bocaM.scale.setScalar(.8 + Math.sin(t * 61) * .25 + crece * .35);

      // el rayo termina donde toca el piso: no atraviesa el suelo ni pega más allá
      let L = len;
      if (beamDir.y < -.08) {
        // busca el primer punto bajo el suelo a lo largo del rayo
        for (let d = .6; d <= len; d += .5) { const q = origin.clone().addScaledVector(beamDir, d); if (q.y <= groundAt(q.x, q.z, q.y + 1)) { L = Math.max(.8, d); break; } }
      }
      outerM.scale.z = coreM.scale.z = haloM.scale.z = L / len;
      outerM.position.z = coreM.position.z = haloM.position.z = L * .5;
      const end = origin.clone().addScaledVector(beamDir, L);
      beamEnd = end; beamR = .34 + w * .62 * pul;
      puntaM.visible = true; puntaM.position.copy(end); puntaM.scale.setScalar(.7 + Math.sin(t * 47) * .2 + crece * .4);
      // anillos que corren por el rayo
      anilloT -= dt;
      if (anilloT <= 0) {
        anilloT = .055;
        const k = Math.random() * L, q = origin.clone().addScaledVector(beamDir, k), an = Math.random() * TAU;
        emit(q.x + Math.cos(an) * .35, q.y + Math.sin(an) * .35, q.z, beamDir.x * 14 + rand(-1, 1), beamDir.y * 14 + rand(-1, 1), beamDir.z * 14 + rand(-1, 1), Math.random() < .4 ? '#ffffff' : col, .12, .2, 0, 0);
      }
      if (f.isPlayer && CAMFX) { CAMFX.spd = Math.max(CAMFX.spd, .22 + crece * .18); CAMFX.ca = Math.max(CAMFX.ca, .12 * crece); }
      // Si toca el piso, quema el suelo con escombros y chispas
      if (L < len - .01) {
        const gp = end;
        if (Math.random() < dt * 20) {
          emit(gp.x, gp.y + .15, gp.z, rand(-5, 5), rand(2, 7), rand(-5, 5), col, .24, .34, .5);
          if (Math.random() < .18) crackDecal(new V3(gp.x, gp.y + .02, gp.z), 1.8);
        }
        surcoT -= dt;
        if (surcoT <= 0) { surcoT = .07; rbSurco(f, gp, col); }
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
            if (tocaCuerpo(g, origin, end, beamDir, beamR)) {
              if (!g.isBoss && g.hp <= rbUmbralRemate(g, 15) && !g.blocking) {
                if (g.ragdoll > 0) g.ragdoll = 0;
                const res = applyHit(f, g, { dmg: Math.max(.15, Math.min(1.5, g.hp * .3)), stun: 1.8, kb: 0, up: 0, guardBreak: true, otg: true, dir: Fh, color: col, hitstop: .04, shake: .22 });
                if (res === true && g.alive) {
                  enterFinisher(g, Fh);
                  sendActionNet(f, { m: 'rb1f', v: netFighterId(g), dx: r2(Fh.x), dz: r2(Fh.z) });
                  return;
                }
              }
              const crece = clamp((t - chargeT) / (fireEnd - chargeT), 0, 1);
              const r = applyHit(f, g, { dmg: dmg * (.8 + crece * .55), stun: .38, kb: 4.8, up: 1.1, dir: Fh, guardBreak: !!o.gb, color: col, hitstop: 0, shake: .16 });
              if (r === true) { const n = (toques.get(g) || 0) + 1; toques.set(g, n); if (n % 3 === 0) rbQuemar(g, 1); }
            }
          }
          if (typeof worldDamage === 'function') worldDamage(origin.clone().addScaledVector(Fh, 5), 2.5, .4, 4, .4);
        }
      }
    },
    onEnd: () => {
      if (puntaM) { scene.remove(puntaM); puntaM.geometry.dispose(); puntaM.material.dispose(); puntaM = null; }
      finActive = false;
      stopCam();
      releaseFin();
      disposeBeam();
    },
  };
  startAction(f, act);
});
