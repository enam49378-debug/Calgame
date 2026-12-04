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
    ultra: { nombre: 'Ultra', shadows: 'ultra', bloom: 'anime', scale: 1.0, outlines: true, speedlines: true, godrays: true, auras: true, dust: true, contactShadows: true, dist: 400, fx: 1.3, dest: 1.15, prMax: 2.0, shEvery: 1 },
    0: { nombre: 'Alta', shadows: 'soft', bloom: 'anime', scale: 1.0, outlines: true, speedlines: true, godrays: true, auras: true, dust: true, contactShadows: true, dist: 400, fx: 1.0, dest: 1, prMax: 1.5, shEvery: 2 },
    1: { nombre: 'Media', shadows: 'hard', bloom: 'subtle', scale: 1.0, outlines: true, speedlines: true, godrays: true, auras: true, dust: true, contactShadows: true, dist: 280, fx: 0.8, dest: 1, prMax: 1.25, shEvery: 2 },
    2: { nombre: 'Baja', shadows: 'off', bloom: 'off', scale: 1.0, outlines: false, speedlines: true, godrays: false, auras: true, dust: true, contactShadows: true, dist: 200, fx: 0.55, dest: 0.8, prMax: 1.0, shEvery: 3 },
    3: { nombre: 'Mínima', shadows: 'off', bloom: 'off', scale: 0.85, outlines: false, speedlines: false, godrays: false, auras: false, dust: false, contactShadows: false, dist: 150, fx: 0.35, dest: 0.55, prMax: 1.0, shEvery: 3 },
    4: { nombre: 'Ultra baja', shadows: 'off', bloom: 'off', scale: 0.7, outlines: false, speedlines: false, godrays: false, auras: false, dust: false, contactShadows: false, dist: 115, fx: 0.2, dest: 0.3, prMax: 1.0, shEvery: 3 },
  };

  // ------------------------------------------------------------------ detección
  const RE_SOFT = /swiftshader|llvmpipe|software|basic render|softpipe|microsoft basic/i;
  const RE_WEAK = /mali-(4|t[0-9])|mali-g(31|51|52|57|68)|adreno.?\(?tm\)? ?[1-5]\d\d|adreno.?\(?tm\)? ?6[0-1][0-2]|powervr|sgx|vivante|videocore|intel.*[^u]hd graphics( [2-5]\d{2,3})?\b|intel.*gma|radeon r[2-5]|geforce (8|9|[1-7]\d\d)\d?\b/i;
  const RE_INTEGRATED = /intel.*(uhd|iris|hd)|radeon.*(graphics|vega)|vega \d|mali|adreno|apple gpu|angle.*intel/i;
  const RE_STRONG = /rtx|gtx 10[78]0|gtx 1660|gtx 980|rx ?5[67]00|rx ?[67]\d{3}|radeon pro|arc a[57]|apple m[1-4]/i;
  const INFO = { gpu: '', movil: false, nucleos: nav.hardwareConcurrency || 0, ram: nav.deviceMemory || 0, dpr: (typeof devicePixelRatio !== 'undefined' && devicePixelRatio) || 1, puntaje: 0, nivel: 0, soft: false, debil: false, integrada: false, fuerte: false, motivo: [] };
  let detectado = false;
  function detectar(renderer) {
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
    if (STATE.nivel < 3 || STATE.ultra) return fn(dt);
    const e = LT[clave] || (LT[clave] = { acc: 0, n: 0 });
    e.acc += dt; e.n ^= 1;
    if (e.n) return;                                    // este cuadro se salta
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
  let marcaScan = 0;
  function marcarCiudad(scene) {
    if (--marcaScan > 0) return;
    marcaScan = 300;
    for (const o of scene.children) {
      const u = o.userData;
      if (u && (u.cull || u.propCull || u.isProp || u.mapItem || u.atmosphere)) o.cfSkip = true;
    }
    if (window.BBM) estatico(window.BBM);
  }

  return { PRESETS, INFO, STATE, detectar, distancia, medioRitmo, estatico, marcarCiudad };
})();
