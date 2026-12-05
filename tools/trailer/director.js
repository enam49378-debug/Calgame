/* =============================================================================
   TRÁILER DE GAMEPLAY DE CALFIGHT (pelea Javicubito vs Redbird)
   -----------------------------------------------------------------------------
   Una pelea "jugada": los dos personajes se manejan con los MISMOS controles que un
   jugador (moverse, correr, esquivar, combo, bloquear, habilidades, ulti) a través de
   f.guideCtl, con el objetivo fijado (G.lockTarget / ai.target) para que siempre se miren.
   La cámara es la del juego (vista de jugador con objetivo fijado).

   Cómo grabar (solo en localhost):
     1) python tools/dev-server.py 8767      (ruta /frame: guarda los cuadros en trailer/frames/)
     2) Abrir el juego con Javicubito: JUGAR → JUGAR SOLO → ¡JUGAR! → PELEAR
     3) Consola:  __ev(await (await fetch('tools/trailer/director.js?'+Date.now())).text())
                  await TRAILER.grabar(38000)   (repetir hasta { terminado: true })
        TRAILER.vista(n) dibuja el cuadro n sin guardar (para revisar)
     4) python tools/trailer/montar.py      → trailer/CalFight_gameplay.mp4 con música original
   El bucle propio del juego se detiene; el director avanza la simulación a 60 Hz fijos
   y guarda 30 cuadros por segundo a 1920×1080.
   ============================================================================= */
(function () {
  const W = 1920, H = 1080, FPS = 30, SIM = 60, STEP = 1000 / SIM, SUB = SIM / FPS;
  const old = window.TRAILER;
  if (old && old.restaurar) try { old.restaurar(); } catch (e) { }

  const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
  const LOGO = new Image(); LOGO.src = 'assets/calfight_logo.png';
  const OC = document.createElement('canvas'); OC.width = W; OC.height = H;
  const cx = OC.getContext('2d');
  const C = new V3(0, 0, 10);              // Plaza del Cristal (el Cristal Aurora de fondo)
  let javi = null, rb = null;
  const S = { frame: 0, ft: 0, raf: null, listo: false, fired: {}, carteles: [] };

  // ---------------------------------------------------------------- coreografía
  // [desde, hasta, quién (J/R), acción, dato]
  //   acercar d / alejar d: caminar o correr hasta quedar a d metros · rodear s: moverse de costado
  //   m1: mantener el combo (si está lejos, se acerca) · bloquear · esquivar s (dash de costado, una vez)
  //   hab clave: usar esa habilidad (una vez) · ulti (una vez) · clic (confirmar puntería)
  const PLAN = [
    [0.3, 1.9, 'J', 'acercar', 2.0], [0.3, 1.9, 'R', 'acercar', 2.0],
    [1.9, 3.7, 'J', 'm1'],
    [3.7, 4.7, 'J', 'acercar', 2.2], [3.6, 4.5, 'R', 'acercar', 2.4],
    [4.5, 6.4, 'R', 'm1'], [4.5, 6.0, 'J', 'bloquear'],
    [6.05, 6.3, 'J', 'esquivar', 1],
    [6.4, 8.0, 'J', 'm1'],
    [8.3, 8.4, 'R', 'hab', 'rbRecoilDive'],
    [9.0, 9.7, 'J', 'acercar', 5.0],
    [9.8, 9.9, 'R', 'hab', 'rbBeam'],
    [10.3, 10.5, 'J', 'esquivar', -1],
    [11.0, 12.0, 'J', 'acercar', 2.4],
    [12.0, 12.1, 'J', 'hab', 'lunge'],
    [13.6, 13.7, 'J', 'hab', 'whirl'],
    [14.3, 15.2, 'R', 'acercar', 3.0],
    [15.2, 16.0, 'R', 'acercar', 1.8],
    [16.0, 16.1, 'R', 'hab', 'rbVisorGrab'],
    [18.8, 19.8, 'J', 'alejar', 6.5],
    [20.0, 20.1, 'J', 'hab', 'spearThrow'],
    [21.0, 21.8, 'J', 'acercar', 4.5],
    [22.0, 22.1, 'J', 'hab', 'javiDive'],
    [23.2, 24.3, 'R', 'acercar', 5.0],
    [24.4, 24.5, 'R', 'hab', 'rbRicochet'],
    [25.4, 26.4, 'R', 'acercar', 4.0],
    [26.5, 26.6, 'J', 'ulti'],
    [30.6, 32.0, 'R', 'acercar', 3.6],
    [32.2, 32.3, 'J', 'hab', 'javiSpearArmy'],
    [35.6, 35.75, 'J', 'clic'],
  ];
  const TOTAL = 43.6, NFR = Math.round(TOTAL * FPS), FIN = 39.7;

  const vacio = () => ({ mx: 0, mz: 0, jump: false, dash: false, m1: false, block: false, skill: -1, ult: false, up: false });
  function control(f, t) {
    const quien = f === javi ? 'J' : 'R', o = f === javi ? rb : javi, c = vacio();
    const dx = o.pos.x - f.pos.x, dz = o.pos.z - f.pos.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
    for (let i = 0; i < PLAN.length; i++) {
      const p = PLAN[i];
      if (p[2] !== quien || t < p[0] || t >= p[1]) continue;
      const una = () => { if (S.fired[i]) return false; S.fired[i] = true; return true; };
      switch (p[3]) {
        case 'acercar': if (d > p[4]) { c.mx = ux; c.mz = uz; } break;
        case 'alejar': if (d < p[4]) { c.mx = -ux; c.mz = -uz; } break;
        case 'rodear': c.mx = -uz * p[4]; c.mz = ux * p[4]; break;
        case 'm1': if (d < 2.7) { c.m1 = true; if (!f.action) apuntar(f, o); } else { c.mx = ux; c.mz = uz; } break;
        case 'bloquear': c.block = true; break;
        case 'esquivar': if (una()) { c.dash = true; c.mx = -uz * p[4]; c.mz = ux * p[4]; } break;
        case 'hab': if (una()) { apuntar(f, o); cd0(f); const L = skillsOf(f), k = L.findIndex(s => s.k === p[4]); if (k >= 0) { c.skill = k; cartel(f, L[k].n); } } break;
        case 'ulti': if (una()) { apuntar(f, o); f.ult = 100; c.ult = true; cartel(f, 'ULTI · DESPERTAR'); } break;
        case 'clic': try { mouse.left = true; } catch (e) { } break;
      }
    }
    if (quien === 'J' && t >= 35.75) try { mouse.left = false; } catch (e) { }
    return c;
  }
  function apuntar(f, o) { f.yaw = f.prevYaw = Math.atan2(o.pos.x - f.pos.x, o.pos.z - f.pos.z); }
  function cd0(f) { if (f.cd) for (let i = 0; i < f.cd.length; i++) f.cd[i] = 0; }

  // ---------------------------------------------------------------- escena
  function prepararEscena() {
    javi = G.player;
    for (const f of [...G.fighters]) if (f !== javi) { try { f.dispose(); } catch (e) { } }
    G.fighters = [javi];
    rb = new Fighter({ name: 'Redbird', char: 'redbird' });
    G.fighters.push(rb);
    for (const f of [javi, rb]) { if (f.action) try { endAction(f); } catch (e) { } f.ragdoll = 0; f.vel.set(0, 0, 0); f.awak = 0; f.ult = 0; cd0(f); }
    javi.pos.set(C.x - 6, groundAt(C.x - 6, C.z), C.z);
    rb.pos.set(C.x + 6, groundAt(C.x + 6, C.z), C.z);
    javi.onGround = rb.onGround = true;
    javi.yaw = javi.prevYaw = Math.atan2(1, 0); rb.yaw = rb.prevYaw = Math.atan2(-1, 0);
    // los dos con su rival fijado: así siempre se miran (jugador: G.lockTarget; NPC: ai.target)
    G.lockTarget = rb;
    if (typeof cam !== 'undefined') cam.yaw = javi.yaw + Math.PI;
    if (rb.ai) rb.ai.target = javi;
    javi.guideCtl = (f) => { G.lockTarget = rb; return control(f, S.frame / FPS); };
    rb.guideCtl = (f) => { if (f.ai) f.ai.target = javi; return control(f, S.frame / FPS); };
    G.goal = 999; G.paused = false; G.over = false;
    try { if (window.PHYSICS) { window.PHYSICS.SLABS.a.length = 0; window.PHYSICS.DEB.a.length = 0; } destRestore(true); } catch (e) { }
  }
  function vivos() { for (const f of [javi, rb]) { f.hp = f.maxHp || f.hp0 || 100; f.alive = true; } }

  // ---------------------------------------------------------------- textos (mínimos: es gameplay)
  function cartel(f, txt) { const t = S.frame / FPS; for (const k of S.carteles) if (k.der === (f !== javi) && t - k.t0 < 1.8) k.t0 = t - 1.8; S.carteles.push({ t0: S.frame / FPS, txt, col: f === javi ? '#38c8ff' : '#ff4a5e', der: f !== javi }); }
  function dibujarCarteles(t) {
    for (const k of S.carteles) {
      const u = t - k.t0; if (u < 0 || u > 1.8) continue;
      const a = Math.min(ease(u / .18), ease((1.8 - u) / .3)), sl = (1 - ease(u / .18)) * (k.der ? 120 : -120);
      cx.save(); cx.globalAlpha = a; cx.textAlign = k.der ? 'right' : 'left';
      const x = k.der ? W - 90 : 90, y = H - 120;
      cx.fillStyle = k.col; cx.fillRect(k.der ? x - 520 + sl : x + sl, y + 14, 520, 7);
      cx.font = 'italic 900 54px "Chakra Petch", system-ui, sans-serif'; cx.lineWidth = 8; cx.strokeStyle = '#07080d'; cx.lineJoin = 'round';
      cx.strokeText(k.txt.toUpperCase(), x + sl, y); cx.fillStyle = '#ffffff'; cx.fillText(k.txt.toUpperCase(), x + sl, y);
      cx.restore();
    }
  }
  function logo(a, y, w) {
    if (a <= 0 || !LOGO.complete || !LOGO.naturalWidth) return;
    const h = w * LOGO.naturalHeight / LOGO.naturalWidth;
    cx.save(); cx.globalAlpha = a; cx.shadowColor = 'rgba(56,200,255,.7)'; cx.shadowBlur = 36;
    cx.drawImage(LOGO, W / 2 - w / 2, y - h / 2, w, h); cx.restore();
  }
  function texto(txt, y, size, a, col = '#ffffff') {
    if (a <= 0) return; cx.save(); cx.globalAlpha = a; cx.textAlign = 'center';
    cx.font = `italic 900 ${size}px "Chakra Petch", system-ui, sans-serif`; cx.lineWidth = Math.max(6, size / 8); cx.strokeStyle = '#07080d'; cx.lineJoin = 'round';
    cx.strokeText(txt, W / 2, y); cx.fillStyle = col; cx.fillText(txt, W / 2, y); cx.restore();
  }
  function encima(t) {
    // arranque: negro → juego, con el logo un momento
    if (t < .7) { cx.fillStyle = `rgba(0,0,0,${1 - t / .7})`; cx.fillRect(0, 0, W, H); }
    logo(Math.min(ease((t - .2) / .5), ease((2.6 - t) / .5)), H * .40, 760);
    dibujarCarteles(t);
    // cierre: oscurece, logo y link
    if (t >= FIN) {
      const u = t - FIN;
      cx.fillStyle = `rgba(5,10,24,${Math.min(.72, u / .6 * .72)})`; cx.fillRect(0, 0, W, H);
      logo(ease((u - .2) / .5), H * .36, 780);
      texto('JUEGA GRATIS EN TU NAVEGADOR', H * .66, 66, ease((u - .7) / .4));
      texto('calfight.vercel.app', H * .77, 62, ease((u - 1.1) / .4), '#ffd400');
      if (u > 3.2) { cx.fillStyle = `rgba(0,0,0,${Math.min(1, (u - 3.2) / .7)})`; cx.fillRect(0, 0, W, H); }
    }
  }

  // ---------------------------------------------------------------- render a 1080p y grabación
  function a1080() {
    try { GFX_CFG.drs = false; gfxApplyPreset('ultra', false, false); } catch (e) { }
    GFX.dynScale = 1;
    renderer.setPixelRatio(1); renderer.setSize(W, H, false);
    if (composer) { composer.setPixelRatio && composer.setPixelRatio(1); composer.setSize(W, H); }
    if (bloomPass && bloomPass.setSize) bloomPass.setSize(W / 2, H / 2);
    camera.aspect = W / H; camera.updateProjectionMatrix();
  }
  function pararBucleDelJuego() {
    if (S.raf) return;
    const raf = S.raf = window.requestAnimationFrame;
    window.requestAnimationFrame = fn => (fn === loop ? 0 : raf(fn));
  }
  function restaurar() {
    if (javi) javi.guideCtl = null; if (rb) rb.guideCtl = null;
    try { mouse.left = false; } catch (e) { }
    if (S.raf) { window.requestAnimationFrame = S.raf; S.raf = null; requestAnimationFrame(loop); }
    try { gfxApplyPreset('ultra', true, false); applyDynamicScale(); } catch (e) { }
  }
  function paso() {
    for (let k = 0; k < SUB; k++) { vivos(); S.ft += STEP; loop(S.ft); }
    camera.aspect = W / H; camera.updateProjectionMatrix();
    renderMain();
    cx.drawImage(renderer.domElement, 0, 0, W, H);
    try { if (LC && LC.width) cx.drawImage(LC, 0, 0, W, H); } catch (e) { }
    encima(S.frame / FPS);
  }
  async function guardar(n) {
    // toDataURL es síncrono: toBlob se frena mucho cuando la pestaña está oculta
    const d = OC.toDataURL('image/jpeg', .92), b = atob(d.slice(d.indexOf(',') + 1)), u = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    const blob = new Blob([u], { type: 'image/jpeg' });
    const r = await fetch('/frame?p=trailer/frames/f' + String(n).padStart(5, '0') + '.jpg', { method: 'POST', body: blob });
    if (!r.ok) throw new Error('no se pudo guardar el cuadro ' + n);
  }
  const API = {
    TOTAL, NFR, S, PLAN,
    preparar() { pararBucleDelJuego(); prepararEscena(); a1080(); S.frame = 0; S.fired = {}; S.carteles = []; S.ft = performance.now(); S.listo = true; return { segundos: TOTAL, cuadros: NFR }; },
    async grabar(msMax = 38000) {
      if (!S.listo) API.preparar();
      const t0 = performance.now();
      while (S.frame < NFR && performance.now() - t0 < msMax) { paso(); await guardar(S.frame); S.frame++; }
      if (S.frame >= NFR) { restaurar(); return { terminado: true, cuadros: S.frame }; }
      return { terminado: false, cuadro: S.frame, de: NFR, seg: +(S.frame / FPS).toFixed(1) };
    },
    vista(n, w = 560) {
      if (!S.listo) API.preparar();
      while (S.frame <= n) { paso(); S.frame++; }
      const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * H / W);
      c.getContext('2d').drawImage(OC, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', .8);
    },
    // datos para revisar que se miren: diferencia entre hacia dónde mira cada uno y hacia dónde está el rival (grados)
    mirada() { const d = (a, b) => { const y = Math.atan2(b.pos.x - a.pos.x, b.pos.z - a.pos.z); let e = Math.abs(((a.yaw - y + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI); return Math.round(e * 57.3); }; return { javi: d(javi, rb), redbird: d(rb, javi), dist: +Math.hypot(rb.pos.x - javi.pos.x, rb.pos.z - javi.pos.z).toFixed(1) }; },
    restaurar,
  };
  window.TRAILER = API;
})();
