/* Despertar de Rocket: Cinemática completa importada de BBS (js/graficos/rocket_ulti_bbs.js → window.CF_ROCKET_ULTI_BBS)
   - Sin barras negras de cine (pantalla completa limpia, ocultando solo #hud)
   - En forma base eres Rocket normal; al despertar te conviertes en Chara (skin_chara.png + Cuchillo BBS)
   - Respeta skin personalizada en Actor 0 (NameMC/custom) o Rocket base + ojos 3D BBS animados (D.rktClip.eyes)
   - Shader limpio sin luz de sol en vacío negro + contorno rojo uniforme (addOutlineOffset) + aura roja pixelada en Chara
   - Interpolación escalonada (Paso = 2 ticks = 10fps) solo en Rocket y Chara
   - Tick 164 (8.20s): efecto procedural mejorado de cristal roto con filtro óptico detrás
   - Tick 194 (9.70s → 11.65s): Transición Undertale: aparece el Corazón dentro de Chara → todo pasa a blanco y negro →
     queda solo el Corazón rojo latiendo → la cámara retrocede suave al mundo real y te libera como Chara */
CF.mover('rocketDespertar', function (f) {
  try { javiActivateVoice(f, true); } catch (e) { }
  const D = window.CF_ROCKET_ULTI_BBS;
  const T_TRANS = 194 / 20;           // 9.70s (tick 194): empieza la transición Undertale
  const T_WORLD = T_TRANS + .82;      // 10.52s: reaparece el mundo real y la cámara retrocede
  const DUR = D ? T_WORLD + 1.15 : 2.8; // 11.67s total
  const local = !!f.isPlayer;
  f.vel.x = f.vel.z = 0; f.blocking = false;
  f.iframes = Math.max(f.iframes, DUR + .5);

  const originPos = f.pos.clone();
  const originYaw = f.yaw;
  const stage = new THREE.Group();
  stage.position.copy(originPos);
  stage.rotation.y = originYaw;
  scene.add(stage);

  // Ocultar HUD sin poner barras negras de cine (.cine)
  const hudEl = $('hud');
  const savedHudVis = hudEl ? hudEl.style.visibility : '';
  if (local && hudEl) hudEl.style.visibility = 'hidden';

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

  // Shader limpio sin luz de sol + contorno rojo uniforme (usando addOutlineOffset por normales, sin desfase!)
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
      if (orig.side === THREE.BackSide && !orig.map) { mesh.visible = false; continue; }
      const convOne = m => {
        if (!m || !m.map) return m;
        const key = m.map.uuid + ':' + (m.alphaTest || 0) + ':' + (m.side || 0);
        if (mapCache.has(key)) return mapCache.get(key);
        const bm = new THREE.MeshBasicMaterial({
          map: m.map, color: 0xffffff, transparent: true,
          alphaTest: m.alphaTest || 0.35, side: m.side, fog: false,
        });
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

  // --- Efecto procedural mejorado de cristal roto (tick 164 = 8.20s) ---
  let glassEl = null, glassRaf = 0;
  const showGlassCrack = () => {
    if (!local || glassEl) return;
    G.shake = Math.max(G.shake || 0, .85);
    CAMFX.ca = Math.max(CAMFX.ca || 0, .48);
    sfx('hit', f.pos, 1.0);
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        const ctx = new AC(), dur = .65, sr = ctx.sampleRate, buf = ctx.createBuffer(1, sr * dur, sr), ch = buf.getChannelData(0);
        for (let i = 0; i < ch.length; i++) {
          const t = i / sr;
          const ping = (Math.sin(t * 5400) * .3 + Math.sin(t * 8100) * .25 + Math.sin(t * 10800) * .2) * Math.exp(-t * 13);
          const crack = (Math.random() * 2 - 1) * Math.exp(-t * 22) * .85;
          const tinkle = (Math.sin(t * 6500 + 1) * .22 + Math.sin(t * 9200) * .18) * Math.exp(-Math.max(0, t - .07) * 8) * (t > .05 ? 1 : 0);
          ch[i] = Math.max(-1, Math.min(1, (ping + crack + tinkle) * .62));
        }
        const src = ctx.createBufferSource(); src.buffer = buf;
        const g = ctx.createGain(); g.gain.value = .72;
        src.connect(g); g.connect(ctx.destination); src.start();
        setTimeout(() => { try { ctx.close(); } catch (e) { } }, 800);
      }
    } catch (e) { }

    const wrap = document.createElement('div');
    wrap.id = 'cf-glass-crack';
    wrap.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9996;overflow:hidden;opacity:1;transition:opacity .35s ease;';

    const blur = document.createElement('div');
    blur.style.cssText = 'position:absolute;inset:0;backdrop-filter:blur(2.8px) contrast(1.24) brightness(1.06);-webkit-backdrop-filter:blur(2.8px) contrast(1.24) brightness(1.06);mask-image:radial-gradient(circle at 50% 48%,#000 0%,rgba(0,0,0,.82) 18%,rgba(0,0,0,.22) 48%,transparent 78%);-webkit-mask-image:radial-gradient(circle at 50% 48%,#000 0%,rgba(0,0,0,.82) 18%,rgba(0,0,0,.22) 48%,transparent 78%);';
    wrap.appendChild(blur);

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
    for (let i = 0; i < 28; i++) {
      const a = rnd() * Math.PI * 2, spd = 200 + rnd() * 560;
      shards.push({
        x: cx + (rnd() - .5) * 32, y: cy + (rnd() - .5) * 32,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 110,
        rot: rnd() * 6.28, vr: (rnd() - .5) * 16,
        sz: 6 + rnd() * 16, red: i % 5 === 0,
      });
    }

    const t0 = performance.now();
    const drawFrame = now => {
      if (!glassEl) return;
      const el = (now - t0) / 1000;
      ctx.clearRect(0, 0, W, H);
      const prog = el < .03 ? .25 : el < .065 ? .58 : 1.0;
      const limR = maxR * prog;

      if (el < .20) {
        const fk = 1 - el / .20;
        const gr = ctx.createRadialGradient(cx, cy, 2, cx, cy, W * .42);
        gr.addColorStop(0, `rgba(255,255,255,${(.9 * fk).toFixed(3)})`);
        gr.addColorStop(.32, `rgba(255,25,55,${(.32 * fk).toFixed(3)})`);
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      }

      // Facetas poligonales con brillo especular de cristal
      for (let ri = 0; ri < 2; ri++) {
        if (prog < (ri === 0 ? .24 : .55)) continue;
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
      strokeCracks(2, 2, 'rgba(0,0,0,0.82)', 1.4);
      strokeCracks(-1.4, 0, 'rgba(255,30,70,0.48)', .85);
      strokeCracks(1.4, 0, 'rgba(130,235,255,0.48)', .85);
      strokeCracks(0, 0, 'rgba(250,253,255,0.95)', 1.0);

      if (el < 1.25) {
        const aSh = Math.max(0, 1 - el / 1.2);
        for (const sh of shards) {
          const sx = sh.x + sh.vx * el, sy = sh.y + sh.vy * el + 460 * el * el;
          ctx.save(); ctx.translate(sx, sy); ctx.rotate(sh.rot + sh.vr * el);
          ctx.beginPath(); ctx.moveTo(0, -sh.sz * .65); ctx.lineTo(sh.sz * .72, sh.sz * .18); ctx.lineTo(-sh.sz * .42, sh.sz * .52); ctx.closePath();
          ctx.fillStyle = sh.red ? `rgba(255,35,70,${(.75 * aSh).toFixed(3)})` : `rgba(235,250,255,${(.85 * aSh).toFixed(3)})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(255,255,255,${(.92 * aSh).toFixed(3)})`; ctx.lineWidth = 1; ctx.stroke();
          ctx.restore();
        }
      }
      if (el < 1.8) glassRaf = requestAnimationFrame(drawFrame);
    };
    glassRaf = requestAnimationFrame(drawFrame);
  };
  const hideGlassCrack = () => {
    if (glassRaf) { cancelAnimationFrame(glassRaf); glassRaf = 0; }
    if (!glassEl) return;
    const el = glassEl; glassEl = null;
    el.style.opacity = '0';
    setTimeout(() => { try { el.remove(); } catch (e) { } }, 360);
  };

  // --- Transición Undertale en tick 194 (Corazón dentro de Chara -> Blanco y Negro -> Solo Corazón -> Vuelta al mundo) ---
  let utEl = null, utHeart = null, utBlack = null, utBeeped = 0;
  const gameCanvas = renderer && renderer.domElement;
  const savedCanvasFilter = gameCanvas ? gameCanvas.style.filter : '';
  const playUtBeep = (freq = 880, dur = .07) => {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC(), osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'square'; osc.frequency.value = freq;
      g.gain.setValueAtTime(.18, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + dur);
      osc.connect(g); g.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + dur);
      setTimeout(() => { try { ctx.close(); } catch (e) { } }, 220);
    } catch (e) { }
  };
  const ensureUtOverlay = () => {
    if (!local || utEl) return;
    utEl = document.createElement('div');
    utEl.id = 'cf-ut-trans';
    utEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden;';
    utBlack = document.createElement('div');
    utBlack.style.cssText = 'position:absolute;inset:0;background:#000;opacity:0;';
    utHeart = document.createElement('img');
    utHeart.src = 'assets/ui_undertale/alma_roja.png';
    utHeart.style.cssText = 'position:absolute;width:44px;height:44px;image-rendering:pixelated;transform:translate(-50%,-50%) scale(0);filter:drop-shadow(0 0 12px rgba(255,0,34,.95));';
    utEl.appendChild(utBlack);
    utEl.appendChild(utHeart);
    document.body.appendChild(utEl);
  };
  const clearUtOverlay = () => {
    if (gameCanvas) gameCanvas.style.filter = savedCanvasFilter;
    if (utEl) { try { utEl.remove(); } catch (e) { } utEl = null; utHeart = null; utBlack = null; }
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
    toVoidShader(rktM.root, rktVoidMats, false);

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

  // Aura roja pixelada 3D alrededor de Chara (30 cubitos + halo carmesí)
  const auraGeo = new THREE.BoxGeometry(1.0 * PX, 1.0 * PX, 1.0 * PX);
  const auraMat1 = new THREE.MeshBasicMaterial({ color: 0xff1133, transparent: true, opacity: .92, fog: false });
  const auraMat2 = new THREE.MeshBasicMaterial({ color: 0x7a0018, transparent: true, opacity: .88, fog: false });
  _disposables.push(auraGeo, auraMat1, auraMat2);
  const auraPix = [];
  for (let i = 0; i < 30; i++) {
    const pm = new THREE.Mesh(auraGeo, i % 3 ? auraMat1 : auraMat2);
    pm.visible = false;
    stage.add(pm);
    auraPix.push({ m: pm, ph: i / 30, ang: i * 2.39996, rad: .36 + (i % 5) * .11, spd: .75 + (i % 4) * .22 });
  }

  // Cámara exacta BBS + pullback suave al mundo real tras el tick 194
  const _pos = new V3(), _look = new V3(), _proj = new V3();
  let worldRestored = false;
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
          // Fase final (10.52s -> 11.67s): la cámara retrocede suave desde el pecho de Chara al ángulo normal del juego
          const k = clamp((t - T_WORLD) / (DUR - T_WORLD), 0, 1);
          const sm = k * k * (3 - 2 * k);
          const dir = fwd(originYaw);
          const pitch = .22, dG = cam.dist * Math.cos(pitch), hG = 1.65 + Math.sin(pitch) * cam.dist;
          const dNow = 1.35 + (dG - 1.35) * sm;
          const hNow = 1.35 + (hG - 1.35) * sm;
          _pos.set(originPos.x - dir.x * dNow, originPos.y + hNow, originPos.z - dir.z * dNow);
          _look.set(originPos.x, originPos.y + 1.35 + .3 * sm, originPos.z);
          camera.position.copy(_pos); camera.up.set(0, 1, 0); camera.lookAt(_look);
          const fov = 42 + (cam.fov - 42) * sm;
          camera.fov = fov; camera.updateProjectionMatrix();
        }

        // Transición Undertale (tick 194 -> fin): Corazón en el pecho de Chara -> Blanco y Negro -> Solo Corazón -> Mundo real
        if (t >= T_TRANS) {
          ensureUtOverlay();
          if (utEl && utHeart && utBlack) {
            if (t < T_WORLD) {
              // Proyectar el pecho de Chara a pantalla 2D para que el corazón nazca DENTRO de Chara
              let sx = 50, sy = 50;
              if (chrM && chrM.torso) {
                chrM.root.updateMatrixWorld(true);
                chrM.torso.getWorldPosition(_proj);
                _proj.y += .22;
                _proj.project(camera);
                sx = clamp((_proj.x * .5 + .5) * 100, 15, 85);
                sy = clamp((-_proj.y * .5 + .5) * 100, 15, 85);
              }
              const u = clamp((t - T_TRANS) / (T_WORLD - T_TRANS), 0, 1);
              // Blanco y negro progresivo estilo entrada a batalla de Undertale
              const bw = clamp(u / .55, 0, 1);
              if (gameCanvas) gameCanvas.style.filter = `grayscale(${(bw * 100).toFixed(0)}%) contrast(${(1 + bw * .65).toFixed(2)})`;
              // Cortina negra dejando SOLO el corazón rojo latiendo (parpadeo clásico de Undertale)
              const blk = clamp((u - .42) / .38, 0, 1);
              utBlack.style.opacity = blk.toFixed(3);
              const blink = u > .55 ? (Math.floor((t - T_TRANS) * 18) % 2 === 0 ? 1 : .25) : 1;
              const sc = u < .18 ? (u / .18) * 1.15 : 1.05 + .12 * Math.sin(t * 22);
              utHeart.style.left = sx.toFixed(2) + '%';
              utHeart.style.top = sy.toFixed(2) + '%';
              utHeart.style.opacity = blink.toFixed(2);
              utHeart.style.transform = `translate(-50%,-50%) scale(${sc.toFixed(3)})`;
              if (utBeeped === 0) { utBeeped = 1; playUtBeep(784, .06); }
              else if (utBeeped === 1 && u > .56) { utBeeped = 2; playUtBeep(988, .07); }
              else if (utBeeped === 2 && u > .74) { utBeeped = 3; playUtBeep(1175, .09); }
            } else {
              // Reaparece el mundo real y se desvanece el blanco/negro y el corazón hacia Chara
              const u = clamp((t - T_WORLD) / (DUR - T_WORLD), 0, 1);
              const fade = 1 - clamp(u / .45, 0, 1);
              if (gameCanvas) gameCanvas.style.filter = fade > .01 ? `grayscale(${(fade * 100).toFixed(0)}%) contrast(${(1 + fade * .5).toFixed(2)})` : savedCanvasFilter;
              utBlack.style.opacity = (fade * .92).toFixed(3);
              const hFade = 1 - clamp(u / .55, 0, 1);
              utHeart.style.left = '50%';
              utHeart.style.top = '50%';
              utHeart.style.opacity = hFade.toFixed(3);
              utHeart.style.transform = `translate(-50%,-50%) scale(${(.35 + .85 * hFade).toFixed(3)})`;
            }
          }
        }
        return true;
      },
      cleanup() {
        setBlackout(false);
        hideGlassCrack();
        clearUtOverlay();
        if (hudEl) hudEl.style.visibility = savedHudVis;
        cam.yaw = originYaw; cam.pitch = .22;
      },
    };
  }

  let playedKnifeSfx = false, crackedGlass = false;
  const _chrWp = new V3();
  startAction(f, {
    name: 'rkAwaken', bbClip: 'despertar_accion', bbStart: 0, dur: DUR,
    noControl: true, armor: true, speedMul: 0, eyes: false,
    tick(a, t, dt) {
      f.vel.x = f.vel.z = 0;
      if (D && t >= D.blackoutAt && t < T_WORLD) setBlackout(true);
      if (!crackedGlass && t >= 164 / 20) {
        crackedGlass = true;
        showGlassCrack();
      }
      if (t >= T_TRANS && glassEl) hideGlassCrack();

      // Al llegar a T_WORLD (10.52s): volvemos al mundo real ya transformados en Chara (skin_chara.png + Cuchillo BBS)!
      if (t >= T_WORLD && !worldRestored) {
        worldRestored = true;
        setBlackout(false);
        if (rktM) rktM.root.visible = false;
        if (chrM) chrM.root.visible = false;
        for (const p of auraPix) p.m.visible = false;
        f.cineHide = false;
        f._charaFace = true;
        f._charaKnife = true;
        if (f.model && f.model.root) f.model.root.visible = true;
        if (f.spear) { f.spear.visible = true; setSpear(f, true); }
        if (typeof updateCharaFx === 'function') updateCharaFx(f, f.model, dt, t);
      }
      if (!D || worldRestored) return;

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
                mt.opacity = chrAlpha * (.65 + .25 * Math.sin(t * 14));
              } else {
                mt.opacity = chrAlpha;
                if (mt.color) mt.color.setRGB(c[0], c[1], c[2]);
              }
            }
          }
        }
      }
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
        if (!playedKnifeSfx && t >= 186 / 20) {
          playedKnifeSfx = true;
          sfx('draw', f.pos, 1.0);
        }
      }
    },
    onEnd() {
      setBlackout(false);
      hideGlassCrack();
      clearUtOverlay();
      f.cineHide = false;
      f._charaFace = false;
      f._charaKnife = false;
      if (rktM) disposeModel(rktM, stage);
      if (chrM) disposeModel(chrM, stage);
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
