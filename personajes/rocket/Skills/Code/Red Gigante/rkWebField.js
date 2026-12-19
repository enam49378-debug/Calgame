/* Habilidad (Despertar · Chara): Juicio de Cuchillos  ·  personaje: rocket  ·  movimiento: rkWebField
   Invoca 8 Cuchillos Reales 3D flotando en círculo alrededor del rival; tras un destello se clavan todos hacia el centro.
   Lógica Battlegrounds: quien queda dentro del círculo al aparecer queda CLAVADO en el sitio (no puede escapar);
   el que estaba afuera puede esquivarlo. Al clavarse lo levanta para seguir el combo. */
CF.mover('rkWebField', function (f, o) {
  const COL = '#ff1133';
  const tg = findTarget(f, 16), F = fwd(f.yaw);
  const C = clampArena(tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 7.5, 0, f.pos.z + F.z * 7.5), 2);
  C.y = groundAt(C.x, C.z);
  startAction(f, {
    name: 'rkWebField', bbClip: 'despertar_red', dur: .72, speedMul: .22, aim: true, eyes: true,
    steps: [{ at: .22, fn: () => {
      const R = o.r || 5.2, N = 8;
      ringAt(new V3(C.x, C.y + .1, C.z), COL, R, .85, 'flat');
      popText(new V3(C.x, C.y + 2.4, C.z), '=)', COL, 24);
      sfx('draw', C, .9);

      // 8 Cuchillos Reales 3D flotando apuntando hacia el centro
      for (let i = 0; i < N; i++) {
        const an = i * TAU / N;
        const sx = C.x + Math.cos(an) * R, sz = C.z + Math.sin(an) * R, sy = C.y + 1.55;
        const knife = typeof buildKnife === 'function' ? buildKnife(.95) : new THREE.Mesh(new THREE.BoxGeometry(.18, .18, 1.1), glowMat(COL, .95));
        knife.position.set(sx, sy, sz);
        knife.lookAt(C.x, C.y + 1.1, C.z);
        addFx(knife, .95, (mesh, k) => {
          if (k < .48) {
            // Flotan cargando energía roja
            mesh.position.set(sx, sy + Math.sin(k * 30 + i) * .12, sz);
          } else {
            // Se lanzan todos a la vez hacia el centro
            const u = clamp((k - .48) / .24, 0, 1);
            const e = u * u * u;
            mesh.position.set(sx + (C.x - sx) * e, sy + (C.y + 1.1 - sy) * e, sz + (C.z - sz) * e);
            if (k > .78) mesh.scale.setScalar(Math.max(.01, 1 - (k - .78) / .22));
          }
        });
      }

      // Los que quedan dentro del círculo quedan clavados hasta el impacto
      for (const g of enemiesOf(f)) {
        if (!g.alive || g.cineLock || g.isBoss || Math.hypot(g.pos.x - C.x, g.pos.z - C.z) > R || Math.abs(g.pos.y - C.y) > 3.2) continue;
        if (!g.remote) { if (g.action) endAction(g); g.blocking = false; g.stun = Math.max(g.stun || 0, .75); g.vel.set(0, g.vel.y, 0); }
        ringAt(new V3(g.pos.x, g.pos.y + .1, g.pos.z), COL, 1.1, .6, 'flat');
      }
      // Impacto coordinado cuando se clavan todos los cuchillos
      later(.55, () => {
        if (G.state !== 'play') return;
        const mid = new V3(C.x, C.y + 1.2, C.z);
        for (let i = 0; i < 4; i++) {
          const an = i * Math.PI / 4;
          slashLine(
            new V3(C.x + Math.cos(an) * R * .85, C.y + 1.2, C.z + Math.sin(an) * R * .85),
            new V3(C.x - Math.cos(an) * R * .85, C.y + 1.2, C.z - Math.sin(an) * R * .85),
            COL, .32, .26
          );
        }
        ringAt(mid, COL, R * 1.1, .45, 'face');
        ringAt(new V3(C.x, C.y + .12, C.z), '#ffffff', R, .38, 'flat');
        impactStar(mid, COL, 3.4, .32);
        burst(mid, 32, COL, 11, .16, .55, 0);
        sfx('hit', C, 1.0);
        for (const g of enemiesOf(f)) {
          if (g.alive && Math.hypot(g.pos.x - C.x, g.pos.z - C.z) < R && Math.abs(g.pos.y - C.y) < 3.2) {
            const pull = new V3(C.x - g.pos.x, 0, C.z - g.pos.z);
            if (pull.length() > .1) pull.normalize();
            applyHit(f, g, { dmg: o.dmg || 9.5, stun: .9, kb: 1.5, up: 8, guardBreak: true, dir: pull, color: COL, hitstop: .09, shake: .4 });
          }
        }
      });
    } }],
  });
});
