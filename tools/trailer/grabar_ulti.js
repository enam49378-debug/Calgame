/* =============================================================================
   GRABAR UNA CINEMÁTICA DEL JUEGO (Caída Libre de Javi) cuadro por cuadro, sin tirones
   -----------------------------------------------------------------------------
   Solo en localhost, con una partida empezada con Javicubito (JUGAR SOLO):
     __ev(await (await fetch('tools/trailer/grabar_ulti.js?' + Date.now())).text());
     ULTI.empezar();            // graba solo; ULTI.estado() dice por dónde va
   Los cuadros quedan en trailer/_ulti/ y se juntan con:
     mv trailer/_ulti/sonido.wav.jpg trailer/_ulti/sonido.wav     (el sonido del juego, ya mezclado)
     ffmpeg -framerate 30 -i trailer/_ulti/f%05d.jpg -i trailer/_ulti/sonido.wav -c:a aac -b:a 160k -c:v libx264 -crf 20 -pix_fmt yuv420p salida.mp4
   El reloj del juego (performance.now y setTimeout) corre al ritmo de la grabación, así los impact frames
   y la cámara lenta salen igual que jugando. Los botones de la secuencia se aprietan solos.
   ============================================================================= */
(function () {
  const W = 1280, H = 720, FPS = 30, SIM = 60, STEP = 1000 / SIM, SUB = SIM / FPS;
  if (window.ULTI && window.ULTI.restaurar) try { window.ULTI.restaurar(); } catch (e) { }
  const OC = document.createElement('canvas'); OC.width = W; OC.height = H;
  const cx = OC.getContext('2d');
  const R = { raf: window.requestAnimationFrame, st: window.setTimeout, ct: window.clearTimeout, now: performance.now.bind(performance) };
  const S = { n: 0, ft: 0, on: false, fin: false, error: null, cola: [], id: 1e6, apretada: '', ms: 0 };
  let J = null, V = null;

  function reloj(on) {
    if (on) {
      window.requestAnimationFrame = fn => (fn === loop ? 0 : R.raf.call(window, fn));
      performance.now = () => S.ft;
      window.setTimeout = (fn, ms = 0, ...a) => { const id = ++S.id; S.cola.push({ id, t: S.ft + (+ms || 0), fn, a }); return id; };
      window.clearTimeout = id => { S.cola = S.cola.filter(q => q.id !== id); if (id < 1e6) R.ct.call(window, id); };
    } else {
      window.requestAnimationFrame = R.raf; delete performance.now; window.setTimeout = R.st; window.clearTimeout = R.ct;
      for (const q of S.cola) R.st.call(window, q.fn, Math.max(0, q.t - S.ft), ...q.a); S.cola = [];
    }
  }
  function vencidos() {
    for (let k = 0; k < 50; k++) {
      S.cola.sort((a, b) => a.t - b.t); if (!S.cola.length || S.cola[0].t > S.ft) return;
      const q = S.cola.shift(); try { typeof q.fn === 'function' && q.fn(...q.a); } catch (e) { console.error(e); }
    }
  }
  function tamano() {
    try { GFX_CFG.drs = false; gfxApplyPreset('ultra', false, false); } catch (e) { }   // sin guardar: que la calidad automática no baje mientras graba
    GFX.dynScale = 1; renderer.setPixelRatio(1); renderer.setSize(W, H, false);
    if (composer) { composer.setPixelRatio && composer.setPixelRatio(1); composer.setSize(W, H); }
    camera.aspect = W / H; camera.updateProjectionMatrix();
  }
  // lo que el juego dibuja con HTML por encima del 3D: viñeta de impacto, destello y botón de la secuencia
  function encima() {
    for (const el of document.body.children) {
      const z = el.style && el.style.zIndex;
      if (el.tagName === 'CANVAS' && z === '57' && el.width && el.style.display !== 'none') { cx.globalAlpha = +(el.style.opacity || 1); cx.drawImage(el, 0, 0, W, H); cx.globalAlpha = 1; }
      if (el.tagName === 'DIV' && z === '58' && +el.style.opacity > .01) { cx.globalAlpha = +el.style.opacity; cx.fillStyle = el.style.backgroundColor || '#fff'; cx.fillRect(0, 0, W, H); cx.globalAlpha = 1; }
    }
    cx.fillStyle = '#000'; cx.fillRect(0, 0, W, 54); cx.fillRect(0, H - 54, W, 54);
    const q = document.getElementById('jqte');
    if (q && q.style.display === 'flex') {
      const letra = q.querySelector('.jq-k span').textContent, c = q.querySelector('.jq-c'), k = 1 - (+c.getAttribute('stroke-dashoffset') || 0) / 352;
      cx.save(); cx.translate(W / 2, H * .73); cx.lineWidth = 8; cx.strokeStyle = 'rgba(255,255,255,.2)'; cx.beginPath(); cx.arc(0, 0, 58, 0, 7); cx.stroke();
      cx.strokeStyle = c.getAttribute('stroke') || '#5fd0ff'; cx.beginPath(); cx.arc(0, 0, 58, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); cx.stroke();
      cx.fillStyle = S.apretada === letra + S.qi ? '#1f9d55' : 'rgba(12,16,28,.85)'; cx.fillRect(-36, -36, 72, 72); cx.strokeStyle = '#fff'; cx.lineWidth = 4; cx.strokeRect(-36, -36, 72, 72);
      cx.fillStyle = '#fff'; cx.font = 'italic 900 46px "Chakra Petch", system-ui, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(letra, 0, 3); cx.restore();
      if (!API.fallar && 1 - k < .42 && S.apretada !== letra + S.qi) {   // ULTI.fallar = true: no aprieta ninguno (para probar el final sin K.O.)
        S.apretada = letra + S.qi; const m = { key: letra.toLowerCase(), code: 'Key' + letra.toUpperCase(), bubbles: true, cancelable: true };
        window.dispatchEvent(new KeyboardEvent('keydown', m)); window.dispatchEvent(new KeyboardEvent('keyup', m));
      }
    } else if (S.apretada) { S.apretada = ''; S.qi = (S.qi || 0) + 1; }
  }
  // sonido: se anota cada sonido que el juego manda a tocar (con su volumen y paneo) y al final se mezcla todo en un .wav
  const SON = { on: false, t0: 0, l: [], conn: AudioNode.prototype.connect, bst: AudioBufferSourceNode.prototype.start, ost: OscillatorNode.prototype.start };
  function oidos(on) {
    SON.on = on; if (!on) { AudioNode.prototype.connect = SON.conn; AudioBufferSourceNode.prototype.start = SON.bst; if (AC) delete AC.state; return; }
    SON.l = []; try { initAudio(); Object.defineProperty(AC, 'state', { get: () => 'running', configurable: true }); } catch (e) { }
    AudioNode.prototype.connect = function (d, ...a) { this.__a = d; return SON.conn.call(this, d, ...a); };
    AudioBufferSourceNode.prototype.start = function (w = 0, o = 0, ...r) {
      if (this.context === AC && this.buffer) {
        let n = this.__a, g = 1, p = 0, k = 0; const f = [];
        while (n && k++ < 6 && n !== AC.destination) { if (n instanceof GainNode && !n.__bus) g *= n === master ? 1 : (n.__env || n.gain.value); if (n instanceof StereoPannerNode) p = n.pan.value; if (n instanceof BiquadFilterNode) f.push([n.type, n.frequency.value, n.Q.value]); n = n.__a; if (n === master) break; }
        SON.l.push({ t: (S.ft - SON.t0) / 1000 + Math.max(0, w ? w - AC.currentTime : 0), b: this.buffer, g, p, f, o, rate: this.playbackRate.value, loop: this.loop, corto: this.buffer === NB });
      }
      return SON.bst.call(this, w, o, ...r);
    };
  }
  async function mezclar(dur) {
    const C = new OfflineAudioContext(2, Math.ceil(dur * 44100), 44100), cmp = C.createDynamicsCompressor(); cmp.threshold.value = -12; cmp.knee.value = 10; cmp.ratio.value = 5; cmp.attack.value = .004; cmp.release.value = .16; SON.conn.call(cmp, C.destination);
    let n = 0;
    for (const q of SON.l) {
      if (q.corto || q.loop || q.t < 0 || q.t >= dur) continue;   // ruido sintetizado y bucles de ambiente quedan afuera
      const s = C.createBufferSource(), g = C.createGain(), p = C.createStereoPanner(); s.buffer = q.b; s.playbackRate.value = q.rate; g.gain.value = Math.min(1.6, q.g); p.pan.value = q.p; let u = s;
      for (const f of q.f) { const b = C.createBiquadFilter(); b.type = f[0]; b.frequency.value = f[1]; b.Q.value = f[2]; SON.conn.call(u, b); u = b; }
      SON.conn.call(u, g); SON.conn.call(g, p); SON.conn.call(p, cmp); SON.bst.call(s, q.t, q.o || 0); n++;
    }
    const B = await C.startRendering(), L = B.getChannelData(0), D = B.getChannelData(1), v = new DataView(new ArrayBuffer(44 + L.length * 4)), t = (o, x) => { for (let i = 0; i < x.length; i++) v.setUint8(o + i, x.charCodeAt(i)); };
    t(0, 'RIFF'); v.setUint32(4, 36 + L.length * 4, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, 44100, true); v.setUint32(28, 176400, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, L.length * 4, true);
    let pico = 0; for (let i = 0; i < L.length; i++) { pico = Math.max(pico, Math.abs(L[i]), Math.abs(D[i])); v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, D[i])) * 32767, true); }
    const r = await fetch('/frame?p=trailer/_ulti/sonido.wav.jpg', { method: 'POST', body: new Blob([v.buffer]) });   // la ruta /frame solo acepta .jpg/.png: después se le cambia el nombre
    return { sonidos: n, pico: +pico.toFixed(2), ok: r.ok };
  }
  function cuadro() {
    if (API.hora != null && Math.abs(WX.hour - API.hora) > .05) { WX.hour = API.hora; WX.mode = 'clear'; }
    for (let k = 0; k < SUB; k++) { S.ft += STEP; vencidos(); loop(S.ft); }
    camera.aspect = W / H; camera.updateProjectionMatrix(); renderMain();
    cx.filter = renderer.domElement.style.filter || 'none'; cx.drawImage(renderer.domElement, 0, 0, W, H); cx.filter = 'none';
    try { if (LC && LC.width) cx.drawImage(LC, 0, 0, W, H); } catch (e) { }
    encima();
  }
  const guardar = n => guardarEn('trailer/_ulti/f' + String(n).padStart(5, '0') + '.jpg');
  async function guardarEn(ruta) {
    const d = OC.toDataURL('image/jpeg', .9), b = atob(d.slice(d.indexOf(',') + 1)), u = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    const r = await fetch('/frame?p=' + ruta, { method: 'POST', body: new Blob([u], { type: 'image/jpeg' }) });
    if (!r.ok) throw new Error('no se pudo guardar ' + ruta);
  }
  const API = {
    S, OC, hora: 15.5,   // hora fija del mapa mientras graba (null = la que toque)
    // congela en el segundo t de la cinemática (para mirar): después ULTI.foto('nombre') y ULTI.restaurar()
    async ir(t) { S.hasta = t; await API.empezar(30, 1e9); return API.estado(); },
    // sigue la que está corriendo hasta el segundo t y vuelve a congelar
    async seguir(t) {
      J = G.player; V = G.fighters.find(o => o !== J && o.choreTrack); S.ft = performance.now(); S.on = true; S.fin = false; if (!Object.prototype.hasOwnProperty.call(performance, 'now')) { reloj(true); tamano(); }
      for (let n = 0; n < 900 && (J.choreTime || 0) < t; n++) { cuadro(); S.n++; if (n % 8 === 0) await new Promise(r => R.st.call(window, r, 0)); }
      S.fin = true; return API.estado();
    },
    async foto(nombre) { const g = guardarEn; await g('trailer/_ulti/' + nombre + '.jpg'); },
    dibujar(pos, mira, fov = 50) { camera.position.set(...pos); camera.up.set(0, 1, 0); camera.lookAt(...mira); camera.fov = fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); renderer.render(scene, camera); cx.drawImage(renderer.domElement, 0, 0, W, H); },
    async empezar(seg = 25, guardarCada = 1) {
      // el juego baja los datos de la cinemática unos segundos después de empezar: sin ellos correría la versión de emergencia
      for (let i = 0; i < 80 && !performance.getEntriesByType('resource').some(e => e.name.includes('caida_libre.json') && e.responseEnd > 0); i++) await new Promise(r => R.st.call(window, r, 250));
      // y que termine la entrada del personaje
      for (let i = 0; i < 160 && G.state !== 'play'; i++) await new Promise(r => R.st.call(window, r, 250));   // la carga usa el reloj de verdad
      S.ft = R.now(); reloj(true);
      for (let i = 0; i < 900 && (G.time < 7 || G.player.action); i++) { S.ft += STEP; vencidos(); loop(S.ft); if (i % 30 === 0) await new Promise(r => R.st.call(window, r, 0)); }
      J = G.player; V = G.fighters.find(o => o !== J && o.alive && (!o.model || !o.model.skinModelo));
      const c = new V3(0, 0, 10); let i = 0;
      for (const o of G.fighters) if (o !== J && o !== V) { o.pos.set(150 + 4 * i++, 0, 150); o.hp = o.maxHp; }
      J.pos.copy(c); J.yaw = 0; J.vel.set(0, 0, 0); J.awak = 999; V.pos.set(c.x, c.y, c.z + 1.2); V.yaw = Math.PI; V.vel.set(0, 0, 0);
      for (const o of [J, V]) { o.hp = o.maxHp || 100; o.alive = true; o.ragdoll = 0; }
      S.n = 0; S.fin = false; S.error = null; S.qi = 0; S.on = true; reloj(true); tamano();
      const t0 = R.now();
      try {
        SON.t0 = S.ft; oidos(true);
        cuadro(); J.yaw = 0; V.pos.set(J.pos.x, J.pos.y, J.pos.z + 1.2);
        const D = CHORE.javiEdificio; API.arma = !!D; D.run.call(D, J, V);
        for (let n = 0; n < seg * FPS && S.on; n++) { cuadro(); if (S.hasta != null) { if ((J.choreTime || 0) >= S.hasta) { S.hasta = null; S.ms = R.now() - t0; S.fin = true; return; } if (n % 8 === 0) await new Promise(r => R.st.call(window, r, 0)); } else if (n % guardarCada === 0) await guardar(n / guardarCada | 0); S.n = n; }
      } catch (e) { S.error = String(e && e.stack || e); }
      oidos(false); try { if (guardarCada < 1e6) S.sonido = await mezclar(S.n / FPS + .1); } catch (e) { S.sonido = String(e); }
      S.ms = R.now() - t0; S.fin = true; API.restaurar();
    },
    estado() { return { cuadro: S.n, seg: +(S.n / FPS).toFixed(1), fin: S.fin, error: S.error, chore: J && +(J.choreTime || 0).toFixed(2), caraJ: J && J._faceSt, caraV: V && V._faceSt, lanza: J && J.spearOut, vivaV: V && V.alive, ms: Math.round(S.ms), sonido: S.sonido, anotados: SON.l.length }; },
    restaurar() { if (performance.now !== undefined && Object.prototype.hasOwnProperty.call(performance, 'now')) { reloj(false); R.raf.call(window, loop); try { GFX_CFG.drs = true; applyDynamicScale(); window.dispatchEvent(new Event('resize')); } catch (e) { } } S.on = false; },
  };
  window.ULTI = API;
})();
