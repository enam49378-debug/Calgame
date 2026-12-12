// Efectos de Jesuluto (pantalla CRT, Windows 3D, Clippy, escena Office Chibi Pixel-Art, Glitch Anime y BSOD)
// Se separó de js/game.js. game.js crea el módulo pasándole lo que necesita.
window.CF_GRAFICOS = window.CF_GRAFICOS || {};

window.CF_GRAFICOS.crearJesulutoFx = function crearJesulutoFx(D) {
  'use strict';
  const { PX, TAU, V3, burst, camera, emit, fwd, groundAt, popText, rand, rightOf, scene } = D;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ===== Jesuluto: ventanas de Windows 3D, pantalla CRT, Clippy, Office Chibi y Glitch Anime =====
  const JL_TEX = {};
  function jlDialogTex(kind = 'error') {
    if (JL_TEX[kind]) return JL_TEX[kind];
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 88; const g = cv.getContext('2d');
    if (kind === 'bsod') {
      g.fillStyle = '#0066cc'; g.fillRect(0, 0, 128, 88);
      g.strokeStyle = '#66d9ff'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 125, 85);
      g.fillStyle = '#ffffff'; g.font = 'bold 26px Consolas,monospace'; g.fillText(':(', 10, 32);
      g.font = 'bold 10px Consolas,monospace'; g.fillText('FATAL_ERROR', 44, 24);
      g.font = '9px Consolas,monospace'; g.fillText('JESULUTO.SYS', 44, 38);
      g.fillText('STOP: 0x0000007B', 10, 58);
      g.fillStyle = '#00ffff'; g.fillRect(10, 68, 108, 6);
      g.fillStyle = '#ff00ff'; g.fillRect(72, 68, 22, 6);
    } else if (kind === 'glitch') {
      g.fillStyle = '#120822'; g.fillRect(0, 0, 128, 88);
      g.strokeStyle = '#00ffff'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 125, 85);
      g.fillStyle = '#ff00aa'; g.fillRect(3, 3, 122, 16);
      g.fillStyle = '#00ffff'; g.fillRect(3, 19, 122, 3);
      g.fillStyle = '#ffffff'; g.font = 'bold 10px Consolas,monospace'; g.fillText('ERR_CORRUPT.EXE', 8, 14);
      g.fillStyle = '#ff3864'; g.fillRect(108, 5, 14, 12); g.fillStyle = '#fff'; g.fillText('×', 112, 14);
      g.fillStyle = '#00ffff'; g.font = 'bold 13px Consolas,monospace'; g.fillText('0xDEAD_BEEF', 14, 42);
      g.fillStyle = '#ff2ae0'; g.fillText('0xDEAD_BEEF', 16, 44);
      g.fillStyle = '#ffffff'; g.font = '9px Consolas,monospace'; g.fillText('MEMORIA CORRUPTA', 14, 60);
      g.fillStyle = '#00ffff'; g.fillRect(14, 70, 44, 5);
      g.fillStyle = '#ff2ae0'; g.fillRect(62, 70, 52, 5);
    } else {
      g.fillStyle = '#ece9d8'; g.fillRect(0, 0, 128, 88); g.strokeStyle = '#0a49c8'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 125, 85);
      const tb = g.createLinearGradient(0, 0, 128, 0); tb.addColorStop(0, '#0a246a'); tb.addColorStop(.5, '#2f6edb'); tb.addColorStop(1, '#5a9bff'); g.fillStyle = tb; g.fillRect(3, 3, 122, 16);
      g.fillStyle = '#fff'; g.font = 'bold 11px Tahoma,Arial,sans-serif'; g.textBaseline = 'middle'; g.fillText(kind === 'warn' ? 'Advertencia' : 'Error crítico', 8, 11);
      g.fillStyle = '#e0431e'; g.fillRect(108, 5, 15, 12); g.fillStyle = '#fff'; g.fillText('×', 112, 11);
      g.fillStyle = kind === 'warn' ? '#f2c230' : '#e03a3a'; g.beginPath(); if (kind === 'warn') { g.moveTo(22, 26); g.lineTo(36, 52); g.lineTo(8, 52); g.closePath(); } else g.arc(22, 40, 14, 0, TAU); g.fill();
      g.fillStyle = '#fff'; g.font = 'bold 18px Arial'; g.textAlign = 'center'; g.fillText(kind === 'warn' ? '!' : '✕', 22, kind === 'warn' ? 44 : 41); g.textAlign = 'left';
      g.fillStyle = '#000'; g.font = '10px Tahoma,Arial,sans-serif'; g.fillText(kind === 'warn' ? 'CPU al 999%!' : 'Se ha producido un error', 44, 32); g.fillText(kind === 'warn' ? 'CEREBRO.EXE lento' : 'fatal en CLIPPY.EXE', 44, 44); g.fillText('Código 0x0000007B', 44, 56);
      g.fillStyle = '#d8d4c2'; g.fillRect(44, 66, 40, 15); g.strokeStyle = '#fff'; g.strokeRect(44.5, 66.5, 39, 14); g.strokeStyle = '#555'; g.beginPath(); g.moveTo(84.5, 67); g.lineTo(84.5, 81); g.lineTo(44, 81); g.stroke();
      g.fillStyle = '#000'; g.fillText('Aceptar', 50, 74);
    }
    const t = new THREE.CanvasTexture(cv); t.magFilter = t.minFilter = THREE.LinearFilter; return (JL_TEX[kind] = t);
  }
  const JL_WIN_GEO = new THREE.PlaneGeometry(1.7, 1.17);
  const jlWinMat = kind => new THREE.MeshBasicMaterial({ map: jlDialogTex(kind), side: THREE.DoubleSide, transparent: true, depthWrite: false });
  function jlBarTex() {
    if (JL_TEX.bar) return JL_TEX.bar;
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 40; const g = cv.getContext('2d');
    g.fillStyle = '#ece9d8'; g.fillRect(0, 0, 256, 40); g.strokeStyle = '#555'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 253, 37); g.fillStyle = '#0a8cff';
    for (let i = 0; i < 14; i++) g.fillRect(8 + i * 17, 9, 12, 22);
    const t = new THREE.CanvasTexture(cv); t.magFilter = t.minFilter = THREE.NearestFilter; return (JL_TEX.bar = t);
  }

  // Ventana 3D holográfica de Error / BSOD / Glitch estilo anime (usada en el Despertar y en el aura glitch)
  function jlSpawnErrorPopup3D(pos, o = {}) {
    const kinds = ['error', 'warn', 'bsod', 'glitch'];
    const kind = o.kind || kinds[Math.random() * kinds.length | 0];
    const scale = o.scale != null ? o.scale : rand(.48, .85);
    const dur = o.dur != null ? o.dur : rand(.55, 1.05);
    const mat = jlWinMat(kind);
    const mesh = new THREE.Mesh(JL_WIN_GEO, mat);
    const base = pos.clone();
    const vel = o.vel ? o.vel.clone() : new V3(rand(-.5, .5), rand(.45, 1.35), rand(-.5, .5));
    const jitterAmt = o.jitter != null ? o.jitter : .09;
    const tilt = rand(-.18, .18);
    mesh.position.copy(base);
    mesh.scale.setScalar(.01);
    mesh.renderOrder = 14;
    if (typeof D.addFx === 'function') {
      D.addFx(mesh, dur, (obj, k) => {
        const pop = k < .14 ? (1.18 * (k / .14)) : k < .24 ? (1.18 - .18 * ((k - .14) / .10)) : 1;
        const fade = k > .76 ? Math.max(0, 1 - (k - .76) / .24) : 1;
        const t = k * dur;
        const jx = Math.random() < .28 ? rand(-jitterAmt, jitterAmt) : 0;
        const jy = Math.random() < .20 ? rand(-jitterAmt * .5, jitterAmt * .5) : 0;
        obj.position.set(base.x + vel.x * t + jx, base.y + vel.y * t + jy, base.z + vel.z * t);
        obj.lookAt(camera.position);
        obj.rotation.z += tilt + (Math.random() < .15 ? rand(-.08, .08) : 0);
        obj.scale.set(scale * pop * (Math.random() < .14 ? rand(.88, 1.24) : 1), scale * pop, scale * pop);
        mat.opacity = (.92 * fade) * (Math.random() < .09 ? .45 : 1);
      }, () => mat.dispose());
    }
    if (!o.quiet && typeof D.animeNeedles === 'function') {
      D.animeNeedles(base, kind === 'glitch' ? '#ff2ae0' : '#00b4ff', { n: o.needles || 3, speed: 9, len: .75, dur: .20 });
    }
    return mesh;
  }

  function jlLaunchWindow(f, yaw, o, big) {
    const kind = big ? 'bsod' : Math.random() < .28 ? 'warn' : Math.random() < .35 ? 'glitch' : 'error';
    const mat = jlWinMat(kind), mesh = new THREE.Mesh(JL_WIN_GEO, mat), start = D.front(f, .9, 1.7);
    mesh.position.copy(start); if (big) mesh.scale.setScalar(2.1); scene.add(mesh);
    const dir = new V3(Math.sin(yaw), 0, Math.cos(yaw)), nd = D.ndt(), spd = big ? 19 : 26; let life = 0, done = false;
    let untrack = () => {};
    const end = () => { if (done) return; done = true; untrack(); scene.remove(mesh); mat.dispose(); };
    untrack = D.trackSkillObj(f, 3.0, end);
    if (typeof D.animeNeedles === 'function') D.animeNeedles(start, big ? '#00b4ff' : '#3aa0ff', { n: big ? 8 : 4, dir, speed: 14, len: big ? 1.3 : .85, spread: .35, dur: .22 });
    const tick = () => {
      if (done) return;
      const dt = nd(); life += dt;
      let best = null, bd = 1e9; for (const g of D.enemiesOf(f)) { const to = D.chestOf(g).sub(mesh.position), d = to.length(); if (d < 18 && to.dot(dir) / d > .55 && d < bd) { bd = d; best = g; } }
      if (best) dir.lerp(D.chestOf(best).sub(mesh.position).normalize(), Math.min(1, 2.6 * dt)).normalize();
      mesh.position.addScaledVector(dir, spd * dt); mesh.lookAt(camera.position.x, mesh.position.y, camera.position.z); mesh.rotation.z = Math.sin(life * 9) * .1;
      emit(mesh.position.x, mesh.position.y, mesh.position.z, rand(-.5, .5), rand(-.5, .5), rand(-.5, .5), Math.random() < .3 ? '#ff2ae0' : '#3aa0ff', big ? .20 : .10, .24, 0, 1);
      for (const g of D.enemiesOf(f)) if (D.chestOf(g).distanceTo(mesh.position) < (big ? 1.7 : 1.15)) {
        D.applyHit(f, g, big ? { dmg: (o.dmg || 4.5) * 2.1, stun: 1, kb: 11, up: 6, ragdoll: .6, guardBreak: true, color: '#0095ff', hitstop: .08, shake: .4 } : { dmg: o.dmg || 4.5, stun: .45, kb: 5, up: 1, color: '#0095ff', hitstop: .04, shake: .18 });
        popText(D.chestOf(g), big ? '¡ERROR FATAL!' : '¡Error!', big ? '#ffffff' : '#7ad7ff', big ? 24 : 18);
        if (typeof D.animeHitFlare === 'function') D.animeHitFlare(mesh.position.clone(), dir, big ? '#00b4ff' : '#3aa0ff', { heavy: big, size: big ? 2.5 : 1.3, cross: big });
        if (big) {
          jlSpawnErrorPopup3D(mesh.position.clone().add(new V3(rand(-.9, .9), rand(.4, 1.1), rand(-.9, .9))), { kind: 'glitch', scale: .62, dur: .55, quiet: true });
          jlSpawnErrorPopup3D(mesh.position.clone().add(new V3(rand(-.9, .9), rand(.4, 1.1), rand(-.9, .9))), { kind: 'error', scale: .58, dur: .55, quiet: true });
        }
        D.sfx('hit', mesh.position, .6); end(); return;
      }
      if (life > (big ? 1.3 : 1.1) || groundAt(mesh.position.x, mesh.position.z) > mesh.position.y) {
        if (typeof D.animeNeedles === 'function') D.animeNeedles(mesh.position.clone(), '#00b4ff', { n: 5, speed: 9, len: .85, dur: .2 });
        else burst(mesh.position.clone(), 8, '#3aa0ff', 5, .14, .3, 0);
        end(); return;
      }
      if (D.G.state === 'play') D.later(0, tick); else end();
    };
    D.later(0, tick);
  }
  function jlFallWindow(f, x, z, o) {
    const gy = groundAt(x, z), mat = jlWinMat(Math.random() < .25 ? 'glitch' : Math.random() < .35 ? 'warn' : 'error'), mesh = new THREE.Mesh(JL_WIN_GEO, mat), nd = D.ndt(); let y = gy + 16, done = false;
    mesh.position.set(x, y, z); scene.add(mesh);
    let untrack = () => {};
    const end = () => { if (done) return; done = true; untrack(); scene.remove(mesh); mat.dispose(); };
    untrack = D.trackSkillObj(f, 3.0, end);
    const tick = () => {
      if (done) return;
      const dt = nd(); y -= 26 * dt; mesh.position.y = y; mesh.lookAt(camera.position.x, y, camera.position.z); mesh.rotation.z = Math.sin(y) * .12;
      if (y <= gy + .8) {
        const hitP = new V3(x, gy + .6, z);
        D.explode(f, hitP, 2.1, { dmg: o.dmg || 3.6, stun: .45, kb: 5, up: 4, color: '#0095ff', hitstop: .03, shake: .15 });
        if (typeof D.animeNeedles === 'function') D.animeNeedles(hitP, Math.random() < .4 ? '#ff2ae0' : '#00b4ff', { n: 7, speed: 12, len: 1.0, dur: .24 });
        D.sfx('hit', new V3(x, gy, z), .4); end(); return;
      }
      if (D.G.state === 'play') D.later(0, tick); else end();
    };
    D.later(0, tick);
  }

  // --- pantalla de la cabeza CRT (canvas 64×64)
  function jlDrawScreen(sc, st, seed = 0) {
    const g = sc.ctx; g.clearRect(0, 0, 64, 64); g.imageSmoothingEnabled = false;
    const win = (x, y, w, h, title) => { g.fillStyle = '#ece9d8'; g.fillRect(x, y, w, h); g.fillStyle = '#0a49c8'; g.fillRect(x, y, w, 6); g.fillStyle = '#fff'; g.font = 'bold 6px Arial'; g.fillText(title, x + 2, y + 5); g.fillStyle = '#e0431e'; g.fillRect(x + w - 7, y + 1, 6, 4); };
    if (st === 'desk') {
      const sky = g.createLinearGradient(0, 0, 0, 44); sky.addColorStop(0, '#3a8ee6'); sky.addColorStop(1, '#a9d8ff'); g.fillStyle = sky; g.fillRect(0, 0, 64, 52);
      g.fillStyle = '#4e9c2c'; g.beginPath(); g.moveTo(0, 52); g.quadraticCurveTo(24, 30, 64, 44); g.lineTo(64, 52); g.closePath(); g.fill();
      g.fillStyle = '#fff'; g.fillRect(10, 10, 14, 3); g.fillRect(14, 7, 10, 3); g.fillRect(40, 16, 12, 3);
      g.fillStyle = '#245edb'; g.fillRect(0, 52, 64, 12); g.fillStyle = '#3c9a3a'; g.fillRect(0, 52, 20, 12); g.fillStyle = '#fff'; g.font = 'bold 7px Arial'; g.fillText('inicio', 2, 60); g.fillStyle = '#0f3fa8'; g.fillRect(46, 54, 18, 8); g.fillStyle = '#fff'; g.font = '6px Arial'; g.fillText('12:00', 47, 60);
    } else if (st === 'error') {
      g.fillStyle = '#008080'; g.fillRect(0, 0, 64, 64); win(6, 10, 52, 40, 'Error'); g.fillStyle = '#e03a3a'; g.beginPath(); g.arc(18, 32, 7, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 10px Arial'; g.fillText('✕', 14, 36);
      g.fillStyle = '#000'; g.font = '5px Arial'; g.fillText('Error fatal', 28, 30); g.fillText('0x7B', 28, 37); g.fillStyle = '#d8d4c2'; g.fillRect(24, 42, 18, 6);
    } else if (st === 'bsod') {
      g.fillStyle = '#0078d7'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fff'; g.font = 'bold 26px Arial'; g.fillText(':(', 6, 28); g.font = '5px Arial'; g.fillText('Tu PC tuvo un problema', 5, 38); g.fillText('y necesita reiniciarse.', 5, 45); g.fillText('JESULUTO_CLIPPY', 5, 56);
    } else if (st === 'glitch') {
      g.fillStyle = '#0056b3'; g.fillRect(0, 0, 64, 64);
      const s = Math.floor(seed * 18);
      g.fillStyle = '#00ffff'; g.fillRect(0, (s * 11) % 56, 64, 4);
      g.fillStyle = '#ff00dd'; g.fillRect(0, (s * 17 + 19) % 54, 64, 3);
      g.fillStyle = '#120822'; g.fillRect((s * 7) % 36, (s * 13) % 44, 24, 9);
      g.fillStyle = '#00ffff'; g.font = 'bold 24px Arial'; g.fillText(':(', 4, 27);
      g.fillStyle = '#ff00dd'; g.fillText(':(', 8, 29);
      g.fillStyle = '#ffffff'; g.fillText(':(', 6, 28);
      g.font = 'bold 6px monospace'; g.fillStyle = '#ffffff'; g.fillText('ERR_0x7B', 5, 42);
      g.fillStyle = '#00ffff'; g.fillText('GLITCH_SYS', 5, 52);
      g.fillStyle = '#ff2a55'; g.fillRect(4, 56, 56, 4);
    } else if (st === 'load') {
      g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#c0c0c0'; g.font = '6px monospace'; g.fillText('C:\\>format c:', 3, 10); g.fillText('Formateando...', 3, 20); g.strokeStyle = '#c0c0c0'; g.strokeRect(4.5, 32.5, 55, 9); g.fillStyle = '#0a8cff'; g.fillRect(6, 34, 36, 6);
    } else if (st === 'undo') {
      g.fillStyle = '#ece9d8'; g.fillRect(0, 0, 64, 64); win(0, 0, 64, 64, 'Deshacer'); g.fillStyle = '#0a49c8'; g.font = 'bold 22px Arial'; g.fillText('↶', 16, 42); g.font = 'bold 7px Arial'; g.fillText('Ctrl+Z', 15, 56);
    } else if (st === 'clippy') {
      g.fillStyle = '#ffffe1'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#000'; g.strokeRect(1.5, 1.5, 61, 61); g.fillStyle = '#000'; g.font = 'bold 6px Arial'; g.fillText('¿Necesitas', 7, 20); g.fillText('ayuda con', 7, 30); g.fillText('eso?', 7, 40);
      g.strokeStyle = '#8a929c'; g.lineWidth = 3; g.beginPath(); g.moveTo(46, 58); g.lineTo(46, 40); g.arc(51, 40, 5, Math.PI, 0); g.lineTo(56, 56); g.stroke(); g.lineWidth = 1;
    }
    sc.tex.needsUpdate = true; sc.drawn = st;
  }
  function addScreen(model) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const tex = new THREE.CanvasTexture(cv); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
    const mat = new THREE.MeshBasicMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(7.6 * PX, 7.6 * PX), mat); mesh.position.set(0, 4 * PX, 5.45 * PX); mesh.renderOrder = 8; model.head.add(mesh);
    model.screen = { mesh, ctx: cv.getContext('2d'), tex, mat, force: '', until: 0, drawn: '' }; mesh.visible = false;
  }
  function jlScreen(f, st, dur) { const sc = f.model && f.model.screen; if (sc) { sc.force = st; sc.until = D.G.time + dur; } }
  function jlForceScreen(f, st, seed = 0) {
    const m = f && f.model, sc = m && m.screen; if (!sc) return;
    if (st === 'desk' || !st) {
      sc.mesh.visible = false;
      if (m.jlRig && m.jlRig.groups.eyes_anchor) m.jlRig.groups.eyes_anchor.visible = true;
      return;
    }
    sc.mesh.visible = true;
    if (m.jlRig && m.jlRig.groups.eyes_anchor) m.jlRig.groups.eyes_anchor.visible = false;
    if (st === 'glitch' || sc.drawn !== st) jlDrawScreen(sc, st, seed);
  }
  const jlBirdTexCache = {};
  function jlSampleRows(rows, t) {
    const n = rows.length;
    if (!n) return null;
    if (n === 1 || t <= rows[0][0]) return rows[0];
    if (t >= rows[n - 1][0]) return rows[n - 1];
    let lo = 0, hi = n - 1;
    while (lo + 1 < hi) { const mid = (lo + hi) >> 1; if (rows[mid][0] <= t) lo = mid; else hi = mid; }
    const a = rows[lo], b = rows[lo + 1], dt = b[0] - a[0];
    if (dt <= 1e-6) return b;
    const u = (t - a[0]) / dt, out = new Array(a.length);
    out[0] = t;
    for (let i = 1; i < a.length; i++) out[i] = a[i] + (b[i] - a[i]) * u;
    return out;
  }
  function jlInIntervals(ivs, t) {
    if (!ivs) return false;
    for (let i = 0; i < ivs.length; i++) if (t >= ivs[i][0] && t < ivs[i][1]) return true;
    return false;
  }
  function jlEnsureBirdFace(m, imgUrl) {
    if (m.jlBirdFace) return m.jlBirdFace;
    let tex = jlBirdTexCache[imgUrl];
    if (!tex) {
      tex = jlBirdTexCache[imgUrl] = new THREE.TextureLoader().load(imgUrl);
      tex.magFilter = tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
    }
    const mat = new THREE.MeshBasicMaterial({
      map: tex, transparent: true, alphaTest: .05, depthWrite: false, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3
    });
    const sz = 8.64 * PX, geo = new THREE.PlaneGeometry(sz, sz);
    const p1 = new THREE.Mesh(geo, mat); p1.position.set(.5 * PX, 3.5 * PX, 4.95 * PX); p1.renderOrder = 9;
    const p2 = new THREE.Mesh(geo, mat); p2.position.set(-.5 * PX, 3.5 * PX, 4.95 * PX); p2.rotation.y = Math.PI; p2.renderOrder = 9;
    const g = new THREE.Group(); g.name = 'jl_birdbrain_face'; g.add(p1, p2); g.visible = false;
    m.head.add(g);
    m.jlBirdFace = g;
    return g;
  }
  function jlApplyBbsPose(g, restPos, tx, ty, tz, rx, ry, rz, sx, sy, sz, w, noFlip) {
    if (!g || !restPos) return;
    if (noFlip) {
      g.position.set(restPos.x + tx * PX * w, restPos.y + ty * PX * w, restPos.z + tz * PX * w);
      g.rotation.set(rx * w, ry * w, rz * w, 'ZYX');
    } else {
      g.position.set(restPos.x - tx * PX * w, restPos.y + ty * PX * w, restPos.z - tz * PX * w);
      g.rotation.set(-rx * w, ry * w, -rz * w, 'ZYX');
    }
    g.scale.set(1 + (sx - 1) * w, 1 + (sy - 1) * w, 1 + (sz - 1) * w);
  }
  function jlApplyEmoteRig(f, m, je) {
    const rig = m.jlRig, clip = je.clip, t = je.time, w = je.blend == null ? 1 : je.blend;
    if (!rig || !clip) return;
    if (clip.jlBbs && clip.jlBbs.samples && clip.jlBbs.samples.length) {
      // Reiniciar groups.body y scale de partes para que la animación nativa BBS no se duplique con R6.
      if (rig.groups.body && rig.rest.body) {
        rig.groups.body.position.copy(rig.rest.body);
        rig.groups.body.rotation.set(0, 0, 0);
        rig.groups.body.scale.set(1, 1, 1);
      }
      const row = jlSampleRows(clip.jlBbs.samples, t), bones = clip.jlBbs.bones;
      for (let bi = 0; bi < bones.length; bi++) {
        const bn = bones[bi], o = 1 + bi * 6;
        jlApplyBbsPose(rig.groups[bn], rig.rest[bn], row[o], row[o + 1], row[o + 2], row[o + 3], row[o + 4], row[o + 5], 1, 1, 1, w, bn === 'film_root');
      }
    }
    const jeEyes = clip.jlEyes;
    if (jeEyes) {
      if (m.screen) m.screen.mesh.visible = false;
      const faceVis = !!(jeEyes.faceVis && jlInIntervals(jeEyes.faceVis, t));
      const eyeVis = (!jeEyes.eyeVis || !jeEyes.eyeVis.length || jlInIntervals(jeEyes.eyeVis, t)) && !faceVis;
      if (rig.groups.eyes_anchor) rig.groups.eyes_anchor.visible = eyeVis;
      if (eyeVis && jeEyes.samples && jeEyes.samples.length) {
        const er = jlSampleRows(jeEyes.samples, t);
        jlApplyBbsPose(rig.groups.eyes_anchor, rig.rest.eyes_anchor, er[1], er[2], er[3], 0, 0, 0, 1, 1, 1, w);
        jlApplyBbsPose(rig.groups.eyes_pupil_l, rig.rest.eyes_pupil_l, er[4], er[5], er[6], er[7], er[8], er[9], er[10], er[11], er[12], w);
        jlApplyBbsPose(rig.groups.eyes_pupil_r, rig.rest.eyes_pupil_r, er[13], er[14], er[15], er[16], er[17], er[18], er[19], er[20], er[21], w);
      }
      if (faceVis) jlEnsureBirdFace(m, jeEyes.faceImg).visible = true;
      else if (m.jlBirdFace) m.jlBirdFace.visible = false;
    } else {
      if (m.jlBirdFace) m.jlBirdFace.visible = false;
      // emote sin ojos propios de Jesuluto: sus pupilas siguen las pupilas de la película (mismo movimiento en px)
      if (clip.eyes && f.eyeAnim && rig.groups.eyes_pupil_l) {
        if (m.screen) m.screen.mesh.visible = false;
        if (rig.groups.eyes_anchor) rig.groups.eyes_anchor.visible = true;
        const pl = f.eyeAnim.pupil_l || [0, 0, 1], pr = f.eyeAnim.pupil_r || [0, 0, 1];
        jlApplyBbsPose(rig.groups.eyes_pupil_l, rig.rest.eyes_pupil_l, -pl[0], pl[1], 0, 0, 0, 0, 1, pl[2], 1, w);
        jlApplyBbsPose(rig.groups.eyes_pupil_r, rig.rest.eyes_pupil_r, -pr[0], pr[1], 0, 0, 0, 0, 1, pr[2], 1, w);
      }
    }
  }
  function jlUpdateScreen(f, m) {
    const sc = m.screen; if (!sc) return;
    if (m.decal) m.decal.visible = false;
    const je = f._jlEmote;
    if (f.action && f.action.isEmote && je && je.action === f.action && m.jlRig) {
      jlApplyEmoteRig(f, m, je);
      return;
    }
    if (m.jlBirdFace) m.jlBirdFace.visible = false;
    const wantRaw = D.G.time < sc.until ? sc.force : f.awak > 0 ? 'glitch' : (f.alive && f.hp < f.maxHp * .3) ? 'error' : 'desk';
    const want = (m.jlGlitch && wantRaw === 'glitch') ? 'desk' : wantRaw;
    sc.mesh.visible = want !== 'desk';
    if (m.jlRig) m.jlRig.groups.eyes_anchor.visible = !sc.mesh.visible;
    if (want === 'glitch') {
      if ((sc.glTick = (sc.glTick || 0) - 1) <= 0 || sc.drawn !== 'glitch') {
        sc.glTick = 5;
        jlDrawScreen(sc, 'glitch', D.G.time * 7);
      }
    } else if (want !== 'desk' && sc.drawn !== want) jlDrawScreen(sc, want);
  }

  // ===== Escena 2D retro dentro de la cabeza CRT: Windows Office + Chibi Pixel-Art de Jesuluto asustado =====
  let JL_OFF = null;
  function jlEnsureOfficeCanvas() {
    if (JL_OFF) return JL_OFF;
    const wrap = document.createElement('div');
    wrap.id = 'jl-office-cine';
    const cv = document.createElement('canvas');
    cv.width = 320; cv.height = 180;
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    wrap.appendChild(cv);
    document.body.appendChild(wrap);
    JL_OFF = { wrap, cv, ctx, shown: false };
    return JL_OFF;
  }

  // Dibuja un Chibi Pixel-Art estilo Minecraft de Jesuluto (cabeza monitor naranja, hoodie naranja con cordones grises, pantalón negro, tenis blancos) ¡ASUSTADO!
  function drawChibiJesuluto(g, cx, cy, S, t, panic) {
    const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(cx + x * S), Math.round(cy + y * S), Math.ceil(w * S), Math.ceil(h * S)); };
    const shakeX = Math.sin(t * 48) * (1.2 + panic * 1.4);
    const hopY = -Math.abs(Math.sin(t * 17)) * (1.6 + panic * 1.4);
    const ox = shakeX / S, oy = hopY / S;
    const armFlail = Math.sin(t * 32) > 0 ? -1.4 : .4;

    // Sombra pixelada en el papel de Office
    px(-5 + ox * .3, 9.2, 10, 1.4, 'rgba(0,0,0,0.22)');

    // Piernas (pantalón negro + zapatillas blancas como la skin real de Jesuluto)
    px(-3 + ox, 5 + oy, 2.8, 3, '#181920');
    px(0.2 + ox, 5 + oy, 2.8, 3, '#111218');
    px(-3 + ox, 8 + oy, 2.8, 1.3, '#f3f5fa');
    px(0.2 + ox, 8 + oy, 2.8, 1.3, '#dde2ee');

    // Torso (hoodie naranja + cuello blanco + cordones gris oscuro)
    px(-3.5 + ox, 0.5 + oy, 7, 4.6, '#efa34c');
    px(-3.5 + ox, 0.5 + oy, 1.2, 4.6, '#d98934');
    px(2.3 + ox, 0.5 + oy, 1.2, 4.6, '#f6b868');
    px(-1.2 + ox, 0.5 + oy, 2.4, 0.9, '#e7ecf5');
    // Dos cordones grises característicos de Jesuluto
    px(-1.8 + ox, 0.8 + oy, 0.9, 2.9, '#444850');
    px(0.9 + ox, 0.8 + oy, 0.9, 3.4, '#444850');
    // Bolsillo canguro
    px(-2.2 + ox, 3.6 + oy, 4.4, 1.2, '#d88832');

    // Brazos levantados agitándose en pánico!
    px(-5.6 + ox, 0.2 + oy + armFlail, 2.1, 3.6, '#efa34c');
    px(-5.6 + ox, -0.5 + oy + armFlail, 2.1, 1.0, '#f3b784');
    px(3.5 + ox, 0.2 + oy - armFlail, 2.1, 3.6, '#f4ae5c');
    px(3.5 + ox, -0.5 + oy - armFlail, 2.1, 1.0, '#f3b784');

    // Cabeza Chibi gigante (monitor CRT naranja como en las capturas 5 y 6!)
    px(-5 + ox, -9.5 + oy, 10, 10, '#f2a44c');
    // Sombreado pixelado izquierdo/derecho del marco del monitor
    px(-5 + ox, -9.5 + oy, 1.2, 10, '#db8936');
    px(3.8 + ox, -9.5 + oy, 1.2, 10, '#ffbf6e');
    px(-5 + ox, -9.5 + oy, 10, 1.1, '#ffcb80');
    px(-5 + ox, -0.5 + oy, 10, 1.0, '#c77428');
    // Marco interior oscuro + pantalla CRT verde-oscuro / azulada asustada
    px(-3.6 + ox, -8.2 + oy, 7.2, 7.2, '#232c1d');
    px(-3.3 + ox, -7.9 + oy, 6.6, 6.6, panic > .72 && Math.sin(t * 50) > 0 ? '#0062c4' : '#2d3b22');

    // Ojos ENORMES de susto pixel art + pupilas temblando
    const eyeJit = Math.sin(t * 42) * .35;
    if (panic > .82 && Math.floor(t * 16) % 2 === 0) {
      // Ojos > < en máximo pánico
      px(-2.8 + ox, -6.4 + oy, 1.6, 0.7, '#7dff4d');
      px(-2.0 + ox, -5.7 + oy, 0.9, 0.7, '#7dff4d');
      px(-2.8 + ox, -5.0 + oy, 1.6, 0.7, '#7dff4d');
      px(1.2 + ox, -6.4 + oy, 1.6, 0.7, '#7dff4d');
      px(1.1 + ox, -5.7 + oy, 0.9, 0.7, '#7dff4d');
      px(1.2 + ox, -5.0 + oy, 1.6, 0.7, '#7dff4d');
    } else {
      // Ojos blancos grandotes O_O con brillo verde CRT
      px(-2.8 + ox, -6.9 + oy, 2.2, 2.5, '#ffffff');
      px(0.6 + ox, -6.9 + oy, 2.2, 2.5, '#ffffff');
      px(-2.1 + ox + eyeJit, -6.1 + oy, 0.9, 1.0, '#101418');
      px(1.3 + ox + eyeJit, -6.1 + oy, 0.9, 1.0, '#101418');
      // Cejas inclinadas de terror
      px(-2.9 + ox, -7.5 + oy, 2.0, 0.5, '#7dff4d');
      px(0.9 + ox, -7.5 + oy, 2.0, 0.5, '#7dff4d');
    }
    // Boquita abierta gritando / temblando
    const mH = 1.1 + (Math.sin(t * 36) > 0 ? .6 : 0);
    px(-1.2 + ox, -3.7 + oy, 2.4, mH, '#0f160c');
    px(-0.8 + ox, -3.4 + oy, 1.6, mH * .55, '#68ff46');

    // Gotitas pixel art de sudor celeste volando del monitor
    const sw = (t * 4.5) % 1;
    px(4.8 + ox + sw * 2.2, -8.5 + oy + sw * 3.2, 0.9, 1.4, '#5ce6ff');
    px(-6.2 + ox - sw * 1.8, -7.2 + oy + sw * 2.8, 0.9, 1.4, '#5ce6ff');
    // Líneas de susto / signos "!!" arriba de la cabeza
    if (Math.floor(t * 14) % 2 === 0) {
      px(-1.5 + ox, -12.6 + oy, 0.9, 2.0, '#ff2a55');
      px(-1.5 + ox, -10.2 + oy, 0.9, 0.7, '#ff2a55');
      px(0.6 + ox, -12.6 + oy, 0.9, 2.0, '#ff2a55');
      px(0.6 + ox, -10.2 + oy, 0.9, 0.7, '#ff2a55');
    }
  }

  function drawPixelWindow(g, x, y, w, h, title, msg1, msg2, isWarn) {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 2, y + 2, w, h);
    g.fillStyle = '#ece9d8'; g.fillRect(x, y, w, h);
    g.fillStyle = '#0a49c8'; g.fillRect(x, y, w, 10);
    g.strokeStyle = '#0a389e'; g.lineWidth = 1; g.strokeRect(x + .5, y + .5, w - 1, h - 1);
    g.fillStyle = '#fff'; g.font = 'bold 6px monospace'; g.fillText(title, x + 3, y + 7);
    g.fillStyle = '#e0431e'; g.fillRect(x + w - 9, y + 2, 7, 6);
    g.fillStyle = '#fff'; g.fillText('x', x + w - 7, y + 7);
    // Icono rojo/amarillo pixel
    g.fillStyle = isWarn ? '#f2c230' : '#e03a3a';
    g.fillRect(x + 5, y + 15, 11, 11);
    g.fillStyle = '#fff'; g.font = 'bold 8px monospace'; g.fillText(isWarn ? '!' : 'X', x + 8, y + 23);
    g.fillStyle = '#111'; g.font = '6px monospace'; g.fillText(msg1, x + 20, y + 20); g.fillText(msg2, x + 20, y + 28);
    g.fillStyle = '#d4d0c0'; g.fillRect(x + w / 2 - 14, y + h - 10, 28, 7);
    g.strokeStyle = '#666'; g.strokeRect(x + w / 2 - 13.5, y + h - 9.5, 27, 6);
    g.fillStyle = '#000'; g.font = '5px monospace'; g.fillText('OK', x + w / 2 - 4, y + h - 5);
  }

  function drawPixelClippy(g, x, y, t) {
    const bob = Math.sin(t * 14) * 2;
    const yy = Math.round(y + bob);
    // Globo amarillo de Office
    g.fillStyle = '#ffffd6'; g.fillRect(x - 76, yy - 24, 92, 20);
    g.strokeStyle = '#222'; g.lineWidth = 1; g.strokeRect(x - 75.5, yy - 23.5, 91, 19);
    g.fillStyle = '#111'; g.font = 'bold 5.5px monospace';
    g.fillText(t < .8 ? 'Parece que estas' : 'ACTIVANDO MODO', x - 72, yy - 15);
    g.fillText(t < .8 ? 'crasheando! :D' : 'GLITCH_SYS.EXE!', x - 72, yy - 8);
    // Cuerpo de Clippy pixel art
    g.strokeStyle = '#2c3340'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(x, yy + 22); g.lineTo(x, yy + 4); g.arc(x + 6, yy + 4, 6, Math.PI, 0); g.lineTo(x + 12, yy + 18); g.stroke();
    g.strokeStyle = '#cfd7e3'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x, yy + 22); g.lineTo(x, yy + 4); g.arc(x + 6, yy + 4, 6, Math.PI, 0); g.lineTo(x + 12, yy + 18); g.stroke();
    // Ojos maliciosos / enojados
    g.fillStyle = '#fff'; g.fillRect(x + 1, yy + 3, 4, 5); g.fillRect(x + 7, yy + 3, 4, 5);
    g.fillStyle = '#111'; g.fillRect(x + 3, yy + 5, 2, 2); g.fillRect(x + 8, yy + 5, 2, 2);
    g.fillStyle = '#111'; g.fillRect(x + 1, yy + 2, 4, 1); g.fillRect(x + 7, yy + 2, 4, 1);
  }

  function jlOfficeOverlay(t, dur = 1.55) {
    const o = jlEnsureOfficeCanvas();
    if (!o.shown) { o.shown = true; o.wrap.classList.add('show'); }
    const g = o.ctx, W = 320, H = 180;
    const u = clamp(t / dur, 0, 1);
    const panic = clamp(t / (dur * .72), 0, 1);
    g.imageSmoothingEnabled = false;

    // 1. Fondo Windows XP Bliss pixel-art
    const sky = g.createLinearGradient(0, 0, 0, 118);
    sky.addColorStop(0, '#2a7be0'); sky.addColorStop(1, '#9ad3ff');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    // Nubes pixeladas
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.fillRect(28, 16, 36, 8); g.fillRect(36, 11, 22, 6);
    g.fillRect(235, 22, 44, 8); g.fillRect(245, 16, 24, 6);
    // Colina verde XP
    g.fillStyle = '#48a12d'; g.beginPath(); g.moveTo(0, 165); g.quadraticCurveTo(95, 92, 210, 128); g.quadraticCurveTo(270, 146, W, 116); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
    g.fillStyle = '#62bd3e'; g.fillRect(0, 146, W, 20);

    // Iconos de escritorio a la izquierda
    const drawIcon = (ix, iy, col, lbl) => {
      g.fillStyle = col; g.fillRect(ix, iy, 12, 11); g.fillStyle = '#fff'; g.fillRect(ix + 2, iy + 2, 8, 5);
      g.fillStyle = '#fff'; g.font = '5px monospace'; g.fillText(lbl, ix - 2, iy + 18);
    };
    drawIcon(10, 14, '#3a7ce8', 'Mi PC');
    drawIcon(10, 42, '#f0c430', 'Office');
    drawIcon(10, 70, '#d93838', 'ERROR!');

    // 2. Ventana principal de Microsoft Office Word (centrada)
    const wx = 42, wy = 14, ww = 236, wh = 142;
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(wx + 3, wy + 3, ww, wh);
    g.fillStyle = '#ece9d8'; g.fillRect(wx, wy, ww, wh);
    g.strokeStyle = '#0a49c8'; g.lineWidth = 2; g.strokeRect(wx, wy, ww, wh);
    // Barra de título azul Office
    const tb = g.createLinearGradient(wx, wy, wx + ww, wy);
    tb.addColorStop(0, '#0a246a'); tb.addColorStop(.55, '#2b6ae0'); tb.addColorStop(1, '#5ca0ff');
    g.fillStyle = tb; g.fillRect(wx + 1, wy + 1, ww - 2, 13);
    g.fillStyle = '#ffffff'; g.font = 'bold 7px monospace';
    g.fillText('W  Microsoft Word - JESULUTO_CEREBRO.doc', wx + 5, wy + 10);
    g.fillStyle = '#e0431e'; g.fillRect(wx + ww - 13, wy + 3, 10, 9);
    g.fillStyle = '#fff'; g.fillText('x', wx + ww - 10, wy + 10);
    // Barra de menú + herramientas de Office
    g.fillStyle = '#e4e0ce'; g.fillRect(wx + 2, wy + 14, ww - 4, 18);
    g.fillStyle = '#222'; g.font = '5.5px monospace'; g.fillText('Archivo  Edicion  Ver  Insertar  Formato  Ayuda', wx + 6, wy + 21);
    g.fillStyle = '#c8c3b0'; g.fillRect(wx + 4, wy + 24, ww - 8, 7);
    for (let bi = 0; bi < 10; bi++) {
      g.fillStyle = bi === 4 ? '#e03a3a' : bi === 5 ? '#0a6ad6' : '#f8f6ee';
      g.fillRect(wx + 7 + bi * 14, wy + 25, 10, 5);
    }
    // Hoja blanca de Word con código de error escribiéndose loco
    g.fillStyle = '#9aa0a8'; g.fillRect(wx + 2, wy + 32, ww - 4, wh - 34);
    g.fillStyle = '#ffffff'; g.fillRect(wx + 14, wy + 35, ww - 28, wh - 40);
    g.strokeStyle = '#777'; g.lineWidth = 1; g.strokeRect(wx + 14.5, wy + 35.5, ww - 29, wh - 41);

    // Texto frenético de errores en la hoja detrás del Chibi
    const lines = [
      'C:\\JESULUTO\\CEREBRO.EXE > FATAL_ERR',
      'ERROR 0x0000007B: MEMORIA DESBORDADA',
      'WARN: CLIPPY_AI OVERLOAD 999%',
      'AYUDA!! NO RESPONDE!! ERROR ERROR',
      'GLITCH_CORE.DLL -> CORRUPT_SECTOR',
    ];
    const shownLines = Math.min(lines.length, 1 + Math.floor(t * 7));
    for (let li = 0; li < shownLines; li++) {
      g.fillStyle = li % 2 ? '#cc1f2f' : '#1a4fb8';
      g.font = '5.5px monospace';
      g.fillText(lines[li], wx + 20, wy + 45 + li * 9);
    }
    // Cursor parpadeante de Word
    if (Math.floor(t * 10) % 2 === 0) {
      g.fillStyle = '#000'; g.fillRect(wx + 168, wy + 39 + (shownLines - 1) * 9, 2, 7);
    }

    // 3. CHIBI PIXEL-ART DE JESULUTO ASUSTADO en el centro de la hoja de Word!
    drawChibiJesuluto(g, W * .5, wy + 102, 3.6, t, panic);

    // 4. Ventanas de error retro en cascada invadiendo alrededor del Chibi
    const popups = [
      [0.16, 16, 26, 94, 42, 'Error critico', 'ERROR 0x00007B', 'CEREBRO.EXE', false],
      [0.32, 208, 22, 98, 42, 'Advertencia', 'CPU AL 999%!', 'Sobrecalentado', true],
      [0.48, 24, 92, 96, 42, 'CLIPPY.EXE', 'Error fatal en', 'Windows Office', false],
      [0.64, 198, 86, 102, 42, 'Error critico', 'NO RESPONDE!!', 'Reiniciando...', false],
      [0.80, 62, 18, 92, 40, 'SISTEMA', '0xDEAD_BEEF', 'GLITCH ACTIVO', true],
      [0.94, 170, 38, 96, 40, 'FATAL', 'BSOD INMINENTE', 'JESULUTO.SYS', false],
    ];
    for (const p of popups) {
      if (t >= p[0]) {
        const jx = (t > 1.0 && Math.random() < .35) ? rand(-3, 3) : 0;
        drawPixelWindow(g, p[1] + jx, p[2], p[3], p[4], p[5], p[6], p[7], p[8]);
      }
    }

    // 5. Pixel-Art Clippy apareciendo en la esquina inferior derecha
    if (t >= .28) {
      drawPixelClippy(g, 286, 128, t);
    }

    // 6. Barra de tareas clásica Windows XP
    g.fillStyle = '#245edb'; g.fillRect(0, H - 16, W, 16);
    g.fillStyle = '#3c9a3a'; g.fillRect(0, H - 16, 44, 16);
    g.fillStyle = '#fff'; g.font = 'bold 7px monospace'; g.fillText('Inicio', 8, H - 6);
    g.fillStyle = '#1b47b3'; g.fillRect(48, H - 14, 92, 12);
    g.fillStyle = '#fff'; g.font = '5.5px monospace'; g.fillText('W CEREBRO.doc', 52, H - 6);
    g.fillStyle = '#1382e8'; g.fillRect(W - 44, H - 16, 44, 16);
    g.fillStyle = '#fff'; g.font = 'bold 6px monospace'; g.fillText(t > 1.0 ? 'ERR!' : '00:00', W - 36, H - 6);

    // 7. Clímax final dentro de la cabeza (t > 1.18s): sobrecarga BSOD + glitch RGB para salir disparado al mundo 3D!
    if (t > 1.16) {
      const ov = clamp((t - 1.16) / Math.max(.08, dur - 1.16), 0, 1);
      if (ov > .35) {
        g.fillStyle = `rgba(0,115,220,${clamp((ov - .35) * 1.45, 0, .94)})`;
        g.fillRect(0, 0, W, H);
        g.fillStyle = '#ffffff'; g.font = 'bold 34px monospace'; g.fillText(':(', 28, 66);
        g.font = 'bold 9px monospace'; g.fillText('JESULUTO.SYS -> MODO GLITCH 100%', 28, 96);
        g.font = '7px monospace'; g.fillText('STOP CODE: OVERLOAD_ERROR_0x0000007B', 28, 114);
      }
      // Cortes horizontales RGB glitch
      for (let i = 0; i < 14; i++) {
        const sy = Math.floor(Math.random() * H), sh = 2 + Math.floor(Math.random() * 10);
        g.fillStyle = i % 3 === 0 ? 'rgba(0,255,255,0.65)' : i % 3 === 1 ? 'rgba(255,0,220,0.65)' : 'rgba(255,255,255,0.85)';
        g.fillRect(0, sy, W, sh);
      }
      // Flash blanco/cian en los últimos instantes del salto de vuelta al 3D
      if (ov > .82) {
        g.fillStyle = `rgba(180,245,255,${(ov - .82) / .18})`;
        g.fillRect(0, 0, W, H);
      }
    }

    // 8. Scanlines sutiles CRT + viñeta de monitor (estamos DENTRO de su cabeza!)
    g.fillStyle = 'rgba(0,0,0,0.14)';
    for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 1);
    // Flash azul rápido de entrada al monitor (primeros 0.14s)
    if (u < .10) {
      g.fillStyle = `rgba(0,140,255,${1 - u / .10})`;
      g.fillRect(0, 0, W, H);
    }
  }
  function jlOfficeHide() {
    if (JL_OFF && JL_OFF.shown) {
      JL_OFF.shown = false;
      JL_OFF.wrap.classList.remove('show');
    }
  }

  // --- Clippy: el asistente de Office, de mascota; ataca solo y obedece sus habilidades
  function drawClippy(g, mood) {
    g.clearRect(0, 0, 192, 256);
    const wire = () => { g.beginPath(); g.moveTo(72, 222); g.lineTo(72, 100); g.bezierCurveTo(72, 42, 152, 42, 152, 100); g.lineTo(152, 190); g.bezierCurveTo(152, 232, 100, 232, 100, 190); g.lineTo(100, 108); g.bezierCurveTo(100, 84, 128, 84, 128, 108); g.lineTo(128, 170); };
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = '#2a2f3a'; g.lineWidth = 24; wire(); g.stroke();
    g.strokeStyle = '#b9c2cd'; g.lineWidth = 15; wire(); g.stroke();
    g.strokeStyle = '#f4f7fb'; g.lineWidth = 4; g.save(); g.translate(-3, -2); wire(); g.stroke(); g.restore();
    const eye = (x, y) => { g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, 17, 21, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#111'; g.beginPath(); g.ellipse(x + 3, y + 3, 6, 8, 0, 0, TAU); g.fill(); };
    eye(94, 108); eye(132, 108);
    g.strokeStyle = '#111'; g.lineWidth = 5;
    g.beginPath(); if (mood === 'angry') { g.moveTo(76, 76); g.lineTo(106, 90); g.moveTo(150, 76); g.lineTo(120, 90); } else { g.moveTo(78, 82); g.quadraticCurveTo(94, 68, 108, 80); g.moveTo(118, 80); g.quadraticCurveTo(132, 68, 148, 82); } g.stroke();
  }
  function makeClippy(owner) {
    const g = new THREE.Group(), cv = document.createElement('canvas'); cv.width = 192; cv.height = 256; const ctx = cv.getContext('2d'); drawClippy(ctx, 'happy');
    const tex = new THREE.CanvasTexture(cv), mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide }), body = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.4), mat);
    const bc = document.createElement('canvas'); bc.width = 256; bc.height = 96; const bctx = bc.getContext('2d', { willReadFrequently: true }), btex = new THREE.CanvasTexture(bc);
    const bmat = new THREE.MeshBasicMaterial({ map: btex, transparent: true, depthWrite: false, side: THREE.DoubleSide }), bub = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .9), bmat); bub.position.set(0, 1.25, 0); bub.visible = false;
    g.add(body, bub);
    return { owner, g, body, bub, ctx, tex, mat, bmat, bctx, btex, mood: 'happy', pos: new V3(), ov: null, sc: 1, cd: 1.5, say(t, fromNet = false) { if (!fromNet && !D.clippySpeak(this.owner, t)) return false; this.sayT = Math.max(2.4, D.CHARACTER_VOICE_DURATION[D.CLIPPY_VOICES[t]?.clip] || 0); const c = this.bctx; c.clearRect(0, 0, 256, 96); c.fillStyle = '#ffffe1'; c.fillRect(2, 2, 252, 70); c.strokeStyle = '#000'; c.lineWidth = 3; c.strokeRect(2, 2, 252, 70); c.fillStyle = '#ffffe1'; c.beginPath(); c.moveTo(110, 70); c.lineTo(128, 94); c.lineTo(138, 70); c.fill(); c.stroke(); c.fillRect(112, 68, 24, 5); c.fillStyle = '#000'; c.font = 'bold 17px Tahoma,Arial,sans-serif'; c.textAlign = 'center'; const w = t.split(' '); let l1 = '', l2 = ''; for (const x of w) (l1.length < 17 ? l1 += (l1 ? ' ' : '') + x : l2 += (l2 ? ' ' : '') + x); c.fillText(l1, 128, l2 ? 30 : 42); if (l2) c.fillText(l2, 128, 54); this.btex.needsUpdate = true; this.bub.visible = true; }, sayT: 0 };
  }
  function disposeClippy(c) { scene.remove(c.g); c.body.geometry.dispose(); c.bub.geometry.dispose(); c.mat.dispose(); c.bmat.dispose(); c.tex.dispose(); c.btex.dispose(); }
  const JL_QUOTES = ['¿Necesitas ayuda?', '¡Parece que estás peleando!', '¿Quieres que lo haga por ti?', 'Parece que vas perdiendo…', '¿Guardo los cambios?'];
  const _jv = new V3();
  function updateJesuluto(f, m, dt, T) {
    if (!f.ch.screenHead) return;
    jlUpdateScreen(f, m);
    if (!f.remote && f.alive) { f.jlHistT = (f.jlHistT || 0) - dt; if (f.jlHistT <= 0) { f.jlHistT = .1; const h = f.jlHist || (f.jlHist = []); h.push({ x: f.pos.x, y: f.pos.y, z: f.pos.z, hp: f.hp }); if (h.length > 31) h.shift(); } }
    let c = f.clippy;
    if (!c) { if (!f.alive) return; c = f.clippy = makeClippy(f); c.pos.set(f.pos.x + 1.2, f.pos.y + 2.2, f.pos.z); scene.add(c.g); if (!f.remote) c.say('¡Hola! Soy Clippy'); }
    if (f.pendingClippyVoice) { if (f.pendingClippyVoice.until > performance.now()) c.say(f.pendingClippyVoice.text, true); f.pendingClippyVoice = null; }
    c.g.visible = f.alive;
    if (c.ov && D.G.time > c.ov.until) c.ov = null;
    const R = rightOf(f.yaw), F = fwd(f.yaw), awk = f.awak > 0, fury = D.G.time < (f.jlFury || 0);
    const tgt = c.ov ? c.ov.pos() : _jv.set(f.pos.x + R.x * 1.35 - F.x * .2, f.pos.y + 2.35 + Math.sin(T * 2.2) * .18, f.pos.z + R.z * 1.35 - F.z * .2);
    c.pos.lerp(tgt, 1 - Math.exp(-dt * (c.ov ? 10 : 5)));
    const wantSc = c.ov ? c.ov.sc : awk ? 1.5 : fury ? 1.25 : 1; c.sc += (wantSc - c.sc) * (1 - Math.exp(-dt * 6));
    c.g.position.copy(c.pos); c.g.scale.setScalar(c.sc); c.g.quaternion.copy(camera.quaternion); c.g.rotation.z += Math.sin(T * 3) * .04;
    const mood = c.ov ? c.ov.mood || 'angry' : (fury || c.angryT > 0) ? 'angry' : 'happy';
    if (c.mood !== mood) { c.mood = mood; drawClippy(c.ctx, mood); c.tex.needsUpdate = true; }
    c.angryT = (c.angryT || 0) - dt;
    if (c.sayT > 0) { c.sayT -= dt; if (c.sayT <= 0) c.bub.visible = false; }
    else if (!f.remote && f.alive && Math.random() < dt * .06) c.say(JL_QUOTES[Math.random() * JL_QUOTES.length | 0]);
    jlGlitch(f, m, dt, T);
  }
  function clippyAssist(f, t) {
    const c = f.clippy; if (!c || !f.alive || c.ov || f.remote) return;
    const fury = D.G.time < (f.jlFury || 0), awk = f.awak > 0, cd = fury ? .4 : awk ? .8 : 1.6;
    if (D.G.time - (c.lastAssist || 0) < cd) return; c.lastAssist = D.G.time; c.angryT = .3;
    const q = D.chestOf(t), dmg = fury ? 2.4 : awk ? 2.1 : 1.5;
    D.spawnProj(f, Math.atan2(q.x - c.pos.x, q.z - c.pos.z), { from: c.pos.clone(), color: '#cfd6df', speed: 36, size: .22, long: 1.4, homing: 3, range: 22, onHit: g => D.applyHit(f, g, { dmg, stun: .2, kb: 2, color: '#00b4ff', noAssist: true }) });
    D.sfx('zap', c.pos, .4);
    if (typeof D.animeNeedles === 'function') D.animeNeedles(c.pos.clone(), '#00d4ff', { n: 4, speed: 9, len: .75, dur: .18 });
    else burst(c.pos.clone(), 5, '#cfd6df', 4, .12, .25, 0);
    if (Math.random() < .2) c.say(JL_QUOTES[Math.random() * JL_QUOTES.length | 0]);
  }

  // Aura glitcheada anime del despertar: barras RGB corruptas, agujas eléctricas cian/magenta y mini ventanas 3D de error
  function jlGlitch(f, m, dt, T, forceOn = false) {
    const on = forceOn || (f.alive && f.awak > 0);
    if (!m.glitch) {
      if (!on) return;
      const g = new THREE.Group(), geo = new THREE.BoxGeometry(1, 1, 1);
      const mats = [0x00ffff, 0xff00dd, 0x0088ff, 0xffffff].map(c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .78, blending: THREE.AdditiveBlending, depthWrite: false }));
      const bars = [];
      for (let i = 0; i < 24; i++) { const b = new THREE.Mesh(geo, mats[i % 4]); g.add(b); bars.push(b); }
      g.position.y = 1.0; m.root.add(g); m.glitch = { g, bars, mats, t: 0, popT: 0 };
    }
    const gl = m.glitch; gl.g.visible = on; if (!on) { m.root.scale.x = 1; return; }
    gl.t -= dt;
    if (gl.t <= 0) {
      gl.t = .045 + Math.random() * .065;
      for (const b of gl.bars) {
        b.visible = Math.random() < .78;
        b.scale.set(.25 + Math.random() * 1.35, .035 + Math.random() * .11, .08 + Math.random() * .26);
        b.position.set((Math.random() - .5) * 1.85, (Math.random() - .5) * 2.35, (Math.random() - .5) * 1.15);
      }
      gl.sx = Math.random() < .38 ? 1 + (Math.random() - .5) * .28 : 1;
    }
    m.root.scale.x = gl.sx || 1;
    if (Math.random() < (m.jlGlitch ? .10 : .20)) { const col = Math.random() < .5 ? 0x00ffff : 0xff00dd; const s = m.jlGlitch ? .18 : .55; for (const mt of m.mats) if (mt.emissive) mt.emissive.setHex(col).multiplyScalar(s); }
    if (typeof D.animeNeedles === 'function' && Math.random() < dt * 16) {
      const a = rand(0, TAU), r = rand(.3, 1.1);
      D.animeNeedles(new V3(f.pos.x + Math.cos(a) * r, f.pos.y + rand(.2, 1.9), f.pos.z + Math.sin(a) * r), Math.random() < .4 ? '#ff2ae0' : '#00d4ff', { n: 1, dir: new V3(0, 1, 0), speed: 10, len: .95, spread: .35, dur: .22 });
    }
    gl.popT = (gl.popT || 0) - dt;
    if (gl.popT <= 0) {
      gl.popT = forceOn ? .14 : .55 + Math.random() * .55;
      const a = rand(0, TAU), r = rand(.95, 1.65);
      jlSpawnErrorPopup3D(new V3(f.pos.x + Math.cos(a) * r, f.pos.y + rand(.6, 2.1), f.pos.z + Math.sin(a) * r), { scale: rand(.32, .52), dur: .55, quiet: true });
    }
    if (Math.random() < dt * 42) emit(f.pos.x + rand(-.7, .7), f.pos.y + rand(0, 2.1), f.pos.z + rand(-.7, .7), rand(-1.2, 1.2), rand(1.2, 3.6), rand(-1.2, 1.2), ['#00ffff', '#ff00dd', '#0095ff', '#ffffff'][Math.random() * 4 | 0], .13, .34, 0, 1);
  }

  // Estilos CSS de la escena Office Chibi + cascada retro
  const JL_CSS = document.createElement('style');
  JL_CSS.textContent = `#jlfx{position:fixed;inset:0;z-index:60;pointer-events:none;overflow:hidden}
.jlwin{position:absolute;width:236px;background:#ece9d8;border:2px solid #0a49c8;box-shadow:4px 4px 0 #0007;font:12px Tahoma,Arial,sans-serif;color:#000;animation:jlpop .12s ease-out}
.jlwin .t{background:linear-gradient(90deg,#0a246a,#2f6edb 55%,#5a9bff);color:#fff;font-weight:bold;padding:3px 6px;display:flex;justify-content:space-between}
.jlwin .t b{background:#e0431e;padding:0 5px;border:1px solid #fff}
.jlwin .b{display:flex;gap:10px;align-items:center;padding:12px}
.jlwin .b i{font-style:normal;background:#e03a3a;color:#fff;border-radius:50%;width:30px;height:30px;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:18px;flex:none}
.jlwin .k{margin:0 12px 10px;text-align:center}.jlwin .k span{display:inline-block;background:#d8d4c2;border:2px outset #fff;padding:2px 18px}
#jlbsod{position:fixed;inset:0;z-index:61;background:#0078d7;color:#fff;pointer-events:none;font-family:"Segoe UI",Tahoma,Arial,sans-serif;display:none;padding:9vh 8vw;opacity:0;transition:opacity .15s}
#jlbsod .s{font-size:min(22vh,180px);line-height:1}#jlbsod p{font-size:min(4.2vh,34px);max-width:70vw;margin:18px 0}#jlbsod small{font-size:min(2.6vh,20px);opacity:.9}
#jl-office-cine{position:fixed;inset:0;z-index:70;pointer-events:none;display:none;background:#040814;align-items:center;justify-content:center;overflow:hidden}
#jl-office-cine.show{display:flex}
#jl-office-cine canvas{width:100vw;height:100vh;object-fit:cover;image-rendering:pixelated;image-rendering:crisp-edges;box-shadow:inset 0 0 90px rgba(0,20,60,.85)}
@keyframes jlpop{from{transform:scale(.6);opacity:0}to{transform:scale(1);opacity:1}}`;
  document.head.appendChild(JL_CSS);

  function jlErrorCascade(self) {
    let fx = document.getElementById('jlfx'); if (!fx) { fx = document.createElement('div'); fx.id = 'jlfx'; document.body.appendChild(fx); }
    const texts = ['Se ha producido un error fatal en CLIPPY.EXE', 'Windows no puede encontrar «Ganar.exe»', 'El sistema ha dejado de responder', '¿Guardar los cambios en «Tu vida»?', 'Memoria insuficiente (0x0000007B)', 'Actualizando… no apagues el equipo'];
    const n = self ? 18 : 6;
    for (let i = 0; i < n; i++) setTimeout(() => {
      const w = document.createElement('div'); w.className = 'jlwin'; w.style.left = Math.random() * (innerWidth - 250) + 'px'; w.style.top = Math.random() * (innerHeight - 140) + 'px';
      w.innerHTML = `<div class="t"><span>${i % 3 ? 'Error crítico' : 'Advertencia'}</span><b>×</b></div><div class="b"><i>✕</i><span>${texts[i % texts.length]}</span></div><div class="k"><span>Aceptar</span></div>`;
      fx.appendChild(w); setTimeout(() => w.remove(), 2400);
    }, i * (self ? 85 : 140));
    if (self) setTimeout(() => {
      let b = document.getElementById('jlbsod'); if (!b) { b = document.createElement('div'); b.id = 'jlbsod'; b.innerHTML = '<div class="s">:(</div><p>Tu PC tuvo un problema y necesita reiniciarse. Solo estamos recopilando información sobre el error y luego reiniciaremos por ti.</p><small>Código de detención: CLIPPY_IS_WATCHING<br>Qué falló: JESULUTO.SYS</small>'; document.body.appendChild(b); }
      b.style.display = 'block'; requestAnimationFrame(() => { b.style.opacity = '1'; }); setTimeout(() => { b.style.opacity = '0'; setTimeout(() => { b.style.display = 'none'; }, 200); }, 1000);
    }, 1500);
  }

  function jlAwaken(f, fromCine = false) {
    if (!f.ch.bsod) return;
    if (!f.model || !f.model.jlGlitch) jlScreen(f, 'glitch', 3.5);
    if (f.clippy) f.clippy.say('¡PANTALLA AZUL!');
    if (!fromCine) {
      D.explode(f, D.chestOf(f), 7, { dmg: 8, kb: 12, up: 6, ragdoll: .6, color: '#0095ff', guardBreak: true, hitstop: .1, shake: .5 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        jlSpawnErrorPopup3D(new V3(f.pos.x + Math.cos(a) * 1.8, f.pos.y + rand(.8, 2.2), f.pos.z + Math.sin(a) * 1.8), { vel: new V3(Math.cos(a) * 3.5, rand(1.2, 2.8), Math.sin(a) * 3.5), scale: rand(.55, .9), dur: .95 });
      }
      popText(D.chestOf(f), '¡PANTALLA AZUL!', '#3aa0ff', 28);
      if (D.involvesPlayerNear(f)) jlErrorCascade(f === D.G.player);
    }
  }

  return { JL_CSS, JL_QUOTES, JL_TEX, JL_WIN_GEO, _jv, addScreen, clippyAssist, disposeClippy, drawClippy, jlAwaken, jlBarTex, jlDialogTex, jlDrawScreen, jlErrorCascade, jlFallWindow, jlForceScreen, jlGlitch, jlLaunchWindow, jlOfficeHide, jlOfficeOverlay, jlScreen, jlSpawnErrorPopup3D, jlUpdateScreen, jlWinMat, makeClippy, updateJesuluto };
};
