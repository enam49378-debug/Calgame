/* Despertar jugable (Ulti): Javicubito  ·  movimiento: javiDespertar
   Vive en personajes/javi/Skills/Ulti/Code/ para mantener game.js limpio y modular.
   Usa 5 clips separados en personajes/javi/Skills/Ulti/Animation/:
     1) ulti_intro   (0.00 - 3.40s): se estira -> 2 saltitos -> saca lanza -> pose de velocista
     2) ulti_correr  (loop 0.66s)  : carrera anime escalada (14 -> 27 m/s + arranque) que se dirige con la CÁMARA (mouse) + hitbox frontal
     3) ulti_impulso (0.55s)       : 4 impulsos sónicos con distorsión de campo en cámara (camWarp)
     4) ulti_cansado (2.20s)       : frenada derrapando fuerte -> apoyado en la lanza con 3 jadeos
     5) ulti_serio   (1.60s)       : pausa fría -> mirada seria con ojos encendidos -> estallido despierto
   Cámara: el intro tiene planos cinematográficos (G.camScript) y empalma detrás de Javi al arrancar a correr. */
CF.mover('javiDespertar', function (f) {
  javiActivateVoice(f, true);
  const col = f.ch.color || '#38c8ff';
  const T_INTRO = 3.40;
  const T_SPRINT_END = 8.40; // 5.00s de carrera escalada
  const T_TIRED_END = 10.60; // 2.20s frenada + 3 jadeos
  const DUR = 12.20;         // 1.60s ponerse serio + estallido

  const SURGES = [
    { id: 's1', t0: 4.20, t1: 4.75, bank:  1, str: .74, bonus: 8.5 },
    { id: 's2', t0: 5.40, t1: 5.95, bank: -1, str: .86, bonus: 9.5 },
    { id: 's3', t0: 6.60, t1: 7.15, bank:  1, str: .98, bonus: 10.5 },
    { id: 's4', t0: 7.70, t1: 8.25, bank: -1, str: 1.12, bonus: 11.5 },
  ];

  // Empieza con la lanza guardada en la espalda mientras se estira y da los 2 saltitos
  if (f.spear && f.spearOut) setSpear(f, false);
  f.vel.x = f.vel.z = 0;
  f.blocking = false;
  f.iframes = Math.max(f.iframes, DUR + .35);
  sfx('ult', f.pos, .75);

  // ---------------------------------------------------------------------------
  // Cámara cinematográfica (solo el jugador local). cineCam(t0, t1, shot) instala un
  // guion de cámara entre los segundos t0 y t1 del Ulti; shot(t) coloca la cámara con
  // place(...) y devuelve { fov, roll }. Al terminar queda justo detrás de Javi.
  // ---------------------------------------------------------------------------
  const CS = { t: 0, on: !!f.isPlayer };
  const _p = new V3(), _l = new V3();
  const ez = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
  const sm = k => { const u = clamp(k, 0, 1); return u * u * (3 - 2 * u); };
  // ang 0 = de frente a Javi, PI/2 = a su derecha, PI = detrás
  // El guion se puede espejar (SIDE: izquierda/derecha) y dar vuelta (FLIP: frente/espalda)
  // para usar el lado con menos paredes. La última toma siempre termina detrás de Javi.
  let SIDE = 1, FLIP = 0;
  const xf = ang => (FLIP ? Math.PI - ang : ang) * SIDE;
  const placeRaw = (ang, d, h, lookH) => {
    const F = fwd(f.yaw), R = rightOf(f.yaw), P = f.pos, c = Math.cos(ang), s = Math.sin(ang);
    _p.set(P.x + (F.x * c + R.x * s) * d, P.y + h, P.z + (F.z * c + R.z * s) * d);
    _l.set(P.x, P.y + lookH, P.z);
  };
  const place = (ang, d, h, lookH) => placeRaw(xf(ang), d, h, lookH);
  // última toma de cada guion: rodea a Javi hasta la posición exacta de la cámara de juego
  const toGameplay = (k, ang0, d0, h0, l0) => {
    const pitch = .22, dG = cam.dist * Math.cos(pitch), hG = 1.7 + Math.sin(pitch) * cam.dist;
    const a0 = Math.atan2(Math.sin(xf(ang0)), Math.cos(xf(ang0)));   // ángulo real de partida
    const a1 = a0 >= 0 ? Math.PI : -Math.PI;                          // rodea por el lado más corto hasta la espalda
    placeRaw(a0 + k * (a1 - a0), d0 + k * (dG - d0), h0 + k * (hG - h0), l0 + k * (1.7 - l0));
  };
  // sin meterse bajo el suelo ni detrás de paredes; un "suelo" mucho más alto que Javi es un muro
  const fitShot = () => {
    const gy = groundAt(_p.x, _p.z, f.pos.y + 1.8);
    if (gy > f.pos.y + 1.2) _p.lerpVectors(_l, _p, .35);
    else if (_p.y < gy + .25) _p.y = gy + .25;
    const wt = citySegment(_l, _p, .25, true);
    if (wt < 1) _p.lerpVectors(_l, _p, Math.max(.28, wt - .06));
  };
  // cuánto se tapa un guion de cada lado: prueba varias tomas y elige el lado más despejado
  const shotBlock = (shot, len, side, flip) => {
    SIDE = side; FLIP = flip; let bad = flip ? .3 : 0;   // de frente se prefiere si no hay paredes
    for (let i = 0; i <= 8; i++) {
      shot(len * i / 8);
      const gy = groundAt(_p.x, _p.z, f.pos.y + 1.8);
      if (gy > f.pos.y + 1.2) bad += 1;
      bad += 1 - citySegment(_l, _p, .25, true);
    }
    return bad;
  };
  const cineCam = (t0, t1, shot) => {
    if (!CS.on) return;
    try {
      let best = null;
      for (const [sd, fl] of [[1, 0], [-1, 0], [1, 1], [-1, 1]]) { const b = shotBlock(shot, t1 - t0, sd, fl); if (!best || b < best[0] - .2) best = [b, sd, fl]; }
      SIDE = best[1]; FLIP = best[2];
    } catch (e) { SIDE = 1; FLIP = 0; }
    document.body.classList.add('cine');
    G.camScript = {
      fn(dt) {
        const t = CS.t;
        if (!f.alive || !f.action || f.action.name !== 'javiAwaken' || t >= t1 || t < t0) return false;
        const r = shot(t - t0) || {};
        let fov = r.fov || 45;
        fitShot();
        // temblor y golpes de FOV (la cámara normal no corre mientras hay guion)
        if (G.shake > 0) { const s = G.shake * .3; _p.x += rand(-s, s); _p.y += rand(-s, s); _p.z += rand(-s, s); G.shake = Math.max(0, G.shake - dt * 2.2); }
        fov += G.fovKick; G.fovKick = Math.max(0, G.fovKick - dt * 13);
        camera.position.copy(_p);
        camera.up.set(0, 1, 0);
        camera.lookAt(_l);
        if (r.roll || CAMFX.roll) camera.rotateZ((r.roll || 0) + CAMFX.roll);
        fov = clamp(fov * (1 - CAMFX.zoom * .1), 18, 100);
        cam.fov = fov; camera.fov = fov; camera.updateProjectionMatrix();
        return true;
      },
      cleanup() {
        document.body.classList.remove('cine');
        cam.yaw = f.yaw; cam.pitch = .22;   // la cámara de juego queda justo detrás
      },
    };
  };

  // Intro: estiramiento -> saltitos -> saca la lanza -> se agacha -> barrido a la espalda
  const hop = t => {   // la mirada sigue los dos saltitos de la animación
    const a = (t0, t1, h) => (t > t0 && t < t1) ? h * Math.sin(Math.PI * (t - t0) / (t1 - t0)) : 0;
    return a(1.30, 1.58, .22) + a(1.72, 2.04, .32);
  };
  const SHOT_INTRO = t => {
    if (t < 1.25) {        // estiramiento: plano medio 3/4 de frente, órbita lenta y tranquila
      const k = sm(t / 1.25);
      place(.72 - k * .46, 4.4 - k * .7, 1.45 - k * .1, 1.30); return { fov: 40 - k * 4, roll: -.02 * k };
    }
    if (t < 2.08) {        // saltitos: plano lateral bajo (contrapicado) que sigue los saltos
      const k = sm((t - 1.25) / .83);
      place(1.45 - k * .25, 5.0 - k * .4, .45, 1.32 + hop(t)); return { fov: 46, roll: .015 };
    }
    if (t < 2.42) {        // saca la lanza: sobre el hombro, latigazo de cámara con el giro de la lanza
      const k = ez((t - 2.08) / .34), w = sm((t - 2.27) / .13);
      place(Math.PI + .72 - w * 1.35, 2.5 + k * .3, 2.05 - w * .2, 1.55); return { fov: 38 + w * 10, roll: -.03 + w * .07 };
    }
    if (t < 3.16) {        // se tira abajo: plano a ras del suelo, acercándose (tensión)
      const k = ez((t - 2.42) / .74);
      place(-.62 + k * .14, 4.4 - k * 1.0, .42 + k * .05, .72); return { fov: 52 - k * 12, roll: .012 * Math.sin(t * 7) * k };
    }
    const k = sm((t - 3.16) / (T_INTRO - 3.16));
    toGameplay(k, -.48, 3.4, .47, .72); return { fov: 40 + k * 34 };
  };

  // Despertar final (ulti_serio, 1.60s): de rodillas jadeando -> mirada furiosa -> se levanta con la
  // lanza como bastón -> ruge al cielo -> ESTALLIDO -> guardia
  const SHOT_SERIO = t => {
    if (t < .45) {         // de rodillas, agotado: plano lateral bajo que se acerca despacio
      const k = sm(t / .45);
      place(1.05, 3.4 - k * .4, .8, .75); return { fov: 42 - k * 4, roll: .02 };
    }
    if (t < .64) {         // primer plano de la cara: la cabeza sube de golpe (brillo de ojos en .52)
      const k = ez((t - .45) / .19);
      place(-.18, 1.8 - k * .2, .85 + k * .15, .85 + k * .2); return { fov: 34 - k * 6, roll: -.03 };
    }
    if (t < .96) {         // se levanta apoyado en la lanza: contrapicado que sube con él
      const k = sm((t - .64) / .32);
      place(-.45 + k * .2, 2.6 + k * .8, .35, .95 + k * .65); return { fov: 46 + k * 6, roll: -.02 + k * .03 };
    }
    if (t < 1.08) {        // ruge al cielo: contrapicado heroico abierto
      const k = sm((t - .96) / .12);
      place(.4, 3.6 + k * .4, .3, 1.75); return { fov: 54 + k * 4, roll: .02 };
    }
    if (t < 1.38) {        // ESTALLIDO: plano general bajo y ancho, la cámara retrocede con la onda
      const k = ez((t - 1.08) / .30);
      place(.30 + k * .15, 4.6 + k * 1.6, .55 + k * .35, 1.1); return { fov: 62 - k * 8, roll: -.04 * (1 - k) };
    }
    const k = sm((t - 1.38) / (SER_REAL - 1.38));
    toGameplay(k, .45, 6.2, .9, 1.1); return { fov: 54 + k * 20 };
  };
  const SER_REAL = DUR - T_TIRED_END;

  if (f.isPlayer) {
    f.yaw = cam.yaw;   // arranca a correr hacia donde mira la cámara
    cineCam(0, T_INTRO, SHOT_INTRO);
  }

  // ---------------------------------------------------------------------------
  // Viento de velocidad: ruido filtrado continuo (+ wind_strong.mp3 si está cargado)
  // que sube de volumen y de tono con la velocidad. Solo lo oye el jugador local.
  // ---------------------------------------------------------------------------
  const WIND = {};
  const windStart = () => {
    if (!f.isPlayer || WIND.g || !AC || AC.state !== 'running') return;
    try {
      const bus = gameAudioBus || AC.destination;
      const len = AC.sampleRate * 2, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0);
      let b = 0; for (let i = 0; i < len; i++) { b = b * .97 + (Math.random() * 2 - 1) * .07; d[i] = b; }   // ruido grave tipo ráfaga
      const src = AC.createBufferSource(); src.buffer = buf; src.loop = true;
      const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = .55;
      const g = AC.createGain(); g.gain.value = 0;
      src.connect(bp); bp.connect(g); g.connect(bus); src.start();
      Object.assign(WIND, { src, bp, g });
      if (SND && SND.buf && SND.buf.wind_strong) {
        const s2 = AC.createBufferSource(); s2.buffer = SND.buf.wind_strong; s2.loop = true;
        const g2 = AC.createGain(); g2.gain.value = 0; s2.connect(g2); g2.connect(bus); s2.start();
        Object.assign(WIND, { s2, g2 });
      }
      WIND.iv = setInterval(() => { if (!f.alive || !f.action || f.action.name !== 'javiAwaken') windStop(); }, 250);
    } catch (e) { }
  };
  const windSet = k => {
    if (!WIND.g) return;
    const t = AC.currentTime;
    WIND.g.gain.setTargetAtTime(k * .9, t, .08);
    WIND.bp.frequency.setTargetAtTime(380 + k * 1400, t, .12);
    if (WIND.g2) WIND.g2.gain.setTargetAtTime(k * .55, t, .1);
  };
  const windStop = () => {
    if (!WIND.g) return;
    const t = AC.currentTime, src = WIND.src, s2 = WIND.s2;
    WIND.g.gain.setTargetAtTime(0, t, .22); if (WIND.g2) WIND.g2.gain.setTargetAtTime(0, t, .22);
    clearInterval(WIND.iv);
    setTimeout(() => { try { src.stop(); if (s2) s2.stop(); } catch (e) { } }, 1500);
    for (const k of Object.keys(WIND)) delete WIND[k];
  };

  startAction(f, {
    name: 'javiAwaken',
    bbClip: 'ulti_intro',
    bbTime: 0,
    dur: DUR,
    noControl: true,
    armor: true,
    speedMul: 0,
    eyes: false,
    drawn: false,
    hitMap: new Map(),
    sprintPhase: 0,
    yawV: 0,        // velocidad de giro (rad/s): el giro tiene inercia, no es instantáneo
    spd: 0,         // velocidad actual de carrera (sube y baja suave)
    stepN: -1,      // último paso de la animación (para sincronizar polvo y temblor con los pies)
    ghostT: 0,
    stepT: 0,
    arcT: 0,
    flags: {},
    tick(a, t, dt) {
      const once = (k, T) => { if (!a.flags[k] && t >= T) { a.flags[k] = true; return true; } return false; };
      CS.t = t;
      a.eyes = (t >= 2.66 && t < T_SPRINT_END + .06) || t >= T_TIRED_END + .52;

      // =====================================================================
      // FASE 1 (0.00 - 3.40s): ulti_intro — Estiramiento + 2 saltitos + velocista
      // =====================================================================
      if (t < T_INTRO) {
        a.bbClip = 'ulti_intro';
        a.bbTime = t;
        const fr = Math.exp(-12 * dt);
        f.vel.x *= fr; f.vel.z *= fr;

        if (once('hop1', 1.30)) sfx('jump', f.pos, .55);
        if (once('land1', 1.58)) { animeDustRing(f.pos, 7, 1.35, '#8d99a8'); sfx('tsb_step', f.pos, .9); if (f.isPlayer) { G.shake = Math.max(G.shake, .10); G.fovKick = Math.max(G.fovKick, 3); } }
        if (once('hop2', 1.72)) sfx('jump', f.pos, .62);
        if (once('land2', 2.04)) { animeDustRing(f.pos, 8, 1.55, '#8d99a8'); sfx('tsb_step', f.pos, 1.0); sfx('tsb_impact', f.pos, .35); if (f.isPlayer) { G.shake = Math.max(G.shake, .16); G.fovKick = Math.max(G.fovKick, 5); } }

        if (f.spear && !a.drawn && t >= 2.16) {
          a.drawn = true;
          setSpear(f, true);
          sfx('draw', f.pos, .90);
        }
        if (once('whip', 2.36)) {
          sfx('tsb_spin', f.pos, .9);
          animeNeedles(chestOf(f), '#7be9ff', { n: 8, dir: fwd(f.yaw), speed: 13, len: .95, spread: .38, dur: .18 });
          if (f.isPlayer) { camPunch(.35, -1); G.fovKick = Math.max(G.fovKick, 6); }
        }
        if (once('crouch', 2.66)) {
          animeGroundSeal(f.pos, col, 2.8, .60, undefined, { noCrack: true });
          animeDustRing(f.pos, 12, 2.2, '#7b8391');
          sfx('tsb_impact', f.pos, .8); sfx('tsb_charge', f.pos, .9);   // golpe al suelo + carga de poder que sube
          if (f.isPlayer) { camPunch(.5, 1); screenFlash(.07); G.shake = Math.max(G.shake, .26); }
        }
        if (t > 2.66) {
          if (f.isPlayer) {
            const k = clamp((t - 2.66) / .74, 0, 1);
            CAMFX.ca = Math.max(CAMFX.ca, k * .35);              // la imagen se "tensa" mientras carga
            G.shake = Math.max(G.shake, .03 + k * .05);           // retumbo creciente
          }
          if (Math.random() < dt * 24) {
            const ang = rand(0, TAU), r = rand(1.6, 3.2);
            const p0 = new V3(f.pos.x + Math.cos(ang) * r, f.pos.y + rand(.15, 1.2), f.pos.z + Math.sin(ang) * r);
            animeNeedles(p0, col, { n: 1, dir: chestOf(f).sub(p0), speed: 15, len: .85, spread: .1, dur: .14 });
          }
        }
        if (once('z1', 2.80) || once('z2', 2.98) || once('z3', 3.14) || once('z4', 3.30)) {
          const ang = rand(0, TAU), r = rand(1.5, 2.8);
          animeLightning(
            new V3(f.pos.x + Math.cos(ang) * r, f.pos.y + .08, f.pos.z + Math.sin(ang) * r),
            new V3(f.pos.x + Math.cos(ang) * .6, f.pos.y + .65, f.pos.z + Math.sin(ang) * .6),
            col, { dur: .13, segs: 9, thick: .024, branches: 1 }
          );
          sfx(a.flags.z4 ? 'an_thunder' : 'zap', f.pos, a.flags.z4 ? .7 : .58);
          if (f.isPlayer) G.shake = Math.max(G.shake, .10);
        }
        return;
      }

      // =====================================================================
      // FASE 2 (3.40 - 8.40s): ulti_correr (loop) + ulti_impulso (4 impulsos!)
      // =====================================================================
      if (t < T_SPRINT_END) {
        if (once('launch', T_INTRO)) {
          if (f.spear && !a.drawn) { a.drawn = true; setSpear(f, true); }
          animeSlam(f.pos, col, { r: 3.8, shards: 7, needles: 16, fins: 10, dur: .26, noDome: true, noCrack: true });
          animeSpearRibbon(
            () => f.spear && f.spearOut ? (f.model.root.updateMatrixWorld(true), f.spear.localToWorld(new V3(0, 0, 25 * PX))) : null,
            () => f.spear && f.spearOut ? f.spear.localToWorld(new V3(0, 0, 19 * PX)) : null,
            col, 5.05
          );
          sfx('tsb_launch', f.pos, 1.0); sfx('zap', f.pos, .6);
          animeGroundSeal(f.pos, col, 2.4, .5);                                  // cráter con grietas donde arranca
          ringAt(new V3(f.pos.x, f.pos.y + .08, f.pos.z), '#ffffff', 3.6, .3);
          windStart();
          a.spd = 24;   // sale disparado: arranca rápido y se asienta en la velocidad de crucero
          if (f.isPlayer) {
            cam.yaw = f.yaw; cam.pitch = .22;
            camWarp(.75, 1); camPunch(.55, 1); screenFlash(.12);
            G.fovKick = Math.max(G.fovKick, 20); G.shake = Math.max(G.shake, .38); G.linesI = 1;
          }
        }

        // Dirección: el jugador corre hacia donde mira la CÁMARA (mouse / arrastre táctil); en red se respeta el giro recibido.
        if (!f.remote) {
          let wantYaw = f.yaw;
          if (f.isPlayer) wantYaw = cam.yaw;
          else {
            const tg = pickTarget(f);
            if (tg && tg.alive) wantYaw = Math.atan2(tg.pos.x - f.pos.x, tg.pos.z - f.pos.z);
          }
          const maxTurn = 4.6 - clamp(a.spd / 27, 0, 1) * 1.6;               // rad/s
          const wantV = clamp(wrapA(wantYaw - f.yaw) * 7.5, -maxTurn, maxTurn);
          a.yawV += (wantV - a.yawV) * Math.min(1, dt * 9);
          f.yaw += a.yawV * dt;
          if (f.isPlayer) CAMFX.rollV += a.yawV * 6 * dt;                     // la cámara se ladea en las curvas
        }

        const prog = clamp((t - T_INTRO) / 4.8, 0, 1);
        let activeSurge = null;
        for (const sg of SURGES) {
          if (once(sg.id, sg.t0)) {
            if (typeof VFX3D !== 'undefined') VFX3D.sonicCone3D(chestOf(f), fwd(f.yaw), '#7be9ff', { scale: 1.0 + sg.str * .35, dur: .34 });
            sfx('tsb_whoosh', f.pos, .9 + sg.str * .1); sfx('tsb_impact', f.pos, .45 + sg.str * .2); sfx('zap', f.pos, .5);
            if (f.isPlayer) {
              camWarp(sg.str, sg.bank);
              screenFlash(.11 + sg.str * .05);
              G.fovKick = Math.max(G.fovKick, 16 + sg.str * 9);
              G.shake = Math.max(G.shake, .28 + sg.str * .18);
              G.linesI = 1;
            }
          }
          if (t >= sg.t0 && t < sg.t1) activeSurge = sg;
        }

        // Velocidad: curva suave (no lineal), impulso con subida rápida y caída lenta,
        // un poco más lento en curvas cerradas y frenada progresiva al final.
        const sm = k => { const u = clamp(k, 0, 1); return u * u * (3 - 2 * u); };
        const cruise = 14 + 13 * sm(prog);
        let surgeBoost = 0;
        if (activeSurge) {
          const u = clamp((t - activeSurge.t0) / (activeSurge.t1 - activeSurge.t0), 0, 1);
          surgeBoost = activeSurge.bonus * (u < .25 ? sm(u / .25) : 1 - sm((u - .25) / .75) * .6);
        }
        const turnLoss = 1 - Math.min(.22, Math.abs(a.yawV) * .055);
        const tail = 1 - .5 * sm((t - (T_SPRINT_END - .45)) / .45);
        const targetSpd = (cruise + surgeBoost) * turnLoss * tail;
        a.spd += (targetSpd - a.spd) * Math.min(1, dt * (targetSpd > a.spd ? 5 : 2.6));

        // la velocidad sigue la dirección con un poquito de deriva (se siente el peso en las curvas)
        const dir = fwd(f.yaw);
        const grip = Math.min(1, dt * (activeSurge ? 12 : 8));
        f.vel.x += (dir.x * a.spd - f.vel.x) * grip;
        f.vel.z += (dir.z * a.spd - f.vel.z) * grip;

        // Alterna entre clip de impulso y loop de carrera; las piernas van al ritmo de la velocidad real
        if (activeSurge) {
          a.bbClip = 'ulti_impulso';
          a.bbTime = t - activeSurge.t0;
        } else {
          a.bbClip = 'ulti_correr';
          a.sprintPhase += dt * clamp(a.spd / 16, .9, 1.75);
          a.bbTime = a.sprintPhase;
        }

        if (f.isPlayer) {
          G.fovKick = Math.max(G.fovKick, 4 + clamp((a.spd - 14) / 13, 0, 1) * 10 + (activeSurge ? 8.5 : 0));
          G.linesI = Math.max(G.linesI, .42 + prog * .48 + (activeSurge ? .25 : 0));
          // desenfoque de movimiento + lente de velocidad (js/graficos/calidad_post.js, uniform spd)
          a.stepPulse = (a.stepPulse || 0) * Math.exp(-dt * 10);
          CAMFX.spd = Math.max(CAMFX.spd, clamp((a.spd - 8) / 16, 0, 1) * .9 + (activeSurge ? .3 : 0) + a.stepPulse);
        }
        windSet(clamp((a.spd - 6) / 24, 0, 1) + (activeSurge ? .15 : 0));

        // Estelas, afterimages y arcos eléctricos
        a.ghostT += dt;
        const ghostRate = activeSurge ? .042 : (.095 - prog * .042);
        if (a.ghostT >= ghostRate) {
          a.ghostT = 0;
          ghost(f, activeSurge ? '#9beeff' : '#38c8ff', activeSurge ? .44 : .32, .18);
        }
        // Pisadas sincronizadas con los pies de la animación (2 pasos por ciclo de 0.66s)
        const stepN = activeSurge ? Math.floor((t - activeSurge.t0) / .09) + 1000 * (SURGES.indexOf(activeSurge) + 1) : Math.floor(a.sprintPhase / .33);
        if (stepN !== a.stepN) {
          a.stepN = stepN;
          animeDustRing(f.pos, 6, 1.3 + prog * .7, '#8fa3b8');
          animeNeedles(new V3(f.pos.x, f.pos.y + .55, f.pos.z), col, { n: activeSurge ? 4 : 2, dir: dir.clone().negate(), speed: 14 + prog * 8, len: 1.0 + prog * .5, spread: .34, dur: .14 });
          sfx('tsb_step', f.pos, .6 + prog * .35);                               // pisada pesada
          if (f.isPlayer && !activeSurge) {   // cada pisada: golpe en la cámara + pulso de desenfoque, zoom y separación de color
            G.shake = Math.max(G.shake, .035 + prog * .03);
            a.stepPulse = .28 + prog * .12; CAMFX.zoom = Math.max(CAMFX.zoom, .08); CAMFX.ca = Math.max(CAMFX.ca, .12 + prog * .08);
          }
        }
        a.arcT += dt;
        if (a.arcT >= (activeSurge ? .09 : .24 - prog * .10)) {
          a.arcT = 0;
          const a1 = rand(0, TAU), a2 = a1 + rand(1.0, 2.2);
          animeLightning(
            new V3(f.pos.x + Math.cos(a1) * .7, f.pos.y + rand(.25, 1.4), f.pos.z + Math.sin(a1) * .7),
            new V3(f.pos.x + Math.cos(a2) * 1.4, f.pos.y + rand(.20, 1.7), f.pos.z + Math.sin(a2) * 1.4),
            activeSurge ? '#ffffff' : col, { dur: .12, segs: 7, thick: .022, branches: activeSurge ? 1 : 0 }
          );
        }

        // Hitbox frontal activa mientras corre
        const hitRange = activeSurge ? 3.85 : (3.15 + prog * .45);
        for (const g of enemiesOf(f)) {
          if (!g.alive || g.iframes > 0) continue;
          const dx = g.pos.x - f.pos.x, dz = g.pos.z - f.pos.z, dy = Math.abs(g.pos.y - f.pos.y);
          if (dy > 2.3) continue;
          const d = Math.hypot(dx, dz);
          if (d > hitRange) continue;
          const dot = d > 1e-3 ? (dx * dir.x + dz * dir.z) / d : 1;
          if (dot < .18 && d > 1.45) continue;
          const lastT = a.hitMap.get(g) ?? -9;
          if (t - lastT < .42) continue;
          a.hitMap.set(g, t);
          const dmg = activeSurge ? 16 : 12;
          applyHit(f, g, { dmg, kb: activeSurge ? 18 : 14, up: activeSurge ? 6.0 : 4.2, stun: .48, hitstop: .035, shake: activeSurge ? .34 : .24, color: col, dir });
          animeHitFlare(chestOf(g), dir, col, { heavy: true, size: activeSurge ? 1.85 : 1.45, cross: true });
          animeLightning(chestOf(f), chestOf(g), '#7be9ff', { dur: .14, segs: 8, thick: .026, branches: 1 });
          sfx('tsb_impact', g.pos, .9); sfx('zap', g.pos, .5);
        }
        return;
      }

      // =====================================================================
      // FASE 3 (8.40 - 10.60s): ulti_cansado — Frenada derrapando + 3 jadeos
      // =====================================================================
      if (t < T_TIRED_END) {
        const lt = t - T_SPRINT_END;
        a.bbClip = 'ulti_cansado';
        a.bbTime = lt;
        if (lt < .50) {
          if (once('skid', T_SPRINT_END)) {
            animeDustRing(f.pos, 18, 3.4, '#8d99a8');
            sfx('tsb_impact', f.pos, .6); sfx('slide', f.pos, 1.0); sfx('an_debris', f.pos, .5);
            windStop();
            if (f.isPlayer) G.shake = Math.max(G.shake, .22);
          }
          const brk = Math.exp(-6.8 * dt);
          f.vel.x *= brk; f.vel.z *= brk;
          if (Math.random() < dt * 28) {
            emit(f.pos.x + rand(-.4, .4), f.pos.y + .12, f.pos.z + rand(-.4, .4), rand(-1.5, 1.5), rand(.7, 2.0), rand(-1.5, 1.5), '#cbd5e1', rand(.11, .20), .40, -.4, 1);
          }
        } else {
          const fr = Math.exp(-14 * dt);
          f.vel.x *= fr; f.vel.z *= fr;
          if (once('knee', T_SPRINT_END + .83)) {   // cae de rodilla: golpe seco contra el suelo
            sfx('tsb_kneel', f.pos, 1.0); sfx('tsb_spear_plant', f.pos, .5);
            animeDustRing(f.pos, 10, 1.6, '#8d99a8');
            if (f.isPlayer) G.shake = Math.max(G.shake, .14);
          }
          if (once('pant1', T_SPRINT_END + 1.25) || once('pant2', T_SPRINT_END + 1.70) || once('pant3', T_SPRINT_END + 2.10)) {
            const hp = headPos(f), Fy = fwd(f.yaw);
            if (typeof VFX3D !== 'undefined') {
              VFX3D.breathPuff3D(new V3(hp.x + Fy.x * .26, hp.y - .10, hp.z + Fy.z * .26), Fy, { n: 4 });
            }
          }
        }
        return;
      }

      // =====================================================================
      // FASE 4 (10.60 - 12.20s): ulti_serio — Pausa fría -> Serio -> Despertar!
      // =====================================================================
      const st = t - T_TIRED_END;
      a.bbClip = 'ulti_serio';
      a.bbTime = st;
      const fr = Math.exp(-14 * dt);
      f.vel.x *= fr; f.vel.z *= fr;

      if (once('serioCam', T_TIRED_END)) cineCam(T_TIRED_END, DUR, SHOT_SERIO);

      if (once('serious', T_TIRED_END + .52)) {
        f.model.root.updateMatrixWorld(true);
        const hp = headPos(f), Fy = fwd(f.yaw);
        animeEyeGlint(new V3(hp.x + Fy.x * .28, hp.y - .02, hp.z + Fy.z * .28), '#7be9ff', .32);
        sfx('tsb_glint', f.pos, 1.0); sfx('tsb_charge', f.pos, .8);
        if (f.isPlayer) { G.shake = Math.max(G.shake, .20); camPunch(.45, -1); }
      }
      // se yergue rugiendo: la energía se junta hacia él cada vez más rápido (0.64 -> 1.08)
      if (st > .64 && st < 1.10) {
        const k = (st - .64) / .46;
        if (once('roar', T_TIRED_END + .96)) { sfx('tsb_spin', f.pos, 1.0); sfx('tsb_whoosh', f.pos, .6); }
        if (Math.random() < dt * (18 + k * 40)) {
          const ang = rand(0, TAU), r = rand(2.0, 4.2) * (1 - k * .4);
          const p0 = new V3(f.pos.x + Math.cos(ang) * r, f.pos.y + rand(.1, 2.4), f.pos.z + Math.sin(ang) * r);
          animeNeedles(p0, col, { n: 1, dir: chestOf(f).sub(p0), speed: 16 + k * 10, len: .9, spread: .1, dur: .14 });
        }
        if (Math.random() < dt * (4 + k * 10)) {
          const a1 = rand(0, TAU);
          animeLightning(
            new V3(f.pos.x + Math.cos(a1) * .5, f.pos.y + rand(.3, 1.6), f.pos.z + Math.sin(a1) * .5),
            new V3(f.pos.x + Math.cos(a1 + 1.4) * 1.6, f.pos.y + rand(.2, 2.0), f.pos.z + Math.sin(a1 + 1.4) * 1.6),
            col, { dur: .1, segs: 7, thick: .022, branches: 1 });
        }
        if (f.isPlayer) { G.shake = Math.max(G.shake, .04 + k * .10); CAMFX.ca = Math.max(CAMFX.ca, k * .4); }
      }
      if (once('staff', T_TIRED_END + .70)) {   // se impulsa con la lanza: el suelo cede bajo la punta
        const F = fwd(f.yaw), tip = new V3(f.pos.x + F.x * .9, f.pos.y + .05, f.pos.z + F.z * .9);
        animeDustRing(tip, 10, 1.4, '#8d99a8'); sfx('tsb_spear_plant', f.pos, .55); sfx('tsb_step', f.pos, .8);
        if (f.isPlayer) G.shake = Math.max(G.shake, .12);
      }
      if (once('vortexCharge', T_TIRED_END + .64)) {
        if (typeof VFX3D !== 'undefined') VFX3D.vortexCharge3D(f.pos, col, { scale: 1.15, dur: .55 });
      }
      if (once('burst', T_TIRED_END + 1.10)) {
        // ESTALLIDO 3D VOLUMÉTRICO ANIME: domo Fresnel + 4 hélices ascendentes + doble aro + pilar 3D + tajo 3D + rayos!
        if (typeof VFX3D !== 'undefined') {
          VFX3D.awakenBurst3D(f.pos, col, { scale: 1.22, dur: .88 });
          VFX3D.pillar3D(f.pos, col, { height: 18, radius: 1.45, dur: .68 });
          VFX3D.slashArc3D(chestOf(f), f.yaw, '#7be9ff', { scale: 1.55, tilt: -.16, dir: -1, dur: .28 });
        }
        animeGroundSeal(f.pos, col, 4.4, .78, undefined, { noCrack: true });
        animeHitFlare(chestOf(f), new V3(0, 1, 0), '#ffffff', { heavy: true, size: 3.2, cross: true });
        for (let i = 0; i < 6; i++) {
          const ang = i / 6 * TAU + rand(-.3, .3), r = rand(2.2, 5.0);
          const gx = f.pos.x + Math.cos(ang) * r, gz = f.pos.z + Math.sin(ang) * r;
          animeLightning(new V3(gx + rand(-.6, .6), f.pos.y + 12, gz + rand(-.6, .6)), new V3(gx, f.pos.y + .05, gz), i % 2 ? '#ffffff' : col, { dur: .24, segs: 12, thick: .045, branches: 2 });
        }
        sfx('tsb_boom_epic', f.pos, 1.0); sfx('tsb_spear_plant', f.pos, .9); sfx('an_thunder', f.pos, .7);
        if (f.isPlayer) {
          impactFrame(col, .12);
          screenFlash(.22);
          camWarp(.9, -1); camPunch(.8, 1);
          G.fovKick = Math.max(G.fovKick, 16);
          G.shake = Math.max(G.shake, .55);
          G.linesI = 1;
          G.slowT = Math.max(G.slowT, .22);   // un instante en cámara lenta
        }
        for (const g of enemiesOf(f)) {
          if (!g.alive || g.isBoss) continue;
          const dx = g.pos.x - f.pos.x, dz = g.pos.z - f.pos.z, d = Math.hypot(dx, dz);
          if (d < 6.8) {
            const pushDir = d > 1e-3 ? new V3(dx / d, 0, dz / d) : fwd(f.yaw);
            if (g.remote) {
              applyHit(f, g, { dmg: 1, kb: 14, up: 4.8, ragdoll: .70, guardBreak: true, color: col, dir: pushDir });
            } else {
              g.vel.x = pushDir.x * 14; g.vel.z = pushDir.z * 14; g.vel.y = Math.max(g.vel.y, 4.8);
              g.onGround = false; g.blocking = false; startRagdoll(g, .70);
            }
          }
        }
      }
      if (once('flourish', T_TIRED_END + 1.36)) sfx('tsb_spin', f.pos, .8);   // arranca la lanza girándola a la guardia
      if (st >= 1.10) {
        const prevAwak = f.awak; f.awak = Math.max(f.awak, 1);
        updateAura(f, dt, t);
        f.awak = prevAwak;
      }
    },
    onEnd() {
      windStop();
      if (f.spear && !f.spearOut) setSpear(f, true);
      runUlt(f, true);
    },
  });
});
