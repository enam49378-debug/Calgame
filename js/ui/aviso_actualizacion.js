/* ===== AVISO GLOBAL DE ACTUALIZACIÓN Y REINICIO DE SERVIDORES =====
   Revisa periódicamente /version.json (o https://calfight.vercel.app/version.json en Edición PC).
   Cuando se sube una versión más nueva que window.CF_VERSION, muestra un banner global visible
   en TODAS las pantallas (menú de inicio, selector de personajes y en plena partida) con cuenta
   regresiva de reinicio y actualización automática. */
(function () {
  'use strict';

  const CHECK_MS = 45000;
  const REMOTE_URL = 'https://calfight.vercel.app/version.json';
  let shown = false;
  let timer = 0;
  let bar = null;

  function cmpVer(a, b) {
    const pa = String(a || '').replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
    const pb = String(b || '').replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
    const len = Math.max(pa.length, pb.length);
    for (let i = 0; i < len; i++) {
      const da = pa[i] || 0, db = pb[i] || 0;
      if (da !== db) return da > db ? 1 : -1;
    }
    return 0;
  }

  function fmtSec(s) {
    const m = Math.floor(s / 60);
    const r = Math.max(0, s % 60);
    return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
  }

  function injectCss() {
    if (document.getElementById('cf-upd-css')) return;
    const st = document.createElement('style');
    st.id = 'cf-upd-css';
    st.textContent = `
#cf-upd-banner{
  position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:99999;
  width:min(680px,94vw);
  display:flex;align-items:center;gap:14px;flex-wrap:wrap;
  padding:12px 18px;border-radius:12px;
  background:linear-gradient(135deg,rgba(15,22,38,.96),rgba(28,16,24,.96));
  border:1.5px solid rgba(251,191,36,.75);
  box-shadow:0 16px 50px rgba(0,0,0,.72),0 0 28px rgba(251,191,36,.22);
  backdrop-filter:blur(12px);
  color:#f8fafc;font-family:var(--body,system-ui,sans-serif);
  animation:cfUpdIn .35s cubic-bezier(.2,1.25,.4,1);
  pointer-events:auto;
}
#cf-upd-banner .u-dot{
  width:11px;height:11px;border-radius:50%;flex:0 0 auto;
  background:#fbbf24;box-shadow:0 0 12px #fbbf24;
  animation:cfUpdPulse 1.1s ease-in-out infinite;
}
#cf-upd-banner .u-txt{flex:1;min-width:210px;line-height:1.35}
#cf-upd-banner .u-k{
  font-size:10px;font-weight:800;letter-spacing:.18em;text-transform:uppercase;
  color:#fbbf24;margin-bottom:2px;
}
#cf-upd-banner .u-m{font-size:13px;font-weight:600;color:#e2e8f0}
#cf-upd-banner .u-m b{color:#ffffff}
#cf-upd-banner .u-cd{
  font-family:ui-monospace,Consolas,monospace;font-size:18px;font-weight:800;
  color:#fbbf24;background:rgba(251,191,36,.12);
  border:1px solid rgba(251,191,36,.4);border-radius:8px;
  padding:5px 11px;letter-spacing:.06em;flex:0 0 auto;
}
#cf-upd-banner .u-act{display:flex;gap:8px;flex:0 0 auto}
#cf-upd-banner button{
  cursor:pointer;border:0;border-radius:8px;padding:8px 14px;
  font-size:11.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;
}
#cf-upd-banner .u-go{background:linear-gradient(135deg,#fbbf24,#f59e0b);color:#141008}
#cf-upd-banner .u-go:hover{filter:brightness(1.1)}
#cf-upd-banner .u-x{background:rgba(255,255,255,.1);color:#cbd5e1}
@keyframes cfUpdIn{from{opacity:0;transform:translate(-50%,-18px) scale(.96)}to{opacity:1;transform:translate(-50%,0) scale(1)}}
@keyframes cfUpdPulse{50%{opacity:.35;transform:scale(.82)}}`;
    document.head.appendChild(st);
  }

  function ping(heavy) {
    try { if (window.sfx) window.sfx(heavy ? 'an_hit_heavy' : 'an_hit_mid', null, .35); } catch (e) { }
  }

  function reloadClean() {
    try {
      const u = new URL(location.href);
      u.searchParams.set('upd', String(Date.now()));
      location.replace(u.toString());
    } catch (e) {
      location.reload();
    }
  }

  function showNotice(info) {
    if (shown) return;
    shown = true;
    injectCss();

    const isPc = !!window.__CF_PC_APP;
    const ver = (info && info.version) ? String(info.version).replace(/^v/i, '') : 'nueva';
    const baseMsg = (info && info.msg) || 'Los servidores se reiniciarán para actualizar CalFight.';
    let left = Math.max(5, Math.min(300, (info && parseInt(info.countdown, 10)) || 30));

    if (bar) bar.remove();
    bar = document.createElement('div');
    bar.id = 'cf-upd-banner';
    bar.setAttribute('role', 'alert');
    bar.innerHTML = isPc
      ? `<span class="u-dot"></span>
         <div class="u-txt">
           <div class="u-k">AVISO GLOBAL · REINICIO DE SERVIDORES (v${ver})</div>
           <div class="u-m">${baseMsg} <b>Cierra el juego y abre CalFight Launcher para actualizar.</b></div>
         </div>
         <div class="u-cd">${fmtSec(left)}</div>
         <div class="u-act">
           <button type="button" class="u-go" id="cf-upd-btn">CERRAR Y ACTUALIZAR</button>
           <button type="button" class="u-x" id="cf-upd-cls">OK</button>
         </div>`
      : `<span class="u-dot"></span>
         <div class="u-txt">
           <div class="u-k">AVISO GLOBAL · REINICIO DE SERVIDORES (v${ver})</div>
           <div class="u-m">${baseMsg} <b>El juego se recargará automáticamente.</b></div>
         </div>
         <div class="u-cd">${fmtSec(left)}</div>
         <div class="u-act">
           <button type="button" class="u-go" id="cf-upd-btn">ACTUALIZAR AHORA</button>
         </div>`;

    document.body.appendChild(bar);
    ping(true);

    const cdEl = bar.querySelector('.u-cd');
    const goBtn = bar.querySelector('#cf-upd-btn');
    const clsBtn = bar.querySelector('#cf-upd-cls');

    if (goBtn) {
      goBtn.onclick = () => {
        if (isPc) { try { window.close(); } catch (e) { } }
        else reloadClean();
      };
    }
    if (clsBtn) {
      clsBtn.onclick = () => { clearInterval(timer); if (bar) bar.remove(); };
    }

    timer = setInterval(() => {
      left--;
      if (cdEl) cdEl.textContent = fmtSec(left);
      if (left > 0 && left <= 5) ping(false);
      if (left <= 0) {
        clearInterval(timer);
        if (!isPc) reloadClean();
        else if (cdEl) cdEl.textContent = 'LISTO';
      }
    }, 1000);
  }

  async function checkNow() {
    if (shown || document.hidden) return;
    const localVer = window.CF_VERSION;
    if (!localVer) return;
    const isLocal = /^(localhost|127\.|\[::1\])/.test(location.hostname) || location.protocol === 'file:';
    const url = (window.__CF_PC_APP ? REMOTE_URL : (isLocal ? './version.json' : '/version.json')) + '?t=' + Date.now();
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.version && cmpVer(data.version, localVer) > 0) {
        showNotice(data);
      }
    } catch (e) { }
  }

  window.addEventListener('cf-server-restart', e => showNotice(e && e.detail ? e.detail : {}));
  window.CF_AVISO_UPD = {
    check: checkNow,
    probar: (ver, seg) => { shown = false; showNotice({ version: ver || '1.20.0', countdown: seg || 30 }); },
  };

  if (/[?&]test_upd=1\b/.test(location.search) && /^(localhost|127\.|\[::1\])/.test(location.hostname)) {
    setTimeout(() => showNotice({ version: '1.20.0', countdown: 30 }), 1200);
  }

  setTimeout(checkNow, 8000);
  setInterval(checkNow, CHECK_MS);
})();
