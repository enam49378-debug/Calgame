/* ===== RANGO ESPECIAL · CALSITO =====
   Quien tiene el rol Calsito (lo da el Owner desde Amigos; js/red/cuentas_social.js lo avisa con el evento 'cf-mi-rol'):
   - puede jugar los personajes en desarrollo (js/game.js EN_DESARROLLO, hoy Sekza);
   - recibe TODOS los emotes y cosméticos gratis, pero se canjean A MANO desde este cartel.
   Cada canje tiene su PRESENTACIÓN (estilo "te llegó algo nuevo"): rayos del color de la rareza, visor 3D con tu luchador haciendo
   el emote o con el cosmético puesto (CF_EMOTES.previewTo / CF_COS.previewTo) y el nombre. "Canjear todo" los muestra uno tras otro.
   El cartel aparece solo una vez por sesión mientras quede algo sin canjear; después queda el botón "🎁 Calsito" abajo a la izquierda.
   NOVEDADES: los emotes nuevos hechos con tools/emote_rapido.py (id 300 o más) son gratis para todos (k: 0), así que no hay nada
   que "canjear"; igual el Calsito los ve con su presentación "¡NUEVO!" una vez (se anotan en localStorage cf_calsito_vistos).
   Lo canjeado se guarda igual que los premios por kills (window.CF_LOOT → localStorage bsb_loot).
   Para probarlo en local sin cuenta: ?calsito=1 en la dirección. */
(function () {
  'use strict';
  // ---- el paquete: 'todos' o una lista de ids
  const PAQUETE = {
    emotes: 'todos',                   // 'todos' = cada emote que no es gratis para todos (incluye los del jefe)
    cosmeticos: 'todos',               // igual con los cosméticos
    personajes: ['Sekza', 'Rocket'],   // solo para el texto: el acceso real lo da EN_DESARROLLO en js/game.js
  };
  const SLOT_ES = { head: 'Cabeza', face: 'Cara', back: 'Espalda', shoulders: 'Hombros', aura: 'Aura' };
  const RAREZA = {
    mitico: { n: 'MÍTICO', c: '#ff4fd8', c2: '#7a1cff' },
    legendario: { n: 'LEGENDARIO', c: '#ffb020', c2: '#ff5a1f' },
    epico: { n: 'ÉPICO', c: '#b06bff', c2: '#5a2bd6' },
    raro: { n: 'RARO', c: '#3ec5ff', c2: '#1f62ff' },
    pc: { n: 'EXCLUSIVO PC', c: '#38bdf8', c2: '#0284c7' },
    nuevo: { n: 'NOVEDAD', c: '#4ade80', c2: '#0f9d58' },
  };
  const NOVEDAD_DESDE_ID = 300;      // emotes de la carpeta emotes/ (emote_rapido) que son gratis para todos
  const vistos = () => { try { return new Set(JSON.parse(localStorage.getItem('cf_calsito_vistos') || '[]')); } catch (e) { return new Set(); } };
  const verNovedad = id => { const v = vistos(); v.add(id); try { localStorage.setItem('cf_calsito_vistos', JSON.stringify([...v])); } catch (e) { } };
  const rarezaDe = o => o.pc ? 'pc' : o.boss ? 'mitico' : (o.k >= 80 ? 'legendario' : o.k >= 30 ? 'epico' : 'raro');
  const prueba = /[?&]calsito=1\b/.test(location.search) && /^(localhost|127\.|\[::1\])/.test(location.hostname);
  const pruebaPc = /[?&]pcreward=1\b/.test(location.search) && /^(localhost|127\.|\[::1\])/.test(location.hostname);
  const esCalsito = () => window.CF_MI_ROL === 'calsito' || prueba;
  const esPcApp = () => !!window.__CF_PC_APP || pruebaPc;
  let visto = false, vistoPc = false, el = null, boton = null, botonPc = null, rev = null;

  const listo = () => !!(window.CF_LOOT && window.CF_LOOT_SAVE && window.CF_EMOTES && window.CF_COS);
  const items = () => {
    const em = new Map(CF_EMOTES.list().map(e => [e.id, e])), co = new Map(CF_COS.list().map(c => [c.id, c]));
    const idsE = PAQUETE.emotes === 'todos' ? [...em.values()].filter(e => e.k > 0 || e.boss).map(e => e.id) : PAQUETE.emotes;
    const idsC = PAQUETE.cosmeticos === 'todos' ? [...co.values()].filter(c => !c.free && !c.pc).map(c => c.id) : PAQUETE.cosmeticos;
    const vs = vistos();
    const nuevos = [...em.values()].filter(e => e.id >= NOVEDAD_DESDE_ID && !(e.k > 0 || e.boss))
      .map(e => ({ t: 'e', id: e.id, n: e.n, tipo: 'EMOTE · NUEVO', r: 'nuevo', libre: true, hecho: vs.has(e.id) }));
    return [
      ...nuevos,
      ...idsE.filter(id => em.has(id)).map(id => { const e = em.get(id); return { t: 'e', id, n: e.n, tipo: 'EMOTE', r: rarezaDe(e), hecho: CF_LOOT.e.includes(id) }; }),
      ...idsC.filter(id => co.has(id)).map(id => { const c = co.get(id); return { t: 'c', id, n: c.n, tipo: 'COSMÉTICO · ' + (SLOT_ES[c.slot] || '').toUpperCase(), r: rarezaDe(c), hecho: CF_LOOT.c.includes(id) }; }),
    ];
  };
  const itemsPc = () => CF_COS.list().filter(c => c.pc).map(c => ({
    t: 'c', id: c.id, n: c.n, tipo: 'COSMÉTICO · ' + (SLOT_ES[c.slot] || '').toUpperCase(), r: 'pc', hecho: CF_LOOT.c.includes(c.id),
  }));
  const pendientes = () => items().filter(x => !x.hecho).length;
  const pendientesPc = () => itemsPc().filter(x => !x.hecho).length;
  function canjear(x) {
    if (x.libre) verNovedad(x.id);
    else if (x.t === 'e') { if (!CF_LOOT.e.includes(x.id)) { CF_LOOT.e.push(x.id); CF_LOOT_SAVE(); } }
    else CF_COS.unlock(x.id);
  }
  const ruido = (k, v) => { try { if (window.sfx) window.sfx(k, null, v); } catch (e) { } };

  function estilos() {
    if (document.getElementById('cf-rango-css')) return;
    const st = document.createElement('style'); st.id = 'cf-rango-css';
    st.textContent = `
#cf-rango{position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;background:rgba(6,8,16,.72);backdrop-filter:blur(4px);animation:cfrIn .25s ease-out;font-family:var(--body,system-ui)}
#cf-rango .cfr-box{width:min(620px,94vw);max-height:88vh;display:flex;flex-direction:column;background:#1b1e27;box-shadow:0 0 0 1px rgba(255,255,255,.08),0 30px 80px rgba(0,0,0,.6);clip-path:polygon(0 0,100% 0,100% calc(100% - 46px),calc(100% - 46px) 100%,0 100%);animation:cfrPop .35s cubic-bezier(.2,1.3,.4,1);position:relative}
#cf-rango .cfr-box::after{content:"";position:absolute;right:0;bottom:0;width:62px;height:62px;background:#ffb020;clip-path:polygon(100% 0,100% 100%,0 100%)}
#cf-rango .cfr-head{display:flex;align-items:center;gap:14px;background:#ffb020;color:#14151b;padding:12px 18px}
#cf-rango .cfr-head img{width:40px;height:40px;image-rendering:pixelated;filter:drop-shadow(2px 2px 0 rgba(0,0,0,.35))}
#cf-rango .cfr-k{font:700 10px var(--body,system-ui);letter-spacing:.42em}
#cf-rango h2{margin:0;font:400 26px var(--display,Impact);letter-spacing:.34em;line-height:1.05}
#cf-rango .cfr-body{padding:14px 18px 0;overflow:auto;color:#d9dbe4}
#cf-rango p{margin:0 0 9px;line-height:1.45;font-size:13px}
#cf-rango p b{color:#ffb020}
#cf-rango ul{list-style:none;margin:8px 0 6px;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:6px}
#cf-rango li{display:flex;align-items:center;gap:8px;padding:8px 9px 8px 12px;background:rgba(255,255,255,.04);border-left:3px solid var(--rc);position:relative}
#cf-rango li .cfr-n{flex:1;min-width:0;font-weight:800;color:#fff;font-size:12.5px;line-height:1.2}
#cf-rango li .cfr-t{display:block;font:700 9px var(--body,system-ui);color:var(--rc);letter-spacing:.14em;margin-top:2px}
#cf-rango button{cursor:pointer;border:0;font:800 11px var(--body,system-ui);letter-spacing:.14em;padding:7px 12px;clip-path:polygon(6px 0,100% 0,calc(100% - 6px) 100%,0 100%)}
#cf-rango li button{background:#ffb020;color:#14151b}
#cf-rango li button:hover,#cf-rango .cfr-todo:hover{filter:brightness(1.12)}
#cf-rango li.ok{opacity:.5}
#cf-rango li.ok button{background:transparent;color:#7ee2a0;cursor:default}
#cf-rango .cfr-pie{display:flex;gap:8px;justify-content:flex-end;padding:12px 70px 16px 18px}
#cf-rango .cfr-todo{background:#ffb020;color:#14151b;font-size:13px;padding:10px 20px}
#cf-rango .cfr-x{background:rgba(255,255,255,.08);color:#d9dbe4}
#cf-rango-btn{position:fixed;left:14px;bottom:14px;z-index:60;cursor:pointer;border:0;padding:9px 16px;background:#ffb020;color:#14151b;font:800 11px var(--body,system-ui);letter-spacing:.14em;clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%);animation:cfrLate 1.6s ease-in-out infinite}
#cf-rango-pc-btn{position:fixed;left:14px;bottom:56px;z-index:60;cursor:pointer;border:0;padding:9px 16px;background:#38bdf8;color:#04121f;font:800 11px var(--body,system-ui);letter-spacing:.14em;clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%);animation:cfrLate 1.6s ease-in-out infinite}
body.has-match #cf-rango-btn,body.has-match #cf-rango-pc-btn{display:none}
#cf-rango.pc .cfr-head,#cf-rango.pc .cfr-box::after,#cf-rango.pc li button,#cf-rango.pc .cfr-todo{background:#38bdf8;color:#04121f}
#cf-rango.pc p b{color:#67e8f9}
/* ---- presentación de cada premio */
#cf-rev{position:fixed;inset:0;z-index:9100;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;background:radial-gradient(ellipse at 50% 42%,var(--rc2) 0%,rgba(10,11,18,0) 62%),#0a0b12;font-family:var(--body,system-ui);color:#fff;animation:cfrIn .2s ease-out}
#cf-rev .rays{position:absolute;left:50%;top:44%;width:220vmax;height:220vmax;margin:-110vmax 0 0 -110vmax;background:repeating-conic-gradient(from 0deg,rgba(255,255,255,.10) 0deg 6deg,transparent 6deg 18deg);mask:radial-gradient(circle,#000 0,transparent 42%);-webkit-mask:radial-gradient(circle,#000 0,transparent 42%);animation:cfrGira 24s linear infinite}
#cf-rev .flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
#cf-rev.go .flash{animation:cfrFlash .5s ease-out}
#cf-rev .stage{position:relative;width:min(440px,80vw);height:min(440px,52vh)}
#cf-rev .stage::before{content:"";position:absolute;left:50%;bottom:6%;width:62%;height:12%;transform:translateX(-50%);background:radial-gradient(ellipse,var(--rc) 0,transparent 70%);opacity:.55;filter:blur(4px)}
#cf-rev canvas{position:absolute;inset:0;width:100%;height:100%}
#cf-rev .nuevo{position:relative;font:800 12px var(--body,system-ui);letter-spacing:.6em;color:#14151b;background:#ffb020;padding:5px 14px 5px 20px;clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%);opacity:0;transform:translateY(14px)}
#cf-rev h3{position:relative;margin:10px 0 4px;font:400 clamp(30px,6vw,54px) var(--display,Impact);letter-spacing:.12em;text-transform:uppercase;text-shadow:0 4px 0 rgba(0,0,0,.35),0 0 30px var(--rc);opacity:0;transform:scale(1.4)}
#cf-rev .tipo{position:relative;display:flex;gap:10px;align-items:center;font:700 12px var(--body,system-ui);letter-spacing:.28em;opacity:0}
#cf-rev .tipo i{font-style:normal;padding:3px 10px;background:var(--rc);color:#0a0b12;clip-path:polygon(6px 0,100% 0,calc(100% - 6px) 100%,0 100%)}
#cf-rev .cont{position:relative;margin-top:22px;display:flex;gap:10px;opacity:0}
#cf-rev .cont button{cursor:pointer;border:0;font:800 13px var(--body,system-ui);letter-spacing:.2em;padding:12px 26px;clip-path:polygon(10px 0,100% 0,calc(100% - 10px) 100%,0 100%)}
#cf-rev .sig{background:#ffb020;color:#14151b}
#cf-rev .sal{background:rgba(255,255,255,.1);color:#ddd}
#cf-rev .cnt{position:absolute;top:18px;right:22px;font:700 11px var(--body,system-ui);letter-spacing:.3em;color:rgba(255,255,255,.6)}
#cf-rev .sin3d{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:120px}
#cf-rev.go .nuevo{animation:cfrSube .4s .35s ease-out forwards}
#cf-rev.go h3{animation:cfrGolpe .45s .5s cubic-bezier(.2,1.5,.4,1) forwards}
#cf-rev.go .tipo{animation:cfrSube .4s .75s ease-out forwards}
#cf-rev.go .cont{animation:cfrSube .4s 1s ease-out forwards}
@keyframes cfrIn{from{opacity:0}}
@keyframes cfrPop{from{transform:translateY(20px) scale(.96);opacity:0}}
@keyframes cfrLate{50%{filter:brightness(1.18)}}
@keyframes cfrGira{to{transform:rotate(360deg)}}
@keyframes cfrFlash{0%{opacity:.85}100%{opacity:0}}
@keyframes cfrSube{to{opacity:1;transform:none}}
@keyframes cfrGolpe{to{opacity:1;transform:none}}`;
    document.head.appendChild(st);
  }

  function pintarBoton() {
    const n = esCalsito() && listo() ? pendientes() : 0;
    if (!n) { if (boton) { boton.remove(); boton = null; } }
    else {
      estilos();
      if (!boton) { boton = document.createElement('button'); boton.id = 'cf-rango-btn'; boton.type = 'button'; boton.onclick = abrir; document.body.appendChild(boton); }
      boton.textContent = `🎁 CALSITO · ${n} PARA CANJEAR`;
    }
    const npc = esPcApp() && listo() ? pendientesPc() : 0;
    if (!npc) { if (botonPc) { botonPc.remove(); botonPc = null; } }
    else {
      estilos();
      if (!botonPc) { botonPc = document.createElement('button'); botonPc.id = 'cf-rango-pc-btn'; botonPc.type = 'button'; botonPc.onclick = abrirPc; document.body.appendChild(botonPc); }
      botonPc.textContent = `🎁 EDICIÓN PC · ${npc} PARA CANJEAR`;
      botonPc.style.bottom = n ? '56px' : '14px';
    }
  }

  // ---------------------------------------------------------------- presentación (uno o varios seguidos)
  function presentar(cola, alTerminar) {
    estilos(); if (rev) rev.cerrar();
    const R = document.createElement('div'); R.id = 'cf-rev';
    R.innerHTML = '<div class="rays"></div><div class="flash"></div><div class="cnt"></div><div class="stage"><canvas></canvas></div><div class="nuevo">¡NUEVO!</div><h3></h3><div class="tipo"><i></i><span></span></div><div class="cont"><button type="button" class="sal">SALTAR TODO</button><button type="button" class="sig">CONTINUAR</button></div>';
    document.body.appendChild(R);
    let i = -1, visor = null;
    const stage = R.querySelector('.stage');
    const mostrar = () => {
      if (visor) { visor.stop(); visor = null; }
      i++; if (i >= cola.length) return cerrar();
      const x = cola[i], ra = RAREZA[x.r] || RAREZA.raro;
      R.style.setProperty('--rc', ra.c); R.style.setProperty('--rc2', ra.c2 + '66');
      R.querySelector('h3').textContent = x.n;
      R.querySelector('.tipo i').textContent = ra.n; R.querySelector('.tipo span').textContent = x.tipo;
      R.querySelector('.cnt').textContent = cola.length > 1 ? `${i + 1} / ${cola.length}` : '';
      R.querySelector('.sig').textContent = i < cola.length - 1 ? 'SIGUIENTE' : 'CONTINUAR';
      R.querySelector('.sal').hidden = cola.length < 2 || i >= cola.length - 1;
      // canvas nuevo por premio: cada visor tiene su propio contexto WebGL y se libera al pasar al siguiente
      stage.innerHTML = '<canvas></canvas>';
      try { visor = (x.t === 'e' ? CF_EMOTES : CF_COS).previewTo(stage.firstChild, x.id); } catch (e) { console.warn('presentación sin 3D', e); visor = null; }
      if (!visor) stage.innerHTML = '<div class="sin3d">' + (x.t === 'e' ? '💃' : '✨') + '</div>';
      R.classList.remove('go'); void R.offsetWidth; R.classList.add('go');
      ruido(x.r === 'mitico' || x.r === 'legendario' ? 'an_hit_heavy' : 'an_hit_mid', .5);
    };
    const cerrar = () => { if (visor) { visor.stop(); visor = null; } R.remove(); if (rev === api) rev = null; if (alTerminar) alTerminar(); };
    const api = { cerrar };
    R.querySelector('.sig').onclick = mostrar;
    R.querySelector('.sal').onclick = cerrar;
    const tecla = e => { if (!document.body.contains(R)) return removeEventListener('keydown', tecla, true); if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); cerrar(); } else if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); mostrar(); } };
    addEventListener('keydown', tecla, true);
    rev = api; mostrar();
  }

  function cerrar() { if (el) { el.remove(); el = null; } pintarBoton(); }
  function abrir() {
    if (!listo()) return;
    estilos(); if (el) el.remove();
    el = document.createElement('div'); el.id = 'cf-rango';
    el.innerHTML = `<div class="cfr-box" role="dialog" aria-label="Rango especial Calsito">
      <div class="cfr-head"><img src="assets/cal-role.png" alt=""><div><div class="cfr-k">RANGO ESPECIAL</div><h2>CALSITO</h2></div></div>
      <div class="cfr-body">
        <p>¡Tenés el rango <b>Calsito</b>! Te lo dio el Owner porque sos parte del grupo que ayuda a probar <b>CalFight</b> antes que nadie.</p>
        <p>Por eso podés jugar los <b>personajes en desarrollo</b> (ahora: <b>${PAQUETE.personajes.join(', ')}</b>) y te regalamos <b>todos los emotes y cosméticos</b> del juego. Canjealos cuando quieras.</p>
        <ul></ul>
      </div>
      <div class="cfr-pie"><button type="button" class="cfr-x">CERRAR</button><button type="button" class="cfr-todo">CANJEAR TODO</button></div></div>`;
    const ul = el.querySelector('ul');
    const lista = () => {
      ul.innerHTML = '';
      for (const x of items()) {
        const ra = RAREZA[x.r] || RAREZA.raro;
        const li = document.createElement('li'); li.className = x.hecho ? 'ok' : ''; li.style.setProperty('--rc', ra.c);
        const n = document.createElement('span'); n.className = 'cfr-n'; n.textContent = x.n;
        const t = document.createElement('span'); t.className = 'cfr-t'; t.textContent = ra.n + ' · ' + x.tipo; n.appendChild(t);
        const b = document.createElement('button'); b.type = 'button'; b.textContent = x.hecho ? '✓' : (x.libre ? 'VER' : 'CANJEAR');
        if (!x.hecho) b.onclick = () => { canjear(x); lista(); presentar([x]); };
        li.append(n, b); ul.appendChild(li);
      }
      el.querySelector('.cfr-todo').hidden = !pendientes();
      pintarBoton();
    };
    el.querySelector('.cfr-todo').onclick = () => { const cola = items().filter(x => !x.hecho); for (const x of cola) canjear(x); lista(); presentar(cola); };
    el.querySelector('.cfr-x').onclick = cerrar;
    el.addEventListener('click', e => { if (e.target === el) cerrar(); });
    lista();
    document.body.appendChild(el);
  }

  function abrirPc() {
    if (!listo()) return;
    estilos(); if (el) el.remove();
    el = document.createElement('div'); el.id = 'cf-rango'; el.className = 'pc';
    el.innerHTML = `<div class="cfr-box" role="dialog" aria-label="Recompensa Edición PC">
      <div class="cfr-head"><img src="assets/calfight_icon.png" alt=""><div><div class="cfr-k">RECOMPENSA EXCLUSIVA</div><h2>EDICIÓN PC</h2></div></div>
      <div class="cfr-body">
        <p>¡Gracias por pasarte a <b>CalFight Edición PC</b>! Por jugar desde el launcher nativo de Windows desbloqueaste cosméticos <b>exclusivos de Pionero PC</b>.</p>
        <p>Canjéalos ahora y equípalos en <b>Cosméticos</b>: los demás jugadores también los verán en vivo en las salas.</p>
        <ul></ul>
      </div>
      <div class="cfr-pie"><button type="button" class="cfr-x">CERRAR</button><button type="button" class="cfr-todo">CANJEAR TODO</button></div></div>`;
    const ul = el.querySelector('ul');
    const lista = () => {
      ul.innerHTML = '';
      for (const x of itemsPc()) {
        const ra = RAREZA[x.r] || RAREZA.pc;
        const li = document.createElement('li'); li.className = x.hecho ? 'ok' : ''; li.style.setProperty('--rc', ra.c);
        const n = document.createElement('span'); n.className = 'cfr-n'; n.textContent = x.n;
        const t = document.createElement('span'); t.className = 'cfr-t'; t.textContent = ra.n + ' · ' + x.tipo; n.appendChild(t);
        const b = document.createElement('button'); b.type = 'button'; b.textContent = x.hecho ? '✓' : 'CANJEAR';
        if (!x.hecho) b.onclick = () => { canjear(x); lista(); presentar([x]); };
        li.append(n, b); ul.appendChild(li);
      }
      el.querySelector('.cfr-todo').hidden = !pendientesPc();
      pintarBoton();
    };
    el.querySelector('.cfr-todo').onclick = () => { const cola = itemsPc().filter(x => !x.hecho); for (const x of cola) canjear(x); lista(); presentar(cola); };
    el.querySelector('.cfr-x').onclick = cerrar;
    el.addEventListener('click', e => { if (e.target === el) cerrar(); });
    lista();
    document.body.appendChild(el);
  }

  function revisar() {
    if (!esCalsito() && !esPcApp()) { pintarBoton(); return; }
    if (!listo()) { setTimeout(revisar, 800); return; }
    pintarBoton();
    const carga = document.getElementById('loading-screen');
    const cargando = carga && carga.offsetParent !== null && getComputedStyle(carga).display !== 'none' && getComputedStyle(carga).visibility !== 'hidden' && +getComputedStyle(carga).opacity > .05;
    if (cargando) { setTimeout(revisar, 700); return; }
    if (esPcApp() && !vistoPc && pendientesPc() && !document.body.classList.contains('has-match')) {
      vistoPc = true; setTimeout(abrirPc, 900); return;
    }
    if (esCalsito() && !visto && pendientes() && !document.body.classList.contains('has-match')) {
      visto = true; setTimeout(abrir, 900);
    }
  }
  window.addEventListener('cf-mi-rol', revisar);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', revisar); else revisar();
  window.CF_RANGO = { abrir, abrirPc, presentar, PAQUETE };
})();
