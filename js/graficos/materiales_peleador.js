// ====================================================================
// MATERIALES TOON, CONTORNOS Y MODELOS DE PELEADORES
// ====================================================================
// Texturas de skin estilo Minecraft, retratos de cabeza, shader toon con
// rim light `ZZZ_U`, outlines invertidos y constructores de rigs (`buildModel`,
// `buildJesulutoModel`, `buildFighterModel`).
window.CF_GRAFICOS = window.CF_GRAFICOS || {};

window.CF_GRAFICOS.crearMaterialesPeleador = function crearMaterialesPeleador(dep) {
  const { V3, noiseRect, shade, ZZZ_U } = dep;

  // ================= Skins estilo Minecraft =================
  const faceRects = (u, v, w, h, d) => ({ right: [u, v + d, d, h], front: [u + d, v + d, w, h], left: [u + d + w, v + d, d, h], back: [u + 2 * d + w, v + d, w, h], top: [u + d, v, w, d], bottom: [u + d + w, v, w, d] });
  function makeSkinCanvas(d) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d', { willReadFrequently: true });
    const N = (x, y, w, h, col, amt = 16) => noiseRect(g, x, y, w, h, col, amt);
    const P = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
    const SIDES = ['front', 'left', 'right', 'back'];
    const H = faceRects(0, 0, 8, 8, 8);
    for (const k in H) N(...H[k], d.skin, 10);
    N(...H.top, d.hair); N(...H.back, d.hair);
    for (const k of ['front', 'left', 'right']) N(H[k][0], H[k][1], 8, 2, d.hair);
    N(H.left[0] + 4, H.left[1] + 2, 4, 4, d.hair); N(H.right[0], H.right[1] + 2, 4, 4, d.hair);
    if (d.longHair) { N(H.left[0], H.left[1] + 2, 8, 6, d.hair); N(H.right[0], H.right[1] + 2, 8, 6, d.hair); N(8, 10, 1, 6, d.hair); N(15, 10, 1, 6, d.hair); }
    const fx = 8, fy = 8, brow = shade(d.hair, -.3);
    P(fx, fy + 2, d.hair); P(fx + 7, fy + 2, d.hair); P(fx + 3, fy + 2, d.hair);
    P(fx + 1, fy + 3, brow); P(fx + 2, fy + 3, brow); P(fx + 5, fy + 3, brow); P(fx + 6, fy + 3, brow);
    P(fx + 1, fy + 4, '#ffffff'); P(fx + 2, fy + 4, d.eye); P(fx + 5, fy + 4, d.eye); P(fx + 6, fy + 4, '#ffffff');
    P(fx + 3, fy + 5, shade(d.skin, -.14)); P(fx + 4, fy + 5, shade(d.skin, -.14));
    g.fillStyle = shade(d.skin, -.4); g.fillRect(fx + 3, fy + 6, 2, 1);
    if (d.beard) { N(fx + 1, fy + 6, 6, 2, d.beard, 10); N(fx, fy + 5, 1, 3, d.beard, 10); N(fx + 7, fy + 5, 1, 3, d.beard, 10); P(fx + 3, fy + 6, shade(d.skin, -.4)); P(fx + 4, fy + 6, shade(d.skin, -.4)); }
    if (d.mask) { N(fx, fy + 5, 8, 3, d.mask, 8); N(H.left[0], H.left[1] + 5, 8, 3, d.mask, 8); N(H.right[0], H.right[1] + 5, 8, 3, d.mask, 8); }
    if (d.scar) { P(fx + 6, fy + 2, d.scar); P(fx + 6, fy + 3, d.scar); P(fx + 5, fy + 5, d.scar); }
    const O = faceRects(32, 0, 8, 8, 8);
    if (d.spiky) {
      N(...O.top, shade(d.hair, .1));
      for (const k of SIDES) { const [x, y] = O[k]; for (let i = 0; i < 8; i++) { P(x + i, y, d.hair); if (i % 2 === 0) P(x + i, y + 1, shade(d.hair, .1)); } }
      N(O.back[0], O.back[1], 8, 5, d.hair);
    }
    if (d.longHair) { N(...O.top, shade(d.hair, .06)); const [x, y] = O.back; N(x, y, 8, 8, d.hair, 12); for (const k of ['left', 'right']) { const [lx, ly] = O[k]; N(lx, ly, 8, 1, d.hair, 10); } }
    if (d.band) { for (const k of SIDES) { const [x, y] = O[k]; N(x, y + 2, 8, 1, d.band, 10); } P(O.back[0] + 3, O.back[1] + 3, d.band); P(O.back[0] + 4, O.back[1] + 4, d.band); }
    if (d.goggles) { for (const k of SIDES) { const [x, y] = O[k]; N(x, y + 2, 8, 1, '#30343b', 6); } const [x, y] = O.front; [1, 2, 5, 6].forEach(i => P(x + i, y + 2, d.goggles)); }
    if (d.crown) { for (const k of SIDES) { const [x, y] = O[k]; N(x, y, 8, 1, d.crown, 8); P(x + 1, y + 1, d.crown); P(x + 4, y + 1, d.crown); P(x + 6, y + 1, d.crown); } }
    const T = faceRects(16, 16, 8, 12, 4);
    for (const k in T) N(...T[k], d.shirt, 14);
    if (d.open) { const [x, y] = T.front; N(x + 3, y, 2, 9, d.open, 10); }
    if (d.belt) for (const k of SIDES) { const [x, y, w] = T[k]; N(x, y + 9, w, 1, d.belt, 8); }
    if (d.bolt) { const [x, y] = T.front; [[4, 1], [3, 2], [3, 3], [4, 3], [5, 3], [4, 4], [4, 5], [3, 6]].forEach(([i, j]) => P(x + i, y + j, d.bolt)); }
    if (d.flame) { const [x, y] = T.front; [[3, 6], [4, 6], [2, 5], [3, 5], [4, 5], [5, 5], [3, 4], [4, 3], [5, 4], [3, 7], [4, 7]].forEach(([i, j]) => P(x + i, y + j, j > 5 ? '#ffd54f' : d.flame)); }
    if (d.snow) { const [x, y] = T.front; [[4, 2], [4, 3], [4, 4], [4, 5], [4, 6], [2, 4], [3, 4], [5, 4], [6, 4], [3, 3], [5, 5], [5, 3], [3, 5]].forEach(([i, j]) => P(x + i, y + j, d.snow)); }
    if (d.straps) { const [x, y] = T.front; for (let j = 0; j < 9; j++) { P(x + 1 + (j > 4 ? 1 : 0), y + j, d.straps); P(x + 6 - (j > 4 ? 1 : 0), y + j, d.straps); } }
    if (d.scarf) {
      for (const k of SIDES) { const [x, y, w] = T[k]; N(x, y, w, 2, d.scarf, 10); }
      const J = faceRects(16, 32, 8, 12, 4);
      for (const k of SIDES) { const [x, y, w] = J[k]; N(x, y, w, 2, shade(d.scarf, .08), 10); }
      N(J.back[0] + 5, J.back[1] + 2, 2, 6, d.scarf, 10);
    }
    if (d.longHair) { const J = faceRects(16, 32, 8, 12, 4); N(J.back[0], J.back[1], 8, 5, d.hair, 12); }
    const arm = (u, v) => {
      const A = faceRects(u, v, 4, 12, 4);
      for (const k in A) N(...A[k], d.skin, 10);
      for (const k of SIDES) { const [x, y] = A[k]; if (d.sleeve) N(x, y, 4, d.sleeve, d.shirt, 14); if (d.glove) N(x, y + 9, 4, 3, d.glove, 10); if (d.band2) N(x, y + 7, 4, 1, d.band2, 6); }
      N(...A.top, d.sleeve ? d.shirt : d.skin, 14); N(...A.bottom, d.glove || d.skin, 10);
    };
    arm(40, 16); arm(32, 48);
    const leg = (u, v) => {
      const L = faceRects(u, v, 4, 12, 4);
      for (const k in L) N(...L[k], d.pants, 12);
      for (const k of SIDES) { const [x, y] = L[k]; N(x, y + 10, 4, 2, d.shoes, 8); }
      N(...L.bottom, d.shoes, 8);
    };
    leg(0, 16); leg(16, 48);
    return c;
  }
  function normalizeSkin(img) {
    const w = img.naturalWidth, h = img.naturalHeight;
    if (w < 64 || (h !== w && h !== w / 2)) return null;
    const c = document.createElement('canvas'); c.width = 64; c.height = h === w ? 64 : 32;
    const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, 64, c.height);
    return c;
  }
  function detectSlim(c) {
    if (c.height !== 64) return false;
    const d = c.getContext('2d', { willReadFrequently: true }).getImageData(54, 20, 2, 12).data;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) return false;
    return true;
  }
  function headPortrait(skin, out) {
    const c = out || document.createElement('canvas'); c.width = 8; c.height = 8;
    const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 8, 8);
    g.drawImage(skin, 8, 8, 8, 8, 0, 0, 8, 8); g.drawImage(skin, 40, 8, 8, 8, 0, 0, 8, 8);
    c.classList.add('px'); return c;
  }

  // ================= Modelo del jugador (1px = 1/16) =================
  const PX = 1 / 16;
  // sombreado suave y contorno ultrafino casi imperceptible estilo Battlegrounds (cero borde grueso cómic)
  const TOON_GRAD = (() => { const t = new THREE.DataTexture(new Uint8Array([92, 152, 212, 255]), 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; })();
  const OUTLINE_MAT = new THREE.MeshBasicMaterial({ color: 0x10131a, side: THREE.BackSide });
  OUTLINE_MAT.onBeforeCompile = shader => {
    shader.uniforms.uZzz = ZZZ_U.on;
    shader.uniforms.uBeta = ZZZ_U.beta;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aOutlineOffset;\nuniform float uZzz;\nuniform float uBeta;')
      .replace('#include <project_vertex>', `
        vec4 olBase = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          olBase = instanceMatrix * olBase;
        #endif
        olBase = modelViewMatrix * olBase;
        float olDist = max(0.4, -olBase.z);
        float olBetaGain = mix(0.20, 0.34, smoothstep(1.8, 12.0, olDist));
        float olGain = mix(0.28, olBetaGain, uBeta);
        transformed += aOutlineOffset * olGain;
        #include <project_vertex>
      `);
  };
  OUTLINE_MAT.customProgramCacheKey = () => 'cf-outline-bg-v3';

  function addOutlineOffset(geo, offset) {
    const posAttr = geo.attributes.position, nrmAttr = geo.attributes.normal;
    if (!posAttr || !nrmAttr) return geo;
    const count = posAttr.count, map = new Map(), q = x => Math.round(x * 1e4);
    for (let i = 0; i < count; i++) {
      const nx = nrmAttr.getX(i), ny = nrmAttr.getY(i), nz = nrmAttr.getZ(i);
      const len = Math.hypot(nx, ny, nz) || 1;
      const ux = nx / len, uy = ny / len, uz = nz / len;
      const key = q(posAttr.getX(i)) + ',' + q(posAttr.getY(i)) + ',' + q(posAttr.getZ(i));
      let arr = map.get(key);
      if (!arr) { arr = []; map.set(key, arr); }
      let dup = false;
      for (let j = 0; j < arr.length; j += 3) {
        if (arr[j] * ux + arr[j + 1] * uy + arr[j + 2] * uz > 0.98) { dup = true; break; }
      }
      if (!dup) arr.push(ux, uy, uz);
    }
    const out = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const key = q(posAttr.getX(i)) + ',' + q(posAttr.getY(i)) + ',' + q(posAttr.getZ(i));
      const arr = map.get(key);
      let sx = 0, sy = 0, sz = 0;
      for (let j = 0; j < arr.length; j += 3) { sx += arr[j]; sy += arr[j + 1]; sz += arr[j + 2]; }
      out[i * 3] = sx * offset; out[i * 3 + 1] = sy * offset; out[i * 3 + 2] = sz * offset;
    }
    geo.setAttribute('aOutlineOffset', new THREE.BufferAttribute(out, 3));
    return geo;
  }

  function boxUV(w, h, d, u, v, th, inflate) {
    const geo = new THREE.BoxGeometry((w + inflate) * PX, (h + inflate) * PX, (d + inflate) * PX);
    const R = faceRects(u, v, w, h, d);
    const order = [R.left, R.right, R.top, R.bottom, R.front, R.back];
    const uv = geo.attributes.uv, e = 0.02;
    for (let fi = 0; fi < 6; fi++) {
      const [x0, y0, fw, fh] = order[fi];
      for (let k = 0; k < 4; k++) {
        const i = fi * 4 + k, a = uv.getX(i), b = uv.getY(i);
        uv.setXY(i, (x0 + e + a * (fw - 2 * e)) / 64, 1 - (y0 + e + (1 - b) * (fh - 2 * e)) / th);
      }
    }
    uv.needsUpdate = true;
    return geo;
  }
  function fighterToonMaterial(map, alpha = 'opaque', side = THREE.FrontSide, extra = {}) {
    const opts = typeof alpha === 'number'
      ? { gradientMap: TOON_GRAD, alphaTest: alpha, side, emissive: 0x000000 }
      : { gradientMap: TOON_GRAD, ...CF_TEXTURES.alphaOptions(alpha), side, emissive: 0x000000 };
    if (map) opts.map = map;
    if (extra.color !== undefined) opts.color = extra.color;
    if (extra.polygonOffset) {
      opts.polygonOffset = true;
      opts.polygonOffsetFactor = extra.polygonOffsetFactor ?? -2;
      opts.polygonOffsetUnits = extra.polygonOffsetUnits ?? -2;
    }
    const specLevel = extra.spec !== undefined ? extra.spec : 0.26;
    const mat = new THREE.MeshToonMaterial(opts);
    mat.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, {
        uZzz: ZZZ_U.on,
        uZzzBeta: ZZZ_U.beta,
        uZzzNight: ZZZ_U.night,
        uZzzSunset: ZZZ_U.sunset,
        uZzzRim: ZZZ_U.rimCol,
        uZzzWarm: ZZZ_U.rimWarm,
        uZzzShadow: ZZZ_U.shadowTint,
        uZzzSunDir: ZZZ_U.sunDir,
        uZzzKeyDir: ZZZ_U.keyDir,
        uZzzSpec: { value: specLevel },
        uZzzSinRim: { value: extra.sinRim ? 1 : 0 },
        uZzzVivo: ZZZ_U.vivo,
      });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vZzzFN;')
        .replace('#include <project_vertex>', `
          vec3 zLocalN = objectNormal;
          #ifdef USE_INSTANCING
            zLocalN = mat3(instanceMatrix) * zLocalN;
          #endif
          vZzzFN = normalize(mat3(modelMatrix) * zLocalN);
          #include <project_vertex>
        `);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
varying vec3 vZzzFN;
uniform float uZzz;
uniform float uZzzBeta;
uniform float uZzzNight;
uniform float uZzzSunset;
uniform vec3 uZzzRim;
uniform vec3 uZzzWarm;
uniform vec3 uZzzShadow;
uniform vec3 uZzzSunDir;
uniform vec3 uZzzKeyDir;
uniform float uZzzSpec;
uniform float uZzzSinRim;
uniform float uZzzVivo;`)
        .replace('#include <fog_fragment>', `
          vec3 zV = normalize(vViewPosition);
          vec3 zN = normalize(vNormal);
          float zNdotV = clamp(dot(zN, zV), 0.0, 1.0);
          if (uZzz > 0.5) {
            if (uZzzBeta > 0.5) {
              vec3 zKeyV = normalize((viewMatrix * vec4(uZzzKeyDir, 0.0)).xyz);
              float zNdotL = dot(zN, zKeyV);
              float zSunFacing = clamp(zNdotL * 0.5 + 0.5, 0.0, 1.0);
              float diffLum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));

              // 1. Terminador cromático ZZZ (transición viva en el corte luz->sombra)
              float zTermBand = smoothstep(-0.20, 0.04, zNdotL) * (1.0 - smoothstep(0.05, 0.40, zNdotL));
              float zWarmth = clamp((diffuseColor.r - diffuseColor.b) * 1.4 + 0.35, 0.25, 1.0);
              vec3 zTermCol = mix(vec3(1.02, 0.52, 0.36), vec3(0.46, 0.62, 1.12), uZzzNight * 0.85);
              gl_FragColor.rgb += diffuseColor.rgb * zTermCol * zTermBand * zWarmth * smoothstep(0.04, 0.32, diffLum) * 0.28 * (1.0 - uZzzSinRim);

              // 2. Separación superior / oclusión inferior de planos
              float zTopSheen = smoothstep(0.55, 0.90, clamp(vZzzFN.y * 0.5 + 0.5, 0.0, 1.0));
              float zUnderShade = smoothstep(-0.15, -0.75, vZzzFN.y);
              gl_FragColor.rgb *= 1.0 + 0.07 * zTopSheen * zSunFacing - 0.14 * zUnderShade;

              // 3. Especular cel anime (metales/armas/visores fuertes, ropa/piel sutil)
              vec3 zH = normalize(zKeyV + zV);
              float zNdotH = max(dot(zN, zH), 0.0);
              float zSpecCore = smoothstep(0.85, 0.92, zNdotH) * smoothstep(0.0, 0.26, zNdotL);
              float zSpecBroad = smoothstep(0.58, 0.78, zNdotH) * smoothstep(0.04, 0.35, zNdotL) * 0.22;
              vec3 zSpecCol = mix(vec3(1.0, 0.96, 0.88), uZzzRim, uZzzNight * 0.65);
              gl_FragColor.rgb += zSpecCol * (zSpecCore + zSpecBroad) * uZzzSpec * (0.58 - 0.16 * uZzzNight) * (1.0 - uZzzSinRim);

              // 4. Doble rim light nítido de silueta (sin manchar caras planas)
              float zRimMask = smoothstep(0.56, 0.86, 1.0 - zNdotV) * (1.0 - uZzzSinRim);
              vec3 zRimCool = uZzzRim * (1.0 - smoothstep(0.28, 0.72, zSunFacing)) * (0.42 + uZzzNight * 0.26);
              vec3 zRimSun = mix(uZzzWarm, uZzzRim, uZzzNight * 0.45) * smoothstep(0.42, 0.88, zSunFacing) * (0.44 + uZzzSunset * 0.14);
              gl_FragColor.rgb += (zRimCool + zRimSun) * zRimMask;

              // 5. Piso de sombra índigo limpio (mantiene detalle en ropa oscura)
              vec3 zFloorTint = mix(vec3(0.32, 0.35, 0.52), uZzzShadow * 0.96, 0.68);
              gl_FragColor.rgb = max(gl_FragColor.rgb, diffuseColor.rgb * zFloorTint);

              // 6. Anime vivo: corte de sombra cel nítido con sombra de color (no gris) y la luz con un poco más de saturación
              float zCel = 1.0 - smoothstep(-0.06, 0.06, zNdotL);
              vec3 zCelCol = mix(vec3(0.80, 0.80, 1.02), vec3(0.70, 0.74, 1.02), uZzzNight);
              gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * zCelCol, zCel * 0.55 * uZzzVivo * (1.0 - uZzzSinRim));
              float zGr = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
              gl_FragColor.rgb = max(vec3(0.0), mix(vec3(zGr), gl_FragColor.rgb, 1.0 + 0.12 * uZzzVivo * (1.0 - zCel)));
            } else {
              float zSunFacing = clamp(dot(normalize(vZzzFN), normalize(uZzzSunDir)) * 0.5 + 0.5, 0.0, 1.0);
              float zRimMask = smoothstep(0.42, 0.72, 1.0 - zNdotV) * (1.0 - uZzzSinRim);
              vec3 zRimColor = mix(uZzzRim, uZzzWarm, smoothstep(0.35, 0.85, zSunFacing));
              gl_FragColor.rgb += zRimColor * zRimMask * (0.44 + uZzzNight * 0.22);
              float zTopSheen = smoothstep(0.55, 0.85, clamp(vZzzFN.y * 0.5 + 0.5, 0.0, 1.0)) * smoothstep(0.50, 0.75, zSunFacing);
              gl_FragColor.rgb += gl_FragColor.rgb * 0.08 * zTopSheen;
              gl_FragColor.rgb = max(gl_FragColor.rgb, diffuseColor.rgb * mix(vec3(0.34, 0.36, 0.54), uZzzShadow * 0.96, 0.65));
            }
          } else {
            float chRim = pow(1.0 - zNdotV, 2.6) * (1.0 - uZzzSinRim);
            gl_FragColor.rgb += vec3(0.55, 0.78, 1.0) * chRim * 0.32;
            gl_FragColor.rgb = max(gl_FragColor.rgb, diffuseColor.rgb * vec3(0.32, 0.34, 0.48));
          }
          #include <fog_fragment>
        `);
    };
    mat.customProgramCacheKey = () => 'cf-fighter-zzz-v4-' + alpha + '-' + side + '-' + (map ? 'm' : 'c');
    return mat;
  }
  function hasOverlayPixels(skin, u, v, w, h, d) {
    try {
      const ctx = skin.getContext('2d', { willReadFrequently: true });
      const rw = Math.min(skin.width - u, 2 * w + 2 * d);
      const rh = Math.min(skin.height - v, h + d);
      if (rw <= 0 || rh <= 0) return false;
      const px = ctx.getImageData(u, v, rw, rh).data;
      for (let i = 3; i < px.length; i += 4) if (px[i] > 10) return true;
      return false;
    } catch (e) { return true; }
  }
  function buildModel(skin, slim, parent) {
    const tex = new THREE.CanvasTexture(skin);
    tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
    const th = skin.height, legacy = th === 32, aw = slim ? 3 : 4;
    const base = fighterToonMaterial(tex, 'opaque', THREE.FrontSide, { spec: 0.22 });
    // FrontSide: no dibuja las caras internas de las capas overlay (gorro/chaqueta/mangas/pantalón)
    const over = fighterToonMaterial(tex, 'cutout', THREE.FrontSide, { spec: 0.34 });
    const skinMode = CF_TEXTURES.mode(skin);
    const blend = skinMode === 'blend' ? fighterToonMaterial(tex, 'blend', THREE.FrontSide, { spec: 0.28 }) : null;
    const root = new THREE.Group(), inner = new THREE.Group(), torso = new THREE.Group(), outlines = [];
    inner.position.y = 16 * PX; root.add(inner);
    torso.position.y = -4 * PX; inner.add(torso);
    const part = (par, w, h, d, u, v, ou, ov, offY, inflate) => {
      const geo = addOutlineOffset(boxUV(w, h, d, u, v, th, 0), (w === 8 && h === 8 ? 0.42 : 0.36) * PX);
      const m = new THREE.Mesh(geo, base); m.position.y = offY * PX; m.castShadow = true; par.add(m);
      const ol = new THREE.Mesh(geo, OUTLINE_MAT);
      outlines.push(ol);
      m.add(ol);
      if (ou != null && hasOverlayPixels(skin, ou, ov, w, h, d)) {
        const semi = blend && CF_TEXTURES.mode(skin,null,[ou,ov,ou+2*w+2*d,ov+h+d]) === 'blend';
        const oGeo = boxUV(w, h, d, ou, ov, th, inflate);
        const o = new THREE.Mesh(oGeo, semi ? blend : over);
        o.position.y = offY * PX;
        par.add(o);
      }
    };
    const pivot = (par, x, y) => { const g = new THREE.Group(); g.position.set(x * PX, y * PX, 0); par.add(g); return g; };
    part(torso, 8, 12, 4, 16, 16, legacy ? null : 16, 32, 6, 0.5);
    const head = pivot(torso, 0, 12); part(head, 8, 8, 8, 0, 0, 32, 0, 4, 1);
    const ax = 4 + aw / 2;
    const armR = pivot(torso, -ax, 10); part(armR, aw, 12, 4, 40, 16, legacy ? null : 40, 32, -4, 0.5);
    const armL = pivot(torso, ax, 10); part(armL, aw, 12, 4, legacy ? 40 : 32, legacy ? 16 : 48, legacy ? null : 48, 48, -4, 0.5);
    const legR = pivot(inner, -2, -4); part(legR, 4, 12, 4, 0, 16, legacy ? null : 0, 32, -6, 0.5);
    const legL = pivot(inner, 2, -4); part(legL, 4, 12, 4, legacy ? 0 : 16, legacy ? 16 : 48, legacy ? null : 0, 48, -6, 0.5);
    // agarre en la mano derecha y soporte en la espalda para armas
    const hand = pivot(armR, 0, -10), gripRot = new THREE.Group(); hand.add(gripRot);
    const backM = new THREE.Group(); backM.position.set(0, 6 * PX, -2.9 * PX); backM.rotation.z = .6; torso.add(backM);
    const backHold = new THREE.Group(); backHold.rotation.x = -Math.PI / 2; backM.add(backHold);
    parent.add(root);
    const bind = {};
    for (const [name, part] of Object.entries({ torso, head, armL, armR, legL, legR })) bind[name] = part.position.clone();
    return { root, inner, torso, head, armL, armR, legL, legR, gripRot, backHold, bind, tex, mats: blend ? [base, over, blend] : [base, over], outlines, parent };
  }
  function disposeModel(m) {
    m.parent.remove(m.root);
    m.root.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    m.mats.forEach(x => x.dispose()); m.tex.dispose();
    if (m.eyes) m.eyes.material.dispose();
    if (m.decal) m.decal.material.dispose();
    if (m.screen) { m.screen.mat.dispose(); m.screen.tex.dispose(); }
    if (m.glitch && m.glitch.mats) m.glitch.mats.forEach(x => x.dispose());
  }
  // Datos de modelo BBS cargados desde js/animations.js
  const JESULUTO_BBS = window.JESULUTO_BBS;
  // El modelo BBS mira al norte (-Z); CalFight mira al sur (+Z).
  const JL_CUBE_FACES = {
    back: [[0,0,1],[1,0,1],[1,1,1],[0,1,1]], front: [[1,0,0],[0,0,0],[0,1,0],[1,1,0]],
    right: [[1,0,1],[1,0,0],[1,1,0],[1,1,1]], left: [[0,0,0],[0,0,1],[0,1,1],[0,1,0]],
    top: [[0,1,1],[1,1,1],[1,1,0],[0,1,0]], bottom: [[0,0,0],[1,0,0],[1,0,1],[0,0,1]]
  };
  let jlEyesTexture;
  function jlTextureFilter(tex) {
    tex.magFilter = tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    return tex;
  }
  function jlCubeGeometry(cube, origin, size) {
    const pos = [], uv = [], indices = [];
    const margin = cube.offset || 0;
    const pivot = new V3(...cube.origin);
    const angle = new THREE.Euler(...(cube.rotate || [0,0,0]).map(v => v * Math.PI / 180), 'ZYX');
    const vertex = new V3();
    for (const [face, corners] of Object.entries(JL_CUBE_FACES)) {
      const coords = cube.uvs[face];
      if (!coords) continue;
      const [x0,y0,x1,y1] = coords, base = pos.length / 3;
      const cornersUV = [[x0,y1],[x1,y1],[x1,y0],[x0,y0]];
      for (let i = 0; i < 4; i++) {
        vertex.fromArray(corners[i].map((v, axis) => cube.from[axis] + (v ? cube.size[axis] + margin : -margin)));
        vertex.sub(pivot).applyEuler(angle).add(pivot);
        pos.push((origin[0] - vertex.x) * PX, (vertex.y - origin[1]) * PX, (origin[2] - vertex.z) * PX);
        const [u,v] = cornersUV[(i + (coords[4] || 0) / 90) % 4];
        uv.push(u / size, 1 - v / size);
      }
      indices.push(base,base+1,base+2,base,base+2,base+3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }
  function buildJesulutoModel(skin, parent, opts) {
    const tex = jlTextureFilter(new THREE.CanvasTexture(skin));
    jlEyesTexture ||= jlTextureFilter(new THREE.TextureLoader().load(JESULUTO_BBS.eyes));
    const bodyMat = fighterToonMaterial(tex, 0.5, THREE.FrontSide, { spec: 0.26 }), eyeMat = fighterToonMaterial(jlEyesTexture, 0.5, THREE.FrontSide, { spec: 0.45 });
    const root = new THREE.Group(), filmRoot = new THREE.Group();
    root.add(filmRoot);
    const source = JESULUTO_BBS.groups, groups = {film_root:filmRoot};
    for (const name of Object.keys(source)) groups[name] = new THREE.Group();
    for (const [name, bone] of Object.entries(source)) {
      const g = groups[name];
      const parentBone = source[bone.parent];
      const o = !parentBone || (bone.eye && !parentBone.eye) ? [0,0,0] : parentBone.origin;
      g.name = name;
      g.position.set((o[0]-bone.origin[0])*PX, (bone.origin[1]-o[1])*PX, (o[2]-bone.origin[2])*PX);
      (groups[bone.parent] || filmRoot).add(g);
      for (const cube of bone.cubes || []) {
        const geo = jlCubeGeometry(cube, bone.origin, bone.eye ? 16 : 64);
        if (!bone.eye) addOutlineOffset(geo, 0.34 * PX);
        const mesh = new THREE.Mesh(geo, bone.eye ? eyeMat : bodyMat);
        mesh.castShadow = !bone.eye;
        g.add(mesh);
        if (!bone.eye) mesh.add(new THREE.Mesh(geo, OUTLINE_MAT));
      }
    }
    const parts = {torso:groups.body, head:groups.head, armL:groups.left_arm, armR:groups.right_arm, legL:groups.left_leg, legR:groups.right_leg};
    const bind = Object.fromEntries(Object.entries(parts).map(([name, g]) => [name,g.position.clone()]));
    const rest = Object.fromEntries(Object.entries(groups).map(([name, g]) => [name,g.position.clone()]));
    const animatedExtras = ['film_root','low_anchor','low_body','torso','headwear','Cordones-Anchor','Cord-izq','Cord-der','eyes_anchor','eyes_pupil_l','eyes_pupil_r'];
    parent.add(root);
    return {root, inner:groups.anchor, ...parts, bind, tex, mats:[bodyMat,eyeMat], parent, jlGlitch: !!(opts && opts.glitch), jlRig:{groups, rest, animatedExtras}};
  }
  // Cabeza entera de un .bbmodel (boca con bisagra, dientes, lengua, pelo): js/graficos/cabezas_bbs.js, hecha con tools/cabeza_bbs.py.
  // Esconde la cabeza de caja y cuelga las piezas del mismo hueso `head`, con la skin del personaje como textura.
  function montarCabezaBBS(m, D) {
    for (const o of m.head.children) if (o.isMesh) o.visible = false;
    const base = m.mats[0], over = m.mats[1], G = {};
    const geo = (p, u) => {
      const n = p.length / 12, pos = new Float32Array(p.length), idx = [];
      for (let i = 0; i < p.length; i++) pos[i] = p[i] * PX;
      for (let q = 0; q < n; q++) { const b = q * 4; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }   // esquinas: arriba-izq, arriba-der, abajo-izq, abajo-der
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(u), 2));
      g.setIndex(idx); g.computeVertexNormals(); return g;
    };
    for (const gd of D.grupos) {
      const grp = new THREE.Group(); grp.name = gd.n; grp.position.set(gd.piv[0] * PX, gd.piv[1] * PX, gd.piv[2] * PX);
      (gd.padre ? G[gd.padre] : m.head).add(grp); G[gd.n] = grp;
      if (gd.cuerpo.length) {
        const g = addOutlineOffset(geo(gd.cuerpo, gd.uvc), .3 * PX), me = new THREE.Mesh(g, base); me.castShadow = true; grp.add(me);
        const ol = new THREE.Mesh(g, OUTLINE_MAT); m.outlines.push(ol); me.add(ol);
      }
      if (gd.capa.length) grp.add(new THREE.Mesh(geo(gd.capa, gd.uvk), over));
    }
    m.cabezaG = G; m.boca = D.boca ? G[D.boca] : null;
    return m;
  }
  // ---- SKINS DEL JUEGO CON MODELO (js/graficos/skins_modelo.js, hechas con tools/skin_modelo.py): estilo Fortnite.
  // Se arma el cuerpo de caja de siempre (así TODAS las animaciones, armas y cosméticos siguen igual), se esconden sus cubos
  // y de cada hueso (head, torso, armR, armL, legR, legL) se cuelgan las piezas del modelo con su propia textura.
  const SKM_TEX = {};
  function skmTextura(id, D) {
    if (SKM_TEX[id]) return SKM_TEX[id];
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const tex = new THREE.CanvasTexture(cv); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
    const img = new Image();
    let intento = 0;
    img.onload = () => { cv.width = img.naturalWidth; cv.height = img.naturalHeight; cv.getContext('2d').drawImage(img, 0, 0); tex.needsUpdate = true; tex.userData.ok = true; };
    img.onerror = () => { if (++intento <= 4) setTimeout(() => { img.src = D.tex + '?r=' + Date.now(); }, 400 * intento); };
    img.src = D.tex;
    return (SKM_TEX[id] = tex);
  }
  const SKM_PIV = { head: [0, 24, 0], torso: [0, 12, 0], armR: [-6, 22, 0], armL: [6, 22, 0], legR: [-2, 12, 0], legL: [2, 12, 0] };   // en el juego (x ya girada)
  // ---- expresiones de las skins con modelo ----
  // Devuelve { right: {ce, cb, by, br, px, py}, left: {...}, boca }: ce = cierra de arriba (0..1), cb = sube el párpado de abajo
  // (ojos chinos), by = alto de la ceja (px), br = giro de la ceja (+ preocupada, - enojada), px/py = pupila (px).
  // 1) f.skmOjosAnim (clips propios de la skin) · 2) f.eyeAnim (ojos de los clips BBS y emotes, formato de los ojos de Javi) · 3) lo que hace.
  const SKM_CARA = {
    nada: {}, enojada: { ce: .3, by: -.3, br: -.45 }, furia: { ce: .1, by: -.35, br: -.5 }, feliz: { cb: .85, by: .15, boca: .4 },
    mareada: { ce: .45, by: -.05, br: .3 }, susto: { by: .3, br: .25, boca: .6 }, guardia: { ce: .2, by: -.2, br: -.3 },
  };
  function skmLado(c) { return { ce: c.ce || 0, cb: c.cb || 0, by: c.by || 0, br: c.br || 0, px: c.px || 0, py: c.py || 0, psx: c.psx == null ? 1 : c.psx, psy: c.psy == null ? 1 : c.psy }; }
  function skmExpresion(f, o, dt, m) {
    o.ab = 0;
    const ahora = performance.now(), sa = (f && f.skmOjosAnim) || m.skmOjosAnim;   // en el menú no hay peleador: la cara la deja el selector en el modelo
    if (sa && ahora - sa.at < 150) return { right: skmLado(sa.v.right || sa.v), left: skmLado(sa.v.left || sa.v), boca: sa.v.boca || 0 };
    if (!f) return { right: skmLado({}), left: skmLado({}) };
    // ojos de los clips del personaje y de los emotes (cubos de los ojos de Javi: párpados ±1 px = cerrado)
    if (f.eyeAnim && f.eyeAnimT != null) {
      if (f.eyeAnimT !== o.eaT) { o.eaT = f.eyeAnimT; o.eaVivo = .15; } else o.eaVivo = (o.eaVivo || 0) - dt;
      if (o.eaVivo > 0) {
        const ea = f.eyeAnim, g = (k, i) => (ea[k] ? ea[k][i] : 0), lado = c => {
          const ceja = g('eyebrow_' + c, 1), punta = g('eyebrow_e' + c, 1), s = c === 'r' ? 1 : -1;
          // giro real de la ceja de BBS (columna 4 de los ojos); clips viejos sin giro: se deduce de la punta como antes
          const giro = ea['eyebrow_' + c] && ea['eyebrow_' + c].length > 3 ? ea['eyebrow_' + c][3] : null;
          const pu = ea['pupil_' + c] || [0, 0, 1];
          return { ce: skmCl(-g('eyelid_' + c + 't', 1), 0, 1), cb: skmCl(g('eyelid_' + c + 'b', 1), 0, 1), by: ceja * .6,
            br: giro != null ? skmCl(s * giro, -.6, .6) : skmCl(-punta * .35, -.45, .45),
            px: skmCl(g('pupil_' + c, 0) * .4, -.45, .45), py: skmCl(g('pupil_' + c, 1) * .25, -.25, .25),
            psx: skmCl(pu[4] == null ? 1 : pu[4], .3, 1.6), psy: skmCl(pu[2] == null ? 1 : pu[2], .3, 1.6) };
        };
        return { right: lado('r'), left: lado('l'), boca: ea.boca || 0 };
      }
    }
    const a = f.action, an = a && a.name;
    let c = SKM_CARA.nada;
    if (f.alive === false) c = SKM_CARA.nada;
    else if (f.grabbed || f.ragdoll > 0) { c = SKM_CARA.susto; o.ab = 1; }
    else if (f.stun > 0 || f.frozen > 0) c = SKM_CARA.mareada;
    else if (an === 'flourish' || f.victory) c = SKM_CARA.feliz;
    else if (an === 'awaken') c = SKM_CARA.furia;
    else if (a && !['stow', 'draw', 'emote'].includes(an)) c = f.awak > 0 ? SKM_CARA.furia : SKM_CARA.enojada;
    else if (f.blocking) c = SKM_CARA.guardia;
    return { right: skmLado(c), left: skmLado(c), boca: c.boca || 0 };
  }
  // ---- VIDA de las skins con modelo: física del pelo, falda y moño + ojos que parpadean y miran ----
  const SKM_FIS = {   // seg: cuánto sigue a la inercia · out/inn: hasta dónde se abre hacia afuera / adentro · lib: giro libre en el otro eje
    hair_back_rig: { seg: .45, out: .62, inn: .04, lib: .3 },
    hair_side_right: { seg: .32, out: .55, inn: .04, lib: .35 }, hair_side_left: { seg: .32, out: .55, inn: .04, lib: .35 },
    bangs_rig: { seg: .12, out: .14, inn: .02, lib: .1 },
    skirt_front: { seg: .38, out: .95, inn: .03, lib: .12, falda: 1 }, skirt_back: { seg: .38, out: .95, inn: .03, lib: .12, falda: 1 },
    skirt_right: { seg: .38, out: .8, inn: .03, lib: .12, falda: 1 }, skirt_left: { seg: .38, out: .8, inn: .03, lib: .12, falda: 1 },
    ribbon_bow: { seg: .2, out: .25, inn: .25, lib: .2 },
    bow_tail_right: { seg: .5, out: .6, inn: .6, lib: .45 }, bow_tail_left: { seg: .5, out: .6, inn: .6, lib: .45 },
  };
  const skmCl = (v, a, b) => v < a ? a : v > b ? b : v;
  // física AUTOMÁTICA para cualquier modelo nuevo: si la pieza no está en SKM_FIS, se elige por el nombre del hueso
  function skmFisDe(n) {
    if (SKM_FIS[n]) return SKM_FIS[n];
    if (/skirt|falda/.test(n)) return { seg: .38, out: .9, inn: .03, lib: .12, falda: 1 };
    if (/hair_back|ponytail|hair_tail|braid|trenza|cape|capa|tail|cola/.test(n)) return { seg: .45, out: .62, inn: .04, lib: .3 };
    if (/hair_side|ear_|oreja/.test(n)) return { seg: .32, out: .55, inn: .04, lib: .35 };
    if (/bang/.test(n)) return { seg: .12, out: .14, inn: .02, lib: .1 };
    if (/necktie|corbata|locket|pendant|colgante|scarf|bufanda/.test(n)) return { seg: .42, out: .55, inn: .12, lib: .3 };   // cuelgan adelante y se balancean
    if (/ribbon|bow/.test(n)) return { seg: .2, out: .25, inn: .25, lib: .2 };
    return null;   // ojos, cejas, boca, lentes: los mueve la cara, no la física
  }
  function skmCrearVida(m, P) {
    const _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _g = new THREE.Vector3(), _c = new THREE.Vector3();
    const fis = [];
    for (const [n, g] of Object.entries(P)) {
      const cfg = skmFisDe(n); if (!cfg) continue;
      const pv = g.userData.piv;
      // eje que abre hacia afuera: piezas de adelante/atrás giran en X, las de los costados en Z
      const lado = Math.abs(pv[0]) > Math.abs(pv[2]) + .5;
      fis.push({ g, cfg, lado, sgn: lado ? Math.sign(pv[0]) : -Math.sign(pv[2] || 1), ax: 0, az: 0, vx: 0, vz: 0, prev: null, pv: new THREE.Vector3(), acc: new THREE.Vector3() });
    }
    const ojo = { t: 0, prox: 1 + Math.random() * 2, dur: .15, doble: false, cierre: 0, px: 0, py: 0, tx: 0, ty: 0, mira: 0, sac: .5, dolor: 0, ab: 0,
      ex: { right: { ce: 0, cb: 0, by: 0, br: 0, px: 0, py: 0, psx: 1, psy: 1 }, left: { ce: 0, cb: 0, by: 0, br: 0, px: 0, py: 0, psx: 1, psy: 1 } } };
    const fx = (k, def) => (P[k] && P[k].userData.p0) || def;
    function paso(dt, cam, f) {
      vida.ultimo = performance.now();
      if (!(dt > 0)) return; dt = Math.min(dt, 1 / 30);
      const comp = window.CF_SKM_COMPORT && CF_SKM_COMPORT[m.skinModelo];
      if (comp && comp.tick) comp.tick(m, dt, f);   // la forma de ser de la skin (idle propio, torpeza…)
      if (comp && comp.post) comp.post(m);
      const sk = m.skmS;
      // --- física ---
      for (const p of fis) {
        const g = p.g, c = p.cfg; g.getWorldPosition(_w);
        if (!p.prev) { p.prev = _w.clone(); }
        const vx = (_w.x - p.prev.x) / dt, vy = (_w.y - p.prev.y) / dt, vz = (_w.z - p.prev.z) / dt;
        _c.set((vx - p.pv.x) / dt, (vy - p.pv.y) / dt, (vz - p.pv.z) / dt); if (_c.length() > 140) _c.setLength(140);
        p.acc.lerp(_c, 1 - Math.exp(-dt * 25));
        p.pv.set(vx, vy, vz); p.prev.copy(_w);
        if (Math.hypot(vx, vy, vz) > 40) { p.pv.set(0, 0, 0); p.acc.set(0, 0, 0); }   // teletransporte: no tironea
        // gravedad efectiva (la pieza se queda atrás cuando el cuerpo acelera) en el espacio del hueso
        _g.set(-p.acc.x * c.seg * .09, -1 - p.acc.y * c.seg * .05, -p.acc.z * c.seg * .09);
        g.parent.getWorldQuaternion(_q); _g.applyQuaternion(_q.invert()).normalize();
        let tx = Math.atan2(-_g.z, -_g.y) * c.seg * 1.6, tz = Math.atan2(_g.x, -_g.y) * c.seg * 1.6;
        const k = 90, d = 2 * .32 * Math.sqrt(k);
        p.vx += (k * (tx - p.ax) - d * p.vx) * dt; p.ax += p.vx * dt;
        p.vz += (k * (tz - p.az) - d * p.vz) * dt; p.az += p.vz * dt;
        // límites: hacia afuera se abre, hacia adentro casi nada (no se mete en el cuerpo)
        const lim = (v, s, out, inn) => s > 0 ? skmCl(v, -inn, out) : skmCl(v, -out, inn);
        let ax, az;
        if (p.lado) { az = lim(p.az, p.sgn, c.out, c.inn); ax = skmCl(p.ax, -c.lib, c.lib); }
        else { ax = lim(p.ax, p.sgn, c.out, c.inn); az = skmCl(p.az, -c.lib, c.lib); }   // sgn: hacia dónde abre (+X abre hacia -z)
        // la falda la empujan las piernas: nunca queda metida dentro del muslo
        if (c.falda) {
          const t = m.torso.rotation, lR = m.legR.rotation, lL = m.legL.rotation;
          const fR = lR.x - t.x, fL = lL.x - t.x;
          if (!p.lado && p.sgn > 0) ax = Math.max(ax, Math.max(0, fR, fL) * .95);   // atrás: la pierna que va hacia atrás la empuja
          if (!p.lado && p.sgn < 0) ax = Math.min(ax, Math.min(0, fR, fL) * .95);   // adelante: la pierna que sube la levanta
          if (p.lado && p.sgn < 0) az = Math.min(az, Math.min(0, lR.z - t.z) * .95);
          if (p.lado && p.sgn > 0) az = Math.max(az, Math.max(0, lL.z - t.z) * .95);
        }
        if (ax !== p.ax) { p.ax = ax; p.vx *= -.2; } if (az !== p.az) { p.az = az; p.vz *= -.2; }
        g.rotation.set(ax, 0, az); g.updateMatrixWorld(true);
      }
      // --- ojos ---
      const o = ojo; o.t += dt;
      o.dolor = Math.max(0, o.dolor - dt);
      if (f && f.flashT > 0) o.dolor = .5;
      const netEye = f && f.remote && f.net && Array.isArray(f.net.ey) && f.net.ey.length >= 3 ? f.net.ey : null;
      if (netEye) {
        // jugador remoto: copia exactamente la mirada y parpadeo del otro jugador (1:1)
        const kEye = 1 - Math.exp(-dt * 28);
        o.px += (skmCl(+netEye[0] || 0, -.45, .45) - o.px) * kEye;
        o.py += (skmCl(+netEye[1] || 0, -.25, .25) - o.py) * kEye;
        o.cierre += (skmCl(+netEye[2] || 0, 0, 1) - o.cierre) * (1 - Math.exp(-dt * 45));
      } else {
        let cierre = 0;
        if (o.t > o.prox) { const u = (o.t - o.prox) / o.dur; cierre = u < .5 ? u * 2 : 2 - u * 2; if (u >= 1) { o.t = 0; o.prox = o.doble ? .12 : 1.8 + Math.random() * 3.2; o.doble = !o.doble && Math.random() < .25; } }
        if (f && f.alive === false) cierre = 1;
        cierre = Math.max(skmCl(cierre, 0, 1), o.dolor > 0 ? .55 : 0, sk ? sk.cierre || 0 : 0);
        if (sk && sk.abiertos) cierre = 0;
        o.cierre += (cierre - o.cierre) * (1 - Math.exp(-dt * 70));
        // la mirada: a ratos a la cámara, a ratos de reojo
        o.sac -= dt;
        if (o.sac <= 0) { o.sac = .6 + Math.random() * 2; o.mira = Math.random() < .55 ? 1 : 0; o.tx = (Math.random() * 2 - 1) * .38; o.ty = (Math.random() * 2 - 1) * .14; }
        let tx = o.tx, ty = o.ty;
        if (o.mira && cam && m.head) {
          m.head.updateWorldMatrix(true, false); _c.setFromMatrixPosition(cam.matrixWorld); m.head.worldToLocal(_c);
          if (_c.z > 0) { tx = skmCl(_c.x / Math.max(.5, _c.z) * .9, -.4, .4); ty = skmCl((_c.y - 3 * PX) / Math.max(.5, _c.z) * .6, -.18, .18); }
        }
        if (sk) { tx = skmCl(tx + (sk.pupX || 0), -.42, .42); ty = skmCl(ty + (sk.pupY || 0), -.2, .2); }
        o.px += (tx - o.px) * (1 - Math.exp(-dt * 22)); o.py += (ty - o.py) * (1 - Math.exp(-dt * 22));
        if (f && !f.remote) f._skmEye = [Math.round(o.px * 100) / 100, Math.round(o.py * 100) / 100, Math.round(o.cierre * 100) / 100, sk ? Math.round((sk.gafas || 0) * 100) / 100 : 0];
      }
      // expresión: la de la animación en curso (emotes y clips con ojos) o, si no hay, la de lo que está haciendo
      const X = skmExpresion(f, o, dt, m), kx = 1 - Math.exp(-dt * 24);
      for (const L of ['right', 'left']) {
        const q = o.ex[L], x = X[L], s = L === 'right' ? 1 : -1;
        for (const k in q) q[k] += ((x[k] || 0) - q[k]) * kx;
        const ce = o.ab > .5 ? 0 : Math.max(o.cierre, q.ce), sy = 1 - .88 * Math.max(ce, q.cb * .85);
        const e = P['eye_' + L + '_rig'], pu = P['pupil_rig_' + L], up = P['eyelid_upper_' + L], dn = P['eyelid_lower_' + L], br = P['eyebrow_' + L];
        if (e) e.scale.y = sy;
        if (pu) { pu.scale.set(q.psx, sy * q.psy, 1); pu.position.set(pu.userData.p0.x + (o.px + q.px) * PX, pu.userData.p0.y + (o.py + q.py) * PX * sy, pu.userData.p0.z); }
        if (up) up.position.y = up.userData.p0.y - ce * .82 * PX;
        if (dn) dn.position.y = dn.userData.p0.y + (ce * .12 + q.cb * .7) * PX;   // cb: el párpado de abajo sube (ojos chinos, felices)
        if (br) { br.position.y = br.userData.p0.y + (o.dolor > 0 ? -.18 : o.py * .4 - ce * .1 + q.by) * PX; br.rotation.z = s * (o.dolor > 0 ? .28 : q.br); }   // br > 0 preocupada, < 0 enojada
      }
      if (P.mouth_rig) { P.mouth_rig.scale.x = o.dolor > 0 ? .7 : 1 + (X.boca || 0) * .25; P.mouth_rig.scale.y = (sk ? sk.boca || 1 : 1) * (1 + (X.boca || 0) * .5); }
      if (P.glasses) {
        const gaf = netEye && netEye.length >= 4 ? (+netEye[3] || 0) : (sk ? sk.gafas || 0 : 0);
        P.glasses.position.y = P.glasses.userData.p0.y - gaf * PX;   // los lentes se le resbalan
      }
    }
    const vida = (dt, cam, f) => paso(dt, cam, f);
    vida.ultimo = 0; vida.ojo = ojo; let fbT = 0;
    vida.fb = (now, cam) => { if (now - fbT < 4) return; const dt = fbT ? (now - fbT) / 1000 : 0; fbT = now; paso(dt, cam, null); vida.ultimo = 0; };
    return vida;
  }
  // ---- ESTILO de cada skin sobre TODAS las animaciones (se suma a la pose del Animator, cuadro a cuadro) ----
  const SKM_ESTILO = {
    // los de cada skin viven en su archivo (Ali: js/graficos/skins_ali.js → window.CF_SKM_COMPORT.ali.estilo)
  };
  function montarSkinModelo(m, id) {
    const D = window.CF_SKINS_MODELO && CF_SKINS_MODELO[id]; if (!D) return m;
    const tex = skmTextura(id, D);
    const mat = fighterToonMaterial(tex, 'cutout', THREE.FrontSide, { spec: 0.3 });
    const skmOl = [];
    const geo = (p, u) => {
      const n = p.length / 12, pos = new Float32Array(p.length), idx = [];
      for (let i = 0; i < p.length; i++) pos[i] = p[i] * PX;
      for (let q = 0; q < n; q++) { const b = q * 4; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(u), 2));
      g.setIndex(idx); g.computeVertexNormals(); return g;
    };
    // altura del pivote de cada parte en el modelo de caja (desde los pies), para ubicar las piezas aunque el brazo sea fino
    const base = { torso: [0, 12, 0], head: [0, 24, 0], armR: [m.bind.armR.x / PX, 22, 0], armL: [m.bind.armL.x / PX, 22, 0], legR: [m.bind.legR.x / PX, 12, 0], legL: [m.bind.legL.x / PX, 12, 0] };
    const mallas = (grp, d) => {
      if (d.cuerpo.length) {
        const g = addOutlineOffset(geo(d.cuerpo, d.uvc), .28 * PX), me = new THREE.Mesh(g, mat); me.castShadow = true; grp.add(me);
        const ol = new THREE.Mesh(g, OUTLINE_MAT); m.outlines.push(ol); skmOl.push(ol); me.add(ol);
      }
      if (d.det.length) { const me = new THREE.Mesh(geo(d.det, d.uvd), mat); me.castShadow = true; grp.add(me); }
    };
    const piezas = {}, ocultos = [], grupos = [];
    for (const [parte, d] of Object.entries(D.partes)) {
      const hueso = m[parte]; if (!hueso) continue;
      for (const o of hueso.children) if (o.isMesh) { ocultos.push([o, o.visible]); o.visible = false; }   // el cubo de caja (y su contorno, que cuelga de él)
      const grp = new THREE.Group(); grp.name = 'skm_' + parte;
      const P = SKM_PIV[parte], B = base[parte]; grp.position.set((P[0] - B[0]) * PX, (P[1] - B[1]) * PX, 0);
      mallas(grp, d);
      for (const sb of d.subs || []) {   // piezas sueltas (pelo, falda, moño, ojos): se mueven con física o con la cara
        const sg = new THREE.Group(); sg.name = 'skm_' + sb.n; sg.position.set(sb.piv[0] * PX, sb.piv[1] * PX, sb.piv[2] * PX);
        sg.userData.p0 = sg.position.clone(); sg.userData.piv = sb.piv;
        mallas(sg, sb); grp.add(sg); piezas[sb.n] = sg;
      }
      hueso.add(grp); grupos.push(grp);
    }
    m.skmPiezas = piezas; m.skmMontaje = { ocultos, grupos, skmOl, mat };
    m.skmVida = skmCrearVida(m, piezas);
    const comp = window.CF_SKM_COMPORT && CF_SKM_COMPORT[id];
    m.skmEstilo = (comp && comp.estilo) || SKM_ESTILO[id] || null;
    // en el menú y en los visores nadie llama a skmVida: se mueve sola justo antes de dibujarse
    // (un triángulo vacío que se dibuja PRIMERO, así lo que toca —la lanza, el pelo— ya sale bien en este mismo cuadro)
    const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    const ancla = new THREE.Mesh(ag, mat); ancla.renderOrder = -1e6; ancla.frustumCulled = false; ancla.name = 'skm_ancla'; m.root.add(ancla);
    ancla.onBeforeRender = (r, sc, cam) => { const now = performance.now(); if (m.skmVida && now - m.skmVida.ultimo > 80) m.skmVida.fb(now, cam); };
    m.skmMontaje.ancla = ancla;
    m.mats.push(mat); m.skinModelo = id; m.skmTex = tex;
    return m;
  }
  // saca una skin con modelo y deja el cuerpo de caja como estaba (para cambiar de modelo en medio de la pelea:
  // Rocket → Chara al despertar). Devuelve true si había una puesta.
  function quitarSkinModelo(m) {
    const M = m && m.skmMontaje; if (!M) return false;
    for (const g of M.grupos) { g.parent && g.parent.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    for (const [o, v] of M.ocultos) o.visible = v;
    if (M.ancla) { m.root.remove(M.ancla); M.ancla.geometry.dispose(); }
    m.outlines = m.outlines.filter(o => !M.skmOl.includes(o));
    const i = m.mats.indexOf(M.mat); if (i >= 0) m.mats.splice(i, 1);
    M.mat.dispose();
    m.skmMontaje = m.skmPiezas = m.skmVida = m.skmEstilo = m.skmTex = m.skmS = null; m.skinModelo = null;   // skmS: el estado de la personalidad (no pasa a la otra skin)
    return true;
  }
  window.CF_SKM = { montar: montarSkinModelo, quitar: quitarSkinModelo };   // para los efectos que cambian de modelo (despertar_fx.js)
  function buildFighterModel(ch, skin, custom, slim, parent, opts) {
    const skm = opts && opts.skinModelo && window.CF_SKINS_MODELO && CF_SKINS_MODELO[opts.skinModelo] ? opts.skinModelo : null;
    if (ch.screenHead && !skm && (!custom || (opts && opts.glitch))) return buildJesulutoModel(skin, parent, opts);
    if (skm) return montarSkinModelo(buildModel(skin, slim, parent), skm);   // la skin con modelo va sobre el cuerpo de caja (tambien en Jesuluto)
    const m = buildModel(skin, slim, parent), cab = !custom && window.CF_CABEZAS && CF_CABEZAS[ch.id];
    return cab ? montarCabezaBBS(m, cab) : m;
  }

  return {
    faceRects, makeSkinCanvas, normalizeSkin, detectSlim, headPortrait,
    PX, TOON_GRAD, OUTLINE_MAT, addOutlineOffset, boxUV, fighterToonMaterial, buildModel, disposeModel,
    JESULUTO_BBS, JL_CUBE_FACES,
    get jlEyesTexture() { return jlEyesTexture; },
    set jlEyesTexture(v) { jlEyesTexture = v; },
    jlTextureFilter, jlCubeGeometry, buildJesulutoModel, buildFighterModel, montarSkinModelo
  };
};
