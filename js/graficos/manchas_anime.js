// "Smears" de animación anime (como los cuadros dibujados a mano de las peleas anime / TSB):
// cuando una extremidad se mueve muy rápido, DURANTE 1-2 CUADROS LA EXTREMIDAD SE OCULTA y en su lugar se
// dibuja una mancha plana que cubre todo el recorrido (de donde estaba a donde está), hecha de franjas
// horizontales paralelas al movimiento, de largos distintos y con las puntas onduladas como pinceladas.
// La mancha usa LOS COLORES DE LA TEXTURA DEL PROPIO MODELO a lo largo de la extremidad (manga, piel,
// pantalón, zapato...), con cara clara adelante y una banda más oscura atrás, y un contorno fino gris.
// A toda velocidad el cuerpo entero deja franjas de sus colores hacia atrás y salen líneas de velocidad.
// Lo dibuja cada cliente para TODOS los peleadores (también los remotos): los demás jugadores también lo ven.
// game.js crea el módulo: CF_GRAFICOS.crearManchasAnime({ scene, camera, V3, PX, gfxLevel }) y llama update(dt, peleadores).
window.CF_GRAFICOS = window.CF_GRAFICOS || {};

window.CF_GRAFICOS.crearManchasAnime = function crearManchasAnime(D) {
  'use strict';
  const { scene, camera, V3, PX } = D;
  const K = 6;            // muestras a lo largo de cada parte (para medir su movimiento)
  const B = 5;            // franjas por mancha (pocas y anchas, como pinceladas)
  const ENDP = 7;         // puntos de la punta ondulada de cada franja
  const LIMB_THR = 4.6;   // velocidad relativa (u/s) de la punta de una extremidad para que deje mancha
  const BODY_THR = 15;    // velocidad del cuerpo (u/s) para que todo el cuerpo deje franjas
  const LIMBS = ['armR', 'armL', 'legR', 'legL'];
  const BODY = ['torso', 'head', 'armR', 'armL', 'legR', 'legL'];
  const FALLBACK = [0.92, 0.94, 0.98];
  let enabled = (() => { try { return localStorage.getItem('bsb_smears') !== '0'; } catch (e) { return true; } })();
  window.manchasAnime = v => { enabled = !!v; try { localStorage.setItem('bsb_smears', v ? '1' : '0'); } catch (e) { } return 'manchas anime: ' + (enabled ? 'si' : 'no'); };

  // ---------- piezas reutilizables (no se crea ni se borra nada por cuadro) ----------
  // cada franja: 2 vértices adelante + 2 atrás + ENDP en la punta ondulada -> abanico de triángulos
  const VPB = 2 + ENDP + 1;                 // vértices por franja (borde adelante sup/inf, punta, centro)
  const POOL = [], LINES = [];
  function makeSmear() {
    const nv = B * VPB, pos = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = [];
    for (let b = 0; b < B; b++) {
      const o = b * VPB, c = o + VPB - 1;   // último vértice = centro del abanico
      const ring = [o, ...Array.from({ length: ENDP }, (_, i) => o + 2 + i), o + 1];   // sup-adelante -> punta -> inf-adelante
      for (let i = 0; i < ring.length - 1; i++) idx.push(c, ring[i], ring[i + 1]);
      idx.push(c, ring[ring.length - 1], ring[0]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 1, side: THREE.DoubleSide, depthWrite: false, fog: false });
    const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.visible = false;
    // contorno fino: borde de arriba, punta ondulada y borde de abajo de cada franja
    const segs = B * (ENDP + 1), lpos = new Float32Array(segs * 2 * 3), lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.BufferAttribute(lpos, 3));
    const lmat = new THREE.LineBasicMaterial({ color: 0x5d6678, transparent: true, opacity: .9, depthWrite: false, fog: false });
    const line = new THREE.LineSegments(lg, lmat); line.frustumCulled = false; line.renderOrder = 7; line.visible = false;
    scene.add(mesh); scene.add(line);
    return { mesh, line, pos, col, lpos, life: 0, max: 1, alpha: 1 };
  }
  function makeLine() {
    const pos = new Float32Array(6), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, depthWrite: false, fog: false });
    const l = new THREE.Line(g, mat); l.frustumCulled = false; l.renderOrder = 6; l.visible = false; scene.add(l);
    return { l, pos, life: 0, max: 1 };
  }
  for (let i = 0; i < 48; i++) POOL.push(makeSmear());
  for (let i = 0; i < 40; i++) LINES.push(makeLine());
  let pi = 0, li = 0;
  const HIDDEN = [];   // extremidades ocultas mientras se ve su mancha
  const _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _up = new V3(), _mv = new V3();

  // ---------- geometría y colores de cada parte (se calculan una vez por modelo) ----------
  const PIX = new WeakMap();
  function pixelsOf(img) {
    if (!img) return null;
    let p = PIX.get(img);
    if (p !== undefined) return p;
    try {
      const w = img.width || img.naturalWidth, h = img.height || img.naturalHeight;
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
      p = { w, h, d: cx.getImageData(0, 0, w, h).data };
    } catch (e) { p = null; }
    PIX.set(img, p);
    return p;
  }
  // colores a lo largo de la cara de adelante de la parte (arriba -> abajo), combinando base y capa encima
  function bandColors(g, box) {
    const out = [];
    const layers = [];
    for (const m of g.children) {
      if (!m.isMesh || !m.material || !m.material.map || !m.geometry) continue;
      const geo = m.geometry, P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv;
      if (!P || !N || !U) continue;
      let vTop = null, vBot = null, yTop = -1e9, yBot = 1e9, uMin = 1e9, uMax = -1e9;
      for (let i = 0; i < P.count; i++) {
        if (Math.abs(N.getZ(i)) < .9) continue;      // cara de adelante/atrás
        const y = P.getY(i) + m.position.y, u = U.getX(i), v = U.getY(i);
        if (y > yTop) { yTop = y; vTop = v; }
        if (y < yBot) { yBot = y; vBot = v; }
        uMin = Math.min(uMin, u); uMax = Math.max(uMax, u);
      }
      const px = pixelsOf(m.material.map.image);
      if (px && vTop != null && yTop > yBot) layers.push({ yTop, yBot, vTop, vBot, uMin, uMax, px, flip: m.material.map.flipY !== false });
    }
    for (let b = 0; b < B; b++) {
      const y = box.max.y + (box.min.y - box.max.y) * (b + .5) / B;
      let col = null;
      for (const L of layers) {   // la última capa opaca gana (la ropa por encima de la piel)
        const k = (y - L.yTop) / (L.yBot - L.yTop);
        if (k < -.05 || k > 1.05) continue;
        const v = L.vTop + (L.vBot - L.vTop) * Math.min(1, Math.max(0, k));
        let r = 0, gg = 0, bb = 0, n = 0;
        for (let s = 0; s < 3; s++) {
          const u = L.uMin + (L.uMax - L.uMin) * (s + .5) / 3;
          const x = Math.min(L.px.w - 1, Math.max(0, Math.floor(u * L.px.w)));
          const yy = Math.min(L.px.h - 1, Math.max(0, Math.floor((L.flip ? 1 - v : v) * L.px.h)));
          const o = (yy * L.px.w + x) * 4;
          if (L.px.d[o + 3] < 128) continue;
          r += L.px.d[o]; gg += L.px.d[o + 1]; bb += L.px.d[o + 2]; n++;
        }
        if (n) col = [r / n / 255, gg / n / 255, bb / n / 255];
      }
      out.push(col || FALLBACK);
    }
    return out;
  }
  function infoOf(g) {
    if (g._smInfo) return g._smInfo;
    const box = new THREE.Box3(), tmp = new THREE.Box3();
    let any = false;
    for (const c of g.children) {
      if (!c.isMesh || !c.geometry) continue;
      if (!c.geometry.boundingBox) c.geometry.computeBoundingBox();
      tmp.copy(c.geometry.boundingBox).applyMatrix4(c.matrix);
      any ? box.union(tmp) : box.copy(tmp); any = true;
    }
    if (!any) { box.min.set(-2 * PX, -12 * PX, -2 * PX); box.max.set(2 * PX, 0, 2 * PX); }
    const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
    const axis = [];
    for (let i = 0; i < K; i++) { const u = i / (K - 1); axis.push(new V3(cx, box.max.y + (box.min.y - box.max.y) * u, cz)); }
    let colors;
    try { colors = bandColors(g, box); } catch (e) { colors = Array(B).fill(FALLBACK); }
    const thick = Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
    return (g._smInfo = { axis, colors, thick, meshes: g.children.filter(c => c.isMesh) });
  }
  const lerpPts = (arr, u, out) => {   // u 0..1 a lo largo de K muestras
    const x = u * (K - 1), i = Math.min(K - 2, Math.max(0, Math.floor(x))), f = x - i;
    return out.copy(arr[i]).lerp(arr[i + 1], f);
  };

  // ---------- la mancha: franjas paralelas al movimiento con puntas onduladas ----------
  // cur / prev: puntos del eje ahora y antes (ya sin el movimiento del cuerpo si es una extremidad)
  function spawnSmear(cur, prev, info, alpha, life, stretch) {
    const s = POOL[pi]; pi = (pi + 1) % POOL.length;
    const p = s.pos, c = s.col, lp = s.lpos;
    let lo = 0;
    const half = (info.thick * .5) * 1.05;
    const phase = Math.random() * 6.28, freq = 1.1 + Math.random() * .8;   // largos que cambian suave de franja a franja
    for (let b = 0; b < B; b++) {
      const u0 = b / B, u1 = (b + 1) / B, um = (b + .5) / B;
      // movimiento de esta franja (dirección y largo del barrido)
      lerpPts(cur, um, _a); lerpPts(prev, um, _b);
      _mv.copy(_b).sub(_a);                          // de ahora hacia atrás
      const sweep = _mv.length();
      if (sweep < 1e-4) _mv.set(0, 0, 0); else _mv.divideScalar(sweep);
      // largo de cada franja distinto (como pinceladas): unas llegan atrás del todo, otras se cortan antes
      const len = sweep * stretch * (.8 + .22 * Math.sin(phase + b * freq) + (Math.random() - .5) * .12) + half;
      const lead = half * .9;                       // tapa el ancho de la extremidad hacia adelante
      const o = b * VPB * 3;
      // borde de adelante (arriba y abajo de la franja), un poco por delante de la posición actual
      lerpPts(cur, u0, _c).addScaledVector(_mv, -lead);
      lerpPts(cur, u1, _d).addScaledVector(_mv, -lead);
      p[o] = _c.x; p[o + 1] = _c.y; p[o + 2] = _c.z;
      p[o + 3] = _d.x; p[o + 4] = _d.y; p[o + 5] = _d.z;
      const top = _c.clone(), bot = _d.clone();
      // punta ondulada: ENDP puntos de arriba a abajo, redondeada y con un vaivén suave
      const tips = [];
      for (let i = 0; i < ENDP; i++) {
        const w = (i + .5) / ENDP;
        _a.copy(top).lerp(bot, w);
        // punta roma y ondulada (papel rasgado / pincelada), nada de picos
        const round = Math.sin(Math.PI * w);
        const wob = .05 * Math.sin(w * 7 + phase + b * 1.7) + (Math.random() - .5) * .035;   // ola suave, casi sin picos
        _a.addScaledVector(_mv, lead + len * (.9 + .1 * round + wob));
        const q = o + (2 + i) * 3; p[q] = _a.x; p[q + 1] = _a.y; p[q + 2] = _a.z;
        tips.push(_a.clone());
      }
      // centro del abanico
      _a.copy(top).lerp(bot, .5).addScaledVector(_mv, lead + len * .5);
      const qc = o + (VPB - 1) * 3; p[qc] = _a.x; p[qc + 1] = _a.y; p[qc + 2] = _a.z;
      // color de la textura del modelo: claro adelante, banda más oscura hacia la punta
      const col = info.colors[Math.min(B - 1, b)];
      const lit = 1.06, dark = .72;
      for (let v = 0; v < VPB; v++) {
        const k = v < 2 ? lit : v === VPB - 1 ? (lit + dark) / 2 : dark;
        const q = o + v * 3;
        c[q] = Math.min(1, col[0] * k); c[q + 1] = Math.min(1, col[1] * k); c[q + 2] = Math.min(1, col[2] * k);
      }
      // contorno: borde superior (solo la primera franja), punta, borde inferior (solo la última)
      const seg = (A, Bv) => { lp[lo++] = A.x; lp[lo++] = A.y; lp[lo++] = A.z; lp[lo++] = Bv.x; lp[lo++] = Bv.y; lp[lo++] = Bv.z; };
      seg(b === 0 ? top : tips[0], tips[0]);
      for (let i = 0; i < ENDP - 1; i++) seg(tips[i], tips[i + 1]);
      seg(tips[ENDP - 1], b === B - 1 ? bot : tips[ENDP - 1]);
    }
    s.mesh.geometry.attributes.position.needsUpdate = true;
    s.mesh.geometry.attributes.color.needsUpdate = true;
    s.line.geometry.attributes.position.needsUpdate = true;
    s.alpha = alpha; s.life = s.max = life;
    s.mesh.visible = s.line.visible = true;
  }

  function spawnSpeedLine(from, dir, len, col, life) {
    const l = LINES[li]; li = (li + 1) % LINES.length;
    l.pos[0] = from.x; l.pos[1] = from.y; l.pos[2] = from.z;
    l.pos[3] = from.x - dir.x * len; l.pos[4] = from.y - dir.y * len; l.pos[5] = from.z - dir.z * len;
    l.l.geometry.attributes.position.needsUpdate = true;
    l.l.material.color.set(col);
    l.life = l.max = life; l.l.visible = true;
  }

  function hideLimb(info, secs) {
    for (const m of info.meshes) {
      if (!m.visible) continue;
      m.visible = false;
      HIDDEN.push({ m, t: secs });
    }
  }

  const _root = new V3(), _disp = new V3(), _vel = new V3(), _rel = new V3();
  function updateFighter(f, dt) {
    const m = f.model;
    if (!m || !m.root || !m.root.visible || f.cineHide) { f._sm = null; return; }
    if (camera.position.distanceToSquared(f.pos) > 60 * 60) { f._sm = null; return; }
    // solo en los momentos que decide game.js (dashes, habilidad 1 de Javi, carrera del Ulti)
    if (D.allow && !D.allow(f)) { f._sm = null; return; }
    m.root.updateMatrixWorld(true);
    m.root.getWorldPosition(_root);
    const st = f._sm || (f._sm = { root: _root.clone(), parts: {}, bodyT: 0 });
    _disp.copy(_root).sub(st.root);
    const teleport = _disp.lengthSq() > 9;   // respawn / portal: no dibujar un rastro gigante
    _vel.copy(_disp).divideScalar(Math.max(dt, 1e-3));
    const bodySpd = Math.hypot(_vel.x, _vel.z);
    const fast = !teleport && bodySpd > BODY_THR;
    st.bodyT -= dt;
    const doBody = fast && st.bodyT <= 0;
    if (doBody) st.bodyT = .11;
    for (const name of BODY) {
      const g = m[name];
      if (!g) continue;
      const info = infoOf(g);
      const prev = st.parts[name];
      const cur = info.axis.map(q => g.localToWorld(q.clone()));
      if (prev && !teleport) {
        const isLimb = LIMBS.includes(name);
        // extremidad: su movimiento propio (sin el desplazamiento del cuerpo)
        _rel.copy(cur[K - 1]).sub(prev[K - 1]).sub(_disp);
        const relSpd = _rel.length() / Math.max(dt, 1e-3);
        if (isLimb && relSpd > LIMB_THR && !(st.cool && st.cool[name] > 0) && !(st.anyCool > 0)) {
          const rel = prev.map(q => q.clone().add(_disp));   // donde estaba, si el cuerpo no se hubiera movido
          const stretch = Math.min(2.2, 1.0 + relSpd * .05);
          spawnSmear(cur, rel, info, 1, .06, stretch);
          hideLimb(info, .045);                          // la extremidad "se convierte" en la mancha
          (st.cool || (st.cool = {}))[name] = .22; st.anyCool = .07;   // como en el anime: un cuadro de mancha cada tanto, no todo el tiempo
        } else if (doBody && (name === 'torso' || name === 'head' || Math.random() < .5)) {
          // a toda velocidad: franjas de sus colores hacia atrás (estela dibujada)
          const back = cur.map(q => q.clone().addScaledVector(_vel, -Math.min(.06, 1.0 / Math.max(bodySpd, 1))));
          spawnSmear(cur, back, info, .78, .09, 1.0);
        }
      }
      if (st.cool && st.cool[name] > 0) st.cool[name] -= dt;
      if (name === 'legL' && st.anyCool > 0) st.anyCool -= dt;
      st.parts[name] = cur;
    }
    // líneas de velocidad alrededor del cuerpo (las ve todo el mundo)
    if (fast) {
      _b.copy(_vel).setY(0).normalize();
      const n = bodySpd > 22 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const ang = Math.random() * Math.PI * 2, r = .45 + Math.random() * .5;
        _c.set(_root.x + Math.cos(ang) * r, _root.y + .15 + Math.random() * 1.7, _root.z + Math.sin(ang) * r);
        spawnSpeedLine(_c, _b, 1.2 + Math.random() * 1.4 + bodySpd * .03, Math.random() < .35 ? 0x9eeaff : 0xffffff, .12);
      }
    }
    st.root.copy(_root);
  }

  function update(dt, fighters) {
    const on = enabled && (!D.gfxLevel || D.gfxLevel() < 3);
    // devolver las extremidades ocultas
    for (let i = HIDDEN.length - 1; i >= 0; i--) {
      const h = HIDDEN[i]; h.t -= dt;
      if (h.t <= 0 || !on) { h.m.visible = true; HIDDEN.splice(i, 1); }
    }
    if (on && dt > 0) for (const f of fighters) { try { updateFighter(f, dt); } catch (e) { f._sm = null; } }
    // desvanecer
    for (const s of POOL) {
      if (!s.mesh.visible) continue;
      s.life -= dt;
      if (s.life <= 0 || !on) { s.mesh.visible = s.line.visible = false; continue; }
      const k = Math.min(1, (s.life / s.max) * 1.6);   // se mantiene casi entera y se va de golpe (como un cuadro dibujado)
      s.mesh.material.opacity = s.alpha * k;
      s.line.material.opacity = .9 * k;
    }
    for (const l of LINES) {
      if (!l.l.visible) continue;
      l.life -= dt;
      if (l.life <= 0 || !on) { l.l.visible = false; continue; }
      l.l.material.opacity = .8 * (l.life / l.max);
    }
  }

  // prueba: dibuja una mancha quieta en una parte (como si viniera de `dir` a `dist`) y la deja `secs` segundos
  function test(f, name, dir, dist, secs = 4) {
    const g = f.model && f.model[name]; if (!g) return false;
    f.model.root.updateMatrixWorld(true);
    const info = infoOf(g);
    const cur = info.axis.map(q => g.localToWorld(q.clone()));
    const prev = cur.map(q => q.clone().addScaledVector(dir, dist));
    spawnSmear(cur, prev, info, 1, secs, 1.0);
    hideLimb(info, secs);
    return info.colors;
  }

  return { update, test };
};
