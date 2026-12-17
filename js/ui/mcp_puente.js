// ====================================================================
// PUENTE MCP LOCAL (SOLO DESARROLLO EN LOCALHOST / PC LOCAL)
// Conecta el juego con tools/calfight_mcp.cjs (127.0.0.1:47719) para
// inspeccionar FPS, Draw Calls, UI, consola y capturas en vivo.
// ====================================================================
window.CF_UI = window.CF_UI || {};

window.CF_UI.iniciarPuenteMcp = function iniciarPuenteMcp(dep) {
  'use strict';
  const { G, GAME_VERSION, renderer, mapNow, WX, getPerfFrame, renderMain } = dep;
  const MCP_URL = 'http://127.0.0.1:47719';
  const logs = [];
  const pushLog = (lvl, args) => {
    try {
      logs.push({
        t: new Date().toISOString().slice(11, 23),
        lvl,
        msg: args.map(a => typeof a === 'string' ? a : JSON.stringify(a)).join(' ').slice(0, 400),
      });
      if (logs.length > 50) logs.shift();
    } catch (_) { }
  };

  const _ce = console.error.bind(console);
  const _cw = console.warn.bind(console);
  console.error = (...a) => { pushLog('error', a); _ce(...a); };
  console.warn = (...a) => { pushLog('warn', a); _cw(...a); };
  addEventListener('error', e => pushLog('uncaught', [e.message || String(e)]));

  function handleCmd(cmd) {
    if (cmd.type === 'status') {
      const p = G.player, ri = renderer && renderer.info && renderer.info.render;
      const pf = getPerfFrame ? getPerfFrame() : null;
      return {
        state: G.state, version: GAME_VERSION, isPcApp: !!window.__CF_PC_APP,
        fps: Math.round((pf && pf.fps) || 0),
        calls: ri ? ri.calls : 0, tris: ri ? ri.triangles : 0,
        map: mapNow ? mapNow().id : 'A',
        weather: WX ? WX.mode : '',
        hour: WX ? Math.round(WX.hour * 100) / 100 : 12,
        charId: G.charId,
        player: p ? { name: p.name, hp: Math.round(p.hp), maxHp: p.maxHp, ult: Math.round(p.ult), awak: Math.round(p.awak || 0), kills: p.kills || 0, streak: p.streak || 0 } : null,
        fighters: G.fighters ? G.fighters.length : 0,
        errors: logs.filter(l => l.lvl !== 'warn').length,
      };
    }
    if (cmd.type === 'fighters') {
      return (G.fighters || []).map(f => ({
        name: f.name, charId: f.ch && f.ch.id, isPlayer: !!f.isPlayer, dummy: f.dummy || false,
        alive: !!f.alive, hp: Math.round(f.hp), maxHp: f.maxHp, ult: Math.round(f.ult),
        streak: f.streak || 0, blocking: !!f.blocking, stun: +(f.stun || 0).toFixed(2), ragdoll: +(f.ragdoll || 0).toFixed(2),
        pos: [+(f.pos.x).toFixed(2), +(f.pos.y).toFixed(2), +(f.pos.z).toFixed(2)],
      }));
    }
    if (cmd.type === 'ui_audit') {
      const sels = ['#title button', '#title a', '#hud button', '#hud > div', '#bg-cd-hud', '#mus-hud', '#mus-dock', '#tpc-banner', '#acctbtn', '#tad'];
      const els = [];
      const seen = new Set();
      for (const s of sels) for (const el of document.querySelectorAll(s)) {
        if (seen.has(el)) continue; seen.add(el);
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 12 || r.height < 12 || r.right <= 0 || r.bottom <= 0 || r.left >= innerWidth || r.top >= innerHeight) continue;
        els.push({ id: el.id || el.className || el.tagName, rect: { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }, _el: el });
      }
      const overlaps = [];
      for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
        const a = els[i], b = els[j];
        if (a._el.contains(b._el) || b._el.contains(a._el)) continue;
        const ox = Math.max(0, Math.min(a.rect.x + a.rect.w, b.rect.x + b.rect.w) - Math.max(a.rect.x, b.rect.x));
        const oy = Math.max(0, Math.min(a.rect.y + a.rect.h, b.rect.y + b.rect.h) - Math.max(a.rect.y, b.rect.y));
        if (ox > 8 && oy > 8) overlaps.push({ a: a.id, b: b.id, overlapPx: [ox, oy] });
      }
      return { viewport: [innerWidth, innerHeight], visibleCount: els.length, overlaps };
    }
    if (cmd.type === 'console') return logs.slice(-40);
    if (cmd.type === 'eval') {
      const val = window.__ev(cmd.payload && cmd.payload.code || '');
      if (val === undefined) return 'undefined';
      try { return JSON.parse(JSON.stringify(val)); } catch (_) { return String(val); }
    }
    if (cmd.type === 'screenshot') {
      const cv = renderer && renderer.domElement;
      if (!cv) throw new Error('Canvas 3D no disponible');
      if (typeof renderMain === 'function') { try { renderMain(); } catch (_) { } }
      const maxW = Math.min(1280, Math.max(320, (cmd.payload && cmd.payload.maxWidth) || 960));
      const sc = Math.min(1, maxW / Math.max(1, cv.width));
      const out = document.createElement('canvas');
      out.width = Math.max(1, Math.round(cv.width * sc));
      out.height = Math.max(1, Math.round(cv.height * sc));
      out.getContext('2d').drawImage(cv, 0, 0, out.width, out.height);
      const b64 = out.toDataURL('image/png').replace(/^data:image\/png;base64,/, '');
      return { width: out.width, height: out.height, state: G.state, base64: b64 };
    }
    throw new Error('Comando MCP desconocido: ' + cmd.type);
  }

  let delay = 800;
  async function tick() {
    try {
      const r = await fetch(MCP_URL + '/poll', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state: G.state, version: GAME_VERSION, pc: !!window.__CF_PC_APP }),
      });
      if (!r.ok) throw new Error('offline');
      delay = 350;
      const j = await r.json();
      for (const cmd of (j.cmds || [])) {
        let payload;
        try { payload = { id: cmd.id, result: handleCmd(cmd) }; }
        catch (err) { payload = { id: cmd.id, error: String(err && err.message || err) }; }
        fetch(MCP_URL + '/reply', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }).catch(() => { });
      }
    } catch (_) {
      delay = 2500;
    }
    setTimeout(tick, delay);
  }
  setTimeout(tick, 1200);
};
