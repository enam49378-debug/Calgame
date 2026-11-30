/* ===== ANUNCIOS QUE NO MOLESTAN =====
   Solo dos lugares, nunca en plena pelea ni a los costados de la pantalla:
     1) en la pantalla de carga antes de la pelea (no en la primera de la sesion; despues cada N entradas), saltable;
     2) un boton en el menu de inicio "VER ANUNCIO · APOYAR EL JUEGO": quien quiere lo mira y gana un emote o cosmetico.
   Config en config/anuncios.js. Si el anuncio no carga o hay bloqueador, el juego sigue igual.
   Uso: CF_ANUNCIOS.entrePartidas() -> Promise (la pantalla de carga la espera)  ·  el boton se arma solo. */
(function () {
  'use strict';
  const CFG = Object.assign({ proveedor: 'ninguno', adsense: {}, adinplay: {}, cargaCadaN: 3, premioEsperaMin: 10, premioMaxDia: 3 }, window.CF_ANUNCIOS_CFG || {});
  const local = /^(localhost|127\.|\[::1\])/.test(location.hostname);
  const PROV = local ? 'prueba' : CFG.proveedor;   // en localhost siempre el anuncio de prueba (los de verdad solo en el sitio publicado)
  const activo = PROV === 'prueba' || (PROV === 'adsense' && CFG.adsense && CFG.adsense.juegos === true && typeof window.adBreak === 'function')
    || (PROV === 'adinplay' && CFG.adinplay && CFG.adinplay.pub && CFG.adinplay.tag);
  const rd = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };

  // ---------------------------------------------------------------- estilos
  const css = document.createElement('style');
  css.textContent = ''
    + '#adov{position:fixed;inset:0;z-index:100000;display:none;align-items:center;justify-content:center;background:rgba(6,8,18,.92);font-family:"Chakra Petch",system-ui,sans-serif;color:#fff}'
    + '#adov.on{display:flex}'
    + '#adov .ad-box{width:min(560px,90vw);border:2px solid rgba(255,255,255,.25);background:#11152a;padding:22px;text-align:center;box-shadow:0 18px 50px rgba(0,0,0,.5)}'
    + '#adov .ad-tag{font:700 11px/1 var(--display,"Chakra Petch",sans-serif);letter-spacing:.2em;color:#ffd400}'
    + '#adov .ad-slot{margin:14px 0;height:min(280px,40vh);display:flex;align-items:center;justify-content:center;background:repeating-linear-gradient(45deg,#1a2040 0 14px,#161b36 14px 28px);border:1px dashed rgba(255,255,255,.25);font-size:14px;color:#c9d2ff}'
    + '#adov .ad-row{display:flex;gap:10px;justify-content:center;align-items:center}'
    + '#adov button{background:rgba(10,12,24,.72);color:#fff;border:2px solid rgba(255,255,255,.35);padding:9px 16px;font:700 12px/1 var(--display,"Chakra Petch",sans-serif);letter-spacing:.12em;cursor:pointer}'
    + '#adov button:hover:not(:disabled){background:#ffd400;color:#000;border-color:#000}'
    + '#adov button:disabled{opacity:.45;cursor:default}'
    + '#adov .ad-msg{margin-top:10px;font-size:13px;color:#c9d2ff;min-height:1.2em}'
    + 'body.tl #tad{position:absolute;z-index:3;left:2.4vw;top:calc(5vh + 118px + min(18vh,170px) + 196px);width:calc(min(166px,14.6vw) * 2 + 8px);background:rgba(10,12,24,.72);color:#fff;border:2px solid rgba(255,214,0,.55);padding:10px 16px;font:700 12px/1.25 var(--display,"Chakra Petch",sans-serif);letter-spacing:.12em;cursor:pointer;backdrop-filter:blur(4px);transition:background .2s,color .2s,transform .25s,box-shadow .25s;animation:tlBtn .8s 1.2s cubic-bezier(.2,.9,.3,1) backwards}'
    + 'body.tl #tad small{display:block;font-weight:600;font-size:10px;letter-spacing:.08em;opacity:.8;margin-top:3px}'
    + 'body.tl #tad:hover:not(:disabled){background:#ffd400;color:#000;border-color:#000;transform:translateY(-3px);box-shadow:0 5px 0 #000}'
    + 'body.tl #tad:disabled{opacity:.55;cursor:default}'
    + '#tad{display:none}body.tl #tad{display:block}body.tl #title.leaving #tad{opacity:0;transition:opacity .35s}';
  document.head.appendChild(css);

  // ---------------------------------------------------------------- ventana del anuncio
  const ov = document.createElement('div');
  ov.id = 'adov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
  ov.innerHTML = '<div class="ad-box"><div class="ad-tag" id="ad-tag">ANUNCIO</div><div class="ad-slot" id="ad-slot"></div>'
    + '<div class="ad-row"><button type="button" id="ad-skip" disabled>SALTAR</button><button type="button" id="ad-close">CERRAR</button></div><div class="ad-msg" id="ad-msg"></div></div>';
  const mount = () => { if (!ov.isConnected) document.body.appendChild(ov); };
  const $ = id => ov.querySelector('#' + id);

  // anuncio de prueba: una caja con cuenta regresiva (sirve para ver el flujo sin red de anuncios)
  function anuncioPrueba({ conPremio }) {
    return new Promise(resolve => {
      mount();
      const dur = 5, saltarEn = conPremio ? null : 3;
      let t = 0, done = false;
      $('ad-tag').textContent = conPremio ? 'ANUNCIO CON PREMIO (PRUEBA)' : 'ANUNCIO (PRUEBA)';
      $('ad-msg').textContent = conPremio ? 'Miralo completo para ganar tu premio.' : '';
      $('ad-skip').style.display = conPremio ? 'none' : '';
      $('ad-skip').disabled = true;
      $('ad-close').textContent = conPremio ? 'CANCELAR' : 'CERRAR';
      $('ad-close').style.display = conPremio ? '' : 'none';
      const fin = visto => { if (done) return; done = true; clearInterval(iv); ov.classList.remove('on'); audioAnuncio(false); resolve(visto); };
      const tick = () => {
        $('ad-slot').textContent = 'Aquí va el video del anuncio · ' + Math.max(0, dur - t) + ' s';
        if (saltarEn != null) { $('ad-skip').disabled = t < saltarEn; $('ad-skip').textContent = t < saltarEn ? 'SALTAR EN ' + (saltarEn - t) : 'SALTAR'; }
        if (t >= dur) fin(true);
        t++;
      };
      $('ad-skip').onclick = () => fin(!conPremio);
      $('ad-close').onclick = () => fin(false);
      ov.classList.add('on'); audioAnuncio(true);
      tick(); const iv = setInterval(tick, 1000);
    });
  }

  // red real: cuando haya cuenta en AdinPlay se completa con el codigo que entregan (pub/tag en config/anuncios.js).
  // Mientras tanto no muestra nada y el juego sigue igual.
  function anuncioRed() { return Promise.resolve(false); }

  // el juego se calla mientras corre un anuncio (lo escucha js/ui/musica_ambiente.js)
  const audioAnuncio = on => { try { document.dispatchEvent(new CustomEvent('cf-anuncio', { detail: on })); } catch (e) { } };

  // Google AdSense para juegos (Ad Placement API): 'next' = entre partidas, 'reward' = con premio
  if (PROV === 'adsense' && activo) { try { window.adConfig({ preloadAdBreaks: 'on', sound: 'on' }); } catch (e) { } }
  function anuncioAdsense({ conPremio }) {
    return new Promise(resolve => {
      let premio = false;
      const o = {
        name: conPremio ? 'apoyar_premio' : 'carga_partida',
        beforeAd: () => audioAnuncio(true),
        afterAd: () => audioAnuncio(false),
        adBreakDone: info => { audioAnuncio(false); resolve(conPremio ? premio : !!(info && info.breakStatus === 'viewed')); if (conPremio && info && info.breakStatus !== 'viewed' && !premio) aviso(info.breakStatus); }
      };
      if (conPremio) Object.assign(o, { type: 'reward', beforeReward: showAdFn => showAdFn(), adDismissed: () => { }, adViewed: () => { premio = true; } });
      else o.type = 'next';
      try { window.adBreak(o); } catch (e) { resolve(false); }
    });
  }
  function aviso(st) {
    if (st === 'dismissed') return;
    alertaSuave(st === 'frequencyCapped' ? 'Ya viste varios anuncios hace poco. Intenta en un rato.' : 'Ahora no hay anuncios disponibles. Intenta más tarde, ¡gracias por querer apoyar!');
  }

  function mostrar(opts) {
    if (!activo) return Promise.resolve(false);
    const p = PROV === 'prueba' ? anuncioPrueba(opts) : PROV === 'adsense' ? anuncioAdsense(opts) : anuncioRed(opts);
    // nunca trabar el juego: si en 45 s no termino, se sigue
    return Promise.race([p, new Promise(r => setTimeout(() => r(false), 45000))]).catch(() => false);
  }

  // ---------------------------------------------------------------- 1) pantalla de carga
  let entradasSesion = 0;
  function entrePartidas() {
    entradasSesion++;
    if (!activo || entradasSesion === 1) return Promise.resolve(false);         // la primera de la sesion, nunca
    const n = (rd('bsb_ad_cargas', 0) | 0) + 1; wr('bsb_ad_cargas', n);
    if (n % Math.max(1, CFG.cargaCadaN | 0) !== 0) return Promise.resolve(false);
    return mostrar({ conPremio: false });
  }

  // ---------------------------------------------------------------- 2) boton "ver anuncio · apoyar" con premio
  const hoy = () => new Date().toISOString().slice(0, 10);
  function estadoPremio() {
    const s = rd('bsb_ad_premio', { d: '', n: 0, t: 0 });
    if (s.d !== hoy()) { s.d = hoy(); s.n = 0; }
    const espera = Math.max(0, (s.t || 0) + CFG.premioEsperaMin * 60000 - Date.now());
    return { s, espera, quedan: Math.max(0, CFG.premioMaxDia - s.n) };
  }
  let btn = null;
  function pintarBoton() {
    if (!btn) return;
    const { espera, quedan } = estadoPremio();
    const sub = quedan <= 0 ? 'Gracias por apoyar · vuelve mañana' : espera > 0 ? 'Disponible en ' + Math.ceil(espera / 60000) + ' min' : 'Gana un emote o cosmético · quedan ' + quedan + ' hoy';
    btn.disabled = quedan <= 0 || espera > 0;
    btn.innerHTML = 'VER ANUNCIO · APOYAR EL JUEGO<small>' + sub + '</small>';
  }
  async function verConPremio() {
    const st = estadoPremio(); if (st.quedan <= 0 || st.espera > 0) return;
    btn.disabled = true;
    const visto = await mostrar({ conPremio: true });
    if (visto) {
      st.s.n++; st.s.t = Date.now(); wr('bsb_ad_premio', st.s);
      let dado = false;
      try { if (window.CF_REWARD) dado = CF_REWARD('¡GRACIAS POR APOYAR!'); } catch (e) { }
      alertaSuave(dado && window.CF_LAST_REWARD ? '¡Gracias por apoyar el juego! Ganaste ' + CF_LAST_REWARD + '.' : '¡Gracias por apoyar el juego! Ya tienes todos los premios.');
    }
    pintarBoton();
  }
  function alertaSuave(txt) {
    mount(); $('ad-tag').textContent = 'CALFIGHT'; $('ad-slot').textContent = txt; $('ad-msg').textContent = '';
    $('ad-skip').style.display = 'none'; $('ad-close').style.display = ''; $('ad-close').textContent = 'CERRAR';
    $('ad-close').onclick = () => ov.classList.remove('on'); ov.classList.add('on');
  }
  function armarBoton() {
    const title = document.getElementById('title');
    if (!activo || !title || document.getElementById('tad')) return;
    btn = document.createElement('button'); btn.type = 'button'; btn.id = 'tad';
    btn.addEventListener('click', verConPremio);
    title.appendChild(btn);
    pintarBoton(); setInterval(pintarBoton, 30000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', armarBoton); else armarBoton();

  window.CF_ANUNCIOS = { entrePartidas, activo: !!activo, proveedor: PROV };
})();
