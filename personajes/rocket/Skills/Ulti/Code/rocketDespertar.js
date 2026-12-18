/* Despertar de Rocket: Cinemática completa importada de BBS (js/graficos/rocket_ulti_bbs.js → window.CF_ROCKET_ULTI_BBS)
   - Sin barras negras de cine (pantalla completa limpia, ocultando solo #hud)
   - Forma base = Rocket normal; al despertar = Chara (skin_chara.png + Cuchillo BBS)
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
  const DUR = D ? T_WORLD + 1.08 : 2.8; // 11.56s total
  const T_MUS = Math.max(.5, DUR - 6.5); // 5.06s: arranca la intro de ulti.mp3 para que el drop (6.5s) caiga EXACTO al liberar a Chara (11.56s)
  const local = !!f.isPlayer;
  f.vel.x = f.vel.z = 0; f.blocking = false;
  f.iframes = Math.max(f.iframes, DUR + .5);

  const originPos = f.pos.clone();
  const originYaw = f.yaw;
  const stage = new THREE.Group();
  stage.position.copy(originPos);
  stage.rotation.y = originYaw;
  scene.add(stage);

  // Silencio total del resto del juego (ambiente, emotes, música, voces, otros SFX) durante la cinemática (solo cliente local)
  const SFX_BASE = 'personajes/rocket/Skills/Ulti/Sound/';
  const SFX_PRELOAD_LIST = [
    '01_apagon_vacio_subbass.mp3', '03_caida_rocket_viento.mp3', '04_caida_rocket_golpe.mp3',
    '04b_rocket_quejido_caida.mp3', '05_aparicion_chara_aura.mp3', '06_chara_pasos_lentos.mp3',
    '07_tela_movimiento_rapido.mp3', '07b_tela_roce_suave.mp3', '08_agarre_cuello_impacto.mp3',
    '09_rocket_ahorcado_lucha.mp3', '12_botones_undertale_caen_glitcheo.mp3', '13_botones_caen_impacto_pesado.mp3',
    '14_lanzamiento_tela_whoosh.mp3', '14b_rocket_grito_lanzado.mp3', '15_cristal_roto_impacto.mp3',
    '16_cuchillo_desenvaine_brillo.mp3', '17_corazon_alma_latido_undertale.mp3', '18_transicion_mundo_real_boom.mp3',
    '19_chara_risa_suave_aparicion.mp3', '20_chara_risa_burlona_agarre.mp3', '21_chara_risa_psicopata_cuchillo.mp3',
    'ut_slash_hit.mp3', 'ut_battle_start.mp3', 'ut_impact_break.mp3', 'ut_glitch_hit.mp3',
    'ut_save_chime.mp3', 'ut_void_choir.mp3', 'ut_menu_blip.mp3', 'ut_ui_pop.mp3', 'ut_tension_ring.mp3',
  ];
  const sfxPool = Object.create(null);
  const cineAudios = [];
  let savedAudio = null, audioMuted = false, voidDrone = null, tensionDrone = null;
  if (local) {
    for (const fn of SFX_PRELOAD_LIST) {
      try {
        const pa = new Audio(SFX_BASE + fn);
        pa.preload = 'auto';
        pa.load();
        sfxPool[fn] = pa;
      } catch (e) { }
    }
  }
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
    voidDrone = null;
    tensionDrone = null;
  };
  const playCineSfx = (file, vol = .95) => {
    if (!local) return null;
    try {
      const gen = (savedAudio ? savedAudio.general : (typeof AUDIO_LEVELS === 'object' ? AUDIO_LEVELS.general : 100)) / 100;
      const gmv = (savedAudio ? savedAudio.game : (typeof AUDIO_LEVELS === 'object' ? AUDIO_LEVELS.game : 100)) / 100;
      const a = sfxPool[file] || new Audio(SFX_BASE + file);
      try { a.currentTime = 0; } catch (e) { }
      a.volume = clamp(vol * gen * Math.max(.65, gmv), 0, 1);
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
        voidMat = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide, transparent: true, opacity: 1, fog: false });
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

  // Shader limpio sin luz de sol + contorno rojo uniforme (addOutlineOffset por normales)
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

  // --- Efecto procedural de cristal roto en tick 164 (8.20s) ---
  let glassEl = null, glassRaf = 0;
  const showGlassCrack = () => {
    if (!local || glassEl) return;
    G.shake = Math.max(G.shake || 0, .85);
    CAMFX.ca = Math.max(CAMFX.ca || 0, .48);
    playCineSfx('15_cristal_roto_impacto.mp3', .98);
    playCineSfx('ut_impact_break.mp3', .82);

    const wrap = document.createElement('div');
    wrap.id = 'cf-glass-crack';
    wrap.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9996;overflow:hidden;opacity:1;transition:opacity .32s ease;';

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
      if (el < 1.7) glassRaf = requestAnimationFrame(drawFrame);
    };
    glassRaf = requestAnimationFrame(drawFrame);
  };
  const hideGlassCrack = () => {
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

  // Aura roja pixelada 3D alrededor de Chara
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

  // Cámara exacta BBS + pullback 3D suave desde el Corazón al mundo real
  const _pos = new V3(), _look = new V3(), _heartStart = new V3(), _heartEnd = new V3(0, 1.25, 0);
  let worldRestored = false, camStartPos = null, camStartLook = null;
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
          const sm = k * k * (3 - 2 * k);
          const dir = fwd(originYaw);
          const pitch = .22, dG = cam.dist * Math.cos(pitch), hG = 1.65 + Math.sin(pitch) * cam.dist;
          const endPos = new V3(originPos.x - dir.x * dG, originPos.y + hG, originPos.z - dir.z * dG);
          const endLook = new V3(originPos.x, originPos.y + 1.65, originPos.z);
          if (camStartPos && camStartLook) {
            _pos.lerpVectors(camStartPos, endPos, sm);
            _look.lerpVectors(camStartLook, endLook, sm);
          } else {
            _pos.copy(endPos); _look.copy(endLook);
          }
          camera.position.copy(_pos); camera.up.set(0, 1, 0); camera.lookAt(_look);
          const fov = (cam.fov || 55) + (60 - (cam.fov || 55)) * sm;
          camera.fov = fov; camera.updateProjectionMatrix();
        }
        return true;
      },
      cleanup() {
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
    name: 'rkAwaken', bbClip: 'despertar_accion', bbStart: 0, dur: DUR,
    noControl: true, armor: true, speedMul: 0, eyes: false,
    tick(a, t, dt) {
      f.vel.x = f.vel.z = 0;

      // 11 sonidos personalizados de ElevenLabs sincronizados a los ticks exactos de la cinemática BBS
      // Música de Chara: retenida al inicio para no tapar el foley; entra en T_MUS (5.06s) y el drop (6.5s) cae EXACTO al soltar al personaje (11.56s)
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
            try { ULT_MUS.track.el.currentTime = 0; ULT_MUS.track.el.play().catch(() => { }); } catch (e) { }
          }
        }
      }

      if (!sfxFlags.void && t >= 8 / 20) {
        sfxFlags.void = true;
        playCineSfx('01_apagon_vacio_subbass.mp3', .95);
        voidDrone = playCineSfx('ut_void_choir.mp3', .56);
      }
      fireSfx('fallWind', t, 20 / 20, '03_caida_rocket_viento.mp3', .85);
      if (!sfxFlags.fallHit && t >= 25 / 20) {
        sfxFlags.fallHit = true;
        playCineSfx('04_caida_rocket_golpe.mp3', .90);
        playCineSfx('04b_rocket_quejido_caida.mp3', .88);
      }
      if (!sfxFlags.chara && t >= 47 / 20) {
        sfxFlags.chara = true;
        playCineSfx('05_aparicion_chara_aura.mp3', .88);
        playCineSfx('ut_glitch_hit.mp3', .68);
        playCineSfx('19_chara_risa_suave_aparicion.mp3', .78);
      }
      if (!sfxFlags.steps && t >= 73 / 20) {
        sfxFlags.steps = true;
        playCineSfx('06_chara_pasos_lentos.mp3', .88);
        playCineSfx('07b_tela_roce_suave.mp3', .72);
      }
      fireSfx('clothGrab', t, 99 / 20, '07_tela_movimiento_rapido.mp3', .88);
      if (!sfxFlags.neck && t >= 104 / 20) {
        sfxFlags.neck = true;
        playCineSfx('08_agarre_cuello_impacto.mp3', .98);
        tensionDrone = playCineSfx('ut_tension_ring.mp3', .42);
      }
      fireSfx('choke', t, 111 / 20, '09_rocket_ahorcado_lucha.mp3', .94);
      fireSfx('charaMock', t, 122 / 20, '20_chara_risa_burlona_agarre.mp3', .84);
      if (!sfxFlags.uiShow && t >= 126 / 20) {
        sfxFlags.uiShow = true;
        playCineSfx('ut_ui_pop.mp3', .88);
        playCineSfx('ut_save_chime.mp3', .62);
      }
      fireSfx('uiB1', t, 127 / 20, 'ut_menu_blip.mp3', .85);
      fireSfx('uiB2', t, 129 / 20, 'ut_menu_blip.mp3', .85);
      fireSfx('uiB3', t, 131 / 20, 'ut_menu_blip.mp3', .85);
      if (!sfxFlags.throw && t >= 152 / 20) {
        sfxFlags.throw = true;
        playCineSfx('14_lanzamiento_tela_whoosh.mp3', .92);
        playCineSfx('14b_rocket_grito_lanzado.mp3', .90);
      }
      if (!sfxFlags.uiDrop && t >= 173 / 20) {
        sfxFlags.uiDrop = true;
        playCineSfx('12_botones_undertale_caen_glitcheo.mp3', .95);
        playCineSfx('13_botones_caen_impacto_pesado.mp3', .68);
        playCineSfx('ut_impact_break.mp3', .55);
      }
      if (!sfxFlags.knife && t >= 183 / 20) {
        sfxFlags.knife = true;
        playCineSfx('ut_slash_hit.mp3', .95);
        playCineSfx('16_cuchillo_desenvaine_brillo.mp3', .76);
        playCineSfx('ut_save_chime.mp3', .68);
        playCineSfx('21_chara_risa_psicopata_cuchillo.mp3', .84);
      }
      if (!sfxFlags.heart && t >= T_TRANS) {
        sfxFlags.heart = true;
        if (voidDrone) { try { voidDrone.pause(); } catch (e) { } voidDrone = null; }
        if (tensionDrone) { try { tensionDrone.pause(); } catch (e) { } tensionDrone = null; }
        playCineSfx('ut_battle_start.mp3', 1.0);
        playCineSfx('17_corazon_alma_latido_undertale.mp3', .72);
      }
      fireSfx('worldBoom', t, T_WORLD, '18_transicion_mundo_real_boom.mp3', .94);

      if (D && t >= D.blackoutAt && t < T_WORLD) setBlackout(true);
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
        }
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
          f.cineHide = false;
          f._charaFace = true;
          f._charaKnife = true;
          if (f.model && f.model.root) f.model.root.visible = true;
          if (f.spear) { f.spear.visible = true; setSpear(f, true); }
          if (typeof updateCharaFx === 'function') updateCharaFx(f, f.model, dt, t);
          ringAt(chestOf(f), '#ff1133', 4.5, .5, 'face');
          burst(chestOf(f), 26, '#ff1133', 8, .14, .5, 0);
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
        }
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
      }
    },
    onEnd() {
      setBlackout(false);
      hideGlassCrack();
      stopCineAudios();
      muteGameAudio(false);
      f.cineHide = false;
      f._charaFace = false;
      f._charaKnife = false;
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
