/* Coreografía (cinemática) · personaje: javi · habilidad: Caída Libre (despierto 3) · id: javiEdificio
   En el mapa, Javi arranca como un rayo, le mete un gancho que los sube a los dos y de un martillazo la clava CONTRA EL PISO: el piso se
   rompe y por el agujero se ve una ciudad. Él se tira atrás. Salen por el cielo (que se rompe como un vidrio) sobre un escenario aparte y
   PELEAN CAYENDO: ella ataja, lo patea, chocan los puños; él pisa el aire, la agarra de la cara y bajan como un meteorito: azotea, pisos 25,
   24 y 23, y la arrastra por el 22. Ahí ella se da vuelta, lo levanta y lo lanza contra el techo; él cae de pie, ella lo carga, él la
   esquiva, la agarra por la espalda (ella forcejea y le da un codazo) y la estrella contra el piso (atraviesa 3 losas) -> en el 19 ella se
   levanta mareada y Javi se tira en picada con la lanza (atraviesan 4 más) -> en el 15 ella lo golpea y lo empuja, él ataja el tercer golpe,
   la levanta, gira y la tira por la ventana -> cae sobre un auto (techo hundido, vidrios, alarma) -> Javi camina a la ventana y la mira
   serio -> un portal se traga a la víctima, otro a Javi -> un portal se abre en el cielo del mapa: ella cae como una bolsa y él baja atrás.
   Los movimientos son poses propias hechas a mano (tools/blender/caida_libre_autor.py) con una capa física encima
   (caida_libre_fisica.py: pies clavados, inercia, agarres por IK, cámara lenta). Ver sin Blender: tools/blender/previa.py.
   Solo la ven Javi y la víctima: los demás ven el golpe, el agujero en el piso, a los dos desaparecer y el portal por donde vuelven.
   SECUENCIA DE BOTONES (el que juega a Javi): una tecla por golpe (Q/E/R/F; en el celular, tocar). Las 4 bien = muerte; si falla, daño alto.
   TODO SE HACE EN BLENDER: blender/javi_caida_libre/caida_libre.blend (personajes, cámaras, destrucción con física, auto y marcadores).
   `python tools/blender_cine.py exportar` escribe las animaciones (cine_edificio / cine_vic_edificio, también al .bbmodel
   blockbench/Javicubito/Javicubito_Edificio_Editar.bbmodel) y personajes/javi/Skills/Cinematicas/caida_libre.json, que es lo que lee
   este archivo: recorrido de los dos, cámara plano a plano, tiempos de cada golpe, pedazos de losa/vidrio/escritorios y el auto hundido.
   Si ese .json no carga, se usa la versión hecha a mano de abajo (mismos tiempos). Ver blender/LEEME.md.
   Estilo (referencias: peleas de Jujutsu Kaisen y destrucción de películas de Marvel): planos cortos que cortan seco, cámara que cae con el
   personaje, planos quietos para el momento serio, impact frames en blanco y negro / rojo, líneas de velocidad, escombros con física,
   polvo en otra capa, papeles, varillas, vidrios y un silencio justo antes del golpe al auto.
   IMPACT FRAMES DIBUJADOS: ver `ESTILOS` / `SEQ` / `dibujarTinta` (tinta, negativo, rojo, azul y boceto). En equipos flojos se usan filtros. */
CF.coreografia('javiEdificio', function () {
  const DUR = 15.6, T_IN = .95, T_BACK = 14.4;   // versión a mano (si no cargan los datos de Blender); con datos manda D.dur / D.marcas
  const BEATS = [2.33, 4.45, 6.65, 9.35], QTE_PRE = .85, QTE_POST = .16, LETRAS = ['Q', 'E', 'R', 'F'];
  const FH = 4.2, NF = 26, BX = 11.2, BZ = 8, HX = -3.0, HZ = -3.2, PATCH = 3.6, SET_Y = 600;
  const F22 = 22 * FH, F19 = 19 * FH, F15 = 15 * FH;
  const BAYS = [-7.8, -4.4, -1.0, 2.4, 5.8, 9.2], BAY_W = 3.4, THROW_BAY = 1;
  const PORT_V = 4.1;   // altura del portal que se lleva a la víctima (acostado, arriba del auto)
  const CAR = { x: -4.0, z: -15.5, roof: 1.48 }, PIV = { x: -4.4, z: HZ }, PORT22 = { x: 2.9, z: HZ };
  const PI = Math.PI, LY = .1;
  const HA = { x: HX, z: HZ }, HB = { x: 3.4, z: -3.2 }, CIELO_Y = 232, PORT_M = 6;   // agujeros: HA = pisos 16..22, HB = azotea y pisos 23..25 (por ahí entran); altura del cielo roto y del portal de vuelta

  // ---------------------------------------------------------------- utilidades
  const sm = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const lerp = (a, b, k) => a + (b - a) * k;
  // Catmull-Rom no uniforme por claves [t, v0, v1, ...]: velocidad continua (no frena en cada clave)
  function cr(keys, t) {
    const n = keys.length, m = keys[0].length;
    if (t <= keys[0][0]) return keys[0].slice(1);
    if (t >= keys[n - 1][0]) return keys[n - 1].slice(1);
    let i = 0; while (i < n - 2 && t > keys[i + 1][0]) i++;
    const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(n - 1, i + 2)];
    const h = k2[0] - k1[0], u = (t - k1[0]) / h, u2 = u * u, u3 = u2 * u, out = [];
    for (let j = 1; j < m; j++) {
      const m1 = i === 0 ? 0 : (k2[j] - k0[j]) / (k2[0] - k0[0]) * h, m2 = i + 2 >= n ? 0 : (k3[j] - k1[j]) / (k3[0] - k1[0]) * h;
      out.push((2 * u3 - 3 * u2 + 1) * k1[j] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * k2[j] + (u3 - u2) * m2);
    }
    return out;
  }
  const noise = (t, s) => Math.sin(t * 37.1 + s * 1.7) * .55 + Math.sin(t * 61.3 + s * 2.9) * .3 + Math.sin(t * 97.7 + s * .6) * .15;

  // ---------------------------------------------------------------- datos hechos en Blender (tools/blender_cine.py exportar)
  const BD_URL = 'personajes/javi/Skills/Cinematicas/caida_libre.json?v=8';
  let BD = null, bdP = null;
  function prepBD(d) {
    const n = d.t.length, cut = new Uint8Array(n);   // cut[i]: entre el cuadro i y el i+1 hay un corte de cámara (no se interpola)
    for (const tc of d.cortes) { const i = Math.round(tc * d.fps); if (i > 0 && i <= n) cut[i - 1] = 1; }
    d.cut = cut; d.n = n; d.pal3 = d.pal.map(h => new THREE.Color(h));
    return d;
  }
  const cargarBD = () => bdP || (bdP = fetch(BD_URL).then(r => r.ok ? r.json() : null)
    .then(d => { if (d && d.v === 1 && d.cam && d.raiz && d.marcas) BD = prepBD(d); return BD; })
    .catch(e => { console.warn('javiEdificio: sin datos de Blender, se usa la versión a mano', e); return null; }));
  // se baja solo cuando hay un Javi en la partida (no carga nada para los demás)
  const preBD = () => { try { if ((G.fighters || []).some(x => x && x.ch && x.ch.id === 'javi')) { cargarBD(); if (!LOW_PC && !WEAK_PC && renderer) try { dibujarTinta(null, 'papel', [], null, null); } catch (e) { } return; } } catch (e) { } setTimeout(preBD, 8000); };
  setTimeout(preBD, 5000);
  // malla de Blender (v: vértices, f: [color, i0, i1, ...]) -> geometría sin índices, color por cara, normales planas
  function mallaBD(v, f, pal, mv) {
    const pos = [], col = [], mor = mv ? [] : null;
    for (const fc of f) {
      const c = pal[fc[0]];
      for (let j = 2; j < fc.length - 1; j++) for (const vi of [fc[1], fc[j], fc[j + 1]]) { pos.push(v[vi * 3], v[vi * 3 + 1], v[vi * 3 + 2]); col.push(c.r, c.g, c.b); if (mor) mor.push(mv[vi * 3], mv[vi * 3 + 1], mv[vi * 3 + 2]); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    if (mor) { const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(mor, 3)); g2.computeVertexNormals(); g.morphAttributes.position = [g2.getAttribute('position')]; g.morphAttributes.normal = [g2.getAttribute('normal')]; }
    return g;
  }

  // ---------------------------------------------------------------- texturas
  const canvasTex = (w, h, draw, nearest) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (nearest) t.magFilter = THREE.NearestFilter; return t; };
  const rnd = s => () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const fachadaTex = seed => canvasTex(128, 256, (g, w, h) => {
    const r = rnd(seed); g.fillStyle = '#28303f'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) { g.fillStyle = '#3a4152'; g.fillRect(0, y, w, 3); for (let x = 0; x < w; x += 16) { const k = r(); g.fillStyle = k > .72 ? '#ffd58a' : k > .5 ? '#9fb7d6' : k > .3 ? '#56688a' : '#2f3b55'; g.fillRect(x + 2, y + 4, 12, 11); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x + 2, y + 4, 5, 3); } }
  }, true);
  const cieloTex = () => canvasTex(4, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#1b2350'); gr.addColorStop(.32, '#5a3f7a'); gr.addColorStop(.47, '#e0715a'); gr.addColorStop(.52, '#ffb86b'); gr.addColorStop(.56, '#ffd9a0'); gr.addColorStop(.6, '#8a6a7a'); gr.addColorStop(1, '#2a2430');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const suaveTex = col => canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const grietasTex = () => canvasTex(256, 256, g => {
    const r = rnd(7); g.strokeStyle = 'rgba(20,16,14,.9)'; g.lineCap = 'round';
    for (let i = 0; i < 14; i++) { let a = i / 14 * PI * 2 + r() * .4, x = 128, y = 128; const len = 60 + r() * 70; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 6; s++) { a += (r() - .5) * .7; x += Math.cos(a) * len / 6; y += Math.sin(a) * len / 6; g.lineTo(x, y); } g.lineWidth = 3; g.stroke(); }
    const gr = g.createRadialGradient(128, 128, 4, 128, 128, 60); gr.addColorStop(0, 'rgba(10,8,8,.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  });
  const portalTex = () => canvasTex(64, 128, g => {
    for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const v = Math.sin(x * .35 + Math.sin(y * .11) * 2.2) * .5 + Math.sin(y * .23 + x * .07) * .5, k = (v + 1) / 2; g.fillStyle = 'rgb(' + Math.round(90 + 120 * k) + ',' + Math.round(20 + 40 * k) + ',' + Math.round(150 + 105 * k) + ')'; g.fillRect(x, y, 1, 1); }
  }, true);

  // la ciudad vista desde arriba: manzanas de 34 m con calles y autos (el piso) y, para el agujero del mapa, con edificios en perspectiva
  const calleTex = () => canvasTex(512, 512, (g, w) => {
    const r = rnd(41); g.fillStyle = '#2b2f3b'; g.fillRect(0, 0, w, w); g.fillStyle = '#1b1e28'; g.fillRect(56, 56, w - 112, w - 112);
    for (let i = 0; i < 26; i++) { g.fillStyle = ['#262a37', '#30323f', '#1f2833', '#3a3440'][i % 4]; g.fillRect(64 + r() * 330, 64 + r() * 330, 20 + r() * 50, 20 + r() * 50); }
    g.strokeStyle = '#4b4f5e'; g.lineWidth = 4; g.strokeRect(54, 54, w - 108, w - 108);
    for (let i = 0; i < 90; i++) { const v = r() * w, a = r() < .5 ? 12 + r() * 6 : 32 + r() * 6, l = 3 + r() * 9; g.fillStyle = r() < .5 ? '#ffd9a0' : r() < .5 ? '#ff5a4a' : '#fff4d8'; if (i % 2) { g.fillRect(v, a, l, 3); g.fillRect(w - v, w - a, l, 3); } else { g.fillRect(a, v, 3, l); g.fillRect(w - a, w - v, 3, l); } }
    for (let i = 0; i < 16; i++) { const x = 54 + i * 27, gr = 'rgba(255,214,150,.5)'; g.fillStyle = gr; g.beginPath(); g.arc(x, 50, 5, 0, 7); g.arc(50, x, 5, 0, 7); g.fill(); }
  });
  const huecoTex = () => canvasTex(512, 512, (g, w) => {
    const r = rnd(23), gr = g.createRadialGradient(256, 256, 10, 256, 256, 300); gr.addColorStop(0, '#f2a070'); gr.addColorStop(.5, '#a35d6d'); gr.addColorStop(1, '#4a3560'); g.fillStyle = gr; g.fillRect(0, 0, w, w);
    g.strokeStyle = 'rgba(255,214,150,.75)'; g.lineWidth = 3; for (let i = -5; i <= 5; i++) { g.beginPath(); g.moveTo(256 + i * 46, 0); g.lineTo(256 + i * 46, w); g.moveTo(0, 256 + i * 46); g.lineTo(w, 256 + i * 46); g.stroke(); }
    const E = []; for (let i = -5; i < 5; i++) for (let j = -5; j < 5; j++) if (r() < .86) E.push([(i + .5) * 46, (j + .5) * 46, 26 + r() * 12, 1.08 + r() * r() * .75]); E.sort((a, b) => Math.hypot(b[0], b[1]) - Math.hypot(a[0], a[1]));
    for (const [x, y, t, k] of E) {   // edificio: base, techo más grande y corrido hacia afuera, y las paredes entre los dos
      const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * t / 2, y + b * t / 2]), T = q.map(p => [p[0] * k, p[1] * k]), P = p => [256 + p[0], 256 + p[1]];
      for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], c = T[(i + 1) % 4], d = T[i]; g.fillStyle = i % 2 ? '#5b3a5c' : '#c96f58'; g.beginPath(); g.moveTo(...P(a)); g.lineTo(...P(b)); g.lineTo(...P(c)); g.lineTo(...P(d)); g.fill(); }
      g.fillStyle = ['#3a3048', '#4a3a52', '#6b4a56'][r() * 3 | 0]; g.beginPath(); T.forEach((p, i) => i ? g.lineTo(...P(p)) : g.moveTo(...P(p))); g.fill(); g.strokeStyle = 'rgba(255,200,150,.55)'; g.lineWidth = 1.5; g.closePath(); g.stroke();
    }
    for (let i = 0; i < 9; i++) { const x = r() * w, y = r() * w, R = 40 + r() * 70, c = g.createRadialGradient(x, y, 2, x, y, R); c.addColorStop(0, 'rgba(255,225,205,.75)'); c.addColorStop(1, 'rgba(255,225,205,0)'); g.fillStyle = c; g.fillRect(x - R, y - R, R * 2, R * 2); }
    const v = g.createRadialGradient(256, 256, 120, 256, 256, 235); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(30,12,30,.75)'); g.fillStyle = v; g.fillRect(0, 0, w, w);
  });
  const haloTex = () => canvasTex(128, 128, (g, w, h) => { const r = rnd(3); for (let x = 0; x < w; x++) { const a = .25 + .75 * r() * r(), gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,' + a.toFixed(2) + ')'); g.fillStyle = gr; g.fillRect(x, 0, 1, h); } });
  const fuegoTex = () => canvasTex(256, 256, (g, w, h) => { const r = rnd(17); g.clearRect(0, 0, w, h); g.lineCap = 'round'; for (let i = 0; i < 150; i++) { const x = r() * w, y = r() * h, l = 40 + r() * 150, a = .15 + r() * .7, W = 1 + r() * 6; g.strokeStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')'; for (const o of [0, -h, h]) { g.lineWidth = W; g.beginPath(); g.moveTo(x, y + o); g.lineTo(x + (r() - .5) * 6, y + o + l); g.stroke(); } } });
  const nubeTex = s => canvasTex(256, 128, (g, w, h) => { const r = rnd(s); for (let i = 0; i < 34; i++) { const u = r(), x = 40 + u * 176, y = 78 - Math.sin(u * PI) * 30 * r() + (r() - .5) * 18, R = 16 + r() * 26, c = g.createRadialGradient(x, y - R * .2, 1, x, y, R); c.addColorStop(0, 'rgba(255,' + (222 + r() * 24 | 0) + ',' + (200 + r() * 30 | 0) + ',.55)'); c.addColorStop(.6, 'rgba(240,176,170,.25)'); c.addColorStop(1, 'rgba(200,130,160,0)'); g.fillStyle = c; g.fillRect(x - R, y - R, R * 2, R * 2); } });
  const surcoTex = () => canvasTex(256, 128, (g, w, h) => { const r = rnd(8); for (let i = 0; i < 46; i++) { const y = 24 + r() * 80, x = r() * 60; g.strokeStyle = 'rgba(' + (14 + r() * 30 | 0) + ',12,12,' + (.35 + r() * .5).toFixed(2) + ')'; g.lineWidth = 1 + r() * 5; g.beginPath(); g.moveTo(x, y); for (let k = 1; k < 7; k++) g.lineTo(x + k * 32, y + (r() - .5) * 7); g.stroke(); } });

  // ---------------------------------------------------------------- impact frames DIBUJADOS: la imagen del golpe se vuelve una viñeta a tinta
  // Se saca una foto de las formas (normales + distancia) y otra de los dos peleadores, y un sombreador las "dibuja": contorno a pluma que
  // tiembla, sombras con rayado, líneas de velocidad afinadas, estrella de golpe, pincelada y salpicaduras. Cada dibujo sale distinto (semilla).
  const ESTILOS = {   // sil: 0 = figuras dibujadas, 1 = siluetas llenas, -1 = solo líneas
    papel: { papel: '#fbf8f0', tinta: '#0b0a0c', brillo: '#ffffff', acento: '#d9d4c8', sil: 0, est: 1, lin: 1, ray: 1, sal: 1, bro: .0 },
    negro: { papel: '#08080b', tinta: '#fbfbff', brillo: '#08080b', acento: '#24242c', sil: 0, est: .8, lin: 1, ray: .55, sal: .6, bro: 0 },
    rojo: { papel: '#d3122a', tinta: '#0c0204', brillo: '#fff4ea', acento: '#7d0716', sil: 1, est: 1.15, lin: 1, ray: .8, sal: 1, bro: 1 },
    azul: { papel: '#2f9dff', tinta: '#030817', brillo: '#ffffff', acento: '#0b3f8f', sil: 1, est: 1.3, lin: 1, ray: .8, sal: 1, bro: 1 },
    boceto: { papel: '#f3ecda', tinta: '#2a2426', brillo: '#f3ecda', acento: '#e4a08c', sil: -1, est: 0, lin: .55, ray: .9, sal: .25, bro: 1 },
  };
  const SEQ = { fuerte: [['papel', 75], ['negro', 50], ['rojo', 75]], golpe: [['negro', 50], ['papel', 70]], recibe: [['rojo', 55], ['boceto', 70]], recibe2: [['negro', 50], ['papel', 75]], tinta: [['boceto', 85]], choque: [['papel', 75], ['negro', 45]],
    final: [['negro', 65], ['papel', 85], ['rojo', 75], ['azul', 95]], remate: [['papel', 70], ['negro', 55], ['rojo', 70], ['papel', 85]] };
  let TK = null;
  function tinta() {
    if (TK) return TK;
    const rt = () => new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
    const forma = new THREE.ShaderMaterial({ side: THREE.DoubleSide,
      vertexShader: 'varying vec3 vN; varying float vZ;\n#include <common>\nvoid main(){\n#include <beginnormal_vertex>\n#include <defaultnormal_vertex>\n#include <begin_vertex>\n#include <project_vertex>\nvN = transformedNormal; vZ = -mvPosition.z; }',
      fragmentShader: 'varying vec3 vN; varying float vZ; void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; gl_FragColor = vec4(n * .5 + .5, vZ); }' });
    const U = { tN: { value: null }, tF: { value: null }, res: { value: new THREE.Vector2(1, 1) }, c: { value: new THREE.Vector2(.5, .5) }, s: { value: 1 }, dir: { value: new THREE.Vector2(1, 0) },
      papel: { value: new THREE.Vector3() }, tinta: { value: new THREE.Vector3() }, brillo: { value: new THREE.Vector3() }, acento: { value: new THREE.Vector3() }, sil: { value: 0 }, est: { value: 1 }, lin: { value: 1 }, ray: { value: 1 }, sal: { value: 1 }, bro: { value: 0 } };
    const mat = new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `
uniform sampler2D tN, tF; uniform vec2 res, c, dir; uniform float s, sil, est, lin, ray, sal, bro; uniform vec3 papel, tinta, brillo, acento; varying vec2 vUv;
float h1(float n){ return fract(sin(n * 12.9898 + s * .731) * 43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)) + s * 1.7) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }
float prof(float a){ return a < .01 ? 900. : a; }
float lumi(vec3 v){ return pow(max(dot(v, vec3(.3, .59, .11)), 0.), .4545); }
// contorno del escenario: cambio de cara (normal) o de distancia (segunda derivada: en un plano da cero)
float borde(vec2 u, vec2 e){
  vec4 a = texture2D(tN, u - e), b = texture2D(tN, u + e), p = texture2D(tN, u + vec2(-e.x, e.y)), q = texture2D(tN, u + vec2(e.x, -e.y)), m = texture2D(tN, u);
  float z = prof(m.a), dn = length(a.rgb - b.rgb) + length(p.rgb - q.rgb), dz = (abs(prof(a.a) + prof(b.a) - 2. * z) + abs(prof(p.a) + prof(q.a) - 2. * z)) / z;
  return max(smoothstep(.3, .7, dn), smoothstep(.05, .14, dz)) * mix(1., .4, smoothstep(30., 260., z));
}
// rayado a pluma: líneas paralelas que engordan con la sombra y se cortan de a ratos
float rayas(vec2 p, float ang, float sep, float den){
  float ca = cos(ang), sa = sin(ang); vec2 q = vec2(ca * p.x + sa * p.y, -sa * p.x + ca * p.y); q.y += (vn(q * .018) - .5) * sep * 1.1;
  float id = floor(q.y / sep), v = abs(fract(q.y / sep) - .5) * 2., g = den * (.55 + .8 * vn(vec2(q.x * .02 + id * 7.3, id)));
  return smoothstep(g + .16, g - .16, v) * step(.2, vn(vec2(q.x * .012 + id * 3.1, id * 1.7)));
}
float radial(float an, float r, float n, float thr, float r0, float ancho){
  float k = (an / 6.2831853 + .5) * n, id = floor(k), f = abs(fract(k) - .5), ini = r0 * (.62 + 1.25 * h1(id * 1.7 + n));
  float hw = ancho * (.25 + .75 * h1(id * 2.3 + n)) * smoothstep(ini, ini + .75, r), aa = n / (6.2831853 * max(r, .02) * res.y) * 1.2;
  return step(thr, h1(id + n * 3.)) * step(ini, r) * smoothstep(hw + aa, hw - aa, f);
}
float gotas(vec2 q, float celda, float prob){
  vec2 g = q / celda, i0 = floor(g); float o = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 id = i0 + vec2(float(x), float(y)), p = id + vec2(h2(id + 3.1), h2(id + 7.7)); float a = h2(id + 11.3);
    if (a > prob) continue;
    vec2 d = g - p; vec2 n = normalize(p * celda + 1e-4); d = vec2(dot(d, n) * .55, dot(d, vec2(-n.y, n.x)));   // estiradas hacia afuera
    float R = .05 + .33 * pow(h2(id + 19.9), 3.); o = max(o, smoothstep(R, R - .05, length(d) * (1. + .25 * sin(atan(d.y, d.x) * 5. + a * 40.))));
  }
  return o;
}
void main(){
  float px = res.y / 720.; vec2 e1 = vec2(px) / res, P = vUv * res / px;
  vec2 tem = vec2(vn(vUv * vec2(16., 9.)), vn(vUv * vec2(16., 9.) + 40.)) - .5, u = vUv + tem * .0065;
  float pluma = mix(.7, 1.9, vn(vUv * 26. + 9.));
  float L = borde(u, e1 * pluma);
  if (sil < -.5) L = max(L, .7 * borde(vUv - tem.yx * .011 + e1 * 1.5, e1 * .8));   // boceto: doble trazo
  vec4 m = texture2D(tN, u), F = texture2D(tF, u);
  float z = prof(m.a), M = smoothstep(.4, .6, F.a), o1 = M, o2 = M, i1 = M;
  float rg = (sil > .5 ? 2.2 : 3.4) * (.6 + .9 * vn(vUv * 34. + 2.)), rh = sil > .5 ? 5.5 : 9.;
  for (int k = 0; k < 12; k++) { float a = float(k) * .5236; vec2 d = vec2(cos(a), sin(a)) * e1; o1 = max(o1, texture2D(tF, u + d * rg).a); o2 = max(o2, texture2D(tF, u + d * rh).a); i1 = min(i1, texture2D(tF, u + d * 1.8).a); }
  // detalle de las figuras: cambios de color y de cara
  vec2 e = e1 * mix(.8, 1.4, pluma * .5);
  float la = lumi(texture2D(tF, u - e).rgb), lb = lumi(texture2D(tF, u + e).rgb), lc = lumi(texture2D(tF, u + vec2(-e.x, e.y)).rgb), ld = lumi(texture2D(tF, u + vec2(e.x, -e.y)).rgb), lu = lumi(F.rgb);
  float det = max(smoothstep(.13, .3, abs(la - lb) + abs(lc - ld)), L * .9) * M;
  vec2 q = (vUv - c) * vec2(res.x / res.y, 1.); float r = length(q), an = atan(q.y, q.x);
  float luz = .5 + .5 * dot(m.rgb * 2. - 1., normalize(vec3(-.45, .8, .45)));
  float tono = m.a < .01 ? 1. : luz + .28 - .62 * r;                      // claro cerca del golpe, oscuro en las esquinas
  float som = 0.;
  som = max(som, rayas(P, .72, 8.5, clamp((.66 - tono) * 1.9, 0., .8)) * step(tono, .66));
  som = max(som, rayas(P, -.62, 7.5, clamp((.40 - tono) * 2.1, 0., .85)) * step(tono, .40));
  som = max(som, smoothstep(.13, .09, tono));
  float vel = max(radial(an + (vn(vec2(r * 3., an)) - .5) * .02, r, 72., .5, .40, .5), radial(an, r, 210., .55, .50, .5));
  // estrella del golpe: puntas desparejas
  float kk = (an / 6.2831853 + .5) * 23., id = floor(kk), pu = 1. - abs(fract(kk) * 2. - 1.), ra = est * (.15 + (.07 + .30 * h1(id * 5.1)) * pow(pu, 1.7) + .02 * vn(vec2(an * 9., 1.)));
  float estre = est > .01 ? smoothstep(ra + .003, ra - .003, r) : 0., bestre = est > .01 ? smoothstep(.013, .008, abs(r - ra)) : 0.;
  // pincelada seca que cruza el golpe
  float al = dot(q, dir), tr = dot(q, vec2(-dir.y, dir.x)) + .05 * sin(al * 2.6 + s), an2 = .17 * (1. - .30 * abs(al)) + .02 * vn(vec2(al * 9., 3.));
  float pinc = bro * smoothstep(an2, an2 - .012, abs(tr)) * smoothstep(.18 + .55 * abs(al), .42 + .55 * abs(al), vn(vec2(tr * 95., al * 1.6)) + .18);
  float got = sal * max(gotas(q, .10, .17), gotas(q + 5., .045, .12)) * smoothstep(.16, .34, r) * (1. - .55 * smoothstep(.55, 1., r));
  float v = 1.;                                                               // 1 = papel, 0 = tinta
  v = min(v, 1. - som * ray); v = min(v, 1. - L); v = min(v, 1. - vel * lin);
  v = mix(v, 1., estre); v = min(v, 1. - bestre); v = min(v, 1. - got);
  v = mix(v, 1., smoothstep(.35, .65, o2)); v = min(v, 1. - smoothstep(.35, .65, o1) * (1. - M));
  vec3 fondo = mix(papel, acento, pinc * (1. - smoothstep(.35, .65, o2) * .0)); fondo = mix(fondo, brillo, estre);
  if (sil > .5) fondo = mix(fondo, brillo, smoothstep(.35, .65, o2));       // filo de luz alrededor de la silueta
  vec3 col = mix(tinta, fondo, v);
  if (M > .001) {
    float fv; vec3 fp = sil > .5 ? brillo : papel;
    if (sil > .5) { fv = max(det * step(.35, vn(vUv * 60.)) * .95, smoothstep(.74, .8, lu) * .9); }
    else if (sil < -.5) { fv = 1. - det; fv = min(fv, 1. - rayas(P, .9, 6., clamp((.52 - lu) * 1.5, 0., .7)) * step(lu, .5) * .8); }
    else { fv = smoothstep(.40, .46, lu + (luz - .5) * .35); fv = max(fv, rayas(P, .72, 6.5, clamp((lu - .16) * 1.8, 0., .7)) * step(.17, lu)); fv = mix(fv, fv > .5 ? 0. : 1., det); }
    col = mix(col, mix(tinta, fp, fv), M);
  }
  col *= .975 + .05 * vn(P * .9);
  gl_FragColor = vec4(col, 1.);
}` });
    const esc = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; esc.add(quad);
    TK = { rn: rt(), rf: rt(), forma, U, esc, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), v: new THREE.Vector2(), col: new THREE.Color(), lista: [], n: 0 };
    return TK;
  }
  // dibuja una viñeta en el lienzo `cv`: p = punto del golpe (mundo), pd = hacia dónde va el golpe
  function dibujarTinta(cv, estilo, figs, p, pd) {
    const K = tinta(), E = ESTILOS[estilo] || ESTILOS.papel, U = K.U, R = renderer;
    R.getDrawingBufferSize(K.v); const W = K.v.x, H = K.v.y, k = Math.min(1, 1280 / W), w = Math.max(2, Math.round(W * k)), h = Math.max(2, Math.round(H * k));
    if (K.rn.width !== w || K.rn.height !== h) { K.rn.setSize(w, h); K.rf.setSize(w, h); }
    const a0 = R.getClearAlpha(), rt0 = R.getRenderTarget(), bg = scene.background, au = R.autoClear, sh = R.shadowMap.autoUpdate, om = scene.overrideMaterial; R.getClearColor(K.col);
    const tapados = [], resto = K.lista; resto.length = 0;
    const raices = new Set(figs.map(o => o.model && o.model.root));
    const brilla = m => m && (m.transparent && (m.blending === THREE.AdditiveBlending || m.opacity < .35 || !m.depthWrite));
    const ver = (o, fig) => {
      if (!o.visible) return; if (raices.has(o)) fig = true;
      if (o.isSprite || o.isPoints || o.isLine || (o.isMesh && brilla(Array.isArray(o.material) ? o.material[0] : o.material))) { o.visible = false; tapados.push(o); return; }
      if (o.isMesh && !fig) resto.push(o);
      for (const c of o.children) ver(c, fig);
    };
    ver(scene, false);
    try {
      R.shadowMap.autoUpdate = false; R.autoClear = true; scene.background = null; R.setClearColor(0x000000, 0);
      scene.overrideMaterial = K.forma; R.setRenderTarget(K.rn); R.render(scene, camera);
      scene.overrideMaterial = om; for (const o of resto) o.visible = false;
      R.setRenderTarget(K.rf); R.render(scene, camera);
      for (const o of resto) o.visible = true; for (const o of tapados) o.visible = true; tapados.length = 0;
      const en = q => { const v = q.clone().project(camera); return v.z < 1 ? [clamp(v.x * .5 + .5, -.2, 1.2), clamp(v.y * .5 + .5, -.2, 1.2)] : null; };
      const c = (p && en(p)) || [.5, .5], d = pd && en(pd), asp = W / H; let dx = d ? (d[0] - c[0]) * asp : 1, dy = d ? d[1] - c[1] : .35; const dl = Math.hypot(dx, dy); if (dl < .02) { dx = 1; dy = .35; }
      U.c.value.set(c[0], c[1]); U.dir.value.set(dx, dy).normalize(); U.res.value.set(w, h); U.s.value = 1 + (K.n = (K.n + 7) % 97) * 1.37; U.tN.value = K.rn.texture; U.tF.value = K.rf.texture;
      for (const c of ['papel', 'tinta', 'brillo', 'acento']) { const n = parseInt(E[c].slice(1), 16); U[c].value.set((n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); }
      for (const c of ['sil', 'est', 'lin', 'ray', 'sal', 'bro']) U[c].value = E[c];
      R.setRenderTarget(null); R.render(K.esc, K.cam);
      if (cv) { const cw = Math.min(1600, W), ch = Math.round(cw * H / W); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; } cv.getContext('2d').drawImage(R.domElement, 0, 0, cw, ch); }
    } finally {
      for (const o of resto) o.visible = true; for (const o of tapados) o.visible = true; resto.length = 0;
      scene.overrideMaterial = om; scene.background = bg; R.setClearColor(K.col, a0); R.autoClear = au; R.shadowMap.autoUpdate = sh; R.setRenderTarget(rt0);
    }
  }

  // ---------------------------------------------------------------- portal (marco oscuro + remolino violeta; vertical o en el piso). Sin luces: no recompila sombreadores.
  function makePortal(parent, x, y, z, ry, w = 2.2, h = 3.2, flat = false) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
    const inner = new THREE.Group(); g.add(inner); if (flat) inner.rotation.x = -PI / 2;
    const obs = new THREE.MeshBasicMaterial({ color: 0x241038 }), fw = .45, box = new THREE.BoxGeometry(1, 1, 1);
    const oy = flat ? -(h + fw * 2) / 2 : 0;
    const bar = (sx, sy, px, py) => { const b = new THREE.Mesh(box, obs); b.scale.set(sx, sy, fw); b.position.set(px, py, 0); inner.add(b); };
    bar(w + fw * 2, fw, 0, oy + fw / 2); bar(w + fw * 2, fw, 0, oy + h + fw * 1.5); bar(fw, h + fw * 2, -(w + fw) / 2, oy + (h + fw * 2) / 2); bar(fw, h + fw * 2, (w + fw) / 2, oy + (h + fw * 2) / 2);
    const tx = portalTex(); tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    const pm = new THREE.MeshBasicMaterial({ map: tx, transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), pm); plane.position.y = oy + fw + h / 2; inner.add(plane);
    g.scale.set(.001, .001, .001); g.visible = false;
    let gone = false;
    return {
      g, k: 0, target: 0,
      tick(dt, t) {
        if (gone) return;
        this.k += (this.target - this.k) * Math.min(1, dt * 8); g.visible = this.k > .01;
        const s = Math.max(.001, this.k), wob = 1 + Math.sin(t * 13) * .03 * this.k; g.scale.set(s * wob, flat ? 1 : s, flat ? s : 1);
        tx.offset.y = (t * .35) % 1; tx.offset.x = Math.sin(t * 1.3) * .05; pm.opacity = .8 + Math.sin(t * 9) * .1;
        if (this.k > .3 && Math.random() < .7) { const p = inner.localToWorld(new V3(rand(-w / 2, w / 2), oy + fw + rand(0, h), .25)); emit(p.x, p.y, p.z, rand(-.5, .5), rand(.3, 1.4), rand(-.5, .5), Math.random() < .5 ? '#b04dff' : '#e6c2ff', rand(.06, .13), .8, -.2, 1); }
      },
      dispose() { if (gone) return; gone = true; parent.remove(g); plane.geometry.dispose(); pm.dispose(); tx.dispose(); obs.dispose(); box.dispose(); },
    };
  }

  // ---------------------------------------------------------------- el escenario (solo lo construyen Javi y la víctima)
  function buildSet(O, lite, D) {
    const root = new THREE.Group(); root.position.copy(O); scene.add(root);
    const UB = new THREE.BoxGeometry(1, 1, 1), TEX = [], MATS = {};
    const mat = (c, o) => { const k = c + (o ? JSON.stringify(o) : ''); return MATS[k] || (MATS[k] = new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {}))); };
    const glow = c => MATS['g' + c] || (MATS['g' + c] = new THREE.MeshBasicMaterial({ color: c }));
    const box = (par, w, h, d, m, x, y, z, ry) => { const b = new THREE.Mesh(UB, typeof m === 'string' ? mat(m) : m); b.scale.set(w, h, d); b.position.set(x, y, z); if (ry) b.rotation.y = ry; par.add(b); return b; };
    const tex = t => { TEX.push(t); return t; };
    const inPatch = (x, z, m = 0) => x > HX - PATCH / 2 - m && x < HX + PATCH / 2 + m && z > HZ - PATCH / 2 - m && z < HZ + PATCH / 2 + m;
    const S = { root, UB, MATS, TEX, mat, glow, box, inPatch, patch: {}, panes: [], tipping: [], car: null, lamps: [], piezas: [] };

    // --- calle, veredas, cruce y suelo de la ciudad
    if (D) {
      const ct = tex(calleTex()); ct.wrapS = ct.wrapT = THREE.RepeatWrapping; ct.repeat.set(1400 / 34, 1400 / 34); const of = .5 - (700 / 34) % 1; ct.offset.set(of, of); ct.anisotropy = 4;
      box(root, 1400, .2, 1400, new THREE.MeshLambertMaterial({ map: ct, emissive: 0xffffff, emissiveMap: ct, emissiveIntensity: .55 }), 0, -.16, 0); box(root, 150, .1, 66, '#2c3038', 0, -.05, -12);
    } else box(root, 900, .2, 900, '#2c3038', 0, -.1, 0);
    box(root, 140, .02, 14, '#23262d', 0, .005, -18.5);
    box(root, 140, .18, 3.2, '#8a8f98', 0, .09, -9.6); box(root, 140, .22, .3, '#b6bbc3', 0, .11, -11.2);
    box(root, 140, .18, 3.2, '#8a8f98', 0, .09, -27.4); box(root, 140, .22, .3, '#b6bbc3', 0, .11, -25.8);
    for (let x = -66; x <= 66; x += 6) box(root, 3, .03, .2, '#efe6c4', x, .03, -18.5);
    for (let i = 0; i < 8; i++) box(root, .6, .03, 9, '#e9e9e9', 14 + i * 1.1, .03, -18.5);
    // --- rascacielos
    const fT = tex(fachadaTex(31)); fT.wrapS = fT.wrapT = THREE.RepeatWrapping;
    const fachada = (rx, ry) => { const t = tex(fT.clone()); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .32 }); };
    const H = NF * FH, conc = '#9a948a';
    box(root, .35, H, BZ * 2, fachada(2, NF / 2), -BX, H / 2, 0); box(root, .35, H, BZ * 2, fachada(2, NF / 2), BX, H / 2, 0);
    box(root, BX * 2, H, .35, fachada(3, NF / 2), 0, H / 2, BZ);
    box(root, BX * 2, 15 * FH, .35, fachada(3, 15 / 2), 0, 15 * FH / 2, -BZ);
    box(root, BX * 2, (NF - 23) * FH, .35, fachada(3, (NF - 23) / 2), 0, 23 * FH + (NF - 23) * FH / 2, -BZ);
    if (!D) box(root, BX * 2 + .8, .8, BZ * 2 + .8, '#3a3f48', 0, H + .4, 0); box(root, .3, 14, .3, '#5a5f68', 4, H + 7, 2);
    S.lamps.push(box(root, .5, .5, .5, glow(0xff3030), 4, H + 14.2, 2));
    box(root, 6, .6, 3, '#5a5d64', 0, 3.3, -9.2);
    // pisos 15..23: losas (con el trozo que se rompe en 16..22), vidrios reales, columnas, luces y oficinas
    const glassM = new THREE.MeshLambertMaterial({ color: 0x9fd4ff, transparent: true, opacity: .26, emissive: 0x1a2a3a, depthWrite: false }); MATS.glass = glassM;
    for (let k = 15; k <= 23; k++) {
      const y = k * FH, th = .4, ys = y - th / 2, floorC = k % 2 ? '#8b8790' : '#918a84';
      if (k === 23 && D) break;   // con Blender, del 23 para arriba van aparte (tienen el agujero de la entrada)
      if (k >= 16 && k <= 22) {
        const x0 = HX - PATCH / 2, x1 = HX + PATCH / 2, z0 = HZ - PATCH / 2, z1 = HZ + PATCH / 2;
        box(root, x0 + BX, th, BZ * 2, floorC, (-BX + x0) / 2, ys, 0); box(root, BX - x1, th, BZ * 2, floorC, (x1 + BX) / 2, ys, 0);
        box(root, PATCH, th, z0 + BZ, floorC, HX, ys, (-BZ + z0) / 2); box(root, PATCH, th, BZ - z1, floorC, HX, ys, (z1 + BZ) / 2);
        // el trozo, ya fracturado en pedazos irregulares (cuando se rompe, cada uno sale con su física)
        const r = rnd(k * 13 + 5), chunks = [], n = D ? 0 : 4, cs = PATCH / n;   // con Blender los pedazos vienen de allá
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++)
          chunks.push(box(root, cs * (.93 + r() * .09), th * (.9 + r() * .2), cs * (.93 + r() * .09), r() < .5 ? floorC : '#a39d92', x0 + cs * (i + .5) + (r() - .5) * .06, ys, z0 + cs * (j + .5) + (r() - .5) * .06, (r() - .5) * .1));
        S.patch[k] = chunks;
      } else box(root, BX * 2, th, BZ * 2, floorC, 0, ys, 0);
      if (k === 23) break;
      // fachada norte: antepecho, vidrios por vano y parteluces
      box(root, BX * 2, .9, .35, '#3d4350', 0, y + .45, -BZ); box(root, BX * 2, .5, .35, '#3d4350', 0, y + FH - .25, -BZ);
      for (let b = 0; b < BAYS.length; b++) {
        const pane = new THREE.Mesh(UB, glassM); pane.scale.set(BAY_W - .25, FH - 1.4, .06); pane.position.set(BAYS[b], y + .9 + (FH - 1.4) / 2, -BZ); root.add(pane);
        if (k === 15) { S.panes[b] = pane; if (D && b === THROW_BAY) pane.visible = false; }   // con Blender, ese vidrio son pedazos con física
        box(root, .25, FH - 1.4, .4, '#2b303a', BAYS[b] - BAY_W / 2, y + .9 + (FH - 1.4) / 2, -BZ);
      }
      box(root, .25, FH - 1.4, .4, '#2b303a', BAYS[BAYS.length - 1] + BAY_W / 2, y + .9 + (FH - 1.4) / 2, -BZ);
      // columnas y luces del techo
      for (const [cx, cz] of [[-7.4, -6.0], [-7.4, 4.2], [1.2, -6.0], [1.2, 4.2], [7.6, -6.0], [7.6, 4.2]]) box(root, .7, FH - .4, .7, '#b8b0a2', cx, y + (FH - .4) / 2, cz);
      for (const lx of [-8, -1, 6]) for (const lz of [-6.6, 1.2, 5.8]) if (!inPatch(lx, lz, 1.2)) box(root, 2.2, .06, .55, glow(0xfff4dc), lx, y + FH - .43, lz);
      // oficina (completa en los pisos que se ven, liviana en los demás)
      const full = k === 22 || k === 19 || k === 15 || (!lite && (k === 18 || k === 21));
      const desk = (x, z, ry) => {
        const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry || 0; root.add(g);
        box(g, 1.7, .07, .85, '#6b4f3a', 0, .76, 0); box(g, .07, .74, .8, '#2b2f37', -.8, .37, 0); box(g, .07, .74, .8, '#2b2f37', .8, .37, 0);
        box(g, .62, .4, .05, '#15181e', 0, 1.02, .22); box(g, .58, .34, .02, glow(0x6aa8ff), 0, 1.02, .19); box(g, .45, .03, .16, '#1d2026', 0, .8, -.1);
        box(g, .5, .08, .5, '#22252c', 0, .46, -.6); box(g, .5, .55, .08, '#22252c', 0, .76, -.84); box(g, .06, .42, .06, '#444444', 0, .22, -.6);
        return g;
      };
      if (full) {
        for (const [x, z] of [[4.5, 3.0], [7.0, 3.0], [4.5, -1.0], [7.0, -1.0], [-8.2, 2.4], [-8.2, -1.2], [-5.6, 5.4], [2.8, 6.2]]) if (!(D && k === 22 && x === 4.5 && z === -1.0)) desk(x, z, z > 1 ? PI : 0);
        box(root, .08, 1.3, 5, '#7b8794', 5.75, y + .65, 1.0); box(root, 6, 1.3, .08, '#7b8794', 6, y + .65, 1.0);
        for (const [x, z] of [[9.8, -6.6], [-10.2, 6.8], [0.4, 6.9]]) { box(root, .5, .45, .5, '#7a4a32', x, y + .22, z); const pl = new THREE.Mesh(new THREE.SphereGeometry(.55, 7, 5), mat('#2f6b3a')); pl.position.set(x, y + 1.0, z); root.add(pl); }
        box(root, .45, 1.25, .45, '#d6dde6', 9.9, y + .62, 6.6); box(root, .35, .4, .35, glow(0x8fd0ff), 9.9, y + 1.45, 6.6);
        // escritorio al lado del agujero: cuando se rompe el piso, se va por el hueco
        if (k >= 16 && !D) S.tipping.push({ k, o: desk(HX + .4, HZ + PATCH / 2 + .7, PI) });
      } else for (const [x, z] of [[4.5, 3.0], [-8.2, 2.4]]) desk(x, z, PI);
    }
    if (D) {   // por adentro, pared lisa con zócalo y ventanas a oscuras (antes se veía la fachada del revés)
      const y0 = 15 * FH, h = 11 * FH, ym = y0 + h / 2, PX = BX - .2, PZ = BZ - .2;
      for (const q of [-1, 1]) box(root, .06, h, BZ * 2 - .4, '#59607a', q * PX, ym, 0); box(root, BX * 2 - .4, h, .06, '#59607a', 0, ym, PZ);
      for (let k = 15; k < 26; k++) {
        const y = k * FH; for (const q of [-1, 1]) { box(root, .1, .5, BZ * 2 - .4, '#363c50', q * PX, y + .25, 0); box(root, .1, .16, BZ * 2 - .4, '#8d94ac', q * PX, y + 1.35, 0); } box(root, BX * 2 - .4, .5, .1, '#363c50', 0, y + .25, PZ); box(root, BX * 2 - .4, .16, .1, '#8d94ac', 0, y + 1.35, PZ);
        if (k === 22 || k === 19 || k === 15) { for (const [x, c] of [[-7, '#c9823a'], [-2.4, '#3f7fb0'], [2.2, '#b0485a'], [6.8, '#4f9a78']]) { box(root, 1.7, 1.15, .08, '#1c202c', x, y + 2.35, PZ - .03); box(root, 1.5, .95, .1, glow(c), x, y + 2.35, PZ - .04); } for (const z of [-4.5, 0, 4.5]) { box(root, .08, 1.9, 1.3, '#1c202c', BX - .24, y + 2.0, z); box(root, .1, 1.7, .5, glow('#ffcf8a'), BX - .25, y + 2.0, z - .3); box(root, .1, 1.7, .5, glow('#7d8fc4'), BX - .25, y + 2.0, z + .3); } }
      }
    }
    for (let k = 1; k < 15; k++) box(root, BX * 2 - .4, .3, BZ * 2 - .4, '#7d776e', 0, k * FH - .15, 0);
    if (D) {   // azotea y pisos 23..25, con el agujero por donde entran (los pedazos vienen de Blender)
      const x0 = HB.x - PATCH / 2, x1 = HB.x + PATCH / 2, z0 = HB.z - PATCH / 2, z1 = HB.z + PATCH / 2;
      for (const k of [23, 24, 25, 26]) {
        const az = k === 26, th = az ? .8 : .4, ys = k * FH + (az ? .4 : -.2), c = az ? '#4a505b' : k % 2 ? '#8b8790' : '#918a84', EX = BX + (az ? .4 : 0), EZ = BZ + (az ? .4 : 0);
        box(root, x0 + EX, th, EZ * 2, c, (-EX + x0) / 2, ys, 0); box(root, EX - x1, th, EZ * 2, c, (x1 + EX) / 2, ys, 0); box(root, PATCH, th, z0 + EZ, c, HB.x, ys, (-EZ + z0) / 2); box(root, PATCH, th, EZ - z1, c, HB.x, ys, (z1 + EZ) / 2);
        S.patch[k] = [];
        if (az) continue;
        for (const [cx, cz] of [[-7.4, -6.0], [-7.4, 4.2], [1.2, 4.2], [7.6, -6.0], [7.6, 4.2]]) box(root, .7, FH - .4, .7, '#b8b0a2', cx, k * FH + (FH - .4) / 2, cz);
        for (const lx of [-1, 7]) for (const lz of [-6.6, 1.2]) box(root, 2.2, .06, .55, glow(0xfff4dc), lx, k * FH + FH - .43, lz);
        for (const [x, z] of [[7.4, -1.6], [-.6, -4.6], [5.6, 1.4]]) { box(root, 1.7, .74, .85, '#6b4f3a', x, k * FH + .37, z); box(root, .58, .34, .05, glow(0x6aa8ff), x, k * FH + 1.0, z + .1); }
      }
      const AZ = NF * FH + .8;   // la azotea: borde, equipos y tanque
      for (const s of [-1, 1]) { box(root, BX * 2 + .8, .55, .3, '#5b616d', 0, AZ + .27, s * (BZ + .25)); box(root, .3, .55, BZ * 2 + .8, '#5b616d', s * (BX + .25), AZ + .27, 0); }
      for (const [x, z, w, h, d] of [[-8, 4.6, 2.6, 1.5, 1.8], [8.6, 4.8, 2.2, 1.2, 2.6], [-8.6, -5.4, 1.8, 1.1, 1.8]]) { box(root, w, h, d, '#8f96a2', x, AZ + h / 2, z); box(root, w * .7, .12, d * .7, '#4a505b', x, AZ + h + .06, z); }
      // la ciudad de más lejos (la que se ve desde el cielo): cajas repetidas, 3 fachadas
      if (D.lejos) for (let q = 0; q < 3; q++) {
        const L3 = D.lejos.filter((e, i) => i % 3 === q && (!lite || i % 2)), t = tex(fachadaTex(500 + q)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 7);
        const im = new THREE.InstancedMesh(UB, new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .5 }), L3.length), mx = new THREE.Matrix4();
        L3.forEach((e, i) => { mx.makeScale(e[3], e[4], e[5]); mx.setPosition(e[0], e[1], e[2]); im.setMatrixAt(i, mx); }); im.frustumCulled = false; root.add(im); S.inst = (S.inst || []).concat(im);
      }
      // nubes y ráfagas de la caída: están quietas; pasan volando porque los que caen son ellos (y la cámara)
      const nt = [tex(nubeTex(5)), tex(nubeTex(12)), tex(nubeTex(31))], q = rnd(91); S.nubes = [];
      for (let i = 0, n = lite ? 26 : 64; i < n; i++) {
        const cerca = i % 3 === 0, a = q() * PI * 2, d = cerca ? 5 + q() * 8 : 18 + q() * 75, y = 120 + q() * 112, w = cerca ? 7 + q() * 8 : 24 + q() * 34, op = cerca ? .5 : .85;
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: nt[i % 3], transparent: true, depthWrite: false, opacity: op, fog: false })); sp.scale.set(w, w * .5, 1); sp.position.set(HB.x + Math.cos(a) * d, y, HB.z + Math.sin(a) * d); root.add(sp); S.nubes.push({ s: sp, op, lejos: false, v: null });
      }
      const rg = new THREE.BoxGeometry(1, 1, 1), rm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .42, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), nr = lite ? 70 : 190, ry = new THREE.InstancedMesh(rg, rm, nr), mr = new THREE.Matrix4();
      for (let i = 0; i < nr; i++) { const a = q() * PI * 2, d = 3.6 + q() * 12, w = .012 + q() * .022; mr.makeScale(w, 2.5 + q() * 8, w); mr.setPosition(HB.x + Math.cos(a) * d, 114 + q() * 116, HB.z + Math.sin(a) * d); ry.setMatrixAt(i, mr); }
      ry.frustumCulled = false; root.add(ry); S.rayas = ry; S.inst = (S.inst || []).concat(ry);
    } else for (const k of [24, 25]) box(root, BX * 2 - .4, .3, BZ * 2 - .4, '#7d776e', 0, k * FH - .15, 0);

    // --- el auto (rojo, estacionado en la calle) y otros autos
    const carM = col => {
      const g = new THREE.Group(), cM = mat(col);
      const body = box(g, 4.4, .7, 1.9, cM, 0, .62, 0); box(g, 4.45, .22, 1.95, '#15171c', 0, .3, 0);
      const cab = new THREE.Group(); cab.position.set(-.25, .97, 0); g.add(cab);
      const cabB = box(cab, 2.3, .5, 1.72, cM, 0, .25, 0);
      const glass = MATS.carGlass || (MATS.carGlass = new THREE.MeshLambertMaterial({ color: 0x9fd4ff, transparent: true, opacity: .55, emissive: 0x10202a }));
      const gl = [box(cab, 2.0, .36, .03, glass, 0, .22, .87), box(cab, 2.0, .36, .03, glass, 0, .22, -.87), box(cab, .03, .38, 1.5, glass, 1.16, .22, 0), box(cab, .03, .38, 1.5, glass, -1.16, .22, 0)];
      gl[2].rotation.z = .45; gl[3].rotation.z = -.4;
      const doors = [box(g, 1.1, .6, .05, cM, .35, .66, .97), box(g, 1.1, .6, .05, cM, .35, .66, -.97)], wheels = [];
      for (const [a, b] of [[-1.4, -.95], [1.4, -.95], [-1.4, .95], [1.4, .95]]) { const wl = new THREE.Mesh(new THREE.CylinderGeometry(.38, .38, .28, 12), mat('#121418')); wl.rotation.x = PI / 2; wl.position.set(a, .38, b); g.add(wl); wheels.push(wl); }
      const sig = new THREE.MeshBasicMaterial({ color: 0x553300 }), tail = new THREE.MeshBasicMaterial({ color: 0x7a1010 }); MATS['sig' + col] = sig; MATS['tail' + col] = tail;
      for (const s of [-1, 1]) { box(g, .05, .16, .34, glow(0xfff2c0), 2.21, .72, s * .6); box(g, .05, .16, .34, tail, -2.21, .72, s * .6); box(g, .3, .08, .05, sig, 1.9, .82, s * .97); }
      return { g, cab, gl, doors, wheels, sig, tail, body, cabB };
    };
    const car = carM('#b3202a'); car.g.position.set(CAR.x, 0, CAR.z); root.add(car.g); S.car = car;
    for (const [x, col, ry] of [[-15, '#e8e8ea', 0], [9, '#2d4f8a', 0], [21, '#202226', PI]]) { const c2 = carM(col); c2.g.position.set(x, 0, -15.6 + (ry ? -6 : 0)); c2.g.rotation.y = ry; root.add(c2.g); }
    for (const x of [-16, -2, 12]) { box(root, .16, 6, .16, '#3a3f48', x, 3, -11.6); box(root, 1.4, .1, .14, '#3a3f48', x + .6, 6, -11.6); box(root, .5, .12, .3, glow(0xfff0c8), x + 1.2, 5.92, -11.6); }
    // --- la ciudad alrededor (cajas con ventanas encendidas) y cielo de atardecer
    const r = rnd(77), NB = D && D.ciudad ? 0 : lite ? 18 : 34;
    if (D && D.ciudad) {
      const pool = [];
      D.ciudad.forEach(([x, y, z, w, h, d], i) => {
        const b = lite ? (pool[i % 6] || (pool[i % 6] = tex(fachadaTex(100 + i)))) : tex(fachadaTex(100 + i)), t = lite ? tex(b.clone()) : b;
        t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(Math.max(1, Math.max(w, d) / 7), Math.max(1, h / 9)); t.needsUpdate = true;
        box(root, w, h, d, new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .5 }), x, y, z);
        if (h > 45 && i % 3 === 0) S.lamps.push(box(root, .6, .6, .6, glow(0xff3a3a), x, y + h / 2 + .4, z));
      });
    }
    for (let i = 0; i < NB; i++) {
      const a = i / NB * PI * 2 + r() * .2, d = 40 + r() * 115, x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (z < -4 && z > -62 && Math.abs(x) < 34) continue;   // la calle y la vista desde la vereda quedan libres
      const w = 10 + r() * 14, h = 30 + r() * 120, t = tex(fachadaTex(100 + i)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(Math.max(1, w / 7), Math.max(1, h / 9));
      box(root, w, h, w * (.8 + r() * .4), new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .5 }), x, h / 2, z);
      if (r() < .4) S.lamps.push(box(root, .6, .6, .6, glow(0xff3a3a), x, h + .4, z));
    }
    for (let i = 0; i < (D && D.ciudad ? 0 : lite ? 6 : 12); i++) {   // del otro lado de la calle, más bajos (para el plano desde la vereda)
      const x = -60 + i * 11 + r() * 3, w = 8 + r() * 3, h = 14 + r() * 40, t = tex(fachadaTex(300 + i)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, Math.max(1, h / 9));
      box(root, w, h, 10, new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .45 }), x, h / 2, -36 - r() * 4);
    }
    const sky = new THREE.Mesh(new THREE.SphereGeometry(330, 24, 16), new THREE.MeshBasicMaterial({ map: tex(cieloTex()), side: THREE.BackSide, depthWrite: false, fog: false }));
    sky.renderOrder = -10; root.add(sky); S.sky = sky;
    const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(suaveTex('rgba(255,226,170,1)')), color: 0xffd8a0, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    sun.scale.set(90, 90, 1); sky.add(sun); sun.position.set(-230, 25, -220);
    const cloudT = tex(suaveTex('rgba(255,190,160,.55)'));
    for (let i = 0; i < 9; i++) { const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudT, transparent: true, depthWrite: false, fog: false, opacity: .7 })); c.scale.set(120 + r() * 80, 26 + r() * 14, 1); const a = r() * PI * 2; c.position.set(Math.cos(a) * 270, 60 + r() * 90, Math.sin(a) * 270); sky.add(c); }
    // luces propias del atardecer (se quitan al volver)
    const hemi = new THREE.HemisphereLight(0xffd2a8, 0x3a3048, .85), key = new THREE.DirectionalLight(0xffb070, 1.4);
    key.position.set(-60, 40, -50); root.add(hemi, key, key.target); S.luces = [hemi, key];
    for (const [x, y, z, i] of [[0, F22 + 3.2, 0, 1.2], [-2, F19 + 3.2, 0, 1.1], [-2, F15 + 3.2, -1, 1.3], [CAR.x + 1, 6, CAR.z + 3, 1.6]]) { const pl = new THREE.PointLight(0xffe2c0, i, 24, 2); pl.position.set(x, y, z); root.add(pl); }
    S.alarm = new THREE.PointLight(0xffa020, 0, 9, 2); S.alarm.position.set(CAR.x, 1.6, CAR.z); root.add(S.alarm);
    if (D) {
      // pedazos con física simulada en Blender (losas, vidrio de la ventana, escritorios): cada uno con su recorrido cuadro a cuadro
      const solid = MATS.bdSolid = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x1e1915 });   // un poco de luz propia: la cara en sombra no queda negra
      for (const pz of D.piezas) {
        const m = new THREE.Mesh(mallaBD(pz.v, pz.f, D.pal3), pz.n.startsWith('Vidrio') ? glassM : solid);
        m.position.fromArray(pz.p0, 0); m.quaternion.fromArray(pz.p0, 3); root.add(m);
        S.piezas.push({ m, d: pz, n: pz.k ? pz.k.length / 3 : 0, fin: false });
      }
      // el auto de Blender, con el techo hundido como forma (morph) que sigue la curva de allá
      if (D.auto) {
        const a = D.auto, c = S.car, m = new THREE.Mesh(mallaBD(a.v, a.f, D.pal3, a.m), MATS.bdAuto = new THREE.MeshLambertMaterial({ vertexColors: true }));
        m.position.set(a.p[0] - CAR.x, a.p[1], a.p[2] - CAR.z); m.quaternion.fromArray(a.q); m.updateMorphTargets(); c.g.add(m);
        c.body.visible = c.cabB.visible = false; c.bd = m;
      }
    }
    return S;
  }
  function disposeSet(S) {
    if (!S) return;
    scene.remove(S.root);
    const own = new Set(Object.values(S.MATS));
    for (const m of S.inst || []) m.dispose(); if (S.astillaG) S.astillaG.dispose();
    S.root.traverse(o => { if (o.geometry && o.geometry !== S.UB && !o.isSprite) o.geometry.dispose(); if (o.material && !own.has(o.material)) o.material.dispose(); });
    for (const m of own) m.dispose();
    for (const t of S.TEX) t.dispose(); S.UB.dispose();
  }

  // ---------------------------------------------------------------- botones en pantalla
  function qteUI() {
    let el = document.getElementById('jqte');
    if (!el) {
      el = document.createElement('div'); el.id = 'jqte';
      el.style.cssText = 'position:fixed;left:50%;bottom:17%;transform:translateX(-50%);z-index:62;display:none;flex-direction:column;align-items:center;gap:10px;pointer-events:auto;touch-action:none;user-select:none';
      el.innerHTML = '<div class="jq-d" style="display:flex;gap:9px"></div>' +
        '<div style="position:relative;width:112px;height:112px;display:flex;align-items:center;justify-content:center">' +
        '<svg viewBox="0 0 120 120" style="position:absolute;inset:-16px;width:144px;height:144px;transform:rotate(-90deg);overflow:visible"><circle cx="60" cy="60" r="56" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="5"/><circle class="jq-c" cx="60" cy="60" r="56" fill="none" stroke="#5fd0ff" stroke-width="6" stroke-linecap="round" stroke-dasharray="352" stroke-dashoffset="0" style="filter:drop-shadow(0 0 6px #3fa9ff)"/></svg>' +
        '<div class="jq-k" style="width:92px;height:92px;transform:skewX(-10deg);transition:transform .12s;background:linear-gradient(160deg,#141b38,#060915);border:4px solid #fff;box-shadow:0 0 26px rgba(63,169,255,.85),inset 0 0 18px rgba(63,169,255,.45);display:flex;align-items:center;justify-content:center;color:#fff;font:900 58px/1 Impact,sans-serif;text-shadow:0 0 12px #3fa9ff"><span></span></div></div>' +
        '<div class="jq-r" style="font:900 26px/1 Impact,sans-serif;letter-spacing:2px;height:28px;-webkit-text-stroke:1.5px #000;text-shadow:0 3px 0 #000"></div>';
      document.body.appendChild(el);
    }
    el.querySelector('.jq-d').innerHTML = BEATS.map(() => '<i style="width:14px;height:14px;transform:rotate(45deg);border:2px solid #fff;background:rgba(0,0,0,.4);display:block"></i>').join('');
    return el;
  }

  return {
    dur: DUR, catch: 1.9, reach: 'jGReach', attClip: 'cine_edificio', vicClip: 'cine_vic_edificio', shots: [[0, 'wide']],
    description: 'Javi la clava contra el piso del mapa y caen desde el cielo de una ciudad: pelean en el aire, atraviesan un rascacielos, la tira por la ventana sobre un auto y la mira desde arriba. Secuencia de 4 botones: las 4 bien = muerte.',
    run(f, tg) {
      const ME = !!(f.isPlayer || tg.isPlayer || G.viewer), OWNER = !f.remote, UI = !!f.isPlayer && !G.viewer;
      if (!BD) cargarBD();
      const D = BD;   // datos de Blender (si todavía no cargaron, esta vez va la versión a mano)
      this.vicR6 = !!D;   // la altura de ella es exacta a la de Blender (sin esto, acostada el juego la baja y queda adentro del auto o del piso)
      const TT = { pin: .3, cutIn: T_IN, ahogo: 1.2, carga: 2.05, h1: BEATS[0], b21: 2.48, b20: 2.63, l19: 2.78, salto: 3.78, h2: BEATS[1], b18: 4.57, b17: 4.69, b16: 4.81, l15: 4.95, agarra2: 5.95, gira: 6.1, h3: BEATS[2], vidrio: 6.74, caida: 7.0, silencio: 8.95, h4: BEATS[3], alarma: 9.5, ojos: 12.1, alarmaOff: 12.9, pv: 12.75, pj: 13.5, back: T_BACK, final: T_BACK + .06,
        // los que agregó la versión de Blender (v2); sin datos quedan donde no molestan
        choque22: 99, techo: 99, aterriza22: 99, esquive: 99, agarre: 99, codazo: 99, levanta19: 99, levanta15: 99, golpe15: 99, golpe15b: 99, camina: 99, borde: 99, gancho: 99, apice: 99, martillo: 99, hueco: 99, jSale: 99, despierta: 99, aire1: 99, aire2: 99, aire3: 99, choqueP: 99, impulso: 99, palma: 99, azotea: 99, b25: 99, b24: 99, b23: 99, arrastre: 99, cae2: 99, pisa2: 99,
        p22Off: T_IN + .5, pvOff: 13.5, pjOff: 14.35, vHide: 13.48, jHide0: 14.33, jHide1: 14.62, pin2: 14.1, pin2Off: 14.95 };
      if (D) for (const k in TT) if (D.marcas[k] != null) TT[k] = D.marcas[k];
      if (D && D.marcas.cutIn != null) TT.p22Off = TT.cutIn + .5;
      const DURX = D && D.dur ? D.dur : DUR; this.dur = DURX;
      const LINEAS = D && D.lineas ? D.lineas : [[2.33, 2.8], [3.82, 4.95], [6.1, 7.0], [8.3, 9.35]];
      const IMPACTOS = D && D.impactos ? D.impactos.map(x => x.slice()) : [];   // copia: "hecho" no debe quedar en los datos compartidos
      const CARAS = D && D.caras ? D.caras : {}, ESPALDA = D && D.espalda ? D.espalda : null;   // expresiones y lanza en la espalda, por tiempo
      const caraEn = (lista, t) => { let c = null; for (const k of lista || []) { if (t < k[0]) break; c = k[1]; } return c; };
      const actuar = t => {
        if (!D) return;
        f.choreFace = caraEn(CARAS.j, t); tg.choreFace = st.released ? null : caraEn(CARAS.v, t);
        if (ESPALDA && f.spear) { const mano = !ESPALDA.some(k => t >= k[0] && t < k[1]); if (f.spearOut !== mano) setSpear(f, mano); }
      };
      const BT = [TT.h1, TT.h2, TT.h3, TT.h4];
      const M = new V3(f.pos.x, groundAt(f.pos.x, f.pos.z), f.pos.z), Y0 = f.yaw, F0 = fwd(Y0), R0 = rightOf(Y0);
      const O = new V3(M.x, SET_Y, M.z), L = (x, y, z) => new V3(O.x + x, O.y + y, O.z + z);
      const st = { f, tg, D: this, t: 0, origin: M.clone(), yaw: Y0, fired: new Set(), released: false, done: false, shot: -1, props: [] };
      const res = [null, null, null, null], keys = BT.map(() => LETRAS[Math.random() * LETRAS.length | 0]);
      const lite = !!(LOW_PC || WEAK_PC);
      let S = null, did = {}, qi = -1, qEl = null, onKey = null, onTouch = null, flashEl = null, closed = false, shk = 0, filterT = null, prevFilter = '';
      const once = (k, fn) => { if (!did[k]) { did[k] = true; try { fn(); } catch (e) { console.warn('javiEdificio', k, e); } } };
      const kick = a => { if (ME) shk = Math.max(shk, a); };

      // ---- pantalla: destello, impact frames, franjas de cine, silencio, alarma
      const flash = (col, a = .9, ms = 550) => {
        if (!ME) return;
        if (!flashEl) { flashEl = document.createElement('div'); flashEl.style.cssText = 'position:fixed;inset:0;z-index:58;pointer-events:none;opacity:0'; document.body.appendChild(flashEl); }
        flashEl.style.transition = 'none'; flashEl.style.background = col; flashEl.style.opacity = a; void flashEl.offsetWidth; flashEl.style.transition = 'opacity ' + ms + 'ms ease-out'; flashEl.style.opacity = 0;
      };
      // impact frame estilo anime: la imagen se vuelve tinta (negativo blanco y negro, o rojo y negro) por unos cuadros
      const FILT = { neg: 'invert(1) grayscale(1) contrast(7)', ink: 'grayscale(1) contrast(9) brightness(1.1)', red: 'grayscale(1) contrast(8) sepia(1) hue-rotate(-50deg) saturate(9) brightness(.9)' };
      // + líneas de concentración de manga (cuñas negras/blancas) que apuntan al golpe, en una capa encima del juego
      let mangaEl = null;
      const manga = (k, p) => {
        if (!mangaEl) { if (!k) return; mangaEl = document.createElement('canvas'); mangaEl.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:57;pointer-events:none'; document.body.appendChild(mangaEl); }
        const W = mangaEl.width = Math.max(2, Math.round(innerWidth / 2)), H = mangaEl.height = Math.max(2, Math.round(innerHeight / 2)), g = mangaEl.getContext('2d');
        g.clearRect(0, 0, W, H); if (!k) return;
        let cx = W / 2, cy = H / 2;
        if (p) { const v = p.clone().project(camera); if (v.z < 1 && Math.abs(v.x) < 1.3 && Math.abs(v.y) < 1.3) { cx = (v.x * .5 + .5) * W; cy = (-v.y * .5 + .5) * H; } }
        const R = Math.hypot(W, H) * 1.2, r0 = Math.min(W, H) * (k === 'red' ? .15 : .21);
        g.fillStyle = k === 'ink' ? 'rgba(255,255,255,.95)' : k === 'red' ? 'rgba(25,0,0,.93)' : 'rgba(0,0,0,.92)';
        for (let i = 0; i < 120; i++) {
          const a = Math.random() * PI * 2, w = .003 + Math.random() * .013, r1 = r0 * (.75 + Math.random());
          g.beginPath(); g.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
          g.lineTo(cx + Math.cos(a - w) * R, cy + Math.sin(a - w) * R); g.lineTo(cx + Math.cos(a + w) * R, cy + Math.sin(a + w) * R); g.closePath(); g.fill();
        }
      };
      let IQ = null, nRec = 0;
      const VIEJO = { papel: 'ink', negro: 'neg', rojo: 'red', azul: 'red', boceto: 'ink' };
      const impact = (seq, p, pd) => {
        if (!ME || !renderer) return;
        if (!lite && renderer.capabilities.isWebGL2 !== false) { IQ = { seq: seq.map(q => [ESTILOS[q[0]] ? q[0] : { neg: 'negro', ink: 'papel', red: 'rojo' }[q[0]] || 'papel', q[1]]), i: -1, fin: 0, p: p && p.clone(), pd: pd && pd.clone() }; return; }
        seq = seq.map(q => [VIEJO[q[0]] || q[0], Math.min(q[1], 55)]);
        const el = renderer.domElement; if (filterT == null) prevFilter = el.style.filter || '';
        clearTimeout(filterT); let i = 0;
        const step = () => { if (closed || i >= seq.length) { el.style.filter = prevFilter; filterT = null; manga(null); return; } const [k, ms] = seq[i++]; el.style.filter = FILT[k] || prevFilter; manga(k, p); filterT = setTimeout(step, ms); };
        step();
      };
      // la llama la cámara justo antes de dibujar el cuadro (así la pose y el encuadre son los de ese instante)
      let tintaEl = null;
      const tintaTick = () => {
        if (!IQ) return; const now = performance.now(); if (IQ.i >= 0 && now < IQ.fin) return;
        if (++IQ.i >= IQ.seq.length) { IQ = null; if (tintaEl) tintaEl.style.display = 'none'; return; }
        const [e, ms] = IQ.seq[IQ.i]; IQ.fin = now + ms;
        if (!tintaEl) { tintaEl = document.createElement('canvas'); tintaEl.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:57;pointer-events:none;display:none'; document.body.appendChild(tintaEl); }
        try { dibujarTinta(tintaEl, e, [f, tg].filter(o => !o.cineHide), IQ.p, IQ.pd); tintaEl.style.display = 'block'; } catch (x) { console.warn('javiEdificio: tinta', x); IQ = null; tintaEl.style.display = 'none'; }
      };
      const lbars = on => { if (!ME) return; for (const b of document.querySelectorAll('#lb i')) { b.style.transition = 'height .35s ease'; b.style.height = on ? '10.5vh' : ''; } };
      let duckV = null, alarmOsc = null;
      const duck = on => { try { if (!ME || !master || !master.gain || !AC) return; if (on && duckV == null) { duckV = master.gain.value; master.gain.setTargetAtTime(duckV * .18, AC.currentTime, .06); } else if (!on && duckV != null) { master.gain.cancelScheduledValues(AC.currentTime); master.gain.setValueAtTime(duckV, AC.currentTime); duckV = null; } } catch (e) { } };
      const alarm = on => {
        try {
          if (!ME || !AC || !master) return;
          if (on && !alarmOsc) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'square'; o.frequency.value = 760; g.gain.value = .03; o.connect(g); g.connect(master); o.start(); alarmOsc = { o, g }; }
          else if (!on && alarmOsc) { alarmOsc.o.stop(); alarmOsc.o.disconnect(); alarmOsc.g.disconnect(); alarmOsc = null; }
        } catch (e) { alarmOsc = null; }
      };

      // ---- física de escombros (pedazos de losa, vidrios, papeles, muebles), polvo y grietas
      const BODIES = [], PUFFS = [], CRACKS = [];
      const surfaceUnder = (x, y, z) => {
        if (!S) return 0;
        if (z < -BZ - .3 || z > BZ || Math.abs(x) > BX) return z < -11.2 && z > -25.8 ? .02 : .18;
        const k = Math.floor((y + .05) / FH);
        for (let j = Math.min(k, NF); j >= 1; j--) { const c = j >= 23 ? HB : HA, h = PATCH / 2 - .1; if (!(S.patch[j] && S.patch[j].broken && Math.abs(x - c.x) < h && Math.abs(z - c.z) < h)) return j * FH + (j === NF ? .8 : 0); }
        return 0;
      };
      const addBody = (o, v, w, o2 = {}) => { if (o.parent !== S.root) S.root.attach(o); BODIES.push(Object.assign({ o, v, w, age: 0, life: 6, floor: surfaceUnder(o.position.x, o.position.y, o.position.z), bounce: .25, drag: 0, paper: false }, o2)); };
      const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
      const bdTick = t => {   // pedazos y auto: siguen lo que simuló Blender
        const fi = t * D.fps;
        for (const P of S.piezas) {
          if (!P.n || P.fin) continue;
          let j = fi - P.d.s; if (j <= 0) continue;
          if (j >= P.n - 1) { j = P.n - 1; P.fin = true; }
          const i = Math.min(Math.floor(j), Math.max(0, P.n - 2)), u = P.n > 1 ? j - i : 0, k = P.d.k, q = P.d.q, a = i * 3, b = Math.min(i + 1, P.n - 1) * 3;
          P.m.position.set(lerp(k[a], k[b], u), lerp(k[a + 1], k[b + 1], u), lerp(k[a + 2], k[b + 2], u));
          qa.fromArray(q, i * 4); qb.fromArray(q, Math.min(i + 1, P.n - 1) * 4); if (qa.dot(qb) < 0) qb.set(-qb.x, -qb.y, -qb.z, -qb.w);
          P.m.quaternion.slerpQuaternions(qa, qb, u);
        }
        if (S.car.bd) { const w = D.auto.w, i = clamp(Math.floor(fi), 0, w.length - 1), u = i < w.length - 1 ? fi - i : 0; S.car.bd.morphTargetInfluences[0] = lerp(w[i], w[Math.min(i + 1, w.length - 1)], clamp(u, 0, 1)); }
      };
      const physTick = dt => {
        for (let i = BODIES.length - 1; i >= 0; i--) {
          const b = BODIES[i], p = b.o.position; b.age += dt;
          if (b.paper) { b.v.y = Math.max(b.v.y - 3 * dt, -1.1); p.x += (b.v.x + Math.sin(b.age * 3 + b.ph) * 1.2) * dt; p.z += (b.v.z + Math.cos(b.age * 2.3 + b.ph) * .8) * dt; p.y += b.v.y * dt; b.o.rotation.x += b.w.x * dt; b.o.rotation.z = Math.sin(b.age * 4 + b.ph) * .9; b.v.x *= 1 - dt * .8; b.v.z *= 1 - dt * .8; }
          else { b.v.y -= 24 * dt; if (b.drag) b.v.multiplyScalar(1 - b.drag * dt); p.addScaledVector(b.v, dt); b.o.rotation.x += b.w.x * dt; b.o.rotation.y += b.w.y * dt; b.o.rotation.z += b.w.z * dt; }
          if (p.y < b.floor) {
            if (b.paper) { p.y = b.floor + .01; b.v.set(0, 0, 0); b.w.set(0, 0, 0); b.o.rotation.set(-PI / 2, 0, b.ph); }
            else { p.y = b.floor; if (Math.abs(b.v.y) > 2.2) { b.v.y = -b.v.y * b.bounce; b.v.x *= .55; b.v.z *= .55; b.w.multiplyScalar(.5); } else { b.v.set(0, 0, 0); b.w.multiplyScalar(.2); } }
          }
          // si el piso de abajo se rompió después, vuelve a caer
          if (!b.paper && b.age > .2 && b.v.lengthSq() < .01) { const f2 = surfaceUnder(p.x, p.y, p.z); if (f2 < b.floor - .5) { b.floor = f2; b.v.y = -.5; } }
          if (b.age > b.life) { const k = clamp((b.age - b.life) / .5, 0, 1); b.o.scale.multiplyScalar(1 - k * .25); if (k >= 1) { S.root.remove(b.o); BODIES.splice(i, 1); } }
        }
        for (let i = PUFFS.length - 1; i >= 0; i--) {
          const q = PUFFS[i]; q.age += dt; const k = q.age / q.life;
          if (k >= 1) { S.root.remove(q.s); q.s.material.dispose(); PUFFS.splice(i, 1); continue; }
          q.s.position.addScaledVector(q.v, dt); q.v.multiplyScalar(1 - dt * 1.6); q.v.y += q.up * dt;
          const sc = lerp(q.s0, q.s1, 1 - Math.pow(1 - k, 2.2)); q.s.scale.set(sc, sc, 1); { const lejos = Math.hypot(q.s.position.x + O.x - camera.position.x, q.s.position.y + O.y - camera.position.y, q.s.position.z + O.z - camera.position.z), cerca = clamp(lejos / (sc * .55 + 1.4), .12, 1); q.s.material.opacity = q.a * (k < .12 ? k / .12 : 1 - (k - .12) / .88) * cerca * cerca; }   // el polvo pegado a la cámara no tapa la escena
          q.s.material.rotation += q.rot * dt;
        }
        for (const c of CRACKS) { c.age += dt; const s = c.size * Math.min(1, c.age / .12); c.o.scale.set(s, s, s); }
      };
      let dustT = null, glassGeo = null, paperGeo = null, crackT = null;
      const puff = (x, y, z, n, o = {}) => {
        if (!S) return;
        if (!dustT) dustT = (S.TEX.push(suaveTex('rgba(214,204,188,1)')), S.TEX[S.TEX.length - 1]);
        for (let i = 0, N = lite ? Math.ceil(n / 2) : n; i < N; i++) {
          const m = new THREE.SpriteMaterial({ map: dustT, color: new THREE.Color(o.col || '#cfc6b6').offsetHSL(0, 0, rand(-.08, .06)), transparent: true, depthWrite: false, opacity: 0, rotation: rand(0, 6) });
          const s = new THREE.Sprite(m), a = rand(0, PI * 2), sp = rand(.6, 1) * (o.sp || 4);
          s.position.set(x + rand(-.6, .6) * (o.r || 1), y + rand(0, .6), z + rand(-.6, .6) * (o.r || 1)); S.root.add(s);
          PUFFS.push({ s, v: new V3(Math.cos(a) * sp, rand(.2, 1.4) * (o.vy || 1), Math.sin(a) * sp), up: o.up != null ? o.up : .35, age: 0, life: rand(1.6, 3.2) * (o.life || 1), s0: rand(.8, 1.4) * (o.s || 1), s1: rand(3.5, 6) * (o.s || 1), a: rand(.45, .75) * (o.a || 1), rot: rand(-.5, .5) });
        }
      };
      const breakFloor = (k, push = 1) => {
        if (!S || !S.patch[k] || S.patch[k].broken) return;
        S.patch[k].broken = true; const y = k * FH + (k === NF ? .8 : 0), { x: HX, z: HZ } = k >= 23 ? HB : HA;
        for (const c of S.patch[k]) { const dx = c.position.x - HX, dz = c.position.z - HZ; addBody(c, new V3(dx * rand(.6, 1.6), -rand(3, 9) * push, dz * rand(.6, 1.6)), new V3(rand(-6, 6), rand(-3, 3), rand(-6, 6)), { life: 7, bounce: .3 }); }
        // pedazos chicos y varillas dobladas en el borde del agujero
        for (let i = 0; i < (lite ? 8 : 18); i++) { const s = rand(.12, .38), c = S.box(S.root, s, s * rand(.5, 1), s, Math.random() < .5 ? '#9a948a' : '#6f6a62', HX + rand(-1.6, 1.6), y - .2, HZ + rand(-1.6, 1.6)); addBody(c, new V3(rand(-3, 3), rand(-2, 4), rand(-3, 3)), new V3(rand(-12, 12), rand(-12, 12), rand(-12, 12)), { life: 5 }); }
        for (let i = 0; i < 10; i++) {
          const side = i % 4, u = rand(-1.5, 1.5), e = PATCH / 2;
          const x = side === 0 ? HX - e : side === 1 ? HX + e : HX + u, z = side === 2 ? HZ - e : side === 3 ? HZ + e : HZ + u;
          const rb = S.box(S.root, .045, .045, rand(.5, 1.1), '#3b2c22', x, y - .2, z); rb.rotation.set(0, Math.atan2(HX - x, HZ - z), 0); rb.translateZ(.3); rb.rotateX(rand(.4, 1.1));
        }
        puff(HX, y - .4, HZ, 10, { sp: 3.5, r: 1.6, s: 1.2 }); puff(HX, y + .2, HZ, 6, { sp: 2, r: 1.2, up: .8 });
        for (let i = 0; i < 26; i++) { const p = L(HX + rand(-1.4, 1.4), y, HZ + rand(-1.4, 1.4)); emit(p.x, p.y, p.z, rand(-3, 3), rand(-1, 4), rand(-3, 3), Math.random() < .5 ? '#9a948a' : '#5e5a54', rand(.07, .18), 1.2, 1.5, .5); }
        for (const tp of S.tipping) if (tp.k === k && !tp.gone) { tp.gone = true; addBody(tp.o, new V3(rand(-.4, .4), 1.4, -3.8), new V3(rand(-3, -1.5), rand(-1, 1), rand(-1, 1)), { life: 8, bounce: .2, floor: (k - 1) * FH }); }
        sfx('crash', L(HX, y, HZ), 1.1); sfx('break', L(HX, y, HZ), .8);
      };
      const papers = (x, y, z, n, up = 3) => {
        if (!S) return;
        if (!paperGeo) paperGeo = new THREE.PlaneGeometry(.22, .3);
        const pm = S.MATS.paper || (S.MATS.paper = new THREE.MeshLambertMaterial({ color: 0xf4f1e8, side: THREE.DoubleSide }));
        for (let i = 0; i < (lite ? n / 2 | 0 : n); i++) { const m = new THREE.Mesh(paperGeo, pm); m.position.set(x + rand(-1.5, 1.5), y + rand(.2, 1.4), z + rand(-1.5, 1.5)); m.rotation.set(rand(0, 3), rand(0, 3), 0); S.root.add(m); addBody(m, new V3(rand(-2.5, 2.5), rand(1, up), rand(-2.5, 2.5)), new V3(rand(-4, 4), 0, 0), { paper: true, ph: rand(0, 6), life: 9 }); }
      };
      const glassBurst = (x, y, z, n, dir, spread = 1) => {
        if (!S) return;
        if (!glassGeo) { glassGeo = new THREE.BufferGeometry(); glassGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, .16, .05, 0, .04, .2, 0], 3)); glassGeo.computeVertexNormals(); }
        const gm = S.MATS.shard || (S.MATS.shard = new THREE.MeshBasicMaterial({ color: 0xd8f2ff, transparent: true, opacity: .85, side: THREE.DoubleSide }));
        for (let i = 0; i < (lite ? n / 2 | 0 : n) || i < 1; i++) { const m = new THREE.Mesh(glassGeo, gm); const s = rand(.6, 2.2); m.scale.set(s, s, s); m.position.set(x + rand(-1.4, 1.4) * spread, y + rand(-1, 1) * spread, z + rand(-.2, .2)); S.root.add(m); addBody(m, new V3(dir.x * rand(2, 9) + rand(-2, 2), dir.y * rand(1, 4) + rand(-1, 3), dir.z * rand(2, 9) + rand(-2, 2)), new V3(rand(-14, 14), rand(-14, 14), rand(-14, 14)), { life: 7, bounce: .15, drag: .2 }); }
      };
      const cracks = (x, y, z, size) => {
        if (!S) return;
        if (!crackT) crackT = (S.TEX.push(grietasTex()), S.TEX[S.TEX.length - 1]);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: crackT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
        m.rotation.x = -PI / 2; m.rotation.z = rand(0, 6); m.position.set(x, y + .03, z); m.scale.set(.01, .01, .01); S.root.add(m); CRACKS.push({ o: m, size, age: 0 });
      };

      // ---- secuencia de botones
      const decide = (i, ok) => {
        if (res[i] != null) return; res[i] = !!ok;
        if (OWNER && G.mp && (f.isPlayer || f.roomBot)) netAct({ k: 'j', q: i, ok: ok ? 1 : 0 }, f.roomBot ? f : undefined);
        if (qEl) {
          const r = qEl.querySelector('.jq-r'), kk = qEl.querySelector('.jq-k'); r.textContent = ok ? '¡PERFECTO!' : 'FALLASTE'; r.style.color = ok ? '#7dff9a' : '#ff5a6a';
          kk.style.borderColor = ok ? '#7dff9a' : '#ff5a6a'; kk.style.transform = 'skewX(-10deg) scale(' + (ok ? 1.18 : .9) + ')';
          const d = qEl.querySelectorAll('.jq-d i')[i]; if (d) { d.style.background = ok ? '#7dff9a' : '#ff3a4a'; d.style.boxShadow = '0 0 10px ' + (ok ? '#7dff9a' : '#ff3a4a'); }
        }
        if (ok && ME) flash('rgba(120,210,255,.35)', .35, 200);
        if (ME && i === 3) { const n = res.filter(Boolean).length; popText(chestOf(tg).add(new V3(0, 1.4, 0)), n === 4 ? '¡4 / 4 · K.O.!' : n + ' / 4', n === 4 ? '#ffd23a' : '#ffffff', 28); }
      };
      if (UI) {
        qEl = qteUI();
        onKey = e => { const k = (e.key || '').toUpperCase(); if (!LETRAS.includes(k)) return; e.preventDefault(); e.stopPropagation(); if (qi < 0 || res[qi] != null || e.repeat) return; decide(qi, k === keys[qi]); };
        onTouch = e => { if (qi < 0 || res[qi] != null) return; e.preventDefault(); decide(qi, true); };
        window.addEventListener('keydown', onKey, true); qEl.addEventListener('touchstart', onTouch, { passive: false });
      }
      const qteTick = t => {
        let cur = -1; for (let i = 0; i < BT.length; i++) if (t >= BT[i] - QTE_PRE && t < BT[i] + QTE_POST + .4) cur = i;
        for (let i = 0; i < BT.length; i++) if (OWNER && (!f.isPlayer || G.viewer) && res[i] == null && t >= BT[i] - .2) decide(i, G.viewer ? true : Math.random() < .6);
        for (let i = 0; i < BT.length; i++) if (OWNER && res[i] == null && t > BT[i] + QTE_POST) decide(i, false);
        if (cur !== qi) {
          qi = cur;
          if (qEl) {
            qEl.style.display = cur >= 0 ? 'flex' : 'none';
            if (cur >= 0) { qEl.querySelector('.jq-k span').textContent = keys[cur]; qEl.querySelector('.jq-r').textContent = ''; const kk = qEl.querySelector('.jq-k'); kk.style.borderColor = '#fff'; kk.style.transform = 'skewX(-10deg) scale(1.35)'; setTimeout(() => { kk.style.transform = 'skewX(-10deg) scale(1)'; }, 30); }
          }
        }
        if (qEl && cur >= 0) {
          const k = clamp((t - (BT[cur] - QTE_PRE)) / (QTE_PRE + QTE_POST), 0, 1), c = qEl.querySelector('.jq-c');
          c.setAttribute('stroke-dashoffset', String(352 * k)); c.setAttribute('stroke', k > .82 ? '#ffd23a' : '#5fd0ff');
        }
      };

      // ---- inicio
      if (f.action) endAction(f);
      if (f.spear && !f.spearOut) setSpear(f, true);
      const armaV = !!(D && tg.spear && tg.spearOut); if (armaV) setSpear(tg, false);   // el arma de la víctima no se cruza delante de la cámara
      f.choreTrack = javiBBTrack('cine_edificio', 'javi'); f.choreTime = 0; f.choreFrom = Object.assign({}, f.anim.x); f.choreEyes = false; f.choreTrack2 = null; f.choreSwapT = null;
      f.iframes = Math.max(f.iframes, DURX + .3);
      if (tg.remote) { if (tg.action) endAction(tg); tg.sceneLock = st; }
      else { endAction(tg); tg.blocking = false; tg.cineLock = f; tg.grabbed = true; tg.stun = 99; }
      tg.choreTrack = javiBBTrack('cine_vic_edificio', 'javi'); tg.choreTime = 0; tg.choreFrom = Object.assign({}, tg.anim.x); tg.choreTrack2 = null; tg.choreSwapT = null;
      if (ME) { G.chore = st; lbars(true); }
      const mapP = new THREE.Group(); scene.add(mapP);
      const pIn = D ? makePortal(mapP, M.x + F0.x * 1.9, M.y + PORT_M, M.z + F0.z * 1.9, Y0, 2.2, 3.2, true) : makePortal(mapP, M.x + F0.x * 2.8, M.y, M.z + F0.z * 2.8, Y0 + PI);
      let p22 = null, pVic = null, pJavi = null;
      const dropSet = () => { for (const p of [p22, pVic, pJavi]) if (p) p.dispose(); p22 = pVic = pJavi = null; for (const q of PUFFS) q.s.material.dispose(); PUFFS.length = 0; BODIES.length = 0; CRACKS.length = 0; if (glassGeo) glassGeo.dispose(); if (paperGeo) paperGeo.dispose(); glassGeo = paperGeo = null; for (const q of FXL) fxQuitar(q); FXL.length = 0; CR = METE = SURCO = null; crackT = dustT = null; disposeSet(S); S = null; if (fogMapa) { scene.fog = fogMapa; fogMapa = null; } if (farMapa) { camera.far = farMapa; camera.updateProjectionMatrix(); farMapa = null; } };
      const cleanup = () => {
        if (closed) return; closed = true;
        f.cineHide = false; tg.cineHide = false; f.choreEyes = false; f.choreFace = null; tg.choreFace = null;
        if (ESPALDA && f.spear && !f.spearOut) setSpear(f, true);
        if (armaV && tg.spear && !tg.spearOut) setSpear(tg, true);
        if (onKey) window.removeEventListener('keydown', onKey, true);
        if (qEl) { qEl.style.display = 'none'; if (onTouch) qEl.removeEventListener('touchstart', onTouch); }
        if (flashEl) { const e = flashEl; setTimeout(() => e.remove(), 700); }
        if (mangaEl) { mangaEl.remove(); mangaEl = null; } if (tintaEl) { tintaEl.remove(); tintaEl = null; } IQ = null;
        if (renderer && filterT != null) { clearTimeout(filterT); renderer.domElement.style.filter = prevFilter; filterT = null; }
        lbars(false); duck(false); alarm(false); if (ME) window.CF_CINE_BLOOM = null;
        pIn.dispose(); dropSet(); scene.remove(mapP); for (const q of MRES) q.dispose(); MRES.length = 0;
      };
      st.props.push({ dispose: cleanup });
      IMPACT.cd = 0; impactFrame(f.ch.color, .07); sfx('grab', f.pos); sfx('counter', f.pos, .5);

      // ---- posiciones (escenario en coordenadas locales; L() las pasa al mundo)
      const JK = [[T_IN, 2.5, F22, HZ], [1.36, .9, F22, HZ], [1.75, -.5, F22, HZ], [2.2, -.9, F22, HZ], [2.33, -1.05, F22, HZ], [3.78, -1.05, F22, HZ]];
      const JUMP = [[3.78, -1.05, F22, HZ], [3.95, -1.5, F22 + 1.0, HZ], [4.12, -2.4, F22 - .7, HZ], [4.45, -2.85, F19 + LY + .3, HZ]];
      const vicFallY = (t, t0, floors, tland) => {   // atraviesa losas: acelera en cada tramo y frena un poco en cada piso que rompe
        const n = floors.length - 1, seg = (tland - t0) / n, i = clamp(Math.floor((t - t0) / seg), 0, n - 1), u = clamp((t - t0 - i * seg) / seg, 0, 1);
        return lerp(floors[i] * FH, floors[i + 1] * FH, Math.pow(u, 1.5));
      };
      const spinA = t => { const k = clamp((t - 6.02) / (6.65 - 6.02), 0, 1); return PI / 2 + (3 * PI - PI / 2) * (k * k * (1.6 - .6 * k)); };
      const FALL = [[6.65, PIV.x, F15 + LY + .8, PIV.z - 2.8, 3 * PI], [6.8, PIV.x - .1, F15 + 1.25, -8.9, 3 * PI], [7.0, PIV.x - .2, F15 - .2, -10.6, 2.95 * PI],
        [8.3, -3.6, 36, -13.6, 2.7 * PI], [9.0, -3.2, 14, -15.0, 2.56 * PI], [9.35, CAR.x + 1.0, CAR.roof - .3, CAR.z, 2.5 * PI]];
      // recorrido exportado de Blender: espacio 'm' = mapa (relativo al agarre, girado con Javi), 's' = escenario
      const UPV = new V3(0, 1, 0);
      const rootAt = (tr, t, out) => {
        const p = tr.p, n = tr.e.length, fi = clamp(t * D.fps, 0, n - 1); let i = Math.floor(fi), u = fi - i;
        if (i >= n - 1) { i = n - 1; u = 0; }
        if (u > 0 && tr.e[i] !== tr.e[i + 1]) u = 0;
        const a = i * 4, b = (u > 0 ? i + 1 : i) * 4;
        out.set(lerp(p[a], p[b], u), lerp(p[a + 1], p[b + 1], u), lerp(p[a + 2], p[b + 2], u));
        const yaw = p[a + 3] + wrapA(p[b + 3] - p[a + 3]) * u;
        if (tr.e[i] === 'm') { out.applyAxisAngle(UPV, Y0).add(M); return yaw + Y0; }
        out.add(O); return yaw;
      };
      // ---- la caída nueva: agujero en el mapa, cielo roto, nubes que pasan, ráfagas, meteorito y ondas
      const mapa = (x, y, z) => new V3(x, y, z).applyAxisAngle(UPV, Y0).add(M);   // coordenadas del mapa relativas al agarre
      const FXL = [], MCH = [], MRES = [];   // efectos con duración, pedazos del mapa, y lo que hay que liberar al final
      const fxAdd = (o, dur, fn, par) => { (par || (S && S.root) || mapP).add(o); FXL.push({ o, dur, fn, age: 0 }); return o; };
      const fxQuitar = q => { if (q.o.parent) q.o.parent.remove(q.o); q.o.traverse(m => { if (m.geometry && !m.geometry.userData.comp) m.geometry.dispose(); if (m.material) m.material.dispose(); }); };
      const luzMat = (col, op, o = {}) => new THREE.MeshBasicMaterial(Object.assign({ color: col, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }, o));
      // niebla que el clima del mapa no puede cambiar (él escribe sobre scene.fog en cada cuadro)
      const nieblaFija = (col, cerca, lejos) => { const n = new THREE.Fog(col, cerca, lejos), fijo = v => ({ get: () => v, set() { }, configurable: true }); for (const k of ['r', 'g', 'b']) Object.defineProperty(n.color, k, fijo(n.color[k])); Object.defineProperty(n, 'near', fijo(cerca)); Object.defineProperty(n, 'far', fijo(lejos)); return n; };
      let AG = null, CR = null, METE = null, SURCO = null, fogMapa = null, fogEdif = null, farMapa = null, rastroT = 0;
      const poliRoto = (r, n, seed, dentro = .66) => { const q = rnd(seed), s = new THREE.Shape(); for (let i = 0; i < n; i++) { const a = (i + q() * .5) / n * PI * 2, rr = r * (i % 2 ? .86 + q() * .3 : dentro + q() * .14), x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) s.lineTo(x, y); else s.moveTo(x, y); } const g = new THREE.ShapeGeometry(s), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / r / 2.4 + .5, p.getY(i) / r / 2.4 + .5); return g; };
      // el piso del mapa se rompe y por el agujero se ve la ciudad, allá abajo
      const abrirAgujero = () => {
        const g = new THREE.Group(), c = mapa(0, 0, 2.45); g.position.copy(c); g.rotation.x = -PI / 2; mapP.add(g);
        const tx = huecoTex(), glowT = suaveTex('rgba(255,210,150,1)'); MRES.push(tx, glowT);
        const plano = (geo, m, z) => { m.polygonOffset = true; m.polygonOffsetFactor = -4 - z * 60; const o = new THREE.Mesh(geo, m); o.position.z = .03 + z; o.renderOrder = 3; g.add(o); MRES.push(geo, m); return o; };
        plano(poliRoto(2.75, 26, 5, .72), new THREE.MeshBasicMaterial({ color: 0x1d1613 }), 0);
        plano(poliRoto(2.45, 26, 5, .72), new THREE.MeshBasicMaterial({ color: 0xffb27a }), .012);
        plano(poliRoto(2.28, 26, 5, .72), new THREE.MeshBasicMaterial({ map: tx, fog: false }), .024);
        // la luz del atardecer sale para arriba por el agujero
        const cg = new THREE.CylinderGeometry(3.4, 2.0, 5.5, 20, 1, true), ct = haloTex(), cm = luzMat(0xffb070, .5, { map: ct }); MRES.push(cg, cm, ct);
        const haz = new THREE.Mesh(cg, cm); haz.rotation.x = PI / 2; haz.position.z = 2.75; g.add(haz);
        const gt = grietasTex(), gg = new THREE.PlaneGeometry(12, 12); MRES.push(gt); plano(gg, new THREE.MeshBasicMaterial({ map: gt, transparent: true, depthWrite: false }), -.012).renderOrder = 2;
        const lg = new THREE.BoxGeometry(1, 1, 1), lm = ['#5a524a', '#6f665b'].map(k => new THREE.MeshLambertMaterial({ color: k })); MRES.push(lg, ...lm);
        for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2 + rand(-.1, .1), r = rand(2.45, 2.8), l = new THREE.Mesh(lg, lm[i % 2]); l.scale.set(rand(.5, 1), rand(.55, .9), .16); l.position.set(Math.cos(a) * r, Math.sin(a) * r, .08); l.rotation.order = 'ZYX'; l.rotation.set(0, -rand(.25, .6), a); g.add(l); }   // el borde queda levantado
        AG = { g, k: 0, target: 1, cm, t: 0 };
        // cascotes que saltan
        const bg = new THREE.BoxGeometry(1, 1, 1), ms = ['#7d7267', '#635a51', '#978e82'].map(k => new THREE.MeshLambertMaterial({ color: k, emissive: 0x3a2c22 })); MRES.push(bg, ...ms);
        for (let i = 0; i < (lite ? 14 : 34); i++) { const a = rand(0, PI * 2), rr = rand(.9, 2.4), s = rand(.14, .62), o = new THREE.Mesh(bg, ms[i % 3]); o.scale.set(s, s * rand(.4, .8), s * rand(.6, 1.1)); o.position.set(c.x + Math.cos(a) * rr, c.y + .1, c.z + Math.sin(a) * rr); o.rotation.set(rand(0, 6), rand(0, 6), 0); o.castShadow = true; mapP.add(o); MCH.push({ o, v: new V3(Math.cos(a) * rand(1.5, 5.5), rand(4, 11), Math.sin(a) * rand(1.5, 5.5)), w: new V3(rand(-11, 11), rand(-8, 8), rand(-11, 11)), y: c.y + s * .2, age: 0, r: Math.hypot(o.position.x - c.x, o.position.z - c.z) }); }
      };
      const mapaTick = dt => {
        if (AG) { AG.t += dt; AG.k += (AG.target - AG.k) * Math.min(1, dt * (AG.target ? 26 : 7)); const s = Math.max(.001, AG.k); AG.g.scale.set(s, s, 1); AG.g.visible = AG.k > .02; AG.cm.opacity = .55 * AG.k * Math.exp(-AG.t * .9); }
        for (let i = MCH.length - 1; i >= 0; i--) {
          const b = MCH[i], p = b.o.position; b.age += dt; if (ME) b.o.visible = p.distanceTo(camera.position) > 2.1; b.v.y -= 22 * dt; p.addScaledVector(b.v, dt); b.o.rotation.x += b.w.x * dt; b.o.rotation.y += b.w.y * dt; b.o.rotation.z += b.w.z * dt;
          if (p.y < b.y) { p.y = b.y; if (b.v.y < -2.5) { b.v.y *= -.3; b.v.x *= .5; b.v.z *= .5; b.w.multiplyScalar(.4); } else { b.v.set(0, 0, 0); b.w.set(0, 0, 0); } }
          if (b.age > 3.2) { b.o.scale.multiplyScalar(Math.max(0, 1 - dt * 5)); if (b.age > 4) { mapP.remove(b.o); MCH.splice(i, 1); } }
        }
        for (let i = FXL.length - 1; i >= 0; i--) { const q = FXL[i]; q.age += dt; const k = q.age / q.dur; if (k >= 1) { fxQuitar(q); FXL.splice(i, 1); } else q.fn(q.o, k, dt); }
      };
      // el cielo de la ciudad se rompe como un vidrio y por ahí salen
      const romperCielo = () => {
        if (!S) return;
        const c = new V3(HB.x, CIELO_Y, HB.z), g = new THREE.Group(); g.position.copy(c); g.rotation.x = PI / 2; S.root.add(g);
        const add = (geo, m, z, r) => { const o = new THREE.Mesh(geo, m); o.position.z = z; o.renderOrder = r; g.add(o); return o; };
        add(poliRoto(6.1, 30, 9, .6), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, fog: false }), 0, 1);
        const tx = S.TEX[S.TEX.push(canvasTex(256, 256, q => { const gr = q.createRadialGradient(128, 128, 8, 128, 128, 128); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.35, '#d6f0ff'); gr.addColorStop(1, '#4aa8ee'); q.fillStyle = gr; q.fillRect(0, 0, 256, 256); })) - 1];
        add(poliRoto(5.6, 30, 9, .6), new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide, fog: false }), .05, 2);
        if (!crackT) crackT = (S.TEX.push(grietasTex()), S.TEX[S.TEX.length - 1]);
        const gt = S.TEX[S.TEX.push(canvasTex(512, 512, q => { const r = rnd(11); q.strokeStyle = '#fff'; q.lineCap = 'round'; for (let i = 0; i < 20; i++) { let a = i / 20 * PI * 2 + r() * .3, x = 256 + Math.cos(a) * 60, y = 256 + Math.sin(a) * 60; const len = 90 + r() * 110; for (let s = 0; s < 7; s++) { q.lineWidth = 5 * (1 - s / 7.5); q.beginPath(); q.moveTo(x, y); a += (r() - .5) * .9; x += Math.cos(a) * len / 7; y += Math.sin(a) * len / 7; q.lineTo(x, y); q.stroke(); if (r() < .3) { q.beginPath(); q.moveTo(x, y); q.lineTo(x + Math.cos(a + 1) * 22, y + Math.sin(a + 1) * 22); q.lineWidth = 2; q.stroke(); } } } })) - 1];
        add(new THREE.PlaneGeometry(26, 26), luzMat(0xe8f6ff, .95, { map: gt }), .1, 3);
        const gs = S.TEX[S.TEX.push(suaveTex('rgba(200,235,255,1)')) - 1], hal = add(new THREE.PlaneGeometry(34, 34), luzMat(0xbfe4ff, .55, { map: gs }), .15, 0);
        // haces de luz que bajan
        const ht = S.TEX[S.TEX.push(haloTex()) - 1], hz = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 7.5, 26, 24, 1, true), luzMat(0xcfeaff, .4, { map: ht })); hz.rotation.x = -PI / 2; hz.position.z = 13; hz.scale.y = -1; g.add(hz);
        CR = { g, k: 0, target: 1, hal, hz, t: 0 };
        // astillas de cielo
        const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.4, 0, .55, -.25, 0, -.05, .6, 0], 3)); ge.computeVertexNormals();
        const ms = [0xffffff, 0xaee0ff, 0xffc9a0, 0x6fc0ff].map((k, i) => S.MATS['astilla' + i] = new THREE.MeshBasicMaterial({ color: k, side: THREE.DoubleSide, transparent: true, opacity: .92, fog: false }));
        S.astillaG = ge;
        for (let i = 0; i < (lite ? 26 : 70); i++) { const a = rand(0, PI * 2), rr = rand(1, 7), s = rand(.25, 1.7), o = new THREE.Mesh(ge, ms[i % 4]); o.scale.set(s, s, s); o.position.set(c.x + Math.cos(a) * rr, c.y - rand(0, .6), c.z + Math.sin(a) * rr); o.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6)); S.root.add(o); addBody(o, new V3(Math.cos(a) * rand(1, 9), -rand(6, 30), Math.sin(a) * rand(1, 9)), new V3(rand(-9, 9), rand(-9, 9), rand(-9, 9)), { life: 2.6, drag: .25, floor: -50 }); }
      };
      // onda de choque en el aire: esfera + aros
      const onda = (p, r, dur, col = 0xffffff) => {
        if (!S && !ME) return;
        const g = new THREE.Group(); g.position.copy(p);
        const e = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), luzMat(col, .5, { side: THREE.BackSide })), e2 = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), luzMat(0xffffff, .3)); g.add(e, e2);
        const aros = []; for (let i = 0; i < 3; i++) { const a = new THREE.Mesh(new THREE.TorusGeometry(1, .018 + i * .008, 6, 56), luzMat(i === 1 ? col : 0xffffff, .95)); a.rotation.set(rand(0, 6), rand(0, 6), 0); g.add(a); aros.push(a); }
        fxAdd(g, dur, (o, k) => { const q = 1 - Math.pow(1 - k, 3), dc = camera.position.distanceTo(p); e.scale.setScalar(.2 + r * q); e2.scale.setScalar(.2 + r * .55 * q); e.material.opacity = .5 * (1 - k) * (dc < r * q + .5 ? .16 : 1); e2.material.opacity = (r > 9 ? .26 : .45) * Math.max(0, 1 - k * 2.4) * (dc < r * .55 * q + .5 ? .16 : 1); aros.forEach((a, i) => { a.scale.setScalar(.2 + r * (1 + i * .28) * q); a.material.opacity = .95 * (1 - k) * (1 - k); }); }, scene);
      };
      // lo que queda entre la cámara y los dos (o pegado a la cámara) se achica enseguida: la pelea siempre se ve
      const vA = new V3(), vB = new V3(), vP = new V3();
      const tapa = (p, r) => {
        if (p.distanceTo(camera.position) < r + .55) return true;
        for (const q of [vA, vB]) { vP.copy(q).sub(camera.position); const L2 = vP.lengthSq(), k = clamp(((p.x - camera.position.x) * vP.x + (p.y - camera.position.y) * vP.y + (p.z - camera.position.z) * vP.z) / L2, 0, 1); if (k > .02 && k < .86 && vP.multiplyScalar(k).add(camera.position).distanceTo(p) < r * .6 + .22) return true; }
        return false;
      };
      const vW = new V3();
      const despejar = dt => {
        if (!S) return; vA.copy(poseChest(f)); vB.copy(poseChest(tg)); const v = Math.min(1, dt * 26);
        for (const P of S.piezas) { if (P.d.n.startsWith('Vidrio')) continue; if (P.r == null) { P.m.geometry.computeBoundingSphere(); P.r = P.m.geometry.boundingSphere.radius; P.e = 1; } vW.copy(P.m.position).add(O); const q = tapa(vW, P.r) ? .001 : 1; if (q === 1 && P.e > .995) continue; P.e += (q - P.e) * (q < 1 ? v : Math.min(1, dt * 5)); P.m.scale.setScalar(Math.max(.001, P.e)); P.m.visible = P.e > .03; }
        for (const b of BODIES) { if (b.paper) { b.o.visible = vW.copy(b.o.position).add(O).distanceTo(camera.position) > 1.7; continue; } if (b.o.geometry === S.astillaG || !b.o.scale) continue; if (b.r == null) b.r = Math.max(b.o.scale.x, b.o.scale.y, b.o.scale.z) * .6; vW.copy(b.o.position).add(O); b.o.visible = !tapa(vW, b.r); }
      };
      const armarMeteoro = () => {
        if (METE || !S) return;
        const pr = [[.02, -1.75], [.55, -1.62], [1.05, -1.2], [1.42, -.5], [1.5, .4], [1.32, 1.8], [1.0, 3.8], [.6, 6.4], [.12, 9.5]].map(q => new THREE.Vector2(q[0], q[1]));
        const tx = S.TEX[S.TEX.push(fuegoTex()) - 1]; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; const tx2 = S.TEX[S.TEX.push(tx.clone()) - 1]; tx2.needsUpdate = true; tx.repeat.set(3, 1); tx2.repeat.set(2, 1);
        const g = new THREE.Group(), geo = new THREE.LatheGeometry(pr, 28);
        const a = new THREE.Mesh(geo, luzMat(0xff7a2a, .95, { map: tx })), b = new THREE.Mesh(geo, luzMat(0x6fd0ff, .8, { map: tx2 })); b.scale.set(.74, .82, .74); g.add(a, b);
        const n = new THREE.Sprite(new THREE.SpriteMaterial({ map: S.TEX[S.TEX.push(suaveTex('rgba(255,225,180,1)')) - 1], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: .5 })); n.scale.set(6, 6, 1); g.add(n);
        S.root.add(g); METE = { g, a, b, n, tx, tx2, k: 0 };
      };
      const caidaTick = (t, dt) => {   // todo lo que se mueve en la caída
        if (!S || !D) return;
        const enCielo = t < TT.azotea + .05;
        if (CR) { CR.t += dt; if (t > TT.palma) CR.target = 0; CR.k += (CR.target - CR.k) * Math.min(1, dt * (CR.target ? 30 : 1.4)); const s = Math.max(.001, CR.k); CR.g.scale.set(s, s, 1); CR.g.visible = CR.k > .03 && enCielo; CR.hz.material.opacity = .4 * Math.exp(-CR.t * 3.2); CR.hal.material.opacity = .55 * Math.exp(-CR.t * 1.6); }
        if (S.nubes) for (const n of S.nubes) {
          if (n.v) { n.s.position.addScaledVector(n.v, dt); n.v.multiplyScalar(1 - dt * 1.5); }
          const d = Math.hypot(n.s.position.x + O.x - camera.position.x, n.s.position.y + O.y - camera.position.y, n.s.position.z + O.z - camera.position.z);
          n.s.material.opacity = n.op * clamp((d - 1.5) / 7, 0, 1); n.s.visible = enCielo || n.lejos;
        }
        if (S.rayas) S.rayas.visible = enCielo;
        if (t > TT.palma + .02 && t < TT.choque22 + .1) armarMeteoro();
        if (METE) {
          const on = t < TT.azotea + .02 ? 1 : 0; METE.k += (on - METE.k) * Math.min(1, dt * (on ? 7 : 16));
          const p = poseChest(f).lerp(poseChest(tg), .55); METE.g.position.set(p.x - O.x, p.y - O.y - .15, p.z - O.z);
          const w = 1 + Math.sin(t * 70) * .05, s = METE.k * (.85 + .35 * clamp((t - TT.palma) / (TT.azotea - TT.palma), 0, 1)); METE.g.scale.set(Math.max(.001, s * w), Math.max(.001, s * (1 + Math.sin(t * 53) * .05)), Math.max(.001, s * w)); METE.g.rotation.y = t * 5;
          METE.tx.offset.set(t * .5, -t * 3.2); METE.tx2.offset.set(-t * .7, -t * 4.4); METE.g.visible = METE.k > .02;
          { const d = camera.position.distanceTo(p), v = clamp((d - 1.5) / 13, .1, 1); METE.a.material.opacity = .95 * v; METE.b.material.opacity = .8 * v; METE.n.material.opacity = .5 * v * v; }
          if (on && !lite) for (let i = 0; i < 3; i++) emit(p.x + rand(-1, 1), p.y + rand(0, 2), p.z + rand(-1, 1), rand(-2, 2), rand(4, 16), rand(-2, 2), Math.random() < .6 ? '#ffb24a' : '#9fe0ff', rand(.07, .17), .6, -.1, .5);
        }
        if (SURCO) { const k = clamp((t - TT.choque22) / Math.max(.05, TT.arrastre - TT.choque22), 0, 1), l = Math.max(.01, 2.5 * k); SURCO.scale.set(l, 1, 1); SURCO.position.x = 3.55 - l / 2; }
        if (t > TT.choque22 && t < TT.arrastre + .06) { const p = chestOf(tg); for (let i = 0; i < 4; i++) emit(p.x + rand(-.3, .5), O.y + F22 + .1, p.z + rand(-.5, .5), rand(2, 7), rand(1, 4.5), rand(-2.5, 2.5), i % 2 ? '#ffd27a' : '#b8b0a2', rand(.05, .13), .55, 1.6, .5); if (Math.random() < .5) puff(p.x - O.x + .4, F22, p.z - O.z, 1, { sp: 2.5, r: .6, s: .8, a: .7 }); }
      };
      // estelas: copias que quedan atrás en los movimientos relámpago
      const RASTRO = D ? [[.3, TT.gancho, 'j'], [TT.martillo, TT.hueco, 'v'], [TT.hueco + .2, TT.cutIn, 'j'], [TT.jSale, TT.aire1, 'j'], [TT.impulso, TT.palma, 'j'], [TT.salto + .25, TT.h2, 'j'], [TT.h3, TT.vidrio, 'v']] : [];
      const rastroTick = t => {
        if (lite || !ME && t > TT.cutIn) return;
        for (const [a, b, q] of RASTRO) if (t > a && t < b && t - rastroT > .045) { rastroT = t; const o = q === 'j' ? f : tg; if (!o.cineHide) try { ghost(o, q === 'j' ? f.ch.color : '#ffffff', .3, .2); } catch (e) { } }
      };
      const place = (t, dt) => {
        let jp, jy = -PI / 2, vp, vy = PI / 2;
        if (D) { jp = new V3(); vp = new V3(); jy = rootAt(D.raiz.javi, t, jp); vy = rootAt(D.raiz.victima, t, vp); }
        else if (t < T_IN) {   // en el mapa: la agarra y la mete de espaldas al portal
          const k = sm((t - .45) / .5); jp = M.clone().addScaledVector(F0, 1.6 * k); jy = Y0;
          vp = jp.clone().addScaledVector(F0, .62); vp.y += .55 * sm((t - .1) / .4); vy = Y0 + PI;
        } else if (t >= T_BACK) {   // de vuelta: salen del portal del mapa
          const k = sm((t - 14.62) / .5); jp = M.clone().addScaledVector(F0, lerp(2.7, 1.3, k)); jy = Y0 + PI;
          vp = M.clone().addScaledVector(F0, 2.3); vp.y += .6; vy = Y0;
        } else {
          let J;
          if (t < 3.78) J = cr(JK, t);
          else if (t < 4.45) J = cr(JUMP, t);
          else if (t < 5.35) J = [-2.85, 0, HZ];
          else if (t < 5.85) { const k = sm((t - 5.35) / .5); J = [lerp(-2.85, PIV.x, k), F15 + Math.sin(k * PI) * .25, HZ]; jy = lerp(-PI / 2, -PI * 1.5, k); }
          else if (t < 6.65) { J = [PIV.x, F15, PIV.z]; jy = t < 6.02 ? -PI * 1.5 : spinA(t) - 2 * PI; }
          else if (t < 7.2) { J = [PIV.x, F15, PIV.z]; jy = PI; }
          else if (t < 13.6) { const k = clamp((t - 7.2) / 1.4, 0, 1); J = [PIV.x, F15, lerp(PIV.z, -7.7, k)]; jy = PI; }
          else { const kt = sm((t - 13.6) / .35), kw = clamp((t - 13.95) / .44, 0, 1); J = [PIV.x, F15, lerp(-7.7, -4.4, kw)]; jy = lerp(PI, 2 * PI, kt); }
          // víctima
          let V;
          if (t < 2.2) V = [J[0] - .62, F22 + .55 + .45 * sm((t - 1.76) / .44), J[2]];
          else if (t < 2.33) { const k = (t - 2.2) / .13; V = [lerp(J[0] - .62, -1.6, k * k), lerp(F22 + 1.0, F22 + LY, k * k), HZ]; }
          else if (t < 2.78) V = [-1.6, vicFallY(t, 2.33, [22, 21, 20, 19], 2.78) + LY, HZ];
          else if (t < 4.45) V = [-1.6, F19 + LY + (t < 3.1 ? Math.max(0, Math.sin(clamp((t - 2.78) / .32, 0, 1) * PI) * .42) : 0), HZ];
          else if (t < 4.95) V = [-1.6, vicFallY(t, 4.45, [19, 18, 17, 16, 15], 4.95) + LY, HZ];
          else if (t < 6.02) V = [-1.6, F15 + LY + (t < 5.2 ? Math.sin(clamp((t - 4.95) / .25, 0, 1) * PI) * .28 : 0), HZ];
          else if (t < 6.65) { const a = spinA(t), k = sm((t - 6.02) / .18), fw = fwd(a); V = [PIV.x + fw.x * 2.8, F15 + LY + .8 * k, PIV.z + fw.z * 2.8]; vy = a; }
          else if (t < 9.35) { const c = cr(FALL, t); V = [c[0], c[1], c[2]]; vy = c[3]; }
          else if (t < 12.7) { V = [CAR.x + 1.0, CAR.roof - .3 + (t < 9.6 ? Math.sin((t - 9.35) / .25 * PI) * .3 : 0), CAR.z]; vy = 2.5 * PI; }
          else { const k = clamp((t - 12.7) / .8, 0, 1); V = [CAR.x + 1.0, CAR.roof - .3 - 2.2 * k * k, CAR.z]; vy = 2.5 * PI; }
          if (t >= 4.45 && t < 5.35) J[1] = V[1] - LY + .3;   // Javi va parado sobre ella mientras atraviesan los pisos
          jp = L(J[0], J[1], J[2]); vp = L(V[0], V[1], V[2]);
        }
        f.prevYaw = f.yaw; f.pos.copy(jp); f.yaw = jy; f.yawVel = dt > 0 ? wrapA(f.yaw - f.prevYaw) / dt : 0; f.vel.set(0, 0, 0);
        if (!st.released && tg.alive) { tg.pos.copy(vp); tg.yaw = vy; tg.vel.set(0, 0, 0); }
      };

      // ---- cámara: planos con corte seco, temblor propio, roll (dutch), crash zoom, cámara que cae, vértigo
      const camAt = new V3(), lookAt = new V3(); let lastShot = -1, roll = 0;
      const SH = [
        [0, (k, t, A, V) => { const mid = A.clone().lerp(V, .5); return { p: mid.clone().addScaledVector(R0, 4.3).addScaledVector(F0, -.6 - k * .8).add(new V3(0, .8, 0)), l: mid, fov: 46 - k * 6, roll: 0 }; }],
        [T_IN, (k, t, A) => ({ p: L(-1.2 + k * .3, F22 + .32, HZ + 3.0 - k * .3), l: A.clone().add(new V3(0, .25, 0)), fov: 64, roll: -.05 })],
        [1.5, (k, t, A, V) => { const fw = fwd(f.yaw), rt = rightOf(f.yaw), ang = k * .35; return { p: f.pos.clone().addScaledVector(fw, 2.4 * Math.cos(ang)).addScaledVector(rt, 1.8 + Math.sin(ang)).add(new V3(0, .22, 0)), l: A.clone().lerp(V, .55).add(new V3(0, .5, 0)), fov: 52 - k * 8, roll: .14 + k * .08 }; }],
        [2.22, k => ({ p: L(-.9, F22 + 1.5, HZ + 4.4), l: L(-1.7, F22 + .5, HZ), fov: 58 - 24 * sm(k * 1.6), roll: -.08 })],
        [2.36, (k, t, A, V) => ({ p: L(-2.4, clamp(V.y - O.y + 5.4, F19 + 4.2, F22 + 3.5), HZ + .25), l: V, fov: 76, roll: k * .7 })],
        [2.95, (k, t, A, V) => ({ p: L(1.6 - k * .5, F19 + .42, HZ + 3.0 - k * .3), l: V.clone().lerp(L(-2.0, F22 + 1.2, HZ), sm((k - .55) / .45)), fov: 50, roll: .03 })],
        [3.5, (k, t, A) => ({ p: L(-1.85, F19 + .5, HZ - .25), l: A.clone().add(new V3(-.45, .45, 0)), fov: 30 - k * 4, roll: 0 })],
        [3.82, (k, t, A) => ({ p: L(-2.1, F19 + 1.0, HZ + 1.45), l: A, fov: 72 + k * 6, roll: -.12 })],
        [4.66, k => ({ p: L(HX + 4.6 - k * .3, F15 + 1.3, HZ + 3.6 - k * .2), l: L(-2.1, F15 + 2.6 - 1.4 * sm(k), HZ), fov: 70 - k * 8, roll: .06 })],
        [5.02, (k, t, A) => ({ p: L(3.7 - k * .4, F15 + 1.7, HZ + 3.7 - k * .3), l: A.clone().add(new V3(0, .2, 0)), fov: 44, roll: 0 })],
        [5.95, (k, t) => { const a = -spinA(t) * .55 + 2.2; return { p: L(PIV.x + Math.sin(a) * 4.2, F15 + 2.1, PIV.z + Math.cos(a) * 4.2), l: L(PIV.x, F15 + 1.0, PIV.z), fov: 60, roll: .1 }; }],
        [6.66, (k, t, A, V) => ({ p: L(PIV.x + 2.6, F15 + 1.5, -13.0), l: V.clone().lerp(L(PIV.x, F15 + 1.6, -BZ), .3), fov: 56, roll: -.06 })],
        [6.98, (k, t, A, V) => ({ p: V.clone().add(new V3(2.4, .7 - k * .4, -4.6)), l: V, fov: 50, roll: .1 + k * .12 })],
        [8.3, (k, t, A, V) => ({ p: L(CAR.x + 3.4, .45, CAR.z - 3.2), l: V, fov: 68 - 22 * k, roll: -.05 })],
        [9.36, k => ({ p: L(CAR.x + 6.8, 1.0, CAR.z - 4.6), l: L(CAR.x - .3, .9, CAR.z), fov: 34 + 10 * sm(k * 3), roll: .04 })],
        [9.95, (k, t, A, V) => ({ p: L(CAR.x + 2.6 - k * .3, 2.5 - k * .2, CAR.z - 2.3 + k * .3), l: V.clone().add(new V3(-.2, -.1, 0)), fov: 40 - k * 4, roll: -.1 })],
        [10.85, k => ({ p: L(CAR.x + 2.2, .9, -31), l: L(PIV.x, F15 + 1.8, -7.65), fov: 11 - k * 2, roll: 0 })],
        [11.75, k => { const base = f.pos.clone().add(new V3(.3, 2.3, -1.6)), car = L(CAR.x - .3, .8, CAR.z), dir = car.clone().sub(base).normalize(); return { p: base.addScaledVector(dir, sm(k) * 2.2), l: car, fov: 24 + 30 * sm(k), roll: 0 }; }],
        [12.35, (k, t, A) => { const h = A.clone().add(new V3(0, .5, 0)); return { p: h.clone().add(new V3(.25, -.3, -2.4 + k * .35)), l: h, fov: 30, roll: .04 }; }],
        [12.85, k => ({ p: L(CAR.x + 2.9, 2.7, CAR.z - 4.4), l: L(CAR.x, CAR.roof, CAR.z), fov: 46 - k * 4, roll: 0 })],
        [13.55, k => ({ p: L(PIV.x + 2.8 - k * .4, F15 + 1.6, -7.3), l: L(PIV.x - .2, F15 + 1.3, -5.2), fov: 52, roll: 0 })],
        [T_BACK, () => { const mid = M.clone().addScaledVector(F0, 1.8); return { p: mid.clone().addScaledVector(R0, 5.4).add(new V3(0, 1.7, 0)), l: mid.clone().add(new V3(0, 1, 0)), fov: 50, roll: 0 }; }],
      ];
      // cámara exportada de Blender: posición, giro (cuaternión) y lente cuadro a cuadro; corta seco donde allá hay un marcador de cámara
      const cP = new V3(), cQ = new THREE.Quaternion(), cQ2 = new THREE.Quaternion(), qY0 = new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), Y0);
      const camBD = dt => {
        const c = D.cam.p, e = D.cam.e, n = e.length, fi = clamp(st.t * D.fps, 0, n - 1); let i = Math.floor(fi), u = fi - i;
        if (i >= n - 1) { i = n - 1; u = 0; }
        if (u > 0 && (D.cut[i] || e[i] !== e[i + 1])) u = 0;
        const a = i * 8, b = (u > 0 ? i + 1 : i) * 8;
        cP.set(lerp(c[a], c[b], u), lerp(c[a + 1], c[b + 1], u), lerp(c[a + 2], c[b + 2], u));
        cQ.set(c[a + 3], c[a + 4], c[a + 5], c[a + 6]); cQ2.set(c[b + 3], c[b + 4], c[b + 5], c[b + 6]); if (cQ.dot(cQ2) < 0) cQ2.set(-cQ2.x, -cQ2.y, -cQ2.z, -cQ2.w); cQ.slerp(cQ2, u);
        if (e[i] === 'm') { cP.applyQuaternion(qY0).add(M); cQ.premultiply(qY0); } else cP.add(O);
        shk *= Math.exp(-dt * 5.5); const tt = performance.now() / 1000, k = shk;
        camera.position.set(cP.x + noise(tt, 1) * k * .3, cP.y + noise(tt, 2) * k * .3, cP.z + noise(tt, 3) * k * .3);
        camera.quaternion.copy(cQ); camera.rotateZ(noise(tt, 4) * k * .05);
        cam.fov = lerp(c[a + 7], c[b + 7], u); camera.fov = cam.fov; camera.updateProjectionMatrix();
      };
      st.camFn = dt => {
        const t = st.t;
        if (D) { camBD(dt); if (S) S.sky.position.copy(camera.position).sub(S.root.position); if (LINEAS.some(l => t > l[0] && t < l[1])) G.linesI = Math.max(G.linesI || 0, .85);
          if (S && !fogMapa && scene.fog) { fogMapa = scene.fog; farMapa = camera.far; fogEdif = nieblaFija(0xc98a78, 110, 560); scene.fog = fogEdif; }   // bruma del atardecer y más distancia: la ciudad se ve entera desde el cielo
          if (S && camera.far !== 640) { camera.far = 640; camera.updateProjectionMatrix(); }
          // de noche el mapa tiene un brillo muy fuerte: adentro del edificio manda el del atardecer (si no, ventanas, nubes y fuego se queman)
          window.CF_CINE_BLOOM = S ? { strength: .17, radius: .34, threshold: .9 } : WX.night > .3 ? { strength: .22, radius: .36, threshold: .84 } : null;
          if (st.t > .3 && st.t < TT.final - .05) IMPACT.cd = Math.max(IMPACT.cd, .1);   // los golpes de otros peleadores no meten su destello acá
          despejar(dt); tintaTick(); return; }
        let si = 0; for (let i = 0; i < SH.length; i++) if (t >= SH[i][0]) si = i;
        const t0 = SH[si][0], t1 = SH[si + 1] ? SH[si + 1][0] : DUR + .3, k = clamp((t - t0) / (t1 - t0), 0, 1);
        const A = poseChest(f), V = st.released ? chestOf(tg) : poseChest(tg);
        const s = SH[si][1](k, t, A, V), cut = si !== lastShot; lastShot = si;
        if (cut) { camAt.copy(s.p); lookAt.copy(s.l); roll = s.roll; }
        else { camAt.lerp(s.p, 1 - Math.exp(-dt * 14)); lookAt.lerp(s.l, 1 - Math.exp(-dt * 10)); roll += (s.roll - roll) * Math.min(1, dt * 6); }
        shk *= Math.exp(-dt * 5.5); const tt = performance.now() / 1000, a = shk;
        camera.position.set(camAt.x + noise(tt, 1) * a * .3, camAt.y + noise(tt, 2) * a * .3, camAt.z + noise(tt, 3) * a * .3);
        camera.up.set(0, 1, 0); camera.lookAt(lookAt); camera.rotateZ(roll + noise(tt, 4) * a * .05);
        cam.fov = cut ? s.fov : cam.fov + (s.fov - cam.fov) * Math.min(1, dt * 12); camera.fov = cam.fov; camera.updateProjectionMatrix();
        if (S) S.sky.position.copy(camera.position).sub(S.root.position);
        // líneas de velocidad (el fondo corre, el personaje queda nítido)
        if (LINEAS.some(l => t > l[0] && t < l[1])) G.linesI = Math.max(G.linesI || 0, .85);
      };

      // ---- la historia
      const story = t => {
        pIn.target = (!D && t >= TT.pin - .05 && t < TT.cutIn + .15) || (t >= TT.pin2 && t < TT.pin2Off) ? 1 : 0;
        if (!D && t >= TT.pin) once('pin', () => { sfx('tp', pIn.g.position, 1.2); ringAt(pIn.g.position.clone().add(new V3(0, 1.8, 0)), '#b04dff', 3, .5, 'face', Y0); });
        if (t >= TT.cutIn) once('cutIn', () => {
          if (ME) {
            S = buildSet(O, lite, D);
            if (!D) { p22 = makePortal(S.root, PORT22.x, F22, PORT22.z, -PI / 2); p22.target = 1; }
            pVic = makePortal(S.root, CAR.x, PORT_V, CAR.z, 0, 2.6, 2.6, true);
            pJavi = makePortal(S.root, PIV.x, F15, -4.5, PI);
            if (D) { romperCielo(); flash('rgba(255,255,255,1)', 1, 420); kick(1.4); sfx('break', f.pos, 1.5); sfx('boom', f.pos, .9); } else { papers(PORT22.x - 1, F22, PORT22.z, 16, 2.5); flash('rgba(176,77,255,.95)'); }
          }
          sfx('whoosh', f.pos, 1);
        });
        if (p22 && t >= TT.p22Off) p22.target = 0;
        if (t >= TT.ahogo) once('ahogo', () => sfx('wind', f.pos, .5));
        // ---- v2: la pelea en el 22 (ella se defiende)
        const loc = p => new V3(p.x - O.x, p.y - O.y, p.z - O.z);
        // ---- v4: del mapa al cielo de la ciudad
        if (D) {
          const enMapa = p => new V3(p.x, M.y, p.z);
          if (t >= .26) once('arranca', () => { sfx('whoosh', f.pos, 1.1); animeDustRing(enMapa(f.pos), 9, 1.8, '#d8d2c4'); });
          if (t >= TT.gancho) once('gancho', () => { sfx('hit', f.pos, 1.3); sfx('heavy', f.pos, .9); kick(.8); ringAt(poseChest(tg), '#ffffff', 2.6, .3, 'face', Math.atan2(camera.position.x - tg.pos.x, camera.position.z - tg.pos.z)); animeDustRing(enMapa(f.pos), 14, 3, '#d8d2c4'); if (ME) camPunch(.8, 1); });
          if (t >= TT.apice) once('apice', () => { sfx('whoom', f.pos, .8); });
          if (t >= TT.martillo) once('martillo', () => { sfx('hit', f.pos, 1.5); sfx('boom', f.pos, .8); sfx('whoosh', tg.pos, 1.3); kick(1.2); ringAt(poseChest(tg), f.ch.color, 5, .4, 'flat'); onda(poseChest(tg), 3.2, .4, 0x7fd0ff); });
          if (t >= TT.hueco) once('hueco', () => {
            abrirAgujero(); const c = mapa(0, 0, 2.45); ringAt(c.clone().add(new V3(0, .15, 0)), '#ffd9a8', 8, .55, 'flat'); animeDustRing(c, 26, 6, '#cfc6b6');
            for (let i = 0; i < 60; i++) { const a = rand(0, PI * 2), v = rand(2, 9); emit(c.x + Math.cos(a), c.y + .2, c.z + Math.sin(a), Math.cos(a) * v, rand(3, 13), Math.sin(a) * v, ['#6b6258', '#ffb27a', '#8b8377', '#4d463f'][i % 4], rand(.08, .24), rand(.6, 1.2), 1.5, .5); }
            impact(SEQ.fuerte, c.clone().add(new V3(0, .4, 0)), c.clone().add(new V3(0, 3, 0))); if (ME) { G.hitstop = Math.max(G.hitstop, .16); camPunch(1.3, 1); }
            sfx('boom', c, 1.4); sfx('crash', c, 1.4); sfx('break', c, 1); kick(2);
          });
          if (AG && t > TT.cutIn + 1.1) AG.target = 0;
          if (t >= TT.jSale) once('jSale', () => { sfx('tp', f.pos, .7); sfx('whoosh', f.pos, 1.4); if (S) { ringAt(L(HB.x, CIELO_Y - 1.5, HB.z), '#bfe8ff', 11, .6, 'flat'); } kick(.5); });
          if (t >= TT.despierta) once('despierta', () => sfx('wind', tg.pos, 1));
          if (t >= TT.aire1) once('aire1', () => { sfx('hit', f.pos, 1.2); sfx('block', f.pos, 1); kick(.7); onda(poseChest(tg), 2.6, .35, 0x7fd0ff); });
          if (t >= TT.aire2) once('aire2', () => { sfx('hit', tg.pos, 1.2); kick(.7); });
          if (t >= TT.aire3) once('aire3', () => { sfx('heavy', tg.pos, 1.2); sfx('whoosh', f.pos, 1); kick(.9); onda(poseChest(f), 3, .35, 0xffd0a0); });
          if (t >= TT.choqueP) once('choqueP', () => {
            const p = poseChest(f).lerp(poseChest(tg), .5); onda(p, 13, .75, 0x8fd8ff); if (S) ringAt(p, '#ffffff', 12, .6, 'flat'); flash('rgba(255,255,255,.5)', .3, 160);
            if (S && S.nubes) for (const n of S.nubes) { const v = n.s.position.clone().sub(new V3(p.x - O.x, p.y - O.y, p.z - O.z)), d = v.length(); if (d < 46) n.v = v.normalize().multiplyScalar(46 * (1 - d / 50)); }
            for (let i = 0; i < 46; i++) { const a = rand(0, PI * 2), b = rand(-1, 1), v = rand(5, 16); emit(p.x, p.y, p.z, Math.cos(a) * v, b * v, Math.sin(a) * v, i % 3 ? '#ffffff' : f.ch.color, rand(.06, .15), .5, 0, 1.4); }
            sfx('boom', p, 1.3); sfx('hit', p, 1.4); kick(1.6); if (ME) camPunch(1.2, -1);
          });
          if (t >= TT.impulso) once('impulso', () => { const p = f.pos.clone(); ringAt(p, '#ffffff', 5, .4, 'flat'); ringAt(p.clone().add(new V3(0, .3, 0)), f.ch.color, 3, .3, 'flat'); onda(p, 2.4, .3, 0xffffff); sfx('jump', p, 1.2); sfx('whoosh', p, 1.3); kick(.6); });
          if (t >= TT.palma) once('palma', () => { sfx('grab', f.pos, 1.4); sfx('heavy', f.pos, 1); sfx('wind', f.pos, 1.2); onda(poseChest(tg), 4, .4, 0xffb070); kick(1); if (ME) camPunch(1, 1); });
          if (t >= TT.azotea) once('azotea', () => {
            breakFloor(26, 2); const y = NF * FH + .8, p = L(HB.x, y, HB.z); cracks(HB.x, y, HB.z, 11); puff(HB.x, y, HB.z, 26, { sp: 11, r: 2.6, s: 1.7, vy: .6 });
            ringAt(p.clone().add(new V3(0, .15, 0)), '#ffffff', 12, .5, 'flat'); ringAt(p.clone().add(new V3(0, .3, 0)), '#ffb070', 8, .4, 'flat'); onda(p, 7, .45, 0xffb070);
            impact(SEQ.fuerte, p, p.clone().add(new V3(0, 3, 0))); if (ME) { G.hitstop = Math.max(G.hitstop, .17); camPunch(1.5, 1); }
            sfx('boom', p, 1.5); sfx('crash', p, 1.5); sfx('heavy', p, 1.2); kick(2.2);
          });
          for (const k of [25, 24, 23]) if (t >= TT['b' + k]) once('b' + k, () => { breakFloor(k, 1.8); papers(HB.x, k * FH, HB.z, 8, 4); kick(1); });
          if (t >= TT.choque22) once('surco', () => {
            if (S) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.5).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: S.TEX[S.TEX.push(surcoTex()) - 1], transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); m.position.set(3.5, F22 + .035, HB.z); S.root.add(m); SURCO = m; cracks(3.4, F22, HB.z, 5.5); }
            impact(SEQ.golpe, poseChest(tg), poseChest(tg).add(new V3(0, 2, 0))); if (ME) G.hitstop = Math.max(G.hitstop, .1);
          });
          if (t >= TT.arrastre) once('arrastre', () => { const q = loc(tg.pos); cracks(q.x - .3, F22, q.z, 2.6); puff(q.x - .5, F22, q.z, 8, { sp: 4, r: .8 }); sfx('heavy', tg.pos, .8); kick(.6); });
          // la vuelta: ella cae del cielo del mapa y él baja atrás
          if (t >= TT.cae2) once('cae2', () => { const p = enMapa(tg.pos); animeDustRing(p, 14, 3, '#d8d2c4'); crackDecal(p, 1.7); sfx('land', p, 1.4); sfx('crash', p, .7); kick(.9); });
          if (t >= TT.pisa2) once('pisa2', () => { const p = enMapa(f.pos); animeDustRing(p, 12, 2.6, '#d8d2c4'); ringAt(p.clone().add(new V3(0, .1, 0)), f.ch.color, 3.4, .4, 'flat'); sfx('land', p, 1.2); kick(.5); });
        }
        if (t >= TT.choque22) once('choque22', () => { const q = loc(tg.pos); puff(q.x, F22, q.z, 14, { sp: 4, r: 1 }); papers(q.x, F22, q.z, 10, 2.5); sfx('crash', tg.pos, 1.1); sfx('land', tg.pos, 1); kick(.8); });
        if (t >= TT.techo) once('techo', () => { const q = loc(f.pos); puff(q.x, F22 + FH - .2, q.z, 16, { sp: 4, r: 1.2, vy: -.4 }); papers(q.x, F22 + FH - .4, q.z, 8, 0); sfx('crash', f.pos, 1.3); sfx('heavy', f.pos, 1); kick(1.2); if (ME) camPunch(1, -1); });
        if (t >= TT.aterriza22) once('aterriza22', () => { const q = loc(f.pos); cracks(q.x, F22, q.z, 2.6); puff(q.x, F22, q.z, 12, { sp: 5, r: 1.1 }); if (ME) ringAt(L(q.x, F22 + .05, q.z), '#e8dcc8', 4, .4, 'flat'); sfx('land', f.pos, 1.3); kick(.9); });
        if (t >= TT.esquive) once('esquive', () => sfx('whoosh', f.pos, 1));
        if (t >= TT.agarre) once('agarre', () => sfx('grab', f.pos, 1.1));
        if (t >= TT.codazo) once('codazo', () => { sfx('hit', f.pos, 1.1); kick(.6); });
        if (t >= TT.levanta19) once('levanta19', () => sfx('wind', tg.pos, .4));
        if (t >= TT.golpe15) once('golpe15', () => { sfx('hit', f.pos, 1.3); sfx('heavy', f.pos, .7); kick(1); });
        if (t >= TT.golpe15b) once('golpe15b', () => { sfx('hit', f.pos, 1); sfx('whoosh', f.pos, .7); kick(.5); });
        for (const it of IMPACTOS) if (!it.hecho && t >= it[0]) {
          it.hecho = true;
          if (!ME) continue;
          const pj = poseChest(f), pv = st.released ? chestOf(tg) : poseChest(tg), p = it[2] === 'j' ? pj : it[2] === 'p' ? pj.clone().lerp(pv, .5) : pv, pd = it[2] === 'j' ? pj.clone().multiplyScalar(2).sub(pv) : pv.clone().multiplyScalar(2).sub(pj);
          if (it[1] === 'fuerte') { impact(it[2] === 'j' ? [['negro', 55], ['papel', 70], ['rojo', 65]] : SEQ.fuerte, p, pd); G.hitstop = Math.max(G.hitstop, .16); camPunch(1, Math.random() < .5 ? 1 : -1); }
          else if (it[1] === 'golpe') { impact(it[2] === 'j' ? ((nRec++) % 2 ? SEQ.recibe2 : SEQ.recibe) : SEQ.golpe, p, pd); G.hitstop = Math.max(G.hitstop, .095); }
          else if (it[1] === 'choque') { impact(SEQ.choque, p, pd); G.hitstop = Math.max(G.hitstop, .08); }
          else { impact(SEQ.tinta, p, pd); G.hitstop = Math.max(G.hitstop, .05); }
        }
        if (t >= TT.carga) once('carga', () => { kick(.25); sfx('whoom', f.pos, .9); });
        // GOLPE 1: la estrella; atraviesa 22, 21, 20 y cae en el 19
        if (t >= TT.h1) once('h1', () => {
          if (ME) { impact(SEQ.fuerte, poseChest(tg), poseChest(tg).add(new V3(0, -2, 0))); G.hitstop = Math.max(G.hitstop, .17); kick(1.1); camPunch(1, 1); }
          breakFloor(22, 1.4); cracks(-1.0, F22, HZ, 4.2); papers(-1, F22, HZ, 22, 4);
          sfx('boom', f.pos, 1); sfx('heavy', f.pos, 1);
          if (res[0]) applyHit(f, tg, { dmg: 3, stun: 9, kb: 0, noCounter: true, guardBreak: true, color: f.ch.color, hitstop: .02, noStar: true });
        });
        if (t >= TT.b21) once('b21', () => { breakFloor(21); kick(.6); });
        if (t >= TT.b20) once('b20', () => { breakFloor(20); kick(.6); });
        if (t >= TT.l19) once('l19', () => { cracks(-2.6, F19, HZ, 4.5); puff(-2.6, F19, HZ, 12, { sp: 5, r: 1.2 }); kick(.9); sfx('crash', L(-2.6, F19, HZ), 1.2); impact(SEQ.tinta, L(-2.6, F19 + .3, HZ), L(-2.6, F19 + 2, HZ)); });
        if (t >= TT.salto) once('salto', () => { sfx('jump', f.pos, 1); sfx('whoosh', f.pos, .8); });
        // GOLPE 2: pisotón; atraviesan 19, 18, 17, 16 y caen en el 15
        if (t >= TT.h2) once('h2', () => {
          if (ME) { impact([['rojo', 75], ['papel', 75], ['negro', 50]], poseChest(tg), poseChest(tg).add(new V3(0, -2, 0))); G.hitstop = Math.max(G.hitstop, .18); kick(1.4); camPunch(1.2, -1); ringAt(L(-2.6, F19 + .2, HZ), '#ffffff', 5, .45, 'flat'); }
          breakFloor(19, 1.6); sfx('boom', f.pos, 1.2); sfx('heavy', f.pos, 1);
          if (res[1]) applyHit(f, tg, { dmg: 3, stun: 9, kb: 0, noCounter: true, guardBreak: true, color: f.ch.color, hitstop: .02, noStar: true });
        });
        if (t >= TT.b18) once('b18', () => { breakFloor(18, 1.4); kick(.7); });
        if (t >= TT.b17) once('b17', () => { breakFloor(17, 1.4); kick(.7); });
        if (t >= TT.b16) once('b16', () => { breakFloor(16, 1.4); kick(.7); });
        if (t >= TT.l15) once('l15', () => {
          cracks(-2.6, F15, HZ, 6); puff(-2.6, F15, HZ, 26, { sp: 7, r: 1.5, s: 1.4, life: 1.4 }); papers(-2.6, F15, HZ, 18, 3);
          if (ME) { impact(SEQ.golpe, L(-2.6, F15 + .4, HZ), L(-2.6, F15 + 3, HZ)); G.hitstop = Math.max(G.hitstop, .1); camPunch(1, 1); ringAt(L(-2.6, F15 + .1, HZ), '#e8dcc8', 7, .55, 'flat'); }
          kick(1.3); sfx('crash', f.pos, 1.3); sfx('land', f.pos, 1.2);
        });
        if (t >= TT.agarra2) once('agarra2', () => sfx('grab', f.pos, 1));
        if (t >= TT.gira) once('gira', () => { sfx('swing', f.pos, 1.2); sfx('wind', f.pos, .7); });
        // GOLPE 3: la tira por la ventana
        if (t >= TT.h3) once('h3', () => { sfx('whoosh', f.pos, 1.4); kick(.5); impact(SEQ.fuerte, poseChest(tg), L(PIV.x, F15 + 2, -BZ)); if (ME) G.hitstop = Math.max(G.hitstop, .15); if (res[2]) applyHit(f, tg, { dmg: 3, stun: 9, kb: 0, noCounter: true, guardBreak: true, color: f.ch.color, hitstop: .02, noStar: true }); });
        if (t >= TT.vidrio) once('vidrio', () => {
          if (S) { S.panes[THROW_BAY].visible = false; glassBurst(BAYS[THROW_BAY], F15 + 2.2, -BZ, D ? 30 : 70, new V3(0, .4, -1)); papers(PIV.x, F15, -6.5, 12, 2); }
          kick(.8); flash('rgba(220,245,255,.6)', .6, 300); if (D) impact(SEQ.golpe, L(PIV.x, F15 + 2, -BZ), L(PIV.x, F15 + 2, -BZ - 4));
          sfx('break', L(PIV.x, F15 + 2, -BZ), 1.5); sfx('crash', L(PIV.x, F15 + 2, -BZ), .7);
        });
        if (t >= TT.caida) once('caida', () => sfx('wind', tg.pos, 1));
        if (t >= TT.silencio) once('silencio', () => duck(true));   // silencio antes del auto: el golpe se siente más
        // GOLPE 4: el auto
        if (t >= TT.h4) once('h4', () => {
          duck(false);
          const p = L(CAR.x, CAR.roof, CAR.z);
          if (S) {
            const c = S.car; if (!c.bd) { c.cab.scale.y = .42; c.cab.position.y = .86; c.cab.rotation.z = .06; } for (const g of c.gl) g.visible = false;
            glassBurst(CAR.x, 1.3, CAR.z, 46, new V3(0, 1, 0), .9);
            for (const d of c.doors) addBody(d, new V3(rand(-1, 1), 3.5, d.position.z > 0 ? 3 : -3), new V3(rand(-4, 4), rand(-4, 4), rand(-4, 4)), { life: 9, bounce: .3 });
            c.wheels.forEach((w, i) => { w.rotation.z = (i % 2 ? 1 : -1) * .35; });
            cracks(CAR.x, 0, CAR.z, 9); puff(CAR.x, .3, CAR.z, 30, { sp: 9, r: 2.5, s: 1.6, vy: .5, life: 1.3 });
            for (let i = 0; i < 40; i++) emit(p.x + rand(-1.5, 1.5), p.y, p.z + rand(-1, 1), rand(-6, 6), rand(1, 7), rand(-6, 6), Math.random() < .5 ? '#ffb24a' : '#fff1a8', rand(.05, .11), .7, 2, .3);
          }
          if (ME) { impact(SEQ.final, poseChest(tg), poseChest(tg).add(new V3(0, -2, 0))); G.hitstop = Math.max(G.hitstop, .33); kick(2.2); camPunch(1.6, 1); ringAt(L(CAR.x, .1, CAR.z), '#ffffff', 11, .6, 'flat'); flash('rgba(255,255,255,.9)', .9, 250); }
          sfx('boom', p, 1.5); sfx('crash', p, 1.5); sfx('break', p, 1.3); sfx('hit', p, 1.2);
          if (res[3]) applyHit(f, tg, { dmg: 3, stun: 9, kb: 0, noCounter: true, guardBreak: true, color: f.ch.color, hitstop: .02, noStar: true });
        });
        if (S && !S.car.bd && t > BT[3] && t < BT[3] + .4) { const c = S.car.g, k = Math.min(1, (t - BT[3]) / .4); c.scale.set(1 + .06 * Math.cos(k * 9) * (1 - k), .86 - .1 * Math.cos(k * 8) * (1 - k), 1 + .08 * Math.cos(k * 9) * (1 - k)); }
        if (t >= TT.alarma) once('alarma', () => alarm(true));
        if (S && t >= BT[3] + .05 && t < TT.alarmaOff) { const on = Math.floor(t * 3.2) % 2 === 0; S.car.sig.color.setHex(on ? 0xffa21a : 0x332000); S.car.tail.color.setHex(on ? 0xff2a2a : 0x3a0808); S.alarm.intensity = on ? 2.2 : 0; if (alarmOsc) alarmOsc.o.frequency.value = on ? 760 : 560; }
        if (S && t > BT[3] + .55 && t < BT[3] + 1.45 && Math.random() < .35) glassBurst(CAR.x + rand(-1, 1), 4 + rand(0, 3), CAR.z + rand(-1, 1), 1, new V3(0, -.2, 0), .5);
        if (t >= TT.ojos) once('ojos', () => { f.choreEyes = true; sfx('wind', f.pos, .6); flash('rgba(63,169,255,.22)', .22, 500); });
        if (t >= TT.alarmaOff) once('alarmaOff', () => alarm(false));
        if (t >= TT.pv) once('pv', () => { if (pVic) pVic.target = 1; sfx('tp', L(CAR.x, 1, CAR.z), 1); });
        if (pVic && t >= TT.pvOff) pVic.target = 0;
        if (t >= TT.pj) once('pj', () => { if (pJavi) pJavi.target = 1; sfx('tp', f.pos, 1); f.choreEyes = false; });
        if (pJavi && t >= TT.pjOff) pJavi.target = 0;
        if (t >= TT.back) once('back', () => { flash('rgba(176,77,255,.95)'); lbars(false); sfx('tp', M, 1.3); ringAt(pIn.g.position.clone().add(new V3(0, 1.8, 0)), '#b04dff', 3.4, .6, 'face', Y0); dropSet(); });
        if (D && t >= TT.final - .045 && res.filter(Boolean).length === 4) once('remate', () => { const p = poseChest(tg); impact(SEQ.remate, p, p.clone().add(new V3(0, 3, 0))); if (ME) { G.hitstop = Math.max(G.hitstop, .27); kick(1.2); } sfx('an_shing', f.pos, 1.2); });
        if (t >= TT.final) once('final', () => {
          const n = res.filter(Boolean).length, tgo = tg, dir = F0.clone().negate();
          tg.cineHide = false; choreRelease(st);
          if (n === 4) { applyHit(f, tgo, { dmg: 9999, kb: D ? 2 : 9, up: D ? 1.2 : 5, ragdoll: 2.2, dir, noCounter: true, guardBreak: true, color: '#ffd23a', hitstop: .2, shake: 1, noStar: true }); if (ME) { if (!D) { IMPACT.cd = 0; impactFrame('#ffd23a', .14); } popText(chestOf(tgo).add(new V3(0, 1, 0)), 'K.O.', '#ffd23a', 32); } }
          else applyHit(f, tgo, { dmg: Math.max(1, Math.min(26 + n * 6, (tgo.hp || 100) - 1)), kb: D ? 3 : 8, up: D ? 2 : 4, ragdoll: 1.6, dir, noCounter: true, guardBreak: true, color: f.ch.color, hitstop: .12, shake: .6, noStar: true });
        });
      };

      startAction(f, {
        name: 'chore', dur: DURX + .05, noControl: true, armor: true,
        onNet: m => { if (m && m.q != null && m.q >= 0 && m.q < 4) decide(m.q | 0, !!m.ok); },
        tick: (a, t, dt) => {
          st.t = t;
          if (!f.alive) { st.done = true; a.t = a.dur; return; }
          place(t, dt);
          f.choreTime = t; syncChorePose(f, dt, st);
          if (!st.released && tg.alive) { tg.choreTime = t; tg.stun = Math.max(tg.stun, .5); syncChorePose(tg, dt, st, true); }
          actuar(t); story(t); qteTick(t); mapaTick(dt); caidaTick(t, dt); rastroTick(t);
          const tt = performance.now() / 1000; pIn.tick(dt, tt); if (p22) p22.tick(dt, tt); if (pVic) pVic.tick(dt, tt); if (pJavi) pJavi.tick(dt, tt);
          if (S && S.luces) { S.luces[0].intensity = clamp(1.32 - HEMI.intensity, .3, .85) + (WX.night || 0) * .55; S.luces[1].intensity = clamp(1.6 - sun.intensity, .3, 1.4) + (WX.night || 0) * .5; }   // de día el sol del mapa se suma: se descuenta para que el edificio no salga quemado
          if (S) { physTick(dt); if (D) bdTick(t); for (const l of S.lamps) l.visible = Math.floor(tt * 1.2) % 2 === 0; }
          // los que no participan no ven el edificio: los dos entran al portal y salen al final
          const out = t >= TT.cutIn - .03 && t < TT.back;
          f.cineHide = (out && !ME) || (t >= TT.jHide0 && t < TT.jHide1);
          if (!st.released) tg.cineHide = (out && !ME) || (ME && t >= TT.vHide && t < TT.back) || (!D && t >= TT.back && t < TT.final);
          a.eyes = !!f.choreEyes;
          if (t >= DURX) st.done = true;
        },
        onEnd: () => { if (!st.released) { tg.cineHide = false; choreRelease(st); } cleanup(); choreEnd(st); },
      });
    },
  };
});
