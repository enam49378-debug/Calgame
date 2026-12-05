/* =============================================================================
   CLIPS CINEMÁTICOS DEL TRÁILER (entradas, ultis, vuelo por la ciudad)
   -----------------------------------------------------------------------------
   Complementa a director.js (la pelea jugada). Cada clip se graba en trailer/clips/<nombre>/
   y tools/trailer/montar_elaborado.py los une con la pelea, textos y música.

   Sesión A (jugando con Javicubito):  vuelo, entrada_javi, ulti_javi, ejercito
   Sesión B (jugando con Redbird):     entrada_rb, satelite, cosmos
   Consola (dentro del juego, solo localhost):
     __ev(await (await fetch('tools/trailer/director_cine.js?'+Date.now())).text())
     await CINE.grabar('vuelo')        (repetir hasta { terminado: true }; luego el siguiente clip)
     CINE.vista('vuelo', n)           cuadro n sin guardar
   ============================================================================= */
(function () {
  const W = 1920, H = 1080, FPS = 30, SIM = 60, STEP = 1000 / SIM, SUB = SIM / FPS;
  if (window.CINE && window.CINE.restaurar) try { window.CINE.restaurar(); } catch (e) { }
  const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;
  const V = (x, y, z) => new V3(x, y, z);
  const LOGO = new Image(); LOGO.src = 'assets/calfight_logo.png';
  const OC = document.createElement('canvas'); OC.width = W; OC.height = H;
  const cx = OC.getContext('2d');
  const C = V(0, 0, 10);
  const S = { clip: null, frame: 0, ft: 0, raf: null, yo: null, otro: null, fired: {} };

  // ---------------------------------------------------------------- utilidades del juego
  const vacio = () => ({ mx: 0, mz: 0, jump: false, dash: false, m1: false, block: false, skill: -1, ult: false, up: false });
  function hora(h) { try { WX.mode = 'clear'; WX.hour = h; WX.cycle = false; updateCityWeather(0, true); } catch (e) { } }
  function cd0(f) { if (f.cd) for (let i = 0; i < f.cd.length; i++) f.cd[i] = 0; }
  function apuntar(f, o) { f.yaw = f.prevYaw = Math.atan2(o.pos.x - f.pos.x, o.pos.z - f.pos.z); }
  function habilidad(f, k) { cd0(f); const L = skillsOf(f), i = L.findIndex(s => s.k === k); if (i >= 0) { try { useSkill(f, i); } catch (e) { console.warn('cine', k, e); } } return i >= 0; }
  function sesion() {
    const yo = G.player;
    for (const f of [...G.fighters]) if (f !== yo) { try { f.dispose(); } catch (e) { } }
    G.fighters = [yo];
    const otroId = yo.ch.id === 'javi' ? 'redbird' : 'javi';
    const otro = new Fighter({ name: otroId === 'javi' ? 'Javicubito' : 'Redbird', char: otroId });
    otro.dummy = 'idle'; G.fighters.push(otro);
    S.yo = yo; S.otro = otro;
    for (const f of [yo, otro]) f.guideCtl = () => vacio();
    G.goal = 999; G.paused = false; G.over = false;
  }
  // limpia todo y deja a los dos en su lugar: yo en p (mirando a dir), el otro a "dist" metros enfrente
  function escena(p, ang, dist) {
    try { introStop(); } catch (e) { }
    try { if (G.cine) G.cine = null; endCamScript(); } catch (e) { }
    for (const f of [S.yo, S.otro]) { if (f.action) try { endAction(f); } catch (e) { } f.ragdoll = 0; f.stun = 0; f.vel.set(0, 0, 0); f.awak = 0; f.ult = 0; f.alive = true; cd0(f); }
    const F = V(Math.sin(ang), 0, Math.cos(ang));
    S.yo.pos.set(p.x, groundAt(p.x, p.z), p.z);
    const q = V(p.x + F.x * dist, 0, p.z + F.z * dist);
    S.otro.pos.set(q.x, groundAt(q.x, q.z), q.z); S.otro.home = S.otro.pos.clone();
    S.yo.onGround = S.otro.onGround = true;
    apuntar(S.yo, S.otro); apuntar(S.otro, S.yo);
    G.lockTarget = S.otro; cam.yaw = S.yo.yaw + Math.PI; cam.pitch = .28;
    try { if (window.PHYSICS) { PHYSICS.SLABS.a.length = 0; PHYSICS.DEB.a.length = 0; } destRestore(true); } catch (e) { }
  }
  function vivos() { for (const f of [S.yo, S.otro]) if (f) { f.hp = f.maxHp || f.hp0 || 100; f.alive = true; } }
  function camara(p, l, fov) { camera.position.copy(p); camera.up.set(0, 1, 0); camera.lookAt(l); camera.fov = fov; camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }

  // ---------------------------------------------------------------- textos
  function logo(a, y, w) {
    if (a <= 0 || !LOGO.complete || !LOGO.naturalWidth) return;
    const h = w * LOGO.naturalHeight / LOGO.naturalWidth, s = .92 + .08 * Math.min(1, a);
    cx.save(); cx.globalAlpha = Math.min(1, a); cx.translate(W / 2, y); cx.scale(s, s);
    cx.shadowColor = 'rgba(56,200,255,.75)'; cx.shadowBlur = 44; cx.drawImage(LOGO, -w / 2, -h / 2, w, h); cx.restore();
  }
  function texto(txt, x, y, size, a, col = '#fff', align = 'center', italic = true) {
    if (a <= 0) return; cx.save(); cx.globalAlpha = Math.min(1, a); cx.textAlign = align;
    cx.font = `${italic ? 'italic ' : ''}900 ${size}px "Chakra Petch", system-ui, sans-serif`;
    cx.lineWidth = Math.max(6, size / 8); cx.strokeStyle = '#07080d'; cx.lineJoin = 'round';
    cx.strokeText(txt, x, y); cx.fillStyle = col; cx.fillText(txt, x, y); cx.restore();
  }
  // cartel de presentación de personaje: barra de color diagonal, nombre gigante y título
  function presentacion(nombre, titulo, col, t, dur, der) {
    const a = Math.min(ease(t / .3), ease((dur - t) / .3)); if (a <= 0) return;
    const sl = (1 - ease(t / .3)) * (der ? 300 : -300), x = der ? W - 120 : 120, y = H * .74;
    cx.save(); cx.globalAlpha = a; cx.fillStyle = col;
    cx.beginPath();
    if (der) { cx.moveTo(x + 40 + sl, y - 130); cx.lineTo(x - 900 + sl, y - 130); cx.lineTo(x - 940 + sl, y + 10); cx.lineTo(x + sl, y + 10); }
    else { cx.moveTo(x - 40 + sl, y - 130); cx.lineTo(x + 900 + sl, y - 130); cx.lineTo(x + 860 + sl, y + 10); cx.lineTo(x - 80 + sl, y + 10); }
    cx.closePath(); cx.globalAlpha = a * .9; cx.fill(); cx.restore();
    texto(nombre, x + sl, y - 20, 138, a, '#fff', der ? 'right' : 'left');
    texto(titulo, x + sl * .6, y + 76, 50, a, '#fff', der ? 'right' : 'left');
  }
  function titulo(txt, sub, col, t, t0, dur) {
    const u = t - t0, a = Math.min(ease(u / .25), ease((dur - u) / .3)); if (a <= 0) return;
    const sc = 1 + (1 - ease(u / .25)) * .25;
    cx.save(); cx.translate(W / 2, H * .5); cx.scale(sc, sc); cx.translate(-W / 2, -H * .5);
    texto(txt, W / 2, H * .5, 150, a, col); if (sub) texto(sub, W / 2, H * .5 + 86, 50, a, '#fff', 'center', false);
    cx.restore();
  }
  function bandas() { cx.fillStyle = '#000'; cx.fillRect(0, 0, W, 96); cx.fillRect(0, H - 96, W, 96); }
  function negro(a) { if (a <= 0) return; cx.fillStyle = `rgba(0,0,0,${Math.min(1, a)})`; cx.fillRect(0, 0, W, H); }

  // ---------------------------------------------------------------- clips
  const CLIPS = {
    // noche: vuelo sobre la plaza hacia el Cristal Aurora y aparece el logo
    vuelo: {
      dur: 6.0, char: 'javi',
      ini() { hora(20.6); escena(V(C.x, 0, C.z + 6), Math.PI, 3); },
      cam(t) { const u = ease(t / 6); return [V(C.x + lerp(-38, -12, u), lerp(30, 13, u), C.z + lerp(48, 26, u)), V(C.x, lerp(6, 8, u), C.z - 8), 52]; },
      dibujo(t) { bandas(); negro(1 - t / 1.0); texto('CIUDAD AURORA', W / 2, H * .3, 46, Math.min(ease((t - .8) / .5), ease((3 - t) / .4)), '#cfe9ff', 'center', false); logo(ease((t - 3.0) / .6) * Math.min(1, (6 - t) / .35), H * .47, 980); },
    },
    // la entrada de Javi (su escena propia: la lanza cae del cielo, él aterriza y la arranca)
    entrada_javi: {
      dur: 4.4, char: 'javi',
      ini() { hora(12.5); escena(C, 0, 60); },   // el rival lejos: la entrada es solo suya
      cada(t) { if (!S.fired.i && t >= .05) { S.fired.i = 1; try { introStart(S.yo); } catch (e) { console.warn('intro', e); } } },
      cam: null,
      dibujo(t) { bandas(); presentacion('JAVICUBITO', 'LANCERO CÚBICO', '#1e9bdd', t - 1.9, 2.5, false); },
    },
    // ulti de Javi: el Despertar con su cinemática
    ulti_javi: {
      dur: 6.6, char: 'javi',
      ini() { hora(17.6); escena(C, Math.PI / 2, 5); S.yo.ult = 100; },
      cada(t) { if (!S.fired.u && t >= .05) { S.fired.u = 1; apuntar(S.yo, S.otro); try { useUlt(S.yo); } catch (e) { console.warn('ulti', e); } } },
      cam: null,
      dibujo(t) { titulo('DESPERTAR', 'la ulti de Javicubito', '#38c8ff', t, 4.6, 2.0); },
    },
    // Ejército de Lanzas completo en la plaza abierta
    ejercito: {
      dur: 8.6, char: 'javi',
      ini() { hora(17.6); escena(C, Math.PI / 2, 7); S.yo.awak = 25; },
      cada(t) {
        if (!S.fired.h && t >= .05) { S.fired.h = 1; apuntar(S.yo, S.otro); habilidad(S.yo, 'javiSpearArmy'); }
        try { mouse.left = t >= 3.6 && t < 3.75; } catch (e) { }
      },
      cam: null,
      dibujo(t) { texto('EJÉRCITO DE LANZAS', W / 2, H - 140, 74, Math.min(ease((t - .3) / .3), ease((2.6 - t) / .3)), '#38c8ff'); },
    },
    // la entrada de Redbird
    entrada_rb: {
      dur: 4.0, char: 'redbird',
      ini() { hora(12.5); escena(C, 0, 60); },   // el rival lejos: la entrada es solo suya
      cada(t) { if (!S.fired.i && t >= .05) { S.fired.i = 1; try { introStart(S.yo); } catch (e) { console.warn('intro', e); } } },
      cam: null,
      // cámara propia: primer plano del visor que se aleja y gira alrededor
      cam(t) {
        const p = S.yo.pos, y = S.yo.yaw, F = V(Math.sin(y), 0, Math.cos(y)), head = V(p.x, p.y + 1.55, p.z);
        if (t < 1.4) { const u = ease(t / 1.4); return [V(head.x + F.x * lerp(1.9, 2.8, u), head.y + lerp(.05, .25, u), head.z + F.z * lerp(1.9, 2.8, u)), V(head.x, head.y - u * .35, head.z), lerp(34, 46, u)]; }
        const a = y + (t - 1.4) * .55 + .0, r = lerp(2.4, 4.4, ease((t - 1.4) / 1.4));
        return [V(p.x + Math.sin(a) * r, p.y + lerp(1.8, 1.2, ease((t - 1.4) / 1.4)), p.z + Math.cos(a) * r), V(p.x, p.y + 1.15, p.z), 46];
      },
      sinAura: true,
      dibujo(t) { bandas(); presentacion('REDBIRD', 'VISOR CARMESÍ', '#d8263c', t - 1.4, 2.6, true); },
    },
    // Bombardeo Orbital (despertado)
    satelite: {
      dur: 4.4, char: 'redbird',
      ini() { hora(16.5); escena(C, Math.PI / 2, 8); S.yo.awak = 25; },
      cada(t) { if (!S.fired.h && t >= .1) { S.fired.h = 1; apuntar(S.yo, S.otro); habilidad(S.yo, 'rbSatellite'); } },
      cam: null,
      sinAura: true,
      dibujo(t) { texto('BOMBARDEO ORBITAL', W - 110, H - 130, 64, Math.min(ease((t - .2) / .3), ease((2.4 - t) / .3)), '#ff4a5e', 'right'); },
    },
    // Ojo del Cosmos (cinemática de Redbird)
    cosmos: {
      dur: 9.5, char: 'redbird',
      ini() { hora(17.6); escena(C, Math.PI / 2, 9); S.yo.awak = 25; },
      cada(t) { if (!S.fired.h && t >= .1) { S.fired.h = 1; apuntar(S.yo, S.otro); habilidad(S.yo, 'rbCosmos'); } },
      cam: null,
      sinAura: true,
      dibujo(t) { titulo('OJO DEL COSMOS', 'el poder máximo de Redbird', '#ff4a5e', t, .4, 2.2); },
    },
    // portada / miniatura: los dos juntos de frente a la cámara, al atardecer, con el Cristal de fondo (sin textos)
    portada: {
      dur: 2.0, char: null, sinAura: true,
      ini() {
        hora(17.7); escena(C, 0, 3);
        const javi = S.yo.ch.id === 'javi' ? S.yo : S.otro, rb = javi === S.yo ? S.otro : S.yo;
        javi.pos.set(C.x - 1.25, groundAt(C.x - 1.25, C.z), C.z); rb.pos.set(C.x + 1.25, groundAt(C.x + 1.25, C.z), C.z);
        javi.awak = 25; G.lockTarget = null;
      },
      cada() {
        const cp = V(C.x, 0, C.z + 4.6);
        for (const f of [S.yo, S.otro]) { f.vel.set(0, 0, 0); f.yaw = f.prevYaw = Math.atan2(cp.x - f.pos.x, cp.z - f.pos.z) + (f.ch.id === 'javi' ? -.25 : .25); }
      },
      cam() { return [V(C.x, .55, C.z + 4.6), V(C.x, 1.45, C.z - 2), 50]; },
    },
  };

  // ---------------------------------------------------------------- render y grabación
  function a1080() {
    try { GFX_CFG.drs = false; gfxApplyPreset('ultra', false, false); } catch (e) { }
    GFX.dynScale = 1; renderer.setPixelRatio(1); renderer.setSize(W, H, false);
    if (composer) { composer.setPixelRatio && composer.setPixelRatio(1); composer.setSize(W, H); }
    if (bloomPass && bloomPass.setSize) bloomPass.setSize(W / 2, H / 2);
    camera.aspect = W / H; camera.updateProjectionMatrix();
  }
  function pararBucle() { if (S.raf) return; const raf = S.raf = window.requestAnimationFrame; window.requestAnimationFrame = fn => (fn === loop ? 0 : raf(fn)); }
  function restaurar() {
    for (const f of [S.yo, S.otro]) if (f) f.guideCtl = null;
    try { mouse.left = false; } catch (e) { }
    if (S.raf) { window.requestAnimationFrame = S.raf; S.raf = null; requestAnimationFrame(loop); }
    try { gfxApplyPreset('ultra', true, false); applyDynamicScale(); } catch (e) { }
  }
  function empezar(nombre) {
    const c = CLIPS[nombre]; if (!c) throw new Error('no existe el clip ' + nombre);
    if (c.char && G.player.ch.id !== c.char) throw new Error('este clip se graba jugando con ' + c.char);
    pararBucle(); if (!S.yo) sesion(); a1080();
    S.clip = nombre; S.frame = 0; S.fired = {}; S.ft = performance.now();
    c.ini.call(c);
  }
  function paso(c) {
    const t = S.frame / FPS;
    for (let k = 0; k < SUB; k++) { try { c.cada && c.cada.call(c, t + k / SIM); } catch (e) { console.warn('cada', e); } vivos(); S.ft += STEP; loop(S.ft); }
    // el despertar genérico deja un cilindro y paneles transparentes que en cámara se ven como una caja rosa:
    // se anotan en el primer cuadro (antes de la habilidad) y se mantienen ocultos
    if (c.sinAura) {
      if (S.frame === 0) {
        S.ocultos = []; const p = S.yo.pos;
        scene.traverse(o => { if (!o.isMesh || !o.visible) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m || !m.transparent) return;
          let enModelo = false; for (let q = o.parent; q; q = q.parent) if (q === S.yo.model.root || q === S.otro.model.root) { enModelo = true; break; }
          if (enModelo && o.geometry.type !== 'CylinderGeometry') return;   // del cuerpo solo el cilindro del aura
          if (o.getWorldPosition(V(0, 0, 0)).distanceTo(p) < 2.4) S.ocultos.push(o); });
      }
      for (const o of S.ocultos || []) o.visible = false;
      if (S.yo.aura) S.yo.aura.visible = false;
    }
    const cm = c.cam && c.cam.call(c, t);
    if (cm) { camara(cm[0], cm[1], cm[2]); renderView(scene, camera); } else { camera.aspect = W / H; camera.updateProjectionMatrix(); renderMain(); }
    cx.drawImage(renderer.domElement, 0, 0, W, H);
    try { if (LC && LC.width) cx.drawImage(LC, 0, 0, W, H); } catch (e) { }
    try { c.dibujo && c.dibujo.call(c, t); } catch (e) { console.warn('dibujo', e); }
  }
  async function guardar(nombre, n) {
    const d = OC.toDataURL('image/jpeg', .92), b = atob(d.slice(d.indexOf(',') + 1)), u = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    const r = await fetch('/frame?p=trailer/clips/' + nombre + '/f' + String(n).padStart(5, '0') + '.jpg', { method: 'POST', body: new Blob([u], { type: 'image/jpeg' }) });
    if (!r.ok) throw new Error('no se pudo guardar ' + nombre + ' ' + n);
  }
  const API = {
    CLIPS, S, restaurar,
    // guarda un cuadro suelto en tamaño completo (sin textos si el clip no dibuja nada)
    async foto(nombre, n, ruta) {
      API.vista(nombre, n);
      const d = OC.toDataURL('image/jpeg', .95), b = atob(d.slice(d.indexOf(',') + 1)), u = new Uint8Array(b.length);
      for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
      const r = await fetch('/frame?p=' + ruta, { method: 'POST', body: new Blob([u], { type: 'image/jpeg' }) });
      return r.ok;
    },
    async grabar(nombre, msMax = 38000) {
      if (S.clip !== nombre) empezar(nombre);
      const c = CLIPS[nombre], N = Math.round(c.dur * FPS), t0 = performance.now();
      while (S.frame < N && performance.now() - t0 < msMax) { paso(c); await guardar(nombre, S.frame); S.frame++; }
      return S.frame >= N ? { clip: nombre, terminado: true, cuadros: N } : { clip: nombre, terminado: false, cuadro: S.frame, de: N };
    },
    vista(nombre, n, w = 560) {
      if (S.clip !== nombre) empezar(nombre);
      const c = CLIPS[nombre]; while (S.frame <= n) { paso(c); S.frame++; }
      const k = document.createElement('canvas'); k.width = w; k.height = Math.round(w * H / W);
      k.getContext('2d').drawImage(OC, 0, 0, k.width, k.height); return k.toDataURL('image/jpeg', .8);
    },
  };
  window.CINE = API;
})();
