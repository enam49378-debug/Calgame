// ====================================================================
// CALFIGHT - SISTEMA DE FÍSICA (PHYSICS ENGINE)
// Maneja: cinemática de escombros, rebotes 3D en piso y muros, apilado de
// montículos (rubble stacking), colisiones entre luchadores y wall-splats.
// ====================================================================

(function(window) {
  'use strict';

  // Vector auxiliar reutilizable
  const _v3 = () => (window.V3 ? new window.V3() : new THREE.Vector3());
  const _dm = new THREE.Matrix4(), _dq = new THREE.Quaternion(), _dv = new THREE.Vector3(), _ds = new THREE.Vector3(), _de = new THREE.Euler();
  const _sn = new THREE.Vector3(), _su = new THREE.Vector3(), _st = new THREE.Vector3(), _sb = new THREE.Vector3();
  const _sr = new THREE.Vector3(), _sx = new THREE.Vector3(), _sy = new THREE.Vector3(), _sz = new THREE.Vector3();
  const _sm = new THREE.Matrix4(), _sq = new THREE.Quaternion();
  let DEST_GEO = null;

  // Colección de partículas físicas de escombros y losas cúbicas de cráter (estilo TSB)
  const DEB = { m: null, a: [], max: 1200 };
  const SLABS = { m: null, a: [], max: 1100 };
  let LAST_VARIANT = '';
  let LAST_CRATER_AT = 0, LAST_CRATER_X = 0, LAST_CRATER_Y = 0, LAST_CRATER_Z = 0;

  function ensureSlabsMesh(scene) {
    if (SLABS.m || !scene) return;
    DEST_GEO = DEST_GEO || new THREE.BoxGeometry(1, 1, 1);
    SLABS.m = new THREE.InstancedMesh(DEST_GEO, new THREE.MeshLambertMaterial({ color: 0xffffff }), SLABS.max);
    SLABS.m.count = 0;
    SLABS.m.visible = false;
    SLABS.m.frustumCulled = false;
    SLABS.m.castShadow = false;
    SLABS.m.receiveShadow = true;
    SLABS.m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(SLABS.max * 3), 3);
    scene.add(SLABS.m);
  }

  function pickCraterColor(p, isWall, customCol) {
    const rnd = window.rand || ((a, b) => a + Math.random() * (b - a));
    let pal;
    if (isWall) {
      pal = ['#8d867c', '#767068', '#686e77', '#9b9388'];
    } else if (typeof window.SHORE === 'function' && p.z > window.SHORE(p.x) - 2) {
      pal = ['#ccb791', '#b49e77', '#8f7f65', '#dac7a2'];
    } else if (Math.hypot(p.x, p.z) < 28) {
      pal = ['#8f97a1', '#78808a', '#68707a', '#9ea5ae'];
    } else if (Math.abs(p.x) > 36 || Math.abs(p.z) > 36) {
      pal = ['#57793e', '#4c6736', '#6d5b43', '#5c636d'];
    } else {
      pal = ['#555c65', '#676f79', '#4a5058', '#747c86'];
    }
    const base = new THREE.Color(pal[Math.floor(rnd(0, pal.length)) % pal.length]);
    if (customCol) base.lerp(new THREE.Color(customCol), 0.35);
    return base;
  }

  // ---- Color real de la superficie golpeada: rayo corto contra la escena, se lee material + textura + color de vértice/instancia
  const _ray = new THREE.Raycaster(), _rO = new THREE.Vector3(), _rD = new THREE.Vector3(), _rc = new THREE.Color(), _rc2 = new THREE.Color();
  const TEXPIX = new WeakMap();
  const SRGB = THREE.SRGBColorSpace;
  function texPixels(tex) {
    if (TEXPIX.has(tex)) return TEXPIX.get(tex);
    let out = null;
    try {
      const im = tex.image;
      if (im && (im.width || im.videoWidth)) {
        const S = 64, cv = document.createElement('canvas'); cv.width = cv.height = S;
        const g = cv.getContext('2d', { willReadFrequently: true });
        g.drawImage(im, 0, 0, S, S);
        out = { S, d: g.getImageData(0, 0, S, S).data };
      }
    } catch (e) { out = null; }
    TEXPIX.set(tex, out);
    return out;
  }
  function hitColor(h, out) {
    const o = h.object;
    let mat = o.material;
    if (Array.isArray(mat)) mat = mat[(h.face && h.face.materialIndex) || 0];
    if (!mat || mat.depthWrite === false || (mat.transparent && mat.opacity < 0.5) || mat.blending === THREE.AdditiveBlending) return false;   // decals, efectos y vidrios no
    out.setRGB(1, 1, 1);
    if (mat.color) out.copy(mat.color);
    if (mat.map && h.uv) {
      const px = texPixels(mat.map);
      if (px) {
        const m = mat.map;
        let u = h.uv.x * m.repeat.x + m.offset.x, v = h.uv.y * m.repeat.y + m.offset.y;
        u -= Math.floor(u); v -= Math.floor(v);
        if (m.flipY !== false) v = 1 - v;
        const i = ((Math.min(px.S - 1, (v * px.S) | 0) * px.S) + Math.min(px.S - 1, (u * px.S) | 0)) * 4;
        if (px.d[i + 3] > 20) {
          if (SRGB) _rc2.setRGB(px.d[i] / 255, px.d[i + 1] / 255, px.d[i + 2] / 255, SRGB);
          else _rc2.setRGB(px.d[i] / 255, px.d[i + 1] / 255, px.d[i + 2] / 255);
          out.multiply(_rc2);
        }
      }
    }
    const ca = o.geometry && o.geometry.attributes && o.geometry.attributes.color;
    if (mat.vertexColors && ca && h.face) out.multiply(_rc2.setRGB(ca.getX(h.face.a), ca.getY(h.face.a), ca.getZ(h.face.a)));
    if (o.isInstancedMesh && o.instanceColor && h.instanceId != null) { o.getColorAt(h.instanceId, _rc2); out.multiply(_rc2); }
    return true;
  }
  const SKIP_RAY = o => o === SLABS.m || o === DEB.m || o.isSprite || o.isPoints || o.isLine || o.isSkinnedMesh;
  let SURF_D = 9;   // qué tan lejos de lo esperado estaba la superficie del último rayo
  function surfaceColorAt(p, n) {
    const scene = window.scene;
    if (!scene) return null;
    _rO.set(p.x + n.x * 0.7, p.y + n.y * 0.7, p.z + n.z * 0.7);
    _rD.set(-n.x, -n.y, -n.z);
    _ray.set(_rO, _rD); _ray.near = 0; _ray.far = 1.8;
    const hits = [];
    try {
      scene.traverseVisible(o => { if (o.isMesh && !SKIP_RAY(o)) o.raycast(_ray, hits); });   // solo mallas visibles (los sprites piden cámara)
    } catch (e) { return null; }
    let best = null, bd = 9;
    for (const h of hits) {
      const d = Math.abs(h.distance - 0.7);           // la superficie esperada, no un luchador o efecto que esté delante
      if (d < bd && hitColor(h, _rc)) { bd = d; best = _rc.clone(); }
    }
    SURF_D = bd;
    return best;
  }
  // Caja de colisión (muro) sobre la que está el punto de impacto
  function wallBoxAt(p) {
    const COL = window.COL || [];
    let best = null, bd = 0.8;
    for (const c of COL) {
      if (c.ceiling) continue;
      if (p.y < (c.y0 || 0) - 0.3 || p.y > c.h + 0.3) continue;
      const d = Math.hypot(Math.max(Math.abs(p.x - c.x) - c.hx, 0), Math.max(Math.abs(p.z - c.z) - c.hz, 0));
      if (d < bd) { bd = d; best = c; }
    }
    return best;
  }

  // Genera un anillo de losas de piedra cúbicas levantadas alrededor de un impacto en suelo o pared (estilo TSB)
  //  - cada losa se apoya en algo real: en el suelo a la misma altura del impacto, en el muro dentro de su cara
  //  - quedan FUERA del hueco que abre la destrucción (opts.hole)
  //  - toman el color del material golpeado y sale humo de ese color
  //  opts: { hole, power, color, rocks, life, noSmoke }
  function spawnRockCrater(p, r, n, opts) {
    const scene = window.scene;
    if (!scene || !p) return;
    ensureSlabsMesh(scene);
    if (!SLABS.m) return;

    // un solo cráter por impacto (scarDecal y crackDecal llegan juntos al mismo punto)
    const now = (window.G && typeof window.G.time === 'number') ? window.G.time : performance.now() * 0.001;
    const ddx = p.x - LAST_CRATER_X, ddy = p.y - LAST_CRATER_Y, ddz = p.z - LAST_CRATER_Z;
    const near = Math.max(1.4, (r || 2) * 0.75);
    if (Math.abs(now - LAST_CRATER_AT) < 0.3 && (ddx * ddx + ddy * ddy + ddz * ddz) < near * near) return;
    LAST_CRATER_AT = now; LAST_CRATER_X = p.x; LAST_CRATER_Y = p.y; LAST_CRATER_Z = p.z;

    const rnd = window.rand || ((a, b) => a + Math.random() * (b - a));
    const clampFn = window.clamp || ((x, a, b) => Math.max(a, Math.min(b, x)));
    const TAU = Math.PI * 2;
    const o = opts || {};
    const hole = o.hole || 0;
    const rad = clampFn(Math.max(r || 2.5, hole + 0.55), 1.1, 8.8);
    // fuerza del golpe: los medianos a veces no levantan losas, los brutales siempre
    const F = rad * clampFn(o.power || 1, 0.5, 2);
    const chance = o.siempre ? 1 : clampFn((F - 1.5) / 3, 0, 1);

    if (n && (n.x * n.x + n.y * n.y + n.z * n.z) > 0.001) _sn.set(n.x, n.y, n.z).normalize();
    else _sn.set(0, 1, 0);
    const isWall = Math.abs(_sn.y) < 0.55;
    _su.set(0, Math.abs(_sn.y) < 0.9 ? 1 : 0, Math.abs(_sn.y) < 0.9 ? 0 : 1);
    _st.crossVectors(_su, _sn).normalize();
    _sb.crossVectors(_sn, _st).normalize();

    const gAt = typeof window.groundAt === 'function' ? window.groundAt : null;
    const wall = isWall ? wallBoxAt(p) : null;
    if (isWall && !wall) return;                       // pared sin caja real: mejor nada que losas en el aire
    const wallFloor = wall && gAt ? Math.min(p.y - 0.5, gAt(p.x + _sn.x * 1.3, p.z + _sn.z * 1.3, 0)) : 0;

    // color del material golpeado (si no se puede leer, paleta por zona)
    const PST = window.CF_PERF && window.CF_PERF.STATE;
    const surf = (!PST || PST.superficie || isWall) ? surfaceColorAt(p, _sn) : null;   // en calidades bajas el suelo usa la paleta por zona (sin rayo)
    if (isWall && (!surf || SURF_D > 0.45)) return;    // la caja no coincide con una pared visible (árbol, farol, valla): nada
    const baseCol = surf ? surf.clone() : pickCraterColor(p, isWall, null);
    if (o.color) baseCol.lerp(new THREE.Color(o.color), 0.35);
    const slabCol = () => { const c = baseCol.clone(); c.offsetHSL(0, 0, rnd(-0.07, 0.05)); return c; };
    if (Math.random() >= chance) {                     // sin cráter: si el golpe igual fue fuerte, solo un poco de polvo
      LAST_VARIANT = 'ninguna';
      if (F >= 1.8 && !o.noSmoke) materialSmoke(p, _sn, baseCol, rad * 0.6, o.power);
      return;
    }

    // ¿la losa tiene donde apoyarse?
    const fits = (bx, by, bz, sy) => {
      if (isWall) {
        if (Math.abs(bx - wall.x) > wall.hx + 0.06 || Math.abs(bz - wall.z) > wall.hz + 0.06) return null;   // se sale por el canto
        const lo = Math.max(wall.y0 || 0, wallFloor) + sy * 0.6, hi = wall.h - sy * 0.6;
        if (by < lo || by > hi) return null;                                                                 // bajo el piso o sobre el muro
        return by;
      }
      if (!gAt) return by;
      const g = gAt(bx, bz, p.y + 0.65);
      if (Math.abs(g - p.y) > 0.5) return null;      // borde de techo, escalón, agua o dentro de un muro
      return g;
    };

    if (SLABS.a.length + 40 > SLABS.max) SLABS.a.splice(0, Math.min(SLABS.a.length, (SLABS.a.length + 40) - SLABS.max));
    const life = o.life || clampFn(4.2 + rad * 0.55, 4.6, 8.0);
    const wallK = isWall ? 0.72 : 1;

    // una losa: ángulo y distancia sobre la superficie, tamaño (sx a lo largo del anillo, sy grosor, sz hacia afuera) e inclinación
    const slab = (ang, rr, sx, sy, sz, tilt, roll) => {
      rr = Math.max(hole + 0.35, rr);
      const ca = Math.cos(ang), sa = Math.sin(ang);
      _sr.set(_st.x * ca + _sb.x * sa, _st.y * ca + _sb.y * sa, _st.z * ca + _sb.z * sa);
      _sx.set(-_st.x * sa + _sb.x * ca, -_st.y * sa + _sb.y * ca, -_st.z * sa + _sb.z * ca);
      const bx = p.x + _sr.x * rr, bz = p.z + _sr.z * rr;
      const by = fits(bx, p.y + _sr.y * rr, bz, sy);
      if (by == null) return;
      const ct = Math.cos(tilt), st = Math.sin(tilt);
      // Y local inclinada hacia afuera del cráter: el borde exterior queda levantado
      _sy.set(_sr.x * st + _sn.x * ct, _sr.y * st + _sn.y * ct, _sr.z * st + _sn.z * ct).normalize();
      _sx.addScaledVector(_sn, roll != null ? roll : rnd(-0.14, 0.14)).normalize();
      _sz.crossVectors(_sx, _sy).normalize();
      _sx.crossVectors(_sy, _sz).normalize();
      _sm.makeBasis(_sx, _sy, _sz);
      _sq.setFromRotationMatrix(_sm);
      SLABS.a.push({
        bx, by, bz,
        nx: _sn.x, ny: _sn.y, nz: _sn.z,
        startN: -sy * 1.15,
        popN: sy * rnd(0.12, 0.34),
        qx: _sq.x, qy: _sq.y, qz: _sq.z, qw: _sq.w,
        sx, sy, sz,
        age: -rnd(0, 0.05) - rr * 0.012,           // la onda sale del centro hacia afuera
        rise: 0.08 + rnd(0, 0.04),
        life: life * rnd(0.85, 1.1), c: slabCol()
      });
    };
    const SY = k => clampFn(rad * 0.2 * k, 0.22, 0.8) * rnd(0.8, 1.25);
    const SZ = k => clampFn(rad * 0.36 * k, 0.4, 1.3) * rnd(0.82, 1.2);
    const tLo = isWall ? 0.25 : 0.42, tHi = isWall ? 0.6 : 0.88;
    const a0 = rnd(0, TAU);                            // cada cráter girado distinto

    // anillo parejo (el clásico)
    const anillo = (radius, count, k, t0, t1) => {
      for (let i = 0; i < count; i++) {
        const rr = radius * rnd(0.86, 1.06);
        slab(a0 + (i / count) * TAU + rnd(-0.14, 0.14), rr, Math.min((TAU * rr / count) * rnd(0.92, 1.3), 1.9 * k), SY(k), SZ(k), rnd(t0, t1));
      }
    };
    const VARIANTES = {
      anillo() {
        anillo(rad, o.rocks || clampFn(Math.round(5 + rad * 3.4), 10, 22), wallK, tLo, tHi);
      },
      // anillo roto: 1 a 3 huecos, radios y tamaños desparejos
      roto() {
        const count = clampFn(Math.round(5 + rad * 3.2), 9, 20);
        const gaps = [];
        for (let g = 0, ng = 1 + Math.floor(rnd(0, 3)); g < ng; g++) gaps.push([rnd(0, TAU), rnd(0.45, 1.05)]);
        const inGap = a => gaps.some(([c, w]) => Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c))) < w / 2);
        for (let i = 0; i < count; i++) {
          const ang = a0 + (i / count) * TAU + rnd(-0.22, 0.22);
          if (inGap(ang)) continue;
          const k = wallK * rnd(0.6, 1.4), rr = rad * rnd(0.75, 1.15);
          slab(ang, rr, Math.min((TAU * rr / count) * rnd(0.7, 1.35), 1.9 * k), SY(k), SZ(k), rnd(tLo * 0.7, tHi * 1.15));
        }
      },
      // medio anillo: el golpe empujó todo hacia un lado (las del centro del arco más grandes) + astillas del otro lado
      media() {
        const arc = rnd(2.6, 4.0), count = clampFn(Math.round(4 + rad * 2.6), 7, 16);
        for (let i = 0; i < count; i++) {
          const u = i / (count - 1), ang = a0 - arc / 2 + u * arc + rnd(-0.08, 0.08);
          const k = wallK * (0.7 + 0.65 * Math.sin(u * Math.PI)), rr = rad * rnd(0.9, 1.1) * (0.9 + 0.2 * Math.sin(u * Math.PI));
          slab(ang, rr, Math.min((arc * rr / count) * rnd(1, 1.35), 2.1 * k), SY(k), SZ(k), rnd(tLo + 0.1, tHi + 0.15));
        }
        for (let i = 0, nc = 2 + Math.floor(rnd(0, 3)); i < nc; i++) {
          const k = wallK * rnd(0.4, 0.65);
          slab(a0 + Math.PI + rnd(-0.9, 0.9), rad * rnd(0.6, 1.0), SZ(k) * 0.8, SY(k), SZ(k), rnd(0.3, 1.1));
        }
      },
      // astillas: pocos trozos sueltos a distancias distintas, algunos parados como púas
      astillas() {
        for (let i = 0, nc = clampFn(Math.round(3 + rad * 1.6), 5, 11); i < nc; i++) {
          const k = wallK * rnd(0.45, 1.0), up = Math.random() < 0.35;
          slab(a0 + rnd(0, TAU), rad * rnd(0.55, 1.2), SZ(k) * rnd(0.6, 1.1), SY(k), SZ(k) * (up ? 1.3 : 1), up ? rnd(1.0, 1.35) : rnd(0.2, 0.9), rnd(-0.4, 0.4));
        }
      },
      // fisuras: 3 a 5 líneas que salen del centro, losas largas hacia afuera que se achican
      fisuras() {
        const nl = 3 + Math.floor(rnd(0, 3));
        for (let l = 0; l < nl; l++) {
          const base = a0 + (l / nl) * TAU + rnd(-0.35, 0.35), steps = clampFn(Math.round(2 + rad * 0.8), 3, 6);
          for (let s = 0; s < steps; s++) {
            const u = s / steps, k = wallK * (0.85 - u * 0.5);
            const rr = hole + 0.45 + u * rad * 1.05;
            slab(base + rnd(-0.1, 0.1) + u * rnd(-0.25, 0.25), rr, SY(k) * rnd(1.0, 1.4), SY(k) * 0.8, SZ(k) * rnd(0.9, 1.2), rnd(0.15, 0.5));
          }
        }
      },
      // doble (solo golpes muy fuertes): anillo + anillo exterior bajo + escombros hundidos en el centro
      doble() {
        const count = o.rocks || clampFn(Math.round(5 + rad * 3.4), 10, 22);
        anillo(rad, count, 1.1, tLo + 0.08, tHi + 0.1);
        anillo(rad * 1.32, clampFn(Math.round(count * 0.6), 7, 13), 0.62, 0.15, 0.42);
        for (let i = 0, nc = 3 + Math.floor(rnd(0, 3)); i < nc; i++) {
          const k = rnd(0.4, 0.7);
          slab(a0 + rnd(0, TAU), Math.max(hole + 0.35, rad * rnd(0.3, 0.6)), SZ(k), SY(k), SZ(k), rnd(0.6, 1.2), rnd(-0.5, 0.5));
        }
      },
    };
    // qué variantes tocan según la fuerza (golpes medianos: más rotas y sueltas; brutales: doble y anillo completo)
    const strong = F >= 4.5;
    const pesos = isWall
      ? [['anillo', 2], ['roto', 3], ['media', 2], ['astillas', 2], ['fisuras', 3]]
      : strong
        ? [['doble', 4], ['anillo', 2], ['roto', 2], ['media', 2], ['fisuras', 2]]
        : [['anillo', 1], ['roto', 3], ['media', 2], ['astillas', 3], ['fisuras', 2]];
    let pick = o.variante && VARIANTES[o.variante] ? o.variante : null;
    if (!pick) {
      let tot = 0; for (const [, w] of pesos) tot += w;
      let x = rnd(0, tot);
      for (const [nm, w] of pesos) { if ((x -= w) <= 0) { pick = nm; break; } }
      pick = pick || 'anillo';
    }
    VARIANTES[pick]();
    LAST_VARIANT = pick;

    // humo del color del material: sale pegado a la superficie y se abre
    if (!o.noSmoke) materialSmoke(p, _sn, baseCol, rad, o.power);
  }

  // Humo/polvo del color del material golpeado (impactos fuertes contra suelo o pared)
  function materialSmoke(p, n, col, rad, power) {
    const emit = window.VFX_EMIT;
    if (typeof emit !== 'function') return;
    const c = col.clone().lerp(_rc2.setRGB(1, 1, 1), 0.22); c.offsetHSL(0, -0.18, 0);   // el polvo: algo más claro y menos saturado que el material
    const pos = new THREE.Vector3(p.x + n.x * 0.25, p.y + n.y * 0.25, p.z + n.z * 0.25);
    const k = Math.max(0.6, Math.min(1.9, (rad || 2) / 2.4)) * (power ? Math.max(0.8, Math.min(1.3, power)) : 1);
    emit('polvo', pos, { dir: new THREE.Vector3(n.x, n.y, n.z), tint: [c.r, c.g, c.b], scale: k, count: Math.min(1.6, 0.7 + k * 0.35) });
  }

  // Spawnea un bloque de escombro con masa y física 3D propia
  function spawnDebris(x, y, z, sx, sy, sz, col, vx, vy, vz) {
    const scene = window.scene;
    if (!scene) return;
    if (!DEB.m) {
      DEST_GEO = DEST_GEO || new THREE.BoxGeometry(1, 1, 1);
      DEB.m = new THREE.InstancedMesh(DEST_GEO, new THREE.MeshLambertMaterial({ color: 0xffffff }), DEB.max);
      DEB.m.count = 0;
      DEB.m.visible = false;
      DEB.m.frustumCulled = false;
      DEB.m.castShadow = false;
      DEB.m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(DEB.max * 3), 3);
      scene.add(DEB.m);
    }
    if (DEB.a.length >= DEB.max) return;
    const rnd = window.rand || ((a, b) => a + Math.random() * (b - a));
    const TAU = Math.PI * 2;
    DEB.a.push({
      x, y, z,
      sx, sy, sz,
      vx, vy, vz,
      rx: rnd(0, TAU), ry: rnd(0, TAU),
      wx: rnd(-10, 10), wy: rnd(-10, 10),
      life: rnd(6, 10),
      c: new THREE.Color(col || '#b9b19c')
    });
  }

  // Actualiza la simulación física de los escombros en cada frame
  function destUpdate(dt) {
    updateSlabs(dt);
    if (!DEB.m) return;
    const A = DEB.a;
    const groundAt = window.groundAt || ((x, z) => 0);
    const COL = window.COL || [];
    const G = window.G;
    const rnd = window.rand || ((a, b) => a + Math.random() * (b - a));

    for (let i = A.length - 1; i >= 0; i--) {
      const d = A[i];
      d.life -= dt;
      if (d.life <= 0) {
        A[i] = A[A.length - 1];
        A.pop();
        continue;
      }

      // Gravedad e integración de velocidad
      d.vy -= 26 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      d.rx += d.wx * dt;
      d.ry += d.wy * dt;

      const gy = groundAt(d.x, d.z);
      const h = Math.min(d.sx, d.sy, d.sz) / 2;

      // Apilado tridimensional dinámico (los escombros forman montículos sobre otros escombros)
      let floorY = gy + h;
      if (d.y - h < gy + 0.4 && Math.abs(d.vx) < 0.8 && Math.abs(d.vz) < 0.8) {
        const checkLimit = Math.min(25, A.length);
        for (let si = 0; si < checkLimit; si++) {
          const o = A[si];
          if (o === d || o.y < gy) continue;
          const ox = d.x - o.x, oz = d.z - o.z;
          if (ox * ox + oz * oz < 0.16 && o.y >= floorY - 0.05 && o.y < gy + 0.75) {
            floorY = Math.max(floorY, o.y + Math.min(d.sy, o.sy) * 0.9);
            break;
          }
        }
      }

      // Rebote contra el suelo o montículo
      if (d.y - h < floorY) {
        d.y = floorY + h;
        if (d.vy < -2) {
          d.vy *= -0.36;
          d.vx *= 0.65;
          d.vz *= 0.65;
          d.wx *= 0.65;
          d.wy *= 0.65;
        } else {
          d.vy = 0;
          d.vx *= 0.82;
          d.vz *= 0.82;
          d.wx *= 0.75;
          d.wy *= 0.75;
        }
      }

      // Rebote físico contra muros en COL (usando Spatial Grid cuando está disponible)
      if (Math.abs(d.vx) > 1.8 || Math.abs(d.vz) > 1.8) {
        const nearCols = window.colQuery ? window.colQuery(d.x, d.z, 0.35) : COL;
        for (let ci = 0; ci < nearCols.length; ci++) {
          const c = nearCols[ci];
          if (!c || c.ceiling || c.rubble || d.y < (c.y0 || 0) || d.y > c.h) continue;
          if (Math.abs(d.x - c.x) < c.hx + 0.22 && Math.abs(d.z - c.z) < c.hz + 0.22) {
            const ox = (c.hx + 0.22) - Math.abs(d.x - c.x);
            const oz = (c.hz + 0.22) - Math.abs(d.z - c.z);
            if (ox < oz) {
              d.vx = -d.vx * 0.52;
              d.x += Math.sign(d.x - c.x) * (ox + 0.04);
            } else {
              d.vz = -d.vz * 0.52;
              d.z += Math.sign(d.z - c.z) * (oz + 0.04);
            }
            d.wx = rnd(-8, 8);
            d.wy = rnd(-8, 8);
            break;
          }
        }
      }

      // Colisión cinética contra luchadores (si el escombro vuela muy rápido)
      const debSpeed = Math.hypot(d.vx, d.vy, d.vz);
      if (debSpeed > 8.5 && G && G.fighters) {
        for (let fi = 0; fi < G.fighters.length; fi++) {
          const f = G.fighters[fi];
          if (!f || !f.alive || !f.pos) continue;
          const fDist = Math.hypot(d.x - f.pos.x, d.z - f.pos.z);
          if (fDist < 0.65 && d.y >= f.pos.y && d.y <= f.pos.y + 1.8) {
            if (typeof f.damage === 'function' && (!f.lastDebHit || G.time - f.lastDebHit > 0.4)) {
              f.lastDebHit = G.time;
              f.damage(Math.round(debSpeed * 0.4), f.pos, null, null, null, null, true);
              if (window.sfx) window.sfx('ding', f.pos, 0.5);
              if (window.burst) { _dv.set(d.x, d.y, d.z); window.burst(_dv, 4, '#fff', 3, 0.1, 0.25); }
            }
            d.vx *= -0.3;
            d.vy = Math.max(d.vy * 0.5, 2.5);
            d.vz *= -0.3;
            break;
          }
        }
      }

      // Interacción con pies de los luchadores: correr sobre escombros los patea
      if (G && G.fighters) {
        for (let fi = 0; fi < G.fighters.length; fi++) {
          const f = G.fighters[fi];
          if (!f || !f.alive || !f.pos) continue;
          const fdx = d.x - f.pos.x, fdz = d.z - f.pos.z;
          const fDist = Math.hypot(fdx, fdz);
          if (fDist < 0.85 && Math.abs(d.y - f.pos.y) < 0.7) {
            const fsp = Math.hypot(f.vel ? f.vel.x : 0, f.vel ? f.vel.z : 0);
            if (fsp > 1.8) {
              const push = 2.4 + Math.min(fsp * 0.6, 6.0);
              d.vx += (fdx / (fDist || 1)) * push + (f.vel ? f.vel.x * 0.4 : 0);
              d.vz += (fdz / (fDist || 1)) * push + (f.vel ? f.vel.z * 0.4 : 0);
              if (d.y - (gy + h) < 0.35) {
                d.vy = Math.max(d.vy, 3.0 + Math.min(fsp * 0.35, 5.0));
              }
              d.wx = rnd(-14, 14);
              d.wy = rnd(-14, 14);
            }
          }
        }
      }
    }

    // Actualiza matrices de InstancedMesh
    const M = DEB.m;
    M.count = A.length;
    for (let i = 0; i < A.length; i++) {
      const d = A[i], k = d.life < 0.6 ? Math.max(0.01, d.life / 0.6) : 1;
      _de.set(d.rx, d.ry, 0);
      _dq.setFromEuler(_de);
      _dm.compose(_dv.set(d.x, d.y, d.z), _dq, _ds.set(d.sx * k, d.sy * k, d.sz * k));
      M.setMatrixAt(i, _dm);
      M.setColorAt(i, d.c);
    }
    M.visible = A.length > 0;
    M.instanceMatrix.needsUpdate = true;
    if (M.instanceColor) M.instanceColor.needsUpdate = true;
  }

  function updateSlabs(dt) {
    const SM = SLABS.m;
    if (!SM) return;
    const S = SLABS.a;
    for (let i = S.length - 1; i >= 0; i--) {
      S[i].age += dt;
      if (S[i].age >= S[i].life) {
        S[i] = S[S.length - 1];
        S.pop();
      }
    }
    SM.count = S.length;
    for (let i = 0; i < S.length; i++) {
      const s = S[i];
      let nOff = s.popN, scaleK = 1;
      if (s.age < s.rise) {
        const u = Math.max(0, s.age / s.rise);
        const ez = 1 - Math.pow(1 - u, 3);
        nOff = s.startN + (s.popN - s.startN) * ez;
      } else if (s.age > s.life - 0.85) {
        const u = Math.min(1, (s.age - (s.life - 0.85)) / 0.85);
        const u2 = u * u;
        nOff = s.popN + (s.startN - 0.35 - s.popN) * u2;
        scaleK = Math.max(0.01, 1 - u2 * 0.85);
      }
      _dv.set(s.bx + s.nx * nOff, s.by + s.ny * nOff, s.bz + s.nz * nOff);
      _dq.set(s.qx, s.qy, s.qz, s.qw);
      _ds.set(s.sx * scaleK, s.sy * scaleK, s.sz * scaleK);
      _dm.compose(_dv, _dq, _ds);
      SM.setMatrixAt(i, _dm);
      SM.setColorAt(i, s.c);
    }
    SM.visible = S.length > 0;
    SM.instanceMatrix.needsUpdate = true;
    if (SM.instanceColor) SM.instanceColor.needsUpdate = true;
  }

  // Resolución de colisión física entre dos luchadores (evita que se traspasen)
  function resolveFighterCollisions(f1, f2) {
    if (!f1 || !f2 || !f1.alive || !f2.alive || !f1.pos || !f2.pos) return;
    const dy = Math.abs(f1.pos.y - f2.pos.y);
    if (dy > 1.8) return;
    const dx = f1.pos.x - f2.pos.x, dz = f1.pos.z - f2.pos.z;
    const dist = Math.hypot(dx, dz);
    const minDist = 0.88;
    if (dist < minDist && dist > 0.001) {
      const overlap = (minDist - dist) * 0.5;
      const nx = dx / dist, nz = dz / dist;
      f1.pos.x += nx * overlap;
      f1.pos.z += nz * overlap;
      f2.pos.x -= nx * overlap;
      f2.pos.z -= nz * overlap;
      if (f1.vel && f2.vel) {
        const rvx = f1.vel.x - f2.vel.x, rvz = f1.vel.z - f2.vel.z;
        const velAlongNormal = rvx * nx + rvz * nz;
        if (velAlongNormal < 0) {
          f1.vel.x -= nx * velAlongNormal * 0.4;
          f1.vel.z -= nz * velAlongNormal * 0.4;
          f2.vel.x += nx * velAlongNormal * 0.4;
          f2.vel.z += nz * velAlongNormal * 0.4;
        }
      }
    }
  }

  // Detección de impacto contra muros (Wall-Splat estilo anime)
  const _splatPos = new THREE.Vector3();
  function checkWallSplat(f, b, speed, normal) {
    if (!f || !b || speed < 5.5) return;
    _splatPos.copy(f.pos).setY(f.pos.y + 1.0);
    const pos = _splatPos;
    if (window.comicPop) window.comicPop(pos, '¡SLAM!', 'burst-orange', 38);
    if (window.sfx) { window.sfx('heavy', pos, 0.95); window.sfx('break', pos, 0.85); }
    if (window.shakeFrom) window.shakeFrom(pos, 0.4);
    if (window.ringAt) window.ringAt(pos, '#ff2a3c', 2.8, 0.3);
    if (window.burst) window.burst(pos, 16, '#ffe066', 7, 0.16, 0.45);
    if (window.DESTRUCTION && typeof window.DESTRUCTION.worldDamage === 'function') {
      window.DESTRUCTION.worldDamage(pos, 2.2, 1.2, 18, 1.2, normal);
    }
    f.vel.x *= -0.35;
    f.vel.z *= -0.35;
    f.vel.y = Math.max(f.vel.y, 4.0);
    if (f.state) f.state.stun = Math.max(f.state.stun || 0, 0.65);
  }

  // Exportar API del módulo de física
  const PHYSICS = {
    DEB,
    SLABS,
    spawnDebris,
    spawnRockCrater,
    surfaceColorAt,
    ultimaVariante: () => LAST_VARIANT,
    wallBoxAt,
    materialSmoke,
    destUpdate,
    resolveFighterCollisions,
    checkWallSplat
  };

  window.PHYSICS = PHYSICS;
  window.spawnDebris = spawnDebris;
  window.spawnRockCrater = spawnRockCrater;
  window.destUpdate = destUpdate;

})(window);
