// ====================================================================
// RENDIMIENTO: detección del equipo, presupuestos por calidad y técnicas
// ====================================================================
// window.CF_PERF lo usan calidad_post.js (presets / auto), emisor_rbx.js
// (tope de partículas), physics.js (losas / humo) y game.js (tareas
// decorativas a medio ritmo). Documentado en docs/GRAFICOS.md.
//
//  - detectar(): puntaje del equipo (GPU, núcleos, RAM, móvil, pantalla)
//    y nivel recomendado: 'ultra' | 0 Alta | 1 Media | 2 Baja | 3 Mínima | 4 Ultra baja
//  - PRESETS: lo que cambia cada nivel (sombras, brillo, resolución,
//    distancia de dibujado, partículas, cadencia de sombras...)
//  - distancia(): recorta la cámara y la niebla según la distancia de
//    dibujado (todo lo que queda más lejos ni se manda a la GPU) y achica
//    los domos de cielo para que no se corten
//  - medioRitmo(clave, dt, fn): corre tareas decorativas 1 de cada 2
//    cuadros en calidades bajas, sumando el tiempo que se saltó
window.CF_PERF = (function () {
  const nav = typeof navigator !== 'undefined' ? navigator : {};
  const ua = nav.userAgent || '';

  // ------------------------------------------------------------------ niveles
  // fx = multiplicador de partículas/efectos, dest = destrucción, dist = distancia de dibujado (m)
  // prMax = tope de densidad de píxeles, shEvery = cada cuántos cuadros se recalculan las sombras
  const PRESETS = {
    pcdx:  { nombre: 'PC DirectX', shadows: 'pcdx', bloom: 'anime', scale: 1.0, outlines: true, speedlines: true, godrays: true, auras: true, dust: true, contactShadows: true, dist: 340, fx: 1.05, dest: 1.1, prMax: 1.25, shEvery: 4 },
    ultra: { nombre: 'Ultra', shadows: 'ultra', bloom: 'anime', scale: 1.0, outlines: true, speedlines: true, godrays: true, auras: true, dust: true, contactShadows: true, dist: 360, fx: 1.15, dest: 1.15, prMax: 1.35, shEvery: 4 },
    comp: { nombre: 'Competitivo', shadows: 'off', bloom: 'off', scale: 1.0, outlines: true, speedlines: true, godrays: false, auras: true, dust: false, contactShadows: true, dist: 240, fx: 0.75, dest: 0.85, prMax: 1.0, shEvery: 6 },
    0: { nombre: 'Alta', shadows: 'soft', bloom: 'anime', scale: 1.0, outlines: true, speedlines: true, godrays: true, auras: true, dust: true, contactShadows: true, dist: 310, fx: 0.95, dest: 1, prMax: 1.2, shEvery: 5 },
    1: { nombre: 'Media', shadows: 'hard', bloom: 'subtle', scale: 1.0, outlines: true, speedlines: true, godrays: false, auras: true, dust: true, contactShadows: true, dist: 230, fx: 0.75, dest: 1, prMax: 1.0, shEvery: 5 },
    2: { nombre: 'Baja', shadows: 'off', bloom: 'off', scale: 0.95, outlines: false, speedlines: true, godrays: false, auras: true, dust: false, contactShadows: true, dist: 170, fx: 0.50, dest: 0.8, prMax: 1.0, shEvery: 6 },
    3: { nombre: 'Mínima', shadows: 'off', bloom: 'off', scale: 0.80, outlines: false, speedlines: false, godrays: false, auras: false, dust: false, contactShadows: false, dist: 125, fx: 0.30, dest: 0.45, prMax: 0.9, shEvery: 6 },
    4: { nombre: 'Ultra baja', shadows: 'off', bloom: 'off', scale: 0.68, outlines: false, speedlines: false, godrays: false, auras: false, dust: false, contactShadows: false, dist: 95, fx: 0.15, dest: 0.25, prMax: 0.75, shEvery: 6 },
  };

  // ------------------------------------------------------------------ detección
  const RE_SOFT = /swiftshader|llvmpipe|software|basic render|softpipe|microsoft basic/i;
  const RE_WEAK = /mali-(4|t[0-9])|mali-g(31|51|52|57|68)|adreno.?\(?tm\)? ?[1-5]\d\d|adreno.?\(?tm\)? ?6[0-1][0-2]|powervr|sgx|vivante|videocore|intel.*[^u]hd graphics( [2-5]\d{2,3})?\b|intel.*gma|radeon r[2-5]|geforce (8|9|[1-7]\d\d)\d?\b/i;
  const RE_INTEGRATED = /intel.*(uhd|iris|hd)|radeon.*(graphics|vega)|vega \d|mali|adreno|apple gpu|angle.*intel/i;
  const RE_STRONG = /rtx|gtx 10[78]0|gtx 1660|gtx 980|rx ?5[67]00|rx ?[67]\d{3}|radeon pro|arc a[57]|apple m[1-4]/i;
  const INFO = { gpu: '', movil: false, nucleos: (typeof window !== 'undefined' && window.__CF_PC_APP && window.__CF_PC_APP.cores) || nav.hardwareConcurrency || 0, ram: (typeof window !== 'undefined' && window.__CF_PC_APP && window.__CF_PC_APP.ramGb) || nav.deviceMemory || 0, dpr: (typeof devicePixelRatio !== 'undefined' && devicePixelRatio) || 1, puntaje: 0, nivel: 0, soft: false, debil: false, integrada: false, fuerte: false, motivo: [] };
  let detectado = false;
  let _ren = null;
  function detectar(renderer) {
    if (renderer) _ren = renderer;
    if (detectado) return INFO;
    detectado = true;
    try {
      const gl = renderer && renderer.getContext();
      const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
      INFO.gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : (gl ? String(gl.getParameter(gl.RENDERER)) : '');
      INFO.maxTex = gl ? gl.getParameter(gl.MAX_TEXTURE_SIZE) : 0;
    } catch (e) { }
    const touch = (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches) || (nav.maxTouchPoints || 0) > 1;
    INFO.movil = /Android|iPhone|iPad|iPod|Mobile|Silk|Kindle/i.test(ua) || (touch && Math.min(screen.width || 9999, screen.height || 9999) < 900);
    INFO.soft = RE_SOFT.test(INFO.gpu);
    INFO.debil = RE_WEAK.test(INFO.gpu);
    INFO.fuerte = RE_STRONG.test(INFO.gpu);
    INFO.integrada = !INFO.fuerte && RE_INTEGRATED.test(INFO.gpu);
    let s = 100; const M = INFO.motivo;
    if (INFO.soft) { s -= 100; M.push('sin aceleración gráfica'); }
    if (INFO.movil) { s -= 30; M.push('teléfono o tablet'); }
    if (INFO.debil) { s -= 35; M.push('GPU modesta'); }
    else if (INFO.integrada) { s -= 22; M.push('GPU integrada'); }
    if (INFO.movil && /apple gpu/i.test(INFO.gpu)) { s += 12; M.push('GPU Apple'); }
    if (INFO.fuerte) { s += 15; M.push('GPU dedicada potente'); }
    if (INFO.nucleos && INFO.nucleos <= 2) { s -= 25; M.push(INFO.nucleos + ' núcleos'); }
    else if (INFO.nucleos && INFO.nucleos <= 4) { s -= 10; M.push(INFO.nucleos + ' núcleos'); }
    if (INFO.ram && INFO.ram <= 2) { s -= 25; M.push(INFO.ram + ' GB de RAM'); }
    else if (INFO.ram && INFO.ram <= 4) { s -= 10; M.push(INFO.ram + ' GB de RAM'); }
    if (INFO.maxTex && INFO.maxTex < 4096) { s -= 15; M.push('texturas máx. ' + INFO.maxTex); }
    // pantallas enormes (4K) cuestan mucho a la GPU aunque sea buena
    const px = (screen.width || 1920) * (screen.height || 1080) * Math.min(2, INFO.dpr) ** 2;
    if (px > 8.5e6 && !INFO.fuerte) { s -= 10; M.push('pantalla de muy alta resolución'); }
    INFO.puntaje = s;
    INFO.nivel = s >= 108 ? 'ultra' : s >= 82 ? 0 : s >= 62 ? 1 : s >= 42 ? 2 : s >= 20 ? 3 : 4;
    if (INFO.movil && (INFO.nivel === 'ultra' || INFO.nivel < 2)) INFO.nivel = 2; // en teléfono arranca sin sombras ni post-procesado pesado (60 FPS estables)
    return INFO;
  }

  // ------------------------------------------------------------------ estado actual (lo llena calidad_post.js)
  const STATE = { nivel: 0, ultra: false, fx: 1, dest: 1, dist: 400, shEvery: 2, prMax: 1.5, superficie: true };

  // ------------------------------------------------------------------ distancia de dibujado
  const SKY_BASE = new Map();   // malla de cielo -> radio original
  let skyScan = 0;
  const DEF_FAR = 400;
  function distancia(scene, camera) {
    marcarCiudad(scene);
    const want = Math.max(60, Math.min(DEF_FAR, STATE.dist || DEF_FAR));
    if (camera.far > DEF_FAR + 1) return;             // una cinemática pidió más (Ojo del Cosmos): no tocar
    if (Math.abs(camera.far - want) > 0.5) { camera.far = want; camera.updateProjectionMatrix(); }
    if (scene.fog && scene.fog.far > want * 0.97) {   // la niebla tapa el borde antes de que se corte
      scene.fog.far = want * 0.97;
      if (scene.fog.near > scene.fog.far * 0.5) scene.fog.near = scene.fog.far * 0.5;
    }
    // domos de cielo (BackSide grandes): se achican para que entren antes del plano lejano
    if (--skyScan <= 0) {
      skyScan = 240;
      for (const o of scene.children) {
        if (!o.isMesh || SKY_BASE.has(o) || !o.material || o.material.side !== THREE.BackSide || !o.geometry) continue;
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        const r = o.geometry.boundingSphere ? o.geometry.boundingSphere.radius : 0;
        if (r > 200) SKY_BASE.set(o, { r, s: o.scale.x || 1 });
      }
    }
    for (const [o, b] of SKY_BASE) {
      const k = Math.min(1, (want * 0.92) / (b.r * b.s));
      const sc = b.s * k;
      if (Math.abs(o.scale.x - sc) > 1e-3) o.scale.setScalar(sc);
    }
  }

  // ------------------------------------------------------------------ tareas decorativas a medio ritmo
  const LT = {};
  function medioRitmo(clave, dt, fn) {
    // Tareas decorativas (playa, mar, tráfico lejano, cartel): limitar a ~45 Hz en Alta/Ultra y ~28 Hz en Media/Baja
    // evita desperdiciar CPU a 144-240 Hz sin que se note diferencia visual.
    const minStep = (STATE.nivel >= 2 && !STATE.ultra) ? (1 / 28) : (1 / 45);
    const e = LT[clave] || (LT[clave] = { acc: 0 });
    e.acc += dt;
    if (e.acc < minStep) return;
    const d = e.acc; e.acc = 0;
    return fn(d);
  }

  // ------------------------------------------------------------------ matrices: saltar lo oculto que no se mueve
  // three.js recalcula la matriz de TODOS los objetos cada cuadro (~5.500 en Ciudad Aurora: 3,5 ms en un PC
  // potente, mucho más en un teléfono), aunque estén ocultos. Los objetos marcados con cfSkip (edificios,
  // props, mar, centro comercial... todo estático) no se recorren mientras estén ocultos; si su padre se movió
  // en ese tiempo quedan marcados como "viejos" y se recalculan enteros al volver a verse.
  let parcheOk = false;
  function instalarSaltoOcultos() {
    if (parcheOk || typeof THREE === 'undefined') return;
    parcheOk = true;
    const P3 = THREE.Object3D.prototype;
    P3.updateMatrixWorld = function (force) {
      if (this.matrixAutoUpdate) this.updateMatrix();
      if (this.matrixWorldNeedsUpdate || force) {
        if (this.parent === null) this.matrixWorld.copy(this.matrix);
        else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix);
        this.matrixWorldNeedsUpdate = false;
        force = true;
      }
      const ch = this.children;
      for (let i = 0, l = ch.length; i < l; i++) {
        const c = ch[i];
        if (c.cfSkip === true && c.visible === false) { if (force) c.cfStale = true; continue; }
        if (c.cfStale === true) { c.cfStale = false; c.updateMatrixWorld(true); }
        else c.updateMatrixWorld(force);
      }
    };
  }
  instalarSaltoOcultos();
  // marca objetos estáticos (raíces): sus subárboles ocultos se saltan
  function estatico(...objs) {
    for (const o of objs) {
      if (!o) continue;
      if (Array.isArray(o)) { for (const x of o) if (x && x.isObject3D) x.cfSkip = true; }
      else if (o.isObject3D) o.cfSkip = true;
    }
  }
  // de paso, en cada barrido se marcan solos los hijos de la escena que el culling de la ciudad maneja
  // y se aplican optimizaciones 3D reales: Backface Culling (no dibujar caras interiores de sólidos)
  // y Frustum Culling con boundingSphere exacto para no renderizar lo que está detrás de la cámara.
  const SOLID_GEO_RE = /^(Box|Cylinder|Sphere|Cone|Torus|Octahedron|Icosahedron|Dodecahedron|Lathe)/;
  let marcaScan = 0;
  function optimizarSolido(o) {
    if (!o || !o.isMesh || o.userData._cfOpt) return;
    o.userData._cfOpt = 1;
    const g = o.geometry;
    const m = o.material;
    // 1) Backface Culling: en geometrías cerradas opacas nunca hace falta dibujar caras internas
    if (g && m && !Array.isArray(m) && !m.transparent && !(m.alphaTest > 0) && m.side === THREE.DoubleSide) {
      if (SOLID_GEO_RE.test(g.type || '')) {
        m.side = THREE.FrontSide;
        m.needsUpdate = true;
      }
    }
    // 2) Frustum Culling en mallas estáticas con boundingSphere válida
    if (g && !g.boundingSphere && g.attributes && g.attributes.position) {
      try { g.computeBoundingSphere(); } catch (e) { }
    }
    if (o.isInstancedMesh && o.count > 0 && o.frustumCulled === false && typeof o.computeBoundingSphere === 'function') {
      // Solo activar frustumCulled si no es una malla dinámica que cambia matrices cada frame (partículas/peces/kelp)
      const u = o.userData || {};
      if (!u.dynamicInstances && o.matrixAutoUpdate === false) {
        try {
          o.computeBoundingSphere();
          if (o.boundingSphere && isFinite(o.boundingSphere.radius) && o.boundingSphere.radius > 0) {
            o.frustumCulled = true;
          }
        } catch (e) { }
      }
    }
  }
  function marcarCiudad(scene) {
    if (--marcaScan > 0) return;
    marcaScan = 300;
    for (const o of scene.children) {
      const u = o.userData;
      if (u && (u.cull || u.propCull || u.isProp || u.mapItem || u.atmosphere)) o.cfSkip = true;
      if (o.isMesh) optimizarSolido(o);
    }
    if (window.BBM) estatico(window.BBM);
  }

  // ------------------------------------------------------------------ fusión de mallas estáticas por material Y sector espacial (64m)
  // Agrupar por celda espacial 64x64m reduce draw calls Y mantiene Frustum Culling real:
  // si la cámara mira al Norte, los sectores detrás (Sur/Este/Oeste) ni se mandan a la GPU.
  const _tmpPos = typeof THREE !== 'undefined' ? new THREE.Vector3() : null;
  function fusionarEstaticos(root, onlyDirect = false) {
    if (!root || typeof THREE === 'undefined') return 0;
    root.updateMatrixWorld(true);
    const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const rel = new THREE.Matrix4();
    const buckets = new Map();
    const CHUNK = 96;
    const collect = (node, blocked) => {
      const stop = blocked || !!(node.userData && node.userData.noMerge);
      const list = node.children ? node.children.slice() : [];
      for (let i = 0; i < list.length; i++) {
        const c = list[i];
        if (c.visible === false) continue;
        const cStop = stop || !!(c.userData && c.userData.noMerge);
        if (!cStop && c.isMesh && !c.isInstancedMesh && !c.isSkinnedMesh && (!c.children || !c.children.length) && c.geometry && c.geometry.attributes && c.geometry.attributes.position && c.material && !Array.isArray(c.material)) {
          const a = c.geometry.attributes;
          // Backface Culling en sólidos cerrados antes de fusionar
          if (!c.material.transparent && !(c.material.alphaTest > 0) && c.material.side === THREE.DoubleSide && SOLID_GEO_RE.test(c.geometry.type || '')) {
            c.material.side = THREE.FrontSide;
          }
          _tmpPos.setFromMatrixPosition(c.matrixWorld);
          const cx = Math.floor(_tmpPos.x / CHUNK);
          const cz = Math.floor(_tmpPos.z / CHUNK);
          const key = cx + ',' + cz + '|' + c.material.uuid + '|' + (c.castShadow ? 1 : 0) + '|' + (c.receiveShadow ? 1 : 0) + '|' + (a.uv ? 1 : 0) + '|' + (a.color ? 1 : 0) + '|' + (a.aOutlineOffset ? 1 : 0);
          let b = buckets.get(key);
          if (!b) { b = { mat: c.material, cast: c.castShadow, recv: c.receiveShadow, uv: !!a.uv, col: !!a.color, ol: !!a.aOutlineOffset, fc: true, meshes: [] }; buckets.set(key, b); }
          b.meshes.push(c);
        } else if (!onlyDirect && !cStop && c.children && c.children.length) {
          collect(c, cStop);
        }
      }
    };
    collect(root, false);
    let saved = 0;
    buckets.forEach(b => {
      if (b.meshes.length < 2) return;
      const geos = [];
      let totalVerts = 0;
      for (let i = 0; i < b.meshes.length; i++) {
        const m = b.meshes[i];
        const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
        rel.multiplyMatrices(invRoot, m.matrixWorld);
        g.applyMatrix4(rel);
        if (!g.attributes.normal) g.computeVertexNormals();
        totalVerts += g.attributes.position.count;
        geos.push(g);
      }
      const pos = new Float32Array(totalVerts * 3);
      const nrm = new Float32Array(totalVerts * 3);
      const uv = b.uv ? new Float32Array(totalVerts * 2) : null;
      const col = b.col ? new Float32Array(totalVerts * 3) : null;
      const ol = b.ol ? new Float32Array(totalVerts * 3) : null;
      let off3 = 0, off2 = 0;
      for (let i = 0; i < geos.length; i++) {
        const g = geos[i], gp = g.attributes.position, gn = g.attributes.normal;
        pos.set(gp.array, off3);
        nrm.set(gn.array, off3);
        if (uv && g.attributes.uv) uv.set(g.attributes.uv.array, off2);
        if (col && g.attributes.color) col.set(g.attributes.color.array, off3);
        if (ol && g.attributes.aOutlineOffset) ol.set(g.attributes.aOutlineOffset.array, off3);
        off3 += gp.count * 3;
        off2 += gp.count * 2;
        g.dispose();
      }
      const mg = new THREE.BufferGeometry();
      mg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      mg.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
      if (uv) mg.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      if (col) mg.setAttribute('color', new THREE.BufferAttribute(col, 3));
      if (ol) mg.setAttribute('aOutlineOffset', new THREE.BufferAttribute(ol, 3));
      mg.computeBoundingSphere();
      const merged = new THREE.Mesh(mg, b.mat);
      merged.castShadow = b.cast;
      merged.receiveShadow = b.recv;
      merged.frustumCulled = b.fc;
      merged.updateMatrix();
      merged.matrixAutoUpdate = false;
      root.add(merged);
      for (let i = 0; i < b.meshes.length; i++) {
        const m = b.meshes[i];
        if (m.parent) m.parent.remove(m);
        if (m.geometry && !(m.geometry.userData && m.geometry.userData.shared)) m.geometry.dispose();
      }
      saved += b.meshes.length - 1;
    });
    return saved;
  }

  // ------------------------------------------------------------------ monitor F3 en vivo (FPS, Draw Calls, Triángulos, Bots en cámara)
  let _f3El = null, _f3On = false, _f3Timer = 0, _f3Frames = 0, _f3Last = 0, _f3Fps = 0;
  function _f3Raf(now) {
    if (!_f3On) return;
    _f3Frames++;
    if (!_f3Last) _f3Last = now;
    if (now - _f3Last >= 500) {
      _f3Fps = Math.round((_f3Frames * 1000) / (now - _f3Last));
      _f3Frames = 0; _f3Last = now;
      if (_f3El) {
        const ri = _ren && _ren.info ? _ren.info : null;
        const calls = ri ? ri.render.calls : '—';
        const tris = ri ? (ri.render.triangles >= 1000 ? (ri.render.triangles / 1000).toFixed(1) + 'k' : ri.render.triangles) : '—';
        const geos = ri ? ri.memory.geometries : '—';
        const bs = window.__CF_BOT_STATS || null;
        const botsTxt = bs ? `${bs.vis} / ${bs.tot} en cámara` : '—';
        _f3El.innerHTML =
          `<b>F3 · RENDIMIENTO EN VIVO</b><br>` +
          `FPS: <b>${_f3Fps}</b> · Draw Calls: <b>${calls}</b><br>` +
          `Triángulos: <b>${tris}</b> · Geometrías: <b>${geos}</b><br>` +
          `Bots visibles: <b>${botsTxt}</b>`;
      }
    }
    _f3Timer = requestAnimationFrame(_f3Raf);
  }
  function toggleF3() {
    _f3On = !_f3On;
    if (_f3On) {
      if (!_f3El) {
        _f3El = document.createElement('div');
        _f3El.id = 'cf-f3-hud';
        _f3El.style.cssText = 'position:fixed;top:54px;left:14px;z-index:99990;padding:8px 12px;border-radius:8px;background:rgba(8,12,22,.82);border:1px solid rgba(56,189,248,.45);color:#cbd5e1;font:600 11.5px/1.45 ui-monospace,Consolas,monospace;pointer-events:none;backdrop-filter:blur(6px)';
        document.body.appendChild(_f3El);
      }
      _f3El.style.display = 'block';
      _f3Frames = 0; _f3Last = 0;
      _f3Timer = requestAnimationFrame(_f3Raf);
    } else {
      if (_f3Timer) cancelAnimationFrame(_f3Timer);
      if (_f3El) _f3El.style.display = 'none';
    }
  }
  if (typeof addEventListener !== 'undefined') {
    addEventListener('keydown', e => { if (e.code === 'F3') { e.preventDefault(); toggleF3(); } });
  }

  return { PRESETS, INFO, STATE, detectar, distancia, medioRitmo, estatico, marcarCiudad, fusionarEstaticos, toggleF3 };
})();
