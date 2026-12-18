// Armas de vóxeles (lanza, cetro, espada) y ojos brillantes de los modelos
// Se separó de js/game.js. game.js crea el módulo en el mismo lugar donde estaba el código, pasándole lo que necesita.
window.CF_GRAFICOS = window.CF_GRAFICOS || {};

window.CF_GRAFICOS.crearArmas = function crearArmas(D) {
  'use strict';
  const { OUTLINE_MAT, PX, _c, addOutlineOffset, fighterToonMaterial } = D;

function addEyes(model, col) {
  if (model.skinModelo) return;   // las skins con modelo traen su propia cara
  const e = new THREE.Mesh(new THREE.BoxGeometry(6.4 * PX, 1.3 * PX, .6 * PX), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .4, depthWrite: false, blending: THREE.AdditiveBlending }));
  e.position.set(0, 3.5 * PX, 4.45 * PX); model.head.add(e); model.eyes = e;
}
function eyeGlow(m, on, T) {
  if (!m.eyes) return;
  m.eyes.material.opacity = on ? .85 + .15 * Math.sin(T * 60) : .4;
  m.eyes.scale.set(on ? 1.15 : 1, on ? 1.6 : 1, 1);
}
// Arma hecha de vóxeles (1 vóxel = 1 píxel), apunta a +z, agarre en z=0
const _wepGeoCache = new Map();
function buildVoxelWeapon(vox, scale = 1, outlineScale = 0.14) {
  const mat = fighterToonMaterial(null, 'opaque', THREE.FrontSide, { color: 0xffffff, spec: 1.0 });
  const key = scale + ':' + outlineScale;
  let pair = _wepGeoCache.get(key);
  if (!pair) {
    pair = {
      geo: new THREE.BoxGeometry(PX * scale, PX * scale, PX * scale),
      olGeo: addOutlineOffset(new THREE.BoxGeometry(PX * scale, PX * scale, PX * scale), outlineScale * PX * scale),
    };
    _wepGeoCache.set(key, pair);
  }
  const m = new THREE.InstancedMesh(pair.geo, mat, vox.length), M = new THREE.Matrix4();
  const olM = new THREE.InstancedMesh(pair.olGeo, OUTLINE_MAT, vox.length);
  vox.forEach(([y, z, c, x = 0], i) => { M.makeTranslation(x * PX * scale, y * PX * scale, z * PX * scale); m.setMatrixAt(i, M); m.setColorAt(i, _c.set(c)); olM.setMatrixAt(i, M); });
  m.castShadow = true; m.frustumCulled = false; olM.castShadow = false; olM.receiveShadow = false; olM.frustumCulled = false; m.add(olM);
  return m;
}
// Lanza de Minecraft hecha de vóxeles
function buildSpear(scale = 1) {
  const vox = [], P = (y, z, c) => vox.push([y, z, c]);
  for (let z = -11; z <= 16; z++) P(0, z, z === -11 ? '#c9a94a' : (z >= -3 && z <= 2) ? '#3b2a1a' : (z % 2 ? '#7a5230' : '#8f6339'));
  [[1, 16], [-1, 16], [1, 17], [-1, 17], [0, 17]].forEach(([y, z]) => P(y, z, '#c9a94a'));
  [1, 2, 2, 2, 1, 1, 0, 0].forEach((w, i) => { for (let y = -w; y <= w; y++) P(y, 18 + i, w && Math.abs(y) === w ? '#2bb3a8' : y === 0 ? '#9ff7ef' : '#4ee6d6'); });
  P(0, 26, '#e0fffb');
  return buildVoxelWeapon(vox, scale);
}
// Tridente de las Mentiras (elGatopro300): mango envuelto en verde, guarda dorada, gema esmeralda con volumen
// y tres puntas: la central es una hoja larga y las laterales se curvan como cuernos. Mismo agarre que la lanza (z=0).
// Guante del Baneo (Mago del Tiempo) de elGatopro300: malla texturizada convertida de un modelo BBS (tools/armas/bbs_a_malla.py → js/graficos/guante_loki.js).
// Mismo agarre que las demás armas: el centro del puño en z=0 y los dedos hacia +z.
let _gloveTex = null; const _gloveGeo = new Map();
function buildGlove(scale = 1) {
  const D = window.CF_GUANTE;
  if (!_gloveTex) { _gloveTex = new THREE.TextureLoader().load(D.tex); _gloveTex.magFilter = THREE.NearestFilter; _gloveTex.minFilter = THREE.NearestFilter; _gloveTex.generateMipmaps = false; _gloveTex.colorSpace = THREE.SRGBColorSpace; }
  let pair = _gloveGeo.get(scale);
  if (!pair) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(D.p.map(v => v * PX * scale), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(D.u, 2)); g.setIndex(D.i); g.computeVertexNormals();
    pair = { geo: g, olGeo: addOutlineOffset(g.clone(), .14 * PX * scale * 2) }; _gloveGeo.set(scale, pair);
  }
  const mat = fighterToonMaterial(_gloveTex, 0.3, THREE.DoubleSide, { color: 0xffffff, spec: .5 });
  const m = new THREE.Mesh(pair.geo, mat), ol = new THREE.Mesh(pair.olGeo, OUTLINE_MAT);
  m.castShadow = true; m.frustumCulled = false; ol.frustumCulled = false; ol.castShadow = false; ol.receiveShadow = false; m.add(ol);
  m.userData.guante = true;
  return m;
}
// El guante no se guarda en la espalda: va siempre puesto en el antebrazo derecho, alineado con el brazo
// (dedos hacia abajo, el brazal subiendo por el antebrazo). Lo mueve el brazo, no el giro del agarre.
function montajeGuante(model) {
  if (model._guante) return model._guante;
  const g = new THREE.Group();
  // dedos (+z del guante) hacia abajo y el pulgar al frente: primero X 90°, luego -90° sobre el eje del brazo
  g.position.set(0, -9.5 * PX, 0); g.rotation.set(Math.PI / 2, -Math.PI / 2, 0, 'YXZ');
  model.armR.add(g); model._guante = g; return g;
}
function buildScepter() {
  if (window.CF_GUANTE) return buildGlove();   // el cetro/tridente de Loki ahora es el guante
  // Cetro estilo "lanza de Loki": asta dorada larga con vainas, marco de plata abierto con gema azul
  // y una hoja curva (media luna) que sube y se dobla hacia adelante, más un gancho trasero.
  const vox = [], P = (y, z, c, x = 0) => vox.push([y, z, c, x]);
  const G1 = '#d4a017', G2 = '#9c6f0a', G3 = '#ffd54f', S1 = '#c3c9d3', S2 = '#8e96a3', S3 = '#f1f5fb',
    B1 = '#2a64ff', B2 = '#9fd0ff', B3 = '#1238a8';
  // regatón en punta y asta con anillos
  P(0, -18, G3); P(0, -17, G1);
  for (let z = -16; z <= 13; z++) P(0, z, z % 5 === 0 ? G3 : (z % 2 ? G1 : G2));
  [-16, -5, 3].forEach(z => { P(0, z, G3, 1); P(0, z, G3, -1); });
  // vainas doradas en espiral que suben hacia la cabeza
  for (let z = 5; z <= 13; z++) { P(z % 2 ? -1 : 1, z, z > 10 ? G3 : G1); if (z >= 9) P(-1, z, G2); }
  P(-2, 12, G1); P(-2, 13, G3); P(2, 11, G2);
  // collar
  for (let y = -2; y <= 3; y++) P(y, 14, y === -2 || y === 3 ? G3 : G1);
  P(1, 15, G2); P(1, 16, G2);  // resorte bajo la gema
  // gema azul en gota
  const gema = [[1, 17], [0, 18], [1, 18], [2, 18], [0, 19], [1, 19], [2, 19], [1, 20]];
  gema.forEach(([y, z]) => { const nucleo = y === 1 && (z === 18 || z === 19); P(y, z, nucleo ? B2 : B1); if (y === 1) { P(y, z, B3, 1); P(y, z, B3, -1); } });
  // marco de plata que abraza la gema
  [[-1, 16], [-1, 17], [-1, 18], [-1, 19], [-1, 20], [3, 16], [3, 17], [3, 18], [3, 19], [3, 20], [0, 21], [1, 21], [2, 21], [0, 15], [2, 15]]
    .forEach(([y, z]) => P(y, z, S2));
  P(2, 22, S1); P(3, 21, S1);
  // ganchos laterales cortos
  [[-2, 17], [-3, 18], [-4, 19], [-4, 20]].forEach(([y, z], i) => P(y, z, i === 3 ? S3 : S1));
  [[4, 19], [5, 20], [5, 21]].forEach(([y, z], i) => P(y, z, i === 2 ? S3 : S1));
  [[-2, 15], [-3, 14], [-3, 13]].forEach(([y, z], i) => P(y, z, i === 2 ? S3 : S2));
  // hoja curva: sale del lado trasero del marco, sube y se dobla hacia adelante
  const hoja = [[-1, 21, 2], [-1, 22, 2], [-1, 23, 2], [0, 24, 2], [0, 25, 2], [0, 26, 2], [1, 27, 2], [1, 28, 2], [2, 29, 2],
    [2, 30, 1], [3, 31, 1], [4, 32, 1], [5, 33, 1], [6, 34, 0], [7, 35, 0]];
  hoja.forEach(([y, z, w]) => { for (let k = 0; k <= w; k++) P(y + k, z, k === w ? S3 : k === 0 ? S2 : S1); });
  P(-2, 24, S2); P(-2, 25, S3);  // muesca del lomo
  return buildVoxelWeapon(vox, 1);
}
// Puñal del Engaño (elGatopro300): pomo dorado con gema, mango envuelto en verde, guarda curva como cuernos
// y hoja de acero con canal verde. Mismo agarre que la lanza (z=0, la hoja hacia +z).
function buildDaga() {
  const vox = [], P = (y, z, c, x = 0) => vox.push([y, z, c, x]);
  const G1 = '#d4a017', G3 = '#ffd54f', V1 = '#1e6b3a', V2 = '#2f9e5a', A1 = '#dfe8f2', A2 = '#f7fbff', A3 = '#8f9db0', E1 = '#1fd16a';
  P(0, -5, G3); P(0, -4, E1); P(1, -4, G1); P(-1, -4, G1); P(0, -4, G1, 1); P(0, -4, G1, -1);
  for (let z = -3; z <= 1; z++) P(0, z, z % 2 ? V1 : V2);
  for (let y = -2; y <= 2; y++) P(y, 2, Math.abs(y) === 2 ? G3 : G1);
  P(2, 3, G1); P(-2, 3, G1); P(3, 3, G3); P(-3, 3, G3); P(0, 2, G1, 1); P(0, 2, G1, -1);
  for (let z = 3; z <= 12; z++) {
    const w = z <= 9 ? 1 : 0;
    P(0, z, z >= 4 && z <= 9 ? E1 : A2);
    if (w) { P(1, z, A2); P(-1, z, A3); }
  }
  P(0, 13, A2); P(0, 14, '#ffffff');
  return buildVoxelWeapon(vox, 1);
}
// Espada de ItzUkyo: empuñadura azul oscuro con trama roja, guardia y pomo dorados, hoja larga de acero
function buildSword() {
  const vox = [], P = (y, z, c) => vox.push([y, z, c]);
  for (let z = -4; z <= 2; z++) P(0, z, z % 2 ? '#ba1f2f' : '#16142b');
  [[0, -5], [1, -5], [-1, -5]].forEach(([y, z]) => P(y, z, '#bd8e20'));
  for (let y = -3; y <= 3; y++) P(y, 3, '#bd8e20');
  P(2, 4, '#bd8e20'); P(-2, 4, '#bd8e20');
  for (let z = 4; z <= 25; z++) { P(0, z, '#dfe8f2'); P(1, z, '#f7fbff'); P(-1, z, '#8f9db0'); }
  P(0, 26, '#ffffff'); P(1, 26, '#f7fbff');
  return buildVoxelWeapon(vox, 1);
}
// Cuchillo Real (Rocket / Chara): usa el modelo real de BBS (js/graficos/cuchillo_rocket.js → window.CF_CUCHILLO)
let _knifeTex = null; const _knifeGeo = new Map();
function buildKnife(scale = 1) {
  const D = window.CF_CUCHILLO;
  if (D && D.p && D.u) {
    if (!_knifeTex) {
      _knifeTex = new THREE.TextureLoader().load(D.tex);
      _knifeTex.magFilter = THREE.NearestFilter; _knifeTex.minFilter = THREE.NearestFilter;
      _knifeTex.generateMipmaps = false; _knifeTex.colorSpace = THREE.SRGBColorSpace;
    }
    let geo = _knifeGeo.get(scale);
    if (!geo) {
      geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(D.p.map(v => v * PX * scale), 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(D.u, 2));
      geo.computeVertexNormals();
      _knifeGeo.set(scale, geo);
    }
    const mat = fighterToonMaterial(_knifeTex, 0.3, THREE.DoubleSide, { color: 0xffffff, spec: .55 });
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true; m.frustumCulled = false;
    return m;
  }
  const vox = [], P = (y, z, c, x = 0) => vox.push([y, z, c, x]);
  for (let z = -3; z <= 1; z++) P(0, z, '#1e181c');
  for (let z = 2; z <= 12; z++) P(0, z, '#6b5b66');
  return buildVoxelWeapon(vox, scale);
}
const WEAPONS = { spear: buildSpear, scepter: buildScepter, trident: buildScepter, sword: buildSword, daga: buildDaga, knife: buildKnife };
function setSpear(o, out) {
  if (out && D.ownsMissingSpear(o)) return;
  const s = o.spear; if (!s) return;
  if (s.userData.guante && o.model && o.model.armR) {
    montajeGuante(o.model).add(s); s.position.set(0, 0, 0); s.quaternion.set(0, 0, 0, 1);
    o.spearOut = out; o.spearGlide = null; o._spearPending = null; return;
  }
  const funda = !out && s.userData.funda;   // armas con funda propia (el puñal de Gato va en la cadera)
  (out ? o.model.gripRot : (funda || o.model.backHold)).add(s);
  s.position.set(0, 0, out || funda ? 0 : -7 * PX); s.quaternion.set(0, 0, 0, 1);
  o.spearOut = out; o.spearGlide = null; o._spearPending = null;
}

  return { WEAPONS, montajeGuante, addEyes, buildGlove, buildDaga, buildKnife, buildScepter, buildSpear, buildSword, buildVoxelWeapon, eyeGlow, setSpear };
};
