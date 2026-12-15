/* Sonidos de la interfaz del tema "Boceto" (va con css/ui_boceto.css y js/ui/transiciones.js).
   Todo es síntesis propia (sin archivos), pero hecha como en el diseño de sonido de juegos:
   - cada sonido se arma en capas: transiente (el "clic", empieza en la primera muestra), cuerpo y cola;
   - materiales reales por síntesis modal: plástico de botón (parciales inarmónicos), madera de marimba (1 : 3,93 : 9,24),
     papel (crujidos granulares: cientos de micro-chasquidos al azar, no ruido plano), sello (golpe grave + papel);
   - los botones suenan "presionar + soltar" (dos clics, como un interruptor de verdad);
   - una sala chica de reverb, saturación suave y EQ comunes a todos: suenan como una misma familia;
   - se renderizan una vez a buffers (OfflineAudioContext), se normalizan a un volumen fijo y se tocan con una
     variación chica de tono para que nunca suenen idénticos.
   Volumen: el de "Sonidos del juego" (window.CF_AUDIO_JUEGO en game.js). Uso: CF_SONIDO_UI.tocar('nombre'). */
(function () {
  const J = () => window.CF_AUDIO_JUEGO;
  const activo = () => !!(document.body && document.body.classList.contains('cf-beta') && (!window.CF_BETA || CF_BETA.on));
  const SR = 44100;
  let BUF = null, renderizando = false, salida = null, ultimo = {};

  // ---------------------------------------------------------------- utilidades de síntesis (dentro de un OfflineAudioContext)
  function crearKit(o) {
    // cadena común: EQ (corte de graves + aire) → saturación suave → salida, y envío a una sala corta
    const hp = o.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 70;
    const aire = o.createBiquadFilter(); aire.type = 'highshelf'; aire.frequency.value = 7000; aire.gain.value = 2.5;
    const sat = o.createWaveShaper(); const k = 1.6, n = 1024, cur = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; cur[i] = Math.tanh(k * x) / Math.tanh(k); }
    sat.curve = cur; sat.oversample = '2x';
    hp.connect(aire); aire.connect(sat); sat.connect(o.destination);
    // sala: respuesta al impulso generada (ruido estéreo con caída exponencial y más oscura al final)
    const largo = Math.floor(SR * .55), ir = o.createBuffer(2, largo, SR);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < largo; i++) { const t = i / SR, a = Math.exp(-t / .11); lp += ((Math.random() * 2 - 1) - lp) * (0.55 - .45 * (i / largo)); d[i] = lp * a * (i < 40 ? i / 40 : 1); } }
    const conv = o.createConvolver(); conv.buffer = ir;
    const ret = o.createGain(); ret.gain.value = 1; conv.connect(ret); ret.connect(hp);
    const ruido = o.createBuffer(1, SR, SR); { const d = ruido.getChannelData(0); for (let i = 0; i < SR; i++) d[i] = Math.random() * 2 - 1; }
    const K = { o, ruido };
    // cada voz va a la cadena seca y manda algo a la sala
    K.voz = (pan = 0, rev = .12) => {
      const g = o.createGain(); const p = o.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(hp);
      const s = o.createGain(); s.gain.value = rev; p.connect(s); s.connect(conv); return g;
    };
    // parciales que decaen (síntesis modal): [relación, amplitud, caída en s]
    K.modal = (t, f, parciales, vol, pan = 0, rev = .12) => {
      const out = K.voz(pan, rev);
      const nyq = o.sampleRate / 2 - 50;
      for (const [r, a, dec] of parciales) {
        if (f * r >= nyq) continue;   // por encima de Nyquist no se oye y el navegador avisa en la consola
        const os = o.createOscillator(); os.frequency.value = f * r; const g = o.createGain();
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * a, t + .0008); g.gain.exponentialRampToValueAtTime(.0001, t + dec * 6);
        os.connect(g); g.connect(out); os.start(t); os.stop(t + dec * 6 + .01);
      }
    };
    // ruido filtrado con envolvente (aire, swish). El filtro puede barrer y el pan moverse
    K.ruido = (t, dur, { tipo = 'bandpass', f0 = 3000, f1 = f0, q = 1, vol = .3, at = .001, pan = 0, pan1 = pan, rev = .12, curva = 'exp' } = {}) => {
      const s = o.createBufferSource(); s.buffer = ruido; s.loop = true;
      const f = o.createBiquadFilter(); f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      const g = o.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + at);
      if (curva === 'exp') g.gain.exponentialRampToValueAtTime(.0001, t + dur); else g.gain.linearRampToValueAtTime(0, t + dur);
      const out = K.voz(pan, rev); const p = o.createStereoPanner(); p.pan.setValueAtTime(pan, t); if (pan1 !== pan) p.pan.linearRampToValueAtTime(pan1, t + dur);
      s.connect(f); f.connect(g); g.connect(p); p.connect(out); s.start(t, Math.random() * .5); s.stop(t + dur + .01);
    };
    // papel: crujidos granulares (micro-chasquidos al azar filtrados, con densidad y brillo variables)
    K.papel = (t, dur, { dens = 900, f = 3800, q = .9, vol = .35, pan = 0, rev = .1, forma = 'campana' } = {}) => {
      const out = K.voz(pan, rev); const bp = o.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; bp.connect(out);
      const nG = Math.floor(dens * dur);
      for (let i = 0; i < nG; i++) {
        const u = Math.random(), tt = t + u * dur;
        const env = forma === 'campana' ? Math.sin(Math.PI * u) : forma === 'sube' ? u : 1 - u;
        const gr = o.createBufferSource(); gr.buffer = ruido; const g = o.createGain(); const L = .0006 + Math.random() * .0025;
        const a = vol * env * (Math.random() < .12 ? 1 : .25 + Math.random() * .4);
        g.gain.setValueAtTime(a, tt); g.gain.exponentialRampToValueAtTime(.0001, tt + L);
        gr.connect(g); g.connect(bp); gr.start(tt, Math.random() * .9); gr.stop(tt + L + .002);
      }
    };
    // golpe grave (cuerpo de sello / madera)
    K.golpe = (t, f = 110, dec = .08, vol = .5, rev = .1) => {
      const out = K.voz(0, rev); const os = o.createOscillator(); os.type = 'sine';
      os.frequency.setValueAtTime(f * 1.8, t); os.frequency.exponentialRampToValueAtTime(f, t + .02);
      const g = o.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .001); g.gain.exponentialRampToValueAtTime(.0001, t + dec * 5);
      os.connect(g); g.connect(out); os.start(t); os.stop(t + dec * 5 + .01);
    };
    // transiente: chasquido de 1-3 ms (lo que da el "clic")
    K.clic = (t, f = 4500, vol = .6, pan = 0) => K.ruido(t, .004, { tipo: 'bandpass', f0: f, q: .7, vol, at: .0003, pan, rev: .05 });
    // materiales
    K.plastico = (t, f, vol, pan = 0) => K.modal(t, f, [[1, 1, .012], [2.41, .5, .008], [3.87, .3, .005], [5.3, .15, .004]], vol, pan, .08);
    K.marimba = (t, f, vol, pan = 0, rev = .2) => { K.modal(t, f, [[1, 1, .09], [3.93, .32, .035], [9.24, .1, .012]], vol, pan, rev); K.clic(t, 3200, vol * .5, pan); };
    K.cristal = (t, f, vol, pan = 0) => K.modal(t, f, [[1, 1, .16], [2.76, .35, .08], [5.4, .15, .04], [8.93, .06, .02]], vol, pan, .28);
    return K;
  }

  // ---------------------------------------------------------------- recetas (t = 0 es el ataque, sin silencio antes)
  // nivel = volumen final (pico normalizado) de cada sonido
  const RECETAS = {
    hover:      { dur: .16, nivel: .27, var: 4, f: K => { K.clic(0, 5800, .45); K.plastico(0, 2500 * (.96 + Math.random() * .08), .22); K.ruido(0, .02, { tipo: 'highpass', f0: 8000, q: .5, vol: .06, rev: .04 }); } },
    click:      { dur: .3, nivel: .62, var: 4, f: K => {
      const f = 980 * (.96 + Math.random() * .08);
      K.clic(0, 3900, .9); K.plastico(0, f, .5); K.golpe(0, 150, .03, .42, .05); K.ruido(0, .012, { tipo: 'lowpass', f0: 1800, q: .5, vol: .25, rev: .04 });            // presionar
      K.clic(.048, 5200, .35); K.plastico(.048, f * 1.12, .2);                                   // soltar
    } },
    pestana:    { dur: .4, nivel: .55, f: K => {
      K.papel(0, .11, { dens: 1600, f: 4200, vol: .5, forma: 'baja', pan: -.15 });
      K.ruido(0, .14, { f0: 1600, f1: 5200, q: .7, vol: .28, at: .01, pan: -.35, pan1: .35 });
      K.clic(0, 5000, .5); K.plastico(.01, 2200, .18);
    } },
    elegir:     { dur: .9, nivel: .72, f: K => {
      K.golpe(0, 92, .07, .9, .12); K.ruido(0, .05, { tipo: 'lowpass', f0: 900, q: .6, vol: .6 }); K.papel(0, .045, { dens: 2500, f: 2600, vol: .6, forma: 'baja' });
      K.marimba(.03, 523.25, .45, -.1); K.marimba(.06, 783.99, .28, .15);
    } },
    confirmar:  { dur: 1.1, nivel: .78, f: K => {
      K.clic(0, 4200, .8); K.golpe(0, 140, .04, .5);
      K.marimba(0, 783.99, .5, -.15); K.marimba(.085, 1174.66, .5, .15); K.cristal(.085, 2349.3, .12, .3);
      K.ruido(.02, .35, { f0: 2500, f1: 7000, q: .5, vol: .08, at: .05, rev: .3 });
    } },
    volver:     { dur: .8, nivel: .62, f: K => { K.clic(0, 3800, .6); K.marimba(0, 1174.66, .42, .15); K.marimba(.08, 783.99, .4, -.15); K.golpe(.08, 120, .03, .3); } },
    on:         { dur: .35, nivel: .55, f: K => { K.clic(0, 5200, .8); K.plastico(0, 1500, .4); K.clic(.035, 6000, .4); K.cristal(.035, 1760, .14); } },
    off:        { dur: .35, nivel: .5, f: K => { K.clic(0, 4000, .8); K.plastico(0, 1250, .4); K.clic(.035, 4600, .35); K.plastico(.035, 980, .2); } },
    muesca:     { dur: .08, nivel: .26, var: 3, f: K => { K.clic(0, 7000, .7); K.plastico(0, 2700 * (.96 + Math.random() * .08), .3); } },
    abrir:      { dur: .9, nivel: .66, f: K => {
      K.papel(0, .24, { dens: 1300, f: 3600, vol: .45, forma: 'sube', pan: -.2 });
      K.ruido(0, .26, { tipo: 'bandpass', f0: 600, f1: 3400, q: .6, vol: .32, at: .06, pan: -.3, pan1: .2, curva: 'lin' });
      K.golpe(.2, 120, .05, .55); K.papel(.2, .04, { dens: 3000, f: 2400, vol: .5, forma: 'baja' }); K.marimba(.21, 659.25, .2, .1);
    } },
    cerrar:     { dur: .7, nivel: .56, f: K => {
      K.ruido(0, .2, { f0: 3400, f1: 600, q: .6, vol: .3, at: .02, pan: .2, pan1: -.2, curva: 'lin' });
      K.papel(0, .16, { dens: 1300, f: 3200, vol: .4, forma: 'baja' }); K.golpe(.15, 105, .045, .5); K.papel(.15, .035, { dens: 2800, f: 2200, vol: .45, forma: 'baja' });
    } },
    barrido:    { dur: 1.7, nivel: .9, f: K => {
      // whoosh en dos capas (cuerpo grave + aire agudo) que cruza de izquierda a derecha con forma de campana
      K.ruido(0, .55, { f0: 300, f1: 1800, q: .8, vol: .55, at: .32, pan: -.85, pan1: .5, curva: 'lin', rev: .18 });
      K.ruido(.05, .5, { f0: 1800, f1: 7500, q: .9, vol: .25, at: .28, pan: -.7, pan1: .7, curva: 'lin', rev: .2 });
      K.papel(.12, .3, { dens: 900, f: 4200, vol: .2, forma: 'sube', pan: .2 });
      // impacto cuando la franja tapa la pantalla
      K.golpe(.38, 62, .14, 1, .25); K.ruido(.38, .12, { tipo: 'lowpass', f0: 1400, q: .5, vol: .55, rev: .2 }); K.papel(.38, .06, { dens: 3200, f: 2800, vol: .55, forma: 'baja' });
      K.cristal(.42, 1567.98, .16, -.2); K.cristal(.47, 2349.3, .1, .25);
      // salida
      K.ruido(.55, .55, { f0: 4500, f1: 500, q: .7, vol: .22, at: .03, pan: .6, pan1: -.3, curva: 'lin', rev: .22 });
    } },
    cargaEntra: { dur: 1.1, nivel: .78, f: K => {
      K.ruido(0, .42, { f0: 280, f1: 2400, q: .8, vol: .5, at: .3, pan: -.85, pan1: .3, curva: 'lin' });
      K.ruido(.04, .38, { f0: 2000, f1: 7000, q: .9, vol: .2, at: .26, pan: -.7, pan1: .5, curva: 'lin' });
      K.golpe(.36, 70, .12, .9, .2); K.papel(.36, .05, { dens: 3000, f: 2600, vol: .5, forma: 'baja' });
    } },
    cargaSale:  { dur: 1, nivel: .66, f: K => {
      K.ruido(0, .55, { f0: 3000, f1: 350, q: .7, vol: .45, at: .06, pan: .1, pan1: .9, curva: 'lin', rev: .2 });
      K.papel(0, .3, { dens: 900, f: 3600, vol: .2, forma: 'baja', pan: .5 });
    } },
    vuela:      { dur: 1, nivel: .62, f: K => {
      K.ruido(0, .65, { f0: 450, f1: 3600, q: .7, vol: .45, at: .38, pan: .4, pan1: -.6, curva: 'lin', rev: .2 });
      K.ruido(.08, .55, { f0: 3000, f1: 8000, q: .8, vol: .15, at: .3, pan: .3, pan1: -.5, curva: 'lin' });
    } },
    aterriza:   { dur: 1.1, nivel: .8, f: K => {
      K.golpe(0, 80, .09, 1, .2); K.ruido(0, .06, { tipo: 'lowpass', f0: 1100, q: .6, vol: .6 }); K.papel(0, .05, { dens: 3000, f: 2500, vol: .55, forma: 'baja' });
      K.marimba(.02, 523.25, .35, -.15); K.marimba(.02, 783.99, .25, .1); K.cristal(.05, 2093, .1, .3);
    } },
    aparece:    { dur: .35, nivel: .34, var: 3, f: K => { K.clic(0, 5600, .5); K.marimba(0, 1046.5 * [1, 1.122, 1.335][Math.floor(Math.random() * 3)], .3, (Math.random() - .5) * .8, .22); } },
    lista:      { dur: .7, nivel: .5, f: K => { K.clic(0, 6000, .5); K.cristal(0, 1760, .4, .1); K.cristal(.05, 2637, .18, -.15); } },
    ficha:      { dur: 1, nivel: .42, f: K => { const esc = [1, 1.125, 1.26, 1.5, 1.68]; esc.forEach((r, i) => K.marimba(.12 + i * .055, 1046.5 * r, .3, -.5 + i * .25, .2)); } },
  };

  // render de todas las recetas a buffers normalizados (una sola vez; las de "var" con varias versiones)
  async function renderTodo() {
    if (BUF || renderizando || typeof OfflineAudioContext === 'undefined') return;
    renderizando = true;
    const res = {};
    for (const [nom, r] of Object.entries(RECETAS)) {
      res[nom] = [];
      for (let v = 0; v < (r.var || 1); v++) {
        try {
          const o = new OfflineAudioContext(2, Math.ceil(SR * r.dur), SR);
          r.f(crearKit(o));
          const b = await o.startRendering();
          let pico = 0; for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > pico) pico = a; } }
          const k = pico > 0 ? r.nivel / pico : 1;
          for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= k; const m = Math.min(220, d.length); for (let i = 0; i < m; i++) d[d.length - 1 - i] *= i / m; }
          res[nom].push(b);
        } catch (e) { }
      }
    }
    BUF = res; renderizando = false;
  }

  // ---------------------------------------------------------------- reproducción
  const ESPERA = { hover: 45, muesca: 35, aparece: 40, click: 30, lista: 60 };
  function tocar(nombre) {
    if (!activo()) return;
    const j = J(); if (!j || !j.AC || j.AC.state !== 'running' || !(j.master || j.bus)) return;
    const n = j.niveles, nivUi = n && typeof n.ui === 'number' ? n.ui / 100 : 1; if (n && (n.general === 0 || nivUi === 0)) return;
    if (!BUF) { renderTodo(); return; }
    const lista = BUF[nombre]; if (!lista || !lista.length) return;
    const now = performance.now(); if (now - (ultimo[nombre] || 0) < (ESPERA[nombre] || 25)) return; ultimo[nombre] = now;
    const AC = j.AC;
    // va directo al general (no depende de "Sonidos del juego"): su propio volumen "Interfaz" en Ajustes → Sonido
    if (!salida || salida.context !== AC) { salida = AC.createGain(); salida.connect(j.master || j.bus); }
    salida.gain.value = 1.8 * nivUi * nivUi;   // curva cuadrática: el deslizador se siente parejo al oído
    const s = AC.createBufferSource(); s.buffer = lista[Math.floor(Math.random() * lista.length)];
    s.playbackRate.value = 1 + (Math.random() - .5) * .05;   // ±2,5 %: nunca suena dos veces igual
    s.connect(salida); s.start();
    s.addEventListener('ended', () => { try { s.disconnect(); } catch (e) { } }, { once: true });
  }
  // preparar los buffers apenas haya audio (primer clic o tecla)
  ['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => setTimeout(() => { const j = J(); if (j && j.AC) renderTodo(); }, 50), { passive: true }));
  window.CF_SONIDO_UI = { tocar, activo, renderTodo, get buffers() { return BUF; } };

  // ---------------------------------------------------------------- qué suena con cada cosa
  const INTERACTIVO = 'button, a[href], [role="tab"], [role="button"], #roster .rc, .zzz-mini, label.chk, .tm-big, .bk-h, select';
  const enJuego = () => { const h = document.getElementById('hud'); return h && !h.classList.contains('hidden') && !document.querySelector('.overlay:not(.hidden)'); };
  function tipoClic(el) {
    const id = el.id || '';
    if (el.matches('#tplay, #play, .tm-go, #ld-yes, [id$="-go"], #pause-resume, .bk-fbtns button:first-child')) return 'confirmar';
    if (el.matches('#menuback, #pause-back, #ld-no, .tm-x, [id$="-close"], [id$="close"], [aria-label="Cerrar"], [aria-label="Volver"]') || /^(cerrar|volver|cancelar)/i.test((el.textContent || '').trim())) return 'volver';
    if (el.matches('.tabs button, .set-tabs button, #zzz-bottom-tabs button, .zzz-filters button, [role="tab"], .bk-tabs button')) return 'pestana';
    if (el.matches('#roster .rc, .zzz-mini')) return 'elegir';
    if (id === 'pause-home' || id === 'pause-settings') return 'click';
    return 'click';
  }
  let sobre = null;
  function init() {
    // pasar el mouse
    document.addEventListener('pointerover', e => {
      if (e.pointerType === 'touch') return;
      const el = e.target.closest && e.target.closest(INTERACTIVO);
      if (!el || el === sobre) return; sobre = el;
      if (el.disabled || enJuego()) return;
      tocar('hover');
    }, { passive: true });
    document.addEventListener('pointerout', e => { if (sobre && !sobre.contains(e.relatedTarget)) sobre = null; }, { passive: true });
    // clics
    document.addEventListener('click', e => {
      const t = e.target;
      if (t.matches && t.matches('input[type="checkbox"]')) { tocar(t.checked ? 'on' : 'off'); return; }
      const el = t.closest && t.closest(INTERACTIVO);
      if (!el || el.matches('label.chk') || el.disabled) return;
      tocar(tipoClic(el));
    }, true);
    // deslizadores: una muesca cada tanto mientras se arrastran
    let ultV = new WeakMap();
    document.addEventListener('input', e => {
      const t = e.target; if (!t.matches || !t.matches('input[type="range"]')) return;
      const paso = (+t.max - +t.min) / 20 || 1, v = Math.round(+t.value / paso);
      if (ultV.get(t) !== v) { ultV.set(t, v); tocar('muesca'); }
    }, true);
    // ventanas que se abren y cierran
    const ventanas = ['pause', 'tmodal', 'leavedlg', 'book', 'dpanel', 'over', 'acctdlg'].map(id => document.getElementById(id)).filter(Boolean);
    document.querySelectorAll('.overlay').forEach(o => { if (!ventanas.includes(o)) ventanas.push(o); });
    const abierta = el => !el.classList.contains('hidden') && !el.hidden;
    const est = new Map(ventanas.map(v => [v, abierta(v)]));
    const mo = new MutationObserver(lista => {
      for (const m of lista) {
        const v = m.target, a = abierta(v); if (a === est.get(v)) continue; est.set(v, a);
        if (v.id === 'death' || v.id === 'over') continue;   // esas tienen sus propios sonidos de pelea
        tocar(a ? 'abrir' : 'cerrar');
      }
    });
    ventanas.forEach(v => mo.observe(v, { attributes: true, attributeFilter: ['class', 'hidden'] }));
    // pantalla de carga "preparando la pelea"
    const ld2 = () => document.getElementById('ld2');
    let ld2Obs = false;
    const verLd2 = () => {
      const el = ld2(); if (!el || ld2Obs) return; ld2Obs = true;
      let antes = el.className;
      new MutationObserver(() => {
        const c = el.className; if (c === antes) return;
        if (/\bon\b/.test(c) && !/\bon\b/.test(antes)) tocar('cargaEntra');
        if (/\bout\b/.test(c) && !/\bout\b/.test(antes)) tocar('cargaSale');
        antes = c;
      }).observe(el, { attributes: true, attributeFilter: ['class'] });
    };
    verLd2(); setTimeout(verLd2, 3000); setTimeout(verLd2, 10000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
