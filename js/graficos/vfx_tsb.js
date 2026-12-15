// VFX estilo Roblox battlegrounds (TSB): EFECTOS 2D EN CAPAS CON FLIPBOOKS.
// En Roblox estos efectos son imágenes dibujadas a mano (hojas de cuadros / spritesheets) que se reproducen
// como dibujos animados en BillboardGui o partículas que siempre miran a la cámara, apiladas en capas
// (destello central, onda de choque, cortes, destellos, humo, anillo en el suelo...) con tiempos distintos.
// Aquí se hace igual: cada hoja de cuadros se DIBUJA POR CÓDIGO en un canvas (sin texturas ajenas) con estilo
// cel-shading anime (relleno plano por bandas de color, bordes dentados, se "rompe" al desaparecer) y se
// reproduce a 20 cuadros/s ("on twos", como el anime) en sprites que miran a la cámara.
//
//  · explosion(p, o)  capas: destello central + 2 ondas tipo portal + onda en el suelo + cortes en media luna
//                     + destellos en rombo + humo dibujado + columna de luz + cuadros de impacto.  (SOLO ULTIS)
//  · mangaHit(p, o)   estrella de impacto manga que aparece de golpe y se queda apagándose a gris.  (SOLO ULTIS)
//  · halo(f)          halo naranja en media luna girando sobre la cabeza mientras está despertado.
// game.js crea el módulo: CF_GRAFICOS.crearVfxTsb({ scene, camera, V3, get G(), impactFrame, camPunch, haloFor })
// y llama update(dt, peleadores) cada cuadro.
window.CF_GRAFICOS = window.CF_GRAFICOS || {};

window.CF_GRAFICOS.crearVfxTsb = function crearVfxTsb(D) {
  'use strict';
  const { scene, camera, V3 } = D;   // G se lee al usarlo (D.G): todavía no existe cuando se crea el módulo
  const FPS = 20;
  const LIVE = [];
  const HALOS = new Map();
  // emisor estilo Roblox (capas de ParticleEmitter con curvas, drag y flipbooks)
  const EM = (window.CF_GRAFICOS && CF_GRAFICOS.crearEmisorRbx) ? CF_GRAFICOS.crearEmisorRbx({ scene, camera }) : { emit() { }, update() { } };
  window.CF_RBX_EM = EM;

  // ---------- paletas (bandas de color del cel-shading: borde, medio, núcleo) ----------
  const PAL = {
    tsb:  { rim: '#ff2d6f', mid: '#ff7ad1', core: '#bff7ff', hot: '#ffffff', fire: '#ff5a2a', fire2: '#ffc04a', ink: '#2a0f2e', smoke: '#5b5470', smoke2: '#8a83a3' },
    redbird: { rim: '#ff1e3c', mid: '#ff6a5a', core: '#ffe2d6', hot: '#ffffff', fire: '#ff5a2a', fire2: '#ffc04a', ink: '#2a0a10', smoke: '#54464b', smoke2: '#857579' },
    gato: { rim:'#1fd16a', mid:'#3ddc84', core:'#d8ffe8', hot:'#ffffff', fire:'#ffd54f', fire2:'#fff3c4', ink:'#06220f', smoke:'#3f4a44', smoke2:'#6f7c74' },
    javi: { rim: '#1d6dff', mid: '#38c8ff', core: '#c9fbff', hot: '#ffffff', fire: '#ffb21e', fire2: '#fff07a', ink: '#0b1a3a', smoke: '#46546e', smoke2: '#7f8daa' },
  };

  // ---------- utilidades de dibujo ----------
  function seeded(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function jagged(x, cx, cy, n, rIn, rOut, rnd, wob) {   // estrella dentada (puntas irregulares, como trazada a mano)
    x.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = i / (n * 2) * Math.PI * 2 + (wob ? (rnd() - .5) * wob : 0);
      const r = i % 2 === 0 ? rOut * (.72 + rnd() * .5) : rIn * (.85 + rnd() * .3);
      const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
      i ? x.lineTo(px, py) : x.moveTo(px, py);
    }
    x.closePath();
  }
  function erode(x, cx, cy, size, amount, rnd) {   // agujeros que comen la forma al desaparecer (disolución anime)
    if (amount <= 0) return;
    x.save(); x.globalCompositeOperation = 'destination-out';
    const n = Math.round(6 + amount * 26);
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, d = rnd() * size * .5, r = size * (.03 + amount * .12) * (.5 + rnd());
      x.beginPath(); x.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r, 0, Math.PI * 2); x.fill();
    }
    x.restore();
  }
  function star4(x, cx, cy, r, col) {
    x.fillStyle = col; x.beginPath();
    x.moveTo(cx, cy - r); x.quadraticCurveTo(cx, cy, cx + r, cy); x.quadraticCurveTo(cx, cy, cx, cy + r);
    x.quadraticCurveTo(cx, cy, cx - r, cy); x.quadraticCurveTo(cx, cy, cx, cy - r); x.fill();
  }

  // ---------- hojas de cuadros (flipbooks) dibujadas por código ----------
  const SHEETS = new Map();
  function sheet(key, frames, cols, size, draw) {
    if (SHEETS.has(key)) return SHEETS.get(key);
    const rows = Math.ceil(frames / cols);
    const c = document.createElement('canvas'); c.width = cols * size; c.height = rows * size;
    const x = c.getContext('2d');
    for (let i = 0; i < frames; i++) {
      x.save();
      x.beginPath(); x.rect((i % cols) * size, Math.floor(i / cols) * size, size, size); x.clip();
      draw(x, i, frames, (i % cols) * size, Math.floor(i / cols) * size, size);
      x.restore();
    }
    const tex = new THREE.CanvasTexture(c);
    if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
    const S = { tex, frames, cols, rows };
    SHEETS.set(key, S);
    return S;
  }
  const ease = k => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);

  // destello central: estrella dentada de 3 bandas (borde, medio, núcleo blanco) que crece y se rompe
  function burstSheet(pk) {
    const P = PAL[pk];
    return sheet('burst_' + pk, 10, 5, 256, (x, i, n, X, Y, S) => {
      const u = i / (n - 1), cx = X + S / 2, cy = Y + S / 2, rnd = seeded(7 + i * 3);
      const R = S * (.2 + .27 * ease(u * 1.4));
      x.shadowColor = P.rim; x.shadowBlur = 18;
      x.fillStyle = P.rim; jagged(x, cx, cy, 14, R * .62, R, seeded(11), .12); x.fill();
      x.shadowBlur = 0;
      x.fillStyle = P.mid; jagged(x, cx, cy, 12, R * .5, R * .8, seeded(23), .1); x.fill();
      x.fillStyle = P.core; jagged(x, cx, cy, 10, R * .36, R * .58, seeded(31), .08); x.fill();
      x.fillStyle = P.hot; x.beginPath(); x.arc(cx, cy, R * .3 * (1 - u * .6), 0, Math.PI * 2); x.fill();
      erode(x, cx, cy, R * 2, Math.max(0, (u - .45) / .55), rnd);
    });
  }
  // onda de choque: anillo dentado que se abre y se adelgaza (se usa vertical tipo portal y en el suelo)
  function shockSheet(pk) {
    const P = PAL[pk];
    return sheet('shock_' + pk, 8, 4, 256, (x, i, n, X, Y, S) => {
      const u = i / (n - 1), cx = X + S / 2, cy = Y + S / 2, rnd = seeded(41 + i);
      const R = S * (.16 + .31 * ease(u)), th = S * (.09 * (1 - u) + .015);
      x.lineJoin = 'round';
      x.strokeStyle = P.rim; x.lineWidth = th * 1.8; x.shadowColor = P.rim; x.shadowBlur = 12;
      x.beginPath(); for (let k = 0; k <= 48; k++) { const a = k / 48 * Math.PI * 2, r = R + (rnd() - .5) * th * .9; k ? x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : x.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.stroke();
      x.shadowBlur = 0; x.strokeStyle = P.hot; x.lineWidth = th * .7;
      x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.stroke();
      erode(x, cx, cy, R * 2.2, Math.max(0, (u - .55) / .45) * .7, rnd);
    });
  }
  // corte en media luna (barrido de energía)
  function slashSheet(pk) {
    const P = PAL[pk];
    return sheet('slash_' + pk, 8, 4, 256, (x, i, n, X, Y, S) => {
      const u = i / (n - 1), cx = X + S / 2, cy = Y + S / 2;
      const sweep = Math.PI * (.35 + 1.15 * ease(u * 1.6)), a0 = -Math.PI * .9, R = S * .4, w = S * .11 * (1 - u * .7);
      const grad = x.createLinearGradient(X, cy, X + S, cy);
      grad.addColorStop(0, P.fire); grad.addColorStop(.5, P.fire2); grad.addColorStop(1, P.hot);
      x.fillStyle = grad;
      x.beginPath(); x.arc(cx, cy, R, a0, a0 + sweep); x.arc(cx + w * .7, cy - w * .3, R - w, a0 + sweep, a0, true); x.closePath(); x.fill();
      x.strokeStyle = P.rim; x.lineWidth = 3; x.stroke();
      if (u > .5) erode(x, cx, cy, S * .9, (u - .5) / .5 * .8, seeded(77 + i));
    });
  }
  // destello en rombo (aparece, brilla y se cierra)
  function sparkSheet(pk) {
    const P = PAL[pk];
    return sheet('spark_' + pk, 6, 6, 128, (x, i, n, X, Y, S) => {
      const u = i / (n - 1), k = u < .4 ? u / .4 : 1 - (u - .4) / .6, cx = X + S / 2, cy = Y + S / 2;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, S / 2);
      g.addColorStop(0, 'rgba(255,255,255,' + (.8 * k) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(X, Y, S, S);
      star4(x, cx, cy, S * .46 * k, P.mid); star4(x, cx, cy, S * .3 * k, P.hot);
    });
  }
  // humo dibujado: bolas grises con sombra plana abajo y contorno, que se inflan y se deshacen
  function smokeSheet(pk) {
    const P = PAL[pk];
    return sheet('smoke_' + pk, 8, 4, 256, (x, i, n, X, Y, S) => {
      const u = i / (n - 1), cx = X + S / 2, cy = Y + S * .58, rnd = seeded(91);
      const blobs = [];
      for (let b = 0; b < 6; b++) blobs.push([cx + (rnd() - .5) * S * .45, cy + (rnd() - .5) * S * .25, S * (.12 + rnd() * .09) * (.6 + .7 * ease(u))]);
      x.fillStyle = P.ink; blobs.forEach(([bx, by, r]) => { x.beginPath(); x.arc(bx, by, r + 4, 0, Math.PI * 2); x.fill(); });
      x.fillStyle = P.smoke2; blobs.forEach(([bx, by, r]) => { x.beginPath(); x.arc(bx, by, r, 0, Math.PI * 2); x.fill(); });
      x.fillStyle = P.smoke; blobs.forEach(([bx, by, r]) => { x.beginPath(); x.arc(bx, by + r * .35, r * .8, 0, Math.PI); x.fill(); });
      erode(x, cx, cy, S * .8, Math.max(0, (u - .35) / .65), seeded(93 + i));
    });
  }
  // estrella de impacto manga: aparece de golpe, se queda blanca y se apaga a gris con rayitas
  const MANGA = sheet('manga', 10, 5, 384, (x, i, n, X, Y, S) => {
    const cx = X + S / 2, cy = Y + S / 2, pop = i === 0 ? .7 : 1;
    const gray = i < 3 ? 255 : Math.round(255 - (i - 2) / (n - 3) * 150);
    const col = 'rgb(' + gray + ',' + gray + ',' + Math.min(255, gray + 6) + ')';
    x.shadowColor = 'rgba(255,255,255,.95)'; x.shadowBlur = 22;
    x.fillStyle = col; jagged(x, cx, cy, 26, S * .17 * pop, S * .46 * pop, seeded(5), .06); x.fill();
    x.shadowBlur = 0; x.strokeStyle = '#ffffff'; x.lineWidth = 6; x.stroke();
    x.strokeStyle = 'rgba(120,125,140,.6)'; x.lineWidth = 3; const rnd = seeded(9);
    for (let k = 0; k < 10; k++) { const a = rnd() * 6.28, r0 = S * (.05 + rnd() * .05), r1 = r0 + S * (.07 + rnd() * .09); x.beginPath(); x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); x.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); x.stroke(); }
  });

  // ---------- reproductor de flipbooks (sprites que miran a la cámara) ----------
  function flip(S, o) {
    const map = S.tex.clone(); map.needsUpdate = true;
    map.repeat.set(1 / S.cols, 1 / S.rows);
    const mat = new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, depthTest: o.depthTest !== false, fog: false, toneMapped: false,
      blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, rotation: o.rot || 0, opacity: o.opacity != null ? o.opacity : 1 });
    const sp = new THREE.Sprite(mat);
    sp.position.copy(o.pos); sp.scale.set(o.size * (o.sx || 1), o.size * (o.sy || 1), 1); sp.renderOrder = o.order || 8;
    sp.visible = false;
    scene.add(sp);
    const fps = o.fps || FPS, hold = o.hold || 0;
    LIVE.push({ obj: sp, t: -(o.delay || 0), life: S.frames / fps + hold, upd(t) {
      if (t < 0) return;
      sp.visible = true;
      const f = Math.min(S.frames - 1, Math.floor(t * fps));
      map.offset.set((f % S.cols) / S.cols, 1 - (Math.floor(f / S.cols) + 1) / S.rows);
      if (o.vel) sp.position.addScaledVector(o.vel, 1 / 60);
      if (o.spin) mat.rotation += o.spin / 60;
      if (o.grow) sp.scale.multiplyScalar(1 + o.grow / 60);
    } });
    return sp;
  }
  // flipbook plano (onda en el suelo)
  function flipFlat(S, o) {
    const map = S.tex.clone(); map.needsUpdate = true; map.repeat.set(1 / S.cols, 1 / S.rows);
    const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    m.rotation.x = -Math.PI / 2; m.position.copy(o.pos); m.scale.set(o.size, o.size, 1); m.renderOrder = 7; m.visible = false;
    scene.add(m);
    const fps = o.fps || FPS;
    LIVE.push({ obj: m, t: -(o.delay || 0), life: S.frames / fps, upd(t) {
      if (t < 0) return; m.visible = true;
      const f = Math.min(S.frames - 1, Math.floor(t * fps));
      map.offset.set((f % S.cols) / S.cols, 1 - (Math.floor(f / S.cols) + 1) / S.rows);
    } });
  }

  // ---------- cuadros de impacto ----------
  let overlay = null;
  function blackSparkFrame(ms) {
    if (!overlay) {
      overlay = document.createElement('canvas');
      overlay.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:40;display:none';
      document.body.appendChild(overlay);
    }
    const w = overlay.width = Math.min(960, innerWidth), h = overlay.height = Math.round(w * innerHeight / innerWidth);
    const x = overlay.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) star4(x, Math.random() * w, Math.random() * h, 4 + Math.random() * 14, '#fff');
    overlay.style.display = 'block';
    clearTimeout(overlay._t); overlay._t = setTimeout(() => { overlay.style.display = 'none'; }, ms);
  }
  function impactFrames(col) {
    blackSparkFrame(55);
    setTimeout(() => { try { D.impactFrame && D.impactFrame(col || '#38e8ff', .08); } catch (e) { } }, 60);
  }

  // ---------- EXPLOSIÓN EN CAPAS (solo ultis) ----------
  function explosion(p, o = {}) {
    const s = o.scale || 1, pk = PAL[o.pal] ? o.pal : 'tsb';
    const C = new V3(p.x, p.y + 1.1 * s, p.z);
    if (o.frames !== false) impactFrames(o.frameCol);
    const B = burstSheet(pk), SH = shockSheet(pk), SL = slashSheet(pk), SP = sparkSheet(pk), SM = smokeSheet(pk);
    // 1) destello central (por delante de todo, como dibujado encima)
    flip(B, { pos: C, size: 4.6 * s, depthTest: false, order: 11, fps: 18 });
    // 2) dos ondas verticales tipo portal (un poco estiradas a lo alto), desfasadas
    flip(SH, { pos: C, size: 4.2 * s, sy: 1.35, depthTest: false, order: 10, delay: .02 });
    flip(SH, { pos: C, size: 5.4 * s, sy: 1.3, depthTest: false, order: 10, delay: .14, opacity: .85 });
    // 3) onda en el suelo
    flipFlat(SH, { pos: new V3(p.x, p.y + .06, p.z), size: 8 * s, delay: .03 });
    // 4) cortes en media luna girando alrededor
    for (let i = 0; i < 4; i++) flip(SL, { pos: C.clone().add(new V3((Math.random() - .5) * .8 * s, (Math.random() - .5) * .9 * s, (Math.random() - .5) * .8 * s)),
      size: (3 + Math.random() * 1.4) * s, rot: Math.random() * 6.28, spin: (Math.random() < .5 ? -1 : 1) * 3, order: 9, delay: .04 + i * .07 });
    // 5) destellos en rombo alrededor
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * 6.28, r = (1.2 + Math.random() * 2) * s;
      flip(SP, { pos: new V3(C.x + Math.cos(a) * r, C.y + (Math.random() - .3) * 2.4 * s, C.z + Math.sin(a) * r), size: (.6 + Math.random() * .7) * s, add: true, order: 12, delay: Math.random() * .8, fps: 16 });
    }
    // 6) humo dibujado en la base que sube despacio
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * 6.28 + Math.random() * .5, r = (1.4 + Math.random() * 1.2) * s;
      flip(SM, { pos: new V3(p.x + Math.cos(a) * r, p.y + .5 * s, p.z + Math.sin(a) * r), size: (1.4 + Math.random() * .7) * s, opacity: .85, order: 6, delay: .12 + Math.random() * .2, fps: 12,
        vel: new V3(Math.cos(a) * 1.2, .9, Math.sin(a) * 1.2) });
    }
    // 7) columna de luz que sube
    const P = PAL[pk];
    const col = new THREE.Mesh(new THREE.CylinderGeometry(.8, 1, 1, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: P.mid, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }));
    col.position.set(p.x, p.y, p.z); scene.add(col);
    LIVE.push({ obj: col, t: 0, life: 1.3, upd(t) {
      const u = (t - .3) / 1.0;
      if (u < 0) { col.visible = false; return; }
      col.visible = true;
      col.scale.set(s * (1 - .5 * u), 9 * s * ease(u * 2), s * (1 - .5 * u)); col.position.y = p.y + col.scale.y / 2;
      col.material.opacity = .7 * (u < .2 ? u / .2 : 1 - (u - .2) / .8);
    } });
    // capas de emisores al estilo de los packs de Roblox
    const pr = o.pal === 'javi' ? 'javi' : null;
    // efectos copiados 1:1 del .rbxl (tools/vfx/rbxl_a_vfx.py); si faltan los datos, recetas a mano
    const G0 = new V3(p.x, p.y + .08, p.z);
    if (!(EM.play && EM.play('explosions_boom_1', C, { scale: s * .8, pal: pr }))) EM.emit('boom', C, { scale: s * .85, pal: pr });
    if (!(EM.play && EM.play('hit_wind', C, { scale: s * 1.1, pal: pr }))) EM.emit('hitWind', C, { scale: s * 1.1, pal: pr });
    if (!(EM.play && EM.play('craterdust', G0, { scale: s }))) EM.emit('crater', G0, { scale: s });
    if (!(EM.play && EM.play('elec', C, { scale: s * 1.2, pal: pr, delay: .05 }))) EM.emit('elec', C, { scale: s * 1.2, pal: pr, delay: .05 });
    EM.emit('ground', G0, { scale: s * .55, pal: pr });
    const G = D.G;
    if (G) { G.linesI = Math.max(G.linesI || 0, 1); G.shake = Math.max(G.shake || 0, .45 * Math.min(1.4, s)); }
    if (D.camPunch) D.camPunch(.55, Math.random() < .5 ? 1 : -1);
  }

  // ---------- ESTRELLA DE IMPACTO MANGA (solo ultis) ----------
  let lastManga = 0;
  function mangaHit(p, o = {}) {
    const now = performance.now();
    if (now - lastManga < (o.cd != null ? o.cd : 280)) return;
    lastManga = now;
    const toCam = camera.position.clone().sub(p).normalize();
    flip(MANGA, { pos: p.clone().addScaledVector(toCam, .6), size: 3.6 * (o.scale || 1), rot: Math.random() * 6.28, depthTest: false, order: 12, fps: 12, hold: .1 });
    if (o.frame !== false) { try { D.impactFrame && D.impactFrame('#ffffff', .07); } catch (e) { } }
  }

  // ---------- HALO NARANJA ----------
  function makeHalo() {
    const g = new THREE.Group();
    const m1 = new THREE.MeshBasicMaterial({ color: 0xff9a12, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
    const m2 = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
    const arc = new THREE.Mesh(new THREE.TorusGeometry(.36, .055, 8, 48, Math.PI * 1.65), m1);
    const core = new THREE.Mesh(new THREE.TorusGeometry(.36, .02, 6, 48, Math.PI * 1.65), m2);
    arc.rotation.x = core.rotation.x = Math.PI / 2;
    g.add(arc); g.add(core); scene.add(g);
    return g;
  }
  function updateHalos(dt, fighters) {
    if (!D.haloFor) return;
    const seen = new Set();
    for (const f of fighters) {
      if (!f.model || !f.model.head || !D.haloFor(f) || !f.model.root.visible) continue;
      seen.add(f);
      let h = HALOS.get(f);
      if (!h) { h = makeHalo(); h.userData.t = 0; HALOS.set(f, h); }
      h.userData.t += dt;
      const hp = f.model.head.getWorldPosition(new V3());
      h.position.set(hp.x, hp.y + .78 + Math.sin(h.userData.t * 2.2) * .03, hp.z);
      h.rotation.set(.35 * Math.sin(h.userData.t * .9), h.userData.t * 2.4, .25 * Math.cos(h.userData.t * .7));
      h.scale.setScalar(Math.min(1, h.userData.t / .3));
    }
    for (const [f, h] of HALOS) if (!seen.has(f)) { scene.remove(h); h.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); HALOS.delete(f); }
  }

  function update(dt, fighters) {
    for (let i = LIVE.length - 1; i >= 0; i--) {
      const L = LIVE[i];
      L.t += dt;
      try { L.upd(L.t); } catch (e) { }
      if (L.t >= L.life) {
        scene.remove(L.obj);
        if (L.obj.geometry) L.obj.geometry.dispose();
        if (L.obj.material) { if (L.obj.material.map) L.obj.material.map.dispose(); L.obj.material.dispose(); }
        LIVE.splice(i, 1);
      }
    }
    try { updateHalos(dt, fighters || []); } catch (e) { }
    try { EM.update(dt); } catch (e) { }
  }

  // ---------- impacto chico (cada lanza que se clava, golpes de ulti) ----------
  function small(p, o = {}) {
    const s = o.scale || 1, pk = PAL[o.pal] ? o.pal : 'tsb';
    const pr = o.pal === 'javi' ? 'javi' : null;
    const H = new V3(p.x, p.y + .6 * s, p.z), G0 = new V3(p.x, p.y + .06, p.z);
    if (!(EM.play && EM.play('hitfx', H, { scale: s * .5, pal: pr, count: .6 }))) EM.emit('hitWind', H, { scale: s * .5, pal: pr, count: .6 });
    if (!(EM.play && EM.play('craterdust', G0, { scale: s * .5, count: .5 }))) EM.emit('crater', G0, { scale: s * .5, count: .5 });
    EM.emit('ground', G0, { scale: s * .22, pal: pr });
    flip(shockSheet(pk), { pos: new V3(p.x, p.y + .5 * s, p.z), size: 2.2 * s, sy: 1.3, order: 10, fps: 24 });
    flipFlat(shockSheet(pk), { pos: new V3(p.x, p.y + .05, p.z), size: 3.2 * s, fps: 22 });
    for (let i = 0; i < 2; i++) flip(sparkSheet(pk), { pos: new V3(p.x + (Math.random() - .5) * 1.4 * s, p.y + (.4 + Math.random()) * s, p.z + (Math.random() - .5) * 1.4 * s), size: .8 * s, add: true, order: 12, delay: Math.random() * .15, fps: 18 });
  }

  // window.vfxRbx('boom') en consola local: prueba cualquier receta delante del jugador
  return { explosion, mangaHit, small, impactFrames, update, rbx: EM.emit, play: (n, p, o) => EM.play && EM.play(n, p, o), lista: () => (EM.lista ? EM.lista() : []), RECETAS: () => Object.keys(EM.RECIPES || {}) };
};
