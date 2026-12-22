// Habilidades con secuencia de teclas, movimiento estilo Battleground (TSB) y Wall Combo
// Se separó de js/game.js. game.js crea el módulo en el mismo lugar donde estaba el código, pasándole lo que necesita.
window.CF_COMBATE = window.CF_COMBATE || {};

window.CF_COMBATE.crearSecuencias = function crearSecuencias(D) {
  'use strict';
  const {
    $, ARENA, CITY_PLAN, G, TAU, V3, addFx, aimYawFor, angLerp, animeDashBurst, animeDashSmoke, animeHitFlare, animeNeedles, animePierce, animeSlam, animeSlash, applyHit, arcSlash, bbSet, burst,
    cam, chestOf, clamp, comicPop, crackDecal, dist2d, doM1, emit, endAction, enemiesOf, fighterByNetId, fwd, ghost, glowMat, grabVictimRelease, grabVictimStart, groundAt,
    impactFrame, impactStar, javiSpeak, keys, later, lightColumn, mapNow, mountUpdate, netAct, netFighterId, ownsMissingSpear, popText, rand, ringAt,
    sebRemoteCtl, sekzaFlightControl, sfx, slashLine, sparkLines, sphereFlash, stabFx, startAction, startTwirl,
    useSkill, useUlt, worldBig, worldDamage, wrapA, yawTo
  } = D;
  const r2 = v => Math.round(v * 100) / 100;

// ================= Habilidades con secuencia de teclas =================
function seqHud(s) {
  const el = $('seqhud'); if (!el) return;
  if (!s || !s.hud) { el.classList.add('hidden'); return; }
  el.classList.remove('hidden'); el.firstChild.textContent = s.hud.txt; el.firstChild.style.color = s.hud.col;
  const b = el.lastChild.firstChild; b.style.width = (clamp(s.hud.pct, 0, 1) * 100) + '%'; b.style.background = s.hud.col;
}
function seqEnd(f) { f.seq = null; if (f.isPlayer) seqHud(null); }
function seqCancel(f) { const s = f.seq; if (!s) return; seqEnd(f); if (s.onCancel) s.onCancel(s); }
function seqStart(f, s) {
  seqCancel(f); s.t = 0; f.seq = s;
  if (f.remote) { const pump = () => { if (f.seq === s) { seqTick(f, {}, .05); if (f.seq === s) later(.05, pump); } }; later(.05, pump); }
  return s;
}
function seqTick(f, c, dt) {
  const s = f.seq; s.t += dt;
  const A = s.autoOnly || !f.isPlayer;
  const down = A ? !!(s.auto && s.auto(s, 'tap')) : c.skill === s.slot;
  const held = A ? !!(s.auto && s.auto(s, 'held')) : !!keys['Digit' + (s.slot + 1)];
  s.step(f, s, { down, held, dt });
  if (f.seq === s && f.isPlayer) seqHud(s);
}
function laserLeg(a, b, col, w = .2, dur = .25) {
  const len = a.distanceTo(b) || .1, grp = new THREE.Group();
  const o1 = new THREE.Mesh(new THREE.BoxGeometry(w * 2, w * 2, len), glowMat(col, .6)), c1 = new THREE.Mesh(new THREE.BoxGeometry(w * .8, w * .8, len), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }));
  grp.add(o1, c1); grp.position.copy(a).lerp(b, .5); grp.lookAt(b);
  addFx(grp, dur, (g, k) => { const q = 1 - k * .8; g.scale.set(q, q, 1); o1.material.opacity = .6 * (1 - k); c1.material.opacity = 1 - k; }, () => { o1.geometry.dispose(); o1.material.dispose(); c1.geometry.dispose(); c1.material.dispose(); });
}
function clampArena(v, m = 2) { if (v.z > 560) return v; if (worldBig() && !mapNow().circle) { const b = mapNow().b; v.x = clamp(v.x, b.x0 + m, b.x1 - m); v.z = Math.max(v.z, b.z0 + m); return v; } const d = Math.hypot(v.x, v.z), L = ARENA - m; if (d > L) { v.x *= L / d; v.z *= L / d; } return v; }

// ---------- Técnicas de combate estilo Roblox Battlegrounds (TSB / btbn) ----------
// - FRONT DASH (Q o W+Q): cooldown propio 4s, CURVA siguiendo la cámara en tiempo real,
//   deja rastro de rocas y lanza su golpe de daño AL FINAL del dash (no al chocar a mitad del recorrido).
// - SIDE DASH (A/D+Q): cooldown propio 2s, ultrarrápido (0.22s), SIN end-lag para M1 (Side-Dash M1 instantáneo!).
// - BACK DASH (S+Q): comparte cooldown 4s con Front Dash, retroceso largo con salto hacia atrás.
// - EVASIVE / RAGDOLL CANCEL (A/D/S + Q en ragdoll): cooldown 30s, te levanta y te desplaza al instante.
// - WALL COMBO (Q de frente con rival en ragdoll o recién golpeado pegado a un edificio): cooldown 10s!
const RC_CD = 30, FRONT_DASH_CD = 4.0, SIDE_DASH_CD = 2.0, WALL_COMBO_CD = 10.0, PERFECT_BLOCK = .22;

function blackFlashFx(f, p) {
  popText(p, 'BLACK FLASH', '#ff2a2a', 30); impactFrame('#000000', .16); sphereFlash(p, '#000000', 2.4, .3); sphereFlash(p, '#ff2a2a', 3.2, .22);
  for (let k = 0; k < 9; k++) { const a = rand(0, TAU), d = new V3(Math.cos(a), rand(-.4, .8), Math.sin(a)); slashLine(p.clone().addScaledVector(d, .3), p.clone().addScaledVector(d, rand(2.6, 4.2)), k % 2 ? '#ff2a2a' : '#000000', .26, .14); }
  burst(p, 30, '#ff2a2a', 11, .22, .6, .1); burst(p, 20, '#0a0a0a', 9, .26, .6, .1); ringAt(new V3(p.x, p.y - .8, p.z), '#ff2a2a', 4.2, .4); sfx('boom', p, .7); sfx('counter', p, .8);
  if (f.isPlayer) { G.slowT = Math.max(G.slowT, .35); G.fovKick = Math.max(G.fovKick, 9); }
}

function rockTrail(f, sideSpread = 0.7) {
  const gy = groundAt(f.pos.x, f.pos.z);
  if (f.pos.y - gy > 1.2) return;
  for (const sg of [-1, 1]) {
    const a = f.yaw + Math.PI * 0.5 * sg;
    const rx = f.pos.x + Math.sin(a) * sideSpread + rand(-0.25, 0.25);
    const rz = f.pos.z + Math.cos(a) * sideSpread + rand(-0.25, 0.25);
    emit(rx, gy + 0.14, rz, rand(-1.8, 1.8), rand(2.2, 4.6), rand(-1.8, 1.8), '#b9b0a0', rand(0.18, 0.30), rand(0.32, 0.55), 0.75);
  }
}

// Busca la pared de edificio más cercana al punto (x, z) dentro de maxDist
function findNearestWall(x, z, maxDist = 3.6) {
  if (!CITY_PLAN) return null;
  let best = null, bestD = maxDist;
  for (const b of CITY_PLAN) {
    if (!b || !b.w || !b.d || b.h < 3.5) continue;
    const hw = b.w * 0.5, hd = b.d * 0.5;
    const cx = clamp(x, b.x - hw, b.x + hw);
    const cz = clamp(z, b.z - hd, b.z + hd);
    const dx = x - cx, dz = z - cz;
    const d = Math.hypot(dx, dz);
    if (d < 0.05 || d > bestD) continue;
    // Normal apuntando HACIA AFUERA del edificio (hacia el peleador)
    const nx = dx / d, nz = dz / d;
    bestD = d;
    best = { x: cx, z: cz, nx, nz, b, d };
  }
  return best;
}

// Busca si hay un objetivo elegible para Wall Combo frente al peleador
function findWallComboTarget(f) {
  if (!f || f.remote || (f.wallCd || 0) > 0 || f.abyss) return null;
  let target = null, bestD = 5.4;
  const F = fwd(f.isPlayer && G.shiftLock ? cam.yaw : f.yaw);
  for (const g of enemiesOf(f)) {
    if (!g.alive || g.isBoss || g.grabbed || g.cineLock || Math.abs(g.pos.y - f.pos.y) > 2.2) continue;
    const recentHit = f.lastM1Target === g && (G.time - (f.lastM1Time || -99)) < 2.8;
    if (g.ragdoll <= 0 && !recentHit) continue;
    const dx = g.pos.x - f.pos.x, dz = g.pos.z - f.pos.z, d = Math.hypot(dx, dz);
    if (d > bestD) continue;
    if (d > 1.2 && (dx * F.x + dz * F.z) / d < 0.15) continue;
    const wall = findNearestWall(g.pos.x, g.pos.z, 3.6);
    if (!wall) continue;
    bestD = d;
    target = { g, wall };
  }
  return target;
}

// WALL COMBO estilo TSB (btbn/016_Combat.lua + WallCombos.lua):
// Si haces Front Dash teniendo un rival en ragdoll o recién golpeado cerca de una pared, lo estampas contra el edificio!
function tryWallCombo(f, netData) {
  if (!netData && (f.remote || (f.wallCd || 0) > 0 || f.action || f.abyss)) return false;
  let g, wall;
  if (netData) {
    g = fighterByNetId && fighterByNetId(netData.v);
    if (!g || !g.alive || g === f || !Number.isFinite(netData.wx) || !Number.isFinite(netData.wz) || !Number.isFinite(netData.nx) || !Number.isFinite(netData.nz)) return false;
    wall = { x: netData.wx, z: netData.wz, nx: netData.nx, nz: netData.nz };
  } else {
    const target = findWallComboTarget(f);
    if (!target) return false;
    g = target.g; wall = target.wall;
  }
  f.wallCd = WALL_COMBO_CD;
  f.dashT = 0; f.dashRecT = 0;
  if (g.action) endAction(g);

  // Colocar al enemigo pegado a la pared mirando hacia afuera, y al atacante frente a él
  const gy = groundAt(wall.x + wall.nx * 0.65, wall.z + wall.nz * 0.65);
  const gPos = new V3(wall.x + wall.nx * 0.65, gy, wall.z + wall.nz * 0.65);
  const isJaviSpear = f.ch && f.ch.id === 'javi' && !(ownsMissingSpear && ownsMissingSpear(f));
  const isRedbird = f.ch && f.ch.id === 'redbird';
  const durWall = isJaviSpear ? 1.72 : isRedbird ? 1.80 : 1.92;
  const distWall = isJaviSpear ? 2.45 : isRedbird ? 2.05 : 2.15;
  const fPos = new V3(wall.x + wall.nx * distWall, gy, wall.z + wall.nz * distWall);
  const fYaw = Math.atan2(-wall.nx, -wall.nz);
  const gYaw = Math.atan2(wall.nx, wall.nz);

  if ((f.isPlayer || f.roomBot) && G.mp && !netData && netAct && netFighterId && r2) {
    netAct({ k: 'w', v: netFighterId(g), wx: r2(wall.x), wz: r2(wall.z), nx: r2(wall.nx), nz: r2(wall.nz) }, f);
  }

  g.pos.copy(gPos); g.vel.set(0, 0, 0); g.yaw = gYaw;
  f.pos.copy(fPos); f.vel.set(0, 0, 0); f.yaw = fYaw;
  f.iframes = Math.max(f.iframes, durWall + 0.25);
  g.iframes = Math.max(g.iframes, durWall + 0.15);
  if (grabVictimStart) grabVictimStart(f, g, 'wall_combo_victima', durWall + 0.35);
  else { g.ragdoll = 0; g.stun = durWall + 0.2; g.grabbed = true; g.blocking = false; g.cineLock = f; }

  popText(chestOf(g), isJaviSpear ? '¡WALL COMBO · LANZA!' : isRedbird ? '¡WALL COMBO · VISOR!' : '¡WALL COMBO!', isJaviSpear ? '#5ff0ff' : isRedbird ? '#ff3a5e' : '#ffd54f', 26);
  sfx('heavy', gPos, 1.0);
  ringAt(gPos.clone().add(new V3(0, 1.2, 0)), f.ch.color, 2.6, 0.32);

  const wallHit = (dmg, shake, pose, isFinal = false, snd = 'hit', spearFx = false, visorBlast = false) => {
    if (!g.alive) return;
    const hitP = chestOf(g);
    const outDir = new V3(-wall.nx, 0, -wall.nz);
    const launchDir = new V3(wall.nx, 0, wall.nz);
    g.iframes = 0;
    if (isFinal) {
      const wasAlive = g.alive;
      if (grabVictimRelease) grabVictimRelease(f, g);
      else { g.grabbed = false; g.cineLock = null; g.stun = 0; }
      if (spearFx && stabFx) stabFx(f, '#ffffff');
      if (visorBlast) {
        const eyeP = new V3(fPos.x, gy + 1.56, fPos.z).addScaledVector(outDir, 0.22);
        const wallImp = new V3(wall.x, gy + 1.38, wall.z);
        laserLeg(eyeP, wallImp, '#ff1744', 0.46, 0.36);
        laserLeg(eyeP, wallImp, '#ffffff', 0.16, 0.28);
        sphereFlash(wallImp, '#ff1744', 2.4, 0.34);
        if (crackDecal) crackDecal(new V3(wall.x, gy + 0.03, wall.z), 3.8);
      }
      if (!f.remote) {
        applyHit(f, g, { dmg, kb: 23, up: 8.5, ragdoll: 1.8, dir: launchDir, color: f.ch.color, hitstop: 0.11, shake: 0.55, noCounter: true, guardBreak: true, sound: isJaviSpear ? 'm1_4' : visorBlast ? 'explosion' : 'heavy' });
      }
      impactFrame(isJaviSpear ? '#3fa9ff' : visorBlast ? '#ff1744' : '#ffd54f', 0.13);
      worldDamage(new V3(wall.x, gy + 1.4, wall.z), visorBlast ? 4.2 : 3.6, 1.5, 12, 1.15);
      if ((isJaviSpear || visorBlast) && animeSlam && animeHitFlare) {
        const fxCol = visorBlast ? '#ff1744' : '#3fa9ff';
        const coreCol = visorBlast ? '#ff8da1' : '#5ff0ff';
        animeSlam(gPos, fxCol, { r: 3.8, shards: 8, needles: 16, fins: 10 });
        animeHitFlare(hitP, launchDir, coreCol, { heavy: true, size: 3.1, cross: true });
      } else {
        burst(hitP, 28, '#ffd54f', 11, 0.22, 0.55, 0.25);
        ringAt(hitP, f.ch.color, 4.4, 0.38);
      }
      if (f.isPlayer) G.fovKick = Math.max(G.fovKick, 8.5);
      if (wasAlive && !g.alive && (isJaviSpear || visorBlast)) {
        const exCol = visorBlast ? '#ff1744' : '#3fa9ff';
        if (lightColumn) lightColumn(gPos, exCol);
        if (animePierce) animePierce(fPos.clone().add(new V3(0, 1.2, 0)), outDir, visorBlast ? '#ff8da1' : '#5ff0ff', { len: 5.5, r: 1.35, dur: .36, needles: 16 });
        popText(hitP.clone().add(new V3(0, .6, 0)), visorBlast ? '¡DESINTEGRACIÓN EN MURO!' : '¡EJECUCIÓN EN MURO!', visorBlast ? '#ff6b8b' : '#5ff0ff', 28);
        if (f.isPlayer) G.slowT = Math.max(G.slowT, 0.24);
      }
    } else {
      if (!f.remote) {
        if (g.remote) {
          applyHit(f, g, { dmg: Math.min(dmg, Math.max(0.5, g.hp - 1)), kb: 0, up: 0, ragdoll: 0, color: f.ch.color, hitstop: 0.038, shake, noCounter: true, guardBreak: true, sound: snd });
        } else {
          g.hp = Math.max(1, g.hp - dmg);
        }
      }
      g.hurtT = 0.24; g.flashT = 0.12; g.iframes = 0.35;
      if (spearFx && stabFx) stabFx(f, f.ch.color);
      if ((isJaviSpear || isRedbird) && animeHitFlare) {
        animeHitFlare(hitP, outDir, f.ch.color, { size: 1.75, cross: false });
      } else {
        burst(hitP, 12, f.ch.color, 7, 0.16, 0.35, 0.1);
        sparkLines(hitP, '#ffffff', 7, 2.0);
        impactStar(hitP, '#ffd54f', 1.5, 0.18);
      }
      sfx(snd, gPos, 0.9);
      if (f.isPlayer) { G.shake = Math.max(G.shake, shake); G.hitstop = Math.max(G.hitstop, 0.038); }
      worldDamage(new V3(wall.x, gy + 1.4, wall.z), 2.1, 0.6, 4, 0.5);
    }
  };

  const syncPair = (a, t, dt) => {
    f.pos.copy(fPos); f.vel.set(0, 0, 0); f.yaw = fYaw;
    if (g.alive && (g.grabbed || g.sceneLock === f)) {
      g.pos.copy(gPos); g.vel.set(0, 0, 0); g.yaw = gYaw;
      if (g.choreTrack && g.anim && dt > 0 && a.t < durWall - 0.04) {
        g.anim.bbR6 = true;
        g.anim.play(g.choreTrack, Math.min(durWall, a.t), dt, true);
        g.choreTime = Math.min(durWall, a.t);
        g.choreFrame = G.time;
      }
    }
  };

  const releaseAll = () => {
    if (grabVictimRelease) grabVictimRelease(f, g);
    else if (g.cineLock === f) { g.grabbed = false; g.cineLock = null; }
    f.iframes = Math.min(f.iframes, 0.2);
  };

  if (isJaviSpear) {
    startAction(f, {
      name: 'wallCombo', bbClip: 'wall_combo', dur: durWall, noControl: true, armor: true, speedMul: 0, lockYaw: true,
      anim: [[0, 'jCoil', 1200], [.14, 'jSmear', 1800], [.25, 'jRecoil', 1100], [.38, 'jDrive', 1700], [.52, 'jUncoil', 1400], [.66, 'jSweepSmear', 1800], [.82, 'twirlPose', 1000], [1.04, 'jCoil', 1300], [1.28, 'jSmear', 1900], [1.46, 'javiHero', 850]],
      tick: syncPair,
      steps: [
        { at: 0.15, fn: () => wallHit(2.8, 0.18, 'hurtA', false, 'm1_1', true) },
        { at: 0.39, fn: () => wallHit(2.8, 0.21, 'hurtB', false, 'm1_2', true) },
        { at: 0.67, fn: () => { if (animeSlash) animeSlash(f, f.ch.color, { tilt: .2, r: 2.35, w: .58, len: 2.65, dur: .18, dir: 1 }); wallHit(3.0, 0.24, 'hurtA', false, 'm1_3', true); } },
        { at: 0.84, fn: () => { if (startTwirl) startTwirl(f, 2, .38); if (animeSlash) animeSlash(f, '#5ff0ff', { tilt: -1.1, r: 1.75, w: .4, len: 2.8, dur: .24, dir: -1 }); sfx('swing', fPos, .8); } },
        { at: 1.29, fn: () => wallHit(7.0, 0.58, 'hurtB', true, 'm1_4', true) },
      ],
      onEnd: releaseAll
    });
    return true;
  }

  if (isRedbird) {
    startAction(f, {
      name: 'wallCombo', bbClip: 'wall_combo', dur: durWall, noControl: true, armor: true, speedMul: 0, lockYaw: true,
      anim: [[0, 'idle', 900], [.18, 'punch', 1400], [.42, 'upper', 1400], [.68, 'kick', 1400], [1.02, 'idle', 800], [1.32, 'beam', 1800]],
      tick: syncPair,
      steps: [
        { at: 0.18, fn: () => wallHit(3.0, 0.20, 'hurtA', false, 'm1_1') },
        { at: 0.42, fn: () => wallHit(3.0, 0.24, 'hurtB', false, 'm1_2') },
        { at: 0.68, fn: () => wallHit(3.5, 0.28, 'hurtA', false, 'm1_3') },
        { at: 0.96, fn: () => {
          const outDir = new V3(-wall.nx, 0, -wall.nz);
          const eyeP = new V3(fPos.x, gy + 1.56, fPos.z).addScaledVector(outDir, 0.20);
          sphereFlash(eyeP, '#ff1744', 0.95, 0.34);
          ringAt(eyeP, '#ff6b8b', 1.4, 0.30, 'face', fYaw);
          sfx('laser', fPos, 0.65);
        } },
        { at: 1.32, fn: () => wallHit(7.5, 0.64, 'hurtB', true, 'explosion', false, true) },
      ],
      onEnd: releaseAll
    });
    return true;
  }

  startAction(f, {
    name: 'wallCombo', dur: durWall, noControl: true, armor: true, speedMul: 0, lockYaw: true,
    anim: [[0, 'slashW', 900], [.18, 'slash', 1200], [.44, 'kick', 1200], [.70, 'slash', 1200], [.96, 'upper', 1200], [1.32, 'kick_w', 900], [1.62, 'kick', 1400]],
    tick: syncPair,
    steps: [
      { at: 0.18, fn: () => wallHit(2.5, 0.18, 'hurtA') },
      { at: 0.44, fn: () => wallHit(2.5, 0.20, 'hurtB') },
      { at: 0.70, fn: () => wallHit(2.5, 0.22, 'hurtA') },
      { at: 0.96, fn: () => wallHit(2.5, 0.24, 'hurtB') },
      { at: 1.32, fn: () => wallHit(3.0, 0.28, 'hurtA') },
      { at: 1.65, fn: () => wallHit(5.0, 0.55, 'hurtB', true) },
    ],
    onEnd: releaseAll
  });
  return true;
}

// GOLPE FINAL DEL FRONT DASH estilo Battlegrounds (TSB / JJS):
// El dash hacia adelante NO hace daño al chocar a mitad del recorrido; recién al terminar el dash suelta el golpe final!
function dashFrontFinisher(f) {
  if (f.remote || !f.alive || f.stun > 0 || f.ragdoll > 0 || f.frozen > 0 || f.grabbed || f.action || f.mount) return;
  if (f.isPlayer && (G.shiftLock || (G.lockTarget && G.lockTarget.alive))) {
    f.yaw = angLerp(f.yaw, aimYawFor(f), 0.78);
  }
  const unarmed = !!(ownsMissingSpear && ownsMissingSpear(f)) || !!(f.spear && !f.spearOut && !(f.ch && f.ch.chara && f.awak > 0));
  const dSet = !unarmed && f.ch ? bbSet(f.ch.id) : null;
  const m1Pre = unarmed ? '' : (f.m1Pre || (f.awak > 0 && f.ch && f.ch.chara && dSet && dSet.chara_combo_1 ? 'chara_' : ''));
  const clipName = dSet && dSet[m1Pre + 'combo_1'] ? (m1Pre + 'combo_1') : undefined;
  const isJaviSpear = !!(f.ch && f.ch.id === 'javi' && !unarmed);
  const F0 = fwd(f.yaw);
  f.vel.x = F0.x * 5.8;
  f.vel.z = F0.z * 5.8;
  f.m1cd = Math.max(f.m1cd || 0, 0.24);
  sfx(isJaviSpear ? 'an_swing' : 'swing', f.pos, isJaviSpear ? 0.85 : 0.72);

  startAction(f, {
    name: 'dashStrike',
    unarmed,
    bbClip: clipName,
    dur: 0.24,
    aim: true,
    speedMul: 0.22,
    anim: [[0, 'jabR_w', 950], [0.045, 'jabR', 1350]],
    steps: [{
      at: 0.045,
      fn: () => {
        if (!f.alive) return;
        const F = fwd(f.yaw);
        const col = (f.ch && f.ch.id === 'jesuluto') ? '#00b4ff' : (f.ch ? f.ch.color : '#7df9ff');
        if (isJaviSpear && stabFx) stabFx(f, col, { r: 0.68, len: 3.0, dur: 0.20, needles: 8 });
        else if (animeSlash && f.ch && (f.ch.id === 'jesuluto' || f.ch.id === 'redbird' || f.ch.id === 'sekza')) animeSlash(f, col, { tilt: 0.22, dir: 1, r: 1.85, len: 2.5, dur: 0.17 });
        else if (arcSlash) arcSlash(f, col, { tilt: 0.22, dir: 1 });

        let best = null, bestScore = 1e9;
        for (const g of enemiesOf(f)) {
          if (!g.alive || g.iframes > 0 || Math.abs(g.pos.y - f.pos.y) > 2.6) continue;
          const isAirRag = g.ragdoll > 0 && !g.onGround && g.pos.y > groundAt(g.pos.x, g.pos.z) + 0.4;
          if (g.ragdoll > 0 && !isAirRag) continue;
          const dx = g.pos.x - f.pos.x, dz = g.pos.z - f.pos.z, d = Math.hypot(dx, dz);
          const dot = d > 1e-3 ? (dx * F.x + dz * F.z) / d : 1;
          if (d > 2.45 || (d > 0.75 && dot < 0.12)) continue;
          const sc = d - dot * 0.45;
          if (sc < bestScore) { bestScore = sc; best = { g, isAirRag }; }
        }

        if (!best) {
          f.dashRecT = 0.18;
          f.cantBlockT = Math.max(f.cantBlockT || 0, 0.65);
          f.vel.x *= 0.4; f.vel.z *= 0.4;
          rockTrail(f, 0.9);
          return;
        }

        const { g, isAirRag } = best;
        const startDist = f.dashStartPos ? Math.hypot(g.pos.x - f.dashStartPos.x, g.pos.z - f.dashStartPos.z) : 5;
        const isClose = startDist <= 8.5;
        const shove = f.comboIdx >= 3 && G.time - (f.lastAtkT || -9) < 1.6;

        const hitOpt = shove
          ? { dmg: 5, ragdoll: .9, kb: 12.5, up: 3, dir: F, color: f.ch.color, hitstop: .065, shake: .28 }
          : isClose
            ? { dmg: 4.5, stun: .62, kb: 5.5, up: 0, dir: F, color: f.ch.color, hitstop: .04, shake: .22 }
            : { dmg: 4.0, stun: .62, kb: 2.0, up: 0, dir: F, color: f.ch.color, hitstop: .035, shake: .18 };

        const r = applyHit(f, g, hitOpt);
        if (r === true) {
          f.lastM1Target = g; f.lastM1Time = G.time;
          if (isAirRag) g.ragdoll = 0;
          f.dashRecT = 0;
          f.m1cd = Math.min(f.m1cd, 0.09);
          later(0.055, () => { if (f.action && f.action.name === 'dashStrike') f.action.soft = true; });
          const p = chestOf(g);
          ringAt(p, f.ch.color, isClose ? 3.0 : 2.1, 0.28);
          sparkLines(p, '#ffffff', 8, 2.2);
          rockTrail(g, 1.1);
          popText(p, shove ? 'SHOVE' : 'FRONT DASH', f.ch.color, 18);
        } else if (r === 'blocked') {
          f.dashRecT = 0.26;
          f.cantBlockT = Math.max(f.cantBlockT || 0, 0.95);
          f.vel.x = -F.x * 4.2; f.vel.z = -F.z * 4.2;
        }
      }
    }]
  });
}

function findSideTarget(f) {
  if (f.isPlayer && G.lockTarget && G.lockTarget.alive && !G.lockTarget.isBoss && dist2d(f, G.lockTarget) <= 7.2) return G.lockTarget;
  let best = null, bestScore = 1e9;
  const F = fwd(f.isPlayer ? cam.yaw : f.yaw);
  for (const g of enemiesOf(f)) {
    if (!g.alive || g.isBoss || Math.abs(g.pos.y - f.pos.y) > 2.5) continue;
    const dx = g.pos.x - f.pos.x, dz = g.pos.z - f.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.6 || d > 6.8) continue;
    const dot = (dx * F.x + dz * F.z) / d;
    if (dot < -0.25) continue;
    const sc = d * (1.5 - dot * 0.5);
    if (sc < bestScore) { bestScore = sc; best = g; }
  }
  return best;
}

function dashEnd(f) {
  const wasFront = f.dashKind === 'front';
  const canceled = !!f.dashCanceled;
  f.dashCanceled = false;
  f.dashHit = false;
  const C = f.dashCarry; f.dashCarry = null;
  if (C && C.g.alive && !C.g.remote && C.g.ragdoll <= 0) { C.g.vel.x *= .4; C.g.vel.z *= .4; }
  // En Battlegrounds: el Front Dash lanza su golpe recién AL FINAL del recorrido; Side Dash frena sin end-lag!
  if (wasFront && !canceled) {
    f.dashTurnVel = 0;
    dashFrontFinisher(f);
  } else if (f.dashKind === 'side' || f.dashKind === 'back') {
    f.dashRecT = 0;   // ¡Side-Dash M1 instantáneo y transición fluida al caminar/correr!
    if (f.dashKind === 'side') f.sideDashEndT = G.time;
    f.backDashStep2 = false;
    f.dashTurnVel = 0;
  }
}

function dashKindOf(f, dx, dz) {
  if (!dx && !dz) return 'front';
  let ref = f.yaw;
  if (f.isPlayer) ref = cam.yaw;
  else if (f.ai && f.ai.target && f.ai.target.alive) ref = yawTo(f, f.ai.target);
  f._dashRef = ref;
  const rel = Math.abs(wrapA(Math.atan2(dx, dz) - ref));
  return rel < .79 ? 'front' : rel > 2.36 ? 'back' : 'side';
}

function tryRagdollCancel(f, c) {
  const dx = c.mx, dz = c.mz, kind = dashKindOf(f, dx, dz);
  const say = (t, col) => { if (f.isPlayer && (f.rcMsgT || 0) < G.time) { f.rcMsgT = G.time + .9; popText(chestOf(f), t, col, 16); } };
  if (kind === 'front') { say('Dash de lado o atrás para cancelar', '#ffb020'); return false; }
  if ((f.rcBlockT || 0) > G.time) { say('NO SE PUEDE CANCELAR', '#ff5a5a'); return false; }
  if ((f.rcCd || 0) > 0) { say('EVASIVE en ' + Math.ceil(f.rcCd) + ' s', '#ffb020'); return false; }
  if (!f.onGround) return false;
  f.ragdoll = 0; f.stun = 0; f.hurtT = 0; f.getupT = 0; f.landT = 0; f.rcCd = RC_CD; f.iframes = Math.max(f.iframes, .42);
  f.vel.x = dx * 27; f.vel.z = dz * 27; f.vel.y = 0; f.dashT = .22; f.sideDashCd = SIDE_DASH_CD; f.dashAnimT = f.dashAnimDur = .32; f.dashKind = kind; f.dashDir = kind === 'back' ? 'back' : 'front'; f.yaw = f._dashRef != null ? f._dashRef : f.yaw;
  const p = new V3(f.pos.x, f.pos.y + .1, f.pos.z); ringAt(p, '#7df9ff', 2.6, .4); burst(chestOf(f), 18, '#7df9ff', 8, .16, .4, .1); sfx('dash', f.pos);
  popText(chestOf(f), 'EVASIVE', '#7df9ff', 21); if (f.isPlayer) G.fovKick = Math.max(G.fovKick, 6);
  return true;
}

function dashCancel(f, sv) {
  f.dashCanceled = true;
  dashEnd(f);
  const k = f.dashKind || 'front', m = k === 'back' ? (f.onGround ? .6 : .9) : k === 'side' ? 1.3 : .5;
  f.dashT = 0; f.dashAnimT = 0; f.dashRecT = 0; f.vel.x = sv.x * m; f.vel.z = sv.z * m;
  ghost(f, '#7df9ff', .5, .3); ringAt(new V3(f.pos.x, f.pos.y + .1, f.pos.z), '#7df9ff', 1.6, .3);
  if (f.isPlayer) popText(chestOf(f), k === 'back' ? 'BACKDASH CANCEL' : k === 'side' ? 'MICRO DASH' : 'DASH CANCEL', '#7df9ff', 15);
}

// Mini-HUD flotante de Battleground (cooldowns de Front Dash, Side Dash, Evasive, Wall Combo y Guardia)
let _bgHud = null;
function ensureBgHud() {
  if (_bgHud) return _bgHud;
  const hud = $('hud'); if (!hud) return null;
  let wrap = document.getElementById('bg-cd-hud');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.id = 'bg-cd-hud';
    wrap.style.cssText = 'position:fixed;right:14px;bottom:14px;display:flex;flex-direction:column;align-items:flex-end;gap:4px;z-index:22;pointer-events:none;font-family:var(--body,system-ui),sans-serif;';
    const mk = (id, key, lbl, col) => `<div data-k="${id}" style="position:relative;min-width:48px;padding:3px 6px 5px;background:rgba(12,15,20,.56);backdrop-filter:blur(4px);border:1px solid rgba(255,255,255,.12);border-radius:4px;overflow:hidden;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.3);transition:transform .12s ease,border-color .12s ease,box-shadow .12s ease"><div class="bgf" style="position:absolute;left:0;bottom:0;height:2px;width:100%;background:${col};transition:width .08s linear"></div><div class="bgk" style="font-size:7.5px;letter-spacing:.08em;color:#9fb0c8;font-weight:700">${key}</div><div class="bgt" style="font-size:9.5px;font-weight:700;color:#eef3fa">${lbl}</div></div>`;
    wrap.innerHTML = `<div style="display:flex;gap:4px"><div data-k="lock" style="display:none;padding:2px 7px;background:rgba(12,15,20,.62);border:1px solid rgba(255,255,255,.16);border-radius:4px;font-size:9px;font-weight:700;letter-spacing:.08em;color:#d6e4f7">LOCK-ON</div><div data-k="combat" style="display:none;padding:2px 7px;background:rgba(34,14,18,.68);border:1px solid rgba(229,56,72,.45);border-radius:4px;font-size:9px;font-weight:700;letter-spacing:.08em;color:#f497a0">EN COMBATE</div></div><div style="display:flex;gap:4px">${mk('guard', 'F GUARD', '100%', '#8ab4d8')}${mk('front', 'Q FRONT', 'FRONT', '#7ea3c4')}${mk('side', 'A/D+Q', 'SIDE', '#7eb092')}${mk('rc', 'EVASIVE', 'LISTO', '#c9a66b')}${mk('wall', 'WALL', 'WALL', '#b5849c')}</div>`;
    hud.appendChild(wrap);
  }
  _bgHud = {
    lock: wrap.querySelector('[data-k="lock"]'),
    combat: wrap.querySelector('[data-k="combat"]'),
    guard: wrap.querySelector('[data-k="guard"]'),
    front: wrap.querySelector('[data-k="front"]'),
    side: wrap.querySelector('[data-k="side"]'),
    rc: wrap.querySelector('[data-k="rc"]'),
    wall: wrap.querySelector('[data-k="wall"]')
  };
  return _bgHud;
}

function updateBgHud(f) {
  if (!f || !f.isPlayer || G.state !== 'play') return;
  const H = ensureBgHud(); if (!H) return;
  const setCard = (el, cd, max, readyTxt) => {
    if (!el) return;
    const rem = Math.max(0, cd || 0);
    const pct = rem <= 0 ? 100 : Math.max(0, (1 - rem / max) * 100);
    el.querySelector('.bgf').style.width = pct.toFixed(0) + '%';
    el.querySelector('.bgt').textContent = rem <= 0.05 ? readyTxt : rem.toFixed(1) + 's';
    el.style.opacity = rem <= 0.05 ? '1' : '0.62';
  };
  if (H.lock) {
    const lt = G.lockTarget && G.lockTarget.alive ? G.lockTarget : null;
    H.lock.style.display = lt ? '' : 'none';
    if (lt) H.lock.textContent = 'LOCK-ON · ' + lt.name.toUpperCase();
  }
  if (H.combat) {
    const ct = f.combatT || 0;
    H.combat.style.display = ct > 0.1 ? '' : 'none';
    if (ct > 0.1) H.combat.textContent = 'EN COMBATE · ' + Math.ceil(ct) + 's';
  }
  if (H.guard) {
    const cantB = (f.cantBlockT || 0) > 0.05 && !f.blocking;
    const gCol = cantB ? '#e55865' : f.blocking ? '#7df9ff' : '#8ab4d8';
    H.guard.querySelector('.bgf').style.width = cantB ? '0%' : '100%';
    H.guard.querySelector('.bgf').style.background = gCol;
    H.guard.querySelector('.bgk').style.color = cantB ? '#f497a0' : '#9fb0c8';
    H.guard.querySelector('.bgt').textContent = cantB ? 'ABIERTO' : f.blocking ? 'ACTIVO' : 'LISTO';
    H.guard.style.borderColor = f.blocking || cantB ? gCol : 'rgba(255,255,255,.14)';
    H.guard.style.boxShadow = f.blocking ? `0 0 8px ${gCol}66` : cantB ? '0 0 8px rgba(229,88,101,.45)' : '0 2px 8px rgba(0,0,0,.42)';
    H.guard.style.opacity = (f.blocking || cantB) ? '1' : '0.62';
  }
  setCard(H.front, f.dashCd, FRONT_DASH_CD, 'FRONT');
  setCard(H.side, f.sideDashCd, SIDE_DASH_CD, 'SIDE');
  setCard(H.rc, f.rcCd, RC_CD, 'LISTO');
  setCard(H.wall, f.wallCd, WALL_COMBO_CD, 'WALL');
  if (H.wall) {
    const wallReady = f.alive && !f.action && (f.wallCd || 0) <= 0 && !!findWallComboTarget(f);
    if (wallReady) {
      H.wall.querySelector('.bgt').textContent = '¡Q WALL!';
      H.wall.style.borderColor = '#e5b95c';
      H.wall.style.boxShadow = '0 0 10px rgba(229,185,92,.55)';
      H.wall.style.transform = 'scale(1.06)';
      H.wall.style.opacity = '1';
    } else {
      H.wall.style.borderColor = 'rgba(255,255,255,.14)';
      H.wall.style.boxShadow = '0 2px 8px rgba(0,0,0,.42)';
      H.wall.style.transform = 'scale(1)';
    }
  }
}

function applyCtl(f, c, dt) {
  f.ctlJump = !!c.jump; f.ctlDown = !!c.down;
  if (f.isPlayer) updateBgHud(f);
  if (f.mount) { mountUpdate(f, c, dt); return; }
  if (f.sebRem) { sebRemoteCtl(f, c, dt); c = { mx: 0, mz: 0, jump: false, dash: false, m1: false, block: false, skill: -1, ult: false, up: false }; }
  const can = f.alive && f.stun <= 0 && f.ragdoll <= 0 && f.frozen <= 0 && !f.grabbed;
  if (f.action && f.action.name === 'flourish' && (c.mx || c.mz || c.jump || c.block || c.dash)) endAction(f);
  const a = f.action;
  { const wb = f.blocking; f.blocking = can && !a && (f.cantBlockT || 0) <= 0 && c.block; if (f.blocking && !wb) { f.blockT0 = G.time; javiSpeak(f, 'ev_block'); } else if (!f.blocking && wb) f.blockRelT = G.time; }
  const moving = !!(c.mx || c.mz);
  // Auto-Run estilo Roblox Battlegrounds (btbn/094_Client.lua): correr al avanzar o en diagonal (W / W+A / W+D); strafe o retroceso camina táctico
  let runMul = 1.0;
  if (can && moving && !f.blocking && !a && f.dashT <= 0 && !f.swim && G.autoRun !== false) {
    if (f.isPlayer && G.shiftLock) {
      const cf = fwd(cam.yaw);
      const mLen = Math.hypot(c.mx, c.mz) || 1;
      const fwdDot = (c.mx * cf.x + c.mz * cf.z) / mLen;
      const rightMag = Math.sqrt(Math.max(0, 1 - fwdDot * fwdDot));
      runMul = (rightMag < 0.85 && fwdDot >= 0.25) ? 1.14 : 0.78;
    } else {
      runMul = 1.12;
    }
  }
  f.sprinting = runMul > 1.05;
  let sp = 8.2 * runMul * f.ch.spd * (f.awak > 0 ? 1.12 : 1) * (f.fireT > 0 ? 1.18 : 1) * (f.pisco > 0 ? 1.25 : 1) * (f.turbo > 0 ? 1.3 : 1) * (f.buf > 0 ? .3 : 1) * (f.isPlayer ? G.rules.spd : 1);
  if (f.blocking) sp *= .32; if (a) sp *= (a.speedMul != null ? a.speedMul : .35); if (f.swim) sp *= .55; else if (f.wade) sp *= .8; if (!can) sp = 0;
  if (can && f.dashT <= 0 && !(a && a.noControl)) {
    const k = Math.min(1, (f.onGround ? 14 : 5.2) * dt);
    f.vel.x += (c.mx * sp - f.vel.x) * k; f.vel.z += (c.mz * sp - f.vel.z) * k;
  }

  // FRONT DASH CURVO CON INTERPOLACIÓN NATURAL (aceleración progresiva, giro fluido con cámara/teclas y frenado suave)
  if (can && f.dashT > 0 && f.dashKind === 'front') {
    const dur = f.dashDur || 0.48;
    const prog = clamp(1 - f.dashT / dur, 0, 1);
    const liveRef = f.isPlayer ? cam.yaw : (f.ai && f.ai.target && f.ai.target.alive ? yawTo(f, f.ai.target) : f.yaw);
    const camDelta = wrapA(liveRef - (f.dashPrevRef != null ? f.dashPrevRef : liveRef));
    f.dashPrevRef = liveRef;
    let wantYaw = f.isPlayer ? (G.shiftLock ? cam.yaw : wrapA((f.dashTargetYaw != null ? f.dashTargetYaw : f.yaw) + camDelta)) : liveRef;
    if (f.isPlayer && moving) {
      const inOff = clamp(wrapA(Math.atan2(c.mx, c.mz) - wantYaw), -0.65, 0.65);
      wantYaw = wrapA(wantYaw + inOff * (G.shiftLock ? 0.38 : 0.75));
    }
    f.dashTargetYaw = wantYaw;
    const maxStep = 10.5 * dt;
    const stepYaw = clamp(wrapA(wantYaw - f.yaw) * (1 - Math.exp(-16 * dt)), -maxStep, maxStep);
    f.yaw = wrapA(f.yaw + stepYaw);
    f.dashMoveYaw = f.yaw;
    f.dashTurnVel = stepYaw / Math.max(dt, 1e-3);
    const F = fwd(f.yaw);
    // Curva de velocidad orgánica: arranque elástico (0..14%) -> pico veloz -> planeo suave
    const rampIn = prog < 0.14 ? (1 - Math.pow(1 - prog / 0.14, 3)) : 1;
    const baseStart = Math.max(10.5, f.dashStartAlong || 0);
    const glide = 12.6 + 15.6 * Math.pow(1 - clamp((prog - 0.10) / 0.90, 0, 1), 1.32);
    // Si avanzas directo al pecho de un rival durante el dash, amortigua frente a él sin empujarlo ni traspasarlo
    // (si giras la cámara/teclas para rodearlo, dot baja y pasas por su costado sin freno hasta el golpe final)
    let frontBrake = 1;
    for (const g of enemiesOf(f)) {
      if (!g.alive || Math.abs(g.pos.y - f.pos.y) > 2.4) continue;
      const dx = g.pos.x - f.pos.x, dz = g.pos.z - f.pos.z, d = Math.hypot(dx, dz);
      if (d > 0.05 && d < 1.55) {
        const dot = (dx * F.x + dz * F.z) / d;
        if (dot > 0.58) frontBrake = Math.min(frontBrake, clamp((d - 1.06) / 0.44, 0.04, 1));
      }
    }
    const curSpd = (baseStart + (glide - baseStart) * rampIn) * frontBrake;
    const carry = prog < 0.18 ? Math.pow(1 - prog / 0.18, 2) * 0.45 : 0;
    f.vel.x = F.x * curSpd + (f.dashPerpVx || 0) * carry;
    f.vel.z = F.z * curSpd + (f.dashPerpVz || 0) * carry;
    f.dashTrailT = (f.dashTrailT || 0) - dt;
    if (f.dashTrailT <= 0) {
      f.dashTrailT = 0.05;
      rockTrail(f, 0.72);
      animeDashSmoke(f);
    }
  }

  // SIDE DASH CURVO ESTILO BATTLEGROUNDS (permite semicírculo fluido a la espalda del rival con cámara y/o WASD + interpolación natural)
  if (can && f.dashT > 0 && f.dashKind === 'side') {
    const dur = f.dashDur || 0.34;
    const prog = clamp(1 - f.dashT / dur, 0, 1);
    const liveRef = f.isPlayer ? cam.yaw : (f.ai && f.ai.target && f.ai.target.alive ? yawTo(f, f.ai.target) : f.yaw);
    const camDelta = wrapA(liveRef - (f.dashPrevRef != null ? f.dashPrevRef : liveRef));
    f.dashPrevRef = liveRef;
    f.dashTargetYaw = wrapA((f.dashTargetYaw != null ? f.dashTargetYaw : f.dashMoveYaw || f.yaw) + camDelta * 1.18);

    // 1) Dirección viva con teclas / joystick (ej. rodar D -> W+D -> W -> W+A para trazar el semicírculo incluso sin girar 180° la cámara)
    let inSteer = 0;
    if (moving && prog > 0.04) {
      const inYaw = Math.atan2(c.mx, c.mz);
      const inDiff = wrapA(inYaw - f.dashTargetYaw);
      if (Math.abs(inDiff) < 2.65) {
        inSteer = inDiff;
        f.dashTargetYaw = wrapA(f.dashTargetYaw + inDiff * Math.min(1, 18.0 * dt));
      }
    }

    // 2) Espiral de arco semicircular hacia la espalda del rival cercano cuando giras hacia él (nunca fuerza órbita si esquivas recto sin girar)
    const st = f.sideTarget;
    if (st && st.alive && !st.otherMap) {
      const rx = f.pos.x - st.pos.x, rz = f.pos.z - st.pos.z, dist = Math.hypot(rx, rz);
      if (dist > 0.55 && dist < 6.2) {
        const orbSign = f.sideOrbitSign || 1;
        const ux = rx / dist, uz = rz / dist;
        const tx = -uz * orbSign, tz = ux * orbSign;
        const radPull = clamp((dist - 1.38) * 0.95, -0.38, 1.18);
        const orbitYaw = Math.atan2(tx - ux * radPull, tz - uz * radPull);
        if ((-camDelta * orbSign > 0.0008) || (-inSteer * orbSign > 0.05)) f.sideWrapActive = true;
        const freeCamWrap = f.isPlayer && !G.shiftLock && !G.lockTarget && moving && (c.mx * (-ux) + c.mz * (-uz)) > 0.12;
        const wrapOn = !!f.sideWrapActive || !f.isPlayer || !!(f.isPlayer && G.lockTarget === st) || freeCamWrap;
        if (wrapOn) {
          const assistRate = (!f.isPlayer || G.lockTarget === st || freeCamWrap) ? 18.5 : 15.5;
          f.dashTargetYaw = angLerp(f.dashTargetYaw, orbitYaw, Math.min(1, assistRate * dt));
        }
      }
    }

    // 3) Filtro angular suave y ágil (C² sin quiebres octogonales de teclado, cierra semicírculo limpio de 180° en 0.34s)
    const curMoveYaw = f.dashMoveYaw != null ? f.dashMoveYaw : f.dashTargetYaw;
    const rawDiff = wrapA(f.dashTargetYaw - curMoveYaw);
    const maxTurn = 21.5 * dt;
    const smoothStep = clamp(rawDiff * (1 - Math.exp(-28 * dt)), -maxTurn, maxTurn);
    f.dashMoveYaw = wrapA(curMoveYaw + smoothStep);
    f.dashTurnVel = smoothStep / Math.max(dt, 1e-3);

    // 4) Perfil de velocidad orgánico: aceleración suave (ease-in) -> arco veloz -> desaceleración fluida (ease-out) sin corte brusco
    const peakSpd = 25.6;
    const endSpd = moving ? Math.max(sp * 0.94, 7.6) : 4.6;
    let spd;
    if (prog < 0.14) {
      const uIn = prog / 0.14;
      const eIn = 1 - Math.pow(1 - uIn, 3);
      const s0 = Math.max(9.0, f.dashStartAlong || 0);
      spd = s0 + (peakSpd - s0) * eIn;
    } else if (prog < 0.60) {
      const uMid = (prog - 0.14) / 0.46;
      spd = peakSpd - 2.2 * (uMid * uMid * (3 - 2 * uMid));
    } else {
      const uOut = (prog - 0.60) / 0.40;
      const eOut = uOut * uOut * (3 - 2 * uOut);
      spd = 23.4 + (endSpd - 23.4) * eOut;
    }
    const M = fwd(f.dashMoveYaw);
    const carry = prog < 0.18 ? Math.pow(1 - prog / 0.18, 2) * 0.52 : 0;
    f.vel.x = M.x * spd + (f.dashPerpVx || 0) * carry;
    f.vel.z = M.z * spd + (f.dashPerpVz || 0) * carry;

    // Mantener la mirada del personaje hacia la cámara / rival durante el arco para conectar el M1 por la espalda al instante
    if (f.hasDirDashClip) {
      const faceYaw = (f.isPlayer && G.lockTarget && G.lockTarget.alive) ? yawTo(f, G.lockTarget)
        : (f.isPlayer && !G.shiftLock && st && st.alive && dist2d(f, st) < 6.4) ? yawTo(f, st)
        : f.isPlayer ? cam.yaw
        : (st && st.alive ? yawTo(f, st) : f.yaw);
      f.yaw = angLerp(f.yaw, faceYaw, Math.min(1, 22 * dt));
    } else {
      f.yaw = angLerp(f.yaw, f.isPlayer && G.shiftLock ? cam.yaw : f.dashMoveYaw, Math.min(1, 20 * dt));
    }

    f.dashTrailT = (f.dashTrailT || 0) - dt;
    if (f.dashTrailT <= 0) { f.dashTrailT = 0.055; animeDashSmoke(f); }
  }

  // BACK DASH EN 2 IMPULSOS ESTILO BATTLEGROUNDS (misma distancia total en 2 saltos atrás: 1er brinco + 2do impulso con giro inclinado atrás)
  if (can && f.dashT > 0 && f.dashKind === 'back') {
    const dur = f.dashDur || 0.44;
    const prog = clamp(1 - f.dashT / dur, 0, 1);
    const liveRef = f.isPlayer ? cam.yaw : (f.ai && f.ai.target && f.ai.target.alive ? yawTo(f, f.ai.target) : f.yaw);
    const camDelta = wrapA(liveRef - (f.dashPrevRef != null ? f.dashPrevRef : liveRef));
    f.dashPrevRef = liveRef;
    let wantYaw = wrapA((f.dashTargetYaw != null ? f.dashTargetYaw : f.dashMoveYaw || (liveRef + Math.PI)) + camDelta);
    if (moving && prog > 0.05) {
      const inDiff = clamp(wrapA(Math.atan2(c.mx, c.mz) - wantYaw), -0.75, 0.75);
      wantYaw = wrapA(wantYaw + inDiff * Math.min(1, 8 * dt));
    }
    f.dashTargetYaw = wantYaw;
    const curMoveYaw = f.dashMoveYaw != null ? f.dashMoveYaw : wantYaw;
    const stepYaw = clamp(wrapA(wantYaw - curMoveYaw) * (1 - Math.exp(-16 * dt)), -8.5 * dt, 8.5 * dt);
    f.dashMoveYaw = wrapA(curMoveYaw + stepYaw);
    f.dashTurnVel = stepYaw / Math.max(dt, 1e-3);

    // Segundo impulso a mitad del recorrido (prog >= 0.46): toque rápido y segundo brinco con giro atrás
    if (prog >= 0.46 && !f.backDashStep2) {
      f.backDashStep2 = true;
      f.vel.y = Math.max(f.vel.y, 4.6);
      f.onGround = false;
      sfx('dash_back', f.pos, 0.72);
      animeDashSmoke(f);
      rockTrail(f, 0.65);
      ringAt(new V3(f.pos.x, f.pos.y + 0.14, f.pos.z), '#dce8f5', 1.5, 0.22);
    }

    // Perfil de velocidad de 2 impulsos calibrado para recorrer exactamente la misma distancia total (~5 m)
    const endSpd = moving ? Math.max(sp * 0.85, 5.6) : 3.4;
    let spd;
    if (prog < 0.46) {
      const u1 = prog / 0.46;
      if (u1 < 0.20) {
        const eIn = 1 - Math.pow(1 - u1 / 0.20, 3);
        spd = 9.0 + (17.8 - 9.0) * eIn;
      } else {
        const uDec = (u1 - 0.20) / 0.80;
        spd = 17.8 + (7.0 - 17.8) * Math.pow(uDec, 1.35);
      }
    } else {
      const u2 = (prog - 0.46) / 0.54;
      if (u2 < 0.18) {
        const eIn2 = 1 - Math.pow(1 - u2 / 0.18, 3);
        spd = 7.0 + (17.2 - 7.0) * eIn2;
      } else {
        const uDec2 = (u2 - 0.18) / 0.82;
        spd = 17.2 + (endSpd - 17.2) * Math.pow(uDec2, 1.45);
      }
    }
    const M = fwd(f.dashMoveYaw);
    const carry = prog < 0.14 ? Math.pow(1 - prog / 0.14, 2) * 0.36 : 0;
    f.vel.x = M.x * spd + (f.dashPerpVx || 0) * carry;
    f.vel.z = M.z * spd + (f.dashPerpVz || 0) * carry;
    if (f.hasDirDashClip) f.yaw = angLerp(f.yaw, liveRef, Math.min(1, 20 * dt));
    f.dashTrailT = (f.dashTrailT || 0) - dt;
    if (f.dashTrailT <= 0) { f.dashTrailT = 0.06; animeDashSmoke(f); }
  }

  // Shift Lock / Lock-On (como en Roblox): el personaje gira seco hacia la cámara o el objetivo fijado.
  // En emotes, sin Shift Lock ni Lock-On la cámara orbita libre sin forzar que el personaje mire al frente.
  const lockedAim = f.isPlayer && (G.shiftLock || !!(G.lockTarget && G.lockTarget.alive));
  if (can && lockedAim && !(a && (a.lockYaw || a.noControl)) && !(f.dashT > 0)) {
    const tgtYaw = (G.lockTarget && G.lockTarget.alive) ? yawTo(f, G.lockTarget)
      : (a && a.isEmote) ? cam.yaw
      : (a ? aimYawFor(f) : cam.yaw);
    f.yaw = angLerp(f.yaw, tgtYaw, Math.min(1, 28 * dt));
  } else if (can && !(a && a.lockYaw) && !(f.dashT > 0)) {
    const passiveDummy = !!(f.dummy && f.dummy !== 'attack' && f.dummy !== 'vb' && f.dummy !== 'cap');
    if (passiveDummy) {
      if (moving) f.yaw = angLerp(f.yaw, Math.atan2(c.mx, c.mz), Math.min(1, 12 * dt));
      else if (f.homeYaw != null) f.yaw = angLerp(f.yaw, f.homeYaw, Math.min(1, 10 * dt));
    } else {
      const tgt = f.ai && f.ai.target && f.ai.target.alive ? f.ai.target : null;
      if ((a && !a.isEmote) || f.blocking || (tgt && dist2d(f, tgt) < 6 && f.ai.flee <= 0)) {
        if (!(a && a.noControl)) f.yaw = angLerp(f.yaw, aimYawFor(f), Math.min(1, (a && a.name === 'beam' ? 2.5 : 16) * dt));
      } else if (moving) f.yaw = angLerp(f.yaw, Math.atan2(c.mx, c.mz), Math.min(1, 12 * dt));
    }
  }

  if (f.seq) { if (!can || (f.seq.lock && c.dash && !a)) seqCancel(f); else { seqTick(f, c, dt); if (f.seq && f.seq.slot === c.skill) c.skill = -1; } }
  if (!can) { if (f.alive && f.ragdoll > 0 && c.dash && !f.grabbed && f.frozen <= 0 && !f.sceneLock && !f.cineLock && !f.choreTrack && !f.seq) tryRagdollCancel(f, c); return; }
  sekzaFlightControl(f, c, dt);
  if (f.ch.wings && f.awak > 0 && c.jump && !f.onGround && f.vel.y < -2.2 && !a) f.vel.y = -2.2;

  // Salto estilo Battleground con buffer + fatiga + bloqueo durante M1/Dash (para Uppercut limpio desde el suelo)
  if (c.jump && !f.jumpHeld) f.jumpBufT = .3; f.jumpHeld = !!c.jump;
  const uppercutHold = !!(c.m1 && f.comboIdx === 3 && f.m1cd <= 0.06);
  if ((c.jump || f.jumpBufT > 0) && f.onGround && !a && !f.blocking && !(f.dashT > 0) && (f.jumpLockT || 0) <= 0 && !uppercutHold) {
    const fat = f.jumpFat || 0; f.vel.y = 11.5 * clamp(1 - .17 * fat, .5, 1); f.jumpFat = Math.min(5, fat + 1); f.jumpBufT = 0;
    f.onGround = false; f.dashAnimT = 0; sfx('jump', f.pos); f.anim.v.by -= 30; javiSpeak(f, 'ev_jump');
  }

  // DASHES CON COOLDOWNS SEPARADOS (Side = 2s en arco corto, Front/Back = 4s) + DASH EXTENDER tras M1 #4 + WALL COMBO!
  const dashFromM1 = !!(a && a.name === 'm1' && a.hitClean && a.t >= 0.13);
  if (c.dash && (!a || dashFromM1) && f.dashT <= 0 && (f.onGround || f.airDash || dashFromM1)) {
    let dx = c.mx, dz = c.mz;
    const rawKind = dashKindOf(f, dx, dz);
    if (!dx && !dz) { const F = fwd(f.isPlayer && G.shiftLock ? cam.yaw : f.yaw); dx = F.x; dz = F.z; }

    // Si es Front Dash y hay enemigo + pared cerca -> ¡WALL COMBO! (incluso justo después de conectar M1 #4)
    if (rawKind === 'front' && (!a || dashFromM1)) {
      if (dashFromM1 && findWallComboTarget(f)) endAction(f);
      if (!f.action && tryWallCombo(f)) return;
    }

    const isSide = rawKind === 'side';
    const ready = isSide ? ((f.sideDashCd || 0) <= 0) : ((f.dashCd || 0) <= 0);
    if (ready) {
      if (dashFromM1 && f.action) endAction(f);
      animeDashSmoke(f);
      const dLen = Math.hypot(dx, dz) || 1;
      dx /= dLen; dz /= dLen;
      const prevVx = f.vel.x, prevVz = f.vel.z;
      const startAlong = Math.max(0, prevVx * dx + prevVz * dz);
      f.dashStartAlong = startAlong;
      f.dashPerpVx = prevVx - dx * startAlong;
      f.dashPerpVz = prevVz - dz * startAlong;
      const initSpeed = rawKind === 'front' ? Math.max(12.5, startAlong) : rawKind === 'side' ? Math.max(11.0, startAlong) : Math.max(10.5, startAlong);
      const dur = rawKind === 'front' ? 0.44 : rawKind === 'side' ? 0.34 : 0.44;
      f.vel.x = dx * initSpeed + f.dashPerpVx * 0.5;
      f.vel.z = dz * initSpeed + f.dashPerpVz * 0.5;
      f.backDashStep2 = false;
      if (rawKind === 'back' && f.onGround) { f.vel.y = 3.2; f.onGround = false; }   // 1er brinco del doble dash hacia atrás estilo Battlegrounds
      if (!f.onGround && rawKind !== 'back') { f.airDash = false; }

      f.sideWrapActive = false;
      if (isSide) {
        const st = findSideTarget(f);
        f.sideTarget = st;
        if (st) {
          const rx = f.pos.x - st.pos.x, rz = f.pos.z - st.pos.z;
          f.sideOrbitSign = (dx * (-rz) + dz * rx) >= 0 ? 1 : -1;
        }
      } else f.sideTarget = null;

      const tgt = !f.isPlayer && f.ai && f.ai.target && f.ai.target.alive ? f.ai.target : null;
      const refYaw = f.isPlayer ? cam.yaw : (tgt ? yawTo(f, tgt) : f.yaw);
      const dYaw = Math.atan2(dx, dz), dRel = wrapA(dYaw - refYaw);
      f.dashMoveYaw = dYaw;
      f.dashTargetYaw = dYaw;
      f.dashPrevRef = refYaw;
      f.dashLocalAng = dRel;
      f.dashTurnVel = 0;

      const useDirAnim = f.isPlayer || !!(tgt && dist2d(f, tgt) < 6 && f.ai.flee <= 0);
      const dSet = bbSet(f.ch.id), dir = useDirAnim ? (Math.abs(dRel) > 2.36 ? 'back' : dRel > .79 ? 'left' : dRel < -.79 ? 'right' : 'front') : 'front';
      const dName = dir === 'back' ? 'esquive_atras' : dir === 'left' ? 'esquive_izq' : dir === 'right' ? 'esquive_der' : 'esquive';
      const hasDirClip = !!(useDirAnim && dSet && dSet[dName]);
      f.hasDirDashClip = hasDirClip;
      if (hasDirClip) { f.yaw = (f.isPlayer && !G.shiftLock && f.sideTarget) ? yawTo(f, f.sideTarget) : refYaw; f.dashDir = dir; }
      else { f.yaw = dYaw; f.dashDir = 'front'; }

      const clipKey = hasDirClip ? dName : 'esquive';
      const dClip = dSet && (dSet[clipKey] || dSet.esquive);
      f.dashAnimDur = rawKind === 'front' ? dur : isSide ? .38 : rawKind === 'back' ? Math.max(dur + 0.02, dClip ? dClip.length : 0.46) : (dClip ? Math.max(.34, dClip.length) : .40);
      f.dashAnimT = f.dashAnimDur;
      f.dashT = dur; f.dashDur = dur; f.dashTrailT = 0.025;
      f.dashStartPos = f.pos.clone();
      if (isSide) f.sideDashCd = SIDE_DASH_CD;
      else f.dashCd = FRONT_DASH_CD;
      f.iframes = Math.max(f.iframes, isSide ? .24 : .15);
      f.blocking = false; f.dashKind = rawKind; f.dashHit = false; f.dashCanceled = false; f.dashCarry = null;
      f.jumpLockT = Math.max(f.jumpLockT || 0, rawKind === 'back' ? 0.48 : isSide ? 0.34 : 0.28);
      const m1Cap = dashFromM1 && isSide ? 0.32 : isSide ? 0.14 : 0.20;
      if (f.m1cd > m1Cap) f.m1cd = m1Cap;
      javiSpeak(f, 'ev_dash');
      sfx(rawKind === 'front' ? 'dash_front' : isSide ? 'dash_side' : 'dash_back', f.pos);
      if (animeDashBurst) {
        animeDashBurst(f, f.ch.color, rawKind);
      } else {
        burst(new V3(f.pos.x, .3, f.pos.z), 10, '#d8d0c0', 4, .2, .4, .2, 2);
        if (rawKind === 'front') ringAt(new V3(f.pos.x, f.pos.y + 1.0, f.pos.z), '#eef5ff', 2.0, 0.22);
      }
      rockTrail(f, 0.8);
      if (f.isPlayer) G.fovKick = Math.max(G.fovKick, rawKind === 'front' ? 3.8 : rawKind === 'side' ? 2.6 : 2.8);
    }
  }

  if (f.seq && f.seq.lock) return;

  // M1: ¡Side Dash permite encadenar M1 fluido desde la segunda mitad del arco (ideal al ganar la espalda)!
  if (c.m1 && !f.m1Held) f.m1BufT = .18; f.m1Held = !!c.m1;
  const sideM1Ready = f.dashKind === 'side' && f.dashT <= (f.dashDur || 0.34) * 0.56;
  if ((c.m1 || f.m1BufT > 0) && !f.blocking && (f.dashT <= 0 || sideM1Ready) && f.dashRecT <= 0) {
    if (sideM1Ready && f.dashT > 0) {
      f.dashT = 0; f.dashAnimT = 0; f.dashTurnVel = 0;
      f.vel.x *= 0.55; f.vel.z *= 0.55;
      if (f.isPlayer && (G.shiftLock || (G.lockTarget && G.lockTarget.alive))) {
        f.yaw = (G.lockTarget && G.lockTarget.alive) ? yawTo(f, G.lockTarget) : cam.yaw;
      } else if (f.sideTarget && f.sideTarget.alive && dist2d(f, f.sideTarget) < 5.0) {
        f.yaw = yawTo(f, f.sideTarget);
      }
    }
    doM1(f, c.up);
    if (f.action && f.action.name === 'm1') f.m1BufT = 0;
  }

  if (f.onGround && (!f.action || f.action.name !== 'javiDive')) { f.s4LinkUntil = 0; f.s4LinkCtx = null; }
  // True Combo Extend estilo TSB: permite cancelar M1 #1-#3 en una Skill (1-4) o Ulti apenas conecta el golpe!
  const m1Cancel = !!(f.action && f.action.name === 'm1' && f.action.t >= 0.09 && f.comboIdx > 0);
  // Variante Combo 4 -> 1 (Picado del Dragón en el aire encadenado a Lanza Relámpago)
  const s4Cancel = !!(c.skill === 0 && f.ch && f.ch.id === 'javi' && f.action && f.action.name === 'javiDive' && f.action.s4LinkReady && f.action.s4LinkReady() && f.cd[0] <= 0);
  const busy = f.action && !f.action.soft && !m1Cancel && !s4Cancel, dashing = f.dashT > 0 || f.dashRecT > 0, sv = dashing ? f.vel.clone() : null;
  if (c.skill >= 0 && !busy && !f.blocking) {
    const cd0 = f.cd[c.skill];
    if (s4Cancel && cd0 <= 0) { if (f.action.handoffS4Spear) f.action.handoffS4Spear(); endAction(f); }
    else if (m1Cancel && cd0 <= 0) endAction(f);
    useSkill(f, c.skill);
    if (dashing && f.cd[c.skill] > cd0 + .01) dashCancel(f, sv);
  }
  if (c.ult && !busy && f.ult >= 100) {
    const u0 = f.ult, a0 = f.awak;
    if (m1Cancel) endAction(f);
    useUlt(f);
    if (dashing && (f.ult < u0 || f.awak > a0)) dashCancel(f, sv);
  }
}

  return { PERFECT_BLOCK, applyCtl, blackFlashFx, clampArena, dashEnd, laserLeg, seqCancel, seqEnd, seqHud, seqStart, seqTick, tryWallCombo };
};
