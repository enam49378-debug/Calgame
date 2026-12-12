/* Habilidad 3 del despertar: Prisión de Láser · personaje: redbird · movimiento: rbPrision
   Dispara 8 rayos que se clavan alrededor del rival como barrotes de una jaula. La jaula gira y se va cerrando:
   tocar los barrotes quema y empuja hacia adentro. Al final los barrotes se juntan en un anillo a la altura de la cintura
   que corta a todos los que quedaron adentro.
   Variante de muerte: los de adentro con poca vida (más si están quemados) quedan partidos en dos. */
CF.mover('rbPrision', function (f, o) {
  if (f.awak > 0) javiSpeak(f, 'skill');
  const COL = RB_COL, N = 8, R0 = 6.2, R1 = .9, T_ARMA = .35, T_CIERRE = 1.9, DUR = 2.5;
  const tg = findTarget(f, o.alcance || 24), F = fwd(f.yaw);
  const C = clampArena(tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 9, 0, f.pos.z + F.z * 9)); C.y = groundAt(C.x, C.z);
  const grp = new THREE.Group(), geo = new THREE.BoxGeometry(.22, 6, .22), coreGeo = new THREE.BoxGeometry(.08, 6, .08), barras = [];
  for (let i = 0; i < N; i++) {
    const b = new THREE.Group(), m1 = new THREE.Mesh(geo, glowMat(COL, .7)), m2 = new THREE.Mesh(coreGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    b.add(m1, m2); b.visible = false; grp.add(b); barras.push(b);
  }
  scene.add(grp);
  let giro = 0, tocT = 0, cerrado = false, ultimoR = R0;
  const radio = t => t < T_ARMA ? R0 : R0 + (R1 - R0) * Math.pow(clamp((t - T_ARMA) / (T_CIERRE - T_ARMA), 0, 1), 1.6);
  const limpiar = () => { scene.remove(grp); geo.dispose(); coreGeo.dispose(); barras.forEach(b => b.children.forEach(m => m.material.dispose())); };
  warnCircle(C, R0, COL, T_CIERRE);

  startAction(f, {
    name: 'rbPrision', bbClip: 'despertar_prision', bbStart: 0, dur: DUR, eyes: true, aim: true, noControl: true, speedMul: 0, armor: true,
    onNet: rbNetCorte,
    start() { rbPlayOpticSfx('charge', f.pos, 1); animeEyeGlint(rbVisorOrigin(f), COL, .28); },
    tick(a, t, dt) {
      f.vel.x *= .6; f.vel.z *= .6;
      f.yaw = angLerp(f.yaw, Math.atan2(C.x - f.pos.x, C.z - f.pos.z), Math.min(1, dt * 10));
      const r = radio(t); giro += dt * (1.2 + (1 - r / R0) * 3.5);
      // los barrotes caen uno por uno, disparados desde el visor
      for (let i = 0; i < N; i++) {
        const an = i / N * TAU + giro, b = barras[i];
        b.position.set(C.x + Math.sin(an) * r, C.y + 3, C.z + Math.cos(an) * r);
        const s = 1 + Math.sin(t * 40 + i) * .15; b.scale.set(s, 1, s);
        if (!b.visible && t >= i / N * T_ARMA) {
          b.visible = true;
          const pie = new V3(b.position.x, C.y, b.position.z);
          rbOpticLaser(rbVisorOrigin(f), pie, .2, COL, .16); crackDecal(new V3(pie.x, C.y + .02, pie.z), 1); burst(pie, 8, '#ff6a2a', 6, .12, .3);
          if (i % 2 === 0) rbPlayOpticSfx('snap', pie, .7);
        }
      }
      if (!cerrado && t < T_CIERRE) {
        // los de adentro no pueden salir: tocar un barrote quema y empuja hacia el centro
        tocT -= dt;
        for (const g of enemiesOf(f)) {
          if (!g.alive || g.iframes > 0) continue;
          const dx = g.pos.x - C.x, dz = g.pos.z - C.z, d = Math.hypot(dx, dz);
          if (d > ultimoR + .6 || Math.abs(g.pos.y - C.y) > 4) continue;
          if (d > r - .45) {
            const adentro = new V3(-dx, 0, -dz).normalize();
            if (!g.remote) { g.pos.x = C.x + dx / (d || 1) * Math.max(.2, r - .5); g.pos.z = C.z + dz / (d || 1) * Math.max(.2, r - .5); }
            if (tocT <= 0 && applyHit(f, g, { dmg: 1.5, kb: 3, up: 0, stun: .35, dir: adentro, color: COL, hitstop: .02, shake: .12 }) === true) rbQuemar(g, 1);
          }
        }
        if (tocT <= 0) tocT = .3;
        if (involvesPlayerNear(f)) G.shake = Math.max(G.shake, .08 + (1 - r / R0) * .15);
      }
      ultimoR = r;
      // cierre: los barrotes se juntan en un anillo a la altura de la cintura y cortan
      if (!cerrado && t >= T_CIERRE + .02) {   // el tirón del brazo en la animación (1.92)
        cerrado = true;
        grp.visible = false;
        const y = C.y + 1.05;
        for (let i = 0; i < N; i++) {
          const a1 = i / N * TAU + giro, a2 = (i + 1) / N * TAU + giro, RR = 2.4;
          rbOpticLaser(new V3(C.x + Math.sin(a1) * RR, y, C.z + Math.cos(a1) * RR), new V3(C.x + Math.sin(a2) * RR, y, C.z + Math.cos(a2) * RR), .34, i % 2 ? '#ffffff' : COL, .32);
        }
        ringAt(new V3(C.x, y, C.z), COL, 4.5, .4); ringAt(new V3(C.x, y, C.z), '#ffffff', 3, .3);
        lightColumn(C, COL, 24, { r: 2, dur: .55 });
        rbScorchCrater(C, COL, 3.8);
        rbPlayOpticSfx('cannon', C, 1); sfx('an_shing', C, 1);
        if (f.isPlayer) { impactFrame(COL, .1); screenFlash(.18); G.slowT = Math.max(G.slowT || 0, .18); }
        for (const g of enemiesOf(f)) {
          if (!g.alive) continue;
          const dx = g.pos.x - C.x, dz = g.pos.z - C.z;
          if (Math.hypot(dx, dz) > 2.6 + (g.hitR || 0) || Math.abs(g.pos.y - C.y) > 3) continue;
          const dir = Math.hypot(dx, dz) > .05 ? new V3(dx, 0, dz).normalize() : fwd(f.yaw);
          if (rbRematar(f, g, dir, 22, { gb: true })) continue;
          if (applyHit(f, g, { dmg: 15, kb: 5, up: 12, ragdoll: 1.2, guardBreak: true, otg: true, dir, color: COL, hitstop: .1, shake: .55 }) === true) rbQuemar(g, 2);
        }
      }
    },
    onEnd: limpiar,
  });
});
