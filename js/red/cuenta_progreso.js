// ============================================================================
// js/red/cuenta_progreso.js
// Sistema de Progreso de Cuenta de CalFight:
// - Nivel, XP y Rangos competitivos (Bronce → Leyenda Aurora)
// - Misiones diarias con recompensas de XP y barra de progreso
// - Guardado en la nube (Cross-Save en Firestore `cf_saves/{uid}` + respaldo local)
//   Sincroniza: XP, misiones, cosméticos desbloqueados, personaje favorito y controles.
// ============================================================================
window.CF_PROGRESO = (function () {
  'use strict';

  const RANKS = [
    { minLv: 60, name: 'Leyenda Aurora', color: '#5ff0ff', icon: '✦' },
    { minLv: 40, name: 'Maestro',        color: '#f43f5e', icon: '◈' },
    { minLv: 25, name: 'Diamante',       color: '#a855f7', icon: '◆' },
    { minLv: 15, name: 'Platino',        color: '#38bdf8', icon: '▲' },
    { minLv: 10, name: 'Oro',            color: '#facc15', icon: '★' },
    { minLv: 5,  name: 'Plata',          color: '#cbd5e1', icon: '●' },
    { minLv: 1,  name: 'Bronce',         color: '#cd7f32', icon: '○' },
  ];

  const MISSION_POOL = [
    { id: 'ko3',    type: 'ko',    goal: 3, xp: 80,  title: 'Consigue 3 K.O. en combate' },
    { id: 'ko6',    type: 'ko',    goal: 6, xp: 130, title: 'Consigue 6 K.O. en combate' },
    { id: 'ult2',   type: 'ult',   goal: 2, xp: 70,  title: 'Activa tu Despertar (Ulti) 2 veces' },
    { id: 'ult4',   type: 'ult',   goal: 4, xp: 110, title: 'Activa tu Despertar (Ulti) 4 veces' },
    { id: 'play2',  type: 'match', goal: 2, xp: 90,  title: 'Completa 2 partidas' },
    { id: 'win1',   type: 'win',   goal: 1, xp: 100, title: 'Gana 1 partida' },
  ];

  const todayKey = () => {
    const d = new Date();
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
  };

  function dailyMissionsFor(dayStr) {
    // 3 misiones deterministas cada día (1 de K.O., 1 de Ulti, 1 de Partida/Victoria)
    let h = 0;
    for (let i = 0; i < dayStr.length; i++) h = (h * 31 + dayStr.charCodeAt(i)) >>> 0;
    const ko = MISSION_POOL[h % 2];
    const ult = MISSION_POOL[2 + ((h >> 2) % 2)];
    const mt = MISSION_POOL[4 + ((h >> 4) % 2)];
    return [ko, ult, mt].map(m => ({ id: m.id, type: m.type, goal: m.goal, xp: m.xp, title: m.title, cur: 0, claimed: false }));
  }

  let curUid = 'guest';
  let curDb = null;
  let cloudStatus = 'local'; // 'local' | 'synced' | 'syncing'
  let saveTimer = null;

  const storeKey = uid => 'cf_prog_v1_' + (uid || 'guest');

  let state = loadLocal('guest');

  function defaultState() {
    const day = todayKey();
    return { v: 1, xp: 0, kos: 0, wins: 0, matches: 0, ults: 0, day, missions: dailyMissionsFor(day), updated: Date.now() };
  }

  function cleanState(raw) {
    const base = defaultState();
    if (!raw || typeof raw !== 'object') return base;
    base.xp = Math.max(0, Math.min(1e8, (+raw.xp || 0) | 0));
    base.kos = Math.max(0, Math.min(1e7, (+raw.kos || 0) | 0));
    base.wins = Math.max(0, Math.min(1e7, (+raw.wins || 0) | 0));
    base.matches = Math.max(0, Math.min(1e7, (+raw.matches || 0) | 0));
    base.ults = Math.max(0, Math.min(1e7, (+raw.ults || 0) | 0));
    if (raw.day === base.day && Array.isArray(raw.missions) && raw.missions.length === 3) {
      base.missions = base.missions.map((def, i) => {
        const s = raw.missions[i] || {};
        return Object.assign({}, def, {
          cur: Math.max(0, Math.min(def.goal, (+s.cur || 0) | 0)),
          claimed: !!s.claimed,
        });
      });
    }
    base.updated = +raw.updated || Date.now();
    return base;
  }

  function loadLocal(uid) {
    try {
      const raw = JSON.parse(localStorage.getItem(storeKey(uid)) || 'null');
      return cleanState(raw);
    } catch (e) {
      return defaultState();
    }
  }

  function saveLocal() {
    state.updated = Date.now();
    try { localStorage.setItem(storeKey(curUid), JSON.stringify(state)); } catch (e) { }
  }

  // ---- Cálculo de Nivel, XP y Rango ----
  function xpForLevel(lv) { return lv <= 1 ? 0 : Math.round(60 * (lv - 1) * (lv - 1)); }

  function getInfo() {
    if (state.day !== todayKey()) {
      state.day = todayKey();
      state.missions = dailyMissionsFor(state.day);
      saveLocal();
    }
    const xp = state.xp || 0;
    const level = Math.floor(Math.sqrt(xp / 60)) + 1;
    const curFloor = xpForLevel(level);
    const nextFloor = xpForLevel(level + 1);
    const pct = Math.max(0, Math.min(100, Math.round(((xp - curFloor) / Math.max(1, nextFloor - curFloor)) * 100)));
    const rank = RANKS.find(r => level >= r.minLv) || RANKS[RANKS.length - 1];
    const readyClaims = state.missions.filter(m => !m.claimed && m.cur >= m.goal).length;
    return { xp, level, curFloor, nextFloor, inLevel: xp - curFloor, need: nextFloor - curFloor, pct, rank, missions: state.missions, readyClaims, cloudStatus, stats: state };
  }

  // ---- Toast flotante estilo CalFight (+XP / Subida de nivel) ----
  function toast(title, sub, color = '#ffd400') {
    if (typeof document === 'undefined' || !document.body) return;
    let wrap = document.getElementById('cf-xp-toasts');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'cf-xp-toasts';
      wrap.style.cssText = 'position:fixed;right:16px;top:64px;z-index:99980;display:flex;flex-direction:column;gap:8px;pointer-events:none;font-family:var(--body,"Chakra Petch",system-ui,sans-serif)';
      document.body.appendChild(wrap);
    }
    const el = document.createElement('div');
    el.style.cssText = `background:#12141d;border:2px solid #050608;border-left:5px solid ${color};border-radius:0;padding:8px 13px;color:#f3f1ec;box-shadow:4px 4px 0 #000;transition:opacity .3s,transform .3s;transform:skewX(-6deg) translateX(16px);opacity:0`;
    el.innerHTML = `<div style="font-size:12.5px;font-weight:900;font-style:italic;color:${color};letter-spacing:.08em;text-transform:uppercase;text-shadow:2px 2px 0 #000">${title}</div>` + (sub ? `<div style="font-size:10.5px;font-weight:700;color:#9aa2b8;margin-top:2px">${sub}</div>` : '');
    wrap.appendChild(el);
    requestAnimationFrame(() => { el.style.opacity = '1'; el.style.transform = 'skewX(-6deg) translateX(0)'; });
    setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'skewX(-6deg) translateX(18px)'; setTimeout(() => el.remove(), 340); }, 2800);
  }

  function addXp(amount, reason = '') {
    amount = Math.max(0, amount | 0);
    if (!amount) return;
    const before = getInfo();
    state.xp += amount;
    saveLocal();
    const after = getInfo();
    if (after.level > before.level) {
      toast(`★ ¡SUBISTE A NIVEL ${after.level}!`, `Rango: ${after.rank.icon} ${after.rank.name}`, after.rank.color);
    } else if (reason) {
      toast(`+${amount} XP`, reason, '#5ff0ff');
    }
    scheduleCloudSave();
  }

  function recordEvent(type, n = 1) {
    if (state.day !== todayKey()) {
      state.day = todayKey();
      state.missions = dailyMissionsFor(state.day);
    }
    if (type === 'ko') { state.kos += n; addXp(25 * n); }
    else if (type === 'ult') { state.ults += n; addXp(15 * n); }
    else if (type === 'match') { state.matches += n; addXp(60 * n, 'Partida completada'); }
    else if (type === 'win') { state.wins += n; addXp(40 * n, '¡Victoria!'); }

    let newlyDone = null;
    for (const m of state.missions) {
      if (m.type === type && m.cur < m.goal) {
        m.cur = Math.min(m.goal, m.cur + n);
        if (m.cur >= m.goal && !m.claimed) newlyDone = m;
      }
    }
    saveLocal();
    if (newlyDone) toast('✓ MISIÓN COMPLETADA', `${newlyDone.title} (+${newlyDone.xp} XP en tu Cuenta)`, '#facc15');
    scheduleCloudSave();
  }

  function claimMission(id) {
    const m = state.missions.find(x => x.id === id);
    if (!m || m.claimed || m.cur < m.goal) return false;
    m.claimed = true;
    saveLocal();
    addXp(m.xp, `Misión: ${m.title}`);
    return true;
  }

  // ---- Cross-Save en la nube (Firestore `cf_saves/{uid}`) ----
  function packCloudData() {
    let cos = null, fav = '', binds = null;
    try { cos = JSON.parse(localStorage.getItem('cf_cos_v1') || 'null'); } catch (e) { }
    try { fav = localStorage.getItem('bsb_lastchar') || ''; } catch (e) { }
    try { binds = JSON.parse(localStorage.getItem('bsb_binds') || 'null'); } catch (e) { }
    return {
      v: 1,
      prog: state,
      cos: cos && typeof cos === 'object' ? cos : null,
      fav: typeof fav === 'string' ? fav.slice(0, 24) : '',
      binds: binds && typeof binds === 'object' ? binds : null,
      updated: Date.now(),
    };
  }

  function mergeCosmeticsLocal(cloudCos) {
    if (!cloudCos || typeof cloudCos !== 'object') return;
    try {
      const local = JSON.parse(localStorage.getItem('cf_cos_v1') || 'null') || {};
      const owned = new Set([...(Array.isArray(local.owned) ? local.owned : []), ...(Array.isArray(cloudCos.owned) ? cloudCos.owned : [])]);
      const merged = Object.assign({}, cloudCos, local, { owned: [...owned] });
      localStorage.setItem('cf_cos_v1', JSON.stringify(merged));
    } catch (e) { }
  }

  function scheduleCloudSave() {
    if (!curDb || !curUid || curUid === 'guest') return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { syncPush().catch(() => { }); }, 1800);
  }

  async function syncPush() {
    if (!curDb || !curUid || curUid === 'guest') return false;
    cloudStatus = 'syncing';
    try {
      await curDb.collection('cf_saves').doc(curUid).set(packCloudData(), { merge: true });
      cloudStatus = 'synced';
      return true;
    } catch (e) {
      // Si aún no se publicaron las reglas de cf_saves en Firebase, funciona en modo local sin molestar al usuario
      cloudStatus = 'local';
      return false;
    }
  }

  async function bindAccount(uid, db) {
    curUid = uid || 'guest';
    curDb = db || null;
    const localAcc = loadLocal(curUid);
    const guestAcc = curUid !== 'guest' ? loadLocal('guest') : null;
    // Conserva el mayor XP entre cuenta e invitado para no perder progreso al iniciar sesión por primera vez
    state = cleanState(guestAcc && guestAcc.xp > localAcc.xp ? guestAcc : localAcc);
    saveLocal();
    if (!curDb || !uid) { cloudStatus = 'local'; return getInfo(); }
    cloudStatus = 'syncing';
    try {
      const snap = await curDb.collection('cf_saves').doc(uid).get({ source: 'server' });
      if (snap.exists) {
        const d = snap.data() || {};
        if (d.prog) {
          const remote = cleanState(d.prog);
          state.xp = Math.max(state.xp, remote.xp);
          state.kos = Math.max(state.kos, remote.kos);
          state.wins = Math.max(state.wins, remote.wins);
          state.matches = Math.max(state.matches, remote.matches);
          state.ults = Math.max(state.ults, remote.ults);
          if (remote.day === state.day) {
            state.missions = state.missions.map((m, i) => {
              const r = remote.missions[i] || {};
              return Object.assign({}, m, { cur: Math.max(m.cur, r.cur || 0), claimed: !!(m.claimed || r.claimed) });
            });
          }
          saveLocal();
        }
        if (d.cos) mergeCosmeticsLocal(d.cos);
        if (d.fav && !localStorage.getItem('bsb_lastchar')) {
          try { localStorage.setItem('bsb_lastchar', d.fav); } catch (e) { }
        }
      }
      await syncPush();
    } catch (e) {
      cloudStatus = 'local';
    }
    return getInfo();
  }

  return { RANKS, getInfo, addXp, recordEvent, claimMission, bindAccount, syncPush, scheduleCloudSave };
})();
