/* Habilidad 3: Plumas Filosas · personaje: sekza · movimiento: sekPlumas
   Levanta las alas y de un aletazo dispara un abanico de plumas filosas que persiguen al rival más cercano del frente.
   Tiempos = animación h3_plumas (0.72 s): las plumas salen en .32. */
CF.mover('sekPlumas', function (f, o) {
  startAction(f, {
    name: 'sekPlumas', bbClip: 'h3_plumas', bbStart: 0, dur: .72, aim: true, noControl: true, speedMul: .25,
    tick: (a, t) => sekAlas(f, t, [[0, .66, 'flap']]),
    onEnd: () => { f.alasAnim = null; },
    steps: [
      { at: .12, fn: () => { try { sfx('whoosh', f.pos, .7); } catch (e) { } } },
      { at: .32, fn: () => {
        const yaw = aimYawFor(f), tg = sekPresa(f, o.range || 16, yaw, .9), n = o.n || 7, ya = new Set();
        const o0 = new V3(f.pos.x, f.pos.y + 1.4, f.pos.z);
        for (let i = 0; i < n; i++) {
          const a = yaw + (i / (n - 1) - .5) * (o.abanico || 1.1), d = new V3(Math.sin(a), rand(-.02, .08), Math.cos(a));
          sekPluma(f, o0.clone().addScaledVector(d, .6), d, { tg, homing: tg ? 3.5 : 0, vel: 22, dur: 1.1, ya: i % 2 ? ya : null, hit: { dmg: o.dmg || 2.4, kb: 2.5, up: 1.5, stun: .15 } });
        }
        burst(o0, 16, SEK_PLUMA, 7, .07, .35, .1); ringAt(new V3(f.pos.x, f.pos.y + 1.2, f.pos.z), SEK_COL, 1.8, .25);
        try { sfx('swing', f.pos, 1); sfx('slide', f.pos, .5); } catch (e) { }
      } },
    ],
  });
});
