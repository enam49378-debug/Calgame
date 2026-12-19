/* Emote: Aura · carpeta: emotes/aura · id: 302 · intro (Aura.dat) + bucle (Aura_parteloop.dat) en un solo clip: `loopFrom` marca donde empieza a repetirse.
   El sillon (Calgame/Emotes/Aura de BBS) sale del suelo con la intro y queda bajo el luchador mientras dura el emote. */
(function () {
  const CUBOS = [[[-9,0,-8],[3,4,3],[[19,28,22,32],[19,28,22,32],[23,28,26,31],[23,28,26,31],[19,28,22,32],[19,28,22,32]]],[[6,0,-8],[3,4,3],[[19,28,22,32],[19,28,22,32],[23,28,26,31],[23,28,26,31],[19,28,22,32],[19,28,22,32]]],[[-9,0,5],[3,4,3],[[19,28,22,32],[19,28,22,32],[23,28,26,31],[23,28,26,31],[19,28,22,32],[19,28,22,32]]],[[6,0,5],[3,4,3],[[19,28,22,32],[19,28,22,32],[23,28,26,31],[23,28,26,31],[19,28,22,32],[19,28,22,32]]],[[-9,4,-8],[18,2,16],[[0,31,16,33],[0,31,16,33],[0,34,18,50],[0,34,18,50],[0,28,18,30],[0,28,18,30]]],[[-7,6,-9],[14,4,14],[[0,15,14,19],[0,15,14,19],[0,0,14,14],[0,0,14,14],[0,15,14,19],[0,15,14,19]]],[[-10,6,-8],[3,7,16],[[0,20,16,27],[0,20,16,27],[47,22,50,38],[47,22,50,38],[35,6,38,13],[39,6,42,13]]],[[-11,13,-9],[4,2,17],[[35,0,52,2],[35,0,52,2],[30,0,34,17],[30,0,34,17],[35,3,39,5],[35,3,39,5]]],[[7,6,-8],[3,7,16],[[0,20,16,27],[0,20,16,27],[47,22,50,38],[47,22,50,38],[35,6,38,13],[39,6,42,13]]],[[7,13,-9],[4,2,17],[[35,0,52,2],[35,0,52,2],[30,0,34,17],[30,0,34,17],[35,3,39,5],[35,3,39,5]]],[[-7,6,5],[14,17,3],[[43,3,46,20],[43,3,46,20],[17,20,31,23],[17,20,31,23],[15,0,29,17],[15,0,29,17]]],[[-8,6,8],[16,17,1],[[63,3,64,20],[63,3,64,20],[20,39,36,40],[20,39,36,40],[47,3,63,20],[47,3,63,20]]],[[-8,15,6],[1,8,2],[[38,22,40,30],[38,22,40,30],[41,31,42,33],[41,31,42,33],[41,22,42,30],[41,22,42,30]]],[[7,15,6],[1,8,2],[[38,22,40,30],[38,22,40,30],[41,31,42,33],[41,31,42,33],[41,22,42,30],[41,22,42,30]]],[[-8,23,5],[16,1,4],[[37,39,41,40],[37,39,41,40],[20,34,36,38],[20,34,36,38],[20,39,36,40],[20,39,36,40]]],[[-5,24,6],[10,2,3],[[31,41,34,43],[31,41,34,43],[20,44,30,47],[20,44,30,47],[20,41,30,43],[20,41,30,43]]]];
  const lerp = (a, b, u) => a + (b - a) * u, sm = u => u * u * (3 - 2 * u);
  // transform del sillon en BBS (bloques): sube con rebote (back_out) en .2 s y se asienta en .5 s; el modelo ademas «pop» de escala (emote_aparicion)
  function pose(t) {
    let y, s = 1, rx = 0;
    if (t < .2) { const u = t / .2, c1 = 1.70158, c3 = c1 + 1, v = 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); y = lerp(-1.5625, .0625, v); }
    else if (t < .5) y = lerp(.0625, -.125, sm((t - .2) / .3)); else y = -.125;
    if (t < .5) { const k = [[0, .1], [.22, 1.1], [.36, .97], [.5, 1]]; for (let i = 0; i < 3; i++) if (t >= k[i][0] && t <= k[i + 1][0]) s = lerp(k[i][1], k[i + 1][1], (t - k[i][0]) / (k[i + 1][0] - k[i][0])); }
    if (t < .45) rx = -.2967 * Math.sin(Math.PI * Math.min(1, t / .45));
    return { y, s, rx };
  }

  // ================= AURA NEGRA =================
  // Estilo "AAA": la aura no es un cono ni humo encima, sino una piel de llamas oscuras PEGADA a la silueta del luchador
  // (una copia inflada de cada parte del cuerpo con un shader de ruido). De frente es transparente (fresnel), asi el personaje se ve
  // y la oscuridad se concentra en los bordes, con lenguas que suben. Detras, un halo violeta muy tenue. En el suelo, un charco
  // oscuro con un sello fino que aparece despacio; brasas pequenas y una sola onda de polvo oscuro al sentarse.
  const TX = {};
  function tex(nombre, dibujar, n = 128) {
    if (TX[nombre]) return TX[nombre];
    const c = document.createElement('canvas'); c.width = c.height = n; dibujar(c.getContext('2d'), n);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace || t.colorSpace; t.anisotropy = 4; return (TX[nombre] = t);
  }
  const texBrasa = () => tex('brasa', (g, n) => {
    const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    r.addColorStop(0, 'rgba(240,210,255,1)'); r.addColorStop(.18, 'rgba(170,90,255,.8)'); r.addColorStop(.5, 'rgba(90,20,170,.22)'); r.addColorStop(1, 'rgba(40,0,90,0)');
    g.fillStyle = r; g.fillRect(0, 0, n, n);
  }, 64);
  const texHumo = () => tex('humo2', (g, n) => {
    const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    r.addColorStop(0, 'rgba(8,2,16,.55)'); r.addColorStop(.55, 'rgba(8,2,16,.22)'); r.addColorStop(1, 'rgba(8,2,16,0)');
    g.fillStyle = r; g.fillRect(0, 0, n, n);
  }, 64);
  const texPiso = () => tex('piso2', (g, n) => {
    const c = n / 2, R = c - 8;
    const r = g.createRadialGradient(c, c, 0, c, c, c);                 // charco oscuro profundo
    r.addColorStop(0, 'rgba(4,0,12,.86)'); r.addColorStop(.52, 'rgba(10,2,24,.62)'); r.addColorStop(.82, 'rgba(24,4,52,.22)'); r.addColorStop(1, 'rgba(8,0,18,0)');
    g.fillStyle = r; g.fillRect(0, 0, n, n);
    g.lineCap = 'round';
    const linea = (al, w, blur, col = '195,125,255') => { g.strokeStyle = 'rgba(' + col + ',' + al + ')'; g.lineWidth = w; g.shadowColor = 'rgba(165,75,255,.95)'; g.shadowBlur = blur; };
    linea(.96, 5.2, 18, '220,160,255'); g.beginPath(); g.arc(c, c, R * .82, 0, Math.PI * 2); g.stroke();
    linea(.72, 2.8, 10, '180,105,255'); g.beginPath(); g.arc(c, c, R * .74, 0, Math.PI * 2); g.stroke();
    linea(.48, 2.2, 8, '150,80,255'); g.beginPath(); g.arc(c, c, R * .48, 0, Math.PI * 2); g.stroke();
    // marcas finas y glifos rúnicos entre los dos anillos
    linea(.82, 2.8, 10, '210,145,255');
    for (let i = 0; i < 48; i++) {
      const a = i * Math.PI / 24, l = i % 4 ? .032 : .064;
      g.beginPath(); g.moveTo(c + Math.cos(a) * R * .752, c + Math.sin(a) * R * .752);
      g.lineTo(c + Math.cos(a) * R * (.752 + l), c + Math.sin(a) * R * (.752 + l)); g.stroke();
    }
    // doble estrella hexagonal arcana
    linea(.55, 2.4, 8, '190,110,255');
    for (const o of [-Math.PI / 2, Math.PI / 6]) {
      g.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = o + i * 2 * Math.PI / 3, x = c + Math.cos(a) * R * .74, y = c + Math.sin(a) * R * .74;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    }
  }, 1024);
  const texPolvo = () => tex('polvo', (g, n) => {
    const c = n / 2, r = g.createRadialGradient(c, c, n * .30, c, c, c);
    r.addColorStop(0, 'rgba(6,0,12,0)'); r.addColorStop(.62, 'rgba(10,3,20,.55)'); r.addColorStop(.8, 'rgba(40,12,70,.35)'); r.addColorStop(1, 'rgba(10,3,20,0)');
    g.fillStyle = r; g.fillRect(0, 0, n, n);
  }, 128);

  const RUIDO = `
    float h31(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
      return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
  const VERT_PIEL = `uniform float uT, uK, uInf, uLame; varying vec3 vW; varying vec3 vN; ${RUIDO}
    void main(){
      vec3 d = normalize(position + vec3(1e-5));
      vec4 w = modelMatrix * vec4(position + d * uInf, 1.);
      vec3 nW = normalize(mat3(modelMatrix) * d);
      float n = vn(w.xyz * 3.2 + vec3(0., -uT * 2.4, 0.));
      float up = clamp(nW.y * .5 + .5, 0., 1.);
      w.xyz += nW * (n - .35) * .05 * uK;                    // la piel ondula
      w.y += up * up * n * uLame * uK;                       // y las caras de arriba se estiran hacia arriba como lenguas de fuego
      vW = w.xyz; vN = nW; gl_Position = projectionMatrix * viewMatrix * w;
    }`;
  const FRAG_PIEL = `uniform float uT, uK, uGlow; varying vec3 vW; varying vec3 vN; ${RUIDO}
    void main(){
      vec3 V = normalize(cameraPosition - vW);
      float nv = abs(dot(normalize(vN), V)), fr = 1. - nv;
      float n = vn(vW * vec3(5., 2.2, 5.) + vec3(0., -uT * 3.0, 0.)) * .6 + vn(vW * vec3(11., 5., 11.) + vec3(0., -uT * 4.6, 0.)) * .4;
      if (uGlow > .5) {                                       // halo violeta HDR detras de la silueta (caras traseras, mezcla aditiva)
        float g = pow(nv, 1.85) * smoothstep(.16, .78, n) * uK;
        gl_FragColor = vec4(vec3(.58, .18, 1.25) * g * 1.15, 1.);
        return;
      }
      float e = smoothstep(.18, .82, fr + (n - .48) * .92);   // llamas oscuras con filo violeta neon en los bordes
      vec3 col = mix(vec3(.012, .003, .03), vec3(.52, .14, .95), pow(fr, 3.6) * smoothstep(.38, .88, n));
      gl_FragColor = vec4(col, min(1., e * uK * .88));
    }`;

  // ================= PRESENCIA EN PANTALLA =================
  // Quien este cerca de alguien con el Aura (o uno mismo) siente la presion: los bordes de la pantalla se oscurecen con zarcillos
  // de humo violeta que se arrastran hacia adentro, la imagen pierde color y late como un corazon. Depende de la distancia
  // de la camara al que hace el emote; con varios Auras cerca manda el mas fuerte. Todo en DOM/CSS: no toca el render 3D.
  const PRES = { fuentes: new Map(), k: 0, el: null, cv: null, g: null, raf: 0, t0: 0, last: 0, zar: [] };
  function presMontar() {
    if (PRES.el || typeof document === 'undefined') return !!PRES.el;
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:1;opacity:0;transition:none';
    const vin = document.createElement('div');
    vin.style.cssText = 'position:absolute;inset:0;background:radial-gradient(ellipse 75% 70% at 50% 52%,rgba(0,0,0,0) 40%,rgba(22,4,44,.42) 72%,rgba(6,0,14,.88) 100%)';
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 180;
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;filter:blur(6px)';
    const brillo = document.createElement('canvas'); brillo.width = 320; brillo.height = 180;
    brillo.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;filter:blur(4px)';
    el.append(vin, cv, brillo);
    const lienzo = (typeof renderer !== 'undefined' && renderer && renderer.domElement) || document.querySelector('canvas');
    (lienzo && lienzo.parentNode ? lienzo.parentNode : document.body).insertBefore(el, lienzo ? lienzo.nextSibling : null);
    PRES.el = el; PRES.vin = vin; PRES.cv = cv; PRES.g = cv.getContext('2d'); PRES.gb = brillo.getContext('2d'); PRES.lienzo = lienzo;
    for (let i = 0; i < 18; i++) PRES.zar.push(nuevoZarcillo(Math.random()));
    return true;
  }
  function nuevoZarcillo(edad) {
    const lado = Math.floor(Math.random() * 4), u = Math.random();
    const x = lado === 0 ? u * 320 : lado === 1 ? 320 : lado === 2 ? u * 320 : 0, y = lado === 0 ? 0 : lado === 1 ? u * 180 : lado === 2 ? 180 : u * 180;
    return { x, y, ang: Math.atan2(90 - y, 160 - x) + (Math.random() - .5) * .9, vida: 2.4 + Math.random() * 2.2, edad: edad * 3, r: 9 + Math.random() * 14, ond: Math.random() * 6.28 };
  }
  function presTick(now) {
    PRES.raf = 0;
    const dt = Math.min(.05, PRES.last ? (now - PRES.last) / 1000 : .016); PRES.last = now;
    let obj = 0; for (const v of PRES.fuentes.values()) obj = Math.max(obj, v);
    PRES.k += (obj - PRES.k) * Math.min(1, dt * (obj > PRES.k ? 1.6 : 2.4));
    const k = PRES.k, T = now / 1000;
    if (!PRES.el) return;
    if (k < .004 && !PRES.fuentes.size) {
      PRES.el.style.opacity = 0; if (PRES.lienzo) PRES.lienzo.style.filter = ''; PRES.k = 0; PRES.last = 0; return;
    }
    // latido doble (lub-dub) cada 1.4 s
    const ph = (T % 1.41) / 1.41, lat = Math.exp(-Math.pow((ph - .06) / .035, 2)) + .6 * Math.exp(-Math.pow((ph - .2) / .04, 2));
    PRES.el.style.opacity = Math.min(1, k * (.9 + .1 * lat));
    PRES.vin.style.transform = 'scale(' + (1.04 - .05 * lat * k).toFixed(4) + ')';
    if (PRES.lienzo) PRES.lienzo.style.filter = 'saturate(' + (1 - .42 * k).toFixed(3) + ') contrast(' + (1 + .08 * k).toFixed(3) + ') brightness(' + (1 - .05 * k - .04 * lat * k).toFixed(3) + ')';
    // zarcillos afilados estilo anime que reptan desde los bordes (en lugar de círculos borrosos)
    const g = PRES.g, gb = PRES.gb;
    g.clearRect(0, 0, 320, 180);
    gb.clearRect(0, 0, 320, 180);
    for (let i = 0; i < PRES.zar.length; i++) {
      let z = PRES.zar[i]; z.edad += dt;
      if (z.edad >= z.vida) { z = PRES.zar[i] = nuevoZarcillo(0); }
      const u = z.edad / z.vida, alc = (14 + 34 * k) * Math.sin(Math.PI * Math.min(1, u * 1.25));
      const a = z.ang + Math.sin(T * 1.8 + z.ond) * .28;
      const px = z.x + Math.cos(a) * alc, py = z.y + Math.sin(a) * alc;
      const mx = (z.x + px) * .5 + Math.sin(T * 2.1 + z.ond) * 10, my = (z.y + py) * .5 + Math.cos(T * 1.9 + z.ond) * 10;
      const al = Math.sin(Math.PI * u) * k;
      const nx = -Math.sin(a) * (z.r * .45), ny = Math.cos(a) * (z.r * .45);
      // lengua de sombra afilada
      g.fillStyle = 'rgba(10,2,22,' + (.72 * al).toFixed(3) + ')';
      g.beginPath();
      g.moveTo(z.x - nx, z.y - ny);
      g.quadraticCurveTo(mx - nx * .4, my - ny * .4, px, py);
      g.quadraticCurveTo(mx + nx * .4, my + ny * .4, z.x + nx, z.y + ny);
      g.closePath(); g.fill();
      // filo eléctrico violeta en la punta del zarcillo
      gb.strokeStyle = 'rgba(168,85,247,' + (.55 * al * (.65 + .35 * lat)).toFixed(3) + ')';
      gb.lineWidth = 2.2; gb.lineCap = 'round';
      gb.beginPath(); gb.moveTo(z.x, z.y); gb.quadraticCurveTo(mx, my, px, py); gb.stroke();
    }
    PRES.raf = requestAnimationFrame(presTick);
  }
  function presFuente(a, v) {
    if (!presMontar()) return;
    if (v > 0) PRES.fuentes.set(a, v); else PRES.fuentes.delete(a);
    if (!PRES.raf && typeof requestAnimationFrame === 'function') PRES.raf = requestAnimationFrame(presTick);
  }
  function presCerca(f, kk) {
    const c = (typeof camera !== 'undefined' && camera) ? camera.position : null; if (!c) return 0;
    const d = Math.hypot(c.x - f.pos.x, c.y - (f.pos.y + 1), c.z - f.pos.z);
    const u = Math.min(1, Math.max(0, (17 - d) / 11));            // a 6 m o menos: completo; desde 17 m: nada
    return u * u * (3 - 2 * u) * kk;
  }

  // zarcillos oscuros en el suelo que salen del sello hacia afuera
  const VERT_PISO = `varying vec2 vU; void main(){ vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
  const FRAG_PISO = `uniform float uT, uK; varying vec2 vU;
    float h1(float n){ return fract(sin(n) * 43758.5453); }
    float vn1(float x){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h1(i), h1(i + 1.), f); }
    void main(){
      float r = length(vU), a = atan(vU.y, vU.x);
      float s = a * 2.86;                                       // 18 sectores
      float lin = vn1(s * 1.0 + 3.) * .6 + vn1(s * 2.3 + uT * .2) * .4;
      float largo = .32 + .5 * pow(lin, 2.2) * uK;
      float w = .05 + .12 * (1. - r / max(largo, .01));
      float zar = smoothstep(w, w * .3, abs(fract(s + (vn1(r * 5. - uT * .5 + floor(s) * 7.) - .5) * .9) - .5));
      float m = zar * smoothstep(largo, largo - .22, r) * smoothstep(.18, .28, r);
      float filo = m * smoothstep(largo - .12, largo - .02, r);
      vec3 col = mix(vec3(.02, .0, .04), vec3(.45, .14, .9), filo * (.6 + .4 * sin(uT * 2.2 + a * 3.)));
      gl_FragColor = vec4(col, m * .55 * uK);
    }`;
  const PARTES = ['torso', 'head', 'armL', 'armR', 'legL', 'legR'];
  function construirAura(f) {
    const T = THREE, grupo = new T.Group(), brasas = [], humo = [], piel = [];
    const mk = (glow, inf, lame) => new T.ShaderMaterial({
      vertexShader: VERT_PIEL, fragmentShader: FRAG_PIEL, transparent: true, depthWrite: false,
      side: glow ? T.BackSide : T.FrontSide, blending: glow ? T.AdditiveBlending : T.NormalBlending,
      uniforms: { uT: { value: 0 }, uK: { value: 0 }, uInf: { value: inf }, uLame: { value: lame }, uGlow: { value: glow ? 1 : 0 } }
    });
    const mPiel = mk(false, .07, .42), mHalo = mk(true, .14, .5);
    const m = f.model;
    if (m) for (const nm of PARTES) {
      const g = m[nm]; if (!g) continue;
      for (const c of [...g.children]) {
        if (!c.isMesh || !c.geometry || c.isSkinnedMesh || c.userData.auraPiel) continue;
        const mt = Array.isArray(c.material) ? c.material[0] : c.material;
        if (!mt || (m.mats && m.mats[0] && mt !== m.mats[0])) continue;      // solo la piel base (no el segundo capa, ni ojos, ni brillos)
        for (const [mat, ord] of [[mPiel, 7], [mHalo, 8]]) {
          const t = new T.Mesh(c.geometry, mat); t.position.copy(c.position); t.quaternion.copy(c.quaternion); t.scale.copy(c.scale);
          t.renderOrder = ord; t.frustumCulled = false; t.castShadow = false; t.userData.auraPiel = true; g.add(t); piel.push(t);
        }
      }
    }
    const sp = (m_, o) => { const s = new T.Sprite(m_.clone()); s.visible = false; s.renderOrder = o; grupo.add(s); return s; };
    const mB = new T.SpriteMaterial({ map: texBrasa(), transparent: true, depthWrite: false, blending: T.AdditiveBlending });
    const mH = new T.SpriteMaterial({ map: texHumo(), transparent: true, depthWrite: false });
    for (let i = 0; i < 28; i++) brasas.push({ s: sp(mB, 10), vida: 0, edad: 0 });
    for (let i = 0; i < 16; i++) humo.push({ s: sp(mH, 5), vida: 0, edad: 0 });
    const suelo = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: texPiso(), transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -2 }));
    suelo.rotation.x = -Math.PI / 2; suelo.position.y = .03; suelo.renderOrder = 2; grupo.add(suelo);
    // Segundo anillo arcano contrarrotatorio con mezcla aditiva (brillo neon violeta)
    const suelo2 = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: texPiso(), color: 0xc084fc, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0, polygonOffset: true, polygonOffsetFactor: -3 }));
    suelo2.rotation.x = -Math.PI / 2; suelo2.position.y = .038; suelo2.renderOrder = 3; grupo.add(suelo2);
    const zarc = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ vertexShader: VERT_PISO, fragmentShader: FRAG_PISO, transparent: true, depthWrite: false,
      uniforms: { uT: { value: 0 }, uK: { value: 0 } }, polygonOffset: true, polygonOffsetFactor: -4 }));
    zarc.rotation.x = -Math.PI / 2; zarc.position.y = .042; zarc.renderOrder = 2; grupo.add(zarc);
    const polvo = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: texPolvo(), transparent: true, depthWrite: false, opacity: 0 }));
    polvo.rotation.x = -Math.PI / 2; polvo.position.y = .05; polvo.renderOrder = 3; polvo.visible = false; grupo.add(polvo);
    // 2 espirales 3D de energia violeta subiendo alrededor del trono
    const helices = [];
    const mkHelix = (r0, r1, h, w) => {
      const seg = 36, pos = [], idx = [];
      for (let i = 0; i <= seg; i++) {
        const u = i / seg, ang = u * Math.PI * 3.2, rr = r0 + (r1 - r0) * u, ww = w * Math.sin(u * Math.PI);
        const cx = Math.cos(ang) * rr, cz = Math.sin(ang) * rr, cy = u * h;
        pos.push(cx, cy - ww * .5, cz, cx, cy + ww * .5, cz);
        if (i < seg) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx);
      const mat = new T.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending });
      const mesh = new T.Mesh(geo, mat); mesh.renderOrder = 6; grupo.add(mesh);
      return mesh;
    };
    helices.push(mkHelix(1.15, 1.95, 3.1, .22), mkHelix(1.55, .95, 2.7, .16));
    // 8 fragmentos de piedra/obsidiana levitando por la presion espiritual del trono
    const rocas = [];
    const rGeo = new T.DodecahedronGeometry(.14, 0);
    const rMat = new T.MeshLambertMaterial({ color: 0x1b122b, emissive: 0x581c87, emissiveIntensity: .65 });
    for (let i = 0; i < 8; i++) {
      const rm = new T.Mesh(rGeo, rMat);
      rm.visible = false; rm.castShadow = false; grupo.add(rm);
      rocas.push({ m: rm, a: (i / 8) * Math.PI * 2, r: 1.55 + (i % 3) * .42, h: .35 + (i % 4) * .42, sp: .35 + (i % 3) * .18, sc: .65 + (i % 3) * .35, ph: i * 1.1 });
    }
    return { grupo, brasas, humo, piel, mats: [mPiel, mHalo], suelo, suelo2, zarc, polvo, helices, rocas, rGeo, rMat, tPolvo: -1, accB: 0, accH: 0, accBolt: 0 };
  }
  function animarAura(A, f, t, dt) {
    const k = Math.min(1, Math.max(0, (t - .4) / 1.6)), kk = k * k * (3 - 2 * k);     // crece despacio desde que te sentas
    A.grupo.position.set(f.pos.x, f.pos.y, f.pos.z); A.kk = kk;
    const resp = 1 + .07 * Math.sin(t * 2.4) + .04 * Math.sin(t * 5.6);               // respira con fuerza
    for (const mt of A.mats) { mt.uniforms.uT.value = t; mt.uniforms.uK.value = kk * resp; }
    // suelo: doble sello arcano girando en direcciones opuestas
    A.suelo.scale.setScalar(.6 + 4.8 * kk); A.suelo.rotation.z = t * .15; A.suelo.material.opacity = kk * (.94 + .06 * Math.sin(t * 1.8));
    A.suelo2.scale.setScalar(.4 + 3.4 * kk); A.suelo2.rotation.z = -t * .32; A.suelo2.material.opacity = kk * (.42 + .18 * Math.sin(t * 3.2));
    A.zarc.scale.setScalar(8.4 * kk + .01); A.zarc.material.uniforms.uT.value = t; A.zarc.material.uniforms.uK.value = kk;
    // helices 3D girando y respirando alrededor del trono
    for (let i = 0; i < A.helices.length; i++) {
      const hx = A.helices[i];
      hx.rotation.y = (i === 0 ? 1 : -1.35) * t * 1.45 + i * 2.1;
      hx.scale.set(kk, kk * (.85 + .18 * Math.sin(t * 2.6 + i)), kk);
      hx.material.opacity = kk * (i === 0 ? .42 : .32);
    }
    // rocas levitando lentamente alrededor del sello
    for (const rc of A.rocas) {
      rc.m.visible = kk > .06;
      if (!rc.m.visible) continue;
      const ang = rc.a + t * rc.sp;
      rc.m.position.set(Math.cos(ang) * rc.r, rc.h * kk + Math.sin(t * 2.2 + rc.ph) * .18, Math.sin(ang) * rc.r);
      rc.m.rotation.set(t * .9 + rc.ph, t * 1.3, t * .7);
      rc.m.scale.setScalar(rc.sc * kk);
    }
    // onda de impacto oscura + estallido de chispas al sentarse
    if (A.tPolvo < 0 && t >= .42) {
      A.tPolvo = 0; A.polvo.visible = true;
      if (window.CF_RBX_EM) window.CF_RBX_EM.emit('emote_abyss', new THREE.Vector3(f.pos.x, f.pos.y + .45, f.pos.z), { scale: 1.35 });
    }
    if (A.tPolvo >= 0 && A.polvo.visible) {
      A.tPolvo += dt; const u = A.tPolvo / 1.4;
      if (u >= 1) A.polvo.visible = false;
      else { A.polvo.scale.setScalar(1 + 7.5 * (1 - Math.pow(1 - u, 3))); A.polvo.material.opacity = (1 - u) * (1 - u) * .92; }
    }
    // rayos Sakuga violetas y chispas periodicas alrededor del trono (usan bolt.png y star.png HD)
    A.accBolt += dt * kk;
    if (A.accBolt >= .52 && window.CF_RBX_EM) {
      A.accBolt = 0;
      const ang = Math.random() * 6.283, rr = .85 + Math.random() * 1.35;
      const bp = new THREE.Vector3(f.pos.x + Math.cos(ang) * rr, f.pos.y + .5 + Math.random() * 1.3, f.pos.z + Math.sin(ang) * rr);
      window.CF_RBX_EM.emit('elec', bp, { scale: .38, tint: [.68, .25, 1] });
    }
    // hilos de humo finos que se desprenden de hombros y cabeza
    A.accH += dt * 11 * kk;
    while (A.accH >= 1) { A.accH -= 1; const p = A.humo.find(x => x.vida <= 0); if (!p) break;
      Object.assign(p, { vida: 1.6 + Math.random() * .9, edad: 0, x: (Math.random() - .5) * .9, z: (Math.random() - .5) * .6, h: .9 + Math.random() * .9, vy: .55 + Math.random() * .5, dx: (Math.random() - .5) * .25, z0: .35 + Math.random() * .25, rot: Math.random() * 6.28 }); p.s.visible = true; }
    for (const p of A.humo) if (p.vida > 0) {
      p.edad += dt; const u = p.edad / p.vida; if (u >= 1) { p.vida = 0; p.s.visible = false; continue; }
      p.s.position.set(p.x + p.dx * p.edad, p.h + p.vy * p.edad, p.z); p.s.scale.set(p.z0 * (.7 + u), p.z0 * (1 + u * 1.6), 1);
      p.s.material.rotation = p.rot + p.edad * .3; p.s.material.opacity = Math.sin(Math.PI * u) * .75 * kk;
    }
    // brasas: pocas, chicas y lentas
    A.accB += dt * 12 * kk;
    while (A.accB >= 1) { A.accB -= 1; const p = A.brasas.find(x => x.vida <= 0); if (!p) break; const a = Math.random() * 6.283, r = .3 + Math.random() * .55;
      Object.assign(p, { vida: 1.6 + Math.random() * 1.4, edad: 0, a, r, h: .2 + Math.random() * 1.4, vy: .45 + Math.random() * .7, w: (Math.random() < .5 ? -1 : 1) * (.3 + Math.random() * .6), z: .05 + Math.random() * .06, fase: Math.random() * 6.28 }); p.s.visible = true; }
    for (const p of A.brasas) if (p.vida > 0) {
      p.edad += dt; const u = p.edad / p.vida; if (u >= 1) { p.vida = 0; p.s.visible = false; continue; }
      const a = p.a + p.w * p.edad;
      p.s.position.set(Math.cos(a) * p.r, p.h + p.vy * p.edad, Math.sin(a) * p.r); p.s.scale.setScalar(p.z * (1 - .5 * u));
      p.s.material.opacity = Math.sin(Math.PI * u) * (.6 + .4 * Math.sin(p.edad * 9 + p.fase)) * kk;
    }
  }
  function liberarAura(A) {
    if (A.grupo.parent) A.grupo.parent.remove(A.grupo);
    for (const t of A.piel) if (t.parent) t.parent.remove(t);
    for (const mt of A.mats) mt.dispose();
    for (const s of [...A.brasas, ...A.humo]) s.s.material.dispose();
    A.suelo.geometry.dispose(); A.suelo.material.dispose();
    if (A.suelo2) { A.suelo2.geometry.dispose(); A.suelo2.material.dispose(); }
    if (A.helices) for (const hx of A.helices) { hx.geometry.dispose(); hx.material.dispose(); }
    if (A.rGeo) A.rGeo.dispose(); if (A.rMat) A.rMat.dispose();
    A.zarc.geometry.dispose(); A.zarc.material.dispose(); A.polvo.geometry.dispose(); A.polvo.material.dispose();
  }
  function construir(A) {
    const T = THREE, grupo = new T.Group(), interior = new T.Group(); grupo.add(interior);
    const tex = new T.TextureLoader().load('emotes/aura/assets/sillon.png?v=1'); tex.magFilter = tex.minFilter = T.NearestFilter; tex.colorSpace = T.SRGBColorSpace || tex.colorSpace;
    const mat = new T.MeshLambertMaterial({ map: tex }), K = 1 / 16;
    for (const [f, sz, uv] of CUBOS) {
      const g = new T.BoxGeometry(sz[0] * K, sz[1] * K, sz[2] * K), uvA = g.attributes.uv;
      for (let c = 0; c < 6; c++) {
        const [u0, v0, u1, v1] = uv[c], q = [[u0, v1], [u1, v1], [u0, v0], [u1, v0]];   // esquina sup-izq, sup-der, inf-izq, inf-der (v hacia abajo en la imagen)
        for (let i = 0; i < 4; i++) uvA.setXY(c * 4 + i, q[i][0] / 64, 1 - q[i][1] / 64);
      }
      const m = new T.Mesh(g, mat); m.position.set((f[0] + sz[0] / 2) * K, (f[1] + sz[1] / 2) * K, (f[2] + sz[2] / 2) * K); m.castShadow = m.receiveShadow = true; interior.add(m);
    }
    return { grupo, interior, geos: interior.children.map(m => m.geometry), mat, tex };
  }
  CF_EMOTE.definir({
    id: 302, n: 'Aura', ico: '🪑', k: 300, clip: 'em_302', len: 5.3, dur: 3600, loop: true, exact: true,
    sound: 'emotes/aura/assets/musica.ogg?v=1',
    soundLoop: [3.42, 9.055],   // la cancion suena entera una vez y despues repite solo este tramo (sin la intro); el final ya viene fundido con el inicio del tramo
    onStart(f, a) {
      if (!f.pos) return;
      a.auraSilla = construir();
      const sc = (typeof scene !== 'undefined') ? scene : null; if (sc) sc.add(a.auraSilla.grupo);
      a.auraSilla.sc = sc;
      const au = a.auraNegra = construirAura(f); if (sc) sc.add(au.grupo);
    },
    onTick(f, a, t, dt) {
      const S = a.auraSilla; if (!S) return;
      if (a.auraNegra) { animarAura(a.auraNegra, f, t, dt); presFuente(a, presCerca(f, a.auraNegra.kk || 0)); }
      const p = pose(t);
      // sonidos del sillon: aparece (whoosh), cae al suelo (golpe) y el luchador se sienta (golpe suave del cojin)
      const pos = f.pos, z = S.sfx || (S.sfx = {});
      if (!z.a && t >= .02) { z.a = 1; sfx('an_swing_heavy', pos, .55); }
      if (!z.b && t >= .2) { z.b = 1; sfx('an_hit_mid', pos, .6); }
      if (!z.c && t >= .46) { z.c = 1; sfx('an_hit_light', pos, .7); sfx('an_body_fall', pos, .22); }
      S.grupo.position.set(f.pos.x, f.pos.y, f.pos.z); S.grupo.rotation.y = f.yaw + Math.PI;   // el sillon mira hacia donde mira el luchador (BBS mira a -Z, el juego a +Z)
      const o = window.__auraOff || {}; /* signo del desfase invertido a proposito: el sillon va DETRAS del luchador (probado en el juego) */ S.interior.position.set(o.x || 0, p.y + (o.y || 0), (o.z != null ? o.z : .53125)); S.interior.rotation.x = p.rx; S.interior.scale.setScalar(p.s);
    },
    onEnd(f, a) {
      if (a) presFuente(a, 0);
      if (a && a.auraNegra) { liberarAura(a.auraNegra); a.auraNegra = null; }
      const S = a && a.auraSilla; if (!S) return;
      if (S.sc) S.sc.remove(S.grupo);
      for (const g of S.geos) g.dispose(); S.mat.dispose(); S.tex.dispose(); a.auraSilla = null;
    },
  });
})();
