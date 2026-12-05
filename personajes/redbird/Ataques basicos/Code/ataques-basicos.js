/* Ataques básicos de Redbird (combo Battlegrounds de 4 golpes + Uppercut + Downslam)
   Cada golpe: anim = clip BB, reach/r = alcance y radio, eyeStab = destello óptico del visor en el remate. */
(function () {
  const TAU = Math.PI * 2;
  CF_PERSONAJES['redbird'].m1set = [
    { anim: [[0, 'jabR_w', 900], [.05, 'jabR', 1400], [.15, 'redStance', 500]], arc: { tilt: .14, len: 2.2, r: 1.75, w: .48, dir: 1 }, reach: 1.35, r: 1.35 },
    { anim: [[0, 'kick_w', 900], [.06, 'kick', 1400]], arc: { tilt: -.35, r: 1.9, w: .62, len: 2.5, dir: -1 }, reach: 1.45, r: 1.40 },
    { anim: [[0, 'kick_w', 900], [.05, 'kickHigh', 1400]], spin: TAU / .26, arc: { tilt: -.12, len: TAU * .88, r: 2.05, w: .55 }, reach: 1.25, r: 1.65 },
    { anim: [[0, 'visorTouch', 900], [.09, 'kickHigh', 1400], [.26, 'redHero', 450]], eyeStab: true, arc: { tilt: -.45, r: 2.1, w: .72, len: 2.75, dir: -1 }, reach: 1.65, r: 1.50 },
    { anim: [[0, 'upper_w', 900], [.08, 'upper', 1400]], eyeStab: true, arc: { tilt: 1.57, r: 1.7, len: 2.35 }, reach: 1.45, r: 1.38 },
  ];
})();
