// Rediseño estilo Roblox Battlegrounds de Ciudad Aurora (misma línea PBR, losas, árboles TSB,
// rocas, acantilados y rascacielos de arena_pruebas.js, manteniendo Torre Aurora, costa y Abismo).
// Se carga como módulo-fábrica desde js/game.js: CF_MUNDO.crearCiudadBattlegrounds(D)
window.CF_MUNDO = window.CF_MUNDO || {};

window.CF_MUNDO.crearCiudadBattlegrounds = function crearCiudadBattlegrounds(D) {
  'use strict';
  const {
    scene, V3, TAU, CITY, addPropCull, cityAnimeMaterial,
    box, flat, solid, sign, ARENA,
    getBetaState, pushPubMesh, BASE_LIMPIA = false
  } = D;
  // BASE_LIMPIA (se pasa desde game.js): true = el mapa se arma solo con suelo, plaza y caminos; los edificios, zonas y adornos
  // siguen en este archivo pero no se crean (se sacaron para replantear el mapa). Ponerlo en false los devuelve.
  // PLAZA_URBANA: fase 1 del barrio urbano estilo Roblox AAA (plaza de losas arquitectónicas, veredas de piedra irregular Voronoi,
  // red conectada de calles de 4 carriles con intersecciones limpias, cebras enmarcadas, tapas/rejillas y mobiliario vial).
  const PLAZA_URBANA = true;
  const MOBILIARIO_CALLE_URBANO = true;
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
  // ---- estilo urbano Roblox AAA (fase 1: losas arquitectónicas, piedra irregular Voronoi, asfalto 4 carriles, tapas y rejillas) ----
  const rngU = rngOf(77123);
  function losaUrbana(rep) {   // 4x4 losas de 2.5 m por cada 10 m, bisel sutil, juntas oscuras definidas y grano fino de concreto
    return makeCanvasTex(512, 512, (g, w, h) => {
      const n = 4, t = w / n;
      g.fillStyle = '#484d54'; g.fillRect(0, 0, w, h);
      for (let ty = 0; ty < n; ty++) for (let tx = 0; tx < n; tx++) {
        const v = 144 + ((rngU() * 14) | 0);
        g.fillStyle = 'rgb(' + v + ',' + (v + 3) + ',' + (v + 8) + ')';
        g.fillRect(tx * t + 2, ty * t + 2, t - 4, t - 4);
        // Variación suave de concreto prefabricado
        for (let k = 0; k < 3; k++) {
          const x = tx * t + rngU() * t, y = ty * t + rngU() * t, r = 14 + rngU() * 32;
          const gr = g.createRadialGradient(x, y, 1, x, y, r);
          gr.addColorStop(0, rngU() < 0.55 ? 'rgba(38,42,48,0.11)' : 'rgba(236,240,246,0.10)');
          gr.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = gr; g.fillRect(tx * t + 2, ty * t + 2, t - 4, t - 4);
        }
        // Bisel 3D sutil (luz arriba/izq, sombra abajo/der)
        g.fillStyle = 'rgba(245,248,252,0.22)';
        g.fillRect(tx * t + 3, ty * t + 3, t - 6, 2);
        g.fillRect(tx * t + 3, ty * t + 3, 2, t - 6);
        g.fillStyle = 'rgba(32,35,40,0.22)';
        g.fillRect(tx * t + 3, (ty + 1) * t - 5, t - 6, 2);
        g.fillRect((tx + 1) * t - 5, ty * t + 3, 2, t - 6);
        if (rngU() < 0.16) {
          g.strokeStyle = 'rgba(46,50,56,0.42)'; g.lineWidth = 1.1; g.beginPath();
          let x = tx * t + 18 + rngU() * (t - 36), y = ty * t + 8; g.moveTo(x, y);
          for (let q = 0; q < 4; q++) { x += (rngU() - 0.5) * 14; y += t * 0.2; g.lineTo(x, y); }
          g.stroke();
        }
      }
      for (let i = 0; i < 5500; i++) {
        g.fillStyle = rngU() < 0.5 ? 'rgba(28,30,34,0.10)' : 'rgba(235,239,244,0.08)';
        g.fillRect(rngU() * w, rngU() * h, 1 + rngU() * 1.8, 1 + rngU() * 1.8);
      }
    }, rep, rep, true);
  }
  const adoquinTex = makeCanvasTex(256, 256, (g, w, h) => {   // piedra irregular poligonal (Voronoi periódico sin costuras, estilo Roblox AAA)
    const NC = 34, pts = [], pal = [[142, 131, 119], [128, 118, 108], [153, 142, 129], [118, 109, 99], [160, 149, 137], [135, 125, 114]];
    for (let i = 0; i < NC; i++) pts.push({ x: rngU(), y: rngU(), c: pal[(rngU() * pal.length) | 0], sh: (rngU() - 0.5) * 12 });
    const img = g.createImageData(w, h), d = img.data;
    for (let py = 0; py < h; py++) {
      const fy = py / h;
      for (let px = 0; px < w; px++) {
        const fx = px / w;
        let d1 = 9, d2 = 9, bi = 0, sdx = 0, sdy = 0;
        for (let i = 0; i < NC; i++) {
          let dx = fx - pts[i].x, dy = fy - pts[i].y;
          if (dx > 0.5) dx -= 1; else if (dx < -0.5) dx += 1;
          if (dy > 0.5) dy -= 1; else if (dy < -0.5) dy += 1;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < d1) { d2 = d1; d1 = dist; bi = i; sdx = dx; sdy = dy; }
          else if (dist < d2) { d2 = dist; }
        }
        const edge = d2 - d1;
        const gr = (((px * 73856093) ^ (py * 19349663)) & 15) - 7;
        let r, gg, b;
        if (edge < 0.013) {   // junta de mortero claro
          r = 174 + gr; gg = 167 + gr; b = 158 + gr;
        } else if (edge < 0.020) {   // bisel oscuro de la piedra junto al mortero
          r = 86 + gr; gg = 80 + gr; b = 74 + gr;
        } else {
          const p = pts[bi], bev = (-sdx - sdy) * 95;
          r = p.c[0] + p.sh + bev + gr;
          gg = p.c[1] + p.sh + bev + gr;
          b = p.c[2] + p.sh + bev + gr;
        }
        const k = (py * w + px) * 4;
        d[k] = r < 0 ? 0 : r > 255 ? 255 : r;
        d[k + 1] = gg < 0 ? 0 : gg > 255 ? 255 : gg;
        d[k + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
        d[k + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  }, 1, 1, true);
  const asfaltoTex = makeCanvasTex(512, 512, (g, w, h) => {   // asfalto urbano oscuro con grano mineral fino, huellas suaves y sellado de alquitrán
    g.fillStyle = '#343840'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 24; i++) {
      const x = rngU() * w, y = rngU() * h, rw = 34 + rngU() * 110, rh = 24 + rngU() * 85, v = 46 + ((rngU() * 14) | 0);
      g.fillStyle = 'rgba(' + v + ',' + (v + 3) + ',' + (v + 8) + ',0.30)'; g.fillRect(x, y, rw, rh);
    }
    for (let i = 0; i < 8; i++) {
      const x = rngU() * w, y = rngU() * h, r = 14 + rngU() * 28, gr = g.createRadialGradient(x, y, 1, x, y, r);
      gr.addColorStop(0, 'rgba(18,20,24,0.42)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 11000; i++) {
      g.fillStyle = rngU() < 0.56 ? 'rgba(16,18,22,0.28)' : 'rgba(156,162,172,0.16)';
      g.fillRect(rngU() * w, rngU() * h, 1 + rngU() * 1.5, 1 + rngU() * 1.5);
    }
    g.strokeStyle = 'rgba(16,18,22,0.62)'; g.lineWidth = 1.4;
    for (let k = 0; k < 4; k++) { g.beginPath(); let x = rngU() * w, y = rngU() * h; g.moveTo(x, y); for (let q = 0; q < 6; q++) { x += (rngU() - 0.5) * 48; y += (rngU() - 0.3) * 38; g.lineTo(x, y); } g.stroke(); }
  }, 1, 1, true);
  const curbJointTex = makeCanvasTex(256, 64, (g, w, h) => {   // bordillo de concreto con bisel y juntas de dilatación cada 2 m
    g.fillStyle = '#a2a7af'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(245,248,252,0.28)'; g.fillRect(0, 0, w, 9);
    g.fillStyle = 'rgba(42,46,52,0.28)'; g.fillRect(0, h - 10, w, 10);
    for (let i = 0; i < 900; i++) { g.fillStyle = rngU() < 0.5 ? 'rgba(30,34,40,0.12)' : 'rgba(240,244,248,0.10)'; g.fillRect(rngU() * w, rngU() * h, 1.5, 1.5); }
    g.fillStyle = 'rgba(42,46,52,0.65)'; g.fillRect(0, 0, 4, h); g.fillRect(128, 0, 3, h);
  }, 1, 1, true);
  const manholeDecalTex = makeDecalTex(256, 256, g => {   // tapa de alcantarilla de hierro fundido detallada (estilo Roblox screenshot 1)
    g.clearRect(0, 0, 256, 256);
    g.translate(128, 128);
    g.fillStyle = 'rgba(24,26,30,0.45)'; g.beginPath(); g.arc(0, 0, 120, 0, TAU); g.fill();
    g.fillStyle = '#5c616a'; g.beginPath(); g.arc(0, 0, 112, 0, TAU); g.fill();
    g.strokeStyle = '#8b919b'; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 104, 0, TAU); g.stroke();
    g.fillStyle = '#454950'; g.beginPath(); g.arc(0, 0, 96, 0, TAU); g.fill();
    g.strokeStyle = '#757b85'; g.lineWidth = 4;
    for (const r of [30, 58, 84]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU;
      g.beginPath(); g.moveTo(Math.cos(a) * 30, Math.sin(a) * 30); g.lineTo(Math.cos(a) * 94, Math.sin(a) * 94); g.stroke();
    }
    g.fillStyle = '#686e78'; g.beginPath(); g.arc(0, 0, 22, 0, TAU); g.fill();
    g.fillStyle = '#1e2024'; g.fillRect(-84, -5, 14, 10); g.fillRect(70, -5, 14, 10);
  });
  const drainGrateTex = makeDecalTex(128, 256, g => {   // rejilla metálica de desagüe pluvial junto al bordillo
    g.fillStyle = '#22252b'; g.fillRect(6, 6, 116, 244);
    g.strokeStyle = '#6d737d'; g.lineWidth = 10; g.strokeRect(10, 10, 108, 236);
    g.fillStyle = '#5c626c';
    for (let y = 26; y <= 226; y += 22) g.fillRect(16, y, 96, 9);
    g.fillRect(59, 14, 10, 228);
  });
  const plazaUrbMat = applyShader(new THREE.MeshLambertMaterial({ map: losaUrbana(1) }));
  const adoquinMat = applyShader(new THREE.MeshLambertMaterial({ map: adoquinTex }));
  const asfaltoUrbMat = applyShader(new THREE.MeshLambertMaterial({ map: asfaltoTex }));
  const curbUrbMat = applyShader(new THREE.MeshLambertMaterial({ map: curbJointTex }));
  const curbDarkMat = applyShader(new THREE.MeshLambertMaterial({ color: 0x565c66 }));
  const lineaAmarillaMat = applyShader(new THREE.MeshLambertMaterial({ color: 0xd4aa2a, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  const lineaBlancaMat = applyShader(new THREE.MeshLambertMaterial({ color: 0xe6eaf0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  const cebraMat = applyShader(new THREE.MeshLambertMaterial({ color: 0xedf1f7, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  const alcantarillaMat = applyShader(new THREE.MeshLambertMaterial({ color: 0x24272c }));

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

  // Carga mínima de .obj (+ .mtl): una geometría por material, con normales suaves. Devuelve [{ name, geo, mat: { kd, ke } }]
  const OBJ_CACHE = {};
  function cargarObj(url) {
    return OBJ_CACHE[url] || (OBJ_CACHE[url] = fetch(url).then(r => { if (!r.ok) throw new Error(url); return r.text(); }).then(async txt => {
      const base = url.replace(/[^/]*$/, ''), mm = /^mtllib\s+(.+)$/m.exec(txt), mats = {};
      if (mm) {
        try {
          const mt = await (await fetch(base + mm[1].trim())).text(); let cur = null;
          for (const l of mt.split('\n')) {
            const t = l.trim().split(/\s+/);
            if (t[0] === 'newmtl') cur = mats[t[1]] = { kd: [0.5, 0.5, 0.5], ke: 0, d: 1 };
            else if (cur && t[0] === 'Kd') cur.kd = t.slice(1, 4).map(Number);
            else if (cur && t[0] === 'Ke') cur.ke = Math.max(...t.slice(1, 4).map(Number));
            else if (cur && t[0] === 'd') cur.d = Number(t[1]);
          }
        } catch (e) { }
      }
      const V = [], N = [], out = {}; let cm = '';
      for (const l of txt.split('\n')) {
        const t = l.trim().split(/\s+/);
        if (t[0] === 'v') V.push([+t[1], +t[2], +t[3]]);
        else if (t[0] === 'vn') N.push([+t[1], +t[2], +t[3]]);
        else if (t[0] === 'usemtl') cm = t[1];
        else if (t[0] === 'f') {
          const ix = t.slice(1).map(q => { const p = q.split('/'); return [parseInt(p[0]) - 1, p[2] ? parseInt(p[2]) - 1 : -1]; });
          const o = out[cm] || (out[cm] = { pos: [], nor: [] });
          for (let i = 1; i < ix.length - 1; i++) for (const k of [0, i, i + 1]) { const [vi, ni] = ix[k]; o.pos.push(...V[vi]); if (ni >= 0 && N[ni]) o.nor.push(...N[ni]); }
        }
      }
      return Object.keys(out).map(k => {
        const o = out[k], g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3));
        if (o.nor.length === o.pos.length) g.setAttribute('normal', new THREE.Float32BufferAttribute(o.nor, 3)); else g.computeVertexNormals();
        g.computeBoundingSphere();
        return { name: k, geo: g, mat: mats[k] || { kd: [0.5, 0.5, 0.5], ke: 0 } };
      });
    }));
  }

  // Modelos .obj de modelos/mapa/obj/*_gameready: materiales y relleno de un grupo (la versión de cajas queda como respaldo mientras baja o si falla)
  const matsDe = (parts, glowMap) => parts.map(q => {
    const col = new THREE.Color(q.mat.kd[0], q.mat.kd[1], q.mat.kd[2]);
    if (q.name === 'm_8fb8d0' || (q.mat.d != null && q.mat.d < 0.95)) return applyShader(new THREE.MeshLambertMaterial({ color: col, transparent: true, opacity: q.mat.d < 0.95 ? q.mat.d : 0.34, depthWrite: false }));
    if (q.mat.ke > 0.3 && q.name === 'glow_fff1c4') {   // luz de farola/poste/parada: pálida de día, encendida de noche (el clima le sube el emissive)
      const lm = new THREE.MeshLambertMaterial({ color: col, emissive: 0x000000 }); CITY.lampMaterials.push(lm); lm.emissive.set(0xffd095).multiplyScalar(CITY.lampEmK || 0); return lm;
    }
    if (q.mat.ke > 0.3) return (glowMap && glowMap[q.name]) || new THREE.MeshBasicMaterial({ color: col });
    return applyShader(new THREE.MeshLambertMaterial({ color: col }));
  });
  const poblar = (g, parts, mats, conservar) => {
    for (const o of g.children.slice()) if (!(conservar && conservar(o))) { g.remove(o); if (o.geometry) o.geometry.dispose(); }
    parts.forEach((q, i) => {
      const isGlass = q.name === 'm_8fb8d0' || (q.mat.d != null && q.mat.d < 0.95);
      const m = new THREE.Mesh(q.geo, mats[i]); m.castShadow = q.mat.ke <= 0.3 && !isGlass; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); g.add(m);
    });
    g.updateMatrixWorld(true);
  };
  const MODELO_DIR = 'modelos/mapa/obj/';
  // Reemplaza piezas armadas con cajas por instancias del modelo: items = [{ x, y, z, ry, viejo: [meshes de respaldo] }]
  function reemplazar(archivo, items, ajustar) {
    for (const it of items) for (const o of it.viejo || []) if (o && o.userData) o.userData.noMerge = true;
    cargarObj(MODELO_DIR + archivo).then(parts => {
      const mats = matsDe(parts);
      for (const it of items) {
        for (const o of it.viejo || []) { if (o.parent) o.parent.remove(o); if (o.geometry) o.geometry.dispose(); }
        const g = new THREE.Group(); g.position.set(it.x, it.y || 0, it.z); g.rotation.y = it.ry || 0; g.updateMatrix(); g.matrixAutoUpdate = false;
        staticPlazaRoot.add(g); poblar(g, parts, mats); if (ajustar) ajustar(g, it);
      }
    }).catch(() => { });
  }

  let _haloTex = null;
  function haloTex() {
    if (_haloTex) return _haloTex;
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(.25, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = q; g.fillRect(0, 0, 64, 64); _haloTex = new THREE.CanvasTexture(c); return _haloTex;
  }
  // plano horizontal con la textura repetida cada `m` metros (las cajas repiten la imagen igual en todo su largo)
  function flatTiled(w, d, x, y, z, mat, m) {
    const geo = new THREE.PlaneGeometry(w, d), uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / m, uv.getY(i) * d / m);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, y, z); mesh.receiveShadow = true;
    mesh.updateMatrix(); mesh.matrixAutoUpdate = false;
    staticPlazaRoot.add(mesh);
    return mesh;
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
    if (BASE_LIMPIA) return;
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

  // ===== 3. Plaza Urbana AAA y Red Completa de Calles de 4 Carriles estilo Roblox Battlegrounds =====
  const urbanTrafficSignals = [];
  function buildPlazaUrbana() {
    CITY.urbanStreets = true;
    CITY.plazaHalf = 26.5;

    // 1) Plaza Central de Combate (53x53 m): losas grises arquitectónicas de 2.5 m (10 m por bloque de 4x4) + marco de granito oscuro
    flatTiled(53.0, 53.0, 0, 0.045, 0, plazaUrbMat, 10);
    for (const s of [-1, 1]) {
      mkBox(53.76, 0.09, 0.38, curbDarkMat, 0, 0.048, s * 26.69, false);
      mkBox(0.38, 0.09, 53.0, curbDarkMat, s * 26.69, 0.048, 0, false);
    }

    // Helper: bordillo 3D con textura de juntas repetida cada 4 m
    const curbBar = (w, d, x, z, ry = 0) => {
      const alongX = w >= d, L = Math.max(w, d);
      const geo = new THREE.BoxGeometry(w, 0.14, d), uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (L / 4), uv.getY(i));
      const m = new THREE.Mesh(geo, curbUrbMat);
      m.position.set(x, 0.085, z); m.rotation.y = ry; m.receiveShadow = true;
      m.updateMatrix(); m.matrixAutoUpdate = false; staticPlazaRoot.add(m);
      return alongX;
    };

    // Helper: boca de tormenta empotrada en el bordillo + rejilla metálica en la cuneta
    const bocas = [];
    const stormDrain = (x, z, nx, nz) => {
      const n0 = staticPlazaRoot.children.length;
      const alongX = Math.abs(nz) > 0.5;
      mkBox(alongX ? 1.55 : 0.52, 0.17, alongX ? 0.52 : 1.55, curbDarkMat, x, 0.095, z, false);
      mkBox(alongX ? 1.25 : 0.16, 0.09, alongX ? 0.16 : 1.25, alcantarillaMat, x + nx * 0.22, 0.07, z + nz * 0.22, false);
      const grDecal = addDecal(drainGrateTex, x + nx * 0.62, 0.068, z + nz * 0.62, 0.68, 1.45, alongX ? Math.PI * 0.5 : 0);
      bocas.push({ x, z, y: 0.045, ry: Math.atan2(nx, nz), viejo: staticPlazaRoot.children.slice(n0).concat([grDecal]) });
    };

    // Helper: paso de cebra continental enmarcado estilo Roblox (2 líneas blancas de frenado + 11 barras anchas, bien visibles encima del asfalto)
    const crosswalk = (cx, cz, alongXRoad, roadW = 14.0) => {
      const span = roadW - 0.9, depth = 3.2;
      for (const s of [-1, 1]) {
        if (alongXRoad) mkBox(0.20, 0.032, span, cebraMat, cx + s * (depth * 0.5), 0.082, cz, false);
        else mkBox(span, 0.032, 0.20, cebraMat, cx, 0.082, cz + s * (depth * 0.5), false);
      }
      for (let o = -5.5; o <= 5.51; o += 1.1) {
        if (alongXRoad) mkBox(2.4, 0.034, 0.60, cebraMat, cx, 0.084, cz + o, false);
        else mkBox(0.60, 0.034, 2.4, cebraMat, cx + o, 0.084, cz, false);
      }
    };

    // 2) Vereda interior de piedra irregular Voronoi rodeando la Plaza (26.5 .. 33.0 -> 6.5 m de ancho)
    flatTiled(66.0, 6.5, 0, 0.075, -29.75, adoquinMat, 4);
    flatTiled(66.0, 6.5, 0, 0.075, 29.75, adoquinMat, 4);
    flatTiled(6.5, 53.0, -29.75, 0.075, 0, adoquinMat, 4);
    flatTiled(6.5, 53.0, 29.75, 0.075, 0, adoquinMat, 4);
    curbBar(66.4, 0.44, 0, -33.0); curbBar(66.4, 0.44, 0, 33.0);
    curbBar(0.44, 66.4, -33.0, 0); curbBar(0.44, 66.4, 33.0, 0);

    // 3) Cajas planas de asfalto en TODAS las intersecciones (esquinas y cruces 4-vías, cero distorsión UV!)
    const interBoxes = [
      // Anillo interior de la plaza (centro ±40, ancho 14 -> 33..47)
      [-40, -40, 14, 14], [40, -40, 14, 14], [-40, 40, 14, 14], [40, 40, 14, 14],
      [0, -40, 14, 14], [0, 40, 14, 14], [-40, 0, 14, 14], [40, 0, 14, 14]
    ];
    for (const [ix, iz, iw, id] of interBoxes) flatTiled(iw + 0.12, id + 0.12, ix, 0.059, iz, asfaltoUrbMat, 8);

    // Si no hay editor de caminos activo, construimos los tramos rectos aquí también
    if (!(D.roadItem && getBetaState().beta === 0)) {
      const defs = ROAD_DEFAULTS();
      for (const id in defs) for (const m of roadMeshes(defs[id].pts, defs[id])) staticPlazaRoot.add(m);
    }

    // 4) Veredas exteriores de piedra Voronoi + bordillos siguiendo EXACTAMENTE las 7 caras de cada manzana en L (cero cruces por plaza o pasto!)
    const SW = 3.6;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      // Cara 1: borde exterior N/S de la Calle de la Plaza (|x| = 7..50.6, z = ±47..±50.6 -> ancho 43.6, centro ±28.8)
      flatTiled(43.6, SW, sx * 28.8, 0.075, sz * (47.0 + SW * 0.5), adoquinMat, 4);
      curbBar(40.4, 0.44, sx * 27.0, sz * 47.0);
      // Cara 2: borde exterior E/O de la Calle de la Plaza (x = ±47..±50.6, |z| = 7..47 -> largo 40.0, centro ±27.0)
      flatTiled(SW, 40.0, sx * (47.0 + SW * 0.5), 0.075, sz * 27.0, adoquinMat, 4);
      curbBar(0.44, 40.4, sx * 47.0, sz * 27.0);
      // Cara 3: borde de Avenida Norte/Sur (x = ±7..±10.6, |z| = 50.6..79.0 -> largo 28.4, centro ±64.8)
      flatTiled(SW, 29.8, sx * (7.0 + SW * 0.5), 0.075, sz * 65.5, adoquinMat, 4);
      curbBar(0.44, 33.6, sx * 7.0, sz * 63.6);
      // Cara 4: borde de Avenida Este/Oeste (|x| = 50.6..79.0, z = ±7..±10.6 -> ancho 28.4, centro ±64.8)
      flatTiled(29.8, SW, sx * 65.5, 0.075, sz * (7.0 + SW * 0.5), adoquinMat, 4);
      curbBar(33.6, 0.44, sx * 63.6, sz * 7.0);
      flatTiled(SW, 24.5, sx * (7.0 + SW * 0.5), 0.075, sz * 105.25, adoquinMat, 4);
      curbBar(0.44, 24.5, sx * 7.0, sz * 105.25);
      flatTiled(24.5, SW, sx * 105.25, 0.075, sz * (7.0 + SW * 0.5), adoquinMat, 4);
      curbBar(24.5, 0.44, sx * 105.25, sz * 7.0);
    }

    // 4b) Veredas y bordillos CURVOS del bulevar circular (siguen el mismo arco que el asfalto)
    {
      const ribbon = (lp, a, b, y, mat, uvs) => {
        const m = new THREE.Mesh(ribbonGeo(lp, false, a, b, y, uvs), mat);
        m.receiveShadow = true; m.geometry.computeBoundingSphere(); m.updateMatrix(); m.matrixAutoUpdate = false; staticPlazaRoot.add(m);
      };
      // positivo = hacia adentro (hacia la plaza). Cada tira arranca donde termina la vereda de la avenida (x = 7)
      for (const [rc, half, y, mat, uvs] of [[RING_R - 8.8, 1.8, 0.075, adoquinMat, 4], [RING_R + 8.8, 1.8, 0.075, adoquinMat, 4], [RING_R - 7.2, 0.22, 0.12, curbUrbMat, 4], [RING_R + 7.2, 0.22, 0.12, curbUrbMat, 4]]) {
        const d = Math.asin(7 / rc);
        for (const [q0, q1] of RING_QUADS) ribbon(ringArc(rc, q0 + d, q1 - d, 26), -half, half, y, mat, uvs);
      }
    }

    // 5) Pasos de Cebra Continentales Enmarcados en TODAS las intersecciones
    for (const s of [-1, 1]) {
      // Anillo de la Plaza (8 cruces sobre el anillo + 4 cruces sobre las entradas de avenida)
      for (const c of [-30.6, -9.4, 9.4, 30.6]) {
        crosswalk(c, s * 40, true);
        crosswalk(s * 40, c, false);
      }
      crosswalk(0, s * 49.4, false);
      crosswalk(s * 49.4, 0, true);
      // Cruces en el Bulevar Exterior (±86)
      crosswalk(0, s * 76.6, false);
      crosswalk(s * 76.6, 0, true);
      for (const c of [-9.4, 9.4]) {   // sobre el arco, justo al lado de cada avenida
        const z = Math.sqrt(RING_R * RING_R - c * c);
        crosswalk(c, s * z, true);
        crosswalk(s * z, c, false);
      }
    }

    // 6) Tapas de alcantarilla detalladas de hierro fundido y bocas de tormenta con rejilla
    const manholes = [
      [-20, -36.5], [20, -43.5], [36.5, -20], [43.5, 20], [20, 36.5], [-20, 43.5], [-36.5, 20], [-43.5, -20],
      [-3.5, -62], [3.5, -104], [3.5, 62], [-3.5, 104], [62, -3.5], [104, 3.5], [-62, 3.5], [-104, -3.5]
    ];
    for (const a of [0.55, 2.1, 3.7, 5.25]) for (const [r, da] of [[84.5, 0], [91.5, 0.5]]) manholes.push([+(Math.cos(a + da) * r).toFixed(1), +(Math.sin(a + da) * r).toFixed(1)]);
    const tapas = [];
    for (const [mx, mz] of manholes) {
      const mDec = addDecal(manholeDecalTex, mx, 0.068, mz, 1.25, 1.25, (mx + mz) * 0.37);
      tapas.push({ x: mx, z: mz, y: 0.035, ry: (mx + mz) * 0.37, viejo: [mDec] });
    }
    reemplazar('tapa_alcantarilla_gameready.obj', tapas);

    const drains = [
      [-19, -33.1, 0, -1], [19, -33.1, 0, -1], [-19, 33.1, 0, 1], [19, 33.1, 0, 1],
      [-33.1, -19, -1, 0], [-33.1, 19, -1, 0], [33.1, -19, 1, 0], [33.1, 19, 1, 0],
      [-7.1, -63, 1, 0], [7.1, -63, -1, 0], [-7.1, 63, 1, 0], [7.1, 63, -1, 0],
      [-63, -7.1, 0, 1], [-63, 7.1, 0, -1], [63, -7.1, 0, 1], [63, 7.1, 0, -1]
    ];
    for (const [dx, dz, nx, nz] of drains) stormDrain(dx, dz, nx, nz);
    reemplazar('boca_tormenta_gameready.obj', bocas);

    if (MOBILIARIO_CALLE_URBANO) buildUrbanStreetInfrastructure();
  }

  // ===== 3a-bis. Infraestructura Vial estilo Roblox AAA (Semáforos, Postes con Cables, Paradas de Bus, Bolardos y Viaducto/Túneles) =====
  function buildUrbanStreetInfrastructure() {
    const steelMat = applyShader(new THREE.MeshLambertMaterial({ color: 0x7b838e }));
    const darkSteelMat = applyShader(new THREE.MeshLambertMaterial({ color: 0x262b33 }));
    const sigYellowMat = applyShader(new THREE.MeshLambertMaterial({ color: 0xd99b26 }));
    const poleWoodMat = applyShader(new THREE.MeshLambertMaterial({ color: 0x4b3d33 }));
    const transfMat = applyShader(new THREE.MeshLambertMaterial({ color: 0x9aa2ad }));
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x15181d });
    const bollardMat = applyShader(new THREE.MeshLambertMaterial({ color: 0xd8ab2e }));
    const shelterGlassMat = applyShader(new THREE.MeshLambertMaterial({ color: 0x8fb8d0, transparent: true, opacity: 0.34 }));
    const lampWarmMat = new THREE.MeshBasicMaterial({ color: 0xfff1c4 });

    const addM = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, sh = false) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      if (rx || ry || rz) m.rotation.set(rx, ry, rz);
      m.castShadow = sh; m.receiveShadow = true;
      m.updateMatrix(); m.matrixAutoUpdate = false;
      staticPlazaRoot.add(m);
      return m;
    };

    const makeBladeSign = (txt, w = 2.1, h = 0.42, bg = '#155e3b') => {
      const tex = makeDecalTex(256, 64, g => {
        g.fillStyle = bg; g.fillRect(0, 0, 256, 64);
        g.strokeStyle = '#e6f4ea'; g.lineWidth = 5; g.strokeRect(4, 4, 248, 56);
        g.fillStyle = '#ffffff'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(txt, 128, 34);
      });
      return new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.07), applyShader(new THREE.MeshLambertMaterial({ map: tex })));
    };


    // 1) Semáforos urbanos de brazo cantiléver + letreros verdes de calles en las esquinas exteriores de las intersecciones
    const semaforos = [];
    cargarObj(MODELO_DIR + 'cartel_calle_gameready.obj').then(parts => {
      const base = matsDe(parts);
      const placa = (txt) => new THREE.MeshLambertMaterial({ map: makeDecalTex(256, 64, g => { g.fillStyle = '#155e3b'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#ffffff'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, 34); }) });
      const cartel = (txt, px, py, pz, ry, sc) => {
        const c = new THREE.Group(); c.position.set(px, py, pz); c.rotation.y = ry; c.scale.setScalar(sc); c.userData.cartel = true; c.updateMatrix(); c.matrixAutoUpdate = false;
        parts.forEach((q, i) => { const m = new THREE.Mesh(q.geo, q.name === 'm_155e3b' ? placa(txt) : base[i]); m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); c.add(m); });
        return c;
      };
      for (const { g, streetA, streetB } of semaforos) {
        for (const o of g.children.slice()) if (o.userData.cartel) g.remove(o);
        g.add(cartel(streetA, 1.25, 6.15, 0.14, 0, 1)); g.add(cartel(streetB, 0, 4.4, 0.24, Math.PI * 0.5, 0.88));
        g.updateMatrixWorld(true);
      }
    }).catch(() => { });
    cargarObj(MODELO_DIR + 'semaforo_gameready.obj').then(parts => {
      for (const { g, sig } of semaforos) {
        sig.rMat = new THREE.MeshBasicMaterial({ color: 0x3a1115 }); sig.yMat = new THREE.MeshBasicMaterial({ color: 0x3a2e10 }); sig.gMat = new THREE.MeshBasicMaterial({ color: 0x103a1e });
        poblar(g, parts, matsDe(parts, { glow_ff3344: sig.rMat, glow_ffcb38: sig.yMat, glow_34f576: sig.gMat }), o => o.userData.cartel);
        g.updateMatrixWorld(true); sig.halos = [];
        for (const [mt, col] of [[sig.rMat, 0xff3344], [sig.yMat, 0xffcb38], [sig.gMat, 0x34f576]]) {
          const lista = [];   // un halo por cada lámpara (cabezales del brazo y el peatonal)
          g.traverse(o => {
            if (!(o.isMesh && o.material === mt)) return;
            // la geometría junta todas las lámparas del mismo color: se separan agrupando vértices cercanos (< 0.6 m)
            const pa = o.geometry.attributes.position, cl = [];
            for (let i = 0; i < pa.count; i++) {
              const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i); let h = null;
              for (const q of cl) if (Math.abs(q.cx - x) < .6 && Math.abs(q.cy - y) < .6 && Math.abs(q.cz - z) < .6) { h = q; break; }
              if (!h) { h = { cx: x, cy: y, cz: z, mn: [x, y, z], mx: [x, y, z], sx: 0, sy: 0, sz: 0, n: 0 }; cl.push(h); }
              h.sx += x; h.sy += y; h.sz += z; h.n++; h.mn = [Math.min(h.mn[0], x), Math.min(h.mn[1], y), Math.min(h.mn[2], z)]; h.mx = [Math.max(h.mx[0], x), Math.max(h.mx[1], y), Math.max(h.mx[2], z)];
            }
            for (const h of cl) lista.push({ wp: o.localToWorld(new THREE.Vector3(h.sx / h.n, h.sy / h.n, h.sz / h.n)), sz: Math.max(h.mx[0] - h.mn[0], h.mx[1] - h.mn[1], h.mx[2] - h.mn[2]) });
          });
          const grp = [];
          for (const { wp, sz } of lista) {
            const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: col, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
            sp.position.copy(g.worldToLocal(wp)); sp.position.z += .12; const k = Math.min(1.5, Math.max(.6, sz * 6)); sp.scale.set(k, k, 1); g.add(sp); grp.push(sp);
          }
          sig.halos.push(grp);
        }
      }
    }).catch(() => { });
    const addCantileverSignal = (x, z, ry, streetA, streetB, axis) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z); g.rotation.y = ry;
      const putG = (geo, mat, px, py, pz, sh = false) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.castShadow = sh; m.receiveShadow = true; g.add(m); return m; };
      putG(new THREE.CylinderGeometry(0.24, 0.30, 0.45, 8), darkSteelMat, 0, 0.22, 0);
      putG(new THREE.CylinderGeometry(0.11, 0.16, 6.4, 8), steelMat, 0, 3.3, 0, true);
      // Brazo horizontal hacia los carriles
      putG(new THREE.BoxGeometry(5.6, 0.15, 0.15), steelMat, 2.75, 6.1, 0, true);
      const brace = putG(new THREE.BoxGeometry(2.2, 0.08, 0.08), steelMat, 1.0, 5.45, 0);
      brace.rotation.z = 0.52;
      // 2 cabezales de semáforo colgados del brazo + 1 peatonal en el poste
      const rMat = new THREE.MeshBasicMaterial({ color: 0x3a1115 });
      const yMat = new THREE.MeshBasicMaterial({ color: 0x3a2e10 });
      const gMat = new THREE.MeshBasicMaterial({ color: 0x103a1e });
      rMat.userData = { noMerge: true };
      for (const armX of [2.4, 4.9]) {
        putG(new THREE.BoxGeometry(0.46, 1.28, 0.34), sigYellowMat, armX, 5.55, 0);
        putG(new THREE.BoxGeometry(0.52, 1.34, 0.06), darkSteelMat, armX, 5.55, -0.15);
        const lr = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.08), rMat); lr.position.set(armX, 5.92, 0.17); lr.userData.noMerge = true; g.add(lr);
        const ly = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.08), yMat); ly.position.set(armX, 5.55, 0.17); ly.userData.noMerge = true; g.add(ly);
        const lg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.08), gMat); lg.position.set(armX, 5.18, 0.17); lg.userData.noMerge = true; g.add(lg);
      }
      const sig = { rMat, yMat, gMat, axis }; urbanTrafficSignals.push(sig); semaforos.push({ g, sig, streetA, streetB });
      // Caja peatonal y placas verdes con nombres de calles
      putG(new THREE.BoxGeometry(0.32, 0.52, 0.28), darkSteelMat, 0.22, 2.75, 0);
      const sA = makeBladeSign(streetA, 2.05, 0.38); sA.position.set(1.25, 6.32, 0.12); sA.userData.cartel = true; g.add(sA);
      const sB = makeBladeSign(streetB, 1.85, 0.36); sB.position.set(0, 4.55, 0.22); sB.rotation.y = Math.PI * 0.5; sB.userData.cartel = true; g.add(sB);
      g.updateMatrixWorld(true);
      g.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; });
      auroraRoot.add(g);
      solid(x, z, 0.55, 0.55, 6.5);
    };

    // 4 cruces principales Avenida <-> Calle de la Plaza + 4 cruces Avenida <-> Bulevar
    addCantileverSignal(-8.4, -48.4, 0, 'CALLE PLAZA N', 'AV. NORTE', 0);
    addCantileverSignal(8.4, 48.4, Math.PI, 'CALLE PLAZA S', 'AV. SUR', 0);
    addCantileverSignal(48.4, -8.4, -Math.PI * 0.5, 'CALLE PLAZA E', 'AV. ESTE', 1);
    addCantileverSignal(-48.4, 8.4, Math.PI * 0.5, 'CALLE PLAZA O', 'AV. OESTE', 1);

    addCantileverSignal(8.4, -77.6, Math.PI, 'BLVD. NORTE', 'AV. NORTE', 0);
    addCantileverSignal(-8.4, 77.6, 0, 'BLVD. SUR', 'AV. SUR', 0);
    addCantileverSignal(77.6, 8.4, Math.PI * 0.5, 'BLVD. ESTE', 'AV. ESTE', 1);
    addCantileverSignal(-77.6, -8.4, -Math.PI * 0.5, 'BLVD. OESTE', 'AV. OESTE', 1);

    // 2) Postes eléctricos urbanos con transformadores gemelos y cables colgantes en catenaria (estilo Roblox screenshot 1 y 6)
    const postes = [];
    const addUtilityPole = (x, z, ry, withTransf = false) => {
      const n0 = staticPlazaRoot.children.length;
      addM(new THREE.CylinderGeometry(0.15, 0.23, 9.2, 8), poleWoodMat, x, 4.6, z, 0, 0, 0, true);
      addM(new THREE.CylinderGeometry(0.25, 0.27, 1.3, 8), steelMat, x, 0.65, z);
      const c = Math.cos(ry), sn = Math.sin(ry);
      // Crucetas superiores de madera + aisladores cerámicos
      for (const cy of [8.15, 8.85]) {
        addM(new THREE.BoxGeometry(2.4, 0.14, 0.16), poleWoodMat, x, cy, z, 0, ry, 0);
        for (const ox of [-1.0, 0, 1.0]) {
          addM(new THREE.CylinderGeometry(0.06, 0.07, 0.22, 6), curbUrbMat, x + ox * c, cy + 0.16, z - ox * sn);
        }
      }
      if (withTransf) {
        for (const side of [-0.42, 0.42]) {
          addM(new THREE.CylinderGeometry(0.32, 0.32, 1.15, 10), transfMat, x + side * c - 0.36 * sn, 6.75, z - side * sn - 0.36 * c, 0, 0, 0, true);
          addM(new THREE.CylinderGeometry(0.35, 0.35, 0.10, 10), darkSteelMat, x + side * c - 0.36 * sn, 7.35, z - side * sn - 0.36 * c);
        }
      }
      // Brazo de luminaria vial en el mismo poste
      addM(new THREE.BoxGeometry(0.10, 0.10, 1.9), steelMat, x + 0.9 * sn, 6.1, z + 0.9 * c, -0.18, ry, 0);
      addM(new THREE.BoxGeometry(0.42, 0.14, 0.68), darkSteelMat, x + 1.75 * sn, 6.26, z + 1.75 * c, 0, ry, 0);
      addM(new THREE.BoxGeometry(0.32, 0.08, 0.52), lampWarmMat, x + 1.75 * sn, 6.19, z + 1.75 * c, 0, ry, 0);
      CITY.lamps.push({ x: x + 1.75 * sn, z: z + 1.75 * c });
      solid(x, z, 0.55, 0.55, 9.2);
      const vPoste = staticPlazaRoot.children.slice(n0);
      for (const o of vPoste) o.userData.noMerge = true;
      postes.push({ x, z, ry, viejo: vPoste });
    };
    cargarObj(MODELO_DIR + 'poste_electrico_gameready.obj').then(parts => {
      const mats = matsDe(parts);
      for (const { x, z, ry, viejo } of postes) {
        for (const o of viejo) { staticPlazaRoot.remove(o); if (o.geometry) o.geometry.dispose(); }
        const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.updateMatrix(); g.matrixAutoUpdate = false; staticPlazaRoot.add(g);
        poblar(g, parts, mats);
      }
    }).catch(() => { });

    const addOverheadSpan = (p0, p1, ry0, sag = 0.72) => {
      const c = Math.cos(ry0), sn = Math.sin(ry0);
      for (const [ox, hy] of [[-0.95, 8.95], [0, 8.95], [0.95, 8.25]]) {
        const ax = p0[0] + ox * c, az = p0[1] - ox * sn;
        const bx = p1[0] + ox * c, bz = p1[1] - ox * sn;
        const SEGS = 6;
        for (let i = 0; i < SEGS; i++) {
          const t0 = i / SEGS, t1 = (i + 1) / SEGS;
          const x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0, y0 = hy - Math.sin(t0 * Math.PI) * sag;
          const x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1, y1 = hy - Math.sin(t1 * Math.PI) * sag;
          const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dy, dz);
          const m = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.038, L + 0.02), wireMat);
          m.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
          m.lookAt(x1, y1, z1);
          m.updateMatrix(); m.matrixAutoUpdate = false;
          staticPlazaRoot.add(m);
        }
      }
    };

    // Hileras de postes eléctricos por las veredas exteriores (separados de las paradas de autobús en ±25.5)
    const RZ = x => +Math.sqrt(99.8 * 99.8 - x * x).toFixed(1);   // fuera de la vereda del bulevar circular
    const poleLines = [
      { pts: [[-39, -48.6], [-15, -48.6], [15, -48.6], [39, -48.6]], ry: 0, skipMid: true },
      { pts: [[-39, 48.6], [-15, 48.6], [15, 48.6], [39, 48.6]], ry: Math.PI, skipMid: true },
      { pts: [[-48.6, -39], [-48.6, -15], [-48.6, 15], [-48.6, 39]], ry: Math.PI * 0.5, skipMid: true },
      { pts: [[48.6, -39], [48.6, -15], [48.6, 15], [48.6, 39]], ry: -Math.PI * 0.5, skipMid: true },
      { pts: [[-52, -RZ(52)], [-32, -RZ(32)], [-14, -RZ(14)]], ry: 0, skipMid: false },
      { pts: [[14, -RZ(14)], [32, -RZ(32)], [52, -RZ(52)]], ry: 0, skipMid: false },
      { pts: [[-52, RZ(52)], [-32, RZ(32)], [-14, RZ(14)]], ry: Math.PI, skipMid: false },
      { pts: [[14, RZ(14)], [32, RZ(32)], [52, RZ(52)]], ry: Math.PI, skipMid: false }
    ];
    for (const ln of poleLines) {
      ln.pts.forEach((p, idx) => addUtilityPole(p[0], p[1], ln.ry, idx % 2 === 1));
      for (let i = 0; i < ln.pts.length - 1; i++) {
        if (ln.skipMid && i === 1) continue;   // no cruzar cables bajos frente a la avenida principal si estorba semáforos, o cruzar limpio
        addOverheadSpan(ln.pts[i], ln.pts[i + 1], ln.ry, 0.58);
      }
    }

    // Farolas viales modernas a lo largo de las 4 avenidas y bulevar este/oeste
    // La farola se carga del modelo modelos/mapa/obj/farola_gameready.obj; mientras baja (o si falla) se ve la versión armada con cajas y cilindros
    const lampGroups = [];
    const addStreetLamp = (x, z, ry) => {
      const c = Math.cos(ry), sn = Math.sin(ry);
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
      const put = (geo, mat, px, py, pz, rx = 0, sh = false) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); if (rx) m.rotation.x = rx; m.castShadow = sh; m.receiveShadow = true; g.add(m); };
      put(new THREE.CylinderGeometry(0.18, 0.24, 0.4, 8), darkSteelMat, 0, 0.2, 0);
      put(new THREE.CylinderGeometry(0.09, 0.13, 6.2, 8), steelMat, 0, 3.2, 0, 0, true);
      put(new THREE.BoxGeometry(0.09, 0.09, 1.8), steelMat, 0, 6.25, 0.85, -0.2);
      put(new THREE.BoxGeometry(0.38, 0.12, 0.62), darkSteelMat, 0, 6.42, 1.65);
      put(new THREE.BoxGeometry(0.28, 0.07, 0.48), lampWarmMat, 0, 6.36, 1.65);
      g.userData.noMerge = true; g.updateMatrix(); g.matrixAutoUpdate = false; staticPlazaRoot.add(g); lampGroups.push(g);
      CITY.lamps.push({ x: x + 1.65 * sn, z: z + 1.65 * c });
      solid(x, z, 0.48, 0.48, 6.4);
    };
    cargarObj(MODELO_DIR + 'farola_gameready.obj').then(parts => {
      const mats = matsDe(parts);
      for (const g of lampGroups) poblar(g, parts, mats);
    }).catch(() => { });
    for (const s of [-1, 1]) {
      for (const d of [58, 70, 99, 111]) {
        addStreetLamp(s * 8.4, -d, s > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
        addStreetLamp(s * 8.4, d, s > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
        addStreetLamp(d, s * 8.4, s > 0 ? Math.PI : 0);
        addStreetLamp(-d, s * 8.4, s > 0 ? Math.PI : 0);
      }
      for (const z of [-48, -24, 24, 48]) {
        addStreetLamp(s * Math.sqrt(99.8 * 99.8 - z * z), z, s > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
      }
    }

    // 3) 4 Paradas de Autobús urbanas de acero oscuro y vidrio (estilo Roblox screenshot 1 y 6)
    const posterTex = makeDecalTex(128, 192, g => {
      const gr = g.createLinearGradient(0, 0, 0, 192);
      gr.addColorStop(0, '#1e293b'); gr.addColorStop(1, '#0f172a');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 192);
      g.fillStyle = '#38bdf8'; g.fillRect(10, 12, 108, 28);
      g.fillStyle = '#ffffff'; g.font = 'bold 18px sans-serif'; g.textAlign = 'center'; g.fillText('METRO BUS', 64, 32);
      g.fillStyle = '#f43f5e'; g.fillRect(14, 52, 100, 74);
      g.fillStyle = '#fde047'; g.font = '900 22px sans-serif'; g.fillText('AURORA', 64, 86);
      g.fillStyle = '#ffffff'; g.font = 'bold 15px sans-serif'; g.fillText('LINE 04', 64, 110);
      g.fillStyle = '#94a3b8'; g.fillRect(14, 138, 100, 10); g.fillRect(14, 156, 72, 10);
    });
    const posterMat = applyShader(new THREE.MeshLambertMaterial({ map: posterTex, emissiveMap: posterTex, emissive: 0xffffff, emissiveIntensity: 0.55 }));
    const busSignTex = makeDecalTex(64, 96, g => {
      g.fillStyle = '#1d6fa5'; g.fillRect(0, 0, 64, 96);
      g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.strokeRect(4, 4, 56, 88);
      g.fillStyle = '#ffffff'; g.fillRect(14, 18, 36, 26);
      g.fillStyle = '#1d6fa5'; g.fillRect(18, 22, 28, 12);
      g.fillStyle = '#ffffff'; g.font = 'bold 16px sans-serif'; g.textAlign = 'center'; g.fillText('BUS', 32, 72);
    });
    const busSignMat = applyShader(new THREE.MeshLambertMaterial({ map: busSignTex }));

    const paradas = [];
    cargarObj(MODELO_DIR + 'parada_bus_gameready.obj').then(parts => {
      const mats = matsDe(parts);
      for (const g of paradas) poblar(g, parts, mats);
    }).catch(() => { });
    const addBusShelter = (x, z, ry) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
      const p = (geo, mat, px, py, pz, rx = 0, sh = true) => {
        const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); if (rx) m.rotation.x = rx;
        m.castShadow = sh; m.receiveShadow = true; g.add(m); return m;
      };
      // 4 postes + techo inclinado oscuro
      for (const sx of [-2.1, 2.1]) for (const sz of [-0.75, 0.75]) p(new THREE.BoxGeometry(0.12, 2.65, 0.12), darkSteelMat, sx, 1.32, sz);
      p(new THREE.BoxGeometry(4.65, 0.16, 1.95), darkSteelMat, 0, 2.72, 0.05, 0.08);
      // Paneles de vidrio traseros y lateral + caja publicitaria iluminada en el otro lateral
      p(new THREE.BoxGeometry(4.05, 2.15, 0.05), shelterGlassMat, 0, 1.38, -0.75, 0, false);
      p(new THREE.BoxGeometry(0.05, 2.15, 1.38), shelterGlassMat, -2.1, 1.38, 0, 0, false);
      p(new THREE.BoxGeometry(0.18, 2.15, 1.38), darkSteelMat, 2.1, 1.38, 0);
      p(new THREE.BoxGeometry(0.21, 1.75, 1.12), posterMat, 2.1, 1.42, 0, 0, false);
      // Banca interior + cartel azul de parada afuera
      p(new THREE.BoxGeometry(2.8, 0.10, 0.46), woodMat, -0.25, 0.58, -0.42);
      p(new THREE.BoxGeometry(0.10, 0.55, 0.36), darkSteelMat, -1.35, 0.28, -0.42);
      p(new THREE.BoxGeometry(0.10, 0.55, 0.36), darkSteelMat, 0.85, 0.28, -0.42);
      p(new THREE.CylinderGeometry(0.045, 0.045, 2.35, 6), steelMat, -2.65, 1.18, 0.55);
      p(new THREE.BoxGeometry(0.46, 0.68, 0.05), busSignMat, -2.65, 2.15, 0.55, 0, false);
      g.updateMatrixWorld(true);
      if (window.CF_PERF && window.CF_PERF.fusionarEstaticos) window.CF_PERF.fusionarEstaticos(g);
      g.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; });
      g.userData.noMerge = true; staticPlazaRoot.add(g); paradas.push(g);
      const isZ = Math.abs(Math.sin(ry)) > 0.5;
      solid(x, z, isZ ? 1.8 : 4.5, isZ ? 4.5 : 1.8, 2.85);
    };

    // Paradas ubicadas entre postes (±27) y lejos de los carteles de Ranking (-22,-53)
    addBusShelter(27, -49.2, 0);
    addBusShelter(-27, 49.2, Math.PI);
    addBusShelter(49.2, -27, -Math.PI * 0.5);
    addBusShelter(-49.2, 27, Math.PI * 0.5);

    // 4) Bolardos amarillos de acero en esquinas peatonales (como en screenshot 1)
    const bolardos = [];
    const addBollard = (x, z) => {
      const n0 = staticPlazaRoot.children.length;
      addM(new THREE.CylinderGeometry(0.11, 0.12, 0.92, 8), bollardMat, x, 0.46, z, 0, 0, 0, true);
      addM(new THREE.CylinderGeometry(0.115, 0.115, 0.12, 8), lineaBlancaMat, x, 0.74, z);
      bolardos.push({ x, z, viejo: staticPlazaRoot.children.slice(n0) });
    };
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        addBollard(sx * (12.5 + k * 2.1), sz * 47.7);
        addBollard(sx * 47.7, sz * (12.5 + k * 2.1));
      }
    }
    reemplazar('bolardo_gameready.obj', bolardos);
  }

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
    if (!PLAZA_URBANA) {   // caminos de concreto y escalones de antes
    mkBox(63.4, 0.04, 63.4, walkMat, 0, -0.006, 0, false);
    mkBox(12.2, 0.04, 32.0, walkMat, 0, -0.004, -46.5, false); // Norte -> Torre Aurora
    mkBox(12.2, 0.04, 31.0, walkMat, 0, -0.004, 46.5, false);  // Sur -> Playa
    mkBox(32.0, 0.04, 12.2, -46.5, -0.004, 0, false); // unused fallback
    mkBox(28.0, 0.04, 16.0, walkMat, 0, -0.002, -54.0, false); // Explanada Torre Aurora
    mkBox(50.0, 0.045, 50.0, plazaMat, 0, 0.004, 0, false);
    for (const s of [-1, 1]) {
      mkBox(51.4, 0.14, 0.72, stepDarkMat, 0, 0.055, s * 25.36, false);
      mkBox(0.72, 0.14, 50.0, stepDarkMat, s * 25.36, 0.055, 0, false);
      mkBox(52.8, 0.10, 0.72, stepMat, 0, 0.04, s * 26.08, false);
      mkBox(0.72, 0.10, 51.4, stepMat, s * 26.08, 0.04, 0, false);
    }
    }

    if (!PLAZA_URBANA) {   // bordillos de los parques de antes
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
    }

    if (!PLAZA_URBANA) {   // marcas de cancha y sellos de antes (estilo arcade)
    // Emblema central sutil y 4 sellos cardinales
    addDecal(courtMarksTex, 0, 0.027, 0, 49.6, 49.6, 0);
    addDecal(centerEmblemTex, 0, 0.032, 0, 10.4, 10.4, 0);
    addDecal(gateEmblemTex, 0, 0.024, -29.2, 4.6, 4.6, 0);
    addDecal(gateEmblemTex, 0, 0.024, 29.2, 4.6, 4.6, Math.PI);
    addDecal(gateEmblemTex, -29.2, 0.024, 0, 4.6, 4.6, Math.PI * 0.5);
    addDecal(gateEmblemTex, 29.2, 0.024, 0, 4.6, 4.6, -Math.PI * 0.5);
    }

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

    if (!PLAZA_URBANA) {   // cruces de cebra de antes
    // Pasos de cebra limpios en las 4 entradas cardinales de la plaza (estilo ciudad Battlegrounds)
    const zebraMat = applyShader(new THREE.MeshLambertMaterial({ color: 0xeef2f7 }));
    for (const s of [-1, 1]) {
      for (let k = -4.2; k <= 4.21; k += 1.68) {
        mkBox(0.85, 0.025, 2.8, zebraMat, k, 0.022, s * 33.2, false);
        mkBox(2.8, 0.025, 0.85, zebraMat, s * 33.2, 0.022, k, false);
      }
    }
    }

    if (PLAZA_URBANA) buildPlazaUrbana();
    if (!BASE_LIMPIA) {   // fuente, monumento, bancos y farolas de la plaza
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

    }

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
    const base = { asfaltourbano: asfaltoUrbMat, asfalto: new THREE.MeshLambertMaterial({ color: 0x525a68 }), losas: plazaMat, concreto: walkMat, tierra: dirtMat, cesped: grassMat }[name] || plazaMat;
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
  // líneas discontinuas desplazadas lateralmente `lat` metros y recortadas `pad` m antes de cada extremo (no pisan cebras!)
  function laneDashGeo(lp, closed, y, lat = 0, dashLen = 2.2, period = 5.4, halfW = 0.09, pad = 4.2) {
    const pts = closed ? lp.concat([lp[0]]) : lp, pos = [], idx = [];
    let total = 0;
    for (let i = 0; i < pts.length - 1; i++) total += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    const lim0 = closed ? 0 : pad, lim1 = closed ? total : Math.max(lim0, total - pad);
    if (lim1 - lim0 < dashLen) return null;
    let walked = 0, nextDash = lim0 + 0.6;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.01) continue;
      const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, nx = -tz, nz = tx;
      while (nextDash + dashLen <= Math.min(walked + L, lim1)) {
        if (nextDash >= walked) {
          const s0 = nextDash - walked, s1 = s0 + dashLen, k = pos.length / 3;
          const l0 = lat - halfW, l1 = lat + halfW;
          pos.push(
            a[0] + tx * s0 + nx * l0, y, a[1] + tz * s0 + nz * l0,
            a[0] + tx * s0 + nx * l1, y, a[1] + tz * s0 + nz * l1,
            a[0] + tx * s1 + nx * l0, y, a[1] + tz * s1 + nz * l0,
            a[0] + tx * s1 + nx * l1, y, a[1] + tz * s1 + nz * l1
          );
          idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
        }
        nextDash += period;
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
  function trimPolyline(lp, pad) {
    if (pad <= 0) return lp;
    const cum = [0];
    for (let i = 1; i < lp.length; i++) cum.push(cum[i - 1] + Math.hypot(lp[i][0] - lp[i - 1][0], lp[i][1] - lp[i - 1][1]));
    const total = cum[cum.length - 1];
    if (total <= pad * 2 + 1) return null;
    const at = d => { let k = 1; while (k < lp.length - 1 && cum[k] < d) k++; const t = (d - cum[k - 1]) / ((cum[k] - cum[k - 1]) || 1); return [lp[k - 1][0] + (lp[k][0] - lp[k - 1][0]) * t, lp[k - 1][1] + (lp[k][1] - lp[k - 1][1]) * t]; };
    const out = [at(pad)];
    for (let i = 1; i < lp.length - 1; i++) if (cum[i] > pad && cum[i] < total - pad) out.push(lp[i]);
    out.push(at(total - pad));
    return out;
  }
  function roadMeshes(lp, def) {
    const out = [];
    if (!lp || lp.length < 2) return out;
    const closed = !!def.closed, w = Math.max(1, def.w || 6);
    const road = new THREE.Mesh(ribbonGeo(lp, closed, -w / 2, w / 2, 0.06, 8), roadMat(def.mat)); road.receiveShadow = true; road.frustumCulled = true; road.geometry.computeBoundingSphere(); out.push(road);
    if (def.edge) for (const [a, b] of [[-w / 2 - 0.1, -w / 2 + 0.3], [w / 2 - 0.3, w / 2 + 0.1]]) { const m = new THREE.Mesh(ribbonGeo(lp, closed, a, b, 0.075, 8), roadEdgeMat); m.frustumCulled = true; m.geometry.computeBoundingSphere(); out.push(m); }
    if (def.mat === 'asfaltourbano') {
      const pad = closed ? 0 : (def.pad != null ? def.pad : 4.2), sub = closed ? lp : trimPolyline(lp, pad);
      if (sub) {
        // Doble línea amarilla central (se detiene antes de cada paso de cebra e intersección)
        for (const [a, b] of [[-0.22, -0.09], [0.09, 0.22]]) {
          const m = new THREE.Mesh(ribbonGeo(sub, closed, a, b, 0.074, 8), lineaAmarillaMat);
          m.frustumCulled = true; m.geometry.computeBoundingSphere(); out.push(m);
        }
        // Líneas blancas continuas de cuneta/borde exterior
        for (const [a, b] of [[-w / 2 + 0.45, -w / 2 + 0.58], [w / 2 - 0.58, w / 2 - 0.45]]) {
          const m = new THREE.Mesh(ribbonGeo(sub, closed, a, b, 0.073, 8), lineaBlancaMat);
          m.frustumCulled = true; m.geometry.computeBoundingSphere(); out.push(m);
        }
      }
      // 4 carriles (2 por sentido): líneas blancas discontinuas a ±w/4 (como en los 6 screenshots de Roblox!)
      if (w >= 11) {
        for (const lat of [-w * 0.25, w * 0.25]) {
          const dg = laneDashGeo(lp, closed, 0.075, lat, 2.2, 5.2, 0.085, pad);
          if (dg) { dg.computeBoundingSphere(); const m = new THREE.Mesh(dg, lineaBlancaMat); m.frustumCulled = true; out.push(m); }
        }
      }
    }
    if (def.marks) { const g = dashGeo(lp, closed, 0.076); if (g) { g.computeBoundingSphere(); const m = new THREE.Mesh(g, roadMarkMat); m.frustumCulled = true; out.push(m); } }
    return out;
  }
  CITY.roadBuild = roadMeshes;
  const RING_R = 88;
  const ringArc = (r, a0, a1, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [+(Math.cos(a) * r).toFixed(2), +(Math.sin(a) * r).toFixed(2)]; });
  // arcos [de, a] en radianes (x = r cos, z = r sin); cada uno va de un eje de avenida al siguiente
  const RING_QUADS = [[0, 1], [1, 2], [2, 3], [3, 4]].map(([a, b]) => [a * Math.PI / 2, b * Math.PI / 2]);
  const RING_ARCS = () => {
    const o = {};
    ['Este-Sur', 'Sur-Oeste', 'Oeste-Norte', 'Norte-Este'].forEach((nm, i) => { o['r:ring' + i] = { name: 'Bulevar ' + nm, pts: ringArc(RING_R, RING_QUADS[i][0], RING_QUADS[i][1]), w: 14, mat: 'asfaltourbano', pad: 11.2 }; });
    return o;
  };
  const ROAD_DEFAULTS = () => PLAZA_URBANA ? ({
    // Anillo interior de la Plaza (8 tramos rectos de 4 carriles entre intersecciones)
    'r:plaza_no': { name: 'Calle Plaza NO', pts: [[-33, -40], [-7, -40]], w: 14, mat: 'asfaltourbano' },
    'r:plaza_ne': { name: 'Calle Plaza NE', pts: [[7, -40], [33, -40]], w: 14, mat: 'asfaltourbano' },
    'r:plaza_so': { name: 'Calle Plaza SO', pts: [[-33, 40], [-7, 40]], w: 14, mat: 'asfaltourbano' },
    'r:plaza_se': { name: 'Calle Plaza SE', pts: [[7, 40], [33, 40]], w: 14, mat: 'asfaltourbano' },
    'r:plaza_on': { name: 'Calle Plaza ON', pts: [[-40, -33], [-40, -7]], w: 14, mat: 'asfaltourbano' },
    'r:plaza_os': { name: 'Calle Plaza OS', pts: [[-40, 7], [-40, 33]], w: 14, mat: 'asfaltourbano' },
    'r:plaza_en': { name: 'Calle Plaza EN', pts: [[40, -33], [40, -7]], w: 14, mat: 'asfaltourbano' },
    'r:plaza_es': { name: 'Calle Plaza ES', pts: [[40, 7], [40, 33]], w: 14, mat: 'asfaltourbano' },
    // 4 Avenidas Cardinales (tramo de manzanas + tramo de acceso a túneles)
    'r:norte':    { name: 'Avenida Norte', pts: [[0, -47], [0, -79]], w: 14, mat: 'asfaltourbano' },
    'r:sur':      { name: 'Avenida Sur',   pts: [[0, 47], [0, 79]], w: 14, mat: 'asfaltourbano' },
    'r:este':     { name: 'Avenida Este',  pts: [[47, 0], [79, 0]], w: 14, mat: 'asfaltourbano' },
    'r:oeste':    { name: 'Avenida Oeste', pts: [[-47, 0], [-79, 0]], w: 14, mat: 'asfaltourbano' },
    'r:tun_n':    { name: 'Acceso Túnel Norte', pts: [[0, -93], [0, -118]], w: 14, mat: 'asfaltourbano' },
    'r:tun_s':    { name: 'Acceso Túnel Sur',   pts: [[0, 93], [0, 118]], w: 14, mat: 'asfaltourbano' },
    'r:tun_e':    { name: 'Acceso Túnel Este',  pts: [[93, 0], [118, 0]], w: 14, mat: 'asfaltourbano' },
    'r:tun_o':    { name: 'Acceso Túnel Oeste', pts: [[-93, 0], [-118, 0]], w: 14, mat: 'asfaltourbano' },
    // Bulevar circular exterior: 4 arcos de radio RING_R entre las avenidas (curva continua, sin esquinas ni diagonales)
    ...RING_ARCS()
  }) : ({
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
    if (urbanTrafficSignals.length) {
      tickFns.push(t => {
        const ph = t % 16;
        for (const s of urbanTrafficSignals) {
          const tAx = s.axis === 0 ? ph : (ph + 8) % 16;
          const isG = tAx < 6.2, isY = tAx >= 6.2 && tAx < 8.0, isR = tAx >= 8.0;
          s.gMat.color.setHex(isG ? 0x34f576 : 0x10321c); if (isG) s.gMat.color.multiplyScalar(1.7);
          s.yMat.color.setHex(isY ? 0xffcb38 : 0x33280e); if (isY) s.yMat.color.multiplyScalar(1.7);
          s.rMat.color.setHex(isR ? 0xff3344 : 0x361015); if (isR) s.rMat.color.multiplyScalar(1.7);
          if (s.halos) {   // resplandor de la luz encendida: se nota de noche, casi nada de día
            const k = Math.min(1, .15 + (CITY.lampEmK || 0) * .55);
            const on = [isR, isY, isG];
            for (let h = 0; h < 3; h++) for (const sp of s.halos[h]) sp.material.opacity = on[h] ? k : 0;
          }
        }
      });
    }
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
    if (!PLAZA_URBANA) addDecal(arenaSealTex, 0, 0.034, 0, 24, 24, 0);

    // Portales arquitectónicos sobrios de concreto estilo Battlegrounds (sin aros neón sci-fi)
    const arch = (cx, cz, alongX) => BASE_LIMPIA ? null : grp('Portal de plaza', cx, cz, () => {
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
    (BASE_LIMPIA ? [] : [[-24.5, -24.5], [24.5, -24.5], [-24.5, 24.5], [24.5, 24.5]]).forEach(([x, z]) => grp('Pilar de esquina', x, z, () => {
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
      if (BASE_LIMPIA) return;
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

    // colision invisible alta: el borde del mundo no se atraviesa
    for (let i = 0; i < 320; i++) { const a = i / 320 * TAU; solid(Math.cos(a) * 120.4, Math.sin(a) * 120.4, 3.2, 3.2, 80); }

    if (PLAZA_URBANA) {
      // Viaducto ferroviario elevado sobre columnas en T + fondo oscuro en sombra + 4 bocas de túnel (estilo Roblox screenshots 2, 3 y 5!)
      const viaductMat = applyShader(new THREE.MeshLambertMaterial({ map: walkColor, color: 0xa5acb6 }));
      const viaductDarkMat = applyShader(new THREE.MeshLambertMaterial({ map: walkColor, color: 0x626975 }));
      const viaductBackMat = applyShader(new THREE.MeshLambertMaterial({ color: 0x2c313a }));
      const gantryMat = applyShader(new THREE.MeshLambertMaterial({ color: 0x6d7582 }));
      const tunnelVoidMat = new THREE.MeshBasicMaterial({ color: 0x0b0d12 });
      const tunnelLampMat = new THREE.MeshBasicMaterial({ color: 0xffd27d });

      const isTunnelSeg = i => { const m = ((i % 16) + 16) % 16; return m === 0 || m === 15; };
      const backWallList = [], colList = [], capList = [], deckList = [], parapetList = [], gantryLegL = [], gantryLegR = [], gantryBeam = [];
      for (let i = 0; i < N; i++) {
        const a = (i + 0.5) / N * TAU, rot = -(a + Math.PI / 2);
        if (!isTunnelSeg(i)) {
          // Muro oscuro retraído al fondo para dar profundidad real bajo las columnas del viaducto
          backWallList.push({ x: Math.cos(a) * (R + 2.4), y: 4.5, z: Math.sin(a) * (R + 2.4), rot, sx: segLen + 0.4, sy: 9.2, sz: 1.8 });
          if (i % 2 === 0) {
            colList.push({ x: Math.cos(a) * (R - 1.5), y: 4.5, z: Math.sin(a) * (R - 1.5), rot, sx: 2.2, sy: 9.0, sz: 2.4 });
            capList.push({ x: Math.cos(a) * (R - 1.5), y: 8.6, z: Math.sin(a) * (R - 1.5), rot, sx: 4.2, sy: 1.1, sz: 3.2 });
          }
        }
        deckList.push({ x: Math.cos(a) * (R - 0.3), y: 9.8, z: Math.sin(a) * (R - 0.3), rot, sx: segLen + 0.45, sy: 1.5, sz: 7.4 });
        parapetList.push({ x: Math.cos(a) * (R - 3.6), y: 11.1, z: Math.sin(a) * (R - 3.6), rot, sx: segLen + 0.4, sy: 1.25, sz: 0.75 });
        if (i % 3 === 1) {
          gantryLegL.push({ x: Math.cos(a) * (R - 2.6), y: 14.8, z: Math.sin(a) * (R - 2.6), rot, sx: 0.28, sy: 6.4, sz: 0.28 });
          gantryLegR.push({ x: Math.cos(a) * (R + 1.8), y: 14.8, z: Math.sin(a) * (R + 1.8), rot, sx: 0.28, sy: 6.4, sz: 0.28 });
          gantryBeam.push({ x: Math.cos(a) * (R - 0.4), y: 17.6, z: Math.sin(a) * (R - 0.4), rot, sx: 0.24, sy: 0.26, sz: 5.2 });
        }
      }
      inst(unit, viaductBackMat, backWallList);
      inst(unit, viaductDarkMat, colList);
      inst(unit, viaductMat, capList);
      inst(unit, viaductMat, deckList);
      inst(unit, curbUrbMat, parapetList);
      inst(unit, gantryMat, gantryLegL);
      inst(unit, gantryMat, gantryLegR);
      inst(unit, gantryMat, gantryBeam);

      // 4 Portales de Túnel Urbano de Concreto donde desembocan las 4 Avenidas (x=0, z=±118 y x=±118, z=0)
      for (const [tx, tz, ry] of [[0, -118.2, 0], [0, 118.2, Math.PI], [118.2, 0, -Math.PI * 0.5], [-118.2, 0, Math.PI * 0.5]]) {
        const tg = new THREE.Group(); tg.position.set(tx, 0, tz); tg.rotation.y = ry;
        const addT = (geo, mat, px, py, pz) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.receiveShadow = true; tg.add(m); return m; };
        // Pilares laterales del túnel + arco/dintel de concreto + fondo negro profundo con luces interiores
        addT(new THREE.BoxGeometry(3.8, 9.6, 6.4), viaductMat, -9.2, 4.8, 0);
        addT(new THREE.BoxGeometry(3.8, 9.6, 6.4), viaductMat, 9.2, 4.8, 0);
        addT(new THREE.BoxGeometry(22.2, 2.4, 6.8), curbUrbMat, 0, 8.6, 0);
        const archRing = new THREE.Mesh(new THREE.CylinderGeometry(7.3, 7.3, 6.2, 18, 1, false, 0, Math.PI), viaductDarkMat);
        archRing.rotation.z = Math.PI * 0.5; archRing.rotation.y = Math.PI * 0.5; archRing.position.set(0, 4.6, 0); tg.add(archRing);
        addT(new THREE.BoxGeometry(14.8, 8.2, 1.2), tunnelVoidMat, 0, 4.1, -1.8);
        for (const lx of [-4.6, 4.6]) addT(new THREE.BoxGeometry(0.45, 0.25, 1.2), tunnelLampMat, lx, 6.8, 0.8);
        tg.updateMatrixWorld(true);
        tg.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; });
        auroraRoot.add(tg);
      }
    } else {
      // Baranda/muralla baja urbana elegante (3.2m, piedra clara + reja oscura)
      const stoneFenceMat = applyShader(new THREE.MeshLambertMaterial({ color: 0xd6dde6 }));
      const ironFenceMat = applyShader(new THREE.MeshLambertMaterial({ color: 0x36404e }));
      inst(unit, stoneFenceMat, ring(0, 0.55, segLen + 0.25, 1.1, 1.5));
      inst(unit, ironFenceMat, ring(0, 2.55, segLen, 0.22, 0.35));
      inst(unit, ironFenceMat, ring(0, 1.65, segLen, 0.16, 0.28));
      inst(unit, stoneFenceMat, ring(-0.1, 1.75, 1.35, 3.5, 1.75, 1));
      const warmOrbMat = applyShader(new THREE.MeshLambertMaterial({ color: 0xfff0c2, emissive: 0xffb347, emissiveIntensity: 0.55 }));
      for (let i = 0; i < N; i += 4) {
        const a = (i + 0.5) / N * TAU, r = R - 0.6, x = Math.cos(a) * r, z = Math.sin(a) * r;
        put(new THREE.BoxGeometry(2.2, 4.2, 2.2), stoneFenceMat, x, 2.1, z);
        put(new THREE.BoxGeometry(2.5, 0.35, 2.5), plastic, x, 4.35, z);
        put(new THREE.SphereGeometry(0.62, 12, 10), warmOrbMat, x, 5.1, z);
      }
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
      if (BASE_LIMPIA) return;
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
    if (!BASE_LIMPIA) {   // zonas: puertas, cancha, pergola, laguna, ring, antorchas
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

    // --- Suroeste (-42, 46): Laguna del Parque con Explanada de Piedra, Nenúfares y Puente Peatonal
    {
      const lx = -42, lz = 46;
      const pondWater = applyShader(new THREE.MeshLambertMaterial({ color: 0x38bdf8, emissive: 0x0e6a94, emissiveIntensity: 0.24 }));
      const lilyMat = applyShader(new THREE.MeshLambertMaterial({ color: 0x4db853 }));
      const lotusMat = applyShader(new THREE.MeshLambertMaterial({ color: 0xff9ec4, emissive: 0xd9468f, emissiveIntensity: 0.2 }));
      // Explanada pavimentada limpia rodeando toda la laguna + pasarelas a Av. Sur y Av. Oeste
      square(lx, lz, 13.5);
      bx(24.0, 0.05, 5.6, walkMat, -18.0, 0.025, lz, 0, false);
      bx(5.6, 0.05, 30.0, walkMat, lx, 0.025, 19.0, 0, false);
      grp('Laguna y Puente', lx, lz, () => {
        bx(22.4, 0.36, 14.4, stepDarkMat, lx, 0.16, lz, 0, false);
        bx(20.8, 0.16, 12.8, pondWater, lx, 0.28, lz, 0, false);
        // Puente peatonal ligeramente elevado con escalones suaves y barandas de madera/acero
        bx(22.8, 0.26, 4.2, woodMat, lx, 0.56, lz);
        bx(1.4, 0.16, 4.2, woodMat, lx - 11.8, 0.38, lz);
        bx(1.4, 0.16, 4.2, woodMat, lx + 11.8, 0.38, lz);
        solid(lx, lz, 22.8, 4.2, 0.70);
        for (const sz of [-1.95, 1.95]) {
          bx(22.0, 0.14, 0.16, woodMat, lx, 1.52, lz + sz, 0, false);
          for (let px = -10; px <= 10; px += 4) bx(0.18, 0.96, 0.18, metalMat, lx + px, 1.02, lz + sz, 0, false);
        }
        // Nenúfares con flor de loto y rocas naturales dentro del agua
        for (const [nx, nz] of [[-6.2, -3.8], [-4.5, 4.1], [5.8, -4.0], [7.1, 3.6], [-1.5, -4.4]]) {
          put(new THREE.CylinderGeometry(0.68, 0.68, 0.05, 12), lilyMat, lx + nx, 0.38, lz + nz, false);
          put(new THREE.SphereGeometry(0.22, 8, 6), lotusMat, lx + nx + 0.1, 0.46, lz + nz, false);
        }
        for (const [rx, rz, rs] of [[-8.6, -4.8, 0.95], [8.4, 4.8, 1.05], [-7.8, 4.7, 0.8]]) {
          const rk = put(new THREE.DodecahedronGeometry(rs, 0), rockMat, lx + rx, 0.52, lz + rz, true);
          rk.rotation.set(rx, rz, 0.4);
        }
      });
      bench(lx - 6.8, lz - 10.6, false, true);
      bench(lx + 6.8, lz - 10.6, false, true);
      bench(lx - 6.8, lz + 10.6, false, true);
      bench(lx + 6.8, lz + 10.6, false, true);
      lamp(lx - 13.0, lz - 13.0);
      lamp(lx + 13.0, lz - 13.0);
      lamp(lx - 13.0, lz + 13.0);
      lamp(lx + 13.0, lz + 13.0);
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

    // En PLAZA_URBANA sustituimos las lomas verdes redondas por siluetas urbanas brumosas de edificios de fondo (como en Roblox screenshots 2, 3 y 5)
    if (PLAZA_URBANA) {
      const bgTowers = [];
      for (let i = 0; i < 28; i++) {
        const a = (i + 0.35) / 28 * TAU, r = R + 10 + (i % 3) * 5;
        const h = 34 + (i * 11 % 36);
        bgTowers.push({ x: Math.cos(a) * r, y: h * 0.5 - 2, z: Math.sin(a) * r, rot: -a, sx: 18 + (i % 4) * 3, sy: h, sz: 14 + (i % 3) * 3, c: new THREE.Color(i % 2 ? 0x4b535f : 0x3e4550) });
      }
      inst(unit, plasticVC, bgTowers);
    } else {
      const hills = [];
      for (let i = 0; i < 28; i++) { const a = i / 28 * TAU + 0.07, r = R + 7 + (i % 3) * 2; hills.push({ x: Math.cos(a) * r, y: -1.0, z: Math.sin(a) * r, sx: 10 + (i % 4) * 2, sy: 5 + (i % 3), sz: 10 + (i % 5), c: new THREE.Color(i % 2 ? 0x52ad3c : 0x439634) }); }
      inst(new THREE.SphereGeometry(1, 14, 10), plasticVC, hills);
    }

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
    // Bancas limpias a lo largo del Paseo Sur (sin maceteros blancos sueltos en el pasto)
    for (const sx of [-1, 1]) for (let z = 74; z <= 90; z += 16) bench(sx * 8.6, z, true, true);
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

  // ===== 4. Muros Arquitectónicos Claros de Wall-Combo + Tiendas Urbanas (Mini Supermarket Konbini, Café, Arcade) =====
  const lightStoneMat = applyShader(new THREE.MeshLambertMaterial({ color: 0xe6ebf2 }));
  const warmCreamMat = applyShader(new THREE.MeshLambertMaterial({ color: 0xf5efe6 }));
  const slateTrimMat = applyShader(new THREE.MeshLambertMaterial({ color: 0x556274 }));
  const konbiniGreenMat = applyShader(new THREE.MeshLambertMaterial({ color: 0x1fb870, emissive: 0x0d7a46, emissiveIntensity: 0.35 }));
  const konbiniOrangeMat = applyShader(new THREE.MeshLambertMaterial({ color: 0xff7b29, emissive: 0xc84e08, emissiveIntensity: 0.32 }));
  const konbiniWhiteMat = applyShader(new THREE.MeshLambertMaterial({ color: 0xfafcff, emissive: 0xdbeafe, emissiveIntensity: 0.22 }));
  const shopGlassMat = applyShader(new THREE.MeshLambertMaterial({ color: 0x9bdcff, emissive: 0x38bdf8, emissiveIntensity: 0.18, transparent: true, opacity: 0.38 }));
  const warmLightMat = applyShader(new THREE.MeshLambertMaterial({ color: 0xfff7dc, emissive: 0xffe08a, emissiveIntensity: 0.65 }));
  const fridgeGlowMat = applyShader(new THREE.MeshLambertMaterial({ color: 0xcff2ff, emissive: 0x56ccf2, emissiveIntensity: 0.55 }));

  function makeShopSign(text, subText, bg, fg, accentCol, w, h) {
    const tex = makeDecalTex(512, 160, g => {
      g.fillStyle = bg; g.fillRect(0, 0, 512, 160);
      g.fillStyle = accentCol; g.fillRect(0, 0, 512, 16); g.fillRect(0, 144, 512, 16);
      g.fillStyle = fg; g.font = '900 54px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, 256, subText ? 66 : 82);
      if (subText) {
        g.fillStyle = accentCol; g.font = 'bold 26px sans-serif';
        g.fillText(subText, 256, 118);
      }
    });
    const mat = applyShader(new THREE.MeshLambertMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.42 }));
    return new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.22), mat);
  }

  function drawArenaWallGeometry(b) {
    const { x, z, w, d, h } = b;
    // Zócalo pavimentado para que el muro asiente sobre vereda limpia (nunca flotando en pasto)
    mkBox(w + 2.4, 0.06, d + 2.4, walkMat, x, 0.015, z, false);
    mkBox(w + 0.35, 0.38, d + 0.35, slateTrimMat, x, 0.19, z, true);
    mkBox(w, h - 0.35, d, lightStoneMat, x, h * 0.5 + 0.05, z, true);
    // Panel central de madera cálida en ambos lados + cornisa clara estilo parque japonés/urbano
    mkBox(w + 0.08, h * 0.52, d - 1.8, woodMat, x, h * 0.52, z, false);
    mkBox(w + 0.45, 0.32, d + 0.45, slateTrimMat, x, h + 0.04, z, true);
    mkBox(w + 0.12, 0.12, d - 1.4, wallStripeMat, x, h - 0.35, z, false);
  }

  // === SUPERMERCADO "AURORA MARKET" (entrable): estacionamiento al norte, puerta de vidrio al norte, 2 góndolas dobles, 4 cajas y pared de refrigeradores ===
  function drawSupermercado(b) {
    const { x, z, w, d, h } = b;
    const wt = 0.42, doorW = 4.4, doorH = 3.3, span = (w - doorW) * 0.5;
    const fz = z - d * 0.5;                       // plano del frente (norte)
    const mat = c => applyShader(new THREE.MeshLambertMaterial({ color: c }));
    const asphaltM = mat(0x3f4652), lineM = mat(0xeef2f7), wallM = mat(0xf3f1ea), tileM = mat(0xe9edf1), tileDarkM = mat(0xc9d1d9);
    const redM = mat(0xdc2f3a), prod = [mat(0xef4444), mat(0xf59e0b), mat(0x3b82f6), mat(0x22c55e), mat(0xa855f7), mat(0xfacc15), mat(0xf97316)];
    const panelM = applyShader(new THREE.MeshLambertMaterial({ color: 0xfff7dc, emissive: 0x000000 })); CITY.lampMaterials.push(panelM);   // el clima la enciende de noche
    panelM.emissive.set(0xffd095).multiplyScalar(CITY.lampEmK || 0);

    // Rampa de acceso desde la Avenida Este hacia el estacionamiento del supermercado (se conserva con el modelo .obj)
    mkBox(7.6, 0.056, 5.02, asphaltM, x, 0.052, 9.51, false);
    const n0Super = staticPlazaRoot.children.length;

    // 1) Estacionamiento al norte + vereda frente a la puerta (respaldo mientras carga supermercado_gameready.obj)
    mkBox(w + 4.2, 0.05, fz - 11.6, asphaltM, x, 0.03, (fz + 11.6) * 0.5, false);
    mkBox(w + 0.8, 0.07, 2.2, walkMat, x, 0.05, fz - 1.1, false);                        // vereda del frente
    for (let lx = x - w * 0.5 - 1.4; lx <= x + w * 0.5 + 1.5; lx += 2.9) {                // cajones pintados (dos hileras)
      if (Math.abs(lx - x) < 4.2) continue;
      mkBox(0.14, 0.02, 5.2, lineM, lx, 0.068, 14.3, false);
      mkBox(0.14, 0.02, 4.6, lineM, lx, 0.068, fz - 4.0, false);
    }
    for (let k = -3; k <= 3; k++) mkBox(0.5, 0.02, 2.3, lineM, x + k * 0.9, 0.068, fz - 3.4, false);   // paso peatonal hacia la puerta
    // carritos junto a la entrada
    for (let k = 0; k < 4; k++) {
      const cx2 = x + 4.2 + k * 0.55;
      mkBox(0.48, 0.34, 0.8, mat(0x9aa4af), cx2, 0.62, fz - 1.3, false); mkBox(0.5, 0.05, 0.82, redM, cx2, 0.82, fz - 1.3, false);
    }
    solid(x + 5.2, fz - 1.3, 2.4, 0.9, 1.0);

    // 2) Estructura: pared este, oeste, sur y frente (norte) con puerta de vidrio
    mkBox(wt, h, d, wallM, x + w * 0.5 - wt * 0.5, h * 0.5, z, true);
    mkBox(wt, h, d, wallM, x - w * 0.5 + wt * 0.5, h * 0.5, z, true);
    mkBox(w, h, wt, wallM, x, h * 0.5, z + d * 0.5 - wt * 0.5, true);
    mkBox(w + 0.12, 0.6, d + 0.12, slateTrimMat, x, 0.3, z, false);
    for (const sg of [-1, 1]) {
      const cx2 = x + sg * (doorW * 0.5 + span * 0.5);
      mkBox(span, 0.85, wt, slateTrimMat, cx2, 0.43, fz + wt * 0.5, true);
      mkBox(span - 0.5, 2.35, 0.12, shopGlassMat, cx2, 2.05, fz + wt * 0.5, false);       // vitrina
      mkBox(span, h - 3.3, wt, wallM, cx2, 3.3 + (h - 3.3) * 0.5, fz + wt * 0.5, true);
      mkBox(0.2, doorH, 0.24, slateTrimMat, x + sg * doorW * 0.5, doorH * 0.5, fz + wt * 0.5, false);   // marco de la puerta
    }
    mkBox(doorW, h - doorH, wt, wallM, x, doorH + (h - doorH) * 0.5, fz + wt * 0.5, true);
    mkBox(doorW - 0.2, doorH - 0.2, 0.08, shopGlassMat, x, doorH * 0.5, fz + wt * 0.5, false);      // vidrio de la puerta corrediza (se atraviesa: sin colisión)
    mkBox(0.05, doorH - 0.3, 0.1, slateTrimMat, x, doorH * 0.5, fz + wt * 0.5, false);
    // techo, cornisa y franjas de marca
    mkBox(w + 0.8, 0.34, d + 0.8, slateTrimMat, x, h + 0.12, z, true);
    mkBox(w + 0.85, 0.3, d + 0.85, redM, x, h - 0.5, z, false);
    mkBox(w + 0.88, 0.2, d + 0.88, konbiniWhiteMat, x, h - 0.78, z, false);
    for (const [ax, az] of [[-4.2, 2.0], [-0.2, 2.6], [4.6, 1.6]]) mkBox(2.4, 0.9, 1.8, mat(0xb8c0c9), x + ax, h + 0.75, z + az, false);   // equipos de aire en el techo
    // marquesina y letrero de la entrada
    mkBox(doorW + 4.4, 0.18, 2.6, redM, x, 3.62, fz - 1.3, true);
    for (const sg of [-1, 1]) { mkBox(0.22, 3.55, 0.22, slateTrimMat, x + sg * (doorW * 0.5 + 2.0), 1.78, fz - 2.4, true); solid(x + sg * (doorW * 0.5 + 2.0), fz - 2.4, 0.3, 0.3, 3.6); }
    const sgn = makeShopSign('AURORA', 'SUPERMERCADO · 24 HORAS', '#16222b', '#ffffff', '#ff4b57', 9.4, 1.45);
    sgn.position.set(x, h - 0.08 - 0.0 + 0.62, fz - 0.18); sgn.rotation.y = Math.PI; staticPlazaRoot.add(sgn);
    // tótem junto a la avenida (z = fz - 8.0 = z - 14.0, alineado 1:1 con supermercado_gameready.obj)
    const tzTot = fz - 8.0;
    mkBox(0.5, 7.0, 0.5, slateTrimMat, x + w * 0.5 + 1.0, 3.5, tzTot, true); solid(x + w * 0.5 + 1.0, tzTot, 0.6, 0.6, 7);
    const tot = makeShopSign('AURORA', 'SUPER · 24 H', '#16222b', '#ffffff', '#ff4b57', 3.2, 1.25); tot.position.set(x + w * 0.5 + 1.0, 7.55, tzTot); tot.rotation.y = Math.PI; staticPlazaRoot.add(tot);

    // 3) Interior
    mkBox(w - 0.2, 0.1, d - 0.2, tileM, x, 0.05, z, false);
    for (let ix = -3; ix <= 3; ix++) mkBox(1.6, 0.012, d - 0.6, tileDarkM, x + ix * 2.4, 0.108, z, false);    // franjas de baldosa
    for (const lx of [-5.5, 0, 5.5]) for (const lz of [-2.6, 1.6]) mkBox(3.4, 0.08, 0.9, panelM, x + lx, h - 0.34, z + lz, false);   // paneles LED del techo
    // cajas registradoras (2 a cada lado de la puerta)
    for (const cxo of [-6.5, -3.8, 3.8, 6.5]) {
      const cx2 = x + cxo, cz2 = fz + 2.6;
      mkBox(2.2, 1.0, 0.95, woodMat, cx2, 0.5, cz2, true); mkBox(2.3, 0.08, 1.05, konbiniWhiteMat, cx2, 1.04, cz2, false);
      mkBox(0.5, 0.4, 0.55, slateTrimMat, cx2 - 0.6, 1.3, cz2, false); mkBox(0.1, 0.3, 0.42, fridgeGlowMat, cx2 - 0.6, 1.42, cz2 + 0.3, false);
      mkBox(0.06, 0.5, 0.06, slateTrimMat, cx2, 2.6, cz2 - 0.2, false); mkBox(0.5, 0.3, 0.08, redM, cx2, 3.0, cz2 - 0.2, false);   // cartel de caja
      solid(cx2, cz2, 2.2, 0.95, 1.1);
    }
    // 2 góndolas dobles con productos
    for (let gi = 0; gi < 2; gi++) {
      const gz = z - 0.6 + gi * 2.75, gx = x;
      mkBox(11.2, 1.9, 0.3, slateTrimMat, gx, 1.0, gz, true);
      mkBox(11.4, 0.14, 1.3, slateTrimMat, gx, 0.1, gz, false);
      for (const sy of [0.42, 0.98, 1.54]) {
        mkBox(11.3, 0.07, 1.2, konbiniWhiteMat, gx, sy, gz, false);
        for (let pk = -5.2; pk <= 5.21; pk += 0.8) {
          const i0 = Math.abs(Math.round(pk * 2 + gi * 3 + sy * 5));
          mkBox(0.55, 0.34, 0.4, prod[i0 % prod.length], gx + pk, sy + 0.21, gz - 0.38, false);
          mkBox(0.55, 0.34, 0.4, prod[(i0 + 2) % prod.length], gx + pk, sy + 0.21, gz + 0.38, false);
        }
      }
      mkBox(11.3, 0.3, 1.2, redM, gx, 2.02, gz, false);                                  // cabecera de la góndola
      solid(gx, gz, 11.3, 1.25, 2.1);
    }
    // frutas y verduras (mesas contra la pared oeste)
    for (let k = 0; k < 2; k++) {
      const tz = z - 0.6 + k * 3.4, tx = x - w * 0.5 + 1.1;
      mkBox(1.0, 0.8, 2.6, woodMat, tx, 0.4, tz, true);
      for (let j = 0; j < 8; j++) mkBox(0.34, 0.26, 0.34, prod[(j + k * 3) % prod.length], tx + ((j % 2) - 0.5) * 0.4, 0.93, tz - 1.0 + Math.floor(j / 2) * 0.62, false);
      solid(tx, tz, 1.0, 2.6, 1.0);
    }
    // pared de refrigeradores iluminados (fondo, sur)
    const rz = z + d * 0.5 - 0.95;
    mkBox(w - 2.4, 3.2, 0.95, slateTrimMat, x, 1.65, rz, true);
    for (let fx2 = x - w * 0.5 + 2.1; fx2 <= x + w * 0.5 - 1.9; fx2 += 2.1) {
      mkBox(1.75, 2.5, 0.14, fridgeGlowMat, fx2, 1.65, rz - 0.44, false);
      for (const sy of [0.85, 1.45, 2.05]) mkBox(1.4, 0.34, 0.24, prod[Math.abs(Math.round(fx2 + sy * 3)) % prod.length], fx2, sy, rz - 0.30, false);
    }
    solid(x, rz, w - 2.4, 1.0, 3.3);
    // canastas junto a la puerta
    for (let k = 0; k < 3; k++) mkBox(0.46, 0.22, 0.34, redM, x - 5.2 + k * 0.02, 0.2 + k * 0.23, fz + 1.1, false);

    // Reemplaza la versión de cajas por el modelo 3D optimizado supermercado_gameready.obj (+ rótulos nítidos sobre sus cajas luminosas)
    reemplazar('supermercado_gameready.obj', [{ x, y: 0, z, ry: 0, viejo: staticPlazaRoot.children.slice(n0Super) }], g => {
      const mkLabel = (w2, h2, px, py, pz, ry, drawFn) => {
        const cw = w2 > 4 ? 1024 : 512, ch = Math.max(64, Math.round(cw * h2 / w2));
        const tex = makeDecalTex(cw, ch, drawFn);
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(w2, h2),
          new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
        );
        m.position.set(px, py, pz);
        if (ry) m.rotation.y = ry;
        m.updateMatrix();
        m.matrixAutoUpdate = false;
        g.add(m);
      };
      mkLabel(7.4, 1.08, -0.665, 5.84, -6.452, Math.PI, (ctx, cw, ch) => {
        ctx.clearRect(0, 0, cw, ch);
        ctx.fillStyle = '#16222b'; ctx.font = '900 76px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('AURORA MARKET', cw * 0.5, ch * 0.41);
        ctx.fillStyle = '#dc2f3a'; ctx.font = '800 32px sans-serif';
        ctx.fillText('SUPERMERCADO · ABIERTO 24 HORAS', cw * 0.5, ch * 0.79);
      });
      mkLabel(1.12, 1.05, 3.91, 5.84, -6.462, Math.PI, (ctx, cw, ch) => {
        ctx.clearRect(0, 0, cw, ch);
        ctx.fillStyle = '#ffffff'; ctx.font = '900 205px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('24', cw * 0.5, ch * 0.41);
        ctx.font = '800 96px sans-serif';
        ctx.fillText('HORAS', cw * 0.5, ch * 0.78);
      });
      for (const [pz, ry] of [[-14.202, Math.PI], [-13.798, 0]]) {
        mkLabel(2.72, 0.80, 9.50, 7.55, pz, ry, (ctx, cw, ch) => {
          ctx.clearRect(0, 0, cw, ch);
          ctx.fillStyle = '#16222b'; ctx.font = '900 68px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('AURORA', cw * 0.5, ch * 0.41);
          ctx.fillStyle = '#dc2f3a'; ctx.font = '800 34px sans-serif';
          ctx.fillText('SUPER · 24H', cw * 0.5, ch * 0.79);
        });
      }
    });
  }

  function drawUrbanBuilding(b) {
    const { x, z, w, d, h, customBuild } = b;
    if (customBuild === 'supermercado') { drawSupermercado(b); return; }
    if (customBuild === 'supermarket') {
      // === MINI SUPERMARKET / KONBINI ENTRABLE ("AURORA MART 24H") ===
      // 1) Explanada + estacionamiento conectado directo a Av. Sur (x=6) y Av. Este (z=6)
      mkBox(26.0, 0.05, 19.0, walkMat, x - 3.0, 0.018, z, false);
      mkBox(18.0, 0.05, 5.4, walkMat, 14.5, 0.02, z, false);          // conecta con Avenida Sur
      mkBox(5.6, 0.05, 34.0, walkMat, 23.0, 0.02, 22.5, false);       // conecta con Avenida Este
      // 2 cajones de estacionamiento pintados frente al Konbini (ideal para el emote Mini Auto!)
      const parkAsphalt = applyShader(new THREE.MeshLambertMaterial({ color: 0x4c5564 }));
      const lineWhite = applyShader(new THREE.MeshLambertMaterial({ color: 0xf1f5f9 }));
      mkBox(8.2, 0.055, 12.6, parkAsphalt, x - 14.2, 0.026, z, false);
      for (const pz of [z - 5.8, z, z + 5.8]) mkBox(6.8, 0.02, 0.22, lineWhite, x - 14.0, 0.058, pz, false);
      mkBox(0.22, 0.02, 11.8, lineWhite, x - 10.7, 0.058, z, false);

      // 2) Estructura hueca entrable (puerta abierta de 4.0 m mirando al oeste x - w/2)
      const wt = 0.42, doorW = 4.0, doorH = 3.3, span = (d - doorW) * 0.5;
      const fx = x - w * 0.5;
      // Piso interior de baldosas claras de supermercado
      const tileFloorMat = applyShader(new THREE.MeshLambertMaterial({ color: 0xf3f5f8 }));
      mkBox(w - 0.2, 0.10, d - 0.2, tileFloorMat, x, 0.05, z, false);
      // Alfombra verde de bienvenida en la entrada
      mkBox(1.8, 0.03, 3.4, konbiniGreenMat, fx + 0.7, 0.11, z, false);

      // Pared trasera (este), norte y sur
      mkBox(wt, h, d, warmCreamMat, x + w * 0.5 - wt * 0.5, h * 0.5, z, true);
      mkBox(w, h, wt, warmCreamMat, x, h * 0.5, z - d * 0.5 + wt * 0.5, true);
      mkBox(w, h, wt, warmCreamMat, x, h * 0.5, z + d * 0.5 - wt * 0.5, true);
      // Zócalo inferior oscuro en todo el perímetro
      mkBox(wt + 0.08, 0.55, d + 0.1, slateTrimMat, x + w * 0.5 - wt * 0.5, 0.28, z, false);
      mkBox(w + 0.1, 0.55, wt + 0.08, slateTrimMat, x, 0.28, z - d * 0.5 + wt * 0.5, false);
      mkBox(w + 0.1, 0.55, wt + 0.08, slateTrimMat, x, 0.28, z + d * 0.5 - wt * 0.5, false);

      // Fachada frontal (oeste): pilares laterales + grandes ventanales de vidrio + puerta abierta en el centro
      for (const sg of [-1, 1]) {
        const cz = z + sg * (doorW * 0.5 + span * 0.5);
        mkBox(wt, 0.75, span, slateTrimMat, fx + wt * 0.5, 0.38, cz, true);             // murete bajo ventana
        mkBox(0.14, 2.55, span - 0.4, shopGlassMat, fx + wt * 0.5, 2.02, cz, false);    // cristal transparente
        mkBox(wt, h - 3.3, span, warmCreamMat, fx + wt * 0.5, 3.3 + (h - 3.3) * 0.5, cz, true);
        // Marco de puertas corredizas de vidrio
        mkBox(0.22, doorH, 0.22, slateTrimMat, fx + wt * 0.5, doorH * 0.5, z + sg * (doorW * 0.5), false);
      }
      // Dintel sobre la entrada
      mkBox(wt, h - doorH, doorW, warmCreamMat, fx + wt * 0.5, doorH + (h - doorH) * 0.5, z, true);

      // Techo + marquesina clásica de Konbini (franjas verde esmeralda + blanco + naranja luminosas!)
      mkBox(w + 1.4, 0.36, d + 1.2, slateTrimMat, x - 0.3, h + 0.12, z, true);
      const bandY = h - 0.65;
      mkBox(w + 1.65, 0.34, d + 1.35, konbiniGreenMat, x - 0.35, bandY + 0.32, z, false);
      mkBox(w + 1.68, 0.28, d + 1.38, konbiniWhiteMat, x - 0.35, bandY + 0.02, z, false);
      mkBox(w + 1.65, 0.28, d + 1.35, konbiniOrangeMat, x - 0.35, bandY - 0.26, z, false);
      // Toldo frontal sobre la entrada
      mkBox(1.8, 0.16, doorW + 2.2, konbiniGreenMat, fx - 0.85, 3.48, z, true);

      // Letrero luminoso "AURORA MART 24H" mirando hacia la Plaza / Avenida Sur
      const sgn = makeShopSign('AURORA MART', '★ SUPERMARKET 24H ★', '#122620', '#ffffff', '#26d07c', 8.6, 1.55);
      sgn.position.set(fx - 1.25, h + 1.05, z);
      sgn.rotation.y = -Math.PI * 0.5;
      staticPlazaRoot.add(sgn);

      // 3) INTERIOR DETALLADO DEL SUPERMARKET (visible desde afuera y caminable adentro!)
      // Paneles LED cálidos en el techo
      for (const lx of [x - 4.2, x + 2.2]) for (const lz of [z - 3.2, z + 3.2]) {
        mkBox(3.6, 0.08, 1.1, warmLightMat, lx, h - 0.34, lz, false);
      }
      // Mostrador de caja registradora (lado norte junto a la entrada, sin estorbar el paso)
      const cxCounter = fx + 3.2, czCounter = z - 3.8;
      mkBox(2.2, 1.05, 3.4, woodMat, cxCounter, 0.55, czCounter, true);
      mkBox(2.35, 0.10, 3.55, konbiniWhiteMat, cxCounter, 1.10, czCounter, false);
      mkBox(0.55, 0.48, 0.65, slateTrimMat, cxCounter - 0.2, 1.38, czCounter + 0.7, false); // caja registradora
      mkBox(0.12, 0.34, 0.48, fridgeGlowMat, cxCounter - 0.52, 1.48, czCounter + 0.7, false); // pantalla POS
      solid(cxCounter, czCounter, 2.2, 3.4, 1.2);

      // 3 Góndolas / estanterías de supermercado repletas de productos de colores
      const prodMats = [
        applyShader(new THREE.MeshLambertMaterial({ color: 0xef4444 })),
        applyShader(new THREE.MeshLambertMaterial({ color: 0xf59e0b })),
        applyShader(new THREE.MeshLambertMaterial({ color: 0x3b82f6 })),
        applyShader(new THREE.MeshLambertMaterial({ color: 0x10b981 })),
        applyShader(new THREE.MeshLambertMaterial({ color: 0xa855f7 }))
      ];
      for (let gi = 0; gi < 2; gi++) {
        const gx = x + 1.2, gz = z - 2.4 + gi * 4.8;
        mkBox(6.4, 1.85, 0.32, slateTrimMat, gx, 1.0, gz, true);
        for (const sy of [0.45, 1.02, 1.58]) {
          mkBox(6.5, 0.08, 1.15, konbiniWhiteMat, gx, sy, gz, false);
          for (let pk = -2.6; pk <= 2.61; pk += 0.9) {
            const pm = prodMats[(Math.abs(Math.round(pk * 3 + gi * 2 + sy * 5))) % prodMats.length];
            mkBox(0.58, 0.36, 0.36, pm, gx + pk, sy + 0.22, gz - 0.32, false);
            mkBox(0.58, 0.36, 0.36, prodMats[(gi + 2) % prodMats.length], gx + pk, sy + 0.22, gz + 0.32, false);
          }
        }
        solid(gx, gz, 6.5, 1.15, 1.9);
      }

      // Pared de refrigeradores iluminados al fondo (bebidas frías!)
      const rx = x + w * 0.5 - 0.95;
      mkBox(0.95, 3.2, d - 2.2, slateTrimMat, rx, 1.65, z, true);
      for (let fz = z - 4.2; fz <= z + 4.21; fz += 2.1) {
        mkBox(0.14, 2.5, 1.75, fridgeGlowMat, rx - 0.44, 1.65, fz, false);
        for (const sy of [0.85, 1.45, 2.05]) {
          const pm = prodMats[Math.abs(Math.round(fz + sy * 3)) % prodMats.length];
          mkBox(0.24, 0.34, 1.4, pm, rx - 0.30, sy, fz, false);
        }
      }
      solid(rx, z, 1.0, d - 2.0, 3.3);
      return;
    }

    // === TIENDAS URBANAS DECORATIVAS APTAS PARA WALL-COMBO (Café Aurora y Ramen & Arcade) ===
    const isCafe = customBuild === 'cafe';
    const bodyM = isCafe ? warmCreamMat : lightStoneMat;
    const accM = isCafe
      ? applyShader(new THREE.MeshLambertMaterial({ color: 0xc84b38, emissive: 0x7c2318, emissiveIntensity: 0.22 }))
      : applyShader(new THREE.MeshLambertMaterial({ color: 0xd97706, emissive: 0x92400e, emissiveIntensity: 0.25 }));
    // Vereda perimetral conectando con Torre Aurora y las plazoletas de Fuente / Monumento
    mkBox(w + 5.6, 0.05, d + 5.6, walkMat, x, 0.018, z, false);
    mkBox(w, h, d, bodyM, x, h * 0.5, z, true);
    mkBox(w + 0.3, 0.48, d + 0.3, slateTrimMat, x, 0.24, z, false);
    mkBox(w + 0.6, 0.42, d + 0.6, slateTrimMat, x, h + 0.16, z, true);
    mkBox(w + 0.3, 0.26, d + 0.3, accM, x, h - 0.42, z, false);
    // Fachada mirando al sur (hacia la plaza z + d/2)
    const fz = z + d * 0.5 + 0.06;
    for (const wx of [x - 3.4, x + 3.4]) {
      mkBox(3.4, 2.3, 0.12, warmLightMat, wx, 2.1, fz, false);
      mkBox(3.6, 0.18, 0.24, slateTrimMat, wx, 0.92, fz, false);
    }
    mkBox(2.2, 2.9, 0.14, slateTrimMat, x, 1.45, fz, false);
    mkBox(1.7, 2.5, 0.16, warmLightMat, x, 1.42, fz + 0.02, false);
    // Toldo sobre toda la fachada frontal
    mkBox(w - 0.8, 0.22, 1.6, accM, x, 3.45, fz + 0.72, true);
    const sgn = makeShopSign(
      isCafe ? 'CAFÉ AURORA' : 'ARCADE & RAMEN',
      isCafe ? 'BAKERY • COFFEE' : 'NOODLES • GAMES',
      isCafe ? '#3b1c16' : '#182030', '#ffffff', isCafe ? '#ff9e7d' : '#fbbf24', 8.4, 1.35
    );
    sgn.position.set(x, h + 0.98, fz - 0.1);
    staticPlazaRoot.add(sgn);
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
    if (Math.abs(x + 42) < 15.0 + pad && Math.abs(z - 46) < 14.8 + pad) return true;         // Laguna del Parque Sur y Explanada
    if (Math.abs(z - 46) < 3.8 + pad && x > -42 - pad && x < -4 + pad) return true;          // Pasarela Laguna -> Av. Sur
    if (Math.abs(x + 42) < 3.8 + pad && z > 4 - pad && z < 46 + pad) return true;            // Pasarela Laguna -> Av. Oeste
    if (x > 16 - pad && x < 50 + pad && z > 34 - pad && z < 58 + pad) return true;           // Mini Supermarket + Estacionamiento
    if (Math.abs(x - 23) < 4.0 + pad && z > 4 - pad && z < 46 + pad) return true;            // Acceso Supermarket -> Av. Este
    if (Math.abs(Math.abs(x) - 30) < 10.5 + pad && Math.abs(z + 52) < 8.5 + pad) return true;// Café Aurora y Arcade & Ramen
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
    for (const [rx, rz, sx, sy, sz, ry] of (BASE_LIMPIA ? [] : ruinsAndRocks)) {
      queueRock(rx, rz, sx, sy, sz, ry, true);
    }

    // Pilares, ruinas y troncos caídos de concreto/madera en claros del bosque
    for (const [px, pz, w, d, h] of BASE_LIMPIA ? [] : [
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
    for (const [lx, lz, ry] of BASE_LIMPIA ? [] : [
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
    if (!BASE_LIMPIA && !PLAZA_URBANA) {
      pushRingPub(cliffRocks, rockMat, null, false);
      pushRingPub(cliffCaps, grassMat, null, false);
    }

    // c) Rascacielos Roblox instanciados de fondo (misma arquitectura que arena_pruebas.js + animación del título)
    const skyline = BASE_LIMPIA ? [] : [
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
    drawUrbanBuilding,
    queueTsbTree,
    queueBush,
    queueRock,
    finalizeTsbTrees,
    buildOuterArenaRing
  };
};

