// ====================================================================
// CONTROLES PERSONALIZABLES Y VISIBILIDAD DEL HUD
// Maneja el remapeo de teclas (BINDS), sensibilidad de cámara,
// auto-correr y los interruptores de visibilidad del HUD (HUD_CFG).
// ====================================================================
window.CF_UI = window.CF_UI || {};

window.CF_UI.crearControlesHud = function crearControlesHud(dep) {
  'use strict';
  const { $, G, SEA, BINDS, BINDS_DEF, BINDS_LABELS, bindKeyLabel, clamp, buildSkillBar, openSettings, showSettingsCat, seaEventsUi, triggerWhaleEvent, setPause, getMM } = dep;

  let BIND_WAIT = null;

  function saveBinds() {
    try { localStorage.setItem('bsb_binds_v1', JSON.stringify(BINDS)); } catch (e) { }
    bindsSyncUI();
  }

  function bindsSyncUI() {
    const list = $('binds-list');
    if (list) {
      list.innerHTML = '';
      for (const k of Object.keys(BINDS_DEF)) {
        const row = document.createElement('div');
        row.className = 'bind-row';
        const lbl = document.createElement('span');
        lbl.textContent = (BINDS_LABELS.find(x => x[0] === k) || [])[1] || k;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bind-btn' + (BIND_WAIT === k ? ' wait' : '');
        btn.textContent = BIND_WAIT === k ? 'Presiona tecla…' : bindKeyLabel(BINDS[k]);
        btn.addEventListener('click', e => {
          e.stopPropagation();
          BIND_WAIT = BIND_WAIT === k ? null : k;
          bindsSyncUI();
        });
        row.append(lbl, btn);
        list.appendChild(row);
      }
    }
    if ($('bookkbd')) $('bookkbd').textContent = bindKeyLabel(BINDS.guide);
    document.querySelectorAll('[data-bind-lbl]').forEach(el => {
      const id = el.dataset.bindLbl;
      if (id === 'move') el.textContent = `${bindKeyLabel(BINDS.forward)} ${bindKeyLabel(BINDS.left)} ${bindKeyLabel(BINDS.back)} ${bindKeyLabel(BINDS.right)}`;
      else if (id === 'skills') el.textContent = `${bindKeyLabel(BINDS.skill1)} ${bindKeyLabel(BINDS.skill2)} ${bindKeyLabel(BINDS.skill3)} ${bindKeyLabel(BINDS.skill4)}`;
      else if (BINDS[id]) el.textContent = bindKeyLabel(BINDS[id]);
    });
    if ($('cam-sens')) {
      $('cam-sens').value = String(G.camSens || 1);
      if ($('cam-sens-o')) $('cam-sens-o').textContent = (G.camSens || 1).toFixed(1) + '×';
      if (!$('cam-sens')._boundCtl) {
        $('cam-sens')._boundCtl = true;
        $('cam-sens').addEventListener('input', e => {
          G.camSens = clamp(parseFloat(e.target.value) || 1, 0.3, 2.5);
          if ($('cam-sens-o')) $('cam-sens-o').textContent = G.camSens.toFixed(1) + '×';
          try { localStorage.setItem('bsb_cam_sens', String(G.camSens)); } catch (err) { }
        });
      }
    }
    if ($('opt-autorun')) {
      $('opt-autorun').checked = G.autoRun !== false;
      if (!$('opt-autorun')._boundCtl) {
        $('opt-autorun')._boundCtl = true;
        $('opt-autorun').addEventListener('change', e => {
          G.autoRun = !!e.target.checked;
          try { localStorage.setItem('bsb_autorun', G.autoRun ? '1' : '0'); } catch (err) { }
        });
      }
    }
    if (G.player) buildSkillBar(G.player);
  }

  addEventListener('keydown', e => {
    if (!BIND_WAIT) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.code !== 'Escape') BINDS[BIND_WAIT] = e.code;
    BIND_WAIT = null;
    saveBinds();
  }, true);

  if ($('binds-reset')) $('binds-reset').addEventListener('click', () => { BIND_WAIT = null; Object.assign(BINDS, BINDS_DEF); saveBinds(); });
  if ($('cfg-open-binds')) $('cfg-open-binds').addEventListener('click', () => { openSettings(); showSettingsCat('ctl'); bindsSyncUI(); });

  const HUD_CFG = { all: false, vitals: true, skills: true, combo: true, nums: true, feed: true, topl: true, plates: true };
  try {
    const savedHud = JSON.parse(localStorage.getItem('bsb_hud_cfg_v1') || 'null');
    if (savedHud && typeof savedHud === 'object') Object.assign(HUD_CFG, savedHud);
  } catch (e) { }

  function applyHudCfg() {
    document.body.classList.toggle('hide-hud-all', !!HUD_CFG.all);
    document.body.classList.toggle('hide-hud-vitals', !HUD_CFG.vitals);
    document.body.classList.toggle('hide-hud-skills', !HUD_CFG.skills);
    document.body.classList.toggle('hide-hud-combo', !HUD_CFG.combo);
    document.body.classList.toggle('hide-hud-nums', !HUD_CFG.nums);
    document.body.classList.toggle('hide-hud-feed', !HUD_CFG.feed);
    document.body.classList.toggle('hide-hud-topl', !HUD_CFG.topl);
    document.body.classList.toggle('hide-hud-plates', !HUD_CFG.plates);
    try { localStorage.setItem('bsb_hud_cfg_v1', JSON.stringify(HUD_CFG)); } catch (e) { }
  }

  function hudSyncUI() {
    const bindChk = (id, key) => {
      const el = $(id); if (!el) return;
      el.checked = !!HUD_CFG[key];
      if (!el._boundHud) {
        el._boundHud = true;
        el.addEventListener('change', () => { HUD_CFG[key] = el.checked; applyHudCfg(); });
      }
    };
    bindChk('hud-hide-all', 'all');
    bindChk('hud-vitals', 'vitals');
    bindChk('hud-skills', 'skills');
    bindChk('hud-combo', 'combo');
    bindChk('hud-nums', 'nums');
    bindChk('hud-feed', 'feed');
    bindChk('hud-topl', 'topl');
    bindChk('hud-plates', 'plates');
    const sh = $('opt-sharks');
    if (sh) {
      sh.checked = SEA.sharksOn !== false;
      if (!sh._bound) { sh._bound = true; sh.addEventListener('change', () => { SEA.sharksOn = sh.checked; try { localStorage.setItem('bsb_sea_sharks', sh.checked ? '1' : '0'); } catch (e) { } }); }
    }
    seaEventsUi();
    const wh = $('opt-whale');
    if (wh) {
      wh.checked = SEA.whaleAuto !== false;
      if (!wh._bound) { wh._bound = true; wh.addEventListener('change', () => { SEA.whaleAuto = wh.checked; try { localStorage.setItem('bsb_sea_whale', wh.checked ? '1' : '0'); } catch (e) { } }); }
    }
    const mm = getMM ? getMM() : null;
    const mz = $('mm-zoom'), mzv = $('mm-zoom-o');
    if (mz && mm) {
      mz.value = mm.zoom;
      if (mzv) mzv.textContent = mm.zoom.toFixed(1) + '×';
    }
  }

  applyHudCfg();
  bindsSyncUI();

  if ($('btn-whale-now')) $('btn-whale-now').addEventListener('click', () => {
    triggerWhaleEvent(true);
    if (G.paused) setPause(false);
  });

  return {
    get BIND_WAIT() { return BIND_WAIT; },
    set BIND_WAIT(v) { BIND_WAIT = v; },
    HUD_CFG, saveBinds, bindsSyncUI, applyHudCfg, hudSyncUI,
  };
};
