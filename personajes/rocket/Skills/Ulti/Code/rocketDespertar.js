/* Despertar de Rocket: Cinemática completa importada de BBS (js/graficos/rocket_ulti_bbs.js → window.CF_ROCKET_ULTI_BBS)
   - Cuerpos y ojos 3D animados con Animator + bbs_a_clip.py + bbsEyesAttach (UVs exactos de ojos.png)
   - Interpolación escalonada (bbs:step_interpolation, step=2 ticks = 10fps) solo en Rocket y Chara (cámara y UI fluidas)
   - Cámara exacta BBS (fórmula de js/game.js case 'bb')
   - Vacío negro puro garantizado en tick 8 (0.40s) SOLO para el cliente local (esfera negra opaca r=22 + oculta mundo/dummies/carteles)
   - Color/transparencia ARGB en Chara + Cuchillo BBS animado en mano derecha
   - 4 botones UI de Undertale (FIGHT, ACT, ITEM, MERCY) en espacio de cámara (Relativismo) */
CF.mover('rocketDespertar', function (f) {
  try { javiActivateVoice(f, true); } catch (e) { }
  const D = window.CF_ROCKET_ULTI_BBS;
  const DUR = D ? D.dur : 2.8;
  const local = !!f.isPlayer;
  f.vel.x = f.vel.z = 0; f.blocking = false;
  f.iframes = Math.max(f.iframes, DUR + .5);

  const originPos = f.pos.clone();
  const originYaw = f.yaw;
  const stage = new THREE.Group();
  stage.position.copy(originPos);
  stage.rotation.y = originYaw;
  scene.add(stage);

  // Vacío negro puro de Undertale (tick 8 = 0.40s, SOLO cliente local)
  // Esfera negra opaca (r=22, BackSide, unlit) dentro de stage: tapa 100% el skyDome aunque skyFollow corra después
  const savedBg = scene.background, savedFog = scene.fog;
  const savedHemi = HEMI.intensity, savedSun = sun.intensity;
  const blackCol = new THREE.Color(0x000000);
  const hiddenScene = new Set();
  let blackoutOn = false, voidMesh = null, cineLight = null, savedSkyDom = true, savedWxSky = true;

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
    HEMI.intensity = 1.2;
    sun.intensity = .55;
  };

  const setBlackout = on => {
    if (!local || on === blackoutOn) return;
    blackoutOn = on;
    if (on) {
      savedSkyDom = skyDome ? skyDome.visible : false;
      savedWxSky = (WX && WX.sky) ? WX.sky.visible : false;
      if (!voidMesh) {
        const vg = new THREE.SphereGeometry(22, 24, 16);
        const vm = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide, fog: false });
        voidMesh = new THREE.Mesh(vg, vm);
        voidMesh.frustumCulled = false;
        stage.add(voidMesh);
      }
      if (!cineLight) {
        cineLight = new THREE.PointLight(0xffffff, 2.1, 28);
        cineLight.position.set(0, 3.5, 3.0);
        stage.add(cineLight);
      }
      voidMesh.visible = true;
      cineLight.visible = true;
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
      HEMI.intensity = savedHemi;
      sun.intensity = savedSun;
      if (voidMesh) voidMesh.visible = false;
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
  const _disposables = [];

  if (D) {
    f.cineHide = true;
    // Actor 0: Rocket base (con huecos 2px en la cara + ojos 3D BBS con UVs exactos vía bbsEyesAttach)
    const rktCv = makeActorCanvas('personajes/rocket/skin_base_bbs.png', '#1a1e26', (cv, ctx) => {
      for (const cx of [1, 2, 5, 6]) for (const ry of [5, 6]) { ctx.clearRect(8 + cx, 8 + ry, 1, 1); ctx.clearRect(40 + cx, 8 + ry, 1, 1); }
      if (rktM && rktM.tex) rktM.tex.needsUpdate = true;
    });
    rktM = buildFighterModel(f.ch, rktCv, rktCv, true, stage);
    stage.add(rktM.root);
    rktAnim = new Animator(rktM); rktAnim.bbR6 = true;
    rktTrack = toTrack(D.rktClip);

    // Usar bbsEyesAttach nativo del motor para tener todos los UVs exactos de personajes/rocket/ojos.png
    rktProxy = { model: rktM, facePreset: 'rocket', eyes3d: null };
    if (typeof bbsEyesAttach === 'function') bbsEyesAttach(rktProxy);

    // Actor 1: Chara (con fade-in ARGB + Cuchillo BBS)
    const chrCv = makeActorCanvas('personajes/rocket/skin_chara.png', '#2e7d32', () => {
      if (chrM && chrM.tex) chrM.tex.needsUpdate = true;
    });
    chrM = buildFighterModel(f.ch, chrCv, chrCv, true, stage);
    chrM.mats.forEach(m => { m.transparent = true; m.opacity = 0; });
    stage.add(chrM.root);
    chrAnim = new Animator(chrM); chrAnim.bbR6 = true;
    chrTrack = toTrack(D.chrClip);

    chrKnife = buildKnife(1.0);
    chrKnife.visible = false;
    if (chrM.gripRot) chrM.gripRot.add(chrKnife);

    // 4 Botones UI de Undertale en espacio de cámara (Relativismo)
    if (local && D.ui && D.ui.length) {
      uiRoot = new THREE.Group();
      scene.add(uiRoot);
      const loader = new THREE.TextureLoader();
      for (const item of D.ui) {
        const tx = loader.load(item.tex);
        tx.magFilter = tx.minFilter = THREE.NearestFilter; tx.generateMipmaps = false;
        tx.colorSpace = THREE.SRGBColorSpace;
        const geo = new THREE.PlaneGeometry(0.76, 0.296);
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

  // Cámara exacta BBS (fluida, sin escalonado) + vacío negro cada cuadro
  const _pos = new V3(), _look = new V3();
  if (local && D) {
    document.body.classList.add('cine');
    G.camScript = {
      fn() {
        const a = f.action;
        if (!f.alive || !a || a.name !== 'rkAwaken') return false;
        const c = sampleArr(D.cam, a.t);
        if (!c) return false;

        if (blackoutOn) enforceBlackout();

        const dir = fwd(originYaw), perp = rightOf(originYaw);
        const yw = c[3] * Math.PI / 180, pt = c[4] * Math.PI / 180, cp = Math.cos(pt);
        _pos.copy(originPos).addScaledVector(perp, c[0]).addScaledVector(dir, c[2]); _pos.y += c[1];
        _look.copy(_pos).addScaledVector(dir, Math.cos(yw) * cp).addScaledVector(perp, Math.sin(yw) * cp); _look.y -= Math.sin(pt);
        camera.position.copy(_pos); camera.up.set(0, 1, 0); camera.lookAt(_look);
        camera.rotateZ(c[5] * Math.PI / 180 + CAMFX.roll);
        const fov = clamp(c[6] || 45, 18, 105);
        cam.fov = fov; camera.fov = fov; camera.updateProjectionMatrix();

        // Actualizar los 4 botones de Undertale (fluidos, Relativismo a la cámara)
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
            u.mesh.position.set(ro[0] + fr[2], ro[1] + fr[3] + .12, -(ro[2] + fr[4]));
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
    tick(a, t, dt) {
      f.vel.x = f.vel.z = 0;
      if (D && t >= D.blackoutAt) setBlackout(true);
      if (!D) return;
      // Modificador BBS: bbs:step_interpolation (Paso = 2 ticks = 0.10s / 10fps) SOLO en Rocket y Chara
      const ts = Math.floor(t * 20 / 2.0) * 2.0 / 20;

      // Actor 0: Rocket base con Animator escalonado
      if (rktAnim && rktTrack) {
        rktAnim.bbR6 = true;
        rktAnim.play(rktTrack, Math.min(ts, D.rktClip.length), dt, true);
      }
      // Ojos 3D BBS de Rocket (con UVs exactos de bbsEyesAttach)
      if (rktProxy && rktProxy.eyes3d && D.rktClip && D.rktClip.ojos && typeof bbsEyeSample === 'function') {
        const ev = bbsEyeSample(D.rktClip.ojos, Math.min(ts, D.rktClip.length));
        if (ev) {
          for (const [en, arr] of Object.entries(rktProxy.eyes3d.parts)) {
            const d = ev[en];
            for (const pm of arr) {
              const b = pm.userData.b;
              pm.position.set(b[0] - (d ? d[0] : 0) * PX, b[1] + (d ? d[1] : 0) * PX, b[2]);
              pm.scale.set(1, d ? d[2] : 1, 1);
            }
          }
        }
      }
      // Actor 1: Chara con Animator escalonado + fade-in ARGB + Cuchillo BBS
      if (chrAnim && chrTrack) {
        chrAnim.bbR6 = true;
        chrAnim.play(chrTrack, Math.min(ts, D.chrClip.length), dt, true);
      }
      if (chrM && D.chrRgba) {
        const c = sampleArr(D.chrRgba, ts);
        if (c) {
          const vis = c[3] > .01;
          chrM.root.visible = vis;
          if (vis) {
            for (const mt of chrM.mats) {
              mt.transparent = c[3] < .99;
              mt.opacity = c[3];
              if (mt.color) mt.color.setRGB(c[0], c[1], c[2]);
            }
          }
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
      if (voidMesh) { voidMesh.geometry.dispose(); voidMesh.material.dispose(); }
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
