/* Habilidad 2: Picada de Halcón · personaje: sekza · movimiento: sekPicada
   Marca el piso donde está el rival (o adelante), despega de un aletazo, sube encogida y cae en picada de cabeza:
   el impacto rompe la guardia y lanza a todos por el aire. Tiempos = animación h2_picada (1.3 s). */
CF.mover('sekPicada', function (f, o) {
  const yaw = aimYawFor(f), F = fwd(yaw), R = o.r || 3.2;
  const tg = sekPresa(f, o.range || 18, yaw, 1.2);
  const ini = f.pos.clone();
  const dst = tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 9, f.pos.y, f.pos.z + F.z * 9);
  dst.y = groundAt(dst.x, dst.z, dst.y + 2);
  const T_DESPEGA = .22, T_CAE = .88;
  let marca = null;

  startAction(f, {
    name: 'sekPicada', bbClip: 'h2_picada', bbStart: 0, dur: 1.3, aim: false, noControl: true, speedMul: 0, armor: true,
    steps: [
      { at: .04, fn: () => {
        // marca en el piso: un anillo que se cierra
        const mat = new THREE.MeshBasicMaterial({ color: SEK_ROJO, transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
        marca = new THREE.Mesh(new THREE.RingGeometry(R * .9, R, 40), mat); marca.rotation.x = -Math.PI / 2; marca.position.set(dst.x, dst.y + .06, dst.z);
        addFx(marca, T_CAE, (m, k) => { m.scale.setScalar(1.4 - k * .4); mat.opacity = .35 + .45 * Math.abs(Math.sin(k * 18)); }, () => { marca.geometry.dispose(); mat.dispose(); });
      } },
      { at: T_DESPEGA, fn: () => { ringAt(new V3(ini.x, ini.y + .1, ini.z), SEK_COL, 2.4, .4); burst(new V3(ini.x, ini.y + .3, ini.z), 14, SEK_PLUMA, 7, .07, .4, -.1); try { sfx('tsb_whoosh', f.pos, 1); } catch (e) { } } },
      { at: .6, fn: () => { try { sfx('whoosh', f.pos, 1.1); } catch (e) { } } },
      { at: T_CAE, fn: () => {
        const c = new V3(dst.x, dst.y + .2, dst.z);
        ringAt(c, SEK_COL, R * 1.3, .5); ringAt(c, '#ffffff', R, .35); sphereFlash(new V3(c.x, c.y + .6, c.z), SEK_COL, R * .7, .22);
        burst(c, 26, SEK_COL, 10, .12, .5, -.2); burst(c, 12, SEK_PLUMA, 8, .08, .5, -.1); sekImpacto(new V3(c.x, c.y + 1, c.z), 1.1);
        try { sfx('tsb_boom_epic', c, .9); sfx('boom', c, .7); } catch (e) { }
        if (f.isPlayer) G.shake = Math.max(G.shake || 0, .55);
        if (!f.remote) hitArea(f, new V3(c.x, c.y + .8, c.z), R, { dmg: o.dmg || 9, kb: 9, up: 12, ragdoll: 1, guardBreak: true, color: SEK_COL, hitstop: .1, shake: .5, set: new Set() });
      } },
    ],
    onEnd: () => { f.alasAnim = null; },
    tick: (a, t, dt) => {
      sekAlas(f, t, [[.1, .55, 'flyup'], [.55, .9, 'dive'], [.9, 1.15, 'flap']]);
      if (f.remote || t < T_DESPEGA || t > T_CAE) return;
      // vuelo: sube hasta 7 m y cae en picada (acelerando) sobre la marca
      const u = (t - T_DESPEGA) / (T_CAE - T_DESPEGA), sube = .55;
      const h = u < sube ? 7 * Math.sin(u / sube * Math.PI / 2) : 7 * (1 - Math.pow((u - sube) / (1 - sube), 2));
      const k = u < sube ? u * .35 / sube : .35 + .65 * Math.pow((u - sube) / (1 - sube), 1.6);
      f.pos.set(ini.x + (dst.x - ini.x) * k, ini.y + (dst.y - ini.y) * k + h, ini.z + (dst.z - ini.z) * k);
      f.vel.set(0, 0, 0); f.onGround = false;
      f.yaw = Math.atan2(dst.x - ini.x, dst.z - ini.z) || f.yaw;
      if (u > sube && Math.random() < .9) emit(f.pos.x, f.pos.y + 1, f.pos.z, rand(-.5, .5), 3, rand(-.5, .5), Math.random() < .5 ? SEK_PLUMA : SEK_COL, rand(.07, .12), .3, 0, 1);
    },
  });
});
