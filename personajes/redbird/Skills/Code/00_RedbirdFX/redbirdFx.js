/* Ayudas visuales y sonoras exclusivas de Redbird ("Visor Carmesí" / Cíclope)
   Se carga antes que las habilidades de Redbird (carpeta 00_RedbirdFX). */
const RB_COL = '#ff2d55';
const RB_GLOW = '#ff5a7a';

function rbVisorOrigin(f) {
  if (f && f.model && f.model.eyes && f.model.root) {
    f.model.root.updateMatrixWorld(true);
    return f.model.eyes.getWorldPosition(new V3());
  }
  return front(f, .34, 1.72);
}

function rbOpticLaser(a, b, w = .26, col = RB_COL, dur = .22) {
  laserLeg(a, b, col, w, dur);
  if (Math.random() < .85) {
    const mid = a.clone().lerp(b, .5);
    animeNeedles(mid, col, { n: 4, dir: b.clone().sub(a), speed: 12, len: .95, spread: .45, dur: dur * .9 });
  }
}

function rbScorchCrater(p, col = RB_COL, rad = 2.8) {
  const gp = new V3(p.x, groundAt(p.x, p.z, p.y + .6), p.z);
  crackDecal(new V3(gp.x, gp.y + .02, gp.z), rad);
  ringAt(new V3(gp.x, gp.y + .06, gp.z), col, rad * 1.15, .36);
  burst(new V3(gp.x, gp.y + .2, gp.z), 12, '#ff6a33', 7, .16, .42, .35);
  return gp;
}

function rbPlayOpticSfx(kind, pos, vol = .9) {
  try {
    if (kind === 'charge') { sfx('tsb_glint', pos, vol * .9); sfx('an_elec_charge', pos, vol * .7); return; }
    if (kind === 'snap') { sfx('an_shing', pos, vol * .85); sfx('zap', pos, vol * .75); return; }
    if (kind === 'beam') { sfx('beam', pos, vol); sfx('an_pierce', pos, vol * .7); return; }
    if (kind === 'cannon') { sfx('beam', pos, vol); sfx('an_explosion', pos, vol * .9); sfx('an_thunder', pos, vol * .75); return; }
    sfx('zap', pos, vol * .8);
  } catch (e) { }
}
