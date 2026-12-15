// Sistema de intro de entrada al mundo/partida (después de elegir personaje y entrar al mapa).
// Cada personaje puede registrar su propia escena BBS en INTROS[charId] (clip + apos + cam/camFn + props/VFX).
// Los personajes sin escena BBS propia usan una entrada cinematográfica genérica (barrido de cámara + pose de entrada).
window.CF_COMBATE = window.CF_COMBATE || {};

window.CF_COMBATE.crearIntroEntrada = function crearIntroEntrada(D) {
  'use strict';
  const { V3, clamp, fwd, rightOf, scene, camera, groundAt, citySegment, buildSpear, setSpear,
          burst, animeSlash, animeEyeGlint, sfx, bbSet, javiBBTrack, buildTrack, G, cam, endCamScript,
          animeGroundSeal, animeDustRing, animeLightning, ringAt, camPunch, screenFlash, CAMFX } = D;

  const ss = k => { const u = clamp(k, 0, 1); return u * u * (3 - 2 * u); };
  const lerp = (a, b, k) => a + (b - a) * k;

  // Escenas de entrada personalizadas (convertidas desde BBS .dat)
  const INTROS = {
    // Javicubito: entrada estilo pelea anime (3.2s). Animación: entrada_mundo (tools/autor_javi_habilidades_anime.py)
    //   0.00-0.30 su lanza cae del cielo y se clava   0.30-0.78 Javi cae del cielo
    //   0.78 aterrizaje de superhéroe (cráter)   1.18 levanta la mirada   1.30-1.58 camina hasta la lanza
    //   1.62 la arranca y la gira   2.20 guardia con pisotón   2.75-3.20 la cámara queda detrás para jugar
    javi: {
      dur: 3.2,
      clip: 'entrada_mundo',
      grabAt: 1.62,
      // [t, x (derecha), y (altura sobre el suelo), z (adelante)]
      apos: (() => {
        const r = [[0, 0, 16, 0], [0.30, 0, 16, 0]];
        for (let i = 1; i <= 12; i++) { const u = i / 12; r.push([0.30 + 0.48 * u, 0, 16 * (1 - u * u), 0]); }   // cae acelerando
        r.push([1.30, 0, 0, 0]);
        for (let i = 1; i <= 6; i++) { const u = i / 6; r.push([1.30 + 0.28 * u, 0, 0, 0.85 * (u * u * (3 - 2 * u))]); }   // camina hasta la lanza
        r.push([3.2, 0, 0, 0.85]);
        return r;
      })(),
      // lanza suelta: [t, x, y, z, rotX (inclinación, + = punta abajo), rotY, rotZ]
      spear: (() => {
        const X = 0.12, Y = 1.04, Z = 1.6, RX = 1.35;
        const dy = -Math.sin(RX), dz = Math.cos(RX), L = 13;
        const r = [];
        for (let i = 0; i <= 6; i++) { const u = i / 6, k = 1 - u; r.push([0.30 * u, X, Y - dy * L * k, Z - dz * L * k, RX, 0, 0]); }   // cae en línea recta
        for (let i = 1; i <= 24; i++) { const t = 0.30 + i * 0.05; r.push([t, X, Y, Z, RX + 0.12 * Math.sin((t - 0.30) * 42) * Math.exp(-(t - 0.30) * 5), 0, 0]); }   // vibra clavada
        r.push([1.62, X, Y, Z, RX, 0, 0]);
        return r;
      })(),
      events: [
        { t: 0.30, fn(f, I, fx) {   // la lanza se clava
          const p = fx.at(0.12, 0, 1.6);
          fx.seal(p, 2.6, .6); fx.dust(p, 14, 2.6); fx.ring(p, '#7ef6ff', 3.2, .35);
          fx.bolt(fx.at(0.12, 9, 1.0), p); fx.sfx('tsb_impact', p, 1); fx.sfx('tsb_spear_plant', p, .9); fx.sfx('an_thunder', p, .5);
          fx.hit(.35, .3, 6);
        } },
        { t: 0.40, fn(f, I, fx) { fx.sfx('an_meteor', f.pos, .7); } },   // Javi cayendo
        { t: 0.78, fn(f, I, fx) {   // aterrizaje de superhéroe
          const p = fx.at(0, 0, 0);
          fx.seal(p, 3.4, .8); fx.dust(p, 20, 3.4); fx.ring(p, '#ffffff', 4.2, .32); fx.ring(p, f.ch.color || '#3fa9ff', 5.4, .45);
          fx.sfx('tsb_kneel', p, 1); fx.sfx('tsb_impact', p, .9); fx.sfx('an_debris', p, .7);
          fx.hit(.55, .45, 10); fx.flash(.12);
        } },
        { t: 1.18, fn(f, I, fx) {   // mirada
          fx.glint(f); fx.sfx('tsb_glint', f.pos, .9); fx.hit(.2, .15, 0);
        } },
        { t: 1.66, fn(f, I, fx) { fx.dust(fx.at(0.12, 0, 1.6), 10, 1.6); fx.sfx('tsb_spear_plant', f.pos, .6); } },   // la arranca: tierra
        { t: 1.80, fn(f, I, fx) { fx.sfx('tsb_spin', f.pos, .9); } },
        { t: 2.20, fn(f, I, fx) {   // guardia con pisotón
          fx.dust(f.pos, 10, 1.8); fx.sfx('tsb_impact', f.pos, .6); fx.sfx('an_shing', f.pos, .7);
          fx.slash(f); fx.hit(.3, .3, 5);
        } },
      ],
      camFn(t, f, outPos, outLook) {
        const P = f.pos, O = INTRO.origin;
        const put = (x, y, z) => outPos.copy(O).addScaledVector(INTRO.perp, x).addScaledVector(INTRO.dir, z).setY(O.y + y);
        const look = (x, y, z) => outLook.copy(O).addScaledVector(INTRO.perp, x).addScaledVector(INTRO.dir, z).setY(O.y + y);
        if (t < 0.46) {          // plano bajo y abierto: baja con la lanza desde el cielo y se queda en el impacto
          const w = ss(t / 0.32);
          put(3.6, 0.45, 5.6); look(0.12, lerp(7.5, 0.9, w), lerp(0.4, 1.6, w));
          return { fov: 56, roll: 0.02 };
        }
        if (t < 0.80) {          // sube a buscar a Javi cayendo del cielo y baja con él
          const w = ss((t - 0.46) / 0.34);
          put(lerp(3.6, 3.2, w), lerp(0.45, 0.4, w), lerp(5.6, 4.8, w)); look(0.05, Math.max(0.9, P.y - O.y + 1.0), lerp(1.4, 0.3, w));
          return { fov: lerp(56, 52, w), roll: 0.02 };
        }
        if (t < 1.30) {          // aterrizaje: plano bajo de 3/4, se acerca despacio
          const w = ss((t - 0.80) / 0.50);
          put(lerp(2.8, 2.5, w), 0.4, lerp(3.9, 3.5, w)); look(0, lerp(0.75, 1.0, w), 0.2);
          return { fov: lerp(48, 44, w), roll: -0.03 };
        }
        if (t < 1.62) {          // se levanta y camina: travelling lateral
          const w = ss((t - 1.30) / 0.32);
          const z = P.clone().sub(O).dot(INTRO.dir);
          put(4.2, 1.1, z + 0.4); look(0, lerp(1.0, 1.25, w), z + 0.5);
          return { fov: 46, roll: 0 };
        }
        if (t < 2.22) {          // arranca y gira la lanza: plano del otro lado, contrapicado
          const w = ss((t - 1.62) / 0.60);
          put(lerp(-3.3, -3.0, w), 0.7, lerp(4.0, 4.2, w)); look(0, lerp(1.5, 1.25, w), 0.9);
          return { fov: lerp(48, 45, w), roll: 0.02 };
        }
        if (t < 2.75) {          // guardia: plano heroico de frente que se acerca
          const w = ss((t - 2.22) / 0.53);
          put(lerp(1.4, 1.1, w), lerp(1.0, 1.2, w), lerp(5.0, 4.5, w)); look(0, 1.2, 0.9);
          return { fov: lerp(46, 42, w), roll: 0 };
        }
        // rodea a Javi hasta quedar detrás, en la posición de la cámara de juego
        const w = ss((t - 2.75) / 0.45), pitch = 0.22;
        const dG = cam.dist * Math.cos(pitch), hG = 1.7 + Math.sin(pitch) * cam.dist;
        const a0 = Math.atan2(1.1, 4.5 - 0.9), a = a0 + (Math.PI - a0) * w;
        const r = lerp(Math.hypot(1.1, 3.6), dG, w);
        const z0 = P.clone().sub(O).dot(INTRO.dir);
        put(Math.sin(a) * r, lerp(1.2, hG, w), z0 + Math.cos(a) * r); look(0, lerp(1.25, 1.7, w), z0);
        return { fov: lerp(42, cam.fov || 70, w), roll: 0 };
      }
    },

    // ItzUkyo (ukyo): convertida de f:\descargas de go\Entradaepica.dat (camera exacta + pose con back_out)
    ukyo: {
      dur: 3.05,
      clip: 'entrada_mundo',
      drawAt: 0.78,
      climaxAt: 1.25,
      // 0..2.45s: plano lateral-frontal exacto de Entradaepica.dat (x=-2.972, y=1.503, z=-0.560, yaw=79.96°, pitch=8.70°, fov=40)
      // 2.45..3.05s: barrido suave hacia la espalda siguiendo el giro de regreso del cuerpo
      camFn(t, f, outPos, outLook) {
        if (t < 2.45) {
          const zoom = ss(clamp(t / 1.35, 0, 1));
          const ox = lerp(-3.05, -2.78, zoom), oy = lerp(1.52, 1.46, zoom), oz = lerp(-0.58, -0.46, zoom);
          const yw = 79.96 * Math.PI / 180, pt = 8.70 * Math.PI / 180, cp = Math.cos(pt);
          outPos.copy(INTRO.origin).addScaledVector(INTRO.perp, ox).addScaledVector(INTRO.dir, oz);
          outPos.y += oy;
          outLook.copy(outPos).addScaledVector(INTRO.dir, Math.cos(yw) * cp).addScaledVector(INTRO.perp, Math.sin(yw) * cp);
          outLook.y -= Math.sin(pt);
          return { fov: lerp(42, 37, zoom), roll: 0 };
        }
        const w = ss((t - 2.45) / 0.60);
        const r0 = 2.82, r1 = 4.55;
        const th = lerp(-1.735, -Math.PI, w); // orbita suave desde lado izquierdo (-2.78, -0.46) hacia espalda (0, -4.55)
        const rad = lerp(r0, r1, w);
        const ox = Math.sin(th) * rad;
        const oz = Math.cos(th) * rad;
        const oy = lerp(1.46, 2.28, w);
        outPos.copy(INTRO.origin).addScaledVector(INTRO.perp, ox).addScaledVector(INTRO.dir, oz);
        outPos.y += oy;
        outLook.copy(INTRO.origin).addScaledVector(INTRO.dir, lerp(0.0, 0.45, w));
        outLook.y += lerp(1.02, 1.35, w);
        return { fov: lerp(37, 58, w), roll: 0 };
      }
    }
  };

  const INTRO = {
    on: false,
    f: null,
    spec: null,
    t: 0,
    dur: 0,
    origin: new V3(),
    dir: new V3(0, 0, 1),
    perp: new V3(1, 0, 0),
    yaw: 0,
    prevFov: 60,
    grabbed: false,
    drawn: false,
    climaxed: false,
    spearMesh: null,
    prevHudVis: false
  };

  function sampleRows(K, t) {
    let i = 0;
    while (i < K.length - 2 && t >= K[i + 1][0]) i++;
    const a = K[i], b = K[Math.min(i + 1, K.length - 1)];
    const u = b[0] > a[0] ? clamp((t - a[0]) / (b[0] - a[0]), 0, 1) : 0;
    return [a, b, u];
  }

  function lerpIdx(a, b, u, j) { return a[j] + (b[j] - a[j]) * u; }

  function localToWorld(x, y, z, out) {
    out.copy(INTRO.origin)
      .addScaledVector(INTRO.perp, x)
      .addScaledVector(INTRO.dir, z);
    out.y = groundAt(out.x, out.z) + y;
    return out;
  }

  function disposeProp() {
    if (!INTRO.spearMesh) return;
    try {
      scene.remove(INTRO.spearMesh);
      INTRO.spearMesh.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (Array.isArray(o.material)) o.material.forEach(m => m.dispose());
          else o.material.dispose();
        }
      });
    } catch (e) { }
    INTRO.spearMesh = null;
  }

  function introStop() {
    if (!INTRO.on) { disposeProp(); return; }
    const f = INTRO.f;
    INTRO.on = false;
    disposeProp();
    if (f) {
      f.choreTrack = null;
      f.choreTime = 0;
      f.anim.bbR6 = false;
      f.pos.copy(INTRO.origin);
      f.pos.y = groundAt(f.pos.x, f.pos.z);
      f.vel.set(0, 0, 0);
      f.yaw = INTRO.yaw;
      if (f.spear) { f.spear.visible = true; setSpear(f, true); }
      f.iframes = Math.max(f.iframes, 0.8);
    }
    if (G.camScript && G.camScript._intro) endCamScript();
    cam.fov = INTRO.prevFov || 60;
    camera.fov = cam.fov;
    camera.updateProjectionMatrix();
    cam.yaw = INTRO.yaw;
    cam.pitch = 0.22;
    document.body.classList.remove('cine');
    INTRO.f = null;
    INTRO.spec = null;
  }

  function introStart(f) {
    if (!f || !f.isPlayer || G.viewer) return;
    introStop();
    // skin del juego con entrada propia (Ali): reemplaza la escena del personaje
    const skc = f.model && f.model.skinModelo && window.CF_SKM_COMPORT && CF_SKM_COMPORT[f.model.skinModelo];
    const skIntro = skc && skc.clip ? skc.clip('entrada_mundo', f.ch.id) : null;
    const spec = skIntro ? null : (INTROS[f.ch.id] || null);
    INTRO.skin = skIntro;
    INTRO.on = true;
    INTRO.f = f;
    INTRO.spec = spec;
    INTRO.t = 0;
    INTRO.yaw = f.yaw;
    INTRO.origin.copy(f.pos);
    INTRO.origin.y = groundAt(f.pos.x, f.pos.z);
    INTRO.dir.copy(fwd(f.yaw));
    INTRO.perp.copy(rightOf(f.yaw));
    INTRO.prevFov = cam.fov || 60;
    INTRO.grabbed = false;
    INTRO.evDone = new Set();
    INTRO.drawn = false;
    INTRO.climaxed = false;

    if (spec) {
      INTRO.dur = spec.dur;
      const tr = javiBBTrack(spec.clip, f.ch.id);
      if (tr) {
        f.choreTrack = tr;
        f.choreTime = 0;
        f.anim.bbR6 = true;
      }
      // Si tiene lanza suelta en la escena, ocultar la del personaje hasta grabAt (sin lanza duplicada)
      if (spec.spear && f.spear) {
        setSpear(f, false);
        f.spear.visible = false;
        const sp = buildSpear();
        sp.rotation.order = 'YXZ';   // primero el rumbo del personaje, después la inclinación de la lanza
        scene.add(sp);
        INTRO.spearMesh = sp;
      } else if (spec.drawAt != null && f.spear) {
        setSpear(f, false);
        f.spear.visible = true;
      }
      // Posición inicial del recorrido
      if (spec.apos && spec.apos.length) {
        const a0 = spec.apos[0];
        localToWorld(a0[1], a0[2], a0[3], f.pos);
      }
    } else if (skIntro) {
      INTRO.dur = skIntro.clip.length;
      f.choreTrack = skIntro.track;
      f.choreTime = 0;
      f.anim.bbR6 = true;
    } else {
      // Intro genérica para personajes sin animación BBS propia todavía
      const bb = bbSet(f.ch.id);
      const menuClip = bb && (bb.entrada_mundo || bb.entrada_menu || bb.lucimiento);
      INTRO.dur = menuClip ? Math.min(1.6, Math.max(1.0, menuClip.length)) : 1.15;
      if (menuClip) {
        const clipName = bb.entrada_mundo ? 'entrada_mundo' : bb.entrada_menu ? 'entrada_menu' : 'lucimiento';
        f.choreTrack = javiBBTrack(clipName, f.ch.id);
        f.choreTime = 0;
        f.anim.bbR6 = true;
      } else if (f.ch.intro) {
        f.choreTrack = buildTrack(f.ch.intro);
        f.choreTime = 0;
        f.anim.bbR6 = false;
      }
    }

    f.vel.set(0, 0, 0);
    f.iframes = Math.max(f.iframes, INTRO.dur + 0.8);
    document.body.classList.add('cine');

    const _pos = new V3(), _look = new V3();
    G.camScript = {
      _intro: true,
      fn() {
        if (!INTRO.on || !INTRO.f) return false;
        const t = INTRO.t;
        let wantFov = 55, roll = 0;
        if (INTRO.spec && INTRO.spec.camFn) {
          const res = INTRO.spec.camFn(t, INTRO.f, _pos, _look);
          if (res) { wantFov = res.fov || 55; roll = res.roll || 0; }
        } else if (INTRO.spec && INTRO.spec.cam && INTRO.spec.cam.length) {
          const [a, b, u] = sampleRows(INTRO.spec.cam, t);
          const L = j => lerpIdx(a, b, u, j);
          const yw = L(4) * Math.PI / 180, pt = L(5) * Math.PI / 180, cp = Math.cos(pt);
          _pos.copy(INTRO.origin)
            .addScaledVector(INTRO.perp, L(1))
            .addScaledVector(INTRO.dir, L(3));
          _pos.y += L(2);
          _look.copy(_pos)
            .addScaledVector(INTRO.dir, Math.cos(yw) * cp)
            .addScaledVector(INTRO.perp, Math.sin(yw) * cp);
          _look.y -= Math.sin(pt);
          roll = L(6) * Math.PI / 180;
          wantFov = L(7) || 55;
        } else {
          // Cámara genérica: barrido suave de frente/costado hacia atrás del personaje
          const k = clamp(t / Math.max(0.1, INTRO.dur), 0, 1);
          const ez = 1 - Math.pow(1 - k, 3);
          const ang = (1 - ez) * 2.55;
          const dist = 3.8 + ez * 2.4;
          const h = 1.45 + ez * 1.15;
          const ca = Math.cos(ang), sa = Math.sin(ang);
          _pos.copy(INTRO.f.pos)
            .addScaledVector(INTRO.dir, -ca * dist)
            .addScaledVector(INTRO.perp, sa * dist);
          _pos.y += h;
          _look.copy(INTRO.f.pos);
          _look.y += 1.35;
          wantFov = 46 + ez * 14;
        }
        // Evitar hundirse bajo el terreno o quedar tapado detrás de muros de la ciudad
        const floorY = groundAt(_pos.x, _pos.z, INTRO.origin.y + 1.8) + 0.35;
        if (_pos.y < floorY) _pos.y = floorY;
        if (typeof citySegment === 'function') {
          const wt = citySegment(_look, _pos, 0.25, true);
          if (wt < 1) _pos.lerpVectors(_look, _pos, Math.max(0.28, wt - 0.08));
        }
        // temblor y golpe de FOV (la cámara normal no corre mientras hay guion)
        if (G.shake > 0) { const s = G.shake * .3; _pos.x += (Math.random() - .5) * 2 * s; _pos.y += (Math.random() - .5) * 2 * s; _pos.z += (Math.random() - .5) * 2 * s; G.shake = Math.max(0, G.shake - 1 / 60 * 2.2); }
        if (G.fovKick > 0) { wantFov += G.fovKick; G.fovKick = Math.max(0, G.fovKick - 13 / 60); }
        camera.position.copy(_pos);
        camera.up.set(0, 1, 0);
        camera.lookAt(_look);
        if (roll || (CAMFX && CAMFX.roll)) camera.rotateZ(roll + (CAMFX ? CAMFX.roll : 0));
        if (CAMFX && CAMFX.zoom) wantFov *= 1 - CAMFX.zoom * .1;
        wantFov = clamp(wantFov, 18, 95);
        cam.fov = wantFov;
        camera.fov = wantFov;
        camera.updateProjectionMatrix();
        return true;
      },
      cleanup() {
        document.body.classList.remove('cine');
      }
    };
  }

  // pequeño kit de efectos para los `events` de cada escena (coordenadas locales: x derecha, y altura, z adelante)
  const FX = {
    at: (x, y, z) => localToWorld(x, y, z, new V3()),
    seal: (p, r, d) => { try { animeGroundSeal && animeGroundSeal(p, (INTRO.f && INTRO.f.ch.color) || '#3fa9ff', r, d); } catch (e) { } },
    dust: (p, n, r) => { try { animeDustRing && animeDustRing(p, n, r, '#8d99a8'); } catch (e) { } },
    ring: (p, col, r, d) => { try { ringAt && ringAt(new V3(p.x, p.y + .08, p.z), col, r, d); } catch (e) { } },
    bolt: (a, b) => { try { animeLightning && animeLightning(a, b, '#9ef9ff', { dur: .2, segs: 10, thick: .045, branches: 2 }); } catch (e) { } },
    sfx: (k, p, v) => sfx(k, p, v),
    hit: (shake, punch, fov) => { G.shake = Math.max(G.shake || 0, shake); if (punch && camPunch) camPunch(punch, 1); if (fov) G.fovKick = Math.max(G.fovKick || 0, fov); },
    flash: k => { try { screenFlash && screenFlash(k); } catch (e) { } },
    glint: f => { if (typeof animeEyeGlint === 'function') animeEyeGlint(f.pos.clone().add(new V3(0, 1.62, 0)).addScaledVector(INTRO.dir, 0.25), '#8cf6ff', 0.4); },
    slash: f => { if (typeof animeSlash === 'function') animeSlash(f, f.ch.color || '#3fa9ff', { r: 2.1, w: 0.5, len: 2.6, tilt: -0.6, dur: 0.24 }); },
  };

  function introTick(dt) {
    if (!INTRO.on) return false;
    const f = INTRO.f;
    if (!f || !f.alive || G.state !== 'play' || G.over || G.paused) {
      if (G.state !== 'play' || G.over || !f || !f.alive) introStop();
      return INTRO.on;
    }
    INTRO.t += dt;
    f.iframes = Math.max(f.iframes, 0.5);
    f.yaw = INTRO.yaw;
    f.vel.set(0, 0, 0);

    const spec = INTRO.spec;
    if (f.choreTrack) {
      const bb = spec && bbSet(f.ch.id);
      const clipLen = bb && bb[spec.clip] ? bb[spec.clip].length : INTRO.dur;
      f.choreTime = Math.min(INTRO.t, clipLen);
      if (INTRO.skin && INTRO.skin.clip.ojos) f.skmOjosAnim = { v: INTRO.skin.clip.ojos(f.choreTime), at: performance.now() };
    }

    if (spec && spec.apos && spec.apos.length) {
      const [a, b, u] = sampleRows(spec.apos, INTRO.t);
      localToWorld(lerpIdx(a, b, u, 1), lerpIdx(a, b, u, 2), lerpIdx(a, b, u, 3), f.pos);
    }

    // Lanza de Javi en el mundo hasta el momento de atraparla
    if (spec && spec.spear) {
      if (!INTRO.grabbed && INTRO.t >= spec.grabAt) {
        INTRO.grabbed = true;
        disposeProp();
        if (f.spear) f.spear.visible = true;
        setSpear(f, true);
        sfx('draw', f.pos, 0.9);
        if (typeof animeSlash === 'function') animeSlash(f, f.ch.color || '#3fa9ff', { r: 2.0, w: 0.45, len: 2.4, tilt: -0.9, dur: 0.24 });
        burst(f.pos.clone().add(new V3(0, 1.4, 0)), f.ch.color || '#3fa9ff', 14, 5, 0.35);
      } else if (INTRO.spearMesh && !INTRO.grabbed) {
        const [a, b, u] = sampleRows(spec.spear, INTRO.t);
        const sp = INTRO.spearMesh;
        sp.position.copy(INTRO.origin)
          .addScaledVector(INTRO.perp, lerpIdx(a, b, u, 1))
          .addScaledVector(INTRO.dir, lerpIdx(a, b, u, 3));
        sp.position.y = groundAt(sp.position.x, sp.position.z, INTRO.origin.y + 1.5) + lerpIdx(a, b, u, 2);
        sp.rotation.set(lerpIdx(a, b, u, 4), INTRO.yaw + lerpIdx(a, b, u, 5), lerpIdx(a, b, u, 6));
      }
    }

    // ItzUkyo: desenfunde de espada + destello carmesí en el clímax de Entradaepica.dat
    if (spec && spec.drawAt != null && !INTRO.drawn && INTRO.t >= spec.drawAt) {
      INTRO.drawn = true;
      if (f.spear) f.spear.visible = true;
      setSpear(f, true);
      sfx('draw', f.pos, 0.95);
      if (typeof animeSlash === 'function') animeSlash(f, f.ch.color || '#e0263a', { r: 1.9, w: 0.48, len: 2.5, tilt: -0.75, dur: 0.26 });
      burst(f.pos.clone().add(new V3(0, 1.35, 0)), '#ff7a2e', 14, 5.5, 0.38);
    }
    if (spec && spec.climaxAt != null && !INTRO.climaxed && INTRO.t >= spec.climaxAt) {
      INTRO.climaxed = true;
      sfx('swing', f.pos, 0.85);
      const eyePos = f.pos.clone().add(new V3(0, 1.65, 0)).addScaledVector(INTRO.perp, -0.18).addScaledVector(INTRO.dir, 0.12);
      if (typeof animeEyeGlint === 'function') animeEyeGlint(eyePos, '#ff3048', 0.55);
      if (typeof animeSlash === 'function') animeSlash(f, '#ff7a2e', { r: 2.3, w: 0.55, len: 2.8, tilt: 0.65, y: 1.45, dur: 0.3 });
      burst(f.pos.clone().add(new V3(0, 1.45, 0)), '#e0263a', 18, 6.2, 0.45);
    }

    // eventos de la escena (efectos y sonidos en momentos exactos)
    if (spec && spec.events) {
      for (let i = 0; i < spec.events.length; i++) {
        const ev = spec.events[i];
        if (INTRO.evDone.has(i) || INTRO.t < ev.t) continue;
        INTRO.evDone.add(i);
        try { ev.fn(f, INTRO, FX); } catch (e) { }
      }
    }

    if (INTRO.t >= INTRO.dur) {
      introStop();
      return false;
    }
    return true;
  }

  function introActive() { return INTRO.on; }

  // Permitir saltar la intro con Espacio
  addEventListener('keydown', e => {
    if (INTRO.on && !e.repeat && (e.code === 'Space' || e.code === 'Escape')) {
      if (e.code === 'Space') { e.preventDefault(); introStop(); }
    }
  });

  return { INTRO, INTROS, introStart, introTick, introStop, introActive };
};
