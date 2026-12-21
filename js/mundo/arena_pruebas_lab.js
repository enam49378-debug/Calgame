/* Laboratorio de la arena de pruebas (test=1): lógica de las PLACAS DE FÍSICA (las pinta js/mundo/arena_pruebas.js en window.CF_LAB_PADS).
   Al pisar una placa se prueba un estado del peleador (ragdoll, golpe, guardia rota, mareo, K.O. en el piso). Sirve para revisar
   las animaciones de daño y el ragdoll de cualquier personaje sin pelear. Solo corre en ?test=1. */
(window.CF_HABILIDADES = window.CF_HABILIDADES || []).push(function (A) {
  with (A) {
    if (!/[?&]test=1\b/i.test(location.search)) return;
    const HURT = ['hurtFwd', 'hurtSideL', 'hurtSideR', 'hurtB'];
    const probar = (f, pad) => {
      const F = fwd(f.yaw);
      switch (pad.kind) {
        case 'launch': f.vel.set(F.x * 6, 15, F.z * 6); f.onGround = false; f.ragdoll = Math.max(f.ragdoll, 2.2); f.rdPose = 0; f.rdDir = 1; break;
        case 'trip': f.vel.set(F.x * 5, 4, F.z * 5); f.onGround = false; f.ragdoll = Math.max(f.ragdoll, 1.2); f.rdPose = 0; f.rdDir = 1; break;
        case 'hit': f.hurtT = .24; f.hurtPose = HURT[Math.floor(Math.random() * HURT.length)]; break;
        case 'gbreak': f.stun = Math.max(f.stun, 1.2); f.gbT = G.time; break;
        case 'stun': f.stun = Math.max(f.stun, 3); break;
        case 'knock': f.vel.set(0, 0, 0); f.ragdoll = Math.max(f.ragdoll, 2.5); f.rdPose = 0; f.rdDir = 1; break;
      }
      popText(new V3(f.pos.x, f.pos.y + 2.4, f.pos.z), pad.kind.toUpperCase(), '#ffffff', 16);
    };
    setInterval(() => {
      const pads = window.CF_LAB_PADS;
      if (!pads || !pads.length || G.state !== 'play') return;
      for (const f of G.fighters) {
        if (!f.alive || f.remote || (f._labT || 0) > G.time) continue;
        for (const p of pads) {
          if (Math.hypot(f.pos.x - p.x, f.pos.z - p.z) < p.r && f.pos.y < groundAt(p.x, p.z) + .6) { f._labT = G.time + 1.6; probar(f, p); break; }
        }
      }
    }, 80);
  }
});
