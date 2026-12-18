/* Despertar de Rocket: Cinemática completa importada de BBS (js/graficos/rocket_ulti_bbs.js → window.CF_ROCKET_ULTI_BBS)
   - Respeta la skin actual del jugador (si usa skin personalizada/NameMC se ve su skin en Actor 0; si usa Rocket base, usa skin_base_bbs + ojos 3D BBS)
   - Cuerpos y ojos 3D animados con Animator + bbs_a_clip.py + bbsEyesAttach (con grp.visible = true y userData.base)
   - Interpolación escalonada (bbs:step_interpolation, Paso = 2 ticks = 10fps) solo en Rocket y Chara
   - Cámara exacta BBS (fórmula de js/game.js case 'bb')
   - Vacío negro puro garantizado en tick 8 (0.40s) SOLO cliente local, con iluminación neutra limpia (sun=0, sin luz azul de día)
   - Efecto de pantalla/cristal roto en el tick 164 (8.20s) cuando Chara arroja a Rocket contra la cámara
   - Color/transparencia ARGB en Chara + Cuchillo BBS animado + 4 botones UI de Undertale con Relativismo */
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

  // Estado guardado del entorno e iluminación (para vacío negro puro sin luz de sol ni tintes azules)
  const savedBg = scene.background, savedFog = scene.fog;
  const savedHemi = HEMI.intensity, savedSun = sun.intensity;
  const savedHemiCol = HEMI.color ? HEMI.color.getHex() : 0xffffff;
  const savedHemiGnd = HEMI.groundColor ? HEMI.groundColor.getHex() : 0x444444;
  const blackCol = new THREE.Color(0x000000);
  const hiddenScene = new Set();
  let blackoutOn = false, voidMesh = null, cineLight = null, rimLight = null, savedSkyDom = true, savedWxSky = true;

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
    // Iluminación neutra limpia de estudio para el vacío negro (apaga totalmente el sol de día)
    sun.intensity = 0;
    HEMI.intensity = 1.45;
    if (HEMI.color) HEMI.color.setHex(0xffffff);
    if (HEMI.groundColor) HEMI.groundColor.setHex(0x888894);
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
        cineLight = new THREE.PointLight(0xffffff, 1.0, 26);
        cineLight.position.set(0, 3.6, 3.2);
        stage.add(cineLight);
      }
      if (!rimLight) {
        rimLight = new THREE.PointLight(0xff2244, 0.55, 18);
        rimLight.position.set(-1.5, 2.2, -3.5);
        stage.add(rimLight);
      }
      voidMesh.visible = true;
      cineLight.visible = true;
      rimLight.visible = true;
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
      if (HEMI.color) HEMI.color.setHex(savedHemiCol);
      if (HEMI.groundColor) HEMI.groundColor.setHex(savedHemiGnd);
      if (voidMesh) voidMesh.visible = false;
      if (cineLight) cineLight.visible = false;
      if (rimLight) rimLight.visible = false;
    }
  };

  // Precarga del cristal roto para que aparezca sin retraso exacto en el tick 164 (8.20s)
  const _preGlass = new Image();
  _preGlass.src = 'assets/ui_undertale/cristal_roto.png';

  // Efecto realista de cristal roto con filtro óptico detrás + expansión flipbook en 3 cuadros (tick 164 = 8.20s, solo cliente local)
  let glassEl = null;
  const showGlassCrack = () => {
    if (!local || glassEl) return;
    G.shake = Math.max(G.shake || 0, .8);
    CAMFX.ca = Math.max(CAMFX.ca || 0, .42);
    sfx('hit', f.pos, 1.0);
    // Sonido sintético de cristal rompiéndose (WebAudio limpio)
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        const ctx = new AC(), dur = .65, sr = ctx.sampleRate, buf = ctx.createBuffer(1, sr * dur, sr), ch = buf.getChannelData(0);
        for (let i = 0; i < ch.length; i++) {
          const t = i / sr;
          const ping = (Math.sin(t * 5200) * .3 + Math.sin(t * 7850) * .25 + Math.sin(t * 10400) * .2) * Math.exp(-t * 13);
          const crack = (Math.random() * 2 - 1) * Math.exp(-t * 22) * .8;
          const tinkle = (Math.sin(t * 6400 + 1) * .22 + Math.sin(t * 8900) * .18 + Math.sin(t * 11700) * .14) * Math.exp(-Math.max(0, t - .07) * 8) * (t > .05 ? 1 : 0);
          ch[i] = Math.max(-1, Math.min(1, (ping + crack + tinkle) * .6));
        }
        const src = ctx.createBufferSource(); src.buffer = buf;
        const g = ctx.createGain(); g.gain.value = .72;
        src.connect(g); g.connect(ctx.destination); src.start();
        setTimeout(() => { try { ctx.close(); } catch (e) { } }, 800);
      }
    } catch (e) { }

    if (!document.getElementById('cf-glass-kf')) {
      const st = document.createElement('style');
      st.id = 'cf-glass-kf';
      st.textContent = [
        '@keyframes cfGlassFlash{0%{opacity:1}100%{opacity:0}}',
        '@keyframes cfGlassFlip{0%{clip-path:circle(14% at 50% 48%);transform:scale(1.06)}34%{clip-path:circle(44% at 50% 48%);transform:scale(1.025)}68%{clip-path:circle(100% at 50% 48%);transform:scale(1)}100%{clip-path:circle(100% at 50% 48%);transform:scale(1)}}',
        '@keyframes cfShardFly{0%{opacity:1;transform:translate(0,0) rotate(0deg) scale(1)}100%{opacity:0;transform:translate(var(--dx),var(--dy)) rotate(var(--dr)) scale(.45)}}',
      ].join('');
      document.head.appendChild(st);
    }

    const wrap = document.createElement('div');
    wrap.id = 'cf-glass-crack';
    wrap.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9998;overflow:hidden;opacity:1;transition:opacity .45s ease;';
    // 1) Filtro óptico detrás del cristal (distorsión/desenfoque de refracción radial en el punto de impacto)
    // 2) Destello de impacto blanco-carmesí
    // 3) Imagen realista de cristal roto con expansión flipbook (3 cuadros) + ligera aberración cromática RGB
    // 4) Esquirlas volando desde el centro
    let shards = '';
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + (i % 3) * .18;
      const dist = 26 + (i % 4) * 14;
      const dx = Math.round(Math.cos(a) * dist) + 'vw', dy = Math.round(Math.sin(a) * dist) + 'vh';
      const dr = ((i % 2 ? 1 : -1) * (120 + i * 28)) + 'deg';
      const sz = 8 + (i % 4) * 5;
      shards += `<div style="position:absolute;left:50%;top:48%;width:${sz}px;height:${Math.round(sz * .65)}px;background:linear-gradient(135deg,rgba(255,255,255,.92),rgba(170,225,255,.55));clip-path:polygon(15% 0%,100% 30%,72% 100%,0% 78%);--dx:${dx};--dy:${dy};--dr:${dr};animation:cfShardFly ${(.42 + (i % 3) * .14).toFixed(2)}s cubic-bezier(.1,.8,.2,1) forwards;filter:drop-shadow(0 0 4px rgba(180,235,255,.8));"></div>`;
    }
    wrap.innerHTML = `
      <div style="position:absolute;inset:0;backdrop-filter:blur(2.6px) contrast(1.22) saturate(1.18);-webkit-backdrop-filter:blur(2.6px) contrast(1.22) saturate(1.18);mask-image:radial-gradient(circle at 50% 48%,#000 0%,rgba(0,0,0,.8) 22%,rgba(0,0,0,.28) 52%,transparent 82%);-webkit-mask-image:radial-gradient(circle at 50% 48%,#000 0%,rgba(0,0,0,.8) 22%,rgba(0,0,0,.28) 52%,transparent 82%);animation:cfGlassFlip .12s steps(3,end) forwards;"></div>
      <div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 48%,rgba(255,255,255,.82),rgba(255,35,70,.24) 34%,transparent 70%);animation:cfGlassFlash .22s ease-out forwards;"></div>
      <img src="assets/ui_undertale/cristal_roto.png" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;mix-blend-mode:screen;opacity:.38;transform:translate(-2px,1px);filter:sepia(1) hue-rotate(-50deg) saturate(3);animation:cfGlassFlip .12s steps(3,end) forwards;"/>
      <img src="assets/ui_undertale/cristal_roto.png" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;mix-blend-mode:screen;opacity:.38;transform:translate(2px,-1px);filter:sepia(1) hue-rotate(155deg) saturate(3);animation:cfGlassFlip .12s steps(3,end) forwards;"/>
      <img src="assets/ui_undertale/cristal_roto.png" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;mix-blend-mode:screen;opacity:.96;animation:cfGlassFlip .12s steps(3,end) forwards;"/>
      ${shards}`;
    document.body.appendChild(wrap);
    glassEl = wrap;
  };
  const hideGlassCrack = () => {
    if (!glassEl) return;
    const el = glassEl; glassEl = null;
    el.style.opacity = '0';
    setTimeout(() => { try { el.remove(); } catch (e) { } }, 460);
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
    const hasCustom = !!f.customSkin;
    // Actor 0: respeta la skin actual del jugador (ej. Bobicraft/NameMC) o usa Rocket base con sus ojos 3D BBS
    let rktCv;
    if (hasCustom) {
      rktCv = document.createElement('canvas'); rktCv.width = 64; rktCv.height = 64;
      const rctx = rktCv.getContext('2d');
      rctx.drawImage(f.customSkin, 0, 0, 64, 64);
      if (f.ojosCF && typeof ojosHuecos === 'function') ojosHuecos(rctx, f.ojosCF);
    } else {
      rktCv = makeActorCanvas('personajes/rocket/skin_base_bbs.png', '#1a1e26', (cv, ctx) => {
        for (const cx of [1, 2, 5, 6]) for (const ry of [5, 6]) { ctx.clearRect(8 + cx, 8 + ry, 1, 1); ctx.clearRect(40 + cx, 8 + ry, 1, 1); }
        if (rktM && rktM.tex) rktM.tex.needsUpdate = true;
      });
    }
    rktM = buildFighterModel(f.ch, rktCv, rktCv, hasCustom ? !!f.customSlim : true, stage);
    stage.add(rktM.root);
    rktAnim = new Animator(rktM); rktAnim.bbR6 = true;
    rktTrack = toTrack(D.rktClip);

    // Ojos 3D unidos a la cabeza: si es skin custom con ojosCF usa ojosAttach; si es Rocket base usa bbsEyesAttach (con grp.visible = true!)
    rktProxy = { model: rktM, facePreset: hasCustom ? null : 'rocket', eyes3d: null, ojosCF: hasCustom ? f.ojosCF : null };
    if (hasCustom && f.ojosCF && typeof ojosAttach === 'function') {
      ojosAttach(rktProxy, f.ojosCF);
      if (rktProxy.eyes3d && rktProxy.eyes3d.grp) rktProxy.eyes3d.grp.visible = true;
    } else if (!hasCustom && typeof bbsEyesAttach === 'function') {
      bbsEyesAttach(rktProxy);
      if (rktProxy.eyes3d && rktProxy.eyes3d.grp) rktProxy.eyes3d.grp.visible = true;
    }

    // Actor 1: Chara (fade-in ARGB + Cuchillo BBS)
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
      fn(dt) {
        const a = f.action;
        if (!f.alive || !a || a.name !== 'rkAwaken') return false;
        const c = sampleArr(D.cam, a.t);
        if (!c) return false;

        if (blackoutOn) enforceBlackout();

        const dir = fwd(originYaw), perp = rightOf(originYaw);
        const yw = c[3] * Math.PI / 180, pt = c[4] * Math.PI / 180, cp = Math.cos(pt);
        _pos.copy(originPos).addScaledVector(perp, c[0]).addScaledVector(dir, c[2]); _pos.y += c[1];
        if (G.shake > 0) {
          const s = G.shake * .18;
          _pos.x += rand(-s, s); _pos.y += rand(-s, s); _pos.z += rand(-s, s);
          G.shake = Math.max(0, G.shake - dt * 2.4);
        }
        _look.copy(_pos).addScaledVector(dir, Math.cos(yw) * cp).addScaledVector(perp, Math.sin(yw) * cp); _look.y -= Math.sin(pt);
        camera.position.copy(_pos); camera.up.set(0, 1, 0); camera.lookAt(_look);
        camera.rotateZ(c[5] * Math.PI / 180 + CAMFX.roll);
        const fov = clamp(c[6] || 45, 18, 105);
        cam.fov = fov; camera.fov = fov; camera.updateProjectionMatrix();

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
        hideGlassCrack();
        document.body.classList.remove('cine');
        cam.yaw = originYaw; cam.pitch = .22;
      },
    };
  }

  let playedKnifeSfx = false, crackedGlass = false;
  startAction(f, {
    name: 'rkAwaken', bbClip: 'despertar_accion', bbStart: 0, dur: DUR,
    noControl: true, armor: true, speedMul: 0, eyes: false,
    tick(a, t, dt) {
      f.vel.x = f.vel.z = 0;
      if (D && t >= D.blackoutAt) setBlackout(true);
      // Tick 164 (8.20s): Chara lanza a Rocket contra la pantalla -> efecto de cristal roto
      if (!crackedGlass && t >= 164 / 20) {
        crackedGlass = true;
        showGlassCrack();
      }
      if (!D) return;
      // Modificador BBS: bbs:step_interpolation (Paso = 2 ticks = 0.10s / 10fps) SOLO en Rocket y Chara
      const ts = Math.floor(t * 20 / 2.0) * 2.0 / 20;

      if (rktAnim && rktTrack) {
        rktAnim.bbR6 = true;
        rktAnim.play(rktTrack, Math.min(ts, D.rktClip.length), dt, true);
      }
      // Ojos 3D unidos a la cabeza de Rocket animados con D.rktClip.eyes (clave real de bbs_a_clip.py)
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
                pm.scale.set(1, sy, 1);
              }
            }
          }
        }
      }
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
      hideGlassCrack();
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
