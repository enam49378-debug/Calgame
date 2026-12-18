/* Despertar de Rocket: Cinemática completa importada de BBS (js/graficos/rocket_ulti_bbs.js → window.CF_ROCKET_ULTI_BBS)
   - Respeta la skin actual del jugador en Actor 0 (NameMC/custom o Rocket base + ojos 3D BBS animados con D.rktClip.eyes)
   - Shader limpio sin luz de sol ni sombras azules en el vacío negro (MeshBasicMaterial fiel a Minecraft/BBS)
   - Contorno rojo carmesí + aura roja pixelada alrededor de Chara
   - Interpolación escalonada (bbs:step_interpolation, Paso = 2 ticks = 10fps) solo en Rocket y Chara
   - Efecto procedural en Canvas de cristal roto animado + filtro óptico detrás en el tick 164 (8.20s)
   - Cámara exacta BBS (js/game.js case 'bb') + 4 botones UI de Undertale con Relativismo */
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
  const savedBg = scene.background, savedFog = scene.fog;
  const savedHemi = HEMI.intensity, savedSun = sun.intensity;
  const blackCol = new THREE.Color(0x000000);
  const hiddenScene = new Set();
  let blackoutOn = false, voidMesh = null, savedSkyDom = true, savedWxSky = true;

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
        const vm = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide, fog: false });
        voidMesh = new THREE.Mesh(vg, vm);
        voidMesh.frustumCulled = false;
        stage.add(voidMesh);
      }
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
      if (voidMesh) voidMesh.visible = false;
    }
  };

  // Reemplaza el toon-shader solar de un modelo por MeshBasicMaterial limpio (0 sombras de sol en el vacío negro)
  // y opcionalmente agrega un contorno rojo carmesí alrededor de cada cubo (para Chara)
  const _disposables = [];
  const toVoidShader = (rootObj, matsOut, redOutline) => {
    const mapCache = new Map();
    const outlineMat = redOutline ? new THREE.MeshBasicMaterial({ color: 0xff1133, side: THREE.BackSide, transparent: true, opacity: 0, fog: false }) : null;
    if (outlineMat) { _disposables.push(outlineMat); matsOut.push(outlineMat); }
    const meshes = [];
    rootObj.traverse(o => { if (o.isMesh) meshes.push(o); });
    for (const mesh of meshes) {
      const orig = mesh.material;
      if (!orig) continue;
      // Ocultar el contorno negro original del toon shader
      if (orig.side === THREE.BackSide && !orig.map) { mesh.visible = false; continue; }
      const convOne = m => {
        if (!m || !m.map) return m;
        const key = m.map.uuid + ':' + (m.alphaTest || 0) + ':' + (m.side || 0);
        if (mapCache.has(key)) return mapCache.get(key);
        const bm = new THREE.MeshBasicMaterial({
          map: m.map,
          color: 0xffffff,
          transparent: true,
          alphaTest: m.alphaTest || 0.35,
          side: m.side,
          fog: false,
        });
        mapCache.set(key, bm);
        _disposables.push(bm);
        matsOut.push(bm);
        return bm;
      };
      mesh.material = Array.isArray(orig) ? orig.map(convOne) : convOne(orig);
      // Contorno rojo carmesí para Chara (solo en los bloques principales del cuerpo, no en planos 2D)
      if (outlineMat && mesh.geometry && mesh.geometry.type === 'BoxGeometry') {
        const ol = new THREE.Mesh(mesh.geometry, outlineMat);
        ol.scale.set(1.07, 1.05, 1.07);
        ol.frustumCulled = false;
        mesh.add(ol);
      }
    }
    return outlineMat;
  };

  // Efecto procedural en Canvas de cristal roto animado + filtro óptico detrás (tick 164 = 8.20s, solo cliente local)
  let glassEl = null, glassRaf = 0;
  const showGlassCrack = () => {
    if (!local || glassEl) return;
    G.shake = Math.max(G.shake || 0, .85);
    CAMFX.ca = Math.max(CAMFX.ca || 0, .48);
    sfx('hit', f.pos, 1.0);
    // Sonido sintético de cristal rompiéndose (WebAudio)
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        const ctx = new AC(), dur = .65, sr = ctx.sampleRate, buf = ctx.createBuffer(1, sr * dur, sr), ch = buf.getChannelData(0);
        for (let i = 0; i < ch.length; i++) {
          const t = i / sr;
          const ping = (Math.sin(t * 5200) * .3 + Math.sin(t * 7850) * .25 + Math.sin(t * 10400) * .2) * Math.exp(-t * 13);
          const crack = (Math.random() * 2 - 1) * Math.exp(-t * 22) * .8;
          const tinkle = (Math.sin(t * 6400 + 1) * .22 + Math.sin(t * 8900) * .18) * Math.exp(-Math.max(0, t - .07) * 8) * (t > .05 ? 1 : 0);
          ch[i] = Math.max(-1, Math.min(1, (ping + crack + tinkle) * .6));
        }
        const src = ctx.createBufferSource(); src.buffer = buf;
        const g = ctx.createGain(); g.gain.value = .72;
        src.connect(g); g.connect(ctx.destination); src.start();
        setTimeout(() => { try { ctx.close(); } catch (e) { } }, 800);
      }
    } catch (e) { }

    const wrap = document.createElement('div');
    wrap.id = 'cf-glass-crack';
    wrap.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9998;overflow:hidden;opacity:1;transition:opacity .45s ease;';

    // 1) Filtro óptico detrás del cristal (refracción/desenfoque radial)
    const blur = document.createElement('div');
    blur.style.cssText = 'position:absolute;inset:0;backdrop-filter:blur(2.4px) contrast(1.2) saturate(1.15);-webkit-backdrop-filter:blur(2.4px) contrast(1.2) saturate(1.15);mask-image:radial-gradient(circle at 50% 48%,#000 0%,rgba(0,0,0,.78) 20%,rgba(0,0,0,.22) 52%,transparent 82%);-webkit-mask-image:radial-gradient(circle at 50% 48%,#000 0%,rgba(0,0,0,.78) 20%,rgba(0,0,0,.22) 52%,transparent 82%);';
    wrap.appendChild(blur);

    // 2) Canvas procedural animado (expansión de grietas tipo flipbook + esquirlas con gravedad + brillo prismático)
    const cv = document.createElement('canvas');
    cv.width = Math.min(1280, window.innerWidth || 1280);
    cv.height = Math.min(720, window.innerHeight || 720);
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;';
    wrap.appendChild(cv);
    document.body.appendChild(wrap);
    glassEl = wrap;

    const ctx = cv.getContext('2d'), W = cv.width, H = cv.height, cx = W * .5, cy = H * .48;
    const maxR = Math.hypot(W, H) * .62;
    // Semilla fija para grietas orgánicas con aspecto anime/juego (no foto IA)
    let seed = 1642026;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

    // 13 rayos principales quebrados + anillos concéntricos + facetas poligonales
    const rays = [];
    const N_RAYS = 13;
    for (let i = 0; i < N_RAYS; i++) {
      let ang = (i / N_RAYS) * Math.PI * 2 + (rnd() - .5) * .28;
      const pts = [{ x: cx, y: cy, r: 0 }];
      let r = 0;
      for (let s = 0; s < 7; s++) {
        r += (s === 0 ? 22 : 45 + s * 28) * (.75 + rnd() * .5);
        ang += (rnd() - .5) * .18;
        pts.push({ x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r, r });
      }
      rays.push({ pts, w: 1.8 + rnd() * 1.4 });
    }
    const rings = [0.11, 0.24, 0.42].map(fR => rays.map(ry => {
      const target = maxR * fR * (.82 + rnd() * .36);
      let best = ry.pts[1];
      for (const p of ry.pts) if (Math.abs(p.r - target) < Math.abs(best.r - target)) best = p;
      return best;
    }));
    const shards = [];
    for (let i = 0; i < 24; i++) {
      const a = rnd() * Math.PI * 2, spd = 180 + rnd() * 520;
      shards.push({
        x: cx + (rnd() - .5) * 40, y: cy + (rnd() - .5) * 40,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 90,
        rot: rnd() * 6.28, vr: (rnd() - .5) * 14,
        sz: 6 + rnd() * 16, red: i % 5 === 0,
      });
    }

    const t0 = performance.now();
    const drawFrame = now => {
      if (!glassEl) return;
      const el = (now - t0) / 1000;
      ctx.clearRect(0, 0, W, H);
      // Expansión tipo flipbook en 3 pasos rápidos (0 -> 0.12s)
      const prog = el < .035 ? .28 : el < .075 ? .62 : 1.0;
      const limR = maxR * prog;

      // Destello inicial de impacto
      if (el < .22) {
        const fk = 1 - el / .22;
        const gr = ctx.createRadialGradient(cx, cy, 2, cx, cy, W * .45);
        gr.addColorStop(0, `rgba(255,255,255,${(.85 * fk).toFixed(3)})`);
        gr.addColorStop(.35, `rgba(255,30,60,${(.35 * fk).toFixed(3)})`);
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      }

      // Facetas translúcidas refractadas alrededor del impacto
      ctx.save();
      for (let i = 0; i < N_RAYS; i++) {
        const a = rings[0][i], b = rings[0][(i + 1) % N_RAYS];
        if (a.r > limR) continue;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.closePath();
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.09)' : i % 3 === 1 ? 'rgba(180,235,255,0.07)' : 'rgba(255,40,80,0.05)';
        ctx.fill();
      }
      ctx.restore();

      // Dibujar grietas (sombra oscura + brillo blanco/cian + toque cromático rojo)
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
          if (prog < (ri === 0 ? .25 : ri === 1 ? .55 : .95)) continue;
          ctx.lineWidth = (1.6 - ri * .35) * lwMul;
          const rg = rings[ri];
          ctx.beginPath(); ctx.moveTo(rg[0].x + ox, rg[0].y + oy);
          for (let i = 1; i <= rg.length; i++) { const p = rg[i % rg.length]; ctx.lineTo(p.x + ox, p.y + oy); }
          ctx.stroke();
        }
      };
      strokeCracks(2, 2, 'rgba(0,0,0,0.75)', 1.35);
      strokeCracks(-1.5, 0, 'rgba(255,35,75,0.45)', 0.9);
      strokeCracks(1.5, 0, 'rgba(140,235,255,0.45)', 0.9);
      strokeCracks(0, 0, 'rgba(245,252,255,0.92)', 1.0);

      // Esquirlas volando con gravedad
      if (el < 1.2) {
        const aSh = Math.max(0, 1 - el / 1.15);
        for (const sh of shards) {
          const sx = sh.x + sh.vx * el, sy = sh.y + sh.vy * el + 420 * el * el;
          ctx.save(); ctx.translate(sx, sy); ctx.rotate(sh.rot + sh.vr * el);
          ctx.beginPath(); ctx.moveTo(0, -sh.sz * .6); ctx.lineTo(sh.sz * .7, sh.sz * .2); ctx.lineTo(-sh.sz * .4, sh.sz * .5); ctx.closePath();
          ctx.fillStyle = sh.red ? `rgba(255,40,75,${(.7 * aSh).toFixed(3)})` : `rgba(230,248,255,${(.82 * aSh).toFixed(3)})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(255,255,255,${(.9 * aSh).toFixed(3)})`; ctx.lineWidth = 1; ctx.stroke();
          ctx.restore();
        }
      }
      if (el < 2.4) glassRaf = requestAnimationFrame(drawFrame);
    };
    glassRaf = requestAnimationFrame(drawFrame);
  };
  const hideGlassCrack = () => {
    if (glassRaf) { cancelAnimationFrame(glassRaf); glassRaf = 0; }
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
  const rktVoidMats = [], chrVoidMats = [];
  let chrOutlineMat = null;

  if (D) {
    f.cineHide = true;
    const hasCustom = !!f.customSkin;
    // Actor 0: respeta la skin actual del jugador (NameMC/custom) o Rocket base con ojos 3D BBS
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

    rktProxy = { model: rktM, facePreset: hasCustom ? null : 'rocket', eyes3d: null, ojosCF: hasCustom ? f.ojosCF : null };
    if (hasCustom && f.ojosCF && typeof ojosAttach === 'function') {
      ojosAttach(rktProxy, f.ojosCF);
      if (rktProxy.eyes3d && rktProxy.eyes3d.grp) rktProxy.eyes3d.grp.visible = true;
    } else if (!hasCustom && typeof bbsEyesAttach === 'function') {
      bbsEyesAttach(rktProxy);
      if (rktProxy.eyes3d && rktProxy.eyes3d.grp) rktProxy.eyes3d.grp.visible = true;
    }
    // Aplicar shader limpio sin luz de sol a Rocket (y a sus ojos 3D)
    toVoidShader(rktM.root, rktVoidMats, false);

    // Actor 1: Chara (shader limpio sin luz de sol + contorno rojo carmesí + fade-in ARGB + Cuchillo BBS)
    const chrCv = makeActorCanvas('personajes/rocket/skin_chara.png', '#2e7d32', () => {
      if (chrM && chrM.tex) chrM.tex.needsUpdate = true;
    });
    chrM = buildFighterModel(f.ch, chrCv, chrCv, true, stage);
    stage.add(chrM.root);
    chrAnim = new Animator(chrM); chrAnim.bbR6 = true;
    chrTrack = toTrack(D.chrClip);
    chrOutlineMat = toVoidShader(chrM.root, chrVoidMats, true);
    chrVoidMats.forEach(m => { m.opacity = 0; });

    chrKnife = buildKnife(1.0);
    toVoidShader(chrKnife, chrVoidMats, false);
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

  // Aura roja pixelada 3D flotando alrededor de Chara dentro de stage (visible en el vacío negro!)
  const auraGeo = new THREE.BoxGeometry(1.1 * PX, 1.1 * PX, 1.1 * PX);
  const auraMat1 = new THREE.MeshBasicMaterial({ color: 0xff1133, transparent: true, opacity: .9, fog: false });
  const auraMat2 = new THREE.MeshBasicMaterial({ color: 0x6b0014, transparent: true, opacity: .85, fog: false });
  _disposables.push(auraGeo, auraMat1, auraMat2);
  const auraPix = [];
  for (let i = 0; i < 22; i++) {
    const pm = new THREE.Mesh(auraGeo, i % 3 ? auraMat1 : auraMat2);
    pm.visible = false;
    stage.add(pm);
    auraPix.push({ m: pm, ph: i / 22, ang: (i * 2.39996), rad: .42 + (i % 4) * .12, spd: .65 + (i % 3) * .22 });
  }

  let playedKnifeSfx = false, crackedGlass = false;
  const _chrWp = new V3();
  startAction(f, {
    name: 'rkAwaken', bbClip: 'despertar_accion', bbStart: 0, dur: DUR,
    noControl: true, armor: true, speedMul: 0, eyes: false,
    tick(a, t, dt) {
      f.vel.x = f.vel.z = 0;
      if (D && t >= D.blackoutAt) setBlackout(true);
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
      // Ojos 3D unidos a la cabeza de Rocket animados con D.rktClip.eyes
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
                mt.opacity = chrAlpha * (.55 + .25 * Math.sin(t * 14));
              } else {
                mt.opacity = chrAlpha;
                if (mt.color) mt.color.setRGB(c[0], c[1], c[2]);
              }
            }
          }
        }
      }
      // Actualizar aura roja pixelada subiendo alrededor de Chara
      if (chrM && chrM.torso) {
        const showAura = chrM.root.visible && chrAlpha > .15;
        if (showAura) {
          chrM.root.updateMatrixWorld(true);
          chrM.torso.getWorldPosition(_chrWp);
          stage.worldToLocal(_chrWp);
        }
        for (const p of auraPix) {
          p.m.visible = showAura;
          if (!showAura) continue;
          const cyc = (t * p.spd + p.ph) % 1;
          const a0 = p.ang + t * 1.4;
          p.m.position.set(
            _chrWp.x + Math.cos(a0) * p.rad,
            _chrWp.y - .55 + cyc * 1.65,
            _chrWp.z + Math.sin(a0) * p.rad
          );
          const sc = (1 - Math.abs(cyc - .5) * 1.6) * chrAlpha;
          p.m.scale.setScalar(Math.max(.1, sc));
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
