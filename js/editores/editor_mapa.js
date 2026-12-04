// Editor de mapa (modo desarrollador): mover, rotar, duplicar y borrar modelos
// Se separó de js/game.js. game.js crea el módulo en el mismo lugar donde estaba el código, pasándole lo que necesita.
window.CF_EDITORES = window.CF_EDITORES || {};

window.CF_EDITORES.crearEditorMapa = function crearEditorMapa(D) {
  'use strict';
  const { $, CITY, G, MAP_ITEMS, SHORE, TAU, camera, clamp, scene, sfx, roadItem } = D;

const PROP_DIMS = { palmera: [4, 4], sombrilla_roja: [4, 5], sombrilla_azul: [4, 5], sombrilla_amarilla: [4, 5], sombrilla_verde: [4, 5], set_playa_pro_v2: [4, 5], torre_salvavidas: [4.2, 7], chiringuito: [10.4, 7.6],
  barca_roja: [1.6, 5], barca_azul: [1.6, 5], velero: [2, 6.5], muelle: [9, 40, 0, 20], faro: [9, 9], rocas_a: [6, 5], rocas_b: [6, 5], castillo: [2, 2], voley: [9.2, 17.2], caseta_roja: [3.2, 3.2], caseta_azul: [3.2, 3.2] };

const ME = {
  open: false, mode: '3d', el: null, cv: null, g: null,
  cx: 0, cz: 20, sc: 4, sel: null, undo: [], redo: [],
  snap: true, showDel: false, drag: null, pan: null,
  dirty: false, filter: '', counter: 0, srv: null, msg: '',
  // 3D Editor State
  camTarget: new THREE.Vector3(0, 2, 20),
  camYaw: 0, camPitch: -0.55, camDist: 40,
  keys: {}, drag3d: null, orbiting: false, panning: false,
  lastMouse: { x: 0, y: 0 },
  raycaster: new THREE.Raycaster(), mouse2d: new THREE.Vector2(),
  groundPlane: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
  gizmo: null, wireBox: null, groundRing: null, dirArrow: null,
  prevCam: null, meshesInit: false
};

const meSnap = () => JSON.stringify(MAP_ITEMS.filter(i => !i.virt).map(i => [i.key, i.x, i.z, i.ry, i.del ? 1 : 0, i.added ? 1 : 0, i.kind, i.model, i.label, i.from || '', i.w, i.d, i.h, i.color || '', i.sx || 1, i.sy || 1, i.sz || 1, i.kind === 'r' ? JSON.stringify({ lp: i.lp, def: i.def }) : '']));

function meRestore(txt) {
  const rows = JSON.parse(txt), by = new Map(MAP_ITEMS.map(i => [i.key, i])), keep = [];
  for (const [key, x, z, ry, del, added, kind, model, label, from, w, d, h, color, sx, sy, sz, rj] of rows) {
    let it = by.get(key);
    if (!it) {
      if (!added) continue;
      if (kind === 'r') { const o = JSON.parse(rj); it = roadItem(key, { name: o.def.name, pts: o.lp.map(q => [q[0], q[1]]), w: o.def.w, mat: o.def.mat, edge: o.def.edge, marks: o.def.marks, closed: o.def.closed }, true); }
      else it = { key, kind, model, label, ox: x, oz: z, ory: 0, w, d, h, color, added: true, from, lx: 0, lz: 0, plan: null };
    }
    it.x = x; it.z = z; it.ry = ry; it.del = !!del; it.sx = sx || 1; it.sy = sy || 1; it.sz = sz || 1;
    if (it.kind === 'r' && rj) { const o = JSON.parse(rj); it.lp = o.lp; it.def = o.def; it.rebuild(); }
    keep.push(it);
  }
  for (const it of MAP_ITEMS) if (it.added && !keep.includes(it) && it.mesh && it.mesh.parent) it.mesh.parent.remove(it.mesh);   // deshacer una copia o un camino: se quita del mapa
  const fixed = MAP_ITEMS.filter(i => !i.added && !keep.includes(i));
  MAP_ITEMS.length = 0; MAP_ITEMS.push(...keep, ...fixed);
  // Sincronizar todos los modelos 3D en la escena
  for (const it of MAP_ITEMS) {
    if (it.mesh) {
      it.mesh.position.x = it.x;
      it.mesh.position.z = it.z;
      if (it.ry != null) it.mesh.rotation.y = it.ry;
      it.mesh.visible = !it.del || ME.showDel;
    }
  }
  for (const it of MAP_ITEMS) if (it.sync) it.sync();
  if (ME.sel && !MAP_ITEMS.includes(ME.sel)) ME.sel = null;
  meUpdateGizmo();
  if (ME.mode === '2d') meDraw();
  meList();
  meProps();
}

function mePush() { ME.undo.push(meSnap()); if (ME.undo.length > 150) ME.undo.shift(); ME.redo = []; ME.dirty = true; meStatus(); }
function meUndo() { if (!ME.undo.length) return; ME.redo.push(meSnap()); meRestore(ME.undo.pop()); ME.dirty = true; meMsg('Deshecho'); }
function meRedo() { if (!ME.redo.length) return; ME.undo.push(meSnap()); meRestore(ME.redo.pop()); ME.dirty = true; meMsg('Rehecho'); }

function meInitMeshes() {
  for (const it of MAP_ITEMS) {
    if (it.mesh) { it.mesh.matrixAutoUpdate = true; continue; }   // los modelos fijos tenian la matriz congelada: por eso no se movian en vivo
    // Buscar si existe un mesh en scene en las coordenadas
    scene.traverse(o => {
      if (it.mesh) return;
      if (o.isMesh && Math.abs(o.position.x - it.x) < 0.35 && Math.abs(o.position.z - it.z) < 0.35) {
        if (!o.userData.mapItem) { it.mesh = o; o.userData.mapItem = it; }
      }
    });
    // Si no tiene mesh propio (por ejemplo bloques instanciados), crear volumen proxy
    if (!it.mesh) {
      const dm = it.kind === 'p' ? (PROP_DIMS[it.model] || [3, 3]) : [it.w || 8, it.d || 8];
      const h = it.h || (it.kind === 'p' ? 5 : 10);
      const geo = new THREE.BoxGeometry(dm[0], h, dm[1]);
      const mat = new THREE.MeshLambertMaterial({ color: it.color || 0x6688aa, transparent: true, opacity: 0.22, depthWrite: false });
      const m = new THREE.Mesh(geo, mat);
      m.position.set(it.x, h / 2, it.z);
      m.rotation.y = it.ry || 0;
      m.userData.mapItem = it;
      m.userData.isProxy = true;
      scene.add(m);
      it.mesh = m;
    }
  }
}

function meBuildGizmo() {
  if (ME.gizmo) return;
  const grp = new THREE.Group();
  grp.name = 'MapEditor3DGizmo';

  // Jaula delimitadora de alambre dorado anime
  const wireMat = new THREE.LineBasicMaterial({ color: 0xffd400, depthTest: false, transparent: true, opacity: 0.95 });
  const wire = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.BoxGeometry(1, 1, 1)), wireMat);
  wire.renderOrder = 9999;
  grp.add(wire);
  ME.wireBox = wire;

  // Anillo celestial en el suelo
  const rGeo = new THREE.RingGeometry(1.4, 1.6, 36);
  rGeo.rotateX(-Math.PI / 2);
  const rMat = new THREE.MeshBasicMaterial({ color: 0xffd400, side: THREE.DoubleSide, depthTest: false, transparent: true, opacity: 0.85 });
  const ring = new THREE.Mesh(rGeo, rMat);
  ring.position.y = 0.05;
  ring.renderOrder = 9999;
  grp.add(ring);
  ME.groundRing = ring;

  // Flecha cian de orientación frontal (ángulo de giro ry)
  const shape = new THREE.Shape();
  shape.moveTo(0, 2.4);
  shape.lineTo(0.75, 1.3);
  shape.lineTo(-0.75, 1.3);
  shape.closePath();
  const aGeo = new THREE.ShapeGeometry(shape);
  aGeo.rotateX(-Math.PI / 2);
  const aMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, side: THREE.DoubleSide, depthTest: false, transparent: true, opacity: 0.95 });
  const arrow = new THREE.Mesh(aGeo, aMat);
  arrow.position.y = 0.06;
  arrow.renderOrder = 9999;
  grp.add(arrow);
  ME.dirArrow = arrow;

  scene.add(grp);
  grp.visible = false;
  ME.gizmo = grp;
}

function meUpdateGizmo() {
  if (!ME.gizmo) meBuildGizmo();
  const tag = $('me-floating-tag');
  if (!ME.open || !ME.sel || (ME.sel.del && !ME.showDel)) {
    ME.gizmo.visible = false;
    if (tag) tag.classList.add('hidden');
    return;
  }
  const s = ME.sel;
  ME.gizmo.visible = (ME.mode === '3d');
  ME.gizmo.position.set(s.x, 0, s.z);
  ME.gizmo.rotation.y = s.ry || 0;

  const dm = s.kind === 'p' ? (PROP_DIMS[s.model] || [3, 3]) : [s.w || 8, s.d || 8];
  const w = dm[0] * (s.sx || 1), d = dm[1] * (s.sz || 1), h = (s.h || (s.kind === 'p' ? 5 : 10)) * (s.sy || 1);
  if (ME.hg) { ME.hg.position.set(s.x, 0, s.z); ME.hg.rotation.y = s.ry || 0; ME.hg.visible = ME.mode === '3d' && s.kind === 'r'; }
  ME.wireBox.scale.set(w, h, d);
  ME.wireBox.position.set(0, h / 2, 0);

  const radius = Math.max(w, d) * 0.65;
  ME.groundRing.scale.set(radius, 1, radius);
  ME.dirArrow.scale.set(radius * 0.6, 1, radius * 0.6);
  ME.dirArrow.position.z = radius * 0.35;

  // Actualizar cartel flotante 3D
  if (tag && ME.mode === '3d') {
    const screenPos = new THREE.Vector3(s.x, h + 1.2, s.z).project(camera);
    if (screenPos.z < 1) {
      const rx = (screenPos.x * 0.5 + 0.5) * innerWidth;
      const ry = (-screenPos.y * 0.5 + 0.5) * innerHeight;
      tag.style.left = rx + 'px';
      tag.style.top = ry + 'px';
      tag.classList.remove('hidden');
      $('me-tag-name').textContent = s.label || s.model.replace(/_/g, ' ').toUpperCase();
      $('me-tag-coords').textContent = `X: ${s.x.toFixed(1)}  Z: ${s.z.toFixed(1)}  ·  ${Math.round(((s.ry || 0) * 180 / Math.PI) % 360)}°`;
    } else {
      tag.classList.add('hidden');
    }
  }
}

function meUpdateCam(dt) {
  if (!ME.open || ME.mode !== '3d') return;
  const speed = (ME.keys['ShiftLeft'] || ME.keys['ShiftRight'] ? 65 : 28) * dt;
  const fwd = new THREE.Vector3();
  camera.getWorldDirection(fwd);
  const fwdH = new THREE.Vector3(fwd.x, 0, fwd.z).normalize();
  const right = new THREE.Vector3().crossVectors(fwd, camera.up).normalize();

  if (ME.keys['KeyW'] || ME.keys['ArrowUp']) camera.position.addScaledVector(fwdH, speed);
  if (ME.keys['KeyS'] || ME.keys['ArrowDown']) camera.position.addScaledVector(fwdH, -speed);
  if (ME.keys['KeyA'] || ME.keys['ArrowLeft']) camera.position.addScaledVector(right, -speed);
  if (ME.keys['KeyD'] || ME.keys['ArrowRight']) camera.position.addScaledVector(right, speed);
  if (ME.keys['KeyE'] || ME.keys['Space']) camera.position.y += speed;
  if (ME.keys['KeyQ']) camera.position.y = Math.max(0.5, camera.position.y - speed);

  meUpdateGizmo();
}

function meFocus(it) {
  const target = it ? it : (ME.sel ? ME.sel : { x: 0, z: 20 });
  const tx = target.x, tz = target.z;
  ME.camTarget.set(tx, 2, tz);
  camera.position.set(tx, 20, tz + 28);
  camera.lookAt(ME.camTarget);
  ME.camYaw = Math.atan2(camera.position.x - tx, camera.position.z - tz);
  ME.camPitch = -0.55;
  meUpdateGizmo();
  meMsg('Cámara centrada en ' + (target.label || target.model?.replace(/_/g, ' ') || 'centro'));
}

const meRect = it => {
  const dm = it.kind === 'p' ? (PROP_DIMS[it.model] || [3, 3]) : [it.w, it.d], w = dm[0], d = dm[1], ox = dm[2] || 0, oz = dm[3] || 0, c = Math.cos(it.ry || 0), s = Math.sin(it.ry || 0);
  return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([lx, lz]) => { lx += ox; lz += oz; return [it.x + lx * c + lz * s, it.z - lx * s + lz * c]; });
};
const meHit = (it, x, z) => {
  const dm = it.kind === 'p' ? (PROP_DIMS[it.model] || [3, 3]) : [it.w, it.d], c = Math.cos(it.ry || 0), s = Math.sin(it.ry || 0), dx = x - it.x, dz = z - it.z;
  const lx = dx * c - dz * s - (dm[2] || 0), lz = dx * s + dz * c - (dm[3] || 0);
  return Math.abs(lx) <= dm[0] / 2 && Math.abs(lz) <= dm[1] / 2;
};
const meW2S = (x, z) => [(x - ME.cx) * ME.sc + ME.cv.width / 2, (z - ME.cz) * ME.sc + ME.cv.height / 2];
const meS2W = (px, pz) => [(px - ME.cv.width / 2) / ME.sc + ME.cx, (pz - ME.cv.height / 2) / ME.sc + ME.cz];

function meDraw() {
  if (!ME.open) return;
  const g = ME.g, W = ME.cv.width, H = ME.cv.height;
  g.clearRect(0, 0, W, H);
  if (ME.mode === '3d') {
    // En modo 3D el canvas es transparente para dejar ver el mundo 3D nativo
    return;
  }
  // En modo 2D dibujamos el esquema arquitectónico
  g.fillStyle = '#2a4f33'; g.fillRect(0, 0, W, H);
  g.beginPath(); const x0 = ME.cx - W / 2 / ME.sc, x1 = ME.cx + W / 2 / ME.sc;
  g.moveTo(...meW2S(x0, SHORE(x0))); for (let x = x0; x <= x1; x += 2) g.lineTo(...meW2S(x, SHORE(x))); g.lineTo(...meW2S(x1, 400)); g.lineTo(...meW2S(x0, 400)); g.closePath(); g.fillStyle = '#25638c'; g.fill();
  g.beginPath(); g.moveTo(...meW2S(x0, SHORE(x0))); for (let x = x0; x <= x1; x += 2) g.lineTo(...meW2S(x, SHORE(x))); g.strokeStyle = '#d6c28c'; g.lineWidth = 6 * Math.min(1, ME.sc / 4); g.stroke();
  g.beginPath(); g.arc(...meW2S(0, 0), CITY.core * ME.sc, 0, TAU); g.fillStyle = '#3d7d44'; g.fill();
  g.strokeStyle = '#ffffff22'; g.lineWidth = 2; g.beginPath(); g.arc(...meW2S(0, 0), CITY.bounds * ME.sc, 0, TAU); g.stroke();
  const rd = (x, z, w, d) => { const [a, b] = meW2S(x - w / 2, z - d / 2); g.fillRect(a, b, w * ME.sc, d * ME.sc); };
  g.fillStyle = '#53a24c'; for (const pk of CITY.parks) rd(pk.x, pk.z, pk.w, pk.d);
  g.fillStyle = '#9aa6b2'; rd(0, 0, 62.4, 62.4); rd(0, -46.5, 12, 31); rd(0, 46.5, 12, 31); rd(-46.5, 0, 31, 12); rd(46.5, 0, 31, 12); rd(0, -54, 28, 16);
  g.fillStyle = '#cfd7df'; rd(0, 0, 50, 50);
  g.strokeStyle = '#ffffff12'; g.lineWidth = 1; const gs = ME.sc > 6 ? 5 : 10;
  for (let x = Math.ceil(x0 / gs) * gs; x <= x1; x += gs) { const [a] = meW2S(x, 0); g.beginPath(); g.moveTo(a, 0); g.lineTo(a, H); g.stroke(); }
  const z0 = ME.cz - H / 2 / ME.sc, z1 = ME.cz + H / 2 / ME.sc; for (let z = Math.ceil(z0 / gs) * gs; z <= z1; z += gs) { const [, b] = meW2S(0, z); g.beginPath(); g.moveTo(0, b); g.lineTo(W, b); g.stroke(); }
  for (const it of MAP_ITEMS) {
    if (it.del && !ME.showDel) continue;
    const poly = meRect(it), sel = it === ME.sel;
    g.beginPath(); poly.forEach(([x, z], i) => { const [a, b] = meW2S(x, z); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.closePath();
    const base = it.kind === 'b' ? (it.color || '#b0a090') : /palm/.test(it.model) ? '#2f8f4a' : /sombrilla/.test(it.model) ? '#e0a040' : /barca|velero|muelle/.test(it.model) ? '#8a6a44' : '#c9b78a';
    g.globalAlpha = it.del ? .35 : .92; g.fillStyle = base; g.fill(); g.globalAlpha = 1;
    g.lineWidth = sel ? 3 : it.added ? 2 : 1; g.strokeStyle = sel ? '#ffe600' : it.del ? '#ff4d4d' : it.added ? '#5dff9a' : '#0008'; g.stroke();
    if (it.del) { g.strokeStyle = '#ff4d4d'; g.beginPath(); const [a, b] = meW2S(poly[0][0], poly[0][1]), [c, d] = meW2S(poly[2][0], poly[2][1]); g.moveTo(a, b); g.lineTo(c, d); g.moveTo(...meW2S(poly[1][0], poly[1][1])); g.lineTo(...meW2S(poly[3][0], poly[3][1])); g.stroke(); }
    if (ME.sc >= 3.2 || sel) { const [a, b] = meW2S(it.x, it.z); g.fillStyle = '#000c'; g.font = '11px sans-serif'; g.textAlign = 'center'; const t = it.label || it.model.replace(/_/g, ' '); g.fillText(t, a, b + 4); }
  }
  g.fillStyle = '#fff9'; g.font = '11px monospace'; g.textAlign = 'left'; g.fillText(`x ${ME.cx.toFixed(0)}  z ${ME.cz.toFixed(0)}  ·  zoom ${ME.sc.toFixed(1)}`, 10, H - 10);
}

ME.closed = ME.closed || new Set();
const meNice = it => (it.label || it.model.replace(/_/g, ' ')).replace(/^./, c => c.toUpperCase());
function meList() {
  const box = $('me-list'); if (!box) return; box.innerHTML = '';
  const q = ME.filter.toLowerCase(), groups = [
    { id: 'b', name: 'Edificios', items: [] },
    { id: 'p', name: 'Props y adornos', items: [] },
    { id: 'o', name: 'Objetos del mapa', items: [] },
    { id: 'r', name: 'Caminos', items: [] }
  ];
  let total = 0;
  for (const it of MAP_ITEMS) {
    const name = meNice(it); if (q && !name.toLowerCase().includes(q)) continue;
    if (it.mesh && it.mesh.userData && it.mesh.userData.beachA) continue;   // la playa no existe en esta partida
    groups[it.kind === 'b' ? 0 : it.kind === 'o' ? 2 : it.kind === 'r' ? 3 : 1].items.push([it, name]); total++;
  }
  const row = (it, name) => {
    const d = document.createElement('div');
    d.className = 'tr-i ' + it.kind + (it === ME.sel ? ' on' : '') + (it.del ? ' del' : '') + (it.added ? ' add' : '');
    const moved = !it.added && !it.del && (Math.abs(it.x - it.ox) > 1e-6 || Math.abs(it.z - it.oz) > 1e-6 || Math.abs((it.ry || 0) - (it.ory || 0)) > 1e-6);
    d.innerHTML = '<span class="ic"></span><span class="nm"></span>' + (it.added ? '<span class="bd">copia</span>' : it.del ? '<span class="bd">borrado</span>' : moved ? '<span class="bd mv">movido</span>' : '');
    d.querySelector('.nm').textContent = name;
    d.addEventListener('click', () => { meSelect(it); meFocus(it); });
    return d;
  };
  for (const g of groups) {
    if (!g.items.length) continue;
    const open = q || !ME.closed.has(g.id);
    const f = document.createElement('div'); f.className = 'tr-f' + (open ? ' open' : '');
    f.innerHTML = '<span class="ar">&#9654;</span><span></span><em>' + g.items.length + '</em>'; f.children[1].textContent = g.name;
    f.addEventListener('click', () => { if (ME.closed.has(g.id)) ME.closed.delete(g.id); else ME.closed.add(g.id); meList(); });
    box.appendChild(f);
    if (!open) continue;
    // los props se agrupan por modelo (palmeras, sombrillas...); los edificios van sueltos
    if (g.id === 'p' || g.id === 'o') {
      const by = new Map(); for (const [it, name] of g.items) { if (!by.has(name)) by.set(name, []); by.get(name).push(it); }
      for (const [name, list] of [...by.entries()].sort((x, y) => x[0].localeCompare(y[0]))) {
        if (list.length === 1) { box.appendChild(row(list[0], name)); continue; }
        const k = g.id + ':' + name, kopen = q || ME.sel && list.includes(ME.sel) || !ME.closed.has(k) && false;
        const kf = document.createElement('div'); kf.className = 'tr-f tr-k' + (kopen || ME.opened && ME.opened.has(k) ? ' open' : '');
        const isOpen = !!(q || (ME.opened && ME.opened.has(k)) || (ME.sel && list.includes(ME.sel)));
        kf.className = 'tr-f tr-k' + (isOpen ? ' open' : '');
        kf.innerHTML = '<span class="ar">&#9654;</span><span></span><em>' + list.length + '</em>'; kf.children[1].textContent = name;
        kf.addEventListener('click', () => { ME.opened = ME.opened || new Set(); if (ME.opened.has(k)) ME.opened.delete(k); else ME.opened.add(k); meList(); });
        box.appendChild(kf);
        if (isOpen) for (const it of list) box.appendChild(row(it, name + ' ' + (list.indexOf(it) + 1)));
      }
    } else for (const [it, name] of g.items) box.appendChild(row(it, name));
  }
  const c = $('me-count'); if (c) c.textContent = total + ' objetos';
  const on = box.querySelector('.tr-i.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
}

function meStatus() {
  const st = $('me-status'); if (!st) return;
  st.classList.toggle('dirty', !!ME.dirty);
  const s = ME.sel, a = $('me-stat'), b = $('me-stat2');
  if (a) a.textContent = s ? meNice(s) + (s.kind === 'b' ? '  -  edificio' : s.kind === 'o' ? '  -  objeto' : s.kind === 'r' ? '  -  camino' : '  -  prop') : 'Nada elegido';
  if (b) b.textContent = s ? 'X ' + s.x.toFixed(1) + '   Z ' + s.z.toFixed(1) + '   giro ' + Math.round(((s.ry || 0) * 180 / Math.PI) % 360) + ' grados' : 'Cuadricula ' + (ME.snap ? '0.5 m' : 'libre');
}

const ROAD_MATS = [['asfalto', 'Asfalto'], ['losas', 'Losas de la plaza'], ['concreto', 'Concreto'], ['tierra', 'Tierra'], ['cesped', 'Cesped']];
function meRoadFields(def, onChange) {
  return `<div class="pp-row"><label>Ancho (m)</label><input data-rf="w" type="number" min="1" max="40" step="0.5" value="${def.w}"></div>
    <div class="pp-row"><label>Material</label><select data-rf="mat">${ROAD_MATS.map(m => `<option value="${m[0]}"${def.mat === m[0] ? ' selected' : ''}>${m[1]}</option>`).join('')}</select></div>
    <div class="pp-row"><label>Borde de neon</label><input data-rf="edge" type="checkbox"${def.edge ? ' checked' : ''}></div>
    <div class="pp-row"><label>Marcas doradas</label><input data-rf="marks" type="checkbox"${def.marks ? ' checked' : ''}></div>`;
}
function meBindRoadFields(root, def, onChange) {
  root.querySelectorAll('[data-rf]').forEach(el => el.addEventListener('change', () => {
    const k = el.dataset.rf;
    if (k === 'w') def.w = Math.min(40, Math.max(1, +el.value || 6)); else if (k === 'mat') def.mat = el.value; else def[k] = el.checked;
    onChange();
  }));
}
function meProps() {
  const s = ME.sel, box = $('me-props'); if (!box) return;
  meStatus();
  if (ME.tool === 'road') {
    const dr = ME.draft;
    box.innerHTML = `<div class="pp-head"><b>Dibujando un camino</b><span>Haz clic en el suelo para poner cada punto. Doble clic o Enter para terminar. Retroceso quita el ultimo punto. Esc cancela.</span></div>
      <div><div class="pp-sec">Camino nuevo</div>${meRoadFields(dr)}<div class="pp-row"><label>Puntos</label><span>${dr.pts.length}</span></div></div>
      <div class="pp-act"><button id="pp-fin" type="button">Terminar</button><button id="pp-cancel" type="button" class="danger">Cancelar</button></div>`;
    meBindRoadFields(box, dr, meDraftRebuild);
    $('pp-fin').addEventListener('click', meFinishRoad); $('pp-cancel').addEventListener('click', meCancelRoad);
    return;
  }
  if (!s) { box.innerHTML = '<div class="pp-empty">Elige un modelo del mapa o del Explorador para ver y cambiar sus propiedades.<br><br>Puedes arrastrarlo directo en la vista 3D.<br><br>Para trazar un camino nuevo usa el boton <b>Camino</b> de arriba.</div>'; return; }
  const origen = s.added ? 'Creado por ti' : s.del ? 'Borrado (se quita del juego)' : 'Original del mapa';
  const tipo = s.kind === 'b' ? 'Edificio 3D' : s.kind === 'o' ? 'Objeto del mapa' : s.kind === 'r' ? 'Camino' : 'Prop / adorno';
  const esObj = s.kind === 'o', esRoad = s.kind === 'r';
  const pts = esRoad ? roadAbsPts(s) : null;
  box.innerHTML = `<div class="pp-head"><b></b><span>${tipo}  -  ${origen}</span></div>
    <div><div class="pp-sec">Posicion</div>
      <div class="pp-row"><label for="me-x">X</label><input id="me-x" type="number" step="0.5" value="${s.x.toFixed(2)}"></div>
      <div class="pp-row"><label for="me-z">Z</label><input id="me-z" type="number" step="0.5" value="${s.z.toFixed(2)}"></div></div>
    <div><div class="pp-sec">Rotacion</div>
      <div class="pp-row"><label for="me-ry">Giro (grados)</label><input id="me-ry" type="number" step="15" value="${Math.round((s.ry || 0) * 180 / Math.PI)}"></div></div>
    ${esObj ? `<div><div class="pp-sec">Tamano (veces el original)</div>
      <div class="pp-row"><label for="me-sx">Ancho X</label><input id="me-sx" type="number" min="0.1" max="8" step="0.1" value="${(s.sx || 1).toFixed(2)}"></div>
      <div class="pp-row"><label for="me-sy">Alto Y</label><input id="me-sy" type="number" min="0.1" max="8" step="0.1" value="${(s.sy || 1).toFixed(2)}"></div>
      <div class="pp-row"><label for="me-sz">Largo Z</label><input id="me-sz" type="number" min="0.1" max="8" step="0.1" value="${(s.sz || 1).toFixed(2)}"></div>
      <div class="pp-row"><label for="me-prop">Proporcional</label><input id="me-prop" type="checkbox"${ME.propo !== false ? ' checked' : ''}></div>
      <div class="pp-act"><button id="pp-big" type="button">Agrandar 10%</button><button id="pp-small" type="button">Achicar 10%</button></div></div>` : ''}
    ${esRoad ? `<div><div class="pp-sec">Camino</div>${meRoadFields(s.def)}</div>
      <div><div class="pp-sec">Puntos (${pts.length})</div><div id="pp-pts">${pts.map((p, i) => `<div class="pp-pt"><span>${i + 1}</span><input data-px="${i}" type="number" step="0.5" value="${p[0].toFixed(1)}"><input data-pz="${i}" type="number" step="0.5" value="${p[1].toFixed(1)}"><button data-pd="${i}" type="button" title="Quitar este punto">x</button></div>`).join('')}</div>
        <div class="pp-act" style="margin-top:6px"><button id="pp-addpt" type="button">Agregar punto</button><button id="pp-subd" type="button">Dividir tramos</button></div>
        <small style="color:#9aa1b0;display:block;margin-top:6px">Tambien puedes arrastrar las bolitas amarillas en la vista 3D, y hacer doble clic sobre el camino para agregar un punto.</small></div>` : ''}
    <div><div class="pp-sec">Acciones</div>
      <div class="pp-act"><button id="pp-dup" type="button">Duplicar</button><button id="pp-rot" type="button">Girar 90</button><button id="pp-ctr" type="button">Centrar camara</button><button id="pp-del" type="button" class="danger">${s.del ? 'Restaurar' : 'Borrar'}</button></div></div>`;
  box.querySelector('.pp-head b').textContent = meNice(s);
  const set = () => {
    mePush();
    s.x = +$('me-x').value || 0;
    s.z = +$('me-z').value || 0;
    if ($('me-ry')) s.ry = (+$('me-ry').value || 0) * Math.PI / 180;
    if (s.mesh) {
      s.mesh.position.x = s.x;
      s.mesh.position.z = s.z;
      if (s.ry != null) s.mesh.rotation.y = s.ry;
    }
    if (s.sync) s.sync();
    meUpdateGizmo(); meStatus(); meList();
    if (ME.mode === '2d') meDraw();
  };
  for (const id of ['me-x', 'me-z', 'me-ry']) if ($(id)) $(id).addEventListener('change', set);
  if (esObj) {
    ME.propo = ME.propo !== false;
    const apply = (ax, v) => {
      mePush(); v = Math.min(8, Math.max(0.1, v || 1));
      if ($('me-prop').checked) { const k = v / (s[ax] || 1); s.sx = Math.min(8, Math.max(0.1, (s.sx || 1) * k)); s.sy = Math.min(8, Math.max(0.1, (s.sy || 1) * k)); s.sz = Math.min(8, Math.max(0.1, (s.sz || 1) * k)); }
      else s[ax] = v;
      if (s.sync) s.sync(); meUpdateGizmo(); meProps();
    };
    $('me-sx').addEventListener('change', e => apply('sx', +e.target.value));
    $('me-sy').addEventListener('change', e => apply('sy', +e.target.value));
    $('me-sz').addEventListener('change', e => apply('sz', +e.target.value));
    $('me-prop').addEventListener('change', e => { ME.propo = e.target.checked; });
    $('pp-big').addEventListener('click', () => meScale(1.1));
    $('pp-small').addEventListener('click', () => meScale(1 / 1.1));
  }
  if (esRoad) {
    meBindRoadFields(box, s.def, () => { mePush(); s.rebuild(); meUpdateGizmo(); meProps(); });
    box.querySelectorAll('[data-px],[data-pz]').forEach(el => el.addEventListener('change', () => {
      const i = +(el.dataset.px != null ? el.dataset.px : el.dataset.pz), cur = roadAbsPts(s)[i];
      mePush(); meSetRoadPoint(s, i, el.dataset.px != null ? +el.value : cur[0], el.dataset.pz != null ? +el.value : cur[1]);
    }));
    box.querySelectorAll('[data-pd]').forEach(el => el.addEventListener('click', () => { if (s.lp.length <= 2) { meMsg('Un camino necesita al menos 2 puntos.'); return; } mePush(); s.lp.splice(+el.dataset.pd, 1); s.rebuild(); meHandlesRefresh(); meUpdateGizmo(); meProps(); }));
    $('pp-addpt').addEventListener('click', () => {
      mePush(); const n = s.lp.length, a = s.lp[n - 1], b = s.lp[n - 2], dx = a[0] - b[0], dz = a[1] - b[1], l = Math.hypot(dx, dz) || 1;
      s.lp.push([a[0] + dx / l * 6, a[1] + dz / l * 6]); s.rebuild(); meHandlesRefresh(); meUpdateGizmo(); meProps();
    });
    $('pp-subd').addEventListener('click', () => {
      mePush(); const out = []; const L = s.lp, n = s.def.closed ? L.length : L.length - 1;
      for (let i = 0; i < L.length; i++) { out.push(L[i]); if (i < n) { const q = L[(i + 1) % L.length]; out.push([(L[i][0] + q[0]) / 2, (L[i][1] + q[1]) / 2]); } }
      s.lp = out; s.rebuild(); meHandlesRefresh(); meUpdateGizmo(); meProps();
    });
  }
  $('pp-dup').addEventListener('click', meDup);
  $('pp-rot').addEventListener('click', () => meRotate(90));
  $('pp-ctr').addEventListener('click', () => meFocus(ME.sel));
  $('pp-del').addEventListener('click', meDelete);
}

// ---- tamano: agrandar o achicar lo elegido ----
function meScale(k) {
  const s = ME.sel; if (!s || s.kind !== 'o') { meMsg('Elige un objeto del mapa para cambiarle el tamano.'); return; }
  mePush();
  const f = v => Math.min(8, Math.max(0.1, (v || 1) * k));
  s.sx = f(s.sx); s.sy = f(s.sy); s.sz = f(s.sz);
  if (s.sync) s.sync(); meUpdateGizmo(); meProps();
  meMsg('Tamano x' + (s.sx).toFixed(2));
}

// ---- caminos: puntos en el mundo, bolitas para arrastrar y herramienta de dibujo ----
const roadAbsPts = it => { const c = Math.cos(it.ry || 0), sn = Math.sin(it.ry || 0); return it.lp.map(([x, z]) => [it.x + x * c + z * sn, it.z - x * sn + z * c]); };
const roadToLocal = (it, X, Z) => { const c = Math.cos(it.ry || 0), sn = Math.sin(it.ry || 0), dx = X - it.x, dz = Z - it.z; return [dx * c - dz * sn, dx * sn + dz * c]; };
function meSetRoadPoint(it, i, X, Z) {
  if (ME.snap) { X = Math.round(X * 2) / 2; Z = Math.round(Z * 2) / 2; }
  it.lp[i] = roadToLocal(it, X, Z); it.rebuild(); meHandlesRefresh(); meUpdateGizmo(); meStatus();
}
function meHandlesRefresh() {
  if (!ME.hg) { ME.hg = new THREE.Group(); ME.hg.name = 'MapEditorRoadHandles'; scene.add(ME.hg); }
  for (const c of [...ME.hg.children]) { ME.hg.remove(c); c.geometry.dispose(); c.material.dispose(); }
  const s = ME.sel;
  if (!ME.open || !s || s.kind !== 'r' || s.del) { ME.hg.visible = false; return; }
  s.lp.forEach((p, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 10), new THREE.MeshBasicMaterial({ color: i === 0 ? 0x5dff9a : 0xffd400, depthTest: false, transparent: true, opacity: 0.95 }));
    m.position.set(p[0], 0.5, p[1]); m.renderOrder = 9999; m.userData.hIdx = i; ME.hg.add(m);
  });
  ME.hg.position.set(s.x, 0, s.z); ME.hg.rotation.y = s.ry || 0; ME.hg.visible = ME.mode === '3d';
}
function meGroundPt(cx, cy) {
  ME.mouse2d.x = (cx / innerWidth) * 2 - 1; ME.mouse2d.y = -(cy / innerHeight) * 2 + 1;
  ME.raycaster.setFromCamera(ME.mouse2d, camera);
  const pt = new THREE.Vector3();
  return ME.raycaster.ray.intersectPlane(ME.groundPlane, pt) ? pt : null;
}
function meHandleHit(cx, cy) {
  if (!ME.hg || !ME.hg.visible || !ME.hg.children.length) return null;
  ME.mouse2d.x = (cx / innerWidth) * 2 - 1; ME.mouse2d.y = -(cy / innerHeight) * 2 + 1;
  ME.raycaster.setFromCamera(ME.mouse2d, camera);
  ME.hg.updateMatrixWorld(true);
  const h = ME.raycaster.intersectObjects(ME.hg.children, false);
  return h.length ? h[0].object.userData.hIdx : null;
}
function meHandleDrag(e) {
  const s = ME.sel, pt = meGroundPt(e.clientX, e.clientY); if (!s || !pt) return;
  if (!ME.hdrag.moved) { mePush(); ME.hdrag.moved = true; }
  meSetRoadPoint(s, ME.hdrag.idx, pt.x, pt.z); meProps();
}
// insertar un punto en el tramo mas cercano al clic (doble clic sobre el camino elegido)
function meInsertRoadPoint(cx, cy) {
  const s = ME.sel, pt = meGroundPt(cx, cy); if (!s || s.kind !== 'r' || !pt) return false;
  const [lx, lz] = roadToLocal(s, pt.x, pt.z), L = s.lp, n = s.def.closed ? L.length : L.length - 1;
  let best = -1, bd = 1e9;
  for (let i = 0; i < n; i++) {
    const a = L[i], b = L[(i + 1) % L.length], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((lx - a[0]) * dx + (lz - a[1]) * dz) / l2));
    const d = Math.hypot(lx - (a[0] + dx * t), lz - (a[1] + dz * t)); if (d < bd) { bd = d; best = i; }
  }
  if (best < 0 || bd > s.def.w) return false;
  mePush(); L.splice(best + 1, 0, [lx, lz]); s.rebuild(); meHandlesRefresh(); meUpdateGizmo(); meProps(); return true;
}
// ---- herramienta: dibujar un camino nuevo ----
ME.tool = 'sel'; ME.draft = { pts: [], w: 6, mat: 'asfalto', edge: false, marks: false };
function meToolRoad(on) {
  ME.tool = on ? 'road' : 'sel';
  const b = $('me-road'); if (b) b.classList.toggle('on', on);
  if (!on) { if (ME.draftG) { scene.remove(ME.draftG); ME.draftG = null; } ME.draft.pts = []; }
  else { ME.sel = null; meUpdateGizmo(); meHandlesRefresh(); meList(); meMsg('Camino: haz clic en el suelo para poner puntos'); }
  meProps();
}
function meDraftRebuild() {
  if (ME.draftG) { scene.remove(ME.draftG); for (const c of ME.draftG.children) c.geometry.dispose(); ME.draftG = null; }
  const pts = ME.draft.pts.concat(ME.draft.hover ? [ME.draft.hover] : []);
  if (!ME.open || ME.tool !== 'road' || pts.length < 2) return;
  const g = new THREE.Group();
  for (const m of CITY.roadBuild(pts, { w: ME.draft.w, mat: ME.draft.mat, edge: ME.draft.edge, marks: ME.draft.marks })) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0.65; g.add(m); }
  scene.add(g); ME.draftG = g;
}
function meDraftAdd(pt) {
  if (!pt) return; let x = pt.x, z = pt.z; if (ME.snap) { x = Math.round(x * 2) / 2; z = Math.round(z * 2) / 2; }
  const L = ME.draft.pts; if (L.length && Math.hypot(L[L.length - 1][0] - x, L[L.length - 1][1] - z) < 0.2) return;
  L.push([x, z]); meDraftRebuild(); meProps();
}
function meFinishRoad() {
  const d = ME.draft, pts = d.pts.filter((p, i) => !i || Math.hypot(p[0] - d.pts[i - 1][0], p[1] - d.pts[i - 1][1]) > 0.2);
  if (pts.length < 2) { meMsg('Un camino necesita al menos 2 puntos.'); return; }
  mePush();
  const it = roadItem('r_' + Date.now().toString(36) + (++ME.counter), { name: 'Camino nuevo', pts, w: d.w, mat: d.mat, edge: d.edge, marks: d.marks }, true);
  meToolRoad(false); meSelect(it); meMsg('Camino creado');
}
function meCancelRoad() { meToolRoad(false); meMsg('Camino cancelado'); }

function meSelect(it) {
  ME.sel = it;
  meHandlesRefresh();
  meUpdateGizmo();
  if (ME.mode === '2d') meDraw();
  meList();
  meProps();
}

function meDelete() {
  const s = ME.sel; if (!s) return;
  if (s.kind === 'b' && s.label === 'TORRE AURORA') { meMsg('La Torre Aurora no se puede borrar (tiene el ascensor), pero sí moverla.'); return; }
  mePush();
  if (s.added) {
    if (s.mesh && s.mesh.parent) s.mesh.parent.remove(s.mesh);
    MAP_ITEMS.splice(MAP_ITEMS.indexOf(s), 1);
    ME.sel = null;
  } else {
    s.del = !s.del;
    if (s.sync) s.sync();
    if (s.mesh) s.mesh.visible = !s.del || ME.showDel;
  }
  meUpdateGizmo();
  if (ME.mode === '2d') meDraw();
  meList();
  meProps();
  meMsg(s ? (s.del ? 'Modelo borrado' : 'Modelo restaurado') : 'Eliminado');
}

function meDup() {
  const s = ME.sel; if (!s) return;
  if (s.kind === 'o') { meMsg('Duplicar objetos del mapa llega en la siguiente etapa. Por ahora se pueden mover, girar, agrandar y borrar.'); return; }
  if (s.kind === 'r') {
    mePush();
    const n = roadItem('r_' + Date.now().toString(36) + (++ME.counter), { name: s.def.name + ' (copia)', pts: roadAbsPts(s).map(p => [p[0] + 4, p[1] + 4]), w: s.def.w, mat: s.def.mat, edge: s.def.edge, marks: s.def.marks, closed: s.def.closed }, true);
    meSelect(n); meFocus(n); meMsg('Camino duplicado'); return;
  }
  mePush();
  const n = Object.assign({}, s, {
    key: 'a' + Date.now().toString(36) + (++ME.counter),
    added: true, del: false,
    from: s.added ? s.from : s.key,
    x: s.x + 3, z: s.z + 3, ox: s.x + 3, oz: s.z + 3
  });
  if (s.kind === 'b') { n.label = ''; }
  // Clonar el modelo 3D en la escena
  if (s.mesh) {
    const clone = s.mesh.clone();
    clone.position.set(n.x, s.mesh.position.y, n.z);
    clone.rotation.y = n.ry || 0;
    clone.userData.mapItem = n;
    scene.add(clone);
    n.mesh = clone;
  }
  MAP_ITEMS.push(n);
  meSelect(n);
  meFocus(n);
  meMsg('Duplicado: ' + (n.label || n.model.replace(/_/g, ' ')));
}

function meRotate(deg = 90) {
  const s = ME.sel; if (!s) return;
  mePush();
  s.ry = ((s.ry || 0) + deg * Math.PI / 180) % TAU;
  if (s.mesh) s.mesh.rotation.y = s.ry;
  if (s.sync) s.sync();
  meUpdateGizmo();
  meProps();
  if (ME.mode === '2d') meDraw();
  meMsg('Girado ' + deg + '°');
}

function meMsg(t) {
  ME.msg = t; const m = $('me-msg');
  if (m) { m.textContent = t; clearTimeout(ME.mt); ME.mt = setTimeout(() => { m.textContent = ''; }, 5000); }
}

function meExportJSON() {
  const E = { v: 1, mv: {}, del: [], add: [], roads: {} };
  const r2 = v => +(+v).toFixed(2);
  for (const it of MAP_ITEMS) {
    if (it.kind === 'r') {
      if (it.del) { if (!it.added) E.del.push(it.key); continue; }
      const abs = { name: it.def.name, pts: roadAbsPts(it).map(p => [r2(p[0]), r2(p[1])]), w: r2(it.def.w), mat: it.def.mat, edge: !!it.def.edge, marks: !!it.def.marks, closed: !!it.def.closed };
      const norm = JSON.stringify({ pts: abs.pts, w: abs.w, mat: abs.mat, edge: abs.edge, marks: abs.marks, closed: abs.closed });
      if (!it.added && it.base && it.base === norm) continue;
      E.roads[it.key] = abs; continue;
    }
    if (it.added) { if (!it.del) E.add.push({ id: it.key, kind: it.kind, model: it.model, from: it.from, x: +it.x.toFixed(2), z: +it.z.toFixed(2), ry: +(it.ry || 0).toFixed(3) }); continue; }
    if (it.del) { E.del.push(it.key); continue; }
    const scaled = Math.abs((it.sx || 1) - 1) > 1e-6 || Math.abs((it.sy || 1) - 1) > 1e-6 || Math.abs((it.sz || 1) - 1) > 1e-6;
    if (Math.abs(it.x - it.ox) > 1e-6 || Math.abs(it.z - it.oz) > 1e-6 || Math.abs((it.ry || 0) - (it.ory || 0)) > 1e-6 || scaled) {
      E.mv[it.key] = { x: +it.x.toFixed(2), z: +it.z.toFixed(2), ry: +(it.ry || 0).toFixed(3) };
      if (scaled) { E.mv[it.key].sx = +(it.sx || 1).toFixed(3); E.mv[it.key].sy = +(it.sy || 1).toFixed(3); E.mv[it.key].sz = +(it.sz || 1).toFixed(3); }
    }
  }
  return JSON.stringify(E, null, 1);
}

async function meSrv() { if (ME.srv != null) return ME.srv; try { const r = await fetch('/ping', { cache: 'no-store' }); ME.srv = r.ok && (await r.text()).startsWith('calfight-dev'); } catch (e) { ME.srv = false; } return ME.srv; }

async function meSave(reload) {
  const txt = meExportJSON(); try { localStorage.setItem('bsb_mapedit', txt); } catch (e) { }
  let how = 'guardado en este navegador';
  if (await meSrv()) { try { const r = await fetch('/save?p=config/mapa.json', { method: 'POST', body: txt }); if (r.ok) how = 'guardado en config/mapa.json'; } catch (e) { } }
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = 'mapa.json'; a.click(); how = 'guardado en este navegador y descargado como mapa.json (ponelo en la carpeta config/ para publicarlo)'; }
  ME.dirty = false; meStatus(); meMsg('Listo: ' + how + '.'); if (reload) setTimeout(() => location.reload(), 600);
}

async function meReset() {
  if (!(await D.uiConfirm('¿Volver el mapa a como venía de fábrica? Se borran todos los cambios del editor.', true))) return;
  try { localStorage.removeItem('bsb_mapedit'); } catch (e) { }
  (async () => { if (await meSrv()) { try { await fetch('/save?p=config/mapa.json', { method: 'POST', body: '{"v":1,"mv":{},"del":[],"add":[]}' }); } catch (e) { } } location.reload(); })();
}

function meBuild() {
  if (ME.el) return;
  const st = document.createElement('style');
  st.textContent = `#mapedit{position:fixed;inset:0;z-index:80;background:transparent;pointer-events:none;color:#e6e8ee;font:13px/1.35 "Segoe UI",system-ui,sans-serif;display:grid;grid-template-columns:268px minmax(0,1fr) 292px;grid-template-rows:auto minmax(0,1fr) 28px;--ac:#0d99ff;--ac2:#3db4ff;--bg:#1f2126;--bg2:#272a31;--bg3:#2f333b;--line:#3a3e48;--tx2:#9aa1b0}
#mapedit.hidden{display:none}
#mapedit *{box-sizing:border-box}
#mapedit .st-top{grid-column:1/-1;background:var(--bg);border-bottom:1px solid #000;pointer-events:auto;user-select:none}
#mapedit .st-title{display:flex;align-items:center;gap:14px;padding:6px 14px;background:#17181c;border-bottom:1px solid var(--line)}
#mapedit .st-brand{font:800 13px "Segoe UI",system-ui,sans-serif;letter-spacing:.14em;color:#fff}
#mapedit .st-brand b{color:var(--ac2)}
#mapedit .st-doc{color:var(--tx2);font-size:12px}
#mapedit .st-sp{flex:1}
#me-msg{color:#7ee2a8;font-size:12px;font-weight:600;min-width:120px;text-align:right}
#mapedit .st-rib{display:flex;align-items:stretch;gap:0;padding:6px 10px 4px;overflow-x:auto}
#mapedit .st-grp{display:flex;flex-direction:column;padding:0 8px;border-right:1px solid var(--line)}
#mapedit .st-grp:last-child{border-right:0}
#mapedit .st-btns{display:flex;gap:2px}
#mapedit .st-name{text-align:center;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--tx2);margin-top:3px}
#mapedit .st-rib button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-width:54px;padding:6px 8px 5px;background:transparent;color:#d7dbe6;border:1px solid transparent;border-radius:4px;font:inherit;font-size:11px;cursor:pointer;transition:background .12s,border-color .12s}
#mapedit .st-rib button:hover:not(:disabled){background:var(--bg3);border-color:var(--line)}
#mapedit .st-rib button:active:not(:disabled){background:#383d48}
#mapedit .st-rib button:disabled{opacity:.35;cursor:default}
#mapedit .st-rib button.on{background:#10354f;border-color:var(--ac);color:#fff}
#mapedit .st-rib button.pri{background:var(--ac);border-color:var(--ac);color:#fff;font-weight:600}
#mapedit .st-rib button.pri:hover:not(:disabled){background:var(--ac2);border-color:var(--ac2)}
#mapedit .st-rib button.danger:hover:not(:disabled){background:#4a2327;border-color:#c0444f}
#mapedit .st-rib svg{display:block}
#mapedit .st-panel{display:flex;flex-direction:column;min-height:0;background:var(--bg);pointer-events:auto;overflow:hidden}
#mapedit .st-left{border-right:1px solid #000}
#mapedit .st-right{border-left:1px solid #000}
#mapedit .st-ph{display:flex;align-items:center;gap:8px;padding:7px 12px;background:#17181c;border-bottom:1px solid var(--line);font:700 11px "Segoe UI",system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#c9cedb}
#mapedit .st-ph i{margin-left:auto;font-style:normal;font-weight:600;letter-spacing:0;color:var(--tx2);font-size:11px;text-transform:none}
#me-filter{margin:8px 10px;background:#15161a;border:1px solid var(--line);color:#fff;padding:6px 10px;border-radius:4px;font:inherit}
#me-filter:focus{outline:1px solid var(--ac);border-color:var(--ac)}
#me-list{flex:1;overflow:auto;padding:0 6px 10px}
#me-list::-webkit-scrollbar,#me-props::-webkit-scrollbar{width:9px}
#me-list::-webkit-scrollbar-thumb,#me-props::-webkit-scrollbar-thumb{background:#3b404b;border-radius:5px}
#me-list .tr-f{display:flex;align-items:center;gap:6px;padding:5px 6px;cursor:pointer;border-radius:4px;color:#c9cedb;font-weight:600}
#me-list .tr-f:hover{background:var(--bg3)}
#me-list .tr-f .ar{width:10px;color:var(--tx2);font-size:9px;transition:transform .12s}
#me-list .tr-f.open .ar{transform:rotate(90deg)}
#me-list .tr-f em{margin-left:auto;font-style:normal;font-weight:400;color:var(--tx2);font-size:11px}
#me-list .tr-k{padding-left:14px}
#me-list .tr-i{display:flex;align-items:center;gap:7px;padding:4px 6px 4px 22px;cursor:pointer;border-radius:4px;color:#d7dbe6;white-space:nowrap}
#me-list .tr-k .tr-i{padding-left:22px}
#me-list .tr-i:hover{background:var(--bg3)}
#me-list .tr-i.on{background:#0f4a73;color:#fff;box-shadow:inset 2px 0 0 var(--ac)}
#me-list .tr-i .ic{width:14px;height:14px;flex:none;border-radius:3px;background:#4a8fd6}
#me-list .tr-i.p .ic{background:#5fc27a}
#me-list .tr-i.add .ic{background:#e0b341}
#me-list .tr-i.del{color:#e07b84;text-decoration:line-through}
#me-list .tr-i .nm{overflow:hidden;text-overflow:ellipsis}
#me-list .tr-i .bd{margin-left:auto;font-size:10px;padding:1px 6px;border-radius:8px;background:#3a3e48;color:#cfd4e0}
#me-list .tr-i .bd.mv{background:#5a4a14;color:#ffd979}
#me-props{flex:1;overflow:auto;padding:10px 12px 14px;display:flex;flex-direction:column;gap:12px}
#me-props .pp-empty{color:var(--tx2);padding:18px 6px;text-align:center;line-height:1.6}
#me-props .pp-head{display:flex;flex-direction:column;gap:3px;padding-bottom:10px;border-bottom:1px solid var(--line)}
#me-props .pp-head b{font-size:15px;color:#fff}
#me-props .pp-head span{color:var(--tx2);font-size:12px}
#me-props .pp-sec{font:700 10px "Segoe UI",system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--tx2);margin-bottom:6px}
#me-props .pp-row{display:grid;grid-template-columns:78px 1fr;align-items:center;gap:8px;margin-bottom:6px}
#me-props .pp-row label{color:#c9cedb}
#me-props input{width:100%;background:#15161a;border:1px solid var(--line);color:#fff;padding:5px 8px;border-radius:4px;font:12px/1.2 Consolas,monospace}
#me-props input:focus{outline:1px solid var(--ac);border-color:var(--ac)}
#me-props .pp-act{display:grid;grid-template-columns:1fr 1fr;gap:6px}
#me-props .pp-act button{background:var(--bg3);color:#e6e8ee;border:1px solid var(--line);border-radius:4px;padding:6px 8px;font:inherit;cursor:pointer}
#me-props .pp-act button:hover{border-color:var(--ac);background:#34405a}
#me-props .pp-act button.danger:hover{border-color:#c0444f;background:#4a2327}
#me-props select{width:100%;background:#15161a;border:1px solid var(--line);color:#fff;padding:5px 8px;border-radius:4px;font:12px/1.2 "Segoe UI",system-ui,sans-serif}
#me-props input[type=checkbox]{width:auto;justify-self:start;accent-color:var(--ac)}
#me-props .pp-pt{display:grid;grid-template-columns:20px 1fr 1fr 24px;gap:5px;align-items:center;margin-bottom:5px}
#me-props .pp-pt span{color:var(--tx2);font-size:11px;text-align:center}
#me-props .pp-pt button{background:var(--bg3);color:#e6e8ee;border:1px solid var(--line);border-radius:4px;padding:3px 0;cursor:pointer}
#me-props .pp-pt button:hover{border-color:#c0444f;background:#4a2327}
#mapedit .me-cv{position:relative;min-height:0;overflow:hidden;pointer-events:auto;cursor:crosshair}
#mapedit canvas{width:100%;height:100%;display:block;touch-action:none}
#mapedit .st-status{grid-column:1/-1;display:flex;align-items:center;gap:18px;padding:0 14px;background:var(--ac);color:#fff;pointer-events:auto;font-size:12px;user-select:none}
#mapedit .st-status .sp{flex:1}
#mapedit .st-status .dirty{display:none;font-weight:700}
#mapedit .st-status.dirty{background:#b3741a}
#mapedit .st-status.dirty .dirty{display:inline}
.me-3d-hint{position:absolute;bottom:12px;left:50%;transform:translateX(-50%);display:flex;gap:16px;flex-wrap:wrap;justify-content:center;max-width:94%;align-items:center;padding:7px 14px;background:rgba(18,19,23,.86);backdrop-filter:blur(8px);border:1px solid var(--line,#3a3e48);border-radius:6px;font-size:12px;color:#cfd4e0;pointer-events:none}
.me-3d-hint b{color:#fff}
.me-3d-hint kbd{background:#2f333b;border:1px solid #444a56;border-bottom-width:2px;border-radius:3px;padding:0 5px;font:11px Consolas,monospace;color:#fff}
#me-floating-tag{position:absolute;transform:translate(-50%,-100%);pointer-events:none;background:rgba(18,19,23,.94);border:1px solid var(--ac,#0d99ff);border-radius:5px;box-shadow:0 4px 16px rgba(0,0,0,.6);padding:4px 10px;display:flex;flex-direction:column;align-items:center}
#me-floating-tag.hidden{display:none}
.me-tag-name{font:700 12px "Segoe UI",system-ui,sans-serif;color:#fff}
.me-tag-coords{font:11px Consolas,monospace;color:#7ad7ff}`;
  document.head.appendChild(st);

  const el = document.createElement('div'); el.id = 'mapedit'; el.className = 'hidden';
  el.innerHTML = `<div class="st-top">
    <div class="st-title"><span class="st-brand">CALFIGHT <b>STUDIO</b></span><span class="st-doc">Ciudad Aurora · config/mapa.json</span><span class="st-sp"></span><span id="me-msg"></span></div>
    <div class="st-rib">
      <div class="st-grp"><div class="st-btns"><button id="me-save" class="" title="Guardar en config/mapa.json (Ctrl+S)"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4"/><rect x="8" y="13" width="8" height="7"/></svg><span>Guardar</span></button><button id="me-apply" class="pri" title="Guardar y probar el mapa en el juego"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 5l12 7-12 7z"/></svg><span>Probar</span></button><button id="me-import" class="" title="Cargar un mapa.json"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 20h16"/></svg><span>Importar</span></button><button id="me-export" class="" title="Descargar el mapa.json"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3"/><path d="M7 8l5-5 5 5"/><path d="M4 20h16"/></svg><span>Exportar</span></button><button id="me-reset" class="" title="Volver al mapa de fabrica"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v5h5"/></svg><span>Restablecer</span></button></div><div class="st-name">Archivo</div></div>
      <div class="st-grp"><div class="st-btns"><button id="me-undo" class="" title="Deshacer (Ctrl+Z)"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg><span>Deshacer</span></button><button id="me-redo" class="" title="Rehacer (Ctrl+Y)"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/></svg><span>Rehacer</span></button><button id="me-dup" class="" title="Duplicar (Ctrl+D)"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="1"/><path d="M16 8V5H4v12h4"/></svg><span>Duplicar</span></button><button id="me-del" class="danger" title="Borrar (Supr)"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/></svg><span>Borrar</span></button></div><div class="st-name">Edicion</div></div>
      <div class="st-grp"><div class="st-btns"><button id="me-rot" class="" title="Girar 90 grados (R)"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-3-6.2"/><path d="M20 4v5h-5"/></svg><span>Girar 90</span></button><button id="me-snap" class="on" title="Iman a la cuadricula (0.5 m)"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16v16H4z"/><path d="M4 12h16M12 4v16"/></svg><span>Cuadricula</span></button></div><div class="st-name">Transformar</div></div>
      <div class="st-grp"><div class="st-btns"><button id="me-road" class="" title="Dibujar un camino nuevo (C)"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3L5 21M16 3l3 18"/><path d="M12 5v3M12 11v3M12 17v3"/></svg><span>Camino</span></button></div><div class="st-name">Caminos</div></div>
      <div class="st-grp"><div class="st-btns"><button id="me-roblox" class="" title="Descargar el proyecto de Roblox (.rbxlx) y las mallas (.glb)"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 21v-9M12 12l8-4.5"/><path d="M4 7.5l8 4.5"/></svg><span>A Roblox</span></button></div><div class="st-name">Roblox</div></div>
      <div class="st-grp"><div class="st-btns"><button id="me-mode" class="on" title="Alternar entre vista 3D y plano 2D"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/></svg><span>Vista 3D</span></button><button id="me-showdel" class="" title="Ver los modelos borrados"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg><span>Borrados</span></button><button id="me-center" class="" title="Centrar la camara en lo elegido (F)"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg><span>Centrar</span></button></div><div class="st-name">Ver</div></div>
      <div class="st-grp" style="margin-left:auto;border-right:0"><div class="st-btns"><button id="me-close" class="" title="Cerrar el editor (Esc)"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg><span>Cerrar</span></button></div><div class="st-name">Ventana</div></div>
    </div>
  </div>
  <div class="st-panel st-left">
    <div class="st-ph">Explorador<i id="me-count"></i></div>
    <input id="me-filter" placeholder="Buscar en el mapa...">
    <div id="me-list"></div>
  </div>
  <div class="me-cv">
    <canvas id="me-cv"></canvas>
    <div id="me-floating-tag" class="hidden">
      <span id="me-tag-name" class="me-tag-name"></span>
      <span id="me-tag-coords" class="me-tag-coords"></span>
    </div>
    <div class="me-3d-hint">
      <span><b>Clic</b> elegir y arrastrar</span>
      <span><b>Clic der.</b> girar camara</span>
      <span><b>Rueda</b> zoom</span>
      <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> volar (<kbd>Shift</kbd> rapido)</span>
      <span><kbd>R</kbd> girar</span><span><kbd>Ctrl</kbd>+<kbd>D</kbd> duplicar</span><span><kbd>Supr</kbd> borrar</span>
    </div>
  </div>
  <div class="st-panel st-right">
    <div class="st-ph">Propiedades</div>
    <div id="me-props"></div>
  </div>
  <div class="st-status" id="me-status"><span id="me-stat">Listo</span><span class="dirty">Cambios sin guardar</span><span class="sp"></span><span id="me-stat2"></span></div>`;

  document.body.appendChild(el);
  ME.el = el;
  ME.cv = $('me-cv');
  ME.g = ME.cv.getContext('2d', { willReadFrequently: true });

  // Eventos de botones
  $('me-mode').addEventListener('click', () => {
    ME.mode = ME.mode === '3d' ? '2d' : '3d';
    $('me-mode').querySelector('span').textContent = ME.mode === '3d' ? 'Vista 3D' : 'Plano 2D';
    $('me-mode').classList.toggle('on', ME.mode === '3d');
    meUpdateGizmo();
    meDraw();
    meMsg(ME.mode === '3d' ? 'Modo 3D Interactivo activado' : 'Modo Plano 2D activado');
  });

  $('me-undo').addEventListener('click', meUndo);
  $('me-redo').addEventListener('click', meRedo);
  $('me-dup').addEventListener('click', meDup);
  $('me-del').addEventListener('click', meDelete);
  $('me-rot').addEventListener('click', () => meRotate(90));
  $('me-snap').addEventListener('click', e => {
    ME.snap = !ME.snap;
    e.currentTarget.classList.toggle('on', ME.snap);
    meMsg(ME.snap ? 'Imán a cuadrícula (0.5m) activado' : 'Colocación libre activada');
  });
  $('me-showdel').addEventListener('click', e => {
    ME.showDel = !ME.showDel;
    e.currentTarget.classList.toggle('on', ME.showDel);
    for (const it of MAP_ITEMS) { if (it.del && it.mesh) it.mesh.visible = ME.showDel; }
    meUpdateGizmo();
    if (ME.mode === '2d') meDraw();
  });
  $('me-center').addEventListener('click', () => meFocus(ME.sel));
  $('me-road').addEventListener('click', () => meToolRoad(ME.tool !== 'road'));
  $('me-save').addEventListener('click', () => meSave(false));
  const enPagina = /[?&]editor=1/.test(location.search);   // editor.html: Probar abre el juego en otra pestana y el editor sigue abierto
  $('me-apply').addEventListener('click', async () => { if (enPagina) { await meSave(false); window.open('index.html?notitle=1', '_blank'); } else meSave(true); });
  $('me-reset').addEventListener('click', meReset);
  $('me-close').addEventListener('click', meClose);

  $('me-roblox').addEventListener('click', async () => {
    const B = $('me-roblox'); if (B.disabled) return;
    if (!window.CF_ROBLOX_EXPORT) { meMsg('Falta el exportador (exportar_roblox.js)'); return; }
    B.disabled = true; meMsg('Preparando el mapa para Roblox...');
    try {
      const raiz = CITY.auroraRoot, roots = raiz ? [raiz] : [];
      for (const it of MAP_ITEMS) { const m = it.mesh; if (!m || it.del || (it.kind !== 'b' && it.kind !== 'p') || (m.userData && m.userData.beachA)) continue; let dentro = false; for (let p = m.parent; p; p = p.parent) if (p === raiz) dentro = true; if (!dentro) roots.push(m); }
      const op = { culled: new Set(CITY.propsCull || []), soloComplejas: true };
      const pr = window.CF_ROBLOX_EXPORT.proyecto(roots, op), r = await window.CF_ROBLOX_EXPORT.exportar(roots, op);
      const bajar = (blob, n) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = n; a.click(); };
      let guardado = false;
      if (await meSrv()) { try { const r1 = await fetch('/roblox?p=CalFight_Aurora.rbxlx', { method: 'POST', body: pr.blob }), r2 = await fetch('/roblox?p=CalFight_Aurora_mallas.glb', { method: 'POST', body: r.blob }); guardado = r1.ok && r2.ok; } catch (e) { } }
      if (guardado) { meMsg('Guardado en la carpeta "roblox" del juego: CalFight_Aurora.rbxlx y CalFight_Aurora_mallas.glb (' + pr.stats.partes + ' piezas)'); B.disabled = false; return; }
      bajar(pr.blob, 'CalFight_Aurora.rbxlx'); setTimeout(() => bajar(r.blob, 'CalFight_Aurora_mallas.glb'), 600);
      meMsg('Listo: proyecto con ' + pr.stats.partes + ' piezas + mallas (' + (r.stats.bytes / 1048576).toFixed(1) + ' MB, ' + r.stats.texturas + ' texturas)');
    } catch (e) { console.error(e); meMsg('No se pudo exportar: ' + e.message); }
    B.disabled = false;
  });
  $('me-export').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([meExportJSON()], { type: 'application/json' }));
    a.download = 'mapa.json'; a.click();
  });
  $('me-import').addEventListener('click', () => {
    const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json';
    f.onchange = () => {
      const r = new FileReader();
      r.onload = () => {
        try {
          const j = JSON.parse(r.result); if (j.v !== 1) throw 0;
          localStorage.setItem('bsb_mapedit', r.result); location.reload();
        } catch (e) { meMsg('Ese archivo no es un mapa válido.'); }
      };
      if (f.files[0]) r.readAsText(f.files[0]);
    }; f.click();
  });
  $('me-filter').addEventListener('input', e => { ME.filter = e.target.value; meList(); });

  const cv = ME.cv;
  cv.addEventListener('contextmenu', e => e.preventDefault());

  // Raycaster 3D helper para clic en la escena
  function raycastItem(clientX, clientY) {
    ME.mouse2d.x = (clientX / innerWidth) * 2 - 1;   // el 3D se dibuja a pantalla completa
    ME.mouse2d.y = -(clientY / innerHeight) * 2 + 1;
    ME.raycaster.setFromCamera(ME.mouse2d, camera);

    const candidates = [];
    for (const it of MAP_ITEMS) {
      if (it.mesh && !(it.mesh.userData && it.mesh.userData.beachA) && (!it.del || ME.showDel)) candidates.push(it.mesh);
    }
    const hits = ME.raycaster.intersectObjects(candidates, true);
    if (!hits.length) return null;

    let obj = hits[0].object;
    while (obj && !obj.userData?.mapItem && obj.parent && obj.parent !== scene) {
      obj = obj.parent;
    }
    return obj?.userData?.mapItem || null;
  }

  function raycastGround(clientX, clientY) {
    ME.mouse2d.x = (clientX / innerWidth) * 2 - 1;   // el 3D se dibuja a pantalla completa
    ME.mouse2d.y = -(clientY / innerHeight) * 2 + 1;
    ME.raycaster.setFromCamera(ME.mouse2d, camera);
    const pt = new THREE.Vector3();
    const hit = ME.raycaster.ray.intersectPlane(ME.groundPlane, pt);
    return hit ? pt : null;
  }

  // Interacción táctil / ratón en el área de vista (3D y 2D)
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId);
    ME.lastMouse = { x: e.clientX, y: e.clientY };
    if (ME.mode === '3d' && e.button === 0 && !e.altKey) {
      if (ME.tool === 'road') { meDraftAdd(raycastGround(e.clientX, e.clientY)); return; }
      const hh = meHandleHit(e.clientX, e.clientY); if (hh != null) { ME.hdrag = { idx: hh, moved: false }; return; }
    }

    if (ME.mode === '3d') {
      if (e.button === 1 || (e.button === 2 && e.shiftKey)) {
        // Paneo de cámara
        ME.panning = true; return;
      }
      if (e.button === 2 || e.altKey) {
        // Rotación de cámara libre
        ME.orbiting = true; return;
      }
      if (e.button === 0) {
        // Clic izquierdo: Seleccionar modelo 3D o arrastrar
        const hit = raycastItem(e.clientX, e.clientY);
        if (hit) {
          meSelect(hit);
          const gPt = raycastGround(e.clientX, e.clientY);
          ME.drag3d = {
            startX: hit.x, startZ: hit.z,
            hitX: gPt ? gPt.x : hit.x,
            hitZ: gPt ? gPt.z : hit.z,
            moved: false
          };
        } else {
          // Si hace clic en el suelo libre o cielo, deseleccionar y permitir rotar la cámara
          ME.sel = null;
          meUpdateGizmo();
          meProps();
          meList();
          ME.orbiting = true;
        }
      }
    } else {
      // Modo 2D original
      const rect = cv.getBoundingClientRect();
      const px = (e.clientX - rect.left) * cv.width / rect.width;
      const pz = (e.clientY - rect.top) * cv.height / rect.height;
      const [wx, wz] = meS2W(px, pz);
      if (e.button === 1 || e.button === 2 || ME.space) {
        ME.pan = { px, pz, cx: ME.cx, cz: ME.cz }; return;
      }
      let hit = null;
      for (let i = MAP_ITEMS.length - 1; i >= 0; i--) {
        const it = MAP_ITEMS[i]; if (it.del && !ME.showDel) continue;
        if (meHit(it, wx, wz)) { hit = it; break; }
      }
      if (hit) { meSelect(hit); ME.drag = { dx: hit.x - wx, dz: hit.z - wz, moved: false }; }
      else { ME.sel = null; meDraw(); meList(); meProps(); ME.pan = { px, pz, cx: ME.cx, cz: ME.cz }; }
    }
  });

  cv.addEventListener('pointermove', e => {
    const dx = e.clientX - ME.lastMouse.x;
    const dy = e.clientY - ME.lastMouse.y;
    ME.lastMouse = { x: e.clientX, y: e.clientY };
    if (ME.hdrag && ME.sel && ME.sel.kind === 'r') { meHandleDrag(e); return; }
    if (ME.tool === 'road' && ME.mode === '3d' && !ME.orbiting && !ME.panning) { const g = raycastGround(e.clientX, e.clientY); ME.draft.hover = g ? [g.x, g.z] : null; meDraftRebuild(); }

    if (ME.mode === '3d') {
      if (ME.panning) {
        // Desplazar cámara en el plano de vista
        const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
        const right = new THREE.Vector3().crossVectors(fwd, camera.up).normalize();
        camera.position.addScaledVector(right, -dx * 0.08);
        camera.position.y += dy * 0.08;
        return;
      }
      if (ME.orbiting) {
        // Rotar cámara 3D libre
        ME.camYaw -= dx * 0.0035;
        ME.camPitch = Math.max(-1.48, Math.min(1.48, ME.camPitch - dy * 0.0035));
        const cy = Math.cos(ME.camPitch), sy = Math.sin(ME.camPitch);
        const fwd = new THREE.Vector3(Math.sin(ME.camYaw) * cy, sy, -Math.cos(ME.camYaw) * cy).normalize();
        camera.lookAt(camera.position.clone().add(fwd));
        return;
      }
      if (ME.drag3d && ME.sel) {
        // Mover modelo 3D sobre el plano del suelo en tiempo real
        const gPt = raycastGround(e.clientX, e.clientY);
        if (gPt) {
          let nx = ME.drag3d.startX + (gPt.x - ME.drag3d.hitX);
          let nz = ME.drag3d.startZ + (gPt.z - ME.drag3d.hitZ);
          if (ME.snap && !e.altKey) {
            nx = Math.round(nx * 2) / 2;
            nz = Math.round(nz * 2) / 2;
          }
          if (!ME.drag3d.moved && (Math.abs(nx - ME.sel.x) > 0.01 || Math.abs(nz - ME.sel.z) > 0.01)) {
            mePush(); ME.drag3d.moved = true;
          }
          ME.sel.x = nx; ME.sel.z = nz;
          if (ME.sel.mesh) {
            ME.sel.mesh.position.x = nx;
            ME.sel.mesh.position.z = nz;
          }
          if (ME.sel.sync) ME.sel.sync();
          meUpdateGizmo();
          meProps();
        }
      }
    } else {
      // Modo 2D
      const rect = cv.getBoundingClientRect();
      const px = (e.clientX - rect.left) * cv.width / rect.width;
      const pz = (e.clientY - rect.top) * cv.height / rect.height;
      if (ME.pan) { ME.cx = ME.pan.cx - (px - ME.pan.px) / ME.sc; ME.cz = ME.pan.cz - (pz - ME.pan.pz) / ME.sc; meDraw(); return; }
      if (ME.drag && ME.sel) {
        const [wx, wz] = meS2W(px, pz); let x = wx + ME.drag.dx, z = wz + ME.drag.dz;
        if (!ME.drag.moved) { mePush(); ME.drag.moved = true; }
        if (ME.snap && !e.altKey) { x = Math.round(x * 2) / 2; z = Math.round(z * 2) / 2; }
        ME.sel.x = x; ME.sel.z = z;
        if (ME.sel.mesh) { ME.sel.mesh.position.x = x; ME.sel.mesh.position.z = z; }
        if (ME.sel.sync) ME.sel.sync();
        meDraw(); meProps();
      }
    }
  });

  const up = () => { ME.drag = null; ME.pan = null; ME.drag3d = null; ME.orbiting = false; ME.panning = false; ME.hdrag = null; };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('dblclick', e => { if (ME.tool === 'road') { meFinishRoad(); return; } if (ME.sel && ME.sel.kind === 'r') meInsertRoadPoint(e.clientX, e.clientY); });
  cv.addEventListener('pointercancel', up);

  cv.addEventListener('wheel', e => {
    e.preventDefault();
    if (ME.mode === '3d') {
      // Zoom 3D: avanzar / retroceder en la dirección de la cámara
      const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
      const delta = -Math.sign(e.deltaY) * (e.shiftKey ? 8 : 3.5);
      camera.position.addScaledVector(fwd, delta);
      meUpdateGizmo();
    } else {
      const rect = cv.getBoundingClientRect();
      const px = (e.clientX - rect.left) * cv.width / rect.width;
      const pz = (e.clientY - rect.top) * cv.height / rect.height;
      const [wx, wz] = meS2W(px, pz);
      ME.sc = clamp(ME.sc * (e.deltaY < 0 ? 1.15 : 1 / 1.15), 1, 30);
      const [wx2, wz2] = meS2W(px, pz);
      ME.cx += wx - wx2; ME.cz += wz - wz2;
      meDraw();
    }
  }, { passive: false });

  // Teclado
  addEventListener('keyup', e => {
    if (ME.keys[e.code]) delete ME.keys[e.code];
  });

  addEventListener('keydown', e => {
    if (!ME.open) return;
    const roadWas = ME.tool === 'road', typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    if (!typing) {
      ME.keys[e.code] = true;
      if (e.code === 'KeyF') { e.preventDefault(); meFocus(ME.sel); }
      if (e.code === 'KeyR') { e.preventDefault(); meRotate(90); }
      if (e.code === 'KeyC' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); meToolRoad(ME.tool !== 'road'); }
      if (e.code === 'BracketRight') { e.preventDefault(); meScale(1.1); }
      if (e.code === 'BracketLeft') { e.preventDefault(); meScale(1 / 1.1); }
      if (ME.tool === 'road') {
        if (e.code === 'Enter') { e.preventDefault(); meFinishRoad(); }
        else if (e.code === 'Escape') { e.preventDefault(); meCancelRoad(); }
        else if (e.code === 'Delete' || e.code === 'Backspace') { e.preventDefault(); ME.draft.pts.pop(); meDraftRebuild(); meProps(); }
      } else if (e.code === 'Delete' || e.code === 'Backspace') { e.preventDefault(); meDelete(); }
    }
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ' && !typing) { e.preventDefault(); e.shiftKey ? meRedo() : meUndo(); }
    else if ((e.ctrlKey || e.metaKey) && e.code === 'KeyY' && !typing) { e.preventDefault(); meRedo(); }
    else if ((e.ctrlKey || e.metaKey) && e.code === 'KeyD' && !typing) { e.preventDefault(); meDup(); }
    else if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS') { e.preventDefault(); meSave(false); }
    else if (!typing && e.code === 'Escape' && !roadWas) meClose();
    if (ME.open && !typing) e.stopImmediatePropagation();
  }, true);

  addEventListener('resize', () => { if (ME.open) meFit(); });
}

function meFit() {
  const r = ME.cv.parentElement.getBoundingClientRect();
  ME.cv.width = Math.max(200, Math.round(r.width));
  ME.cv.height = Math.max(200, Math.round(r.height));
  if (ME.mode === '2d') meDraw();
}

function meOpen() {
  if (!D.DEV.on) return;
  meBuild();
  meInitMeshes();
  meBuildGizmo();
  scene.traverse(o => { if (o.userData && o.userData.isProxy) o.visible = true; });
  ME.open = true;
  ME.el.classList.remove('hidden');
  document.body.classList.add('guide-on');
  ME.undo = []; ME.redo = []; ME.dirty = false;
  ME.sel = null; ME.tool = 'sel';

  // Guardar estado de cámara previo
  ME.prevCam = {
    pos: camera.position.clone(),
    rot: camera.rotation.clone(),
    fov: camera.fov,
    state: G.state
  };

  // Posicionar cámara del editor 3D
  meFocus(null);
  meFit();
  meList();
  meProps();
  $('me-msg').textContent = 'Editor 3D Activo · Volá con W/A/S/D o arrastrá modelos con el ratón';
}

async function meClose() {
  if (!ME.open) return;
  if (ME.dirty && !(await D.uiConfirm('Hay cambios sin guardar. ¿Cerrar igual?', true))) return;
  if (/[?&]editor=1/.test(location.search)) { location.href = 'index.html'; return; }   // en la pagina del editor, cerrar = volver al juego
  ME.open = false;
  scene.traverse(o => { if (o.userData && o.userData.isProxy) o.visible = false; });
  ME.el.classList.add('hidden');
  document.body.classList.remove('guide-on');
  if (ME.gizmo) ME.gizmo.visible = false;
  const tag = $('me-floating-tag');
  if (tag) tag.classList.add('hidden');
  // Restaurar cámara
  if (ME.prevCam) {
    camera.position.copy(ME.prevCam.pos);
    camera.rotation.copy(ME.prevCam.rot);
    camera.fov = ME.prevCam.fov;
    camera.updateProjectionMatrix();
  }
}

$('mapedbtn').addEventListener('click', () => { sfx('select'); meOpen(); });

  return { ME, PROP_DIMS, meBuild, meBuildGizmo, meClose, meDelete, meDraw, meDup, meExportJSON, meFit, meFocus, meHit, meInitMeshes, meList, meMsg, meOpen, meProps, mePush, meRect, meRedo, meReset, meRestore, meRotate, meS2W, meSave, meSelect, meSnap, meSrv, meUndo, meUpdateCam, meUpdateGizmo, meW2S };
};
