// ============================================================================
// js/ui/pantalla_inicio.js
// Escena 3D de la pantalla de inicio (portada):
// - Muestra tu último peleador en la Plaza del Cristal Aurora (2 ángulos)
// - Música rotativa de portada + ambiente de brisa
// - Animación de salida estilo anime al tocar JUGAR (giro, "!", caída de cámara)
// - Eventos del cielo (Sekza volando con gaviotas y caída de torre)
// ============================================================================
window.CF_UI = window.CF_UI || {};

CF_UI.crearPantallaInicio = function (dep) {
  const {
    THREE, V3, PX, $, G, WX, GFX, CITY, BEACH, CHARS, WEAPONS, JOINTS, JDEF,
    AUDIO_CFG, MUS, LOADER, IS_TEST_ARENA, Animator,
    scene, camera, renderer,
    rand, clamp, angLerp, wrapA, fwd, rightOf,
    charSkin, copyCanvas, buildModel, buildFighterModel, disposeModel,
    setupFace, updateFace, setSpear, enFunda, addWings, updateWings,
    updateCityWeather, initAudio, gfxSet, showSelect, menuVoice,
    sfx, emit, burst, ringAt, sphereFlash, impactStar,
    makeMusicTrack, musFile, releaseHtmlAudio, sndUrl,
    trackHtmlAudio, playTrackedAudio, fadeAudioTrack, playHtmlEffect, charSoundRel,
    tmWire,
  } = dep;

  const TITLE = { on: false, t: 0, idx: 0, fig: null, lt: null, prev: null, base: null, baseIdx: -1, mus: null, amb: [], gullT: 4, wreck: null };
  const TITLE_LP = new V3(0, 6.6, 0); // el Cristal Aurora: el personaje lo mira y de ahí salen los rayos de luz
  const TITLE_SONGS = ['musica/calfight_arcade.mp3', 'musica/calfight_nocturno.mp3', 'musica/green_room.mp3', 'musica/calfight_intro.mp3'];

  function titleSong(i) {
    TITLE.si = ((i % TITLE_SONGS.length) + TITLE_SONGS.length) % TITLE_SONGS.length;
    if (TITLE.mus) releaseHtmlAudio(TITLE.mus);
    const tr = TITLE.mus = makeMusicTrack(musFile('intro' + (TITLE.si ? TITLE.si + 1 : ''), TITLE_SONGS[TITLE.si]), 'intro', false);
    tr.el.addEventListener('ended', () => { if (TITLE.mus === tr && TITLE.on) titleSong(TITLE.si + 1); }, { once: true });
  }

  function titleAudio(on) {
    if (on) {
      let startSong = 0;
      try {
        startSong = (parseInt(localStorage.getItem('bsb_title_song') || '-1') + 1) % TITLE_SONGS.length;
        localStorage.setItem('bsb_title_song', String(startSong));
      } catch (e) { }
      titleSong(startSong);
      for (const [name, volume] of [['breeze', .16]]) {
        const el = new Audio(sndUrl(name)); el.loop = true;
        const record = trackHtmlAudio(el, 0, 'ambient', 'title');
        record.meta = volume * (AUDIO_CFG.amb[name]?.vol ?? 1); // sube junto con la música (titleUpdate)
        TITLE.amb.push(record); playTrackedAudio(record, true);
      }
      return;
    }
    const tracks = [TITLE.mus, ...TITLE.amb].filter(Boolean);
    TITLE.mus = null; TITLE.amb = [];
    for (const record of tracks) record.scene = '';
    let frames = 0;
    const fade = setInterval(() => {
      for (const record of tracks) fadeAudioTrack(record, 0, .05, .2, .13);
      if (++frames >= 12) { clearInterval(fade); for (const record of tracks) releaseHtmlAudio(record); }
    }, 50);
  }

  function titleStart(force) {
    if (IS_TEST_ARENA || TITLE.on || (!force && /[#?](sala|room|j=|join)|notitle/i.test(location.hash + location.search))) return;
    if (!CHARS[G.charId]) G.charId = 'javi';
    let idx = 0;
    try { idx = (parseInt(localStorage.getItem('bsb_title_idx') || '-1') + 1) % 2; localStorage.setItem('bsb_title_idx', String(idx)); } catch (e) { }
    TITLE.idx = idx; TITLE.on = true; TITLE.t = 0; TITLE.lt = null; TITLE.nextSek = 7; TITLE.nextCm = 6; TITLE.boomShake = 0; G.state = 'title';
    $('menu').classList.add('hidden'); $('title').classList.remove('hidden', 'leaving');
    renderer.setSize(innerWidth, innerHeight);
    if (dep.composer) {
      dep.composer.setPixelRatio && dep.composer.setPixelRatio(renderer.getPixelRatio());
      dep.composer.setSize(GFX.post ? innerWidth : 16, GFX.post ? innerHeight : 16);
    }
    $('tchar').textContent = CHARS[G.charId].name.toUpperCase() + ' · ' + CHARS[G.charId].title.toUpperCase();
    TITLE.prev = { hour: WX.hour, cycle: WX.cycle, mode: WX.mode };
    if (dep.bloomPass) { TITLE.bloom = dep.bloomPass.enabled; dep.bloomPass.enabled = false; } // sin bloom en el inicio
    WX.mode = 'clear'; WX.hour = 20.6; WX.cycle = false; updateCityWeather(0, true); // noche despejada: el Cristal Aurora ilumina la plaza
    TITLE.graded = false; titleBuild(); titleAudio(true); titleGrade(true);
    const fl = $('tfall'); fl.className = 'black'; void fl.offsetWidth; setTimeout(() => { fl.className = 'fade'; }, 150);
  }

  function titleGrade(on) {
    const beta = !!(window.CF_BETA && window.CF_BETA.on), g = $('tgrade');
    if (on && beta) {
      renderer.domElement.style.filter = 'saturate(1.22) contrast(1.08) brightness(.97)';
      if (!TITLE.rim) {
        TITLE.rim = new THREE.PointLight(0x6fdcff, 1.7, 30, 1.6);
        TITLE.fill = new THREE.PointLight(0x8ea4ff, .7, 16, 1.8);
        TITLE.top = new THREE.PointLight(0xbfe9ff, .45, 18, 1.9);
      }
      scene.add(TITLE.rim, TITLE.fill, TITLE.top);
      if (!g) { const d = document.createElement('div'); d.id = 'tgrade'; $('title').insertBefore(d, $('title').firstChild); }
      else g.style.display = 'block';
    } else {
      renderer.domElement.style.filter = '';
      if (TITLE.rim) scene.remove(TITLE.rim, TITLE.fill, TITLE.top);
      if (g) g.style.display = 'none';
    }
  }

  function titleBuild() {
    if (TITLE.fig) { scene.remove(TITLE.fig.model.root); disposeModel(TITLE.fig.model); TITLE.fig = null; }
    const id = G.charId, ch = CHARS[id], skin = G.customSkin || charSkin(id), faceC = copyCanvas(skin);
    const model = buildFighterModel(ch, faceC, !!G.customSkin, G.customSkin ? G.customSlim : !!ch.slim, scene, G.skinModelo ? { skinModelo: G.skinModelo } : null);
    model.root.traverse(o => { if (o.isMesh) o.receiveShadow = false; });
    const fig = { model, anim: new Animator(model), ch, alive: true, hp: 1, maxHp: 1, blinkT: rand(1, 3) };
    fig.anim.bbR6 = true;
    if (!model.jlRig) setupFace(fig, faceC, !G.customSkin);
    if (WEAPONS[ch.weapon]) { fig.spear = WEAPONS[ch.weapon](); model.mats.push(fig.spear.material); setSpear(fig, false); }
    if (WEAPONS[ch.weapon2]) { fig.arma2 = WEAPONS[ch.weapon2](); model.mats.push(fig.arma2.material); enFunda(model, fig.arma2); }
    TITLE.fig = fig;
    for (const j of JOINTS) fig.anim.x[j] = JDEF[j] || 0;
    TITLE.baseIdx = -1;
  }

  function titleFinish() {
    if (!TITLE.on) return;
    TITLE.on = false; titleGrade(false);
    if (dep.bloomPass && TITLE.bloom != null) dep.bloomPass.enabled = TITLE.bloom;
    WX.mode = TITLE.prev.mode; WX.hour = TITLE.prev.hour; WX.cycle = TITLE.prev.cycle; updateCityWeather(0, true);
    if (TITLE.fig) { scene.remove(TITLE.fig.model.root); disposeModel(TITLE.fig.model); TITLE.fig = null; }
    if (TITLE.bang) { scene.remove(TITLE.bang); TITLE.bang = null; }
    $('tspeed').style.opacity = 0;
    dep.titleSekzaEnd(); dep.cameoEnd(); dep.finishTitleRepair();
    titleAudio(false);
    $('title').classList.add('hidden'); G.state = 'menu'; initAudio();
    camera.fov = 70; camera.up.set(0, 1, 0); camera.rotation.z = 0; camera.updateProjectionMatrix();
    gfxSet(GFX.level, GFX.auto, false);
    const enter = () => {
      $('menu').classList.remove('hidden'); showSelect(G.charId);
      const mn = $('menu'); mn.classList.add('menufall');
      const fl = $('tfall'); fl.className = 'black'; void fl.offsetWidth; fl.className = 'fade';
      setTimeout(() => { fl.className = ''; }, 3200);
      setTimeout(() => { if (G.state === 'menu') menuVoice(G.charId); }, 1500);
      setTimeout(() => mn.classList.remove('menufall'), 3800);
    };
    if (window.CF_CARGA) CF_CARGA.run(enter); else enter();
  }

  function titleLeave() {
    if (!TITLE.on || TITLE.lt != null) return;
    TITLE.lt = 0; $('title').classList.add('leaving'); initAudio();
  }

  function sekzaTarget(cp) {
    camera.updateMatrixWorld();
    let best = null, bestScore = -Infinity;
    for (const b of CITY.skyline) {
      if (b.h < 11) continue;
      const dx = cp.x - b.x, dz = cp.z - b.z;
      const p = new V3(b.x, b.h * .72, b.z);
      if (Math.abs(dx) / b.w > Math.abs(dz) / b.d) p.x += Math.sign(dx) * (b.w / 2 + .04);
      else p.z += Math.sign(dz) * (b.d / 2 + .04);
      const v = p.clone().project(camera), dist = p.distanceTo(cp);
      if (v.z < -1 || v.z > 1 || Math.abs(v.x) > .95 || v.y > .9 || v.y < -.5 || dist > 220) continue;
      const score = b.h - Math.abs(v.x) * 16 - dist * .05;
      if (score > bestScore) { bestScore = score; best = { b, p, screenX: v.x }; }
    }
    return best;
  }

  function startTitleTowerFall(target) {
    const { b, screenX } = target;
    const dir = new V3().setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize().multiplyScalar(screenX > 0 ? -1 : 1);
    const edge = (b.w * Math.abs(dir.x) + b.d * Math.abs(dir.z)) / 2;
    const pivot = new V3(b.x, 0, b.z).addScaledVector(dir, edge);
    const groups = new Map();
    for (const { mesh, index } of b.parts) {
      if (!groups.has(mesh)) groups.set(mesh, []);
      const rest = new THREE.Matrix4(); mesh.getMatrixAt(index, rest);
      groups.get(mesh).push({ index, rest });
    }
    return { b, groups, dir, pivot, axis: new V3(dir.z, 0, -dir.x), transform: new THREE.Matrix4(), matrix: new THREE.Matrix4(), offset: new V3(), landed: false };
  }

  function poseTitleTower(fall, angle, lift = 0, slide = 0) {
    const { axis, pivot, dir, transform, offset, matrix, groups } = fall;
    transform.makeRotationAxis(axis, angle);
    offset.copy(pivot).applyMatrix4(transform).negate().add(pivot).addScaledVector(dir, slide);
    offset.y += lift;
    transform.setPosition(offset);
    for (const [mesh, parts] of groups) {
      for (const { index, rest } of parts) mesh.setMatrixAt(index, matrix.multiplyMatrices(transform, rest));
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  function updateTitleTowerFall(fall, t) {
    if (fall.landed) return;
    const k = clamp((t - .5) / 1.6, 0, 1);
    const wobble = Math.sin(t * 20) * Math.exp(-t * 6) * .075;
    poseTitleTower(fall, (Math.PI / 2) * k ** 2 + wobble * (1 - k));
    if (k < 1) return;
    fall.landed = true;
    fall.repairAt = TITLE.t + 10;
    const { b, pivot, dir } = fall;
    const impact = pivot.clone().addScaledVector(dir, b.h * .8).setY(.4);
    for (const span of [.2, .48, .76, .98]) {
      const p = pivot.clone().addScaledVector(dir, b.h * span).setY(1.4);
      for (let i = 0; i < 14; i++) {
        emit(p.x + rand(-2, 2), p.y, p.z + rand(-2, 2), rand(-5, 5), rand(4, 10), rand(-5, 5), '#d7b8a0', rand(1.4, 2.8), rand(1.3, 2.4), -.06, 1);
      }
      burst(p, 10, '#9c8884', 13, .7, 1.3, .6, 3.5);
    }
    TITLE.boomShake = .7;
    sfx('boom', impact, 1.1, { range: 260, title: true });
  }

  const bez = (p0, p1, p2, k) => p0.clone().multiplyScalar((1 - k) * (1 - k)).addScaledVector(p1, 2 * (1 - k) * k).addScaledVector(p2, k * k);

  function titleSky(dt, t, cp, yaw) {
    const K = TITLE.sek;
    if (!K) {
      if (!TITLE.wreck && TITLE.cm?.id !== 'gatoBoat' && TITLE.lt == null && t >= TITLE.nextSek && BEACH.gulls[0] && CHARS.sekza) titleSekzaStart(cp, yaw);
      return;
    }
    K.t += dt; const T = K.t, m = K.model, x = K.anim.x;
    const T1 = 8.5, T2 = T1 + 1.2, T3 = T2 + 1.7;
    let pos, roll = 0, flail = 0;
    if (T < T1) { const u = T / T1, e = 1 - (1 - u) * (1 - u); pos = K.curve.getPoint(e); pos.y += Math.sin(T * 1.6) * .6; K.tan = K.curve.getTangent(e); }
    else if (T < T2) { const u = (T - T1) / (T2 - T1); pos = K.mid.clone().addScaledVector(K.dir0, u * 6); pos.y += Math.sin(u * 3) * .3; roll = Math.sin(u * 9) * .25 * u; }
    else if (!K.boom && T < T3) { const k = (T - T2) / (T3 - T2), e = k * k * (.4 + .6 * k); pos = bez(K.mid.clone().addScaledVector(K.dir0, 6), K.ctrl, K.tgt, e); roll = k * 9; flail = 1; }
    else pos = K.tgt.clone();
    {
      let want = K.yaw;
      if (T < T1 && K.tan) want = Math.atan2(K.tan.x, K.tan.z);
      else if (K.prev && pos.distanceToSquared(K.prev) > 1e-4) { const d = pos.clone().sub(K.prev); want = Math.atan2(d.x, d.z); }
      if (want != null) {
        const prevY = K.yaw == null ? want : K.yaw;
        K.yaw = K.yaw == null ? want : angLerp(K.yaw, want, Math.min(1, dt * 4));
        K.bank = (K.bank || 0) + (clamp(wrapA(K.yaw - prevY) / Math.max(dt, 1e-3) * -.35, -.6, .6) - (K.bank || 0)) * Math.min(1, dt * 3);
      }
    }
    K.prev = pos.clone();
    if (!K.boom) {
      m.root.position.set(pos.x, pos.y + Math.sin(T * 21) * .18 * (1 - flail), pos.z);
      m.root.rotation.y = K.yaw || 0; m.root.rotation.z = (K.bank || 0) + Math.sin(T * 1.3) * .08 + roll;
      if (T < T1) Object.assign(x, { ix: 1.4 + Math.sin(T * 21) * .05, tx: -.2, hx: -.8, hy: 0, alx: -2.6 + Math.sin(T * 21) * .25, arx: -2.6 + Math.sin(T * 21) * .25, alz: .3, arz: -.3, llx: .35 + Math.sin(T * 6) * .25, lrx: .25 - Math.sin(T * 6) * .25, by: -1 });
      else if (T < T2) Object.assign(x, { ix: 1.1, hx: -.5, hy: 1.2 * dep.EZ.back(clamp((T - T1) / .3, 0, 1)), alx: -1.4, arx: -1.4, alz: .9, arz: -.9, llx: .3, lrx: .3 });
      else Object.assign(x, { ix: 1.3, hx: -1.2, hy: 0, alx: -2.9 + Math.sin(T * 30) * .9, arx: -2.9 - Math.sin(T * 30) * .9, alz: .8 + Math.sin(T * 26) * .5, arz: -.8 - Math.sin(T * 26) * .5, llx: Math.sin(T * 28) * .9, lrx: -Math.sin(T * 28) * .9 });
      K.anim.apply(); updateWings({ alive: true, awak: 1, rFlightT: 1, onGround: false }, m, dt, T * (flail ? 2.5 : 1.4));
      if (T > T2 - .1 && !K.bang) { K.bang = dep.bangSprite(); scene.add(K.bang); }
      if (K.bang) { const hp = m.head.localToWorld(new V3(0, 14 * PX, 0)), k = clamp((T - T2 + .1) / .2, 0, 1); K.bang.position.copy(hp); K.bang.scale.setScalar(1.6 * dep.outBack(k)); K.bang.visible = T < T3 - .2; }
      if (!K.boom && T >= T3 && K.crash) sekzaBoom(K);
      if (!K.crash && T >= T3) m.root.visible = false;
    } else {
      const u = T - K.boomT;
      updateTitleTowerFall(K.fall, u);
      if (u < 4 && Math.random() < .8) emit(K.tgt.x + rand(-1, 1), K.tgt.y + rand(-.5, 1), K.tgt.z + rand(-1, 1), rand(-.4, .4), rand(1, 2.4), rand(-.4, .4), Math.random() < .5 ? '#3a3540' : '#6b6470', rand(.35, .7), rand(2, 3.5), -.25, .8);
      if (u > .3 && u < 3.5 && Math.random() < .5) emit(K.tgt.x + rand(-3, 3), K.tgt.y + rand(-1, 2), K.tgt.z + rand(-3, 3), rand(-.5, .5), rand(-.3, .2), rand(-.5, .5), '#ffffff', .12, rand(3, 5), .08, 1.5);
      if (u > .7 && u < 3.6) {
        const k = u - .7; m.root.visible = true;
        m.root.position.set(K.tgt.x + K.out.x * k * 2.5, K.tgt.y + 2 * k - 4.9 * k * k, K.tgt.z + K.out.z * k * 2.5);
        m.root.rotation.x = k * 9; m.root.rotation.z = k * 6;
        Object.assign(x, { ix: 0, hx: .4, alx: -2.9 + Math.sin(k * 20) * .6, arx: -2.9 - Math.sin(k * 20) * .6, alz: -.9, arz: .9, llx: Math.sin(k * 18) * .8, lrx: -Math.sin(k * 18) * .8 });
        K.anim.apply();
      } else m.root.visible = false;
    }
    K.gulls.forEach((g, i) => {
      if (K.boom) { const v = K.gv[i], u = T - K.boomT; g.position.addScaledVector(v, dt); v.y -= dt * 1.5; g.rotation.y = Math.atan2(v.x, v.z); g.rotation.z = Math.sin(T * 14 + i) * .5; g.visible = u < 4; return; }
      const a = T * (.9 + i * .07) + i * 1.1, r = 3.2 + (i % 3) * 1.6, fwdv = new V3(Math.sin(K.yaw || 0), 0, Math.cos(K.yaw || 0)), lag = T > T2 ? 3 + i : 2 + i * .7;
      g.position.set(pos.x + Math.cos(a) * r - fwdv.x * lag, pos.y + Math.sin(a * 1.3) * 1.6 + 1, pos.z + Math.sin(a) * r - fwdv.z * lag);
      g.rotation.y = (K.yaw || 0) + Math.sin(a) * .4; g.rotation.z = Math.sin(T * 9 + i) * .35; g.scale.setScalar(1.3);
    });
    if (T > K.dur) dep.titleSekzaEnd();
  }

  function sekzaBoom(K) {
    K.boom = true; K.boomT = K.t; K.model.root.visible = false; if (K.bang) { scene.remove(K.bang); K.bang = null; }
    K.fall = TITLE.wreck = startTitleTowerFall(K.target);
    const c = K.tgt; K.out = c.clone().sub(K.mid).setY(0).normalize().multiplyScalar(-1);
    sphereFlash(c, '#ffb347', 6, .55); sphereFlash(c, '#ffffff', 3.2, .3); ringAt(c, '#ff7a3a', 9, .6); ringAt(c, '#ffffff', 6, .45); impactStar(c, '#fff3c0', 6, .45);
    burst(c, 60, '#ff7a3a', 14, .35, .8, .4); burst(c, 40, '#ffd23f', 11, .28, .7, .3); burst(c, 30, '#8a8a8a', 9, .4, 1.4, 1.2); burst(c, 20, '#b9a07a', 7, .3, 1.6, 1.6);
    K.gv = K.gulls.map(() => new V3(rand(-1, 1), rand(.4, 1.2), rand(-1, 1)).normalize().multiplyScalar(rand(9, 16)));
    TITLE.boomShake = 1; sfx('break', c, 1.2, { range: 260, title: true });
    const v = c.clone().project(camera), d = document.createElement('div');
    d.className = 'tboom'; d.textContent = '¡KABOOM!';
    d.style.left = ((v.x * .5 + .5) * 100).toFixed(1) + '%'; d.style.top = ((-v.y * .5 + .5) * 100).toFixed(1) + '%';
    $('title').appendChild(d); setTimeout(() => d.remove(), 1700);
  }

  function titleSekzaStart(cp, yaw) {
    const F = fwd(yaw), R = rightOf(yaw), c = CHARS.sekza, skin = charSkin('sekza'), faceC = copyCanvas(skin), model = buildModel(faceC, !!c.slim, scene);
    if (!model.wings) addWings(model, c.color);
    model.root.traverse(o => { if (o.isMesh) { o.receiveShadow = false; o.castShadow = false; } });
    const a = cp.clone().addScaledVector(F, -8).addScaledVector(R, -6); a.y += 7;
    const p1 = cp.clone().addScaledVector(F, 16).addScaledVector(R, -4); p1.y += 8;
    const p2 = cp.clone().addScaledVector(F, 30).addScaledVector(R, 4); p2.y += 11;
    const mid = cp.clone().addScaledVector(F, 46).addScaledVector(R, -2); mid.y += 13;
    const curve = new THREE.CatmullRomCurve3([a, p1, p2, mid], false, 'centripetal');
    const tg = sekzaTarget(cp), tgt = tg ? tg.p : cp.clone().addScaledVector(F, 150).addScaledVector(R, 34).add(new V3(0, 30, 0));
    const dir0 = curve.getTangent(1).normalize(), ctrl = mid.clone().addScaledVector(dir0, 18).add(new V3(0, 4, 0)).lerp(tgt, .25);
    const gulls = []; for (let i = 0; i < 6; i++) { const g = BEACH.gulls[0].g.clone(true); scene.add(g); gulls.push(g); }
    TITLE.sek = { t: 0, dur: tg ? 15 : 11.5, a, mid, curve, dir0, ctrl, tgt, target: tg, crash: !!tg, model, anim: new Animator(model), gulls };
    TITLE.sek.anim.bbR6 = true; for (const j of JOINTS) TITLE.sek.anim.x[j] = JDEF[j] || 0;
    playHtmlEffect(charSoundRel('sekza', 'vuelo_1'), .35, 'voices');
  }

  function titleUpdate(dt) {
    if (!TITLE.on || !TITLE.fig) return;
    if (!TITLE.graded && window.CF_BETA && window.CF_BETA.on) { TITLE.graded = true; titleGrade(true); }
    TITLE.t += dt; const t = TITLE.t, f = TITLE.fig, x = f.anim.x, m = f.model, br = Math.sin(t * 1.5), L = TITLE.lt;
    if (L != null) TITLE.lt += dt;
    let px, pz, back, side, ch0, lh0, fov;
    const pier = TITLE.idx === 1;
    const BASE = pier
      ? { tx: .5, hx: -.32, alx: -1.18, arx: -1.22, alz: .02, arz: -.02, llx: .1, lrx: -.06, llz: .03, lrz: -.03, by: -.4 }
      : { tx: -.1, hx: -.18, alx: -.95, arx: -.75, alz: -.08, arz: .06, llx: -1.5, lrx: -1.42, llz: .12, lrz: -.1, by: -10 };
    let gy, aoff = .17;
    if (pier) { px = -13.25; pz = 27.05; gy = .86; back = 3.0; side = 1.4; ch0 = 1.25; lh0 = 3.35; fov = 50; aoff = .19; }
    else { px = 4.2; pz = 13.6; gy = .02; back = 3.0; side = 1.3; ch0 = .6; lh0 = 5.2; fov = 50; aoff = .05; }
    const yaw = Math.atan2(TITLE_LP.x - px, TITLE_LP.z - pz);
    const P = d => Object.assign({}, BASE, d);
    const ACTS = pier ? {
      stretch: [2.0, [[0, {}], [.25, { tx: .66, by: -1.0, sy: .95 }, 'out'], [.55, { tx: -.08, by: .5, alx: -2.75, arx: -2.75, alz: -.9, arz: .9, hx: -.5, llx: 0, lrx: 0, sy: 1.06 }, 'back'], [1.4, { tx: -.08, by: .5, alx: -2.75, arx: -2.75, alz: -.9, arz: .9, hx: -.5, llx: 0, lrx: 0 }, 'hold'], [2.0, {}, 'io']]],
      lookBack: [1.8, [[0, {}], [.3, { hy: 1.2, ty: .3, hx: -.12 }, 'back'], [1.2, { hy: 1.2, ty: .3, hx: -.12 }, 'hold'], [1.8, {}, 'io']]],
      drum: [1.6, [[0, {}], [.15, { alx: -1.48 }, 'snap'], [.3, { arx: -1.52 }, 'snap'], [.45, { alx: -1.48 }, 'snap'], [.6, { arx: -1.52 }, 'snap'], [.75, { alx: -1.48 }, 'snap'], [.9, { arx: -1.52, hy: -.3 }, 'snap'], [1.6, {}, 'io']]],
      rest: [2.4, [[0, {}], [.55, { hx: .35, tx: .64, by: -.8, sy: .97 }, 'io'], [1.7, { hx: .35, tx: .64, by: -.8, sy: .97 }, 'hold'], [2.4, {}, 'io']]],
      shift: [1.4, [[0, {}], [.3, { llx: .5, lrx: -.32, iz: .05, hy: .25 }, 'back'], [1.0, { llx: .5, lrx: -.32, iz: .05, hy: .25 }, 'hold'], [1.4, {}, 'io']]],
    } : {
      leanBack: [2.2, [[0, {}], [.45, { tx: -.48, alx: .85, arx: .85, alz: .15, arz: -.15, hx: -.38, by: -10.4 }, 'back'], [1.6, { tx: -.48, alx: .85, arx: .85, alz: .15, arz: -.15, hx: -.38, by: -10.4 }, 'hold'], [2.2, {}, 'io']]],
      stretch: [2.0, [[0, {}], [.25, { by: -10.5, tx: .12, sy: .95 }, 'out'], [.55, { alx: -2.75, arx: -2.75, alz: -.9, arz: .9, tx: -.2, hx: -.5, sy: 1.06 }, 'back'], [1.4, { alx: -2.75, arx: -2.75, alz: -.9, arz: .9, tx: -.2, hx: -.5 }, 'hold'], [2.0, {}, 'io']]],
      kick: [1.6, [[0, {}], [.2, { llx: -1.25, hy: .2 }, 'snap'], [.4, { lrx: -1.2, llx: -1.55 }, 'snap'], [.6, { llx: -1.25, lrx: -1.5 }, 'snap'], [.8, { lrx: -1.2, llx: -1.55 }, 'snap'], [1.6, {}, 'io']]],
      look: [1.7, [[0, {}], [.3, { hy: -.9, ty: -.25 }, 'back'], [.75, { hy: -.9, ty: -.25 }, 'hold'], [1.05, { hy: .9, ty: .25 }, 'back'], [1.4, { hy: .9, ty: .25 }, 'hold'], [1.7, {}, 'io']]],
      doodle: [2.4, [[0, {}], [.4, { arx: -.35, arz: .25, tx: .15, hx: .25, hy: .3 }, 'back'], [2.0, { arx: -.35, arz: .25, tx: .15, hx: .25, hy: .3 }, 'hold'], [2.4, {}, 'io']]],
      sigh: [1.5, [[0, {}], [.55, { by: -9.3, alz: -.25, arz: .25, hx: -.25, sy: 1.03 }, 'io'], [1.5, {}, 'io']]],
    };
    let actSy = 0;
    if (L == null && !TITLE.act && t > (TITLE.nextAct == null ? 3 : TITLE.nextAct)) {
      const names = Object.keys(ACTS).filter(n => n !== TITLE.lastAct);
      const nm = names[(Math.random() * names.length) | 0];
      TITLE.act = { nm, t0: t, pier }; TITLE.lastAct = nm;
    }
    if (TITLE.act && (TITLE.act.pier !== pier || !ACTS[TITLE.act.nm])) TITLE.act = null;
    if (L == null && TITLE.act) {
      const A = TITLE.act, [d, keys] = ACTS[A.nm], u = t - A.t0;
      if (u >= d) { TITLE.act = null; TITLE.nextAct = t + rand(2.5, 5); dep.cmKeys(x, [[0, BASE]], 0); }
      else {
        const sy = dep.cmKeys(x, keys.map(k => [k[0], P(k[1]), k[2]]), u); actSy = sy - 1;
        if (A.nm === 'doodle' && u > .4 && u < 2.0) { x.arz += Math.sin(u * 9) * .18; x.arx += Math.cos(u * 9) * .12; }
      }
    } else dep.cmKeys(x, [[0, BASE]], 0);
    x.tx += br * .014; x.by += Math.sin(t * 1.5) * .05; x.hy += Math.sin(t * .31) * .05; x.hx += Math.sin(t * .4) * .025;
    let turn = 0, sx = 1, sy = 1, bang = 0, lines = 0, zoom = 0, shake = 0;
    if (L != null) {
      const a = clamp(L / .14, 0, 1), k = clamp((L - .14) / .2, 0, 1);
      if (L < .14) { const q = Math.sin(a * 1.57); x.by -= 1.4 * q; x.hx -= .3 * q; x.tx = (x.tx || 0) - .1 * q; sx = 1 + .05 * q; sy = 1 - .07 * q; }
      else {
        turn = dep.outBack(k); const st = Math.sin(clamp(k, 0, 1) * 3.14); sy = 1 + .1 * st; sx = 1 - .05 * st;
        x.hy = -Math.sin(clamp(k * 1.7, 0, 1) * 1.57) * 1.1 * (1 - clamp((k - .5) * 2, 0, 1)); x.hx *= .4;
        if (TITLE.idx === 0) x.tx *= 1 - clamp(k * 1.4, 0, 1) * .9;
      }
      bang = L < .62 ? dep.outBack((L - .02) / .16) * (L > .5 ? clamp((.62 - L) / .12, 0, 1) : 1) : 0;
      lines = L > .14 && L < .5 ? (L < .2 ? 1 : clamp(1 - (L - .2) / .3, 0, 1)) : 0;
      zoom = clamp((L - .17) / .1, 0, 1) * (L > .4 ? clamp(1 - (L - .4) / .1, 0, 1) : 1);
      shake = L > .14 && L < .42 ? 1 : 0;
    }
    m.root.position.set(px, gy + .02, pz); m.root.rotation.y = yaw + turn * Math.PI;
    m.root.scale.set(sx * (1 - actSy * .5), sy * (1 + actSy), sx * (1 - actSy * .5));
    f.anim.apply(); f.blinkT -= dt; if (f.blinkT < -.13) f.blinkT = rand(2, 4.5);
    try { updateFace(f, dt); } catch (e) { }
    if (!TITLE.bang) { TITLE.bang = dep.bangSprite(); scene.add(TITLE.bang); }
    const hp = m.head.localToWorld(new V3(0, 13 * PX, 0));
    TITLE.bang.position.set(hp.x, hp.y + .15, hp.z); TITLE.bang.scale.setScalar(.9 * Math.max(.001, bang)); TITLE.bang.visible = bang > .01;
    $('tspeed').style.opacity = lines;
    if (TITLE.baseIdx !== TITLE.idx) {
      const F = fwd(yaw), Rv = rightOf(yaw), a10 = aoff;
      TITLE.base = { cam: new V3(px - F.x * back + Rv.x * side, gy + ch0, pz - F.z * back + Rv.z * side), fov, gy };
      const c = TITLE.base.cam;
      TITLE.base.look = new V3(c.x + (F.x * Math.cos(a10) - Rv.x * Math.sin(a10)) * 20, gy + lh0, c.z + (F.z * Math.cos(a10) - Rv.z * Math.sin(a10)) * 20);
      TITLE.baseIdx = TITLE.idx;
    }
    const nh = i => { const q = Math.sin(i * 127.1 + 311.7) * 43758.5453; return q - Math.floor(q); };
    const sn = v => { const i = Math.floor(v), f2 = v - i, u = f2 * f2 * (3 - 2 * f2); return nh(i) * (1 - u) + nh(i + 1) * u - .5; };
    const B = TITLE.base;
    const cam = B.cam.clone(), look = B.look.clone(); let roll = sn(t * .55 + 50) * .006;
    { const ci = clamp(t / 5, 0, 1), ce = 1 - ci * ci * (3 - 2 * ci), dv = look.clone().sub(cam).setY(0).normalize(); cam.addScaledVector(dv, -ce * 2.2); cam.y += ce * .6; look.y += ce * .15; }
    dep.updateTitleRepair(dt);
    const cameoFov = dep.titleRepairCamera(cam, look) ?? dep.titleBoatCamera(cam, look);
    if (TITLE.boomShake > 0) {
      cam.x += sn(t * 28 + 3) * .2 * TITLE.boomShake; cam.y += sn(t * 31 + 9) * .16 * TITLE.boomShake;
      roll += sn(t * 25) * .02 * TITLE.boomShake; TITLE.boomShake = Math.max(0, TITLE.boomShake - dt * 1.3);
    }
    cam.x += (sn(t * .7) + .5 * sn(t * 1.9 + 10)) * .05 + shake * sn(t * 24) * .12;
    cam.y += (sn(t * .8 + 20) + .5 * sn(t * 2.3 + 30)) * .04 + Math.sin(t * 1.25) * .008 + shake * sn(t * 21 + 7) * .1;
    look.y += sn(t * .6 + 40) * .09; look.x += sn(t * .5 + 60) * .09; look.z += sn(t * .45 + 80) * .09;
    if (L != null && L > .4) {
      const fl = L - .4, drop = .5 * 9.8 * fl * fl * 2.4;
      cam.y = Math.max(B.gy + .06, cam.y - drop); roll += fl * 3.4; look.y -= fl * 5 * (1 + fl * 2);
      if (!TITLE.thud && cam.y <= B.gy + .09) { TITLE.thud = true; sfx('break', cam, 1); $('tfall').classList.add('black'); }
    }
    camera.position.copy(cam); camera.up.set(0, 1, 0); camera.lookAt(look); camera.rotateZ(roll);
    camera.fov = (cameoFov ?? B.fov) - 9 * zoom; camera.updateProjectionMatrix();
    if (Math.random() < dt * 14) {
      const F2 = fwd(yaw), R2 = rightOf(yaw), d = rand(3, 20), sd2 = rand(-9, 9);
      emit(camera.position.x + F2.x * d + R2.x * sd2, camera.position.y + rand(-1, 2.8), camera.position.z + F2.z * d + R2.z * sd2, rand(-.06, .06), rand(.03, .18), rand(-.06, .06), Math.random() < .3 ? '#ffffff' : '#ffd9a0', rand(.025, .06), rand(5, 9), 0, .5);
    }
    {
      const v = TITLE_LP.clone().project(camera), vis = cameoFov == null && v.z < 1 && Math.abs(v.x) < 1.6 && Math.abs(v.y) < 1.6;
      const sx2 = (v.x * .5 + .5) * 100, sy2 = (-v.y * .5 + .5) * 100;
      const ry = $('trays'); ry.style.setProperty('--sx', sx2.toFixed(1) + '%'); ry.style.setProperty('--sy', sy2.toFixed(1) + '%'); ry.style.opacity = vis ? .55 : 0;
      const fls = document.querySelectorAll('.tfl'), mx = 50 - sx2, my = 50 - sy2;
      fls.forEach((el, i) => { const k = [.35, .7, 1.15, 1.5][i]; el.style.left = (sx2 + mx * k).toFixed(1) + '%'; el.style.top = (sy2 + my * k).toFixed(1) + '%'; el.style.opacity = vis && !TITLE.lt ? .85 : 0; });
    }
    if (TITLE.mus) {
      const lel = LOADER.el, visible = LOADER.done && (!lel || lel.style.display === 'none' || lel.classList.contains('bk-morph'));
      for (const r of TITLE.amb) if (r.meta != null) fadeAudioTrack(r, visible ? r.meta : 0, dt, 1.5);
      if (!visible) { TITLE.musIn = 0; fadeAudioTrack(TITLE.mus, 0, dt); }
      else {
        TITLE.musIn = (TITLE.musIn || 0) + dt; const sube = TITLE.musIn < 6 ? 1.5 : .25;
        fadeAudioTrack(TITLE.mus, MUS.vol * TITLE.mus.trim * MUS.duck * (dep.SETTINGS_EXT ? .65 : 1), dt, sube);
      }
    }
    if (TITLE.rim && TITLE.rim.parent) {
      const sdv = TITLE_LP, d = new V3(sdv.x - px, 0, sdv.z - pz).normalize();
      TITLE.rim.position.set(px + d.x * 3.6, gy + 2.4, pz + d.z * 3.6);
      TITLE.fill.position.set(camera.position.x, camera.position.y + .5, camera.position.z);
      TITLE.top.position.set(px, gy + 6, pz - d.z * 2);
    }
    if (L != null && L > .95) { TITLE.thud = false; titleFinish(); }
  }

  // Botones de la portada
  $('tplay').addEventListener('click', e => { e.stopPropagation(); titleLeave(); });
  tmWire();
  {
    const ta = $('tamigos');
    const copiar = () => { const fb = $('friendsbtn'); if (ta && fb) ta.textContent = fb.textContent.replace(/^♧\s*/, '♧ ').toUpperCase(); };
    ta.addEventListener('click', e => { e.stopPropagation(); const fb = $('friendsbtn'); if (fb) fb.click(); });
    const mirar = () => { const fb = $('friendsbtn'); if (!fb) return setTimeout(mirar, 500); copiar(); new MutationObserver(copiar).observe(fb, { childList: true, characterData: true, subtree: true }); };
    mirar();
  }
  $('tscene').addEventListener('click', e => {
    e.stopPropagation();
    if (TITLE.lt != null) return;
    TITLE.idx = 1 - TITLE.idx;
    try { localStorage.setItem('bsb_title_idx', String(TITLE.idx)); } catch (x) { }
  });

  return { TITLE, TITLE_SONGS, titleSong, titleAudio, titleStart, titleGrade, titleBuild, titleFinish, titleLeave, poseTitleTower, titleSky, titleUpdate };
};
