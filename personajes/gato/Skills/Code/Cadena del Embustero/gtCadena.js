/* Despertar 3: Cadena del Embustero · personaje: gato · movimiento: gtCadena
   Lanza una cadena mágica dorada, atrapa al rival y lo arrastra hasta él. Le da un golpecito en la frente,
   hace una reverencia burlona... y el rival estalla en energía verde. La cadena no se puede bloquear.
   Remate (vida baja): en vez de estallar, se cristaliza y se rompe en pedazos. */
const _gtEslabon = new THREE.BoxGeometry(1, 1, 1); _gtEslabon.userData.shared = true;
CF.mover('gtCadena', function (f, o) {
  const col = o.color || GT_COL, NL = 22;
  gtSacar(f);
  let tg = null, desde = null, fallo = false, rem = false, punta = null, cad = null;
  const mano = () => front(f, .7, 1.35);
  const soltar = () => { if (tg && !tg.remote && tg.cineLock === f) grabVictimRelease(f, tg); };
  const crearCadena = () => {
    cad = new THREE.InstancedMesh(_gtEslabon, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), NL);
    cad.frustumCulled = false;
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    addFx(cad, 1.3, (m, k) => {
      const a = mano(), b = punta || a;
      const len = a.distanceTo(b), d = b.clone().sub(a);
      const yaw = Math.atan2(d.x, d.z), pitch = -Math.atan2(d.y, Math.hypot(d.x, d.z));
      for (let i = 0; i < NL; i++) {
        const u = (i + .5) / NL, p = a.clone().lerp(b, u);
        p.y += Math.sin(u * Math.PI) * Math.sin(G.time * 30 + i) * .05;
        e.set(pitch, yaw, i % 2 ? Math.PI / 2 : 0, 'YXZ'); q.setFromEuler(e);
        const s = Math.max(.01, len / NL);
        M.compose(p, q, new V3(.12, .2, s * .95)); m.setMatrixAt(i, M);
        c.set(i % 2 ? GT_ORO : '#d4a017'); m.setColorAt(i, c);
      }
      m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
      if (Math.random() < .5) emit(b.x, b.y, b.z, 0, rand(0, .8), 0, Math.random() < .5 ? col : GT_ORO, .08, .3, 0, 1);
    }, () => { const m = cad; m.material.dispose(); m.dispose && m.dispose(); });
  };

  startAction(f, {
    name: 'gtCadena', bbClip: 'a3_cadena', bbStart: 0, dur: 1.7, aim: true, noControl: true, speedMul: 0, armor: true,
    onNet: gtNetCristal,
    steps: [
      { at: .16, fn: () => {
        const F = fwd(f.yaw);
        tg = findTarget(f, o.alcance || 20);
        if (tg) { const d = new V3(tg.pos.x - f.pos.x, 0, tg.pos.z - f.pos.z); if (d.length() > (o.alcance || 20) || d.normalize().dot(F) < .5 || tg.cineLock || tg.isBoss) tg = null; }
        crearCadena();
        try { sfx('zap', f.pos, .8); sfx('swing', f.pos, .6); } catch (e) { }
        if (!tg) {
          fallo = true; const a = mano(), b = a.clone().addScaledVector(F, 14);
          addFx(new THREE.Object3D(), .45, (x, k) => { punta = a.clone().lerp(b, k < .5 ? k * 2 : 2 - k * 2); }, null);
          f.action && (f.action.dur = .62); return;
        }
        desde = tg.pos.clone();
        punta = chestOf(tg);
        gtHitMarca(f, tg, { dmg: o.dmgCadena || 3, kb: 0, up: 0, stun: 1.6, guardBreak: true, color: col, hitstop: .06, shake: .2, noRC: true, dir: F.clone().negate() }, 1, o.remate || 22);
        if (!tg.remote) grabVictimStart(f, tg, 'a3_cadena_victima', 2);
        gtGolpe(punta, false); ringAt(punta, GT_ORO, 1.2, .3, 'face', f.yaw);
      } },
      { at: 1.00, fn: () => {
        if (fallo || !tg || !tg.alive) return;
        // golpecito en la frente
        const hp = chestOf(tg).add(new V3(0, .55, 0));
        sphereFlash(hp, '#ffffff', .5, .1); sphereFlash(hp, col, .9, .25); ringAt(hp, col, .9, .25, 'face', f.yaw);
        try { sfx('tsb_glint', hp, .9); } catch (e) { }
        punta = null;
      } },
      { at: 1.34, fn: () => {
        if (fallo || !tg || !tg.alive) return;
        soltar();
        const F = fwd(f.yaw), c = chestOf(tg);
        if (gtRematar(f, tg, F, o.remate || 22, { gb: true })) { rem = true; return; }
        applyHit(f, tg, { dmg: o.dmg || 12, kb: 16, up: 9, ragdoll: 1.4, guardBreak: true, dir: F, color: col, hitstop: .14, shake: .7, sound: 'boom' });
        gtImpacto(c, 1.1); gtFragmentos(c, 22, 6, { dur: 1.2 });
        sphereFlash(c, col, 2.4, .3); ringAt(c, GT_ORO, 2.6, .35, 'face', f.yaw);
        try { sfx('an_explosion', c, .9); } catch (e) { }
      } },
    ],
    tick: (a, t) => {
      if (fallo || !tg || !tg.alive || t < .16) return;
      // el rival brilla cada vez más antes de estallar
      if (t > 1.0 && t < 1.34 && Math.random() < .6) { const c = chestOf(tg); emit(c.x + rand(-.4, .4), c.y + rand(-.6, .6), c.z + rand(-.4, .4), 0, rand(.5, 1.5), 0, Math.random() < .5 ? col : '#ffffff', rand(.07, .12), .3, 0, 1); }
      if (t < 1.0 && punta) punta = chestOf(tg);
    },
    postPose: (a, t) => {
      if (fallo || !tg || !tg.alive || t < .16 || t >= 1.34 || rem) return;
      gtVicT(tg, t);
      // tira de la cadena: lo arrastra hasta quedar delante
      const k = t < .42 ? 0 : Math.min(1, (t - .42) / .44), e = 1 - Math.pow(1 - k, 3);
      const fin = front(f, 1.35, 0); fin.y = groundAt(fin.x, fin.z, f.pos.y + 1);
      const p = desde.clone().lerp(fin, e); p.y += Math.sin(e * Math.PI) * .8;
      gtSujetar(tg, p, Math.atan2(f.pos.x - tg.pos.x, f.pos.z - tg.pos.z));
    },
    onEnd: soltar,
  });
});
