/* Habilidad Despierta 2: Ejército de Lanzas (Salto a las nubes -> Apuntado -> Lluvia -> Caída con cráter)
   personaje: javi · movimiento: javiSpearArmy · vive en personajes/javi/Skills/Code/Cadena de Lanza/
   Optimizado sin tirones (geometrías/materiales cacheados una sola vez), VFX 3D volumétricos (VFX3D),
   efecto de suspensión aérea épico (halo de viento, arcos eléctricos y partículas) y cámara lateral anime! */
CF.habilidad('javiSpearArmy', function () {
  const T3 = window.THREE;
  const shared = g => { g.userData.shared = true; return g; };

  // Cache único de geometrías y materiales ligeros (evita recompilar shaders / trabas al lanzar!)
  const CACHE = {
    shaftGeo: (() => { const g = new T3.CylinderGeometry(.055, .055, 2.75, 6); g.rotateX(Math.PI * .5); return shared(g); })(),
    tipGeo: (() => { const g = new T3.ConeGeometry(.16, .88, 4); g.rotateX(Math.PI * .5); g.translate(0, 0, 1.72); return shared(g); })(),
    collarGeo: (() => { const g = new T3.CylinderGeometry(.11, .11, .16, 6); g.rotateX(Math.PI * .5); g.translate(0, 0, 1.26); return shared(g); })(),
    cloudGeo: shared(new T3.BoxGeometry(1, 1, 1)),
    retOuterGeo: (() => { const g = new T3.RingGeometry(5.9, 6.7, 40); g.rotateX(-Math.PI * .5); return shared(g); })(),
    retInnerGeo: (() => { const g = new T3.CircleGeometry(5.9, 32); g.rotateX(-Math.PI * .5); return shared(g); })(),
    retTimeGeo: (() => { const g = new T3.RingGeometry(1.2, 1.65, 28); g.rotateX(-Math.PI * .5); return shared(g); })(),
    beamGeo: (() => { const g = new T3.CylinderGeometry(.55, 1.35, 58, 10, 1, true); g.translate(0, 29, 0); return shared(g); })(),
    hoverRingGeo: (() => { const g = new T3.TorusGeometry(1.55, .06, 8, 32); g.rotateX(Math.PI * .5); return shared(g); })(),
    slabGeo: shared(new T3.BoxGeometry(.95, .28, .75)),
    rockGeo: shared(new T3.DodecahedronGeometry(.38, 0)),

    shaftMat: new T3.MeshLambertMaterial({ color: 0x6b4a2b }),
    tipMat: new T3.MeshBasicMaterial({ color: 0x7be9ff }),
    collarMat: new T3.MeshBasicMaterial({ color: 0xffd54f }),
    cloudMat: new T3.MeshLambertMaterial({ color: 0xf4f9ff, transparent: true, opacity: .78 }),
    slabMat: new T3.MeshLambertMaterial({ color: 0x4b5563 }),
    rockMat: new T3.MeshLambertMaterial({ color: 0x374151 }),
    glowDebrisMat: new T3.MeshBasicMaterial({ color: 0x38c8ff, transparent: true, opacity: .82, blending: T3.AdditiveBlending }),
  };

  function makeArmySpear() {
    const g = new T3.Group();
    g.add(new T3.Mesh(CACHE.shaftGeo, CACHE.shaftMat));
    g.add(new T3.Mesh(CACHE.tipGeo, CACHE.tipMat));
    g.add(new T3.Mesh(CACHE.collarGeo, CACHE.collarMat));
    return g;
  }

  return function (f, o) {
    const col = (o && o.color) || f.ch.color || '#38c8ff';
    const T_PREP = 1.60;
    const T_LEAP = .90;
    const AIM_MAX = 3.10;
    const T_BARRAGE = 1.68;
    const T_DROP = 1.20;
    const SKY_H = 54.0;
    const N_SPEARS = 16;

    prepWeapon(f);
    f.vel.set(0, 0, 0);
    f.blocking = false;
    f.onGround = true;

    const startPos = f.pos.clone();
    const baseY = groundAt(startPos.x, startPos.z);
    // Empieza apuntando 18m adelante de donde mira Javi (evita mirar 90° vertical y encuadra genial!)
    const initFwd = fwd(f.yaw);
    const tx0 = clamp(startPos.x + initFwd.x * 18, -(ARENA - 6), ARENA - 6);
    const tz0 = clamp(startPos.z + initFwd.z * 18, -(ARENA - 6), ARENA - 6);
    const targetPos = new V3(tx0, groundAt(tx0, tz0), tz0);
    const savedCamPitch = f.isPlayer ? cam.pitch : .25;

    // Anillo de 12 nubes altas alrededor de Javi en Y ≈ 51m (material cacheado = 0 tirones)
    const cloudGroup = new T3.Group();
    const cloudPuffs = [];
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * TAU + rand(-.18, .18);
      const rr = rand(9.5, 19.0);
      const m = new T3.Mesh(CACHE.cloudGeo, CACHE.cloudMat);
      m.scale.set(rand(5.5, 11.0), rand(1.6, 3.0), rand(4.5, 9.0));
      m.position.set(startPos.x + Math.cos(ang) * rr, baseY + SKY_H - rand(2.5, 7.0), startPos.z + Math.sin(ang) * rr);
      m.rotation.y = rand(0, TAU);
      cloudGroup.add(m);
      cloudPuffs.push({ m, ang, rr });
    }
    cloudGroup.visible = false;
    scene.add(cloudGroup);

    // Halo 3D giratorio de sustentación aérea bajo los pies de Javi (efecto de estar flotando!)
    const hoverGroup = new T3.Group();
    const hoverMat1 = new T3.MeshBasicMaterial({ color: 0x7be9ff, transparent: true, opacity: .88, blending: T3.AdditiveBlending, depthWrite: false });
    const hoverMat2 = new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .72, blending: T3.AdditiveBlending, depthWrite: false });
    const hoverRing1 = new T3.Mesh(CACHE.hoverRingGeo, hoverMat1);
    const hoverRing2 = new T3.Mesh(CACHE.hoverRingGeo, hoverMat2);
    hoverRing2.scale.setScalar(.66);
    hoverRing2.position.y = -.28;
    hoverGroup.add(hoverRing1, hoverRing2);
    hoverGroup.visible = false;
    scene.add(hoverGroup);

    // Retícula táctica + haz de luz vertical en el suelo
    const retGroup = new T3.Group();
    const retOuterMat = new T3.MeshBasicMaterial({ color: 0x38c8ff, transparent: true, opacity: .92, side: T3.DoubleSide, depthWrite: false });
    const retInnerMat = new T3.MeshBasicMaterial({ color: 0x38c8ff, transparent: true, opacity: .20, side: T3.DoubleSide, depthWrite: false });
    const retTimeMat = new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .92, side: T3.DoubleSide, depthWrite: false });
    const beamMat = new T3.MeshBasicMaterial({ color: 0x7be9ff, transparent: true, opacity: .18, side: T3.DoubleSide, depthWrite: false });
    const retOuter = new T3.Mesh(CACHE.retOuterGeo, retOuterMat);
    const retInner = new T3.Mesh(CACHE.retInnerGeo, retInnerMat);
    const retTime = new T3.Mesh(CACHE.retTimeGeo, retTimeMat);
    const retBeam = new T3.Mesh(CACHE.beamGeo, beamMat);
    retGroup.add(retOuter, retInner, retTime, retBeam);
    retGroup.visible = false;
    scene.add(retGroup);

    const st = {
      phase: 'prep',
      pt: 0,
      skyPos: new V3(startPos.x, baseY + SKY_H, startPos.z),
      spears: [],
      launchedCount: 0,
      dropImpactDone: false,
      hop1Done: false,
      hop2Done: false,
      breathDone: false,
      coilDone: false,
      skyStarted: false,
      camPos: camera.position.clone(),
      camLook: chestOf(f).clone(),
      camRoll: 0,
      airFxT: 0,
      vortexT: 0,
      hoverSfxT: 0,
      cleaned: false,
    };

    // Viento de gran altura (WebAudio suave que acompaña el salto, la suspensión en las nubes y la picada)
    const SKY_WIND = {};
    const skyWindStart = () => {
      if (!f.isPlayer || SKY_WIND.g || !AC || AC.state !== 'running') return;
      try {
        const bus = gameAudioBus || AC.destination;
        const len = AC.sampleRate * 2, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0);
        let b = 0; for (let i = 0; i < len; i++) { b = b * .965 + (Math.random() * 2 - 1) * .08; d[i] = b; }
        const src = AC.createBufferSource(); src.buffer = buf; src.loop = true;
        const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = .65;
        const g = AC.createGain(); g.gain.value = 0;
        src.connect(bp); bp.connect(g); g.connect(bus); src.start();
        Object.assign(SKY_WIND, { src, bp, g });
      } catch (e) { }
    };
    const skyWindSet = (gain, freq) => {
      if (!SKY_WIND.g || !AC) return;
      const t = AC.currentTime;
      SKY_WIND.g.gain.setTargetAtTime(gain, t, .08);
      SKY_WIND.bp.frequency.setTargetAtTime(freq, t, .10);
    };
    const skyWindStop = () => {
      if (!SKY_WIND.g || !AC) return;
      const t = AC.currentTime, src = SKY_WIND.src;
      SKY_WIND.g.gain.setTargetAtTime(0, t, .16);
      setTimeout(() => { try { src.stop(); } catch (e) { } }, 600);
      delete SKY_WIND.g; delete SKY_WIND.src; delete SKY_WIND.bp;
    };

    // Escombros 3D (losas y piedras) usando geometrías y materiales cacheados (cero tirones!)
    const spawnCraterDebris = (gp) => {
      for (let i = 0; i < 18; i++) {
        const isSlab = i < 10;
        const isGlow = i >= 14;
        const m = new T3.Mesh(isSlab ? CACHE.slabGeo : CACHE.rockGeo, isGlow ? CACHE.glowDebrisMat : (isSlab ? CACHE.slabMat : CACHE.rockMat));
        const baseScale = isSlab ? new V3(rand(.85, 1.65), rand(.65, 1.35), rand(.85, 1.55)) : new V3(1, rand(.7, 1.2), 1).multiplyScalar(rand(.75, 1.65));
        const ang = (i / 18) * TAU + rand(-.20, .20);
        const r0 = rand(.7, 2.8);
        const x0 = gp.x + Math.cos(ang) * r0, y0 = gp.y + rand(.25, .85), z0 = gp.z + Math.sin(ang) * r0;
        const spd = rand(6.2, 15.0), vx = Math.cos(ang) * spd, vz = Math.sin(ang) * spd, vy0 = rand(11.0, 22.0);
        const rx = rand(-8, 8), ry = rand(-8, 8), rz = rand(-8, 8);
        const life = rand(1.45, 2.15);
        m.position.set(x0, y0, z0);
        addFx(m, life, (obj, k) => {
          const t = k * life;
          const px = x0 + vx * t, pz = z0 + vz * t;
          const gy = groundAt(px, pz) + .18;
          let py = y0 + vy0 * t - 16 * t * t;
          if (py < gy) py = gy + Math.abs(py - gy) * .28;
          obj.position.set(px, py, pz);
          obj.rotation.set(rx * t, ry * t, rz * t);
          const s = k > .72 ? Math.max(.001, 1 - (k - .72) / .28) : 1;
          obj.scale.copy(baseScale).multiplyScalar(s);
        });
      }
    };

    const spawnArmy = () => {
      const dir = fwd(f.yaw), R = rightOf(f.yaw);
      for (let i = 0; i < N_SPEARS; i++) {
        const u = i / (N_SPEARS - 1);
        const arc = (u - .5) * Math.PI * 1.15;
        const ring = i % 2 === 0 ? 4.2 : 5.8;
        const ox = Math.sin(arc) * ring;
        const oy = Math.cos(arc) * (ring * .62) + 1.8;
        const oz = -2.4 - (i % 2) * .9;
        const mesh = makeArmySpear();
        mesh.scale.setScalar(.01);
        mesh.position.set(
          st.skyPos.x + R.x * ox + dir.x * oz,
          st.skyPos.y + oy,
          st.skyPos.z + R.z * ox + dir.z * oz
        );
        scene.add(mesh);
        st.spears.push({
          mesh, ox, oy, oz, phase: rand(0, TAU),
          state: 'hover', startP: mesh.position.clone(), endP: new V3(),
          flyT: 0, flyDur: .32,
        });
      }
    };

    const cleanup = () => {
      if (st.cleaned) return;
      st.cleaned = true;
      skyWindStop();
      scene.remove(retGroup);
      scene.remove(cloudGroup);
      scene.remove(hoverGroup);
      for (const sp of st.spears) scene.remove(sp.mesh);
      st.spears.length = 0;
      hoverMat1.dispose(); hoverMat2.dispose();
      retOuterMat.dispose(); retInnerMat.dispose(); retTimeMat.dispose(); beamMat.dispose();
      if (f.isPlayer) cam.pitch = clamp(savedCamPitch, -.15, .45);
      if (G.camScript && G.camScript._javiArmy) G.camScript = null;
    };

    // =========================================================================
    // CÁMARA LATERAL ANIME ÉPICA (al lado del jugador viendo el ejército y el mapa!)
    // =========================================================================
    if (f.isPlayer) {
      const ez = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
      const sm = k => { const u = clamp(k, 0, 1); return u * u * (3 - 2 * u); };
      G.camScript = {
        _javiArmy: true,
        fn(dt) {
          if (st.cleaned || !f.alive) return false;
          const dir = fwd(f.yaw), R = rightOf(f.yaw);
          const wantPos = new V3(), wantLook = new V3();
          let wantFov = 60, wantRoll = 0, lerpSpd = 8.5;

          if (st.phase === 'prep') {
            // Preparación física/mental: saltitos -> respiración -> contrapicado bajo al agacharse
            if (st.pt < .72) {
              const u = clamp(st.pt / .72, 0, 1);
              wantPos.set(
                startPos.x + R.x * (2.5 - u * .2) + dir.x * (2.1 - u * .3),
                baseY + 1.15,
                startPos.z + R.z * (2.5 - u * .2) + dir.z * (2.1 - u * .3)
              );
              wantLook.set(f.pos.x, f.pos.y + 1.05, f.pos.z);
              wantFov = 45;
              wantRoll = 0;
              lerpSpd = 9.0;
            } else if (st.pt < 1.24) {
              const u = sm((st.pt - .72) / .52);
              wantPos.set(
                startPos.x + R.x * (2.5 - u * .75) + dir.x * (1.2 + u * .4),
                baseY + 1.22 + u * .24,
                startPos.z + R.z * (2.5 - u * .75) + dir.z * (1.2 + u * .4)
              );
              wantLook.set(f.pos.x, f.pos.y + 1.28, f.pos.z);
              wantFov = 43 - u * 5;
              wantRoll = -.012 * u;
              lerpSpd = 8.0;
            } else {
              const u = ez((st.pt - 1.24) / Math.max(.1, T_PREP - 1.24));
              wantPos.set(
                startPos.x + R.x * (2.2 + u * 2.4) + dir.x * (.6 - u * 2.0),
                baseY + 1.1 - u * .55,
                startPos.z + R.z * (2.2 + u * 2.4) + dir.z * (.6 - u * 2.0)
              );
              wantLook.set(f.pos.x, f.pos.y + 1.05, f.pos.z);
              wantFov = 39 + u * 13;
              wantRoll = -.025 * u;
              lerpSpd = 10.5;
            }
          } else if (st.phase === 'leap') {
            // Plano lateral-bajo subiendo pegado al costado derecho de Javi hasta las nubes!
            const u = clamp(st.pt / T_LEAP, 0, 1);
            const sideD = 5.4 + u * 1.4;
            const backD = 2.6 + u * 1.2;
            wantPos.set(
              f.pos.x + R.x * sideD - dir.x * backD,
              f.pos.y - .8 + u * 2.2,
              f.pos.z + R.z * sideD - dir.z * backD
            );
            wantLook.set(f.pos.x + dir.x * 1.2, f.pos.y + 1.35, f.pos.z + dir.z * 1.2);
            wantFov = 54 + ez(u) * 14;
            wantRoll = -.04 * Math.sin(u * Math.PI);
            lerpSpd = 10.0;
          } else if (st.phase === 'aim') {
            // GEOMETRÍA OVER-THE-SHOULDER CONTROLADA CON LA CÁMARA (360°):
            // Coloca la cámara sobre el mismo rayo (targetPos -> cabeza de Javi -> atrás-arriba)
            // desplazada +1.18m al costado derecho de la vista actual: Javi siempre queda al tercio
            // izquierdo mientras rotas libremente la cámara para apuntar en todo el mapa!
            const headP = new V3(f.pos.x, f.pos.y + 1.65, f.pos.z);
            const toT = targetPos.clone().sub(headP);
            const ray = toT.lengthSq() > 1 ? toT.normalize() : new V3(dir.x * .4, -.9, dir.z * .4).normalize();
            const sideV = rightOf(f.isPlayer ? cam.yaw : f.yaw);
            const sway = Math.sin(st.pt * 1.8) * .05;

            wantPos.copy(headP).addScaledVector(ray, -3.65).addScaledVector(sideV, 1.18 + sway);
            wantLook.copy(targetPos).add(new V3(0, .6, 0));
            wantFov = 64;
            wantRoll = -.02;
            lerpSpd = 14.0;
          } else if (st.phase === 'barrage') {
            // Mantiene el plano exacto al lado de su cabeza en el lanzamiento -> baja siguiendo las 16 lanzas!
            const sideV = rightOf(f.yaw);
            if (st.pt < .48) {
              const k = ez(st.pt / .48);
              const headP = new V3(f.pos.x, f.pos.y + 1.65, f.pos.z);
              const toT = targetPos.clone().sub(headP);
              const ray = toT.lengthSq() > 1 ? toT.normalize() : new V3(dir.x * .4, -.9, dir.z * .4).normalize();
              wantPos.copy(headP).addScaledVector(ray, -(3.65 + k * 1.1)).addScaledVector(sideV, 1.22 + k * .35);
              wantLook.copy(targetPos).add(new V3(0, .6, 0));
              wantFov = 64 + k * 10;
              wantRoll = .035 * (1 - k);
              lerpSpd = 11.0;
            } else {
              const k = sm((st.pt - .52) / (T_BARRAGE - .52));
              const sideD = 12.5 - k * 2.0;
              const h = baseY + 28.0 * (1 - k) + 6.5 * k;
              wantPos.set(
                targetPos.x + R.x * sideD - dir.x * (6.0 - k * 2.0),
                h,
                targetPos.z + R.z * sideD - dir.z * (6.0 - k * 2.0)
              );
              wantLook.set(targetPos.x, targetPos.y + 1.4, targetPos.z);
              wantFov = 68 - k * 10;
              wantRoll = -.025 * (1 - k);
              lerpSpd = 7.2;
            }
          } else {
            // Plano lateral-contrapicado viendo caer a Javi desde las nubes -> pullback lateral épico en el cráter!
            if (!st.dropImpactDone) {
              const k = clamp(st.pt / .45, 0, 1);
              wantPos.set(targetPos.x + R.x * 9.5 - dir.x * 4.2, targetPos.y + 2.4 + k * 1.2, targetPos.z + R.z * 9.5 - dir.z * 4.2);
              wantLook.set(
                f.pos.x * .5 + targetPos.x * .5,
                Math.min(targetPos.y + 22, f.pos.y * .55 + (targetPos.y + 1.0) * .45),
                f.pos.z * .5 + targetPos.z * .5
              );
              wantFov = 58 + k * 16;
              wantRoll = .035 * k;
              lerpSpd = 12.0;
            } else {
              const k = ez((st.pt - .45) / Math.max(.1, T_DROP - .45));
              wantPos.set(
                targetPos.x + R.x * (11.5 * (1 - k * .68)) - dir.x * (4.5 + k * 2.2),
                targetPos.y + 4.4 - k * 2.0,
                targetPos.z + R.z * (11.5 * (1 - k * .68)) - dir.z * (4.5 + k * 2.2)
              );
              wantLook.set(targetPos.x, targetPos.y + 1.35, targetPos.z);
              wantFov = 76 - k * 12;
              wantRoll = .045 * (1 - k);
              lerpSpd = 9.0;
            }
          }

          const lerpK = Math.min(1, dt * lerpSpd);
          st.camPos.lerp(wantPos, lerpK);
          st.camLook.lerp(wantLook, lerpK);
          st.camRoll += (wantRoll - st.camRoll) * Math.min(1, dt * 8);
          camera.position.copy(st.camPos);
          if (G.shake > 0) {
            const sh = G.shake * .32;
            camera.position.x += rand(-sh, sh); camera.position.y += rand(-sh, sh); camera.position.z += rand(-sh, sh);
          }
          camera.up.set(0, 1, 0);
          camera.lookAt(st.camLook);
          const totalRoll = st.camRoll + (CAMFX.roll || 0);
          if (Math.abs(totalRoll) > 1e-4) camera.rotateZ(totalRoll);
          cam.fov += (wantFov - cam.fov) * Math.min(1, dt * 10);
          camera.fov = cam.fov;
          camera.updateProjectionMatrix();
          return true;
        },
        cleanup,
      };
    }

    // Preparación primero en tierra; el lanzamiento al cielo ocurre al terminar los saltitos + respiración + impulso
    const launchToSky = () => {
      if (st.skyStarted) return;
      st.skyStarted = true;
      f.onGround = false;
      skyWindStart();
      skyWindSet(.65, 950);
      sfx('tsb_launch', startPos, 1.0);
      sfx('an_jump_air', startPos, 1.0);
      sfx('an_thunder', startPos, .78);
      sfx('tsb_whoosh', startPos, .92);
      if (typeof VFX3D !== 'undefined') {
        VFX3D.pillar3D(startPos, col, { height: 26, radius: 1.5, dur: .62 });
        VFX3D.sonicCone3D(startPos.clone().add(new V3(0, 1.2, 0)), new V3(0, 1, 0), '#7be9ff', { scale: 1.35, dur: .42 });
      }
      animeDustRing(startPos, 16, 4.2, '#8fa3b8');
      animeLightning(startPos, new V3(startPos.x, baseY + 34, startPos.z), '#7be9ff', { dur: .28, segs: 12, thick: .05, branches: 2 });
      if (f.isPlayer) { camWarp(.52, 1); G.shake = Math.max(G.shake, .30); G.linesI = 1; }
    };

    const launchBarrage = () => {
      st.phase = 'barrage';
      st.pt = 0;
      retOuterMat.color.setHex(0xffd54f);
      beamMat.color.setHex(0xffd54f);
      retInnerMat.opacity = .26;
      const tDir = targetPos.clone().sub(f.pos).normalize();
      if (typeof VFX3D !== 'undefined') {
        VFX3D.sonicCone3D(chestOf(f), tDir, '#7be9ff', { scale: 1.45, dur: .42 });
        VFX3D.slashArc3D(chestOf(f), f.yaw, '#7be9ff', { scale: 1.5, tilt: .55, dir: 1, dur: .28 });
      }
      skyWindSet(.52, 860);
      sfx('tsb_glint', f.pos, .95);
      sfx('tsb_spin', f.pos, .92);
      sfx('an_swing_heavy', f.pos, .95);
      sfx('an_pierce', f.pos, 1.0);
      sfx('an_thunder', f.pos, .90);
      if (f.isPlayer) { camWarp(.68, 1); G.shake = Math.max(G.shake, .34); G.linesI = 1; }
    };

    const MAX_DUR = T_PREP + T_LEAP + AIM_MAX + T_BARRAGE + T_DROP + .6;
    f.iframes = Math.max(f.iframes, MAX_DUR);

    startAction(f, {
      name: 'javiSpearArmy',
      bbClip: 'awk2_ejercito_prep',
      bbTime: 0,
      dur: MAX_DUR,
      noControl: true,
      armor: true,
      aim: true,
      speedMul: 0,
      eyes: true,
      flags: {},
      ghostT: 0,
      onNet(ev) {
        if (!ev || ev.m !== 'sa') return;
        targetPos.set(+ev.x || targetPos.x, groundAt(+ev.x || targetPos.x, +ev.z || targetPos.z), +ev.z || targetPos.z);
        if (isFinite(+ev.yw)) f.yaw = +ev.yw;
        st.netLaunched = true;
        if (st.phase === 'prep' || st.phase === 'leap') {
          launchToSky();
          st.skyPos.set(startPos.x, baseY + SKY_H, startPos.z);
          f.pos.copy(st.skyPos);
          spawnArmy();
          hoverGroup.visible = true;
          retGroup.visible = true;
        }
        retGroup.position.set(targetPos.x, targetPos.y + .08, targetPos.z);
        if (st.phase === 'aim' || st.phase === 'leap' || st.phase === 'prep') launchBarrage();
      },
      tick(a, t, dt) {
        st.pt += dt;

        // =====================================================================
        // FASE 0: PREPARACIÓN FÍSICA Y MENTAL (1.60s -> saltitos + respiro + resorte)
        // =====================================================================
        if (st.phase === 'prep') {
          a.bbClip = 'awk2_ejercito_prep';
          a.bbTime = Math.min(T_PREP, st.pt);
          f.pos.set(startPos.x, baseY, startPos.z);
          f.vel.set(0, 0, 0);
          f.onGround = true;

          if (!st.hop1Done && st.pt >= .35) {
            st.hop1Done = true;
            sfx('step', f.pos, .70);
            animeDustRing(f.pos, 7, 1.3, '#b8d8eb');
          }
          if (!st.hop2Done && st.pt >= .63) {
            st.hop2Done = true;
            sfx('step', f.pos, .78);
            animeDustRing(f.pos, 8, 1.5, '#b8d8eb');
          }
          if (!st.breathDone && st.pt >= .84) {
            st.breathDone = true;
            if (typeof VFX3D !== 'undefined' && VFX3D.breathPuff3D) VFX3D.breathPuff3D(chestOf(f).clone().add(new V3(0, .28, 0)), fwd(f.yaw), '#a8ecff', { scale: .9 });
            ringAt(chestOf(f), '#7be9ff', 2.4, .28);
            sfx('an_charge', f.pos, .48);
            popText(chestOf(f), '…Respirar…', '#9fe4ff', 18);
          }
          if (!st.coilDone && st.pt >= 1.28) {
            st.coilDone = true;
            ringAt(startPos.clone().add(new V3(0, .08, 0)), '#38c8ff', 3.4, .34);
            animeDustRing(startPos, 11, 2.2, '#7be9ff');
            sfx('tsb_charge', f.pos, .88);
          }

          if (st.pt >= T_PREP) {
            st.phase = 'leap';
            st.pt = 0;
            launchToSky();
          }
          return;
        }

        // =====================================================================
        // FASE 1: SALTO A LAS NUBES (0.90s -> Y ≈ 54m)
        // =====================================================================
        if (st.phase === 'leap') {
          a.bbClip = 'awk2_ejercito_salto';
          a.bbTime = Math.min(.70, st.pt * .78);
          const u = clamp(st.pt / T_LEAP, 0, 1);
          const ez = 1 - Math.pow(1 - u, 3);
          f.pos.set(startPos.x, baseY + ez * SKY_H, startPos.z);
          f.vel.set(0, 0, 0);
          f.onGround = false;
          a.ghostT += dt;
          if (u > .14 && a.ghostT >= .055) {
            a.ghostT = 0;
            ghost(f, '#7be9ff', .46, .18);
            animeNeedles(f.pos, col, { n: 3, dir: new V3(0, -1, 0), speed: 16, len: 1.4, spread: .38, dur: .18 });
          }
          if (u > .55 && !cloudGroup.visible) {
            cloudGroup.visible = true;
            sfx('tsb_whoosh', f.pos, .85);
            if (typeof VFX3D !== 'undefined') VFX3D.sonicCone3D(f.pos, new V3(0, 1, 0), '#ffffff', { scale: 1.6, dur: .40 });
            ringAt(new V3(startPos.x, baseY + SKY_H - 4, startPos.z), '#ffffff', 10.5, .45);
          }

          if (st.pt >= T_LEAP) {
            st.phase = 'aim';
            st.pt = 0;
            st.skyPos.copy(f.pos);
            spawnArmy();
            hoverGroup.visible = true;
            retGroup.visible = true;
            retGroup.position.set(targetPos.x, targetPos.y + .08, targetPos.z);
            skyWindSet(.30, 540);
            sfx('tsb_charge', f.pos, .95);
            sfx('an_elec_charge', f.pos, 1.0);
            sfx('an_shing', f.pos, 1.0);
            sfx('tsb_glint', f.pos, .85);
            ringAt(chestOf(f), '#7be9ff', 6.2, .38);
            if (f.isPlayer) {
              cam.yaw = f.yaw;
              cam.pitch = .55;
              popText(chestOf(f), 'MUEVE CÁMARA APUNTAR · CLIC LANZAR', '#7be9ff', 22);
            }
          }
          return;
        }

        // =====================================================================
        // FASE 2: SUSPENSIÓN ÉPICA EN EL AIRE + EJÉRCITO DE 16 LANZAS + APUNTADO
        // =====================================================================
        if (st.phase === 'aim') {
          a.bbClip = 'awk2_ejercito_lanzar';
          a.bbTime = .12 + Math.sin(st.pt * 5) * .08;
          f.pos.set(st.skyPos.x, st.skyPos.y + Math.sin(st.pt * 3.8) * .32, st.skyPos.z);
          f.vel.set(0, 0, 0);
          f.onGround = false;

          // Efecto limpio de estar suspendido en el aire (anillos giratorios + partículas + arcos, sin rocas en el lente)
          hoverGroup.position.set(f.pos.x, f.pos.y - .18, f.pos.z);
          hoverRing1.rotation.z += dt * 4.5;
          hoverRing2.rotation.z -= dt * 6.5;
          const pulse = 1 + Math.sin(st.pt * 9) * .12;
          hoverRing1.scale.setScalar(pulse);

          st.airFxT += dt;
          if (st.airFxT >= .09) {
            st.airFxT = 0;
            // Partículas de viento hacia abajo sosteniendo a Javi + chispas alrededor del ejército
            const a1 = rand(0, TAU), r1 = rand(.9, 2.2);
            animeNeedles(new V3(f.pos.x + Math.cos(a1) * r1, f.pos.y + rand(-.2, 1.8), f.pos.z + Math.sin(a1) * r1), '#7be9ff', { n: 2, dir: new V3(0, -1, 0), speed: 12, len: 1.1, spread: .32, dur: .22 });
            if (Math.random() < .42 && st.spears.length) {
              const sp = st.spears[Math.floor(Math.random() * st.spears.length)];
              animeLightning(chestOf(f), sp.mesh.position, '#7be9ff', { dur: .12, segs: 7, thick: .024, branches: 1 });
            }
          }

          for (const cp of cloudPuffs) {
            const push = Math.min(3.8, st.pt * 1.4);
            cp.m.position.x = startPos.x + Math.cos(cp.ang) * (cp.rr + push);
            cp.m.position.z = startPos.z + Math.sin(cp.ang) * (cp.rr + push);
          }

          if (f.isPlayer) {
            // Apuntado 100% con la cámara (mouse / giro de vista):
            // cam.yaw rota 360° y cam.pitch [-0.35..1.20] controla la distancia (arriba = lejos, abajo = cerca)
            const pNorm = clamp((cam.pitch + .35) / 1.55, 0, 1);
            const aimPitch = .86 + pNorm * .62;
            const headY = st.skyPos.y + 1.65;
            const dist = clamp((headY - baseY) / Math.tan(aimPitch), 4.0, 46.0);
            const aimF = fwd(cam.yaw);
            targetPos.x = st.skyPos.x + aimF.x * dist;
            targetPos.z = st.skyPos.z + aimF.z * dist;
          } else if (f.remote) {
            if (!st.netLaunched) {
              const pNorm = clamp(((typeof f._netPitch === 'number' ? f._netPitch : .4) + .35) / 1.55, 0, 1);
              const aimPitch = .86 + pNorm * .62;
              const dist = clamp(((st.skyPos.y + 1.65) - baseY) / Math.tan(aimPitch), 4.0, 46.0);
              const aimF = fwd(f.yaw);
              targetPos.x = st.skyPos.x + aimF.x * dist;
              targetPos.z = st.skyPos.z + aimF.z * dist;
            }
          } else {
            const tg = pickTarget(f);
            if (tg && tg.alive) {
              targetPos.x += (tg.pos.x - targetPos.x) * Math.min(1, dt * 6);
              targetPos.z += (tg.pos.z - targetPos.z) * Math.min(1, dt * 6);
            }
          }
          const dFromStart = Math.hypot(targetPos.x - startPos.x, targetPos.z - startPos.z);
          if (dFromStart > 46) {
            targetPos.x = startPos.x + (targetPos.x - startPos.x) * (46 / dFromStart);
            targetPos.z = startPos.z + (targetPos.z - startPos.z) * (46 / dFromStart);
          }
          const dArena = Math.hypot(targetPos.x, targetPos.z);
          if (dArena > ARENA - 4) {
            targetPos.x *= (ARENA - 4) / dArena;
            targetPos.z *= (ARENA - 4) / dArena;
          }
          targetPos.y = groundAt(targetPos.x, targetPos.z);

          if (f.isPlayer) {
            f.yaw += wrapA(cam.yaw - f.yaw) * Math.min(1, dt * 14);
          } else if (!f.remote && Math.hypot(targetPos.x - f.pos.x, targetPos.z - f.pos.z) > .8) {
            const wy = Math.atan2(targetPos.x - f.pos.x, targetPos.z - f.pos.z);
            f.yaw += wrapA(wy - f.yaw) * Math.min(1, dt * 8);
          }

          const rem = clamp(1 - st.pt / AIM_MAX, 0, 1);
          retGroup.position.set(targetPos.x, targetPos.y + .08, targetPos.z);
          retOuter.rotation.z += dt * 2.4;
          retTime.scale.setScalar(.40 + rem * 4.0);
          beamMat.opacity = .14 + Math.sin(st.pt * 10) * .05;

          const dir = fwd(f.yaw), R = rightOf(f.yaw);
          for (const sp of st.spears) {
            const sc = Math.min(1.12, st.pt / .24);
            sp.mesh.scale.setScalar(sc);
            const bob = Math.sin(st.pt * 5.0 + sp.phase) * .26;
            sp.mesh.position.set(
              f.pos.x + R.x * sp.ox + dir.x * sp.oz,
              f.pos.y + sp.oy + bob,
              f.pos.z + R.z * sp.ox + dir.z * sp.oz
            );
            sp.mesh.lookAt(targetPos.x, targetPos.y + .5, targetPos.z);
          }

          st.hoverSfxT += dt;
          if (st.hoverSfxT >= .55) {
            st.hoverSfxT = 0;
            sfx('an_zap', f.pos, .36);
          }

          const confirm = f.isPlayer
            ? (st.pt > .38 && (mouse.left || keys[BINDS.jump] || pressed.has(BINDS.skill2)))
            : f.remote ? !!st.netLaunched : (st.pt >= .95);
          if (confirm || st.pt >= (f.remote ? AIM_MAX + .4 : AIM_MAX)) {
            sendActionNet(f, { m: 'sa', x: r2(targetPos.x), z: r2(targetPos.z), yw: r2(f.yaw) });
            launchBarrage();
          }
          return;
        }

        // =====================================================================
        // FASE 3: LANZAMIENTO Y LLUVIA DEL EJÉRCITO DE 16 LANZAS (1.68s)
        // =====================================================================
        if (st.phase === 'barrage') {
          a.bbClip = 'awk2_ejercito_lanzar';
          a.bbTime = Math.min(1.35, .26 + st.pt * .68);
          f.pos.set(st.skyPos.x, st.skyPos.y + Math.sin(st.pt * 3) * .15, st.skyPos.z);
          f.vel.set(0, 0, 0);
          f.onGround = false;
          hoverGroup.position.set(f.pos.x, f.pos.y - .18, f.pos.z);
          hoverRing1.rotation.z += dt * 5.5;

          if (st.pt >= .12) {
            const wantLaunched = Math.min(N_SPEARS, Math.floor((st.pt - .12) / .066) + 1);
            while (st.launchedCount < wantLaunched) {
              const sp = st.spears[st.launchedCount++];
              sp.state = 'fly';
              sp.startP.copy(sp.mesh.position);
              const isCenter = st.launchedCount > N_SPEARS - 3;
              const ang = rand(0, TAU), rr = isCenter ? rand(0, 1.5) : rand(1.1, 6.0);
              const ex = targetPos.x + Math.cos(ang) * rr;
              const ez = targetPos.z + Math.sin(ang) * rr;
              sp.endP.set(ex, groundAt(ex, ez), ez);
              sp.flyT = 0;
              sp.flyDur = rand(.26, .36);
              sp.mesh.lookAt(sp.endP);
              sfx(st.launchedCount % 2 === 0 ? 'an_spear_fall' : 'tsb_whoosh', sp.startP, .52);
            }
          }

          for (const sp of st.spears) {
            if (sp.state === 'fly') {
              sp.flyT += dt;
              const u = clamp(sp.flyT / sp.flyDur, 0, 1);
              sp.mesh.position.lerpVectors(sp.startP, sp.endP, u * u);
              if (u >= 1) {
                sp.state = 'stuck';
                sp.mesh.position.copy(sp.endP);
                ringAt(new V3(sp.endP.x, sp.endP.y + .06, sp.endP.z), col, 2.5, .24);
                animeHitFlare(new V3(sp.endP.x, sp.endP.y + .35, sp.endP.z), new V3(0, 1, 0), '#7be9ff', { size: 1.25, dur: .14 });
                animeNeedles(sp.endP, col, { n: 5, dir: new V3(0, 1, 0), speed: 12, len: .9, spread: .55, dur: .18 });
                sfx('tsb_spear_plant', sp.endP, .55);
                sfx('an_zap', sp.endP, .48);
                if (f.isPlayer) G.shake = Math.max(G.shake, .18);
                for (const g of enemiesOf(f)) {
                  if (!g.alive || g.iframes > 0) continue;
                  const d = Math.hypot(g.pos.x - sp.endP.x, g.pos.z - sp.endP.z);
                  if (d <= 3.0 && Math.abs(g.pos.y - sp.endP.y) <= 2.8) {
                    applyHit(f, g, { dmg: 5, kb: 2.5, up: 1.8, stun: .30, hitstop: .01, shake: .12, color: col });
                  }
                }
              }
            }
          }

          if (st.pt >= T_BARRAGE) {
            st.phase = 'drop';
            st.pt = 0;
            retGroup.visible = false;
            cloudGroup.visible = false;
            hoverGroup.visible = false;
            st.dropStart = f.pos.clone();
            const dDir = targetPos.clone().sub(f.pos).normalize();
            if (typeof VFX3D !== 'undefined') VFX3D.sonicCone3D(f.pos, dDir, '#7be9ff', { scale: 1.5, dur: .45 });
            skyWindSet(.92, 1550);
            sfx('an_meteor', f.pos, 1.0);
            sfx('an_pierce', f.pos, 1.0);
            sfx('tsb_whoosh', f.pos, 1.0);
            if (f.isPlayer) { camWarp(.60, -1); G.linesI = 1; }
          }
          return;
        }

        // =====================================================================
        // FASE 4: CAÍDA METEÓRICA -> CRÁTER 3D ÉPICO CON PIEDRAS Y LOSAS! (1.20s)
        // =====================================================================
        a.bbClip = 'awk2_ejercito_caida';
        a.bbTime = Math.min(1.10, st.pt * .92);
        const T_IMPACT = .45;
        if (!st.dropImpactDone) {
          const u = clamp(st.pt / T_IMPACT, 0, 1);
          f.pos.lerpVectors(st.dropStart, targetPos, u * u);
          f.vel.set(0, 0, 0);
          f.onGround = false;
          a.ghostT += dt;
          if (a.ghostT >= .04) {
            a.ghostT = 0;
            ghost(f, '#7be9ff', .50, .18);
            animeNeedles(f.pos, '#7be9ff', { n: 3, dir: new V3(0, 1, 0), speed: 18, len: 1.4, spread: .35, dur: .16 });
          }

          if (u >= 1) {
            st.dropImpactDone = true;
            const gp = new V3(targetPos.x, groundAt(targetPos.x, targetPos.z), targetPos.z);
            f.pos.copy(gp);
            f.onGround = true;

            for (const sp of st.spears) scene.remove(sp.mesh);
            st.spears.length = 0;

            // CRÁTER 3D VOLUMÉTRICO + PIEDRAS Y LOSAS + 6 RAYOS (rápido y sin tirones!)
            crackDecal(new V3(gp.x, gp.y + .02, gp.z), 7.2);
            if (typeof VFX3D !== 'undefined') {
              VFX3D.awakenBurst3D(gp, col, { scale: 1.55, dur: 1.05 });
              VFX3D.pillar3D(gp, col, { height: 24, radius: 1.85, dur: .78 });
              VFX3D.slashArc3D(new V3(gp.x, gp.y + 1.2, gp.z), f.yaw, '#7be9ff', { scale: 2.0, tilt: -.12, dir: -1, dur: .32 });
            }
            animeHitFlare(new V3(gp.x, gp.y + .55, gp.z), new V3(0, 1, 0), '#ffffff', { heavy: true, size: 3.6, cross: true });
            animeDustRing(gp, 24, 6.8, '#8d99a8');
            spawnCraterDebris(gp);
            for (let i = 0; i < 6; i++) {
              const ang = (i / 6) * TAU, rr = rand(3.0, 5.8);
              const sp = new V3(gp.x + Math.cos(ang) * rr, gp.y, gp.z + Math.sin(ang) * rr);
              animeLightning(new V3(sp.x + rand(-1.2, 1.2), gp.y + 22, sp.z + rand(-1.2, 1.2)), sp, col, { dur: .30, segs: 11, thick: .042, branches: 2 });
            }
            if (f.isPlayer) {
              impactFrame(col, .10);
              screenFlash(.22);
              camWarp(1.08, 1);
              G.fovKick = Math.max(G.fovKick, 18);
              G.shake = Math.max(G.shake, .88);
              G.linesI = 1;
            }
            skyWindStop();
            sfx('tsb_boom_epic', gp, 1.0);
            sfx('an_explosion', gp, 1.0);
            sfx('an_thunder', gp, 1.0);
            sfx('an_debris', gp, .95);
            sfx('tsb_spear_plant', gp, .95);
            worldDamage(gp, 7.0, 2.4, f);

            for (const g of enemiesOf(f)) {
              if (!g.alive || g.iframes > 0) continue;
              const d = Math.hypot(g.pos.x - gp.x, g.pos.z - gp.z);
              if (d <= 7.2 && Math.abs(g.pos.y - gp.y) <= 4.0) {
                const kDir = d > 1e-3 ? new V3((g.pos.x - gp.x) / d, 0, (g.pos.z - gp.z) / d) : fwd(f.yaw);
                applyHit(f, g, { dmg: 28, kb: 22, up: 10.5, ragdoll: 1.3, guardBreak: true, hitstop: .08, shake: .55, color: col, dir: kDir });
              }
            }
          }
          return;
        }

        f.vel.x *= Math.exp(-14 * dt);
        f.vel.z *= Math.exp(-14 * dt);
        if (st.pt >= T_DROP) a.dur = a.t;
      },
      onEnd() {
        cleanup();
        f.pos.y = groundAt(f.pos.x, f.pos.z);
        f.onGround = true;
      },
    });
  };
});
