/* ===== LECTOR Y TRADUCTOR DE HUESOS DE ROBLOX (R15 y R6 -> CALFIGHT VOXEL) =====
   Lee animaciones exportadas desde Roblox Studio:
     1) JSON generado por tools/exportar_emote_roblox.lua (soporta KeyframeSequence y CurveAnimation)
     2) XML .rbxmx guardado con "Save to File..." desde Roblox Studio (soporta KeyframeSequence y CurveAnimation)
   Convierte las matrices CFrame de Roblox (frente -Z, derecha +X, arriba +Y) al espacio
   de los peleadores de CalFight (frente +Z, izquierda +X, arriba +Y, Euler XYZ) y fusiona
   huesos R15 (UpperArm+LowerArm, UpperLeg+LowerLeg, LowerTorso+UpperTorso) en el rig de 6 huesos.
*/
(function () {
  'use strict';
  const STORAGE_KEY = 'cf_roblox_emotes_v1';
  const STUD_TO_PX = 6.4; // Avatar Roblox ~5 studs == peleador CalFight 32 px
  const DEF_VAL = {
    alz: 0.06, arz: -0.06,
    als: 1, ars: 1, lls: 1, lrs: 1,
    tscx: 1, tscy: 1, tscz: 1,
    hscx: 1, hscy: 1, hscz: 1,
    bsx: 1, bsy: 1, bsz: 1, ssc: 1
  };

  // --- Utilidades de matrices 3x3 y cuaterniones ---
  const I3 = () => [1, 0, 0, 0, 1, 0, 0, 0, 1];
  function mul3(A, B) {
    return [
      A[0]*B[0] + A[1]*B[3] + A[2]*B[6], A[0]*B[1] + A[1]*B[4] + A[2]*B[7], A[0]*B[2] + A[1]*B[5] + A[2]*B[8],
      A[3]*B[0] + A[4]*B[3] + A[5]*B[6], A[3]*B[1] + A[4]*B[4] + A[5]*B[7], A[3]*B[2] + A[4]*B[5] + A[5]*B[8],
      A[6]*B[0] + A[7]*B[3] + A[8]*B[6], A[6]*B[1] + A[7]*B[4] + A[8]*B[7], A[6]*B[2] + A[7]*B[5] + A[8]*B[8]
    ];
  }
  // Conjugación C * R * C con C = diag(-1, 1, -1) (giro 180° en Y: Roblox -Z -> CalFight +Z)
  function flipY180(R) {
    return [
       R[0], -R[1],  R[2],
      -R[3],  R[4], -R[5],
       R[6], -R[7],  R[8]
    ];
  }
  function rotXYZ(x, y, z) {
    const cx = Math.cos(x), sx = Math.sin(x);
    const cy = Math.cos(y), sy = Math.sin(y);
    const cz = Math.cos(z), sz = Math.sin(z);
    return [
      cy * cz, -cy * sz, sy,
      sx * sy * cz + cx * sz, -sx * sy * sz + cx * cz, -sx * cy,
      -cx * sy * cz + sx * sz, cx * sy * sz + sx * cz, cx * cy
    ];
  }
  function eulerXYZ(M) {
    const m02 = Math.max(-1, Math.min(1, M[2]));
    const y = Math.asin(m02);
    let x, z;
    if (Math.abs(m02) < 0.999999) {
      x = Math.atan2(-M[5], M[8]);
      z = Math.atan2(-M[1], M[0]);
    } else {
      x = Math.atan2(M[7], M[4]);
      z = 0;
    }
    return [x, y, z];
  }
  function matToQuat(M) {
    const t = M[0] + M[4] + M[8];
    let w, x, y, z;
    if (t > 0) {
      const s = 0.5 / Math.sqrt(t + 1.0);
      w = 0.25 / s; x = (M[7] - M[5]) * s; y = (M[2] - M[6]) * s; z = (M[3] - M[1]) * s;
    } else if (M[0] > M[4] && M[0] > M[8]) {
      const s = 2.0 * Math.sqrt(1.0 + M[0] - M[4] - M[8]);
      w = (M[7] - M[5]) / s; x = 0.25 * s; y = (M[1] + M[3]) / s; z = (M[2] + M[6]) / s;
    } else if (M[4] > M[8]) {
      const s = 2.0 * Math.sqrt(1.0 + M[4] - M[0] - M[8]);
      w = (M[2] - M[6]) / s; x = (M[1] + M[3]) / s; y = 0.25 * s; z = (M[5] + M[7]) / s;
    } else {
      const s = 2.0 * Math.sqrt(1.0 + M[8] - M[0] - M[4]);
      w = (M[3] - M[1]) / s; x = (M[2] + M[6]) / s; y = (M[5] + M[7]) / s; z = 0.25 * s;
    }
    const len = Math.hypot(w, x, y, z) || 1;
    return [x / len, y / len, z / len, w / len];
  }
  function quatToMat(q) {
    const [x, y, z, w] = q;
    const xx = x*x, yy = y*y, zz = z*z, xy = x*y, xz = x*z, yz = y*z, wx = w*x, wy = w*y, wz = w*z;
    return [
      1 - 2*(yy + zz), 2*(xy - wz),     2*(xz + wy),
      2*(xy + wz),     1 - 2*(xx + zz), 2*(yz - wx),
      2*(xz - wy),     2*(yz + wx),     1 - 2*(xx + yy)
    ];
  }
  function slerpQuat(a, b, t) {
    let bx = b[0], by = b[1], bz = b[2], bw = b[3];
    let dot = a[0]*bx + a[1]*by + a[2]*bz + a[3]*bw;
    if (dot < 0) { dot = -dot; bx = -bx; by = -by; bz = -bz; bw = -bw; }
    if (dot > 0.9995) {
      const rx = a[0] + (bx - a[0]) * t, ry = a[1] + (by - a[1]) * t, rz = a[2] + (bz - a[2]) * t, rw = a[3] + (bw - a[3]) * t;
      const l = Math.hypot(rx, ry, rz, rw) || 1;
      return [rx / l, ry / l, rz / l, rw / l];
    }
    const th = Math.acos(Math.max(-1, Math.min(1, dot)));
    const st = Math.sin(th);
    const wa = Math.sin((1 - t) * th) / st, wb = Math.sin(t * th) / st;
    return [a[0]*wa + bx*wb, a[1]*wa + by*wb, a[2]*wa + bz*wb, a[3]*wa + bw*wb];
  }
  function scaleRot(M, weight) {
    if (!M || weight <= 0) return I3();
    if (weight >= 1) return M;
    return quatToMat(slerpQuat([0, 0, 0, 1], matToQuat(M), weight));
  }
  function mulVec(M, v) {
    return [
      M[0]*v[0] + M[1]*v[1] + M[2]*v[2],
      M[3]*v[0] + M[4]*v[1] + M[5]*v[2],
      M[6]*v[0] + M[7]*v[1] + M[8]*v[2]
    ];
  }

  // Punto más bajo del modelo voxel (para que los pies nunca se hundan en el suelo)
  function lowestY(v) {
    const g = (k, d = 0) => (v[k] != null ? v[k] : d);
    const Ri = rotXYZ(g('ix'), g('iy'), g('iz'));
    const Pi = [g('bx'), 16 + g('by'), g('bz')];
    const Rt = mul3(Ri, rotXYZ(g('tx'), g('ty'), g('tz')));
    const offT = mulVec(Ri, [0, -4, 0]);
    const Pt = [Pi[0] + offT[0], Pi[1] + offT[1], Pi[2] + offT[2]];
    const parts = [
      [Pt, Rt, [8, 12, 4], 6],
      [(() => { const o = mulVec(Rt, [0, 12, 0]); return [Pt[0]+o[0], Pt[1]+o[1], Pt[2]+o[2]]; })(), mul3(Rt, rotXYZ(g('hx'), g('hy'), g('hz'))), [8, 8, 8], 4]
    ];
    for (const [sg, pre] of [[-1, 'ar'], [1, 'al']]) {
      const o = mulVec(Rt, [sg * 6, 10, 0]);
      parts.push([[Pt[0]+o[0], Pt[1]+o[1], Pt[2]+o[2]], mul3(Rt, rotXYZ(g(pre+'x'), g(pre+'y'), g(pre+'z', -0.06 * sg))), [4, 12, 4], -4]);
    }
    for (const [sg, pre] of [[-1, 'lr'], [1, 'll']]) {
      const o = mulVec(Ri, [sg * 2, -4, 0]);
      parts.push([[Pi[0]+o[0], Pi[1]+o[1], Pi[2]+o[2]], mul3(Ri, rotXYZ(g(pre+'x'), g(pre+'y'), g(pre+'z'))), [4, 12, 4], -6]);
    }
    let lo = 1e9;
    for (const [P, M, sz, cy] of parts) {
      for (const sx of [-0.5, 0.5]) for (const sy of [-0.5, 0.5]) for (const szz of [-0.5, 0.5]) {
        const pt = mulVec(M, [sx * sz[0], cy + sy * sz[1], szz * sz[2]]);
        if (P[1] + pt[1] < lo) lo = P[1] + pt[1];
      }
    }
    return lo;
  }

  // --- Parser de .rbxmx (XML de Roblox Studio: soporta KeyframeSequence y CurveAnimation) ---
  function readPropText(propsEl, name) {
    if (!propsEl) return null;
    for (const ch of propsEl.children) {
      if (ch.getAttribute('name') === name) return ch.textContent;
    }
    return null;
  }
  function readCFrame(propsEl, name) {
    if (!propsEl) return null;
    for (const ch of propsEl.children) {
      if (ch.getAttribute('name') === name) {
        const get = tag => { const el = ch.querySelector(tag); return el ? parseFloat(el.textContent) || 0 : 0; };
        return {
          p: [get('X'), get('Y'), get('Z')],
          r: [get('R00') || 1, get('R01'), get('R02'), get('R10'), get('R11') || 1, get('R12'), get('R20'), get('R21'), get('R22') || 1]
        };
      }
    }
    return null;
  }
  function parseFloatCurveNode(item) {
    const props = Array.from(item.children).find(c => c.tagName === 'Properties');
    const name = readPropText(props, 'Name') || '';
    const vtEl = props && Array.from(props.children).find(c => c.getAttribute('name') === 'ValuesAndTimes');
    if (!vtEl) return { name, keys: [] };
    // Formato texto o base64 en rbxmx (si viene en base64 binario, se requiere el exportador Lua o conversión)
    const raw = (vtEl.textContent || '').trim();
    const nums = raw.match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi);
    if (!nums || nums.length < 2) return { name, keys: [] };
    const keys = [];
    for (let i = 0; i + 1 < nums.length; i += 2) {
      keys.push([parseFloat(nums[i]), parseFloat(nums[i + 1])]);
    }
    return { name, keys };
  }
  function sampleScalar(keys, t) {
    if (!keys || !keys.length) return 0;
    if (t <= keys[0][0]) return keys[0][1];
    if (t >= keys[keys.length - 1][0]) return keys[keys.length - 1][1];
    let lo = 0, hi = keys.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (keys[m][0] <= t) lo = m; else hi = m; }
    const [t0, v0] = keys[lo], [t1, v1] = keys[hi];
    const u = t1 > t0 ? (t - t0) / (t1 - t0) : 0;
    return v0 + (v1 - v0) * u;
  }

  function parseRbxmx(xmlText) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlText, 'application/xml');
    if (doc.querySelector('parsererror')) throw new Error('Archivo XML .rbxmx inválido');
    const items = Array.from(doc.querySelectorAll('Item'));
    const kfs = items.find(el => el.getAttribute('class') === 'KeyframeSequence');
    if (kfs) {
      const kProps = Array.from(kfs.children).find(c => c.tagName === 'Properties');
      const name = readPropText(kProps, 'Name') || 'Emote Roblox';
      const loop = (readPropText(kProps, 'Loop') || 'true').toLowerCase() !== 'false';
      const frames = [];
      const kfEls = Array.from(kfs.children).filter(c => c.tagName === 'Item' && c.getAttribute('class') === 'Keyframe');
      for (const kf of kfEls) {
        const props = Array.from(kf.children).find(c => c.tagName === 'Properties');
        const t = parseFloat(readPropText(props, 'Time') || '0') || 0;
        const bones = {};
        const walkPose = el => {
          for (const ch of el.children) {
            if (ch.tagName === 'Item' && ch.getAttribute('class') === 'Pose') {
              const pp = Array.from(ch.children).find(c => c.tagName === 'Properties');
              const bName = readPropText(pp, 'Name');
              const weight = parseFloat(readPropText(pp, 'Weight') || '1');
              const cf = readCFrame(pp, 'CFrame');
              if (bName && cf && weight > 0.001) {
                bones[bName] = { p: cf.p, r: cf.r };
              }
              walkPose(ch);
            }
          }
        };
        walkPose(kf);
        frames.push({ t, bones });
      }
      frames.sort((a, b) => a.t - b.t);
      const length = frames.length ? Math.max(0.2, frames[frames.length - 1].t) : 1;
      return { name, loop, length, frames };
    }
    const ca = items.find(el => el.getAttribute('class') === 'CurveAnimation');
    if (ca) {
      const cProps = Array.from(ca.children).find(c => c.tagName === 'Properties');
      const name = readPropText(cProps, 'Name') || 'Emote Roblox';
      const loop = (readPropText(cProps, 'Loop') || 'true').toLowerCase() !== 'false';
      const boneCurves = {};
      let maxT = 0;
      const walkFolder = el => {
        for (const ch of el.children) {
          if (ch.tagName !== 'Item') continue;
          const cls = ch.getAttribute('class');
          if (cls === 'Folder') {
            const fp = Array.from(ch.children).find(c => c.tagName === 'Properties');
            const bName = readPropText(fp, 'Name');
            const curves = { pos: {}, rot: {} };
            for (const sub of ch.children) {
              if (sub.tagName !== 'Item') continue;
              const scls = sub.getAttribute('class');
              if (scls === 'Vector3Curve' || scls === 'EulerRotationCurve') {
                const target = scls === 'Vector3Curve' ? curves.pos : curves.rot;
                for (const fc of sub.children) {
                  if (fc.tagName === 'Item' && fc.getAttribute('class') === 'FloatCurve') {
                    const parsed = parseFloatCurveNode(fc);
                    target[parsed.name] = parsed.keys;
                    if (parsed.keys.length) maxT = Math.max(maxT, parsed.keys[parsed.keys.length - 1][0]);
                  }
                }
              }
            }
            if (bName && (Object.keys(curves.pos).length || Object.keys(curves.rot).length)) {
              boneCurves[bName] = curves;
            }
            walkFolder(ch);
          }
        }
      };
      walkFolder(ca);
      if (maxT <= 0) {
        throw new Error('Este .rbxmx usa CurveAnimation binario comprimido: exporta con tools/exportar_emote_roblox.lua en Roblox Studio para sacar el JSON listo.');
      }
      const fps = 30, count = Math.max(2, Math.round(maxT * fps));
      const frames = [];
      for (let i = 0; i <= count; i++) {
        const t = Math.min(i / fps, maxT);
        const bones = {};
        for (const [bName, cv] of Object.entries(boneCurves)) {
          const px = sampleScalar(cv.pos.X, t), py = sampleScalar(cv.pos.Y, t), pz = sampleScalar(cv.pos.Z, t);
          const rx = sampleScalar(cv.rot.X, t), ry = sampleScalar(cv.rot.Y, t), rz = sampleScalar(cv.rot.Z, t);
          bones[bName] = { p: [px, py, pz], r: rotXYZ(rx, ry, rz) };
        }
        frames.push({ t, bones });
      }
      return { name, loop, length: maxT, frames };
    }
    throw new Error('No se encontró ningún KeyframeSequence ni CurveAnimation dentro del .rbxmx');
  }

  // --- Interpolar fotogramas brutos de Roblox a 30 FPS uniformes ---
  function sampleRawBone(frames, bName, t) {
    let prev = null, next = null;
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      if (f.bones && f.bones[bName]) {
        if (f.t <= t + 1e-6) prev = f;
        if (f.t >= t - 1e-6 && !next) next = f;
      }
    }
    if (!prev && !next) return null;
    if (!prev) return next.bones[bName];
    if (!next || prev === next) return prev.bones[bName];
    const u = next.t > prev.t ? (t - prev.t) / (next.t - prev.t) : 0;
    const a = prev.bones[bName], b = next.bones[bName];
    const p = [a.p[0] + (b.p[0] - a.p[0]) * u, a.p[1] + (b.p[1] - a.p[1]) * u, a.p[2] + (b.p[2] - a.p[2]) * u];
    const r = quatToMat(slerpQuat(matToQuat(a.r), matToQuat(b.r), u));
    return { p, r };
  }

  function normBone(raw) {
    if (!raw) return null;
    if (Array.isArray(raw) && raw.length === 12) {
      return { p: [raw[0], raw[1], raw[2]], r: raw.slice(3, 12) };
    }
    if (raw.p && raw.r) return raw;
    return null;
  }

  // --- Retargeter principal: Roblox R15 / R6 -> Clip CalFight 30fps ---
  function retarget(rawAnim, opts = {}) {
    const fps = opts.fps || 30;
    const lowerBlend = opts.lowerBlend != null ? opts.lowerBlend : 0.42;
    const srcFrames = (rawAnim.frames || []).map(f => {
      const bones = {};
      for (const [k, v] of Object.entries(f.bones || {})) {
        const nb = normBone(v);
        if (nb) bones[k] = nb;
      }
      return { t: Number(f.t) || 0, bones };
    }).sort((a, b) => a.t - b.t);

    if (!srcFrames.length) throw new Error('La animación de Roblox no tiene fotogramas');
    const length = Math.max(0.25, Number(rawAnim.length) || srcFrames[srcFrames.length - 1].t || 1);
    const loop = opts.loop != null ? !!opts.loop : (rawAnim.loop !== false);

    // Detectar si es R15 o R6
    const allNames = new Set();
    for (const f of srcFrames) for (const k of Object.keys(f.bones)) allNames.add(k);
    const isR15 = allNames.has('LowerTorso') || allNames.has('UpperTorso') || allNames.has('LeftUpperArm') || allNames.has('RightUpperArm');

    const CHANS = ['bx', 'by', 'bz', 'ix', 'iy', 'iz', 'tx', 'ty', 'tz', 'hx', 'hy', 'hz', 'alx', 'aly', 'alz', 'arx', 'ary', 'arz', 'llx', 'lly', 'llz', 'lrx', 'lry', 'lrz'];
    const nSteps = Math.max(2, Math.round(length * fps));
    const unw = {};
    const unwrap = (k, val) => {
      const prev = unw[k];
      let v = val;
      if (prev != null) {
        while (v - prev > Math.PI) v -= Math.PI * 2;
        while (v - prev < -Math.PI) v += Math.PI * 2;
      }
      unw[k] = v;
      return v;
    };

    const getB = (name, t) => sampleRawBone(srcFrames, name, t);
    const rotOf = b => (b ? flipY180(b.r) : I3());
    const posOf = b => (b ? [-b.p[0] * STUD_TO_PX, b.p[1] * STUD_TO_PX, -b.p[2] * STUD_TO_PX] : [0, 0, 0]);

    const rawRows = [];
    let minFloor = 1e9;
    for (let i = 0; i <= nSteps; i++) {
      const t = Math.min(i / fps, length);
      const vals = {};
      const hrp = getB('HumanoidRootPart', t);

      let R_inner = I3(), P_inner = [0, 0, 0], R_torso = I3();
      let R_head = I3(), R_al = I3(), R_ar = I3(), R_ll = I3(), R_lr = I3();

      if (isR15) {
        const lt = getB('LowerTorso', t), ut = getB('UpperTorso', t);
        const hd = getB('Head', t);
        const lua = getB('LeftUpperArm', t), lla = getB('LeftLowerArm', t);
        const rua = getB('RightUpperArm', t), rla = getB('RightLowerArm', t);
        const lul = getB('LeftUpperLeg', t), lll = getB('LeftLowerLeg', t);
        const rul = getB('RightUpperLeg', t), rll = getB('RightLowerLeg', t);

        R_inner = mul3(rotOf(hrp), rotOf(lt));
        const pH = posOf(hrp), pL = posOf(lt);
        P_inner = [pH[0] + pL[0], pH[1] + pL[1], pH[2] + pL[2]];
        R_torso = rotOf(ut);
        R_head = rotOf(hd);
        R_al = mul3(rotOf(lua), scaleRot(rotOf(lla), lowerBlend));
        R_ar = mul3(rotOf(rua), scaleRot(rotOf(rla), lowerBlend));
        R_ll = mul3(rotOf(lul), scaleRot(rotOf(lll), lowerBlend));
        R_lr = mul3(rotOf(rul), scaleRot(rotOf(rll), lowerBlend));
      } else {
        const tr = getB('Torso', t);
        R_inner = mul3(rotOf(hrp), rotOf(tr));
        const pH = posOf(hrp), pT = posOf(tr);
        P_inner = [pH[0] + pT[0], pH[1] + pT[1], pH[2] + pT[2]];
        R_head = rotOf(getB('Head', t));
        R_al = rotOf(getB('Left Arm', t));
        R_ar = rotOf(getB('Right Arm', t));
        R_ll = rotOf(getB('Left Leg', t));
        R_lr = rotOf(getB('Right Leg', t));
      }

      const writeRot = (keys, M) => {
        const e = eulerXYZ(M);
        vals[keys[0]] = unwrap(keys[0], e[0]);
        vals[keys[1]] = unwrap(keys[1], e[1]);
        vals[keys[2]] = unwrap(keys[2], e[2]);
      };
      vals.bx = P_inner[0]; vals.by = P_inner[1]; vals.bz = P_inner[2];
      writeRot(['ix', 'iy', 'iz'], R_inner);
      writeRot(['tx', 'ty', 'tz'], R_torso);
      writeRot(['hx', 'hy', 'hz'], R_head);
      writeRot(['alx', 'aly', 'alz'], R_al);
      writeRot(['arx', 'ary', 'arz'], R_ar);
      writeRot(['llx', 'lly', 'llz'], R_ll);
      writeRot(['lrx', 'lry', 'lrz'], R_lr);

      const lo = lowestY(vals);
      if (lo < minFloor) minFloor = lo;
      rawRows.push({ t, vals });
    }

    // Ajuste al suelo: evita que el personaje se hunda bajo y=0 (mantiene saltos reales)
    const liftY = minFloor < 0 ? -minFloor : (minFloor > 2.5 ? -minFloor : 0);
    for (const r of rawRows) r.vals.by = (r.vals.by || 0) + liftY;

    // Eliminar canales inactivos para mantener el clip ligero
    const used = CHANS.filter(c => rawRows.some(r => Math.abs((r.vals[c] || 0) - (DEF_VAL[c] || 0)) > 1e-3));
    const samples = rawRows.map(r => [+(r.t.toFixed(3)), ...used.map(c => +((r.vals[c] || 0).toFixed(3)))]);

    return {
      length: +length.toFixed(3),
      loop,
      contacts: [],
      channels: used,
      samples
    };
  }

  function importFromText(text, fallbackName = 'Baile Roblox') {
    const trimmed = (text || '').trim();
    if (!trimmed) throw new Error('Contenido vacío');
    // Extraer bloque entre marcadores si el usuario pegó toda la consola de Roblox Studio
    const m = trimmed.match(/CALFIGHT_RBX_EMOTE_START([\s\S]*?)CALFIGHT_RBX_EMOTE_END/);
    const clean = m ? m[1].trim() : trimmed;

    let name = fallbackName, clip;
    if (clean.startsWith('<')) {
      const raw = parseRbxmx(clean);
      name = raw.name || fallbackName;
      clip = retarget(raw);
    } else {
      const obj = JSON.parse(clean);
      if (obj.channels && obj.samples) {
        name = obj.name || fallbackName;
        clip = { length: obj.length, loop: obj.loop !== false, contacts: [], channels: obj.channels, samples: obj.samples };
      } else if (obj.frames) {
        name = obj.name || fallbackName;
        clip = retarget(obj);
      } else {
        throw new Error('JSON no reconocido: debe tener "frames" (exportador Studio) o "channels"+"samples".');
      }
    }
    return { name: String(name).slice(0, 32), clip };
  }

  // Emotes de Roblox preinstalados por tools/roblox_a_emote.py (se combinan con localStorage)
  const BUNDLED = [
    /* CF_ROBLOX_BUNDLED_BEGIN */
    /* Movidos a carpetas individuales emotes/<nombre>/ (ver js/emote_list.js) */
    /* CF_ROBLOX_BUNDLED_END */
  ];

  function loadStored() {
    try {
      const arr = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function saveStored(arr) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(arr)); } catch (e) { console.warn('roblox_emotes save', e); }
  }

  function saveCustomEmote(name, clip, ico = '🕺') {
    const arr = loadStored();
    const existing = arr.findIndex(e => e.n.toLowerCase() === name.toLowerCase());
    let id;
    if (existing >= 0) {
      id = arr[existing].id;
      arr[existing] = { id, n: name, ico, clipName: 'rbx_' + id, clip };
    } else {
      id = 400 + arr.reduce((mx, e) => Math.max(mx, (e.id || 399) - 399), 0);
      arr.push({ id, n: name, ico, clipName: 'rbx_' + id, clip });
    }
    saveStored(arr);
    return { id, n: name, ico, clipName: 'rbx_' + id, clip };
  }

  function getAll() {
    return BUNDLED.concat(loadStored());
  }

  window.CF_ROBLOX_EMOTES = {
    parseRbxmx,
    retarget,
    importFromText,
    saveCustomEmote,
    loadStored,
    getAll,
    BUNDLED
  };
})();
