/* Habilidad: Parry del Dragón · personaje: javi · ranura: awk 4 · id: javiParry
   Usa el clip BBS/R6 parry_del_dragon_inicio.json (2.00s) + entrada marcial estilo TSB:
   paso atrás de anticipación -> chasquido diagonal de guardia con sello celeste, destello ocular
   y energía convergente -> si lo golpean, distorsión de campo (camWarp), impact frame y duelo anime. */
CF.habilidad('javiParry', function () {
  return function (f, o) {
    const WINDOW = (o && o.window) || 1.85;
    const col = '#38c8ff';
    prepWeapon(f);
    sfx('an_shing', f.pos, .95);
    sfx('an_elec_charge', f.pos, .55);
    if (f.isPlayer) CAMFX.zoom = Math.max(CAMFX.zoom, .22);

    const sparkSpear = () => {
      if (!f.spear || !f.spearOut) return;
      f.model.root.updateMatrixWorld(true);
      const tip = anchorPoint(f, 'tip');
      const mid = f.spear.localToWorld(new V3(0, 0, 12 * PX));
      animeLightning(mid, tip, '#7be9ff', { dur: .14, segs: 7, thick: .022, branches: 1 });
      animeNeedles(tip, '#ffd54f', { n: 4, dir: fwd(f.yaw), speed: 8, len: .65, spread: .7, dur: .16 });
      sfx('an_zap', tip, .35);
    };

    startAction(f, {
      name: 'javiParry',
      bbClip: 'parry_del_dragon_inicio',
      dur: WINDOW,
      counter: true,
      armor: true,
      aim: true,
      speedMul: .18,
      eyes: true,
      steps: [
        {
          at: .20,
          fn: () => {
            const Fy = fwd(f.yaw);
            animeGroundSeal(f.pos, col, 3.1, Math.max(.5, WINDOW - .24), undefined, { noCrack: true });
            animeDustRing(f.pos, 14, 2.5, '#8fa3b8');
            animeSlash(f, '#7be9ff', { tilt: .45, r: 2.05, w: .26, len: 2.5, dur: .20, dir: 1, y: 1.15 });
            animeHitFlare(front(f, .95, 1.25), Fy, '#ffd54f', { size: 1.25, dur: .16 });
            f.model.root.updateMatrixWorld(true);
            const hp = headPos(f);
            animeEyeGlint(new V3(hp.x + Fy.x * .28, hp.y - .02, hp.z + Fy.z * .28), '#7be9ff', .26);
            sfx('an_swing', f.pos, .88);
            sfx('an_zap', f.pos, .62);
            if (f.isPlayer) G.shake = Math.max(G.shake, .18);
          },
        },
        { at: .52, fn: sparkSpear },
        { at: .94, fn: sparkSpear },
        { at: 1.36, fn: sparkSpear },
      ],
      tick: (a, t, dt) => {
        // Agujas de aire convergiendo hacia la guardia durante la ventana activa
        if (t > .24 && t < WINDOW - .22 && Math.random() < dt * 16) {
          const ang = rand(0, TAU), r = rand(1.9, 3.2);
          const p0 = new V3(f.pos.x + Math.cos(ang) * r, f.pos.y + rand(.25, 1.55), f.pos.z + Math.sin(ang) * r);
          animeNeedles(p0, col, { n: 1, dir: chestOf(f).sub(p0), speed: 12, len: .75, spread: .10, dur: .16 });
        }
      },
      onCounter: (t, att) => {
        if (!att || !att.alive || att.cineLock || att.grabbed) { counterHit(t, att); return; }
        f.yaw = yawTo(f, att);
        f.iframes = Math.max(f.iframes, 2.5);
        const clash = front(f, 1.05, 1.28);
        const Fy = fwd(f.yaw);
        impactFrame(col, .09);
        if (f.isPlayer) {
          camWarp(.82, 1);
          G.slowT = Math.max(G.slowT, .16);
          G.fovKick = Math.max(G.fovKick, 9);
          G.linesI = 1;
        }
        G.shake = Math.max(G.shake, .68);
        animeHitFlare(clash, Fy, '#ffffff', { heavy: true, size: 2.6, cross: true });
        animeSlam(f.pos, col, { r: 4.6, shards: 8, needles: 16, fins: 10, dur: .30, noDome: true, noCrack: true });
        ringAt(clash, '#7be9ff', 3.4, .26, 'face', f.yaw);
        for (let i = 0; i < 2; i++) {
          const a = f.yaw + (i ? .9 : -.9);
          animeLightning(clash, new V3(clash.x + Math.sin(a) * 2.4, clash.y + rand(.6, 1.8), clash.z + Math.cos(a) * 2.4), '#ffd54f', { dur: .18, segs: 9, thick: .028, branches: 1 });
        }
        sfx('an_shing', clash, 1.0);
        sfx('counter', f.pos);
        sfx('an_zap', f.pos, .95);
        popText(chestOf(f), '¡PARRY DEL DRAGÓN!', '#7be9ff', 26);
        runChore(f, att, CHORE.javiParry);
      },
    });
  };
});
