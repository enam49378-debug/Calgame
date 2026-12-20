// Rediseño estilo Roblox Battlegrounds de Ciudad Aurora (misma línea PBR, losas, árboles TSB,
// rocas, acantilados y rascacielos de arena_pruebas.js, manteniendo Torre Aurora, costa y Abismo).
// Se carga como módulo-fábrica desde js/game.js: CF_MUNDO.crearCiudadBattlegrounds(D)
window.CF_MUNDO = window.CF_MUNDO || {};

window.CF_MUNDO.crearCiudadBattlegrounds = function crearCiudadBattlegrounds(D) {
  'use strict';
  const {
    scene, V3, TAU, CITY, addPropCull, cityAnimeMaterial,
    box, flat, solid, sign, ARENA,
    getBetaState, pushPubMesh
  } = D;
  const applyShader = (m, opts) => (typeof cityAnimeMaterial === 'function' ? cityAnimeMaterial(m, opts) : m);
  const SPAWNS = D.SPAWN_POINTS || [];

  // Generador determinista reproducible para vetas, piedras, árboles y rascacielos
  function rngOf(seed) {
    let s = (seed | 0) || 4207;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  const rng = rngOf(4207);

  // Textura nítida estilo Roblox (sin supersampling 2x pesado -> 4x menos VRAM y carga instantánea)
  const HD_TEX = !(window.CF_PERF && window.CF_PERF.INFO && window.CF_PERF.INFO.nivel >= 2);
  function makeCanvasTex(w, h, draw, repX = 1, repY = 1, isColor = true) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    draw(g, w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repX, repY);
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = HD_TEX ? 4 : 2;
    if (isColor && 'colorSpace' in tex && THREE.SRGBColorSpace) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    return tex;
  }

  function makeDecalTex(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // ===== 1. Texturas estilo Roblox Battlegrounds (TSB Future: concreto luminoso y césped vibrante) =====
  const concreteColor = makeCanvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#b6bcc4';
    g.fillRect(0, 0, w, h);
    const half = w / 2;
    const tints = ['#b3b9c2', '#bbc1c9', '#aeb4bd', '#b8bec6'];
    for (let ty = 0; ty < 2; ty++) {
      for (let tx = 0; tx < 2; tx++) {
        const ox = tx * half, oy = ty * half;
        g.fillStyle = tints[(ty * 2 + tx) % tints.length];
        g.fillRect(ox, oy, half, half);
        for (let s = 0; s < 14; s++) {
          const x = ox + rng() * half, y = oy + rng() * half, r = 14 + rng() * 34;
          const gr = g.createRadialGradient(x, y, 2, x, y, r);
          gr.addColorStop(0, rng() < 0.5 ? 'rgba(62,70,78,0.08)' : 'rgba(228,234,240,0.08)');
          gr.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = gr;
          g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
        }
      }
    }
    for (let i = 0; i < 6500; i++) {
      const sz = 1 + rng() * 2.2;
      g.fillStyle = rng() < 0.5 ? 'rgba(42,46,52,0.14)' : 'rgba(235,240,246,0.12)';
      g.fillRect((rng() * w) | 0, (rng() * h) | 0, sz, sz);
    }
    g.strokeStyle = 'rgba(52,57,64,0.68)';
    g.lineWidth = 4;
    g.strokeRect(0, 0, w, h);
    g.beginPath();
    g.moveTo(half, 0); g.lineTo(half, h);
    g.moveTo(0, half); g.lineTo(w, half);
    g.stroke();
    g.strokeStyle = 'rgba(222,228,235,0.24)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(half + 3, 0); g.lineTo(half + 3, h);
    g.moveTo(0, half + 3); g.lineTo(w, half + 3);
    g.stroke();
  }, 9, 9, true);

  const walkColor = makeCanvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#8b9097';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6500; i++) {
      g.fillStyle = rng() < 0.5 ? 'rgba(40,44,50,0.16)' : 'rgba(230,235,240,0.12)';
      g.fillRect(rng() * w, rng() * h, 1 + rng() * 2.5, 1 + rng() * 2.5);
    }
    g.strokeStyle = 'rgba(60,64,70,0.38)';
    g.lineWidth = 3;
    for (let k = 0; k < 2; k++) {
      g.strokeRect(k * 256, 0, 256, 256);
      g.strokeRect(k * 256, 256, 256, 256);
    }
  }, 12, 12, true);

  const grassColor = makeCanvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#4c9b2b';
    g.fillRect(0, 0, w, h);
    for (let p = 0; p < 48; p++) {
      const x = rng() * w, y = rng() * h, r = 20 + rng() * 48;
      const gr = g.createRadialGradient(x, y, 4, x, y, r);
      gr.addColorStop(0, rng() < 0.5 ? 'rgba(98,184,56,0.28)' : 'rgba(52,120,28,0.26)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    const cols = ['#3c8220', '#489628', '#5aad34', '#68be3e', '#327019'];
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = cols[(rng() * cols.length) | 0];
      g.fillRect(rng() * w, rng() * h, 1.4, 2.2 + rng() * 2.8);
    }
  }, 24, 24, true);

  const dirtColor = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8b724f';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4500; i++) {
      g.fillStyle = rng() < 0.5 ? 'rgba(92,68,42,0.22)' : 'rgba(196,172,130,0.18)';
      g.fillRect(rng() * w, rng() * h, 1.5 + rng() * 2.5, 1.5 + rng() * 2.5);
    }
  }, 3, 3, true);

  const barkColor = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#5c3c24';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 340; i++) {
      g.fillStyle = rng() < 0.5 ? 'rgba(42,24,12,0.34)' : 'rgba(128,88,52,0.22)';
      g.fillRect(rng() * w, rng() * h, 2 + rng() * 4, 14 + rng() * 34);
    }
  }, 1, 2, true);

  const leafColor = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#36751d';
    g.fillRect(0, 0, w, h);
    const cols = ['#285a14', '#316a1a', '#428725', '#4f992c', '#234f11'];
    for (let i = 0; i < 4400; i++) {
      g.fillStyle = cols[(rng() * cols.length) | 0];
      g.fillRect(rng() * w, rng() * h, 2 + rng() * 3, 2 + rng() * 3);
    }
  }, 2, 2, true);

  const woodColor = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8c6642';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 240; i++) {
      g.fillStyle = rng() < 0.5 ? 'rgba(58,38,20,0.24)' : 'rgba(166,128,86,0.18)';
      g.fillRect(rng() * w, rng() * h, 18 + rng() * 40, 2 + rng() * 3);
    }
  }, 1, 1, true);

  const rockColor = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#5a6068';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3600; i++) {
      g.fillStyle = rng() < 0.5 ? 'rgba(34,38,44,0.25)' : 'rgba(138,146,156,0.20)';
      g.fillRect(rng() * w, rng() * h, 2 + rng() * 4, 1.5 + rng() * 3.5);
    }
  }, 3, 3, true);

  const winLightTex = makeCanvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#aeb6bf';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) {
      g.fillStyle = rng() < 0.5 ? 'rgba(60,65,72,0.1)' : 'rgba(240,244,248,0.1)';
      g.fillRect(rng() * w, rng() * h, 2, 2);
    }
    const cols = 4, rows = 10, pw = w / cols, ph = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        g.fillStyle = rng() < 0.16 ? '#8fa5b8' : '#2f3742';
        g.fillRect(c * pw + 10, r * ph + 8, pw - 20, ph - 16);
        g.fillStyle = 'rgba(205,222,238,0.16)';
        g.fillRect(c * pw + 12, r * ph + 10, pw - 24, (ph - 20) * 0.38);
      }
      g.fillStyle = 'rgba(70,76,84,0.35)';
      g.fillRect(0, r * ph, w, 2);
    }
  }, 2, 3, true);

  const winGlassTex = makeCanvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#38414d';
    g.fillRect(0, 0, w, h);
    const cols = 5, rows = 12, pw = w / cols, ph = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        g.fillStyle = rng() < 0.22 ? '#6b7e91' : '#4a5867';
        g.fillRect(c * pw + 5, r * ph + 6, pw - 10, ph - 11);
        g.fillStyle = 'rgba(186,210,232,0.18)';
        g.fillRect(c * pw + 6, r * ph + 7, pw - 12, 4);
      }
    }
  }, 2, 3, true);

  // ===== 2. Materiales con Shader Anime / Future (cityAnimeMaterial) optimizados =====
  const plazaMat = applyShader(new THREE.MeshLambertMaterial({ map: concreteColor }));
  const walkMat = applyShader(new THREE.MeshLambertMaterial({ map: walkColor }));
  const stepMat = applyShader(new THREE.MeshLambertMaterial({ map: walkColor, color: 0xc8ced6 }));
  const stepDarkMat = applyShader(new THREE.MeshLambertMaterial({ map: walkColor, color: 0x9aa2ad }));
  const grassMat = applyShader(new THREE.MeshLambertMaterial({ map: grassColor }));
  const dirtMat = applyShader(new THREE.MeshLambertMaterial({ map: dirtColor }));
  const rockMat = applyShader(new THREE.MeshLambertMaterial({ map: rockColor }));
  const barkMat = applyShader(new THREE.MeshLambertMaterial({ map: barkColor }));
  const leafMat = applyShader(new THREE.MeshLambertMaterial({ map: leafColor }));
  const bushMat = applyShader(new THREE.MeshLambertMaterial({ map: leafColor, color: 0xcbe4be }));
  const wallMat = applyShader(new THREE.MeshLambertMaterial({ map: walkColor, color: 0xc2c8d0 }));
  const trimMat = applyShader(new THREE.MeshLambertMaterial({ map: rockColor, color: 0x7e8794 }));
  const woodMat = applyShader(new THREE.MeshLambertMaterial({ map: woodColor }));
  const metalMat = applyShader(new THREE.MeshLambertMaterial({ color: 0x434d5a }));
  const bldgMats = [
    applyShader(new THREE.MeshLambertMaterial({ map: winLightTex })),
    applyShader(new THREE.MeshLambertMaterial({ map: winGlassTex, color: 0xdbe6f2 })),
    applyShader(new THREE.MeshLambertMaterial({ map: winLightTex, color: 0x9ba6b2 }))
  ];
  // Acentos limpios Battlegrounds (Lambert + shader -> 3x más rápido que StandardMaterial)
  const wallStripeMat = applyShader(new THREE.MeshLambertMaterial({
    color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.45
  }));
  const wallStripeGoldMat = applyShader(new THREE.MeshLambertMaterial({
    color: 0xf4c844, emissive: 0xc8921c, emissiveIntensity: 0.35
  }));
  // Marcas de la cancha: bordes, círculos, esquinas y juntas de losas (se dibuja una sola vez)
  const courtMarksTex = makeCanvasTex(1024, 1024, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const c = w / 2;
    // juntas de losas cada 5 m (la cancha mide 50 m)
    g.strokeStyle = 'rgba(40,46,54,0.13)'; g.lineWidth = 2;
    for (let i = 1; i < 10; i++) {
      const v = i * (w / 10);
      g.beginPath(); g.moveTo(v, 0); g.lineTo(v, h); g.stroke();
      g.beginPath(); g.moveTo(0, v); g.lineTo(w, v); g.stroke();
    }
    // borde blanco doble
    g.strokeStyle = 'rgba(236,240,245,0.78)'; g.lineWidth = 9;
    g.strokeRect(34, 34, w - 68, h - 68);
    g.strokeStyle = 'rgba(45,125,246,0.55)'; g.lineWidth = 5;
    g.strokeRect(54, 54, w - 108, h - 108);
    // círculos concéntricos
    for (const [r, col, lw] of [[330, 'rgba(236,240,245,0.55)', 7], [250, 'rgba(45,125,246,0.40)', 4], [420, 'rgba(236,240,245,0.28)', 3]]) {
      g.strokeStyle = col; g.lineWidth = lw;
      g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2); g.stroke();
    }
    // diagonales tenues y marcas cardinales
    g.strokeStyle = 'rgba(236,240,245,0.16)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(54, 54); g.lineTo(w - 54, h - 54); g.moveTo(w - 54, 54); g.lineTo(54, h - 54); g.stroke();
    g.fillStyle = 'rgba(244,200,68,0.8)';
    for (const [x, y] of [[c, 70], [c, h - 70], [70, c], [w - 70, c]]) {
      g.beginPath(); g.moveTo(x, y - 22); g.lineTo(x + 22, y); g.lineTo(x, y + 22); g.lineTo(x - 22, y); g.closePath(); g.fill();
    }
    // esquinas reforzadas
    g.strokeStyle = 'rgba(244,200,68,0.85)'; g.lineWidth = 10;
    const L = 90, o = 34;
    for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const x = sx ? w - o : o, y = sy ? h - o : o, dx = sx ? -L : L, dy = sy ? -L : L;
      g.beginPath(); g.moveTo(x + dx, y); g.lineTo(x, y); g.lineTo(x, y + dy); g.stroke();
    }
    // desgaste: manchas y grietas
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(30,34,40,${0.03 + rng() * 0.05})`;
      g.beginPath(); g.ellipse(rng() * w, rng() * h, 12 + rng() * 38, 8 + rng() * 22, rng() * 3, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(30,34,40,0.22)'; g.lineWidth = 1.6;
    for (let i = 0; i < 16; i++) {
      let x = rng() * w, y = rng() * h;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 5; k++) { x += (rng() - 0.5) * 46; y += (rng() - 0.5) * 46; g.lineTo(x, y); }
      g.stroke();
    }
  }, 1, 1, true);

  const roofTrimMat = applyShader(new THREE.MeshLambertMaterial({ color: 0x56606d }));

  const centerEmblemTex = makeDecalTex(512, 512, g => {
    g.clearRect(0, 0, 512, 512);
    g.translate(256, 256);
    g.strokeStyle = 'rgba(42, 48, 56, 0.34)';
    g.lineWidth = 14;
    g.beginPath(); g.arc(0, 0, 224, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(64, 150, 210, 0.44)';
    g.lineWidth = 7;
    g.beginPath(); g.arc(0, 0, 192, 0, TAU); g.stroke();
    g.fillStyle = 'rgba(42, 48, 56, 0.28)';
    for (let i = 0; i < 4; i++) {
      g.save(); g.rotate((i * Math.PI) / 2 + Math.PI / 4);
      g.fillRect(-10, -174, 20, 42);
      g.restore();
    }
    g.font = '900 108px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = 'rgba(40, 46, 54, 0.36)';
    g.fillText('CF', 0, 6);
  });

  const gateEmblemTex = makeDecalTex(256, 256, g => {
    g.clearRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(44, 50, 58, 0.42)';
    g.lineWidth = 10;
    g.strokeRect(20, 20, 216, 216);
    g.strokeStyle = 'rgba(220, 226, 234, 0.36)';
    g.lineWidth = 4;
    g.strokeRect(32, 32, 192, 192);
    g.fillStyle = 'rgba(44, 50, 58, 0.42)';
    g.font = '900 88px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('CF', 128, 134);
  });

  const EDIT_MODE = typeof location !== 'undefined' && /[?&]editor=1/.test(location.search);
  const staticPlazaRoot = new THREE.Group();
  scene.add(staticPlazaRoot);
  const pillarGlowMat = new THREE.MeshBasicMaterial({ color: 0xffc660 });

  function mkBox(w, h, d, mat, x, y, z, shadow = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    if (shadow) m.castShadow = true;
    m.updateMatrix();
    m.matrixAutoUpdate = false;
    staticPlazaRoot.add(m);
    return m;
  }

  function addDecal(tex, x, y, z, w, d, ry = 0) {
    const mat = new THREE.MeshLambertMaterial({
      map: tex, transparent: true, depthWrite: false
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = ry;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    m.updateMatrix();
    m.matrixAutoUpdate = false;
    scene.add(m);
    addPropCull(m, x, y, z, Math.max(w, d) * 0.65, 1.35);
    return m;
  }

  function bench(x, z, turn = false, force = false) {
    const betaSt = getBetaState();
    if (!force && !betaSt.beta && onRoad(x, z, 1.2)) return;
    const n0 = D.colLen ? D.colLen() : 0;
    const S = 1.5, w = turn ? 0.72 * S : 2.5 * S, d = turn ? 2.5 * S : 0.72 * S;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), woodMat);
    seat.position.y = 0.78; seat.castShadow = false; seat.receiveShadow = true; g.add(seat);
    for (const sg of [-1, 1]) {
      const lx = turn ? 0 : sg * (w * 0.36), lz = turn ? sg * (d * 0.36) : 0;
      const leg = new THREE.Mesh(new THREE.BoxGeometry(turn ? w * 0.8 : 0.2, 0.72, turn ? 0.2 : d * 0.8), metalMat);
      leg.position.set(lx, 0.36, lz); leg.castShadow = false; leg.receiveShadow = true; g.add(leg);
    }
    const back = new THREE.Mesh(new THREE.BoxGeometry(turn ? 0.16 : w, 0.85, turn ? d : 0.16), woodMat);
    back.position.set(turn ? 0.5 : 0, 1.3, turn ? 0 : 0.5);
    back.castShadow = false; back.receiveShadow = true; g.add(back);
    g.updateMatrixWorld(true);
    if (window.CF_PERF && window.CF_PERF.fusionarEstaticos) window.CF_PERF.fusionarEstaticos(g);
    g.traverse(o => { o.matrixAutoUpdate = false; });
    if (betaSt.beta > 0 && D.pushBetaObj) { scene.add(g); g.visible = false; g.userData.map = betaSt.map; D.pushBetaObj(g); }   // solo en la vista privada de ese mapa
    else { (EDIT_MODE ? scene : auroraRoot).add(g); if (EDIT_MODE) addPropCull(g, x, 0.8, z, 3.2, 1.2, true); }
    solid(x, z, w, d, 1.0);
    regObj('o:banca@' + x.toFixed(1) + ',' + z.toFixed(1), 'Banca', g, x, z, D.colSince ? D.colSince(n0) : []);
  }

  // ===== 3. Plaza Battlegrounds PBR, Pasarelas, Parques, Monumento y Fuente =====
  function buildPlazaAndParks() {
    CITY.plazaHalf = 25;

    // Gran pradera de césped Roblox fibroso llegando hasta el borde del paseo marítimo (z=61)
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(244, 186), grassMat);
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(0, -0.025, -31);
    lawn.receiveShadow = true;
    lawn.frustumCulled = true;
    lawn.geometry.computeBoundingSphere();
    lawn.updateMatrix();
    lawn.matrixAutoUpdate = false;
    scene.add(lawn);
    addPropCull(lawn, 0, 0, -31, 155, 2.0);
    CITY.grassPbrMat = grassMat;

    // Paseo exterior de concreto alrededor de la plaza (-31.5..+31.5) y pasarelas cardinales
    mkBox(63.4, 0.04, 63.4, walkMat, 0, -0.006, 0, false);
    mkBox(12.2, 0.04, 32.0, walkMat, 0, -0.004, -46.5, false); // Norte -> Torre Aurora
    mkBox(12.2, 0.04, 31.0, walkMat, 0, -0.004, 46.5, false);  // Sur -> Playa
    mkBox(32.0, 0.04, 12.2, walkMat, -46.5, -0.004, 0, false); // Oeste -> Jardín Sakura
    mkBox(32.0, 0.04, 12.2, walkMat, 46.5, -0.004, 0, false);  // Este -> Selva
    mkBox(28.0, 0.04, 16.0, walkMat, 0, -0.002, -54.0, false); // Explanada Torre Aurora

    // Cancha central 50x50 con textura de losas PBR + 2 escalones perimetrales limpios
    mkBox(50.0, 0.045, 50.0, plazaMat, 0, 0.004, 0, false);
    for (const s of [-1, 1]) {
      mkBox(51.4, 0.14, 0.72, stepDarkMat, 0, 0.055, s * 25.36, false);
      mkBox(0.72, 0.14, 50.0, stepDarkMat, s * 25.36, 0.055, 0, false);
      mkBox(52.8, 0.10, 0.72, stepMat, 0, 0.04, s * 26.08, false);
      mkBox(0.72, 0.10, 51.4, stepMat, s * 26.08, 0.04, 0, false);
    }

    // Bordillos limpios entre parques y paseos
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        mkBox(25.2, 0.12, 0.56, stepMat, sx * 19.0, 0.045, sz * 31.55, false);
        mkBox(0.56, 0.12, 25.2, stepMat, sx * 31.55, 0.045, sz * 19.0, false);
      }
      mkBox(0.5, 0.11, 30.0, stepMat, sx * 6.3, 0.04, -46.5, false);
      mkBox(0.5, 0.11, 29.0, stepMat, sx * 6.3, 0.04, 46.5, false);
    }
    for (const sz of [-1, 1]) {
      mkBox(30.0, 0.11, 0.5, stepMat, -46.5, 0.04, sz * 6.3, false);
      mkBox(30.0, 0.11, 0.5, stepMat, 46.5, 0.04, sz * 6.3, false);
    }

    // Emblema central sutil y 4 sellos cardinales
    addDecal(courtMarksTex, 0, 0.027, 0, 49.6, 49.6, 0);
    addDecal(centerEmblemTex, 0, 0.032, 0, 10.4, 10.4, 0);
    addDecal(gateEmblemTex, 0, 0.024, -29.2, 4.6, 4.6, 0);
    addDecal(gateEmblemTex, 0, 0.024, 29.2, 4.6, 4.6, Math.PI);
    addDecal(gateEmblemTex, -29.2, 0.024, 0, 4.6, 4.6, Math.PI * 0.5);
    addDecal(gateEmblemTex, 29.2, 0.024, 0, 4.6, 4.6, -Math.PI * 0.5);

    // Zonas verdes en CITY.parks (para minimapa)
    CITY.parks.push(
      { x: -37, z: -20, w: 18, d: 18 },
      { x: 37, z: -20, w: 18, d: 18 },
      { x: -37, z: 20, w: 18, d: 18 },
      { x: 37, z: 20, w: 18, d: 18 },
      { x: -20, z: -37, w: 18, d: 18 },
      { x: 20, z: -37, w: 18, d: 18 },
      { x: -20, z: 37, w: 18, d: 18 },
      { x: 20, z: 37, w: 18, d: 18 }
    );

    // Pasos de cebra limpios en las 4 entradas cardinales de la plaza (estilo ciudad Battlegrounds)
    const zebraMat = applyShader(new THREE.MeshLambertMaterial({ color: 0xeef2f7 }));
    for (const s of [-1, 1]) {
      for (let k = -4.2; k <= 4.21; k += 1.68) {
        mkBox(0.85, 0.025, 2.8, zebraMat, k, 0.022, s * 33.2, false);
        mkBox(2.8, 0.025, 0.85, zebraMat, s * 33.2, 0.022, k, false);
      }
    }

    // Plazoletas pavimentadas que conectan la Fuente (-36,-36) y el Monumento (36,-36) directamente con la plaza central
    for (const sx of [-1, 1]) {
      mkBox(15.0, 0.04, 15.0, walkMat, sx * 36.0, -0.004, -36.0, false);
      mkBox(7.2, 0.04, 7.2, walkMat, sx * 30.5, -0.004, -30.5, false);
    }

    // Fuente Battlegrounds en esquina Noroeste (-36, -36)
    const FX = -36, FZ = -36;
    CITY.fountain = { x: FX, z: FZ };
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x3eb4de, roughness: 0.16, metalness: 0.12
    });
    mkBox(5.6, 0.7, 5.6, stepMat, FX, 0.35, FZ, true);
    mkBox(4.6, 0.12, 4.6, waterMat, FX, 0.72, FZ, false);
    mkBox(1.1, 2.2, 1.1, trimMat, FX, 1.7, FZ, true);
    mkBox(2.6, 0.3, 2.6, waterMat, FX, 2.9, FZ, true);
    solid(FX, FZ, 5.6, 5.6, 0.75);
    solid(FX, FZ, 1.1, 1.1, 3.0);

    // Monumento de Campeones en esquina Noreste (36, -36)
    buildChampionMonument(36, -36);

    // Bancos de madera PBR y luminarias metálicas SIEMPRE fuera de las veredas (nada bloqueando calles)
    [
      [-14, -27.4, false], [14, -27.4, false],
      [-14, 27.4, false], [14, 27.4, false],
      [-27.4, -14, true], [-27.4, 14, true],
      [27.4, -14, true], [27.4, 14, true]
    ].forEach(([bx, bz, turn]) => bench(bx, bz, turn));

    const lampGlassMat = new THREE.MeshBasicMaterial({ color: 0xfff3c2 });
    [
      [-11.5, -33.2], [11.5, -33.2], [-11.5, 33.2], [11.5, 33.2],
      [-33.2, -11.5], [-33.2, 11.5], [33.2, -11.5], [33.2, 11.5],
      [-8.2, -45.5], [8.2, -45.5], [-8.2, 45.5], [8.2, 45.5],
      [-45.5, -8.2], [-45.5, 8.2], [45.5, -8.2], [45.5, 8.2]
    ].forEach(([lx, lz]) => {
      CITY.lamps.push({ x: lx, z: lz });
      const n0 = D.colLen ? D.colLen() : 0;
      const grp = new THREE.Group();
      grp.position.set(lx, 0, lz);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 0.5, 8), trimMat);
      base.position.y = 0.25; base.castShadow = false; grp.add(base);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.17, 5.6, 8), metalMat);
      pole.position.y = 3.1; pole.castShadow = false; grp.add(pole);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.2, 1.0), metalMat);
      cap.position.y = 5.95; cap.castShadow = false; grp.add(cap);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.4, 0.64), lampGlassMat);
      bulb.position.y = 5.65; grp.add(bulb);
      if (EDIT_MODE && window.CF_PERF && window.CF_PERF.fusionarEstaticos) window.CF_PERF.fusionarEstaticos(grp);
      grp.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; });
      (EDIT_MODE ? scene : auroraRoot).add(grp);
      if (EDIT_MODE) addPropCull(grp, lx, 3.0, lz, 3.6, 1.2, true);
      solid(lx, lz, 0.6, 0.6, 6.0);
      regObj('o:farola_plaza@' + lx.toFixed(1) + ',' + lz.toFixed(1), 'Farola de la plaza', grp, lx, lz, D.colSince ? D.colSince(n0) : []);
    });

    buildAuroraLandmarks();
  }

  // ===== 3b. Hito inconfundible (estilo Roblox: formas lisas, neon y plastico): Cristal Aurora, arcos, obeliscos, aurora, muralla del mundo =====
  const auroraRoot = new THREE.Group();
  scene.add(auroraRoot);
  CITY.auroraRoot = auroraRoot;

  // ---- objetos que el editor (CalFight Studio) puede elegir y mover ----
  // grp(): lo que se construye adentro queda en un grupo centrado en (cx,cz), con su colision, registrado en el editor.
  let cur = auroraRoot;
  const SLUG = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_');
  function regObj(key, name, obj, x, z, cols) { if (D.registerEdit && getBetaState().beta === 0) D.registerEdit({ key, name, obj, x, z, cols: cols || [] }); }

  // ---- arboles editables: cada arbol (tronco, raiz y copas) vive en instancias; el editor las mueve, gira y escala una por una ----
  const _M4 = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _E = new THREE.Euler(), _P = new THREE.Vector3(), _S = new THREE.Vector3();
  function regTree(x, z, parts, cols) {
    if (!D.registerEdit) return;
    const proxy = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(4.2, 9, 4.2), new THREE.MeshBasicMaterial({ visible: false }));   // caja invisible: solo sirve para elegirlo con el clic
    box.position.y = 4.5; proxy.add(box); proxy.position.set(x, 0, z); scene.add(proxy);
    D.registerEdit({ key: 'o:arbol@' + x.toFixed(1) + ',' + z.toFixed(1), name: 'Arbol', model: 'arbol', obj: proxy, x, z, cols: cols || [],
      onSync: it => {
        const d = it.ry - it.ory, c0 = Math.cos(d), s0 = Math.sin(d);
        for (const p of parts) {
          const b = p.b, ox = (b.x - x) * it.sx, oz = (b.z - z) * it.sz;
          _P.set(it.x + ox * c0 + oz * s0, b.y * it.sy, it.z - ox * s0 + oz * c0);
          _E.set(b.rx || 0, (b.ry || 0) + d, b.rz || 0); _Q.setFromEuler(_E);
          if (it.del) _S.set(0, 0, 0); else _S.set(b.sx * it.sx, b.sy * it.sy, b.sz * it.sz);
          _M4.compose(_P, _Q, _S); p.im.setMatrixAt(p.idx, _M4); p.im.instanceMatrix.needsUpdate = true;
        }
      } });
  }

  // ---- caminos editables: una cinta que sigue una lista de puntos (relativos al centro del camino) ----
  const roadMatCache = {};
  function roadMat(name) {
    if (roadMatCache[name]) return roadMatCache[name];
    const base = { asfalto: new THREE.MeshLambertMaterial({ color: 0x525a68 }), losas: plazaMat, concreto: walkMat, tierra: dirtMat, cesped: grassMat }[name] || plazaMat;
    const m = applyShader(base.clone()); m.side = THREE.DoubleSide; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2;
    return (roadMatCache[name] = m);
  }
  const roadEdgeMat = applyShader(new THREE.MeshLambertMaterial({ color: 0xd8dee6, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  const roadMarkMat = applyShader(new THREE.MeshLambertMaterial({ color: 0xf4c844, emissive: 0xc8921c, emissiveIntensity: 0.25, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  // cinta entre dos desplazamientos laterales a y b (en metros) de la linea central; uvs en metros / uvs
  function ribbonGeo(lp, closed, a, b, y, uvs) {
    const n = lp.length, pos = [], uv = [], idx = [], nrm = [], cum = [0];
    const unit = (dx, dz) => { const l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
    for (let i = 0; i < n; i++) {
      const p0 = lp[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], p1 = lp[i], p2 = lp[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
      let t1 = unit(p1[0] - p0[0], p1[1] - p0[1]), t2 = unit(p2[0] - p1[0], p2[1] - p1[1]);
      if (!closed && i === 0) t1 = t2; if (!closed && i === n - 1) t2 = t1;
      let tx = t1[0] + t2[0], tz = t1[1] + t2[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      const nx = -tz, nz = tx, dot = Math.max(0.5, nx * (-t2[1]) + nz * t2[0]);
      nrm.push([nx / dot, nz / dot]);
      if (i > 0) cum.push(cum[i - 1] + Math.hypot(p1[0] - lp[i - 1][0], p1[1] - lp[i - 1][1]));
    }
    const push = (i, v) => { const p = lp[i % n], q = nrm[i % n]; pos.push(p[0] + q[0] * a, y, p[1] + q[1] * a, p[0] + q[0] * b, y, p[1] + q[1] * b); uv.push(a / uvs, v / uvs, b / uvs, v / uvs); };
    for (let i = 0; i < n; i++) push(i, cum[i]);
    if (closed) push(0, cum[n - 1] + Math.hypot(lp[0][0] - lp[n - 1][0], lp[0][1] - lp[n - 1][1]));
    const m = closed ? n + 1 : n;
    for (let i = 0; i < m - 1; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length).fill(0).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    g.setIndex(idx);
    return g;
  }
  // marcas centrales: rayitas de 3.2 m cada 8 m siguiendo el camino
  function dashGeo(lp, closed, y) {
    const pts = closed ? lp.concat([lp[0]]) : lp, pos = [], idx = [];
    let walked = 0, nextDash = 4;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.01) continue;
      const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, nx = -tz * 0.25, nz = tx * 0.25;
      while (nextDash + 3.2 <= walked + L) {
        const s0 = nextDash - walked, s1 = s0 + 3.2, k = pos.length / 3;
        pos.push(a[0] + tx * s0 + nx, y, a[1] + tz * s0 + nz, a[0] + tx * s0 - nx, y, a[1] + tz * s0 - nz, a[0] + tx * s1 + nx, y, a[1] + tz * s1 + nz, a[0] + tx * s1 - nx, y, a[1] + tz * s1 - nz);
        idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); nextDash += 8;
      }
      walked += L;
    }
    if (!pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length).fill(0).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    g.setIndex(idx);
    return g;
  }
  function roadMeshes(lp, def) {
    const out = [];
    if (!lp || lp.length < 2) return out;
    const closed = !!def.closed, w = Math.max(1, def.w || 6);
    const road = new THREE.Mesh(ribbonGeo(lp, closed, -w / 2, w / 2, 0.06, 8), roadMat(def.mat)); road.receiveShadow = true; road.frustumCulled = true; road.geometry.computeBoundingSphere(); out.push(road);
    if (def.edge) for (const [a, b] of [[-w / 2 - 0.1, -w / 2 + 0.3], [w / 2 - 0.3, w / 2 + 0.1]]) { const m = new THREE.Mesh(ribbonGeo(lp, closed, a, b, 0.075, 8), roadEdgeMat); m.frustumCulled = true; m.geometry.computeBoundingSphere(); out.push(m); }
    if (def.marks) { const g = dashGeo(lp, closed, 0.076); if (g) { g.computeBoundingSphere(); const m = new THREE.Mesh(g, roadMarkMat); m.frustumCulled = true; out.push(m); } }
    return out;
  }
  CITY.roadBuild = roadMeshes;
  const ROAD_DEFAULTS = () => ({
    'r:sur': { name: 'Avenida sur', pts: [[0, 61], [0, 99]], w: 11.4, mat: 'asfalto', edge: true, marks: true },
    'r:este': { name: 'Avenida este', pts: [[61.5, 0], [99, 0]], w: 11.4, mat: 'asfalto', edge: true, marks: true },
    'r:oeste': { name: 'Avenida oeste', pts: [[-61.5, 0], [-99, 0]], w: 11.4, mat: 'asfalto', edge: true, marks: true },
    'r:anillo': { name: 'Bulevar perimetral', pts: Array.from({ length: 72 }, (_, i) => [+(Math.cos(i / 72 * TAU) * 98.75).toFixed(2), +(Math.sin(i / 72 * TAU) * 98.75).toFixed(2)]), closed: true, w: 6.4, mat: 'asfalto', edge: true, marks: false }
  });
  function buildRoads() {
    if (!D.roadItem || getBetaState().beta !== 0) return;
    const M = D.MAPED || { roads: {}, del: [] }, defs = ROAD_DEFAULTS();
    for (const id in defs) { if ((M.del || []).includes(id)) continue; D.roadItem(id, M.roads[id] || defs[id], false, defs[id]); }
    for (const id in (M.roads || {})) if (!defs[id]) D.roadItem(id, M.roads[id], true);
  }
  function grp(name, cx, cz, fn) {
    if (!D.registerEdit || !D.colLen) { fn(); return; }
    const g = new THREE.Group(), prev = cur, n0 = D.colLen();
    cur = g; try { fn(); } finally { cur = prev; }
    for (const c of g.children) { c.position.x -= cx; c.position.z -= cz; }
    g.position.set(cx, 0, cz); prev.add(g);
    if (window.CF_PERF && window.CF_PERF.fusionarEstaticos) window.CF_PERF.fusionarEstaticos(g);
    g.traverse(o => { if (!(o.userData && o.userData.noMerge)) { o.updateMatrix(); o.matrixAutoUpdate = false; } });
    regObj('o:' + SLUG(name) + '@' + cx.toFixed(1) + ',' + cz.toFixed(1), name, g, cx, cz, D.colSince(n0));
  }

  function buildAuroraLandmarks() {
    const tickFns = [];
    CITY.tick = t => { for (let i = 0; i < tickFns.length; i++) tickFns[i](t); };

    // Materiales Battlegrounds limpios con shader Anime/Future (sin PBR pesado ni neón excesivo)
    const glowBlue = applyShader(new THREE.MeshLambertMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.55 }));
    const glowGold = applyShader(new THREE.MeshLambertMaterial({ color: 0xf4c844, emissive: 0xd9a21c, emissiveIntensity: 0.4 }));
    const plastic = applyShader(new THREE.MeshLambertMaterial({ color: 0x3b4454 }));
    const plasticLight = applyShader(new THREE.MeshLambertMaterial({ color: 0xd5dce6 }));
    const crystalMat = applyShader(new THREE.MeshLambertMaterial({ color: 0x7dd3fc, emissive: 0x0ea5e9, emissiveIntensity: 0.55, transparent: true, opacity: 0.9 }));
    const put = (geo, mat, x, y, z, sh = false) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sh; m.receiveShadow = true; cur.add(m); return m; };
    const gem = (r, h, seg = 6) => new THREE.LatheGeometry([[0, -h], [r, -h * 0.28], [r * 0.9, h * 0.28], [0, h]].map(p => new THREE.Vector2(p[0], p[1])), seg);

    // Centro de la plaza 100% ABIERTO estilo Roblox Battlegrounds (TSB): sin pilar/cristal ni láser estorbando combos 1v1.
    // Solo un sello táctico limpio a ras del suelo.
    const arenaSealTex = makeDecalTex(512, 512, g => {
      g.clearRect(0, 0, 512, 512);
      g.translate(256, 256);
      g.strokeStyle = 'rgba(255,255,255,0.42)'; g.lineWidth = 7;
      g.beginPath(); g.arc(0, 0, 224, 0, TAU); g.stroke();
      g.strokeStyle = 'rgba(56,189,248,0.48)'; g.lineWidth = 4;
      g.beginPath(); g.arc(0, 0, 176, 0, TAU); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 3;
      g.beginPath(); g.arc(0, 0, 74, 0, TAU); g.stroke();
      for (let i = 0; i < 4; i++) {
        g.save(); g.rotate(i * Math.PI / 2);
        g.fillStyle = 'rgba(244,200,68,0.65)';
        g.beginPath(); g.moveTo(0, -214); g.lineTo(-12, -190); g.lineTo(12, -190); g.closePath(); g.fill();
        g.restore();
      }
    });
    addDecal(arenaSealTex, 0, 0.034, 0, 24, 24, 0);

    // Portales arquitectónicos sobrios de concreto estilo Battlegrounds (sin aros neón sci-fi)
    const arch = (cx, cz, alongX) => grp('Portal de plaza', cx, cz, () => {
      const span = 7.4, ph = 5.2;
      for (const s of [-1, 1]) {
        const px = alongX ? cx + s * span : cx, pz = alongX ? cz : cz + s * span;
        put(new THREE.BoxGeometry(2.1, 0.55, 2.1), trimMat, px, 0.275, pz, false);
        put(new THREE.BoxGeometry(1.55, ph, 1.55), wallMat, px, ph * 0.5 + 0.55, pz, true);
        put(new THREE.BoxGeometry(1.75, 0.34, 1.75), trimMat, px, ph + 0.65, pz, false);
        put(new THREE.BoxGeometry(1.62, 0.16, 1.62), glowBlue, px, ph + 0.15, pz, false);
        solid(px, pz, 1.9, 1.9, ph + 1.2);
      }
    });
    arch(0, -33.5, true); arch(0, 33.5, true); arch(-33.5, 0, false); arch(33.5, 0, false);

    // Pilares limpios de esquina para Wall Combo (sin obeliscos flotantes que tapen la cámara)
    [[-24.5, -24.5], [24.5, -24.5], [-24.5, 24.5], [24.5, 24.5]].forEach(([x, z]) => grp('Pilar de esquina', x, z, () => {
      put(new THREE.BoxGeometry(2.0, 0.45, 2.0), trimMat, x, 0.225, z, false);
      put(new THREE.BoxGeometry(1.45, 3.2, 1.45), wallMat, x, 2.0, z, true);
      put(new THREE.BoxGeometry(1.68, 0.28, 1.68), trimMat, x, 3.74, z, false);
      put(new THREE.BoxGeometry(1.52, 0.14, 1.52), glowGold, x, 3.35, z, false);
      solid(x, z, 1.8, 1.8, 3.9);
    }));

    buildWorldBoundary(tickFns, plastic, plasticLight, glowBlue, glowGold, crystalMat, put, gem, arch);
  }

  // ===== Muralla del mundo, camino perimetral, arboles lisos y lomas: cierran el mapa =====
  function buildWorldBoundary(tickFns, plastic, plasticLight, glowBlue, glowGold, crystalMat, put, gem, arch) {
    const R = 121.5, N = 64, segLen = TAU * R / N + 0.4;
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
    const inst = (geo, mat, list) => {
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((it, i) => { Q.setFromAxisAngle(UP, it.rot || 0); P.set(it.x, it.y, it.z); S.set(it.sx, it.sy, it.sz); M4.compose(P, Q, S); im.setMatrixAt(i, M4); if (it.c) im.setColorAt(i, it.c); });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.instanceMatrix.needsUpdate = true; im.matrixAutoUpdate = false;
      if (typeof im.computeBoundingSphere === 'function') { im.computeBoundingSphere(); im.frustumCulled = true; } else { im.frustumCulled = false; }
      im.castShadow = false; im.receiveShadow = true; auroraRoot.add(im); return im;
    };
    const ring = (off, y, sx, sy, sz, every = 1, skip = 0) => {
      const l = [];
      for (let i = 0; i < N; i++) { if ((i + skip) % every) continue; const a = i / N * TAU, r = R + off; l.push({ x: Math.cos(a) * r, y, z: Math.sin(a) * r, rot: -(a + Math.PI / 2), sx, sy, sz }); }
      return l;
    };
    const unit = new THREE.BoxGeometry(1, 1, 1);
    const lampGlass = new THREE.MeshBasicMaterial({ color: 0xfff3c2 });
    const lamp = (x, z) => {
      const g = new THREE.Group(); g.position.set(x, 0, z);
      const part = (geo, mat, y, sh = true) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.castShadow = sh; g.add(m); };
      part(new THREE.CylinderGeometry(0.4, 0.5, 0.5, 8), trimMat, 0.25);
      part(new THREE.CylinderGeometry(0.12, 0.17, 5.6, 8), metalMat, 3.1);
      part(new THREE.BoxGeometry(1.0, 0.2, 1.0), metalMat, 5.95);
      part(new THREE.BoxGeometry(0.64, 0.4, 0.64), lampGlass, 5.65, false);
      cur.add(g);
      const n0 = D.colLen ? D.colLen() : 0;
      solid(x, z, 0.6, 0.6, 6.0);
      regObj('o:farola@' + x.toFixed(1) + ',' + z.toFixed(1), 'Farola', g, x, z, D.colSince ? D.colSince(n0) : []);
    };

    // textura de panel liso (plastico oscuro con costuras y vetas de neon)
    const wallTex = makeCanvasTex(256, 512, g => {
      const gr = g.createLinearGradient(0, 0, 0, 512);
      gr.addColorStop(0, '#2c3648'); gr.addColorStop(0.5, '#222a3a'); gr.addColorStop(1, '#161c28');
      g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
      g.fillStyle = 'rgba(255,255,255,0.05)';
      for (let y = 0; y < 512; y += 128) g.fillRect(0, y, 256, 64);
      g.strokeStyle = 'rgba(8,12,20,0.9)'; g.lineWidth = 6; g.strokeRect(3, 3, 250, 506);
      g.strokeStyle = 'rgba(108,232,255,0.35)'; g.lineWidth = 2; g.strokeRect(26, 40, 204, 432);
      g.fillStyle = 'rgba(108,232,255,0.55)'; g.fillRect(122, 60, 12, 120); g.fillRect(122, 332, 12, 120);
    }, 1, 1, true);
    const worldWallMat = applyShader(new THREE.MeshLambertMaterial({ map: wallTex }));

    inst(unit, worldWallMat, ring(0, 14, segLen, 40, 6));                       // cuerpo -6..34
    inst(unit, plastic, ring(-0.5, 1.2, segLen + 0.3, 3.2, 7.4));         // zocalo
    inst(unit, plasticLight, ring(0, 34.8, segLen + 0.3, 1.6, 7.6));      // corona
    inst(unit, plastic, ring(0, 36.6, segLen * 0.55, 2.2, 4.6, 2));       // almenas
    inst(unit, glowBlue, ring(-3.08, 8, segLen, 0.6, 0.3));               // franja neon baja
    inst(unit, glowGold, ring(-3.08, 24, segLen, 0.5, 0.3));              // franja dorada alta
    inst(unit, glowBlue, ring(-3.08, 33.6, segLen, 0.35, 0.3));

    // colision: la muralla no se atraviesa (anillo de macizos mas alto que cualquier salto)
    for (let i = 0; i < 320; i++) { const a = i / 320 * TAU; solid(Math.cos(a) * 120.4, Math.sin(a) * 120.4, 3.2, 3.2, 80); }   // cara interior a 118.5, igual que el modelo

    // pilares con orbe de luz cada 4 segmentos
    for (let i = 0; i < N; i += 4) {
      const a = (i + 0.5) / N * TAU, r = R - 3.2, x = Math.cos(a) * r, z = Math.sin(a) * r;
      put(new THREE.CylinderGeometry(2.1, 2.7, 46, 20), plastic, x, 17, z);
      solid(x, z, 5.0, 5.0, 80);   // el pilar sobresale de la muralla: tambien es macizo
      for (const y of [6, 18, 30]) put(new THREE.CylinderGeometry(2.25, 2.25, 0.5, 20), y === 18 ? glowGold : glowBlue, x, y, z);
      put(new THREE.CylinderGeometry(2.7, 2.1, 1.6, 20), plasticLight, x, 40.6, z);
      const o = put(gem(1.5, 3.2, 8), crystalMat, x, 44.6, z); o.userData.p = i; o.userData.noMerge = true;
      tickFns.push(t => { o.rotation.y = t * 0.6 + i; });
    }

    // camino perimetral (solo en la parte de tierra: la costa queda libre) con bordes de neon
    const a0 = 0, len = TAU;
    const roadMat = applyShader(new THREE.MeshLambertMaterial({ color: 0x525a68 }));
    const strip = (r0, r1, mat, y) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 64, 1, a0, len), mat); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; m.geometry.computeBoundingSphere(); m.frustumCulled = true; auroraRoot.add(m); };

    // farolas a lo largo del camino perimetral (desfasadas para no caer en los cruces con las calles)
    for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU; lamp(Math.cos(a) * 94.6, -Math.sin(a) * 94.6); }

    // arboles con el mismo modelo TSB de la ciudad (tronco ahusado + raiz + 5 cubos rotados) en la franja entre el camino y la muralla
    const rt = rngOf(9091), trunkL = [], rootL = [], leafL = [];
    const E = new THREE.Euler();
    const treeRecs = [];
    const plant = (x, z, sc, force = false, leaves = leafL) => {
      if (!force && (onRoad(x, z, 2.6) || SPAWNS.some(q => Math.hypot(q.x - x, q.z - z) < 4.8))) return;
      const trunkH = (4.6 + rt() * 1.4) * sc, yaw0 = rt() * TAU;
      const n0 = D.colLen ? D.colLen() : 0, ti = trunkL.length, ri = rootL.length, li = leaves.length;
      trunkL.push({ x, y: trunkH * 0.5, z, sx: sc, sy: trunkH, sz: sc, ry: yaw0 });
      rootL.push({ x, y: 0.5 * sc, z, sx: sc, sy: sc, sz: sc, ry: yaw0 * 0.7 });
      const blobs = [
        [0, trunkH + 0.95 * sc, 0, 3.4, 2.9, 3.3, 0.12, 0.4, 0.08],
        [-1.25 * sc, trunkH + 0.25 * sc, 0.85 * sc, 2.75, 2.35, 2.65, 0.22, 0.9, -0.18],
        [1.35 * sc, trunkH + 0.4 * sc, 0.6 * sc, 2.65, 2.4, 2.55, -0.18, -0.6, 0.22],
        [0.1 * sc, trunkH + 0.3 * sc, -1.35 * sc, 2.8, 2.4, 2.55, 0.25, 1.1, 0.14],
        [0.35 * sc, trunkH + 1.95 * sc, 0.18 * sc, 2.35, 2.05, 2.25, -0.15, 0.7, 0.16]
      ];
      const c = Math.cos(yaw0), sn = Math.sin(yaw0);
      for (const [bx, by, bz, bw, bh, bd, rx, ry, rz] of blobs) leaves.push({ x: x + bx * c - bz * sn, y: by, z: z + bx * sn + bz * c, sx: bw * sc, sy: bh * sc, sz: bd * sc, rx, ry: yaw0 + ry, rz });
      solid(x, z, 0.72 * sc, 0.72 * sc, trunkH + 0.2);
      treeRecs.push({ x, z, ti, ri, li, leaves, cols: D.colSince ? D.colSince(n0) : [] });
    };
    for (let i = 0; i < 90; i++) { const a = rt() * TAU, r = 104 + rt() * 9; plant(Math.cos(a) * r, -Math.sin(a) * r, 0.85 + rt() * 0.4); }
    // hileras de arboles a lo largo del Paseo Sur y en el parque sur
    for (let z = 70; z <= 94; z += 8) for (const sx of [-1, 1]) plant(sx * 12.6, z, 0.95);
    for (let z = 72; z <= 92; z += 10) for (const sx of [-1, 1]) plant(sx * 30, z, 1.0);
    const sakuraLeaf = [];
    const sakuraMat = applyShader(new THREE.MeshLambertMaterial({ color: 0xffbfd9 }));
    // ===== Destinos de los caminos y claros del bosque (v1.15) =====
    // Todo con los materiales de la ciudad (losas, piedra de ruinas, madera, cubos TSB). Las zonas quedan reservadas en onRoad().
    const bx = (w, h, d, mat, x, y, z, ry = 0, sh = true) => { const m = put(new THREE.BoxGeometry(w, h, d), mat, x, y, z, sh); m.rotation.y = ry; return m; };
    const cylL = (r0, r1, len, mat, x, y, z, rx, ry, rz, seg = 10) => { const m = put(new THREE.CylinderGeometry(r0, r1, len, seg), mat, x, y, z, true); m.rotation.order = 'YXZ'; m.rotation.set(rx, ry, rz); return m; };   // YXZ: el giro en Y se aplica al final (troncos tumbados en cualquier direccion)
    const textSign = (text, w, h, x, y, z, ry, bg, fg) => {
      const tex = makeDecalTex(512, 128, g => {
        g.fillStyle = bg; g.fillRect(0, 0, 512, 128);
        g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 6; g.strokeRect(6, 6, 500, 116);
        g.fillStyle = fg; g.font = 'bold 64px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 68);
      });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
      m.position.set(x, y, z); m.rotation.y = ry; cur.add(m); return m;
    };
    const square = (cx, cz, half) => {
      bx(half * 2, 0.06, half * 2, walkMat, cx, 0.03, cz, 0, false);
      for (const s of [-1, 1]) {
        bx(half * 2 + 0.6, 0.14, 0.5, stepMat, cx, 0.07, cz + s * (half + 0.25), 0, false);
        bx(0.5, 0.14, half * 2 + 0.6, stepMat, cx + s * (half + 0.25), 0.07, cz, 0, false);
      }
    };
    const flameMatA = new THREE.MeshBasicMaterial({ color: 0xff8a2a });
    const flameMatB = new THREE.MeshBasicMaterial({ color: 0xffe08a });
    const flames = [];
    const flame = (x, y, z, s = 1) => {
      const a = put(new THREE.ConeGeometry(0.32 * s, 0.9 * s, 7), flameMatA, x, y + 0.45 * s, z); a.userData.noMerge = true;
      const b = put(new THREE.ConeGeometry(0.18 * s, 0.6 * s, 7), flameMatB, x, y + 0.36 * s, z); b.userData.noMerge = true;
      flames.push({ a, b, s, ph: x * 1.7 + z });
    };
    tickFns.push(t => { for (const f of flames) { const k = 1 + Math.sin(t * 9 + f.ph) * 0.12 + Math.sin(t * 15.3 + f.ph) * 0.06; f.a.scale.set(1, k, 1); f.b.scale.set(1, 2 - k, 1); } });
    const torch = (x, z) => grp('Antorcha', x, z, () => {
      cylL(0.11, 0.14, 2.6, barkMat, x, 1.3, z, 0, 0, 0, 8);
      cylL(0.28, 0.18, 0.3, metalMat, x, 2.7, z, 0, 0, 0, 10);
      flame(x, 2.8, z, 0.8);
      solid(x, z, 0.4, 0.4, 3.0);
    });

    // --- Oeste: Puerta Sakura (al final de la calle oeste, contra la muralla)
    {
      const cx = -110, cz = 0;
      square(cx, cz, 7);
      bx(1.4, 0.06, 12.2, walkMat, -102.6, 0.03, 0, 0, false);   // une la plaza con el camino perimetral
      const red = new THREE.MeshStandardMaterial({ color: 0xc8473f, roughness: 0.55 });
      const dark = new THREE.MeshStandardMaterial({ color: 0x2a2f3a, roughness: 0.6 });
      grp('Torii del Jardin Sakura', -103.6, 0, () => {
      for (const sz of [-4.2, 4.2]) {   // torii de entrada
        bx(1.0, 0.4, 1.0, stepDarkMat, -103.6, 0.2, sz);
        bx(0.6, 6.0, 0.6, red, -103.6, 3.0, sz);
        solid(-103.6, sz, 1.0, 1.0, 6.2);
      }
      bx(0.9, 0.45, 11.2, dark, -103.6, 6.25, 0);
      bx(0.6, 0.4, 9.8, red, -103.6, 5.55, 0);
      bx(0.3, 0.9, 0.35, red, -103.6, 5.95, 0);
      textSign('JARDÍN SAKURA', 3.4, 0.85, -103.2, 4.7, 0, Math.PI / 2, '#7a2f3a', '#ffe9f0');
      });
      // cerezo central sobre jardinera
      bx(4.6, 0.6, 4.6, stepMat, cx, 0.3, cz); bx(4.1, 0.1, 4.1, bushMat, cx, 0.65, cz, 0, false);
      solid(cx, cz, 4.6, 4.6, 0.6);
      plant(cx, cz, 0.85, true, sakuraLeaf);
      // farolillos de piedra
      const stone = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.85 });
      const glow = new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffb54a, emissiveIntensity: 0.9 });
      for (const [lx, lz] of [[-106.2, 5.4], [-106.2, -5.4], [-114.6, 5.4], [-114.6, -5.4]]) grp('Farolillo de piedra', lx, lz, () => {
        bx(1.0, 0.3, 1.0, stone, lx, 0.15, lz); bx(0.4, 1.2, 0.4, stone, lx, 0.9, lz);
        bx(0.75, 0.6, 0.75, glow, lx, 1.8, lz, 0, false); bx(1.2, 0.25, 1.2, stone, lx, 2.22, lz); bx(0.4, 0.3, 0.4, stone, lx, 2.48, lz);
        solid(lx, lz, 1.0, 1.0, 2.6);
      });
      bench(cx, 5.3, false, true); bench(cx, -5.3, false, true);
      // petalos que caen del cerezo
      const NP = 36, pp = new Float32Array(NP * 3), sd = [], rp = rngOf(515);
      for (let i = 0; i < NP; i++) sd.push({ a: rp() * TAU, r: 0.5 + rp() * 4.5, h: rp() * 7, sp: 0.4 + rp() * 0.5 });
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
      const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffb7d5, size: 0.22, transparent: true, opacity: 0.9, depthWrite: false }));
      pts.frustumCulled = false; auroraRoot.add(pts);
      tickFns.push(t => {
        for (let i = 0; i < NP; i++) { const p = sd[i], y = 7.5 - ((t * p.sp + p.h) % 7.5), a = p.a + t * 0.2; pp[i * 3] = cx + Math.cos(a) * p.r; pp[i * 3 + 1] = y; pp[i * 3 + 2] = cz + Math.sin(a) * p.r; }
        pg.attributes.position.needsUpdate = true;
      });
    }

    // --- Este: Puerta de la Selva
    {
      const cx = 110, cz = 0;
      square(cx, cz, 7);
      bx(1.4, 0.06, 12.2, walkMat, 102.6, 0.03, 0, 0, false);
      grp('Portal de la Selva', 103.6, 0, () => {
      for (const sz of [-4.2, 4.2]) {   // portal de troncos
        cylL(0.42, 0.5, 6.0, barkMat, 103.6, 3.0, sz, 0, 0, 0);
        solid(103.6, sz, 1.0, 1.0, 6.2);
      }
      cylL(0.36, 0.36, 10.2, barkMat, 103.6, 5.75, 0, Math.PI / 2, 0, 0);
      for (const sz of [-0.9, 0.9]) bx(0.06, 0.8, 0.06, metalMat, 103.45, 5.15, sz, 0, false);
      bx(0.16, 0.95, 3.0, woodMat, 103.55, 4.55, 0);
      textSign('LA SELVA', 2.8, 0.8, 103.45, 4.55, 0, -Math.PI / 2, '#4a3220', '#ffe9b0');
      });
      // arbol anciano en el centro, rodeado de piedras
      plant(cx, cz, 1.75, true);
      grp('Piedras del arbol anciano', cx, cz, () => {
      for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.3, r = 3.2; const m = put(new THREE.DodecahedronGeometry(0.55 + (i % 3) * 0.15, 0), rockMat, cx + Math.cos(a) * r, 0.35, cz + Math.sin(a) * r, true); m.rotation.set(i, i * 2, 0); }
      solid(cx, cz, 7.0, 7.0, 0.7);
      });
      for (const [tx, tz] of [[106, 5.6], [106, -5.6], [114.4, 5.6], [114.4, -5.6]]) torch(tx, tz);
      for (const sz of [-5.4, 5.4]) grp('Tronco para sentarse', cx, sz, () => { cylL(0.36, 0.36, 2.8, barkMat, cx, 0.36, sz, 0, 0, Math.PI / 2); solid(cx, sz, 2.8, 0.75, 0.72); });
    }

    // --- Noroeste (-56, -56): Cancha Urbana de Wall-Combo (conectada directamente con la Fuente y la Plaza)
    {
      const cx = -56, cz = -56;
      square(cx, cz, 10.5);
      // Pasarela diagonal/recta conectando la Fuente (-36,-36) con esta cancha
      bx(5.4, 0.06, 15.0, walkMat, -45.5, 0.028, -45.5, Math.PI * 0.25, false);
      // 4 muros limpios de Wall-Combo estilo Battlegrounds en las caras exteriores
      grp('Cancha Wall-Combo', cx, cz, () => {
        for (const [wx, wz, ww, wd] of [
          [cx, cz - 10.2, 11.0, 1.2],
          [cx - 10.2, cz, 1.2, 11.0],
        ]) {
          bx(ww, 5.2, wd, wallMat, wx, 2.6, wz);
          bx(ww + 0.3, 0.35, wd + 0.3, trimMat, wx, 5.35, wz);
          bx(ww - 0.8, 0.16, wd + 0.08, glowBlue, wx, 4.4, wz, 0, false);
          solid(wx, wz, ww, wd, 5.6);
        }
        bx(12.0, 0.04, 12.0, plazaMat, cx, 0.055, cz, 0, false);
      });
      bench(cx + 6.5, cz - 8.2, false, true);
      bench(cx - 8.2, cz + 6.5, true, true);
      lamp(cx + 11.8, cz - 11.8);
      lamp(cx - 11.8, cz + 11.8);
    }

    // --- Noreste (58, -58): Mirador del Parque con Pérgola Moderna (conectado con el Monumento)
    {
      const cx = 58, cz = -58;
      square(cx, cz, 9.5);
      bx(5.4, 0.06, 17.0, walkMat, 47.0, 0.028, -47.0, -Math.PI * 0.25, false);
      grp('Pergola del Parque', cx, cz, () => {
        bx(9.6, 0.22, 9.6, stepMat, cx, 0.11, cz, 0, false);
        for (const sx of [-4.2, 4.2]) for (const sz of [-4.2, 4.2]) {
          bx(0.55, 4.4, 0.55, metalMat, cx + sx, 2.3, cz + sz);
          solid(cx + sx, cz + sz, 0.65, 0.65, 4.6);
        }
        bx(9.4, 0.32, 0.45, woodMat, cx, 4.5, cz - 4.2);
        bx(9.4, 0.32, 0.45, woodMat, cx, 4.5, cz + 4.2);
        for (let k = -3.6; k <= 3.61; k += 1.2) bx(0.28, 0.24, 9.2, woodMat, cx + k, 4.72, cz, 0, false);
        bx(2.6, 0.28, 2.6, glowGold, cx, 4.35, cz, 0, false);
      });
      bench(cx, cz - 7.4, false, true);
      bench(cx, cz + 7.4, false, true);
      lamp(cx - 10.6, cz + 10.6);
      lamp(cx + 10.6, cz - 10.6);
    }

    // --- Suroeste (-42, 46): Laguna del Parque con Puente Peatonal (conectado al Paseo Sur y Oeste)
    {
      const lx = -42, lz = 46;
      const pondWater = applyShader(new THREE.MeshLambertMaterial({ color: 0x35b6e2, emissive: 0x0d5c82, emissiveIntensity: 0.22 }));
      // Pasarelas de conexión desde Avenida Sur (x=-6) hasta el puente y desde el puente hacia Avenida Oeste
      bx(27.0, 0.05, 5.2, walkMat, -19.5, 0.022, lz, 0, false);
      bx(5.2, 0.05, 38.0, walkMat, lx, 0.022, 23.0, 0, false);
      grp('Laguna y Puente', lx, lz, () => {
        // Estanque rectangular elegante con borde de concreto
        bx(23.2, 0.34, 15.2, stepMat, lx, 0.14, lz, 0, false);
        bx(21.4, 0.14, 13.4, pondWater, lx, 0.26, lz, 0, false);
        // Puente peatonal de madera y barandas metálicas cruzando el estanque de este a oeste
        bx(24.0, 0.28, 4.4, woodMat, lx, 0.52, lz);
        solid(lx, lz, 24.0, 4.4, 0.66);
        for (const sz of [-2.05, 2.05]) {
          bx(22.4, 0.12, 0.14, metalMat, lx, 1.48, lz + sz, 0, false);
          for (let px = -10; px <= 10; px += 4) bx(0.16, 0.95, 0.16, metalMat, lx + px, 1.0, lz + sz, 0, false);
        }
        // Piedras decorativas en las esquinas de la laguna
        for (const [rx, rz, rs] of [[-8.8, -5.2, 1.1], [8.5, 5.0, 1.2], [-7.5, 5.1, 0.9], [7.8, -4.9, 1.0]]) {
          const rk = put(new THREE.DodecahedronGeometry(rs, 0), rockMat, lx + rx, 0.55, lz + rz, true);
          rk.rotation.set(rx, rz, 0.4);
        }
      });
      bench(lx - 6.5, lz - 9.2, false, true);
      bench(lx + 6.5, lz + 9.2, false, true);
      lamp(lx - 13.2, lz - 8.6);
      lamp(lx + 13.2, lz + 8.6);
    }

    // --- Detras de la Torre Aurora: paseo corto hasta el Lago Aurora (faroles fuera del borde)
    {
      bx(8.6, 0.06, 15, walkMat, 0, 0.03, -69, 0, false);
      for (const s2 of [-1, 1]) { bx(0.45, 0.14, 15, stepMat, s2 * 4.5, 0.07, -69, 0, false); lamp(s2 * 6.0, -66); lamp(s2 * 6.0, -74); }
    }

    // --- Ring de Practica 1v1 (conectado directamente a la Avenida Este por pasarela pavimentada)
    {
      const RX = 70, RZ = 30;
      bx(6.4, 0.06, 18.0, walkMat, RX, 0.028, 12.5, 0, false);   // conecta Av. Este (z=6) con el Ring (z=21)
      square(RX, RZ, 11.5);
      grp('Arco Ring 1v1', RX, 19.2, () => {
        for (const sx of [-3.4, 3.4]) {
          bx(0.7, 4.8, 0.7, metalMat, RX + sx, 2.4, 19.2);
          solid(RX + sx, 19.2, 0.85, 0.85, 5.0);
        }
        bx(7.8, 0.55, 0.8, trimMat, RX, 4.95, 19.2);
        textSign('ARENA 1v1', 3.8, 0.9, RX, 4.95, 18.76, Math.PI, '#1f2937', '#f4c844');
      });
      grp('Ring de practica', RX, RZ, () => {
      bx(12, 0.3, 12, stepMat, RX, 0.15, RZ); bx(11, 0.05, 11, new THREE.MeshStandardMaterial({ color: 0x2d5fa8, roughness: 0.6 }), RX, 0.32, RZ, 0, false);
      solid(RX, RZ, 12, 12, 0.3);
      const ropeR = new THREE.MeshStandardMaterial({ color: 0xd9534f, roughness: 0.5 }), ropeW = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.5 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        cylL(0.2, 0.2, 1.8, metalMat, RX + sx * 5.6, 1.2, RZ + sz * 5.6, 0, 0, 0, 10);
        put(new THREE.CylinderGeometry(0.26, 0.26, 0.2, 10), glowGold, RX + sx * 5.6, 2.15, RZ + sz * 5.6);
        solid(RX + sx * 5.6, RZ + sz * 5.6, 0.5, 0.5, 2.2);
      }
      [0.85, 1.3, 1.75].forEach((y, i) => {
        const m = i === 1 ? ropeW : ropeR;
        for (const s2 of [-1, 1]) { bx(11.2, 0.07, 0.07, m, RX, y, RZ + s2 * 5.6, 0, false); bx(0.07, 0.07, 11.2, m, RX + s2 * 5.6, y, RZ, 0, false); }
      });
      for (const s2 of [-1, 1]) {
        [[8.8, 0.4], [9.6, 0.8], [10.4, 1.2]].forEach(([gx, gh]) => { bx(0.8, gh, 10, stepMat, RX + s2 * gx, gh / 2, RZ); solid(RX + s2 * gx, RZ, 0.8, 10, gh); });
      }
      });
      lamp(RX - 12.6, RZ - 10.5); lamp(RX + 12.6, RZ + 10.5);
    }

    const instE = (geo, mat, list, sh = true) => {
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((it, i) => { E.set(it.rx || 0, it.ry || 0, it.rz || 0); Q.setFromEuler(E); P.set(it.x, it.y, it.z); S.set(it.sx, it.sy, it.sz); M4.compose(P, Q, S); im.setMatrixAt(i, M4); });
      im.instanceMatrix.needsUpdate = true; im.matrixAutoUpdate = false;
      if (typeof im.computeBoundingSphere === 'function') { im.computeBoundingSphere(); im.frustumCulled = true; } else { im.frustumCulled = false; }
      im.castShadow = sh; im.receiveShadow = true; auroraRoot.add(im); return im;
    };
    const imT2 = instE(new THREE.CylinderGeometry(0.42, 0.72, 1, 7), barkMat, trunkL);
    const imR2 = instE(new THREE.CylinderGeometry(0.68, 1.08, 1, 6), barkMat, rootL);
    const imL2 = instE(new THREE.BoxGeometry(1, 1, 1), leafMat, leafL);
    const imS2 = sakuraLeaf.length ? instE(new THREE.BoxGeometry(1, 1, 1), sakuraMat, sakuraLeaf) : null;
    for (const r of treeRecs) {
      const imLeaf = r.leaves === leafL ? imL2 : imS2; if (!imLeaf) continue;
      const parts = [{ im: imT2, idx: r.ti, b: trunkL[r.ti] }, { im: imR2, idx: r.ri, b: rootL[r.ri] }];
      for (let k = 0; k < 5; k++) parts.push({ im: imLeaf, idx: r.li + k, b: r.leaves[r.li + k] });
      regTree(r.x, r.z, parts, r.cols);
    }
    const plasticVC = applyShader(new THREE.MeshLambertMaterial({ color: 0xffffff }));

    // lomas verdes al pie de la muralla: suavizan el borde del mundo
    const hills = [];
    for (let i = 0; i < 28; i++) { const a = i / 28 * TAU + 0.07, r = R + 7 + (i % 3) * 2; hills.push({ x: Math.cos(a) * r, y: -1.0, z: Math.sin(a) * r, sx: 10 + (i % 4) * 2, sy: 5 + (i % 3), sz: 10 + (i % 5), c: new THREE.Color(i % 2 ? 0x52ad3c : 0x439634) }); }
    inst(new THREE.SphereGeometry(1, 14, 10), plasticVC, hills);

    // sin playa: el sur se rellena de cesped y un estanque con isla (solo en la partida; en el titulo sigue la playa)
    const gm = applyShader(grassMat.clone());
    if (gm.map) { gm.map = gm.map.clone(); gm.map.needsUpdate = true; gm.map.repeat.set(gm.map.repeat.x, gm.map.repeat.y * 72 / 186); }
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(244, 74), gm);
    fill.rotation.x = -Math.PI / 2; fill.position.set(0, -0.02, 98); fill.receiveShadow = true; fill.geometry.computeBoundingSphere(); fill.frustumCulled = true; auroraRoot.add(fill);
    // Red de caminos: paseo sur y calles este/oeste salen de la plaza y desembocan en el camino perimetral (nada choca con la muralla)
    const blvd = (w, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), mat); m.position.set(x, y, z); m.receiveShadow = true; m.geometry.computeBoundingSphere(); m.frustumCulled = true; auroraRoot.add(m); };
    buildRoads();   // avenida sur, este, oeste y bulevar perimetral
    // Faroles siempre fuera de las aceras (±8.4) para no estorbar la calle ni las veredas
    for (let z = 68; z <= 92; z += 12) for (const sx of [-1, 1]) lamp(sx * 8.4, z);
    for (const sx of [-1, 1]) {   // este y oeste: x 62..96
      for (let x = 68; x <= 92; x += 12) for (const sz of [-1, 1]) lamp(sx * x, sz * 8.4);
    }
    arch(0, 84, true);
    // jardineras redondas en el parque sur (a ambos lados del paseo)
    for (const sx of [-1, 1]) for (let z = 72; z <= 92; z += 10) {
      const x = sx * 19;
      put(new THREE.CylinderGeometry(1.9, 2.1, 0.9, 24), plasticLight, x, 0.45, z, true);
      for (const [ox, oz, r, ry] of [[0, 0, 1.6, 0.3], [0.8, 0.5, 1.1, 0.9], [-0.7, -0.5, 1.15, -0.5]]) { const m = put(new THREE.BoxGeometry(r, r * 0.82, r), bushMat, x + ox, 0.9 + r * 0.4, z + oz, true); m.rotation.y = ry; }
      solid(x, z, 3.4, 3.4, 1.0);
    }
    if (window.CF_PERF && window.CF_PERF.fusionarEstaticos) {
      window.CF_PERF.fusionarEstaticos(auroraRoot, EDIT_MODE);
    }
    auroraRoot.children.forEach(ch => {
      if (ch.isMesh && !(ch.userData && ch.userData.noMerge)) { ch.updateMatrix(); ch.matrixAutoUpdate = false; }
    });
  }

  function buildChampionMonument(mx, mz) {
    const n0 = D.colLen ? D.colLen() : 0;
    solid(mx, mz, 9.6, 9.6, 0.32);
    solid(mx, mz, 7.2, 7.2, 0.6);
    solid(mx, mz, 4.8, 4.8, 0.92);
    solid(mx, mz, 2.2, 2.2, 2.75);

    const grp = new THREE.Group();
    grp.position.set(mx, 0, mz);
    const mGold = new THREE.MeshStandardMaterial({ color: 0xf4c844, roughness: 0.32, metalness: 0.65 });
    const mGlow = new THREE.MeshBasicMaterial({ color: 0x6ce8ff });

    const addPart = (geo, mat, y, x = 0, z = 0, shadow = true) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = shadow;
      m.receiveShadow = true;
      grp.add(m);
      return m;
    };
    addPart(new THREE.BoxGeometry(9.6, 0.32, 9.6), stepDarkMat, 0.16, 0, 0, false);
    addPart(new THREE.BoxGeometry(7.2, 0.28, 7.2), stepMat, 0.46, 0, 0, false);
    addPart(new THREE.BoxGeometry(4.8, 0.32, 4.8), stepDarkMat, 0.76, 0, 0, false);
    addPart(new THREE.BoxGeometry(2.2, 1.7, 2.2), trimMat, 1.75);
    addPart(new THREE.BoxGeometry(2.5, 0.18, 2.5), mGold, 2.68);

    const yTop = 2.75;
    addPart(new THREE.BoxGeometry(0.42, 2.8, 0.14), mGold, yTop + 1.65);
    addPart(new THREE.BoxGeometry(0.28, 0.45, 0.12), mGold, yTop + 3.2);
    addPart(new THREE.BoxGeometry(1.45, 0.24, 0.32), metalMat, yTop + 0.55);
    addPart(new THREE.BoxGeometry(0.2, 0.6, 0.2), metalMat, yTop + 0.25);
    addPart(new THREE.OctahedronGeometry(0.26, 0), mGlow, yTop + 0.58, 0, 0, false);

    for (const sg of [-1, 1]) {
      addPart(new THREE.CylinderGeometry(0.06, 0.08, 3.8, 8), metalMat, yTop + 1.2, sg * 2.4, 0);
      const flMat = new THREE.MeshStandardMaterial({ color: sg < 0 ? 0x2d7df6 : 0xe8414f, roughness: 0.8 });
      addPart(new THREE.BoxGeometry(0.06, 1.15, 1.7), flMat, yTop + 2.45, sg * 2.4, 0.85);
    }

    (EDIT_MODE ? scene : auroraRoot).add(grp);
    if (EDIT_MODE) addPropCull(grp, mx, 2.6, mz, 6.2, 1.4, true);

    const plaqueTex = makeDecalTex(256, 64, g => {
      g.fillStyle = '#242b35';
      g.fillRect(0, 0, 256, 64);
      g.strokeStyle = '#d6b45a';
      g.lineWidth = 4;
      g.strokeRect(4, 4, 248, 56);
      g.fillStyle = '#f5f0e1';
      g.font = 'bold 26px sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('CAMPEONES', 128, 33);
    });
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 0.52),
      new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.7, metalness: 0.1 })
    );
    plaque.position.set(0, 1.85, 1.13);
    grp.add(plaque);   // el cartel va dentro del grupo para moverse con el monumento
    if (window.CF_PERF && window.CF_PERF.fusionarEstaticos) window.CF_PERF.fusionarEstaticos(grp);
    grp.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; });
    regObj('o:monumento@' + mx.toFixed(1) + ',' + mz.toFixed(1), 'Monumento de campeones', grp, mx, mz, D.colSince ? D.colSince(n0) : []);
  }

  // ===== 4. Muros Perimetrales de Wall Combo y Monolitos con acabado Roblox PBR =====
  function drawArenaWallGeometry(b) {
    const { x, z, w, d, h, pillar } = b;
    mkBox(w, h, d, wallMat, x, h * 0.5, z, true);
    mkBox(w + 0.32, 0.36, d + 0.32, trimMat, x, h + 0.18, z, true);
    mkBox(w + 0.24, 0.34, d + 0.24, trimMat, x, 0.17, z, true);

    if (pillar) {
      mkBox(1.5, 0.52, 1.5, metalMat, x, h + 0.56, z, true);
      for (const sx of [-0.58, 0.58]) {
        for (const sz of [-0.58, 0.58]) {
          mkBox(0.16, 0.92, 0.16, metalMat, x + sx, h + 1.15, z + sz, true);
        }
      }
      mkBox(0.88, 0.95, 0.88, pillarGlowMat, x, h + 1.18, z, false);
      mkBox(1.58, 0.24, 1.58, trimMat, x, h + 1.68, z, true);
    } else {
      const alongX = w >= d;
      const halfSpan = (alongX ? w : d) * 0.5 - 0.7;
      for (const sg of [-1, 1]) {
        const px = alongX ? x + sg * halfSpan : x;
        const pz = alongX ? z : z + sg * halfSpan;
        mkBox(alongX ? 1.4 : d + 0.28, h + 0.18, alongX ? d + 0.28 : 1.4, trimMat, px, h * 0.5, pz, true);
      }
    }
  }

  // ===== 5. Árboles TSB (troncos ahusados + raíces + cubos rotados), Arbustos y Rocas PBR en 1 lote por tipo =====
  const NATURE_BUCKETS = new Map();
  function getNatureBucket(tag) {
    if (!NATURE_BUCKETS.has(tag)) {
      NATURE_BUCKETS.set(tag, { trunks: [], roots: [], leaves: [], bushes: [], rocks: [], recs: [] });
    }
    return NATURE_BUCKETS.get(tag);
  }

  // Zonas reservadas: los caminos nuevos. Arboles, arbustos, rocas, ruinas y troncos no se plantan encima (pad = radio del objeto)
  function onRoad(x, z, pad = 0) {
    const r = Math.hypot(x, z);
    if (r > 95.2 - pad && r < 102.3 + pad) return true;                                   // camino perimetral
    if (Math.abs(x) < 6.6 + pad && z > 60 - pad && z < 102 + pad) return true;            // paseo sur
    if (Math.abs(z) < 6.6 + pad && Math.abs(x) > 61 - pad && Math.abs(x) < 98 + pad) return true;   // calles este y oeste
    if (z > 61.5 - pad && z < 72 + pad && Math.abs(x) < 96 + pad) return true;            // calle transversal sur
    if (Math.abs(Math.abs(x) - 110) < 7.8 + pad && Math.abs(z) < 7.8 + pad) return true;  // Puerta Sakura (oeste) y Puerta de la Selva (este)
    if (Math.hypot(x + 56, z + 56) < 12.5 + pad) return true;                               // Cancha Wall-Combo (NO)
    if (Math.hypot(x - 58, z + 58) < 11.5 + pad) return true;                               // Pergola del Parque (NE)
    if (Math.abs(Math.abs(x) - 36) < 8.5 + pad && Math.abs(z + 36) < 8.5 + pad) return true;// Plazoletas Fuente y Monumento
    if (Math.abs(x + 42) < 13.5 + pad && Math.abs(z - 46) < 9.5 + pad) return true;         // Laguna del Parque Sur y Puente
    if (Math.abs(z - 46) < 3.8 + pad && x > -42 - pad && x < -4 + pad) return true;         // Pasarela Laguna -> Av. Sur
    if (Math.abs(x + 42) < 3.8 + pad && z > 4 - pad && z < 46 + pad) return true;           // Pasarela Laguna -> Av. Oeste
    if (Math.abs(x) < 4.9 + pad && z < -61 && z > -77 - pad) return true;                   // paseo detras de la Torre (hasta el Lago Aurora)
    if (Math.abs(x - 70) < 12.8 + pad && Math.abs(z - 30) < 12.2 + pad) return true;        // Ring de Practica 1v1 y gradas
    if (Math.abs(x - 70) < 4.4 + pad && z > 4 - pad && z < 22 + pad) return true;           // Pasarela Av. Este -> Ring 1v1
    return false;
  }

  function queueTsbTree(x, z, seed = 0, withDetails = true) {
    if (onRoad(x, z, 2.6)) return;
    const betaSt = getBetaState();
    const isPub = betaSt.beta < 0;
    const tag = isPub ? 'pub:' + betaSt.pubOwn : (betaSt.beta > 0 ? 'beta:' + betaSt.map : 'main');
    const bucket = getNatureBucket(tag);

    const hRnd = k => {
      const s = Math.sin(x * 12.9898 + z * 78.233 + seed * 37.7 + k * 19.3) * 43758.5453;
      return s - Math.floor(s);
    };

    const sc = 0.88 + hRnd(1) * 0.36;
    const trunkH = (4.6 + hRnd(2) * 1.4) * sc;
    const yaw0 = hRnd(3) * TAU;

    // Colisión sólida del tronco
    const n0 = D.colLen ? D.colLen() : 0;
    solid(x, z, 0.72 * sc, 0.72 * sc, trunkH + 0.2);
    if (tag === 'main' && D.colSince) bucket.recs.push({ x, z, ti: bucket.trunks.length, ri: bucket.roots.length, li: bucket.leaves.length, nl: 5, cols: D.colSince(n0) });

    bucket.trunks.push({ x, y: trunkH * 0.5, z, sx: sc, sy: trunkH, sz: sc, rx: 0, ry: yaw0, rz: 0 });
    bucket.roots.push({ x, y: 0.5 * sc, z, sx: sc, sy: sc, sz: sc, rx: 0, ry: yaw0 * 0.7, rz: 0 });

    // 5 clusters de copa en cubos rotados (exacto estilo TSB de arena_pruebas.js)
    const blobs = [
      [0, trunkH + 0.95 * sc, 0, 3.4, 2.9, 3.3, 0.12, 0.4, 0.08],
      [-1.25 * sc, trunkH + 0.25 * sc, 0.85 * sc, 2.75, 2.35, 2.65, 0.22, 0.9, -0.18],
      [1.35 * sc, trunkH + 0.4 * sc, 0.6 * sc, 2.65, 2.4, 2.55, -0.18, -0.6, 0.22],
      [0.1 * sc, trunkH + 0.3 * sc, -1.35 * sc, 2.8, 2.4, 2.55, 0.25, 1.1, 0.14],
      [0.35 * sc, trunkH + 1.95 * sc, 0.18 * sc, 2.35, 2.05, 2.25, -0.15, 0.7, 0.16]
    ];
    const c = Math.cos(yaw0), s = Math.sin(yaw0);
    for (const [bx, by, bz, bw, bh, bd, rx, ry, rz] of blobs) {
      bucket.leaves.push({
        x: x + bx * c - bz * s,
        y: by,
        z: z + bx * s + bz * c,
        sx: bw * sc, sy: bh * sc, sz: bd * sc,
        rx, ry: yaw0 + ry, rz
      });
    }

    if (withDetails && hRnd(5) < 0.72) {
      queueBush(
        x + (hRnd(6) - 0.5) * 3.8,
        z + (hRnd(7) > 0.5 ? 2.2 : -2.2),
        0.85 + hRnd(8) * 0.35,
        tag,
        hRnd(9)
      );
    }
  }

  function queueBush(x, z, sc = 1.0, forcedTag = null, seed = 0) {
    if (onRoad(x, z, 1.3 * sc)) return;
    let tag = forcedTag;
    if (!tag) {
      const betaSt = getBetaState();
      tag = betaSt.beta < 0 ? 'pub:' + betaSt.pubOwn : (betaSt.beta > 0 ? 'beta:' + betaSt.map : 'main');
    }
    const bucket = getNatureBucket(tag);
    for (let i = 0; i < 3; i++) {
      const s0 = Math.sin(x * 19.1 + z * 43.7 + seed * 11 + i * 7.3) * 43758.5;
      const r0 = s0 - Math.floor(s0);
      const sz = (1.5 + r0 * 0.8) * sc;
      bucket.bushes.push({
        x: x + (i - 1) * 0.85 * sc,
        y: sz * 0.34,
        z: z + (r0 - 0.5) * 0.7 * sc,
        sx: sz, sy: sz * 0.82, sz: sz,
        rx: (r0 - 0.5) * 0.4,
        ry: r0 * Math.PI,
        rz: (r0 - 0.5) * 0.4
      });
    }
    solid(x, z, 2.4 * sc, 1.6 * sc, 0.95 * sc);
  }

  function queueRock(x, z, sx, sy, sz, ry, withCol = true) {
    if (onRoad(x, z, Math.max(sx, sz) * 0.8)) return;
    const betaSt = getBetaState();
    const tag = betaSt.beta < 0 ? 'pub:' + betaSt.pubOwn : (betaSt.beta > 0 ? 'beta:' + betaSt.map : 'main');
    const bucket = getNatureBucket(tag);
    bucket.rocks.push({ x, y: Math.max(0.15, sy * 0.32), z, sx, sy, sz, rx: 0.14, ry, rz: 0.1 });
    if (withCol) solid(x, z, sx * 1.45, sz * 1.45, sy * 1.15);
  }

  function finalizeTsbTrees() {
    const trunkGeo = new THREE.CylinderGeometry(0.42, 0.72, 1, 7);
    const rootGeo = new THREE.CylinderGeometry(0.68, 1.08, 1, 6);
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const rockGeo = new THREE.DodecahedronGeometry(1.0, 0);

    const m4 = new THREE.Matrix4();
    const pos = new V3(), sc = new V3(), quat = new THREE.Quaternion(), eul = new THREE.Euler();

    const buildInst = (items, geo, mat, mapTag, pubOwn, castSh = true) => {
      if (!items.length) return;
      const im = new THREE.InstancedMesh(geo, mat, items.length);
      items.forEach((it, i) => {
        eul.set(it.rx || 0, it.ry || 0, it.rz || 0);
        quat.setFromEuler(eul);
        m4.compose(pos.set(it.x, it.y, it.z), quat, sc.set(it.sx, it.sy, it.sz));
        im.setMatrixAt(i, m4);
      });
      im.instanceMatrix.needsUpdate = true;
      im.castShadow = castSh;
      im.receiveShadow = true;
      im.matrixAutoUpdate = false;
      im.frustumCulled = false;
      scene.add(im);

      if (pubOwn) {
        im.userData.betaN = items.length;
        im.userData.own = pubOwn;
        im.userData.map = mapTag || 'A';
        pushPubMesh(im);
      }
      return im;
    };

    for (const [tag, b] of NATURE_BUCKETS) {
      const pubOwn = tag.startsWith('pub:') ? tag.slice(4) : null;
      const imT = buildInst(b.trunks, trunkGeo, barkMat, 'A', pubOwn, true);
      const imR = buildInst(b.roots, rootGeo, barkMat, 'A', pubOwn, false);
      const imL = buildInst(b.leaves, boxGeo, leafMat, 'A', pubOwn, true);
      if (tag === 'main' && imT && imR && imL) for (const r of b.recs) {
        const parts = [{ im: imT, idx: r.ti, b: b.trunks[r.ti] }, { im: imR, idx: r.ri, b: b.roots[r.ri] }];
        for (let k = 0; k < r.nl; k++) parts.push({ im: imL, idx: r.li + k, b: b.leaves[r.li + k] });
        regTree(r.x, r.z, parts, r.cols);
      }
      buildInst(b.bushes, boxGeo, bushMat, 'A', pubOwn, false);
      buildInst(b.rocks, rockGeo, rockMat, 'A', pubOwn, false);
    }
  }

  // ===== 6. Fondo del Bosque: Ruinas/Rocas + Acantilados Roblox + Rascacielos Arquitectónicos =====
  function buildOuterArenaRing(betaStartFn, betaEndFn) {
    // a) Detalles tácticos y naturales en la zona del bosque (rocas, arbustos y pilares en ruinas)
    const ruinsAndRocks = [
      [-64, -56, 2.3, 1.35, 1.8, 0.3], [64, -56, 2.4, 1.45, 1.9, 1.1],
      [-74, -34, 2.5, 1.5, 2.0, 0.8], [74, -34, 2.2, 1.3, 1.7, 2.0],
      [-76, 46, 2.7, 1.6, 2.1, 1.4], [76, 46, 2.5, 1.4, 1.9, 0.5],
      [-58, -76, 2.8, 1.7, 2.2, 2.4], [58, -76, 2.6, 1.6, 2.0, 0.9],
      [-92, -62, 3.1, 2.1, 2.4, 1.7], [92, -62, 2.9, 1.9, 2.3, 0.4],
      [-34, -44, 1.7, 0.85, 1.3, 0.3], [36, 44, 1.8, 0.9, 1.4, 1.2],
      [-45, 32, 1.6, 0.8, 1.4, 2.2], [46, -28, 1.7, 0.85, 1.3, 0.7]
    ];
    for (const [rx, rz, sx, sy, sz, ry] of ruinsAndRocks) {
      queueRock(rx, rz, sx, sy, sz, ry, true);
    }

    // Pilares, ruinas y troncos caídos de concreto/madera en claros del bosque
    for (const [px, pz, w, d, h] of [
      [-68, -68, 3.2, 3.2, 5.2], [68, -68, 3.2, 3.2, 5.2],
      [-70, 38, 2.8, 2.8, 4.4], [70, 38, 2.8, 2.8, 4.4],
      [-40, -82, 8.5, 2.0, 3.8], [40, -82, 8.5, 2.0, 3.8],
      [-86, -12, 3.0, 3.0, 4.6], [86, -12, 3.0, 3.0, 4.6]
    ]) {
      if (onRoad(px, pz, Math.max(w, d) * 0.6 + 0.5)) continue;
      mkBox(w, h, d, wallMat, px, h * 0.5, pz, true);
      mkBox(w + 0.3, 0.32, d + 0.3, trimMat, px, h + 0.16, pz, true);
      mkBox(w + 0.2, 0.28, d + 0.2, trimMat, px, 0.14, pz, true);
      solid(px, pz, w, d, h + 0.2);
    }

    // Troncos caídos orgánicos y pequeños grupos de arbustos en zonas del bosque
    for (const [lx, lz, ry] of [
      [-58, -48, 0.4], [58, -48, -0.5], [-60, 26, 1.1], [60, 26, -0.9],
      [-84, -46, 0.7], [84, -46, -0.6], [-78, 52, 0.2], [78, 52, -0.3]
    ]) {
      if (onRoad(lx, lz, 3.6)) continue;
      const logMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.74, 6.2, 8), barkMat);
      logMesh.position.set(lx, 0.62, lz);
      logMesh.rotation.set(Math.PI * 0.5, 0, ry);
      logMesh.castShadow = true; logMesh.receiveShadow = true;
      logMesh.matrixAutoUpdate = false; logMesh.updateMatrix();
      staticPlazaRoot.add(logMesh);
      {
        const lc = Math.abs(Math.sin(ry)), ls = Math.abs(Math.cos(ry));
        solid(lx, lz, 1.5 + 5.6 * lc, 1.5 + 5.6 * ls, 1.25);
      }
      queueBush(lx + Math.cos(ry) * 1.4, lz + Math.sin(ry) * 1.4, 0.95, null, lx);
    }

    // b) Acantilados rocosos escalonados estilo SmoothTerrain + Rascacielos (vista pública / mapa A)
    betaStartFn();

    const cliffRocks = [], cliffCaps = [];
    const SEG = 60;
    const rOuter = ARENA + 5.5;
    for (let i = 0; i < SEG; i++) {
      const a = (i / SEG) * TAU;
      const x = Math.cos(a) * rOuter, z = Math.sin(a) * rOuter;
      if (z > 62) continue;
      // Dejar un hueco suave detrás del claro del Lago Aurora
      if (Math.abs(x) < 16 && z < -85) continue;

      const ch = 14 + (i % 3) * 3.8 + (i % 5 === 0 ? 4.2 : 0);
      const cw = 15.5, cd = 11.5;
      const ry = Math.atan2(-x, -z);
      cliffRocks.push({ x, y: ch * 0.5 - 0.6, z, sx: cw, sy: ch, sz: cd, ry });
      cliffCaps.push({ x, y: ch - 0.45, z, sx: cw + 0.8, sy: 1.35, sz: cd + 0.8, ry });

      // Contra-fuerte inferior escalonado hacia adentro
      const nx = x * 0.92, nz = z * 0.92;
      const sh = ch * 0.52;
      cliffRocks.push({ x: nx, y: sh * 0.5 - 0.5, z: nz, sx: cw * 0.62, sy: sh, sz: cd * 0.62, ry });
      cliffCaps.push({ x: nx, y: sh - 0.35, z: nz, sx: cw * 0.62 + 0.6, sy: 1.0, sz: cd * 0.62 + 0.6, ry });

      if (i % 2 === 0) {
        queueBush(nx, nz, 1.3, 'pub:A', i);
      }
    }

    const pushRingPub = (items, mat, onAdd = null, castSh = true) => {
      if (!items.length) return;
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, items.length);
      const m4 = new THREE.Matrix4(), pos = new V3(), sc = new V3(), q = new THREE.Quaternion(), eul = new THREE.Euler();
      items.forEach((it, idx) => {
        eul.set(0, it.ry || 0, 0); q.setFromEuler(eul);
        m4.compose(pos.set(it.x, it.y, it.z), q, sc.set(it.sx, it.sy, it.sz));
        im.setMatrixAt(idx, m4);
        if (onAdd) onAdd(im, idx, it);
      });
      im.instanceMatrix.needsUpdate = true;
      im.castShadow = castSh; im.receiveShadow = true; im.matrixAutoUpdate = false;
      if (typeof im.computeBoundingSphere === 'function') { im.computeBoundingSphere(); im.frustumCulled = true; } else { im.frustumCulled = false; }
      im.userData.betaN = items.length;
      im.userData.own = 'A';
      im.userData.map = 'A';
      scene.add(im);
      pushPubMesh(im);
    };
    pushRingPub(cliffRocks, rockMat, null, false);
    pushRingPub(cliffCaps, grassMat, null, false);

    // c) Rascacielos Roblox instanciados de fondo (misma arquitectura que arena_pruebas.js + animación del título)
    const skyline = [
      [-64, -138, 24, 62, 22, 0], [-28, -142, 26, 86, 24, 1], [6, -145, 28, 96, 24, 0], [42, -140, 25, 78, 22, 2], [78, -132, 24, 58, 22, 1],
      [-128, -86, 24, 68, 24, 2], [-136, -42, 26, 84, 26, 1], [-138, 6, 26, 72, 26, 0], [-132, 46, 24, 60, 24, 1],
      [128, -84, 24, 66, 24, 1], [136, -36, 26, 88, 26, 0], [138, 12, 26, 74, 26, 2], [132, 48, 24, 62, 24, 1],
      [-48, -168, 30, 112, 28, 1], [24, -170, 32, 118, 28, 2], [86, -158, 26, 92, 26, 0], [-88, -152, 26, 90, 24, 2]
    ];
    const bldgBuckets = [[], [], []], roofItems = [];
    for (let i = 0; i < skyline.length; i++) {
      const [bx, bz, bw, bh, bd, mi] = skyline[i];
      const tower = { x: bx, z: bz, w: bw, d: bd, h: bh, parts: [] };
      CITY.skyline.push(tower);
      bldgBuckets[mi % bldgBuckets.length].push({ x: bx, y: bh * 0.5 - 0.6, z: bz, sx: bw, sy: bh, sz: bd, tower });
      roofItems.push({ x: bx, y: bh - 0.1, z: bz, sx: bw + 0.8, sy: 1.4, sz: bd + 0.8, tower });
      roofItems.push({ x: bx + (rng() - 0.5) * 3, y: bh + 1.8, z: bz + (rng() - 0.5) * 3, sx: bw * 0.42, sy: 4.2, sz: bd * 0.42, tower });
    }
    bldgBuckets.forEach((items, bi) => pushRingPub(items, bldgMats[bi], (im, idx, it) => it.tower.parts.push({ mesh: im, index: idx }), false));
    pushRingPub(roofItems, roofTrimMat, (im, idx, it) => it.tower.parts.push({ mesh: im, index: idx }), false);

    if (window.CF_PERF && window.CF_PERF.fusionarEstaticos) {
      window.CF_PERF.fusionarEstaticos(staticPlazaRoot, false);
    }
    betaEndFn();
  }

  return {
    grassMat,
    plazaMat,
    bench,
    buildPlazaAndParks,
    drawArenaWallGeometry,
    queueTsbTree,
    queueBush,
    queueRock,
    finalizeTsbTrees,
    buildOuterArenaRing
  };
};

