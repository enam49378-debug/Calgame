/* Despertar 1: Lluvia de Tridentes · personaje: gato · movimiento: gtLluvia
   Seis ilusiones de cristal aparecen en círculo alrededor del rival y le lanzan sus tridentes una tras otra
   (cada uno deja una Marca del Engaño). Cierra el verdadero con un lanzamiento que revienta el piso.
   Remate (vida baja): el último tridente lo cristaliza. */
CF.mover('gtLluvia', function (f, o) {
  const col = o.color || GT_COL, N = o.n || 6, R = o.radio || 5;
  gtEquipar(f, 'tridente');
  let centro = null, tg = null; const ilus = [];
  const objetivo = () => tg && tg.alive ? chestOf(tg) : centro.clone().add(new V3(0, 1.1, 0));
  const steps = [{ at: .22, fn: () => {
    tg = findTarget(f, o.alcance || 24);
    if (tg && dist2d(f, tg) > (o.alcance || 24)) tg = null;
    centro = tg ? tg.pos.clone() : front(f, 9, 0); centro.y = groundAt(centro.x, centro.z, centro.y + 1);
    for (let i = 0; i < N; i++) {
      const an = i / N * TAU + rand(-.1, .1), p = new V3(centro.x + Math.cos(an) * R, 0, centro.z + Math.sin(an) * R);
      p.y = groundAt(p.x, p.z, centro.y + 2);
      ilus.push(gtIlusion(f, p, Math.atan2(centro.x - p.x, centro.z - p.z), 1.3, { op: .6 }));
      burst(new V3(p.x, p.y + 1, p.z), 8, GT_GLOW, 4, .1, .3, -.1);
    }
    ringAt(new V3(centro.x, centro.y + .08, centro.z), GT_ORO, R, .5, 'flat');
    try { sfx('tp', centro, 1); } catch (e) { }
  } }];
  for (let i = 0; i < N; i++) steps.push({ at: .34 + i * .08, fn: () => {
    const h = ilus[i]; if (!h || !h.vivo) return;
    const a = new V3(h.pos.x, h.pos.y + 1.6, h.pos.z), b = objetivo();
    try { sfx('swing', a, .5); } catch (e) { }
    gtTridenteVuela(a, b, .13, (p) => {
      gtGolpe(p, false);
      if (!f.remote) for (const g of enemiesOf(f)) if (g.alive && chestOf(g).distanceTo(p) < 1.9 + (g.hitR || 0))
        gtHitMarca(f, g, { dmg: o.dmgIlusion || 3, kb: 0, up: 0, stun: .7, guardBreak: i >= N - 2, color: col, hitstop: .04, shake: .15, noRC: true, dir: new V3(g.pos.x - h.pos.x, 0, g.pos.z - h.pos.z).normalize() }, 1, o.remate || 20);
    }, { escala: 1.1 });
    later(.12, () => h.romper(3));
  } });
  steps.push({ at: 1.08, fn: () => {
    if (!centro) return;
    const a = front(f, .6, 1.7), b = objetivo(), D = new V3(b.x - a.x, 0, b.z - a.z).normalize();
    if (f.spear) f.spear.visible = false;
    try { sfx('swing', f.pos, 1); sfx('zap', f.pos, .6); } catch (e) { }
    gtTridenteVuela(a, b, Math.max(.08, a.distanceTo(b) / 65), (p) => {
      const gp = new V3(p.x, groundAt(p.x, p.z, p.y), p.z);
      gtImpacto(p, 1.2);
      ringAt(new V3(gp.x, gp.y + .1, gp.z), col, 4, .45, 'flat'); ringAt(new V3(gp.x, gp.y + .1, gp.z), GT_ORO, 2.5, .35, 'flat');
      gtFragmentos(new V3(gp.x, gp.y + .3, gp.z), 30, 7, { dur: 1.4 });
      try { crackDecal(gp, 3); sfx('an_explosion', gp, .8); } catch (e) { }
      if (!f.remote) for (const g of enemiesOf(f)) {
        if (!g.alive || chestOf(g).distanceTo(p) > 3.2 + (g.hitR || 0)) continue;
        if (gtRematar(f, g, D, o.remate || 20, { gb: true })) continue;
        applyHit(f, g, { dmg: o.dmg || 9, kb: 12, up: 8, ragdoll: 1.2, guardBreak: true, dir: D, color: col, hitstop: .12, shake: .6, sound: 'heavy' });
      }
      later(.15, () => { if (f.spear) { f.spear.visible = true; sphereFlash(chestOf(f), col, .6, .12); } });
    }, { escala: 1.4 });
  } });
  startAction(f, {
    name: 'gtLluvia', bbClip: 'a1_lluvia', bbStart: 0, dur: 1.5, aim: true, noControl: true, speedMul: 0, armor: true,
    onNet: gtNetCristal, steps,
    onEnd: () => { if (f.spear) f.spear.visible = true; },
  });
});
