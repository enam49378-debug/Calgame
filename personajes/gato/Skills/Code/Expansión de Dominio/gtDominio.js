/* Despertar 4: Expansión de Dominio · Estudio del Animador · personaje: gato · movimiento: gtDominio
   Junta las manos en un sello, alza el Guante del Baneo y una cúpula negra se cierra alrededor de todos los cercanos.
   Por dentro ya no se ve la ciudad: es el estudio de un animador (hoja cuadriculada, línea de tiempo, fotogramas
   flotando). Ataques que siempre buscan a un rival: el cabezal de la línea de tiempo barre la cúpula y congela al que
   toca, un cursor gigante lo cliquea y lo arrastra, y un lápiz traza líneas que explotan. Nadie sale ni entra.
   Pasado un rato la cúpula se agrieta y estalla en cristales. Los que están afuera ven la cúpula desde la ciudad,
   del mismo tamaño que el mundo de adentro. Tiempos de la animación a4_dominio: T_SELLO, T_ALZA, T_CIERRA, DUR. */
const GTD = { R: 17, T_SELLO: .3, T_ALZA: .95, T_IRIS: 1.28, T_CIERRA: 1.6, DUR: 2.2, DENTRO: 7.2, GRIETA: .75 };
let _gtdTx = null;
function gtdTexturas() {
  if (_gtdTx) return _gtdTx;
  const lienzo = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const monito = (g, x, y, s, col, pose = 0) => {   // muñeco de palitos (la animación de prueba de todo animador)
    g.strokeStyle = col; g.lineWidth = Math.max(2, s * .09); g.lineCap = 'round';
    g.beginPath(); g.arc(x, y - s * .75, s * .16, 0, Math.PI * 2); g.stroke();
    const a = pose * .6;
    g.beginPath(); g.moveTo(x, y - s * .58); g.lineTo(x, y - s * .15);
    g.moveTo(x, y - s * .5); g.lineTo(x - s * .3, y - s * (.3 + a * .4)); g.moveTo(x, y - s * .5); g.lineTo(x + s * .3, y - s * (.45 - a * .3));
    g.moveTo(x, y - s * .15); g.lineTo(x - s * .22, y + s * .15 * (1 - a * .3)); g.moveTo(x, y - s * .15); g.lineTo(x + s * .25, y + s * .15); g.stroke();
  };
  // piso: hoja de animación cuadriculada con margen rojo, cruz de registro y bocetos a lápiz
  // píxeles duros: nada de suavizado, como una textura de Minecraft
  const pix = (w, h, fn) => { const t = lienzo(w, h, fn); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; };
  // rostro de Steve de 8x8 (se dibuja en el cielo y en los fotogramas)
  const steve = (g, x, y, k) => {
    const M = ['00000000', '11111111', '11111111', '12211221', '12341432', '11555511', '11566511', '11111111'];
    const C = { 1: '#4a2e1a', 2: '#ffffff', 3: '#5b4aa8', 4: '#e0a878', 5: '#b8805a', 6: '#8a4a3a' };
    M.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '0') { g.fillStyle = C[c]; g.fillRect(x + i * k, y + j * k, k, k); } }));
  };
  // piso: baldosas de piedra y pasto de 16x16 con ejes de Blockbench, tal como se ve el visor 3D
  const piso = pix(256, 256, (g, w, h) => {
    const B = 16;
    for (let by = 0; by < h / B; by++) for (let bx = 0; bx < w / B; bx++) {
      const base = (bx + by) % 2 ? ['#7a7f87', '#8a9098', '#6a6f77'] : ['#5f9a4a', '#6fb057', '#4f8a3b'];
      for (let y = 0; y < B; y += 2) for (let x = 0; x < B; x += 2) { g.fillStyle = base[(x * 7 + y * 13 + bx * 5 + by * 3) % 3]; g.fillRect(bx * B + x, by * B + y, 2, 2); }
      g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(bx * B, by * B, B, 1); g.fillRect(bx * B, by * B, 1, B);
    }
    g.fillStyle = '#e03c3c'; g.fillRect(0, h / 2 - 2, w, 4); g.fillStyle = '#3c6be0'; g.fillRect(w / 2 - 2, 0, 4, h);
  });
  // cielo: degradado por bandas (sin suavizar), nubes de bloques, tira de película con Steve y línea de tiempo
  const dentro = pix(512, 256, (g, w, h) => {
    const H2 = h / 2, cz = [14, 16, 48], cm = [70, 52, 150], ch = [255, 132, 88];   // cénit, medio y horizonte
    for (let y = 0; y < h; y += 2) {
      const k = Math.min(1, y / H2), c = k < .62 ? cz.map((v, i) => v + (cm[i] - v) * (k / .62)) : cm.map((v, i) => v + (ch[i] - v) * ((k - .62) / .38));
      for (let x = 0; x < w; x += 2) { const d = ((x + y) >> 1) % 2 ? 5 : -5, o = y > H2 ? .35 : 1; g.fillStyle = `rgb(${(c[0] + d) * o | 0},${(c[1] + d) * o | 0},${(c[2] + d) * o | 0})`; g.fillRect(x, y, 2, 2); }
    }
    for (let i = 0; i < 110; i++) { const y = (i * 41) % (H2 * .55); g.fillStyle = i % 4 ? 'rgba(255,255,255,' + (1 - y / (H2 * .55)) + ')' : '#ffd54f'; g.fillRect((i * 97) % w, y, i % 7 ? 1 : 2, i % 7 ? 1 : 2); }
    const sol = (x, y, s, c1, c2) => { g.fillStyle = c2; g.fillRect(x - s, y - s, s * 2, s * 2); g.fillStyle = c1; g.fillRect(x - s * .6, y - s * .6, s * 1.2, s * 1.2); };
    sol(w * .22, H2 * .86, 16, '#fff6c0', 'rgba(255,214,90,.55)'); sol(w * .72, H2 * .3, 10, '#e8ecf4', 'rgba(200,210,255,.25)');
    g.fillStyle = '#b8c0d4'; g.fillRect(w * .72 - 3, H2 * .3 - 2, 3, 3); g.fillRect(w * .72 + 2, H2 * .3 + 2, 2, 2);
    g.fillStyle = 'rgba(255,255,255,.75)';   // nubes de bloques
    for (let i = 0; i < 12; i++) { const x = (i * 83) % w, y = H2 * (.5 + (i % 4) * .08); g.fillRect(x, y, 30, 5); g.fillRect(x + 6, y - 4, 18, 4); }
    const y0 = H2 * .64, y1 = H2 * .76;   // tira de película fina sobre el horizonte
    g.fillStyle = '#05060c'; g.fillRect(0, y0, w, y1 - y0);
    g.fillStyle = '#e8e4d8'; for (let x = 3; x < w; x += 8) { g.fillRect(x, y0 + 1, 4, 2); g.fillRect(x, y1 - 3, 4, 2); }
    for (let i = 0; i < 24; i++) { const x = i * w / 24 + 2, fw = w / 24 - 4; g.fillStyle = ['#6fb0ff', '#9ad06a', '#ffcf70', '#c89aff'][i % 4]; g.fillRect(x, y0 + 4, fw, y1 - y0 - 8); steve(g, x + fw / 2 - 4, y0 + 4, 1); }
    g.fillStyle = '#3a2a5a'; for (let x = 0; x < w; x += 4) g.fillRect(x, H2 - 2 - ((x * 7) % 5), 4, 6);   // sierra lejana
  });
  // bloque de pasto (lado) para el anillo de bloques
  const bloque = pix(16, 16, (g) => {
    const tierra = ['#7a5534', '#8b6440', '#5f4128', '#966c45'], pasto = ['#5fa043', '#6fb34f', '#4e8a36'];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const r = (x * 7 + y * 13 + x * y) % 4; g.fillStyle = y < 3 || (y < 5 && (x * 5 + y) % 3 === 0) ? pasto[r % 3] : tierra[r]; g.fillRect(x, y, 1, 1); }
  });
  // afuera: cúpula negra con red verde y ecuador dorado
  const fuera = lienzo(1024, 512, (g, w, h) => {
    g.fillStyle = '#05070d'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(61,220,132,.55)'; g.lineWidth = 2;
    for (let x = 0; x <= w; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.fillStyle = 'rgba(143,255,192,.85)'; for (let i = 0; i < 90; i++) g.fillRect((i * 97) % w, (i * 53) % (h / 2), 4, 4);
    g.fillStyle = '#ffd54f'; g.fillRect(0, h / 2 - 6, w, 12);
    g.font = '900 30px monospace'; g.fillStyle = 'rgba(255,213,79,.8)'; for (let x = 20; x < w; x += 256) g.fillText('◆ REC ◆', x, h / 2 - 16);
  });
  // grietas blancas (se encienden antes de romperse)
  const grietas = lienzo(2048, 1024, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.lineCap = 'round';
    let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const rama = (x, y, an, len, gros) => {
      if (len < 12 || gros < .6) return;
      const x2 = x + Math.cos(an) * len, y2 = y + Math.sin(an) * len;
      g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = gros; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
      rama(x2, y2, an + (rnd() - .5) * .9, len * (.7 + rnd() * .2), gros * .82);
      if (rnd() < .45) rama(x2, y2, an + (rnd() < .5 ? 1 : -1) * (.6 + rnd() * .6), len * .55, gros * .6);
    };
    for (let i = 0; i < 26; i++) { const x = rnd() * w, y = h * (.05 + rnd() * .5); for (let k = 0; k < 5; k++) rama(x, y, k / 5 * Math.PI * 2 + rnd(), 60 + rnd() * 70, 7); }
  });
  // cara de cubo con rostro de Steve (cubo de fotograma clave que flota adentro)
  const cuadro = pix(16, 16, (g) => { steve(g, 4, 4, 1); g.fillStyle = '#ffd54f'; g.fillRect(0, 0, 16, 1); g.fillRect(0, 15, 16, 1); g.fillRect(0, 0, 1, 16); g.fillRect(15, 0, 1, 16); });
  // tira de la línea de tiempo que rodea la pared
  const tira = lienzo(2048, 64, (g, w, h) => {
    g.fillStyle = 'rgba(8,10,20,.85)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, h); g.lineTo(x, h - (x % 128 ? 14 : 34)); g.stroke(); }
    g.fillStyle = '#ffd54f'; for (let x = 64; x < w; x += 256) { g.save(); g.translate(x, h / 2 - 4); g.rotate(Math.PI / 4); g.fillRect(-10, -10, 20, 20); g.restore(); }
  });
  tira.wrapS = THREE.RepeatWrapping; tira.repeat.set(3, 1);
  piso.wrapS = piso.wrapT = THREE.RepeatWrapping; piso.repeat.set(2, 2);
  dentro.wrapS = THREE.RepeatWrapping;
  return (_gtdTx = { piso, dentro, fuera, grietas, cuadro, tira, bloque });
}
const _gtdEsfera = new THREE.SphereGeometry(1, 72, 36); _gtdEsfera.userData.shared = true;
const _gtdDisco = new THREE.CircleGeometry(1, 72); _gtdDisco.userData.shared = true;
const _gtdCaja = new THREE.BoxGeometry(1, 1, 1); _gtdCaja.userData.shared = true;
const _gtdCursor = (() => {
  const s = new THREE.Shape(); [[0, 0], [0, 1.6], [.42, 1.22], [.7, 1.85], [.92, 1.75], [.64, 1.13], [1.15, 1.13]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: .16, bevelEnabled: false }); g.translate(0, 0, -.08); g.userData.shared = true; return g;
})();

// pantalla: títulos y transiciones (solo en la pantalla de quien lo vive)
function gtdCss() {
  if (document.getElementById('gtd-css')) return;
  const st = document.createElement('style'); st.id = 'gtd-css';
  st.textContent = `
.gtd-tit{position:fixed;left:0;right:0;top:28%;z-index:60;pointer-events:none;text-align:center;font-family:var(--body,system-ui);color:#fff;animation:gtdTit 1.6s cubic-bezier(.2,.8,.2,1) both}
.gtd-tit small{display:inline-block;padding:4px 18px;background:#3ddc84;color:#06140c;font:900 14px var(--body,system-ui);letter-spacing:.5em;transform:skewX(-12deg);box-shadow:3px 3px 0 #000}
.gtd-tit b{display:block;margin-top:10px;font:900 italic clamp(38px,7vw,92px)/1 var(--display,var(--body,system-ui));letter-spacing:.04em;text-shadow:4px 4px 0 #0b3d22,8px 8px 0 #000,0 0 34px #3ddc84}
.gtd-tit em{position:absolute;left:0;right:0;top:50%;z-index:-1;transform:translateY(-50%);font:900 normal clamp(70px,14vw,190px)/1 serif;letter-spacing:.18em;color:rgba(61,220,132,.13);-webkit-text-stroke:2px rgba(143,255,192,.45);animation:gtdKanji 1.6s ease-out both}
@keyframes gtdKanji{from{transform:translateY(-50%) scale(1.5);opacity:0;filter:blur(8px)}30%{opacity:1;filter:none}to{transform:translateY(-50%) scale(1.04)}}
.gtd-tit i{display:block;width:min(560px,70vw);height:6px;margin:12px auto 0;background:linear-gradient(90deg,transparent,#ffd54f,transparent);font-style:normal;animation:gtdRaya .9s .2s both}
@keyframes gtdTit{0%{opacity:0;transform:translateX(-60px) skewX(-8deg)}14%{opacity:1;transform:none}82%{opacity:1;transform:translateX(10px)}100%{opacity:0;transform:translateX(70px);filter:blur(6px)}}
@keyframes gtdRaya{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.gtd-iris{position:fixed;left:50%;top:50%;z-index:59;pointer-events:none;transform:translate(-50%,-50%) rotate(45deg);box-shadow:0 0 0 220vmax #000,inset 0 0 0 6px #3ddc84,inset 0 0 0 12px #0b3d22;animation:gtdCierra .36s steps(9) both}
.gtd-iris.abre{animation:gtdAbre .7s steps(12) both}
@keyframes gtdCierra{from{width:260vmax;height:260vmax}to{width:0;height:0}}
@keyframes gtdAbre{from{width:0;height:0}70%{opacity:1}to{width:260vmax;height:260vmax;opacity:0}}
.gtd-marco{position:fixed;inset:0;z-index:30;pointer-events:none;animation:gtdIn .5s both;box-shadow:inset 0 0 120px rgba(10,15,40,.7)}
.gtd-marco::before,.gtd-marco::after{content:"";position:absolute;top:0;bottom:0;width:24px;background:#000 repeating-linear-gradient(transparent 0 12px,#e8e4d8 12px 24px,transparent 24px 36px) center/10px 36px repeat-y;opacity:.8}
.gtd-marco::before{left:0}.gtd-marco::after{right:0}
.gtd-marco span{position:absolute;left:50%;top:14px;transform:translateX(-50%);padding:3px 12px;background:rgba(0,0,0,.6);font:800 13px monospace;color:#ff5a5a;letter-spacing:.12em}
.gtd-marco span::before{content:"● ";animation:gtdRec 1s steps(2) infinite}
@keyframes gtdRec{50%{opacity:0}}@keyframes gtdIn{from{opacity:0}}
.gtd-flash{position:fixed;inset:0;z-index:61;pointer-events:none;background:#fff;animation:gtdFlash .7s ease-out both}
@keyframes gtdFlash{from{opacity:.95}to{opacity:0}}`;
  document.head.appendChild(st);
}
function gtdPantalla(cls, html, ms) {
  gtdCss(); const d = document.createElement('div'); d.className = cls; if (html) d.innerHTML = html; document.body.appendChild(d);
  if (ms) setTimeout(() => d.remove(), ms); return d;
}

CF.mover('gtDominio', function (f, o) {
  if (window.CF_BETA && !CF_BETA.on && MOVES.gtYggdrasil) return MOVES.gtYggdrasil(f, o);   // novedad de la vista privada
  const col = o.color || GT_COL, R = o.radio || GTD.R, DENTRO = o.dura || GTD.DENTRO;
  const { T_SELLO, T_ALZA, T_IRIS, T_CIERRA, DUR, GRIETA } = GTD;
  gtSacar(f);
  const local = !!f.isPlayer, yo = () => G.player;
  const C = new V3(f.pos.x, groundAt(f.pos.x, f.pos.z, f.pos.y + 1), f.pos.z);
  const TX = gtdTexturas();
  const dentroDe = q => q && q.alive && Math.hypot(q.pos.x - C.x, q.pos.z - C.z) < R - .4;
  const cercaMio = (r) => { const me = yo(); return !!(me && Math.hypot(me.pos.x - C.x, me.pos.z - C.z) < r); };

  // ---------- la cúpula (afuera negra con red, adentro el estudio) ----------
  const dom = new THREE.Group(); dom.position.copy(C);
  // afuera: obsidiana en bloques que se arma de abajo hacia arriba, borde que brilla y un escaneo verde que sube
  const mFuera = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uProg: { value: 0 }, uCol: { value: new THREE.Color(col) }, uOro: { value: new THREE.Color(GT_ORO) } },
    vertexShader: 'varying vec2 vUv; varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uT, uProg; uniform vec3 uCol, uOro; varying vec2 vUv; varying vec3 vP; varying vec3 vN; varying vec3 vV;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        vec2 g = vec2(vUv.x * 96., vUv.y * 48.), c = floor(g), f = fract(g); float r = h(c), rp = h(c * 8. + floor(f * 8.));
        float lv = clamp(vP.y, 0., 1.), umbral = uProg * 1.2 - r * .12;
        if (lv > umbral) discard;
        float borde = smoothstep(.09, 0., umbral - lv);
        vec3 col = mix(vec3(.018, .010, .04), vec3(.075, .04, .13), rp * .7 + r * .3);
        if (rp > .93) col = vec3(.28, .12, .46);                                   // motas moradas de obsidiana
        float junta = step(.93, max(f.x, f.y)); col *= 1. - junta * .55;
        col += uCol * step(.962, r) * (.45 + .55 * sin(uT * 3. + r * 40.)) * (1. - junta);   // bloques que laten
        col += uCol * exp(-abs(lv - fract(uT * .32)) * 26.) * .55;                // escaneo que sube
        if (vP.y < .045) col = mix(uOro * .55, uOro, rp);                          // zócalo dorado
        float fr = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.6); col += uCol * fr * .9;
        col += (uCol * 1.6 + .4) * borde;
        gl_FragColor = vec4(col, 1.);
      }`,
    side: THREE.FrontSide, fog: false, toneMapped: false,
  });
  const mDentro = new THREE.MeshBasicMaterial({ map: TX.dentro, side: THREE.BackSide, fog: false });
  const mGrieta = new THREE.MeshBasicMaterial({ map: TX.grietas, side: THREE.DoubleSide, fog: false, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  const mBorde = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, fog: false, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  const casco = new THREE.Group(); dom.add(casco);
  const sFuera = new THREE.Mesh(_gtdEsfera, mFuera), sDentro = new THREE.Mesh(_gtdEsfera, mDentro), sGrieta = new THREE.Mesh(_gtdEsfera, mGrieta), sBorde = new THREE.Mesh(_gtdEsfera, mBorde);
  sGrieta.scale.setScalar(1.004); sBorde.scale.setScalar(1.015);
  casco.add(sFuera, sDentro, sGrieta, sBorde);
  // el mundo de adentro (solo se ve desde dentro: la cúpula lo tapa)
  const mundo = new THREE.Group(); mundo.visible = false; dom.add(mundo);
  const mPiso = new THREE.MeshBasicMaterial({ map: TX.piso, fog: false });
  const piso = new THREE.Mesh(_gtdDisco, mPiso); piso.rotation.x = -Math.PI / 2; piso.position.y = .045; piso.scale.setScalar(R - .05); mundo.add(piso);
  const mTira = new THREE.MeshBasicMaterial({ map: TX.tira, side: THREE.BackSide, fog: false, transparent: true, toneMapped: false });
  const tira = new THREE.Mesh(new THREE.CylinderGeometry(R * .93, R * .93, 1.1, 96, 1, true), mTira); tira.position.y = 5.2; mundo.add(tira);
  const mCuadro = new THREE.MeshLambertMaterial({ map: TX.cuadro, emissive: '#ffffff', emissiveMap: TX.cuadro, emissiveIntensity: .55, fog: false });
  const geoCuadro = new THREE.BoxGeometry(2.4, 2.4, 2.4), cuadros = [];
  for (let i = 0; i < 9; i++) { const q = new THREE.Mesh(geoCuadro, mCuadro); q.userData.a = i / 9 * TAU; q.userData.r = R * (.55 + (i % 3) * .1); q.userData.y = 4 + (i % 4) * 1.6; q.add(new THREE.LineSegments(new THREE.EdgesGeometry(geoCuadro), new THREE.LineBasicMaterial({ color: '#ffd54f', fog: false }))); mundo.add(q); cuadros.push(q); }
  // muñecos de bloques (cuerpo de Minecraft: cabeza, torso, 2 brazos, 2 piernas) que bailan un ciclo, con su copia fantasma (papel cebolla)
  const lam = (c, e = .45) => new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: e, fog: false });
  const matM = { piel: lam('#e0a878'), pelo: lam('#4a2e1a'), ropa: lam('#2fb0b0'), pant: lam('#3a4fb0'), ojo: lam('#ffffff', .9) };
  const matFan = new THREE.MeshBasicMaterial({ color: '#ff5a5a', transparent: true, opacity: .28, fog: false, depthWrite: false });
  const muñecos = [];
  const hacerMuñeco = (fantasma) => {
    const g = new THREE.Group(), pieza = (w, h, d, m, x, y, z, piv) => { const p = new THREE.Group(); p.position.set(x, y, z); const me = new THREE.Mesh(_gtdCaja, fantasma ? matFan : m); me.scale.set(w, h, d); me.position.y = piv ? -h / 2 : 0; p.add(me); g.add(p); return p; };
    const torso = pieza(.8, 1.2, .4, matM.ropa, 0, 1.8, 0), cabeza = pieza(.8, .8, .8, matM.piel, 0, 2.8, 0);
    const pelo = new THREE.Mesh(_gtdCaja, fantasma ? matFan : matM.pelo); pelo.scale.set(.86, .3, .86); pelo.position.set(0, .3, 0); cabeza.add(pelo);
    const ojoI = new THREE.Mesh(_gtdCaja, fantasma ? matFan : matM.ojo), ojoD = ojoI.clone(); ojoI.scale.set(.18, .12, .05); ojoI.position.set(-.2, .05, .41); ojoD.scale.copy(ojoI.scale); ojoD.position.set(.2, .05, .41); cabeza.add(ojoI, ojoD);
    const bi = pieza(.4, 1.2, .4, matM.piel, -.6, 2.4, 0, true), bd = pieza(.4, 1.2, .4, matM.piel, .6, 2.4, 0, true), pi = pieza(.4, 1.2, .4, matM.pant, -.2, 1.2, 0, true), pd = pieza(.4, 1.2, .4, matM.pant, .2, 1.2, 0, true);
    g.userData = { bi, bd, pi, pd, cabeza, torso };
    return g;
  };
  for (let i = 0; i < 8; i++) {
    const m = hacerMuñeco(false), f2 = hacerMuñeco(true), grp = new THREE.Group(); grp.add(m, f2);
    const an = i / 8 * TAU + .2, r = R * .78; grp.position.set(Math.cos(an) * r, 0, Math.sin(an) * r); grp.rotation.y = -an - Math.PI / 2; grp.scale.setScalar(2.2);
    grp.userData = { m, f2, fase: i * .8 }; mundo.add(grp); muñecos.push(grp);
  }
  // anillo de bloques de pasto contra la pared (como el borde de un mundo de Minecraft) y nubes de cubos
  const mBloque = new THREE.MeshLambertMaterial({ map: TX.bloque, emissive: '#ffffff', emissiveMap: TX.bloque, emissiveIntensity: .5, fog: false });
  const celdas = [];
  [[R - 1.3, 1, 3], [R - 2.4, 0, 2]].forEach(([rr, hmin, hvar]) => {
    const n = Math.floor(TAU * rr);
    for (let i = 0; i < n; i++) { const an = i / n * TAU, k = Math.abs(Math.sin(i * 12.9898 + rr * 78.2) * 43758.5) % 1, alto = hmin + Math.floor(k * (hvar + 1)); for (let j = 0; j < alto; j++) celdas.push([an, rr, j]); }
  });
  const bloques = new THREE.InstancedMesh(_gtdCaja, mBloque, Math.max(1, celdas.length));
  { const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s1 = new V3(1, 1, 1), p = new V3();
    celdas.forEach(([an, rr, j], i) => { q.setFromEuler(e.set(0, -an, 0)); p.set(Math.cos(an) * rr, .5 + j, Math.sin(an) * rr); bloques.setMatrixAt(i, m4.compose(p, q, s1)); }); }
  mundo.add(bloques);
  const mNube = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: .6, transparent: true, opacity: .82, fog: false, depthWrite: false });
  const nubes = new THREE.Group(); nubes.position.y = 10.5; mundo.add(nubes);
  for (let i = 0; i < 7; i++) { const an = i / 7 * TAU, r = 5 + (i % 3) * 2; for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(_gtdCaja, mNube); b.scale.set(3 - k * .7, .7, 2 - k * .4); b.position.set(Math.cos(an) * r + k * .9, (i % 2) * .8 + (k === 1 ? .5 : 0), Math.sin(an) * r + k * .4); nubes.add(b); } }
  const posar = (g, t) => {   // un ciclo de baile: brazos arriba y abajo, piernas alternas, cabeza que asiente
    const u = g.userData, s = Math.sin(t * 3), c = Math.cos(t * 3);
    u.bi.rotation.x = s * 1.1; u.bd.rotation.x = -s * 1.1; u.bi.rotation.z = .2 + Math.max(0, c) * .9; u.bd.rotation.z = -.2 - Math.max(0, -c) * .9;
    u.pi.rotation.x = -s * .7; u.pd.rotation.x = s * .7; u.cabeza.rotation.x = c * .15; g.position.y = Math.abs(s) * .06;
  };
  // gizmo de ejes de Blockbench en el centro: rojo X, verde Y, azul Z con puntas de cubo
  const gizmo = new THREE.Group(); gizmo.position.y = .2; mundo.add(gizmo);
  [['#ff4040', [1, 0, 0]], ['#40e060', [0, 1, 0]], ['#4080ff', [0, 0, 1]]].forEach(([c, d]) => {
    const mt = new THREE.MeshBasicMaterial({ color: c, fog: false, toneMapped: false });
    const eje = new THREE.Mesh(_gtdCaja, mt), tip = new THREE.Mesh(_gtdCaja, mt);
    eje.scale.set(d[0] ? 3 : .18, d[1] ? 3 : .18, d[2] ? 3 : .18); eje.position.set(d[0] * 1.5, d[1] * 1.5, d[2] * 1.5);
    tip.scale.setScalar(.55); tip.position.set(d[0] * 3.1, d[1] * 3.1, d[2] * 3.1); gizmo.add(eje, tip);
  });
  // cabezal de la línea de tiempo: barre la cúpula como un radar
  const mCab = new THREE.MeshBasicMaterial({ color: '#ff3b3b', transparent: true, opacity: .32, side: THREE.DoubleSide, fog: false, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  const mCabL = new THREE.MeshBasicMaterial({ color: '#ff5a5a', fog: false, toneMapped: false });
  const cabezal = new THREE.Group(); mundo.add(cabezal);
  const hoja = new THREE.Mesh(new THREE.PlaneGeometry(R - .6, 7), mCab); hoja.position.set((R - .6) / 2, 3.5, 0); cabezal.add(hoja);
  const barra = new THREE.Mesh(_gtdCaja, mCabL); barra.scale.set(.18, 8.5, .18); barra.position.set(R - .9, 4.25, 0); cabezal.add(barra);
  const linea = new THREE.Mesh(_gtdCaja, mCabL); linea.scale.set(R - .6, .05, .14); linea.position.set((R - .6) / 2, .08, 0); cabezal.add(linea);
  const punta = new THREE.Mesh(new THREE.ConeGeometry(.55, .9, 4), mCabL); punta.rotation.z = Math.PI; punta.position.set(R - .9, 8.9, 0); cabezal.add(punta);
  scene.add(dom); casco.scale.setScalar(.01); casco.visible = false;

  // ---------- ataques de adentro ----------
  const golpes = [];
  const victimas = () => enemiesOf(f).filter(g => dentroDe(g) && !g.isBoss);
  const elegir = () => { const v = victimas(); return v.length ? v[(Math.random() * v.length) | 0] : null; };
  const pegar = (g, h) => { if (!f.remote && g && g.alive) return gtHitMarca(f, g, Object.assign({ color: col, noRC: true }, h), 1, o.remate || 24); return false; };
  const enDomCoord = (x, z) => { const dx = x - C.x, dz = z - C.z, d = Math.hypot(dx, dz), m = R - 1.6; return d > m ? new V3(C.x + dx / d * m, C.y, C.z + dz / d * m) : new V3(x, C.y, z); };

  // cursor gigante: baja, hace clic y arrastra al rival hacia el centro
  const cursor = () => {
    const g = elegir(); if (!g) return;
    const grp = new THREE.Group(), mB = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, side: THREE.DoubleSide }), mN = new THREE.MeshBasicMaterial({ color: '#0b0b10', fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 6, polygonOffsetUnits: 6 });
    const a = new THREE.Mesh(_gtdCursor, mB), b = new THREE.Mesh(_gtdCursor, mN); b.scale.set(1.16, 1.12, .7); b.position.set(-.08, -.11, 0); a.renderOrder = 2; grp.add(b, a);
    grp.rotation.set(0, Math.atan2(C.x - g.pos.x, C.z - g.pos.z) + Math.PI, -.42);
    const destino = new V3(C.x, C.y, C.z).lerp(g.pos, .2);
    let t = 0, last = G.time, pegado = false;
    golpes.push(grp);
    addFx(grp, 1.6, () => {
      const dt = Math.min(.05, G.time - last); last = G.time; t += dt;
      const p = g.pos;
      if (t < .45) { const k = 1 - Math.pow(1 - t / .45, 3); grp.position.set(p.x, p.y + 2.4 + (1 - k) * 9, p.z); grp.scale.setScalar(2.4 * Math.max(.05, k)); }
      else if (t < .6) { grp.position.set(p.x, p.y + 2.4, p.z); grp.scale.setScalar(2.4 * (1 - Math.sin((t - .45) / .15 * Math.PI) * .18)); }
      else if (t < 1.2) {
        if (!pegado) {
          pegado = true; const c = chestOf(g);
          ringAt(new V3(p.x, p.y + .1, p.z), '#ffffff', 2.6, .35); ringAt(new V3(p.x, p.y + .1, p.z), col, 1.6, .3);
          try { sfx('select', p, 1); sfx('an_hit_mid', p, .8); popText(c, 'CLIC', '#ffffff', 22); } catch (e) { }
          pegar(g, { dmg: o.dmgCursor || 5, stun: .9, kb: 0, up: 0, hitstop: .06, shake: .25, guardBreak: true, dir: new V3(C.x - p.x, 0, C.z - p.z).normalize() });
        }
        const k = (t - .6) / .6, sm = k * k * (3 - 2 * k);
        if (!g.remote && g.alive && g.stun > 0) { const q = g.pos.clone().lerp(new V3(destino.x, g.pos.y, destino.z), Math.min(1, dt * 5)); gtSujetar(g, q, null); g.onGround = true; }
        grp.position.set(g.pos.x, g.pos.y + 2.4, g.pos.z); grp.rotation.z = -.42 - Math.sin(sm * Math.PI) * .2;
      } else { const k = (t - 1.2) / .4; grp.scale.setScalar(2.4 * Math.max(.01, 1 - k)); grp.position.y += dt * 6; }
    }, () => { mB.dispose(); mN.dispose(); });
    try { sfx('whoosh', g.pos, .6); } catch (e) { }
  };

  // lápiz: traza una línea que cruza al rival; la línea parpadea y explota (se puede esquivar)
  const lapiz = () => {
    const g = elegir(); if (!g) return;
    const an = rand(0, TAU), L = Math.min(R * .75, 10), dir = new V3(Math.cos(an), 0, Math.sin(an));
    const A = enDomCoord(g.pos.x - dir.x * L / 2, g.pos.z - dir.z * L / 2), B = enDomCoord(g.pos.x + dir.x * L / 2, g.pos.z + dir.z * L / 2);
    A.y = B.y = C.y + .09;
    const seg = B.clone().sub(A), largo = seg.length(); if (largo < 1) return;
    const yaw = Math.atan2(seg.x, seg.z);
    const lp = new THREE.Group();
    const mAm = new THREE.MeshBasicMaterial({ color: '#ffcc33', fog: false }), mMa = new THREE.MeshBasicMaterial({ color: '#e8c39a', fog: false }), mGr = new THREE.MeshBasicMaterial({ color: '#222', fog: false }), mRo = new THREE.MeshBasicMaterial({ color: '#ff7aa8', fog: false });
    const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, 4.4, 6), mAm); cuerpo.position.y = 3.1;
    const madera = new THREE.Mesh(new THREE.ConeGeometry(.42, .7, 6), mMa); madera.rotation.x = Math.PI; madera.position.y = .55;
    const mina = new THREE.Mesh(new THREE.ConeGeometry(.15, .25, 6), mGr); mina.rotation.x = Math.PI; mina.position.y = .12;
    const goma = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .6, 6), mRo); goma.position.y = 5.6;
    const lpI = new THREE.Group(); lpI.add(cuerpo, madera, mina, goma); lpI.rotation.x = -.5; lp.add(lpI); lp.rotation.y = yaw;
    const mTrazo = new THREE.MeshBasicMaterial({ color: '#16161c', fog: false, toneMapped: false });
    const trazo = new THREE.Mesh(_gtdCaja, mTrazo); trazo.rotation.y = yaw; trazo.scale.set(.01, .01, .01);
    const raiz = new THREE.Group(); raiz.add(lp, trazo); golpes.push(raiz);
    let t = 0, last = G.time, boom = false;
    const T_TRAZA = .6, T_AVISO = .45;
    addFx(raiz, T_TRAZA + T_AVISO + .5, () => {
      const dt = Math.min(.05, G.time - last); last = G.time; t += dt;
      if (t < T_TRAZA) {
        const k = t / T_TRAZA, p = A.clone().lerp(B, k);
        lp.position.copy(p);
        trazo.scale.set(.26, .05, Math.max(.01, largo * k)); trazo.position.copy(A.clone().lerp(p, .5));
        if (Math.random() < dt * 40) emit(p.x, p.y + .1, p.z, rand(-.6, .6), rand(.4, 1.4), rand(-.6, .6), '#2a2a2a', rand(.05, .09), rand(.2, .4), -.2, 1);
      } else if (t < T_TRAZA + T_AVISO) {
        const k = (t - T_TRAZA) / T_AVISO;
        lp.position.y += dt * 9; lpI.rotation.z += dt * 6; if (k > .6) lp.visible = false;
        mTrazo.color.set(Math.sin(t * 40) > 0 ? col : '#ffffff'); trazo.scale.x = .26 + k * .5; trazo.scale.y = .05 + k * .2;
      } else if (!boom) {
        boom = true; trazo.visible = false; lp.visible = false;
        for (let i = 0; i <= largo; i += 1.4) { const p = A.clone().addScaledVector(seg, i / largo); p.y += .4; burst(p, 6, (i / 1.4) % 2 < 1 ? col : '#ffffff', 7, .14, .45, .6); sphereFlash(p, col, 1.2, .2); }
        try { sfx('an_explosion', A.clone().lerp(B, .5), .8); } catch (e) { }
        if (cercaMio(R)) G.shake = Math.max(G.shake || 0, .35);
        if (!f.remote) for (const q of victimas()) {
          const P = new V3(q.pos.x, A.y, q.pos.z), u = clamp(P.clone().sub(A).dot(seg) / (largo * largo), 0, 1), cerca = A.clone().addScaledVector(seg, u);
          if (cerca.distanceTo(P) < 1.4 + (q.hitR || 0)) pegar(q, { dmg: o.dmgLapiz || 8, kb: 4, up: 10, ragdoll: 1, guardBreak: true, hitstop: .08, shake: .4, sound: 'heavy', dir: new V3(-seg.z, 0, seg.x).normalize() });
        }
      }
    }, () => { [cuerpo, madera, mina, goma].forEach(m => m.geometry.dispose()); [mAm, mMa, mGr, mRo, mTrazo].forEach(m => m.dispose()); });
    try { sfx('slide', A, .7); } catch (e) { }
  };

  // cabezal: congela por un fotograma al que toca (papel cebolla)
  let angCab = 0;
  const tocados = new Map();
  const barrido = (dt, u) => {
    const prev = angCab; angCab += dt * TAU / 2.3; cabezal.rotation.y = -angCab;
    if (u < .3 || u > DENTRO - .6) return;
    for (const g of victimas()) {
      const a = Math.atan2(g.pos.z - C.z, g.pos.x - C.x);
      const rel = ((a - prev) % TAU + TAU) % TAU;
      if (rel <= angCab - prev && (tocados.get(g) || -9) < G.time - 1) {
        tocados.set(g, G.time);
        try { ghost(g, '#ff5a5a', .45, .5); ghost(g, '#ffffff', .25, .8); popText(chestOf(g), 'FOTOGRAMA', '#ff8080', 15); sfx('an_zap', g.pos, .6); } catch (e) { }
        pegar(g, { dmg: o.dmgCabezal || 3, stun: .55, kb: 0, up: 0, hitstop: .05, shake: .15, guardBreak: true });
      }
    }
  };

  // ---------- nadie sale ni entra ----------
  let atrapados = new Set();
  const encerrar = () => {
    for (const q of G.fighters) {
      if (!q.alive || q.remote || q.isBoss) continue;
      const dx = q.pos.x - C.x, dz = q.pos.z - C.z, d = Math.hypot(dx, dz) || 1e-3;
      if (atrapados.has(q)) { if (d > R - .9) { q.pos.x = C.x + dx / d * (R - .9); q.pos.z = C.z + dz / d * (R - .9); q.vel.x *= -.2; q.vel.z *= -.2; } }
      else if (d < R + .7) { q.pos.x = C.x + dx / d * (R + .7); q.pos.z = C.z + dz / d * (R + .7); q.vel.x = dx / d * 4; q.vel.z = dz / d * 4; }
    }
  };

  // ---------- línea de tiempo del dominio ----------
  let tt = 0, last = G.time, marco = null, iris = null, cerrada = false, rota = false;
  const plan = [[.6, cursor], [1.3, lapiz], [2.2, cursor], [3.0, lapiz], [3.4, cursor], [4.3, lapiz], [4.6, cursor], [5.6, lapiz], [5.9, cursor], [6.5, lapiz]];
  let ip = 0;
  const yoDentro = () => { const me = yo(); return !!(me && atrapados.has(me)); };
  const cerrar = () => {
    cerrada = true; casco.scale.setScalar(R); mundo.visible = true; mFuera.uniforms.uProg.value = 1.3;
    atrapados = new Set(G.fighters.filter(q => dentroDe(q) && !q.isBoss));
    if (!f.remote) for (const g of victimas()) pegar(g, { dmg: .01, stun: .5, kb: 0, up: 0, guardBreak: true });
    ringAt(new V3(C.x, C.y + .15, C.z), col, R * 1.15, .6); ringAt(new V3(C.x, C.y + .15, C.z), '#ffffff', R * 1.05, .45);
    try { sfx('tsb_boom_epic', C, 1); sfx('boom', C, .8); } catch (e) { }
    if (iris) { iris.remove(); iris = null; }
    if (local || yoDentro()) { G.shake = Math.max(G.shake || 0, .7); gtdPantalla('gtd-iris abre', '', 750); marco = gtdPantalla('gtd-marco', '<span>REC 00:00:00:00</span>'); }
    else if (cercaMio(R + 40)) G.shake = Math.max(G.shake || 0, .3);
  };
  const romper = () => {
    rota = true;
    try { sfx('break', C, 1); sfx('an_explosion', C, .9); sfx('ice', C, .8); } catch (e) { }
    const yoAdentro = yoDentro();
    casco.visible = false; mundo.visible = false;
    if (marco) { marco.remove(); marco = null; }
    if (yoAdentro || local) { gtdPantalla('gtd-flash', '', 800); try { VFXTSB.impactFrames('#ffffff'); } catch (e) { } }
    if (cercaMio(R + 30)) G.shake = Math.max(G.shake || 0, yoAdentro ? .9 : .5);
    // la cúpula estalla en cristales (cara de afuera negra y verde, cara de adentro azul y papel)
    const N = 190, im = new THREE.InstancedMesh(_gtdCaja, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: true, toneMapped: false }), N);
    im.frustumCulled = false;
    const P = [], V = [], W = [], S = [], M4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), eu = new THREE.Euler(), cc = new THREE.Color(), sc = new V3();
    const pal = ['#0b0716', '#1a1030', '#47206e', '#3ddc84', '#8fffc0', '#0b0716', '#5fa043', '#ffd54f', '#ff8458'];
    for (let i = 0; i < N; i++) {
      const th = rand(0, TAU), ph = Math.acos(rand(0, 1)), n = new V3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
      P.push(new V3(C.x + n.x * R, C.y + n.y * R, C.z + n.z * R));
      V.push(n.clone().multiplyScalar(rand(3, 11)).add(new V3(0, rand(1, 5), 0)));
      W.push(new V3(rand(-6, 6), rand(-6, 6), rand(-6, 6)));
      const s = rand(.45, 1.3); S.push(new V3(s, s, s * rand(.3, 1)));
      im.setColorAt(i, cc.set(pal[i % pal.length]));
    }
    let t2 = 0, l2 = G.time;
    addFx(im, 2.6, (o2, k) => {
      const dt = Math.min(.05, G.time - l2); l2 = G.time; t2 += dt;
      const enc = Math.max(.01, 1 - Math.max(0, k - .6) / .4);
      for (let i = 0; i < N; i++) {
        V[i].y -= 14 * dt; P[i].addScaledVector(V[i], dt);
        if (P[i].y < C.y + .1) { P[i].y = C.y + .1; V[i].multiplyScalar(.4); V[i].y = Math.abs(V[i].y) * .3; }
        eu.set(W[i].x * t2, W[i].y * t2, W[i].z * t2); q4.setFromEuler(eu);
        M4.compose(P[i], q4, sc.copy(S[i]).multiplyScalar(enc)); im.setMatrixAt(i, M4);
      }
      im.instanceMatrix.needsUpdate = true; im.material.opacity = k < .7 ? 1 : 1 - (k - .7) / .3;
    }, () => { im.material.dispose(); im.dispose(); });
    for (let i = 0; i < 8; i++) { const an = i / 8 * TAU; gtFragmentos(new V3(C.x + Math.cos(an) * R * .7, C.y + 4 + (i % 3) * 3, C.z + Math.sin(an) * R * .7), 14, 7, { dur: 1.4, escala: 1.6 }); }
    sphereFlash(new V3(C.x, C.y + 4, C.z), '#ffffff', R * .5, .3);
    // el último golpe: los que quedaron adentro reciben el estallido (con remate)
    if (!f.remote) for (const g of victimas()) {
      const D = new V3(g.pos.x - C.x, 0, g.pos.z - C.z); if (D.lengthSq() < 1e-4) D.copy(fwd(f.yaw)); D.normalize();
      if (gtRematar(f, g, D, o.remate || 24, { gb: true })) continue;
      applyHit(f, g, { dmg: o.dmg || 10, kb: 9, up: 9, ragdoll: 1.3, guardBreak: true, dir: D, color: col, hitstop: .1, shake: .5, sound: 'heavy' });
    }
    atrapados.clear();
  };

  const TOTAL = T_CIERRA + DENTRO + GRIETA + .2;
  addFx(new THREE.Object3D(), TOTAL + .1, () => {
    const dt = Math.min(.05, G.time - last); last = G.time; tt += dt;
    if (rota) return;
    mFuera.uniforms.uT.value = tt;
    if (!f.alive && tt > T_CIERRA && tt < T_CIERRA + DENTRO) tt = T_CIERRA + DENTRO;   // si cae el dueño, la cúpula se rompe ya
    if (tt >= T_IRIS && !iris && !cerrada && (local || cercaMio(R))) iris = gtdPantalla('gtd-iris', '', 1500);
    // crecer: una gota de tinta que se infla desde el guante y se cierra sobre todos
    if (tt >= T_ALZA && !cerrada) {
      casco.visible = true;
      const k = clamp((tt - T_ALZA) / (T_CIERRA - T_ALZA), 0, 1), e = 1 - Math.pow(1 - k, 3), r = R * (e + Math.sin(k * Math.PI) * .06);
      casco.scale.setScalar(Math.max(.01, r)); mFuera.uniforms.uProg.value = clamp(k * 1.25, 0, 1.3);
      mBorde.opacity = .55 * (1 - k * .6);
      if (Math.random() < dt * 60) { const an = rand(0, TAU); emit(C.x + Math.cos(an) * r, C.y + .3, C.z + Math.sin(an) * r, Math.cos(an) * 2, rand(1, 4), Math.sin(an) * 2, Math.random() < .3 ? GT_ORO : col, rand(.1, .2), rand(.3, .6), -.2, 1); }
      if (k >= 1) cerrar();
      return;
    }
    if (!cerrada) return;
    const u = tt - T_CIERRA;
    mBorde.opacity = Math.max(0, mBorde.opacity - dt * .8);
    encerrar();
    barrido(dt, u);
    tira.rotation.y += dt * .25; nubes.rotation.y += dt * .05; TX.dentro.offset.x += dt * .004;
    for (const q of cuadros) { q.userData.a += dt * .18; const a = q.userData.a; q.position.set(Math.cos(a) * q.userData.r, q.userData.y + Math.sin(tt * 1.3 + a * 3) * .4, Math.sin(a) * q.userData.r); q.rotation.y += dt * .9; q.rotation.x += dt * .5; }
    muñecos.forEach((g, i) => { posar(g.userData.m, tt + g.userData.fase); posar(g.userData.f2, tt + g.userData.fase - .22); g.userData.f2.position.x = Math.sin(tt * 3 + g.userData.fase) * -.5; });
    gizmo.rotation.y += dt * .6;
    if (Math.random() < dt * 14) { const an = rand(0, TAU), r = rand(2, R - 2); emit(C.x + Math.cos(an) * r, C.y + .2, C.z + Math.sin(an) * r, 0, rand(1, 2.5), 0, Math.random() < .5 ? GT_ORO : '#ffffff', rand(.08, .14), rand(.8, 1.4), -.05, 1); }
    if (marco) { const fr = Math.floor(u * 24); marco.firstChild.textContent = 'REC 00:00:' + String(Math.floor(u)).padStart(2, '0') + ':' + String(fr % 24).padStart(2, '0'); }
    while (ip < plan.length && plan[ip][0] <= u && u < DENTRO) { try { plan[ip][1](); } catch (e) { console.warn(e); } ip++; }
    // se agrieta: las grietas se encienden y la cúpula tiembla
    if (u >= DENTRO) {
      const k = clamp((u - DENTRO) / GRIETA, 0, 1);
      if (mGrieta.opacity === 0) { try { sfx('ice', C, 1); sfx('an_debris', C, .8); } catch (e) { } if (yoDentro() || local) G.shake = Math.max(G.shake || 0, .3); }
      mGrieta.opacity = Math.min(1, .15 + k * 1.1);
      casco.scale.setScalar(R * (1 + Math.sin(tt * 70) * .004 * k));
      if (k >= 1) romper();
    }
  }, () => {
    if (marco) { marco.remove(); marco = null; }
    if (iris) { iris.remove(); iris = null; }
    scene.remove(dom);
    dom.traverse(n => { if (n.geometry && !n.geometry.userData.shared) n.geometry.dispose(); }); bloques.dispose();
    [mFuera, mDentro, mGrieta, mBorde, mPiso, mTira, mCuadro, mCab, mCabL, matFan, mBloque, mNube, ...Object.values(matM)].forEach(m => m.dispose());
    for (const g of golpes) if (g.parent) g.parent.remove(g);
  });

  // ---------- cámara de la cinemática (solo quien la lanza) ----------
  if (local && !(typeof CFG_CINE !== 'undefined' && CFG_CINE.off)) {
    const _p = new V3(), _l = new V3(), t0 = G.time;
    const lugar = (ang, d, h, lh) => { const F = fwd(f.yaw), Rr = rightOf(f.yaw), c = Math.cos(ang), s = Math.sin(ang); _p.set(f.pos.x + (F.x * c + Rr.x * s) * d, f.pos.y + h, f.pos.z + (F.z * c + Rr.z * s) * d); _l.set(f.pos.x, f.pos.y + lh, f.pos.z); };
    const sm = k => { const x = clamp(k, 0, 1); return x * x * (3 - 2 * x); };
    document.body.classList.add('cine');
    G.camScript = {
      fn(dt) {
        const t = G.time - t0;
        if (!f.alive || !f.action || f.action.name !== 'gtDominio' || t >= DUR) return false;
        let fov = 40;
        if (t < T_ALZA) { const k = sm(t / T_ALZA); lugar(.35 - k * .2, 3.4 - k * .6, 1.1 + k * .15, 1.45); fov = 42 - k * 6; }   // de cerca, de frente: el sello
        else if (t < T_CIERRA + .1) { const k = sm((t - T_ALZA) / (T_CIERRA + .1 - T_ALZA)); lugar(.15 + k * .9, 2.8 + k * 11, 1.25 + k * 6, 1.5 + k * 1.5); fov = 36 + k * 30; }   // se aleja y sube: la cúpula crece
        else { const k = sm((t - T_CIERRA - .1) / (DUR - T_CIERRA - .1)); const dG = cam.dist * Math.cos(.22), hG = 1.7 + Math.sin(.22) * cam.dist; lugar(1.05 + k * (Math.PI - 1.05), 13.8 + k * (dG - 13.8), 7.25 + k * (hG - 7.25), 3 + k * (1.7 - 3)); fov = 66 + k * (cam.fov - 66); }   // adentro: vuelve detrás
        const gy = groundAt(_p.x, _p.z, f.pos.y + 1.8); if (_p.y < gy + .3) _p.y = gy + .3;
        if (G.shake > 0) { const s = G.shake * .3; _p.x += rand(-s, s); _p.y += rand(-s, s); _p.z += rand(-s, s); G.shake = Math.max(0, G.shake - dt * 2.2); }
        camera.position.copy(_p); camera.up.set(0, 1, 0); camera.lookAt(_l);
        camera.fov = fov; camera.updateProjectionMatrix();
        return true;
      },
      cleanup() { document.body.classList.remove('cine'); cam.yaw = f.yaw; cam.pitch = .22; },
    };
  }

  startAction(f, {
    name: 'gtDominio', bbClip: 'a4_dominio', bbStart: 0, dur: DUR, aim: true, noControl: true, speedMul: 0, armor: true,
    onNet: gtNetCristal,
    start: () => { f.iframes = Math.max(f.iframes, DUR); },
    steps: [
      { at: .05, fn: () => { try { sfx('an_elec_charge', f.pos, .9); } catch (e) { } } },
      { at: T_SELLO, fn: () => {
        sphereFlash(chestOf(f), col, 1.1, .3); ringAt(new V3(f.pos.x, C.y + .1, f.pos.z), col, 3, .5);
        try { sfx('tsb_charge', f.pos, .9); } catch (e) { }
        if (local || cercaMio(R)) gtdPantalla('gtd-tit', '<em>領域展開</em><small>EXPANSIÓN DE DOMINIO</small><b>ESTUDIO DEL ANIMADOR</b><i></i>', 1650);
      } },
      { at: T_ALZA, fn: () => {
        const p = gtPunta(f, 1.2); sphereFlash(p, '#ffffff', 1.6, .25); burst(p, 24, col, 9, .16, .5, .3);
        try { sfx('tsb_whoosh', f.pos, 1); } catch (e) { }
      } },
    ],
    onEnd: () => { if (f.spear) f.spear.visible = true; },
  });
});
