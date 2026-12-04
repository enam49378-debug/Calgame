// ====================================================================
// AURA Y PARTICULAS DE ENERGIA (estilo battlegrounds / anime)
// ====================================================================
// 1) Aura en pantalla: se dibuja la silueta real del personaje (cuerpo y arma) en una textura aparte, se difumina y se
//    deforma con ruido hacia arriba. Asi salen llamas que abrazan la forma exacta del cuerpo, con un contorno blanco brillante.
// 2) Particulas instanciadas (una sola llamada de dibujo): llamas que se estiran con el movimiento y se deshacen al morir,
//    chispas como estelas y destellos redondos.
// 3) Rayos: cintas en zigzag con nucleo blanco, halo de color, ramas y destello en las puntas.
// API: update(f, dt, T) para el aura de un personaje (la llama updateAura); hit(), flames(), sparks(), glow(), arc() para ataques.
window.CF_GRAFICOS = window.CF_GRAFICOS || {};

window.CF_GRAFICOS.crearAuraAAA = function crearAuraAAA(D) {
  'use strict';
  const { scene, camera, V3, renderer } = D, TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lvl = () => (D.gfxLevel ? D.gfxLevel() : 0);

  // ---------------- textura de ruido (se repite sin cortes) ----------------
  const NOISE_TEX = (() => {
    const N = 128, data = new Uint8Array(N * N * 4);
    let seed = 1337; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const lattice = per => { const g = new Float32Array(per * per); for (let i = 0; i < g.length; i++) g[i] = rnd(); return g; };
    const smp = (g, per, x, y) => {
      const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const at = (a, b) => g[(((b % per) + per) % per) * per + (((a % per) + per) % per)];
      return (at(x0, y0) * (1 - sx) + at(x0 + 1, y0) * sx) * (1 - sy) + (at(x0, y0 + 1) * (1 - sx) + at(x0 + 1, y0 + 1) * sx) * sy;
    };
    const chans = [[4, 8, 16, 32], [4, 8, 16, 32], [8, 16, 32, 64], [2, 4, 8, 16]];
    for (let c = 0; c < 4; c++) {
      const oct = chans[c].map(p => ({ p, g: lattice(p) }));
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        let v = 0, a = .5, s = 0;
        for (const o of oct) { v += a * smp(o.g, o.p, x * o.p / N, y * o.p / N); s += a; a *= .5; }
        v = clamp((v / s - .5) * 1.7 + .5, 0, 1);
        data[(y * N + x) * 4 + c] = Math.round(v * 255);
      }
    }
    const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
    return t;
  })();

  function palette(col) {
    const c = new THREE.Color(col), W = new THREE.Color(0xffffff);
    return { base: c, mid: c.clone().lerp(W, .3), lite: c.clone().lerp(W, .62), deep: c.clone().multiplyScalar(.55) };
  }
  const toColor = c => (c && c.isColor ? c : new THREE.Color(c || '#6fd0ff'));

  // =====================================================================
  // PARTICULAS INSTANCIADAS: 0 = llama, 1 = chispa (estela), 2 = destello redondo
  // =====================================================================
  const NP = 1100;
  const pPos = new Float32Array(NP * 3), pVel = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3), pDat = new Float32Array(NP * 4);
  const pAge = new Float32Array(NP), pMax = new Float32Array(NP).fill(1), pBase = new Float32Array(NP), pBuoy = new Float32Array(NP), pTurb = new Float32Array(NP), pDrag = new Float32Array(NP);
  for (let i = 0; i < NP; i++) pDat[i * 4 + 1] = 1;   // vida 1 = muerta
  const pGeo = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  pGeo.index = quad.index; pGeo.setAttribute('position', quad.attributes.position); pGeo.setAttribute('uv', quad.attributes.uv);
  const iPos = new THREE.InstancedBufferAttribute(pPos, 3), iVel = new THREE.InstancedBufferAttribute(pVel, 3), iCol = new THREE.InstancedBufferAttribute(pCol, 3), iDat = new THREE.InstancedBufferAttribute(pDat, 4);
  [iPos, iVel, iCol, iDat].forEach(a => a.setUsage(THREE.DynamicDrawUsage));
  pGeo.setAttribute('iPos', iPos); pGeo.setAttribute('iVel', iVel); pGeo.setAttribute('iCol', iCol); pGeo.setAttribute('iDat', iDat);
  pGeo.instanceCount = NP;
  const pMat = new THREE.ShaderMaterial({
    uniforms: { tNoise: { value: NOISE_TEX }, uTime: { value: 0 } },
    vertexShader: `
      attribute vec3 iPos, iVel, iCol; attribute vec4 iDat;
      varying vec2 vUv; varying vec3 vCol; varying float vLife, vSeed, vKind;
      void main() {
        vUv = uv; vCol = iCol; vLife = iDat.y; vSeed = iDat.z; vKind = iDat.w;
        float kind = iDat.w, s = iDat.x;
        vec4 mv = viewMatrix * vec4(iPos, 1.);
        vec2 vv = (viewMatrix * vec4(iVel, 0.)).xy;
        float sp = length(vv);
        vec2 dir = sp > .001 ? vv / sp : vec2(0., 1.);
        // 0 llama: apunta arriba y se dobla con la velocidad / 1 chispa: estela fina / 2 destello redondo
        float k0 = 1. - step(.5, kind), k2 = step(1.5, kind), k1 = 1. - k0 - k2;
        vec2 m = mix(vec2(0., 1.), dir, clamp(sp * .09, 0., .85));
        vec2 fa = length(m) > .001 ? normalize(m) : vec2(0., 1.);
        vec2 ax = fa * k0 + dir * k1 + vec2(0., 1.) * k2;
        float qw = s * (.78 * k0 + .11 * k1 + k2);
        float qh = s * ((1.45 + min(sp * .06, .9)) * k0 + (.6 + min(sp * .085, 2.6)) * k1 + k2);
        vec2 side = vec2(ax.y, -ax.x);
        mv.xy += side * (position.x * qw) + ax * (position.y * qh);
        gl_Position = projectionMatrix * mv;
        if (iDat.y >= 1.) gl_Position = vec4(2., 2., 2., 1.);
      }`,
    fragmentShader: `
      uniform sampler2D tNoise; uniform float uTime;
      varying vec2 vUv; varying vec3 vCol; varying float vLife, vSeed, vKind;
      void main() {
        vec2 p = vUv * 2. - 1.;
        vec3 col; float a;
        if (vKind < .5) {
          float n = texture2D(tNoise, vec2(vSeed * 3.7 + vUv.x * .3, vSeed * 1.9 + vUv.y * .4 - uTime * .6)).r;
          float n2 = texture2D(tNoise, vec2(vSeed * 7.1 + vUv.x * .9, vUv.y * .8 - uTime * 1.5)).g;
          float n3 = texture2D(tNoise, vec2(vSeed * 2.3 + vUv.x * 1.8, vUv.y * 1.5 - uTime * 2.4)).b;
          float y = p.y, t = clamp((y + 1.) * .5, 0., 1.);
          float wid = .8 * pow(1. - t, .75) * smoothstep(0., .3, t + .05);
          float bend = (n - .5) * .9 * t * t + (n3 - .5) * .18 * t;
          float x = abs(p.x - bend);
          float edgeN = (n2 - .5) * .35 + (n3 - .5) * .2;
          float body = 1. - smoothstep(wid * .35, wid + .04, x - edgeN * wid);
          float tipCut = smoothstep(.0, .25, (1. - t) + (n2 - .5) * .3);
          body *= tipCut;
          float core = (1. - smoothstep(0., wid * .45, x)) * smoothstep(.0, .2, t) * (1. - smoothstep(.2, .6, t + vLife * .5));
          float er = smoothstep(.5, 1., vLife);
          float shape = body * smoothstep(er - .05, er + .15, n2 * .8 + (1. - t) * .4);
          col = mix(vCol * .5, vCol * 1.15, body * (1. - t * .5));
          col = mix(col, vec3(1.), core * .7 * (1. - vLife));
          a = (shape * (.7 - vLife * .3) * (1. - t * .35) + core * .2) * .8;
        } else if (vKind < 1.5) {
          float core = pow(1. - clamp(abs(p.x), 0., 1.), 2.2) * smoothstep(-1., .2, p.y) * (1. - smoothstep(.75, 1., p.y));
          col = mix(vCol * 1.3, vec3(1.), .65);
          a = core * (1. - vLife);
        } else {
          float r = length(p);
          float g = pow(clamp(1. - r, 0., 1.), 2.4);
          col = mix(vCol * 1.2, vec3(1.), pow(clamp(1. - r, 0., 1.), 7.));
          a = g * (1. - vLife) * (1. - vLife);
        }
        if (a < .004) discard;
        gl_FragColor = vec4(col * 1.15, a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
  });
  const pMesh = new THREE.Mesh(pGeo, pMat); pMesh.frustumCulled = false; pMesh.renderOrder = 6; pMesh.userData.fx = true; scene.add(pMesh);
  let pNext = 0, pAlive = 0;
  // kind 0 llama, 1 chispa, 2 destello
  function emit(kind, x, y, z, vx, vy, vz, c, size, life, buoy = 0, turb = 0, drag = 0) {
    const i = pNext; pNext = (pNext + 1) % NP;
    pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z; pVel[i * 3] = vx; pVel[i * 3 + 1] = vy; pVel[i * 3 + 2] = vz;
    pCol[i * 3] = c.r; pCol[i * 3 + 1] = c.g; pCol[i * 3 + 2] = c.b;
    pDat[i * 4] = size * (kind === 0 ? .3 : 1); pDat[i * 4 + 1] = 0; pDat[i * 4 + 2] = Math.random(); pDat[i * 4 + 3] = kind;
    pAge[i] = 0; pMax[i] = Math.max(.02, life); pBase[i] = size; pBuoy[i] = buoy; pTurb[i] = turb; pDrag[i] = drag;
    iCol.needsUpdate = true; pAlive = Math.max(pAlive, 1);
  }

  // =====================================================================
  // RAYOS: cintas que miran a la camara (nucleo blanco + halo), con ramas
  // =====================================================================
  const NA = 36, SEG = 12, VPA = (SEG + 1) * 2;
  const rPos = new Float32Array(NA * VPA * 3), rUv = new Float32Array(NA * VPA * 2), rA = new Float32Array(NA * VPA), rCol = new Float32Array(NA * VPA * 3), rIdx = new Uint16Array(NA * SEG * 6);
  for (let a = 0; a < NA; a++) for (let s = 0; s < SEG; s++) { const v = a * VPA + s * 2; rIdx.set([v, v + 1, v + 2, v + 1, v + 3, v + 2], (a * SEG + s) * 6); }
  for (let a = 0; a < NA; a++) for (let s = 0; s <= SEG; s++) { const v = a * VPA + s * 2; rUv[v * 2] = s / SEG; rUv[v * 2 + 1] = 0; rUv[v * 2 + 2] = s / SEG; rUv[v * 2 + 3] = 1; }
  const rGeo = new THREE.BufferGeometry();
  const rpA = new THREE.BufferAttribute(rPos, 3), raA = new THREE.BufferAttribute(rA, 1), rcA = new THREE.BufferAttribute(rCol, 3);
  [rpA, raA, rcA].forEach(a => a.setUsage(THREE.DynamicDrawUsage));
  rGeo.setAttribute('position', rpA); rGeo.setAttribute('uv', new THREE.BufferAttribute(rUv, 2)); rGeo.setAttribute('aA', raA); rGeo.setAttribute('aC', rcA); rGeo.setIndex(new THREE.BufferAttribute(rIdx, 1));
  const rMat = new THREE.ShaderMaterial({
    vertexShader: 'attribute float aA; attribute vec3 aC; varying vec2 vUv; varying float vA; varying vec3 vC; void main(){ vUv = uv; vA = aA; vC = aC; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vUv; varying float vA; varying vec3 vC;
      void main(){ float d = abs(vUv.y * 2. - 1.);
        float core = pow(1. - d, 14.), mid = pow(1. - d, 4.), halo = pow(1. - d, 1.4);
        vec3 col = vC * (halo * .7 + mid * 1.1) + vec3(1.) * core * 1.6;
        float a = (halo * .35 + mid * .55 + core) * vA;
        if (a < .004) discard;
        gl_FragColor = vec4(col * 1.25, a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
  });
  const arcMesh = new THREE.Mesh(rGeo, rMat); arcMesh.frustumCulled = false; arcMesh.renderOrder = 7; arcMesh.userData.fx = true; scene.add(arcMesh);
  const arcs = []; for (let i = 0; i < NA; i++) arcs.push({ ttl: 0, max: 1, wasOn: false });
  let aNext = 0;
  const _t = new V3(), _s = new V3(), _c = new V3(), _w = new V3();
  function arcStrip(pts, c, width, life) {
    const slot = aNext, A = arcs[slot]; aNext = (aNext + 1) % NA;
    A.ttl = A.max = life; A.wasOn = true; _c.copy(camera.position);
    for (let s = 0; s <= SEG; s++) {
      const p = pts[s], q = pts[Math.min(SEG, s + 1)], r = pts[Math.max(0, s - 1)];
      _t.subVectors(q, r); if (_t.lengthSq() < 1e-8) _t.set(0, 1, 0); _t.normalize();
      _s.subVectors(_c, p).normalize(); _s.crossVectors(_t, _s); if (_s.lengthSq() < 1e-8) _s.set(1, 0, 0); _s.normalize();
      const u = s / SEG, w = width * (.3 + .7 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.15 + .04)), .6)) * .5, v = slot * VPA + s * 2;
      rPos[v * 3] = p.x + _s.x * w; rPos[v * 3 + 1] = p.y + _s.y * w; rPos[v * 3 + 2] = p.z + _s.z * w;
      rPos[v * 3 + 3] = p.x - _s.x * w; rPos[v * 3 + 4] = p.y - _s.y * w; rPos[v * 3 + 5] = p.z - _s.z * w;
      for (let k = 0; k < 2; k++) { const e = (v + k) * 3; rCol[e] = c.r; rCol[e + 1] = c.g; rCol[e + 2] = c.b; }
    }
    rpA.needsUpdate = true; rcA.needsUpdate = true;
  }
  function zig(a, b, jit) {
    const pts = [], d = new V3().subVectors(b, a);
    const n1 = new V3(-d.z, 0, d.x); if (n1.lengthSq() < 1e-6) n1.set(1, 0, 0); n1.normalize();
    const n2 = new V3().crossVectors(d, n1); if (n2.lengthSq() < 1e-6) n2.set(0, 1, 0); n2.normalize();
    let o1 = 0, o2 = 0;
    for (let s = 0; s <= SEG; s++) {
      const u = s / SEG, env = Math.sin(Math.PI * u);
      o1 = o1 * .35 + rand(-1, 1) * .65; o2 = o2 * .35 + rand(-1, 1) * .65;
      pts.push(new V3(a.x + d.x * u, a.y + d.y * u, a.z + d.z * u).addScaledVector(n1, o1 * jit * env).addScaledVector(n2, o2 * jit * env * .8));
    }
    return pts;
  }
  // rayo de a hasta b. opts: w (grosor), life, jitter, branches, glow (destellos en las puntas)
  function arc(a, b, col, o) {
    tick(); o = o || {}; const c = toColor(col), len = Math.max(.15, a.distanceTo(b));
    const jit = o.jitter != null ? o.jitter : Math.min(.6, .08 + len * .13), w = o.w || rand(.07, .11), life = o.life || rand(.07, .13);
    const pts = zig(a, b, jit); arcStrip(pts, c, w, life);
    const nb = o.branches != null ? o.branches : (len > .8 ? 1 + (Math.random() < .4 ? 1 : 0) : 0);
    for (let i = 0; i < nb; i++) {
      const k = 2 + ((Math.random() * (SEG - 4)) | 0), from = pts[k], dir = new V3().subVectors(b, a).normalize();
      const to = from.clone().addScaledVector(dir, len * rand(.18, .38)).add(new V3(rand(-1, 1), rand(-.6, .8), rand(-1, 1)).multiplyScalar(len * .28));
      arcStrip(zig(from, to, jit * .6), c, w * .55, life * .85);
    }
    if (o.glow !== false) { emit(2, a.x, a.y, a.z, 0, 0, 0, c, w * 3, life * 1.3); emit(2, b.x, b.y, b.z, 0, 0, 0, c, w * 3.6, life * 1.5); }
  }

  // =====================================================================
  // AURA EN PANTALLA (silueta -> difuminado -> llamas con ruido)
  // =====================================================================
  const SA = { rtA: null, rtB: null, rtC: null, w: 0, h: 0, claimN: -1, lift: .05, blur: 6, edge: 2.2, gain: 1.6, ns: 1, trail: new THREE.Vector2() };
  const FSQ_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const fsGeo = new THREE.PlaneGeometry(2, 2);
  const passScene = new THREE.Scene(), passCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), passQuad = new THREE.Mesh(fsGeo, null);
  passQuad.frustumCulled = false; passScene.add(passQuad);
  const downMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } }, vertexShader: FSQ_VERT,
    fragmentShader: 'uniform sampler2D tSrc; uniform vec2 uTexel; varying vec2 vUv; void main(){ vec2 o = uTexel * .5; gl_FragColor = .25 * (texture2D(tSrc, vUv + vec2(-o.x, -o.y)) + texture2D(tSrc, vUv + vec2(o.x, -o.y)) + texture2D(tSrc, vUv + vec2(-o.x, o.y)) + texture2D(tSrc, vUv + vec2(o.x, o.y))); }' });
  const blurMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } }, vertexShader: FSQ_VERT,
    fragmentShader: `uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv;
      void main(){ vec4 s = texture2D(tSrc, vUv) * .161;
        s += (texture2D(tSrc, vUv + uDir) + texture2D(tSrc, vUv - uDir)) * .149;
        s += (texture2D(tSrc, vUv + uDir * 2.) + texture2D(tSrc, vUv - uDir * 2.)) * .117;
        s += (texture2D(tSrc, vUv + uDir * 3.) + texture2D(tSrc, vUv - uDir * 3.)) * .078;
        s += (texture2D(tSrc, vUv + uDir * 4.) + texture2D(tSrc, vUv - uDir * 4.)) * .045;
        s += (texture2D(tSrc, vUv + uDir * 5.) + texture2D(tSrc, vUv - uDir * 5.)) * .022;
        s += (texture2D(tSrc, vUv + uDir * 6.) + texture2D(tSrc, vUv - uDir * 6.)) * .009;
        gl_FragColor = s; }` });
  const compMat = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { tMask: { value: null }, tSoft: { value: null }, tNoise: { value: NOISE_TEX }, uTexA: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uLift: { value: .05 }, uEdge: { value: 2 }, uAspect: { value: 1 }, uGain: { value: 1.6 }, uOn: { value: 0 }, uNs: { value: 1 }, uTrail: { value: new THREE.Vector2() } },
    vertexShader: FSQ_VERT,
    fragmentShader: `
      uniform sampler2D tMask, tSoft, tNoise; uniform vec2 uTexA, uTrail; uniform float uTime, uLift, uEdge, uAspect, uGain, uOn, uNs;
      varying vec2 vUv;
      void main() {
        if (uOn < .5) discard;
        vec2 uv = vUv;
        float s0 = texture2D(tSoft, uv).a, sUp = texture2D(tSoft, uv - vec2(0., uLift * 1.3) + uTrail).a, sFar = texture2D(tSoft, uv - vec2(0., uLift * 2.8) + uTrail * 1.4).a;
        float M = texture2D(tMask, uv).a;
        if (max(max(s0, max(sUp, sFar)), M) < .012) discard;
        vec2 nuv = vec2(uv.x * uAspect, uv.y) * uNs;
        float n1 = texture2D(tNoise, nuv * vec2(3.4, .8) + vec2(0., -uTime * .5)).r;
        float n2 = texture2D(tNoise, nuv * vec2(7.5, 2.) + vec2(.31, -uTime * 1.25)).g;
        float n3 = texture2D(tNoise, nuv * vec2(15., 4.2) + vec2(.73, -uTime * 2.5)).b;
        float tongue = smoothstep(.42, .95, n1);
        // las llamas se estiran hacia arriba y quedan atras cuando se mueve (uTrail)
        vec2 q = uv + vec2((n2 - .5) * uLift * .22, -uLift * (.04 + 2.1 * tongue * tongue)) + uTrail * (.5 + tongue * .9 + n2 * .35);
        vec4 F = texture2D(tSoft, q);
        float field = max(F.a * 1.1, s0 * .9);
        // llamas sueltas que se desprenden por arriba
        float nb = texture2D(tNoise, nuv * vec2(5.5, 2.6) + vec2(.5, -uTime * 1.7)).a;
        vec2 q2 = uv + uTrail * 1.3 + vec2((n3 - .5) * uLift * .35, -uLift * (1.55 + .5 * n2));
        float wispF = texture2D(tSoft, q2).a;
        float wisp = smoothstep(.17, .22, wispF + (n3 - .5) * .4 - .03) * smoothstep(.66, .86, nb) * smoothstep(.35, .7, n1);
        float turb = (n2 - .5) * .34 + (n3 - .5) * .2;
        float outer = smoothstep(.11, .145, field + turb * .5);
        float midL = smoothstep(.21, .25, field + turb * .45);
        float hot = smoothstep(.40, .47, s0 + turb * .25) * (1. - smoothstep(.0, .5, tongue * .6));
        float e = 0.;
        for (int i = 0; i < 8; i++) { float a = float(i) * .7853982; e += texture2D(tMask, uv + vec2(cos(a), sin(a)) * uTexA * uEdge).a; }
        e *= .125;
        float rim = clamp((e - M) * 2.6, 0., 1.);
        float inRim = clamp((M - e) * 2.2, 0., 1.);
        vec3 C = F.a > .003 ? F.rgb / F.a : (s0 > .003 ? texture2D(tSoft, uv).rgb / s0 : vec3(.25, .6, 1.));
        vec3 Cs = C * C;
        vec3 col = Cs * .85;
        col = mix(col, C * .95, midL);
        col = mix(col, mix(C, vec3(1.), .4), hot);
        wisp *= 1. - outer;
        col += Cs * .9 * wisp;
        float a = (outer * .55 + midL * .25 + hot * .25 + wisp * .38) * (1. - M);
        col = mix(col, mix(C, vec3(1.), .85), rim);
        a = max(a, rim * .95);
        a += inRim * .18; col += C * inRim * .25;
        gl_FragColor = vec4(col * uGain, clamp(a, 0., 1.));
      }`
  });
  const compQuad = new THREE.Mesh(fsGeo, compMat); compQuad.frustumCulled = false; compQuad.renderOrder = 9990; compQuad.userData.fx = true; compQuad.raycast = () => { };
  // la mascara vive en una escena chica aparte: cada copia toma la matriz de su malla original justo antes de dibujarse
  const maskScene = new THREE.Scene(); maskScene.autoUpdate = false;
  const TWINS = [];
  function onScene(o, scn) { let v = o; while (v) { if (!v.visible) return false; if (v === scn) return true; v = v.parent; } return false; }
  const _v2 = new THREE.Vector2(), _cc = new THREE.Color();
  function ensureRT(W, H) {
    if (SA.rtA && SA.w === W && SA.h === H) return;
    [SA.rtA, SA.rtB, SA.rtC].forEach(r => r && r.dispose());
    const opt = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false };
    SA.rtA = new THREE.WebGLRenderTarget(W, H, Object.assign({}, opt, { depthBuffer: true }));
    SA.rtB = new THREE.WebGLRenderTarget(Math.max(1, W >> 1), Math.max(1, H >> 1), opt);
    SA.rtC = new THREE.WebGLRenderTarget(Math.max(1, W >> 1), Math.max(1, H >> 1), opt);
    SA.w = W; SA.h = H;
  }
  // Se dibuja la mascara justo antes de pintar el aura (dentro del render de la escena, como hacen los espejos de three.js)
  compQuad.onBeforeRender = (rnd, scn, cam) => {
    const on = SA.claimN === FRAMEN && lvl() < 3;
    compMat.uniforms.uOn.value = on ? 1 : 0; if (!on) return;
    rnd.getDrawingBufferSize(_v2);
    const div = lvl() >= 2 ? 3 : 2, W = Math.max(8, Math.round(_v2.x / div)), H = Math.max(8, Math.round(_v2.y / div));
    ensureRT(W, H);
    let any = false;
    for (const w of TWINS) { const show = w.A.maskOn && onScene(w.src, scn); w.t.visible = show; if (show) { w.t.matrixWorld.copy(w.src.matrixWorld); any = true; } }
    if (!any) { compMat.uniforms.uOn.value = 0; return; }
    const prevRT = rnd.getRenderTarget(), prevAuto = rnd.autoClear, prevAlpha = rnd.getClearAlpha(), prevSh = rnd.shadowMap.autoUpdate;
    rnd.getClearColor(_cc);
    try {
      rnd.shadowMap.autoUpdate = false; rnd.autoClear = false;
      rnd.setClearColor(0x000000, 0);
      rnd.setRenderTarget(SA.rtA); rnd.state.buffers.depth.setMask(true); rnd.state.buffers.color.setMask(true); rnd.clear(true, true, false); rnd.render(maskScene, cam);
      passQuad.material = downMat; downMat.uniforms.tSrc.value = SA.rtA.texture; downMat.uniforms.uTexel.value.set(1 / W, 1 / H);
      rnd.setRenderTarget(SA.rtB); rnd.clear(true, false, false); rnd.render(passScene, passCam);
      const bw = SA.rtB.width, bh = SA.rtB.height, step = Math.max(.6, SA.blur / div / 2 / 6 * 2);
      passQuad.material = blurMat; blurMat.uniforms.tSrc.value = SA.rtB.texture; blurMat.uniforms.uDir.value.set(step / bw, 0);
      rnd.setRenderTarget(SA.rtC); rnd.clear(true, false, false); rnd.render(passScene, passCam);
      blurMat.uniforms.tSrc.value = SA.rtC.texture; blurMat.uniforms.uDir.value.set(0, step / bh);
      rnd.setRenderTarget(SA.rtB); rnd.clear(true, false, false); rnd.render(passScene, passCam);
    } finally {
      rnd.setClearColor(_cc, prevAlpha); rnd.autoClear = prevAuto; rnd.shadowMap.autoUpdate = prevSh;
      rnd.setRenderTarget(prevRT);
    }
    const u = compMat.uniforms;
    u.tMask.value = SA.rtA.texture; u.tSoft.value = SA.rtB.texture; u.uTexA.value.set(1 / W, 1 / H);
    u.uLift.value = SA.lift; u.uEdge.value = Math.max(1, SA.edge / div); u.uAspect.value = _v2.x / Math.max(1, _v2.y); u.uGain.value = SA.gain; u.uNs.value = SA.ns; u.uTrail.value.copy(SA.trail);
  };
  // mascara: copia invisible de cada malla del cuerpo y del arma, en una capa aparte, pintada con el color del aura
  const TWIN_VERT = 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
  const TWIN_FRAG = 'uniform vec3 uCol; uniform float uK; void main(){ gl_FragColor = vec4(uCol * uK, uK); }';
  function twinMat(c) { return new THREE.ShaderMaterial({ vertexShader: TWIN_VERT, fragmentShader: TWIN_FRAG, uniforms: { uCol: { value: c.clone() }, uK: { value: 0 } } }); }
  function addTwin(A, src) {
    if (!src || !src.isMesh || !src.geometry || src.isInstancedMesh || src.isSkinnedMesh || A.twins.some(w => w.src === src)) return;
    if (src.material && (src.material.transparent && src.material.blending === THREE.AdditiveBlending)) return;   // brillos del arma: no son silueta
    const t = new THREE.Mesh(src.geometry, A.twinMat); t.matrixAutoUpdate = false; t.frustumCulled = false; t.visible = false;
    maskScene.add(t); const w = { t, src, A }; A.twins.push(w); TWINS.push(w);
  }

  // =====================================================================
  // TICK: una vez por cuadro (lo llaman update, los ataques y el bucle del juego)
  // =====================================================================
  let lastFrame = -1, lastNow = 0, TT = 0, FRAMEN = 0;
  function tick(dtIn) {
    const fr = renderer && renderer.info ? renderer.info.render.frame : -2;
    const now = performance.now();
    if (fr !== -2 && fr === lastFrame) return;
    if (fr === -2 && now - lastNow < 4) return;
    lastFrame = fr; FRAMEN++;
    const dt = typeof dtIn === 'number' && dtIn >= 0 ? Math.min(dtIn, .05) : lastNow ? clamp((now - lastNow) / 1000, 0, .05) : .016; lastNow = now; TT += dt;
    pMat.uniforms.uTime.value = TT; compMat.uniforms.uTime.value = TT;
    let alive = 0;
    for (let i = 0; i < NP; i++) {
      const d4 = i * 4; if (pDat[d4 + 1] >= 1) continue;
      pAge[i] += dt; const l = pAge[i] / pMax[i];
      if (l >= 1) { pDat[d4 + 1] = 1; continue; }
      alive++; pDat[d4 + 1] = l;
      const i3 = i * 3, dr = Math.exp(-pDrag[i] * dt);
      pVel[i3] = pVel[i3] * dr + Math.sin(TT * 3.3 + pDat[d4 + 2] * 21) * pTurb[i] * dt;
      pVel[i3 + 1] = pVel[i3 + 1] * dr + pBuoy[i] * dt;
      pVel[i3 + 2] = pVel[i3 + 2] * dr + Math.cos(TT * 2.9 + pDat[d4 + 2] * 17) * pTurb[i] * dt;
      pPos[i3] += pVel[i3] * dt; pPos[i3 + 1] += pVel[i3 + 1] * dt; pPos[i3 + 2] += pVel[i3 + 2] * dt;
      const k = pDat[d4 + 3];
      pDat[d4] = k < .5 ? pBase[i] * (l < .14 ? .3 + l / .14 * .7 : 1 - .45 * (l - .14) / .86) : k < 1.5 ? pBase[i] * (1 - l * .5) : pBase[i] * (l < .15 ? .5 + l / .15 * .5 : 1);
    }
    if (alive || pAlive) { iPos.needsUpdate = iVel.needsUpdate = iDat.needsUpdate = true; }
    pAlive = alive; pMesh.visible = alive > 0;
    let ar = false;
    for (let a = 0; a < NA; a++) {
      const A = arcs[a]; if (A.ttl <= 0 && !A.wasOn) continue;
      A.ttl -= dt; const on = A.ttl > 0; A.wasOn = on; if (on) ar = true;
      const k = on ? A.ttl / A.max : 0, al = on ? Math.min(1, k * 1.6) * (Math.random() < .18 ? .35 : 1) : 0;
      for (let s = 0; s < VPA; s++) rA[a * VPA + s] = al;
      raA.needsUpdate = true;
    }
    arcMesh.visible = ar;
  }

  // =====================================================================
  // EFECTOS PARA ATAQUES
  // =====================================================================
  const q = () => { const L = lvl(); return L >= 3 ? .35 : L === 2 ? .65 : 1; };
  // llamas que salen de pos hacia dir (V3 normalizado o null)
  function flames(pos, dir, col, n, o) {
    tick(); o = o || {}; const c = toColor(col); n = Math.max(1, Math.round((n || 8) * q()));
    const sp = o.spread != null ? o.spread : 1, v = o.speed || 3, sz = o.size || .7, lf = o.life || .55;
    for (let i = 0; i < n; i++) {
      const s = rand(.45, 1) * v;
      emit(0, pos.x + rand(-.1, .1), pos.y + rand(-.1, .1), pos.z + rand(-.1, .1),
        (dir ? dir.x * s : 0) + rand(-sp, sp), (dir ? dir.y * s : 0) + rand(-sp * .4, sp), (dir ? dir.z * s : 0) + rand(-sp, sp),
        c, sz * rand(.7, 1.3), lf * rand(.7, 1.3), o.up != null ? o.up : 2.4, o.turb != null ? o.turb : 1.6, o.drag != null ? o.drag : 2.2);
    }
  }
  // chispas: estelas rapidas que caen con gravedad
  function sparks(pos, dir, col, n, o) {
    tick(); o = o || {}; const c = toColor(col); n = Math.max(1, Math.round((n || 10) * q()));
    const v = o.speed || 9, cone = o.cone != null ? o.cone : .9;
    for (let i = 0; i < n; i++) {
      const d = new V3(rand(-1, 1), rand(-.4, 1), rand(-1, 1)).normalize();
      if (dir) d.multiplyScalar(cone).add(dir).normalize();
      const s = v * rand(.45, 1.2);
      emit(1, pos.x, pos.y, pos.z, d.x * s, d.y * s, d.z * s, c, (o.size || .5) * rand(.6, 1.3), (o.life || .32) * rand(.6, 1.3), -(o.grav != null ? o.grav : 14), 0, o.drag != null ? o.drag : 3.2);
    }
  }
  function glow(pos, col, size, life) { tick(); emit(2, pos.x, pos.y, pos.z, 0, 0, 0, toColor(col), size || 1.4, life || .16); }
  // golpe completo: destello, chispas, llamas y rayos
  const WHITE = new THREE.Color(0xffffff);
  function hit(pos, dir, col, heavy) {
    const c = toColor(col), d = dir && dir.lengthSq() > 1e-6 ? dir.clone().normalize() : null;
    glow(pos, c, heavy ? 1.7 : 1.1, heavy ? .18 : .12); glow(pos, WHITE, heavy ? .7 : .45, .07);
    sparks(pos, d, c, heavy ? 18 : 9, { speed: heavy ? 12 : 8.5, size: heavy ? .6 : .45 });
    flames(pos, d, c, heavy ? 8 : 4, { speed: heavy ? 4.5 : 2.8, spread: heavy ? 1.4 : .9, size: heavy ? .62 : .45, life: heavy ? .42 : .32 });
    const na = heavy ? 4 : 2;
    for (let i = 0; i < na; i++) {
      const to = pos.clone().add(new V3(rand(-1, 1), rand(-.5, 1), rand(-1, 1)).multiplyScalar(heavy ? 1.2 : .85));
      if (d) to.addScaledVector(d, rand(.3, 1.1));
      arc(pos, to, c, { w: heavy ? rand(.08, .12) : rand(.06, .09), life: rand(.08, .15), branches: heavy ? 1 : 0 });
    }
  }

  // =====================================================================
  // AURA DE PERSONAJE
  // =====================================================================
  const PARTS = ['torso', 'head', 'armL', 'armR', 'legL', 'legR'];
  const groundMat = pal => new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D tNoise; uniform vec3 uC; uniform float uTime, uK; varying vec2 vUv;
      void main(){ vec2 p = vUv - .5; float r = length(p) * 2.; if (r > 1.) discard;
        float ang = atan(p.y, p.x);
        float n = texture2D(tNoise, vec2(ang * .318 + uTime * .05, r * .6 - uTime * .35)).r;
        float ring = smoothstep(.70, .88, r + (n - .5) * .18) * (1. - smoothstep(.88, 1., r));
        float inner = pow(clamp(1. - r, 0., 1.), 3.) * .22;
        float streak = smoothstep(.7, .95, n) * smoothstep(1., .35, r) * .25;
        float a = (ring * .26 + inner + streak) * uK;
        gl_FragColor = vec4(uC * 1.1, a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { tNoise: { value: NOISE_TEX }, uTime: { value: 0 }, uK: { value: 0 }, uC: { value: pal.base.clone() } }
  });
  const DISC_GEO = new THREE.CircleGeometry(.95, 48);
  function build(f) {
    const m = f.model, pal = palette(f.ch.color), A = { model: m, pal, twins: [], k: 0, on: false, ignite: 0, nextArc: 0, ember: 0, sp: 0, spark: 0, spearRef: null };
    A.twinMat = twinMat(pal.base);
    for (const name of PARTS) { const g = m[name]; if (!g) continue; for (const c of g.children) if (c.isMesh && (c.material === m.mats[0] || (m.mats[1] && c.material === m.mats[1]))) addTwin(A, c); }
    A.gm = groundMat(pal);
    A.disc = new THREE.Mesh(DISC_GEO, A.gm); A.disc.rotation.x = -Math.PI / 2; A.disc.renderOrder = 4; A.disc.userData.fx = true; A.disc.frustumCulled = false; A.disc.visible = false; scene.add(A.disc);
    return A;
  }
  function spearTwins(f, A) {
    if (!f.spear || A.spearRef === f.spear) return;
    A.spearRef = f.spear; f.spear.traverse(o => addTwin(A, o));
  }
  function dispose(f) {
    const A = f.auraX; if (!A) return; f.auraX = null;
    for (const w of A.twins) { maskScene.remove(w.t); const i = TWINS.indexOf(w); if (i >= 0) TWINS.splice(i, 1); }
    if (A.disc) scene.remove(A.disc);
    A.twinMat.dispose(); A.gm.dispose();
  }
  const _p0 = new V3(), _p1 = new V3();
  // cajas de cada parte del cuerpo (medio ancho x, y desde, y hasta, medio ancho z) para que los rayos caminen por la superficie
  const BOX = { torso: [.27, 0, .78, .14], head: [.27, 0, .52, .27], armL: [.14, -.78, 0, .14], armR: [.14, -.78, 0, .14], legL: [.14, -.78, 0, .14], legR: [.14, -.78, 0, .14] };
  function surf(m, name) {
    const g = m[name], b = BOX[name]; if (!g || !b) return null;
    let x = rand(-b[0], b[0]), y = rand(b[1], b[2]), z = rand(-b[3], b[3]); const f = Math.random();
    if (f < .4) x = Math.sign(x || 1) * (b[0] + .02); else if (f < .8) z = Math.sign(z || 1) * (b[3] + .02); else y = (Math.random() < .5 ? b[1] - .02 : b[2] + .02);
    return g.localToWorld(_w.set(x, y, z)).clone();
  }
  // el aura se aviva un momento (golpes, habilidades)
  function flare(f, amt) { const A = f && f.auraX; if (A && A.on) A.ignite = Math.max(A.ignite, amt || .3); }
  function anchor(m, name, lx, ly, lz) { const g = m[name]; return g ? g.localToWorld(_w.set(lx, ly, lz)).clone() : null; }
  function update(f, dt, T) {
    tick(dt);
    const on = !!(f.alive && f.awak > 0);
    let A = f.auraX;
    if (A && A.model !== f.model) { dispose(f); A = null; }
    if (!A) { if (!on) return; A = f.auraX = build(f); }
    const was = A.on; A.on = on;
    A.k += ((on ? 1 : 0) - A.k) * (1 - Math.exp(-dt * (on ? 6 : 3.5)));
    const m = f.model, vis = m.root.visible !== false, L = lvl();
    if (!on && A.k < .02) { A.maskOn = false; if (A.disc.visible) { A.disc.visible = false; A.twinMat.uniforms.uK.value = 0; } return; }
    spearTwins(f, A);
    A.ignite = Math.max(0, A.ignite - dt * 1.4);
    const fl = A.ignite;
    if (on && !was) {   // se enciende
      A.ignite = 1;
      const c = A.pal.base, p = f.pos;
      glow(new V3(p.x, p.y + 1, p.z), c, 3.4, .3); glow(new V3(p.x, p.y + 1, p.z), WHITE, 1.3, .12);
      for (let i = 0; i < Math.round(30 * q()); i++) { const a = rand(0, TAU), r = rand(.5, 1.1); emit(0, p.x + Math.cos(a) * r, p.y + .1, p.z + Math.sin(a) * r, Math.cos(a) * rand(1.5, 3.5), rand(3, 6.5), Math.sin(a) * rand(1.5, 3.5), c, rand(.5, .95), rand(.45, .8), 2.4, 1.6, 1.8); }
      sparks(new V3(p.x, p.y + .2, p.z), new V3(0, 1, 0), c, 26, { speed: 12, size: .7, cone: 1.6, grav: 9 });
      if (D.ringAt) { D.ringAt(new V3(p.x, p.y + .08, p.z), '#' + A.pal.mid.getHexString(), 6.5, .5); D.ringAt(new V3(p.x, p.y + .1, p.z), '#ffffff', 3.2, .3); }
      for (let i = 0; i < 6; i++) arc(new V3(p.x + rand(-.3, .3), p.y + rand(.2, 1.6), p.z + rand(-.3, .3)), new V3(p.x + rand(-1.5, 1.5), p.y + rand(.3, 2.8), p.z + rand(-1.5, 1.5)), c, { w: rand(.1, .15), life: rand(.1, .18), branches: 1 });
    }
    // mascara del aura en pantalla
    const k = A.k * (1 + fl * .5);
    A.twinMat.uniforms.uK.value = Math.min(1, k);
    A.maskOn = vis && L < 3;
    if (A.maskOn && SA.claimN !== FRAMEN) {
      let top = m.root; while (top.parent) top = top.parent;          // la escena donde esta el personaje (partida o cinematica)
      if (top.isScene) {
        SA.claimN = FRAMEN;
        if (compQuad.parent !== top) { if (compQuad.parent) compQuad.parent.remove(compQuad); top.add(compQuad); }
      const dist = Math.max(1.5, camera.position.distanceTo(f.pos)), H = renderer ? renderer.getDrawingBufferSize(_v2).y : innerHeight;
      const pxPerUnit = H / (2 * Math.tan((camera.fov || 60) * Math.PI / 360) * dist);
      SA.lift = .72 * pxPerUnit / H * (1 + fl * .6);          // largo de las lenguas (fraccion de pantalla)
      SA.blur = .34 * pxPerUnit * (1 + fl * .5);             // ancho del aura (pixeles)
      SA.edge = Math.max(1.5, .035 * pxPerUnit);             // grosor del contorno blanco (pixeles)
      SA.ns = clamp(dist * .22, .6, 4);                       // escala del ruido: mismas lenguas sobre el cuerpo a cualquier distancia
      SA.gain = 1.15 * (1 + fl * .7) * Math.min(1, A.k * 1.4) * (1 + .07 * Math.sin(T * 11) + .05 * Math.sin(T * 23.7));
        // estela: cuanto se mueve el personaje en pantalla
        if (f.vel) {
          _p0.set(f.pos.x, f.pos.y + 1, f.pos.z).project(camera); _p1.set(f.pos.x + f.vel.x * .13, f.pos.y + 1 + f.vel.y * .07, f.pos.z + f.vel.z * .13).project(camera);
          let tx = (_p1.x - _p0.x) * .5, ty = (_p1.y - _p0.y) * .5; const tl = Math.hypot(tx, ty), mx = .09;
          if (tl > mx) { tx *= mx / tl; ty *= mx / tl; }
          SA.trail.x += (tx - SA.trail.x) * Math.min(1, dt * 10); SA.trail.y += (ty - SA.trail.y) * Math.min(1, dt * 10);
        }
      }
    }
    // brillo en el suelo
    A.gm.uniforms.uTime.value = T; A.gm.uniforms.uK.value = A.k * (.85 + fl);
    A.disc.visible = vis; A.disc.position.set(f.pos.x, f.pos.y + .05, f.pos.z); A.disc.scale.setScalar(1 + .04 * Math.sin(T * 7) + fl * .45);
    if (!on || !vis) return;
    const sp = f.vel || _c.set(0, 0, 0), spd = Math.hypot(sp.x, sp.z);
    // lenguas de fuego que se sueltan del cuerpo
    A.ember += (L >= 3 ? 8 : L === 2 ? 14 : 22) * (1 + Math.min(1.5, spd / 6)) * dt;
    while (A.ember >= 1) {
      A.ember -= 1; const nm = PARTS[(Math.random() * PARTS.length) | 0], g = m[nm]; if (!g) continue;
      const side = Math.random() < .5 ? -1 : 1, top = nm === 'head';
      const p = g.localToWorld(_w.set(top ? rand(-.25, .25) : side * rand(.17, .3), top ? rand(.3, .55) : rand(-.55, .1), rand(-.18, .18)));
      emit(0, p.x, p.y, p.z, sp.x * .3 + rand(-.3, .3), rand(1.2, 2.6), sp.z * .3 + rand(-.3, .3), A.pal.base, rand(.3, .55), rand(.35, .6), 2.4, 1.2, 1.4);
    }
    // brasas: chispas finas que suben
    A.spark += (L >= 3 ? 3 : 10) * dt;
    while (A.spark >= 1) { A.spark -= 1; const p = anchor(m, 'torso', rand(-.3, .3), rand(-.3, .5), rand(-.2, .2)); if (p) emit(1, p.x, p.y, p.z, rand(-.8, .8), rand(2.5, 5), rand(-.8, .8), A.pal.lite, rand(.25, .45), rand(.4, .8), 1.5, 2.5, .6); }
    // particulas de energia que suben desde el suelo
    A.mote = (A.mote || 0) + (L >= 3 ? 2 : 8) * dt;
    while (A.mote >= 1) { A.mote -= 1; const a = rand(0, TAU), r = rand(.3, 1.15); emit(2, f.pos.x + Math.cos(a) * r, f.pos.y + rand(.03, .4), f.pos.z + Math.sin(a) * r, rand(-.15, .15), rand(.5, 1.3), rand(-.15, .15), A.pal.lite, rand(.07, .15), rand(.9, 1.7), .35, .7, .4); }
    // la lanza arde
    if (f.spear && f.spearOut && D.PX) {
      A.sp += (L >= 3 ? 12 : 30) * dt;
      while (A.sp >= 1) { A.sp -= 1; const p = f.spear.localToWorld(_w.set(rand(-.5, .5) * D.PX, rand(-1, 1) * D.PX, rand(2, 26) * D.PX)); emit(0, p.x, p.y, p.z, rand(-.3, .3), rand(.8, 2), rand(-.3, .3), A.pal.base, rand(.3, .55), rand(.3, .55), 1.8, 1.2, 1.5); }
    }
    // rayos que saltan del cuerpo
    if (L < 3) {
      A.nextArc -= dt;
      if (A.nextArc <= 0) {
        A.nextArc = rand(.06, .2) * (L === 2 ? 1.8 : 1) * (fl > 0 ? .4 : 1);
        const pts = [anchor(m, 'armR', 0, -.62, 0), anchor(m, 'armL', 0, -.62, 0), anchor(m, 'head', rand(-.2, .2), .3, 0), anchor(m, 'torso', 0, .45, 0), anchor(m, 'torso', 0, 0, 0), anchor(m, 'legR', 0, -.72, 0), anchor(m, 'legL', 0, -.72, 0)].filter(Boolean);
        if (pts.length > 2) {
          const a = pts[(Math.random() * pts.length) | 0], r = Math.random(); let b;
          if (r < .5) b = pts[(Math.random() * pts.length) | 0];
          else if (r < .85) b = new V3(a.x + rand(-.7, .7), a.y + rand(-.2, .8), a.z + rand(-.7, .7));
          else b = new V3(f.pos.x + rand(-.9, .9), f.pos.y + .04, f.pos.z + rand(-.9, .9));
          const dd = a.distanceTo(b); if (dd > .25 && dd < 1.6) arc(a, b, A.pal.mid, { w: rand(.14, .2) * (1 + fl * .5), life: rand(.05, .1), branches: dd > .9 ? 1 : 0, jitter: Math.min(.22, .06 + dd * .12) });
        }
      }
      A.crawl = (A.crawl || 0) + (L === 2 ? 8 : 15) * (1 + fl * 1.5) * dt;
      while (A.crawl >= 1) {
        A.crawl -= 1; const nm = PARTS[(Math.random() * PARTS.length) | 0], a = surf(m, nm), b = surf(m, Math.random() < .7 ? nm : PARTS[(Math.random() * PARTS.length) | 0]);
        if (a && b) { const dd = a.distanceTo(b); if (dd > .12 && dd < .75) arc(a, b, Math.random() < .5 ? A.pal.lite : A.pal.mid, { w: rand(.045, .075), life: rand(.04, .08), branches: 0, jitter: .04 + dd * .1, glow: Math.random() < .25 }); }
      }
    }
  }

  return { update, dispose, tick, flare, hit, flames, sparks, glow, arc, palette, emit, NOISE_TEX, _SA: SA };
};
