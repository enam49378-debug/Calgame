/* Despertar 4: Yggdrasil · personaje: gato · movimiento: gtYggdrasil
   Alza el tridente y lo clava en el suelo: detrás de él crece el árbol del mundo hecho de luz y, bajo cada rival
   cercano, brotan raíces que lo atrapan y lo levantan. Al abrir los brazos las raíces aprietan y estallan.
   Remate (vida baja): los atrapados se cristalizan y se rompen. */
const _gtRaizGeo = new THREE.BoxGeometry(1, 1, 1); _gtRaizGeo.userData.shared = true;
CF.mover('gtYggdrasil', function (f, o) {
  const col = o.color || GT_COL, RADIO = o.radio || 15, T_CLAVA = .94, T_APRIETA = 1.84, DUR = 2.6;
  gtEquipar(f, 'tridente');
  const local = !!f.isPlayer;
  let presos = [], arbol = null, raices = [];
  const matR = new THREE.MeshBasicMaterial({ color: '#2a3b1c' }), matV = glowMat(col, .9);
  const soltarTodos = () => { for (const g of presos) if (!g.remote && g.cineLock === f) grabVictimRelease(f, g); };
  const raizEn = (g) => {
    const base = g.pos.clone(); base.y = groundAt(base.x, base.z, base.y + 1);
    const grp = new THREE.Group(); grp.position.copy(base);
    const tiras = [];
    for (let i = 0; i < 6; i++) {
      const an = i / 6 * TAU, piv = new THREE.Group();
      piv.position.set(Math.cos(an) * .95, 0, Math.sin(an) * .95); piv.rotation.y = -an + Math.PI / 2;
      const r = new THREE.Mesh(_gtRaizGeo, matR); r.scale.set(.32, 2.6, .32); r.position.y = 1.3; piv.add(r);
      const v = new THREE.Mesh(_gtRaizGeo, matV); v.scale.set(.1, 2.5, .36); v.position.y = 1.3; piv.add(v);
      grp.add(piv); tiras.push(piv);
    }
    const h = { grp, tiras, g, base };
    addFx(grp, T_APRIETA - T_CLAVA + .5, (obj, k) => {
      const tt = k * (T_APRIETA - T_CLAVA + .5), crece = Math.min(1, tt / .3), aprieta = Math.min(1, Math.max(0, (tt - .3) / .5));
      for (const p of tiras) { p.scale.y = Math.max(.01, crece); p.rotation.x = -.15 - aprieta * .45 + Math.sin(G.time * 9 + p.id) * .04; }
      if (tt > T_APRIETA - T_CLAVA) obj.visible = false;
    }, null);
    raices.push(h);
    burst(new V3(base.x, base.y + .2, base.z), 14, '#3a2a1a', 5, .15, .5, -.3);
    gtFragmentos(new V3(base.x, base.y + .1, base.z), 8, 3, { dur: .7 });
  };
  const crearArbol = () => {
    const B = fwd(f.yaw).negate(), p = new V3(f.pos.x + B.x * 3.2, groundAt(f.pos.x, f.pos.z, f.pos.y + 1), f.pos.z + B.z * 3.2);
    arbol = new THREE.Group(); arbol.position.copy(p);
    const tronco = new THREE.Mesh(_gtRaizGeo, glowMat(col, .55)); tronco.scale.set(1.3, 16, 1.3); tronco.position.y = 8; arbol.add(tronco);
    const nucleo = new THREE.Mesh(_gtRaizGeo, new THREE.MeshBasicMaterial({ color: '#d8ffe8', toneMapped: false })); nucleo.scale.set(.45, 16, .45); nucleo.position.y = 8; arbol.add(nucleo);
    const ramas = [];
    for (let i = 0; i < 9; i++) {
      const piv = new THREE.Group(), an = i / 9 * TAU + rand(-.2, .2);
      piv.position.y = 9 + (i % 3) * 2.2; piv.rotation.y = an;
      const r = new THREE.Mesh(_gtRaizGeo, glowMat(i % 2 ? GT_ORO : col, .5)); r.scale.set(.45, .45, 6 - (i % 3)); r.position.z = r.scale.z / 2; piv.add(r);
      piv.rotation.x = -.35 - (i % 3) * .15; arbol.add(piv); ramas.push(piv);
    }
    arbol.userData.ramas = ramas;
    scene.add(arbol);
    let last = G.time;
    addFx(new THREE.Object3D(), DUR - T_CLAVA + .5, (x, k) => {
      const dt = Math.min(.05, G.time - last); last = G.time;
      const tt = k * (DUR - T_CLAVA + .5), crece = 1 - Math.pow(1 - Math.min(1, tt / .7), 3), fade = tt > DUR - T_CLAVA ? 1 - (tt - (DUR - T_CLAVA)) / .5 : 1;
      arbol.scale.set(Math.max(.01, fade), Math.max(.01, crece), Math.max(.01, fade));
      for (const r of ramas) r.scale.z = Math.max(.01, crece);
      arbol.traverse(n => { if (n.material && n.material.opacity != null && n.material.transparent) n.material.opacity = .55 * fade; });
      if (Math.random() < dt * 40 * fade) { const an = rand(0, TAU), rr = rand(1, 6), y = rand(9, 15); emit(p.x + Math.cos(an) * rr, p.y + y, p.z + Math.sin(an) * rr, rand(-.5, .5), rand(-1.5, -.4), rand(-.5, .5), Math.random() < .4 ? GT_ORO : col, rand(.08, .14), rand(.6, 1.1), .2, 1); }
    }, () => { if (arbol) { scene.remove(arbol); arbol.traverse(n => { if (n.material && n.material !== matR) n.material.dispose(); }); arbol = null; } });
  };

  startAction(f, {
    name: 'gtYggdrasil', bbClip: 'a4_yggdrasil', bbStart: 0, dur: DUR, aim: true, noControl: true, speedMul: 0, armor: true,
    onNet: gtNetCristal,
    start: () => { f.iframes = Math.max(f.iframes, DUR); },
    steps: [
      { at: .4, fn: () => { try { sfx('an_elec_charge', f.pos, .8); } catch (e) { } } },
      { at: T_CLAVA, fn: () => {
        const p = front(f, 1.2, 0); p.y = groundAt(p.x, p.z, f.pos.y + 1);
        gtImpacto(new V3(p.x, p.y + .8, p.z), 1);
        ringAt(new V3(p.x, p.y + .1, p.z), col, RADIO * .6, .7, 'flat'); ringAt(new V3(p.x, p.y + .1, p.z), GT_ORO, RADIO * .35, .5, 'flat');
        try { crackDecal(p, 4); sfx('heavy', p, 1); sfx('an_explosion', p, .7); } catch (e) { }
        if (local) { G.shake = Math.max(G.shake || 0, .6); G.fovKick = Math.max(G.fovKick || 0, 6); }
        crearArbol();
        presos = enemiesOf(f).filter(g => g.alive && !g.isBoss && dist2d(f, g) < RADIO).sort((a, b) => dist2d(f, a) - dist2d(f, b)).slice(0, o.max || 6);
        for (const g of presos) {
          raizEn(g);
          gtHitMarca(f, g, { dmg: o.dmgRaiz || 4, kb: 0, up: 0, stun: 1.6, guardBreak: true, color: col, hitstop: .04, shake: .2, noRC: true, dir: new V3(g.pos.x - f.pos.x, 0, g.pos.z - f.pos.z).normalize() }, 1, o.remate || 24);
          if (!g.remote) grabVictimStart(f, g, 'a4_raices_victima', 1.8);
        }
      } },
      { at: T_APRIETA, fn: () => {
        if (local) { G.shake = Math.max(G.shake || 0, .8); G.slowT = Math.max(G.slowT || 0, .1); }
        try { VFXTSB.impactFrames(col); sfx('boom', f.pos, 1); } catch (e) { }
        soltarTodos();
        for (const h of raices) {
          const g = h.g, c = new V3(h.base.x, h.base.y + 1.4, h.base.z);
          gtFragmentos(c, 22, 6, { dur: 1.3 }); sphereFlash(c, col, 1.8, .25);
          if (!g.alive) continue;
          const D = new V3(g.pos.x - f.pos.x, 0, g.pos.z - f.pos.z); if (D.lengthSq() < 1e-4) D.copy(fwd(f.yaw)); D.normalize();
          if (gtRematar(f, g, D, o.remate || 24, { gb: true })) continue;
          applyHit(f, g, { dmg: o.dmg || 16, kb: 6, up: 11, ragdoll: 1.6, guardBreak: true, dir: D, color: col, hitstop: .12, shake: .6, sound: 'heavy' });
          gtGolpe(c, true);
        }
      } },
    ],
    postPose: (a, t) => {
      if (t < T_CLAVA || t >= T_APRIETA) return;
      const k = Math.min(1, (t - T_CLAVA) / .35);
      for (const h of raices) if (h.g.alive) gtVicT(h.g, t), gtSujetar(h.g, new V3(h.base.x + Math.sin(G.time * 23) * .04, h.base.y + k * 1.3, h.base.z), null);
    },
    onEnd: () => { soltarTodos(); if (f.spear) f.spear.visible = true; later(.8, () => { matR.dispose(); matV.dispose(); }); },
  });
});
