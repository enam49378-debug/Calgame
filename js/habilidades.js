// GENERADO por tools/actualizar_personajes.py  ·  NO editar a mano
// El código de cada habilidad vive en personajes/<id>/Skills/Code/<habilidad>/*.js y Skills/Ulti/Code/*.js
// game.js ejecuta esta función con todo lo suyo a mano (sin dejarlo accesible desde la consola).
(window.CF_HABILIDADES = window.CF_HABILIDADES || []).push(function (A) {
  with (A) {
    const CF = { mover: function (nombre, fn) { MOVES[nombre] = fn; }, habilidad: function (nombre, fab) { MOVES[nombre] = fab(); } };

/* ===== personajes/javi/Skills/Code/Cadena de Lanza/javiSpearArmy.js ===== */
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

/* ===== personajes/javi/Skills/Code/Destello Negro/blackFlash.js ===== */
/* Habilidad: Destello Negro  ·  personaje: javi  ·  movimiento: blackFlash
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('blackFlash', function (f, o) {
    const open2 = t => t > T - .34 && t < T + .22 && Math.floor(t * 30) % 2 === 0, T = .75, set = new Set(), st = { aiOK: Math.random() < .5, ok: false, early: false, done: false, open: false };
    startAction(f, {
      name: 'bflash', dur: 1.3, aim: true, speedMul: .12, anim: [[0, 'windup', 800], [.45, 'windup', 300], [T - .04, 'mega', 1700]],
      start: () => sfx('an_zap', f.pos, .5),
      tick: (a, t) => {
        const press = bfInput(f, o.slot), F = fwd(f.yaw);
        if (t < T - .2 && Math.random() < .8) emit(f.pos.x + F.x * .8 + rand(-.4, .4), f.pos.y + 1.1 + rand(-.3, .3), f.pos.z + F.z * .8 + rand(-.4, .4), rand(-1, 1), rand(0, 1), rand(-1, 1), Math.random() < .5 ? '#14141c' : '#ff2a3c', .16, .35, 0, 3);
        if (t >= T - .34 && !st.open) { st.open = true; if (f.isPlayer) { popText(chestOf(f), '¡AHORA!', '#ffffff', 30); G.slowT = 1.1; } ringAt(front(f, 1.1, 1.3), '#ffffff', 2.8, .35); sfx('an_zap', f.pos, .6); }   // cámara lenta mientras dura la ventana
        if (open2(t)) ringAt(front(f, 1.1, 1.3), '#ff2a3c', 1.4 + (T - t) * 4, .12);
        if (!st.done && press) { if (t >= T - .3 && t <= T + .22) st.ok = true; else if (t < T - .3) st.early = true; }
        if (!f.isPlayer && t >= T - .05 && st.aiOK) st.ok = true;
        if (t >= T + .2 && !st.done) { st.done = true; if (f.isPlayer) G.slowT = 0; bfStrike(f, o, set, st.ok && !st.early, o.dmg || 26); }
      },
    });
  });

/* ===== personajes/javi/Skills/Code/Destellos Encadenados/bf3.js ===== */
/* Habilidad: Destellos Encadenados  ·  personaje: javi  ·  movimiento: bf3
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// ---- sin lanza y despierto ----
CF.mover('bf3', function (f, o) {
    const beats = [.5, 1.1, 1.7], st = beats.map(() => ({ ok: Math.random() < .45, in: false, early: false, open: false, done: false })), set = [new Set(), new Set(), new Set()];
    startAction(f, {
      name: 'bf3', dur: 2.35, aim: true, speedMul: .25,
      anim: [[0, 'windup', 800], [.34, 'mega', 1700], [.62, 'windup', 900], [.94, 'mega', 1700], [1.2, 'windup', 900], [1.54, 'mega', 1700]],
      tick: (a, t) => {
        const press = bfInput(f, o.slot);
        beats.forEach((T, i) => {
          const s = st[i]; if (s.done) return;
          if (t >= T - .16 && !s.open) { s.open = true; if (f.isPlayer) popText(chestOf(f), '¡DESTELLO!', '#ff4a5a', 26 + i * 3); ringAt(front(f, 1.1, 1.3), '#ffffff', 2.4, .2); sfx('an_zap', f.pos, .6); }
          const active = t >= T - .16 && t <= T + .12 && (i === 0 || st[i - 1].done);
          if (press && active) s.in = true; else if (press && t < T - .16 && t > (i ? beats[i - 1] + .1 : 0)) s.early = true;
          if (!f.isPlayer && t >= T - .05 && s.ok) s.in = true;
          if (t >= T) { s.done = true; f.vel.x += fwd(f.yaw).x * 2; f.vel.z += fwd(f.yaw).z * 2; bfStrike(f, o, set[i], true, i === 2 ? 30 : 18, i === 2); }   /* en la ulti siempre sale */
        });
      },
    });
  });

/* ===== personajes/javi/Skills/Code/Embestida/lunge.js ===== */
/* Habilidad: Lanza Relámpago (TSB Combo Extender + Air Variant + Genshin Anime VFX)  ·  personaje: javi  ·  movimiento: lunge */
CF.mover('lunge', function (f, o) {
    const col = o.color || f.ch.color;
    const spearPt = zOff => {
      if (!f.model || !f.model.root) return chestOf(f);
      f.model.root.updateMatrixWorld(true);
      return f.spear && f.spearOut ? f.spear.localToWorld(new V3(0, 0, zOff * PX)) : chestOf(f);
    };

    // VARIANTE COMBO 4 -> 1: Picado Relámpago desde el salto de Picado del Dragón
    const s4Link = (!f.onGround || f._netS4Link) && G.time <= (f.s4LinkUntil || 0);
    f.s4LinkUntil = 0;
    const s4Ctx = f.s4LinkCtx || null;
    f.s4LinkCtx = null;
    if (s4Link) {
      const smooth = u => { const c = clamp(u, 0, 1); return c * c * (3 - 2 * c); };
      const resolveDiveAim = () => {
        const F0 = fwd(f.yaw);
        let best = (s4Ctx && s4Ctx.direct && s4Ctx.direct.alive && dist2d(f, s4Ctx.direct) < 20) ? s4Ctx.direct : null;
        let bestScore = 1e9;
        for (const g of enemiesOf(f)) {
          if (!g.alive) continue;
          const gp = chestOf(g);
          const dx = gp.x - f.pos.x, dz = gp.z - f.pos.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 20) continue;
          const dot = dist > 0.01 ? (dx * F0.x + dz * F0.z) / dist : 1;
          const nearAim = s4Ctx && s4Ctx.aimPt ? Math.hypot(gp.x - s4Ctx.aimPt.x, gp.z - s4Ctx.aimPt.z) : 99;
          if (dot < 0.05 && nearAim > 5.0) continue;
          const sc = dist * (1.25 - Math.max(0, dot) * 0.5) + (nearAim < 4.5 ? -3.0 : 0);
          if (sc < bestScore) { bestScore = sc; best = g; }
        }
        if (best) {
          const bp = chestOf(best);
          const cp = clampArena(new V3(bp.x, bp.y, bp.z), 0.9);
          return { pt: new V3(cp.x, groundAt(cp.x, cp.z, bp.y + 0.6), cp.z), target: best };
        }
        if (s4Ctx && s4Ctx.aimPt && Math.hypot(s4Ctx.aimPt.x - f.pos.x, s4Ctx.aimPt.z - f.pos.z) < 18) {
          const cp = clampArena(new V3(s4Ctx.aimPt.x, s4Ctx.aimPt.y, s4Ctx.aimPt.z), 0.9);
          return { pt: new V3(cp.x, groundAt(cp.x, cp.z, cp.y + 0.6), cp.z), target: null };
        }
        const hDist = clamp(4.5 + Math.max(0, f.pos.y - groundAt(f.pos.x, f.pos.z, f.pos.y + 0.5)) * 0.85, 4.5, 13.5);
        const p = clampArena(new V3(f.pos.x + F0.x * hDist, f.pos.y, f.pos.z + F0.z * hDist), 0.9);
        return { pt: new V3(p.x, groundAt(p.x, p.z, f.pos.y + 0.6), p.z), target: null };
      };

      const diveInfo = resolveDiveAim();
      let tgtPt = diveInfo.pt;
      const aimTarget = diveInfo.target;
      let launched = false, landed = false, landT = -1, trailT = 0;
      let caughtAir = null, comboTg = null, comboReleased = false;
      let beat2Done = false, beat3Done = false, beat4Done = false, finisherDone = false;
      const airSet = new Set();

      const releaseAir = () => {
        grabVictimRelease(f, caughtAir);
        caughtAir = null;
      };
      const releaseComboVictim = () => {
        comboReleased = true;
        grabVictimRelease(f, comboTg);
      };
      const trigger41Finisher = (g, pos, Fdir, label) => {
        if (finisherDone || !g) return;
        finisherDone = true;
        const gc = chestOf(g);
        animeImpactSequence('#7ef6ff');
        animeGroundSeal(pos, '#ffd86b', 4.6, 1.4);
        lightColumn(pos, '#ffd86b', 24, { r: 2.8, dur: .65 });
        hab4ComboFinisher(gc, Fdir, '#ffd86b');
        popText(gc, label || '¡TORMENTA DEL DRAGÓN!', '#ffd86b', 28);
        if (f.isPlayer) G.slowT = Math.max(G.slowT || 0, .28);
      };
      const alignComboVictim = (dt2) => {
        if (!comboTg || comboReleased || !comboTg.alive) return;
        const k = Math.max(0, act41.t - landT);
        const Fdir = fwd(f.yaw);
        const gap = k < 0.78 ? 1.65 : 1.65 + smooth((k - 0.78) / 0.14) * 0.45;
        const vx = f.pos.x + Fdir.x * gap, vz = f.pos.z + Fdir.z * gap;
        comboTg.pos.set(vx, groundAt(vx, vz, comboTg.pos.y + 0.6), vz);
        comboTg.yaw = f.yaw + Math.PI;
        comboTg.vel.set(0, 0, 0);
        comboTg.stun = Math.max(comboTg.stun, 1.5);
        if (comboTg.choreTrack && comboTg.anim) {
          comboTg.anim.bbR6 = true;
          comboTg.anim.play(comboTg.choreTrack, Math.min(1.44, k), dt2, true);
          comboTg.choreTime = k;
          comboTg.choreFrame = G.time;
        }
        if (comboTg.model && comboTg.model.root) {
          comboTg.model.root.position.copy(comboTg.pos);
          comboTg.model.root.rotation.y = comboTg.yaw;
          comboTg.model.root.updateMatrixWorld(true);
        }
      };

      const enterCombo41 = (tg, yawAim, landTime) => {
        landed = true;
        landT = landTime;
        if (isFinite(yawAim)) f.yaw = yawAim;
        comboTg = tg;
        comboReleased = false;
        act41.ghost = false;
        act41.speedMul = 0;
        act41.armor = true;
        act41.postPose = (_act, _t, dt2) => alignComboVictim(dt2);
        grabVictimStart(f, tg, 'habilidad_4_combo_victima', 2.1);
        act41.bbClip = 'habilidad_4_combo_remate';
        act41.bbStart = landTime;
        act41.dur = landTime + 1.44;
        popText(chestOf(f), '¡CADENA DEL DRAGÓN!', '#7ef6ff', 22);
      };

      const act41 = {
        name: 'lunge', bbClip: 'habilidad_4_combo_picado', bbStart: 0, dur: 1.15, aim: true, noControl: true, lockYaw: true, ghost: true,
        onNet(ev) {
          if (!ev) return;
          if (ev.m === 'l4c') {
            const tg = fighterByNetId(ev.v);
            if (tg && tg.alive) enterCombo41(tg, +ev.yw, landed ? landT : act41.t);
          } else if (ev.m === 'l4f') {
            const tg = fighterByNetId(ev.v) || f;
            trigger41Finisher(tg, new V3(+ev.px || f.pos.x, +ev.py || f.pos.y, +ev.pz || f.pos.z), fwd(f.yaw), '¡PICADO RELÁMPAGO!');
          }
        },
        start: () => {
          f.yaw = yawTo(f, { pos: tgtPt });
          f.vel.y = Math.max(f.vel.y, 3.0);
          f.vel.x *= .22; f.vel.z *= .22;
          sfx('an_meteor', f.pos); sfx('an_elec_charge', f.pos, .65);
          const p0 = chestOf(f), F0 = fwd(f.yaw);
          const aimDir = tgtPt.clone().sub(p0).normalize();
          hab4AirCharge(p0, '#ffd86b', .22, { aimDir });
          animeSigilFlash(p0, '#7ef6ff', { r: 2.55, dur: .28, mode: 'vert', yaw: f.yaw });
          hab4TargetMark(tgtPt, '#ffd86b', 4.1, .45);
          animeSparkles(p0, '#ffd86b', { n: 12, dir: F0, speed: 6.5, spread: 1.5, size: .55, dur: .42 });
          animeSpearRibbon(() => spearPt(24), () => spearPt(6), '#ffd86b', .68);
          popText(p0, '¡PICADO RELÁMPAGO!', '#ffd86b', 22);
        },
        tick: (a, t, dt) => {
          const F = fwd(f.yaw);
          if (!landed) {
            if (t >= 0.09) {
              if (!launched) {
                launched = true;
                const p0 = chestOf(f);
                const diveDir = tgtPt.clone().sub(p0).normalize();
                animePierce(p0, diveDir, '#7ef6ff', { len: 4.5, r: 1.05, dur: .28, needles: 12 });
                animeLightning(p0, front(f, 2.8, -.45), '#ffd86b', { dur: .20, segs: 8, thick: .034, branches: 2 });
              }
              if (aimTarget && aimTarget.alive) {
                const bp = chestOf(aimTarget);
                const cp = clampArena(new V3(bp.x, bp.y, bp.z), 0.9);
                tgtPt = new V3(cp.x, groundAt(cp.x, cp.z, bp.y + 0.6), cp.z);
              }
              const dx = tgtPt.x - f.pos.x, dz = tgtPt.z - f.pos.z;
              const hDist = Math.hypot(dx, dz);
              const floorY = groundAt(f.pos.x, f.pos.z, f.pos.y + 0.5);
              const height = Math.max(0.4, f.pos.y - tgtPt.y);
              const fallT = clamp(height / 30, 0.12, 0.44);
              const hSpd = hDist > 0.35 ? clamp(hDist / fallT, 10, 29) : 0;
              if (hDist > 0.35) {
                f.yaw = angLerp(f.yaw, Math.atan2(dx, dz), Math.min(1, dt * 16));
                const dF = new V3(dx / hDist, 0, dz / hDist);
                f.vel.x = dF.x * hSpd; f.vel.z = dF.z * hSpd;
              } else {
                f.vel.x *= .4; f.vel.z *= .4;
              }
              f.vel.y = -30;

              trailT -= dt;
              if (trailT <= 0) {
                trailT = .04;
                const tip = spearPt(24);
                const dVec = new V3(f.vel.x, f.vel.y, f.vel.z).normalize();
                ghost(f, '#6ef3ff', .32, .16);
                hab4MeteorTrail(tip, dVec, '#ffd86b', 3.4);
                animeLightning(tip, chestOf(f), '#9ef9ff', { dur: .12, segs: 5, thick: .024, branches: 1 });
              }

              // Enganche aéreo en plena caída: si atraviesa un enemigo suspendido, lo clava hasta el cráter
              if (!f.remote) {
                if (!caughtAir) {
                  const probe = front(f, 0.95, 0.65);
                  for (const g of enemiesOf(f)) {
                    if (!g.alive || g.iframes > 0) continue;
                    if (chestOf(g).distanceTo(probe) < 1.95 + (g.hitR || 0)) {
                      const resAir = applyHit(f, g, { dmg: 3.5, stun: 1.6, kb: 0, up: 0, otg: true, dir: F, color: '#7ef6ff', set: airSet, hitstop: .035, shake: .20, sound: 'm1_1' });
                      animeHitFlare(chestOf(g), new V3(F.x, -1, F.z), '#ffd86b', { heavy: false, size: 2.1, dur: .22 });
                      if (resAir === true && g.alive && !g.isBoss) {
                        caughtAir = g;
                        grabVictimStart(f, g, null, 1.8);
                      }
                      break;
                    }
                  }
                } else if (caughtAir.alive) {
                  const carryPt = front(f, 1.35, 0);
                  const cFloor = groundAt(carryPt.x, carryPt.z, f.pos.y + 0.5);
                  caughtAir.pos.set(carryPt.x, Math.max(cFloor + 0.1, f.pos.y - 0.15), carryPt.z);
                  caughtAir.vel.set(0, 0, 0);
                  if (!caughtAir.remote) caughtAir.stun = Math.max(caughtAir.stun, 0.9);
                }
              }

              // Llegada al suelo: ¡IMPACTO DE CRÁTER + TRANSICIÓN A COMBO!
              if (t >= 0.12 && (f.onGround || f.pos.y <= floorY + 0.25 || t > 0.72)) {
                landed = true; landT = t;
                a.ghost = false; a.speedMul = 0;
                f.pos.y = floorY; f.vel.set(0, 0, 0); f.onGround = true;

                const gp = new V3(f.pos.x + F.x * 1.15, groundAt(f.pos.x + F.x * 1.15, f.pos.z + F.z * 1.15, f.pos.y + 0.6), f.pos.z + F.z * 1.15);
                hab4ComboSlam(gp, col, 4.1);
                if (typeof worldDamage === 'function') worldDamage(gp, 4.1, 1, 14, f.destPow || 1);
                sfx('an_explosion', gp); sfx('an_hit_heavy', gp); sfx('an_debris', gp, 1.0); shakeFrom(gp, .56);

                if (f.remote) {
                  a.bbClip = 'habilidad_4_combo_vacio';
                  a.bbStart = t;
                  a.dur = t + 0.52;
                  return;
                }

                let mainTg = null, mainDist = 1e9;
                if (caughtAir && caughtAir.alive && Math.hypot(caughtAir.pos.x - gp.x, caughtAir.pos.z - gp.z) <= 5.2) {
                  mainTg = caughtAir;
                } else {
                  for (const g of enemiesOf(f)) {
                    if (!g.alive) continue;
                    const c = chestOf(g);
                    const hd = Math.hypot(c.x - gp.x, c.z - gp.z), vd = Math.abs(c.y - gp.y);
                    if (hd <= 4.1 + (g.hitR || 0) && vd <= 3.6 && hd < mainDist) { mainDist = hd; mainTg = g; }
                  }
                }
                releaseAir();

                let chainedCombo = false;
                if (mainTg && mainTg.alive) {
                  const wasAlive = mainTg.alive;
                  if (mainTg.ragdoll > 0) mainTg.ragdoll = 0;
                  f.yaw = yawTo(f, mainTg);
                  const resMain = applyHit(f, mainTg, { dmg: 6.0, stun: 2.2, kb: 0, up: 0, guardBreak: true, otg: true, dir: fwd(f.yaw), color: '#7ef6ff', hitstop: .065, shake: .36, sound: 'm1_3' });
                  hab2ImpactPrism(chestOf(mainTg), fwd(f.yaw), '#ffd86b', { heavy: true, size: 2.6, dur: .28 });
                  if (resMain === true) {
                    f.lastM1Target = mainTg; f.lastM1Time = G.time;
                    if (wasAlive && !mainTg.alive) {
                      trigger41Finisher(mainTg, gp, fwd(f.yaw), '¡PICADO RELÁMPAGO!');
                      sendActionNet(f, { m: 'l4f', v: netFighterId(mainTg), px: r2(gp.x), py: r2(gp.y), pz: r2(gp.z) });
                    } else if (mainTg.alive && !mainTg.isBoss) {
                      chainedCombo = true;
                      enterCombo41(mainTg, f.yaw, t);
                      sendActionNet(f, { m: 'l4c', v: netFighterId(mainTg), yw: r2(f.yaw) });
                    }
                  }
                }

                // Onda expansiva a enemigos secundarios dentro del radio del cráter
                for (const g of enemiesOf(f)) {
                  if (!g.alive || g === mainTg) continue;
                  const c = chestOf(g);
                  const hd = Math.hypot(c.x - gp.x, c.z - gp.z), vd = Math.abs(c.y - gp.y);
                  if (hd <= 4.1 + (g.hitR || 0) && vd <= 3.6) {
                    const outD = new V3(g.pos.x - gp.x, 0, g.pos.z - gp.z);
                    if (outD.lengthSq() < .01) outD.copy(F);
                    const wasA = g.alive;
                    applyHit(f, g, { dmg: 10.5, kb: 12.5, up: 7.8, ragdoll: 1.15, guardBreak: true, otg: true, dir: outD, color: col, hitstop: .06, shake: .30, sound: 'm1_4' });
                    if (wasA && !g.alive && !finisherDone && !chainedCombo) trigger41Finisher(g, gp, outD, '¡PICADO RELÁMPAGO!');
                  }
                }

                if (!chainedCombo) {
                  a.bbClip = 'habilidad_4_combo_vacio';
                  a.bbStart = t;
                  a.dur = t + 0.52;
                }
              }
            }
            return;
          }

          // Fase 2: Beats sincronizados de `habilidad_4_combo_remate` (0.28s, 0.48s, 0.80s)
          if (!comboTg) return;
          const k = t - landT;
          const strikeSubHit = (hitOpts, fxFn) => {
            const cPos = front(f, 1.75, 1.15);
            const hitSet = new Set();
            const doOne = (g) => {
              if (!g || !g.alive || hitSet.has(g)) return;
              hitSet.add(g);
              if (g.ragdoll > 0 && !hitOpts.ragdoll) g.ragdoll = 0;
              const wasA = g.alive;
              const res = applyHit(f, g, hitOpts);
              if (res === true) {
                f.lastM1Target = g; f.lastM1Time = G.time;
                if (fxFn) fxFn(g);
                if (wasA && !g.alive && g === comboTg && !hitOpts.finalBeat) releaseComboVictim();
              }
            };
            if (comboTg.alive) doOne(comboTg);
            for (const g of enemiesOf(f)) {
              if (hitSet.has(g) || !g.alive) continue;
              if (chestOf(g).distanceTo(cPos) < 2.25 + (g.hitR || 0)) doOne(g);
            }
          };

          if (!beat2Done && k >= 0.28) {
            beat2Done = true;
            sfx('an_swing', f.pos, .92); sfx('an_zap', f.pos, .62);
            animeSlash(f, '#7ef6ff', { tilt: -.58, r: 2.65, w: .68, len: 2.9, dur: .24, dir: -1 });
            animeLightning(front(f, .8, .4), front(f, 2.3, 2.1), '#ffd86b', { dur: .18, segs: 7, thick: .030, branches: 1 });
            strikeSubHit({ dmg: 3.5, stun: 1.5, kb: 0, up: 0, otg: true, dir: F, color: '#7ef6ff', hitstop: .045, shake: .22, sound: 'm1_2' },
              g => hab2ImpactPrism(chestOf(g), F, '#ffd86b', { size: 1.9, dur: .22 }));
          }
          if (!beat3Done && k >= 0.48) {
            beat3Done = true;
            sfx('an_swing', f.pos, .95); sfx('an_zap', f.pos, .70);
            hab2RazorCross(f, '#6ef3ff', { tilt: .12, r: 2.75, dir: 1, dur: .26 });
            animeNeedles(front(f, 1.5, 1.2), '#ffd86b', { n: 8, dir: F, speed: 12, len: 1.4, spread: .5, dur: .22 });
            strikeSubHit({ dmg: 3.5, stun: 1.5, kb: 0, up: 0, otg: true, dir: F, color: col, hitstop: .05, shake: .24, sound: 'm1_3' },
              g => hab3CycloneCatch(chestOf(g), F, '#7ef6ff', { size: 2.1, dur: .24 }));
          }
          if (!beat4Done && k >= 0.80) {
            beat4Done = true;
            const tgSnap = comboTg;
            releaseComboVictim();
            sfx('an_thunder', f.pos, .85); sfx('an_hit_heavy', f.pos); sfx('an_zap', f.pos, .90);
            const gpFin = front(f, 1.75, 1.15);
            hab4ComboFinisher(gpFin, F, '#ffd86b');
            animeSlam(front(f, 1.65, 0), '#7ef6ff', { r: 3.3, shards: 8, needles: 12, fins: 8 });
            shakeFrom(f.pos, .48);
            const killed = [];
            const hitSet = new Set();
            const doFin = (g) => {
              if (!g || !g.alive || hitSet.has(g)) return;
              hitSet.add(g);
              const wasA = g.alive;
              const res = applyHit(f, g, { dmg: 7.5, kb: 24, up: 10.2, ragdoll: 1.75, guardBreak: true, otg: true, dir: F, color: '#ffd86b', hitstop: .095, shake: .48, sound: 'm1_4' });
              if (res === true) {
                hab2ImpactPrism(chestOf(g), F, '#ffd86b', { heavy: true, size: 3.1, dur: .34 });
                if (wasA && !g.alive) killed.push(g);
              }
            };
            if (tgSnap && tgSnap.alive) doFin(tgSnap);
            for (const g of enemiesOf(f)) {
              if (!g.alive || hitSet.has(g)) continue;
              if (chestOf(g).distanceTo(gpFin) < 2.6 + (g.hitR || 0)) doFin(g);
            }
            if (killed.length > 0) {
              trigger41Finisher(killed[0], killed[0].pos.clone(), F, '¡TORMENTA DEL DRAGÓN!');
            } else if (tgSnap) {
              popText(chestOf(tgSnap), '¡RELÁMPAGO DRAGÓN!', '#ffd86b', 24);
            }
          }
        },
        onEnd: () => {
          releaseAir();
          releaseComboVictim();
          f.vel.x *= .20; f.vel.z *= .20;
        },
      };
      startAction(f, act41);
      return;
    }

    // VARIANTE AÉREA: Suspensión con sigilo celeste -> picado meteórico diagonal rompe-guardia
    if (!f.onGround) {
      let landed = false, launched = false, trailT = 0;
      const airSet = new Set();
      startAction(f, {
        name: 'lunge', bbClip: 'habilidad_1_aerea', bbStart: 0, dur: .86, aim: true, noControl: true, lockYaw: true, ghost: true,
        start: () => {
          f.vel.y = Math.max(f.vel.y, 2.5);
          sfx('an_jump_air', f.pos); sfx('an_elec_charge', f.pos, .45);
          const F = fwd(f.yaw), p0 = chestOf(f);
          animeSigilFlash(p0, col, { r: 2.35, dur: .28, mode: 'vert', yaw: f.yaw });
          animeSparkles(p0, col, { n: 10, dir: new V3(0, 1, 0), speed: 6.2, spread: 1.5, size: .54, dur: .42 });
          animeSpearRibbon(() => spearPt(24), () => spearPt(7), '#4ae8ff', .60);
        },
        tick: (a, t, dt) => {
          const F = fwd(f.yaw);
          if (!landed && t >= .09) {
            if (!launched) {
              launched = true;
              const p0 = chestOf(f);
              animePierce(p0, new V3(F.x, -1.05, F.z), '#5ce8ff', { len: 3.9, r: .96, dur: .28, needles: 10 });
              animeLightning(p0, front(f, 2.6, -.35), '#8af6ff', { dur: .18, segs: 8, thick: .030, branches: 1 });
            }
            f.vel.x = F.x * 25; f.vel.z = F.z * 25; f.vel.y = -26;
            trailT -= dt;
            if (trailT <= 0) {
              trailT = .05;
              const tip = spearPt(24);
              ghost(f, col, .32, .16);
              animeNeedles(chestOf(f), col, { n: 4, dir: new V3(-F.x, 1, -F.z), speed: 11, len: 1.25, spread: .38, dur: .18 });
              animeLightning(tip, tip.clone().add(new V3(rand(-.8, .8), .95, rand(-.8, .8))), '#7ef6ff', { dur: .12, segs: 5, thick: .022, branches: 0 });
            }
            if (hitArea(f, front(f, 1.3, .8), 1.45, { dmg: 6, stun: .45, kb: 4, up: -14, otg: true, color: col, set: airSet, hitstop: .04, shake: .20, sound: 'm1_2' })) {
              animeHitFlare(front(f, 1.3, .9), new V3(F.x, -1, F.z), '#6ff4ff', { heavy: false, size: 1.9, dur: .20 });
            }
            if (f.onGround || t > .54) {
              landed = true; a.ghost = false; f.vel.x *= .12; f.vel.z *= .12; f.vel.y = 0;
              a.bbClip = 'habilidad_1_aerea_impacto'; a.bbStart = t;
              const gp = new V3(f.pos.x + F.x * 1.15, groundAt(f.pos.x + F.x * 1.15, f.pos.z + F.z * 1.15), f.pos.z + F.z * 1.15);
              explode(f, new V3(gp.x, gp.y + .5, gp.z), 3.25, { dmg: o.dmg || 12, kb: 9.5, up: 6.8, ragdoll: 1.0, guardBreak: true, otg: true, color: col, hitstop: .09, shake: .44, sound: 'm1_4' });
              animeGroundSeal(gp, col, 3.6, .95);
              animeSlam(gp, col, { r: 3.45, shards: 8, needles: 14, fins: 9 });
              animeSigilFlash(new V3(gp.x, gp.y + .22, gp.z), '#7ef6ff', { r: 3.1, dur: .36, mode: 'flat' });
              animeSparkles(new V3(gp.x, gp.y + .55, gp.z), col, { n: 14, dir: new V3(0, 1, 0), speed: 8.2, spread: 1.7, size: .60, dur: .52 });
              for (let b = 0; b < 3; b++) {
                const ang = f.yaw + (b - 1) * 1.15;
                animeLightning(new V3(gp.x, gp.y + .15, gp.z), new V3(gp.x + Math.sin(ang) * 2.9, gp.y + 2.4, gp.z + Math.cos(ang) * 2.9), '#7ff6ff', { dur: .22, segs: 8, thick: .032, branches: 1 });
              }
              popText(chestOf(f), '¡CAÍDA RELÁMPAGO!', '#6ef3ff', 22);
              a.dur = Math.max(a.dur, t + .38);
            }
          }
        },
        onEnd: () => { f.vel.x *= .28; f.vel.z *= .28; },
      });
      return;
    }

    // VARIANTE EN SUELO: Lanza Relámpago (Combo Extender veloz -> barrido eléctrico 180° -> M1×3
    //                    + Variante de Muerte "Caza en el Aire" si conecta sobre víctima con poca vida!)
    let caught = null, hit1T = -1, hit2Done = false, stopped = false, dashStarted = false, trailT = 0;
    let finActive = false, finTg = null, finT0 = 0, finBase = null, finImpactPt = null, finDir = null;
    let finB1 = false, finB2 = false, finB3 = false, finB4 = false, finSlam = false;
    let finCamPos = null, finCamLook = null, finCamRoll = 0;
    const smFin = u => { const c = clamp(u, 0, 1); return c * c * (3 - 2 * c); };
    const ezFin = u => 1 - Math.pow(1 - clamp(u, 0, 1), 3);

    const releaseFinisherVictim = () => {
      grabVictimRelease(f, finTg);
      finTg = null;
    };
    const stopFinisherCam = () => {
      if (G.camScript && G.camScript._javiH1Fin) G.camScript = null;
    };

    const computeFinisherPos = (fk) => {
      const F0 = finDir;
      const R0 = new V3(-F0.z, 0, F0.x);
      const baseP = finBase;
      const impP = finImpactPt;

      // Posición víctima (solo hasta t=1.06s, luego queda liberada por el impacto)
      const vp = new V3();
      if (fk < 0.14) {
        const u = smFin(fk / 0.14);
        vp.set(baseP.x + F0.x * (1.7 + u * 0.35), 0, baseP.z + F0.z * (1.7 + u * 0.35));
        vp.y = groundAt(vp.x, vp.z, baseP.y + 0.5) + u * 0.35;
      } else if (fk < 0.34) {
        const u = ezFin((fk - 0.14) / 0.20);
        const cx = baseP.x + F0.x * (2.05 + u * 1.35);
        const cz = baseP.z + F0.z * (2.05 + u * 1.35);
        const gy = groundAt(cx, cz, baseP.y + 0.8);
        vp.set(cx, gy + 0.35 + u * 4.25, cz);
      } else if (fk < 0.82) {
        let sx = 0, sy = 4.6;
        if (fk >= 0.42 && fk < 0.66) {
          const u1 = ezFin(Math.min(1, (fk - 0.42) / 0.14));
          sx = -0.55 * u1;
          sy = 4.6 + 0.18 * Math.sin(u1 * Math.PI);
        } else if (fk >= 0.66) {
          const u2 = ezFin(Math.min(1, (fk - 0.66) / 0.14));
          sx = -0.55 + 0.90 * u2;
          sy = 4.6 + 0.45 * u2;
        }
        const cx = baseP.x + F0.x * 3.4 + R0.x * sx;
        const cz = baseP.z + F0.z * 3.4 + R0.z * sx;
        vp.set(cx, groundAt(cx, cz, baseP.y + 0.8) + sy, cz);
      } else {
        const u = clamp((fk - 0.82) / 0.24, 0, 1);
        const k2 = u * u;
        const sx = 0.35 * (1 - k2);
        const cx = (baseP.x + F0.x * 3.4) * (1 - k2) + impP.x * k2 + R0.x * sx;
        const cz = (baseP.z + F0.z * 3.4) * (1 - k2) + impP.z * k2 + R0.z * sx;
        const gy = groundAt(cx, cz, impP.y + 0.8);
        vp.set(cx, (gy + 5.05) * (1 - k2) + gy * k2, cz);
      }
      const vc = clampArena(vp, 0.9);
      vp.x = vc.x; vp.z = vc.z;

      // Posición atacante Javi (0..1.68s)
      const ap = new V3();
      if (fk < 0.14) {
        const u = smFin(fk / 0.14);
        ap.set(baseP.x + F0.x * (u * 0.65), 0, baseP.z + F0.z * (u * 0.65));
        ap.y = groundAt(ap.x, ap.z, baseP.y + 0.5);
      } else if (fk < 0.34) {
        // Flash step detrás de la víctima en el aire
        const u = ezFin((fk - 0.14) / 0.20);
        const goalX = vp.x + F0.x * 1.45, goalZ = vp.z + F0.z * 1.45;
        ap.set(
          (baseP.x + F0.x * 0.65) * (1 - u) + goalX * u,
          (baseP.y) * (1 - u) + (vp.y + 0.25) * u,
          (baseP.z + F0.z * 0.65) * (1 - u) + goalZ * u
        );
      } else if (fk < 0.52) {
        // Corte aéreo #1: cruza por la derecha-frente hacia la izquierda
        const u = smFin((fk - 0.34) / 0.18);
        ap.set(vp.x + F0.x * (1.45 - 1.9 * u) + R0.x * (u * 1.45), vp.y + 0.25 - 0.15 * u, vp.z + F0.z * (1.45 - 1.9 * u) + R0.z * (u * 1.45));
      } else if (fk < 0.72) {
        // Corte aéreo #2: pivotea al otro lado y sube por encima
        const u = smFin((fk - 0.52) / 0.20);
        ap.set(vp.x - F0.x * (0.45 + 0.75 * u) + R0.x * (1.45 - 2.65 * u), vp.y + 0.10 + 0.65 * u, vp.z - F0.z * (0.45 + 0.75 * u) + R0.z * (1.45 - 2.65 * u));
      } else if (fk < 0.86) {
        // Ápex encima-detrás cargando la lanza hacia abajo
        const u = smFin((fk - 0.72) / 0.14);
        const hx = impP.x - F0.x * 1.15, hz = impP.z - F0.z * 1.15;
        const hy = groundAt(hx, hz, impP.y + 0.8) + 6.1;
        ap.set(
          (vp.x - F0.x * 1.2 - R0.x * 1.2) * (1 - u) + hx * u,
          (vp.y + 0.75) * (1 - u) + hy * u,
          (vp.z - F0.z * 1.2 - R0.z * 1.2) * (1 - u) + hz * u
        );
      } else if (fk < 1.06) {
        // Picada meteórica al suelo
        const u = clamp((fk - 0.86) / 0.20, 0, 1);
        const k2 = u * u;
        const lx = impP.x - F0.x * 1.15, lz = impP.z - F0.z * 1.15;
        const gy = groundAt(lx, lz, impP.y + 0.8);
        ap.set(lx, (gy + 6.1) * (1 - k2) + gy * k2, lz);
      } else {
        const lx = impP.x - F0.x * 1.15, lz = impP.z - F0.z * 1.15;
        ap.set(lx, groundAt(lx, lz, impP.y + 0.8), lz);
      }
      const ac = clampArena(ap, 0.9);
      ap.x = ac.x; ap.z = ac.z;
      return { ap, vp };
    };

    const syncFinisherActors = (fk, dt2) => {
      if (!finActive || !finBase) return;
      const { ap, vp } = computeFinisherPos(fk);
      f.pos.copy(ap);
      f.vel.set(0, 0, 0);
      f.onGround = (fk <= 0.14 || fk >= 1.05);
      if (finTg && finTg.alive && fk < 1.06) {
        if (Math.hypot(vp.x - f.pos.x, vp.z - f.pos.z) > 0.25) {
          f.yaw = yawTo(f, { pos: vp });
        }
      } else if (fk >= 1.06) {
        f.yaw = Math.atan2(finDir.x, finDir.z);
      }
      if (f.model && f.model.root) {
        f.model.root.position.copy(f.pos);
        f.model.root.rotation.y = f.yaw;
        f.model.root.updateMatrixWorld(true);
      }
      if (finTg && finTg.alive && fk < 1.06) {
        finTg.pos.copy(vp);
        finTg.vel.set(0, 0, 0);
        finTg.onGround = (fk <= 0.14);
        if (!finTg.remote) finTg.stun = Math.max(finTg.stun, 1.8);
        finTg.yaw = Math.atan2(-finDir.x, -finDir.z);
        if (finTg.choreTrack && finTg.anim && dt2 > 0) {
          finTg.anim.bbR6 = true;
          finTg.anim.play(finTg.choreTrack, Math.min(1.68, fk), dt2, true);
          finTg.choreTime = Math.min(1.68, fk);
          finTg.choreFrame = G.time;
        }
        if (finTg.model && finTg.model.root) {
          finTg.model.root.position.copy(finTg.pos);
          finTg.model.root.rotation.y = finTg.yaw;
          finTg.model.root.updateMatrixWorld(true);
        }
      }
    };

    const startFinisherCam = () => {
      if (!f.isPlayer || G.camScript) return;
      finCamPos = camera.position.clone();
      finCamLook = chestOf(f).clone();
      finCamRoll = 0;
      G.camScript = {
        _javiH1Fin: true,
        fn(dt) {
          if (!finActive || !f.alive || !f.action) return false;
          const fk = Math.max(0, f.action.t - finT0);
          const F0 = finDir, R0 = new V3(-F0.z, 0, F0.x);
          const focusP = (finTg && finTg.alive && fk < 1.06)
            ? f.pos.clone().lerp(finTg.pos, 0.55).add(new V3(0, 1.0, 0))
            : finImpactPt.clone().add(new V3(0, 1.2, 0));
          const wantPos = new V3(), wantLook = focusP.clone();
          let wantFov = 60, wantRoll = 0, lerpSpd = 12;

          if (fk < 0.34) {
            // Contrapicado lateral siguiendo el gancho y el salto eléctrico al cielo
            const u = smFin(fk / 0.34);
            wantPos.copy(focusP).addScaledVector(R0, 5.2 + u * 1.2).addScaledVector(F0, -2.0 + u * 0.8);
            wantPos.y = Math.max(finBase.y + 1.4, focusP.y - 1.4 + u * 0.8);
            wantFov = 58 + u * 8;
            wantRoll = -0.04 * u;
            lerpSpd = 14;
          } else if (fk < 0.84) {
            // Órbita lateral rápida en el aire mostrando los 2 cortes eléctricos cruzados
            const u = smFin((fk - 0.34) / 0.50);
            const ang = (u - 0.5) * 0.85;
            const sideD = 5.8 * Math.cos(ang), backD = 5.8 * Math.sin(ang);
            wantPos.copy(focusP).addScaledVector(R0, sideD).addScaledVector(F0, backD);
            wantPos.y = focusP.y + 0.55 - u * 0.3;
            wantFov = 66 - u * 4;
            wantRoll = 0.035 * Math.sin(u * Math.PI);
            lerpSpd = 13;
          } else if (fk < 1.06) {
            // Baja con la picada meteórica hacia la zona del cráter
            const u = ezFin((fk - 0.84) / 0.22);
            wantPos.copy(focusP).addScaledVector(R0, 5.8 + u * 1.4).addScaledVector(F0, -2.2);
            wantPos.y = Math.max(finImpactPt.y + 2.0, focusP.y + 1.0 - u * 1.4);
            wantFov = 64 + u * 12;
            wantRoll = 0.05 * u;
            lerpSpd = 15;
          } else {
            // Cráter final y arranque heroico de lanza
            const u = ezFin((fk - 1.06) / 0.62);
            wantPos.copy(finImpactPt).addScaledVector(R0, 7.2 - u * 2.4).addScaledVector(F0, -3.4 - u * 0.8);
            wantPos.y = finImpactPt.y + 2.5 - u * 0.4;
            wantLook.copy(finImpactPt).lerp(chestOf(f), 0.35).add(new V3(0, 0.85, 0));
            wantFov = 74 - u * 14;
            wantRoll = 0.03 * (1 - u);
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
        cleanup: stopFinisherCam,
      };
    };

    const enterH1Finisher = (g, basePt, dirV, impPt) => {
      stopped = true;
      finActive = true; finTg = g; finT0 = lungeAct.t;
      finDir = dirV.clone();
      finBase = basePt.clone();
      finImpactPt = impPt.clone();
      lungeAct.ghost = true; lungeAct.armor = true; lungeAct.lockYaw = false;
      lungeAct.bbClip = 'habilidad_1_finisher'; lungeAct.bbStart = lungeAct.t;
      lungeAct.dur = lungeAct.t + 1.68;
      f.iframes = Math.max(f.iframes, 1.75);
      lungeAct.postPose = (_act, _t, dt2) => {
        if (finActive) syncFinisherActors(Math.max(0, _t - finT0), dt2);
      };
      grabVictimStart(f, g, 'habilidad_1_finisher_victima', 2.6);
      startFinisherCam();
    };
    const enterH1Combo = (g, hitTime) => {
      stopped = true; hit1T = hitTime; caught = g;
      f.s1LinkTarget = g; f.s1LinkUntil = G.time + 2.8;
      lungeAct.ghost = false;
      lungeAct.bbClip = 'habilidad_1_combo'; lungeAct.bbStart = hitTime;
      lungeAct.dur = Math.max(lungeAct.dur, hitTime + .46);
    };

    const lungeAct = {
      name: 'lunge', bbClip: 'habilidad_1_embestida', bbStart: 0, dur: .64, aim: true, noControl: true, lockYaw: true, ghost: true,
      onNet(ev) {
        if (!ev) return;
        const tg = fighterByNetId(ev.v);
        if (ev.m === 'l1f' && !finActive && tg && tg.alive) {
          enterH1Finisher(tg, new V3(+ev.bx || f.pos.x, +ev.by || f.pos.y, +ev.bz || f.pos.z), new V3(+ev.dx || 0, 0, +ev.dz || 1).normalize(), new V3(+ev.ix || tg.pos.x, +ev.iy || tg.pos.y, +ev.iz || tg.pos.z));
        } else if (ev.m === 'l1c' && !caught && !finActive && tg && tg.alive) {
          enterH1Combo(tg, hit1T >= 0 ? hit1T : lungeAct.t);
        }
      },
      start: () => {
        f.vel.x *= .18; f.vel.z *= .18;
        sfx('an_elec_charge', f.pos, .7); sfx('an_shing', f.pos, .5);
        const p0 = chestOf(f);
        animeSigilFlash(p0, col, { r: 2.25, dur: .28, mode: 'vert', yaw: f.yaw });
        animeGroundSeal(f.pos, col, 2.5, .48, undefined, { noCrack: true });
        animeSparkles(p0, col, { n: 10, dir: fwd(f.yaw), speed: 5.5, spread: 1.45, size: .50, dur: .40 });
        const tip = spearPt(24), base = spearPt(-2);
        animeLightning(base, tip, '#9cf9ff', { dur: .14, segs: 7, thick: .028, branches: 1 });
      },
      tick: (a, t, dt) => {
        const F = fwd(f.yaw);

        // ---------------------------------------------------------------------
        // VARIANTE DE MUERTE (OPCIÓN C): CAZA EN EL AIRE (1.68s)
        // ---------------------------------------------------------------------
        if (finActive) {
          const fk = t - finT0;
          syncFinisherActors(fk, 0);

          // Beat 1 (t=0.14s): Gancho ascendente que catapulta a la víctima al aire
          if (!finB1 && fk >= 0.12) {
            finB1 = true;
            const launchPos = finTg ? chestOf(finTg) : front(f, 1.8, 1.3);
            sfx('an_swing_heavy', f.pos, 1.0); sfx('an_jump_air', f.pos, .95); sfx('an_zap', f.pos, .85);
            animeSlash(f, '#7ef6ff', { tilt: -1.15, r: 2.8, w: .72, len: 3.1, dur: .24, dir: -1 });
            if (typeof VFX3D !== 'undefined') VFX3D.slashArc3D(chestOf(f), f.yaw, '#7ef6ff', { scale: 1.35, tilt: -1.05, dir: -1, dur: .26 });
            animeDustRing(finBase, 14, 3.2, '#8fa3b8');
            animeLightning(finBase, launchPos.clone().add(new V3(0, 4.2, 0)), '#9ef9ff', { dur: .22, segs: 9, thick: .034, branches: 2 });
            if (f.isPlayer) G.shake = Math.max(G.shake, .28);
          }

          // Beat 2 (t=0.22s): Despegue relámpago apareciendo detrás en el aire
          if (!finB2 && fk >= 0.20) {
            finB2 = true;
            sfx('tsb_whoosh', f.pos, .90); sfx('an_elec_charge', f.pos, .75);
            ghost(f, '#7ef6ff', .50, .20);
            animeNeedles(chestOf(f), '#7ef6ff', { n: 8, dir: new V3(0, -1, 0), speed: 14, len: 1.4, spread: .45, dur: .20 });
            if (typeof VFX3D !== 'undefined') VFX3D.sonicCone3D(chestOf(f), new V3(0, 1, 0), '#7be9ff', { scale: .95, dur: .28 });
          }

          // Estela eléctrica mientras caza en el aire
          if (fk >= 0.18 && fk < 1.05) {
            trailT -= dt;
            if (trailT <= 0) {
              trailT = .052;
              ghost(f, '#6ef3ff', .36, .16);
              animeLightning(spearPt(24), chestOf(f), '#8ff7ff', { dur: .12, segs: 5, thick: .022, branches: 1 });
            }
          }

          // Beat 3 (t=0.42s): Corte aéreo #1 (D -> I)
          if (!finB3 && fk >= 0.42) {
            finB3 = true;
            sfx('an_swing', f.pos, 1.0); sfx('an_zap', f.pos, .90); sfx('an_hit_mid', f.pos, .90);
            animeSlash(f, '#7ef6ff', { tilt: .52, r: 2.75, w: .70, len: 3.1, dur: .22, dir: 1 });
            if (typeof VFX3D !== 'undefined') VFX3D.slashArc3D(chestOf(f), f.yaw, '#7ef6ff', { scale: 1.4, tilt: .55, dir: 1, dur: .24 });
            if (finTg && finTg.alive) {
              const vc = chestOf(finTg);
              applyHit(f, finTg, { dmg: 0.15, kb: 0, up: 0, stun: 1.8, otg: true, dir: finDir, color: '#7ef6ff', hitstop: .045, shake: .26, sound: 'm1_2' });
              hab2ImpactPrism(vc, finDir, '#ffd86b', { size: 2.2, dur: .22 });
              animeHitFlare(vc, finDir, '#7ef6ff', { heavy: false, cross: true, size: 2.4, dur: .22 });
            }
          }

          // Beat 4 (t=0.66s): Corte / estocada aérea #2 (I -> D)
          if (!finB4 && fk >= 0.66) {
            finB4 = true;
            sfx('an_pierce', f.pos, .95); sfx('an_thunder', f.pos, .75); sfx('an_zap', f.pos, .90);
            hab2RazorCross(f, '#7ef6ff', { tilt: -.42, r: 2.85, dir: -1, dur: .26 });
            if (typeof VFX3D !== 'undefined') VFX3D.slashArc3D(chestOf(f), f.yaw, '#ffd86b', { scale: 1.5, tilt: -.42, dir: -1, dur: .26 });
            if (finTg && finTg.alive) {
              const vc = chestOf(finTg);
              applyHit(f, finTg, { dmg: 0.15, kb: 0, up: 0, stun: 1.8, otg: true, dir: finDir, color: '#ffd86b', hitstop: .055, shake: .30, sound: 'm1_3' });
              animeNeedles(vc, '#ffd86b', { n: 10, dir: finDir, speed: 14, len: 1.5, spread: .55, dur: .24 });
              animeHitFlare(vc, finDir, '#ffd86b', { heavy: true, cross: true, size: 2.6, dur: .24 });
            }
            sfx('an_meteor', f.pos, .85);
          }

          // Beat 5 (t=1.06s): ¡IMPACTO METEÓRICO EN EL CRÁTER Y EJECUCIÓN FINAL!
          if (!finSlam && fk >= 1.06) {
            finSlam = true;
            a.ghost = false;
            const tgSnap = finTg;
            const gp = new V3(finImpactPt.x, groundAt(finImpactPt.x, finImpactPt.z, finImpactPt.y + 0.8), finImpactPt.z);
            releaseFinisherVictim();

            if (tgSnap) {
              tgSnap.pos.copy(gp);
              if (tgSnap.alive) {
                applyHit(f, tgSnap, { dmg: 22, kb: 17, up: 9.2, ragdoll: 1.6, guardBreak: true, noRC: true, otg: true, dir: finDir, color: '#6ef3ff', hitstop: .095, shake: .58, sound: 'm1_4' });
              }
            }

            crackDecal(new V3(gp.x, gp.y + .02, gp.z), 4.6);
            if (typeof VFX3D !== 'undefined') {
              VFX3D.awakenBurst3D(gp, col, { scale: 1.15, dur: .82 });
              VFX3D.pillar3D(gp, '#7be9ff', { height: 20, radius: 1.45, dur: .66 });
              VFX3D.slashArc3D(new V3(gp.x, gp.y + 1.0, gp.z), f.yaw, '#ffd86b', { scale: 1.75, tilt: -.12, dir: 1, dur: .30 });
            }
            animeImpactSequence('#6ef3ff');
            animeGroundSeal(gp, '#ffd86b', 4.6, 1.3);
            lightColumn(gp, '#7be9ff', 24, { r: 2.6, dur: .65 });
            animeSlam(gp, col, { r: 4.0, shards: 10, needles: 16, fins: 10 });
            animeDustRing(gp, 20, 5.4, '#8d99a8');
            animeHitFlare(new V3(gp.x, gp.y + .45, gp.z), new V3(0, 1, 0), '#ffffff', { heavy: true, size: 3.5, cross: true });
            for (let b = 0; b < 4; b++) {
              const ang = (b / 4) * TAU + rand(-.3, .3), rr = rand(1.8, 3.6);
              const sp = new V3(gp.x + Math.cos(ang) * rr, gp.y, gp.z + Math.sin(ang) * rr);
              animeLightning(new V3(sp.x + rand(-.8, .8), gp.y + 18, sp.z + rand(-.8, .8)), sp, '#9ef9ff', { dur: .28, segs: 10, thick: .042, branches: 2 });
            }
            worldDamage(gp, 4.8, 1.5, 16, f.destPow || 1);
            sfx('tsb_boom_epic', gp, 1.0);
            sfx('an_explosion', gp, 1.0);
            sfx('an_thunder', gp, 1.0);
            sfx('an_debris', gp, .95);
            sfx('tsb_spear_plant', gp, .95);
            popText(new V3(gp.x, gp.y + 2.1, gp.z), '¡CAZA RELÁMPAGO!', '#ffd86b', 28);
            if (f.isPlayer) {
              impactFrame('#5ff0ff', .11);
              screenFlash(.20);
              camWarp(.78, 1);
              G.fovKick = Math.max(G.fovKick || 0, 14);
              G.shake = Math.max(G.shake, .72);
              G.linesI = 1;
              G.slowT = Math.max(G.slowT || 0, .24);
            }
          }
          return;
        }

        if (!stopped && t >= .11 && t < .32) {
          if (!dashStarted) {
            dashStarted = true;
            sfx('an_pierce', f.pos); sfx('an_swing_heavy', f.pos, .6);
            animeDashBurst(f, col, 'front');
            animePierce(chestOf(f), F, '#5ce8ff', { len: 4.1, r: .92, dur: .25, needles: 10 });
            animeSpearRibbon(() => spearPt(24), () => spearPt(5), '#4ae8ff', .48);
          }
          f.vel.x = F.x * 30; f.vel.z = F.z * 30;
          trailT -= dt;
          if (trailT <= 0) {
            trailT = .048;
            const tip = spearPt(24);
            ghost(f, col, .36, .18);
            animeNeedles(chestOf(f), col, { n: 4, dir: F.clone().negate(), speed: 12, len: 1.3, spread: .34, dur: .18 });
            animeLightning(tip, chestOf(f), '#7ef6ff', { dur: .12, segs: 6, thick: .024, branches: 1 });
          }
          if (!f.remote) for (const g of enemiesOf(f)) {
            if (!g.alive || g.iframes > 0 || Math.abs(g.pos.y - f.pos.y) > 2.0) continue;
            if (g.ragdoll > 0 && g.onGround) continue;
            const d = chestOf(g).distanceTo(front(f, 1.45, 1.1));
            if (d < 1.65 + (g.hitR || 0)) {
              stopped = true; a.ghost = false; hit1T = t;
              f.vel.x = F.x * 2.5; f.vel.z = F.z * 2.5;
              const lowHpFinisher = !g.isBoss && g.hp <= 14;
              const hit1Dmg = lowHpFinisher ? Math.max(0.15, Math.min(3.5, g.hp * 0.35)) : 5.5;
              if (lowHpFinisher && g.ragdoll > 0) g.ragdoll = 0;
              const r = applyHit(f, g, { dmg: hit1Dmg, stun: .72, kb: lowHpFinisher ? 0 : 2.0, up: 0, dir: F, color: col, hitstop: .055, shake: .24, sound: 'm1_2' });
              const gc = chestOf(g);
              animeHitFlare(gc, F, col, { heavy: true, cross: true, size: 2.25, dur: .24 });
              animeLightning(spearPt(24), gc, '#8ff7ff', { dur: .18, segs: 8, thick: .030, branches: 2 });
              animeSigilFlash(gc, '#7ef6ff', { r: 1.9, dur: .24, mode: 'vert', yaw: f.yaw });
              if (r === true) {
                if (g.ragdoll > 0) g.ragdoll = 0;
                f.lastM1Target = g; f.lastM1Time = G.time;
                if (lowHpFinisher && g.alive) {
                  // Activa Variante de Muerte: Caza en el Aire!
                  const basePt = new V3(f.pos.x, groundAt(f.pos.x, f.pos.z, f.pos.y + 0.5), f.pos.z);
                  const impRaw = clampArena(new V3(basePt.x + F.x * 3.8, basePt.y, basePt.z + F.z * 3.8), 1.0);
                  const impPt = new V3(impRaw.x, groundAt(impRaw.x, impRaw.z, basePt.y + 0.8), impRaw.z);
                  enterH1Finisher(g, basePt, F, impPt);
                  sendActionNet(f, { m: 'l1f', v: netFighterId(g), bx: r2(basePt.x), by: r2(basePt.y), bz: r2(basePt.z), ix: r2(impPt.x), iy: r2(impPt.y), iz: r2(impPt.z), dx: r2(F.x), dz: r2(F.z) });
                } else {
                  enterH1Combo(g, t);
                  sendActionNet(f, { m: 'l1c', v: netFighterId(g) });
                }
              } else {
                // Bloqueada: breve castigo Battlegrounds
                f.cantBlockT = Math.max(f.cantBlockT || 0, .72);
                hit2Done = true;
                a.t = Math.max(a.t, a.dur - .22);
              }
              break;
            }
          }
        } else if (!stopped && t >= .32) {
          stopped = true; a.ghost = false; f.vel.x *= .18; f.vel.z *= .18;
          f.cantBlockT = Math.max(f.cantBlockT || 0, .62);
          animeNeedles(front(f, 1.6, 1.15), col, { n: 7, dir: F, speed: 12, len: 1.2, spread: .38, dur: .18 });
        }
        // Golpe 2 del Extender en 0.22s de `habilidad_1_combo`: barrido relámpago 180° para M1×3
        if (caught && !hit2Done && hit1T >= 0 && t >= hit1T + .21) {
          hit2Done = true;
          sfx('an_swing_heavy', f.pos, .8); sfx('an_zap', f.pos, .7);
          animeSlash(f, col, { tilt: .16, r: 2.55, w: .72, len: 3.1, dur: .24, dir: 1 });
          animeLightning(front(f, 1.2, 1.1), front(f, 2.5, 1.25).add(new V3(-F.z * 1.6, .35, F.x * 1.6)), '#9ef9ff', { dur: .18, segs: 8, thick: .030, branches: 2 });
          animeSparkles(front(f, 1.7, 1.2), col, { n: 12, dir: F, speed: 7.2, spread: 1.6, size: .56, dur: .48 });
          if (caught.alive && dist2d(f, caught) < 4.4) {
            const wasAlive = caught.alive;
            const res = applyHit(f, caught, { dmg: 6.5, stun: .88, kb: 2.6, up: 0, dir: F, color: col, hitstop: .07, shake: .32, sound: 'm1_3' });
            const gc = chestOf(caught);
            animeHitFlare(gc, F, col, { heavy: true, cross: true, size: 2.45, dur: .26 });
            if (res === true && caught.alive) { f.s1LinkTarget = caught; f.s1LinkUntil = G.time + 2.8; }
            if (res === true && wasAlive && !caught.alive) {
              // FINISHER DE LANZA RELÁMPAGO
              animeImpactSequence('#5ff0ff'); sfx('an_thunder', caught.pos, 1.0);
              animeGroundSeal(caught.pos, col, 4.2, 1.4);
              lightColumn(caught.pos, col);
              animePierce(chestOf(f), F, '#6ef3ff', { len: 6.5, r: 1.4, dur: .38, needles: 16 });
              animeHitFlare(gc, F, '#8cf6ff', { heavy: true, size: 3.4, cross: true });
              animeLightning(new V3(caught.pos.x + rand(-.9, .9), caught.pos.y + 15, caught.pos.z + rand(-.9, .9)), caught.pos.clone(), '#9ef9ff', { dur: .30, segs: 11, thick: .05, branches: 2 });
              popText(gc, '¡RELÁMPAGO FINAL!', '#6ef3ff', 28);
              if (f.isPlayer) G.slowT = Math.max(G.slowT, .22);
              a.dur = Math.max(a.dur, t + .38);
            }
          }
        }
      },
      onEnd: () => {
        finActive = false;
        stopFinisherCam();
        releaseFinisherVictim();
        f.vel.x *= .25; f.vel.z *= .25;
      },
    };
    startAction(f, lungeAct);
  });

/* ===== personajes/javi/Skills/Code/Embestida Relámpago/javiAwkDash.js ===== */
/* Habilidad Despierta 1: Embestida Relámpago (Relámpago Zig-Zag · Triple Blitz)
   personaje: javi · movimiento: javiAwkDash · SIN cinemática (cámara 100% libre estilo TSB)
   - En suelo (1.58s, awk1_relampago_zigzag): 3 embestidas relámpago seguidas hacia donde miras
     con la cámara (re-apunta al lanzar cada blitz), atravesando rivales con rayos y rematando con
     una onda giratoria rompe-guardia + distorsión de campo (camWarp).
   - En el aire (1.05s, awk1_relampago_aereo): suspensión breve apuntando y picada diagonal
     meteórica con cráter eléctrico rompe-guardia al impactar el suelo. */
CF.mover('javiAwkDash', function (f, o) {
  const col = (o && o.color) || f.ch.color || '#38c8ff';
  const airH = f.pos.y - groundAt(f.pos.x, f.pos.z);
  const inAir = !f.onGround && airH >= 1.35;

  prepWeapon(f);

  // =========================================================================
  // VARIANTE AÉREA: Picada Diagonal Meteórica (1.05s)
  // =========================================================================
  if (inAir) {
    sfx('an_elec_charge', f.pos, .90);
    sfx('an_zap', f.pos, .80);
    animeGroundSeal(new V3(f.pos.x, f.pos.y - .2, f.pos.z), col, 2.4, .26, undefined, { noCrack: true });
    ringAt(chestOf(f), '#7be9ff', 2.8, .22);

    startAction(f, {
      name: 'javiAwkDashAir',
      bbClip: 'awk1_relampago_aereo',
      dur: 1.05,
      noControl: true,
      armor: true,
      aim: true,
      speedMul: 0,
      eyes: true,
      landed: false,
      flags: {},
      ghostT: 0,
      tick(a, t, dt) {
        const once = (k, T) => { if (!a.flags[k] && t >= T) { a.flags[k] = true; return true; } return false; };
        if (t < .22) {
          f.yaw = aimYawFor(f);
          f.vel.x *= Math.exp(-10 * dt);
          f.vel.z *= Math.exp(-10 * dt);
          f.vel.y = 1.6;
          return;
        }
        if (once('dive', .22)) {
          f.yaw = aimYawFor(f);
          const dir = fwd(f.yaw);
          f.vel.set(dir.x * 24, -34, dir.z * 24);
          animeSpearRibbon(
            () => f.spear && f.spearOut ? (f.model.root.updateMatrixWorld(true), f.spear.localToWorld(new V3(0, 0, 25 * PX))) : null,
            () => f.spear && f.spearOut ? f.spear.localToWorld(new V3(0, 0, 19 * PX)) : null,
            col, .48
          );
          animePierce(chestOf(f), new V3(dir.x, -.9, dir.z).normalize(), col, { len: 4.5, r: .95, dur: .24, needles: 10 });
          sfx('an_pierce', f.pos, 1.0);
          sfx('whoosh', f.pos, 1.0);
          if (f.isPlayer) { camWarp(.55, 1); G.fovKick = Math.max(G.fovKick, 11); G.linesI = Math.max(G.linesI, .90); }
        }
        if (!a.landed) {
          a.ghostT += dt;
          if (a.ghostT >= .045) { a.ghostT = 0; ghost(f, '#7be9ff', .42, .18); }
          const gY = groundAt(f.pos.x, f.pos.z);
          if (f.onGround || f.pos.y <= gY + .35 || t >= .58) {
            a.landed = true;
            f.pos.y = gY;
            f.vel.set(0, 0, 0);
            f.onGround = true;
            a.bbTime = .62;
            const gp = new V3(f.pos.x, gY, f.pos.z);
            crackDecal(new V3(gp.x, gp.y + .02, gp.z), 4.6);
            animeSlam(gp, col, { r: 5.8, shards: 12, needles: 20, fins: 12, dur: .40, noDome: true });
            animeHitFlare(new V3(gp.x, gp.y + .35, gp.z), fwd(f.yaw), '#ffffff', { heavy: true, size: 2.8, cross: true });
            for (let i = 0; i < 4; i++) {
              const ang = f.yaw + (i / 4) * TAU, rr = rand(2.2, 4.2);
              const sp = new V3(gp.x + Math.cos(ang) * rr, gp.y, gp.z + Math.sin(ang) * rr);
              animeLightning(new V3(sp.x + rand(-.9, .9), gp.y + 14, sp.z + rand(-.9, .9)), sp, col, { dur: .24, segs: 11, thick: .034, branches: 2 });
            }
            if (f.isPlayer) {
              impactFrame(col, .08);
              camWarp(.85, -1);
              G.fovKick = Math.max(G.fovKick, 14);
              G.shake = Math.max(G.shake, .72);
              G.linesI = 1;
            }
            sfx('an_thunder', gp, 1.0);
            sfx('boom', gp, 1.0);
            worldDamage(gp, 4.2, 1.4, f);
            for (const g of enemiesOf(f)) {
              if (!g.alive || g.iframes > 0) continue;
              const d = Math.hypot(g.pos.x - gp.x, g.pos.z - gp.z);
              if (d <= 5.5 && Math.abs(g.pos.y - gp.y) <= 3.2) {
                const dir = d > 1e-3 ? new V3((g.pos.x - gp.x) / d, 0, (g.pos.z - gp.z) / d) : fwd(f.yaw);
                applyHit(f, g, { dmg: 24, kb: 17, up: 8.5, ragdoll: 1.1, guardBreak: true, hitstop: .06, shake: .45, color: col, dir });
              }
            }
          }
        } else {
          a.bbTime = Math.min(1.05, (a.bbTime || .62) + dt);
          f.vel.x *= Math.exp(-14 * dt);
          f.vel.z *= Math.exp(-14 * dt);
        }
      },
    });
    return;
  }

  // =========================================================================
  // VERSIÓN TERRESTRE: Relámpago Zig-Zag · Triple Blitz (1.58s)
  // =========================================================================
  const DASHES = [
    { id: 'd1', t0: .18, t1: .42, spd: 28, dmg: 10, stun: .42, kb: 7, up: 1.5, warp: .42, bank:  1, tilt:  .28 },
    { id: 'd2', t0: .56, t1: .80, spd: 31, dmg: 11, stun: .45, kb: 8, up: 2.0, warp: .56, bank: -1, tilt: -.32 },
    { id: 'd3', t0: .96, t1: 1.22, spd: 35, dmg: 10, stun: .50, kb: 9, up: 2.5, warp: .76, bank:  1, tilt:  .22 },
  ];

  sfx('an_elec_charge', f.pos, .85);
  animeGroundSeal(f.pos, col, 2.8, .35, undefined, { noCrack: true });
  animeDustRing(f.pos, 10, 2.2, '#8fa3b8');

  startAction(f, {
    name: 'javiAwkDash',
    bbClip: 'awk1_relampago_zigzag',
    dur: 1.58,
    noControl: true,
    armor: true,
    aim: true,
    speedMul: 0,
    eyes: true,
    flags: {},
    hitSets: { d1: new Set(), d2: new Set(), d3: new Set() },
    ghostT: 0,
    arcT: 0,
    tick(a, t, dt) {
      const once = (k, T) => { if (!a.flags[k] && t >= T) { a.flags[k] = true; return true; } return false; };

      // Carga inicial (0.00 - 0.18s)
      if (t < .18) {
        f.yaw = aimYawFor(f);
        const fr = Math.exp(-12 * dt);
        f.vel.x *= fr; f.vel.z *= fr;
        if (Math.random() < dt * 24) {
          const ang = rand(0, TAU), r = rand(1.4, 2.6);
          const p0 = new V3(f.pos.x + Math.cos(ang) * r, f.pos.y + rand(.2, 1.2), f.pos.z + Math.sin(ang) * r);
          animeNeedles(p0, col, { n: 1, dir: chestOf(f).sub(p0), speed: 14, len: .8, spread: .1, dur: .14 });
        }
        return;
      }

      // Cinta luminosa continua en la hoja durante los 3 blitz
      if (once('ribbon', .18)) {
        animeSpearRibbon(
          () => f.spear && f.spearOut ? (f.model.root.updateMatrixWorld(true), f.spear.localToWorld(new V3(0, 0, 25 * PX))) : null,
          () => f.spear && f.spearOut ? f.spear.localToWorld(new V3(0, 0, 19 * PX)) : null,
          col, 1.15
        );
      }

      // Buscar si estamos en alguno de los 3 blitz activos
      let cur = null;
      for (const ds of DASHES) {
        if (once(ds.id, ds.t0)) {
          // Re-apunta libremente hacia donde mira la cámara en el inicio de cada blitz!
          f.yaw = aimYawFor(f);
          const dir = fwd(f.yaw);
          animePierce(chestOf(f), dir, col, { len: 3.6 + ds.warp * 2.0, r: .85, dur: .20, needles: 10 });
          animeSlash(f, '#7be9ff', { tilt: ds.tilt, r: 2.35, w: .28, len: 2.6, dur: .18, dir: ds.bank, y: 1.15 });
          animeDustRing(f.pos, 10, 2.2, '#8fa3b8');
          sfx('dash_side', f.pos, 1.0);
          sfx('an_pierce', f.pos, .95);
          sfx('an_zap', f.pos, .85);
          if (f.isPlayer) {
            camWarp(ds.warp, ds.bank);
            G.fovKick = Math.max(G.fovKick, 10 + ds.warp * 10);
            G.shake = Math.max(G.shake, .22 + ds.warp * .18);
            G.linesI = Math.max(G.linesI, .88);
          }
        }
        if (t >= ds.t0 && t < ds.t1) cur = ds;
      }

      if (cur) {
        // Permite girar suavemente con la cámara incluso en pleno blitz
        const want = aimYawFor(f);
        f.yaw += wrapA(want - f.yaw) * Math.min(1, dt * 4.5);
        const dir = fwd(f.yaw);
        f.vel.x = dir.x * cur.spd;
        f.vel.z = dir.z * cur.spd;

        a.ghostT += dt;
        if (a.ghostT >= .042) { a.ghostT = 0; ghost(f, '#7be9ff', .42, .16); }
        a.arcT += dt;
        if (a.arcT >= .07) {
          a.arcT = 0;
          const a1 = rand(0, TAU);
          animeLightning(
            new V3(f.pos.x + Math.cos(a1) * .6, f.pos.y + rand(.3, 1.4), f.pos.z + Math.sin(a1) * .6),
            new V3(f.pos.x - dir.x * 1.8 + rand(-.4, .4), f.pos.y + rand(.2, 1.5), f.pos.z - dir.z * 1.8 + rand(-.4, .4)),
            col, { dur: .12, segs: 7, thick: .024, branches: 1 }
          );
        }

        // Hitbox perforante a lo largo del blitz
        const hitSet = a.hitSets[cur.id];
        for (const g of enemiesOf(f)) {
          if (!g.alive || g.iframes > 0 || hitSet.has(g)) continue;
          const dx = g.pos.x - f.pos.x, dz = g.pos.z - f.pos.z, dy = Math.abs(g.pos.y - f.pos.y);
          if (dy > 2.3) continue;
          const d = Math.hypot(dx, dz);
          if (d > 3.35) continue;
          const dot = d > 1e-3 ? (dx * dir.x + dz * dir.z) / d : 1;
          if (dot < .05 && d > 1.55) continue;
          hitSet.add(g);
          applyHit(f, g, { dmg: cur.dmg, kb: cur.kb, up: cur.up, stun: cur.stun, hitstop: .03, shake: .24, color: col, dir });
          animeHitFlare(chestOf(g), dir, '#7be9ff', { heavy: true, size: 1.65, cross: true });
          animeLightning(chestOf(f), chestOf(g), '#ffffff', { dur: .14, segs: 8, thick: .026, branches: 1 });
          sfx('an_zap', g.pos, .85);
        }
        return;
      }

      // REMATE BARRIDO 360° ROMPE-GUARDIA al terminar Blitz #3 (1.22s)
      if (once('finisher', 1.22)) {
        const gp = new V3(f.pos.x, groundAt(f.pos.x, f.pos.z), f.pos.z);
        const dir = fwd(f.yaw);
        crackDecal(new V3(gp.x, gp.y + .02, gp.z), 4.2);
        animeSlash(f, '#38c8ff', { tilt: -.12, r: 3.1, w: .38, len: 4.8, dur: .24, dir: -1, y: 1.1 });
        animeSlam(gp, col, { r: 5.2, shards: 10, needles: 18, fins: 10, dur: .36, noDome: true });
        animeHitFlare(front(f, 1.4, 1.2), dir, '#ffffff', { heavy: true, size: 2.5, cross: true });
        for (let i = 0; i < 3; i++) {
          const ang = f.yaw + (i / 3) * TAU, rr = rand(2.2, 3.8);
          const sp = new V3(gp.x + Math.cos(ang) * rr, gp.y, gp.z + Math.sin(ang) * rr);
          animeLightning(new V3(sp.x + rand(-.8, .8), gp.y + 13, sp.z + rand(-.8, .8)), sp, col, { dur: .22, segs: 10, thick: .032, branches: 2 });
        }
        if (f.isPlayer) {
          impactFrame(col, .07);
          camWarp(.84, -1);
          G.fovKick = Math.max(G.fovKick, 15);
          G.shake = Math.max(G.shake, .65);
          G.linesI = 1;
        }
        sfx('an_thunder', gp, 1.0);
        sfx('m1_4', gp, 1.0);
        worldDamage(gp, 4.0, 1.2, f);
        for (const g of enemiesOf(f)) {
          if (!g.alive || g.iframes > 0) continue;
          const d = Math.hypot(g.pos.x - gp.x, g.pos.z - gp.z);
          if (d <= 4.8 && Math.abs(g.pos.y - gp.y) <= 2.6) {
            const kDir = d > 1e-3 ? new V3((g.pos.x - gp.x) / d, 0, (g.pos.z - gp.z) / d) : dir;
            applyHit(f, g, { dmg: 14, kb: 18, up: 7.5, ragdoll: 1.0, guardBreak: true, hitstop: .055, shake: .42, color: col, dir: kDir });
          }
        }
      }

      // Pivotes entre dashes y frenada final: fricción suave manteniendo control de mira
      if (t < 1.22) f.yaw = aimYawFor(f);
      const fr = Math.exp(-10 * dt);
      f.vel.x *= fr; f.vel.z *= fr;
    },
  });
});

/* ===== personajes/javi/Skills/Code/Embestida de Hombro/shoulderDash.js ===== */
/* Habilidad: Embestida de Hombro  ·  personaje: javi  ·  movimiento: shoulderDash
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('shoulderDash', function (f, o) {
    const set = new Set();
    startAction(f, {
      name: 'shdash', dur: .75, aim: true, noControl: true, lockYaw: true, ghost: true, anim: [[0, 'charge', 800], [.1, 'mega', 1100]],
      start: () => { sfx('an_swing_heavy', f.pos); sfx('an_swing', f.pos); },
      tick: (a, t) => {
        const F = fwd(f.yaw);
        if (t < .42) {
          f.vel.x = F.x * 30; f.vel.z = F.z * 30; emit(f.pos.x, f.pos.y + rand(.3, 1.6), f.pos.z, rand(-1, 1), rand(0, 1), rand(-1, 1), '#ff2a3c', .2, .3, 0, 3);
          if (hitArea(f, front(f, 1.2, 1.1), 1.4, { dmg: 8, kb: 14, up: 4, ragdoll: .9, color: '#ff2a3c', guardBreak: true, set, hitstop: .06, shake: .4 })) { impactStar(front(f, 1.2, 1.1), '#ffffff', 2, .2); worldDamage(front(f, 1.6, 1.1), 3, 1, 12, 1.2); }
        } else if (!a.stopped) { a.stopped = true; a.ghost = false; f.vel.x *= .1; f.vel.z *= .1; }
      },
      onEnd: () => { f.vel.x *= .3; f.vel.z *= .3; },
    });
  });

/* ===== personajes/javi/Skills/Code/Lanza Leal/spearThrow.js ===== */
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
      grabVictimRelease(f, dragTg);
    };
    const releaseH2Finisher = () => {
      grabVictimRelease(f, finTg);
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
      if (!finTg || finThrown || !finTg.alive) return;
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
      if (!finTg.remote) finTg.stun = Math.max(finTg.stun, 1.8);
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
          if (!isFinal && !g.isBoss && g.hp <= 16) {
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
      if (!dragSnap || !dragTg || dragThrown || !dragTg.alive) return;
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

          if (!f.remote && linkReady) {
            const caught = strikeFront(2.55, 1.90, { dmg: 2.2, stun: 3.8, kb: 0, up: 0, hitstop: .055, shake: .28, sound: 'm1_3' }, false);
            if (caught && caught.alive && !caught.isBoss) {
              enterH2Drag(caught, a.t);
              sendActionNet(f, { m: 's2d', v: netFighterId(caught), yw: r2(f.yaw) });
              return;
            }
          }
          // Variante de Muerte H2 ("Ejecución en Espiral"): si conecta el golpe 4 sobre víctima con poca vida (<= 9 HP)
          let deathCand = null;
          if (!f.remote) for (const g of enemiesOf(f)) {
            if (!g.alive || g.isBoss || g.iframes > 0 || Math.abs(g.pos.y - f.pos.y) > 2.3) continue;
            if (g.hp <= 9.0 && chestOf(g).distanceTo(front(f, 2.55, 1.15)) < 1.90 + (g.hitR || 0)) {
              deathCand = g; break;
            }
          }
          if (deathCand) {
            if (deathCand.ragdoll > 0) deathCand.ragdoll = 0;
            const stageDmg = Math.max(0.1, Math.min(1.5, deathCand.hp * 0.35));
            const res = applyHit(f, deathCand, { dmg: stageDmg, stun: 2.2, kb: 0, up: 0, otg: true, dir: F, color: '#7ef6ff', hitstop: .05, shake: .28, sound: 'm1_3' });
            if (res === true && deathCand.alive) {
              enterH2Finisher(deathCand, a.t);
              sendActionNet(f, { m: 's2f', v: netFighterId(deathCand), yw: r2(f.yaw) });
              return;
            }
          }
          if (!f.remote) strikeFront(2.55, 1.85, { dmg: 6.2, kb: 19, up: 5.8, ragdoll: 1.0, hitstop: .08, shake: .36, sound: 'm1_4' }, true);
        },
      },
    ];

    const enterH2Drag = (caught, startAt) => {
      dragTg = caught; dragStart = startAt;
      dragFinActive = false; dragFinSpinSfx = false; dragFinRageFx = false; dragFinGlint = false;
      scrapeIdx = 0; slamDone = false; chargeFxDone = false; brakeFxDone = false; pantFxDone = false;
      stepFxT = 0; ghostFxT = 0;
      s2Act.bbClip = 'habilidad_2_arrastre'; s2Act.bbStart = startAt; s2Act.dur = startAt + 3.75;
      s2Act.noControl = true; s2Act.lockYaw = true; s2Act.invuln = true;
      s2Act.postPose = (_act, _t, dt) => alignVictimPostPose(dt);
      grabVictimStart(f, dragTg, 'habilidad_2_arrastre_victima', 4.2);
      const lhp = leftHandPt(), gc = chestOf(dragTg);
      animeEyeGlint(front(f, .20, 1.54), '#8cf6ff', .24);
      hab2GrabLockFx(lhp, gc, '#6ef3ff');
      popText(gc, '¡AGARRE!', '#6ef3ff', 22);
      sfx('an_grab', f.pos);
    };
    const enterH2Finisher = (cand, startAt) => {
      finTg = cand; finStart = startAt; finThrown = false; finDrillT = 0; finRingDone = false; finShingDone = false;
      s2Act.bbClip = 'habilidad_2_finisher'; s2Act.bbStart = startAt; s2Act.dur = startAt + 1.38;
      s2Act.noControl = true; s2Act.lockYaw = true; s2Act.armor = true;
      f.iframes = Math.max(f.iframes, 1.45);
      s2Act.postPose = (_act, _t, dt2) => { if (finTg && !finThrown) alignH2FinVictim(Math.max(0, _t - finStart), dt2); };
      grabVictimStart(f, finTg, 'habilidad_2_finisher_victima', 2.4);
      const gc = chestOf(finTg);
      hab2GrabLockFx(spearPt(22), gc, '#7ef6ff');
      if (typeof VFX3D !== 'undefined') VFX3D.sonicCone3D(gc, fwd(f.yaw), '#7be9ff', { scale: 1.25, dur: .34 });
      sfx('an_pierce', f.pos, 1.0); sfx('an_elec_charge', f.pos, .88);
      startH2FinCam();
    };
    const enterH2DragFinisher = (startAt) => {
      if (dragFinActive || !dragTg || !dragTg.alive) return;
      dragFinActive = true; dragFinT0 = startAt;
      s2Act.bbClip = 'habilidad_2_arrastre_finisher'; s2Act.bbStart = startAt; s2Act.dur = startAt + 1.66;
      s2Act.armor = true; s2Act.lockYaw = true;
      f.iframes = Math.max(f.iframes, 1.75);
      dragTg.choreTrack = javiBBTrack('habilidad_2_arrastre_finisher_victima', 'javi');
      dragTg.choreTime = 0; dragTg.choreFrame = G.time;
      if (dragTg.anim) dragTg.anim.bbR6 = true;
      startDragFinCam();
    };

    const s2Act = {
      name: 'sthrow', bbClip: 'habilidad_2_lanza_leal', bbStart: 0, dur: 1.60, aim: true, speedMul: .20,
      onNet(ev) {
        if (!ev) return;
        const tg = fighterByNetId(ev.v);
        if (ev.m === 's2d' && !dragTg && finStart < 0 && tg && tg.alive) {
          if (isFinite(+ev.yw)) f.yaw = +ev.yw;
          enterH2Drag(tg, s2Act.t);
        } else if (ev.m === 's2f' && finStart < 0 && !dragTg && tg && tg.alive) {
          if (isFinite(+ev.yw)) f.yaw = +ev.yw;
          enterH2Finisher(tg, s2Act.t);
        } else if (ev.m === 's2df' && dragTg && !dragFinActive) {
          enterH2DragFinisher(s2Act.t);
        }
      },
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
            const scrapeDmg = (!dragTg.isBoss && dragTg.hp <= 15)
              ? (dragTg.hp > 1.8 ? Math.min(1.0, Math.max(0.2, dragTg.hp - 1.5)) : Math.max(0.1, dragTg.hp * 0.25))
              : 1.0;
            applyHit(f, dragTg, { dmg: scrapeDmg, stun: 2.0, kb: 0, up: 0, guardBreak: true, dir: F, color: col, hitstop: .018, shake: sprintPhase ? .18 : .10, sound: 'm1_1' });
            crackDecal(sp, sprintPhase ? 1.55 : 1.15); sfx('an_debris', sp, sprintPhase ? .9 : .6);
            hab2DragGroundFx(sp, back, col, { sprint: sprintPhase, smoke: sprintPhase ? 6 : 4, rocks: sprintPhase ? 9 : 5, sparks: sprintPhase ? 6 : 3 });
          }
          return;
        }

        // Variante de Muerte de 1+2 (Arrastre): si al terminar la carrera la víctima tiene poca vida (<= 11.5 HP)
        if (!f.remote && !dragFinActive && !dragTg.isBoss && dragTg.alive && dragTg.hp <= 11.5) {
          enterH2DragFinisher(t);
          sendActionNet(f, { m: 's2df', v: netFighterId(dragTg) });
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
    };
    startAction(f, s2Act);
  });

/* ===== personajes/javi/Skills/Code/Parry del Dragón/javiParry.js ===== */
/* Habilidad: Parry del Dragón · personaje: javi · ranura: awk 4 · id: javiParry
   Usa el clip BBS/R6 parry_del_dragon_inicio.json (2.00s) + entrada marcial estilo TSB:
   paso atrás de anticipación -> chasquido diagonal de guardia con sello celeste, destello ocular
   y energía convergente -> si lo golpean, distorsión de campo (camWarp), impact frame y duelo anime. */
CF.habilidad('javiParry', function () {
  return function (f, o) {
    const WINDOW = (o && o.window) || 1.85;
    const col = '#38c8ff';
    prepWeapon(f);
    sfx('an_shing', f.pos, .95);
    sfx('an_elec_charge', f.pos, .55);
    if (f.isPlayer) CAMFX.zoom = Math.max(CAMFX.zoom, .22);

    const sparkSpear = () => {
      if (!f.spear || !f.spearOut) return;
      f.model.root.updateMatrixWorld(true);
      const tip = anchorPoint(f, 'tip');
      const mid = f.spear.localToWorld(new V3(0, 0, 12 * PX));
      animeLightning(mid, tip, '#7be9ff', { dur: .14, segs: 7, thick: .022, branches: 1 });
      animeNeedles(tip, '#ffd54f', { n: 4, dir: fwd(f.yaw), speed: 8, len: .65, spread: .7, dur: .16 });
      sfx('an_zap', tip, .35);
    };

    startAction(f, {
      name: 'javiParry',
      bbClip: 'parry_del_dragon_inicio',
      dur: WINDOW,
      counter: true,
      armor: true,
      aim: true,
      speedMul: .18,
      eyes: true,
      steps: [
        {
          at: .20,
          fn: () => {
            const Fy = fwd(f.yaw);
            animeGroundSeal(f.pos, col, 3.1, Math.max(.5, WINDOW - .24), undefined, { noCrack: true });
            animeDustRing(f.pos, 14, 2.5, '#8fa3b8');
            animeSlash(f, '#7be9ff', { tilt: .45, r: 2.05, w: .26, len: 2.5, dur: .20, dir: 1, y: 1.15 });
            animeHitFlare(front(f, .95, 1.25), Fy, '#ffd54f', { size: 1.25, dur: .16 });
            f.model.root.updateMatrixWorld(true);
            const hp = headPos(f);
            animeEyeGlint(new V3(hp.x + Fy.x * .28, hp.y - .02, hp.z + Fy.z * .28), '#7be9ff', .26);
            sfx('an_swing', f.pos, .88);
            sfx('an_zap', f.pos, .62);
            if (f.isPlayer) G.shake = Math.max(G.shake, .18);
          },
        },
        { at: .52, fn: sparkSpear },
        { at: .94, fn: sparkSpear },
        { at: 1.36, fn: sparkSpear },
      ],
      tick: (a, t, dt) => {
        // Agujas de aire convergiendo hacia la guardia durante la ventana activa
        if (t > .24 && t < WINDOW - .22 && Math.random() < dt * 16) {
          const ang = rand(0, TAU), r = rand(1.9, 3.2);
          const p0 = new V3(f.pos.x + Math.cos(ang) * r, f.pos.y + rand(.25, 1.55), f.pos.z + Math.sin(ang) * r);
          animeNeedles(p0, col, { n: 1, dir: chestOf(f).sub(p0), speed: 12, len: .75, spread: .10, dur: .16 });
        }
      },
      onCounter: (t, att) => {
        if (!att || !att.alive || att.cineLock || att.grabbed) { counterHit(t, att); return; }
        f.yaw = yawTo(f, att);
        f.iframes = Math.max(f.iframes, 2.5);
        const clash = front(f, 1.05, 1.28);
        const Fy = fwd(f.yaw);
        impactFrame(col, .09);
        if (f.isPlayer) {
          camWarp(.82, 1);
          G.slowT = Math.max(G.slowT, .16);
          G.fovKick = Math.max(G.fovKick, 9);
          G.linesI = 1;
        }
        G.shake = Math.max(G.shake, .68);
        animeHitFlare(clash, Fy, '#ffffff', { heavy: true, size: 2.6, cross: true });
        animeSlam(f.pos, col, { r: 4.6, shards: 8, needles: 16, fins: 10, dur: .30, noDome: true, noCrack: true });
        ringAt(clash, '#7be9ff', 3.4, .26, 'face', f.yaw);
        for (let i = 0; i < 2; i++) {
          const a = f.yaw + (i ? .9 : -.9);
          animeLightning(clash, new V3(clash.x + Math.sin(a) * 2.4, clash.y + rand(.6, 1.8), clash.z + Math.cos(a) * 2.4), '#ffd54f', { dur: .18, segs: 9, thick: .028, branches: 1 });
        }
        sfx('an_shing', clash, 1.0);
        sfx('counter', f.pos);
        sfx('an_zap', f.pos, .95);
        popText(chestOf(f), '¡PARRY DEL DRAGÓN!', '#7be9ff', 26);
        runChore(f, att, CHORE.javiParry);
      },
    });
  };
});

/* ===== personajes/javi/Skills/Code/Patada Giratoria/manjiKick.js ===== */
/* Habilidad: Patada Giratoria  ·  personaje: javi  ·  movimiento: manjiKick
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('manjiKick', function (f, o) {
    const F = () => fwd(f.yaw), kick = (dmg, kb, up, rag, fin) => () => {
      f.vel.x += F().x * (fin ? 4 : 2); f.vel.z += F().z * (fin ? 4 : 2); const p = front(f, 1.5, 1.0);
      slashLine(front(f, .3, .5), front(f, 2.6, 1.3), '#ffffff', .16, .16); sfx('an_swing', f.pos, .7);
      if (hitArea(f, p, fin ? 1.5 : 1.3, { dmg, kb, up, ragdoll: rag, stun: fin ? 0 : .5, color: o.color, set: new Set(), hitstop: fin ? .12 : .04, shake: fin ? .6 : .2 })) { impactStar(p, '#ffffff', fin ? 2.4 : 1.4, .2); burst(p, fin ? 20 : 8, o.color, 8, .14, .3, 0); }
      if (fin) { ghost(f, o.color, .5, .3); worldDamage(p, 3.4, 1.1, 14, .9); }
    };
    startAction(f, {
      name: 'manji', dur: 1.05, aim: true, speedMul: .35, anim: [[0, 'kick_w', 800], [.1, 'kick', 1500], [.3, 'kick_w', 700], [.36, 'kick', 1500], [.58, 'spinPose', 900], [.66, 'kick', 1700]],
      steps: [{ at: .14, fn: kick(4, 3, 0, 0) }, { at: .4, fn: kick(4, 3, 0, 0) }, { at: .72, fn: kick(9, 21, 6, 1.2, true) }],
    });
  });

/* ===== personajes/javi/Skills/Code/Picado del Dragón/javiDive.js ===== */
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

/* ===== personajes/javi/Skills/Code/Puño Divergente/fistDiv.js ===== */
/* Habilidad: Puño Divergente  ·  personaje: javi  ·  movimiento: fistDiv
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('fistDiv', function (f, o) {
    const first = new Set(), F = () => fwd(f.yaw);
    startAction(f, {
      name: 'fistdiv', dur: .95, aim: true, speedMul: .4, anim: [[0, 'jabR_w', 700], [.15, 'jabR', 1500], [.5, 'jabR_w', 500], [.58, 'mega', 1500]],
      start: () => sfx('an_swing', f.pos),
      steps: [
        { at: .2, fn: () => { f.vel.x += F().x * 3; f.vel.z += F().z * 3; const p = front(f, 1.4, 1.2); hitArea(f, p, 1.3, { dmg: 6, kb: 3, stun: .7, color: o.color, set: first }); impactStar(p, '#ffffff', 1.6, .18); burst(p, 10, o.color, 6, .12, .3, 0); sfx('an_swing', f.pos, .6); } },
        { at: .64, fn: () => {   // el segundo impacto llega después, en el mismo punto
          for (const g of first) { if (!g.alive) continue; const c = chestOf(g); impactStar(c, '#ff4a5a', 2.6, .3); ringAt(c, '#ffffff', 3.2, .35); burst(c, 22, '#ffffff', 9, .16, .4, 0); applyHit(f, g, { dmg: 9, kb: 17, up: 5, ragdoll: 1.1, dir: F(), color: '#ff4a5a', hitstop: .1, shake: .5 }); }
          if (!first.size) impactStar(front(f, 1.6, 1.2), '#ffffff', 1.4, .2);
          worldDamage(front(f, 1.8, 1.2), 3.2, 1, 12, .8); sfx('an_hit_heavy', f.pos, .8);
        } },
      ],
    });
  });

/* ===== personajes/javi/Skills/Code/Rompe Suelo/groundBreak.js ===== */
/* Habilidad: Rompe Suelo  ·  personaje: javi  ·  movimiento: groundBreak
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('groundBreak', function (f, o) {
    startAction(f, {
      name: 'gbreak', dur: 1.05, aim: true, speedMul: .25, anim: [[0, 'lift', 700], [.4, 'plunge', 1800]],
      start: () => { f.vel.y = 15; sfx('an_swing_heavy', f.pos); },
      steps: [
        { at: .36, fn: () => { f.vel.y = -34; sfx('an_swing', f.pos); } },
        { at: .62, fn: () => {
          const c = new V3(f.pos.x, f.pos.y + .5, f.pos.z); ringAt(new V3(f.pos.x, f.pos.y + .1, f.pos.z), '#ff2a3c', 9, .6); ringAt(new V3(f.pos.x, f.pos.y + .1, f.pos.z), '#ffffff', 6, .45); burst(c, 40, '#ffd9a0', 11, .22, .6, .6); burst(c, 18, '#ff2a3c', 9, .16, .5, 0);
          impactStar(c, '#ffffff', 3.6, .35); sfx('an_explosion', f.pos); G.hitstop = Math.max(G.hitstop, .12);
          hitArea(f, c, 6.5, { dmg: 17, kb: 18, up: 9, ragdoll: 1.4, color: '#ff2a3c', guardBreak: true, set: new Set(), shake: 1 }); worldDamage(c, 8, 2.2, 34, 2.2);
        } },
      ],
    });
  });

/* ===== personajes/javi/Skills/Code/Ráfaga de Puños/fistFlurry.js ===== */
/* Habilidad: Ráfaga de Puños  ·  personaje: javi  ·  movimiento: fistFlurry
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('fistFlurry', function (f, o) {
    const an = [[0, 'jabR_w', 800]], steps = [], held = new Set();
    for (let i = 0; i < 9; i++) {
      an.push([.1 + i * .1, i % 2 ? 'jabL' : 'jabR', 1500]);
      steps.push({ at: .16 + i * .1, fn: () => { const p = front(f, 1.4 + rand(-.2, .2), 1.2 + rand(-.3, .3)), hs = new Set();
        if (hitArea(f, p, i === 0 ? 1.8 : 1.5, { dmg: 2.1, kb: 0, stun: .5, color: o.color, set: hs, hitstop: .02 })) { for (const g of hs) held.add(g); impactStar(p, i % 2 ? '#ffffff' : o.color, 1.1, .12); } sfx('an_swing', f.pos, .35); burst(p, 3, '#ffffff', 5, .1, .2, 0); } });
    }
    an.push([1.08, 'upper_w', 800], [1.16, 'upper', 1500]);
    steps.push({ at: 1.2, fn: () => { const p = front(f, 1.4, 1.3); hitArea(f, p, 1.4, { dmg: 7, kb: 2, up: 13, ragdoll: .9, color: o.color, set: new Set(), hitstop: .1, shake: .5 }); impactStar(p, '#ffffff', 2.2, .25); ringAt(p, o.color, 3, .3); worldDamage(p, 3, 1, 10, .7); } });
    startAction(f, { name: 'flurry', dur: 1.55, aim: true, speedMul: .3, anim: an, steps, onEnd: () => held.clear(),
      tick: (a, t, dt) => {   // el rival queda agarrado delante hasta el gancho final: no se suelta ni sale despedido
        if (t > 1.2) return; const c = front(f, 1.35, 0), k = Math.min(1, dt * 16);
        for (const g of held) { if (!g.alive || g.ragdoll > 0) { held.delete(g); continue; } g.vel.x = g.vel.z = 0; g.vel.y = Math.max(g.vel.y, 0); g.stun = Math.max(g.stun, .3); g.pos.x += (c.x - g.pos.x) * k; g.pos.z += (c.z - g.pos.z) * k; }
      } });
  });

/* ===== personajes/javi/Skills/Code/Torbellino/whirl.js ===== */
/* Habilidad: Asalto de Pértiga (Continuidad fluida con peso, acoplamiento exacto Javi<->Víctima con 0 desfase de vk, cero teleports al finalizar)  ·  personaje: javi  ·  movimiento: whirl */
CF.mover('whirl', function (f, o) {
    const col = o.color || f.ch.color;
    let planted = false, pulled = false, swingFx = false, comboSwitched = false, chaseDone = false;
    let plantedSpear = null, plantPos = null, anchorA = null, F0 = null, R0 = null;
    let hitTg = null, kickAt = -1, kickDir = null, vStartPos = null, chaseStartPos = null;
    let b2 = false, b3 = false, b4 = false, apexDone = false, b5 = false, finisherDone = false;
    let pairOrigin = null, pairDir = null, advCur = 0, advTarget = 0, gapCur = 1.85, gapTarget = 1.85;
    let finActive = false, finT0 = 0, finOrigin = null, finImpactPt = null, finDir = null;
    let finB1 = false, finB2 = false, finB3 = false, finApex = false, finSlam = false, finPull = false;
    let finCamPos = null, finCamLook = null, finCamRoll = 0, finTrailT = 0;
    const ez = u => 1 - Math.pow(1 - clamp(u, 0, 1), 3);

    const smooth = u => { const c = clamp(u, 0, 1); return c * c * (3 - 2 * c); };
    const mix = (a, b, u) => a + (b - a) * u;
    const rightDir = y => new V3(-Math.cos(y), 0, Math.sin(y));
    const spearPt = zOff => {
      if (!f.model || !f.model.root) return chestOf(f);
      f.model.root.updateMatrixWorld(true);
      return f.spear && f.spearOut && f.spear.visible ? f.spear.localToWorld(new V3(0, 0, zOff * PX)) : chestOf(f);
    };

    const unplantSpear = () => {
      if (plantedSpear) {
        scene.remove(plantedSpear);
        plantedSpear = null;
      }
      if (typeof w3Act !== 'undefined') w3Act._hideSpear = false;
      if (f.spear) f.spear.visible = true;
    };

    const releaseVictim = () => {
      grabVictimRelease(f, hitTg);
    };
    const stopH3FinCam = () => {
      if (G.camScript && G.camScript._javiH3Fin) G.camScript = null;
    };
    const startH3FinCam = () => {
      if (!f.isPlayer || G.camScript) return;
      finCamPos = camera.position.clone();
      finCamLook = chestOf(f).clone();
      finCamRoll = 0;
      G.camScript = {
        _javiH3Fin: true,
        fn(dt) {
          if (!finActive || !f.alive || !f.action) return false;
          const fk = Math.max(0, f.action.t - finT0);
          const F0 = finDir, R0 = new V3(-F0.z, 0, F0.x);
          const focusP = (hitTg && hitTg.alive && fk < 1.00)
            ? finImpactPt.clone().add(new V3(0, 0.85, 0))
            : chestOf(f).clone().addScaledVector(F0, 1.4);
          const wantPos = new V3(), wantLook = focusP.clone();
          let wantFov = 60, wantRoll = 0, lerpSpd = 12;

          if (fk < 0.78) {
            // Plano orbital bajo a ras del piso mostrando el tornado en pértiga (3 vueltas)
            const u = smooth(fk / 0.78);
            const ang = (u - 0.25) * 1.45;
            wantPos.copy(finImpactPt).addScaledVector(R0, 5.4 * Math.cos(ang)).addScaledVector(F0, 5.4 * Math.sin(ang));
            wantPos.y = finImpactPt.y + 1.9 + u * 0.6;
            wantFov = 60 + u * 6;
            wantRoll = -0.05 * Math.sin(u * Math.PI);
            lerpSpd = 13;
          } else if (fk < 1.02) {
            // Se pega al costado izquierdo de Javi viendo cargar y detonar el batazo horizontal
            const u = smooth((fk - 0.78) / 0.24);
            wantPos.copy(finImpactPt).addScaledVector(R0, 4.8 - u * 0.6).addScaledVector(F0, -2.6 + u * 0.6);
            wantPos.y = finImpactPt.y + 1.85;
            wantFov = 64 - u * 4;
            wantRoll = -0.04 * u;
            lerpSpd = 14;
          } else {
            // Sigue la dirección del misil horizontal + pullback con shockwave
            const u = ez((fk - 1.02) / 0.46);
            wantPos.copy(finImpactPt).addScaledVector(R0, 4.2 + u * 2.4).addScaledVector(F0, -2.0 - u * 1.4);
            wantPos.y = finImpactPt.y + 1.85 + u * 0.45;
            wantLook.copy(finImpactPt).addScaledVector(F0, 2.2 * (1 - u * 0.6)).add(new V3(0, 0.9, 0));
            wantFov = 74 - u * 14;
            wantRoll = 0.04 * (1 - u);
            lerpSpd = 10;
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
        cleanup: stopH3FinCam,
      };
    };
    const computeH3FinPos = (fk) => {
      const F0 = finDir, R0 = new V3(-F0.z, 0, F0.x);
      const imp = finImpactPt;
      const impGy = groundAt(imp.x, imp.z, imp.y + 0.8);
      // Víctima SIEMPRE en el suelo hasta el batazo horizontal en 1.00s (cero elevación aérea!)
      const vp = new V3(imp.x, impGy, imp.z);

      const ap = new V3();
      if (fk < 0.16) {
        const u = smooth(fk / 0.16);
        const sx = mix(finOrigin.x, imp.x - F0.x * 1.45, u);
        const sz = mix(finOrigin.z, imp.z - F0.z * 1.45, u);
        ap.set(sx, groundAt(sx, sz, finOrigin.y + 0.6), sz);
      } else if (fk < 0.76) {
        // 3 vueltas horizontales en órbita cerrada alrededor de la víctima caída
        const u = clamp((fk - 0.16) / 0.60, 0, 1);
        const ang = Math.PI + u * TAU * 1.85;
        const rad = 1.55;
        const ax = imp.x + F0.x * Math.cos(ang) * rad + R0.x * Math.sin(ang) * rad;
        const az = imp.z + F0.z * Math.cos(ang) * rad + R0.z * Math.sin(ang) * rad;
        ap.set(ax, groundAt(ax, az, impGy + 0.6) + 0.35 * Math.sin(u * Math.PI), az);
      } else {
        // Planta los pies atrás-izquierda para meter el batazo horizontal homerun hacia `finDir`
        const u = smooth(Math.min(1, (fk - 0.76) / 0.24));
        const lastAng = Math.PI + TAU * 1.85;
        const sx = imp.x + F0.x * Math.cos(lastAng) * 1.55 + R0.x * Math.sin(lastAng) * 1.55;
        const sz = imp.z + F0.z * Math.cos(lastAng) * 1.55 + R0.z * Math.sin(lastAng) * 1.55;
        const gx = imp.x - F0.x * 1.55, gz = imp.z - F0.z * 1.55;
        const px = mix(sx, gx, u), pz = mix(sz, gz, u);
        ap.set(px, groundAt(px, pz, impGy + 0.6), pz);
      }
      const ac = clampArena(ap, 0.9), vc = clampArena(vp, 0.9);
      ap.x = ac.x; ap.z = ac.z; vp.x = vc.x; vp.z = vc.z;
      return { ap, vp };
    };
    const syncH3FinActors = (fk, dt) => {
      if (!finActive || !finImpactPt) return;
      const { ap, vp } = computeH3FinPos(fk);
      f.pos.copy(ap);
      f.vel.set(0, 0, 0);
      f.onGround = (fk <= 0.18 || fk >= 0.74);
      if (fk < 0.78 && Math.hypot(vp.x - f.pos.x, vp.z - f.pos.z) > 0.20) {
        f.yaw = yawTo(f, { pos: vp });
      } else {
        f.yaw = Math.atan2(finDir.x, finDir.z);
      }
      if (f.model && f.model.root) {
        f.model.root.position.copy(f.pos);
        f.model.root.rotation.y = f.yaw;
        f.model.root.updateMatrixWorld(true);
      }
      if (hitTg && hitTg.alive && fk < 1.00) {
        hitTg.pos.copy(vp);
        hitTg.vel.set(0, 0, 0);
        hitTg.onGround = true;
        if (!hitTg.remote) hitTg.stun = Math.max(hitTg.stun, 1.8);
        hitTg.yaw = Math.atan2(-finDir.x, -finDir.z);
        if (hitTg.choreTrack && hitTg.anim && dt > 0) {
          hitTg.anim.bbR6 = true;
          hitTg.anim.play(hitTg.choreTrack, Math.min(1.48, fk), dt, true);
          hitTg.choreTime = Math.min(1.48, fk);
          hitTg.choreFrame = G.time;
        }
        if (hitTg.model && hitTg.model.root) {
          hitTg.model.root.position.copy(hitTg.pos);
          hitTg.model.root.rotation.y = hitTg.yaw;
          hitTg.model.root.updateMatrixWorld(true);
        }
      }
    };

    const triggerFinisher = (g, F) => {
      if (finisherDone || !g) return;
      finisherDone = true;
      const p = chestOf(g);
      animeImpactSequence('#38f5d2');
      hab3CycloneVortex(g.pos, '#38f5d2', { r: 3.9, h: 4.3, dur: .90 });
      hab3CycloneCatch(p, F, '#ffffff', { heavy: true, size: 3.0, dur: .36 });
      lightColumn(g.pos, '#38f5d2');
      popText(p, '¡ASALTO DE PÉRTIGA!', '#5ff0ff', 28);
      if (f.isPlayer) G.slowT = Math.max(G.slowT, .24);
    };

    const strikeFollow = (distF, rad, hitOpts, isFinal) => {
      const F = fwd(f.yaw), center = front(f, distF, 1.15);
      const hitSet = new Set();
      let killed = null;

      const doHit = g => {
        if (!g || !g.alive || hitSet.has(g)) return;
        hitSet.add(g);
        const wasAlive = g.alive;
        if (g.ragdoll > 0 && !isFinal) g.ragdoll = 0;
        let opts = hitOpts;
        if (!isFinal && !g.isBoss && g.hp <= 22) {
          const safeDmg = g.hp > 2.0 ? Math.min(opts.dmg || 0, Math.max(0.25, g.hp - 1.5)) : Math.max(0.1, g.hp * 0.25);
          opts = { ...opts, dmg: safeDmg };
        }
        const res = applyHit(f, g, opts);
        if (res === true) {
          f.lastM1Target = g;
          f.lastM1Time = G.time;
          if (!isFinal) hab3CycloneCatch(chestOf(g), F, col, { size: 1.95, dur: .24 });
          if (wasAlive && !g.alive && !killed) killed = g;
        }
      };

      if (hitTg && hitTg.alive) doHit(hitTg);
      for (const g of enemiesOf(f)) {
        if (hitSet.has(g) || !g.alive) continue;
        if (chestOf(g).distanceTo(center) < rad + (g.hitR || 0)) doHit(g);
      }
      if (killed) {
        if (!isFinal) releaseVictim();
        triggerFinisher(killed, F);
      }
    };

    const enterH3Combo = (best, dAim, tAt) => {
      hitTg = best;
      kickAt = tAt;
      kickDir = dAim.clone();
      vStartPos = best.pos.clone();
      w3Act.dur = 3.90;
      grabVictimStart(f, hitTg, 'habilidad_3_impulso_victima', 3.3);
    };
    const enterH3Finisher = (tAt, originPt, finDirV, impPt) => {
      finActive = true;
      finT0 = tAt;
      finOrigin = originPt.clone();
      finDir = finDirV.clone();
      finImpactPt = impPt.clone();
      w3Act.bbClip = 'habilidad_3_finisher';
      w3Act.bbStart = tAt;
      w3Act.dur = tAt + 1.48;
      w3Act.armor = true;
      f.iframes = Math.max(f.iframes, 1.68);
      if (hitTg) {
        hitTg.choreTrack = javiBBTrack('habilidad_3_finisher_victima', 'javi');
        hitTg.choreTime = 0;
        hitTg.choreFrame = G.time;
        if (!hitTg.remote) hitTg.stun = 2.6;
        if (hitTg.anim) hitTg.anim.bbR6 = true;
      }
      startH3FinCam();
    };

    const w3Act = {
      name: 'whirl',
      bbClip: 'habilidad_3_torbellino',
      bbStart: 0,
      dur: 1.92,
      aim: true,
      noControl: true,
      lockYaw: true,
      speedMul: 0,
      onNet(ev) {
        if (!ev) return;
        const tg = fighterByNetId(ev.v);
        if (ev.m === 'w3c' && !hitTg && tg && tg.alive) {
          enterH3Combo(tg, new V3(+ev.dx || 0, 0, +ev.dz || 1).normalize(), w3Act.t);
          hab3CycloneCatch(chestOf(tg), kickDir, '#6ef3ff', { heavy: true, size: 2.5, dur: .34 });
        } else if (ev.m === 'w3f' && !finActive) {
          if (!hitTg && tg && tg.alive) hitTg = tg;
          enterH3Finisher(w3Act.t, new V3(+ev.ox || f.pos.x, +ev.oy || f.pos.y, +ev.oz || f.pos.z), new V3(+ev.dx || 0, 0, +ev.dz || 1).normalize(), new V3(+ev.ix || f.pos.x, +ev.iy || f.pos.y, +ev.iz || f.pos.z));
        }
      },
      start: () => {
        f.vel.set(0, 0, 0);
        sfx('an_swing_heavy', f.pos, .55);
        animeEyeGlint(front(f, .18, 1.54), '#8cf6ff', .24);
        for (const g of G.fighters) if (g !== f && g.alive && dist2d(f, g) < 14) javiSpeak(g, 'reac_torbellino');
      },
      onEnd: () => {
        finActive = false;
        stopH3FinCam();
        unplantSpear();
        releaseVictim();
        f.vel.x = 0; f.vel.z = 0;
      },
      postPose: (_act, _t, dt) => {
        if (finActive) { syncH3FinActors(Math.max(0, _act.t - finT0), dt); return; }
        if (!hitTg || !hitTg.alive || !hitTg.choreTrack) return;
        // Mantiene 0.000s de desfase entre el clip de Javi (t>=1.32s) y los impactos de la víctima!
        const vk = _act.t < 1.32
          ? .24 * clamp((_act.t - kickAt) / Math.max(.05, 1.32 - kickAt), 0, 1)
          : clamp(.24 + (_act.t - 1.32), 0, 2.26);
        if (hitTg.anim) {
          hitTg.anim.bbR6 = true;
          hitTg.anim.play(hitTg.choreTrack, vk, dt, true);
        }
        hitTg.choreTime = vk;
        hitTg.choreFrame = G.time;
        hitTg.yaw = wrapA(f.yaw + Math.PI);
        if (!hitTg.remote) hitTg.stun = Math.max(hitTg.stun, .45);
        hitTg.vel.set(0, 0, 0);
        if (hitTg.model && hitTg.model.root) {
          hitTg.model.root.position.copy(hitTg.pos);
          hitTg.model.root.rotation.y = hitTg.yaw;
          hitTg.model.root.updateMatrixWorld(true);
        }
      },
      tick: (a, t, dt) => {
        if (finActive) {
          const fk = t - finT0;
          syncH3FinActors(fk, 0);
          // 0.16s: Barrido rasante derribando al rival + vórtice ciclónico alrededor
          if (!finB1 && fk >= 0.16) {
            finB1 = true;
            sfx('an_swing_heavy', f.pos, 1.0); sfx('tsb_whoosh', f.pos, .90);
            hab3WhirlBlade(f, '#38f5d2', { tilt: .08, r: 2.8, y: .45, len: TAU * .80, dur: .24, dir: -1 });
            hab3CycloneVortex(finImpactPt, '#38f5d2', { r: 3.4, h: 4.0, dur: .80 });
            if (typeof VFX3D !== 'undefined') VFX3D.vortexCharge3D(finImpactPt, '#38f5d2', { scale: 1.25, dur: .62 });
            if (hitTg && hitTg.alive) applyHit(f, hitTg, { dmg: 0.15, kb: 0, up: 0, stun: 2.0, otg: true, dir: finDir, color: '#38f5d2', hitstop: .035, shake: .22, sound: 'm1_2' });
          }
          // Estela continua mientras orbita en el suelo
          if (fk >= 0.18 && fk < 0.78) {
            finTrailT -= dt;
            if (finTrailT <= 0) {
              finTrailT = .052;
              ghost(f, '#38f5d2', .34, .14);
              animeDustRing(finImpactPt, 8, 2.6, '#7ef6ff');
            }
          }
          // 0.36s y 0.56s: Golpes 2 y 3 del tornado orbital al ras del suelo
          if (!finB2 && fk >= 0.36) {
            finB2 = true;
            sfx('an_swing', f.pos, .98); sfx('an_zap', f.pos, .85);
            hab3WhirlBlade(f, '#6ef3ff', { tilt: .12, r: 2.9, y: .55, len: TAU * .88, dur: .24, dir: 1 });
            if (typeof VFX3D !== 'undefined') VFX3D.slashArc3D(chestOf(f), f.yaw, '#38f5d2', { scale: 1.4, tilt: .12, dir: 1, dur: .22 });
            if (hitTg && hitTg.alive) {
              applyHit(f, hitTg, { dmg: 0.15, kb: 0, up: 0, stun: 2.0, otg: true, dir: finDir, color: '#38f5d2', hitstop: .035, shake: .24, sound: 'm1_3' });
              hab3CycloneCatch(chestOf(hitTg), finDir, '#38f5d2', { size: 2.1, dur: .20 });
            }
          }
          if (!finB3 && fk >= 0.56) {
            finB3 = true;
            sfx('an_swing_heavy', f.pos, .98); sfx('an_zap', f.pos, .90);
            hab3WhirlBlade(f, '#38f5d2', { tilt: -.12, r: 3.0, y: .60, len: TAU * .90, dur: .24, dir: -1 });
            if (typeof VFX3D !== 'undefined') VFX3D.slashArc3D(chestOf(f), f.yaw, '#6ef3ff', { scale: 1.45, tilt: -.12, dir: -1, dur: .22 });
            if (hitTg && hitTg.alive) {
              applyHit(f, hitTg, { dmg: 0.15, kb: 0, up: 0, stun: 2.0, otg: true, dir: finDir, color: '#38f5d2', hitstop: .04, shake: .28, sound: 'm1_3' });
              hab3CycloneCatch(chestOf(hitTg), finDir, '#ffd86b', { heavy: true, size: 2.4, dur: .22 });
            }
          }
          // 0.78s: Frena cargando el batazo homerun a dos manos
          if (!finApex && fk >= 0.78) {
            finApex = true;
            sfx('an_elec_charge', f.pos, .95); sfx('an_shing', f.pos, .85);
            hab3ApexHalo(spearPt(22), '#38f5d2');
            animeEyeGlint(front(f, .18, 1.54), '#ffffff', .24);
          }
          // 1.00s: ¡BATAZO HORIZONTAL HOMERUN! Dispara a la víctima en línea recta con túnel sónico!
          if (!finSlam && fk >= 1.00) {
            finSlam = true;
            const tgSnap = hitTg;
            const gp = finImpactPt.clone();
            releaseVictim();
            if (tgSnap) {
              tgSnap.pos.copy(gp);
              if (tgSnap.alive) {
                applyHit(f, tgSnap, { dmg: 24, kb: 36, up: 5.2, ragdoll: 1.9, guardBreak: true, noRC: true, otg: true, dir: finDir, color: '#38f5d2', hitstop: .10, shake: .58, sound: 'm1_4' });
              }
            }
            if (typeof VFX3D !== 'undefined') {
              VFX3D.sonicCone3D(chestOf(f).clone().addScaledVector(finDir, .8), finDir, '#38f5d2', { scale: 1.8, dur: .48 });
              VFX3D.slashArc3D(chestOf(f), f.yaw, '#ffd86b', { scale: 1.9, tilt: .08, dir: 1, dur: .30 });
              VFX3D.awakenBurst3D(gp, '#38f5d2', { scale: 1.1, dur: .74 });
            }
            animeImpactSequence('#38f5d2');
            hab3GroundCrater(f.pos.clone(), finDir.clone().negate(), col, { r: 3.4, dur: .55, rocks: 12 });
            hab3CycloneCatch(chestOf(f).clone().addScaledVector(finDir, 1.4), finDir, '#ffffff', { heavy: true, size: 3.2, dur: .36 });
            lightColumn(gp, '#38f5d2', 22, { r: 2.5, dur: .58 });
            sfx('tsb_boom_epic', gp, 1.0); sfx('an_explosion', gp, .95); sfx('an_thunder', gp, .95); sfx('an_swing_heavy', f.pos, 1.0);
            popText(new V3(gp.x, gp.y + 2.0, gp.z), '¡TORBELLINO IMPARABLE!', '#38f5d2', 28);
            if (f.isPlayer) {
              impactFrame('#38f5d2', .11);
              screenFlash(.20);
              camWarp(.80, 1);
              G.fovKick = Math.max(G.fovKick || 0, 14);
              G.shake = Math.max(G.shake, .72);
              G.linesI = 1;
              G.slowT = Math.max(G.slowT || 0, .22);
            }
          }
          if (!finPull && fk >= 1.24) {
            finPull = true;
            sfx('tsb_glint', f.pos, .75);
          }
          return;
        }
        if (t < .34) f.yaw = angLerp(f.yaw, aimYawFor(f), Math.min(1, dt * 8));
        const F = fwd(f.yaw);

        // Movimiento REAL en mapa 0.00s -> 0.44s: carrerita corta hacia adelante
        if (t < .44) {
          const spd = 6.2 * Math.sin(clamp(t / .44, 0, 1) * Math.PI);
          f.vel.x = F.x * spd; f.vel.z = F.z * spd;
        } else if (!planted) {
          f.vel.x = 0; f.vel.z = 0;
        }

        // 1) Clava la lanza justo delante de f.pos (0.44s)
        if (!planted && t >= .44) {
          planted = true;
          anchorA = f.pos.clone();
          F0 = F.clone();
          R0 = rightDir(f.yaw);
          plantPos = anchorA.clone().addScaledVector(F0, .90);
          const gy = groundAt(plantPos.x, plantPos.z, anchorA.y + .4);
          plantPos.y = gy;
          if (f.spear) f.spear.visible = false;
          w3Act._hideSpear = true;
          plantedSpear = buildSpear(1.0);
          plantedSpear.rotation.order = 'YXZ';
          plantedSpear.rotation.y = f.yaw;
          plantedSpear.rotation.x = Math.PI * .5 - .14;
          plantedSpear.position.set(plantPos.x, gy + 21 * PX * Math.sin(Math.PI * .5 - .14), plantPos.z);
          scene.add(plantedSpear);
          hab3GroundCrater(plantPos, F0, col, { r: 2.2, dur: .46, noCrack: false, rocks: 8 });
          hab3ApexHalo(new V3(plantPos.x, gy + .45, plantPos.z), col);
          sfx('an_pierce', plantPos); sfx('an_debris', plantPos, .7);
        }

        // Rodeo por la DERECHA alrededor de la lanza clavada (0.54s -> 1.32s)
        if (anchorA && F0 && R0 && t >= .54 && t <= 1.32) {
          let offR, offF;
          if (t <= 1.08) {
            const u = smooth((t - .54) / .54);
            offR = .86 * Math.sin(Math.PI * u * .86);
            offF = 1.25 * u;
          } else {
            const u2 = smooth((t - 1.08) / .24);
            const rStart = .86 * Math.sin(Math.PI * .86);
            offR = mix(rStart, .36, u2);
            offF = mix(1.25, 1.32, u2);
          }
          const nx = anchorA.x + R0.x * offR + F0.x * offF;
          const nz = anchorA.z + R0.z * offR + F0.z * offF;
          f.pos.set(nx, groundAt(nx, nz, f.pos.y + .5), nz);
          f.vel.set(0, 0, 0);
        }

        if (plantedSpear && t >= .48 && t <= 1.16) {
          plantedSpear.rotation.x = (Math.PI * .5 - .14) + Math.sin((t - .48) * 12) * .095;
        }
        if (!swingFx && t >= .68) {
          swingFx = true;
          const pFx = { pos: (plantPos || f.pos).clone(), yaw: f.yaw };
          hab3WhirlBlade(pFx, '#6ef3ff', { tilt: .26, r: 2.55, y: 1.65, len: TAU * .78, dur: .36, dir: 1 });
          ghost(f, '#38f5d2', .24, .14);
          sfx('an_swing', f.pos, .70);
        }

        // 2) Patada Voladora en el aire (1.02s - 1.22s)
        if (!f.remote && !hitTg && !comboSwitched && t >= 1.02 && t <= 1.22) {
          const center = front(f, 1.35, 1.15);
          let best = null, bestD = 1e9;
          for (const g of enemiesOf(f)) {
            if (!g.alive) continue;
            const d = chestOf(g).distanceTo(center);
            if (d < 2.35 + (g.hitR || 0) && d < bestD) { best = g; bestD = d; }
          }
          if (best) {
            const wasAlive = best.alive;
            if (best.ragdoll > 0) best.ragdoll = 0;
            f.yaw = yawTo(f, best);
            const dAim = fwd(f.yaw);
            const lowHpKick = !best.isBoss && best.hp <= 22;
            const kickDmg = lowHpKick ? (best.hp > 2.0 ? Math.min(4.5, Math.max(0.25, best.hp - 1.5)) : Math.max(0.1, best.hp * 0.25)) : 4.5;
            const res = applyHit(f, best, { dmg: kickDmg, stun: 3.3, kb: 0, up: 0, otg: true, dir: dAim, color: col, hitstop: .075, shake: .32, sound: 'm1_4' });
            if (res === true) {
              f.lastM1Target = best; f.lastM1Time = G.time;
              hab3CycloneCatch(chestOf(best), dAim, '#6ef3ff', { heavy: true, size: 2.5, dur: .34 });
              ghost(f, '#38f5d2', .28, .15);
              if (wasAlive && !best.alive) {
                triggerFinisher(best, dAim);
              } else if (best.alive && !best.isBoss) {
                enterH3Combo(best, dAim, t);
                sendActionNet(f, { m: 'w3c', v: netFighterId(best), dx: r2(dAim.x), dz: r2(dAim.z) });
              }
            }
          }
        }

        // Rama Fallo: recoge tranquilo la lanza (1.54s) y frena en sitio (1.92s)
        if (!hitTg) {
          if (t > 1.32 && t <= 1.66) {
            const spd = 2.4 * Math.sin(clamp((t - 1.32) / .34, 0, 1) * Math.PI);
            f.vel.x = F.x * spd; f.vel.z = F.z * spd;
          } else if (t > 1.66) {
            f.vel.x *= .7; f.vel.z *= .7;
          }
          if (!pulled && t >= 1.54) {
            pulled = true;
            const pp = plantPos || f.pos;
            unplantSpear();
            hab3GroundCrater(pp, F, col, { r: 1.8, dur: .34, noCrack: true, rocks: 4 });
            sfx('an_shing', pp);
          }
          return;
        }

        // =========================================================================
        // RAMA ACIERTO -> CAMBIA A 2.ª ANIMACIÓN (`habilidad_3_impulso_combo`) EN 1.32s!
        // =========================================================================
        if (!comboSwitched && t >= 1.32) {
          comboSwitched = true;
          a.bbClip = 'habilidad_3_impulso_combo';
          a.bbStart = 1.32;
          a.dur = 3.90;
        }

        // Víctima tambalea atrás ~1.75 bloques tras la patada (kickAt -> 1.58s)
        if (hitTg.alive && vStartPos && kickDir && !chaseDone && t <= 1.60) {
          const pushU = smooth((t - kickAt) / Math.max(.1, 1.58 - kickAt));
          const distPush = 1.75 * pushU;
          const tx = vStartPos.x + kickDir.x * distPush;
          const tz = vStartPos.z + kickDir.z * distPush;
          hitTg.pos.set(tx, groundAt(tx, tz, hitTg.pos.y + .5), tz);
        }

        // 3) Arranca la lanza del suelo con fuerza al hombro (k=0.26s -> t=1.58s)
        if (!pulled && t >= 1.58) {
          pulled = true;
          const pp = plantPos || f.pos;
          unplantSpear();
          chaseStartPos = f.pos.clone();
          if (hitTg.alive) {
            f.yaw = yawTo(f, hitTg);
            kickDir = fwd(f.yaw);
          }
          hab3CycloneVortex(pp, '#38f5d2', { r: 2.6, h: 2.9, dur: .60 });
          hab3GroundCrater(pp, F, col, { r: 2.4, dur: .42, noCrack: true, rocks: 10 });
          animeEyeGlint(front(f, .18, 1.54), '#8cf6ff', .28);
          animeSpearRibbon(() => spearPt(24), () => spearPt(6), '#38f5d2', 2.05);
          ghost(f, '#38f5d2', .30, .16);
          sfx('an_shing', pp); sfx('an_debris', pp, .8);
        }

        // Cierre suave hacia exactamente 1.85 bloques detrás de la víctima (1.60s -> 1.86s)
        if (pulled && !chaseDone && t >= 1.60 && chaseStartPos && hitTg.alive) {
          const cu = smooth((t - 1.60) / .26);
          f.yaw = yawTo(f, hitTg);
          kickDir = fwd(f.yaw);
          const stopPos = hitTg.pos.clone().addScaledVector(kickDir, -1.85);
          const nx = mix(chaseStartPos.x, stopPos.x, cu);
          const nz = mix(chaseStartPos.z, stopPos.z, cu);
          f.pos.set(nx, groundAt(nx, nz, f.pos.y + .5), nz);
          f.vel.set(0, 0, 0);
          if (cu >= 1) {
            chaseDone = true;
            pairOrigin = f.pos.clone();
            pairDir = kickDir.clone();
            advCur = advTarget = 0;
            gapCur = gapTarget = 1.85;
          }
        }

        // Pareja acoplada Javi <-> Víctima: mantiene punta en contacto exacto sin traspasar ni alejarse!
        if (chaseDone && pairOrigin && pairDir) {
          const kRate = Math.min(1, dt * 15);
          advCur = mix(advCur, advTarget, kRate);
          gapCur = mix(gapCur, gapTarget, kRate);
          const fx = pairOrigin.x + pairDir.x * advCur;
          const fz = pairOrigin.z + pairDir.z * advCur;
          f.pos.set(fx, groundAt(fx, fz, f.pos.y + .5), fz);
          f.vel.set(0, 0, 0);
          if (hitTg && hitTg.alive && !b5) {
            const vx = fx + pairDir.x * gapCur;
            const vz = fz + pairDir.z * gapCur;
            hitTg.pos.set(vx, groundAt(vx, vz, hitTg.pos.y + .5), vz);
          }
        }

        // 4) Golpe 2 (k=0.56s -> t=1.88s): Barrido Ascendente con paso e impulso arriba (I->D)
        if (!b2 && t >= 1.88) {
          b2 = true;
          advTarget += .35;
          gapTarget = 1.75;
          sfx('an_swing', f.pos, .92);
          hab3WhirlBlade(f, '#6ef3ff', { tilt: .56, r: 2.95, y: 1.40, len: TAU * .66, dur: .28, dir: -1 });
          strikeFollow(1.80, 2.25, { dmg: 3.5, stun: 2.1, kb: 0, up: 0, otg: true, dir: F, color: col, hitstop: .045, shake: .20, sound: 'm1_1' }, false);
        }

        // 5) Golpe 3 (k=0.98s -> t=2.30s): Corte Diagonal Pesado cayendo con peso (D->I)
        if (!b3 && t >= 2.30) {
          b3 = true;
          advTarget += .35;
          gapTarget = 1.78;
          sfx('an_swing_heavy', f.pos, .95);
          hab3WhirlBlade(f, '#38f5d2', { tilt: -.48, r: 3.10, y: 1.25, len: TAU * .72, dur: .28, dir: 1 });
          strikeFollow(1.80, 2.30, { dmg: 4.0, stun: 1.9, kb: 0, up: 0, otg: true, dir: F, color: col, hitstop: .05, shake: .25, sound: 'm1_2' }, false);
        }

        // 6) Golpe 4 (k=1.30s -> t=2.62s): Contracorte Horizontal fluido (I->D)
        if (!b4 && t >= 2.62) {
          b4 = true;
          advTarget += .30;
          gapTarget = 1.82;
          sfx('an_swing', f.pos, .92);
          hab3WhirlBlade(f, '#a2ffef', { tilt: .10, r: 3.05, y: 1.25, len: TAU * .76, dur: .28, dir: -1 });
          ghost(f, '#7ef6ff', .24, .12);
          strikeFollow(1.82, 2.30, { dmg: 4.0, stun: 1.6, kb: 0, up: 0, otg: true, dir: F, color: col, hitstop: .05, shake: .24, sound: 'm1_3' }, false);
        }

        // Carga celeste en la contracción (k=1.56s -> t=2.88s)
        if (!apexDone && t >= 2.88) {
          apexDone = true;
          gapTarget = 1.95;
          hab3ApexHalo(spearPt(22), '#38f5d2');
          animeEyeGlint(front(f, .18, 1.54), '#ffffff', .26);
          sfx('an_elec_charge', f.pos, .8);
        }

        // Rama de Muerte H3 ("Ciclón de Pértiga") tras la carga 2.88s si la víctima tiene poca vida (<= 13 HP)
        if (!f.remote && !finActive && apexDone && !b5 && t >= 3.00 && hitTg && !hitTg.isBoss && hitTg.alive && hitTg.hp <= 13.0) {
          const finD = fwd(f.yaw);
          const impRaw = clampArena(hitTg.pos.clone().addScaledVector(finD, 0.35), 1.0);
          const impPt = new V3(impRaw.x, groundAt(impRaw.x, impRaw.z, impRaw.y + 0.6), impRaw.z);
          enterH3Finisher(t, f.pos, finD, impPt);
          sendActionNet(f, { m: 'w3f', v: netFighterId(hitTg), ox: r2(f.pos.x), oy: r2(f.pos.y), oz: r2(f.pos.z), ix: r2(impPt.x), iy: r2(impPt.y), iz: r2(impPt.z), dx: r2(finD.x), dz: r2(finD.z) });
          return;
        }

        // Proyección firme adelante hacia la estocada final (2.94s -> 3.08s)
        if (apexDone && !b5 && t >= 2.94) {
          advTarget = Math.max(advTarget, 1.55);
        }

        // 7) Golpe 5 REMATE (k=1.76s -> t=3.08s): Estocada Meteórica Final al pecho -> ragdoll!
        if (!b5 && t >= 3.08) {
          b5 = true;
          releaseVictim();
          startTwirl(f, 1, .30);
          sfx('an_pierce', f.pos); sfx('an_zap', f.pos, .7);
          hab3GroundCrater(front(f, 1.75, 0), F, '#38f5d2', { r: 3.9, dur: .62, rocks: 14 });
          hab3CycloneCatch(front(f, 1.85, 1.15), F, '#ffffff', { heavy: true, size: 2.95, dur: .38 });
          strikeFollow(1.85, 2.45, { dmg: 8.5, kb: 22.0, up: 6.8, ragdoll: 1.4, otg: true, dir: F, color: col, guardBreak: true, hitstop: .10, shake: .48, sound: 'm1_4' }, true);
        }
      },
    };
    startAction(f, w3Act);
  });

/* ===== personajes/javi/Skills/Ulti/Code/despertar_javi.js ===== */
/* Despertar jugable (Ulti): Javicubito  ·  movimiento: javiDespertar
   Vive en personajes/javi/Skills/Ulti/Code/ para mantener game.js limpio y modular.
   Usa 5 clips separados en personajes/javi/Skills/Ulti/Animation/:
     1) ulti_intro   (0.00 - 3.40s): se estira -> 2 saltitos -> saca lanza -> pose de velocista
     2) ulti_correr  (loop 0.66s)  : carrera anime escalada (14 -> 27 m/s + arranque) que se dirige con la CÁMARA (mouse) + hitbox frontal
     3) ulti_impulso (0.55s)       : 4 impulsos sónicos con distorsión de campo en cámara (camWarp)
     4) ulti_cansado (2.20s)       : frenada derrapando fuerte -> apoyado en la lanza con 3 jadeos
     5) ulti_serio   (1.60s)       : pausa fría -> mirada seria con ojos encendidos -> estallido despierto
   Cámara: el intro tiene planos cinematográficos (G.camScript) y empalma detrás de Javi al arrancar a correr. */
CF.mover('javiDespertar', function (f) {
  javiActivateVoice(f, true);
  const col = f.ch.color || '#38c8ff';
  const T_INTRO = 3.40;
  const T_SPRINT_END = 8.40; // 5.00s de carrera escalada
  const T_TIRED_END = 10.60; // 2.20s frenada + 3 jadeos
  const DUR = 12.20;         // 1.60s ponerse serio + estallido

  const SURGES = [
    { id: 's1', t0: 4.20, t1: 4.75, bank:  1, str: .74, bonus: 8.5 },
    { id: 's2', t0: 5.40, t1: 5.95, bank: -1, str: .86, bonus: 9.5 },
    { id: 's3', t0: 6.60, t1: 7.15, bank:  1, str: .98, bonus: 10.5 },
    { id: 's4', t0: 7.70, t1: 8.25, bank: -1, str: 1.12, bonus: 11.5 },
  ];

  // Empieza con la lanza guardada en la espalda mientras se estira y da los 2 saltitos
  if (f.spear && f.spearOut) setSpear(f, false);
  f.vel.x = f.vel.z = 0;
  f.blocking = false;
  f.iframes = Math.max(f.iframes, DUR + .35);
  sfx('ult', f.pos, .75);

  // ---------------------------------------------------------------------------
  // Cámara cinematográfica (solo el jugador local). cineCam(t0, t1, shot) instala un
  // guion de cámara entre los segundos t0 y t1 del Ulti; shot(t) coloca la cámara con
  // place(...) y devuelve { fov, roll }. Al terminar queda justo detrás de Javi.
  // ---------------------------------------------------------------------------
  const CS = { t: 0, on: !!f.isPlayer };
  const _p = new V3(), _l = new V3();
  const ez = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
  const sm = k => { const u = clamp(k, 0, 1); return u * u * (3 - 2 * u); };
  // ang 0 = de frente a Javi, PI/2 = a su derecha, PI = detrás
  // El guion se puede espejar (SIDE: izquierda/derecha) y dar vuelta (FLIP: frente/espalda)
  // para usar el lado con menos paredes. La última toma siempre termina detrás de Javi.
  let SIDE = 1, FLIP = 0;
  const xf = ang => (FLIP ? Math.PI - ang : ang) * SIDE;
  const placeRaw = (ang, d, h, lookH) => {
    const F = fwd(f.yaw), R = rightOf(f.yaw), P = f.pos, c = Math.cos(ang), s = Math.sin(ang);
    _p.set(P.x + (F.x * c + R.x * s) * d, P.y + h, P.z + (F.z * c + R.z * s) * d);
    _l.set(P.x, P.y + lookH, P.z);
  };
  const place = (ang, d, h, lookH) => placeRaw(xf(ang), d, h, lookH);
  // última toma de cada guion: rodea a Javi hasta la posición exacta de la cámara de juego
  const toGameplay = (k, ang0, d0, h0, l0) => {
    const pitch = .22, dG = cam.dist * Math.cos(pitch), hG = 1.7 + Math.sin(pitch) * cam.dist;
    const a0 = Math.atan2(Math.sin(xf(ang0)), Math.cos(xf(ang0)));   // ángulo real de partida
    const a1 = a0 >= 0 ? Math.PI : -Math.PI;                          // rodea por el lado más corto hasta la espalda
    placeRaw(a0 + k * (a1 - a0), d0 + k * (dG - d0), h0 + k * (hG - h0), l0 + k * (1.7 - l0));
  };
  // sin meterse bajo el suelo ni detrás de paredes; un "suelo" mucho más alto que Javi es un muro
  const fitShot = () => {
    const gy = groundAt(_p.x, _p.z, f.pos.y + 1.8);
    if (gy > f.pos.y + 1.2) _p.lerpVectors(_l, _p, .35);
    else if (_p.y < gy + .25) _p.y = gy + .25;
    const wt = citySegment(_l, _p, .25, true);
    if (wt < 1) _p.lerpVectors(_l, _p, Math.max(.28, wt - .06));
  };
  // cuánto se tapa un guion de cada lado: prueba varias tomas y elige el lado más despejado
  const shotBlock = (shot, len, side, flip) => {
    SIDE = side; FLIP = flip; let bad = flip ? .3 : 0;   // de frente se prefiere si no hay paredes
    for (let i = 0; i <= 8; i++) {
      shot(len * i / 8);
      const gy = groundAt(_p.x, _p.z, f.pos.y + 1.8);
      if (gy > f.pos.y + 1.2) bad += 1;
      bad += 1 - citySegment(_l, _p, .25, true);
    }
    return bad;
  };
  const cineCam = (t0, t1, shot) => {
    if (!CS.on) return;
    try {
      let best = null;
      for (const [sd, fl] of [[1, 0], [-1, 0], [1, 1], [-1, 1]]) { const b = shotBlock(shot, t1 - t0, sd, fl); if (!best || b < best[0] - .2) best = [b, sd, fl]; }
      SIDE = best[1]; FLIP = best[2];
    } catch (e) { SIDE = 1; FLIP = 0; }
    document.body.classList.add('cine');
    G.camScript = {
      fn(dt) {
        const t = CS.t;
        if (!f.alive || !f.action || f.action.name !== 'javiAwaken' || t >= t1 || t < t0) return false;
        const r = shot(t - t0) || {};
        let fov = r.fov || 45;
        fitShot();
        // temblor y golpes de FOV (la cámara normal no corre mientras hay guion)
        if (G.shake > 0) { const s = G.shake * .3; _p.x += rand(-s, s); _p.y += rand(-s, s); _p.z += rand(-s, s); G.shake = Math.max(0, G.shake - dt * 2.2); }
        fov += G.fovKick; G.fovKick = Math.max(0, G.fovKick - dt * 13);
        camera.position.copy(_p);
        camera.up.set(0, 1, 0);
        camera.lookAt(_l);
        if (r.roll || CAMFX.roll) camera.rotateZ((r.roll || 0) + CAMFX.roll);
        fov = clamp(fov * (1 - CAMFX.zoom * .1), 18, 100);
        cam.fov = fov; camera.fov = fov; camera.updateProjectionMatrix();
        return true;
      },
      cleanup() {
        document.body.classList.remove('cine');
        cam.yaw = f.yaw; cam.pitch = .22;   // la cámara de juego queda justo detrás
      },
    };
  };

  // Intro: estiramiento -> saltitos -> saca la lanza -> se agacha -> barrido a la espalda
  const hop = t => {   // la mirada sigue los dos saltitos de la animación
    const a = (t0, t1, h) => (t > t0 && t < t1) ? h * Math.sin(Math.PI * (t - t0) / (t1 - t0)) : 0;
    return a(1.30, 1.58, .22) + a(1.72, 2.04, .32);
  };
  const SHOT_INTRO = t => {
    if (t < 1.25) {        // estiramiento: plano medio 3/4 de frente, órbita lenta y tranquila
      const k = sm(t / 1.25);
      place(.72 - k * .46, 4.4 - k * .7, 1.45 - k * .1, 1.30); return { fov: 40 - k * 4, roll: -.02 * k };
    }
    if (t < 2.08) {        // saltitos: plano lateral bajo (contrapicado) que sigue los saltos
      const k = sm((t - 1.25) / .83);
      place(1.45 - k * .25, 5.0 - k * .4, .45, 1.32 + hop(t)); return { fov: 46, roll: .015 };
    }
    if (t < 2.42) {        // saca la lanza: sobre el hombro, latigazo de cámara con el giro de la lanza
      const k = ez((t - 2.08) / .34), w = sm((t - 2.27) / .13);
      place(Math.PI + .72 - w * 1.35, 2.5 + k * .3, 2.05 - w * .2, 1.55); return { fov: 38 + w * 10, roll: -.03 + w * .07 };
    }
    if (t < 3.16) {        // se tira abajo: plano a ras del suelo, acercándose (tensión)
      const k = ez((t - 2.42) / .74);
      place(-.62 + k * .14, 4.4 - k * 1.0, .42 + k * .05, .72); return { fov: 52 - k * 12, roll: .012 * Math.sin(t * 7) * k };
    }
    const k = sm((t - 3.16) / (T_INTRO - 3.16));
    toGameplay(k, -.48, 3.4, .47, .72); return { fov: 40 + k * 34 };
  };

  // Despertar final (ulti_serio, 1.60s): de rodillas jadeando -> mirada furiosa -> se levanta con la
  // lanza como bastón -> ruge al cielo -> ESTALLIDO -> guardia
  const SHOT_SERIO = t => {
    if (t < .45) {         // de rodillas, agotado: plano lateral bajo que se acerca despacio
      const k = sm(t / .45);
      place(1.05, 3.4 - k * .4, .8, .75); return { fov: 42 - k * 4, roll: .02 };
    }
    if (t < .64) {         // primer plano de la cara: la cabeza sube de golpe (brillo de ojos en .52)
      const k = ez((t - .45) / .19);
      place(-.18, 1.8 - k * .2, .85 + k * .15, .85 + k * .2); return { fov: 34 - k * 6, roll: -.03 };
    }
    if (t < .96) {         // se levanta apoyado en la lanza: contrapicado que sube con él
      const k = sm((t - .64) / .32);
      place(-.45 + k * .2, 2.6 + k * .8, .35, .95 + k * .65); return { fov: 46 + k * 6, roll: -.02 + k * .03 };
    }
    if (t < 1.08) {        // ruge al cielo: contrapicado heroico abierto
      const k = sm((t - .96) / .12);
      place(.4, 3.6 + k * .4, .3, 1.75); return { fov: 54 + k * 4, roll: .02 };
    }
    if (t < 1.38) {        // ESTALLIDO: plano general bajo y ancho, la cámara retrocede con la onda
      const k = ez((t - 1.08) / .30);
      place(.30 + k * .15, 4.6 + k * 1.6, .55 + k * .35, 1.1); return { fov: 62 - k * 8, roll: -.04 * (1 - k) };
    }
    const k = sm((t - 1.38) / (SER_REAL - 1.38));
    toGameplay(k, .45, 6.2, .9, 1.1); return { fov: 54 + k * 20 };
  };
  const SER_REAL = DUR - T_TIRED_END;

  if (f.isPlayer) {
    f.yaw = cam.yaw;   // arranca a correr hacia donde mira la cámara
    cineCam(0, T_INTRO, SHOT_INTRO);
  }

  // ---------------------------------------------------------------------------
  // Viento de velocidad: ruido filtrado continuo (+ wind_strong.mp3 si está cargado)
  // que sube de volumen y de tono con la velocidad. Solo lo oye el jugador local.
  // ---------------------------------------------------------------------------
  const WIND = {};
  const windStart = () => {
    if (!f.isPlayer || WIND.g || !AC || AC.state !== 'running') return;
    try {
      const bus = gameAudioBus || AC.destination;
      const len = AC.sampleRate * 2, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0);
      let b = 0; for (let i = 0; i < len; i++) { b = b * .97 + (Math.random() * 2 - 1) * .07; d[i] = b; }   // ruido grave tipo ráfaga
      const src = AC.createBufferSource(); src.buffer = buf; src.loop = true;
      const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = .55;
      const g = AC.createGain(); g.gain.value = 0;
      src.connect(bp); bp.connect(g); g.connect(bus); src.start();
      Object.assign(WIND, { src, bp, g });
      if (SND && SND.buf && SND.buf.wind_strong) {
        const s2 = AC.createBufferSource(); s2.buffer = SND.buf.wind_strong; s2.loop = true;
        const g2 = AC.createGain(); g2.gain.value = 0; s2.connect(g2); g2.connect(bus); s2.start();
        Object.assign(WIND, { s2, g2 });
      }
      WIND.iv = setInterval(() => { if (!f.alive || !f.action || f.action.name !== 'javiAwaken') windStop(); }, 250);
    } catch (e) { }
  };
  const windSet = k => {
    if (!WIND.g) return;
    const t = AC.currentTime;
    WIND.g.gain.setTargetAtTime(k * .9, t, .08);
    WIND.bp.frequency.setTargetAtTime(380 + k * 1400, t, .12);
    if (WIND.g2) WIND.g2.gain.setTargetAtTime(k * .55, t, .1);
  };
  const windStop = () => {
    if (!WIND.g) return;
    const t = AC.currentTime, src = WIND.src, s2 = WIND.s2;
    WIND.g.gain.setTargetAtTime(0, t, .22); if (WIND.g2) WIND.g2.gain.setTargetAtTime(0, t, .22);
    clearInterval(WIND.iv);
    setTimeout(() => { try { src.stop(); if (s2) s2.stop(); } catch (e) { } }, 1500);
    for (const k of Object.keys(WIND)) delete WIND[k];
  };

  startAction(f, {
    name: 'javiAwaken',
    bbClip: 'ulti_intro',
    bbTime: 0,
    dur: DUR,
    noControl: true,
    armor: true,
    speedMul: 0,
    eyes: false,
    drawn: false,
    hitMap: new Map(),
    sprintPhase: 0,
    yawV: 0,        // velocidad de giro (rad/s): el giro tiene inercia, no es instantáneo
    spd: 0,         // velocidad actual de carrera (sube y baja suave)
    stepN: -1,      // último paso de la animación (para sincronizar polvo y temblor con los pies)
    ghostT: 0,
    stepT: 0,
    arcT: 0,
    flags: {},
    tick(a, t, dt) {
      const once = (k, T) => { if (!a.flags[k] && t >= T) { a.flags[k] = true; return true; } return false; };
      CS.t = t;
      a.eyes = (t >= 2.66 && t < T_SPRINT_END + .06) || t >= T_TIRED_END + .52;

      // =====================================================================
      // FASE 1 (0.00 - 3.40s): ulti_intro — Estiramiento + 2 saltitos + velocista
      // =====================================================================
      if (t < T_INTRO) {
        a.bbClip = 'ulti_intro';
        a.bbTime = t;
        const fr = Math.exp(-12 * dt);
        f.vel.x *= fr; f.vel.z *= fr;

        if (once('hop1', 1.30)) sfx('jump', f.pos, .55);
        if (once('land1', 1.58)) { animeDustRing(f.pos, 7, 1.35, '#8d99a8'); sfx('tsb_step', f.pos, .9); if (f.isPlayer) { G.shake = Math.max(G.shake, .10); G.fovKick = Math.max(G.fovKick, 3); } }
        if (once('hop2', 1.72)) sfx('jump', f.pos, .62);
        if (once('land2', 2.04)) { animeDustRing(f.pos, 8, 1.55, '#8d99a8'); sfx('tsb_step', f.pos, 1.0); sfx('tsb_impact', f.pos, .35); if (f.isPlayer) { G.shake = Math.max(G.shake, .16); G.fovKick = Math.max(G.fovKick, 5); } }

        if (f.spear && !a.drawn && t >= 2.16) {
          a.drawn = true;
          setSpear(f, true);
          sfx('draw', f.pos, .90);
        }
        if (once('whip', 2.36)) {
          sfx('tsb_spin', f.pos, .9);
          animeNeedles(chestOf(f), '#7be9ff', { n: 8, dir: fwd(f.yaw), speed: 13, len: .95, spread: .38, dur: .18 });
          if (f.isPlayer) { camPunch(.35, -1); G.fovKick = Math.max(G.fovKick, 6); }
        }
        if (once('crouch', 2.66)) {
          animeGroundSeal(f.pos, col, 2.8, .60, undefined, { noCrack: true });
          animeDustRing(f.pos, 12, 2.2, '#7b8391');
          sfx('tsb_impact', f.pos, .8); sfx('tsb_charge', f.pos, .9);   // golpe al suelo + carga de poder que sube
          if (f.isPlayer) { camPunch(.5, 1); screenFlash(.07); G.shake = Math.max(G.shake, .26); }
        }
        if (t > 2.66) {
          if (f.isPlayer) {
            const k = clamp((t - 2.66) / .74, 0, 1);
            CAMFX.ca = Math.max(CAMFX.ca, k * .35);              // la imagen se "tensa" mientras carga
            G.shake = Math.max(G.shake, .03 + k * .05);           // retumbo creciente
          }
          if (Math.random() < dt * 24) {
            const ang = rand(0, TAU), r = rand(1.6, 3.2);
            const p0 = new V3(f.pos.x + Math.cos(ang) * r, f.pos.y + rand(.15, 1.2), f.pos.z + Math.sin(ang) * r);
            animeNeedles(p0, col, { n: 1, dir: chestOf(f).sub(p0), speed: 15, len: .85, spread: .1, dur: .14 });
          }
        }
        if (once('z1', 2.80) || once('z2', 2.98) || once('z3', 3.14) || once('z4', 3.30)) {
          const ang = rand(0, TAU), r = rand(1.5, 2.8);
          animeLightning(
            new V3(f.pos.x + Math.cos(ang) * r, f.pos.y + .08, f.pos.z + Math.sin(ang) * r),
            new V3(f.pos.x + Math.cos(ang) * .6, f.pos.y + .65, f.pos.z + Math.sin(ang) * .6),
            col, { dur: .13, segs: 9, thick: .024, branches: 1 }
          );
          sfx(a.flags.z4 ? 'an_thunder' : 'zap', f.pos, a.flags.z4 ? .7 : .58);
          if (f.isPlayer) G.shake = Math.max(G.shake, .10);
        }
        return;
      }

      // =====================================================================
      // FASE 2 (3.40 - 8.40s): ulti_correr (loop) + ulti_impulso (4 impulsos!)
      // =====================================================================
      if (t < T_SPRINT_END) {
        if (once('launch', T_INTRO)) {
          if (f.spear && !a.drawn) { a.drawn = true; setSpear(f, true); }
          animeSlam(f.pos, col, { r: 3.8, shards: 7, needles: 16, fins: 10, dur: .26, noDome: true, noCrack: true });
          animeSpearRibbon(
            () => f.spear && f.spearOut ? (f.model.root.updateMatrixWorld(true), f.spear.localToWorld(new V3(0, 0, 25 * PX))) : null,
            () => f.spear && f.spearOut ? f.spear.localToWorld(new V3(0, 0, 19 * PX)) : null,
            col, 5.05
          );
          sfx('tsb_launch', f.pos, 1.0); sfx('zap', f.pos, .6);
          animeGroundSeal(f.pos, col, 2.4, .5);                                  // cráter con grietas donde arranca
          ringAt(new V3(f.pos.x, f.pos.y + .08, f.pos.z), '#ffffff', 3.6, .3);
          windStart();
          a.spd = 24;   // sale disparado: arranca rápido y se asienta en la velocidad de crucero
          if (f.isPlayer) {
            cam.yaw = f.yaw; cam.pitch = .22;
            camWarp(.75, 1); camPunch(.55, 1); screenFlash(.12);
            G.fovKick = Math.max(G.fovKick, 20); G.shake = Math.max(G.shake, .38); G.linesI = 1;
          }
        }

        // Dirección: el jugador corre hacia donde mira la CÁMARA (mouse / arrastre táctil); en red se respeta el giro recibido.
        if (!f.remote) {
          let wantYaw = f.yaw;
          if (f.isPlayer) wantYaw = cam.yaw;
          else {
            const tg = pickTarget(f);
            if (tg && tg.alive) wantYaw = Math.atan2(tg.pos.x - f.pos.x, tg.pos.z - f.pos.z);
          }
          const maxTurn = 4.6 - clamp(a.spd / 27, 0, 1) * 1.6;               // rad/s
          const wantV = clamp(wrapA(wantYaw - f.yaw) * 7.5, -maxTurn, maxTurn);
          a.yawV += (wantV - a.yawV) * Math.min(1, dt * 9);
          f.yaw += a.yawV * dt;
          if (f.isPlayer) CAMFX.rollV += a.yawV * 6 * dt;                     // la cámara se ladea en las curvas
        }

        const prog = clamp((t - T_INTRO) / 4.8, 0, 1);
        let activeSurge = null;
        for (const sg of SURGES) {
          if (once(sg.id, sg.t0)) {
            if (typeof VFX3D !== 'undefined') VFX3D.sonicCone3D(chestOf(f), fwd(f.yaw), '#7be9ff', { scale: 1.0 + sg.str * .35, dur: .34 });
            sfx('tsb_whoosh', f.pos, .9 + sg.str * .1); sfx('tsb_impact', f.pos, .45 + sg.str * .2); sfx('zap', f.pos, .5);
            if (f.isPlayer) {
              camWarp(sg.str, sg.bank);
              screenFlash(.11 + sg.str * .05);
              G.fovKick = Math.max(G.fovKick, 16 + sg.str * 9);
              G.shake = Math.max(G.shake, .28 + sg.str * .18);
              G.linesI = 1;
            }
          }
          if (t >= sg.t0 && t < sg.t1) activeSurge = sg;
        }

        // Velocidad: curva suave (no lineal), impulso con subida rápida y caída lenta,
        // un poco más lento en curvas cerradas y frenada progresiva al final.
        const sm = k => { const u = clamp(k, 0, 1); return u * u * (3 - 2 * u); };
        const cruise = 14 + 13 * sm(prog);
        let surgeBoost = 0;
        if (activeSurge) {
          const u = clamp((t - activeSurge.t0) / (activeSurge.t1 - activeSurge.t0), 0, 1);
          surgeBoost = activeSurge.bonus * (u < .25 ? sm(u / .25) : 1 - sm((u - .25) / .75) * .6);
        }
        const turnLoss = 1 - Math.min(.22, Math.abs(a.yawV) * .055);
        const tail = 1 - .5 * sm((t - (T_SPRINT_END - .45)) / .45);
        const targetSpd = (cruise + surgeBoost) * turnLoss * tail;
        a.spd += (targetSpd - a.spd) * Math.min(1, dt * (targetSpd > a.spd ? 5 : 2.6));

        // la velocidad sigue la dirección con un poquito de deriva (se siente el peso en las curvas)
        const dir = fwd(f.yaw);
        const grip = Math.min(1, dt * (activeSurge ? 12 : 8));
        f.vel.x += (dir.x * a.spd - f.vel.x) * grip;
        f.vel.z += (dir.z * a.spd - f.vel.z) * grip;

        // Alterna entre clip de impulso y loop de carrera; las piernas van al ritmo de la velocidad real
        if (activeSurge) {
          a.bbClip = 'ulti_impulso';
          a.bbTime = t - activeSurge.t0;
        } else {
          a.bbClip = 'ulti_correr';
          a.sprintPhase += dt * clamp(a.spd / 16, .9, 1.75);
          a.bbTime = a.sprintPhase;
        }

        if (f.isPlayer) {
          G.fovKick = Math.max(G.fovKick, 4 + clamp((a.spd - 14) / 13, 0, 1) * 10 + (activeSurge ? 8.5 : 0));
          G.linesI = Math.max(G.linesI, .42 + prog * .48 + (activeSurge ? .25 : 0));
          // desenfoque de movimiento + lente de velocidad (js/graficos/calidad_post.js, uniform spd)
          a.stepPulse = (a.stepPulse || 0) * Math.exp(-dt * 10);
          CAMFX.spd = Math.max(CAMFX.spd, clamp((a.spd - 8) / 16, 0, 1) * .9 + (activeSurge ? .3 : 0) + a.stepPulse);
        }
        windSet(clamp((a.spd - 6) / 24, 0, 1) + (activeSurge ? .15 : 0));

        // Estelas, afterimages y arcos eléctricos
        a.ghostT += dt;
        const ghostRate = activeSurge ? .042 : (.095 - prog * .042);
        if (a.ghostT >= ghostRate) {
          a.ghostT = 0;
          ghost(f, activeSurge ? '#9beeff' : '#38c8ff', activeSurge ? .44 : .32, .18);
        }
        // Pisadas sincronizadas con los pies de la animación (2 pasos por ciclo de 0.66s)
        const stepN = activeSurge ? Math.floor((t - activeSurge.t0) / .09) + 1000 * (SURGES.indexOf(activeSurge) + 1) : Math.floor(a.sprintPhase / .33);
        if (stepN !== a.stepN) {
          a.stepN = stepN;
          animeDustRing(f.pos, 6, 1.3 + prog * .7, '#8fa3b8');
          animeNeedles(new V3(f.pos.x, f.pos.y + .55, f.pos.z), col, { n: activeSurge ? 4 : 2, dir: dir.clone().negate(), speed: 14 + prog * 8, len: 1.0 + prog * .5, spread: .34, dur: .14 });
          sfx('tsb_step', f.pos, .6 + prog * .35);                               // pisada pesada
          if (f.isPlayer && !activeSurge) {   // cada pisada: golpe en la cámara + pulso de desenfoque, zoom y separación de color
            G.shake = Math.max(G.shake, .035 + prog * .03);
            a.stepPulse = .28 + prog * .12; CAMFX.zoom = Math.max(CAMFX.zoom, .08); CAMFX.ca = Math.max(CAMFX.ca, .12 + prog * .08);
          }
        }
        a.arcT += dt;
        if (a.arcT >= (activeSurge ? .09 : .24 - prog * .10)) {
          a.arcT = 0;
          const a1 = rand(0, TAU), a2 = a1 + rand(1.0, 2.2);
          animeLightning(
            new V3(f.pos.x + Math.cos(a1) * .7, f.pos.y + rand(.25, 1.4), f.pos.z + Math.sin(a1) * .7),
            new V3(f.pos.x + Math.cos(a2) * 1.4, f.pos.y + rand(.20, 1.7), f.pos.z + Math.sin(a2) * 1.4),
            activeSurge ? '#ffffff' : col, { dur: .12, segs: 7, thick: .022, branches: activeSurge ? 1 : 0 }
          );
        }

        // Hitbox frontal activa mientras corre
        const hitRange = activeSurge ? 3.85 : (3.15 + prog * .45);
        for (const g of enemiesOf(f)) {
          if (!g.alive || g.iframes > 0) continue;
          const dx = g.pos.x - f.pos.x, dz = g.pos.z - f.pos.z, dy = Math.abs(g.pos.y - f.pos.y);
          if (dy > 2.3) continue;
          const d = Math.hypot(dx, dz);
          if (d > hitRange) continue;
          const dot = d > 1e-3 ? (dx * dir.x + dz * dir.z) / d : 1;
          if (dot < .18 && d > 1.45) continue;
          const lastT = a.hitMap.get(g) ?? -9;
          if (t - lastT < .42) continue;
          a.hitMap.set(g, t);
          const dmg = activeSurge ? 16 : 12;
          applyHit(f, g, { dmg, kb: activeSurge ? 18 : 14, up: activeSurge ? 6.0 : 4.2, stun: .48, hitstop: .035, shake: activeSurge ? .34 : .24, color: col, dir });
          animeHitFlare(chestOf(g), dir, col, { heavy: true, size: activeSurge ? 1.85 : 1.45, cross: true });
          animeLightning(chestOf(f), chestOf(g), '#7be9ff', { dur: .14, segs: 8, thick: .026, branches: 1 });
          sfx('tsb_impact', g.pos, .9); sfx('zap', g.pos, .5);
        }
        return;
      }

      // =====================================================================
      // FASE 3 (8.40 - 10.60s): ulti_cansado — Frenada derrapando + 3 jadeos
      // =====================================================================
      if (t < T_TIRED_END) {
        const lt = t - T_SPRINT_END;
        a.bbClip = 'ulti_cansado';
        a.bbTime = lt;
        if (lt < .50) {
          if (once('skid', T_SPRINT_END)) {
            animeDustRing(f.pos, 18, 3.4, '#8d99a8');
            sfx('tsb_impact', f.pos, .6); sfx('slide', f.pos, 1.0); sfx('an_debris', f.pos, .5);
            windStop();
            if (f.isPlayer) G.shake = Math.max(G.shake, .22);
          }
          const brk = Math.exp(-6.8 * dt);
          f.vel.x *= brk; f.vel.z *= brk;
          if (Math.random() < dt * 28) {
            emit(f.pos.x + rand(-.4, .4), f.pos.y + .12, f.pos.z + rand(-.4, .4), rand(-1.5, 1.5), rand(.7, 2.0), rand(-1.5, 1.5), '#cbd5e1', rand(.11, .20), .40, -.4, 1);
          }
        } else {
          const fr = Math.exp(-14 * dt);
          f.vel.x *= fr; f.vel.z *= fr;
          if (once('knee', T_SPRINT_END + .83)) {   // cae de rodilla: golpe seco contra el suelo
            sfx('tsb_kneel', f.pos, 1.0); sfx('tsb_spear_plant', f.pos, .5);
            animeDustRing(f.pos, 10, 1.6, '#8d99a8');
            if (f.isPlayer) G.shake = Math.max(G.shake, .14);
          }
          if (once('pant1', T_SPRINT_END + 1.25) || once('pant2', T_SPRINT_END + 1.70) || once('pant3', T_SPRINT_END + 2.10)) {
            const hp = headPos(f), Fy = fwd(f.yaw);
            if (typeof VFX3D !== 'undefined') {
              VFX3D.breathPuff3D(new V3(hp.x + Fy.x * .26, hp.y - .10, hp.z + Fy.z * .26), Fy, { n: 4 });
            }
          }
        }
        return;
      }

      // =====================================================================
      // FASE 4 (10.60 - 12.20s): ulti_serio — Pausa fría -> Serio -> Despertar!
      // =====================================================================
      const st = t - T_TIRED_END;
      a.bbClip = 'ulti_serio';
      a.bbTime = st;
      const fr = Math.exp(-14 * dt);
      f.vel.x *= fr; f.vel.z *= fr;

      if (once('serioCam', T_TIRED_END)) cineCam(T_TIRED_END, DUR, SHOT_SERIO);

      if (once('serious', T_TIRED_END + .52)) {
        f.model.root.updateMatrixWorld(true);
        const hp = headPos(f), Fy = fwd(f.yaw);
        animeEyeGlint(new V3(hp.x + Fy.x * .28, hp.y - .02, hp.z + Fy.z * .28), '#7be9ff', .32);
        sfx('tsb_glint', f.pos, 1.0); sfx('tsb_charge', f.pos, .8);
        if (f.isPlayer) { G.shake = Math.max(G.shake, .20); camPunch(.45, -1); }
      }
      // se yergue rugiendo: la energía se junta hacia él cada vez más rápido (0.64 -> 1.08)
      if (st > .64 && st < 1.10) {
        const k = (st - .64) / .46;
        if (once('roar', T_TIRED_END + .96)) { sfx('tsb_spin', f.pos, 1.0); sfx('tsb_whoosh', f.pos, .6); }
        if (Math.random() < dt * (18 + k * 40)) {
          const ang = rand(0, TAU), r = rand(2.0, 4.2) * (1 - k * .4);
          const p0 = new V3(f.pos.x + Math.cos(ang) * r, f.pos.y + rand(.1, 2.4), f.pos.z + Math.sin(ang) * r);
          animeNeedles(p0, col, { n: 1, dir: chestOf(f).sub(p0), speed: 16 + k * 10, len: .9, spread: .1, dur: .14 });
        }
        if (Math.random() < dt * (4 + k * 10)) {
          const a1 = rand(0, TAU);
          animeLightning(
            new V3(f.pos.x + Math.cos(a1) * .5, f.pos.y + rand(.3, 1.6), f.pos.z + Math.sin(a1) * .5),
            new V3(f.pos.x + Math.cos(a1 + 1.4) * 1.6, f.pos.y + rand(.2, 2.0), f.pos.z + Math.sin(a1 + 1.4) * 1.6),
            col, { dur: .1, segs: 7, thick: .022, branches: 1 });
        }
        if (f.isPlayer) { G.shake = Math.max(G.shake, .04 + k * .10); CAMFX.ca = Math.max(CAMFX.ca, k * .4); }
      }
      if (once('staff', T_TIRED_END + .70)) {   // se impulsa con la lanza: el suelo cede bajo la punta
        const F = fwd(f.yaw), tip = new V3(f.pos.x + F.x * .9, f.pos.y + .05, f.pos.z + F.z * .9);
        animeDustRing(tip, 10, 1.4, '#8d99a8'); sfx('tsb_spear_plant', f.pos, .55); sfx('tsb_step', f.pos, .8);
        if (f.isPlayer) G.shake = Math.max(G.shake, .12);
      }
      if (once('vortexCharge', T_TIRED_END + .64)) {
        if (typeof VFX3D !== 'undefined') VFX3D.vortexCharge3D(f.pos, col, { scale: 1.15, dur: .55 });
      }
      if (once('burst', T_TIRED_END + 1.10)) {
        // ESTALLIDO 3D VOLUMÉTRICO ANIME: domo Fresnel + 4 hélices ascendentes + doble aro + pilar 3D + tajo 3D + rayos!
        if (typeof VFX3D !== 'undefined') {
          VFX3D.awakenBurst3D(f.pos, col, { scale: 1.22, dur: .88 });
          VFX3D.pillar3D(f.pos, col, { height: 18, radius: 1.45, dur: .68 });
          VFX3D.slashArc3D(chestOf(f), f.yaw, '#7be9ff', { scale: 1.55, tilt: -.16, dir: -1, dur: .28 });
        }
        animeGroundSeal(f.pos, col, 4.4, .78, undefined, { noCrack: true });
        animeHitFlare(chestOf(f), new V3(0, 1, 0), '#ffffff', { heavy: true, size: 3.2, cross: true });
        for (let i = 0; i < 6; i++) {
          const ang = i / 6 * TAU + rand(-.3, .3), r = rand(2.2, 5.0);
          const gx = f.pos.x + Math.cos(ang) * r, gz = f.pos.z + Math.sin(ang) * r;
          animeLightning(new V3(gx + rand(-.6, .6), f.pos.y + 12, gz + rand(-.6, .6)), new V3(gx, f.pos.y + .05, gz), i % 2 ? '#ffffff' : col, { dur: .24, segs: 12, thick: .045, branches: 2 });
        }
        sfx('tsb_boom_epic', f.pos, 1.0); sfx('tsb_spear_plant', f.pos, .9); sfx('an_thunder', f.pos, .7);
        if (f.isPlayer) {
          impactFrame(col, .12);
          screenFlash(.22);
          camWarp(.9, -1); camPunch(.8, 1);
          G.fovKick = Math.max(G.fovKick, 16);
          G.shake = Math.max(G.shake, .55);
          G.linesI = 1;
          G.slowT = Math.max(G.slowT, .22);   // un instante en cámara lenta
        }
        for (const g of enemiesOf(f)) {
          if (!g.alive || g.isBoss) continue;
          const dx = g.pos.x - f.pos.x, dz = g.pos.z - f.pos.z, d = Math.hypot(dx, dz);
          if (d < 6.8) {
            const pushDir = d > 1e-3 ? new V3(dx / d, 0, dz / d) : fwd(f.yaw);
            if (g.remote) {
              applyHit(f, g, { dmg: 1, kb: 14, up: 4.8, ragdoll: .70, guardBreak: true, color: col, dir: pushDir });
            } else {
              g.vel.x = pushDir.x * 14; g.vel.z = pushDir.z * 14; g.vel.y = Math.max(g.vel.y, 4.8);
              g.onGround = false; g.blocking = false; startRagdoll(g, .70);
            }
          }
        }
      }
      if (once('flourish', T_TIRED_END + 1.36)) sfx('tsb_spin', f.pos, .8);   // arranca la lanza girándola a la guardia
      if (st >= 1.10) {
        const prevAwak = f.awak; f.awak = Math.max(f.awak, 1);
        updateAura(f, dt, t);
        f.awak = prevAwak;
      }
    },
    onEnd() {
      windStop();
      if (f.spear && !f.spearOut) setSpear(f, true);
      runUlt(f, true);
    },
  });
});

/* ===== personajes/javi/Skills/Ulti/Code/spearRain.js ===== */
/* Habilidad: Lluvia de Lanzas  ·  personaje: javi  ·  movimiento: spearRain
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('spearRain', function (f, o) {
    const tg = findTarget(f, 20), F = fwd(f.yaw);
    const c0 = tg ? new V3(tg.pos.x, 0, tg.pos.z) : new V3(f.pos.x + F.x * 8, 0, f.pos.z + F.z * 8);
    c0.y = groundAt(c0.x, c0.z);
    startAction(f, {
      name: 'rain', dur: 2.1, armor: true, noControl: true, aim: true, anim: [[0, 'stomp', 800], [.15, 'spearThrowW', 700], [.55, 'spearThrow', 1000], [1.1, 'spearThrowW', 800], [1.2, 'spearThrow', 1100]],
      start: () => {
        f.vel.set(0, 18.5, 0); f.onGround = false; f.iframes = 1.7; sfx('an_jump_air', f.pos, 3);
        animePierce(f.pos.clone().add(new V3(0, .6, 0)), new V3(0, 1, 0), '#38c8ff', { len: 4.8, r: 1.05, dur: .26, needles: 10 });
        animeDustRing(f.pos, 16, 3.2, '#7e8694');
        animeLightning(f.pos.clone(), f.pos.clone().add(new V3(rand(-.6, .6), 4.2, rand(-.6, .6))), '#38c8ff', { dur: .20, segs: 6, thick: .065, branches: 1 });
      },
      tick: (a, t) => { if (t > .42 && t < 1.62) f.vel.set(0, 0, 0); },
      steps: [
        { at: .55, fn: () => {
          const F1 = fwd(f.yaw), castP = chestOf(f).addScaledVector(F1, .8);
          animeSlash(f, '#38c8ff', { tilt: .45, r: 2.35, w: .48, len: 2.8, dur: .20, dir: 1, y: 1.1 });
          sfx('an_elec_charge', f.pos, 1.2); sfx('an_zap', f.pos, .9);
          animeHitFlare(castP, F1, '#38c8ff', { size: 2.2, dur: .22 });
          ringAt(chestOf(f), '#38c8ff', 4.6, .26, 'flat');
          for (let l = 0; l < 3; l++) animeLightning(castP, new V3(c0.x + rand(-4, 4), c0.y + 8, c0.z + rand(-4, 4)), '#38c8ff', { dur: .18, segs: 7, thick: .06, branches: 1 });
          for (let i = 0; i < 12; i++) { const an = rand(0, TAU), rr = rand(.5, 6.5), p = new V3(c0.x + Math.cos(an) * rr, 0, c0.z + Math.sin(an) * rr); if (Math.hypot(p.x, p.z) > ARENA) continue; p.y = groundAt(p.x, p.z); fallingSpear(f, p, .12 + i * .055, 1, o, false); }
        } },
        { at: 1.14, fn: () => { animeVortex(f, '#38c8ff', { r: 2.4, h: 2.2, dur: .34 }); sfx('an_swing_heavy', f.pos, 1.1); } },
        { at: 1.2, fn: () => {
          const F1 = fwd(f.yaw), castP = chestOf(f).addScaledVector(F1, .95);
          animeHitFlare(castP, new V3(0, -1, 0), '#ffffff', { heavy: true, size: 3.3, cross: true, dur: .26 });
          animeLightning(castP.clone().add(new V3(0, 6, 0)), castP, '#38c8ff', { dur: .24, segs: 8, thick: .085, branches: 2 });
          sfx('an_thunder', f.pos, 1.0); sfx('an_pierce', f.pos, 1.0);
          fallingSpear(f, c0.clone(), .30, 3.6, o, true);
        } },
      ],
    });
  });

/* ===== personajes/redbird/Skills/Code/00_RedbirdFX/redbirdFx.js ===== */
/* Ayudas visuales y sonoras exclusivas de Redbird ("Visor Carmesí" / Cíclope)
   Se carga antes que las habilidades de Redbird (carpeta 00_RedbirdFX). */
const RB_COL = '#ff2d55';
const RB_GLOW = '#ff5a7a';

function rbVisorOrigin(f) {
  if (f && f.model && f.model.eyes && f.model.root) {
    f.model.root.updateMatrixWorld(true);
    return f.model.eyes.getWorldPosition(new V3());
  }
  return front(f, .34, 1.72);
}

function rbOpticLaser(a, b, w = .26, col = RB_COL, dur = .22) {
  laserLeg(a, b, col, w, dur);
  if (Math.random() < .85) {
    const mid = a.clone().lerp(b, .5);
    animeNeedles(mid, col, { n: 4, dir: b.clone().sub(a), speed: 12, len: .95, spread: .45, dur: dur * .9 });
  }
}

function rbScorchCrater(p, col = RB_COL, rad = 2.8) {
  const gp = new V3(p.x, groundAt(p.x, p.z, p.y + .6), p.z);
  crackDecal(new V3(gp.x, gp.y + .02, gp.z), rad);
  ringAt(new V3(gp.x, gp.y + .06, gp.z), col, rad * 1.15, .36);
  burst(new V3(gp.x, gp.y + .2, gp.z), 12, '#ff6a33', 7, .16, .42, .35);
  return gp;
}

function rbPlayOpticSfx(kind, pos, vol = .9) {
  try {
    if (kind === 'charge') { sfx('tsb_glint', pos, vol * .9); sfx('an_elec_charge', pos, vol * .7); return; }
    if (kind === 'snap') { sfx('an_shing', pos, vol * .85); sfx('zap', pos, vol * .75); return; }
    if (kind === 'beam') { sfx('beam', pos, vol); sfx('an_pierce', pos, vol * .7); return; }
    if (kind === 'cannon') { sfx('beam', pos, vol); sfx('an_explosion', pos, vol * .9); sfx('an_thunder', pos, vol * .75); return; }
    sfx('zap', pos, vol * .8);
  } catch (e) { }
}

/* ===== personajes/redbird/Skills/Code/Bombardeo Orbital/rbSatellite.js ===== */
/* Habilidad: Bombardeo Orbital  ·  personaje: redbird  ·  movimiento: rbSatellite
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// 3 · marcar y confirmar: la marca persigue al rival con retraso y crece; el segundo toque llama al satélite
CF.mover('rbSatellite', function (f, o) {
    const COL = '#ff2d55', F = fwd(f.yaw), tg0 = findTarget(f, 28);
    const pos = clampArena(tg0 ? tg0.pos.clone() : new V3(f.pos.x + F.x * 12, 0, f.pos.z + F.z * 12)); pos.y = groundAt(pos.x, pos.z);
    startAction(f, { name: 'rbMark', dur: .5, bbClip: 'despertar_marcar', speedMul: .3, aim: true, eyes: true });
    const grp = new THREE.Group(), rg = new THREE.RingGeometry(.86, 1, 48), ring = new THREE.Mesh(rg, glowMat(COL, .9)), cg = new THREE.CircleGeometry(1, 40), disc = new THREE.Mesh(cg, glowMat(COL, .18)),
      pg = new THREE.CylinderGeometry(.12, .12, 40, 8), pil = new THREE.Mesh(pg, glowMat('#ffffff', .45));
    ring.rotation.x = disc.rotation.x = -Math.PI / 2; pil.position.y = 20; grp.add(ring, disc, pil);
    const mk = { dead: false }; sfx('zap', pos); ringAt(pos, COL, 3, .4);
    addFx(grp, 8, g => { if (mk.dead) g.visible = false; }, () => { rg.dispose(); ring.material.dispose(); cg.dispose(); disc.material.dispose(); pg.dispose(); pil.material.dispose(); });
    const at = o.at || rand(1.2, 2.6);
    seqStart(f, {
      slot: o.slot, lock: false, tg: tg0, fired: false, autoOnly: true,
      auto: (s, k) => k === 'tap' && s.t > at,
      onCancel: () => { mk.dead = true; },
      step(f, s, i) {
        if (s.tg && s.tg.alive) { pos.x += (s.tg.pos.x - pos.x) * Math.min(1, 2.2 * i.dt); pos.z += (s.tg.pos.z - pos.z) * Math.min(1, 2.2 * i.dt); pos.y = groundAt(pos.x, pos.z); }
        const pw = clamp(s.t / 2.5, 0, 1), R = 3 + 2.2 * pw, pul = 1 + Math.sin(s.t * 12) * .05;
        grp.position.set(pos.x, pos.y + .1, pos.z); ring.scale.set(R * pul, R * pul, 1); disc.scale.set(R, R, 1); pil.scale.set(.5 + pw, 1, .5 + pw);
        s.hud = { txt: `SATÉLITE ENLAZADO  ·  poder ${Math.round(pw * 100)}%`, pct: pw, col: pw >= 1 ? '#ffffff' : COL };
        if (s.t > 4.5 || (i.down && s.t > .45)) {
          const P = pos.clone(), dmg = 7 + 6 * pw;
          mk.dead = true; seqEnd(f);
          startAction(f, { name: 'rbCall', dur: .75, bbClip: 'despertar_llamar', speedMul: .2, aim: true, eyes: true });
          warnCircle(P, R, COL, .8);
          later(.85, () => {
            lightColumn(P, '#ffffff', 34); lightColumn(P, COL, 30);
            explode(f, new V3(P.x, P.y + .8, P.z), R, { dmg, kb: 4, up: 16, ragdoll: 1.2, color: COL, guardBreak: true, hitstop: .1, shake: .5 }); sfx('ult', P);
            for (let w = 1; w <= 2; w++) later(.28 * w, () => {
              const rr = R * (.55 + .45 * w);
              for (let n = 0; n < 6; n++) {
                const an = n / 6 * TAU + w * .5, q = new V3(P.x + Math.cos(an) * rr, 0, P.z + Math.sin(an) * rr); clampArena(q, 1); q.y = groundAt(q.x, q.z);
                lightColumn(q, COL, 14);
                explode(f, new V3(q.x, q.y + .8, q.z), 1.7, { dmg: 3.5, stun: .5, kb: 5, up: 5, color: COL, hitstop: .03, shake: .2 });
              }
            });
          });
        }
      },
    });
  });

/* ===== personajes/redbird/Skills/Code/Furia del Visor/rbVisorGrab.js ===== */
/* Habilidad 3: Furia del Visor (Agarre + Combo Marcial con Cañonazo Carmesí + Ejecución a Quemarropa) · personaje: redbird · movimiento: rbVisorGrab */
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
    popText(chestOf(tg), '¡FURIA VISOR!', '#ff5a7a', 22);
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
    popText(chestOf(tg), '¡EJECUCIÓN!', '#ff2d55', 26);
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
          lightColumn(pImp, col, 28, { r: 2.6, dur: .65 });
          rbScorchCrater(pImp, col, 4.6);
          if (typeof VFX3D !== 'undefined') VFX3D.awakenBurst3D(pImp, col, { scale: 1.25, dur: .78 });
          animeImpactSequence(col);
          rbPlayOpticSfx('cannon', pImp, 1.0);
          if (tgSnap && tgSnap.alive) {
            applyHit(f, tgSnap, { dmg: 25, kb: 10, up: 14.5, ragdoll: 2.2, guardBreak: true, noRC: true, otg: true, dir: F0, color: col, hitstop: .11, shake: .65, sound: 'm1_4' });
            popText(chestOf(tgSnap), '¡QUEMARROPA!', '#ff5a7a', 28);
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
            animeHitFlare(chestOf(grabTg), F0, col, { size: 1.85 });
            if (!f.remote) {
              const safeD = !grabTg.isBoss && grabTg.hp <= 15 ? Math.max(.15, Math.min(2.5, grabTg.hp * .25)) : dmg * .22;
              applyHit(f, grabTg, { dmg: safeD, stun: 2.0, kb: 0, up: 0, otg: true, dir: F0, color: col, hitstop: .045, shake: .24, sound: 'm1_2' });
            }
          }
        }
        if (!cKick && k >= .60) {
          cKick = true;
          sfx('an_hit_heavy', f.pos, .95);
          if (grabTg.alive) {
            animeHitFlare(chestOf(grabTg), F0, '#ff9a3c', { heavy: true, size: 2.2 });
            if (!f.remote) {
              const safeD = !grabTg.isBoss && grabTg.hp <= 15 ? Math.max(.15, Math.min(2.5, grabTg.hp * .25)) : dmg * .24;
              applyHit(f, grabTg, { dmg: safeD, stun: 2.0, kb: 0, up: 0, otg: true, dir: F0, color: col, hitstop: .05, shake: .28, sound: 'm1_3' });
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
          rbOpticLaser(vis, tgtPt, .50, col, .36);
          rbOpticLaser(vis, tgtPt, .20, '#ffffff', .36);
          rbScorchCrater(tgtPt, col, 3.4);
          if (typeof VFX3D !== 'undefined') VFX3D.sonicCone3D(vis, F0, col, { scale: 1.65, dur: .40 });
          rbPlayOpticSfx('cannon', tgtPt, 1.0);
          if (tgSnap && tgSnap.alive && !f.remote) {
            const wasAlive = tgSnap.alive;
            applyHit(f, tgSnap, { dmg: dmg * .54, kb: 26, up: 8.5, ragdoll: 1.65, guardBreak: true, otg: true, dir: F0, color: col, hitstop: .09, shake: .52, sound: 'm1_4' });
            if (wasAlive && !tgSnap.alive) animeImpactSequence(col);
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
              const isLowFin = g.hp <= 16.5;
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

/* ===== personajes/redbird/Skills/Code/Ojo del Cosmos/calidad-cosmos.js ===== */
/* "Ojo del Cosmos" · calidad gráfica de la escena. Lee los gráficos que eligió el jugador (GFX.level: 0 Alta · 1 Media · 2 Baja · 3 Mínima · 4 Ultra baja)
   y devuelve cuánto detalle usar: segmentos de las esferas, cantidad de nubes/pájaros/polvo/escombros, y qué adornos se apagan.
   Uso:  const Q = rbCalidad();   Q.q (1 .. .15)  Q.seg (multiplicador de segmentos)  Q.n(base, min) = cantidad escalada  Q.level  Q.post (¿hay post-proceso?) */
const rbCalidad = function () {
  const L = Math.max(0, Math.min(4, GFX.level | 0)), q = [1, .75, .5, .3, .15][L];
  return {
    level: L, q, seg: [1, .78, .56, .4, .28][L],
    post: GFX.post !== false && GFX_CFG.bloom !== 'off',          // ¿hay bloom/gradación de color?
    fancy: L <= 1,                                                  // auroras, 2.ª capa de nubes, planetas lejanos…
    lite: L >= 3,                                                   // lo mínimo: sin extras
    n: (base, min) => Math.max(min == null ? 1 : min, Math.round(base * q)),
    s: (n) => Math.max(8, Math.round(n * [1, .78, .56, .4, .28][L])),
  };
};

/* ===== personajes/redbird/Skills/Code/Ojo del Cosmos/cosmos-sonido.js ===== */
/* Sonidos de "Ojo del Cosmos" (personaje: redbird), generados con el motor de audio del juego (no hacen falta archivos).
   Capas realistas: reverb de sala grande (respuesta de impulso generada), estéreo, graves profundos, ruido filtrado con variación,
   coro vocal (formantes) y texturas que cambian con el tiempo para que no suenen planos ni repetidos.
   Uso desde rbCosmos.js:  rbCosmosSnd.thud(); rbCosmosSnd.riser(1.4); const h = rbCosmosSnd.hum('sawtooth', 90, .5); h.set(1, 120); ... rbCosmosSnd.stopAll();
   Si quieres sonidos grabados, ponlos en Skills/Sound/Ojo del Cosmos/ (lanzar_1.mp3, voz_1.mp3...): el juego los reproduce solo. */
const rbCosmosSnd = (function () {
  const ok = () => !!AC && AC.state === 'running' && AUDIO_LEVELS.general > 0 && AUDIO_LEVELS.game > 0;
  const live = new Set(); let rev = null;
  const rnd = (a, b) => a + Math.random() * (b - a);
  // ---- reverb de sala grande: ruido que se apaga y se oscurece con el tiempo
  const reverb = () => {
    if (rev || !ok()) return rev;
    const len = Math.floor(AC.sampleRate * 3.6), ir = AC.createBuffer(2, len, AC.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const k = i / len; lp += ((Math.random() * 2 - 1) - lp) * (.4 - .32 * k); d[i] = lp * Math.pow(1 - k, 2.5) * (i < 1200 ? i / 1200 : 1); } }
    const conv = AC.createConvolver(); conv.buffer = ir;
    const inG = AC.createGain(), outG = AC.createGain(); outG.gain.value = .9; inG.connect(conv); conv.connect(outG); connectSpatial(outG, 'game', null);
    rev = { in: inG, nodes: [inG, conv, outG] }; return rev;
  };
  // ---- salida: panorama estéreo + envío a la reverb
  const route = (node, pan, wet) => {
    let n = node; const extra = [];
    if (pan && AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = pan; node.connect(p); n = p; extra.push(p); }
    connectSpatial(n, 'game', null);
    if (wet > 0) { const r = reverb(); if (r) { const s = AC.createGain(); s.gain.value = wet; n.connect(s); s.connect(r.in); extra.push(s); } }
    return extra;
  };
  const cleanOnEnd = (src, nodes) => src.addEventListener('ended', () => { for (const n of nodes) { try { n.disconnect(); } catch (e) { } } }, { once: true });
  const env = (g, t, dur, vol, att) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, vol), t + att); g.gain.exponentialRampToValueAtTime(.0002, t + dur); };

  // ---- sonidos cortos
  const toneShot = (t, dur, o) => {
    const osc = AC.createOscillator(), g = AC.createGain(); osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f0, t); if (o.f1) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f1), t + dur);
    env(g, t, dur, o.vol, o.att || .004); osc.connect(g); const ex = route(g, o.pan || 0, o.wet || 0);
    osc.start(t); osc.stop(t + dur + .05); cleanOnEnd(osc, [osc, g, ...ex]);
  };
  const noiseShot = (t, dur, o) => {
    if (!NB) return; const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain();
    s.buffer = NB; fl.type = o.type || 'lowpass'; fl.Q.value = o.q || .8; fl.frequency.setValueAtTime(o.f0, t); if (o.f1) fl.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t + dur);
    env(g, t, dur, o.vol, o.att || .006); s.connect(fl); fl.connect(g); const ex = route(g, o.pan || 0, o.wet || 0);
    s.start(t, rnd(0, .5)); s.stop(t + dur + .05); cleanOnEnd(s, [s, fl, g, ...ex]);
  };

  // ---- sonidos continuos (se controlan con .set(volumen, frecuencia))
  const loopNoise = (type, freq, q, vol) => {
    if (!ok() || !NB) return null;
    const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain(), lfo = AC.createOscillator(), lg = AC.createGain();
    s.buffer = NB; s.loop = true; fl.type = type; fl.frequency.value = freq; fl.Q.value = q; g.gain.value = 0;
    lfo.frequency.value = rnd(.09, .2); lg.gain.value = vol * .3; lfo.connect(lg); lg.connect(g.gain);   // el volumen respira lentamente
    s.connect(fl); fl.connect(g); route(g, 0, .25); s.start(); lfo.start(); live.add(s); live.add(lfo);
    return { set(v, fr, dt = .12) { const t = AC.currentTime; g.gain.setTargetAtTime(v * vol, t, dt); if (fr) fl.frequency.setTargetAtTime(fr, t, dt); } };
  };
  const hum = (type, f0, vol) => {
    if (!ok()) return null;
    const g = AC.createGain(), fl = AC.createBiquadFilter(), oscs = []; g.gain.value = 0; fl.type = 'lowpass'; fl.Q.value = .7; fl.frequency.value = type === 'sine' ? 520 : type === 'sawtooth' ? 1500 : 3600; fl.connect(g);
    const add = (ty, ratio, det, lv) => { const o = AC.createOscillator(), og = AC.createGain(); o.type = ty; o.frequency.value = f0 * ratio; o.detune.value = det; og.gain.value = lv; o.connect(og); og.connect(fl); o.start(); live.add(o); oscs.push([o, ratio]); };
    if (type === 'sine') { add('sine', 1, 0, .5); add('sine', 2.005, 4, .22); add('sawtooth', 1.5, -5, .08); add('sine', .5, 0, .35); }   // zumbido grave de tensión
    else if (type === 'sawtooth') { add('sawtooth', 1, 0, .34); add('sawtooth', 1, 9, .3); add('sawtooth', .5, -5, .36); add('sine', 2, 0, .2); }   // cuerpo del rayo
    else { add('sine', 1, 0, .3); add('sine', 2.01, 5, .2); add('triangle', .5, 0, .2); }   // brillo del rayo
    const lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = type === 'sine' ? .2 : 5.5; lg.gain.value = type === 'sine' ? 6 : 14; lfo.connect(lg); oscs.forEach(([o]) => lg.connect(o.detune)); lfo.start(); live.add(lfo);
    route(g, 0, type === 'sine' ? .35 : .22);
    return { set(v, fr, dt = .12) { const t = AC.currentTime; g.gain.setTargetAtTime(v * vol, t, dt); if (fr) oscs.forEach(([o, r]) => o.frequency.setTargetAtTime(fr * r, t, dt)); } };
  };

  const api = {
    hum, loopNoise,
    stopAll() { for (const n of live) { try { n.stop(); } catch (e) { } } live.clear(); if (rev) { const r = rev; rev = null; setTimeout(() => { for (const n of r.nodes) { try { n.disconnect(); } catch (e) { } } }, 4200); } },
    step() {   // paso sobre el pavimento: golpe grave, roce y variación de un paso a otro
      if (!ok()) return; const t = AC.currentTime, side = Math.random() < .5 ? -.18 : .18;
      toneShot(t, .15, { type: 'sine', f0: rnd(95, 125), f1: 50, vol: rnd(.22, .32), pan: side, wet: .12 });
      noiseShot(t, .09, { type: 'lowpass', f0: 420, f1: 180, vol: rnd(.2, .3), pan: side, wet: .1 });
      noiseShot(t + .012, .07, { type: 'bandpass', f0: rnd(1100, 1900), q: 1.2, vol: .08, pan: side });
    },
    heart() {   // latido profundo (lub-dub) con eco
      if (!ok()) return; const t = AC.currentTime;
      toneShot(t, .22, { type: 'sine', f0: 72, f1: 40, vol: .62, wet: .3 }); noiseShot(t, .12, { type: 'lowpass', f0: 180, vol: .25, wet: .2 });
      toneShot(t + .21, .16, { type: 'sine', f0: 64, f1: 38, vol: .42, wet: .3 });
    },
    thud() {   // caída de rodillas: golpe, roce de ropa y polvo
      if (!ok()) return; const t = AC.currentTime;
      toneShot(t, .65, { type: 'sine', f0: 92, f1: 28, vol: .9, wet: .35 }); toneShot(t, .3, { type: 'triangle', f0: 170, f1: 60, vol: .35, wet: .2 });
      noiseShot(t, .4, { type: 'lowpass', f0: 650, f1: 160, vol: .7, wet: .25 }); noiseShot(t + .04, .7, { type: 'highpass', f0: 2800, vol: .1, wet: .4 }); noiseShot(t + .08, .5, { type: 'bandpass', f0: 1500, q: .7, vol: .12, wet: .3 });
    },
    crackle() {   // chasquido de roca o cristal que se rompe
      if (!ok()) return; const t = AC.currentTime, pan = rnd(-.7, .7);
      toneShot(t, .05, { type: 'triangle', f0: rnd(1500, 3800), f1: 500, vol: rnd(.06, .14), pan, wet: .3 });
      noiseShot(t, .035, { type: 'highpass', f0: 3000, vol: .12, pan, wet: .2 });
      if (Math.random() < .35) toneShot(t + .03, .12, { type: 'sine', f0: rnd(110, 220), f1: 60, vol: .12, pan, wet: .4 });
    },
    chirp() {   // pájaro lejano: dos o tres sílabas que suben de tono, con eco
      if (!ok()) return; const t = AC.currentTime, f = rnd(2200, 3600), pan = rnd(-.8, .8), n = 2 + Math.floor(rnd(0, 2));
      for (let i = 0; i < n; i++) toneShot(t + i * rnd(.08, .11), .075, { type: 'sine', f0: f * (1 + i * .08), f1: f * (1.3 + i * .1), vol: rnd(.04, .08), pan, wet: .35 });
    },
    riser(dur, f0 = 160, f1 = 2400, vol = .5) {   // energía que se acumula: ruido que sube, dos sierras desafinadas y armónicos
      if (!ok()) return; const t = AC.currentTime;
      noiseShot(t, dur + .1, { type: 'bandpass', f0: 300, f1: 6500, q: 1.1, vol: vol * .55, att: dur * .85, wet: .3 });
      for (const det of [-7, 8]) {
        const o = AC.createOscillator(), fl = AC.createBiquadFilter(), g = AC.createGain(); o.type = 'sawtooth'; o.detune.value = det;
        o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); fl.type = 'lowpass'; fl.frequency.setValueAtTime(380, t); fl.frequency.exponentialRampToValueAtTime(7000, t + dur);
        env(g, t, dur + .1, vol * .45, dur * .9); o.connect(fl); fl.connect(g); const ex = route(g, det < 0 ? -.3 : .3, .35); o.start(t); o.stop(t + dur + .15); cleanOnEnd(o, [o, fl, g, ...ex]);
      }
      for (const m of [2, 3, 4]) toneShot(t, dur + .08, { type: 'sine', f0: f0 * m, f1: f1 * m * .9, vol: vol * .1 / m * 2, att: dur * .9, wet: .4 });
    },
    whoosh(dur, f0, f1, vol = .5) {   // ráfaga de viento que pasa de un lado al otro
      if (!ok() || !NB) return; const t = AC.currentTime, s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain(), p = AC.createStereoPanner ? AC.createStereoPanner() : null;
      s.buffer = NB; s.loop = true; fl.type = 'bandpass'; fl.Q.value = .9; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(vol, t + dur * .45); g.gain.exponentialRampToValueAtTime(.001, t + dur);
      s.connect(fl); fl.connect(g); let n = g; if (p) { p.pan.setValueAtTime(-.6, t); p.pan.linearRampToValueAtTime(.6, t + dur); g.connect(p); n = p; }
      connectSpatial(n, 'game', null); const r = reverb(); if (r) { const w = AC.createGain(); w.gain.value = .3; n.connect(w); w.connect(r.in); }
      s.start(t); s.stop(t + dur + .05); cleanOnEnd(s, [s, fl, g, p]);
      noiseShot(t, dur, { type: 'lowpass', f0: Math.min(f0, f1) * .5 + 80, f1: Math.max(f0, f1) * .3 + 80, vol: vol * .5, att: dur * .4 });
    },
    boom(vol = 1) {   // explosión grande: golpe grave, cuerpo, ruido que se apaga, restallido y eco
      if (!ok()) return; const t = AC.currentTime;
      toneShot(t, 1.8, { type: 'sine', f0: 78, f1: 22, vol, wet: .4 }); toneShot(t, .9, { type: 'triangle', f0: 150, f1: 42, vol: vol * .5, wet: .3 });
      noiseShot(t, 1.9, { type: 'lowpass', f0: 650, f1: 110, vol: vol * .9, wet: .45 }); noiseShot(t, .4, { type: 'highpass', f0: 4200, vol: vol * .35, wet: .3 });
      noiseShot(t + .12, 2, { type: 'bandpass', f0: 900, f1: 220, q: .6, vol: vol * .3, wet: .5 }); toneShot(t + .45, 1, { type: 'sine', f0: 62, f1: 26, vol: vol * .3, wet: .5 });
    },
    sting(vol = .8) {   // golpe orquestal grave (braam) con cola
      if (!ok()) return; const t = AC.currentTime;
      for (const [f, det] of [[55, -8], [55, 9], [82.4, 0], [110, -4]]) {
        const o = AC.createOscillator(), fl = AC.createBiquadFilter(), g = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; fl.type = 'lowpass'; fl.Q.value = 1.2;
        fl.frequency.setValueAtTime(260, t); fl.frequency.exponentialRampToValueAtTime(1700, t + .35); fl.frequency.exponentialRampToValueAtTime(220, t + 1.6);
        env(g, t, 1.7, vol * .22, .05); o.connect(fl); fl.connect(g); const ex = route(g, det * .03, .45); o.start(t); o.stop(t + 1.75); cleanOnEnd(o, [o, fl, g, ...ex]);
      }
      toneShot(t, .8, { type: 'sine', f0: 100, f1: 36, vol: vol * .6, wet: .3 }); noiseShot(t, .5, { type: 'bandpass', f0: 1600, f1: 500, vol: vol * .3, wet: .4 });
    },
    choir(notes, dur, vol = .5) {   // coro de voces "ahh" (sierras desafinadas por filtros de vocal) que sube y se apaga
      if (!ok()) return; const t = AC.currentTime;
      notes.forEach((f, i) => {
        const g = AC.createGain(), mix = AC.createGain(), pan = (i - (notes.length - 1) / 2) * .35; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol / notes.length, t + dur * .55); g.gain.exponentialRampToValueAtTime(.0002, t + dur);
        const vib = AC.createOscillator(), vg = AC.createGain(); vib.frequency.value = rnd(4.6, 5.6); vg.gain.value = 9; vib.connect(vg);
        for (const det of [-9, 0, 9]) { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; vg.connect(o.detune); o.connect(mix); o.start(t); o.stop(t + dur + .1); }
        for (const [ff, q, lv] of [[720, 4, .55], [1150, 6, .42], [2650, 9, .12]]) { const b = AC.createBiquadFilter(), bg = AC.createGain(); b.type = 'bandpass'; b.frequency.value = ff; b.Q.value = q; bg.gain.value = lv; mix.connect(b); b.connect(bg); bg.connect(g); }
        vib.start(t); vib.stop(t + dur + .1); route(g, pan, .6);
      });
    },
    planetBoom() {   // la Tierra se rompe: silencio breve, golpe enorme, rugido que se apaga, escombros y zumbido de oídos
      if (!ok()) return; const t = AC.currentTime;
      api.boom(1.35); api.sting(.9);
      noiseShot(t, 3.4, { type: 'lowpass', f0: 1900, f1: 80, vol: .8, att: .08, wet: .55 });
      toneShot(t, 3.2, { type: 'sine', f0: 56, f1: 18, vol: .8, wet: .5 });
      for (let i = 0; i < 16; i++) { const d = rnd(.2, 2.8), pan = rnd(-.8, .8); toneShot(t + d, .22, { type: 'triangle', f0: rnd(350, 1800), f1: rnd(120, 400), vol: rnd(.05, .12), pan, wet: .4 }); noiseShot(t + d, .12, { type: 'bandpass', f0: rnd(900, 3200), q: 2, vol: .1, pan, wet: .3 }); }
      toneShot(t + .6, 3.4, { type: 'sine', f0: 3100, f1: 3000, vol: .035, att: 1.2, wet: .5 });
    },
    jet() {   // avión a reacción que cruza de un lado al otro (efecto Doppler)
      if (!ok() || !NB) return; const t = AC.currentTime, dur = 2.4;
      const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain(), p = AC.createStereoPanner ? AC.createStereoPanner() : null;
      s.buffer = NB; s.loop = true; fl.type = 'bandpass'; fl.Q.value = .9; fl.frequency.setValueAtTime(1400, t); fl.frequency.exponentialRampToValueAtTime(2600, t + dur * .45); fl.frequency.exponentialRampToValueAtTime(520, t + dur);
      g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(.8, t + dur * .45); g.gain.exponentialRampToValueAtTime(.001, t + dur);
      s.connect(fl); fl.connect(g); let n = g; if (p) { p.pan.setValueAtTime(-.85, t); p.pan.linearRampToValueAtTime(.85, t + dur); g.connect(p); n = p; }
      connectSpatial(n, 'game', null); const r = reverb(); if (r) { const w = AC.createGain(); w.gain.value = .25; n.connect(w); w.connect(r.in); }
      s.start(t); s.stop(t + dur + .05); cleanOnEnd(s, [s, fl, g, p]);
      toneShot(t, dur, { type: 'sawtooth', f0: 120, f1: 70, vol: .12, att: dur * .4, wet: .2 });
      toneShot(t, dur, { type: 'sine', f0: 1500, f1: 850, vol: .05, att: dur * .4, wet: .3 });
    },
    ufo() {   // platillo: trino que sube y baja
      if (!ok()) return; const t = AC.currentTime;
      for (let i = 0; i < 6; i++) toneShot(t + i * .18, .22, { type: 'sine', f0: 380 + (i % 2) * 220, f1: 640 + (i % 3) * 120, vol: .09, pan: rnd(-.4, .4), wet: .45 });
    },
    reentry(dur = 1.4) {   // entrada en la atmósfera: rugido que sube de tono con chispazos
      if (!ok()) return; const t = AC.currentTime;
      noiseShot(t, dur, { type: 'bandpass', f0: 180, f1: 2600, q: .8, vol: .7, att: dur * .6, wet: .25 }); noiseShot(t, dur, { type: 'lowpass', f0: 140, f1: 320, vol: .6, att: dur * .4 });
      for (let i = 0; i < 18; i++) { const d = rnd(0, dur), pan = rnd(-.6, .6); toneShot(t + d, .05, { type: 'triangle', f0: rnd(1800, 4200), f1: 800, vol: .07, pan }); }
    },
  };
  return api;
})();

/* ===== personajes/redbird/Skills/Code/Ojo del Cosmos/descenso-cosmos.js ===== */
/* Descenso de "Ojo del Cosmos" (personaje: redbird): al entrar en la atmósfera la cámara baja a toda velocidad
   atravesando nubes y pájaros hasta llegar a Redbird. Esto crea esas nubes y pájaros en el mundo real, y los visitantes
   que cruzan de repente: un avión a reacción, Sekza volando o (muy rara vez) un platillo.
   Uso desde rbCosmos.js:  const D = rbCosmosDescenso(posRedbird);  D.update(dt);  D.spawn('jet'|'sekza'|'ufo', camPos, mirarA, lado);  D.dispose(); */
const rbCosmosDescenso = function (P) {
  const Q = rbCalidad();
  const g = new THREE.Group(), mats = [], geos = [], texs = [];
  const M = (o) => { const m = new THREE.MeshLambertMaterial(o); mats.push(m); return m; };
  const B = (w, h, d, mat) => { const ge = new THREE.BoxGeometry(w, h, d); geos.push(ge); return new THREE.Mesh(ge, mat); };
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const c = cv.getContext('2d');
  for (let i = 0; i < 14; i++) {
    const x = rand(60, 196), y = rand(80, 176), r = rand(40, 90), gr = c.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(.6, 'rgba(240,248,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  const tex = new THREE.CanvasTexture(cv); texs.push(tex);
  // nubes: sprites que siempre miran a la cámara; la cámara baja entre ellas
  for (let i = 0; i < Q.n(70, 20); i++) {
    const m = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: rand(.5, .95), depthWrite: false, fog: false }); mats.push(m);
    const sp = new THREE.Sprite(m), s = rand(60, 150); sp.scale.set(s, s * .65, 1);
    sp.position.set(P.x + rand(-80, 80), rand(15, 235), P.z + rand(-80, 80)); g.add(sp);
  }
  // pájaros: dos alas en V que aletean y cruzan rápido
  const wingG = new THREE.PlaneGeometry(2.6, .9); geos.push(wingG);
  const wingM = new THREE.MeshBasicMaterial({ color: 0x1d2433, side: THREE.DoubleSide }); mats.push(wingM);
  const birds = [];
  for (let i = 0; i < Q.n(14, 4); i++) {
    const b = new THREE.Group(), l = new THREE.Mesh(wingG, wingM), r = new THREE.Mesh(wingG, wingM); l.position.x = -1.3; r.position.x = 1.3; b.add(l, r);
    const sc = rand(1.2, 2.6); b.scale.set(sc, sc, sc);
    b.position.set(P.x + rand(-45, 45), rand(25, 220), P.z + rand(-45, 45));
    const an = rand(0, TAU), sp = rand(55, 110); b.userData = { v: new V3(Math.cos(an) * sp, rand(-6, 6), Math.sin(an) * sp), ph: rand(0, TAU), l, r };
    b.rotation.y = Math.atan2(b.userData.v.x, b.userData.v.z) + Math.PI / 2; g.add(b); birds.push(b);
  }

  // ---- visitantes que cruzan (cada uno apunta hacia donde va con +Z)
  const guests = [];
  const dot = (col, sc) => { const m = new THREE.SpriteMaterial({ color: col, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }); mats.push(m); const sp = new THREE.Sprite(m); sp.scale.setScalar(sc); return sp; };
  const makeJet = () => {
    const j = new THREE.Group(), white = M({ color: 0xe9edf2 }), gray = M({ color: 0x8a93a0 }), red = M({ color: 0xc0262d });
    const fus = new THREE.Mesh(new THREE.CylinderGeometry(.85, .6, 10, 12), white); geos.push(fus.geometry); fus.rotation.x = Math.PI / 2; j.add(fus);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(.85, 2.6, 12), gray); geos.push(nose.geometry); nose.rotation.x = Math.PI / 2; nose.position.z = 6.3; j.add(nose);
    for (const sd of [-1, 1]) {
      const w = B(6.4, .2, 3, white); w.position.set(sd * 3.6, -.2, .4); w.rotation.y = sd * -.35; j.add(w);
      const st = B(2.6, .15, 1.4, white); st.position.set(sd * 1.7, 0, -4.4); j.add(st);
      const en = new THREE.Mesh(new THREE.CylinderGeometry(.4, .4, 2.2, 10), gray); geos.push(en.geometry); en.rotation.x = Math.PI / 2; en.position.set(sd * 2.4, -.8, .2); j.add(en);
      const nl = dot(sd < 0 ? 0xff3030 : 0x30ff60, 2.4); nl.position.set(sd * 6.6, -.2, -.6); j.add(nl);
    }
    const fin = B(.2, 2.6, 2, red); fin.position.set(0, 1.7, -4.4); j.add(fin);
    const stripe = B(1.75, .35, 8.4, red); stripe.position.set(0, .1, -.4); j.add(stripe);
    const strobe = dot(0xffffff, 3.2); strobe.position.set(0, 1, -4.8); j.add(strobe); j.userData.strobe = strobe;
    j.scale.setScalar(1.5); return j;
  };
  const makeSekza = () => {
    const s = new THREE.Group(), skin = M({ color: 0xfcd39d }), hair = M({ color: 0x111010 }), shirt = M({ color: 0x6d2225 }), pants = M({ color: 0x3d6676 });
    const torso = B(.8, .4, 1.2, shirt); s.add(torso);
    const head = B(.6, .6, .6, skin); head.position.set(0, 0, 1.05); s.add(head);
    const hr = B(.64, .2, .64, hair); hr.position.set(0, .26, 1.05); s.add(hr);
    for (const sd of [-1, 1]) { const arm = B(.28, .28, 1.1, skin); arm.position.set(sd * .55, 0, .95); s.add(arm); const leg = B(.3, .3, 1.15, pants); leg.position.set(sd * .22, 0, -1.15); s.add(leg); }
    const wingM = new THREE.MeshBasicMaterial({ color: 0xffb020, side: THREE.DoubleSide }); mats.push(wingM); const wingG2 = new THREE.PlaneGeometry(3.2, 1.2); geos.push(wingG2);
    const wings = [];
    for (const sd of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(sd * .35, .1, -.1); const w = new THREE.Mesh(wingG2, wingM); w.rotation.x = Math.PI / 2; w.position.x = sd * 1.6; piv.add(w); s.add(piv); wings.push([piv, sd]); }
    s.userData.wings = wings; s.scale.setScalar(4.6); return s;
  };
  const makeUfo = () => {
    const u = new THREE.Group(), met = M({ color: 0x9aa4b2 }), dome = M({ color: 0x8fe8ff, emissive: 0x1a6070 });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.2, .9, 24), met); geos.push(disc.geometry); u.add(disc);
    const top = new THREE.Mesh(new THREE.SphereGeometry(2.1, 18, 10, 0, TAU, 0, Math.PI / 2), dome); geos.push(top.geometry); top.position.y = .45; u.add(top);
    const lights = []; for (let i = 0; i < 8; i++) { const l = dot([0xff4040, 0x40ff80, 0x4080ff, 0xffe040][i % 4], 2); const a = i / 8 * TAU; l.position.set(Math.cos(a) * 4.6, -.1, Math.sin(a) * 4.6); u.add(l); lights.push(l); }
    u.userData.lights = lights; u.scale.setScalar(1.3); return u;
  };
  scene.add(g);
  let T = 0;
  return {
    update(dt) {
      T += dt;
      for (const b of birds) { const u = b.userData; b.position.addScaledVector(u.v, dt); const f = Math.sin(T * 18 + u.ph) * .7; u.l.rotation.z = f; u.r.rotation.z = -f; }
      for (let i = guests.length - 1; i >= 0; i--) {
        const q = guests[i], o = q.obj; q.life -= dt; o.position.addScaledVector(q.vel, dt);
        if (q.kind === 'jet') { o.userData.strobe.material.opacity = Math.sin(T * 14) > .6 ? 1 : .1; const back = o.position.clone().addScaledVector(q.vel.clone().normalize(), -9); emit(back.x, back.y, back.z, rand(-1, 1), rand(-.5, .5), rand(-1, 1), '#ffffff', .6, .9, 0, 1); }
        else if (q.kind === 'sekza') { const f = Math.sin(T * 16) * .8; for (const [piv, sd] of o.userData.wings) piv.rotation.z = sd * f; o.position.y += Math.sin(T * 6) * .02; const back = o.position.clone().addScaledVector(q.vel.clone().normalize(), -3); emit(back.x, back.y, back.z, rand(-.5, .5), rand(-.5, .5), rand(-.5, .5), '#ffd27a', .3, .5, 0, 1); }
        else { o.rotation.y += dt * 2; o.userData.lights.forEach((l, k) => { l.material.opacity = Math.sin(T * 9 + k) > 0 ? 1 : .15; }); o.position.y += Math.sin(T * 5) * .05; }
        if (q.life <= 0) { g.remove(o); guests.splice(i, 1); }
      }
    },
    // tipo: 'jet' | 'sekza' | 'ufo'; cam = posición de la cámara, mirar = hacia dónde mira, lado = +1/-1 (de dónde entra)
    spawn(kind, cam, mirar, lado) {
      const o = kind === 'jet' ? makeJet() : kind === 'sekza' ? makeSekza() : makeUfo(), fw = mirar.clone().sub(cam).normalize(), rt = new V3().crossVectors(fw, new V3(0, 1, 0)).normalize();
      const speed = kind === 'jet' ? 150 : kind === 'sekza' ? 52 : 70, dist = kind === 'jet' ? 52 : kind === 'sekza' ? 27 : 46;
      o.position.copy(cam).addScaledVector(fw, dist).addScaledVector(rt, -lado * (kind === 'sekza' ? 52 : 62)).add(new V3(0, rand(-4, 9), 0));
      const vel = rt.clone().multiplyScalar(lado * speed); if (kind !== 'ufo') o.quaternion.setFromUnitVectors(new V3(0, 0, 1), vel.clone().normalize());
      if (kind === 'sekza') o.rotation.x += 0;
      g.add(o); guests.push({ obj: o, kind, vel, life: (kind === 'sekza' ? 52 : 62) * 2 / speed + .4 });
    },
    dispose() { scene.remove(g); mats.forEach(m => m.dispose()); geos.forEach(x => x.dispose()); texs.forEach(t => t.dispose()); },
  };
};

/* ===== personajes/redbird/Skills/Code/Ojo del Cosmos/espacio-cosmos.js ===== */
/* Escena del espacio de "Ojo del Cosmos" (personaje: redbird)
   La Tierra tiene estilo anime (sombreado por bandas, contorno oscuro, borde de atmósfera, océano brillante y costas turquesa)
   y el espacio es oscuro y apagado, más realista (Vía Láctea tenue, estrellas de varios colores, reflejo del sol).
   Se rompe UN trozo del planeta por donde sale el rayo. Se usa desde rbCosmos.js:
     const E = rbCosmosEspacio(origen);  E.update(s, dt, camPos);  E.dispose();
   Este archivo se carga antes que rbCosmos.js (orden alfabético), así que lo que declara aquí lo ve el otro. */
const rbCosmosEspacio = function (O) {
  const Q = rbCalidad(), R = 45, CAP = .5, g = new THREE.Group();   // Q: cuanto detalle usar segun los graficos del jugador   // CAP = radio angular (en radianes) del trozo que se rompe
  g.position.copy(O);
  const mats = [], geos = [], texs = [];
  const track = (m) => { mats.push(m); return m; };
  const trackG = (x) => { geos.push(x); return x; };
  const dir = new V3(-.6, .42, .68).normalize();   // hacia dónde sale el rayo
  const sunDir = new V3(170, 70, 130).normalize();
  const pivot = new THREE.Group(); pivot.quaternion.setFromUnitVectors(new V3(0, 1, 0), dir); g.add(pivot);   // el eje +Y del planeta apunta al rayo

  // ---- fondo: Vía Láctea muy tenue + estrellas de distintos colores y tamaños
  const mv = document.createElement('canvas'); mv.width = 1024; mv.height = 512; const m2 = mv.getContext('2d');
  m2.fillStyle = '#01020a'; m2.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < Q.n(70, 20); i++) {   // neblina azul-violeta a lo largo de una banda
    const x = rand(0, 1024), y = 256 + Math.sin(x / 1024 * TAU) * 95 + rand(-45, 45), r = rand(50, 140), gr = m2.createRadialGradient(x, y, 0, x, y, r);
    const a = rand(.025, .07); gr.addColorStop(0, i % 3 ? 'rgba(90,110,190,' + a + ')' : 'rgba(150,100,170,' + a + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); m2.fillStyle = gr; m2.beginPath(); m2.arc(x, y, r, 0, TAU); m2.fill();
  }
  for (let i = 0; i < Q.n(3200, 700); i++) {   // polvo de estrellas concentrado en la banda
    const x = rand(0, 1024), y = 256 + Math.sin(x / 1024 * TAU) * 95 + (rand(-1, 1) + rand(-1, 1)) * 55;
    m2.fillStyle = 'rgba(255,255,255,' + rand(.08, .55) + ')'; m2.fillRect(x, y, rand(.5, 1.4), rand(.5, 1.4));
  }
  const mwTex = new THREE.CanvasTexture(mv); texs.push(mwTex);
  const sky = new THREE.Mesh(trackG(new THREE.SphereGeometry(330, Q.s(40), Q.s(24))), track(new THREE.MeshBasicMaterial({ map: mwTex, side: THREE.BackSide, depthWrite: false, fog: false })));
  sky.rotation.set(.5, 1.1, .3); g.add(sky);
  const N = 1500, sp = new Float32Array(N * 3), sc = new Float32Array(N * 3), tint = [[1, 1, 1], [.75, .85, 1], [1, .88, .72], [.9, .92, 1]];
  for (let i = 0; i < N; i++) {
    const a = rand(0, TAU), b = Math.acos(rand(-1, 1)), r = rand(250, 320), t = tint[Math.floor(rand(0, tint.length))], br = Math.pow(rand(.15, 1), 1.6);
    sp[i * 3] = Math.sin(b) * Math.cos(a) * r; sp[i * 3 + 1] = Math.cos(b) * r; sp[i * 3 + 2] = Math.sin(b) * Math.sin(a) * r;
    sc[i * 3] = t[0] * br; sc[i * 3 + 1] = t[1] * br; sc[i * 3 + 2] = t[2] * br;
  }
  const sg = trackG(new THREE.BufferGeometry()); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  g.add(new THREE.Points(sg, track(new THREE.PointsMaterial({ size: 1.25, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: .95, depthWrite: false, fog: false }))));
  // reflejo del sol (destello)
  const gv = document.createElement('canvas'); gv.width = gv.height = 256; const g2 = gv.getContext('2d'), gg = g2.createRadialGradient(128, 128, 0, 128, 128, 128);
  gg.addColorStop(0, 'rgba(255,244,220,1)'); gg.addColorStop(.18, 'rgba(255,214,160,.55)'); gg.addColorStop(.5, 'rgba(255,170,110,.12)'); gg.addColorStop(1, 'rgba(255,140,90,0)'); g2.fillStyle = gg; g2.fillRect(0, 0, 256, 256);
  const glareTex = new THREE.CanvasTexture(gv); texs.push(glareTex);
  const glare = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: glareTex, transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
  glare.position.copy(sunDir).multiplyScalar(300); glare.scale.set(150, 150, 1); g.add(glare);

  // ---- texturas de la Tierra: océano con degradado, costas turquesa, continentes, desiertos, hielo
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const c = cv.getContext('2d');
  const grad = c.createLinearGradient(0, 0, 0, 512); grad.addColorStop(0, '#1d58b8'); grad.addColorStop(.5, '#1f6ad0'); grad.addColorStop(1, '#1d58b8');
  c.fillStyle = grad; c.fillRect(0, 0, 1024, 512);
  const land = ['#4fb04a', '#63c256', '#9ab84a', '#3a9a4a', '#7bc552'], blobs = [];
  for (let i = 0; i < 30; i++) {
    const cx = rand(0, 1024), cy = rand(70, 440), n = 6 + Math.floor(rand(0, 8)), col = land[Math.floor(rand(0, land.length))], parts = [];
    for (let j = 0; j < n; j++) parts.push([cx + rand(-70, 70), cy + rand(-34, 34), rand(14, 52)]);
    blobs.push({ col, parts });
  }
  c.shadowColor = '#6fe4ee'; c.shadowBlur = 30;   // aguas poco profundas junto a la costa
  for (const b of blobs) { c.fillStyle = b.col; for (const p of b.parts) { c.beginPath(); c.arc(p[0], p[1], p[2], 0, TAU); c.fill(); } }
  c.shadowBlur = 0;
  for (const b of blobs) { c.fillStyle = b.col; for (const p of b.parts) { c.beginPath(); c.arc(p[0], p[1], p[2], 0, TAU); c.fill(); } }
  for (let i = 0; i < Q.n(70, 20); i++) {   // desiertos y zonas altas
    const b = blobs[Math.floor(rand(0, blobs.length))], p = b.parts[Math.floor(rand(0, b.parts.length))];
    c.fillStyle = i % 3 ? 'rgba(214,190,110,.55)' : 'rgba(40,110,60,.45)'; c.beginPath(); c.arc(p[0] + rand(-14, 14), p[1] + rand(-10, 10), rand(8, 22), 0, TAU); c.fill();
  }
  c.fillStyle = '#f6fbff'; c.shadowColor = '#ffffff'; c.shadowBlur = 14; c.fillRect(0, 0, 1024, 22); c.fillRect(0, 490, 1024, 22); c.shadowBlur = 0;
  for (let i = 0; i < Q.n(5200, 900); i++) {   // relieve: manchas finas de vegetación y tierra
    const b = blobs[Math.floor(rand(0, blobs.length))], p = b.parts[Math.floor(rand(0, b.parts.length))], x = p[0] + rand(-p[2], p[2]), y = p[1] + rand(-p[2], p[2]);
    c.fillStyle = 'rgba(' + (30 + Math.floor(rand(0, 60))) + ',' + (70 + Math.floor(rand(0, 80))) + ',' + (30 + Math.floor(rand(0, 40))) + ',.22)'; c.fillRect(x, y, rand(1, 3), rand(1, 3));
  }
  const earthTex = new THREE.CanvasTexture(cv); texs.push(earthTex);
  const cvL = document.createElement('canvas'); cvL.width = 1024; cvL.height = 512; const cl = cvL.getContext('2d'); cl.fillStyle = '#000'; cl.fillRect(0, 0, 1024, 512);
  for (const b of blobs) for (const p of b.parts) for (let i = 0; i < 16; i++) { cl.fillStyle = 'rgba(255,' + Math.floor(170 + rand(0, 60)) + ',' + Math.floor(90 + rand(0, 50)) + ',' + rand(.5, 1) + ')'; cl.fillRect(p[0] + rand(-p[2], p[2]) * .8, p[1] + rand(-p[2], p[2]) * .6, 1.6, 1.6); }
  const lightsTex = new THREE.CanvasTexture(cvL); texs.push(lightsTex);
  const cv2 = document.createElement('canvas'); cv2.width = 1024; cv2.height = 512; const c2 = cv2.getContext('2d');
  for (let i = 0; i < Q.n(52, 18); i++) {   // nubes esponjosas con sombra azul por debajo
    const x = rand(0, 1024), y = rand(40, 470), n = 4 + Math.floor(rand(0, 5)), parts = [];
    for (let j = 0; j < n; j++) parts.push([x + rand(-28, 28), y + rand(-8, 8), rand(7, 18)]);
    c2.fillStyle = 'rgba(150,185,235,.8)'; for (const p of parts) { c2.beginPath(); c2.arc(p[0], p[1] + 5, p[2], 0, TAU); c2.fill(); }
    c2.fillStyle = 'rgba(255,255,255,.96)'; for (const p of parts) { c2.beginPath(); c2.arc(p[0], p[1], p[2], 0, TAU); c2.fill(); }
  }
  const cloudTex = new THREE.CanvasTexture(cv2); texs.push(cloudTex);

  // ---- sombreado anime (por bandas) de la Tierra y de las nubes
  const VERT = 'varying vec2 vUv; varying vec3 vN; varying vec3 vW; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
  const earthMat = track(new THREE.ShaderMaterial({
    uniforms: { map: { value: earthTex }, lights: { value: lightsTex }, L: { value: sunDir.clone() }, emi: { value: 0 }, time: { value: 0 } }, vertexShader: VERT,
    fragmentShader: `uniform sampler2D map, lights; uniform vec3 L; uniform float emi, time; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
      void main(){
        vec3 N = normalize(vN), V = normalize(cameraPosition - vW), base = texture2D(map, vUv).rgb;
        float d = dot(N, normalize(L));
        float band = smoothstep(-.06, .06, d) * .5 + smoothstep(.22, .34, d) * .5;
        vec3 col = mix(base * vec3(.10, .15, .34), base * .92, band);
        col += vec3(1., .55, .25) * smoothstep(-.12, 0., d) * (1. - smoothstep(0., .16, d)) * .28;
        float ocean = step(.2, base.b - base.r) * step(base.g, base.b + .05);
        vec3 H = normalize(normalize(L) + V); float spec = pow(max(dot(N, H), 0.), 120.) * (.55 + .45 * sin(vUv.x * 620. + time * 2.1) * sin(vUv.y * 380. - time * 1.7));
        col += vec3(1.) * step(.55, spec) * ocean * .65;
        float rim = pow(1. - max(dot(N, V), 0.), 3.);
        col += vec3(.35, .7, 1.) * rim * .6 * clamp(d * 2. + .5, 0., 1.);
        col += texture2D(lights, vUv).rgb * (1. - smoothstep(-.14, .06, d)) * 1.25;
        col += vec3(1., .3, .06) * emi;
        gl_FragColor = vec4(col, 1.);
      }`,
  }));
  const cloudMat = track(new THREE.ShaderMaterial({
    uniforms: { map: { value: cloudTex }, L: { value: sunDir.clone() }, off: { value: 0 }, mul: { value: 1 } }, vertexShader: VERT, transparent: true, depthWrite: false,
    fragmentShader: `uniform sampler2D map; uniform vec3 L; uniform float off, mul; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
      void main(){
        vec4 t = texture2D(map, vUv + vec2(off, 0.)); vec3 N = normalize(vN); float d = dot(N, normalize(L));
        float band = smoothstep(-.05, .1, d) * .6 + smoothstep(.25, .4, d) * .4;
        vec3 col = mix(t.rgb * vec3(.18, .22, .4), t.rgb, band);
        gl_FragColor = vec4(col, t.a * .78 * mul);
      }`,
  }));
  const cloudMat2 = track(cloudMat.clone()); cloudMat2.uniforms = { map: { value: cloudTex }, L: { value: sunDir.clone() }, off: { value: .37 }, mul: { value: .5 } };
  const earth = new THREE.Mesh(trackG(new THREE.SphereGeometry(R, Q.s(72), Q.s(48))), earthMat);
  const clouds = new THREE.Mesh(trackG(new THREE.SphereGeometry(R * 1.016, Q.s(72), Q.s(48))), cloudMat);
  // versiones con el casquete roto (falta un trozo de planeta donde sale el rayo)
  const earthB = new THREE.Mesh(trackG(new THREE.SphereGeometry(R, Q.s(72), Q.s(48), 0, TAU, CAP, Math.PI - CAP)), earthMat);
  const cloudsB = new THREE.Mesh(trackG(new THREE.SphereGeometry(R * 1.016, Q.s(72), Q.s(48), 0, TAU, CAP, Math.PI - CAP)), cloudMat);
  const clouds2 = new THREE.Mesh(trackG(new THREE.SphereGeometry(R * 1.03, Q.s(72), Q.s(48))), cloudMat2);
  const clouds2B = new THREE.Mesh(trackG(new THREE.SphereGeometry(R * 1.03, Q.s(72), Q.s(48), 0, TAU, CAP, Math.PI - CAP)), cloudMat2);
  earthB.visible = cloudsB.visible = clouds2B.visible = false;
  // contorno oscuro (estilo anime) y atmósfera brillante en el borde
  const outline = new THREE.Mesh(trackG(new THREE.SphereGeometry(R * 1.02, Q.s(56), Q.s(36))), track(new THREE.MeshBasicMaterial({ color: 0x07163a, side: THREE.BackSide, fog: false })));
  const atmoMat = track(new THREE.ShaderMaterial({
    uniforms: { L: { value: sunDir.clone() } }, vertexShader: VERT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    fragmentShader: `uniform vec3 L; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
      void main(){
        vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
        float rim = pow(1. - abs(dot(N, V)), 3.2), sun = clamp(dot(N, normalize(L)) * .8 + .5, 0., 1.);
        vec3 col = mix(vec3(.18, .45, 1.), vec3(.65, .92, 1.), rim) * rim * 1.7 * (.3 + .7 * sun);
        float term = clamp(1. - abs(dot(N, normalize(L))) * 3.2, 0., 1.); col = mix(col, vec3(1., .5, .22) * rim * 1.5, term * .6);
        gl_FragColor = vec4(col, 1.);
      }`,
  }));
  const halo = new THREE.Mesh(trackG(new THREE.SphereGeometry(R * 1.12, Q.s(56), Q.s(36))), atmoMat);
  // magma que se ve por el agujero, y borde incandescente
  const magma = new THREE.Mesh(trackG(new THREE.SphereGeometry(R * .96, Q.s(40), Q.s(28))), track(new THREE.MeshBasicMaterial({ color: 0xff4a12, fog: false })));
  const rimR = R * Math.sin(CAP), rim = new THREE.Mesh(trackG(new THREE.TorusGeometry(rimR, 1.1, 8, 64)), track(new THREE.MeshBasicMaterial({ color: 0xff7a22, transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
  rim.rotation.x = Math.PI / 2; rim.position.y = R * Math.cos(CAP); rim.visible = false;
  pivot.add(earth, clouds, clouds2, earthB, cloudsB, clouds2B, magma, rim); magma.visible = false;
  g.add(outline, halo);
  const sunL = new THREE.DirectionalLight(0xfff2dc, 1.15); sunL.position.copy(sunDir).multiplyScalar(220); g.add(sunL, sunL.target);
  g.add(new THREE.AmbientLight(0x3a4f7a, .3));

  // ---- grietas rojas alrededor del trozo que se romperá
  const pts = [];
  for (let i = 0; i < 46; i++) {
    const th = rand(.05, CAP * 1.9), ph = rand(0, TAU);
    let p = new V3(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)).normalize(), prev = p.clone().multiplyScalar(R * 1.006);
    for (let j = 0; j < 8; j++) {
      p = p.clone().add(new V3(rand(-.14, .14), rand(-.14, .14), rand(-.14, .14))).normalize();
      const q = p.clone().multiplyScalar(R * 1.006); pts.push(prev.x, prev.y, prev.z, q.x, q.y, q.z); prev = q;
    }
  }
  const lg = trackG(new THREE.BufferGeometry()); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pts), 3)); lg.setDrawRange(0, 0);
  const cracks = new THREE.LineSegments(lg, track(new THREE.LineBasicMaterial({ color: 0xff5a22, transparent: true, opacity: 1, fog: false })));
  pivot.add(cracks);
  const total = pts.length / 3;

  // ---- rayo, onda de choque y pedazos
  const cylG = trackG(new THREE.CylinderGeometry(1, 1, 1, 30, 1, true)); cylG.rotateX(Math.PI / 2); cylG.translate(0, 0, .5);
  const beam = new THREE.Group(), bOut = new THREE.Mesh(cylG, track(new THREE.MeshBasicMaterial({ color: 0xff2a1f, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })));
  const bIn = new THREE.Mesh(cylG, track(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .95, depthWrite: false, side: THREE.DoubleSide, fog: false })));
  beam.add(bOut, bIn); beam.visible = false; beam.position.copy(dir).multiplyScalar(R * .9); beam.quaternion.setFromUnitVectors(new V3(0, 0, 1), dir); g.add(beam);
  const ring = new THREE.Mesh(trackG(new THREE.RingGeometry(.92, 1, 72)), track(new THREE.MeshBasicMaterial({ color: 0xffd0a0, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
  ring.position.copy(dir).multiplyScalar(R); g.add(ring);
  const frags = [], fcols = [0x2a62c0, 0x3f8a3a, 0x7a6a3c, 0xeef4ff, 0x264f9c], fgeo = trackG(new THREE.DodecahedronGeometry(1, 0)), fmats = fcols.map(col => track(new THREE.MeshLambertMaterial({ color: col, emissive: 0x3a0800 })));
  for (let i = 0; i < Q.n(140, 40); i++) {
    const th = rand(0, CAP * .95), ph = rand(0, TAU), loc = new V3(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)).applyQuaternion(pivot.quaternion);
    const m = new THREE.Mesh(fgeo, fmats[i % fmats.length]), s = rand(1.8, 6.5);
    m.position.copy(loc).multiplyScalar(R * rand(.8, 1)); m.scale.set(s, s * rand(.5, 1), s * rand(.6, 1)); m.visible = false;
    m.userData = { v: loc.clone().multiplyScalar(rand(18, 60)).addScaledVector(dir, rand(10, 40)).add(new V3(rand(-6, 6), rand(-6, 6), rand(-6, 6))), r: new V3(rand(-1.4, 1.4), rand(-1.4, 1.4), rand(-1.4, 1.4)) };
    frags.push(m); g.add(m);
  }
  // ---- explosión: resplandor del cráter, bola de fuego, humo, chispas y onda de choque que recorre el planeta
  const craterPos = dir.clone().multiplyScalar(R * 1.02);
  const sprMat = (color, op, additive) => track(new THREE.SpriteMaterial({ map: glareTex, color, transparent: true, opacity: op, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, fog: false }));
  const craterGlow = new THREE.Sprite(sprMat(0xff7a2a, 0, true)); craterGlow.position.copy(craterPos); g.add(craterGlow);
  const flashS = new THREE.Sprite(sprMat(0xffffff, 0, true)); flashS.position.copy(craterPos); g.add(flashS);
  const puffs = [];
  for (let i = 0; i < 34; i++) {
    const fire = i % 3 === 0, sp = new THREE.Sprite(sprMat(fire ? 0xffa040 : 0x3a312c, 0, fire)); sp.position.copy(craterPos); sp.visible = false;
    sp.userData = { v: dir.clone().multiplyScalar(rand(10, 34)).add(new V3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(11)), life: rand(2.2, 4.2), delay: rand(0, .5), s0: rand(6, 14), s1: rand(26, 60), fire };
    puffs.push(sp); g.add(sp);
  }
  const SN = Q.n(650, 160), sPos = new Float32Array(SN * 3), sCol = new Float32Array(SN * 3), sVel = new Float32Array(SN * 3), sLife = new Float32Array(SN), sMax = new Float32Array(SN);
  const bu = new V3(0, 1, 0).cross(dir).normalize(), bw = dir.clone().cross(bu);
  for (let i = 0; i < SN; i++) {
    const ph = rand(0, TAU), rr = Math.pow(rand(0, 1), .6), sp = rand(40, 150), lat = rand(10, 75) * rr;
    sVel[i * 3] = dir.x * sp + (bu.x * Math.cos(ph) + bw.x * Math.sin(ph)) * lat; sVel[i * 3 + 1] = dir.y * sp + (bu.y * Math.cos(ph) + bw.y * Math.sin(ph)) * lat; sVel[i * 3 + 2] = dir.z * sp + (bu.z * Math.cos(ph) + bw.z * Math.sin(ph)) * lat;
    sPos[i * 3] = craterPos.x; sPos[i * 3 + 1] = craterPos.y; sPos[i * 3 + 2] = craterPos.z; sMax[i] = rand(1.4, 4); sLife[i] = -1;
  }
  const spG = trackG(new THREE.BufferGeometry()); spG.setAttribute('position', new THREE.BufferAttribute(sPos, 3)); spG.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
  const sparks = new THREE.Points(spG, track(new THREE.PointsMaterial({ size: 3.4, map: glareTex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, fog: false })));
  sparks.frustumCulled = false; sparks.visible = false; g.add(sparks);
  const shock = new THREE.Mesh(trackG(new THREE.RingGeometry(.9, 1, 96)), track(new THREE.MeshBasicMaterial({ color: 0xffc890, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
  shock.position.copy(craterPos); shock.quaternion.setFromUnitVectors(new V3(0, 0, 1), dir); shock.visible = false; g.add(shock);
  // ---- el vecindario: Luna, Marte, Venus, Júpiter y Saturno (más lejos cuanto más grandes se ven) y satélites en órbita
  const ptex = (draw) => { const c9 = document.createElement('canvas'); c9.width = 512; c9.height = 256; const x = c9.getContext('2d'); draw(x); const t = new THREE.CanvasTexture(c9); texs.push(t); return t; };
  const planet = (r, pos, tex, tilt) => { const m = new THREE.Mesh(trackG(new THREE.SphereGeometry(r, Q.s(44), Q.s(30))), track(new THREE.MeshLambertMaterial({ map: tex, emissive: 0x060606 }))); m.position.copy(pos); m.rotation.z = tilt || 0; g.add(m); return m; };
  const moonTex = ptex(x => {
    x.fillStyle = '#9b9ba2'; x.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 120; i++) { const cx = rand(0, 512), cy = rand(10, 246), r = rand(3, 24), gr = x.createRadialGradient(cx, cy, r * .15, cx, cy, r); gr.addColorStop(0, 'rgba(70,70,78,.7)'); gr.addColorStop(.85, 'rgba(110,110,118,.5)'); gr.addColorStop(1, 'rgba(210,210,220,.35)'); x.fillStyle = gr; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); }
    for (let i = 0; i < 14; i++) { x.fillStyle = 'rgba(60,60,70,.28)'; x.beginPath(); x.ellipse(rand(0, 512), rand(20, 236), rand(20, 60), rand(10, 30), 0, 0, TAU); x.fill(); }
  });
  const marsTex = ptex(x => {
    x.fillStyle = '#b6552f'; x.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 70; i++) { x.fillStyle = i % 2 ? 'rgba(110,40,22,.45)' : 'rgba(225,140,95,.35)'; x.beginPath(); x.ellipse(rand(0, 512), rand(20, 236), rand(14, 70), rand(8, 30), rand(0, 3), 0, TAU); x.fill(); }
    x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(0, 0, 512, 12); x.fillRect(0, 246, 512, 10);
  });
  const jupTex = ptex(x => {
    const cols = ['#d8b58c', '#b98456', '#ead6b2', '#a76b40', '#cfa070', '#efe0c4']; let y0 = 0;
    while (y0 < 256) { const h = rand(10, 26); x.fillStyle = cols[Math.floor(rand(0, cols.length))]; x.fillRect(0, y0, 512, h + 1); y0 += h; }
    for (let i = 0; i < 90; i++) { x.fillStyle = 'rgba(255,255,255,.12)'; x.beginPath(); x.ellipse(rand(0, 512), rand(0, 256), rand(30, 120), rand(1, 4), 0, 0, TAU); x.fill(); }
    x.fillStyle = 'rgba(190,70,40,.85)'; x.beginPath(); x.ellipse(340, 160, 26, 14, 0, 0, TAU); x.fill();
  });
  const venTex = ptex(x => { x.fillStyle = '#e9d7a2'; x.fillRect(0, 0, 512, 256); for (let i = 0; i < 80; i++) { x.fillStyle = i % 2 ? 'rgba(255,250,225,.25)' : 'rgba(200,170,110,.22)'; x.beginPath(); x.ellipse(rand(0, 512), rand(0, 256), rand(40, 130), rand(3, 12), rand(-.3, .3), 0, TAU); x.fill(); } });
  const satTex = ptex(x => { const cols = ['#dcc48a', '#c9ad70', '#e8d6a6', '#b89a5e']; let y0 = 0; while (y0 < 256) { const h = rand(8, 20); x.fillStyle = cols[Math.floor(rand(0, cols.length))]; x.fillRect(0, y0, 512, h + 1); y0 += h; } });
  const moon = planet(20, new V3(-55, 15, -151), moonTex), mars = planet(9, new V3(-205, 38, -35), marsTex), venus = planet(13, new V3(-130, 75, -340), venTex, .1), jup = planet(75, new V3(-330, -30, -330), jupTex, .05), sat = planet(48, new V3(-470, 90, 20), satTex, .35);
  if (Q.lite) mars.visible = venus.visible = jup.visible = sat.visible = false;   // graficos minimos: solo la Luna
  const rv = document.createElement('canvas'); rv.width = 512; rv.height = 8; const rx = rv.getContext('2d');
  for (let i = 0; i < 512; i++) { const k = i / 512, a = (k > .08 && k < .93) ? (.35 + .55 * Math.abs(Math.sin(k * 38))) * (k > .45 && k < .52 ? .1 : 1) : 0; rx.fillStyle = 'rgba(225,205,160,' + a + ')'; rx.fillRect(i, 0, 1, 8); }
  const ringTex = new THREE.CanvasTexture(rv); texs.push(ringTex);
  const rg = trackG(new THREE.RingGeometry(1.3, 2.3, 96)), rp = rg.attributes.position, ruv = rg.attributes.uv;
  for (let i = 0; i < rp.count; i++) { const rr = Math.hypot(rp.getX(i), rp.getY(i)); ruv.setXY(i, (rr - 1.3) / 1.0, .5); }
  const ring2 = new THREE.Mesh(rg, track(new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false })));
  ring2.scale.setScalar(48); ring2.rotation.x = Math.PI / 2 - .45; sat.add(ring2); ring2.position.set(0, 0, 0);
  // satélites: una estación grande y varios pequeños con luces parpadeantes
  const sats = [], panelM = track(new THREE.MeshLambertMaterial({ color: 0x2a4f9a, emissive: 0x0a1a3a })), hullM = track(new THREE.MeshLambertMaterial({ color: 0xcfd3d8, emissive: 0x111111 })), boxG = trackG(new THREE.BoxGeometry(1, 1, 1));
  const mkSat = (scale, rad, incl, yaw0, speed, phase, big) => {
    const sg = new THREE.Group(), body = new THREE.Mesh(boxG, hullM); body.scale.set(big ? 3.4 : 1.6, big ? 1.3 : 1, big ? 1.3 : 1); sg.add(body);
    for (const sd of [-1, 1]) { const pn = new THREE.Mesh(boxG, panelM); pn.scale.set(big ? 5.5 : 2.6, .08, big ? 2.4 : 1.4); pn.position.set(sd * (big ? 5 : 2.4), 0, 0); sg.add(pn); if (big) { const pn2 = new THREE.Mesh(boxG, panelM); pn2.scale.set(5.5, .08, 2.4); pn2.position.set(sd * 5, 0, 3.2); sg.add(pn2); } }
    const an = new THREE.Mesh(boxG, hullM); an.scale.set(.1, .1, big ? 3 : 1.6); an.position.set(0, .6, big ? 2 : 1); sg.add(an);
    const light = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: glareTex, color: big ? 0xff4040 : 0x40ff90, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))); light.scale.setScalar(big ? 7 : 4); light.position.y = .7; sg.add(light);
    sg.scale.setScalar(scale); g.add(sg); sats.push({ sg, rad, incl, yaw0, speed, phase, light });
  };
  mkSat(2.4, R * 1.3, .5, .3, .35, 0, true); mkSat(1.2, R * 1.22, 1.15, 2.1, -.5, 1.6);
  if (Q.level < 2) { mkSat(1.1, R * 1.4, .2, 4, .28, 3.2); mkSat(1, R * 1.18, 1.4, 5.5, .6, 4.5); mkSat(1.1, R * 1.5, .85, 1.2, -.22, 5.4); }   // en graficos bajos, menos satelites
  // polvo cósmico: da profundidad cuando la cámara se mueve
  const DN = Q.n(320, 60), dPos = new Float32Array(DN * 3), dVel = new Float32Array(DN * 3);
  for (let i = 0; i < DN; i++) { dPos[i * 3] = rand(-170, 170); dPos[i * 3 + 1] = rand(-90, 90); dPos[i * 3 + 2] = rand(-170, 170); dVel[i * 3] = rand(-1.2, 1.2); dVel[i * 3 + 1] = rand(-.6, .6); dVel[i * 3 + 2] = rand(-1.2, 1.2); }
  const dG = trackG(new THREE.BufferGeometry()); dG.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  g.add(new THREE.Points(dG, track(new THREE.PointsMaterial({ color: 0xbcc8e0, size: .9, transparent: true, opacity: .4, depthWrite: false, sizeAttenuation: true, fog: false }))));
  // auroras en los polos (se apagan al agrietarse el planeta)
  const auroraMat = track(new THREE.ShaderMaterial({
    uniforms: { L: { value: sunDir.clone() }, time: { value: 0 }, fade: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vLN; varying vec3 vN; varying vec3 vW; void main(){ vLN = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 L; uniform float time, fade; varying vec3 vLN; varying vec3 vN; varying vec3 vW;
      void main(){
        float lat = abs(vLN.y), band = smoothstep(.66, .8, lat) * (1. - smoothstep(.88, .97, lat));
        float ang = atan(vLN.x, vLN.z), cur = .5 + .5 * sin(ang * 9. + time * .9 + sin(ang * 4. - time * .5) * 2.) * sin(ang * 17. - time * 1.3 + lat * 25.);
        float night = 1. - smoothstep(-.12, .22, dot(normalize(vN), normalize(L)));
        float view = pow(clamp(1. - abs(dot(normalize(vN), normalize(cameraPosition - vW))), 0., 1.), .6);
        vec3 col = mix(vec3(.15, 1., .5), vec3(.55, .3, 1.), smoothstep(.2, .9, cur + (lat - .75) * 2.));
        gl_FragColor = vec4(col * band * cur * night * view * 1.6 * fade, 1.);
      }`,
  }));
  const aurora = new THREE.Mesh(trackG(new THREE.SphereGeometry(R * 1.04, Q.s(64), Q.s(40))), auroraMat); if (Q.level < 3) pivot.add(aurora);
  // destello alargado (anamórfico) del sol y del cráter
  const av = document.createElement('canvas'); av.width = 512; av.height = 64; const ax = av.getContext('2d'), ag = ax.createRadialGradient(256, 32, 0, 256, 32, 256); ag.addColorStop(0, 'rgba(255,255,255,1)'); ag.addColorStop(.12, 'rgba(255,230,190,.7)'); ag.addColorStop(1, 'rgba(255,200,150,0)');
  ax.save(); ax.translate(256, 32); ax.scale(1, .075); ax.translate(-256, -32); ax.fillStyle = ag; ax.fillRect(0, -200, 512, 500); ax.restore();
  const streakTex = new THREE.CanvasTexture(av); texs.push(streakTex);
  const streakMat = (c, o) => track(new THREE.SpriteMaterial({ map: streakTex, color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  const sunStreak = new THREE.Sprite(streakMat(0xffe2b8, .55)); sunStreak.position.copy(sunDir).multiplyScalar(300); sunStreak.scale.set(520, 40, 1); g.add(sunStreak);
  const craterStreak = new THREE.Sprite(streakMat(0xff8a4a, 0)); craterStreak.position.copy(dir).multiplyScalar(R * 1.02); craterStreak.scale.set(R * 7, R * .55, 1); g.add(craterStreak);
  scene.add(g);

  // la Maquina del Tiempo (modelo de Blockbench, referencia a Bobicraft) cruza volando en dos momentos: de lejos al empezar y muy cerca justo antes de lanzarse al planeta
  const maq = rbMaquinaTiempo(g); let maqA = false, maqB = false, maquinaCue = 0;
  let boomed = false, boomT = 0;
  const api = {
    group: g, origin: O, dir, radius: R, boomed: () => boomed, maquinaCue: () => maquinaCue,
    // s = segundos desde que empieza la escena del espacio
    update(s, dt, camPos) {
      earth.rotation.y += dt * .05; clouds.rotation.y += dt * .068; earthB.rotation.y = earth.rotation.y; cloudsB.rotation.y = clouds.rotation.y;
      clouds2.rotation.y -= dt * .03; clouds2B.rotation.y = clouds2.rotation.y; earthMat.uniforms.time.value = s; auroraMat.uniforms.time.value = s;
      moon.rotation.y += dt * .03; mars.rotation.y += dt * .05; jup.rotation.y += dt * .08; venus.rotation.y -= dt * .02; sat.rotation.y += dt * .06;
      for (const q of sats) { const a = q.phase + s * q.speed; q.sg.position.set(Math.cos(a) * q.rad, 0, Math.sin(a) * q.rad).applyAxisAngle(new V3(1, 0, 0), q.incl).applyAxisAngle(new V3(0, 1, 0), q.yaw0); q.sg.rotation.y += dt * .4; q.light.material.opacity = Math.sin(s * 3.2 + q.phase * 2) > .72 ? .95 : .08; }
      for (let i = 0; i < DN; i++) { dPos[i * 3] += dVel[i * 3] * dt; dPos[i * 3 + 1] += dVel[i * 3 + 1] * dt; dPos[i * 3 + 2] += dVel[i * 3 + 2] * dt; for (let a = 0; a < 3; a++) { const lim = a === 1 ? 90 : 170; if (dPos[i * 3 + a] > lim) dPos[i * 3 + a] = -lim; else if (dPos[i * 3 + a] < -lim) dPos[i * 3 + a] = lim; } }
      dG.attributes.position.needsUpdate = true;
      sky.rotation.y += dt * .004;
      maq.update(dt);
      if (camPos && Q.level < 4) {   // en 'Ultra baja' no aparece
        const fw = new V3().subVectors(O, camPos).normalize(), rt = new V3().crossVectors(fw, new V3(0, 1, 0)).normalize(), loc = p => p.clone().sub(O);
        if (!maqA && s >= .3) { maqA = true; maquinaCue++; maq.fly(loc(camPos.clone().addScaledVector(fw, 66).addScaledVector(rt, -50).add(new V3(0, -2, 0))), loc(camPos.clone().addScaledVector(fw, 72).addScaledVector(rt, 50).add(new V3(0, 3, 0))), 3, 2.5); }
        if (!maqB && s >= 5.3) { maqB = true; maquinaCue++; maq.fly(loc(camPos.clone().addScaledVector(fw, 34).addScaledVector(rt, -22).add(new V3(0, 2, 0))), loc(camPos.clone().addScaledVector(fw, 28).addScaledVector(rt, 22).add(new V3(0, 7, 0))), 1.5, 2.4); }
      }
      if (!boomed) {
        const k = clamp((s - .35) / 1.7, 0, 1);
        lg.setDrawRange(0, Math.floor(total * k / 2) * 2);
        cracks.material.opacity = .55 + .45 * Math.abs(Math.sin(s * 14));
        craterGlow.material.opacity = k * .6 * (.8 + .2 * Math.sin(s * 20)); craterGlow.scale.setScalar(R * (.4 + k * .7));
        earthMat.uniforms.emi.value = .32 * k * k * (.8 + .2 * Math.sin(s * 22)); auroraMat.uniforms.fade.value = 1 - k;
        if (s > 2.2) {
          boomed = true; boomT = s; earth.visible = false; clouds.visible = false; clouds2.visible = false; earthB.visible = cloudsB.visible = clouds2B.visible = true; magma.visible = true; rim.visible = true; cracks.visible = false;
          frags.forEach(m => { m.visible = true; }); beam.visible = true; earthMat.uniforms.emi.value = .06;
          sparks.visible = true; shock.visible = true; for (let i = 0; i < SN; i++) sLife[i] = 0;
        }
        return;
      }
      const b = s - boomT;
      const w = 4.5 + Math.min(b, 1.2) * 6 + Math.sin(s * 40) * .7;
      bOut.scale.set(w * 1.8, w * 1.8, 700); bIn.scale.set(w * .6, w * .6, 700);
      beam.rotateZ(dt * 4); rim.material.opacity = .75 + .25 * Math.sin(s * 18);
      for (const m of frags) { const u = m.userData; m.position.addScaledVector(u.v, dt); m.rotation.x += u.r.x * dt; m.rotation.y += u.r.y * dt; m.rotation.z += u.r.z * dt; u.v.multiplyScalar(1 - dt * .12); }
      const rs = 1 + b * 90; ring.scale.setScalar(rs); ring.material.opacity = Math.max(0, .9 - b * .5);
      if (camPos) ring.lookAt(camPos);
      // bola de fuego y resplandor
      flashS.material.opacity = Math.max(0, 1 - b * 2.2); flashS.scale.setScalar(R * (1.2 + b * 2.4));
      craterGlow.material.opacity = Math.max(.15, .8 * Math.max(0, 1 - b * .16)) * (.88 + .12 * Math.sin(s * 17)); craterGlow.scale.setScalar(R * (1 + .1 * Math.sin(s * 9)));
      // gas y humo del cráter
      for (const sp of puffs) {
        const u = sp.userData, lt = b - u.delay; if (lt < 0) continue; const k = lt / u.life;
        if (k >= 1) { sp.visible = false; continue; } sp.visible = true; sp.position.addScaledVector(u.v, dt); u.v.multiplyScalar(1 - dt * .45);
        sp.scale.setScalar(u.s0 + (u.s1 - u.s0) * Math.sqrt(k)); sp.material.opacity = (u.fire ? .75 : .5) * (1 - k) * Math.min(1, lt * 4);
      }
      // chispas incandescentes
      for (let i = 0; i < SN; i++) {
        sLife[i] += dt; const k = sLife[i] / sMax[i];
        if (k >= 1) { sCol[i * 3] = sCol[i * 3 + 1] = sCol[i * 3 + 2] = 0; continue; }
        sPos[i * 3] += sVel[i * 3] * dt; sPos[i * 3 + 1] += sVel[i * 3 + 1] * dt; sPos[i * 3 + 2] += sVel[i * 3 + 2] * dt;
        const fade = Math.pow(1 - k, 1.6); sCol[i * 3] = fade; sCol[i * 3 + 1] = fade * (.85 - .6 * k); sCol[i * 3 + 2] = fade * Math.max(0, .45 - k);
      }
      spG.attributes.position.needsUpdate = true; spG.attributes.color.needsUpdate = true;
      craterStreak.material.opacity = Math.max(0, .9 - b * .35) * (.85 + .15 * Math.sin(s * 30)); auroraMat.uniforms.fade.value = 0;
      // onda de choque que recorre la superficie
      shock.scale.setScalar(1 + b * R * .75); shock.material.opacity = Math.max(0, .85 - b * .33);
    },
    dispose() {
      scene.remove(g); maq.dispose();
      mats.forEach(m => m.dispose()); geos.forEach(x => x.dispose()); texs.forEach(t => t.dispose());
    },
  };
  return api;
};

/* ===== personajes/redbird/Skills/Code/Ojo del Cosmos/maquina-tiempo.js ===== */
/* "Ojo del Cosmos" · la Máquina del Tiempo (referencia a Bobicraft) volando por el espacio.
   El modelo es assets/maquina_tiempo/model.bbmodel (Blockbench) con su textura texture.png: son 8 cubos con texturas en rectángulos (UV de caja).
   Aquí se arma con three.js leyendo esos cubos (por si se cambia el modelo: tools/gen_maquina.py los vuelve a sacar del .bbmodel).
   Uso desde espacio-cosmos.js:  const M = rbMaquinaTiempo(grupo);  M.fly(desde, hasta, segundos, escala);  M.update(s, dt);  M.dispose(); */
const rbMaquinaTiempo = function (parent) {
  const CUBES = [{"from":[-40,0,-40],"to":[40,16,40],"uv":[[0,80,80,96],[160,80,240,96],[160,80,80,0],[240,0,160,80],[240,80,320,96],[80,80,160,96]]},{"from":[24,16,-40],"to":[40,64,40],"uv":[[0,272,80,320],[96,272,176,320],[96,272,80,192],[112,192,96,272],[176,272,192,320],[80,272,96,320]]},{"from":[-40,16,-40],"to":[-24,64,40],"uv":[[192,272,272,320],[288,272,368,320],[288,272,272,192],[304,192,288,272],[368,272,384,320],[272,272,288,320]]},{"from":[8,16,-40],"to":[24,48,-24],"uv":[[320,48,336,80],[352,48,368,80],[352,48,336,32],[368,32,352,48],[368,48,384,80],[336,48,352,80]]},{"from":[-24,16,-40],"to":[-8,48,-24],"uv":[[320,96,336,128],[352,96,368,128],[352,96,336,80],[368,80,352,96],[368,96,384,128],[336,96,352,128]]},{"from":[-24,48,-40],"to":[24,64,-24],"uv":[[320,16,336,32],[384,16,400,32],[384,16,336,0],[432,0,384,16],[400,16,448,32],[336,16,384,32]]},{"from":[-24,16,24],"to":[24,64,40],"uv":[[0,336,16,384],[64,336,80,384],[64,336,16,320],[112,320,64,336],[80,336,128,384],[16,336,64,384]]},{"from":[-40,64,-40],"to":[40,80,40],"uv":[[0,176,80,192],[160,176,240,192],[160,176,80,96],[240,96,160,176],[240,176,320,192],[80,176,160,192]]}];   // [{from, to, uv:[este, oeste, arriba, abajo, sur, norte]}] en píxeles de Blockbench (res. 512)
  const RES = 512, g = new THREE.Group(), geos = [], mats = [];
  const tex = new THREE.TextureLoader().load('assets/maquina_tiempo/texture.png'); tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter;
  const mat = new THREE.MeshLambertMaterial({ map: tex, emissive: 0x2a2a2a, transparent: true, alphaTest: .35 }); mats.push(mat);
  const body = new THREE.Group(); g.add(body);
  for (const c of CUBES) {
    const w = c.to[0] - c.from[0], h = c.to[1] - c.from[1], d = c.to[2] - c.from[2];
    const ge = new THREE.BoxGeometry(w * PX, h * PX, d * PX); geos.push(ge);
    const uv = ge.attributes.uv;   // BoxGeometry: +x, -x, +y, -y, +z, -z, 4 vértices cada una (arriba-izq, arriba-der, abajo-izq, abajo-der)
    c.uv.forEach((r, i) => { const u1 = r[0] / RES, v1 = 1 - r[1] / RES, u2 = r[2] / RES, v2 = 1 - r[3] / RES; uv.setXY(i * 4, u1, v1); uv.setXY(i * 4 + 1, u2, v1); uv.setXY(i * 4 + 2, u1, v2); uv.setXY(i * 4 + 3, u2, v2); });
    const me = new THREE.Mesh(ge, mat); me.position.set((c.from[0] + c.to[0]) / 2 * PX, ((c.from[1] + c.to[1]) / 2 - 40) * PX, (c.from[2] + c.to[2]) / 2 * PX); body.add(me);
  }
  // resplandor del portal temporal y estela
  const gc = document.createElement('canvas'); gc.width = gc.height = 64; const gx = gc.getContext('2d'), gr = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(120,220,255,.55)'); gr.addColorStop(1, 'rgba(60,140,255,0)'); gx.fillStyle = gr; gx.fillRect(0, 0, 64, 64);
  const glowTex = new THREE.CanvasTexture(gc), mk = (col, op) => { const m2 = new THREE.SpriteMaterial({ map: glowTex, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }); mats.push(m2); return m2; };
  const halo = new THREE.Sprite(mk(0x9be7ff, .8)); halo.scale.set(9, 9, 1); g.add(halo);
  const trail = []; for (let i = 0; i < 10; i++) { const sp = new THREE.Sprite(mk(i % 2 ? 0xffd34a : 0x6ad8ff, 0)); g.add(sp); sp.visible = false; trail.push(sp); }
  g.visible = false; parent.add(g);
  let run = null, spin = 0;
  const api = {
    group: g,
    // vuela en línea recta de A a B durante `dur` segundos (posiciones en el mismo sistema que `parent`), dando vueltas; `scale` multiplica el tamaño
    fly(A, B, dur, scale) { run = { A: A.clone(), B: B.clone(), dur, t: 0, scale: scale || 4, ph: Math.random() * 6 }; g.visible = true; g.scale.setScalar(run.scale); halo.scale.set(9, 9, 1).multiplyScalar(1); },
    update(dt) {
      if (!run) return; run.t += dt; const k = run.t / run.dur;
      if (k >= 1) { g.visible = false; run = null; return; }
      const e = k * k * (3 - 2 * k) * .35 + k * .65; g.position.lerpVectors(run.A, run.B, e);
      spin += dt; body.rotation.set(Math.sin(spin * .9 + run.ph) * .45, spin * 1.35, Math.sin(spin * .7) * .3);
      halo.material.opacity = .55 + .3 * Math.sin(spin * 9); const sc = 9 * (1 + .12 * Math.sin(spin * 7)); halo.scale.set(sc, sc, 1);
      const dir = new V3().subVectors(run.B, run.A).normalize();
      trail.forEach((sp, i) => { const u = (i + 1) / trail.length; sp.visible = true; sp.position.copy(dir).multiplyScalar(-u * 6.5 * (1 + run.scale * .2)); sp.position.x += Math.sin(spin * 5 + i) * .25; sp.material.opacity = (1 - u) * .55 * Math.min(1, run.t * 3); const s2 = (1 - u * .7) * 5; sp.scale.set(s2, s2, 1); });
    },
    active: () => !!run,
    dispose() { parent.remove(g); mats.forEach(m2 => m2.dispose()); geos.forEach(x => x.dispose()); tex.dispose(); glowTex.dispose(); },
  };
  return api;
};

/* ===== personajes/redbird/Skills/Code/Ojo del Cosmos/mundo-cosmos.js ===== */
/* "Ojo del Cosmos" · lo que le pasa al MUNDO (lo ven todos los jugadores, no solo Redbird):
     - el cielo se vuelve rojo (G.apoc, lo lee el clima en game.js) y vuelve poco a poco a la normalidad;
     - toda la partida tiembla mientras el cosmos responde;
     - caen escombros y meteoritos ardiendo alrededor de la cámara (polvo, brasas, grietas y ondas al chocar);
     - el rayo reacciona al agua: sobre el mar levanta una franja de espuma, géiseres, vapor y ondas.
   Uso desde rbCosmos.js:  const M = rbCosmosMundo();  M.setApoc(1);  M.update(dt, { center, rain, quake });
                           M.water(origen, direccion, largo, ancho, potenciado, dt);  M.hideFoam();  M.dispose(); */
const rbCosmosMundo = function () {
  const Q = rbCalidad();
  const g = new THREE.Group(), mats = [], geos = [], rocks = []; scene.add(g);
  const boxG = new THREE.BoxGeometry(1, 1, 1); geos.push(boxG);
  const rockMats = [0x5e5046, 0x7a6a5c, 0x463b34].map(c => { const m = new THREE.MeshLambertMaterial({ color: c }); mats.push(m); return m; });
  const hotMat = new THREE.MeshBasicMaterial({ color: 0xff7a2a, fog: false }); mats.push(hotMat);
  const wet = (x, z) => z > SHORE(x) + .2 && z < 290 && Math.abs(x) < 190;   // ¿es mar?
  let apoc = 0, apocT = 0, acc = 0, hornT = 0, geyT = 0, sndT = 0, foam = null, MAX = Q.n(64, 12);

  // ---- escombros
  const spawn = (c) => {
    if (rocks.length >= MAX) return;
    const a = rand(0, TAU), r = rand(4, 38), hot = Math.random() < .45, sc = rand(.5, 1.7);
    const m = new THREE.Mesh(boxG, hot ? hotMat : rockMats[Math.floor(Math.random() * 3)]);
    m.position.set(c.x + Math.cos(a) * r, c.y + rand(38, 64), c.z + Math.sin(a) * r); m.scale.set(sc, sc * rand(.6, 1.2), sc * rand(.7, 1.1));
    m.rotation.set(rand(0, TAU), rand(0, TAU), rand(0, TAU)); g.add(m);
    rocks.push({ m, v: new V3(rand(-6, 6), -rand(26, 44), rand(-6, 6)), spin: new V3(rand(-4, 4), rand(-4, 4), rand(-4, 4)), hot, sc, big: sc > .95 });
  };
  const impact = (r) => {
    const p = r.m.position, w = wet(p.x, p.z), y = w ? SEA_Y + .05 : groundAt(p.x, p.z, p.y), P = new V3(p.x, y, p.z), d = camera.position.distanceTo(P), near = clamp(1 - d / 34, 0, 1);
    if (w) { burst(P, 16, '#dff4ff', 9, .26, .8, 1.3, 7); ringAt(P, '#ffffff', 2.6 + r.sc * 2, .55); }
    else {
      burst(new V3(P.x, P.y + .2, P.z), r.big ? 22 : 12, '#7a6a52', 8, .24, .7, 1.1, 5);
      if (r.hot) { burst(P, 14, '#ff9a3a', 9, .14, .5, .8, 4); ringAt(P, '#ff7a1a', 2 + r.sc * 2, .45); }
      if (r.big && Math.random() < .5) crackDecal(P, rand(1.2, 2.4));
    }
    if (near > 0) { G.shake = Math.max(G.shake, (r.big ? .3 : .12) * near); if (sndT <= 0 && Math.random() < .6) { sfx(r.big ? 'heavy' : 'hit', P, .4); sndT = .12; } }
    g.remove(r.m);
  };

  return {
    setApoc(v) { apocT = v; },
    // o = { center: V3 (alrededor de qué caen), rain: escombros por segundo, quake: temblor general (0..1) }
    update(dt, o) {
      o = o || {}; apoc += (apocT - apoc) * (1 - Math.exp(-dt * 1.4)); G.apoc = apoc; sndT -= dt;
      if (o.quake) G.shake = Math.max(G.shake, o.quake * (.8 + .2 * Math.sin(performance.now() * .02)));
      if (o.rain && o.center) { acc += o.rain * Q.q * dt; while (acc >= 1) { acc -= 1; spawn(o.center); } }
      for (let i = rocks.length - 1; i >= 0; i--) {
        const r = rocks[i], p = r.m.position; p.addScaledVector(r.v, dt); r.m.rotation.x += r.spin.x * dt; r.m.rotation.y += r.spin.y * dt; r.m.rotation.z += r.spin.z * dt;
        if (r.hot) emit(p.x, p.y, p.z, rand(-1, 1), rand(0, 1.5), rand(-1, 1), Math.random() < .5 ? '#ff8a3a' : '#ffd27a', .14, .4, 0, 0);
        const gy = wet(p.x, p.z) ? SEA_Y : groundAt(p.x, p.z, p.y);
        if (p.y <= gy + r.sc * .5) { impact(r); rocks.splice(i, 1); }
      }
    },
    // el rayo sobre el agua: franja de espuma que cubre el tramo del rayo que pasa por el mar, géiseres, vapor y ondas
    water(org, F2, len, w, powered, dt) {
      let d0 = -1, d1 = -1;
      for (let d = 0; d <= len; d += 2) { const x = org.x + F2.x * d, z = org.z + F2.z * d; if (wet(x, z)) { if (d0 < 0) d0 = d; d1 = d; } }
      if (d0 < 0) { if (foam) foam.visible = false; return; }
      if (!foam) { const m = glowMat('#cfeeff', .5); mats.push(m); m.side = THREE.DoubleSide; const pg = new THREE.PlaneGeometry(1, 1); geos.push(pg); foam = new THREE.Mesh(pg, m); foam.rotation.order = 'YXZ'; g.add(foam); }
      const L = d1 - d0 + 2, mid = d0 + L / 2, pulse = 1 + Math.sin(performance.now() * .02) * .1;
      foam.visible = true; foam.position.set(org.x + F2.x * mid, SEA_Y + .07, org.z + F2.z * mid); foam.rotation.set(-Math.PI / 2, Math.atan2(F2.x, F2.z), 0); foam.scale.set(w * 1.7 * pulse, L, 1); foam.material.opacity = .42 + Math.sin(performance.now() * .015) * .1;
      geyT -= dt;
      if (geyT <= 0) {
        geyT = (powered ? .07 : .12) / Math.max(.35, Q.q);
        for (let k = 0; k < (powered ? 3 : 2); k++) {
          const dd = rand(d0, d1), lat = rand(-w * .7, w * .7), x = org.x + F2.x * dd + F2.z * lat, z = org.z + F2.z * dd - F2.x * lat; if (!wet(x, z)) continue;
          const P = new V3(x, SEA_Y + .08, z);
          burst(P, powered ? 18 : 10, '#dff4ff', powered ? 11 : 8, .26, .9, 1.4, 8);
          for (let i = 0; i < 3; i++) emit(x + rand(-.5, .5), SEA_Y + .2, z + rand(-.5, .5), rand(-1, 1), rand(5, 12), rand(-1, 1), '#ffffff', .42, 1.1, -.4, 0);   // vapor
          if (Math.random() < (powered ? .5 : .32)) {   // columna de agua que sube y cae
            const h = rand(7, powered ? 18 : 12), rr = rand(.7, 1.5), cm = new THREE.Mesh(new THREE.CylinderGeometry(rr * .7, rr, 1, 12, 1, true), glowMat('#e8f8ff', .55)); cm.position.set(x, SEA_Y, z);
            addFx(cm, .7, (m, kk) => { const up = Math.sin(Math.min(1, kk * 1.25) * Math.PI * .5); m.scale.set(1 + kk * .8, h * up, 1 + kk * .8); m.position.y = SEA_Y + h * up / 2; m.material.opacity = (1 - kk) * .6; });
            ringAt(P, '#ffffff', 4 + Math.random() * 3, .6);
          }
        }
        if (sndT <= 0 && Math.random() < .5) { sfx('whoosh', new V3(org.x + F2.x * mid, SEA_Y, org.z + F2.z * mid), .5); sndT = .35; }
      }
    },
    hideFoam() { if (foam) foam.visible = false; },
    dispose() {
      scene.remove(g); mats.forEach(m => m.dispose()); geos.forEach(x => x.dispose());
      let lt = performance.now(); const back = (now) => { now = now || performance.now(); const dt = Math.min(.25, (now - lt) / 1000); lt = now; G.apoc = (G.apoc || 0) * Math.pow(.965, dt * 60); if (G.apoc > .01) requestAnimationFrame(back); else G.apoc = 0; }; back();   // el cielo rojo se apaga poco a poco
    },
  };
};

/* ===== personajes/redbird/Skills/Code/Ojo del Cosmos/rbCosmos.js ===== */
/* Habilidad: Ojo del Cosmos  ·  personaje: redbird  ·  movimiento: rbCosmos   (habilidad 4 del despertar)
   Escena 1: cámara fija a ras del suelo, no se ve nada. Escena 2: la MISMA cámara; entran los pies de Redbird caminando de lado.
   Luego la cámara sube a su cara, él se desploma de rodillas y grita, y dispara un rayo muy ancho (cámara libre).
   Si el rayo mata a "need" rivales o más, la escena sigue: plano lateral del rayo más fuerte -> el espacio: se rompe un trozo
   de la Tierra por donde sale el rayo -> la cámara se lanza al planeta, atraviesa nubes y pájaros y baja sola hasta Redbird.
   Los números (daño, rivales necesarios) están en personaje.js. El espacio está en espacio-cosmos.js y el descenso en descenso-cosmos.js. */
CF.mover('rbCosmos', function (f, o) {
  const NEED_BASE = o.need || 2, me = !!f.isPlayer && !f.remote, isP = me && !CFG_CINE.off, BEAM_DMG = o.dmg || 8.5, LEN = 160;
  const foes = enemiesOf(f).filter(g => g.alive);
  if (!foes.length) return false;
  const NEED = Math.min(NEED_BASE, foes.length);

  // ---- dirección del rayo: la que más rivales tiene dentro (o el más cercano)
  let best = foes[0], bs = -1e9;
  for (const g of foes) {
    const F0 = fwd(yawTo(f, g)); let n = 0;
    for (const h of foes) { const c = chestOf(h), dx = c.x - f.pos.x, dz = c.z - f.pos.z; if (dx * F0.x + dz * F0.z > 0 && Math.abs(dx * F0.z - dz * F0.x) < 5) n++; }
    const sc = n * 100 - dist2d(f, g); if (sc > bs) { bs = sc; best = g; }
  }
  const Y = me ? cam.yaw : f.remote ? f.yaw : yawTo(f, best), F = fwd(Y), Rr = rightOf(Y);   // el jugador dispara hacia donde apunta; los bots, hacia donde hay más rivales
  // posición donde se queda Redbird (E), cámara baja delante de él (C0) y punto por donde entra caminando (S0, a la izquierda de la cámara)
  const R0 = f.pos.clone();
  for (let i = 0; i < 12 && Math.hypot(R0.x + F.x * 2, R0.z + F.z * 2) > ARENA - 2; i++) R0.addScaledVector(F, -.5);
  const gy = R0.y, E = R0.clone().addScaledVector(F, 2), C0 = E.clone().addScaledVector(F, 3.6), S0 = E.clone().addScaledVector(Rr, 5.2);

  // ---- tiempos (segundos desde que empieza la habilidad)
  const T_SHOW = .8, T_WALK_END = 3.6, T_TURN = .5, T_CAM_UP = 3.8, T_FACE = 5.0, T_COLLAPSE = 5.6, T_KNEEL = 6.4, T_FIRE = 7.6;
  const BEAM_EVAL = 2.5, POWER_DUR = 2.7, SPACE_DUR = 6.4, DESC_DUR = 3.4;

  // ---- poses estilo cartoon/anime: anticipación (se encoge), caída exagerada con rebote, grito con brazos abiertos y temblor
  const PRE = { by: -3, ix: .3, tx: .35, hx: .35, llx: .35, lrx: .35, alx: -.5, arx: -.5, alz: .3, arz: -.3 };
  const DROP = { by: -11.5, ix: .05, tx: .1, hx: .1, llx: 1.25, lrx: 1.25, llz: .2, lrz: -.2, alx: -.1, arx: -.1, alz: .5, arz: -.5 };
  const KNEEL_A = { by: -8, ix: .1, tx: .15, hx: -.05, llx: .95, lrx: .95, llz: .1, lrz: -.1, alx: -.3, arx: -.3, alz: .4, arz: -.4 };
  const SCR_A = { by: -10.5, ix: -.08, tx: -.45, hx: -1.15, llx: 1.3, lrx: 1.3, llz: .18, lrz: -.18, alx: -.15, arx: -.15, alz: .85, arz: -.85 };
  const SCR_B = Object.assign({}, SCR_A, { tx: -.38, hx: -1.05, alz: .95, arz: -.95, by: -10.2 });
  const FIRE_A = Object.assign({}, SCR_A, { tx: -.55, hx: -1.25, alz: 1, arz: -1, alx: -.35, arx: -.35, ix: -.12 });
  const FIRE_B = Object.assign({}, FIRE_A, { tx: -.5, hx: -1.15, alz: 1.1, arz: -1.1, by: -10.1 });
  const POW_A = Object.assign({}, FIRE_A, { tx: -.65, hx: -1.3, alz: 1.3, arz: -1.3, alx: -.6, arx: -.6, by: -11 });
  const POW_B = Object.assign({}, POW_A, { tx: -.6, hx: -1.2, alz: 1.45, arz: -1.45 });
  const eyes = () => front(f, .35, 1.72 - 10.5 * PX);

  // ---- estado
  const did = {}; let fireT = 0, k0 = 0, success = false, beamG = null, space = null, spaceT0 = 0, desc = null, descT0 = 0, graded = false, acc = 0, powered = false, finished = false;
  let mundo = null, camFar0 = null, bloomKick = 0, cameos = null, alive0 = [], skyBeam = null, A = null, mine = null, tension = null, rumble = null, beamHum = null, beamHum2 = null, ambience = null; const nextAt = {};
  const tremble = (a, t, A1, A2, per) => { const ph = Math.floor(t / per) % 2; if (a._ph !== ph) { a._ph = ph; a.anim = [[t + .04, ph ? A1 : A2, 700]]; } };
  const ease = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3), ease2 = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, lerpV = (a, b, k) => a.clone().lerp(b, clamp(k, 0, 1));

  // ---- velo de nubes (para esconder el corte entre escenas)
  let fx = document.getElementById('cosmosfx');
  if (!fx) {
    fx = document.createElement('div'); fx.id = 'cosmosfx'; fx.style.cssText = 'position:fixed;inset:0;z-index:55;pointer-events:none;opacity:0;background-size:cover;background-position:center;';
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512; const c = cv.getContext('2d');
    for (let i = 0; i < 90; i++) { const x = rand(0, 512), y = rand(0, 512), r = rand(40, 130), gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    fx.style.backgroundImage = 'url(' + cv.toDataURL() + ')'; fx.style.backgroundColor = 'rgba(190,220,255,0)'; document.body.appendChild(fx);
  }
  const setFx = (clouds, white, sc) => { fx.style.opacity = clouds; fx.style.transform = 'scale(' + sc + ')'; fx.style.backgroundColor = 'rgba(' + Math.round(190 + 65 * white) + ',' + Math.round(220 + 35 * white) + ',255,' + white + ')'; };
  const fadeFx = (from) => { let k = 0, lt = performance.now(); const back = (now) => { k += .04 * Math.min(15, (now - lt) / (1000 / 60)); lt = now; setFx(clamp(from - k, 0, 1), clamp(from - k * 1.3, 0, 1), 2.6 + k * 1.2); if (k < from) requestAnimationFrame(back); else setFx(0, 0, 1); }; setFx(from, from, 2.6); requestAnimationFrame(back); };

  // ---- barras de cine animadas: entran al empezar, cambian de grosor con cada plano y salen al terminar
  const bars = document.querySelectorAll('#lb i'); let barT = 0, barC = 0;
  const setBars = (vh) => { barT = vh; };   // grosor al que tienden las barras (en vh)
  const stepBars = (dt) => {   // se acercan al objetivo con una curva suave (sin escalones) a cada cuadro
    barC += (barT - barC) * (1 - Math.exp(-Math.min(dt, .1) * 5.2));
    bars.forEach(b => { b.style.transition = 'none'; b.style.height = barC.toFixed(2) + 'vh'; });
  };
  const barsOut = () => { bars.forEach(b => { b.style.transition = 'height .9s cubic-bezier(.4,0,.2,1)'; b.style.height = '0vh'; }); setTimeout(() => bars.forEach(b => { b.style.transition = ''; b.style.height = ''; }), 1000); };

  // ---- rayo del mundo (se crea al disparar)
  const makeBeam = () => {
    beamG = new THREE.Group();
    const outer = new THREE.Mesh(new THREE.BoxGeometry(1, 1, LEN), glowMat('#ff2d55', .55)), core = new THREE.Mesh(new THREE.BoxGeometry(1, 1, LEN), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    outer.position.z = core.position.z = LEN / 2; beamG.add(outer, core); scene.add(beamG);
  };
  const killSky = () => { if (skyBeam) { scene.remove(skyBeam); skyBeam.children.forEach(m => { m.geometry.dispose(); m.material.dispose(); }); skyBeam = null; } };
  const killBeam = () => { if (mundo) mundo.hideFoam(); if (beamG) { scene.remove(beamG); beamG.children.forEach(m => { m.geometry.dispose(); m.material.dispose(); }); beamG = null; } };

  // ---- efecto de cine: desenfoque (de zoom y de bordes), viñeta, grano y menos color; solo mientras dura la escena
  let cos = null, bloom0 = null, fxPulse = 0;
  const fxT = { blur: 0, edge: .25, vig: .28, desat: .05, grade: .25 }, fxC = { blur: 0, edge: 0, vig: 0, desat: 0, grade: 0 };
  const QL = rbCalidad();   // graficos del jugador: en 'Minima' o peor (o sin post-proceso) no se usa el pase de cine, solo barras y vineta CSS
  if (composer && THREE.ShaderPass && QL.level < 3 && QL.post) {
    try {
      cos = new THREE.ShaderPass({
        uniforms: { tDiffuse: { value: null }, amt: { value: 0 }, edge: { value: 0 }, vig: { value: 0 }, grain: { value: .04 }, desat: { value: 0 }, grade: { value: 0 }, time: { value: 0 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform sampler2D tDiffuse; uniform float amt, edge, vig, grain, desat, grade, time; varying vec2 vUv;
          float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
          void main(){
            vec2 d = vUv - .5; float r = length(d), b = amt + edge * smoothstep(.22, .85, r);
            vec3 c = vec3(0.);
            for (int i = 0; i < 9; i++) { float k = float(i) / 8.; c += texture2D(tDiffuse, vUv - d * b * k * .16).rgb; }
            c /= 9.;
            float l = dot(c, vec3(.299, .587, .114)); c = mix(c, vec3(l), desat);
            c = mix(c * mix(vec3(1.), vec3(.86, 1., 1.2), grade), c * mix(vec3(1.), vec3(1.14, 1., .86), grade), smoothstep(.25, .8, l));
            c *= 1. - smoothstep(.3, .95, r) * vig;
            c += (h(vUv * 800. + time) - .5) * grain;
            gl_FragColor = vec4(c, 1.);
          }`,
      });
      composer.addPass(cos);
    } catch (e) { cos = null; }
  }
  const fxTo = (blur, edge, vig, desat, grade) => { fxT.blur = blur; fxT.edge = edge; fxT.vig = vig; fxT.desat = desat; fxT.grade = grade == null ? .25 : grade; };
  const applyFx = (dt) => {
    const k = Math.min(1, dt * 7);
    for (const n in fxT) fxC[n] += (fxT[n] - fxC[n]) * k;
    if (cos) { const u = cos.uniforms; u.amt.value = fxC.blur + fxPulse * 1.1; u.edge.value = fxC.edge; u.vig.value = fxC.vig; u.desat.value = fxC.desat; u.grade.value = fxC.grade; u.time.value = (performance.now() % 100000) / 1000; }
  };
  // brillo naranja al entrar en la atmósfera
  let glow = document.getElementById('cosmosglow');
  if (!glow) { glow = document.createElement('div'); glow.id = 'cosmosglow'; glow.style.cssText = 'position:fixed;inset:0;z-index:54;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center, rgba(255,210,150,0) 25%, rgba(255,140,60,.55) 62%, rgba(255,70,20,.9) 100%);'; document.body.appendChild(glow); }

  // ---- cámara: pulso de cámara en mano, mezcla suave entre planos (con desenfoque de barrido) y temblor
  let lastShot = null, blend = null;
  const setCam = (pos, look, fov, roll, shot, bd, hand) => {
    hand = hand == null ? 1 : hand;
    const tn = performance.now() / 1000;
    if (shot !== lastShot) {
      blend = (lastShot !== null && bd) ? { t0: tn, dur: bd, p: camera.position.clone(), q: camera.quaternion.clone(), fov: camera.fov } : null;
      lastShot = shot;
    }
    camera.position.copy(pos); camera.up.set(0, 1, 0); camera.lookAt(look); if (roll) camera.rotateZ(roll);
    camera.rotateX((Math.sin(tn * 1.3) * .0045 + Math.sin(tn * 3.1) * .0018) * hand); camera.rotateY((Math.sin(tn * 1.7 + 1) * .0045 + Math.sin(tn * 2.9) * .0016) * hand); camera.rotateZ(Math.sin(tn * .9 + 2) * .003 * hand);
    camera.position.x += Math.sin(tn * 1.9) * .012 * hand; camera.position.y += Math.sin(tn * 2.3 + 1) * .012 * hand;
    if (G.shake > 0) { const sh = G.shake * .2; camera.position.x += rand(-sh, sh); camera.position.y += rand(-sh, sh); G.shake = Math.max(0, G.shake - .016 * 2.2); }
    let fv = fov; fxPulse = 0;
    if (blend) {
      const k = ease((tn - blend.t0) / blend.dur);
      camera.position.lerpVectors(blend.p, camera.position, k); camera.quaternion.copy(blend.q.clone().slerp(camera.quaternion, k)); fv = blend.fov + (fov - blend.fov) * k;
      fxPulse = (1 - k) * (1 - k); if (k >= 1) blend = null;
    }
    cam.fov = fv; camera.fov = fv; camera.updateProjectionMatrix();
  };
  // pose que tendría la cámara normal del juego (para que el descenso termine justo ahí y se quede sola)
  const normalPose = () => {
    const saved = G.camScript; G.camScript = null;
    try { updateCamera(.016); } catch (e) { }
    G.camScript = saved;
    return { pos: camera.position.clone(), quat: camera.quaternion.clone(), fov: camera.fov };
  };

  const cleanup = () => {
    if (finished) return; finished = true;
    killBeam(); if (mundo) { try { mundo.dispose(); } catch (e) { } mundo = null; } if (space) { try { space.dispose(); } catch (e) { } space = null; } if (desc) { try { desc.dispose(); } catch (e) { } desc = null; }
    if (graded) { cineGrade(false); graded = false; }
    rbCosmosSnd.stopAll(); setFx(0, 0, 1); glow.style.opacity = 0; if (isP) barsOut(); document.body.classList.remove('cine'); killSky();
    if (cos && composer) { const i = composer.passes.indexOf(cos); if (i >= 0) composer.passes.splice(i, 1); cos = null; }
    if (bloom0 != null && bloomPass) bloomPass.strength = bloom0;
    if (camFar0 != null) { camera.far = camFar0; camera.updateProjectionMatrix(); camFar0 = null; }
    f.cineHide = false; f.iframes = Math.min(f.iframes, .6);
    if (mine && G.camScript === mine) G.camScript = null;
  };

  const camFn = (dt) => {
    if (finished || f.action !== A) { cleanup(); return false; }
    const t = A.t, gl = gy + .16; glow.style.opacity = 0;
    let bv = 15;
    if (t < T_CAM_UP) bv = 15; else if (t < T_FACE) bv = 14; else if (t < T_COLLAPSE) bv = 18; else if (t < T_KNEEL) bv = 11; else if (t < T_FIRE) bv = 13;
    else if (!powered && !space && !desc) bv = 9; else if (powered && !space && !desc) bv = 12;
    else if (space) { const sp = t - spaceT0; bv = sp < 2.2 ? 14 : sp < 4 ? 17 : sp < 5.2 ? 12 : 8; } else if (desc) bv = 5 * (1 - clamp((t - descT0) / DESC_DUR, 0, 1));
    setBars(bv);
    if (t < T_CAM_UP) {   // escenas 1 y 2: cámara fija a ras del suelo (la misma): primero no se ve nada, luego entran los pies
      fxTo(0, .3, .32, .05); setCam(new V3(C0.x, gl, C0.z), new V3(E.x, gy + .13, E.z), 18, 0, 'low', 0, .5);
    } else if (t < T_FACE) {   // sube hacia la cara
      const k = ease((t - T_CAM_UP) / (T_FACE - T_CAM_UP)), face = new V3(E.x + F.x * 2.7 + Rr.x * .35, gy + 1.62, E.z + F.z * 2.7 + Rr.z * .35);
      fxTo(0, .35, .34, .05); setCam(lerpV(new V3(C0.x, gl, C0.z), face, k), lerpV(new V3(E.x, gy + .13, E.z), new V3(E.x, gy + 1.6, E.z), k), 18 + 10 * k, -.05 * k, 'rise', 0, .9);
    } else if (t < T_COLLAPSE) {   // primer plano de la cara, cada vez más tenso
      const k = (t - T_FACE) / (T_COLLAPSE - T_FACE), face = new V3(E.x + F.x * (2.7 - k * .5) + Rr.x * .35, gy + 1.62, E.z + F.z * (2.7 - k * .5) + Rr.z * .35);
      G.shake = Math.max(G.shake, .03 + k * .12); fxTo(k * .25, .45, .4, .05); setCam(face, new V3(E.x, gy + 1.6, E.z), 28 - 4 * k, -.05, 'rise', 0, 1.2 + k);
    } else if (t < T_KNEEL) {   // se desploma: la cámara se aleja y baja
      const k = ease((t - T_COLLAPSE) / (T_KNEEL - T_COLLAPSE)), from = new V3(E.x + F.x * 2.2 + Rr.x * .35, gy + 1.62, E.z + F.z * 2.2 + Rr.z * .35), to = new V3(E.x + F.x * 4.2 + Rr.x, gy + .55, E.z + F.z * 4.2 + Rr.z);
      fxTo((1 - k) * .5, .4, .36, .05); setCam(lerpV(from, to, k), new V3(E.x, gy + 1.6 - .6 * k, E.z), 26 + 22 * k, .06 * k, 'rise', 0, 2);
    } else if (t < T_FIRE) {   // de rodillas, cargando
      const k = (t - T_KNEEL) / (T_FIRE - T_KNEEL);
      G.shake = Math.max(G.shake, .05 + k * .2); fxTo(0, .35, .34, .05);
      setCam(new V3(E.x + F.x * (4.2 - k) + Rr.x * (1 - .35 * k), gy + .55 - .1 * k, E.z + F.z * (4.2 - k) + Rr.z * (1 - .35 * k)), new V3(E.x, gy + .95, E.z), 48 - 8 * k, .06, 'rise', 0, 1.6 + k);
    } else if (!powered && !space && !desc) {   // cámara libre: solo se ve el rayo
      const s = t - fireT; fxTo(0, .3, .3, .02);
      setCam(new V3(E.x - F.x * (6.5 + s * .5) + Rr.x * 1.8, gy + 2.3 + s * .25, E.z - F.z * (6.5 + s * .5) + Rr.z * 1.8), new V3(E.x + F.x * (18 + s * 2), gy + 1.3, E.z + F.z * (18 + s * 2)), 64 + Math.sin(s * .1) * 2, .04, 'free', .55, 2);
      G.shake = Math.max(G.shake, .22);
    } else if (powered && !space && !desc) {   // costado izquierdo de Redbird: el rayo se hace más fuerte
      const s = t - (fireT + BEAM_EVAL), k = clamp(s / POWER_DUR, 0, 1); fxTo(0, .35, .32, .03);
      setCam(new V3(E.x - Rr.x * (6.2 - k * .8) - F.x * (3.2 - k * 1.2), gy + 3 + k * .3, E.z - Rr.z * (6.2 - k * .8) - F.z * (3.2 - k * 1.2)), new V3(E.x + F.x * (2.2 + k * 2), gy + 1.1, E.z + F.z * (2.2 + k * 2)), 52 - 6 * k, -.05 * k, 'power', .6, 1.8);
      G.shake = Math.max(G.shake, .25 + k * .25);
    } else if (space) {   // espacio: oscuro y apagado; se rompe un trozo de la Tierra y la cámara se lanza al planeta
      const s = t - spaceT0, O = space.origin, d = space.dir, R = space.radius;
      space.update(s, dt, camera.position);
      if (space.maquinaCue() !== (did.maqCue || 0)) { did.maqCue = space.maquinaCue(); rbCosmosSnd.whoosh(.9, 1500, 220, .5); sfx('tp', f.pos, .6); }   // pasa la Maquina del Tiempo
      bloomKick *= Math.exp(-dt * 2.2); if (bloomPass && bloom0 != null) bloomPass.strength = bloom0 * 2.4 + bloomKick;
      if (s < 2.2) {
        const a = .5 + s * .12, dist = 170 - s * 22, e = ease(s / 2.2); fxTo(.0, .55, .45, .22, .85); G.shake = Math.max(G.shake, .02 + e * .08);
        setCam(new V3(O.x + Math.cos(a) * dist, O.y + 28 - e * 10, O.z + Math.sin(a) * dist), O, 42 - e * 4, 0, 'sp1', 0, 1.1);
      } else if (s < 4) {   // corte anime: el rayo sale del agujero
        if (!did.boom) { did.boom = true; impactFrame('#ffffff', .14); screenFlash(1); G.shake = 1.6; sfx('boom', f.pos); sfx('beam', f.pos); G.linesI = 1; rbCosmosSnd.planetBoom(); bloomKick = 1.4; if (beamHum) beamHum.set(1, 70, .05); }
        const k = (s - 2.2) / 1.8, hole = new V3(O.x + d.x * R, O.y + d.y * R, O.z + d.z * R);
        fxTo(Math.max(0, 1 - (s - 2.2) * 1.6), .5, .42, .15, .85);
        setCam(new V3(hole.x - 55 + k * 12, hole.y - 8, hole.z + 62 - k * 8), new V3(hole.x + d.x * 22, hole.y + d.y * 22, hole.z + d.z * 22), 62 - k * 6, .12 - k * .1, 'sp2', 0, 2.2);
        G.shake = Math.max(G.shake, .7 * (1 - k));
      } else if (s < 5.2) {   // plano abierto: el planeta con su agujero y los pedazos
        const k = (s - 4) / 1.2; fxTo(0, .6, .45, .22, .85); G.shake = Math.max(G.shake, .08);
        setCam(new V3(O.x + 215 - k * 30, O.y + 55 - k * 15, O.z + 115), new V3(O.x + d.x * 20, O.y + d.y * 20, O.z + d.z * 20), 50 + k * 4, 0, 'sp3', .5, 1.2);
      } else {   // la cámara se lanza al planeta a toda velocidad y entra en la atmósfera
        const k = clamp((s - 5.2) / (SPACE_DUR - 5.2), 0, 1), e = k * k * k, from = new V3(O.x + 185, O.y + 40, O.z + 115);
        const side = new V3(d.z, 0, -d.x).normalize(), tgt = new V3(O.x + side.x * R * 1.04, O.y + 8, O.z + side.z * R * 1.04);
        fxTo(.2 + k * 1.5, .6, .35, .2 * (1 - k), .85 - .5 * k); G.shake = Math.max(G.shake, .1 + k * .6);
        setCam(lerpV(from, tgt, e), O, 54 + 36 * e, k * .4, 'sp4', .5, 1.5);
        G.linesI = 1; const cl = clamp((k - .55) / .45, 0, 1); setFx(cl, clamp((k - .85) / .15, 0, 1), 1 + cl * 1.4); glow.style.opacity = clamp((k - .35) / .45, 0, 1) * (1 - clamp((k - .85) / .15, 0, 1)) * .9;
      }
    } else if (desc) {   // descenso: nubes y pájaros pasando a toda velocidad hasta quedar en la cámara normal
      const u = clamp((t - descT0) / DESC_DUR, 0, 1), P = f.pos, np = normalPose();
      desc.update(dt); G.linesI = 1; fxTo((1 - u) * .8, .3 * (1 - u) + .12, .3, 0, .35); G.shake = Math.max(G.shake, .35 * (1 - u));
      const start = new V3(P.x + 22, P.y + 235, P.z - 28), e = ease2(u) * .35 + u * u * .65;
      const pos = lerpV(start, np.pos, e), tn = performance.now() / 1000, hand = (1 - u) * 1.6;
      if (!cameos) {   // dos visitantes: Sekza siempre (se ve bien) y un avión (o, muy rara vez, un platillo)
        const other = Math.random() < .12 ? 'ufo' : 'jet', sekFirst = Math.random() < .5;
        cameos = [{ u: .14 + Math.random() * .08, kind: sekFirst ? 'sekza' : other, side: Math.random() < .5 ? 1 : -1, done: false }, { u: .34 + Math.random() * .1, kind: sekFirst ? other : 'sekza', side: Math.random() < .5 ? 1 : -1, done: false }];
      }
      for (const c9 of cameos) if (!c9.done && u >= c9.u) {
        c9.done = true; desc.spawn(c9.kind, pos, new V3(P.x, P.y + 1.3, P.z), c9.side);
        if (c9.kind === 'jet') rbCosmosSnd.jet(); else if (c9.kind === 'ufo') rbCosmosSnd.ufo(); else playHtmlEffect(charSoundRel('sekza', 'vuelo_1'), .7, 'voices');
      }
      camera.position.copy(pos); camera.up.set(0, 1, 0); camera.lookAt(P.x, P.y + 1.3, P.z); camera.rotateZ((1 - u) * (1 - u) * .25);
      camera.rotateX(Math.sin(tn * 1.3) * .0045 * hand); camera.rotateY(Math.sin(tn * 1.7 + 1) * .0045 * hand);
      const w = ease2(clamp((u - .55) / .45, 0, 1)); if (w > 0) camera.quaternion.slerp(np.quat, w);
      lastShot = 'desc'; blend = null;
      const fov = 80 + (np.fov - 80) * ease2(u); cam.fov = fov; camera.fov = fov; camera.updateProjectionMatrix();
    }
    stepBars(dt); applyFx(dt);
    return true;
  };

  startAction(f, {
    name: 'rbCosmos', dur: 200, noControl: true, speedMul: 0, lockYaw: true, armor: true, eyes: true, bbClip: isP ? 'caminar' : 'idle',
    start: (a) => {
      A = a; f.yaw = Y; f.iframes = Math.max(f.iframes, 60); f.vel.set(0, 0, 0);
      if (isP) {
        f.cineHide = true; if (!f.remote) f.pos.set(S0.x, S0.y, S0.z);
        document.body.classList.add('cine'); bars.forEach(b => { b.style.transition = 'none'; b.style.height = '0vh'; }); barC = 0; setBars(15);
        mine = { fn: camFn, cleanup }; G.camScript = mine;
      }
      popText(chestOf(f), '¡OJO DEL COSMOS!', '#ff2d55', 26); sfx('ult', f.pos);
      if (me) { tension = rbCosmosSnd.hum('sine', 52, .4); if (tension) tension.set(.25, 52, .5); rumble = rbCosmosSnd.loopNoise('lowpass', 90, .7, .5); if (rumble) rumble.set(.2, 90, .6); }
    },
    tick: (a, t, dt) => {
      // nada ni nadie puede moverlo, aturdirlo ni agarrarlo durante la escena
      f.iframes = Math.max(f.iframes, 1); f.stun = 0; f.frozen = 0; f.ragdoll = 0; f.grabbed = false; f.cineLock = null; f.hurtT = 0; f.vel.x = f.vel.z = 0;
      const walking = t >= T_SHOW && t < T_WALK_END;
      if (!f.remote) {   // el jugador entra de lado (cámara baja); los demás ven cómo da dos pasos al frente
        if (isP && t < T_SHOW) f.pos.set(S0.x, S0.y, S0.z);
        else if (t < T_WALK_END) { const k = isP ? (t - T_SHOW) / (T_WALK_END - T_SHOW) : clamp((t - T_SHOW) / (T_WALK_END - T_SHOW), 0, 1), P0 = isP ? S0 : R0; if (isP || t >= T_SHOW) f.pos.set(P0.x + (E.x - P0.x) * k, P0.y, P0.z + (E.z - P0.z) * k); }
        else f.pos.set(E.x, E.y, E.z);
      }
      // ---- sonido de tensión que va subiendo hasta el disparo
      if (!did.fire) { const k = clamp(t / T_FIRE, 0, 1); if (tension) tension.set(.25 + .75 * k, 52 + 46 * k, .25); if (rumble) rumble.set(.2 + .8 * k, 90 + 160 * k, .3); }
      // ---- caminata (para todos: animación de caminar mientras avanza, quieto el resto)
      if (isP) f.cineHide = t < T_SHOW;
      if (walking && a.bbClip !== 'caminar') a.bbClip = 'caminar';
      if (t >= T_WALK_END && t < T_COLLAPSE && a.bbClip !== 'idle') a.bbClip = 'idle';
      if (t < T_SHOW && a.bbClip !== (isP ? 'caminar' : 'idle')) a.bbClip = isP ? 'caminar' : 'idle';
      if (me) {
        if (walking && t >= (nextAt.step || 0)) { rbCosmosSnd.step(); nextAt.step = t + .6; }
        if (t >= T_FACE && t < T_COLLAPSE && t >= (nextAt.heart || 0)) { rbCosmosSnd.heart(); nextAt.heart = t + .85 - .35 * (t - T_FACE) / (T_COLLAPSE - T_FACE); }
      }
      if (!did.fire) f.yaw = isP && t < T_WALK_END + T_TURN ? Y + (Math.PI / 2) * (1 - clamp((t - T_WALK_END) / T_TURN, 0, 1)) : Y;
      // ---- caída de rodillas: se encoge (anticipación), se desploma de golpe y rebota
      if (!did.collapse && t >= T_COLLAPSE) {
        did.collapse = true; a.bbClip = null; a.anim = [[t + .16, PRE, 700], [t + .38, DROP, 700], [t + .62, KNEEL_A, 700]]; f.cineHide = false;
        later(.2, () => {
          sfx('heavy', f.pos); if (me) rbCosmosSnd.thud(); ringAt(new V3(f.pos.x, f.pos.y + .1, f.pos.z), '#ff2d55', 4.5, .5); G.shake = Math.max(G.shake, me ? .9 : .35 * clamp(1 - camera.position.distanceTo(f.pos) / 30, 0, 1));
          burst(new V3(f.pos.x, f.pos.y + .2, f.pos.z), 28, '#6b5a3e', 9, .22, .6, 1, 4); if (isP) { impactFrame('#ffffff', .07); CAMFX.ca = Math.max(CAMFX.ca, .6); }
        });
      }
      if (!did.scream && t >= T_KNEEL) {
        did.scream = true; a.anim = [[t + .1, SCR_A, 700]]; popText(chestOf(f), '¡AAAAH!', '#ffffff', 30); if (isP) G.linesI = 1; javiSpeak(f, 'skill');
        if (me) { rbCosmosSnd.riser(T_FIRE - T_KNEEL, 160, 2600, .55); rbCosmosSnd.choir([130.8, 196, 261.6, 311.1], T_FIRE - T_KNEEL + .8, .55); }
      }
      if (t >= T_KNEEL + .3 && t < T_FIRE) {   // el visor se carga y todo el cuerpo tiembla
        tremble(a, t, SCR_A, SCR_B, .06);
        const k = (t - T_KNEEL) / (T_FIRE - T_KNEEL), org = eyes();
        for (let i = 0; i < 4; i++) { const an = rand(0, TAU), rr = 1 + k * 1.8; emit(org.x + Math.cos(an) * rr, org.y + rand(-.7, .7), org.z + Math.sin(an) * rr, -Math.cos(an) * 10, rand(-1, 1), -Math.sin(an) * 10, k > .6 ? '#ffffff' : '#ff2d55', .12 + k * .1, .22, 0, 0); }
        if (Math.floor(t * 4) !== Math.floor((t - dt) * 4)) ringAt(org, '#ff2d55', 2 + k * 2, .35, 'face', f.yaw);
        if (me && t >= (nextAt.crack || 0)) { rbCosmosSnd.crackle(); nextAt.crack = t + .08 + Math.random() * .12; }
      }
      // ---- disparo
      if (!did.fire && t >= T_FIRE) {
        did.fire = true; fireT = t; k0 = f.kills; alive0 = enemiesOf(f).filter(g => g.alive); a.anim = [[t + .1, FIRE_A, 700]]; makeBeam(); mundo = rbCosmosMundo();
        sfx('beam', f.pos); sfx('boom', f.pos); screenFlash(me ? .7 : .3); G.shake = Math.max(G.shake, me ? 1 : .4 * clamp(1 - camera.position.distanceTo(f.pos) / 40, 0, 1)); G.fovKick = Math.max(G.fovKick, isP ? 8 : 3);
        ringAt(eyes(), '#ffffff', 5, .45, 'face', f.yaw);
        if (me) { rbCosmosSnd.boom(1); rbCosmosSnd.sting(.7); } if (isP) { impactFrame('#ff2d55', .08); CAMFX.ca = 1; }
        if (tension) tension.set(0, 52, .2); if (rumble) rumble.set(.4, 70, .2);
        if (me) { beamHum = rbCosmosSnd.hum('sawtooth', 92, .38); beamHum2 = rbCosmosSnd.hum('square', 184, .12); } if (beamHum) beamHum.set(1, 92, .15); if (beamHum2) beamHum2.set(1, 184, .15);
      }
      // el rayo sigue visible para todos mientras dura la escena (el jugador lo deja atrás cuando pasa al espacio, los demás lo ven crecer)
      if (did.fire && beamG && !did.desc) {
        const s = t - fireT, grow = Math.min(1, s / .3);
        tremble(a, t, powered ? POW_A : FIRE_A, powered ? POW_B : FIRE_B, powered ? .045 : .05);
        // el rayo barre un poco a los lados: pega a casi todos, no a todos
        const off = powered ? 0 : Math.sin(s * 1.6) * .3; f.yaw = Y + off;
        const F2 = fwd(f.yaw), org = eyes(), w = (powered ? 5.2 + Math.min(1.2, (t - fireT - BEAM_EVAL) * .4) : 6.2) * grow, pul = 1 + Math.sin(t * 50) * .08;
        beamG.position.copy(org); beamG.rotation.y = f.yaw;
        const ow = (powered ? w * .72 : w * 1.05) * pul; beamG.children[0].scale.set(ow, ow, 1); beamG.children[1].scale.set(w * .38, w * .38, 1);
        if (powered) beamG.children[0].material.color.set('#ff3a2a');
        if (me) { if (beamHum) beamHum.set(did.space ? 0 : powered ? 1.5 : 1, powered ? 130 : 92, .3); if (beamHum2) beamHum2.set(did.space ? 0 : powered ? 1.6 : 1, powered ? 260 : 184, .3); }
        const end = org.clone().addScaledVector(F2, LEN);
        if (mundo) mundo.water(org, F2, LEN, w, powered, dt);   // reacción del rayo al mar
        for (let i = 0; i < 4; i++) { const q = org.clone().addScaledVector(F2, rand(2, LEN * .5)); emit(q.x + rand(-w, w) * .6, q.y + rand(-1, 1), q.z, rand(-5, 5), rand(0, 5), rand(-5, 5), powered ? '#ffffff' : '#ff2d55', .24, .35, .3); }
        emit(end.x, end.y, end.z, rand(-8, 8), rand(0, 8), rand(-8, 8), '#ff7a1a', .3, .4, .5);
        if (involvesPlayerNear(f) && !isP) G.shake = Math.max(G.shake, powered ? .3 : .18);
        if (me && !isP) G.shake = Math.max(G.shake, powered ? .4 : .25); else if (isP && !did.space) G.shake = Math.max(G.shake, powered ? .4 : .25);
        {
          acc += dt;
          while (acc >= .1) {
            acc -= .1;
            for (const g of enemiesOf(f)) {
              const c = chestOf(g);
              if (segDist(c, org, end) < w * 1.1 + .9 && Math.abs(c.y - org.y) < w + 2.2 && (c.x - org.x) * F2.x + (c.z - org.z) * F2.z > -.5)
                applyHit(f, g, { dmg: BEAM_DMG * (powered ? 1.5 : 1), stun: .4, kb: 7, up: 1, dir: F2, guardBreak: true, color: powered ? '#ffffff' : '#ff2d55', hitstop: 0, shake: .2 });
            }
          }
        }
      }
      // ---- ¿alcanzó? (si no, termina; si sí, sigue la escena). Se cuentan los rivales que estaban vivos al disparar y ya no lo están
      if (did.fire && !did.eval && t >= fireT + BEAM_EVAL) {
        did.eval = true; const killed = Math.max(f.kills - k0, alive0.filter(g => !g.alive).length); success = killed >= NEED;
        if (success) { powered = true; popText(chestOf(f), '¡EL COSMOS RESPONDE!', '#ffffff', 28); sfx('ult', f.pos); screenFlash(me ? .9 : .4); if (isP) { impactFrame('#ff2d55', .1); G.linesI = 1; CAMFX.ca = 1; } if (me) { rbCosmosSnd.riser(1.2, 200, 3000, .6); rbCosmosSnd.sting(.9); rbCosmosSnd.choir([174.6, 261.6, 349.2, 440], 3.4, .5); } f.yaw = Y; }
        else popText(chestOf(f), 'Rayo ' + killed + '/' + NEED, '#aab', 18);
      }
      if (did.eval && !success && t >= fireT + BEAM_EVAL + 1) { killBeam(); rbCosmosSnd.stopAll(); endAction(f); return; }
      // ---- espacio (el jugador lo ve; los demás ven una columna de energía al cielo, rayos y ondas de choque)
      if (success && !did.space && t >= fireT + BEAM_EVAL + POWER_DUR) {
        did.space = true; if (rumble) rumble.set(0, 60, .1); if (mundo) mundo.setApoc(1);   // el cielo se pone rojo para todos
        if (isP) {
          spaceT0 = t; cineGrade(true, f); graded = true; scene.fog = null; scene.background = new THREE.Color(0x01020a); if (bloomPass) { if (bloom0 == null) bloom0 = bloomPass.strength; bloomPass.strength = bloom0 * 2.4; }
          camFar0 = camera.far; camera.far = 1600; camera.updateProjectionMatrix(); space = rbCosmosEspacio(new V3(f.pos.x, 2600, f.pos.z)); screenFlash(1); sfx('whoosh'); rbCosmosSnd.whoosh(.8, 4000, 300, .6);
          if (beamHum) beamHum.set(0, 60, .05); if (beamHum2) beamHum2.set(0, 60, .05);
          ambience = rbCosmosSnd.loopNoise('lowpass', 140, .6, .6); if (ambience) ambience.set(1, 140, .6);
        } else {
          spaceT0 = t;
          skyBeam = new THREE.Group();   // columna de energía hacia el cielo
          const o1 = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.6, 340, 20, 1, true), glowMat('#ff2d55', .5)), o2 = new THREE.Mesh(new THREE.CylinderGeometry(.55, .9, 340, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9, side: THREE.DoubleSide }));
          o1.position.y = o2.position.y = 170; skyBeam.add(o1, o2); skyBeam.position.set(E.x, E.y, E.z); scene.add(skyBeam); sfx('ult', f.pos);
        }
      }
      if (did.space && !did.desc && !isP) {
        const s = t - spaceT0, near = clamp(1 - camera.position.distanceTo(f.pos) / 45, 0, 1);
        if (skyBeam) { const pul = 1 + Math.sin(t * 38) * .12; skyBeam.children[0].scale.set(pul, 1, pul); skyBeam.children[1].scale.set(1 + Math.sin(t * 27) * .15, 1, 1 + Math.sin(t * 27) * .15); }
        G.shake = Math.max(G.shake, .22 * near);
        if (t >= (nextAt.ring || 0)) { ringAt(new V3(E.x, E.y + .1, E.z), '#ff2d55', 6 + Math.random() * 3, .6); nextAt.ring = t + .32; }
        if (t >= (nextAt.bolt || 0)) { const a1 = rand(0, TAU), r1 = rand(2, 9); slashLine(new V3(E.x + Math.cos(a1) * r1 * .3, E.y + 60, E.z + Math.sin(a1) * r1 * .3), new V3(E.x + Math.cos(a1) * r1, E.y + .3, E.z + Math.sin(a1) * r1), '#ffffff', .35, .1); burst(new V3(E.x + Math.cos(a1) * r1, E.y + .3, E.z + Math.sin(a1) * r1), 10, '#ffd0a0', 7, .16, .3, .2); nextAt.bolt = t + .25 + Math.random() * .3; }
        for (let i = 0; i < 3; i++) { const an = rand(0, TAU), rr = rand(1, 3.5); emit(E.x + Math.cos(an) * rr, E.y + .2, E.z + Math.sin(an) * rr, -Math.sin(an) * 4, rand(8, 22), Math.cos(an) * 4, i ? '#ff7a3a' : '#ffffff', .2, 1.2, -.2, 0); }
        if (!did.boom2 && s >= 2.2) { did.boom2 = true; ringAt(new V3(E.x, E.y + .1, E.z), '#ffffff', 22, .9); sfx('boom', f.pos); screenFlash(.5 * near); G.shake = Math.max(G.shake, .8 * near); }
      }
      if (space) {   // sonidos del espacio: crujidos de la grieta, y luego el viento de la caída
        const s = t - spaceT0;
        if (s < 2.2 && t >= (nextAt.crack || 0)) { rbCosmosSnd.crackle(); nextAt.crack = t + .12 + Math.random() * .2; }
        if (s >= 5.2) { const k = clamp((s - 5.2) / (SPACE_DUR - 5.2), 0, 1); if (!did.dive) { did.dive = true; rbCosmosSnd.whoosh(1.3, 300, 3200, .8); rbCosmosSnd.reentry(1.2); CAMFX.ca = 1; } if (ambience) ambience.set(1 + k * 2.2, 140 + k * 1800, .15); }
      }
      // ---- el mundo reacciona (todos lo ven): temblor general, cielo rojo y lluvia de escombros mientras el cosmos responde
      if (mundo) { const live = did.space && !did.end; mundo.update(dt, { center: isP ? f.pos : camera.position, rain: live ? (did.desc ? 16 : 11) : 0, quake: live ? (did.desc ? .22 : (t - spaceT0 < 2.4 ? .5 : .32)) : 0 }); }
      // ---- descenso entre nubes y pájaros hasta Redbird (los demás lo ven levantarse y la columna desaparecer)
      if (success && did.space && !did.desc && t >= spaceT0 + SPACE_DUR) {
        did.desc = true; killBeam(); killSky(); if (mundo) mundo.setApoc(.55);
        if (space) { space.dispose(); space = null; }
        if (graded) { cineGrade(false); graded = false; }
        if (bloom0 != null && bloomPass) bloomPass.strength = bloom0;
        if (camFar0 != null) { camera.far = camFar0; camera.updateProjectionMatrix(); camFar0 = null; }
        a.bbClip = 'idle_combate'; a.anim = null; descT0 = t;
        if (isP) { desc = rbCosmosDescenso(f.pos); fadeFx(1); if (ambience) ambience.set(1.2, 1500, .3); }
        if (me) { rbCosmosSnd.whoosh(2.6, 3200, 380, .8); rbCosmosSnd.sting(.6); }
        else { ringAt(new V3(E.x, E.y + .1, E.z), '#ffffff', 16, .8); screenFlash(.35 * clamp(1 - camera.position.distanceTo(f.pos) / 45, 0, 1)); }
        screenFlash(isP ? .9 : 0); sfx('whoosh');
      }
      if (desc) {
        const u = clamp((t - descT0) / DESC_DUR, 0, 1);
        if (ambience) ambience.set(1.2 * (1 - u), 1500 - 1100 * u, .25);
        if (t >= (nextAt.bird || 0)) { rbCosmosSnd.chirp(); nextAt.bird = t + .18 + Math.random() * .35; }
      }
      if (success && did.desc && !did.end && t >= descT0 + DESC_DUR) {
        did.end = true; if (mundo) mundo.setApoc(0);
        screenFlash(me ? .8 : .3); G.shake = Math.max(G.shake, me ? 1 : .5 * clamp(1 - camera.position.distanceTo(f.pos) / 40, 0, 1)); sfx('boom', f.pos);
        if (me) { rbCosmosSnd.boom(.9); rbCosmosSnd.choir([130.8, 196, 261.6, 392], 3.6, .5); }
        rbCosmosSnd.stopAll();
        for (const g of enemiesOf(f)) applyHit(f, g, { dmg: 16, kb: 24, up: 12, ragdoll: 1.6, guardBreak: true, color: '#ff3b30', hitstop: .1, shake: .8 });
        ringAt(new V3(f.pos.x, f.pos.y + .1, f.pos.z), '#ffffff', 14, .7);
        endAction(f);
      }
    },
    onEnd: () => { cleanup(); f.cd[o.slot] = Math.max(f.cd[o.slot], 1); },
  });
});

/* ===== personajes/redbird/Skills/Code/Prismas Reflectantes/rbMirrors.js ===== */
/* Habilidad: Prismas Reflectantes  ·  personaje: redbird  ·  movimiento: rbMirrors
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// 2 · tocar hasta 3 veces: prismas alrededor del rival y el rayo rebota por todos
CF.mover('rbMirrors', function (f, o) {
    const COL = ['#ff2d55', '#ff7a1a', '#ffe14d', '#ffffff'], mirrors = [];
    const killMirrors = () => mirrors.forEach(m => { m.dead = true; m.grp.visible = false; });
    const place = s => {
      const tg = findTarget(f, 28), n = mirrors.length, c = tg ? tg.pos.clone() : front(f, 9, 0);
      const th = Math.atan2(c.x - f.pos.x, c.z - f.pos.z) + [2.1, -2.1, 0][n];
      const pos = clampArena(new V3(c.x + Math.sin(th) * 5.5, 0, c.z + Math.cos(th) * 5.5)); pos.y = groundAt(pos.x, pos.z) + 1.8;
      const grp = new THREE.Group(), a = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), glowMat(COL[0], .55)), b = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), glowMat('#ffffff', .9));
      a.scale.set(.7, 1.5, .18); b.scale.set(.4, 1.1, .1); grp.add(a, b); grp.position.copy(pos);
      const m = { grp, pos, dead: false }; mirrors.push(m);
      addFx(grp, 9, (g, k) => { if (!m.dead) g.rotation.y += .06; }, () => { a.geometry.dispose(); a.material.dispose(); b.geometry.dispose(); b.material.dispose(); });
      ringAt(new V3(pos.x, pos.y - 1.7, pos.z), COL[0], 2.4, .5); sphereFlash(pos, COL[0], 1.4, .3); sfx('zap', pos);
      startAction(f, { name: 'rbMirror', dur: .3, bbClip: 'despertar_espejo', speedMul: .5, aim: true, eyes: true });
      s.last = s.t;
    };
    const shoot = s => {
      seqEnd(f);
      const tg = findTarget(f, 34), pts = [front(f, .35, 1.72), ...mirrors.map(m => m.pos.clone())];
      startAction(f, { name: 'rbMirrorFire', dur: 1, bbClip: 'despertar_rebote', speedMul: 0, aim: true, noControl: true, eyes: true });
      const legs = pts.length;
      for (let n = 0; n < legs; n++) later(.12 + n * .14, () => {
        const a = pts[n], last = n === legs - 1, col = COL[Math.min(n, 3)];
        let b;
        if (last) { b = tg && tg.alive ? chestOf(tg).clone() : pts[n].clone().addScaledVector(pts[n].clone().sub(pts[Math.max(0, n - 1)]).normalize(), 14); }
        else b = pts[n + 1];
        laserLeg(a, b, col, .22 + n * .05, .28); sphereFlash(b, col, .9 + n * .25, .25); sfx('beam', a, .6);
        const F = b.clone().sub(a).setY(0).normalize();
        if (last && tg && tg.alive) explode(f, b, 2.8, { dmg: 8, kb: 12, up: 8, ragdoll: .9, color: col, guardBreak: true, hitstop: .08, shake: .35 });
        else for (const g of enemiesOf(f)) if (segDist(chestOf(g), a, b) < .9 + n * .15) applyHit(f, g, { dmg: [2.6, 4, 5.5, 8][Math.min(n, 3)], stun: .4, kb: 3, up: 1, dir: F, color: col, hitstop: .03, shake: .2 });
      });
      later(.12 + legs * .14 + .35, killMirrors);
    };
    const seq = seqStart(f, {
      slot: o.slot, lock: true, last: 0, autoOnly: true,
      auto: (s, k) => k === 'tap' && mirrors.length < 3 && s.t - s.last > .4,
      onCancel: killMirrors,
      step(f, s, i) {
        if (s.firing) return;
        if (i.down && mirrors.length < 3) { place(s); if (mirrors.length >= 3) { s.firing = true; later(.35, () => shoot(s)); } }
        else if (s.t - s.last > 3) { s.firing = true; shoot(s); return; }
        s.hud = { txt: `PRISMAS ${mirrors.length}/3`, pct: 1 - (s.t - s.last) / 3, col: COL[Math.min(mirrors.length, 3)] };
      },
    });
    place(seq);
  });

/* ===== personajes/redbird/Skills/Code/Rayo Óptico/rbBeam.js ===== */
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

/* ===== personajes/redbird/Skills/Code/Rebote Táctico/rbRicochet.js ===== */
/* Habilidad 2: Rebote Táctico (Disparo Óptico con Rebote + Extensor + Variante Aérea + Triángulo Mortal) · personaje: redbird · movimiento: rbRicochet */
CF.mover('rbRicochet', function (f, o) {
  const col = o.color || RB_COL;
  const dmg = o.dmg || 11.5;
  const inAir = !f.onGround && (f.pos.y - groundAt(f.pos.x, f.pos.z)) >= 1.1;

  let b1Done = false, b2Done = false, b3Done = false, firedAir = false;
  let bGroundPt = null, lockTg = null, pullDir = null;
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
    popText(chestOf(tg), '¡TRIÁNGULO MORTAL!', '#ff5a7a', 24);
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
          rbPlayOpticSfx('snap', bankPt, .95);
          const hitPt = tg && tg.alive ? chestOf(tg) : bankPt.clone().add(new V3(F.x * 5, 2.5, F.z * 5));
          later(.08, () => {
            rbOpticLaser(bankPt.clone().add(new V3(0, .2, 0)), hitPt, .26, '#ff5a7a', .24);
            animeHitFlare(hitPt, F, col, { heavy: true, size: 2.2 });
            if (!f.remote) {
              for (const g of enemiesOf(f)) {
                if (!g.alive || g.iframes > 0) continue;
                if (chestOf(g).distanceTo(hitPt) < 2.6 + (g.hitR || 0) || segDist(chestOf(g), bankPt, hitPt) < 1.35) {
                  applyHit(f, g, { dmg: dmg * .9, kb: 4, up: 8.5, stun: .9, guardBreak: false, dir: F, color: col, hitstop: .06, shake: .28 });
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
          rbOpticLaser(orig, vc, .56, col, .36);
          rbOpticLaser(orig, vc, .22, '#ffffff', .36);
          if (tgSnap && tgSnap.alive) {
            rbScorchCrater(tgSnap.pos, col, 3.8);
            if (typeof VFX3D !== 'undefined') {
              VFX3D.sonicCone3D(orig, F0, col, { scale: 1.75, dur: .42 });
              VFX3D.awakenBurst3D(vc, col, { scale: 1.15, dur: .70 });
            }
            animeImpactSequence(col);
            applyHit(f, tgSnap, { dmg: 22, kb: 36, up: 12.5, ragdoll: 2.0, guardBreak: true, noRC: true, otg: true, dir: F0, color: col, hitstop: .10, shake: .58, sound: 'm1_4' });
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
        animeHitFlare(hitPt, F, col, { heavy: false, size: 2.0 });
        rbPlayOpticSfx('snap', hitPt, .95);

        if (!f.remote) {
          for (const g of enemiesOf(f)) {
            if (!g.alive || g.iframes > 0) continue;
            if (chestOf(g).distanceTo(hitPt) < 2.2 + (g.hitR || 0) || segDist(chestOf(g), start, hitPt) < 1.35) {
              if (!g.isBoss && g.hp <= 16.0 && !g.blocking) {
                if (g.ragdoll > 0) g.ragdoll = 0;
                const res = applyHit(f, g, { dmg: Math.max(.15, Math.min(1.5, g.hp * .3)), stun: 2.2, kb: 0, up: 0, guardBreak: true, otg: true, dir: F, color: col, hitstop: .05, shake: .24 });
                if (res === true && g.alive) {
                  const cpt = g.pos.clone();
                  enterFinisher(g, cpt, F);
                  sendActionNet(f, { m: 'rb2f', v: netFighterId(g), cx: r2(cpt.x), cy: r2(cpt.y), cz: r2(cpt.z), dx: r2(F.x), dz: r2(F.z) });
                  return;
                }
              }
              applyHit(f, g, { dmg: dmg * .45, stun: .9, kb: 2, up: 2.5, dir: F, color: col, hitstop: .045, shake: .22 });
              lockTg = g;
              break;
            }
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
              applyHit(f, g, { dmg: dmg * .55, stun: 1.05, kb: 10.5, up: 2.0, dir: pullDir, guardBreak: false, color: col, hitstop: .06, shake: .28 });
              animeHitFlare(chestOf(g), pullDir, '#ffffff', { heavy: true, size: 2.3 });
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

/* ===== personajes/redbird/Skills/Code/Retroceso Láser/rbRecoilDive.js ===== */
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

/* ===== personajes/redbird/Skills/Code/Sobrecarga del Visor/rbOverload.js ===== */
/* Habilidad: Sobrecarga del Visor  ·  personaje: redbird  ·  movimiento: rbOverload
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// 1 · mantener para cargar y soltar para disparar
CF.mover('rbOverload', function (f, o) {
    if (f.awak > 0) javiSpeak(f, 'skill');   // voz de la habilidad en la ulti

    const LV = [.55, 1.2, 1.9], MAXC = 2.5, COL = ['#ff2d55', '#ff7a1a', '#ffe14d', '#ffffff'], NAME = ['CARGANDO…', 'NIVEL 1', 'NIVEL 2', '¡NIVEL MÁXIMO!'];
    const lvl = t => (t >= LV[2] ? 3 : t >= LV[1] ? 2 : t >= LV[0] ? 1 : 0), hold = o.hold || rand(.8, 2.2);
    startAction(f, { name: 'rbCharge', dur: MAXC + 1, bbClip: 'despertar_carga', anim: [[0, 'visorTouch', 700]], speedMul: .12, aim: true, eyes: true });
    const fire = L => {
      seqEnd(f);
      if (L < 1) { popText(chestOf(f), 'Sin carga', '#aab', 16); endAction(f); f.cd[o.slot] = 1.5; return; }
      const P = [null, { len: 24, width: .6, dur: .7, dmg: 2.4, push: 5 }, { len: 32, width: 1, dur: 1, dmg: 3.4, push: 9 }, { len: 42, width: 1.7, dur: 1.5, dmg: 4.6, push: 15, gb: true }][L];
      MOVES.beam(f, Object.assign({ eyes: true, charge: .1, color: COL[L], bbClip: 'despertar_disparo' }, P));
      const F = fwd(f.yaw); f.vel.x -= F.x * (2 + L * 2); f.vel.z -= F.z * (2 + L * 2);
      if (f.isPlayer) { G.fovKick = Math.max(G.fovKick, 4 + L * 3); G.shake = Math.max(G.shake, .25 * L); }
    };
    seqStart(f, {
      slot: o.slot, lock: true, lv: 0, autoOnly: true,
      auto: (s, k) => k === 'held' && s.t < hold,
      onCancel: () => { if (f.action && f.action.name === 'rbCharge') endAction(f); },
      step(f, s, i) {
        const L = lvl(s.t), org = front(f, .35, 1.72);
        if (f.hurtT > 0 && s.t > .12) { popText(chestOf(f), '¡Carga interrumpida!', '#ff8899', 18); endAction(f); seqEnd(f); return; }
        if (L > s.lv) {
          s.lv = L; ringAt(org, COL[L], 2.2 + L * .5, .35, 'face', f.yaw); burst(org, 8 + L * 6, COL[L], 7, .16, .3, 0); sfx('zap', f.pos);
          if (f.isPlayer) G.shake = Math.max(G.shake, .1 * L);
        }
        const an = rand(0, TAU), rr = 1.2 + L * .35;
        emit(org.x + Math.cos(an) * rr, org.y + rand(-.8, .8), org.z + Math.sin(an) * rr, -Math.cos(an) * 8, rand(-1, 1), -Math.sin(an) * 8, COL[L], .12 + L * .03, .18, 0, 0);
        s.hud = { txt: NAME[L], pct: s.t / MAXC, col: COL[L] };
        if (s.t >= MAXC) {
          seqEnd(f); endAction(f);
          explode(f, chestOf(f), 4.5, { dmg: 6, kb: 10, up: 6, ragdoll: .6, color: COL[0] });
          f.stun = 1; popText(chestOf(f), '¡SOBRECARGA!', COL[0], 26); f.cd[o.slot] = 6;
        } else if (!i.held && s.t > .15) fire(L);
      },
    });
  });

/* ===== personajes/redbird/Skills/_sin_usar/Cadena Óptica/Code/rbChain.js ===== */
/* Habilidad: Cadena Óptica  ·  personaje: redbird  ·  movimiento: rbChain
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// 4 · secuencia de flechas: cada acierto lo golpea desde ese lado; con las 4 lo lanza y lo remata un rayo del cielo
CF.mover('rbChain', function (f, o) {
    const tg = findTarget(f, 14); if (!tg) return false;
    const DIRS = [{ k: ['KeyW', 'ArrowUp'], g: '↑' }, { k: ['KeyA', 'ArrowLeft'], g: '←' }, { k: ['KeyS', 'ArrowDown'], g: '↓' }, { k: ['KeyD', 'ArrowRight'], g: '→' }];
    const CLIPS = ['despertar_golpe_a', 'despertar_golpe_b', 'despertar_golpe_d', 'despertar_golpe_c'], W = [1, .9, .8, .7], COL = '#ffe14d';
    const seqK = []; for (let n = 0; n < 4; n++) { let d; do d = Math.random() * 4 | 0; while (n && d === seqK[n - 1]); seqK.push(d); }
    const camF = fwd(cam.yaw), camR = rightOf(cam.yaw);
    const around = d => { const v = [camF.clone(), camR.clone().negate(), camF.clone().negate(), camR.clone()][d]; return clampArena(new V3(tg.pos.x + v.x * 2.1, 0, tg.pos.z + v.z * 2.1)); };
    const jump = d => {
      ghost(f, COL, .5, .3); const from = chestOf(f).clone(), q = around(d);
      f.pos.set(q.x, Math.max(groundAt(q.x, q.z), tg.pos.y), q.z); f.vel.set(0, 0, 0); f.yaw = yawTo(f, tg);
      ghost(f, COL, .35, .25); slashLine(from, chestOf(f), COL, .25, .14); ringAt(f.pos, COL, 2, .3); sfx('tp', f.pos);
    };
    const end = () => seqEnd(f);
    const fail = msg => {
      end(); popText(chestOf(f), msg, '#ff8899', 22);
      startAction(f, { name: 'rbFail', dur: .35, bbClip: 'despertar_golpe_c', speedMul: 0, aim: true, noControl: true });
      applyHit(f, tg, { dmg: 3, kb: 9, up: 3, color: COL, hitstop: .05, shake: .2 });
    };
    const finale = () => {
      end(); jump(2);
      startAction(f, { name: 'rbFinal', dur: 1.3, bbClip: 'despertar_final', speedMul: 0, noControl: true, aim: true, eyes: true });
      later(.3, () => { if (!tg.alive) return; applyHit(f, tg, { dmg: 5, kb: 0, up: 15, stun: 1.6, color: COL, hitstop: .08, shake: .3 }); sfx('heavy', tg.pos); });
      later(.75, () => {
        const P = tg.pos.clone(), top = new V3(P.x, P.y + 18, P.z), mid = chestOf(tg).clone();
        laserLeg(top, mid, '#ffffff', .7, .5); lightColumn(new V3(P.x, groundAt(P.x, P.z), P.z), COL, 30); sfx('ult', P);
        explode(f, new V3(P.x, mid.y, P.z), 3.6, { dmg: 12, kb: 8, up: 4, ragdoll: 1.4, color: COL, guardBreak: true, hitstop: .14, shake: .6 });
      });
    };
    startAction(f, { name: 'rbDash', dur: 99, bbClip: 'despertar_blink', speedMul: 0, noControl: true, aim: true, eyes: true });
    jump(2);
    const acc = rand(.6, .85);
    seqStart(f, {
      slot: o.slot, lock: true, i: 0, ph: 'dash', pt: 0, react: rand(.25, .55),
      onCancel: () => { if (f.action && /^rb/.test(f.action.name)) endAction(f); },
      step(f, s, ctl) {
        f.iframes = Math.max(f.iframes, .2);
        if (!tg.alive) { end(); endAction(f); return; }
        f.yaw = yawTo(f, tg);
        const glyphs = () => seqK.map((d, n) => n < s.i ? '✔' : n === s.i ? '[' + DIRS[d].g + ']' : DIRS[d].g).join('   ');
        if (s.ph === 'dash') {
          s.hud = { txt: '¡PREPARATE!', pct: 1 - s.t / .4, col: COL };
          if (s.t >= .4) { s.ph = 'ask'; s.pt = s.t; startAction(f, { name: 'rbWait', dur: 99, bbClip: 'despertar_espera', speedMul: 0, noControl: true, aim: true, eyes: true }); }
        } else if (s.ph === 'ask') {
          const left = W[s.i] - (s.t - s.pt); let got = -1;
          if (f.isPlayer) { for (let d = 0; d < 4; d++) if (DIRS[d].k.some(k => pressed.has(k))) got = d; }
          else if (s.t - s.pt > s.react) got = Math.random() < acc ? seqK[s.i] : (seqK[s.i] + 1) % 4;
          s.hud = { txt: glyphs(), pct: left / W[s.i], col: COL };
          if (got >= 0) {
            if (got !== seqK[s.i]) { fail('¡TECLA EQUIVOCADA!'); return; }
            jump(got); s.ph = 'strike'; s.pt = s.t;
            startAction(f, { name: 'rbStrike', dur: .32, bbClip: CLIPS[got], speedMul: 0, noControl: true, aim: true });
            impactStar(chestOf(tg), COL, 1.8, .22);
            applyHit(f, tg, { dmg: [3, 4, 5, 6.5][s.i], stun: 1.1, kb: .6, up: 0, dir: fwd(f.yaw), color: COL, hitstop: .06, shake: .25 });
          } else if (left <= 0) fail('¡TARDE!');
        } else if (s.ph === 'strike') {
          s.hud = { txt: glyphs(), pct: 1, col: '#ffffff' };
          if (s.t - s.pt >= .3) {
            s.i++;
            if (s.i >= 4) finale();
            else { s.ph = 'ask'; s.pt = s.t; startAction(f, { name: 'rbWait', dur: 99, bbClip: 'despertar_espera', speedMul: 0, noControl: true, aim: true, eyes: true }); }
          }
        }
      },
    });
  });

/* ===== personajes/sekza/Skills/Code/Corriente Ascendente/sekUpdraft.js ===== */
/* Habilidad: Corriente Ascendente  ·  personaje: sekza  ·  movimiento: sekUpdraft
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// Corriente Ascendente: columna de aire que sube a los rivales y los deja flotando indefensos
CF.mover('sekUpdraft', function (f, o) {
    const tg = findTarget(f, 24), F = fwd(f.yaw), R = o.r || 3.4, P = tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 9, 0, f.pos.z + F.z * 9);
    clampArena(P, 2); P.y = groundAt(P.x, P.z);
    startAction(f, {
      name: 'sekUpdraft', bbClip: 'habilidad_4_corriente', dur: .7, speedMul: .2, aim: true,
      steps: [{ at: .25, fn: () => {
        warnCircle(P, R, o.color, .6); sfx('whoosh', P);
        later(.6, () => {
          for (const g of enemiesOf(f)) if (Math.hypot(g.pos.x - P.x, g.pos.z - P.z) < R + .4 && g.pos.y - P.y < 3)
            applyHit(f, g, { dmg: o.dmg || 3, stun: 1.7, kb: 0, up: 19, color: o.color, guardBreak: true, hitstop: .05, shake: .25 });
          lightColumn(P, o.color, 22); ringAt(P, o.color, R * 1.4, .5); sfx('heavy', P);
          for (let n = 0; n < 14; n++) later(n * .045, () => { for (let k = 0; k < 4; k++) { const an = n * .8 + k * TAU / 4, rr = R * .8 * (1 - n / 18); emit(P.x + Math.cos(an) * rr, P.y + .2, P.z + Math.sin(an) * rr, -Math.sin(an) * 5, rand(12, 20), Math.cos(an) * 5, k % 2 ? o.color : '#ffffff', .2, .6, 0, 0); } });
        });
      } }],
    });
  });

/* ===== personajes/sekza/Skills/Code/Lluvia de Plumas/sekRain.js ===== */
/* Habilidad: Lluvia de Plumas  ·  personaje: sekza  ·  movimiento: sekRain
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// Lluvia de Plumas (despierta): se eleva y llueven plumas sobre la zona del rival
CF.mover('sekRain', function (f, o) {
    const tg0 = findTarget(f, 22), F = fwd(f.yaw), col = o.color; let acc = 0;
    const C = () => (tg0 && tg0.alive ? tg0.pos : new V3(f.pos.x + F.x * 9, 0, f.pos.z + F.z * 9));
    const drop = () => {
      const c = C(), an = rand(0, TAU), rr = Math.sqrt(Math.random()) * 6.5, q = clampArena(new V3(c.x + Math.cos(an) * rr, 0, c.z + Math.sin(an) * rr), 1); q.y = groundAt(q.x, q.z);
      slashLine(new V3(q.x + rand(-.6, .6), q.y + 13, q.z + rand(-.6, .6)), new V3(q.x, q.y + .5, q.z), col, .3, .13); ringAt(q, col, 1.3, .3);
      later(.28, () => {
        for (const g of enemiesOf(f)) if (Math.hypot(g.pos.x - q.x, g.pos.z - q.z) < 1.9 && g.pos.y - q.y < 2.6) applyHit(f, g, { dmg: o.dmg || 3.2, stun: .45, kb: 3, up: 4, color: col, hitstop: .03, shake: .12 });
        burst(new V3(q.x, q.y + .5, q.z), 8, col, 6, .16, .3, .8); burst(new V3(q.x, q.y + .5, q.z), 4, '#ffffff', 5, .12, .25, .8);
      });
    };
    startAction(f, {
      name: 'sekRain', bbClip: 'despertar_lluvia', dur: 2.1, noControl: true, armor: true, aim: true,
      start: () => { f.vel.set(0, 10, 0); f.onGround = false; sfx('whoosh', f.pos); ringAt(new V3(f.pos.x, f.pos.y + .05, f.pos.z), col, 4, .5); },
      tick: (a, t, dt) => {
        if (t < 1.85) { const hy = groundAt(f.pos.x, f.pos.z) + 3.4; f.vel.y = t < .3 ? 10 : clamp((hy - f.pos.y) * 7, -6, 9); f.vel.x *= .9; f.vel.z *= .9; }
        if (t > .45 && t < 1.8) { acc += dt; while (acc >= .09) { acc -= .09; drop(); } }
      },
    });
  });

/* ===== personajes/sekza/Skills/Code/Mirada Letal/sekLock.js ===== */
/* Habilidad: Mirada Letal  ·  personaje: sekza  ·  movimiento: sekLock
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// Mirada Letal (despierta): fija a todos los rivales y los castiga con luz del cielo
CF.mover('sekLock', function (f, o) {
    const tgs = enemiesOf(f).filter(g => g.alive && dist2d(f, g) < (o.range || 30)); if (!tgs.length) return false;
    const col = o.color;
    startAction(f, {
      name: 'sekLock', bbClip: 'despertar_mirada', dur: 2.2, speedMul: .15, aim: true, eyes: true, armor: true,
      steps: [
        { at: .35, fn: () => {
          sfx('zap', f.pos);
          for (const tg of tgs) {
            const grp = new THREE.Group(), rg = new THREE.RingGeometry(.86, 1, 40), cg = new THREE.BoxGeometry(2.4, .05, .12), cg2 = new THREE.BoxGeometry(.12, .05, 2.4), m = glowMat(col, .9), m2 = glowMat('#ffffff', .9);
            const ring = new THREE.Mesh(rg, m); ring.rotation.x = -Math.PI / 2; grp.add(ring, new THREE.Mesh(cg, m2), new THREE.Mesh(cg2, m2));
            addFx(grp, .95, (g, k) => { g.position.set(tg.pos.x, groundAt(tg.pos.x, tg.pos.z) + .15, tg.pos.z); g.rotation.y += .12; const sc = 2.6 - 1.5 * easeOut(k); g.scale.set(sc, 1, sc); m.opacity = .5 + .5 * Math.abs(Math.sin(k * 22)); }, () => { rg.dispose(); cg.dispose(); cg2.dispose(); m.dispose(); m2.dispose(); });
          }
        } },
        { at: 1.3, fn: () => {
          for (const tg of tgs) {
            if (!tg.alive) continue;
            const c = chestOf(tg).clone(), top = new V3(c.x, c.y + 16, c.z);
            laserLeg(top, c, col, .5, .4); laserLeg(top, c, '#ffffff', .2, .35); impactStar(c, '#ffffff', 2.2, .25);
            explode(f, c, 2.2, { dmg: o.dmg || 9, stun: .8, kb: 4, up: 8, color: col, guardBreak: true, hitstop: .1, shake: .4 });
          }
          screenFlash(.25); sfx('ult', f.pos, .7);
        } },
      ],
    });
  });

/* ===== personajes/sekza/Skills/Code/Ojo del Águila/sekParry.js ===== */
/* Habilidad: Ojo del Águila  ·  personaje: sekza  ·  movimiento: sekParry
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// Ojo del Águila: parry. Si la golpean durante la ventana, esquiva y contraataca desde atrás (mecánica de contra)
CF.mover('sekParry', function (f, o) {
    startAction(f, { name: 'sekParry', bbClip: 'habilidad_3_parry', dur: .9, counter: true, speedMul: 0, anim: [[0, 'counter', 700]], start: () => { ringAt(chestOf(f), o.color, 1.8, .35, 'face', f.yaw); sfx('block', f.pos); } });
  });

/* ===== personajes/sekza/Skills/Code/Picada de Halcón/sekDive.js ===== */
/* Habilidad: Picada de Halcón  ·  personaje: sekza  ·  movimiento: sekDive
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// Picada de Halcón: sube con las alas, marca el piso y cae como flecha con un impacto que lanza
CF.mover('sekDive', function (f, o) {
    const tg = findTarget(f, 24), F = fwd(f.yaw), dest = new V3(), dir = new V3();
    const setDest = () => { if (tg && tg.alive) dest.set(tg.pos.x, groundAt(tg.pos.x, tg.pos.z), tg.pos.z); else dest.set(f.pos.x + F.x * 10, groundAt(f.pos.x + F.x * 10, f.pos.z + F.z * 10), f.pos.z + F.z * 10); clampArena(dest, 1.5); };
    setDest(); let dove = false, hit = false, gh = 0;
    startAction(f, {
      name: 'sekDive', bbClip: 'habilidad_2_picada', dur: 1.6, noControl: true, armor: true, aim: true,
      start: () => { f.vel.set(0, 17, 0); f.onGround = false; f.iframes = Math.max(f.iframes, .7); sfx('jump', f.pos); ringAt(new V3(f.pos.x, f.pos.y + .05, f.pos.z), o.color, 3, .4); burst(new V3(f.pos.x, f.pos.y + .3, f.pos.z), 14, o.color, 6, .2, .4, 1); warnCircle(dest, 2.8, o.color, .6); },
      tick: (a, t, dt) => {
        if (!dove) {
          setDest(); f.yaw = Math.atan2(dest.x - f.pos.x, dest.z - f.pos.z); f.vel.x *= .9; f.vel.z *= .9;
          if (t >= .5) { dove = true; dir.set(dest.x - f.pos.x, dest.y + .8 - f.pos.y, dest.z - f.pos.z).normalize(); f.vel.set(dir.x * 30, dir.y * 30, dir.z * 30); sfx('dash', f.pos); }
          return;
        }
        f.vel.x = dir.x * 30; f.vel.z = dir.z * 30; gh += dt; if (gh > .05) { gh = 0; ghost(f, o.color, .45, .25); }
        if (!hit) for (const g of enemiesOf(f)) if (chestOf(g).distanceTo(chestOf(f)) < 1.6) { hit = true; applyHit(f, g, { dmg: 4, stun: .5, kb: 3, dir: new V3(dir.x, 0, dir.z), color: o.color, guardBreak: true, hitstop: .05, shake: .2 }); break; }
        if (f.onGround && t > .6) {
          explode(f, new V3(f.pos.x, f.pos.y + .8, f.pos.z), 3, { dmg: o.dmg || 9, kb: 8, up: 11, ragdoll: .9, color: o.color, guardBreak: true, hitstop: .1, shake: .5 });
          f.vel.x = f.vel.z = 0; a.t = Math.max(a.t, 1.0); dove = false; a.tick = null;
        }
      },
    });
  });

/* ===== personajes/sekza/Skills/Code/Viento Cortante/sekBoomerang.js ===== */
/* Habilidad: Viento Cortante  ·  personaje: sekza  ·  movimiento: sekBoomerang
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// Viento Cortante: una hoz de viento sale en curva, llega lejos y vuelve jalando a los que cruza
CF.mover('sekBoomerang', function (f, o) {
    startAction(f, {
      name: 'sekBoomerang', bbClip: 'habilidad_1_viento', dur: .5, speedMul: .3, aim: true,
      steps: [{ at: .16, fn: () => {
        const F = fwd(f.yaw), R = rightOf(f.yaw), side = Math.random() < .5 ? 1 : -1, col = o.color, T = 1.5, tg0 = findTarget(f, 18), R0 = tg0 ? clamp(dist2d(f, tg0) + 1.5, 7, 16) : (o.range || 11), out = new Set(), back = new Set();
        const g1 = new THREE.RingGeometry(.5, 1, 20, 1, -1.2, 2.4), g2 = new THREE.RingGeometry(.78, 1, 20, 1, -1.2, 2.4), m1 = glowMat(col, .75), m2 = glowMat('#ffffff', .95);
        const grp = new THREE.Group(), a = new THREE.Mesh(g1, m1), b = new THREE.Mesh(g2, m2); a.rotation.x = b.rotation.x = -Math.PI / 2; grp.add(a, b); grp.scale.setScalar(1.7); scene.add(grp);
        sfx('whoosh', f.pos); let t = 0;
        const nd = ndt(); const tick = () => { const dt = nd();
          t += dt; const u = Math.min(1, t / T);
          const fw = R0 * (1 - Math.cos(TAU * u)) / 2, la = side * 2.4 * Math.sin(TAU * u);
          grp.position.set(f.pos.x + F.x * fw + R.x * la, f.pos.y + 1.2, f.pos.z + F.z * fw + R.z * la); grp.rotation.y += .55;
          emit(grp.position.x, grp.position.y, grp.position.z, rand(-1, 1), rand(0, 1), rand(-1, 1), col, .16, .22, 0, 0);
          for (const g of enemiesOf(f)) {
            if (chestOf(g).distanceTo(grp.position) > 2.0) continue;
            if (u < .5 && !out.has(g)) { out.add(g); applyHit(f, g, { dmg: o.dmg || 4, stun: .35, kb: 3, up: 2, dir: F, color: col, hitstop: .04, shake: .15 }); }
            else if (u >= .5 && !back.has(g)) { back.add(g); applyHit(f, g, { dmg: o.dmg || 4, stun: .5, kb: 8, up: 1, dir: new V3(f.pos.x - g.pos.x, 0, f.pos.z - g.pos.z), color: col, hitstop: .04, shake: .15 }); }
          }
          if (u < 1 && G.state === 'play') later(0, tick);
          else { scene.remove(grp); g1.dispose(); g2.dispose(); m1.dispose(); m2.dispose(); }
        };
        tick();
      } }],
    });
  });

/* ===== personajes/sekza/Skills/Code/Vuelo Rasante/sekFlight.js ===== */
/* Habilidad: Vuelo Rasante  ·  personaje: sekza  ·  movimiento: sekFlight
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// Vuelo Rasante (despierta): sale como flecha persiguiendo al rival y lanza a todos los que cruza
CF.mover('sekFlight', function (f, o) {
    javiSpeak(f, 'fly');
    const tg = findTarget(f, 26), hitSet = new Set(), dir = fwd(f.yaw).clone(); let gh = 0;
    startAction(f, {
      name: 'sekFlight', bbClip: 'despertar_vuelo', dur: 1.4, noControl: true, armor: true, aim: true, speedMul: 0,
      start: () => { f.vel.set(0, 7, 0); f.onGround = false; sfx('whoosh', f.pos); ghost(f, o.color, .5, .3); },
      tick: (a, t, dt) => {
        if (t < .2) { f.vel.x = f.vel.z = 0; f.vel.y = 7; return; }
        if (tg && tg.alive && t < .95) dir.copy(chestOf(tg).sub(chestOf(f)).normalize());
        const V = 27; f.vel.set(dir.x * V, dir.y * V * .8 + 1.5, dir.z * V); f.yaw = Math.atan2(dir.x, dir.z);
        gh += dt; if (gh > .05) { gh = 0; ghost(f, o.color, .4, .25); emit(f.pos.x, f.pos.y + 1, f.pos.z, rand(-1, 1), rand(-1, 1), rand(-1, 1), o.color, .2, .3, 0, 0); }
        for (const g of enemiesOf(f)) if (!hitSet.has(g) && chestOf(g).distanceTo(chestOf(f)) < 1.9) {
          hitSet.add(g); applyHit(f, g, { dmg: o.dmg || 6, stun: .7, kb: 9, up: 7, dir: new V3(dir.x, 0, dir.z), color: o.color, guardBreak: true, hitstop: .06, shake: .3 });
          impactStar(chestOf(g), o.color, 2, .22); sfx('heavy', g.pos, .6);
        }
      },
      onEnd: () => { f.vel.x *= .2; f.vel.z *= .2; },
    });
  });

/* ===== personajes/sekza/Skills/Code/Vuelo Sin Retorno/sekAbduct.js ===== */
/* Habilidad: Vuelo Sin Retorno  ·  personaje: sekza  ·  movimiento: sekAbduct   (habilidad 3 del despertar)
   Sekza se agacha y da un dash intentando agarrar a alguien. Las dos animaciones (hechas en BBS) son IGUALES hasta el tick 19 (0.95 s):
   en ese tick se decide: si la víctima está al alcance se agarra y arranca la cinemática sekPlane (Skills/Animation/Vuelo Sin Retorno: agarrar_sekza /
   agarrar_victima, que continúan desde el tick 19-20); si no, sigue la animación de fallo "sin_agarrar" (voltereta y aterrizaje agachado)
   y la habilidad se recarga rápido.
   Para llegar a ese punto con cualquier distancia, la parte del dash antes del tick 19 se estira/acorta: Sekza queda a ~1.8 m de la víctima (como en la película).
   El recorrido sale de la animación (tools/bbs_a_clip.py imprime "RECORRIDO"). Los números (alcance, recarga) están en personaje.js. */
CF.mover('sekAbduct', function (f, o) {
  javiSpeak(f, 'fly');
  const RANGE = o.range || 9, CLIP = 1.75, T_DECIDE = .95, GAP = 1.78;   // T_DECIDE = tick 19; GAP = a qué distancia de la víctima queda Sekza en ese tick (película)
  // metros hacia adelante según la animación de BBS: [segundos, distancia acumulada]
  const PATH = [[0, 0], [.6, 0], [.793, 1.084], [.843, 1.312], [.9, 1.599], [.95, 1.847], [1.05, 2.944], [1.1, 3.64], [1.15, 4.532], [1.25, 6.094], [1.4, 7.163], [CLIP, 7.163]];
  const speedAt = t => { for (let i = 0; i < PATH.length - 1; i++) if (t >= PATH[i][0] && t < PATH[i + 1][0]) return (PATH[i + 1][1] - PATH[i][1]) / (PATH[i + 1][0] - PATH[i][0]); return 0; };
  let grabbed = false, decided = false, scaled = false, scale = 1;
  const tg0 = findTarget(f, RANGE);
  startAction(f, {
    name: 'sekAbduct', bbClip: 'sin_agarrar', dur: CLIP, noControl: true, armor: true, aim: true, speedMul: 0, eyes: true,
    start: () => { sfx('whoosh', f.pos, .6); popText(chestOf(f), '¡VEN AQUÍ!', o.color, 22); },
    tick: (a, t, dt) => {
      if (grabbed) return;
      const pick = () => {   // el rival vivo más cercano (el que se apuntó al empezar, si sigue ahí)
        let tg = tg0 && tg0.alive && !tg0.cineLock ? tg0 : null, bd = 1e9;
        if (!tg) for (const g of enemiesOf(f)) { const d = dist2d(f, g); if (g.alive && !g.cineLock && !g.grabbed && d < bd && d < RANGE + 4) { bd = d; tg = g; } }
        return tg;
      };
      // el dash arranca en t = .6: de ahí al tick 19 se ajusta su largo para quedar a ~1.8 m del rival, sea cual sea la distancia
      if (t < .6) { f.vel.x = f.vel.z = 0; const tg = pick(); if (tg) f.yaw = yawTo(f, tg); return; }   // agachado, apuntando al rival
      if (!scaled) { scaled = true; const tg = pick(); scale = tg ? clamp((dist2d(f, tg) - GAP - .29) / PATH[5][1], .4, 4.6) : 1; }
      const v = speedAt(t) * (t < T_DECIDE ? scale : 1);
      if (v <= 0) { f.vel.x = f.vel.z = 0; return; }
      const tg = t < T_DECIDE ? pick() : null;
      if (tg) f.yaw = Math.atan2(tg.pos.x - f.pos.x, tg.pos.z - f.pos.z);   // gira hacia el rival mientras avanza; después del tick 19 sigue recto
      const dir = fwd(f.yaw);
      f.vel.x = dir.x * v; f.vel.z = dir.z * v; f.vel.y = Math.max(f.vel.y, 0);
      if (t >= .79 && t < 1.4) {
        emit(f.pos.x, f.pos.y + rand(.3, 1.6), f.pos.z, rand(-1, 1), rand(0, 1), rand(-1, 1), o.color, .2, .3, 0, 3);
        if (Math.floor(t * 30) !== Math.floor((t - dt) * 30)) ghost(f, o.color, .3, .2);
      }
      // TICK 19: aquí se decide. Si hay alguien al alcance, se agarra y la película sigue desde el tick 20; si no, sigue la animación de fallo.
      if (!decided && t >= T_DECIDE) {
        decided = true;
        for (const g of enemiesOf(f)) {
          if (!g.alive || g.cineLock || g.grabbed || g.ragdoll > 0 || dist2d(f, g) > GAP + 1.0 || Math.abs(g.pos.y - f.pos.y) > 2.2) continue;
          grabbed = true; f.vel.x = f.vel.z = 0;
          if (!f.remote) later(.01, () => { if (f.alive && g.alive) runChore(f, g, CHORE.sekPlane); });   // en los demás clientes la escena llega por su propio aviso
          break;
        }
      }
    },
    onEnd: () => {
      f.vel.x *= .2; f.vel.z *= .2;
      if (!grabbed) { popText(chestOf(f), '¡Falló!', '#aab', 18); sfx('miss', f.pos, .5); if (typeof o.slot === 'number') f.cd[o.slot] = Math.min(f.cd[o.slot], 4); }
    },
  });
});

/* ===== personajes/rocket/Skills/Code/Enjambre/rkSwarm.js ===== */
/* Habilidad: Enjambre  ·  personaje: rocket  ·  movimiento: rkSwarm
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// Enjambre (despierta): arañitas que persiguen al rival y lo muerden
CF.mover('rkSwarm', function (f, o) {
    const col = o.color, N = o.n || 6;
    startAction(f, {
      name: 'rkSwarm', bbClip: 'despertar_enjambre', dur: .6, speedMul: .2, aim: true,
      steps: [{ at: .25, fn: () => {
        const kids = [], dark = () => new THREE.MeshBasicMaterial({ color: '#15151c' });
        for (let i = 0; i < N; i++) {
          const an = i / N * TAU, mesh = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(.5, .32, .6), dark());
          mesh.add(body);
          for (const sx of [-1, 1]) {
            const eye = new THREE.Mesh(new THREE.BoxGeometry(.12, .1, .1), new THREE.MeshBasicMaterial({ color: col })); eye.position.set(sx * .12, .1, .3); mesh.add(eye);
            for (let k = 0; k < 3; k++) { const lg = new THREE.Mesh(new THREE.BoxGeometry(.5, .04, .04), dark()); lg.position.set(sx * .35, -.05, -.2 + k * .2); lg.rotation.z = sx * -.5; mesh.add(lg); }
          }
          mesh.position.set(f.pos.x + Math.cos(an) * 1.2, f.pos.y + 1.2, f.pos.z + Math.sin(an) * 1.2); scene.add(mesh);
          kids.push({ mesh, vel: new V3(Math.cos(an) * 6, 5, Math.sin(an) * 6), bites: 0, bt: 0, t: 0, dead: false });
        }
        burst(chestOf(f), 24, col, 7, .16, .5, 0); sfx('tp', f.pos);
        const rm = k => { k.dead = true; scene.remove(k.mesh); k.mesh.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); }); };
        const nd = ndt(); const loop = () => { const dt = nd();
          for (const k of kids) {
            if (k.dead) continue; k.t += dt;
            let best = null, bd = 1e9; for (const g of enemiesOf(f)) { const d = chestOf(g).distanceTo(k.mesh.position); if (g.alive && d < bd) { bd = d; best = g; } }
            if (!best || k.t > 6 || k.bites >= 3) { burst(k.mesh.position, 6, col, 4, .1, .25, 0); rm(k); continue; }
            const to = chestOf(best).sub(k.mesh.position), d = to.length() || .01; to.multiplyScalar(1 / d);
            k.vel.lerp(to.multiplyScalar(12), Math.min(1, dt * 4)); k.mesh.position.addScaledVector(k.vel, dt);
            const gy = groundAt(k.mesh.position.x, k.mesh.position.z) + .3; if (d > 1.4 && k.mesh.position.y < gy) { k.mesh.position.y = gy; k.vel.y = Math.max(k.vel.y, 0); }
            k.mesh.lookAt(k.mesh.position.clone().add(k.vel));
            if (d < 1.3) { k.bt -= dt; if (k.bt <= 0) { k.bt = .3; k.bites++; applyHit(f, best, { dmg: o.dmg || 1.8, stun: .25, kb: 0, color: col, hitstop: .02, shake: .05, noCounter: true }); burst(chestOf(best), 5, col, 4, .1, .2, 0); sfx('hit', best.pos, .4); } }
          }
          if (kids.some(k => !k.dead) && G.state === 'play') later(0, loop); else kids.forEach(k => { if (!k.dead) rm(k); });
        };
        loop();
      } }],
    });
  });

/* ===== personajes/rocket/Skills/Code/Gancho de Seda/rkZip.js ===== */
/* Habilidad: Gancho de Seda  ·  personaje: rocket  ·  movimiento: rkZip
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// Gancho de Seda: se engancha al rival con un hilo y se deja arrastrar de cara hasta él
CF.mover('rkZip', function (f, o) {
    const tg = findTarget(f, 24), F = fwd(f.yaw), dest = new V3();
    const setD = () => { if (tg && tg.alive) dest.set(tg.pos.x, tg.pos.y, tg.pos.z); else dest.set(f.pos.x + F.x * 12, f.pos.y, f.pos.z + F.z * 12); };
    setD(); let landed = false;
    startAction(f, {
      name: 'rkZip', bbClip: 'habilidad_2_gancho', dur: .9, noControl: true, armor: true, aim: true,
      start: () => {
        sfx('zap', f.pos);
        const tg2 = new THREE.BoxGeometry(.05, .05, 1), m = glowMat('#ffffff', .9), line = new THREE.Mesh(tg2, m);
        addFx(line, .6, (l, k) => { const a = front(f, .3, 1.2), b = new V3(dest.x, dest.y + 1.2, dest.z), len = a.distanceTo(b) || .1; l.position.copy(a).lerp(b, .5); l.scale.set(1, 1, len); l.lookAt(b); m.opacity = .9 * (1 - k * k); }, () => { tg2.dispose(); m.dispose(); });
      },
      tick: (a, t, dt) => {
        if (landed) return;
        setD(); f.yaw = Math.atan2(dest.x - f.pos.x, dest.z - f.pos.z);
        if (t < .18) { f.vel.x = f.vel.z = 0; return; }
        const to = new V3(dest.x - f.pos.x, 0, dest.z - f.pos.z), d = to.length();
        if (d > 2) { to.normalize(); f.vel.x = to.x * 34; f.vel.z = to.z * 34; if (f.onGround) f.vel.y = 3; if (Math.random() < .6) ghost(f, o.color, .35, .2); }
        else {
          landed = true; f.vel.x *= .1; f.vel.z *= .1; a.t = Math.max(a.t, .56);
          arcSlash(f, o.color, { tilt: -.4, r: 1.8, len: 2.4, w: .6 });
          hitArea(f, front(f, 1.2, 1.1), 1.7, { dmg: o.dmg || 7, stun: .7, kb: 6, up: 9, color: o.color, guardBreak: true, hitstop: .08, shake: .35 }); sfx('heavy', f.pos, .6);
        }
      },
    });
  });

/* ===== personajes/rocket/Skills/Code/Patas Lanza/rkLegStabs.js ===== */
/* Habilidad: Patas Lanza  ·  personaje: rocket  ·  movimiento: rkLegStabs
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// Patas Lanza (despierta): las patas de araña clavan cinco estocadas al frente; la última lanza
CF.mover('rkLegStabs', function (f, o) {
    const col = o.color; let n = 0;
    startAction(f, {
      name: 'rkLegStabs', bbClip: 'despertar_patas', dur: 1.2, speedMul: .15, aim: true, armor: true,
      tick: (a, t) => {
        const want = t < .25 ? 0 : Math.min(5, Math.floor((t - .25) / .15) + 1);
        while (n < want) {
          n++; const last = n === 5, F = fwd(f.yaw + [-.5, .5, -.25, .25, 0][n - 1]), a0 = front(f, -.2, 1.5), b0 = new V3(f.pos.x + F.x * 6, f.pos.y + .5, f.pos.z + F.z * 6);
          slashLine(a0, b0, '#111118', .22, .35); slashLine(a0, b0, col, .18, .14); impactStar(b0, col, 1.6, .2); sfx('slash', f.pos, .7);
          for (const g of enemiesOf(f)) if (segDist(chestOf(g), a0, b0) < 1.1)
            applyHit(f, g, last ? { dmg: o.dmg2 || 8, kb: 14, up: 9, ragdoll: 1, guardBreak: true, color: col, hitstop: .1, shake: .4, dir: F } : { dmg: o.dmg || 3, stun: .45, kb: 2, dir: F, color: col, hitstop: .04, shake: .15 });
        }
      },
    });
  });

/* ===== personajes/rocket/Skills/Code/Picadura Venenosa/rkBite.js ===== */
/* Habilidad: Picadura Venenosa  ·  personaje: rocket  ·  movimiento: rkBite
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// Picadura Venenosa: lanzada con la mandíbula abierta; el veneno quita vida durante varios segundos
CF.mover('rkBite', function (f, o) {
    startAction(f, {
      name: 'rkBite', bbClip: 'habilidad_3_picadura', dur: .55, speedMul: .2, aim: true,
      steps: [{ at: .18, fn: () => {
        const F = fwd(f.yaw), c = front(f, 1.5, 1.1); f.vel.x += F.x * 13; f.vel.z += F.z * 13; arcSlash(f, o.color, { tilt: .2, r: 1.5, len: 2, w: .5 }); sfx('slash', f.pos);
        const n = hitArea(f, c, 1.6, { dmg: o.dmg || 5, stun: .6, kb: 2, up: 1, color: o.color, hitstop: .07, shake: .25 });
        if (n) for (const g of enemiesOf(f)) if (chestOf(g).distanceTo(c) < 2.1) poisonOn(g, f, o);
      } }],
    });
  });

/* ===== personajes/rocket/Skills/Code/Red Gigante/rkWebField.js ===== */
/* Habilidad: Red Gigante  ·  personaje: rocket  ·  movimiento: rkWebField
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// Red Gigante (despierta): una telaraña enorme que arrastra a todos al centro y los hiere
CF.mover('rkWebField', function (f, o) {
    const tg = findTarget(f, 16), F = fwd(f.yaw), R = o.r || 7, C = clampArena(tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 6, 0, f.pos.z + F.z * 6), 2); C.y = groundAt(C.x, C.z);
    startAction(f, {
      name: 'rkWebField', bbClip: 'despertar_red', dur: .7, speedMul: .2, aim: true,
      steps: [{ at: .3, fn: () => {
        const wd = buildWebDisc(R, 5, 12, .55), life = 3.6; wd.grp.position.set(C.x, C.y + .08, C.z);
        addFx(wd.grp, life, (g, k) => { const sc = Math.min(1, k * 14); g.scale.set(sc, 1, sc); wd.mat.opacity = (k > .85 ? (1 - k) / .15 : 1) * (.45 + .15 * Math.sin(k * 60)); }, wd.dispose);
        sfx('zap', C); ringAt(C, '#ffffff', R, .5);
        let t = 0, acc = 0;
        const nd = ndt(); const tick = () => { const dt = nd();
          t += dt; acc += dt;
          for (const g of enemiesOf(f)) {
            const dx = C.x - g.pos.x, dz = C.z - g.pos.z, d = Math.hypot(dx, dz);
            if (d < R && g.pos.y - C.y < 2.5 && g.alive) {
              if (!g.remote) { g.vel.x += dx / (d || 1) * 2.1 * (dt / .05); g.vel.z += dz / (d || 1) * 2.1 * (dt / .05); }
              if (acc >= .6) applyHit(f, g, { dmg: o.dmg || 1.1, stun: 0, kb: 0, color: '#ffffff', hitstop: 0, shake: .05, noCounter: true });
            }
          }
          if (acc >= .6) acc = 0;
          if (t < life && G.state === 'play') later(0, tick);
        };
        later(0, tick);
      } }],
    });
  });

/* ===== personajes/rocket/Skills/Code/Telaraña/rkWeb.js ===== */
/* Habilidad: Telaraña  ·  personaje: rocket  ·  movimiento: rkWeb
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// Telaraña: un hilo que sigue al rival y lo envuelve en seda, inmóvil
CF.mover('rkWeb', function (f, o) {
    startAction(f, {
      name: 'rkWeb', bbClip: 'habilidad_1_tela', dur: .45, speedMul: .3, aim: true,
      steps: [{ at: .15, fn: () => {
        const from = front(f, .8, 1.3);
        spawnProj(f, f.yaw, { color: '#f0f0f8', speed: 40, size: .34, long: 1.6, homing: 1.6, range: 22, from,
          onHit: g => { if (applyHit(f, g, { dmg: o.dmg || 3, stun: o.root || 1.7, kb: 0, color: o.color, hitstop: .05, noCounter: true }) === true) { g.vel.x = g.vel.z = 0; webWrap(g, o.root || 1.7); popText(chestOf(g), '¡ATRAPADO!', '#f0f0f8', 18); } } });
        slashLine(from, front(f, 6, 1.3), '#ffffff', .25, .06); sfx('zap', f.pos, .7);
      } }],
    });
  });

/* ===== personajes/rocket/Skills/Code/Trampas de Seda/rkTraps.js ===== */
/* Habilidad: Trampas de Seda  ·  personaje: rocket  ·  movimiento: rkTraps
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// Trampas de Seda: tres telarañas en el piso; quien las pise queda atrapado
CF.mover('rkTraps', function (f, o) {
    const tg = findTarget(f, 18), F = fwd(f.yaw), C = tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 8, 0, f.pos.z + F.z * 8);
    startAction(f, {
      name: 'rkTraps', bbClip: 'habilidad_4_trampas', dur: .6, speedMul: .2, aim: true,
      steps: [{ at: .25, fn: () => {
        const traps = [];
        for (let n = 0; n < 3; n++) {
          const an = n * TAU / 3 + rand(0, .5), rr = tg ? 3.2 : 2.5, pos = clampArena(new V3(C.x + Math.cos(an) * rr, 0, C.z + Math.sin(an) * rr), 1.5); pos.y = groundAt(pos.x, pos.z);
          const wd = buildWebDisc(1.4, 3, 8, .55), tr = { pos, dead: false }; wd.grp.position.set(pos.x, pos.y + .08, pos.z);
          addFx(wd.grp, 9.5, (g, k) => { if (tr.dead) g.visible = false; else wd.mat.opacity = .4 + .2 * Math.sin(k * 90); }, wd.dispose);
          ringAt(pos, '#ffffff', 2, .3); traps.push(tr);
        }
        sfx('zap', C);
        let t = 0;
        const nd = ndt(); const chk = () => { const dt = nd();
          t += dt;
          for (const tr of traps) {
            if (tr.dead) continue;
            for (const g of enemiesOf(f)) if (Math.hypot(g.pos.x - tr.pos.x, g.pos.z - tr.pos.z) < 1.5 && g.pos.y - tr.pos.y < 1.4) {
              tr.dead = true; applyHit(f, g, { dmg: o.dmg || 4, stun: o.root || 1.9, kb: 0, color: o.color, hitstop: .05, noCounter: true }); webWrap(g, o.root || 1.9);
              burst(chestOf(g), 14, '#ffffff', 5, .14, .4, 0); sfx('zap', g.pos); popText(chestOf(g), '¡ATRAPADO!', '#f0f0f8', 18); break;
            }
          }
          if (t < 9 && G.state === 'play') later(0, chk); else traps.forEach(tr => { tr.dead = true; });
        };
        later(0, chk);
      } }],
    });
  });

/* ===== personajes/ukyo/Skills/Code/Anillo Ígneo/ukRing.js ===== */
/* Habilidad: Anillo Ígneo  ·  personaje: ukyo  ·  movimiento: ukRing
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// Anillo Ígneo (despierta): dos olas de fuego seguidas
CF.mover('ukRing', function (f, o) {
    const col = '#ff7a1a';
    const pulse = (R, dmg, up, rag) => {
      const hit = new Set(), c = new V3(f.pos.x, f.pos.y, f.pos.z);
      ringAt(new V3(c.x, c.y + .1, c.z), col, R, .45); ringAt(new V3(c.x, c.y + .1, c.z), '#ffffff', R * .8, .3); sfx('boom', c, .7); shakeFrom(c, .4);
      for (let k = 0; k < 24; k++) { const an = k / 24 * TAU; burst(new V3(c.x + Math.cos(an) * R * .85, c.y + .3, c.z + Math.sin(an) * R * .85), 3, k % 2 ? '#ff7a1a' : '#ffd54f', 4, .2, .5, 2); }
      for (const g of enemiesOf(f)) if (!hit.has(g) && g.alive && Math.hypot(g.pos.x - c.x, g.pos.z - c.z) < R + .5 && g.pos.y - c.y < 3) {
        hit.add(g); applyHit(f, g, { dmg, kb: 10, up, ragdoll: rag, dir: new V3(g.pos.x - c.x, 0, g.pos.z - c.z), color: col, guardBreak: true, hitstop: .08, shake: .3 }); poisonOn(g, f, { dps: 2.4, dur: 3.2, col, label: 'ARDE' });
      }
    };
    startAction(f, {
      name: 'ukRing', bbClip: 'despertar_anillo', dur: .9, speedMul: 0, aim: true, armor: true,
      steps: [{ at: .3, fn: () => pulse(6.5, o.dmg || 6, 6, 0) }, { at: .65, fn: () => pulse(9, (o.dmg || 6) * 1.3, 12, .8) }],
    });
  });

/* ===== personajes/ukyo/Skills/Code/Barrido/ukSweep.js ===== */
/* Habilidad: Barrido  ·  personaje: ukyo  ·  movimiento: ukSweep
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// Barrido: una onda baja que viaja por el piso y hace caer a todos los que toca
CF.mover('ukSweep', function (f, o) {
    startAction(f, {
      name: 'ukSweep', bbClip: 'habilidad_1_barrido', dur: .6, speedMul: .25, aim: true,
      steps: [{ at: .2, fn: () => {
        const F = fwd(f.yaw), Rr = rightOf(f.yaw), col = o.color, L = o.range || 11, T = .55, hit = new Set(), org = new V3(f.pos.x, f.pos.y, f.pos.z);
        const g1 = new THREE.RingGeometry(.85, 1.35, 24, 1, -1.25, 2.5), g2 = new THREE.RingGeometry(1.15, 1.35, 24, 1, -1.25, 2.5), m1 = glowMat(col, .7), m2 = glowMat('#ffffff', .9);
        const grp = new THREE.Group(), arc = new THREE.Group(), a = new THREE.Mesh(g1, m1), b = new THREE.Mesh(g2, m2); a.rotation.x = b.rotation.x = -Math.PI / 2; arc.add(a, b); grp.add(arc); grp.rotation.y = f.yaw - Math.PI / 2; scene.add(grp);
        arcSlash(f, col, { tilt: .05, r: 2.2, w: .7, len: 3.4, dur: .3, y: .5 }); sfx('swing', f.pos);
        let t = 0;
        const nd = ndt(); const tick = () => { const dt = nd();
          t += dt; const u = Math.min(1, t / T), sc = 1.2 + 1.4 * u;
          const x = org.x + F.x * (1.2 + L * u), z = org.z + F.z * (1.2 + L * u); grp.position.set(x, groundAt(x, z) + .3, z); arc.scale.set(sc, sc, sc);
          emit(x + rand(-1, 1), grp.position.y, z + rand(-1, 1), rand(-1, 1), rand(.5, 2), rand(-1, 1), '#d8d0c0', .18, .3, 0, 0);
          for (const g of enemiesOf(f)) {
            if (hit.has(g)) continue;
            if (Math.hypot(g.pos.x - x, g.pos.z - z) < 1.6 + sc && g.pos.y - org.y < 1.8) {
              hit.add(g); const side = Math.sign((g.pos.x - x) * Rr.x + (g.pos.z - z) * Rr.z) || 1;
              applyHit(f, g, { dmg: o.dmg || 6, kb: 6, up: 4, ragdoll: .7, dir: new V3(F.x * .5 + Rr.x * side, 0, F.z * .5 + Rr.z * side), color: col, hitstop: .06, shake: .3 });
            }
          }
          if (u < 1 && G.state === 'play') later(0, tick); else { scene.remove(grp); g1.dispose(); g2.dispose(); m1.dispose(); m2.dispose(); }
        };
        tick();
      } }],
    });
  });

/* ===== personajes/ukyo/Skills/Code/Bola de fuego/ukFireball.js ===== */
/* Habilidad: Bola de fuego  ·  personaje: ukyo  ·  movimiento: ukFireball
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// Bola de fuego: explota al chocar y deja un charco ardiendo
CF.mover('ukFireball', function (f, o) {
    startAction(f, {
      name: 'ukFireball', bbClip: 'habilidad_4_bola', dur: .6, speedMul: .25, aim: true,
      steps: [{ at: .25, fn: () => {
        const F = fwd(f.yaw), col = o.color, ball = new THREE.Mesh(new THREE.IcosahedronGeometry(.55, 1), glowMat('#ff8a1a', .9));
        const core = new THREE.Mesh(new THREE.IcosahedronGeometry(.32, 0), new THREE.MeshBasicMaterial({ color: '#fff3c4' })); ball.add(core); ball.position.copy(front(f, 1, 1.3)); scene.add(ball);
        const vel = F.clone().multiplyScalar(24); let life = 0; sfx('fire', f.pos);
        const finish = pos => {
          explode(f, pos, 3.2, { dmg: o.dmg || 9, kb: 8, up: 8, ragdoll: .7, color: col, hitstop: .08, shake: .4 });
          const gp = new V3(pos.x, groundAt(pos.x, pos.z), pos.z); fireColumn(gp, 2, '#ff7a1a', 5); firePatch(f, gp, 3, 3.5, col);
          scene.remove(ball); ball.geometry.dispose(); ball.material.dispose(); core.geometry.dispose(); core.material.dispose();
        };
        const nd = ndt(); const tick = () => { const dt = nd();
          life += dt; ball.position.addScaledVector(vel, dt); ball.scale.setScalar(1 + .15 * Math.sin(life * 40)); ball.rotation.x += .3;
          emit(ball.position.x, ball.position.y, ball.position.z, rand(-1, 1), rand(0, 2), rand(-1, 1), Math.random() < .5 ? '#ff7a1a' : '#ffd54f', .3, .35, 0, 1);
          let hit = life > 1.2 || groundAt(ball.position.x, ball.position.z) > ball.position.y - .2 || ball.position.y < .2 || Math.hypot(ball.position.x, ball.position.z) > ARENA + 1;
          if (!hit) for (const g of enemiesOf(f)) if (g.alive && chestOf(g).distanceTo(ball.position) < 1.2) { hit = true; break; }
          if (hit) finish(ball.position.clone()); else if (G.state === 'play') later(0, tick); else { scene.remove(ball); }
        };
        tick();
      } }],
    });
  });

/* ===== personajes/ukyo/Skills/Code/Corte Solar/ukSun.js ===== */
/* Habilidad: Corte Solar  ·  personaje: ukyo  ·  movimiento: ukSun
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// Corte Solar (despierta): un arco de fuego enorme que atraviesa a todos
CF.mover('ukSun', function (f, o) {
    startAction(f, {
      name: 'ukSun', bbClip: 'despertar_corte', dur: .7, speedMul: .15, aim: true, armor: true,
      steps: [{ at: .3, fn: () => {
        const F = fwd(f.yaw), hit = new Set(), g1 = new THREE.RingGeometry(1.3, 1.9, 28, 1, -1.2, 2.4), g2 = new THREE.RingGeometry(1.65, 1.9, 28, 1, -1.2, 2.4), m1 = glowMat('#ff6a1a', .8), m2 = glowMat('#fff3c4', .95);
        const grp = new THREE.Group(), a = new THREE.Mesh(g1, m1), b = new THREE.Mesh(g2, m2); a.rotation.z = b.rotation.z = Math.PI / 2; grp.add(a, b); grp.rotation.y = f.yaw; grp.position.copy(front(f, 1.2, 1.6)); scene.add(grp);
        sfx('fire', f.pos); arcSlash(f, '#ff7a1a', { tilt: 1.4, r: 2.2, w: .8, len: 2.6, dur: .3 }); let t = 0;
        const nd = ndt(); const tick = () => { const dt = nd();
          t += dt; const sc = 1 + t * 1.2; grp.position.addScaledVector(F, 30 * dt); grp.scale.set(sc, sc, sc);
          for (let k = 0; k < 3; k++) { const an = rand(-1.2, 1.2) + Math.PI / 2, q = grp.localToWorld(new V3(Math.cos(an) * 1.7, Math.sin(an) * 1.7, 0)); emit(q.x, q.y, q.z, rand(-1, 1), rand(0, 2), rand(-1, 1), Math.random() < .5 ? '#ff7a1a' : '#ffd54f', .3, .4, 0, 1); }
          for (const g of enemiesOf(f)) if (!hit.has(g) && g.alive && chestOf(g).distanceTo(grp.position) < 2.4 * sc) {
            hit.add(g); applyHit(f, g, { dmg: o.dmg || 8, kb: 8, up: 10, ragdoll: .8, dir: F, color: '#ff7a1a', hitstop: .08, shake: .4, guardBreak: true }); impactStar(chestOf(g), '#ff7a1a', 2.2, .25);
          }
          if (t < .75 && G.state === 'play') later(0, tick); else { scene.remove(grp); g1.dispose(); g2.dispose(); m1.dispose(); m2.dispose(); }
        };
        tick();
      } }],
    });
  });

/* ===== personajes/ukyo/Skills/Code/Cuchillas arrojadizas/ukKnives.js ===== */
/* Habilidad: Cuchillas arrojadizas  ·  personaje: ukyo  ·  movimiento: ukKnives
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// Cuchillas arrojadizas: tres cuchillas; las que aciertan se quedan clavadas y vuelven a su mano atravesando otra vez
CF.mover('ukKnives', function (f, o) {
    startAction(f, {
      name: 'ukKnives', bbClip: 'habilidad_3_cuchillas', dur: .5, speedMul: .3, aim: true,
      steps: [{ at: .18, fn: () => {
        const col = o.color, n = o.count || 3, ks = [], T0 = 1.25; let T = 0;
        for (let i = 0; i < n; i++) {
          const F = fwd(f.yaw + (i - (n - 1) / 2) * .2), mesh = new THREE.Mesh(new THREE.BoxGeometry(.09, .05, .6), new THREE.MeshBasicMaterial({ color: '#e8f0ff' }));
          mesh.position.copy(front(f, .8, 1.3)); scene.add(mesh); ks.push({ mesh, dir: F, st: 'fly', t: 0, tg: null, off: null, back: false });
        }
        sfx('slash', f.pos);
        const rm = k => { k.st = 'dead'; scene.remove(k.mesh); k.mesh.geometry.dispose(); k.mesh.material.dispose(); };
        const nd = ndt(); const loop = () => { const dt = nd();
          T += dt;
          for (const k of ks) {
            if (k.st === 'dead') continue; const pos = k.mesh.position;
            if (k.st === 'fly') {
              k.t += dt; pos.addScaledVector(k.dir, 38 * dt); k.mesh.lookAt(pos.clone().add(k.dir));
              for (const g of enemiesOf(f)) if (g.alive && chestOf(g).distanceTo(pos) < 1.0) {
                k.st = 'stuck'; k.tg = g; k.off = pos.clone().sub(chestOf(g)); impactStar(pos, col, .9, .15);
                applyHit(f, g, { dmg: o.dmg || 3, stun: .3, kb: 1.5, dir: k.dir, color: col, hitstop: .04 }); break;
              }
              if (k.st === 'fly' && (k.t > .55 || groundAt(pos.x, pos.z) > pos.y)) { burst(pos, 5, col, 3, .1, .2, 0); rm(k); }
            } else if (k.st === 'stuck') {
              if (k.tg && k.tg.alive) pos.copy(chestOf(k.tg)).add(k.off);
              if (T >= T0) k.st = 'back';
            } else if (k.st === 'back') {
              const to = new V3(f.pos.x, f.pos.y + 1.2, f.pos.z).sub(pos), d = to.length();
              if (!k.back && k.tg && k.tg.alive) { k.back = true; slashLine(pos.clone(), chestOf(f), col, .25, .08); applyHit(f, k.tg, { dmg: (o.dmg || 3) * 1.4, stun: .4, kb: 4, up: 1, dir: new V3(f.pos.x - k.tg.pos.x, 0, f.pos.z - k.tg.pos.z), color: col, hitstop: .05 }); }
              if (d < 1) rm(k); else { to.multiplyScalar(1 / d); pos.addScaledVector(to, 42 * dt); k.mesh.lookAt(pos.clone().add(to)); }
            }
          }
          if (ks.some(k => k.st !== 'dead') && G.state === 'play' && T < 5) later(0, loop); else ks.forEach(k => { if (k.st !== 'dead') rm(k); });
        };
        loop();
      } }],
    });
  });

/* ===== personajes/ukyo/Skills/Code/Espada de Fénix/ukPhoenix.js ===== */
/* Habilidad: Espada de Fénix  ·  personaje: ukyo  ·  movimiento: ukPhoenix
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// Espada de Fénix (despierta): se enciende la espada: más velocidad y cada golpe quema
CF.mover('ukPhoenix', function (f, o) {
    startAction(f, {
      name: 'ukPhoenix', bbClip: 'despertar_fenix', dur: .7, speedMul: .1, aim: true, armor: true,
      steps: [{ at: .3, fn: () => {
        f.fireT = o.dur || 10; burst(chestOf(f), 40, '#ff7a1a', 9, .25, .7, -.2); ringAt(new V3(f.pos.x, f.pos.y + .1, f.pos.z), '#ff7a1a', 5, .6); lightColumn(f.pos, '#ff7a1a', 12); sfx('ult', f.pos, .7);
        if (f.isPlayer) showBanner('ESPADA DE FÉNIX', '#ff7a1a', `${Math.round(f.fireT)} s de fuego`);
      } }],
    });
  });

/* ===== personajes/ukyo/Skills/Code/Estocada/ukLunge.js ===== */
/* Habilidad: Estocada  ·  personaje: ukyo  ·  movimiento: ukLunge
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// Estocada: sale disparado con la punta al frente, atraviesa al primer rival, lo arrastra clavado y lo lanza al final
CF.mover('ukLunge', function (f, o) {
    const D = o.dist || 8; let carried = null, dist = 0, released = false;
    startAction(f, {
      name: 'ukLunge', bbClip: 'habilidad_2_estocada', dur: .75, noControl: true, armor: true, aim: true, ghost: true,
      tick: (a, t, dt) => {
        const F = fwd(f.yaw);
        if (t < .15) { f.vel.x = f.vel.z = 0; return; }
        if (dist < D) {
          f.vel.x = F.x * 30; f.vel.z = F.z * 30; dist += 30 * dt;
          if (!carried) {
            for (const g of enemiesOf(f)) if (g.alive && chestOf(g).distanceTo(front(f, 1.2, 1.1)) < 1.7) {
              carried = g; impactStar(chestOf(g), o.color, 2, .22); sfx('heavy', g.pos, .7);
              applyHit(f, g, { dmg: o.dmg || 7, stun: 1.4, kb: 0, color: o.color, guardBreak: true, hitstop: .08, shake: .4, noCounter: true }); break;
            }
          } else if (carried.alive && !carried.remote) { carried.pos.x = f.pos.x + F.x * 1.4; carried.pos.z = f.pos.z + F.z * 1.4; carried.vel.set(0, 0, 0); }
        } else if (!released) {
          released = true; f.vel.x *= .2; f.vel.z *= .2; a.t = Math.max(a.t, .5);
          if (carried && carried.alive) { applyHit(f, carried, { dmg: o.dmg2 || 5, kb: 14, up: 7, ragdoll: 1, dir: F, color: o.color, hitstop: .1, shake: .35 }); arcSlash(f, o.color, { tilt: 0, r: 1.8, len: 2.2, w: .5 }); }
        }
      },
    });
  });

/* ===== personajes/mattux/Skills/Code/Aceleración Sónica/sonBoost.js ===== */
/* Habilidad: Aceleración Sónica  ·  personaje: mattux  ·  movimiento: sonBoost
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('sonBoost', function (f, o) {
    const set = new Set();
    startAction(f, {
      name: 'sonboost', dur: 1.05, aim: true, noControl: true, lockYaw: true, ghost: true, speedMul: 0, anim: [[0, 'charge', 400], [.15, 'dash', 1100]],
      start: () => { sfx('dash', f.pos, 1); popText(chestOf(f), '¡ACELERACIÓN SÓNICA!', '#ffd23f', 22); G.fovKick = Math.max(G.fovKick, 9); },
      tick: (a, t) => {
        const F = fwd(f.yaw);
        if (t > .15 && t < .75) {
          f.vel.x = F.x * 46; f.vel.z = F.z * 46; emit(f.pos.x, f.pos.y + rand(.2, 1.6), f.pos.z, rand(-1, 1), rand(0, 1), rand(-1, 1), Math.random() < .5 ? '#ffd23f' : '#ffffff', .28, .4, 0, 3);
          if (hitArea(f, front(f, .8, 1), 1.5, { dmg: o.dmg || 10, kb: 11, up: 5, ragdoll: .8, color: '#ffd23f', set, hitstop: .06, shake: .4, guardBreak: true })) worldDamage(front(f, 1.4, 1), 3, 1, o.dmg || 10, 1.1);
        } else if (t >= .75 && !a.fin) {
          a.fin = true; a.ghost = false; f.vel.x *= .1; f.vel.z *= .1; const c = new V3(f.pos.x, f.pos.y + .6, f.pos.z);
          ringAt(new V3(c.x, c.y - .4, c.z), '#ffd23f', 6, .5); impactStar(c, '#ffffff', 2.6, .3); sfx('break', f.pos, .8);
          hitArea(f, c, 4.2, { dmg: 6, kb: 9, up: 6, ragdoll: .9, color: '#ffd23f', set: new Set(), shake: .5 }); a.anim = [[t, 'mega', 900]];
        }
      },
      onEnd: () => { f.vel.x *= .2; f.vel.z *= .2; },
    });
  });

/* ===== personajes/mattux/Skills/Code/Ataque Teledirigido/sonHoming.js ===== */
/* Habilidad: Ataque Teledirigido  ·  personaje: mattux  ·  movimiento: sonHoming
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('sonHoming', function (f, o) {
    const hit = new Set(); let tg = null, bounced = 0, st = 'jump', tt = 0;
    const next = (rng) => { let b = null, bd = rng; for (const g of enemiesOf(f)) { if (!g.alive || hit.has(g)) continue; const d = dist2d(f, g); if (d < bd) { bd = d; b = g; } } return b; };
    startAction(f, {
      name: 'sonhome', dur: 2.3, aim: true, noControl: true, speedMul: 0, anim: [[0, 'ball', 400]], spinX: 30,
      start: () => { tg = findTarget(f, 18) || next(18); sfx('jump', f.pos, 1.2); popText(chestOf(f), '¡ATAQUE TELEDIRIGIDO!', o.color, 20); f.vel.y = 9; f.onGround = false; },
      tick: (a, t, dt) => {
        tt += dt; a.spinX = 34; if (st === 'jump' && tt > .18) st = 'fly';
        if (st === 'fly') {
          if (!tg || !tg.alive) { tg = next(10); if (!tg) { if (bounced > 0 || tt > .9) { st = 'end'; } else { const F = fwd(f.yaw); f.vel.x = F.x * 16; f.vel.z = F.z * 16; if (tt > .7) st = 'end'; } return; } }
          const c = chestOf(tg), to = c.clone().sub(new V3(f.pos.x, f.pos.y + .9, f.pos.z)), d = to.length();
          if (d > .01) { to.normalize(); f.vel.x = to.x * 36; f.vel.z = to.z * 36; f.vel.y = to.y * 36; f.yaw = Math.atan2(to.x, to.z); }
          a.ghost = true; emit(f.pos.x, f.pos.y + .9, f.pos.z, rand(-.5, .5), rand(-.5, .5), rand(-.5, .5), o.color, .2, .3, 0, 3);
          if (d < 1.5) {
            hit.add(tg); const last = bounced >= 2; applyHit(f, tg, { dmg: (o.dmg || 6.5) + (last ? 3 : 0), kb: last ? 13 : 3, up: last ? 7 : 4, ragdoll: last ? 1 : .35, color: o.color, hitstop: .06, shake: .3, guardBreak: true });
            impactStar(c, '#ffffff', 2.2, .22); ringAt(c, o.color, 3, .3); sfx('heavy', f.pos, .7); worldDamage(c, 2.2, .8, o.dmg || 7, .5);
            f.vel.y = 12; f.vel.x = -(to.x) * 7; f.vel.z = -(to.z) * 7; bounced++; tt = 0; st = bounced >= 3 ? 'end' : 'bounce'; tg = null;
          }
        } else if (st === 'bounce') { if (tt > .22) { tg = next(10); st = tg ? 'fly' : 'end'; } }
        else if (st === 'end' && !a.fin) { a.fin = true; a.ghost = false; a.spinX = 0; a.anim = [[t, 'jump', 600]]; a.t = Math.max(a.t, a.dur - .35); }
      },
      onEnd: () => { f.vel.x *= .3; f.vel.z *= .3; },
    });
  });

/* ===== personajes/mattux/Skills/Code/Ciclón Sónico/sonCyclone.js ===== */
/* Habilidad: Ciclón Sónico  ·  personaje: mattux  ·  movimiento: sonCyclone
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('sonCyclone', function (f, o) {
    // Ciclón Sónico: corre en círculos a velocidad de luz, arrastra a los rivales hacia dentro y los lanza por los aires.
    const C = new V3(f.pos.x, f.pos.y, f.pos.z), R = 3.6, T0 = .3, T1 = 1.7; let hitT = 0, ang0 = Math.atan2(-fwd(f.yaw).z, -fwd(f.yaw).x), tickN = 0;
    startAction(f, {
      name: 'soncyclone', dur: 2.15, aim: false, noControl: true, armor: true, ghost: true, speedMul: 0, anim: [[0, 'charge', 300], [T0, 'dash', 1400]],
      start: () => { f.iframes = Math.max(f.iframes, .35); sfx('dash', f.pos, 1); popText(chestOf(f), '¡CICLÓN SÓNICO!', o.color, 24); ringAt(new V3(C.x, C.y + .2, C.z), o.color, R * 2.2, .45); },
      tick: (a, t, dt) => {
        if (t >= T0 && t < T1) {
          const k = (t - T0) / (T1 - T0), ang = ang0 + (t - T0) * 15, rr = R * Math.min(1, (t - T0) / .25);
          if (!f.remote) { f.pos.x = C.x + Math.cos(ang) * rr; f.pos.z = C.z + Math.sin(ang) * rr; f.vel.set(0, 0, 0); }
          f.yaw = ang + Math.PI / 2;
          for (let j = 0; j < 3; j++) { const aa = ang + rand(-1, 1) * .4, h = rand(.2, 3.4) * (.5 + k * .5); emit(C.x + Math.cos(aa) * R * rand(.7, 1.05), C.y + h, C.z + Math.sin(aa) * R * rand(.7, 1.05), -Math.sin(aa) * 7, rand(1, 4), Math.cos(aa) * 7, Math.random() < .5 ? o.color : '#ffffff', .24, .4, 0, 3); }
          // el viento arrastra a los rivales hacia el centro (menos si se alejan mucho)
          for (const g of enemiesOf(f)) { if (!g.alive || g.remote) continue; const dx = C.x - g.pos.x, dz = C.z - g.pos.z, d = Math.hypot(dx, dz); if (d < 9 && d > .8) { g.pos.x += dx / d * 5.5 * dt; g.pos.z += dz / d * 5.5 * dt; } }
          hitT -= dt; if (hitT <= 0) { hitT = .24; tickN++; sfx('swing', f.pos, .45);
            hitArea(f, new V3(C.x, C.y + 1, C.z), R + 1.6, { dmg: o.dmg || 2.4, kb: 1, up: 4, stun: .35, color: o.color, set: new Set(), hitstop: .02, shake: .12, noCounter: false });
            if (tickN % 2) ringAt(new V3(C.x, C.y + .1 + (tickN % 4) * .5, C.z), o.color, R * 2, .35);
          }
        } else if (t >= T1 && !a.fin) {
          a.fin = true; a.ghost = false; f.vel.set(0, 0, 0); a.anim = [[t, 'mega', 900]];
          const c = new V3(C.x, C.y + 1, C.z); ringAt(new V3(C.x, C.y + .1, C.z), '#ffffff', R * 3.4, .5); ringAt(new V3(C.x, C.y + .1, C.z), o.color, R * 2.6, .6); impactStar(c, '#ffffff', 3, .3); sfx('break', f.pos, .9); G.hitstop = Math.max(G.hitstop, .08);
          hitArea(f, c, R + 2.2, { dmg: 6, kb: 13, up: 10, ragdoll: 1.1, color: o.color, set: new Set(), hitstop: .1, shake: .6, guardBreak: true });
        }
      },
      onEnd: () => { f.vel.x = f.vel.z = 0; },
    });
  });

/* ===== personajes/mattux/Skills/Code/Explosión del Caos/sonBlast.js ===== */
/* Habilidad: Explosión del Caos  ·  personaje: mattux  ·  movimiento: sonBlast
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('sonBlast', function (f, o) {
    startAction(f, {
      name: 'sonblast', dur: 1.7, aim: false, noControl: true, armor: true, speedMul: 0, anim: [[0, 'castUp', 500], [.4, 'lift', 900]],
      start: () => { sfx('ult', f.pos); popText(chestOf(f), '¡EXPLOSIÓN DEL CAOS!', '#ffd23f', 26); f.iframes = Math.max(f.iframes, 1.4); },
      tick: (a, t) => {
        if (t < 1.0) {
          f.vel.y = Math.max(f.vel.y, 0) + 0; if (t > .3) f.vel.y = 3;
          for (let k = 0; k < 2; k++) { const an = rand(0, TAU), r = rand(2.5, 6) * (1 - t / 1.1); emit(f.pos.x + Math.cos(an) * r, f.pos.y + rand(0, 3), f.pos.z + Math.sin(an) * r, -Math.cos(an) * 6, rand(1, 3), -Math.sin(an) * 6, Math.random() < .5 ? '#ffd23f' : '#ffffff', .22, .5, 0, 2); }
          G.shake = Math.max(G.shake, .15);
        }
      },
      steps: [{ at: 1.05, fn: () => {
        const c = new V3(f.pos.x, f.pos.y + 1, f.pos.z); sphereFlash(c, '#ffd23f', 5, .5); ringAt(new V3(c.x, c.y - .8, c.z), '#ffd23f', 11, .7); ringAt(new V3(c.x, c.y - .8, c.z), '#ffffff', 7, .5);
        burst(c, 50, '#ffd23f', 14, .25, .7, 0); burst(c, 30, '#ffffff', 10, .2, .5, 0); impactStar(c, '#ffffff', 5, .4); sfx('break', f.pos); G.hitstop = Math.max(G.hitstop, .14);
        explode(f, c, 9.5, { dmg: o.dmg || 18, kb: 20, up: 10, ragdoll: 1.6, color: '#ffd23f', guardBreak: true, shake: 1 }); worldDamage(c, 10, 2.4, 40, 2.2);
      } }],
    });
  });

/* ===== personajes/mattux/Skills/Code/Onda Sónica/sonBoom.js ===== */
/* Habilidad: Onda Sónica  ·  personaje: mattux  ·  movimiento: sonBoom
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('sonBoom', function (f, o) {
    startAction(f, {
      name: 'sonboom', dur: .6, aim: true, speedMul: .3, anim: [[0, 'windup', 500], [.18, 'mega', 1300]],
      steps: [{ at: .2, fn: () => {
        for (const off of [-.24, 0, .24]) spawnProj(f, f.yaw + off, { color: o.color, speed: 34, size: .6, long: 2.8, range: 26, dmg: o.dmg || 6, kb: 8, up: 3, stun: .45 });
        sfx('zap', f.pos, .8); ringAt(front(f, 1.2, 1.2), o.color, 2.4, .3); burst(front(f, 1.4, 1.2), 14, '#ffffff', 8, .14, .3, 0);
      } }],
    });
  });

/* ===== personajes/mattux/Skills/Code/Spin Dash/sonSpin.js ===== */
/* Habilidad: Spin Dash  ·  personaje: mattux  ·  movimiento: sonSpin
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('sonSpin', function (f, o) {
    const sup = !!o.sup, T = sup ? .38 : .5, D = sup ? .8 : .58; let hitT = 0, set = new Set();
    startAction(f, {
      name: 'sonspin', dur: T + D + .25, aim: true, noControl: true, lockYaw: true, speedMul: 0, anim: [[0, 'ball', 500]], spinX: 14,
      start: () => { sfx('dash', f.pos, .6); popText(chestOf(f), sup ? '¡SÚPER SPIN DASH!' : '¡SPIN DASH!', o.color, 22); },
      tick: (a, t, dt) => {
        const F = fwd(f.yaw);
        if (t < T) {   // carga: gira cada vez más rápido y levanta polvo
          a.spinX = 12 + t / T * 40; f.vel.x *= .8; f.vel.z *= .8;
          if (Math.random() < .7) emit(f.pos.x - F.x * .4 + rand(-.3, .3), f.pos.y + .15, f.pos.z - F.z * .4 + rand(-.3, .3), -F.x * rand(2, 5), rand(.5, 2), -F.z * rand(2, 5), '#e8d9b0', .16, .35, .2, 2);
        } else if (t < T + D) {
          if (!a.go) { a.go = true; a.ghost = true; sfx('swing', f.pos, .8); G.fovKick = Math.max(G.fovKick, 6); ringAt(new V3(f.pos.x, f.pos.y + .8, f.pos.z), o.color, 3, .3); }
          a.spinX = 46; f.vel.x = F.x * (sup ? 38 : 27); f.vel.z = F.z * (sup ? 38 : 27);
          emit(f.pos.x, f.pos.y + rand(.3, 1.3), f.pos.z, rand(-1, 1), rand(0, 1), rand(-1, 1), Math.random() < .5 ? o.color : '#ffffff', .22, .35, 0, 3);
          hitT -= dt; if (hitT <= 0) { hitT = sup ? .17 : .26; set = new Set(); }
          if (hitArea(f, front(f, .5, .9), 1.4, { dmg: o.dmg || 7, kb: 7, up: 5, ragdoll: .55, color: o.color, set, hitstop: .03, shake: .25 })) { impactStar(front(f, .6, .9), '#ffffff', 1.6, .15); worldDamage(front(f, 1.2, .8), 2.6, .8, o.dmg || 7, .8); }
        } else if (a.go && !a.end) { a.end = true; a.ghost = false; a.spinX = 0; f.vel.x *= .2; f.vel.z *= .2; a.anim = [[t, 'idle', 500]]; }
      },
      onEnd: () => { f.vel.x *= .2; f.vel.z *= .2; },
    });
  });

/* ===== personajes/sebolla/Skills/Code/Paliza de Verity/sebBrawlA.js ===== */
/* Habilidad: Paliza de Verity  ·  personaje: sebolla  ·  movimiento: sebBrawlA
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('sebBrawlA', function (f, o) {
    startAction(f, {
      name: 'sebBrawlA', dur: 1.5, noControl: true, aim: true, armor: true, speedMul: 0, ghost: true, anim: [[0, 'run', 600]],
      start: () => { popText(chestOf(f), '¡Verity, mira esto!', '#ffd91a', 20); sfx('dash', f.pos); },
      tick: (a, t) => {
        // Only the opening rush and the short approach to a living target move the fighter.
        f.vel.x = f.vel.z = 0;
        // elige a quien ir: el mas cercano (de preferencia al frente) hasta 11 m, y se lanza hacia el aunque este lejos
        if (!a.tg || !a.tg.alive) { let bs = 1e9; a.tg = null; for (const g of enemiesOf(f)) { const d = dist2d(f, g), F0 = fwd(f.yaw), c = ((g.pos.x - f.pos.x) * F0.x + (g.pos.z - f.pos.z) * F0.z) / (d || 1); const sc = d - (c > .2 ? 3 : 0); if (d < 11 && sc < bs) { bs = sc; a.tg = g; } } }
        if (t < .5 && !a.stopped && (a.tg ? dist2d(f, a.tg) < 1.5 : enemiesOf(f).some(g => dist2d(f, g) < 1.7))) a.stopped = true;
        a.ghost = t < .5 && !a.stopped;
        if (a.ghost) {
          if (a.tg) f.yaw = yawTo(f, a.tg);
          const F = fwd(f.yaw); f.vel.x = F.x * 24; f.vel.z = F.z * 24;
          emit(f.pos.x, f.pos.y + rand(.3, 1.6), f.pos.z, rand(-1, 1), rand(0, 1), rand(-1, 1), '#ffd91a', .2, .3, 0, 3);
        } else if (t >= .5 && t < 1.3) {
          let n = null, bd = 7;
          for (const g of enemiesOf(f)) { const d = dist2d(f, g); if (d < bd) { bd = d; n = g; } }
          if (n) {
            const dx = n.pos.x - f.pos.x, dz = n.pos.z - f.pos.z; f.yaw = Math.atan2(dx, dz);
            if (bd > 1.3) { f.vel.x = dx / bd * 14; f.vel.z = dz / bd * 14; }
          }
        }
      },
      onEnd: () => { f.vel.x = f.vel.z = 0; if (f.verity) f.verity.ov = null; },
      steps: [
        ...[.4, .52, .64, .76, .88].map(at => ({ at, fn: () => { hitArea(f, front(f, 1.5, 1.1), 2.2, { dmg: 1.7, stun: .45, kb: .5, color: '#ffd91a', hitstop: .03, shake: .12 }); fistFx(f, '#ffd91a'); sfx('hit', f.pos, .6); } })),
        { at: 1.0, fn: () => { verityGo(f, () => front(f, 1.7, 1.7), .35, 1.4, 'angry'); const c = front(f, 1.7, 1.1); if (hitArea(f, c, 2.4, { dmg: 3, stun: .5, kb: 1, color: '#ffd91a', hitstop: .06, shake: .25 })) { popText(c, '¡CABEZAZO!', '#ffd91a', 20); impactStar(c, '#ffd91a', 2, .2); } } },
        { at: 1.2, fn: () => { verityGo(f, null, 0); if (f.verity) f.verity.ov = null; const c = front(f, 1.5, 1.1); if (hitArea(f, c, 2.5, { dmg: 6, kb: 2, up: 14, ragdoll: 1.2, rag: 1.5, color: '#ffd91a', guardBreak: true, hitstop: .1, shake: .45 })) { ringAt(c, '#ffd91a', 2.6, .35); burst(c, 18, '#ffd91a', 9, .2, .5, .3); } sfx('heavy', f.pos); } },
      ],
    });
  });

/* ===== personajes/sebolla/Skills/Code/Parry/sebParry.js ===== */
/* Habilidad: Parry  ·  personaje: sebolla  ·  movimiento: sebParry
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// Parry: ventana corta, el contraataque lo hace applyHit con sebCounter
CF.mover('sebParry', function (f, o) {
    startAction(f, {
      name: 'sebParry', dur: .75, noControl: true, speedMul: 0, sebParry: true, aim: true, anim: [[0, 'block', 400]],
      start: () => { popText(chestOf(f), '¡Parry!', '#ffd91a', 18); ringAt(new V3(f.pos.x, f.pos.y + .1, f.pos.z), '#ffd91a', 2, .3); verityGo(f, () => front(f, .9, 1.6), .55, 1, 'angry'); },
      tick: (a, t) => { a.sebParry = t < .5; },
    });
  });

/* ===== personajes/sebolla/Skills/Code/Pelota de Verity/sebBallA.js ===== */
/* Habilidad: Pelota de Verity  ·  personaje: sebolla  ·  movimiento: sebBallA
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('sebBallA', function (f, o) {
    let tg = null;
    startAction(f, {
      name: 'sebBallA', dur: 1.6, noControl: true, aim: true, armor: true, speedMul: 0,
      start: () => popText(chestOf(f), '¡Pelota!', '#ffd91a', 22),
      // antes de patear se lanza hacia el rival mas cercano (hasta 9 m) para llegar a el
      tick: (a, t) => {
        if (t < .25) {
          if (!a.tg || !a.tg.alive) { let bd = 9; a.tg = null; for (const g of enemiesOf(f)) { const d = dist2d(f, g); if (d < bd) { bd = d; a.tg = g; } } }
          if (a.tg && dist2d(f, a.tg) > 1.5) { f.yaw = yawTo(f, a.tg); const F = fwd(f.yaw); f.vel.x = F.x * 22; f.vel.z = F.z * 22; a.ghost = true; } else a.ghost = false;
        } else a.ghost = false;
      },
      steps: [
        { at: .25, fn: () => { const c = front(f, 1.5, 1.0); tg = enemiesOf(f).filter(g => chestOf(g).distanceTo(c) < 3.2).sort((p, q) => chestOf(p).distanceTo(c) - chestOf(q).distanceTo(c))[0] || null; if (hitArea(f, c, 2.5, { dmg: 4, up: 13, kb: 0, stun: 1.5, color: '#ffd91a', hitstop: .07, shake: .3 })) { impactStar(c, '#ffffff', 2.4, .25); sfx('heavy', c); } } },
        { at: .95, fn: () => { if (!tg || !tg.alive) return; verityGo(f, () => new V3(tg.pos.x, tg.pos.y + 4.5, tg.pos.z), .5, 1.7, 'angry'); popText(chestOf(f), '¡Remata, Verity!', '#ffd91a', 20); } },
        { at: 1.2, fn: () => {
          if (!tg || !tg.alive) return; verityGo(f, () => new V3(tg.pos.x, tg.pos.y + 1.8, tg.pos.z), .3, 2, 'angry');
          if (applyHit(f, tg, { dmg: 5, stun: 1, kb: 0, color: '#ffd91a', hitstop: .09, shake: .4 }) && !tg.remote) tg.vel.y = -36;
          const T = tg; later(.2, () => { if (!T.alive) return; const c = new V3(T.pos.x, T.pos.y + .8, T.pos.z); explode(f, c, 3.2, { dmg: 4, kb: 6, up: 8, ragdoll: .9, color: '#ffd91a', guardBreak: true, hitstop: .08, shake: .5 }); if (f.verity) f.verity.ov = null; });
        } },
      ],
      onEnd: () => { if (f.verity) f.verity.ov = null; },
    });
  });

/* ===== personajes/sebolla/Skills/Code/Sándwich/sebSandA.js ===== */
/* Habilidad: Sándwich  ·  personaje: sebolla  ·  movimiento: sebSandA
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('sebSandA', function (f, o) {
    let tg = null;
    const dirTo = () => new V3(tg.pos.x - f.pos.x, 0, tg.pos.z - f.pos.z).normalize();
    const push = (d, k) => { if (tg && !tg.remote) { tg.pos.x += d.x * k; tg.pos.z += d.z * k; } };
    const behind = () => { const d = dirTo(); return new V3(tg.pos.x + d.x * 2.2, tg.pos.y + 1.7, tg.pos.z + d.z * 2.2); };
    const front2 = () => { const d = dirTo(); return new V3(tg.pos.x - d.x * 1.0, tg.pos.y + 1.7, tg.pos.z - d.z * 1.0); };
    startAction(f, {
      name: 'sebSandA', dur: 1.8, noControl: true, aim: true, armor: true, speedMul: 0,
      start: () => popText(chestOf(f), '¡Sándwich!', '#ffd91a', 22),
      // se acerca al rival (hasta 9 m) mientras Verity se coloca detras de el
      tick: (a, t) => {
        if (t < .4) {
          if (!a.tg || !a.tg.alive) { let bd = 9; a.tg = null; for (const g of enemiesOf(f)) { const d = dist2d(f, g); if (d < bd) { bd = d; a.tg = g; } } }
          if (a.tg && dist2d(f, a.tg) > 2) { f.yaw = yawTo(f, a.tg); const F = fwd(f.yaw); f.vel.x = F.x * 20; f.vel.z = F.z * 20; a.ghost = true; } else a.ghost = false;
        } else a.ghost = false;
      },
      steps: [
        { at: .1, fn: () => { const c = front(f, 1.6, 1.0); tg = (f.action && f.action.tg && f.action.tg.alive ? f.action.tg : null) || enemiesOf(f).filter(g => chestOf(g).distanceTo(c) < 9).sort((p, q) => chestOf(p).distanceTo(c) - chestOf(q).distanceTo(c))[0] || null; if (tg) { verityGo(f, behind, .9, 1.4, 'happy'); ringAt(new V3(tg.pos.x, tg.pos.y + .1, tg.pos.z), '#ffd91a', 2.5, .4); sfx('tp', tg.pos); } } },
        ...[.4, 1.15].map(at => ({ at, fn: () => { if (!tg || !tg.alive) return; const d = dirTo(); if (applyHit(f, tg, { dmg: 3, stun: .65, kb: 0, color: '#ffd91a', hitstop: .06, shake: .2 })) { push(d, 1.2); fistFx(f, '#ffd91a'); impactStar(chestOf(tg), '#ffffff', 1.8, .2); } } })),
        ...[.8, 1.45].map(at => ({ at, fn: () => { if (!tg || !tg.alive) return; const d = dirTo(); verityGo(f, front2, .35, 1.5, 'angry'); if (applyHit(f, tg, { dmg: 3, stun: .65, kb: 0, color: '#ffd91a', hitstop: .06, shake: .2 })) { push(d, -1.2); impactStar(chestOf(tg), '#ffd91a', 1.8, .2); } } })),
        { at: 1.65, fn: () => { if (!tg || !tg.alive) return; verityGo(f, () => front(f, 1.2, 1.7), .3, 1.5, 'angry'); const c = chestOf(tg); explode(f, c, 3.2, { dmg: 6, kb: 6, up: 10, ragdoll: .9, color: '#ffd91a', guardBreak: true, hitstop: .09, shake: .45 }); popText(c, '¡CLAP!', '#ffd91a', 24); } },
      ],
      onEnd: () => { if (f.verity) f.verity.ov = null; },
    });
  });

/* ===== personajes/sebolla/Skills/Code/Verity Gigante/sebMount.js ===== */
/* Habilidad: Verity Gigante  ·  personaje: sebolla  ·  movimiento: sebMount
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// Verity Gigante: transformación, subida y montura
CF.mover('sebMount', function (f, o) {
    if (f.mount) return false;
    startAction(f, {
      name: 'sebMount', dur: 2.6, noControl: true, armor: true, speedMul: 0, aim: true, anim: [[0, 'castUp', 500]],
      start: () => {
        const F = fwd(f.yaw), M = f.mount = Object.assign(makeGiantVerity(), { phase: 'morph', t: 0, dur: o.dur || 12, pos: clampArena(new V3(f.pos.x + F.x * 5, 0, f.pos.z + F.z * 5), 3), yaw: f.yaw, ph: 0, mv: 0, sign: 1, charge: 0, chargeCd: 0, wdT: 0, chT: 0, from: null });
        M.pos.y = 0; M.g.scale.set(.02, .02, .02); scene.add(M.g); f.iframes = Math.max(f.iframes, 3);
        popText(chestOf(f), '¡Verity, ven!', '#ffd91a', 24); sfx('ult', M.pos); ringAt(new V3(M.pos.x, .1, M.pos.z), '#ffd91a', 6, .8); G.shake = Math.max(G.shake, .4);
      },
    });
  });

/* ===== personajes/randi/Skills/Code/Capitán Perú/randiMahoraga.js ===== */
/* Habilidad: Capitán Perú  ·  personaje: randi  ·  movimiento: randiMahoraga
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// La gran invocación: solo si hay un rival cerca; gasta 12 s del despertar (en Jujutsu Shenanigans gasta el 40 % de la barra)
CF.mover('randiMahoraga', function (f, o) {
    const tg = enemiesOf(f).filter(g => dist2d(f, g) < 9).sort((a, b) => dist2d(f, a) - dist2d(f, b))[0];
    if (!tg || f.awak < 4 || f.capRandi) { if (f.isPlayer) popText(chestOf(f), f.capRandi ? 'Ya está invocado' : f.awak < 4 ? 'Poco despertar' : 'Acércate a un rival', '#ffb3b8', 18); return false; }
    if (!(G.rules.ultInf && f.isPlayer)) f.awak = Math.max(.5, f.awak - 12); randiSummon(f, tg);
  });

/* ===== personajes/randi/Skills/Code/Cuyes Bomba/randiCuyes.js ===== */
/* Habilidad: Cuyes Bomba  ·  personaje: randi  ·  movimiento: randiCuyes
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('randiCuyes', function (f, o) {
    startAction(f, {
      name: 'randiCuyes', dur: .7, speedMul: .3, aim: true, anim: [[0, 'throw', 500]],
      start: () => popText(chestOf(f), '¡Cuyes!', '#d9a05b', 20),
      steps: [{ at: .3, fn: () => { for (let i = 0; i < 4; i++) randiCuy(f, (i - 1.5) * .3, o); sfx('whoosh', f.pos); } }],
    });
  });

/* ===== personajes/randi/Skills/Code/Cóndor de los Andes/randiCondor.js ===== */
/* Habilidad: Cóndor de los Andes  ·  personaje: randi  ·  movimiento: randiCondor
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('randiCondor', function (f, o) {
    const tg = findTarget(f, 24), F = fwd(f.yaw), dest = tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 10, f.pos.y, f.pos.z + F.z * 10);
    clampArena(dest, 1.5);
    startAction(f, {
      name: 'randiCondor', dur: 1.0, speedMul: .25, aim: true, anim: [[0, 'castUp', 500]],
      start: () => popText(chestOf(f), '¡CÓNDOR!', '#ffd23f', 24),
      steps: [{ at: .3, fn: () => randiCondorFly(f, dest, o) }],
    });
  });

/* ===== personajes/randi/Skills/Code/Estampida Andina/randiLlamas.js ===== */
/* Habilidad: Estampida Andina  ·  personaje: randi  ·  movimiento: randiLlamas
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('randiLlamas', function (f, o) {
    const F = fwd(f.yaw), R = rightOf(f.yaw), llamas = [], pick = [0, 2, 3];
    const clear = () => { for (const L of llamas) if (L.g.parent) L.g.parent.remove(L.g); llamas.length = 0; };
    startAction(f, {
      name: 'randiLlamas', dur: 2.3, aim: true, speedMul: .3, anim: [[0, 'windup', 700], [.3, 'mega', 1500]],
      start: () => { popText(chestOf(f), '¡ESTAMPIDA ANDINA!', '#ffd23f', 24); sfx('dash', f.pos); },
      steps: [{ at: .35, fn: () => {
        sfx('fire', f.pos, .6); ringAt(new V3(f.pos.x, f.pos.y + .1, f.pos.z), '#ffd23f', 4, .5);
        for (let i = 0; i < 5; i++) {
          const off = (i - 2) * 1.9, g = DOM_ANIMALS[pick[i % 3]](); g.scale.setScalar(.8);
          const p = new V3(f.pos.x + F.x * 1.5 + R.x * off, f.pos.y + 1, f.pos.z + F.z * 1.5 + R.z * off);
          g.position.set(p.x, groundAt(p.x, p.z), p.z); g.rotation.y = Math.atan2(F.x, F.z); scene.add(g); llamas.push({ g, p, set: new Set(), ph: rand(0, 6), k: 0 });
          burst(p, 8, '#e8d9b0', 5, .14, .4, .3);
        }
      } }],
      tick: (a, t, dt) => {
        for (const L of llamas) {
          L.p.x += F.x * 21 * dt; L.p.z += F.z * 21 * dt; L.ph += dt * 15; L.k += dt;
          L.g.position.set(L.p.x, groundAt(L.p.x, L.p.z) + Math.abs(Math.sin(L.ph)) * .28, L.p.z);
          if (Math.random() < .5) emit(L.p.x + rand(-.5, .5), L.g.position.y + .1, L.p.z + rand(-.5, .5), rand(-1, 1), rand(.5, 2), rand(-1, 1), '#d8d0c0', .18, .4, .2, 2);
          if (hitArea(f, L.p, 1.5, { dmg: o.dmg || 6, kb: 9, up: 8, ragdoll: .8, stun: .4, color: '#ffd23f', set: L.set, hitstop: .04, shake: .3 })) { impactStar(L.p, '#ffd23f', 1.8, .2); }
          if (L.k > .22) { L.k = 0; worldDamage(L.p, 2.6, .8, 9, 1); }
        }
        if (t > 1.9 && llamas.length) clear();
      },
      onEnd: clear,
    });
  });

/* ===== personajes/randi/Skills/Code/Paloma Mensajera/randiPaloma.js ===== */
/* Habilidad: Paloma Mensajera  ·  personaje: randi  ·  movimiento: randiPaloma
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('randiPaloma', function (f, o) {
    startAction(f, {
      name: 'randiPaloma', dur: .55, speedMul: .3, aim: true, anim: [[0, 'throw', 500]],
      start: () => popText(chestOf(f), '¡Paloma mensajera!', '#e6ecf2', 20),
      steps: [{ at: .2, fn: () => { jlPigeon(f, 0, { dmg: o.dmg || 3.2, marks: 2, fast: true }); sfx('whoosh', f.pos); } }],
    });
  });

/* ===== personajes/randi/Skills/Code/Perros Viringos/randiPerros.js ===== */
/* Habilidad: Perros Viringos  ·  personaje: randi  ·  movimiento: randiPerros
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('randiPerros', function (f, o) {
    startAction(f, {
      name: 'randiPerros', dur: .85, speedMul: .25, aim: true, anim: [[0, 'point', 500]],
      start: () => popText(chestOf(f), '¡Perros viringos!', '#e6b8b8', 22),
      steps: [{ at: .35, fn: () => { randiDog(f, -1, 9); randiDog(f, 1, 9); sfx('whoosh', f.pos); } }],
    });
  });

/* ===== personajes/randi/Skills/Code/Pisco Sour/randiPisco.js ===== */
/* Habilidad: Pisco Sour  ·  personaje: randi  ·  movimiento: randiPisco
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('randiPisco', function (f, o) {
    startAction(f, {
      name: 'randiPisco', dur: .85, speedMul: .3, anim: [[0, 'castUp', 500]],
      start: () => popText(chestOf(f), '¡Un pisco sour!', '#ffe9a0', 22),
      steps: [{ at: .5, fn: () => {
        f.pisco = o.dur || 7; f.hp = Math.min(f.maxHp, f.hp + 6);
        burst(chestOf(f), 34, '#ffe9a0', 9, .2, .6, .4); ringAt(new V3(f.pos.x, f.pos.y + .1, f.pos.z), '#ffd23f', 3, .5);
        popText(chestOf(f), '¡CHISPEADO!', '#ffd23f', 26); sfx('dash', f.pos);
      } }],
    });
  });

/* ===== personajes/randi/Skills/Code/Tinku/randiTinku.js ===== */
/* Habilidad: Tinku  ·  personaje: randi  ·  movimiento: randiTinku
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('randiTinku', function (f, o) {
    startAction(f, {
      name: 'randiTinku', dur: 1.1, noControl: true, speedMul: 0, anim: [[0, 'castUp', 500]],
      start: () => popText(chestOf(f), '¡TINKU!', '#ffd23f', 28),
      steps: [{ at: .5, fn: () => randiTinku(f) }],
    });
  });

/* ===== personajes/capitan/Skills/Code/Rueda de Adaptación/capAdapt.js ===== */
/* Habilidad: Rueda de Adaptación  ·  personaje: capitan  ·  movimiento: capAdapt
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// Rueda de Adaptación (como el modo defensa de Mahoraga): el próximo golpe que reciba lo cura y lo adapta a ese rival
CF.mover('capAdapt', function (f, o) {
    startAction(f, {
      name: 'capAdapt', dur: .45, speedMul: .4, anim: [[0, 'vpose', 500]],
      start: () => { f.capDef = 3.5; popText(chestOf(f), '¡Modo defensa!', '#ffd23f', 22); ringAt(new V3(f.pos.x, f.pos.y + .1, f.pos.z), '#ffd23f', 3.5, .5); sfx('tp', f.pos); f.wheelPulse = 1; },
    });
  });

/* ===== personajes/jesuluto/Skills/Code/Clipazo/jlClippy.js ===== */
/* Habilidad: Clipazo  ·  personaje: jesuluto  ·  movimiento: jlClippy
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// «Clipazo»: Clippy sale disparado a por el rival, lo golpea y vuelve emocionado (ayuda más durante unos segundos)
CF.mover('jlClippy', function (f, o) {
    const tg = findTarget(f, 22);
    startAction(f, {
      name: 'jlClippy', dur: .9, speedMul: .3, aim: true, anim: [[0, 'castUp', 500], [.3, 'point', 500]],
      start: () => { jlScreen(f, 'clippy', 1.6); if (f.clippy) f.clippy.say('¡Parece que estás atacando!'); },
      steps: [{ at: .25, fn: () => {
        const c = f.clippy; if (!c) return; const dest = tg ? chestOf(tg) : front(f, 9, 1.4), from = c.pos.clone(), t0 = G.time;
        c.ov = { until: G.time + .95, sc: 1.9, mood: 'angry', pos: () => { const u = clamp((G.time - t0) / .35, 0, 1), bk = clamp((G.time - t0 - .5) / .4, 0, 1), e = u < 1 ? u : 1 - bk; return new V3(from.x + (dest.x - from.x) * e, from.y + (dest.y - from.y) * e + Math.sin(u * Math.PI) * .8, from.z + (dest.z - from.z) * e); } };
        f.jlFury = G.time + (o.dur || 6);
        later(.33, () => { if (G.state !== 'play') return; explode(f, dest, 2.6, { dmg: o.dmg || 8, stun: .9, kb: 9, up: 5, ragdoll: .5, color: '#00a8ff', hitstop: .07, shake: .3 }); popText(dest, '¡Clip!', '#ffffff', 24); animeHitFlare(dest, fwd(f.yaw), '#00d4ff', { heavy: true, size: 2.2, cross: true }); animeNeedles(dest, '#ff2ae0', { n: 8, speed: 13, len: 1.15, dur: .24 }); jlSpawnErrorPopup3D(dest.clone().add(new V3(0, .9, 0)), { kind: 'warn', scale: .55, dur: .55, quiet: true }); sfx('hit', dest); });
      } }],
    });
  });

/* ===== personajes/jesuluto/Skills/Code/Clippy Gigante/jlGiant.js ===== */
/* Habilidad: Clippy Gigante  ·  personaje: jesuluto  ·  movimiento: jlGiant
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('jlGiant', function (f, o) {
    const tg = findTarget(f, 22), F = fwd(f.yaw), dest = tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 10, 0, f.pos.z + F.z * 10);
    clampArena(dest, 1.5); dest.y = groundAt(dest.x, dest.z);
    startAction(f, {
      name: 'jlGiant', dur: 1.3, speedMul: .15, aim: true, anim: [[0, 'point', 500]],
      start: () => { jlScreen(f, 'clippy', 1.6); if (f.clippy) f.clippy.say('¡Parece que vas a perder!'); warnCircle(dest, 5, '#0078d7', 1.0); },
      steps: [
        { at: .25, fn: () => {
          const c = f.clippy; if (!c) return; const from = c.pos.clone(), t0 = G.time;
          c.ov = { until: G.time + 1.1, sc: 3.4, mood: 'angry', pos: () => { const u = clamp((G.time - t0 - .1) / .55, 0, 1); return new V3(from.x + (dest.x - from.x) * u, from.y + (dest.y + 2.2 - from.y) * u + Math.sin(u * Math.PI) * 3, from.z + (dest.z - from.z) * u); } };
        } },
        { at: .95, fn: () => {
          const c = new V3(dest.x, dest.y + 1, dest.z); explode(f, c, 5, { dmg: o.dmg || 13, kb: 13, up: 9, ragdoll: 1.2, color: '#0095ff', guardBreak: true, hitstop: .12, shake: .6 });
          popText(c, '¡CLIC!', '#ffffff', 28); animePierce(new V3(dest.x, dest.y + .1, dest.z), new V3(0, 1, 0), '#00d4ff', { len: 10, r: 1.6, dur: .4, needles: 12 }); animeHitFlare(c, fwd(f.yaw), '#ff2ae0', { heavy: true, size: 2.8, cross: true }); jlSpawnErrorPopup3D(c.clone().add(new V3(0, 1.3, 0)), { kind: 'bsod', scale: .85, dur: .75, quiet: true }); sfx('boom', dest);
        } }],
    });
  });

/* ===== personajes/jesuluto/Skills/Code/Ctrl + Z/jlUndo.js ===== */
/* Habilidad: Ctrl + Z  ·  personaje: jesuluto  ·  movimiento: jlUndo
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('jlUndo', function (f, o) {
    startAction(f, {
      name: 'jlUndo', dur: .55, speedMul: 0, armor: true, anim: [[0, 'charge', 500]],
      start: () => { jlScreen(f, 'undo', 1.2); popText(chestOf(f), 'Ctrl + Z', '#7ad7ff', 26); ringAt(new V3(f.pos.x, f.pos.y + .1, f.pos.z), '#7ad7ff', 3, .4); },
      steps: [{ at: .3, fn: () => {
        const h = f.jlHist, snap = h && h[0]; if (!snap) return;
        explode(f, chestOf(f), 3.4, { dmg: 4, stun: .5, kb: 8, up: 3, color: '#0078d7', hitstop: .04, shake: .2 });   // la «copia» que deja atrás estalla
        ghost(f, '#0078d7', .6, .45);
        const heal = Math.max(10, (snap.hp - f.hp) * .6); if (!f.remote) { f.pos.set(snap.x, snap.y, snap.z); f.vel.set(0, 0, 0); f.hp = Math.min(f.maxHp, f.hp + heal); }
        f.jlHist = [];
        ghost(f, '#00b4ff', .6, .45); animeNeedles(chestOf(f), '#00d4ff', { n: 10, speed: 11, len: 1.1, dur: .28 }); jlSpawnErrorPopup3D(chestOf(f).clone().add(new V3(0, 1.0, 0)), { kind: 'glitch', scale: .62, dur: .6, quiet: true }); ringAt(new V3(f.pos.x, f.pos.y + .1, f.pos.z), '#7ad7ff', 4, .45); sfx('tp', f.pos);
        popText(chestOf(f), '+' + Math.round(heal), '#7dff6a', 22);
      } }],
    });
  });

/* ===== personajes/jesuluto/Skills/Code/Formatear C/jlFormat.js ===== */
/* Habilidad: Formatear C:  ·  personaje: jesuluto  ·  movimiento: jlFormat
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('jlFormat', function (f, o) {
    const R = o.r || 6.2; let pct = 0;
    startAction(f, {
      name: 'jlFormat', dur: 1.9, speedMul: .12, armor: true, anim: [[0, 'charge', 500], [.5, 'vpose', 800]],
      start: () => { jlScreen(f, 'load', 2.0); animeVortex(f, '#0095ff', { r: R * .48, h: 2.6, dur: 1.65 }); popText(chestOf(f), 'Formateando C:\\ …', '#7ad7ff', 22); warnCircle(new V3(f.pos.x, groundAt(f.pos.x, f.pos.z), f.pos.z), R, '#0078d7', 1.7); sfx('zap', f.pos); },
      tick: (a, t) => {
        const k = clamp(t / 1.65, 0, 1), np = Math.floor(k * 10) * 10;
        if (np !== pct) { pct = np; popText(new V3(f.pos.x, f.pos.y + 2.4, f.pos.z), pct + ' %', '#7ad7ff', 16); sfx('select', f.pos, .5); jlSpawnErrorPopup3D(new V3(f.pos.x + rand(-1.8, 1.8), f.pos.y + rand(.8, 2.2), f.pos.z + rand(-1.8, 1.8)), { kind: np >= 60 ? 'glitch' : 'warn', scale: .46, dur: .45, quiet: true }); }
        if (Math.random() < .5) { const an = rand(0, TAU), rr = R * rand(.3, 1); animeNeedles(new V3(f.pos.x + Math.cos(an) * rr, f.pos.y + .3, f.pos.z + Math.sin(an) * rr), Math.random() < .35 ? '#ff2ae0' : '#00d4ff', { n: 1, dir: new V3(0, 1, 0), speed: 10, len: .9, spread: .25, dur: .22 }); }
      },
      steps: [{ at: 1.65, fn: () => {
        const c = new V3(f.pos.x, f.pos.y + 1, f.pos.z); popText(chestOf(f), '¡100 %!', '#ffffff', 26);
        explode(f, c, R, { dmg: o.dmg || 11, kb: 12, up: 7, ragdoll: .9, stun: .8, color: '#0095ff', guardBreak: true, hitstop: .1, shake: .5 });
        animePierce(new V3(f.pos.x, f.pos.y + .1, f.pos.z), new V3(0, 1, 0), '#00d4ff', { len: 12, r: 1.8, dur: .45, needles: 14 });
        animeHitFlare(c, fwd(f.yaw), '#ff2ae0', { heavy: true, size: 3.1, cross: true });
        sfx('boom', f.pos);
      } }],
    });
  });

/* ===== personajes/jesuluto/Skills/Code/Lluvia de Errores/jlRain.js ===== */
/* Habilidad: Lluvia de Errores  ·  personaje: jesuluto  ·  movimiento: jlRain
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('jlRain', function (f, o) {
    const tg = findTarget(f, 24), F = fwd(f.yaw), c0 = tg ? new V3(tg.pos.x, 0, tg.pos.z) : new V3(f.pos.x + F.x * 9, 0, f.pos.z + F.z * 9);
    clampArena(c0, 3); c0.y = groundAt(c0.x, c0.z);
    startAction(f, {
      name: 'jlRain', dur: .8, speedMul: .2, aim: true, anim: [[0, 'castUp', 700]],
      start: () => { jlScreen(f, 'error', 2.6); animeSlash(f, '#00d4ff', { tilt: .2, r: 2.2, w: .5, len: 2.6, dur: .24 }); warnCircle(c0, 6.4, '#0078d7', 2.8); sfx('zap', f.pos); popText(chestOf(f), 'Error 0x80004005', '#7ad7ff', 20); },
      steps: [{ at: .3, fn: () => {
        let n = 0; const spawn = () => { if (n >= 16 || G.state !== 'play') return; n++; const a = rand(0, TAU), r = Math.sqrt(Math.random()) * 6; jlFallWindow(f, c0.x + Math.cos(a) * r, c0.z + Math.sin(a) * r, o); later(.14, spawn); };
        spawn();
      } }],
    });
  });

/* ===== personajes/jesuluto/Skills/Code/No Responde/jlWave.js ===== */
/* Habilidad: No Responde  ·  personaje: jesuluto  ·  movimiento: jlWave
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
// «No responde»: una barra de progreso gigante avanza y deja congelado (y sin guardia) a quien toca
CF.mover('jlWave', function (f, o) {
    startAction(f, {
      name: 'jlWave', dur: .85, speedMul: .15, aim: true, anim: [[0, 'castUp', 600], [.3, 'point', 500]],
      start: () => { jlScreen(f, 'load', 2.4); popText(chestOf(f), 'Instalando actualización…', '#7ad7ff', 20); },
      steps: [{ at: .35, fn: () => {
        const yaw = f.yaw, dir = new V3(Math.sin(yaw), 0, Math.cos(yaw)), geo = new THREE.BoxGeometry(7.4, .75, .4), mat = new THREE.MeshBasicMaterial({ map: jlBarTex(), transparent: true, opacity: .96 }), mesh = new THREE.Mesh(geo, mat), hit = new Set(), nd = ndt(); let life = 0;
        mesh.position.copy(front(f, 1.6, 1.2)); mesh.rotation.y = yaw; scene.add(mesh); sfx('beam', f.pos, .8);
        animeSlash(f, '#00d4ff', { tilt: 0, r: 2.8, w: .55, len: 3.4, dur: .24 });
        const end = () => { scene.remove(mesh); geo.dispose(); mat.dispose(); };
        const tick = () => {
          const dt = nd(); life += dt; mesh.position.addScaledVector(dir, 26 * dt); mesh.scale.y = 1 + Math.sin(life * 22) * .06;
          emit(mesh.position.x + rand(-3.5, 3.5) * Math.cos(yaw), mesh.position.y + rand(-.3, .6), mesh.position.z - rand(-3.5, 3.5) * Math.sin(yaw), 0, rand(.5, 2), 0, Math.random() < .35 ? '#ff2ae0' : '#7ad7ff', .14, .35, 0, 1);
          for (const g of enemiesOf(f)) {
            if (hit.has(g)) continue; const q = chestOf(g).sub(mesh.position), along = q.dot(dir), side = Math.abs(q.x * dir.z - q.z * dir.x);
            if (Math.abs(along) < 1.3 && side < 3.9) { hit.add(g); applyHit(f, g, { dmg: o.dmg || 7, stun: 1.6, freeze: 1.6, kb: 3, color: '#0095ff', guardBreak: true, hitstop: .08, shake: .3 }); popText(chestOf(g), 'No responde', '#ffffff', 20); animeHitFlare(chestOf(g), dir, '#00d4ff', { heavy: true, size: 2.0, cross: true }); jlSpawnErrorPopup3D(chestOf(g).clone().add(new V3(0, 1.0, 0)), { kind: 'bsod', scale: .62, dur: .6, quiet: true }); sfx('ice', g.pos); }
          }
          if (life > 1.05 || groundAt(mesh.position.x, mesh.position.z) > 1.6) { end(); return; }
          if (G.state === 'play') later(0, tick); else end();
        };
        later(0, tick);
      } }],
    });
  });

/* ===== personajes/jesuluto/Skills/Code/Ventanas de Error/jlError.js ===== */
/* Habilidad: Ventanas de Error  ·  personaje: jesuluto  ·  movimiento: jlError
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js.
   Puedes usar cualquier función del juego (startAction, applyHit, hitArea, ...) como si estuvieras dentro de js/game.js. */
CF.mover('jlError', function (f, o) {
    startAction(f, {
      name: 'jlError', dur: .8, speedMul: .3, aim: true, anim: [[0, 'castUp', 400], [.25, 'point', 500]],
      start: () => jlScreen(f, 'error', 1.5),
      steps: [0, .13, .26, .46].map((t, i) => ({ at: .18 + t, fn: () => { sfx('zap', f.pos); animeSlash(f, i === 3 ? '#ff2ae0' : '#00b4ff', { tilt: i % 2 ? -.3 : .25, r: 1.8 + i * .15, w: .4, len: 2.0, dur: .18, dir: i % 2 ? -1 : 1 }); jlLaunchWindow(f, f.yaw + (i === 3 ? 0 : (i - 1) * .32), o, i === 3); } })),
    });
  });

/* ===== personajes/sunn/Skills/Code/Armadura Reforzada/sunnShield.js ===== */
/* Habilidad: Armadura Reforzada  ·  personaje: sunn  ·  movimiento: sunnShield
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js. */
CF.mover('sunnShield', function (f, o) {
  startAction(f, { name: 'sunnShield', dur: .9, aim: false, speedMul: .4, anim: [[0, 'charge', 500], [.4, 'castUp', 700]] });
  f.hp = Math.min(f.maxHp, f.hp + (o.heal || 18)); f.iframes = Math.max(f.iframes, o.time || 2.5);
  ringAt(new V3(f.pos.x, f.pos.y + .3, f.pos.z), '#7df9ff', 3, .6); lightColumn(f.pos, '#7df9ff', 8); popText(chestOf(f), 'ARMADURA REFORZADA', '#7df9ff', 22); sfx('ult', f.pos, .6);
  for (let i = 0; i < 12; i++) later(i * .2, () => { if (f.alive && f.iframes > 0) burst(chestOf(f), 5, '#7df9ff', 4, .3, .4, .2); });
});

/* ===== personajes/sunn/Skills/Code/Enjambre de Drones/sunnDrones.js ===== */
/* Habilidad: Enjambre de Drones  ·  personaje: sunn  ·  movimiento: sunnDrones
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js. */
CF.mover('sunnDrones', function (f, o) {
  const N = o.n || 10, drones = [], g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0x9d6bff }), core = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let i = 0; i < 4; i++) { const d = new THREE.Group(); d.add(new THREE.Mesh(new THREE.BoxGeometry(.32, .12, .32), mat), new THREE.Mesh(new THREE.BoxGeometry(.14, .16, .14), core)); g.add(d); drones.push(d); }
  scene.add(g); let t = 0; const life = .4 + N * .45 + .6, iv = setInterval(() => { t += .016; if (!f.alive || t > life || G.state !== 'play') { clearInterval(iv); scene.remove(g); return; } drones.forEach((d, i) => { const a = t * 3 + i * Math.PI / 2; d.position.set(f.pos.x + Math.cos(a) * 1.8, f.pos.y + 2.5 + Math.sin(t * 5 + i) * .2, f.pos.z + Math.sin(a) * 1.8); d.rotation.y = a * 2; }); }, 16);
  startAction(f, { name: 'sunnDrones', dur: .55, aim: true, speedMul: .5, anim: [[0, 'castUp', 800]] }); sfx('whoosh', f.pos, .5);
  for (let i = 0; i < N; i++) later(.4 + i * .45, () => {
    if (!f.alive) return; const tg = findTarget(f, 32); if (!tg) return; const d = drones[i % 4], from = d.position.clone(), q = chestOf(tg);
    spawnProj(f, Math.atan2(q.x - from.x, q.z - from.z), { from, color: '#9d6bff', speed: 50, size: .24, long: 1.8, homing: 3.2, range: 34, dmg: o.dmg || 3.4, stun: .25, kb: 2, up: .5 }); sfx('zap', from, .4); burst(from, 4, '#9d6bff', 4, .12, .2, 0);
  });
});

/* ===== personajes/sunn/Skills/Code/Mini al ataque/sunnMiniStrike.js ===== */
/* Habilidad: Mini al ataque  ·  personaje: sunn  ·  movimiento: sunnMiniStrike
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js. */
CF.mover('sunnMiniStrike', function (f, o) {
  const tg = findTarget(f, o.range || 24);
  startAction(f, { name: 'sunnMiniStrike', dur: .45, aim: true, speedMul: .6, anim: [[0, 'castUp', 800]] });
  if (!tg) { popText(chestOf(f), 'Mini: ¿a quién?', '#ff8fb0', 18); return; }
  popText(chestOf(f), '¡Mini, ataca!', '#ff8fb0', 20);
  if (window.CF_MINI) CF_MINI.cmd(f, 'strike', tg, 2.3);
  for (let i = 0; i < 6; i++) later(.5 + i * .22, () => { if (!f.alive || !tg.alive) return; const mp = window.CF_MINI && CF_MINI.pos(f); if (mp && Math.hypot(mp.x - tg.pos.x, mp.z - tg.pos.z) > 4) return; applyHit(f, tg, { dmg: o.dmg || 2.8, stun: .2, kb: 1.2, up: 0, color: '#ff8fb0', noAssist: true, hitstop: .02 }); burst(chestOf(tg), 5, '#ff8fb0', 5, .14, .25, 0); sfx('hit', tg.pos, .4); });
  later(1.95, () => { if (!f.alive || !tg.alive) return; applyHit(f, tg, { dmg: o.dmg2 || 6, stun: .5, kb: 8, up: 11, ragdoll: .9, color: '#ffd54f', guardBreak: true }); ringAt(chestOf(tg), '#ffd54f', 2.4, .35); popText(chestOf(tg), '¡PATADA DE MINI!', '#ffd54f', 22); shakeFrom(tg.pos, .3); });
});

/* ===== personajes/sunn/Skills/Code/Mini bombardea/sunnMiniBomb.js ===== */
/* Habilidad: Mini bombardea  ·  personaje: sunn  ·  movimiento: sunnMiniBomb
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js. */
CF.mover('sunnMiniBomb', function (f, o) {
  const tg = findTarget(f, 24), F = fwd(f.yaw), p = tg ? new V3(tg.pos.x, 0, tg.pos.z) : new V3(f.pos.x + F.x * 9, 0, f.pos.z + F.z * 9); p.y = groundAt(p.x, p.z);
  startAction(f, { name: 'sunnMiniBomb', dur: .45, aim: true, speedMul: .6, anim: [[0, 'castUp', 800]] });
  warnCircle(p, 3.4, '#ff8fb0', 1.25); popText(chestOf(f), '¡Mini, bombardea!', '#ff8fb0', 20);
  if (window.CF_MINI) CF_MINI.cmd(f, 'bomb', p, 2.1);
  [1.25, 1.5, 1.75].forEach((t, i) => later(t, () => { if (!f.alive) return; const q = new V3(p.x + rand(-1.6, 1.6) * (i ? 1 : 0), p.y + .6, p.z + rand(-1.6, 1.6) * (i ? 1 : 0)); explode(f, q, 2.7, { dmg: o.dmg || 5.5, kb: 4, up: 7, ragdoll: .6, color: '#ff8fb0' }); ringAt(q, '#ff8fb0', 3, .4); burst(q, 18, '#ffd0e0', 8, .25, .5, .6); sfx('crash', q, .5); }));
});

/* ===== personajes/sunn/Skills/Code/Misil Estelar/sunnNuke.js ===== */
/* Habilidad: Misil Estelar  ·  personaje: sunn  ·  movimiento: sunnNuke
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js. */
CF.mover('sunnNuke', function (f, o) {
  const tg = findTarget(f, 34), F = fwd(f.yaw), p = tg ? new V3(tg.pos.x, 0, tg.pos.z) : new V3(f.pos.x + F.x * 12, 0, f.pos.z + F.z * 12); p.y = groundAt(p.x, p.z);
  startAction(f, { name: 'sunnNuke', dur: 1.0, aim: true, speedMul: 0, anim: [[0, 'castUp', 1000]] });
  warnCircle(p, 7, '#ff3b30', 2.1); popText(chestOf(f), 'MISIL EN CAMINO', '#ff3b30', 24); sfx('whoosh', f.pos, .6);
  later(1.2, () => { for (let i = 0; i < 6; i++) emit(p.x + rand(-1, 1), p.y + 18 - i * 3, p.z + rand(-1, 1), 0, -30, 0, '#ffb020', .5, .4, 0, 1); });
  later(2.1, () => { if (!f.alive) return; explode(f, new V3(p.x, p.y + 1, p.z), 7, { dmg: o.dmg || 20, kb: 9, up: 20, ragdoll: 1.6, color: '#ff5a1a', guardBreak: true }); fireColumn(p, 6, '#ff5a1a'); ringAt(p, '#ffd54f', 10, .7); G.shake = Math.max(G.shake, 1); sfx('boom', p, 1); });
});

/* ===== personajes/sunn/Skills/Code/Repulsores Gemelos/sunnTwin.js ===== */
/* Habilidad: Repulsores Gemelos  ·  personaje: sunn  ·  movimiento: sunnTwin
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js. */
CF.mover('sunnTwin', function (f, o) {
  startAction(f, { name: 'sunnTwin', dur: .95, aim: true, speedMul: .3, anim: [[0, 'charge', 400], [.2, 'cast', 900]],
    steps: [0, 1].map(i => ({ at: .24 + i * .24, fn: () => {
      const tg = findTarget(f, 26), R = rightOf(f.yaw), side = i ? 1 : -1, from = front(f, .5, 1.35).add(new V3(R.x * side * .55, 0, R.z * side * .55)), q = tg ? chestOf(tg) : null;
      const yaw = q ? Math.atan2(q.x - from.x, q.z - from.z) : f.yaw;
      spawnProj(f, yaw, { from, color: '#7df9ff', speed: 60, size: .3, long: 2.6, homing: 1.6, range: 30, dmg: o.dmg || 5.5, stun: .4, kb: 4, up: .6 });
      ringAt(from, '#7df9ff', 1.3, .22); burst(from, 8, '#7df9ff', 6, .14, .25, 0); sfx('zap', from, .6);
    } })) });
});

/* ===== personajes/sunn/Skills/Code/Salva Stark/sunnMissiles.js ===== */
/* Habilidad: Salva Stark  ·  personaje: sunn  ·  movimiento: sunnMissiles
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js. */
CF.mover('sunnMissiles', function (f, o) {
  const n = o.n || 5;
  startAction(f, { name: 'sunnMissiles', dur: .35 + n * .13 + .4, aim: true, speedMul: .25, anim: [[0, 'charge', 500], [.3, 'castUp', 900]],
    steps: Array.from({ length: n }, (_, i) => ({ at: .3 + i * .13, fn: () => {
      const tg = findTarget(f, 30), F = fwd(f.yaw), R = rightOf(f.yaw), spread = (i - (n - 1) / 2) * .22, from = new V3(f.pos.x + R.x * spread * 1.6, f.pos.y + 2.3 + (i % 2) * .5, f.pos.z + R.z * spread * 1.6), q = tg ? chestOf(tg) : null;
      const yaw = (q ? Math.atan2(q.x - from.x, q.z - from.z) : f.yaw) + spread * .5;
      spawnProj(f, yaw, { from, color: '#ffb020', speed: 34, size: .34, long: 3.2, homing: 4, range: 34, explode: 2.1, dmg: o.dmg || 5, stun: .3, kb: 5, up: 6 });
      burst(from, 10, '#ffb020', 5, .2, .35, .6); sfx('fire', from, .5);
    } })) });
});

/* ===== personajes/sunn/Skills/Code/Unirrayo Estelar/sunnUnibeam.js ===== */
/* Habilidad: Unirrayo Estelar  ·  personaje: sunn  ·  movimiento: sunnUnibeam
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js. */
CF.mover('sunnUnibeam', function (f, o) {
  MOVES.beam(f, { eyes: false, len: 46, width: 1.3, dur: 1.7, dmg: o.dmg || 2.9, charge: .9, push: 9, gb: true, sweep: 1.6, color: '#ffd54f', fromFn: () => front(f, .5, 1.45) });
});

/* ===== personajes/sunn/Skills/Ulti/Code/sunnUlt.js ===== */
/* Habilidad: Ultimate  ·  personaje: sunn  ·  movimiento: sunnUlt
   Código y lógica de esta habilidad. Los números (daño, recarga, alcance) están en personaje.js. */
CF.mover('sunnUlt', function (f, o) {
  startAction(f, { name: 'sunnUlt', dur: 3.1, aim: true, speedMul: 0, noControl: true, anim: [[0, 'charge', 500], [.9, 'castUp', 1200]],
    steps: [{ at: .9, fn: () => { ringAt(new V3(f.pos.x, f.pos.y + .2, f.pos.z), '#ffd54f', 6, .6); lightColumn(f.pos, '#ffd54f', 14); sfx('ult', f.pos); if (f.isPlayer) showBanner('PROTOCOLO CASA VACÍA', '#ffd54f', 'Sunn y Mini lo bombardean todo'); } }] });
  if (window.CF_MINI) CF_MINI.cmd(f, 'bomb', new V3(f.pos.x, f.pos.y, f.pos.z), 3.2);
  for (let i = 0; i < (o.n || 11); i++) later(1.0 + i * .17, () => {
    if (!f.alive) return; const es = enemiesOf(f).filter(g => g.alive && dist2d(f, g) < 36), tg = es.length ? es[i % es.length] : null, a = Math.random() * TAU, r = tg ? rand(0, 2.2) : rand(4, 14);
    const p = new V3((tg ? tg.pos.x : f.pos.x) + Math.cos(a) * r, 0, (tg ? tg.pos.z : f.pos.z) + Math.sin(a) * r); p.y = groundAt(p.x, p.z); warnCircle(p, 2.5, '#ffb020', .55);
    later(.55, () => { explode(f, new V3(p.x, p.y + .6, p.z), 2.6, { dmg: o.dmg || 6.5, kb: 4, up: 10, ragdoll: .8, color: '#ffb020', guardBreak: true }); fireColumn(p, 2.2, '#ffb020'); sfx('boom', p, .6); shakeFrom(p, .3); });
  });
});

  }
});

// ---- coreografías (cinemáticas) ----
(window.CF_COREOGRAFIAS = window.CF_COREOGRAFIAS || []).push(function (A) {
  with (A) {
    const CF = { coreografia: function (id, fn) { CHORE[id] = fn(); } };

/* ===== personajes/javi/Skills/Animation/Cadena de Lanza/javiChain.coreografia.js ===== */
/* Coreografía (cinemática) · personaje: javi · habilidad: Cadena de Lanza · id: javiChain
   Línea de tiempo de la escena: att = pose del atacante, vic = pose de la víctima, ev = eventos (golpes, efectos), shots = cámara.
   Puedes usar cualquier función del juego (applyHit, sfx, ...) dentro de los eventos. */
// CADENA DE LANZA · tironea la cadena en tensión, estoca al rival que llega volando, lo alza en la lanza,
// gira dos vueltas con él como una maza (cada vuelta más rápida) y lo lanza lejos.
CF.coreografia('javiChain', function () {
  return {
    dur: 3.2, pull: 1, attClip: 'cine_cadena', vicClip: 'cine_vic_cadena', trails: [[.5, .82], [1.3, 2.3]],
    vic: [[0, 'vJChainPull'], [.3, 'vJChainPull'], [.5, 'vJChainPull'], [.6, 'vJPierced'], [.72, 'vJShudder'], [.95, 'vJHang'], [1.3, 'vJHangLag'], [1.6, 'vJLaunch'], [2.2, 'vJLaunch'], [2.4, 'vJFloat']],
    apos: [[0, 0, 0, 0, 0], [.48, 0, 0, -.2, 0], [.62, 0, 0, .35, 0], [1.15, 0, 0, .35, 0], [1.4, 0, 0, .35, 1.3], [1.7, 0, 0, .3, 4.2], [2, 0, 0, .3, 9], [2.22, 0, 0, .3, 12.566], [3.2, 0, 0, .3, 12.566]],
    vpos: [[.5, 0, .15, 1.95, 0, 'o'], [.6, 0, .1, 1.9, 0], [3.2, 0, .1, 1.9, 0]],
    anchor: [[.62, 2.2, 'tip', 0, .12]],
    ev: [
      { t: .03, fx: 'magic', text: '¡ENGANCHADO!' },
      { t: .3, fx: 'elec' },
      { t: .62, hit: 4, fx: 'stab', imp: 1, slow: .18, sfx: 'heavy' },
      { t: .7, fx: 'ring', at: 'vic', r: 2.2 },
      { t: .95, text: '¡ARRIBA!', who: 'att', fx: 'impact' },
      { t: 1.4, fx: 'ring', at: 'att', r: 3.6 },
      { t: 1.45, hit: 1.5, sfx: 'swing', fx: 'ghost' },
      { t: 1.7, hit: 1.5, fx: 'lines', sfx: 'swing' },
      { t: 1.8, fx: 'ghost' },
      { t: 2, hit: 1.5, fx: 'lines', sfx: 'swing' },
      { t: 2.05, fx: 'ghost' },
      { t: 2.22, rel: { dmg: 9, kb: 28, up: 5, rag: 2.4 }, fx: 'slash', tilt: 0, imp: 1, slow: .3 },
      { t: 2.24, fx: 'boom', at: 'vic', r: 2.4 },
    ],
    shots: [[0, 'clv', { s: 1, d: 6, fov: 52 }], [.46, 'ots', { s: -1 }], [.56, 'tip', { s: 1, d: 4.8, fov: 46 }], [.78, 'cl', { s: 1, d: 4.8, fov: 52 }], [1.2, 'orbit', { s: 1, spd: 1.6, r: 4.8, h: .3, fov: 54, fit: false }], [2.18, 'clv', { s: -1, d: 4.6, roll: .06 }], [2.7, 'hero', { s: -1 }]],
  };
});

/* ===== personajes/javi/Skills/Animation/Embestida Relámpago/javiDash.coreografia.js ===== */
/* Coreografía (cinemática) · personaje: javi · habilidad: Embestida Relámpago · id: javiDash
   Línea de tiempo de la escena: att = pose del atacante, vic = pose de la víctima, ev = eventos (golpes, efectos), shots = cámara.
   Puedes usar cualquier función del juego (applyHit, sfx, ...) dentro de los eventos. */
// EMBESTIDA RELÁMPAGO · tres pasadas que atraviesan al rival (estocada, tajo y ascenso), pausa en el aire con la lanza
// hacia abajo y una picada que lo clava en el piso. Todo ocurre pegado al rival: cada pasada tiene su propia cámara.
CF.coreografia('javiDash', function () {
  return {
    dur: 3.5, catch: 2.2, reach: 'jCoil', attClip: 'cine_embestida', vicClip: 'cine_vic_embestida', trails: [[.3, .56], [.62, .88], [1.0, 1.3], [1.9, 2.27]],
    vic: [[0, 'vJReady'], [.3, 'vJReady'], [.4, 'vJPierced'], [.5, 'vJSideL'], [.6, 'vJAfterL'], [.7, 'vJPierced'], [.8, 'vJSideR'], [.9, 'vJAfterR'], [1.0, 'vJShudder'], [1.11, 'vJPierced'], [1.28, 'vJLaunch'], [1.5, 'vJHangLag'], [1.7, 'vJFloat'], [1.95, 'vJDiveCatch'], [2.1, 'vJFoldFall'], [2.2, 'vJGroundPre'], [2.26, 'vJGroundHit'], [2.3, 'vJGroundRebound'], [3.4, 'vJGroundRebound']],
    apos: [[0, 0, 0, 0, 0], [.12, 0, 0, -.25, 0], [.26, 0, 0, -.25, 0],
      [.3, -2, 0, .2, -.927, 'c'], [.46, 2, 0, 3.2, -.927, 'o'], [.56, 2.5, 0, 3.6, -.927, 'o'],
      [.62, 2.2, 0, .5, 1.069, 'c'], [.78, -2.2, 0, 2.9, 1.069, 'o'], [.88, -2.7, 0, 3.3, 1.069, 'o'],
      [.94, -1.2, 0, .5, -.785, 'c'], [1.02, -1.2, 0, .5, -.785], [1.11, 0, 1.7, 1.7, -.785], [1.2, 1.2, 3.4, 2.9, -.785],
      [1.5, .3, 5, 1.2, 0], [1.62, 0, 5.4, .9, 0], [1.95, 0, 5.4, .9, 0], [2.25, 0, 0, 1, 0, 'i'], [2.45, 0, 0, 1, 0], [3.5, 0, 0, 1, 0]],
    vpos: [[0, 0, 0, 1.7, 0], [.3, 0, 0, 1.7, 0], [.34, 0, 0, 1.7, 0], [.5, .12, .05, 1.74, .45], [.62, 0, 0, 1.7, .25], [.66, 0, 0, 1.7, .25], [.8, -.12, .05, 1.74, -.45], [.94, 0, 0, 1.7, 0],
      [1.11, 0, .05, 1.7, 0], [1.25, 0, 1.4, 1.7, .3], [1.5, 0, 3.2, 1.7, .8], [1.62, 0, 3.8, 1.7, 1], [1.97, 0, 3.8, 1.7, 1.6], [2.25, 0, 0, 1.7, 1.6, 'i'], [3.5, 0, 0, 1.7, 1.6]],
    anchor: [[1.97, 2.25, 'tip', 0, .1]],
    ev: [
      { t: .26, fx: 'lines', sfx: 'dash' },
      { t: .3, fx: 'ghost' },
      { t: .34, hit: 3, fx: 'line', imp: 1, sfx: 'slash' },
      { t: .62, fx: 'ghost', sfx: 'dash' },
      { t: .66, hit: 3, fx: 'line', sfx: 'slash' },
      { t: .94, fx: 'ghost' },
      { t: 1.11, hit: 3, fx: 'xcut', slow: .2, imp: 1, sfx: 'heavy' },
      { t: 1.14, fx: 'ring', at: 'vic', r: 2.8 },
      { t: 1.62, fx: 'charge', at: 'att', text: '¡DESDE ARRIBA!', who: 'att', slow: .3 },
      { t: 1.93, fx: 'lines', sfx: 'swing' },
      { t: 2.2, fx: 'stab', hit: 2 },
      { t: 2.25, fx: 'boom', at: 'ground', big: 1, r: 3.4, imp: 1 },
      { t: 2.26, fx: 'crack', at: 'ground', r: 5.5 },
      { t: 2.27, rel: { dmg: 7, kb: 2, up: 3, rag: 2 }, slow: .3 },
    ],
    shots: [[0, 'faceA', { s: 1, fov: 34 }], [.26, 'pass', { h: -.927, s: 1, d: 5.2, fov: 50 }], [.6, 'pass', { h: 1.069, s: -1, d: 5, fov: 50, roll: .06 }], [.92, 'cl', { s: 1, d: 4.6, fov: 54 }], [1.3, 'cl', { s: -1, d: 5.4, fov: 54 }],
      [1.62, 'faceA', { s: -1, fov: 40 }], [1.93, 'cl', { s: 1, d: 4.4, fov: 52, roll: -.05 }], [2.24, 'clv', { s: -1, d: 4, fov: 48, roll: .07 }], [2.75, 'hero', { s: -1 }]],
  };
});

/* ===== personajes/javi/Skills/Animation/Empalamiento/javiImpale.coreografia.js ===== */
/* Coreografía (cinemática) · personaje: javi · habilidad: Empalamiento · id: javiImpale
   Línea de tiempo de la escena: att = pose del atacante, vic = pose de la víctima, ev = eventos (golpes, efectos), shots = cámara.
   Puedes usar cualquier función del juego (applyHit, sfx, ...) dentro de los eventos. */
// Cabeza -> derribo de espaldas -> pie sobre el torso -> estaca vertical.
CF.coreografia('javiImpale', function () {
  return {
    dur: 4.1, catch: 2, reach: 'jGReach', trails: [[2.48, 2.76], [3.16, 3.43]],
    att: [[.2, 'jGReach'], [.38, 'jGClutch'], [.56, 'jGDrag'], [.8, 'jGThrow'], [.96, 'jGFollow'], [1.13, 'jGFollow'], [1.34, 'jGStep'], [1.6, 'jGPin'], [1.82, 'jGPin'], [2.13, 'jGRaise'], [2.4, 'jGPoise'], [2.53, 'jGPoise'], [2.64, 'jGDriveSmear'], [2.7, 'jGDrive'], [2.85, 'jGHold'], [3.1, 'jGHold'], [3.32, 'jGWithdraw'], [3.57, 'jGRecover'], [4, 'javiHero']],
    vic: [[.22, 'vJReady'], [.38, 'vGGrab'], [.56, 'vGOffBalance'], [.8, 'vGFall'], [.96, 'vGBackHit'], [1.05, 'vGBackRebound'], [1.22, 'vGOnBack'], [1.6, 'vGPressed'], [1.84, 'vGStruggle'], [2.13, 'vGPressed'], [2.4, 'vGStruggle'], [2.57, 'vGPressed'], [2.7, 'vGFlinch'], [2.83, 'vGStill'], [3.1, 'vGStill'], [3.55, 'vGOnBack'], [4, 'vGStill']],
    apos: [[0, 0, 0, 0, 0], [.2, 0, 0, .12, 0], [.38, 0, 0, .34, 0], [.8, 0, 0, .62, 0], [1.13, 0, 0, .62, 0], [1.6, 0, 0, 1.15, 0], [3.1, 0, 0, 1.15, 0], [3.57, -.08, 0, .7, 0], [4.1, -.08, 0, .7, 0]],
    vpos: [[0, 0, 0, 1.45, 0], [.38, 0, 0, 1.45, 0], [.56, 0, .1, 1.48, 0], [.8, 0, .23, 1.58, 0], [.96, 0, .08, 1.7, 0, 'i'], [1.05, 0, .14, 1.72, 0], [1.22, 0, .08, 1.72, 0], [4.1, 0, .08, 1.72, 0]],
    bindings: [
      { start: .22, end: .82, enter: .14, exit: .1, part: 'armL', from: [0, -10, 0], target: 'head', to: [-3, 5, 1], limit: .85 },
      { start: 1.4, end: 3.4, enter: .2, exit: .18, part: 'legR', from: [0, -12, 0], target: 'torso', to: [0, 6, 2.2], limit: .8 },
    ],
    stake: { scale: .58, start: 1.98, end: 3.55, clearance: [[1.98, 0, .65, 0, 0], [2.2, 0, .95, 0, 0], [2.46, 0, .95, 0, 0], [2.55, 0, .75, 0, 0], [2.7, 0, 0, 0, 0, 'i'], [2.84, 0, -.04, 0, 0], [3.1, 0, -.04, 0, 0], [3.32, 0, .65, 0, 0], [3.55, 0, .9, 0, 0]] },
    ev: [
      { t: .38, hit: 2, sfx: 'grab', hs: .045, shake: .1, at: 'head' },
      { t: .8, sfx: 'swing' },
      { t: .96, hit: 4, fx: 'impact', at: 'ground', imp: 1, hs: .08, shake: .4 },
      { t: .97, fx: 'ring', at: 'ground', r: 1.6 },
      { t: 1.6, hit: 2, sfx: 'heavy', hs: .045, shake: .15 },
      { t: 2.14, fx: 'charge', at: 'att' },
      { t: 2.7, hit: 9, fx: 'stab', at: 'head', imp: 1, slow: .18, hs: .16, shake: .6 },
      { t: 2.71, fx: 'ring', at: 'head', r: 1.15, face: 1 },
      { t: 3.2, sfx: 'draw' },
      { t: 3.58, letGo: 1.8 },
    ],
    shots: [[0, 'two', { s: -1, fov: 48, roll: .01 }], [.79, 'ground', { s: -1, fov: 52, roll: .01 }], [1.4, 'two', { s: -1, fov: 46, roll: .01 }], [2.09, 'two', { s: -1, fov: 48, roll: .01 }], [3.59, 'hero', { s: -1, roll: .01 }]],
  };
});

/* ===== personajes/javi/Skills/Animation/Furia del Destello/javiFury.coreografia.js ===== */
/* Coreografía (cinemática) · personaje: javi · habilidad: Furia del Destello · id: javiFury
   Línea de tiempo de la escena: att = pose del atacante, vic = pose de la víctima, ev = eventos (golpes, efectos), shots = cámara.
   Puedes usar cualquier función del juego (applyHit, sfx, ...) dentro de los eventos. */
// FURIA DEL DESTELLO (sin lanza, despierto) · lo agarra, diez puñetazos seguidos, un gancho que lo sube y un Destello Negro que lo manda lejos.
CF.coreografia('javiFury', function () {
  return {
    dur: 3.3, catch: 2.2, reach: 'jabR_w', trails: [[1.5, 1.75], [2.25, 2.5]],
    att: [[0, 'jabR_w'], [0.2, 'jabR'], [0.32, 'jabL'], [0.44, 'jabR'], [0.56, 'jabL'], [0.6799999999999999, 'jabR'], [0.8, 'jabL'], [0.9199999999999999, 'jabR'], [1.04, 'jabL'], [1.16, 'jabR'], [1.28, 'jabL'], [1.42, 'upper_w'], [1.58, 'upper'], [1.9, 'windup'], [2.28, 'mega'], [2.7, 'mega'], [3.1, 'ninja']],
    vic: [[0, 'vJReady'], [0.2, 'vJPierced'], [0.32, 'vJShudder'], [0.44, 'vJPierced'], [0.56, 'vJShudder'], [0.6799999999999999, 'vJPierced'], [0.8, 'vJShudder'], [0.9199999999999999, 'vJPierced'], [1.04, 'vJShudder'], [1.16, 'vJPierced'], [1.28, 'vJShudder'], [1.42, 'vJPierced'], [1.6, 'vJLaunch'], [1.9, 'vJHangLag'], [2.3, 'vJHangLag'], [2.45, 'vJLaunch'], [3.1, 'vJFloat']],
    apos: [[0, 0, 0, 0, 0], [.2, 0, 0, .1, 0], [1.4, 0, 0, .1, 0], [1.6, 0, 0, .35, 0], [2.3, 0, 0, .35, 0], [2.6, 0, 0, .1, 0], [3.3, 0, 0, .1, 0]],
    vpos: [[0, 0, 0, 1.6, 0], [.2, 0, 0, 1.45, 0], [1.4, 0, .02, 1.45, 0], [1.6, 0, 1.6, 1.5, 0, 'o'], [1.9, 0, 2.3, 1.5, 0], [2.3, 0, 2.4, 1.5, 0], [2.32, 0, 2.4, 1.6, 0], [3.3, 0, 2.4, 1.6, 0]],
    ev: [
      { t: 0.20, hit: 1.6, fx: 'line', sfx: 'swing', shake: .12, hs: .03 },
      { t: 0.32, hit: 1.6, fx: 'line', sfx: 'swing', shake: .12, hs: .03 },
      { t: 0.44, hit: 1.6, fx: 'line', sfx: 'swing', shake: .12, hs: .03 },
      { t: 0.56, hit: 1.6, fx: 'line', sfx: 'swing', shake: .12, hs: .03 },
      { t: 0.68, hit: 1.6, fx: 'line', sfx: 'swing', shake: .12, hs: .03 },
      { t: 0.80, hit: 1.6, fx: 'line', sfx: 'swing', shake: .12, hs: .03 },
      { t: 0.92, hit: 1.6, fx: 'line', sfx: 'swing', shake: .12, hs: .03 },
      { t: 1.04, hit: 1.6, fx: 'line', sfx: 'swing', shake: .12, hs: .03 },
      { t: 1.16, hit: 1.6, fx: 'line', sfx: 'swing', shake: .12, hs: .03 },
      { t: 1.28, hit: 1.6, fx: 'line', sfx: 'swing', shake: .12, hs: .03 },
      { t: 1.58, hit: 4, fx: 'impact', imp: 1, hs: .1, shake: .4 },
      { t: 1.6, fx: 'ring', at: 'vic', r: 2.4 },
      { t: 1.9, fx: 'charge', at: 'att', text: '¡DESTELLO NEGRO!', who: 'att', slow: .3 },
      { t: 2.28, fx: 'boom', at: 'vic', big: 1, r: 4, imp: 1, hs: .2, shake: 1 },
      { t: 2.3, fx: 'crack', at: 'ground', r: 6 },
      { t: 2.32, rel: { dmg: 22, kb: 22, up: 7, rag: 2.4 }, slow: .3 },
    ],
    shots: [[0, 'two', { s: 1, fov: 46 }], [.2, 'cl', { s: -1, d: 4, fov: 52 }], [.7, 'cl', { s: 1, d: 3.6, fov: 56, roll: .05 }], [1.4, 'faceA', { s: -1, fov: 42 }], [1.9, 'cl', { s: 1, d: 4.4, fov: 52, roll: -.05 }], [2.28, 'clv', { s: -1, d: 4, fov: 48, roll: .07 }], [2.8, 'hero', { s: -1 }]],
  };
});

/* ===== personajes/javi/Skills/Animation/Parry del Dragón/javiParry.coreografia.js ===== */
/* Coreografía (cinemática) · personaje: javi · habilidad: Parry del Dragón · id: javiParry
   Duelo de lanza continuo estilo anime, verificado cuadro a cuadro con el banco visual (harness.js):
   1) Choque del Parry: el brazo derecho de la víctima golpea contra la lanza diagonal de Javi; Javi absorbe y desvía.
   2) Giro 360° + estocada al pecho: la víctima atrapa y frena el asta con AMBAS MANOS a la altura del pecho mientras
      Javi avanza dando 5 zancadas reales y la víctima resbala hacia atrás entre chispas y polvo.
   3) Desvío al límite, patada giratoria en salto de la víctima, bloqueo deslizante de Javi y voltereta atrás (backflip).
   4) Sprint de la víctima, barrido bajo de 360° de Javi a la altura de las espinillas y salto acrobático por encima.
   5) Intercambio veloz de cortes contra los brazos en guardia de la víctima y giro látigo que rompe su guardia.
   6) Salto mortal del Dragón cayendo desde el aire; la víctima frena la lanza SOBRE SU CABEZA con ambas manos cayendo
      de rodillas mientras el suelo se agrieta, Javi gira la lanza como taladro y conecta la estocada final explosiva. */
CF.coreografia('javiParry', function () {
  const TAU = Math.PI * 2;
  const base = {
    ix: 0, iy: 0, iz: 0, tx: 0, ty: 0, tz: 0, hx: 0, hy: 0, hz: 0,
    bx: 0, by: -1.4, bz: 0,
    alx: -.85, aly: .15, alz: -.25,
    arx: -.85, ary: -.15, arz: .18,
    llx: -.32, lly: 0, llz: .10, lrx: .28, lry: 0, lrz: -.10,
    sx: .85, sy: 0, sz: 0, spx: 0, spy: 0, spz: 0, ssc: 1,
    tpx: 0, tpy: 0, tpz: 0, hpx: 0, hpy: 0, hpz: 0,
    alpx: 0, alpy: 0, alpz: 0, arpx: 0, arpy: 0, arpz: 0,
    llpx: 0, llpy: 0, llpz: 0, lrpx: 0, lrpy: 0, lrpz: 0,
    als: 1, ars: 1, lls: 1, lrs: 1, tscx: 1, tscy: 1, tscz: 1, hscx: 1, hscy: 1, hscz: 1,
  };
  const P = o => Object.assign({}, base, o);
  // Compensa la inclinación del cuerpo (ix + tx) y del brazo (arx) para que `up` sea el ángulo real
  // respecto al horizonte del mundo (up=0 mantiene la lanza horizontal a la altura del pecho).
  // Si se pasa `side`, también compensa el giro del torso (ty + ary) para apuntar al frente + `side`.
  const U = (o, up = 0, side = null) => {
    const r = P(o);
    r.sx = -(r.ix || 0) - (r.tx || 0) - (r.arx || 0) - up;
    if (side !== null) r.sy = -(r.ty || 0) - (r.ary || 0) + side;
    return r;
  };
  // Mantiene la continuidad de ix tras una voltereta completa (-TAU) sin alterar sx
  const F = (o, turns = -1) => Object.assign({}, o, { ix: (o.ix || 0) + turns * TAU });

  // ==================== ACTO I: CHOQUE DEL PARRY Y DESVÍO (0.00 - 0.95s) ====================
  const A_GUARD_0 = U({
    ix: .11, tx: .09, ty: .24, tz: .03, hx: -.08, hy: -.22, by: -3.2, bz: .4,
    arx: -.82, arz: .16, ary: -.18, sy: 1.04, sz: .28, spx: 1.0, spy: .5, spz: 1.5,
    alx: -1.28, alz: -.42, aly: .34,
    llx: -.64, lrx: .54, llz: .15, lrz: -.15,
    tpx: .3, tpz: .4, arpx: -.7, arpy: -.2, arpz: 1.4, alpx: .9, alpy: -.1, alpz: 1.7,
    llpx: .5, llpz: 1.5, lrpx: -.5, lrpz: -1.5, tscx: 1.03, tscy: .97
  }, .32);

  // Impacto: el brazo de la víctima choca contra el centro del asta diagonal; Javi flexiona absorbiendo fuerza
  const A_PARRY_SHOCK = U({
    ix: .16, tx: .14, ty: .32, tz: .06, hx: -.12, hy: -.28, by: -4.2, bz: -.4,
    arx: -.94, arz: .20, ary: -.24, sy: 1.08, sz: .34, spx: 1.1, spy: .7, spz: 1.7,
    alx: -1.38, alz: -.48, aly: .38,
    llx: -.82, lrx: .68, llz: .18, lrz: -.18,
    tpx: .5, tpz: -.3, arpx: -.9, arpy: -.2, arpz: 1.6, alpx: 1.1, alpy: 0, alpz: 1.9,
    llpx: .6, llpz: 1.9, lrpx: -.6, lrpz: -1.9, tscx: 1.08, tscy: .92
  }, .38);

  // Javi palanquea la lanza hacia arriba y a la derecha, abriendo la guardia de la víctima
  const A_DEFLECT_UP = U({
    ix: -.06, tx: -.10, ty: -.52, tz: -.08, hx: .06, hy: .44, by: -1.8, bz: 1.0,
    arx: -1.85, arz: .52, ary: .28, sy: -.58, sz: -.40, spx: -.5, spy: 1.0, spz: 1.8,
    alx: -1.68, alz: -.18, aly: .22,
    llx: -.50, lrx: .60, llz: .16, lrz: -.16,
    tpx: -.6, tpy: .4, tpz: .9, arpx: -1.5, arpy: 1.2, arpz: 2.2, ars: 1.12,
    alpx: 1.2, alpy: .9, alpz: 1.6, als: 1.06, tscx: .96, tscy: 1.06
  }, .68);

  // Giro de 360° preparando la estocada
  const A_SPIN_1 = U({
    ix: .12, tx: .10, ty: -.64, tz: -.10, hx: -.08, hy: .52, by: -2.9, bz: .3,
    arx: -1.18, arz: .62, ary: .32, sy: -.65, sz: -.24,
    alx: -.72, alz: .54, aly: -.18,
    llx: .42, lrx: -.64, llz: .16, lrz: -.16,
    llpz: -1.5, lrpz: 1.6, tscx: 1.03, tscy: .97
  }, .18);

  const A_SPIN_2 = U({
    ix: .16, tx: .12, ty: -.38, tz: .08, hx: -.10, hy: .28, by: -3.4, bz: -.3,
    arx: -.82, arz: .36, ary: .16, sy: -.22, sz: .12,
    alx: -1.12, alz: -.30, aly: .24,
    llx: -.68, lrx: .52, llz: .16, lrz: -.16,
    llpz: 1.5, lrpz: -1.4, tscx: 1.05, tscy: .95
  }, .10);

  // Carga la lanza en la cadera derecha apuntando directo al pecho de la víctima
  const A_COIL_THRUST = U({
    ix: .18, tx: .14, ty: -.72, tz: -.06, hx: -.14, hy: .64, by: -3.8, bz: -1.2,
    arx: -.72, arz: .32, ary: .20, sz: -.15, spx: -.6, spy: .2, spz: -1.0,
    alx: -1.28, alz: -.42, aly: .34,
    llx: -.86, lrx: .70, llz: .18, lrz: -.18,
    tpx: -.7, tpz: -1.0, arpx: -1.5, arpy: .2, arpz: -1.8, alpx: 1.2, alpz: 1.5,
    llpx: .7, llpz: 2.0, lrpx: -.7, lrpz: -2.0, tscx: 1.07, tscy: .93
  }, .04, 0);

  const V_ATTACK_IN = P({
    ix: .20, tx: .18, ty: .64, hx: -.10, hy: -.46, by: -2.0, bz: 1.4,
    arx: -1.54, arz: -.14, ary: -.18, alx: -.68, alz: -.38,
    llx: -.74, lrx: .60, llz: .14, lrz: -.14,
    arpx: -1.2, arpy: .4, arpz: 2.6, ars: 1.12, llpz: 1.6, lrpz: -1.5
  });

  const V_CLASH_PARRY = P({
    ix: .14, tx: .14, ty: .42, tz: -.06, hx: .10, hy: -.28, by: -2.5, bz: .5,
    arx: -1.48, arz: .10, ary: -.12, alx: -.88, alz: .34,
    llx: -.60, lrx: .48, llz: .16, lrz: -.16,
    arpx: -.9, arpy: .5, arpz: 2.0, tscx: 1.06, tscy: .94
  });

  const V_DEFLECTED_1 = P({
    ix: -.24, tx: -.22, ty: -.58, tz: .16, hx: -.32, hy: .48, hz: .14, by: -1.2, bz: -.9,
    arx: -2.25, arz: -.82, ary: .30, alx: -.52, alz: .72,
    llx: .28, lrx: -.50, llz: .18, lrz: -.16,
    tpx: .6, tpz: -.8, arpx: -1.8, arpy: 1.2, arpz: -.6, llpz: -1.1, lrpz: 1.3, tscx: .96, tscy: 1.06
  });

  const V_DEFLECTED_2 = P({
    ix: -.08, tx: -.08, ty: -.22, tz: .06, hx: -.10, hy: .18, by: -1.8, bz: -.3,
    arx: -1.18, arz: -.42, alx: -.92, alz: .38,
    llx: -.42, lrx: .36, llz: .15, lrz: -.15,
    llpz: 1.0, lrpz: -1.0
  });

  // ==================== ACTO II: ESTOCADA Y FRENADA CON LAS MANOS (0.95 - 2.65s) ====================
  // Javi avanza dando 5 zancadas potentes con la lanza inclinada hacia arriba (.24) para que toda la hoja
  // cristalina sobresalga junto al hombro de la víctima mientras esta frena el asta con ambas manos (como el boceto)
  const makeDriveStep = (step, side, smear = 0) => U({
    ix: .20 + smear * .04, tx: .16, ty: .28 + side * .10, tz: side * .05,
    hx: -.16, hy: -.24 - side * .08, by: -2.8 - Math.abs(side) * .5, bz: 1.4 + smear * .8,
    arx: -1.48, arz: -.05, ary: -.06, sz: step * .28, spx: 0, spy: .3, spz: .6 + smear * .5,
    alx: -1.42, alz: -.24, aly: .20,
    llx: side > 0 ? -.92 : .58, lrx: side > 0 ? .70 : -.88, llz: .16, lrz: -.16,
    tpx: .4, tpz: .8, arpx: -1.2, arpy: .4, arpz: 1.4 + smear * .6, ars: 1.08 + smear * .10,
    alpx: 1.0, alpy: .4, alpz: 1.4, als: 1.05,
    llpx: .6, llpz: side > 0 ? 2.2 : -1.8, lrpx: -.6, lrpz: side > 0 ? -2.0 : 2.0,
    tscx: .96, tscy: 1.05
  }, .24, .06 + side * .02);

  // La víctima sujeta el asta frente a su pecho con ambas manos mientras sus pies resbalan hacia atrás
  const makeBrakeStruggle = (step, side) => P({
    ix: .12 + side * .04, tx: .14 + Math.abs(side) * .04, ty: side * .12, tz: -side * .06,
    hx: .18 - side * .05, hy: -side * .10, hz: side * .06,
    by: -2.6 - (step % 2) * .6, bz: -.4,
    arx: -1.48 + side * .06, arz: .18, ary: -.20,
    alx: -1.44 - side * .06, alz: -.18, aly: .20,
    llx: side > 0 ? -.78 : .44, lrx: side > 0 ? .50 : -.76, llz: .18, lrz: -.18,
    tpy: -.2, tpz: -.3, hpy: .3, hpz: .5,
    arpx: -.9, arpy: .5, arpz: 1.6, ars: 1.06,
    alpx: .9, alpy: .5, alpz: 1.8, als: 1.06,
    llpx: .7, llpz: side > 0 ? 1.9 : -1.5, lrpx: -.7, lrpz: side > 0 ? -1.6 : 1.8,
    tscx: 1.06, tscy: .94
  });

  // ==================== ACTO III: DESVÍO, PATADA, RESBALÓN Y BACKFLIP (2.65 - 4.10s) ====================
  const A_WRENCHED = U({
    ix: .10, tx: .08, ty: -.48, tz: -.10, hx: .06, hy: .36, by: -2.2, bz: .2,
    arx: -1.28, arz: .56, ary: .24, sy: -.72, sz: -.30,
    alx: -.82, alz: .44, aly: -.14,
    llx: -.50, lrx: .44, llz: .16, lrz: -.16
  }, .24);

  const V_WRENCH_OUT = P({
    ix: .10, tx: .14, ty: .72, tz: .10, hx: -.12, hy: -.48, by: -2.2, bz: .9,
    arx: -1.40, arz: -.64, ary: -.30, alx: -1.26, alz: -.70, aly: -.24,
    llx: -.64, lrx: .52, llz: .18, lrz: -.18,
    arpx: -1.4, arpz: 1.8, alpx: 1.4, alpz: 1.8, tscx: 1.05, tscy: .95
  });

  const V_KICK_WIND = P({
    ix: -.12, tx: -.10, ty: -.64, hx: -.08, hy: .50, by: -1.5,
    arx: -.62, arz: .44, alx: -1.12, alz: -.34,
    llx: -.40, lrx: .60, llz: .14, lrz: -.14
  });

  const V_SPIN_KICK = P({
    ix: -.32, iz: .22, tx: -.18, ty: -.68, hx: -.16, hy: .58, by: .6, bz: 1.2,
    arx: .48, arz: -.62, alx: -1.14, alz: .50,
    llx: .32, lrx: -1.96, lrz: .28, llz: .16,
    lrpx: -.7, lrpy: 1.0, lrpz: 2.2, lrs: 1.14, tscx: .96, tscy: 1.06
  });

  const V_KICK_LAND = P({
    ix: .14, tx: .12, ty: .24, hx: -.08, hy: -.18, by: -2.4, bz: .3,
    arx: -.84, arz: .30, alx: -1.00, alz: -.28,
    llx: -.60, lrx: .48, llz: .16, lrz: -.16
  });

  // Javi bloquea la patada con la lanza en diagonal alta y resbala hacia atrás
  const A_BLOCK_KICK = U({
    ix: .16, tx: .14, ty: .22, tz: .06, hx: .08, hy: -.18, by: -3.4, bz: -.6,
    arx: -1.42, arz: .28, ary: -.24, sy: 1.12, sz: .38, spx: 1.1, spy: .7, spz: 1.6,
    alx: -1.48, alz: -.42, aly: .34,
    llx: -.78, lrx: .64, llz: .18, lrz: -.18,
    tpx: .4, tpz: -.6, arpx: -.8, arpy: .5, arpz: 1.6, alpx: 1.0, alpy: .4, alpz: 1.8,
    llpx: .6, llpz: 1.8, lrpx: -.6, lrpz: -1.8, tscx: 1.08, tscy: .92
  }, .42);

  const A_SKID_BACK = U({
    ix: .22, tx: .18, ty: -.18, tz: -.05, hx: -.14, hy: .16, by: -4.2, bz: -.9,
    arx: -1.08, arz: .38, ary: -.16, sy: .88, sz: .22, spx: .8, spy: .4, spz: 1.3,
    alx: -1.20, alz: -.34, aly: .26,
    llx: -.96, lrx: .78, llz: .20, lrz: -.20,
    llpx: .7, llpz: 2.2, lrpx: -.7, lrpz: -2.2, tscx: 1.10, tscy: .90
  }, .30);

  // Backflip acrobático manteniendo la lanza cruzada junto al cuerpo
  const A_FLIP_1 = P({
    ix: -1.45, tx: -.24, ty: -.10, hx: -.38, by: 0,
    arx: -1.45, arz: .34, sx: 1.10, sy: .72, alx: -1.65, alz: -.34,
    llx: -1.32, lrx: -.42, llz: .14, lrz: -.14, tscy: 1.06
  });

  const A_FLIP_2 = P({
    ix: -3.14, tx: -.32, ty: 0, hx: -.42, by: 0,
    arx: -1.55, arz: .28, sx: 1.20, sy: .65, alx: -1.75, alz: -.28,
    llx: -1.68, lrx: -1.58, llz: .16, lrz: -.16, tscx: 1.05, tscy: .95
  });

  const A_FLIP_3 = P({
    ix: -4.75, tx: -.16, ty: .10, hx: -.20, by: -.6,
    arx: -1.25, arz: .30, sx: 1.05, sy: .68, alx: -1.40, alz: -.28,
    llx: -.92, lrx: .32, llz: .16, lrz: -.16
  });

  // Aterrizaje limpio de pantera mirando al frente (sin doblar la espalda contra el piso)
  const A_FLIP_LAND = F(U({
    ix: .16, tx: .14, ty: -.42, hx: -.14, hy: .36, by: -3.9, bz: .4,
    arx: -.82, arz: .44, ary: .18, sy: -.62, sz: -.18,
    alx: -.96, alz: .38,
    llx: -.94, lrx: .76, llz: .20, lrz: -.20,
    llpx: .7, llpz: 2.0, lrpx: -.7, lrpz: -2.0, tscx: 1.08, tscy: .92
  }, .18), -1);

  // ==================== ACTO IV: SPRINT, BARRIDO 360° Y SALTO ACROBÁTICO (4.10 - 5.30s) ====================
  const makeRunPose = (side) => P({
    ix: .36, tx: .18, ty: side * .32, tz: -side * .06, hx: -.24, hy: -side * .22,
    by: -1.6, bz: 1.0,
    arx: side > 0 ? .82 : -1.28, arz: .22,
    alx: side > 0 ? -1.28 : .82, alz: -.22,
    llx: side > 0 ? -1.06 : .82, lrx: side > 0 ? .82 : -1.06, llz: .12, lrz: -.12,
    llpz: side > 0 ? 2.2 : -2.0, lrpz: side > 0 ? -2.0 : 2.2, tscx: .97, tscy: 1.04
  });

  // Barrido bajo de 360° manteniendo la lanza horizontal a la altura de las espinillas
  const A_SWEEP_1 = F(U({
    ix: .20, iz: .14, tx: .16, ty: -.72, hx: -.16, hy: .56, by: -4.6, bz: 1.0,
    arx: -1.42, arz: .22, ary: .24, sz: -.22, spx: -1.2, spy: -.1, spz: 2.0,
    alx: .38, alz: -.58,
    llx: -1.04, lrx: .82, llz: .22, lrz: -.20,
    arpx: -1.8, arpz: 2.4, ars: 1.16, tscx: .94, tscy: 1.08
  }, .14, -.28), -1);

  const A_SWEEP_2 = F(U({
    ix: .18, iz: -.14, tx: .14, ty: .82, hx: -.14, hy: -.64, by: -4.2, bz: .8,
    arx: -1.46, arz: -.24, ary: -.28, sz: .24, spx: 1.2, spy: -.1, spz: 2.0,
    alx: .48, alz: .62,
    llx: .72, lrx: -.96, llz: .22, lrz: -.22,
    arpx: -2.0, arpz: 2.4, ars: 1.16, tscx: .95, tscy: 1.06
  }, .14, .28), -1);

  const A_SWEEP_REC = F(U({
    ix: .12, tx: .10, ty: -.32, hx: -.08, hy: .24, by: -2.6, bz: .4,
    arx: -1.06, arz: .20, sz: -.18,
    alx: -.86, alz: -.28,
    llx: -.64, lrx: .54, llz: .16, lrz: -.16
  }, .18, -.12), -1);

  const V_VAULT_UP = P({
    ix: -.36, iz: .24, tx: -.16, ty: -.42, hx: .18, hy: .32, by: .4,
    arx: -2.05, arz: .58, alx: -1.85, alz: -.58,
    llx: -1.52, lrx: -1.28, llz: .18, lrz: -.18,
    llpy: 1.1, lrpy: .9, tscx: .96, tscy: 1.06
  });

  const V_VAULT_APEX = P({
    ix: .42, iz: -.26, tx: .22, ty: .44, hx: .28, hy: -.32, by: -.4,
    arx: -2.30, arz: .34, alx: -2.15, alz: -.34,
    llx: -1.64, lrx: -1.48, llz: .20, lrz: -.20,
    llpy: 1.3, lrpy: 1.3, tscx: 1.04, tscy: .96
  });

  const V_DROP_SMASH = P({
    ix: .36, tx: .30, ty: .56, hx: .18, hy: -.38, by: -2.2, bz: 1.4,
    arx: -1.62, arz: -.18, alx: -.72, alz: .44,
    llx: -.84, lrx: .68, llz: .16, lrz: -.16,
    arpx: -1.4, arpy: -.2, arpz: 2.6, ars: 1.14
  });

  // ==================== ACTO V: INTERCAMBIO DE CORTES Y RUPTURA DE GUARDIA (5.30 - 6.60s) ====================
  const A_PARRY_SPIN = F(U({
    ix: .12, iz: .14, tx: .10, ty: .48, hx: -.08, hy: -.38, by: -2.4, bz: .4,
    arx: -1.52, arz: -.24, ary: -.18, sz: .24, spx: .6, spy: .4, spz: 1.6,
    alx: -1.36, alz: -.30,
    llx: -.68, lrx: .58, llz: .16, lrz: -.16, ars: 1.12
  }, .14, .18), -1);

  const A_COMBO_1 = F(U({
    ix: .16, tx: .14, ty: -.58, hx: -.12, hy: .44, by: -2.8, bz: 1.2,
    arx: -1.48, arz: .24, ary: .20, sz: -.28, spx: -.8, spy: .3, spz: 2.0,
    alx: .28, alz: -.52,
    llx: -.84, lrx: .68, llz: .18, lrz: -.18,
    arpx: -1.6, arpz: 2.4, ars: 1.16
  }, .10, -.16), -1);

  const A_COMBO_2 = F(U({
    ix: .14, tx: .12, ty: .58, hx: -.12, hy: -.44, by: -2.2, bz: 1.0,
    arx: -1.54, arz: -.26, ary: -.20, sz: .28, spx: .8, spy: .4, spz: 1.8,
    alx: -1.42, alz: -.24,
    llx: .56, lrx: -.78, llz: .18, lrz: -.18,
    arpx: -1.4, arpy: .5, arpz: 2.2, ars: 1.14
  }, .12, .16), -1);

  const A_COMBO_3 = F(U({
    ix: .20, tx: .16, ty: .48, hx: -.14, hy: -.38, by: -3.0, bz: 1.6,
    arx: -1.52, arz: -.16, ary: -.12, sz: .18, spx: .6, spy: .2, spz: 2.2,
    alx: .42, alz: .52,
    llx: -.96, lrx: .78, llz: .18, lrz: -.18,
    arpx: -1.8, arpz: 2.8, ars: 1.20, tscx: .94, tscy: 1.07
  }, .08, 0), -1);

  const V_COVER_1 = P({
    ix: .14, tx: .16, ty: -.14, tz: .06, hx: .20, hy: .12, by: -2.6, bz: -.5,
    arx: -1.52, arz: .82, ary: -.30, alx: -1.48, alz: -.82, aly: .30,
    llx: -.64, lrx: .52, llz: .18, lrz: -.18,
    arpx: -.7, arpy: .5, arpz: 1.6, alpx: .7, alpy: .5, alpz: 1.6,
    llpz: 1.5, lrpz: -1.5, tscx: 1.05, tscy: .95
  });

  const V_COVER_2 = P({
    ix: .18, tx: .20, ty: .14, tz: -.06, hx: .24, hy: -.12, by: -3.0, bz: -.8,
    arx: -1.56, arz: .86, ary: -.34, alx: -1.52, alz: -.86, aly: .34,
    llx: .48, lrx: -.68, llz: .18, lrz: -.18,
    arpx: -.8, arpy: .6, arpz: 1.7, alpx: .8, alpy: .6, alpz: 1.7,
    llpz: -1.5, lrpz: 1.6, tscx: 1.07, tscy: .93
  });

  const V_GUARD_BROKEN = P({
    ix: -.28, tx: -.26, ty: .24, tz: -.12, hx: -.40, hy: -.20, by: -1.6, bz: -1.0,
    arx: -.64, arz: -1.22, alx: -.58, alz: 1.22,
    llx: -.48, lrx: .58, llz: .20, lrz: -.20,
    arpx: -1.8, alpx: 1.8, tscx: .95, tscy: 1.06
  });

  // ==================== ACTO VI: SALTO MORTAL DEL DRAGÓN, BLOQUEO DE RODILLAS Y REMATE (6.60 - 8.80s) ====================
  const A_LEAP_START = F(U({
    ix: -.24, tx: -.18, ty: -.28, hx: -.32, hy: .20, by: .4, bz: .8,
    arx: -2.45, arz: .20, sy: .22, alx: -2.15, alz: -.28,
    llx: -1.20, lrx: .52, llz: .14, lrz: -.14, tscy: 1.07
  }, .42), -1);

  const A_SOMERSAULT_1 = P({
    ix: -4.25, tx: .28, ty: -.10, hx: .24, by: 0,
    arx: -1.85, arz: .18, sx: 1.45, sy: .25, alx: -1.95, alz: -.22,
    llx: -1.58, lrx: -1.44, llz: .16, lrz: -.16, tscx: 1.05, tscy: .95
  });

  const A_SOMERSAULT_2 = P({
    ix: -1.85, tx: -.20, ty: .06, hx: -.28, by: .2,
    arx: -2.25, arz: .14, sx: 1.75, sy: .15, alx: -2.15, alz: -.20,
    llx: -1.18, lrx: -.44, llz: .16, lrz: -.16, tscy: 1.07
  });

  // Javi cae presionando la lanza a dos manos a la altura de la cabeza de la víctima (up=-.16)
  const A_DIVE_SLAM = U({
    ix: .18, tx: .14, ty: .16, hx: .14, hy: -.12, by: -2.2, bz: .8,
    arx: -1.68, arz: .10, ary: -.10, sz: .18, spx: .4, spy: .6, spz: 1.2,
    alx: -1.62, alz: -.28, aly: .24,
    llx: -.84, lrx: .70, llz: .18, lrz: -.18,
    arpx: -1.1, arpy: 1.2, arpz: 1.8, ars: 1.12, alpx: 1.1, alpy: 1.0, alpz: 1.8, als: 1.08,
    tscx: 1.06, tscy: .94
  }, -.16, .14);

  const makeDivePress = (side) => U({
    ix: .20 + side * .03, tx: .16, ty: .18 + side * .06, hx: .16, hy: -.14,
    by: -2.6 - Math.abs(side) * .3, bz: 1.0,
    arx: -1.72 + side * .04, arz: .12, sz: side * .20, spx: .4, spy: .6, spz: 1.3,
    alx: -1.66, alz: -.30, aly: .26,
    llx: -.88, lrx: .74, llz: .18, lrz: -.18,
    arpx: -1.2, arpy: 1.2, arpz: 2.0, ars: 1.12, alpx: 1.2, alpy: 1.0, alpz: 2.0,
    tscx: 1.08, tscy: .92
  }, -.18, .14 + side * .04);

  // La víctima cae de rodillas con el torso erguido y ambos brazos alzados frenando el asta sobre su cabeza
  const makeKneelBlock = (side) => P({
    ix: -.08 + side * .03, tx: -.10, ty: side * .08, tz: -side * .05,
    hx: -.36, hy: -side * .06, hz: side * .05,
    by: -4.6 - Math.abs(side) * .3, bz: -.2,
    arx: -2.48 + side * .05, arz: .22, ary: -.18,
    alx: -2.44 - side * .05, alz: -.22, aly: .18,
    llx: -1.14, lrx: 1.08, llz: .20, lrz: -.20,
    arpx: -.9, arpy: 1.4, arpz: 1.0, ars: 1.08,
    alpx: .9, alpy: 1.4, alpz: 1.0, als: 1.08,
    llpx: .7, llpy: -.6, llpz: 1.5, lrpx: -.7, lrpy: -.6, lrpz: -1.6,
    tscx: 1.10, tscy: .90
  });

  // Giro taladro y estocada final horizontal al pecho
  const A_FINAL_COIL = U({
    ix: .10, tx: .08, ty: -.78, hx: -.08, hy: .68, by: -3.4, bz: -1.6,
    arx: -.68, arz: .32, ary: .20, sz: -.20, spx: -.6, spy: .2, spz: -1.2,
    alx: -1.24, alz: -.40, aly: .30,
    llx: -.84, lrx: .68, llz: .18, lrz: -.18,
    tpx: -.8, tpz: -1.4, arpx: -1.8, arpy: .4, arpz: -2.2, alpx: 1.4, alpz: 1.6,
    llpx: .7, llpz: 2.0, lrpx: -.7, lrpz: -2.0, tscx: 1.07, tscy: .93
  }, .04, 0);

  const A_FINAL_SMEAR = U({
    ix: .24, tx: .20, ty: .46, hx: -.18, hy: -.38, by: -2.8, bz: 2.8,
    arx: -1.54, arz: -.06, ary: -.08, sz: 0, spx: 0, spy: .3, spz: 2.6,
    alx: .52, alz: .48,
    llx: -1.14, lrx: .88, llz: .18, lrz: -.18,
    tpx: .8, tpz: 1.6, arpx: -2.2, arpy: .6, arpz: 4.6, ars: 1.28,
    alpx: 1.8, alpz: -2.8, als: 1.10,
    llpx: 1.1, llpz: 3.0, lrpx: -1.1, lrpz: -3.2, lls: 1.14, lrs: 1.08,
    tscx: .90, tscy: 1.12
  }, .04, 0);

  const A_FINAL_HOLD = U({
    ix: .18, tx: .14, ty: .36, hx: -.12, hy: -.28, by: -2.4, bz: 1.6,
    arx: -1.50, arz: -.05, sz: 0, spx: 0, spy: .3, spz: 1.8,
    alx: .38, alz: .42,
    llx: -.94, lrx: .74, llz: .16, lrz: -.16,
    arpx: -1.4, arpy: .5, arpz: 2.8, ars: 1.10, llpz: 2.0, lrpz: -2.0
  }, .06, 0);

  return {
    dur: 8.8,
    trails: [
      [.18, .54], [.96, 1.35], [2.85, 3.35], [3.52, 4.08],
      [4.52, 5.15], [5.40, 6.32], [6.68, 7.35], [7.88, 8.45],
    ],
    // Durante la frenada de lanza (1.06-2.54s), la punta cristalina sobresale junto al hombro de la víctima (d=-.68, side=.26)
    // mientras las dos manos de la víctima sujetan el asta de madera en z=13.5 y z=9.5
    lock: [
      { t0: 1.06, t1: 2.54, d: -.68, side: .26, y: 0, fade: .10 },
    ],
    // Agarres IK sobre el asta de la lanza:
    // - Choque del parry (0.05-0.42s): brazo derecho de la víctima contra el asta (z=15).
    // - Frenada con las manos al pecho (1.06-2.54s): ambas manos de la víctima en z=13.5 y z=9.5 (detrás de la hoja).
    // - Intercambio de guardia (5.44-6.08s): brazos cruzados de la víctima paran la hoja (z=19 y z=15).
    // - Frenada de rodillas sobre la cabeza (7.16-7.86s): ambas manos de la víctima en z=19 y z=14.
    holds: [
      { t0: 0, t1: .46, who: 'att', arm: 'armL', z: 11, fade: .08 },
      { t0: .05, t1: .40, who: 'vic', arm: 'armR', z: 15, fade: .06 },
      { t0: .94, t1: 2.54, who: 'att', arm: 'armL', z: 4.5, fade: .10 },
      { t0: 1.06, t1: 2.54, who: 'vic', arm: 'armL', z: 13.5, fade: .08 },
      { t0: 1.06, t1: 2.54, who: 'vic', arm: 'armR', z: 9.5, fade: .08 },
      { t0: 3.12, t1: 3.54, who: 'att', arm: 'armL', z: 13, fade: .08 },
      { t0: 5.44, t1: 6.08, who: 'vic', arm: 'armL', z: 19, fade: .08 },
      { t0: 5.44, t1: 6.08, who: 'vic', arm: 'armR', z: 15, fade: .08 },
      { t0: 6.72, t1: 7.86, who: 'att', arm: 'armL', z: 11, fade: .10 },
      { t0: 7.16, t1: 7.86, who: 'vic', arm: 'armL', z: 19, fade: .08 },
      { t0: 7.16, t1: 7.86, who: 'vic', arm: 'armR', z: 14, fade: .08 },
    ],
    att: [
      // Acto I: Parry diagonal, absorción, desvío hacia arriba y giro 360° de carga
      [0, A_GUARD_0],
      [.12, A_PARRY_SHOCK],
      [.34, A_DEFLECT_UP],
      [.54, A_SPIN_1],
      [.72, A_SPIN_2],
      [.92, A_COIL_THRUST],
      // Acto II: Estocada horizontal al pecho y avance dando 5 zancadas mientras la víctima frena la lanza
      [1.08, makeDriveStep(0, 1, 1)],
      [1.32, makeDriveStep(1, -1, 0)],
      [1.58, makeDriveStep(2, 1, .3)],
      [1.84, makeDriveStep(3, -1, 0)],
      [2.12, makeDriveStep(4, 1, .4)],
      [2.38, makeDriveStep(5, -1, .2)],
      // Acto III: Desvío, bloqueo de patada, resbalón y backflip aéreo
      [2.64, A_WRENCHED],
      [3.16, A_BLOCK_KICK],
      [3.46, A_SKID_BACK],
      [3.62, A_FLIP_1],
      [3.78, A_FLIP_2],
      [3.94, A_FLIP_3],
      [4.10, A_FLIP_LAND],
      // Acto IV: Barrido bajo de 360°
      [4.42, F(A_COIL_THRUST, -1)],
      [4.66, A_SWEEP_1],
      [4.92, A_SWEEP_2],
      [5.20, A_SWEEP_REC],
      // Acto V: Desvío y ráfaga de 3 cortes de lanza frente a la víctima hasta romper su guardia
      [5.44, A_PARRY_SPIN],
      [5.70, A_COMBO_1],
      [5.98, A_COMBO_2],
      [6.28, A_COMBO_3],
      // Acto VI: Salto mortal hacia adelante, presión sobre la guardia de rodillas y remate final
      [6.66, A_LEAP_START],
      [6.86, A_SOMERSAULT_1],
      [7.04, A_SOMERSAULT_2],
      [7.22, A_DIVE_SLAM],
      [7.44, makeDivePress(1)],
      [7.64, makeDivePress(-1)],
      [7.84, makeDivePress(1)],
      [8.02, A_FINAL_COIL],
      [8.18, A_FINAL_SMEAR],
      [8.42, A_FINAL_HOLD],
      [8.75, 'javiHero'],
    ],
    vic: [
      // Acto I
      [0, V_ATTACK_IN],
      [.12, V_CLASH_PARRY],
      [.36, V_DEFLECTED_1],
      [.66, V_DEFLECTED_2],
      [.94, 'vJReady'],
      // Acto II: Atrapa la lanza a la altura del pecho con ambas manos resbalando hacia atrás
      [1.08, makeBrakeStruggle(0, 1)],
      [1.32, makeBrakeStruggle(1, -1)],
      [1.58, makeBrakeStruggle(2, 1)],
      [1.84, makeBrakeStruggle(3, -1)],
      [2.12, makeBrakeStruggle(4, 1)],
      [2.38, makeBrakeStruggle(5, -1)],
      // Acto III: Desvía la lanza y lanza patada giratoria en salto
      [2.64, V_WRENCH_OUT],
      [2.86, V_KICK_WIND],
      [3.16, V_SPIN_KICK],
      [3.48, V_KICK_LAND],
      // Acto IV: Corre hacia Javi y salta alto por encima del barrido
      [3.78, makeRunPose(1)],
      [4.04, makeRunPose(-1)],
      [4.28, makeRunPose(1)],
      [4.50, makeRunPose(-1)],
      [4.68, V_VAULT_UP],
      [4.92, V_VAULT_APEX],
      [5.18, V_DROP_SMASH],
      // Acto V: Se cubre con ambos brazos cruzados ante el combo hasta que se rompe su guardia
      [5.44, V_DEFLECTED_1],
      [5.70, V_COVER_1],
      [5.98, V_COVER_2],
      [6.28, V_GUARD_BROKEN],
      [6.66, V_DEFLECTED_2],
      [7.04, 'vJReady'],
      // Acto VI: Frena la lanza sobre su cabeza cayendo de rodillas y recibe la estocada final
      [7.22, makeKneelBlock(1)],
      [7.44, makeKneelBlock(-1)],
      [7.64, makeKneelBlock(1)],
      [7.84, makeKneelBlock(-1)],
      [8.04, V_GUARD_BROKEN],
      [8.18, 'vJPierced'],
      [8.42, 'vJLaunch'],
      [8.75, 'vJFloat'],
    ],
    apos: [
      [0, 0, 0, 0, 0],
      [.12, 0, 0, -.20, .05],
      [.34, 0, 0, .06, -.16],
      [.54, -.10, 0, -.05, -1.65],
      [.72, 0, 0, -.15, -3.95],
      [.92, .06, 0, -.22, -TAU],
      // Acto II: Javi avanza empujando en línea recta (x=0)
      [1.08, 0, 0, .42, -TAU],
      [1.45, 0, 0, .98, -TAU],
      [1.85, 0, 0, 1.56, -TAU],
      [2.25, 0, 0, 2.12, -TAU],
      [2.52, 0, 0, 2.42, -TAU],
      [2.85, 0, 0, 2.25, -TAU],
      // Acto III: Bloquea la patada, resbala hacia atrás y ejecuta el backflip aéreo
      [3.16, 0, 0, 2.08, -TAU],
      [3.48, 0, 0, .82, -TAU],
      [3.64, 0, .85, .32, -TAU],
      [3.80, 0, 1.42, -.15, -TAU],
      [3.96, 0, .75, -.52, -TAU],
      [4.10, 0, 0, -.72, -TAU],
      // Acto IV: Barrido bajo de 360° manteniendo distancia limpia respecto al salto de la víctima
      [4.42, 0, 0, -.58, -TAU],
      [4.62, .14, 0, -.32, -TAU - 1.57],
      [4.80, 0, 0, -.22, -TAU - 3.14],
      [4.98, -.14, 0, -.18, -TAU - 4.71],
      [5.18, 0, 0, -.12, -2 * TAU],
      // Acto V: Mira de frente a la víctima durante los 2 primeros cortes y gira 360° rápido en el 3º
      [5.44, -.24, 0, .05, -2 * TAU],
      [5.70, -.08, 0, .48, -2 * TAU],
      [5.98, .08, 0, .88, -2 * TAU],
      [6.12, 0, 0, 1.18, -2 * TAU - 3.14],
      [6.28, 0, 0, 1.45, -3 * TAU],
      // Acto VI: Salto mortal del Dragón cayendo a distancia limpia (z=1.65 vs víctima en z=3.10)
      [6.66, 0, .35, 1.55, -3 * TAU],
      [6.86, 0, 1.85, 1.62, -3 * TAU],
      [7.04, 0, 2.42, 1.65, -3 * TAU],
      [7.22, 0, .45, 1.65, -3 * TAU],
      [7.84, 0, .38, 1.65, -3 * TAU],
      // Retroceso corto para cargar el taladro y estocada relámpago final
      [8.02, 0, 0, 1.05, -3 * TAU],
      [8.18, 0, 0, 2.15, -3 * TAU],
      [8.80, 0, 0, 2.15, -3 * TAU],
    ],
    vpos: [
      [0, 0, 0, 1.42, 0],
      [.12, 0, 0, 1.24, 0],
      [.36, .12, 0, 1.68, -.14],
      [.68, .06, 0, 1.82, -.06],
      [.94, 0, 0, 1.80, 0],
      // Acto II: Sincronizado con `lock` (x=0, retrocediendo de z=2.15 a z=4.15)
      [1.08, 0, 0, 2.15, 0],
      [2.52, 0, 0, 4.15, 0],
      [2.68, -.14, 0, 3.92, .18],
      // Acto III: Giro 360° para la patada circular en salto
      [2.88, -.06, .15, 3.65, 1.85],
      [3.04, 0, .58, 3.38, 3.95],
      [3.16, 0, .44, 3.18, TAU],
      [3.48, 0, 0, 3.28, TAU],
      // Acto IV: Sprint hacia Javi y salto por encima del barrido aterrizando en z=1.55 (sin encimarse con Javi en z=-0.12)
      [3.78, 0, 0, 2.68, TAU],
      [4.04, 0, 0, 1.98, TAU],
      [4.28, 0, 0, 1.38, TAU],
      [4.50, 0, 0, 1.02, TAU],
      [4.68, .10, 1.25, .88, TAU],
      [4.92, 0, 1.65, 1.15, TAU],
      [5.18, -.06, .42, 1.45, TAU],
      [5.44, -.12, 0, 1.68, TAU],
      // Acto V: Retrocede cubriéndose a distancia de lanza (~1.65m de Javi)
      [5.70, 0, 0, 2.12, TAU],
      [5.98, 0, 0, 2.58, TAU],
      [6.28, 0, 0, 3.08, TAU],
      [6.66, 0, 0, 3.10, TAU],
      // Acto VI: Frena la lanza de rodillas en z=3.10 y sale disparada al final
      [7.22, 0, -.18, 3.10, TAU],
      [7.84, 0, -.22, 3.10, TAU],
      [8.04, 0, 0, 3.12, TAU],
      [8.18, 0, .35, 3.35, TAU],
      [8.80, 0, .55, 3.65, TAU],
    ],
    ev: [
      // Acto I
      { t: .10, hit: 2, fx: 'spark', at: 'tip', sfx: 'clang', imp: 1, hs: .08, shake: .55, text: '¡PARRY!', who: 'att' },
      { t: .12, fx: 'ring', at: 'tip', r: 2.6, face: 1 },
      { t: .34, fx: 'arc', tilt: .58, r: 2.1, len: 2.9, dir: -1, col: '#4fc3f7', sfx: 'swing', shake: .25 },
      { t: .54, twirl: [1, .34], sfx: 'draw' },
      { t: .88, fx: 'charge', at: 'att', sfx: 'zap' },

      // Acto II
      { t: 1.08, hit: 3, fx: 'stab', at: 'vic', imp: 1, hs: .09, shake: .65, text: '¡FRENA LA LANZA!', who: 'vic' },
      { t: 1.10, fx: 'ring', at: 'tip', r: 2.8, face: 1 },
      { t: 1.28, hit: 1.2, fx: 'spark', at: 'tip', sfx: 'clang', shake: .22 },
      { t: 1.32, fx: 'dust', at: 'vic' },
      { t: 1.52, hit: 1.2, fx: 'spark', at: 'tip', sfx: 'clang', shake: .24 },
      { t: 1.58, fx: 'dust', at: 'vic' },
      { t: 1.78, hit: 1.2, fx: 'spark', at: 'tip', sfx: 'zap', shake: .25 },
      { t: 1.84, fx: 'dust', at: 'vic' },
      { t: 2.04, hit: 1.2, fx: 'spark', at: 'tip', sfx: 'clang', shake: .28 },
      { t: 2.12, fx: 'dust', at: 'vic' },
      { t: 2.30, hit: 1.5, fx: 'spark', at: 'tip', sfx: 'clang', shake: .32 },
      { t: 2.38, fx: 'dust', at: 'vic' },

      // Acto III
      { t: 2.62, fx: 'spark', at: 'tip', sfx: 'clang', shake: .35, text: '¡FUERA!', who: 'vic' },
      { t: 2.95, sfx: 'swing' },
      { t: 3.16, fx: 'spark', at: 'att', sfx: 'clang', imp: 1, hs: .07, shake: .55 },
      { t: 3.18, fx: 'ring', at: 'att', r: 2.5, face: 1 },
      { t: 3.30, fx: 'dust', at: 'att' },
      { t: 3.44, fx: 'dust', at: 'att' },
      { t: 3.56, twirl: [1, .45], sfx: 'dash' },
      { t: 4.10, fx: 'dust', at: 'att', sfx: 'heavy', shake: .22 },

      // Acto IV
      { t: 4.62, fx: 'arc', tilt: .06, r: 2.6, len: 3.8, dir: 1, col: '#4fc3f7', sfx: 'swing', shake: .35 },
      { t: 4.68, fx: 'ring', at: 'ground', r: 3.4 },
      { t: 4.72, sfx: 'dash' },
      { t: 4.90, fx: 'arc', tilt: -.06, r: 2.5, len: 3.6, dir: 1, col: '#ffd54f', sfx: 'swing' },

      // Acto V
      { t: 5.44, fx: 'spark', at: 'tip', sfx: 'clang', hs: .05, shake: .4 },
      { t: 5.70, hit: 2, fx: 'arc', tilt: .35, r: 2.2, len: 3.0, dir: 1, col: '#4fc3f7', sfx: 'clang', shake: .3 },
      { t: 5.72, fx: 'dust', at: 'vic' },
      { t: 5.98, hit: 2, fx: 'arc', tilt: -.48, r: 2.2, len: 3.0, dir: -1, col: '#ffd54f', sfx: 'clang', shake: .35 },
      { t: 6.00, fx: 'dust', at: 'vic' },
      { t: 6.10, twirl: [1, .24] },
      { t: 6.28, hit: 4, fx: 'impact', at: 'vic', imp: 1, hs: .09, shake: .65, text: '¡GUARDIA ROTA!', who: 'att' },
      { t: 6.30, fx: 'ring', at: 'vic', r: 3.2, face: 1 },

      // Acto VI
      { t: 6.66, fx: 'dust', at: 'att', sfx: 'dash' },
      { t: 6.86, twirl: [1, .32], fx: 'charge', at: 'att' },
      { t: 7.22, hit: 4, fx: 'boom', at: 'vic', r: 2.8, imp: 1, hs: .11, shake: .85 },
      { t: 7.24, fx: 'crack', at: 'ground', r: 4.5 },
      { t: 7.25, fx: 'ring', at: 'ground', r: 4.2 },
      { t: 7.44, hit: 1.5, fx: 'spark', at: 'tip', sfx: 'zap', shake: .3 },
      { t: 7.64, hit: 1.5, fx: 'spark', at: 'tip', sfx: 'clang', shake: .35 },
      { t: 7.86, twirl: [2, .16], fx: 'charge', at: 'att', text: '¡LANZA DEL DRAGÓN!', who: 'att', slow: .24 },
      { t: 8.18, fx: 'stab', at: 'vic', imp: 1, hs: .18, shake: 1.1 },
      { t: 8.19, fx: 'boom', at: 'vic', big: 1, r: 4.4 },
      { t: 8.20, fx: 'ring', at: 'vic', r: 3.8, face: 1 },
      { t: 8.21, fx: 'crack', at: 'ground', r: 5.5 },
      { t: 8.22, rel: { dmg: 18, kb: 28, up: 9, rag: 2.5 }, slow: .28 },
    ],
    // Planos del lado despejado (s: 1) dirigidos para encuadrar de cerca cada choque sin recortar cabezas ni alejarse al cielo
    shots: [
      [0, 'cl', { s: 1, d: 3.1, fov: 44, roll: -.05 }],
      [.34, 'two', { s: 1, fov: 48, roll: .04 }],
      [.92, 'faceA', { s: 1, fov: 40, roll: -.04 }],
      [1.08, 'cl', { s: 1, d: 3.2, fov: 44, roll: .05 }],
      [1.75, 'rig', { s: 1, at: 'mid', a0: 76, a1: 104, r0: 3.1, r1: 2.9, h0: .16, h1: .22, fov0: 42, fov1: 45, roll0: -4, roll1: 4, ease: 'io' }],
      [2.62, 'two', { s: 1, fov: 48, roll: -.05 }],
      [3.16, 'cl', { s: 1, d: 3.4, fov: 48, roll: .06 }],
      [3.54, 'two', { s: 1, d: 4.4, fov: 50, roll: -.04 }],
      [4.45, 'two', { s: 1, fov: 52, roll: -.04 }],
      [5.40, 'cl', { s: 1, d: 3.4, fov: 46, roll: .05 }],
      [6.15, 'cl', { s: 1, d: 3.3, fov: 46, roll: -.06 }],
      [6.66, 'two', { s: 1, d: 4.5, fov: 52 }],
      [7.18, 'cl', { s: 1, d: 3.8, fov: 50, roll: .05 }],
      [7.86, 'faceA', { s: 1, fov: 38, roll: -.05 }],
      [8.16, 'clv', { s: 1, d: 3.6, fov: 48, roll: .08 }],
      [8.45, 'hero', { s: 1 }],
    ],
  };
});

/* ===== personajes/redbird/Skills/Animation/_sin_habilidad/redExec.coreografia.js ===== */
/* Coreografía (cinemática) · personaje: redbird · habilidad: (sin habilidad asignada) · id: redExec
   Línea de tiempo de la escena: att = pose del atacante, vic = pose de la víctima, ev = eventos (golpes, efectos), shots = cámara.
   Puedes usar cualquier función del juego (applyHit, sfx, ...) dentro de los eventos. */
// lo levanta del cuello, se baja las gafas, carga los ojos a quemarropa y lo atraviesa con el láser
CF.coreografia('redExec', function () {
  return {
    dur: 3.2,
    att: [[.1, 'aCollar'], [.7, 'aCollar'], [1.0, 'visorTouch'], [1.8, 'visorTouch'], [2.0, 'aCollar'], [2.5, 'lookDown'], [3.0, 'redHero']],
    vic: [[.1, 'vLifted'], [.7, 'vDangle'], [1.5, 'vDangle'], [1.85, 'vShock1'], [2.0, 'vShock2'], [2.35, 'vLaunch']],
    apos: [[0, 0, 0, 0, 0], [.7, 0, 0, .2, 0], [2.0, 0, 0, .2, 0], [2.3, 0, 0, -.4, 0]],
    vpos: [[0, 0, 0, 1.1, 0], [.4, 0, 1.0, 1.1, 0], [1.5, 0, 1.2, 1.15, 0], [2.0, 0, 1.25, 1.2, 0]],
    ev: [
      { t: .1, text: '¡TE TENGO!', who: 'att' },
      { t: .5, hit: 2, fx: 'impact' },
      { t: 1.0, eyes: 1, fx: 'charge', at: 'eyes' },
      { t: 1.3, fx: 'charge', at: 'eyes' },
      { t: 1.6, fx: 'charge', at: 'eyes', sfx: 'ult' },
      { t: 1.85, hit: 3, fx: 'beam', len: 3, imp: 1 },
      { t: 2.0, rel: { dmg: 11, kb: 30, up: 4, rag: 2.3 }, fx: 'beam', big: 1, len: 14, slow: .3 },
      { t: 2.05, fx: 'flash', op: .55 },
      { t: 2.6, eyes: 0 },
    ],
    shots: [[0, 'two'], [.45, 'lowA'], [.95, 'otsV'], [1.55, 'faceV'], [1.85, 'ots', { fov: 40 }], [2.05, 'wide'], [2.5, 'hero']],
  };
});

/* ===== personajes/redbird/Skills/Animation/_sin_habilidad/redKick.coreografia.js ===== */
/* Coreografía (cinemática) · personaje: redbird · habilidad: (sin habilidad asignada) · id: redKick
   Línea de tiempo de la escena: att = pose del atacante, vic = pose de la víctima, ev = eventos (golpes, efectos), shots = cámara.
   Puedes usar cualquier función del juego (applyHit, sfx, ...) dentro de los eventos. */
// patada al cielo, lo sigue en el aire a patadas, se da vuelta encima de él y lo baja con un rayo de los ojos
CF.coreografia('redKick', function () {
  return {
    dur: 3.0,
    att: [[.05, 'kick_w'], [.18, 'kickHigh'], [.45, 'jump'], [.7, 'kick'], [.9, 'kickHigh'], [1.1, 'kick'], [1.4, 'aUpside'], [1.7, 'aUpside'], [2.0, 'fall'], [2.35, 'land'], [2.8, 'redStance']],
    vic: [[.18, 'vKick1'], [.45, 'vLaunch'], [.7, 'vKick2'], [.9, 'vKick1'], [1.1, 'vSpinA'], [1.55, 'vFloat'], [1.8, 'vBack'], [2.2, 'downB']],
    apos: [[0, 0, 0, 0, 0], [.2, 0, 0, .3, 0], [.7, 0, 3.0, .8, 0], [1.1, 0, 4.4, .9, 0], [1.4, 0, 6.6, 1.3, 0], [1.75, 0, 6.4, 1.3, 0], [2.3, 0, 0, .3, 0, 'i']],
    vpos: [[0, 0, 0, 1.1, 0], [.18, 0, .5, 1.3, 0], [.7, 0, 3.6, 1.9, 0], [1.1, 0, 4.8, 2.0, 1], [1.4, 0, 5.2, 2.1, 3], [1.75, 0, 5.0, 2.0, 3.14], [2.1, 0, 0, 2.1, 3.14, 'i']],
    ev: [
      { t: .18, hit: 3, fx: 'impact', imp: 1 },
      { t: .7, hit: 2, fx: 'slash', tilt: 1.2 },
      { t: .9, hit: 2, fx: 'slash', tilt: -1 },
      { t: 1.1, hit: 2, fx: 'impact' },
      { t: 1.45, eyes: 1, fx: 'charge', at: 'eyes', slow: .25 },
      { t: 1.75, rel: { dmg: 8, kb: 0, up: -26, rag: 2 }, fx: 'beam', big: 1, len: 4 },
      { t: 2.1, fx: 'boom', at: 'ground', r: 2.8, big: 1 },
      { t: 2.12, fx: 'crack', at: 'ground', eyes: 0 },
    ],
    shots: [[0, 'lowA', { s: -1 }], [.4, 'up'], [.8, 'orbit', { r: 4.5, spd: 2.8, h: 1 }], [1.35, 'faceA', { s: -1 }], [1.75, 'top'], [2.1, 'ground'], [2.5, 'hero']],
  };
});

/* ===== personajes/gato/Skills/Animation/Cadena Mágica/gatoChain.coreografia.js ===== */
/* Coreografía (cinemática) · personaje: gato · habilidad: Cadena Mágica · id: gatoChain
   Línea de tiempo de la escena: att = pose del atacante, vic = pose de la víctima, ev = eventos (golpes, efectos), shots = cámara.
   Puedes usar cualquier función del juego (applyHit, sfx, ...) dentro de los eventos. */
// hechizo que lo atrae, lo frena a un palmo, le da un golpecito en la frente y lo hace estallar
CF.coreografia('gatoChain', function () {
  return {
    dur: 2.8, pull: 1, attClip: 'cine_cadena', vicClip: 'cine_vic_cadena',
    att: [[.1, 'magicPalm'], [.55, 'magicPalm'], [.8, 'bow'], [1.2, 'bow'], [1.4, 'point'], [1.6, 'point'], [1.75, 'elegant'], [2.6, 'gatoHero']],
    vic: [[.1, 'vFloat'], [.6, 'vFrozenStand'], [1.4, 'vFrozenStand'], [1.6, 'vStagger'], [1.95, 'vShock1'], [2.1, 'vLaunch']],
    apos: [[0, 0, 0, 0, 0], [1.75, 0, 0, 0, 0], [2.0, 0, 0, -.4, 3.14]],
    vpos: [[.55, 0, .6, 1.0, 0], [1.4, 0, .5, 1.0, 0], [1.6, 0, .1, 1.2, 0], [1.95, 0, 0, 1.4, 0]],
    ev: [
      { t: .05, fx: 'magic', hit: 2 },
      { t: .6, text: 'Shh...', who: 'att' },
      { t: 1.4, fx: 'ring', at: 'vic', r: 1.2, face: 1 },
      { t: 1.6, hit: 1, sfx: 'block' },
      { t: 1.75, eyes: 1 },
      { t: 1.95, fx: 'charge' },
      { t: 2.1, rel: { dmg: 9, kb: 20, up: 6, rag: 2.2 }, fx: 'boom', r: 2.2, slow: .3 },
      { t: .3, fx: 'ring', at: 'vic', r: 1.6 },
      { t: 1.2, text: 'Quietito...', who: 'att' },
      { t: 1.58, fx: 'impact', imp: 1 },
      { t: 2.0, fx: 'charge', at: 'vic' },
      { t: 2.6, text: 'Qué desastre.', who: 'att' },
    ],
    shots: [[0, 'follow'], [.6, 'two', { fov: 50 }], [1.25, 'faceV', { fov: 36 }], [1.55, 'faceA', { s: -1, fov: 34 }], [1.95, 'otsV', { fov: 44 }], [2.15, 'wide'], [2.55, 'hero', { s: -1 }]],
  };
});

/* ===== personajes/gato/Skills/Animation/Truco Final/gatoTrick.coreografia.js ===== */
/* Coreografía (cinemática) · personaje: gato · habilidad: Truco Final · id: gatoTrick
   Línea de tiempo de la escena: att = pose del atacante, vic = pose de la víctima, ev = eventos (golpes, efectos), shots = cámara.
   Puedes usar cualquier función del juego (applyHit, sfx, ...) dentro de los eventos. */
// reverencia burlona, lo levanta con el cetro, lo da vuelta en el aire y una copia lo remata desde abajo
CF.coreografia('gatoTrick', function () {
  return {
    dur: 3.4, attClip: 'cine_truco', vicClip: 'cine_vic_truco',
    att: [[.15, 'bow'], [.6, 'bow'], [.9, 'magicPalm'], [1.3, 'castUp'], [1.75, 'scepterW'], [2.05, 'point'], [2.4, 'scepterSmash'], [2.8, 'aTaunt'], [3.3, 'gatoHero']],
    vic: [[.2, 'vConfused'], [.9, 'vFloat'], [1.3, 'vUpside'], [1.75, 'vUpside'], [2.4, 'vLaunch'], [2.8, 'vBack']],
    apos: [[0, 0, 0, 0, 0], [.6, 0, 0, -.3, 0], [.9, 0, 0, 0, 0]],
    vpos: [[0, 0, 0, 1.3, 0], [.6, 0, 0, 1.5, 0], [1.3, 0, 2.2, 1.8, 3.14], [1.75, 0, 2.6, 1.9, 6.28], [2.05, 0, 2.4, 1.9, 6.6], [2.45, 0, 4.2, 2.5, 6.6], [2.8, 0, 5.5, 3.2, 7]],
    ev: [
      { t: .2, text: '¿Una reverencia?', who: 'att' },
      { t: .9, fx: 'magic', hit: 2 },
      { t: 1.35, fx: 'ring', r: 2.5, hit: 2 },
      { t: 1.75, fx: 'magic' },
      { t: 2.05, fx: 'clone', a: 1.57 },
      { t: 2.3, fx: 'copies' },
      { t: 2.45, rel: { dmg: 10, kb: 6, up: 14, rag: 2.4 }, fx: 'xcut', slow: .35 },
      { t: 2.5, fx: 'flash', op: .4 },
      { t: 2.8, text: 'Todo era un truco.', who: 'att' },
      { t: .15, fx: 'ring', at: 'att', r: 2, face: 1 },
      { t: 1.15, fx: 'charge', at: 'vic', sfx: 'tp' },
      { t: 1.5, twirl: [1, .6] },
      { t: 1.7, fx: 'line', at: 'vic' },
      { t: 2.25, fx: 'charge', at: 'att' },
      { t: 2.6, fx: 'ring', at: 'ground', r: 3, big: 1 },
    ],
    shots: [[0, 'hero', { s: -1, fov: 50 }], [.55, 'faceA', { fov: 38 }], [.95, 'lowV', { fov: 54 }], [1.45, 'orbit', { r: 4.2, h: 1.5, spd: -2.2, fov: 50 }], [2.0, 'faceV', { fov: 38 }], [2.28, 'up', { fov: 56 }], [2.5, 'wide'], [2.8, 'faceA', { s: -1, fov: 36 }], [3.2, 'hero']],
  };
});

/* ===== personajes/gato/Skills/Animation/_sin_habilidad/gatoCopies.coreografia.js ===== */
/* Coreografía (cinemática) · personaje: gato · habilidad: (sin habilidad asignada) · id: gatoCopies
   Línea de tiempo de la escena: att = pose del atacante, vic = pose de la víctima, ev = eventos (golpes, efectos), shots = cámara.
   Puedes usar cualquier función del juego (applyHit, sfx, ...) dentro de los eventos. */
// cuatro copias aparecen alrededor y lo pasan de una a otra como pelota; el verdadero espera y lo remata
CF.coreografia('gatoCopies', function () {
  return {
    dur: 3.2, catch: 2, attClip: 'cine_copias', vicClip: 'cine_vic_copias',
    att: [[.1, 'cast'], [.35, 'signs'], [1.6, 'signs'], [1.9, 'scepterW'], [2.15, 'scepterSmash'], [2.6, 'aTaunt'], [3.1, 'elegant']],
    vic: [[.35, 'hurtSideL'], [.6, 'hurtSideR'], [.85, 'vGut'], [1.1, 'vSpinA'], [1.4, 'vFlip'], [1.75, 'vFloat'], [2.15, 'vLaunch'], [2.6, 'vBack']],
    apos: [[0, 0, 0, 0, 0], [.35, 0, 0, -2.2, 0, 'c'], [1.8, 0, 0, -2.2, 0], [2.0, 0, 0, .6, 0]],
    vpos: [[0, 0, 0, 1.2, 0], [.35, .8, .2, 1.4, .9], [.6, -.8, .4, 1.5, -.9], [.85, 0, .6, 2.3, 0], [1.1, 0, 1.6, 1.5, 3], [1.4, 0, 2.4, .9, 6], [1.75, 0, 1.6, 1.2, 6.28], [2.15, 0, 1.4, 1.4, 6.28], [2.6, 0, 3.4, 5, 6.28]],
    ev: [
      { t: .2, fx: 'copies', text: '¿Cuál soy yo?', who: 'att' },
      { t: .35, hit: 2, fx: 'clone', a: 0 },
      { t: .6, hit: 2, fx: 'clone', a: 1.57 },
      { t: .85, hit: 2, fx: 'clone', a: 3.14 },
      { t: 1.1, hit: 2, fx: 'clone', a: -1.57, imp: 1 },
      { t: 1.4, fx: 'magic' },
      { t: 2.15, rel: { dmg: 8, kb: 16, up: 10, rag: 2.2 }, fx: 'impact', big: 1, slow: .3 },
      { t: 2.17, fx: 'magic' },
      { t: .35, fx: 'line' },
      { t: .6, fx: 'line' },
      { t: .85, fx: 'line' },
      { t: 1.1, fx: 'line' },
      { t: 1.6, text: 'Por aquí...', who: 'att' },
      { t: 1.78, twirl: [1, .5] },
      { t: 2.0, fx: 'charge', at: 'att' },
      { t: 2.6, text: '¡Era yo!', who: 'att' },
    ],
    shots: [[0, 'two', { fov: 52 }], [.3, 'top'], [.8, 'orbit', { r: 5, spd: 3.4 }], [1.35, 'lowV', { s: -1, fov: 54 }], [1.8, 'ots', { fov: 42 }], [2.15, 'faceA', { fov: 40 }], [2.6, 'hero', { s: -1 }]],
  };
});

/* ===== personajes/sekza/Skills/Animation/Cacería/sekHunt.coreografia.js ===== */
/* Coreografía (cinemática) · personaje: sekza · habilidad: Cacería · id: sekHunt
   Línea de tiempo de la escena: att = pose del atacante, vic = pose de la víctima, ev = eventos (golpes, efectos), shots = cámara.
   Puedes usar cualquier función del juego (applyHit, sfx, ...) dentro de los eventos. */
// Cacería: lo atrapa con las garras, lo sube hasta las nubes y lo suelta en picada contra el piso
CF.coreografia('sekHunt', function () {
  return {
    dur: 3.4,
    att: [[.1, 'aCollar'], [.5, 'castUp'], [.9, 'aCollar'], [1.7, 'aCollar'], [2.0, 'fall'], [2.5, 'land'], [3.2, 'ninja']],
    vic: [[.1, 'vLifted'], [.9, 'vDangle'], [1.7, 'vDangle'], [2.0, 'vBack'], [2.45, 'downB']],
    apos: [[0, 0, 0, 0, 0], [.45, 0, 0, .2, 0], [1.1, 0, 8.4, .3, 0], [1.7, 0, 9.4, .3, 0], [2.3, 0, 0, .2, 0, 'i']],
    vpos: [[0, 0, 0, 1.1, 0], [.45, 0, .8, 1.1, 0], [1.1, 0, 8.3, 1.2, 0], [1.7, 0, 9.1, 1.25, 0], [2.3, 0, .2, 1.5, 0, 'i']],
    ev: [
      { t: .1, text: '¡A CAZAR!', who: 'att' },
      { t: .5, hit: 2, fx: 'impact' },
      { t: .6, fx: 'ring', at: 'att', r: 4, face: 1 },
      { t: 1.0, fx: 'magic', at: 'att' },
      { t: 1.7, text: '¡ADIÓS!', who: 'att' },
      { t: 2.28, rel: { dmg: 14, kb: 6, up: 0, rag: 1.8 }, fx: 'boom', at: 'ground', r: 3.4, big: 1, slow: .25 },
      { t: 2.3, fx: 'crack', at: 'ground' },
    ],
    shots: [[0, 'two'], [.45, 'lowA'], [1.0, 'up'], [1.5, 'orbit', { r: 5, spd: 2, h: 1 }], [2.0, 'top'], [2.3, 'ground'], [2.8, 'hero']],
  };
});

/* ===== personajes/sekza/Skills/Animation/Vuelo Sin Retorno/sekPlane.coreografia.js ===== */
/* Coreografía (cinemática) · personaje: sekza · habilidad: Vuelo Sin Retorno (ulti, habilidad 3) · id: sekPlane
   Sekza hace un dash para agarrar a alguien (si no atrapa a nadie la habilidad solo falla: eso lo decide el movimiento sekAbduct, no esta escena).
   Si lo atrapa:
     I    GIRO       lo agarra, da vueltas cada vez mas rapido (varias) y lo lanza al cielo
     II   DESPEGUE   se agacha, abre las alas y sale volando con fuerza detras de la victima
     III  NUBES      la victima, en las nubes, intenta volar pero se asusta y solo da vueltas sin control
     IV   PAJAROS    Sekza llega y lo golpea; cruzan pajarones enormes que lo embisten uno tras otro
     V    AVION      pasa un avion: Sekza lo patea por la puerta y entra tras el
     VI   PASILLO    la victima corre por el pasillo, Sekza corre mucho mas rapido, la alcanza y la estrella contra el piso (compuerta)
     VII  CAIDA      la victima cae a toda velocidad y choca con el suelo; Sekza mira desde el avion, salta y cae de pie
   att = poses de Sekza, vic = poses de la victima, apos/vpos = [t, x(derecha), y(altura), z(adelante), giro] respecto de donde empezo la escena,
   props = el avion (con su interior) y las nubes, ev = eventos, shots = camara. Todo el avion se mueve con la funcion planeX(t). */
CF.coreografia('sekPlane', function () {
  const P = (n, o) => Object.assign({}, POSE[n], o || {});
  const S = 1, TAU2 = Math.PI * 2;
  const H = 44;                          // altura de las nubes y del avion
  const PZ = 7;                          // linea por la que pasa el avion (z de la escena)
  const FLOOR = H - 1.3;                 // piso del avion
  const T_KICK = 7.6, T_HATCH = 9.9, T_HIT = 11.0;
  // posicion del avion: llega rapido, pasa justo frente a la victima cuando la patean y se "frena" para el interior
  const planeX = t => {
    const x0 = 1.0;
    if (t <= T_KICK) return x0 + 32 * (t - T_KICK);
    const u = t - T_KICK;
    if (u <= .8) return x0 + 32 * u - (29 / 1.6) * u * u;
    return x0 + 32 * .8 - (29 / 1.6) * .64 + 3 * (u - .8);
  };
  const DOOR = -2.2;                     // la puerta esta 2.2 m detras del centro del avion (lado de la victima)
  // ---------------- poses de la victima
  const FLAIL = (i) => {                 // intenta volar: brazos que aletean, piernas pataleando y gira sin control
    const up = i % 2 === 0;
    return { ix: -i * 1.05, tx: 0, hx: .3, alx: up ? -2.7 : -.6, arx: up ? -.6 : -2.7, alz: .7, arz: -.7, llx: up ? -.9 : .6, lrx: up ? .6 : -.9, by: -1 };
  };
  const V_HELD = P('vLifted'), V_DANGLE = P('vDangle');
  const V_SCARED = P('vConfused');
  const RUN_V = P('jSprint', { hx: .35, ix: .35 });
  const V_FALL_IN = P('hurtFwd', { ix: .5, by: -2 });
  const V_DOWN = P('down');
  const V_PLUNGE = { ix: 1.1, tx: .5, hx: .2, alx: -2.9, arx: -2.9, llx: .9, lrx: .9, by: -1 };   // cae de cabeza con los brazos arriba
  // ---------------- poses de Sekza
  const A_GRAB = P('aCollar');
  const A_SPIN = P('aCollar', { ty: .4 });
  const A_CROUCH = P('charge', { by: -6, ix: .35, tx: .3, alx: -.4, arx: -.4, alz: .9, arz: -.9, llx: -1.1, lrx: -1.1 });   // se agacha con las alas abiertas
  const A_LAUNCH = P('castUp', { ix: -.35, tx: -.3, llx: .6, lrx: .6 });
  const A_FLY = { ix: .9, tx: .3, by: 0, hx: -.4, alx: -.2, arx: -.2, alz: .5, arz: -.5, llx: .35, lrx: .35 };      // vuela como flecha, inclinado
  const A_HOVER = P('ninja', { by: -1, alz: .6, arz: -.6 });
  const A_PUNCH_R = P('jabR', { ix: .2 }), A_PUNCH_L = P('jabL', { ix: .2 }), A_HOOK = P('hook'), A_KICK = P('kick');
  const A_RUN = P('jSprint', { ix: .6 });
  const A_CATCH = P('aCatch');
  const A_SLAM = P('slamDown');
  const A_LOOK = P('point', { hx: .6, ix: .15 });
  const A_DIVE = P('jDive', { ix: 1.3 });
  const A_LAND = P('land', { by: -7, ix: .45, tx: .3, alx: -.6, arx: .3, llx: -1.3, lrx: -.2 });
  const A_HERO = P('ninja');
  // ---------------- recorridos
  const att = [], vic = [], apos = [], vpos = [];
  const R = 1.5;
  // I-II. AGARRE, GIRO Y LANZAMIENTO: es la película de BBS (Agarrarecena1), que empieza en el tick 19 del dash (ver sekAbduct.js).
  //   Sekza usa el clip agarrar_sekza y la víctima agarrar_victima; sus recorridos y la cámara salen de la película (tools/bbs_escena.py).
  //   La película termina con los dos subiendo al cielo: unas nubes los tapan (cloudBank) y ahí se pasa, sin que se note, a la escena de las nubes.
  // <<BBS-ESCENA1  (generado por tools/bbs_escena.py a partir de Agarrarecena1.dat: no editar a mano)
  const BB_APOS = [[0.0,-0.0,0.472,0.0,0.0],[0.05,-0.0,0.508,0.928,0.0],[0.1,-0.0,0.347,1.529,0.0],[0.15,-0.0,0.168,2.109,0.0],[0.2,-0.0,0.089,2.28,0.0],[0.25,-0.0,0.03,2.351,0.0],[0.3,-0.0,-0.006,2.391,0.0],[0.35,-0.0,-0.01,2.396,0.0],[0.4,-0.0,-0.012,2.4,0.0],[0.45,-0.0,-0.015,2.402,0.0],[0.5,-0.0,-0.016,2.403,0.0],[0.55,-0.0,-0.018,2.402,0.0],[0.6,-0.0,-0.018,2.401,0.0],[0.65,-0.0,-0.019,2.399,0.0],[0.7,-0.0,-0.019,2.397,0.0],[0.75,-0.0,-0.018,2.394,0.0],[0.8,-0.0,-0.018,2.39,0.0],[0.85,-0.0,-0.017,2.387,0.0],[0.9,-0.0,-0.016,2.383,0.0],[0.95,-0.0,-0.015,2.38,0.0],[1.0,-0.0,-0.014,2.377,0.0],[1.05,-0.0,-0.013,2.374,0.0],[1.1,-0.0,-0.012,2.373,0.0],[1.15,-0.0,-0.011,2.371,0.0],[1.2,-0.0,-0.009,2.371,0.0],[1.25,-0.0,-0.008,2.372,0.0],[1.3,-0.0,-0.007,2.375,0.0],[1.35,-0.0,-0.007,2.378,0.0],[1.4,-0.0,-0.006,2.384,0.0],[1.45,-0.0,-0.006,2.391,0.0],[1.5,-0.0,-0.006,2.444,0.0],[1.55,-0.0,-0.006,2.52,0.0],[1.6,-0.0,-0.006,2.61,0.0],[1.65,-0.0,-0.006,2.705,0.0],[1.7,-0.0,-0.006,2.796,0.0],[1.75,-0.0,-0.006,2.872,0.0],[1.8,-0.0,-0.006,2.925,0.0],[1.85,-0.0,-0.006,2.925,0.0],[1.9,-0.0,-0.006,2.925,0.0],[1.95,-0.0,-0.006,2.925,0.0],[2.0,-0.0,-0.006,2.925,0.0],[2.05,-0.0,-0.006,2.925,0.0],[2.1,-0.0,-0.006,2.925,0.0],[2.15,-0.0,-0.006,2.925,0.0],[2.2,-0.0,-0.006,2.925,0.0],[2.25,-0.0,-0.006,2.925,0.0],[2.3,-0.0,-0.006,2.925,0.0],[2.35,-0.0,-0.006,2.925,0.0],[2.4,-0.0,-0.006,2.925,0.0],[2.45,-0.0,-0.006,2.925,0.0],[2.5,-0.0,-0.045,2.925,0.0],[2.55,-0.0,-0.1,2.925,0.0],[2.6,-0.0,-0.165,2.925,0.0],[2.65,-0.0,-0.231,2.925,0.0],[2.7,-0.0,-0.293,2.925,0.0],[2.75,-0.0,-0.344,2.925,0.0],[2.8,-0.0,-0.408,2.925,0.0],[2.85,-0.0,-0.468,2.925,0.0],[2.9,-0.0,-0.519,2.925,0.0],[2.95,-0.0,-0.559,2.925,0.0],[3.0,-0.019,0.088,2.437,0.0],[3.05,-0.057,1.392,1.471,0.0],[3.1,-0.103,2.997,0.285,0.0],[3.15,-0.156,4.844,-1.079,0.0],[3.2,-0.214,6.877,-2.579,0.0],[3.25,-0.276,9.037,-4.171,0.0],[3.3,-0.34,11.265,-5.813,0.0],[3.35,-0.405,13.503,-7.462,0.0],[3.4,-0.467,15.694,-9.077,0.0],[3.45,-0.527,17.779,-10.614,0.0],[3.5,-0.582,19.701,-12.03,0.0],[3.55,-0.631,21.4,-13.284,0.0],[3.6,-0.672,22.819,-14.332,0.0],[3.65,-0.703,23.9,-15.131,0.0]];
  const BB_VPOS = [[0.0,-0.0,0.0,1.778,3.142],[0.05,-0.0,0.066,1.41,3.142],[0.1,-0.0,0.084,1.692,3.142],[0.15,-0.0,-0.183,2.129,3.142],[0.2,-0.0,-0.45,2.566,3.142],[0.25,-0.0,-0.45,2.566,3.142],[0.3,-0.0,-0.45,2.566,3.142],[0.35,-0.0,-0.45,2.566,3.142],[0.4,-0.0,-0.45,2.566,3.142],[0.45,-0.0,-0.45,2.566,3.142],[0.5,-0.0,-0.45,2.566,3.142],[0.55,-0.0,-0.45,2.566,3.142],[0.6,-0.0,-0.45,2.566,3.142],[0.65,-0.0,-0.45,2.566,3.142],[0.7,-0.0,-0.45,2.566,3.142],[0.75,-0.0,-0.45,2.566,3.142],[0.8,-0.0,-0.45,2.566,3.142],[0.85,-0.0,-0.45,2.566,3.142],[0.9,-0.0,-0.45,2.566,3.142],[0.95,-0.0,-0.45,2.566,3.142],[1.0,-0.0,-0.45,2.566,3.142],[1.05,-0.0,-0.45,2.566,3.142],[1.1,-0.0,-0.45,2.566,3.142],[1.15,-0.0,-0.45,2.566,3.142],[1.2,-0.0,-0.45,2.566,3.142],[1.25,-0.0,-0.45,2.566,3.142],[1.3,-0.0,-0.45,2.566,3.142],[1.35,-0.0,-0.45,2.566,3.142],[1.4,-0.003,-0.45,2.564,3.142],[1.45,-0.011,-0.449,2.559,3.142],[1.5,-0.021,-0.448,2.554,3.142],[1.55,-0.033,-0.446,2.548,3.142],[1.6,-0.045,-0.445,2.541,3.142],[1.65,-0.057,0.529,1.913,3.142],[1.7,-0.07,1.762,1.119,3.142],[1.75,-0.082,3.219,0.182,3.142],[1.8,-0.095,4.866,-0.876,3.142],[1.85,-0.107,6.669,-2.034,3.142],[1.9,-0.12,8.592,-3.268,3.142],[1.95,-0.132,10.602,-4.558,3.142],[2.0,-0.144,12.663,-5.88,3.142],[2.05,-0.155,14.742,-7.214,3.142],[2.1,-0.165,16.803,-8.535,3.142],[2.15,-0.175,18.812,-9.824,3.142],[2.2,-0.183,20.735,-11.056,3.142],[2.25,-0.191,22.537,-12.211,3.142],[2.3,-0.197,24.184,-13.265,3.142],[2.35,-0.201,25.64,-14.198,3.142],[2.4,-0.199,26.872,-14.983,3.142],[2.45,-0.197,27.844,-15.603,3.142],[2.5,-0.197,27.844,-15.603,3.142],[2.55,-0.197,27.844,-15.603,3.142],[2.6,-0.197,27.844,-15.603,3.142],[2.65,-0.197,27.844,-15.603,3.142],[2.7,-0.197,27.844,-15.603,3.142],[2.75,-0.197,27.844,-15.603,3.142],[2.8,-0.197,27.844,-15.603,3.142],[2.85,-0.197,27.844,-15.603,3.142],[2.9,-0.197,27.844,-15.603,3.142],[2.95,-0.197,27.844,-15.603,3.142],[3.0,-0.197,27.844,-15.603,3.142],[3.05,-0.197,27.844,-15.603,3.142],[3.1,-0.197,27.844,-15.603,3.142],[3.15,-0.197,27.844,-15.603,3.142]];
  const BB_CAM = [[0.0,1.819,1.148,2.021,-89.722,1.206,13.429,70.0],[0.05,1.819,1.148,2.021,-89.722,1.206,13.429,70.0],[0.075,1.844,1.121,2.14,-88.03,1.688,14.846,70.0],[0.1,1.889,1.084,2.305,-84.975,2.511,17.344,70.0],[0.125,1.937,1.039,2.5,-81.712,3.408,20.036,70.0],[0.15,1.969,0.992,2.71,-79.393,4.115,22.035,70.0],[0.175,1.967,0.946,2.92,-79.172,4.364,22.456,70.0],[0.2,1.913,0.906,3.113,-82.202,3.892,20.412,70.0],[0.225,1.827,0.879,3.252,-87.381,2.87,16.224,70.0],[0.25,1.706,0.853,3.394,-94.895,1.304,9.626,70.0],[0.275,1.56,0.827,3.539,-104.051,-0.634,1.533,70.0],[0.3,1.397,0.802,3.682,-114.157,-2.771,-7.144,70.0],[0.325,1.229,0.778,3.821,-124.517,-4.936,-15.493,70.0],[0.35,1.064,0.756,3.953,-134.441,-6.954,-22.601,70.0],[0.375,0.913,0.735,4.075,-143.233,-8.654,-27.554,70.0],[0.4,0.784,0.716,4.184,-150.201,-9.864,-29.442,70.0],[0.425,0.695,0.703,4.263,-154.573,-10.451,-28.343,70.0],[0.45,0.609,0.69,4.338,-158.404,-10.793,-25.251,70.0],[0.475,0.527,0.679,4.407,-161.741,-10.941,-20.596,70.0],[0.5,0.449,0.669,4.472,-164.635,-10.942,-14.809,70.0],[0.525,0.376,0.659,4.531,-167.133,-10.845,-8.319,70.0],[0.55,0.308,0.65,4.585,-169.284,-10.7,-1.558,70.0],[0.575,0.246,0.642,4.633,-171.137,-10.556,5.046,70.0],[0.6,0.189,0.635,4.676,-172.741,-10.46,11.061,70.0],[0.625,0.14,0.628,4.714,-174.145,-10.462,16.058,70.0],[0.65,0.097,0.621,4.745,-175.397,-10.611,19.606,70.0],[0.675,0.072,0.616,4.763,-176.108,-10.845,21.343,70.036],[0.7,0.051,0.612,4.776,-176.558,-11.189,22.745,70.134],[0.725,0.034,0.609,4.784,-176.782,-11.616,23.841,70.276],[0.75,0.021,0.605,4.789,-176.815,-12.103,24.662,70.446],[0.775,0.011,0.602,4.791,-176.689,-12.623,25.235,70.628],[0.8,0.004,0.599,4.79,-176.439,-13.151,25.591,70.803],[0.825,0.0,0.597,4.786,-176.099,-13.663,25.76,70.957],[0.85,-0.002,0.595,4.782,-175.703,-14.132,25.771,71.071],[0.875,-0.003,0.593,4.777,-175.285,-14.533,25.653,71.13],[0.9,-0.003,0.591,4.771,-174.879,-14.842,25.436,71.116],[0.925,-0.001,0.589,4.765,-174.519,-15.032,25.15,71.013],[0.95,0.0,0.588,4.761,-174.239,-15.079,24.825,70.803],[0.975,0.002,0.586,4.758,-174.072,-14.957,24.488,70.471],[1.0,0.002,0.585,4.757,-174.054,-14.64,24.172,70.0],[1.025,0.003,0.584,4.757,-174.113,-14.11,23.878,69.418],[1.05,0.003,0.583,4.757,-174.176,-13.291,23.519,68.65],[1.075,0.003,0.582,4.756,-174.245,-12.232,23.092,67.724],[1.1,0.003,0.581,4.755,-174.325,-10.981,22.598,66.67],[1.125,0.004,0.581,4.754,-174.418,-9.587,22.036,65.517],[1.15,0.005,0.58,4.753,-174.527,-8.1,21.407,64.295],[1.175,0.007,0.58,4.752,-174.657,-6.567,20.709,63.032],[1.2,0.011,0.58,4.751,-174.81,-5.039,19.942,61.758],[1.225,0.016,0.58,4.75,-174.989,-3.562,19.105,60.503],[1.25,0.022,0.58,4.749,-175.199,-2.187,18.2,59.295],[1.275,0.031,0.58,4.748,-175.442,-0.962,17.224,58.164],[1.3,0.041,0.581,4.748,-175.722,0.064,16.177,57.14],[1.325,0.054,0.582,4.748,-176.042,0.843,15.06,56.251],[1.35,0.069,0.583,4.749,-176.406,1.325,13.872,55.527],[1.375,0.087,0.584,4.75,-176.816,1.463,12.612,54.997],[1.4,0.108,0.585,4.752,-177.277,1.206,11.28,54.691],[1.425,0.153,0.589,4.756,-178.227,-0.125,8.587,54.662],[1.45,0.21,0.597,4.76,-179.464,-2.462,5.069,55.102],[1.475,0.277,0.607,4.766,-180.904,-5.573,1.002,55.915],[1.5,0.351,0.618,4.772,-182.464,-9.228,-3.337,57.007],[1.525,0.427,0.628,4.779,-184.058,-13.196,-7.671,58.283],[1.55,0.503,0.637,4.787,-185.605,-17.248,-11.725,59.648],[1.575,0.574,0.642,4.795,-187.019,-21.153,-15.222,61.006],[1.6,0.637,0.644,4.803,-188.217,-24.68,-17.885,62.263],[1.625,0.689,0.64,4.812,-189.116,-27.6,-19.438,63.323],[1.65,0.726,0.629,4.821,-189.631,-29.68,-19.606,64.091],[1.675,0.737,0.621,4.826,-189.721,-30.335,-19.133,64.348],[1.7,0.746,0.611,4.831,-189.725,-30.864,-18.297,64.582],[1.725,0.752,0.599,4.836,-189.652,-31.279,-17.132,64.795],[1.75,0.756,0.586,4.841,-189.509,-31.588,-15.67,64.988],[1.775,0.757,0.571,4.847,-189.303,-31.802,-13.945,65.163],[1.8,0.757,0.554,4.853,-189.04,-31.931,-11.99,65.32],[1.825,0.756,0.537,4.859,-188.73,-31.985,-9.837,65.46],[1.85,0.752,0.519,4.865,-188.378,-31.973,-7.521,65.586],[1.875,0.748,0.5,4.871,-187.992,-31.906,-5.073,65.698],[1.9,0.742,0.48,4.877,-187.579,-31.793,-2.527,65.798],[1.925,0.736,0.461,4.884,-187.147,-31.644,0.084,65.887],[1.95,0.729,0.441,4.89,-186.703,-31.47,2.727,65.967],[1.975,0.722,0.422,4.896,-186.253,-31.279,5.368,66.038],[2.0,0.714,0.403,4.902,-185.806,-31.083,7.976,66.101],[2.025,0.706,0.384,4.907,-185.369,-30.89,10.516,66.159],[2.05,0.699,0.366,4.913,-184.948,-30.712,12.956,66.213],[2.075,0.692,0.35,4.918,-184.552,-30.557,15.262,66.263],[2.1,0.685,0.334,4.922,-184.187,-30.436,17.402,66.311],[2.125,0.68,0.32,4.927,-183.86,-30.358,19.342,66.358],[2.15,0.675,0.307,4.931,-183.58,-30.334,21.049,66.406],[2.175,0.671,0.296,4.934,-183.352,-30.373,22.491,66.456],[2.2,0.669,0.288,4.937,-183.186,-30.486,23.635,66.509],[2.225,0.667,0.274,4.942,-182.954,-30.973,25.351,66.586],[2.25,0.666,0.266,4.944,-182.837,-31.706,26.277,66.59],[2.275,0.665,0.263,4.946,-182.817,-32.602,26.567,66.542],[2.3,0.665,0.263,4.945,-182.872,-33.578,26.374,66.463],[2.325,0.666,0.266,4.944,-182.984,-34.548,25.85,66.374],[2.35,0.667,0.271,4.943,-183.134,-35.43,25.149,66.296],[2.375,0.668,0.277,4.941,-183.302,-36.139,24.424,66.249],[2.4,0.668,0.282,4.939,-183.469,-36.592,23.828,66.255],[2.425,0.669,0.286,4.938,-183.616,-36.705,23.514,66.334],[2.45,0.669,0.288,4.937,-183.723,-36.394,23.635,66.509],[2.475,0.669,0.288,4.937,-183.797,-35.73,24.036,66.715],[2.5,0.669,0.288,4.937,-183.883,-34.7,24.572,66.956],[2.525,0.669,0.288,4.937,-183.979,-33.373,25.217,67.228],[2.55,0.669,0.288,4.937,-184.081,-31.819,25.942,67.533],[2.575,0.669,0.288,4.937,-184.187,-30.106,26.722,67.87],[2.6,0.669,0.288,4.937,-184.293,-28.304,27.529,68.237],[2.625,0.669,0.288,4.937,-184.398,-26.481,28.336,68.636],[2.65,0.669,0.288,4.937,-184.499,-24.707,29.115,69.065],[2.675,0.669,0.288,4.937,-184.591,-23.05,29.841,69.524],[2.7,0.669,0.288,4.937,-184.674,-21.579,30.486,70.012],[2.725,0.669,0.288,4.937,-184.743,-20.365,31.022,70.529],[2.75,0.669,0.288,4.937,-184.797,-19.474,31.423,71.074],[2.775,0.669,0.288,4.937,-184.874,-18.507,31.796,72.169],[2.8,0.669,0.288,4.937,-184.961,-17.743,31.971,73.649],[2.825,0.669,0.288,4.937,-185.041,-17.22,31.994,75.322],[2.85,0.669,0.288,4.937,-185.099,-16.973,31.91,77.0],[2.875,0.669,0.288,4.937,-185.12,-17.039,31.765,78.49],[2.9,0.669,0.288,4.937,-185.086,-17.454,31.606,79.604],[2.925,0.669,0.288,4.937,-184.984,-18.253,31.476,80.15],[2.95,0.669,0.288,4.937,-184.797,-19.474,31.423,79.937],[2.975,0.669,0.288,4.937,-184.344,-22.255,31.423,78.123],[3.0,0.669,0.288,4.937,-183.683,-26.318,31.423,74.864],[3.025,0.669,0.288,4.937,-182.917,-31.023,31.423,70.823],[3.05,0.669,0.288,4.937,-182.151,-35.728,31.423,66.658],[3.075,0.669,0.288,4.937,-181.49,-39.791,31.423,63.03],[3.1,0.669,0.288,4.937,-181.037,-42.572,31.423,60.6]];
  // BBS-ESCENA1>>
  const faceYaw = (dx, dz) => Math.atan2(-dx, dz);   // giro para mirar hacia (dx derecha, dz adelante)
  const Y1 = 0, YW = Y1 - 1.57, V0 = Y1 + 31.4159;   // YW: Sekza mirando a la nariz del avion (giro + = mira a su izquierda); V0: giro acumulado de la victima (multiplo de 2π)
  const T_FILM = 3.65, T_VFILM = 3.15, T_CLOUD = 4.0;   // duración del clip de Sekza / de la víctima, y cuándo ya están dentro de las nubes
  BB_APOS.forEach(k => apos.push(k)); BB_VPOS.forEach(k => vpos.push(k));
  // al terminar la película se quedan en lo alto; dentro de las nubes (tapados) pasan a donde empieza la escena de las nubes
  vpos.push([T_CLOUD, 1.4, 44.6, 9.6, Y1 + 13]);
  apos.push([4.3, 2.6, 44.3, 7.4, Y1]);
  att.push([T_FILM, A_FLY], [4.3, A_HOVER]);
  vic.push([T_VFILM, FLAIL(0)], [3.6, FLAIL(1)]);
  // III. la victima en las nubes (4.0 - 5.0): intenta volar, se asusta, da vueltas
  for (let k = 0, t = T_CLOUD; t < 5.0; t += .18, k++) vic.push([+t.toFixed(2), FLAIL(k + 3)]);
  // IV. golpes y pajarones (5.0 - 7.2)
  const base = [1.2, 44.5, 9.6], hits = [[5.1, [.9, .5, .8], 'jabR'], [5.5, [-.9, -.3, .6], 'jabL'], [5.9, [.3, .9, -.9], 'hook'], [6.3, [-.8, .2, -.7], 'kick'], [6.7, [.6, -.6, .9], 'jabR']];
  vpos.push([4.8, base[0], base[1], base[2], Y1 + 15]);
  hits.forEach(([t, d], i) => {
    vpos.push([t, base[0] + d[0], base[1] + d[1], base[2] + d[2], Y1 + 17 + i * 2.6], [t + .32, base[0] + d[0] * .4, base[1] + d[1] * .4, base[2] + d[2] * .4, Y1 + 18 + i * 2.6]);
  });
  apos.push([4.8, 2.6, 44.5, 7.5, Y1]);
  hits.forEach(([t, , pose]) => { apos.push([t - .1, 2.6, 44.5, 7.6, Y1], [t + .15, 3.2, 44.6, 8.3, Y1]); att.push([t - .12, pose === 'kick' ? P('kick_w') : P(pose + '_w')], [t, P(pose)]); });
  att.push([4.9, A_HOVER], [6.9, A_HOVER]);
  // en los golpes Sekza siempre mira a la victima (con donde esta ella en ese momento)
  { const vs = vpos.slice().sort((a, b) => a[0] - b[0]);
    const vAt = t => { let k = 0; for (let i = 0; i < vs.length; i++) if (vs[i][0] <= t) k = i; const a = vs[k], b = vs[Math.min(k + 1, vs.length - 1)], u = b[0] > a[0] ? Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))) : 0; return [a[1] + (b[1] - a[1]) * u, a[3] + (b[3] - a[3]) * u]; };
    apos.forEach(k => { if (k[0] >= 4.75 && k[0] <= 7.0) { const [vx, vz] = vAt(k[0]); k[4] = faceYaw(vx - k[1], vz - k[3]); } }); }
  for (let k = 0, t = 5.0; t < 7.2; t += .22, k++) vic.push([+t.toFixed(2), P(k % 2 ? 'vFlip2' : 'vSpinA')]);
  // V. el avion pasa; Sekza lo patea por la puerta (7.0 - 8.0) y entran
  const doorX = planeX(T_KICK) + DOOR;   // x de la puerta cuando la patean
  apos.push([7.3, doorX - 1.5, 44.4, 9.4, faceYaw(1.7, 1.9)], [T_KICK - .05, doorX + .2, 44.3, 11.3, Y1 + 3.14]);   // se coloca detras de la victima, del lado contrario al avion
  // dentro del avion (a partir de 7.95 todo se mide respecto del avion)
  const inP = (t, lx, ly, lz) => [+t.toFixed(2), planeX(t) + lx, FLOOR + ly, PZ + lz];   // lx: a lo largo del avion (+ = nariz)
  // la victima sale disparada de la patada y cae dentro, deslizandose
  vpos.push([T_KICK, doorX, 44.4, 9.2, Y1 + 30], [7.85, planeX(7.85) + DOOR + .2, FLOOR + 1.2, PZ + .9, V0]);
  const push2 = (arr, t, lx, ly, lz, yw) => arr.push([...inP(t, lx, ly, lz), yw]);
  push2(vpos, 8.1, DOOR + .4, 0, 0, V0 + 1.6); push2(vpos, 8.4, DOOR + 1.0, 0, 0, V0 + 1.57);
  // se levanta y corre por el pasillo hacia la nariz (+x)
  for (let t = 8.6; t <= 9.4001; t += .1) push2(vpos, t, DOOR + 1.0 + (t - 8.6) * 5.6, 0, 0, V0 + 1.57);
  // Sekza entra, se levanta y corre MUCHO mas rapido
  apos.push([T_KICK + .1, doorX + .6, 44.2, 10.4, Y1 + 3.14]);
  push2(apos, 8.0, DOOR - .3, 0, 0, YW); push2(apos, 8.8, DOOR - .4, 0, 0, YW);
  for (let t = 8.9; t <= 9.4001; t += .1) push2(apos, t, DOOR - .4 + (t - 8.9) * 10.4, 0, 0, YW);   // la alcanza justo en 9.4 (queda medio metro detras)
  // la agarra, la empuja unos pasos y la estrella contra el piso por la compuerta
  push2(apos, 9.6, 5.0, 0, 0, YW); push2(apos, T_HATCH, 6.6, 0, 0, YW); push2(apos, T_HATCH + .3, 6.7, 0, 0, YW); push2(apos, 10.5, 6.7, 0, 0, YW);
  push2(vpos, 9.6, 5.9, 0, 0, V0 + 1.57); push2(vpos, T_HATCH - .05, 7.6, .4, 0, V0 + 1.57);
  // cae por la compuerta: aceleracion enorme hacia el suelo
  const GX = planeX(T_HATCH) + 8.0;
  for (let t = T_HATCH; t <= T_HIT + .001; t += .1) { const u = t - T_HATCH, y = Math.max(0, FLOOR - .5 * 64 * u * u); vpos.push([+t.toFixed(2), GX + u * 2, y, PZ + .2, V0 + 1.57 + u * 7]); }
  vpos.push([T_HIT + .15, GX + 2.5, 0, PZ + .2, V0 + 1.57 + 9], [13.6, GX + 2.7, 0, PZ + .2, V0 + 1.57 + 9]);
  // Sekza se queda en la compuerta, mira, y salta: cae en picada y aterriza de pie junto a la victima
  const LAND_T = 12.0, LX = GX + 6.5, LZ = PZ + 3.2;
  let A_END = faceYaw(GX + 2.7 - LX, PZ + .2 - LZ); while (A_END > YW) A_END -= Math.PI * 2;   // al aterrizar mira a la victima (girando por el lado corto)
  if (YW - A_END > Math.PI) A_END += Math.PI * 2;
  apos.push([10.9, planeX(10.9) + 6.7, FLOOR, PZ, YW], [11.3, planeX(11.3) + 6.9, FLOOR, PZ, YW]);
  for (let t = 11.4; t <= LAND_T + .001; t += .1) { const u = (t - 11.4) / (LAND_T - 11.4), e = u * u; apos.push([+t.toFixed(2), planeX(11.4) + 7 + (LX - planeX(11.4) - 7) * u, Math.max(0, FLOOR * (1 - e)), PZ + (LZ - PZ) * u, YW + (A_END - YW) * u]); }
  apos.push([LAND_T + .4, LX, 0, LZ, A_END], [13.6, LX, 0, LZ, A_END]);
  att.push([T_KICK - .2, P('kick_w')], [T_KICK, A_KICK], [7.9, A_DIVE], [8.1, A_LAND], [8.8, P('getup1')], [8.95, A_RUN], [9.4, A_RUN], [9.5, A_CATCH], [9.8, A_SLAM], [T_HATCH + .2, A_SLAM], [10.1, A_LOOK], [11.2, A_LOOK], [11.5, A_DIVE], [11.95, A_DIVE], [LAND_T + .1, A_LAND], [12.8, A_HERO]);
  vic.push([7.3, FLAIL(2)], [T_KICK, P('hurtFwd', { ix: .8 })], [7.9, V_FALL_IN], [8.2, V_DOWN], [8.5, P('getup1')], [8.7, RUN_V], [9.4, RUN_V], [9.55, P('hurtFwd', { ix: .6 })], [T_HATCH - .05, P('vDangle', { ix: 1 })], [T_HATCH + .1, V_PLUNGE], [T_HIT - .05, V_PLUNGE], [T_HIT + .2, V_DOWN], [13.6, V_DOWN]);

  // ---------------- el avion y las nubes
  const planeProp = (st) => {
    const g = new THREE.Group(), mats = [], geos = [];
    const M = (c, o) => { const m = new THREE.MeshLambertMaterial(Object.assign({ color: c, side: THREE.DoubleSide, emissive: new THREE.Color(c).multiplyScalar(.28) }, o || {})); mats.push(m); return m; };
    const B = (w, h, d, m, x, y, z, par) => { const ge = new THREE.BoxGeometry(w, h, d); geos.push(ge); const me = new THREE.Mesh(ge, m); me.position.set(x, y, z); (par || g).add(me); return me; };
    const white = M(0xf2f5f8), grey = M(0xaab4c2), blue = M(0x2f6fd0), dark = M(0x2a2f3a), red = M(0xd9363e), floor = M(0x6b7585), seat = M(0x2f6fd0), seat2 = M(0x3b4a66), glass = M(0xaee6ff, { emissive: new THREE.Color(0xaee6ff).multiplyScalar(.9) });
    // cabina: z de -12 a 10, ancho 3.6, alto 3 (suelo en y = -1.3); la pared de la puerta es la -X
    const Z0 = -12, Z1 = 10, W = 3.6, HH = 3.0, LENG = Z1 - Z0, CZ = (Z0 + Z1) / 2;
    const hatchGap = [3.6, 5.2];
    B(W, .16, 3.6 - Z0, floor, 0, -1.38, (Z0 + hatchGap[0]) / 2);                                  // piso (parte de atras)
    B(W, .16, Z1 - hatchGap[1], floor, 0, -1.38, (hatchGap[1] + Z1) / 2);                          // piso (parte de adelante)
    const hatch = B(W, .16, hatchGap[1] - hatchGap[0], red, 0, -1.38, (hatchGap[0] + hatchGap[1]) / 2);   // compuerta
    B(W, .12, LENG, white, 0, 1.5, CZ);                                                                // techo
    B(.12, HH, LENG, white, W / 2, 0, CZ);                                                             // pared +X (sin puerta)
    B(.12, HH, (-3.3) - Z0, white, -W / 2, 0, (Z0 - 3.3) / 2);                                         // pared -X, parte de atras
    B(.12, HH, Z1 - (-1.1), white, -W / 2, 0, (Z1 - 1.1) / 2);                                         // pared -X, parte de adelante
    B(.12, 1.0, 2.2, grey, -W / 2, 1.0, -2.2); B(.12, .3, 2.2, grey, -W / 2, -1.15, -2.2);            // marco de la puerta
    B(W, HH, .12, white, 0, 0, Z0); B(W, HH, .12, white, 0, 0, Z1);                                    // mamparos
    B(W - .1, .22, LENG, blue, 0, 1.38, CZ);                                                           // franja azul del techo
    // asientos: dos y dos a cada lado, mirando a la nariz
    for (let z = -9.5; z <= 8.6; z += 1.8) {
      if (z > hatchGap[0] - 1.1 && z < hatchGap[1] + 1.1) continue;
      for (const sx of [-1.15, 1.15]) {
        for (const o of [-.4, .4]) { const xx = sx + (sx < 0 ? -o * .0 : 0) + o * .0; }
        const sm = Math.round(z) % 2 ? seat : seat2;
        B(.8, .38, .8, sm, sx, -1.0, z); B(.8, .95, .16, sm, sx, -.55, z - .38); B(.5, .12, .3, grey, sx, -.1, z - .45);
      }
    }
    // ventanillas (luces) en ambas paredes y portaequipajes
    for (let z = -10; z <= 9; z += 1.8) { for (const sx of [-1, 1]) { if (sx < 0 && z > -3.7 && z < -.7) continue; B(.05, .45, .6, glass, sx * (W / 2 - .06), .35, z); B(.45, .25, 1.4, grey, sx * 1.35, 1.15, z); } }
    const glowW = new THREE.MeshBasicMaterial({ color: 0xfff6d8 }), glowO = new THREE.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: .85, depthWrite: false }), trailM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .4, depthWrite: false }), lampR = new THREE.MeshBasicMaterial({ color: 0xff2a2a }), lampG = new THREE.MeshBasicMaterial({ color: 0x2aff6a });
    mats.push(glowW, glowO, trailM, lampR, lampG);
    // ---- exterior del avion (grande): fuselaje redondo que solo se ve desde afuera (por dentro se ve la cabina), con huecos de verdad en la puerta y en la compuerta,
    //      nariz con cabina de mando, cola levantada con aleta alta, alas en flecha hacia atras con winglets, dos motores grandes con helice y fuego, ventanillas y franjas
    const FS = { side: THREE.FrontSide }, skin = M(0xf4f7fb, FS), skin2 = M(0xdfe6ef, FS), navy = M(0x23315e, FS), accent = M(0x7a4cff, FS), engM = M(0xc9d2de, FS), glassD = M(0x1b2a44, { emissive: new THREE.Color(0x5fb4ff).multiplyScalar(.35) });
    const RF = 2.45;
    const cyl = (r0, r1, len, z, m, t0 = 0, tl = Math.PI * 2, y = 0, x = 0) => { const ge = new THREE.CylinderGeometry(r1, r0, len, 28, 1, true, t0, tl); geos.push(ge); const me = new THREE.Mesh(ge, m); me.rotation.x = Math.PI / 2; me.position.set(x, y, z); g.add(me); return me; };
    const door0 = -3.3, door1 = -1.1;
    cyl(RF, RF, door0 - Z0, (Z0 + door0) / 2, skin);
    cyl(RF, RF, door1 - door0, (door0 + door1) / 2, skin, Math.PI * 1.5 + .75, Math.PI * 2 - 1.5);      // hueco de la puerta (lado -X)
    cyl(RF, RF, hatchGap[0] - door1, (door1 + hatchGap[0]) / 2, skin);
    cyl(RF, RF, hatchGap[1] - hatchGap[0], (hatchGap[0] + hatchGap[1]) / 2, skin, .9, Math.PI * 2 - 1.8);   // hueco de la compuerta (abajo)
    cyl(RF, RF, Z1 - hatchGap[1], (hatchGap[1] + Z1) / 2, skin);
    cyl(RF, .45, 7, Z1 + 3.5, skin);                                                                        // nariz
    const tip = new THREE.Mesh((() => { const ge = new THREE.SphereGeometry(.45, 12, 8); geos.push(ge); return ge; })(), skin); tip.position.set(0, 0, Z1 + 7); g.add(tip);
    for (const sx of [-1, 0, 1]) { const gl = B(sx ? .9 : 1.1, .42, .9, glassD, sx * .85, 1.12 - Math.abs(sx) * .12, Z1 + 2.7); gl.rotation.x = -.42; gl.rotation.z = -sx * .35; }   // cristales de la cabina de mando
    cyl(.7, RF, 8, Z0 - 4, skin, 0, Math.PI * 2, .55);                                                       // cola (sube un poco)
    const fin = B(.32, 6.2, 4.2, skin, 0, 4.3, Z0 - 6.2); fin.rotation.x = -.5; B(.36, 2.2, 2.6, accent, 0, 5.6, Z0 - 7.4).rotation.x = -.5;   // aleta alta con el color de Sekza
    for (const sx of [-1, 1]) { const hs = B(7.5, .26, 2.6, skin, sx * 4.2, 1.0, Z0 - 7.2); hs.rotation.y = sx * .32; }
    // ventanillas y franjas (por fuera)
    for (let z = Z0 + 1; z <= Z1 - .6; z += 1.1) for (const sx of [-1, 1]) { if (sx < 0 && z > door0 - .5 && z < door1 + .5) continue; B(.06, .38, .48, glassD, sx * 2.41, .45, z); }
    for (const sx of [-1, 1]) { B(.06, .22, LENG + 5, navy, sx * 2.44, -.25, CZ + 2.5); B(.06, .1, LENG + 5, accent, sx * 2.43, .02, CZ + 2.5); }
    // alas en flecha hacia atras, con un poco de diedro, flaps y winglets
    const fans = [], blinkers = [];
    for (const sx of [-1, 1]) {
      const w = B(15, .42, 5.6, skin, sx * 9.6, -1.35, -1.2); w.rotation.y = sx * .36; w.rotation.z = sx * .06;
      const fl = B(13, .2, 1.1, skin2, sx * 9.3, -1.45, -4.3); fl.rotation.y = sx * .36; fl.rotation.z = sx * .06;
      const tipX = 9.6 + 7.5 * Math.cos(.36), tipZ = -1.2 - 7.5 * Math.sin(.36);
      const wl = B(.24, 2.2, 1.7, accent, sx * (tipX + .1), -.4, tipZ - .3); wl.rotation.z = sx * -.25;
      blinkers.push(B(.32, .32, .32, sx < 0 ? lampR : lampG, sx * (tipX + .2), -1.25, tipZ + .4));
      // motor bajo el ala: gondola, toma de aire, helice, pilón, fuego y estela
      const ex = sx * 6.6, ey = -2.75, ez = .4;
      cyl(1.15, 1.0, 4.4, ez, engM, 0, Math.PI * 2, ey, ex);
      cyl(1.18, 1.18, .35, ez + 2.1, navy, 0, Math.PI * 2, ey, ex);
      B(.32, 1.3, 2.6, skin, ex, -1.95, ez - .2);
      const fan = new THREE.Group(); fan.position.set(ex, ey, ez + 2.0); g.add(fan);
      for (let i = 0; i < 6; i++) { const bl = B(1.9, .16, .06, dark, 0, 0, 0, fan); bl.rotation.z = i * Math.PI / 6; }
      B(.5, .5, .3, dark, 0, 0, .05, fan);
      fans.push(fan);
      const flame = new THREE.Mesh((() => { const ge = new THREE.ConeGeometry(.7, 2.0, 12); geos.push(ge); return ge; })(), glowO); flame.rotation.x = -Math.PI / 2; flame.position.set(ex, ey, ez - 3.2); g.add(flame);
      B(.6, .6, 60, trailM, ex, ey, ez - 33);
    }
    B(.45, .05, LENG - 1, glowW, -.9, 1.43, CZ); B(.45, .05, LENG - 1, glowW, .9, 1.43, CZ);
    g.visible = false; scene.add(g);
    const R = rightOf(st.yaw); g.rotation.y = Math.atan2(R.x, R.z);
    // nubes (billboards) alrededor de la zona de la pelea
    const cvs = document.createElement('canvas'); cvs.width = cvs.height = 128; const c = cvs.getContext('2d');
    for (let i = 0; i < 9; i++) { const x = 30 + Math.random() * 68, y = 44 + Math.random() * 40, r = 22 + Math.random() * 30, gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.55, 'rgba(245,250,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
    const ctex = new THREE.CanvasTexture(cvs), clouds = new THREE.Group(); scene.add(clouds);
    const NC = Math.max(14, Math.round(34 * [1, .75, .5, .3, .15][GFX.level | 0]));   // menos nubes en graficos bajos
    for (let i = 0; i < NC; i++) { const m = new THREE.SpriteMaterial({ map: ctex, transparent: true, opacity: .3 + Math.random() * .3, depthWrite: false, fog: false }); mats.push(m); const sp = new THREE.Sprite(m), s = 26 + Math.random() * 38; sp.scale.set(s, s * .6, 1); const yy = Math.random() < .5 ? 12 + Math.random() * 20 : 58 + Math.random() * 18; sp.position.copy(L2W(st.origin, st.yaw, -55 + Math.random() * 120, yy, -35 + Math.random() * 90)); /* las nubes quedan por debajo y por encima del avion (no entre las camaras) */ clouds.add(sp); }
    return {
      group: g,
      tick(t) {
        g.visible = t > 5.6 && t < 11.6; const px = planeX(t); g.position.copy(L2W(st.origin, st.yaw, px, H, PZ));
        fans.forEach(fn => { fn.rotation.z = t * 70; }); blinkers.forEach((b, i) => { b.visible = ((t * 2.2 + i * .5) % 1) < .5; });
        const flick = t > 8.6 && t < 9.9 && Math.random() < .2 ? .25 : 1; glowW.color.setRGB(1, .96, .85).multiplyScalar(flick);   // las luces del techo parpadean durante la persecucion
        if (t > T_KICK - .2) { const u = Math.max(0, t - 8.0); g.position.y += Math.sin(u * 3) * .06; g.rotation.z = Math.sin(u * 2.1) * .015; }
      },
      on(name) { if (name === 'hatch') hatch.visible = false; },
      dispose() { scene.remove(g); scene.remove(clouds); mats.forEach(m => m.dispose()); geos.forEach(x => x.dispose()); ctex.dispose(); },
    };
  };

  // ---------------- nubes que tapan el final de la película (los dos suben al cielo y la animación se queda quieta: entran en las nubes)
  const cloudBank = (st) => {
    const group = new THREE.Group(), mats = [], items = [];
    const cvs = document.createElement('canvas'); cvs.width = cvs.height = 128; const c = cvs.getContext('2d');
    for (let i = 0; i < 7; i++) { const x = 34 + Math.random() * 60, y = 40 + Math.random() * 50, r = 24 + Math.random() * 26, gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.97)'); gr.addColorStop(.6, 'rgba(247,251,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
    const tex = new THREE.CanvasTexture(cvs), last = a => a[a.length - 1];
    const cam = BB_CAM[BB_CAM.length - 1], pv = last(BB_VPOS), pa = last(BB_APOS);
    const camW = L2W(st.origin, st.yaw, cam[1], cam[2], cam[3]), tgtW = L2W(st.origin, st.yaw, (pv[1] + pa[1]) / 2, (pv[2] + pa[2]) / 2 + 2, (pv[3] + pa[3]) / 2);
    const N = Math.max(14, Math.round(30 * [1, .75, .5, .3, .15][GFX.level | 0]));
    for (let i = 0; i < N; i++) {
      const big = i < 9, u = big ? 1 : .35 + Math.random() * .6, j = big ? 5 : 14, p = camW.clone().lerp(tgtW, u); p.x += (Math.random() - .5) * j; p.y += (Math.random() - .5) * j * .8; p.z += (Math.random() - .5) * j;
      const m = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, fog: false }); mats.push(m);
      const sp = new THREE.Sprite(m), sz = (big ? 48 : 22) + Math.random() * 26; sp.scale.set(sz, sz * .75, 1); sp.position.copy(p); group.add(sp);
      items.push({ m, t0: 2.85 + Math.random() * .5, max: .75 + Math.random() * .25 });
    }
    scene.add(group);
    return {
      group,
      tick(t) { const out = 1 - clamp((t - 4.25) / .7, 0, 1); group.visible = t > 2.2 && out > 0; for (const it of items) it.m.opacity = it.max * clamp((t - it.t0) / .55, 0, 1) * out; },
      dispose() { scene.remove(group); mats.forEach(m => m.dispose()); tex.dispose(); },
    };
  };

  // ---------------- cielo: nubes de cubos (como las de Minecraft) que pasan, rachas de viento mientras vuelan y rachas hacia arriba alrededor de la victima en la caida
  const skyFx = (st) => {
    const group = new THREE.Group(), geos = [], mats = [], clouds = [], streaks = [], falls = [], LV = [1, .75, .5, .3, .15][GFX.level | 0];
    const cm = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xaac4e8, emissiveIntensity: .55, transparent: true, opacity: .93 }), sm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5, depthWrite: false }); mats.push(cm, sm);
    for (let i = 0, n = Math.max(8, Math.round(22 * LV)); i < n; i++) {
      const c = new THREE.Group(), nb = 4 + Math.floor(Math.random() * 5), deck = Math.random() < .5;
      for (let k = 0; k < nb; k++) { const ge = new THREE.BoxGeometry(3 + Math.random() * 5, 1.4 + Math.random() * 1.8, 3 + Math.random() * 4); geos.push(ge); const b = new THREE.Mesh(ge, cm); b.position.set((k - nb / 2) * 3.2 + Math.random() * 2, (Math.random() - .5) * 1.6, (Math.random() - .5) * 4); c.add(b); }
      c.userData = { px: -45 + Math.random() * 100, py: deck ? 27 + Math.random() * 10 : 52 + Math.random() * 10, pz: Math.random() < .5 ? -34 + Math.random() * 22 : 26 + Math.random() * 30, sp: 5 + Math.random() * 5 }; clouds.push(c); group.add(c);
    }
    for (let i = 0, n = Math.max(10, Math.round(34 * LV)); i < n; i++) { const ge = new THREE.BoxGeometry(.05, .05, 6 + Math.random() * 10); geos.push(ge); const m = new THREE.Mesh(ge, sm); m.userData = { x: -14 + Math.random() * 30, y: 38 + Math.random() * 14, z0: Math.random() * 120, v: 50 + Math.random() * 30 }; streaks.push(m); group.add(m); }
    for (let i = 0, n = Math.max(10, Math.round(28 * LV)); i < n; i++) { const ge = new THREE.BoxGeometry(.05, 5 + Math.random() * 7, .05); geos.push(ge); const m = new THREE.Mesh(ge, sm); m.userData = { ox: (Math.random() - .5) * 9, oz: (Math.random() - .5) * 9, ph: Math.random() * 40, v: 60 + Math.random() * 30 }; falls.push(m); group.add(m); }
    scene.add(group);
    return {
      group,
      tick(t) {
        const on = t > 3.9 && t < 11.2; group.visible = on; if (!on) return;
        const W = (x, y, z) => L2W(st.origin, st.yaw, x, y, z), fw = fwd(st.yaw), flying = t < 7.3, falling = t > 9.9 && t < 11.1;
        for (const c of clouds) { const u = c.userData; c.position.copy(W(((u.px + t * u.sp + 50) % 110) - 55, u.py, u.pz)); }
        for (const m of streaks) { m.visible = flying; if (!flying) continue; const u = m.userData; m.position.copy(W(u.x, u.y, 60 - ((u.z0 + (t - 4) * u.v) % 120) + 8)); m.rotation.y = Math.atan2(fw.x, fw.z); }
        for (const m of falls) { m.visible = falling; if (!falling) continue; const u = m.userData, v = st.tg.pos; m.position.set(v.x + u.ox, v.y + ((u.ph + (t - 9.9) * u.v) % 36) - 10, v.z + u.oz); }
      },
      dispose() { scene.remove(group); geos.forEach(x => x.dispose()); mats.forEach(m => m.dispose()); },
    };
  };

  const BA = [.8, -1.3, 2.2, -.4, 3.0], BS = [3.2, 3.2, 3.6, 3.6, 4], BC = [undefined, '#e8eef8', undefined, '#ffe9b0', undefined], HD = [2.5, 2.5, 3, 3, 3.5];
  const birdHits = [];
  hits.forEach(([h], i) => birdHits.push(
    { t: +(h - .28).toFixed(2), fx: 'bird', a: BA[i], sc: BS[i], col: BC[i] }, { t: +(h - .08).toFixed(2), fx: 'lines' },
    Object.assign({ t: h, hit: HD[i], fx: 'impact', at: 'vic', big: 1, shake: i > 1 ? .6 : .5 }, i === 0 ? { text: '¡PAJARÓN!', who: 'att' } : {}, i === 2 ? { imp: 1 } : {}, i === 4 ? { imp: 1, slow: .2, text: '¡Y OTRO!', who: 'att' } : {})));
  const footsteps = []; for (let t = 8.7; t < 9.45; t += .12) footsteps.push({ t: +t.toFixed(2), sfx: 'step' });
  const tidy = arr => { arr.sort((a, b) => a[0] - b[0]); for (let i = 1; i < arr.length; i++) if (arr[i][0] - arr[i - 1][0] < .002) arr[i][0] = arr[i - 1][0] + .002; return arr; };
  [att, vic, apos, vpos].forEach(tidy);
  return {
    dur: 13.6, pull: true, catch: 3, reach: 'grab',
    trails: [],
    att, vic, apos, vpos,
    attClip: 'agarrar_sekza', attClipEnd: T_FILM, vicClip: 'agarrar_victima', vicClipEnd: T_VFILM, vicR6: true,   // la película de BBS cubre hasta ahi; luego siguen las poses de att / vic
    props: [planeProp, cloudBank, skyFx],
    ev: [
      { t: .1, text: '¡TE TENGO!', who: 'att', fx: 'impact', at: 'att' },
      { t: .35, fx: 'ring', at: 'ground', r: 3.4 }, { t: .4, fx: 'dust', at: 'groundA', n: 14 },
      { t: 1.55, text: '¡AL CIELO!', who: 'att', fx: 'boom', at: 'vic', r: 2.2, imp: 1, shake: .7, slow: .15 }, { t: 1.6, fx: 'line', sfx: 'whoosh' }, { t: 1.95, fx: 'line', sfx: 'whoosh' },
      { t: 2.45, fx: 'charge', at: 'att' },
      { t: 2.95, fx: 'boom', at: 'groundA', r: 3, big: 1, shake: 1, imp: 1, text: '¡A VOLAR!', who: 'att' }, { t: 2.98, fx: 'crack', at: 'groundA', r: 4 }, { t: 3.0, fx: 'dust', at: 'groundA', n: 30 },
      { t: 3.2, fx: 'line', sfx: 'whoosh' }, { t: 3.5, fx: 'line', sfx: 'whoosh' },
      { t: 3.95, sfx: 'wind' }, { t: 4.0, fx: 'puff', at: 'vic', n: 56, v: 10, sz: .85 }, { t: 4.1, fx: 'puff', at: 'att', n: 40, v: 8, sz: .8 },
      { t: 4.15, text: '¡NO PUEDE VOLAR!', who: 'vic', fx: 'ring', at: 'vic', r: 3, face: 1 },
      { t: 4.35, fx: 'shock', at: 'att', r: 2.6 },
      { t: 4.4, text: '¡AAAAH!', who: 'vic', sfx: 'screech' },
      ...birdHits,
      { t: 6.55, sfx: 'engine' }, { t: 6.9, text: '¡UN AVIÓN!', who: 'vic' }, { t: 6.95, sfx: 'wind' },
      { t: T_KICK - .15, fx: 'lines' },
      { t: T_KICK, hit: 3, fx: 'boom', at: 'vic', r: 2.4, big: 1, imp: 1, shake: 1, slow: .2, text: '¡PUERTA!', who: 'att' }, { t: T_KICK, sfx: 'clank' }, { t: T_KICK + .05, fx: 'feathers', at: 'vic', n: 14 },
      { t: 7.9, fx: 'impact', at: 'vic', sfx: 'heavy', shake: .6 }, { t: 7.92, fx: 'puff', at: 'vic', n: 14, v: 4, sz: .5 }, { t: 8.05, sfx: 'clank' },
      { t: 8.9, text: '¡CORRE!', who: 'vic' },
      ...footsteps,
      { t: 8.95, fx: 'charge', at: 'att' }, { t: 9.0, fx: 'ghost' }, { t: 9.1, fx: 'ghost' }, { t: 9.2, fx: 'ghost' }, { t: 9.1, fx: 'lines' }, { t: 9.3, fx: 'line', sfx: 'whoosh' },
      { t: 9.45, hit: 2, fx: 'impact', at: 'vic', big: 1, imp: 1, shake: .6, text: '¡TE ALCANCÉ!', who: 'att' },
      { t: T_HATCH - .1, sfx: 'rush' },
      { t: T_HATCH, hit: 3, fx: 'boom', at: 'vic', r: 2.6, big: 1, imp: 1, shake: 1, prop: 'hatch', slow: .2, text: '¡AL SUELO!', who: 'att' }, { t: T_HATCH + .03, fx: 'puff', at: 'vic', n: 30, v: 9, sz: .6 },
      { t: 10.1, sfx: 'wind' }, { t: 10.25, fx: 'lines' }, { t: 10.5, fx: 'lines' }, { t: 10.55, sfx: 'wind' }, { t: 10.75, fx: 'lines' },
      { t: T_HIT - .02, rel: { dmg: 26, kb: 2, up: 4, rag: 2.2 }, fx: 'boom', at: 'ground', r: 4.8, big: 1, imp: 1, shake: 1.4, slow: .3 }, { t: T_HIT - .02, sfx: 'crash' }, { t: T_HIT, fx: 'crack', at: 'ground', r: 7 },
      { t: T_HIT + .03, fx: 'shock', at: 'ground', r: 5 }, { t: T_HIT + .05, fx: 'dust', at: 'ground', n: 40 }, { t: T_HIT + .06, fx: 'debris', at: 'ground', n: 50 },
      { t: 11.4, sfx: 'whoom' }, { t: 11.55, sfx: 'wind' },
      { t: LAND_T - .02, sfx: 'crash' }, { t: LAND_T, fx: 'ring', at: 'groundA', r: 5, shake: .6 }, { t: LAND_T + .02, fx: 'dust', at: 'groundA', n: 34 }, { t: LAND_T + .03, fx: 'shock', at: 'groundA', r: 4 }, { t: LAND_T + .05, fx: 'crack', at: 'groundA', r: 5 },
      { t: LAND_T + .3, text: '¡VUELO SIN RETORNO!', who: 'att' },
    ],
    shots: [
      [0, 'bb', { keys: BB_CAM }],   // la cámara de la película: sigue la acción y al final se queda mirando el cielo mientras las nubes los tapan
      // III. entran a las nubes: plano bajo hacia arriba, cara de susto, orbita cuando llega Sekza
      [3.95, 'rig', { at: 'mid', a0: 200, a1: 215, r0: 16, r1: 12, h0: -7, h1: -3, fov0: 76, fov1: 62, roll0: 10, roll1: 4, ease: 'o' }],
      [4.35, 'rig', { at: 'headV', a0: 165, a1: 150, r0: 3.0, h0: .2, fov: 38, roll0: -8 }],
      [4.8, 'rig', { at: 'A', at1: 'V', a0: 60, a1: 150, r0: 7, r1: 5.5, h0: .3, fov: 52, roll0: -6 }],
      // IV. cada golpe y cada pajaron con su plano: el ave cruza, primer plano del golpe, Sekza desde el otro lado
      [4.95, 'rig', { at: 'V', a0: 150, a1: 165, r0: 5.2, h0: .2, fov: 50, roll0: -4 }],
      [5.28, 'rig', { at: 'headV', a0: 25, a1: 15, r0: 2.6, h0: .15, fov: 34, roll0: 6 }],
      [5.42, 'rig', { at: 'A', a0: 300, a1: 320, r0: 4.2, h0: .4, fov: 58, roll0: -8 }],
      [5.7, 'rig', { at: 'V', a0: 40, a1: 55, r0: 4.6, h0: .5, fov: 46, roll0: 5 }],
      [5.95, 'rig', { at: 'mid', a0: 100, a1: 100, r0: 3.4, r1: 2.6, h0: -1.2, fov0: 60, fov1: 48, roll0: -9 }],
      [6.3, 'rig', { at: 'V', a0: 230, a1: 200, r0: 5.6, h0: 1.6, fov: 50, roll0: 7 }],
      [6.62, 'two', { fov: 54 }],
      // V. llega el avion: plano general bajo, luego Sekza lo patea
      [6.95, 'rig', { at: 'mid', a0: 100, a1: 100, r0: 30, h0: 1, fov: 56, ease: 'l' }],
      [7.4, 'rig', { at: 'V', a0: 165, a1: 160, r0: 6.5, h0: .4, fov0: 54, fov1: 44, roll0: -5 }],
      [7.75, 'rig', { at: 'V', a0: 270, a1: 270, r0: 4.6, h0: .6, fov: 62, roll0: 6 }],
      [8.2, 'rig', { at: 'V', a0: 270, a1: 270, r0: 4.6, h0: .8, fov: 58 }],
      // VI. pasillo: la victima corre (camara baja y temblorosa), Sekza la persigue (desde atras, gran angular), la alcanza
      [8.65, 'rig', { at: 'V', a0: 80, a1: 90, r0: 3.2, h0: .3, fov: 52, roll0: -3, roll1: 3 }],
      [9.0, 'rig', { at: 'A', a0: 0, a1: 10, r0: 3.0, h0: .5, fov0: 84, fov1: 72, roll0: 5, ease: 'l' }],
      [9.4, 'rig', { at: 'mid', a0: 90, a1: 90, r0: 4.4, r1: 3.8, h0: .6, fov: 54, roll0: -4 }],
      [9.85, 'rig', { at: 'V', a0: 270, a1: 270, r0: 4.8, h0: 1.0, fov: 58, roll0: 8 }],
      // VII. caida: camara sobre la victima mirando hacia abajo, luego desde Sekza, luego desde el piso
      [10.1, 'rig', { at: 'V', a0: 0, a1: 20, r0: 3.5, r1: 5, h0: 3, h1: 4, fov0: 74, fov1: 84, ease: 'l' }],
      [10.55, 'rig', { at: 'A', a0: 250, a1: 250, r0: 6, h0: -5, fov: 54, roll0: 3 }],
      [10.85, 'rig', { at: 'V', a0: 60, a1: 70, r0: 8, h0: .2, fov: 48, roll0: -4 }],
      [11.2, 'rig', { at: 'A', a0: 120, a1: 135, r0: 15, h0: 3, fov: 50 }],
      [11.65, 'rig', { at: 'A', a0: 90, a1: 150, r0: 9, r1: 7, h0: .8, h1: 1, fov: 60, ease: 'o' }],
      [12.0, 'rig', { at: 'A', a0: 200, a1: 230, r0: 5, h0: 7, ly: .8, fov: 56, roll0: 4 }],   // desde arriba: entre los edificios la camara chocaba con las paredes
      [12.75, 'rig', { at: 'mid', a0: 320, a1: 340, r0: 7, r1: 6, h0: 6.5, ly: .6, fov: 54, roll0: -3 }],
    ],
  };
});

/* ===== personajes/rocket/Skills/Animation/Capullo Mortal/rkCocoon.coreografia.js ===== */
/* Coreografía (cinemática) · personaje: rocket · habilidad: Capullo Mortal · id: rkCocoon
   Línea de tiempo de la escena: att = pose del atacante, vic = pose de la víctima, ev = eventos (golpes, efectos), shots = cámara.
   Puedes usar cualquier función del juego (applyHit, sfx, ...) dentro de los eventos. */
// Capullo Mortal: lo envuelve en seda, lo alza, lo hace girar sobre su cabeza y lo estrella contra el piso
CF.coreografia('rkCocoon', function () {
  return {
    dur: 3.4, catch: 2, attClip: 'cine_capullo', vicClip: 'cine_vic_capullo',
    att: [[.1, 'aCatch'], [3.2, 'ninja']], vic: [[.1, 'vConfused'], [3.0, 'vBack']],
    apos: [[0, 0, 0, 0, 0]],
    vpos: [[0, 0, 0, 1.5, 0], [.5, 0, 0, 1.5, 0], [.9, 0, .8, 1.5, .4], [1.4, 0, 3.4, 1.5, 2.4], [1.9, 0, 4.4, 1.5, 5.4], [2.1, 0, 4.2, 1.5, 6.3], [2.3, 0, .4, 1.7, 6.3, 'i']],
    ev: [
      { t: .1, text: '¡Quietito!', who: 'att' },
      { t: .45, cocoon: 1.9, fx: 'line', at: 'vic', sfx: 'zap' },
      { t: .5, hit: 2, fx: 'impact' },
      { t: .75, fx: 'line', at: 'vic' },
      { t: 1.0, fx: 'ring', at: 'vic', r: 2, face: 1 },
      { t: 1.4, fx: 'charge', at: 'att' },
      { t: 1.9, text: '¡A dormir!', who: 'att', fx: 'ring', at: 'vic', r: 3, face: 1 },
      { t: 2.28, rel: { dmg: 11, kb: 5, up: 0, rag: 1.8 }, fx: 'boom', at: 'ground', r: 3.4, big: 1, slow: .25 },
      { t: 2.3, fx: 'crack', at: 'ground' },
    ],
    shots: [[0, 'two', { fov: 50 }], [.5, 'lowA'], [1.2, 'up'], [1.8, 'orbit', { r: 5, spd: 2.4, h: 1 }], [2.15, 'top'], [2.3, 'ground'], [2.8, 'hero']],
  };
});

/* ===== personajes/ukyo/Skills/Animation/Corte Instantáneo/ukIai.coreografia.js ===== */
/* Coreografía (cinemática) · personaje: ukyo · habilidad: Corte Instantáneo · id: ukIai
   Línea de tiempo de la escena: att = pose del atacante, vic = pose de la víctima, ev = eventos (golpes, efectos), shots = cámara.
   Puedes usar cualquier función del juego (applyHit, sfx, ...) dentro de los eventos. */
// Corte Instantáneo: la mano en la empuñadura, un destello, ya está detrás del rival envainando... y recién entonces los cortes lo alcanzan
CF.coreografia('ukIai', function () {
  return {
    dur: 3.0, catch: 2, attClip: 'cine_iai', vicClip: 'cine_vic_iai',
    att: [[.1, 'aCatch'], [2.8, 'idle']], vic: [[.1, 'vConfused'], [2.8, 'vBack']],
    apos: [[0, 0, 0, 0, 0], [.6, 0, 0, -.3, 0], [.78, 0, 0, -.3, 0], [.9, 0, 0, 3.6, 0, 'o'], [1.0, 0, 0, 3.6, 3.14], [3.0, 0, 0, 3.6, 3.14]],
    vpos: [[0, 0, 0, 1.8, 0], [1.9, 0, 0, 1.8, 0], [2.1, 0, 1.2, 2.2, 0], [2.4, 0, 3.0, 2.8, 0], [2.7, 0, 0, 3.0, 0, 'i'], [3.0, 0, 0, 3.0, 0]],
    ev: [
      { t: .2, fx: 'charge', at: 'att', text: '...', who: 'att' },
      { t: .6, fx: 'charge', at: 'att' },
      { t: .85, fx: 'ghost', sfx: 'dash', slow: .3 },
      { t: .9, fx: 'xcut', at: 'vic', imp: 1, sfx: 'slash' },
      { t: .95, fx: 'ring', at: 'vic', r: 2.5, face: 1 },
      { t: 1.9, sfx: 'draw', text: 'Ya estás cortado.', who: 'att' },
      { t: 2.0, hit: 3, fx: 'xcut', imp: 1, slow: .25 },
      { t: 2.1, rel: { dmg: 16, kb: 10, up: 8, rag: 2 }, fx: 'boom', at: 'vic', r: 3, big: 1, slow: .3 },
      { t: 2.12, fx: 'flash', op: .5 },
    ],
    shots: [[0, 'two', { fov: 50 }], [.5, 'lowA'], [.85, 'wide'], [.95, 'ots', { s: -1, fov: 44 }], [1.4, 'faceA', { s: -1, fov: 36 }], [1.95, 'faceV', { fov: 36 }], [2.1, 'wide'], [2.6, 'hero', { s: -1 }]],
  };
});

/* ===== personajes/sebolla/Skills/Animation/Dúo Dinámico/sebDuo.coreografia.js ===== */
/* Coreografía (cinemática) · personaje: sebolla · habilidad: Dúo Dinámico · id: sebDuo
   Línea de tiempo de la escena: att = pose del atacante, vic = pose de la víctima, ev = eventos (golpes, efectos), shots = cámara.
   Puedes usar cualquier función del juego (applyHit, sfx, ...) dentro de los eventos. */
CF.coreografia('sebDuo', function () {
  return {
  dur: 4.2, catch: 2, dest: 1.5, attClip: 'cine_duo', vicClip: 'cine_vic_duo',
  att: [[.1, 'aCatch'], [4.0, 'idle']], vic: [[.1, 'vConfused'], [4.0, 'vBack']],
  apos: [[0, 0, 0, 0, 0]],
  vpos: [[0, 0, 0, 1.6, 0], [.5, 0, 0, 1.6, 0], [2.3, 0, 1.3, 1.7, 0], [2.8, 0, 2.2, 1.8, 0], [3.05, 0, .2, 1.8, 0, 'i'], [3.2, 0, 0, 1.8, 0]],
  ev: [
    { t: .35, text: '¡ORA ORA ORA ORA!', who: 'att' }, ...sebFlurry(.55, 2.23, .17, 1.3),
    { t: 2.4, vg: 'top', text: '¡Verity, remata!', who: 'att', fx: 'ring', at: 'vic', r: 3, face: 1 },
    { t: 2.9, vg: 'slam', text: '¡PUÑO GIGANTE!', who: 'att' },
    { t: 3.05, fx: 'crack', at: 'ground', r: 6.5 },
    { t: 3.08, rel: { dmg: 12, kb: 4, up: 6, rag: 2.2 }, fx: 'boom', at: 'vic', r: 5, big: 1, slow: .35 },
    { t: 3.1, fx: 'flash', op: .6 }, { t: 3.4, vg: 'leave' },
  ],
  shots: [[0, 'two', { fov: 50 }], [.5, 'ots', { s: 1, fov: 42 }], [.85, 'faceV', { fov: 32 }], [1.2, 'otsV', { fov: 42 }], [1.55, 'lowA', { fov: 50 }], [1.9, 'ots', { s: -1, fov: 42 }], [2.4, 'top'], [2.9, 'ground'], [3.1, 'wide'], [3.7, 'hero', { s: -1 }]],
};
});

/* ===== personajes/sebolla/Skills/Animation/Maratón de Verity/sebMarathon.coreografia.js ===== */
/* Coreografía (cinemática) · personaje: sebolla · habilidad: Maratón de Verity · id: sebMarathon
   Línea de tiempo de la escena: att = pose del atacante, vic = pose de la víctima, ev = eventos (golpes, efectos), shots = cámara.
   Puedes usar cualquier función del juego (applyHit, sfx, ...) dentro de los eventos. */
CF.coreografia('sebMarathon', function () {
  return {
  dur: 3.4, catch: 2, dest: 1, attClip: 'cine_maraton', vicClip: 'cine_vic_maraton',
  att: [[.1, 'aCatch'], [3.2, 'idle']], vic: [[.1, 'vConfused'], [3.2, 'vBack']],
  apos: [[0, 0, 0, 0, 0], [.35, 1.9, 0, 1.6, -1.57, 'o'], [.65, -1.9, 0, 1.6, 1.57, 'o'], [.95, 0, 0, 3.5, 3.14, 'o'], [1.25, 1.4, 0, 3.0, -2.36, 'o'], [1.55, -1.4, 0, .3, .82, 'o'], [1.85, 1.9, 0, 1.6, -1.57, 'o'], [2.15, -1.9, 0, 1.6, 1.57, 'o'], [2.5, 0, 0, 0, 0, 'o'], [2.9, 0, 0, .6, 0]],
  vpos: [[0, 0, 0, 1.6, 0]],
  ev: [
    { t: .2, text: '¡Demasiado lento!', who: 'att' },
    ...[.45, .75, 1.05, 1.35, 1.65, 1.95, 2.25].map((t, i) => ({ t, hit: 1.9, fx: i % 2 ? 'xcut' : 'impact', hs: .04, shake: .2, sfx: 'hit' })),
    ...[.35, .65, .95, 1.25, 1.55, 1.85, 2.15, 2.5].map(t => ({ t, fx: 'ghost', sfx: 'dash' })),
    { t: 2.55, text: '¡Y esto es por Verity!', who: 'att' },
    { t: 2.75, rel: { dmg: 10, kb: 12, up: 10, rag: 1.8 }, fx: 'boom', at: 'vic', r: 3, big: 1, slow: .3 },
    { t: 2.77, fx: 'flash', op: .5 },
  ],
  shots: [[0, 'two', { fov: 50 }], [.35, 'orbit', { r: 5, spd: 1.2 }], [1.2, 'wide'], [1.6, 'orbit', { r: 4.5, spd: -1.4 }], [2.3, 'lowA'], [2.55, 'wide'], [2.9, 'hero', { s: -1 }]],
};
});

/* ===== personajes/sebolla/Skills/Animation/Rayo a Quemarropa/sebPoint.coreografia.js ===== */
/* Coreografía (cinemática) · personaje: sebolla · habilidad: Rayo a Quemarropa · id: sebPoint
   Línea de tiempo de la escena: att = pose del atacante, vic = pose de la víctima, ev = eventos (golpes, efectos), shots = cámara.
   Puedes usar cualquier función del juego (applyHit, sfx, ...) dentro de los eventos. */
CF.coreografia('sebPoint', function () {
  return {
  dur: 3.6, catch: 2, dest: 1.3, attClip: 'cine_punto', vicClip: 'cine_vic_punto',
  att: [[.1, 'aCatch'], [3.4, 'idle']], vic: [[.1, 'vConfused'], [3.4, 'vBack']],
  apos: [[0, 0, 0, 0, 0]],
  vpos: [[0, 0, 0, 1.3, 0], [2.2, 0, .3, 1.3, 0], [2.45, 0, 1.0, 3.7, 0, 'o'], [2.6, 0, 1.0, 3.7, 0]],
  ev: [
    { t: .2, text: '¡Ven acá!', who: 'att' }, { t: .3, vg: 'behind', fx: 'ring', at: 'vic', r: 2.5, face: 1, sfx: 'tp' },
    { t: .8, hit: 2.2, fx: 'impact', big: 1 }, { t: 1.1, hit: 2.2, fx: 'impact', big: 1 }, { t: 1.4, hit: 2.2, fx: 'impact', big: 1 },
    { t: 1.0, vg: 'stare', text: 'Ella lo sabe todo.', who: 'att' },
    { t: 1.5, fx: 'charge', at: 'vic' }, { t: 1.8, fx: 'charge', at: 'vic' }, { t: 2.0, fx: 'charge', at: 'vic' },
    { t: 2.2, text: '¡Verity, fuego!', who: 'att' },
    { t: 2.45, vg: 'fire', fx: 'impact', imp: 1 },
    { t: 2.55, rel: { dmg: 20, kb: 14, up: 10, rag: 2.2 }, fx: 'boom', at: 'vic', r: 3.4, big: 1, slow: .3 },
    { t: 2.57, fx: 'flash', op: .6 }, { t: 3.0, vg: 'leave' },
  ],
  shots: [[0, 'two', { fov: 50 }], [.5, 'faceV', { fov: 34 }], [.8, 'ots', { s: 1, fov: 44 }], [1.5, 'faceA', { s: -1, fov: 36 }], [2.0, 'wide'], [2.4, 'otsV', { fov: 40 }], [2.6, 'wide'], [3.1, 'hero', { s: -1 }]],
};
});

/* ===== personajes/sebolla/Skills/Animation/_sin_habilidad/sebBrawl.coreografia.js ===== */
/* Coreografía (cinemática) · personaje: sebolla · habilidad: (sin habilidad asignada) · id: sebBrawl
   Línea de tiempo de la escena: att = pose del atacante, vic = pose de la víctima, ev = eventos (golpes, efectos), shots = cámara.
   Puedes usar cualquier función del juego (applyHit, sfx, ...) dentro de los eventos. */
CF.coreografia('sebBrawl', function () {
  return {
  dur: 3.4, catch: 2, dest: .8, attClip: 'cine_paliza', vicClip: 'cine_vic_paliza',
  att: [[.1, 'aCatch'], [3.2, 'idle']], vic: [[.1, 'vConfused'], [3.2, 'vBack']],
  apos: [[0, 0, 0, 0, 0]],
  vpos: [[0, 0, 0, 1.5, 0], [2.2, 0, 0, 1.5, 0], [2.32, 0, .9, 1.7, 0]],
  ev: [
    { t: .2, text: '¡Verity, mira esto!', who: 'att' }, ...sebFlurry(.45, 1.55, .22, 1.7),
    { t: 1.6, vg: 'left', text: '¡Ahora tú!', who: 'att' },
    { t: 1.9, vg: 'punch', hit: 3, fx: 'boom', at: 'vic', r: 2, shake: .4, hs: .08 },
    { t: 2.2, vg: 'leave', text: '¡Y arriba!', who: 'att' },
    { t: 2.35, rel: { dmg: 9, kb: 8, up: 14, rag: 1.6 }, fx: 'boom', at: 'vic', r: 3, big: 1, slow: .3 },
    { t: 2.37, fx: 'flash', op: .5 },
  ],
  shots: [[0, 'two', { fov: 50 }], [.45, 'ots', { s: 1, fov: 44 }], [.9, 'faceV', { fov: 34 }], [1.3, 'lowA'], [1.6, 'wide'], [2.0, 'otsV', { fov: 44 }], [2.35, 'wide'], [2.8, 'hero', { s: -1 }]],
};
});

/* ===== personajes/sebolla/Skills/Animation/_sin_habilidad/sebHug.coreografia.js ===== */
/* Coreografía (cinemática) · personaje: sebolla · habilidad: (sin habilidad asignada) · id: sebHug
   Línea de tiempo de la escena: att = pose del atacante, vic = pose de la víctima, ev = eventos (golpes, efectos), shots = cámara.
   Puedes usar cualquier función del juego (applyHit, sfx, ...) dentro de los eventos. */
// Abrazo de Verity: la presenta, aparece detrás del rival, lo mira fijo con su sonrisa enorme y lo lanza de un rayo
CF.coreografia('sebHug', function () {
  return {
    dur: 3.2, catch: 2, attClip: 'cine_abrazo', vicClip: 'cine_vic_abrazo',
    att: [[.1, 'aCatch'], [3.0, 'idle']], vic: [[.1, 'vConfused'], [3.0, 'vBack']],
    apos: [[0, 0, 0, 0, 0]],
    vpos: [[0, 0, 0, 1.7, 0], [1.9, 0, 0, 1.7, 0], [2.1, 0, .8, 1.9, 0], [2.4, 0, 3.0, 3.0, 0], [2.8, 0, 0, 3.4, 0, 'i'], [3.2, 0, 0, 3.4, 0]],
    ev: [
      { t: .2, text: '¿Conoces a Verity?', who: 'att' },
      { t: .5, vg: 'behind', fx: 'ring', at: 'vic', r: 2.5, face: 1, sfx: 'tp' },
      { t: .9, fx: 'charge', at: 'vic' },
      { t: 1.2, vg: 'stare', text: 'Ella lo sabe todo.', who: 'att', fx: 'ring', at: 'vic', r: 3, face: 1 },
      { t: 1.8, vg: 'fire', hit: 3, fx: 'impact', imp: 1 },
      { t: 2.1, rel: { dmg: 15, kb: 12, up: 8, rag: 2 }, fx: 'boom', at: 'vic', r: 3, big: 1, slow: .3 },
      { t: 2.12, fx: 'flash', op: .5 },
      { t: 2.6, vg: 'leave' },
    ],
    shots: [[0, 'two', { fov: 50 }], [.45, 'lowA'], [.9, 'up', { fov: 54 }], [1.25, 'faceV', { fov: 34 }], [1.8, 'otsV', { fov: 44 }], [2.1, 'wide'], [2.7, 'hero', { s: -1 }]],
  };
});

/* ===== personajes/sebolla/Skills/Animation/_sin_habilidad/sebPinball.coreografia.js ===== */
/* Coreografía (cinemática) · personaje: sebolla · habilidad: (sin habilidad asignada) · id: sebPinball
   Línea de tiempo de la escena: att = pose del atacante, vic = pose de la víctima, ev = eventos (golpes, efectos), shots = cámara.
   Puedes usar cualquier función del juego (applyHit, sfx, ...) dentro de los eventos. */
CF.coreografia('sebPinball', function () {
  return {
  dur: 3.4, catch: 2, dest: 1, attClip: 'cine_pelota', vicClip: 'cine_vic_pelota',
  att: [[.1, 'aCatch'], [3.2, 'idle']], vic: [[.1, 'vConfused'], [3.2, 'vBack']],
  apos: [[0, 0, 0, 0, 0]],
  vpos: [[0, 0, 0, 1.5, 0], [.5, 0, 0, 1.5, 0], [.62, 0, 3.4, 1.8, 0, 'o'], [1.05, 0, 4.0, 2.0, 0], [1.32, 0, .2, 1.8, 0, 'i'], [1.65, 0, 2.4, 1.9, 0, 'o'], [1.95, 0, .4, 1.8, 0, 'i'], [2.1, 0, .9, 1.7, 0], [2.3, 0, 2.2, 2.3, 0], [2.45, 0, 2.2, 2.3, 0]],
  ev: [
    { t: .2, text: '¡Pelota!', who: 'att' },
    { t: .55, hit: 4, fx: 'impact', big: 1, sfx: 'heavy', hs: .08, shake: .35 },
    { t: 1.05, vg: 'top', text: '¡Remata, Verity!', who: 'att' },
    { t: 1.3, vg: 'punch', hit: 4, fx: 'boom', at: 'vic', r: 2.2, shake: .5, hs: .09 },
    { t: 1.34, fx: 'crack', at: 'ground', r: 3.6 },
    { t: 1.7, hit: 3, fx: 'impact', sfx: 'heavy' },
    { t: 1.8, vg: 'left' },
    { t: 2.0, vg: 'punch', hit: 3, fx: 'impact', big: 1 },
    { t: 2.28, hit: 3, fx: 'xcut', imp: 1 },
    { t: 2.45, rel: { dmg: 8, kb: 12, up: 10, rag: 2 }, fx: 'boom', at: 'vic', r: 3, big: 1, slow: .3 },
    { t: 2.47, fx: 'flash', op: .5 }, { t: 2.6, vg: 'leave' },
  ],
  shots: [[0, 'two', { fov: 50 }], [.5, 'lowA', { fov: 52 }], [.8, 'top'], [1.25, 'ground'], [1.7, 'wide'], [2.0, 'ots', { s: -1, fov: 46 }], [2.3, 'faceV', { fov: 36 }], [2.5, 'wide'], [2.9, 'hero', { s: -1 }]],
};
});

/* ===== personajes/sebolla/Skills/Animation/_sin_habilidad/sebSandwich.coreografia.js ===== */
/* Coreografía (cinemática) · personaje: sebolla · habilidad: (sin habilidad asignada) · id: sebSandwich
   Línea de tiempo de la escena: att = pose del atacante, vic = pose de la víctima, ev = eventos (golpes, efectos), shots = cámara.
   Puedes usar cualquier función del juego (applyHit, sfx, ...) dentro de los eventos. */
CF.coreografia('sebSandwich', function () {
  return {
  dur: 3.2, catch: 2, dest: 1.1, attClip: 'cine_sandwich', vicClip: 'cine_vic_sandwich',
  att: [[.1, 'aCatch'], [3.0, 'idle']], vic: [[.1, 'vConfused'], [3.0, 'vBack']],
  apos: [[0, 0, 0, 0, 0]],
  vpos: [[0, 0, 0, 1.5, 0], [.45, 0, 0, 1.5, 0], [.62, 0, 0, 2.7, 0, 'o'], [.82, 0, 0, 2.7, 0], [.95, 0, 0, 1.5, 0, 'o'], [1.3, 0, 0, 1.5, 0], [1.47, 0, 0, 2.7, 0, 'o'], [1.67, 0, 0, 2.7, 0], [1.8, 0, 0, 1.5, 0, 'o'], [2.15, 0, 0, 1.5, 0], [2.35, 0, 0, 2.4, 0, 'o'], [2.5, 0, .6, 2.2, 0]],
  ev: [
    { t: .2, text: '¡Sándwich!', who: 'att' }, { t: .3, vg: 'behindV', fx: 'ring', at: 'vic', r: 2.5, face: 1, sfx: 'tp' },
    { t: .5, hit: 3, fx: 'impact', big: 1, hs: .07 },
    { t: .85, vg: 'butt', hit: 3, fx: 'impact', big: 1, hs: .07 },
    { t: 1.35, hit: 3, fx: 'impact', big: 1, hs: .07 },
    { t: 1.7, vg: 'butt', hit: 3, fx: 'impact', big: 1, hs: .07 },
    { t: 2.2, hit: 3, fx: 'impact', big: 1, hs: .07 },
    { t: 2.4, text: '¡CLAP!', who: 'att', fx: 'ring', at: 'vic', r: 3, face: 1 },
    { t: 2.55, rel: { dmg: 11, kb: 6, up: 12, rag: 1.8 }, fx: 'boom', at: 'vic', r: 3.2, big: 1, slow: .3 },
    { t: 2.57, fx: 'flash', op: .55 }, { t: 2.7, vg: 'leave' },
  ],
  shots: [[0, 'two', { fov: 50 }], [.3, 'wide'], [.5, 'ots', { s: 1, fov: 44 }], [1.0, 'otsV', { fov: 44 }], [1.4, 'ots', { s: -1, fov: 44 }], [1.85, 'lowA'], [2.3, 'faceV', { fov: 34 }], [2.55, 'wide'], [2.9, 'hero', { s: -1 }]],
};
});

/* ===== personajes/randi/Skills/Animation/_sin_habilidad/randiDomain.coreografia.js ===== */
/* Coreografía (cinemática) · personaje: randi · habilidad: (sin habilidad asignada) · id: randiDomain
   Línea de tiempo de la escena: att = pose del atacante, vic = pose de la víctima, ev = eventos (golpes, efectos), shots = cámara.
   Puedes usar cualquier función del juego (applyHit, sfx, ...) dentro de los eventos. */
CF.coreografia('randiDomain', function () {
  return {
  dur: 7.0, catch: 2, attClip: 'cine_dominio', vicClip: 'cine_vic_dominio',
  att: [[.1, 'idle'], [6.8, 'idle']], vic: [[.1, 'vConfused'], [6.8, 'vConfused']],
  apos: [[0, 0, 0, 0, 0]],
  vpos: [[0, 0, 0, 3.2, 0]],
  ev: [
    { t: .05, text: 'Expansión de dominio…', who: 'att', fx: 'ring', at: 'att', r: 3 },
    { t: .2, dom: 'open' },
    { t: 1.7, text: '¿Dónde estoy…?', who: 'vic' },
    { t: 3.2, text: '¡Perú Eterno!', who: 'att', fx: 'ring', at: 'att', r: 3.5 },
    { t: 6.35, dom: 'close', fx: 'boom', at: 'att', r: 3, big: 1 },
    { t: 6.4, fx: 'flash', op: .6 },
  ],
  shots: [[0, 'two', { fov: 50 }], [.9, 'lowA'], [1.9, 'faceV', { fov: 34 }], [3.0, 'up', { fov: 56 }], [4.2, 'wide'], [5.2, 'otsV', { fov: 44 }], [6.0, 'hero', { s: -1 }], [6.5, 'wide']],
};
});

  }
});
