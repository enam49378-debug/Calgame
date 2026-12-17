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
// - FRONT DASH (Q o W+Q): cooldown propio 4s, dura hasta 0.58s, CURVA siguiendo la cámara en tiempo real,
//   deja rastro de rocas y al conectar se corta solo (DashM1Close si venías cerca, DashM1Far si venías lejos).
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

// FRONT DASH HIT estilo TSB: se frena en seco al tocar al enemigo y mete DashM1Close o DashM1Far!
function dashFrontHit(f, dt) {
  if (f.remote || f.dashHit) return;
  const F = fwd(f.yaw);
  for (const g of enemiesOf(f)) {
    if (!g.alive || g.iframes > 0 || Math.abs(g.pos.y - f.pos.y) > 2.6) continue;
    const isAirRag = g.ragdoll > 0 && !g.onGround && g.pos.y > groundAt(g.pos.x, g.pos.z) + 0.4;
    if (g.ragdoll > 0 && !isAirRag) continue;
    const dx = g.pos.x - f.pos.x, dz = g.pos.z - f.pos.z, d = Math.hypot(dx, dz);
    if (d > 2.0 || (dx * F.x + dz * F.z) / (d || 1) < 0.2) continue;

    f.dashHit = true;
    const startDist = f.dashStartPos ? Math.hypot(g.pos.x - f.dashStartPos.x, g.pos.z - f.dashStartPos.z) : 5;
    const isClose = startDist <= 8.5;
    const shove = f.comboIdx >= 3 && G.time - (f.lastAtkT || -9) < 1.3;

    // StopFrontDash: frenar al instante delante del enemigo (como TSB!)
    f.dashT = 0; f.dashAnimT = 0; f.dashRecT = 0.06;
    f.vel.x = F.x * 3.5; f.vel.z = F.z * 3.5;
    if (f.m1cd > 0.14) f.m1cd = 0.14;

    const hitOpt = shove
      ? { dmg: 5, ragdoll: .9, kb: 12.5, up: 3, dir: F, color: f.ch.color, hitstop: .065, shake: .28 }
      : isClose
        ? { dmg: 4.5, stun: .58, kb: 7.5, up: 0, dir: F, color: f.ch.color, hitstop: .04, shake: .22 }
        : { dmg: 4.0, stun: .58, kb: 2.0, up: 0, dir: F, color: f.ch.color, hitstop: .035, shake: .18 };

    const r = applyHit(f, g, hitOpt);
    if (r === true) {
      f.lastM1Target = g; f.lastM1Time = G.time;
      if (isAirRag) g.ragdoll = 0;  // rescate al vuelo estilo TSB sin hacer volar al atacante
      const p = chestOf(g);
      ringAt(p, f.ch.color, isClose ? 3.0 : 2.1, 0.28);
      sparkLines(p, '#ffffff', 8, 2.2);
      rockTrail(g, 1.1);
      popText(p, shove ? 'SHOVE' : 'FRONT DASH', f.ch.color, 18);
    } else if (r === 'blocked') {
      // Castigo Battlegrounds: si bloquean tu Front Dash quedas vendido sin poder cubrirte (CantBlock)
      f.dashRecT = 0.28;
      f.cantBlockT = Math.max(f.cantBlockT || 0, 0.95);
      f.vel.x = -F.x * 4; f.vel.z = -F.z * 4;
    }
    break;
  }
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
  const hit = !!f.dashHit;
  f.dashHit = false;
  const C = f.dashCarry; f.dashCarry = null;
  if (C && C.g.alive && !C.g.remote && C.g.ragdoll <= 0) { C.g.vel.x *= .4; C.g.vel.z *= .4; }
  // En TSB: fallar Front Dash (whiff) abre CantBlock + end-lag corto; Side Dash frena seco sin end-lag!
  if (wasFront && !hit) {
    f.dashRecT = 0.26;
    f.cantBlockT = Math.max(f.cantBlockT || 0, 0.65);
    f.vel.x *= 0.35; f.vel.z *= 0.35;
    rockTrail(f, 0.9);
  } else if (f.dashKind === 'side') {
    f.dashRecT = 0;   // ¡Side-Dash M1 instantáneo!
    f.sideDashEndT = G.time;
    f.vel.x *= 0.45; f.vel.z *= 0.45;
  }
}

function dashKindOf(f, dx, dz) {
  if (!dx && !dz) return 'front';
  let ref = f.yaw; if (f.isPlayer && G.shiftLock) ref = cam.yaw; else if (f.ai && f.ai.target && f.ai.target.alive) ref = yawTo(f, f.ai.target);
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

  // FRONT DASH CURVO EN TIEMPO REAL (con Shift Lock sigue la cámara; sin Shift Lock sigue el frente del personaje)
  if (can && f.dashT > 0 && f.dashKind === 'front') {
    const targetYaw = f.isPlayer ? (G.shiftLock ? cam.yaw : f.yaw) : (f.ai && f.ai.target && f.ai.target.alive ? yawTo(f, f.ai.target) : f.yaw);
    f.yaw = angLerp(f.yaw, targetYaw, Math.min(1, 9.5 * dt));
    const F = fwd(f.yaw);
    const prog = clamp(1 - f.dashT / (f.dashDur || 0.50), 0, 1);
    const curSpd = 12.5 + 12.5 * Math.pow(1 - prog, 1.35);
    f.vel.x = F.x * curSpd;
    f.vel.z = F.z * curSpd;
    f.dashTrailT = (f.dashTrailT || 0) - dt;
    if (f.dashTrailT <= 0) {
      f.dashTrailT = 0.05;
      rockTrail(f, 0.72);
      animeDashSmoke(f);
    }
  }

  // SIDE DASH LIMPIO ESTILO TSB (impulso lateral seco y predecible sin órbita forzada; control total con Shift Lock)
  if (can && f.dashT > 0 && f.dashKind === 'side') {
    const prog = clamp(1 - f.dashT / (f.dashDur || 0.24), 0, 1);
    const spd = 20.5 * (1 - 0.30 * prog);
    const curLen = Math.hypot(f.vel.x, f.vel.z) || 1;
    let dx = f.vel.x / curLen, dz = f.vel.z / curLen;
    const st = f.sideTarget;
    if (st && st.alive && !st.otherMap && (!f.isPlayer || !G.shiftLock)) {
      const rx = st.pos.x - f.pos.x, rz = st.pos.z - f.pos.z, dist = Math.hypot(rx, rz);
      if (dist > 1.2 && dist < 6.0) {
        // Curva muy sutil hacia el objetivo si no usas Shift Lock, sin girar la cámara ni forzar órbita
        dx += (rx / dist) * 0.16; dz += (rz / dist) * 0.16;
        const ml = Math.hypot(dx, dz) || 1; dx /= ml; dz /= ml;
        f.yaw = angLerp(f.yaw, Math.atan2(rx, rz), Math.min(1, 14 * dt));
      }
    }
    f.vel.x = dx * spd;
    f.vel.z = dz * spd;
    f.dashTrailT = (f.dashTrailT || 0) - dt;
    if (f.dashTrailT <= 0) { f.dashTrailT = 0.06; animeDashSmoke(f); }
  }

  // Shift Lock / Lock-On (como en Roblox): el personaje gira seco hacia la cámara o el objetivo fijado.
  // En emotes, sin Shift Lock ni Lock-On la cámara orbita libre sin forzar que el personaje mire al frente.
  const lockedAim = f.isPlayer && (G.shiftLock || !!(G.lockTarget && G.lockTarget.alive));
  if (can && lockedAim && !(a && (a.lockYaw || a.noControl)) && !(f.dashT > 0 && f.dashKind === 'front')) {
    const tgtYaw = (G.lockTarget && G.lockTarget.alive) ? yawTo(f, G.lockTarget)
      : (a && a.isEmote) ? cam.yaw
      : (a ? aimYawFor(f) : cam.yaw);
    f.yaw = angLerp(f.yaw, tgtYaw, Math.min(1, 28 * dt));
  } else if (can && !(a && a.lockYaw) && !(f.dashT > 0 && f.dashKind === 'front')) {
    const tgt = f.ai && f.ai.target && f.ai.target.alive ? f.ai.target : null;
    if ((a && !a.isEmote) || f.blocking || (tgt && dist2d(f, tgt) < 6 && f.ai.flee <= 0)) {
      if (!(a && a.noControl)) f.yaw = angLerp(f.yaw, aimYawFor(f), Math.min(1, (a && a.name === 'beam' ? 2.5 : 16) * dt));
    } else if (moving) f.yaw = angLerp(f.yaw, Math.atan2(c.mx, c.mz), Math.min(1, 12 * dt));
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
      const speed = rawKind === 'front' ? 25 : rawKind === 'side' ? 20.5 : 21;
      const dur = rawKind === 'front' ? 0.50 : rawKind === 'side' ? 0.24 : 0.30;
      f.vel.x = dx * speed; f.vel.z = dz * speed;
      if (rawKind === 'back' && f.onGround) { f.vel.y = 3.2; f.onGround = false; }   // pequeño brinco hacia atrás estilo TSB
      if (!f.onGround && rawKind !== 'back') { f.airDash = false; }

      if (isSide) {
        const st = findSideTarget(f);
        f.sideTarget = st;
        if (st) {
          const rx = f.pos.x - st.pos.x, rz = f.pos.z - st.pos.z;
          f.sideOrbitSign = (dx * (-rz) + dz * rx) >= 0 ? 1 : -1;
        }
      } else f.sideTarget = null;

      const tgt = !f.isPlayer && f.ai && f.ai.target && f.ai.target.alive ? f.ai.target : null;
      const locked = (f.isPlayer && G.shiftLock) || !!(tgt && dist2d(f, tgt) < 6 && f.ai.flee <= 0);
      const refYaw = f.isPlayer && G.shiftLock ? cam.yaw : f.yaw, dYaw = Math.atan2(dx, dz), dRel = wrapA(dYaw - refYaw);
      const dSet = bbSet(f.ch.id), dir = locked ? (Math.abs(dRel) > 2.36 ? 'back' : dRel > .79 ? 'left' : dRel < -.79 ? 'right' : 'front') : 'front';
      const dName = dir === 'back' ? 'esquive_atras' : dir === 'left' ? 'esquive_izq' : dir === 'right' ? 'esquive_der' : 'esquive';
      const hasDirClip = !!(locked && dSet && dSet[dName]);
      if (hasDirClip) { f.yaw = refYaw; f.dashDir = dir; }
      else { f.yaw = dYaw; f.dashDir = 'front'; }

      const clipKey = hasDirClip ? dName : 'esquive';
      const dClip = dSet && (dSet[clipKey] || dSet.esquive);
      f.dashAnimDur = rawKind === 'front' ? dur : isSide ? .34 : (dClip ? dClip.length : .42);
      f.dashAnimT = f.dashAnimDur;
      f.dashT = dur; f.dashDur = dur; f.dashTrailT = 0.025;
      f.dashStartPos = f.pos.clone();
      if (isSide) f.sideDashCd = SIDE_DASH_CD;
      else f.dashCd = FRONT_DASH_CD;
      f.iframes = Math.max(f.iframes, isSide ? .22 : .15);
      f.blocking = false; f.dashKind = rawKind; f.dashHit = false; f.dashCarry = null;
      f.jumpLockT = Math.max(f.jumpLockT || 0, rawKind === 'back' ? 0.55 : isSide ? 0.36 : 0.28);
      const m1Cap = dashFromM1 && isSide ? 0.36 : 0.20;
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
  if (f.dashT > 0 && f.dashKind === 'front') dashFrontHit(f, dt);

  // M1: ¡Side Dash permite M1 casi al instante al terminar (0 end-lag)!
  if (c.m1 && !f.m1Held) f.m1BufT = .18; f.m1Held = !!c.m1;
  const sideM1Ready = f.dashKind === 'side' && f.dashT <= 0.05;
  if ((c.m1 || f.m1BufT > 0) && !f.blocking && (f.dashT <= 0 || sideM1Ready) && f.dashRecT <= 0) {
    if (sideM1Ready && f.dashT > 0) { f.dashT = 0; f.dashAnimT = 0; }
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
