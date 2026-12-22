// Expresiones faciales y caras
// Se separó de js/game.js. game.js crea el módulo en el mismo lugar donde estaba el código, pasándole lo que necesita.
window.CF_GRAFICOS = window.CF_GRAFICOS || {};

window.CF_GRAFICOS.crearExpresiones = function crearExpresiones(D) {
  'use strict';
  const { $, PX, camera, dist2d, fighterToonMaterial, rand, wrapA, yawTo } = D;

// ===== Expresiones procedurales: el juego encuentra ojos y boca en la cara de la skin y los redibuja =====
function copyCanvas(src) { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d', { willReadFrequently: true }).drawImage(src, 0, 0); return c; }
// Lee la cara combinando la capa base con la del sombrero (muchas skins dibujan ojos o anteojos ahí).
// Busca dos ojos simétricos; si no está segura, no toca los ojos (solo la boca, si la zona es piel).
function analyzeFace(base, hat) {
  const B = base.data, H = hat.data;
  const comp = (x, y) => { const i = (y * 8 + x) * 4; return H[i + 3] > 128 ? [H[i], H[i + 1], H[i + 2]] : [B[i], B[i + 1], B[i + 2]]; };
  const onHat = (x, y) => H[(y * 8 + x) * 4 + 3] > 128;
  const cnt = {}; let skinKey = null, skin = [200, 160, 130];
  for (let y = 3; y < 8; y++) for (let x = 1; x < 7; x++) { const p = comp(x, y), k = (p[0] >> 4) + '-' + (p[1] >> 4) + '-' + (p[2] >> 4); cnt[k] = (cnt[k] || 0) + 1; if (!skinKey || cnt[k] > cnt[skinKey]) { skinKey = k; skin = p; } }
  const dist = p => Math.abs(p[0] - skin[0]) + Math.abs(p[1] - skin[1]) + Math.abs(p[2] - skin[2]);
  const isSkin = (x, y) => x >= 0 && x < 8 && y >= 0 && y < 8 && dist(comp(x, y)) < 70;
  const hex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, v | 0)).toString(16).padStart(2, '0')).join('');
  const lid = hex(skin[0] * .86, skin[1] * .84, skin[2] * .84), line = hex(skin[0] * .45, skin[1] * .38, skin[2] * .36);
  let best = null;
  for (let y = 1; y <= 6; y++) {
    const xs = []; for (let x = 1; x < 7; x++) if (dist(comp(x, y)) > 80) xs.push(x);
    if (xs.length >= 6) { const vs = y >= 3 && y <= 5 ? 5 : 3.5; if (!best || best.score < vs) best = { score: vs, row: y, L: [], R: [], visor: true }; continue; }  // un visor a la altura de los ojos gana a una franja de pelo
    const L = xs.filter(x => x < 4 && xs.includes(7 - x)), R = L.map(x => 7 - x);   // solo pares simétricos
    if (!L.length) continue;
    const bright = xs.some(x => { const p = comp(x, y); return p[0] + p[1] + p[2] > 540; }), darkp = xs.some(x => { const p = comp(x, y); return p[0] + p[1] + p[2] < 200; });
    const score = 6 + L.length * 3 + (bright ? 3 : 0) + (darkp ? 2 : 0) + (y >= 3 && y <= 5 ? 2 : 0) - (xs.length - L.length * 2) * 2;
    if (!best || score > best.score) best = { score, row: y, L, R, visor: false };
  }
  const mouthRow = best && !best.visor ? Math.min(6, best.row + 2) : 6;
  const mouthOk = isSkin(3, mouthRow) && isSkin(4, mouthRow) && !onHat(3, mouthRow) && !onHat(4, mouthRow);
  if (!best || best.score < 9) return { ok: false, visor: !!(best && best.visor), row: best ? best.row : 4, L: [], R: [], lid, line, mouthRow, mouthOk };
  const tall = best.row < 7 && best.L.concat(best.R).every(x => dist(comp(x, best.row + 1)) > 80);
  return { ok: !best.visor, visor: best.visor, row: best.row, L: best.L, R: best.R, lid, line, tall, mouthRow, mouthOk, isSkin, onHat };
}
function setupFace(f, canvas, usePreset) {
  const g = canvas.getContext('2d');
  f.faceCtx = g; f.faceOrig = g.getImageData(8, 8, 8, 8); f.hatOrig = g.getImageData(40, 8, 8, 8);
  f.faceInfo = analyzeFace(f.faceOrig, f.hatOrig);
  f.faceKey = ''; f.blinkT = rand(1, 4);
  f.facePreset = usePreset ? faceCharId(f.ch) : null;
  f.ojosCF = usePreset ? null : ojosLeer(canvas); f.eyes3d = null;
}
function drawFace(f, eyes, mouth) {
  const g = f.faceCtx, I = f.faceInfo, y = I.row, dark = '#1d120c';
  g.putImageData(f.faceOrig, 8, 8); g.putImageData(f.hatOrig, 40, 8);
  // pinta en la capa base y, si la capa del sombrero tapa ese píxel, también ahí
  const P = (x, yy, c) => { if (x < 0 || x > 7 || yy < 0 || yy > 7) return; g.fillStyle = c; g.fillRect(8 + x, 8 + yy, 1, 1); if (I.onHat && I.onHat(x, yy)) g.fillRect(40 + x, 8 + yy, 1, 1); };
  const skinAt = (x, yy) => I.isSkin && I.isSkin(x, yy);
  if (I.ok) {
    for (const grp of [I.L, I.R]) {
      const inner = grp === I.L ? Math.max(...grp) : Math.min(...grp), outer = grp === I.L ? Math.min(...grp) : Math.max(...grp);
      const closeTo = c => { if (I.tall) { grp.forEach(x => { P(x, y, I.lid); P(x, y + 1, c); }); } else grp.forEach(x => P(x, y, c)); };
      if (eyes === 'closed') closeTo(I.line);
      else if (eyes === 'angry') { if (skinAt(outer, y - 1)) P(outer, y - 1, dark); if (skinAt(inner, y - 1)) P(inner, y - 1, dark); P(inner, y, dark); }
      else if (eyes === 'hurt') { closeTo(dark); if (skinAt(outer, y - 1)) P(outer, y - 1, dark); }
      else if (eyes === 'ko') { closeTo(dark); if (skinAt(outer, y - 1)) P(outer, y - 1, dark); if (skinAt(inner, y - 1)) P(inner, y - 1, dark); }
      else if (eyes === 'happy') { if (skinAt(outer, y - 1) && skinAt(inner, y - 1)) { grp.forEach(x => { P(x, y, I.lid); if (I.tall) P(x, y + 1, I.lid); P(x, y - 1, dark); }); } else closeTo(I.line); }
      else if (eyes === 'glow') grp.forEach(x => { P(x, y, '#ffffff'); if (I.tall) P(x, y + 1, f.ch ? f.ch.color : '#ffffff'); });
    }
  } else if (I.visor && (eyes === 'glow' || eyes === 'angry')) { for (let x = 1; x < 7; x++) P(x, y, eyes === 'glow' ? '#ffffff' : '#ff8a8a'); }
  if (mouth === 'open' && I.mouthOk) { const my = I.mouthRow; P(3, my, '#3b0d0d'); P(4, my, '#3b0d0d'); if (my < 7 && skinAt(3, my + 1)) { P(3, my + 1, '#7a2222'); P(4, my + 1, '#7a2222'); } }
  f.model.tex.needsUpdate = true;
}
// ===== Expresiones hechas a mano (editables desde el EDITOR DE EXPRESIONES) =====
// Los datos están en FACE_DEFAULTS (los genera tools/gen-faces.py). Lo que edites en el editor se guarda en el navegador.
const FACE_STATES = [
  ['blink', 'Parpadeo'], ['idle', 'Normal (sin cambios)'], ['attack', 'Atacando'], ['attackShout', 'Atacando (primeros 0,35 s; si no la elegís usa "Atacando")'], ['awaken', 'Despertar'],
  ['flourish', 'Lucimiento (si no la elegís usa "Feliz")'], ['block', 'Bloqueando'], ['hurt', 'Golpeado'], ['stun', 'Mareado o congelado'], ['grabbed', 'Agarrado'],
  ['ragdoll', 'Por los aires'], ['ko', 'K.O.'], ['happy', 'Feliz'], ['glow', 'Despierto (aura)'], ['lowhp', 'Poca vida'], ['victory', 'Victoria'],
  ['glanceL', 'Mirada a la izquierda'], ['glanceR', 'Mirada a la derecha'], ['glanceU', 'Mirada hacia arriba'], ['glanceD', 'Mirada hacia abajo'],
];
// si una situación no tiene expresión usa la "pariente" y, si tampoco, la de reposo (casi todos los ataques duran menos de 0,35 s: sin esto solo se vería "al empezar")
const FACE_FALLBACK = { attackShout: 'attack', flourish: 'happy' };
const FACE_LIB = {};
function loadFaceLib() {
  for (const id in FACE_DEFAULTS) FACE_LIB[id] = JSON.parse(JSON.stringify(FACE_DEFAULTS[id]));
  try {
    const saved = JSON.parse(localStorage.getItem('bsb_faces') || 'null');
    if (saved && saved.__v === FACE_VER) for (const id in saved) if (id !== '__v' && FACE_LIB[id] && saved[id] && Array.isArray(saved[id].exprs)) FACE_LIB[id] = saved[id];
  } catch (e) { }
  // los lentes de Javi ahora son un accesorio 3D (personajes/javi/Accesorios/lentes): se quitan de su cara guardada si seguían pintados
  try {
    const n = FACE_LIB.javi && FACE_LIB.javi.exprs.find(e => e.id === 'normal');
    if (n && n.grid[5] === 'wSSxzSSC') n.grid[5] = 'DSSDDSSD';
    if (n && n.grid[6] === 'DxzEEzCD') n.grid[6] = 'DDEEEEDD';
  } catch (e) { }
}
function refreshFaces() { for (const f of D.G.fighters) f.faceKey = ''; if (D.SH.fig) D.SH.fig.faceKey = ''; }
function saveFaceLib() { try { localStorage.setItem('bsb_faces', JSON.stringify(Object.assign({ __v: FACE_VER }, FACE_LIB))); } catch (e) { } refreshFaces(); }
const faceCharId = ch => Object.keys(D.CHARS).find(k => D.CHARS[k] === ch);
// pinta una expresión hecha a mano encima de la cara original (en la capa base y, si hay sombrero opaco ahí, también en esa)
// celdas que ocupan los ojos de la skin (dos filas), para taparlos con piel cuando hay una imagen encima
function faceEyeCells(I) {
  const cols = I.ok ? I.L.concat(I.R) : (I.visor ? [1, 2, 3, 4, 5, 6] : [1, 2, 5, 6]), cells = [];
  for (const x of cols) { cells.push([x, I.row]); if (I.row < 7) cells.push([x, I.row + 1]); }
  return cells;
}
function paintFacePreset(f, id) {
  const g = f.faceCtx, lib = FACE_LIB[f.facePreset]; g.putImageData(f.faceOrig, 8, 8); g.putImageData(f.hatOrig, 40, 8);
  const nm = lib && lib.exprs.find(e => e.id === 'normal'), ex = lib && lib.exprs.find(e => e.id === id), op = lib && lib.exprs.find(e => e.id === 'open');
  // una imagen que NO tapa los ojos (lágrimas, rubor, vena...) va sobre los ojos normales ("Ojos abiertos"), no sobre la cara sin ojos
  const keepEyes = !!(ex && ex.img && ex.img.hideEyes === false && op && ex !== op && ex !== nm);
  for (const L of [nm, keepEyes ? op : null, ex !== nm ? ex : null]) {
    if (!L) continue;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const c = L.grid[y][x]; if (c === '.') continue;
      const col = c === 'G' ? (f.ch ? f.ch.color : '#ffffff') : lib.pal[c]; if (!col) continue;
      g.fillStyle = col; g.fillRect(8 + x, 8 + y, 1, 1);
      if (f.hatOrig.data[(y * 8 + x) * 4 + 3] > 128) g.fillRect(40 + x, 8 + y, 1, 1);
    }
  }
  const imgx = (ex && ex.img) || (!ex && nm && nm.img) || null;
  if (imgx && imgx.hideEyes !== false && f.faceInfo) {
    // con una imagen de ojos encima, la piel tapa los ojos de la textura: se toma el color de la piel entre los ojos
    const I = f.faceInfo, hat = x => f.hatOrig.data[(I.row * 8 + x) * 4 + 3] > 128, sd = (hat(3) ? g.getImageData(43, 8 + I.row, 1, 1) : g.getImageData(11, 8 + I.row, 1, 1)).data;
    g.fillStyle = 'rgb(' + sd[0] + ',' + sd[1] + ',' + sd[2] + ')';
    for (const [x, y] of faceEyeCells(I)) { g.fillRect(8 + x, 8 + y, 1, 1); if (f.hatOrig.data[(y * 8 + x) * 4 + 3] > 128) g.fillRect(40 + x, 8 + y, 1, 1); }
  }
  setFaceDecal(f, imgx);
  f.model.tex.needsUpdate = true;
}
// situación del juego → nombre de estado (después el editor decide qué expresión usa cada estado)
function faceState(f, dt) {
  if (f.choreFace) return (f._faceSt = f.choreFace);   // cinemáticas: la expresión viene marcada en la animación
  if (f.remote && f.net && typeof f.net.fc === 'string' && f.net.fc) return (f._faceSt = f.net.fc);
  const a = f.action;
  let st = 'idle';
  if (f.alive === false) st = 'ko';
  else if (f.hurtT > 0 || f.flashT > .04) st = 'hurt';
  else if (f.grabbed || f.forcePose) st = 'grabbed';
  else if (f.ragdoll > 0) st = 'ragdoll';
  else if (f.stun > 0 || f.frozen > 0) st = 'stun';
  else if (a && a.name === 'awaken') st = 'awaken';
  else if (a && a.name === 'flourish') st = a.t > .55 ? 'flourish' : 'happy';
  else if (a && !['stow', 'draw'].includes(a.name)) st = f.awak > 0 ? 'glow' : (a.t < .35 ? 'attackShout' : 'attack');
  else if (f.blocking) st = 'block';
  else if (f.victory) st = 'victory';
  else {
    // mirada que se pasea: mira hacia el rival más cercano o, si no hay, hacia un lado, arriba o abajo (los dummies no siguen con la mirada)
    if (f.dummy) {
      f.glance = null;
    } else {
      f.glanceT = (f.glanceT == null ? rand(2, 5) : f.glanceT) - dt;
      if (f.glance) { f.glanceLeft -= dt; if (f.glanceLeft <= 0) f.glance = null; }
      else if (f.glanceT <= 0) {
        f.glanceT = rand(2.5, 6); f.glanceLeft = rand(.6, 1);
        let tg = null, bd = 14;
        if (f.pos && f.alive) for (const g of D.enemiesOf(f)) { const d = dist2d(f, g); if (d < bd) { bd = d; tg = g; } }
        f.glance = tg ? (wrapA(yawTo(f, tg) - f.yaw) > 0 ? 'glanceR' : 'glanceL') : ['glanceL', 'glanceR', 'glanceU', 'glanceD'][Math.random() * 4 | 0];
      }
    }
    if (f.blinkT < 0) st = 'blink';
    else if (f.glance) st = f.glance;
    else if (f.awak > 0) st = 'glow';
    else if (f.hp < f.maxHp * .25) st = 'lowhp';
  }
  f._faceSt = st;
  return st;
}
/* FACE_DATA_BEGIN */
const FACE_VER = 6;
const FACE_DEFAULTS = {"javi":{"pal":{"S":"#f3cbba","T":"#e0a590","K":"#3c302d","W":"#dedaf3","A":"#a3c6f8","B":"#576a95","X":"#ffffff","m":"#6b1f1f","p":"#e49a8c","r":"#e8707a","b":"#7cc4ff","y":"#d7f0ff","c":"#ff4d4d","d":"#576a95","e":"#a3c6f8","f":"#a3c6f8","g":"#3c302d","h":"#3c302d","j":"#dedaf3","i":"#50372c","k":"#9f6b48","l":"#b27a54","n":"#634131","o":"#a9734e","q":"#df9d82","s":"#875d40","t":"#f0beaa","u":"#674934","v":"#b8b5d9","w":"#eeae41","x":"#f5c749","z":"#e7b631","C":"#d4823c","D":"#f2cfad","E":"#f7d9b9","F":"#ff4d4d","H":"#dedaf3"},"exprs":[{"id":"normal","label":"Normal (cara sin ojos)","grid":["iklnklli","ollkkllo","okkqqkko","stttttts","uSSSSSSu","DSSDDSSD","DDEEEEDD","DDEEEEDD"]},{"id":"open","label":"Ojos abiertos (los de siempre)","grid":["........","........","........","........",".Hh..hH.",".fd..df.","........","........"]},{"id":"blink","label":"Parpadeo","grid":["........","........","........","........",".SS..SS.",".KK..KK.","........","........"]},{"id":"ko","label":"K.O.","grid":["........","........","........",".K....K.",".SK..KS.",".KS..SK.","........","........"]},{"id":"lookL","label":"Mira a la izquierda","grid":["........","........","........","........",".Kj..KW.",".BA..BA.","........","........"]},{"id":"lookR","label":"Mira a la derecha","grid":["........","........","........","........",".WK..WK.",".AB..AB.","........","........"]},{"id":"lookU","label":"Mira arriba","grid":["........","........","........","........",".jK..Kj.",".ed..de.","........","........"]},{"id":"lookD","label":"Mira abajo","grid":["........","........","........","........",".jW..jj.",".eK..Ke.","........","........"]},{"id":"spiral","label":"Ojos de remolino","grid":["........","........","........","........","........","........","........","........"],"img":{"kind":"preset","id":"spiral","fit":{"s":1,"ox":0,"oy":0},"hideEyes":true}},{"id":"kawaii","label":"Ojos kawaii","grid":["........","........","........","........","........","........","........","........"],"img":{"kind":"preset","id":"kawaii","hideEyes":true,"fit":{"s":1,"ox":0,"oy":0}}},{"id":"sparkle","label":"Ojos brillantes","grid":["........","........","........","........","........","........","........","........"],"img":{"kind":"preset","id":"sparkle","hideEyes":true,"fit":{"s":1,"ox":0,"oy":0}}},{"id":"hearts","label":"Ojos de corazón","grid":["........","........","........","........","........","........","........","........"],"img":{"kind":"preset","id":"hearts","hideEyes":true,"fit":{"s":1,"ox":0,"oy":0}}},{"id":"stars","label":"Ojos de estrella","grid":["........","........","........","........","........","........","........","........"],"img":{"kind":"preset","id":"stars","hideEyes":true,"fit":{"s":1,"ox":0,"oy":0}}},{"id":"cat","label":"Ojos de gato","grid":["........","........","........","........","........","........","........","........"],"img":{"kind":"preset","id":"cat","hideEyes":true,"fit":{"s":1,"ox":0,"oy":0}}},{"id":"money","label":"Ojos de dinero","grid":["........","........","........","........","........","........","........","........"],"img":{"kind":"preset","id":"money","hideEyes":true,"fit":{"s":1,"ox":0,"oy":0}}},{"id":"fire","label":"Ojos de fuego","grid":["........","........","........","........","........","........","........","........"],"img":{"kind":"preset","id":"fire","hideEyes":true,"fit":{"s":1,"ox":0,"oy":0}}},{"id":"rage","label":"Ojos furiosos","grid":["........","........","........","........","........","........","........","........"],"img":{"kind":"preset","id":"rage","hideEyes":true,"fit":{"s":1,"ox":0,"oy":0}}},{"id":"orbit","label":"Mareado (estrellitas)","grid":["........","........","........","........","........","........","........","........"],"img":{"kind":"preset","id":"orbit","hideEyes":true,"fit":{"s":1,"ox":0,"oy":0}}},{"id":"sleepy","label":"Dormido (Zzz)","grid":["........","........","........","........","........","........","........","........"],"img":{"kind":"preset","id":"sleepy","hideEyes":true,"fit":{"s":1,"ox":0,"oy":0}}},{"id":"cry","label":"Llorando a mares","grid":["........","........","........","........",".Hh..hH.",".fd..df.","........","........"],"img":{"kind":"preset","id":"tears","hideEyes":false,"fit":{"s":1,"ox":0,"oy":0}}}],"use":{"blink":"blink","ko":"ko","glanceL":"lookL","glanceR":"lookR","glanceU":"lookU","glanceD":"lookD","idle":"open"}},"gato":{"pal":{"S":"#f3bdab","T":"#d99f8e","K":"#2e2728","W":"#ece6e6","A":"#958387","B":"#403334","X":"#ffffff","m":"#6b1f1f","p":"#e5a69b","r":"#e8707a","b":"#7cc4ff","y":"#d7f0ff","c":"#84292d","d":"#e5d2d2","e":"#efefef","f":"#d0b8bc","g":"#4c3b3b","h":"#362c2e","i":"#bbb0b1","j":"#fdd6c1","k":"#584643","l":"#ffffff","n":"#958387","o":"#958387","q":"#584643","s":"#2e2728","t":"#f3bdab"},"exprs":[{"id":"normal","label":"Normal (cara sin ojos)","grid":["cdeeeedc","fffddfff","fgBggBgf","BSSSBhBB","hSSSSSSh","hSSSSSSh","jjSppSjj","SSjjjjSS"]},{"id":"open","label":"Ojos abiertos (los de siempre)","grid":["........","........","........","........",".KK..KK.",".AB..Bi.",".Xk..kX.","........"]},{"id":"blink","label":"Parpadeo","grid":["........","........","........","........",".SS..SS.",".KK..KK.","........","........"]},{"id":"ko","label":"K.O.","grid":["........","........","........",".K....K.",".SK..KS.",".KS..SK.","........","........"]},{"id":"lookL","label":"Mira a la izquierda","grid":["........","........","........","........",".ss..ss.",".qo..qo.",".ql..ql.","........"]},{"id":"lookR","label":"Mira a la derecha","grid":["........","........","........","........",".ss..ss.",".oq..oq.",".lq..lq.","........"]},{"id":"lookU","label":"Mira arriba","grid":["........","........","........","........","........",".oqt.qo.",".ll..ll.","........"]},{"id":"lookD","label":"Mira abajo","grid":["........","........","........","........","........",".oo..oo.",".lq..ql.","........"]},{"id":"spiral","label":"Ojos de remolino","grid":["........","........","........","........","........","........","........","........"],"img":{"kind":"preset","id":"spiral","fit":{"s":1,"ox":0,"oy":0},"hideEyes":true}},{"id":"kawaii","label":"Ojos kawaii","grid":["........","........","........","........","........","........","........","........"],"img":{"kind":"preset","id":"kawaii","hideEyes":true,"fit":{"s":1,"ox":0,"oy":0}}},{"id":"sparkle","label":"Ojos brillantes","grid":["........","........","........","........","........","........","........","........"],"img":{"kind":"preset","id":"sparkle","hideEyes":true,"fit":{"s":1,"ox":0,"oy":0}}},{"id":"hearts","label":"Ojos de corazón","grid":["........","........","........","........","........","........","........","........"],"img":{"kind":"preset","id":"hearts","hideEyes":true,"fit":{"s":1,"ox":0,"oy":0}}},{"id":"stars","label":"Ojos de estrella","grid":["........","........","........","........","........","........","........","........"],"img":{"kind":"preset","id":"stars","hideEyes":true,"fit":{"s":1,"ox":0,"oy":0}}},{"id":"cat","label":"Ojos de gato","grid":["........","........","........","........","........","........","........","........"],"img":{"kind":"preset","id":"cat","hideEyes":true,"fit":{"s":1,"ox":0,"oy":0}}},{"id":"money","label":"Ojos de dinero","grid":["........","........","........","........","........","........","........","........"],"img":{"kind":"preset","id":"money","hideEyes":true,"fit":{"s":1,"ox":0,"oy":0}}},{"id":"fire","label":"Ojos de fuego","grid":["........","........","........","........","........","........","........","........"],"img":{"kind":"preset","id":"fire","hideEyes":true,"fit":{"s":1,"ox":0,"oy":0}}},{"id":"rage","label":"Ojos furiosos","grid":["........","........","........","........","........","........","........","........"],"img":{"kind":"preset","id":"rage","hideEyes":true,"fit":{"s":1,"ox":0,"oy":0}}},{"id":"orbit","label":"Mareado (estrellitas)","grid":["........","........","........","........","........","........","........","........"],"img":{"kind":"preset","id":"orbit","hideEyes":true,"fit":{"s":1,"ox":0,"oy":0}}},{"id":"sleepy","label":"Dormido (Zzz)","grid":["........","........","........","........","........","........","........","........"],"img":{"kind":"preset","id":"sleepy","hideEyes":true,"fit":{"s":1,"ox":0,"oy":0}}},{"id":"cry","label":"Llorando a mares","grid":["........","........","........","........",".KK..KK.",".AB..Bi.",".Xk..kX.","........"],"img":{"kind":"preset","id":"tears","hideEyes":false,"fit":{"s":1,"ox":0,"oy":0}}}],"use":{"blink":"blink","ko":"ko","glanceL":"lookL","glanceR":"lookR","glanceU":"lookU","glanceD":"lookD","idle":"open"}}};
/* FACE_DATA_END */
/* BBS_EYES_BEGIN */
const BBS_EYES = {"tex":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAABwklEQVR4AZSSzytEURTHzz33YcY0aiQLv4uGsCBlYStEskdZSmyUUpSMja3ERBa25A/wezZjrVDTMFIsbE3zhvnVzFzvXO+ON4Myp/u995zPOee+d+97CIZNdjSK5R63MNzcGGutcv7GqWCqv1PMjHSL0d4WgRPtDVmCL4kkUAP5JKfm0IVhz/GEsHLKvUUTtEBZCQdssttYo60MlGTGmCi25qZ7oMTAcjhsGuixJGicAa5fh5jHfwtKqY+4PIria1d3Mr/tj6fAtPpqF+xsrsLe1hqgajBzciFGkoFlUmxlZR7QXikzKOciJ2rWy9tgdmIRMPbqa95fHAWrSh12RrIy8ompZ9XU1sl7w8PNjScF1bo71y9IKlarlb0/XsLSgRdwxutjxYg2c7oHmNK/7sDj8WAgcFRKzYWSG+j3ZyIaupCKBE/lZ6TCSPCLL4z3ZWqZM0msUEiNDOU+MoecAzEScpMzBlzTIBw4zm0OpmE2LdzZTMYMAYy/F+h8JzdhTWTz610dIyxXaDoITISQczMEYIyB/nAuhrtcaYb59XRUKDBEjjmknl7ROpjfaVTQW1W0Df3g391GkXVk0mlr+Kf/CQAA//9hTt9DAAAABklEQVQDAGGo00upiPkUAAAAAElFTkSuQmCC","cubes":[{"n":"eye_r","f":[1.0,3.0,-3.8],"s":[2.0,2.0,1.0],"uv":{"top":[3.0,4.0,1.0,3.0],"left":[3.0,4.0,4.0,6.0],"bottom":[5.0,3.0,3.0,4.0],"back":[4.0,4.0,6.0,6.0],"front":[1.0,4.0,3.0,6.0],"right":[0.0,4.0,1.0,6.0]}},{"n":"eyebrow_er","f":[2.975,3.975,-4.05],"s":[1.0,1.0,1.0],"uv":{"top":[2.0,9.0,1.0,8.0],"left":[2.0,9.0,3.0,10.0],"bottom":[3.0,8.0,2.0,9.0],"back":[3.0,9.0,4.0,10.0],"front":[1.0,9.0,2.0,10.0],"right":[0.0,9.0,1.0,10.0]}},{"n":"eyebrow_r","f":[1.0,4.975,-4.05],"s":[2.0,1.0,1.0],"uv":{"top":[3.0,7.0,1.0,6.0],"left":[3.0,7.0,4.0,8.0],"bottom":[5.0,6.0,3.0,7.0],"back":[4.0,7.0,6.0,8.0],"front":[1.0,7.0,3.0,8.0],"right":[0.0,7.0,1.0,8.0]}},{"n":"pupil_l","f":[-2.0,3.0,-3.85],"s":[1.0,2.0,1.0],"uv":{"top":[8.0,1.0,7.0,0.0],"left":[8.0,1.0,9.0,3.0],"bottom":[9.0,0.0,8.0,1.0],"back":[9.0,1.0,10.0,3.0],"front":[7.0,1.0,8.0,3.0],"right":[6.0,1.0,7.0,3.0]}},{"n":"eyelid_rt","f":[1.0,5.0,-3.95],"s":[2.0,0.9,1.0],"uv":{"top":[3.0,11.0,1.0,10.0],"left":[3.0,11.0,4.0,12.0],"bottom":[5.0,10.0,3.0,11.0],"back":[4.0,11.0,6.0,12.0],"front":[1.0,11.0,3.0,12.0],"right":[0.0,11.0,1.0,12.0]}},{"n":"eyebrow_l","f":[-3.0,4.975,-4.05],"s":[2.0,1.0,1.0],"uv":{"top":[9.0,7.0,7.0,6.0],"left":[9.0,7.0,10.0,8.0],"bottom":[11.0,6.0,9.0,7.0],"back":[10.0,7.0,12.0,8.0],"front":[7.0,7.0,9.0,8.0],"right":[6.0,7.0,7.0,8.0]}},{"n":"eyelid_lt","f":[-3.0,5.0,-3.95],"s":[2.0,0.9,1.0],"uv":{"top":[9.0,11.0,7.0,10.0],"left":[9.0,11.0,10.0,12.0],"bottom":[11.0,10.0,9.0,11.0],"back":[10.0,11.0,12.0,12.0],"front":[7.0,11.0,9.0,12.0],"right":[6.0,11.0,7.0,12.0]}},{"n":"anchor","f":[1.0,3.0,-4.0],"s":[0.0,2.0,1.0],"uv":{"right":[1.0,14.0,2.0,16.0]}},{"n":"anchor","f":[3.0,3.0,-4.0],"s":[0.0,2.0,1.0],"uv":{"left":[0.0,14.0,1.0,16.0]}},{"n":"anchor","f":[1.0,5.0,-4.0],"s":[2.0,0.0,1.0],"uv":{"bottom":[2.0,14.0,4.0,15.0]}},{"n":"anchor","f":[1.0,3.0,-4.0],"s":[2.0,0.0,1.0],"uv":{"top":[2.0,15.0,4.0,16.0]}},{"n":"anchor","f":[-3.0,3.0,-4.0],"s":[0.0,2.0,1.0],"uv":{"right":[7.0,14.0,8.0,16.0]}},{"n":"anchor","f":[-1.0,3.0,-4.0],"s":[0.0,2.0,1.0],"uv":{"left":[6.0,14.0,7.0,16.0]}},{"n":"anchor","f":[-3.0,5.0,-4.0],"s":[2.0,0.0,1.0],"uv":{"bottom":[8.0,14.0,10.0,15.0]}},{"n":"anchor","f":[-3.0,3.0,-4.0],"s":[2.0,0.0,1.0],"uv":{"top":[8.0,15.0,10.0,16.0]}},{"n":"eye_l","f":[-3.0,3.0,-3.8],"s":[2.0,2.0,1.0],"uv":{"top":[9.0,4.0,7.0,3.0],"left":[9.0,4.0,10.0,6.0],"bottom":[11.0,3.0,9.0,4.0],"back":[10.0,4.0,12.0,6.0],"front":[7.0,4.0,9.0,6.0],"right":[6.0,4.0,7.0,6.0]}},{"n":"eyebrow_el","f":[-3.975,3.975,-4.05],"s":[1.0,1.0,1.0],"uv":{"top":[8.0,9.0,7.0,8.0],"left":[8.0,9.0,9.0,10.0],"bottom":[9.0,8.0,8.0,9.0],"back":[9.0,9.0,10.0,10.0],"front":[7.0,9.0,8.0,10.0],"right":[6.0,9.0,7.0,10.0]}},{"n":"eyelid_lb","f":[-3.0,2.1,-3.95],"s":[2.0,0.9,1.0],"uv":{"top":[9.0,13.0,7.0,12.0],"left":[9.0,13.0,10.0,14.0],"bottom":[11.0,12.0,9.0,13.0],"back":[10.0,13.0,12.0,14.0],"front":[7.0,13.0,9.0,14.0],"right":[6.0,13.0,7.0,14.0]}},{"n":"eyelid_rb","f":[1.0,2.1,-3.95],"s":[2.0,0.9,1.0],"uv":{"top":[3.0,13.0,1.0,12.0],"left":[3.0,13.0,4.0,14.0],"bottom":[5.0,12.0,3.0,13.0],"back":[4.0,13.0,6.0,14.0],"front":[1.0,13.0,3.0,14.0],"right":[0.0,13.0,1.0,14.0]}},{"n":"pupil_r","f":[1.0,3.0,-3.85],"s":[1.0,2.0,1.0],"uv":{"top":[2.0,1.0,1.0,0.0],"left":[2.0,1.0,3.0,3.0],"bottom":[3.0,0.0,2.0,1.0],"back":[3.0,1.0,4.0,3.0],"front":[1.0,1.0,2.0,3.0],"right":[0.0,1.0,1.0,3.0]}}]};
/* BBS_EYES_END */
// Personajes con los ojos 3D del modelo player/eyes de BBS: textura 16×16 de sus ojos y la altura (dy, en px) que tiene
// la transformación del form de los ojos en su película de BBS (Javi -1 px, gato -2 px).
const OJOS_BBS = { javi: { dy: -1 }, gato: { tex: 'personajes/gato/ojos.png', dy: -2 }, rocket: { tex: 'personajes/rocket/ojos.png', dy: -2 } };
const BBS_EYES_TEX = {};
// ojo, pupila y párpados: la cara de adelante con su material; los costados (dentro de la cuenca) con el de las paredes,
// iluminado como la piel y sin brillos, para que no se note un borde alrededor de cada ojo
const OJO_PARED_UV = [0, 14, 1, 15];
const ojoCaras = (frente, pared) => [pared, pared, pared, pared, frente, pared];
// ojos 3D: cubos del modelo player/eyes de BBS (x y z se invierten porque BBS mira a -Z y el juego a +Z)
function bbsEyesAttach(f) {
  const m = f.model; if (!m || !m.head || f.eyes3d || m.skinModelo) return;   // las skins con modelo traen su propia cara
  const cfg = OJOS_BBS[f.facePreset] || OJOS_BBS.javi, k = f.facePreset in OJOS_BBS ? f.facePreset : 'javi';
  if (!BBS_EYES_TEX[k]) { const tx = BBS_EYES_TEX[k] = new THREE.TextureLoader().load(cfg.tex || BBS_EYES.tex); tx.magFilter = tx.minFilter = THREE.NearestFilter; tx.generateMipmaps = false; }
  const mat = fighterToonMaterial(BBS_EYES_TEX[k], 0.5, THREE.FrontSide, { spec: 0.45, sinRim: true });
  // paredes del hueco (cubos «anchor»): dentro de la cuenca llega menos luz; sin esto se ven como un borde claro alrededor de los ojos
  // paredes del hueco y costados de ojo/pupila/párpados: misma luz que la piel de al lado y sin brillos (así no se nota ningún borde)
  const matPared = fighterToonMaterial(BBS_EYES_TEX[k], 0.5, THREE.FrontSide, { spec: 0, sinRim: true });
  const grp = new THREE.Group(), parts = {}, face = ['left', 'right', 'top', 'bottom', 'front', 'back'];
  for (const c of BBS_EYES.cubes) {
    const sz = c.s.map(v => Math.max(v, .02)), g = new THREE.BoxGeometry(sz[0] * PX, sz[1] * PX, sz[2] * PX), uv = g.attributes.uv;
    const lado = c.n !== 'anchor' && !c.n.startsWith('eyebrow');   // costados de ojo/pupila/párpados: un píxel de pared (color piel)
    face.forEach((k, i) => { const r = lado && i < 4 ? OJO_PARED_UV : c.uv[k] || [0, 0, 1, 1]; uv.setXY(i * 4, r[0] / 16, 1 - r[1] / 16); uv.setXY(i * 4 + 1, r[2] / 16, 1 - r[1] / 16); uv.setXY(i * 4 + 2, r[0] / 16, 1 - r[3] / 16); uv.setXY(i * 4 + 3, r[2] / 16, 1 - r[3] / 16); });
    const mesh = new THREE.Mesh(g, c.n === 'anchor' ? matPared : c.n.startsWith('eyebrow') ? mat : ojoCaras(mat, matPared)); mesh.renderOrder = 7;
    mesh.position.set(-(c.f[0] + c.s[0] / 2) * PX, (c.f[1] + c.s[1] / 2 + cfg.dy) * PX,   // dy: la transformación del form de los ojos en el BBS (Javi t y = -0.0625)
      -(c.f[2] + c.s[2] / 2) * PX); mesh.userData.base = mesh.position.clone(); mesh.userData.yoff = cfg.dy;
    grp.add(mesh); (parts[c.n] = parts[c.n] || []).push(mesh);
  }
  const hm = m.head.children.find(o => o.isMesh); if (hm) { hm.material.alphaTest = .5; hm.material.needsUpdate = true; }   // la skin tendrá agujeros donde van los ojos
  if (m.mats) for (const mt of [mat, matPared]) if (!m.mats.includes(mt)) m.mats.push(mt);   // misma luz, brillo y aura que el resto del cuerpo
  grp.visible = false; m.head.add(grp); f.eyes3d = { grp, parts, dy: cfg.dy };
}
// st = estado de la cara; neutral = sin expresión hecha a mano (entonces se ven los ojos 3D en vez de los píxeles)
function bbsEyeSample(eyes, t) {
  const out = {};
  for (const n in eyes) {
    const r = eyes[n]; let v;
    if (t <= r[0][0]) v = r[0]; else if (t >= r[r.length - 1][0]) v = r[r.length - 1];
    else { let i = 0; while (r[i + 1][0] < t) i++;   // gap<=.07: filas densas (60 fps con la interpolacion de BBS) van en recta; clips viejos (un punto por cuadro clave) van suaves
      const gap = r[i + 1][0] - r[i][0], u = (t - r[i][0]) / gap, w = gap <= .07 ? u : u * u * (3 - 2 * u); v = r[i].map((a, k) => a + (r[i + 1][k] - a) * w); }
    out[n] = v.length > 4 ? [v[1], v[2], v[3], v[4], v[5]] : [v[1], v[2], v[3]];   // [x, y, escala y(, giro z, escala x)]
  }
  return out;
}
// la animación de ojos en curso (clip de personaje o emote), o null si no hay
const ojosAnim = f => f.eyeAnimT != null && D.G.time - f.eyeAnimT < .12 ? f.eyeAnim : null;
// Pivotes (px, x e y como en BBS) de los huesos del modelo player/eyes de BBS: cada pieza gira y se escala alrededor del suyo,
// y la punta de la ceja es HIJA de la ceja (gira con ella alrededor del pivote de la ceja), igual que en el mod.
const OJOS_PIV = { eye_r: [2, 3], eye_l: [-2, 3], pupil_r: [1.5, 4], pupil_l: [-1.5, 4], eyelid_rt: [2, 5.5], eyelid_lt: [-2, 5.5], eyelid_rb: [2, 2.5],
  eyelid_lb: [-2, 2.5], eyebrow_r: [2, 5.5], eyebrow_l: [-2, 5.5], eyebrow_er: [3.5, 4.475], eyebrow_el: [-3.5, 4.475] };
const OJOS_PAR = { eyebrow_er: 'eyebrow_r', eyebrow_el: 'eyebrow_l' };
const OJO_NEUTRO = [0, 0, 1, 0, 1];
const ojoV = a => a ? [a[0], a[1], a[2], a[3] || 0, a[4] == null ? 1 : a[4]] : OJO_NEUTRO;   // [dx, dy, escala y, giro z, escala x]
// pone una pieza: v = su animación, vp = la del hueso padre (solo las puntas de ceja). T(piv)·T(d)·R·S·T(-piv), primero el hueso y luego el padre
function ojoPoner(o, n, v, vp) {
  const b = o.userData.base, yo = o.userData.yoff || 0, sy0 = o.userData.sy0 != null ? o.userData.sy0 : 1;
  let x = b.x, y = b.y, rz = 0, sx = 1, sy = 1;
  const paso = (pn, w) => {
    const p = OJOS_PIV[pn];
    if (!p) { x += w[0] * PX; y += w[1] * PX; return; }
    const px = -p[0] * PX, py = (p[1] + yo) * PX, c = Math.cos(w[3]), s = Math.sin(w[3]), ux = (x - px) * w[4], uy = (y - py) * w[2];
    x = px + w[0] * PX + c * ux - s * uy; y = py + w[1] * PX + s * ux + c * uy; rz += w[3]; sx *= w[4]; sy *= w[2];
  };
  paso(n, v); if (vp) paso(OJOS_PAR[n], vp);
  o.position.set(x, y, b.z); o.rotation.z = rz; o.scale.set(sx, sy0 * sy, 1);
}
// boca de las cabezas con bisagra (Sekza): la abre el clip (pista `boca`, radianes) o el código (f.bocaAbre durante f.bocaHasta)
function bbsBocaSample(r, t) {
  if (t <= r[0][0]) return r[0][1]; if (t >= r[r.length - 1][0]) return r[r.length - 1][1];
  let i = 0; while (r[i + 1][0] < t) i++; const u = (t - r[i][0]) / (r[i + 1][0] - r[i][0]); return r[i][1] + (r[i + 1][1] - r[i][1]) * u;
}
function bocaUpdate(f, dt) {
  const B = f.model.boca, T = D.G.time;
  // el clip deja f.bocaAnim cada cuadro; se consume acá (no depende del reloj: en el menú G.time no corre)
  if (f.bocaAnim != null) { f._bocaV = f.bocaAnim; f._bocaHold = .12; f.bocaAnim = null; } else f._bocaHold = (f._bocaHold || 0) - dt;
  let obj = f._bocaHold > 0 ? f._bocaV : 0;
  if (f.remote && f.net && Number.isFinite(+f.net.ba)) obj = Math.max(obj, +f.net.ba);
  if (f.bocaHasta && T < f.bocaHasta) obj = Math.max(obj, f.bocaAbre == null ? .9 : f.bocaAbre);
  else if (f.voiceUntil && T < f.voiceUntil) obj = Math.max(obj, (Math.sin(T * 22) * .5 + .5) * .35);   // habla
  f.bocaA = (f.bocaA || 0) + (obj - (f.bocaA || 0)) * (1 - Math.exp(-dt * 28));
  B.rotation.x = -f.bocaA;
}
function bbsEyesUpdate(f, st, neutral) {
  const E = f.eyes3d; if (!E) return; E.grp.visible = neutral;
  if (!neutral) return;
  const ea = ojosAnim(f);   // la animación en curso (guardar lanza, idle con voz, emotes...) manda sobre el parpadeo normal
  const lid = st === 'blink' ? 1 : 0, gx = st === 'glanceL' ? -.5 : st === 'glanceR' ? .5 : 0, gy = st === 'glanceU' ? .4 : st === 'glanceD' ? -.4 : 0;
  const V = {};
  for (const n in E.parts) {
    if (ea && n !== 'anchor') V[n] = ojoV(ea[n]);
    else if (n === 'eyelid_rt' || n === 'eyelid_lt') V[n] = [0, -lid, 1, 0, 1]; else if (n === 'eyelid_rb' || n === 'eyelid_lb') V[n] = [0, lid, 1, 0, 1];
    else if (n === 'pupil_l' || n === 'pupil_r') V[n] = [gx, gy, 1, 0, 1]; else V[n] = OJO_NEUTRO;
  }
  for (const n in E.parts) E.parts[n].forEach(o => ojoPoner(o, n, V[n], ea && OJOS_PAR[n] ? V[OJOS_PAR[n]] : null));
}
// ===== Ojos 3D en skins personalizadas (los mismos cubos que los ojos de Javi) =====
// El diseño de los ojos viaja DENTRO de la skin: en el rincón (0,0)-(8,8) del PNG, que Minecraft no usa.
//   fila 0: (0,0) marca CF · (1,0) R = alto de los ojos (1 Steve, 2 Alex) · (2,0) color del párpado · (3,0) color del hueco
//   filas 3..5: la zona de ojos tal como se ve en la cara (x = columna de la cara, y = fila de la cara):
//     fila 3 columnas 1,2,5,6 = cejas · fila 4 columnas 0 y 7 = punta de la ceja
//     fila 4 (y 5 si son de Alex) columnas 1 y 6 = blanco del ojo, columnas 2 y 5 = pupila
// Así la skin guardada, los outfits y la skin que ven los demás jugadores ya llevan los ojos puestos.
const OJOS_MARCA = [207, 231, 1], OJOS_FILA = 4;
const ojosFila = o => {
  const alto = o && o.alto === 1 ? 1 : 2;
  const f = o && Number.isInteger(o.fila) ? o.fila : OJOS_FILA;
  return Math.max(2, Math.min(8 - alto, f));
};
function ojosLeer(cv) {
  try {
    const d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, 8, 8).data, px = (x, y) => { const i = (y * 8 + x) * 4; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; };
    const m = px(0, 0); if (m[3] !== 255 || m[0] !== OJOS_MARCA[0] || m[1] !== OJOS_MARCA[1] || m[2] !== OJOS_MARCA[2]) return null;
    const alto = px(1, 0)[0] === 1 ? 1 : 2, rawFila = px(1, 0)[1], fila = rawFila >= 2 && rawFila <= 8 - alto ? rawFila : OJOS_FILA, celdas = {};
    for (let y = 1; y <= 7; y++) for (let x = 0; x < 8; x++) celdas[x + ',' + y] = px(x, y);
    return { alto, fila, parpado: px(2, 0), hueco: px(3, 0), celdas };
  } catch (e) { return null; }
}
function ojosEscribir(cv, o) {
  const g = cv.getContext('2d', { willReadFrequently: true }); g.clearRect(0, 0, 8, 8);
  if (!o) return;
  const fila = ojosFila(o);
  const put = (x, y, c) => { if (!c || c[3] === 0) return; g.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${(c[3] == null ? 255 : c[3]) / 255})`; g.fillRect(x, y, 1, 1); };
  put(0, 0, [...OJOS_MARCA, 255]); put(1, 0, [o.alto === 1 ? 1 : 2, fila, 0, 255]); put(2, 0, o.parpado); put(3, 0, o.hueco);
  for (const k in o.celdas) { const [x, y] = k.split(',').map(Number); if (y >= 1 && y <= 7) put(x, y, o.celdas[k]); }
}
// Diseño inicial a partir de la cara de la skin (se ve igual que antes, pero ya animado)
function ojosDesdeSkin(cv, alto, filaIn) {
  const fila = ojosFila({ alto, fila: filaIn });
  const g = cv.getContext('2d', { willReadFrequently: true }), base = g.getImageData(8, 8, 8, 8).data, hat = g.getImageData(40, 8, 8, 8).data;
  const at = (x, y) => {
    const cy = Math.max(0, Math.min(7, y)), i = (cy * 8 + x) * 4, a = hat[i + 3] / 255;
    if (a <= 0) return [base[i], base[i + 1], base[i + 2], 255];
    if (a >= 1) return [hat[i], hat[i + 1], hat[i + 2], 255];
    return [Math.round(hat[i] * a + base[i] * (1 - a)), Math.round(hat[i + 1] * a + base[i + 1] * (1 - a)), Math.round(hat[i + 2] * a + base[i + 2] * (1 - a)), 255];
  };
  const cnt = {}; let piel = at(3, Math.min(7, fila + alto)), best = 0;
  // la piel se toma de entre los ojos y de debajo de ellos (casi siempre es piel; el resto de la cara puede ser pelo o barba)
  for (const [x, y, w] of [[3, fila, 3], [4, fila, 3], [3, fila + 1, 2], [4, fila + 1, 2], [3, fila - 1, 1], [4, fila - 1, 1], [0, fila + 1, 1], [7, fila + 1, 1], [1, fila + 2, 1], [6, fila + 2, 1]]) { const p = at(x, y), k = p.slice(0, 3).join(); cnt[k] = (cnt[k] || 0) + w; if (cnt[k] > best) { best = cnt[k]; piel = p; } }
  const celdas = {};
  for (const x of [1, 2, 5, 6]) celdas[x + ',' + (fila - 1)] = at(x, fila - 1);
  celdas['0,' + fila] = [0, 0, 0, 0]; celdas['7,' + fila] = [0, 0, 0, 0];
  for (let r = 0; r < alto; r++) for (const x of [1, 2, 5, 6]) celdas[x + ',' + (fila + r)] = at(x, fila + r);
  return { alto, fila, parpado: piel, hueco: [piel[0] * .38 | 0, piel[1] * .34 | 0, piel[2] * .34 | 0, 255], celdas };
}
// arma la textura 16×16 de los cubos de ojos con el diseño
function ojosAtlas(o, out) {
  const c = out || document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d'); g.clearRect(0, 0, 16, 16);
  const col = p => p && p[3] ? `rgba(${p[0]},${p[1]},${p[2]},${p[3] / 255})` : null;
  const cel = (x, y) => o.celdas[x + ',' + y] || [0, 0, 0, 0];
  const f0 = ojosFila(o);
  const fila = r => f0 + Math.min(r, o.alto - 1);   // con ojos de 1 de alto, las dos filas del cubo usan la misma
  const caras = ['left', 'right', 'top', 'bottom', 'back'];
  const llenar = (r, c2) => { if (!r) return; const x0 = Math.min(r[0], r[2]), y0 = Math.min(r[1], r[3]), w = Math.abs(r[2] - r[0]), h = Math.abs(r[3] - r[1]); g.clearRect(x0, y0, w, h); const cc = col(c2); if (cc) { g.fillStyle = cc; g.fillRect(x0, y0, w, h); } };
  const frente = (r, fn) => { if (!r) return; const x0 = Math.min(r[0], r[2]), y0 = Math.min(r[1], r[3]), w = Math.abs(r[2] - r[0]), h = Math.abs(r[3] - r[1]); for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) { g.clearRect(x0 + u, y0 + v, 1, 1); const cc = col(fn(u, v)); if (cc) { g.fillStyle = cc; g.fillRect(x0 + u, y0 + v, 1, 1); } } };
  for (const cb of BBS_EYES.cubes) {
    const n = cb.n; let main, fn;
    if (n === 'eye_r') { main = cel(1, fila(0)); fn = (u, v) => cel(1, fila(v)); }
    else if (n === 'eye_l') { main = cel(6, fila(0)); fn = (u, v) => cel(6, fila(v)); }
    else if (n === 'pupil_r') { main = cel(2, fila(0)); fn = (u, v) => cel(2, fila(v)); }
    else if (n === 'pupil_l') { main = cel(5, fila(0)); fn = (u, v) => cel(5, fila(v)); }
    else if (n === 'eyebrow_r') { main = cel(1, f0 - 1); fn = u => cel(1 + u, f0 - 1); }
    else if (n === 'eyebrow_l') { main = cel(5, f0 - 1); fn = u => cel(5 + u, f0 - 1); }
    else if (n === 'eyebrow_er') { main = cel(0, f0); fn = () => cel(0, f0); }
    else if (n === 'eyebrow_el') { main = cel(7, f0); fn = () => cel(7, f0); }
    else if (n.startsWith('eyelid')) { main = o.parpado; fn = () => o.parpado; }
    else { for (const k in cb.uv) llenar(cb.uv[k], o.parpado || o.hueco); continue; }   // paredes del hueco: color de la piel, así no se ve un borde
    for (const k of caras) llenar(cb.uv[k], main);
    frente(cb.uv.front, fn);
  }
  return c;
}
// ajustes por pieza para ojos de 1 de alto (Steve): se aplastan a la mitad y los párpados de abajo suben 1 px
function ojosAjuste(n, s, alto) {
  if (alto !== 1) return { sy: 1, dy: 0 };
  if (/^(eye_|pupil_)/.test(n) || (n === 'anchor' && s[1] === 2)) return { sy: .5, dy: .5 };
  if (/^eyelid_.b$/.test(n)) return { sy: 1, dy: 1 };
  if (n === 'anchor' && s[1] === 0 && s[0] === 2) return { sy: 1, dy: 0 };
  return { sy: 1, dy: 0 };
}
function ojosAttach(f, o) {
  const m = f.model; if (!m || !m.head || m.skinModelo) return;
  if (f.eyes3d) { f.eyes3d.grp.parent && f.eyes3d.grp.parent.remove(f.eyes3d.grp); try { for (const mt of f.eyes3d.mats) { const i = m.mats.indexOf(mt); if (i >= 0) m.mats.splice(i, 1); mt.dispose(); } f.eyes3d.tex.dispose(); } catch (e) { } f.eyes3d = null; }
  const f0 = ojosFila(o), df = OJOS_FILA - f0;
  const atlas = ojosAtlas(o), tex = new THREE.CanvasTexture(atlas);
  tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;   // mismo espacio de color que la textura de la skin (sin oscurecimiento sRGB doble)
  // Ojos 3D con brillo completo (misma luz y reflejo anime que los ojos oficiales de Javi)
  const matIn = fighterToonMaterial(tex, 0.5, THREE.FrontSide, { spec: 0.45, sinRim: true });
  const matOut = fighterToonMaterial(tex, 0.5, THREE.FrontSide, { spec: 0.22, sinRim: true });
  // paredes del hueco y costados de ojo/pupila/párpados: luz de piel, sin brillos (así no se nota ningún borde)
  const matPared = fighterToonMaterial(tex, 0.5, THREE.FrontSide, { spec: 0, sinRim: true });
  const grp = new THREE.Group(), parts = {}, face = ['left', 'right', 'top', 'bottom', 'front', 'back'];
  for (const c of BBS_EYES.cubes) {
    const isLid = c.n.startsWith('eyelid');
    const mat = c.n === 'anchor' ? matPared : (c.n.startsWith('eyebrow') || isLid) ? matOut : matIn;
    // las paredes de abajo del hueco suben 1 px con ojos de Steve
    const aj = ojosAjuste(c.n, c.s, o.alto), bajo = o.alto === 1 && c.n === 'anchor' && c.s[1] === 0 && c.f[1] === 3;
    const sz = c.s.map(v => Math.max(v, .02)), g = new THREE.BoxGeometry(sz[0] * PX, sz[1] * PX, sz[2] * PX), uv = g.attributes.uv;
    const lado = c.n !== 'anchor' && !c.n.startsWith('eyebrow');   // costados de ojo/pupila/párpados: un píxel de pared (color piel)
    face.forEach((k, i) => { const r = lado && i < 4 ? OJO_PARED_UV : c.uv[k] || [0, 0, 1, 1]; uv.setXY(i * 4, r[0] / 16, 1 - r[1] / 16); uv.setXY(i * 4 + 1, r[2] / 16, 1 - r[1] / 16); uv.setXY(i * 4 + 2, r[0] / 16, 1 - r[3] / 16); uv.setXY(i * 4 + 3, r[2] / 16, 1 - r[3] / 16); });
    const mesh = new THREE.Mesh(g, (mat === matIn || isLid) ? ojoCaras(mat, matPared) : mat); mesh.renderOrder = 7;
    const zOff = /^eyelid_.b$/.test(c.n) ? -.015 : 0;   // evita z-fighting si el párpado de arriba y abajo se tocan
    mesh.position.set(-(c.f[0] + c.s[0] / 2) * PX, (c.f[1] + c.s[1] / 2 - 1 + df + aj.dy + (bajo ? 1 : 0)) * PX, -(c.f[2] + c.s[2] / 2 + zOff) * PX);
    mesh.scale.y = aj.sy; mesh.userData.base = mesh.position.clone(); mesh.userData.sy0 = aj.sy; mesh.userData.yoff = -1 + df + aj.dy + (bajo ? 1 : 0);
    grp.add(mesh); (parts[c.n] = parts[c.n] || []).push(mesh);
  }
  for (const ch of m.head.children) if (ch.isMesh && ch.material && ch.material.side !== THREE.BackSide) { ch.material.alphaTest = .5; ch.material.needsUpdate = true; }
  m.head.add(grp); f.eyes3d = { grp, parts, tex, mats: [matIn, matOut, matPared], atlas, alto: o.alto, fila: f0 };
  if (m.mats) for (const mt of [matIn, matOut, matPared]) if (!m.mats.includes(mt)) m.mats.push(mt);   // recibe la misma luz, brillo al recibir golpes y aura que el resto del cuerpo (antes se veía encendido en el mapa)
  ojosHuecos(f, o);
}
// abre los agujeros de los ojos en la cara (capa base y sombrero) para que se vean los cubos de detrás
// y limpia automáticamente la fila de cejas/pestañas 2D detrás de las cejas 3D sin destruir la skin original
function ojosHuecos(f, o) {
  const g = f.faceCtx; if (!g) return;
  const f0 = ojosFila(o);
  if (f.model && f.model.head) {
    for (const ch of f.model.head.children) if (ch.isMesh && ch.material && ch.material.side !== THREE.BackSide && ch.material.alphaTest < .5) { ch.material.alphaTest = .5; ch.material.needsUpdate = true; }
  }
  g.putImageData(f.faceOrig, 8, 8); g.putImageData(f.hatOrig, 40, 8);
  // auto-borra la textura 2D de las cejas/pestañas viejas (fila f0 - 1) con color de piel para que no queden fantasmas al moverse las cejas 3D
  if (f0 >= 1 && o.parpado) {
    const p = o.parpado;
    g.fillStyle = `rgb(${p[0]},${p[1]},${p[2]})`;
    for (const cx of [1, 2, 5, 6]) {
      g.fillRect(8 + cx, 8 + f0 - 1, 1, 1);
      g.clearRect(40 + cx, 8 + f0 - 1, 1, 1);
    }
  }
  // abre el hueco transparente exacto de los ojos (base y sombrero) para que se vean los ojos 3D desde adentro
  for (let r = 0; r < o.alto; r++) for (const cx of [1, 2, 5, 6]) { g.clearRect(8 + cx, 8 + f0 + r, 1, 1); g.clearRect(40 + cx, 8 + f0 + r, 1, 1); }
  f.model.tex.needsUpdate = true;
}
// cambia los colores de los ojos sin rehacer los cubos (para el editor: se ve al instante mientras pintas)
function ojosRepintar(f, o) {
  if (!f || !f.eyes3d) return;
  if (f.eyes3d.alto !== o.alto || f.eyes3d.fila !== ojosFila(o)) { f.ojosCF = o; ojosAttach(f, o); return; }
  f.ojosCF = o; ojosAtlas(o, f.eyes3d.atlas); f.eyes3d.tex.needsUpdate = true;
  ojosHuecos(f, o);
}
// animación de los ojos según lo que pasa: parpadeo, mirada, cejas fruncidas al atacar, ojos entrecerrados al recibir golpes
function ojosUpdate(f, dt) {
  const E = f.eyes3d; if (!E) return;
  const st = faceState(f, dt), alto = E.alto;
  f.ojoT = (f.ojoT || 0) + dt;
  const cerrar = st === 'blink' || st === 'ko' ? 1 : st === 'hurt' || st === 'grabbed' || st === 'ragdoll' ? .55 : st === 'stun' ? .45 : st === 'lowhp' ? .2 : 0;
  const ceja = ['attack', 'attackShout', 'block', 'awaken', 'glow'].includes(st) ? -.35 : ['happy', 'victory', 'flourish'].includes(st) ? .3 : st === 'hurt' ? .2 : 0;
  const gx = st === 'glanceL' ? -.5 : st === 'glanceR' ? .5 : 0, gy = st === 'glanceU' ? .4 * alto / 2 : st === 'glanceD' ? -.4 * alto / 2 : 0;
  const k = 1 - Math.exp(-dt * 26);
  E.s = E.s || { lid: 0, ceja: 0, gx: 0, gy: 0 };
  E.s.lid += (cerrar - E.s.lid) * k; E.s.ceja += (ceja - E.s.ceja) * k; E.s.gx += (gx - E.s.gx) * k; E.s.gy += (gy - E.s.gy) * k;
  const lidMov = alto === 1 ? .42 : 1, ea = ojosAnim(f);
  const V = {};
  for (const n in E.parts) {
    const o = E.parts[n][0], sy0 = o.userData.sy0 != null ? o.userData.sy0 : 1;
    let dx = 0, dy = 0, sy = sy0, rz = 0, sx = 1;
    if (n === 'eyelid_rt' || n === 'eyelid_lt') { dy = -E.s.lid * lidMov; sy = alto === 1 ? sy0 : sy0 * (1 + E.s.lid * .2); }
    else if (n === 'eyelid_rb' || n === 'eyelid_lb') { dy = E.s.lid * lidMov * (alto === 1 ? .75 : 1); sy = alto === 1 ? sy0 : sy0 * (1 + E.s.lid * .2); }
    else if (n === 'pupil_l' || n === 'pupil_r') { dx = E.s.gx; dy = E.s.gy; }
    else if (n.startsWith('eyebrow')) dy = E.s.ceja;
    const g = ea && n !== 'anchor' && ojoV(ea[n]);
    if (g) {
      dx = g[0]; dy = g[1]; sy = sy0 * g[2]; rz = g[3]; sx = g[4];
      if (alto === 1) {
        // Ojos Steve (1×): cierre más suave y recorrido adaptado para que los párpados nunca choquen ni se salgan del hueco de 1 px
        if (n === 'eyelid_rt' || n === 'eyelid_lt') {
          dy = Math.max(-.44, Math.min(.22, dy * .42));
          sy = sy0;
        } else if (n === 'eyelid_rb' || n === 'eyelid_lb') {
          dy = Math.max(-.15, Math.min(.32, dy * .32));
          sy = sy0;
        } else if (n === 'pupil_l' || n === 'pupil_r') {
          dx = Math.max(-.45, Math.min(.45, dx));
          dy = Math.max(-.2, Math.min(.2, dy * .35));
          sy = sy0 * Math.max(.65, Math.min(1.05, g[2]));
        } else if (n === 'eye_l' || n === 'eye_r') {
          dy = Math.max(-.15, Math.min(.15, dy * .35));
          sy = sy0 * Math.max(.65, Math.min(1.05, g[2]));
        } else if (n.startsWith('eyebrow')) {
          dy = Math.max(-.4, Math.min(.45, dy * .65));
        }
      }
    }
    V[n] = [dx, dy, sy / sy0, rz, sx];
  }
  for (const n in E.parts) E.parts[n].forEach(o => ojoPoner(o, n, V[n], ea && OJOS_PAR[n] ? V[OJOS_PAR[n]] : null));
  E.grp.visible = true;
}

// elige la expresión según lo que esté pasando: parpadeo, enojo al atacar, dolor, K.O., alegría, despertar
function updateFace(f, dt) {
  if (f.model && f.model.boca) bocaUpdate(f, dt);
  if (f.model && f.model.skinModelo) { if (f.eyes3d) f.eyes3d.grp.visible = false; return; }   // con modelo puesto (Ali, Noa, Chara) la cara la mueve skmVida
  if (!f.faceCtx) return;
  f.blinkT -= dt; if (f.blinkT < -.13) f.blinkT = rand(1.8, 4.5);
  if (f.ojosCF) { if (!f.eyes3d) ojosAttach(f, f.ojosCF); ojosUpdate(f, dt); return; }
  if (!f.facePreset) return;   // skin personalizada sin ojos: la cara queda tal cual (las expresiones pixeladas antiguas se quitaron)
  if (f.facePreset && FACE_LIB[f.facePreset]) {
    const lib = FACE_LIB[f.facePreset], st = faceState(f, dt), id = f.faceForce != null ? f.faceForce : (lib.use[st] || lib.use[FACE_FALLBACK[st]] || lib.use.idle || '');   // una situación sin expresión usa la de reposo (ojos abiertos), no la cara sin ojos
    let id2 = id;
    if (OJOS_BBS[f.facePreset] && f.model) { bbsEyesAttach(f); const neutral = f.faceForce == null && (id === lib.use.idle || !!ojosAnim(f) || ['blink', 'glanceL', 'glanceR', 'glanceU', 'glanceD'].includes(st)); bbsEyesUpdate(f, st, neutral); if (neutral) id2 = 'normal'; }
    const key = f.facePreset + ':' + id2 + ':' + (f.faceVer || 0) + ':' + (f.faceForce != null ? 'f' : ''); if (key === f.faceKey) return;
    f.faceKey = key; paintFacePreset(f, id2);
    if (f.eyes3d && f.eyes3d.grp.visible) { const g = f.faceCtx, r0 = 3 - (f.eyes3d.dy || -1); for (const cx of [1, 2, 5, 6]) for (const ry of [r0, r0 + 1]) { g.clearRect(8 + cx, 8 + ry, 1, 1); g.clearRect(40 + cx, 8 + ry, 1, 1); } f.model.tex.needsUpdate = true; }   // agujeros en la cara y el sombrero: se ven los ojos 3D que están detrás
    return;
  }
  if (OJOS_BBS[f.facePreset] && f.model) {
    bbsEyesAttach(f);
    if (!f.eyes3d) return;   // modelos sin cabeza de BBS (skins del juego como Ali): no hay ojos que poner
    const st = faceState(f, dt);
    bbsEyesUpdate(f, st, true);
    if (f.faceKey !== f.facePreset + ':bbs_holes') {
      f.faceKey = f.facePreset + ':bbs_holes';
      const g = f.faceCtx, r0 = 3 - (f.eyes3d.dy || -2);
      g.putImageData(f.faceOrig, 8, 8); g.putImageData(f.hatOrig, 40, 8);
      for (const cx of [1, 2, 5, 6]) for (const ry of [r0, r0 + 1]) { g.clearRect(8 + cx, 8 + ry, 1, 1); g.clearRect(40 + cx, 8 + ry, 1, 1); }
      f.model.tex.needsUpdate = true;
    }
    return;
  }
  const a = f.action, attacking = a && !['flourish', 'stow', 'draw', 'awaken'].includes(a.name);
  let eyes = 'open', mouth = 'closed';
  if (f.alive === false) { eyes = 'ko'; mouth = 'open'; }
  else if (f.ragdoll > 0 || f.forcePose || f.grabbed || f.hurtT > 0 || f.flashT > .04) { eyes = 'hurt'; mouth = 'open'; }
  else if (f.stun > 0 || f.frozen > 0) eyes = 'hurt';
  else if (attacking) { eyes = f.awak > 0 ? 'glow' : 'angry'; mouth = a.t < .35 ? 'open' : 'closed'; }
  else if (a && a.name === 'awaken') { eyes = 'glow'; mouth = 'open'; }
  else if (a && a.name === 'flourish') eyes = 'happy';
  else if (f.blocking) eyes = 'angry';
  else if (f.awak > 0) eyes = 'glow';
  if ((eyes === 'open' || eyes === 'glow') && f.blinkT < 0) eyes = 'closed';
  const key = eyes + mouth; if (key === f.faceKey) return;
  f.faceKey = key; drawFace(f, eyes, mouth);
}

// ===== Cara normal editable + imágenes de alta resolución sobre la cara =====
// La expresión "Normal" guarda la cara original de la skin como una grilla editable; todas las demás se dibujan encima de ella.
// Una expresión también puede llevar una imagen (más resolución que la textura de la skin) que se pega al frente de la cabeza,
// se centra en la fila de ojos detectada de cada skin y crece con la cabeza.
const FACE_POOL = 'cdefghijklnoqstuvwxzCDEFHIJLMNOPQRUVYZ0123456789';
const FACE_ART = [['spiral', 'Remolino'], ['hearts', 'Corazones'], ['stars', 'Estrellas'], ['sparkle', 'Ojos brillantes de anime'], ['tears', 'Lágrimas'], ['anger', 'Vena de enojo'], ['blush', 'Rubor'], ['sweat', 'Gota de sudor']];
const FACE_IMG_CACHE = new Map(), FACE_INFO_CACHE = {};
const hex2 = (r, g, b) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
function feFaceInfo(cid) {
  if (FACE_INFO_CACHE[cid]) return FACE_INFO_CACHE[cid];
  const sk = D.charSkin(cid), t = document.createElement('canvas'); t.width = 64; t.height = 64; const g = t.getContext('2d'); g.drawImage(sk, 0, 0);
  return (FACE_INFO_CACHE[cid] = analyzeFace(g.getImageData(8, 8, 8, 8), g.getImageData(40, 8, 8, 8)));
}
// arma la expresión "Normal" con los píxeles reales de la skin predeterminada (hay que llamarla cuando ya cargaron las skins)
function makeNormal(cid) {
  const lib = FACE_LIB[cid], d = D.feFaceBase(cid).getContext('2d').getImageData(0, 0, 8, 8).data, rev = {};
  for (const k in lib.pal) rev[lib.pal[k].toLowerCase()] = k;
  const grid = [];
  for (let y = 0; y < 8; y++) {
    let row = '';
    for (let x = 0; x < 8; x++) {
      const i = (y * 8 + x) * 4, c = hex2(d[i], d[i + 1], d[i + 2]);
      let k = rev[c];
      if (!k) { k = FACE_POOL.split('').find(ch => !(ch in lib.pal)); if (!k) k = '.'; else { lib.pal[k] = c; rev[c] = k; } }
      row += k;
    }
    grid.push(row);
  }
  return { id: 'normal', label: 'Normal (cara original)', grid };
}
function ensureNormal(cid) {
  const lib = FACE_LIB[cid]; if (!lib || lib.exprs.some(e => e.id === 'normal')) return false;
  lib.exprs.unshift(makeNormal(cid)); if (!lib.use.idle) lib.use.idle = 'normal'; return true;
}
function ensureNormalAll() { let ch = false; for (const cid in FACE_LIB) ch = ensureNormal(cid) || ch; if (ch) refreshFaces(); }
// ---- imágenes de ojos ANIMADAS (pixel art en una grilla de 32×32; los ojos quedan en (7,16) y (25,16)) ----
// Cada imagen se redibuja a 12 cuadros por segundo con el tiempo t (en segundos): giran, laten, brillan y parpadean.
function drawFaceArt(g, id, col, t) {
  g.clearRect(0, 0, 64, 64);
  const P = (x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x) * 2, Math.round(y) * 2, w * 2, h * 2); };
  const disc = (cx, cy, r, c) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * .6) P(cx + x, cy + y, c); };
  const ell = (cx, cy, rx, ry, c) => { for (let y = -Math.ceil(ry); y <= Math.ceil(ry); y++) for (let x = -Math.ceil(rx); x <= Math.ceil(rx); x++) if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) P(cx + x, cy + y, c); };
  const glint = (x, y, s, c = '#ffffff') => { P(x, y, c); if (s > 0) { P(x - 1, y, c); P(x + 1, y, c); P(x, y - 1, c); P(x, y + 1, c); } if (s > 1) { P(x - 2, y, c); P(x + 2, y, c); P(x, y - 2, c); P(x, y + 2, c); } };
  const EY = [[7, 16], [25, 16]], D = '#1b1b24';
  if (id === 'spiral') {
    EY.forEach(([cx, cy], n) => {
      disc(cx, cy, 6, D); disc(cx, cy, 5, '#ffffff');
      const dir = n ? -1 : 1, ph = t * 4 * dir;
      for (let k = 0; k < 12.4; k += .05) { const th = k * dir * 1.15 + ph, rr = .3 + k * .4; P(Math.round(cx + Math.cos(th) * rr), Math.round(cy + Math.sin(th) * rr), D); }
    });
  } else if (id === 'hearts') {
    const beat = Math.pow(Math.max(0, Math.sin(t * 7.5)), 2), sc = 1 + .16 * beat;
    EY.forEach(([cx, cy], n) => {
      for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) { const x = dx / (4.6 * sc), y = -dy / (4.6 * sc) + .15, v = Math.pow(x * x + y * y - 1, 3) - x * x * y * y * y; if (v <= 0) P(cx + dx, cy + dy, beat > .5 ? '#ff5c85' : '#ff3b6b'); }
      P(cx - 3, cy - 3, '#ffffff', 2, 1); P(cx - 3, cy - 2, '#ffffff');
      const a = t * 3 + n * 2; if (Math.sin(t * 5 + n) > .2) glint(cx + Math.round(Math.cos(a) * 8), cy + Math.round(Math.sin(a) * 6) - 2, 0, '#ffb3c6');
    });
  } else if (id === 'stars') {
    EY.forEach(([cx, cy], n) => {
      const a0 = t * 1.8 * (n ? -1 : 1), sc = 1 + .1 * Math.sin(t * 6), pts = [];
      for (let i = 0; i < 10; i++) { const a = a0 - Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 2.6 : 6.2) * sc; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
      for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) {
        let inside = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > dy) !== (yj > dy) && dx < (xj - xi) * (dy - yi) / (yj - yi) + xi) inside = !inside; }
        if (inside) P(cx + dx, cy + dy, '#ffd54f');
      }
      P(cx - 1, cy - 1, '#fff6c9', 2, 2);
      if (Math.sin(t * 7 + n * 3) > .3) glint(cx + 6 - n * 12, cy - 7, 1, '#fffbe0');
    });
  } else if (id === 'sparkle') {
    EY.forEach(([cx, cy], n) => {
      ell(cx, cy, 5.5, 7.5, D); ell(cx, cy + 1, 4, 6, col);
      P(cx - 3, cy - 5, '#ffffff', 3, 3); P(cx - 2, cy - 6, '#ffffff', 1, 1);
      const a = t * 2.4 + n; P(cx + 1 + Math.round(Math.cos(a)), cy + 2 + Math.round(Math.sin(a)), '#ffffff', 2, 2);
      if (Math.sin(t * 4 + n * 2) > .55) glint(cx + 4, cy - 6, Math.sin(t * 8) > 0 ? 2 : 1, '#ffffff');
    });
  } else if (id === 'kawaii') {
    const bt = t % 3.3, closed = bt > 3.1, gaze = Math.sin(t * .9) * 1.6;
    EY.forEach(([cx, cy], n) => {
      if (closed) { P(cx - 5, cy + 1, D, 11, 2); P(cx - 6, cy, D, 2, 1); P(cx + 5, cy, D, 2, 1); return; }
      const gx = Math.round(gaze);
      disc(cx, cy, 6, D); disc(cx + gx, cy + 1, 4, col); disc(cx + gx, cy + 1, 2, D);
      P(cx - 3 + gx, cy - 4, '#ffffff', 3, 3); P(cx + 1 + gx, cy + 1, '#ffffff', 2, 2);
      if (Math.sin(t * 5 + n * 1.7) > .5) glint(cx + 4, cy - 5, 1, '#ffffff');
    });
  } else if (id === 'cat') {
    EY.forEach(([cx, cy], n) => {
      ell(cx, cy, 7.5, 6.5, D); ell(cx, cy, 6.3, 5.3, '#e9d83a'); ell(cx, cy + 2, 5, 2.5, '#c9b82a');
      const w = 1 + Math.round(1.6 * (.5 + .5 * Math.sin(t * 2.2 + n)));
      for (let dy = -5; dy <= 5; dy++) P(cx - Math.floor(w / 2), cy + dy, D, w, 1);
      P(cx - 5, cy - 3, '#ffffff', 2, 2);
    });
  } else if (id === 'money') {
    const G = ['..#..', '.###.', '#.#.#', '#.#..', '.###.', '..#.#', '#.#.#', '.###.', '..#..'], c = Math.sin(t * 4), hue = Math.sin(t * 9) > 0 ? '#2ecc40' : '#9dff6a';
    EY.forEach(([cx, cy]) => {
      disc(cx, cy, 6, '#f8f2c8'); disc(cx, cy, 5, '#fffbe0');
      G.forEach((row, y) => row.split('').forEach((ch, x) => { if (ch === '#') P(cx + Math.round((x - 2) * c), cy - 4 + y, hue, Math.abs(c) > .45 ? 1 : 1, 1); }));
    });
  } else if (id === 'fire') {
    EY.forEach(([cx, cy], n) => {
      for (let y = 0; y < 15; y++) {
        const k = y / 14, w = Math.max(1, 9 * (1 - k * .9) * (1 + .3 * Math.sin(t * 15 + y * .9 + n * 2))), sway = Math.sin(t * 9 + y * .5 + n) * (k * 2.4);
        const c = k < .35 ? '#ff3d00' : k < .7 ? '#ff9100' : '#ffe082';
        P(cx + sway - w / 2, cy + 7 - y, c, Math.round(w), 1);
      }
      P(cx - 1, cy + 3, '#ffffff', 2, 2);
    });
  } else if (id === 'rage') {
    EY.forEach(([cx, cy], n) => {
      const s = n ? -1 : 1, pulse = .22 + .16 * Math.sin(t * 9);
      g.globalAlpha = pulse; disc(cx, cy, 9, '#ff2a2a'); g.globalAlpha = 1;
      for (let x = -7; x <= 7; x++) { const yc = cy + Math.round(-x * .3 * s); P(cx + x, yc - 1, '#e60f0f', 1, 3); P(cx + x, yc, '#ff8c8c'); }
      for (let k = -8; k <= 7; k++) P(cx + k, cy - 6 + Math.round(k * .3 * s) + (n ? 0 : 0), D, 1, 2);
    });
  } else if (id === 'orbit') {
    EY.forEach(([cx, cy], n) => {
      for (const [dx, dy] of [[-2, -2], [2, -2], [0, 0], [-2, 2], [2, 2]]) P(cx + dx - 1, cy + dy - 1, D, 2, 2);
      for (let k = 0; k < 3; k++) { const a = t * 4.4 * (n ? -1 : 1) + k * 2.094, x = cx + Math.cos(a) * 9, y = cy - 4 + Math.sin(a) * 4; glint(x, y, 1, '#ffd54f'); }
    });
  } else if (id === 'sleepy') {
    EY.forEach(([cx, cy]) => { P(cx - 5, cy + 1, D, 11, 2); P(cx - 6, cy, D, 2, 1); P(cx + 5, cy, D, 2, 1); });
    for (let k = 0; k < 3; k++) {
      const u = ((t * .8 + k / 3) % 1), x = 24 + u * 5, y = 12 - u * 11, s = 2 + Math.floor(u * 3);
      g.globalAlpha = 1 - u * .8;
      for (let i = 0; i < s; i++) { P(x + i, y, '#ffffff'); P(x + s - 1 - i, y + i, '#ffffff'); P(x + i, y + s - 1, '#ffffff'); }
      g.globalAlpha = 1;
    }
  } else if (id === 'tears') {
    EY.forEach(([cx, cy], n) => {
      for (let y = cy + 3; y < cy + 15; y++) P(cx - 1, y, '#7cc4ff', 2, 1);
      for (let k = 0; k < 3; k++) { const y = cy + 3 + ((t * 13 + k * 4 + n * 2) % 12); P(cx - 2, y, '#bfe6ff', 4, 2); P(cx - 1, y + 2, '#7cc4ff', 2, 1); }
      P(cx - 2, cy + 14, '#7cc4ff', 4, 1);
    });
  } else if (id === 'anger') {
    const R = '#e63946', cx = 26, cy = 6, big = Math.sin(t * 10) > 0;
    for (const [dx, dy] of [[-3, -1], [-3, -2], [-2, -2], [-1, -3], [-1, -4], [2, -1], [3, -1], [3, -2], [2, 1], [3, 1], [3, 2], [-2, 1], [-3, 1], [-3, 2], [-1, 2], [-1, 3]]) P(cx + dx * (big ? 1.3 : 1), cy + dy * (big ? 1.3 : 1), R, big ? 2 : 1, big ? 2 : 1);
  } else if (id === 'blush') {
    g.globalAlpha = .65 + .35 * Math.sin(t * 5);
    EY.forEach(([cx, cy]) => { for (let i = 0; i < 3; i++) { P(cx - 4 + i * 3, cy + 5, '#ff8aa0', 2, 1); P(cx - 3 + i * 3, cy + 6, '#ff8aa0', 2, 1); } });
    g.globalAlpha = 1;
  } else if (id === 'sweat') {
    const u = (t * .7) % 1, cx = 28, cy = 5 + u * 14; g.globalAlpha = 1 - u * u;
    for (let dy = -4; dy <= 4; dy++) { const w = dy < 0 ? Math.max(0, 4 + dy) : Math.max(1, 3 - (dy > 2 ? dy - 2 : 0)); P(cx - Math.floor(w / 2), cy + dy, '#7cc4ff', Math.max(1, w), 1); }
    P(cx - 1, cy, '#ffffff', 1, 2); g.globalAlpha = 1;
  }
}
// lista de imágenes: [id, nombre, ¿tapa los ojos de la skin por defecto?]
FACE_ART.length = 0;
FACE_ART.push(['kawaii', 'Ojos kawaii (brillan y parpadean)', 1], ['sparkle', 'Ojos brillantes de anime', 1], ['spiral', 'Remolino (gira)', 1], ['hearts', 'Corazones (laten)', 1], ['stars', 'Estrellas (giran)', 1],
  ['cat', 'Ojos de gato', 1], ['money', 'Ojos de dinero', 1], ['fire', 'Ojos de fuego', 1], ['rage', 'Ojos furiosos', 1], ['orbit', 'Mareado con estrellitas', 1], ['sleepy', 'Dormido (Zzz)', 1],
  ['tears', 'Lágrimas que caen', 0], ['anger', 'Vena de enojo (late)', 0], ['blush', 'Rubor', 0], ['sweat', 'Gota de sudor', 0]);
const FACE_FPS = 12;
function faceImageTex(img, color) {
  const key = img.kind === 'frames' ? 'f:' + img.frames.length + ':' + img.frames[0].length + ':' + img.frames[0].slice(-40) : img.kind === 'data' ? 'd:' + img.src.length + ':' + img.src.slice(-48) : 'p:' + img.id + ':' + color;
  let t = FACE_IMG_CACHE.get(key); if (t) return t;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  t = new THREE.CanvasTexture(cv); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  FACE_IMG_CACHE.set(key, t);
  if (img.kind === 'data') {
    const im = new Image();
    im.onload = () => { g.clearRect(0, 0, 64, 64); g.drawImage(im, 0, 0, 64, 64); t.needsUpdate = true; refreshFaces(); if (!$('faceed').classList.contains('hidden')) D.feRender(); };
    im.src = img.src;
  } else if (img.kind === 'frames') {
    // GIF: cuadros ya reducidos a 64×64; se van pasando según su duración
    const imgs = img.frames.map(src => { const im = new Image(); im.src = src; return im; }), delays = img.delays || img.frames.map(() => 80);
    t.anim = { kind: 'frames', g, imgs, delays, total: delays.reduce((a, b) => a + b, 0) || 1, key: -1 };
    imgs[0].onload = () => { faceAnimTick(t, performance.now() / 1000, true); refreshFaces(); };
  } else {
    t.anim = { kind: 'preset', g, id: img.id, color, key: -1 };
    faceAnimTick(t, performance.now() / 1000, true);
  }
  return t;
}
// avanza la animación de una textura (devuelve true si cambió de cuadro)
function faceAnimTick(tex, now, force) {
  const a = tex.anim; if (!a) return false;
  if (a.kind === 'preset') {
    const k = Math.floor(now * FACE_FPS); if (k === a.key && !force) return false; a.key = k; drawFaceArt(a.g, a.id, a.color, k / FACE_FPS);
  } else {
    let ms = (now * 1000) % a.total, i = 0; while (i < a.delays.length - 1 && ms >= a.delays[i]) { ms -= a.delays[i]; i++; }
    if (i === a.key && !force) return false; a.key = i; const im = a.imgs[i]; if (!im || !im.complete || !im.naturalWidth) return false;
    a.g.clearRect(0, 0, 64, 64); a.g.drawImage(im, 0, 0, 64, 64);
  }
  tex.needsUpdate = true; return true;
}
// cada cuadro del juego: anima las imágenes que se están viendo (jugadores, rivales y la cabeza del menú)
function updateFaceAnims(now) {
  for (const f of D.G.fighters) { const d = f.model && f.model.decal; if (d && d.visible && d.material.map && (f.isPlayer || camera.position.distanceToSquared(f.pos)<2500)) faceAnimTick(d.material.map, now); }
  if (D.SH.fig && D.SH.fig.model.decal && D.SH.fig.model.decal.visible && D.SH.fig.model.decal.material.map) faceAnimTick(D.SH.fig.model.decal.material.map, now);
}
// GIF animado → cuadros de 64×64 (necesita ImageDecoder, que trae Chrome/Edge)
async function feGifFrames(file) {
  if (!('ImageDecoder' in window)) return null;
  const dec = new ImageDecoder({ data: await file.arrayBuffer(), type: file.type || 'image/gif' });
  await dec.tracks.ready; const n = Math.min(dec.tracks.selectedTrack.frameCount, 48), frames = [], delays = [];
  for (let i = 0; i < n; i++) {
    const { image } = await dec.decode({ frameIndex: i }), c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(image, 0, 0, 64, 64); frames.push(c.toDataURL('image/png')); delays.push(Math.max(40, Math.round((image.duration || 80000) / 1000))); image.close();
  }
  return n > 1 ? { frames, delays } : null;
}
// pega (o esconde) la imagen en el frente de la cabeza; se centra en la fila de ojos de esa skin
function setFaceDecal(f, img) {
  const m = f.model;
  if (m && m.skinModelo) return;
  if (!img) { if (m.decal) m.decal.visible = false; return; }
  if (!m.decal) {
    const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const d = new THREE.Mesh(new THREE.PlaneGeometry(9 * PX, 9 * PX), mat); d.renderOrder = 6; m.head.add(d); m.decal = d;
  }
  const fit = img.fit || {}, s = fit.s || 1, row = f.faceInfo ? f.faceInfo.row : 4;
  m.decal.material.map = faceImageTex(img, f.ch.color); m.decal.material.needsUpdate = true;
  m.decal.scale.set(s, s, 1); m.decal.position.set((fit.ox || 0) * PX, (8 - (row + .5) + (fit.oy || 0)) * PX, 5.2 * PX); m.decal.visible = true;
}

  return { bbsBocaSample, ojosHuecos, ojosLeer, ojosEscribir, ojosDesdeSkin, ojosAtlas, ojosAttach, ojosRepintar, OJOS_FILA, BBS_EYES, FACE_ART, FACE_DEFAULTS, FACE_FALLBACK, FACE_FPS, FACE_IMG_CACHE, FACE_INFO_CACHE, FACE_LIB, FACE_POOL, FACE_STATES, FACE_VER, analyzeFace, bbsEyeSample, bbsEyesAttach, bbsEyesUpdate, copyCanvas, drawFace, drawFaceArt, ensureNormal, ensureNormalAll, faceAnimTick, faceCharId, faceEyeCells, faceImageTex, faceState, feFaceInfo, feGifFrames, hex2, loadFaceLib, makeNormal, paintFacePreset, refreshFaces, saveFaceLib, setFaceDecal, setupFace, updateFace, updateFaceAnims };
};
