/* =============================================================================
   EMISOR ESTILO ROBLOX (ParticleEmitter) — js/graficos/emisor_rbx.js
   -----------------------------------------------------------------------------
   Reproduce la semántica de los ParticleEmitter de Roblox con la que están hechos
   los VFX "tipo TSB" (estudiado de un .rbxl de packs de VFX de la comunidad):
     · cada efecto = 4-10 emisores apilados en un mismo punto, disparados de golpe
       con :Emit(EmitCount) y un EmitDelay por capa (no con Rate continuo)
     · Size / Transparency son curvas (NumberSequence) con "envelope" aleatorio
     · Orientation: 0 mira a la cámara · 1 mira a la cámara con arriba fijo ·
       2 paralela a la velocidad (rayas) · 3 perpendicular a la velocidad (anillos)
     · Drag = pierde la mitad de la velocidad cada 1/Drag s (salen disparadas y frenan)
     · Squash < 0 estira a lo alto, > 0 aplasta · LightEmission 1 = brillo aditivo
     · Flipbook 2x2 / 4x4 / 8x8 en modo OneShot (los cuadros duran toda la vida)
   Las texturas NO se copian de Roblox: se dibujan aquí en canvas con el mismo papel
   (anillo, media luna, viento, humo, fuego, chispa, rayo, grieta...).
   Recetas en studs de Roblox; K las pasa a unidades del juego.
   ============================================================================= */
window.CF_GRAFICOS = window.CF_GRAFICOS || {};
window.CF_GRAFICOS.crearEmisorRbx = function (D) {
  const { scene, camera } = D;
  const V3 = THREE.Vector3;
  const K = 0.42;                 // 1 stud de Roblox -> unidades del juego (personaje ~2.2u vs ~5 studs)
  const MAX_BASE = 700;
  // presupuesto según la calidad (js/graficos/rendimiento.js): Ultra 1.3 · Alta 1 · ... · Ultra baja 0.2
  const FX = () => { const P = window.CF_PERF; return P ? Math.max(0.15, Math.min(1.4, P.STATE.fx)) : 1; };
  const MAXN = () => Math.round(MAX_BASE * FX());
  const LIVE = [];
  // Cada partícula es un objeto liviano (posición/rotación/escala + color/opacidad/cuadro) que NO está en la escena.
  // Al final de update() se vuelcan todas en lotes InstancedMesh: un draw call por (textura, mezcla, orden) en vez de
  // uno por partícula (en peleas con bots había 60-150 draw calls solo de partículas).
  const POOL = [];
  function proxyMat() {
    return { color: new THREE.Color(1, 1, 1), opacity: 1, map: null, blending: THREE.NormalBlending,
      copy(b) { this.blending = b.blending; this.color.setRGB(1, 1, 1); this.opacity = 1; this.map = null; return this; } };
  }
  function takeMesh() {
    let m = POOL.pop();
    if (!m) { m = new THREE.Object3D(); m.material = proxyMat(); m.userData.fo = [0, 0]; m.userData.cols = 1; }
    m.userData.fo[0] = m.userData.fo[1] = 0;
    return m;
  }
  function freeMesh(m) { m.visible = false; POOL.push(m); }
  // ---- lotes instanciados
  const VS = `attribute vec4 iCol; attribute vec4 iUv; varying vec2 vUv; varying vec4 vCol;
    void main(){ vUv = uv * iUv.zw + iUv.xy; vCol = iCol;
      #ifdef USE_INSTANCING
      gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      #else
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      #endif
    }`;
  const FS = `uniform sampler2D map; uniform float uBoost; varying vec2 vUv; varying vec4 vCol;
    void main(){ vec4 t = texture2D(map, vUv); vec3 rgb = t.rgb * vCol.rgb * uBoost; gl_FragColor = vec4(rgb, t.a * vCol.a); gl_FragColor = linearToOutputTexel(gl_FragColor); }`;
  const BATCH = new Map();
  function batchFor(tex, add, ro) {
    const key = tex.uuid + (add ? 'a' : 'n') + ro;
    let b = BATCH.get(key);
    if (!b) {
      b = { tex, add, ro, cap: 0, mesh: null, list: [],
        mat: new THREE.ShaderMaterial({ uniforms: { map: { value: tex }, uBoost: { value: add ? 1.28 : 1.0 } }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false,
          side: THREE.DoubleSide, fog: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }) };
      BATCH.set(key, b);
    }
    return b;
  }
  function ensureCap(b, n) {
    if (b.cap >= n) return;
    let cap = Math.max(32, b.cap * 2); while (cap < n) cap *= 2;
    if (b.mesh) { scene.remove(b.mesh); b.mesh.geometry.dispose(); }
    const g = new THREE.BufferGeometry();
    g.setIndex(GEO.index); g.setAttribute('position', GEO.attributes.position); g.setAttribute('uv', GEO.attributes.uv);
    g.setAttribute('iCol', new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('iUv', new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage));
    const mesh = new THREE.InstancedMesh(g, b.mat, cap);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false; mesh.renderOrder = b.ro; mesh.count = 0; mesh.visible = false;
    if (window.CF_PERF) window.CF_PERF.estatico(mesh);   // sin hijos: no hace falta recorrerlo oculto
    scene.add(mesh); b.mesh = mesh; b.cap = cap;
  }
  function flush() {
    const cp = camera && camera.position;
    const FADE_S = 36, FADE_E = 62, FADE_S2 = FADE_S * FADE_S, FADE_E2 = FADE_E * FADE_E, FADE_SPAN = FADE_E - FADE_S;
    for (const b of BATCH.values()) b.list.length = 0;
    for (let i = 0; i < LIVE.length; i++) {
      const m = LIVE[i].m;
      if (!m.visible || !m.material.map) continue;
      let fade = 1;
      if (cp) {
        const dx = m.position.x - cp.x, dy = m.position.y - cp.y, dz = m.position.z - cp.z;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= FADE_E2) continue;
        if (d2 > FADE_S2) {
          const t = (Math.sqrt(d2) - FADE_S) / FADE_SPAN;
          fade = 1 - t * t * (3 - 2 * t);
          if (fade <= 0.02) continue;
        }
      }
      m.userData._dfade = fade;
      batchFor(m.material.map, m.material.blending === THREE.AdditiveBlending, m.renderOrder).list.push(m);
    }
    for (const b of BATCH.values()) {
      const n = b.list.length;
      if (!n) { if (b.mesh) { b.mesh.count = 0; b.mesh.visible = false; } continue; }
      ensureCap(b, n);
      const mesh = b.mesh, C = mesh.geometry.attributes.iCol, U = mesh.geometry.attributes.iUv, ca = C.array, ua = U.array;
      for (let i = 0; i < n; i++) {
        const m = b.list[i], c = m.material.color, fo = m.userData.fo, k = 1 / (m.userData.cols || 1), j = i * 4;
        m.updateMatrix(); mesh.setMatrixAt(i, m.matrix);
        ca[j] = c.r; ca[j + 1] = c.g; ca[j + 2] = c.b; ca[j + 3] = m.material.opacity * (m.userData._dfade != null ? m.userData._dfade : 1);
        ua[j] = fo[0]; ua[j + 1] = fo[1]; ua[j + 2] = k; ua[j + 3] = k;
      }
      mesh.count = n; mesh.visible = true;
      mesh.instanceMatrix.needsUpdate = true; C.needsUpdate = true; U.needsUpdate = true;
    }
  }
  const GEO = new THREE.PlaneGeometry(1, 1);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const R = v => Array.isArray(v) ? rnd(v[0], v[1]) : (v || 0);

  // ---------------------------------------------------------------- texturas
  const TEX = {};
  function canvasTex(key, size, cols, draw) {
    if (TEX[key]) return TEX[key];
    const c = document.createElement('canvas'); c.width = c.height = size * cols;
    const x = c.getContext('2d');
    const n = cols * cols;
    for (let i = 0; i < n; i++) {
      x.save(); x.translate((i % cols) * size, Math.floor(i / cols) * size);
      x.beginPath(); x.rect(0, 0, size, size); x.clip();
      draw(x, size, i / Math.max(1, n - 1), i);
      x.restore();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace || t.colorSpace;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    // Carga la versión anime de alta resolución de assets/vfx_dibujadas/<key>.png en cuanto esté lista
    const img = new Image();
    img.onload = () => { t.image = img; t.needsUpdate = true; };
    img.src = 'assets/vfx_dibujadas/' + key + '.png';
    return (TEX[key] = { tex: t, cols });
  }
  let seed = 7; const sr = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const W = '#ffffff';
  const T = {
    glow: () => canvasTex('glow', 256, 1, (x, S) => {
      const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.92)'); g.addColorStop(.45, 'rgba(255,255,255,.35)'); g.addColorStop(.78, 'rgba(255,255,255,.06)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, S, S);
    }),
    // anillo de choque nítido (borde duro afuera, se desvanece hacia adentro)
    ring: () => canvasTex('ring', 256, 1, (x, S) => {
      const g = x.createRadialGradient(S / 2, S / 2, S * .30, S / 2, S / 2, S * .48);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.7, 'rgba(255,255,255,.55)'); g.addColorStop(.93, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, S, S);
    }),
    // media luna anime (viento cortante): grueso en el centro, puntas afiladas
    crescent: () => canvasTex('crescent', 256, 1, (x, S) => {
      const c = S / 2; x.fillStyle = W;
      x.beginPath(); x.arc(c, c, S * .46, Math.PI * 1.05, Math.PI * 1.95, false);
      x.bezierCurveTo(S * .80, S * .30, S * .20, S * .30, c + Math.cos(Math.PI * 1.05) * S * .46, c + Math.sin(Math.PI * 1.05) * S * .46);
      x.fill();
      x.globalCompositeOperation = 'destination-out';
      const g = x.createLinearGradient(0, S * .05, 0, S * .4); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.65)');
      x.fillStyle = g; x.fillRect(0, 0, S, S);
    }),
    halfring: () => canvasTex('halfring', 256, 1, (x, S) => {
      const c = S / 2; x.strokeStyle = W; x.lineCap = 'round';
      for (let k = 0; k < 3; k++) { x.globalAlpha = 1 - k * .3; x.lineWidth = S * (.05 - k * .012); x.beginPath(); x.arc(c, c, S * (.44 - k * .05), Math.PI * (1.0 + k * .08), Math.PI * (1.9 - k * .1)); x.stroke(); }
    }),
    // viento en espiral (trazos curvos que se afinan)
    wind: () => canvasTex('wind', 256, 1, (x, S) => {
      const c = S / 2; seed = 11; x.strokeStyle = W; x.lineCap = 'round';
      for (let k = 0; k < 5; k++) {
        const r = S * (.2 + sr() * .26), a0 = sr() * 6.28, len = 1.2 + sr() * 1.6;
        for (let j = 0; j < 12; j++) {
          const u = j / 12; x.globalAlpha = Math.sin(u * Math.PI) * .9; x.lineWidth = S * .03 * Math.sin(u * Math.PI) + 1;
          x.beginPath(); x.arc(c, c, r, a0 + u * len, a0 + (u + 1 / 12) * len + .02); x.stroke();
        }
      }
    }),
    // humo anime 4x4: bolitas con sombra plana que se deshacen (OneShot)
    smoke4: () => canvasTex('smoke4', 128, 4, (x, S, u, i) => {
      seed = 31; const c = S / 2, n = 7, er = u;
      for (let k = 0; k < n; k++) {
        const a = sr() * 6.28, d = S * (.08 + sr() * .16) * (1 + u * .4), r = S * (.16 + sr() * .1) * (1 - er * .65);
        const px = c + Math.cos(a) * d, py = c + Math.sin(a) * d;
        if (r <= 1) continue;
        x.fillStyle = '#ffffff'; x.beginPath(); x.arc(px, py, r, 0, 6.28); x.fill();
        x.fillStyle = 'rgba(150,150,160,1)'; x.beginPath(); x.arc(px + r * .25, py + r * .3, r * .7, 0, 6.28); x.fill();
      }
      x.globalCompositeOperation = 'destination-out';      // erosión: agujeros que crecen
      seed = 77 + i;
      for (let k = 0; k < 14 * u; k++) { x.beginPath(); x.arc(sr() * S, sr() * S, S * (.04 + u * .12) * sr(), 0, 6.28); x.fill(); }
    }),
    // bola de fuego 4x4 (centro blanco, borde naranja que el color del emisor tiñe)
    fire4: () => canvasTex('fire4', 128, 4, (x, S, u, i) => {
      seed = 5; const c = S / 2;
      for (let k = 0; k < 9; k++) {
        const a = sr() * 6.28, d = S * .12 * sr() * (1 + u), r = S * (.22 - u * .12) * (.6 + sr() * .5);
        const g = x.createRadialGradient(c + Math.cos(a) * d, c + Math.sin(a) * d - u * S * .1, 0, c + Math.cos(a) * d, c + Math.sin(a) * d - u * S * .1, Math.max(1, r));
        g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.55, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.fillRect(0, 0, S, S);
      }
      x.globalCompositeOperation = 'destination-out'; seed = 99 + i;
      for (let k = 0; k < 18 * u; k++) { x.beginPath(); x.arc(sr() * S, sr() * S, S * .1 * u * sr(), 0, 6.28); x.fill(); }
    }),
    // impacto 4x4: estrella dentada que se abre y se rompe en anillo
    impact4: () => canvasTex('impact4', 128, 4, (x, S, u) => {
      seed = 13; const c = S / 2, n = 14, ro = S * (.18 + u * .3), ri = ro * (.35 + u * .5);
      x.fillStyle = W; x.beginPath();
      for (let k = 0; k <= n * 2; k++) { const a = k / (n * 2) * 6.28, r = k % 2 ? ri : ro * (.75 + sr() * .3); x.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); }
      x.fill();
      x.globalCompositeOperation = 'destination-out';
      x.beginPath(); x.arc(c, c, ri * Math.min(1, u * 1.4), 0, 6.28); x.fill();
    }),
    // círculo 4x4: aro grueso que se adelgaza y se corta
    circle4: () => canvasTex('circle4', 128, 4, (x, S, u) => {
      const c = S / 2; x.strokeStyle = W; x.lineWidth = S * .16 * (1 - u) + 1;
      seed = 3; const gaps = Math.floor(u * 6);
      x.beginPath(); x.arc(c, c, S * (.22 + u * .2), 0, 6.28); x.stroke();
      x.globalCompositeOperation = 'destination-out';
      for (let k = 0; k < gaps; k++) { const a = sr() * 6.28; x.beginPath(); x.moveTo(c, c); x.arc(c, c, S, a, a + .35 * u); x.fill(); }
    }),
    // mota redonda de borde suave (chispitas, polvo brillante)
    dot: () => canvasTex('dot', 64, 1, (x, S) => {
      const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(255,255,255,.95)'); g.addColorStop(.7, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, S, S);
    }),
    spark: () => canvasTex('spark', 64, 1, (x, S) => {
      const g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.moveTo(S / 2, 0); x.lineTo(S * .62, S / 2); x.lineTo(S / 2, S); x.lineTo(S * .38, S / 2); x.fill();
    }),
    star: () => canvasTex('star', 128, 1, (x, S) => {
      const c = S / 2; x.fillStyle = W; x.beginPath();
      for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28 - Math.PI / 2, r = k % 2 ? S * .07 : S * .48; x.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); }
      x.fill();
    }),
    bolt: () => canvasTex('bolt', 128, 1, (x, S) => {
      seed = 17; x.strokeStyle = W; x.lineJoin = 'miter';
      for (const [w, al] of [[S * .09, .35], [S * .035, 1]]) {
        x.globalAlpha = al; x.lineWidth = w; x.beginPath(); seed = 17;
        let px = S / 2; x.moveTo(px, 0);
        for (let k = 1; k <= 7; k++) { px = S / 2 + (sr() - .5) * S * .5; x.lineTo(px, k / 7 * S); }
        x.stroke();
      }
    }),
    crack: () => canvasTex('crack', 256, 1, (x, S) => {
      seed = 23; const c = S / 2; x.strokeStyle = W; x.lineCap = 'round';
      for (let k = 0; k < 9; k++) {
        let a = k / 9 * 6.28 + sr() * .4, px = c, py = c, w = S * .035;
        x.beginPath(); x.moveTo(px, py);
        for (let j = 0; j < 6; j++) { a += (sr() - .5) * .8; const l = S * (.04 + sr() * .05); px += Math.cos(a) * l; py += Math.sin(a) * l; x.lineWidth = w; x.lineTo(px, py); w *= .78; }
        x.stroke();
      }
    }),
  };

  // ---------------------------------------------------------------- curvas
  // NumberSequence: [[t, v, env], ...] — el envelope se fija por partícula (u en [-1,1])
  function seqAt(s, t, u) {
    if (typeof s === 'number') return s;
    if (t <= s[0][0]) return s[0][1] + (s[0][2] || 0) * u;
    for (let i = 1; i < s.length; i++) {
      if (t <= s[i][0]) {
        const a = s[i - 1], b = s[i], k = (t - a[0]) / Math.max(1e-6, b[0] - a[0]);
        return a[1] + (b[1] - a[1]) * k + ((a[2] || 0) + ((b[2] || 0) - (a[2] || 0)) * k) * u;
      }
    }
    const l = s[s.length - 1]; return l[1] + (l[2] || 0) * u;
  }
  // curva de crecimiento "explota y frena" de los packs (0 -> v1 con ease-out)
  const out = (v0, v1, p = 2.4) => Array.from({ length: 6 }, (_, i) => { const t = i / 5; return [t, v0 + (v1 - v0) * (1 - Math.pow(1 - t, p))]; });

  // ---------------------------------------------------------------- partículas
  const _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _v = new V3(), _w = new V3(), _z = new V3(), _up = new V3(0, 1, 0);
  function spreadDir(base, sx, sy) {
    const ax = rnd(-sx, sx) * Math.PI / 180, az = rnd(-sy, sy) * Math.PI / 180;
    const d = new V3(0, 1, 0).applyAxisAngle(new V3(1, 0, 0), ax).applyAxisAngle(new V3(0, 0, 1), az);
    _q.setFromUnitVectors(_up, base); return d.applyQuaternion(_q);
  }
  const MAT_CACHE = new Map();
  function baseMat(L) {
    const key = L.tex + '|' + (L.le >= .5 ? 'a' : 'n');
    if (MAT_CACHE.has(key)) return MAT_CACHE.get(key);
    const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false,
      blending: L.le >= .5 ? THREE.AdditiveBlending : THREE.NormalBlending });
    MAT_CACHE.set(key, m); return m;
  }
  // repinta un color con la paleta del personaje: conserva luz, cambia tono (blancos y negros quedan igual)
  const _hsl = {}, _hp = {};
  function retint(c, pal) {
    if (!pal) return c;
    c.getHSL(_hsl); if (_hsl.s < .22) return c;
    new THREE.Color().setRGB(pal[0], pal[1], pal[2]).getHSL(_hp);
    return c.setHSL(_hp.h, Math.max(_hsl.s, _hp.s * .9), _hsl.l);
  }
  function colAt(L, k, out) {
    const s = L.colSeq;
    if (!s) return out;
    let a = s[0], b = s[s.length - 1];
    for (let i = 1; i < s.length; i++) if (k <= s[i][0]) { a = s[i - 1]; b = s[i]; break; }
    const u = b[0] > a[0] ? Math.min(1, Math.max(0, (k - a[0]) / (b[0] - a[0]))) : 0;
    return out.setRGB(a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u);
  }
  function spawn(L, origin, dir, sc, delay, tint, X) {
    if (LIVE.length >= MAXN()) return;
    const TX = (T[L.tex] || T.glow)();
    const m = takeMesh(), mat = m.material;
    mat.copy(baseMat(L));
    const fb = TX.cols > 1;
    mat.map = TX.tex;                       // textura compartida: cada partícula manda su cuadro de la hoja al lote
    m.userData.cols = fb ? TX.cols : 1;
    const base = new THREE.Color().setRGB(...((tint && L.tint) ? tint : (L.col || [1, 1, 1])));
    if (X && X.pal) retint(base, X.pal);
    const gain = (L.le >= .5 ? (L.bright || 1) : 1) * (L.le < 0 ? .55 : 1);
    mat.color.copy(base).multiplyScalar(gain);
    m.renderOrder = 9 + Math.max(-3, Math.min(6, Math.round(L.z || 0))); m.visible = false;
    const pos = origin.clone();
    let d0 = dir;
    if (X && X.box) {                         // emite desde el volumen de la pieza (Box / Sphere / Cylinder / Disc)
      const b = X.box, sh = X.shape || 0;
      let q;
      if (sh === 1) { q = new V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)); if (q.lengthSq() > 1) q.normalize(); q.multiplyScalar(b[0] / 2); }
      else if (sh === 2 || sh === 3) { const a = rnd(0, 6.28), r = Math.sqrt(Math.random()) * b[0] / 2; q = new V3(Math.cos(a) * r, sh === 2 ? rnd(-b[1] / 2, b[1] / 2) : 0, Math.sin(a) * r); }
      else q = new V3(rnd(-b[0] / 2, b[0] / 2), rnd(-b[1] / 2, b[1] / 2), rnd(-b[2] / 2, b[2] / 2));
      if (X.br3) { const r3 = X.br3; q.set(r3[0] * q.x + r3[1] * q.y + r3[2] * q.z, r3[3] * q.x + r3[4] * q.y + r3[5] * q.z, r3[6] * q.x + r3[7] * q.y + r3[8] * q.z); }
      if (X.yaw) q.applyAxisAngle(_up, X.yaw);
      if (sh === 1 && q.lengthSq() > 1e-6) d0 = q.clone().normalize();      // la esfera dispara hacia afuera
      pos.addScaledVector(q, K * sc);
    }
    const d = spreadDir(d0, ...(L.spread || [0, 0]));
    const p = {
      m, L, fb, cols: TX.cols, t: -delay, life: Math.max(.01, R(L.life)), pos,
      vel: d.multiplyScalar(R(L.speed) * K * sc), dir0: d.clone().normalize(),
      rot: R(L.rot) * Math.PI / 180, rs: R(L.rs) * Math.PI / 180,
      us: Math.random() * 2 - 1, ut: Math.random() * 2 - 1, sc, base, gain, pal: X && X.pal,
      frame0: Math.random(),
    };
    if (L.off) p.pos.add(new V3(rnd(-L.off, L.off), rnd(-L.off * .3, L.off * .6), rnd(-L.off, L.off)).multiplyScalar(K * sc));
    LIVE.push(p);
  }
  const _c = new THREE.Color();
  function stepParticle(p, dt) {
    dt *= p.L.ts || 1;
    p.t += dt;
    if (p.t < 0) return true;
    const L = p.L, k = Math.min(1, p.t / p.life);
    if (p.t >= p.life) return false;
    // física: aceleración + drag exponencial (mitad de velocidad cada 1/drag s)
    if (L.acc) p.vel.add(_v.set(L.acc[0], L.acc[1], L.acc[2]).multiplyScalar(K * p.sc * dt));
    if (L.drag) p.vel.multiplyScalar(Math.pow(.5, L.drag * dt));
    p.pos.addScaledVector(p.vel, dt);
    p.rot += p.rs * dt;
    const m = p.m; m.visible = true;
    const size = Math.max(0, seqAt(L.size, k, p.us)) * K * p.sc;
    const tr = Math.min(1, Math.max(0, seqAt(L.tr != null ? L.tr : 0, k, p.ut)));
    m.material.opacity = 1 - tr;
    if (L.colSeq) { colAt(L, k, _c); if (p.pal) retint(_c, p.pal); m.material.color.copy(_c).multiplyScalar(p.gain); }
    // squash conserva el área: -2 -> raya 4 veces más alta que ancha
    const sq = L.sq ? seqAt(L.sq, k, 0) : 0;
    const f = Math.sqrt(Math.pow(2, -sq));
    m.scale.set(size / f, size * f, 1);
    m.position.copy(p.pos);
    if (L.z) m.position.addScaledVector(_w.copy(camera.position).sub(p.pos).normalize(), L.z * K * p.sc);
    // orientación
    const o = L.o || 0;
    if (o === 0) { m.quaternion.copy(camera.quaternion); m.rotateZ(p.rot); }
    else if (o === 1) { m.rotation.set(0, Math.atan2(camera.position.x - p.pos.x, camera.position.z - p.pos.z), p.rot, 'YXZ'); }
    else {
      const vd = p.vel.lengthSq() > 1e-6 ? _v.copy(p.vel).normalize() : _v.copy(p.dir0);
      if (o === 2) {                              // raya paralela a la velocidad, de cara a la cámara
        _z.copy(camera.position).sub(p.pos).normalize();
        _w.crossVectors(vd, _z).normalize(); _z.crossVectors(_w, vd).normalize();
        _m.makeBasis(_w, vd, _z); m.quaternion.setFromRotationMatrix(_m);
      } else {                                    // anillo perpendicular a la velocidad
        m.quaternion.setFromUnitVectors(new V3(0, 0, 1), vd); m.rotateZ(p.rot);
      }
    }
    if (p.fb) {
      // modos de flipbook de Roblox: 0 Loop (a su framerate) · 1 OneShot (toda la vida) · 2 PingPong · 3 Random
      // las hojas del juego tienen 16 cuadros: el avance se mapea a lo que dure la hoja original (4/16/64 cuadros)
      const n = p.cols * p.cols, src = L.fbN || n, mode = L.fbMode != null ? L.fbMode : (L.fbLoop ? 0 : 1);
      let u;
      if (mode === 1) u = k;
      else if (mode === 3) u = p.frame0;
      else {
        const fr = (L.fbLoop || 30) * p.t / src + (L.fbRand ? p.frame0 : 0);
        u = mode === 2 ? 1 - Math.abs((fr % 2) - 1) : fr % 1;
      }
      if (!L.fbN && mode !== 1 && !L.fbLoop) u = .2;          // textura de hoja sin flipbook en Roblox: cuadro fijo
      const f = Math.min(n - 1, Math.floor(u * n));
      const fo = m.userData.fo; fo[0] = (f % p.cols) / p.cols; fo[1] = 1 - (Math.floor(f / p.cols) + 1) / p.cols;
    }
    return true;
  }
  function update(dt) {
    dt = Math.min(dt, 1 / 20);
    for (let i = LIVE.length - 1; i >= 0; i--) {
      const p = LIVE[i];
      if (!stepParticle(p, dt)) {
        freeMesh(p.m);
        LIVE[i] = LIVE[LIVE.length - 1]; LIVE.pop();   // sin splice: O(1)
      }
    }
    flush();
  }

  // ---------------------------------------------------------------- recetas
  // Números tomados de los emisores del pack (Hit wind, HitFX, Boom, Explosion-01,
  // CraterDust, Floor, ChargeFF, elec, blackflashimpact). n = EmitCount, d = EmitDelay.
  const C_ORANGE = [1, .39, 0], C_FIRE = [1, .49, .36], C_DUST = [.69, .69, .69];
  const RECIPES = {
    // golpe con viento: anillos a medias, media luna, destello, espiral y humo que sale disparado
    hitWind: [
      { tex: 'halfring', n: 3, life: [.2, .5], speed: [0, 15], spread: [15, 15], o: 3, rot: [-360, 360], rs: [-100, 355], drag: 5,
        size: [[0, 3, 1.5], [.3, 6.3, 1.5], [1, 8, 1.5]], tr: [[0, .5], [.16, .34], [.5, .74], [1, 1]], tint: 1 },
      { tex: 'crescent', n: 2, life: .7, speed: .35, spread: [15, 15], o: 3, le: 1, rot: [-360, 360], drag: 5,
        size: [[0, 5], [.3, 8], [1, 12]], tr: [[0, .57], [.69, 1], [1, 1]], tint: 1 },
      { tex: 'glow', n: 1, life: .18, o: 0, le: 1, size: out(0, 8), tr: [[0, .69], [.52, .93], [1, 1]], tint: 1 },
      { tex: 'wind', n: 2, life: [.25, .55], o: 3, le: 1, z: .45, rot: [-360, 360], spread: [360, 360], size: [[0, 0, 1], [.2, 4.3, 1.5], [1, 8, 1.5]], tr: [[0, 0], [.63, .92], [1, 1]] },
      { tex: 'smoke4', n: 8, life: [.5, .9], speed: 15, spread: [360, 360], o: 2, z: 2, drag: 5, sq: [[0, -.02], [1, -.64]], size: [[0, 2.6], [1, 5]], tr: [[0, 1], [.1, .55], [1, 1]] },
      { tex: 'smoke4', n: 6, life: [.4, 1.2], speed: 15, spread: [360, 360], o: 0, z: .8, drag: 5, rot: [-360, 360], rs: [-20, 20], col: [.75, .75, .75],
        size: [[0, 0], [.09, 3.8], [1, 3]], tr: [[0, 1], [.08, .6], [.61, .7], [1, 1]] },
    ],
    // explosión de fuego (Boom): chispas que caen, humo, bolas naranjas, brillo, onda, destellos
    boom: [
      { tex: 'spark', n: 28, life: [.9, 1.5], speed: 64, spread: [180, 180], o: 2, le: 1, drag: 2.4, acc: [0, -32, 0], sq: [[0, -2], [1, -1.5]], size: [[0, 1], [1, 0]], tr: [[0, 0], [1, 1]], col: C_ORANGE, tint: 1 },
      { tex: 'smoke4', n: 16, life: 2.2, speed: [-20, 20], spread: [180, 180], o: 0, drag: 2.75, acc: [0, 9, 0], rot: [-180, 180], rs: [-30, 30], col: [.16, .16, .16],
        size: [[0, 0], [.1, 4], [1, 3.5]], tr: [[0, 1], [.1, .25], [1, 1]] },
      { tex: 'fire4', n: 16, life: .62, speed: [-64, 64], spread: [180, 180], o: 0, le: 1, drag: 7.5, acc: [0, 12, 0], rot: [-180, 180], rs: [-90, 90], col: [1, .29, 0], tint: 1,
        size: [[0, 0], [.1, 6.5], [1, 5]], tr: [[0, 1], [.2, .38], [1, 1]] },
      { tex: 'glow', n: 1, life: .38, o: 0, le: 1, size: [[0, 10], [1, 0]], tr: 0, col: [1, .29, 0], tint: 1 },
      { tex: 'ring', n: 1, life: .38, o: 0, le: 1, rot: [-90, 90], size: [[0, 0], [1, 10]], tr: [[0, 0], [1, 1]], col: C_ORANGE, tint: 1 },
      { tex: 'star', n: 3, life: .25, speed: 10, spread: [180, 180], o: 0, le: 1, size: [[0, 0], [1, 10]], tr: [[0, 1], [.5, 0], [1, 1]], col: [1, .51, .14], tint: 1 },
    ],
    // bola de fuego en flipbook (Explosion-01) + humo negro + motas
    fireball: [
      { tex: 'fire4', n: 6, life: .5, speed: 20, spread: [360, 360], o: 0, z: 1, drag: 5, rot: [-360, 360], rs: [-30, 30], sq: [[0, 0], [1, -.12, .2]], col: C_FIRE, tint: 1,
        size: [[0, 10.7, .9], [1, 12.7, 5]], tr: [[0, 0], [.7, 0], [.83, .71], [1, 1]] },
      { tex: 'smoke4', n: 6, life: [2, 3.2], speed: 5, spread: [360, 360], o: 0, le: .5, drag: 1, rot: [-360, 360], rs: [-18, 18], col: [0, 0, 0],
        size: [[0, 13.5], [.25, 27, .5], [1, 27]], tr: [[0, .17, .1], [1, 1]] },
      { tex: 'glow', n: 40, life: [.8, 2], speed: 30, spread: [360, 360], o: 2, le: 1, drag: 2, rot: [0, 360], rs: [-700, 700], col: [1, .14, .02], tint: 1,
        size: [[0, 0], [.4, .7, .7], [.67, .06], [1, 0]], tr: 0 },
    ],
    // polvo del cráter que sube en abanico (CraterDust)
    crater: [
      { tex: 'smoke4', n: 9, life: 2, speed: [15, 30], spread: [90, 90], o: 0, drag: 3, rot: [-180, 180], rs: [-100, 100], col: C_DUST, size: 4, tr: [[0, .85], [.5, .8], [1, 1]] },
    ],
    // humo del material golpeado (suelo o pared): se tiñe con el color real de la superficie (tint)
    polvo: [
      { tex: 'smoke4', n: 12, life: [.8, 1.4], speed: [24, 42], spread: [84, 88], o: 0, drag: 3.6, acc: [0, 1.5, 0], rot: [-180, 180], rs: [-70, 70], size: out(2.4, 6), tr: [[0, .2], [.2, .3], [.55, .65], [1, 1]], tint: 1 },
      { tex: 'smoke4', n: 4, life: [1, 1.7], speed: [6, 14], spread: [30, 30], o: 0, drag: 2.4, acc: [0, 2, 0], rot: [-180, 180], rs: [-40, 40], size: out(3, 7), tr: [[0, .3], [.25, .4], [.65, .75], [1, 1]], tint: 1 },
      { tex: 'dot', n: 16, life: [.45, .85], speed: [28, 52], spread: [70, 70], o: 0, drag: 1.2, acc: [0, -70, 0], size: [[0, .9], [1, .5]], tr: [[0, 0], [.8, .2], [1, 1]], tint: 1 },
    ],
    // impacto en el piso (Floor): flipbooks planos que se abren + destello + grieta
    ground: [
      { tex: 'impact4', n: 1, life: [.2, .4], speed: .001, o: 3, size: out(11.4, 18.9), tr: [[0, 0], [.8, 0], [1, 1]], col: [.39, .31, 1], tint: 1 },
      { tex: 'circle4', n: 1, life: [.25, .4], speed: [4, 15], o: 3, rs: [-25, 25], size: out(10, 15), tr: [[0, 0], [.8, 0], [1, 1]], col: [.39, .31, 1], tint: 1 },
      { tex: 'impact4', n: 1, life: [.2, .4], speed: .001, o: 0, sq: 1, size: out(11.4, 18.9), tr: [[0, 0], [.5, .3], [1, 1]], col: [.39, .31, 1], tint: 1 },
      { tex: 'glow', n: 1, life: .05, speed: .001, o: 3, le: 1, size: 31, tr: .2, col: [.39, .31, 1], tint: 1 },
      { tex: 'crack', n: 1, life: 1.6, speed: .001, o: 3, size: 22, tr: [[0, 1], [.03, .15], [.75, .25], [1, 1]], col: [.05, .05, .07], noTint: 1, flat: 1 },
    ],
    // carga de poder (ChargeFF): medias lunas girando hacia afuera, destellos, humo, viento
    charge: [
      { tex: 'crescent', n: 4, life: [1, 1.5], speed: [2, 30], spread: [12, 12], o: 3, drag: 3, rs: [-765, 765], size: out(2, 45), tr: [[0, 1], [.2, .51], [.3, .89], [1, 1]] },
      { tex: 'glow', n: 1, life: .12, speed: 5, o: 3, le: 1, size: out(1, 25), tr: [[0, 1], [.2, .24], [1, 1]], tint: 1 },
      { tex: 'ring', n: 2, life: .6, speed: .01, o: 3, le: 1, drag: 5, size: out(1, 20), tr: [[0, 1], [.3, .86], [1, 1]], d: .05, tint: 1 },
      { tex: 'smoke4', n: 14, life: 1, speed: [26, 65], spread: [6, 360], o: 0, drag: 5, acc: [0, .5, 0], rs: [-20, 20], col: [.83, .83, .83], size: out(2, 3), tr: [[0, 1], [.1, .88], [.4, .76], [1, 1]] },
      { tex: 'wind', n: 3, life: 1, speed: [2, 10], spread: [12, 12], o: 3, le: 1, drag: 5, rs: [-450, 450], size: out(1, 22), tr: [[0, 1], [.1, .06], [.5, .76], [1, 1]], col: [.92, .92, .92] },
    ],
    // electricidad (elec): rayos de un instante en todas direcciones + chispitas que suben
    elec: [
      { tex: 'bolt', n: 6, life: [.03, .08], speed: .1, spread: [360, 360], o: 2, le: 1, size: 4.5, tr: [[0, 0], [.6, 0], [1, 1]], col: [.16, .36, 1], tint: 1, d: [0, .25] },
      { tex: 'bolt', n: 4, life: [.03, .08], speed: .1, spread: [360, 360], o: 3, le: 1, size: 4, tr: 0, col: [.08, .68, 1], tint: 1, d: [0, .25] },
      { tex: 'glow', n: 10, life: .5, speed: 20, spread: [120, 120], o: 2, le: 1, drag: 4.5, acc: [0, 40, 0], size: [[0, .1], [.5, 1.25], [1, 0]], tr: [[0, 1], [.4, 1], [.41, 0], [1, 0]], col: [.11, .32, 1], tint: 1 },
    ],
    // destello de golpe negro/rojo (blackflashimpact): estrella enorme de un instante
    flash: [
      { tex: 'impact4', n: 2, life: [.05, .12], speed: 2, spread: [30, 30], o: 3, le: .35, rot: [0, 360], size: [[0, 2], [.32, 12.2, 1.4], [.79, 17.1, 1.7], [1, 17.9, 1.8]], tr: [[0, .4], [.5, .3], [.94, .6], [1, 1]], tint: 1 },
    ],
    // recetas HD de emotes (usan las nuevas texturas anime star, spark, bolt, ring, wind y fire4)
    emote_gold: [
      { tex: 'star', n: 5, life: [.45, .85], speed: [3, 8], spread: [160, 160], o: 0, le: 1, drag: 3, acc: [0, 4, 0], rs: [-90, 90], size: [[0, .1], [.3, 1.15], [1, 0]], tr: [[0, .1], [.7, .2], [1, 1]], col: [1, .86, .28] },
      { tex: 'spark', n: 4, life: [.3, .55], speed: [5, 11], spread: [140, 140], o: 2, le: 1, drag: 4, size: [[0, .4], [1, 0]], tr: [[0, 0], [1, 1]], col: [1, .94, .62] },
      { tex: 'ring', n: 1, life: .65, speed: .01, o: 3, le: 1, size: out(1.5, 5.2), tr: [[0, .25], [1, 1]], col: [1, .84, .31], flat: 1 },
    ],
    emote_fire: [
      { tex: 'fire4', n: 5, life: [.4, .75], speed: [3, 9], spread: [120, 120], o: 0, le: 1, drag: 3, acc: [0, 7, 0], rot: [-180, 180], size: [[0, .6], [.4, 1.8], [1, .2]], tr: [[0, .15], [.7, .35], [1, 1]], col: [1, .45, .16] },
      { tex: 'spark', n: 6, life: [.35, .65], speed: [6, 14], spread: [150, 150], o: 2, le: 1, drag: 3.5, acc: [0, 6, 0], size: [[0, .45], [1, 0]], tr: [[0, 0], [1, 1]], col: [1, .82, .25] },
    ],
    emote_abyss: [
      { tex: 'bolt', n: 3, life: [.09, .18], speed: .15, spread: [360, 360], o: 2, le: 1, size: 3.2, tr: [[0, 0], [.7, .1], [1, 1]], col: [.22, .90, 1] },
      { tex: 'wind', n: 1, life: .75, speed: .05, o: 3, le: 1, rs: [280, 420], size: out(1.8, 5.8), tr: [[0, .2], [1, 1]], col: [1, .31, .85], flat: 1 },
      { tex: 'star', n: 4, life: [.4, .7], speed: [4, 9], spread: [160, 160], o: 0, le: 1, drag: 3, size: [[0, .2], [.35, 1.0], [1, 0]], tr: [[0, .1], [1, 1]], col: [.22, .90, 1] },
    ],
    emote_aura: [
      { tex: 'wind', n: 2, life: .85, speed: .05, o: 3, le: 1, rs: [-320, 320], size: out(1.4, 4.8), tr: [[0, .25], [1, 1]], col: [.61, .91, 1], flat: 1 },
      { tex: 'star', n: 4, life: [.5, .85], speed: [2, 6], spread: [150, 150], o: 0, le: 1, drag: 2.5, acc: [0, 5, 0], size: [[0, .15], [.4, .95], [1, 0]], tr: [[0, .1], [1, 1]], col: [.78, .96, 1] },
    ],
    emote_confetti: [
      { tex: 'star', n: 5, life: [.55, .95], speed: [4, 10], spread: [160, 160], o: 0, le: 1, drag: 2.5, acc: [0, -4, 0], rs: [-180, 180], size: [[0, .2], [.3, .95], [1, 0]], tr: [[0, .05], [1, 1]], col: [1, .82, .25] },
      { tex: 'spark', n: 4, life: [.45, .8], speed: [5, 11], spread: [160, 160], o: 2, le: 1, drag: 3, acc: [0, -3, 0], size: [[0, .4], [1, 0]], tr: [[0, 0], [1, 1]], col: [1, .37, .54] },
    ],
  };

  // paletas: los colores "tint" de cada receta se cambian por la del personaje
  const PAL = { tsb: null, javi: [.25, .85, 1], fuego: [1, .45, .1], morado: [.55, .35, 1] };

  /** emit('boom', pos, {scale, pal, dir}) — dispara una receta completa (todas las capas a la vez). */
  function emit(name, pos, o = {}) {
    const rec = RECIPES[name]; if (!rec) return;
    const sc = o.scale || 1, dir = (o.dir || new V3(0, 1, 0)).clone().normalize();
    const tint = o.pal && PAL[o.pal] !== undefined ? PAL[o.pal] : (o.tint || null);
    const mul = (o.count != null ? o.count : 1) * FX();
    for (const L of rec) {
      const n = Math.max(1, Math.round(L.n * mul));
      for (let i = 0; i < n; i++) {
        const dly = (o.delay || 0) + (Array.isArray(L.d) ? rnd(L.d[0], L.d[1]) : (L.d || 0));
        spawn(L, pos, L.flat ? new V3(0, 1, 0) : dir, sc, dly, L.noTint ? null : tint);
      }
    }
  }

  // ---------------------------------------------------------------- efectos exportados del .rbxl
  // window.CF_VFX_RBX lo genera tools/vfx/rbxl_a_vfx.py: cada emisor trae sus valores EXACTOS de Roblox.
  const avg = v => Array.isArray(v) ? (v[0] + v[1]) / 2 : (v || 0);
  function fromData(e) {
    if (e._L) return e._L;
    const seqCol = Array.isArray(e.col) && Array.isArray(e.col[0]);
    const sheet = ['smoke4', 'fire4', 'impact4', 'circle4'].includes(e.tx);
    return (e._L = {
      tex: e.tx, life: e.life || 1, speed: e.spd || 0, spread: e.spr || [0, 0], o: e.o || 0,
      le: e.le || 0, bright: e.br || 1, z: e.z || 0, rot: e.rot || 0, rs: e.rs || 0,
      size: e.sz != null ? e.sz : 1, tr: e.tr != null ? e.tr : 0, sq: e.sq || 0, acc: e.acc, drag: e.drag || 0, ts: e.ts || 1,
      col: seqCol ? e.col[0].slice(1) : (e.col || [1, 1, 1]), colSeq: seqCol ? e.col : null,
      fbN: e.fb ? [0, 4, 16, 64][e.fb[0]] || 16 : 0, fbMode: e.fb ? e.fb[1] : (sheet ? 1 : 1), fbLoop: e.fb ? avg(e.fb[2]) : 0, fbRand: e.fb ? e.fb[3] : false,
    });
  }
  /**
   * play('hit_wind', pos, { scale, yaw, pal, count, delay, dur })
   *  - EmitCount/EmitDelay del pack = ráfaga exacta; si el emisor no tiene, emite a su Rate durante `dur` s (0.35 por defecto)
   *  - pal: 'javi' | 'fuego' | 'morado' | [r,g,b] repinta los colores con tono (los blancos/negros quedan igual)
   */
  function play(name, pos, o = {}) {
    const DB = window.CF_VFX_RBX, fx = DB && DB[name];
    if (!fx) return false;
    const sc = o.scale || 1, yaw = o.yaw || 0, mul = (o.count != null ? o.count : 1) * FX();
    const pal = Array.isArray(o.pal) ? o.pal : (PAL[o.pal] || null);
    const dur = o.dur != null ? o.dur : .35;
    for (const e of fx.em) {
      const L = fromData(e);
      const off = new V3(...(e.p || [0, 0, 0])).multiplyScalar(K * sc).applyAxisAngle(_up, yaw);
      const origin = pos.clone().add(off);
      const dir = new V3(...(e.d || [0, 1, 0])).applyAxisAngle(_up, yaw);
      const X = { box: e.box, shape: e.shape, br3: e.br3, yaw, pal };
      const d0 = (o.delay || 0) + (e.ed || 0);
      let n, spreadT = 0;
      if (e.ec != null) {
        n = Math.round(e.ec * mul);
        if (e.edur) { n += Math.round((e.rate || 0) * e.edur * mul); spreadT = e.edur; }
      } else {
        n = Math.max(1, Math.round((e.rate || 0) * dur * mul)); spreadT = dur;
      }
      n = Math.min(Math.round(80 * Math.min(1.3, FX())), Math.max(0, n));
      for (let i = 0; i < n; i++) spawn(L, origin, dir, sc, d0 + (spreadT ? Math.random() * spreadT : 0), null, X);
    }
    return true;
  }
  const lista = () => Object.keys(window.CF_VFX_RBX || {});

  /** texturas() -> { nombre: canvas } con todas las texturas dibujadas (para exportarlas como PNG) */
  const texturas = () => Object.fromEntries(Object.keys(T).map(k => [k, T[k]().tex.image]));

  return { emit, play, lista, texturas, update, RECIPES, count: () => LIVE.length };
};
