// Sistema de intro de entrada al mundo/partida (después de elegir personaje y entrar al mapa).
// Cada personaje puede registrar su propia escena BBS en INTROS[charId] (clip + apos + cam/camFn + props/VFX).
// Los personajes sin escena BBS propia usan una entrada cinematográfica genérica (barrido de cámara + pose de entrada).
window.CF_COMBATE = window.CF_COMBATE || {};

window.CF_COMBATE.crearIntroEntrada = function crearIntroEntrada(D) {
  'use strict';
  const { V3, clamp, fwd, rightOf, scene, camera, groundAt, citySegment, buildSpear, setSpear,
          burst, animeSlash, animeEyeGlint, sfx, bbSet, javiBBTrack, buildTrack, G, cam, endCamScript } = D;

  const ss = k => { const u = clamp(k, 0, 1); return u * u * (3 - 2 * u); };
  const lerp = (a, b, k) => a + (b - a) * k;

  // Escenas de entrada personalizadas (convertidas desde BBS .dat)
  const INTROS = {
    javi: {
      dur: 2.25,
      clip: 'entrada_mundo',
      grabAt: 1.7,
      apos: [
        [0.0, 0.0, 0.0, -3.844], [0.05, 0.0, 0.0, -3.679], [0.1, 0.0, 0.0, -3.463], [0.15, 0.0, 0.0, -3.205],
        [0.2, 0.0, 0.0, -2.914], [0.25, 0.0, 0.0, -2.597], [0.3, 0.0, 0.0, -2.264], [0.35, 0.0, 0.0, -1.922],
        [0.4, 0.0, 0.0, -1.58], [0.45, 0.0, 0.0, -1.247], [0.5, 0.0, 0.0, -0.93], [0.55, 0.0, 0.0, -0.639],
        [0.6, 0.0, 0.0, -0.381], [0.65, 0.0, 0.0, -0.165], [0.7, 0.0, 0.0, 0.0], [2.25, 0.0, 0.0, 0.0]
      ],
      spear: [
        [0.0, 0.323, 1.081, -0.384, -1.78, 0.0, 0.0], [0.7, 0.323, 1.081, -0.384, -1.78, 0.0, 0.0],
        [0.75, 0.323, 1.081, -0.384, -2.174, 0.0, 0.0], [0.8, 0.329, 1.377, -0.256, -2.726, 0.0, 0.0],
        [0.85, 0.336, 1.823, -0.067, -3.376, 0.0, 0.0], [0.9, 0.345, 2.302, 0.142, -4.064, 0.0, 0.0],
        [0.95, 0.353, 2.698, 0.33, -4.73, 0.0, 0.0], [1.0, 0.359, 2.894, 0.459, -5.108, 0.0, 0.0],
        [1.05, 0.359, 2.715, 0.459, -5.486, 0.0, 0.0], [1.1, 0.359, 2.537, 0.459, -5.864, 0.0, 0.0],
        [1.15, 0.359, 2.358, 0.459, -6.242, 0.0, 0.0], [1.2, 0.359, 2.18, 0.459, -6.621, 0.0, 0.0],
        [1.25, 0.359, 2.001, 0.459, -6.999, 0.0, 0.0], [1.3, 0.359, 1.822, 0.459, -7.377, 0.0, 0.0],
        [1.35, 0.359, 1.644, 0.459, -7.755, 0.0, 0.0], [1.4, 0.359, 1.644, 0.459, -8.133, 0.0, 0.0],
        [1.7, 0.359, 1.644, 0.459, -8.133, 0.0, 0.0]
      ],
      // Cámara orbital 3/4 siempre a >= 3 m de Javi y la lanza (nunca detrás/dentro de su espalda)
      camFn(t, f, outPos, outLook) {
        let ox, oy, oz, ax, ay, az, fov, roll = 0;
        if (t < 0.70) {
          const w = ss(t / 0.70);
          ox = lerp(2.35, 2.95, w); oy = lerp(1.55, 1.42, w); oz = lerp(2.75, 0.85, w);
          ax = lerp(0.12, 0.15, w); ay = lerp(1.18, 1.25, w); az = lerp(-1.55, 0.0, w);
          fov = lerp(46, 44, w); roll = lerp(0.02, 0.05, w);
        } else if (t < 1.70) {
          const w = ss((t - 0.70) / 1.00);
          ox = lerp(2.95, 1.45, w); oy = lerp(1.42, 1.32, w); oz = lerp(0.85, -2.95, w);
          ax = lerp(0.15, 0.12, w); ay = lerp(1.25, 1.42, w); az = lerp(0.0, 0.18, w);
          fov = lerp(44, 42, w); roll = lerp(0.05, 0.03, w);
        } else {
          const w = ss((t - 1.70) / 0.55);
          ox = lerp(1.45, 0.0, w); oy = lerp(1.32, 2.25, w); oz = lerp(-2.95, -4.60, w);
          ax = lerp(0.12, 0.0, w); ay = lerp(1.42, 1.35, w); az = lerp(0.18, 0.50, w);
          fov = lerp(42, 58, w); roll = lerp(0.03, 0.0, w);
        }
        outPos.copy(INTRO.origin).addScaledVector(INTRO.perp, ox).addScaledVector(INTRO.dir, oz);
        outPos.y += oy;
        outLook.copy(INTRO.origin).addScaledVector(INTRO.perp, ax).addScaledVector(INTRO.dir, az);
        outLook.y += ay;
        return { fov, roll };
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
    const spec = INTROS[f.ch.id] || null;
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
        camera.position.copy(_pos);
        camera.up.set(0, 1, 0);
        camera.lookAt(_look);
        if (roll) camera.rotateZ(roll);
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
