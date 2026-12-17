// ====================================================================
// SISTEMA DE PARTÍCULAS Y EFECTOS VISUALES DE COMBATE 3D / ANIME
// ====================================================================
// Incluye partículas instanciadas (`Parts`, `PS`), ciclo de vida de efectos
// (`FX`, `addFx`, `updateFx`, `removeFx`), destellos, cortes, chispas, grietas,
// `impactFrame`, números de daño / onomatopeyas cómic, sombras de contacto,
// auras de despertar y polvo de movimiento.
window.CF_GRAFICOS = window.CF_GRAFICOS || {};

window.CF_GRAFICOS.crearEfectosCombate = function crearEfectosCombate(dep) {
  const {
    scene, camera, ZZZ_U, OUTLINE_MAT,
    V3, TAU, rand, clamp, fwd, easeOut, $, _c
  } = dep;

  class Parts {
    constructor(sc, max) {
      this.max = max; this.next = 0;
      this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), max);
      this.mesh.frustumCulled = false;this.mesh.visible=false;sc.add(this.mesh);
      const F = () => new Float32Array(max);
      Object.assign(this, { x: F(), y: F(), z: F(), vx: F(), vy: F(), vz: F(), L: F().fill(-1), LM: F(), size: F(), g: F(), drag: F(), rot: F(), cr:F(), cg:F(), cb:F() });
      this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.p = new V3(); this.s = new V3();
      const z = new THREE.Matrix4().makeScale(0, 0, 0);
      for (let i = 0; i < max; i++) { this.mesh.setMatrixAt(i, z); this.mesh.setColorAt(i, _c.set(0xffffff)); }this.mesh.count=0;
    }
    emit(x, y, z, vx, vy, vz, col, size, life, grav = 1, drag = 2) {
      if (camera && camera.position) {
        const dx = x - camera.position.x, dz = z - camera.position.z;
        if (dx * dx + dz * dz > 4624) return; // > 68m: no spawnear partículas lejanas
      }
      const PERF_FX = dep.getPerfFx(); if (PERF_FX < 1 && Math.random() > PERF_FX) return;
      const i = this.next; this.next = (this.next + 1) % this.max;
      this.x[i] = x; this.y[i] = y; this.z[i] = z; this.vx[i] = vx; this.vy[i] = vy; this.vz[i] = vz;
      this.L[i] = life; this.LM[i] = life; this.size[i] = size; this.g[i] = grav; this.drag[i] = drag; this.rot[i] = Math.random() * 6;
      _c.set(col);this.cr[i]=_c.r;this.cg[i]=_c.g;this.cb[i]=_c.b;
    }
    burst(p, n, col, speed, size, life, grav = 1, up = 0) {
      const PERF_FX = dep.getPerfFx(); if (PERF_FX < 1) n = Math.max(1, Math.round(n * PERF_FX * 1.4));   // emit descarta el resto al azar
      for (let i = 0; i < n; i++) {
        const a = rand(0, TAU), b = rand(-1, 1), r = Math.sqrt(1 - b * b), s = speed * rand(.3, 1);
        this.emit(p.x, p.y, p.z, Math.cos(a) * r * s, b * s + up, Math.sin(a) * r * s, col, size * rand(.6, 1.2), life * rand(.6, 1.2), grav);
      }
    }
    update(dt) {
      const { m, q, e, p, s } = this; let draw = 0;
      const cp = camera && camera.position;
      const FADE_S = 36, FADE_E = 62, FADE_S2 = FADE_S * FADE_S, FADE_E2 = FADE_E * FADE_E, FADE_SPAN = FADE_E - FADE_S;
      for (let i = 0; i < this.max; i++) {
        let L = this.L[i]; if (L === -1) continue;
        L -= dt;
        if (L <= 0) { this.L[i] = -1; continue; }
        this.L[i] = L;
        const dr = Math.exp(-this.drag[i] * dt);
        this.vy[i] -= this.g[i] * 22 * dt; this.vx[i] *= dr; this.vy[i] *= dr; this.vz[i] *= dr;
        this.x[i] += this.vx[i] * dt; this.y[i] += this.vy[i] * dt; this.z[i] += this.vz[i] * dt;
        if (this.y[i] < .05) { this.y[i] = .05; this.vy[i] *= -.3; this.vx[i] *= .7; this.vz[i] *= .7; }
        this.rot[i] += dt * 4;
        let fade = 1;
        if (cp) {
          const dx = this.x[i] - cp.x, dy = this.y[i] - cp.y, dz = this.z[i] - cp.z;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 >= FADE_E2) continue;
          if (d2 > FADE_S2) {
            const t = (Math.sqrt(d2) - FADE_S) / FADE_SPAN;
            fade = 1 - t * t * (3 - 2 * t);
            if (fade <= 0.02) continue;
          }
        }
        const sc = this.size[i] * Math.sqrt(L / this.LM[i]) * fade;
        e.set(this.rot[i], this.rot[i] * 1.3, 0); q.setFromEuler(e);
        m.compose(p.set(this.x[i], this.y[i], this.z[i]), q, s.set(sc, sc, sc)); this.mesh.setMatrixAt(draw,m);this.mesh.setColorAt(draw,_c.setRGB(this.cr[i],this.cg[i],this.cb[i]));draw++;
      }
      this.mesh.count=draw;this.mesh.visible=draw>0;if(draw){this.mesh.instanceMatrix.needsUpdate=true;this.mesh.instanceColor.needsUpdate=true;}
    }
    clear() { this.mesh.count=0;this.mesh.visible=false;const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < this.max; i++) { this.L[i] = -1; this.mesh.setMatrixAt(i, z); } this.mesh.instanceMatrix.needsUpdate = true; }
  }
  const PS = new Parts(scene, 2400);
  const emit = (...a) => PS.emit(...a);
  const burst = (...a) => PS.burst(...a);
  window.burst = burst; window.emit = emit;

  // ================= Efectos =================
  const FX = [];

  function removeFx(f){
    const index=FX.indexOf(f);if(index>=0)FX.splice(index,1);
    // Remove before disposal: a broken disposer cannot be retried forever every frame.
    f.sc.remove(f.obj);
    dep.frameTask('efecto:limpieza',()=>{
      if(f.dispose){f.dispose();return;}
      const geometries=new Set(),materials=new Set();
      f.obj.traverse(o=>{if(o.geometry&&!(o.geometry.userData&&o.geometry.userData.shared))geometries.add(o.geometry);for(const m of(Array.isArray(o.material)?o.material:[o.material]))if(m&&!(m.userData&&m.userData.pooled))materials.add(m);});
      geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
    });
  }

  function addFx(obj, dur, upd, dispose, sc = scene) {
    const f={obj,t:0,dur,upd,dispose,sc};sc.add(obj);FX.push(f);
    dep.frameTask('efecto:inicio',()=>upd(obj,0),()=>removeFx(f));
  }
  // Pool fijo de 2 luces puntuales dinámicas (rápido en cualquier GPU, 0 recompilaciones de shader)
  const HIT_LIGHTS = [];
  const HL_COUNT = 2;
  for (let i = 0; i < HL_COUNT; i++) {
    const l = new THREE.PointLight(0xffffff, 0, 12, 1.8);
    l.position.set(0, -999, 0);
    scene.add(l);
    HIT_LIGHTS.push({ l, t: 0, dur: 0, maxI: 0 });
  }
  let _hlIdx = 0;
  function hitLight(p, col, intensity = 3.2, dist = 10, dur = .22) {
    if (!p || (dep.getGFX && dep.getGFX().level >= 2)) return;
    const slot = HIT_LIGHTS[_hlIdx++ % HIT_LIGHTS.length];
    slot.l.color.set(col || '#ffffff');
    slot.l.position.set(p.x, p.y + .25, p.z);
    slot.l.distance = dist;
    slot.l.intensity = intensity;
    slot.maxI = intensity; slot.t = 0; slot.dur = Math.max(.08, dur);
  }
  function updateFx(dt) {
    for (let i = 0; i < HIT_LIGHTS.length; i++) {
      const h = HIT_LIGHTS[i];
      if (h.dur <= 0) continue;
      h.t += dt;
      if (h.t >= h.dur) { h.dur = 0; h.l.intensity = 0; }
      else { const q = 1 - h.t / h.dur; h.l.intensity = h.maxI * q * q; }
    }
    for(let i=FX.length-1;i>=0;i--){
      const f=FX[i];if(!f)continue;f.t+=dt;const k=f.t/f.dur;
      if(k>=1||!Number.isFinite(k)){removeFx(f);continue;}
      // Paso fijo de 60 por segundo: muchos efectos suman giros fijos por llamada (rotation.y += .3), y en monitores
      // de 144/240 Hz iban 2-4 veces más rápido. Así giran igual en cualquier pantalla (y a 30 FPS no van en cámara lenta).
      f.acc=(f.acc||0)+dt;let n=0;while(f.acc>=1/60&&n<4){f.acc-=1/60;n++;}if(n>=4)f.acc=0;
      for(let s=0;s<n;s++)dep.frameTask('efecto:animacion',()=>f.upd(f.obj,k),()=>removeFx(f));
    }
  }

  const ADD = THREE.AdditiveBlending;
  const markShared = g => { g.userData.shared = true; return g; };
  const RING_UNIT_GEO = markShared(new THREE.RingGeometry(.78, 1, 40));
  const RING_TIGHT_GEO = markShared(new THREE.RingGeometry(.89, 1, 32));
  const RING_STAR_GEO = markShared(new THREE.RingGeometry(.34, .48, 24));
  const BOX_UNIT_GEO = markShared(new THREE.BoxGeometry(1, 1, 1));
  const ICO_UNIT_GEO = markShared(new THREE.IcosahedronGeometry(1, 1));
  const PLANE_UNIT_GEO = markShared(new THREE.PlaneGeometry(1, 1));
  const CIRCLE_UNIT_GEO = markShared(new THREE.CircleGeometry(1, 36));
  const WARN_RING_GEO = markShared(new THREE.RingGeometry(.92, 1, 40));
  const CYL_UNIT_GEO = markShared(new THREE.CylinderGeometry(.85, 1, 1, 18, 1, true));
  const CONE_UNIT_GEO = markShared(new THREE.ConeGeometry(.28, 1.8, 4));
  const CONTACT_SHADOW_GEO = markShared(new THREE.PlaneGeometry(1.8, 1.8));
  const ARC_GEO_CACHE = new Map();
  function getArcGeo(inR, outR, segs, start, len) {
    const q = v => Math.round(v * 100);
    const key = `${q(inR)}:${q(outR)}:${segs}:${q(start)}:${q(len)}`;
    let g = ARC_GEO_CACHE.get(key);
    if (!g) {
      if (ARC_GEO_CACHE.size >= 64) ARC_GEO_CACHE.clear();
      g = markShared(new THREE.RingGeometry(inR, outR, segs, 1, start, len));
      ARC_GEO_CACHE.set(key, g);
    }
    return g;
  }

  const GLOW_MAT_POOL = [], INK_MAT_POOL = [], CRACK_MAT_POOL = [];
  const TEX_GLOW_POOL = [], TEX_INK_POOL = [], SPRITE_GLOW_POOL = [], SPRITE_NORM_POOL = [];
  function acquireMat(pool, makeFn, col, op) {
    const m = pool.length ? pool.pop() : makeFn();
    m.userData.pooled = true;
    m.color.set(col);
    m.opacity = op;
    return m;
  }
  function releaseMat(pool, m, limit = 128) {
    if (!m) return;
    if (pool.length < limit) pool.push(m);
    else m.dispose();
  }
  const makeGlowMat = () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, depthWrite: false, blending: ADD, side: THREE.DoubleSide });
  const makeInkMat = () => new THREE.MeshBasicMaterial({ color: 0x080a14, transparent: true, opacity: .78, depthWrite: false, side: THREE.DoubleSide });
  const makeTexGlowMat = () => new THREE.MeshBasicMaterial({ map: null, color: 0xffffff, transparent: true, opacity: 1, depthWrite: false, blending: ADD, side: THREE.DoubleSide });
  const makeTexInkMat = () => new THREE.MeshBasicMaterial({ map: null, color: 0x080a14, transparent: true, opacity: .82, depthWrite: false, side: THREE.DoubleSide });
  const makeSpriteGlowMat = () => new THREE.SpriteMaterial({ map: null, color: 0xffffff, transparent: true, opacity: 1, depthWrite: false, blending: ADD, fog: false });
  const makeSpriteNormMat = () => new THREE.SpriteMaterial({ map: null, color: 0xffffff, transparent: true, opacity: 1, depthWrite: false, fog: false });
  function glowMat(col, op = 1) { return acquireMat(GLOW_MAT_POOL, makeGlowMat, col, op); }
  function inkMat(col = '#080a14', op = .78) { return acquireMat(INK_MAT_POOL, makeInkMat, col, op); }
  function texGlowMat(tex, col = '#ffffff', op = 1) { const m = acquireMat(TEX_GLOW_POOL, makeTexGlowMat, col, op); m.map = tex; return m; }
  function texInkMat(tex, col = '#0a1220', op = .78) { const m = acquireMat(TEX_INK_POOL, makeTexInkMat, col, op); m.map = tex; return m; }
  function rbxSpriteMat(tex, col = '#ffffff', op = 1, additive = true) {
    const m = acquireMat(additive ? SPRITE_GLOW_POOL : SPRITE_NORM_POOL, additive ? makeSpriteGlowMat : makeSpriteNormMat, col, op);
    m.map = tex; m.rotation = 0; return m;
  }
  function freeGlowMat(m) { releaseMat(GLOW_MAT_POOL, m, 128); }
  function freeInkMat(m) { releaseMat(INK_MAT_POOL, m, 48); }
  function freeTexGlowMat(m) { releaseMat(TEX_GLOW_POOL, m, 128); }
  function freeTexInkMat(m) { releaseMat(TEX_INK_POOL, m, 48); }
  function freeRbxSpriteMat(m, additive = true) { releaseMat(additive ? SPRITE_GLOW_POOL : SPRITE_NORM_POOL, m, 128); }

  const SPARK_MESH_POOL = [], SLASH_MESH_POOL = [], SPHERE_MESH_POOL = [];
  function acquireUnitMesh(pool, geo, col, op) {
    let m;
    if (pool.length) {
      m = pool.pop();
      m.visible = true;
      m.material.color.set(col);
      m.material.opacity = op;
      m.scale.set(1, 1, 1);
      m.rotation.set(0, 0, 0);
    } else {
      m = new THREE.Mesh(geo, makeGlowMat());
      m.material.userData.pooled = true;
      m.material.color.set(col);
      m.material.opacity = op;
    }
    return m;
  }
  function releaseUnitMesh(pool, m, limit = 160) {
    if (!m) return;
    m.visible = false;
    if (pool.length < limit) pool.push(m);
    else m.material.dispose();
  }

  function ringAt(p, col, maxR, dur = .45, mode = 'flat', yaw = 0, sc = scene) {
    const beta = ZZZ_U.beta.value > .5 && ZZZ_U.on.value > .5;
    if (beta || mode === 'vert') {
      const grp = new THREE.Group();
      const mOut = texGlowMat(RBX_TEX.ringFlip[0], col, .95), mIn = texGlowMat(RBX_TEX.ringFlip[0], '#ffffff', .88);
      const rOut = new THREE.Mesh(PLANE_UNIT_GEO, mOut), rIn = new THREE.Mesh(PLANE_UNIT_GEO, mIn);
      rIn.scale.setScalar(.74); grp.add(rOut, rIn);
      grp.position.copy(p);
      if (mode === 'flat') { grp.rotation.x = -Math.PI / 2; grp.position.y += .08; grp.rotation.z = rand(0, TAU); }
      else { grp.rotation.y = yaw; grp.rotation.z = rand(0, TAU); }
      addFx(grp, dur, (g, k) => {
        const s = (.45 + maxR * 2.15 * easeOut(k));
        g.scale.set(s, s, 1);
        const rf = RBX_TEX.ringFlip[Math.min(3, Math.floor(k * 4))];
        mOut.map = mIn.map = rf;
        rIn.scale.setScalar(.70 + k * .24);
        mOut.opacity = .95 * (1 - k * k);
        mIn.opacity = .88 * (1 - Math.min(1, k * 1.25));
      }, () => { freeTexGlowMat(mOut); freeTexGlowMat(mIn); }, sc);
      return;
    }
    const mat = texGlowMat(RBX_TEX.ringFlip[0], col, .95);
    const m = new THREE.Mesh(PLANE_UNIT_GEO, mat);
    m.position.copy(p);
    if (mode === 'flat') { m.rotation.x = -Math.PI / 2; m.position.y += .08; m.rotation.z = rand(0, TAU); }
    else m.rotation.y = yaw;
    addFx(m, dur, (o, k) => {
      const s = .45 + maxR * 2.1 * easeOut(k);
      o.scale.set(s, s, 1);
      mat.map = RBX_TEX.ringFlip[Math.min(3, Math.floor(k * 4))];
      mat.opacity = 1 - k;
    }, () => freeTexGlowMat(mat), sc);
  }
  function sphereFlash(p, col, r, dur = .35) {
    const m = acquireUnitMesh(SPHERE_MESH_POOL, ICO_UNIT_GEO, col, .7);
    m.position.copy(p);
    if (r >= 1.0) hitLight(p, col, Math.min(5.5, 1.8 + r * .85), Math.min(18, 7 + r * 2.4), Math.min(.38, dur * .85));
    addFx(m, dur, (m, k) => { const s = r * easeOut(k) + .1; m.scale.set(s, s, s); m.material.opacity = .7 * (1 - k); }, () => releaseUnitMesh(SPHERE_MESH_POOL, m, 48));
  }
  function slashLine(a, b, col, dur = .35, thick = .12, sc = scene) {
    const len = a.distanceTo(b) || .1;
    const m = acquireUnitMesh(SLASH_MESH_POOL, BOX_UNIT_GEO, col, 1);
    m.position.copy(a).lerp(b, .5); m.lookAt(b);
    m.scale.set(thick, thick, len);
    addFx(m, dur, (m, k) => { m.material.opacity = 1 - k; m.scale.set(thick * (1 + k * 3), thick * (1 - k * .6), len); }, () => releaseUnitMesh(SLASH_MESH_POOL, m, 64), sc);
  }
  const STAR_GEO = markShared((() => { const s = new THREE.Shape(); s.moveTo(-1, 0); s.lineTo(0, .07); s.lineTo(1, 0); s.lineTo(0, -.07); s.closePath(); return new THREE.ShapeGeometry(s); })());
  const STAR_DIAMOND_GEO = markShared((() => { const s = new THREE.Shape(); s.moveTo(0, .42); s.lineTo(.42, 0); s.lineTo(0, -.42); s.lineTo(-.42, 0); s.closePath(); return new THREE.ShapeGeometry(s); })());
  function impactStar(p, col, size = 1.6, dur = .2, sc = scene) {
    if (sc === scene && size >= 1.7) hitLight(p, col, Math.min(4.2, size * 1.4), 9.5, Math.min(.26, dur));
    const grp = new THREE.Group(), mat = glowMat(col), mw = glowMat('#ffffff'), zzz = ZZZ_U.on.value > .5, beta = zzz && ZZZ_U.beta.value > .5;
    if (beta) {
      const spin0 = rand(-.45, .45);
      for (let i = 0; i < 4; i++) {
        const m = new THREE.Mesh(STAR_GEO, i % 2 ? mat : mw);
        m.rotation.z = spin0 + i * Math.PI / 4 + rand(-.12, .12);
        m.scale.set(i % 2 ? 1.45 : .88, i % 2 ? 1.05 : 1.55, 1);
        grp.add(m);
      }
      const core = new THREE.Mesh(STAR_DIAMOND_GEO, mw); core.rotation.z = spin0; grp.add(core);
      const mrOut = glowMat(col, .95), mrIn = glowMat('#ffffff', .9);
      const ringOut = new THREE.Mesh(RING_TIGHT_GEO, mrOut), ringIn = new THREE.Mesh(RING_TIGHT_GEO, mrIn);
      grp.add(ringOut, ringIn);
      grp.position.copy(p);
      addFx(grp, dur, (g, k) => {
        const pop = k < .18 ? (k / .18) * 1.18 : 1.18 - ((k - .18) / .82) * .12;
        const s = size * pop;
        g.scale.set(s, s * (1 - k * .32), s);
        const rO = .38 + k * 1.05, rI = .24 + k * .65;
        ringOut.scale.set(rO, rO, 1); ringIn.scale.set(rI, rI, 1);
        mat.opacity = 1 - k * k;
        mw.opacity = 1 - Math.min(1, k * 1.15);
        mrOut.opacity = (1 - k) * .92;
        mrIn.opacity = (1 - Math.min(1, k * 1.35)) * .9;
        g.lookAt(camera.position);
      }, () => { freeGlowMat(mat); freeGlowMat(mw); freeGlowMat(mrOut); freeGlowMat(mrIn); }, sc);
      return;
    }
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(STAR_GEO, i % 2 ? mat : mw); m.rotation.z = i * Math.PI / 4 + rand(-.2, .2); m.scale.set(i % 2 ? (zzz ? 1.2 : 1) : .65, zzz && i % 2 === 0 ? 1.4 : 1, 1); grp.add(m); }
    let mr = null;
    if (zzz) { mr = glowMat(col, .95); grp.add(new THREE.Mesh(RING_STAR_GEO, mr)); }
    grp.position.copy(p);
    addFx(grp, dur, (g, k) => { const s = size * (k < .22 ? k / .22 : 1 + (k - .22) * .35); g.scale.set(s, s * (1 - k * .45), s); mat.opacity = mw.opacity = 1 - k * k; if (mr) mr.opacity = (1 - k) * .9; g.lookAt(camera.position); }, () => { freeGlowMat(mat); freeGlowMat(mw); if (mr) freeGlowMat(mr); }, sc);
  }
  function arcSlash(f, col, o = {}) {
    const r = o.r || 1.5, w = o.w || .5, len = o.len || 2.2, dir = o.dir || 1;
    const grp = new THREE.Group(); grp.position.set(f.pos.x, f.pos.y + (o.y || 1.15), f.pos.z); grp.rotation.y = f.yaw;
    const tilt = new THREE.Group(); tilt.rotation.z = o.tilt || 0; grp.add(tilt);
    const sw = new THREE.Group(); tilt.add(sw);
    const beta = ZZZ_U.beta.value > .5 && ZZZ_U.on.value > .5;
    if (beta) {
      const g1 = getArcGeo(r - w * 1.1, r, 32, -Math.PI / 2 - len / 2, len);
      const g2 = getArcGeo(r - w * .24, r * 1.01, 32, -Math.PI / 2 - len / 2, len);
      const gInk = getArcGeo(Math.max(.18, r - w * 1.32), r - w * .85, 28, -Math.PI / 2 - len * .42, len * .84);
      const m1 = glowMat(col, .90), m2 = glowMat('#ffffff', .98), mInk = inkMat('#080a14', .76);
      const a = new THREE.Mesh(g1, m1), b = new THREE.Mesh(g2, m2), c = new THREE.Mesh(gInk, mInk);
      a.rotation.x = b.rotation.x = c.rotation.x = -Math.PI / 2; c.position.y = -.01; sw.add(c, a, b);
      addFx(grp, o.dur || .22, (g, k) => {
        const snap = 1 - Math.pow(1 - Math.min(1, k * 2.55), 3);
        sw.rotation.y = dir * (1 - snap) * -1.02;
        const s = (k < .18 ? .82 + (k / .18) * .26 : 1.08 + (k - .18) * .18);
        sw.scale.set(s, s, s);
        m1.opacity = .90 * (1 - k * k);
        m2.opacity = .98 * (1 - Math.min(1, k * 1.15));
        mInk.opacity = .76 * (1 - k);
      }, () => { freeGlowMat(m1); freeGlowMat(m2); freeInkMat(mInk); });
      return;
    }
    const g1 = getArcGeo(r - w, r, 28, -Math.PI / 2 - len / 2, len), g2 = getArcGeo(r - w * .28, r, 28, -Math.PI / 2 - len / 2, len);
    const m1 = glowMat(col, .85), m2 = glowMat('#ffffff', .9);
    const a = new THREE.Mesh(g1, m1), b = new THREE.Mesh(g2, m2); a.rotation.x = b.rotation.x = -Math.PI / 2; sw.add(a, b);
    addFx(grp, o.dur || .22, (g, k) => { sw.rotation.y = dir * (1 - easeOut(Math.min(1, k * 2.2))) * -.9; const s = 1 + k * .18; sw.scale.set(s, s, s); m1.opacity = .85 * (1 - k * k); m2.opacity = .9 * (1 - k); }, () => { freeGlowMat(m1); freeGlowMat(m2); });
  }
  function ghost(f, col, op = .42, life = .3) {
    const g = f.model.root.clone(true), mat = glowMat(col, op);
    g.traverse(o => { if (o.isMesh) { if (o.material === f.model.mats[1] || o.material === OUTLINE_MAT || o.userData.fx) o.visible = false; else { o.material = mat; o.castShadow = false; } } });
    addFx(g, life, (m, k) => { mat.opacity = op * (1 - k); }, () => freeGlowMat(mat));
  }
  function warnCircle(p, r, col, dur) {
    const grp = new THREE.Group(); grp.position.set(p.x, p.y + .06, p.z); grp.scale.set(r, 1, r);
    const cm = glowMat(col, .16), rm = glowMat(col, .95), im = glowMat('#ffffff', .88);
    const c = new THREE.Mesh(CIRCLE_UNIT_GEO, cm), ri = new THREE.Mesh(WARN_RING_GEO, rm), innerR = new THREE.Mesh(RING_TIGHT_GEO, im);
    c.rotation.x = ri.rotation.x = innerR.rotation.x = -Math.PI / 2; grp.add(c, ri, innerR);
    addFx(grp, dur, (g, k) => {
      cm.opacity = .10 + .16 * Math.abs(Math.sin(k * 24));
      const fill = .15 + .85 * easeOut(Math.min(1, k * 2.2));
      c.scale.set(fill, fill, fill);
      const shrink = clamp(1 - k, .12, 1);
      innerR.scale.set(shrink, shrink, shrink);
      rm.opacity = .95 * (1 - Math.max(0, (k - .82) / .18));
      im.opacity = .88 * (1 - k * k);
    }, () => { freeGlowMat(cm); freeGlowMat(rm); freeGlowMat(im); });
  }
  function fireColumn(p, r, col, h = 8) {
    const m = glowMat(col, .6), mesh = new THREE.Mesh(CYL_UNIT_GEO, m);
    mesh.position.set(p.x, p.y + h / 2, p.z);
    addFx(mesh, .5, (o, k) => { const rw = r * (1 - k * .6); o.scale.set(rw, h * (.3 + easeOut(k) * .7), rw); m.opacity = .6 * (1 - k); }, () => freeGlowMat(m));
    for (let i = 0; i < 60; i++) { const a = rand(0, TAU), rr = rand(0, r); emit(p.x + Math.cos(a) * rr, p.y + .2, p.z + Math.sin(a) * rr, rand(-2, 2), rand(12, 28), rand(-2, 2), ['#ff6d00', '#ffab00', '#ffe082', '#ffffff'][i % 4], rand(.2, .45), rand(.4, .8), .4, 2); }
  }
  function iceSpikes(p, r, col, n = 9) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), rr = rand(0, r), mat = glowMat(i % 3 ? col : '#ffffff', .8), m = new THREE.Mesh(CONE_UNIT_GEO, mat);
      m.position.set(p.x + Math.cos(a) * rr, p.y, p.z + Math.sin(a) * rr); m.rotation.set(rand(-.4, .4), rand(0, TAU), rand(-.4, .4));
      const hh = rand(.7, 1.5);
      addFx(m, rand(.8, 1.2), (o, k) => { const s = k < .15 ? k / .15 : 1; o.scale.set(s, s * hh, s); o.position.y = p.y + .8 * hh * s; mat.opacity = k > .7 ? .8 * (1 - (k - .7) / .3) : .8; }, () => freeGlowMat(mat));
    }
    burst(_tmpBurst.set(p.x, p.y + .5, p.z), 26, '#dff6ff', 8, .2, .6, .6, 3);
  }
  function iceBlock(f, dur) {
    const m = acquireMat(INK_MAT_POOL, makeInkMat, '#bfe3ff', .45), mesh = new THREE.Mesh(BOX_UNIT_GEO, m);
    mesh.scale.set(1.25, 2.3, 1.25);
    addFx(mesh, dur, (o, k) => { o.position.set(f.pos.x, f.pos.y + 1.1, f.pos.z); m.opacity = k > .85 ? .45 * (1 - (k - .85) / .15) : .45; if (!f.alive || f.frozen <= 0) o.visible = false; }, () => freeInkMat(m));
  }
  // Impacto anime / Zenless Wipeout: destello breve y corte de contraste en el posprocesado
  const IMPACT = { t: 0, dur: .11, col: '#ffffff', cd: 0, until: 0 };
  function impactFrame(col, dur = .11) {
    if (IMPACT.cd > 0 || dep.getFxMute()) return;
    const beta = ZZZ_U.beta.value > .5 && ZZZ_U.on.value > .5;
    const duration = clamp(Number.isFinite(dur) ? dur : (beta ? .12 : .11), .04, beta ? .13 : .12);
    IMPACT.t = duration; IMPACT.dur = duration; IMPACT.col = col || '#ffffff'; IMPACT.cd = .45; IMPACT.until = performance.now() + duration * 1000;
    if (ZZZ_U.on.value > .5) { ZZZ_U.impact.value = 1; ZZZ_U.impactCol.value.set(IMPACT.col); }
    if (beta && dep.camPunch) dep.camPunch(.52, Math.random() < .5 ? 1 : -1);
    document.body.classList.add('impact-active');
    setTimeout(() => document.body.classList.remove('impact-active'), duration * 1000);
    const GFX = dep.getGFX(), gradePass = dep.getGradePass();
    const el = $('impact-flash'), useShader = GFX.post && ZZZ_U.on.value > .5 && gradePass && gradePass.enabled;
    for (const animation of el.getAnimations()) animation.cancel();
    el.animate([
      { opacity: useShader ? (beta ? .16 : .22) : .88, background: '#ffffff', filter: useShader ? 'none' : 'invert(1) contrast(1.8)' },
      { opacity: useShader ? (beta ? .09 : .12) : .55, background: IMPACT.col, filter: useShader ? 'none' : 'invert(0.6)', offset: .35 },
      { opacity: useShader ? .04 : .2, background: IMPACT.col, filter: 'none', offset: .7 },
      { opacity: 0, background: IMPACT.col, filter: 'none' }
    ], { duration: duration * 1000, easing: 'ease-out' });
  }
  // chispas: rayas finas que salen disparadas del punto de impacto
  const SPARK_GEO = BOX_UNIT_GEO, _sparkLook = new V3(), _sparkDir = new V3(), _tmpBurst = new V3();
  function sparkLines(p, col, n = 6, len = 1.6, sc = scene, dir = null) {
    const beta = ZZZ_U.beta.value > .5 && ZZZ_U.on.value > .5;
    for (let i = 0; i < n; i++) {
      const m = acquireUnitMesh(SPARK_MESH_POOL, SPARK_GEO, i % 2 ? col : '#ffffff', 1), mat = m.material;
      _sparkDir.set(rand(-1, 1), rand(-.35, 1), rand(-1, 1));
      if (beta && dir && (i % 2 === 0)) _sparkDir.addScaledVector(dir, 1.35);
      if (_sparkDir.lengthSq() < 1e-4) _sparkDir.set(0, 1, 0);
      _sparkDir.normalize();
      const dx = _sparkDir.x, dy = _sparkDir.y, dz = _sparkDir.z;
      m.position.copy(p); m.lookAt(_sparkLook.set(p.x + dx, p.y + dy, p.z + dz));
      const L = len * (beta ? rand(.75, 1.45) : rand(.6, 1.3)), w = beta ? rand(.028, .065) : rand(.03, .07);
      const sdur = beta ? rand(.14, .23) : rand(.12, .2);
      addFx(m, sdur, (o, k) => {
        const e = easeOut(k);
        const wNow = beta ? w * (1 - k * .82) : w * (1 - k);
        o.scale.set(wNow, wNow, L * (beta ? (.36 + e * .92) : (.3 + e)));
        const push = L * (beta ? (.24 + e * .85) : (.2 + e * .7));
        o.position.set(p.x + dx * push, p.y + dy * push, p.z + dz * push);
        mat.opacity = beta ? (1 - k * k) : (1 - k);
      }, () => releaseUnitMesh(SPARK_MESH_POOL, m, 160), sc);
    }
  }
  // grietas HD 512x512 en el piso para golpes grandes (ramificaciones + bisel de roca)
  const CRACK_TEX = (() => {
    const S = 512, C = S / 2;
    const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true });
    g.lineCap = 'round'; g.lineJoin = 'round';
    const gr = g.createRadialGradient(C, C, 6, C, C, 128);
    gr.addColorStop(0, 'rgba(12,10,8,.88)'); gr.addColorStop(.55, 'rgba(22,18,14,.42)'); gr.addColorStop(1, 'rgba(22,18,14,0)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 14; i++) {
      let a = (i / 14) * TAU + rand(-.18, .18), r = 18, x = C, y = C, lw = 11 + rand(0, 4);
      const pts = [[x, y]];
      while (r < 238) {
        r += rand(20, 40); a += rand(-.34, .34);
        x = C + Math.cos(a) * r; y = C + Math.sin(a) * r;
        pts.push([x, y]);
      }
      // Bisel claro sutil para volumen 3D sobre el concreto
      g.strokeStyle = 'rgba(215,222,232,.26)'; g.lineWidth = lw * .65;
      g.beginPath(); g.moveTo(pts[0][0] + 2, pts[0][1] + 2);
      for (let k = 1; k < pts.length; k++) g.lineTo(pts[k][0] + 2, pts[k][1] + 2);
      g.stroke();
      // Grieta principal oscura
      for (let k = 1; k < pts.length; k++) {
        g.strokeStyle = 'rgba(14,12,10,.94)';
        g.lineWidth = Math.max(1.8, lw * (1 - k / (pts.length + 1)));
        g.beginPath(); g.moveTo(pts[k - 1][0], pts[k - 1][1]); g.lineTo(pts[k][0], pts[k][1]); g.stroke();
        // Ramificación secundaria
        if (k > 1 && k < pts.length - 1 && Math.random() < .55) {
          const ba = a + (Math.random() < .5 ? 1 : -1) * rand(.45, .95), bl = rand(28, 68);
          g.lineWidth = Math.max(1.2, lw * .35);
          g.beginPath(); g.moveTo(pts[k][0], pts[k][1]);
          g.lineTo(pts[k][0] + Math.cos(ba) * bl, pts[k][1] + Math.sin(ba) * bl);
          g.stroke();
        }
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true; t.anisotropy = 8;
    return t;
  })();
  const makeCrackMat = () => new THREE.MeshBasicMaterial({ map: CRACK_TEX, transparent: true, opacity: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  function crackDecal(p, r) {
    if (window.spawnRockCrater && (r || 0) >= 1.35) window.spawnRockCrater(p, r, null);
    const mat = acquireMat(CRACK_MAT_POOL, makeCrackMat, '#ffffff', 1), m = new THREE.Mesh(PLANE_UNIT_GEO, mat);
    m.rotation.x = -Math.PI / 2; m.rotation.z = rand(0, TAU); m.position.set(p.x, p.y + .03, p.z); m.scale.set(r * 2, r * 2, 1);
    addFx(m, 3, (o, k) => { mat.opacity = k < .75 ? 1 : 1 - (k - .75) / .25; }, () => releaseMat(CRACK_MAT_POOL, mat, 32));
  }
  // aura HD 256x512 de despertar estilo anime/battlegrounds: lenguas de llama fluidas
  const AURA_TEX = (() => {
    const W = 256, H = 512;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true });
    for (let x = 0; x < W; x++) {
      const u = (x / W) * TAU;
      const h = 155 + Math.sin(u * 3) * 62 + Math.sin(u * 7 + 1.1) * 44 + Math.sin(u * 13 + 2.4) * 24;
      const gr = g.createLinearGradient(0, H, 0, Math.max(0, H - h * 1.65));
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(.28, 'rgba(255,255,255,.82)');
      gr.addColorStop(.62, 'rgba(255,255,255,.32)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(x, 0, 1, H);
    }
    // Filamentos brillantes anime ascendentes
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 18; i++) {
      const bx = (i / 18) * W + rand(-6, 6), bh = rand(180, 420);
      const gr = g.createLinearGradient(bx, H, bx, H - bh);
      gr.addColorStop(0, 'rgba(255,255,255,.65)'); gr.addColorStop(.6, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.strokeStyle = gr; g.lineWidth = rand(2, 6); g.lineCap = 'round';
      g.beginPath(); g.moveTo(bx, H);
      g.bezierCurveTo(bx + rand(-18, 18), H - bh * .35, bx + rand(-18, 18), H - bh * .7, bx + rand(-10, 10), H - bh);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true; t.anisotropy = 4;
    return t;
  })();
  const AURA_PLANE_GEO = markShared(new THREE.PlaneGeometry(1.5, 2.9));
  function updateAura(f, dt, T) {
    if (f && f.ch && (f.ch.id === 'javi' || f.ch.auraAAA)) {   // aura de llamas con silueta y rayos: js/graficos/aura_aaa.js
      if (f.aura) f.aura.visible = false;
      if (window.CF_AURA_AAA) window.CF_AURA_AAA.update(f, dt, T);
      return;
    }
    const on = f.alive && f.awak > 0;
    if (!f.aura) {
      if (!on) return;
      const mat = new THREE.MeshBasicMaterial({ map: AURA_TEX, color: f.ch.color, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const g = new THREE.Group();
      for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(AURA_PLANE_GEO, mat); p.rotation.y = i * Math.PI / 3; p.position.y = 1.3; p.userData.fx = true; g.add(p); }
      g.userData.fx = true; f.model.root.add(g); f.aura = g; f.auraMat = mat;
    }
    f.aura.visible = on; if (!on) return;
    f.aura.rotation.y += dt * 2.5;
    const s = 1 + Math.sin(T * 13 + f.seed) * .12; f.aura.scale.set(1 + Math.sin(T * 9) * .06, s, 1 + Math.sin(T * 9) * .06);
    f.auraMat.opacity = .38 + Math.sin(T * 17 + f.seed) * .12;
    AURA_TEX.offset.x = T * .35;
  }
  function lightColumn(p, col, h = 14, o = {}) {
    const r0 = o.r || 1.6, dur = o.dur || .7, op = o.opacity != null ? o.opacity : .7;
    const mat = glowMat(col, op), m = new THREE.Mesh(CYL_UNIT_GEO, mat);
    m.position.set(p.x, p.y + h / 2, p.z);
    addFx(m, dur, (oMesh, k) => { const w = r0 * (1 + k * 1.45); oMesh.scale.set(w, h * (.4 + easeOut(k) * .6), w); mat.opacity = op * (1 - k); }, () => freeGlowMat(mat));
    ringAt(_tmpBurst.set(p.x, p.y, p.z), col, 7, .6); ringAt(_tmpBurst, '#ffffff', 4.5, .4);
    burst(_tmpBurst.set(p.x, p.y + .3, p.z), 30, '#d8d0c0', 9, .25, .7, 1, 4);
  }
  // copias translúcidas alrededor del personaje (para las cinemáticas de elGatopro300)
  function copiesAround(f, n = 4, r = 1.8, life = 1, sc = scene) {
    for (let i = 0; i < n; i++) {
      const g = f.model.root.clone(true), mat = glowMat(f.ch.color, .35), a = f.yaw + i / n * TAU + .4;
      g.traverse(o => { if (o.isMesh) { if (o.material === f.model.mats[1] || o.material === OUTLINE_MAT || o.userData.fx) o.visible = false; else { o.material = mat; o.castShadow = false; } } });
      g.position.set(f.pos.x + Math.sin(a) * r, f.pos.y, f.pos.z + Math.cos(a) * r); g.rotation.y = a + Math.PI;
      addFx(g, life, (o, k) => { mat.opacity = .35 * Math.sin(k * Math.PI); o.position.y = f.pos.y + Math.sin(k * 6 + i) * .1; }, () => freeGlowMat(mat), sc);
    }
  }
  function screenFlash(op = .7) { if (dep.getFxMute()) return; const f = $('flash'); f.style.transition = 'none'; f.style.opacity = 0; try { f.animate([{ opacity: op }, { opacity: 0 }], { duration: 450, easing: 'ease-out' }); } catch (e) { } }
  function shakeFrom(p, amt) { const G = dep.getG(), d = camera.position.distanceTo(p); G.shake = Math.max(G.shake, amt * clamp(1 - d / 40, 0, 1)); }

  // ================= Números de daño (con pool DOM) =================
  const DN = [], DN_POOL = [], _v = new V3(), _scrOut = { x: 0, y: 0 }, _dnProj = new V3();
  function toScreen(v, cam = camera, out = null) {
    _v.copy(v).project(cam);
    if (_v.z > 1 || _v.z < -1) return null;
    const target = out || { x: 0, y: 0 };
    target.x = (_v.x * .5 + .5) * innerWidth;
    target.y = (-_v.y * .5 + .5) * innerHeight;
    return target;
  }
  function acquireNumNode(cls) {
    let el = DN_POOL.pop();
    if (!el) {
      el = document.createElement('div');
      $('nums').appendChild(el);
    }
    el.className = cls;
    el.style.display = '';
    return el;
  }
  function releaseNumNode(el) {
    el.style.display = 'none';
    if (DN_POOL.length < 64) DN_POOL.push(el);
    else el.remove();
  }
  function popText(p, text, col, size = 18) {
    const el = acquireNumNode('dn');
    el.textContent = text;
    el.style.color = col;
    el.style.fontSize = Math.min(24, size) + 'px';
    DN.push({ el, px: p.x + rand(-.3, .3), py: p.y + .95, pz: p.z + rand(-.3, .3), t: 0, rot: 0 });
  }
  function comicPop() {
    // Desactivado en estilo Battlegrounds limpio (sin onomatopeyas cómic flotantes)
  }
  function updateNums(dt) {
    for (let i = DN.length - 1; i >= 0; i--) {
      const d = DN[i]; d.t += dt; d.py += dt * (d.isComic ? 1.2 : 1.6);
      const maxT = d.dur || 0.9;
      if (d.t > maxT) { releaseNumNode(d.el); DN.splice(i, 1); continue; }
      const s = toScreen(_dnProj.set(d.px, d.py, d.pz), camera, _scrOut);
      if (!s) { d.el.style.opacity = 0; continue; }
      if (d.isComic) {
        const progress = d.t / maxT;
        const scale = d.t < 0.08 ? (0.2 + (d.t / 0.08) * 1.25) : d.t < 0.22 ? (1.45 - ((d.t - 0.08) / 0.14) * 0.45) : (1.0 - progress * 0.15);
        d.el.style.opacity = progress > 0.65 ? (1 - (progress - 0.65) / 0.35) : 1;
        d.el.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) translate(-50%,-50%) rotate(${d.rot}deg) scale(${scale.toFixed(3)})`;
      } else {
        d.el.style.opacity = 1 - Math.max(0, d.t - .5) / .4;
        d.el.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) translate(-50%,-50%) rotate(${d.rot || 0}deg) scale(${(1 + Math.max(0, .15 - d.t) * 4).toFixed(3)})`;
      }
    }
  }

  // ====================================================================
  // MOTOR GRÁFICO ANIME: SISTEMAS DE EFECTOS AVANZADOS
  // ====================================================================

  // 1. Textura y material de sombra de contacto suave (Ground Ambient Occlusion)
  const CONTACT_SHADOW_TEX = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d', { willReadFrequently: true });
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0.00, 'rgba(0, 0, 0, 0.90)'); // Centro negro profundo nítido
    grad.addColorStop(0.40, 'rgba(4, 6, 14, 0.70)');
    grad.addColorStop(0.75, 'rgba(10, 12, 22, 0.25)');
    grad.addColorStop(1.00, 'rgba(0, 0, 0, 0.00)');
    g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    t.magFilter = t.minFilter = THREE.LinearFilter;
    return t;
  })();
  const CONTACT_SHADOW_MAT = new THREE.MeshBasicMaterial({
    map: CONTACT_SHADOW_TEX,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2.0,
    polygonOffsetUnits: -2.0
  });

  function updateContactShadow(f) {
    if (!f || !f.pos) return;
    if (!f.contactShadow) {
      f.contactShadow = new THREE.Mesh(CONTACT_SHADOW_GEO, CONTACT_SHADOW_MAT.clone());
      f.contactShadow.rotation.x = -Math.PI / 2;
      scene.add(f.contactShadow);
    }
    const GFX_CFG = dep.getGFX_CFG(), G = dep.getG();
    if (!f.alive || !GFX_CFG.contactShadows || (G.state !== 'play' && G.state !== 'menu')) {
      f.contactShadow.visible = false;
      return;
    }
    const gy = dep.groundAt(f.pos.x, f.pos.z, f.pos.y + 0.1);
    const distY = Math.max(0, f.pos.y - gy);
    if (distY > 12) {
      f.contactShadow.visible = false;
      return;
    }
    const beta = ZZZ_U.beta.value > 0.5;
    const realShadows = beta && GFX_CFG.shadows && GFX_CFG.shadows !== 'off';
    f.contactShadow.visible = true;
    f.contactShadow.position.set(f.pos.x, gy + 0.045, f.pos.z);
    const scale = realShadows ? clamp(1.08 + distY * 0.14, 0.72, 2.0) : clamp(1.5 + distY * 0.18, 0.9, 2.8);
    f.contactShadow.scale.set(scale, scale, 1);
    f.contactShadow.material.opacity = realShadows ? clamp(0.62 - distY * 0.08, 0, 0.62) : clamp(0.88 - distY * 0.09, 0, 0.88);
  }

  // 2. Sistema de Auras de Despertar (Battlegrounds Energy Rings + Relámpagos)
  const AURA_GEO = new THREE.CylinderGeometry(0.85, 1.3, 2.5, 12, 1, true);
  function updateAwakeningAura(f, dt) {
    if (!f || !f.pos || !f.model) return;
    const GFX_CFG = dep.getGFX_CFG(), G = dep.getG();
    const active = f.alive && f.awak > 0 && GFX_CFG.auras && G.state === 'play';
    const isJavi = f.ch && f.ch.id === 'javi';
    if (!f.awakAura && active) {
      const col = isJavi ? '#29b6ff' : (f.ch.color || '#4fc3ff');
      const mat = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: isJavi ? 0.55 : 0.28,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const mesh = isJavi
        ? new THREE.Mesh(RING_TIGHT_GEO, mat)
        : new THREE.Mesh(AURA_GEO, mat);
      if (isJavi) {
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.y = 0.08;
        mesh.scale.setScalar(1.35);
      } else {
        mesh.position.y = 1.2;
      }
      f.model.root.add(mesh);
      f.awakAura = { mesh, mat, col, boltT: 0, ringT: 0 };
      if (!isJavi) {
        ringAt(f.pos, col, 4.8, 0.55);
        sphereFlash(f.pos, col, 2.4, 0.4);
        if (f.isPlayer) { dep.camPunch(0.4, 1); G.shake = Math.max(G.shake, 0.35); }
        dep.sfx('boom', f.pos);
      }
    }
    if (f.awakAura) {
      if (!active) {
        if (f.awakAura.mesh.parent) f.awakAura.mesh.parent.remove(f.awakAura.mesh);
        f.awakAura.mat.dispose();
        f.awakAura = null;
        if (f.model && f.model.mats) f.model.mats.forEach(m => m.emissive && m.emissive.setRGB(0, 0, 0));
        return;
      }
      const au = f.awakAura;
      const t = G.time;
      if (isJavi) {
        au.mesh.rotation.z += dt * 4.2;
        const s = 1.25 + Math.sin(t * 11 + f.seed) * 0.16;
        au.mesh.scale.setScalar(s);
        au.mat.opacity = 0.36 + Math.sin(t * 16 + f.seed) * 0.14;
        if (f.model.mats) {
          const emPow = 0.24 + 0.10 * Math.sin(t * 14);
          f.model.mats.forEach(m => { if (m.emissive) m.emissive.set(au.col).multiplyScalar(emPow); });
        }
        au.boltT = (au.boltT || 0) - dt;
        if (au.boltT <= 0) {
          au.boltT = rand(0.16, 0.34);
          const a1 = rand(0, TAU), a2 = a1 + rand(0.8, 2.2), r1 = rand(0.28, 0.72), r2 = rand(0.35, 1.05);
          const pA = new V3(f.pos.x + Math.cos(a1) * r1, f.pos.y + rand(0.15, 1.55), f.pos.z + Math.sin(a1) * r1);
          const pB = new V3(f.pos.x + Math.cos(a2) * r2, f.pos.y + rand(0.45, 2.05), f.pos.z + Math.sin(a2) * r2);
          animeLightning(pA, pB, '#38c8ff', { dur: 0.13, segs: 5, jitter: 0.22, thick: 0.045, branches: 0 });
        }
        if (Math.random() < dt * 18) {
          const a = rand(0, TAU), r = rand(0.35, 1.05);
          emit(
            f.pos.x + Math.cos(a) * r, f.pos.y + rand(0.08, 1.6), f.pos.z + Math.sin(a) * r,
            Math.cos(a) * 0.8, rand(4.5, 8.5), Math.sin(a) * 0.8,
            Math.random() < 0.45 ? '#ffffff' : '#38c8ff',
            rand(0.05, 0.11), 0.32, -0.05, 1.5
          );
        }
        return;
      }
      au.mesh.rotation.y += dt * 5.5;
      const pulse = 1.0 + Math.sin(t * 14) * 0.12;
      au.mesh.scale.set(pulse, 1.0 + Math.cos(t * 10) * 0.1, pulse);
      au.mat.opacity = 0.26 + Math.sin(t * 12) * 0.10;
      if (f.model.mats) {
        const emPow = 0.32 + 0.16 * Math.sin(t * 9);
        f.model.mats.forEach(m => { if (m.emissive) m.emissive.set(au.col).multiplyScalar(emPow); });
      }
      if (Math.random() < dt * 22) {
        const a = rand(0, TAU), r = rand(0.3, 0.9);
        emit(
          f.pos.x + Math.cos(a) * r,
          f.pos.y + rand(0.1, 1.8),
          f.pos.z + Math.sin(a) * r,
          rand(-0.2, 0.2), rand(3, 6), rand(-0.2, 0.2),
          Math.random() < 0.4 ? '#ffffff' : au.col,
          rand(0.08, 0.18), 0.45, -0.05, 1
        );
      }
    }
  }

  // Texturas billboard y flipbooks estilo Roblox Battlegrounds (generadas una vez offline)
  const RBX_TEX = (() => {
    const mk = (w, h, drawFn, wrapS = false) => {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d');
      drawFn(g, w, h);
      const t = new THREE.CanvasTexture(c);
      t.wrapS = wrapS ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.generateMipmaps = true;
      t.anisotropy = 4;
      return t;
    };
    // Seed determinista para trazos orgánicos pintados consistentes
    let _s = 1337;
    const sr = () => { _s = (_s * 16807) % 2147483647; return (_s - 1) / 2147483646; };

    // 1. Trama pintada de slash estilo Genshin/Anime (caligrafía afilada + cola de viento y chispas)
    const drawSlashBrush = (g, w, h, inkMode) => {
      g.clearRect(0, 0, w, h);
      const grad = g.createLinearGradient(0, h, 0, 0);
      if (inkMode) {
        grad.addColorStop(0.0, 'rgba(255,255,255,0)');
        grad.addColorStop(0.24, 'rgba(255,255,255,0.20)');
        grad.addColorStop(0.72, 'rgba(255,255,255,0.88)');
        grad.addColorStop(0.92, 'rgba(255,255,255,0.95)');
        grad.addColorStop(1.0, 'rgba(255,255,255,0)');
      } else {
        grad.addColorStop(0.0, 'rgba(255,255,255,0)');
        grad.addColorStop(0.18, 'rgba(255,255,255,0.12)');
        grad.addColorStop(0.55, 'rgba(255,255,255,0.58)');
        grad.addColorStop(0.82, 'rgba(255,255,255,0.96)');
        grad.addColorStop(0.92, 'rgba(255,255,255,1.0)');
        grad.addColorStop(1.0, 'rgba(255,255,255,0)');
      }
      g.fillStyle = grad;
      g.fillRect(10, 0, w - 20, h);
      // Vetas pinceladas fluidas y filigranas de viento
      for (let i = 0; i < (inkMode ? 12 : 24); i++) {
        const y0 = h * (0.12 + sr() * 0.78), lw = (inkMode ? 3.8 : 1.4) + sr() * 4.8;
        const x0 = w * (0.02 + sr() * 0.14), x1 = w * (0.84 + sr() * 0.14);
        g.strokeStyle = `rgba(255,255,255,${inkMode ? (0.35 + sr() * 0.45) : (0.32 + sr() * 0.65)})`;
        g.lineWidth = lw; g.lineCap = 'round';
        g.beginPath();
        g.moveTo(x0, y0);
        g.bezierCurveTo(w * 0.34, y0 + (sr() - 0.5) * 34, w * 0.66, y0 + (sr() - 0.5) * 34, x1, y0 + (sr() - 0.5) * 18);
        g.stroke();
      }
      if (!inkMode) {
        // Destellitos finos y gotas estelares dentro de la estela
        for (let i = 0; i < 16; i++) {
          const sx = w * (0.12 + sr() * 0.76), sy = h * (0.20 + sr() * 0.64), rr = 2 + sr() * 5;
          g.fillStyle = 'rgba(255,255,255,0.92)';
          g.beginPath();
          g.moveTo(sx, sy - rr * 1.4); g.lineTo(sx + rr * .45, sy); g.lineTo(sx, sy + rr * 1.4); g.lineTo(sx - rr * .45, sy); g.closePath();
          g.fill();
        }
      }
      // Recorte suave parabólico en puntas u=0 y u=1
      g.globalCompositeOperation = 'destination-in';
      const fade = g.createLinearGradient(0, 0, w, 0);
      fade.addColorStop(0.0, 'rgba(255,255,255,0)');
      fade.addColorStop(0.12, 'rgba(255,255,255,0.96)');
      fade.addColorStop(0.88, 'rgba(255,255,255,0.96)');
      fade.addColorStop(1.0, 'rgba(255,255,255,0)');
      g.fillStyle = fade;
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'source-over';
    };
    const slashStrip = mk(512, 192, (g, w, h) => drawSlashBrush(g, w, h, false));
    const slashInkStrip = mk(512, 192, (g, w, h) => drawSlashBrush(g, w, h, true));

    // 2. Rayas sónicas de viento para cono Mach de estocadas (`pierce`)
    const pierceStrip = mk(256, 256, (g, w, h) => {
      const vg = g.createLinearGradient(0, 0, 0, h);
      vg.addColorStop(0.0, 'rgba(255,255,255,0)');
      vg.addColorStop(0.18, 'rgba(255,255,255,0.85)');
      vg.addColorStop(0.75, 'rgba(255,255,255,0.45)');
      vg.addColorStop(1.0, 'rgba(255,255,255,0)');
      g.fillStyle = vg; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 34; i++) {
        const x = sr() * w, ww = 2 + sr() * 7;
        const sg = g.createLinearGradient(0, 0, 0, h);
        sg.addColorStop(0, 'rgba(255,255,255,0)');
        sg.addColorStop(0.2 + sr() * 0.25, `rgba(255,255,255,${0.4 + sr() * 0.6})`);
        sg.addColorStop(0.95, 'rgba(255,255,255,0)');
        g.fillStyle = sg; g.fillRect(x, 0, ww, h);
      }
    }, true);

    // 3. Flipbook de Impacto Nova / Starburst (4 frames estilo Roblox Billboard)
    const impactFlip = [0, 1, 2, 3].map(fr => mk(256, 256, (g, w, h) => {
      const cx = w / 2, cy = h / 2;
      const coreR = fr === 0 ? 52 : fr === 1 ? 42 : fr === 2 ? 24 : 12;
      const cg = g.createRadialGradient(cx, cy, 2, cx, cy, coreR * 2.2);
      cg.addColorStop(0.0, `rgba(255,255,255,${fr < 2 ? 1.0 : 0.65})`);
      cg.addColorStop(0.35, `rgba(255,255,255,${fr === 0 ? 0.85 : fr === 1 ? 0.65 : 0.22})`);
      cg.addColorStop(1.0, 'rgba(255,255,255,0)');
      g.fillStyle = cg; g.beginPath(); g.arc(cx, cy, coreR * 2.2, 0, TAU); g.fill();
      // Picos irregulares estilo anime
      const spikes = fr === 0 ? 10 : fr === 1 ? 14 : fr === 2 ? 12 : 8;
      for (let i = 0; i < spikes; i++) {
        const a = (i / spikes) * TAU + sr() * 0.25;
        const rIn = fr < 2 ? 8 : fr === 2 ? 34 : 52;
        const rOut = (fr === 0 ? 92 : fr === 1 ? 118 : fr === 2 ? 120 : 114) * (0.68 + sr() * 0.34);
        const aw = (0.04 + sr() * 0.08) * (fr < 2 ? 1.2 : 0.75);
        g.fillStyle = `rgba(255,255,255,${fr === 3 ? 0.45 : 0.92})`;
        g.beginPath();
        g.moveTo(cx + Math.cos(a - aw) * rIn, cy + Math.sin(a - aw) * rIn);
        g.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
        g.lineTo(cx + Math.cos(a + aw) * rIn, cy + Math.sin(a + aw) * rIn);
        g.closePath(); g.fill();
      }
      // Halo roto expansivo en frames 1-3
      if (fr >= 1) {
        const rr = fr === 1 ? 66 : fr === 2 ? 92 : 108;
        for (let i = 0; i < 6; i++) {
          const a0 = i * (TAU / 6) + sr() * 0.35, a1 = a0 + 0.45 + sr() * 0.35;
          g.strokeStyle = `rgba(255,255,255,${fr === 1 ? 0.9 : fr === 2 ? 0.65 : 0.32})`;
          g.lineWidth = fr === 1 ? 9 : fr === 2 ? 6 : 3;
          g.lineCap = 'round';
          g.beginPath(); g.arc(cx, cy, rr, a0, a1); g.stroke();
        }
      }
    }));

    // 4. Flipbook de Anillo Sónico / Shockwave pintado (4 frames)
    const ringFlip = [0, 1, 2, 3].map(fr => mk(256, 256, (g, w, h) => {
      const cx = w / 2, cy = h / 2, rad = 46 + fr * 20;
      for (let i = 0; i < 10; i++) {
        const a0 = (i / 10) * TAU + sr() * 0.18, lenA = 0.28 + sr() * 0.34;
        const lw = (fr === 0 ? 18 : fr === 1 ? 13 : fr === 2 ? 8 : 4) * (0.65 + sr() * 0.6);
        const al = (fr === 0 ? 0.95 : fr === 1 ? 0.85 : fr === 2 ? 0.62 : 0.36) * (0.7 + sr() * 0.3);
        g.strokeStyle = `rgba(255,255,255,${al})`;
        g.lineWidth = lw; g.lineCap = 'round';
        g.beginPath(); g.arc(cx, cy, rad + (sr() - 0.5) * 6, a0, a0 + lenA); g.stroke();
      }
    }));

    // 5. Flipbook de Nube / Humo Cel-Shaded estilo Roblox (4 frames)
    const smokeFlip = [0, 1, 2, 3].map(fr => mk(256, 256, (g, w, h) => {
      const cx = w / 2, cy = h / 2, puffs = fr < 2 ? 7 : 5;
      const spread = fr * 14 + 18, baseR = fr === 0 ? 44 : fr === 1 ? 38 : fr === 2 ? 28 : 19;
      for (let i = 0; i < puffs; i++) {
        const a = (i / puffs) * TAU + fr * 0.4 + sr() * 0.4;
        const px = cx + Math.cos(a) * spread * (0.5 + sr() * 0.55);
        const py = cy + Math.sin(a) * spread * (0.5 + sr() * 0.55);
        const r = baseR * (0.72 + sr() * 0.48);
        const gr = g.createRadialGradient(px - r * 0.25, py - r * 0.28, r * 0.15, px, py, r);
        const alpha = fr === 0 ? 0.92 : fr === 1 ? 0.82 : fr === 2 ? 0.58 : 0.32;
        gr.addColorStop(0.0, `rgba(255,255,255,${alpha})`);
        gr.addColorStop(0.68, `rgba(232,240,248,${alpha * 0.85})`);
        gr.addColorStop(0.90, `rgba(170,185,205,${alpha * 0.55})`);
        gr.addColorStop(1.0, 'rgba(170,185,205,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(px, py, r, 0, TAU); g.fill();
      }
    }));

    // 6. Chispa direccional elongada + destello de corte cruzado
    const spark = mk(128, 256, (g, w, h) => {
      const cx = w / 2;
      const og = g.createRadialGradient(cx, h * 0.55, 2, cx, h * 0.5, w * 0.48);
      og.addColorStop(0, 'rgba(255,255,255,0.95)');
      og.addColorStop(0.45, 'rgba(255,255,255,0.45)');
      og.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = og;
      g.save(); g.translate(cx, h * 0.5); g.scale(0.6, 2.2); g.beginPath(); g.arc(0, 0, 56, 0, TAU); g.fill(); g.restore();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.moveTo(cx, 12); g.quadraticCurveTo(cx + 18, h * 0.5, cx, h - 18); g.quadraticCurveTo(cx - 18, h * 0.5, cx, 12); g.fill();
    });
    const crossSlit = mk(256, 128, (g, w, h) => {
      const cy = h / 2;
      const cg = g.createRadialGradient(w / 2, cy, 4, w / 2, cy, h * 0.48);
      cg.addColorStop(0, 'rgba(255,255,255,1)');
      cg.addColorStop(0.35, 'rgba(255,255,255,0.6)');
      cg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = cg; g.beginPath(); g.arc(w / 2, cy, h * 0.48, 0, TAU); g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.moveTo(4, cy); g.quadraticCurveTo(w / 2, cy - 20, w - 4, cy); g.quadraticCurveTo(w / 2, cy + 20, 4, cy); g.fill();
    });

    // 7. Destello estelar de 4 puntas estilo Genshin (`✦`) + Sello celestial de impacto
    const star4 = mk(128, 128, (g, w, h) => {
      const cx = w / 2, cy = h / 2;
      const glow = g.createRadialGradient(cx, cy, 2, cx, cy, 44);
      glow.addColorStop(0, 'rgba(255,255,255,1)');
      glow.addColorStop(0.28, 'rgba(255,255,255,0.58)');
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = glow; g.beginPath(); g.arc(cx, cy, 44, 0, TAU); g.fill();
      g.fillStyle = '#ffffff';
      const arm = (rx, ry) => {
        g.beginPath();
        g.moveTo(cx, cy - ry);
        g.quadraticCurveTo(cx + rx * 0.28, cy - ry * 0.22, cx + rx, cy);
        g.quadraticCurveTo(cx + rx * 0.28, cy + ry * 0.22, cx, cy + ry);
        g.quadraticCurveTo(cx - rx * 0.28, cy + ry * 0.22, cx - rx, cy);
        g.quadraticCurveTo(cx - rx * 0.28, cy - ry * 0.22, cx, cy - ry);
        g.closePath(); g.fill();
      };
      arm(58, 10); arm(10, 58);
      arm(24, 24);
    });
    const celestialSeal = mk(256, 256, (g, w, h) => {
      const cx = w / 2, cy = h / 2;
      g.strokeStyle = 'rgba(255,255,255,0.88)'; g.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const a0 = i * (TAU / 4) + 0.14, a1 = (i + 1) * (TAU / 4) - 0.14;
        g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, 104, a0, a1); g.stroke();
        g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 88, a0 + 0.08, a1 - 0.08); g.stroke();
      }
      g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 2;
      g.beginPath(); g.arc(cx, cy, 64, 0, TAU); g.stroke();
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 4; i++) {
        const a = i * (TAU / 4);
        const sx = cx + Math.cos(a) * 104, sy = cy + Math.sin(a) * 104;
        g.save(); g.translate(sx, sy); g.rotate(a);
        g.beginPath(); g.moveTo(0, -14); g.lineTo(5, 0); g.lineTo(0, 14); g.lineTo(-5, 0); g.closePath(); g.fill();
        g.restore();
      }
    });

    return { slashStrip, slashInkStrip, pierceStrip, impactFlip, ringFlip, smokeFlip, spark, crossSlit, star4, celestialSeal };
  })();

  // Texturas pintadas exclusivas para Habilidad 2 (sin reciclar trazos de M1 o Habilidad 1)
  const HAB2_TEX = (() => {
    const mk = (w, h, drawFn, wrapS = false) => {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d');
      drawFn(g, w, h);
      const t = new THREE.CanvasTexture(c);
      t.wrapS = wrapS ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.generateMipmaps = true;
      t.anisotropy = 4;
      return t;
    };
    let s2 = 4242;
    const rng = () => { s2 = (s2 * 16807) % 2147483647; return (s2 - 1) / 2147483646; };

    // 1. Filo gemelo plumado con diente de sierra anime (cinturón de viento dual)
    const drawSpiralRibbon = (g, w, h, ink) => {
      g.clearRect(0, 0, w, h);
      for (const band of [{ y: h * .28, r: h * .14, a: 1.0 }, { y: h * .74, r: h * .10, a: .72 }]) {
        const grd = g.createLinearGradient(0, band.y - band.r, 0, band.y + band.r);
        grd.addColorStop(0, 'rgba(255,255,255,0)');
        grd.addColorStop(0.5, `rgba(255,255,255,${ink ? .92 * band.a : band.a})`);
        grd.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = grd;
        g.beginPath();
        g.moveTo(0, band.y);
        for (let i = 0; i <= 24; i++) {
          const x = (i / 24) * w;
          const jag = (i % 2 ? 1.15 : .78) * band.r;
          g.lineTo(x, band.y - jag);
        }
        for (let i = 24; i >= 0; i--) {
          const x = (i / 24) * w;
          const jag = (i % 2 ? .72 : 1.05) * band.r;
          g.lineTo(x, band.y + jag);
        }
        g.closePath();
        g.fill();
      }
      for (let i = 0; i < (ink ? 10 : 22); i++) {
        const y0 = h * (.14 + rng() * .74), x0 = w * rng() * .7;
        g.strokeStyle = `rgba(255,255,255,${ink ? .45 : (.4 + rng() * .55)})`;
        g.lineWidth = (ink ? 3.5 : 1.6) + rng() * 3.0;
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + w * (.12 + rng() * .25), y0 + rand(-4, 4)); g.stroke();
      }
      const edge = g.createLinearGradient(0, 0, w, 0);
      edge.addColorStop(0, 'rgba(0,0,0,1)'); edge.addColorStop(0.10, 'rgba(255,255,255,1)');
      edge.addColorStop(0.88, 'rgba(255,255,255,1)'); edge.addColorStop(1, 'rgba(0,0,0,1)');
      g.globalCompositeOperation = 'destination-in';
      g.fillStyle = edge; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'source-over';
    };
    const spiralBlade = mk(512, 128, (g, w, h) => drawSpiralRibbon(g, w, h, false), true);
    const spiralInk = mk(512, 128, (g, w, h) => drawSpiralRibbon(g, w, h, true), true);

    // 2. Aro sónico dentado de impacto Mach (distinto de ringFlip)
    const sonicRing = mk(256, 256, (g, w, h) => {
      const cx = w / 2, cy = h / 2;
      g.clearRect(0, 0, w, h);
      const gr = g.createRadialGradient(cx, cy, 48, cx, cy, 122);
      gr.addColorStop(0.0, 'rgba(255,255,255,0)');
      gr.addColorStop(0.45, 'rgba(255,255,255,0.25)');
      gr.addColorStop(0.68, 'rgba(255,255,255,0.95)');
      gr.addColorStop(0.84, 'rgba(255,255,255,0.85)');
      gr.addColorStop(1.0, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.beginPath();
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * TAU;
        const rr = i % 2 ? 122 : 98;
        if (i === 0) g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        else g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      }
      g.closePath(); g.fill();
      g.strokeStyle = '#ffffff'; g.lineWidth = 4;
      g.beginPath(); g.arc(cx, cy, 86, 0, TAU); g.stroke();
    });

    // 3. Prisma de 6 puntas para impacto de Habilidad 2
    const prismFlare = mk(256, 256, (g, w, h) => {
      const cx = w / 2, cy = h / 2;
      g.clearRect(0, 0, w, h);
      for (let p = 0; p < 6; p++) {
        const a = (p / 6) * TAU + Math.PI / 6;
        g.save(); g.translate(cx, cy); g.rotate(a);
        const lg = g.createLinearGradient(0, -118, 0, 118);
        lg.addColorStop(0, 'rgba(255,255,255,0)');
        lg.addColorStop(0.5, p % 2 ? 'rgba(255,255,255,0.82)' : 'rgba(255,255,255,1)');
        lg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = lg;
        g.beginPath();
        g.moveTo(0, -118); g.lineTo(10, -12); g.lineTo(0, 118); g.lineTo(-10, -12);
        g.closePath(); g.fill();
        g.restore();
      }
      const cg = g.createRadialGradient(cx, cy, 2, cx, cy, 46);
      cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.5, 'rgba(255,255,255,0.65)'); cg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = cg; g.beginPath(); g.arc(cx, cy, 46, 0, TAU); g.fill();
    });

    // 4. Runa cúbica de presilla / arrastre (cuadrados girados entrelazados)
    const dragRune = mk(256, 256, (g, w, h) => {
      const cx = w / 2, cy = h / 2;
      g.clearRect(0, 0, w, h);
      g.strokeStyle = '#ffffff';
      for (let r = 0; r < 2; r++) {
        g.save(); g.translate(cx, cy); g.rotate(r * Math.PI / 4);
        g.lineWidth = r === 0 ? 5 : 3;
        const s = r === 0 ? 152 : 134;
        g.strokeRect(-s / 2, -s / 2, s, s);
        g.restore();
      }
      g.lineWidth = 3;
      g.beginPath(); g.arc(cx, cy, 108, 0, TAU); g.stroke();
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 4; i++) {
        const a = i * (TAU / 4);
        g.beginPath(); g.arc(cx + Math.cos(a) * 108, cy + Math.sin(a) * 108, 7, 0, TAU); g.fill();
      }
    });

    // 5. Nubes densas de humo con borde cel-shaded para arrastre por tierra
    const gustSmoke = [0, 1, 2, 3].map(fr => mk(256, 256, (g, w, h) => {
      const cx = w / 2, cy = h / 2;
      g.clearRect(0, 0, w, h);
      const lobes = 7;
      for (let i = 0; i < lobes; i++) {
        const a = (i / lobes) * TAU + fr * .85;
        const rr = 34 + (i % 3) * 12;
        const bx = cx + Math.cos(a) * (24 + (i % 2) * 16);
        const by = cy + Math.sin(a) * (22 + (i % 2) * 14);
        const gr = g.createRadialGradient(bx - 6, by - 8, 4, bx, by, rr + 14);
        gr.addColorStop(0, 'rgba(255,255,255,0.98)');
        gr.addColorStop(0.65, 'rgba(235,240,248,0.88)');
        gr.addColorStop(1, 'rgba(180,190,205,0)');
        g.fillStyle = gr;
        g.beginPath(); g.arc(bx, by, rr + 14, 0, TAU); g.fill();
      }
      const core = g.createRadialGradient(cx, cy - 10, 8, cx, cy, 64);
      core.addColorStop(0, '#ffffff'); core.addColorStop(0.75, 'rgba(245,248,252,0.85)'); core.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = core; g.beginPath(); g.arc(cx, cy, 64, 0, TAU); g.fill();
    }));

    return { spiralBlade, spiralInk, sonicRing, prismFlare, dragRune, gustSmoke };
  })();

  // Texturas pintadas exclusivas para Habilidad 3 (Danza del Ciclón)
  const HAB3_TEX = (() => {
    const mk = (w, h, drawFn, wrapS = false) => {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d');
      drawFn(g, w, h);
      const t = new THREE.CanvasTexture(c);
      t.wrapS = wrapS ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.generateMipmaps = true;
      t.anisotropy = 4;
      return t;
    };
    const drawCycloneArc = (g, w, h, ink) => {
      g.clearRect(0, 0, w, h);
      for (const b of [{ y: h * .50, r: h * .38, a: 1.0 }, { y: h * .22, r: h * .14, a: .72 }]) {
        const gr = g.createLinearGradient(0, b.y - b.r, 0, b.y + b.r);
        gr.addColorStop(0, 'rgba(255,255,255,0)');
        gr.addColorStop(0.55, `rgba(255,255,255,${ink ? .90 * b.a : b.a})`);
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr;
        g.fillRect(0, b.y - b.r, w, b.r * 2);
      }
      g.strokeStyle = `rgba(255,255,255,${ink ? .55 : .88})`;
      for (let i = 0; i < (ink ? 8 : 16); i++) {
        const y = h * (.15 + (i / 16) * .72);
        g.lineWidth = ink ? 3.6 : 1.8;
        g.beginPath(); g.moveTo(w * .05, y);
        g.bezierCurveTo(w * .35, y - 10, w * .65, y + 10, w * .95, y);
        g.stroke();
      }
      const mask = g.createLinearGradient(0, 0, w, 0);
      mask.addColorStop(0, 'rgba(0,0,0,1)'); mask.addColorStop(0.12, 'rgba(255,255,255,1)');
      mask.addColorStop(0.86, 'rgba(255,255,255,1)'); mask.addColorStop(1, 'rgba(0,0,0,1)');
      g.globalCompositeOperation = 'destination-in';
      g.fillStyle = mask; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'source-over';
    };
    const cycloneStrip = mk(512, 128, (g, w, h) => drawCycloneArc(g, w, h, false), true);
    const cycloneInk = mk(512, 128, (g, w, h) => drawCycloneArc(g, w, h, true), true);

    const vortexSeal = mk(256, 256, (g, w, h) => {
      const cx = w / 2, cy = h / 2;
      g.clearRect(0, 0, w, h);
      g.strokeStyle = '#ffffff';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        g.lineWidth = i % 2 ? 2.5 : 4.5;
        g.beginPath();
        g.arc(cx, cy, 74 + (i % 2) * 28, a, a + .55);
        g.stroke();
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * 52, cy + Math.sin(a) * 52);
        g.quadraticCurveTo(cx + Math.cos(a + .35) * 90, cy + Math.sin(a + .35) * 90, cx + Math.cos(a + .65) * 116, cy + Math.sin(a + .65) * 116);
        g.stroke();
      }
      g.lineWidth = 3;
      g.beginPath(); g.arc(cx, cy, 48, 0, TAU); g.stroke();
    });

    const poleShockRing = mk(256, 256, (g, w, h) => {
      const cx = w / 2, cy = h / 2;
      g.clearRect(0, 0, w, h);
      const rg = g.createRadialGradient(cx, cy, 46, cx, cy, 118);
      rg.addColorStop(0.0, 'rgba(255,255,255,0)');
      rg.addColorStop(0.55, 'rgba(255,255,255,0.92)');
      rg.addColorStop(0.80, 'rgba(255,255,255,0.45)');
      rg.addColorStop(1.0, 'rgba(255,255,255,0)');
      g.fillStyle = rg;
      g.beginPath(); g.arc(cx, cy, 120, 0, TAU); g.fill();
      g.strokeStyle = '#ffffff';
      g.lineWidth = 4;
      g.beginPath(); g.arc(cx, cy, 88, 0, TAU); g.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        g.lineWidth = i % 2 ? 2 : 3.5;
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * 66, cy + Math.sin(a) * 66);
        g.lineTo(cx + Math.cos(a) * 116, cy + Math.sin(a) * 116);
        g.stroke();
      }
    });

    return { cycloneStrip, cycloneInk, vortexSeal, poleShockRing };
  })();

  // --- Texturas exclusivas para Habilidad 4 (Lanza Meteórica desde el Cielo) ---
  const HAB4_TEX = (() => {
    const mk = (w, h, drawFn) => {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d');
      drawFn(g, w, h);
      const t = new THREE.CanvasTexture(c);
      t.wrapS = THREE.ClampToEdgeWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.generateMipmaps = true;
      t.anisotropy = 4;
      return t;
    };

    // 1. Sello solar-meteórico dracónico de 8 puntas con retícula interna
    const meteorRune = mk(256, 256, (g, w, h) => {
      const cx = w / 2, cy = h / 2;
      g.clearRect(0, 0, w, h);
      const cg = g.createRadialGradient(cx, cy, 4, cx, cy, 118);
      cg.addColorStop(0.0, 'rgba(255,255,255,0.92)');
      cg.addColorStop(0.24, 'rgba(255,255,255,0.22)');
      cg.addColorStop(0.62, 'rgba(255,255,255,0.0)');
      cg.addColorStop(0.76, 'rgba(255,255,255,0.88)');
      cg.addColorStop(0.90, 'rgba(255,255,255,0.35)');
      cg.addColorStop(1.0, 'rgba(255,255,255,0)');
      g.fillStyle = cg;
      g.beginPath(); g.arc(cx, cy, 120, 0, TAU); g.fill();
      g.strokeStyle = '#ffffff';
      g.lineWidth = 4;
      g.beginPath(); g.arc(cx, cy, 94, 0, TAU); g.stroke();
      g.lineWidth = 2.5;
      g.beginPath(); g.arc(cx, cy, 52, 0, TAU); g.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        g.save(); g.translate(cx, cy); g.rotate(a);
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.moveTo(0, -120); g.lineTo(8, -74); g.lineTo(0, -56); g.lineTo(-8, -74);
        g.closePath(); g.fill();
        g.restore();
      }
    });

    // 2. Pluma cometa meteórica para estela de la lanza lanzada
    const meteorStreak = mk(256, 128, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const lg = g.createLinearGradient(0, h / 2, w, h / 2);
      lg.addColorStop(0.0, 'rgba(255,255,255,0)');
      lg.addColorStop(0.35, 'rgba(255,255,255,0.52)');
      lg.addColorStop(0.78, 'rgba(255,255,255,0.98)');
      lg.addColorStop(1.0, 'rgba(255,255,255,0)');
      g.fillStyle = lg;
      g.beginPath();
      g.moveTo(8, h * 0.5);
      for (let i = 1; i <= 14; i++) {
        const x = (i / 14) * w * 0.92;
        const spread = (i / 14) * h * 0.42 * (i % 2 ? 1.0 : 0.62);
        g.lineTo(x, h * 0.5 - spread);
      }
      g.lineTo(w, h * 0.5);
      for (let i = 14; i >= 1; i--) {
        const x = (i / 14) * w * 0.92;
        const spread = (i / 14) * h * 0.42 * (i % 2 ? 0.62 : 1.0);
        g.lineTo(x, h * 0.5 + spread);
      }
      g.closePath(); g.fill();
    });

    // 3. Corona dentada de onda de choque meteórica
    const meteorBlastRing = mk(256, 256, (g, w, h) => {
      const cx = w / 2, cy = h / 2;
      g.clearRect(0, 0, w, h);
      const rg = g.createRadialGradient(cx, cy, 38, cx, cy, 124);
      rg.addColorStop(0.0, 'rgba(255,255,255,0)');
      rg.addColorStop(0.46, 'rgba(255,255,255,0.35)');
      rg.addColorStop(0.68, 'rgba(255,255,255,0.96)');
      rg.addColorStop(0.86, 'rgba(255,255,255,0.58)');
      rg.addColorStop(1.0, 'rgba(255,255,255,0)');
      g.fillStyle = rg;
      g.beginPath();
      for (let i = 0; i <= 36; i++) {
        const a = (i / 36) * TAU;
        const rr = i % 2 ? 124 : 92;
        if (i === 0) g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        else g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      }
      g.closePath(); g.fill();
    });

    return { meteorRune, meteorStreak, meteorBlastRing };
  })();

  // 3. Sistema de Polvo y Humo Billboard estilo Roblox (cel-shaded puffs + micro chispas)
  function animeDustRing(p, count = 10, maxR = 2.2, col = '#e8eff7') {
    if (!dep.getGFX_CFG().dust) return;
    const gy = dep.groundAt(p.x, p.z, p.y + 0.2);
    const pal = animePalette(col);
    const nPuff = Math.max(3, Math.min(10, Math.round(count * 0.72)));
    for (let i = 0; i < nPuff; i++) {
      const a = (i / nPuff) * TAU + rand(-0.28, 0.28);
      const spd = rand(maxR * 1.1, maxR * 2.3), sz0 = rand(0.45, 0.85), d = rand(0.30, 0.52);
      const mat = rbxSpriteMat(RBX_TEX.smokeFlip[0], pal.bright, 0.82, false);
      mat.rotation = rand(0, TAU);
      const sp = new THREE.Sprite(mat);
      const ox = p.x + Math.cos(a) * 0.35, oy = gy + rand(0.18, 0.38), oz = p.z + Math.sin(a) * 0.35;
      sp.position.set(ox, oy, oz); sp.scale.set(sz0, sz0, 1);
      const vx = Math.cos(a) * spd, vy = rand(0.35, 1.35), vz = Math.sin(a) * spd, rSp = rand(-3.5, 3.5);
      addFx(sp, d, (obj, k) => {
        const e = easeOut(k);
        obj.position.set(ox + vx * d * e * 0.55, oy + vy * d * e * 0.5, oz + vz * d * e * 0.55);
        const sc = sz0 * (0.85 + e * 1.45);
        obj.scale.set(sc, sc, 1);
        mat.map = RBX_TEX.smokeFlip[Math.min(3, Math.floor(k * 4))];
        mat.rotation += rSp * 0.016;
        mat.opacity = 0.82 * (1 - k * k);
      }, () => freeRbxSpriteMat(mat, false));
    }
  }
  function animeDashSmoke(f) {
    if (!dep.getGFX_CFG().dust || !f || !f.pos) return;
    const fx = Math.sin(f.yaw), fz = Math.cos(f.yaw);
    const gy = dep.groundAt(f.pos.x, f.pos.z, f.pos.y + 0.2);
    for (let i = 0; i < 3; i++) {
      const mat = rbxSpriteMat(RBX_TEX.smokeFlip[0], '#edf3fa', 0.78, false);
      mat.rotation = rand(0, TAU);
      const sp = new THREE.Sprite(mat);
      const ox = f.pos.x - fx * rand(0.3, 0.8) + rand(-0.25, 0.25);
      const oy = gy + rand(0.2, 0.42);
      const oz = f.pos.z - fz * rand(0.3, 0.8) + rand(-0.25, 0.25);
      const vx = -fx * rand(2.2, 4.5), vy = rand(0.4, 1.2), vz = -fz * rand(2.2, 4.5), sz0 = rand(0.48, 0.82);
      sp.position.set(ox, oy, oz); sp.scale.set(sz0, sz0, 1);
      addFx(sp, rand(0.28, 0.44), (obj, k) => {
        const e = easeOut(k);
        obj.position.set(ox + vx * e * 0.35, oy + vy * e * 0.35, oz + vz * e * 0.35);
        const sc = sz0 * (0.9 + e * 1.35);
        obj.scale.set(sc, sc, 1);
        mat.map = RBX_TEX.smokeFlip[Math.min(3, Math.floor(k * 4))];
        mat.opacity = 0.78 * (1 - k * k);
      }, () => freeRbxSpriteMat(mat, false));
    }
  }

  // ====================================================================
  // 4. VFX ANIME ESTILO ROBLOX BATTLEGROUNDS (TSB / JJS)
  // ====================================================================
  // Cortes con textura pincelada + UV, billboards flipbook de impacto/ondas
  // y chispas orientadas por velocidad (`VelocityParallel`) hacia cámara.
  const CRESCENT_GEO_CACHE = new Map();
  function getCrescentGeo(inR, outR, segs, start, len, taper = 1.35) {
    const q = v => Math.round(v * 100);
    const key = `${q(inR)}:${q(outR)}:${segs}:${q(start)}:${q(len)}:${q(taper)}`;
    let g = CRESCENT_GEO_CACHE.get(key);
    if (g) return g;
    if (CRESCENT_GEO_CACHE.size >= 80) CRESCENT_GEO_CACHE.clear();
    const pos = [], uvs = [], idx = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs, a = start + u * len;
      const wFactor = Math.pow(Math.sin(Math.PI * u), taper);
      const rOut = outR;
      const rIn = outR - (outR - inR) * wFactor;
      const ca = Math.cos(a), sa = Math.sin(a);
      pos.push(ca * rIn, 0, sa * rIn, ca * rOut, 0, sa * rOut);
      uvs.push(u, 0, u, 1);
      if (i < segs) {
        const b = i * 2;
        idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    markShared(g);
    CRESCENT_GEO_CACHE.set(key, g);
    return g;
  }

  // Aguja diamante alargada en +Z (usada en algunos cortes 3D fijos)
  const NEEDLE_GEO = markShared((() => {
    const g = new THREE.OctahedronGeometry(1, 0);
    g.scale(0.065, 0.065, 0.5);
    return g;
  })());
  // Cono hueco Mach orientado en +Z (base en z=0, punta abierta hacia z=1)
  const MACH_CONE_GEO = markShared((() => {
    const g = new THREE.CylinderGeometry(0.05, 0.92, 1, 20, 1, true);
    g.rotateX(Math.PI / 2);
    g.translate(0, 0, 0.5);
    return g;
  })());
  // Espiga afilada de impacto/estocada en +Z
  const SPIKE_Z_GEO = markShared((() => {
    const g = new THREE.ConeGeometry(0.22, 1, 6);
    g.rotateX(Math.PI / 2);
    g.translate(0, 0, 0.5);
    return g;
  })());
  // Cúpula hemisférica para ondas expansivas de impacto en suelo
  const DOME_GEO = markShared(new THREE.SphereGeometry(1, 20, 10, 0, TAU, 0, Math.PI * 0.5));
  // Fragmento angular de roca/cristal (más anime que un cubo)
  const SHARD_GEO = markShared(new THREE.OctahedronGeometry(0.5, 0));

  const _aDir = new V3(), _aLook = new V3(), _aRight = new V3(), _aUp = new V3(0, 1, 0);
  const _bCam = new V3(), _bRight = new V3(), _bDir = new V3(), _bMat4 = new THREE.Matrix4();
  const ROCK_MAT_POOL = [];
  const makeRockMat = () => new THREE.MeshLambertMaterial({ color: 0x2a313d, transparent: true, opacity: 1 });
  function rockMat(col = '#2a313d', op = 1) { return acquireMat(ROCK_MAT_POOL, makeRockMat, col, op); }
  function freeRockMat(m) { releaseMat(ROCK_MAT_POOL, m, 64); }

  function animePalette(col) {
    const base = new THREE.Color(col || '#38d4ff');
    const deep = base.clone().offsetHSL(0.068, 0.24, -0.18);   // -> azul índigo / cobalto profundo estilo Genshin
    const accent = base.clone().offsetHSL(-0.085, 0.25, 0.22); // -> aguamarina luminoso / celeste prismático
    const ink = base.clone().multiplyScalar(0.11);
    const bright = base.clone().lerp(new THREE.Color('#ffffff'), 0.72);
    const gold = new THREE.Color('#fff1bd');                   // -> brillo estelar cálido tipo Genshin Impact
    return { base: '#' + base.getHexString(), deep: '#' + deep.getHexString(), accent: '#' + accent.getHexString(), ink: '#' + ink.getHexString(), bright: '#' + bright.getHexString(), gold: '#' + gold.getHexString() };
  }

  // Estrellas estelares de 4 puntas estilo Genshin (`✦`) que titilan y flotan tras cada corte/estocada
  function animeSparkles(p, col, o = {}) {
    const PERF_FX = dep.getPerfFx();
    const count = Math.max(2, Math.round((o.n || 6) * (PERF_FX < 1 ? PERF_FX * 1.25 : 1)));
    const pal = animePalette(col);
    const speed = o.speed || 5.2, spread = o.spread != null ? o.spread : 1.35, durBase = o.dur || .42;
    const baseSize = o.size || .46, sc = o.sc || scene;
    const baseDir = o.dir ? _aDir.copy(o.dir).normalize() : null;
    for (let i = 0; i < count; i++) {
      const tint = i % 4 === 0 ? pal.gold : i % 4 === 1 ? '#ffffff' : i % 4 === 2 ? pal.accent : pal.bright;
      const mat = rbxSpriteMat(RBX_TEX.star4, tint, .96, true);
      mat.rotation = rand(-.22, .22);
      const sp = new THREE.Sprite(mat);
      const ox = p.x + rand(-spread * .45, spread * .45), oy = p.y + rand(-.22, .45), oz = p.z + rand(-spread * .45, spread * .45);
      sp.position.set(ox, oy, oz);
      const dx = (baseDir ? baseDir.x * .9 : 0) + rand(-1.0, 1.0);
      const dy = (baseDir ? baseDir.y * .9 : 0.45) + rand(.1, 1.15);
      const dz = (baseDir ? baseDir.z * .9 : 0) + rand(-1.0, 1.0);
      const dl = Math.hypot(dx, dy, dz) || 1;
      const spd = speed * rand(.45, 1.15), sz = baseSize * rand(.65, 1.45), d = durBase * rand(.75, 1.25);
      const rSp = rand(-2.2, 2.2), ph = rand(0, TAU);
      sp.scale.set(sz, sz, 1);
      addFx(sp, d, (obj, k) => {
        const e = easeOut(k);
        obj.position.set(ox + (dx / dl) * spd * d * e * .45, oy + (dy / dl) * spd * d * e * .45 + e * .22, oz + (dz / dl) * spd * d * e * .45);
        const pop = k < .18 ? (.35 + (k / .18) * .85) : (1.2 - ((k - .18) / .82) * .72);
        const tw = .72 + .28 * Math.sin(k * 18 + ph);
        obj.scale.set(sz * pop * tw, sz * pop * tw, 1);
        mat.rotation += rSp * .016;
        mat.opacity = Math.sin(Math.min(1, k) * Math.PI) * .96 * tw;
      }, () => freeRbxSpriteMat(mat, true), sc);
    }
  }

  // Sello sónico celestial giratorio (para remates, uppercut, downslam y golpes críticos)
  function animeSigilFlash(p, col, o = {}) {
    const pal = animePalette(col);
    const maxR = o.r || 2.1, dur = o.dur || .28, mode = o.mode || 'vert', yaw = o.yaw || 0, sc = o.sc || scene;
    const grp = new THREE.Group();
    grp.position.copy(p);
    if (mode === 'flat') { grp.rotation.x = -Math.PI / 2; grp.position.y += .06; }
    else if (mode === 'vert') grp.rotation.y = yaw;

    const mInk = texInkMat(RBX_TEX.celestialSeal, pal.ink, .52);
    const mSeal = texGlowMat(RBX_TEX.celestialSeal, pal.accent, .92);
    const mInner = texGlowMat(RBX_TEX.ringFlip[0], pal.gold, .90);
    const qInk = new THREE.Mesh(PLANE_UNIT_GEO, mInk);
    const qSeal = new THREE.Mesh(PLANE_UNIT_GEO, mSeal);
    const qIn = new THREE.Mesh(PLANE_UNIT_GEO, mInner);
    qInk.position.z = -.02; qIn.position.z = .02; qIn.scale.setScalar(.72);
    grp.add(qInk, qSeal, qIn);
    const spinDir = Math.random() < .5 ? 1 : -1;

    addFx(grp, dur, (g, k) => {
      if (mode === 'cam') g.lookAt(camera.position);
      const e = easeOut(k);
      const s = maxR * (.42 + e * .95);
      qSeal.scale.set(s * 2, s * 2, 1);
      qInk.scale.set(s * 2.08, s * 2.08, 1);
      const sIn = s * 1.48 * (.75 + e * .5);
      qIn.scale.set(sIn, sIn, 1);
      mInner.map = RBX_TEX.ringFlip[Math.min(3, Math.floor(k * 4))];
      qSeal.rotation.z = spinDir * e * 1.15;
      qInk.rotation.z = qSeal.rotation.z;
      mInk.opacity = .52 * (1 - Math.min(1, k * 1.2));
      mSeal.opacity = .92 * (1 - k * k);
      mInner.opacity = .90 * (1 - Math.min(1, k * 1.3));
    }, () => { freeTexInkMat(mInk); freeTexGlowMat(mSeal); freeTexGlowMat(mInner); }, sc);
  }

  function animeNeedles(p, col, o = {}) {
    const PERF_FX = dep.getPerfFx();
    const count = Math.max(2, Math.round((o.n || 10) * (PERF_FX < 1 ? PERF_FX * 1.3 : 1)));
    const pal = animePalette(col);
    const speed = o.speed || 13, len = o.len || 1.35, spread = o.spread != null ? o.spread : 1;
    const durBase = o.dur || .22, sc = o.sc || scene;
    const baseDir = o.dir ? _aDir.copy(o.dir).normalize() : null;
    for (let i = 0; i < count; i++) {
      const isWhite = i % 3 === 0;
      const c = isWhite ? '#ffffff' : (i % 3 === 1 ? pal.bright : pal.base);
      const mat = texGlowMat(RBX_TEX.spark, c, isWhite ? .98 : .88);
      const m = new THREE.Mesh(PLANE_UNIT_GEO, mat);
      const vx = (baseDir ? baseDir.x * 1.45 : 0) + rand(-spread, spread);
      const vy = (baseDir ? baseDir.y * 1.45 : 0.25) + rand(-spread * .65, spread * .85);
      const vz = (baseDir ? baseDir.z * 1.45 : 0) + rand(-spread, spread);
      const vl = Math.hypot(vx, vy, vz) || 1;
      const dx = vx / vl, dy = vy / vl, dz = vz / vl;
      const spd = speed * rand(.6, 1.3), L = len * rand(.75, 1.45), thick = (o.thick || .24) * rand(.75, 1.3);
      const ox = p.x + rand(-.16, .16), oy = p.y + rand(-.16, .16), oz = p.z + rand(-.16, .16);
      m.position.set(ox, oy, oz);
      const d = durBase * rand(.75, 1.2);
      addFx(m, d, (obj, k) => {
        const e = easeOut(k);
        const travel = spd * d * e * .58;
        obj.position.set(ox + dx * travel, oy + dy * travel, oz + dz * travel);
        // VelocityParallel Billboard estilo Roblox: siempre de cara a cámara alineado con su velocidad
        _bDir.set(dx, dy, dz);
        _bCam.copy(camera.position).sub(obj.position);
        _bRight.crossVectors(_bCam, _bDir);
        if (_bRight.lengthSq() < 1e-5) _bRight.set(1, 0, 0);
        _bRight.normalize();
        _bCam.crossVectors(_bDir, _bRight).normalize();
        _bMat4.makeBasis(_bRight, _bDir, _bCam);
        obj.quaternion.setFromRotationMatrix(_bMat4);
        const w = thick * (1 - k * .82);
        obj.scale.set(w, L * (.65 + e * .95) * (1 - k * .4), 1);
        mat.opacity = (isWhite ? .98 : .88) * (1 - k * k);
      }, () => freeTexGlowMat(mat), sc);
    }
  }

  function animeSlash(f, col, o = {}) {
    const r = o.r || 2.15, w = o.w || .56, len = o.len || 2.65, dir = o.dir || 1, dur = o.dur || .20;
    const pal = animePalette(col);
    const grp = new THREE.Group();
    grp.position.set(f.pos.x + (o.ox || 0), f.pos.y + (o.y != null ? o.y : 1.15), f.pos.z + (o.oz || 0));
    grp.rotation.y = o.yaw != null ? o.yaw : f.yaw;
    const tilt = new THREE.Group();
    tilt.rotation.z = o.tilt || 0;
    tilt.rotation.x = o.pitch || 0;
    grp.add(tilt);
    const sw = new THREE.Group();
    tilt.add(sw);

    const start = Math.PI / 2 - len / 2;
    const gInk = getCrescentGeo(Math.max(.14, r - w * 1.32), r * 1.09, 32, start - len * .02, len * 1.04, 1.30);
    const gOuter = getCrescentGeo(Math.max(.18, r - w * 1.24), r * 1.05, 32, start, len, 1.25);
    const gMain = getCrescentGeo(Math.max(.22, r - w * .76), r, 32, start + len * .02, len * .96, 1.38);
    const gAccent = getCrescentGeo(Math.max(.26, r - w * .44), r * .99, 30, start + len * .05, len * .90, 1.45);
    const gCore = getCrescentGeo(Math.max(.28, r - w * .20), r * 1.01, 32, start + len * .07, len * .86, 1.52);
    const gStreak = getCrescentGeo(r * 1.02, r * 1.18, 30, start + len * .08, len * .84, 1.62);

    const mInk = texInkMat(RBX_TEX.slashInkStrip, pal.ink, .74);
    const mOuter = texGlowMat(RBX_TEX.slashStrip, pal.deep, .86);
    const mMain = texGlowMat(RBX_TEX.slashStrip, pal.base, .98);
    const mAccent = texGlowMat(RBX_TEX.slashStrip, pal.accent, .90);
    const mCore = texGlowMat(RBX_TEX.slashStrip, '#ffffff', 1.0);
    const mStreak = texGlowMat(RBX_TEX.slashStrip, pal.gold, .86);

    const kInk = new THREE.Mesh(gInk, mInk); kInk.position.y = -.028;
    const kOuter = new THREE.Mesh(gOuter, mOuter); kOuter.position.y = -.014;
    const kMain = new THREE.Mesh(gMain, mMain);
    const kAccent = new THREE.Mesh(gAccent, mAccent); kAccent.position.y = .008;
    const kCore = new THREE.Mesh(gCore, mCore); kCore.position.y = .015;
    const kStreak = new THREE.Mesh(gStreak, mStreak); kStreak.position.y = .024;
    sw.add(kInk, kOuter, kMain, kAccent, kCore, kStreak);

    const tipSparks = [];
    const nMat = texGlowMat(RBX_TEX.spark, pal.bright, .96);
    const sMat = texGlowMat(RBX_TEX.star4, pal.gold, .96);
    for (let i = 0; i < 6; i++) {
      const isStar = i % 2 === 1;
      const nm = new THREE.Mesh(PLANE_UNIT_GEO, isStar ? sMat : nMat);
      const a = start + (0.14 + i * 0.14) * len;
      const rr = r * rand(.90, 1.12);
      nm.position.set(Math.cos(a) * rr, rand(-.08, .08), Math.sin(a) * rr);
      nm.rotation.set(Math.PI / 2, 0, a);
      nm.scale.set(isStar ? rand(.28, .44) : rand(.18, .32), isStar ? rand(.28, .44) : rand(.48, .92), 1);
      sw.add(nm);
      tipSparks.push(nm);
    }

    addFx(grp, dur, (g, k) => {
      const snap = 1 - Math.pow(1 - Math.min(1, k * 3.2), 3);
      sw.rotation.y = dir * (1 - snap) * -1.28 + (o.rot0 || 0);
      const s = k < .14 ? (.78 + (k / .14) * .28) : (1.06 + (k - .14) * .28);
      sw.scale.set(s, 1, s);
      mInk.opacity = .74 * (1 - Math.min(1, k * 1.12));
      mOuter.opacity = .86 * (1 - k * k);
      mMain.opacity = .98 * (1 - k * k);
      mAccent.opacity = .90 * (1 - k * k);
      mCore.opacity = 1.0 * (1 - Math.min(1, k * 1.22));
      mStreak.opacity = .86 * (1 - Math.min(1, k * 1.30));
      nMat.opacity = sMat.opacity = .96 * (1 - k);
      for (let i = 0; i < tipSparks.length; i++) tipSparks[i].scale.y *= (1 + k * .05);
    }, () => { freeTexInkMat(mInk); freeTexGlowMat(mOuter); freeTexGlowMat(mMain); freeTexGlowMat(mAccent); freeTexGlowMat(mCore); freeTexGlowMat(mStreak); freeTexGlowMat(nMat); freeTexGlowMat(sMat); }, o.sc || scene);
  }

  function animePierce(origin, dir, col, o = {}) {
    const pal = animePalette(col);
    const len = o.len || 3.4, rad = o.r || .72, dur = o.dur || .22, sc = o.sc || scene;
    const d = _aDir.copy(dir).normalize();
    const grp = new THREE.Group();
    grp.position.copy(origin);
    grp.lookAt(_aLook.copy(origin).add(d));

    const mInk = texInkMat(RBX_TEX.pierceStrip, pal.ink, .68);
    const mOuter = texGlowMat(RBX_TEX.pierceStrip, pal.deep, .78);
    const mMain = texGlowMat(RBX_TEX.pierceStrip, pal.base, .96);
    const mAccent = texGlowMat(RBX_TEX.pierceStrip, pal.accent, .86);
    const mCore = texGlowMat(RBX_TEX.pierceStrip, '#ffffff', 1.0);
    const mRing1 = texGlowMat(RBX_TEX.ringFlip[0], pal.bright, .96);
    const mRing2 = texGlowMat(RBX_TEX.ringFlip[0], pal.deep, .88);
    const mRing3 = texGlowMat(RBX_TEX.ringFlip[0], pal.gold, .95);

    const cInk = new THREE.Mesh(MACH_CONE_GEO, mInk);
    const cOut = new THREE.Mesh(MACH_CONE_GEO, mOuter);
    const cMain = new THREE.Mesh(MACH_CONE_GEO, mMain);
    const cAcc = new THREE.Mesh(MACH_CONE_GEO, mAccent);
    const core = new THREE.Mesh(SPIKE_Z_GEO, mCore);
    const r1 = new THREE.Mesh(PLANE_UNIT_GEO, mRing1);
    const r2 = new THREE.Mesh(PLANE_UNIT_GEO, mRing2);
    const r3 = new THREE.Mesh(PLANE_UNIT_GEO, mRing3);
    r1.position.z = len * .55;
    r2.position.z = len * .25;
    r3.position.z = len * .82;

    grp.add(cInk, cOut, cMain, cAcc, core, r1, r2, r3);

    addFx(grp, dur, (g, k) => {
      const e = easeOut(k);
      const snap = 1 - Math.pow(1 - Math.min(1, k * 3.5), 3);
      const L = len * (.48 + snap * .84);
      const R = rad * (.52 + e * .98);
      cInk.scale.set(R * 1.34, R * 1.34, L * .96);
      cOut.scale.set(R * 1.20, R * 1.20, L);
      cMain.scale.set(R * .84, R * .84, L * 1.10);
      cAcc.scale.set(R * .62, R * .62, L * 1.18);
      core.scale.set(rad * .52 * (1 - k * .65), rad * .52 * (1 - k * .65), L * 1.26);

      const rf = RBX_TEX.ringFlip[Math.min(3, Math.floor(k * 4))];
      mRing1.map = mRing2.map = mRing3.map = rf;
      const s1 = rad * (1.28 + e * 3.5), s2 = rad * (1.02 + e * 2.75), s3 = rad * (.88 + e * 2.3);
      r1.scale.set(s1, s1, 1); r1.position.z = L * (.78 - e * .48);
      r2.scale.set(s2, s2, 1); r2.position.z = L * (.42 - e * .34);
      r3.scale.set(s3, s3, 1); r3.position.z = L * (.92 - e * .22);

      mInk.opacity = .68 * (1 - Math.min(1, k * 1.22));
      mOuter.opacity = .78 * (1 - k * k);
      mMain.opacity = .96 * (1 - k * k);
      mAccent.opacity = .86 * (1 - Math.min(1, k * 1.15));
      mCore.opacity = 1.0 * (1 - Math.min(1, k * 1.3));
      mRing1.opacity = .96 * (1 - k);
      mRing2.opacity = .88 * (1 - k * k);
      mRing3.opacity = .95 * (1 - Math.min(1, k * 1.35));
    }, () => { freeTexInkMat(mInk); freeTexGlowMat(mOuter); freeTexGlowMat(mMain); freeTexGlowMat(mAccent); freeTexGlowMat(mCore); freeTexGlowMat(mRing1); freeTexGlowMat(mRing2); freeTexGlowMat(mRing3); }, sc);

    if (!o.noNeedles) {
      animeNeedles(origin.clone().addScaledVector(d, len * .45), col, { n: o.needles || 8, dir: d, speed: 15, len: 1.45, spread: .55, dur: dur * 1.05, sc });
    }
  }

  function animeHitFlare(p, dir, col, o = {}) {
    const pal = animePalette(col);
    const heavy = !!o.heavy, size = o.size || (heavy ? 2.65 : 1.7), dur = o.dur || (heavy ? .26 : .19), sc = o.sc || scene;
    if (sc === scene && heavy) hitLight(p, pal.bright, 4.0, 11.5, Math.min(.28, dur));

    // 1. Flipbook Billboard estilo Genshin/Roblox (tinta + starburst multi-tono + slit dorado + anillo + estrellas ✦)
    const mInkB = rbxSpriteMat(RBX_TEX.impactFlip[0], pal.ink, .66, false);
    const mBurst = rbxSpriteMat(RBX_TEX.impactFlip[0], pal.accent, .96, true);
    const mStar = rbxSpriteMat(RBX_TEX.star4, pal.gold, 1.0, true);
    const mCore = rbxSpriteMat(RBX_TEX.crossSlit, '#ffffff', 1.0, true);
    const mRing = rbxSpriteMat(RBX_TEX.ringFlip[0], pal.deep, .94, true);
    mInkB.rotation = mBurst.rotation = rand(0, TAU);
    mStar.rotation = rand(-.2, .2);
    mCore.rotation = rand(-.45, .45);
    mRing.rotation = rand(0, TAU);

    const grp = new THREE.Group();
    grp.position.copy(p);
    const sInk = new THREE.Sprite(mInkB);
    const sBurst = new THREE.Sprite(mBurst);
    const sStar = new THREE.Sprite(mStar);
    const sCore = new THREE.Sprite(mCore);
    const sRing = new THREE.Sprite(mRing);
    sInk.scale.set(size * 1.95, size * 1.95, 1);
    sBurst.scale.set(size * 1.80, size * 1.80, 1);
    sStar.scale.set(size * 1.65, size * 1.65, 1);
    sCore.scale.set(size * 2.25, size * 1.08, 1);
    sRing.scale.set(size * 1.45, size * 1.45, 1);
    grp.add(sInk, sBurst, sStar, sCore, sRing);

    let sCross2 = null, mCross2 = null;
    if (heavy || o.cross) {
      mCross2 = rbxSpriteMat(RBX_TEX.crossSlit, pal.accent, .95, true);
      mCross2.rotation = mCore.rotation + Math.PI * .5 + rand(-.22, .22);
      sCross2 = new THREE.Sprite(mCross2);
      sCross2.scale.set(size * 2.05, size * .95, 1);
      grp.add(sCross2);
    }

    addFx(grp, dur, (g, k) => {
      const fi = Math.min(3, Math.floor(k * 4));
      mInkB.map = mBurst.map = RBX_TEX.impactFlip[fi];
      mRing.map = RBX_TEX.ringFlip[fi];
      const pop = k < .14 ? (.55 + (k / .14) * .75) : (1.30 - ((k - .14) / .86) * .20);
      const bS = size * 1.80 * pop;
      sInk.scale.set(bS * 1.12, bS * 1.12, 1);
      sBurst.scale.set(bS, bS, 1);
      const stS = size * (1.75 - k * .65);
      sStar.scale.set(stS, stS, 1);
      mStar.rotation += .025;
      const rS = size * (0.98 + easeOut(k) * 1.72);
      sRing.scale.set(rS, rS, 1);
      const cS = size * 2.25 * (0.85 + k * 0.45);
      sCore.scale.set(cS, cS * 0.48 * (1 - k * 0.45), 1);
      if (sCross2) sCross2.scale.set(cS * 0.92, cS * 0.44 * (1 - k * 0.45), 1);

      mInkB.opacity = .66 * (1 - Math.min(1, k * 1.18));
      mBurst.opacity = .96 * (1 - k * k);
      mStar.opacity = 1.0 * (1 - Math.min(1, k * 1.25));
      mCore.opacity = 1.0 * (1 - Math.min(1, k * 1.25));
      mRing.opacity = .94 * (1 - k * k);
      if (mCross2) mCross2.opacity = .95 * (1 - k * k);
    }, () => {
      freeRbxSpriteMat(mInkB, false);
      freeRbxSpriteMat(mBurst, true);
      freeRbxSpriteMat(mStar, true);
      freeRbxSpriteMat(mCore, true);
      freeRbxSpriteMat(mRing, true);
      if (mCross2) freeRbxSpriteMat(mCross2, true);
    }, sc);

    if (heavy) animeSigilFlash(p, col, { r: size * .85, dur: dur * 1.1, mode: 'cam', sc });
    animeSparkles(p, col, { n: heavy ? 8 : 4, dir, speed: heavy ? 7.2 : 4.8, spread: heavy ? 1.5 : 1.0, size: heavy ? .56 : .38, dur: heavy ? .46 : .32, sc });
    animeNeedles(p, col, { n: heavy ? 12 : 6, dir, speed: heavy ? 16 : 11, len: heavy ? 1.65 : 1.05, spread: heavy ? .9 : .75, dur: heavy ? .26 : .18, sc });
  }

  function animeVortex(f, col, o = {}) {
    const pal = animePalette(col);
    const r = o.r || 2.6, h = o.h || 2.5, dur = o.dur || .60, sc = o.sc || scene;
    const grp = new THREE.Group();
    grp.position.set(f.pos.x, f.pos.y + .2, f.pos.z);

    const mShell = glowMat(pal.deep, .26);
    const mRib1 = glowMat(pal.base, .88);
    const mRib2 = glowMat('#ffffff', .98);
    const mBase = glowMat(pal.base, .88);

    const funnel = new THREE.Mesh(CYL_UNIT_GEO, mShell);
    funnel.position.y = h * .5;
    funnel.scale.set(r * .82, h, r * .82);
    grp.add(funnel);

    const ribbons = [];
    const gRibA = getCrescentGeo(r * .60, r, 28, 0, Math.PI * 1.45, 1.25);
    const gRibB = getCrescentGeo(r * .78, r * 1.03, 28, Math.PI * .7, Math.PI * 1.2, 1.45);
    for (let i = 0; i < 3; i++) {
      const piv = new THREE.Group();
      piv.position.y = .45 + i * (h * .32);
      piv.rotation.z = (i % 2 ? 1 : -1) * (.18 + i * .07);
      const rbCol = new THREE.Mesh(gRibA, mRib1);
      const rbWh = new THREE.Mesh(gRibB, mRib2); rbWh.position.y = .02;
      piv.add(rbCol, rbWh);
      grp.add(piv);
      ribbons.push(piv);
    }

    const baseRing = new THREE.Mesh(RING_TIGHT_GEO, mBase);
    baseRing.rotation.x = -Math.PI / 2;
    baseRing.position.y = .08;
    grp.add(baseRing);

    addFx(grp, dur, (g, k) => {
      if (f && f.pos) g.position.set(f.pos.x, f.pos.y + .12, f.pos.z);
      const fade = k > .75 ? (1 - (k - .75) / .25) : 1;
      const grow = k < .15 ? (.45 + (k / .15) * .55) : (1 + k * .26);
      funnel.rotation.y += .32;
      funnel.scale.set(r * .78 * grow, h * (.85 + k * .35), r * .78 * grow);
      for (let i = 0; i < ribbons.length; i++) {
        ribbons[i].rotation.y = (i * 2.1) + k * (17 + i * 3);
        const s = grow * (.88 + i * .12);
        ribbons[i].scale.set(s, 1, s);
      }
      const bs = r * (.6 + easeOut(k) * .85);
      baseRing.scale.set(bs, bs, 1);
      mShell.opacity = .26 * fade;
      mRib1.opacity = .88 * fade;
      mRib2.opacity = .98 * fade;
      mBase.opacity = .88 * (1 - k * k);
    }, () => { freeGlowMat(mShell); freeGlowMat(mRib1); freeGlowMat(mRib2); freeGlowMat(mBase); }, sc);
  }

  function animeSlam(p, col, o = {}) {
    const pal = animePalette(col);
    const r = o.r || 4.0, dur = o.dur || .48, sc = o.sc || scene;
    if (sc === scene) hitLight(p, pal.bright, Math.min(5.2, 2.6 + r * .55), Math.min(17, 8 + r * 2), Math.min(.36, dur * .75));
    const gy = dep.groundAt(p.x, p.z, p.y + .5);
    const gp = new V3(p.x, gy + .06, p.z);

    // 1. Cúpula de onda expansiva Battlegrounds (opcional via noDome para no tapar al peleador en close-ups)
    const grp = new THREE.Group();
    grp.position.copy(gp);
    const domeOp = o.noDome ? 0 : (o.domeOpacity != null ? o.domeOpacity : .78);
    const mDomeIn = glowMat('#ffffff', domeOp);
    const mDomeOut = glowMat(pal.deep, o.noDome ? 0 : .42);
    const mRingO = glowMat(pal.base, .92);
    const mRingI = glowMat('#ffffff', 1.0);

    const dIn = new THREE.Mesh(DOME_GEO, mDomeIn);
    const dOut = new THREE.Mesh(DOME_GEO, mDomeOut);
    if (o.noDome) { dIn.visible = false; dOut.visible = false; }
    const rOut = new THREE.Mesh(RING_TIGHT_GEO, mRingO); rOut.rotation.x = -Math.PI / 2; rOut.position.y = .05;
    const rIn = new THREE.Mesh(RING_TIGHT_GEO, mRingI); rIn.rotation.x = -Math.PI / 2; rIn.position.y = .07;
    grp.add(dIn, dOut, rOut, rIn);

    // 2. Espigas radiales de presión aérea disparadas hacia afuera
    const mFin = glowMat(pal.bright, .90);
    const fins = [];
    const finN = o.fins || 10;
    for (let i = 0; i < finN; i++) {
      const ang = (i / finN) * TAU + rand(-.12, .12);
      const fm = new THREE.Mesh(SPIKE_Z_GEO, mFin);
      fm.rotation.y = ang;
      fm.rotation.x = -rand(.20, .44);
      fm.position.set(Math.sin(ang) * .35, .14, Math.cos(ang) * .35);
      grp.add(fm);
      fins.push({ m: fm, ang, len: r * rand(.55, .95), w: rand(.32, .62) });
    }

    addFx(grp, dur, (g, k) => {
      const e = easeOut(k);
      const sd = .35 + r * .92 * e;
      dIn.scale.set(sd * .76, sd * .52 * (1 - k * .28), sd * .76);
      dOut.scale.set(sd, sd * .68 * (1 - k * .18), sd);
      const sr = .4 + r * 1.52 * e;
      rOut.scale.set(sr, sr, 1);
      rIn.scale.set(sr * .72, sr * .72, 1);
      for (let i = 0; i < fins.length; i++) {
        const fn = fins[i];
        const push = .35 + r * .48 * e;
        fn.m.position.set(Math.sin(fn.ang) * push, .12 + e * .25, Math.cos(fn.ang) * push);
        fn.m.scale.set(fn.w * (1 - k * .82), fn.w * (1 - k * .82), fn.len * (.45 + e * .98));
      }
      mDomeIn.opacity = domeOp * (1 - Math.min(1, k * 1.38));
      mDomeOut.opacity = (o.noDome ? 0 : .42) * (1 - k * k);
      mRingO.opacity = .92 * (1 - k * k);
      mRingI.opacity = 1.0 * (1 - Math.min(1, k * 1.28));
      mFin.opacity = .90 * (1 - k * k);
    }, () => { freeGlowMat(mDomeIn); freeGlowMat(mDomeOut); freeGlowMat(mRingO); freeGlowMat(mRingI); freeGlowMat(mFin); }, sc);

    // 3. Grieta oscura en asfalto + trozos esculpidos rasantes (evitan la cámara) + polvo
    if (!o.noCrack) crackDecal(new V3(p.x, gy + .02, p.z), Math.max(2.8, r * 1.1));
    animeDustRing(gp, Math.max(8, Math.round(r * 2.5)), r, '#8a919e');
    const shardN = o.shards != null ? o.shards : 8;
    const avoidYaw = o.avoidYaw;
    const wrap = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
    for (let i = 0; i < shardN; i++) {
      let ang = (i / shardN) * TAU + rand(-.20, .20);
      if (avoidYaw != null) {
        const dFront = wrap(ang - Math.atan2(Math.cos(avoidYaw), Math.sin(avoidYaw)));
        if (Math.abs(dFront) < .78) ang += (dFront >= 0 ? 1 : -1) * (.82 - Math.abs(dFront));
      }
      const mat = rockMat(i % 2 ? '#252c38' : '#3a4352', .96);
      const sm = new THREE.Mesh(ICO_UNIT_GEO, mat);
      const sx = p.x + Math.cos(ang) * (r * .38), sz = p.z + Math.sin(ang) * (r * .38);
      const vx = Math.cos(ang) * rand(5.5, 10.5), vy = rand(2.4, 5.2), vz = Math.sin(ang) * rand(5.5, 10.5);
      const wx = rand(.12, .24), wy = rand(.09, .18), wz = rand(.12, .24), rx = rand(4, 11), ry = rand(4, 11), sdur = rand(.45, .75);
      sm.position.set(sx, gy + .18, sz);
      sm.scale.set(wx, wy, wz);
      addFx(sm, sdur, (obj, k) => {
        const t = k * sdur;
        obj.position.set(sx + vx * t, Math.max(gy + .10, gy + .18 + vy * t - 14.0 * t * t), sz + vz * t);
        obj.rotation.set(rx * t, ry * t, .3 * t);
        mat.opacity = .96 * (k > .65 ? (1 - (k - .65) / .35) : 1);
      }, () => freeRockMat(mat), sc);
    }

    animeNeedles(new V3(p.x, gy + .55, p.z), col, { n: o.needles || 14, speed: 16, len: 1.75, spread: 1.0, dur: .32, sc });
  }

  function animeTether(a, b, col, o = {}) {
    const pal = animePalette(col);
    const dur = o.dur || .30, segs = o.segs || 8, jitter = o.jitter != null ? o.jitter : .32, sc = o.sc || scene;
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const pt = a.clone().lerp(b, u);
      if (i > 0 && i < segs) {
        const env = Math.sin(Math.PI * u);
        pt.x += rand(-jitter, jitter) * env;
        pt.y += rand(-jitter, jitter) * env;
        pt.z += rand(-jitter, jitter) * env;
      }
      pts.push(pt);
    }
    const grp = new THREE.Group();
    const mOut = glowMat(pal.base, .92), mIn = glowMat('#ffffff', 1.0), mRing = glowMat(pal.deep, .88);
    for (let i = 0; i < segs; i++) {
      const p0 = pts[i], p1 = pts[i + 1], d = p0.distanceTo(p1) || .05;
      const mid = p0.clone().lerp(p1, .5);
      const sOut = new THREE.Mesh(BOX_UNIT_GEO, mOut);
      sOut.position.copy(mid); sOut.lookAt(p1); sOut.scale.set(.10, .10, d * 1.08);
      const sIn = new THREE.Mesh(BOX_UNIT_GEO, mIn);
      sIn.position.copy(mid); sIn.lookAt(p1); sIn.scale.set(.042, .042, d * 1.08);
      grp.add(sOut, sIn);
    }
    const rings = [];
    const dir = b.clone().sub(a).normalize();
    for (let i = 0; i < 3; i++) {
      const rm = new THREE.Mesh(RING_TIGHT_GEO, mRing);
      rm.position.copy(b);
      rm.lookAt(_aLook.copy(b).add(dir));
      grp.add(rm);
      rings.push({ m: rm, off: i * .22 });
    }
    addFx(grp, dur, (g, k) => {
      const w = 1 - k * .82;
      mOut.opacity = .92 * (1 - k * k);
      mIn.opacity = 1.0 * (1 - Math.min(1, k * 1.2));
      mRing.opacity = .88 * (1 - k);
      for (let i = 0; i < rings.length; i++) {
        const u = clamp(1 - (k * 1.3 - rings[i].off), 0, 1);
        rings[i].m.position.copy(a).lerp(b, u);
        const s = .45 + (1 - u) * 1.05;
        rings[i].m.scale.set(s * w + .15, s * w + .15, 1);
      }
    }, () => { freeGlowMat(mOut); freeGlowMat(mIn); freeGlowMat(mRing); }, sc);
  }

  const DASH_CONE_GEO = markShared((() => {
    const g = new THREE.CylinderGeometry(0.16, 1.02, 2.2, 14, 1, true);
    g.rotateX(Math.PI * 0.5);
    return g;
  })());

  function animeDashBurst(f, col, kind = 'front') {
    if (!f || !f.pos) return;
    // Alinea los anillos y conos de viento a la velocidad real de desplazamiento (soporta Side/Back Dash en Shift Lock)
    const vx = f.vel ? f.vel.x : 0, vz = f.vel ? f.vel.z : 0;
    const vl = Math.hypot(vx, vz);
    const dir = vl > 0.5 ? new V3(vx / vl, 0, vz / vl) : fwd(f.yaw);
    const origin = new V3(f.pos.x, f.pos.y + 1.02, f.pos.z);

    if (f.onGround && animeDustRing) {
      animeDustRing(new V3(f.pos.x, f.pos.y, f.pos.z), kind === 'front' ? 8 : 5, kind === 'front' ? 2.2 : 1.6);
    }

    const mCone = glowMat('#e4edf7', kind === 'front' ? 0.34 : 0.28);
    mCone.side = THREE.DoubleSide;
    const mRing = glowMat('#eef5ff', 0.62);
    const mInner = glowMat('#ffffff', 0.72);

    const grp = new THREE.Group();
    grp.position.copy(origin);
    grp.lookAt(origin.x + dir.x, origin.y, origin.z + dir.z);

    const cone = new THREE.Mesh(DASH_CONE_GEO, mCone);
    cone.position.z = -0.55;
    const r1 = new THREE.Mesh(RING_TIGHT_GEO, mRing);
    r1.position.z = 0.25;
    const r2 = new THREE.Mesh(RING_TIGHT_GEO, mInner);
    r2.position.z = -0.35;
    grp.add(cone, r1, r2);

    const dur = kind === 'front' ? 0.24 : 0.19;
    addFx(grp, dur, (g, k) => {
      const ek = easeOut(k);
      const xyCone = (kind === 'front' ? 0.65 : 0.52) + ek * 0.95;
      cone.scale.set(xyCone, xyCone, 0.7 + ek * 0.75);
      cone.position.z = -0.35 - ek * 0.65;
      const rs1 = 0.38 + ek * (kind === 'front' ? 1.55 : 1.25);
      const rs2 = 0.28 + ek * 1.1;
      r1.scale.set(rs1, rs1, 1);
      r2.scale.set(rs2, rs2, 1);
      mCone.opacity = (kind === 'front' ? 0.34 : 0.26) * (1 - k);
      mRing.opacity = 0.58 * (1 - k * k);
      mInner.opacity = 0.68 * (1 - k);
    }, () => { freeGlowMat(mCone); freeGlowMat(mRing); freeGlowMat(mInner); });

    animeNeedles(origin, '#e6eef8', {
      n: kind === 'front' ? 7 : 5,
      dir: dir.clone().negate(),
      speed: kind === 'front' ? 13 : 10,
      len: kind === 'front' ? 1.25 : 0.95,
      spread: 0.55,
      dur: 0.18
    });
  }

  // ====================================================================
  // 5. VFX BATTLEGROUNDS DE DESPERTAR (LEGENDS BATTLEGROUNDS / SHINJI)
  // ====================================================================
  // Relámpago 3D quebrado multi-segmento con núcleo blanco incandescente, aura aditiva y ramificaciones
  function animeLightning(a, b, col = '#38c8ff', o = {}) {
    const pal = animePalette(col);
    const dur = o.dur || .18, segs = o.segs || 10, sc = o.sc || scene;
    const dist = Math.max(.2, a.distanceTo(b));
    const jitter = o.jitter != null ? o.jitter : Math.min(1.15, dist * .16);
    const thick = o.thick || .030;
    const branches = o.branches != null ? o.branches : 1;

    const grp = new THREE.Group();
    const mOut = glowMat(pal.base, .84);
    const mIn = glowMat('#ffffff', .98);

    const buildBolt = (pStart, pEnd, segN, jAmt, th) => {
      const pts = [];
      for (let i = 0; i <= segN; i++) {
        const u = i / segN;
        const pt = pStart.clone().lerp(pEnd, u);
        if (i > 0 && i < segN) {
          const env = Math.sin(Math.PI * u);
          pt.x += rand(-jAmt, jAmt) * env;
          pt.y += rand(-jAmt * .62, jAmt * .62) * env;
          pt.z += rand(-jAmt, jAmt) * env;
        }
        pts.push(pt);
      }
      for (let i = 0; i < segN; i++) {
        const p0 = pts[i], p1 = pts[i + 1], d = p0.distanceTo(p1) || .05;
        const mid = p0.clone().lerp(p1, .5);
        const taper = 1 - (i / Math.max(1, segN)) * .22;
        const xyOut = ((th * 2.1) / .13) * taper;
        const xyIn = (th / .13) * taper;
        const sOut = new THREE.Mesh(NEEDLE_GEO, mOut);
        sOut.position.copy(mid); sOut.lookAt(p1); sOut.scale.set(xyOut, xyOut, d * 1.18);
        const sIn = new THREE.Mesh(NEEDLE_GEO, mIn);
        sIn.position.copy(mid); sIn.lookAt(p1); sIn.scale.set(xyIn, xyIn, d * 1.16);
        grp.add(sOut, sIn);
      }
      return pts;
    };

    const mainPts = buildBolt(a, b, segs, jitter, thick);
    for (let br = 0; br < branches; br++) {
      const idx = 1 + Math.floor(rand(0, Math.max(1, segs - 2)));
      const p0 = mainPts[idx];
      const p1 = p0.clone().add(new V3(rand(-jitter * 2.1, jitter * 2.1), -dist * rand(.14, .32), rand(-jitter * 2.1, jitter * 2.1)));
      buildBolt(p0, p1, Math.max(4, Math.floor(segs * .5)), jitter * .60, thick * .62);
    }

    addFx(grp, dur, (g, k) => {
      const strobe = Math.sin(k * 46) > -.30 ? 1 : .28;
      const env = (1 - k * k) * strobe;
      mOut.opacity = .84 * env;
      mIn.opacity = .98 * (1 - Math.min(1, k * 1.15)) * strobe;
    }, () => { freeGlowMat(mOut); freeGlowMat(mIn); }, sc);
  }

  // Destello ocular anime afilado (corte fino de pupila sin triángulos enormes sobre el cuerpo)
  function animeEyeGlint(p, col, dur = .24, sc = scene) {
    const pal = animePalette(col);
    const grp = new THREE.Group();
    grp.position.copy(p);
    const mGlow = glowMat(pal.deep, .70), mCol = glowMat(pal.base, .95), mWh = glowMat('#ffffff', 1.0);
    const hGlow = new THREE.Mesh(STAR_GEO, mGlow); hGlow.scale.set(.95, .060, 1);
    const hCol = new THREE.Mesh(STAR_GEO, mCol); hCol.scale.set(.78, .036, 1);
    const hWh = new THREE.Mesh(STAR_GEO, mWh); hWh.scale.set(.58, .018, 1);
    const vCol = new THREE.Mesh(STAR_GEO, mCol); vCol.rotation.z = Math.PI / 2; vCol.scale.set(.22, .032, 1);
    const vWh = new THREE.Mesh(STAR_GEO, mWh); vWh.rotation.z = Math.PI / 2; vWh.scale.set(.15, .015, 1);
    const core = new THREE.Mesh(STAR_DIAMOND_GEO, mWh); core.scale.setScalar(.10);
    grp.add(hGlow, hCol, hWh, vCol, vWh, core);
    addFx(grp, dur, (g, k) => {
      const pop = k < .12 ? (k / .12) * 1.15 : (1.15 - ((k - .12) / .88) * .55);
      g.scale.set(pop, pop * (1 - k * .48), pop);
      mGlow.opacity = .70 * (1 - k);
      mCol.opacity = .95 * (1 - k * k);
      mWh.opacity = 1.0 * (1 - Math.min(1, k * 1.15));
      g.lookAt(camera.position);
    }, () => { freeGlowMat(mGlow); freeGlowMat(mCol); freeGlowMat(mWh); }, sc);
  }

  // Presión en el suelo Battlegrounds (anillos bajos limpios; grietas opcionales sin manchar antes del clímax)
  function animeGroundSeal(p, col, maxR = 4.8, dur = 2.2, sc = scene, o = {}) {
    const pal = animePalette(col);
    const gy = dep.groundAt(p.x, p.z, p.y + .5);
    if (!o.noCrack) crackDecal(new V3(p.x, gy + .02, p.z), maxR * .80);
    const grp = new THREE.Group();
    grp.position.set(p.x, gy + .05, p.z);
    const mOuter = glowMat(pal.deep, .66), mInner = glowMat(pal.base, .84), mWh = glowMat('#ffffff', .76);
    const rOut = new THREE.Mesh(RING_TIGHT_GEO, mOuter); rOut.rotation.x = -Math.PI / 2;
    const rIn = new THREE.Mesh(RING_TIGHT_GEO, mInner); rIn.rotation.x = -Math.PI / 2; rIn.position.y = .02;
    const gWind = getCrescentGeo(.90, 1.0, 28, 0, Math.PI * 1.15, .08);
    const windA = new THREE.Mesh(gWind, mWh); windA.position.y = .04;
    const windB = new THREE.Mesh(gWind, mInner); windB.position.y = .04; windB.rotation.y = Math.PI;
    grp.add(rOut, rIn, windA, windB);
    addFx(grp, dur, (g, k) => {
      const grow = k < .12 ? easeOut(k / .12) : (1 + Math.sin(k * 24) * .04);
      const fade = k > .84 ? (1 - (k - .84) / .16) : 1;
      const s = maxR * grow;
      rOut.scale.set(s, s, 1);
      rIn.scale.set(s * (.64 + Math.sin(k * 16) * .06), s * (.64 + Math.sin(k * 16) * .06), 1);
      windA.scale.set(s * .85, 1, s * .85);
      windB.scale.set(s * .55, 1, s * .55);
      windA.rotation.y = k * 14.0;
      windB.rotation.y = Math.PI - k * 17.5;
      mOuter.opacity = .66 * fade;
      mInner.opacity = .84 * fade;
      mWh.opacity = .76 * fade;
    }, () => { freeGlowMat(mOuter); freeGlowMat(mInner); freeGlowMat(mWh); }, sc);
  }

  // Escombros de basalto esculpidos rasantes que evitan cruzar el cono de cámara
  function animeFloatingRocks(p, col, o = {}) {
    const n = o.n || 10, minR = o.minR || 3.4, maxR = o.maxR || 5.8, blastAt = o.blastAt || 2.28, dur = o.dur || 3.15, sc = o.sc || scene;
    const avoidYaw = o.avoidYaw;
    const gy = dep.groundAt(p.x, p.z, p.y + .5);
    const rockColors = ['#232934', '#313845', '#1b2029', '#3f4756'];
    const wrap = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
    for (let i = 0; i < n; i++) {
      let ang = (i / n) * TAU + rand(-.18, .18);
      if (avoidYaw != null) {
        const dFront = wrap(ang - Math.atan2(Math.cos(avoidYaw), Math.sin(avoidYaw)));
        if (Math.abs(dFront) < .75) ang += (dFront >= 0 ? 1 : -1) * (.80 - Math.abs(dFront));
      }
      const rad = rand(minR, maxR);
      const mat = rockMat(rockColors[i % rockColors.length], .96);
      const m = new THREE.Mesh(ICO_UNIT_GEO, mat);
      const bx = p.x + Math.cos(ang) * rad, bz = p.z + Math.sin(ang) * rad;
      const liftH = rand(.06, .34), rx0 = rand(-.4, .4), ry0 = rand(0, TAU), rz0 = rand(-.4, .4);
      const outSpd = rand(9.0, 14.5), upBoost = rand(2.0, 4.2);
      const sx = rand(.11, .22), sy = rand(.08, .16), szz = rand(.11, .21);
      m.position.set(bx, gy - .08, bz);
      m.rotation.set(rx0, ry0, rz0);
      addFx(m, dur, (obj, k) => {
        const t = k * dur;
        if (t < blastAt) {
          const u = clamp(t / blastAt, 0, 1);
          const pop = Math.min(1, t / .14);
          obj.scale.set(sx * pop, sy * pop, szz * pop);
          const tremor = (u > .2 ? Math.sin(t * 58 + i) * .022 : 0);
          obj.position.set(bx + tremor, gy + .03 + liftH * (u * u) + Math.abs(tremor), bz - tremor);
          obj.rotation.set(rx0 + u * .35, ry0, rz0 + u * .28);
          mat.opacity = .96;
        } else {
          const bt = t - blastAt;
          const x0 = bx, z0 = bz, y0 = gy + .03 + liftH;
          obj.position.set(x0 + Math.cos(ang) * outSpd * bt, Math.max(gy + .06, y0 + upBoost * bt - 15.0 * bt * bt), z0 + Math.sin(ang) * outSpd * bt);
          obj.rotation.set(rx0 + bt * 6.5, ry0 + bt * 5.0, rz0 + bt * 4.5);
          const fade = clamp(1 - bt / Math.max(.2, dur - blastAt), 0, 1);
          obj.scale.set(sx * (.45 + .55 * fade), sy * (.45 + .55 * fade), szz * (.45 + .55 * fade));
          mat.opacity = .96 * fade;
        }
      }, () => freeRockMat(mat), sc);
    }
  }

  // Onda expansiva megatón Sakuga (ondas limpias abiertas — NUNCA un tubo blanco opaco que borre al peleador)
  function animeMegaShockwave(p, col, o = {}) {
    const pal = animePalette(col);
    const maxR = o.r || 15.0, dur = o.dur || .88, sc = o.sc || scene, avoidYaw = o.avoidYaw;
    const gy = dep.groundAt(p.x, p.z, p.y + .5);
    const gp = new V3(p.x, gy + .06, p.z);

    animeSlam(gp, col, { r: Math.min(6.5, maxR * .42), shards: 8, needles: 18, fins: 10, dur: .40, sc, noDome: true, noCrack: true, avoidYaw });
    animeDustRing(gp, 22, maxR * .72, '#78808e');

    const grp = new THREE.Group();
    grp.position.copy(gp);
    const mWind1 = glowMat(pal.base, .78);
    const mWind2 = glowMat('#ffffff', .88);
    const mWideRing = glowMat(pal.base, .92);
    const mBlastRing = glowMat('#ffffff', .88);

    const gWind = getCrescentGeo(.88, 1.0, 32, 0, Math.PI * 1.65, .75);
    const wind1 = new THREE.Mesh(gWind, mWind1); wind1.position.y = .35;
    const wind2 = new THREE.Mesh(gWind, mWind2); wind2.position.y = .9;
    const wideRing = new THREE.Mesh(RING_TIGHT_GEO, mWideRing); wideRing.rotation.x = -Math.PI / 2; wideRing.position.y = .08;
    const blastRing = new THREE.Mesh(RING_UNIT_GEO, mBlastRing); blastRing.rotation.x = -Math.PI / 2; blastRing.position.y = .14;

    grp.add(wind1, wind2, wideRing, blastRing);
    addFx(grp, dur, (g, k) => {
      const e = easeOut(k);
      const wr1 = 2.4 + maxR * .80 * e;
      wind1.scale.set(wr1, 1, wr1); wind1.position.y = .25 + e * 9.0; wind1.rotation.y = k * 11.5;
      const wr2 = 2.0 + maxR * .64 * e;
      wind2.scale.set(wr2, 1, wr2); wind2.position.y = .65 + e * 12.5; wind2.rotation.y = -k * 13.5;

      const sr = 1.8 + maxR * 1.25 * e;
      wideRing.scale.set(sr, sr, 1);
      const br = 1.4 + maxR * .88 * e;
      blastRing.scale.set(br, br, 1);

      mWind1.opacity = .82 * (1 - k);
      mWind2.opacity = .92 * (1 - k * k);
      mWideRing.opacity = .94 * (1 - k * k);
      mBlastRing.opacity = .90 * (1 - Math.min(1, k * 1.35));
    }, () => { freeGlowMat(mWind1); freeGlowMat(mWind2); freeGlowMat(mWideRing); freeGlowMat(mBlastRing); }, sc);

    // Anillo orgánico de basalto fracturado detrás y a los costados (despejado al frente de cámara)
    const rimN = o.rimRocks != null ? o.rimRocks : 14;
    const rimR = o.rimR || 5.2;
    const wrap = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
    for (let i = 0; i < rimN; i++) {
      let ang = (i / rimN) * TAU + rand(-.18, .18);
      if (avoidYaw != null) {
        const dFront = wrap(ang - Math.atan2(Math.cos(avoidYaw), Math.sin(avoidYaw)));
        if (Math.abs(dFront) < .55) ang += (dFront >= 0 ? 1 : -1) * (.60 - Math.abs(dFront));
      }
      const rDist = rimR * rand(.82, 1.28);
      const rMat = rockMat(['#212732', '#343c4b', '#1b2029'][i % 3], .98);
      const rm = new THREE.Mesh(ICO_UNIT_GEO, rMat);
      const sx = rand(.34, .82), sy = rand(.18, .44), sz = rand(.30, .68);
      rm.position.set(p.x + Math.cos(ang) * rDist, gy - .22, p.z + Math.sin(ang) * rDist);
      rm.rotation.set(rand(-.35, .35), -ang + Math.PI * .5 + rand(-.3, .3), -rand(.32, .85));
      const life = rand(2.2, 2.8);
      addFx(rm, life, (obj, k) => {
        const up = k < .06 ? easeOut(k / .06) : (k > .78 ? (1 - (k - .78) / .22) : 1);
        obj.scale.set(sx * up, sy * up, sz * up);
        obj.position.y = gy + sy * .18 * up - (1 - up) * .26;
        rMat.opacity = .98 * (k > .78 ? (1 - (k - .78) / .22) : 1);
      }, () => freeRockMat(rMat), sc);
    }
  }

  // Impact Frame anime de alto contraste B&N (usa el shader GLSL uImpact sin ensuciar con capas azules planas)
  function animeImpactSequence(col = '#38c8ff') {
    if (dep.getFxMute()) return;
    IMPACT.cd = 0;
    impactFrame('#ffffff', .11);
    dep.later(.065, () => { IMPACT.cd = 0; impactFrame(col, .08); });
    const el = $('impact-flash');
    if (!el) return;
    for (const anim of el.getAnimations()) anim.cancel();
    el.animate([
      { opacity: .55, background: '#ffffff', filter: 'none', offset: 0 },
      { opacity: 0, background: '#ffffff', filter: 'none', offset: 1 }
    ], { duration: 75, easing: 'ease-out' });
  }

  // Cinta luminosa aditiva en 3D siguiendo la punta de la lanza en tiempo real durante cortes y picadas
  function animeSpearRibbon(getTip, getBase, col, dur = 1.9, sc = scene) {
    const pal = animePalette(col);
    const N = 22;
    const pos = new Float32Array((N + 1) * 2 * 3);
    const idx = [];
    for (let i = 0; i < N; i++) {
      const b = i * 2;
      idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setIndex(idx);
    const mat = glowMat(pal.base, .76);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;

    const geoCore = new THREE.BufferGeometry();
    const posCore = new Float32Array((N + 1) * 2 * 3);
    geoCore.setAttribute('position', new THREE.BufferAttribute(posCore, 3));
    geoCore.setIndex(idx);
    const matCore = glowMat('#ffffff', .98);
    const meshCore = new THREE.Mesh(geoCore, matCore);
    meshCore.frustumCulled = false;

    const grp = new THREE.Group();
    grp.add(mesh, meshCore);
    const hist = [];
    addFx(grp, dur, (g, k) => {
      const tip = getTip(), base = getBase();
      if (tip && base) {
        hist.unshift([tip.clone(), base.clone()]);
        if (hist.length > N + 1) hist.length = N + 1;
      }
      if (hist.length < 2) return;
      for (let i = 0; i <= N; i++) {
        const pair = hist[Math.min(i, hist.length - 1)];
        const u = i / N;
        const shrink = Math.pow(1 - u, 1.35);
        const midX = pair[0].x + (pair[1].x - pair[0].x) * (1 - shrink);
        const midY = pair[0].y + (pair[1].y - pair[0].y) * (1 - shrink);
        const midZ = pair[0].z + (pair[1].z - pair[0].z) * (1 - shrink);
        const o = i * 6;
        pos[o] = pair[0].x; pos[o + 1] = pair[0].y; pos[o + 2] = pair[0].z;
        pos[o + 3] = midX; pos[o + 4] = midY; pos[o + 5] = midZ;
        const cShrink = shrink * .42;
        posCore[o] = pair[0].x; posCore[o + 1] = pair[0].y; posCore[o + 2] = pair[0].z;
        posCore[o + 3] = pair[0].x + (pair[1].x - pair[0].x) * cShrink;
        posCore[o + 4] = pair[0].y + (pair[1].y - pair[0].y) * cShrink;
        posCore[o + 5] = pair[0].z + (pair[1].z - pair[0].z) * cShrink;
      }
      geo.attributes.position.needsUpdate = true;
      geoCore.attributes.position.needsUpdate = true;
      const fade = k > .8 ? (1 - (k - .8) / .2) : 1;
      mat.opacity = .76 * fade;
      matCore.opacity = .98 * fade;
    }, () => { geo.dispose(); geoCore.dispose(); freeGlowMat(mat); freeGlowMat(matCore); }, sc);
  }

  // ===== VFX EXCLUSIVOS HABILIDAD 2 (TEXTURAS PROPIAS HAB2_TEX + HÉLICES + PIEDRAS + HUMO DENSO) =====
  // 1) Hélices de viento + runa cúbica giratoria (expansión al iniciar y contracción al cargar)
  function hab2WindGuard(p, col, o = {}) {
    const pal = animePalette(col);
    const maxR = o.r || 2.65, dur = o.dur || .48, sc = o.sc || scene, contract = !!o.contract;
    const gy = dep.groundAt(p.x, p.z, p.y + .4);
    const grp = new THREE.Group();
    grp.position.set(p.x, gy + .06, p.z);

    const mRune = texGlowMat(HAB2_TEX.dragRune, pal.accent, .92);
    const rune = new THREE.Mesh(PLANE_UNIT_GEO, mRune);
    rune.rotation.x = -Math.PI / 2; rune.position.y = .04;

    const mInk = texInkMat(HAB2_TEX.spiralInk, pal.ink, .66);
    const mA = texGlowMat(HAB2_TEX.spiralBlade, pal.base, .94);
    const mB = texGlowMat(HAB2_TEX.spiralBlade, '#ffffff', .98);
    const mGold = texGlowMat(HAB2_TEX.spiralBlade, pal.gold, .86);
    const gRibbon = getCrescentGeo(.66, 1.0, 28, 0, Math.PI * 1.15, .14);
    const bInk = new THREE.Mesh(gRibbon, mInk);
    const b1 = new THREE.Mesh(gRibbon, mA), b2 = new THREE.Mesh(gRibbon, mB), b3 = new THREE.Mesh(gRibbon, mGold);
    b1.position.y = .18; b2.position.y = .45; b2.rotation.y = Math.PI; b3.position.y = .78; b3.rotation.y = Math.PI * .5;
    grp.add(rune, bInk, b1, b2, b3);

    // Agujas de aire que convergen (si contract) o salen en espiral
    const nMats = [], needles = [];
    const nCnt = contract ? 10 : 6;
    for (let i = 0; i < nCnt; i++) {
      const nm = glowMat(i % 2 ? '#ffffff' : pal.gold, .95);
      const sp = new THREE.Mesh(NEEDLE_GEO, nm);
      sp.userData = { ang: (i / nCnt) * TAU, r0: maxR * rand(.85, 1.25), h0: rand(.2, 1.45) };
      grp.add(sp); nMats.push(nm); needles.push(sp);
    }

    addFx(grp, dur, (g, k) => {
      const e = easeOut(k);
      const s = contract ? maxR * (1.28 - .98 * e) : maxR * (.38 + .88 * e);
      const fade = contract ? (1 - k * k * k) : (1 - k * k);
      rune.scale.set(s * 1.85, s * 1.85, 1); rune.rotation.z = (contract ? -1 : 1) * k * 8.5;
      bInk.scale.set(s * 1.04, 1.35, s * 1.04); bInk.rotation.y = k * 15.0; bInk.position.y = .16 + e * .45;
      b1.scale.set(s, 1.35, s); b1.rotation.y = k * 15.0; b1.position.y = .16 + e * .45;
      b2.scale.set(s * .80, 1.55, s * .80); b2.rotation.y = Math.PI - k * 18.5; b2.position.y = .34 + e * .85;
      b3.scale.set(s * .58, 1.75, s * .58); b3.rotation.y = Math.PI * .5 + k * 23.0;
      b3.position.y = contract ? (.95 * (1 - e) + .18) : (.24 + e * 1.25);
      mRune.opacity = .92 * fade; mInk.opacity = .66 * fade; mA.opacity = .94 * fade; mB.opacity = .98 * fade; mGold.opacity = .86 * fade;
      for (const sp of needles) {
        const u = sp.userData;
        const rr = contract ? u.r0 * (1 - e * .85) : u.r0 * (.30 + e * .85);
        const a = u.ang + k * (contract ? 9.0 : 6.0);
        sp.position.set(Math.cos(a) * rr, contract ? u.h0 * (1 - e * .45) : u.h0 * (.4 + e * .8), Math.sin(a) * rr);
        sp.lookAt(g.position.x, g.position.y + .9, g.position.z);
        sp.scale.set(1.1, 1.1, 1.3 + e * 1.4);
      }
      nMats.forEach(m => m.opacity = .95 * fade);
    }, () => {
      freeTexGlowMat(mRune); freeTexInkMat(mInk); freeTexGlowMat(mA); freeTexGlowMat(mB); freeTexGlowMat(mGold);
      nMats.forEach(freeGlowMat);
    }, sc);
  }

  // 2) Estocada sónica helicoidal: doble espiral pintada + aros Mach dentados + haz cristalino
  function hab2SpiralThrust(origin, dir, col, o = {}) {
    const pal = animePalette(col);
    const len = o.len || 4.4, rad = o.r || .72, dur = o.dur || .30, sc = o.sc || scene, ringsN = o.rings || 3;
    const d = _aDir.copy(dir).normalize();
    const grp = new THREE.Group();
    grp.position.copy(origin);
    grp.lookAt(_aLook.copy(origin).add(d));

    const mCore = glowMat('#ffffff', 1.0), mBeam = glowMat(pal.base, .92);
    const mInk = texInkMat(HAB2_TEX.spiralInk, pal.ink, .72);
    const mHelixA = texGlowMat(HAB2_TEX.spiralBlade, pal.accent, .95);
    const mHelixB = texGlowMat(HAB2_TEX.spiralBlade, pal.gold, .90);
    const beam = new THREE.Mesh(SPIKE_Z_GEO, mBeam);
    const core = new THREE.Mesh(SPIKE_Z_GEO, mCore);
    const gHel = getCrescentGeo(.64, 1.0, 24, 0, Math.PI * 1.35, .16);
    const helInk = new THREE.Mesh(gHel, mInk);
    const helixL = new THREE.Mesh(gHel, mHelixA);
    const helixR = new THREE.Mesh(gHel, mHelixB);
    helInk.rotation.x = helixL.rotation.x = helixR.rotation.x = Math.PI / 2;
    grp.add(beam, core, helInk, helixL, helixR);

    const ringMats = [], rings = [];
    for (let i = 0; i < ringsN; i++) {
      const rm = texGlowMat(HAB2_TEX.sonicRing, i === 0 ? '#ffffff' : i % 2 ? pal.base : pal.accent, .96);
      const rg = new THREE.Mesh(PLANE_UNIT_GEO, rm);
      grp.add(rg); ringMats.push(rm); rings.push(rg);
    }

    const shardN = o.heavy ? 12 : 6, shardMats = [], shards = [];
    for (let i = 0; i < shardN; i++) {
      const sm = glowMat(i % 2 ? '#ffffff' : pal.gold, .98);
      const smesh = new THREE.Mesh(SHARD_GEO, sm);
      smesh.userData = { ang: (i / shardN) * TAU, sr: rad * rand(.38, 1.05), vz: rand(.45, 1.30), sz: rand(.12, o.heavy ? .28 : .20) };
      grp.add(smesh); shardMats.push(sm); shards.push(smesh);
    }

    addFx(grp, dur, (g, k) => {
      const e = easeOut(k), fade = 1 - k * k;
      const L = len * (.38 + .85 * e), W = rad * (1.05 - k * .44);
      beam.scale.set(W * 1.18, W * 1.18, L);
      core.scale.set(W * .50, W * .50, L * 1.10);
      mBeam.opacity = .92 * fade; mCore.opacity = 1.0 * (1 - Math.min(1, k * 1.15));
      const hR = rad * (1.35 + e * .65);
      helInk.position.z = L * .44; helInk.rotation.z = k * 19.0; helInk.scale.set(hR * 1.06, 1, hR * 1.06);
      helixL.position.z = L * .44; helixL.rotation.z = k * 19.0; helixL.scale.set(hR, 1, hR);
      helixR.position.z = L * .72; helixR.rotation.z = -k * 22.0; helixR.scale.set(hR * .85, 1, hR * .85);
      mInk.opacity = .72 * fade; mHelixA.opacity = .95 * fade; mHelixB.opacity = .90 * fade;
      for (let i = 0; i < rings.length; i++) {
        const u = (i + .35) / rings.length;
        const rr = rad * (1.45 + e * (1.65 + i * .45));
        rings[i].position.z = len * (.18 + u * .78) * (.50 + .50 * e);
        rings[i].rotation.z = (i % 2 ? 1 : -1) * k * (12 + i * 3);
        rings[i].scale.set(rr, rr, 1);
        ringMats[i].opacity = .96 * fade;
      }
      for (const sm of shards) {
        const u = sm.userData;
        const rr = u.sr + e * rad * 1.05;
        sm.position.set(Math.cos(u.ang + k * 7) * rr, Math.sin(u.ang + k * 7) * rr, len * u.vz * e);
        sm.rotation.set(k * 10, k * 13, k * 9);
        sm.scale.setScalar(u.sz * (1 - k * .65));
      }
      shardMats.forEach(m => m.opacity = .98 * fade);
    }, () => {
      freeGlowMat(mCore); freeGlowMat(mBeam); freeTexInkMat(mInk); freeTexGlowMat(mHelixA); freeTexGlowMat(mHelixB);
      ringMats.forEach(freeTexGlowMat); shardMats.forEach(freeGlowMat);
    }, sc);
  }

  // 3) Filo cruzado pintado exclusivo (doble hoja plumada + trazo ink + estela dorada)
  function hab2RazorCross(f, col, o = {}) {
    const pal = animePalette(col);
    const r = o.r || 2.85, tilt = o.tilt || 0, dir = o.dir || 1, dur = o.dur || .26, sc = o.sc || scene;
    const grp = new THREE.Group();
    grp.position.set(f.pos.x, f.pos.y + (o.y != null ? o.y : 1.18), f.pos.z);
    grp.rotation.order = 'YXZ';
    grp.rotation.y = f.yaw - Math.PI * .5;
    grp.rotation.z = tilt;

    const mInk = texInkMat(HAB2_TEX.spiralInk, pal.ink, .76);
    const mOut = texGlowMat(HAB2_TEX.spiralBlade, pal.base, .96);
    const mIn = texGlowMat(HAB2_TEX.spiralBlade, '#ffffff', 1.0);
    const mGold = texGlowMat(HAB2_TEX.spiralBlade, pal.gold, .90);
    const gOut = getCrescentGeo(.62, 1.0, 28, -1.25, 2.55, .12);
    const gIn = getCrescentGeo(.78, 1.0, 28, -1.15, 2.30, .06);
    const inkM = new THREE.Mesh(gOut, mInk);
    const outM = new THREE.Mesh(gOut, mOut);
    const inM = new THREE.Mesh(gIn, mIn);
    const trM = new THREE.Mesh(gOut, mGold);
    trM.position.y = .14 * dir;
    grp.add(inkM, outM, inM, trM);

    const nMats = [], needles = [];
    for (let i = 0; i < 8; i++) {
      const nm = glowMat(i % 2 ? pal.gold : '#ffffff', .96);
      const sp = new THREE.Mesh(NEEDLE_GEO, nm);
      sp.userData = { a: -1.05 + i * 0.30, rr: r * rand(.88, 1.22) };
      grp.add(sp); nMats.push(nm); needles.push(sp);
    }

    addFx(grp, dur, (g, k) => {
      const snap = 1 - Math.pow(1 - Math.min(1, k * 3.5), 3);
      const ang = dir * (1 - snap) * -1.55;
      const scR = r * (.78 + .38 * easeOut(k));
      inkM.rotation.y = ang; inkM.scale.set(scR * 1.05, 1, scR * 1.05);
      outM.rotation.y = ang; outM.scale.set(scR, 1, scR);
      inM.rotation.y = ang * 1.06; inM.scale.set(scR * 1.03, 1, scR * 1.03);
      trM.rotation.y = ang * .82; trM.scale.set(scR * .90, 1, scR * .90);
      const fade = 1 - k * k;
      mInk.opacity = .76 * fade; mOut.opacity = .96 * fade;
      mIn.opacity = 1.0 * (1 - Math.min(1, k * 1.22)); mGold.opacity = .90 * fade;
      for (const sp of needles) {
        const a = sp.userData.a + ang + k * dir * .95;
        sp.position.set(Math.cos(a) * sp.userData.rr, .05, Math.sin(a) * sp.userData.rr);
        sp.rotation.set(0, -a, 0);
        sp.scale.set(1.1, 1.1, 1.1 + k * 1.6);
      }
      nMats.forEach(m => m.opacity = .96 * fade);
    }, () => { freeTexInkMat(mInk); freeTexGlowMat(mOut); freeTexGlowMat(mIn); freeTexGlowMat(mGold); nMats.forEach(freeGlowMat); }, sc);
  }

  // 4) Prisma sónico de impacto (estrella pintada de 6 puntas + aros dentados + esquirlas)
  function hab2ImpactPrism(p, dir, col, o = {}) {
    const pal = animePalette(col);
    const size = o.size || 2.15, dur = o.dur || .28, sc = o.sc || scene, heavy = !!o.heavy;
    const grp = new THREE.Group();
    grp.position.copy(p);

    const mFlare = rbxSpriteMat(HAB2_TEX.prismFlare, '#ffffff', 1.0, true);
    const mGlow = rbxSpriteMat(HAB2_TEX.prismFlare, pal.base, .92, true);
    const flare = new THREE.Sprite(mFlare), flareG = new THREE.Sprite(mGlow);
    grp.add(flareG, flare);

    const mRing1 = texGlowMat(HAB2_TEX.sonicRing, pal.base, .94);
    const mRing2 = texGlowMat(HAB2_TEX.sonicRing, pal.gold, .90);
    const r1 = new THREE.Mesh(PLANE_UNIT_GEO, mRing1); r1.rotation.set(.45, .55, 0);
    const r2 = new THREE.Mesh(PLANE_UNIT_GEO, mRing2); r2.rotation.set(-.55, -.40, Math.PI * .35);
    grp.add(r1, r2);

    const shardMats = [], shards = [];
    const nSh = heavy ? 10 : 5;
    for (let i = 0; i < nSh; i++) {
      const sm = glowMat(i % 2 ? '#ffffff' : pal.accent, .98);
      const smesh = new THREE.Mesh(SHARD_GEO, sm);
      smesh.userData = { ang: (i / nSh) * TAU + rand(-.2, .2), spd: rand(size * 1.4, size * 2.8), sz: rand(.13, heavy ? .28 : .20) };
      grp.add(smesh); shardMats.push(sm); shards.push(smesh);
    }

    addFx(grp, dur, (g, k) => {
      const e = easeOut(k), fade = 1 - k * k;
      const fs = size * (.85 + .95 * e);
      flare.scale.set(fs * .88, fs * .88, 1); flareG.scale.set(fs * 1.25, fs * 1.25, 1);
      mFlare.rotation = k * 2.2; mGlow.rotation = -k * 1.6;
      mFlare.opacity = 1.0 * (1 - Math.min(1, k * 1.15)); mGlow.opacity = .92 * fade;
      const rs = size * (.45 + 1.35 * e);
      r1.scale.set(rs, rs, 1); r1.rotation.z = k * 9;
      r2.scale.set(rs * .82, rs * .82, 1); r2.rotation.z = -k * 11;
      mRing1.opacity = .94 * fade; mRing2.opacity = .90 * fade;
      for (const sm of shards) {
        const u = sm.userData;
        sm.position.set(Math.cos(u.ang) * u.spd * e, Math.sin(u.ang) * u.spd * e, rand(-.12, .12));
        sm.rotation.set(k * 11, k * 8, k * 13);
        sm.scale.setScalar(u.sz * (1 - k * .68));
      }
      shardMats.forEach(m => m.opacity = .98 * fade);
    }, () => { freeRbxSpriteMat(mFlare, true); freeRbxSpriteMat(mGlow, true); freeTexGlowMat(mRing1); freeTexGlowMat(mRing2); shardMats.forEach(freeGlowMat); }, sc);
  }

  // 5) Sello cúbico magnético de agarre en la muñeca
  function hab2GrabLockFx(handPt, targetPt, col, sc = scene) {
    const pal = animePalette(col);
    const grp = new THREE.Group();
    grp.position.copy(handPt);
    const mRune = texGlowMat(HAB2_TEX.dragRune, '#ffffff', .98);
    const mSonic = texGlowMat(HAB2_TEX.sonicRing, pal.base, .94);
    const rA = new THREE.Mesh(PLANE_UNIT_GEO, mRune), rB = new THREE.Mesh(PLANE_UNIT_GEO, mSonic);
    rA.rotation.x = Math.PI / 2; rB.rotation.x = Math.PI / 2;
    grp.add(rA, rB);
    addFx(grp, .36, (g, k) => {
      const s = 2.15 - 1.35 * easeOut(k);
      const fade = 1 - k * k;
      rA.scale.set(s, s, 1); rA.rotation.z = k * 10;
      rB.scale.set(s * 1.35, s * 1.35, 1); rB.rotation.z = -k * 14;
      mRune.opacity = .98 * fade; mSonic.opacity = .94 * fade;
    }, () => { freeTexGlowMat(mRune); freeTexGlowMat(mSonic); }, sc);
    animeTether(handPt, targetPt, col, { dur: .38, segs: 9, jitter: .24, sc });
    animeTether(handPt, targetPt, pal.gold, { dur: .30, segs: 6, jitter: .14, sc });
  }

  // 6) PIEDRITAS FÍSICAS CON DOBLE REBOTE + HUMO DENSO VOLUMÉTRICO + SURCO EN TIERRA al arrastrar
  function hab2DragGroundFx(groundPos, backDir, col, o = {}) {
    const sc = o.sc || scene, sprint = !!o.sprint, sideOff = o.side || 0;
    const dBack = _aDir.copy(backDir).normalize();
    const gy0 = dep.groundAt(groundPos.x, groundPos.z, groundPos.y + .3);
    const pal = animePalette(col);
    const cfg = dep.getGFX_CFG();

    // A) Nubes espesas de humo volumétrico (capa oscura pesada en el suelo + capa clara ascendente)
    if (cfg.dust) {
      const nSmoke = o.smoke != null ? o.smoke : (sprint ? 7 : 4);
      for (let i = 0; i < nSmoke; i++) {
        const darkFloor = i % 2 === 0;
        const tint = darkFloor ? '#59616e' : (i % 3 === 1 ? '#b2becd' : '#e6edf6');
        const mat = rbxSpriteMat(HAB2_TEX.gustSmoke[i % 4], tint, darkFloor ? .90 : .80, false);
        mat.rotation = rand(0, TAU);
        const sp = new THREE.Sprite(mat);
        const sx0 = rand(sprint ? .72 : .48, sprint ? 1.25 : .78);
        const ox = groundPos.x + rand(-.46, .46) + dBack.x * rand(-.15, .40);
        const oy = gy0 + rand(.08, .30);
        const oz = groundPos.z + rand(-.46, .46) + dBack.z * rand(-.15, .40);
        const spdBack = rand(sprint ? 2.8 : 1.1, sprint ? 6.8 : 2.6);
        const lat = rand(-2.3, 2.3);
        const vx = dBack.x * spdBack - dBack.z * lat;
        const vz = dBack.z * spdBack + dBack.x * lat;
        const vy = darkFloor ? rand(.45, 1.35) : rand(1.15, sprint ? 2.95 : 1.75);
        const life = rand(.48, sprint ? .92 : .64);
        const rSp = rand(-4.5, 4.5);
        sp.position.set(ox, oy, oz); sp.scale.set(sx0, sx0, 1);
        addFx(sp, life, (obj, k) => {
          const e = easeOut(k);
          obj.position.set(ox + vx * life * e * .72, oy + vy * life * e * .76, oz + vz * life * e * .72);
          const scN = sx0 * (.95 + e * (sprint ? 2.45 : 1.75));
          obj.scale.set(scN, scN, 1);
          mat.map = HAB2_TEX.gustSmoke[Math.min(3, Math.floor(k * 4))];
          mat.rotation += rSp * .016;
          mat.opacity = (darkFloor ? .90 : .80) * (1 - k * k);
        }, () => freeRbxSpriteMat(mat, false), sc);
      }
    }

    // B) Piedritas y bloques de grava 3D volando hacia atrás/costados con doble rebote real
    const nRocks = o.rocks != null ? o.rocks : (sprint ? 12 : 6);
    const stoneColors = ['#292f3a', '#434c5e', '#1c2028', '#5e687a', '#353b47', '#717b8e'];
    const G_GRAV = 23.5;
    for (let i = 0; i < nRocks; i++) {
      const big = i % 4 === 0;
      const geo = i % 3 === 0 ? SHARD_GEO : ICO_UNIT_GEO;
      const rMat = rockMat(stoneColors[i % stoneColors.length], 1.0);
      const rm = new THREE.Mesh(geo, rMat);
      const sx = rand(big ? .18 : .09, big ? .30 : .18);
      const sy = rand(big ? .12 : .07, big ? .22 : .14);
      const sz = rand(big ? .16 : .09, big ? .28 : .17);
      const ox = groundPos.x + rand(-.42, .42);
      const oz = groundPos.z + rand(-.42, .42);
      const oy = gy0 + .06;
      const sideSign = (i % 2 ? 1 : -1) * rand(.75, sprint ? 4.4 : 2.3) + sideOff;
      const spdBack = rand(sprint ? 3.8 : 1.5, sprint ? 10.2 : 4.2);
      const vx = dBack.x * spdBack - dBack.z * sideSign;
      const vz = dBack.z * spdBack + dBack.x * sideSign;
      const vy0 = rand(sprint ? 3.6 : 2.0, sprint ? 7.2 : 3.6);
      const tHit1 = (2 * vy0) / G_GRAV;
      const vyBounce1 = vy0 * .44;
      const tHit2 = tHit1 + (2 * vyBounce1) / G_GRAV;
      const life = Math.max(.52, tHit2 + rand(.20, .38));
      const rx0 = rand(0, TAU), ry0 = rand(0, TAU), spinX = rand(9, 18), spinY = rand(7, 15);
      rm.position.set(ox, oy, oz); rm.scale.set(sx, sy, sz);
      addFx(rm, life, (obj, k) => {
        const t = k * life;
        let py;
        if (t < tHit1) {
          py = oy + vy0 * t - 0.5 * G_GRAV * t * t;
        } else if (t < tHit2) {
          const tb = t - tHit1;
          py = Math.max(gy0 + sy * .30, oy + vyBounce1 * tb - 0.5 * G_GRAV * tb * tb);
        } else {
          py = gy0 + sy * .30;
        }
        const damp = t < tHit1 ? 1.0 : t < tHit2 ? .72 : .55;
        obj.position.set(ox + vx * t * damp, py, oz + vz * t * damp);
        obj.rotation.set(rx0 + t * spinX, ry0 + t * spinY, t * 8);
        const fade = k > .74 ? (1 - (k - .74) / .26) : 1;
        obj.scale.set(sx * fade, sy * fade, sz * fade);
        rMat.opacity = fade;
      }, () => freeRockMat(rMat), sc);
    }

    // C) Chispas calientes dorado-cian por rozamiento fuerte contra el piso
    const nSparks = o.sparks != null ? o.sparks : (sprint ? 8 : 3);
    for (let i = 0; i < nSparks; i++) {
      const tint = i % 3 === 0 ? '#ffffff' : (i % 2 ? pal.gold : pal.accent);
      const sm = glowMat(tint, .98);
      const sp = new THREE.Mesh(NEEDLE_GEO, sm);
      const ox = groundPos.x + rand(-.32, .32), oy = gy0 + .08, oz = groundPos.z + rand(-.32, .32);
      const lat = rand(-2.8, 2.8), spd = rand(sprint ? 6.5 : 3.2, sprint ? 13.5 : 6.4);
      const vx = dBack.x * spd - dBack.z * lat, vz = dBack.z * spd + dBack.x * lat, vy = rand(1.6, 4.8);
      const life = rand(.18, .32);
      sp.position.set(ox, oy, oz);
      addFx(sp, life, (obj, k) => {
        const t = k * life;
        obj.position.set(ox + vx * t, oy + vy * t - 10 * t * t, oz + vz * t);
        obj.lookAt(obj.position.x + vx, obj.position.y + vy - 20 * t, obj.position.z + vz);
        obj.scale.set(1.05, 1.05, 1.5 + k * 1.6);
        sm.opacity = .98 * (1 - k);
      }, () => freeGlowMat(sm), sc);
    }
  }

  // 7) Lanzamiento corriendo: cañón de aire en espiral (5 aros dentados + lluvia de piedras y humo hacia adelante)
  function hab2ThrowLaunchFx(casterPos, throwOrigin, dir, col, o = {}) {
    const pal = animePalette(col);
    const d = _aDir.copy(dir).normalize();
    hab2SpiralThrust(throwOrigin, d, col, { len: 6.2, r: 1.25, dur: .38, rings: 5, heavy: true });
    hab2DragGroundFx(casterPos, d.clone().negate(), col, { sprint: true, smoke: 8, rocks: 14, sparks: 10 });
    hab2DragGroundFx(new V3(casterPos.x + d.x * 1.5, casterPos.y, casterPos.z + d.z * 1.5), d, col, { sprint: true, smoke: 5, rocks: 10, sparks: 8 });
    const grp = new THREE.Group();
    grp.position.copy(throwOrigin);
    grp.lookAt(_aLook.copy(throwOrigin).add(d));
    const mSonic = texGlowMat(HAB2_TEX.sonicRing, pal.base, .95);
    const mCore = texGlowMat(HAB2_TEX.dragRune, '#ffffff', .98);
    const halo = new THREE.Mesh(PLANE_UNIT_GEO, mSonic);
    const core = new THREE.Mesh(PLANE_UNIT_GEO, mCore);
    grp.add(halo, core);
    addFx(grp, .38, (g, k) => {
      const e = easeOut(k), fade = 1 - k * k;
      const scR = 1.5 + e * 3.8;
      halo.scale.set(scR, scR, 1); halo.rotation.z = k * 14;
      core.scale.set(scR * .72, scR * .72, 1); core.rotation.z = -k * 10;
      mSonic.opacity = .95 * fade; mCore.opacity = .98 * (1 - Math.min(1, k * 1.18));
    }, () => { freeTexGlowMat(mSonic); freeTexGlowMat(mCore); }, o.sc || scene);
  }

  // 8) Derrape paralelo de ambas botas al frenar + vaho cansado
  function hab2SlideBrakeFx(pos, dir, col, o = {}) {
    const back = _aDir.copy(dir).normalize().negate();
    if (o.exhale) {
      const sc = o.sc || scene, gy = dep.groundAt(pos.x, pos.z, pos.y + .3);
      for (let i = 0; i < 5; i++) {
        const mat = rbxSpriteMat(HAB2_TEX.gustSmoke[i % 4], '#e2eef8', .62, false);
        const sp = new THREE.Sprite(mat);
        const ox = pos.x + rand(-.18, .18), oy = gy + 1.38, oz = pos.z + rand(-.18, .18);
        const vx = dir.x * 1.1 + rand(-.35, .35), vz = dir.z * 1.1 + rand(-.35, .35), vy = rand(.55, 1.15);
        sp.position.set(ox, oy, oz); sp.scale.set(.34, .34, 1);
        addFx(sp, .52, (obj, k) => {
          const e = easeOut(k);
          obj.position.set(ox + vx * e, oy + vy * e * .55, oz + vz * e);
          const s = .34 + e * .62; obj.scale.set(s, s, 1);
          mat.map = HAB2_TEX.gustSmoke[Math.min(3, Math.floor(k * 4))];
          mat.opacity = .62 * (1 - k * k);
        }, () => freeRbxSpriteMat(mat, false), sc);
      }
      return;
    }
    const R = new V3(-dir.z, 0, dir.x).normalize();
    if (o.heavy) {
      for (const sgn of [-.24, .24]) {
        const bp = new V3(pos.x + R.x * sgn, pos.y, pos.z + R.z * sgn);
        hab2DragGroundFx(bp, back, col, { sprint: false, smoke: 4, rocks: 6, sparks: 2, side: sgn * 1.2 });
      }
    } else {
      hab2DragGroundFx(pos, back, col, { sprint: false, smoke: 3, rocks: 4, sparks: 2 });
    }
  }

  // ===== VFX EXCLUSIVOS HABILIDAD 3 (DANZA DEL CICLÓN) =====
  // 1) Torbellino turquesa ascendente de 3 cintas + sello de turbina en el suelo
  function hab3CycloneVortex(p, col, o = {}) {
    const pal = animePalette(col || '#38f5d2');
    const maxR = o.r || 3.1, hMax = o.h || 2.8, dur = o.dur || .88, sc = o.sc || scene;
    const gy = dep.groundAt(p.x, p.z, p.y + .4);
    const grp = new THREE.Group();
    grp.position.set(p.x, gy + .05, p.z);

    const mSeal = texGlowMat(HAB3_TEX.vortexSeal, pal.accent, .92);
    const seal = new THREE.Mesh(PLANE_UNIT_GEO, mSeal);
    seal.rotation.x = -Math.PI / 2; seal.position.y = .04;
    const mInk = texInkMat(HAB3_TEX.cycloneInk, pal.ink, .68);
    const mR1 = texGlowMat(HAB3_TEX.cycloneStrip, pal.base, .94);
    const mR2 = texGlowMat(HAB3_TEX.cycloneStrip, '#ffffff', .98);
    const mR3 = texGlowMat(HAB3_TEX.cycloneStrip, pal.gold, .86);
    const gRib = getCrescentGeo(.66, 1.0, 28, 0, Math.PI * 1.45, .20);
    const tInk = new THREE.Mesh(gRib, mInk);
    const t1 = new THREE.Mesh(gRib, mR1), t2 = new THREE.Mesh(gRib, mR2), t3 = new THREE.Mesh(gRib, mR3);
    t2.rotation.y = Math.PI * .7; t3.rotation.y = Math.PI * 1.3;
    grp.add(seal, tInk, t1, t2, t3);

    addFx(grp, dur, (g, k) => {
      const e = easeOut(k), fade = k > .78 ? (1 - (k - .78) / .22) : 1;
      seal.scale.set(maxR * (1.2 + .9 * e), maxR * (1.2 + .9 * e), 1);
      seal.rotation.z = k * 11.5;
      tInk.scale.set(maxR * .88, 1.5, maxR * .88); tInk.position.y = .22 + e * hMax * .35; tInk.rotation.y = k * 18.0;
      t1.scale.set(maxR * .84, 1.5, maxR * .84); t1.position.y = .22 + e * hMax * .35; t1.rotation.y = k * 18.0;
      t2.scale.set(maxR * .68, 1.7, maxR * .68); t2.position.y = .45 + e * hMax * .65; t2.rotation.y = Math.PI * .7 + k * 23.0;
      t3.scale.set(maxR * .52, 1.9, maxR * .52); t3.position.y = .72 + e * hMax * .95; t3.rotation.y = Math.PI * 1.3 + k * 28.0;
      mSeal.opacity = .92 * fade; mInk.opacity = .68 * fade; mR1.opacity = .94 * fade; mR2.opacity = .98 * fade; mR3.opacity = .86 * fade;
    }, () => { freeTexGlowMat(mSeal); freeTexInkMat(mInk); freeTexGlowMat(mR1); freeTexGlowMat(mR2); freeTexGlowMat(mR3); }, sc);
  }

  // 2) Arco de guadaña ciclónica 290° para los cortes giratorios
  function hab3WhirlBlade(f, col, o = {}) {
    const pal = animePalette(col || '#38f5d2');
    const r = o.r || 2.95, tilt = o.tilt || 0, dir = o.dir || 1, dur = o.dur || .26, sc = o.sc || scene;
    const lenAng = o.len || TAU * .78;
    const grp = new THREE.Group();
    grp.position.set(f.pos.x, f.pos.y + (o.y != null ? o.y : 1.15), f.pos.z);
    grp.rotation.order = 'YXZ';
    grp.rotation.y = f.yaw - Math.PI * .5;
    grp.rotation.z = tilt;

    const mInk = texInkMat(HAB3_TEX.cycloneInk, pal.ink, .74);
    const mMain = texGlowMat(HAB3_TEX.cycloneStrip, pal.base, .96);
    const mCore = texGlowMat(HAB3_TEX.cycloneStrip, '#ffffff', 1.0);
    const gArc = getCrescentGeo(.64, 1.0, 30, -lenAng * .5, lenAng, .12);
    const gInner = getCrescentGeo(.80, 1.0, 30, -lenAng * .46, lenAng * .92, .06);
    const inkM = new THREE.Mesh(gArc, mInk), mainM = new THREE.Mesh(gArc, mMain), coreM = new THREE.Mesh(gInner, mCore);
    grp.add(inkM, mainM, coreM);

    const fMats = [], feathers = [];
    for (let i = 0; i < 6; i++) {
      const fm = glowMat(i % 2 ? '#ffffff' : pal.accent, .96);
      const sm = new THREE.Mesh(SHARD_GEO, fm);
      sm.userData = { a: -lenAng * .4 + (i / 6) * lenAng * .85, rr: r * rand(.86, 1.18) };
      grp.add(sm); fMats.push(fm); feathers.push(sm);
    }

    addFx(grp, dur, (g, k) => {
      const snap = 1 - Math.pow(1 - Math.min(1, k * 3.2), 3);
      const ang = dir * (1 - snap) * -1.85;
      const scR = r * (.74 + .38 * easeOut(k));
      inkM.rotation.y = ang; inkM.scale.set(scR * 1.05, 1, scR * 1.05);
      mainM.rotation.y = ang; mainM.scale.set(scR, 1, scR);
      coreM.rotation.y = ang * 1.04; coreM.scale.set(scR * 1.03, 1, scR * 1.03);
      const fade = 1 - k * k;
      mInk.opacity = .74 * fade; mMain.opacity = .96 * fade; mCore.opacity = 1.0 * (1 - Math.min(1, k * 1.2));
      for (const sm of feathers) {
        const a = sm.userData.a + ang + k * dir * .75;
        sm.position.set(Math.cos(a) * sm.userData.rr, .05, Math.sin(a) * sm.userData.rr);
        sm.rotation.set(k * 9, -a, k * 6);
        sm.scale.set(.18 * (1 - k * .65), .08, .28 * (1 - k * .65));
      }
      fMats.forEach(m => m.opacity = .96 * fade);
    }, () => { freeTexInkMat(mInk); freeTexGlowMat(mMain); freeTexGlowMat(mCore); fMats.forEach(freeGlowMat); }, sc);
  }

  // 3) Onda sónica y destello de patada / estocada (100% exclusivo HAB3, sin reusar HAB2)
  function hab3CycloneCatch(p, dirOrCenter, col, o = {}) {
    const pal = animePalette(col || '#38f5d2'), sc = o.sc || scene;
    const isVecTarget = o.tether && dirOrCenter && dirOrCenter.isVector3;
    const d = _aDir.copy(isVecTarget ? dirOrCenter.clone().sub(p) : (dirOrCenter || new V3(0, 0, 1)));
    if (d.lengthSq() < 1e-4) d.set(0, 0, 1); else d.normalize();
    if (o.tether && dirOrCenter) animeTether(p, dirOrCenter, col || '#38f5d2', { dur: .30, segs: 8, jitter: .28, sc });

    const heavy = !!o.heavy, sz = o.size || (heavy ? 2.45 : 1.75), dur = o.dur || (heavy ? .30 : .22);
    const grp = new THREE.Group();
    grp.position.copy(p);
    grp.lookAt(_aLook.copy(p).add(d));

    const mRing = texGlowMat(HAB3_TEX.poleShockRing, '#ffffff', .98);
    const mSeal = texGlowMat(HAB3_TEX.vortexSeal, pal.base, .90);
    const ringM = new THREE.Mesh(PLANE_UNIT_GEO, mRing);
    const sealM = new THREE.Mesh(PLANE_UNIT_GEO, mSeal);
    const starM = new THREE.Mesh(STAR_GEO, glowMat(pal.accent, .96));
    grp.add(ringM, sealM, starM);

    const sMats = [], shards = [];
    for (let i = 0; i < (heavy ? 8 : 5); i++) {
      const sm = glowMat(i % 2 ? '#ffffff' : pal.base, .95);
      const m = new THREE.Mesh(SHARD_GEO, sm);
      const a = (i / (heavy ? 8 : 5)) * TAU + rand(-.22, .22);
      m.userData = { a, spd: rand(2.2, heavy ? 5.6 : 4.0) };
      grp.add(m); sMats.push(sm); shards.push(m);
    }

    addFx(grp, dur, (g, k) => {
      const e = easeOut(k), fade = 1 - k * k;
      const rSc = sz * (.42 + .95 * e);
      ringM.scale.set(rSc, rSc, 1); ringM.rotation.z = k * 8;
      sealM.scale.set(rSc * .78, rSc * .78, 1); sealM.rotation.z = -k * 10;
      const stSc = sz * (.95 - .65 * k);
      starM.scale.set(stSc, stSc, stSc * .3); starM.rotation.z = k * 5;
      mRing.opacity = .98 * fade; mSeal.opacity = .90 * fade; starM.material.opacity = .96 * fade;
      for (const m of shards) {
        const rr = e * m.userData.spd * sz * .48;
        m.position.set(Math.cos(m.userData.a) * rr, Math.sin(m.userData.a) * rr, e * (heavy ? 1.2 : .7));
        m.rotation.set(Math.PI * .5, 0, m.userData.a - Math.PI * .5);
        m.scale.set(.10 * (1 - k * .6), .10 * (1 - k * .6), .36 * (1 - k * .5));
      }
      sMats.forEach(m => m.opacity = .95 * fade);
    }, () => { freeTexGlowMat(mRing); freeTexGlowMat(mSeal); freeGlowMat(starM.material); sMats.forEach(freeGlowMat); }, sc);
  }

  // 4) Corona aérea sobre la lanza al cargar el remate o al arrancarla
  function hab3ApexHalo(p, col, sc = scene) {
    const pal = animePalette(col || '#38f5d2');
    const grp = new THREE.Group();
    grp.position.copy(p);
    const mSeal = texGlowMat(HAB3_TEX.vortexSeal, '#ffffff', .98);
    const mRing = texGlowMat(HAB3_TEX.poleShockRing, pal.base, .94);
    const sM = new THREE.Mesh(PLANE_UNIT_GEO, mSeal), rM = new THREE.Mesh(PLANE_UNIT_GEO, mRing);
    sM.rotation.x = Math.PI / 2; rM.rotation.x = Math.PI / 2;
    grp.add(sM, rM);
    addFx(grp, .28, (g, k) => {
      const e = easeOut(k);
      const scR = 2.6 - 1.55 * e;
      const fade = 1 - k * k;
      sM.scale.set(scR, scR, 1); sM.rotation.z = k * 14;
      rM.scale.set(scR * 1.25, scR * 1.25, 1); rM.rotation.z = -k * 11;
      mSeal.opacity = .98 * fade; mRing.opacity = .94 * fade;
    }, () => { freeTexGlowMat(mSeal); freeTexGlowMat(mRing); }, sc);
  }

  // 5) Cráter / onda de tierra al clavar lanza, arrancar lanza o rematar (exclusivo HAB3)
  function hab3GroundCrater(p, dir, col, o = {}) {
    const pal = animePalette(col || '#38f5d2');
    const maxR = o.r || 3.4, dur = o.dur || .52, sc = o.sc || scene;
    const gy = dep.groundAt(p.x, p.z, p.y + .4);
    const gp = new V3(p.x, gy + .06, p.z);
    if (!o.noCrack) crackDecal(gp, maxR * .78);
    animeDustRing(gp, o.noCrack ? 5 : 9, maxR * .75, '#dce8f5');

    const grp = new THREE.Group();
    grp.position.copy(gp);
    const mSeal = texGlowMat(HAB3_TEX.vortexSeal, pal.base, .96);
    const mRing = texGlowMat(HAB3_TEX.poleShockRing, '#ffffff', .98);
    const seal = new THREE.Mesh(PLANE_UNIT_GEO, mSeal); seal.rotation.x = -Math.PI / 2;
    const ring = new THREE.Mesh(PLANE_UNIT_GEO, mRing); ring.rotation.x = -Math.PI / 2; ring.position.y = .04;
    const gWind = getCrescentGeo(.78, 1.0, 28, 0, Math.PI * 1.65, .26);
    const mWind = texGlowMat(HAB3_TEX.cycloneStrip, pal.accent, .90);
    const wind = new THREE.Mesh(gWind, mWind); wind.position.y = .20;
    grp.add(seal, ring, wind);

    // Piedritas físicas exclusivas saltando del impacto
    const nRocks = o.rocks != null ? o.rocks : (o.noCrack ? 5 : 10);
    const rocks = [], rockMats = [];
    for (let i = 0; i < nRocks; i++) {
      const a = (i / Math.max(1, nRocks)) * TAU + rand(-.3, .3);
      const rm = new THREE.MeshBasicMaterial({ color: i % 3 ? '#566474' : '#384452' });
      const rk = new THREE.Mesh(BOX_UNIT_GEO, rm);
      const sz = rand(.10, .20);
      rk.userData = { vx: Math.cos(a) * rand(2.2, maxR * 1.4), vy: rand(3.2, 6.2), vz: Math.sin(a) * rand(2.2, maxR * 1.4), sz };
      rk.scale.set(sz, sz * .8, sz);
      grp.add(rk); rocks.push(rk); rockMats.push(rm);
    }

    addFx(grp, dur, (g, k) => {
      const e = easeOut(k), fade = 1 - k * k;
      const rs = 1.1 + maxR * 1.45 * e;
      seal.scale.set(rs, rs, 1); seal.rotation.z = k * 9;
      ring.scale.set(rs * .92, rs * .92, 1); ring.rotation.z = -k * 12;
      wind.scale.set(rs * .48, 1.25, rs * .48); wind.position.y = .15 + e * 1.85; wind.rotation.y = k * 14;
      mSeal.opacity = .96 * fade; mRing.opacity = .98 * (1 - Math.min(1, k * 1.18)); mWind.opacity = .90 * fade;
      const tSec = k * dur;
      for (const rk of rocks) {
        const d = rk.userData;
        rk.position.set(d.vx * tSec, Math.max(.04, d.vy * tSec - 6.5 * tSec * tSec), d.vz * tSec);
        rk.rotation.set(tSec * 9, tSec * 7, tSec * 11);
        rk.scale.setScalar(d.sz * (1 - k * .55));
      }
    }, () => { freeTexGlowMat(mSeal); freeTexGlowMat(mRing); freeTexGlowMat(mWind); rockMats.forEach(m => m.dispose()); }, sc);
  }

  // --- VFX EXCLUSIVOS HABILIDAD 4: Lanza Meteórica desde el Cielo (Picado del Dragón) ---
  function hab4JumpHalo(p, col = '#38e8ff', o = {}) {
    const sc = o.scene || scene;
    const gy = dep.groundAt(p.x, p.z, p.y + .2);
    const pal = animePalette(col);
    const grp = new THREE.Group();
    grp.position.set(p.x, gy + .06, p.z);

    const mRune = texGlowMat(HAB4_TEX.meteorRune, pal.mid, .92);
    const rune = new THREE.Mesh(PLANE_UNIT_GEO, mRune);
    rune.rotation.x = -Math.PI / 2;
    grp.add(rune);

    const mCrown = texGlowMat(HAB4_TEX.meteorBlastRing, '#ffffff', .95);
    const crown = new THREE.Mesh(PLANE_UNIT_GEO, mCrown);
    crown.rotation.x = -Math.PI / 2;
    grp.add(crown);

    const mTube = glowMat(pal.core, .58);
    const tube = new THREE.Mesh(CYL_UNIT_GEO, mTube);
    tube.position.y = .45;
    grp.add(tube);

    animeDustRing(p, 7, 1.85, pal.core);
    addFx(grp, .34, (g, k) => {
      const e = easeOut(k), fade = 1 - k * k;
      const s = .95 + 2.45 * e;
      rune.scale.set(s, s, 1); rune.rotation.z = k * 5.2;
      crown.scale.set(s * 1.15, s * 1.15, 1); crown.rotation.z = -k * 6.5;
      tube.scale.set(.58 + .85 * e, .9 + 1.55 * e, .58 + .85 * e);
      tube.position.y = .45 + .85 * e;
      mRune.opacity = .92 * fade; mCrown.opacity = .95 * (1 - Math.min(1, k * 1.25)); mTube.opacity = .58 * fade;
    }, () => { freeTexGlowMat(mRune); freeTexGlowMat(mCrown); freeGlowMat(mTube); }, sc);
  }

  function hab4AirCharge(p, col = '#38e8ff', dur = .28, o = {}) {
    const sc = o.scene || scene;
    const pal = animePalette(col);
    const grp = new THREE.Group();
    grp.position.copy(p);
    if (o.aimDir) grp.lookAt(p.clone().add(o.aimDir));

    const mSealA = texGlowMat(HAB4_TEX.meteorRune, '#ffd86b', .96);
    const sealA = new THREE.Mesh(PLANE_UNIT_GEO, mSealA);
    sealA.position.z = -.25;
    grp.add(sealA);

    const mSealB = texGlowMat(HAB4_TEX.meteorRune, pal.mid, .92);
    const sealB = new THREE.Mesh(PLANE_UNIT_GEO, mSealB);
    sealB.position.z = .18;
    grp.add(sealB);

    const mCore = glowMat('#ffffff', .95);
    const core = new THREE.Mesh(ICO_UNIT_GEO, mCore);
    grp.add(core);

    addFx(grp, dur, (g, k) => {
      const pulse = 1 + .22 * Math.sin(k * Math.PI * 5);
      const shrink = 1.65 - .85 * k;
      sealA.scale.set(shrink * pulse, shrink * pulse, 1); sealA.rotation.z = k * 12;
      sealB.scale.set((shrink * .72) * pulse, (shrink * .72) * pulse, 1); sealB.rotation.z = -k * 16;
      const cs = .16 + .24 * k;
      core.scale.setScalar(cs);
      mSealA.opacity = .96 * Math.min(1, (1 - k) * 2.2);
      mSealB.opacity = .92 * Math.min(1, (1 - k) * 2.2);
      mCore.opacity = .95 * Math.min(1, (1 - k) * 2.5);
    }, () => { freeTexGlowMat(mSealA); freeTexGlowMat(mSealB); freeGlowMat(mCore); }, sc);
  }

  function hab4TargetMark(gp, col = '#38e8ff', rad = 3.8, dur = .32, o = {}) {
    const sc = o.scene || scene;
    const gy = dep.groundAt(gp.x, gp.z, gp.y + .2);
    const pal = animePalette(col);
    const grp = new THREE.Group();
    grp.position.set(gp.x, gy + .05, gp.z);

    const mRing = texGlowMat(HAB4_TEX.meteorRune, pal.mid, .86);
    const ring = new THREE.Mesh(PLANE_UNIT_GEO, mRing);
    ring.rotation.x = -Math.PI / 2;
    ring.scale.setScalar(rad * 1.45);
    grp.add(ring);

    const mWarn = glowMat('#ffd86b', .82);
    const warn = new THREE.Mesh(WARN_RING_GEO, mWarn);
    warn.rotation.x = -Math.PI / 2;
    warn.scale.setScalar(rad * .92);
    grp.add(warn);

    addFx(grp, dur, (g, k) => {
      const lock = 1.15 - .22 * k;
      ring.scale.setScalar(rad * 1.45 * lock);
      ring.rotation.z = k * 8.5;
      warn.scale.setScalar(rad * (.92 + .12 * Math.sin(k * Math.PI * 4)));
      const fade = k > .82 ? (1 - k) / .18 : 1;
      mRing.opacity = .86 * fade;
      mWarn.opacity = .82 * fade;
    }, () => { freeTexGlowMat(mRing); freeGlowMat(mWarn); }, sc);
  }

  function hab4MeteorTrail(p, dir, col = '#38e8ff', len = 3.6, o = {}) {
    const sc = o.scene || scene;
    const pal = animePalette(col);
    const grp = new THREE.Group();
    grp.position.copy(p);
    const d = dir.clone().normalize();
    grp.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d);

    const mInk = texInkMat(HAB4_TEX.meteorStreak, '#071222', .74);
    const mA = texGlowMat(HAB4_TEX.meteorStreak, pal.mid, .96);
    const mB = texGlowMat(HAB4_TEX.meteorStreak, '#ffd86b', .92);
    const finInk = new THREE.Mesh(PLANE_UNIT_GEO, mInk);
    finInk.scale.set(len * 1.12, len * .38, 1);
    const finA = new THREE.Mesh(PLANE_UNIT_GEO, mA);
    finA.scale.set(len, len * .30, 1);
    const finB = new THREE.Mesh(PLANE_UNIT_GEO, mB);
    finB.rotation.x = Math.PI / 2;
    finB.scale.set(len * .95, len * .26, 1);
    grp.add(finInk, finA, finB);

    addFx(grp, .14, (g, k) => {
      const f = 1 - k;
      g.scale.set(1 + k * .25, f, f);
      mInk.opacity = .74 * f; mA.opacity = .96 * f; mB.opacity = .92 * f;
    }, () => { freeTexInkMat(mInk); freeTexGlowMat(mA); freeTexGlowMat(mB); }, sc);
  }

  function hab4MeteorExplosion(gp, col = '#38e8ff', rad = 3.8, o = {}) {
    const sc = o.scene || scene;
    const gy = dep.groundAt(gp.x, gp.z, gp.y + .2);
    const p0 = new THREE.Vector3(gp.x, gy + .06, gp.z);
    const pal = animePalette(col);
    const grp = new THREE.Group();
    grp.position.copy(p0);

    const mBeam = glowMat('#ffffff', .98);
    const beam = new THREE.Mesh(CYL_UNIT_GEO, mBeam);
    beam.position.y = 5.5;
    grp.add(beam);

    const mAura = glowMat(pal.mid, .82);
    const aura = new THREE.Mesh(CYL_UNIT_GEO, mAura);
    aura.position.y = 4.6;
    grp.add(aura);

    const mRune = texGlowMat(HAB4_TEX.meteorRune, '#ffd86b', .96);
    const rune = new THREE.Mesh(PLANE_UNIT_GEO, mRune);
    rune.rotation.x = -Math.PI / 2;
    grp.add(rune);

    const mBlast = texGlowMat(HAB4_TEX.meteorBlastRing, pal.core, .98);
    const blast = new THREE.Mesh(PLANE_UNIT_GEO, mBlast);
    blast.rotation.x = -Math.PI / 2;
    grp.add(blast);

    const mInk = texInkMat(HAB4_TEX.meteorBlastRing, '#071224', .78);
    const ink = new THREE.Mesh(PLANE_UNIT_GEO, mInk);
    ink.rotation.x = -Math.PI / 2;
    ink.position.y = -.02;
    grp.add(ink);

    const mDome = glowMat(pal.mid, .72);
    const dome = new THREE.Mesh(ICO_UNIT_GEO, mDome);
    grp.add(dome);

    const rocks = [], rockMats = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU + rand(-.22, .22);
      const rm = new THREE.MeshBasicMaterial({ color: i % 4 === 0 ? '#ffd86b' : (i % 2 ? '#506173' : '#2f3d4b') });
      const rk = new THREE.Mesh(BOX_UNIT_GEO, rm);
      const sz = rand(.14, .28);
      rk.userData = { vx: Math.cos(a) * rand(3.5, rad * 2.1), vy: rand(4.8, 9.8), vz: Math.sin(a) * rand(3.5, rad * 2.1), sz };
      rk.scale.set(sz, sz * .82, sz);
      grp.add(rk); rocks.push(rk); rockMats.push(rm);
    }

    crackDecal(p0, rad * 1.15);
    animeDustRing(p0, 14, rad * 1.25, pal.core);
    burst(new THREE.Vector3(p0.x, p0.y + .45, p0.z), 18, '#ffd86b', 9.5, .48, .12, 0, sc);

    const dur = .62;
    addFx(grp, dur, (g, k) => {
      const e = easeOut(k), fade = 1 - k * k;
      const bs = rad * 2.35 * e;
      blast.scale.set(bs, bs, 1); blast.rotation.z = k * 7.5;
      ink.scale.set(bs * 1.08, bs * 1.08, 1); ink.rotation.z = k * 7.5;
      rune.scale.set(rad * (1.2 + 1.15 * e), rad * (1.2 + 1.15 * e), 1); rune.rotation.z = -k * 6.0;
      const bw = rad * .42 * (1 - k * .65);
      beam.scale.set(Math.max(.08, bw), 11 * (1 + k * .5), Math.max(.08, bw));
      aura.scale.set(Math.max(.14, bw * 1.85), 9.2 * (1 + k * .35), Math.max(.14, bw * 1.85));
      dome.scale.set(rad * .95 * e, rad * .55 * e, rad * .95 * e);
      mBeam.opacity = .98 * Math.max(0, 1 - k * 1.65);
      mAura.opacity = .82 * Math.max(0, 1 - k * 1.45);
      mBlast.opacity = .98 * fade;
      mInk.opacity = .78 * Math.max(0, 1 - k * 1.25);
      mRune.opacity = .96 * fade;
      mDome.opacity = .72 * Math.max(0, 1 - k * 1.4);
      const tSec = k * dur;
      for (const rk of rocks) {
        const d = rk.userData;
        rk.position.set(d.vx * tSec, Math.max(.06, d.vy * tSec - 9.2 * tSec * tSec), d.vz * tSec);
        rk.rotation.set(tSec * 10, tSec * 8, tSec * 12);
        rk.scale.setScalar(d.sz * (1 - k * .48));
      }
    }, () => {
      freeGlowMat(mBeam); freeGlowMat(mAura); freeTexGlowMat(mRune);
      freeTexGlowMat(mBlast); freeTexInkMat(mInk); freeGlowMat(mDome);
      rockMats.forEach(m => m.dispose());
    }, sc);
  }

  // --- VFX EXCLUSIVOS VARIANTE 4->1: Picado Relámpago (Fusión de Sello Meteórico + Rayo Dragón) ---
  function hab4ComboSlam(gp, col = '#38e8ff', rad = 4.1, o = {}) {
    const sc = o.scene || scene;
    const gy = dep.groundAt(gp.x, gp.z, gp.y + .2);
    const p0 = new THREE.Vector3(gp.x, gy + .06, gp.z);
    const pal = animePalette(col);
    const grp = new THREE.Group();
    grp.position.copy(p0);

    const mRune = texGlowMat(HAB4_TEX.meteorRune, '#ffd86b', .96);
    const rune = new THREE.Mesh(PLANE_UNIT_GEO, mRune);
    rune.rotation.x = -Math.PI / 2;
    grp.add(rune);

    const mBlast = texGlowMat(HAB4_TEX.meteorBlastRing, '#6ef3ff', .98);
    const blast = new THREE.Mesh(PLANE_UNIT_GEO, mBlast);
    blast.rotation.x = -Math.PI / 2;
    grp.add(blast);

    const mInk = texInkMat(HAB4_TEX.meteorBlastRing, '#06101e', .76);
    const ink = new THREE.Mesh(PLANE_UNIT_GEO, mInk);
    ink.rotation.x = -Math.PI / 2;
    ink.position.y = -.02;
    grp.add(ink);

    const mPillar = glowMat('#9ef9ff', .94);
    const pillar = new THREE.Mesh(CYL_UNIT_GEO, mPillar);
    pillar.position.y = 4.2;
    grp.add(pillar);

    const mWarn = glowMat('#ffd86b', .88);
    const warn = new THREE.Mesh(WARN_RING_GEO, mWarn);
    warn.rotation.x = -Math.PI / 2;
    grp.add(warn);

    crackDecal(p0, rad * 1.12);
    animeDustRing(p0, 12, rad * 1.15, '#7ef6ff');
    burst(new THREE.Vector3(p0.x, p0.y + .35, p0.z), 16, '#ffd86b', 9.0, .44, .10, 0, sc);
    for (let i = 0; i < 4; i++) {
      const ang = i * (TAU * .25) + .35;
      animeLightning(
        new THREE.Vector3(p0.x, p0.y + .18, p0.z),
        new THREE.Vector3(p0.x + Math.cos(ang) * rad * .88, p0.y + 3.1, p0.z + Math.sin(ang) * rad * .88),
        i % 2 ? '#ffd86b' : '#8cf6ff',
        { dur: .24, segs: 8, thick: .034, branches: 1, scene: sc }
      );
    }

    const dur = .54;
    addFx(grp, dur, (g, k) => {
      const e = easeOut(k), fade = 1 - k * k;
      const bs = rad * 2.25 * e;
      blast.scale.set(bs, bs, 1); blast.rotation.z = k * 8.2;
      ink.scale.set(bs * 1.08, bs * 1.08, 1); ink.rotation.z = k * 8.2;
      rune.scale.set(rad * (1.1 + 1.18 * e), rad * (1.1 + 1.18 * e), 1); rune.rotation.z = -k * 7.0;
      warn.scale.setScalar(rad * (.95 + .85 * e));
      const pw = rad * .28 * (1 - k * .65);
      pillar.scale.set(Math.max(.06, pw), 8.5 * (1 + k * .4), Math.max(.06, pw));
      mBlast.opacity = .98 * fade;
      mInk.opacity = .76 * Math.max(0, 1 - k * 1.3);
      mRune.opacity = .96 * fade;
      mWarn.opacity = .88 * fade;
      mPillar.opacity = .94 * Math.max(0, 1 - k * 1.75);
    }, () => {
      freeTexGlowMat(mRune); freeTexGlowMat(mBlast); freeTexInkMat(mInk);
      freeGlowMat(mPillar); freeGlowMat(mWarn);
    }, sc);
  }

  function hab4ComboFinisher(p, dir, col = '#6ef3ff', o = {}) {
    const sc = o.scene || scene;
    const d = dir.clone().normalize();
    const grp = new THREE.Group();
    grp.position.copy(p);
    grp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d);

    const mCore = glowMat('#ffffff', .98);
    const core = new THREE.Mesh(CYL_UNIT_GEO, mCore);
    core.rotation.x = Math.PI / 2;
    core.position.z = 1.6;
    grp.add(core);

    const mGold = glowMat('#ffd86b', .84);
    const gold = new THREE.Mesh(CYL_UNIT_GEO, mGold);
    gold.rotation.x = Math.PI / 2;
    gold.position.z = 1.45;
    grp.add(gold);

    const mSeal = texGlowMat(HAB4_TEX.meteorRune, '#6ef3ff', .94);
    const seal = new THREE.Mesh(PLANE_UNIT_GEO, mSeal);
    seal.position.z = .35;
    grp.add(seal);

    animeLightning(
      new THREE.Vector3(p.x, p.y + 12.5, p.z),
      p.clone(),
      '#9ef9ff',
      { dur: .28, segs: 11, thick: .048, branches: 2, scene: sc }
    );
    burst(p.clone(), 16, '#ffd86b', 9.2, .45, .08, 0, sc);

    addFx(grp, .42, (g, k) => {
      const e = easeOut(k), fade = 1 - k * k;
      const w = Math.max(.05, .58 * (1 - k * .65));
      core.scale.set(w, 4.8 * (.5 + .7 * e), w);
      gold.scale.set(w * 1.65, 4.2 * (.5 + .7 * e), w * 1.65);
      const ss = 1.45 + 2.4 * e;
      seal.scale.set(ss, ss, 1); seal.rotation.z = k * 9.5;
      mCore.opacity = .98 * fade;
      mGold.opacity = .84 * fade;
      mSeal.opacity = .94 * fade;
    }, () => { freeGlowMat(mCore); freeGlowMat(mGold); freeTexGlowMat(mSeal); }, sc);
  }

  return {
    Parts, PS, emit, burst,
    FX, removeFx, addFx, updateFx, ADD, glowMat,
    ringAt, sphereFlash, slashLine, STAR_GEO, impactStar, arcSlash,
    ghost, warnCircle, fireColumn, iceSpikes, iceBlock,
    IMPACT, impactFrame, SPARK_GEO, sparkLines, CRACK_TEX, crackDecal,
    AURA_TEX, updateAura, lightColumn, copiesAround, screenFlash, shakeFrom,
    DN, toScreen, popText, comicPop, updateNums,
    CONTACT_SHADOW_TEX, CONTACT_SHADOW_MAT, updateContactShadow,
    AURA_GEO, updateAwakeningAura, animeDustRing, animeDashSmoke,
    animeSlash, animePierce, animeNeedles, animeHitFlare, animeSparkles, animeSigilFlash, animeVortex, animeSlam, animeTether, animeDashBurst,
    animeLightning, animeEyeGlint, animeGroundSeal, animeFloatingRocks, animeMegaShockwave, animeImpactSequence, animeSpearRibbon,
    hab2WindGuard, hab2SpiralThrust, hab2RazorCross, hab2ImpactPrism, hab2GrabLockFx, hab2DragGroundFx, hab2ThrowLaunchFx, hab2SlideBrakeFx,
    hab3CycloneVortex, hab3WhirlBlade, hab3CycloneCatch, hab3ApexHalo, hab3GroundCrater,
    hab4JumpHalo, hab4AirCharge, hab4TargetMark, hab4MeteorTrail, hab4MeteorExplosion,
    hab4ComboSlam, hab4ComboFinisher
  };
};
