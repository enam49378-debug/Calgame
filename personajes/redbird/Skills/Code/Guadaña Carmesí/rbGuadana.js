/* Habilidad 1 del despertar: Guadaña Carmesí · personaje: redbird · movimiento: rbGuadana
   Carga un instante y gira sobre sí mismo con un láser gigante a la altura del pecho: dos vueltas completas.
   La primera quema y empuja poco; la segunda es más gruesa, rompe guardias y lanza. Debajo de la punta quedan surcos ardientes.
   Variante de muerte: a quien tenga poca vida (más si está quemado) lo parte en dos al pasar. */
CF.mover('rbGuadana', function (f, o) {
  if (f.awak > 0) javiSpeak(f, 'skill');
  const COL = RB_COL, R = o.radio || 12, T0 = .42, VUELTA = .5;
  const golpeados = [new Set(), new Set()];
  let grp = null, outer = null, core = null, ang0 = f.yaw, prevAng = null, surcoT = 0;
  const limpiar = () => {
    if (!grp) return;
    scene.remove(grp); grp.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); }); grp = null;
  };
  startAction(f, {
    name: 'rbGuadana', bbClip: 'despertar_guadana', bbStart: 0, dur: 1.62,
    eyes: true, armor: true, noControl: true, lockYaw: true, speedMul: 0,
    onNet: rbNetCorte,
    start() {
      rbPlayOpticSfx('charge', f.pos, 1); animeEyeGlint(rbVisorOrigin(f), COL, .3);
      warnCircle(new V3(f.pos.x, groundAt(f.pos.x, f.pos.z) + .05, f.pos.z), R, COL, T0 + .1);
      ang0 = f.yaw;
    },
    tick(a, t, dt) {
      f.vel.x *= .6; f.vel.z *= .6;
      const org = rbVisorOrigin(f);
      if (t < T0) {   // carga: chispas que entran al visor
        const an = rand(0, TAU);
        emit(org.x + Math.cos(an) * 1.4, org.y + rand(-.5, .5), org.z + Math.sin(an) * 1.4, -Math.cos(an) * 7, rand(-1, 1), -Math.sin(an) * 7, COL, .16, .2, 0, 0);
        return;
      }
      const u = (t - T0) / VUELTA;
      if (u >= 2) { if (grp) grp.visible = false; return; }
      const vuelta = u < 1 ? 0 : 1;
      if (!grp) {
        grp = new THREE.Group();
        outer = new THREE.Mesh(new THREE.BoxGeometry(.9, .9, R), glowMat(COL, .62));
        core = new THREE.Mesh(new THREE.BoxGeometry(.36, .36, R), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        outer.position.z = core.position.z = R / 2; grp.add(outer, core); scene.add(grp);
        rbPlayOpticSfx('beam', f.pos, 1); sfx('an_shing', f.pos, .9);
        if (f.isPlayer) { G.fovKick = Math.max(G.fovKick || 0, 8); G.shake = Math.max(G.shake, .3); }
      }
      const ang = ang0 - u * TAU;   // gira en sentido horario
      f.yaw = ang;
      const y = org.y - .3;
      grp.visible = true; grp.position.set(f.pos.x, y, f.pos.z); grp.rotation.set(0, ang, 0);
      const grueso = (vuelta ? 1.55 : 1) * (1 + Math.sin(t * 60) * .12);
      outer.scale.set(grueso, grueso, 1); core.scale.set(grueso, grueso, 1);
      if (involvesPlayerNear(f)) G.shake = Math.max(G.shake, vuelta ? .22 : .14);
      // surcos ardientes debajo del láser
      surcoT -= dt;
      if (surcoT <= 0) {
        surcoT = .03;
        const d = rand(2.5, R), p = new V3(f.pos.x + Math.sin(ang) * d, f.pos.y, f.pos.z + Math.cos(ang) * d);
        rbSurco(f, p, COL);
        emit(p.x, y, p.z, rand(-3, 3), rand(1, 4), rand(-3, 3), '#ff6a2a', .2, .3, .5);
      }
      // golpes: los que quedaron dentro del ángulo que barrió este cuadro
      if (prevAng != null) {
        const barrido = ang - prevAng;
        for (const g of enemiesOf(f)) {
          if (!g.alive || golpeados[vuelta].has(g)) continue;
          const dx = g.pos.x - f.pos.x, dz = g.pos.z - f.pos.z, dist = Math.hypot(dx, dz);
          if (dist > R + (g.hitR || 0) + .4 || Math.abs(chestOf(g).y - y) > 1.9) continue;
          const rel = wrapA(Math.atan2(dx, dz) - prevAng);
          if (rel > 0 || rel < barrido - .05) continue;
          golpeados[vuelta].add(g);
          const dir = new V3(dx, 0, dz).normalize();
          rbGolpe(chestOf(g), !!vuelta);
          if (rbRematar(f, g, dir, 20, { gb: true })) continue;
          const r = applyHit(f, g, vuelta
            ? { dmg: 9, kb: 15, up: 7, ragdoll: .9, stun: .7, guardBreak: true, dir, color: COL, hitstop: .07, shake: .4 }
            : { dmg: 6, kb: 2.5, up: 1.5, stun: .75, dir, color: COL, hitstop: .05, shake: .25 });
          if (r === true) rbQuemar(g, 1);
        }
      }
      prevAng = ang;
    },
    onEnd: limpiar,
  });
});
