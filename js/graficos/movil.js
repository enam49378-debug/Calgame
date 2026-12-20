// ====================================================================
// MODO TELÉFONO (window.CF_MOVIL): opciones y ajustes que SOLO existen en celular/tablet.
// En PC no hace nada (no agrega opciones ni cambia gráficos). Documentado en docs/MOVIL.md.
//  - Ahorro de batería: limita a 30 FPS (apagado / automático con batería baja / siempre).
//  - Texturas livianas: filtro anisotrópico bajo (lo usa js/texturas.js al crear cada textura).
//  - Pausar al salir: si cambiás de app en una partida sola, el juego se pausa (game.js).
// Se carga antes de js/texturas.js.
// ====================================================================
window.CF_MOVIL = (function () {
  const nav = navigator, ua = nav.userAgent || '';
  const coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  // mismo criterio que CF_PERF.detectar (js/graficos/rendimiento.js)
  const movil = /Android|iPhone|iPad|iPod|Mobile|Silk|Kindle/i.test(ua) || (coarse && Math.min(screen.width || 9999, screen.height || 9999) < 900);
  const KEY = 'cf_movil_cfg_v1';
  const cfg = { ahorro: 'auto', texLivianas: true, pausarFondo: true };
  try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  const guardar = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} };
  let bateriaBaja = false, LIM = null, CFG = null;

  function ahorroActivo() { return movil && (cfg.ahorro === 'siempre' || (cfg.ahorro === 'auto' && bateriaBaja)); }
  // game/calidad_post lo llaman en cada gfxApply para que el límite de 30 FPS se sume al que eligió el jugador
  function aplicarLimite(lim, gcfg) {
    if (lim) LIM = lim; if (gcfg) CFG = gcfg; if (!LIM || !movil) return;
    const user = Number(CFG && CFG.fpsLimit) || 0;
    LIM.fps = ahorroActivo() ? (user > 0 ? Math.min(user, 30) : 30) : user;
    LIM.minDt = LIM.fps > 0 ? 1000 / LIM.fps : 0;
    LIM.skip = 0;
    document.body && document.body.classList.toggle('cf-ahorro', ahorroActivo());
  }

  function aviso(txt) {
    let t = document.getElementById('cf-movil-aviso');
    if (!t) { t = document.createElement('div'); t.id = 'cf-movil-aviso'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = txt; t.classList.add('on'); clearTimeout(aviso._t); aviso._t = setTimeout(() => t.classList.remove('on'), 3600);
  }

  // Batería (Chrome/Android; iPhone no la expone y queda en "apagado" salvo que elijas "siempre")
  function vigilarBateria() {
    if (!nav.getBattery) return;
    nav.getBattery().then(b => {
      const revisar = () => {
        const antes = bateriaBaja;
        bateriaBaja = !b.charging && b.level <= 0.2;
        if (antes !== bateriaBaja) {
          aplicarLimite();
          if (cfg.ahorro === 'auto') aviso(bateriaBaja ? 'Batería baja: ahorro activado (30 FPS)' : 'Ahorro de batería desactivado');
        }
      };
      b.addEventListener('levelchange', revisar); b.addEventListener('chargingchange', revisar); revisar();
    }).catch(() => {});
  }

  // Opciones → Gráficos: bloque "Teléfono" (solo se crea en celular)
  function opciones() {
    const sec = document.querySelector('#pause-settings section[data-cat="gfx"]');
    if (!sec || document.getElementById('movil-opts')) return;
    const box = document.createElement('div'); box.id = 'movil-opts'; box.className = 'movil-opts';
    box.innerHTML =
      '<h4>📱 Teléfono</h4>' +
      '<div class="field"><label for="movil-ahorro">Ahorro de batería</label><select id="movil-ahorro">' +
      '<option value="no">Apagado</option><option value="auto">Automático (con batería baja)</option><option value="siempre">Siempre (30 FPS)</option></select>' +
      '<small class="set-note">Juega a 30 FPS: el celular se calienta menos y la batería dura bastante más.</small></div>' +
      '<label class="field movil-chk"><input type="checkbox" id="movil-tex"><span>Texturas livianas<small class="set-note">Menos filtrado de texturas: más fluido en celulares de gama media o baja. Se nota al volver a entrar.</small></span></label>' +
      '<label class="field movil-chk"><input type="checkbox" id="movil-fondo"><span>Pausar al salir de la app<small class="set-note">Si cambiás de app o se apaga la pantalla en una partida sola, el juego queda en pausa.</small></span></label>';
    const h = sec.querySelector('h3'); (h ? h.after(box) : sec.prepend(box));
    const sel = box.querySelector('#movil-ahorro'), tex = box.querySelector('#movil-tex'), fondo = box.querySelector('#movil-fondo');
    sel.value = cfg.ahorro; tex.checked = !!cfg.texLivianas; fondo.checked = !!cfg.pausarFondo;
    sel.addEventListener('change', () => { cfg.ahorro = sel.value; guardar(); aplicarLimite(); });
    tex.addEventListener('change', () => { cfg.texLivianas = tex.checked; guardar(); });
    fondo.addEventListener('change', () => { cfg.pausarFondo = fondo.checked; guardar(); });
  }

  if (movil) {
    const listo = () => { document.body.classList.add('cf-movil'); opciones(); vigilarBateria(); aplicarLimite(); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', listo); else listo();
  }

  return {
    movil, cfg, ahorroActivo, aplicarLimite,
    estado: () => ({ movil, ahorro: ahorroActivo(), bateriaBaja, fpsLimite: LIM ? LIM.fps : null }),
    texLivianas: () => movil && !!cfg.texLivianas,
    pausarFondo: () => movil && !!cfg.pausarFondo
  };
})();
