# -*- coding: utf-8 -*-
"""Pasa el Estudio del Animador (gtDominio.js) a estilo 3D de Minecraft: texturas de píxeles sin suavizar,
piso de bloques, muñecos de cubos que se animan, cubos de fotograma clave y el gizmo de ejes de Blockbench."""
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()
L = s.split('\n')

# --- 1) texturas de píxeles (líneas 22-57: piso y cielo) ---
i0 = next(i for i, l in enumerate(L) if l.startswith('  const piso = lienzo('))
i1 = next(i for i, l in enumerate(L) if l.startswith('  // afuera: cúpula negra'))
nuevo_tex = r'''  // píxeles duros: nada de suavizado, como una textura de Minecraft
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
    const bandas = ['#0a0f26', '#0f1838', '#142048', '#1d2a66', '#2a3c8a', '#3a4fb0', '#2a3c8a', '#142048', '#0a0f26'];
    bandas.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * h / bandas.length, w, h / bandas.length + 1); });
    for (let i = 0; i < 70; i++) { g.fillStyle = i % 3 ? '#ffffff' : '#ffd54f'; g.fillRect((i * 97) % w, (i * 41) % (h * .3), 2, 2); }   // estrellas cuadradas
    g.fillStyle = 'rgba(255,255,255,.18)';
    for (let i = 0; i < 9; i++) { const x = (i * 71) % w, y = h * (.62 + (i % 3) * .08); g.fillRect(x, y, 34, 6); g.fillRect(x + 6, y - 6, 22, 6); g.fillRect(x + 10, y + 6, 18, 4); }
    const y0 = h * .3, y1 = h * .46;   // tira de película
    g.fillStyle = '#05060c'; g.fillRect(0, y0, w, y1 - y0);
    g.fillStyle = '#e8e4d8'; for (let x = 4; x < w; x += 10) { g.fillRect(x, y0 + 2, 5, 4); g.fillRect(x, y1 - 6, 5, 4); }
    for (let i = 0; i < 16; i++) {
      const x = i * w / 16 + 2, fw = w / 16 - 4;
      g.fillStyle = ['#6fb0ff', '#9ad06a', '#ffcf70', '#c89aff'][i % 4]; g.fillRect(x, y0 + 8, fw, y1 - y0 - 16);
      steve(g, x + fw / 2 - 8, y0 + 12 + (i % 4) * 1, 2);
      g.fillStyle = '#e03c3c'; g.font = '700 8px monospace'; g.fillText(String(i + 1).padStart(2, '0'), x + 2, y0 + 15);
    }
    const yt = h * .56; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, yt - 6, w, 12);   // línea de tiempo con fotogramas clave
    g.fillStyle = 'rgba(255,255,255,.7)'; for (let x = 0; x < w; x += 4) g.fillRect(x, yt + (x % 32 ? 2 : -4), 1, x % 32 ? 3 : 8);
    g.fillStyle = '#ffd54f'; for (let x = 10; x < w; x += 44) g.fillRect(x, yt - 2, 5, 5);
  });
'''.split('\n')
L[i0:i1] = nuevo_tex
s = '\n'.join(L)

# --- 2) fotograma flotante: un cubo con la cara de Steve en vez de papel ---
a = s.index('  // fotograma suelto que flota adentro')
b = s.index('  // tira de la línea de tiempo')
s = s[:a] + r'''  // cara de cubo con rostro de Steve (cubo de fotograma clave que flota adentro)
  const cuadro = pix(16, 16, (g) => { steve(g, 4, 4, 1); g.fillStyle = '#ffd54f'; g.fillRect(0, 0, 16, 1); g.fillRect(0, 15, 16, 1); g.fillRect(0, 0, 1, 16); g.fillRect(15, 0, 1, 16); });
''' + s[b:]

# --- 3) el mundo de adentro: muñecos de cubos, cubos de fotograma, gizmo de ejes ---
a = s.index('  const mCuadro = new THREE.MeshBasicMaterial({ map: TX.cuadro')
b = s.index('  // cabezal de la línea de tiempo')
mundo = r'''  const mCuadro = new THREE.MeshBasicMaterial({ map: TX.cuadro, fog: false });
  const geoCuadro = new THREE.BoxGeometry(2.4, 2.4, 2.4), cuadros = [];
  for (let i = 0; i < 9; i++) { const q = new THREE.Mesh(geoCuadro, mCuadro); q.userData.a = i / 9 * TAU; q.userData.r = R * (.55 + (i % 3) * .1); q.userData.y = 4 + (i % 4) * 1.6; q.add(new THREE.LineSegments(new THREE.EdgesGeometry(geoCuadro), new THREE.LineBasicMaterial({ color: '#ffd54f', fog: false }))); mundo.add(q); cuadros.push(q); }
  // muñecos de bloques (cuerpo de Minecraft: cabeza, torso, 2 brazos, 2 piernas) que bailan un ciclo, con su copia fantasma (papel cebolla)
  const matM = { piel: new THREE.MeshBasicMaterial({ color: '#e0a878', fog: false }), pelo: new THREE.MeshBasicMaterial({ color: '#4a2e1a', fog: false }), ropa: new THREE.MeshBasicMaterial({ color: '#2fb0b0', fog: false }), pant: new THREE.MeshBasicMaterial({ color: '#3a4fb0', fog: false }), ojo: new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }) };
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
'''
s = s[:a] + mundo + s[b:]

# --- 4) animación por cuadro: cubos que giran y muñecos que bailan ---
a = s.index('    for (const q of cuadros) {')
b = s.index('\n', a)
s = s[:a] + '''    for (const q of cuadros) { q.userData.a += dt * .18; const a = q.userData.a; q.position.set(Math.cos(a) * q.userData.r, q.userData.y + Math.sin(tt * 1.3 + a * 3) * .4, Math.sin(a) * q.userData.r); q.rotation.y += dt * .9; q.rotation.x += dt * .5; }
    muñecos.forEach((g, i) => { posar(g.userData.m, tt + g.userData.fase); posar(g.userData.f2, tt + g.userData.fase - .22); g.userData.f2.position.x = Math.sin(tt * 3 + g.userData.fase) * -.5; });
    gizmo.rotation.y += dt * .6;''' + s[b:]
s = s.replace('[mFuera, mDentro, mGrieta, mBorde, mPiso, mTira, mCuadro, mCab, mCabL].forEach(m => m.dispose());', '[mFuera, mDentro, mGrieta, mBorde, mPiso, mTira, mCuadro, mCab, mCabL, matFan, ...Object.values(matM)].forEach(m => m.dispose());')
open(p, 'w', encoding='utf-8').write(s)
print('ok')
