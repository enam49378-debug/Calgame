// ============================================================================
// js/graficos/ojos_skin.js
// Editor de ojos animados 3D para tu skin de Minecraft, galería de outfits
// guardados y carga de archivos PNG locales.
// ============================================================================
window.CF_GRAFICOS = window.CF_GRAFICOS || {};

CF_GRAFICOS.crearOjosSkin = function (dep) {
  const {
    $, G, SH, OJOS_FILA,
    ojosLeer, ojosEscribir, ojosDesdeSkin, ojosRepintar, ojosHuecos,
    normalizeSkin, detectSlim, setCustomSkin, cfSkinBody, headPortrait,
    mcPintarRecientes, netShareSkin, sfx,
  } = dep;

  // El diseño de los ojos se guarda dentro del PNG de la skin (ver ojosLeer en js/graficos/expresiones.js).
  const OJO = { o: null, borrar: false, pintando: false, ult: '' };
  const rgbHex = c => '#' + [c[0], c[1], c[2]].map(v => (v | 0).toString(16).padStart(2, '0')).join('');
  const hexRgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 255];

  const ojoFilaDe = o => {
    const alto = o && o.alto === 1 ? 1 : 2;
    const f = o && Number.isInteger(o.fila) ? o.fila : OJOS_FILA;
    return Math.max(2, Math.min(8 - alto, f));
  };

  function ojoCeldaTipo(x, y, alto, fila = OJOS_FILA) {
    if (y === fila - 1 && [1, 2, 5, 6].includes(x)) return 'ceja';
    if (y >= fila && y < fila + alto) {
      if (x === 1 || x === 6) return 'blanco';
      if (x === 2 || x === 5) return 'pupila';
    }
    return null;
  }

  function ojoGuardar(msg) {
    if (!G.customSkin) return;
    ojosEscribir(G.customSkin, OJO.o);
    try { localStorage.setItem('bsb_skin', G.customSkin.toDataURL()); } catch (e) { }
    netShareSkin();
    if (msg) $('skinmsg').textContent = msg;
  }

  // Aplica el diseño al personaje del menú al instante (sin rehacer el modelo si se puede)
  function ojoVista() {
    const f = SH.fig;
    if (f && f.faceCtx && !f.facePreset) {
      if (OJO.o && f.eyes3d) ojosRepintar(f, OJO.o);
      else {
        f.ojosCF = OJO.o;
        if (!OJO.o && f.eyes3d) {
          f.eyes3d.grp.parent && f.eyes3d.grp.parent.remove(f.eyes3d.grp);
          f.eyes3d = null;
          f.faceCtx.putImageData(f.faceOrig, 8, 8);
          f.faceCtx.putImageData(f.hatOrig, 40, 8);
          f.model.tex.needsUpdate = true;
        }
      }
    }
    ojoDibujar();
  }

  function ojoDibujar() {
    const cv = $('ojocv'); if (!cv) return;
    const g = cv.getContext('2d'), S = 32, o = OJO.o, sk = G.customSkin;
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, 256, 256);
    if (!sk || !o) return;
    g.drawImage(sk, 8, 8, 8, 8, 0, 0, 256, 256);
    g.drawImage(sk, 40, 8, 8, 8, 0, 0, 256, 256);
    const fila = ojoFilaDe(o);
    // lo que no se pinta queda apagado
    g.fillStyle = 'rgba(3,8,20,.22)';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (!ojoCeldaTipo(x, y, o.alto, fila)) g.fillRect(x * S, y * S, S, S);
    g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1;
    for (let i = 1; i < 8; i++) {
      g.beginPath(); g.moveTo(i * S + .5, 0); g.lineTo(i * S + .5, 256);
      g.moveTo(0, i * S + .5); g.lineTo(256, i * S + .5); g.stroke();
    }
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const t = ojoCeldaTipo(x, y, o.alto, fila); if (!t) continue;
      const c = o.celdas[x + ',' + y];
      if (t !== 'ceja' || (c && c[3])) {
        g.fillStyle = c && c[3] ? `rgb(${c[0]},${c[1]},${c[2]})` : '#000';
        g.fillRect(x * S, y * S, S, S);
      } else {
        g.fillStyle = 'rgba(255,255,255,.08)';
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(x * S + i * 8, y * S + j * 8, 8, 8);
      }
      g.strokeStyle = t === 'ceja' ? '#ffd400' : t === 'pupila' ? '#5ad2ff' : '#ffffff';
      g.lineWidth = 2; g.setLineDash([5, 4]);
      g.strokeRect(x * S + 2, y * S + 2, S - 4, S - 4);
      g.setLineDash([]);
    }
  }

  function ojoPaleta() {
    const box = $('ojopal'); if (!box) return;
    box.innerHTML = '';
    const cols = new Map(), sk = G.customSkin;
    ['#ffffff', '#000000'].forEach(h => cols.set(h, 99));
    if (sk) {
      const d = sk.getContext('2d', { willReadFrequently: true }).getImageData(8, 8, 8, 8).data;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) {
        const h = rgbHex([d[i], d[i + 1], d[i + 2]]);
        cols.set(h, (cols.get(h) || 0) + 1);
      }
    }
    [...cols.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14).forEach(([h]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.style.background = h; b.title = h;
      b.addEventListener('click', () => { $('ojocol').value = h; OJO.borrar = false; $('ojogoma').classList.remove('on'); });
      box.appendChild(b);
    });
  }

  // Pone la pestaña de ojos al día con la skin actual
  function ojosUI() {
    const sk = G.customSkin;
    OJO.o = sk ? ojosLeer(sk) : null;
    const alto = OJO.o ? OJO.o.alto : 0;
    document.querySelectorAll('#ojotipo button').forEach(b => {
      b.classList.toggle('on', +b.dataset.alto === alto);
      b.disabled = !sk;
    });
    $('ojo-badge').textContent = !sk ? 'NECESITA TU SKIN' : alto === 1 ? 'STEVE · 1×' : alto === 2 ? 'ALEX · 2×' : 'SIN OJOS';
    $('ojo-hint').textContent = !sk
      ? 'Primero pon tu skin (con tu usuario de Minecraft o subiendo el PNG) y luego elige sus ojos.'
      : 'Elige el tamaño de los ojos de tu skin: Steve tiene ojos de 1 píxel de alto y Alex de 2.';
    $('ojoed').classList.toggle('hidden', !OJO.o);
    if (OJO.o) {
      const fila = ojoFilaDe(OJO.o);
      OJO.o.fila = fila;
      $('ojolid').value = rgbHex(OJO.o.parpado);
      const fl = $('ojofila-lbl');
      if (fl) fl.textContent = 'Fila ' + fila;
      if ($('ojo-up')) $('ojo-up').disabled = fila <= 2;
      if ($('ojo-dn')) $('ojo-dn').disabled = fila >= 8 - OJO.o.alto;
      ojoPaleta();
    }
    ojoDibujar();
  }

  document.querySelectorAll('#ojotipo button').forEach(b => b.addEventListener('click', () => {
    if (!G.customSkin) return;
    const alto = +b.dataset.alto, prev = OJO.o;
    if (!alto) {
      OJO.o = null;
      ojoGuardar('Ojos quitados: tu skin vuelve a tener la cara quieta.');
    } else if (!prev || prev.alto !== alto) {
      // cambia de tamaño: la cara se lee de la skin (sin los agujeros) y se conservan las cejas y colores pintados
      const fPrev = prev ? ojoFilaDe(prev) : OJOS_FILA;
      const nuevo = ojosDesdeSkin(G.customSkin, alto, fPrev);
      if (prev) {
        nuevo.parpado = prev.parpado;
        nuevo.hueco = prev.hueco;
      }
      OJO.o = nuevo;
      ojoGuardar(`Ojos de ${alto === 1 ? 'Steve (1×)' : 'Alex (2×)'} puestos. Ahora píntalos para que queden como tu skin.`);
    }
    sfx('select');
    ojosUI();
    ojoVista();
  }));

  // Pinta un píxel de la cara de la skin (capa base) y quita el del sombrero encima, para borrar ojos viejos o retocar
  function ojoPiel(x, y, c) {
    const g = G.customSkin.getContext('2d', { willReadFrequently: true });
    g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    g.fillRect(8 + x, 8 + y, 1, 1);
    g.clearRect(40 + x, 8 + y, 1, 1);
    OJO.piel = true;
  }

  // La cara del personaje del menú toma los píxeles nuevos de la skin al instante
  function ojoPielVista() {
    const f = SH.fig, g = G.customSkin.getContext('2d', { willReadFrequently: true });
    if (f && f.faceCtx && !f.facePreset) {
      f.faceOrig = g.getImageData(8, 8, 8, 8);
      f.hatOrig = g.getImageData(40, 8, 8, 8);
      if (OJO.o) ojosHuecos(f, OJO.o);
      else {
        f.faceCtx.putImageData(f.faceOrig, 8, 8);
        f.faceCtx.putImageData(f.hatOrig, 40, 8);
        f.model.tex.needsUpdate = true;
      }
    }
  }

  function ojoPintar(e) {
    const o = OJO.o; if (!o) return;
    const r = $('ojocv').getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left) / r.width * 8);
    const y = Math.floor((e.clientY - r.top) / r.height * 8);
    if (x < 0 || x > 7 || y < 0 || y > 7) return;
    const t = ojoCeldaTipo(x, y, o.alto, ojoFilaDe(o));
    if (!t) {
      if (OJO.borrar) return;
      const c = hexRgb($('ojocol').value), key = 'p' + x + ',' + y + ':' + c.join();
      if (key === OJO.ult) return;
      OJO.ult = key;
      ojoPiel(x, y, c);
      if ($('ojosim').checked) ojoPiel(7 - x, y, c);
      ojoPielVista();
      ojoDibujar();
      return;
    }
    const c = OJO.borrar ? (t === 'ceja' ? [0, 0, 0, 0] : null) : hexRgb($('ojocol').value);
    if (!c) return;
    const key = x + ',' + y + ':' + c.join();
    if (key === OJO.ult) return;
    OJO.ult = key;
    o.celdas[x + ',' + y] = c;
    if ($('ojosim').checked) o.celdas[(7 - x) + ',' + y] = c;
    ojoVista();
  }

  $('ojocv').addEventListener('pointerdown', e => { OJO.pintando = true; OJO.ult = ''; $('ojocv').setPointerCapture(e.pointerId); ojoPintar(e); });
  $('ojocv').addEventListener('pointermove', e => { if (OJO.pintando) ojoPintar(e); });
  const ojoFin = () => {
    if (!OJO.pintando) return;
    OJO.pintando = false;
    ojoGuardar();
    if (OJO.piel) {
      OJO.piel = false;
      cfSkinBody(G.customSkin);
      headPortrait(G.customSkin, $('skinprev'));
      ojoPaleta();
    }
  };
  $('ojocv').addEventListener('pointerup', ojoFin);
  $('ojocv').addEventListener('pointercancel', ojoFin);
  $('ojocv').addEventListener('contextmenu', e => e.preventDefault());
  $('ojogoma').addEventListener('click', () => { OJO.borrar = !OJO.borrar; $('ojogoma').classList.toggle('on', OJO.borrar); });
  $('ojocol').addEventListener('input', () => { OJO.borrar = false; $('ojogoma').classList.remove('on'); });
  $('ojolid').addEventListener('input', e => {
    if (!OJO.o) return;
    const c = hexRgb(e.target.value);
    OJO.o.parpado = c;
    OJO.o.hueco = [c[0] * .38 | 0, c[1] * .34 | 0, c[2] * .34 | 0, 255];
    ojoVista();
  });
  $('ojolid').addEventListener('change', () => ojoGuardar());
  $('ojolimpia').addEventListener('click', () => {
    if (!OJO.o || !G.customSkin) return;
    const piel = OJO.o.parpado, fila = ojoFilaDe(OJO.o);
    for (let r = -1; r <= OJO.o.alto; r++) for (let x = 0; x < 8; x++) {
      const y = fila + r;
      if (y < 0 || y > 7) continue;
      if (ojoCeldaTipo(x, y, OJO.o.alto, fila)) continue;
      if (r === -1 && x !== 3 && x !== 4) continue; // la fila de las cejas solo entre ellas (el pelo de los lados se respeta)
      ojoPiel(x, y, piel);
    }
    ojoPielVista(); ojoDibujar(); OJO.pintando = true; ojoFin();
    $('skinmsg').textContent = 'Ojos viejos borrados de la textura: ahora solo se ven los ojos 3D.';
  });
  $('ojoauto').addEventListener('click', () => {
    if (!OJO.o || !G.customSkin) return;
    OJO.o = ojosDesdeSkin(G.customSkin, OJO.o.alto, ojoFilaDe(OJO.o));
    ojoGuardar('Ojos copiados de la cara de tu skin.');
    ojosUI();
    ojoVista();
  });
  function moverFilaOjos(delta) {
    if (!OJO.o || !G.customSkin) return;
    const cur = ojoFilaDe(OJO.o), next = Math.max(2, Math.min(8 - OJO.o.alto, cur + delta));
    if (next === cur) return;
    const nuevo = ojosDesdeSkin(G.customSkin, OJO.o.alto, next);
    nuevo.parpado = OJO.o.parpado;
    nuevo.hueco = OJO.o.hueco;
    OJO.o = nuevo;
    ojoGuardar(`Altura de ojos ajustada (fila ${next}).`);
    sfx('select');
    ojosUI();
    ojoVista();
  }
  if ($('ojo-up')) $('ojo-up').addEventListener('click', () => moverFilaOjos(-1));
  if ($('ojo-dn')) $('ojo-dn').addEventListener('click', () => moverFilaOjos(1));
  // La cámara del menú se acerca a la cara mientras pintas los ojos
  $('ojoed').addEventListener('pointerenter', () => { SH.faceZoom = true; });
  $('ojoed').addEventListener('pointerleave', () => { if (!OJO.pintando) SH.faceZoom = false; });

  // ---- Outfits: skins guardadas (con sus ojos) ----
  const OUTF_MAX = 12;
  function outfLeer() {
    try {
      const a = JSON.parse(localStorage.getItem('bsb_outfits') || '[]');
      return Array.isArray(a) ? a.filter(x => x && typeof x.d === 'string' && x.d.startsWith('data:image/png')).slice(0, OUTF_MAX) : [];
    } catch (e) {
      return [];
    }
  }

  function outfEscribir(a) {
    try {
      localStorage.setItem('bsb_outfits', JSON.stringify(a));
      return true;
    } catch (e) {
      $('outf-msg').textContent = 'No hay espacio para guardar más outfits en este navegador.';
      return false;
    }
  }

  function outfPintar() {
    const box = $('outfits'); if (!box) return;
    box.innerHTML = '';
    const lista = outfLeer();
    $('outf-count').textContent = `${lista.length} / ${OUTF_MAX}`;
    if (!lista.length) {
      const p = document.createElement('p');
      p.className = 'outf-empty';
      p.textContent = 'Aún no tienes outfits guardados.';
      box.appendChild(p);
      return;
    }
    lista.forEach((it, i) => {
      const card = document.createElement('div');
      card.className = 'outf';
      card.title = 'Ponerte ' + (it.n || 'este outfit');
      const cv = document.createElement('canvas');
      cv.width = 16; cv.height = 32; cv.className = 'px';
      const img = new Image();
      img.onload = () => { const c = normalizeSkin(img); if (c) cfSkinBody(c, cv, detectSlim(c)); };
      img.src = it.d;
      const nm = document.createElement('span');
      nm.textContent = it.n || 'Outfit';
      if (it.ojos) {
        const b = document.createElement('i');
        b.className = 'outf-ojo'; b.textContent = '👁'; b.title = 'Con ojos animados';
        card.appendChild(b);
      }
      const del = document.createElement('button');
      del.type = 'button'; del.className = 'outf-del'; del.textContent = '✕'; del.title = 'Borrar outfit';
      del.addEventListener('click', ev => {
        ev.stopPropagation();
        const a = outfLeer(); a.splice(i, 1); outfEscribir(a); outfPintar();
        $('outf-msg').textContent = `Outfit "${it.n}" borrado.`;
      });
      card.append(cv, nm, del);
      card.addEventListener('click', () => {
        const im = new Image();
        im.onload = () => {
          const c = normalizeSkin(im); if (!c) return;
          G.mcName = it.mc || '';
          try {
            localStorage.setItem('bsb_skin', c.toDataURL());
            if (it.mc) localStorage.setItem('bsb_mc', it.mc); else localStorage.removeItem('bsb_mc');
          } catch (e) { }
          setCustomSkin(c, `Outfit "${it.n}" puesto.`);
          mcPintarRecientes();
          sfx('select');
        };
        im.src = it.d;
      });
      box.appendChild(card);
    });
  }

  $('outfsave').addEventListener('click', () => {
    if (!G.customSkin) { $('outf-msg').textContent = 'Primero pon una skin para poder guardarla.'; return; }
    const a = outfLeer();
    if (a.length >= OUTF_MAX) { $('outf-msg').textContent = `Ya tienes ${OUTF_MAX} outfits: borra uno para guardar otro.`; return; }
    const n = ($('outfname').value.trim() || G.mcName || `Outfit ${a.length + 1}`).slice(0, 20);
    a.unshift({ n, d: G.customSkin.toDataURL('image/png'), mc: G.mcName || '', ojos: !!ojosLeer(G.customSkin), t: Date.now() });
    if (!outfEscribir(a)) return;
    $('outfname').value = '';
    outfPintar();
    sfx('select');
    $('outf-msg').textContent = `Outfit "${n}" guardado${ojosLeer(G.customSkin) ? ' con sus ojos animados' : ''}.`;
  });
  $('outfname').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') $('outfsave').click(); });

  // Subida de archivo PNG local para skin
  $('skinfile').addEventListener('change', e => {
    const file = e.target.files && e.target.files[0]; if (!file) return;
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const c = normalizeSkin(img); URL.revokeObjectURL(url);
      if (!c) { $('skinmsg').textContent = 'Ese PNG no es una skin: tiene que medir 64×64 o 64×32.'; return; }
      G.mcName = '';
      setCustomSkin(c, `Skin cargada${detectSlim(c) ? ' (brazos finos)' : ''}. Se usa con el peleador elegido.`);
      try { localStorage.setItem('bsb_skin', c.toDataURL()); localStorage.removeItem('bsb_mc'); } catch (err) { }
      mcPintarRecientes();
    };
    img.onerror = () => { URL.revokeObjectURL(url); $('skinmsg').textContent = 'No se pudo leer la imagen. Probá con otro PNG.'; };
    img.src = url;
    e.target.value = '';
  });

  ojosUI();
  outfPintar();

  return { OJO, ojosUI, ojoVista, ojoDibujar, outfPintar };
};
