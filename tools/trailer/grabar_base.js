/* =============================================================================
   PROBAR Y GRABAR LAS ANIMACIONES BASE (quieto, caminar, correr, de costado) DENTRO DEL JUEGO
   -----------------------------------------------------------------------------
   Solo en localhost, con una partida empezada (JUGAR SOLO):
     __ev(await (await fetch('tools/trailer/grabar_base.js?' + Date.now())).text());
     BASE.grabar('base', [ {t:0, teclas:['w']}, {t:2, teclas:[]} ], 4, {cam:'lado'});     -> trailer/_ulti/base_00000.jpg ...
     BASE.medir([...], 4)            cuánto patina el pie apoyado (en % de la velocidad) y si algún pie se hunde, sin grabar
   En cada paso del guion: teclas = las que quedan apretadas · shift = true/false (shift lock) · hacer(J, V) = cualquier cosa
   El reloj del juego corre al ritmo de la grabación, así sale sin tirones.
   ============================================================================= */
(function () {
  const W = 960, H = 540, FPS = 30, SIM = 60, STEP = 1000 / SIM;
  if (window.BASE && window.BASE.restaurar) try { window.BASE.restaurar(); } catch (e) { }
  const OC = document.createElement('canvas'); OC.width = W; OC.height = H; const cx = OC.getContext('2d');
  const R = { raf: window.requestAnimationFrame, st: window.setTimeout, ct: window.clearTimeout, now: performance.now.bind(performance) };
  const S = { ft: 0, cola: [], id: 1e6, on: false, fin: true, error: null, n: 0, res: null };
  const COD = { w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD', ' ': 'Space' }; let puestas = [];
  function reloj(on) {
    if (on) {
      window.requestAnimationFrame = fn => (fn === loop ? 0 : R.raf.call(window, fn)); performance.now = () => S.ft;
      window.setTimeout = (fn, ms = 0, ...a) => { const id = ++S.id; S.cola.push({ id, t: S.ft + (+ms || 0), fn, a }); return id; };
      window.clearTimeout = id => { S.cola = S.cola.filter(q => q.id !== id); if (id < 1e6) R.ct.call(window, id); };
    } else {
      window.requestAnimationFrame = R.raf; delete performance.now; window.setTimeout = R.st; window.clearTimeout = R.ct;
      for (const q of S.cola) R.st.call(window, q.fn, Math.max(0, q.t - S.ft), ...q.a); S.cola = [];
    }
  }
  function paso() {
    S.ft += STEP; WX.hour = 15.5; WX.mode = 'clear'; WX.rain = 0; if (G.player) G.player.capForce = 0;   // siempre la misma luz y sin lluvia (con lluvia Javi se pone la capucha)
    for (let k = 0; k < 50; k++) { S.cola.sort((a, b) => a.t - b.t); if (!S.cola.length || S.cola[0].t > S.ft) break; const q = S.cola.shift(); try { typeof q.fn === 'function' && q.fn(...q.a); } catch (e) { console.error(e); } }
    loop(S.ft);
  }
  const tecla = (k, on) => window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, code: COD[k] || 'Key' + k.toUpperCase(), bubbles: true, cancelable: true }));
  function teclas(l) { for (const k of puestas) if (!l.includes(k)) tecla(k, false); for (const k of l) if (!puestas.includes(k)) tecla(k, true); puestas = [...l]; }
  const _v = new THREE.Vector3();
  function pies(f) {   // centro de la suela y punto más bajo de cada pie, en el mundo
    f.model.root.updateMatrixWorld(true);
    return ['legR', 'legL'].map(k => { let lo = 1e9; const c = new THREE.Vector3(); for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) { _v.set(x / 16, -12 / 16, z / 16); f.model[k].localToWorld(_v); c.addScaledVector(_v, .25); lo = Math.min(lo, _v.y); } return { c, lo }; });
  }
  function camara(J, cam, t) {
    const p = J.pos, a = typeof cam === 'function' ? cam(J, t) : cam === 'frente' ? [.6, .9, 5.2] : cam === '34' ? [3.6, 1.5, 3.4] : cam === 'atras' ? [1.6, 1.9, -4.4] : [5.0, .55, .2];
    camera.position.set(p.x + a[0], p.y + .95 + a[1], p.z + a[2]); camera.up.set(0, 1, 0); camera.lookAt(p.x, p.y + .95, p.z); camera.fov = 34; camera.aspect = W / H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  }
  function preparar(o) {
    const J = G.player, V = G.fighters.find(q => q !== J && q.alive); let i = 0;
    for (const q of G.fighters) if (q !== J) { q.pos.set(150 + 4 * i++, 0, 150); q.hp = q.maxHp; }
    const c = o.lugar || [0, 0, 10]; J.pos.set(c[0], c[1], c[2]); J.vel.set(0, 0, 0); J.yaw = J.prevYaw = 0; cam.yaw = 0; J.hp = J.maxHp; J.awak = o.despierto ? 999 : 0; J.action = null; G.shiftLock = false;
    return [J, V];
  }
  async function correr(guion, seg, o, cadaPaso) {
    for (let i = 0; i < 160 && G.state !== 'play'; i++) await new Promise(r => R.st.call(window, r, 250));
    S.ft = R.now(); reloj(true); S.on = true; S.fin = false; S.error = null; S.n = 0;
    try {
      for (let i = 0; i < 60; i++) paso();
      const [J, V] = preparar(o); let g = 0; for (let i = 0; i < (o.antes || 20); i++) paso();
      for (let i = 0; i < seg * SIM && S.on; i++) {
        const t = i / SIM;
        while (g < guion.length && guion[g].t <= t + 1e-6) { const q = guion[g++]; if (q.teclas) teclas(q.teclas); if (q.shift != null) G.shiftLock = q.shift; if (q.hacer) q.hacer(J, V); }
        if (o.cadaCuadro) o.cadaCuadro(J, V, t);
        paso(); await cadaPaso(J, i, t); S.n = i;
        if (i % 12 === 0) await new Promise(r => R.st.call(window, r, 0));
      }
    } catch (e) { S.error = String(e && e.stack || e); }
    teclas([]); API.restaurar(); S.fin = true;
  }
  const API = {
    S, OC, pies,
    async grabar(nombre, guion, seg = 4, o = {}) {
      try { GFX_CFG.drs = false; gfxApplyPreset('ultra', false, false); } catch (e) { }
      GFX.dynScale = 1; renderer.setPixelRatio(1); renderer.setSize(W, H, false); if (composer) { composer.setPixelRatio && composer.setPixelRatio(1); composer.setSize(W, H); }
      await correr(guion, seg, o, async (J, i, t) => {
        if (i % (SIM / FPS)) return;
        camara(J, o.cam || 'lado', t); renderMain(); cx.filter = renderer.domElement.style.filter || 'none'; cx.drawImage(renderer.domElement, 0, 0, W, H); cx.filter = 'none';
        const d = OC.toDataURL('image/jpeg', .9), b = atob(d.slice(d.indexOf(',') + 1)), u = new Uint8Array(b.length); for (let k = 0; k < b.length; k++) u[k] = b.charCodeAt(k);
        const r = await fetch('/frame?p=trailer/_ulti/' + nombre + '_' + String(i / 2).padStart(5, '0') + '.jpg', { method: 'POST', body: new Blob([u], { type: 'image/jpeg' }) }); if (!r.ok) throw new Error('no se pudo guardar');
      });
      return API.estado();
    },
    async medir(guion, seg = 4, o = {}) {
      const L = []; let a = null;
      await correr(guion, seg, o, async (J, i, t) => {
        const p = pies(J), v = Math.hypot(J.vel.x, J.vel.z), y = J.pos.y, st = (J.bbState || '').replace('state:', ''), x = J.anim.x;
        const q = { t: +t.toFixed(3), st, v, lo: Math.min(p[0].lo, p[1].lo) - y, p, y, x: { ...x }, awak: J.awak, lanza: J.spearOut };
        if (a) { q.pat = p.map((k, j) => (k.lo - y < .035 && a.p[j].lo - a.y < .035) ? Math.hypot(k.c.x - a.p[j].c.x, k.c.z - a.p[j].c.z) * SIM : null); let m = 0, c = ''; for (const j of ['ix', 'iy', 'iz', 'tx', 'ty', 'tz', 'hx', 'hy', 'hz', 'alx', 'aly', 'alz', 'arx', 'ary', 'arz', 'llx', 'lly', 'llz', 'lrx', 'lry', 'lrz']) { const d = Math.abs(wrapA((x[j] || 0) - (a.x[j] || 0))); if (d > m) { m = d; c = j; } } q.salto = m * 57.3; q.canal = c; }
        L.push(q); a = q;
      });
      const por = {}; for (const q of L) { const k = por[q.st] || (por[q.st] = { n: 0, v: 0, pat: [], lo: 9, hi: -9, salto: 0 }); k.n++; k.v += q.v; k.lo = Math.min(k.lo, q.lo * 16); k.hi = Math.max(k.hi, q.lo * 16); if (q.salto > k.salto) { k.salto = q.salto; k.en = q.t + ' ' + q.canal; } if (q.pat) for (const z of q.pat) if (z != null) k.pat.push(z); }
      S.L = L; S.res = Object.fromEntries(Object.entries(por).map(([k, q]) => [k, { cuadros: q.n, vel: +(q.v / q.n).toFixed(2), patina: q.pat.length ? Math.round(100 * q.pat.reduce((s, z) => s + z, 0) / q.pat.length / Math.max(.1, q.v / q.n)) + '%' : '-', pieMasBajo: q.lo.toFixed(2) + '..' + q.hi.toFixed(2), salto: Math.round(q.salto) + '° en ' + q.en }]));
      return S.res;
    },
    estado() { return { n: S.n, fin: S.fin, error: S.error, res: S.res }; },
    restaurar() { if (Object.prototype.hasOwnProperty.call(performance, 'now')) { reloj(false); R.raf.call(window, loop); try { GFX_CFG.drs = true; applyDynamicScale(); window.dispatchEvent(new Event('resize')); } catch (e) { } } S.on = false; },
  };
  window.BASE = API;
})();
