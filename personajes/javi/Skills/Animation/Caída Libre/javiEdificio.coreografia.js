/* Coreografía (cinemática) · personaje: javi · habilidad: Caída Libre (despierto 3) · id: javiEdificio
   Javi agarra a la víctima del cuello y un portal se los lleva a un RASCACIELOS de 26 pisos (escenario aparte, en el cielo sobre el punto
   del agarre). Piso 22: la levanta y la estrella contra el piso (atraviesa 3 losas) -> salta por el agujero y la pisa (atraviesan 4 más) ->
   aterrizaje de superhéroe en el 15 -> la hace girar y la tira por la ventana -> cae en cámara lenta sobre un auto (techo hundido, vidrios,
   alarma) -> Javi la mira serio desde la ventana -> un portal se traga a la víctima, otro a Javi -> vuelven al mapa.
   Solo la ven Javi y la víctima: los demás ven el portal en el mapa y a los dos desaparecer.
   SECUENCIA DE BOTONES (el que juega a Javi): una tecla por golpe (Q/E/R/F; en el celular, tocar). Las 4 bien = muerte; si falla, daño alto.
   Animaciones: hechas en Blockbench -> blockbench/Javicubito/Javicubito_Edificio_Editar.bbmodel (generador tools/autor_javi_edificio.py):
   cine_edificio (Javi) y cine_vic_edificio (víctima). Los tiempos de aquí y de allá tienen que coincidir.
   Estilo (referencias: peleas de Jujutsu Kaisen y destrucción de películas de Marvel): planos cortos que cortan seco, cámara que cae con el
   personaje, planos quietos para el momento serio, impact frames en blanco y negro / rojo, líneas de velocidad, escombros con física,
   polvo en otra capa, papeles, varillas, vidrios y un silencio justo antes del golpe al auto. */
CF.coreografia('javiEdificio', function () {
  const DUR = 15.6, T_IN = .95, T_BACK = 14.4;
  const BEATS = [2.33, 4.45, 6.65, 9.35], QTE_PRE = .85, QTE_POST = .16, LETRAS = ['Q', 'E', 'R', 'F'];
  const FH = 4.2, NF = 26, BX = 11.2, BZ = 8, HX = -3.0, HZ = -3.2, PATCH = 3.6, SET_Y = 600;
  const F22 = 22 * FH, F19 = 19 * FH, F15 = 15 * FH;
  const BAYS = [-7.8, -4.4, -1.0, 2.4, 5.8, 9.2], BAY_W = 3.4, THROW_BAY = 1;
  const CAR = { x: -4.0, z: -15.5, roof: 1.48 }, PIV = { x: -4.4, z: HZ }, PORT22 = { x: 3.6, z: HZ };
  const PI = Math.PI, LY = .1;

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
  function buildSet(O, lite) {
    const root = new THREE.Group(); root.position.copy(O); scene.add(root);
    const UB = new THREE.BoxGeometry(1, 1, 1), TEX = [], MATS = {};
    const mat = (c, o) => { const k = c + (o ? JSON.stringify(o) : ''); return MATS[k] || (MATS[k] = new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {}))); };
    const glow = c => MATS['g' + c] || (MATS['g' + c] = new THREE.MeshBasicMaterial({ color: c }));
    const box = (par, w, h, d, m, x, y, z, ry) => { const b = new THREE.Mesh(UB, typeof m === 'string' ? mat(m) : m); b.scale.set(w, h, d); b.position.set(x, y, z); if (ry) b.rotation.y = ry; par.add(b); return b; };
    const tex = t => { TEX.push(t); return t; };
    const inPatch = (x, z, m = 0) => x > HX - PATCH / 2 - m && x < HX + PATCH / 2 + m && z > HZ - PATCH / 2 - m && z < HZ + PATCH / 2 + m;
    const S = { root, UB, MATS, TEX, mat, glow, box, inPatch, patch: {}, panes: [], tipping: [], car: null, lamps: [] };

    // --- calle, veredas, cruce y suelo de la ciudad
    box(root, 900, .2, 900, '#2c3038', 0, -.1, 0);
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
    box(root, BX * 2 + .8, .8, BZ * 2 + .8, '#3a3f48', 0, H + .4, 0); box(root, .3, 14, .3, '#5a5f68', 4, H + 7, 2);
    S.lamps.push(box(root, .5, .5, .5, glow(0xff3030), 4, H + 14.2, 2));
    box(root, 6, .6, 3, '#5a5d64', 0, 3.3, -9.2);
    // pisos 15..23: losas (con el trozo que se rompe en 16..22), vidrios reales, columnas, luces y oficinas
    const glassM = new THREE.MeshLambertMaterial({ color: 0x9fd4ff, transparent: true, opacity: .26, emissive: 0x1a2a3a, depthWrite: false }); MATS.glass = glassM;
    for (let k = 15; k <= 23; k++) {
      const y = k * FH, th = .4, ys = y - th / 2, floorC = k % 2 ? '#8b8790' : '#918a84';
      if (k >= 16 && k <= 22) {
        const x0 = HX - PATCH / 2, x1 = HX + PATCH / 2, z0 = HZ - PATCH / 2, z1 = HZ + PATCH / 2;
        box(root, x0 + BX, th, BZ * 2, floorC, (-BX + x0) / 2, ys, 0); box(root, BX - x1, th, BZ * 2, floorC, (x1 + BX) / 2, ys, 0);
        box(root, PATCH, th, z0 + BZ, floorC, HX, ys, (-BZ + z0) / 2); box(root, PATCH, th, BZ - z1, floorC, HX, ys, (z1 + BZ) / 2);
        // el trozo, ya fracturado en pedazos irregulares (cuando se rompe, cada uno sale con su física)
        const r = rnd(k * 13 + 5), chunks = [], n = 4, cs = PATCH / n;
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++)
          chunks.push(box(root, cs * (.93 + r() * .09), th * (.9 + r() * .2), cs * (.93 + r() * .09), r() < .5 ? floorC : '#a39d92', x0 + cs * (i + .5) + (r() - .5) * .06, ys, z0 + cs * (j + .5) + (r() - .5) * .06, (r() - .5) * .1));
        S.patch[k] = chunks;
      } else box(root, BX * 2, th, BZ * 2, floorC, 0, ys, 0);
      if (k === 23) break;
      // fachada norte: antepecho, vidrios por vano y parteluces
      box(root, BX * 2, .9, .35, '#3d4350', 0, y + .45, -BZ); box(root, BX * 2, .5, .35, '#3d4350', 0, y + FH - .25, -BZ);
      for (let b = 0; b < BAYS.length; b++) {
        const pane = new THREE.Mesh(UB, glassM); pane.scale.set(BAY_W - .25, FH - 1.4, .06); pane.position.set(BAYS[b], y + .9 + (FH - 1.4) / 2, -BZ); root.add(pane);
        if (k === 15) S.panes[b] = pane;
        box(root, .25, FH - 1.4, .4, '#2b303a', BAYS[b] - BAY_W / 2, y + .9 + (FH - 1.4) / 2, -BZ);
      }
      box(root, .25, FH - 1.4, .4, '#2b303a', BAYS[BAYS.length - 1] + BAY_W / 2, y + .9 + (FH - 1.4) / 2, -BZ);
      // columnas y luces del techo
      for (const [cx, cz] of [[-7.4, -4.6], [-7.4, 4.2], [1.2, -4.6], [1.2, 4.2], [7.6, -4.6], [7.6, 4.2]]) box(root, .7, FH - .4, .7, '#b8b0a2', cx, y + (FH - .4) / 2, cz);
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
        for (const [x, z] of [[4.5, 3.0], [7.0, 3.0], [4.5, -1.0], [7.0, -1.0], [-8.2, 2.4], [-8.2, -1.2], [-5.6, 5.4], [2.8, 6.2]]) desk(x, z, z > 1 ? PI : 0);
        box(root, .08, 1.3, 5, '#7b8794', 5.75, y + .65, 1.0); box(root, 6, 1.3, .08, '#7b8794', 6, y + .65, 1.0);
        for (const [x, z] of [[9.8, -6.6], [-10.2, 6.8], [0.4, 6.9]]) { box(root, .5, .45, .5, '#7a4a32', x, y + .22, z); const pl = new THREE.Mesh(new THREE.SphereGeometry(.55, 7, 5), mat('#2f6b3a')); pl.position.set(x, y + 1.0, z); root.add(pl); }
        box(root, .45, 1.25, .45, '#d6dde6', 9.9, y + .62, 6.6); box(root, .35, .4, .35, glow(0x8fd0ff), 9.9, y + 1.45, 6.6);
        // escritorio al lado del agujero: cuando se rompe el piso, se va por el hueco
        if (k >= 16) S.tipping.push({ k, o: desk(HX + .4, HZ + PATCH / 2 + .7, PI) });
      } else for (const [x, z] of [[4.5, 3.0], [-8.2, 2.4]]) desk(x, z, PI);
    }
    for (let k = 1; k < 15; k++) box(root, BX * 2 - .4, .3, BZ * 2 - .4, '#7d776e', 0, k * FH - .15, 0);
    for (const k of [24, 25]) box(root, BX * 2 - .4, .3, BZ * 2 - .4, '#7d776e', 0, k * FH - .15, 0);

    // --- el auto (rojo, estacionado en la calle) y otros autos
    const carM = col => {
      const g = new THREE.Group(), cM = mat(col);
      box(g, 4.4, .7, 1.9, cM, 0, .62, 0); box(g, 4.45, .22, 1.95, '#15171c', 0, .3, 0);
      const cab = new THREE.Group(); cab.position.set(-.25, .97, 0); g.add(cab);
      box(cab, 2.3, .5, 1.72, cM, 0, .25, 0);
      const glass = MATS.carGlass || (MATS.carGlass = new THREE.MeshLambertMaterial({ color: 0x9fd4ff, transparent: true, opacity: .55, emissive: 0x10202a }));
      const gl = [box(cab, 2.0, .36, .03, glass, 0, .22, .87), box(cab, 2.0, .36, .03, glass, 0, .22, -.87), box(cab, .03, .38, 1.5, glass, 1.16, .22, 0), box(cab, .03, .38, 1.5, glass, -1.16, .22, 0)];
      gl[2].rotation.z = .45; gl[3].rotation.z = -.4;
      const doors = [box(g, 1.1, .6, .05, cM, .35, .66, .97), box(g, 1.1, .6, .05, cM, .35, .66, -.97)], wheels = [];
      for (const [a, b] of [[-1.4, -.95], [1.4, -.95], [-1.4, .95], [1.4, .95]]) { const wl = new THREE.Mesh(new THREE.CylinderGeometry(.38, .38, .28, 12), mat('#121418')); wl.rotation.x = PI / 2; wl.position.set(a, .38, b); g.add(wl); wheels.push(wl); }
      const sig = new THREE.MeshBasicMaterial({ color: 0x553300 }), tail = new THREE.MeshBasicMaterial({ color: 0x7a1010 }); MATS['sig' + col] = sig; MATS['tail' + col] = tail;
      for (const s of [-1, 1]) { box(g, .05, .16, .34, glow(0xfff2c0), 2.21, .72, s * .6); box(g, .05, .16, .34, tail, -2.21, .72, s * .6); box(g, .3, .08, .05, sig, 1.9, .82, s * .97); }
      return { g, cab, gl, doors, wheels, sig, tail };
    };
    const car = carM('#b3202a'); car.g.position.set(CAR.x, 0, CAR.z); root.add(car.g); S.car = car;
    for (const [x, col, ry] of [[-15, '#e8e8ea', 0], [9, '#2d4f8a', 0], [21, '#202226', PI]]) { const c2 = carM(col); c2.g.position.set(x, 0, -15.6 + (ry ? -6 : 0)); c2.g.rotation.y = ry; root.add(c2.g); }
    for (const x of [-16, -2, 12]) { box(root, .16, 6, .16, '#3a3f48', x, 3, -11.6); box(root, 1.4, .1, .14, '#3a3f48', x + .6, 6, -11.6); box(root, .5, .12, .3, glow(0xfff0c8), x + 1.2, 5.92, -11.6); }
    // --- la ciudad alrededor (cajas con ventanas encendidas) y cielo de atardecer
    const r = rnd(77), NB = lite ? 18 : 34;
    for (let i = 0; i < NB; i++) {
      const a = i / NB * PI * 2 + r() * .2, d = 40 + r() * 115, x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (z < -4 && z > -62 && Math.abs(x) < 34) continue;   // la calle y la vista desde la vereda quedan libres
      const w = 10 + r() * 14, h = 30 + r() * 120, t = tex(fachadaTex(100 + i)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(Math.max(1, w / 7), Math.max(1, h / 9));
      box(root, w, h, w * (.8 + r() * .4), new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .5 }), x, h / 2, z);
      if (r() < .4) S.lamps.push(box(root, .6, .6, .6, glow(0xff3a3a), x, h + .4, z));
    }
    for (let i = 0; i < (lite ? 6 : 12); i++) {   // del otro lado de la calle, más bajos (para el plano desde la vereda)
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
    key.position.set(-60, 40, -50); root.add(hemi, key, key.target);
    for (const [x, y, z, i] of [[0, F22 + 3.2, 0, 1.2], [-2, F19 + 3.2, 0, 1.1], [-2, F15 + 3.2, -1, 1.3], [CAR.x + 1, 6, CAR.z + 3, 1.6]]) { const pl = new THREE.PointLight(0xffe2c0, i, 24, 2); pl.position.set(x, y, z); root.add(pl); }
    S.alarm = new THREE.PointLight(0xffa020, 0, 9, 2); S.alarm.position.set(CAR.x, 1.6, CAR.z); root.add(S.alarm);
    return S;
  }
  function disposeSet(S) {
    if (!S) return;
    scene.remove(S.root);
    const own = new Set(Object.values(S.MATS));
    S.root.traverse(o => { if (o.geometry && o.geometry !== S.UB) o.geometry.dispose(); if (o.material && !own.has(o.material)) o.material.dispose(); });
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
    description: 'Javi la lleva por un portal a un rascacielos: la estrella contra el piso, la pisa atravesando pisos, la tira por la ventana sobre un auto y la mira desde arriba. Secuencia de 4 botones: las 4 bien = muerte.',
    run(f, tg) {
      const ME = !!(f.isPlayer || tg.isPlayer || G.viewer), OWNER = !f.remote, UI = !!f.isPlayer && !G.viewer;
      const M = new V3(f.pos.x, groundAt(f.pos.x, f.pos.z), f.pos.z), Y0 = f.yaw, F0 = fwd(Y0), R0 = rightOf(Y0);
      const O = new V3(M.x, SET_Y, M.z), L = (x, y, z) => new V3(O.x + x, O.y + y, O.z + z);
      const st = { f, tg, D: this, t: 0, origin: M.clone(), yaw: Y0, fired: new Set(), released: false, done: false, shot: -1, props: [] };
      const res = [null, null, null, null], keys = BEATS.map(() => LETRAS[Math.random() * LETRAS.length | 0]);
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
      const impact = seq => {
        if (!ME || !renderer) return;
        const el = renderer.domElement; if (filterT == null) prevFilter = el.style.filter || '';
        clearTimeout(filterT); let i = 0;
        const step = () => { if (closed || i >= seq.length) { el.style.filter = prevFilter; filterT = null; return; } const [k, ms] = seq[i++]; el.style.filter = FILT[k] || prevFilter; filterT = setTimeout(step, ms); };
        step();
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
        if (S.inPatch(x, z, -.1)) { for (let j = Math.min(k, 23); j >= 1; j--) if (!(S.patch[j] && S.patch[j].broken)) return j * FH; return 0; }
        return Math.max(0, k * FH);
      };
      const addBody = (o, v, w, o2 = {}) => { if (o.parent !== S.root) S.root.attach(o); BODIES.push(Object.assign({ o, v, w, age: 0, life: 6, floor: surfaceUnder(o.position.x, o.position.y, o.position.z), bounce: .25, drag: 0, paper: false }, o2)); };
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
          const sc = lerp(q.s0, q.s1, 1 - Math.pow(1 - k, 2.2)); q.s.scale.set(sc, sc, 1); q.s.material.opacity = q.a * (k < .12 ? k / .12 : 1 - (k - .12) / .88);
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
        S.patch[k].broken = true; const y = k * FH;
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
        let cur = -1; for (let i = 0; i < BEATS.length; i++) if (t >= BEATS[i] - QTE_PRE && t < BEATS[i] + QTE_POST + .4) cur = i;
        for (let i = 0; i < BEATS.length; i++) if (OWNER && (!f.isPlayer || G.viewer) && res[i] == null && t >= BEATS[i] - .2) decide(i, G.viewer ? true : Math.random() < .6);
        for (let i = 0; i < BEATS.length; i++) if (OWNER && res[i] == null && t > BEATS[i] + QTE_POST) decide(i, false);
        if (cur !== qi) {
          qi = cur;
          if (qEl) {
            qEl.style.display = cur >= 0 ? 'flex' : 'none';
            if (cur >= 0) { qEl.querySelector('.jq-k span').textContent = keys[cur]; qEl.querySelector('.jq-r').textContent = ''; const kk = qEl.querySelector('.jq-k'); kk.style.borderColor = '#fff'; kk.style.transform = 'skewX(-10deg) scale(1.35)'; setTimeout(() => { kk.style.transform = 'skewX(-10deg) scale(1)'; }, 30); }
          }
        }
        if (qEl && cur >= 0) {
          const k = clamp((t - (BEATS[cur] - QTE_PRE)) / (QTE_PRE + QTE_POST), 0, 1), c = qEl.querySelector('.jq-c');
          c.setAttribute('stroke-dashoffset', String(352 * k)); c.setAttribute('stroke', k > .82 ? '#ffd23a' : '#5fd0ff');
        }
      };

      // ---- inicio
      if (f.action) endAction(f);
      if (f.spear && !f.spearOut) setSpear(f, true);
      f.choreTrack = javiBBTrack('cine_edificio', 'javi'); f.choreTime = 0; f.choreFrom = Object.assign({}, f.anim.x); f.choreEyes = false; f.choreTrack2 = null; f.choreSwapT = null;
      f.iframes = Math.max(f.iframes, DUR + .3);
      if (tg.remote) { if (tg.action) endAction(tg); tg.sceneLock = st; }
      else { endAction(tg); tg.blocking = false; tg.cineLock = f; tg.grabbed = true; tg.stun = 99; }
      tg.choreTrack = javiBBTrack('cine_vic_edificio', 'javi'); tg.choreTime = 0; tg.choreFrom = Object.assign({}, tg.anim.x); tg.choreTrack2 = null; tg.choreSwapT = null;
      if (ME) { G.chore = st; lbars(true); }
      const mapP = new THREE.Group(); scene.add(mapP);
      const pIn = makePortal(mapP, M.x + F0.x * 2.8, M.y, M.z + F0.z * 2.8, Y0 + PI);
      let p22 = null, pVic = null, pJavi = null;
      const dropSet = () => { for (const p of [p22, pVic, pJavi]) if (p) p.dispose(); p22 = pVic = pJavi = null; for (const q of PUFFS) q.s.material.dispose(); PUFFS.length = 0; BODIES.length = 0; CRACKS.length = 0; if (glassGeo) glassGeo.dispose(); if (paperGeo) paperGeo.dispose(); glassGeo = paperGeo = null; disposeSet(S); S = null; };
      const cleanup = () => {
        if (closed) return; closed = true;
        f.cineHide = false; tg.cineHide = false; f.choreEyes = false;
        if (onKey) window.removeEventListener('keydown', onKey, true);
        if (qEl) { qEl.style.display = 'none'; if (onTouch) qEl.removeEventListener('touchstart', onTouch); }
        if (flashEl) { const e = flashEl; setTimeout(() => e.remove(), 700); }
        if (renderer && filterT != null) { clearTimeout(filterT); renderer.domElement.style.filter = prevFilter; filterT = null; }
        lbars(false); duck(false); alarm(false);
        pIn.dispose(); scene.remove(mapP); dropSet();
      };
      st.props.push({ dispose: cleanup });
      IMPACT.cd = 0; impactFrame(f.ch.color, .07); sfx('grab', f.pos); sfx('counter', f.pos, .5);

      // ---- posiciones (escenario en coordenadas locales; L() las pasa al mundo)
      const JK = [[T_IN, 3.2, F22, HZ], [1.36, 1.6, F22, HZ], [1.75, .2, F22, HZ], [2.2, -.2, F22, HZ], [2.33, -.35, F22, HZ], [3.78, -.35, F22, HZ]];
      const JUMP = [[3.78, -.35, F22, HZ], [3.95, -1.5, F22 + 1.0, HZ], [4.12, -2.4, F22 - .7, HZ], [4.45, -2.85, F19 + LY + .3, HZ]];
      const vicFallY = (t, t0, floors, tland) => {   // atraviesa losas: acelera en cada tramo y frena un poco en cada piso que rompe
        const n = floors.length - 1, seg = (tland - t0) / n, i = clamp(Math.floor((t - t0) / seg), 0, n - 1), u = clamp((t - t0 - i * seg) / seg, 0, 1);
        return lerp(floors[i] * FH, floors[i + 1] * FH, Math.pow(u, 1.5));
      };
      const spinA = t => { const k = clamp((t - 6.02) / (6.65 - 6.02), 0, 1); return PI / 2 + (3 * PI - PI / 2) * (k * k * (1.6 - .6 * k)); };
      const FALL = [[6.65, PIV.x, F15 + LY + .8, PIV.z - 2.8, 3 * PI], [6.8, PIV.x - .1, F15 + 1.25, -8.9, 3 * PI], [7.0, PIV.x - .2, F15 - .2, -10.6, 2.95 * PI],
        [8.3, -3.6, 36, -13.6, 2.7 * PI], [9.0, -3.2, 14, -15.0, 2.56 * PI], [9.35, CAR.x + 1.0, CAR.roof - .3, CAR.z, 2.5 * PI]];
      const place = (t, dt) => {
        let jp, jy = -PI / 2, vp, vy = PI / 2;
        if (t < T_IN) {   // en el mapa: la agarra y la mete de espaldas al portal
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
          else if (t < 13.6) { const k = clamp((t - 7.2) / 1.4, 0, 1); J = [PIV.x, F15, lerp(PIV.z, -7.25, k)]; jy = PI; }
          else { const kt = sm((t - 13.6) / .35), kw = clamp((t - 13.95) / .44, 0, 1); J = [PIV.x, F15, lerp(-7.25, -4.4, kw)]; jy = lerp(PI, 2 * PI, kt); }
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
        [T_IN, (k, t, A) => ({ p: L(-2.6 + k * .4, F22 + .32, HZ + 2.6 - k * .4), l: A.clone().add(new V3(0, .25, 0)), fov: 64, roll: -.05 })],
        [1.5, (k, t, A, V) => { const fw = fwd(f.yaw), rt = rightOf(f.yaw), ang = k * .35; return { p: f.pos.clone().addScaledVector(fw, 2.4 * Math.cos(ang)).addScaledVector(rt, 1.8 + Math.sin(ang)).add(new V3(0, .22, 0)), l: A.clone().lerp(V, .55).add(new V3(0, .5, 0)), fov: 52 - k * 8, roll: .14 + k * .08 }; }],
        [2.22, k => ({ p: L(-.9, F22 + 1.5, HZ + 4.4), l: L(-1.7, F22 + .5, HZ), fov: 58 - 24 * sm(k * 1.6), roll: -.08 })],
        [2.36, (k, t, A, V) => ({ p: L(-2.4, clamp(V.y - O.y + 5.4, F19 + 4.2, F22 + 3.5), HZ + .25), l: V, fov: 76, roll: k * .7 })],
        [2.95, (k, t, A, V) => ({ p: L(1.6 - k * .5, F19 + .42, HZ + 3.0 - k * .3), l: V.clone().lerp(L(-2.0, F22 + 1.2, HZ), sm((k - .55) / .45)), fov: 50, roll: .03 })],
        [3.5, (k, t, A) => ({ p: L(-2.0, F19 + .55, HZ - .35), l: A.clone().add(new V3(0, .2, 0)), fov: 30 - k * 4, roll: 0 })],
        [3.82, (k, t, A) => ({ p: L(-2.1, F19 + 1.0, HZ + 1.45), l: A, fov: 72 + k * 6, roll: -.12 })],
        [4.45, (k, t, A, V) => ({ p: L(-1.4, F15 + .5, HZ + 2.0), l: V.clone().add(new V3(0, .6, 0)), fov: 76 - k * 12, roll: .06 })],
        [5.02, (k, t, A) => ({ p: L(3.7 - k * .4, F15 + 1.7, HZ + 3.7 - k * .3), l: A.clone().add(new V3(0, .2, 0)), fov: 44, roll: 0 })],
        [5.95, (k, t) => { const a = -spinA(t) * .55 + 2.2; return { p: L(PIV.x + Math.sin(a) * 4.6, F15 + 1.05, PIV.z + Math.cos(a) * 4.6), l: L(PIV.x, F15 + 1.2, PIV.z), fov: 60, roll: .1 }; }],
        [6.66, (k, t, A, V) => ({ p: L(PIV.x + 2.6, F15 + 1.5, -13.0), l: V.clone().lerp(L(PIV.x, F15 + 1.6, -BZ), .3), fov: 56, roll: -.06 })],
        [6.98, (k, t, A, V) => ({ p: V.clone().add(new V3(2.4, .7 - k * .4, -4.6)), l: V, fov: 50, roll: .1 + k * .12 })],
        [8.3, (k, t, A, V) => ({ p: L(CAR.x + 3.4, .45, CAR.z - 3.2), l: V, fov: 68 - 22 * k, roll: -.05 })],
        [9.36, k => ({ p: L(CAR.x + 6.8, 1.0, CAR.z - 4.6), l: L(CAR.x - .3, .9, CAR.z), fov: 34 + 10 * sm(k * 3), roll: .04 })],
        [9.95, (k, t, A, V) => ({ p: L(CAR.x + 2.6 - k * .3, 2.5 - k * .2, CAR.z - 2.3 + k * .3), l: V.clone().add(new V3(-.2, -.1, 0)), fov: 40 - k * 4, roll: -.1 })],
        [10.85, k => ({ p: L(CAR.x + 2.2, .9, -33), l: L(PIV.x, F15 + 1.55, -7.4), fov: 13 - k * 2.5, roll: 0 })],
        [11.75, k => { const base = f.pos.clone().add(new V3(.55, 2.05, 1.25)), car = L(CAR.x - .3, .8, CAR.z), dir = car.clone().sub(base).normalize(); return { p: base.addScaledVector(dir, sm(k) * 2.2), l: car, fov: 24 + 30 * sm(k), roll: 0 }; }],
        [12.35, (k, t, A) => { const h = A.clone().add(new V3(0, .5, 0)); return { p: h.clone().add(new V3(.25, -.3, -2.4 + k * .35)), l: h, fov: 30, roll: .04 }; }],
        [12.85, k => ({ p: L(CAR.x + 2.9, 2.7, CAR.z - 4.4), l: L(CAR.x, CAR.roof, CAR.z), fov: 46 - k * 4, roll: 0 })],
        [13.55, (k, t, A) => ({ p: L(PIV.x + 2.0, F15 + 1.6, -2.4), l: A.clone().add(new V3(0, .2, 0)), fov: 50, roll: 0 })],
        [T_BACK, () => { const mid = M.clone().addScaledVector(F0, 1.8); return { p: mid.clone().addScaledVector(R0, 5.4).add(new V3(0, 1.7, 0)), l: mid.clone().add(new V3(0, 1, 0)), fov: 50, roll: 0 }; }],
      ];
      st.camFn = dt => {
        const t = st.t; let si = 0; for (let i = 0; i < SH.length; i++) if (t >= SH[i][0]) si = i;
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
        if ((t > 2.33 && t < 2.8) || (t > 3.82 && t < 4.95) || (t > 6.1 && t < 7.0) || (t > 8.3 && t < 9.35)) G.linesI = Math.max(G.linesI || 0, .85);
      };

      // ---- la historia
      const story = t => {
        pIn.target = (t >= .25 && t < T_IN + .15) || (t >= 14.1 && t < 14.95) ? 1 : 0;
        if (t >= .3) once('pin', () => { sfx('tp', pIn.g.position, 1.2); ringAt(pIn.g.position.clone().add(new V3(0, 1.8, 0)), '#b04dff', 3, .5, 'face', Y0); });
        if (t >= T_IN) once('cutIn', () => {
          if (ME) {
            S = buildSet(O, lite);
            p22 = makePortal(S.root, PORT22.x, F22, PORT22.z, -PI / 2); p22.target = 1;
            pVic = makePortal(S.root, CAR.x, CAR.roof + .35, CAR.z, 0, 2.6, 2.6, true);
            pJavi = makePortal(S.root, PIV.x, F15, -4.5, PI);
            papers(PORT22.x - 1, F22, PORT22.z, 16, 2.5); flash('rgba(176,77,255,.95)');
          }
          sfx('whoosh', f.pos, 1);
        });
        if (p22 && t >= 1.45) p22.target = 0;
        if (t >= 1.2) once('ahogo', () => sfx('wind', f.pos, .5));
        if (t >= 2.05) once('carga', () => { kick(.25); sfx('whoom', f.pos, .9); });
        // GOLPE 1: la estrella; atraviesa 22, 21, 20 y cae en el 19
        if (t >= BEATS[0]) once('h1', () => {
          if (ME) { impact([['neg', 50], ['ink', 45]]); G.hitstop = Math.max(G.hitstop, .09); kick(1.1); camPunch(1, 1); }
          breakFloor(22, 1.4); cracks(-1.0, F22, HZ, 4.2); papers(-1, F22, HZ, 22, 4);
          sfx('boom', f.pos, 1); sfx('heavy', f.pos, 1);
          if (res[0]) applyHit(f, tg, { dmg: 3, stun: 9, kb: 0, noCounter: true, guardBreak: true, color: f.ch.color, hitstop: .02 });
        });
        if (t >= 2.48) once('b21', () => { breakFloor(21); kick(.6); });
        if (t >= 2.63) once('b20', () => { breakFloor(20); kick(.6); });
        if (t >= 2.78) once('l19', () => { cracks(-2.6, F19, HZ, 4.5); puff(-2.6, F19, HZ, 12, { sp: 5, r: 1.2 }); kick(.9); sfx('crash', L(-2.6, F19, HZ), 1.2); impact([['ink', 40]]); });
        if (t >= 3.78) once('salto', () => { sfx('jump', f.pos, 1); sfx('whoosh', f.pos, .8); });
        // GOLPE 2: pisotón; atraviesan 19, 18, 17, 16 y caen en el 15
        if (t >= BEATS[1]) once('h2', () => {
          if (ME) { impact([['red', 55], ['neg', 45], ['ink', 40]]); G.hitstop = Math.max(G.hitstop, .11); kick(1.4); camPunch(1.2, -1); ringAt(L(-2.6, F19 + .2, HZ), '#ffffff', 5, .45, 'flat'); }
          breakFloor(19, 1.6); sfx('boom', f.pos, 1.2); sfx('heavy', f.pos, 1);
          if (res[1]) applyHit(f, tg, { dmg: 3, stun: 9, kb: 0, noCounter: true, guardBreak: true, color: f.ch.color, hitstop: .02 });
        });
        if (t >= 4.57) once('b18', () => { breakFloor(18, 1.4); kick(.7); });
        if (t >= 4.69) once('b17', () => { breakFloor(17, 1.4); kick(.7); });
        if (t >= 4.81) once('b16', () => { breakFloor(16, 1.4); kick(.7); });
        if (t >= 4.95) once('l15', () => {
          cracks(-2.6, F15, HZ, 6); puff(-2.6, F15, HZ, 26, { sp: 7, r: 1.5, s: 1.4, life: 1.4 }); papers(-2.6, F15, HZ, 18, 3);
          if (ME) { impact([['ink', 45]]); G.hitstop = Math.max(G.hitstop, .08); camPunch(1, 1); ringAt(L(-2.6, F15 + .1, HZ), '#e8dcc8', 7, .55, 'flat'); }
          kick(1.3); sfx('crash', f.pos, 1.3); sfx('land', f.pos, 1.2);
        });
        if (t >= 5.95) once('agarra2', () => sfx('grab', f.pos, 1));
        if (t >= 6.1) once('gira', () => { sfx('swing', f.pos, 1.2); sfx('wind', f.pos, .7); });
        // GOLPE 3: la tira por la ventana
        if (t >= BEATS[2]) once('h3', () => { sfx('whoosh', f.pos, 1.4); kick(.5); impact([['neg', 40]]); if (res[2]) applyHit(f, tg, { dmg: 3, stun: 9, kb: 0, noCounter: true, guardBreak: true, color: f.ch.color, hitstop: .02 }); });
        if (t >= 6.74) once('vidrio', () => {
          if (S) { S.panes[THROW_BAY].visible = false; glassBurst(BAYS[THROW_BAY], F15 + 2.2, -BZ, 70, new V3(0, .4, -1)); papers(PIV.x, F15, -6.5, 12, 2); }
          kick(.8); flash('rgba(220,245,255,.6)', .6, 300);
          sfx('break', L(PIV.x, F15 + 2, -BZ), 1.5); sfx('crash', L(PIV.x, F15 + 2, -BZ), .7);
        });
        if (t >= 7.0) once('caida', () => sfx('wind', tg.pos, 1));
        if (t >= 8.95) once('silencio', () => duck(true));   // silencio antes del auto: el golpe se siente más
        // GOLPE 4: el auto
        if (t >= BEATS[3]) once('h4', () => {
          duck(false);
          const p = L(CAR.x, CAR.roof, CAR.z);
          if (S) {
            const c = S.car; c.cab.scale.y = .42; c.cab.position.y = .86; c.cab.rotation.z = .06; for (const g of c.gl) g.visible = false;
            glassBurst(CAR.x, 1.3, CAR.z, 46, new V3(0, 1, 0), .9);
            for (const d of c.doors) addBody(d, new V3(rand(-1, 1), 3.5, d.position.z > 0 ? 3 : -3), new V3(rand(-4, 4), rand(-4, 4), rand(-4, 4)), { life: 9, bounce: .3 });
            c.wheels.forEach((w, i) => { w.rotation.z = (i % 2 ? 1 : -1) * .35; });
            cracks(CAR.x, 0, CAR.z, 9); puff(CAR.x, .3, CAR.z, 30, { sp: 9, r: 2.5, s: 1.6, vy: .5, life: 1.3 });
            for (let i = 0; i < 40; i++) emit(p.x + rand(-1.5, 1.5), p.y, p.z + rand(-1, 1), rand(-6, 6), rand(1, 7), rand(-6, 6), Math.random() < .5 ? '#ffb24a' : '#fff1a8', rand(.05, .11), .7, 2, .3);
          }
          if (ME) { impact([['neg', 60], ['red', 70], ['ink', 60]]); G.hitstop = Math.max(G.hitstop, .24); kick(2.2); camPunch(1.6, 1); ringAt(L(CAR.x, .1, CAR.z), '#ffffff', 11, .6, 'flat'); flash('rgba(255,255,255,.9)', .9, 250); }
          sfx('boom', p, 1.5); sfx('crash', p, 1.5); sfx('break', p, 1.3); sfx('hit', p, 1.2);
          if (res[3]) applyHit(f, tg, { dmg: 3, stun: 9, kb: 0, noCounter: true, guardBreak: true, color: f.ch.color, hitstop: .02 });
        });
        if (S && t > BEATS[3] && t < 9.75) { const c = S.car.g, k = Math.min(1, (t - BEATS[3]) / .4); c.scale.set(1 + .06 * Math.cos(k * 9) * (1 - k), .86 - .1 * Math.cos(k * 8) * (1 - k), 1 + .08 * Math.cos(k * 9) * (1 - k)); }
        if (t >= 9.5) once('alarma', () => alarm(true));
        if (S && t >= 9.4 && t < 12.9) { const on = Math.floor(t * 3.2) % 2 === 0; S.car.sig.color.setHex(on ? 0xffa21a : 0x332000); S.car.tail.color.setHex(on ? 0xff2a2a : 0x3a0808); S.alarm.intensity = on ? 2.2 : 0; if (alarmOsc) alarmOsc.o.frequency.value = on ? 760 : 560; }
        if (S && t > 9.9 && t < 10.8 && Math.random() < .35) glassBurst(CAR.x + rand(-1, 1), 4 + rand(0, 3), CAR.z + rand(-1, 1), 1, new V3(0, -.2, 0), .5);
        if (t >= 12.1) once('ojos', () => { f.choreEyes = true; sfx('wind', f.pos, .6); flash('rgba(63,169,255,.22)', .22, 500); });
        if (t >= 12.9) once('alarmaOff', () => alarm(false));
        if (t >= 12.75) once('pv', () => { if (pVic) pVic.target = 1; sfx('tp', L(CAR.x, 1, CAR.z), 1); });
        if (pVic && t >= 13.5) pVic.target = 0;
        if (t >= 13.5) once('pj', () => { if (pJavi) pJavi.target = 1; sfx('tp', f.pos, 1); f.choreEyes = false; });
        if (pJavi && t >= 14.35) pJavi.target = 0;
        if (t >= T_BACK) once('back', () => { flash('rgba(176,77,255,.95)'); lbars(false); sfx('tp', M, 1.3); ringAt(pIn.g.position.clone().add(new V3(0, 1.8, 0)), '#b04dff', 3.4, .6, 'face', Y0); dropSet(); });
        if (t >= T_BACK + .06) once('final', () => {
          const n = res.filter(Boolean).length, tgo = tg, dir = F0.clone().negate();
          tg.cineHide = false; choreRelease(st);
          if (n === 4) { applyHit(f, tgo, { dmg: 9999, kb: 9, up: 5, ragdoll: 2.2, dir, noCounter: true, guardBreak: true, color: '#ffd23a', hitstop: .2, shake: 1 }); if (ME) { impactFrame('#ffd23a', .14); popText(chestOf(tgo).add(new V3(0, 1, 0)), 'K.O.', '#ffd23a', 32); } }
          else applyHit(f, tgo, { dmg: Math.max(1, Math.min(26 + n * 6, (tgo.hp || 100) - 1)), kb: 8, up: 4, ragdoll: 1.6, dir, noCounter: true, guardBreak: true, color: f.ch.color, hitstop: .12, shake: .6 });
        });
      };

      startAction(f, {
        name: 'chore', dur: DUR + .05, noControl: true, armor: true,
        onNet: m => { if (m && m.q != null && m.q >= 0 && m.q < 4) decide(m.q | 0, !!m.ok); },
        tick: (a, t, dt) => {
          st.t = t;
          if (!f.alive) { st.done = true; a.t = a.dur; return; }
          place(t, dt);
          f.choreTime = t; syncChorePose(f, dt, st);
          if (!st.released && tg.alive) { tg.choreTime = t; tg.stun = Math.max(tg.stun, .5); syncChorePose(tg, dt, st, true); }
          story(t); qteTick(t);
          const tt = performance.now() / 1000; pIn.tick(dt, tt); if (p22) p22.tick(dt, tt); if (pVic) pVic.tick(dt, tt); if (pJavi) pJavi.tick(dt, tt);
          if (S) { physTick(dt); for (const l of S.lamps) l.visible = Math.floor(tt * 1.2) % 2 === 0; }
          // los que no participan no ven el edificio: los dos entran al portal y salen al final
          const out = t >= T_IN - .03 && t < T_BACK;
          f.cineHide = (out && !ME) || (t >= 14.33 && t < 14.62);
          if (!st.released) tg.cineHide = (out && !ME) || (ME && t >= 13.48 && t < T_BACK) || (t >= T_BACK && t < T_BACK + .06);
          a.eyes = !!f.choreEyes;
          if (t >= DUR) st.done = true;
        },
        onEnd: () => { if (!st.released) { tg.cineHide = false; choreRelease(st); } cleanup(); choreEnd(st); },
      });
    },
  };
});
