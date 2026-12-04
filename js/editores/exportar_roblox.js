// Exportador de mapa a Roblox Studio (.glb). Recorre los modelos 3D del mapa y los guarda con su jerarquia, nombres, colores y texturas.
// En Roblox Studio: Avatar > Importador 3D (o Archivo > Importar 3D) > elegir el .glb. Las colisiones se ponen despues en Studio.
(function () {
  'use strict';
  const S_DEF = 2.65;   // personaje CalFight ~1.9 u  ->  Roblox ~5 studs (misma escala que el exportador de la ciudad vieja)
  const MAX_INST = 6000;

  // ---- piezas nativas: caja, cilindro, esfera y planos se convierten en Parts de Roblox (con colision); lo demas va al .glb ----
  const xe = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u001f]/g, ' ');
  function primKind(o) {
    const g = o.geometry; if (!g || !g.type || !g.attributes || !g.attributes.position) return null;
    if (Array.isArray(o.material)) return null;
    const t = g.type, pr = g.parameters || {};
    if (t === 'BoxGeometry' || t === 'PlaneGeometry') return 'box';
    if (t === 'SphereGeometry' && (pr.phiLength === undefined || pr.phiLength > 6.2) && (pr.thetaLength === undefined || pr.thetaLength > 3.1)) return 'ball';
    if (t === 'CircleGeometry' && (pr.thetaLength === undefined || pr.thetaLength > 6.2)) return 'disc';
    if (t === 'CylinderGeometry' && !pr.openEnded && (pr.thetaLength === undefined || pr.thetaLength > 6.2) && Math.abs((pr.radiusTop || 0) - (pr.radiusBottom || 0)) < 0.08 * Math.max(pr.radiusTop || 0, pr.radiusBottom || 0, .001)) return 'cyl';
    return null;
  }
  // matriz mundial (columnas) -> Part. Devuelve null si no se puede.
  function partXml(o, M, kind, S, stat) {
    const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox; if (!bb) return '';
    const e = M.elements, sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]), sz = Math.hypot(e[8], e[9], e[10]);
    if (!sx || !sy || !sz) return '';
    const R = [[e[0] / sx, e[4] / sy, e[8] / sz], [e[1] / sx, e[5] / sy, e[9] / sz], [e[2] / sx, e[6] / sy, e[10] / sz]];   // R[fila][col]
    const lx = bb.max.x - bb.min.x, ly = bb.max.y - bb.min.y, lz = bb.max.z - bb.min.z, cx = (bb.max.x + bb.min.x) / 2, cy = (bb.max.y + bb.min.y) / 2, cz = (bb.max.z + bb.min.z) / 2;
    // centro del bbox en el mundo
    const W = [e[0] * cx + e[4] * cy + e[8] * cz + e[12], e[1] * cx + e[5] * cy + e[9] * cz + e[13], e[2] * cx + e[6] * cy + e[10] * cz + e[14]];
    let size, shape = 1, Rf = R;
    const mul = (A, B) => A.map((r, i) => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
    const dx = lx * sx, dy = ly * sy, dz = lz * sz;
    if (kind === 'box') size = [dx, dy, dz];
    else if (kind === 'ball') { shape = 0; size = [dx, dy, dz]; }
    else {
      shape = 2; let ax = 1;   // eje del cilindro: el lado que no se parece a los otros dos
      if (kind === 'disc') { ax = (lz <= lx && lz <= ly) ? 2 : (ly <= lx ? 1 : 0); }
      else { const t = .12 * Math.max(lx, ly, lz); if (Math.abs(lx - lz) < t) ax = 1; else if (Math.abs(lx - ly) < t) ax = 2; else ax = 0; }
      const h = ax === 0 ? dx : ax === 1 ? dy : dz, d = ax === 0 ? (dy + dz) / 2 : ax === 1 ? (dx + dz) / 2 : (dx + dy) / 2;
      size = [Math.max(h, .05), d, d];
      const M2 = ax === 0 ? [[1, 0, 0], [0, 1, 0], [0, 0, 1]] : ax === 1 ? [[0, -1, 0], [1, 0, 0], [0, 0, 1]] : [[0, 0, -1], [0, 1, 0], [1, 0, 0]];
      Rf = mul(R, M2);
    }
    size = size.map(v => Math.min(2048, Math.max(.05, v * S)));
    const m = o.material || {}, c = m.color || { r: .7, g: .7, b: .7 }, to8 = v => Math.round(Math.min(1, Math.max(0, v)) * 255);
    const col = (255 * 16777216) + (to8(c.r) << 16) + (to8(c.g) << 8) + to8(c.b);
    const em = m.emissive, neon = em && (em.r + em.g + em.b) > .4 && (m.emissiveIntensity === undefined || m.emissiveIntensity >= .7);
    const tr = m.transparent ? Math.min(.95, Math.max(0, 1 - (m.opacity === undefined ? 1 : m.opacity))) : 0;
    stat.partes++;
    return '<Item class="Part" referent="RBX' + (++stat.id) + '"><Properties><string name="Name">' + xe(o.userData && o.userData.mapItem ? (o.userData.mapItem.label || o.name || 'Pieza') : (o.name || 'Pieza')) + '</string>' +
      '<bool name="Anchored">true</bool><token name="Shape">' + shape + '</token><token name="Material">' + (neon ? 288 : 272) + '</token>' +
      '<Color3uint8 name="Color3uint8">' + col + '</Color3uint8><float name="Transparency">' + tr.toFixed(2) + '</float>' +
      ['TopSurface', 'BottomSurface', 'LeftSurface', 'RightSurface', 'FrontSurface', 'BackSurface'].map(k => '<token name="' + k + '">0</token>').join('') +
      '<Vector3 name="size"><X>' + size[0].toFixed(3) + '</X><Y>' + size[1].toFixed(3) + '</Y><Z>' + size[2].toFixed(3) + '</Z></Vector3>' +
      '<CoordinateFrame name="CFrame"><X>' + (W[0] * S).toFixed(3) + '</X><Y>' + (W[1] * S).toFixed(3) + '</Y><Z>' + (W[2] * S).toFixed(3) + '</Z>' +
      '<R00>' + Rf[0][0].toFixed(5) + '</R00><R01>' + Rf[0][1].toFixed(5) + '</R01><R02>' + Rf[0][2].toFixed(5) + '</R02>' +
      '<R10>' + Rf[1][0].toFixed(5) + '</R10><R11>' + Rf[1][1].toFixed(5) + '</R11><R12>' + Rf[1][2].toFixed(5) + '</R12>' +
      '<R20>' + Rf[2][0].toFixed(5) + '</R20><R21>' + Rf[2][1].toFixed(5) + '</R21><R22>' + Rf[2][2].toFixed(5) + '</R22></CoordinateFrame></Properties></Item>';
  }
  const omitir = (o, top, culled) => !o || (o.userData && (o.userData.edDel || o.userData.beachA || (o.userData.mapItem && o.userData.mapItem.del))) ||
    (o.visible === false && !culled.has(o) && !top) || o.isLight || o.isPoints || o.isSprite || o.isLine || o.isCamera || o.isSkinnedMesh;
  const cleanN = t => String(t || '').replace(/[^\w\u00C0-\u024F ()\-.,@]/g, '_').slice(0, 60);
  const itemName = o => { const it = o.userData && o.userData.mapItem; return cleanN((it && (it.label || (it.model && it.model.replace(/_/g, ' ')))) || o.name || (o.isMesh ? 'Pieza' : 'Grupo')); };

  // Proyecto de Roblox (.rbxlx): Workspace > Model "CalFight_Aurora" con jerarquia de Models y Parts anclados.
  function proyecto(roots, opts) {
    opts = opts || {}; const S = opts.scale || S_DEF, culled = opts.culled || new Set(), stat = { partes: 0, id: 1 };
    function walk(o, top) {
      if (omitir(o, top, culled)) return '';
      let inner = '';
      if (o.isMesh) {
        const k = primKind(o);
        if (k) {
          o.updateMatrixWorld(true);
          if (o.isInstancedMesh) { const Mi = o.matrixWorld.clone(), I = new o.matrix.constructor(); for (let i = 0; i < Math.min(o.count, MAX_INST); i++) { o.getMatrixAt(i, I); inner += partXml(o, new o.matrix.constructor().multiplyMatrices(Mi, I), k, S, stat); } }
          else inner += partXml(o, o.matrixWorld, k, S, stat);
        }
      }
      for (const c of o.children) inner += walk(c, false);
      if (!inner) return '';
      return '<Item class="Model" referent="RBX' + (++stat.id) + '"><Properties><string name="Name">' + xe(itemName(o)) + '</string></Properties>' + inner + '</Item>';
    }
    let body = ''; for (const r of roots) body += walk(r, true);
    const xml = '<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="http://www.roblox.com/roblox.xsd" version="4">' +
      '<Item class="Workspace" referent="RBX0"><Properties><string name="Name">Workspace</string></Properties>' +
      '<Item class="Model" referent="RBX1"><Properties><string name="Name">CalFight_Aurora</string></Properties>' + body + '</Item>' +
      '<Item class="SpawnLocation" referent="RBX' + (++stat.id) + '"><Properties><string name="Name">Spawn</string><bool name="Anchored">true</bool><bool name="Neutral">true</bool><float name="Transparency">1</float><bool name="CanCollide">false</bool>' +
      '<Vector3 name="size"><X>6</X><Y>1</Y><Z>6</Z></Vector3><CoordinateFrame name="CFrame"><X>0</X><Y>3</Y><Z>0</Z><R00>1</R00><R01>0</R01><R02>0</R02><R10>0</R10><R11>1</R11><R12>0</R12><R20>0</R20><R21>0</R21><R22>1</R22></CoordinateFrame></Properties></Item>' +
      '</Item></roblox>';
    const bytes = new TextEncoder().encode(xml);
    return { blob: new Blob([bytes], { type: 'application/xml' }), stats: { partes: stat.partes, bytes: bytes.length } };
  }

  async function exportar(roots, opts) {
    opts = opts || {};
    const S = opts.scale || S_DEF, culled = opts.culled || new Set();
    const nodes = [], meshes = [], mats = [], texs = [], imgs = [], samplers = [], accessors = [], views = [], chunks = [];
    let binLen = 0;
    const stats = { nodos: 0, mallas: 0, instancias: 0, saltados: 0 };
    const geoCache = new Map(), matCache = new Map(), texCache = new Map(), imgCache = new Map(), meshCache = new Map();

    const pad4 = n => (n + 3) & ~3;
    function pushView(typed, target) {
      const bytes = new Uint8Array(typed.buffer, typed.byteOffset, typed.byteLength), off = pad4(binLen);
      chunks.push({ off, bytes }); binLen = off + bytes.length;
      views.push({ buffer: 0, byteOffset: off, byteLength: bytes.length, ...(target ? { target } : {}) });
      return views.length - 1;
    }
    function pushAcc(typed, type, comp, target, count, minmax) {
      const a = { bufferView: pushView(typed, target), componentType: comp, count, type };
      if (minmax) { a.min = minmax[0]; a.max = minmax[1]; }
      accessors.push(a); return accessors.length - 1;
    }
    const lin = c => Math.pow(Math.min(1, Math.max(0, c)), 2.2);

    async function imageIndex(tex) {
      const im = tex.image; if (!im) return -1;
      if (imgCache.has(im)) return imgCache.get(im);
      let idx = -1;
      try {
        const w = im.naturalWidth || im.videoWidth || im.width, h = im.naturalHeight || im.videoHeight || im.height;
        if (w && h) {
          const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
          cv.getContext('2d').drawImage(im, 0, 0, w, h);
          const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
          const bytes = new Uint8Array(await blob.arrayBuffer());
          imgs.push({ bufferView: pushView(bytes), mimeType: 'image/png', name: 'tex' + imgs.length }); idx = imgs.length - 1;
        }
      } catch (e) { idx = -1; }
      imgCache.set(im, idx); return idx;
    }
    async function texIndex(tex) {
      if (!tex) return -1;
      if (texCache.has(tex)) return texCache.get(tex);
      const src = await imageIndex(tex); let idx = -1;
      if (src >= 0) {
        const wr = w => w === 1000 ? 10497 : w === 1002 ? 33648 : 33071;
        samplers.push({ magFilter: tex.magFilter === 1003 ? 9728 : 9729, minFilter: tex.magFilter === 1003 ? 9728 : 9987, wrapS: wr(tex.wrapS), wrapT: wr(tex.wrapT) });
        texs.push({ sampler: samplers.length - 1, source: src }); idx = texs.length - 1;
      }
      texCache.set(tex, idx); return idx;
    }
    async function matIndex(m) {
      if (!m) m = { color: { r: .8, g: .8, b: .8 } };
      const key = m.uuid || m; if (matCache.has(key)) return matCache.get(key);
      let col = m.color; if ((!col || col.r === undefined) && m.uniforms) for (const k of ['color', 'uColor', 'baseColor', 'tint']) if (m.uniforms[k] && m.uniforms[k].value && m.uniforms[k].value.r !== undefined) { col = m.uniforms[k].value; break; }
      col = col && col.r !== undefined ? col : { r: .8, g: .8, b: .8 };
      const o = { name: m.name || ('mat' + mats.length), pbrMetallicRoughness: { baseColorFactor: [lin(col.r), lin(col.g), lin(col.b), m.transparent ? Math.min(1, m.opacity === undefined ? 1 : m.opacity) : 1], metallicFactor: 0, roughnessFactor: 1 } };
      const ti = await texIndex(m.map); if (ti >= 0) o.pbrMetallicRoughness.baseColorTexture = { index: ti };
      const em = m.emissive; if (em && (em.r || em.g || em.b) && (m.emissiveIntensity === undefined || m.emissiveIntensity > 0)) {
        const k = m.emissiveIntensity === undefined ? 1 : Math.min(1, m.emissiveIntensity); o.emissiveFactor = [lin(em.r * k), lin(em.g * k), lin(em.b * k)];
        const et = await texIndex(m.emissiveMap); if (et >= 0) o.emissiveTexture = { index: et };
      }
      if (m.transparent && (m.opacity === undefined || m.opacity < .99) || m.alphaTest) o.alphaMode = m.alphaTest ? 'MASK' : 'BLEND';
      if (m.alphaTest) o.alphaCutoff = m.alphaTest;
      if (m.map && m.map.format === 1023 && m.transparent) o.alphaMode = o.alphaMode || 'BLEND';
      if (m.side === 2) o.doubleSided = true;
      mats.push(o); matCache.set(key, mats.length - 1); return mats.length - 1;
    }
    // Una geometria -> lista de primitivas (una por grupo de material). Se comparte entre todos los nodos que la usan.
    function geoPrims(g, flipV) {
      const key = g.uuid + (flipV ? 'f' : 'n'); if (geoCache.has(key)) return geoCache.get(key);
      const pa = g.attributes.position; if (!pa) { geoCache.set(key, null); return null; }
      const n = pa.count, pos = new Float32Array(n * 3), mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const v = (k === 0 ? pa.getX(i) : k === 1 ? pa.getY(i) : pa.getZ(i)) * S; pos[i * 3 + k] = v; if (v < mn[k]) mn[k] = v; if (v > mx[k]) mx[k] = v; }
      const A = { POSITION: pushAcc(pos, 'VEC3', 5126, 34962, n, [mn, mx]) };
      let na = g.attributes.normal; if (!na) { try { g.computeVertexNormals(); na = g.attributes.normal; } catch (e) { } }
      if (na && na.count === n) { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = na.getX(i); a[i * 3 + 1] = na.getY(i); a[i * 3 + 2] = na.getZ(i); } A.NORMAL = pushAcc(a, 'VEC3', 5126, 34962, n); }
      const ua = g.attributes.uv; if (ua && ua.count === n) { const a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = ua.getX(i); a[i * 2 + 1] = flipV ? 1 - ua.getY(i) : ua.getY(i); } A.TEXCOORD_0 = pushAcc(a, 'VEC2', 5126, 34962, n); }
      const ca = g.attributes.color; if (ca && ca.count === n) { const sz = ca.itemSize, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = lin(ca.getX(i)); a[i * 3 + 1] = lin(ca.getY(i)); a[i * 3 + 2] = lin(ca.getZ(i)); } A.COLOR_0 = pushAcc(a, 'VEC3', 5126, 34962, n); }
      const total = g.index ? g.index.count : n;
      const groups = (g.groups && g.groups.length) ? g.groups : [{ start: 0, count: total, materialIndex: 0 }];
      const prims = [];
      for (const gr of groups) {
        const st = gr.start, cnt = Math.min(gr.count === Infinity ? total - st : gr.count, total - st); if (cnt < 3) continue;
        const idx = new Uint32Array(cnt - cnt % 3); for (let i = 0; i < idx.length; i++) idx[i] = g.index ? g.index.getX(st + i) : st + i;
        prims.push({ mi: gr.materialIndex || 0, attributes: A, indices: pushAcc(idx, 'SCALAR', 5125, 34963, idx.length) });
      }
      geoCache.set(key, prims); return prims;
    }
    async function meshIndex(o) {
      const g = o.geometry; if (!g || !g.attributes || !g.attributes.position) return -1;
      const mArr = Array.isArray(o.material) ? o.material : [o.material];
      const flip = !!(mArr[0] && mArr[0].map && mArr[0].map.flipY);
      const key = g.uuid + '|' + mArr.map(m => m && m.uuid).join(',') + '|' + flip;
      if (meshCache.has(key)) return meshCache.get(key);
      const prims = geoPrims(g, flip); let idx = -1;
      if (prims && prims.length) {
        const ps = [];
        for (const p of prims) ps.push({ attributes: p.attributes, indices: p.indices, mode: 4, material: await matIndex(mArr[Math.min(p.mi, mArr.length - 1)]) });
        meshes.push({ name: o.name || 'malla' + meshes.length, primitives: ps }); idx = meshes.length - 1; stats.mallas++;
      }
      meshCache.set(key, idx); return idx;
    }
    const q = new Float32Array(4);
    function trs(o, node) {
      const p = o.position, r = o.quaternion, s = o.scale;
      node.translation = [p.x * S, p.y * S, p.z * S];
      if (r.x || r.y || r.z || r.w !== 1) node.rotation = [r.x, r.y, r.z, r.w];
      if (s.x !== 1 || s.y !== 1 || s.z !== 1) node.scale = [s.x, s.y, s.z];
    }
    const clean = t => String(t || '').replace(/[^\wÀ-ɏ ()\-.,@]/g, '_').slice(0, 60);
    const nm = o => { const it = o.userData && o.userData.mapItem; return clean((it && (it.label || (it.model && it.model.replace(/_/g, ' ')))) || o.name || (o.isMesh ? 'Pieza' : 'Grupo')); };

    async function walk(o, parentList, top) {
      if (!o || (o.userData && (o.userData.edDel || o.userData.beachA || (o.userData.mapItem && o.userData.mapItem.del)))) { stats.saltados++; return; }
      if (o.visible === false && !culled.has(o) && !top) { stats.saltados++; return; }
      if (o.isLight || o.isPoints || o.isSprite || o.isLine || o.isCamera || o.isSkinnedMesh) { stats.saltados++; return; }
      const node = { name: nm(o) }; trs(o, node);
      const my = nodes.length; nodes.push(node); parentList.push(my); stats.nodos++;
      if (o.isMesh && !(opts.soloComplejas && primKind(o))) {
        if (o.isInstancedMesh) {
          const mi = await meshIndex(o); const kids = [], m4 = new o.matrix.constructor(), P = new o.position.constructor(), Q = new o.quaternion.constructor(), Sc = new o.scale.constructor();
          if (mi >= 0) for (let i = 0; i < Math.min(o.count, MAX_INST); i++) {
            o.getMatrixAt(i, m4); m4.decompose(P, Q, Sc);
            const c = { name: node.name + ' ' + (i + 1), mesh: mi, translation: [P.x * S, P.y * S, P.z * S] };
            if (Q.x || Q.y || Q.z || Q.w !== 1) c.rotation = [Q.x, Q.y, Q.z, Q.w];
            if (Sc.x !== 1 || Sc.y !== 1 || Sc.z !== 1) c.scale = [Sc.x, Sc.y, Sc.z];
            nodes.push(c); kids.push(nodes.length - 1); stats.instancias++;
          }
          if (kids.length) node.children = kids;
        } else { const mi = await meshIndex(o); if (mi >= 0) node.mesh = mi; }
      }
      const kids = node.children || [];
      for (const c of o.children) await walk(c, kids, false);
      if (kids.length) node.children = kids;
      if (opts.soloComplejas && node.mesh === undefined && !kids.length && nodes.length - 1 === my) { nodes.pop(); parentList.pop(); stats.nodos--; }
    }

    const rootKids = [];
    for (const r of roots) await walk(r, rootKids, true);
    // las raices viven en el mundo: se les aplica su matriz mundial (sus padres no se exportan)
    const gltf = { asset: { version: '2.0', generator: 'CalFight Studio' }, scene: 0, scenes: [{ name: 'CalFight_Aurora', nodes: [nodes.length] }], nodes: [], buffers: [{ byteLength: 0 }], bufferViews: views, accessors, materials: mats, meshes, ...(texs.length ? { textures: texs, images: imgs, samplers } : {}) };
    gltf.nodes = nodes.concat([{ name: 'CalFight_Aurora', children: rootKids }]);
    // bytes
    const total = pad4(binLen); const bin = new Uint8Array(total); for (const c of chunks) bin.set(c.bytes, c.off);
    gltf.buffers[0].byteLength = total;
    const js = new TextEncoder().encode(JSON.stringify(gltf)), jl = pad4(js.length), jb = new Uint8Array(jl); jb.fill(32); jb.set(js);
    const out = new Uint8Array(12 + 8 + jl + 8 + total), dv = new DataView(out.buffer);
    dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, out.length, true);
    dv.setUint32(12, jl, true); dv.setUint32(16, 0x4E4F534A, true); out.set(jb, 20);
    dv.setUint32(20 + jl, total, true); dv.setUint32(24 + jl, 0x004E4942, true); out.set(bin, 28 + jl);
    return { blob: new Blob([out], { type: 'model/gltf-binary' }), stats: Object.assign(stats, { bytes: out.length, texturas: texs.length, materiales: mats.length }) };
  }
  window.CF_ROBLOX_EXPORT = { exportar, proyecto };
})();
