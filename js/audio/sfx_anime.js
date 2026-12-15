/* ===== SONIDOS ANIME REALISTAS (estilo Battlegrounds) =====
   Sonidos hechos por codigo, en capas, en vez de los tonos de arcade (ondas cuadradas/sierra).
   Cada sonido se renderiza UNA vez en un OfflineAudioContext (capas de ruido filtrado, metal inarmonico,
   golpe grave, saturacion y reverb) y despues se reproduce como un buffer, con una pizca de variacion de tono.
   Se usa desde sfx(k) de game.js con las claves 'an_*'. Cada clave se puede reemplazar por un archivo real
   desde el editor de audio (AUDIO_CFG.sfx[k].file), igual que los demas sonidos.
   Se carga como fabrica: CF_AUDIO.crearSfxAnime(D) */
window.CF_AUDIO = window.CF_AUDIO || {};

window.CF_AUDIO.crearSfxAnime = function crearSfxAnime(D) {
  'use strict';
  const SR = 44100;

  // ---------- piezas basicas (dentro de un OfflineAudioContext) ----------
  function noiseBuf(oc, dur) {
    const b = oc.createBuffer(1, Math.max(1, Math.ceil(SR * dur)), SR), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  // chisporroteo electrico: rafagas cortas de ruido separadas por silencios
  function crackleBuf(oc, dur, density) {
    const b = oc.createBuffer(1, Math.max(1, Math.ceil(SR * dur)), SR), d = b.getChannelData(0);
    let run = 0, amp = 0;
    for (let i = 0; i < d.length; i++) {
      if (run > 0) { d[i] = (Math.random() * 2 - 1) * amp; run--; }
      else if (Math.random() < density) { run = 30 + (Math.random() * 260 | 0); amp = .35 + Math.random() * .65; d[i] = 0; }
      else d[i] = 0;
    }
    return b;
  }
  function envGain(oc, t, a, peak, dur) {
    const g = oc.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0005, t + Math.max(a + .01, dur));
    return g;
  }
  // ruido filtrado con barrido de frecuencia
  function noise(oc, out, o) {
    const t = o.t || 0, dur = o.dur, src = oc.createBufferSource();
    src.buffer = o.buf || noiseBuf(oc, dur + .1);
    const f = oc.createBiquadFilter(); f.type = o.type || 'bandpass'; f.Q.value = o.q != null ? o.q : 1;
    f.frequency.setValueAtTime(o.f0, t);
    if (o.f1 && o.f1 !== o.f0) f.frequency.exponentialRampToValueAtTime(o.f1, t + (o.sweep || dur));
    const g = envGain(oc, t, o.a != null ? o.a : .005, o.peak, dur);
    if (o.swell) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.peak, t + dur * .85); g.gain.linearRampToValueAtTime(0.0001, t + dur); }
    src.connect(f); f.connect(g); g.connect(out);
    src.start(t); src.stop(t + dur + .05);
  }
  // oscilador con barrido (cuerpo del golpe, zumbidos)
  function osc(oc, out, o) {
    const t = o.t || 0, dur = o.dur, s = oc.createOscillator();
    s.type = o.type || 'sine';
    const nyq = oc.sampleRate / 2 - 50, fq = v => Math.min(nyq, Math.max(1, v));   // dentro del rango que acepta WebAudio (sin avisos en la consola)
    s.frequency.setValueAtTime(fq(o.f0), t);
    if (o.f1 && o.f1 !== o.f0) s.frequency.exponentialRampToValueAtTime(fq(o.f1), t + (o.sweep || dur));
    const g = envGain(oc, t, o.a != null ? o.a : .003, o.peak, dur);
    s.connect(g); g.connect(out);
    s.start(t); s.stop(t + dur + .05);
  }
  // metal: parciales inarmonicos (suena a lanza / hoja, no a pitido de arcade)
  function metal(oc, out, o) {
    const ratios = [1, 2.76, 5.40, 8.93, 13.34], t = o.t || 0;
    ratios.forEach((r, i) => osc(oc, out, { t, dur: o.dur / (1 + i * .6), f0: o.f * r, f1: o.f * r * (o.drop || .995), peak: o.peak / (1 + i * .9), a: .002 }));
  }
  function shaper(oc, k) {
    const ws = oc.createWaveShaper(), n = 2048, c = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); }
    ws.curve = c; ws.oversample = '2x';
    return ws;
  }
  function reverb(oc, secs, decay) {
    const len = Math.ceil(SR * secs), b = oc.createBuffer(2, len, SR);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
    const c = oc.createConvolver(); c.buffer = b;
    return c;
  }
  // cadena de salida: capas -> saturacion -> (seco + reverb) -> compresor
  function chain(oc, { drive = 1.2, wet = .18, room = 1.1, decay = 3 } = {}) {
    const bus = oc.createGain(), sat = shaper(oc, drive), dry = oc.createGain(), rv = reverb(oc, room, decay), wg = oc.createGain(), comp = oc.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = .002; comp.release.value = .12;
    dry.gain.value = 1; wg.gain.value = wet;
    bus.connect(sat); sat.connect(dry); sat.connect(rv); rv.connect(wg);
    dry.connect(comp); wg.connect(comp); comp.connect(oc.destination);
    return bus;
  }

  // zumbido electrico real (red electrica / arco): sierra grave pasada por un filtro, nada de pitidos
  function buzz(oc, out, o) {
    const t = o.t || 0, dur = o.dur, s = oc.createOscillator(), f = oc.createBiquadFilter();
    s.type = 'sawtooth'; s.frequency.setValueAtTime(o.f || 100, t);
    if (o.f1) s.frequency.linearRampToValueAtTime(o.f1, t + dur);
    f.type = 'lowpass'; f.frequency.value = o.cut || 900; f.Q.value = .7;
    const g = envGain(oc, t, o.a != null ? o.a : .01, o.peak, dur);
    if (o.swell) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.peak, t + dur * .85); g.gain.linearRampToValueAtTime(0.0001, t + dur); }
    s.connect(f); f.connect(g); g.connect(out);
    s.start(t); s.stop(t + dur + .05);
  }

  // ---------- recetas ----------
  // Estilo: anime pero REALISTA (foley): aire, tela, golpes sordos, tierra, metal corto. Lo electrico va de fondo.
  // dur: largo del render (incluye la cola de reverb). lvl: volumen relativo al reproducir. vr: variacion de tono.
  const RECIPES = {
    // ===== lanza y golpes =====
    // corte: aire que pasa (sin silbido)
    an_swing: { dur: .35, lvl: .5, vr: .10, fx: { drive: 1, wet: .06, room: .4 }, build(oc, o) {
      noise(oc, o, { dur: .18, f0: 450, f1: 1500, q: .8, peak: .9, a: .02 });
      noise(oc, o, { t: .03, dur: .08, type: 'highpass', f0: 3000, q: .6, peak: .15 });
    } },
    // corte pesado / giro
    an_swing_heavy: { dur: .5, lvl: .6, vr: .08, fx: { drive: 1.1, wet: .08, room: .5 }, build(oc, o) {
      noise(oc, o, { dur: .3, f0: 250, f1: 1100, q: .7, peak: 1, a: .04 });
      noise(oc, o, { dur: .28, type: 'lowpass', f0: 200, f1: 400, q: .7, peak: .5, a: .05 });
    } },
    // sacar / chocar la lanza: roce metalico corto ("schwing"), poco tono
    an_shing: { dur: .5, lvl: .38, vr: .06, fx: { drive: 1, wet: .1, room: .5 }, build(oc, o) {
      noise(oc, o, { dur: .14, type: 'highpass', f0: 2000, f1: 6500, q: .8, peak: .7, a: .01 });
      metal(oc, o, { t: .02, f: 2600, dur: .22, peak: .14 });
    } },
    // estocada: aire rapido + golpe seco en el cuerpo
    an_pierce: { dur: .4, lvl: .7, vr: .07, fx: { drive: 1.5, wet: .06, room: .4 }, build(oc, o) {
      noise(oc, o, { dur: .08, f0: 500, f1: 2200, q: .9, peak: .7, a: .01 });
      noise(oc, o, { t: .06, dur: .05, f0: 900, q: 1.4, peak: .9, a: .001 });
      osc(oc, o, { t: .06, dur: .1, f0: 140, f1: 60, peak: .7 });
    } },
    an_hit_light: { dur: .3, lvl: .6, vr: .10, fx: { drive: 1.4, wet: .05, room: .4 }, build(oc, o) {
      noise(oc, o, { dur: .02, f0: 2200, q: .9, peak: 1, a: .001 });
      osc(oc, o, { dur: .08, f0: 150, f1: 70, peak: .8 });
      noise(oc, o, { dur: .07, type: 'lowpass', f0: 500, q: .7, peak: .5 });
    } },
    an_hit_mid: { dur: .45, lvl: .7, vr: .08, fx: { drive: 1.7, wet: .07, room: .5 }, build(oc, o) {
      noise(oc, o, { dur: .025, f0: 1800, q: .9, peak: 1, a: .001 });
      osc(oc, o, { dur: .12, f0: 120, f1: 55, peak: 1 });
      noise(oc, o, { dur: .12, type: 'lowpass', f0: 450, q: .7, peak: .7 });
    } },
    an_hit_heavy: { dur: .8, lvl: .82, vr: .06, fx: { drive: 2, wet: .12, room: .7 }, build(oc, o) {
      noise(oc, o, { dur: .035, f0: 1500, q: .9, peak: 1, a: .001 });
      osc(oc, o, { dur: .25, f0: 95, f1: 40, peak: 1 });
      noise(oc, o, { dur: .25, type: 'lowpass', f0: 600, f1: 200, peak: .8 });
      noise(oc, o, { t: .02, dur: .3, buf: crackleBuf(oc, .4, .012), f0: 2600, q: .7, peak: .3 });
    } },
    // ===== electricidad (de fondo, como un arco electrico real) =====
    an_elec_charge: { dur: .8, lvl: .24, vr: .05, fx: { drive: 1.2, wet: .06, room: .4 }, build(oc, o) {
      buzz(oc, o, { dur: .7, f: 100, f1: 120, cut: 800, peak: .5, swell: true });
      noise(oc, o, { dur: .7, buf: crackleBuf(oc, .8, .008), type: 'highpass', f0: 3000, q: .7, peak: .4, swell: true });
    } },
    an_zap: { dur: .45, lvl: .3, vr: .08, fx: { drive: 1.4, wet: .06, room: .4 }, build(oc, o) {
      noise(oc, o, { dur: .015, type: 'highpass', f0: 3000, q: .7, peak: 1, a: .001 });
      noise(oc, o, { dur: .18, buf: crackleBuf(oc, .25, .04), f0: 3500, q: .7, peak: .7 });
      buzz(oc, o, { dur: .12, f: 120, cut: 1200, peak: .3 });
    } },
    // trueno real: chasquido y retumbo
    an_thunder: { dur: 2.0, lvl: .55, vr: .05, fx: { drive: 1.6, wet: .35, room: 1.6, decay: 2.2 }, build(oc, o) {
      noise(oc, o, { dur: .05, type: 'highpass', f0: 1200, q: .7, peak: 1, a: .001 });
      noise(oc, o, { dur: .25, buf: crackleBuf(oc, .3, .06), f0: 1800, q: .6, peak: .6 });
      noise(oc, o, { t: .03, dur: 1.4, type: 'lowpass', f0: 160, f1: 80, peak: .85, a: .05 });
    } },
    // ===== movimiento =====
    // salto: tela + empuje del pie
    an_jump_air: { dur: .35, lvl: .45, vr: .08, fx: { drive: 1.1, wet: .05, room: .4 }, build(oc, o) {
      noise(oc, o, { dur: .06, type: 'lowpass', f0: 400, q: .7, peak: .7 });
      noise(oc, o, { t: .02, dur: .18, f0: 600, f1: 1200, q: .8, peak: .6, a: .02 });
    } },
    // algo pesado cayendo: rafaga de aire que crece (sin silbido de dibujo animado)
    an_meteor: { dur: .75, lvl: .55, vr: .05, fx: { drive: 1.2, wet: .08, room: .5 }, build(oc, o) {
      noise(oc, o, { dur: .62, type: 'lowpass', f0: 400, f1: 2200, q: .7, peak: .9, swell: true });
      noise(oc, o, { dur: .62, f0: 900, f1: 1800, q: .5, peak: .4, swell: true });
    } },
    // explosion contra el suelo: golpe, rafaga y tierra que cae
    an_explosion: { dur: 1.3, lvl: .85, vr: .04, fx: { drive: 2, wet: .18, room: 1, decay: 2.6 }, build(oc, o) {
      osc(oc, o, { dur: .4, f0: 70, f1: 35, peak: 1 });
      noise(oc, o, { dur: .6, type: 'lowpass', f0: 1800, f1: 250, peak: .9, a: .003 });
      noise(oc, o, { t: .05, dur: .8, buf: crackleBuf(oc, .9, .01), f0: 2800, q: .7, peak: .45 });
    } },
    // la lanza vuelve a la mano: aire que llega + palmada al atraparla
    an_return: { dur: .45, lvl: .5, vr: .06, fx: { drive: 1.1, wet: .06, room: .4 }, build(oc, o) {
      noise(oc, o, { dur: .22, f0: 600, f1: 1600, q: .8, peak: .7, swell: true });
      noise(oc, o, { t: .22, dur: .02, f0: 2000, q: 1, peak: .9, a: .001 });
      osc(oc, o, { t: .22, dur: .06, f0: 170, f1: 90, peak: .4 });
    } },
    // lanza cayendo del cielo (ulti): aire corto
    an_spear_fall: { dur: .4, lvl: .45, vr: .12, fx: { drive: 1.1, wet: .05, room: .4 }, build(oc, o) {
      noise(oc, o, { dur: .3, f0: 700, f1: 1700, q: .9, peak: .8, swell: true });
    } },
    // ===== foley real =====
    an_drag: { dur: 1.1, lvl: .55, vr: .10, fx: { drive: 1.2, wet: .05, room: .4 }, build(oc, o) {
      for (let i = 0; i < 26; i++) { const t = i * .038, e = Math.sin(Math.PI * Math.min(1, t / .98)); noise(oc, o, { t, dur: .08, f0: 300 + Math.random() * 600, q: .8, peak: (.3 + Math.random() * .3) * e + .02, a: .01 }); }
      noise(oc, o, { dur: 1.0, buf: crackleBuf(oc, 1.1, .01), f0: 2500, q: .8, peak: .5, a: .15 });
    } },
    an_body_fall: { dur: .8, lvl: .75, vr: .08, fx: { drive: 1.5, wet: .08, room: .5 }, build(oc, o) {
      osc(oc, o, { dur: .18, f0: 110, f1: 50, peak: 1 });
      noise(oc, o, { dur: .2, type: 'lowpass', f0: 350, q: .7, peak: .8 });
      noise(oc, o, { dur: .12, f0: 1200, q: 1, peak: .4 });
      noise(oc, o, { t: .02, dur: .25, buf: crackleBuf(oc, .35, .03), type: 'highpass', f0: 2000, q: .7, peak: .35 });
    } },
    an_grab: { dur: .35, lvl: .55, vr: .08, fx: { drive: 1.2, wet: .05, room: .4 }, build(oc, o) {
      noise(oc, o, { dur: .08, f0: 1500, q: 1.2, peak: .7, a: .005 });
      osc(oc, o, { dur: .06, f0: 160, f1: 90, peak: .5 });
    } },
    an_step: { dur: .3, lvl: .45, vr: .15, fx: { drive: 1.1, wet: .04, room: .3 }, build(oc, o) {
      noise(oc, o, { dur: .07, type: 'lowpass', f0: 500, q: .7, peak: .8 });
      noise(oc, o, { dur: .015, type: 'highpass', f0: 2500, q: .6, peak: .3, a: .001 });
      noise(oc, o, { dur: .1, buf: crackleBuf(oc, .15, .02), f0: 3000, q: .7, peak: .2 });
    } },
    an_debris: { dur: .7, lvl: .55, vr: .10, fx: { drive: 1.2, wet: .08, room: .5 }, build(oc, o) {
      noise(oc, o, { dur: .55, buf: crackleBuf(oc, .6, .006), f0: 3000, q: .6, peak: .8, a: .005 });
      noise(oc, o, { dur: .3, type: 'lowpass', f0: 300, q: .7, peak: .3 });
    } },
    // ===== sonidos generales del juego (reemplazan a los de arcade) =====
    // bloquear con la guardia: golpe sordo contra el brazo/arma + toque de madera
    rl_block: { dur: .35, lvl: .55, vr: .08, fx: { drive: 1.3, wet: .06, room: .4 }, build(oc, o) {
      osc(oc, o, { dur: .06, f0: 200, f1: 110, peak: .8 });
      noise(oc, o, { dur: .04, f0: 1400, q: 1, peak: .9, a: .001 });
      metal(oc, o, { f: 900, dur: .1, peak: .12 });
    } },
    rl_block_heavy: { dur: .5, lvl: .65, vr: .06, fx: { drive: 1.6, wet: .08, room: .5 }, build(oc, o) {
      osc(oc, o, { dur: .12, f0: 150, f1: 70, peak: 1 });
      noise(oc, o, { dur: .05, f0: 1200, q: 1, peak: 1, a: .001 });
      metal(oc, o, { f: 650, dur: .18, peak: .22 });
    } },
    // guardia rota: crujido + golpe
    rl_guard_break: { dur: .7, lvl: .7, vr: .05, fx: { drive: 1.8, wet: .1, room: .6 }, build(oc, o) {
      noise(oc, o, { dur: .03, type: 'highpass', f0: 1500, q: .7, peak: 1, a: .001 });
      osc(oc, o, { dur: .2, f0: 90, f1: 40, peak: 1 });
      noise(oc, o, { dur: .25, buf: crackleBuf(oc, .3, .03), f0: 2200, q: .7, peak: .6 });
      noise(oc, o, { dur: .2, f0: 400, f1: 1200, q: .7, peak: .4, a: .02 });
    } },
    // contraataque: choque metalico seco + aire
    rl_counter: { dur: .6, lvl: .6, vr: .05, fx: { drive: 1.4, wet: .1, room: .5 }, build(oc, o) {
      noise(oc, o, { dur: .02, f0: 2400, q: 1, peak: 1, a: .001 });
      metal(oc, o, { f: 1400, dur: .25, peak: .3 });
      noise(oc, o, { t: .03, dur: .2, f0: 500, f1: 1500, q: .8, peak: .5, a: .02 });
    } },
    // dash: pisada fuerte + tela + grava
    rl_dash: { dur: .4, lvl: .5, vr: .08, fx: { drive: 1.1, wet: .05, room: .4 }, build(oc, o) {
      noise(oc, o, { dur: .06, type: 'lowpass', f0: 450, q: .7, peak: .6 });
      noise(oc, o, { dur: .22, f0: 400, f1: 1300, q: .7, peak: .8, a: .02 });
      noise(oc, o, { dur: .12, buf: crackleBuf(oc, .15, .02), f0: 3000, q: .7, peak: .25 });
    } },
    rl_dash_side: { dur: .3, lvl: .45, vr: .1, fx: { drive: 1.1, wet: .05, room: .4 }, build(oc, o) {
      noise(oc, o, { dur: .05, type: 'lowpass', f0: 500, q: .7, peak: .5 });
      noise(oc, o, { dur: .14, f0: 600, f1: 1600, q: .8, peak: .7, a: .015 });
    } },
    rl_dash_back: { dur: .4, lvl: .48, vr: .08, fx: { drive: 1.1, wet: .05, room: .4 }, build(oc, o) {
      noise(oc, o, { dur: .22, f0: 300, f1: 900, q: .7, peak: .8, a: .02 });
      noise(oc, o, { t: .04, dur: .15, f0: 2500, q: 2, peak: .25 });   // las suelas patinando
    } },
    // KO: cuerpo que cae pesado
    rl_ko: { dur: .9, lvl: .75, vr: .05, fx: { drive: 1.6, wet: .12, room: .7 }, build(oc, o) {
      osc(oc, o, { dur: .3, f0: 90, f1: 40, peak: 1 });
      noise(oc, o, { dur: .3, type: 'lowpass', f0: 400, q: .7, peak: .8 });
      noise(oc, o, { t: .03, dur: .35, buf: crackleBuf(oc, .45, .025), type: 'highpass', f0: 2000, q: .7, peak: .35 });
    } },
    // activar la ulti: rafaga de aire que crece y golpe grave (poder, sin tonos de sintetizador)
    rl_ult: { dur: 1.2, lvl: .7, vr: .03, fx: { drive: 1.6, wet: .2, room: 1, decay: 2.6 }, build(oc, o) {
      noise(oc, o, { dur: .7, type: 'lowpass', f0: 200, f1: 1500, q: .7, peak: .8, swell: true });
      osc(oc, o, { t: .66, dur: .3, f0: 80, f1: 35, peak: 1 });
      noise(oc, o, { t: .66, dur: .3, type: 'lowpass', f0: 900, f1: 200, peak: .6, a: .003 });
    } },
    // teletransporte / paso veloz: desplazamiento de aire
    rl_tp: { dur: .3, lvl: .45, vr: .08, fx: { drive: 1.1, wet: .06, room: .4 }, build(oc, o) {
      noise(oc, o, { dur: .1, f0: 1500, f1: 400, q: .8, peak: .8, a: .005 });
      osc(oc, o, { dur: .06, f0: 140, f1: 70, peak: .4 });
    } },
    // rayo sostenido: zumbido electrico + chisporroteo
    rl_beam: { dur: .9, lvl: .45, vr: .04, fx: { drive: 1.3, wet: .08, room: .5 }, build(oc, o) {
      buzz(oc, o, { dur: .8, f: 110, cut: 1500, peak: .6, a: .03 });
      noise(oc, o, { dur: .8, buf: crackleBuf(oc, .9, .03), f0: 3200, q: .7, peak: .5 });
      noise(oc, o, { dur: .5, f0: 500, f1: 1400, q: .7, peak: .4, a: .02 });
    } },
    // fuego: rafaga + crepitar
    rl_fire: { dur: .7, lvl: .55, vr: .06, fx: { drive: 1.3, wet: .08, room: .5 }, build(oc, o) {
      noise(oc, o, { dur: .5, type: 'lowpass', f0: 800, f1: 400, q: .7, peak: .9, a: .03 });
      noise(oc, o, { dur: .5, buf: crackleBuf(oc, .6, .02), type: 'highpass', f0: 2000, q: .7, peak: .4 });
    } },
    // hielo: crujido agudo + tintineo corto
    rl_ice: { dur: .5, lvl: .5, vr: .08, fx: { drive: 1.2, wet: .1, room: .5 }, build(oc, o) {
      noise(oc, o, { dur: .3, buf: crackleBuf(oc, .35, .05), type: 'highpass', f0: 4000, q: .7, peak: .9 });
      metal(oc, o, { f: 3200, dur: .15, peak: .15 });
    } },

    // ===== estilo TSB (The Strongest Battlegrounds): graves con cuerpo, golpe seco, colas con reverb =====
    // Cada uno combina: transitorio (el "click" que se siente), cuerpo medio, sub grave que cae y aire/cola.
    // golpe de combate pesado y limpio
    tsb_impact: { dur: .9, lvl: .85, vr: .06, fx: { drive: 2.2, wet: .16, room: .8, decay: 2.8 }, build(oc, o) {
      noise(oc, o, { dur: .012, type: 'highpass', f0: 2500, q: .6, peak: 1, a: .0005 });       // chasquido
      osc(oc, o, { dur: .14, f0: 180, f1: 70, peak: .9 });                                     // cuerpo
      osc(oc, o, { dur: .45, f0: 62, f1: 30, peak: 1, a: .002 });                              // sub que cae
      noise(oc, o, { dur: .16, type: 'lowpass', f0: 1400, f1: 300, q: .7, peak: .7, a: .001 }); // carne/aire
      noise(oc, o, { t: .01, dur: .3, f0: 900, f1: 3000, q: .6, peak: .18, a: .02 });          // aire que se abre
    } },
    // estallido épico (despertar): sub largo, golpe saturado, cola de aire brillante, escombros y lanza que vibra
    tsb_boom_epic: { dur: 3.2, lvl: 1.0, vr: .02, fx: { drive: 2.4, wet: .32, room: 2.2, decay: 2.0 }, build(oc, o) {
      noise(oc, o, { dur: .02, type: 'highpass', f0: 1800, q: .6, peak: 1, a: .0005 });
      osc(oc, o, { dur: .25, f0: 140, f1: 55, peak: 1 });
      osc(oc, o, { dur: 1.6, f0: 55, f1: 22, peak: 1, a: .003, sweep: 1.2 });
      noise(oc, o, { dur: 1.4, type: 'lowpass', f0: 2200, f1: 120, q: .6, peak: .9, a: .002, sweep: 1.1 });
      noise(oc, o, { t: .04, dur: 1.8, type: 'highpass', f0: 5000, f1: 2500, q: .5, peak: .22, a: .05 });   // brillo de aire
      noise(oc, o, { t: .08, dur: 1.2, buf: crackleBuf(oc, 1.3, .008), f0: 2600, q: .7, peak: .4 });       // escombros
      metal(oc, o, { t: .01, f: 620, dur: 1.4, peak: .12, drop: .985 });                                     // la lanza vibrando
    } },
    // ráfaga veloz (impulsos): empuje grave + aire que pasa con efecto Doppler
    tsb_whoosh: { dur: .8, lvl: .7, vr: .06, fx: { drive: 1.4, wet: .14, room: .7 }, build(oc, o) {
      osc(oc, o, { dur: .18, f0: 90, f1: 45, peak: .7 });
      noise(oc, o, { dur: .22, f0: 300, f1: 2600, q: 1.1, peak: .9, a: .03, sweep: .2 });
      noise(oc, o, { t: .18, dur: .35, f0: 2600, f1: 700, q: 1.0, peak: .6, a: .005 });
      noise(oc, o, { dur: .45, type: 'lowpass', f0: 500, f1: 900, q: .6, peak: .45, a: .04 });
    } },
    // arranque supersónico: desgarro de aire + estampido
    tsb_launch: { dur: 1.4, lvl: .9, vr: .03, fx: { drive: 2.2, wet: .22, room: 1.3, decay: 2.4 }, build(oc, o) {
      noise(oc, o, { dur: .015, type: 'highpass', f0: 2200, q: .6, peak: 1, a: .0005 });
      osc(oc, o, { dur: .7, f0: 75, f1: 28, peak: 1, a: .002 });
      noise(oc, o, { dur: .5, f0: 200, f1: 3200, q: .9, peak: .8, a: .01, sweep: .35 });
      noise(oc, o, { t: .05, dur: .9, type: 'lowpass', f0: 900, f1: 150, q: .6, peak: .6, a: .01 });
      noise(oc, o, { t: .02, dur: .6, buf: crackleBuf(oc, .7, .01), f0: 2800, q: .7, peak: .3 });
    } },
    // carga de poder que sube (riser): aire que se cierra, zumbido que sube y brillo
    tsb_charge: { dur: 1.3, lvl: .55, vr: .03, fx: { drive: 1.5, wet: .2, room: 1.0 }, build(oc, o) {
      noise(oc, o, { dur: 1.1, type: 'lowpass', f0: 180, f1: 3800, q: .9, peak: .8, swell: true });
      buzz(oc, o, { dur: 1.1, f: 70, f1: 150, cut: 1100, peak: .4, swell: true });
      noise(oc, o, { dur: 1.1, type: 'highpass', f0: 3000, f1: 7000, q: .6, peak: .25, swell: true });
      noise(oc, o, { dur: 1.0, buf: crackleBuf(oc, 1.1, .006), type: 'highpass', f0: 2500, q: .7, peak: .25, swell: true });
    } },
    // pisada de carrera pesada: golpe grave + tierra
    tsb_step: { dur: .35, lvl: .55, vr: .14, fx: { drive: 1.6, wet: .05, room: .35 }, build(oc, o) {
      osc(oc, o, { dur: .09, f0: 120, f1: 48, peak: .9 });
      noise(oc, o, { dur: .06, type: 'lowpass', f0: 700, q: .7, peak: .7, a: .001 });
      noise(oc, o, { dur: .12, buf: crackleBuf(oc, .16, .03), f0: 2600, q: .7, peak: .35 });
    } },
    // cae de rodillas: golpe sordo del cuerpo + tela + polvo
    tsb_kneel: { dur: .9, lvl: .8, vr: .05, fx: { drive: 1.8, wet: .12, room: .7 }, build(oc, o) {
      osc(oc, o, { dur: .22, f0: 100, f1: 38, peak: 1 });
      noise(oc, o, { dur: .18, type: 'lowpass', f0: 600, f1: 200, q: .7, peak: .85, a: .001 });
      noise(oc, o, { t: .01, dur: .2, f0: 800, f1: 1600, q: .7, peak: .3, a: .01 });
      noise(oc, o, { t: .02, dur: .45, buf: crackleBuf(oc, .5, .015), type: 'highpass', f0: 1800, q: .7, peak: .3 });
    } },
    // giro de lanza: dos pasadas de aire ("vuum vuum")
    tsb_spin: { dur: .8, lvl: .55, vr: .06, fx: { drive: 1.2, wet: .12, room: .6 }, build(oc, o) {
      noise(oc, o, { dur: .2, f0: 350, f1: 1400, q: 1.3, peak: .8, swell: true });
      noise(oc, o, { t: .2, dur: .2, f0: 380, f1: 1600, q: 1.3, peak: .9, swell: true });
      noise(oc, o, { t: .4, dur: .22, f0: 400, f1: 1800, q: 1.3, peak: .7, swell: true });
    } },
    // la lanza se clava en el suelo: metal + tierra
    tsb_spear_plant: { dur: 1.0, lvl: .7, vr: .04, fx: { drive: 1.6, wet: .16, room: .8 }, build(oc, o) {
      noise(oc, o, { dur: .02, f0: 2200, q: 1, peak: 1, a: .0005 });
      metal(oc, o, { f: 880, dur: .7, peak: .22, drop: .99 });
      osc(oc, o, { dur: .2, f0: 130, f1: 55, peak: .8 });
      noise(oc, o, { t: .01, dur: .4, buf: crackleBuf(oc, .45, .02), f0: 2400, q: .7, peak: .45 });
    } },
    // brillo de ojos: "shing" cristalino con cola
    tsb_glint: { dur: 1.4, lvl: .45, vr: .02, fx: { drive: 1, wet: .35, room: 1.6, decay: 2.2 }, build(oc, o) {
      metal(oc, o, { f: 2400, dur: 1.0, peak: .3, drop: 1.0 });
      noise(oc, o, { dur: .25, type: 'highpass', f0: 4000, f1: 9000, q: .7, peak: .5, a: .005 });
      osc(oc, o, { dur: .3, f0: 70, f1: 40, peak: .5 });
    } }
  };

  const BUFS = {};
  let warming = false;
  function render(k) {
    const R = RECIPES[k];
    let oc;
    try { oc = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, Math.ceil(SR * R.dur), SR); } catch (e) { return Promise.resolve(null); }
    const bus = chain(oc, R.fx);
    R.build(oc, bus);
    return oc.startRendering().then(buf => {
      // normaliza el pico a 0.9: el volumen final lo decide `lvl`
      let peak = 0;
      for (let ch = 0; ch < buf.numberOfChannels; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; } }
      if (peak > 0) { const s = .9 / peak; for (let ch = 0; ch < buf.numberOfChannels; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] *= s; } }
      BUFS[k] = buf;
      return buf;
    }).catch(() => null);
  }
  // se renderizan todos una vez, en cadena, la primera vez que hay audio
  function warm() {
    if (warming || !D.AC) return;
    warming = true;
    Object.keys(RECIPES).reduce((p, k) => p.then(() => render(k)), Promise.resolve());
  }
  function has(k) { return Object.prototype.hasOwnProperty.call(RECIPES, k); }
  function play(k, v, pos) {
    const AC = D.AC, R = RECIPES[k], buf = BUFS[k];
    if (!AC || !R) return false;
    if (!buf) { warm(); return false; }
    const s = AC.createBufferSource(), g = AC.createGain();
    s.buffer = buf;
    s.playbackRate.value = 1 + (Math.random() - .5) * R.vr;
    g.gain.value = Math.min(1.6, v * R.lvl);
    s.connect(g);
    D.connectOneShot(s, g, 'game', pos);
    s.start();
    return true;
  }
  // mientras se renderizan (los primeros segundos) suena el equivalente viejo, para que no quede en silencio
  const FALLBACK = { an_swing: 'swing', an_swing_heavy: 'dash', an_shing: 'slash', an_pierce: 'm1_2', an_hit_light: 'm1_1', an_hit_mid: 'm1_3', an_hit_heavy: 'heavy',
    an_elec_charge: 'zap', an_zap: 'zap', an_thunder: 'boom', an_jump_air: 'jump', an_meteor: 'dash_front', an_explosion: 'boom', an_return: 'swing', an_spear_fall: 'swing',
    an_drag: 'dash', an_body_fall: 'heavy', an_grab: 'grab', an_step: 'hit', an_debris: 'break',
    rl_block: 'block', rl_block_heavy: 'block_heavy', rl_guard_break: 'break', rl_counter: 'counter', rl_dash: 'dash', rl_dash_side: 'dash_side', rl_dash_back: 'dash_back',
    rl_ko: 'ko', rl_ult: 'ult', rl_tp: 'tp', rl_beam: 'beam', rl_fire: 'fire', rl_ice: 'ice',
    tsb_impact: 'heavy', tsb_boom_epic: 'boom', tsb_whoosh: 'dash_front', tsb_launch: 'boom', tsb_charge: 'zap', tsb_step: 'hit',
    tsb_kneel: 'heavy', tsb_spin: 'dash', tsb_spear_plant: 'heavy', tsb_glint: 'slash' };
  return { has, play, warm, FALLBACK, KEYS: Object.keys(RECIPES) };
};
