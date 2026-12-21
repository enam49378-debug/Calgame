/* Despertar de Rocket: Cinemática completa importada de BBS (js/graficos/rocket_ulti_bbs.js → window.CF_ROCKET_ULTI_BBS)
   - Sin barras negras de cine (pantalla completa limpia, ocultando solo #hud)
   - Forma base = Rocket normal; al despertar = Chara (modelo skins_juego/chara + Cuchillo BBS)
   - Respeta skin personalizada en Actor 0 o Rocket base + ojos 3D BBS animados (D.rktClip.eyes)
   - Shader limpio sin luz solar en vacío negro + contorno rojo uniforme (addOutlineOffset) + aura roja pixelada
   - Interpolación escalonada (Paso = 2 ticks = 10fps) solo en Rocket y Chara
   - 6 sonidos personalizados de ElevenLabs sincronizados a los ticks exactos (8, 25, 47, 164, 186, 194)
   - Tick 164 (8.20s): cristal roto procedural en Canvas con filtro óptico detrás
   - Tick 194 (9.70s → 11.55s): Transición 100% 3D estilo Undertale (Corazón 3D nace en el pecho de Chara →
     Chara pasa a silueta blanca/negra y se funde al vacío quedando solo el Corazón 3D latiendo →
     la esfera negra se desvanece al mundo real mientras la cámara retrocede y el Corazón entra en Chara jugable) */
CF.mover('rocketDespertar', function (f) {
  const D = window.CF_ROCKET_ULTI_BBS;
  const T_TRANS = 194 / 20;           // 9.70s (tick 194): transición 3D del Corazón de Undertale
  const T_WORLD = T_TRANS + .78;      // 10.48s: reaparece el mundo real y la cámara retrocede
  const DUR = D ? T_WORLD + 1.08 : 2.8; // 11.56s: la intro (el dueño la ve en el vacío negro)
  // Agujero negro: los DEMÁS ven caer a Rocket (ulti_entrada_hoyo, 1.05 s) y, al terminar la intro, TODOS ven salir a Chara del mismo
  // agujero (ulti_salida_chara, 2.4 s: cuchillo disparado, salto con voltereta, caída y cuchillada). Clips: personajes/rocket/Skills/Ulti/Animation,
  // hechos con tools/autor_rocket_salida.py desde las películas Animacionserverentrada/salida de BBS.
  const CL_ENT = window.RKT_BB_DATA && RKT_BB_DATA.ulti_entrada_hoyo, CL_SAL = window.RKT_BB_DATA && RKT_BB_DATA.ulti_salida_chara;
  const HOYO = !!(D && CL_ENT && CL_SAL);
  const ENT = HOYO ? CL_ENT.length : 0, SAL = HOYO ? CL_SAL.length : 0;
  const DUR_ALL = DUR + SAL;          // intro + salida de Chara
  const T_CAIDA = 1.34, T_AGARRE = 1.30, T_PASE = 1.46, T_MANO = 1.60;   // dentro del clip de salida: aterriza / el cuchillo llega a la mano (ver tools/autor_rocket_salida.py)
  const T_MUS = Math.max(.5, DUR - .36); // 11.20s: termina la pista editada (11.30s) y entra el drop de ulti.mp3 directo al gameplay
  const local = !!f.isPlayer;
  f.vel.x = f.vel.z = 0; f.blocking = false;
  f.iframes = Math.max(f.iframes, DUR_ALL + .5);

  const originPos = f.pos.clone();
  const originYaw = f.yaw;
  const stage = new THREE.Group();
  stage.position.copy(originPos);
  stage.rotation.y = originYaw;
  scene.add(stage);

  // Silencio total del resto del juego (ambiente, emotes, música, voces, otros SFX) durante la cinemática (solo cliente local)
  const SFX_BASE = 'personajes/rocket/Skills/Ulti/Sound/';
  const cineAudios = [];
  let savedAudio = null, audioMuted = false;
  const muteGameAudio = on => {
    if (!local || typeof AUDIO_LEVELS !== 'object' || on === audioMuted) return;
    audioMuted = on;
    if (on) {
      savedAudio = Object.assign({}, AUDIO_LEVELS);
      AUDIO_LEVELS.ambient = 0;
      AUDIO_LEVELS.music = 0;
      AUDIO_LEVELS.emotes = 0;
      AUDIO_LEVELS.voices = 0;
      AUDIO_LEVELS.game = 0;
      if (typeof applyAudioLevels === 'function') applyAudioLevels();
    } else if (savedAudio) {
      Object.assign(AUDIO_LEVELS, savedAudio);
      savedAudio = null;
      if (typeof applyAudioLevels === 'function') applyAudioLevels();
    }
  };
  const stopCineAudios = () => {
    for (const a of cineAudios) { try { a.pause(); a.currentTime = 0; } catch (e) { } }
    cineAudios.length = 0;
  };
  const playCineTrack = (file, vol = 1.0) => {
    if (!local) return null;
    try {
      const gen = (savedAudio ? savedAudio.general : (typeof AUDIO_LEVELS === 'object' ? AUDIO_LEVELS.general : 100)) / 100;
      const gmv = (savedAudio ? savedAudio.game : (typeof AUDIO_LEVELS === 'object' ? AUDIO_LEVELS.game : 100)) / 100;
      const a = new Audio(SFX_BASE + file);
      a.preload = 'auto';
      a.volume = clamp(vol * gen * Math.max(.75, gmv), 0, 1);
      cineAudios.push(a);
      a.play().catch(() => { });
      return a;
    } catch (e) { return null; }
  };
  if (local) {
    muteGameAudio(true);
    if (typeof ULT_MUS === 'object' && ULT_MUS && ULT_MUS.track && ULT_MUS.track.el) {
      try { ULT_MUS.track.el.pause(); ULT_MUS.track.el.currentTime = 0; } catch (e) { }
    }
    playCineTrack('cine_ulti_final.mp3?v=2', 1.0);
  }

  // Ocultar HUD sin poner barras negras de cine (.cine)
  const hudEl = $('hud');
  const savedHudVis = hudEl ? hudEl.style.visibility : '';
  if (local && hudEl) hudEl.style.visibility = 'hidden';

  // Vacío negro puro de Undertale (tick 8 = 0.40s, SOLO cliente local)
  const savedBg = scene.background, savedFog = scene.fog;
  const savedHemi = HEMI.intensity, savedSun = sun.intensity;
  const blackCol = new THREE.Color(0x000000);
  const hiddenScene = new Set();
  let blackoutOn = false, voidMesh = null, voidMat = null, savedSkyDom = true, savedWxSky = true;

  const enforceBlackout = () => {
    if (!local || !blackoutOn) return;
    for (const ch of scene.children) {
      if (ch === stage || ch === uiRoot || ch === camera || ch.isLight) continue;
      if (ch.visible) { ch.visible = false; hiddenScene.add(ch); }
    }
    if (skyDome) skyDome.visible = false;
    if (WX && WX.sky) WX.sky.visible = false;
    for (const q of G.fighters) if (q.model && q.model.root) q.model.root.visible = false;
    const pl = $('plates'); if (pl) pl.style.visibility = 'hidden';
    scene.background = blackCol;
    scene.fog = null;
    sun.intensity = 0;
    HEMI.intensity = 1.0;
  };

  const setBlackout = on => {
    if (!local || on === blackoutOn) return;
    blackoutOn = on;
    if (on) {
      savedSkyDom = skyDome ? skyDome.visible : false;
      savedWxSky = (WX && WX.sky) ? WX.sky.visible : false;
      if (!voidMesh) {
        const vg = new THREE.SphereGeometry(22, 24, 16);
        voidMat = VFX ? VFX.voidMaterial() : new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide, transparent: true, opacity: 1, fog: false });
        voidMesh = new THREE.Mesh(vg, voidMat);
        voidMesh.frustumCulled = false;
        stage.add(voidMesh);
      }
      voidMat.opacity = 1;
      voidMesh.visible = true;
      enforceBlackout();
    } else {
      for (const ch of hiddenScene) ch.visible = true;
      hiddenScene.clear();
      if (skyDome) skyDome.visible = savedSkyDom;
      if (WX && WX.sky) WX.sky.visible = savedWxSky;
      for (const q of G.fighters) if (q.model && q.model.root && q.alive && !q.cineHide) q.model.root.visible = true;
      const pl = $('plates'); if (pl) pl.style.visibility = '';
      scene.background = savedBg;
      scene.fog = savedFog;
      sun.intensity = savedSun;
      HEMI.intensity = savedHemi;
    }
  };

  const _disposables = [];
  // ===== Efectos AAA de la escena del vacío (solo en tu pantalla) =====
  // - personajes con luz de volumen (dos tonos por cara) y contorno de luz (fresnel): frío en Rocket, carmesí en Chara
  // - vacío con humo lento y un resplandor detrás de los personajes (gris azulado con Rocket, rojo con Chara)
  // - brasas de píxeles que suben, charca de luz y sombra de contacto en el piso, aura de fuego pixelado en Chara
  // - brillo del corazón y más bloom durante la escena (window.CF_CINE_BLOOM, lo lee js/graficos/calidad_post.js)
  const VFX = local && D ? (() => {
    const U = { uTime: { value: 0 }, uChara: { value: 0 }, uOp: { value: 1 }, uFocus: { value: new THREE.Vector3(0, 0, -1) } };
    const LUZ_R = { uKey: { value: new THREE.Vector3(-.45, .6, .65).normalize() }, uAmb: { value: .58 }, uRimCol: { value: new THREE.Color(.55, .68, 1) }, uRim: { value: .35 } };
    const LUZ_C = { uKey: { value: new THREE.Vector3(.4, .55, .7).normalize() }, uAmb: { value: .5 }, uRimCol: { value: new THREE.Color(1, .08, .16) }, uRim: { value: .55 } };
    const iluminar = (m, L) => {
      m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, L);
        sh.vertexShader = 'varying vec3 vRkN; varying vec3 vRkV;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vRkN = normalize(normalMatrix * normal); vRkV = -mvPosition.xyz;');
        sh.fragmentShader = 'varying vec3 vRkN; varying vec3 vRkV; uniform vec3 uKey; uniform float uAmb; uniform vec3 uRimCol; uniform float uRim;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
  { vec3 n = normalize(vRkN); vec3 vv = normalize(vRkV);
    float k = dot(n, uKey) * .5 + .5;
    float tono = mix(uAmb, 1.0, smoothstep(.42, .62, k)) + .06 * smoothstep(.85, 1.0, k);   // dos tonos con borde suave + brillo arriba
    // luz de contra: viene de atrás y de un costado; en cubos ilumina solo las caras de ese borde
    float contra = smoothstep(.15, .75, dot(n, normalize(vec3(.75, .35, -.55)))) + .6 * smoothstep(.2, .8, dot(n, normalize(vec3(-.8, .2, -.5))));
    outgoingLight = outgoingLight * tono + uRimCol * contra * uRim * (.35 + .65 * max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b)); }
#include <opaque_fragment>`);
      };
      m.customProgramCacheKey = () => 'rk-void-lit-' + (L === LUZ_C ? 'c' : 'r');
    };
    const voidMaterial = () => {
      const m = new THREE.ShaderMaterial({
        uniforms: U, side: THREE.BackSide, transparent: true, depthWrite: true, fog: false,
        vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec3 vDir; uniform float uTime, uChara, uOp; uniform vec3 uFocus;
          float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
          float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
            return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
                       mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
          void main(){
            vec3 d = normalize(vDir);
            float halo = pow(max(0., dot(d, uFocus)), 3.0);                         // resplandor detrás de los personajes
            vec3 q = d * 2.2 + vec3(0., -uTime * .05, uTime * .03);
            float humo = n3(q) * .6 + n3(q * 2.3 + 4.) * .3 + n3(q * 5.1) * .1;      // humo lento
            humo = smoothstep(.35, .9, humo);
            float suelo = smoothstep(.0, -.35, d.y) * .35;                            // abajo un poco más claro: se siente un piso
            vec3 frio = vec3(.10, .12, .17), rojo = vec3(.55, .02, .06);
            vec3 col = mix(frio, rojo * .55, uChara);
            vec3 c = col * (halo * (.55 + .45 * humo) * (.75 + .25 * sin(uTime * (2. + 4. * uChara))) + humo * .10 + suelo * .25);
            c += vec3(.012, .010, .016);
            gl_FragColor = vec4(c, uOp);
          }`,
      });
      _disposables.push(m);
      return m;
    };
    // brasas de píxeles (cuadraditos que suben y titilan)
    const N = 170, pos = new Float32Array(N * 3), seed = new Float32Array(N);
    for (let i = 0; i < N; i++) { const a = Math.random() * Math.PI * 2, r = .7 + Math.random() * 5.5; pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = Math.random() * 5 - .5; pos[i * 3 + 2] = Math.sin(a) * r; seed[i] = Math.random(); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    const pm = new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `attribute float seed; uniform float uTime; varying float vS; varying float vA;
        void main(){ vec3 p = position; float sp = .25 + seed * .55; p.y = mod(p.y + uTime * sp + seed * 7., 5.5) - .5;
          p.x += sin(uTime * .8 + seed * 20.) * .25; p.z += cos(uTime * .7 + seed * 13.) * .25;
          vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
          gl_PointSize = (10. + seed * 16.) / -mv.z; vS = seed;
          vA = smoothstep(-.5, .4, p.y) * (1. - smoothstep(3.8, 5., p.y)); }`,
      fragmentShader: `uniform float uTime, uChara, uOp; varying float vS; varying float vA;
        void main(){ float tit = .55 + .45 * step(.5, fract(uTime * (3. + vS * 5.) + vS * 9.));
          vec3 frio = vec3(.75, .82, 1.), rojo = mix(vec3(1., .12, .15), vec3(1., .65, .3), step(.8, vS));
          gl_FragColor = vec4(mix(frio * .35, rojo * .9, uChara) * tit * vA * uOp, 1.); }`,
    });
    const brasas = new THREE.Points(pg, pm); brasas.frustumCulled = false; brasas.renderOrder = 5; stage.add(brasas);
    _disposables.push(pg, pm);
    // charca de luz y sombra de contacto en el piso
    const pisoGeo = new THREE.PlaneGeometry(4.2, 4.2); pisoGeo.rotateX(-Math.PI / 2);
    const sombraMat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, fog: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 vUv; uniform float uOp; void main(){ float r = length(vUv - .5) * 2.; gl_FragColor = vec4(0., 0., 0., (1. - smoothstep(.0, .22, r)) * .7 * uOp); }' });
    const charcaMat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 vUv; uniform float uTime, uChara, uOp;
        void main(){ vec2 g = floor(vUv * 56.) / 56.; float r = length(g - .5) * 2.;                     // pixelado como Undertale
          float pool = (1. - smoothstep(.0, .75, r)) * (.7 + .3 * sin(uTime * 3. - r * 9.));
          float anillo = smoothstep(.05, .0, abs(r - fract(uTime * .45) * .95)) * (1. - r);
          vec3 c = mix(vec3(.16, .2, .3) * .55, vec3(1., .05, .12), uChara) * (pool * .16 + anillo * .3 * uChara);
          gl_FragColor = vec4(c * uOp, 1.); }` });
    const sombra = new THREE.Mesh(pisoGeo, sombraMat), charca = new THREE.Mesh(pisoGeo, charcaMat);
    sombra.position.y = .012; charca.position.y = .018; sombra.renderOrder = 6; charca.renderOrder = 7;
    stage.add(charca, sombra); _disposables.push(pisoGeo, sombraMat, charcaMat);
    // aura de fuego pixelado alrededor de Chara (cilindro abierto, más fuerte en los bordes de la silueta)
    const fuegoGeo = new THREE.CylinderGeometry(.46, .55, 2.2, 20, 1, true); fuegoGeo.translate(0, 1.05, 0);
    const fuegoU = { uTime: U.uTime, uA: { value: 0 } };
    const fuegoMat = new THREE.ShaderMaterial({ uniforms: fuegoU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      vertexShader: 'varying vec2 vUv; varying float vEdge; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vec3 n = normalize(normalMatrix * normal); vEdge = 1. - abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
      fragmentShader: `varying vec2 vUv; varying float vEdge; uniform float uTime, uA;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main(){ vec2 g = floor(vUv * vec2(40., 30.)) / vec2(40., 30.);
          float fl = n2(vec2(g.x * 14., g.y * 5. - uTime * 3.2)) * .65 + n2(vec2(g.x * 28., g.y * 9. - uTime * 5.)) * .35;
          float alto = 1. - g.y; float llama = smoothstep(.25, .75, fl * alto * 1.5);
          vec3 c = mix(vec3(.45, 0., .04), vec3(1., .1, .14), llama); c = mix(c, vec3(1., .75, .55), smoothstep(.82, 1., llama));
          float a = llama * pow(vEdge, 2.2) * smoothstep(0., .12, g.y) * uA;
          gl_FragColor = vec4(c * a * .55, 1.); }` });
    const fuego = new THREE.Mesh(fuegoGeo, fuegoMat); fuego.visible = false; fuego.renderOrder = 8; stage.add(fuego);
    _disposables.push(fuegoGeo, fuegoMat);
    // brillo del corazón (detrás del corazón 3D, siempre de frente a la cámara)
    const bcv = document.createElement('canvas'); bcv.width = bcv.height = 128;
    { const g = bcv.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,90,110,1)'); gr.addColorStop(.25, 'rgba(255,20,50,.55)'); gr.addColorStop(1, 'rgba(255,0,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
    const brTex = new THREE.CanvasTexture(bcv), brMat = new THREE.SpriteMaterial({ map: brTex, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true });
    const brillo = new THREE.Sprite(brMat); brillo.visible = false; brillo.renderOrder = 949; stage.add(brillo);
    _disposables.push(brTex, brMat);
    const _cp = new V3();
    return {
      LUZ_R, LUZ_C, iluminar, voidMaterial, fuego, fuegoU, brillo,
      update(t, dt, chara, vacio) {
        U.uTime.value = t;
        U.uChara.value += (chara - U.uChara.value) * Math.min(1, dt * 6);
        U.uOp.value = vacio;
        // el resplandor del fondo siempre queda detrás de los personajes, mirado desde la cámara
        _cp.copy(camera.position); stage.worldToLocal(_cp); _cp.y -= 1.1; if (_cp.lengthSq() > 1e-6) U.uFocus.value.copy(_cp).normalize().negate();
        LUZ_C.uRim.value = .5 + .15 * Math.sin(t * 9);
        brasas.visible = sombra.visible = charca.visible = vacio > .01;
        window.CF_CINE_BLOOM = vacio > .01 ? { strength: .24 + .14 * U.uChara.value, radius: .45, threshold: .84 } : null;
      },
      fin() { window.CF_CINE_BLOOM = null; },
    };
  })() : null;

  // Shader limpio sin luz de sol + contorno rojo uniforme (addOutlineOffset por normales)
  const toVoidShader = (rootObj, matsOut, redOutline, lit) => {
    const mapCache = new Map();
    const outlineMat = redOutline ? new THREE.MeshBasicMaterial({ color: 0xff1133, side: THREE.BackSide, transparent: true, opacity: 0, fog: false }) : null;
    if (outlineMat) { _disposables.push(outlineMat); matsOut.push(outlineMat); }
    const meshes = [];
    rootObj.traverse(o => { if (o.isMesh) meshes.push(o); });
    for (const mesh of meshes) {
      const orig = mesh.material;
      if (!orig) continue;
      if (orig.side === THREE.BackSide && !orig.map) { mesh.visible = false; continue; }
      const convOne = m => {
        if (!m || !m.map) return m;
        const key = m.map.uuid + ':' + (m.alphaTest || 0) + ':' + (m.side || 0);
        if (mapCache.has(key)) return mapCache.get(key);
        const bm = new THREE.MeshBasicMaterial({
          map: m.map, color: 0xffffff, transparent: true,
          alphaTest: m.alphaTest || 0.35, side: m.side, fog: false,
        });
        if (lit && VFX) VFX.iluminar(bm, lit);
        mapCache.set(key, bm);
        _disposables.push(bm);
        matsOut.push(bm);
        return bm;
      };
      mesh.material = Array.isArray(orig) ? orig.map(convOne) : convOne(orig);
      if (outlineMat && mesh.geometry && mesh.geometry.type === 'BoxGeometry' && typeof addOutlineOffset === 'function') {
        const og = addOutlineOffset(mesh.geometry.clone(), 0.26 * PX);
        _disposables.push(og);
        const ol = new THREE.Mesh(og, outlineMat);
        ol.frustumCulled = false;
        mesh.add(ol);
      }
    }
    return outlineMat;
  };

  // --- Efecto procedural de cristal roto en tick 164 (8.20s) ---
  let glassEl = null, glassRaf = 0;
  const showGlassCrack = () => {
    if (!local || glassEl) return;
    G.shake = Math.max(G.shake || 0, .85);
    CAMFX.ca = Math.max(CAMFX.ca || 0, .48);

    const wrap = document.createElement('div');
    wrap.id = 'cf-glass-crack';
    wrap.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9996;overflow:hidden;opacity:1;transition:opacity .32s ease;';

    // con post-proceso: la pantalla se parte de verdad (shader en js/graficos/calidad_post.js); el canvas solo pone los trozos que vuelan
    const real = typeof window.CF_PANTALLA_ROTA_OK === 'function' && window.CF_PANTALLA_ROTA_OK();
    if (real) window.CF_PANTALLA_ROTA = { t0: performance.now(), x: .5, y: .52, seed: 1.7, op: 1 };
    const blur = document.createElement('div');
    blur.style.cssText = 'position:absolute;inset:0;backdrop-filter:blur(2.8px) contrast(1.24) brightness(1.06);-webkit-backdrop-filter:blur(2.8px) contrast(1.24) brightness(1.06);mask-image:radial-gradient(circle at 50% 48%,#000 0%,rgba(0,0,0,.82) 18%,rgba(0,0,0,.22) 48%,transparent 78%);-webkit-mask-image:radial-gradient(circle at 50% 48%,#000 0%,rgba(0,0,0,.82) 18%,rgba(0,0,0,.22) 48%,transparent 78%);';
    if (!real) wrap.appendChild(blur);

    const cv = document.createElement('canvas');
    cv.width = Math.min(1280, window.innerWidth || 1280);
    cv.height = Math.min(720, window.innerHeight || 720);
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;';
    wrap.appendChild(cv);
    document.body.appendChild(wrap);
    glassEl = wrap;

    const ctx = cv.getContext('2d'), W = cv.width, H = cv.height, cx = W * .5, cy = H * .48;
    const maxR = Math.hypot(W, H) * .64;
    let seed = 1642099;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

    const rays = [], N_RAYS = 15;
    for (let i = 0; i < N_RAYS; i++) {
      let ang = (i / N_RAYS) * Math.PI * 2 + (rnd() - .5) * .22;
      const pts = [{ x: cx, y: cy, r: 0 }];
      let r = 0;
      for (let s = 0; s < 8; s++) {
        r += (s === 0 ? 18 : 38 + s * 26) * (.75 + rnd() * .5);
        ang += (rnd() - .5) * .16;
        pts.push({ x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r, r });
      }
      rays.push({ pts, w: 1.5 + rnd() * 1.5 });
    }
    const rings = [0.09, 0.21, 0.37, 0.54].map(fR => rays.map(ry => {
      const target = maxR * fR * (.85 + rnd() * .3);
      let best = ry.pts[1];
      for (const p of ry.pts) if (Math.abs(p.r - target) < Math.abs(best.r - target)) best = p;
      return best;
    }));
    const shards = [];
    for (let i = 0; i < (real ? 46 : 28); i++) {
      const a = rnd() * Math.PI * 2, spd = 200 + rnd() * 560;
      shards.push({
        x: cx + (rnd() - .5) * 32, y: cy + (rnd() - .5) * 32,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 110,
        rot: rnd() * 6.28, vr: (rnd() - .5) * 16,
        sz: (i % 3 ? 4 + rnd() * 10 : 10 + rnd() * 20), red: i % 9 === 0,
      });
    }

    const t0 = performance.now();
    const drawFrame = now => {
      if (!glassEl) return;
      const el = (now - t0) / 1000;
      ctx.clearRect(0, 0, W, H);
      const prog = el < .03 ? .25 : el < .065 ? .58 : 1.0;
      const limR = maxR * prog;

      if (!real && el < .20) {
        const fk = 1 - el / .20;
        const gr = ctx.createRadialGradient(cx, cy, 2, cx, cy, W * .42);
        gr.addColorStop(0, `rgba(255,255,255,${(.9 * fk).toFixed(3)})`);
        gr.addColorStop(.32, `rgba(255,25,55,${(.32 * fk).toFixed(3)})`);
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      }

      for (let ri = 0; ri < 2; ri++) {
        if (real || prog < (ri === 0 ? .24 : .55)) continue;
        for (let i = 0; i < N_RAYS; i++) {
          const a = rings[ri][i], b = rings[ri][(i + 1) % N_RAYS];
          const p0 = ri === 0 ? { x: cx, y: cy } : rings[0][i];
          ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.closePath();
          ctx.fillStyle = (i + ri) % 4 === 0 ? 'rgba(255,255,255,0.11)' : (i + ri) % 4 === 1 ? 'rgba(175,235,255,0.08)' : 'rgba(255,255,255,0.03)';
          ctx.fill();
        }
      }

      const strokeCracks = (ox, oy, col, lwMul) => {
        ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (const ry of rays) {
          ctx.lineWidth = ry.w * lwMul;
          ctx.beginPath(); ctx.moveTo(ry.pts[0].x + ox, ry.pts[0].y + oy);
          for (let k = 1; k < ry.pts.length; k++) {
            if (ry.pts[k].r > limR) break;
            ctx.lineTo(ry.pts[k].x + ox, ry.pts[k].y + oy);
          }
          ctx.stroke();
        }
        for (let ri = 0; ri < rings.length; ri++) {
          if (prog < (ri === 0 ? .22 : ri === 1 ? .52 : .95)) continue;
          ctx.lineWidth = Math.max(.6, (1.7 - ri * .32) * lwMul);
          const rg = rings[ri];
          ctx.beginPath(); ctx.moveTo(rg[0].x + ox, rg[0].y + oy);
          for (let i = 1; i <= rg.length; i++) { const p = rg[i % rg.length]; ctx.lineTo(p.x + ox, p.y + oy); }
          ctx.stroke();
        }
      };
      if (!real) {
        strokeCracks(2, 2, 'rgba(0,0,0,0.82)', 1.4);
        strokeCracks(-1.4, 0, 'rgba(255,30,70,0.48)', .85);
        strokeCracks(1.4, 0, 'rgba(130,235,255,0.48)', .85);
        strokeCracks(0, 0, 'rgba(250,253,255,0.95)', 1.0);
      }

      if (el < 1.25) {
        const aSh = Math.max(0, 1 - el / 1.2);
        for (const sh of shards) {
          const sx = sh.x + sh.vx * el, sy = sh.y + sh.vy * el + 460 * el * el;
          ctx.save(); ctx.translate(sx, sy); ctx.rotate(sh.rot + sh.vr * el);
          const z = sh.sz, gl = Math.max(0, Math.sin(sh.rot + sh.vr * el * 1.3));   // el brillo cambia al girar (atrapa la luz)
          ctx.beginPath(); ctx.moveTo(0, -z * .7); ctx.lineTo(z * .62, -z * .1); ctx.lineTo(z * .4, z * .5); ctx.lineTo(-z * .45, z * .42); ctx.lineTo(-z * .3, -z * .2); ctx.closePath();
          const gd = ctx.createLinearGradient(-z, -z, z, z);
          if (sh.red) { gd.addColorStop(0, `rgba(255,120,140,${(.8 * aSh).toFixed(3)})`); gd.addColorStop(1, `rgba(120,0,20,${(.35 * aSh).toFixed(3)})`); }
          else { gd.addColorStop(0, `rgba(255,255,255,${((.25 + .6 * gl) * aSh).toFixed(3)})`); gd.addColorStop(.5, `rgba(190,225,255,${(.14 * aSh).toFixed(3)})`); gd.addColorStop(1, `rgba(120,160,200,${(.06 * aSh).toFixed(3)})`); }
          ctx.fillStyle = gd; ctx.fill();
          ctx.strokeStyle = `rgba(255,255,255,${((.45 + .5 * gl) * aSh).toFixed(3)})`; ctx.lineWidth = 1.2; ctx.stroke();
          if (gl > .85) { ctx.fillStyle = `rgba(255,255,255,${(aSh * (gl - .85) * 6).toFixed(3)})`; ctx.fillRect(-1.5, -z * .55, 3, 3); }
          ctx.restore();
        }
      }
      if (real && el < 1.0) {
        for (let i = 0; i < 70; i++) {
          const a = (i * 2.39996) % (Math.PI * 2), sp = 120 + (i * 37 % 100) * 7, d = sp * el;
          const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d + 300 * el * el, tw = .5 + .5 * Math.sin(el * 40 + i);
          ctx.fillStyle = `rgba(255,255,255,${((1 - el) * tw * .9).toFixed(3)})`; ctx.fillRect(x, y, 2, 2);
        }
      }
      if (el < 1.7) glassRaf = requestAnimationFrame(drawFrame);
    };
    glassRaf = requestAnimationFrame(drawFrame);
  };
  const hideGlassCrack = () => {
    const pr = window.CF_PANTALLA_ROTA;
    if (pr) {
      const t0 = performance.now(), fade = () => { if (window.CF_PANTALLA_ROTA !== pr) return; const k = (performance.now() - t0) / 320; if (k >= 1) { window.CF_PANTALLA_ROTA = null; return; } pr.op = 1 - k; requestAnimationFrame(fade); };
      requestAnimationFrame(fade);
    }
    if (glassRaf) { cancelAnimationFrame(glassRaf); glassRaf = 0; }
    if (!glassEl) return;
    const el = glassEl; glassEl = null;
    el.style.opacity = '0';
    setTimeout(() => { try { el.remove(); } catch (e) { } }, 340);
  };

  const makeActorCanvas = (url, fallbackCol, onReady) => {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = fallbackCol || '#222'; ctx.fillRect(0, 0, 64, 64);
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, 64, 64);
      ctx.drawImage(img, 0, 0, 64, 64);
      if (onReady) onReady(cv, ctx);
    };
    img.src = url;
    return cv;
  };

  const toTrack = clip => {
    if (!clip || !clip.samples) return null;
    const tr = clip.samples.map(row => ({ t: row[0], p: Object.fromEntries(clip.channels.map((k, i) => [k, row[i + 1]])) }));
    tr.cinematic = true;
    return tr;
  };

  const sampleArr = (arr, t) => {
    if (!arr || !arr.length) return null;
    const fidx = clamp(t * (D ? D.fps : 30), 0, arr.length - 1);
    const i0 = Math.floor(fidx), i1 = Math.min(arr.length - 1, i0 + 1), u = fidx - i0;
    const a = arr[i0], b = arr[i1];
    if (i0 === i1) return a;
    const out = new Array(a.length);
    for (let k = 0; k < a.length; k++) out[k] = a[k] + (b[k] - a[k]) * u;
    return out;
  };

  let rktM = null, chrM = null, rktAnim = null, chrAnim = null, rktTrack = null, chrTrack = null;
  let chrKnife = null, rktProxy = null, uiMeshes = [], uiRoot = null;
  const rktSkmF = { alive: true, eyeAnim: null, eyeAnimT: null };
  const chrSkmF = { alive: true, action: { name: 'awaken' } };   // peleador falso para la cara de las skins con modelo
  const rktVoidMats = [], chrVoidMats = [];
  let chrOutlineMat = null;

  // Corazón 3D de Determinación para la transición 3D del tick 194
  const soul3d = typeof makePixelHeart === 'function' ? makePixelHeart(1.15, '#ff0028') : null;
  if (soul3d) {
    soul3d.grp.visible = false;
    soul3d.grp.renderOrder = 950;
    soul3d.mat.depthTest = false;
    soul3d.hiMat.depthTest = false;
    stage.add(soul3d.grp);
  }


  // ===== Agujero negro en el piso (lo ven todos): disco negro con remolino que se enfurece mientras espera a Chara =====
  // el dueño lo ve aparecer al volver el mundo real (el corazón cae dentro); los demás desde el primer instante (Rocket cae en él)
  let hole = null, holeKnife = null, emerged = false, landed = false, caught = false;
  const _hw = new V3(), _hk = new V3(), _hd = new V3(), _hl = new V3(), _z = new V3(0, 0, 1), _y = new V3(0, 1, 0);
  if (HOYO) {
    const U = { uTime: { value: 0 }, uOpen: { value: 0 }, uRage: { value: 0 }, uFlash: { value: 0 } };
    const geo = new THREE.PlaneGeometry(5, 5); geo.rotateX(-Math.PI / 2);
    const mat = new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 vUv; uniform float uTime, uOpen, uRage, uFlash;
        void main(){
          vec2 p = (vUv - .5) * 5.; float r = length(p), an = atan(p.y, p.x);
          float R = .95 * uOpen;                                               // radio del agujero (m)
          float disco = 1. - smoothstep(R - .06, R + .02, r);
          float sw = .5 + .5 * sin(an * 3. + r * 7. - uTime * (3. + 5. * uRage));         // brazos del remolino
          float sw2 = .5 + .5 * sin(an * 5. - r * 11. + uTime * (4. + 6. * uRage));
          float borde = smoothstep(R + .95, R, r) * smoothstep(R - .1, R + .04, r);          // anillo de acreción
          vec3 frio = vec3(.42, .12, .85), rojo = vec3(1., .08, .18);
          vec3 col = mix(frio, rojo, uRage) * (.35 + .9 * sw) + vec3(1., .75, .85) * sw2 * borde * .35 * (.4 + uRage);
          float a = max(disco, borde * (.25 + .6 * sw) * uOpen);
          col = mix(col, vec3(.02, 0., .03) + vec3(.2, .02, .06) * sw2 * (1. - smoothstep(0., R, r)) * uRage, disco);
          col += vec3(1., .85, .9) * uFlash * (1. - smoothstep(0., R + 1.4, r));
          a = clamp(a + uFlash * .5 * (1. - smoothstep(0., R + 1.4, r)), 0., 1.);
          gl_FragColor = vec4(col, a * min(1., uOpen * 3.));
        }`,
    });
    const mesh = new THREE.Mesh(geo, mat); mesh.position.y = .03; mesh.renderOrder = 6; mesh.visible = false; mesh.frustumCulled = false;
    stage.add(mesh); _disposables.push(geo, mat);
    hole = { mesh, U, op: 0 };
    holeKnife = buildKnife(1.0); holeKnife.visible = false; holeKnife.castShadow = false; stage.add(holeKnife);
  }
  const holeTick = (t, dt) => {
    if (!hole) return;
    const tOpen = local ? T_WORLD - .12 : 0, tClose = DUR + T_CAIDA + .5;
    let op = t < tOpen ? 0 : 1 - Math.pow(1 - clamp((t - tOpen) / .45, 0, 1), 3);
    if (t > tClose) op *= 1 - clamp((t - tClose) / .7, 0, 1);
    const wait = local ? clamp((t - T_WORLD) / (DUR - T_WORLD), 0, 1) : clamp((t - ENT) / (DUR - ENT), 0, 1);
    const U = hole.U;
    if (hole.op <= 0 && op > 0) { stage.localToWorld(_hw.set(0, .1, 0)); sfx('boom', _hw, .8); ringAt(_hw, '#8a2bff', 3.2, .5, 'flat'); }
    hole.op = op;
    U.uTime.value += dt; U.uOpen.value = op; U.uRage.value = t >= DUR ? 1 : wait;
    U.uFlash.value = Math.max(0, U.uFlash.value - dt * 2.4);
    hole.mesh.visible = op > .01;
    if (op > .2 && Math.random() < Math.min(1, dt * (14 + 40 * U.uRage.value))) {   // brasas que el agujero chupa y escupe
      const an = Math.random() * TAU, rr = .9 + Math.random() * 1.3;
      stage.localToWorld(_hw.set(Math.cos(an) * rr, .08, Math.sin(an) * rr));
      emit(_hw.x, _hw.y, _hw.z, -Math.sin(an) * 1.6 - Math.cos(an) * .9, 1 + Math.random() * 2.2 * (.4 + U.uRage.value), Math.cos(an) * 1.6 - Math.sin(an) * .9,
        Math.random() < .5 ? '#ff1e44' : '#7a2bff', .1 + Math.random() * .08, .55, -.2, 1);
    }
    if (!local && wait > .3 && !landed && Math.random() < dt * 2) { stage.localToWorld(_hw.set(0, .1, 0)); shakeFrom(_hw, .06 + .08 * wait); }
  };
  // el cuchillo sale disparado del agujero, gira en lo alto y baja a la mano de Chara
  const knifeTick = ts => {
    if (!holeKnife || caught) return;
    const m = f.model;
    let on = ts >= .25;
    if (on) {
      m.root.updateMatrixWorld(true);
      // mano izquierda (atrapa) y derecha (la de siempre)
      if (m.armL) { m.armL.localToWorld(_hl.set(0, -10 * PX, 0)); stage.worldToLocal(_hl); } else _hl.set(.4, 1.2, .5);
      if (m.gripRot) { m.gripRot.getWorldPosition(_hk); stage.worldToLocal(_hk); } else _hk.set(-.4, 1.2, .5);
      const up = clamp((ts - .25) / .38, 0, 1), dive = clamp((ts - .95) / (T_AGARRE - .95), 0, 1);
      if (ts < T_AGARRE) {
        const yUp = .1 + 4.4 * (1 - Math.pow(1 - up, 3));
        _hw.set(Math.sin(ts * 3) * .35 * (1 - dive), yUp + Math.sin(ts * 7) * .12 * (1 - dive), .25 * up);
        _hw.lerp(_hl, dive * dive * dive);
        if (dive > 0) { _hd.copy(_hl).sub(_hw); if (_hd.lengthSq() > 1e-4) holeKnife.quaternion.setFromUnitVectors(_z, _hd.normalize()); }
        else { holeKnife.rotation.set(-Math.PI / 2 + Math.sin(ts * 5) * .25, 0, 0); holeKnife.rotateOnWorldAxis(_y, ts * (up < 1 ? 16 : 5)); }
      } else if (ts < T_PASE) {
        _hw.copy(_hl); holeKnife.rotation.set(0, 0, 0);   // sujeto en la izquierda, la punta hacia adelante
      } else {
        const k = clamp((ts - T_PASE) / (T_MANO - T_PASE), 0, 1);   // lanzado de una mano a la otra, en arco y girando
        _hw.lerpVectors(_hl, _hk, k * k * (3 - 2 * k)); _hw.y += Math.sin(k * Math.PI) * .45;
        holeKnife.rotation.set(0, 0, 0); holeKnife.rotateX(-k * Math.PI * 4);
      }
      holeKnife.position.copy(_hw);
      if (Math.random() < .6) { stage.localToWorld(_hd.copy(_hw)); emit(_hd.x, _hd.y, _hd.z, 0, .2, 0, Math.random() < .5 ? '#ff1e38' : '#1a0006', .09, .3, 0, 1); }
    }
    holeKnife.visible = on;
    if (ts >= T_AGARRE && !hole.catchFx) {
      hole.catchFx = true; hole.U.uFlash.value = .6;
      ringAt(chestOf(f), '#ff1133', 2.2, .3, 'face'); burst(chestOf(f), 14, '#ff1133', 6, .12, .4, 0); sfx('draw', f.pos);
    }
    if (ts >= T_MANO) {   // la derecha lo recibe: desde aquí es el cuchillo de su mano de siempre
      caught = true; holeKnife.visible = false; f._charaKnife = true;
      ringAt(chestOf(f), '#ffffff', 1.4, .2, 'face'); sfx('draw', f.pos);
    }
  };
  // salida de Chara (t = segundos desde que acaba la intro)
  const emergeTick = (a, ts, dt) => {
    if (!emerged) {
      emerged = true;
      setBlackout(false);
      f.cineHide = false; f._charaFace = true; f._charaKnife = false;
      a.bbClip = 'ulti_salida_chara'; a.bbStart = DUR;
      if (local && hudEl) hudEl.style.visibility = savedHudVis;
      if (rktM) rktM.root.visible = false;
      if (chrM) chrM.root.visible = false;
      for (const p of auraPix) p.m.visible = false;
      if (soul3d) soul3d.grp.visible = false;
      if (VFX) VFX.brillo.visible = false;
      if (f.model && f.model.root) f.model.root.visible = true;
      if (f.spear) { f.spear.visible = false; }
      stage.localToWorld(_hw.set(0, .1, 0)); sfx('boom', _hw, 1); shakeFrom(_hw, .35);
      if (hole) hole.U.uFlash.value = .9;
    }
    knifeTick(ts);
    if (!landed && ts >= T_CAIDA) {
      landed = true;
      stage.localToWorld(_hw.set(0, .08, 0));
      ringAt(_hw, '#ff2040', 4.2, .45, 'flat'); ringAt(_hw, '#ffffff', 2.4, .25, 'flat');
      burst(_hw, 26, '#ff1133', 9, .15, .5, 0); burst(_hw, 14, '#d8d0c0', 5, .2, .6, 2);
      sfx('land', _hw, 1); shakeFrom(_hw, .55);
      if (local) G.fovKick = Math.max(G.fovKick || 0, 9);
      if (hole) hole.U.uFlash.value = 1;
    }
    if (hole && ts > T_CAIDA - .1 && ts < T_CAIDA + .5 && Math.random() < dt * 40) {   // polvo y brasas del aterrizaje
      const an = Math.random() * TAU; stage.localToWorld(_hw.set(Math.cos(an) * 1.1, .08, Math.sin(an) * 1.1));
      emit(_hw.x, _hw.y, _hw.z, Math.cos(an) * 2.2, 1.2, Math.sin(an) * 2.2, Math.random() < .6 ? '#ff1e38' : '#d8d0c0', .13, .4, .5, 1);
    }
    f.iframes = Math.max(f.iframes, .3);
  };

  if (D && local) {
    f.cineHide = true;
    const hasCustom = !!f.customSkin;
    let rktCv;
    if (hasCustom) {
      rktCv = document.createElement('canvas'); rktCv.width = 64; rktCv.height = 64;
      const rctx = rktCv.getContext('2d');
      // f.customSkin solo dice si hay skin propia; la imagen está en f.skin (canvas de la skin)
      if (f.skin) { try { rctx.drawImage(f.skin, 0, 0, 64, 64); } catch (e) { } }
    } else {
      rktCv = makeActorCanvas('personajes/rocket/skin_base_bbs.png', '#1a1e26', (cv, ctx) => {
        for (const cx of [1, 2, 5, 6]) for (const ry of [5, 6]) { ctx.clearRect(8 + cx, 8 + ry, 1, 1); ctx.clearRect(40 + cx, 8 + ry, 1, 1); }
        if (rktM && rktM.tex) rktM.tex.needsUpdate = true;
      });
    }
    // skin del juego con modelo (Ali...): el actor de Rocket en la cinemática es ese modelo
    const skmId = f.skinModelo || (f.model && typeof f.model.skinModelo === 'string' ? f.model.skinModelo : null);
    rktM = buildFighterModel(f.ch, rktCv, rktCv, hasCustom ? !!f.customSlim : true, stage, skmId ? { skinModelo: skmId } : null);
    stage.add(rktM.root);
    rktAnim = new Animator(rktM); rktAnim.bbR6 = true;
    rktTrack = toTrack(D.rktClip);

    // ojos de la skin personalizada: los guardados con el editor de ojos o, si no tiene, se arman desde los píxeles de su cara
    let ojosO = hasCustom ? f.ojosCF : null;
    if (hasCustom && !ojosO && !skmId && typeof ojosDesdeSkin === 'function') {
      const fi = f.faceInfo;
      const row = fi && (fi.ok || fi.visor) ? fi.row : 3;
      try { ojosO = ojosDesdeSkin(rktCv, fi && fi.tall ? 2 : 1, clamp(row, 2, 6)); } catch (e) { ojosO = null; }
    }
    rktProxy = { model: rktM, facePreset: hasCustom || skmId ? null : 'rocket', eyes3d: null, ojosCF: ojosO };
    if (skmId) { /* la skin del juego trae sus propios ojos */ }
    else if (hasCustom && ojosO && typeof ojosAttach === 'function') {
      ojosAttach(rktProxy, ojosO);
      const e3 = rktProxy.eyes3d;
      if (e3 && e3.grp) {
        e3.grp.visible = true;
        // abre los huecos de los ojos en la skin de la cinemática (como hace el juego) para que se vean los ojos 3D animados
        const o = ojosO, f0 = e3.fila, g = rktCv.getContext('2d');
        if (f0 >= 1 && o.parpado) { g.fillStyle = `rgb(${o.parpado[0]},${o.parpado[1]},${o.parpado[2]})`; for (const cx of [1, 2, 5, 6]) { g.fillRect(8 + cx, 8 + f0 - 1, 1, 1); g.clearRect(40 + cx, 8 + f0 - 1, 1, 1); } }
        for (let r = 0; r < (o.alto || 2); r++) for (const cx of [1, 2, 5, 6]) { g.clearRect(8 + cx, 8 + f0 + r, 1, 1); g.clearRect(40 + cx, 8 + f0 + r, 1, 1); }
        if (rktM.tex) rktM.tex.needsUpdate = true;
      }
    } else if (!hasCustom && typeof bbsEyesAttach === 'function') {
      bbsEyesAttach(rktProxy);
      if (rktProxy.eyes3d && rktProxy.eyes3d.grp) rktProxy.eyes3d.grp.visible = true;
    }
    toVoidShader(rktM.root, rktVoidMats, false, VFX && VFX.LUZ_R);

    const chrCv = makeActorCanvas('personajes/rocket/skin_chara.png', '#2e7d32', () => {
      if (chrM && chrM.tex) chrM.tex.needsUpdate = true;
    });
    // Chara es un MODELO (skins_juego/chara, oculta en la lista): ojos que parpadean y miran, pelo con física
    const charaModelo = window.CF_SKINS_MODELO && CF_SKINS_MODELO.chara ? { skinModelo: 'chara' } : null;
    chrM = buildFighterModel(f.ch, chrCv, chrCv, true, stage, charaModelo);
    stage.add(chrM.root);
    chrAnim = new Animator(chrM); chrAnim.bbR6 = true;
    chrTrack = toTrack(D.chrClip);
    chrOutlineMat = toVoidShader(chrM.root, chrVoidMats, true, VFX && VFX.LUZ_C);
    chrVoidMats.forEach(m => { m.opacity = 0; });

    chrKnife = buildKnife(1.0);
    toVoidShader(chrKnife, chrVoidMats, false, VFX && VFX.LUZ_C);
    chrKnife.visible = false;
    if (chrM.gripRot) chrM.gripRot.add(chrKnife);

    if (local && D.ui && D.ui.length) {
      uiRoot = new THREE.Group();
      scene.add(uiRoot);
      const loader = new THREE.TextureLoader();
      for (const item of D.ui) {
        const tx = loader.load(item.tex);
        tx.magFilter = tx.minFilter = THREE.NearestFilter; tx.generateMipmaps = false;
        tx.colorSpace = THREE.SRGBColorSpace;
        const geo = new THREE.PlaneGeometry(0.84, 0.328);
        const mat = new THREE.MeshBasicMaterial({ map: tx, transparent: true, opacity: 1, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.visible = false;
        mesh.renderOrder = 999;
        uiRoot.add(mesh);
        uiMeshes.push({ mesh, mat, item });
        _disposables.push(tx, geo, mat);
      }
    }
  }

  // Aura roja pixelada 3D alrededor de Chara
  const auraGeo = new THREE.BoxGeometry(1.0 * PX, 1.0 * PX, 1.0 * PX);
  const auraMat1 = new THREE.MeshBasicMaterial({ color: VFX ? 0xcc1a2e : 0xff1133, transparent: true, opacity: .92, fog: false, blending: VFX ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !VFX });
  const auraMat2 = new THREE.MeshBasicMaterial({ color: VFX ? 0x8a3a2a : 0x7a0018, transparent: true, opacity: .88, fog: false, blending: VFX ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !VFX });
  _disposables.push(auraGeo, auraMat1, auraMat2);
  const auraPix = [];
  for (let i = 0; i < 30; i++) {
    const pm = new THREE.Mesh(auraGeo, i % 3 ? auraMat1 : auraMat2);
    pm.visible = false;
    stage.add(pm);
    auraPix.push({ m: pm, ph: i / 30, ang: i * 2.39996, rad: .36 + (i % 5) * .11, spd: .75 + (i % 4) * .22 });
  }

  // Cámara exacta BBS + pullback 3D suave desde el Corazón al mundo real
  const _pos = new V3(), _look = new V3(), _heartStart = new V3(), _heartEnd = new V3(0, HOYO ? .12 : 1.25, 0);
  let worldRestored = false, camStartPos = null, camStartLook = null, camStartFov = 0;
  // ===== Efectos de cámara encima del plano de BBS (no cambian el encuadre, le dan peso) =====
  // golpes sincronizados con la animación: zoom de golpe (fov), giro, temblor suave y separación de colores
  // fov: zoom de golpe · roll: giro · sh: temblor · ca: color corrido · bl: desenfoque hacia el centro
  // fl: destello [r,g,b,fuerza] · ds: se apaga el color · dz: la cámara retrocede y vuelve (resorte) · pre: se abre antes del golpe
  const GOLPES = [
    { t: 2.40, fov: -3, roll: .02, sh: .12, ca: .12, bl: .25, fl: [.6, 0, .08, .22] },         // aparece Chara
    { t: 3.60, fov: -2, roll: -.015, ca: .2, bl: .35 },                                      // corte de plano
    { t: 5.42, fov: -6, roll: .04, sh: .35, ca: .18, bl: .6, fl: [1, 1, 1, .25], dz: .18 },  // golpe fuerte a Rocket
    { t: 7.56, fov: -4, roll: -.028, sh: .25, ca: .1, bl: .4, dz: .1 },                      // lo vuelve a sacudir
    // CHOQUE CON LA PANTALLA: se abre un instante antes, golpe seco hacia adentro, la cámara rebota hacia atrás,
    // la imagen pierde el color un momento, destello blanco y desenfoque fuerte hacia el impacto
    { t: 8.20, fov: -16, roll: .09, sh: .5, ca: .45, bl: 1.3, fl: [1, 1, 1, .85], ds: .65, dz: .45, pre: 5, dec: 5 },
    { t: 8.33, fov: -4, roll: -.045, sh: .35, ca: .15, bl: .4, dz: -.12 },                   // rebote
    { t: 9.27, fov: -6, ca: .35, bl: .5, fl: [.9, .05, .1, .3] },                             // sale el cuchillo
    { t: 9.70, fov: -8, sh: .2, ca: .28, bl: .7, fl: [1, .1, .15, .5], ds: .3 },              // nace el corazón
    { t: T_WORLD, fov: 0, bl: .8, fl: [1, 1, 1, .6] },                                        // vuelve al mundo
  ];
  const golpeHecho = {};
  const fxOk = typeof window.CF_CINE_FX_OK === 'function' && window.CF_CINE_FX_OK();
  const camFx = (t, dt) => {
    let fov = 0, roll = 0, bl = 0, ds = 0, dz = 0, fr = 0, fg = 0, fb = 0, fa = 0;
    GOLPES.forEach((g, i) => {
      const d = t - g.t;
      if (g.pre && d < 0 && d > -.14) fov += g.pre * Math.sin((d + .14) / .14 * Math.PI * .5);   // anticipación
      if (d < 0) return;
      if (!golpeHecho[i]) { golpeHecho[i] = true; if (g.sh) G.shake = Math.max(G.shake || 0, g.sh); if (g.ca) CAMFX.ca = Math.max(CAMFX.ca || 0, g.ca); }
      const e = d < .04 ? d / .04 : Math.exp(-(d - .04) * (g.dec || 6.5));   // entra de golpe y se va suave
      fov += g.fov * e; roll += (g.roll || 0) * e * Math.cos(d * 18);
      bl += (g.bl || 0) * Math.exp(-d * 9);
      ds += (g.ds || 0) * Math.exp(-d * 6);
      if (g.dz) dz += g.dz * Math.exp(-d * 6) * Math.cos(d * 20);
      if (g.fl) { const a = g.fl[3] * Math.exp(-d * 13); fr += g.fl[0] * a; fg += g.fl[1] * a; fb += g.fl[2] * a; fa += a; }
    });
    // cámara en mano: respiración lenta (más nerviosa cuando aparece Chara)
    const ch = t > 2.4 ? 1 : 0, amp = .0035 + .003 * ch;
    const hx = (Math.sin(t * 1.3) * .6 + Math.sin(t * 2.9 + 1.7) * .3 + Math.sin(t * 7.1 + .4) * .1 * ch) * amp;
    const hy = (Math.sin(t * 1.1 + 2.1) * .6 + Math.sin(t * 3.3 + .5) * .3 + Math.sin(t * 6.3 + 2.2) * .1 * ch) * amp;
    // latido de Determinación mientras está Chara: el plano respira con el corazón
    const lat = ch && t < 9.7 ? Math.pow(Math.max(0, Math.sin(t * 7.2)), 8) * .9 : 0;
    // temblor suave (no salta de cuadro a cuadro): baja solo
    const sk = G.shake || 0;
    const sx = (Math.sin(t * 47.3) * .6 + Math.sin(t * 89.1 + 1.3) * .4) * sk * .012, sy = (Math.sin(t * 53.7 + 2.1) * .6 + Math.sin(t * 77.9) * .4) * sk * .012;
    if (sk > 0) G.shake = Math.max(0, sk - dt * 2.4);
    if (fxOk) {
      // franjas negras de cine (entran al empezar y salen al volver al mundo), viñeta que se cierra con Chara y late con el corazón
      const barsIn = clamp(t / .45, 0, 1), barsOut = t > T_WORLD ? clamp(1 - (t - T_WORLD) / (DUR - T_WORLD), 0, 1) : 1;
      const fx = window.CF_CINE_FX || (window.CF_CINE_FX = {});
      fx.bars = .085 * barsIn * barsIn * (3 - 2 * barsIn) * barsOut * barsOut;
      fx.vig = (.22 + .28 * ch + lat * .25) * barsOut;
      fx.blur = Math.min(1.6, bl); fx.cx = .5; fx.cy = .52; fx.desat = Math.min(.8, ds);
      fx.flash = fa > .002 ? [fr / fa, fg / fa, fb / fa, Math.min(.9, fa)] : null;
    }
    return { fov: fov - lat, roll: roll + Math.sin(t * .9) * .006 * ch, px: hx + sx, py: hy + sy, dz };
  };
  if (local && D) {
    G.camScript = {
      fn(dt) {
        const a = f.action;
        if (!f.alive || !a || a.name !== 'rkAwaken') return false;
        const t = a.t;

        if (t < T_WORLD) {
          if (blackoutOn) enforceBlackout();
          const c = sampleArr(D.cam, Math.min(t, D.dur));
          if (!c) return false;
          const dir = fwd(originYaw), perp = rightOf(originYaw);
          const yw = c[3] * Math.PI / 180, pt = c[4] * Math.PI / 180, cp = Math.cos(pt);
          _pos.copy(originPos).addScaledVector(perp, c[0]).addScaledVector(dir, c[2]); _pos.y += c[1];
          const fx = camFx(t, dt);
          _look.copy(_pos).addScaledVector(dir, Math.cos(yw) * cp).addScaledVector(perp, Math.sin(yw) * cp); _look.y -= Math.sin(pt);
          camera.position.copy(_pos); camera.up.set(0, 1, 0); camera.lookAt(_look);
          camera.rotateZ(c[5] * Math.PI / 180 + CAMFX.roll + fx.roll);
          camera.rotateY(fx.px); camera.rotateX(fx.py); if (fx.dz) camera.translateZ(fx.dz);
          const fov = clamp((c[6] || 45) + fx.fov, 18, 105);
          cam.fov = fov; camera.fov = fov; camera.updateProjectionMatrix();
          camStartPos = _pos.clone();
          camStartLook = _look.clone();

          if (uiRoot && uiMeshes.length) {
            uiRoot.position.copy(camera.position);
            uiRoot.quaternion.copy(camera.quaternion);
            for (const u of uiMeshes) {
              const fr = sampleArr(u.item.frames, Math.min(t, D.dur));
              if (!fr) continue;
              const vis = fr[0] >= .5 && fr[1] > .01 && t < T_TRANS;
              u.mesh.visible = vis;
              if (!vis) continue;
              u.mat.opacity = fr[1];
              const ro = u.item.relOff || [0, 0, 0.75];
              u.mesh.position.set(ro[0] + fr[2], ro[1] + fr[3], -(ro[2] + fr[4]));
              u.mesh.rotation.order = 'ZYX';
              u.mesh.rotation.set(fr[5], fr[6], fr[7]);
              u.mesh.scale.set(fr[8] || 1, fr[9] || 1, fr[10] || 1);
            }
          }
        } else {
          // Pullback 3D suave desde el último plano BBS hasta la cámara de combate detrás de Chara
          const k = clamp((t - T_WORLD) / (DUR - T_WORLD), 0, 1);
          const sm = k >= 1 ? 1 : 1 - Math.pow(2, -10 * k);   // sale rápido y frena suave
          const dir = fwd(originYaw), pitch = .22, cpp = Math.cos(pitch);
          const d3 = new V3(dir.x * cpp, -Math.sin(pitch), dir.z * cpp), Rr = rightOf(originYaw);
          const foc = cam.focus ? cam.focus : new V3(originPos.x, originPos.y + 1.65, originPos.z);
          const endPos = foc.clone().addScaledVector(d3, -(cam.roomDist || cam.dist)).addScaledVector(Rr, cam.shoulder || 0);
          const endLook = endPos.clone().add(d3);
          if (camStartPos && camStartLook) {
            _pos.lerpVectors(camStartPos, endPos, sm); _pos.y += Math.sin(sm * Math.PI) * .6;   // sube en arco
            _look.lerpVectors(camStartLook, endLook, sm);
          } else {
            _pos.copy(endPos); _look.copy(endLook);
          }
          camera.position.copy(_pos); camera.up.set(0, 1, 0); camera.lookAt(_look);
          camera.rotateZ(Math.sin(k * Math.PI) * .05 * (1 - k));   // un poco de giro que se endereza al llegar
          if (!camStartFov) camStartFov = camera.fov;
          const fov = camStartFov + ((cam.fov || 70) - camStartFov) * sm - Math.exp(-k * 9) * 6 * (1 - k);   // golpe de zoom al salir del vacío
          camFx(t, dt);   // franjas y destellos siguen hasta el final
          camera.fov = fov; camera.updateProjectionMatrix();
        }
        return true;
      },
      handoff: 650,
      cleanup() {
        window.CF_CINE_FX = null;
        if (VFX) VFX.fin();
        setBlackout(false);
        hideGlassCrack();
        stopCineAudios();
        muteGameAudio(false);
        if (hudEl) hudEl.style.visibility = savedHudVis;
        cam.yaw = originYaw; cam.pitch = .22;
      },
    };
  }

  const sfxFlags = {};
  const fireSfx = (key, t, atT, file, vol) => {
    if (!sfxFlags[key] && t >= atT) { sfxFlags[key] = true; playCineSfx(file, vol); }
  };

  let crackedGlass = false, transStarted = false;
  const _chrWp = new V3();
  startAction(f, {
    name: 'rkAwaken', bbClip: HOYO && !local ? 'ulti_entrada_hoyo' : 'despertar_accion', bbStart: 0, dur: DUR_ALL,
    noControl: true, armor: true, speedMul: 0, eyes: false,
    tick(a, t, dt) {
      f.vel.x = f.vel.z = 0;

      // 11 sonidos personalizados de ElevenLabs sincronizados a los ticks exactos de la cinemática BBS
      // Música de Chara: espera a que termine la pista editada (11.20s) y entra directo en el drop (6.35s) al liberar a Chara
      if (local && typeof ULT_MUS === 'object' && ULT_MUS) {
        if (t < T_MUS) {
          if (ULT_MUS.track && ULT_MUS.track.el && !ULT_MUS.track.el.paused) {
            try { ULT_MUS.track.el.pause(); ULT_MUS.track.el.currentTime = 0; } catch (e) { }
          }
        } else if (!sfxFlags.ultMus) {
          sfxFlags.ultMus = true;
          if (savedAudio && typeof AUDIO_LEVELS === 'object') {
            AUDIO_LEVELS.music = savedAudio.music;
            if (typeof applyAudioLevels === 'function') applyAudioLevels();
          }
          if (!ULT_MUS.track && typeof ultMusic === 'function') ultMusic('rocket');
          if (ULT_MUS.track && ULT_MUS.track.el) {
            try { ULT_MUS.track.el.currentTime = 6.35; ULT_MUS.track.el.play().catch(() => { }); } catch (e) { }
          }
        }
      }

      // Agujero negro: los demás ven caer a Rocket; al acabar la intro sale Chara (todos)
      if (HOYO) {
        if (!local) {
          if (t < ENT + .2) { a.bbClip = 'ulti_entrada_hoyo'; a.bbStart = 0; }
          f.cineHide = t >= ENT + .12 && t < DUR;   // Rocket ya cayó dentro: sin cuerpo hasta que sale Chara
        }
        holeTick(t, dt);
        if (t >= DUR) { emergeTick(a, t - DUR, dt); return; }
        if (!local) return;
      }
      if (D && t >= D.blackoutAt && t < T_WORLD) setBlackout(true);
      if (VFX) VFX.update(t, dt, VFX._chara || 0, blackoutOn ? (voidMat ? voidMat.opacity : 1) : 0);
      if (!crackedGlass && t >= 164 / 20) {
        crackedGlass = true;
        showGlassCrack();
      }
      if (t >= T_TRANS && glassEl) hideGlassCrack();

      // Transición 3D en tick 194 (9.70s -> 10.48s): Corazón 3D nace en el pecho de Chara y ella se funde al negro
      if (t >= T_TRANS && t < T_WORLD) {
        const u = clamp((t - T_TRANS) / (T_WORLD - T_TRANS), 0, 1);
        if (!transStarted) {
          transStarted = true;
          if (chrM && chrM.torso) {
            chrM.root.updateMatrixWorld(true);
            chrM.torso.getWorldPosition(_chrWp);
            stage.worldToLocal(_chrWp);
            _heartStart.copy(_chrWp);
            _heartStart.y += .22;
          } else {
            _heartStart.set(0, 1.35, 0);
          }
          ringAt(stage.localToWorld(_heartStart.clone()), '#ff0028', 2.6, .45, 'face');
        }
        // Chara se vuelve blanca estilo silueta Undertale y se desvanece dejando SOLO el Corazón 3D
        const fadeOut = 1 - clamp((u - .15) / .55, 0, 1);
        if (rktM) rktM.root.visible = false;
        if (chrM) {
          chrM.root.visible = fadeOut > .02;
          for (const mt of chrVoidMats) {
            mt.opacity = mt === chrOutlineMat ? fadeOut * .9 : fadeOut;
            if (mt !== chrOutlineMat && mt.color) mt.color.setRGB(1 + u * 2, 1 + u * 2, 1 + u * 2);
          }
        }
        for (const p of auraPix) p.m.visible = false;
        if (soul3d) {
          const blink = u > .45 ? (Math.floor((t - T_TRANS) * 16) % 2 === 0 ? 1 : .2) : 1;
          soul3d.grp.visible = true;
          soul3d.grp.position.copy(_heartStart);
          soul3d.grp.rotation.y = Math.sin(t * 5) * .35;
          const sc = (u < .2 ? (u / .2) * 1.35 : 1.15 + .18 * Math.sin(t * 24));
          soul3d.grp.scale.setScalar(sc);
          soul3d.mat.opacity = blink;
          soul3d.hiMat.opacity = blink;
          if (VFX) { VFX.brillo.visible = true; VFX.brillo.position.copy(_heartStart); VFX.brillo.scale.setScalar(sc * (1.5 + .25 * Math.sin(t * 24))); VFX.brillo.material.opacity = blink; }
        }
        if (VFX) { VFX.fuego.visible = false; VFX._chara = 1; }
        return;
      }

      // Fase final 3D (10.48s -> 11.56s): la esfera negra se abre al mundo real y el Corazón 3D entra al pecho de Chara jugable
      if (t >= T_WORLD) {
        const u = clamp((t - T_WORLD) / (DUR - T_WORLD), 0, 1);
        if (!worldRestored) {
          worldRestored = true;
          setBlackout(false);
          if (rktM) rktM.root.visible = false;
          if (chrM) chrM.root.visible = false;
          for (const p of auraPix) p.m.visible = false;
          f._charaFace = true;   // el modelo de Chara se monta ya (oculto) para que aparezca sin tirón al salir del agujero
          if (!HOYO) {
            f.cineHide = false; f._charaKnife = true;
            if (f.model && f.model.root) f.model.root.visible = true;
            if (f.spear) { f.spear.visible = true; setSpear(f, true); }
            if (typeof updateCharaFx === 'function') updateCharaFx(f, f.model, dt, t);
            ringAt(chestOf(f), '#ff1133', 4.5, .5, 'face');
            burst(chestOf(f), 26, '#ff1133', 8, .14, .5, 0);
          }
        }
        if (voidMesh && voidMat) {
          const vo = Math.max(0, 1 - u / .42);
          voidMesh.visible = vo > .01;
          voidMat.opacity = vo;
        }
        if (soul3d) {
          const hu = clamp(u / .55, 0, 1);
          const sm = hu * hu * (3 - 2 * hu);
          soul3d.grp.visible = hu < .98;
          soul3d.grp.position.lerpVectors(_heartStart, _heartEnd, sm);
          soul3d.grp.rotation.y += dt * 7;
          soul3d.grp.scale.setScalar(Math.max(.05, 1.2 * (1 - sm)));
          soul3d.mat.opacity = 1 - sm;
          soul3d.hiMat.opacity = 1 - sm;
          if (VFX) { VFX.brillo.visible = hu < .98; VFX.brillo.position.copy(soul3d.grp.position); VFX.brillo.scale.setScalar(Math.max(.05, 1.8 * (1 - sm))); VFX.brillo.material.opacity = 1 - sm; }
        }
        if (VFX) VFX.update(t, dt, 1, voidMat && voidMesh && voidMesh.visible ? voidMat.opacity : 0);
        return;
      }

      if (!D) return;
      const ts = Math.floor(Math.min(t, D.dur) * 20 / 2.0) * 2.0 / 20;
      if (rktAnim && rktTrack) {
        rktAnim.bbR6 = true;
        rktAnim.play(rktTrack, Math.min(ts, D.rktClip.length), dt, true);
      }
      const eyeTrack = D.rktClip && (D.rktClip.eyes || D.rktClip.ojos);
      if (rktProxy && rktProxy.eyes3d && rktProxy.eyes3d.grp) {
        rktProxy.eyes3d.grp.visible = true;
        if (eyeTrack && typeof bbsEyeSample === 'function') {
          const ev = bbsEyeSample(eyeTrack, Math.min(ts, D.rktClip.length));
          if (ev) {
            const PAR = { eyebrow_er: 'eyebrow_r', eyebrow_el: 'eyebrow_l' };
            for (const [en, arr] of Object.entries(rktProxy.eyes3d.parts)) {
              const d = ev[en], pd = PAR[en] ? ev[PAR[en]] : null;
              const dx = (d ? d[0] : 0) + (pd ? pd[0] : 0);
              const dy = (d ? d[1] : 0) + (pd ? pd[1] : 0);
              const sy = d ? d[2] : 1;
              for (const pm of arr) {
                const b = pm.userData.base;
                if (!b) continue;
                pm.position.set(b.x - dx * PX, b.y + dy * PX, b.z);
                pm.scale.set(1, sy * (pm.userData.sy0 || 1), 1);   // sy0: ojos de skin con otro alto
              }
            }
          }
        }
      }
      // skin del juego con modelo (Ali...): sus ojos siguen la misma animación de ojos de Rocket (y el pelo/falda se mueven)
      if (rktM && rktM.skmVida && eyeTrack && typeof bbsEyeSample === 'function') {
        rktSkmF.eyeAnim = bbsEyeSample(eyeTrack, Math.min(ts, D.rktClip.length)); rktSkmF.eyeAnimT = ts;
        try { rktM.skmVida(dt, camera, rktSkmF); } catch (e) { }
      }
      if (chrAnim && chrTrack) {
        chrAnim.bbR6 = true;
        chrAnim.play(chrTrack, Math.min(ts, D.chrClip.length), dt, true);
      }
      if (chrM && chrM.skmVida && chrM.root.visible) { try { chrM.skmVida(dt, camera, chrSkmF); } catch (e) { } }   // cara enojada que parpadea y mira a la cámara
      let chrAlpha = 1;
      if (chrM && D.chrRgba) {
        const c = sampleArr(D.chrRgba, ts);
        if (c) {
          chrAlpha = c[3];
          const vis = chrAlpha > .01;
          chrM.root.visible = vis;
          if (vis) {
            for (const mt of chrVoidMats) {
              if (mt === chrOutlineMat) {
                mt.opacity = chrAlpha * (.65 + .25 * Math.sin(t * 14));
              } else {
                mt.opacity = chrAlpha;
                if (mt.color) mt.color.setRGB(c[0], c[1], c[2]);
              }
            }
          }
        }
      }
      if (VFX) VFX._chara = chrM && chrM.root.visible ? clamp(chrAlpha, 0, 1) : 0;
      if (chrM && chrM.torso) {
        const showAura = chrM.root.visible && chrAlpha > .15;
        if (showAura) {
          chrM.root.updateMatrixWorld(true);
          chrM.torso.getWorldPosition(_chrWp);
          stage.worldToLocal(_chrWp);
        }
        if (VFX) {
          VFX.fuego.visible = showAura;
          if (showAura) { VFX.fuego.position.set(_chrWp.x, Math.max(0, _chrWp.y - 1.15), _chrWp.z); VFX.fuegoU.uA.value = chrAlpha * (.85 + .15 * Math.sin(t * 17)); }
        }
        for (const p of auraPix) {
          p.m.visible = showAura;
          if (!showAura) continue;
          const cyc = (t * p.spd + p.ph) % 1;
          const a0 = p.ang + t * 1.6;
          p.m.position.set(
            _chrWp.x + Math.cos(a0) * p.rad,
            _chrWp.y - .6 + cyc * 1.75,
            _chrWp.z + Math.sin(a0) * p.rad
          );
          const sc = (1 - Math.abs(cyc - .5) * 1.6) * chrAlpha;
          p.m.scale.setScalar(Math.max(.12, sc));
        }
      }
      if (chrKnife && D.chrKnifeVis) {
        const fi = clamp(Math.round(ts * D.fps), 0, D.chrKnifeVis.length - 1);
        chrKnife.visible = D.chrKnifeVis[fi] > 0 && chrM.root.visible;
        if (chrKnife.visible && D.chrKnifeTr) {
          const kv = sampleArr(D.chrKnifeTr, ts);
          if (kv) {
            chrKnife.position.set(-kv[0], kv[1], -kv[2]);
            chrKnife.rotation.order = 'ZYX';
            chrKnife.rotation.set(-kv[3], kv[4], -kv[5]);
            chrKnife.scale.set(kv[6] || 1, kv[7] || 1, kv[8] || 1);
          }
        }
      }
    },
    onEnd() {
      window.CF_PANTALLA_ROTA = null; window.CF_CINE_FX = null;
      if (VFX) VFX.fin();
      setBlackout(false);
      hideGlassCrack();
      stopCineAudios();
      muteGameAudio(false);
      f.cineHide = false;
      f._charaFace = false;
      f._charaKnife = false;
      if (holeKnife) holeKnife.visible = false;
      if (rktM) disposeModel(rktM, stage);
      if (chrM) disposeModel(chrM, stage);
      if (soul3d) soul3d.dispose();
      if (voidMesh) { voidMesh.geometry.dispose(); voidMesh.material.dispose(); }
      for (const d of _disposables) { try { d.dispose(); } catch (e) { } }
      scene.remove(stage);
      if (uiRoot) scene.remove(uiRoot);
      if (local) {
        if (hudEl) hudEl.style.visibility = savedHudVis;
        if (G.camScript) G.camScript = null;
        cam.yaw = originYaw; cam.pitch = .22;
      }
      if (f.alive) {
        runUlt(f, true);
        G.fovKick = Math.max(G.fovKick || 0, 7);
      }
    },
  });
});
