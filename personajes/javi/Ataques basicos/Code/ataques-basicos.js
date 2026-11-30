/* Ataques básicos de Javicubito (combo de 5 golpes del clic izquierdo)
   Cada golpe: anim = animación, arc = estela del golpe, reach/r = alcance y radio, spin = giro. */
(function () {
  const TAU = Math.PI * 2;
  CF_PERSONAJES['javi'].m1set = [
  { anim: [[0, 'thrust_w', 900], [.115, 'thrust', 1300], [.23, 'thrustRec', 500]], stab: true, reach: 1.95, r: 1.2 },
  { anim: [[0, 'sweep_w', 900], [.12, 'sweep', 1300], [.24, 'sweepRec', 500]], arc: { tilt: .08, len: 2.8, r: 2.25, w: .55, dir: 1 }, reach: 1.55, r: 1.6 },
  { anim: [[0, 'sweep_w', 900], [.135, 'sweep', 1300], [.26, 'sweepRec', 500]], arc: { tilt: -.48, len: 2.75, r: 2.25, w: .55, dir: -1 }, reach: 1.75, r: 1.55 },
  { anim: [[0, 'thrust_w', 900], [.155, 'thrust', 1300], [.34, 'thrustRec', 500]], stab: true, reach: 2.1, r: 1.35 },
  { anim: [[0, 'thrust_w', 900], [.15, 'upthrust', 1300]], arc: { tilt: 1.57, len: 1.8, r: 2.2, dir: 1 }, reach: 1.65, r: 1.35 },
  ];
})();
