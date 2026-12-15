/* =============================================================================
   VFX 3D VOLUMÉTRICOS ESTILO ANIME / TSB BATTLEGROUNDS — js/graficos/vfx_3d_anime.js
   -----------------------------------------------------------------------------
   Mallas 3D volumétricas + shaders GLSL cel-shaded Fresnel con contraste anime
   (funciona con la firma real de addFx(obj, dur, (obj, k) => ...)):
     - awakenBurst3D(pos, col, o)   : domo cel-shaded + flash central + 6 hélices + 3 aros + 12 púas 3D + losas
     - sonicCone3D(pos, dir, col, o): doble cono Mach 3D + 2 anillos de ruptura + agujas 3D
     - vortexCharge3D(pos, col, o)  : ciclón 3D + 3 hélices cerrándose + rocas levitando
     - slashArc3D(pos, yaw, col, o) : tajo 3D multicapa (filo blanco + cola cel-shaded + borde contraste)
     - pillar3D(pos, col, o)        : pilar 3D triple capa + 2 espirales subiendo al cielo
     - breathPuff3D(pos, dir, o)    : bocanadas de vapor 3D suaves para jadeos
   ============================================================================= */
window.CF_GRAFICOS = window.CF_GRAFICOS || {};
window.CF_GRAFICOS.crearVfx3D = function (D) {
  const { scene, addFx } = D;
  const T3 = window.THREE;
  const V3 = D.V3 || T3.Vector3;
  const groundAt = D.groundAt || (() => 0);
  const TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const shared = g => { g.userData.shared = true; return g; };

  // Geometrías base compartidas (userData.shared = true para que removeFx no las destruya)
  const GEO = {
    dome: shared(new T3.SphereGeometry(1, 28, 20, 0, TAU, 0, Math.PI * .58)),
    sphere: shared(new T3.SphereGeometry(1, 20, 16)),
    cone: shared(new T3.ConeGeometry(1, 2.5, 28, 1, true)),
    spike: shared(new T3.ConeGeometry(.14, 2.2, 6)),
    torus: shared(new T3.TorusGeometry(1, .072, 10, 40)),
    vortex: shared(new T3.CylinderGeometry(1.75, .52, 3.2, 28, 1, true)),
    pillar: shared(new T3.CylinderGeometry(.95, 1.25, 1, 24, 1, true)),
    pillarCore: shared(new T3.CylinderGeometry(.36, .48, 1, 14, 1, true)),
    slab: shared(new T3.BoxGeometry(.65, .20, .52)),
    rock: shared(new T3.DodecahedronGeometry(.30, 0)),
    puff: shared(new T3.IcosahedronGeometry(.15, 1)),
    needle: shared(new T3.CylinderGeometry(.015, .045, 1.35, 5)),
  };
  GEO.cone.rotateX(Math.PI * .5);
  GEO.spike.rotateX(Math.PI * .5);
  GEO.spike.translate(0, 0, 1.1);
  GEO.torus.rotateX(Math.PI * .5);
  GEO.vortex.translate(0, 1.6, 0);
  GEO.pillar.translate(0, .5, 0);
  GEO.pillarCore.translate(0, .5, 0);
  GEO.needle.rotateX(Math.PI * .5);

  function makeHelixGeo(turns = 1.75, height = 5.4, r0 = .65, r1 = 2.9, width = .36, segs = 42) {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const a = u * turns * TAU;
      const r = r0 + (r1 - r0) * (u ** .82);
      const y = u * height;
      const w = width * Math.sin(u * Math.PI) ** .8;
      const cx = Math.cos(a) * r, cz = Math.sin(a) * r;
      pos.push(cx, y - w * .5, cz, cx, y + w * .5, cz);
      uv.push(u, 0, u, 1);
      if (i < segs) {
        const b = i * 2;
        idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const g = new T3.BufferGeometry();
    g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return shared(g);
  }
  GEO.helix = makeHelixGeo();
  GEO.tallHelix = makeHelixGeo(2.6, 15.0, 1.1, 1.85, .52, 56);

  function makeSlashGeo(r = 2.45, span = Math.PI * 1.05, wMax = .82, segs = 32) {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const a = (u - .5) * span;
      const taper = Math.sin(u * Math.PI) ** .72;
      const rIn = r - wMax * taper;
      const ca = Math.cos(a), sa = Math.sin(a);
      pos.push(sa * rIn, 0, ca * rIn, sa * r, 0, ca * r);
      uv.push(u, 0, u, 1);
      if (i < segs) {
        const b = i * 2;
        idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const g = new T3.BufferGeometry();
    g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return shared(g);
  }
  GEO.slash = makeSlashGeo();

  // Shader GLSL Anime Cel-Fresnel con grietas de energía (estilo TSB / Jujutsu Kaisen)
  function animeEnergyMat(col, { streaks = 12.0, speed = 6.0, fresnelPow = 1.75, opacity = .96, twist = 7.0 } = {}) {
    return new T3.ShaderMaterial({
      uniforms: {
        uColor: { value: new T3.Color(col) },
        uTime: { value: 0 },
        uAlpha: { value: opacity },
        uStreaks: { value: streaks },
        uSpeed: { value: speed },
        uFresnel: { value: fresnelPow },
        uTwist: { value: twist },
      },
      vertexShader: `
        varying vec2 vUv; varying vec3 vNorm; varying vec3 vView;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNorm = normalize(normalMatrix * normal);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform vec3 uColor; uniform float uTime; uniform float uAlpha;
        uniform float uStreaks; uniform float uSpeed; uniform float uFresnel; uniform float uTwist;
        varying vec2 vUv; varying vec3 vNorm; varying vec3 vView;
        void main() {
          float ndv = abs(dot(normalize(vNorm), normalize(vView)));
          float fres = pow(1.0 - ndv, uFresnel);
          // Bandas cel-shaded anime afiladas (no borrosas)
          float w1 = sin(vUv.x * uStreaks * 6.2831 - uTime * uSpeed + vUv.y * uTwist);
          float w2 = sin(vUv.x * (uStreaks * 1.7) * 6.2831 + uTime * (uSpeed * 0.7) - vUv.y * (uTwist * 1.4));
          float band = smoothstep(0.05, 0.55, 0.5 + 0.35 * w1 + 0.25 * w2);
          float rimCel = smoothstep(0.28, 0.72, fres);
          float edgeY = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.74, vUv.y);
          float energy = clamp(rimCel * 1.12 + band * 0.56, 0.0, 1.0) * edgeY;
          float hotCore = smoothstep(0.55, 0.90, fres * 0.88 + band * 0.42);
          vec3 rgb = mix(uColor * 1.15, vec3(1.28), hotCore);
          gl_FragColor = vec4(rgb, energy * uAlpha);
        }`,
      transparent: true,
      depthWrite: false,
      side: T3.DoubleSide,
      blending: T3.AdditiveBlending,
    });
  }

  // Shader GLSL para cintas 3D Sakuga (filo blanco + cola eléctrica nítida)
  function sakugaRibbonMat(col, { opacity = .98, ink = false } = {}) {
    return new T3.ShaderMaterial({
      uniforms: {
        uColor: { value: new T3.Color(col) },
        uTime: { value: 0 },
        uAlpha: { value: opacity },
      },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform vec3 uColor; uniform float uTime; uniform float uAlpha;
        varying vec2 vUv;
        void main() {
          float head = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.80, vUv.x);
          float body = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.90, vUv.y);
          float lead = smoothstep(0.58, 0.94, vUv.y);
          float streak = smoothstep(-0.2, 0.65, sin(vUv.x * 28.0 - uTime * 22.0 + vUv.y * 6.0));
          float mask = head * body * (0.62 + 0.38 * streak);
          vec3 rgb = mix(uColor * 1.18, vec3(1.30), lead * 0.92);
          gl_FragColor = vec4(rgb, mask * uAlpha);
        }`,
      transparent: true,
      depthWrite: false,
      side: T3.DoubleSide,
      blending: ink ? T3.NormalBlending : T3.AdditiveBlending,
    });
  }

  // ===========================================================================
  // 1) AWAKEN BURST 3D — Estallido 3D épico estilo TSB / Jujutsu Kaisen
  // ===========================================================================
  function awakenBurst3D(pos, col = '#38c8ff', o = {}) {
    const sc = o.scale || 1.0;
    const dur = o.dur || .92;
    const gp = new V3(pos.x, pos.y, pos.z);

    // 1A) Flash esférico central instantáneo (núcleo blanco cegador)
    const coreMat = new T3.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .95, blending: T3.AdditiveBlending, depthWrite: false });
    const core = new T3.Mesh(GEO.sphere, coreMat);
    core.position.set(gp.x, gp.y + 1.15 * sc, gp.z);
    addFx(core, dur * .38, (m, k) => {
      const e = 1 - Math.pow(1 - k, 3);
      m.scale.setScalar((.45 + e * 3.1) * sc);
      coreMat.opacity = (1 - k * k) * .92;
    }, () => coreMat.dispose());

    // 1B) Domo cel-shaded Fresnel 3D expansivo con grietas de energía
    const domeMat = animeEnergyMat(col, { streaks: 14, speed: 9, fresnelPow: 1.65, opacity: .95, twist: 8.5 });
    const dome = new T3.Mesh(GEO.dome, domeMat);
    dome.position.set(gp.x, gp.y + .05, gp.z);
    addFx(dome, dur, (m, k) => {
      const e = 1 - Math.pow(1 - k, 2.8);
      m.scale.set((.55 + e * 6.4) * sc, (.45 + e * 4.5) * sc, (.55 + e * 6.4) * sc);
      m.rotation.y = k * 3.4;
      domeMat.uniforms.uTime.value = k * dur;
      domeMat.uniforms.uAlpha.value = (1 - k * k) * .95;
    }, () => domeMat.dispose());

    // 1C) 6 Cintas helicoidales 3D girando y subiendo rápido alrededor del cuerpo
    for (let i = 0; i < 6; i++) {
      const hMat = sakugaRibbonMat(i % 2 === 0 ? col : '#ffffff', { opacity: .96 });
      const h = new T3.Mesh(GEO.helix, hMat);
      h.position.set(gp.x, gp.y + .06, gp.z);
      const a0 = (i / 6) * TAU;
      addFx(h, dur * 1.08, (m, k) => {
        const e = 1 - Math.pow(1 - k, 2.2);
        m.scale.set((.55 + e * 1.65) * sc, (.65 + e * 1.35) * sc, (.55 + e * 1.65) * sc);
        m.rotation.y = a0 + k * (7.2 + (i % 3) * 1.1);
        m.position.y = gp.y + .06 + e * 1.6 * sc;
        hMat.uniforms.uTime.value = k * dur;
        hMat.uniforms.uAlpha.value = (1 - k * k) * .96;
      }, () => hMat.dispose());
    }

    // 1D) 3 Anillos torus 3D (1 horizontal de suelo + 2 cruzados diagonales estilo anime)
    const tilts = [[0, 0], [.42, -.30], [-.38, .35]];
    for (let i = 0; i < 3; i++) {
      const rMat = new T3.MeshBasicMaterial({ color: i === 0 ? '#ffffff' : col, transparent: true, opacity: .96, blending: T3.AdditiveBlending, depthWrite: false });
      const ring = new T3.Mesh(GEO.torus, rMat);
      ring.position.set(gp.x, gp.y + (i === 0 ? .22 : 1.05) * sc, gp.z);
      ring.rotation.x = tilts[i][0];
      ring.rotation.z = tilts[i][1];
      addFx(ring, dur * (.85 + i * .08), (m, k) => {
        const e = 1 - Math.pow(1 - k, 2.7);
        const rad = (.55 + e * (6.8 + i * 1.4)) * sc;
        m.scale.set(rad, Math.max(.12, 1.15 - k * .85) * sc, rad);
        m.rotation.y = k * (i % 2 ? -5.0 : 4.2);
        rMat.opacity = (1 - k) * .96;
      }, () => rMat.dispose());
    }

    // 1E) 12 Púas 3D de impacto anime disparadas radialmente en 3D
    for (let i = 0; i < 12; i++) {
      const sMat = new T3.MeshBasicMaterial({ color: i % 3 === 0 ? '#ffffff' : col, transparent: true, opacity: .95, blending: T3.AdditiveBlending, depthWrite: false });
      const sp = new T3.Mesh(GEO.spike, sMat);
      const az = (i / 12) * TAU + rnd(-.12, .12);
      const el = rnd(.12, .68);
      const dir = new V3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)).normalize();
      const baseP = new V3(gp.x, gp.y + .75 * sc, gp.z);
      sp.position.copy(baseP);
      sp.lookAt(baseP.clone().add(dir));
      const len = rnd(1.1, 2.2) * sc;
      const travel = rnd(3.2, 6.0) * sc;
      addFx(sp, dur * .58, (m, k) => {
        const e = 1 - Math.pow(1 - k, 2.5);
        m.position.copy(baseP).addScaledVector(dir, e * travel);
        const th = Math.max(.08, 1 - k * .85);
        m.scale.set(th * sc, th * sc, len * (.55 + e * .9));
        sMat.opacity = (1 - k) * .95;
      }, () => sMat.dispose());
    }

    // 1F) 16 Losas y rocas 3D levantándose y volando del cráter
    const slabMat = new T3.MeshStandardMaterial({ color: 0x3b4454, roughness: .88, metalness: .08 });
    const glowRockMat = new T3.MeshBasicMaterial({ color: col, transparent: true, opacity: .88, blending: T3.AdditiveBlending });
    for (let i = 0; i < 16; i++) {
      const isGlow = i >= 12;
      const isSlab = i < 8;
      const m = new T3.Mesh(isSlab ? GEO.slab : GEO.rock, isGlow ? glowRockMat : slabMat);
      const s0 = rnd(.65, 1.45) * sc;
      const sx = s0, sy = s0 * rnd(.65, 1.15), sz = s0;
      const ang = (i / 16) * TAU + rnd(-.18, .18);
      const r0 = rnd(.7, 1.9) * sc;
      const x0 = gp.x + Math.cos(ang) * r0, z0 = gp.z + Math.sin(ang) * r0;
      const vx = Math.cos(ang) * rnd(4.5, 11.5) * sc;
      const vz = Math.sin(ang) * rnd(4.5, 11.5) * sc;
      const vy0 = rnd(7.5, 15.0) * sc;
      const rx = rnd(-7, 7), ry = rnd(-7, 7), rz = rnd(-7, 7);
      const life = rnd(.95, 1.50);
      m.position.set(x0, gp.y + .22, z0);
      addFx(m, life, (obj, k) => {
        const t = k * life;
        const px = x0 + vx * t, pz = z0 + vz * t;
        const gy = groundAt(px, pz) + .14;
        let py = gp.y + .22 + vy0 * t - 15.5 * t * t;
        if (py < gy) py = gy + Math.abs(py - gy) * .28;
        obj.position.set(px, py, pz);
        obj.rotation.set(rx * t, ry * t, rz * t);
        const f = k > .72 ? Math.max(.001, 1 - (k - .72) / .28) : 1;
        obj.scale.set(sx * f, sy * f, sz * f);
      }, i === 15 ? () => { slabMat.dispose(); glowRockMat.dispose(); } : undefined);
    }
  }

  // ===========================================================================
  // 2) SONIC CONE 3D — Doble cono Mach 3D + 2 anillos + 8 agujas cinéticas
  // ===========================================================================
  function sonicCone3D(pos, dir, col = '#7be9ff', o = {}) {
    const sc = o.scale || 1.0;
    const dur = o.dur || .38;
    const d = dir ? dir.clone().normalize() : new V3(0, 0, 1);
    const p0 = pos.clone();

    // Cono exterior cel-shaded + cono interior blanco
    for (let i = 0; i < 2; i++) {
      const cMat = animeEnergyMat(i === 0 ? col : '#ffffff', { streaks: 18, speed: 14, fresnelPow: 1.4, opacity: i === 0 ? .94 : .85, twist: 4.0 });
      const cone = new T3.Mesh(GEO.cone, cMat);
      cone.position.copy(p0);
      cone.lookAt(p0.clone().add(d));
      addFx(cone, dur * (i === 0 ? 1.0 : .75), (m, k) => {
        const e = 1 - Math.pow(1 - k, 2.4);
        const rad = (.42 + e * (i === 0 ? 2.6 : 1.5)) * sc;
        const len = (.55 + e * (i === 0 ? 2.8 : 2.0)) * sc;
        m.scale.set(rad, rad, len);
        m.position.copy(p0).addScaledVector(d, e * 2.2 * sc);
        cMat.uniforms.uTime.value = k * dur;
        cMat.uniforms.uAlpha.value = (1 - k) * (i === 0 ? .94 : .85);
      }, () => cMat.dispose());
    }

    // 2 Anillos torus de barrera sónica
    for (let i = 0; i < 2; i++) {
      const rMat = new T3.MeshBasicMaterial({ color: i === 0 ? '#ffffff' : col, transparent: true, opacity: .94, blending: T3.AdditiveBlending, depthWrite: false });
      const ring = new T3.Mesh(GEO.torus, rMat);
      const rp = p0.clone().addScaledVector(d, -i * .65 * sc);
      ring.position.copy(rp);
      ring.lookAt(rp.clone().add(d));
      ring.rotateX(Math.PI * .5);
      addFx(ring, dur * (.9 + i * .15), (m, k) => {
        const e = 1 - Math.pow(1 - k, 2.5);
        const rad = (.45 + e * (3.1 + i * .8)) * sc;
        m.scale.set(rad, Math.max(.15, 1 - k * .7), rad);
        rMat.opacity = (1 - k) * .94;
      }, () => rMat.dispose());
    }

    // 8 Agujas 3D de aire saliendo hacia atrás
    const back = d.clone().negate();
    for (let i = 0; i < 8; i++) {
      const nMat = new T3.MeshBasicMaterial({ color: i % 2 ? '#ffffff' : col, transparent: true, opacity: .9, blending: T3.AdditiveBlending, depthWrite: false });
      const nd = new T3.Mesh(GEO.needle, nMat);
      const a = (i / 8) * TAU;
      const off = new V3(Math.cos(a) * .9 * sc, Math.sin(a) * .9 * sc, 0);
      const np = p0.clone().add(off);
      nd.position.copy(np);
      nd.lookAt(np.clone().add(back));
      const travel = rnd(3.2, 5.5) * sc;
      addFx(nd, dur * .85, (m, k) => {
        const e = 1 - Math.pow(1 - k, 2.2);
        m.position.copy(np).addScaledVector(back, e * travel);
        m.scale.set(1, 1, (.7 + e * 1.1) * sc);
        nMat.opacity = (1 - k) * .9;
      }, () => nMat.dispose());
    }
  }

  // ===========================================================================
  // 3) VORTEX CHARGE 3D — Ciclón 3D + 3 hélices cerrándose + rocas levitando
  // ===========================================================================
  function vortexCharge3D(pos, col = '#38c8ff', o = {}) {
    const sc = o.scale || 1.0;
    const dur = o.dur || .75;
    const gp = new V3(pos.x, pos.y, pos.z);

    const vMat = animeEnergyMat(col, { streaks: 10, speed: 12, fresnelPow: 1.55, opacity: .88, twist: 9.0 });
    const mesh = new T3.Mesh(GEO.vortex, vMat);
    mesh.position.set(gp.x, gp.y + .05, gp.z);
    addFx(mesh, dur, (m, k) => {
      const pulse = (1.15 - k * .42) * sc;
      m.scale.set(pulse, (.85 + k * .65) * sc, pulse);
      m.rotation.y = k * 10.5;
      vMat.uniforms.uTime.value = k * dur;
      vMat.uniforms.uAlpha.value = Math.sin(k * Math.PI) * .90;
    }, () => vMat.dispose());

    // 3 hélices exteriores comprimiéndose hacia adentro
    for (let i = 0; i < 3; i++) {
      const hMat = sakugaRibbonMat(i === 0 ? '#ffffff' : col, { opacity: .88 });
      const h = new T3.Mesh(GEO.helix, hMat);
      h.position.set(gp.x, gp.y + .05, gp.z);
      const a0 = (i / 3) * TAU;
      addFx(h, dur, (m, k) => {
        const s = (1.25 - k * .55) * sc;
        m.scale.set(s, (.75 + k * .4) * sc, s);
        m.rotation.y = a0 + k * 9.0;
        hMat.uniforms.uTime.value = k * dur;
        hMat.uniforms.uAlpha.value = Math.sin(k * Math.PI) * .88;
      }, () => hMat.dispose());
    }

    // 8 Piedras levitando y girando alrededor de los pies
    const rMat = new T3.MeshStandardMaterial({ color: 0x455064, roughness: .88 });
    for (let i = 0; i < 8; i++) {
      const r = new T3.Mesh(GEO.rock, rMat);
      const a0 = (i / 8) * TAU, rad0 = rnd(1.4, 2.8) * sc, hMax = rnd(1.2, 2.8) * sc, s0 = rnd(.35, .75) * sc;
      addFx(r, dur, (m, k) => {
        const a = a0 + k * 4.5, rad = rad0 * (1 - k * .35);
        m.position.set(gp.x + Math.cos(a) * rad, gp.y + .15 + Math.sin(k * Math.PI) * hMax, gp.z + Math.sin(a) * rad);
        m.rotation.set(k * 6, k * 5, k * 4);
        m.scale.setScalar(s0 * Math.sin(k * Math.PI));
      }, i === 7 ? () => rMat.dispose() : undefined);
    }
  }

  // ===========================================================================
  // 4) SLASH ARC 3D — Tajo 3D Sakuga con doble capa (borde contraste + filo brillante)
  // ===========================================================================
  function slashArc3D(pos, yaw = 0, col = '#7be9ff', o = {}) {
    const sc = o.scale || 1.0;
    const dur = o.dur || .26;
    const tilt = o.tilt != null ? o.tilt : .35;
    const dir = o.dir || 1;
    const p0 = pos.clone();

    // Capa 1: Silueta de contraste oscura ligeramente atrás (hace que brille en pleno día!)
    const inkMat = sakugaRibbonMat('#0b1628', { opacity: .68, ink: true });
    const ink = new T3.Mesh(GEO.slash, inkMat);
    ink.position.copy(p0);
    ink.rotation.set(0, yaw - dir * .62, tilt);
    addFx(ink, dur, (m, k) => {
      const e = 1 - Math.pow(1 - k, 2.6);
      m.rotation.y = yaw + dir * (-.62 + e * 1.55);
      const s = sc * (.88 + e * .48);
      m.scale.set(s, s, s);
      inkMat.uniforms.uTime.value = k * dur;
      inkMat.uniforms.uAlpha.value = (1 - k * k) * .68;
    }, () => inkMat.dispose());

    // Capa 2: Filo principal luminoso cel-shaded
    const sMat = sakugaRibbonMat(col, { opacity: .98 });
    const mesh = new T3.Mesh(GEO.slash, sMat);
    mesh.position.copy(p0);
    mesh.rotation.set(0, yaw - dir * .55, tilt);
    addFx(mesh, dur, (m, k) => {
      const e = 1 - Math.pow(1 - k, 2.6);
      m.rotation.y = yaw + dir * (-.55 + e * 1.55);
      const s = sc * (.84 + e * .45);
      m.scale.set(s, s, s);
      sMat.uniforms.uTime.value = k * dur;
      sMat.uniforms.uAlpha.value = (1 - k * k) * .98;
    }, () => sMat.dispose());
  }

  // ===========================================================================
  // 5) PILLAR 3D — Columna volumétrica 3D + 2 espirales subiendo al cielo
  // ===========================================================================
  function pillar3D(pos, col = '#38c8ff', o = {}) {
    const h = o.height || 18;
    const r = o.radius || 1.45;
    const dur = o.dur || .68;
    const gp = new V3(pos.x, pos.y, pos.z);

    const outerMat = animeEnergyMat(col, { streaks: 10, speed: 12, fresnelPow: 1.5, opacity: .92, twist: 6.0 });
    const outer = new T3.Mesh(GEO.pillar, outerMat);
    outer.position.copy(gp);
    addFx(outer, dur, (m, k) => {
      const w = (1 - k * .65) * r * (1 + Math.sin(k * Math.PI) * .38);
      m.scale.set(w, h, w);
      m.rotation.y = k * 7.5;
      outerMat.uniforms.uTime.value = k * dur;
      outerMat.uniforms.uAlpha.value = (1 - k * k) * .92;
    }, () => outerMat.dispose());

    const coreMat = new T3.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .95, blending: T3.AdditiveBlending, depthWrite: false, side: T3.DoubleSide });
    const core = new T3.Mesh(GEO.pillarCore, coreMat);
    core.position.copy(gp);
    addFx(core, dur * .85, (m, k) => {
      const w = Math.max(.02, (1 - k) * r * .65);
      m.scale.set(w, h, w);
      coreMat.opacity = (1 - k) * .95;
    }, () => coreMat.dispose());

    // 2 Espirales 3D subiendo por todo el pilar
    for (let i = 0; i < 2; i++) {
      const hMat = sakugaRibbonMat(i === 0 ? '#ffffff' : col, { opacity: .92 });
      const hx = new T3.Mesh(GEO.tallHelix, hMat);
      hx.position.copy(gp);
      const a0 = i * Math.PI;
      addFx(hx, dur * .95, (m, k) => {
        const s = (.8 + k * .65) * (r / 1.4);
        m.scale.set(s, h / 15.0, s);
        m.rotation.y = a0 + k * 9.0;
        hMat.uniforms.uTime.value = k * dur;
        hMat.uniforms.uAlpha.value = (1 - k * k) * .92;
      }, () => hMat.dispose());
    }
  }

  // ===========================================================================
  // 6) BREATH PUFF 3D — Bocanadas suaves de vapor 3D
  // ===========================================================================
  function breathPuff3D(pos, dir, o = {}) {
    const d = dir ? dir.clone().normalize() : new V3(0, 0, 1);
    const n = o.n || 5;
    for (let i = 0; i < n; i++) {
      const pMat = new T3.MeshLambertMaterial({ color: 0xeef7ff, transparent: true, opacity: .55, depthWrite: false });
      const m = new T3.Mesh(GEO.puff, pMat);
      const x0 = pos.x + rnd(-.06, .06), y0 = pos.y + rnd(-.04, .04), z0 = pos.z + rnd(-.06, .06);
      const vx = d.x * rnd(.65, 1.35) + rnd(-.25, .25);
      const vy = rnd(.38, .92);
      const vz = d.z * rnd(.65, 1.35) + rnd(-.25, .25);
      const life = rnd(.44, .70);
      m.position.set(x0, y0, z0);
      addFx(m, life, (obj, k) => {
        const t = k * life;
        obj.position.set(x0 + vx * t * (1 - k * .35), y0 + vy * t, z0 + vz * t * (1 - k * .35));
        obj.scale.setScalar(.55 + k * 1.55);
        pMat.opacity = Math.sin(k * Math.PI) * .52;
      }, () => pMat.dispose());
    }
  }

  return { awakenBurst3D, sonicCone3D, vortexCharge3D, slashArc3D, pillar3D, breathPuff3D };
};
