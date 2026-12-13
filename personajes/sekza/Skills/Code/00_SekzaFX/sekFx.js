/* Efectos compartidos de Sekza (Garra del Cielo): plumas que vuelan, mordiscos, presas en la boca y fauces gigantes.
   La boca de la cabeza con bisagra la abren las animaciones (pista `boca`) o el código con sekBoca(). */
const SEK_COL = '#ffb020', SEK_ROJO = '#ff4d2e', SEK_PLUMA = '#fff3d6', SEK_CIELO = '#7fd4ff';
const _skPlumaGeo = (() => { const g = new THREE.ConeGeometry(.1, .8, 4); g.rotateX(Math.PI / 2); g.scale(1, .3, 1); g.userData.shared = true; return g; })();
const _skCaja = new THREE.BoxGeometry(1, 1, 1); _skCaja.userData.shared = true;
const _skDiente = (() => { const g = new THREE.ConeGeometry(.22, .7, 4); g.userData.shared = true; return g; })();

// abre la boca desde el código (ángulo en radianes, durante `dur` segundos)
function sekBoca(f, ang = 1.2, dur = .3) { f.bocaAbre = ang; f.bocaHasta = G.time + dur; }
function sekGolpe(f, g, o) { return applyHit(f, g, Object.assign({ color: SEK_COL }, o)); }
function sekImpacto(p, s = 1) { try { VFXTSB.impactFrames(SEK_COL); VFXTSB.small(new V3(p.x, p.y - .6, p.z), { scale: 1.2 * s }); } catch (e) { } }
// punto delante de la boca (donde queda la presa)
function sekBocaPos(f, d = 1.15, h = .25) { const F = fwd(f.yaw); return new V3(f.pos.x + F.x * d, f.pos.y + h, f.pos.z + F.z * d); }
// sujeta a la presa en un punto (solo si la controla esta máquina)
function sekSujetar(g, p, yaw) {
  if (!g || !g.alive || g.remote) return;
  g.pos.copy(p); g.vel.set(0, 0, 0); g.onGround = false;
  if (yaw != null) g.yaw = yaw;
  if (g.model && g.model.root) { g.model.root.position.copy(g.pos); g.model.root.rotation.y = g.yaw; }
}
// el rival más cercano dentro de `r` (y opcionalmente dentro de un cono de `cono` radianes respecto a `yaw`)
function sekPresa(f, r, yaw, cono) {
  let best = null, bd = r;
  for (const g of enemiesOf(f)) {
    if (!g.alive || g.isBoss) continue;
    const d = dist2d(f, g); if (d > bd) continue;
    if (cono != null) { const a = Math.atan2(g.pos.x - f.pos.x, g.pos.z - f.pos.z), da = Math.atan2(Math.sin(a - yaw), Math.cos(a - yaw)); if (Math.abs(da) > cono) continue; }
    bd = d; best = g;
  }
  return best;
}

// pluma filosa: vuela (si `homing`, persigue a `tg`) y corta al primer rival que toca
function sekPluma(f, p0, dir, o = {}) {
  const mat = new THREE.MeshBasicMaterial({ color: o.color || SEK_PLUMA, toneMapped: false });
  const m = new THREE.Mesh(_skPlumaGeo, mat); m.position.copy(p0);
  const v = dir.clone().normalize().multiplyScalar(o.vel || 24); let vivo = true, last = G.time;
  addFx(m, o.dur || 1.2, () => {
    if (!vivo) { m.visible = false; return; }
    const dt = Math.min(.05, G.time - last); last = G.time;
    if (o.tg && o.tg.alive && o.homing) { const to = chestOf(o.tg).sub(m.position).normalize().multiplyScalar(v.length()); v.lerp(to, Math.min(1, dt * o.homing)); }
    if (o.grav) v.y -= o.grav * dt;
    m.position.addScaledVector(v, dt); m.lookAt(m.position.clone().add(v));
    if (Math.random() < .55) emit(m.position.x, m.position.y, m.position.z, 0, 0, 0, o.estela || SEK_COL, .05, .22, 0, 1);
    if (m.position.y < groundAt(m.position.x, m.position.z, m.position.y + 1) + .05) {
      vivo = false; burst(m.position, 4, SEK_PLUMA, 3, .05, .2, .2); if (o.alSuelo) o.alSuelo(m.position.clone()); return;
    }
    if (f.remote) return;
    for (const g of enemiesOf(f)) {
      if (!g.alive || (o.ya && o.ya.has(g))) continue;
      if (chestOf(g).distanceTo(m.position) < .75 + (g.hitR || 0)) {
        if (o.ya) o.ya.add(g);
        sekGolpe(f, g, Object.assign({ dmg: 3, kb: 3, up: 2, dir: v.clone().setY(0).normalize(), hitstop: .03, shake: .12 }, o.hit));
        burst(m.position, 7, SEK_COL, 5, .06, .3, .2); vivo = false; return;
      }
    }
  }, () => mat.dispose());
  return m;
}

// onda del rugido: anillo que sale de la boca y se agranda hacia adelante
function sekOnda(p, yaw, col = SEK_CIELO, vel = 16, dur = .5) {
  const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .7, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  const m = new THREE.Mesh(new THREE.TorusGeometry(.6, .07, 6, 28), mat), F = fwd(yaw);
  m.position.copy(p); m.rotation.y = yaw;
  addFx(m, dur, (o, k) => { m.position.set(p.x + F.x * vel * dur * k, p.y, p.z + F.z * vel * dur * k); m.scale.setScalar(1 + k * 7); mat.opacity = .7 * (1 - k); },
    () => { m.geometry.dispose(); mat.dispose(); });
}

// fauces gigantes: dos mandíbulas con dientes (abajo y arriba) que se cierran sobre un punto. Devuelve { grp, abrir(k) }
function sekFauces(escala = 1) {
  const grp = new THREE.Group(), encia = new THREE.MeshBasicMaterial({ color: '#7a1020' }), lab = new THREE.MeshBasicMaterial({ color: '#2a0a10' }), di = new THREE.MeshBasicMaterial({ color: '#fff6e8' });
  const mand = (arriba) => {
    const m = new THREE.Group(), s = arriba ? -1 : 1;
    const base = new THREE.Mesh(_skCaja, encia); base.scale.set(5.2, .9, 4.2); m.add(base);
    const borde = new THREE.Mesh(_skCaja, lab); borde.scale.set(5.6, .5, 4.6); borde.position.y = -s * .55; m.add(borde);
    const pon = (x, z) => { const d = new THREE.Mesh(_skDiente, di); d.position.set(x, s * .75, z); if (arriba) d.rotation.x = Math.PI; m.add(d); };
    for (let i = 0; i < 7; i++) pon(-2.25 + i * .75, 1.75);
    for (let i = 0; i < 4; i++) { pon(-2.25, 1 - i * .85); pon(2.25, 1 - i * .85); }
    grp.add(m); return m;
  };
  const abajo = mand(false), arriba = mand(true);
  grp.scale.setScalar(escala);
  return { grp, abajo, arriba, mats: [encia, lab, di], abrir(k) { abajo.position.y = 0; arriba.position.y = 1.8 + k * 5.5; arriba.rotation.x = -k * .35; } };
}

// alas durante una habilidad (aunque no esté despierta): tramos [[desde, hasta, animación], ...] en el tiempo de la acción
function sekAlas(f, t, tramos) { let an = null; for (const r of tramos) if (t >= r[0] && t < r[1]) { an = r[2]; break; } f.alasAnim = an; }
// víctima agarrada: su clip *_victima va en el tiempo de la habilidad
function sekVicIni(f, g, clip, stun) { if (g && g.alive && !g.remote && !g.isBoss) { grabVictimStart(f, g, clip, stun); return true; } return false; }
function sekVicT(g, t) { if (g && g.choreTrack && !g.remote) g.choreTime = t; }
function sekVicFin(f, g) { if (g && !g.remote && g.cineLock === f) grabVictimRelease(f, g); }
