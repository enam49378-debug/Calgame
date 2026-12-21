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
  laserLeg(a, b, '#ffffff', w * .38, dur * .8);   // núcleo blanco: el láser se lee caliente
  sphereFlash(a, '#ffd6de', w * 3.2, .08);         // destello en el visor
  sphereFlash(b, col, w * 5, .14);                 // y en la punta
  // chispas blancas a lo largo del rayo (estilo battlegrounds: luz y chispas, nada dibujado)
  const d = b.clone().sub(a), L = d.length(); d.normalize();
  for (let i = 0; i < 5; i++) { const p = a.clone().addScaledVector(d, rand(0, L)); emit(p.x, p.y, p.z, d.x * 9 + rand(-2, 2), d.y * 9 + rand(-1, 3), d.z * 9 + rand(-2, 2), Math.random() < .5 ? '#ffffff' : col, rand(.05, .09), rand(.12, .22), .3, 3); }
}

function rbScorchCrater(p, col = RB_COL, rad = 2.8) {
  const gp = new V3(p.x, groundAt(p.x, p.z, p.y + .6), p.z);
  crackDecal(new V3(gp.x, gp.y + .02, gp.z), rad);
  ringAt(new V3(gp.x, gp.y + .06, gp.z), col, rad * 1.15, .36);
  burst(new V3(gp.x, gp.y + .2, gp.z), 12, '#ff6a33', 7, .16, .42, .35);
  return gp;
}

// golpe y remate al estilo battlegrounds (capas de destello, onda y polvo; sin textos ni viñetas de cómic)
function rbGolpe(p, fuerte = false) { try { VFXTSB.small(new V3(p.x, p.y - .6, p.z), { scale: fuerte ? .95 : .6, pal: 'redbird' }); } catch (e) { } }
function rbImpacto(p, s = 1) {
  try {
    VFXTSB.impactFrames(RB_COL); VFXTSB.small(new V3(p.x, p.y - .6, p.z), { scale: 1.3 * s, pal: 'redbird' });
    ringAt(new V3(p.x, groundAt(p.x, p.z, p.y) + .06, p.z), RB_COL, 3.4 * s, .3);
    // golpe de cámara solo si el jugador está cerca del impacto
    if (G.player && G.player.pos.distanceTo(p) < 16) camPunch(.5 * s, Math.random() < .5 ? 1 : -1);
  } catch (e) { }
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

/* ---------- Quemadura Carmesí ----------
   Cada golpe de rayo deja marcas de quemadura en el rival (hasta 3, duran 4,5 s): echa brasas y humo,
   y con más marcas los remates (variantes de muerte) se activan con más vida. */
const RB_QUEMA_DUR = 4.5;
function rbQuemaduras(g) { return g && g.rbQT > G.time ? (g.rbQ || 0) : 0; }
function rbQuemar(g, n = 1) {
  if (!g || !g.alive || g.isBoss) return 0;
  g.rbQ = Math.min(3, rbQuemaduras(g) + n); g.rbQT = G.time + RB_QUEMA_DUR;
  const c = chestOf(g);
  burst(c, 5 + g.rbQ * 3, '#ff7a2a', 4.5, .1, .35, -.4);
  if (g._rbQFx && g._rbQFx.fin >= g.rbQT) return g.rbQ;
  const yo = g._rbQFx = { fin: G.time + RB_QUEMA_DUR + .5 };   // un solo emisor por peleador
  let last = G.time;
  addFx(new THREE.Group(), RB_QUEMA_DUR + .5, () => {
    if (g._rbQFx !== yo) return;
    const dt = Math.min(.1, G.time - last); last = G.time;
    const q = rbQuemaduras(g);
    if (!q || !g.alive || G.time > g.rbQT - .05) { g._rbQFx = null; return; }
    if (!g.model || !g.model.root || !g.model.root.visible) return;
    const p = chestOf(g);
    if (Math.random() < dt * (5 + q * 7)) emit(p.x + rand(-.35, .35), p.y + rand(-.6, .5), p.z + rand(-.35, .35), rand(-.6, .6), rand(1.2, 2.8), rand(-.6, .6), Math.random() < .6 ? '#ff6a2a' : '#ffd27a', rand(.06, .11), rand(.35, .7), -.3, 1.5);
    if (Math.random() < dt * q * 3.5) emit(p.x + rand(-.3, .3), p.y + rand(0, .6), p.z + rand(-.3, .3), rand(-.3, .3), rand(.8, 1.6), rand(-.3, .3), '#3a2e2a', rand(.16, .26), rand(.6, 1.1), -.15, 1.2);
  });
  return g.rbQ;
}
// vida con la que se activa la variante de muerte (sube 4 por cada quemadura)
function rbUmbralRemate(g, base) { return base + rbQuemaduras(g) * 4; }

/* ---------- Corte Carmesí (variante de muerte) ----------
   El rayo parte al rival por la cintura: del torso para arriba se carboniza y se deshace en trozos y cenizas,
   y las piernas se quedan paradas un momento con el corte al rojo vivo antes de caer.
   Solo visual: se llama en todos los clientes desde el remate (el daño lo aplica applyHit como siempre). */
const _rbCorteGeo = new THREE.BoxGeometry(1, 1, 1); _rbCorteGeo.userData.shared = true;
function rbCorteMitad(v, dir, col = RB_COL, opt = {}) {
  const m = v && v.model;
  if (!m || !m.torso || !m.inner || v.isBoss || v.rbCorteT > G.time) return false;
  m.root.updateMatrixWorld(true);
  const D = (dir ? dir.clone() : new V3(0, 0, 1)).setY(0); if (D.lengthSq() < 1e-4) D.set(0, 0, 1); D.normalize();
  v.rbPie = opt.pie === false ? 0 : G.time + 1.3; v.rbCorteT = G.time + 3.4;   // pie:false si quedó acostado (las piernas no se levantan)
  v.vel.x = v.vel.z = 0;
  const cintura = m.torso.getWorldPosition(new V3());
  // los lentes y demás accesorios que se caen salen volando
  try { const AC = window.CF_A && CF_A.ACCESORIOS; if (AC && v.acc) for (const it of v.acc.items) if (it.def.caida) AC.soltar(v, it.def.id); } catch (e) { }

  // trozos carbonizados del torso, la cabeza y los brazos (en px del torso: y 0 cintura .. 12 cuello .. 20 cabeza)
  const N = 46, im = new THREE.InstancedMesh(_rbCorteGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), N);
  im.frustumCulled = false;
  const P = [], V = [], S = [], W = [], heavy = [], c = new THREE.Color(), q = new THREE.Quaternion(), e = new THREE.Euler(), M = new THREE.Matrix4();
  for (let i = 0; i < N; i++) {
    const r = Math.random(); let lx, ly, lz;
    if (r < .45) { lx = rand(-4, 4); ly = rand(0, 12); lz = rand(-2, 2); }             // torso
    else if (r < .72) { lx = rand(-4, 4); ly = rand(12, 20); lz = rand(-4, 4); }       // cabeza
    else { lx = (Math.random() < .5 ? -1 : 1) * rand(4.5, 7.5); ly = rand(-1, 11); lz = rand(-2, 2); }   // brazos
    P.push(m.torso.localToWorld(new V3(lx * PX, ly * PX, lz * PX)));
    const h = i < N * .45;   // trozos pesados (caen) y cenizas (suben)
    heavy.push(h);
    V.push(h ? new V3(D.x * rand(2, 6) + rand(-2.5, 2.5), rand(2.5, 7), D.z * rand(2, 6) + rand(-2.5, 2.5))
             : new V3(D.x * rand(.5, 2) + rand(-1, 1), rand(1, 3), D.z * rand(.5, 2) + rand(-1, 1)));
    S.push(h ? rand(.09, .2) : rand(.05, .11));
    W.push(new V3(rand(-12, 12), rand(-12, 12), rand(-12, 12)));
  }
  m.torso.visible = false;
  // destello del corte
  sphereFlash(cintura, '#ffffff', 1.1, .16); sphereFlash(cintura, col, 1.8, .3);
  ringAt(cintura, col, 2.2, .3, 'flat'); ringAt(cintura, '#ffd27a', 1.4, .22, 'flat');
  burst(cintura, 26, '#ff6a2a', 9, .14, .5, -.2); burst(cintura, 14, '#ffffff', 7, .1, .3, 0);
  burst(cintura.clone().add(new V3(0, .6, 0)), 18, '#2b211d', 3.5, .25, 1.0, -.25);
  try { VFXTSB.small(new V3(cintura.x, cintura.y - .6, cintura.z), { scale: 1.1, pal: 'redbird' }); } catch (err) { }
  try { sfx('an_shing', cintura, 1); sfx('an_explosion', cintura, .7); sfx('zap', cintura, .8); } catch (err) { }

  let last = G.time;
  addFx(im, 2.2, (o, k) => {
    const dt = Math.min(.05, G.time - last); last = G.time;
    for (let i = 0; i < N; i++) {
      const p = P[i], vv = V[i];
      vv.y -= (heavy[i] ? 16 : -1.2) * dt; vv.multiplyScalar(heavy[i] ? 1 : Math.pow(.35, dt));
      p.addScaledVector(vv, dt);
      const gy = groundAt(p.x, p.z, p.y + .5) + S[i] * .5;
      if (p.y < gy) { p.y = gy; vv.y *= -.25; vv.x *= .5; vv.z *= .5; W[i].multiplyScalar(.5); }
      const kk = clamp(k * (heavy[i] ? 1 : 1.4), 0, 1);
      // al rojo vivo -> brasa -> carbón -> se deshace
      if (kk < .12) c.set('#fff2c2'); else if (kk < .35) c.set('#ff7a2a').lerp(new THREE.Color('#2a1a14'), (kk - .12) / .23); else c.set('#241612');
      if (heavy[i] && kk > .35 && (i % 4 === 0)) c.set('#ff5a1f').lerp(new THREE.Color('#241612'), clamp((kk - .35) * 1.6, 0, 1));   // algunas brasas siguen encendidas
      const sc = S[i] * (kk < .7 ? 1 : 1 - (kk - .7) / .3);
      e.set(W[i].x * k, W[i].y * k, W[i].z * k); q.setFromEuler(e);
      M.compose(p, q, new V3(sc, sc, sc)); o.setMatrixAt(i, M); o.setColorAt(i, c);
      if (heavy[i] && Math.random() < dt * 2.5) emit(p.x, p.y, p.z, rand(-.2, .2), rand(.6, 1.4), rand(-.2, .2), '#3a2e2a', rand(.1, .18), rand(.4, .8), -.1, 1);
    }
    o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true;
  }, () => { im.material.dispose(); im.dispose && im.dispose(); });

  // el corte de la cintura queda al rojo vivo y echa humo (sigue a las piernas cuando caen)
  const tapa = new THREE.Mesh(_rbCorteGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  tapa.scale.set(8.3 * PX, .7 * PX, 4.3 * PX); tapa.position.copy(m.torso.position); tapa.position.y += .35 * PX;
  const tw = new V3(); let last2 = G.time;
  addFx(tapa, 3.3, (o, k) => {
    const dt = Math.min(.05, G.time - last2); last2 = G.time;
    if (!v.model || v.model !== m) { o.visible = false; return; }
    o.material.color.set(k < .08 ? '#ffffff' : k < .5 ? '#ff8a3a' : '#ff3a14').lerp(new THREE.Color('#3a0d08'), clamp((k - .5) * 2, 0, 1));
    o.getWorldPosition(tw);
    if (Math.random() < dt * 22 * (1 - k)) emit(tw.x + rand(-.2, .2), tw.y + .05, tw.z + rand(-.12, .12), rand(-.4, .4), rand(.8, 2.2), rand(-.4, .4), Math.random() < .55 ? '#ff6a2a' : '#ffd27a', rand(.05, .09), rand(.3, .6), -.4, 1.5);
    if (Math.random() < dt * 9) emit(tw.x + rand(-.15, .15), tw.y + .1, tw.z + rand(-.1, .1), rand(-.2, .2), rand(.7, 1.3), rand(-.2, .2), '#40342f', rand(.18, .3), rand(.8, 1.4), -.12, 1.1);
  }, () => { tapa.material.dispose(); if (v.alive && v.model === m) m.torso.visible = true; }, m.inner);   // si sobrevivió (modo dios), vuelve entero
  return true;
}

/* ---------- Surco ardiente ----------
   Por donde el rayo toca el piso queda una línea de brasas (2,6 s): quien la pisa se quema. */
function rbSurco(f, p, col = RB_COL) {
  const gy = groundAt(p.x, p.z, p.y + .6);
  const t = new THREE.Mesh(_rbCorteGeo, new THREE.MeshBasicMaterial({ color: 0xff6a2a, transparent: true, opacity: .95, depthWrite: false, toneMapped: false }));
  const sz = rand(.55, .8); t.position.set(p.x, gy + .025, p.z); t.rotation.y = rand(0, TAU); t.scale.set(sz, .04, sz);
  let last = G.time, tick = 0;
  addFx(t, 2.6, (o, k) => {
    const dt = Math.min(.05, G.time - last); last = G.time;
    o.material.color.set(k < .1 ? '#fff0c0' : '#ff6a2a').lerp(new THREE.Color('#3a0d08'), clamp((k - .3) / .7, 0, 1));
    o.material.opacity = k < .75 ? .95 : .95 * (1 - (k - .75) / .25);
    if (Math.random() < dt * 4 * (1 - k)) emit(o.position.x + rand(-.25, .25), gy + .1, o.position.z + rand(-.25, .25), rand(-.2, .2), rand(.8, 1.8), rand(-.2, .2), Math.random() < .5 ? '#ff6a2a' : '#ffd27a', rand(.05, .09), rand(.3, .6), -.4, 1.5);
    tick -= dt;
    if (f.remote || tick > 0 || k > .85) return;
    tick = .5;
    for (const g of enemiesOf(f)) {
      if (!g.alive || g.iframes > 0 || Math.abs(g.pos.y - gy) > .5) continue;
      if (Math.hypot(g.pos.x - o.position.x, g.pos.z - o.position.z) < sz * .5 + .45) {
        applyHit(f, g, { dmg: 1.2, stun: .12, kb: 0, up: 0, dir: fwd(f.yaw), color: '#ff6a2a', hitstop: 0, shake: .05 });
        rbQuemar(g, 1);
      }
    }
  });
}

/* ---------- Remate con corte (para las habilidades del despertar) ----------
   Si el rival tiene poca vida (base + 4 por quemadura) lo parte en dos y lo mata; avisa a los demás jugadores con 'rbcut'.
   La acción que lo llama debe tener onNet: ev => rbNetCorte(ev). */
function rbRematar(f, g, dir, base = 18, opt = {}) {
  if (f.remote || !g || !g.alive || g.isBoss || g.iframes > 0 || g.hp > rbUmbralRemate(g, base)) return false;
  if (g.blocking && !opt.gb) return false;
  rbCorteMitad(g, dir, RB_COL, opt);
  applyHit(f, g, { dmg: Math.max(25, g.hp * 3), kb: 0, up: 0, ragdoll: 0, guardBreak: true, noRC: true, otg: true, dir, color: RB_COL, hitstop: .1, shake: .5, sound: 'm1_4' });
  sendActionNet(f, { m: 'rbcut', v: netFighterId(g), dx: r2(dir.x), dz: r2(dir.z), p: opt.pie === false ? 0 : 1 });
  return true;
}
function rbNetCorte(ev) {
  if (!ev || ev.m !== 'rbcut') return;
  const g = fighterByNetId(ev.v);
  if (g) rbCorteMitad(g, new V3(+ev.dx || 0, 0, +ev.dz || 1), RB_COL, { pie: ev.p !== 0 });
}

/* ===== personajes/redbird/Skills/Code/Ejecutor Fantasma/rbFantasma.js ===== */
/* Habilidad 2 del despertar: Ejecutor Fantasma · personaje: redbird · movimiento: rbFantasma
   Se teletransporta detrás de hasta 4 rivales cercanos y a cada uno le marca una X ardiente con dos tajos del visor.
   Al terminar vuelve, se toca el visor y todas las X detonan a la vez.
   Variante de muerte: los marcados con poca vida (más si están quemados) quedan partidos en dos. */
CF.mover('rbFantasma', function (f, o) {
  const COL = RB_COL, MAXR = o.alcance || 22;
  const tgs = enemiesOf(f).filter(g => g.alive && !g.isBoss && Math.hypot(g.pos.x - f.pos.x, g.pos.z - f.pos.z) < MAXR && Math.abs(g.pos.y - f.pos.y) < 6)
    .sort((a, b) => Math.hypot(a.pos.x - f.pos.x, a.pos.z - f.pos.z) - Math.hypot(b.pos.x - f.pos.x, b.pos.z - f.pos.z)).slice(0, 4);
  if (!tgs.length) { return false; }
  if (f.awak > 0) javiSpeak(f, 'skill');
  const PASO = .3;
  const marcas = [], inicio = f.pos.clone();
  f.iframes = Math.max(f.iframes, tgs.length * PASO + 1.6);

  // la X ardiente sigue al rival hasta que detona
  const marcar = g => {
    const grp = new THREE.Group(), geo = new THREE.BoxGeometry(.09, 1.1, .09);
    for (const s of [-1, 1]) { const b = new THREE.Mesh(geo, glowMat(COL, .95)); b.rotation.z = s * .75; grp.add(b); }
    const mk = { g, vivo: true };
    marcas.push(mk);
    addFx(grp, tgs.length * PASO + 2.2, (o2, k) => {
      if (!mk.vivo || !g.alive) { o2.visible = false; return; }
      const c = chestOf(g); o2.position.copy(c).addScaledVector(fwd(g.yaw), .3); o2.rotation.y = g.yaw;
      const s = 1 + Math.sin(G.time * 18) * .12; o2.scale.set(s, s, s);
      if (Math.random() < .3) emit(c.x, c.y, c.z, rand(-1, 1), rand(1, 2.5), rand(-1, 1), '#ff6a2a', .08, .4, -.3);
    }, () => { geo.dispose(); grp.children.forEach(b => b.material.dispose()); });
  };

  const saltar = (g, i) => {
    if (!g.alive) return;
    const desde = chestOf(f).clone();
    const dir = new V3(g.pos.x - f.pos.x, 0, g.pos.z - f.pos.z); if (dir.lengthSq() < .01) dir.copy(fwd(f.yaw)); dir.normalize();
    const q = clampArena(new V3(g.pos.x + dir.x * 1.9, 0, g.pos.z + dir.z * 1.9));   // aparece detrás
    ghost(f, COL, .45, .3);
    f.pos.set(q.x, Math.max(groundAt(q.x, q.z), g.pos.y), q.z); f.vel.set(0, 0, 0); f.yaw = yawTo(f, g);
    ghost(f, COL, .3, .25); slashLine(desde, chestOf(f), COL, .25, .14); sfx('tp', f.pos);
    startAction(f, { name: 'rbFantasma', dur: PASO, bbClip: 'despertar_fantasma_tajo', speedMul: 0, noControl: true, aim: false, eyes: true, armor: true });
    // dos tajos del visor en X
    const c = chestOf(g), R0 = rightOf(f.yaw);
    later(.06, () => { rbOpticLaser(c.clone().addScaledVector(R0, -.7).add(new V3(0, .7, 0)), c.clone().addScaledVector(R0, .7).add(new V3(0, -.7, 0)), .2, COL, .2); rbPlayOpticSfx('snap', c, .8); });
    later(.15, () => { rbOpticLaser(c.clone().addScaledVector(R0, .7).add(new V3(0, .7, 0)), c.clone().addScaledVector(R0, -.7).add(new V3(0, -.7, 0)), .2, '#ffffff', .2); });
    if (applyHit(f, g, { dmg: 3, kb: 0, up: 0, stun: 1.4 + (tgs.length - i) * PASO, otg: true, dir: fwd(f.yaw), color: COL, hitstop: .04, shake: .2 }) === true) rbQuemar(g, 1);
    marcar(g);
  };
  tgs.forEach((g, i) => later(i * PASO, () => { if (f.alive) saltar(g, i); }));

  // vuelve, se toca el visor y todo detona
  later(tgs.length * PASO + .05, () => {
    if (!f.alive) return;
    const cen = tgs.reduce((v, g) => v.add(g.pos), new V3()).multiplyScalar(1 / tgs.length);
    const fuera = new V3(inicio.x - cen.x, 0, inicio.z - cen.z); if (fuera.lengthSq() < .01) fuera.set(0, 0, 1); fuera.normalize();
    const q = clampArena(new V3(cen.x + fuera.x * 5, 0, cen.z + fuera.z * 5));
    ghost(f, COL, .45, .3); f.pos.set(q.x, groundAt(q.x, q.z), q.z); f.vel.set(0, 0, 0); f.yaw = Math.atan2(-fuera.x, -fuera.z);
    ghost(f, COL, .3, .25); sfx('tp', f.pos);
    startAction(f, { name: 'rbFantasmaFin', dur: 1.3, bbClip: 'despertar_fantasma_final', speedMul: 0, noControl: true, eyes: true, armor: true, onNet: rbNetCorte });
    later(.35, () => { animeEyeGlint(rbVisorOrigin(f), '#ffffff', .3); rbPlayOpticSfx('charge', f.pos, 1); });
    later(.62, () => {   // el chasquido de la animación
      if (f.isPlayer) { impactFrame(COL, .1); screenFlash(.18); G.slowT = Math.max(G.slowT || 0, .2); }
      for (const mk of marcas) {
        mk.vivo = false;
        const g = mk.g; if (!g.alive) continue;
        const c = chestOf(g), dir = new V3(g.pos.x - f.pos.x, 0, g.pos.z - f.pos.z).normalize();
        sphereFlash(c, '#ffffff', 1, .14); sphereFlash(c, COL, 2, .3); burst(c, 22, '#ff6a2a', 9, .14, .45, -.1);
        rbPlayOpticSfx('cannon', c, .8);
        if (rbRematar(f, g, dir, 20, { gb: true })) continue;
        if (applyHit(f, g, { dmg: 11, kb: 9, up: 10, ragdoll: 1.1, guardBreak: true, otg: true, dir, color: COL, hitstop: .08, shake: .45 }) === true) rbQuemar(g, 1);
      }
    });
  });
});

/* ===== personajes/redbird/Skills/Code/Furia del Visor/rbVisorGrab.js ===== */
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

/* ===== personajes/redbird/Skills/Code/Guadaña Carmesí/rbGuadana.js ===== */
/* Habilidad 1 del despertar: Guadaña Carmesí · personaje: redbird · movimiento: rbGuadana
   Carga un instante y gira sobre sí mismo con un láser gigante a la altura del pecho: dos vueltas completas.
   La primera quema y empuja poco; la segunda es más gruesa, rompe guardias y lanza. Debajo de la punta quedan surcos ardientes.
   Variante de muerte: a quien tenga poca vida (más si está quemado) lo parte en dos al pasar. */
CF.mover('rbGuadana', function (f, o) {
  if (f.awak > 0) javiSpeak(f, 'skill');
  const COL = RB_COL, R = o.radio || 12, T0 = .42, VUELTA = .5;
  const golpeados = [new Set(), new Set()];
  let grp = null, outer = null, core = null, ang0 = f.yaw, prevAng = null, surcoT = 0;
  const limpiar = () => {
    if (!grp) return;
    scene.remove(grp); grp.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); }); grp = null;
  };
  startAction(f, {
    name: 'rbGuadana', bbClip: 'despertar_guadana', bbStart: 0, dur: 1.62,
    eyes: true, armor: true, noControl: true, lockYaw: true, speedMul: 0,
    onNet: rbNetCorte,
    start() {
      rbPlayOpticSfx('charge', f.pos, 1); animeEyeGlint(rbVisorOrigin(f), COL, .3);
      warnCircle(new V3(f.pos.x, groundAt(f.pos.x, f.pos.z) + .05, f.pos.z), R, COL, T0 + .1);
      ang0 = f.yaw;
    },
    tick(a, t, dt) {
      f.vel.x *= .6; f.vel.z *= .6;
      const org = rbVisorOrigin(f);
      if (t < T0) {   // carga: chispas que entran al visor
        const an = rand(0, TAU);
        emit(org.x + Math.cos(an) * 1.4, org.y + rand(-.5, .5), org.z + Math.sin(an) * 1.4, -Math.cos(an) * 7, rand(-1, 1), -Math.sin(an) * 7, COL, .16, .2, 0, 0);
        return;
      }
      const u = (t - T0) / VUELTA;
      if (u >= 2) { if (grp) grp.visible = false; return; }
      const vuelta = u < 1 ? 0 : 1;
      if (!grp) {
        grp = new THREE.Group();
        outer = new THREE.Mesh(new THREE.BoxGeometry(.9, .9, R), glowMat(COL, .62));
        core = new THREE.Mesh(new THREE.BoxGeometry(.36, .36, R), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        outer.position.z = core.position.z = R / 2; grp.add(outer, core); scene.add(grp);
        rbPlayOpticSfx('beam', f.pos, 1); sfx('an_shing', f.pos, .9);
        if (f.isPlayer) { G.fovKick = Math.max(G.fovKick || 0, 8); G.shake = Math.max(G.shake, .3); }
      }
      const ang = ang0 - u * TAU;   // gira en sentido horario
      f.yaw = ang;
      const y = org.y - .3;
      grp.visible = true; grp.position.set(f.pos.x, y, f.pos.z); grp.rotation.set(0, ang, 0);
      const grueso = (vuelta ? 1.55 : 1) * (1 + Math.sin(t * 60) * .12);
      outer.scale.set(grueso, grueso, 1); core.scale.set(grueso, grueso, 1);
      if (involvesPlayerNear(f)) G.shake = Math.max(G.shake, vuelta ? .22 : .14);
      // surcos ardientes debajo del láser
      surcoT -= dt;
      if (surcoT <= 0) {
        surcoT = .03;
        const d = rand(2.5, R), p = new V3(f.pos.x + Math.sin(ang) * d, f.pos.y, f.pos.z + Math.cos(ang) * d);
        rbSurco(f, p, COL);
        emit(p.x, y, p.z, rand(-3, 3), rand(1, 4), rand(-3, 3), '#ff6a2a', .2, .3, .5);
      }
      // golpes: los que quedaron dentro del ángulo que barrió este cuadro
      if (prevAng != null) {
        const barrido = ang - prevAng;
        for (const g of enemiesOf(f)) {
          if (!g.alive || golpeados[vuelta].has(g)) continue;
          const dx = g.pos.x - f.pos.x, dz = g.pos.z - f.pos.z, dist = Math.hypot(dx, dz);
          if (dist > R + (g.hitR || 0) + .4 || Math.abs(chestOf(g).y - y) > 1.9) continue;
          const rel = wrapA(Math.atan2(dx, dz) - prevAng);
          if (rel > 0 || rel < barrido - .05) continue;
          golpeados[vuelta].add(g);
          const dir = new V3(dx, 0, dz).normalize();
          rbGolpe(chestOf(g), !!vuelta);
          if (rbRematar(f, g, dir, 20, { gb: true })) continue;
          const r = applyHit(f, g, vuelta
            ? { dmg: 9, kb: 15, up: 7, ragdoll: .9, stun: .7, guardBreak: true, dir, color: COL, hitstop: .07, shake: .4 }
            : { dmg: 6, kb: 2.5, up: 1.5, stun: .75, dir, color: COL, hitstop: .05, shake: .25 });
          if (r === true) rbQuemar(g, 1);
        }
      }
      prevAng = ang;
    },
    onEnd: limpiar,
  });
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

/* ===== personajes/redbird/Skills/Code/Prisión de Láser/rbPrision.js ===== */
/* Habilidad 3 del despertar: Prisión de Láser · personaje: redbird · movimiento: rbPrision
   Dispara 8 rayos que se clavan alrededor del rival como barrotes de una jaula. La jaula gira y se va cerrando:
   tocar los barrotes quema y empuja hacia adentro. Al final los barrotes se juntan en un anillo a la altura de la cintura
   que corta a todos los que quedaron adentro.
   Variante de muerte: los de adentro con poca vida (más si están quemados) quedan partidos en dos. */
CF.mover('rbPrision', function (f, o) {
  if (f.awak > 0) javiSpeak(f, 'skill');
  const COL = RB_COL, N = 8, R0 = 6.2, R1 = .9, T_ARMA = .35, T_CIERRE = 1.9, DUR = 2.5;
  const tg = findTarget(f, o.alcance || 24), F = fwd(f.yaw);
  const C = clampArena(tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 9, 0, f.pos.z + F.z * 9)); C.y = groundAt(C.x, C.z);
  const grp = new THREE.Group(), geo = new THREE.BoxGeometry(.22, 6, .22), coreGeo = new THREE.BoxGeometry(.08, 6, .08), barras = [];
  for (let i = 0; i < N; i++) {
    const b = new THREE.Group(), m1 = new THREE.Mesh(geo, glowMat(COL, .7)), m2 = new THREE.Mesh(coreGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    b.add(m1, m2); b.visible = false; grp.add(b); barras.push(b);
  }
  scene.add(grp);
  let giro = 0, tocT = 0, cerrado = false, ultimoR = R0;
  const radio = t => t < T_ARMA ? R0 : R0 + (R1 - R0) * Math.pow(clamp((t - T_ARMA) / (T_CIERRE - T_ARMA), 0, 1), 1.6);
  const limpiar = () => { scene.remove(grp); geo.dispose(); coreGeo.dispose(); barras.forEach(b => b.children.forEach(m => m.material.dispose())); };
  warnCircle(C, R0, COL, T_CIERRE);

  startAction(f, {
    name: 'rbPrision', bbClip: 'despertar_prision', bbStart: 0, dur: DUR, eyes: true, aim: true, noControl: true, speedMul: 0, armor: true,
    onNet: rbNetCorte,
    start() { rbPlayOpticSfx('charge', f.pos, 1); animeEyeGlint(rbVisorOrigin(f), COL, .28); },
    tick(a, t, dt) {
      f.vel.x *= .6; f.vel.z *= .6;
      f.yaw = angLerp(f.yaw, Math.atan2(C.x - f.pos.x, C.z - f.pos.z), Math.min(1, dt * 10));
      const r = radio(t); giro += dt * (1.2 + (1 - r / R0) * 3.5);
      // los barrotes caen uno por uno, disparados desde el visor
      for (let i = 0; i < N; i++) {
        const an = i / N * TAU + giro, b = barras[i];
        b.position.set(C.x + Math.sin(an) * r, C.y + 3, C.z + Math.cos(an) * r);
        const s = 1 + Math.sin(t * 40 + i) * .15; b.scale.set(s, 1, s);
        if (!b.visible && t >= i / N * T_ARMA) {
          b.visible = true;
          const pie = new V3(b.position.x, C.y, b.position.z);
          rbOpticLaser(rbVisorOrigin(f), pie, .2, COL, .16); crackDecal(new V3(pie.x, C.y + .02, pie.z), 1); burst(pie, 8, '#ff6a2a', 6, .12, .3);
          if (i % 2 === 0) rbPlayOpticSfx('snap', pie, .7);
        }
      }
      if (!cerrado && t < T_CIERRE) {
        // los de adentro no pueden salir: tocar un barrote quema y empuja hacia el centro
        tocT -= dt;
        for (const g of enemiesOf(f)) {
          if (!g.alive || g.iframes > 0) continue;
          const dx = g.pos.x - C.x, dz = g.pos.z - C.z, d = Math.hypot(dx, dz);
          if (d > ultimoR + .6 || Math.abs(g.pos.y - C.y) > 4) continue;
          if (d > r - .45) {
            const adentro = new V3(-dx, 0, -dz).normalize();
            if (!g.remote) { g.pos.x = C.x + dx / (d || 1) * Math.max(.2, r - .5); g.pos.z = C.z + dz / (d || 1) * Math.max(.2, r - .5); }
            if (tocT <= 0 && applyHit(f, g, { dmg: 1.5, kb: 3, up: 0, stun: .35, dir: adentro, color: COL, hitstop: .02, shake: .12 }) === true) rbQuemar(g, 1);
          }
        }
        if (tocT <= 0) tocT = .3;
        if (involvesPlayerNear(f)) G.shake = Math.max(G.shake, .08 + (1 - r / R0) * .15);
      }
      ultimoR = r;
      // cierre: los barrotes se juntan en un anillo a la altura de la cintura y cortan
      if (!cerrado && t >= T_CIERRE + .02) {   // el tirón del brazo en la animación (1.92)
        cerrado = true;
        grp.visible = false;
        const y = C.y + 1.05;
        for (let i = 0; i < N; i++) {
          const a1 = i / N * TAU + giro, a2 = (i + 1) / N * TAU + giro, RR = 2.4;
          rbOpticLaser(new V3(C.x + Math.sin(a1) * RR, y, C.z + Math.cos(a1) * RR), new V3(C.x + Math.sin(a2) * RR, y, C.z + Math.cos(a2) * RR), .34, i % 2 ? '#ffffff' : COL, .32);
        }
        ringAt(new V3(C.x, y, C.z), COL, 4.5, .4); ringAt(new V3(C.x, y, C.z), '#ffffff', 3, .3);
        lightColumn(C, COL, 24, { r: 2, dur: .55 });
        rbScorchCrater(C, COL, 3.8);
        rbPlayOpticSfx('cannon', C, 1); sfx('an_shing', C, 1);
        if (f.isPlayer) { impactFrame(COL, .1); screenFlash(.18); G.slowT = Math.max(G.slowT || 0, .18); }
        for (const g of enemiesOf(f)) {
          if (!g.alive) continue;
          const dx = g.pos.x - C.x, dz = g.pos.z - C.z;
          if (Math.hypot(dx, dz) > 2.6 + (g.hitR || 0) || Math.abs(g.pos.y - C.y) > 3) continue;
          const dir = Math.hypot(dx, dz) > .05 ? new V3(dx, 0, dz).normalize() : fwd(f.yaw);
          if (rbRematar(f, g, dir, 22, { gb: true })) continue;
          if (applyHit(f, g, { dmg: 15, kb: 5, up: 12, ragdoll: 1.2, guardBreak: true, otg: true, dir, color: COL, hitstop: .1, shake: .55 }) === true) rbQuemar(g, 2);
        }
      }
    },
    onEnd: limpiar,
  });
});

/* ===== personajes/redbird/Skills/Code/Rayo Óptico/rbBeam.js ===== */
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

/* ===== personajes/redbird/Skills/Code/Rebote Táctico/rbRicochet.js ===== */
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

/* ===== personajes/redbird/Skills/Ulti/Code/despertar_redbird.js ===== */
/* Despertar de Redbird (activación de la ulti) · movimiento: redbirdDespertar
   game.js lo usa solo al activar la ulti (busca MOVES[id + 'Despertar']).
   Estilo battlegrounds: pasa en el mismo mapa, con cámara propia (solo para quien la activa) y efectos en capas.
   Tiempos = clip despertar_activacion (tools/autor_redbird_anime.py):
     0.00 guardia · 0.30 mano al visor y baja la cabeza
     0.30–1.20 carga: la luz baja, chispas entran al visor, el piso se agrieta y el polvo sube
     1.20 se hunde (anticipación) · 1.42 ESTALLIDO: rayo al cielo desde el visor, onda en el piso, los de cerca salen volando
     1.42–2.25 sostiene el rayo (tiembla, suben escombros) · 2.25 corta el rayo · 2.90 empieza el despertar */
CF.mover('redbirdDespertar', function (f) {
  javiActivateVoice(f, true);
  const COL = RB_COL, DUR = 2.9, T_BOOM = 1.42, T_CORTE = 2.25;
  f.vel.x = f.vel.z = 0; f.blocking = false;
  f.iframes = Math.max(f.iframes, DUR + .35);
  const local = !!f.isPlayer;
  const atm = { hemi: HEMI.intensity, sun: sun.intensity };
  const flags = {};
  const once = (k, t, T) => { if (!flags[k] && t >= T) { flags[k] = true; return true; } return false; };
  let rayo = null, rOut = null, rCore = null;
  const quitarRayo = () => {
    if (!rayo) return;
    scene.remove(rayo); rayo.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); }); rayo = null;
  };
  const brillo = v => { if (f.model && f.model.mats) f.model.mats.forEach(m => { if (m.emissive) m.emissive.set(COL).multiplyScalar(v); }); };

  // ---------- cámara ----------
  const _p = new V3(), _l = new V3();
  const ez = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3), sm = k => { const u = clamp(k, 0, 1); return u * u * (3 - 2 * u); };
  const place = (ang, d, h, lookH) => {
    const F = fwd(f.yaw), R = rightOf(f.yaw), c = Math.cos(ang), s = Math.sin(ang);
    _p.set(f.pos.x + (F.x * c + R.x * s) * d, f.pos.y + h, f.pos.z + (F.z * c + R.z * s) * d);
    _l.set(f.pos.x, f.pos.y + lookH, f.pos.z);
  };
  const fit = () => {   // sin meterse en el piso ni detrás de paredes
    const gy = groundAt(_p.x, _p.z, f.pos.y + 1.8);
    if (gy > f.pos.y + 1.2) _p.lerpVectors(_l, _p, .35);
    else if (_p.y < gy + .25) _p.y = gy + .25;
    const wt = citySegment(_l, _p, .25, true);
    if (wt < 1) _p.lerpVectors(_l, _p, Math.max(.28, wt - .06));
  };
  // ang 0 = de frente a Redbird, PI = detrás
  const shot = t => {
    if (t < 1.2) {           // carga: se acerca despacio de 3/4, desde abajo
      const k = sm(t / 1.2);
      place(.6 - k * .25, 5.6 - k * 1.8, 1.25 + k * .3, 1.45 + k * .2); return 44 - k * 8;
    }
    if (t < T_BOOM) {        // tensión: primer plano del visor
      const k = ez((t - 1.2) / .22);
      place(.35 - k * .15, 3.4 - k * .9, 1.5 + k * .1, 1.7 + k * .05); return 36 - k * 6;
    }
    if (t < T_CORTE) {       // estallido: se aleja de golpe a un contrapicado que mira el rayo subir
      const k = ez((t - T_BOOM) / .3), k2 = sm((t - T_BOOM) / (T_CORTE - T_BOOM));
      place(.2 + k * .35 + k2 * .15, 1.8 + k * 4.2, .35, 1.7 + k * 1.6 + k2 * .6); return 30 + k * 30;
    }
    // vuelve a la cámara de juego, detrás de Redbird
    const k = sm((t - T_CORTE) / (DUR - T_CORTE)), pitch = .22, dG = cam.dist * Math.cos(pitch), hG = 1.7 + Math.sin(pitch) * cam.dist;
    const a0 = .7, a1 = Math.PI;
    place(a0 + (a1 - a0) * k, 6 + (dG - 6) * k, .35 + (hG - .35) * k, 2.9 + (1.7 - 2.9) * k); return 60 + (cam.fov - 60) * k;
  };
  if (local) {
    document.body.classList.add('cine');
    G.camScript = {
      fn(dt) {
        const a = f.action;
        if (!f.alive || !a || a.name !== 'rbAwaken') return false;
        let fov = shot(a.t); fit();
        if (G.shake > 0) { const s = G.shake * .3; _p.x += rand(-s, s); _p.y += rand(-s, s); _p.z += rand(-s, s); G.shake = Math.max(0, G.shake - dt * 2.2); }
        fov += G.fovKick; G.fovKick = Math.max(0, G.fovKick - dt * 13);
        camera.position.copy(_p); camera.up.set(0, 1, 0); camera.lookAt(_l);
        if (CAMFX.roll) camera.rotateZ(CAMFX.roll);
        fov = clamp(fov, 18, 100); cam.fov = fov; camera.fov = fov; camera.updateProjectionMatrix();
        return true;
      },
      cleanup() { document.body.classList.remove('cine'); cam.yaw = f.yaw; cam.pitch = .22; },
    };
  }

  startAction(f, {
    name: 'rbAwaken', bbClip: 'despertar_activacion', bbStart: 0, dur: DUR,
    noControl: true, armor: true, speedMul: 0, eyes: false,
    tick(a, t, dt) {
      f.vel.x = f.vel.z = 0;
      a.eyes = t >= .3;
      const vis = rbVisorOrigin(f);
      // ---------------- carga ----------------
      if (t < T_BOOM) {
        const k = clamp((t - .3) / (T_BOOM - .3), 0, 1);
        if (local) { HEMI.intensity = atm.hemi * (1 - .55 * k); sun.intensity = atm.sun * (1 - .65 * k); }
        brillo(.03 + k * .12);
        if (once('carga', t, .3)) { rbPlayOpticSfx('charge', f.pos, 1); sfx('an_elec_charge', f.pos, .8); }
        if (t > .3 && Math.random() < dt * (20 + 60 * k)) {   // chispas que entran al visor
          const an = rand(0, TAU), r = rand(1.6, 3.2), y = rand(-1, 1.4);
          const p = new V3(vis.x + Math.cos(an) * r, vis.y + y, vis.z + Math.sin(an) * r), v = vis.clone().sub(p).multiplyScalar(rand(2.5, 4));
          emit(p.x, p.y, p.z, v.x, v.y, v.z, Math.random() < .35 ? '#ffffff' : COL, rand(.05, .1), rand(.25, .35), 0, 0);
        }
        if (t > .5 && Math.random() < dt * 14 * k) {   // polvo y piedritas que se levantan del piso
          const an = rand(0, TAU), r = rand(.8, 3.5), gy = groundAt(f.pos.x, f.pos.z, f.pos.y + .5);
          emit(f.pos.x + Math.cos(an) * r, gy + .05, f.pos.z + Math.sin(an) * r, 0, rand(.6, 2.2) * (1 + k), 0, Math.random() < .5 ? '#6d6560' : '#3b3532', rand(.07, .16), rand(.5, .9), -.25, 1.2);
        }
        if (once('pulso1', t, .75)) { ringAt(new V3(f.pos.x, groundAt(f.pos.x, f.pos.z, f.pos.y + .5) + .06, f.pos.z), COL, 2.4, .35); sfx('an_hit_heavy', f.pos, .45); if (local) G.shake = Math.max(G.shake, .12); }
        if (once('pulso2', t, 1.12)) { ringAt(new V3(f.pos.x, groundAt(f.pos.x, f.pos.z, f.pos.y + .5) + .06, f.pos.z), COL, 3.4, .35); if (local) G.shake = Math.max(G.shake, .2); }
        if (once('brillo', t, 1.24)) { animeEyeGlint(vis, '#ffffff', .3); sfx('tsb_glint', f.pos, 1); }
        if (local && t > .3) G.shake = Math.max(G.shake, .03 + k * .08);
        return;
      }
      // ---------------- estallido ----------------
      if (once('boom', t, T_BOOM)) {
        const gy = groundAt(f.pos.x, f.pos.z, f.pos.y + .5), P0 = new V3(f.pos.x, gy, f.pos.z);
        try { VFXTSB.explosion(P0, { scale: 1.15, pal: 'redbird', frameCol: COL }); } catch (e) { }
        rbScorchCrater(f.pos, COL, 5);
        lightColumn(P0, COL, 40, { r: 1.6, dur: .9 });
        rbPlayOpticSfx('cannon', f.pos, 1); sfx('ult', f.pos, 1);
        if (local) { G.shake = Math.max(G.shake, .7); G.fovKick = Math.max(G.fovKick || 0, 10); G.slowT = Math.max(G.slowT || 0, .12); }
        // el rayo al cielo
        rayo = new THREE.Group();
        rOut = new THREE.Mesh(new THREE.BoxGeometry(1.5, 90, 1.5), glowMat(COL, .7));
        rCore = new THREE.Mesh(new THREE.BoxGeometry(.6, 90, .6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        rOut.position.y = rCore.position.y = 45; rayo.add(rOut, rCore); scene.add(rayo);
        // título del despertar (como en la cinemática)
        try {
          const tt = $('cinetitle'); tt.style.setProperty('--cc', COL);
          $('ctwho').textContent = `${f.ch.name.toUpperCase()} · ${f.ch.title.toUpperCase()}`; $('ctult').textContent = f.ch.ult.n.toUpperCase();
          if (local) { tt.classList.remove('show'); void tt.offsetWidth; tt.classList.add('show'); }
        } catch (e) { }
        // los que están pegados salen volando
        for (const g of enemiesOf(f)) {
          if (!g.alive || g.isBoss) continue;
          const dx = g.pos.x - f.pos.x, dz = g.pos.z - f.pos.z, d = Math.hypot(dx, dz);
          if (d > 7) continue;
          const dir = d > 1e-3 ? new V3(dx / d, 0, dz / d) : fwd(f.yaw);
          if (g.remote) applyHit(f, g, { dmg: 1, kb: 15, up: 5, ragdoll: .8, guardBreak: true, color: COL, dir });
          else { g.vel.x = dir.x * 15; g.vel.z = dir.z * 15; g.vel.y = Math.max(g.vel.y, 5); g.onGround = false; g.blocking = false; startRagdoll(g, .8); }
        }
      }
      if (local) {   // la luz vuelve de a poco después del estallido
        const k = clamp((t - T_BOOM) / 1.1, 0, 1);
        HEMI.intensity = atm.hemi * (.45 + .55 * k); sun.intensity = atm.sun * (.35 + .65 * k);
      }
      const prevAwak = f.awak; f.awak = Math.max(f.awak, 1); updateAura(f, dt, t); f.awak = prevAwak;
      if (t < T_CORTE && rayo) {
        const u = (t - T_BOOM) / (T_CORTE - T_BOOM), grueso = (u < .1 ? 1.4 - u * 4 : 1 - u * .35) * (1 + Math.sin(t * 55) * .12);
        rayo.position.copy(vis); rayo.scale.set(grueso, 1, grueso);
        brillo(.35 + .15 * Math.sin(t * 22));
        if (local) G.shake = Math.max(G.shake, .18);
        if (Math.random() < dt * 30) {   // escombros que suben con el rayo y chispas que caen
          const an = rand(0, TAU), r = rand(1, 4), gy = groundAt(f.pos.x, f.pos.z, f.pos.y + .5);
          emit(f.pos.x + Math.cos(an) * r, gy + .1, f.pos.z + Math.sin(an) * r, 0, rand(4, 9), 0, Math.random() < .6 ? '#3b3532' : '#6d6560', rand(.1, .2), rand(.6, 1), .4, .5);
          emit(vis.x + rand(-.4, .4), vis.y + rand(2, 8), vis.z + rand(-.4, .4), rand(-3, 3), rand(-2, 1), rand(-3, 3), Math.random() < .5 ? '#ffffff' : COL, rand(.05, .09), rand(.3, .5), 1, 1);
        }
      }
      if (once('corte', t, T_CORTE)) {
        quitarRayo();
        ringAt(vis, COL, 2, .3, 'face', f.yaw); sfx('zap', f.pos, .9);
        burst(vis, 12, '#ffffff', 6, .1, .25, 0);
      }
      if (t > T_CORTE) brillo(.12 * (1 - (t - T_CORTE) / (DUR - T_CORTE)));
    },
    onEnd() {
      quitarRayo(); brillo(0);
      if (local) { HEMI.intensity = atm.hemi; sun.intensity = atm.sun; try { $('cinetitle').classList.remove('show'); } catch (e) { } }
      if (f.alive) { runUlt(f, true); G.fovKick = Math.max(G.fovKick || 0, 7); }
    },
  });
});

/* ===== personajes/redbird/Skills/_sin_usar/Bombardeo Orbital/Code/rbSatellite.js ===== */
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

/* ===== personajes/redbird/Skills/_sin_usar/Prismas Reflectantes/Code/rbMirrors.js ===== */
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

/* ===== personajes/redbird/Skills/_sin_usar/Sobrecarga del Visor/Code/rbOverload.js ===== */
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

/* ===== personajes/gato/Skills/Code/00_GatoFX/gatoFx.js ===== */
/* Efectos compartidos de elGatopro300 (Dios del Engaño) · estilo Battlegrounds (sin textos de cómic)
   - Marca del Engaño: cada golpe de una ilusión deja una marca (máx. 3) que sube el umbral del remate.
   - Remate "Cristalizado": la víctima queda congelada en cristal esmeralda y estalla en fragmentos.
   - Ilusiones de cristal, tridente volador, fragmentos y golpes TSB con la paleta verde y dorada. */
const GT_COL = '#3ddc84';
const GT_GLOW = '#8fffc0';
const GT_ORO = '#ffd54f';

function gtGolpe(p, fuerte = false) { try { VFXTSB.small(new V3(p.x, p.y - .6, p.z), { scale: fuerte ? .95 : .6, pal: 'gato' }); } catch (e) { } }
function gtImpacto(p, s = 1) { try { VFXTSB.impactFrames(GT_COL); VFXTSB.small(new V3(p.x, p.y - .6, p.z), { scale: 1.3 * s, pal: 'gato' }); } catch (e) { } }

// punta del tridente en el mundo (si lo tiene en la mano), si no, delante del pecho
function gtPunta(f, d = 1.7) {
  try {
    if (f.spear && f.spearOut && f.spear.parent) { f.spear.updateMatrixWorld(true); return f.spear.localToWorld(new V3(0, 0, 30 * PX)); }
  } catch (e) { }
  return front(f, d, 1.25);
}

/* ---------- Marca del Engaño ---------- */
const GT_MARCA_DUR = 5;
function gtMarcas(g) { return g && g.gtMarcaT > G.time ? (g.gtMarca || 0) : 0; }
function gtMarcar(g, n = 1) {
  if (!g || !g.alive || g.isBoss) return;
  g.gtMarca = Math.min(3, gtMarcas(g) + n); g.gtMarcaT = G.time + GT_MARCA_DUR;
  if (g._gtMFx && g._gtMFx.fin > G.time) { g._gtMFx.fin = g.gtMarcaT; return; }
  const tok = { fin: g.gtMarcaT }; g._gtMFx = tok;
  const o = new THREE.Object3D(); let last = G.time, an = 0;
  addFx(o, 60, () => {
    const dt = Math.min(.05, G.time - last); last = G.time;
    if (g._gtMFx !== tok || tok.fin < G.time || !g.alive) { o.visible = false; return; }
    an += dt * 4; const n2 = gtMarcas(g), c = chestOf(g);
    for (let i = 0; i < n2; i++) if (Math.random() < dt * 14) {
      const a2 = an + i / Math.max(1, n2) * TAU;
      emit(c.x + Math.cos(a2) * .75, c.y + .35 + Math.sin(an * 1.7 + i) * .25, c.z + Math.sin(a2) * .75, 0, rand(.2, .7), 0, i % 2 ? GT_ORO : GT_COL, rand(.07, .11), rand(.25, .45), -.1, 1.2);
    }
  }, null);
}
function gtUmbralRemate(g, base) { return base + gtMarcas(g) * 4; }

/* ---------- Fragmentos de cristal ---------- */
const _gtShardGeo = new THREE.BoxGeometry(1, 1, 1); _gtShardGeo.userData.shared = true;
const _gtCols = ['#1fd16a', '#3ddc84', '#8fffc0', '#d8ffe8', '#14a04f'];
function gtFragmentos(p, n = 24, fuerza = 6, opt = {}) {
  const im = new THREE.InstancedMesh(_gtShardGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .92, toneMapped: false }), n);
  im.frustumCulled = false;
  const P = [], V = [], S = [], W = [], C = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  const src = opt.puntos;
  for (let i = 0; i < n; i++) {
    P.push(src ? src[i % src.length].clone() : p.clone().add(new V3(rand(-.3, .3), rand(-.3, .3), rand(-.3, .3))));
    const d = new V3(rand(-1, 1), rand(-.2, 1), rand(-1, 1)).normalize();
    if (opt.dir) d.addScaledVector(opt.dir, .8).normalize();
    V.push(d.multiplyScalar(fuerza * rand(.5, 1.2)).add(new V3(0, rand(1, 4), 0)));
    const s = rand(.06, .16) * (opt.escala || 1); S.push(new V3(s * rand(.6, 1.4), s * rand(1.3, 2.6), s * .35));
    W.push(new V3(rand(-14, 14), rand(-14, 14), rand(-14, 14)));
    C.push(_gtCols[i % _gtCols.length]);
  }
  const dur = opt.dur || 1.6; let last = G.time;
  addFx(im, dur, (o, k) => {
    const dt = Math.min(.05, G.time - last); last = G.time;
    for (let i = 0; i < n; i++) {
      const pp = P[i], vv = V[i];
      vv.y -= 15 * dt; pp.addScaledVector(vv, dt);
      const gy = groundAt(pp.x, pp.z, pp.y + .5) + .03;
      if (pp.y < gy) { pp.y = gy; vv.y *= -.3; vv.x *= .55; vv.z *= .55; W[i].multiplyScalar(.5); }
      e.set(W[i].x * k, W[i].y * k, W[i].z * k); q.setFromEuler(e);
      const sh = k < .75 ? 1 : 1 - (k - .75) / .25;
      M.compose(pp, q, S[i].clone().multiplyScalar(Math.max(.01, sh))); o.setMatrixAt(i, M);
      c.set(k < .06 ? '#ffffff' : C[i]); o.setColorAt(i, c);
    }
    o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true;
  }, () => { im.material.dispose(); im.dispose && im.dispose(); });
}

/* ---------- Ilusión de cristal ----------
   Una copia verde translúcida en la pose actual de f. Devuelve { obj, pos, romper() }. */
function gtIlusion(f, pos, yaw, life = 1.2, opt = {}) {
  const g = f.model.root.clone(true), mat = glowMat(opt.color || GT_COL, .55);
  g.traverse(m => { if (m.isMesh) { if (m.material === OUTLINE_MAT || m.userData.fx) m.visible = false; else { m.material = mat; m.castShadow = false; } } });
  g.position.copy(pos); g.rotation.y = yaw;
  const h = { obj: g, pos: pos.clone(), vivo: true, romper: null };
  h.romper = (fuerza = 5) => {
    if (!h.vivo) return; h.vivo = false; g.visible = false;
    const c = new V3(h.pos.x, h.pos.y + 1.1, h.pos.z);
    gtFragmentos(c, 18, fuerza, { dur: 1.1 });
    sphereFlash(c, GT_GLOW, 1.1, .16);
    try { sfx('an_shing', c, .6); } catch (e) { }
  };
  let lastK = 0;
  addFx(g, life, (obj, k) => {
    const dt = (k - lastK) * life; lastK = k;
    if (!h.vivo) { obj.visible = false; return; }
    obj.position.copy(h.pos);
    mat.opacity = (opt.op || .55) * (k < .1 ? k / .1 : k > .8 ? (1 - k) / .2 : 1) * (.85 + .15 * Math.sin(k * life * 28));
    if (Math.random() < dt * 10) emit(h.pos.x + rand(-.3, .3), h.pos.y + rand(.2, 1.8), h.pos.z + rand(-.3, .3), 0, rand(.4, 1.4), 0, Math.random() < .3 ? GT_ORO : GT_COL, .08, .35, -.1, 1);
    if (opt.tick) opt.tick(h, k, dt);
  }, () => { mat.dispose(); if (h.vivo && opt.romperAlFinal) h.romper(3); });
  return h;
}

/* ---------- Tridente volador ----------
   Vuela de a hacia b en dur segundos, apuntando con las puntas. alLlegar(p) al final. */
function gtTridenteVuela(a, b, dur = .22, alLlegar = null, opt = {}) {
  const m = buildScepter(); m.scale.setScalar(opt.escala || 1.2);
  m.position.copy(a); m.lookAt(b);
  let lastK = 0, done = false;
  const total = dur + Math.max(.06, opt.queda || 0);   // un poquito más para que llegue antes de borrarse
  addFx(m, total, (o, k) => {
    const tt = k * total, u = Math.min(1, tt / dur);
    const p = a.clone().lerp(b, u); o.position.copy(p);
    if (u < 1) { o.lookAt(b); if (Math.random() < .9) emit(p.x, p.y, p.z, 0, 0, 0, Math.random() < .5 ? GT_COL : GT_ORO, rand(.08, .14), .25, 0, 1); }
    if (u >= 1 && !done) { done = true; if (alLlegar) alLlegar(b.clone()); }
    lastK = k;
  }, () => { m.material.dispose(); });
  return m;
}

/* ---------- Remate: Cristalizado ----------
   La víctima se congela en la pose en la que está, se vuelve cristal esmeralda que se agrieta y a los 0,55 s estalla. */
function gtCristalizar(v, dir, opt = {}) {
  const m = v && v.model;
  if (!m || !m.root || v.isBoss || v.gtCristalT > G.time) return false;
  const D = (dir ? dir.clone() : new V3(0, 0, 1)).setY(0); if (D.lengthSq() < 1e-4) D.set(0, 0, 1); D.normalize();
  const T_ROMPE = opt.t || .55;
  v.gtCristalT = G.time + T_ROMPE; v.vel.set(0, 0, 0); v.ragdoll = 0;
  try { const AC = window.CF_A && CF_A.ACCESORIOS; if (AC && v.acc) for (const it of v.acc.items) if (it.def.caida) AC.soltar(v, it.def.id); } catch (e) { }
  // materiales de cristal
  const cris = new THREE.MeshBasicMaterial({ color: new THREE.Color('#2bd67a'), transparent: true, opacity: .82, toneMapped: false });
  const orig = [];
  m.root.traverse(o => { if (o.isMesh && o.visible && o.material !== OUTLINE_MAT && !o.userData.fx) { orig.push([o, o.material]); o.material = cris; } });
  const restaurar = () => { for (const [o, mt] of orig) o.material = mt; orig.length = 0; v._gtMats = null; };
  v._gtMats = restaurar;
  m.root.updateMatrixWorld(true);
  const c = chestOf(v);
  sphereFlash(c, '#ffffff', 1.2, .14); ringAt(c, GT_COL, 2.0, .3, 'flat');
  try { sfx('an_shing', c, 1); sfx('zap', c, .6); } catch (e) { }
  // grietas que avanzan: chispas blancas sobre el cuerpo
  const pts = [];
  m.root.traverse(o => { if (o.isMesh && orig.find(x => x[0] === o)) { const wp = o.getWorldPosition(new V3()); pts.push(wp); } });
  const pivot = new THREE.Object3D(); let last = G.time;
  addFx(pivot, T_ROMPE, (o, k) => {
    const dt = Math.min(.05, G.time - last); last = G.time;
    cris.color.set('#2bd67a').lerp(new THREE.Color('#d8ffe8'), k * k);
    if (pts.length && Math.random() < dt * 40) { const p = pts[(Math.random() * pts.length) | 0]; emit(p.x + rand(-.25, .25), p.y + rand(-.3, .3), p.z + rand(-.25, .25), rand(-1, 1), rand(-1, 1), rand(-1, 1), '#ffffff', rand(.05, .09), .2, 0, 1); }
  }, () => {
    // estalla
    if (v.model !== m) { restaurar(); return; }
    m.root.updateMatrixWorld(true);
    const puntos = [];
    m.root.traverse(o => { if (o.isMesh && orig.find(x => x[0] === o)) for (let i = 0; i < 3; i++) puntos.push(o.getWorldPosition(new V3()).add(new V3(rand(-.2, .2), rand(-.3, .3), rand(-.2, .2)))); });
    const c2 = chestOf(v);
    gtFragmentos(c2, 64, 7, { puntos: puntos.length ? puntos : null, dir: D, dur: 2.2, escala: 1.3 });
    gtImpacto(c2, 1.1);
    sphereFlash(c2, GT_GLOW, 2.2, .25); ringAt(c2, GT_COL, 3.2, .35, 'flat'); ringAt(new V3(v.pos.x, v.pos.y + .1, v.pos.z), GT_ORO, 2.6, .4, 'flat');
    burst(c2, 30, '#d8ffe8', 8, .12, .4, -.2);
    try { sfx('an_explosion', c2, .8); sfx('an_shing', c2, 1.1); } catch (e) { }
    if (v.alive) restaurar();          // sobrevivió (modo dios): vuelve normal
    else { m.root.visible = false; restaurar(); }
  });
  return true;
}

function gtRematar(f, g, dir, base = 18, opt = {}) {
  if (f.remote || !g || !g.alive || g.isBoss || g.iframes > 0 || g.hp > gtUmbralRemate(g, base)) return false;
  if (g.blocking && !opt.gb) return false;
  if (!g.remote && g.cineLock === f) grabVictimRelease(f, g);   // si lo tenía agarrado, lo suelta (si no, queda bloqueado al reaparecer)
  gtCristalizar(g, dir, opt);
  applyHit(f, g, { dmg: Math.max(25, g.hp * 3), kb: 0, up: 0, ragdoll: 0, guardBreak: true, noRC: true, otg: true, dir, color: GT_COL, hitstop: .1, shake: .5, sound: 'm1_4' });
  g.ragdoll = 0; g.vel.set(0, 0, 0);
  sendActionNet(f, { m: 'gtcris', v: netFighterId(g), dx: r2(dir.x), dz: r2(dir.z) });
  return true;
}
function gtNetCristal(ev) {
  if (!ev || ev.m !== 'gtcris') return;
  const g = fighterByNetId(ev.v);
  if (g) { gtCristalizar(g, new V3(+ev.dx || 0, 0, +ev.dz || 1)); g.ragdoll = 0; }
}

// golpe de ilusión: daño + marca
// remate: si se pasa la base y el rival ya está en rango de remate, este golpe no lo mata (se guarda para el remate)
function gtHitMarca(f, g, o, marca = 1, remate = 0) {
  if (remate && g && g.hp <= gtUmbralRemate(g, remate) + 1) o = Object.assign({}, o, { dmg: .01 });
  const r = applyHit(f, g, o);
  if (r === true) gtMarcar(g, marca);
  return r;
}

// sujeta a una víctima local en un punto (el atacante la mueve); las remotas las mueve su dueño
function gtSujetar(tg, p, yaw) {
  if (!tg || !tg.alive || tg.remote) return;
  tg.pos.copy(p); tg.vel.set(0, 0, 0); tg.onGround = false;
  if (yaw != null) tg.yaw = yaw;
  if (tg.model && tg.model.root) { tg.model.root.position.copy(tg.pos); tg.model.root.rotation.y = tg.yaw; }
}
// saca el tridente a la mano si estaba guardado
function gtSacar(f) { try { if (f.spear && !f.spearOut) setSpear(f, true); if (f.spear) f.spear.visible = true; } catch (e) { } }
// teletransporte con estela de cristal
function gtTeleport(f, p, yaw) {
  try { ghost(f, GT_COL, .5, .3); } catch (e) { }
  const a = chestOf(f);
  burst(a, 12, GT_COL, 4, .1, .35, -.1);
  f.pos.copy(p); f.vel.set(0, 0, 0); if (yaw != null) f.yaw = yaw;
  if (f.model && f.model.root) { f.model.root.position.copy(f.pos); f.model.root.rotation.y = f.yaw; }
  const b = chestOf(f);
  burst(b, 16, GT_GLOW, 5, .1, .35, -.1); sphereFlash(b, GT_COL, .9, .14);
  try { sfx('tp', f.pos, .8); } catch (e) { }
}

/* ---------- Dos armas: Tridente de las Mentiras y Puñal del Engaño ----------
   El arma que no usa queda en el cuerpo: el tridente en la espalda y el puñal en su funda de la cadera.
   Al cambiar, la nueva vuela a la mano y la otra se guarda (con su propio deslizamiento). El M1 cambia según el arma. */
function gtEquipar(f, arma = 'tridente', dur = .14) {
  if (!f || !f.model || !f.spear) return;
  if (!f.arma2) { gtSacar(f); return; }
  const A = f._gtA || (f._gtA = { tridente: f.spear, punal: f.arma2 });
  arma = arma === 'punal' ? 'punal' : 'tridente';
  const actual = f.spear === A.punal ? 'punal' : 'tridente';
  f.m1set = arma === 'punal' ? (f.ch.m1setDaga || null) : null;
  f.m1Pre = arma === 'punal' ? 'daga_' : '';
  f.m1speed = arma === 'punal' ? .82 : null;
  f.gtArma = arma;
  if (actual === arma) { gtSacar(f); return; }
  const viejo = f.spear, nuevo = A[arma], m = f.model;
  // el arma que se va, a su lugar en el cuerpo
  f.spearGlide = null; f._spearPending = null;
  if (viejo.userData.guante) {   // el guante de Gato se queda puesto en el brazo: solo entra el puñal a la mano
    f.spear = nuevo; f.spearOut = false; nuevo.visible = true;
    try { glideSpear(f, true, dur); } catch (e) { setSpear(f, true); }
    const g = m._guante; if (g && viejo.parent !== g) { g.add(viejo); viejo.position.set(0, 0, 0); viejo.quaternion.set(0, 0, 0, 1); } viejo.visible = true;
    try { sfx('draw', f.pos, .8); } catch (e) { }
    return;
  }
  const funda = viejo.userData.funda || m.backHold;
  m.root.updateMatrixWorld(true);
  const wp = viejo.getWorldPosition(new V3()), wq = viejo.getWorldQuaternion(new THREE.Quaternion());
  funda.add(viejo); funda.updateMatrixWorld(true);
  const fromPos = funda.worldToLocal(wp.clone()), fromQuat = funda.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(wq);
  const toPos = new V3(0, 0, viejo.userData.funda ? 0 : -7 * PX), idQ = new THREE.Quaternion();
  viejo.position.copy(fromPos); viejo.quaternion.copy(fromQuat); viejo.visible = true;
  let tt = 0, last = G.time;
  addFx(new THREE.Object3D(), .3, () => {
    if (viejo.parent !== funda) return;
    tt += Math.min(.05, G.time - last); last = G.time;
    const u = clamp(tt / .22, 0, 1), w = 1 - Math.pow(1 - u, 3);
    viejo.position.lerpVectors(fromPos, toPos, w); viejo.quaternion.slerpQuaternions(fromQuat, idQ, w);
  }, () => { if (viejo.parent === funda) { viejo.position.copy(toPos); viejo.quaternion.set(0, 0, 0, 1); } });
  // la nueva, a la mano
  f.spear = nuevo; f.spearOut = false; nuevo.visible = true;
  try { glideSpear(f, true, dur); } catch (e) { setSpear(f, true); }
  const c = chestOf(f);
  burst(c, 8, arma === 'punal' ? '#dfe8f2' : GT_ORO, 4, .08, .25, -.1);
  try { sfx('draw', f.pos, .8); } catch (e) { }
}

// Animación de víctima: los clips *_victima se escribieron en el tiempo de la habilidad, así que basta con avanzar choreTime.
function gtVicT(g, t) { if (g && g.choreTrack && !g.remote) g.choreTime = t; }

/* ===== personajes/gato/Skills/Code/Cadena del Embustero/gtCadena.js ===== */
/* Despertar 3: Cadena del Embustero · personaje: gato · movimiento: gtCadena
   Lanza una cadena mágica dorada, atrapa al rival y lo arrastra hasta él. Le da un golpecito en la frente,
   hace una reverencia burlona... y el rival estalla en energía verde. La cadena no se puede bloquear.
   Remate (vida baja): en vez de estallar, se cristaliza y se rompe en pedazos. */
const _gtEslabon = new THREE.BoxGeometry(1, 1, 1); _gtEslabon.userData.shared = true;
CF.mover('gtCadena', function (f, o) {
  const col = o.color || GT_COL, NL = 22;
  gtSacar(f);
  let tg = null, desde = null, fallo = false, rem = false, punta = null, cad = null;
  const mano = () => front(f, .7, 1.35);
  const soltar = () => { if (tg && !tg.remote && tg.cineLock === f) grabVictimRelease(f, tg); };
  const crearCadena = () => {
    cad = new THREE.InstancedMesh(_gtEslabon, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), NL);
    cad.frustumCulled = false;
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    addFx(cad, 1.3, (m, k) => {
      const a = mano(), b = punta || a;
      const len = a.distanceTo(b), d = b.clone().sub(a);
      const yaw = Math.atan2(d.x, d.z), pitch = -Math.atan2(d.y, Math.hypot(d.x, d.z));
      for (let i = 0; i < NL; i++) {
        const u = (i + .5) / NL, p = a.clone().lerp(b, u);
        p.y += Math.sin(u * Math.PI) * Math.sin(G.time * 30 + i) * .05;
        e.set(pitch, yaw, i % 2 ? Math.PI / 2 : 0, 'YXZ'); q.setFromEuler(e);
        const s = Math.max(.01, len / NL);
        M.compose(p, q, new V3(.12, .2, s * .95)); m.setMatrixAt(i, M);
        c.set(i % 2 ? GT_ORO : '#d4a017'); m.setColorAt(i, c);
      }
      m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
      if (Math.random() < .5) emit(b.x, b.y, b.z, 0, rand(0, .8), 0, Math.random() < .5 ? col : GT_ORO, .08, .3, 0, 1);
    }, () => { const m = cad; m.material.dispose(); m.dispose && m.dispose(); });
  };

  startAction(f, {
    name: 'gtCadena', bbClip: 'a3_cadena', bbStart: 0, dur: 1.7, aim: true, noControl: true, speedMul: 0, armor: true,
    onNet: gtNetCristal,
    steps: [
      { at: .16, fn: () => {
        const F = fwd(f.yaw);
        tg = findTarget(f, o.alcance || 20);
        if (tg) { const d = new V3(tg.pos.x - f.pos.x, 0, tg.pos.z - f.pos.z); if (d.length() > (o.alcance || 20) || d.normalize().dot(F) < .5 || tg.cineLock || tg.isBoss) tg = null; }
        crearCadena();
        try { sfx('zap', f.pos, .8); sfx('swing', f.pos, .6); } catch (e) { }
        if (!tg) {
          fallo = true; const a = mano(), b = a.clone().addScaledVector(F, 14);
          addFx(new THREE.Object3D(), .45, (x, k) => { punta = a.clone().lerp(b, k < .5 ? k * 2 : 2 - k * 2); }, null);
          f.action && (f.action.dur = .62); return;
        }
        desde = tg.pos.clone();
        punta = chestOf(tg);
        gtHitMarca(f, tg, { dmg: o.dmgCadena || 3, kb: 0, up: 0, stun: 1.6, guardBreak: true, color: col, hitstop: .06, shake: .2, noRC: true, dir: F.clone().negate() }, 1, o.remate || 22);
        if (!tg.remote) grabVictimStart(f, tg, 'a3_cadena_victima', 2);
        gtGolpe(punta, false); ringAt(punta, GT_ORO, 1.2, .3, 'face', f.yaw);
      } },
      { at: 1.00, fn: () => {
        if (fallo || !tg || !tg.alive) return;
        // golpecito en la frente
        const hp = chestOf(tg).add(new V3(0, .55, 0));
        sphereFlash(hp, '#ffffff', .5, .1); sphereFlash(hp, col, .9, .25); ringAt(hp, col, .9, .25, 'face', f.yaw);
        try { sfx('tsb_glint', hp, .9); } catch (e) { }
        punta = null;
      } },
      { at: 1.34, fn: () => {
        if (fallo || !tg || !tg.alive) return;
        soltar();
        const F = fwd(f.yaw), c = chestOf(tg);
        if (gtRematar(f, tg, F, o.remate || 22, { gb: true })) { rem = true; return; }
        applyHit(f, tg, { dmg: o.dmg || 12, kb: 16, up: 9, ragdoll: 1.4, guardBreak: true, dir: F, color: col, hitstop: .14, shake: .7, sound: 'boom' });
        gtImpacto(c, 1.1); gtFragmentos(c, 22, 6, { dur: 1.2 });
        sphereFlash(c, col, 2.4, .3); ringAt(c, GT_ORO, 2.6, .35, 'face', f.yaw);
        try { sfx('an_explosion', c, .9); } catch (e) { }
      } },
    ],
    tick: (a, t) => {
      if (fallo || !tg || !tg.alive || t < .16) return;
      // el rival brilla cada vez más antes de estallar
      if (t > 1.0 && t < 1.34 && Math.random() < .6) { const c = chestOf(tg); emit(c.x + rand(-.4, .4), c.y + rand(-.6, .6), c.z + rand(-.4, .4), 0, rand(.5, 1.5), 0, Math.random() < .5 ? col : '#ffffff', rand(.07, .12), .3, 0, 1); }
      if (t < 1.0 && punta) punta = chestOf(tg);
    },
    postPose: (a, t) => {
      if (fallo || !tg || !tg.alive || t < .16 || t >= 1.34 || rem) return;
      gtVicT(tg, t);
      // tira de la cadena: lo arrastra hasta quedar delante
      const k = t < .42 ? 0 : Math.min(1, (t - .42) / .44), e = 1 - Math.pow(1 - k, 3);
      const fin = front(f, 1.35, 0); fin.y = groundAt(fin.x, fin.z, f.pos.y + 1);
      const p = desde.clone().lerp(fin, e); p.y += Math.sin(e * Math.PI) * .8;
      gtSujetar(tg, p, Math.atan2(f.pos.x - tg.pos.x, f.pos.z - tg.pos.z));
    },
    onEnd: soltar,
  });
});

/* ===== personajes/gato/Skills/Code/Caída del Dios/gtCaida.js ===== */
/* Habilidad 4: Caída del Dios · personaje: gato · movimiento: gtCaida
   Gancho al cielo con el tridente, salta tras él, tres tajos girando en el aire y lo clava contra el piso:
   onda de choque verde y cristales que salen del suelo. Remate (vida baja): el golpe al piso lo cristaliza. */
CF.mover('gtCaida', function (f, o) {
  const col = o.color || GT_COL;
  gtEquipar(f, 'tridente');
  let tg = null, F = null, rem = false, y0 = 0, base = null;
  const ALTO = 5.2;
  const altura = (t) => {
    if (t < .22) return 0;
    if (t < .46) { const k = (t - .22) / .24; return ALTO * (1 - (1 - k) * (1 - k)); }
    if (t < 1.08) return ALTO + Math.sin((t - .46) * 5) * .15;
    if (t < 1.20) { const k = (t - 1.08) / .12; return ALTO * (1 - k * k); }
    return 0;
  };
  const soltar = () => { if (tg && !tg.remote && tg.cineLock === f) grabVictimRelease(f, tg); };
  const tajo = (n) => {
    if (!tg || !tg.alive) return;
    const p = chestOf(tg);
    gtHitMarca(f, tg, { dmg: 2.6, kb: 0, up: 0, stun: 1.2, guardBreak: true, dir: F, color: col, hitstop: .05, shake: .2, noRC: true }, n === 3 ? 1 : 0, o.remate || 18);
    gtGolpe(p, false);
    try { arcSlash(f, col, { tilt: n % 2 ? .6 : -.6, r: 2, w: .5, len: 2.4, dur: .18 }); } catch (e) { }
  };

  startAction(f, {
    name: 'gtCaida', bbClip: 'h4_caida', bbStart: 0, dur: 1.6, aim: true, noControl: true, speedMul: 0, armor: true,
    onNet: gtNetCristal,
    start: () => { y0 = groundAt(f.pos.x, f.pos.z, f.pos.y + 1); base = f.pos.clone(); },
    steps: [
      { at: .22, fn: () => {
        F = fwd(f.yaw); const c = front(f, 1.4, 1.1);
        for (const g of enemiesOf(f)) {
          if (!g.alive || g.isBoss || g.iframes > 0 || g.cineLock) continue;
          if (chestOf(g).distanceTo(c) < 2.1 + (g.hitR || 0)) { tg = g; break; }
        }
        try { sfx('swing', f.pos, 1); } catch (e) { }
        if (!tg) { f.action && (f.action.dur = .62); return; }
        if (tg.blocking) { applyHit(f, tg, { dmg: 3, kb: 4, up: 0, color: col, dir: F }); tg = null; f.action && (f.action.dur = .62); return; }
        if (!tg.remote) grabVictimStart(f, tg, 'h4_caida_victima', 2);
        gtHitMarca(f, tg, { dmg: o.dmgGancho || 4, kb: 0, up: tg.remote ? 14 : 0, stun: 1.6, guardBreak: true, dir: F, color: col, hitstop: .08, shake: .35, noRC: true }, 0, o.remate || 18);
        gtImpacto(chestOf(tg), .7);
      } },
      { at: .52, fn: () => tajo(1) },
      { at: .76, fn: () => tajo(2) },
      { at: .96, fn: () => tajo(3) },
      { at: 1.20, fn: () => {
        if (!tg) return;
        const p = new V3(f.pos.x + F.x * 1.3, y0, f.pos.z + F.z * 1.3);
        gtImpacto(new V3(p.x, p.y + 1, p.z), 1.1);
        ringAt(new V3(p.x, p.y + .1, p.z), col, 4.2, .45, 'flat'); ringAt(new V3(p.x, p.y + .1, p.z), GT_ORO, 2.6, .35, 'flat');
        gtFragmentos(new V3(p.x, p.y + .1, p.z), 26, 7, { dur: 1.3 });
        try { crackDecal(p, 3.2); } catch (e) { }
        try { sfx('heavy', p, 1); sfx('an_explosion', p, .6); } catch (e) { }
        if (involvesPlayerNear(f)) G.shake = Math.max(G.shake || 0, .55);
        if (tg && tg.alive) {
          soltar();
          gtSujetar(tg, new V3(p.x, y0, p.z), null);   // lo clava contra el piso
          if (!gtRematar(f, tg, F, o.remate || 18, { gb: true, pie: false }))
            applyHit(f, tg, { dmg: o.dmg || 8, kb: 6, up: 3, ragdoll: 1.4, guardBreak: true, dir: F, color: col, hitstop: .12, shake: .7, sound: 'heavy' });
        }
        // los que estén cerca del impacto
        for (const g of enemiesOf(f)) if (g !== tg && g.alive && Math.hypot(g.pos.x - p.x, g.pos.z - p.z) < 3.6)
          gtHitMarca(f, g, { dmg: 5, kb: 10, up: 6, ragdoll: .8, color: col, dir: new V3(g.pos.x - p.x, 0, g.pos.z - p.z).normalize() });
      } },
    ],
    tick: (a, t, dt) => {
      if (!tg || f.remote) return;
      if (t >= .22 && t < 1.24) {
        f.pos.y = y0 + altura(t); f.vel.set(0, 32 * G.rules.grav * dt, 0); f.onGround = false;
      }
    },
    postPose: (a, t) => {
      if (!tg || !tg.alive || t < .22 || t >= 1.2 || rem) return;
      gtVicT(tg, t);
      const h = altura(t) + (t < 1.08 ? .45 : 0);
      gtSujetar(tg, new V3(f.pos.x + F.x * 1.35, y0 + h, f.pos.z + F.z * 1.35), Math.atan2(-F.x, -F.z));
    },
    onEnd: soltar,
  });
});

/* ===== personajes/gato/Skills/Code/Ejército de Ilusiones/gtEjercito.js ===== */
/* Despertar 2: Ejército de Ilusiones · personaje: gato · movimiento: gtEjercito
   Abre los brazos y salen seis copias de cristal con tridente. Cada una persigue a un rival distinto, lo apuñala
   y se rompe en cristales (deja Marca del Engaño). Remate (vida baja): la estocada de la copia lo cristaliza. */
CF.mover('gtEjercito', function (f, o) {
  const col = o.color || GT_COL, N = o.n || 6;
  gtSacar(f);
  startAction(f, {
    name: 'gtEjercito', bbClip: 'a2_ejercito', bbStart: 0, dur: 1.05, aim: true, noControl: true, speedMul: 0, armor: true,
    onNet: gtNetCristal,
    steps: [{ at: .32, fn: () => {
      const rivales = enemiesOf(f).filter(g => g.alive && dist2d(f, g) < (o.alcance || 26)).sort((a, b) => dist2d(f, a) - dist2d(f, b));
      ringAt(new V3(f.pos.x, f.pos.y + .1, f.pos.z), col, 3.2, .45, 'flat');
      burst(chestOf(f), 30, GT_GLOW, 8, .12, .4, -.1);
      try { sfx('tp', f.pos, 1); sfx('an_shing', f.pos, .6); } catch (e) { }
      if (involvesPlayerNear(f)) G.shake = Math.max(G.shake || 0, .3);
      for (let i = 0; i < N; i++) {
        const an = f.yaw + (i - (N - 1) / 2) * .55, p = new V3(f.pos.x + Math.sin(an) * 2.4, f.pos.y, f.pos.z + Math.cos(an) * 2.4);
        p.y = groundAt(p.x, p.z, f.pos.y + 1);
        const obj = rivales.length ? rivales[i % rivales.length] : null;
        let dir = fwd(an), viva = 0;
        gtIlusion(f, p, an, o.vida || 2.6, {
          op: .62, romperAlFinal: true,
          tick: (h, k, dt) => {
            if (!h.vivo) return;
            viva += dt;
            if (viva < .12) return;
            const tgt = obj && obj.alive ? obj : null;
            if (tgt) { const dx = tgt.pos.x - h.pos.x, dz = tgt.pos.z - h.pos.z, d = Math.hypot(dx, dz) || 1; dir.set(dx / d, 0, dz / d);
              if (d < 1.4) {
                if (!f.remote) {
                  if (!gtRematar(f, tgt, dir, o.remate || 16, { gb: true }))
                    gtHitMarca(f, tgt, { dmg: o.dmg || 5.5, kb: 8, up: 6, ragdoll: .7, guardBreak: true, dir: dir.clone(), color: col, hitstop: .06, shake: .3 });
                }
                gtGolpe(chestOf(tgt), true); h.romper(6); return;
              } }
            const sp = o.velocidad || 15;
            h.pos.x += dir.x * sp * dt; h.pos.z += dir.z * sp * dt; h.pos.y = groundAt(h.pos.x, h.pos.z, h.pos.y + 1);
            h.obj.rotation.y = Math.atan2(dir.x, dir.z);
          },
        });
      }
    } }],
  });
});

/* ===== personajes/gato/Skills/Code/Expansión de Dominio/gtDominio.js ===== */
/* Despertar 4: Expansión de Dominio · Estudio del Animador · personaje: gato · movimiento: gtDominio
   Junta las manos en un sello, alza el Guante del Baneo y una cúpula negra se cierra alrededor de todos los cercanos.
   Por dentro ya no se ve la ciudad: es el estudio de un animador (hoja cuadriculada, línea de tiempo, fotogramas
   flotando). Ataques que siempre buscan a un rival: el cabezal de la línea de tiempo barre la cúpula y congela al que
   toca, un cursor gigante lo cliquea y lo arrastra, y un lápiz traza líneas que explotan. Nadie sale ni entra.
   Pasado un rato la cúpula se agrieta y estalla en cristales. Los que están afuera ven la cúpula desde la ciudad,
   del mismo tamaño que el mundo de adentro. Tiempos de la animación a4_dominio: T_SELLO, T_ALZA, T_CIERRA, DUR. */
const GTD = { R: 17, T_SELLO: .3, T_ALZA: .95, T_IRIS: 1.28, T_CIERRA: 1.6, DUR: 2.2, DENTRO: 7.2, GRIETA: .75 };
let _gtdTx = null;
function gtdTexturas() {
  if (_gtdTx) return _gtdTx;
  const lienzo = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const monito = (g, x, y, s, col, pose = 0) => {   // muñeco de palitos (la animación de prueba de todo animador)
    g.strokeStyle = col; g.lineWidth = Math.max(2, s * .09); g.lineCap = 'round';
    g.beginPath(); g.arc(x, y - s * .75, s * .16, 0, Math.PI * 2); g.stroke();
    const a = pose * .6;
    g.beginPath(); g.moveTo(x, y - s * .58); g.lineTo(x, y - s * .15);
    g.moveTo(x, y - s * .5); g.lineTo(x - s * .3, y - s * (.3 + a * .4)); g.moveTo(x, y - s * .5); g.lineTo(x + s * .3, y - s * (.45 - a * .3));
    g.moveTo(x, y - s * .15); g.lineTo(x - s * .22, y + s * .15 * (1 - a * .3)); g.moveTo(x, y - s * .15); g.lineTo(x + s * .25, y + s * .15); g.stroke();
  };
  // piso: hoja de animación cuadriculada con margen rojo, cruz de registro y bocetos a lápiz
  // píxeles duros: nada de suavizado, como una textura de Minecraft
  const pix = (w, h, fn) => { const t = lienzo(w, h, fn); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; };
  // rostro de Steve de 8x8 (se dibuja en el cielo y en los fotogramas)
  const steve = (g, x, y, k) => {
    const M = ['00000000', '11111111', '11111111', '12211221', '12341432', '11555511', '11566511', '11111111'];
    const C = { 1: '#4a2e1a', 2: '#ffffff', 3: '#5b4aa8', 4: '#e0a878', 5: '#b8805a', 6: '#8a4a3a' };
    M.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '0') { g.fillStyle = C[c]; g.fillRect(x + i * k, y + j * k, k, k); } }));
  };
  // piso: baldosas de piedra y pasto de 16x16 con ejes de Blockbench, tal como se ve el visor 3D
  const piso = pix(256, 256, (g, w, h) => {
    const B = 16;
    for (let by = 0; by < h / B; by++) for (let bx = 0; bx < w / B; bx++) {
      const base = (bx + by) % 2 ? ['#7a7f87', '#8a9098', '#6a6f77'] : ['#5f9a4a', '#6fb057', '#4f8a3b'];
      for (let y = 0; y < B; y += 2) for (let x = 0; x < B; x += 2) { g.fillStyle = base[(x * 7 + y * 13 + bx * 5 + by * 3) % 3]; g.fillRect(bx * B + x, by * B + y, 2, 2); }
      g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(bx * B, by * B, B, 1); g.fillRect(bx * B, by * B, 1, B);
    }
    g.fillStyle = '#e03c3c'; g.fillRect(0, h / 2 - 2, w, 4); g.fillStyle = '#3c6be0'; g.fillRect(w / 2 - 2, 0, 4, h);
  });
  // cielo: degradado por bandas (sin suavizar), nubes de bloques, tira de película con Steve y línea de tiempo
  const dentro = pix(512, 256, (g, w, h) => {
    const H2 = h / 2, cz = [14, 16, 48], cm = [70, 52, 150], ch = [255, 132, 88];   // cénit, medio y horizonte
    for (let y = 0; y < h; y += 2) {
      const k = Math.min(1, y / H2), c = k < .62 ? cz.map((v, i) => v + (cm[i] - v) * (k / .62)) : cm.map((v, i) => v + (ch[i] - v) * ((k - .62) / .38));
      for (let x = 0; x < w; x += 2) { const d = ((x + y) >> 1) % 2 ? 5 : -5, o = y > H2 ? .35 : 1; g.fillStyle = `rgb(${(c[0] + d) * o | 0},${(c[1] + d) * o | 0},${(c[2] + d) * o | 0})`; g.fillRect(x, y, 2, 2); }
    }
    for (let i = 0; i < 110; i++) { const y = (i * 41) % (H2 * .55); g.fillStyle = i % 4 ? 'rgba(255,255,255,' + (1 - y / (H2 * .55)) + ')' : '#ffd54f'; g.fillRect((i * 97) % w, y, i % 7 ? 1 : 2, i % 7 ? 1 : 2); }
    const sol = (x, y, s, c1, c2) => { g.fillStyle = c2; g.fillRect(x - s, y - s, s * 2, s * 2); g.fillStyle = c1; g.fillRect(x - s * .6, y - s * .6, s * 1.2, s * 1.2); };
    sol(w * .22, H2 * .86, 16, '#fff6c0', 'rgba(255,214,90,.55)'); sol(w * .72, H2 * .3, 10, '#e8ecf4', 'rgba(200,210,255,.25)');
    g.fillStyle = '#b8c0d4'; g.fillRect(w * .72 - 3, H2 * .3 - 2, 3, 3); g.fillRect(w * .72 + 2, H2 * .3 + 2, 2, 2);
    g.fillStyle = 'rgba(255,255,255,.75)';   // nubes de bloques
    for (let i = 0; i < 12; i++) { const x = (i * 83) % w, y = H2 * (.5 + (i % 4) * .08); g.fillRect(x, y, 30, 5); g.fillRect(x + 6, y - 4, 18, 4); }
    const y0 = H2 * .64, y1 = H2 * .76;   // tira de película fina sobre el horizonte
    g.fillStyle = '#05060c'; g.fillRect(0, y0, w, y1 - y0);
    g.fillStyle = '#e8e4d8'; for (let x = 3; x < w; x += 8) { g.fillRect(x, y0 + 1, 4, 2); g.fillRect(x, y1 - 3, 4, 2); }
    for (let i = 0; i < 24; i++) { const x = i * w / 24 + 2, fw = w / 24 - 4; g.fillStyle = ['#6fb0ff', '#9ad06a', '#ffcf70', '#c89aff'][i % 4]; g.fillRect(x, y0 + 4, fw, y1 - y0 - 8); steve(g, x + fw / 2 - 4, y0 + 4, 1); }
    g.fillStyle = '#3a2a5a'; for (let x = 0; x < w; x += 4) g.fillRect(x, H2 - 2 - ((x * 7) % 5), 4, 6);   // sierra lejana
  });
  // bloque de pasto (lado) para el anillo de bloques
  const bloque = pix(16, 16, (g) => {
    const tierra = ['#7a5534', '#8b6440', '#5f4128', '#966c45'], pasto = ['#5fa043', '#6fb34f', '#4e8a36'];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const r = (x * 7 + y * 13 + x * y) % 4; g.fillStyle = y < 3 || (y < 5 && (x * 5 + y) % 3 === 0) ? pasto[r % 3] : tierra[r]; g.fillRect(x, y, 1, 1); }
  });
  // afuera: cúpula negra con red verde y ecuador dorado
  const fuera = lienzo(1024, 512, (g, w, h) => {
    g.fillStyle = '#05070d'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(61,220,132,.55)'; g.lineWidth = 2;
    for (let x = 0; x <= w; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.fillStyle = 'rgba(143,255,192,.85)'; for (let i = 0; i < 90; i++) g.fillRect((i * 97) % w, (i * 53) % (h / 2), 4, 4);
    g.fillStyle = '#ffd54f'; g.fillRect(0, h / 2 - 6, w, 12);
    g.font = '900 30px monospace'; g.fillStyle = 'rgba(255,213,79,.8)'; for (let x = 20; x < w; x += 256) g.fillText('◆ REC ◆', x, h / 2 - 16);
  });
  // grietas blancas (se encienden antes de romperse)
  const grietas = lienzo(2048, 1024, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.lineCap = 'round';
    let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const rama = (x, y, an, len, gros) => {
      if (len < 12 || gros < .6) return;
      const x2 = x + Math.cos(an) * len, y2 = y + Math.sin(an) * len;
      g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = gros; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
      rama(x2, y2, an + (rnd() - .5) * .9, len * (.7 + rnd() * .2), gros * .82);
      if (rnd() < .45) rama(x2, y2, an + (rnd() < .5 ? 1 : -1) * (.6 + rnd() * .6), len * .55, gros * .6);
    };
    for (let i = 0; i < 26; i++) { const x = rnd() * w, y = h * (.05 + rnd() * .5); for (let k = 0; k < 5; k++) rama(x, y, k / 5 * Math.PI * 2 + rnd(), 60 + rnd() * 70, 7); }
  });
  // cara de cubo con rostro de Steve (cubo de fotograma clave que flota adentro)
  const cuadro = pix(16, 16, (g) => { steve(g, 4, 4, 1); g.fillStyle = '#ffd54f'; g.fillRect(0, 0, 16, 1); g.fillRect(0, 15, 16, 1); g.fillRect(0, 0, 1, 16); g.fillRect(15, 0, 1, 16); });
  // tira de la línea de tiempo que rodea la pared
  const tira = lienzo(2048, 64, (g, w, h) => {
    g.fillStyle = 'rgba(8,10,20,.85)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, h); g.lineTo(x, h - (x % 128 ? 14 : 34)); g.stroke(); }
    g.fillStyle = '#ffd54f'; for (let x = 64; x < w; x += 256) { g.save(); g.translate(x, h / 2 - 4); g.rotate(Math.PI / 4); g.fillRect(-10, -10, 20, 20); g.restore(); }
  });
  tira.wrapS = THREE.RepeatWrapping; tira.repeat.set(3, 1);
  piso.wrapS = piso.wrapT = THREE.RepeatWrapping; piso.repeat.set(2, 2);
  dentro.wrapS = THREE.RepeatWrapping;
  return (_gtdTx = { piso, dentro, fuera, grietas, cuadro, tira, bloque });
}
const _gtdEsfera = new THREE.SphereGeometry(1, 72, 36); _gtdEsfera.userData.shared = true;
const _gtdDisco = new THREE.CircleGeometry(1, 72); _gtdDisco.userData.shared = true;
const _gtdCaja = new THREE.BoxGeometry(1, 1, 1); _gtdCaja.userData.shared = true;
const _gtdCursor = (() => {
  const s = new THREE.Shape(); [[0, 0], [0, 1.6], [.42, 1.22], [.7, 1.85], [.92, 1.75], [.64, 1.13], [1.15, 1.13]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: .16, bevelEnabled: false }); g.translate(0, 0, -.08); g.userData.shared = true; return g;
})();

// pantalla: títulos y transiciones (solo en la pantalla de quien lo vive)
function gtdCss() {
  if (document.getElementById('gtd-css')) return;
  const st = document.createElement('style'); st.id = 'gtd-css';
  st.textContent = `
.gtd-tit{position:fixed;left:0;right:0;top:28%;z-index:60;pointer-events:none;text-align:center;font-family:var(--body,system-ui);color:#fff;animation:gtdTit 1.6s cubic-bezier(.2,.8,.2,1) both}
.gtd-tit small{display:inline-block;padding:4px 18px;background:#3ddc84;color:#06140c;font:900 14px var(--body,system-ui);letter-spacing:.5em;transform:skewX(-12deg);box-shadow:3px 3px 0 #000}
.gtd-tit b{display:block;margin-top:10px;font:900 italic clamp(38px,7vw,92px)/1 var(--display,var(--body,system-ui));letter-spacing:.04em;text-shadow:4px 4px 0 #0b3d22,8px 8px 0 #000,0 0 34px #3ddc84}
.gtd-tit em{position:absolute;left:0;right:0;top:50%;z-index:-1;transform:translateY(-50%);font:900 normal clamp(70px,14vw,190px)/1 serif;letter-spacing:.18em;color:rgba(61,220,132,.13);-webkit-text-stroke:2px rgba(143,255,192,.45);animation:gtdKanji 1.6s ease-out both}
@keyframes gtdKanji{from{transform:translateY(-50%) scale(1.5);opacity:0;filter:blur(8px)}30%{opacity:1;filter:none}to{transform:translateY(-50%) scale(1.04)}}
.gtd-tit i{display:block;width:min(560px,70vw);height:6px;margin:12px auto 0;background:linear-gradient(90deg,transparent,#ffd54f,transparent);font-style:normal;animation:gtdRaya .9s .2s both}
@keyframes gtdTit{0%{opacity:0;transform:translateX(-60px) skewX(-8deg)}14%{opacity:1;transform:none}82%{opacity:1;transform:translateX(10px)}100%{opacity:0;transform:translateX(70px);filter:blur(6px)}}
@keyframes gtdRaya{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.gtd-iris{position:fixed;left:50%;top:50%;z-index:59;pointer-events:none;transform:translate(-50%,-50%) rotate(45deg);box-shadow:0 0 0 220vmax #000,inset 0 0 0 6px #3ddc84,inset 0 0 0 12px #0b3d22;animation:gtdCierra .36s steps(9) both}
.gtd-iris.abre{animation:gtdAbre .7s steps(12) both}
@keyframes gtdCierra{from{width:260vmax;height:260vmax}to{width:0;height:0}}
@keyframes gtdAbre{from{width:0;height:0}70%{opacity:1}to{width:260vmax;height:260vmax;opacity:0}}
.gtd-marco{position:fixed;inset:0;z-index:30;pointer-events:none;animation:gtdIn .5s both;box-shadow:inset 0 0 120px rgba(10,15,40,.7)}
.gtd-marco::before,.gtd-marco::after{content:"";position:absolute;top:0;bottom:0;width:24px;background:#000 repeating-linear-gradient(transparent 0 12px,#e8e4d8 12px 24px,transparent 24px 36px) center/10px 36px repeat-y;opacity:.8}
.gtd-marco::before{left:0}.gtd-marco::after{right:0}
.gtd-marco span{position:absolute;left:50%;top:14px;transform:translateX(-50%);padding:3px 12px;background:rgba(0,0,0,.6);font:800 13px monospace;color:#ff5a5a;letter-spacing:.12em}
.gtd-marco span::before{content:"● ";animation:gtdRec 1s steps(2) infinite}
@keyframes gtdRec{50%{opacity:0}}@keyframes gtdIn{from{opacity:0}}
.gtd-flash{position:fixed;inset:0;z-index:61;pointer-events:none;background:#fff;animation:gtdFlash .7s ease-out both}
@keyframes gtdFlash{from{opacity:.95}to{opacity:0}}`;
  document.head.appendChild(st);
}
function gtdPantalla(cls, html, ms) {
  gtdCss(); const d = document.createElement('div'); d.className = cls; if (html) d.innerHTML = html; document.body.appendChild(d);
  if (ms) setTimeout(() => d.remove(), ms); return d;
}

CF.mover('gtDominio', function (f, o) {
  if (window.CF_BETA && !CF_BETA.on && MOVES.gtYggdrasil) return MOVES.gtYggdrasil(f, o);   // novedad de la vista privada
  const col = o.color || GT_COL, R = o.radio || GTD.R, DENTRO = o.dura || GTD.DENTRO;
  const { T_SELLO, T_ALZA, T_IRIS, T_CIERRA, DUR, GRIETA } = GTD;
  gtSacar(f);
  const local = !!f.isPlayer, yo = () => G.player;
  const C = new V3(f.pos.x, groundAt(f.pos.x, f.pos.z, f.pos.y + 1), f.pos.z);
  const TX = gtdTexturas();
  const dentroDe = q => q && q.alive && Math.hypot(q.pos.x - C.x, q.pos.z - C.z) < R - .4;
  const cercaMio = (r) => { const me = yo(); return !!(me && Math.hypot(me.pos.x - C.x, me.pos.z - C.z) < r); };

  // ---------- la cúpula (afuera negra con red, adentro el estudio) ----------
  const dom = new THREE.Group(); dom.position.copy(C);
  // afuera: obsidiana en bloques que se arma de abajo hacia arriba, borde que brilla y un escaneo verde que sube
  const mFuera = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uProg: { value: 0 }, uCol: { value: new THREE.Color(col) }, uOro: { value: new THREE.Color(GT_ORO) } },
    vertexShader: 'varying vec2 vUv; varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uT, uProg; uniform vec3 uCol, uOro; varying vec2 vUv; varying vec3 vP; varying vec3 vN; varying vec3 vV;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        vec2 g = vec2(vUv.x * 96., vUv.y * 48.), c = floor(g), f = fract(g); float r = h(c), rp = h(c * 8. + floor(f * 8.));
        float lv = clamp(vP.y, 0., 1.), umbral = uProg * 1.2 - r * .12;
        if (lv > umbral) discard;
        float borde = smoothstep(.09, 0., umbral - lv);
        vec3 col = mix(vec3(.018, .010, .04), vec3(.075, .04, .13), rp * .7 + r * .3);
        if (rp > .93) col = vec3(.28, .12, .46);                                   // motas moradas de obsidiana
        float junta = step(.93, max(f.x, f.y)); col *= 1. - junta * .55;
        col += uCol * step(.962, r) * (.45 + .55 * sin(uT * 3. + r * 40.)) * (1. - junta);   // bloques que laten
        col += uCol * exp(-abs(lv - fract(uT * .32)) * 26.) * .55;                // escaneo que sube
        if (vP.y < .045) col = mix(uOro * .55, uOro, rp);                          // zócalo dorado
        float fr = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.6); col += uCol * fr * .9;
        col += (uCol * 1.6 + .4) * borde;
        gl_FragColor = vec4(col, 1.);
      }`,
    side: THREE.FrontSide, fog: false, toneMapped: false,
  });
  const mDentro = new THREE.MeshBasicMaterial({ map: TX.dentro, side: THREE.BackSide, fog: false });
  const mGrieta = new THREE.MeshBasicMaterial({ map: TX.grietas, side: THREE.DoubleSide, fog: false, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  const mBorde = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, fog: false, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  const casco = new THREE.Group(); dom.add(casco);
  const sFuera = new THREE.Mesh(_gtdEsfera, mFuera), sDentro = new THREE.Mesh(_gtdEsfera, mDentro), sGrieta = new THREE.Mesh(_gtdEsfera, mGrieta), sBorde = new THREE.Mesh(_gtdEsfera, mBorde);
  sGrieta.scale.setScalar(1.004); sBorde.scale.setScalar(1.015);
  casco.add(sFuera, sDentro, sGrieta, sBorde);
  // el mundo de adentro (solo se ve desde dentro: la cúpula lo tapa)
  const mundo = new THREE.Group(); mundo.visible = false; dom.add(mundo);
  const mPiso = new THREE.MeshBasicMaterial({ map: TX.piso, fog: false });
  const piso = new THREE.Mesh(_gtdDisco, mPiso); piso.rotation.x = -Math.PI / 2; piso.position.y = .045; piso.scale.setScalar(R - .05); mundo.add(piso);
  const mTira = new THREE.MeshBasicMaterial({ map: TX.tira, side: THREE.BackSide, fog: false, transparent: true, toneMapped: false });
  const tira = new THREE.Mesh(new THREE.CylinderGeometry(R * .93, R * .93, 1.1, 96, 1, true), mTira); tira.position.y = 5.2; mundo.add(tira);
  const mCuadro = new THREE.MeshLambertMaterial({ map: TX.cuadro, emissive: '#ffffff', emissiveMap: TX.cuadro, emissiveIntensity: .55, fog: false });
  const geoCuadro = new THREE.BoxGeometry(2.4, 2.4, 2.4), cuadros = [];
  for (let i = 0; i < 9; i++) { const q = new THREE.Mesh(geoCuadro, mCuadro); q.userData.a = i / 9 * TAU; q.userData.r = R * (.55 + (i % 3) * .1); q.userData.y = 4 + (i % 4) * 1.6; q.add(new THREE.LineSegments(new THREE.EdgesGeometry(geoCuadro), new THREE.LineBasicMaterial({ color: '#ffd54f', fog: false }))); mundo.add(q); cuadros.push(q); }
  // muñecos de bloques (cuerpo de Minecraft: cabeza, torso, 2 brazos, 2 piernas) que bailan un ciclo, con su copia fantasma (papel cebolla)
  const lam = (c, e = .45) => new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: e, fog: false });
  const matM = { piel: lam('#e0a878'), pelo: lam('#4a2e1a'), ropa: lam('#2fb0b0'), pant: lam('#3a4fb0'), ojo: lam('#ffffff', .9) };
  const matFan = new THREE.MeshBasicMaterial({ color: '#ff5a5a', transparent: true, opacity: .28, fog: false, depthWrite: false });
  const muñecos = [];
  const hacerMuñeco = (fantasma) => {
    const g = new THREE.Group(), pieza = (w, h, d, m, x, y, z, piv) => { const p = new THREE.Group(); p.position.set(x, y, z); const me = new THREE.Mesh(_gtdCaja, fantasma ? matFan : m); me.scale.set(w, h, d); me.position.y = piv ? -h / 2 : 0; p.add(me); g.add(p); return p; };
    const torso = pieza(.8, 1.2, .4, matM.ropa, 0, 1.8, 0), cabeza = pieza(.8, .8, .8, matM.piel, 0, 2.8, 0);
    const pelo = new THREE.Mesh(_gtdCaja, fantasma ? matFan : matM.pelo); pelo.scale.set(.86, .3, .86); pelo.position.set(0, .3, 0); cabeza.add(pelo);
    const ojoI = new THREE.Mesh(_gtdCaja, fantasma ? matFan : matM.ojo), ojoD = ojoI.clone(); ojoI.scale.set(.18, .12, .05); ojoI.position.set(-.2, .05, .41); ojoD.scale.copy(ojoI.scale); ojoD.position.set(.2, .05, .41); cabeza.add(ojoI, ojoD);
    const bi = pieza(.4, 1.2, .4, matM.piel, -.6, 2.4, 0, true), bd = pieza(.4, 1.2, .4, matM.piel, .6, 2.4, 0, true), pi = pieza(.4, 1.2, .4, matM.pant, -.2, 1.2, 0, true), pd = pieza(.4, 1.2, .4, matM.pant, .2, 1.2, 0, true);
    g.userData = { bi, bd, pi, pd, cabeza, torso };
    return g;
  };
  for (let i = 0; i < 8; i++) {
    const m = hacerMuñeco(false), f2 = hacerMuñeco(true), grp = new THREE.Group(); grp.add(m, f2);
    const an = i / 8 * TAU + .2, r = R * .78; grp.position.set(Math.cos(an) * r, 0, Math.sin(an) * r); grp.rotation.y = -an - Math.PI / 2; grp.scale.setScalar(2.2);
    grp.userData = { m, f2, fase: i * .8 }; mundo.add(grp); muñecos.push(grp);
  }
  // anillo de bloques de pasto contra la pared (como el borde de un mundo de Minecraft) y nubes de cubos
  const mBloque = new THREE.MeshLambertMaterial({ map: TX.bloque, emissive: '#ffffff', emissiveMap: TX.bloque, emissiveIntensity: .5, fog: false });
  const celdas = [];
  [[R - 1.3, 1, 3], [R - 2.4, 0, 2]].forEach(([rr, hmin, hvar]) => {
    const n = Math.floor(TAU * rr);
    for (let i = 0; i < n; i++) { const an = i / n * TAU, k = Math.abs(Math.sin(i * 12.9898 + rr * 78.2) * 43758.5) % 1, alto = hmin + Math.floor(k * (hvar + 1)); for (let j = 0; j < alto; j++) celdas.push([an, rr, j]); }
  });
  const bloques = new THREE.InstancedMesh(_gtdCaja, mBloque, Math.max(1, celdas.length));
  { const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s1 = new V3(1, 1, 1), p = new V3();
    celdas.forEach(([an, rr, j], i) => { q.setFromEuler(e.set(0, -an, 0)); p.set(Math.cos(an) * rr, .5 + j, Math.sin(an) * rr); bloques.setMatrixAt(i, m4.compose(p, q, s1)); }); }
  mundo.add(bloques);
  const mNube = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: .6, transparent: true, opacity: .82, fog: false, depthWrite: false });
  const nubes = new THREE.Group(); nubes.position.y = 10.5; mundo.add(nubes);
  for (let i = 0; i < 7; i++) { const an = i / 7 * TAU, r = 5 + (i % 3) * 2; for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(_gtdCaja, mNube); b.scale.set(3 - k * .7, .7, 2 - k * .4); b.position.set(Math.cos(an) * r + k * .9, (i % 2) * .8 + (k === 1 ? .5 : 0), Math.sin(an) * r + k * .4); nubes.add(b); } }
  const posar = (g, t) => {   // un ciclo de baile: brazos arriba y abajo, piernas alternas, cabeza que asiente
    const u = g.userData, s = Math.sin(t * 3), c = Math.cos(t * 3);
    u.bi.rotation.x = s * 1.1; u.bd.rotation.x = -s * 1.1; u.bi.rotation.z = .2 + Math.max(0, c) * .9; u.bd.rotation.z = -.2 - Math.max(0, -c) * .9;
    u.pi.rotation.x = -s * .7; u.pd.rotation.x = s * .7; u.cabeza.rotation.x = c * .15; g.position.y = Math.abs(s) * .06;
  };
  // gizmo de ejes de Blockbench en el centro: rojo X, verde Y, azul Z con puntas de cubo
  const gizmo = new THREE.Group(); gizmo.position.y = .2; mundo.add(gizmo);
  [['#ff4040', [1, 0, 0]], ['#40e060', [0, 1, 0]], ['#4080ff', [0, 0, 1]]].forEach(([c, d]) => {
    const mt = new THREE.MeshBasicMaterial({ color: c, fog: false, toneMapped: false });
    const eje = new THREE.Mesh(_gtdCaja, mt), tip = new THREE.Mesh(_gtdCaja, mt);
    eje.scale.set(d[0] ? 3 : .18, d[1] ? 3 : .18, d[2] ? 3 : .18); eje.position.set(d[0] * 1.5, d[1] * 1.5, d[2] * 1.5);
    tip.scale.setScalar(.55); tip.position.set(d[0] * 3.1, d[1] * 3.1, d[2] * 3.1); gizmo.add(eje, tip);
  });
  // cabezal de la línea de tiempo: barre la cúpula como un radar
  const mCab = new THREE.MeshBasicMaterial({ color: '#ff3b3b', transparent: true, opacity: .32, side: THREE.DoubleSide, fog: false, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  const mCabL = new THREE.MeshBasicMaterial({ color: '#ff5a5a', fog: false, toneMapped: false });
  const cabezal = new THREE.Group(); mundo.add(cabezal);
  const hoja = new THREE.Mesh(new THREE.PlaneGeometry(R - .6, 7), mCab); hoja.position.set((R - .6) / 2, 3.5, 0); cabezal.add(hoja);
  const barra = new THREE.Mesh(_gtdCaja, mCabL); barra.scale.set(.18, 8.5, .18); barra.position.set(R - .9, 4.25, 0); cabezal.add(barra);
  const linea = new THREE.Mesh(_gtdCaja, mCabL); linea.scale.set(R - .6, .05, .14); linea.position.set((R - .6) / 2, .08, 0); cabezal.add(linea);
  const punta = new THREE.Mesh(new THREE.ConeGeometry(.55, .9, 4), mCabL); punta.rotation.z = Math.PI; punta.position.set(R - .9, 8.9, 0); cabezal.add(punta);
  scene.add(dom); casco.scale.setScalar(.01); casco.visible = false;

  // ---------- ataques de adentro ----------
  const golpes = [];
  const victimas = () => enemiesOf(f).filter(g => dentroDe(g) && !g.isBoss);
  const elegir = () => { const v = victimas(); return v.length ? v[(Math.random() * v.length) | 0] : null; };
  const pegar = (g, h) => { if (!f.remote && g && g.alive) return gtHitMarca(f, g, Object.assign({ color: col, noRC: true }, h), 1, o.remate || 24); return false; };
  const enDomCoord = (x, z) => { const dx = x - C.x, dz = z - C.z, d = Math.hypot(dx, dz), m = R - 1.6; return d > m ? new V3(C.x + dx / d * m, C.y, C.z + dz / d * m) : new V3(x, C.y, z); };

  // cursor gigante: baja, hace clic y arrastra al rival hacia el centro
  const cursor = () => {
    const g = elegir(); if (!g) return;
    const grp = new THREE.Group(), mB = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, side: THREE.DoubleSide }), mN = new THREE.MeshBasicMaterial({ color: '#0b0b10', fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 6, polygonOffsetUnits: 6 });
    const a = new THREE.Mesh(_gtdCursor, mB), b = new THREE.Mesh(_gtdCursor, mN); b.scale.set(1.16, 1.12, .7); b.position.set(-.08, -.11, 0); a.renderOrder = 2; grp.add(b, a);
    grp.rotation.set(0, Math.atan2(C.x - g.pos.x, C.z - g.pos.z) + Math.PI, -.42);
    const destino = new V3(C.x, C.y, C.z).lerp(g.pos, .2);
    let t = 0, last = G.time, pegado = false;
    golpes.push(grp);
    addFx(grp, 1.6, () => {
      const dt = Math.min(.05, G.time - last); last = G.time; t += dt;
      const p = g.pos;
      if (t < .45) { const k = 1 - Math.pow(1 - t / .45, 3); grp.position.set(p.x, p.y + 2.4 + (1 - k) * 9, p.z); grp.scale.setScalar(2.4 * Math.max(.05, k)); }
      else if (t < .6) { grp.position.set(p.x, p.y + 2.4, p.z); grp.scale.setScalar(2.4 * (1 - Math.sin((t - .45) / .15 * Math.PI) * .18)); }
      else if (t < 1.2) {
        if (!pegado) {
          pegado = true; const c = chestOf(g);
          ringAt(new V3(p.x, p.y + .1, p.z), '#ffffff', 2.6, .35); ringAt(new V3(p.x, p.y + .1, p.z), col, 1.6, .3);
          try { sfx('select', p, 1); sfx('an_hit_mid', p, .8); popText(c, 'CLIC', '#ffffff', 22); } catch (e) { }
          pegar(g, { dmg: o.dmgCursor || 5, stun: .9, kb: 0, up: 0, hitstop: .06, shake: .25, guardBreak: true, dir: new V3(C.x - p.x, 0, C.z - p.z).normalize() });
        }
        const k = (t - .6) / .6, sm = k * k * (3 - 2 * k);
        if (!g.remote && g.alive && g.stun > 0) { const q = g.pos.clone().lerp(new V3(destino.x, g.pos.y, destino.z), Math.min(1, dt * 5)); gtSujetar(g, q, null); g.onGround = true; }
        grp.position.set(g.pos.x, g.pos.y + 2.4, g.pos.z); grp.rotation.z = -.42 - Math.sin(sm * Math.PI) * .2;
      } else { const k = (t - 1.2) / .4; grp.scale.setScalar(2.4 * Math.max(.01, 1 - k)); grp.position.y += dt * 6; }
    }, () => { mB.dispose(); mN.dispose(); });
    try { sfx('whoosh', g.pos, .6); } catch (e) { }
  };

  // lápiz: traza una línea que cruza al rival; la línea parpadea y explota (se puede esquivar)
  const lapiz = () => {
    const g = elegir(); if (!g) return;
    const an = rand(0, TAU), L = Math.min(R * .75, 10), dir = new V3(Math.cos(an), 0, Math.sin(an));
    const A = enDomCoord(g.pos.x - dir.x * L / 2, g.pos.z - dir.z * L / 2), B = enDomCoord(g.pos.x + dir.x * L / 2, g.pos.z + dir.z * L / 2);
    A.y = B.y = C.y + .09;
    const seg = B.clone().sub(A), largo = seg.length(); if (largo < 1) return;
    const yaw = Math.atan2(seg.x, seg.z);
    const lp = new THREE.Group();
    const mAm = new THREE.MeshBasicMaterial({ color: '#ffcc33', fog: false }), mMa = new THREE.MeshBasicMaterial({ color: '#e8c39a', fog: false }), mGr = new THREE.MeshBasicMaterial({ color: '#222', fog: false }), mRo = new THREE.MeshBasicMaterial({ color: '#ff7aa8', fog: false });
    const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, 4.4, 6), mAm); cuerpo.position.y = 3.1;
    const madera = new THREE.Mesh(new THREE.ConeGeometry(.42, .7, 6), mMa); madera.rotation.x = Math.PI; madera.position.y = .55;
    const mina = new THREE.Mesh(new THREE.ConeGeometry(.15, .25, 6), mGr); mina.rotation.x = Math.PI; mina.position.y = .12;
    const goma = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .6, 6), mRo); goma.position.y = 5.6;
    const lpI = new THREE.Group(); lpI.add(cuerpo, madera, mina, goma); lpI.rotation.x = -.5; lp.add(lpI); lp.rotation.y = yaw;
    const mTrazo = new THREE.MeshBasicMaterial({ color: '#16161c', fog: false, toneMapped: false });
    const trazo = new THREE.Mesh(_gtdCaja, mTrazo); trazo.rotation.y = yaw; trazo.scale.set(.01, .01, .01);
    const raiz = new THREE.Group(); raiz.add(lp, trazo); golpes.push(raiz);
    let t = 0, last = G.time, boom = false;
    const T_TRAZA = .6, T_AVISO = .45;
    addFx(raiz, T_TRAZA + T_AVISO + .5, () => {
      const dt = Math.min(.05, G.time - last); last = G.time; t += dt;
      if (t < T_TRAZA) {
        const k = t / T_TRAZA, p = A.clone().lerp(B, k);
        lp.position.copy(p);
        trazo.scale.set(.26, .05, Math.max(.01, largo * k)); trazo.position.copy(A.clone().lerp(p, .5));
        if (Math.random() < dt * 40) emit(p.x, p.y + .1, p.z, rand(-.6, .6), rand(.4, 1.4), rand(-.6, .6), '#2a2a2a', rand(.05, .09), rand(.2, .4), -.2, 1);
      } else if (t < T_TRAZA + T_AVISO) {
        const k = (t - T_TRAZA) / T_AVISO;
        lp.position.y += dt * 9; lpI.rotation.z += dt * 6; if (k > .6) lp.visible = false;
        mTrazo.color.set(Math.sin(t * 40) > 0 ? col : '#ffffff'); trazo.scale.x = .26 + k * .5; trazo.scale.y = .05 + k * .2;
      } else if (!boom) {
        boom = true; trazo.visible = false; lp.visible = false;
        for (let i = 0; i <= largo; i += 1.4) { const p = A.clone().addScaledVector(seg, i / largo); p.y += .4; burst(p, 6, (i / 1.4) % 2 < 1 ? col : '#ffffff', 7, .14, .45, .6); sphereFlash(p, col, 1.2, .2); }
        try { sfx('an_explosion', A.clone().lerp(B, .5), .8); } catch (e) { }
        if (cercaMio(R)) G.shake = Math.max(G.shake || 0, .35);
        if (!f.remote) for (const q of victimas()) {
          const P = new V3(q.pos.x, A.y, q.pos.z), u = clamp(P.clone().sub(A).dot(seg) / (largo * largo), 0, 1), cerca = A.clone().addScaledVector(seg, u);
          if (cerca.distanceTo(P) < 1.4 + (q.hitR || 0)) pegar(q, { dmg: o.dmgLapiz || 8, kb: 4, up: 10, ragdoll: 1, guardBreak: true, hitstop: .08, shake: .4, sound: 'heavy', dir: new V3(-seg.z, 0, seg.x).normalize() });
        }
      }
    }, () => { [cuerpo, madera, mina, goma].forEach(m => m.geometry.dispose()); [mAm, mMa, mGr, mRo, mTrazo].forEach(m => m.dispose()); });
    try { sfx('slide', A, .7); } catch (e) { }
  };

  // cabezal: congela por un fotograma al que toca (papel cebolla)
  let angCab = 0;
  const tocados = new Map();
  const barrido = (dt, u) => {
    const prev = angCab; angCab += dt * TAU / 2.3; cabezal.rotation.y = -angCab;
    if (u < .3 || u > DENTRO - .6) return;
    for (const g of victimas()) {
      const a = Math.atan2(g.pos.z - C.z, g.pos.x - C.x);
      const rel = ((a - prev) % TAU + TAU) % TAU;
      if (rel <= angCab - prev && (tocados.get(g) || -9) < G.time - 1) {
        tocados.set(g, G.time);
        try { ghost(g, '#ff5a5a', .45, .5); ghost(g, '#ffffff', .25, .8); popText(chestOf(g), 'FOTOGRAMA', '#ff8080', 15); sfx('an_zap', g.pos, .6); } catch (e) { }
        pegar(g, { dmg: o.dmgCabezal || 3, stun: .55, kb: 0, up: 0, hitstop: .05, shake: .15, guardBreak: true });
      }
    }
  };

  // ---------- nadie sale ni entra ----------
  let atrapados = new Set();
  const encerrar = () => {
    for (const q of G.fighters) {
      if (!q.alive || q.remote || q.isBoss) continue;
      const dx = q.pos.x - C.x, dz = q.pos.z - C.z, d = Math.hypot(dx, dz) || 1e-3;
      if (atrapados.has(q)) { if (d > R - .9) { q.pos.x = C.x + dx / d * (R - .9); q.pos.z = C.z + dz / d * (R - .9); q.vel.x *= -.2; q.vel.z *= -.2; } }
      else if (d < R + .7) { q.pos.x = C.x + dx / d * (R + .7); q.pos.z = C.z + dz / d * (R + .7); q.vel.x = dx / d * 4; q.vel.z = dz / d * 4; }
    }
  };

  // ---------- línea de tiempo del dominio ----------
  let tt = 0, last = G.time, marco = null, iris = null, cerrada = false, rota = false;
  const plan = [[.6, cursor], [1.3, lapiz], [2.2, cursor], [3.0, lapiz], [3.4, cursor], [4.3, lapiz], [4.6, cursor], [5.6, lapiz], [5.9, cursor], [6.5, lapiz]];
  let ip = 0;
  const yoDentro = () => { const me = yo(); return !!(me && atrapados.has(me)); };
  const cerrar = () => {
    cerrada = true; casco.scale.setScalar(R); mundo.visible = true; mFuera.uniforms.uProg.value = 1.3;
    atrapados = new Set(G.fighters.filter(q => dentroDe(q) && !q.isBoss));
    if (!f.remote) for (const g of victimas()) pegar(g, { dmg: .01, stun: .5, kb: 0, up: 0, guardBreak: true });
    ringAt(new V3(C.x, C.y + .15, C.z), col, R * 1.15, .6); ringAt(new V3(C.x, C.y + .15, C.z), '#ffffff', R * 1.05, .45);
    try { sfx('tsb_boom_epic', C, 1); sfx('boom', C, .8); } catch (e) { }
    if (iris) { iris.remove(); iris = null; }
    if (local || yoDentro()) { G.shake = Math.max(G.shake || 0, .7); gtdPantalla('gtd-iris abre', '', 750); marco = gtdPantalla('gtd-marco', '<span>REC 00:00:00:00</span>'); }
    else if (cercaMio(R + 40)) G.shake = Math.max(G.shake || 0, .3);
  };
  const romper = () => {
    rota = true;
    try { sfx('break', C, 1); sfx('an_explosion', C, .9); sfx('ice', C, .8); } catch (e) { }
    const yoAdentro = yoDentro();
    casco.visible = false; mundo.visible = false;
    if (marco) { marco.remove(); marco = null; }
    if (yoAdentro || local) { gtdPantalla('gtd-flash', '', 800); try { VFXTSB.impactFrames('#ffffff'); } catch (e) { } }
    if (cercaMio(R + 30)) G.shake = Math.max(G.shake || 0, yoAdentro ? .9 : .5);
    // la cúpula estalla en cristales (cara de afuera negra y verde, cara de adentro azul y papel)
    const N = 190, im = new THREE.InstancedMesh(_gtdCaja, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: true, toneMapped: false }), N);
    im.frustumCulled = false;
    const P = [], V = [], W = [], S = [], M4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), eu = new THREE.Euler(), cc = new THREE.Color(), sc = new V3();
    const pal = ['#0b0716', '#1a1030', '#47206e', '#3ddc84', '#8fffc0', '#0b0716', '#5fa043', '#ffd54f', '#ff8458'];
    for (let i = 0; i < N; i++) {
      const th = rand(0, TAU), ph = Math.acos(rand(0, 1)), n = new V3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
      P.push(new V3(C.x + n.x * R, C.y + n.y * R, C.z + n.z * R));
      V.push(n.clone().multiplyScalar(rand(3, 11)).add(new V3(0, rand(1, 5), 0)));
      W.push(new V3(rand(-6, 6), rand(-6, 6), rand(-6, 6)));
      const s = rand(.45, 1.3); S.push(new V3(s, s, s * rand(.3, 1)));
      im.setColorAt(i, cc.set(pal[i % pal.length]));
    }
    let t2 = 0, l2 = G.time;
    addFx(im, 2.6, (o2, k) => {
      const dt = Math.min(.05, G.time - l2); l2 = G.time; t2 += dt;
      const enc = Math.max(.01, 1 - Math.max(0, k - .6) / .4);
      for (let i = 0; i < N; i++) {
        V[i].y -= 14 * dt; P[i].addScaledVector(V[i], dt);
        if (P[i].y < C.y + .1) { P[i].y = C.y + .1; V[i].multiplyScalar(.4); V[i].y = Math.abs(V[i].y) * .3; }
        eu.set(W[i].x * t2, W[i].y * t2, W[i].z * t2); q4.setFromEuler(eu);
        M4.compose(P[i], q4, sc.copy(S[i]).multiplyScalar(enc)); im.setMatrixAt(i, M4);
      }
      im.instanceMatrix.needsUpdate = true; im.material.opacity = k < .7 ? 1 : 1 - (k - .7) / .3;
    }, () => { im.material.dispose(); im.dispose(); });
    for (let i = 0; i < 8; i++) { const an = i / 8 * TAU; gtFragmentos(new V3(C.x + Math.cos(an) * R * .7, C.y + 4 + (i % 3) * 3, C.z + Math.sin(an) * R * .7), 14, 7, { dur: 1.4, escala: 1.6 }); }
    sphereFlash(new V3(C.x, C.y + 4, C.z), '#ffffff', R * .5, .3);
    // el último golpe: los que quedaron adentro reciben el estallido (con remate)
    if (!f.remote) for (const g of victimas()) {
      const D = new V3(g.pos.x - C.x, 0, g.pos.z - C.z); if (D.lengthSq() < 1e-4) D.copy(fwd(f.yaw)); D.normalize();
      if (gtRematar(f, g, D, o.remate || 24, { gb: true })) continue;
      applyHit(f, g, { dmg: o.dmg || 10, kb: 9, up: 9, ragdoll: 1.3, guardBreak: true, dir: D, color: col, hitstop: .1, shake: .5, sound: 'heavy' });
    }
    atrapados.clear();
  };

  const TOTAL = T_CIERRA + DENTRO + GRIETA + .2;
  addFx(new THREE.Object3D(), TOTAL + .1, () => {
    const dt = Math.min(.05, G.time - last); last = G.time; tt += dt;
    if (rota) return;
    mFuera.uniforms.uT.value = tt;
    if (!f.alive && tt > T_CIERRA && tt < T_CIERRA + DENTRO) tt = T_CIERRA + DENTRO;   // si cae el dueño, la cúpula se rompe ya
    if (tt >= T_IRIS && !iris && !cerrada && (local || cercaMio(R))) iris = gtdPantalla('gtd-iris', '', 1500);
    // crecer: una gota de tinta que se infla desde el guante y se cierra sobre todos
    if (tt >= T_ALZA && !cerrada) {
      casco.visible = true;
      const k = clamp((tt - T_ALZA) / (T_CIERRA - T_ALZA), 0, 1), e = 1 - Math.pow(1 - k, 3), r = R * (e + Math.sin(k * Math.PI) * .06);
      casco.scale.setScalar(Math.max(.01, r)); mFuera.uniforms.uProg.value = clamp(k * 1.25, 0, 1.3);
      mBorde.opacity = .55 * (1 - k * .6);
      if (Math.random() < dt * 60) { const an = rand(0, TAU); emit(C.x + Math.cos(an) * r, C.y + .3, C.z + Math.sin(an) * r, Math.cos(an) * 2, rand(1, 4), Math.sin(an) * 2, Math.random() < .3 ? GT_ORO : col, rand(.1, .2), rand(.3, .6), -.2, 1); }
      if (k >= 1) cerrar();
      return;
    }
    if (!cerrada) return;
    const u = tt - T_CIERRA;
    mBorde.opacity = Math.max(0, mBorde.opacity - dt * .8);
    encerrar();
    barrido(dt, u);
    tira.rotation.y += dt * .25; nubes.rotation.y += dt * .05; TX.dentro.offset.x += dt * .004;
    for (const q of cuadros) { q.userData.a += dt * .18; const a = q.userData.a; q.position.set(Math.cos(a) * q.userData.r, q.userData.y + Math.sin(tt * 1.3 + a * 3) * .4, Math.sin(a) * q.userData.r); q.rotation.y += dt * .9; q.rotation.x += dt * .5; }
    muñecos.forEach((g, i) => { posar(g.userData.m, tt + g.userData.fase); posar(g.userData.f2, tt + g.userData.fase - .22); g.userData.f2.position.x = Math.sin(tt * 3 + g.userData.fase) * -.5; });
    gizmo.rotation.y += dt * .6;
    if (Math.random() < dt * 14) { const an = rand(0, TAU), r = rand(2, R - 2); emit(C.x + Math.cos(an) * r, C.y + .2, C.z + Math.sin(an) * r, 0, rand(1, 2.5), 0, Math.random() < .5 ? GT_ORO : '#ffffff', rand(.08, .14), rand(.8, 1.4), -.05, 1); }
    if (marco) { const fr = Math.floor(u * 24); marco.firstChild.textContent = 'REC 00:00:' + String(Math.floor(u)).padStart(2, '0') + ':' + String(fr % 24).padStart(2, '0'); }
    while (ip < plan.length && plan[ip][0] <= u && u < DENTRO) { try { plan[ip][1](); } catch (e) { console.warn(e); } ip++; }
    // se agrieta: las grietas se encienden y la cúpula tiembla
    if (u >= DENTRO) {
      const k = clamp((u - DENTRO) / GRIETA, 0, 1);
      if (mGrieta.opacity === 0) { try { sfx('ice', C, 1); sfx('an_debris', C, .8); } catch (e) { } if (yoDentro() || local) G.shake = Math.max(G.shake || 0, .3); }
      mGrieta.opacity = Math.min(1, .15 + k * 1.1);
      casco.scale.setScalar(R * (1 + Math.sin(tt * 70) * .004 * k));
      if (k >= 1) romper();
    }
  }, () => {
    if (marco) { marco.remove(); marco = null; }
    if (iris) { iris.remove(); iris = null; }
    scene.remove(dom);
    dom.traverse(n => { if (n.geometry && !n.geometry.userData.shared) n.geometry.dispose(); }); bloques.dispose();
    [mFuera, mDentro, mGrieta, mBorde, mPiso, mTira, mCuadro, mCab, mCabL, matFan, mBloque, mNube, ...Object.values(matM)].forEach(m => m.dispose());
    for (const g of golpes) if (g.parent) g.parent.remove(g);
  });

  // ---------- cámara de la cinemática (solo quien la lanza) ----------
  if (local && !(typeof CFG_CINE !== 'undefined' && CFG_CINE.off)) {
    const _p = new V3(), _l = new V3(), t0 = G.time;
    const lugar = (ang, d, h, lh) => { const F = fwd(f.yaw), Rr = rightOf(f.yaw), c = Math.cos(ang), s = Math.sin(ang); _p.set(f.pos.x + (F.x * c + Rr.x * s) * d, f.pos.y + h, f.pos.z + (F.z * c + Rr.z * s) * d); _l.set(f.pos.x, f.pos.y + lh, f.pos.z); };
    const sm = k => { const x = clamp(k, 0, 1); return x * x * (3 - 2 * x); };
    document.body.classList.add('cine');
    G.camScript = {
      fn(dt) {
        const t = G.time - t0;
        if (!f.alive || !f.action || f.action.name !== 'gtDominio' || t >= DUR) return false;
        let fov = 40;
        if (t < T_ALZA) { const k = sm(t / T_ALZA); lugar(.35 - k * .2, 3.4 - k * .6, 1.1 + k * .15, 1.45); fov = 42 - k * 6; }   // de cerca, de frente: el sello
        else if (t < T_CIERRA + .1) { const k = sm((t - T_ALZA) / (T_CIERRA + .1 - T_ALZA)); lugar(.15 + k * .9, 2.8 + k * 11, 1.25 + k * 6, 1.5 + k * 1.5); fov = 36 + k * 30; }   // se aleja y sube: la cúpula crece
        else { const k = sm((t - T_CIERRA - .1) / (DUR - T_CIERRA - .1)); const dG = cam.dist * Math.cos(.22), hG = 1.7 + Math.sin(.22) * cam.dist; lugar(1.05 + k * (Math.PI - 1.05), 13.8 + k * (dG - 13.8), 7.25 + k * (hG - 7.25), 3 + k * (1.7 - 3)); fov = 66 + k * (cam.fov - 66); }   // adentro: vuelve detrás
        const gy = groundAt(_p.x, _p.z, f.pos.y + 1.8); if (_p.y < gy + .3) _p.y = gy + .3;
        if (G.shake > 0) { const s = G.shake * .3; _p.x += rand(-s, s); _p.y += rand(-s, s); _p.z += rand(-s, s); G.shake = Math.max(0, G.shake - dt * 2.2); }
        camera.position.copy(_p); camera.up.set(0, 1, 0); camera.lookAt(_l);
        camera.fov = fov; camera.updateProjectionMatrix();
        return true;
      },
      cleanup() { document.body.classList.remove('cine'); cam.yaw = f.yaw; cam.pitch = .22; },
    };
  }

  startAction(f, {
    name: 'gtDominio', bbClip: 'a4_dominio', bbStart: 0, dur: DUR, aim: true, noControl: true, speedMul: 0, armor: true,
    onNet: gtNetCristal,
    start: () => { f.iframes = Math.max(f.iframes, DUR); },
    steps: [
      { at: .05, fn: () => { try { sfx('an_elec_charge', f.pos, .9); } catch (e) { } } },
      { at: T_SELLO, fn: () => {
        sphereFlash(chestOf(f), col, 1.1, .3); ringAt(new V3(f.pos.x, C.y + .1, f.pos.z), col, 3, .5);
        try { sfx('tsb_charge', f.pos, .9); } catch (e) { }
        if (local || cercaMio(R)) gtdPantalla('gtd-tit', '<em>領域展開</em><small>EXPANSIÓN DE DOMINIO</small><b>ESTUDIO DEL ANIMADOR</b><i></i>', 1650);
      } },
      { at: T_ALZA, fn: () => {
        const p = gtPunta(f, 1.2); sphereFlash(p, '#ffffff', 1.6, .25); burst(p, 24, col, 9, .16, .5, .3);
        try { sfx('tsb_whoosh', f.pos, 1); } catch (e) { }
      } },
    ],
    onEnd: () => { if (f.spear) f.spear.visible = true; },
  });
});

/* ===== personajes/gato/Skills/Code/Lluvia de Tridentes/gtLluvia.js ===== */
/* Despertar 1: Lluvia de Tridentes · personaje: gato · movimiento: gtLluvia
   Seis ilusiones de cristal aparecen en círculo alrededor del rival y le lanzan sus tridentes una tras otra
   (cada uno deja una Marca del Engaño). Cierra el verdadero con un lanzamiento que revienta el piso.
   Remate (vida baja): el último tridente lo cristaliza. */
CF.mover('gtLluvia', function (f, o) {
  const col = o.color || GT_COL, N = o.n || 6, R = o.radio || 5;
  gtEquipar(f, 'tridente');
  let centro = null, tg = null; const ilus = [];
  const objetivo = () => tg && tg.alive ? chestOf(tg) : centro.clone().add(new V3(0, 1.1, 0));
  const steps = [{ at: .22, fn: () => {
    tg = findTarget(f, o.alcance || 24);
    if (tg && dist2d(f, tg) > (o.alcance || 24)) tg = null;
    centro = tg ? tg.pos.clone() : front(f, 9, 0); centro.y = groundAt(centro.x, centro.z, centro.y + 1);
    for (let i = 0; i < N; i++) {
      const an = i / N * TAU + rand(-.1, .1), p = new V3(centro.x + Math.cos(an) * R, 0, centro.z + Math.sin(an) * R);
      p.y = groundAt(p.x, p.z, centro.y + 2);
      ilus.push(gtIlusion(f, p, Math.atan2(centro.x - p.x, centro.z - p.z), 1.3, { op: .6 }));
      burst(new V3(p.x, p.y + 1, p.z), 8, GT_GLOW, 4, .1, .3, -.1);
    }
    ringAt(new V3(centro.x, centro.y + .08, centro.z), GT_ORO, R, .5, 'flat');
    try { sfx('tp', centro, 1); } catch (e) { }
  } }];
  for (let i = 0; i < N; i++) steps.push({ at: .34 + i * .08, fn: () => {
    const h = ilus[i]; if (!h || !h.vivo) return;
    const a = new V3(h.pos.x, h.pos.y + 1.6, h.pos.z), b = objetivo();
    try { sfx('swing', a, .5); } catch (e) { }
    gtTridenteVuela(a, b, .13, (p) => {
      gtGolpe(p, false);
      if (!f.remote) for (const g of enemiesOf(f)) if (g.alive && chestOf(g).distanceTo(p) < 1.9 + (g.hitR || 0))
        gtHitMarca(f, g, { dmg: o.dmgIlusion || 3, kb: 0, up: 0, stun: .7, guardBreak: i >= N - 2, color: col, hitstop: .04, shake: .15, noRC: true, dir: new V3(g.pos.x - h.pos.x, 0, g.pos.z - h.pos.z).normalize() }, 1, o.remate || 20);
    }, { escala: 1.1 });
    later(.12, () => h.romper(3));
  } });
  steps.push({ at: 1.08, fn: () => {
    if (!centro) return;
    const a = front(f, .6, 1.7), b = objetivo(), D = new V3(b.x - a.x, 0, b.z - a.z).normalize();
    if (f.spear) f.spear.visible = false;
    try { sfx('swing', f.pos, 1); sfx('zap', f.pos, .6); } catch (e) { }
    gtTridenteVuela(a, b, Math.max(.08, a.distanceTo(b) / 65), (p) => {
      const gp = new V3(p.x, groundAt(p.x, p.z, p.y), p.z);
      gtImpacto(p, 1.2);
      ringAt(new V3(gp.x, gp.y + .1, gp.z), col, 4, .45, 'flat'); ringAt(new V3(gp.x, gp.y + .1, gp.z), GT_ORO, 2.5, .35, 'flat');
      gtFragmentos(new V3(gp.x, gp.y + .3, gp.z), 30, 7, { dur: 1.4 });
      try { crackDecal(gp, 3); sfx('an_explosion', gp, .8); } catch (e) { }
      if (!f.remote) for (const g of enemiesOf(f)) {
        if (!g.alive || chestOf(g).distanceTo(p) > 3.2 + (g.hitR || 0)) continue;
        if (gtRematar(f, g, D, o.remate || 20, { gb: true })) continue;
        applyHit(f, g, { dmg: o.dmg || 9, kb: 12, up: 8, ragdoll: 1.2, guardBreak: true, dir: D, color: col, hitstop: .12, shake: .6, sound: 'heavy' });
      }
      later(.15, () => { if (f.spear) { f.spear.visible = true; sphereFlash(chestOf(f), col, .6, .12); } });
    }, { escala: 1.4 });
  } });
  startAction(f, {
    name: 'gtLluvia', bbClip: 'a1_lluvia', bbStart: 0, dur: 1.5, aim: true, noControl: true, speedMul: 0, armor: true,
    onNet: gtNetCristal, steps,
    onEnd: () => { if (f.spear) f.spear.visible = true; },
  });
});

/* ===== personajes/gato/Skills/Code/Paso Fantasma/gtPaso.js ===== */
/* Habilidad 2: Paso Fantasma · personaje: gato · movimiento: gtPaso
   Deja una ilusión de cristal donde estaba (estalla si un rival la toca), se vuelve invisible, avanza a toda velocidad
   y reaparece a la espalda del rival más cercano para clavarle el tridente. Desde atrás no se puede bloquear.
   Remate (vida baja): la estocada lo cristaliza. */
CF.mover('gtPaso', function (f, o) {
  const col = o.color || GT_COL;
  gtEquipar(f, 'punal');
  const F0 = fwd(aimYawFor(f));
  let tg = null, ilu = null, oculto = false;
  const mostrar = () => { if (oculto) { f.cineHide = false; oculto = false; } };

  startAction(f, {
    name: 'gtPaso', bbClip: 'h2_paso', bbStart: 0, dur: .78, aim: true, noControl: true, speedMul: 0, armor: true,
    onNet: gtNetCristal,
    steps: [
      { at: .10, fn: () => {
        // la ilusión trampa
        const p0 = f.pos.clone();
        ilu = gtIlusion(f, p0, f.yaw, o.vidaIlusion || 3.2, {
          op: .6,
          tick: (h) => {
            if (!h.vivo || f.remote) return;
            for (const g of enemiesOf(f)) if (g.alive && Math.hypot(g.pos.x - h.pos.x, g.pos.z - h.pos.z) < 1.7) { boom(h); return; }
          },
        });
        function boom(h) {
          const c = new V3(h.pos.x, h.pos.y + 1, h.pos.z); h.romper(7);
          gtImpacto(c, .8);
          for (const g of enemiesOf(f)) if (g.alive && chestOf(g).distanceTo(c) < 3 + (g.hitR || 0))
            gtHitMarca(f, g, { dmg: o.dmgIlusion || 7, kb: 10, up: 7, ragdoll: .8, guardBreak: true, color: col, hitstop: .08, shake: .4, dir: new V3(g.pos.x - c.x, 0, g.pos.z - c.z).normalize() });
        }
        // se esfuma
        f.cineHide = true; oculto = true;
        f.iframes = Math.max(f.iframes, .45);
        burst(chestOf(f), 18, GT_GLOW, 6, .1, .3, -.1);
        try { sfx('tp', f.pos, .9); } catch (e) { }
      } },
      { at: .38, fn: () => {
        // reaparece a la espalda del más cercano (desde donde terminó el avance)
        let best = null, bd = o.alcance || 8;
        for (const g of enemiesOf(f)) { if (!g.alive || g.isBoss) continue; const d = dist2d(f, g); if (d < bd) { bd = d; best = g; } }
        tg = best;
        if (tg) {
          const back = fwd(tg.yaw);   // detrás = contrario a donde mira
          const p = new V3(tg.pos.x - back.x * 1.3, tg.pos.y, tg.pos.z - back.z * 1.3);
          p.y = groundAt(p.x, p.z, p.y + 1);
          f.pos.copy(p); f.yaw = yawTo(f, tg);
        }
        mostrar();
        const c = chestOf(f); burst(c, 18, GT_GLOW, 6, .1, .35, -.1); sphereFlash(c, col, .9, .14);
        try { sfx('tp', f.pos, .9); } catch (e) { }
      } },
      { at: .50, fn: () => {
        const F = fwd(f.yaw), p = front(f, 1.5, 1.2);
        try { sfx('swing', f.pos, .9); } catch (e) { }
        if (tg && tg.alive && dist2d(f, tg) < 3.2) {
          if (gtRematar(f, tg, F, o.remate || 15, { gb: true })) return;
          gtHitMarca(f, tg, { dmg: o.dmg || 9, kb: 9, up: 5, ragdoll: .7, stun: .5, guardBreak: true, dir: F, color: col, hitstop: .1, shake: .45 });
          gtImpacto(chestOf(tg), .8);
        } else hitArea(f, p, 1.6, { dmg: o.dmg || 9, kb: 8, up: 4, stun: .4, color: col, set: new Set() });
      } },
    ],
    tick: (a, t, dt) => {
      if (t >= .10 && t < .38 && !f.remote) {
        // avance invisible
        f.vel.x = F0.x * 34; f.vel.z = F0.z * 34;
        if (Math.random() < .8) emit(f.pos.x + rand(-.3, .3), f.pos.y + rand(.3, 1.6), f.pos.z + rand(-.3, .3), 0, rand(0, .6), 0, Math.random() < .3 ? GT_ORO : GT_COL, rand(.06, .1), .3, 0, 1);
      } else if (t >= .38 && !f.remote) { f.vel.x *= .5; f.vel.z *= .5; }
    },
    onEnd: () => mostrar(),
  });
});

/* ===== personajes/gato/Skills/Code/Puñal en la Espalda/gtPunal.js ===== */
/* Habilidad 3: Puñal en la Espalda · personaje: gato · movimiento: gtPunal
   Se lanza a agarrarlo... pero el que lo agarra es una ilusión que se rompe en cristales. El verdadero ya está detrás:
   lo sujeta del hombro, lo apuñala tres veces con el tridente y lo despide de una patada. No se puede bloquear.
   Remate (vida baja): la tercera puñalada lo cristaliza. */
CF.mover('gtPunal', function (f, o) {
  const col = o.color || GT_COL;
  gtEquipar(f, 'punal');
  let tg = null, D = null, rem = false, fallo = false;
  const soltar = () => { if (tg && !tg.remote && tg.cineLock === f) grabVictimRelease(f, tg); };
  const punalada = (n) => {
    if (!tg || !tg.alive || rem) return;
    const p = chestOf(tg);
    if (n === 3 && gtRematar(f, tg, D.clone().negate(), o.remate || 18, { gb: true })) { rem = true; soltar(); return; }
    gtHitMarca(f, tg, { dmg: o.dmgPunal || 3.2, kb: 0, up: 0, stun: 1.2, guardBreak: true, dir: D.clone().negate(), color: col, hitstop: .06, shake: .25, noRC: true }, 1, o.remate || 18);
    gtGolpe(p, n === 3); burst(p, 10, GT_ORO, 5, .08, .25, -.1);
    try { sfx('an_shing', p, .6 + n * .1); } catch (e) { }
  };

  startAction(f, {
    name: 'gtPunal', bbClip: 'h3_punal', bbStart: 0, dur: 1.45, aim: true, noControl: true, speedMul: 0, armor: true,
    onNet: gtNetCristal,
    steps: [
      { at: .20, fn: () => {
        const F = fwd(f.yaw), c = front(f, 1.2, 1.1);
        for (const g of enemiesOf(f)) {
          if (!g.alive || g.isBoss || g.iframes > 0 || g.cineLock) continue;
          if (chestOf(g).distanceTo(c) < 1.9 + (g.hitR || 0)) { tg = g; break; }
        }
        if (!tg) { fallo = true; f.action && (f.action.dur = .5); return; }
        D = new V3(tg.pos.x - f.pos.x, 0, tg.pos.z - f.pos.z); if (D.lengthSq() < 1e-4) D.copy(F); D.normalize();
        // la ilusión que lo agarró se rompe
        const h = gtIlusion(f, f.pos.clone(), f.yaw, .3, { op: .7 }); h.romper(4);
        // el verdadero, por la espalda
        const back = new V3(tg.pos.x + D.x * 1.05, tg.pos.y, tg.pos.z + D.z * 1.05);
        back.y = groundAt(back.x, back.z, back.y + 1);
        gtTeleport(f, back, Math.atan2(-D.x, -D.z));
        if (!tg.remote) { grabVictimStart(f, tg, 'h3_punal_victima', 1.6); tg.yaw = Math.atan2(-D.x, -D.z); }
        f.iframes = Math.max(f.iframes, 1.1);
      } },
      { at: .50, fn: () => punalada(1) },
      { at: .70, fn: () => punalada(2) },
      { at: .90, fn: () => punalada(3) },
      { at: 1.14, fn: () => {
        if (fallo || rem || !tg || !tg.alive) return;
        soltar();
        const F = D.clone().negate();
        applyHit(f, tg, { dmg: o.dmg || 6, kb: 16, up: 6, ragdoll: 1.2, guardBreak: true, dir: F, color: col, hitstop: .1, shake: .5, sound: 'heavy' });
        gtImpacto(chestOf(tg), .8);
      } },
    ],
    postPose: (a, t) => {
      if (!tg || rem || fallo || t < .2 || t >= 1.14 || !tg.alive) return;
      gtVicT(tg, t);
      const F = D.clone().negate();   // hacia donde mira Gato (la espalda del rival)
      gtSujetar(tg, new V3(f.pos.x + F.x * 1.0, groundAt(f.pos.x, f.pos.z, f.pos.y + 1), f.pos.z + F.z * 1.0), Math.atan2(F.x, F.z) + Math.PI);
      if (tg.model && tg.model.root) tg.model.root.rotation.y = Math.atan2(F.x, F.z);
    },
    onEnd: soltar,
  });
});

/* ===== personajes/gato/Skills/Code/Tridente Traicionero/gtTridente.js ===== */
/* Habilidad 1: Tridente Traicionero · personaje: gato · movimiento: gtTridente
   Lanza el tridente como jabalina. Si pega, aparece junto al rival, lo empala, lo levanta clavado en las puntas
   y lo estrella contra el piso. Si falla, se teletransporta igual hasta donde se clavó (sirve para escapar).
   Remate (vida baja): al empalarlo lo cristaliza y estalla. */
CF.mover('gtTridente', function (f, o) {
  const col = o.color || GT_COL, dmg = o.dmg || 6;
  gtEquipar(f, 'tridente');
  let vic = null, D = null, lanzado = false;

  const empalar = (tg, dir) => {
    const F = dir.clone(); let rem = false, alto = false;
    const yawG = Math.atan2(F.x, F.z);
    gtTeleport(f, new V3(tg.pos.x - F.x * 1.35, tg.pos.y, tg.pos.z - F.z * 1.35), yawG);
    if (f.spear) f.spear.visible = true;
    if (!tg.remote) grabVictimStart(f, tg, 'h1_empalar_victima', 1.4);
    const base = tg.pos.clone();
    startAction(f, {
      name: 'gtTridenteEmpalar', bbClip: 'h1_empalar', bbStart: 0, dur: .8, noControl: true, lockYaw: true, armor: true, speedMul: 0,
      onNet: gtNetCristal,
      steps: [
        { at: .12, fn: () => {
          const p = chestOf(tg);
          if (gtRematar(f, tg, F, o.remate || 16, { gb: true })) { rem = true; return; }
          gtHitMarca(f, tg, { dmg: 4, kb: 0, up: 0, stun: 1.2, guardBreak: true, dir: F, color: col, hitstop: .08, shake: .3 });
          gtGolpe(p, true); burst(p, 14, GT_ORO, 6, .1, .3, -.1);
          try { sfx('an_shing', p, .8); } catch (e) { }
        } },
        { at: .58, fn: () => {
          if (rem || !tg.alive) return;
          if (!tg.remote) grabVictimRelease(f, tg);
          const p = new V3(tg.pos.x, groundAt(tg.pos.x, tg.pos.z, tg.pos.y + 1), tg.pos.z);
          applyHit(f, tg, { dmg: 6, kb: 9, up: 2, ragdoll: 1.3, guardBreak: true, dir: F, color: col, hitstop: .1, shake: .5, sound: 'heavy' });
          gtImpacto(p.clone().add(new V3(0, .8, 0)), .9);
          gtFragmentos(p.clone().add(new V3(0, .2, 0)), 16, 5, { dur: 1 });
          ringAt(new V3(p.x, p.y + .1, p.z), col, 2.8, .35, 'flat');
        } },
      ],
      postPose: (a, t) => {
        if (rem || !tg.alive || t >= .58) return;
        gtVicT(tg, t);
        // clavado en las puntas: sube con el tridente
        const k = t < .12 ? 0 : Math.min(1, (t - .12) / .24);
        const y = groundAt(base.x, base.z, base.y + 1) + k * k * 1.7;
        gtSujetar(tg, new V3(f.pos.x + F.x * (1.35 - k * .2), y, f.pos.z + F.z * (1.35 - k * .2)), Math.atan2(-F.x, -F.z));
        alto = true;
      },
      onEnd: () => { if (tg && !tg.remote && tg.cineLock === f) grabVictimRelease(f, tg); },
    });
  };

  startAction(f, {
    name: 'gtTridente', bbClip: 'h1_lanzar', bbStart: 0, dur: .55, aim: true, speedMul: .2, onNet: gtNetCristal,
    steps: [{ at: .26, fn: () => {
      lanzado = true;
      f.yaw = aimYawFor(f); const F = fwd(f.yaw);
      const from = front(f, .6, 1.6);
      const tg = findTarget(f, o.alcance || 24);
      let to;
      if (tg && tg.alive) { const c = chestOf(tg); const d = new V3(c.x - from.x, 0, c.z - from.z).normalize(); if (d.dot(F) > .55) { to = c; D = d; vic = tg; } }
      if (!to) { to = from.clone().addScaledVector(F, o.alcance || 22); to.y = groundAt(to.x, to.z, to.y) + .4; D = F.clone(); }
      // los que estén en el camino
      if (!vic) for (const g of enemiesOf(f)) { if (g.alive && g.iframes <= 0 && segDist(chestOf(g), from, to) < 1.1 + (g.hitR || 0)) { vic = g; to = chestOf(g); break; } }
      if (f.spear) f.spear.visible = false;
      const dur = Math.max(.08, from.distanceTo(to) / 60);
      try { sfx('swing', f.pos, .9); sfx('zap', f.pos, .5); } catch (e) { }
      gtTridenteVuela(from, to, dur, (p) => {
        if (!f.alive || f.action && f.action.name !== 'gtTridente' && f.action.name !== 'gtTridenteEspera') { if (f.spear) f.spear.visible = true; return; }
        if (vic && vic.alive && chestOf(vic).distanceTo(p) < 2.6 + (vic.hitR || 0)) {
          gtHitMarca(f, vic, { dmg, kb: 0, up: 0, stun: 1.0, guardBreak: false, dir: D, color: col, hitstop: .06, shake: .25 }, 1, o.remate || 16);
          gtGolpe(p, true);
          if (vic.blocking) { if (f.spear) f.spear.visible = true; return; }
          empalar(vic, D);
        } else {
          // falló: se clava y él aparece ahí
          sphereFlash(p, col, .8, .2); gtFragmentos(p, 10, 3, { dur: .8 });
          later(.08, () => { if (!f.alive) return; gtTeleport(f, new V3(p.x - D.x * .8, groundAt(p.x, p.z, p.y + 1), p.z - D.z * .8), Math.atan2(D.x, D.z)); if (f.spear) f.spear.visible = true; });
        }
      }, { escala: 1.25 });
      // si la habilidad termina antes de que llegue, espera un instante
      if (dur > .2) a_esperar(dur);
    } }],
    onEnd: () => { if (!lanzado && f.spear) f.spear.visible = true; },
  });
  function a_esperar(dur) {
    const a = f.action; if (a && a.name === 'gtTridente') a.dur = Math.max(a.dur, a.t + dur + .05);
  }
});

/* ===== personajes/gato/Skills/Code/Yggdrasil/gtYggdrasil.js ===== */
/* Despertar 4: Yggdrasil · personaje: gato · movimiento: gtYggdrasil
   Alza el tridente y lo clava en el suelo: detrás de él crece el árbol del mundo hecho de luz y, bajo cada rival
   cercano, brotan raíces que lo atrapan y lo levantan. Al abrir los brazos las raíces aprietan y estallan.
   Remate (vida baja): los atrapados se cristalizan y se rompen. */
const _gtRaizGeo = new THREE.BoxGeometry(1, 1, 1); _gtRaizGeo.userData.shared = true;
CF.mover('gtYggdrasil', function (f, o) {
  const col = o.color || GT_COL, RADIO = o.radio || 15, T_CLAVA = .94, T_APRIETA = 1.84, DUR = 2.6;
  gtEquipar(f, 'tridente');
  const local = !!f.isPlayer;
  let presos = [], arbol = null, raices = [];
  const matR = new THREE.MeshBasicMaterial({ color: '#2a3b1c' }), matV = glowMat(col, .9);
  const soltarTodos = () => { for (const g of presos) if (!g.remote && g.cineLock === f) grabVictimRelease(f, g); };
  const raizEn = (g) => {
    const base = g.pos.clone(); base.y = groundAt(base.x, base.z, base.y + 1);
    const grp = new THREE.Group(); grp.position.copy(base);
    const tiras = [];
    for (let i = 0; i < 6; i++) {
      const an = i / 6 * TAU, piv = new THREE.Group();
      piv.position.set(Math.cos(an) * .95, 0, Math.sin(an) * .95); piv.rotation.y = -an + Math.PI / 2;
      const r = new THREE.Mesh(_gtRaizGeo, matR); r.scale.set(.32, 2.6, .32); r.position.y = 1.3; piv.add(r);
      const v = new THREE.Mesh(_gtRaizGeo, matV); v.scale.set(.1, 2.5, .36); v.position.y = 1.3; piv.add(v);
      grp.add(piv); tiras.push(piv);
    }
    const h = { grp, tiras, g, base };
    addFx(grp, T_APRIETA - T_CLAVA + .5, (obj, k) => {
      const tt = k * (T_APRIETA - T_CLAVA + .5), crece = Math.min(1, tt / .3), aprieta = Math.min(1, Math.max(0, (tt - .3) / .5));
      for (const p of tiras) { p.scale.y = Math.max(.01, crece); p.rotation.x = -.15 - aprieta * .45 + Math.sin(G.time * 9 + p.id) * .04; }
      if (tt > T_APRIETA - T_CLAVA) obj.visible = false;
    }, null);
    raices.push(h);
    burst(new V3(base.x, base.y + .2, base.z), 14, '#3a2a1a', 5, .15, .5, -.3);
    gtFragmentos(new V3(base.x, base.y + .1, base.z), 8, 3, { dur: .7 });
  };
  const crearArbol = () => {
    const B = fwd(f.yaw).negate(), p = new V3(f.pos.x + B.x * 3.2, groundAt(f.pos.x, f.pos.z, f.pos.y + 1), f.pos.z + B.z * 3.2);
    arbol = new THREE.Group(); arbol.position.copy(p);
    const tronco = new THREE.Mesh(_gtRaizGeo, glowMat(col, .55)); tronco.scale.set(1.3, 16, 1.3); tronco.position.y = 8; arbol.add(tronco);
    const nucleo = new THREE.Mesh(_gtRaizGeo, new THREE.MeshBasicMaterial({ color: '#d8ffe8', toneMapped: false })); nucleo.scale.set(.45, 16, .45); nucleo.position.y = 8; arbol.add(nucleo);
    const ramas = [];
    for (let i = 0; i < 9; i++) {
      const piv = new THREE.Group(), an = i / 9 * TAU + rand(-.2, .2);
      piv.position.y = 9 + (i % 3) * 2.2; piv.rotation.y = an;
      const r = new THREE.Mesh(_gtRaizGeo, glowMat(i % 2 ? GT_ORO : col, .5)); r.scale.set(.45, .45, 6 - (i % 3)); r.position.z = r.scale.z / 2; piv.add(r);
      piv.rotation.x = -.35 - (i % 3) * .15; arbol.add(piv); ramas.push(piv);
    }
    arbol.userData.ramas = ramas;
    scene.add(arbol);
    let last = G.time;
    addFx(new THREE.Object3D(), DUR - T_CLAVA + .5, (x, k) => {
      const dt = Math.min(.05, G.time - last); last = G.time;
      const tt = k * (DUR - T_CLAVA + .5), crece = 1 - Math.pow(1 - Math.min(1, tt / .7), 3), fade = tt > DUR - T_CLAVA ? 1 - (tt - (DUR - T_CLAVA)) / .5 : 1;
      arbol.scale.set(Math.max(.01, fade), Math.max(.01, crece), Math.max(.01, fade));
      for (const r of ramas) r.scale.z = Math.max(.01, crece);
      arbol.traverse(n => { if (n.material && n.material.opacity != null && n.material.transparent) n.material.opacity = .55 * fade; });
      if (Math.random() < dt * 40 * fade) { const an = rand(0, TAU), rr = rand(1, 6), y = rand(9, 15); emit(p.x + Math.cos(an) * rr, p.y + y, p.z + Math.sin(an) * rr, rand(-.5, .5), rand(-1.5, -.4), rand(-.5, .5), Math.random() < .4 ? GT_ORO : col, rand(.08, .14), rand(.6, 1.1), .2, 1); }
    }, () => { if (arbol) { scene.remove(arbol); arbol.traverse(n => { if (n.material && n.material !== matR) n.material.dispose(); }); arbol = null; } });
  };

  startAction(f, {
    name: 'gtYggdrasil', bbClip: 'a4_yggdrasil', bbStart: 0, dur: DUR, aim: true, noControl: true, speedMul: 0, armor: true,
    onNet: gtNetCristal,
    start: () => { f.iframes = Math.max(f.iframes, DUR); },
    steps: [
      { at: .4, fn: () => { try { sfx('an_elec_charge', f.pos, .8); } catch (e) { } } },
      { at: T_CLAVA, fn: () => {
        const p = front(f, 1.2, 0); p.y = groundAt(p.x, p.z, f.pos.y + 1);
        gtImpacto(new V3(p.x, p.y + .8, p.z), 1);
        ringAt(new V3(p.x, p.y + .1, p.z), col, RADIO * .6, .7, 'flat'); ringAt(new V3(p.x, p.y + .1, p.z), GT_ORO, RADIO * .35, .5, 'flat');
        try { crackDecal(p, 4); sfx('heavy', p, 1); sfx('an_explosion', p, .7); } catch (e) { }
        if (local) { G.shake = Math.max(G.shake || 0, .6); G.fovKick = Math.max(G.fovKick || 0, 6); }
        crearArbol();
        presos = enemiesOf(f).filter(g => g.alive && !g.isBoss && dist2d(f, g) < RADIO).sort((a, b) => dist2d(f, a) - dist2d(f, b)).slice(0, o.max || 6);
        for (const g of presos) {
          raizEn(g);
          gtHitMarca(f, g, { dmg: o.dmgRaiz || 4, kb: 0, up: 0, stun: 1.6, guardBreak: true, color: col, hitstop: .04, shake: .2, noRC: true, dir: new V3(g.pos.x - f.pos.x, 0, g.pos.z - f.pos.z).normalize() }, 1, o.remate || 24);
          if (!g.remote) grabVictimStart(f, g, 'a4_raices_victima', 1.8);
        }
      } },
      { at: T_APRIETA, fn: () => {
        if (local) { G.shake = Math.max(G.shake || 0, .8); G.slowT = Math.max(G.slowT || 0, .1); }
        try { VFXTSB.impactFrames(col); sfx('boom', f.pos, 1); } catch (e) { }
        soltarTodos();
        for (const h of raices) {
          const g = h.g, c = new V3(h.base.x, h.base.y + 1.4, h.base.z);
          gtFragmentos(c, 22, 6, { dur: 1.3 }); sphereFlash(c, col, 1.8, .25);
          if (!g.alive) continue;
          const D = new V3(g.pos.x - f.pos.x, 0, g.pos.z - f.pos.z); if (D.lengthSq() < 1e-4) D.copy(fwd(f.yaw)); D.normalize();
          if (gtRematar(f, g, D, o.remate || 24, { gb: true })) continue;
          applyHit(f, g, { dmg: o.dmg || 16, kb: 6, up: 11, ragdoll: 1.6, guardBreak: true, dir: D, color: col, hitstop: .12, shake: .6, sound: 'heavy' });
          gtGolpe(c, true);
        }
      } },
    ],
    postPose: (a, t) => {
      if (t < T_CLAVA || t >= T_APRIETA) return;
      const k = Math.min(1, (t - T_CLAVA) / .35);
      for (const h of raices) if (h.g.alive) gtVicT(h.g, t), gtSujetar(h.g, new V3(h.base.x + Math.sin(G.time * 23) * .04, h.base.y + k * 1.3, h.base.z), null);
    },
    onEnd: () => { soltarTodos(); if (f.spear) f.spear.visible = true; later(.8, () => { matR.dispose(); matV.dispose(); }); },
  });
});

/* ===== personajes/gato/Skills/Ulti/Code/despertar_gato.js ===== */
/* Despertar de elGatopro300 (activación de la ulti) · movimiento: gatoDespertar
   game.js lo usa solo al activar la ulti (busca MOVES[id + 'Despertar']).
   Estilo battlegrounds: en el mismo mapa, con cámara propia (solo para quien la activa) y efectos en capas.
   Tiempos = clip despertar_activacion (tools/autor_gato_anime.py):
     0.00 guardia · 0.32 tridente vertical delante, cabeza baja
     0.32–1.24 carga: baja la luz, llamas verdes suben en espiral, runas doradas en el piso, la corona brilla
     1.24 se encoge · 1.36 ESTALLIDO: tridente al cielo, columna de luz, aparecen seis ilusiones en círculo
     1.36–2.10 las ilusiones lo rodean · 2.10 se rompen en cristales · 2.80 empieza el despertar */
CF.mover('gatoDespertar', function (f) {
  try { javiActivateVoice(f, true); } catch (e) { }
  const COL = GT_COL, DUR = 2.8, T_BOOM = 1.36, T_ROMPE = 2.1;
  gtEquipar(f, 'tridente');
  f.vel.x = f.vel.z = 0; f.blocking = false;
  f.iframes = Math.max(f.iframes, DUR + .35);
  const local = !!f.isPlayer;
  const atm = { hemi: HEMI.intensity, sun: sun.intensity };
  const flags = {}, ilus = [];
  const once = (k, t, T) => { if (!flags[k] && t >= T) { flags[k] = true; return true; } return false; };
  const brillo = v => { if (f.model && f.model.mats) f.model.mats.forEach(m => { if (m.emissive) m.emissive.set(COL).multiplyScalar(v); }); };
  const corona = () => { const p = chestOf(f); p.y += .95; return p; };

  // ---------- cámara (igual que la de Redbird, con otros planos) ----------
  const _p = new V3(), _l = new V3();
  const ez = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3), sm = k => { const u = clamp(k, 0, 1); return u * u * (3 - 2 * u); };
  const place = (ang, d, h, lookH) => {
    const F = fwd(f.yaw), R = rightOf(f.yaw), c = Math.cos(ang), s = Math.sin(ang);
    _p.set(f.pos.x + (F.x * c + R.x * s) * d, f.pos.y + h, f.pos.z + (F.z * c + R.z * s) * d);
    _l.set(f.pos.x, f.pos.y + lookH, f.pos.z);
  };
  const fit = () => {
    const gy = groundAt(_p.x, _p.z, f.pos.y + 1.8);
    if (gy > f.pos.y + 1.2) _p.lerpVectors(_l, _p, .35);
    else if (_p.y < gy + .25) _p.y = gy + .25;
    const wt = citySegment(_l, _p, .25, true);
    if (wt < 1) _p.lerpVectors(_l, _p, Math.max(.28, wt - .06));
  };
  const shot = t => {
    if (t < 1.24) { const k = sm(t / 1.24); place(-.5 + k * .3, 6 - k * 2, 1.0 + k * .5, 1.4 + k * .3); return 44 - k * 8; }   // gira despacio desde abajo
    if (t < T_BOOM) { const k = ez((t - 1.24) / .12); place(-.2, 4 - k * .6, 1.7, 1.85); return 34 - k * 4; }                // la corona
    if (t < T_ROMPE) { const k = ez((t - T_BOOM) / .3), k2 = sm((t - T_BOOM) / (T_ROMPE - T_BOOM)); place(-.2 + k2 * .5, 2.5 + k * 6, .4 + k * .6, 1.8 + k * 1.2); return 32 + k * 30; }   // contrapicado amplio con las ilusiones
    const k = sm((t - T_ROMPE) / (DUR - T_ROMPE)), pitch = .22, dG = cam.dist * Math.cos(pitch), hG = 1.7 + Math.sin(pitch) * cam.dist;
    const a0 = .3, a1 = Math.PI;
    place(a0 + (a1 - a0) * k, 8.5 + (dG - 8.5) * k, 1 + (hG - 1) * k, 3 + (1.7 - 3) * k); return 62 + (cam.fov - 62) * k;
  };
  if (local) {
    document.body.classList.add('cine');
    G.camScript = {
      fn(dt) {
        const a = f.action;
        if (!f.alive || !a || a.name !== 'gtAwaken') return false;
        let fov = shot(a.t); fit();
        if (G.shake > 0) { const s = G.shake * .3; _p.x += rand(-s, s); _p.y += rand(-s, s); _p.z += rand(-s, s); G.shake = Math.max(0, G.shake - dt * 2.2); }
        fov += G.fovKick; G.fovKick = Math.max(0, G.fovKick - dt * 13);
        camera.position.copy(_p); camera.up.set(0, 1, 0); camera.lookAt(_l);
        if (CAMFX.roll) camera.rotateZ(CAMFX.roll);
        fov = clamp(fov, 18, 100); cam.fov = fov; camera.fov = fov; camera.updateProjectionMatrix();
        return true;
      },
      cleanup() { document.body.classList.remove('cine'); cam.yaw = f.yaw; cam.pitch = .22; },
    };
  }

  startAction(f, {
    name: 'gtAwaken', bbClip: 'despertar_activacion', bbStart: 0, dur: DUR,
    noControl: true, armor: true, speedMul: 0, eyes: false,
    tick(a, t, dt) {
      f.vel.x = f.vel.z = 0;
      a.eyes = t >= .32;
      const gy = groundAt(f.pos.x, f.pos.z, f.pos.y + .5);
      if (t < T_BOOM) {
        const k = clamp((t - .32) / (T_BOOM - .32), 0, 1);
        if (local) { HEMI.intensity = atm.hemi * (1 - .55 * k); sun.intensity = atm.sun * (1 - .65 * k); G.shake = Math.max(G.shake, t > .32 ? .03 + k * .07 : 0); }
        brillo(.03 + k * .14);
        if (once('carga', t, .32)) { try { sfx('an_elec_charge', f.pos, .8); sfx('tp', f.pos, .6); } catch (e) { } ringAt(new V3(f.pos.x, gy + .06, f.pos.z), GT_ORO, 2.6, .5, 'flat'); }
        // llamas verdes que suben en espiral
        if (t > .32) for (let i = 0; i < 2; i++) if (Math.random() < dt * (30 + 70 * k)) {
          const an = t * 7 + i * Math.PI + rand(-.3, .3), r = 1.3 - k * .4;
          emit(f.pos.x + Math.cos(an) * r, gy + rand(0, .4), f.pos.z + Math.sin(an) * r, -Math.sin(an) * 1.5, rand(2.5, 4.5) * (1 + k), Math.cos(an) * 1.5, Math.random() < .25 ? GT_ORO : Math.random() < .5 ? COL : GT_GLOW, rand(.1, .18), rand(.45, .7), -.2, 1.4);
        }
        // la corona junta la energía
        if (t > .6 && Math.random() < dt * 30 * k) { const c = corona(), an = rand(0, TAU), r = rand(1.2, 2.4), p = new V3(c.x + Math.cos(an) * r, c.y + rand(-.6, 1), c.z + Math.sin(an) * r), v = c.clone().sub(p).multiplyScalar(3.4); emit(p.x, p.y, p.z, v.x, v.y, v.z, Math.random() < .4 ? '#ffffff' : GT_ORO, rand(.05, .09), .3, 0, 0); }
        if (once('pulso', t, .9)) { ringAt(new V3(f.pos.x, gy + .06, f.pos.z), COL, 3.4, .4, 'flat'); if (local) G.shake = Math.max(G.shake, .15); }
        if (once('brillo', t, 1.2)) { try { animeEyeGlint(corona(), '#ffffff', .3); sfx('tsb_glint', f.pos, 1); } catch (e) { } }
        return;
      }
      if (once('boom', t, T_BOOM)) {
        const P0 = new V3(f.pos.x, gy, f.pos.z);
        try { VFXTSB.explosion(P0, { scale: 1.1, pal: 'gato', frameCol: COL }); } catch (e) { }
        lightColumn(P0, COL, 40, { r: 1.5, dur: .9 });
        gtFragmentos(new V3(P0.x, P0.y + 1.2, P0.z), 40, 9, { dur: 1.6 });
        ringAt(new V3(P0.x, P0.y + .08, P0.z), GT_ORO, 5, .5, 'flat');
        try { sfx('ult', f.pos, 1); sfx('an_shing', f.pos, 1); } catch (e) { }
        if (local) { G.shake = Math.max(G.shake, .7); G.fovKick = Math.max(G.fovKick || 0, 10); G.slowT = Math.max(G.slowT || 0, .12); }
        // seis ilusiones aparecen alrededor
        for (let i = 0; i < 6; i++) {
          const an = f.yaw + i / 6 * TAU + Math.PI / 6, p = new V3(f.pos.x + Math.sin(an) * 3.2, 0, f.pos.z + Math.cos(an) * 3.2);
          p.y = groundAt(p.x, p.z, f.pos.y + 1);
          ilus.push(gtIlusion(f, p, an + Math.PI, T_ROMPE - T_BOOM + .3, { op: .5 }));
        }
        try {
          const tt = $('cinetitle'); tt.style.setProperty('--cc', COL);
          $('ctwho').textContent = `${f.ch.name.toUpperCase()} · ${f.ch.title.toUpperCase()}`; $('ctult').textContent = f.ch.ult.n.toUpperCase();
          if (local) { tt.classList.remove('show'); void tt.offsetWidth; tt.classList.add('show'); }
        } catch (e) { }
        for (const g of enemiesOf(f)) {
          if (!g.alive || g.isBoss) continue;
          const dx = g.pos.x - f.pos.x, dz = g.pos.z - f.pos.z, d = Math.hypot(dx, dz);
          if (d > 7) continue;
          const dir = d > 1e-3 ? new V3(dx / d, 0, dz / d) : fwd(f.yaw);
          if (g.remote) applyHit(f, g, { dmg: 1, kb: 15, up: 5, ragdoll: .8, guardBreak: true, color: COL, dir });
          else { g.vel.x = dir.x * 15; g.vel.z = dir.z * 15; g.vel.y = Math.max(g.vel.y, 5); g.onGround = false; g.blocking = false; startRagdoll(g, .8); }
        }
      }
      if (local) { const k = clamp((t - T_BOOM) / 1.1, 0, 1); HEMI.intensity = atm.hemi * (.45 + .55 * k); sun.intensity = atm.sun * (.35 + .65 * k); }
      const prevAwak = f.awak; f.awak = Math.max(f.awak, 1); updateAura(f, dt, t); f.awak = prevAwak;
      if (t < T_ROMPE) {
        brillo(.3 + .12 * Math.sin(t * 22));
        if (local) G.shake = Math.max(G.shake, .12);
        if (Math.random() < dt * 30) { const an = rand(0, TAU), r = rand(.6, 3); emit(f.pos.x + Math.cos(an) * r, gy + .1, f.pos.z + Math.sin(an) * r, 0, rand(3, 7), 0, Math.random() < .5 ? COL : GT_ORO, rand(.08, .15), rand(.5, .9), .3, 1); }
      }
      if (once('rompe', t, T_ROMPE)) { for (const h of ilus) h.romper(6); try { sfx('an_shing', f.pos, 1); } catch (e) { } if (local) G.shake = Math.max(G.shake, .35); }
      if (t > T_ROMPE) brillo(.12 * (1 - (t - T_ROMPE) / (DUR - T_ROMPE)));
    },
    onEnd() {
      brillo(0);
      for (const h of ilus) if (h.vivo) h.romper(3);
      if (local) { HEMI.intensity = atm.hemi; sun.intensity = atm.sun; try { $('cinetitle').classList.remove('show'); } catch (e) { } }
      if (f.alive) { runUlt(f, true); G.fovKick = Math.max(G.fovKick || 0, 7); }
    },
  });
});

/* ===== personajes/sekza/Skills/Code/00_SekzaFX/sekFx.js ===== */
/* Efectos compartidos de Sekza (Garra del Cielo): plumas que vuelan, mordiscos, presas en la boca y fauces gigantes.
   La boca de la cabeza con bisagra la abren las animaciones (pista `boca`) o el código con sekBoca(). */
const SEK_COL = '#ffb020', SEK_ROJO = '#ff4d2e', SEK_PLUMA = '#fff3d6', SEK_CIELO = '#7fd4ff';
const _skPlumaGeo = (() => { const g = new THREE.ConeGeometry(.1, .8, 4); g.rotateX(Math.PI / 2); g.scale(1, .3, 1); g.userData.shared = true; return g; })();
const _skCaja = new THREE.BoxGeometry(1, 1, 1); _skCaja.userData.shared = true;
const _skDiente = (() => { const g = new THREE.ConeGeometry(.22, .7, 4); g.userData.shared = true; return g; })();

// abre la boca desde el código (ángulo en radianes, durante `dur` segundos)
function sekBoca(f, ang = 1.2, dur = .3) { f.bocaAbre = ang; f.bocaHasta = G.time + dur; }
function sekGolpe(f, g, o) { return applyHit(f, g, Object.assign({ color: SEK_COL }, o)); }
function sekImpacto(p, s = 1) { try { VFXTSB.impactFrames(SEK_COL); VFXTSB.small(new V3(p.x, p.y - .6, p.z), { scale: 1.2 * s }); } catch (e) { } }
// punto delante de la boca (donde queda la presa)
function sekBocaPos(f, d = 1.15, h = .25) { const F = fwd(f.yaw); return new V3(f.pos.x + F.x * d, f.pos.y + h, f.pos.z + F.z * d); }
// sujeta a la presa en un punto (solo si la controla esta máquina)
function sekSujetar(g, p, yaw) {
  if (!g || !g.alive || g.remote) return;
  g.pos.copy(p); g.vel.set(0, 0, 0); g.onGround = false;
  if (yaw != null) g.yaw = yaw;
  if (g.model && g.model.root) { g.model.root.position.copy(g.pos); g.model.root.rotation.y = g.yaw; }
}
// el rival más cercano dentro de `r` (y opcionalmente dentro de un cono de `cono` radianes respecto a `yaw`)
function sekPresa(f, r, yaw, cono) {
  let best = null, bd = r;
  for (const g of enemiesOf(f)) {
    if (!g.alive || g.isBoss) continue;
    const d = dist2d(f, g); if (d > bd) continue;
    if (cono != null) { const a = Math.atan2(g.pos.x - f.pos.x, g.pos.z - f.pos.z), da = Math.atan2(Math.sin(a - yaw), Math.cos(a - yaw)); if (Math.abs(da) > cono) continue; }
    bd = d; best = g;
  }
  return best;
}

// pluma filosa: vuela (si `homing`, persigue a `tg`) y corta al primer rival que toca
function sekPluma(f, p0, dir, o = {}) {
  const mat = new THREE.MeshBasicMaterial({ color: o.color || SEK_PLUMA, toneMapped: false });
  const m = new THREE.Mesh(_skPlumaGeo, mat); m.position.copy(p0);
  const v = dir.clone().normalize().multiplyScalar(o.vel || 24); let vivo = true, last = G.time;
  addFx(m, o.dur || 1.2, () => {
    if (!vivo) { m.visible = false; return; }
    const dt = Math.min(.05, G.time - last); last = G.time;
    if (o.tg && o.tg.alive && o.homing) { const to = chestOf(o.tg).sub(m.position).normalize().multiplyScalar(v.length()); v.lerp(to, Math.min(1, dt * o.homing)); }
    if (o.grav) v.y -= o.grav * dt;
    m.position.addScaledVector(v, dt); m.lookAt(m.position.clone().add(v));
    if (Math.random() < .55) emit(m.position.x, m.position.y, m.position.z, 0, 0, 0, o.estela || SEK_COL, .05, .22, 0, 1);
    if (m.position.y < groundAt(m.position.x, m.position.z, m.position.y + 1) + .05) {
      vivo = false; burst(m.position, 4, SEK_PLUMA, 3, .05, .2, .2); if (o.alSuelo) o.alSuelo(m.position.clone()); return;
    }
    if (f.remote) return;
    for (const g of enemiesOf(f)) {
      if (!g.alive || (o.ya && o.ya.has(g))) continue;
      if (chestOf(g).distanceTo(m.position) < .75 + (g.hitR || 0)) {
        if (o.ya) o.ya.add(g);
        sekGolpe(f, g, Object.assign({ dmg: 3, kb: 3, up: 2, dir: v.clone().setY(0).normalize(), hitstop: .03, shake: .12 }, o.hit));
        burst(m.position, 7, SEK_COL, 5, .06, .3, .2); vivo = false; return;
      }
    }
  }, () => mat.dispose());
  return m;
}

// onda del rugido: anillo que sale de la boca y se agranda hacia adelante
function sekOnda(p, yaw, col = SEK_CIELO, vel = 16, dur = .5) {
  const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .7, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  const m = new THREE.Mesh(new THREE.TorusGeometry(.6, .07, 6, 28), mat), F = fwd(yaw);
  m.position.copy(p); m.rotation.y = yaw;
  addFx(m, dur, (o, k) => { m.position.set(p.x + F.x * vel * dur * k, p.y, p.z + F.z * vel * dur * k); m.scale.setScalar(1 + k * 7); mat.opacity = .7 * (1 - k); },
    () => { m.geometry.dispose(); mat.dispose(); });
}

// fauces gigantes: dos mandíbulas con dientes (abajo y arriba) que se cierran sobre un punto. Devuelve { grp, abrir(k) }
function sekFauces(escala = 1) {
  const grp = new THREE.Group(), encia = new THREE.MeshBasicMaterial({ color: '#7a1020' }), lab = new THREE.MeshBasicMaterial({ color: '#2a0a10' }), di = new THREE.MeshBasicMaterial({ color: '#fff6e8' });
  const mand = (arriba) => {
    const m = new THREE.Group(), s = arriba ? -1 : 1;
    const base = new THREE.Mesh(_skCaja, encia); base.scale.set(5.2, .9, 4.2); m.add(base);
    const borde = new THREE.Mesh(_skCaja, lab); borde.scale.set(5.6, .5, 4.6); borde.position.y = -s * .55; m.add(borde);
    const pon = (x, z) => { const d = new THREE.Mesh(_skDiente, di); d.position.set(x, s * .75, z); if (arriba) d.rotation.x = Math.PI; m.add(d); };
    for (let i = 0; i < 7; i++) pon(-2.25 + i * .75, 1.75);
    for (let i = 0; i < 4; i++) { pon(-2.25, 1 - i * .85); pon(2.25, 1 - i * .85); }
    grp.add(m); return m;
  };
  const abajo = mand(false), arriba = mand(true);
  grp.scale.setScalar(escala);
  return { grp, abajo, arriba, mats: [encia, lab, di], abrir(k) { abajo.position.y = 0; arriba.position.y = 1.8 + k * 5.5; arriba.rotation.x = -k * .35; } };
}

// alas durante una habilidad (aunque no esté despierta): tramos [[desde, hasta, animación], ...] en el tiempo de la acción
function sekAlas(f, t, tramos) { let an = null; for (const r of tramos) if (t >= r[0] && t < r[1]) { an = r[2]; break; } f.alasAnim = an; }
// víctima agarrada: su clip *_victima va en el tiempo de la habilidad
function sekVicIni(f, g, clip, stun) { if (g && g.alive && !g.remote && !g.isBoss) { grabVictimStart(f, g, clip, stun); return true; } return false; }
function sekVicT(g, t) { if (g && g.choreTrack && !g.remote) g.choreTime = t; }
function sekVicFin(f, g) { if (g && !g.remote && g.cineLock === f) grabVictimRelease(f, g); }

/* ===== personajes/sekza/Skills/Code/Devorador/sekDevorar.js ===== */
/* Despertar 2: Devorador · personaje: sekza · movimiento: sekDevorar
   Salta sobre el rival más cercano con la boca abierta al máximo y, si lo atrapa, lo mastica tres veces y lo escupe lejos.
   Si no atrapa a nadie, solo cae mordiendo el aire. Tiempos = animación a2_devorar (1.8 s):
   salto .26-.5 · mordida .52 · mascadas .8 / 1.05 / 1.3 · escupe 1.52. */
CF.mover('sekDevorar', function (f, o) {
  const yaw = aimYawFor(f), F = fwd(yaw);
  const tg = sekPresa(f, o.range || 9, yaw, 1.4);
  const ini = f.pos.clone();
  const dst = tg ? tg.pos.clone().addScaledVector(new V3(ini.x - tg.pos.x, 0, ini.z - tg.pos.z).normalize(), 1.1) : new V3(f.pos.x + F.x * 4, f.pos.y, f.pos.z + F.z * 4);
  dst.y = groundAt(dst.x, dst.z, dst.y + 2);
  let presa = null;
  const masca = (n) => {
    if (!presa || !presa.alive) return;
    sekGolpe(f, presa, { dmg: o.dmgMasca || 4, stun: .7, kb: 0, up: 0, guardBreak: true, hitstop: .06, shake: .25, noRC: n < 2 });
    burst(chestOf(presa), 10, SEK_ROJO, 6, .07, .3, .2); popText(chestOf(presa), ['ÑAM', 'ÑAM', '¡ÑAM!'][n], SEK_ROJO, 18 + n * 3);
    try { sfx('an_hit_mid', presa.pos, .9); } catch (e) { }
    if (f.isPlayer) G.shake = Math.max(G.shake || 0, .2 + n * .1);
  };
  startAction(f, {
    name: 'sekDevorar', bbClip: 'a2_devorar', bbStart: 0, dur: 1.8, aim: false, noControl: true, speedMul: 0, armor: true,
    start: () => { f.iframes = Math.max(f.iframes, .55); },
    steps: [
      { at: .26, fn: () => { ringAt(new V3(ini.x, ini.y + .1, ini.z), SEK_COL, 2, .35); try { sfx('whoosh', f.pos, 1); } catch (e) { } } },
      { at: .52, fn: () => {
        const p = sekBocaPos(f, 1.2, 1);
        try { sfx('m1_4', p, 1); sfx('heavy', p, .7); } catch (e) { }
        burst(p, 12, '#ffffff', 7, .07, .35, .2);
        if (f.remote) return;
        if (tg && tg.alive && dist2d(f, tg) < 2.6 + (tg.hitR || 0)) {
          presa = tg; sekVicIni(f, presa, 'a2_devorar_victima', 2);
          sekGolpe(f, presa, { dmg: o.dmg || 6, stun: 1.2, kb: 0, up: 0, guardBreak: true, hitstop: .12, shake: .45 });
          sekImpacto(chestOf(presa), 1); popText(chestOf(presa), '¡ATRAPADO!', SEK_COL, 20);
        }
      } },
      { at: .80, fn: () => masca(0) },
      { at: 1.05, fn: () => masca(1) },
      { at: 1.30, fn: () => masca(2) },
      { at: 1.52, fn: () => {
        sekVicFin(f, presa);
        if (!presa || !presa.alive) return;
        const D = fwd(f.yaw);
        burst(sekBocaPos(f, 1.3, 1.6), 18, SEK_ROJO, 9, .08, .4, .2); sekOnda(sekBocaPos(f, 1, 1.6), f.yaw, SEK_ROJO, 12, .4);
        try { sfx('tsb_boom_epic', f.pos, .7); } catch (e) { }
        sekGolpe(f, presa, { dmg: o.dmgEscupe || 8, kb: 20, up: 9, ragdoll: 1.4, guardBreak: true, dir: D, hitstop: .1, shake: .5 });
        presa = null;
      } },
    ],
    tick: (a, t, dt) => {
      sekAlas(f, t, [[.18, .55, 'dive'], [1.42, 1.62, 'flap']]);
      sekVicT(presa, t);
      if (f.remote) return;
      if (t >= .26 && t <= .5) {   // salto en arco hasta la presa
        const u = (t - .26) / .24;
        f.pos.set(ini.x + (dst.x - ini.x) * u, ini.y + (dst.y - ini.y) * u + 3.2 * Math.sin(u * Math.PI), ini.z + (dst.z - ini.z) * u);
        f.vel.set(0, 0, 0); f.onGround = false;
        if (tg && tg.alive) f.yaw = yawTo(f, tg);
      }
      if (presa && t > .52 && t < 1.52) {
        const nod = Math.max(0, Math.sin((t - .52) * TAU / .25)) * .25;   // sube y baja con cada mascada
        sekSujetar(presa, sekBocaPos(f, 1.25, .35 + nod), f.yaw + Math.PI);
      }
    },
    onEnd: () => { f.alasAnim = null; sekVicFin(f, presa); presa = null; },
  });
});

/* ===== personajes/sekza/Skills/Code/Fauces del Cielo/sekFauces.js ===== */
/* Despertar 4: Fauces del Cielo · personaje: sekza · movimiento: sekFauces
   Levanta las garras al cielo y unas fauces gigantes salen del suelo alrededor del rival (o adelante): la mandíbula de
   arriba baja abierta siguiéndolo y se cierra de golpe cuando Sekza baja las garras. Rompe la guardia y lo lanza.
   Tiempos = animación a4_fauces (1.5 s): salen en .3, muerden en .9. */
CF.mover('sekFauces', function (f, o) {
  const yaw = aimYawFor(f), F = fwd(yaw), tg = sekPresa(f, o.range || 25, yaw, 1.4);
  const c = tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 10, f.pos.y, f.pos.z + F.z * 10);
  c.y = groundAt(c.x, c.z, c.y + 2);
  const T_SALE = .3, T_MUERDE = .9, RAD = o.radio || 2.6;
  let J = null, cerro = false, presa = null;
  startAction(f, {
    name: 'sekFauces', bbClip: 'a4_fauces', bbStart: 0, dur: 1.5, aim: true, noControl: true, speedMul: 0, armor: true,
    steps: [
      { at: .1, fn: () => { try { sfx('tsb_charge', f.pos, .9); } catch (e) { } } },
      { at: T_SALE, fn: () => {
        J = sekFauces(o.escala || 1);
        J.grp.position.copy(c); J.grp.rotation.y = Math.atan2(f.pos.x - c.x, f.pos.z - c.z);
        ringAt(new V3(c.x, c.y + .08, c.z), SEK_ROJO, 3.4, .5); burst(new V3(c.x, c.y + .3, c.z), 20, '#5a2a14', 8, .1, .5, -.3);
        try { sfx('an_debris', c, 1); } catch (e) { }
        let t0 = G.time;
        addFx(J.grp, 1.5 - T_SALE, (g, k) => {
          const t = G.time - t0 + T_SALE;
          if (!cerro && tg && tg.alive && !f.remote) { c.x += (tg.pos.x - c.x) * .06; c.z += (tg.pos.z - c.z) * .06; }   // la sigue un poco
          g.position.x = c.x; g.position.z = c.z;
          const sube = Math.min(1, (t - T_SALE) / .18);
          g.position.y = c.y - 1.8 * (1 - sube) - (t > 1.25 ? (t - 1.25) * 9 : 0);
          J.abrir(t < T_MUERDE - .04 ? Math.min(1, (t - T_SALE) / .25) : Math.max(0, 1 - (t - (T_MUERDE - .04)) / .05));
        }, () => { J.mats.forEach(m => m.dispose()); });
      } },
      { at: .45, fn: () => {   // si el rival quedó dentro de las fauces, queda atrapado (forcejea mirando la mandíbula de arriba)
        if (!f.remote && tg && tg.alive && !tg.cineLock && Math.hypot(tg.pos.x - c.x, tg.pos.z - c.z) < RAD + (tg.hitR || 0) && sekVicIni(f, tg, 'a4_fauces_victima', 1)) presa = tg;
      } },
      { at: T_MUERDE, fn: () => {
        cerro = true; sekVicFin(f, presa); presa = null;
        const p = new V3(c.x, c.y + 1.4, c.z);
        sekImpacto(p, 1.3); sphereFlash(p, SEK_ROJO, 2.4, .2); burst(p, 30, '#ffffff', 10, .1, .5, .1); burst(p, 20, SEK_ROJO, 8, .1, .5, .2);
        ringAt(new V3(c.x, c.y + .1, c.z), SEK_COL, 4.5, .5);
        try { sfx('tsb_boom_epic', p, 1); sfx('m1_4', p, 1); } catch (e) { }
        if (f.isPlayer) G.shake = Math.max(G.shake || 0, .6);
        if (!f.remote) for (const g of enemiesOf(f)) {
          if (!g.alive || Math.hypot(g.pos.x - c.x, g.pos.z - c.z) > RAD + (g.hitR || 0)) continue;
          sekGolpe(f, g, { dmg: o.dmg || 13, stun: .6, kb: 6, up: 14, ragdoll: 1.3, guardBreak: true, dir: new V3(g.pos.x - f.pos.x, 0, g.pos.z - f.pos.z).normalize(), hitstop: .14, shake: .6 });
          popText(chestOf(g), '¡CRUNCH!', SEK_ROJO, 24);
        }
      } },
    ],
    tick: (a, t) => {
      sekAlas(f, t, [[.3, .95, 'soar']]);
      if (presa) { sekVicT(presa, t); sekSujetar(presa, new V3(c.x, c.y + .45, c.z), Math.atan2(f.pos.x - c.x, f.pos.z - c.z)); }
    },
    onEnd: () => { f.alasAnim = null; sekVicFin(f, presa); presa = null; },
  });
});

/* ===== personajes/sekza/Skills/Code/Lluvia de Plumas/sekLluvia.js ===== */
/* Despertar 1: Lluvia de Plumas · personaje: sekza · movimiento: sekLluvia
   Despega, se queda suspendida aleteando sobre el campo y cada aletazo suelta plumas filosas que caen del cielo sobre
   la zona del rival (o adelante). Tiempos = animación a1_lluvia (1.5 s): arriba de .3 a 1.3. */
CF.mover('sekLluvia', function (f, o) {
  const yaw = aimYawFor(f), F = fwd(yaw), tg = sekPresa(f, o.range || 20, yaw, 1.3);
  const zona = tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 8, f.pos.y, f.pos.z + F.z * 8);
  const ZR = o.radio || 5, y0 = f.pos.y, ya = new Set();
  let siguiente = .4;
  startAction(f, {
    name: 'sekLluvia', bbClip: 'a1_lluvia', bbStart: 0, dur: 1.5, aim: false, noControl: true, speedMul: 0, armor: true,
    steps: [
      { at: .26, fn: () => { ringAt(new V3(f.pos.x, f.pos.y + .1, f.pos.z), SEK_COL, 2.6, .4); burst(f.pos.clone(), 16, SEK_PLUMA, 7, .07, .4, -.1); try { sfx('tsb_whoosh', f.pos, 1); } catch (e) { } } },
      { at: .5, fn: () => { try { sfx('tsb_charge', f.pos, .7); } catch (e) { } ringAt(new V3(zona.x, groundAt(zona.x, zona.z, zona.y + 2) + .08, zona.z), SEK_ROJO, ZR, .9); } },
    ],
    tick: (a, t, dt) => {
      sekAlas(f, t, [[.14, .3, 'flyup'], [.3, 1.3, 'flap'], [1.3, 1.45, 'flydown']]);
      if (!f.remote) {
        const h = t < .3 ? 0 : t < .45 ? 4.5 * Math.sin((t - .3) / .15 * Math.PI / 2) : t < 1.28 ? 4.5 + Math.sin(t * 9) * .25 : 4.5 * Math.max(0, 1 - (t - 1.28) / .1);
        f.pos.y = y0 + h; f.vel.set(0, 0, 0); f.onGround = h <= 0;
      }
      if (t >= siguiente && t < 1.3) {   // cada pocos cuadros cae un puñado de plumas
        siguiente += .06;
        for (let i = 0; i < 2; i++) {
          const an = rand(0, TAU), r = Math.sqrt(Math.random()) * ZR, gx = zona.x + Math.cos(an) * r, gz = zona.z + Math.sin(an) * r;
          const p0 = new V3(gx + rand(-1, 1), groundAt(gx, gz, zona.y + 2) + 11, gz + rand(-1, 1));
          sekPluma(f, p0, new V3(gx - p0.x, -11, gz - p0.z), { vel: 26, dur: .9, ya: i ? ya : null, hit: { dmg: o.dmg || 2.2, kb: 1, up: 0, stun: .2 },
            alSuelo: (p) => { if (Math.random() < .3) ringAt(new V3(p.x, p.y + .05, p.z), SEK_COL, .8, .2); } });
        }
        if (Math.random() < .25) ya.clear();   // se puede volver a cortar a la misma víctima cada tanto
      }
    },
    onEnd: () => { f.alasAnim = null; if (!f.remote) f.vel.y = Math.min(f.vel.y, 0); },
  });
});

/* ===== personajes/sekza/Skills/Code/Mordisco Rapaz/sekMordida.js ===== */
/* Habilidad 1: Mordisco Rapaz · personaje: sekza · movimiento: sekMordida
   Se agacha abriendo la boca, sale disparada como una flecha y al primer rival que alcanza le cierra las fauces encima:
   lo sacude de lado a lado y lo tira al cielo de un cabezazo. Animaciones de BBS (películas habilidad_4_corriente*):
   - falla: h1_mordida (1.2 s). Sale a .25 s y cierra las fauces a .55 s.
   - agarra: a .55 s cambia a h1_mordida_si (1.95 s, los primeros .55 s son idénticos) y la presa usa h1_mordida_victima; la tira a 1.65 s. */
CF.mover('sekMordida', function (f, o) {
  const F0 = fwd(aimYawFor(f));
  let presa = null, mordio = false;
  const T_SALE = .25, T_MUERDE = .55, T_TIRA = 1.65, DUR_FALLA = 1.2, DUR_SI = 1.95;

  const A = {
    name: 'sekMordida', bbClip: 'h1_mordida', bbStart: 0, dur: DUR_FALLA, aim: true, noControl: true, speedMul: 0, armor: true,
    steps: [
      { at: .06, fn: () => { try { sfx('an_elec_charge', f.pos, .6); } catch (e) { } } },
      { at: T_SALE, fn: () => { f.iframes = Math.max(f.iframes, .28); try { sfx('whoosh', f.pos, 1); } catch (e) { } ringAt(new V3(f.pos.x, f.pos.y + .1, f.pos.z), SEK_COL, 1.6, .25); } },
      { at: T_MUERDE, fn: () => {
        mordio = true;
        if (presa && presa.alive) { A.bbClip = 'h1_mordida_si'; A.dur = DUR_SI; }   // agarró: sigue con la animación de la presa en la boca
        const p = sekBocaPos(f, 1.2, 1.1);
        try { sfx('an_hit_mid', p, 1); sfx('m1_4', p, .8); } catch (e) { }
        if (presa && presa.alive) {
          sekGolpe(f, presa, { dmg: o.dmg || 7, stun: .8, kb: 0, up: 0, guardBreak: true, hitstop: .1, shake: .4, dir: F0 });
          sekImpacto(chestOf(presa), .8); popText(chestOf(presa), '¡ÑAM!', SEK_ROJO, 22);
        } else hitArea(f, p, 1.4, { dmg: o.dmg || 7, kb: 5, up: 3, stun: .3, color: SEK_COL, set: new Set() });
        burst(p, 10, '#ffffff', 6, .07, .3, .2);
      } },
      ...[.75, .95, 1.15, 1.35].map(at => ({ at, fn: () => {
        if (!presa || !presa.alive) return;
        sekGolpe(f, presa, { dmg: o.dmgSacudir || 1.2, stun: .5, kb: 0, up: 0, hitstop: .03, shake: .12, noRC: true });
        burst(chestOf(presa), 5, SEK_ROJO, 4, .05, .25, .1);
      } })),
      { at: T_TIRA, fn: () => {
        sekVicFin(f, presa);
        if (!presa || !presa.alive) return;
        try { sfx('heavy', f.pos, .9); } catch (e) { }
        sekGolpe(f, presa, { dmg: o.dmgTiro || 4, kb: 3, up: 17, ragdoll: 1.1, guardBreak: true, hitstop: .08, shake: .35, dir: F0 });
        presa = null;
      } },
    ],
    tick: (a, t, dt) => {
      sekAlas(f, t, presa ? [[.2, .55, 'dive'], [1.6, 1.9, 'flap']] : [[.2, .55, 'dive'], [.75, 1.1, 'flap']]);
      sekVicT(presa, t);
      if (t >= T_SALE && t < T_MUERDE - .02 && !presa) {
        if (!f.remote) { f.vel.x = F0.x * (o.vel || 26); f.vel.z = F0.z * (o.vel || 26); }
        if (Math.random() < .9) emit(f.pos.x + rand(-.3, .3), f.pos.y + rand(.5, 1.6), f.pos.z + rand(-.3, .3), -F0.x * 2, rand(0, .5), -F0.z * 2, Math.random() < .4 ? SEK_PLUMA : SEK_COL, rand(.06, .1), .3, 0, 1);
        if (!f.remote) {   // el primero que queda delante de la boca es la presa
          const p = sekBocaPos(f, 1.1, 0);
          for (const g of enemiesOf(f)) if (g.alive && !g.isBoss && Math.hypot(g.pos.x - p.x, g.pos.z - p.z) < 1.5 + (g.hitR || 0)) { presa = g; break; }
          if (presa) { f.vel.x = f.vel.z = 0; f.yaw = yawTo(f, presa); sekVicIni(f, presa, 'h1_mordida_victima', 1.2); }
        }
      } else if (t >= T_MUERDE - .02 && !f.remote) { f.vel.x *= .6; f.vel.z *= .6; }
      if (presa && t < T_TIRA && !f.remote) {
        sekSujetar(presa, sekBocaPos(f, 1.25, mordio ? .3 : 0), f.yaw + Math.PI);   // la sacudida ya viene en la animación de la presa
      }
    },
    onEnd: () => { f.alasAnim = null; sekVicFin(f, presa); presa = null; },
  };
  startAction(f, A);
});

/* ===== personajes/sekza/Skills/Code/Picada de Halcón/sekPicada.js ===== */
/* Habilidad 2: Picada de Halcón · personaje: sekza · movimiento: sekPicada
   Marca el piso donde está el rival (o adelante), despega de un aletazo, sube encogida y cae en picada de cabeza:
   el impacto rompe la guardia y lanza a todos por el aire. Tiempos = animación h2_picada (1.3 s). */
CF.mover('sekPicada', function (f, o) {
  const yaw = aimYawFor(f), F = fwd(yaw), R = o.r || 3.2;
  const tg = sekPresa(f, o.range || 18, yaw, 1.2);
  const ini = f.pos.clone();
  const dst = tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 9, f.pos.y, f.pos.z + F.z * 9);
  dst.y = groundAt(dst.x, dst.z, dst.y + 2);
  const T_DESPEGA = .22, T_CAE = .88;
  let marca = null;

  startAction(f, {
    name: 'sekPicada', bbClip: 'h2_picada', bbStart: 0, dur: 1.3, aim: false, noControl: true, speedMul: 0, armor: true,
    steps: [
      { at: .04, fn: () => {
        // marca en el piso: un anillo que se cierra
        const mat = new THREE.MeshBasicMaterial({ color: SEK_ROJO, transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
        marca = new THREE.Mesh(new THREE.RingGeometry(R * .9, R, 40), mat); marca.rotation.x = -Math.PI / 2; marca.position.set(dst.x, dst.y + .06, dst.z);
        addFx(marca, T_CAE, (m, k) => { m.scale.setScalar(1.4 - k * .4); mat.opacity = .35 + .45 * Math.abs(Math.sin(k * 18)); }, () => { marca.geometry.dispose(); mat.dispose(); });
      } },
      { at: T_DESPEGA, fn: () => { ringAt(new V3(ini.x, ini.y + .1, ini.z), SEK_COL, 2.4, .4); burst(new V3(ini.x, ini.y + .3, ini.z), 14, SEK_PLUMA, 7, .07, .4, -.1); try { sfx('tsb_whoosh', f.pos, 1); } catch (e) { } } },
      { at: .6, fn: () => { try { sfx('whoosh', f.pos, 1.1); } catch (e) { } } },
      { at: T_CAE, fn: () => {
        const c = new V3(dst.x, dst.y + .2, dst.z);
        ringAt(c, SEK_COL, R * 1.3, .5); ringAt(c, '#ffffff', R, .35); sphereFlash(new V3(c.x, c.y + .6, c.z), SEK_COL, R * .7, .22);
        burst(c, 26, SEK_COL, 10, .12, .5, -.2); burst(c, 12, SEK_PLUMA, 8, .08, .5, -.1); sekImpacto(new V3(c.x, c.y + 1, c.z), 1.1);
        try { sfx('tsb_boom_epic', c, .9); sfx('boom', c, .7); } catch (e) { }
        if (f.isPlayer) G.shake = Math.max(G.shake || 0, .55);
        if (!f.remote) hitArea(f, new V3(c.x, c.y + .8, c.z), R, { dmg: o.dmg || 9, kb: 9, up: 12, ragdoll: 1, guardBreak: true, color: SEK_COL, hitstop: .1, shake: .5, set: new Set() });
      } },
    ],
    onEnd: () => { f.alasAnim = null; },
    tick: (a, t, dt) => {
      sekAlas(f, t, [[.1, .55, 'flyup'], [.55, .9, 'dive'], [.9, 1.15, 'flap']]);
      if (f.remote || t < T_DESPEGA || t > T_CAE) return;
      // vuelo: sube hasta 7 m y cae en picada (acelerando) sobre la marca
      const u = (t - T_DESPEGA) / (T_CAE - T_DESPEGA), sube = .55;
      const h = u < sube ? 7 * Math.sin(u / sube * Math.PI / 2) : 7 * (1 - Math.pow((u - sube) / (1 - sube), 2));
      const k = u < sube ? u * .35 / sube : .35 + .65 * Math.pow((u - sube) / (1 - sube), 1.6);
      f.pos.set(ini.x + (dst.x - ini.x) * k, ini.y + (dst.y - ini.y) * k + h, ini.z + (dst.z - ini.z) * k);
      f.vel.set(0, 0, 0); f.onGround = false;
      f.yaw = Math.atan2(dst.x - ini.x, dst.z - ini.z) || f.yaw;
      if (u > sube && Math.random() < .9) emit(f.pos.x, f.pos.y + 1, f.pos.z, rand(-.5, .5), 3, rand(-.5, .5), Math.random() < .5 ? SEK_PLUMA : SEK_COL, rand(.07, .12), .3, 0, 1);
    },
  });
});

/* ===== personajes/sekza/Skills/Code/Plumas Filosas/sekPlumas.js ===== */
/* Habilidad 3: Plumas Filosas · personaje: sekza · movimiento: sekPlumas
   Levanta las alas y de un aletazo dispara un abanico de plumas filosas que persiguen al rival más cercano del frente.
   Tiempos = animación h3_plumas (0.72 s): las plumas salen en .32. */
CF.mover('sekPlumas', function (f, o) {
  startAction(f, {
    name: 'sekPlumas', bbClip: 'h3_plumas', bbStart: 0, dur: .72, aim: true, noControl: true, speedMul: .25,
    tick: (a, t) => sekAlas(f, t, [[0, .66, 'flap']]),
    onEnd: () => { f.alasAnim = null; },
    steps: [
      { at: .12, fn: () => { try { sfx('whoosh', f.pos, .7); } catch (e) { } } },
      { at: .32, fn: () => {
        const yaw = aimYawFor(f), tg = sekPresa(f, o.range || 16, yaw, .9), n = o.n || 7, ya = new Set();
        const o0 = new V3(f.pos.x, f.pos.y + 1.4, f.pos.z);
        for (let i = 0; i < n; i++) {
          const a = yaw + (i / (n - 1) - .5) * (o.abanico || 1.1), d = new V3(Math.sin(a), rand(-.02, .08), Math.cos(a));
          sekPluma(f, o0.clone().addScaledVector(d, .6), d, { tg, homing: tg ? 3.5 : 0, vel: 22, dur: 1.1, ya: i % 2 ? ya : null, hit: { dmg: o.dmg || 2.4, kb: 2.5, up: 1.5, stun: .15 } });
        }
        burst(o0, 16, SEK_PLUMA, 7, .07, .35, .1); ringAt(new V3(f.pos.x, f.pos.y + 1.2, f.pos.z), SEK_COL, 1.8, .25);
        try { sfx('swing', f.pos, 1); sfx('slide', f.pos, .5); } catch (e) { }
      } },
    ],
  });
});

/* ===== personajes/sekza/Skills/Code/Rugido del Cielo/sekRugido.js ===== */
/* Habilidad 4: Rugido del Cielo · personaje: sekza · movimiento: sekRugido
   Toma aire echándose atrás y ruge con la boca abierta al máximo: tres ondas de sonido salen en cono, aturden a los de
   enfrente y la última los empuja lejos. Rompe la guardia. Tiempos = animación h4_rugido (1.25 s): ondas en .4 / .62 / .84. */
CF.mover('sekRugido', function (f, o) {
  const largo = o.range || 8, cono = o.cono || .62, aturdidos = [];
  const soltar = () => { for (const g of aturdidos) sekVicFin(f, g); aturdidos.length = 0; };
  const pulso = (fuerte) => {
    const yaw = f.yaw, p = new V3(f.pos.x, f.pos.y + 1.75, f.pos.z), F = fwd(yaw);
    sekOnda(p.clone().addScaledVector(F, .6), yaw, fuerte ? '#ffffff' : SEK_CIELO, 16, .5);
    for (let i = 0; i < 10; i++) emit(p.x + F.x, p.y + rand(-.3, .3), p.z + F.z, F.x * rand(8, 14) + rand(-2, 2), rand(-1, 2), F.z * rand(8, 14) + rand(-2, 2), Math.random() < .5 ? SEK_CIELO : '#ffffff', rand(.06, .12), .4, 0, 1);
    try { sfx(fuerte ? 'tsb_boom_epic' : 'an_zap', f.pos, fuerte ? .7 : .6); } catch (e) { }
    if (f.isPlayer) G.shake = Math.max(G.shake || 0, fuerte ? .45 : .2);
    if (fuerte) soltar();
    if (f.remote) return;
    for (const g of enemiesOf(f)) {
      if (!g.alive) continue;
      const dx = g.pos.x - f.pos.x, dz = g.pos.z - f.pos.z, d = Math.hypot(dx, dz);
      if (d > largo + (g.hitR || 0)) continue;
      const da = Math.atan2(Math.sin(Math.atan2(dx, dz) - yaw), Math.cos(Math.atan2(dx, dz) - yaw));
      if (Math.abs(da) > cono && d > 1.2) continue;
      const dir = new V3(dx, 0, dz).normalize();
      if (fuerte) sekGolpe(f, g, { dmg: o.dmg || 4, kb: 16, up: 6, ragdoll: .8, guardBreak: true, dir, hitstop: .08, shake: .35 });
      else {
        sekGolpe(f, g, { dmg: o.dmgPulso || 1.5, stun: .55, kb: 2, up: 0, guardBreak: true, dir, hitstop: .03, shake: .12, noRC: true });
        if (!aturdidos.includes(g) && !g.cineLock && sekVicIni(f, g, 'h4_rugido_victima', .7)) { aturdidos.push(g); g.yaw = Math.atan2(-dx, -dz); }   // se tapa los oídos
      }
    }
  };
  startAction(f, {
    name: 'sekRugido', bbClip: 'h4_rugido', bbStart: 0, dur: 1.25, aim: true, noControl: true, speedMul: 0, armor: true,
    steps: [
      { at: .1, fn: () => { try { sfx('tsb_charge', f.pos, .6); } catch (e) { } } },
      { at: .40, fn: () => pulso(false) },
      { at: .62, fn: () => pulso(false) },
      { at: .84, fn: () => pulso(true) },
    ],
    onEnd: () => { f.alasAnim = null; soltar(); },
    tick: (a, t) => {
      sekAlas(f, t, [[.34, 1.05, 'soar']]);
      for (const g of aturdidos) sekVicT(g, t);
      if (t > .4 && t < 1.0 && Math.random() < .5) { const p = sekBocaPos(f, .7, 1.75); emit(p.x, p.y, p.z, rand(-.5, .5), rand(0, .8), rand(-.5, .5), SEK_ROJO, rand(.05, .08), .25, 0, 1); }
    },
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
/* Habilidad (Despertar · Chara): Pero Se Negó  ·  personaje: rocket  ·  movimiento: rkSwarm
   Chara dispara una lluvia de 6 cuchillos rojos perseguidores mientras destella con energía de Determinación.
   Lógica Battlegrounds: cada cuchillo ARRASTRA al rival hacia Chara (iniciador a distancia: después entra Corte Infinito). */
CF.mover('rkSwarm', function (f, o) {
  const COL = '#ff1133';
  const N = o.n || 6;
  let fired = 0;
  startAction(f, {
    name: 'rkSwarm', bbClip: 'despertar_enjambre', dur: .78, speedMul: .35, aim: true, eyes: true,
    steps: [{ at: .08, fn: () => {
      ringAt(chestOf(f), COL, 2.8, .3, 'face');
      popText(chestOf(f), 'PERO SE NEGÓ', '#ff1e38', 19);
      sfx('ult', f.pos, .5);
    } }],
    tick: (a, t) => {
      const want = t < .14 ? 0 : Math.min(N, Math.floor((t - .14) / .085) + 1);
      while (fired < want) {
        const i = fired++;
        const R = rightOf(f.yaw);
        const side = (i % 2 ? 1 : -1) * (.85 + Math.floor(i / 2) * .45);
        const h = 1.25 + (i % 3) * .35;
        const from = front(f, .7, h).addScaledVector(R, side);
        burst(from, 6, COL, 4, .1, .22, 0);
        sfx('slash', f.pos, .65);
        spawnProj(f, f.yaw + side * .06, {
          color: COL, speed: 34, size: .3, long: 1.5, homing: 2.2, range: 24, from,
          onHit: g => {
            const tira = new V3(f.pos.x - g.pos.x, 0, f.pos.z - g.pos.z), lejos = tira.length() > 3.2;
            if (tira.length() > .1) tira.normalize();
            if (applyHit(f, g, { dmg: o.dmg || 2.1, stun: .55, kb: lejos ? 5.5 : 0, dir: tira, color: COL, hitstop: .03, shake: .1 }) === true) {
              const c = chestOf(g);
              slashLine(new V3(c.x - .5, c.y + .6, c.z), new V3(c.x + .5, c.y - .6, c.z), COL, .2, .16);
              impactStar(c, COL, 1.3, .16);
            }
          },
        });
      }
    },
  });
});

/* ===== personajes/rocket/Skills/Code/Gancho de Seda/rkZip.js ===== */
/* Habilidad: Paso de Determinación  ·  personaje: rocket  ·  movimiento: rkZip
   Temática Undertale (Forma Base · Alma Roja) · lógica Battlegrounds (acercamiento con agarre):
   Destella el Alma Roja y embiste. Si choca con alguien lo ATRAPA: dos cortes cruzados con el rival sujeto
   delante y una patada que lo manda a volar. Si falla, se pasa de largo y queda expuesto un instante. */
CF.mover('rkZip', function (f, o) {
  const COL = o.color || '#ff1e38';
  const tg = findTarget(f, 22);
  const DMG = o.dmg || 8;
  let presa = null, tc = 0, golpes = 0, fallo = false;
  const sujetar = (g, d) => {
    const F = fwd(f.yaw);
    g.pos.set(f.pos.x + F.x * d, Math.max(g.pos.y - .2, f.pos.y), f.pos.z + F.z * d);
    g.vel.set(0, 0, 0); g.yaw = f.yaw + Math.PI;
  };
  const golpe = i => {
    const g = presa; if (!g) return;
    const F = fwd(f.yaw), R = rightOf(f.yaw), c = chestOf(g);
    if (i < 2) {
      const s = i ? -1 : 1;
      if (g.alive) sujetar(g, 1.45);
      applyHit(f, g, { dmg: DMG * .19, stun: .8, kb: 0, dir: F, color: COL, hitstop: .05, shake: .18 });
      slashLine(new V3(c.x - R.x * 1.1 * s, c.y + .9, c.z - R.z * 1.1 * s), new V3(c.x + R.x * 1.1 * s, c.y - .8, c.z + R.z * 1.1 * s), COL, .24, .2);
      slashLine(new V3(c.x - R.x * 1.1 * s, c.y + .9, c.z - R.z * 1.1 * s), new V3(c.x + R.x * 1.1 * s, c.y - .8, c.z + R.z * 1.1 * s), '#ffffff', .12, .12);
      sfx('slash', f.pos, .85);
    } else {   // patada: suelta y manda a volar
      grabVictimRelease(f, g); presa = null;
      applyHit(f, g, { dmg: DMG * .45, kb: 14, up: 5.5, ragdoll: .9, guardBreak: true, dir: F, color: COL, hitstop: .11, shake: .42 });
      impactStar(c, COL, 2.4, .26); ringAt(c, COL, 2.8, .3, 'face');
      burst(c, 18, COL, 8, .14, .4, 0);
      sfx('hit', g.pos, 1);
    }
  };
  startAction(f, {
    name: 'rkZip', bbClip: 'habilidad_2_gancho', dur: .78, noControl: true, armor: true, aim: true,
    steps: [
      { at: .08, fn: () => {
        if (tg && tg.alive) f.yaw = yawTo(f, tg);
        ringAt(chestOf(f), COL, 2.2, .3, 'face');
        burst(chestOf(f), 14, COL, 6, .13, .32, 0);
        sfx('whoosh', f.pos, .85);
        if (typeof makePixelHeart === 'function') {   // corazón que queda atrás como rastro del dash
          const h = makePixelHeart(.9, COL);
          h.grp.position.copy(chestOf(f));
          addFx(h.grp, .42, (g, k) => { g.scale.setScalar(1 + k * .6); h.mat.opacity = .9 * (1 - k); h.hiMat.opacity = h.mat.opacity; }, h.dispose);
        }
      } },
      { at: .16, fn: () => { const F = fwd(f.yaw); f.vel.x = F.x * 34; f.vel.z = F.z * 34; if (f.onGround) f.vel.y = 3.2; } },
    ],
    tick: (a, t, dt) => {
      if (presa || golpes) {   // combo con el rival atrapado
        f.vel.x = f.vel.z = 0;
        if (presa && presa.alive) sujetar(presa, 1.45);
        const T = [.07, .22, .4];
        while (golpes < 3 && t - tc >= T[golpes]) golpe(golpes++);
        return;
      }
      if (t >= .16 && t <= .5 && !fallo) {
        if (tg && tg.alive) { f.yaw = yawTo(f, tg); const F = fwd(f.yaw); f.vel.x = F.x * 32; f.vel.z = F.z * 32; }
        if (Math.random() < dt * 40) emit(f.pos.x + rand(-.3, .3), f.pos.y + rand(.4, 1.5), f.pos.z + rand(-.3, .3), 0, .5, 0, COL, .14, .25, 0, 1);
        if (f.remote) return;
        for (const g of enemiesOf(f)) {
          if (!g.alive || g.iframes > 0 || g.cineLock || dist2d(f, g) > 2.2 || Math.abs(f.pos.y - g.pos.y) > 2.2) continue;
          const F = fwd(f.yaw), c = chestOf(g);
          const r = applyHit(f, g, { dmg: DMG * .17, stun: 1.2, kb: 0, guardBreak: true, dir: F, color: COL, hitstop: .08, shake: .3 });
          impactStar(c, COL, 1.8, .2); sfx('hit', g.pos, .8);
          if (r === true && g.alive && !g.isBoss) {
            presa = g; tc = t; golpes = 0;
            grabVictimStart(f, g, null, 1.4);
            sujetar(g, 1.45);
            f.vel.set(0, f.vel.y, 0);
            a.dur = t + .72; a.noBB = true; a.trackSrc = null;
            a.anim = [[t + .03, 'slashW', 1500], [t + .08, 'slash', 1800], [t + .16, 'slashW', 1500], [t + .23, 'slash', 1800], [t + .33, 'kick_w', 1300], [t + .41, 'kick', 1800], [t + .66, 'ninja', 600]];
            popText(c, '¡ATRAPADO!', '#ff4d6d', 17);
          } else fallo = true;
          break;
        }
      } else if (t > .5) { f.vel.x *= .86; f.vel.z *= .86; }
    },
    onEnd: () => { if (presa) { grabVictimRelease(f, presa); presa = null; } },
  });
});

/* ===== personajes/rocket/Skills/Code/Patas Lanza/rkLegStabs.js ===== */
/* Habilidad (Despertar · Chara): Corte Infinito  ·  personaje: rocket  ·  movimiento: rkLegStabs
   Lógica Battlegrounds (entrada + ráfaga atrapando): Chara se lanza hacia adelante con el Cuchillo Real.
   Si alcanza a alguien lo ATRAPA y lo mantiene delante con 6 tajos rojos en X; el último rompe guardia
   y lo manda a volar. Si no alcanza a nadie, frena y queda expuesta. */
CF.mover('rkLegStabs', function (f, o) {
  const COL = '#ff1133';
  const tg = findTarget(f, 10);
  let n = 0, presa = null, tc = -1, fallo = false;
  const sujetar = g => {
    const F = fwd(f.yaw);
    g.pos.set(f.pos.x + F.x * 1.7, Math.max(g.pos.y - .2, f.pos.y), f.pos.z + F.z * 1.7);
    g.vel.set(0, 0, 0); g.yaw = f.yaw + Math.PI;
  };
  const soltar = () => { if (presa) { grabVictimRelease(f, presa); presa = null; } };
  const tajo = (a, last) => {
    const F = fwd(f.yaw), R = rightOf(f.yaw);
    const c = presa ? chestOf(presa) : front(f, last ? 2.8 : 2.3, 1.25);
    const sg = n % 2 ? 1 : -1, w = last ? 3.2 : 2.1, h = last ? 1.8 : 1.15;
    const A = new V3(c.x - R.x * w * sg, c.y + h, c.z - R.z * w * sg), B = new V3(c.x + R.x * w * sg, c.y - h, c.z + R.z * w * sg);
    slashLine(A, B, COL, last ? .45 : .28, last ? .35 : .2);
    slashLine(A, B, '#ffffff', last ? .22 : .12, last ? .16 : .09);
    if (last) {
      slashLine(new V3(c.x + R.x * w, c.y + h, c.z + R.z * w), new V3(c.x - R.x * w, c.y - h, c.z - R.z * w), COL, .45, .35);
      ringAt(c, COL, 4.2, .35, 'face'); impactStar(c, COL, 3.0, .28); burst(c, 26, COL, 10, .15, .45, 0);
    }
    sfx(last ? 'hit' : 'slash', f.pos, last ? 1.0 : .8);
    const fin = { dmg: o.dmg2 || 7.5, kb: 16, up: 9, ragdoll: 1.0, guardBreak: true, color: COL, hitstop: .11, shake: .45, dir: F };
    const golpe = { dmg: o.dmg || 2.3, stun: .6, kb: 0, dir: F, color: COL, hitstop: .04, shake: .14 };
    if (presa) {
      if (last) { const g = presa; soltar(); if (applyHit(f, g, fin) === true) popText(new V3(c.x, c.y + .7, c.z), '9999', COL, 24); }
      else applyHit(f, presa, golpe);
    } else hitArea(f, c, last ? 3.1 : 2.5, last ? fin : golpe);
  };
  startAction(f, {
    name: 'rkLegStabs', noBB: true, dur: .55, armor: true, aim: true, eyes: true, noControl: true,
    anim: [[.05, 'dash', 1300]],
    steps: [{ at: .04, fn: () => {
      if (tg && tg.alive) f.yaw = yawTo(f, tg);
      ringAt(chestOf(f), COL, 2.4, .28, 'face'); sfx('whoosh', f.pos, .9);
    } }],
    tick: (a, t, dt) => {
      if (tc < 0) {   // entrada: se lanza hasta alcanzar a alguien
        if (fallo) { f.vel.x *= .82; f.vel.z *= .82; return; }
        if (t < .06) return;
        if (tg && tg.alive) f.yaw = yawTo(f, tg);
        const F = fwd(f.yaw); f.vel.x = F.x * 30; f.vel.z = F.z * 30;
        if (Math.random() < dt * 50) emit(f.pos.x + rand(-.3, .3), f.pos.y + rand(.4, 1.5), f.pos.z + rand(-.3, .3), 0, .4, 0, COL, .14, .25, 0, 1);
        let g = null;
        if (!f.remote) for (const e of enemiesOf(f)) if (e.alive && e.iframes <= 0 && !e.cineLock && dist2d(f, e) < 2.3 && Math.abs(f.pos.y - e.pos.y) < 2.2) { g = e; break; }
        if (g || t > .36) {
          if (!g) { fallo = true; return; }
          tc = t; f.vel.x = f.vel.z = 0;
          if (!g.isBoss) { presa = g; grabVictimStart(f, g, null, 1.6); sujetar(g); }
          a.noBB = false; a.bbStart = t - .14; a.dur = t + 1.0;   // los tajos del clip empiezan justo al atraparlo
          popText(chestOf(g), '=)', COL, 22);
        }
        return;
      }
      f.vel.x = f.vel.z = 0;
      if (presa) { if (presa.alive) sujetar(presa); else soltar(); }
      const u = t - tc, want = u < .04 ? 0 : Math.min(6, Math.floor((u - .04) / .135) + 1);
      while (n < want) { n++; tajo(a, n === 6); }
    },
    onEnd: soltar,
  });
});

/* ===== personajes/rocket/Skills/Code/Picadura Venenosa/rkBite.js ===== */
/* Habilidad: Ráfaga del Alma  ·  personaje: rocket  ·  movimiento: rkBite
   Temática Undertale (Forma Base · Alma Roja) · lógica Battlegrounds (ráfaga + lanzador):
   El primer golpe ATRAPA al rival y lo mantiene delante mientras Rocket avanza con tres golpes más;
   el último es un corte hacia arriba que lo LANZA al aire para seguir el combo (Corte de Alma, M1 aéreo). */
CF.mover('rkBite', function (f, o) {
  const COL = o.color || '#ff1e38';
  let hits = 0, presa = null;
  const sujetar = g => {
    const F = fwd(f.yaw);
    g.pos.set(f.pos.x + F.x * 1.6, Math.max(g.pos.y - .2, f.pos.y), f.pos.z + F.z * 1.6);
    g.vel.set(0, 0, 0); g.yaw = f.yaw + Math.PI;
  };
  const soltar = () => { if (presa) { grabVictimRelease(f, presa); presa = null; } };
  startAction(f, {
    name: 'rkBite', bbClip: 'habilidad_3_picadura', dur: .86, speedMul: .35, aim: true,
    tick: (a, t) => {
      if (presa) {
        if (!presa.alive) soltar();
        else { const F = fwd(f.yaw); f.vel.x = F.x * 2.4; f.vel.z = F.z * 2.4; sujetar(presa); }   // lo empuja mientras lo golpea
      }
      const want = t < .16 ? 0 : Math.min(4, Math.floor((t - .16) / .14) + 1);
      while (hits < want) {
        hits++;
        const last = hits === 4;
        const F = fwd(f.yaw), R = rightOf(f.yaw), c = presa ? chestOf(presa) : front(f, 1.9, 1.25);
        const col = last ? '#ffd400' : COL, sg = hits % 2 ? 1 : -1;
        if (last) {   // corte ascendente: de abajo hacia arriba
          slashLine(new V3(c.x + R.x * .4, c.y - 1.1, c.z + R.z * .4), new V3(c.x - R.x * .4, c.y + 1.6, c.z - R.z * .4), col, .34, .3);
          slashLine(new V3(c.x + R.x * .4, c.y - 1.1, c.z + R.z * .4), new V3(c.x - R.x * .4, c.y + 1.6, c.z - R.z * .4), '#ffffff', .16, .18);
          ringAt(c, '#ffd400', 2.8, .3, 'flat');
          impactStar(c, COL, 2.3, .24);
          burst(c, 16, COL, 7, .14, .38, 0);
        } else slashLine(new V3(c.x - R.x * 1.3 * sg, c.y + .7, c.z - R.z * 1.3 * sg), new V3(c.x + R.x * 1.3 * sg, c.y - .7, c.z + R.z * 1.3 * sg), col, .22, .15);
        sfx(last ? 'hit' : 'slash', f.pos, last ? .95 : .75);
        if (!presa) { f.vel.x = F.x * (last ? 6 : 5); f.vel.z = F.z * (last ? 6 : 5); }
        const fin = { dmg: o.dmg2 || 4.5, kb: 2.5, up: 11, stun: .95, color: col, hitstop: .09, shake: .3, dir: F };
        const golpe = { dmg: o.dmg || 2, kb: 0, stun: .7, color: col, hitstop: .04, shake: .12, dir: F };
        if (presa) {
          if (last) { const g = presa; soltar(); applyHit(f, g, fin); }
          else applyHit(f, presa, golpe);
        } else if (!f.remote) {
          // busca a quién atrapar con el golpe
          let atrapo = null;
          for (const g of enemiesOf(f)) {
            if (!g.alive || g.iframes > 0 || g.cineLock || chestOf(g).distanceTo(c) > 2.1) continue;
            const r = applyHit(f, g, last ? fin : golpe);
            if (r === true && !last && g.alive && !g.isBoss && !atrapo) atrapo = g;
          }
          if (atrapo) { presa = atrapo; grabVictimStart(f, atrapo, null, 1.2); sujetar(atrapo); }
        }
      }
    },
    onEnd: soltar,
  });
});

/* ===== personajes/rocket/Skills/Code/Red Gigante/rkWebField.js ===== */
/* Habilidad (Despertar · Chara): Juicio de Cuchillos  ·  personaje: rocket  ·  movimiento: rkWebField
   Invoca 8 Cuchillos Reales 3D flotando en círculo alrededor del rival; tras un destello se clavan todos hacia el centro.
   Lógica Battlegrounds: quien queda dentro del círculo al aparecer queda CLAVADO en el sitio (no puede escapar);
   el que estaba afuera puede esquivarlo. Al clavarse lo levanta para seguir el combo. */
CF.mover('rkWebField', function (f, o) {
  const COL = '#ff1133';
  const tg = findTarget(f, 16), F = fwd(f.yaw);
  const C = clampArena(tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 7.5, 0, f.pos.z + F.z * 7.5), 2);
  C.y = groundAt(C.x, C.z);
  startAction(f, {
    name: 'rkWebField', bbClip: 'despertar_red', dur: .72, speedMul: .22, aim: true, eyes: true,
    steps: [{ at: .22, fn: () => {
      const R = o.r || 5.2, N = 8;
      ringAt(new V3(C.x, C.y + .1, C.z), COL, R, .85, 'flat');
      popText(new V3(C.x, C.y + 2.4, C.z), '=)', COL, 24);
      sfx('draw', C, .9);

      // 8 Cuchillos Reales 3D flotando apuntando hacia el centro
      for (let i = 0; i < N; i++) {
        const an = i * TAU / N;
        const sx = C.x + Math.cos(an) * R, sz = C.z + Math.sin(an) * R, sy = C.y + 1.55;
        const knife = typeof buildKnife === 'function' ? buildKnife(.95) : new THREE.Mesh(new THREE.BoxGeometry(.18, .18, 1.1), glowMat(COL, .95));
        knife.position.set(sx, sy, sz);
        knife.lookAt(C.x, C.y + 1.1, C.z);
        addFx(knife, .95, (mesh, k) => {
          if (k < .48) {
            // Flotan cargando energía roja
            mesh.position.set(sx, sy + Math.sin(k * 30 + i) * .12, sz);
          } else {
            // Se lanzan todos a la vez hacia el centro
            const u = clamp((k - .48) / .24, 0, 1);
            const e = u * u * u;
            mesh.position.set(sx + (C.x - sx) * e, sy + (C.y + 1.1 - sy) * e, sz + (C.z - sz) * e);
            if (k > .78) mesh.scale.setScalar(Math.max(.01, 1 - (k - .78) / .22));
          }
        });
      }

      // Los que quedan dentro del círculo quedan clavados hasta el impacto
      for (const g of enemiesOf(f)) {
        if (!g.alive || g.cineLock || g.isBoss || Math.hypot(g.pos.x - C.x, g.pos.z - C.z) > R || Math.abs(g.pos.y - C.y) > 3.2) continue;
        if (!g.remote) { if (g.action) endAction(g); g.blocking = false; g.stun = Math.max(g.stun || 0, .75); g.vel.set(0, g.vel.y, 0); }
        ringAt(new V3(g.pos.x, g.pos.y + .1, g.pos.z), COL, 1.1, .6, 'flat');
      }
      // Impacto coordinado cuando se clavan todos los cuchillos
      later(.55, () => {
        if (G.state !== 'play') return;
        const mid = new V3(C.x, C.y + 1.2, C.z);
        for (let i = 0; i < 4; i++) {
          const an = i * Math.PI / 4;
          slashLine(
            new V3(C.x + Math.cos(an) * R * .85, C.y + 1.2, C.z + Math.sin(an) * R * .85),
            new V3(C.x - Math.cos(an) * R * .85, C.y + 1.2, C.z - Math.sin(an) * R * .85),
            COL, .32, .26
          );
        }
        ringAt(mid, COL, R * 1.1, .45, 'face');
        ringAt(new V3(C.x, C.y + .12, C.z), '#ffffff', R, .38, 'flat');
        impactStar(mid, COL, 3.4, .32);
        burst(mid, 32, COL, 11, .16, .55, 0);
        sfx('hit', C, 1.0);
        for (const g of enemiesOf(f)) {
          if (g.alive && Math.hypot(g.pos.x - C.x, g.pos.z - C.z) < R && Math.abs(g.pos.y - C.y) < 3.2) {
            const pull = new V3(C.x - g.pos.x, 0, C.z - g.pos.z);
            if (pull.length() > .1) pull.normalize();
            applyHit(f, g, { dmg: o.dmg || 9.5, stun: .9, kb: 1.5, up: 8, guardBreak: true, dir: pull, color: COL, hitstop: .09, shake: .4 });
          }
        }
      });
    } }],
  });
});

/* ===== personajes/rocket/Skills/Code/Telaraña/rkWeb.js ===== */
/* Habilidad: Corte de Alma  ·  personaje: rocket  ·  movimiento: rkWeb
   Temática Undertale (Forma Base · Alma Roja de Determinación):
   Lanza un corte de energía roja en media luna hacia adelante estilo barra de ataque de Undertale.
   Lógica Battlegrounds: es el iniciador a distancia. Aturde y deja al rival cerca (sin empujarlo lejos) para entrar con Paso de Determinación o M1. */
CF.mover('rkWeb', function (f, o) {
  const COL = o.color || '#ff1e38';
  startAction(f, {
    name: 'rkWeb', bbClip: 'habilidad_1_tela', dur: .46, speedMul: .32, aim: true,
    steps: [{ at: .15, fn: () => {
      const from = front(f, .9, 1.35);
      const R = rightOf(f.yaw);
      slashLine(
        new V3(from.x - R.x * 1.4, from.y + .25, from.z - R.z * 1.4),
        new V3(from.x + R.x * 1.4, from.y - .25, from.z + R.z * 1.4),
        COL, .24, .18
      );
      spawnProj(f, f.yaw, {
        color: COL, speed: 44, size: .42, long: 1.9, homing: .9, range: 22, from,
        onHit: g => {
          if (applyHit(f, g, { dmg: o.dmg || 6.5, stun: .85, kb: 1.2, color: COL, hitstop: .06, shake: .22 }) === true) {
            const c = chestOf(g);
            // Clásico corte vertical/diagonal de Undertale al impactar
            slashLine(new V3(c.x - .65, c.y + 1.05, c.z), new V3(c.x + .65, c.y - 1.05, c.z), '#ffffff', .22, .22);
            slashLine(new V3(c.x - .65, c.y + 1.05, c.z), new V3(c.x + .65, c.y - 1.05, c.z), COL, .3, .36);
            impactStar(c, COL, 1.8, .22);
            burst(c, 14, COL, 6, .12, .35, 0);
            popText(c, '¡DETERMINACIÓN!', '#ff4d6d', 17);
          }
        },
      });
      sfx('slash', f.pos, .85);
    } }],
  });
});

/* ===== personajes/rocket/Skills/Code/Trampas de Seda/rkTraps.js ===== */
/* Habilidad: SAVE / LOAD  ·  personaje: rocket  ·  movimiento: rkTraps
   Temática Undertale (Forma Base · Determinación) · lógica Battlegrounds (contraataque):
   Rocket toca una Estrella de Guardado ("SAVE") y se pone en guardia. Si lo golpean mientras brilla,
   "carga la partida" (LOAD): esquiva el golpe, reaparece a la espalda del atacante, se cura un poco
   y le parte la guardia con un tajo que lo manda a volar. Si nadie ataca, la estrella se apaga y queda expuesto. */
CF.mover('rkTraps', function (f, o) {
  const GOLD = '#ffd400', RED = o.color || '#ff1e38', VENT = o.window || .95;
  const st = { activo: true };
  startAction(f, {
    name: 'rkTraps', noBB: true, dur: VENT + .25, counter: true, speedMul: 0, aim: true,
    anim: [[.07, 'counter', 1500], [VENT, 'counter', 600], [VENT + .22, 'ninja', 700]],
    start: () => {
      const F = fwd(f.yaw), p = front(f, .95, 1.3);
      popText(chestOf(f), '★ SAVE', GOLD, 18);
      ringAt(new V3(f.pos.x, f.pos.y + .08, f.pos.z), GOLD, 2.1, .35, 'flat');
      sfx('ult', f.pos, .4);
      const star = typeof makeSaveStar === 'function' ? makeSaveStar(.8) : null;
      if (star) {
        star.grp.position.copy(p);
        addFx(star.grp, VENT, (g, k) => {
          if (!st.activo) { g.visible = false; return; }
          g.rotation.y += .12;
          g.position.set(p.x + F.x * Math.sin(k * 40) * .03, p.y + Math.sin(k * 30) * .06, p.z);
          g.scale.setScalar(1 + .1 * Math.sin(k * 60));
          star.mat.opacity = k > .8 ? (1 - k) / .2 : .95; star.mat2.opacity = star.mat.opacity;
        }, star.dispose);
      }
    },
    tick: (a, t, dt) => {
      if (t > VENT && a.counter) { a.counter = false; st.activo = false; }   // ventana cerrada: queda expuesto
      if (st.activo && Math.random() < dt * 18) emit(f.pos.x + rand(-.6, .6), f.pos.y + rand(.3, 1.8), f.pos.z + rand(-.6, .6), 0, .8, 0, GOLD, .1, .3, 0, 1);
    },
    onCounter: (t, att) => {
      st.activo = false;
      if (!att || !att.alive || att.cineLock || att.grabbed) { counterHit(t, att); return; }
      endAction(f);
      // LOAD: reaparece a la espalda del atacante
      const B = fwd(att.yaw);
      ghost(f, GOLD, .5, .3);
      burst(chestOf(f), 14, GOLD, 6, .12, .35, 0);
      f.pos.set(att.pos.x - B.x * 1.5, att.pos.y, att.pos.z - B.z * 1.5);
      f.yaw = yawTo(f, att); f.vel.set(0, 0, 0);
      f.iframes = Math.max(f.iframes || 0, .7);
      if (f.hp < f.maxHp) f.hp = Math.min(f.maxHp, f.hp + (o.heal || 5));
      if (!att.remote && att.action) endAction(att);
      if (!att.remote) att.stun = Math.max(att.stun || 0, .5);
      impactFrame(GOLD, .07);
      if (f.isPlayer || att.isPlayer) G.slowT = Math.max(G.slowT, .3);
      popText(chestOf(f), '★ LOAD', GOLD, 24);
      comicPop(chestOf(f), '¡LOAD!', 'burst-cyan', 34, rand(-10, 10));
      sfx('counter', f.pos);
      startAction(f, {
        name: 'rkLoad', noBB: true, dur: .5, noControl: true,
        anim: [[.04, 'slashW', 1500], [.12, 'slash', 1900], [.45, 'ninja', 700]],
        steps: [{ at: .12, fn: () => {
          if (!att.alive) return;
          const F = fwd(f.yaw), c = chestOf(att), R = rightOf(f.yaw);
          applyHit(f, att, { dmg: o.dmg || 7.5, kb: 15, up: 6, ragdoll: 1.1, guardBreak: true, noCounter: true, dir: F, color: RED, hitstop: .12, shake: .45 });
          slashLine(new V3(c.x - R.x * 1.4, c.y + 1.1, c.z - R.z * 1.4), new V3(c.x + R.x * 1.4, c.y - 1, c.z + R.z * 1.4), RED, .32, .3);
          slashLine(new V3(c.x - R.x * 1.4, c.y + 1.1, c.z - R.z * 1.4), new V3(c.x + R.x * 1.4, c.y - 1, c.z + R.z * 1.4), '#ffffff', .16, .18);
          impactStar(c, GOLD, 2.6, .28); ringAt(c, GOLD, 3.4, .35, 'face');
          burst(c, 22, GOLD, 8, .15, .45, 0);
          sfx('hit', att.pos, 1);
        } }],
      });
    },
  });
});

/* ===== personajes/rocket/Skills/Ulti/Code/charaFin.js ===== */
/* Fin del despertar de Chara (Rocket sale de su espalda y la mata). Animaciones: tools/autor_chara_fin.py (rocket_fin_*, chara_fin_*).
   Rocket es el peleador de siempre (cámara normal, sin cinemática): solo se bloquea su control mientras dura. Chara es un actor aparte (modelo 'chara')
   que se crea aquí. Lo corre CADA cliente al ver que el despertar terminó (el dueño en updateFighter; los demás en proxyUpdate, donde awak llega por red),
   así que todos ven lo mismo. Línea de tiempo (s):
     0.0 Chara pierde el control · 0.6 Rocket sale de su espalda · 1.4 el cuchillo se le escapa y se clava hacia arriba · 1.45 ella cae de cara
     2.2 Rocket se levanta · 3.2 ve el cuchillo · 4.25 lo agarra · 4.0 Chara se voltea y se defiende · 4.8 Rocket avanza · 6.2 alza el cuchillo
     6.9 puñalada, Chara muere · 7.6-8.4 se deshace en pétalos y su corazón se rompe · 8.4 vuelve el control */
CF.mover('rkCharaFin', function (f) {
  if (!f || f._finEsc || !f.alive) return;
  const D = bbSet(f.ch.id);
  if (!D || !D.chara_fin_desplome || !D.chara_fin_defiende || !D.rocket_fin_mata) return;
  f._finEsc = true;
  const DUR = 8.4, T_SALE = .6, T_CAE = 1.45, T_LEV = 2.2, T_MIRA = 3.2, T_AGARRA = 4.25, T_DEF = 4.0, T_ACECHA = 4.8, T_MATA = 6.2, T_STAB = 6.9;
  const P0 = f.pos.clone(), Y0 = f.yaw, F = fwd(Y0), R = rightOf(Y0);
  const K = P0.clone().addScaledVector(F, 1.55).addScaledVector(R, .8);       // donde se clava el cuchillo
  const toTrack = clip => clip.samples.map(row => ({ t: row[0], p: Object.fromEntries(clip.channels.map((k, i) => [k, row[i + 1]])) }));
  const tracks = {}; for (const n of ['chara_fin_desplome', 'chara_fin_defiende', 'chara_fin_muere']) { tracks[n] = toTrack(D[n]); tracks[n].cinematic = true; }

  // actor de Chara
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const cx = cv.getContext('2d'); cx.fillStyle = '#2e7d32'; cx.fillRect(0, 0, 64, 64);
  let pm = null;
  const img = new Image(); img.onload = () => { cx.clearRect(0, 0, 64, 64); cx.drawImage(img, 0, 0, 64, 64); if (pm && pm.tex) pm.tex.needsUpdate = true; }; img.src = 'personajes/rocket/skin_chara.png';
  pm = buildFighterModel(f.ch, cv, cv, true, scene, window.CF_SKINS_MODELO && CF_SKINS_MODELO.chara ? { skinModelo: 'chara' } : null);
  scene.add(pm.root);
  const pa = new Animator(pm); pa.bbR6 = true;
  const pf = { alive: true, action: { name: 'awaken' } };
  const knife = buildKnife(1.0); if (pm.gripRot) pm.gripRot.add(knife); else pm.root.add(knife);
  let knifeFree = false, kv = null, kt = 0, kLand = false, kGone = false;
  let cName = 'chara_fin_desplome', cT0 = 0, cPos = P0.clone(), cYaw = Y0, vivo = true, dead = false, heart = null;
  const sh = (p, a) => { if (typeof shakeFrom === 'function') shakeFrom(p, a); };

  f.cineHide = true; f._charaFace = false; f._charaKnife = false; f.iframes = Math.max(f.iframes, DUR + .4); f.vel.set(0, f.vel.y, 0);
  let seg = -1, flash = false, landed = false, stabbed = false, gone = false;
  const setClip = (name, start) => { const a = f.action; if (a) { a.bbClip = name; a.bbStart = start; } };

  startAction(f, {
    name: 'rkCharaFin', bbClip: 'rocket_fin_sale', dur: DUR, noControl: true, speedMul: 0, armor: true, aim: false,
    tick: (a, t, dt) => {
      // ---- Rocket (el peleador real)
      if (t < T_SALE) { f.cineHide = true; f.pos.x = P0.x; f.pos.z = P0.z; f.vel.x = f.vel.z = 0; f.yaw = Y0; }
      else {
        if (seg < 0) {   // sale de la espalda de Chara
          seg = 0; f.cineHide = false; f.pos.set(P0.x - F.x * .35, P0.y, P0.z - F.z * .35); f.yaw = Y0; setClip('rocket_fin_sale', T_SALE);
          const c0 = new V3(P0.x, P0.y + 1.2, P0.z);
          ringAt(c0, '#ffffff', 3.4, .55, 'flat'); ringAt(c0, f.ch.color || '#46c8ff', 2.4, .7, 'face'); sh(P0, .55); sfx('whoosh', P0, 1);
          for (let i = 0; i < 28; i++) emit(c0.x - F.x * .3, c0.y + rand(-.4, .5), c0.z - F.z * .3, -F.x * rand(1, 4) + rand(-1.5, 1.5), rand(0, 3), -F.z * rand(1, 4) + rand(-1.5, 1.5), Math.random() < .5 ? (f.ch.color || '#46c8ff') : '#ffffff', rand(.1, .2), .6, -.2, 1);
        }
        if (t < T_SALE + .45) { const u = 1 - (t - T_SALE) / .45; f.vel.x = -F.x * 3.2 * u; f.vel.z = -F.z * 3.2 * u; }
        else if (t >= T_MIRA && t < T_AGARRA) {   // camina hacia el cuchillo
          const dx = K.x - f.pos.x, dz = K.z - f.pos.z, d = Math.hypot(dx, dz);
          f.yaw = Math.atan2(dx, dz); if (d > .55 && t < T_MIRA + .95) { f.vel.x = dx / d * 1.9; f.vel.z = dz / d * 1.9; } else f.vel.x = f.vel.z = 0;
        } else if (t >= T_ACECHA && t < T_MATA) {   // se da la vuelta y avanza hacia Chara
          const S = new V3(cPos.x + F.x * .3, 0, cPos.z + F.z * .3), dx = S.x - f.pos.x, dz = S.z - f.pos.z, d = Math.hypot(dx, dz);
          f.yaw = Y0 + Math.PI * clamp((t - T_ACECHA) / .4, 0, 1);
          const sp = clamp(d / Math.max(.3, T_MATA - t), 0, 3.2); f.vel.x = (d > .05 ? dx / d : 0) * sp; f.vel.z = (d > .05 ? dz / d : 0) * sp;
        } else if (t >= T_MATA) { f.vel.x = f.vel.z = 0; f.yaw = Y0 + Math.PI; }
        const nx = t >= T_MATA ? 'rocket_fin_mata' : t >= T_ACECHA ? 'rocket_fin_acecha' : t >= T_MIRA ? 'rocket_fin_mira' : t >= T_LEV ? 'rocket_fin_levanta' : 'rocket_fin_sale';
        if (a.bbClip !== nx) {
          const start = nx === 'rocket_fin_levanta' ? T_LEV - .9 : nx === 'rocket_fin_mira' ? T_MIRA : nx === 'rocket_fin_acecha' ? T_ACECHA : nx === 'rocket_fin_mata' ? T_MATA : T_SALE;
          setClip(nx, start);
        }
      }
      if (t >= T_AGARRA && !kGone) { kGone = true; knife.visible = false; f._charaKnife = true; const q = new V3(f.pos.x, f.pos.y + .6, f.pos.z); for (let i = 0; i < 12; i++) emit(K.x, K.y + .4, K.z, rand(-1, 1), rand(.5, 2), rand(-1, 1), '#ff1133', .1, .4, -.1, 1); ringAt(new V3(K.x, K.y + .2, K.z), '#ff1133', 1.4, .35, 'flat'); sfx('draw', q, .8); }

      // ---- Chara (actor)
      if (t >= T_DEF && cName === 'chara_fin_desplome') { cName = 'chara_fin_defiende'; cT0 = T_DEF; }
      if (t >= T_STAB && cName !== 'chara_fin_muere') { cName = 'chara_fin_muere'; cT0 = T_STAB; stabbed = true; }
      const sc = cName === 'chara_fin_defiende' ? clamp((t - T_DEF - 1.2) / 1.4, 0, 1) : cName === 'chara_fin_muere' ? 1 : 0;
      cPos.set(P0.x - F.x * .9 * sc, P0.y, P0.z - F.z * .9 * sc);
      if (cName === 'chara_fin_desplome' && t > T_SALE) { /* sigue en su sitio */ }
      pm.root.position.copy(cPos); pm.root.rotation.y = cYaw;
      const clipD = D[cName], ct = Math.min(Math.max(0, t - cT0), clipD.length);
      pa.bbR6 = true; pa.play(tracks[cName], ct, dt, true);
      if (pm.skmVida) { try { pm.skmVida(dt, camera, pf); } catch (e) { } }
      if (t < T_SALE) pm.root.visible = true;
      // impacto contra el piso
      if (!landed && t >= T_CAE) { landed = true; sfx('land', P0, 1); sh(P0, .6); for (let i = 0; i < 16; i++) emit(P0.x + F.x * rand(.3, 1.6) + rand(-.4, .4), P0.y + .1, P0.z + F.z * rand(.3, 1.6) + rand(-.4, .4), rand(-1.5, 1.5), rand(.3, 1.6), rand(-1.5, 1.5), Math.random() < .5 ? '#c8bfb0' : '#ff1133', rand(.1, .2), .5, -.2, 1); }
      // cuchillo: se le escapa a Chara, vuela hacia un costado y se clava con la hoja hacia arriba
      if (!knifeFree && t >= 1.38) {
        knifeFree = true; pm.root.updateMatrixWorld(true);
        const w = knife.getWorldPosition(new V3()); scene.add(knife); knife.position.copy(w); knife.quaternion.identity(); knife.scale.set(1, 1, 1);
        kv = new V3((K.x - w.x) / .5, 0, (K.z - w.z) / .5); kt = 0; kv.y = ((K.y + .25) - w.y) / .5 + 4.9 * .5;
      }
      if (knifeFree && !kLand && !kGone) {
        kt += dt; knife.position.x += kv.x * dt; knife.position.z += kv.z * dt; kv.y -= 9.8 * dt; knife.position.y += kv.y * dt;
        knife.rotation.set(-Math.PI / 2 * Math.min(1, kt / .5) + kt * 14, 0, 0, 'XYZ');
        if (kt >= .5) { kLand = true; knife.position.set(K.x, K.y + .18, K.z); knife.rotation.set(-Math.PI / 2, 0, 0); sfx('hit', K, .6); for (let i = 0; i < 8; i++) emit(K.x, K.y + .1, K.z, rand(-1, 1), rand(.5, 1.8), rand(-1, 1), '#d8d0c0', .1, .3, -.1, 1); }
      } else if (kLand && !kGone) { const w = Math.max(0, 1 - (t - 1.95) / .6); knife.rotation.set(-Math.PI / 2, Math.sin(t * 38) * .12 * w, Math.sin(t * 31) * .1 * w); }
      // muerte: puñalada, corazón que se rompe y se deshace en pétalos
      if (stabbed && !flash) {
        flash = true; const c = new V3(cPos.x - F.x * .45, cPos.y + .6, cPos.z - F.z * .45);
        ringAt(c, '#ff1133', 3, .45, 'face'); ringAt(c, '#ffffff', 2, .3, 'flat'); sh(c, .8); sfx('hit', c, 1.2); if (typeof impactStar === 'function') impactStar(c, '#ff1133', 1.4);
        for (let i = 0; i < 30; i++) emit(c.x, c.y, c.z, rand(-3, 3), rand(.5, 4), rand(-3, 3), Math.random() < .7 ? '#ff1133' : '#14000a', rand(.1, .22), .6, -.3, 1);
        popText(new V3(c.x, c.y + .8, c.z), '9999', '#ff1133', 26);
      }
      if (t >= 7.6 && !gone) {
        const u = clamp((t - 7.6) / .8, 0, 1), c = new V3(cPos.x - F.x * .45, cPos.y + .45, cPos.z - F.z * .45);
        if (!heart) { heart = makePixelHeart(1.3, '#ff1133'); scene.add(heart.grp); }
        heart.grp.position.set(c.x, c.y + .3 + u * .9, c.z); heart.grp.lookAt(camera.position); heart.grp.scale.setScalar(1 + .15 * Math.sin(t * 20));
        pm.root.scale.set(1 - u * .15, 1 - u * .9, 1 - u * .15);
        if (Math.random() < .8) emit(c.x + rand(-.4, .4), c.y + rand(0, .3), c.z + rand(-.4, .4), rand(-.5, .5), rand(.6, 1.8), rand(-.5, .5), Math.random() < .6 ? '#ffd23a' : '#7fc850', rand(.07, .13), 1.1, 0, 1);
        if (u >= 1) { gone = true; pm.root.visible = false; const q = heart.grp.position; heart.grp.visible = false; for (let i = 0; i < 40; i++) emit(q.x, q.y, q.z, rand(-4, 4), rand(-1, 5), rand(-4, 4), Math.random() < .7 ? '#ff1133' : '#ffb3c1', rand(.1, .2), .9, -.5, 1); ringAt(q, '#ff1133', 3.4, .5, 'face'); sfx('land', q, .8); sh(q, .4); }
      }
    },
    onEnd: () => {
      f.cineHide = false; f._charaKnife = false; f._charaFace = false; f._finEsc = false;
      try { disposeModel(pm, scene); } catch (e) { scene.remove(pm.root); }
      scene.remove(knife); if (heart) { scene.remove(heart.grp); heart.dispose(); }
    },
  });
});

/* ===== personajes/rocket/Skills/Ulti/Code/rocketDespertar.js ===== */
/* Despertar de Rocket: Cinemática completa importada de BBS (js/graficos/rocket_ulti_bbs.js → window.CF_ROCKET_ULTI_BBS)
   - Sin barras negras de cine (pantalla completa limpia, ocultando solo #hud)
   - Forma base = Rocket normal; al despertar = Chara (modelo skins_juego/chara + Cuchillo BBS)
   - Respeta skin personalizada en Actor 0 o Rocket base + ojos 3D BBS animados (D.rktClip.eyes)
   - Shader limpio sin luz solar en vacío negro + contorno rojo uniforme (addOutlineOffset) + aura roja pixelada
   - Interpolación escalonada (Paso = 2 ticks = 10fps) solo en Rocket y Chara
   - 6 sonidos personalizados de ElevenLabs sincronizados a los ticks exactos (8, 25, 47, 164, 186, 194)
   - Tick 164 (8.20s): cristal roto procedural en Canvas con filtro óptico detrás
   - Tick 194 (9.70s → 11.55s): Transición 100% 3D estilo Undertale (Corazón 3D nace en el pecho de Chara →
     Chara pasa a silueta blanca/negra y se funde al vacío quedando solo el Corazón 3D latiendo →
     la esfera negra se desvanece al mundo real mientras la cámara retrocede y el Corazón entra en Chara jugable) */
CF.mover('rocketDespertar', function (f) {
  const D = window.CF_ROCKET_ULTI_BBS;
  const T_TRANS = 194 / 20;           // 9.70s (tick 194): transición 3D del Corazón de Undertale
  const T_WORLD = T_TRANS + .78;      // 10.48s: reaparece el mundo real y la cámara retrocede
  const DUR = D ? T_WORLD + 1.08 : 2.8; // 11.56s: la intro (el dueño la ve en el vacío negro)
  // Agujero negro: los DEMÁS ven caer a Rocket (ulti_entrada_hoyo, 1.05 s) y, al terminar la intro, TODOS ven salir a Chara del mismo
  // agujero (ulti_salida_chara, 2.4 s: cuchillo disparado, salto con voltereta, caída y cuchillada). Clips: personajes/rocket/Skills/Ulti/Animation,
  // hechos con tools/autor_rocket_salida.py desde las películas Animacionserverentrada/salida de BBS.
  const CL_ENT = window.RKT_BB_DATA && RKT_BB_DATA.ulti_entrada_hoyo, CL_SAL = window.RKT_BB_DATA && RKT_BB_DATA.ulti_salida_chara;
  const HOYO = !!(D && CL_ENT && CL_SAL);
  const ENT = HOYO ? CL_ENT.length : 0, SAL = HOYO ? CL_SAL.length : 0;
  const DUR_ALL = DUR + SAL;          // intro + salida de Chara
  const T_CAIDA = 1.34, T_AGARRE = 1.30, T_PASE = 1.46, T_MANO = 1.60;   // dentro del clip de salida: aterriza / el cuchillo llega a la mano (ver tools/autor_rocket_salida.py)
  const T_MUS = Math.max(.5, DUR - .36); // 11.20s: termina la pista editada (11.30s) y entra el drop de ulti.mp3 directo al gameplay
  const local = !!f.isPlayer;
  f.vel.x = f.vel.z = 0; f.blocking = false;
  f.iframes = Math.max(f.iframes, DUR_ALL + .5);

  const originPos = f.pos.clone();
  const originYaw = f.yaw;
  const stage = new THREE.Group();
  stage.position.copy(originPos);
  stage.rotation.y = originYaw;
  scene.add(stage);

  // Silencio total del resto del juego (ambiente, emotes, música, voces, otros SFX) durante la cinemática (solo cliente local)
  const SFX_BASE = 'personajes/rocket/Skills/Ulti/Sound/';
  const cineAudios = [];
  let savedAudio = null, audioMuted = false;
  const muteGameAudio = on => {
    if (!local || typeof AUDIO_LEVELS !== 'object' || on === audioMuted) return;
    audioMuted = on;
    if (on) {
      savedAudio = Object.assign({}, AUDIO_LEVELS);
      AUDIO_LEVELS.ambient = 0;
      AUDIO_LEVELS.music = 0;
      AUDIO_LEVELS.emotes = 0;
      AUDIO_LEVELS.voices = 0;
      AUDIO_LEVELS.game = 0;
      if (typeof applyAudioLevels === 'function') applyAudioLevels();
    } else if (savedAudio) {
      Object.assign(AUDIO_LEVELS, savedAudio);
      savedAudio = null;
      if (typeof applyAudioLevels === 'function') applyAudioLevels();
    }
  };
  const stopCineAudios = () => {
    for (const a of cineAudios) { try { a.pause(); a.currentTime = 0; } catch (e) { } }
    cineAudios.length = 0;
  };
  const playCineTrack = (file, vol = 1.0) => {
    if (!local) return null;
    try {
      const gen = (savedAudio ? savedAudio.general : (typeof AUDIO_LEVELS === 'object' ? AUDIO_LEVELS.general : 100)) / 100;
      const gmv = (savedAudio ? savedAudio.game : (typeof AUDIO_LEVELS === 'object' ? AUDIO_LEVELS.game : 100)) / 100;
      const a = new Audio(SFX_BASE + file);
      a.preload = 'auto';
      a.volume = clamp(vol * gen * Math.max(.75, gmv), 0, 1);
      cineAudios.push(a);
      a.play().catch(() => { });
      return a;
    } catch (e) { return null; }
  };
  if (local) {
    muteGameAudio(true);
    if (typeof ULT_MUS === 'object' && ULT_MUS && ULT_MUS.track && ULT_MUS.track.el) {
      try { ULT_MUS.track.el.pause(); ULT_MUS.track.el.currentTime = 0; } catch (e) { }
    }
    playCineTrack('cine_ulti_final.mp3?v=2', 1.0);
  }

  // Ocultar HUD sin poner barras negras de cine (.cine)
  const hudEl = $('hud');
  const savedHudVis = hudEl ? hudEl.style.visibility : '';
  if (local && hudEl) hudEl.style.visibility = 'hidden';

  // Vacío negro puro de Undertale (tick 8 = 0.40s, SOLO cliente local)
  const savedBg = scene.background, savedFog = scene.fog;
  const savedHemi = HEMI.intensity, savedSun = sun.intensity;
  const blackCol = new THREE.Color(0x000000);
  const hiddenScene = new Set();
  let blackoutOn = false, voidMesh = null, voidMat = null, savedSkyDom = true, savedWxSky = true;

  const enforceBlackout = () => {
    if (!local || !blackoutOn) return;
    for (const ch of scene.children) {
      if (ch === stage || ch === uiRoot || ch === camera || ch.isLight) continue;
      if (ch.visible) { ch.visible = false; hiddenScene.add(ch); }
    }
    if (skyDome) skyDome.visible = false;
    if (WX && WX.sky) WX.sky.visible = false;
    for (const q of G.fighters) if (q.model && q.model.root) q.model.root.visible = false;
    const pl = $('plates'); if (pl) pl.style.visibility = 'hidden';
    scene.background = blackCol;
    scene.fog = null;
    sun.intensity = 0;
    HEMI.intensity = 1.0;
  };

  const setBlackout = on => {
    if (!local || on === blackoutOn) return;
    blackoutOn = on;
    if (on) {
      savedSkyDom = skyDome ? skyDome.visible : false;
      savedWxSky = (WX && WX.sky) ? WX.sky.visible : false;
      if (!voidMesh) {
        const vg = new THREE.SphereGeometry(22, 24, 16);
        voidMat = VFX ? VFX.voidMaterial() : new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide, transparent: true, opacity: 1, fog: false });
        voidMesh = new THREE.Mesh(vg, voidMat);
        voidMesh.frustumCulled = false;
        stage.add(voidMesh);
      }
      voidMat.opacity = 1;
      voidMesh.visible = true;
      enforceBlackout();
    } else {
      for (const ch of hiddenScene) ch.visible = true;
      hiddenScene.clear();
      if (skyDome) skyDome.visible = savedSkyDom;
      if (WX && WX.sky) WX.sky.visible = savedWxSky;
      for (const q of G.fighters) if (q.model && q.model.root && q.alive && !q.cineHide) q.model.root.visible = true;
      const pl = $('plates'); if (pl) pl.style.visibility = '';
      scene.background = savedBg;
      scene.fog = savedFog;
      sun.intensity = savedSun;
      HEMI.intensity = savedHemi;
    }
  };

  const _disposables = [];
  // ===== Efectos AAA de la escena del vacío (solo en tu pantalla) =====
  // - personajes con luz de volumen (dos tonos por cara) y contorno de luz (fresnel): frío en Rocket, carmesí en Chara
  // - vacío con humo lento y un resplandor detrás de los personajes (gris azulado con Rocket, rojo con Chara)
  // - brasas de píxeles que suben, charca de luz y sombra de contacto en el piso, aura de fuego pixelado en Chara
  // - brillo del corazón y más bloom durante la escena (window.CF_CINE_BLOOM, lo lee js/graficos/calidad_post.js)
  const VFX = local && D ? (() => {
    const U = { uTime: { value: 0 }, uChara: { value: 0 }, uOp: { value: 1 }, uFocus: { value: new THREE.Vector3(0, 0, -1) } };
    const LUZ_R = { uKey: { value: new THREE.Vector3(-.45, .6, .65).normalize() }, uAmb: { value: .58 }, uRimCol: { value: new THREE.Color(.55, .68, 1) }, uRim: { value: .35 } };
    const LUZ_C = { uKey: { value: new THREE.Vector3(.4, .55, .7).normalize() }, uAmb: { value: .5 }, uRimCol: { value: new THREE.Color(1, .08, .16) }, uRim: { value: .55 } };
    const iluminar = (m, L) => {
      m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, L);
        sh.vertexShader = 'varying vec3 vRkN; varying vec3 vRkV;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vRkN = normalize(normalMatrix * normal); vRkV = -mvPosition.xyz;');
        sh.fragmentShader = 'varying vec3 vRkN; varying vec3 vRkV; uniform vec3 uKey; uniform float uAmb; uniform vec3 uRimCol; uniform float uRim;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
  { vec3 n = normalize(vRkN); vec3 vv = normalize(vRkV);
    float k = dot(n, uKey) * .5 + .5;
    float tono = mix(uAmb, 1.0, smoothstep(.42, .62, k)) + .06 * smoothstep(.85, 1.0, k);   // dos tonos con borde suave + brillo arriba
    // luz de contra: viene de atrás y de un costado; en cubos ilumina solo las caras de ese borde
    float contra = smoothstep(.15, .75, dot(n, normalize(vec3(.75, .35, -.55)))) + .6 * smoothstep(.2, .8, dot(n, normalize(vec3(-.8, .2, -.5))));
    outgoingLight = outgoingLight * tono + uRimCol * contra * uRim * (.35 + .65 * max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b)); }
#include <opaque_fragment>`);
      };
      m.customProgramCacheKey = () => 'rk-void-lit-' + (L === LUZ_C ? 'c' : 'r');
    };
    const voidMaterial = () => {
      const m = new THREE.ShaderMaterial({
        uniforms: U, side: THREE.BackSide, transparent: true, depthWrite: true, fog: false,
        vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec3 vDir; uniform float uTime, uChara, uOp; uniform vec3 uFocus;
          float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
          float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
            return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
                       mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
          void main(){
            vec3 d = normalize(vDir);
            float halo = pow(max(0., dot(d, uFocus)), 3.0);                         // resplandor detrás de los personajes
            vec3 q = d * 2.2 + vec3(0., -uTime * .05, uTime * .03);
            float humo = n3(q) * .6 + n3(q * 2.3 + 4.) * .3 + n3(q * 5.1) * .1;      // humo lento
            humo = smoothstep(.35, .9, humo);
            float suelo = smoothstep(.0, -.35, d.y) * .35;                            // abajo un poco más claro: se siente un piso
            vec3 frio = vec3(.10, .12, .17), rojo = vec3(.55, .02, .06);
            vec3 col = mix(frio, rojo * .55, uChara);
            vec3 c = col * (halo * (.55 + .45 * humo) * (.75 + .25 * sin(uTime * (2. + 4. * uChara))) + humo * .10 + suelo * .25);
            c += vec3(.012, .010, .016);
            gl_FragColor = vec4(c, uOp);
          }`,
      });
      _disposables.push(m);
      return m;
    };
    // brasas de píxeles (cuadraditos que suben y titilan)
    const N = 170, pos = new Float32Array(N * 3), seed = new Float32Array(N);
    for (let i = 0; i < N; i++) { const a = Math.random() * Math.PI * 2, r = .7 + Math.random() * 5.5; pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = Math.random() * 5 - .5; pos[i * 3 + 2] = Math.sin(a) * r; seed[i] = Math.random(); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    const pm = new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `attribute float seed; uniform float uTime; varying float vS; varying float vA;
        void main(){ vec3 p = position; float sp = .25 + seed * .55; p.y = mod(p.y + uTime * sp + seed * 7., 5.5) - .5;
          p.x += sin(uTime * .8 + seed * 20.) * .25; p.z += cos(uTime * .7 + seed * 13.) * .25;
          vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
          gl_PointSize = (10. + seed * 16.) / -mv.z; vS = seed;
          vA = smoothstep(-.5, .4, p.y) * (1. - smoothstep(3.8, 5., p.y)); }`,
      fragmentShader: `uniform float uTime, uChara, uOp; varying float vS; varying float vA;
        void main(){ float tit = .55 + .45 * step(.5, fract(uTime * (3. + vS * 5.) + vS * 9.));
          vec3 frio = vec3(.75, .82, 1.), rojo = mix(vec3(1., .12, .15), vec3(1., .65, .3), step(.8, vS));
          gl_FragColor = vec4(mix(frio * .35, rojo * .9, uChara) * tit * vA * uOp, 1.); }`,
    });
    const brasas = new THREE.Points(pg, pm); brasas.frustumCulled = false; brasas.renderOrder = 5; stage.add(brasas);
    _disposables.push(pg, pm);
    // charca de luz y sombra de contacto en el piso
    const pisoGeo = new THREE.PlaneGeometry(4.2, 4.2); pisoGeo.rotateX(-Math.PI / 2);
    const sombraMat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, fog: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 vUv; uniform float uOp; void main(){ float r = length(vUv - .5) * 2.; gl_FragColor = vec4(0., 0., 0., (1. - smoothstep(.0, .22, r)) * .7 * uOp); }' });
    const charcaMat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 vUv; uniform float uTime, uChara, uOp;
        void main(){ vec2 g = floor(vUv * 56.) / 56.; float r = length(g - .5) * 2.;                     // pixelado como Undertale
          float pool = (1. - smoothstep(.0, .75, r)) * (.7 + .3 * sin(uTime * 3. - r * 9.));
          float anillo = smoothstep(.05, .0, abs(r - fract(uTime * .45) * .95)) * (1. - r);
          vec3 c = mix(vec3(.16, .2, .3) * .55, vec3(1., .05, .12), uChara) * (pool * .16 + anillo * .3 * uChara);
          gl_FragColor = vec4(c * uOp, 1.); }` });
    const sombra = new THREE.Mesh(pisoGeo, sombraMat), charca = new THREE.Mesh(pisoGeo, charcaMat);
    sombra.position.y = .012; charca.position.y = .018; sombra.renderOrder = 6; charca.renderOrder = 7;
    stage.add(charca, sombra); _disposables.push(pisoGeo, sombraMat, charcaMat);
    // aura de fuego pixelado alrededor de Chara (cilindro abierto, más fuerte en los bordes de la silueta)
    const fuegoGeo = new THREE.CylinderGeometry(.46, .55, 2.2, 20, 1, true); fuegoGeo.translate(0, 1.05, 0);
    const fuegoU = { uTime: U.uTime, uA: { value: 0 } };
    const fuegoMat = new THREE.ShaderMaterial({ uniforms: fuegoU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      vertexShader: 'varying vec2 vUv; varying float vEdge; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vec3 n = normalize(normalMatrix * normal); vEdge = 1. - abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
      fragmentShader: `varying vec2 vUv; varying float vEdge; uniform float uTime, uA;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main(){ vec2 g = floor(vUv * vec2(40., 30.)) / vec2(40., 30.);
          float fl = n2(vec2(g.x * 14., g.y * 5. - uTime * 3.2)) * .65 + n2(vec2(g.x * 28., g.y * 9. - uTime * 5.)) * .35;
          float alto = 1. - g.y; float llama = smoothstep(.25, .75, fl * alto * 1.5);
          vec3 c = mix(vec3(.45, 0., .04), vec3(1., .1, .14), llama); c = mix(c, vec3(1., .75, .55), smoothstep(.82, 1., llama));
          float a = llama * pow(vEdge, 2.2) * smoothstep(0., .12, g.y) * uA;
          gl_FragColor = vec4(c * a * .55, 1.); }` });
    const fuego = new THREE.Mesh(fuegoGeo, fuegoMat); fuego.visible = false; fuego.renderOrder = 8; stage.add(fuego);
    _disposables.push(fuegoGeo, fuegoMat);
    // brillo del corazón (detrás del corazón 3D, siempre de frente a la cámara)
    const bcv = document.createElement('canvas'); bcv.width = bcv.height = 128;
    { const g = bcv.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,90,110,1)'); gr.addColorStop(.25, 'rgba(255,20,50,.55)'); gr.addColorStop(1, 'rgba(255,0,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
    const brTex = new THREE.CanvasTexture(bcv), brMat = new THREE.SpriteMaterial({ map: brTex, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true });
    const brillo = new THREE.Sprite(brMat); brillo.visible = false; brillo.renderOrder = 949; stage.add(brillo);
    _disposables.push(brTex, brMat);
    const _cp = new V3();
    return {
      LUZ_R, LUZ_C, iluminar, voidMaterial, fuego, fuegoU, brillo,
      update(t, dt, chara, vacio) {
        U.uTime.value = t;
        U.uChara.value += (chara - U.uChara.value) * Math.min(1, dt * 6);
        U.uOp.value = vacio;
        // el resplandor del fondo siempre queda detrás de los personajes, mirado desde la cámara
        _cp.copy(camera.position); stage.worldToLocal(_cp); _cp.y -= 1.1; if (_cp.lengthSq() > 1e-6) U.uFocus.value.copy(_cp).normalize().negate();
        LUZ_C.uRim.value = .5 + .15 * Math.sin(t * 9);
        brasas.visible = sombra.visible = charca.visible = vacio > .01;
        window.CF_CINE_BLOOM = vacio > .01 ? { strength: .24 + .14 * U.uChara.value, radius: .45, threshold: .84 } : null;
      },
      fin() { window.CF_CINE_BLOOM = null; },
    };
  })() : null;

  // Shader limpio sin luz de sol + contorno rojo uniforme (addOutlineOffset por normales)
  const toVoidShader = (rootObj, matsOut, redOutline, lit) => {
    const mapCache = new Map();
    const outlineMat = redOutline ? new THREE.MeshBasicMaterial({ color: 0xff1133, side: THREE.BackSide, transparent: true, opacity: 0, fog: false }) : null;
    if (outlineMat) { _disposables.push(outlineMat); matsOut.push(outlineMat); }
    const meshes = [];
    rootObj.traverse(o => { if (o.isMesh) meshes.push(o); });
    for (const mesh of meshes) {
      const orig = mesh.material;
      if (!orig) continue;
      if (orig.side === THREE.BackSide && !orig.map) { mesh.visible = false; continue; }
      const convOne = m => {
        if (!m || !m.map) return m;
        const key = m.map.uuid + ':' + (m.alphaTest || 0) + ':' + (m.side || 0);
        if (mapCache.has(key)) return mapCache.get(key);
        const bm = new THREE.MeshBasicMaterial({
          map: m.map, color: 0xffffff, transparent: true,
          alphaTest: m.alphaTest || 0.35, side: m.side, fog: false,
        });
        if (lit && VFX) VFX.iluminar(bm, lit);
        mapCache.set(key, bm);
        _disposables.push(bm);
        matsOut.push(bm);
        return bm;
      };
      mesh.material = Array.isArray(orig) ? orig.map(convOne) : convOne(orig);
      if (outlineMat && mesh.geometry && mesh.geometry.type === 'BoxGeometry' && typeof addOutlineOffset === 'function') {
        const og = addOutlineOffset(mesh.geometry.clone(), 0.26 * PX);
        _disposables.push(og);
        const ol = new THREE.Mesh(og, outlineMat);
        ol.frustumCulled = false;
        mesh.add(ol);
      }
    }
    return outlineMat;
  };

  // --- Efecto procedural de cristal roto en tick 164 (8.20s) ---
  let glassEl = null, glassRaf = 0;
  const showGlassCrack = () => {
    if (!local || glassEl) return;
    G.shake = Math.max(G.shake || 0, .85);
    CAMFX.ca = Math.max(CAMFX.ca || 0, .48);

    const wrap = document.createElement('div');
    wrap.id = 'cf-glass-crack';
    wrap.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9996;overflow:hidden;opacity:1;transition:opacity .32s ease;';

    // con post-proceso: la pantalla se parte de verdad (shader en js/graficos/calidad_post.js); el canvas solo pone los trozos que vuelan
    const real = typeof window.CF_PANTALLA_ROTA_OK === 'function' && window.CF_PANTALLA_ROTA_OK();
    if (real) window.CF_PANTALLA_ROTA = { t0: performance.now(), x: .5, y: .52, seed: 1.7, op: 1 };
    const blur = document.createElement('div');
    blur.style.cssText = 'position:absolute;inset:0;backdrop-filter:blur(2.8px) contrast(1.24) brightness(1.06);-webkit-backdrop-filter:blur(2.8px) contrast(1.24) brightness(1.06);mask-image:radial-gradient(circle at 50% 48%,#000 0%,rgba(0,0,0,.82) 18%,rgba(0,0,0,.22) 48%,transparent 78%);-webkit-mask-image:radial-gradient(circle at 50% 48%,#000 0%,rgba(0,0,0,.82) 18%,rgba(0,0,0,.22) 48%,transparent 78%);';
    if (!real) wrap.appendChild(blur);

    const cv = document.createElement('canvas');
    cv.width = Math.min(1280, window.innerWidth || 1280);
    cv.height = Math.min(720, window.innerHeight || 720);
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;';
    wrap.appendChild(cv);
    document.body.appendChild(wrap);
    glassEl = wrap;

    const ctx = cv.getContext('2d'), W = cv.width, H = cv.height, cx = W * .5, cy = H * .48;
    const maxR = Math.hypot(W, H) * .64;
    let seed = 1642099;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

    const rays = [], N_RAYS = 15;
    for (let i = 0; i < N_RAYS; i++) {
      let ang = (i / N_RAYS) * Math.PI * 2 + (rnd() - .5) * .22;
      const pts = [{ x: cx, y: cy, r: 0 }];
      let r = 0;
      for (let s = 0; s < 8; s++) {
        r += (s === 0 ? 18 : 38 + s * 26) * (.75 + rnd() * .5);
        ang += (rnd() - .5) * .16;
        pts.push({ x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r, r });
      }
      rays.push({ pts, w: 1.5 + rnd() * 1.5 });
    }
    const rings = [0.09, 0.21, 0.37, 0.54].map(fR => rays.map(ry => {
      const target = maxR * fR * (.85 + rnd() * .3);
      let best = ry.pts[1];
      for (const p of ry.pts) if (Math.abs(p.r - target) < Math.abs(best.r - target)) best = p;
      return best;
    }));
    const shards = [];
    for (let i = 0; i < (real ? 46 : 28); i++) {
      const a = rnd() * Math.PI * 2, spd = 200 + rnd() * 560;
      shards.push({
        x: cx + (rnd() - .5) * 32, y: cy + (rnd() - .5) * 32,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 110,
        rot: rnd() * 6.28, vr: (rnd() - .5) * 16,
        sz: (i % 3 ? 4 + rnd() * 10 : 10 + rnd() * 20), red: i % 9 === 0,
      });
    }

    const t0 = performance.now();
    const drawFrame = now => {
      if (!glassEl) return;
      const el = (now - t0) / 1000;
      ctx.clearRect(0, 0, W, H);
      const prog = el < .03 ? .25 : el < .065 ? .58 : 1.0;
      const limR = maxR * prog;

      if (!real && el < .20) {
        const fk = 1 - el / .20;
        const gr = ctx.createRadialGradient(cx, cy, 2, cx, cy, W * .42);
        gr.addColorStop(0, `rgba(255,255,255,${(.9 * fk).toFixed(3)})`);
        gr.addColorStop(.32, `rgba(255,25,55,${(.32 * fk).toFixed(3)})`);
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      }

      for (let ri = 0; ri < 2; ri++) {
        if (real || prog < (ri === 0 ? .24 : .55)) continue;
        for (let i = 0; i < N_RAYS; i++) {
          const a = rings[ri][i], b = rings[ri][(i + 1) % N_RAYS];
          const p0 = ri === 0 ? { x: cx, y: cy } : rings[0][i];
          ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.closePath();
          ctx.fillStyle = (i + ri) % 4 === 0 ? 'rgba(255,255,255,0.11)' : (i + ri) % 4 === 1 ? 'rgba(175,235,255,0.08)' : 'rgba(255,255,255,0.03)';
          ctx.fill();
        }
      }

      const strokeCracks = (ox, oy, col, lwMul) => {
        ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (const ry of rays) {
          ctx.lineWidth = ry.w * lwMul;
          ctx.beginPath(); ctx.moveTo(ry.pts[0].x + ox, ry.pts[0].y + oy);
          for (let k = 1; k < ry.pts.length; k++) {
            if (ry.pts[k].r > limR) break;
            ctx.lineTo(ry.pts[k].x + ox, ry.pts[k].y + oy);
          }
          ctx.stroke();
        }
        for (let ri = 0; ri < rings.length; ri++) {
          if (prog < (ri === 0 ? .22 : ri === 1 ? .52 : .95)) continue;
          ctx.lineWidth = Math.max(.6, (1.7 - ri * .32) * lwMul);
          const rg = rings[ri];
          ctx.beginPath(); ctx.moveTo(rg[0].x + ox, rg[0].y + oy);
          for (let i = 1; i <= rg.length; i++) { const p = rg[i % rg.length]; ctx.lineTo(p.x + ox, p.y + oy); }
          ctx.stroke();
        }
      };
      if (!real) {
        strokeCracks(2, 2, 'rgba(0,0,0,0.82)', 1.4);
        strokeCracks(-1.4, 0, 'rgba(255,30,70,0.48)', .85);
        strokeCracks(1.4, 0, 'rgba(130,235,255,0.48)', .85);
        strokeCracks(0, 0, 'rgba(250,253,255,0.95)', 1.0);
      }

      if (el < 1.25) {
        const aSh = Math.max(0, 1 - el / 1.2);
        for (const sh of shards) {
          const sx = sh.x + sh.vx * el, sy = sh.y + sh.vy * el + 460 * el * el;
          ctx.save(); ctx.translate(sx, sy); ctx.rotate(sh.rot + sh.vr * el);
          const z = sh.sz, gl = Math.max(0, Math.sin(sh.rot + sh.vr * el * 1.3));   // el brillo cambia al girar (atrapa la luz)
          ctx.beginPath(); ctx.moveTo(0, -z * .7); ctx.lineTo(z * .62, -z * .1); ctx.lineTo(z * .4, z * .5); ctx.lineTo(-z * .45, z * .42); ctx.lineTo(-z * .3, -z * .2); ctx.closePath();
          const gd = ctx.createLinearGradient(-z, -z, z, z);
          if (sh.red) { gd.addColorStop(0, `rgba(255,120,140,${(.8 * aSh).toFixed(3)})`); gd.addColorStop(1, `rgba(120,0,20,${(.35 * aSh).toFixed(3)})`); }
          else { gd.addColorStop(0, `rgba(255,255,255,${((.25 + .6 * gl) * aSh).toFixed(3)})`); gd.addColorStop(.5, `rgba(190,225,255,${(.14 * aSh).toFixed(3)})`); gd.addColorStop(1, `rgba(120,160,200,${(.06 * aSh).toFixed(3)})`); }
          ctx.fillStyle = gd; ctx.fill();
          ctx.strokeStyle = `rgba(255,255,255,${((.45 + .5 * gl) * aSh).toFixed(3)})`; ctx.lineWidth = 1.2; ctx.stroke();
          if (gl > .85) { ctx.fillStyle = `rgba(255,255,255,${(aSh * (gl - .85) * 6).toFixed(3)})`; ctx.fillRect(-1.5, -z * .55, 3, 3); }
          ctx.restore();
        }
      }
      if (real && el < 1.0) {
        for (let i = 0; i < 70; i++) {
          const a = (i * 2.39996) % (Math.PI * 2), sp = 120 + (i * 37 % 100) * 7, d = sp * el;
          const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d + 300 * el * el, tw = .5 + .5 * Math.sin(el * 40 + i);
          ctx.fillStyle = `rgba(255,255,255,${((1 - el) * tw * .9).toFixed(3)})`; ctx.fillRect(x, y, 2, 2);
        }
      }
      if (el < 1.7) glassRaf = requestAnimationFrame(drawFrame);
    };
    glassRaf = requestAnimationFrame(drawFrame);
  };
  const hideGlassCrack = () => {
    const pr = window.CF_PANTALLA_ROTA;
    if (pr) {
      const t0 = performance.now(), fade = () => { if (window.CF_PANTALLA_ROTA !== pr) return; const k = (performance.now() - t0) / 320; if (k >= 1) { window.CF_PANTALLA_ROTA = null; return; } pr.op = 1 - k; requestAnimationFrame(fade); };
      requestAnimationFrame(fade);
    }
    if (glassRaf) { cancelAnimationFrame(glassRaf); glassRaf = 0; }
    if (!glassEl) return;
    const el = glassEl; glassEl = null;
    el.style.opacity = '0';
    setTimeout(() => { try { el.remove(); } catch (e) { } }, 340);
  };

  const makeActorCanvas = (url, fallbackCol, onReady) => {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = fallbackCol || '#222'; ctx.fillRect(0, 0, 64, 64);
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, 64, 64);
      ctx.drawImage(img, 0, 0, 64, 64);
      if (onReady) onReady(cv, ctx);
    };
    img.src = url;
    return cv;
  };

  const toTrack = clip => {
    if (!clip || !clip.samples) return null;
    const tr = clip.samples.map(row => ({ t: row[0], p: Object.fromEntries(clip.channels.map((k, i) => [k, row[i + 1]])) }));
    tr.cinematic = true;
    return tr;
  };

  const sampleArr = (arr, t) => {
    if (!arr || !arr.length) return null;
    const fidx = clamp(t * (D ? D.fps : 30), 0, arr.length - 1);
    const i0 = Math.floor(fidx), i1 = Math.min(arr.length - 1, i0 + 1), u = fidx - i0;
    const a = arr[i0], b = arr[i1];
    if (i0 === i1) return a;
    const out = new Array(a.length);
    for (let k = 0; k < a.length; k++) out[k] = a[k] + (b[k] - a[k]) * u;
    return out;
  };

  let rktM = null, chrM = null, rktAnim = null, chrAnim = null, rktTrack = null, chrTrack = null;
  let chrKnife = null, rktProxy = null, uiMeshes = [], uiRoot = null;
  const rktSkmF = { alive: true, eyeAnim: null, eyeAnimT: null };
  const chrSkmF = { alive: true, action: { name: 'awaken' } };   // peleador falso para la cara de las skins con modelo
  const rktVoidMats = [], chrVoidMats = [];
  let chrOutlineMat = null;

  // Corazón 3D de Determinación para la transición 3D del tick 194
  const soul3d = typeof makePixelHeart === 'function' ? makePixelHeart(1.15, '#ff0028') : null;
  if (soul3d) {
    soul3d.grp.visible = false;
    soul3d.grp.renderOrder = 950;
    soul3d.mat.depthTest = false;
    soul3d.hiMat.depthTest = false;
    stage.add(soul3d.grp);
  }


  // ===== Agujero negro en el piso (lo ven todos): disco negro con remolino que se enfurece mientras espera a Chara =====
  // el dueño lo ve aparecer al volver el mundo real (el corazón cae dentro); los demás desde el primer instante (Rocket cae en él)
  let hole = null, holeKnife = null, emerged = false, landed = false, caught = false;
  const _hw = new V3(), _hk = new V3(), _hd = new V3(), _hl = new V3(), _z = new V3(0, 0, 1), _y = new V3(0, 1, 0);
  if (HOYO) {
    const U = { uTime: { value: 0 }, uOpen: { value: 0 }, uRage: { value: 0 }, uFlash: { value: 0 } };
    const geo = new THREE.PlaneGeometry(5, 5); geo.rotateX(-Math.PI / 2);
    const mat = new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 vUv; uniform float uTime, uOpen, uRage, uFlash;
        void main(){
          vec2 p = (vUv - .5) * 5.; float r = length(p), an = atan(p.y, p.x);
          float R = .95 * uOpen;                                               // radio del agujero (m)
          float disco = 1. - smoothstep(R - .06, R + .02, r);
          float sw = .5 + .5 * sin(an * 3. + r * 7. - uTime * (3. + 5. * uRage));         // brazos del remolino
          float sw2 = .5 + .5 * sin(an * 5. - r * 11. + uTime * (4. + 6. * uRage));
          float borde = smoothstep(R + .95, R, r) * smoothstep(R - .1, R + .04, r);          // anillo de acreción
          vec3 frio = vec3(.42, .12, .85), rojo = vec3(1., .08, .18);
          vec3 col = mix(frio, rojo, uRage) * (.35 + .9 * sw) + vec3(1., .75, .85) * sw2 * borde * .35 * (.4 + uRage);
          float a = max(disco, borde * (.25 + .6 * sw) * uOpen);
          col = mix(col, vec3(.02, 0., .03) + vec3(.2, .02, .06) * sw2 * (1. - smoothstep(0., R, r)) * uRage, disco);
          col += vec3(1., .85, .9) * uFlash * (1. - smoothstep(0., R + 1.4, r));
          a = clamp(a + uFlash * .5 * (1. - smoothstep(0., R + 1.4, r)), 0., 1.);
          gl_FragColor = vec4(col, a * min(1., uOpen * 3.));
        }`,
    });
    const mesh = new THREE.Mesh(geo, mat); mesh.position.y = .03; mesh.renderOrder = 6; mesh.visible = false; mesh.frustumCulled = false;
    stage.add(mesh); _disposables.push(geo, mat);
    hole = { mesh, U, op: 0 };
    holeKnife = buildKnife(1.0); holeKnife.visible = false; holeKnife.castShadow = false; stage.add(holeKnife);
  }
  const holeTick = (t, dt) => {
    if (!hole) return;
    const tOpen = local ? T_WORLD - .12 : 0, tClose = DUR + T_CAIDA + .5;
    let op = t < tOpen ? 0 : 1 - Math.pow(1 - clamp((t - tOpen) / .45, 0, 1), 3);
    if (t > tClose) op *= 1 - clamp((t - tClose) / .7, 0, 1);
    const wait = local ? clamp((t - T_WORLD) / (DUR - T_WORLD), 0, 1) : clamp((t - ENT) / (DUR - ENT), 0, 1);
    const U = hole.U;
    if (hole.op <= 0 && op > 0) { stage.localToWorld(_hw.set(0, .1, 0)); sfx('boom', _hw, .8); ringAt(_hw, '#8a2bff', 3.2, .5, 'flat'); }
    hole.op = op;
    U.uTime.value += dt; U.uOpen.value = op; U.uRage.value = t >= DUR ? 1 : wait;
    U.uFlash.value = Math.max(0, U.uFlash.value - dt * 2.4);
    hole.mesh.visible = op > .01;
    if (op > .2 && Math.random() < Math.min(1, dt * (14 + 40 * U.uRage.value))) {   // brasas que el agujero chupa y escupe
      const an = Math.random() * TAU, rr = .9 + Math.random() * 1.3;
      stage.localToWorld(_hw.set(Math.cos(an) * rr, .08, Math.sin(an) * rr));
      emit(_hw.x, _hw.y, _hw.z, -Math.sin(an) * 1.6 - Math.cos(an) * .9, 1 + Math.random() * 2.2 * (.4 + U.uRage.value), Math.cos(an) * 1.6 - Math.sin(an) * .9,
        Math.random() < .5 ? '#ff1e44' : '#7a2bff', .1 + Math.random() * .08, .55, -.2, 1);
    }
    if (!local && wait > .3 && !landed && Math.random() < dt * 2) { stage.localToWorld(_hw.set(0, .1, 0)); shakeFrom(_hw, .06 + .08 * wait); }
  };
  // el cuchillo sale disparado del agujero, gira en lo alto y baja a la mano de Chara
  const knifeTick = ts => {
    if (!holeKnife || caught) return;
    const m = f.model;
    let on = ts >= .25;
    if (on) {
      m.root.updateMatrixWorld(true);
      // mano izquierda (atrapa) y derecha (la de siempre)
      if (m.armL) { m.armL.localToWorld(_hl.set(0, -10 * PX, 0)); stage.worldToLocal(_hl); } else _hl.set(.4, 1.2, .5);
      if (m.gripRot) { m.gripRot.getWorldPosition(_hk); stage.worldToLocal(_hk); } else _hk.set(-.4, 1.2, .5);
      const up = clamp((ts - .25) / .38, 0, 1), dive = clamp((ts - .95) / (T_AGARRE - .95), 0, 1);
      if (ts < T_AGARRE) {
        const yUp = .1 + 4.4 * (1 - Math.pow(1 - up, 3));
        _hw.set(Math.sin(ts * 3) * .35 * (1 - dive), yUp + Math.sin(ts * 7) * .12 * (1 - dive), .25 * up);
        _hw.lerp(_hl, dive * dive * dive);
        if (dive > 0) { _hd.copy(_hl).sub(_hw); if (_hd.lengthSq() > 1e-4) holeKnife.quaternion.setFromUnitVectors(_z, _hd.normalize()); }
        else { holeKnife.rotation.set(-Math.PI / 2 + Math.sin(ts * 5) * .25, 0, 0); holeKnife.rotateOnWorldAxis(_y, ts * (up < 1 ? 16 : 5)); }
      } else if (ts < T_PASE) {
        _hw.copy(_hl); holeKnife.rotation.set(0, 0, 0);   // sujeto en la izquierda, la punta hacia adelante
      } else {
        const k = clamp((ts - T_PASE) / (T_MANO - T_PASE), 0, 1);   // lanzado de una mano a la otra, en arco y girando
        _hw.lerpVectors(_hl, _hk, k * k * (3 - 2 * k)); _hw.y += Math.sin(k * Math.PI) * .45;
        holeKnife.rotation.set(0, 0, 0); holeKnife.rotateX(-k * Math.PI * 4);
      }
      holeKnife.position.copy(_hw);
      if (Math.random() < .6) { stage.localToWorld(_hd.copy(_hw)); emit(_hd.x, _hd.y, _hd.z, 0, .2, 0, Math.random() < .5 ? '#ff1e38' : '#1a0006', .09, .3, 0, 1); }
    }
    holeKnife.visible = on;
    if (ts >= T_AGARRE && !hole.catchFx) {
      hole.catchFx = true; hole.U.uFlash.value = .6;
      ringAt(chestOf(f), '#ff1133', 2.2, .3, 'face'); burst(chestOf(f), 14, '#ff1133', 6, .12, .4, 0); sfx('draw', f.pos);
    }
    if (ts >= T_MANO) {   // la derecha lo recibe: desde aquí es el cuchillo de su mano de siempre
      caught = true; holeKnife.visible = false; f._charaKnife = true;
      ringAt(chestOf(f), '#ffffff', 1.4, .2, 'face'); sfx('draw', f.pos);
    }
  };
  // salida de Chara (t = segundos desde que acaba la intro)
  const emergeTick = (a, ts, dt) => {
    if (!emerged) {
      emerged = true;
      setBlackout(false);
      f.cineHide = false; f._charaFace = true; f._charaKnife = false;
      a.bbClip = 'ulti_salida_chara'; a.bbStart = DUR;
      if (local && hudEl) hudEl.style.visibility = savedHudVis;
      if (rktM) rktM.root.visible = false;
      if (chrM) chrM.root.visible = false;
      for (const p of auraPix) p.m.visible = false;
      if (soul3d) soul3d.grp.visible = false;
      if (VFX) VFX.brillo.visible = false;
      if (f.model && f.model.root) f.model.root.visible = true;
      if (f.spear) { f.spear.visible = false; }
      stage.localToWorld(_hw.set(0, .1, 0)); sfx('boom', _hw, 1); shakeFrom(_hw, .35);
      if (hole) hole.U.uFlash.value = .9;
    }
    knifeTick(ts);
    if (!landed && ts >= T_CAIDA) {
      landed = true;
      stage.localToWorld(_hw.set(0, .08, 0));
      ringAt(_hw, '#ff2040', 4.2, .45, 'flat'); ringAt(_hw, '#ffffff', 2.4, .25, 'flat');
      burst(_hw, 26, '#ff1133', 9, .15, .5, 0); burst(_hw, 14, '#d8d0c0', 5, .2, .6, 2);
      sfx('land', _hw, 1); shakeFrom(_hw, .55);
      if (local) G.fovKick = Math.max(G.fovKick || 0, 9);
      if (hole) hole.U.uFlash.value = 1;
    }
    if (hole && ts > T_CAIDA - .1 && ts < T_CAIDA + .5 && Math.random() < dt * 40) {   // polvo y brasas del aterrizaje
      const an = Math.random() * TAU; stage.localToWorld(_hw.set(Math.cos(an) * 1.1, .08, Math.sin(an) * 1.1));
      emit(_hw.x, _hw.y, _hw.z, Math.cos(an) * 2.2, 1.2, Math.sin(an) * 2.2, Math.random() < .6 ? '#ff1e38' : '#d8d0c0', .13, .4, .5, 1);
    }
    f.iframes = Math.max(f.iframes, .3);
  };

  if (D && local) {
    f.cineHide = true;
    const hasCustom = !!f.customSkin;
    let rktCv;
    if (hasCustom) {
      rktCv = document.createElement('canvas'); rktCv.width = 64; rktCv.height = 64;
      const rctx = rktCv.getContext('2d');
      // f.customSkin solo dice si hay skin propia; la imagen está en f.skin (canvas de la skin)
      if (f.skin) { try { rctx.drawImage(f.skin, 0, 0, 64, 64); } catch (e) { } }
    } else {
      rktCv = makeActorCanvas('personajes/rocket/skin_base_bbs.png', '#1a1e26', (cv, ctx) => {
        for (const cx of [1, 2, 5, 6]) for (const ry of [5, 6]) { ctx.clearRect(8 + cx, 8 + ry, 1, 1); ctx.clearRect(40 + cx, 8 + ry, 1, 1); }
        if (rktM && rktM.tex) rktM.tex.needsUpdate = true;
      });
    }
    // skin del juego con modelo (Ali...): el actor de Rocket en la cinemática es ese modelo
    const skmId = f.skinModelo || (f.model && typeof f.model.skinModelo === 'string' ? f.model.skinModelo : null);
    rktM = buildFighterModel(f.ch, rktCv, rktCv, hasCustom ? !!f.customSlim : true, stage, skmId ? { skinModelo: skmId } : null);
    stage.add(rktM.root);
    rktAnim = new Animator(rktM); rktAnim.bbR6 = true;
    rktTrack = toTrack(D.rktClip);

    // ojos de la skin personalizada: los guardados con el editor de ojos o, si no tiene, se arman desde los píxeles de su cara
    let ojosO = hasCustom ? f.ojosCF : null;
    if (hasCustom && !ojosO && !skmId && typeof ojosDesdeSkin === 'function') {
      const fi = f.faceInfo;
      const row = fi && (fi.ok || fi.visor) ? fi.row : 3;
      try { ojosO = ojosDesdeSkin(rktCv, fi && fi.tall ? 2 : 1, clamp(row, 2, 6)); } catch (e) { ojosO = null; }
    }
    rktProxy = { model: rktM, facePreset: hasCustom || skmId ? null : 'rocket', eyes3d: null, ojosCF: ojosO };
    if (skmId) { /* la skin del juego trae sus propios ojos */ }
    else if (hasCustom && ojosO && typeof ojosAttach === 'function') {
      ojosAttach(rktProxy, ojosO);
      const e3 = rktProxy.eyes3d;
      if (e3 && e3.grp) {
        e3.grp.visible = true;
        // abre los huecos de los ojos en la skin de la cinemática (como hace el juego) para que se vean los ojos 3D animados
        const o = ojosO, f0 = e3.fila, g = rktCv.getContext('2d');
        if (f0 >= 1 && o.parpado) { g.fillStyle = `rgb(${o.parpado[0]},${o.parpado[1]},${o.parpado[2]})`; for (const cx of [1, 2, 5, 6]) { g.fillRect(8 + cx, 8 + f0 - 1, 1, 1); g.clearRect(40 + cx, 8 + f0 - 1, 1, 1); } }
        for (let r = 0; r < (o.alto || 2); r++) for (const cx of [1, 2, 5, 6]) { g.clearRect(8 + cx, 8 + f0 + r, 1, 1); g.clearRect(40 + cx, 8 + f0 + r, 1, 1); }
        if (rktM.tex) rktM.tex.needsUpdate = true;
      }
    } else if (!hasCustom && typeof bbsEyesAttach === 'function') {
      bbsEyesAttach(rktProxy);
      if (rktProxy.eyes3d && rktProxy.eyes3d.grp) rktProxy.eyes3d.grp.visible = true;
    }
    toVoidShader(rktM.root, rktVoidMats, false, VFX && VFX.LUZ_R);

    const chrCv = makeActorCanvas('personajes/rocket/skin_chara.png', '#2e7d32', () => {
      if (chrM && chrM.tex) chrM.tex.needsUpdate = true;
    });
    // Chara es un MODELO (skins_juego/chara, oculta en la lista): ojos que parpadean y miran, pelo con física
    const charaModelo = window.CF_SKINS_MODELO && CF_SKINS_MODELO.chara ? { skinModelo: 'chara' } : null;
    chrM = buildFighterModel(f.ch, chrCv, chrCv, true, stage, charaModelo);
    stage.add(chrM.root);
    chrAnim = new Animator(chrM); chrAnim.bbR6 = true;
    chrTrack = toTrack(D.chrClip);
    chrOutlineMat = toVoidShader(chrM.root, chrVoidMats, true, VFX && VFX.LUZ_C);
    chrVoidMats.forEach(m => { m.opacity = 0; });

    chrKnife = buildKnife(1.0);
    toVoidShader(chrKnife, chrVoidMats, false, VFX && VFX.LUZ_C);
    chrKnife.visible = false;
    if (chrM.gripRot) chrM.gripRot.add(chrKnife);

    if (local && D.ui && D.ui.length) {
      uiRoot = new THREE.Group();
      scene.add(uiRoot);
      const loader = new THREE.TextureLoader();
      for (const item of D.ui) {
        const tx = loader.load(item.tex);
        tx.magFilter = tx.minFilter = THREE.NearestFilter; tx.generateMipmaps = false;
        tx.colorSpace = THREE.SRGBColorSpace;
        const geo = new THREE.PlaneGeometry(0.84, 0.328);
        const mat = new THREE.MeshBasicMaterial({ map: tx, transparent: true, opacity: 1, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.visible = false;
        mesh.renderOrder = 999;
        uiRoot.add(mesh);
        uiMeshes.push({ mesh, mat, item });
        _disposables.push(tx, geo, mat);
      }
    }
  }

  // Aura roja pixelada 3D alrededor de Chara
  const auraGeo = new THREE.BoxGeometry(1.0 * PX, 1.0 * PX, 1.0 * PX);
  const auraMat1 = new THREE.MeshBasicMaterial({ color: VFX ? 0xcc1a2e : 0xff1133, transparent: true, opacity: .92, fog: false, blending: VFX ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !VFX });
  const auraMat2 = new THREE.MeshBasicMaterial({ color: VFX ? 0x8a3a2a : 0x7a0018, transparent: true, opacity: .88, fog: false, blending: VFX ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !VFX });
  _disposables.push(auraGeo, auraMat1, auraMat2);
  const auraPix = [];
  for (let i = 0; i < 30; i++) {
    const pm = new THREE.Mesh(auraGeo, i % 3 ? auraMat1 : auraMat2);
    pm.visible = false;
    stage.add(pm);
    auraPix.push({ m: pm, ph: i / 30, ang: i * 2.39996, rad: .36 + (i % 5) * .11, spd: .75 + (i % 4) * .22 });
  }

  // Cámara exacta BBS + pullback 3D suave desde el Corazón al mundo real
  const _pos = new V3(), _look = new V3(), _heartStart = new V3(), _heartEnd = new V3(0, HOYO ? .12 : 1.25, 0);
  let worldRestored = false, camStartPos = null, camStartLook = null, camStartFov = 0;
  // ===== Efectos de cámara encima del plano de BBS (no cambian el encuadre, le dan peso) =====
  // golpes sincronizados con la animación: zoom de golpe (fov), giro, temblor suave y separación de colores
  // fov: zoom de golpe · roll: giro · sh: temblor · ca: color corrido · bl: desenfoque hacia el centro
  // fl: destello [r,g,b,fuerza] · ds: se apaga el color · dz: la cámara retrocede y vuelve (resorte) · pre: se abre antes del golpe
  const GOLPES = [
    { t: 2.40, fov: -3, roll: .02, sh: .12, ca: .12, bl: .25, fl: [.6, 0, .08, .22] },         // aparece Chara
    { t: 3.60, fov: -2, roll: -.015, ca: .2, bl: .35 },                                      // corte de plano
    { t: 5.42, fov: -6, roll: .04, sh: .35, ca: .18, bl: .6, fl: [1, 1, 1, .25], dz: .18 },  // golpe fuerte a Rocket
    { t: 7.56, fov: -4, roll: -.028, sh: .25, ca: .1, bl: .4, dz: .1 },                      // lo vuelve a sacudir
    // CHOQUE CON LA PANTALLA: se abre un instante antes, golpe seco hacia adentro, la cámara rebota hacia atrás,
    // la imagen pierde el color un momento, destello blanco y desenfoque fuerte hacia el impacto
    { t: 8.20, fov: -16, roll: .09, sh: .5, ca: .45, bl: 1.3, fl: [1, 1, 1, .85], ds: .65, dz: .45, pre: 5, dec: 5 },
    { t: 8.33, fov: -4, roll: -.045, sh: .35, ca: .15, bl: .4, dz: -.12 },                   // rebote
    { t: 9.27, fov: -6, ca: .35, bl: .5, fl: [.9, .05, .1, .3] },                             // sale el cuchillo
    { t: 9.70, fov: -8, sh: .2, ca: .28, bl: .7, fl: [1, .1, .15, .5], ds: .3 },              // nace el corazón
    { t: T_WORLD, fov: 0, bl: .8, fl: [1, 1, 1, .6] },                                        // vuelve al mundo
  ];
  const golpeHecho = {};
  const fxOk = typeof window.CF_CINE_FX_OK === 'function' && window.CF_CINE_FX_OK();
  const camFx = (t, dt) => {
    let fov = 0, roll = 0, bl = 0, ds = 0, dz = 0, fr = 0, fg = 0, fb = 0, fa = 0;
    GOLPES.forEach((g, i) => {
      const d = t - g.t;
      if (g.pre && d < 0 && d > -.14) fov += g.pre * Math.sin((d + .14) / .14 * Math.PI * .5);   // anticipación
      if (d < 0) return;
      if (!golpeHecho[i]) { golpeHecho[i] = true; if (g.sh) G.shake = Math.max(G.shake || 0, g.sh); if (g.ca) CAMFX.ca = Math.max(CAMFX.ca || 0, g.ca); }
      const e = d < .04 ? d / .04 : Math.exp(-(d - .04) * (g.dec || 6.5));   // entra de golpe y se va suave
      fov += g.fov * e; roll += (g.roll || 0) * e * Math.cos(d * 18);
      bl += (g.bl || 0) * Math.exp(-d * 9);
      ds += (g.ds || 0) * Math.exp(-d * 6);
      if (g.dz) dz += g.dz * Math.exp(-d * 6) * Math.cos(d * 20);
      if (g.fl) { const a = g.fl[3] * Math.exp(-d * 13); fr += g.fl[0] * a; fg += g.fl[1] * a; fb += g.fl[2] * a; fa += a; }
    });
    // cámara en mano: respiración lenta (más nerviosa cuando aparece Chara)
    const ch = t > 2.4 ? 1 : 0, amp = .0035 + .003 * ch;
    const hx = (Math.sin(t * 1.3) * .6 + Math.sin(t * 2.9 + 1.7) * .3 + Math.sin(t * 7.1 + .4) * .1 * ch) * amp;
    const hy = (Math.sin(t * 1.1 + 2.1) * .6 + Math.sin(t * 3.3 + .5) * .3 + Math.sin(t * 6.3 + 2.2) * .1 * ch) * amp;
    // latido de Determinación mientras está Chara: el plano respira con el corazón
    const lat = ch && t < 9.7 ? Math.pow(Math.max(0, Math.sin(t * 7.2)), 8) * .9 : 0;
    // temblor suave (no salta de cuadro a cuadro): baja solo
    const sk = G.shake || 0;
    const sx = (Math.sin(t * 47.3) * .6 + Math.sin(t * 89.1 + 1.3) * .4) * sk * .012, sy = (Math.sin(t * 53.7 + 2.1) * .6 + Math.sin(t * 77.9) * .4) * sk * .012;
    if (sk > 0) G.shake = Math.max(0, sk - dt * 2.4);
    if (fxOk) {
      // franjas negras de cine (entran al empezar y salen al volver al mundo), viñeta que se cierra con Chara y late con el corazón
      const barsIn = clamp(t / .45, 0, 1), barsOut = t > T_WORLD ? clamp(1 - (t - T_WORLD) / (DUR - T_WORLD), 0, 1) : 1;
      const fx = window.CF_CINE_FX || (window.CF_CINE_FX = {});
      fx.bars = .085 * barsIn * barsIn * (3 - 2 * barsIn) * barsOut * barsOut;
      fx.vig = (.22 + .28 * ch + lat * .25) * barsOut;
      fx.blur = Math.min(1.6, bl); fx.cx = .5; fx.cy = .52; fx.desat = Math.min(.8, ds);
      fx.flash = fa > .002 ? [fr / fa, fg / fa, fb / fa, Math.min(.9, fa)] : null;
    }
    return { fov: fov - lat, roll: roll + Math.sin(t * .9) * .006 * ch, px: hx + sx, py: hy + sy, dz };
  };
  if (local && D) {
    G.camScript = {
      fn(dt) {
        const a = f.action;
        if (!f.alive || !a || a.name !== 'rkAwaken') return false;
        const t = a.t;

        if (t < T_WORLD) {
          if (blackoutOn) enforceBlackout();
          const c = sampleArr(D.cam, Math.min(t, D.dur));
          if (!c) return false;
          const dir = fwd(originYaw), perp = rightOf(originYaw);
          const yw = c[3] * Math.PI / 180, pt = c[4] * Math.PI / 180, cp = Math.cos(pt);
          _pos.copy(originPos).addScaledVector(perp, c[0]).addScaledVector(dir, c[2]); _pos.y += c[1];
          const fx = camFx(t, dt);
          _look.copy(_pos).addScaledVector(dir, Math.cos(yw) * cp).addScaledVector(perp, Math.sin(yw) * cp); _look.y -= Math.sin(pt);
          camera.position.copy(_pos); camera.up.set(0, 1, 0); camera.lookAt(_look);
          camera.rotateZ(c[5] * Math.PI / 180 + CAMFX.roll + fx.roll);
          camera.rotateY(fx.px); camera.rotateX(fx.py); if (fx.dz) camera.translateZ(fx.dz);
          const fov = clamp((c[6] || 45) + fx.fov, 18, 105);
          cam.fov = fov; camera.fov = fov; camera.updateProjectionMatrix();
          camStartPos = _pos.clone();
          camStartLook = _look.clone();

          if (uiRoot && uiMeshes.length) {
            uiRoot.position.copy(camera.position);
            uiRoot.quaternion.copy(camera.quaternion);
            for (const u of uiMeshes) {
              const fr = sampleArr(u.item.frames, Math.min(t, D.dur));
              if (!fr) continue;
              const vis = fr[0] >= .5 && fr[1] > .01 && t < T_TRANS;
              u.mesh.visible = vis;
              if (!vis) continue;
              u.mat.opacity = fr[1];
              const ro = u.item.relOff || [0, 0, 0.75];
              u.mesh.position.set(ro[0] + fr[2], ro[1] + fr[3], -(ro[2] + fr[4]));
              u.mesh.rotation.order = 'ZYX';
              u.mesh.rotation.set(fr[5], fr[6], fr[7]);
              u.mesh.scale.set(fr[8] || 1, fr[9] || 1, fr[10] || 1);
            }
          }
        } else {
          // Pullback 3D suave desde el último plano BBS hasta la cámara de combate detrás de Chara
          const k = clamp((t - T_WORLD) / (DUR - T_WORLD), 0, 1);
          const sm = k >= 1 ? 1 : 1 - Math.pow(2, -10 * k);   // sale rápido y frena suave
          const dir = fwd(originYaw), pitch = .22, cpp = Math.cos(pitch);
          const d3 = new V3(dir.x * cpp, -Math.sin(pitch), dir.z * cpp), Rr = rightOf(originYaw);
          const foc = cam.focus ? cam.focus : new V3(originPos.x, originPos.y + 1.65, originPos.z);
          const endPos = foc.clone().addScaledVector(d3, -(cam.roomDist || cam.dist)).addScaledVector(Rr, cam.shoulder || 0);
          const endLook = endPos.clone().add(d3);
          if (camStartPos && camStartLook) {
            _pos.lerpVectors(camStartPos, endPos, sm); _pos.y += Math.sin(sm * Math.PI) * .6;   // sube en arco
            _look.lerpVectors(camStartLook, endLook, sm);
          } else {
            _pos.copy(endPos); _look.copy(endLook);
          }
          camera.position.copy(_pos); camera.up.set(0, 1, 0); camera.lookAt(_look);
          camera.rotateZ(Math.sin(k * Math.PI) * .05 * (1 - k));   // un poco de giro que se endereza al llegar
          if (!camStartFov) camStartFov = camera.fov;
          const fov = camStartFov + ((cam.fov || 70) - camStartFov) * sm - Math.exp(-k * 9) * 6 * (1 - k);   // golpe de zoom al salir del vacío
          camFx(t, dt);   // franjas y destellos siguen hasta el final
          camera.fov = fov; camera.updateProjectionMatrix();
        }
        return true;
      },
      handoff: 650,
      cleanup() {
        window.CF_CINE_FX = null;
        if (VFX) VFX.fin();
        setBlackout(false);
        hideGlassCrack();
        stopCineAudios();
        muteGameAudio(false);
        if (hudEl) hudEl.style.visibility = savedHudVis;
        cam.yaw = originYaw; cam.pitch = .22;
      },
    };
  }

  const sfxFlags = {};
  const fireSfx = (key, t, atT, file, vol) => {
    if (!sfxFlags[key] && t >= atT) { sfxFlags[key] = true; playCineSfx(file, vol); }
  };

  let crackedGlass = false, transStarted = false;
  const _chrWp = new V3();
  startAction(f, {
    name: 'rkAwaken', bbClip: HOYO && !local ? 'ulti_entrada_hoyo' : 'despertar_accion', bbStart: 0, dur: DUR_ALL,
    noControl: true, armor: true, speedMul: 0, eyes: false,
    tick(a, t, dt) {
      f.vel.x = f.vel.z = 0;

      // 11 sonidos personalizados de ElevenLabs sincronizados a los ticks exactos de la cinemática BBS
      // Música de Chara: espera a que termine la pista editada (11.20s) y entra directo en el drop (6.35s) al liberar a Chara
      if (local && typeof ULT_MUS === 'object' && ULT_MUS) {
        if (t < T_MUS) {
          if (ULT_MUS.track && ULT_MUS.track.el && !ULT_MUS.track.el.paused) {
            try { ULT_MUS.track.el.pause(); ULT_MUS.track.el.currentTime = 0; } catch (e) { }
          }
        } else if (!sfxFlags.ultMus) {
          sfxFlags.ultMus = true;
          if (savedAudio && typeof AUDIO_LEVELS === 'object') {
            AUDIO_LEVELS.music = savedAudio.music;
            if (typeof applyAudioLevels === 'function') applyAudioLevels();
          }
          if (!ULT_MUS.track && typeof ultMusic === 'function') ultMusic('rocket');
          if (ULT_MUS.track && ULT_MUS.track.el) {
            try { ULT_MUS.track.el.currentTime = 6.35; ULT_MUS.track.el.play().catch(() => { }); } catch (e) { }
          }
        }
      }

      // Agujero negro: los demás ven caer a Rocket; al acabar la intro sale Chara (todos)
      if (HOYO) {
        if (!local) {
          if (t < ENT + .2) { a.bbClip = 'ulti_entrada_hoyo'; a.bbStart = 0; }
          f.cineHide = t >= ENT + .12 && t < DUR;   // Rocket ya cayó dentro: sin cuerpo hasta que sale Chara
        }
        holeTick(t, dt);
        if (t >= DUR) { emergeTick(a, t - DUR, dt); return; }
        if (!local) return;
      }
      if (D && t >= D.blackoutAt && t < T_WORLD) setBlackout(true);
      if (VFX) VFX.update(t, dt, VFX._chara || 0, blackoutOn ? (voidMat ? voidMat.opacity : 1) : 0);
      if (!crackedGlass && t >= 164 / 20) {
        crackedGlass = true;
        showGlassCrack();
      }
      if (t >= T_TRANS && glassEl) hideGlassCrack();

      // Transición 3D en tick 194 (9.70s -> 10.48s): Corazón 3D nace en el pecho de Chara y ella se funde al negro
      if (t >= T_TRANS && t < T_WORLD) {
        const u = clamp((t - T_TRANS) / (T_WORLD - T_TRANS), 0, 1);
        if (!transStarted) {
          transStarted = true;
          if (chrM && chrM.torso) {
            chrM.root.updateMatrixWorld(true);
            chrM.torso.getWorldPosition(_chrWp);
            stage.worldToLocal(_chrWp);
            _heartStart.copy(_chrWp);
            _heartStart.y += .22;
          } else {
            _heartStart.set(0, 1.35, 0);
          }
          ringAt(stage.localToWorld(_heartStart.clone()), '#ff0028', 2.6, .45, 'face');
        }
        // Chara se vuelve blanca estilo silueta Undertale y se desvanece dejando SOLO el Corazón 3D
        const fadeOut = 1 - clamp((u - .15) / .55, 0, 1);
        if (rktM) rktM.root.visible = false;
        if (chrM) {
          chrM.root.visible = fadeOut > .02;
          for (const mt of chrVoidMats) {
            mt.opacity = mt === chrOutlineMat ? fadeOut * .9 : fadeOut;
            if (mt !== chrOutlineMat && mt.color) mt.color.setRGB(1 + u * 2, 1 + u * 2, 1 + u * 2);
          }
        }
        for (const p of auraPix) p.m.visible = false;
        if (soul3d) {
          const blink = u > .45 ? (Math.floor((t - T_TRANS) * 16) % 2 === 0 ? 1 : .2) : 1;
          soul3d.grp.visible = true;
          soul3d.grp.position.copy(_heartStart);
          soul3d.grp.rotation.y = Math.sin(t * 5) * .35;
          const sc = (u < .2 ? (u / .2) * 1.35 : 1.15 + .18 * Math.sin(t * 24));
          soul3d.grp.scale.setScalar(sc);
          soul3d.mat.opacity = blink;
          soul3d.hiMat.opacity = blink;
          if (VFX) { VFX.brillo.visible = true; VFX.brillo.position.copy(_heartStart); VFX.brillo.scale.setScalar(sc * (1.5 + .25 * Math.sin(t * 24))); VFX.brillo.material.opacity = blink; }
        }
        if (VFX) { VFX.fuego.visible = false; VFX._chara = 1; }
        return;
      }

      // Fase final 3D (10.48s -> 11.56s): la esfera negra se abre al mundo real y el Corazón 3D entra al pecho de Chara jugable
      if (t >= T_WORLD) {
        const u = clamp((t - T_WORLD) / (DUR - T_WORLD), 0, 1);
        if (!worldRestored) {
          worldRestored = true;
          setBlackout(false);
          if (rktM) rktM.root.visible = false;
          if (chrM) chrM.root.visible = false;
          for (const p of auraPix) p.m.visible = false;
          f._charaFace = true;   // el modelo de Chara se monta ya (oculto) para que aparezca sin tirón al salir del agujero
          if (!HOYO) {
            f.cineHide = false; f._charaKnife = true;
            if (f.model && f.model.root) f.model.root.visible = true;
            if (f.spear) { f.spear.visible = true; setSpear(f, true); }
            if (typeof updateCharaFx === 'function') updateCharaFx(f, f.model, dt, t);
            ringAt(chestOf(f), '#ff1133', 4.5, .5, 'face');
            burst(chestOf(f), 26, '#ff1133', 8, .14, .5, 0);
          }
        }
        if (voidMesh && voidMat) {
          const vo = Math.max(0, 1 - u / .42);
          voidMesh.visible = vo > .01;
          voidMat.opacity = vo;
        }
        if (soul3d) {
          const hu = clamp(u / .55, 0, 1);
          const sm = hu * hu * (3 - 2 * hu);
          soul3d.grp.visible = hu < .98;
          soul3d.grp.position.lerpVectors(_heartStart, _heartEnd, sm);
          soul3d.grp.rotation.y += dt * 7;
          soul3d.grp.scale.setScalar(Math.max(.05, 1.2 * (1 - sm)));
          soul3d.mat.opacity = 1 - sm;
          soul3d.hiMat.opacity = 1 - sm;
          if (VFX) { VFX.brillo.visible = hu < .98; VFX.brillo.position.copy(soul3d.grp.position); VFX.brillo.scale.setScalar(Math.max(.05, 1.8 * (1 - sm))); VFX.brillo.material.opacity = 1 - sm; }
        }
        if (VFX) VFX.update(t, dt, 1, voidMat && voidMesh && voidMesh.visible ? voidMat.opacity : 0);
        return;
      }

      if (!D) return;
      const ts = Math.floor(Math.min(t, D.dur) * 20 / 2.0) * 2.0 / 20;
      if (rktAnim && rktTrack) {
        rktAnim.bbR6 = true;
        rktAnim.play(rktTrack, Math.min(ts, D.rktClip.length), dt, true);
      }
      const eyeTrack = D.rktClip && (D.rktClip.eyes || D.rktClip.ojos);
      if (rktProxy && rktProxy.eyes3d && rktProxy.eyes3d.grp) {
        rktProxy.eyes3d.grp.visible = true;
        if (eyeTrack && typeof bbsEyeSample === 'function') {
          const ev = bbsEyeSample(eyeTrack, Math.min(ts, D.rktClip.length));
          if (ev) {
            const PAR = { eyebrow_er: 'eyebrow_r', eyebrow_el: 'eyebrow_l' };
            for (const [en, arr] of Object.entries(rktProxy.eyes3d.parts)) {
              const d = ev[en], pd = PAR[en] ? ev[PAR[en]] : null;
              const dx = (d ? d[0] : 0) + (pd ? pd[0] : 0);
              const dy = (d ? d[1] : 0) + (pd ? pd[1] : 0);
              const sy = d ? d[2] : 1;
              for (const pm of arr) {
                const b = pm.userData.base;
                if (!b) continue;
                pm.position.set(b.x - dx * PX, b.y + dy * PX, b.z);
                pm.scale.set(1, sy * (pm.userData.sy0 || 1), 1);   // sy0: ojos de skin con otro alto
              }
            }
          }
        }
      }
      // skin del juego con modelo (Ali...): sus ojos siguen la misma animación de ojos de Rocket (y el pelo/falda se mueven)
      if (rktM && rktM.skmVida && eyeTrack && typeof bbsEyeSample === 'function') {
        rktSkmF.eyeAnim = bbsEyeSample(eyeTrack, Math.min(ts, D.rktClip.length)); rktSkmF.eyeAnimT = ts;
        try { rktM.skmVida(dt, camera, rktSkmF); } catch (e) { }
      }
      if (chrAnim && chrTrack) {
        chrAnim.bbR6 = true;
        chrAnim.play(chrTrack, Math.min(ts, D.chrClip.length), dt, true);
      }
      if (chrM && chrM.skmVida && chrM.root.visible) { try { chrM.skmVida(dt, camera, chrSkmF); } catch (e) { } }   // cara enojada que parpadea y mira a la cámara
      let chrAlpha = 1;
      if (chrM && D.chrRgba) {
        const c = sampleArr(D.chrRgba, ts);
        if (c) {
          chrAlpha = c[3];
          const vis = chrAlpha > .01;
          chrM.root.visible = vis;
          if (vis) {
            for (const mt of chrVoidMats) {
              if (mt === chrOutlineMat) {
                mt.opacity = chrAlpha * (.65 + .25 * Math.sin(t * 14));
              } else {
                mt.opacity = chrAlpha;
                if (mt.color) mt.color.setRGB(c[0], c[1], c[2]);
              }
            }
          }
        }
      }
      if (VFX) VFX._chara = chrM && chrM.root.visible ? clamp(chrAlpha, 0, 1) : 0;
      if (chrM && chrM.torso) {
        const showAura = chrM.root.visible && chrAlpha > .15;
        if (showAura) {
          chrM.root.updateMatrixWorld(true);
          chrM.torso.getWorldPosition(_chrWp);
          stage.worldToLocal(_chrWp);
        }
        if (VFX) {
          VFX.fuego.visible = showAura;
          if (showAura) { VFX.fuego.position.set(_chrWp.x, Math.max(0, _chrWp.y - 1.15), _chrWp.z); VFX.fuegoU.uA.value = chrAlpha * (.85 + .15 * Math.sin(t * 17)); }
        }
        for (const p of auraPix) {
          p.m.visible = showAura;
          if (!showAura) continue;
          const cyc = (t * p.spd + p.ph) % 1;
          const a0 = p.ang + t * 1.6;
          p.m.position.set(
            _chrWp.x + Math.cos(a0) * p.rad,
            _chrWp.y - .6 + cyc * 1.75,
            _chrWp.z + Math.sin(a0) * p.rad
          );
          const sc = (1 - Math.abs(cyc - .5) * 1.6) * chrAlpha;
          p.m.scale.setScalar(Math.max(.12, sc));
        }
      }
      if (chrKnife && D.chrKnifeVis) {
        const fi = clamp(Math.round(ts * D.fps), 0, D.chrKnifeVis.length - 1);
        chrKnife.visible = D.chrKnifeVis[fi] > 0 && chrM.root.visible;
        if (chrKnife.visible && D.chrKnifeTr) {
          const kv = sampleArr(D.chrKnifeTr, ts);
          if (kv) {
            chrKnife.position.set(-kv[0], kv[1], -kv[2]);
            chrKnife.rotation.order = 'ZYX';
            chrKnife.rotation.set(-kv[3], kv[4], -kv[5]);
            chrKnife.scale.set(kv[6] || 1, kv[7] || 1, kv[8] || 1);
          }
        }
      }
    },
    onEnd() {
      window.CF_PANTALLA_ROTA = null; window.CF_CINE_FX = null;
      if (VFX) VFX.fin();
      setBlackout(false);
      hideGlassCrack();
      stopCineAudios();
      muteGameAudio(false);
      f.cineHide = false;
      f._charaFace = false;
      f._charaKnife = false;
      if (holeKnife) holeKnife.visible = false;
      if (rktM) disposeModel(rktM, stage);
      if (chrM) disposeModel(chrM, stage);
      if (soul3d) soul3d.dispose();
      if (voidMesh) { voidMesh.geometry.dispose(); voidMesh.material.dispose(); }
      for (const d of _disposables) { try { d.dispose(); } catch (e) { } }
      scene.remove(stage);
      if (uiRoot) scene.remove(uiRoot);
      if (local) {
        if (hudEl) hudEl.style.visibility = savedHudVis;
        if (G.camScript) G.camScript = null;
        cam.yaw = originYaw; cam.pitch = .22;
      }
      if (f.alive) {
        runUlt(f, true);
        G.fovKick = Math.max(G.fovKick || 0, 7);
      }
    },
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

/* ===== personajes/sebolla/Skills/Code/sebollaMoves.js ===== */
/* Habilidades de Seb0lla y Verity · personaje: sebolla
   Extraídas de js/game.js para mantener el motor desacoplado de personajes individuales. */
(function () {
  const sebClip = n => (bbSet('sebolla') && bbSet('sebolla')[n]) ? n : null;

  // Paquete Sorpresa: caja que cae, tiembla y explota
  CF.mover('sebPackage', function (f, o) {
    const tg = findTarget(f, 22), F = fwd(f.yaw);
    startAction(f, {
      name: 'sebPackage', bbClip: sebClip('habilidad_1_paquete'), dur: .6, speedMul: .25, aim: true,
      anim: [[0, 'throwW', 500], [.25, 'throw', 700]],
      steps: [{ at: .25, fn: () => {
        const dest = clampArena(tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 11, 0, f.pos.z + F.z * 11), 1.5); dest.y = groundAt(dest.x, dest.z);
        const start = front(f, .8, 2.0), T = .8, grp = new THREE.Group(), bg = new THREE.BoxGeometry(.8, .8, .8), bm = new THREE.MeshBasicMaterial({ color: '#b08040' }), rg = new THREE.BoxGeometry(.84, .16, .84), rm = new THREE.MeshBasicMaterial({ color: '#ffffff' });
        const r1 = new THREE.Mesh(rg, rm), r2 = new THREE.Mesh(rg, rm); r2.rotation.y = Math.PI / 2; grp.add(new THREE.Mesh(bg, bm), r1, r2); grp.position.copy(start); scene.add(grp);
        sfx('swing', f.pos); warnCircle(dest, 3.6, o.color, T + .8); let t = 0, landed = false, wait = 0, closed = false, untrack = () => {};
        const done = () => { if (closed) return; closed = true; untrack(); scene.remove(grp); bg.dispose(); bm.dispose(); rg.dispose(); rm.dispose(); };
        untrack = trackSkillObj(f, 3.0, done);
        const nd = ndt(); const tick = () => { if (closed) return; const dt = nd();
          t += dt;
          if (!landed) {
            const u = Math.min(1, t / T); grp.position.set(start.x + (dest.x - start.x) * u, start.y + (dest.y + .4 - start.y) * u + 4.5 * Math.sin(Math.PI * u), start.z + (dest.z - start.z) * u); grp.rotation.x += .25; grp.rotation.z += .17;
            if (u >= 1) { landed = true; grp.rotation.set(0, 0, 0); sfx('hit', dest, .6); burst(new V3(dest.x, dest.y + .3, dest.z), 8, '#d8d0c0', 3, .2, .4, .5); }
          } else {
            wait += dt; grp.position.y = dest.y + .4 + Math.abs(Math.sin(wait * 30)) * .08 * wait; grp.rotation.y = Math.sin(wait * 40) * .25;
            if (wait >= .8) {
              const c = new V3(dest.x, dest.y + .6, dest.z); explode(f, c, 3.6, { dmg: o.dmg || 8, stun: 1.0, kb: 8, up: 9, ragdoll: .5, color: o.color, hitstop: .08, shake: .4 });
              popText(c, '¡SORPRESA!', '#ffd91a', 24); burst(c, 30, '#ffd91a', 9, .22, .6, .5); done(); return;
            }
          }
          if (G.state === 'play') later(0, tick); else done();
        };
        tick();
      } }],
    });
  });

  // Perla de Ender: se teletransporta a donde cae
  CF.mover('sebPearl', function (f, o) {
    const tg = findTarget(f, 24), F = fwd(f.yaw);
    startAction(f, {
      name: 'sebPearl', bbClip: sebClip('habilidad_2_perla'), dur: .45, speedMul: .3, aim: true,
      anim: [[0, 'throwW', 500], [.18, 'throw', 700]],
      steps: [{ at: .18, fn: () => {
        const dest = tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 12, 0, f.pos.z + F.z * 12);
        if (tg) { const back = new V3(f.pos.x - dest.x, 0, f.pos.z - dest.z).normalize(); dest.addScaledVector(back, 2); }
        clampArena(dest, 1.5); dest.y = groundAt(dest.x, dest.z);
        const start = front(f, .8, 1.6), T = .55, bg = new THREE.SphereGeometry(.24, 10, 8), bm = glowMat('#2fe0b0', .95), ball = new THREE.Mesh(bg, bm); ball.position.copy(start); scene.add(ball); sfx('tp', f.pos); let t = 0, closed = false, untrack = () => {};
        const done = () => { if (closed) return; closed = true; untrack(); scene.remove(ball); bg.dispose(); bm.dispose(); };
        untrack = trackSkillObj(f, 2.0, done);
        const nd = ndt(); const tick = () => { if (closed) return; const dt = nd();
          t += dt; const u = Math.min(1, t / T);
          ball.position.set(start.x + (dest.x - start.x) * u, start.y + (dest.y + .5 - start.y) * u + 3 * Math.sin(Math.PI * u), start.z + (dest.z - start.z) * u);
          emit(ball.position.x, ball.position.y, ball.position.z, rand(-1, 1), rand(-1, 1), rand(-1, 1), '#b57aff', .14, .3, 0, 0);
          if (u < 1 && G.state === 'play') { later(0, tick); return; }
          done();
          if (G.state !== 'play') return;
          ghost(f, '#b57aff', .6, .4); burst(chestOf(f), 22, '#b57aff', 6, .2, .5, -.2);
          if (!f.remote) { f.pos.set(dest.x, dest.y, dest.z); f.vel.set(0, 0, 0); }
          ringAt(new V3(dest.x, dest.y + .1, dest.z), '#b57aff', 3, .4); sfx('tp', dest);
          explode(f, new V3(dest.x, dest.y + .8, dest.z), 2.4, { dmg: o.dmg || 5, stun: .6, kb: 5, up: 4, color: '#b57aff', hitstop: .06, shake: .25 });
        };
        tick();
      } }],
    });
  });

  // Creeper: "ssssss" mientras carga (no lo pueden interrumpir) y explota
  CF.mover('sebCreeper', function (f, o) {
    const R = o.r || 5.5;
    startAction(f, {
      name: 'sebCreeper', bbClip: sebClip('habilidad_3_creeper'), dur: 1.0, speedMul: .1, armor: true, aim: true,
      anim: [[0, 'charge', 500], [.85, 'castUp', 900]],
      start: () => { popText(chestOf(f), 'Ssssss…', '#7dff6a', 22); sfx('zap', f.pos); warnCircle(new V3(f.pos.x, groundAt(f.pos.x, f.pos.z), f.pos.z), R, '#7dff6a', .95); },
      tick: (a, t) => { f.flashT = Math.floor(t * 10) % 2 === 0 ? .08 : 0; if (Math.random() < .5) emit(f.pos.x + rand(-.4, .4), f.pos.y + rand(.5, 1.8), f.pos.z + rand(-.4, .4), 0, rand(1, 3), 0, '#7dff6a', .16, .4, 0, 1); },
      steps: [{ at: .9, fn: () => {
        const c = new V3(f.pos.x, f.pos.y + 1, f.pos.z); popText(chestOf(f), '¡BOOM!', '#ffb03a', 28);
        explode(f, c, R, { dmg: o.dmg || 12, kb: 12, up: 9, ragdoll: 1, color: '#ffb03a', guardBreak: true, hitstop: .12, shake: .6 }); burst(c, 40, '#7dff6a', 10, .25, .7, .3);
      } }],
    });
  });

  // Yunque: la marca sigue al rival un momento y cae un yunque
  CF.mover('sebAnvil', function (f, o) {
    const tg = findTarget(f, 22), F = fwd(f.yaw), P = clampArena(tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 8, 0, f.pos.z + F.z * 8), 1.5);
    startAction(f, {
      name: 'sebAnvil', bbClip: sebClip('habilidad_4_yunque'), dur: .7, speedMul: .2, aim: true,
      anim: [[0, 'point', 500]],
      steps: [{ at: .3, fn: () => {
        const bg = new THREE.BoxGeometry(1.3, .5, .9), tg2 = new THREE.BoxGeometry(.8, .45, .6), bm = new THREE.MeshBasicMaterial({ color: '#4a505c' }), an = new THREE.Group(), b = new THREE.Mesh(bg, bm), t2 = new THREE.Mesh(tg2, bm); t2.position.y = .45; an.add(b, t2); scene.add(an);
        sfx('whoosh', P); let t = 0, warned = false, closed = false, untrack = () => {}; const R = 2.6;
        const done = () => { if (closed) return; closed = true; untrack(); scene.remove(an); bg.dispose(); tg2.dispose(); bm.dispose(); };
        untrack = trackSkillObj(f, 2.5, done);
        const nd = ndt(); const tick = () => { if (closed) return; const dt = nd();
          t += dt;
          if (t < .6 && tg && tg.alive) { P.x += (tg.pos.x - P.x) * .08; P.z += (tg.pos.z - P.z) * .08; }
          P.y = groundAt(P.x, P.z);
          if (!warned) { warned = true; warnCircle(P, R, '#cfd3da', .9); }
          const u = clamp((t - .6) / .35, 0, 1); an.position.set(P.x, P.y + .3 + 16 * (1 - u * u), P.z);
          if (t >= .95) {
            const c = new V3(P.x, P.y + .8, P.z); explode(f, c, R, { dmg: o.dmg || 11, kb: 2, up: 3, ragdoll: 1.2, color: '#cfd3da', guardBreak: true, hitstop: .12, shake: .6 }); crackDecal(new V3(P.x, P.y, P.z), 3); sfx('heavy', c); popText(c, '¡CLONC!', '#ffffff', 24);
            later(.6, done); return;
          }
          if (G.state === 'play') later(0, tick); else done();
        };
        tick();
      } }],
    });
  });

  // Rayo de Verity (despierta): Verity se pone delante, se enfada y dispara
  CF.mover('sebBeam', function (f, o) {
    verityGo(f, () => front(f, 3.4, 2.4), 2.1, 1.5, 'angry');
    MOVES.beam(f, { eyes: false, len: 30, width: 1.1, dur: 1.2, dmg: o.dmg || 3, charge: .7, push: 8, gb: true, color: '#ffd91a', fromFn: () => (f.verity ? f.verity.pos.clone() : front(f, 3.4, 2.4)), bbClip: sebClip('despertar_rayo') });
  });

  // Variantes (despierta): Lovity lo cura y Antiverity dispara sombras
  CF.mover('sebVariants', function (f, o) {
    startAction(f, {
      name: 'sebVariants', bbClip: sebClip('despertar_variantes'), dur: .9, speedMul: .15, aim: true,
      anim: [[0, 'castUp', 500]],
      steps: [{ at: .38, fn: () => {
        const dur = o.dur || 9, ents = ['love', 'anti'].map((k, i) => { const v = makeVerity(k); v.g.scale.setScalar(.01); v.pos = new V3(f.pos.x, f.pos.y + 2, f.pos.z); scene.add(v.g); return { v, kind: k, ang: i * Math.PI, cd: .8 + i * .4 }; });
        sfx('tp', f.pos); burst(chestOf(f), 20, '#ff7ab8', 6, .2, .5, .3); popText(chestOf(f), '¡Mis amigas!', '#ff7ab8', 20); let t = 0, closed = false, untrack = () => {};
        const stop = () => { if (closed) return; closed = true; untrack(); ents.forEach(e => disposeVerity(e.v)); };
        untrack = trackSkillObj(f, dur + 1.0, stop);
        const nd = ndt(); const loop = () => { if (closed) return; const dt = nd();
          t += dt;
          for (const e of ents) {
            e.ang += dt * 2.2; const tx = f.pos.x + Math.cos(e.ang) * 2.3, tz = f.pos.z + Math.sin(e.ang) * 2.3, ty = f.pos.y + 2 + .4 * Math.sin(t * 3 + e.ang);
            e.v.pos.lerp(new V3(tx, ty, tz), Math.min(1, dt * 8)); e.v.g.position.copy(e.v.pos); e.v.g.scale.setScalar(Math.max(.01, Math.min(1, t * 3) * .55 * (t > dur - 1 ? Math.max(0, dur - t) : 1))); verityBillboard(e.v);
            e.cd -= dt;
            if (e.cd <= 0 && f.alive) {
              if (e.kind === 'love') { e.cd = 1; if (f.hp < f.maxHp) { f.hp = Math.min(f.maxHp, f.hp + 1.5); burst(chestOf(f), 5, '#ff7ab8', 3, .14, .4, 1); } }
              else {
                let best = null, bd = 20; for (const g of enemiesOf(f)) { const d = chestOf(g).distanceTo(e.v.pos); if (d < bd) { bd = d; best = g; } }
                if (best) { e.cd = 1.1; const c = chestOf(best); spawnProj(f, Math.atan2(c.x - e.v.pos.x, c.z - e.v.pos.z), { from: e.v.pos.clone(), color: '#7a5cff', speed: 34, size: .28, long: 1.4, homing: 3.5, range: 24, dmg: 3, stun: .35, kb: 2 }); sfx('zap', e.v.pos, .4); } else e.cd = .3;
              }
            }
          }
          if (t < dur && f.alive && G.state === 'play') later(0, loop); else stop();
        };
        loop();
      } }],
    });
  });

  // Eclipse (despierta): Verity se hace enorme sobre el rival y cae de golpe
  CF.mover('sebEclipse', function (f, o) {
    const tg = findTarget(f, 22), F = fwd(f.yaw), C = clampArena(tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 8, 0, f.pos.z + F.z * 8), 2), R = o.r || 6.5; C.y = groundAt(C.x, C.z);
    startAction(f, {
      name: 'sebEclipse', bbClip: sebClip('despertar_eclipse'), dur: 2.2, speedMul: .15, aim: true, armor: true,
      anim: [[0, 'castUp', 500], [1.75, 'slamDown', 900]],
      steps: [
        { at: .4, fn: () => { verityGo(f, () => new V3(C.x, C.y + 9, C.z), 1.4, 3.4, 'open'); warnCircle(C, R, '#ffd91a', 1.45); sfx('whoosh', C); popText(chestOf(f), '¡Eclipse!', '#ffd91a', 24); screenFlash(.2); } },
        { at: 1.75, fn: () => verityGo(f, () => new V3(C.x, C.y + 1.4, C.z), .35, 3.4, 'angry') },
        { at: 1.9, fn: () => { explode(f, new V3(C.x, C.y + 1, C.z), R, { dmg: o.dmg || 14, kb: 10, up: 12, ragdoll: 1.2, color: '#ffd91a', guardBreak: true, hitstop: .12, shake: .6 }); lightColumn(C, '#ffd91a', 24); screenFlash(.5); sfx('boom', C); } },
      ],
    });
  });

  // Control Remoto: manejas a Verity con el teclado mientras Seb0lla se queda quieto
  CF.mover('sebRemote', function (f, o) {
    const dur = o.dur || 3.4;
    startAction(f, {
      name: 'sebRemote', dur: dur + .5, noControl: true, speedMul: 0, anim: [[0, 'point', 500]],
      start: () => {
        popText(chestOf(f), '¡Control remoto!', '#ffd91a', 20); sfx('tp', f.pos);
        const P = front(f, 1.5, 2.2); f.sebRem = { pos: P.clone(), t: 0, dur, hit: new Map(), dmg: o.dmg || 3.5 };
        verityGo(f, () => (f.sebRem ? f.sebRem.pos : front(f, .4, 2.6)), dur + .3, 1.1, 'open');
      },
      onEnd: () => { f.sebRem = null; if (f.verity) f.verity.ov = null; },
    });
  });

  // Ruleta de Verity: apuesta con resultado al azar
  CF.mover('sebRoulette', function (f, o) {
    const tg = findTarget(f, 22), F = fwd(f.yaw), C = tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 6, f.pos.y, f.pos.z + F.z * 6);
    startAction(f, {
      name: 'sebRoulette', dur: 1.5, noControl: true, speedMul: 0, aim: true, anim: [[0, 'castUp', 500]],
      start: () => {
        popText(chestOf(f), '¡Gira, Verity!', '#ffd91a', 20); sfx('whoosh', f.pos);
        const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g2 = cv.getContext('2d'), cols = ['#ff4d4d', '#4dd2ff', '#ffd91a', '#7dff6a', '#b06bff'];
        for (let i = 0; i < 5; i++) { g2.fillStyle = cols[i]; g2.beginPath(); g2.moveTo(64, 64); g2.arc(64, 64, 62, i / 5 * TAU, (i + 1) / 5 * TAU); g2.fill(); }
        g2.strokeStyle = '#fff'; g2.lineWidth = 5; g2.beginPath(); g2.arc(64, 64, 61, 0, TAU); g2.stroke(); g2.fillStyle = '#1b1306'; g2.beginPath(); g2.arc(64, 64, 9, 0, TAU); g2.fill();
        const tex = new THREE.CanvasTexture(cv), ge = new THREE.CircleGeometry(1.2, 20), ma = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide }), wh = new THREE.Mesh(ge, ma);
        addFx(wh, 1.2, (ob, k) => { ob.position.set(f.pos.x, f.pos.y + 3.6, f.pos.z); ob.quaternion.copy(camera.quaternion); ob.rotateZ(-(1 - Math.pow(1 - k, 3)) * 22); const sc = k < .15 ? k / .15 : k > .85 ? 1 + (k - .85) * 2 : 1; ob.scale.setScalar(Math.max(.01, sc)); ma.opacity = k > .9 ? (1 - k) / .1 : 1; }, () => { ge.dispose(); ma.dispose(); tex.dispose(); });
      },
      steps: [{ at: 1.2, fn: () => {
        const r = Math.random() * 100;
        if (r < 28) { popText(chestOf(f), '¡BOOM!', '#ff4d4d', 28); explode(f, new V3(C.x, groundAt(C.x, C.z) + 1, C.z), 4.2, { dmg: o.dmg || 11, kb: 10, up: 11, ragdoll: 1, color: '#ff4d4d', guardBreak: true, hitstop: .1, shake: .5 }); }
        else if (r < 50) { popText(chestOf(f), '¡CURA!', '#4dd2ff', 28); f.hp = Math.min(f.maxHp, f.hp + 26); burst(chestOf(f), 24, '#4dd2ff', 6, .2, .6, .4); ringAt(new V3(f.pos.x, f.pos.y + .1, f.pos.z), '#4dd2ff', 3, .5); }
        else if (r < 72) { popText(chestOf(f), '¡TURBO!', '#ffd91a', 28); f.turbo = 6; burst(chestOf(f), 24, '#ffd91a', 8, .2, .6, .4); }
        else if (r < 92) { popText(chestOf(f), '¡ESCUDO!', '#7dff6a', 28); f.sebShield = 20; f.sebShieldT = 5; f.sebAbs = 0; burst(chestOf(f), 24, '#7dff6a', 6, .2, .6, .4); }
        else { popText(chestOf(f), 'Nada…', '#b06bff', 24); burst(chestOf(f), 8, '#b06bff', 4, .15, .5, .3); }
        sfx('tp', f.pos);
      } }],
    });
  });

  // Cuenta Regresiva: calcomanía-bomba que se contagia
  CF.mover('sebBomb', function (f, o) {
    const tg = findTarget(f, 22); if (!tg) return false;
    startAction(f, {
      name: 'sebBomb', dur: .8, speedMul: .2, aim: true, anim: [[0, 'throw', 500]],
      start: () => popText(chestOf(f), '¡Pégate, Verity!', '#ffd91a', 20),
      steps: [
        { at: .2, fn: () => { verityGo(f, () => chestOf(tg).add(new V3(0, .8, 0)), .55, .9, 'angry'); slashLine(chestOf(f), chestOf(tg), '#ffd91a', .3, .12); sfx('whoosh', f.pos); } },
        { at: .55, fn: () => { if (tg.alive) { tg.sebBomb = { t: 3.4, by: f, dmg: o.dmg || 12 }; popText(chestOf(tg), '¡3!', '#ffd91a', 30); burst(chestOf(tg), 14, '#ffd91a', 6, .18, .4, .2); sfx('hit', tg.pos); } } },
      ],
    });
  });

  // Buffering: círculo de carga sobre todos los rivales
  CF.mover('sebBuffer', function (f, o) {
    startAction(f, {
      name: 'sebBuffer', dur: 1.0, noControl: true, speedMul: 0, armor: true, anim: [[0, 'castUp', 500]],
      start: () => popText(chestOf(f), 'Cargando…', '#ffd91a', 22),
      steps: [{ at: .4, fn: () => {
        const dur = o.dur || 3.5; verityGo(f, () => new V3(f.pos.x, f.pos.y + 6, f.pos.z), 1.2, 2.2, 'open'); screenFlash(.2); sfx('ult', f.pos);
        for (const g of enemiesOf(f)) { if (Math.hypot(g.pos.x - f.pos.x, g.pos.z - f.pos.z) > 32) continue; g.buf = dur; popText(chestOf(g), '⌛', '#ffd91a', 24); ringAt(new V3(g.pos.x, g.pos.y + .1, g.pos.z), '#ffd91a', 2.5, .6); }
      } }],
    });
  });

  // Verity Rebotona: pelota que rebota por el piso y las paredes y vuelve
  CF.mover('sebBounce', function (f, o) {
    startAction(f, {
      name: 'sebBounce', dur: .6, speedMul: .25, aim: true, anim: [[0, 'throw', 500]],
      start: () => popText(chestOf(f), '¡Verity, rebota!', '#ffd91a', 20),
      steps: [{ at: .2, fn: () => {
        const F = fwd(f.yaw), pos = front(f, .8, 1.6), vel = new V3(F.x * 21, 5, F.z * 21), hit = new Map(), nd = ndt(); let bounces = 0, life = 0, back = false, done = false;
        verityGo(f, () => pos, 7, .9, 'open'); sfx('whoosh', pos);
        const end = () => { if (done) return; done = true; if (f.verity) f.verity.ov = null; };
        const tick = () => {
          const dt = nd(); life += dt;
          if (!back) {
            vel.y -= 24 * dt; pos.addScaledVector(vel, dt);
            const gy = groundAt(pos.x, pos.z) + .5;
            if (pos.y < gy) {
              pos.y = gy; vel.y = Math.abs(vel.y) * .88 + 3; bounces++;
              ringAt(new V3(pos.x, gy - .4, pos.z), '#ffd91a', 2.4, .3); burst(pos, 8, '#ffd91a', 5, .14, .3, .2); sfx('hit', pos, .5);
              hitArea(f, pos, 2.1, { dmg: o.dmg || 4, kb: 5, up: 7, stun: .3, color: '#ffd91a', hitstop: .03 });
            }
            if (groundAt(pos.x + vel.x * dt * 3, pos.z + vel.z * dt * 3) > pos.y + .1) { vel.x *= -.9; vel.z *= -.9; }
            for (const t of enemiesOf(f)) if (chestOf(t).distanceTo(pos) < 1.4 && G.time - (hit.get(t) || -9) > .45) { hit.set(t, G.time); if (applyHit(f, t, { dmg: o.dmg || 4, kb: 7, up: 6, stun: .3, color: '#ffd91a', hitstop: .04 }) && f.verity) f.verity.angryT = .4; }
            if (bounces >= 5 || life > 2.8) back = true;
          } else {
            const d = chestOf(f).sub(pos); if (d.length() < 1.3) { end(); return; } pos.addScaledVector(d.normalize(), 28 * dt);
          }
          emit(pos.x, pos.y, pos.z, rand(-1, 1), rand(0, 1), rand(-1, 1), '#ffd91a', .12, .3, 0, 1);
          if (f.alive && G.state === 'play' && life < 6) later(0, tick); else end();
        };
        tick();
      } }],
    });
  });

  // Sonrisa Eterna: pozo de gravedad con Verity gigante que sonríe y luego parpadea
  CF.mover('sebStare', function (f, o) {
    const tg = findTarget(f, 22), F = fwd(f.yaw), C = clampArena(tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 8, 0, f.pos.z + F.z * 8), 2), R = o.r || 5; C.y = groundAt(C.x, C.z);
    startAction(f, {
      name: 'sebStare', dur: .9, speedMul: .2, aim: true, anim: [[0, 'point', 500]],
      start: () => popText(chestOf(f), '¡Sonríe!', '#ffd91a', 22),
      steps: [{ at: .35, fn: () => {
        verityGo(f, () => new V3(C.x, C.y + 3.4, C.z), 2.9, 2.6, 'happy'); warnCircle(C, R, '#ffd91a', 2.6); sfx('whoosh', C);
        const nd = ndt(); let t = 0, blinked = false;
        const tick = () => {
          const dt = nd(); t += dt;
          for (const g of enemiesOf(f)) {
            if (g.remote || g.ragdoll > 0 || g.cineLock) continue;
            const dx = C.x - g.pos.x, dz = C.z - g.pos.z, d = Math.hypot(dx, dz);
            if (d < R && d > .7) { const st = Math.min(d - .6, 6 * dt); g.pos.x += dx / d * st; g.pos.z += dz / d * st; }
          }
          if (Math.random() < .5) { const a = rand(0, TAU), r = rand(R * .5, R); emit(C.x + Math.cos(a) * r, C.y + .3, C.z + Math.sin(a) * r, -Math.cos(a) * 5, rand(0, 2), -Math.sin(a) * 5, '#ffd91a', .14, .4, 0, 1); }
          if (t > 2.1 && !blinked) { blinked = true; verityGo(f, () => new V3(C.x, C.y + 1.8, C.z), .7, 3, 'angry'); popText(new V3(C.x, C.y + 3, C.z), '*parpadea*', '#ffd91a', 20); }
          if (t >= 2.5) { explode(f, new V3(C.x, C.y + 1, C.z), R, { dmg: o.dmg || 10, kb: 9, up: 12, ragdoll: 1.2, color: '#ffd91a', guardBreak: true, hitstop: .1, shake: .5 }); lightColumn(C, '#ffd91a', 18); return; }
          if (f.alive && G.state === 'play') later(0, tick);
        };
        tick();
      } }],
    });
  });

  // ¡Cámbiame, Verity!: Verity vuela y Seb0lla se cambia de lugar con ella (o con el rival que esté ahí)
  CF.mover('sebSwap', function (f, o) {
    const tg = findTarget(f, 26), F = fwd(f.yaw), dest = clampArena(tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 12, 0, f.pos.z + F.z * 12), 1.5); dest.y = groundAt(dest.x, dest.z);
    const from = f.pos.clone();
    startAction(f, {
      name: 'sebSwap', dur: .75, speedMul: .2, aim: true, anim: [[0, 'point', 500]],
      start: () => popText(chestOf(f), '¡Cámbiame, Verity!', '#ffd91a', 20),
      steps: [
        { at: .15, fn: () => { verityGo(f, () => new V3(dest.x, dest.y + 1.6, dest.z), .55, 1.1, 'angry'); ringAt(new V3(dest.x, dest.y + .1, dest.z), '#ffd91a', 3, .4); slashLine(chestOf(f), new V3(dest.x, dest.y + 1.6, dest.z), '#ffd91a', .3, .15); sfx('whoosh', dest); } },
        { at: .45, fn: () => {
          const sw = enemiesOf(f).find(g => !g.remote && g.alive && Math.hypot(g.pos.x - dest.x, g.pos.z - dest.z) < 2.7);
          burst(chestOf(f), 22, '#ffd91a', 7, .2, .5, .2); ringAt(new V3(from.x, from.y + .1, from.z), '#ffd91a', 2.5, .4);
          f.pos.set(dest.x, dest.y, dest.z); f.vel.set(0, 0, 0); burst(chestOf(f), 22, '#ffffff', 7, .2, .5, .2); sfx('tp', f.pos);
          if (sw) { sw.pos.set(from.x, from.y, from.z); sw.vel.set(0, 0, 0); applyHit(f, sw, { dmg: o.dmg || 6, stun: .9, kb: 0, up: 4, color: '#ffd91a', guardBreak: true, hitstop: .08 }); popText(chestOf(sw), '¡CAMBIADO!', '#ffd91a', 22); }
          else explode(f, new V3(dest.x, dest.y + 1, dest.z), 3.2, { dmg: o.dmg || 6, stun: .8, kb: 6, up: 6, color: '#ffd91a' });
          verityGo(f, () => front(f, .4, 2.6), .6, 1, 'happy');
        } },
      ],
    });
  });

  // Muro de Risa: escudo que absorbe y devuelve en una onda
  CF.mover('sebWall', function (f, o) {
    startAction(f, {
      name: 'sebWall', dur: .75, speedMul: .3, anim: [[0, 'castUp', 500]],
      start: () => popText(chestOf(f), '¡Muro de risa!', '#ffd91a', 20),
      steps: [{ at: .3, fn: () => {
        const dur = o.dur || 4; f.sebShield = o.hp || 28; f.sebShieldT = dur; f.sebAbs = 0; sfx('tp', f.pos);
        verityGo(f, () => { const a = G.time * 5; return new V3(f.pos.x + Math.cos(a) * 1.7, f.pos.y + 1.4 + Math.sin(a * 1.3) * .3, f.pos.z + Math.sin(a) * 1.7); }, dur, 1.1, 'happy');
        const g = new THREE.SphereGeometry(1.7, 18, 12), mt = glowMat('#ffd91a', .22), sh = new THREE.Mesh(g, mt);
        addFx(sh, dur + .1, (o2, k) => { o2.position.set(f.pos.x, f.pos.y + 1.1, f.pos.z); mt.opacity = f.sebShield > 0 ? .12 + .14 * Math.sin(k * 60) * .5 + .1 * (f.sebShield / (o.hp || 28)) : 0; }, () => { g.dispose(); mt.dispose(); });
      } }],
    });
  });

  // Mirada Fija (despierta): paraliza al rival con la mirada y lo fulmina
  CF.mover('sebGaze', function (f, o) {
    const tg = findTarget(f, 24); if (!tg) return false;
    startAction(f, {
      name: 'sebGaze', dur: 2.4, speedMul: .1, aim: true, armor: true, anim: [[0, 'point', 500]],
      start: () => popText(chestOf(f), '¡Mírame!', '#ffd91a', 22),
      steps: [
        { at: .3, fn: () => {
          const dir = new V3(f.pos.x - tg.pos.x, 0, f.pos.z - tg.pos.z).normalize();
          verityGo(f, () => new V3(tg.pos.x + dir.x * 2.8, tg.pos.y + 2.2, tg.pos.z + dir.z * 2.8), 1.9, 1.8, 'open');
          if (!tg.remote) { tg.stun = Math.max(tg.stun, 1.55); tg.vel.set(0, 0, 0); }
          popText(chestOf(tg), '¡TE VEO!', '#ffd91a', 24); warnCircle(tg.pos, 2.2, '#ffd91a', 1.4); sfx('whoosh', tg.pos);
        } },
        { at: 1.7, fn: () => {
          const vp = f.verity ? f.verity.pos.clone() : front(f, 3, 2.4), c = chestOf(tg);
          if (f.verity) f.verity.angryT = .6; slashLine(vp, c, '#ffd91a', .5, 1.1); slashLine(vp, c, '#ffffff', .4, .45); sfx('beam', c); screenFlash(.35);
          applyHit(f, tg, { dmg: o.dmg || 14, kb: 10, up: 10, ragdoll: 1.2, guardBreak: true, color: '#ffd91a', hitstop: .12, shake: .6 });
          lightColumn(new V3(tg.pos.x, tg.pos.y, tg.pos.z), '#ffd91a', 16);
        } },
      ],
    });
  });

  // Coro de Veritys (despierta): seis mini Veritys que disparan
  CF.mover('sebChoir', function (f, o) {
    startAction(f, {
      name: 'sebChoir', dur: 1.0, speedMul: .15, aim: true, anim: [[0, 'castUp', 500]],
      steps: [{ at: .4, fn: () => {
        const dur = o.dur || 8, ents = [];
        for (let i = 0; i < 6; i++) { const v = makeVerity('verity'); v.g.scale.setScalar(.01); v.pos = new V3(f.pos.x, f.pos.y + 2, f.pos.z); scene.add(v.g); ents.push({ v, ang: i / 6 * TAU, cd: .5 + i * .18 }); }
        sfx('tp', f.pos); burst(chestOf(f), 24, '#ffd91a', 7, .2, .5, .3); popText(chestOf(f), '¡Coro!', '#ffd91a', 22); let t = 0, done = false, untrack = () => {};
        const nd = ndt(), stop = () => { if (done) return; done = true; untrack(); ents.forEach(e => disposeVerity(e.v)); };
        untrack = trackSkillObj(f, dur + 2, stop);
        const tick = () => {
          if (done) return;
          const dt = nd(); t += dt;
          for (const e of ents) {
            e.ang += dt * 1.9; const R = 2.9, tx = f.pos.x + Math.cos(e.ang) * R, tz = f.pos.z + Math.sin(e.ang) * R, ty = f.pos.y + 1.9 + .5 * Math.sin(t * 3 + e.ang * 2);
            e.v.pos.lerp(new V3(tx, ty, tz), Math.min(1, dt * 8)); e.v.g.position.copy(e.v.pos); e.v.g.scale.setScalar(Math.max(.01, Math.min(1, t * 3) * .4 * (t > dur - 1 ? Math.max(0, dur - t) : 1))); verityBillboard(e.v);
            e.cd -= dt;
            if (e.cd <= 0 && f.alive) {
              let best = null, bd = 22; for (const g of enemiesOf(f)) { const d = chestOf(g).distanceTo(e.v.pos); if (d < bd) { bd = d; best = g; } }
              if (best) { e.cd = 1.4; const c = chestOf(best); verityFace(e.v, 'angry'); spawnProj(f, Math.atan2(c.x - e.v.pos.x, c.z - e.v.pos.z), { from: e.v.pos.clone(), color: '#ffd91a', speed: 36, size: .26, long: 1.3, homing: 3.2, range: 26, dmg: 1.8, stun: .25, kb: 2 }); sfx('zap', e.v.pos, .35); } else e.cd = .3;
            } else if (e.cd < .9) verityFace(e.v, 'happy');
          }
          if (t < dur && f.alive && !f._disposed && G.state === 'play') later(0, tick); else stop();
        };
        tick();
      } }],
    });
  });

  // Error Analógico (despierta): zona de VHS dañado que teletransporta a saltos
  CF.mover('sebGlitch', function (f, o) {
    const tg = findTarget(f, 22), F = fwd(f.yaw), C = clampArena(tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 9, 0, f.pos.z + F.z * 9), 2), R = o.r || 5.5; C.y = groundAt(C.x, C.z);
    startAction(f, {
      name: 'sebGlitch', dur: 1.0, speedMul: .15, aim: true, armor: true, anim: [[0, 'castUp', 500]],
      start: () => popText(chestOf(f), '¡Error!', '#7af7ff', 22),
      steps: [{ at: .35, fn: () => {
        verityGo(f, () => new V3(C.x, C.y + 4, C.z), 4.6, 1.6, 'angry'); warnCircle(C, R, '#7af7ff', 1); sfx('zap', C);
        const nd = ndt(); let t = 0, acc = 0, ring = 0;
        const tick = () => {
          const dt = nd(); t += dt; acc += dt; ring += dt;
          for (let i = 0; i < 4; i++) { const a = rand(0, TAU), r = rand(0, R); emit(C.x + Math.cos(a) * r, C.y + rand(.2, 3), C.z + Math.sin(a) * r, 0, rand(0, 2), 0, ['#7af7ff', '#ff3df0', '#ffffff'][Math.random() * 3 | 0], rand(.2, .5), .25, 0, 1); }
          if (ring > .9) { ring = 0; warnCircle(C, R, '#7af7ff', .9); }
          if (acc >= .5) {
            acc = 0;
            for (const g of enemiesOf(f)) {
              if (Math.hypot(g.pos.x - C.x, g.pos.z - C.z) > R || !g.alive) continue;
              applyHit(f, g, { dmg: o.dmg || 1.8, stun: .25, kb: 0, up: 0, color: '#7af7ff', hitstop: .02, noPico: true });
              if (!g.remote && g.ragdoll <= 0) { const a = rand(0, TAU), d = rand(1.5, 3), nx = g.pos.x + Math.cos(a) * d, nz = g.pos.z + Math.sin(a) * d; if (Math.hypot(nx - C.x, nz - C.z) < R + 1 && groundAt(nx, nz) <= g.pos.y + .2) { burst(chestOf(g), 8, '#ff3df0', 6, .2, .3, 0); g.pos.x = nx; g.pos.z = nz; burst(chestOf(g), 8, '#7af7ff', 6, .2, .3, 0); } }
            }
          }
          if (t < 4.5 && f.alive && G.state === 'play') later(0, tick);
        };
        tick();
      } }],
    });
  });

  // Todo lo Ve (despierta): marca a todos los rivales
  CF.mover('sebSee', function (f, o) {
    startAction(f, {
      name: 'sebSee', dur: 1.1, speedMul: .15, armor: true, anim: [[0, 'castUp', 500]],
      start: () => popText(chestOf(f), '¡Todo lo ve!', '#ffd91a', 24),
      steps: [{ at: .4, fn: () => {
        const dur = o.dur || 7; verityGo(f, () => new V3(f.pos.x, f.pos.y + 8, f.pos.z), dur * .6, 3.2, 'open'); screenFlash(.3); sfx('ult', f.pos);
        for (const g of enemiesOf(f)) { g.seen = dur; g.seenBy = f; popText(chestOf(g), 'OBSERVADO', '#ffd91a', 16); burst(chestOf(g), 10, '#ffd91a', 5, .16, .4, 0); }
      } }],
    });
  });
})();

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

/* ===== personajes/javi/Skills/Animation/Caída Libre/javiEdificio.coreografia.js ===== */
/* Coreografía (cinemática) · personaje: javi · habilidad: Caída Libre (despierto 3) · id: javiEdificio
   Javi agarra a la víctima del cuello y un portal se los lleva a un RASCACIELOS de 26 pisos (escenario aparte, en el cielo sobre el punto
   del agarre). Piso 22: la levanta y la estrella contra el piso (atraviesa 3 losas) -> salta por el agujero y la pisa (atraviesan 4 más) ->
   aterrizaje de superhéroe en el 15 -> la hace girar y la tira por la ventana -> cae en cámara lenta sobre un auto (techo hundido, vidrios,
   alarma) -> Javi la mira serio desde la ventana -> un portal se traga a la víctima, otro a Javi -> vuelven al mapa.
   Solo la ven Javi y la víctima: los demás ven el portal en el mapa y a los dos desaparecer.
   SECUENCIA DE BOTONES (el que juega a Javi): una tecla por golpe (Q/E/R/F; en el celular, tocar). Las 4 bien = muerte; si falla, daño alto.
   Animaciones: hechas en Blockbench -> blockbench/Javicubito/Javicubito_Edificio_Editar.bbmodel (generador tools/autor_javi_edificio.py):
   cine_edificio (Javi) y cine_vic_edificio (víctima). Los tiempos de aquí y de allá tienen que coincidir.
   Estilo (referencias: peleas de Jujutsu Kaisen y destrucción de películas de Marvel): planos cortos que cortan seco, cámara que cae con el
   personaje, planos quietos para el momento serio, impact frames en blanco y negro / rojo, líneas de velocidad, escombros con física,
   polvo en otra capa, papeles, varillas, vidrios y un silencio justo antes del golpe al auto. */
CF.coreografia('javiEdificio', function () {
  const DUR = 15.6, T_IN = .95, T_BACK = 14.4;
  const BEATS = [2.33, 4.45, 6.65, 9.35], QTE_PRE = .85, QTE_POST = .16, LETRAS = ['Q', 'E', 'R', 'F'];
  const FH = 4.2, NF = 26, BX = 11.2, BZ = 8, HX = -3.0, HZ = -3.2, PATCH = 3.6, SET_Y = 600;
  const F22 = 22 * FH, F19 = 19 * FH, F15 = 15 * FH;
  const BAYS = [-7.8, -4.4, -1.0, 2.4, 5.8, 9.2], BAY_W = 3.4, THROW_BAY = 1;
  const CAR = { x: -4.0, z: -15.5, roof: 1.48 }, PIV = { x: -4.4, z: HZ }, PORT22 = { x: 3.6, z: HZ };
  const PI = Math.PI, LY = .1;

  // ---------------------------------------------------------------- utilidades
  const sm = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const lerp = (a, b, k) => a + (b - a) * k;
  // Catmull-Rom no uniforme por claves [t, v0, v1, ...]: velocidad continua (no frena en cada clave)
  function cr(keys, t) {
    const n = keys.length, m = keys[0].length;
    if (t <= keys[0][0]) return keys[0].slice(1);
    if (t >= keys[n - 1][0]) return keys[n - 1].slice(1);
    let i = 0; while (i < n - 2 && t > keys[i + 1][0]) i++;
    const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(n - 1, i + 2)];
    const h = k2[0] - k1[0], u = (t - k1[0]) / h, u2 = u * u, u3 = u2 * u, out = [];
    for (let j = 1; j < m; j++) {
      const m1 = i === 0 ? 0 : (k2[j] - k0[j]) / (k2[0] - k0[0]) * h, m2 = i + 2 >= n ? 0 : (k3[j] - k1[j]) / (k3[0] - k1[0]) * h;
      out.push((2 * u3 - 3 * u2 + 1) * k1[j] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * k2[j] + (u3 - u2) * m2);
    }
    return out;
  }
  const noise = (t, s) => Math.sin(t * 37.1 + s * 1.7) * .55 + Math.sin(t * 61.3 + s * 2.9) * .3 + Math.sin(t * 97.7 + s * .6) * .15;

  // ---------------------------------------------------------------- texturas
  const canvasTex = (w, h, draw, nearest) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (nearest) t.magFilter = THREE.NearestFilter; return t; };
  const rnd = s => () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const fachadaTex = seed => canvasTex(128, 256, (g, w, h) => {
    const r = rnd(seed); g.fillStyle = '#28303f'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) { g.fillStyle = '#3a4152'; g.fillRect(0, y, w, 3); for (let x = 0; x < w; x += 16) { const k = r(); g.fillStyle = k > .72 ? '#ffd58a' : k > .5 ? '#9fb7d6' : k > .3 ? '#56688a' : '#2f3b55'; g.fillRect(x + 2, y + 4, 12, 11); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x + 2, y + 4, 5, 3); } }
  }, true);
  const cieloTex = () => canvasTex(4, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#1b2350'); gr.addColorStop(.32, '#5a3f7a'); gr.addColorStop(.47, '#e0715a'); gr.addColorStop(.52, '#ffb86b'); gr.addColorStop(.56, '#ffd9a0'); gr.addColorStop(.6, '#8a6a7a'); gr.addColorStop(1, '#2a2430');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const suaveTex = col => canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const grietasTex = () => canvasTex(256, 256, g => {
    const r = rnd(7); g.strokeStyle = 'rgba(20,16,14,.9)'; g.lineCap = 'round';
    for (let i = 0; i < 14; i++) { let a = i / 14 * PI * 2 + r() * .4, x = 128, y = 128; const len = 60 + r() * 70; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 6; s++) { a += (r() - .5) * .7; x += Math.cos(a) * len / 6; y += Math.sin(a) * len / 6; g.lineTo(x, y); } g.lineWidth = 3; g.stroke(); }
    const gr = g.createRadialGradient(128, 128, 4, 128, 128, 60); gr.addColorStop(0, 'rgba(10,8,8,.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  });
  const portalTex = () => canvasTex(64, 128, g => {
    for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const v = Math.sin(x * .35 + Math.sin(y * .11) * 2.2) * .5 + Math.sin(y * .23 + x * .07) * .5, k = (v + 1) / 2; g.fillStyle = 'rgb(' + Math.round(90 + 120 * k) + ',' + Math.round(20 + 40 * k) + ',' + Math.round(150 + 105 * k) + ')'; g.fillRect(x, y, 1, 1); }
  }, true);

  // ---------------------------------------------------------------- portal (marco oscuro + remolino violeta; vertical o en el piso). Sin luces: no recompila sombreadores.
  function makePortal(parent, x, y, z, ry, w = 2.2, h = 3.2, flat = false) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
    const inner = new THREE.Group(); g.add(inner); if (flat) inner.rotation.x = -PI / 2;
    const obs = new THREE.MeshBasicMaterial({ color: 0x241038 }), fw = .45, box = new THREE.BoxGeometry(1, 1, 1);
    const oy = flat ? -(h + fw * 2) / 2 : 0;
    const bar = (sx, sy, px, py) => { const b = new THREE.Mesh(box, obs); b.scale.set(sx, sy, fw); b.position.set(px, py, 0); inner.add(b); };
    bar(w + fw * 2, fw, 0, oy + fw / 2); bar(w + fw * 2, fw, 0, oy + h + fw * 1.5); bar(fw, h + fw * 2, -(w + fw) / 2, oy + (h + fw * 2) / 2); bar(fw, h + fw * 2, (w + fw) / 2, oy + (h + fw * 2) / 2);
    const tx = portalTex(); tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    const pm = new THREE.MeshBasicMaterial({ map: tx, transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), pm); plane.position.y = oy + fw + h / 2; inner.add(plane);
    g.scale.set(.001, .001, .001); g.visible = false;
    let gone = false;
    return {
      g, k: 0, target: 0,
      tick(dt, t) {
        if (gone) return;
        this.k += (this.target - this.k) * Math.min(1, dt * 8); g.visible = this.k > .01;
        const s = Math.max(.001, this.k), wob = 1 + Math.sin(t * 13) * .03 * this.k; g.scale.set(s * wob, flat ? 1 : s, flat ? s : 1);
        tx.offset.y = (t * .35) % 1; tx.offset.x = Math.sin(t * 1.3) * .05; pm.opacity = .8 + Math.sin(t * 9) * .1;
        if (this.k > .3 && Math.random() < .7) { const p = inner.localToWorld(new V3(rand(-w / 2, w / 2), oy + fw + rand(0, h), .25)); emit(p.x, p.y, p.z, rand(-.5, .5), rand(.3, 1.4), rand(-.5, .5), Math.random() < .5 ? '#b04dff' : '#e6c2ff', rand(.06, .13), .8, -.2, 1); }
      },
      dispose() { if (gone) return; gone = true; parent.remove(g); plane.geometry.dispose(); pm.dispose(); tx.dispose(); obs.dispose(); box.dispose(); },
    };
  }

  // ---------------------------------------------------------------- el escenario (solo lo construyen Javi y la víctima)
  function buildSet(O, lite) {
    const root = new THREE.Group(); root.position.copy(O); scene.add(root);
    const UB = new THREE.BoxGeometry(1, 1, 1), TEX = [], MATS = {};
    const mat = (c, o) => { const k = c + (o ? JSON.stringify(o) : ''); return MATS[k] || (MATS[k] = new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {}))); };
    const glow = c => MATS['g' + c] || (MATS['g' + c] = new THREE.MeshBasicMaterial({ color: c }));
    const box = (par, w, h, d, m, x, y, z, ry) => { const b = new THREE.Mesh(UB, typeof m === 'string' ? mat(m) : m); b.scale.set(w, h, d); b.position.set(x, y, z); if (ry) b.rotation.y = ry; par.add(b); return b; };
    const tex = t => { TEX.push(t); return t; };
    const inPatch = (x, z, m = 0) => x > HX - PATCH / 2 - m && x < HX + PATCH / 2 + m && z > HZ - PATCH / 2 - m && z < HZ + PATCH / 2 + m;
    const S = { root, UB, MATS, TEX, mat, glow, box, inPatch, patch: {}, panes: [], tipping: [], car: null, lamps: [] };

    // --- calle, veredas, cruce y suelo de la ciudad
    box(root, 900, .2, 900, '#2c3038', 0, -.1, 0);
    box(root, 140, .02, 14, '#23262d', 0, .005, -18.5);
    box(root, 140, .18, 3.2, '#8a8f98', 0, .09, -9.6); box(root, 140, .22, .3, '#b6bbc3', 0, .11, -11.2);
    box(root, 140, .18, 3.2, '#8a8f98', 0, .09, -27.4); box(root, 140, .22, .3, '#b6bbc3', 0, .11, -25.8);
    for (let x = -66; x <= 66; x += 6) box(root, 3, .03, .2, '#efe6c4', x, .03, -18.5);
    for (let i = 0; i < 8; i++) box(root, .6, .03, 9, '#e9e9e9', 14 + i * 1.1, .03, -18.5);
    // --- rascacielos
    const fT = tex(fachadaTex(31)); fT.wrapS = fT.wrapT = THREE.RepeatWrapping;
    const fachada = (rx, ry) => { const t = tex(fT.clone()); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .32 }); };
    const H = NF * FH, conc = '#9a948a';
    box(root, .35, H, BZ * 2, fachada(2, NF / 2), -BX, H / 2, 0); box(root, .35, H, BZ * 2, fachada(2, NF / 2), BX, H / 2, 0);
    box(root, BX * 2, H, .35, fachada(3, NF / 2), 0, H / 2, BZ);
    box(root, BX * 2, 15 * FH, .35, fachada(3, 15 / 2), 0, 15 * FH / 2, -BZ);
    box(root, BX * 2, (NF - 23) * FH, .35, fachada(3, (NF - 23) / 2), 0, 23 * FH + (NF - 23) * FH / 2, -BZ);
    box(root, BX * 2 + .8, .8, BZ * 2 + .8, '#3a3f48', 0, H + .4, 0); box(root, .3, 14, .3, '#5a5f68', 4, H + 7, 2);
    S.lamps.push(box(root, .5, .5, .5, glow(0xff3030), 4, H + 14.2, 2));
    box(root, 6, .6, 3, '#5a5d64', 0, 3.3, -9.2);
    // pisos 15..23: losas (con el trozo que se rompe en 16..22), vidrios reales, columnas, luces y oficinas
    const glassM = new THREE.MeshLambertMaterial({ color: 0x9fd4ff, transparent: true, opacity: .26, emissive: 0x1a2a3a, depthWrite: false }); MATS.glass = glassM;
    for (let k = 15; k <= 23; k++) {
      const y = k * FH, th = .4, ys = y - th / 2, floorC = k % 2 ? '#8b8790' : '#918a84';
      if (k >= 16 && k <= 22) {
        const x0 = HX - PATCH / 2, x1 = HX + PATCH / 2, z0 = HZ - PATCH / 2, z1 = HZ + PATCH / 2;
        box(root, x0 + BX, th, BZ * 2, floorC, (-BX + x0) / 2, ys, 0); box(root, BX - x1, th, BZ * 2, floorC, (x1 + BX) / 2, ys, 0);
        box(root, PATCH, th, z0 + BZ, floorC, HX, ys, (-BZ + z0) / 2); box(root, PATCH, th, BZ - z1, floorC, HX, ys, (z1 + BZ) / 2);
        // el trozo, ya fracturado en pedazos irregulares (cuando se rompe, cada uno sale con su física)
        const r = rnd(k * 13 + 5), chunks = [], n = 4, cs = PATCH / n;
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++)
          chunks.push(box(root, cs * (.93 + r() * .09), th * (.9 + r() * .2), cs * (.93 + r() * .09), r() < .5 ? floorC : '#a39d92', x0 + cs * (i + .5) + (r() - .5) * .06, ys, z0 + cs * (j + .5) + (r() - .5) * .06, (r() - .5) * .1));
        S.patch[k] = chunks;
      } else box(root, BX * 2, th, BZ * 2, floorC, 0, ys, 0);
      if (k === 23) break;
      // fachada norte: antepecho, vidrios por vano y parteluces
      box(root, BX * 2, .9, .35, '#3d4350', 0, y + .45, -BZ); box(root, BX * 2, .5, .35, '#3d4350', 0, y + FH - .25, -BZ);
      for (let b = 0; b < BAYS.length; b++) {
        const pane = new THREE.Mesh(UB, glassM); pane.scale.set(BAY_W - .25, FH - 1.4, .06); pane.position.set(BAYS[b], y + .9 + (FH - 1.4) / 2, -BZ); root.add(pane);
        if (k === 15) S.panes[b] = pane;
        box(root, .25, FH - 1.4, .4, '#2b303a', BAYS[b] - BAY_W / 2, y + .9 + (FH - 1.4) / 2, -BZ);
      }
      box(root, .25, FH - 1.4, .4, '#2b303a', BAYS[BAYS.length - 1] + BAY_W / 2, y + .9 + (FH - 1.4) / 2, -BZ);
      // columnas y luces del techo
      for (const [cx, cz] of [[-7.4, -4.6], [-7.4, 4.2], [1.2, -4.6], [1.2, 4.2], [7.6, -4.6], [7.6, 4.2]]) box(root, .7, FH - .4, .7, '#b8b0a2', cx, y + (FH - .4) / 2, cz);
      for (const lx of [-8, -1, 6]) for (const lz of [-6.6, 1.2, 5.8]) if (!inPatch(lx, lz, 1.2)) box(root, 2.2, .06, .55, glow(0xfff4dc), lx, y + FH - .43, lz);
      // oficina (completa en los pisos que se ven, liviana en los demás)
      const full = k === 22 || k === 19 || k === 15 || (!lite && (k === 18 || k === 21));
      const desk = (x, z, ry) => {
        const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry || 0; root.add(g);
        box(g, 1.7, .07, .85, '#6b4f3a', 0, .76, 0); box(g, .07, .74, .8, '#2b2f37', -.8, .37, 0); box(g, .07, .74, .8, '#2b2f37', .8, .37, 0);
        box(g, .62, .4, .05, '#15181e', 0, 1.02, .22); box(g, .58, .34, .02, glow(0x6aa8ff), 0, 1.02, .19); box(g, .45, .03, .16, '#1d2026', 0, .8, -.1);
        box(g, .5, .08, .5, '#22252c', 0, .46, -.6); box(g, .5, .55, .08, '#22252c', 0, .76, -.84); box(g, .06, .42, .06, '#444444', 0, .22, -.6);
        return g;
      };
      if (full) {
        for (const [x, z] of [[4.5, 3.0], [7.0, 3.0], [4.5, -1.0], [7.0, -1.0], [-8.2, 2.4], [-8.2, -1.2], [-5.6, 5.4], [2.8, 6.2]]) desk(x, z, z > 1 ? PI : 0);
        box(root, .08, 1.3, 5, '#7b8794', 5.75, y + .65, 1.0); box(root, 6, 1.3, .08, '#7b8794', 6, y + .65, 1.0);
        for (const [x, z] of [[9.8, -6.6], [-10.2, 6.8], [0.4, 6.9]]) { box(root, .5, .45, .5, '#7a4a32', x, y + .22, z); const pl = new THREE.Mesh(new THREE.SphereGeometry(.55, 7, 5), mat('#2f6b3a')); pl.position.set(x, y + 1.0, z); root.add(pl); }
        box(root, .45, 1.25, .45, '#d6dde6', 9.9, y + .62, 6.6); box(root, .35, .4, .35, glow(0x8fd0ff), 9.9, y + 1.45, 6.6);
        // escritorio al lado del agujero: cuando se rompe el piso, se va por el hueco
        if (k >= 16) S.tipping.push({ k, o: desk(HX + .4, HZ + PATCH / 2 + .7, PI) });
      } else for (const [x, z] of [[4.5, 3.0], [-8.2, 2.4]]) desk(x, z, PI);
    }
    for (let k = 1; k < 15; k++) box(root, BX * 2 - .4, .3, BZ * 2 - .4, '#7d776e', 0, k * FH - .15, 0);
    for (const k of [24, 25]) box(root, BX * 2 - .4, .3, BZ * 2 - .4, '#7d776e', 0, k * FH - .15, 0);

    // --- el auto (rojo, estacionado en la calle) y otros autos
    const carM = col => {
      const g = new THREE.Group(), cM = mat(col);
      box(g, 4.4, .7, 1.9, cM, 0, .62, 0); box(g, 4.45, .22, 1.95, '#15171c', 0, .3, 0);
      const cab = new THREE.Group(); cab.position.set(-.25, .97, 0); g.add(cab);
      box(cab, 2.3, .5, 1.72, cM, 0, .25, 0);
      const glass = MATS.carGlass || (MATS.carGlass = new THREE.MeshLambertMaterial({ color: 0x9fd4ff, transparent: true, opacity: .55, emissive: 0x10202a }));
      const gl = [box(cab, 2.0, .36, .03, glass, 0, .22, .87), box(cab, 2.0, .36, .03, glass, 0, .22, -.87), box(cab, .03, .38, 1.5, glass, 1.16, .22, 0), box(cab, .03, .38, 1.5, glass, -1.16, .22, 0)];
      gl[2].rotation.z = .45; gl[3].rotation.z = -.4;
      const doors = [box(g, 1.1, .6, .05, cM, .35, .66, .97), box(g, 1.1, .6, .05, cM, .35, .66, -.97)], wheels = [];
      for (const [a, b] of [[-1.4, -.95], [1.4, -.95], [-1.4, .95], [1.4, .95]]) { const wl = new THREE.Mesh(new THREE.CylinderGeometry(.38, .38, .28, 12), mat('#121418')); wl.rotation.x = PI / 2; wl.position.set(a, .38, b); g.add(wl); wheels.push(wl); }
      const sig = new THREE.MeshBasicMaterial({ color: 0x553300 }), tail = new THREE.MeshBasicMaterial({ color: 0x7a1010 }); MATS['sig' + col] = sig; MATS['tail' + col] = tail;
      for (const s of [-1, 1]) { box(g, .05, .16, .34, glow(0xfff2c0), 2.21, .72, s * .6); box(g, .05, .16, .34, tail, -2.21, .72, s * .6); box(g, .3, .08, .05, sig, 1.9, .82, s * .97); }
      return { g, cab, gl, doors, wheels, sig, tail };
    };
    const car = carM('#b3202a'); car.g.position.set(CAR.x, 0, CAR.z); root.add(car.g); S.car = car;
    for (const [x, col, ry] of [[-15, '#e8e8ea', 0], [9, '#2d4f8a', 0], [21, '#202226', PI]]) { const c2 = carM(col); c2.g.position.set(x, 0, -15.6 + (ry ? -6 : 0)); c2.g.rotation.y = ry; root.add(c2.g); }
    for (const x of [-16, -2, 12]) { box(root, .16, 6, .16, '#3a3f48', x, 3, -11.6); box(root, 1.4, .1, .14, '#3a3f48', x + .6, 6, -11.6); box(root, .5, .12, .3, glow(0xfff0c8), x + 1.2, 5.92, -11.6); }
    // --- la ciudad alrededor (cajas con ventanas encendidas) y cielo de atardecer
    const r = rnd(77), NB = lite ? 18 : 34;
    for (let i = 0; i < NB; i++) {
      const a = i / NB * PI * 2 + r() * .2, d = 40 + r() * 115, x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (z < -4 && z > -62 && Math.abs(x) < 34) continue;   // la calle y la vista desde la vereda quedan libres
      const w = 10 + r() * 14, h = 30 + r() * 120, t = tex(fachadaTex(100 + i)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(Math.max(1, w / 7), Math.max(1, h / 9));
      box(root, w, h, w * (.8 + r() * .4), new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .5 }), x, h / 2, z);
      if (r() < .4) S.lamps.push(box(root, .6, .6, .6, glow(0xff3a3a), x, h + .4, z));
    }
    for (let i = 0; i < (lite ? 6 : 12); i++) {   // del otro lado de la calle, más bajos (para el plano desde la vereda)
      const x = -60 + i * 11 + r() * 3, w = 8 + r() * 3, h = 14 + r() * 40, t = tex(fachadaTex(300 + i)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, Math.max(1, h / 9));
      box(root, w, h, 10, new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .45 }), x, h / 2, -36 - r() * 4);
    }
    const sky = new THREE.Mesh(new THREE.SphereGeometry(330, 24, 16), new THREE.MeshBasicMaterial({ map: tex(cieloTex()), side: THREE.BackSide, depthWrite: false, fog: false }));
    sky.renderOrder = -10; root.add(sky); S.sky = sky;
    const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(suaveTex('rgba(255,226,170,1)')), color: 0xffd8a0, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    sun.scale.set(90, 90, 1); sky.add(sun); sun.position.set(-230, 25, -220);
    const cloudT = tex(suaveTex('rgba(255,190,160,.55)'));
    for (let i = 0; i < 9; i++) { const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudT, transparent: true, depthWrite: false, fog: false, opacity: .7 })); c.scale.set(120 + r() * 80, 26 + r() * 14, 1); const a = r() * PI * 2; c.position.set(Math.cos(a) * 270, 60 + r() * 90, Math.sin(a) * 270); sky.add(c); }
    // luces propias del atardecer (se quitan al volver)
    const hemi = new THREE.HemisphereLight(0xffd2a8, 0x3a3048, .85), key = new THREE.DirectionalLight(0xffb070, 1.4);
    key.position.set(-60, 40, -50); root.add(hemi, key, key.target);
    for (const [x, y, z, i] of [[0, F22 + 3.2, 0, 1.2], [-2, F19 + 3.2, 0, 1.1], [-2, F15 + 3.2, -1, 1.3], [CAR.x + 1, 6, CAR.z + 3, 1.6]]) { const pl = new THREE.PointLight(0xffe2c0, i, 24, 2); pl.position.set(x, y, z); root.add(pl); }
    S.alarm = new THREE.PointLight(0xffa020, 0, 9, 2); S.alarm.position.set(CAR.x, 1.6, CAR.z); root.add(S.alarm);
    return S;
  }
  function disposeSet(S) {
    if (!S) return;
    scene.remove(S.root);
    const own = new Set(Object.values(S.MATS));
    S.root.traverse(o => { if (o.geometry && o.geometry !== S.UB) o.geometry.dispose(); if (o.material && !own.has(o.material)) o.material.dispose(); });
    for (const m of own) m.dispose();
    for (const t of S.TEX) t.dispose(); S.UB.dispose();
  }

  // ---------------------------------------------------------------- botones en pantalla
  function qteUI() {
    let el = document.getElementById('jqte');
    if (!el) {
      el = document.createElement('div'); el.id = 'jqte';
      el.style.cssText = 'position:fixed;left:50%;bottom:17%;transform:translateX(-50%);z-index:62;display:none;flex-direction:column;align-items:center;gap:10px;pointer-events:auto;touch-action:none;user-select:none';
      el.innerHTML = '<div class="jq-d" style="display:flex;gap:9px"></div>' +
        '<div style="position:relative;width:112px;height:112px;display:flex;align-items:center;justify-content:center">' +
        '<svg viewBox="0 0 120 120" style="position:absolute;inset:-16px;width:144px;height:144px;transform:rotate(-90deg);overflow:visible"><circle cx="60" cy="60" r="56" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="5"/><circle class="jq-c" cx="60" cy="60" r="56" fill="none" stroke="#5fd0ff" stroke-width="6" stroke-linecap="round" stroke-dasharray="352" stroke-dashoffset="0" style="filter:drop-shadow(0 0 6px #3fa9ff)"/></svg>' +
        '<div class="jq-k" style="width:92px;height:92px;transform:skewX(-10deg);transition:transform .12s;background:linear-gradient(160deg,#141b38,#060915);border:4px solid #fff;box-shadow:0 0 26px rgba(63,169,255,.85),inset 0 0 18px rgba(63,169,255,.45);display:flex;align-items:center;justify-content:center;color:#fff;font:900 58px/1 Impact,sans-serif;text-shadow:0 0 12px #3fa9ff"><span></span></div></div>' +
        '<div class="jq-r" style="font:900 26px/1 Impact,sans-serif;letter-spacing:2px;height:28px;-webkit-text-stroke:1.5px #000;text-shadow:0 3px 0 #000"></div>';
      document.body.appendChild(el);
    }
    el.querySelector('.jq-d').innerHTML = BEATS.map(() => '<i style="width:14px;height:14px;transform:rotate(45deg);border:2px solid #fff;background:rgba(0,0,0,.4);display:block"></i>').join('');
    return el;
  }

  return {
    dur: DUR, catch: 1.9, reach: 'jGReach', attClip: 'cine_edificio', vicClip: 'cine_vic_edificio', shots: [[0, 'wide']],
    description: 'Javi la lleva por un portal a un rascacielos: la estrella contra el piso, la pisa atravesando pisos, la tira por la ventana sobre un auto y la mira desde arriba. Secuencia de 4 botones: las 4 bien = muerte.',
    run(f, tg) {
      const ME = !!(f.isPlayer || tg.isPlayer || G.viewer), OWNER = !f.remote, UI = !!f.isPlayer && !G.viewer;
      const M = new V3(f.pos.x, groundAt(f.pos.x, f.pos.z), f.pos.z), Y0 = f.yaw, F0 = fwd(Y0), R0 = rightOf(Y0);
      const O = new V3(M.x, SET_Y, M.z), L = (x, y, z) => new V3(O.x + x, O.y + y, O.z + z);
      const st = { f, tg, D: this, t: 0, origin: M.clone(), yaw: Y0, fired: new Set(), released: false, done: false, shot: -1, props: [] };
      const res = [null, null, null, null], keys = BEATS.map(() => LETRAS[Math.random() * LETRAS.length | 0]);
      const lite = !!(LOW_PC || WEAK_PC);
      let S = null, did = {}, qi = -1, qEl = null, onKey = null, onTouch = null, flashEl = null, closed = false, shk = 0, filterT = null, prevFilter = '';
      const once = (k, fn) => { if (!did[k]) { did[k] = true; try { fn(); } catch (e) { console.warn('javiEdificio', k, e); } } };
      const kick = a => { if (ME) shk = Math.max(shk, a); };

      // ---- pantalla: destello, impact frames, franjas de cine, silencio, alarma
      const flash = (col, a = .9, ms = 550) => {
        if (!ME) return;
        if (!flashEl) { flashEl = document.createElement('div'); flashEl.style.cssText = 'position:fixed;inset:0;z-index:58;pointer-events:none;opacity:0'; document.body.appendChild(flashEl); }
        flashEl.style.transition = 'none'; flashEl.style.background = col; flashEl.style.opacity = a; void flashEl.offsetWidth; flashEl.style.transition = 'opacity ' + ms + 'ms ease-out'; flashEl.style.opacity = 0;
      };
      // impact frame estilo anime: la imagen se vuelve tinta (negativo blanco y negro, o rojo y negro) por unos cuadros
      const FILT = { neg: 'invert(1) grayscale(1) contrast(7)', ink: 'grayscale(1) contrast(9) brightness(1.1)', red: 'grayscale(1) contrast(8) sepia(1) hue-rotate(-50deg) saturate(9) brightness(.9)' };
      const impact = seq => {
        if (!ME || !renderer) return;
        const el = renderer.domElement; if (filterT == null) prevFilter = el.style.filter || '';
        clearTimeout(filterT); let i = 0;
        const step = () => { if (closed || i >= seq.length) { el.style.filter = prevFilter; filterT = null; return; } const [k, ms] = seq[i++]; el.style.filter = FILT[k] || prevFilter; filterT = setTimeout(step, ms); };
        step();
      };
      const lbars = on => { if (!ME) return; for (const b of document.querySelectorAll('#lb i')) { b.style.transition = 'height .35s ease'; b.style.height = on ? '10.5vh' : ''; } };
      let duckV = null, alarmOsc = null;
      const duck = on => { try { if (!ME || !master || !master.gain || !AC) return; if (on && duckV == null) { duckV = master.gain.value; master.gain.setTargetAtTime(duckV * .18, AC.currentTime, .06); } else if (!on && duckV != null) { master.gain.cancelScheduledValues(AC.currentTime); master.gain.setValueAtTime(duckV, AC.currentTime); duckV = null; } } catch (e) { } };
      const alarm = on => {
        try {
          if (!ME || !AC || !master) return;
          if (on && !alarmOsc) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'square'; o.frequency.value = 760; g.gain.value = .03; o.connect(g); g.connect(master); o.start(); alarmOsc = { o, g }; }
          else if (!on && alarmOsc) { alarmOsc.o.stop(); alarmOsc.o.disconnect(); alarmOsc.g.disconnect(); alarmOsc = null; }
        } catch (e) { alarmOsc = null; }
      };

      // ---- física de escombros (pedazos de losa, vidrios, papeles, muebles), polvo y grietas
      const BODIES = [], PUFFS = [], CRACKS = [];
      const surfaceUnder = (x, y, z) => {
        if (!S) return 0;
        if (z < -BZ - .3 || z > BZ || Math.abs(x) > BX) return z < -11.2 && z > -25.8 ? .02 : .18;
        const k = Math.floor((y + .05) / FH);
        if (S.inPatch(x, z, -.1)) { for (let j = Math.min(k, 23); j >= 1; j--) if (!(S.patch[j] && S.patch[j].broken)) return j * FH; return 0; }
        return Math.max(0, k * FH);
      };
      const addBody = (o, v, w, o2 = {}) => { if (o.parent !== S.root) S.root.attach(o); BODIES.push(Object.assign({ o, v, w, age: 0, life: 6, floor: surfaceUnder(o.position.x, o.position.y, o.position.z), bounce: .25, drag: 0, paper: false }, o2)); };
      const physTick = dt => {
        for (let i = BODIES.length - 1; i >= 0; i--) {
          const b = BODIES[i], p = b.o.position; b.age += dt;
          if (b.paper) { b.v.y = Math.max(b.v.y - 3 * dt, -1.1); p.x += (b.v.x + Math.sin(b.age * 3 + b.ph) * 1.2) * dt; p.z += (b.v.z + Math.cos(b.age * 2.3 + b.ph) * .8) * dt; p.y += b.v.y * dt; b.o.rotation.x += b.w.x * dt; b.o.rotation.z = Math.sin(b.age * 4 + b.ph) * .9; b.v.x *= 1 - dt * .8; b.v.z *= 1 - dt * .8; }
          else { b.v.y -= 24 * dt; if (b.drag) b.v.multiplyScalar(1 - b.drag * dt); p.addScaledVector(b.v, dt); b.o.rotation.x += b.w.x * dt; b.o.rotation.y += b.w.y * dt; b.o.rotation.z += b.w.z * dt; }
          if (p.y < b.floor) {
            if (b.paper) { p.y = b.floor + .01; b.v.set(0, 0, 0); b.w.set(0, 0, 0); b.o.rotation.set(-PI / 2, 0, b.ph); }
            else { p.y = b.floor; if (Math.abs(b.v.y) > 2.2) { b.v.y = -b.v.y * b.bounce; b.v.x *= .55; b.v.z *= .55; b.w.multiplyScalar(.5); } else { b.v.set(0, 0, 0); b.w.multiplyScalar(.2); } }
          }
          // si el piso de abajo se rompió después, vuelve a caer
          if (!b.paper && b.age > .2 && b.v.lengthSq() < .01) { const f2 = surfaceUnder(p.x, p.y, p.z); if (f2 < b.floor - .5) { b.floor = f2; b.v.y = -.5; } }
          if (b.age > b.life) { const k = clamp((b.age - b.life) / .5, 0, 1); b.o.scale.multiplyScalar(1 - k * .25); if (k >= 1) { S.root.remove(b.o); BODIES.splice(i, 1); } }
        }
        for (let i = PUFFS.length - 1; i >= 0; i--) {
          const q = PUFFS[i]; q.age += dt; const k = q.age / q.life;
          if (k >= 1) { S.root.remove(q.s); q.s.material.dispose(); PUFFS.splice(i, 1); continue; }
          q.s.position.addScaledVector(q.v, dt); q.v.multiplyScalar(1 - dt * 1.6); q.v.y += q.up * dt;
          const sc = lerp(q.s0, q.s1, 1 - Math.pow(1 - k, 2.2)); q.s.scale.set(sc, sc, 1); q.s.material.opacity = q.a * (k < .12 ? k / .12 : 1 - (k - .12) / .88);
          q.s.material.rotation += q.rot * dt;
        }
        for (const c of CRACKS) { c.age += dt; const s = c.size * Math.min(1, c.age / .12); c.o.scale.set(s, s, s); }
      };
      let dustT = null, glassGeo = null, paperGeo = null, crackT = null;
      const puff = (x, y, z, n, o = {}) => {
        if (!S) return;
        if (!dustT) dustT = (S.TEX.push(suaveTex('rgba(214,204,188,1)')), S.TEX[S.TEX.length - 1]);
        for (let i = 0, N = lite ? Math.ceil(n / 2) : n; i < N; i++) {
          const m = new THREE.SpriteMaterial({ map: dustT, color: new THREE.Color(o.col || '#cfc6b6').offsetHSL(0, 0, rand(-.08, .06)), transparent: true, depthWrite: false, opacity: 0, rotation: rand(0, 6) });
          const s = new THREE.Sprite(m), a = rand(0, PI * 2), sp = rand(.6, 1) * (o.sp || 4);
          s.position.set(x + rand(-.6, .6) * (o.r || 1), y + rand(0, .6), z + rand(-.6, .6) * (o.r || 1)); S.root.add(s);
          PUFFS.push({ s, v: new V3(Math.cos(a) * sp, rand(.2, 1.4) * (o.vy || 1), Math.sin(a) * sp), up: o.up != null ? o.up : .35, age: 0, life: rand(1.6, 3.2) * (o.life || 1), s0: rand(.8, 1.4) * (o.s || 1), s1: rand(3.5, 6) * (o.s || 1), a: rand(.45, .75) * (o.a || 1), rot: rand(-.5, .5) });
        }
      };
      const breakFloor = (k, push = 1) => {
        if (!S || !S.patch[k] || S.patch[k].broken) return;
        S.patch[k].broken = true; const y = k * FH;
        for (const c of S.patch[k]) { const dx = c.position.x - HX, dz = c.position.z - HZ; addBody(c, new V3(dx * rand(.6, 1.6), -rand(3, 9) * push, dz * rand(.6, 1.6)), new V3(rand(-6, 6), rand(-3, 3), rand(-6, 6)), { life: 7, bounce: .3 }); }
        // pedazos chicos y varillas dobladas en el borde del agujero
        for (let i = 0; i < (lite ? 8 : 18); i++) { const s = rand(.12, .38), c = S.box(S.root, s, s * rand(.5, 1), s, Math.random() < .5 ? '#9a948a' : '#6f6a62', HX + rand(-1.6, 1.6), y - .2, HZ + rand(-1.6, 1.6)); addBody(c, new V3(rand(-3, 3), rand(-2, 4), rand(-3, 3)), new V3(rand(-12, 12), rand(-12, 12), rand(-12, 12)), { life: 5 }); }
        for (let i = 0; i < 10; i++) {
          const side = i % 4, u = rand(-1.5, 1.5), e = PATCH / 2;
          const x = side === 0 ? HX - e : side === 1 ? HX + e : HX + u, z = side === 2 ? HZ - e : side === 3 ? HZ + e : HZ + u;
          const rb = S.box(S.root, .045, .045, rand(.5, 1.1), '#3b2c22', x, y - .2, z); rb.rotation.set(0, Math.atan2(HX - x, HZ - z), 0); rb.translateZ(.3); rb.rotateX(rand(.4, 1.1));
        }
        puff(HX, y - .4, HZ, 10, { sp: 3.5, r: 1.6, s: 1.2 }); puff(HX, y + .2, HZ, 6, { sp: 2, r: 1.2, up: .8 });
        for (let i = 0; i < 26; i++) { const p = L(HX + rand(-1.4, 1.4), y, HZ + rand(-1.4, 1.4)); emit(p.x, p.y, p.z, rand(-3, 3), rand(-1, 4), rand(-3, 3), Math.random() < .5 ? '#9a948a' : '#5e5a54', rand(.07, .18), 1.2, 1.5, .5); }
        for (const tp of S.tipping) if (tp.k === k && !tp.gone) { tp.gone = true; addBody(tp.o, new V3(rand(-.4, .4), 1.4, -3.8), new V3(rand(-3, -1.5), rand(-1, 1), rand(-1, 1)), { life: 8, bounce: .2, floor: (k - 1) * FH }); }
        sfx('crash', L(HX, y, HZ), 1.1); sfx('break', L(HX, y, HZ), .8);
      };
      const papers = (x, y, z, n, up = 3) => {
        if (!S) return;
        if (!paperGeo) paperGeo = new THREE.PlaneGeometry(.22, .3);
        const pm = S.MATS.paper || (S.MATS.paper = new THREE.MeshLambertMaterial({ color: 0xf4f1e8, side: THREE.DoubleSide }));
        for (let i = 0; i < (lite ? n / 2 | 0 : n); i++) { const m = new THREE.Mesh(paperGeo, pm); m.position.set(x + rand(-1.5, 1.5), y + rand(.2, 1.4), z + rand(-1.5, 1.5)); m.rotation.set(rand(0, 3), rand(0, 3), 0); S.root.add(m); addBody(m, new V3(rand(-2.5, 2.5), rand(1, up), rand(-2.5, 2.5)), new V3(rand(-4, 4), 0, 0), { paper: true, ph: rand(0, 6), life: 9 }); }
      };
      const glassBurst = (x, y, z, n, dir, spread = 1) => {
        if (!S) return;
        if (!glassGeo) { glassGeo = new THREE.BufferGeometry(); glassGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, .16, .05, 0, .04, .2, 0], 3)); glassGeo.computeVertexNormals(); }
        const gm = S.MATS.shard || (S.MATS.shard = new THREE.MeshBasicMaterial({ color: 0xd8f2ff, transparent: true, opacity: .85, side: THREE.DoubleSide }));
        for (let i = 0; i < (lite ? n / 2 | 0 : n) || i < 1; i++) { const m = new THREE.Mesh(glassGeo, gm); const s = rand(.6, 2.2); m.scale.set(s, s, s); m.position.set(x + rand(-1.4, 1.4) * spread, y + rand(-1, 1) * spread, z + rand(-.2, .2)); S.root.add(m); addBody(m, new V3(dir.x * rand(2, 9) + rand(-2, 2), dir.y * rand(1, 4) + rand(-1, 3), dir.z * rand(2, 9) + rand(-2, 2)), new V3(rand(-14, 14), rand(-14, 14), rand(-14, 14)), { life: 7, bounce: .15, drag: .2 }); }
      };
      const cracks = (x, y, z, size) => {
        if (!S) return;
        if (!crackT) crackT = (S.TEX.push(grietasTex()), S.TEX[S.TEX.length - 1]);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: crackT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
        m.rotation.x = -PI / 2; m.rotation.z = rand(0, 6); m.position.set(x, y + .03, z); m.scale.set(.01, .01, .01); S.root.add(m); CRACKS.push({ o: m, size, age: 0 });
      };

      // ---- secuencia de botones
      const decide = (i, ok) => {
        if (res[i] != null) return; res[i] = !!ok;
        if (OWNER && G.mp && (f.isPlayer || f.roomBot)) netAct({ k: 'j', q: i, ok: ok ? 1 : 0 }, f.roomBot ? f : undefined);
        if (qEl) {
          const r = qEl.querySelector('.jq-r'), kk = qEl.querySelector('.jq-k'); r.textContent = ok ? '¡PERFECTO!' : 'FALLASTE'; r.style.color = ok ? '#7dff9a' : '#ff5a6a';
          kk.style.borderColor = ok ? '#7dff9a' : '#ff5a6a'; kk.style.transform = 'skewX(-10deg) scale(' + (ok ? 1.18 : .9) + ')';
          const d = qEl.querySelectorAll('.jq-d i')[i]; if (d) { d.style.background = ok ? '#7dff9a' : '#ff3a4a'; d.style.boxShadow = '0 0 10px ' + (ok ? '#7dff9a' : '#ff3a4a'); }
        }
        if (ok && ME) flash('rgba(120,210,255,.35)', .35, 200);
        if (ME && i === 3) { const n = res.filter(Boolean).length; popText(chestOf(tg).add(new V3(0, 1.4, 0)), n === 4 ? '¡4 / 4 · K.O.!' : n + ' / 4', n === 4 ? '#ffd23a' : '#ffffff', 28); }
      };
      if (UI) {
        qEl = qteUI();
        onKey = e => { const k = (e.key || '').toUpperCase(); if (!LETRAS.includes(k)) return; e.preventDefault(); e.stopPropagation(); if (qi < 0 || res[qi] != null || e.repeat) return; decide(qi, k === keys[qi]); };
        onTouch = e => { if (qi < 0 || res[qi] != null) return; e.preventDefault(); decide(qi, true); };
        window.addEventListener('keydown', onKey, true); qEl.addEventListener('touchstart', onTouch, { passive: false });
      }
      const qteTick = t => {
        let cur = -1; for (let i = 0; i < BEATS.length; i++) if (t >= BEATS[i] - QTE_PRE && t < BEATS[i] + QTE_POST + .4) cur = i;
        for (let i = 0; i < BEATS.length; i++) if (OWNER && (!f.isPlayer || G.viewer) && res[i] == null && t >= BEATS[i] - .2) decide(i, G.viewer ? true : Math.random() < .6);
        for (let i = 0; i < BEATS.length; i++) if (OWNER && res[i] == null && t > BEATS[i] + QTE_POST) decide(i, false);
        if (cur !== qi) {
          qi = cur;
          if (qEl) {
            qEl.style.display = cur >= 0 ? 'flex' : 'none';
            if (cur >= 0) { qEl.querySelector('.jq-k span').textContent = keys[cur]; qEl.querySelector('.jq-r').textContent = ''; const kk = qEl.querySelector('.jq-k'); kk.style.borderColor = '#fff'; kk.style.transform = 'skewX(-10deg) scale(1.35)'; setTimeout(() => { kk.style.transform = 'skewX(-10deg) scale(1)'; }, 30); }
          }
        }
        if (qEl && cur >= 0) {
          const k = clamp((t - (BEATS[cur] - QTE_PRE)) / (QTE_PRE + QTE_POST), 0, 1), c = qEl.querySelector('.jq-c');
          c.setAttribute('stroke-dashoffset', String(352 * k)); c.setAttribute('stroke', k > .82 ? '#ffd23a' : '#5fd0ff');
        }
      };

      // ---- inicio
      if (f.action) endAction(f);
      if (f.spear && !f.spearOut) setSpear(f, true);
      f.choreTrack = javiBBTrack('cine_edificio', 'javi'); f.choreTime = 0; f.choreFrom = Object.assign({}, f.anim.x); f.choreEyes = false; f.choreTrack2 = null; f.choreSwapT = null;
      f.iframes = Math.max(f.iframes, DUR + .3);
      if (tg.remote) { if (tg.action) endAction(tg); tg.sceneLock = st; }
      else { endAction(tg); tg.blocking = false; tg.cineLock = f; tg.grabbed = true; tg.stun = 99; }
      tg.choreTrack = javiBBTrack('cine_vic_edificio', 'javi'); tg.choreTime = 0; tg.choreFrom = Object.assign({}, tg.anim.x); tg.choreTrack2 = null; tg.choreSwapT = null;
      if (ME) { G.chore = st; lbars(true); }
      const mapP = new THREE.Group(); scene.add(mapP);
      const pIn = makePortal(mapP, M.x + F0.x * 2.8, M.y, M.z + F0.z * 2.8, Y0 + PI);
      let p22 = null, pVic = null, pJavi = null;
      const dropSet = () => { for (const p of [p22, pVic, pJavi]) if (p) p.dispose(); p22 = pVic = pJavi = null; for (const q of PUFFS) q.s.material.dispose(); PUFFS.length = 0; BODIES.length = 0; CRACKS.length = 0; if (glassGeo) glassGeo.dispose(); if (paperGeo) paperGeo.dispose(); glassGeo = paperGeo = null; disposeSet(S); S = null; };
      const cleanup = () => {
        if (closed) return; closed = true;
        f.cineHide = false; tg.cineHide = false; f.choreEyes = false;
        if (onKey) window.removeEventListener('keydown', onKey, true);
        if (qEl) { qEl.style.display = 'none'; if (onTouch) qEl.removeEventListener('touchstart', onTouch); }
        if (flashEl) { const e = flashEl; setTimeout(() => e.remove(), 700); }
        if (renderer && filterT != null) { clearTimeout(filterT); renderer.domElement.style.filter = prevFilter; filterT = null; }
        lbars(false); duck(false); alarm(false);
        pIn.dispose(); scene.remove(mapP); dropSet();
      };
      st.props.push({ dispose: cleanup });
      IMPACT.cd = 0; impactFrame(f.ch.color, .07); sfx('grab', f.pos); sfx('counter', f.pos, .5);

      // ---- posiciones (escenario en coordenadas locales; L() las pasa al mundo)
      const JK = [[T_IN, 3.2, F22, HZ], [1.36, 1.6, F22, HZ], [1.75, .2, F22, HZ], [2.2, -.2, F22, HZ], [2.33, -.35, F22, HZ], [3.78, -.35, F22, HZ]];
      const JUMP = [[3.78, -.35, F22, HZ], [3.95, -1.5, F22 + 1.0, HZ], [4.12, -2.4, F22 - .7, HZ], [4.45, -2.85, F19 + LY + .3, HZ]];
      const vicFallY = (t, t0, floors, tland) => {   // atraviesa losas: acelera en cada tramo y frena un poco en cada piso que rompe
        const n = floors.length - 1, seg = (tland - t0) / n, i = clamp(Math.floor((t - t0) / seg), 0, n - 1), u = clamp((t - t0 - i * seg) / seg, 0, 1);
        return lerp(floors[i] * FH, floors[i + 1] * FH, Math.pow(u, 1.5));
      };
      const spinA = t => { const k = clamp((t - 6.02) / (6.65 - 6.02), 0, 1); return PI / 2 + (3 * PI - PI / 2) * (k * k * (1.6 - .6 * k)); };
      const FALL = [[6.65, PIV.x, F15 + LY + .8, PIV.z - 2.8, 3 * PI], [6.8, PIV.x - .1, F15 + 1.25, -8.9, 3 * PI], [7.0, PIV.x - .2, F15 - .2, -10.6, 2.95 * PI],
        [8.3, -3.6, 36, -13.6, 2.7 * PI], [9.0, -3.2, 14, -15.0, 2.56 * PI], [9.35, CAR.x + 1.0, CAR.roof - .3, CAR.z, 2.5 * PI]];
      const place = (t, dt) => {
        let jp, jy = -PI / 2, vp, vy = PI / 2;
        if (t < T_IN) {   // en el mapa: la agarra y la mete de espaldas al portal
          const k = sm((t - .45) / .5); jp = M.clone().addScaledVector(F0, 1.6 * k); jy = Y0;
          vp = jp.clone().addScaledVector(F0, .62); vp.y += .55 * sm((t - .1) / .4); vy = Y0 + PI;
        } else if (t >= T_BACK) {   // de vuelta: salen del portal del mapa
          const k = sm((t - 14.62) / .5); jp = M.clone().addScaledVector(F0, lerp(2.7, 1.3, k)); jy = Y0 + PI;
          vp = M.clone().addScaledVector(F0, 2.3); vp.y += .6; vy = Y0;
        } else {
          let J;
          if (t < 3.78) J = cr(JK, t);
          else if (t < 4.45) J = cr(JUMP, t);
          else if (t < 5.35) J = [-2.85, 0, HZ];
          else if (t < 5.85) { const k = sm((t - 5.35) / .5); J = [lerp(-2.85, PIV.x, k), F15 + Math.sin(k * PI) * .25, HZ]; jy = lerp(-PI / 2, -PI * 1.5, k); }
          else if (t < 6.65) { J = [PIV.x, F15, PIV.z]; jy = t < 6.02 ? -PI * 1.5 : spinA(t) - 2 * PI; }
          else if (t < 7.2) { J = [PIV.x, F15, PIV.z]; jy = PI; }
          else if (t < 13.6) { const k = clamp((t - 7.2) / 1.4, 0, 1); J = [PIV.x, F15, lerp(PIV.z, -7.25, k)]; jy = PI; }
          else { const kt = sm((t - 13.6) / .35), kw = clamp((t - 13.95) / .44, 0, 1); J = [PIV.x, F15, lerp(-7.25, -4.4, kw)]; jy = lerp(PI, 2 * PI, kt); }
          // víctima
          let V;
          if (t < 2.2) V = [J[0] - .62, F22 + .55 + .45 * sm((t - 1.76) / .44), J[2]];
          else if (t < 2.33) { const k = (t - 2.2) / .13; V = [lerp(J[0] - .62, -1.6, k * k), lerp(F22 + 1.0, F22 + LY, k * k), HZ]; }
          else if (t < 2.78) V = [-1.6, vicFallY(t, 2.33, [22, 21, 20, 19], 2.78) + LY, HZ];
          else if (t < 4.45) V = [-1.6, F19 + LY + (t < 3.1 ? Math.max(0, Math.sin(clamp((t - 2.78) / .32, 0, 1) * PI) * .42) : 0), HZ];
          else if (t < 4.95) V = [-1.6, vicFallY(t, 4.45, [19, 18, 17, 16, 15], 4.95) + LY, HZ];
          else if (t < 6.02) V = [-1.6, F15 + LY + (t < 5.2 ? Math.sin(clamp((t - 4.95) / .25, 0, 1) * PI) * .28 : 0), HZ];
          else if (t < 6.65) { const a = spinA(t), k = sm((t - 6.02) / .18), fw = fwd(a); V = [PIV.x + fw.x * 2.8, F15 + LY + .8 * k, PIV.z + fw.z * 2.8]; vy = a; }
          else if (t < 9.35) { const c = cr(FALL, t); V = [c[0], c[1], c[2]]; vy = c[3]; }
          else if (t < 12.7) { V = [CAR.x + 1.0, CAR.roof - .3 + (t < 9.6 ? Math.sin((t - 9.35) / .25 * PI) * .3 : 0), CAR.z]; vy = 2.5 * PI; }
          else { const k = clamp((t - 12.7) / .8, 0, 1); V = [CAR.x + 1.0, CAR.roof - .3 - 2.2 * k * k, CAR.z]; vy = 2.5 * PI; }
          if (t >= 4.45 && t < 5.35) J[1] = V[1] - LY + .3;   // Javi va parado sobre ella mientras atraviesan los pisos
          jp = L(J[0], J[1], J[2]); vp = L(V[0], V[1], V[2]);
        }
        f.prevYaw = f.yaw; f.pos.copy(jp); f.yaw = jy; f.yawVel = dt > 0 ? wrapA(f.yaw - f.prevYaw) / dt : 0; f.vel.set(0, 0, 0);
        if (!st.released && tg.alive) { tg.pos.copy(vp); tg.yaw = vy; tg.vel.set(0, 0, 0); }
      };

      // ---- cámara: planos con corte seco, temblor propio, roll (dutch), crash zoom, cámara que cae, vértigo
      const camAt = new V3(), lookAt = new V3(); let lastShot = -1, roll = 0;
      const SH = [
        [0, (k, t, A, V) => { const mid = A.clone().lerp(V, .5); return { p: mid.clone().addScaledVector(R0, 4.3).addScaledVector(F0, -.6 - k * .8).add(new V3(0, .8, 0)), l: mid, fov: 46 - k * 6, roll: 0 }; }],
        [T_IN, (k, t, A) => ({ p: L(-2.6 + k * .4, F22 + .32, HZ + 2.6 - k * .4), l: A.clone().add(new V3(0, .25, 0)), fov: 64, roll: -.05 })],
        [1.5, (k, t, A, V) => { const fw = fwd(f.yaw), rt = rightOf(f.yaw), ang = k * .35; return { p: f.pos.clone().addScaledVector(fw, 2.4 * Math.cos(ang)).addScaledVector(rt, 1.8 + Math.sin(ang)).add(new V3(0, .22, 0)), l: A.clone().lerp(V, .55).add(new V3(0, .5, 0)), fov: 52 - k * 8, roll: .14 + k * .08 }; }],
        [2.22, k => ({ p: L(-.9, F22 + 1.5, HZ + 4.4), l: L(-1.7, F22 + .5, HZ), fov: 58 - 24 * sm(k * 1.6), roll: -.08 })],
        [2.36, (k, t, A, V) => ({ p: L(-2.4, clamp(V.y - O.y + 5.4, F19 + 4.2, F22 + 3.5), HZ + .25), l: V, fov: 76, roll: k * .7 })],
        [2.95, (k, t, A, V) => ({ p: L(1.6 - k * .5, F19 + .42, HZ + 3.0 - k * .3), l: V.clone().lerp(L(-2.0, F22 + 1.2, HZ), sm((k - .55) / .45)), fov: 50, roll: .03 })],
        [3.5, (k, t, A) => ({ p: L(-2.0, F19 + .55, HZ - .35), l: A.clone().add(new V3(0, .2, 0)), fov: 30 - k * 4, roll: 0 })],
        [3.82, (k, t, A) => ({ p: L(-2.1, F19 + 1.0, HZ + 1.45), l: A, fov: 72 + k * 6, roll: -.12 })],
        [4.45, (k, t, A, V) => ({ p: L(-1.4, F15 + .5, HZ + 2.0), l: V.clone().add(new V3(0, .6, 0)), fov: 76 - k * 12, roll: .06 })],
        [5.02, (k, t, A) => ({ p: L(3.7 - k * .4, F15 + 1.7, HZ + 3.7 - k * .3), l: A.clone().add(new V3(0, .2, 0)), fov: 44, roll: 0 })],
        [5.95, (k, t) => { const a = -spinA(t) * .55 + 2.2; return { p: L(PIV.x + Math.sin(a) * 4.6, F15 + 1.05, PIV.z + Math.cos(a) * 4.6), l: L(PIV.x, F15 + 1.2, PIV.z), fov: 60, roll: .1 }; }],
        [6.66, (k, t, A, V) => ({ p: L(PIV.x + 2.6, F15 + 1.5, -13.0), l: V.clone().lerp(L(PIV.x, F15 + 1.6, -BZ), .3), fov: 56, roll: -.06 })],
        [6.98, (k, t, A, V) => ({ p: V.clone().add(new V3(2.4, .7 - k * .4, -4.6)), l: V, fov: 50, roll: .1 + k * .12 })],
        [8.3, (k, t, A, V) => ({ p: L(CAR.x + 3.4, .45, CAR.z - 3.2), l: V, fov: 68 - 22 * k, roll: -.05 })],
        [9.36, k => ({ p: L(CAR.x + 6.8, 1.0, CAR.z - 4.6), l: L(CAR.x - .3, .9, CAR.z), fov: 34 + 10 * sm(k * 3), roll: .04 })],
        [9.95, (k, t, A, V) => ({ p: L(CAR.x + 2.6 - k * .3, 2.5 - k * .2, CAR.z - 2.3 + k * .3), l: V.clone().add(new V3(-.2, -.1, 0)), fov: 40 - k * 4, roll: -.1 })],
        [10.85, k => ({ p: L(CAR.x + 2.2, .9, -33), l: L(PIV.x, F15 + 1.55, -7.4), fov: 13 - k * 2.5, roll: 0 })],
        [11.75, k => { const base = f.pos.clone().add(new V3(.55, 2.05, 1.25)), car = L(CAR.x - .3, .8, CAR.z), dir = car.clone().sub(base).normalize(); return { p: base.addScaledVector(dir, sm(k) * 2.2), l: car, fov: 24 + 30 * sm(k), roll: 0 }; }],
        [12.35, (k, t, A) => { const h = A.clone().add(new V3(0, .5, 0)); return { p: h.clone().add(new V3(.25, -.3, -2.4 + k * .35)), l: h, fov: 30, roll: .04 }; }],
        [12.85, k => ({ p: L(CAR.x + 2.9, 2.7, CAR.z - 4.4), l: L(CAR.x, CAR.roof, CAR.z), fov: 46 - k * 4, roll: 0 })],
        [13.55, (k, t, A) => ({ p: L(PIV.x + 2.0, F15 + 1.6, -2.4), l: A.clone().add(new V3(0, .2, 0)), fov: 50, roll: 0 })],
        [T_BACK, () => { const mid = M.clone().addScaledVector(F0, 1.8); return { p: mid.clone().addScaledVector(R0, 5.4).add(new V3(0, 1.7, 0)), l: mid.clone().add(new V3(0, 1, 0)), fov: 50, roll: 0 }; }],
      ];
      st.camFn = dt => {
        const t = st.t; let si = 0; for (let i = 0; i < SH.length; i++) if (t >= SH[i][0]) si = i;
        const t0 = SH[si][0], t1 = SH[si + 1] ? SH[si + 1][0] : DUR + .3, k = clamp((t - t0) / (t1 - t0), 0, 1);
        const A = poseChest(f), V = st.released ? chestOf(tg) : poseChest(tg);
        const s = SH[si][1](k, t, A, V), cut = si !== lastShot; lastShot = si;
        if (cut) { camAt.copy(s.p); lookAt.copy(s.l); roll = s.roll; }
        else { camAt.lerp(s.p, 1 - Math.exp(-dt * 14)); lookAt.lerp(s.l, 1 - Math.exp(-dt * 10)); roll += (s.roll - roll) * Math.min(1, dt * 6); }
        shk *= Math.exp(-dt * 5.5); const tt = performance.now() / 1000, a = shk;
        camera.position.set(camAt.x + noise(tt, 1) * a * .3, camAt.y + noise(tt, 2) * a * .3, camAt.z + noise(tt, 3) * a * .3);
        camera.up.set(0, 1, 0); camera.lookAt(lookAt); camera.rotateZ(roll + noise(tt, 4) * a * .05);
        cam.fov = cut ? s.fov : cam.fov + (s.fov - cam.fov) * Math.min(1, dt * 12); camera.fov = cam.fov; camera.updateProjectionMatrix();
        if (S) S.sky.position.copy(camera.position).sub(S.root.position);
        // líneas de velocidad (el fondo corre, el personaje queda nítido)
        if ((t > 2.33 && t < 2.8) || (t > 3.82 && t < 4.95) || (t > 6.1 && t < 7.0) || (t > 8.3 && t < 9.35)) G.linesI = Math.max(G.linesI || 0, .85);
      };

      // ---- la historia
      const story = t => {
        pIn.target = (t >= .25 && t < T_IN + .15) || (t >= 14.1 && t < 14.95) ? 1 : 0;
        if (t >= .3) once('pin', () => { sfx('tp', pIn.g.position, 1.2); ringAt(pIn.g.position.clone().add(new V3(0, 1.8, 0)), '#b04dff', 3, .5, 'face', Y0); });
        if (t >= T_IN) once('cutIn', () => {
          if (ME) {
            S = buildSet(O, lite);
            p22 = makePortal(S.root, PORT22.x, F22, PORT22.z, -PI / 2); p22.target = 1;
            pVic = makePortal(S.root, CAR.x, CAR.roof + .35, CAR.z, 0, 2.6, 2.6, true);
            pJavi = makePortal(S.root, PIV.x, F15, -4.5, PI);
            papers(PORT22.x - 1, F22, PORT22.z, 16, 2.5); flash('rgba(176,77,255,.95)');
          }
          sfx('whoosh', f.pos, 1);
        });
        if (p22 && t >= 1.45) p22.target = 0;
        if (t >= 1.2) once('ahogo', () => sfx('wind', f.pos, .5));
        if (t >= 2.05) once('carga', () => { kick(.25); sfx('whoom', f.pos, .9); });
        // GOLPE 1: la estrella; atraviesa 22, 21, 20 y cae en el 19
        if (t >= BEATS[0]) once('h1', () => {
          if (ME) { impact([['neg', 50], ['ink', 45]]); G.hitstop = Math.max(G.hitstop, .09); kick(1.1); camPunch(1, 1); }
          breakFloor(22, 1.4); cracks(-1.0, F22, HZ, 4.2); papers(-1, F22, HZ, 22, 4);
          sfx('boom', f.pos, 1); sfx('heavy', f.pos, 1);
          if (res[0]) applyHit(f, tg, { dmg: 3, stun: 9, kb: 0, noCounter: true, guardBreak: true, color: f.ch.color, hitstop: .02 });
        });
        if (t >= 2.48) once('b21', () => { breakFloor(21); kick(.6); });
        if (t >= 2.63) once('b20', () => { breakFloor(20); kick(.6); });
        if (t >= 2.78) once('l19', () => { cracks(-2.6, F19, HZ, 4.5); puff(-2.6, F19, HZ, 12, { sp: 5, r: 1.2 }); kick(.9); sfx('crash', L(-2.6, F19, HZ), 1.2); impact([['ink', 40]]); });
        if (t >= 3.78) once('salto', () => { sfx('jump', f.pos, 1); sfx('whoosh', f.pos, .8); });
        // GOLPE 2: pisotón; atraviesan 19, 18, 17, 16 y caen en el 15
        if (t >= BEATS[1]) once('h2', () => {
          if (ME) { impact([['red', 55], ['neg', 45], ['ink', 40]]); G.hitstop = Math.max(G.hitstop, .11); kick(1.4); camPunch(1.2, -1); ringAt(L(-2.6, F19 + .2, HZ), '#ffffff', 5, .45, 'flat'); }
          breakFloor(19, 1.6); sfx('boom', f.pos, 1.2); sfx('heavy', f.pos, 1);
          if (res[1]) applyHit(f, tg, { dmg: 3, stun: 9, kb: 0, noCounter: true, guardBreak: true, color: f.ch.color, hitstop: .02 });
        });
        if (t >= 4.57) once('b18', () => { breakFloor(18, 1.4); kick(.7); });
        if (t >= 4.69) once('b17', () => { breakFloor(17, 1.4); kick(.7); });
        if (t >= 4.81) once('b16', () => { breakFloor(16, 1.4); kick(.7); });
        if (t >= 4.95) once('l15', () => {
          cracks(-2.6, F15, HZ, 6); puff(-2.6, F15, HZ, 26, { sp: 7, r: 1.5, s: 1.4, life: 1.4 }); papers(-2.6, F15, HZ, 18, 3);
          if (ME) { impact([['ink', 45]]); G.hitstop = Math.max(G.hitstop, .08); camPunch(1, 1); ringAt(L(-2.6, F15 + .1, HZ), '#e8dcc8', 7, .55, 'flat'); }
          kick(1.3); sfx('crash', f.pos, 1.3); sfx('land', f.pos, 1.2);
        });
        if (t >= 5.95) once('agarra2', () => sfx('grab', f.pos, 1));
        if (t >= 6.1) once('gira', () => { sfx('swing', f.pos, 1.2); sfx('wind', f.pos, .7); });
        // GOLPE 3: la tira por la ventana
        if (t >= BEATS[2]) once('h3', () => { sfx('whoosh', f.pos, 1.4); kick(.5); impact([['neg', 40]]); if (res[2]) applyHit(f, tg, { dmg: 3, stun: 9, kb: 0, noCounter: true, guardBreak: true, color: f.ch.color, hitstop: .02 }); });
        if (t >= 6.74) once('vidrio', () => {
          if (S) { S.panes[THROW_BAY].visible = false; glassBurst(BAYS[THROW_BAY], F15 + 2.2, -BZ, 70, new V3(0, .4, -1)); papers(PIV.x, F15, -6.5, 12, 2); }
          kick(.8); flash('rgba(220,245,255,.6)', .6, 300);
          sfx('break', L(PIV.x, F15 + 2, -BZ), 1.5); sfx('crash', L(PIV.x, F15 + 2, -BZ), .7);
        });
        if (t >= 7.0) once('caida', () => sfx('wind', tg.pos, 1));
        if (t >= 8.95) once('silencio', () => duck(true));   // silencio antes del auto: el golpe se siente más
        // GOLPE 4: el auto
        if (t >= BEATS[3]) once('h4', () => {
          duck(false);
          const p = L(CAR.x, CAR.roof, CAR.z);
          if (S) {
            const c = S.car; c.cab.scale.y = .42; c.cab.position.y = .86; c.cab.rotation.z = .06; for (const g of c.gl) g.visible = false;
            glassBurst(CAR.x, 1.3, CAR.z, 46, new V3(0, 1, 0), .9);
            for (const d of c.doors) addBody(d, new V3(rand(-1, 1), 3.5, d.position.z > 0 ? 3 : -3), new V3(rand(-4, 4), rand(-4, 4), rand(-4, 4)), { life: 9, bounce: .3 });
            c.wheels.forEach((w, i) => { w.rotation.z = (i % 2 ? 1 : -1) * .35; });
            cracks(CAR.x, 0, CAR.z, 9); puff(CAR.x, .3, CAR.z, 30, { sp: 9, r: 2.5, s: 1.6, vy: .5, life: 1.3 });
            for (let i = 0; i < 40; i++) emit(p.x + rand(-1.5, 1.5), p.y, p.z + rand(-1, 1), rand(-6, 6), rand(1, 7), rand(-6, 6), Math.random() < .5 ? '#ffb24a' : '#fff1a8', rand(.05, .11), .7, 2, .3);
          }
          if (ME) { impact([['neg', 60], ['red', 70], ['ink', 60]]); G.hitstop = Math.max(G.hitstop, .24); kick(2.2); camPunch(1.6, 1); ringAt(L(CAR.x, .1, CAR.z), '#ffffff', 11, .6, 'flat'); flash('rgba(255,255,255,.9)', .9, 250); }
          sfx('boom', p, 1.5); sfx('crash', p, 1.5); sfx('break', p, 1.3); sfx('hit', p, 1.2);
          if (res[3]) applyHit(f, tg, { dmg: 3, stun: 9, kb: 0, noCounter: true, guardBreak: true, color: f.ch.color, hitstop: .02 });
        });
        if (S && t > BEATS[3] && t < 9.75) { const c = S.car.g, k = Math.min(1, (t - BEATS[3]) / .4); c.scale.set(1 + .06 * Math.cos(k * 9) * (1 - k), .86 - .1 * Math.cos(k * 8) * (1 - k), 1 + .08 * Math.cos(k * 9) * (1 - k)); }
        if (t >= 9.5) once('alarma', () => alarm(true));
        if (S && t >= 9.4 && t < 12.9) { const on = Math.floor(t * 3.2) % 2 === 0; S.car.sig.color.setHex(on ? 0xffa21a : 0x332000); S.car.tail.color.setHex(on ? 0xff2a2a : 0x3a0808); S.alarm.intensity = on ? 2.2 : 0; if (alarmOsc) alarmOsc.o.frequency.value = on ? 760 : 560; }
        if (S && t > 9.9 && t < 10.8 && Math.random() < .35) glassBurst(CAR.x + rand(-1, 1), 4 + rand(0, 3), CAR.z + rand(-1, 1), 1, new V3(0, -.2, 0), .5);
        if (t >= 12.1) once('ojos', () => { f.choreEyes = true; sfx('wind', f.pos, .6); flash('rgba(63,169,255,.22)', .22, 500); });
        if (t >= 12.9) once('alarmaOff', () => alarm(false));
        if (t >= 12.75) once('pv', () => { if (pVic) pVic.target = 1; sfx('tp', L(CAR.x, 1, CAR.z), 1); });
        if (pVic && t >= 13.5) pVic.target = 0;
        if (t >= 13.5) once('pj', () => { if (pJavi) pJavi.target = 1; sfx('tp', f.pos, 1); f.choreEyes = false; });
        if (pJavi && t >= 14.35) pJavi.target = 0;
        if (t >= T_BACK) once('back', () => { flash('rgba(176,77,255,.95)'); lbars(false); sfx('tp', M, 1.3); ringAt(pIn.g.position.clone().add(new V3(0, 1.8, 0)), '#b04dff', 3.4, .6, 'face', Y0); dropSet(); });
        if (t >= T_BACK + .06) once('final', () => {
          const n = res.filter(Boolean).length, tgo = tg, dir = F0.clone().negate();
          tg.cineHide = false; choreRelease(st);
          if (n === 4) { applyHit(f, tgo, { dmg: 9999, kb: 9, up: 5, ragdoll: 2.2, dir, noCounter: true, guardBreak: true, color: '#ffd23a', hitstop: .2, shake: 1 }); if (ME) { impactFrame('#ffd23a', .14); popText(chestOf(tgo).add(new V3(0, 1, 0)), 'K.O.', '#ffd23a', 32); } }
          else applyHit(f, tgo, { dmg: Math.max(1, Math.min(26 + n * 6, (tgo.hp || 100) - 1)), kb: 8, up: 4, ragdoll: 1.6, dir, noCounter: true, guardBreak: true, color: f.ch.color, hitstop: .12, shake: .6 });
        });
      };

      startAction(f, {
        name: 'chore', dur: DUR + .05, noControl: true, armor: true,
        onNet: m => { if (m && m.q != null && m.q >= 0 && m.q < 4) decide(m.q | 0, !!m.ok); },
        tick: (a, t, dt) => {
          st.t = t;
          if (!f.alive) { st.done = true; a.t = a.dur; return; }
          place(t, dt);
          f.choreTime = t; syncChorePose(f, dt, st);
          if (!st.released && tg.alive) { tg.choreTime = t; tg.stun = Math.max(tg.stun, .5); syncChorePose(tg, dt, st, true); }
          story(t); qteTick(t);
          const tt = performance.now() / 1000; pIn.tick(dt, tt); if (p22) p22.tick(dt, tt); if (pVic) pVic.tick(dt, tt); if (pJavi) pJavi.tick(dt, tt);
          if (S) { physTick(dt); for (const l of S.lamps) l.visible = Math.floor(tt * 1.2) % 2 === 0; }
          // los que no participan no ven el edificio: los dos entran al portal y salen al final
          const out = t >= T_IN - .03 && t < T_BACK;
          f.cineHide = (out && !ME) || (t >= 14.33 && t < 14.62);
          if (!st.released) tg.cineHide = (out && !ME) || (ME && t >= 13.48 && t < T_BACK) || (t >= T_BACK && t < T_BACK + .06);
          a.eyes = !!f.choreEyes;
          if (t >= DUR) st.done = true;
        },
        onEnd: () => { if (!st.released) { tg.cineHide = false; choreRelease(st); } cleanup(); choreEnd(st); },
      });
    },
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

/* ===== personajes/gato/Skills/_sin_usar/Cadena Mágica/Animation/gatoChain.coreografia.js ===== */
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

/* ===== personajes/gato/Skills/_sin_usar/Truco Final/Animation/gatoTrick.coreografia.js ===== */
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
/* Coreografía (cinemática · Despertar de Chara) · personaje: rocket · habilidad: ERASE (999999999) · id: rkCocoon
   Chara congela al rival con energía de Determinación, le pregunta si borrar este mundo y lo parte con un tajo 999999999. */
CF.coreografia('rkCocoon', function () {
  return {
    dur: 3.3, catch: 2.2, attClip: 'cine_capullo', vicClip: 'cine_vic_capullo',
    att: [[.1, 'aCatch'], [3.1, 'ninja']], vic: [[.1, 'vConfused'], [2.9, 'vBack']],
    apos: [[0, 0, 0, 0, 0]],
    vpos: [[0, 0, 0, 1.8, 0], [.45, 0, 0, 1.8, 0], [1.0, 0, 1.2, 1.9, .15], [1.85, 0, 1.6, 2.0, 0], [2.15, 0, 1.5, 2.1, 0], [2.4, 0, .4, 2.3, 0, 'i']],
    ev: [
      { t: .12, text: '¿BORRAR este mundo?', who: 'att', fx: 'ring', at: 'vic', r: 2.2, face: 1 },
      { t: .55, hit: 2.5, fx: 'impact', sfx: 'slash' },
      { t: .95, fx: 'ring', at: 'vic', r: 2.8, face: 1, sfx: 'ult' },
      { t: 1.45, text: 'ERASE  =)', who: 'att', fx: 'charge', at: 'att' },
      { t: 2.05, fx: 'line', at: 'vic', sfx: 'slash' },
      { t: 2.18, text: '999999999', who: 'vic', rel: { dmg: 12.5, kb: 16, up: 7, rag: 1.8 }, fx: 'boom', at: 'vic', r: 4.5, big: 1, slow: .18 },
      { t: 2.22, fx: 'crack', at: 'ground' },
    ],
    shots: [[0, 'two', { fov: 48 }], [.55, 'lowA'], [1.35, 'orbit', { r: 4.4, spd: 2.0, h: 1.2 }], [2.05, 'top'], [2.2, 'ground'], [2.75, 'hero']],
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
