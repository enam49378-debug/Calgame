// ============================================================================
// js/ui/modo_dev.js
// Modo desarrollador (solo dueño), vista beta (window.CF_BETA) y panel de
// estadísticas en vivo del dueño (#owner).
// ============================================================================
window.CF_UI = window.CF_UI || {};

CF_UI.crearModoDev = function (dep) {
  const {
    $, G, CITY, CHARS, ST, OW, RELAYS, ST_BASE,
    stDay, stForget, stPush, sfx, uiAlert, uiPrompt,
  } = dep;

  // Se activa en tu PC (localhost) o con la clave del dueño (PBKDF2 con sal).
  const DEV = { on: false, p: { salt: 'e1223a6e5d5ce1833853cbce67103fe2', iter: 150000, hash: '21dda3739d45c30713ac3333f8a0a349d17115890e2d965a0f95c7a5d28e7e28' } };
  const IS_LOCAL_HOST = /^(localhost|127\.|\[::1\])/.test(location.hostname) || location.protocol === 'file:';

  // Página del editor (editor.html -> index.html?editor=1): solo para el dueño.
  function editorBoot() {
    if (!DEV.on) {
      const d = document.createElement('div');
      d.style.cssText = 'position:fixed;inset:0;z-index:100001;display:flex;align-items:center;justify-content:center;background:#17181c;color:#e6e8ee;font:15px "Segoe UI",system-ui,sans-serif;text-align:center;padding:24px';
      d.innerHTML = '<div><b style="font-size:18px">CalFight Studio</b><p style="color:#9aa1b0;max-width:420px">El editor de mapa es solo para el dueño. Abre el juego, activa el modo desarrollador y vuelve a entrar.</p><p><a href="index.html" style="color:#3db4ff">Ir al juego</a></p></div>';
      document.body.appendChild(d);
      return;
    }
    for (const id of ['title', 'menu', 'tmodal']) { const e = $(id); if (e) e.classList.add('hidden'); }
    G.state = 'menu';
    dep.meOpen();
  }

  let OWNER_BETA_PREF = true;
  // LANZAMIENTO: con true, todo lo que estaba en la vista privada (CF_BETA) lo ve TODO el mundo.
  const BETA_LANZADA = true;
  const _betaSubs = new Set();

  function devHasLocalToken() {
    try {
      const d = JSON.parse(localStorage.getItem('bsb_dev') || 'null');
      return !!(d && d.h === DEV.p.hash.slice(0, 16) && Date.now() - d.t < 30 * 864e5);
    } catch (e) { return false; }
  }

  function isOwnerBetaAllowed() {
    return !!(IS_LOCAL_HOST || DEV.on || dep.OWNER_AUTHED);
  }

  function getOwnerBeta() {
    const z = dep.ZZZ_U;
    return !!z && z.beta.value > 0.5;
  }

  function syncOwnerBeta(forceApply = false) {
    const want = (BETA_LANZADA || (isOwnerBetaAllowed() && OWNER_BETA_PREF)) ? 1 : 0;
    const z = dep.ZZZ_U;
    const prev = z ? z.beta.value : want;
    if (z) z.beta.value = want;
    if (typeof document !== 'undefined' && document.body) document.body.classList.toggle('cf-beta', want > 0.5);
    if (want !== prev || forceApply) {
      try { if (typeof dep.syncStudioBeta === 'function') dep.syncStudioBeta(dep.SH && dep.SH.fig ? dep.SH.fig.ch : null); } catch (e) { }
      try { if (typeof dep.gfxApply === 'function') dep.gfxApply(false); } catch (e) { }
      for (const fn of _betaSubs) { try { fn(want > 0.5); } catch (e) { } }
    } else {
      try { if (typeof dep.gfxSyncUI === 'function') dep.gfxSyncUI(); } catch (e) { }
    }
  }

  function setOwnerBeta(v) {
    if (!isOwnerBetaAllowed()) { OWNER_BETA_PREF = false; syncOwnerBeta(); return false; }
    OWNER_BETA_PREF = !!v;
    syncOwnerBeta(true);
    return getOwnerBeta();
  }

  window.CF_BETA = Object.freeze({
    get on() { return getOwnerBeta(); },
    isAllowed: isOwnerBetaAllowed,
    set: setOwnerBeta,
    subscribe(fn) {
      if (typeof fn !== 'function') return () => {};
      _betaSubs.add(fn);
      return () => _betaSubs.delete(fn);
    },
  });
  if (CITY.betaApply) { window.CF_BETA.subscribe(CITY.betaApply); CITY.betaApply(window.CF_BETA.on); }

  async function devHash(k) {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', enc.encode(k), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(DEV.p.salt), iterations: DEV.p.iter }, key, 256);
    return [...new Uint8Array(bits)].map(x => x.toString(16).padStart(2, '0')).join('');
  }

  function devApply() {
    document.body.classList.toggle('dev', DEV.on);
    syncOwnerBeta();
  }

  DEV.on = IS_LOCAL_HOST || devHasLocalToken();
  devApply();

  async function devUnlock() {
    if (DEV.on) return true;
    let t = { n: 0, until: 0 };
    try { t = JSON.parse(localStorage.getItem('bsb_dev_try') || 'null') || t; } catch (e) { }
    if (t.until > Date.now()) { await uiAlert('Demasiados intentos. Probá en ' + Math.ceil((t.until - Date.now()) / 60000) + ' min.'); return false; }
    const k = await uiPrompt('Clave del dueño de CalFight (modo desarrollador):', true, 'MODO DESARROLLADOR');
    if (!k) return false;
    let h = '';
    try { h = await devHash(k.trim()); } catch (e) { await uiAlert('Abrí el juego por https para usar el modo desarrollador.'); return false; }
    if (h !== DEV.p.hash) {
      t.n++; if (t.n >= 5) { t.until = Date.now() + 15 * 60000; t.n = 0; }
      try { localStorage.setItem('bsb_dev_try', JSON.stringify(t)); } catch (e) { }
      await uiAlert('Clave incorrecta.');
      return false;
    }
    try { localStorage.removeItem('bsb_dev_try'); localStorage.setItem('bsb_dev', JSON.stringify({ h: DEV.p.hash.slice(0, 16), t: Date.now() })); } catch (e) { }
    DEV.on = true; devApply(); stForget(); ST.owner = true;
    try { localStorage.setItem('bsb_owner', '1'); } catch (e) { }
    return true;
  }

  function devLock() {
    DEV.on = false;
    try { localStorage.removeItem('bsb_dev'); localStorage.removeItem('bsb_owner'); } catch (e) { }
    ST.owner = false;
    devApply();
  }

  // ---- Panel del dueño (#owner) ----
  async function ownerOpen() {
    if (!(await devUnlock())) return;
    ownerUI(); OW.el.classList.remove('hidden'); ownerConnect(); ownerRender();
    clearInterval(OW.tm); OW.tm = setInterval(ownerRender, 2000);
  }
  function ownerClose() { if (OW.el) OW.el.classList.add('hidden'); clearInterval(OW.tm); }

  function ownerConnect() {
    if (OW.cl.length || !window.mqtt) return;
    RELAYS.forEach((url, i) => {
      try {
        const c = window.mqtt.connect(url, { clientId: 'cfo_' + Math.random().toString(36).slice(2, 10) + '_' + i, clean: true, keepalive: 30, reconnectPeriod: 4000, connectTimeout: 8000 });
        c.on('connect', () => c.subscribe(ST_BASE + '#', { qos: 0 }));
        c.on('error', () => { });
        c.on('message', (topic, buf) => {
          const m = /^calfight\/st1\/(u|on)\/(s[a-z0-9]{8,14})$/.exec(topic);
          if (!m || buf.length > 20000) return;
          const map = m[1] === 'u' ? OW.u : OW.on, id = m[2];
          if (!buf.length) { map.delete(id); return; }
          let o; try { o = JSON.parse(buf.toString()); } catch (e) { return; }
          if (!o || typeof o !== 'object') return;
          if (m[1] === 'u') { if (o.v !== 1 || typeof o.dy !== 'object' || typeof o.c !== 'object') return; const old = map.get(id); if (old && (+old.l || 0) > (+o.l || 0)) return; }
          map.set(id, o);
        });
        OW.cl.push(c);
      } catch (e) { }
    });
  }

  function ownerUI() {
    if (OW.el) return;
    const st = document.createElement('style');
    st.textContent = `#owner{position:fixed;inset:0;z-index:9999;background:rgba(7,9,16,.97);color:#e8ecf4;overflow:auto;font:14px/1.4 system-ui,sans-serif;padding:18px max(16px,calc(50% - 560px))}
#owner.hidden{display:none}#owner h2{margin:0;font-size:22px;letter-spacing:.06em}#owner h3{margin:22px 0 8px;font-size:13px;letter-spacing:.12em;color:#9aa6bd}
#owner .ow-top{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap}#owner .ow-top button{background:#1c2234;color:#e8ecf4;border:1px solid #333c55;border-radius:8px;padding:7px 14px;cursor:pointer;font:inherit}
#owner .ow-kpis{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}#owner .ow-k{background:#121726;border:1px solid #232b40;border-radius:10px;padding:10px 12px}
#owner .ow-k b{display:block;font-size:26px;font-variant-numeric:tabular-nums}#owner .ow-k span{color:#9aa6bd;font-size:12px}#owner .ow-k.live b{color:#5dff9a}
#owner .ow-row{display:grid;grid-template-columns:150px 1fr 230px;gap:10px;align-items:center;margin:4px 0}#owner .ow-bar{height:16px;background:#151b2b;border-radius:4px;overflow:hidden}
#owner .ow-bar i{display:block;height:100%;border-radius:4px}#owner .ow-row small{color:#9aa6bd;font-variant-numeric:tabular-nums}#owner .ow-chips{display:flex;flex-wrap:wrap;gap:6px}
#owner .ow-chips span{background:#121726;border:1px solid #232b40;border-radius:20px;padding:3px 10px}#owner .ow-note{color:#7d889e;font-size:12px;margin-top:22px}
@media (max-width:640px){#owner .ow-row{grid-template-columns:90px 1fr;}#owner .ow-row small{grid-column:1/-1}}`;
    document.head.appendChild(st);
    const el = document.createElement('div'); el.id = 'owner'; el.className = 'hidden';
    el.innerHTML = '<div class="ow-top"><h2>PANEL DEL DUEÑO · CALFIGHT</h2><div><button type="button" id="ow-x">Cerrar</button></div></div><div id="ow-body"></div>';
    document.body.appendChild(el); OW.el = el;
    $('ow-x').addEventListener('click', ownerClose);
  }

  function ownerRender() {
    if (!OW.el || OW.el.classList.contains('hidden')) return;
    const now = Date.now(), T = stDay(), n = v => +v || 0, fmt = v => Math.round(v).toLocaleString('es');
    const live = [...OW.on.values()].filter(o => now - n(o.t) < 75000);
    const users = [...OW.u.values()];
    const days = u => Object.keys(u.dy).map(Number).filter(Number.isFinite);
    const activeIn = (a, b) => users.filter(u => days(u).some(d => d >= a && d <= b)).length;
    let ses = 0, mat = 0, min = 0, wins = 0, mo = [0, 0], ret = 0, wkSum = 0, first = T;
    const ch = {};
    for (const u of users) {
      ses += n(u.s); wins += n(u.w);
      if (Array.isArray(u.mo)) { mo[0] += n(u.mo[0]); mo[1] += n(u.mo[1]); }
      const ds = days(u); if (ds.length > 1) ret++;
      wkSum += new Set(ds.map(d => Math.floor((T - d) / 7))).size;
      first = Math.min(first, n(u.f) || T);
      for (const d of ds) { const r = u.dy[d]; if (Array.isArray(r)) { mat += n(r[1]); min += n(r[2]); } }
      for (const id in u.c) {
        if (!CHARS[id] || !Array.isArray(u.c[id])) continue;
        const a = ch[id] || (ch[id] = [0, 0, 0, 0, 0, 0]);
        for (let i = 0; i < 5; i++) a[i] += n(u.c[id][i]);
        if (n(u.c[id][0]) > 0) a[5]++;
      }
    }
    const K = (v, l, c) => `<div class="ow-k${c ? ' ' + c : ''}"><b>${v}</b><span>${l}</span></div>`;
    let h = '<h3>AHORA MISMO</h3><div class="ow-kpis">' + K(live.length, 'conectados ahora', 'live') + K(live.filter(o => o.s === 1).length, 'en una pelea') + K(live.filter(o => o.s !== 1).length, 'en el menú') + K(live.filter(o => o.s === 1 && o.m === 1).length, 'peleando online') + '</div>';
    const lc = {}; for (const o of live) if (CHARS[o.c]) lc[o.c] = (lc[o.c] || 0) + 1;
    if (Object.keys(lc).length) h += '<div class="ow-chips" style="margin-top:8px">' + Object.entries(lc).sort((a, b) => b[1] - a[1]).map(([id, c]) => `<span style="border-color:${CHARS[id].color}">${CHARS[id].name} × ${c}</span>`).join('') + '</div>';
    const weeks = Math.max(1, Math.ceil((T - first + 1) / 7));
    h += '<h3>RESUMEN</h3><div class="ow-kpis">' + K(fmt(users.length), 'jugadores distintos') + K(activeIn(T, T), 'activos hoy') + K(activeIn(T - 6, T), 'activos en 7 días') + K(activeIn(T - 29, T), 'activos en 30 días')
      + K(fmt(ses), 'veces que abrieron el juego') + K(fmt(mat), 'partidas jugadas') + K((min / 60).toFixed(1) + ' h', 'tiempo peleando') + K(users.length ? Math.round(min / users.length) + ' min' : '—', 'por jugador')
      + K(weeks, weeks === 1 ? 'semana con datos' : 'semanas con datos') + K(users.length ? (wkSum / users.length).toFixed(1) : '—', 'semanas jugadas (promedio)') + K(users.length ? Math.round(ret / users.length * 100) + '%' : '—', 'volvieron otro día')
      + K(mo[0] + mo[1] ? Math.round(mo[1] / (mo[0] + mo[1]) * 100) + '%' : '—', 'partidas online (resto con bots)') + '</div>';
    h += '<h3>POR SEMANA</h3>';
    const wk = [];
    for (let w = 11; w >= 0; w--) {
      const a = T - 6 - w * 7, b = T - w * 7; let pl = 0, m = 0, mn = 0, nu = 0;
      for (const u of users) { let any = false; for (const d of days(u)) if (d >= a && d <= b) { any = true; const r = u.dy[d]; if (Array.isArray(r)) { m += n(r[1]); mn += n(r[2]); } } if (any) pl++; const f = n(u.f); if (f >= a && f <= b) nu++; }
      wk.push({ a, pl, m, mn, nu });
    }
    const wmax = Math.max(1, ...wk.map(x => x.pl));
    const dl = d => { const t = new Date(d * 864e5); return t.getUTCDate() + '/' + (t.getUTCMonth() + 1); };
    for (const x of wk) h += `<div class="ow-row"><span>${x.a + 6 === T ? 'Esta semana' : 'Semana del ' + dl(x.a)}</span><div class="ow-bar"><i style="width:${x.pl / wmax * 100}%;background:#5d8bff"></i></div><small>${x.pl} jugadores · ${x.nu} nuevos · ${x.m} partidas · ${(x.mn / 60).toFixed(1)} h</small></div>`;
    const rows = Object.entries(ch).sort((a, b) => b[1][0] - a[1][0]), picks = rows.reduce((t, r) => t + r[1][0], 0), pmax = Math.max(1, ...rows.map(r => r[1][0]));
    h += '<h3>PERSONAJES MÁS USADOS</h3>';
    if (!rows.length) h += '<div class="ow-note">Todavía no hay partidas registradas.</div>';
    for (const [id, a] of rows) h += `<div class="ow-row"><span style="color:${CHARS[id].color}">${CHARS[id].name}</span><div class="ow-bar"><i style="width:${a[0] / pmax * 100}%;background:${CHARS[id].color}"></i></div><small>${a[0]} partidas (${picks ? Math.round(a[0] / picks * 100) : 0}%) · ${a[5]} jugadores · ${a[0] ? Math.round(a[1] / a[0] * 100) : 0}% victorias · ${a[2]} K.O. · ${a[3]} ultis · ${(a[4] / 60).toFixed(1)} h</small></div>`;
    h += `<div class="ow-note">Datos anónimos: cada navegador es un código al azar (sin nombre ni IP). Relays conectados: ${OW.cl.filter(c => c.connected).length}/${OW.cl.length} · resúmenes recibidos: ${users.length}.</div>`;
    $('ow-body').innerHTML = h;
  }

  // Botón de salir de modo desarrollador, atajo #dueno y opción de estadísticas
  $('devoff')?.addEventListener('click', () => {
    sfx('select');
    if (/^(localhost|127\.|\[::1\])/.test(location.hostname)) uiAlert('En localhost el modo desarrollador siempre está activo. Para verlo como jugador abrí la página por la web publicada.');
    else devLock();
  });
  const ownerHash = () => {
    if (/^#(dueno|due%C3%B1o|dueño|owner)$/i.test(location.hash)) {
      history.replaceState(null, '', location.pathname + location.search);
      ownerOpen();
    }
  };
  addEventListener('hashchange', ownerHash);
  setTimeout(ownerHash, 600);
  {
    const o = $('st-opt');
    if (o) {
      o.checked = ST.on;
      o.addEventListener('change', () => {
        ST.on = o.checked;
        try { localStorage.setItem('bsb_st_off', ST.on ? '0' : '1'); } catch (e) { }
        if (!ST.on) stForget(); else stPush();
      });
    }
  }

  return {
    DEV, IS_LOCAL_HOST, BETA_LANZADA,
    editorBoot, devHasLocalToken, isOwnerBetaAllowed, getOwnerBeta,
    syncOwnerBeta, setOwnerBeta, devHash, devApply, devUnlock, devLock,
    ownerOpen, ownerClose, ownerConnect, ownerUI, ownerRender, ownerHash,
  };
};
