/* Habilidad 2 del despertar: Ejecutor Fantasma · personaje: redbird · movimiento: rbFantasma
   Se teletransporta detrás de hasta 4 rivales cercanos y a cada uno le marca una X ardiente con dos tajos del visor.
   Al terminar vuelve, se toca el visor y todas las X detonan a la vez.
   Variante de muerte: los marcados con poca vida (más si están quemados) quedan partidos en dos. */
CF.mover('rbFantasma', function (f, o) {
  const COL = RB_COL, MAXR = o.alcance || 22;
  const tgs = enemiesOf(f).filter(g => g.alive && !g.isBoss && Math.hypot(g.pos.x - f.pos.x, g.pos.z - f.pos.z) < MAXR && Math.abs(g.pos.y - f.pos.y) < 6)
    .sort((a, b) => Math.hypot(a.pos.x - f.pos.x, a.pos.z - f.pos.z) - Math.hypot(b.pos.x - f.pos.x, b.pos.z - f.pos.z)).slice(0, 4);
  if (!tgs.length) { return false; }
  if (f.awak > 0) javiSpeak(f, 'skill');
  const PASO = .3;
  const marcas = [], inicio = f.pos.clone();
  f.iframes = Math.max(f.iframes, tgs.length * PASO + 1.6);

  // la X ardiente sigue al rival hasta que detona
  const marcar = g => {
    const grp = new THREE.Group(), geo = new THREE.BoxGeometry(.09, 1.1, .09);
    for (const s of [-1, 1]) { const b = new THREE.Mesh(geo, glowMat(COL, .95)); b.rotation.z = s * .75; grp.add(b); }
    const mk = { g, vivo: true };
    marcas.push(mk);
    addFx(grp, tgs.length * PASO + 2.2, (o2, k) => {
      if (!mk.vivo || !g.alive) { o2.visible = false; return; }
      const c = chestOf(g); o2.position.copy(c).addScaledVector(fwd(g.yaw), .3); o2.rotation.y = g.yaw;
      const s = 1 + Math.sin(G.time * 18) * .12; o2.scale.set(s, s, s);
      if (Math.random() < .3) emit(c.x, c.y, c.z, rand(-1, 1), rand(1, 2.5), rand(-1, 1), '#ff6a2a', .08, .4, -.3);
    }, () => { geo.dispose(); grp.children.forEach(b => b.material.dispose()); });
  };

  const saltar = (g, i) => {
    if (!g.alive) return;
    const desde = chestOf(f).clone();
    const dir = new V3(g.pos.x - f.pos.x, 0, g.pos.z - f.pos.z); if (dir.lengthSq() < .01) dir.copy(fwd(f.yaw)); dir.normalize();
    const q = clampArena(new V3(g.pos.x + dir.x * 1.9, 0, g.pos.z + dir.z * 1.9));   // aparece detrás
    ghost(f, COL, .45, .3);
    f.pos.set(q.x, Math.max(groundAt(q.x, q.z), g.pos.y), q.z); f.vel.set(0, 0, 0); f.yaw = yawTo(f, g);
    ghost(f, COL, .3, .25); slashLine(desde, chestOf(f), COL, .25, .14); sfx('tp', f.pos);
    startAction(f, { name: 'rbFantasma', dur: PASO, bbClip: 'despertar_fantasma_tajo', speedMul: 0, noControl: true, aim: false, eyes: true, armor: true });
    // dos tajos del visor en X
    const c = chestOf(g), R0 = rightOf(f.yaw);
    later(.06, () => { rbOpticLaser(c.clone().addScaledVector(R0, -.7).add(new V3(0, .7, 0)), c.clone().addScaledVector(R0, .7).add(new V3(0, -.7, 0)), .2, COL, .2); rbPlayOpticSfx('snap', c, .8); });
    later(.15, () => { rbOpticLaser(c.clone().addScaledVector(R0, .7).add(new V3(0, .7, 0)), c.clone().addScaledVector(R0, -.7).add(new V3(0, -.7, 0)), .2, '#ffffff', .2); });
    if (applyHit(f, g, { dmg: 3, kb: 0, up: 0, stun: 1.4 + (tgs.length - i) * PASO, otg: true, dir: fwd(f.yaw), color: COL, hitstop: .04, shake: .2 }) === true) rbQuemar(g, 1);
    marcar(g);
  };
  tgs.forEach((g, i) => later(i * PASO, () => { if (f.alive) saltar(g, i); }));

  // vuelve, se toca el visor y todo detona
  later(tgs.length * PASO + .05, () => {
    if (!f.alive) return;
    const cen = tgs.reduce((v, g) => v.add(g.pos), new V3()).multiplyScalar(1 / tgs.length);
    const fuera = new V3(inicio.x - cen.x, 0, inicio.z - cen.z); if (fuera.lengthSq() < .01) fuera.set(0, 0, 1); fuera.normalize();
    const q = clampArena(new V3(cen.x + fuera.x * 5, 0, cen.z + fuera.z * 5));
    ghost(f, COL, .45, .3); f.pos.set(q.x, groundAt(q.x, q.z), q.z); f.vel.set(0, 0, 0); f.yaw = Math.atan2(-fuera.x, -fuera.z);
    ghost(f, COL, .3, .25); sfx('tp', f.pos);
    startAction(f, { name: 'rbFantasmaFin', dur: 1.3, bbClip: 'despertar_fantasma_final', speedMul: 0, noControl: true, eyes: true, armor: true, onNet: rbNetCorte });
    later(.35, () => { animeEyeGlint(rbVisorOrigin(f), '#ffffff', .3); rbPlayOpticSfx('charge', f.pos, 1); });
    later(.62, () => {   // el chasquido de la animación
      if (f.isPlayer) { impactFrame(COL, .1); screenFlash(.18); G.slowT = Math.max(G.slowT || 0, .2); }
      for (const mk of marcas) {
        mk.vivo = false;
        const g = mk.g; if (!g.alive) continue;
        const c = chestOf(g), dir = new V3(g.pos.x - f.pos.x, 0, g.pos.z - f.pos.z).normalize();
        sphereFlash(c, '#ffffff', 1, .14); sphereFlash(c, COL, 2, .3); burst(c, 22, '#ff6a2a', 9, .14, .45, -.1);
        rbPlayOpticSfx('cannon', c, .8);
        if (rbRematar(f, g, dir, 20, { gb: true })) continue;
        if (applyHit(f, g, { dmg: 11, kb: 9, up: 10, ragdoll: 1.1, guardBreak: true, otg: true, dir, color: COL, hitstop: .08, shake: .45 }) === true) rbQuemar(g, 1);
      }
    });
  });
});
