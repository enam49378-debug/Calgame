/* Despertar 1: Lluvia de Plumas · personaje: sekza · movimiento: sekLluvia
   Despega, se queda suspendida aleteando sobre el campo y cada aletazo suelta plumas filosas que caen del cielo sobre
   la zona del rival (o adelante). Tiempos = animación a1_lluvia (1.5 s): arriba de .3 a 1.3. */
CF.mover('sekLluvia', function (f, o) {
  const yaw = aimYawFor(f), F = fwd(yaw), tg = sekPresa(f, o.range || 20, yaw, 1.3);
  const zona = tg ? tg.pos.clone() : new V3(f.pos.x + F.x * 8, f.pos.y, f.pos.z + F.z * 8);
  const ZR = o.radio || 5, y0 = f.pos.y, ya = new Set();
  let siguiente = .4;
  startAction(f, {
    name: 'sekLluvia', bbClip: 'a1_lluvia', bbStart: 0, dur: 1.5, aim: false, noControl: true, speedMul: 0, armor: true,
    steps: [
      { at: .26, fn: () => { ringAt(new V3(f.pos.x, f.pos.y + .1, f.pos.z), SEK_COL, 2.6, .4); burst(f.pos.clone(), 16, SEK_PLUMA, 7, .07, .4, -.1); try { sfx('tsb_whoosh', f.pos, 1); } catch (e) { } } },
      { at: .5, fn: () => { try { sfx('tsb_charge', f.pos, .7); } catch (e) { } ringAt(new V3(zona.x, groundAt(zona.x, zona.z, zona.y + 2) + .08, zona.z), SEK_ROJO, ZR, .9); } },
    ],
    tick: (a, t, dt) => {
      sekAlas(f, t, [[.14, .3, 'flyup'], [.3, 1.3, 'flap'], [1.3, 1.45, 'flydown']]);
      if (!f.remote) {
        const h = t < .3 ? 0 : t < .45 ? 4.5 * Math.sin((t - .3) / .15 * Math.PI / 2) : t < 1.28 ? 4.5 + Math.sin(t * 9) * .25 : 4.5 * Math.max(0, 1 - (t - 1.28) / .1);
        f.pos.y = y0 + h; f.vel.set(0, 0, 0); f.onGround = h <= 0;
      }
      if (t >= siguiente && t < 1.3) {   // cada pocos cuadros cae un puñado de plumas
        siguiente += .06;
        for (let i = 0; i < 2; i++) {
          const an = rand(0, TAU), r = Math.sqrt(Math.random()) * ZR, gx = zona.x + Math.cos(an) * r, gz = zona.z + Math.sin(an) * r;
          const p0 = new V3(gx + rand(-1, 1), groundAt(gx, gz, zona.y + 2) + 11, gz + rand(-1, 1));
          sekPluma(f, p0, new V3(gx - p0.x, -11, gz - p0.z), { vel: 26, dur: .9, ya: i ? ya : null, hit: { dmg: o.dmg || 2.2, kb: 1, up: 0, stun: .2 },
            alSuelo: (p) => { if (Math.random() < .3) ringAt(new V3(p.x, p.y + .05, p.z), SEK_COL, .8, .2); } });
        }
        if (Math.random() < .25) ya.clear();   // se puede volver a cortar a la misma víctima cada tanto
      }
    },
    onEnd: () => { f.alasAnim = null; if (!f.remote) f.vel.y = Math.min(f.vel.y, 0); },
  });
});
