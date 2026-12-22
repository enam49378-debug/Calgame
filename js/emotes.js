/* ===== SISTEMA DE EMOTES =====
   - Mantener la tecla de emotes (por defecto B, se cambia en Opciones > Controles) abre la RUEDA de 12 slots; mover el mouse hacia un slot y soltar la tecla lo ejecuta.
     También hay un botón arriba (junto a Panel y Guía) que abre la rueda para tocar el emote (sirve en celular).
   - Cada slot muestra EL MODELO DEL JUGADOR haciendo ese emote (vista 3D en vivo).
   - CLIC DERECHO sobre un slot: se abre la lista de emotes (la rueda NO se cierra); tocar uno de la lista lo pone en ese slot.
   - Los emotes se desbloquean con KILLS como en TSB. Solo cuentan las kills de SALAS PÚBLICAS contra otros jugadores:
     no cuentan las salas privadas, jugar solo, ni los bots / dummies (game.js solo llama a onPublicKill en ese caso).
   - Los emotes solo existen dentro de la partida (no hay botones en el menú ni en la pausa).
   - Los demás jugadores ven tu emote (se manda como una acción de red {k:'e', i}).
   - Hay dos tipos: emotes de poses hechas a mano (abajo) y emotes de animación (js/emote_list.js + js/emote_clips.js, generados con
     tools/bbmodel_a_emotes.py desde Emotes.bbmodel; los clips se cargan solo cuando hacen falta).
   - Emotes de DOS personas (campo `duo`): quien lo pone es la persona 1; a los de cerca les sale el botón «Unirse» y pasan a ser la 2.
   Este archivo se ejecuta dentro de game.js (como habilidades.js), con sus funciones a mano. */
(window.CF_HABILIDADES = window.CF_HABILIDADES || []).push(function (A) {
  with (A) {
    const KEY_KILLS = 'bsb_emote_kills', KEY_SLOTS = 'bsb_emote_slots_v1', NSLOTS = 12;
    const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
    const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };

    // ---------------------------------------------------------------- catálogo de emotes desde carpetas (emotes/<nombre>/)
    // Cada carpeta emotes/<nombre>/emote.js se compila en js/emote_list.js (CF_EMOTE_MODULES) y su animacion.json en js/emote_clips.js.
    const kf = (dur, step, fn) => { const out = []; for (let t = step, i = 0; t < dur; t += step, i++) out.push([+t.toFixed(3), fn(i)]); return out; };
    const REST = { ix: .04, tx: .08, ty: .3, hy: -.25, alx: -1.05, alz: -.35, aly: .2, arx: -.75, arz: .3, ary: -.2, llx: -.3, llz: .08, lrx: .25, lrz: -.1, by: -.6 };
    const EM = [];
    function registerFolderEmote(def, meta) {
      if (!def || def.id == null) return null;
      const clipName = def.clip || undefined;
      const len = def.len || (def.dur || 2.0);
      const loop = def.loop !== false;
      const dur = def.dur != null ? def.dur : (clipName ? (loop ? len * Math.max(1, Math.ceil(6 / len)) : len + .25) : 3.0);
      const folderSound = meta && meta.audio ? meta.audio : undefined;
      const sound = def.sound || def.audio || def.music || folderSound || undefined;
      const entry = Object.assign({}, def, { clip: clipName, len, loop, dur, sound, folder: meta && meta.folder });
      const idx = EM.findIndex(x => x.id === entry.id);
      if (idx >= 0) EM[idx] = entry; else EM.push(entry);
      return entry;
    }
    const EM_ENV = Object.assign({}, A, { _REG_EMOTE: registerFolderEmote, kf, REST });
    for (const mod of (window.CF_EMOTE_MODULES || [])) try { mod(EM_ENV); } catch (err) { console.warn('emote module', err); }
    for (const e of (window.CF_EMOTE_LIST || [])) registerFolderEmote(e);
    delete window.CF_EMOTE_LIST;
    // emotes de Roblox (importados en vivo / localStorage por js/roblox_emotes.js)
    const rbxClips = {};
    function registerRobloxEmote(rec) {
      if (!rec || !rec.clip) return null;
      const clipName = rec.clipName || ('rbx_' + rec.id);
      rbxClips[clipName] = rec.clip;
      delete tracks[clipName];
      const len = rec.clip.length || 1.5, loop = rec.clip.loop !== false;
      const entry = { id: rec.id, n: rec.n, ico: rec.ico || '🕺', k: 0, clip: clipName, rbx: true, len, loop, dur: loop ? len * Math.max(1, Math.ceil(6 / len)) : len + .25 };
      const idx = EM.findIndex(x => x.id === entry.id);
      if (idx >= 0) EM[idx] = entry; else EM.push(entry);
      return entry;
    }
    const byId = id => EM.find(e => e.id === id);
    const lanzado = e => !e.beta || !window.CF_BETA || CF_BETA.on;   // `beta: true` = solo se ofrece con la vista privada (si otro lo hace, se ve igual)

    // canciones originales (solo Owner/Calsito): se bajan una vez por sesión cuando el juego sabe tu rol
    function precargarPrivadas() {
      if (!window.CF_PRIV_MUSIC || !CF_PRIV_MUSIC.puede() || typeof emoteMusicPreload !== 'function') return;
      for (const em of EM) {
        const claves = [em.soundPrivate, ...(em.pistas || []).map(t => t.priv)].filter(Boolean);
        for (const c of claves) if (!CF_PRIV_MUSIC.listo[c]) emoteMusicPreload('priv:' + c);
      }
    }
    // emotes con varias canciones (e.pistas = [{n, sound, priv}]): cada jugador elige la suya una vez y queda guardada (bsb_emote_pista)
    const pistaGuardada = id => { const v = rd('bsb_emote_pista', {})[id]; return Number.isInteger(v) ? v : -1; };
    const pistaDe = e => { if (!e || !e.pistas) return null; const i = pistaGuardada(e.id); return e.pistas[i >= 0 && i < e.pistas.length ? i : 0]; };
    window.addEventListener('cf-mi-rol', precargarPrivadas);
    // los clips se bajan solo cuando se abre la rueda o se usa un emote de animación
    let clipsState = 0; const clipsWait = [];
    function loadClips(cb) {
      if (typeof emoteMusicPreload === 'function') {
        for (const em of EM) if (em.sound) emoteMusicPreload(em.sound);
      }
      precargarPrivadas();
      if (window.CF_EMOTE_CLIPS) { cb && cb(); return; }
      if (cb) clipsWait.push(cb);
      if (clipsState) return; clipsState = 1;
      const s = document.createElement('script'); s.src = 'js/emote_clips.js?v=27';
      s.onload = () => { clipsState = 2; while (clipsWait.length) { try { clipsWait.shift()(); } catch (e) { console.warn(e); } } };
      s.onerror = () => { clipsState = 0; clipsWait.length = 0; };
      document.head.appendChild(s);
    }
    const tracks = {};
    const getClip = name => rbxClips[name] || (window.CF_EMOTE_CLIPS && window.CF_EMOTE_CLIPS[name]) || null;
    // tiempo dentro del clip: con `loopFrom` suena una vez desde 0 y despues repite solo el tramo [loopFrom, length] (intro + bucle, como los emotes de Fortnite)
    const clipTime = (clip, t) => !clip.loop ? Math.min(clip.length, t) : (clip.loopFrom > 0 && clip.loopFrom < clip.length ? (t < clip.loopFrom ? t : clip.loopFrom + (t - clip.loopFrom) % (clip.length - clip.loopFrom)) : t % clip.length);
    if (window.CF_ROBLOX_EMOTES) for (const r of window.CF_ROBLOX_EMOTES.getAll()) registerRobloxEmote(r);
    function clipTrack(name) {
      const clip = getClip(name); if (!clip) return null;
      if (!tracks[name]) {
        const t = clip.samples.map(r => ({ t: r[0], p: Object.fromEntries(clip.channels.map((k, i) => [k, r[i + 1]])) }));
        t.cinematic = true; t.contacts = []; t.loopLen = clip.loop ? clip.length : 0; tracks[name] = t;
      }
      return tracks[name];
    }
    function sampleExactClip(clip, t, outX, outV) {
      const rows = clip && clip.samples, chs = clip && clip.channels;
      if (!rows || !rows.length || !chs) return false;
      for (const j of JOINTS) outX[j] = JDEF[j] || 0;
      const n = rows.length;
      let a = rows[0], b = rows[0], u = 0;
      if (t >= rows[n - 1][0]) { a = b = rows[n - 1]; }
      else if (t > rows[0][0]) {
        let lo = 0, hi = n - 1;
        while (lo + 1 < hi) { const mid = (lo + hi) >> 1; if (rows[mid][0] <= t) lo = mid; else hi = mid; }
        a = rows[lo]; b = rows[lo + 1];
        const span = b[0] - a[0];
        u = span > 1e-6 ? (t - a[0]) / span : 0;
      }
      for (let i = 0; i < chs.length; i++) {
        const k = chs[i], v0 = a[i + 1], v1 = b[i + 1];
        outX[k] = v0 + (v1 - v0) * u;
        if (outV) outV[k] = 0;
      }
      return true;
    }
    function sampleRoute(route, t) {
      const n = route.length;
      if (!n) return [0, 0, 0];
      if (n === 1 || t <= route[0][0]) return [route[0][1], route[0][2], route[0][3]];
      if (t >= route[n - 1][0]) { const q = route[n - 1]; return [q[1], q[2], q[3]]; }
      let lo = 0, hi = n - 1;
      while (lo + 1 < hi) { const mid = (lo + hi) >> 1; if (route[mid][0] <= t) lo = mid; else hi = mid; }
      const a = route[lo], b = route[lo + 1], span = b[0] - a[0], u = span > 1e-6 ? (t - a[0]) / span : 0;
      return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u];
    }
    function applyClipRoute(f, a, t) {
      if (f.remote) return;   // en jugadores remotos la posición ya llega interpolada desde la red
      const clip = getClip(a.emoteClip); if (!clip || !clip.route || !clip.route.length) return;
      const len = clip.length || 1, lt = clip.loop ? (t % len) : Math.min(len, t);
      const cur = sampleRoute(clip.route, lt);
      if (!a.emRouteInit) {
        a.emRouteInit = true;
        a.emRoutePrev = sampleRoute(clip.route, 0);
        a.emLastLt = 0;
        a.emBaseY = groundAt(f.pos.x, f.pos.z, f.pos.y + .4);
      }
      const prev = a.emRoutePrev;
      let dr, df;
      if (clip.loop && lt < a.emLastLt) {
        const endP = sampleRoute(clip.route, len), startP = sampleRoute(clip.route, 0);
        dr = (endP[0] - prev[0]) + (cur[0] - startP[0]);
        df = (endP[2] - prev[2]) + (cur[2] - startP[2]);
      } else {
        dr = cur[0] - prev[0];
        df = cur[2] - prev[2];
      }
      const F = fwd(f.yaw), R = rightOf(f.yaw);
      f.pos.x += R.x * dr + F.x * df;
      f.pos.z += R.z * dr + F.z * df;
      const gy = groundAt(f.pos.x, f.pos.z, Math.max(f.pos.y, a.emBaseY) + .4);
      a.emBaseY = gy;
      if (cur[1] > .01) {
        f.pos.y = gy + cur[1];
        f.vel.y = 0;
        f.onGround = false;
      } else if (prev[1] > .01 || f.pos.y <= gy + .35) {
        f.pos.y = gy;
        f.vel.y = 0;
        f.onGround = true;
      }
      a.emRoutePrev = cur;
      a.emLastLt = lt;
    }
    const routeHelpers = { sampleRoute, applyClipRoute };

    // ---------------------------------------------------------------- estado (kills públicas y slots)
    let kills = Math.max(0, rd(KEY_KILLS, 0) | 0), slots = rd(KEY_SLOTS, null);
    let extra = rd('bsb_emote_extra', []); if (!Array.isArray(extra)) extra = [];
    // premios por kills: cada 50 kills públicas llega UN premio AL AZAR (emote o cosmético, no por orden). Se guardan en bsb_loot.
    const loot = (() => { const l = rd('bsb_loot', null); return l && Array.isArray(l.e) && Array.isArray(l.c) ? l : { e: [], c: [] }; })();
    const saveLoot = () => wr('bsb_loot', loot);
    window.CF_LOOT = loot; window.CF_LOOT_SAVE = saveLoot;
    const isOwner = () => !!((SOC && SOC.owner) || /^(localhost|127\.|\[::1\])/.test(location.hostname));                          // el dueño tiene todo desbloqueado
    const unlocked = e => !!e && lanzado(e) && (isOwner() || (e.boss ? extra.includes(e.id) : (e.k === 0 || loot.e.includes(e.id))));
    const defaultSlots = () => { const s = new Array(NSLOTS).fill(null); EM.filter(unlocked).slice(0, NSLOTS).forEach((e, i) => { s[i] = e.id; }); return s; };
    if (!Array.isArray(slots) || slots.length !== NSLOTS) slots = defaultSlots();
    slots = slots.map(v => (typeof v === 'number' && byId(v) ? v : null));
    const saveSlots = () => wr(KEY_SLOTS, slots);
    const emoteKey = () => (BINDS && BINDS.emote) || 'KeyB';

    // ---------------------------------------------------------------- reproducir un emote
    function play(f, id, fromNet, startT = 0, lider = null) {   // lider: en los emotes de dos, la persona 1 a la que se une `f`
      const e = byId(id); if (!e || !f || !f.alive || f.ragdoll > 0) return false;
      const rol = !e.duo ? 0 : lider || (f.remote && f.net && f.net.emp) ? 2 : 1, clipId = rol === 2 ? e.duo.clip : e.clip;
      if (!fromNet && !lider && !unlocked(e)) { popText(chestOf(f), e.boss ? 'Derrota al jefe ' + e.boss : 'Aún no lo tienes (premio al azar cada 50 kills)', '#ff8a80', 18); return false; }
      if (f.action && !f.action.isEmote) return false;            // no corta un ataque
      if (!fromNet && e.pistas && f.isPlayer && !f.remote && pistaGuardada(id) < 0) { elegirPista(e, () => play(f, id)); return false; }   // primera vez: elige la canción
      if (clipId && !getClip(clipId)) {
        if (f._emLoading === id) return true;                     // ya se está descargando el paquete de clips para este emote
        f._emLoading = id;
        loadClips(() => {
          if (f._emLoading === id) f._emLoading = null;
          if (f._disposed || !f.alive || f.ragdoll > 0) return;
          if (fromNet && f.remote && (!f.net || f.net.em !== id)) return;   // el otro jugador ya canceló el emote mientras bajaban los clips
          if (lider && !puedeUnirse(f, lider)) return;
          const tSync = fromNet && f.net && Number.isFinite(+f.net.emt) ? +f.net.emt : startT;
          play(f, id, fromNet, tSync, lider);
        });
        return true;
      }
      f._emLoading = null;
      const clipInit = clipId ? getClip(clipId) : null;
      startAction(f, {
        name: 'emote', emote: id, isEmote: true, noBB: true, dur: (e.loop && ((f.isPlayer && !f.remote) || rol === 2)) ? 1e9 : rol && f.ai ? e.len * 2 : e.dur,   // en bucle: sigue hasta que te muevas
        speedMul: 0, spin: e.spin || 0, eyes: false,
        rol: rol || undefined, lider: lider || undefined, lockYaw: !!(rol || e.camina),   // el giro lo pone el emote (caminar / seguirLider), no la cámara
        postPose: rol === 2 && f.remote ? a => { if (a.seg && a.seg.w > .5) { f.model.root.rotation.y = f.yaw; f.model.root.updateMatrixWorld(true); } } : undefined,
        anim: e.seq || undefined, emoteClip: clipId || undefined, _hideSpear: e.sinArma || undefined,   // _hideSpear: lo mismo en la pantalla de los demás
        start: (a) => {
          f._jlEmote = null;
          if (f.anim) f.anim.suelo = true;   // nada del cuerpo se mete en el suelo (Animator.apply en game.js)
          f.bbPrevState = f.bbState; f.bbState = 'emote:' + id; f.bbStateTime = 0;
          if (typeof stopEmoteMusic === 'function') stopEmoteMusic(f, true);
          let emSnd = e.sound || (clipInit && clipInit.sound), emPriv = e.soundPrivate;
          if (e.pistas) {   // la canción que eligió quien baila (los demás la reciben por la red en emv)
            const nv = f.remote || fromNet ? (f.net && Number.isInteger(f.net.emv) ? f.net.emv : 0) : pistaGuardada(id);
            const t = e.pistas[nv >= 0 && nv < e.pistas.length ? nv : 0]; emSnd = t.sound; emPriv = t.priv; f._emV = e.pistas.indexOf(t);
          }
          // Owner y Calsito oyen la canción original (si ya se bajó); el resto, la versión pública. Cada quien según su cuenta.
          if (emPriv && window.CF_PRIV_MUSIC && CF_PRIV_MUSIC.puede() && CF_PRIV_MUSIC.listo[emPriv]) emSnd = 'priv:' + emPriv;
          // cada luchador tiene su propia voz de música (la de los de lejos suena en silencio y se oye al acercarte): js/ui/musica_ambiente.js
          if (emSnd && typeof emoteMusic === 'function') emoteMusic(f, id, emSnd, !!e.loop, e.soundLoop || null);
          if (e.sinArma && f.spear && f.spear.visible) { f.spear.visible = false; a.armaGuardada = true; }   // el arma estorba en la animación: vuelve al terminar
          if (e.onStart) e.onStart(f, a, clipInit);
        },
        tick: (a, t, dt) => {
          const busy = f.remote
            ? (!f.alive || f.ragdoll > 0)
            : (f.stun > 0 || f.hurtT > 0 || f.ragdoll > 0 || f.frozen > 0 || f.grabbed || !f.alive);
          let move = false;
          if (f.isPlayer && !f.remote) {
            const c = playerCtl();
            move = e.drive || e.camina
              ? !!(c.jump || c.dash || c.m1 || c.block || c.skill >= 0 || c.ult)
              : !!(c.mx || c.mz || c.jump || c.dash || c.m1 || c.block || c.skill >= 0 || c.ult);
          }
          if (rol === 2 && !a.solto) { if (!move || t > 1.2) a.solto = true; else move = false; }   // llegó corriendo: la tecla que ya venía apretada no lo corta
          if ((busy || move || (rol && f.swim)) && t > .15) { endAction(f); return; }
          if (rol && !f.remote && !(rol === 2 ? seguirLider(f, a, e, dt) : atenderSegunda(f, a, e, dt))) { endAction(f); return; }
          if (rol === 2 && f.remote) pegarSegunda(f, a, e, dt);
          if (e.camina && rol !== 2) caminar(f, a, e, dt);
          if (e.onTick) e.onTick(f, a, t, dt, routeHelpers);
          // ojos de los emotes: prioridad 1 = clip BBS (c3.eyes), prioridad 2 = pista e.eyes dentro del emote.js, prioridad 3 = línea coreografiada en emote_ojos.js
          const c3 = clipId ? getClip(clipId) : null;
          if (!(c3 && c3.eyes)) {
            const len = c3 ? c3.length : (e.len || e.dur || 3), tt = c3 ? clipTime(c3, relojDe(f, a)) : t;
            if (e.eyes && typeof bbsEyeSample === 'function') {
              f.eyeAnim = bbsEyeSample(e.eyes, tt); f.eyeAnimT = G.time;
            } else if (window.CF_EMOTE_OJOS) {
              const av = f.anim && f.anim.v, ea = CF_EMOTE_OJOS.muestra(e.folder || 'baile', tt, len, av ? { by: av.by, hy: av.hy, hx: av.hx } : null);
              if (ea) { f.eyeAnim = ea; f.eyeAnimT = G.time; }
            }
          }
          // Respaldo de ojos/cara en jugadores remotos usando Jesuluto cuando el tick corre sin playClip local
          if (f.remote && e.clip && f.ch && f.ch.id === 'jesuluto' && f.model && f.model.jlRig) {
            const c2 = getClip(e.clip);
            if (c2 && (c2.jlBbs || c2.jlEyes)) f._jlEmote = { action: a, time: clipTime(c2, t), clip: c2, blend: clamp(t / .22, 0, 1) };
          }
          if (e.moon && !f.remote) { const F = fwd(f.yaw); f.vel.x = -F.x * 1.7; f.vel.z = -F.z * 1.7; }
          const fx = e.fx;
          if (fx && Math.floor(t * 3) !== Math.floor((t - dt) * 3)) {
            const P = chestOf(f), EM = window.CF_RBX_EM;
            const Gpos = new V3(f.pos.x, f.pos.y + .12, f.pos.z);
            if (fx === 'gold') {
              if (EM) EM.emit('emote_gold', P, { scale: 1.0 });
              burst(P, 4, '#ffd54f', 4, .1, .7, -.2); ringAt(Gpos, '#ffd54f', 1.8, .7);
            } else if (fx === 'fire') {
              if (EM) EM.emit('emote_fire', P, { scale: 1.05 });
              burst(P, 5, '#ff6a3c', 5, .12, .65, -.3);
            } else if (fx === 'abyss') {
              if (EM) EM.emit('emote_abyss', P, { scale: 1.05 });
              burst(P, 5, '#39e6ff', 5, .11, .7, -.2); ringAt(Gpos, '#39e6ff', 2.2, .8);
            } else if (fx === 'aura') {
              if (EM) EM.emit('emote_aura', Gpos, { scale: 1.0 });
              ringAt(Gpos, '#9be8ff', 1.5, .9);
            } else if (fx === 'confetti') {
              if (EM) EM.emit('emote_confetti', new V3(P.x, P.y + .7, P.z), { scale: 1.0 });
              for (const c of ['#ff5f8a', '#ffd23f', '#4fd0c9', '#c46bff']) burst(new V3(P.x, P.y + .8, P.z), 3, c, 4, .09, 1.0, .6);
            }
          }
        },
        onEnd: (a) => {
          f._jlEmote = null;
          f._emLoading = null;
          f.bbPrevState = f.bbState; f.bbState = 'emote_end:' + id; f.bbStateTime = 0; f.bbFrom = f.anim ? Object.assign({}, f.anim.x) : null;
          if (typeof stopEmoteMusic === 'function') stopEmoteMusic(f);
          if (a.armaGuardada && f.spear && !f.spearThrown && !f.spearLost) f.spear.visible = true;
          if (e.onEnd) e.onEnd(f, a);
          if (f.model && f.model.jlBirdFace) f.model.jlBirdFace.visible = false;
          if (f.anim) { f.anim.suelo = false; if (typeof emoteNormalizarGiros === 'function') emoteNormalizarGiros(f.anim.x); }
          f.vel.x *= .2; f.vel.z *= .2;
        },
      });
      if (!f.action || !f.action.isEmote) return false;
      if (fromNet && Number.isFinite(startT) && startT > 0) f.action.t = Math.min(startT, Math.max(0, (e.dur || 60) - .05));
      const remoteHidden = fromNet && (f.otherMap || (G.player && !!f.abyss !== !!G.player.abyss));
      if (!remoteHidden) {
        popText(chestOf(f).add(new V3(0, .7, 0)), e.ico + ' ' + e.n, f.ch.color, 20);
        sfx('select', f.pos, .6);
      }
      if (!fromNet && f.isPlayer && G.mp && !G.viewer) netAct({ k: 'e', i: id });
      return true;
    }

    // ---------------------------------------------------------------- emotes de DOS personas (e.duo, ej. Gojo y Geto)
    // La persona 1 (a.rol = 1) pone el emote y lo hace aunque nadie se una; con `camina` además pasea libre. La persona 2 (a.rol = 2,
    // a.lider = la 1) se coloca en su lugar (e.duo: adelante, lado, giro; adelante negativo = detrás) y la sigue a la fuerza. Su pose sale
    // SIEMPRE del reloj de la persona 1, así en la pantalla de cada jugador los dos van al mismo paso aunque la red tenga retraso.
    // Si la 1 termina, termina la 2; si se va la 2, la 1 sigue sola. Se corta con salto, dash, golpe, bloqueo o habilidad.
    // Por la red (presencia): emp = a quién sigue la persona 2, emq = a quién aceptó la persona 1. El servidor los reenvía tal cual.
    const DUO = { cerca: 5, bot: 7, lejos: 9 };
    const enDuo = (f, rol) => !!(f && !f._disposed && f.alive && f.action && f.action.isEmote && f.action.rol === rol);
    const idRed = f => !f ? undefined : f.remote ? f.peer : f.isPlayer ? NET.myPeer || undefined : undefined;
    function liderDe(f) {
      const a = f.action; if (!a || a.rol !== 2) return null;
      if (f.remote) { const id = f.net && f.net.emp; a.lider = !id ? null : id === NET.myPeer ? G.player : NET.proxies.get(id) || null; }
      const L = a.lider; return enDuo(L, 1) && L.action.emote === a.emote && G.fighters.includes(L) ? L : null;
    }
    const segundaDe = L => G.fighters.find(g => g !== L && enDuo(g, 2) && liderDe(g) === L) || null;
    // tiempo del clip: la persona 2 copia el de la 1 (y si la 1 acaba de irse, se queda donde iba, sin salto). Al caminar el reloj va más rápido
    function relojDe(f, a) {
      if (a.rol !== 2) return a.reloj == null ? a.t : a.reloj;
      const L = liderDe(f); if (L) a.reloj = relojDe(L, L.action);
      return a.reloj == null ? a.t : a.reloj;
    }
    const gira = (y, a, m) => y + clamp(wrapA(a - y), -m, m);
    // `camina: { vel, ritmo }`: con las teclas o la palanca se pasea a `vel` m/s hacia donde mira; quieto, la animación va a su ritmo original
    function caminar(f, a, e, dt) {
      const C = e.camina; let v = 0;
      if (a.reloj == null) a.reloj = a.t;
      if (f.isPlayer && !f.remote) {
        const c = playerCtl(), va = !!(c.mx || c.mz);
        if (va) { const y = Math.atan2(c.mx, c.mz); f.yaw = gira(f.yaw, y, 5.5 * dt); v = C.vel * Math.max(.2, Math.cos(wrapA(y - f.yaw))); }
        a.vel = (a.vel || 0) + (v - (a.vel || 0)) * Math.min(1, dt * 9); if (!va && a.vel < .05) a.vel = 0;
        const F = fwd(f.yaw); f.vel.x = F.x * a.vel; f.vel.z = F.z * a.vel;
      } else if (f.remote) {   // la velocidad se saca de cuánto se movió, y el reloj se arrima al que manda su dueño
        const P = a.pos0 || (a.pos0 = { x: f.pos.x, z: f.pos.z }); v = Math.hypot(f.pos.x - P.x, f.pos.z - P.z) / Math.max(dt, .001); P.x = f.pos.x; P.z = f.pos.z;
        a.vel = (a.vel || 0) + (Math.min(v, C.vel) - (a.vel || 0)) * Math.min(1, dt * 9);
        const n = f.net && +f.net.emt, l = e.len; if (l && Number.isFinite(n)) { const d = ((n - a.reloj) % l + l * 1.5) % l - l / 2; if (Math.abs(d) > .3) a.reloj += d * Math.min(1, dt * 2); }
      }
      a.reloj = Math.max(0, a.reloj + dt * ((C.ritmo || 1) - 1) * clamp((a.vel || 0) / C.vel, 0, 1) + dt);
    }
    function lugarDos(L, e) {
      const d = e.duo, F = fwd(L.yaw), R = rightOf(L.yaw);
      return { x: L.pos.x + F.x * d.adelante + R.x * d.lado, z: L.pos.z + F.z * d.adelante + R.z * d.lado, yaw: L.yaw + (d.giro || 0) };
    }
    function hayLugar(L, e) {   // el lugar de la persona 2 está libre y a la misma altura
      const p = lugarDos(L, e), y = L.pos.y;
      if (Math.abs(groundAt(p.x, p.z, y + .4) - y) > .6) return false;
      return !colQuery(p.x, p.z, .5, []).some(c => !c.rubble && !(c.y0 && y + 1.85 < c.y0) && c.h > y + .62 && Math.abs(p.x - c.x) < c.hx + .4 && Math.abs(p.z - c.z) < c.hz + .4);
    }
    function puedeUnirse(f, L, radio = DUO.cerca) {
      if (!f || f === L || !enDuo(L, 1) || L.onGround === false || L.otherMap || !!L.abyss !== !!f.abyss) return false;
      if ((L.remote && L.net && L.net.emq) || segundaDe(L)) return false;                                   // ya hay persona 2
      if (!f.alive || f.ragdoll > 0 || f.stun > 0 || f.frozen > 0 || f.hurtT > 0 || f.grabbed || f.cineLock || f.mount || f.swim) return false;
      const a = f.action; if (a && !(a.isEmote && a.rol !== 2 && !(a.rol === 1 && segundaDe(f)))) return false;
      return dist2d(f, L) <= radio && Math.abs(f.pos.y - L.pos.y) < 1.5;
    }
    // un paso de la persona 2 desde `p` {x, z}: va a remolque de la 1 y rodeándola hasta su lugar, sin atravesarla. Devuelve dónde queda y hacia dónde mira
    function pasoSegunda(p, yaw, L, e, dt) {
      const q = lugarDos(L, e), gx = q.x - L.pos.x, gz = q.z - L.pos.z, lx = L.pos.x + (L.remote ? 0 : L.vel.x * dt), lz = L.pos.z + (L.remote ? 0 : L.vel.z * dt);
      const r0 = Math.hypot(p.x - lx, p.z - lz), r1 = Math.hypot(gx, gz), g0 = r0 > .05 ? Math.atan2(p.x - lx, p.z - lz) : Math.atan2(gx, gz);
      const g = g0 + clamp(wrapA(Math.atan2(gx, gz) - g0) * (1 - Math.exp(-6 * dt)), -4.5 * dt, 4.5 * dt), r = r0 + clamp((r1 - r0) * (1 - Math.exp(-12 * dt)), -7 * dt, 7 * dt);
      const x = lx + Math.sin(g) * r, z = lz + Math.cos(g) * r;
      return { x, z, yaw: gira(yaw, e.camina && e.duo.adelante < 0 ? Math.atan2(lx - x, lz - z) + (e.duo.giro || 0) : q.yaw, 10 * dt) };   // al caminar mira a quien sigue
    }
    // persona 2 en su propio equipo. false = se corta (la 1 terminó, quedó lejos o aceptó a otra persona)
    function seguirLider(f, a, e, dt) {
      const L = liderDe(f); if (!L || L.otherMap || !!L.abyss !== !!f.abyss || dist2d(f, L) > DUO.lejos || Math.abs(f.pos.y - L.pos.y) > 6) return false;
      if (L.remote && L.net && L.net.emq && L.net.emq !== NET.myPeer) { popText(chestOf(f), 'Ya se unió otra persona', '#ffd54f', 16); return false; }
      if (!(dt > 0)) return true;
      const q = pasoSegunda(f.pos, f.yaw, L, e, dt), vx = (q.x - f.pos.x) / dt, vz = (q.z - f.pos.z) / dt, k = Math.min(1, 10 / Math.max(.001, Math.hypot(vx, vz)));
      f.vel.x = vx * k; f.vel.z = vz * k; f.yaw = q.yaw; return true;                                         // con velocidad y no de un salto: así respeta paredes y escalones
    }
    // persona 2 de otro equipo: se dibuja pegada a la 1 como en su propia pantalla, sin el retraso de la red (si las posiciones coinciden)
    function pegarSegunda(f, a, e, dt) {
      const L = liderDe(f), S = a.seg || (a.seg = { x: f.pos.x, z: f.pos.z, yaw: f.yaw, w: 0 });
      if (L) { const q = pasoSegunda(S, S.yaw, L, e, dt); S.x = q.x; S.z = q.z; S.yaw = q.yaw; }
      const d = Math.hypot(S.x - f.pos.x, S.z - f.pos.z); if (!L || d > 2.5) { S.x = f.pos.x; S.z = f.pos.z; S.yaw = f.yaw; }
      S.w = clamp(S.w + (L && d < 1.6 ? dt : -dt) * 4, 0, 1); if (!S.w) return;
      f.pos.x += (S.x - f.pos.x) * S.w; f.pos.z += (S.z - f.pos.z) * S.w; f.yaw = angLerp(f.yaw, S.yaw, S.w);
    }
    // persona 1 (en su propio equipo): acepta a la primera persona que llega. En JUGAR SOLO a veces se suma un bot que esté libre cerca
    function atenderSegunda(f, a, e, dt) {
      if (!(a.segunda && enDuo(a.segunda, 2) && liderDe(a.segunda) === f)) a.segunda = segundaDe(f);
      if (a.segunda) { if (f.ai) a.dur = Math.max(a.dur, a.t + 2); return true; }                           // un bot no te deja plantado: sigue mientras estés
      if (!f.isPlayer || G.mp || VB.on) return true;
      a.botT = (a.botT == null ? .9 : a.botT) - dt; if (a.botT > 0) return true;
      a.botT = .5;
      const g = G.fighters.filter(q => q.ai && !q.dummy && !q.isBoss && !q.action && !((q._duoCD || 0) > G.time) && puedeUnirse(q, f, DUO.bot)).sort((x, y) => dist2d(x, f) - dist2d(y, f))[0];
      if (g && Math.random() < .6 && hayLugar(f, e)) { g._duoCD = G.time + 25; play(g, e.id, true, 0, f); }
      return true;
    }
    const duoNet = f => { const a = f.action; if (!a || !a.isEmote || !a.rol) return null; const n = a.rol === 2 ? { emp: idRed(a.lider) } : { emq: idRed(a.segunda) }; if (a.reloj != null) n.emt = Math.round(a.reloj * 100) / 100; return n; };
    const mismoRol = (px, pr) => (px.action.rol === 2) === !!pr.emp;   // el mismo emote pero pasó de persona 1 a 2: hay que volver a empezarlo

    // lo llama animate() de game.js mientras dura un emote de animación: pone la pose del clip
    function playClip(f, a, dt) {
      const clip = getClip(a.emoteClip); if (!clip) return false;
      if (!a.from) a.from = Object.assign({}, f.anim.x);
      const time = clipTime(clip, relojDe(f, a));
      f.anim.bbR6 = true;
      if (clip.exact) {
        sampleExactClip(clip, time, f.anim.x, f.anim.v);
      } else {
        const tr = clipTrack(a.emoteClip); if (!tr) return false;
        f.anim.play(tr, time, dt, true);
      }
      const u = clamp(a.t / .22, 0, 1), w = u * u * (3 - 2 * u);               // entrada suave desde la pose anterior
      if (w < 1) for (const j in f.anim.x) if (typeof a.from[j] === 'number') f.anim.x[j] = a.from[j] + (f.anim.x[j] - a.from[j]) * w;
      // Ojos del emote (pupilas, párpados y cejas de BBS): los usan todos los ojos 3D del juego (Javi, gato, skins con ojos y Jesuluto)
      if (clip.eyes) { f.eyeAnim = bbsEyeSample(clip.eyes, time); f.eyeAnimT = G.time; }
      if (clip.boca) { f.bocaAnim = bbsBocaSample(clip.boca, time); f.bocaAnimT = G.time; }
      // la cara «><» de la película (Teto): en los demás personajes los ojos se aprietan cerrados
      const fv = clip.jlEyes && clip.jlEyes.faceVis;
      if (f.eyeAnim && fv && fv.some(iv => time >= iv[0] && time < iv[1])) Object.assign(f.eyeAnim, { eyelid_rt: [0, -1, 1], eyelid_lt: [0, -1, 1], eyelid_rb: [0, 1, 1], eyelid_lb: [0, 1, 1], eyebrow_r: [0, -.5, 1], eyebrow_l: [0, -.5, 1] });
      // Imagen facial y rig de pantalla exclusivos de Jesuluto.
      f._jlEmote = (f.ch && f.ch.id === 'jesuluto' && f.model && f.model.jlRig && (clip.jlBbs || clip.jlEyes || clip.eyes))
        ? { action: a, time, clip, blend: w } : null;
      f.anim.apply(); return true;
    }

    // ---------------------------------------------------------------- premios al azar cada 50 kills públicas
    function rollReward(titulo = '¡PREMIO POR KILLS!') {   // devuelve true si dio algo
      const pool = EM.filter(e => !e.boss && lanzado(e) && e.k > 0 && !loot.e.includes(e.id)).map(e => ({ t: 'e', id: e.id })).concat(window.CF_COS && CF_COS.lockedPool ? CF_COS.lockedPool() : []);
      if (!pool.length) { if (titulo === '¡PREMIO POR KILLS!') addFeedText('50 kills públicas, pero ya tienes todo lo que se gana por kills', '#ffd54f'); return false; }
      const w = pool[Math.random() * pool.length | 0];
      if (w.t === 'e') { const e = byId(w.id); loot.e.push(e.id); saveLoot(); const free = slots.indexOf(null); if (free >= 0 && !slots.includes(e.id)) { slots[free] = e.id; saveSlots(); } window.CF_LAST_REWARD = 'el emote «' + e.n + '»'; showBanner(titulo, '#ffd54f', 'Emote «' + e.n + '»'); addFeedText((titulo === '¡PREMIO POR KILLS!' ? 'Premio por 50 kills públicas: ' : 'Premio por apoyar: ') + 'emote «' + e.n + '»', '#ffd54f'); }
      else if (window.CF_COS) { const n = CF_COS.unlock(w.id); window.CF_LAST_REWARD = 'el cosmético «' + n + '»'; showBanner(titulo, '#ffd54f', 'Cosmético «' + n + '»'); addFeedText((titulo === '¡PREMIO POR KILLS!' ? 'Premio por 50 kills públicas: ' : 'Premio por apoyar: ') + 'cosmético «' + n + '»', '#ffd54f'); }
    }
    window.CF_REWARD = titulo => rollReward(titulo) !== false;   // premio por apoyar (js/ui/anuncios.js)
    function checkRolls() { let rolls = Math.max(0, rd('bsb_loot_rolls', 0) | 0); const due = Math.floor(kills / 50); while (rolls < due) { rolls++; rollReward(); } wr('bsb_loot_rolls', rolls); }
    setTimeout(() => { try { checkRolls(); } catch (e) { } }, 2500);

    // ---------------------------------------------------------------- kills públicas
    function onPublicKill(victim) {
      if (!victim || victim.dummy || victim.ai || !victim.remote) return;        // solo contra otros jugadores reales
      kills++; wr(KEY_KILLS, kills); checkRolls(); paintWheel();
      if (window.CF_RANK) CF_RANK.kill();
    }

    // ---------------------------------------------------------------- interfaz (estilos propios, sin tocar style.css)
    const css = document.createElement('style');
    css.textContent = `
#emw{position:fixed;inset:0;z-index:80;display:none;align-items:center;justify-content:center;background:radial-gradient(circle,rgba(8,10,20,.15),rgba(8,10,20,.62));font-family:var(--body,system-ui,sans-serif);user-select:none;-webkit-user-select:none}
#emw.on{display:flex}
#emw .ring{position:relative;width:440px;height:440px}
#emw .sl{position:absolute;width:88px;height:88px;margin:-44px 0 0 -44px;border-radius:50%;border:2px solid rgba(255,255,255,.28);background:radial-gradient(circle at 50% 35%,rgba(70,82,130,.9),rgba(14,18,36,.92));color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:30px;line-height:1;transition:transform .08s,border-color .08s,box-shadow .08s;cursor:pointer;padding:0;overflow:visible}
#emw .sl .lb{position:absolute;bottom:3px;left:50%;transform:translateX(-50%);z-index:3;font-size:10px;font-weight:700;max-width:84px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 3px #000,0 0 4px #000;pointer-events:none}
#emw .sl .gear{position:absolute;top:-4px;right:-4px;z-index:5;width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#ffd54f;color:#14151b;font-size:16px;line-height:1;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.6)}
#emw .sl .gear:hover{filter:brightness(1.15);transform:scale(1.1)}
#emp{position:fixed;inset:0;z-index:9500;display:flex;align-items:center;justify-content:center;background:rgba(6,8,16,.7);backdrop-filter:blur(4px)}
#emp .bx{background:#1b1e27;padding:22px 26px;box-shadow:0 0 0 1px rgba(255,255,255,.1),0 24px 70px rgba(0,0,0,.6);text-align:center;color:#d9dbe4;max-width:92vw}
#emp h4{margin:0 0 16px;font:400 22px var(--display,Impact);letter-spacing:.14em;color:#ffd54f}
#emp .op{display:flex;gap:14px;justify-content:center;margin-bottom:12px}
#emp .op button{cursor:pointer;border:2px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:#fff;font:800 16px var(--body,system-ui);letter-spacing:.1em;padding:20px 34px}
#emp .op button:hover{border-color:#ffd54f;background:rgba(255,213,79,.14)}
#emp .op button.cur{border-color:#4fd0c9;box-shadow:0 0 14px rgba(79,208,201,.5)}
#emp small{opacity:.65;font-size:11px}
#emw .sl.empty{opacity:.45;font-size:22px}
#emw .sl.hot{transform:scale(1.18);border-color:#ffd54f;box-shadow:0 0 22px rgba(255,213,79,.6)}
#emw .sl.sel{border-color:#4fd0c9;box-shadow:0 0 18px rgba(79,208,201,.7)}
#emw canvas.pv{position:absolute;left:0;top:0;width:440px;height:440px;z-index:2;pointer-events:none}
#emw .mid{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:150px;text-align:center;color:#fff;pointer-events:none;z-index:4}
#emw .mid b{display:block;font-size:17px;letter-spacing:.04em;text-shadow:0 1px 4px #000}
#emw .mid span{font-size:12px;opacity:.85;text-shadow:0 1px 3px #000}
#emw .hint{position:absolute;bottom:22px;left:0;right:0;text-align:center;color:#fff;opacity:.8;font-size:13px;text-shadow:0 1px 3px #000}
#emw .dot{position:absolute;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:#ffd54f;box-shadow:0 0 10px #ffd54f;pointer-events:none;z-index:5}
#emlist{position:absolute;left:calc(50% + 250px);top:50%;transform:translateY(-50%);width:260px;max-height:64vh;overflow:auto;background:#12162a;border:1px solid rgba(255,255,255,.2);border-radius:10px;padding:8px;color:#fff;display:none;z-index:6;box-shadow:0 10px 40px rgba(0,0,0,.6)}
#emlist.on{display:block}
#emlist h4{margin:0 0 8px;font-size:13px;letter-spacing:.05em;display:flex;justify-content:space-between;align-items:center;gap:8px}
#emlist .gr{display:grid;grid-template-columns:repeat(2,1fr);gap:4px}
#emlist button{border:1px solid rgba(255,255,255,.16);border-radius:6px;background:#1b2140;color:#fff;padding:5px 7px;text-align:left;font-size:11.5px;cursor:pointer;display:flex;align-items:center;gap:6px;min-height:0}
#emlist button i{font-style:normal;font-size:20px}
#emlist button small{display:none}
#emlist button.lock{opacity:.45;cursor:not-allowed}
#emlist button.cur{outline:2px solid #4fd0c9}
#emlist button.x{background:#3a2030;justify-content:center}
@media(max-width:900px){#emlist{left:50%;top:auto;bottom:8px;transform:translateX(-50%);width:min(94vw,420px);max-height:44vh}}
#emtouch{position:fixed;right:14px;bottom:210px;z-index:60;width:52px;height:52px;border-radius:50%;border:2px solid rgba(255,255,255,.4);background:rgba(18,22,40,.7);font-size:26px;display:none;align-items:center;justify-content:center;padding:0;color:#fff}
#emtouch.show{display:flex}
#emunir{position:fixed;left:50%;bottom:190px;z-index:62;transform:translate(-50%,14px) scale(.94);display:flex;align-items:center;gap:12px;padding:9px 20px 9px 12px;min-height:52px;border:2px solid #ffd54f;border-radius:12px;background:rgba(14,18,36,.9);color:#fff;font-family:var(--body,system-ui,sans-serif);text-align:left;cursor:pointer;opacity:0;visibility:hidden;pointer-events:none;box-shadow:0 8px 26px rgba(0,0,0,.45);transition:opacity .14s,transform .14s,visibility .14s;touch-action:manipulation}
#emunir.on{opacity:1;visibility:visible;pointer-events:auto;transform:translate(-50%,0)}
#emunir.salir{border-color:rgba(255,255,255,.4);min-height:44px;padding:5px 16px 5px 10px}
#emunir.salir b{font-size:15px}
#emunir:hover{background:rgba(40,46,78,.95)}
#emunir kbd{min-width:32px;height:32px;padding:0 6px;display:flex;align-items:center;justify-content:center;border-radius:7px;background:#ffd54f;color:#14151b;font:800 17px var(--body,system-ui,sans-serif)}
#emunir kbd[hidden]{display:none}
#emunir .tx{display:flex;flex-direction:column;line-height:1.15}
#emunir b{font-size:18px;letter-spacing:.03em}
#emunir small{font-size:12px;opacity:.8;max-width:210px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#emunir:disabled{border-color:rgba(255,255,255,.3);cursor:default}
#emunir:disabled kbd{background:rgba(255,255,255,.35)}`;
    document.head.appendChild(css);

    const W = document.createElement('div'); W.id = 'emw'; W.setAttribute('aria-hidden', 'true');
    W.innerHTML = '<div class="ring"><div class="mid"><b></b><span></span></div></div><div class="hint"></div><div id="emlist"></div>';
    document.body.appendChild(W);
    const ring = W.querySelector('.ring'), midB = W.querySelector('.mid b'), midS = W.querySelector('.mid span'), hint = W.querySelector('.hint'), list = W.querySelector('#emlist');
    const dot = document.createElement('div'); dot.className = 'dot'; ring.appendChild(dot);
    const slotBtns = [];
    const place = (i, R) => { const a = -Math.PI / 2 + i / NSLOTS * Math.PI * 2; return [Math.cos(a) * R, Math.sin(a) * R]; };
    let open = false, hot = -1, px = 0, py = 0, tapMode = false, selSlot = -1;
    for (let i = 0; i < NSLOTS; i++) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'sl'; const [x, y] = place(i, 178);
      b.style.left = 220 + x + 'px'; b.style.top = 220 + y + 'px'; b.dataset.i = i; b.style.setProperty('--i', i);
      b.addEventListener('click', ev => {
        ev.stopPropagation(); const e = byId(slots[i]);
        if (e && e.pistas && ev.target.closest && ev.target.closest('.gear')) { elegirPista(e); return; }
        if (tapMode) pickSlot(i);
      });
      b.addEventListener('contextmenu', ev => { ev.preventDefault(); ev.stopPropagation(); openList(i); });
      ring.appendChild(b); slotBtns.push(b);
    }
    W.addEventListener('contextmenu', ev => ev.preventDefault());

    // ---- vista 3D de cada slot: el modelo del jugador haciendo el emote (un segundo renderer solo para esto)
    const PV = { ok: null, rr: null, scene: null, cam: null, models: [], anims: [], cur: [], raf: 0, t0: 0, last: 0 };
    function pvInit() {
      if (PV.ok != null) return PV.ok;
      const p = G.player; if (!p || !p.model || !p.model.tex || !p.model.tex.image) return false;
      try {
        const rr = new THREE.WebGLRenderer({ alpha: true, antialias: true }); rr.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); rr.setSize(440, 440, false);
        rr.setScissorTest(true); rr.setClearColor(0x000000, 0); rr.domElement.className = 'pv'; ring.insertBefore(rr.domElement, ring.firstChild.nextSibling || null);
        const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x556677, 1.15)); const dl = new THREE.DirectionalLight(0xffffff, .85); dl.position.set(2, 3, 4); sc.add(dl);
        const img = p.model.tex.image, cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; cv.getContext('2d').drawImage(img, 0, 0);
        for (let i = 0; i < NSLOTS; i++) { const m = buildModel(cv, !!(p.ch && p.ch.slim), sc); m.root.rotation.y = .45; m.root.visible = false; PV.models.push(m); PV.anims.push(new Animator(m)); PV.cur.push(null); }
        PV.cam = new THREE.PerspectiveCamera(30, 1, .1, 40); PV.cam.position.set(0, 1.0, 5.4); PV.cam.lookAt(0, .92, 0);
        PV.rr = rr; PV.scene = sc; PV.ok = true;
      } catch (e) { console.warn('emotes: sin vista 3D', e); PV.ok = false; }
      return PV.ok;
    }
    function pvFrame(now) {
      PV.raf = 0; if (!open || !PV.ok) return;
      const dt = Math.min(.05, Math.max(0, (now - (PV.last || now)) / 1000)); PV.last = now; const T = (now - PV.t0) / 1000;
      const rr = PV.rr; rr.setClearColor(0x000000, 0);
      for (let i = 0; i < NSLOTS; i++) {
        const e = byId(slots[i]), m = PV.models[i], an = PV.anims[i]; for (const q of PV.models) q.root.visible = false;
        const [x, y] = place(i, 178), cx = 220 + x, cy = 220 + y, S = 92;
        rr.setViewport(cx - S / 2, 440 - (cy + S / 2), S, S); rr.setScissor(cx - S / 2, 440 - (cy + S / 2), S, S); rr.clear();
        if (!e) continue;
        const clipObj = e.clip ? getClip(e.clip) : null;
        const tr = (e.clip && !(clipObj && clipObj.exact)) ? clipTrack(e.clip) : null;
        if (e.clip && !clipObj) continue;
        if (PV.cur[i] !== e.id) { PV.cur[i] = e.id; an.reset(); if (!e.clip) PV.cur['t' + i] = buildTrack(e.seq, Object.assign({}, REST), 0); }
        const len = e.clip ? e.len : e.dur, tm = (T + i * .13) % (len + .4), t = Math.min(tm, len - 1e-3);
        if (clipObj && clipObj.exact) { an.bbR6 = true; sampleExactClip(clipObj, e.loop ? tm % len : t, an.x, an.v); an.apply(); }
        else if (e.clip && tr) { an.bbR6 = true; an.play(tr, e.loop ? tm % len : t, dt, true); }
        else { an.bbR6 = false; an.play(PV.cur['t' + i], t, dt, false); }
        const kk = Math.min(1, Math.max(0, (T - (i * .03 + .06)) / .45)), ez = 1 + 2.2 * Math.pow(kk - 1, 3) + 1.2 * Math.pow(kk - 1, 2);   // entrada con rebote, igual que las casillas
        if (m._s0 == null) m._s0 = m.root.scale.x || 1;
        m.root.scale.setScalar(m._s0 * Math.max(.001, ez)); m.root.rotation.y = (m._r0 = m._r0 == null ? m.root.rotation.y : m._r0) + (1 - kk) * -1.4;
        m.root.visible = kk > 0; if (kk > 0) rr.render(PV.scene, PV.cam);
      }
      PV.raf = requestAnimationFrame(pvFrame);
    }
    function pvStart() { if (PV.ok && !PV.raf) { PV.t0 = performance.now(); PV.last = 0; PV.raf = requestAnimationFrame(pvFrame); } }

    function paintWheel() {
      slotBtns.forEach((b, i) => {
        const e = byId(slots[i]);
        b.className = 'sl' + (e ? '' : ' empty') + (i === hot ? ' hot' : '') + (i === selSlot ? ' sel' : '');
        b.innerHTML = e ? (PV.ok ? '' : e.ico) + '<span class="lb">' + e.n + '</span>' + (e.pistas ? '<span class="gear" title="Elegir canción">⚙</span>' : '') : '＋';
        b.setAttribute('aria-label', e ? e.n : 'Slot vacío');
      });
      const e = hot >= 0 ? byId(slots[hot]) : null;
      midB.textContent = e ? e.n : '';
      midS.textContent = e ? 'Clic derecho: cambiar' : (hot >= 0 ? 'Vacío · clic derecho: elegir' : 'Elegí un emote');
      dot.style.left = 220 + px + 'px'; dot.style.top = 220 + py + 'px'; dot.style.display = tapMode ? 'none' : '';
    }
    function setHot() {
      const r = Math.hypot(px, py);
      if (r < 46) { hot = -1; return; }
      let a = Math.atan2(py, px) + Math.PI / 2; if (a < 0) a += Math.PI * 2;
      hot = Math.round(a / (Math.PI * 2) * NSLOTS) % NSLOTS;
    }
    function canOpen() {
      const p = G.player; return G.state === 'play' && !G.paused && !G.over && !G.viewer && !G.panelOpen && !G.cine && p && p.alive && !roomInputBlocked() && (!p.action || p.action.isEmote);
    }
    function openWheel(tap) {
      if (open || !canOpen()) return;
      open = true; tapMode = !!tap; hot = -1; selSlot = -1; px = py = 0; window.__emoteWheelOpen = true; closeList();
      W.classList.remove('out'); W.classList.add('on'); W.setAttribute('aria-hidden', 'false');
      loadClips(() => { if (open) { pvInit(); paintWheel(); pvStart(); } });
      pvInit(); hintText(); paintWheel(); pvStart(); sfx('select', null, .5);
    }
    const hintText = () => { hint.textContent = tapMode ? 'Tocá un emote · clic derecho para cambiarlo · Esc cierra' : 'Mové el mouse hacia un emote y soltá ' + bindKeyLabel(emoteKey()) + ' · clic derecho: cambiar emote · Esc cancela'; };
    function closeWheel(run) {
      if (!open) return; open = false; window.__emoteWheelOpen = false; closeList(); W.classList.add('out'); setTimeout(() => { if (!open) W.classList.remove('on', 'out'); }, 170); W.setAttribute('aria-hidden', 'true');
      const slot = hot; hot = -1; selSlot = -1;
      if (run && slot >= 0 && slots[slot] != null && G.player) play(G.player, slots[slot]);
    }
    function pickSlot(i) { hot = i; closeWheel(true); }

    // ---- clic derecho en un slot: lista de emotes; tocar uno lo pone en ese slot (la rueda sigue abierta)
    function openList(i) {
      if (!open || i < 0) return;
      selSlot = i; tapMode = true; hintText();
      if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) { } }   // aparece el cursor para elegir
      const cur = slots[i], sorted = EM.filter(lanzado).sort((a, b) => (unlocked(b) ? 1 : 0) - (unlocked(a) ? 1 : 0) || (a.boss ? 1e8 : a.k) - (b.boss ? 1e8 : b.k) || a.id - b.id);
      list.innerHTML = '<h4><span>Slot ' + (i + 1) + ': elegí un emote</span><span style="opacity:.7">' + kills + ' kills</span></h4><div class="gr"></div>';
      const gr = list.querySelector('.gr');
      const mk = (e) => {
        const ok = unlocked(e), b = document.createElement('button'); b.type = 'button'; b.className = (ok ? '' : 'lock ') + (e.id === cur ? 'cur' : '');
        b.textContent = e.n; b.title = ok ? (slots.includes(e.id) ? 'En la rueda' : 'Desbloqueado') : e.boss ? 'Derrota al jefe ' + e.boss : 'Premio al azar cada 50 kills';
        b.addEventListener('click', ev => {
          ev.stopPropagation(); if (!ok) return;
          const old = slots.indexOf(e.id); if (old >= 0 && old !== i) slots[old] = slots[i];     // si ya estaba en otro slot, se intercambian
          slots[i] = e.id; saveSlots(); PV.cur[i] = null; if (old >= 0) PV.cur[old] = null; closeList(); paintWheel();
        });
        return b;
      };
      const clr = document.createElement('button'); clr.type = 'button'; clr.className = 'x'; clr.style.gridColumn = '1/-1'; clr.textContent = 'Dejar vacío';
      clr.addEventListener('click', ev => { ev.stopPropagation(); slots[i] = null; saveSlots(); PV.cur[i] = null; closeList(); paintWheel(); }); gr.appendChild(clr);
      for (const e of sorted) gr.appendChild(mk(e));
      list.classList.add('on'); list.scrollTop = 0; paintWheel();
    }
    // ---- panel para elegir la canción de un emote con varias (sale solo la primera vez; el engranaje de la rueda lo vuelve a abrir)
    function elegirPista(e, luego) {
      if (document.getElementById('emp')) return;
      if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (er) { } }
      const actual = pistaGuardada(e.id), P = document.createElement('div'); P.id = 'emp';
      P.innerHTML = '<div class="bx"><h4>' + e.n + ': elegí la canción</h4><div class="op"></div><small>Podés cambiarla cuando quieras con el engranaje ⚙ de la rueda.</small></div>';
      const op = P.querySelector('.op'), cerrar = () => P.remove();
      e.pistas.forEach((t, i) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = i === actual ? 'cur' : ''; b.textContent = t.n;
        b.onclick = ev => { ev.stopPropagation(); const m = rd('bsb_emote_pista', {}); m[e.id] = i; wr('bsb_emote_pista', m); cerrar(); if (luego) luego(); };
        op.appendChild(b);
      });
      P.addEventListener('click', ev => { if (ev.target === P) cerrar(); });
      P.addEventListener('keydown', ev => { if (ev.code === 'Escape') { ev.stopPropagation(); cerrar(); } }, true);
      document.body.appendChild(P);
    }
    function closeList() { selSlot = -1; list.classList.remove('on'); paintWheel(); }
    list.addEventListener('click', ev => ev.stopPropagation());
    W.addEventListener('click', () => { if (!open) return; if (list.classList.contains('on')) closeList(); else if (tapMode) closeWheel(false); });

    addEventListener('mousedown', e => {
      if (!open || e.button !== 2) return;
      e.preventDefault(); if (hot >= 0) openList(hot);          // con el mouse bloqueado: clic derecho sobre el slot marcado
    }, true);
    addEventListener('mousemove', e => {
      if (!open || tapMode) return;
      if (document.pointerLockElement) { px += e.movementX * .9; py += e.movementY * .9; }
      else { const r = ring.getBoundingClientRect(); px = e.clientX - (r.left + r.width / 2); py = e.clientY - (r.top + r.height / 2); }
      const m = Math.hypot(px, py), cap = 215; if (m > cap) { px *= cap / m; py *= cap / m; }
      const old = hot; setHot(); paintWheel(); if (old !== hot && hot >= 0) sfx('select', null, .25);
    });
    addEventListener('keydown', e => {
      if (e.code === emoteKey() && !e.repeat) {
        const t = e.target && e.target.tagName; if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') return;
        if (open) { e.preventDefault(); e.stopImmediatePropagation(); closeWheel(false); }
        else if (canOpen()) { e.preventDefault(); openWheel(false); }
      } else if (open && e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (list.classList.contains('on')) closeList(); else closeWheel(false); }
    }, true);
    addEventListener('keyup', e => { if (open && !tapMode && e.code === emoteKey()) closeWheel(true); });
    addEventListener('blur', () => { if (open && !tapMode) closeWheel(false); });
    setInterval(() => { if (open && !canOpen()) closeWheel(false); }, 250);       // si se pausa o termina la partida con la rueda abierta, se cierra

    // ---- botón único arriba (junto a Panel y Guía) + botón flotante para celular
    function injectBtn() {
      const top = document.getElementById('topl'), book = document.getElementById('bookbtn');
      if (!top || document.getElementById('emotebtn')) return;
      const b = document.createElement('button'); b.id = 'emotebtn'; b.type = 'button'; b.className = 'chip'; b.title = 'Emotes'; b.setAttribute('aria-label', 'Emotes');
      b.style.cssText = 'pointer-events:auto;border:0;color:var(--ink);font-family:var(--body);cursor:pointer'; b.innerHTML = 'Emotes <b id="emotekbd">' + bindKeyLabel(emoteKey()) + '</b>';
      b.addEventListener('click', ev => { ev.stopPropagation(); if (open) closeWheel(false); else { if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (x) { } } openWheel(true); } });
      top.insertBefore(b, book ? book.nextSibling : null);
    }
    injectBtn(); setTimeout(injectBtn, 800);
    setInterval(() => { const k = document.getElementById('emotekbd'); if (k) k.textContent = bindKeyLabel(emoteKey()); }, 1500);
    const tb = document.createElement('button'); tb.id = 'emtouch'; tb.type = 'button'; tb.textContent = ''; tb.setAttribute('aria-label', 'Emotes');
    tb.addEventListener('click', () => { if (open) closeWheel(false); else openWheel(true); });
    document.body.appendChild(tb);
    setInterval(() => { tb.classList.toggle('show', !!(touchActive && touchActive()) && G.state === 'play' && !G.paused && !G.over); }, 700);
    setTimeout(() => { if (G.state === 'play') loadClips(); }, 6000);              // ya jugando: se bajan los clips sin molestar

    // ---- botón «Unirse» de los emotes de dos personas: solo lo ve quien está cerca de alguien que lo está haciendo solo
    const ub = document.createElement('button'); ub.id = 'emunir'; ub.type = 'button';
    ub.innerHTML = '<kbd></kbd><span class="tx"><b>Unirse</b><small></small></span>';
    const ubK = ub.querySelector('kbd'), ubS = ub.querySelector('small'), ubB = ub.querySelector('b'); document.body.appendChild(ub);
    const teclaUnir = () => (BINDS && BINDS.emoteJoin) || 'KeyE';
    let unirA = null, salir = false;
    function buscarUnir() {
      const p = G.player;
      if (!p || G.state !== 'play' || G.paused || G.over || G.viewer || G.panelOpen || G.cine || open || VB.on || roomInputBlocked()) return null;
      let L = null, d = 1e9;
      for (const g of G.fighters) if (g !== p && g.action && g.action.rol === 1 && puedeUnirse(p, g)) { const q = dist2d(p, g); if (q < d) { d = q; L = g; } }
      return L;
    }
    function pintarUnir() {
      const p = G.player; salir = !!(enDuo(p, 2) && liderDe(p) && G.state === 'play' && !G.paused && !G.panelOpen && !open);   // la persona 2 va a remolque: el mismo botón la suelta
      const L = unirA = salir ? null : buscarUnir(), D = salir ? liderDe(p) : L;
      if (D) {
        const e = byId(D.action.emote), libre = salir || hayLugar(L, e), tx = !libre ? 'No hay lugar detrás' : salir ? 'Seguís a ' + D.name : e.n + ' · ' + D.name;
        ubB.textContent = salir ? 'Salir' : 'Unirse'; ubS.textContent = tx; ub.disabled = !libre; ubK.textContent = bindKeyLabel(teclaUnir()); ubK.hidden = !!(touchActive && touchActive());
        ub.setAttribute('aria-label', (salir ? 'Salir del emote. ' : 'Unirse al emote ') + tx);
      }
      ub.classList.toggle('on', !!D); ub.classList.toggle('salir', salir);
    }
    function botonUnir() { if (salir) { endAction(G.player); pintarUnir(); } else unirse(); }
    function unirse(f = G.player, L = unirA) {
      if (!L || !puedeUnirse(f, L)) { pintarUnir(); return false; }
      const e = byId(L.action.emote); if (!e || !hayLugar(L, e)) { pintarUnir(); return false; }
      const ok = play(f, e.id, false, 0, L); pintarUnir(); return ok;
    }
    ub.addEventListener('click', ev => { ev.stopPropagation(); ub.blur(); botonUnir(); });
    addEventListener('keydown', ev => {
      if (ev.code !== teclaUnir() || ev.repeat || !(unirA || salir) || ub.disabled) return;
      const t = ev.target && ev.target.tagName; if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') return;
      ev.preventDefault(); ev.stopImmediatePropagation(); botonUnir();
    }, true);
    setInterval(pintarUnir, 120);

    // premios al derrotar al Kraken (se llama desde js/abismo.js): 1ª vez = Furia, 2ª = Tentáculos, 3ª = Rey del abismo
    function grantBoss() {
      const n = Math.max(0, rd('bsb_boss_kills', 0) | 0), id = [200, 201, 202][n % 3], got = [];
      if (n < 3 && !extra.includes(id)) { extra.push(id); wr('bsb_emote_extra', extra); const free = slots.indexOf(null); if (free >= 0) { slots[free] = id; saveSlots(); } got.push('Emote «' + byId(id).n + '»'); }
      return got;
    }

    // ---- visor 3D suelto (lo usa el cartel de premios, js/ui/rango_especial.js): el luchador elegido en un canvas cualquiera.
    // Sirve tambien en el menu (sin partida): usa la skin del personaje elegido.
    function visorSkin() {
      const p = G.player;
      if (p && p.model && p.model.tex && p.model.tex.image) return { img: p.model.tex.image, slim: !!(p.ch && p.ch.slim) };
      try { const id = G.charId; const img = charSkin(id); return img ? { img, slim: !!(CHARS[id] && CHARS[id].slim) } : null; } catch (e) { return null; }
    }
    function visorBase(cv) {
      const sk = visorSkin(); if (!sk || !sk.img || !sk.img.width) return null;
      const rr = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); rr.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); rr.setClearColor(0x000000, 0);
      const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x556677, 1.2)); const dl = new THREE.DirectionalLight(0xffffff, 1); dl.position.set(2, 3, 4); sc.add(dl);
      const rim = new THREE.DirectionalLight(0xffe0a0, .8); rim.position.set(-3, 2, -3); sc.add(rim);
      const c2 = document.createElement('canvas'); c2.width = sk.img.width; c2.height = sk.img.height; c2.getContext('2d').drawImage(sk.img, 0, 0);
      const m = buildModel(c2, sk.slim, sc);
      const cam = new THREE.PerspectiveCamera(28, 1, .1, 40); cam.position.set(0, 1.05, 7.4); cam.lookAt(0, .95, 0);
      return { rr, sc, m, cam, an: new Animator(m), raf: 0, t0: performance.now(), last: 0, vivo: true };
    }
    function visorTamano(V) {
      const cv = V.rr.domElement, w = cv.clientWidth || 360, h = cv.clientHeight || 360;
      if (cv.width !== Math.round(w * V.rr.getPixelRatio())) { V.rr.setSize(w, h, false); V.cam.aspect = w / h; V.cam.updateProjectionMatrix(); }
    }
    function visorParar(V) { if (!V) return; V.vivo = false; if (V.raf) cancelAnimationFrame(V.raf); try { V.rr.dispose(); } catch (e) { } }
    function previewTo(cv, id) {
      const e = byId(id); if (!e) return null;
      const V = visorBase(cv); if (!V) return null;
      if (e.clip && !getClip(e.clip)) loadClips(() => { });
      let cur = null, tr0 = null;
      const frame = now => {
        V.raf = 0; if (!V.vivo) return;
        const dt = Math.min(.05, Math.max(0, (now - (V.last || now)) / 1000)); V.last = now; const T = (now - V.t0) / 1000;
        visorTamano(V);
        const clipObj = e.clip ? getClip(e.clip) : null;
        if (!e.clip || clipObj) {
          const tr = (e.clip && !(clipObj && clipObj.exact)) ? clipTrack(e.clip) : null;
          if (cur !== e.id) { cur = e.id; V.an.reset(); if (!e.clip) tr0 = buildTrack(e.seq, Object.assign({}, REST), 0); }
          const len = e.clip ? e.len : e.dur, tm = Math.max(0, T - .35) % (len + .6), t = Math.min(tm, len - 1e-3);
          if (clipObj && clipObj.exact) { V.an.bbR6 = true; sampleExactClip(clipObj, e.loop ? clipTime(clipObj, Math.max(0, T - .35)) : t, V.an.x, V.an.v); V.an.apply(); }
          else if (e.clip && tr) { V.an.bbR6 = true; V.an.play(tr, e.loop ? tm % len : t, dt, true); }
          else if (tr0) { V.an.bbR6 = false; V.an.play(tr0, t, dt, false); }
        }
        const kk = Math.min(1, T / .55), ez = 1 + 2.2 * Math.pow(kk - 1, 3) + 1.2 * Math.pow(kk - 1, 2);
        if (V.s0 == null) V.s0 = V.m.root.scale.x || 1;
        V.m.root.scale.setScalar(V.s0 * Math.max(.001, ez)); V.m.root.rotation.y = .35 + Math.sin(T * .5) * .35 + (1 - kk) * -2.4;
        V.rr.render(V.sc, V.cam); V.raf = requestAnimationFrame(frame);
      };
      V.raf = requestAnimationFrame(frame);
      return { stop: () => visorParar(V) };
    }
    // solo bailes (para la pantalla de carga y para los bots): sin sentarse, auto, dormir, etc.
    const BAILES = new Set([1, 8, 11, 303]);
    window.CF_EMOTES = { previewTo, grantBoss, play: (f, i, net) => play(f, i, !!net), playClip, onPublicKill, get kills() { return kills; }, duoNet, mismoRol, unirse, puedeUnirse, list: () => EM.filter(lanzado).map(e => ({ id: e.id, n: e.n, k: e.k, boss: e.boss || null, baile: BAILES.has(e.id), duo: !!e.duo })) };
  }
});
