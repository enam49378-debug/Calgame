// ============================================================================
// js/red/skin_namemc.js
// Carga de skins de Minecraft por nombre de usuario (o enlace de NameMC)
// y dibujo de la vista previa de cuerpo entero en el menú.
// ============================================================================
window.CF_RED = window.CF_RED || {};

CF_RED.crearSkinNameMC = function (dep) {
  const { $, G, normalizeSkin, detectSlim, setCustomSkin, sfx } = dep;

  // NameMC no deja que otras webs lean sus imágenes directamente, así que priorizamos
  // la textura oficial de Mojang (textures.minecraft.net) y servicios compatibles con CORS.
  const MC_FUENTES = (n, id, skinUrl) => [
    ...(skinUrl ? [skinUrl] : []),
    ...(id ? [
      `https://mc-heads.net/skin/${id}`,
      `https://visage.surgeplay.com/processedskin/${id}`,
      `https://crafatar.com/skins/${id}`,
    ] : []),
    `https://mc-heads.net/skin/${n}`,
    `https://minotar.net/skin/${n}`,
    `https://mineskin.eu/skin/${n}`,
    `https://visage.surgeplay.com/processedskin/${n}`,
  ];

  // Comprueba el perfil de Minecraft Java (devuelve nombre real, UUID y URL oficial de textura).
  async function mcPerfil(n) {
    try {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 5000);
      const r = await fetch('https://playerdb.co/api/player/minecraft/' + encodeURIComponent(n), { signal: ctl.signal });
      clearTimeout(t);
      const j = await r.json().catch(() => null);
      if (j && j.code === 'player.found' && j.data && j.data.player) {
        const pl = j.data.player;
        const skinUrl = typeof pl.skin_texture === 'string' && /^https:\/\/textures\.minecraft\.net\//i.test(pl.skin_texture) ? pl.skin_texture : '';
        return {
          nombre: pl.username,
          id: String(pl.raw_id || pl.id || '').replace(/-/g, ''),
          skin: skinUrl,
          ok: true,
        };
      }
      if (j && /invalid_username|not.?found|api_failure/i.test(j.code || '')) return { notFound: true };
    } catch (e) { }
    return {};
  }

  // Extrae un nombre válido de Minecraft o UUID desde texto plano o desde cualquier URL de NameMC.
  function mcNombreDe(txt) {
    txt = (txt || '').trim();
    const m = /namemc\.com\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?profile\/([A-Za-z0-9_]{1,16})(?:\.\d+)?/i.exec(txt);
    if (m) return m[1];
    const uuid = /^([0-9a-f]{8})-?([0-9a-f]{4})-?([0-9a-f]{4})-?([0-9a-f]{4})-?([0-9a-f]{12})$/i.exec(txt);
    if (uuid) return uuid.slice(1).join('');
    return /^[A-Za-z0-9_]{1,16}$/.test(txt) ? txt : null;
  }

  function mcCargarImg(url, ms = 9000) {
    return new Promise((ok, mal) => {
      const img = new Image(), t = setTimeout(() => { img.src = ''; mal(new Error('tiempo')); }, ms);
      img.crossOrigin = 'anonymous';
      img.onload = () => { clearTimeout(t); ok(img); };
      img.onerror = () => { clearTimeout(t); mal(new Error('no carga')); };
      img.src = url;
    });
  }

  function mcRecientes() {
    try {
      const a = JSON.parse(localStorage.getItem('bsb_mc_recent') || '[]');
      return Array.isArray(a) ? a.filter(x => typeof x === 'string' && mcNombreDe(x)).slice(0, 6) : [];
    } catch (e) {
      return [];
    }
  }

  function mcPintarRecientes() {
    const box = $('mcrecent'); if (!box) return;
    box.innerHTML = '';
    for (const n of mcRecientes()) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'skn-chip' + (G.mcName && G.mcName.toLowerCase() === n.toLowerCase() ? ' on' : '');
      b.title = 'Usar la skin de ' + n;
      const i = document.createElement('img');
      i.alt = ''; i.loading = 'lazy';
      i.src = `https://mc-heads.net/avatar/${encodeURIComponent(n)}/32`;
      i.onerror = () => i.remove();
      const t = document.createElement('span');
      t.textContent = n;
      b.append(i, t);
      b.addEventListener('click', () => { $('mcname').value = n; mcBuscar(n); });
      box.appendChild(b);
    }
    const nm = $('mcnamemc');
    if (nm) {
      nm.classList.toggle('hidden', !G.mcName);
      if (G.mcName) nm.href = 'https://namemc.com/profile/' + encodeURIComponent(G.mcName);
    }
  }

  let mcBuscando = 0;
  async function mcBuscar(txt) {
    let n = mcNombreDe(txt);
    const btn = $('mcgo');
    if (!n) {
      $('skinmsg').textContent = 'Ese nombre no vale: usa de 1 a 16 letras, números o "_" (o el enlace de tu perfil de NameMC).';
      $('mcname').classList.add('bad');
      return;
    }
    $('mcname').classList.remove('bad');
    const id = ++mcBuscando;
    btn.disabled = true; btn.textContent = '…';
    $('skinmsg').textContent = `Buscando la skin de ${n}…`;
    const perfil = await mcPerfil(n);
    if (id !== mcBuscando) return;
    if (perfil && perfil.notFound) {
      // No existe en Mojang Java: probamos Ely.by (solo devuelve 200 si tiene skin real, nunca Steve por defecto)
      let cEly = null;
      try { cEly = normalizeSkin(await mcCargarImg(`https://skinsystem.ely.by/skins/${encodeURIComponent(n)}.png`, 5000)); } catch (e) { }
      if (id !== mcBuscando) return;
      if (!cEly) {
        btn.disabled = false; btn.textContent = 'Buscar';
        $('skinmsg').textContent = `No existe la cuenta original de Minecraft Java "${n}" (NameMC solo funciona con cuentas Java). Descarga tu skin en PNG y usa "Subir PNG".`;
        $('mcname').classList.add('bad');
        return;
      }
      btn.disabled = false; btn.textContent = 'Buscar';
      G.mcName = n; $('mcname').value = n;
      try { localStorage.setItem('bsb_skin', cEly.toDataURL()); localStorage.setItem('bsb_mc', n); } catch (e) { }
      setCustomSkin(cEly, `¡Skin de ${n} puesta${detectSlim(cEly) ? ' (brazos finos)' : ''}! Se usa con el peleador elegido.`);
      mcPintarRecientes(); sfx('select');
      return;
    }
    if (perfil && perfil.nombre) n = perfil.nombre;
    const cleanId = /^[0-9a-f]{32}$/i.test((perfil && perfil.id) || n) ? ((perfil && perfil.id) || n) : '';
    let c = null;
    for (const url of MC_FUENTES(encodeURIComponent(n), cleanId, perfil && perfil.skin)) {
      try { c = normalizeSkin(await mcCargarImg(url, 6500)); if (c) break; } catch (e) { }
      if (id !== mcBuscando) return;
    }
    if (id !== mcBuscando) return;
    btn.disabled = false; btn.textContent = 'Buscar';
    if (!c) {
      $('skinmsg').textContent = perfil && perfil.notFound
        ? `No existe ninguna cuenta de Minecraft Java llamada "${n}". Revisa el nombre o sube el PNG.`
        : `No pudimos descargar la skin de "${n}". Revisa el nombre (cuenta de Java) o sube el PNG.`;
      $('mcname').classList.add('bad');
      return;
    }
    G.mcName = n;
    $('mcname').value = n;
    try {
      localStorage.setItem('bsb_skin', c.toDataURL());
      localStorage.setItem('bsb_mc', n);
      localStorage.setItem('bsb_mc_recent', JSON.stringify([n, ...mcRecientes().filter(x => x.toLowerCase() !== n.toLowerCase())].slice(0, 6)));
    } catch (e) { }
    setCustomSkin(c, `¡Skin de ${n} puesta${detectSlim(c) ? ' (brazos finos)' : ''}! Se usa con el peleador elegido.`);
    const pn = $('pname-in');
    if (pn && (!pn.value.trim() || pn.value.trim() === 'Jugador')) {
      pn.value = n.slice(0, 16);
      pn.dispatchEvent(new Event('change'));
    }
    mcPintarRecientes();
    sfx('select');
  }

  // Vista de cuerpo entero de la skin (frente), dibujada píxel a píxel
  function cfSkinBody(skin, lienzo, slim) {
    const out = lienzo || $('skinbody'); if (!out || !skin) return;
    const g = out.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, 16, 32);
    const alto = (skin.height || skin.naturalHeight) >= 64;
    const fino = slim != null ? slim : skin === G.customSkin ? G.customSlim : false;
    const aw = fino ? 3 : 4;
    const parte = (sx, sy, w, h, dx, dy, espejo) => {
      if (!espejo) { g.drawImage(skin, sx, sy, w, h, dx, dy, w, h); return; }
      g.save(); g.translate(dx + w, dy); g.scale(-1, 1); g.drawImage(skin, sx, sy, w, h, 0, 0, w, h); g.restore();
    };
    // capa base
    parte(8, 8, 8, 8, 4, 0);
    parte(20, 20, 8, 12, 4, 8);
    parte(44, 20, aw, 12, 4 - aw, 8); // brazo derecho (a la izquierda en pantalla)
    alto ? parte(36, 52, aw, 12, 12, 8) : parte(44, 20, aw, 12, 12, 8, true);
    parte(4, 20, 4, 12, 4, 20);
    alto ? parte(20, 52, 4, 12, 8, 20) : parte(4, 20, 4, 12, 8, 20, true);
    // segunda capa (gorro, chaqueta, mangas, pantalón)
    parte(40, 8, 8, 8, 4, 0);
    if (alto) {
      parte(20, 36, 8, 12, 4, 8);
      parte(44, 36, aw, 12, 4 - aw, 8);
      parte(52, 52, aw, 12, 12, 8);
      parte(4, 36, 4, 12, 4, 20);
      parte(4, 52, 4, 12, 8, 20);
    }
    if (lienzo) return;
    const tag = $('skintag');
    if (tag) tag.textContent = skin === G.customSkin && G.customSkin ? (G.mcName ? G.mcName.toUpperCase() : 'TU SKIN') : 'SKIN DEL PELEADOR';
  }

  // Conectar botones y restaurar último usuario usado
  $('mcgo').addEventListener('click', () => mcBuscar($('mcname').value));
  $('mcname').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); mcBuscar($('mcname').value); } });
  $('mcname').addEventListener('input', () => $('mcname').classList.remove('bad'));

  window.cfSkinBody = cfSkinBody;
  try { G.mcName = localStorage.getItem('bsb_mc') || ''; if (G.mcName) $('mcname').value = G.mcName; } catch (e) { }
  mcPintarRecientes();

  return { MC_FUENTES, mcPerfil, mcNombreDe, mcCargarImg, mcRecientes, mcPintarRecientes, mcBuscar, cfSkinBody };
};
