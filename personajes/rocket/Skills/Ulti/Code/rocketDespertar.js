/* Despertar de Rocket: Cinemática completa importada de BBS (js/graficos/rocket_ulti_bbs.js → window.CF_ROCKET_ULTI_BBS)
   Usa la fórmula exacta de cámara BBS del motor (js/game.js case 'bb'):
     - Vacío negro puro en el tick 8 (0.40s) SOLO para el cliente local (oculta el mundo y fuerza fondo negro cada cuadro)
     - Actor 0: Rocket base (skin_base_bbs.png) con ojos 3D BBS animados (0/pose)
     - Actor 1: Chara (skin_chara.png) con animación de color/transparencia (fade-in ARGB) y su Cuchillo BBS (0/visible + 0/transform)
     - 4 botones UI de Undertale (FIGHT, ACT, ITEM, MERCY) con Relativismo exacto a la cámara */
CF.mover('rocketDespertar', function (f) {
  try { javiActivateVoice(f, true); } catch (e) { }
  const D = window.CF_ROCKET_ULTI_BBS;
  const DUR = D ? D.dur : 2.8;
  const local = !!f.isPlayer;
  f.vel.x = f.vel.z = 0; f.blocking = false;
  f.iframes = Math.max(f.iframes, DUR + .5);

  // Origen fijo de la escena en el momento de activar la ulti
  const originPos = f.pos.clone();
  const originYaw = f.yaw;
  const stage = new THREE.Group();
  stage.position.copy(originPos);
  stage.rotation.y = originYaw;
  scene.add(stage);

  // Oscurecimiento total al vacío negro de Undertale en tick 8 (0.40s) SOLO para el cliente local
  const savedBg = scene.background, savedFog = scene.fog;
  const savedHemi = HEMI.intensity, savedSun = sun.intensity;
  const blackCol = new THREE.Color(0x000000);
  const hiddenChildren = [];
  let blackoutOn = false, cineLight = null;

  const setBlackout = on => {
    if (!local || on === blackoutOn) return;
    blackoutOn = on;
    if (on) {
      hiddenChildren.length = 0;
      for (const ch of scene.children) {
        if (ch === stage || ch === uiRoot || ch === camera || ch.isLight) continue;
        if (ch.visible) { ch.visible = false; hiddenChildren.push(ch); }
      }
      if (!cineLight) {
        cineLight = new THREE.PointLight(0xffffff, 2.0, 28);
        cineLight.position.set(0, 3.5, 3.0);
        stage.add(cineLight);
      }
      cineLight.visible = true;
      scene.background = blackCol;
      scene.fog = null;
      HEMI.intensity = 1.15;
      sun.intensity = .55;
    } else {
      for (const ch of hiddenChildren) ch.visible = true;
      hiddenChildren.length = 0;
      scene.background = savedBg;
      scene.fog = savedFog;
      HEMI.intensity = savedHemi;
      sun.intensity = savedSun;
      if (cineLight) cineLight.visible = false;
    }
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

  let rktM = null, chrM = null, chrKnife = null, rktEyes = null, uiMeshes = [], uiRoot = null;
  const _disposables = [];

  if (D) {
    f.cineHide = true;
    // Actor 0: Rocket base (skin_base_bbs.png + ojos 3D BBS animados)
    const rktCv = makeActorCanvas('personajes/rocket/skin_base_bbs.png', '#1a1e26', (cv, ctx) => {
      for (const cx of [1, 2, 5, 6]) for (const ry of [5, 6]) { ctx.clearRect(8 + cx, 8 + ry, 1, 1); ctx.clearRect(40 + cx, 8 + ry, 1, 1); }
      if (rktM && rktM.tex) rktM.tex.needsUpdate = true;
    });
    rktM = buildFighterModel(f.ch, rktCv, rktCv, true, stage);
    stage.add(rktM.root);

    if (BBS_EYES && rktM.head) {
      const etx = new THREE.TextureLoader().load('personajes/rocket/ojos.png');
      etx.magFilter = etx.minFilter = THREE.NearestFilter; etx.generateMipmaps = false;
      const emat = fighterToonMaterial(etx, 0.5, THREE.FrontSide, { spec: 0.45, sinRim: true });
      const grp = new THREE.Group(); const parts = {};
      for (const c of BBS_EYES.cubes) {
        const g = new THREE.BoxGeometry(Math.max(c.s[0], .02) * PX, Math.max(c.s[1], .02) * PX, Math.max(c.s[2], .02) * PX);
        const m = new THREE.Mesh(g, emat);
        const bx = -(c.f[0] + c.s[0] / 2) * PX, by = (c.f[1] + c.s[1] / 2 - 2) * PX, bz = -(c.f[2] + c.s[2] / 2) * PX;
        m.position.set(bx, by, bz); m.userData.b = [bx, by, bz];
        grp.add(m); (parts[c.n] = parts[c.n] || []).push(m);
        _disposables.push(g);
      }
      rktM.head.add(grp); rktEyes = { grp, parts };
      _disposables.push(etx, emat);
    }

    // Actor 1: Chara (skin_chara.png + color/transparencia ARGB + cuchillo BBS)
    const chrCv = makeActorCanvas('personajes/rocket/skin_chara.png', '#2e7d32', () => {
      if (chrM && chrM.tex) chrM.tex.needsUpdate = true;
    });
    chrM = buildFighterModel(f.ch, chrCv, chrCv, true, stage);
    chrM.mats.forEach(m => { m.transparent = true; m.opacity = 0; });
    stage.add(chrM.root);

    chrKnife = buildKnife(1.0);
    chrKnife.visible = false;
    if (chrM.gripRot) chrM.gripRot.add(chrKnife);

    // 4 Botones UI de Undertale en espacio de cámara (Relativismo, solo cliente local)
    if (local && D.ui && D.ui.length) {
      uiRoot = new THREE.Group();
      scene.add(uiRoot);
      const loader = new THREE.TextureLoader();
      for (const item of D.ui) {
        const tx = loader.load(item.tex);
        tx.magFilter = tx.minFilter = THREE.NearestFilter; tx.generateMipmaps = false;
        tx.colorSpace = THREE.SRGBColorSpace;
        const geo = new THREE.PlaneGeometry(1.0, 0.39);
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

  const applyActor = (m, actorData, t, eyesObj, knifeObj) => {
    if (!m || !actorData) return;
    const base = actorData.base || [0, 0, 0, 0];
    const tr = sampleArr(actorData.tr, t) || [0, 0, 0, 0, 0, 0, 1, 1, 1];
    const anc = actorData.bones.anchor ? sampleArr(actorData.bones.anchor, t) : null;
    // base[0] es +derecha -> en stage local (+X es izquierda), así que -base[0]
    m.root.position.set(
      -base[0] + tr[0] + (anc ? -anc[0] * PX : 0),
      base[1] + tr[1] + (anc ? anc[1] * PX : 0),
      base[2] + tr[2] + (anc ? -anc[2] * PX : 0)
    );
    m.root.rotation.order = 'ZYX';
    m.root.rotation.set(
      tr[3] + (anc ? -anc[3] : 0),
      -base[3] + tr[4] + (anc ? anc[4] : 0),
      tr[5] + (anc ? -anc[5] : 0)
    );
    m.root.scale.set(tr[6] || 1, tr[7] || 1, tr[8] || 1);

    const setBone = (obj, name, bx, by, bz) => {
      if (!obj || !actorData.bones[name]) return;
      const v = sampleArr(actorData.bones[name], t);
      if (!v) return;
      obj.rotation.order = 'ZYX';
      obj.rotation.set(-v[3], v[4], -v[5]);
      if (bx !== undefined) obj.position.set(bx - v[0] * PX, by + v[1] * PX, bz - v[2] * PX);
    };
    setBone(m.torso, 'low_body', 0, 12 * PX, 0);
    setBone(m.head, 'head', 0, 12 * PX, 0);
    setBone(m.armL, 'left_arm', 5.5 * PX, 10 * PX, 0);
    setBone(m.armR, 'right_arm', -5.5 * PX, 10 * PX, 0);
    setBone(m.legL, 'left_leg', 2 * PX, 12 * PX, 0);
    setBone(m.legR, 'right_leg', -2 * PX, 12 * PX, 0);

    if (actorData.rgba) {
      const c = sampleArr(actorData.rgba, t);
      if (c) {
        const vis = c[3] > .01;
        m.root.visible = vis;
        if (vis) {
          for (const mt of m.mats) {
            mt.transparent = c[3] < .99;
            mt.opacity = c[3];
            if (mt.color) mt.color.setRGB(c[0], c[1], c[2]);
          }
        }
      }
    }

    if (eyesObj && actorData.eyes) {
      for (const [en, arr] of Object.entries(actorData.eyes)) {
        const list = eyesObj.parts[en]; if (!list) continue;
        const ev = sampleArr(arr, t); if (!ev) continue;
        for (const pm of list) {
          const b = pm.userData.b;
          pm.position.set(b[0] - ev[0] * PX, b[1] + ev[1] * PX, b[2] - ev[2] * PX);
          pm.rotation.set(-ev[3], ev[4], -ev[5]);
          pm.scale.set(ev[6] || 1, ev[7] || 1, ev[8] || 1);
        }
      }
    }

    if (knifeObj && actorData.knifeVis) {
      const fi = clamp(Math.round(t * D.fps), 0, actorData.knifeVis.length - 1);
      knifeObj.visible = actorData.knifeVis[fi] > 0 && m.root.visible;
      if (knifeObj.visible && actorData.knifeTr) {
        const kv = sampleArr(actorData.knifeTr, t);
        if (kv) {
          knifeObj.position.set(-kv[0], kv[1], -kv[2]);
          knifeObj.rotation.order = 'ZYX';
          knifeObj.rotation.set(-kv[3], kv[4], -kv[5]);
          knifeObj.scale.set(kv[6] || 1, kv[7] || 1, kv[8] || 1);
        }
      }
    }
  };

  // Cámara exacta BBS (idéntica a js/game.js case 'bb' líneas 4377-4383)
  const _pos = new V3(), _look = new V3();
  if (local && D) {
    document.body.classList.add('cine');
    G.camScript = {
      fn() {
        const a = f.action;
        if (!f.alive || !a || a.name !== 'rkAwaken') return false;
        const c = sampleArr(D.cam, a.t);
        if (!c) return false;

        // Mantener vacío negro puro cada cuadro (por encima de updateCityWeather)
        if (blackoutOn) {
          scene.background = blackCol;
          scene.fog = null;
          HEMI.intensity = 1.15;
          sun.intensity = .55;
        }

        const dir = fwd(originYaw), perp = rightOf(originYaw);
        const yw = c[3] * Math.PI / 180, pt = c[4] * Math.PI / 180, cp = Math.cos(pt);
        _pos.copy(originPos).addScaledVector(perp, c[0]).addScaledVector(dir, c[2]); _pos.y += c[1];
        _look.copy(_pos).addScaledVector(dir, Math.cos(yw) * cp).addScaledVector(perp, Math.sin(yw) * cp); _look.y -= Math.sin(pt);
        camera.position.copy(_pos); camera.up.set(0, 1, 0); camera.lookAt(_look);
        camera.rotateZ(c[5] * Math.PI / 180 + CAMFX.roll);
        const fov = clamp(c[6] || 45, 18, 105);
        cam.fov = fov; camera.fov = fov; camera.updateProjectionMatrix();

        // Actualizar botones Undertale en espacio de cámara (Relativismo)
        if (uiRoot && uiMeshes.length) {
          uiRoot.position.copy(camera.position);
          uiRoot.quaternion.copy(camera.quaternion);
          for (const u of uiMeshes) {
            const fr = sampleArr(u.item.frames, a.t);
            if (!fr) continue;
            const vis = fr[0] >= .5 && fr[1] > .01;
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
        return true;
      },
      cleanup() {
        setBlackout(false);
        document.body.classList.remove('cine');
        cam.yaw = originYaw; cam.pitch = .22;
      },
    };
  }

  let playedKnifeSfx = false;
  startAction(f, {
    name: 'rkAwaken', bbClip: 'despertar_accion', bbStart: 0, dur: DUR,
    noControl: true, armor: true, speedMul: 0, eyes: false,
    tick(a, t) {
      f.vel.x = f.vel.z = 0;
      if (D && t >= D.blackoutAt) setBlackout(true);
      if (D) {
        applyActor(rktM, D.rocket, t, rktEyes, null);
        applyActor(chrM, D.chara, t, null, chrKnife);
        if (!playedKnifeSfx && t >= 186 / 20) {
          playedKnifeSfx = true;
          sfx('draw', f.pos, 1.0);
        }
      }
    },
    onEnd() {
      setBlackout(false);
      f.cineHide = false;
      if (rktM) disposeModel(rktM, stage);
      if (chrM) disposeModel(chrM, stage);
      for (const d of _disposables) { try { d.dispose(); } catch (e) { } }
      scene.remove(stage);
      if (uiRoot) scene.remove(uiRoot);
      if (local) {
        document.body.classList.remove('cine');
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
