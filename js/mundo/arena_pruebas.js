// ====================================================================
// CALFIGHT - PLAZA BATTLEGROUNDS (test=1)
// Arena inspirada en The Strongest Battlegrounds / Roblox Battlegrounds:
// losas de concreto texturizadas con bump PBR, escalones perimetrales,
// césped fibroso, árboles cúbicos con sombra real, acantilados rocosos
// y rascacielos con ventanales arquitectónicos integrados en la neblina.
// ====================================================================
(function (window) {
  'use strict';
  window.CF_MUNDO = window.CF_MUNDO || {};

  // Generador determinista simple para variaciones orgánicas reproducibles
  function rngOf(seed) {
    let s = (seed | 0) || 1337;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // Textura PBR suave (LinearMipmapLinearFilter, NUNCA pixel art NearestFilter)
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
    if (isColor && 'colorSpace' in tex && THREE.SRGBColorSpace) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    return tex;
  }

  window.CF_MUNDO.buildTestArena = function buildTestArena({
    scene, CITY, CITY_PLAN, COL, SPAWN_POINTS, colMarkDirty
  }) {
    CITY.name = 'Plaza Battlegrounds';
    CITY_PLAN.length = 0;
    COL.length = 0;
    const rng = rngOf(4207);

    // 1. Texturas PBR de concreto, bump, asfalto, césped, tierra, corteza, follaje y roca
    const concreteColor = makeCanvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#969ca4';
      g.fillRect(0, 0, w, h);
      const half = w / 2;
      const tints = ['#949aa2', '#9b9fa7', '#8f969e', '#999fa7'];
      for (let ty = 0; ty < 2; ty++) {
        for (let tx = 0; tx < 2; tx++) {
          const ox = tx * half, oy = ty * half;
          g.fillStyle = tints[(ty * 2 + tx) % tints.length];
          g.fillRect(ox, oy, half, half);
          // Vetas suaves de cemento desgastado
          for (let s = 0; s < 14; s++) {
            const x = ox + rng() * half, y = oy + rng() * half, r = 14 + rng() * 34;
            const gr = g.createRadialGradient(x, y, 2, x, y, r);
            const shade = rng() < 0.5 ? 'rgba(65,72,80,0.08)' : 'rgba(225,232,238,0.07)';
            gr.addColorStop(0, shade);
            gr.addColorStop(1, 'rgba(0,0,0,0)');
            g.fillStyle = gr;
            g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
          }
        }
      }
      // Grano mineral fino en todo el bloque de concreto
      for (let i = 0; i < 6500; i++) {
        const x = (rng() * w) | 0, y = (rng() * h) | 0;
        const sz = 1 + (rng() * 2.2);
        g.fillStyle = rng() < 0.5 ? 'rgba(42,46,52,0.14)' : 'rgba(235,240,246,0.12)';
        g.fillRect(x, y, sz, sz);
      }
      // Juntas biseladas entre las 4 losas
      g.strokeStyle = 'rgba(52,57,64,0.68)';
      g.lineWidth = 4;
      g.strokeRect(0, 0, w, h);
      g.beginPath();
      g.moveTo(half, 0); g.lineTo(half, h);
      g.moveTo(0, half); g.lineTo(w, half);
      g.stroke();
      g.strokeStyle = 'rgba(218,224,230,0.22)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(half + 3, 0); g.lineTo(half + 3, h);
      g.moveTo(0, half + 3); g.lineTo(w, half + 3);
      g.stroke();
    }, 10, 10, true);

    const concreteBump = makeCanvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#888888';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 7500; i++) {
        const v = (105 + rng() * 55) | 0;
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect((rng() * w) | 0, (rng() * h) | 0, 1 + rng() * 2.4, 1 + rng() * 2.4);
      }
      g.strokeStyle = '#323232';
      g.lineWidth = 5;
      g.strokeRect(0, 0, w, h);
      g.beginPath();
      g.moveTo(w / 2, 0); g.lineTo(w / 2, h);
      g.moveTo(0, h / 2); g.lineTo(w, h / 2);
      g.stroke();
    }, 10, 10, false);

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
    }, 14, 14, true);

    const grassColor = makeCanvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#3b8220';
      g.fillRect(0, 0, w, h);
      for (let p = 0; p < 48; p++) {
        const x = rng() * w, y = rng() * h, r = 20 + rng() * 48;
        const gr = g.createRadialGradient(x, y, 4, x, y, r);
        gr.addColorStop(0, rng() < 0.5 ? 'rgba(72,148,38,0.28)' : 'rgba(38,94,20,0.28)');
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr;
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
      // Brizna fibrosa fina estilo Roblox Grass Material
      const cols = ['#2b6616', '#35781c', '#459425', '#52a32d', '#245812'];
      for (let i = 0; i < 16000; i++) {
        const x = rng() * w, y = rng() * h;
        g.fillStyle = cols[(rng() * cols.length) | 0];
        g.fillRect(x, y, 1.4, 2.2 + rng() * 2.8);
      }
    }, 18, 18, true);

    const grassBump = makeCanvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#7e7e7e';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) {
        const v = (80 + rng() * 110) | 0;
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(rng() * w, rng() * h, 1.6, 2.5);
      }
    }, 18, 18, false);

    const dirtColor = makeCanvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#927955';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 4500; i++) {
        g.fillStyle = rng() < 0.5 ? 'rgba(98,74,46,0.22)' : 'rgba(205,182,138,0.18)';
        g.fillRect(rng() * w, rng() * h, 1.5 + rng() * 2.5, 1.5 + rng() * 2.5);
      }
    }, 4, 4, true);

    const barkColor = makeCanvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#5c3c24';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 320; i++) {
        const x = rng() * w, y = rng() * h;
        g.fillStyle = rng() < 0.5 ? 'rgba(42,24,12,0.34)' : 'rgba(128,88,52,0.22)';
        g.fillRect(x, y, 2 + rng() * 4, 14 + rng() * 34);
      }
    }, 1, 2, true);

    const leafColor = makeCanvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#36751d';
      g.fillRect(0, 0, w, h);
      const cols = ['#285a14', '#316a1a', '#428725', '#4f992c', '#234f11'];
      for (let i = 0; i < 4200; i++) {
        g.fillStyle = cols[(rng() * cols.length) | 0];
        g.fillRect(rng() * w, rng() * h, 2 + rng() * 3, 2 + rng() * 3);
      }
    }, 2, 2, true);

    const rockColor = makeCanvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#5a6068';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 3600; i++) {
        g.fillStyle = rng() < 0.5 ? 'rgba(34,38,44,0.25)' : 'rgba(138,146,156,0.20)';
        g.fillRect(rng() * w, rng() * h, 2 + rng() * 4, 1.5 + rng() * 3.5);
      }
    }, 3, 3, true);

    const cliffBump = makeCanvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 3000; i++) {
        const v = (75 + rng() * 115) | 0;
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(rng() * w, rng() * h, 3 + rng() * 6, 2 + rng() * 5);
      }
    }, 3, 3, false);

    // 2. Materiales PBR principales
    const plazaMat = new THREE.MeshStandardMaterial({
      map: concreteColor, bumpMap: concreteBump, bumpScale: 0.055,
      roughness: 0.88, metalness: 0.04
    });
    const walkMat = new THREE.MeshStandardMaterial({
      map: walkColor, bumpMap: concreteBump, bumpScale: 0.04,
      roughness: 0.90, metalness: 0.03
    });
    const stepMat = new THREE.MeshStandardMaterial({
      map: walkColor, color: 0xbac0c8, bumpMap: concreteBump, bumpScale: 0.05,
      roughness: 0.86, metalness: 0.05
    });
    const stepDarkMat = new THREE.MeshStandardMaterial({
      map: walkColor, color: 0x9aa1aa, bumpMap: concreteBump, bumpScale: 0.05,
      roughness: 0.88, metalness: 0.05
    });
    const grassMat = new THREE.MeshStandardMaterial({
      map: grassColor, bumpMap: grassBump, bumpScale: 0.05,
      roughness: 0.94, metalness: 0.0
    });
    const dirtMat = new THREE.MeshStandardMaterial({
      map: dirtColor, roughness: 0.96, metalness: 0.0
    });
    const rockMat = new THREE.MeshStandardMaterial({
      map: rockColor, bumpMap: cliffBump, bumpScale: 0.09,
      roughness: 0.92, metalness: 0.04
    });
    const barkMat = new THREE.MeshStandardMaterial({
      map: barkColor, roughness: 0.92, metalness: 0.02
    });
    const leafMat = new THREE.MeshStandardMaterial({
      map: leafColor, bumpMap: grassBump, bumpScale: 0.045,
      roughness: 0.86, metalness: 0.02
    });
    const bushMat = new THREE.MeshStandardMaterial({
      map: leafColor, color: 0xc2d8b4, bumpMap: grassBump, bumpScale: 0.04,
      roughness: 0.88, metalness: 0.01
    });
    const wallMat = new THREE.MeshStandardMaterial({
      map: walkColor, color: 0xafb5be, bumpMap: concreteBump, bumpScale: 0.05,
      roughness: 0.86, metalness: 0.06
    });
    const trimMat = new THREE.MeshStandardMaterial({
      map: rockColor, color: 0x949ba4, roughness: 0.82, metalness: 0.1
    });

    const mkBox = (w, h, d, mat, x, y, z, shadow = true) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.receiveShadow = true;
      if (shadow) m.castShadow = true;
      m.updateMatrix();
      m.matrixAutoUpdate = false;
      scene.add(m);
      return m;
    };

    // 3. Cancha central de Battlegrounds (y = 0) y paseos perimetrales (y = -0.34)
    const plaza = mkBox(56, 0.36, 56, plazaMat, 0, -0.18, 0, false);

    // 2 escalones continuos rodeando toda la plaza central
    mkBox(58.4, 0.24, 58.4, stepMat, 0, -0.22, 0, false);
    mkBox(60.8, 0.24, 60.8, stepDarkMat, 0, -0.34, 0, false);

    // Paseo de concreto circundante + anillo exterior de césped + sub-suelo horizonte
    mkBox(84, 0.24, 84, walkMat, 0, -0.46, 0, false);
    mkBox(280, 0.4, 280, grassMat, 0, -0.60, 0, false);

    // 4 praderas cuadradas en las esquinas exteriores e islotes verdes alrededor del paseo
    const addLawnStrip = (x, z, w, d) => {
      mkBox(w, 0.26, d, grassMat, x, -0.35, z, false);
      // Borde de cemento limpio
      mkBox(w + 0.6, 0.18, 0.4, stepMat, x, -0.37, z - d * 0.5, false);
      mkBox(w + 0.6, 0.18, 0.4, stepMat, x, -0.37, z + d * 0.5, false);
    };
    addLawnStrip(0, -56, 86, 20);
    addLawnStrip(0, 56, 86, 20);
    addLawnStrip(-56, 0, 20, 92);
    addLawnStrip(56, 0, 20, 92);

    // Parches de tierra batida junto al borde de la plaza (como las referencias de TSG)
    [
      [-18, -42.5, 5.2, 4.2], [-9, -42.5, 4.0, 3.6], [13, -42.5, 5.5, 4.0],
      [-21, 42.5, 5.4, 3.8], [16, 42.5, 4.8, 4.0],
      [-43, -14, 4.0, 5.4], [-43, 19, 3.8, 4.8],
      [43, -18, 4.2, 5.0], [43, 14, 4.0, 5.2]
    ].forEach(([x, z, w, d]) => {
      const patch = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), dirtMat);
      patch.position.set(x, -0.22, z);
      patch.receiveShadow = true;
      patch.updateMatrix();
      patch.matrixAutoUpdate = false;
      scene.add(patch);
    });

    // Rocas grises facetadas incrustadas en el césped
    const rockGeo = new THREE.DodecahedronGeometry(1.0, 0);
    [
      [-34, -46, 2.2, 0.75, 1.5, 0.3], [36, -45, 2.4, 0.85, 1.7, 1.1],
      [-47, -28, 2.0, 0.7, 1.6, 0.8], [46, 26, 2.3, 0.8, 1.8, 2.1],
      [-32, 46, 2.6, 0.9, 1.7, 1.5], [28, 46, 1.9, 0.65, 1.4, 0.4]
    ].forEach(([x, z, sx, sy, sz, ry]) => {
      const r = new THREE.Mesh(rockGeo, rockMat);
      r.position.set(x, -0.18, z);
      r.rotation.set(0.15, ry, 0.1);
      r.scale.set(sx, sy, sz);
      r.castShadow = true;
      r.receiveShadow = true;
      r.updateMatrix();
      r.matrixAutoUpdate = false;
      scene.add(r);
    });

    // 4. Muros arquitectónicos limpios para Wall-Combo (misma silueta limpia de plaza)
    const walls = [
      { x: 0, z: -27.2, w: 14, d: 1.6, h: 4.8 },
      { x: -27.2, z: 0, w: 1.6, d: 16, h: 4.8 },
      { x: 27.2, z: 0, w: 1.6, d: 16, h: 4.8 },
      { x: -19.5, z: -20.5, w: 3.0, d: 3.0, h: 6.2 },
      { x: 19.5, z: -20.5, w: 3.0, d: 3.0, h: 6.2 }
    ];
    for (const w of walls) {
      mkBox(w.w, w.h, w.d, wallMat, w.x, w.h * 0.5, w.z, true);
      // Moldura superior y zócalo inferior biselados
      mkBox(w.w + 0.32, 0.36, w.d + 0.32, trimMat, w.x, w.h + 0.18, w.z, true);
      mkBox(w.w + 0.24, 0.34, w.d + 0.24, trimMat, w.x, 0.17, w.z, true);
      CITY_PLAN.push({ x: w.x, z: w.z, w: w.w, d: w.d, h: w.h, color: '#9aa0a8' });
      COL.push({ x: w.x, z: w.z, hx: w.w * 0.5, hz: w.d * 0.5, h: w.h });
    }

    // 5. Árboles estilo Roblox Battlegrounds (tronco ahusado + cubos de copa rotados + sombra nítida)
    function addTsbTree(x, yBase, z, sc = 1.0) {
      const grp = new THREE.Group();
      grp.position.set(x, yBase, z);
      grp.rotation.y = rng() * Math.PI * 2;
      const trunkH = (5.4 + rng() * 1.6) * sc;
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42 * sc, 0.72 * sc, trunkH, 7),
        barkMat
      );
      trunk.position.y = trunkH * 0.5;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      grp.add(trunk);

      // Base de raíz ancha
      const root = new THREE.Mesh(new THREE.CylinderGeometry(0.68 * sc, 1.08 * sc, 1.1 * sc, 6), barkMat);
      root.position.y = 0.55 * sc;
      root.castShadow = true;
      root.receiveShadow = true;
      grp.add(root);

      // Clusters de follaje en cubos rotados (como los árboles reales de TSG)
      const blobs = [
        [0, trunkH + 1.05 * sc, 0, 3.6, 3.1, 3.5, 0.12, 0.4, 0.08],
        [-1.35 * sc, trunkH + 0.3 * sc, 0.9 * sc, 2.9, 2.5, 2.8, 0.22, 0.9, -0.18],
        [1.45 * sc, trunkH + 0.45 * sc, 0.65 * sc, 2.8, 2.6, 2.7, -0.18, -0.6, 0.22],
        [0.1 * sc, trunkH + 0.35 * sc, -1.45 * sc, 3.0, 2.6, 2.7, 0.25, 1.1, 0.14],
        [0.4 * sc, trunkH + 2.15 * sc, 0.2 * sc, 2.5, 2.2, 2.4, -0.15, 0.7, 0.16]
      ];
      for (const [bx, by, bz, bw, bh, bd, rx, ry, rz] of blobs) {
        const lm = new THREE.Mesh(new THREE.BoxGeometry(bw * sc, bh * sc, bd * sc), leafMat);
        lm.position.set(bx, by, bz);
        lm.rotation.set(rx, ry, rz);
        lm.castShadow = true;
        lm.receiveShadow = true;
        grp.add(lm);
      }
      grp.updateMatrixWorld(true);
      scene.add(grp);
    }

    function addBush(x, yBase, z, sc = 1.0) {
      const grp = new THREE.Group();
      grp.position.set(x, yBase, z);
      for (let i = 0; i < 3; i++) {
        const s = (1.15 + rng() * 0.65) * sc;
        const m = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.78, s), bushMat);
        m.position.set((i - 1) * 0.65 * sc, s * 0.32, (rng() - 0.5) * 0.5 * sc);
        m.rotation.set((rng() - 0.5) * 0.4, rng() * Math.PI, (rng() - 0.5) * 0.4);
        m.castShadow = true;
        m.receiveShadow = true;
        grp.add(m);
      }
      scene.add(grp);
    }

    const treeSpots = [
      [-46, -42, 1.08], [-32, -48, 0.96], [-16, -49, 1.12], [-2, -52, 1.02], [14, -49, 1.14], [30, -48, 0.98], [46, -44, 1.05],
      [-52, -26, 1.06], [-50, -8, 1.16], [-52, 12, 1.02], [-49, 30, 1.08],
      [52, -24, 1.04], [50, -4, 1.15], [52, 16, 1.00], [49, 32, 1.10],
      [-42, 48, 1.05], [-20, 50, 1.12], [6, 51, 1.06], [26, 49, 1.00], [44, 46, 1.08],
      [-64, -56, 1.24], [64, -56, 1.20], [-64, 56, 1.18], [64, 56, 1.22]
    ];
    for (const [tx, tz, sc] of treeSpots) {
      addTsbTree(tx, -0.24, tz, sc);
      if (rng() < 0.72) addBush(tx + (rng() - 0.5) * 3.6, -0.24, tz + (rng() > 0.5 ? 2.1 : -2.1), 0.9 + rng() * 0.35);
    }

    // 6. Acantilados rocosos escalonados en el fondo del parque (estilo SmoothTerrain de Roblox)
    const cliffRings = [
      [-74, -68, 28, 17, 18], [-44, -76, 30, 22, 16], [42, -76, 32, 20, 16], [76, -66, 26, 18, 18],
      [-78, -28, 18, 21, 30], [-78, 22, 18, 18, 32],
      [78, -26, 18, 20, 30], [78, 26, 18, 19, 32],
      [-58, 76, 32, 17, 18], [56, 76, 34, 18, 18]
    ];
    for (const [cx, cz, cw, ch, cd] of cliffRings) {
      mkBox(cw, ch, cd, rockMat, cx, ch * 0.5 - 0.6, cz, true);
      // Contra-fuerte rocoso escalonado para silueta orgánica
      const stepW = cw * 0.56, stepH = ch * 0.52, stepD = cd * 0.54;
      mkBox(stepW, stepH, stepD, rockMat, cx + (cx < 0 ? 4.2 : -4.2), stepH * 0.5 - 0.5, cz + (cz < 0 ? 3.5 : -3.5), true);
      // Tapa verde de césped sobre ambos escalones del acantilado
      mkBox(cw + 0.6, 1.35, cd + 0.6, grassMat, cx, ch - 0.55, cz, true);
      mkBox(stepW + 0.4, 1.0, stepD + 0.4, grassMat, cx + (cx < 0 ? 4.2 : -4.2), stepH - 0.45, cz + (cz < 0 ? 3.5 : -3.5), true);
      if (rng() < 0.7) addBush(cx, ch + 0.1, cz, 1.35);
    }

    // 7. Rascacielos variados de Roblox (cristal oscuro con marcos, torres blancas con ventanales, azoteas)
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
          const lit = rng() < 0.16;
          g.fillStyle = lit ? '#8fa5b8' : '#2f3742';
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

    const bldgMats = [
      new THREE.MeshStandardMaterial({ map: winLightTex, roughness: 0.56, metalness: 0.14 }),
      new THREE.MeshStandardMaterial({ map: winGlassTex, roughness: 0.26, metalness: 0.36 }),
      new THREE.MeshStandardMaterial({ map: winLightTex, color: 0x8f99a4, roughness: 0.52, metalness: 0.18 })
    ];
    const roofTrimMat = new THREE.MeshStandardMaterial({ color: 0x4b535e, roughness: 0.8, metalness: 0.12 });

    const skyline = [
      [-64, -104, 24, 62, 22, 0], [-28, -110, 26, 86, 24, 1], [6, -112, 28, 96, 24, 0], [42, -108, 25, 78, 22, 2], [78, -98, 24, 58, 22, 1],
      [-98, -72, 22, 68, 24, 2], [-104, -36, 24, 84, 26, 1], [-106, 4, 24, 72, 26, 0], [-102, 42, 24, 60, 24, 1],
      [98, -70, 22, 66, 24, 1], [104, -32, 24, 88, 26, 0], [106, 8, 24, 74, 26, 2], [100, 46, 24, 62, 24, 1],
      [-68, 102, 24, 60, 22, 2], [-30, 108, 26, 80, 24, 1], [8, 110, 26, 74, 24, 0], [46, 106, 24, 66, 22, 2],
      [-48, -138, 30, 112, 28, 1], [24, -142, 32, 118, 28, 2], [74, -132, 26, 92, 26, 0]
    ];
    for (const [bx, bz, bw, bh, bd, mi] of skyline) {
      const m = bldgMats[mi % bldgMats.length];
      mkBox(bw, bh, bd, m, bx, bh * 0.5 - 0.6, bz, false);
      // Pretil + bloque de azotea mecánica para romper siluetas cuadradas
      mkBox(bw + 0.8, 1.4, bd + 0.8, roofTrimMat, bx, bh - 0.1, bz, false);
      mkBox(bw * 0.42, 4.2, bd * 0.42, roofTrimMat, bx + (rng() - 0.5) * 3, bh + 1.8, bz + (rng() - 0.5) * 3, false);
    }

    // 8. LABORATORIO DE ANIMACIONES Y FÍSICA (solo test=1): estaciones con letrero en el piso para probar cada animación del peleador
    //    - ESCALERA: subir/bajar escalones · SALTOS: plataformas de 1.5, 3, 6 y 12 m (salto, caída, aterrizaje normal y duro)
    //    - PISTA: 48 m con marcas cada 4 m para medir caminar, correr y dash · MURO DE REBOTE: pared para Wall-Combo y choques
    //    - PLACAS: al pisarlas lanzan una prueba de física (ragdoll volando, ragdoll bajo, golpe aleatorio, guardia rota, aturdimiento).
    //      La lógica de las placas vive en js/mundo/arena_pruebas_lab.js (lee window.CF_LAB_PADS).
    const labMat = new THREE.MeshStandardMaterial({ color: 0x59616c, roughness: 0.78, metalness: 0.1 });
    const labTop = new THREE.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.7, metalness: 0.05 });
    const signTex = (txt, col = '#ffe14d', w = 512, h = 128) => {
      const t = makeCanvasTex(w, h, g => {
        g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(12,14,20,0.78)'; g.fillRect(0, 0, w, h);
        g.strokeStyle = col; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10);
        g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
        const lines = String(txt).split('\n'); let px = 52; g.font = 'bold ' + px + 'px system-ui,Arial';
        for (const l of lines) { const mw = g.measureText(l).width; if (mw > w - 40) px = Math.min(px, Math.floor(px * (w - 40) / mw)); g.font = 'bold ' + px + 'px system-ui,Arial'; }   // el texto se achica hasta caber
        g.font = 'bold ' + px + 'px system-ui,Arial'; lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * (px + 6)));
      }, 1, 1, true);
      return t;
    };
    const floorSign = (txt, x, z, sw = 7, sh = 1.75, rotY = 0, col) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: signTex(txt, col), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      m.rotation.x = -Math.PI / 2; m.rotation.z = rotY; m.position.set(x, 0.035, z); scene.add(m); return m;
    };
    const solidBox = (w, h, d, mat, x, z, y0 = 0) => {
      mkBox(w, h, d, mat, x, y0 + h * 0.5, z, true);
      COL.push({ x, z, hx: w * 0.5, hz: d * 0.5, h: y0 + h });
      CITY_PLAN.push({ x, z, w, d, h: y0 + h, color: '#9aa0a8' });
    };
    // 8a. escalera (15 peldaños de 0.3 m) y rampa de peldaños bajos
    for (let i = 0; i < 12; i++) solidBox(2.6, 0.3 * (i + 1), 1.0, labMat, 14 + i * 1.0, 20, 0);
    solidBox(4, 3.6, 4, labTop, 28, 20, 0);
    floorSign('ESCALERA\n12 peldaños · 0.3 m', 20, 22.4, 7, 1.75);
    // 8b. torres de salto
    [[-14, 1.5], [-19, 3], [-24, 6], [-29, 12]].forEach(([x, h]) => {
      solidBox(3.6, h, 3.6, labTop, x, 20, 0);
      floorSign(h + ' m', x, 23.4, 3.6, 1.1, 0, '#7df9ff');
    });
    floorSign('SALTOS Y CAÍDAS\n1.5 · 3 · 6 · 12 m', -21.5, 16.6, 8.5, 1.75, 0, '#7df9ff');
    // 8c. pista de velocidad: marcas cada 4 m en x∈[-24,24]
    for (let i = 0; i <= 12; i++) {
      const x = -24 + i * 4;
      const mk = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 3.2), new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xffe14d : 0xe8ecf2, polygonOffset: true, polygonOffsetFactor: -2 }));
      mk.rotation.x = -Math.PI / 2; mk.position.set(x, 0.03, 10); scene.add(mk);
      if (i % 3 === 0) floorSign(String((i * 4)) + ' m', x, 12.6, 2.2, .7, 0, '#ffe14d');
    }
    floorSign('PISTA · 48 m\ncaminar · correr · dash', 0, 7.2, 8.5, 1.75, 0, '#ffe14d');
    // 8d. muro de rebote (choques, wall-combo) y zona de placas
    solidBox(10, 4.2, 1.2, wallMat, 0, 29.4, 0);
    floorSign('MURO DE REBOTE', 0, 27.4, 8, 1.4, 0, '#ff8a4d');
    const padDefs = [
      ['LANZAR\nragdoll volando', 'launch', -20, 0, '#ff4d6a'],
      ['TROPEZAR\nragdoll bajo', 'trip', -15, 0, '#ff9f4d'],
      ['GOLPE\nanimación de daño', 'hit', -10, 0, '#ffe14d'],
      ['GUARDIA ROTA\naturdido', 'gbreak', 10, 0, '#c04dff'],
      ['MAREO\nstun largo', 'stun', 15, 0, '#4dd2ff'],
      ['CAÍDA K.O.\nen el piso', 'knock', 20, 0, '#7dff6a'],
    ];
    window.CF_LAB_PADS = [];
    for (const [txt, kind, x, z, col] of padDefs) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.08, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color(col) }));
      disc.position.set(x, 0.05, z); scene.add(disc);
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.55, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.07, z); scene.add(ring);
      floorSign(txt, x, z + 2.7, 3.4, 1.15, 0, col);
      window.CF_LAB_PADS.push({ x, z, kind, r: 1.3 });
    }
    floorSign('PLACAS DE FÍSICA · pisa una para probar ragdoll, golpes y estados', -2.5, -3.4, 12, 1.2, 0, '#ffffff');

    // Referencia requerida por atmósfera y título para posicionamiento solar
    const sunDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff6c4, fog: false })
    );
    sunDisc.position.set(120, 140, 70);
    sunDisc.visible = false;
    scene.add(sunDisc);
    CITY.sunDisc = sunDisc;

    // Guardamos una referencia limpia de suelo de plaza y desbloqueamos navegación
    plaza.userData.isPlazaFloor = true;
    SPAWN_POINTS.length = 0;
    SPAWN_POINTS.push(
      { x: 0, z: 6 },
      { x: -12, z: -12 },
      { x: 12, z: -12 },
      { x: 0, z: 18 },
      { x: -16, z: 12 },
      { x: 16, z: 12 }
    );
    // Luz de relleno propia de la arena: con las luces fisicas de THREE el concreto y los edificios (MeshStandard) quedaban oscuros y apagados.
    // Cada material con textura suma un poco de su propio color (emisivo suave), como el relleno que ya tienen los materiales toon del resto del juego.
    const rellenados = new Set();
    scene.traverse(o => {
      if (!o.isMesh) return;
      for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
        if (!m || !m.isMeshStandardMaterial || !m.map || m.emissiveMap || rellenados.has(m)) continue;
        rellenados.add(m); m.emissiveMap = m.map; m.emissive.setRGB(1, 1, 1); m.emissiveIntensity = 0.7; m.needsUpdate = true;
      }
    });
    colMarkDirty();
  };
})(window);
