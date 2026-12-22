// ============================================================================
// js/modos/sala_reglas_bots.js
// Reglas personalizables de la partida, panel del anfitrión, dummies de
// entrenamiento y sistema de bots dinámicos en salas online.
// ============================================================================
window.CF_MODOS = window.CF_MODOS || {};

CF_MODOS.crearSalaReglasBots = function (dep) {
  const {
    $, V3, G, NET, ARENA, DUMMY_CH, SHIRTS, BOT_NAMES, Fighter, cam,
    clamp, rand, fwd, rightOf, groundAt, dist2d, chestOf, enemiesOf,
    burst, ringAt, popText, sfx, runUlt, destRestore,
    botCharIds, respawn, applyAiLevels, aiParams,
    unlock, requestLock,
  } = dep;

  // ================= Reglas de la partida (panel del anfitrión) =================
  const RULES_DEF = { noCd: false, ultHit: false, ultInf: false, god: false, botsOff: false, dmg: 1, spd: 1, grav: 1, dest: 1, rag: 1, p: { u: 0, a: 0, h: 0, r: 0 } };
  G.rules = JSON.parse(JSON.stringify(RULES_DEF));
  G.rulesSeen = null;

  function rulesClean(r) {
    const o = JSON.parse(JSON.stringify(RULES_DEF));
    if (!r || typeof r !== 'object') return o;
    for (const k of ['noCd', 'ultHit', 'ultInf', 'god', 'botsOff']) o[k] = !!r[k];
    o.dmg = clamp(+r.dmg || 1, 1, 999);
    o.spd = clamp(+r.spd || 1, 1, 3);
    o.grav = clamp(+r.grav || 1, .1, 1.5);
    o.dest = clamp(r.dest == null ? 1 : +r.dest, 0, 3);
    o.rag = clamp(+r.rag || 1, .5, 4);
    const q = r.p || {};
    for (const k of ['u', 'a', 'h', 'r']) o.p[k] = clamp(q[k] | 0, 0, 1e9);
    return o;
  }

  function rulesSave() { try { localStorage.setItem('bsb_rules', JSON.stringify(G.rules)); } catch (e) { } }

  function rulesStart() {
    let saved = null;
    if (!G.mp) { try { saved = JSON.parse(localStorage.getItem('bsb_rules') || 'null'); } catch (e) { } }
    G.rules = rulesClean(saved);
    G.rulesSeen = Object.assign({}, G.rules.p);
    rulesUISync();
  }

  // Acciones de un solo uso (botones): cada cliente las ejecuta en su propio jugador
  function rulesPulse(k) {
    const pl = G.player; if (!pl || !pl.alive || G.state !== 'play') return;
    if (k === 'u') { pl.ult = 100; popText(chestOf(pl), '¡ULTI LISTA!', '#d7ff2f', 24); sfx('tp', pl.pos); }
    else if (k === 'a') { if (pl.awak <= 0 && !pl.capRandi && !pl.mount) { pl.ult = 100; runUlt(pl); } }
    else if (k === 'h') {
      for (const g of G.fighters) if (!g.remote && g.alive && !g.dummy) { g.hp = g.maxHp; burst(chestOf(g), 12, '#7dff6a', 5, .16, .5, .3); }
      popText(chestOf(pl), '¡VIDA AL MÁXIMO!', '#7dff6a', 22);
    }
    else if (k === 'r') { destRestore(true); popText(chestOf(pl), 'Escenario reparado', '#9fd3ff', 18); }
  }

  function rulesApply(r) {
    const n = rulesClean(r);
    if (G.rulesSeen) for (const k of ['u', 'a', 'h', 'r']) if (n.p[k] > (G.rulesSeen[k] || 0)) rulesPulse(k);
    G.rulesSeen = Object.assign({}, n.p);
    G.rules = n;
    rulesUISync();
  }

  function netRulesSync() {
    if (!G.mp || !NET.named || amHost() || NET.public) return;
    let best = null, bj = Infinity;
    for (const pe of NET.named.peers()) {
      const pr = pe.presence; if (!pr || !pr.rl) continue;
      const jt = +pr.jt || Infinity;
      if (jt <= bj) { bj = jt; best = pr.rl; }
    }
    if (best) {
      const sig = JSON.stringify(best);
      if (sig !== G.rulesSig) { G.rulesSig = sig; rulesApply(best); }
    }
  }

  function rulesHostPulse(k) { G.rules.p[k]++; G.rulesSeen[k] = G.rules.p[k]; rulesPulse(k); rulesSave(); }

  (function rulesBuild() {
    const box = document.querySelector('#dpanel .obox'); if (!box) return;
    const st = document.createElement('style');
    st.textContent = '#rules-controls{align-self:stretch;text-align:left;border-top:1px solid var(--line);padding-top:14px;display:grid;gap:10px}#rules-controls h3{font-family:var(--display);font-size:23px;letter-spacing:.06em;margin:0}'
      + '#rules-controls button,#rules-controls select{font:inherit;border:1px solid #446271;border-radius:3px;background:#172637;color:#eff5f7;padding:8px 10px;cursor:pointer}#rules-controls button:hover:not(:disabled){background:#29445b;border-color:#a2e8ec}'
      + '#rules-controls .rl-check{display:flex;align-items:center;gap:8px;font-size:14px}#rules-controls .rl-check small{margin-left:auto;color:var(--muted);font-size:12px;text-align:right}#rules-controls input[type=checkbox]{accent-color:#d7ff2f;width:16px;height:16px}'
      + '#rules-controls .rl-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}#rules-controls .rl-grid label{display:grid;gap:5px;font-size:13px;color:#b7c8d5}#rules-controls .rl-btns{display:grid;grid-template-columns:1fr 1fr;gap:8px}#rules-controls p{font-size:12px;line-height:1.5;color:var(--muted);margin:0}#rules-controls :disabled{opacity:.45;cursor:not-allowed}';
    document.head.appendChild(st);
    const chk = (id, t, sm) => '<label class="rl-check"><input type="checkbox" id="rl-' + id + '"> ' + t + (sm ? ' <small>' + sm + '</small>' : '') + '</label>';
    const sel = (id, t, o) => '<label>' + t + '<select id="rl-' + id + '">' + o.map(x => '<option value="' + x[0] + '">' + x[1] + '</option>').join('') + '</select></label>';
    const sec = document.createElement('section'); sec.id = 'rules-controls'; sec.setAttribute('aria-labelledby', 'rl-title');
    sec.innerHTML = '<h3 id="rl-title">REGLAS DE LA SALA</h3><p id="rl-msg">Solo el anfitrión las cambia; se aplican a todos los jugadores de la sala.</p>'
      + chk('noCd', 'Sin enfriamientos', 'las habilidades siempre listas') + chk('ultHit', 'Ulti con un solo golpe', 'un golpe llena la barra') + chk('ultInf', 'Ulti infinita', 'el despertar nunca se acaba')
      + chk('god', 'Vida infinita', 'no pierdes vida') + chk('botsOff', 'Bots quietos', 'no atacan ni se mueven')
      + '<div class="rl-grid">' + sel('dmg', 'Daño que haces', [[1, 'Normal'], [2, '×2'], [5, '×5'], [20, '×20'], [999, 'Mata de un golpe']]) + sel('spd', 'Velocidad', [[1, 'Normal'], [1.5, '×1.5'], [2, '×2'], [3, '×3']])
      + sel('grav', 'Gravedad', [[1, 'Normal'], [.5, 'Baja'], [.25, 'Muy baja']]) + sel('dest', 'Destrucción', [[0, 'Apagada'], [1, 'Normal'], [2, 'Fuerte'], [3, 'Total']]) + sel('rag', 'Fuerza del ragdoll', [[1, 'Normal'], [1.5, 'Más'], [2.5, 'Mucha'], [4, 'Extrema']]) + '</div>'
      + '<div class="rl-btns"><button type="button" id="rl-u">Dar ulti</button><button type="button" id="rl-a">Despertar ya</button><button type="button" id="rl-h">Curar a todos</button><button type="button" id="rl-r">Reparar el escenario</button></div>'
      + '<button type="button" id="rl-reset">Restablecer reglas</button>';
    const bt = box.querySelector('.btns'); if (bt) bt.after(sec); else box.appendChild(sec);
    const hostOk = () => canUsePanel();
    for (const id of ['noCd', 'ultHit', 'ultInf', 'god', 'botsOff']) $('rl-' + id).addEventListener('change', e => { if (!hostOk()) return rulesUISync(); G.rules[id] = e.target.checked; rulesSave(); });
    for (const id of ['dmg', 'spd', 'grav', 'dest', 'rag']) $('rl-' + id).addEventListener('change', e => { if (!hostOk()) return rulesUISync(); G.rules[id] = rulesClean(Object.assign({}, G.rules, { [id]: +e.target.value }))[id]; rulesSave(); rulesUISync(); });
    for (const k of ['u', 'a', 'h', 'r']) $('rl-' + k).addEventListener('click', () => { if (hostOk()) rulesHostPulse(k); });
    $('rl-reset').addEventListener('click', () => { if (!hostOk()) return; const p0 = G.rules.p; G.rules = rulesClean(null); G.rules.p = p0; rulesSave(); rulesUISync(); });
  })();

  function rulesUISync() {
    if (!$('rl-noCd')) return;
    const R = G.rules;
    for (const id of ['noCd', 'ultHit', 'ultInf', 'god', 'botsOff']) $('rl-' + id).checked = !!R[id];
    for (const id of ['dmg', 'spd', 'grav', 'dest', 'rag']) $('rl-' + id).value = String(R[id]);
  }

  function rulesUI(ok) {
    if (!$('rl-noCd')) return;
    rulesUISync();
    $('rules-controls').querySelectorAll('input,select,button').forEach(b => { b.disabled = !ok; });
    $('rl-msg').textContent = ok
      ? 'Se aplican a todos los jugadores de la sala y se guardan para tus partidas contra bots.'
      : 'Solo el anfitrión de la sala (el que entró primero) puede cambiar las reglas. Las que ves son las suyas.';
  }

  // ================= Dummies de entrenamiento y bots dinámicos =================
  const DUMMY_NAMES = { idle: 'Dummy quieto', attack: 'Dummy que pega', block: 'Dummy que bloquea' };
  const dummies = () => G.fighters.filter(f => f.dummy);
  const roomBots = () => G.fighters.filter(f => f.roomBot);

  function dropRoomBot(b) {
    if (b.netId && NET.named && NET.named.dropAs) NET.named.dropAs(b.netId);
    try { ringAt(new V3(b.pos.x, b.pos.y, b.pos.z), b.ch.color, 2.4, .4); } catch (e) { }
    b.dispose();
    const i = G.fighters.indexOf(b); if (i >= 0) G.fighters.splice(i, 1);
  }

  function spawnRoomBot() {
    const bi = botCharIds(), ch = bi[Math.random() * bi.length | 0], ov = {};
    if (Math.random() < .6) ov.shirt = SHIRTS[Math.random() * SHIRTS.length | 0];
    const usados = new Set(roomBots().map(b => b.name));
    const libres = BOT_NAMES.map(n => ('BOT ' + n).slice(0, 16)).filter(n => !usados.has(n));
    const nombre = libres.length ? libres[Math.random() * libres.length | 0] : 'BOT ' + (NET.botSeq + 1);
    const f = new Fighter({ name: nombre, char: ch, skinOv: ov, lvlVar: rand(-.8, .8) });
    f.roomBot = true; f.netId = NET.named.myId + '-b' + (++NET.botSeq); f.netHits = []; f.netSeq = 0;
    G.fighters.push(f); respawn(f); f.iframes = 0; applyAiLevels();
  }

  let roomBotT = 0;
  function roomBotsSync(dt) {
    const isPub = dep.NETPUB();
    const on = G.mp && NET.named && NET.cfg && (isPub || NET.cfg.bots) && amCoord() && NET.named.pubAs && NET.named.dropAs && G.state === 'play' && G.player;
    if (!on) { for (const b of roomBots()) dropRoomBot(b); return; }
    roomBotT -= dt; if (roomBotT > 0) return; roomBotT = 1;
    // Bots dinámicos: 2 bots solo si hay 1 jugador humano solo; al entrar una 2.ª persona desaparecen todos los bots automáticamente
    const humans = 1 + [...NET.proxies.keys()].filter(id => !/-[db]\d+$/.test(id)).length;
    const want = humans <= 1 ? 2 : 0;
    const have = roomBots();
    for (let i = have.length; i < want; i++) spawnRoomBot();
    for (let i = have.length - 1; i >= want; i--) dropRoomBot(have[i]);
  }

  function amCoord() {
    if (!G.mp || !NET.named) return false;
    if (NET.authOn) return !!NET.botHost;
    return NET.room === 'relay' && amHost();
  }

  function amHost() {
    if (!G.mp) return true;
    if (NET.authOn && NET.srvHost != null) return NET.srvHost && !NET.public;
    if (!NET.named || NET.room !== 'relay') return false;
    let min = NET.joinT;
    for (const pe of NET.named.peers()) { const jt = pe.presence && +pe.presence.jt; if (jt && jt < min) min = jt; }
    return min === NET.joinT;
  }

  const panelAllowed = () => !G.mp || (!NET.public && amHost());
  function canUsePanel() { return G.state === 'play' && G.player && panelAllowed(); }

  function spawnDummy(kind) {
    const p = G.player; if (!p || dummies().length >= 8) return;
    const n = dummies().length, F = fwd(cam.yaw), R = rightOf(cam.yaw), off = (n % 4 - 1.5) * 2.2;
    const pos = new V3(p.pos.x + F.x * 5 + R.x * off, 0, p.pos.z + F.z * 5 + R.z * off);
    const r = Math.hypot(pos.x, pos.z); if (r > ARENA - 2) pos.multiplyScalar((ARENA - 2) / r);
    pos.y = groundAt(pos.x, pos.z);
    const d = new Fighter({ name: DUMMY_NAMES[kind], ch: DUMMY_CH, lvlVar: 0 });
    d.dummy = kind; d.home = pos.clone(); d.pos.copy(pos); d.yaw = Math.atan2(p.pos.x - pos.x, p.pos.z - pos.z); d.homeYaw = d.yaw; d.prevYaw = d.yaw; d.iframes = 0;
    d.ai.P = aiParams(4); d.flourT = 1e9;
    if (G.mp && NET.named && NET.named.pubAs) d.netId = NET.named.myId + '-d' + (++NET.dummySeq);
    G.fighters.push(d);
    burst(chestOf(d), 24, DUMMY_CH.color, 6, .2, .6, -.2);
    ringAt(new V3(pos.x, pos.y, pos.z), DUMMY_CH.color, 2.4, .4);
  }

  function clearDummies() {
    for (const d of dummies()) {
      if (d.netId && NET.named && NET.named.dropAs) NET.named.dropAs(d.netId);
      d.dispose();
      G.fighters.splice(G.fighters.indexOf(d), 1);
    }
  }

  function dummyCtl(f, dt) {
    const c = { mx: 0, mz: 0, jump: false, dash: false, m1: false, block: false, skill: -1, ult: false, up: false };
    if (f.dummy === 'attack') {
      let t = null, bd = 1e9;
      for (const g of enemiesOf(f)) { if (g.dummy) continue; const d = dist2d(f, g); if (d < bd) { bd = d; t = g; } }
      f.ai.target = t && bd < 14 ? t : null;
      if (f.ai.target) {
        const dx = t.pos.x - f.pos.x, dz = t.pos.z - f.pos.z;
        if (bd > 2.2) { c.mx = dx / bd; c.mz = dz / bd; } else if (bd < 2.7) c.m1 = true;
      }
    } else {
      f.ai.target = null;
    }
    if (f.dummy === 'block') c.block = true;
    if (f.dummy !== 'attack' && f.home) {
      const hx = f.home.x - f.pos.x, hz = f.home.z - f.pos.z, hd = Math.hypot(hx, hz);
      if (hd > .6 && f.ragdoll <= 0) { c.mx = hx / hd * .5; c.mz = hz / hd * .5; }
    }
    return c;
  }

  function togglePanel(force) {
    const open = force != null ? force : $('dpanel').classList.contains('hidden');
    if (open) {
      if (G.state !== 'play' || !panelAllowed()) return;
      G.panelOpen = true; unlock();
      const ok = canUsePanel(); rulesUI(ok);
      $('dpanel').querySelectorAll('[data-dummy],#dclear').forEach(b => { b.disabled = !ok; b.style.opacity = ok ? 1 : .4; });
      $('dpmsg').textContent = ok
        ? 'Dummies de entrenamiento: aparecen adelante tuyo. Si les ganás, reaparecen en el mismo lugar.'
        : (G.mp && NET.room !== 'relay') ? 'En esta versión la sala no puede compartir dummies. Usá la versión de GitHub para crearlos con amigos.'
        : 'Solo el anfitrión de la sala (el que entró primero) puede crear dummies.';
      $('dpanel').classList.remove('hidden');
    } else {
      $('dpanel').classList.add('hidden'); G.panelOpen = false;
      if (G.state === 'play' && !G.over) requestLock();
    }
  }

  $('dpanel').querySelectorAll('[data-dummy]').forEach(b => b.addEventListener('click', () => { if (canUsePanel()) spawnDummy(b.dataset.dummy); }));
  $('dclear').addEventListener('click', () => { if (canUsePanel()) clearDummies(); });
  $('dclose').addEventListener('click', () => togglePanel(false));
  $('panelbtn').addEventListener('click', () => togglePanel(true));

  return {
    RULES_DEF, DUMMY_NAMES,
    rulesClean, rulesSave, rulesStart, rulesPulse, rulesApply, netRulesSync, rulesHostPulse, rulesUISync, rulesUI,
    dummies, roomBots, dropRoomBot, spawnRoomBot, roomBotsSync, amCoord, amHost, panelAllowed, canUsePanel,
    spawnDummy, clearDummies, dummyCtl, togglePanel,
  };
};
