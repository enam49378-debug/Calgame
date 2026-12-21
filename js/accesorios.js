/* ===== ACCESORIOS CON FÍSICA (para cualquier personaje) =====
   Cada accesorio se define en su carpeta  personajes/<id>/Accesorios/<nombre>/accesorio.js  con:
     CF_ACCESORIO({ id, personaje, ... })
   y se carga en index.html antes de game.js. Ver docs/ACCESORIOS.md.

   Tipos de piezas dentro de un accesorio:
     piezas:  cubos fijos pegados a un hueso (anillo de bufanda, hombrera, cinturón...)
     cadenas: tiras de cubitos con física (pelo, plumas, colas, cintas, capas, colgantes).
              Se simulan en el mundo (Verlet): quedan atrás al arrancar, se pasan al frenar, rebotan al caer,
              les pega el viento del clima y no atraviesan el cuerpo.
     update:  código propio (accesorios especiales como la capucha de Javi).

   Huesos: torso, head, armL, armR, legL, legR (modelo Minecraft de 1 px = 1/16).
   Coordenadas en píxeles del hueso: x a la derecha del personaje es -x, y hacia arriba, +z hacia el frente.
     torso: de y=0 (cintura) a y=12 (cuello), x de -4 a 4, z de -2 a 2
     head:  de y=0 (cuello) a y=8, x de -4 a 4, z de -4 a 4
   Solo se ve con la vista privada (CF_BETA). Este archivo se ejecuta dentro de game.js (usa PX, V3, WX, ...). */
window.CF_ACCESORIOS_DEFS = window.CF_ACCESORIOS_DEFS || [];
window.CF_ACCESORIO = window.CF_ACCESORIO || (def => window.CF_ACCESORIOS_DEFS.push(def));

(window.CF_HABILIDADES = window.CF_HABILIDADES || []).push(function (A) {
  with (A) {
    const DEFS = window.CF_ACCESORIOS_DEFS;
    const visible = () => !!(window.CF_BETA && window.CF_BETA.on);
    const Q = THREE.Quaternion, M4 = THREE.Matrix4;
    const DOWN = new V3(0, -1, 0);
    const _a = new V3(), _b = new V3(), _c2 = new V3(), _q = new Q(), _q2 = new Q(), _inv = new M4();
    // cajas del cuerpo para que las cadenas no lo atraviesen (píxeles, en el espacio de cada hueso)
    const CAJAS = {
      torso: [-4.3, 4.3, 0, 12.4, -2.3, 2.3],
      head: [-4.6, 4.6, 0, 8.6, -4.6, 4.6],
      legL: [-2.3, 2.3, -12, 0, -2.3, 2.3],
      legR: [-2.3, 2.3, -12, 0, -2.3, 2.3],
    };

    // ---------- texturas: cada pieza/segmento tiene su cuadrito de 8×8 en una textura chica pixelada ----------
    const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };
    function pintarCuadro(g, x, y, col, estilo) {
      g.fillStyle = col; g.fillRect(x, y, 8, 8);
      g.fillStyle = shade(col, 1.18); g.fillRect(x, y, 8, 1); g.fillRect(x, y, 1, 8);   // luz arriba-izquierda
      g.fillStyle = shade(col, .72); g.fillRect(x, y + 7, 8, 1); g.fillRect(x + 7, y, 1, 8);   // sombra abajo-derecha
      if (estilo === 'rayas') { g.fillStyle = shade(col, .8); g.fillRect(x, y + 3, 8, 2); }
      if (estilo === 'pluma') { g.fillStyle = shade(col, 1.3); g.fillRect(x + 3, y, 2, 8); }   // raquis claro en el centro
      if (estilo === 'lente') { g.fillStyle = shade(col, 1.6); g.fillRect(x + 2, y + 2, 4, 4); g.fillStyle = '#ffffff'; g.fillRect(x + 3, y + 3, 2, 2); }   // lente que brilla
      if (estilo === 'costura') { g.fillStyle = shade(col, 1.35); for (let k = 1; k < 8; k += 2) g.fillRect(x + k, y + 1, 1, 1); }
      if (estilo === 'puntos') { g.fillStyle = shade(col, 1.25); g.fillRect(x + 2, y + 2, 1, 1); g.fillRect(x + 5, y + 5, 1, 1); }
    }
    function texturaDe(def) {
      if (def._tex) return def._tex;
      const cuadros = [];
      for (const p of def.piezas || []) p._cell = cuadros.push([p.color || '#ffffff', p.estilo]) - 1;
      for (const c of def.cadenas || []) {
        c._cells = [];
        const cols = c.colores || ['#ffffff'];
        for (let i = 0; i < c.segmentos; i++) {
          const col = i === c.segmentos - 1 && c.punta ? c.punta : cols[i % cols.length];
          c._cells.push(cuadros.push([col, c.estilo]) - 1);
        }
      }
      const per = 8, cols = 8, rows = Math.max(1, Math.ceil(cuadros.length / cols));
      const cv = document.createElement('canvas'); cv.width = per * cols; cv.height = per * rows;
      const g = cv.getContext('2d');
      cuadros.forEach(([col, est], i) => pintarCuadro(g, (i % cols) * per, Math.floor(i / cols) * per, col, est));
      const tex = new THREE.CanvasTexture(cv);
      tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
      def._tex = tex; def._grid = { cols, rows }; return tex;
    }
    // caja de w×h×d píxeles con todas sus caras mapeadas al cuadro `cell`; colgando hacia -y desde el origen si `colgar`
    function cajaCelda(def, w, h, d, cell, colgar) {
      const geo = new THREE.BoxGeometry(w * PX, h * PX, d * PX);
      if (colgar) geo.translate(0, -h * PX / 2, 0);
      const { cols, rows } = def._grid, cx = cell % cols, cy = Math.floor(cell / cols), e = .04;
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        const u = (cx + e + uv.getX(i) * (1 - 2 * e)) / cols, v = 1 - (cy + e + (1 - uv.getY(i)) * (1 - 2 * e)) / rows;
        uv.setXY(i, u, v);
      }
      uv.needsUpdate = true;
      return addOutlineOffset(geo, .3 * PX);
    }
    function malla(geo, mat, sombra) {
      const me = new THREE.Mesh(geo, mat); me.castShadow = sombra !== false;
      me.add(new THREE.Mesh(geo, OUTLINE_MAT));
      return me;
    }

    // ---------- construir un accesorio sobre un modelo ----------
    // ---------- modelos hechos en Blockbench/BBS (.bbs.json): cubos con UV por cara ----------
    const BBS_CACHE = {};
    function cargarBBS(ruta) {
      return BBS_CACHE[ruta] || (BBS_CACHE[ruta] = fetch(ruta).then(r => r.json()));
    }
    // caras de BoxGeometry: +x, -x, +y, -y, +z, -z. El modelo BBS mira a -Z: su frente es -z y su derecha +x
    const CARAS_BBS = ['right', 'left', 'top', 'bottom', 'back', 'front'];
    function geoCuboBBS(cube, tw, th, inflar) {
      const [w, h, d] = cube.size, [x, y, z] = cube.from, k = inflar || 0;
      const geo = new THREE.BoxGeometry(Math.max(w, .01) * PX + k * PX, Math.max(h, .01) * PX + k * PX, Math.max(d, .01) * PX + k * PX);
      geo.translate((x + w / 2) * PX, (y + h / 2) * PX, (z + d / 2) * PX);
      const uv = geo.attributes.uv;
      for (let fi = 0; fi < 6; fi++) {
        const r = cube.uvs && cube.uvs[CARAS_BBS[fi]];
        for (let q = 0; q < 4; q++) {
          const i = fi * 4 + q, a = uv.getX(i), b = uv.getY(i);
          if (!r) { uv.setXY(i, 0, 0); continue; }
          uv.setXY(i, (r[0] + a * (r[2] - r[0])) / tw, 1 - (r[1] + (1 - b) * (r[3] - r[1])) / th);
        }
      }
      uv.needsUpdate = true;
      if (cube.rotate) {   // giro del cubo alrededor de su origen (grados)
        const o = cube.origin || [0, 0, 0];
        geo.translate(-o[0] * PX, -o[1] * PX, -o[2] * PX);
        geo.applyMatrix4(new M4().makeRotationFromEuler(new THREE.Euler(...cube.rotate.map(v => v * Math.PI / 180), 'ZYX')));
        geo.translate(o[0] * PX, o[1] * PX, o[2] * PX);
      }
      geo.computeVertexNormals();
      return addOutlineOffset(geo, .22 * PX);
    }
    function construirModelo(def, it, m) {
      const M = def.modelo, bone = m[M.hueso || def.hueso || 'head']; if (!bone) return;
      const cont = new THREE.Group(); cont.rotation.y = Math.PI;   // BBS mira a -Z, CalFight a +Z
      const raiz = new THREE.Group(); cont.add(raiz); it.raiz = raiz; it.huesos = {};   // raíz = `N/transform*` de la película; huesos = `N/pose*` por nombre de grupo
      const pos = M.pos || [0, 0, 0]; cont.position.set(pos[0] * PX, pos[1] * PX, pos[2] * PX);
      const e = M.escala == null ? 1 : M.escala; Array.isArray(e) ? cont.scale.set(e[0], e[1], e[2]) : cont.scale.setScalar(e);
      bone.add(cont); it.extra.push(cont);
      const tex = new THREE.TextureLoader().load(M.textura);
      tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
      const mat = fighterToonMaterial(tex, 'cutout', THREE.FrontSide, { spec: def.brillo != null ? def.brillo : .45 });
      m.mats.push(mat); it.mat = mat;
      cargarBBS(M.json).then(J => {
        if (!cont.parent) return;   // el modelo ya se quitó
        const md = J.model || J, [tw, th] = md.texture || [16, 16];
        for (const g of Object.values(md.groups || {})) {
          const gg = new THREE.Group(); raiz.add(gg);
          const o = g.origin || [0, 0, 0]; gg.position.set(o[0] * PX, o[1] * PX, o[2] * PX);
          if (g.rotate) gg.rotation.set(...g.rotate.map(v => v * Math.PI / 180), 'ZYX');
          gg.userData.reposo = { p: gg.position.clone(), q: gg.quaternion.clone() };
          const off = o; it.huesos[g.name || Object.keys(md.groups).find(k => md.groups[k] === g)] = gg;
          for (const c of g.cubes || []) {
            const geo = geoCuboBBS(c, tw, th, M.inflar); geo.translate(-off[0] * PX, -off[1] * PX, -off[2] * PX);
            gg.add(malla(geo, mat, M.sombra));
          }
        }
        cont.visible = it.extra[0] ? it.extra[0].visible : true;
      }).catch(e => console.warn('accesorio', def.id, e));
    }

    // ---------- partes del modelo animadas por la película de BBS (clip.partes) ----------
    // fila = [t, tx, ty, tz (px), r(x,y,z), r2(x,y,z), s(x,y,z)]; se interpola en recta (el conversor ya los deja a <= 1/15 s)
    const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _ea = new THREE.Euler(), _eb = new THREE.Euler(), _v = new THREE.Vector3();
    function muestraFila(rows, t, out) {
      let i = 0; while (i < rows.length - 2 && rows[i + 1][0] <= t) i++;
      const a = rows[i], b = rows[Math.min(i + 1, rows.length - 1)], u = b[0] > a[0] ? Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))) : 0;
      for (let k = 1; k < 13; k++) out[k - 1] = a[k] + (b[k] - a[k]) * u;
      return out;
    }
    const _fila = new Array(12);
    function poner(g, rows, t, esRaiz, reposoP) {
      if (!rows) { if (g.userData.reposo) { g.position.copy(g.userData.reposo.p); g.quaternion.copy(g.userData.reposo.q); } else { g.position.set(0, 0, 0); g.quaternion.identity(); } g.scale.set(1, 1, 1); return; }
      const v = muestraFila(rows, t, _fila);
      _ea.set(v[3], v[4], v[5], 'ZYX'); _eb.set(v[6], v[7], v[8], 'ZYX');
      _qa.setFromEuler(_ea); _qb.setFromEuler(_eb); g.quaternion.copy(_qa).multiply(_qb);
      g.scale.set(v[9], v[10], v[11]);
      const base = esRaiz ? _v.set(0, 0, 0) : g.userData.reposo.p;
      g.position.set(base.x + v[0] * PX, base.y + v[1] * PX, base.z + v[2] * PX);
    }
    function animarPartes(it, f) {
      const M = it.def.modelo; if (!it.raiz || M.parte == null) return;
      const A = f.partesAnim, vivo = !!(A && A.d && A.d[M.parte] && G.time - A.at < .12);   // solo mientras suena un clip con partes
      const D = vivo ? A.d[M.parte] : null, t = vivo ? A.t : 0;
      if (!D && !it._animada) return;                       // sin clip con partes y ya en reposo: nada que hacer
      poner(it.raiz, D && D._raiz, t, true);
      for (const [n, g] of Object.entries(it.huesos)) poner(g, D && D[n], t, false);
      it._animada = !!D;
    }

    function construir(def, f, m) {
      const it = { def, extra: [] };
      if (def.update) { it.custom = true; return it; }
      if (def.modelo) { construirModelo(def, it, m); it.cadenas = []; return it; }
      const tex = texturaDe(def);
      const mat = fighterToonMaterial(tex, 'opaque', THREE.FrontSide, { spec: def.brillo != null ? def.brillo : .3 });
      if (def.emisivo) { mat.emissiveMap = tex; }
      m.mats.push(mat); it.mat = mat;
      // piezas con `luz: true`: material sin sombras (no lo apaga el destello de golpe) y bien brillante para el bloom
      let luzMat = null; const luz = () => luzMat || (luzMat = it.luzMat = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(def.luzFuerza || 1.6, def.luzFuerza || 1.6, def.luzFuerza || 1.6) }));
      for (const p of def.piezas || []) {
        const bone = m[p.hueso || def.hueso || 'torso']; if (!bone) continue;
        const me = malla(cajaCelda(def, p.tam[0], p.tam[1], p.tam[2], p._cell, false), p.luz ? luz() : mat, p.luz ? false : p.sombra);
        me.position.set(p.pos[0] * PX, p.pos[1] * PX, p.pos[2] * PX);
        if (p.rot) me.rotation.set(p.rot[0], p.rot[1] || 0, p.rot[2] || 0);
        bone.add(me); it.extra.push(me);
      }
      it.cadenas = [];
      for (const c of def.cadenas || []) {
        const bone = m[c.hueso || def.hueso || 'torso']; if (!bone) continue;
        const n = c.segmentos, L = c.largo, cont = new THREE.Group(); bone.add(cont); it.extra.push(cont);
        // dirección de reposo de cada segmento (en el hueso): parte de `dir` y se curva de a poco con `curva` [rx, rz] por segmento
        const dir0 = new V3().fromArray(c.dir || [0, -1, 0]).normalize(), dirs = [], rest = [new V3().fromArray(c.pos).multiplyScalar(PX)];
        const curva = c.curva || [0, 0], e = new THREE.Euler();
        for (let i = 0; i < n; i++) {
          e.set(curva[0] * i, 0, curva[1] * i); const d = dir0.clone().applyEuler(e).normalize(); dirs.push(d);
          rest.push(rest[i].clone().addScaledVector(d, L * PX));
        }
        const segs = [];
        for (let i = 0; i < n; i++) {
          const k = n > 1 ? i / (n - 1) : 0, s = 1 - (c.afinar || 0) * k;   // se afina hacia la punta
          const me = malla(cajaCelda(def, c.ancho * s, L + .4, (c.grosor || c.ancho) * s, c._cells[i], true), c.luz ? luz() : mat, c.luz ? false : c.sombra);
          const qr = new Q().setFromUnitVectors(DOWN, dirs[i]);
          cont.add(me); segs.push({ me, qr });
        }
        it.cadenas.push({ c, bone, cont, dirs, rest, segs, n, L: L * PX, p: null, pp: null, cajas: (c.colision || ['torso', 'head']).filter(b => CAJAS[b] && m[b]) });
      }
      return it;
    }
    function quitar(it) {
      for (const o of it.extra) { try { o.parent && o.parent.remove(o); o.traverse(x => x.geometry && x.geometry.dispose()); } catch (e) { } }
      if (it.luzMat) it.luzMat.dispose();
    }

    // ---------- clima que sienten los accesorios ----------
    // viento: 0..1 (preset del clima), con la dirección del viento de la lluvia; bajo techo, nada. moj: qué tan mojada está la tela
    const _clima = { viento: 0, dx: 1, dz: 0, moj: 0 };
    function clima(f) {
      const w = WX && WX.rainUniforms && WX.rainUniforms.uWind ? WX.rainUniforms.uWind.value : null;
      const L = w ? Math.hypot(w.x, w.y) || 1 : 1;
      _clima.dx = w ? w.x / L : 1; _clima.dz = w ? w.y / L : 0;
      let techo = false;
      try { if (WX && WX.roof && f.pos) { const R = WX.roof.image, n = R.width, ix = clamp(Math.floor((f.pos.x + 128) / 256 * n), 0, n - 1), iz = clamp(Math.floor((f.pos.z + 128) / 256 * n), 0, n - 1); techo = R.data[iz * n + ix] / 255 * 64 > f.pos.y + 1.8; } } catch (e) { }
      _clima.viento = techo ? 0 : clamp(((WX && WX.wind) || 0) - .15, 0, 1) / .85;
      const llueve = techo ? 0 : ((WX && WX.rain) || 0);
      f.accMoj = (f.accMoj || 0) + ((llueve > .1 ? 1 : 0) - (f.accMoj || 0)) * (llueve > .1 ? .004 * (1 + llueve * 3) : .0015);   // se moja en unos segundos, se seca lento
      _clima.moj = clamp(f.accMoj * Math.max(llueve, f.accMoj * .6), 0, 1);
      return _clima;
    }

    // ---------- física de una cadena (Verlet en el mundo) ----------
    function simular(ch, f, m, dt, T) {
      const c = ch.c, bm = ch.bone.matrixWorld, n = ch.n;
      // posiciones de reposo en el mundo
      const rw = ch.rest.map(r => r.clone().applyMatrix4(bm));
      if (!ch.p || rw[0].distanceToSquared(ch.p[0]) > 9) {   // primera vez o teletransporte: arranca en reposo
        ch.p = rw.map(v => v.clone()); ch.pp = rw.map(v => v.clone());
      }
      const P = ch.p, PP = ch.pp;
      const Lw = ch.L * _c2.setFromMatrixScale(bm).x;   // largo de cada segmento en el mundo (por si el modelo está escalado)
      if (!(dt > 0)) { P[0].copy(rw[0]); PP[0].copy(rw[0]); dt = 0; }   // pausa de golpe: no simula, solo acompaña al hueso
      // clima: el viento sopla en la misma dirección que la lluvia y con ráfagas; mojada (lluvia) la tela pesa más y flamea menos;
      // bajo techo no hay viento
      const C = clima(f), moj = C.moj;
      const rig = c.rigidez != null ? c.rigidez : .08, peso = (c.peso != null ? c.peso : 1) * (1 + moj * .45), aire = (c.aire != null ? c.aire : .9) * (1 - moj * .03);
      const sp = Math.hypot(f.vel.x, f.vel.z), sopla = (c.viento != null ? c.viento : 1) * C.viento;
      const steps = dt > 0 ? Math.min(4, Math.max(1, Math.ceil(dt / (1 / 120)))) : 0, h = dt / Math.max(1, steps);
      const damp = Math.pow(aire, h * 60), pull = 1 - Math.pow(1 - rig, h * 60);
      const prev0 = PP[0].clone();
      for (let s = 0; s < steps; s++) {
        // el ancla sigue al hueso (interpolado dentro del paso)
        const k = (s + 1) / steps;
        P[0].lerpVectors(prev0, rw[0], k); PP[0].copy(P[0]);
        for (let i = 1; i <= n; i++) {
          const p = P[i], pp = PP[i];
          _a.subVectors(p, pp).multiplyScalar(damp);
          pp.copy(p);
          p.add(_a);
          p.y -= 9.8 * peso * h * h;
          // viento del clima + aleteo al correr (más en la punta)
          const tip = i / n, fl = (c.aleteo != null ? c.aleteo : 1) * tip;
          const corre = Math.min(1, sp / 8) * (1 - moj * .5), rafaga = .55 + .45 * Math.sin(T * 1.7 + i * .4) * Math.sin(T * .63 + 1.3);
          const flamea = sopla * tip * (.6 + .4 * Math.sin(T * (11 + sopla * 6) + i * 2.1));   // con viento fuerte la punta aletea rápido
          p.x += (C.dx * sopla * 7 * rafaga + Math.sin(T * 9 + i * 1.7) * .6 * fl * corre - C.dz * flamea * 2.2) * h * h * 6;
          p.z += (C.dz * sopla * 7 * rafaga + Math.sin(T * 7.3 + i * 2.3) * .5 * fl * corre + C.dx * flamea * 2.2) * h * h * 6;
          p.y += sopla * tip * .8 * rafaga * h * h * 6;   // el viento también la levanta un poco
          // vuelve a su forma (rigidez)
          p.lerp(rw[i], pull * (c.rigidezPunta != null ? 1 - tip * (1 - c.rigidezPunta) : 1));
        }
        // largo fijo de cada segmento (dos pasadas)
        for (let it = 0; it < 2; it++) {
          for (let i = 1; i <= n; i++) {
            const a = P[i - 1], b = P[i];
            _a.subVectors(b, a); const d = _a.length() || 1e-6;
            const fix = (d - Lw) / d;
            if (i === 1) b.addScaledVector(_a, -fix);
            else { a.addScaledVector(_a, fix * .5); b.addScaledVector(_a, -fix * .5); }
          }
        }
        // que no atraviese el cuerpo
        for (const bn of ch.cajas) {
          const box = CAJAS[bn], bw = m[bn].matrixWorld; _inv.copy(bw).invert();
          const r = (c.grosor || c.ancho || 2) * .5 + .3;   // las tiras son planas: el radio es su grosor
          for (let i = 1; i <= n; i++) {
            _b.copy(P[i]).applyMatrix4(_inv).multiplyScalar(1 / PX);
            const x0 = box[0] - r, x1 = box[1] + r, y0 = box[2] - r, y1 = box[3] + r, z0 = box[4] - r, z1 = box[5] + r;
            if (_b.x > x0 && _b.x < x1 && _b.y > y0 && _b.y < y1 && _b.z > z0 && _b.z < z1) {
              const dx0 = _b.x - x0, dx1 = x1 - _b.x, dy0 = _b.y - y0, dy1 = y1 - _b.y, dz0 = _b.z - z0, dz1 = z1 - _b.z;
              const mn = Math.min(dx0, dx1, dy0, dy1, dz0, dz1);
              if (mn === dz0) _b.z = z0; else if (mn === dz1) _b.z = z1; else if (mn === dx0) _b.x = x0; else if (mn === dx1) _b.x = x1; else if (mn === dy0) _b.y = y0; else _b.y = y1;
              P[i].copy(_b.multiplyScalar(PX).applyMatrix4(bw));
            }
          }
        }
      }
      // si algo explotó (NaN o muy lejos), vuelve al reposo
      if (!isFinite(P[n].x) || P[n].distanceToSquared(P[0]) > Math.pow(Lw * n * 2, 2)) { ch.p = null; return; }
      // colocar los segmentos: cada uno va del nodo i al i+1, girado desde su pose de reposo (sin torcerse)
      _inv.copy(ch.cont.matrixWorld).invert();
      for (let i = 0; i < n; i++) {
        const sg = ch.segs[i];
        _a.copy(P[i]).applyMatrix4(_inv); _b.copy(P[i + 1]).applyMatrix4(_inv);
        _c2.subVectors(_b, _a).normalize();
        sg.me.position.copy(_a);
        _q.setFromUnitVectors(ch.dirs[i], _c2);
        sg.me.quaternion.copy(_q.multiply(sg.qr));
      }
    }

    // ---------- accesorios que se caen (caida: { golpe, fuerte, ragdoll, vuelta }) ----------
    // Con un golpe hay una probabilidad de que salga volando de la cabeza: cae con gravedad, gira, rebota en el suelo
    // y queda tirado; a los `vuelta` segundos vuelve a su lugar (con un pequeño "pop").
    const _wq = new Q(), _we = new THREE.Euler(), PISO = new Q().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
    function revisarCaida(it, f, dt) {
      const C = it.def.caida, o = it.extra[0]; if (!C || !o) return;
      const st = it.caida || (it.caida = { hp: f.hp, rag: f.ragdoll || 0, cool: 1, tirado: null });
      const dmg = st.hp - f.hp, ragNuevo = (f.ragdoll || 0) > 0 && st.rag <= 0;
      st.hp = f.hp; st.rag = f.ragdoll || 0; st.cool -= dt;
      if (st.tirado || st.cool > 0 || f.alive === false || !o.parent) return;
      let prob = 0;
      if (dmg > 0) prob = dmg >= (C.umbral || 10) ? (C.fuerte != null ? C.fuerte : .3) : (C.golpe != null ? C.golpe : .04);
      if (ragNuevo) prob = Math.max(prob, C.ragdoll != null ? C.ragdoll : .55);
      if (window.CF_FORZAR_CAIDA) { prob = 1; window.CF_FORZAR_CAIDA = false; }
      if (!(prob > 0) || Math.random() > prob) return;
      soltar(it, f, o);
    }
    function soltar(it, f, o) {
      const st = it.caida;
      st.casa = { parent: o.parent, pos: o.position.clone(), quat: o.quaternion.clone(), scale: o.scale.clone() };
      // cuelga del root del modelo (si el modelo se borra, los lentes tirados se van con él), pero se simula en el mundo
      const root = f.model && f.model.root; if (!root) return;
      root.updateMatrixWorld(true); o.updateMatrixWorld(true); root.attach(o);
      const ang = Math.random() * TAU, h = 1 + Math.random() * 1.5;
      st.tirado = {
        t: 0, quieto: false, root, p: o.getWorldPosition(new V3()), q: o.getWorldQuaternion(new Q()),
        v: new V3(f.vel.x * .6 + Math.cos(ang) * h, 3.6 + Math.random() * 2.2 + Math.max(0, f.vel.y) * .4, f.vel.z * .6 + Math.sin(ang) * h),
        w: new V3((Math.random() - .5) * 22, (Math.random() - .5) * 16, (Math.random() - .5) * 22),
      };
    }
    function devolver(it) {
      const st = it.caida, o = it.extra[0], c = st.casa; st.tirado = null; st.cool = 2.5;
      if (!c || !c.parent) return;
      c.parent.add(o); o.position.copy(c.pos); o.quaternion.copy(c.quat); o.scale.copy(c.scale).multiplyScalar(.01);
      st.pop = { t: 0, s: c.scale.clone() };
    }
    function moverTirado(it, f, dt) {
      const st = it.caida, D = st.tirado, o = it.extra[0], C = it.def.caida;
      D.t += dt;
      if (!D.quieto) {
        D.v.y -= 22 * dt;
        { const C = clima(f); D.v.x += C.dx * C.viento * 9 * dt; D.v.z += C.dz * C.viento * 9 * dt; }   // en el aire, el viento la arrastra
        D.p.addScaledVector(D.v, dt);
        _we.set(D.w.x * dt, D.w.y * dt, D.w.z * dt); D.q.multiply(_wq.setFromEuler(_we));
        const g = groundAt(D.p.x, D.p.z) + .035;
        if (D.p.y < g) {   // rebote en el suelo
          D.p.y = g;
          if (D.v.y < -1.2) { D.v.y *= -.32; D.v.x *= .55; D.v.z *= .55; D.w.multiplyScalar(.5); }
          else { D.v.set(0, 0, 0); D.quieto = true; }
        }
      } else {   // queda acostado en el piso con su giro
        _wq.copy(PISO); _we.setFromQuaternion(D.q, 'YXZ');
        _wq.premultiply(new Q().setFromAxisAngle(new V3(0, 1, 0), _we.y));
        D.q.slerp(_wq, Math.min(1, dt * 10));
      }
      // del mundo al espacio del root del modelo (que sigue al personaje)
      D.root.updateMatrixWorld(true);
      o.position.copy(D.p); D.root.worldToLocal(o.position);
      o.quaternion.copy(D.root.getWorldQuaternion(new Q()).invert().multiply(D.q));
      if (D.t > (C.vuelta || 4.5) && f.alive !== false) devolver(it);
    }

    // ---------- por personaje, cada cuadro ----------
    function update(f, m, dt, T) {
      if (!f.ch || !m || !m.torso) return;
      let S = f.acc;
      if (S && S.model !== m) { S.items.forEach(quitar); S = f.acc = null; }   // el modelo cambió (morph)
      const show = visible();
      if (!S) {
        const defs = m.skinModelo ? [] : DEFS.filter(d => d.personaje === f.ch.id);   // con una skin del juego (Ali...) no van el pelo ni la ropa del peleador
        if (!defs.length) { f.acc = { model: m, items: [] }; return; }
        if (!show) return;
        S = f.acc = { model: m, items: defs.map(d => construir(d, f, m)) };
      }
      if (!S.items.length) return;
      let sim = false;
      for (const it of S.items) {
        if (it.custom) { it.def.update(f, m, dt, T, show); continue; }
        if (it.def.caida && show && dt > 0) {
          revisarCaida(it, f, dt);
          if (it.caida && it.caida.tirado) moverTirado(it, f, dt);
          const P = it.caida && it.caida.pop;
          if (P) { P.t += dt; const k = Math.min(1, P.t / .22), e = 1 + Math.sin(k * Math.PI) * .25; it.extra[0].scale.copy(P.s).multiplyScalar(k * e || .01); if (k >= 1) { it.extra[0].scale.copy(P.s); it.caida.pop = null; } }
        }
        if (it.def.modelo && it.def.modelo.parte != null) animarPartes(it, f);
        const tirado = it.caida && it.caida.tirado;
        const vis = show && (tirado ? !f.cineHide : f.alive !== false && !f.cineHide) && !(it.def.cuando && !it.def.cuando(f));
        for (const o of it.extra) o.visible = vis;
        if (vis && it.cadenas.length) sim = true;
      }
      if (!sim) return;
      m.root.updateMatrixWorld(true);
      for (const it of S.items) if (!it.custom && it.cadenas && it.extra[0] && it.extra[0].visible)
        for (const ch of it.cadenas) simular(ch, f, m, Math.min(dt, 1 / 20), T);
    }
    A.ACCESORIOS = { update, defs: DEFS, soltar(f, id) { const it = f && f.acc && f.acc.items.find(i => i.def.id === id); if (it && it.def.caida && it.extra[0] && !(it.caida && it.caida.tirado)) { it.caida = it.caida || { hp: f.hp, rag: f.ragdoll || 0, cool: 0, tirado: null }; soltar(it, f, it.extra[0]); } }, reiniciar(f) { if (f && f.acc) { f.acc.items.forEach(quitar); f.acc = null; } } };
  }
});
