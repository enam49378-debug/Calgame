// ====================================================================
// ESTADÍSTICAS ANÓNIMAS PARA EL DUEÑO DEL JUEGO (MQTT)
// Cada navegador guarda un resumen anónimo (sin nombre ni IP) y avisa
// cada 30 s que está en línea para el panel del dueño.
// ====================================================================
window.CF_RED = window.CF_RED || {};

window.CF_RED.crearEstadisticas = function crearEstadisticas(dep) {
  'use strict';
  const { CHARS, G, IS_GUIDE, RELAYS } = dep;

  const ST_BASE = 'calfight/st1/';
  const ST_OWNER_H = '';
  const ST = { id: '', d: null, on: true, owner: false, cl: [], push: 0 };
  const stDay = () => Math.floor(Date.now() / 864e5);

  function stLoad() {
    let o = null;
    try {
      o = JSON.parse(localStorage.getItem('bsb_st') || 'null');
      ST.owner = localStorage.getItem('bsb_owner') === '1';
      ST.on = localStorage.getItem('bsb_st_off') !== '1';
    } catch (e) { }
    ST.id = o && /^s[a-z0-9]{8,}$/.test(o.id) ? o.id : 's' + Math.random().toString(36).slice(2, 12);
    ST.d = o && o.d && o.d.v === 1 ? o.d : { v: 1, f: stDay(), l: 0, s: 0, w: 0, dy: {}, c: {}, mo: [0, 0] };
  }

  function stSave() {
    try { localStorage.setItem('bsb_st', JSON.stringify({ id: ST.id, d: ST.d })); } catch (e) { }
  }

  function stDy() {
    const t = stDay(), dy = ST.d.dy;
    if (!dy[t]) dy[t] = [0, 0, 0];
    for (const k in dy) if (+k < t - 120) delete dy[k];
    return dy[t];
  }

  function stC(id) {
    if (!CHARS[id]) return null;
    return ST.d.c[id] || (ST.d.c[id] = [0, 0, 0, 0, 0]);
  }

  const stCount = () => ST.on && !ST.owner && !G.guide && !IS_GUIDE && !/[?&]nostats/.test(location.search);

  function stClients(will) {
    if (ST.cl.length || !window.mqtt) return ST.cl;
    RELAYS.forEach((url, i) => {
      try {
        const o = {
          clientId: 'cfs_' + ST.id + '_' + i + '_' + Math.random().toString(36).slice(2, 6),
          clean: true, keepalive: 30, reconnectPeriod: 6000, connectTimeout: 8000,
        };
        if (will) o.will = { topic: ST_BASE + 'on/' + ST.id, payload: '', qos: 0, retain: true };
        const c = mqtt.connect(url, o);
        c.on('error', () => { });
        ST.cl.push(c);
      } catch (e) { }
    });
    return ST.cl;
  }

  function stPub(t, v) {
    for (const c of stClients(true)) {
      try { c.publish(ST_BASE + t + '/' + ST.id, v, { qos: 0, retain: true }); } catch (e) { }
    }
  }

  function stPush(full) {
    if (!stCount()) return;
    ST.d.l = Date.now();
    stPub('on', JSON.stringify({ c: CHARS[G.charId] ? G.charId : '', s: G.state === 'play' ? 1 : 0, m: G.mp ? 1 : 0, t: Date.now() }));
    if (full !== false) stPub('u', JSON.stringify(ST.d));
  }

  function stForget() { stPub('u', ''); stPub('on', ''); }
  function statsMatch(id, mp) { if (!stCount()) return; stDy()[1]++; const c = stC(id); if (c) c[0]++; ST.d.mo[mp ? 1 : 0]++; stSave(); stPush(); }
  function statsEnd(won) {
    if (window.CF_PROGRESO) { window.CF_PROGRESO.recordEvent('match', 1); if (won) window.CF_PROGRESO.recordEvent('win', 1); }
    if (!stCount() || !G.player) return; if (won) { ST.d.w++; const c = stC(G.player.ch.id); if (c) c[1]++; } stSave(); stPush();
  }
  function statsKill() {
    if (window.CF_PROGRESO) window.CF_PROGRESO.recordEvent('ko', 1);
    if (!stCount() || !G.player) return; const c = stC(G.player.ch.id); if (c) c[2]++;
  }
  function statsUlt(f) {
    if (f && f.isPlayer && window.CF_PROGRESO) window.CF_PROGRESO.recordEvent('ult', 1);
    if (!stCount()) return; const c = stC(f.ch.id); if (c) c[3]++;
  }

  stLoad();
  if (stCount()) { ST.d.s++; stDy()[0]++; stSave(); setTimeout(() => stPush(), 4000); }
  setInterval(() => {
    if (!stCount()) return;
    if (G.state === 'play' && !G.paused && !G.viewer && !G.guide && !document.hidden) {
      stDy()[2] += .5;
      const c = G.player && stC(G.player.ch.id);
      if (c) c[4] += .5;
      stSave();
    }
    if (document.hidden) return;
    stPush(++ST.push % 4 === 0);
  }, 30000);
  addEventListener('visibilitychange', () => { if (document.hidden && stCount()) { stSave(); stPush(); } });

  const OW = { u: new Map(), on: new Map(), cl: [], el: null, tm: 0 };
  async function stHash(k) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(k));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }

  return {
    ST_BASE, ST_OWNER_H, ST, OW,
    stDay, stLoad, stSave, stDy, stC, stCount, stClients, stPub, stPush, stForget,
    statsMatch, statsEnd, statsKill, statsUlt, stHash,
  };
};
