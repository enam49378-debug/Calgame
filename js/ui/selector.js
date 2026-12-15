// Escena y ficha del selector de personajes estilo Zenless Zone Zero
// Se separó de js/game.js. game.js crea el módulo en el mismo lugar donde estaba el código, pasándole lo que necesita.
window.CF_UI = window.CF_UI || {};

window.CF_UI.crearSelector = function crearSelector(D) {
  'use strict';
  const { $, AWAKE_DUR, Animator, CHARS, G, POSE, Parts, STAT_NAMES, TAU, V3, WEAPONS, ZZZ_U, addEyes, bbSet, buildFighterModel, buildTrack, charSkin, copyCanvas, disposeModel, eyeGlow, glowMat, headPortrait, javiBBTrack, jlLocomotion, pixTex, rand, ringAt, setSpear, setupFace, sfx, stancePose, startTwirl, twirlAngle, updateFace } = D;

  const ZZZ_RANK = { mattux: 'S', javi: 'S', sebolla: 'S', randi: 'S', jesuluto: 'S', sunn: 'S', capitan: 'S', sekza: 'A', redbird: 'A', gato: 'A', rocket: 'A', ukyo: 'A' };
  const ZZZ_TAGS = { gap: 'Acercamiento', proj: 'A distancia', aoe: 'En área', close: 'Cuerpo a cuerpo', gb: 'Rompe guardia', counter: 'Contraataque', buff: 'Mejora', cine: 'Cinemática' };
  const ZZZ_SVGS = {
    m1: '<path fill="currentColor" d="M20.7 3.3l-1.4 5.2-2.6-2.6L8.2 14.4l2.1 2.1-1.4 1.4-2.1-2.1-2.8 2.8-1.4-1.4 2.8-2.8-2.1-2.1 1.4-1.4 2.1 2.1 8.5-8.5-2.6-2.6z"/>',
    proj: '<path fill="currentColor" d="M3 13h8v-2H3v2zm2-6h10V5H5v2zm4 12h10v-2H9v2zm11.6-7.7L15 6.8v2.7h-4v3h4v2.7l5.6-3.9z"/>',
    aoe: '<path fill="currentColor" d="M12 2l2.2 4.6L19 5l-1.6 4.8L22 12l-4.6 2.2L19 19l-4.8-1.6L12 22l-2.2-4.6L5 19l1.6-4.8L2 12l4.6-2.2L5 5l4.8 1.6L12 2zm0 5.5A4.5 4.5 0 1 0 16.5 12 4.5 4.5 0 0 0 12 7.5z"/>',
    gap: '<path fill="currentColor" d="M13 3L4 14h6l-1 7 9-11h-6l1-7z"/>',
    counter: '<path fill="currentColor" d="M12 2L4 5v6.1c0 5.1 3.4 9.7 8 10.9 4.6-1.2 8-5.8 8-10.9V5l-8-3zm0 4.2l5 1.9v3c0 3.7-2.2 7.1-5 8.1-2.8-1-5-4.4-5-8.1v-3l5-1.9z"/>',
    ult: '<path fill="currentColor" d="M12 1l2.9 6.6L22 8.4l-5.3 4.8 1.5 7-6.2-3.6-6.2 3.6 1.5-7L2 8.4l7.1-.8L12 1z"/>'
  };

  // ================= Escena 3D del selector =================
  const SH = {
    scene: new THREE.Scene(),
    cam: new THREE.PerspectiveCamera(35, innerWidth / innerHeight, .1, 100),
    fig: null,
    t: 0,
    kf: null,
    kfT: 0,
    drop: 0,
    landed: true,
    flourT: 7,
    camZ: 8,
    bg: document.createElement('canvas'),
    spinY: 0,
    spinVel: 0,
    dragOn: false,
    skVar: 'norm',
    skIdx: 1
  };
  {
    const s = SH.scene;
    s.background = new THREE.Color(0x07080d);
    s.fog = new THREE.Fog(0x07080d, 10, 24);
    SH.hemi = new THREE.HemisphereLight(0xc7d2ff, 0x11121a, .56); s.add(SH.hemi);
    const key = new THREE.DirectionalLight(0xffffff, .92); key.position.set(2.4, 5, 5.2); key.castShadow = true; SH.key = key;
    key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -3, right: 3, top: 4, bottom: -2, far: 20 }); s.add(key);
    SH.rim = new THREE.DirectionalLight(0xff4d4d, .95); SH.rim.position.set(-3.2, 3.2, -3.8); s.add(SH.rim);
    SH.rim2 = new THREE.PointLight(0xff4d4d, .55, 6.5); SH.rim2.position.set(0, .35, 1.3); s.add(SH.rim2);
    SH.coolRim = new THREE.DirectionalLight(0xd7ff2f, .22); SH.coolRim.position.set(3.4, 2.8, -3.5); s.add(SH.coolRim);

    const plat = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.72, .2, 12), new THREE.MeshLambertMaterial({ color: 0x151720 }));
    plat.position.y = 0; plat.receiveShadow = true; s.add(plat);
    SH.ring = new THREE.Mesh(new THREE.RingGeometry(1.54, 1.74, 40), glowMat('#ff4d4d', .95));
    SH.ring.rotation.x = -Math.PI / 2; SH.ring.position.y = .12; s.add(SH.ring);
    SH.ring2 = new THREE.Mesh(new THREE.RingGeometry(1.86, 1.94, 40), glowMat('#d7ff2f', .55));
    SH.ring2.rotation.x = -Math.PI / 2; SH.ring2.position.y = .08; s.add(SH.ring2);

    const glowC = document.createElement('canvas'); glowC.width = glowC.height = 64;
    {
      const gg = glowC.getContext('2d'), gr = gg.createRadialGradient(32, 32, 2, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(.55, 'rgba(255,255,255,.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      gg.fillStyle = gr; gg.fillRect(0, 0, 64, 64);
    }
    SH.floorGlow = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 7.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(glowC), color: 0xff4d4d, transparent: true, opacity: .34, depthWrite: false, blending: THREE.AdditiveBlending }));
    SH.floorGlow.rotation.x = -Math.PI / 2; SH.floorGlow.position.y = -.08; SH.floorGlow.visible = false; s.add(SH.floorGlow);
    SH.floorMat = new THREE.MeshPhongMaterial({
      map: pixTex(32, 32, g => { g.fillStyle = '#0c0d14'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#171928'; g.fillRect(0, 0, 32, 1); g.fillRect(0, 0, 1, 32); }),
      shininess: 0, specular: 0x000000
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), SH.floorMat);
    floor.material.map.wrapS = floor.material.map.wrapT = THREE.RepeatWrapping; floor.material.map.repeat.set(20, 20);
    floor.rotation.x = -Math.PI / 2; floor.position.y = -.1; floor.receiveShadow = true; s.add(floor);

    SH.bg.width = 1024; SH.bg.height = 512;
    SH.bgTex = new THREE.CanvasTexture(SH.bg); SH.bgTex.wrapS = THREE.RepeatWrapping;
    const back = new THREE.Mesh(new THREE.PlaneGeometry(24, 12), new THREE.MeshBasicMaterial({ map: SH.bgTex, fog: false }));
    back.position.set(1, 3.6, -5.4); s.add(back);
    SH.parts = new Parts(s, 360);
  }

  function syncStudioBeta(ch) {
    const beta = typeof ZZZ_U !== 'undefined' && ZZZ_U.beta.value > .5 && ZZZ_U.on.value > .5;
    if (SH.hemi) SH.hemi.intensity = beta ? .44 : .56;
    if (SH.rim) SH.rim.intensity = beta ? 1.05 : .92;
    if (SH.rim2) SH.rim2.intensity = beta ? .82 : .55;
    if (SH.coolRim) SH.coolRim.intensity = beta ? .72 : .24;
    if (SH.floorMat) {
      SH.floorMat.shininess = beta ? 85 : 14;
      SH.floorMat.specular.setHex(beta ? 0x283962 : 0x161924);
    }
    if (SH.floorGlow) {
      SH.floorGlow.visible = true;
      if (ch && ch.color) SH.floorGlow.material.color.set(ch.color);
    }
    if (document.body.classList.contains('cf-beta')) {   // tema Boceto: estudio carbón con aros finos en vez de neón
      const carbon = 0x1c1d22; SH.scene.background.setHex(carbon); if (SH.scene.fog) { SH.scene.fog.color.setHex(carbon); SH.scene.fog.near = 12; SH.scene.fog.far = 30; }
      if (SH.floorMat) { SH.floorMat.shininess = 6; SH.floorMat.specular.setHex(0x101114); SH.floorMat.emissive.setHex(0x16171b); }
      if (SH.floorGlow) SH.floorGlow.material.opacity = .14;
      if (SH.ring2) SH.ring2.material.color.set('#f3f1ec');
    }
    if (ch) drawBackdrop(ch);
  }

  // Fondo gráfico ZZZ: degradado limpio, marcas diagonales, semitono punteado y tipografía de agente
  function drawBackdrop(ch) {
    const g = SH.bg.getContext('2d'), w = 1024, h = 512;
    if (window.CF_BOCETO && CF_BOCETO.fondo && document.body.classList.contains('cf-beta')) { CF_BOCETO.fondo(g, w, h, ch); SH.bgTex.needsUpdate = true; return; }   // escenario dibujado del tema Boceto
    const gr = g.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, '#0a0b11'); gr.addColorStop(.55, '#10131e'); gr.addColorStop(1, '#07080d');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);

    // Aura radial de color suave detrás del personaje
    const rg = g.createRadialGradient(w * .38, h * .52, 24, w * .38, h * .52, 340);
    rg.addColorStop(0, ch.color); rg.addColorStop(1, 'rgba(7,8,13,0)');
    g.save(); g.globalAlpha = .20; g.fillStyle = rg; g.fillRect(0, 0, w, h); g.restore();

    // Franjas oblicuas finas
    g.save(); g.globalAlpha = .11; g.fillStyle = ch.color;
    for (let x = -h; x < w + h; x += 96) {
      g.beginPath(); g.moveTo(x, h); g.lineTo(x + 26, h); g.lineTo(x + 26 + h * .58, 0); g.lineTo(x + h * .58, 0); g.closePath(); g.fill();
    }
    g.restore();

    // Tipografía gigante en marca de agua
    g.save(); g.translate(w * .48, h * .60); g.rotate(-.07);
    g.font = '248px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.globalAlpha = .24; g.lineWidth = 3; g.strokeStyle = ch.color; g.strokeText(ch.name.toUpperCase(), 0, 0);
    g.globalAlpha = .06; g.fillStyle = '#ffffff'; g.fillText(ch.name.toUpperCase(), 0, 0);
    g.restore();

    // Cinta de texto técnico estilo ZZZ
    g.globalAlpha = .11; g.fillStyle = '#ffffff'; g.font = '700 18px "Chakra Petch", sans-serif';
    const lineTxt = `ZENITH ARENA // ${ch.role} // ${ch.title.toUpperCase()} // `;
    for (let y = 44; y < h; y += 78) g.fillText(lineTxt.repeat(2), (y * 3) % 240 - 200, y);

    // Matriz de semitono estilo ZZZ
    g.globalAlpha = .24; g.fillStyle = ch.color;
    for (let i = 0; i < 12; i++) {
      for (let j = 0; j < 7; j++) {
        g.beginPath();
        g.arc(w - 42 - i * 18, 34 + j * 18, Math.max(.6, 5.2 - i * .4), 0, TAU);
        g.fill();
      }
    }
    g.globalAlpha = 1;
    SH.bgTex.needsUpdate = true;
  }

  function svgForSkill(key, tags, isUlt) {
    if (isUlt || key === 'G') return ZZZ_SVGS.ult;
    if (key === 'CLIC' || key === 'M1') return ZZZ_SVGS.m1;
    if (tags.includes('counter')) return ZZZ_SVGS.counter;
    if (tags.includes('aoe')) return ZZZ_SVGS.aoe;
    if (tags.includes('proj')) return ZZZ_SVGS.proj;
    if (tags.includes('gap')) return ZZZ_SVGS.gap;
    return ZZZ_SVGS.m1;
  }

  function skillPalette(key, tags, isUlt, chCol) {
    if (isUlt || key === 'G') return '#ff9c2a';
    if (key === 'CLIC') return '#eef2ff';
    if (tags.includes('counter')) return '#3ef0b4';
    if (tags.includes('proj')) return '#4cc9ff';
    if (tags.includes('aoe')) return '#d76bff';
    if (tags.includes('gap')) return '#d7ff2f';
    return chCol || '#ffd45a';
  }

  function buildSkillCatalog(ch, vMode) {
    const id = ch.id || Object.keys(CHARS).find(k => CHARS[k] === ch) || '';
    const tips = ch.consejos || {};
    const list = [];
    const m1Desc = id === 'javi'
      ? 'Combo fluido de 5 golpes con lanza (o 4 a puño limpio). Termina con Uppercut (mantén ESPACIO) o Downslam aéreo.'
      : 'Combo cuerpo a cuerpo de 4 golpes encadenados. Mantén ESPACIO en el 4.º golpe para Uppercut o ataca en picada para Downslam.';
    list.push({
      key: 'CLIC', n: 'Ataque Básico (M1)', d: m1Desc, tags: 'close', cdText: 'COMBO', col: '#eef2ff', tip: 'Combina 3 golpes + habilidad o Q para extender el combo.',
      facts: [['Combo', id === 'javi' ? '5 golpes' : '4 golpes'], ['Variantes', 'Uppercut / Downslam']]
    });

    let arr = ch.skills, prefix = 'S';
    if (vMode === 'awk') { arr = ch.awk || ch.skills; prefix = 'A'; }
    else if (vMode === 'fist') { arr = ch.fist || ch.skills; prefix = 'F'; }
    else if (vMode === 'awkFist') { arr = ch.awkFist || ch.awk || ch.skills; prefix = 'AF'; }

    (arr || []).forEach((s, idx) => {
      const tags = (s.tags || '') + (s.cine ? ' cine' : '');
      const o = s.o || {}, p = o.proj || {};
      const facts = [];
      if (s.cd) facts.push(['Recarga', s.cd + ' s']);
      if (s.r && s.r[1]) facts.push(['Alcance', s.r[0] > 0 ? `${s.r[0]}–${s.r[1]} blq` : `hasta ${s.r[1]} blq`]);
      const dmg = o.dmg || p.dmg;
      if (dmg) facts.push(['Daño', String(dmg)]);
      list.push({
        key: String(idx + 1),
        n: s.n,
        d: s.d,
        tags,
        cdText: s.cd ? s.cd + 's' : 'ACTIVO',
        col: skillPalette(String(idx + 1), tags, false, ch.color),
        tip: tips[prefix + (idx + 1)] || '',
        facts
      });
    });

    if (ch.ult && ch.ult.n && ch.ult.n !== '—') {
      const uTags = ch.ult.tags || 'aoe gb';
      const uDesc = ch.awk
        ? `${ch.ult.d} Al activar reemplaza tus 4 habilidades durante ${AWAKE_DUR} s por: ${ch.awk.map(x => x.n).join(' · ')}.`
        : ch.ult.d;
      list.push({
        key: 'G',
        n: 'Despertar · ' + ch.ult.n,
        d: uDesc,
        tags: uTags + ' cine',
        cdText: 'ULTI',
        isUlt: true,
        col: '#ff9c2a',
        tip: tips.U || `Carga la barra peleando y pulsa G para desatar el despertar (${AWAKE_DUR} s).`,
        facts: [['Duración', AWAKE_DUR + ' s'], ['Curación', '100% Vida']]
      });
    }
    return list;
  }

  function renderSkillDetail(item) {
    const card = $('zzz-skill-card');
    if (!card || !item) return;
    card.style.setProperty('--dc', item.col || '#d7ff2f');
    const tagChips = (item.tags || '').trim().split(/\s+/).filter(Boolean).map(t => `<span>${ZZZ_TAGS[t] || t}</span>`).join('');
    const factChips = (item.facts || []).map(([k, v]) => `<span class="fact">${k}: ${v}</span>`).join('');
    const tipHtml = item.tip ? `<div class="zzz-sk-tip"><b>Consejo</b>${item.tip}</div>` : '';
    card.innerHTML = `
      <div class="zzz-sk-top">
        <h3 class="zzz-sk-title">${item.n}</h3>
        <span class="zzz-sk-key">${item.key === 'CLIC' ? 'CLIC IZQ' : 'TECLA ' + item.key}</span>
      </div>
      <div class="zzz-sk-tags">${tagChips}${factChips}</div>
      <p class="zzz-sk-desc">${item.d}</p>
      ${tipHtml}
    `;
  }

  function renderZzzSkills(ch) {
    const varWrap = $('zzz-skill-var'), discWrap = $('zzz-skill-discs');
    if (!varWrap || !discWrap) return;

    const vars = [{ id: 'norm', label: 'Normal' }];
    if (ch.awk && ch.awk.length) vars.push({ id: 'awk', label: 'Despertar (G)' });
    if (ch.fist && ch.fist.length) vars.push({ id: 'fist', label: 'Sin Lanza' });
    if (ch.awkFist && ch.awkFist.length) vars.push({ id: 'awkFist', label: 'Sin Lanza · Ulti' });
    if (!vars.some(v => v.id === SH.skVar)) SH.skVar = 'norm';

    varWrap.innerHTML = '';
    vars.forEach(v => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = v.label;
      btn.classList.toggle('on', v.id === SH.skVar);
      btn.addEventListener('click', () => {
        if (SH.skVar === v.id) return;
        SH.skVar = v.id;
        SH.skIdx = Math.min(SH.skIdx, 4);
        sfx('select');
        renderZzzSkills(ch);
      });
      varWrap.appendChild(btn);
    });

    const items = buildSkillCatalog(ch, SH.skVar);
    if (SH.skIdx >= items.length) SH.skIdx = 0;
    discWrap.innerHTML = '';
    items.forEach((it, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'zzz-disc' + (idx === SH.skIdx ? ' on' : '');
      btn.style.setProperty('--dc', it.col);
      btn.style.setProperty('--i', idx);
      btn.setAttribute('aria-label', `${it.key}: ${it.n}`);
      btn.innerHTML = `
        <div class="zzz-disc-orb"><svg viewBox="0 0 24 24" aria-hidden="true">${svgForSkill(it.key, it.tags, it.isUlt)}</svg></div>
        <span class="zzz-disc-meta"><b>${it.key}</b><span>${it.cdText}</span></span>
      `;
      btn.addEventListener('click', () => {
        SH.skIdx = idx;
        discWrap.querySelectorAll('.zzz-disc').forEach((d, di) => d.classList.toggle('on', di === idx));
        renderSkillDetail(it);
        sfx('select');
        if (SH.fig && SH.landed && idx > 0) triggerPose();
      });
      discWrap.appendChild(btn);
    });
    renderSkillDetail(items[SH.skIdx]);
  }

  function triggerPose() {
    const f = SH.fig;
    if (!f) return;
    SH.kf = f.ch.flourish ? f.ch.flourish.anim : f.ch.intro;
    SH.kfT = 0;
    SH.track = null;
    if (f.ch.flourish && f.ch.flourish.twirl) startTwirl(f, f.ch.flourish.twirl[0], f.ch.flourish.twirl[1]);
    sfx('whoosh');
  }

  function showSelect(id, quiet) {
    const ch = CHARS[id]; if (!ch) return;
    if (!quiet) { try { localStorage.setItem('bsb_lastchar', id); } catch (e) { } }
    if (SH.fig) disposeModel(SH.fig.model);
    const skin = G.customSkin || charSkin(id), faceC = copyCanvas(skin);
    const model = buildFighterModel(ch, faceC, !!G.customSkin, G.customSkin ? G.customSlim : !!ch.slim, SH.scene, G.skinModelo ? { skinModelo: G.skinModelo } : null);
    SH.fig = { model, anim: new Animator(model), ch, alive: true };
    if (!model.jlRig) setupFace(SH.fig, faceC, !G.customSkin);
    if (WEAPONS[ch.weapon]) { SH.fig.spear = WEAPONS[ch.weapon](); model.mats.push(SH.fig.spear.material); setSpear(SH.fig, false); }
    if (ch.eyeLaser) addEyes(model, ch.color);
    SH.spinY = 0; SH.spinVel = 0;
    model.root.position.set(0, 4, 0); model.root.rotation.y = .35;
    SH.drop = 0; SH.landed = false; SH.kf = null; SH.track = null; SH.camZ = quiet ? 5.2 : 7.8; SH.flourT = rand(6, 8);
    SH.rim.color.set(ch.color); SH.rim2.color.set(ch.color); SH.ring.material.color.set(ch.color); if (SH.ring2) SH.ring2.material.color.set(ch.color);
    syncStudioBeta(ch);

    const rank = ch.rank || ZZZ_RANK[id] || 'A';
    const menu = $('menu'); menu.style.setProperty('--c', ch.color);
    const rkEl = $('crank'); if (rkEl) { rkEl.textContent = rank; rkEl.className = rank === 'A' ? 'rankA' : ''; }
    const bRk = $('zzz-base-rank'); if (bRk) bRk.textContent = 'RANGO ' + rank;
    $('crole').textContent = ch.role;
    $('cname').textContent = ch.name.toUpperCase();
    $('cname').classList.toggle('long', ch.name.length > 9);
    $('ctitle').textContent = ch.title.toUpperCase();
    $('cdesc').textContent = ch.desc;

    const st = $('cstats'); st.innerHTML = '';
    ch.stats.forEach((v, i) => {
      const row = document.createElement('div'); row.className = 'zzz-stat-row';
      const l = document.createElement('span'); l.textContent = STAT_NAMES[i];
      const seg = document.createElement('div'); seg.className = 'seg';
      for (let k = 0; k < 5; k++) {
        const e = document.createElement('i'); seg.appendChild(e);
        setTimeout(() => { if (k < v) e.classList.add('on'); }, 50 + k * 55 + i * 35);
      }
      const num = document.createElement('b'); num.textContent = `${v}/5`;
      row.append(l, seg, num);
      st.appendChild(row);
    });

    // Mantener lista compatible oculta + poblar discos ZZZ interactivos
    const ul = $('cskills'); if (ul) {
      ul.innerHTML = '';
      const li = (key, s, u) => { const e = document.createElement('li'); if (u) e.className = 'u'; const b = document.createElement('b'); b.textContent = key; const n = document.createElement('strong'); n.textContent = s.n; const d = document.createElement('span'); d.textContent = s.d; e.append(b, n, d); ul.appendChild(e); };
      ch.skills.forEach((s, i) => li(i + 1, s));
      li('G', ch.awk ? { n: 'Despertar: ' + ch.ult.n, d: `Durante ${AWAKE_DUR} s tus habilidades cambian por: ${ch.awk.map(s => s.n).join(', ')}.` } : ch.ult, true);
    }
    renderZzzSkills(ch);
    try { if (window.CF_BOCETO && CF_BOCETO.ficha) CF_BOCETO.ficha(ch, rank, STAT_NAMES); } catch (e) { }   // ficha fija del tema Boceto

    const hero = $('zzz-hero');
    if (hero) { hero.classList.remove('swap'); void hero.offsetWidth; hero.classList.add('swap'); }
    document.querySelectorAll('#roster .rc, .zzz-mini').forEach(b => b.classList.toggle('sel', b.dataset.id === id));
    const activeMini = document.querySelector(`.zzz-mini[data-id="${id}"]`);
    if (activeMini) activeMini.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });

    headPortrait(skin, $('skinprev'));
    if (window.cfSkinBody) cfSkinBody(skin);
    if (!quiet) { sfx('select'); sfx('whoosh'); }
    D.netMenuPresence();
  }

  function updateShow(dt) {
    SH.t += dt; const f = SH.fig; if (!f) return;
    const ch = f.ch;
    if (D.ED.on) { D.edShowFrame(f, dt); return; }
    if (!SH.dragOn) {
      SH.spinY += SH.spinVel * dt;
      SH.spinVel *= Math.exp(-dt * 6);
    }

    if (!SH.landed) {
      SH.drop += dt; const k = Math.min(1, SH.drop / .28);
      f.model.root.position.y = 4 - 3.9 * k * k;
      f.anim.update(dt, POSE.fall, 300, .7);
      if (k >= 1) {
        SH.landed = true; SH.kf = ch.intro; SH.kfT = -.12; SH.track = null; f.anim.v.by -= 36;
        SH.parts.burst(new V3(0, .18, 0), 22, ch.color, 6.2, .08, .55, .35, 1.5);
        SH.parts.burst(new V3(0, .18, 0), 10, '#ffffff', 5.0, .05, .38, .35, 1.5);
        ringAt(new V3(0, .05, 0), ch.color, 3.0, .45, 'flat', 0, SH.scene);
        sfx('drop');
      }
    } else {
      let pose = null, k = 550, useTrack = false;
      if (SH.kf) {
        SH.kfT += dt;
        if (SH.kfT < 0) pose = POSE.land;
        else {
          if (!SH.track) SH.track = buildTrack(SH.kf, Object.assign({}, f.anim.x), SH.kfT);
          useTrack = true;
          if (f.spear && !f.spearOut && SH.kfT >= (ch.introDraw || 0)) { setSpear(f, true); startTwirl(f, 2, .5); sfx('draw'); ringAt(new V3(0, 1.2, 0), ch.color, 1.6, .3, 'face', .35, SH.scene); }
          if (SH.kfT > SH.kf[SH.kf.length - 1][0] + .7) { SH.kf = null; SH.track = null; useTrack = false; }
        }
      }
      if (!SH.kf) {
        pose = stancePose(ch, SH.t, 0, f.spearOut); k = 180;
        SH.flourT -= dt; if (SH.flourT <= 0) { SH.flourT = rand(7, 10); SH.kf = ch.flourish ? ch.flourish.anim : ch.intro; SH.kfT = 0; SH.track = null; if (ch.flourish && ch.flourish.twirl) startTwirl(f, ch.flourish.twirl[0], ch.flourish.twirl[1]); }
      }
      const shD = bbSet(ch.id), shName = shD && (SH.kf ? (SH.kf === ch.intro ? 'entrada_menu' : 'lucimiento') : ('idle'));
      if (shD && shD[shName] && SH.kfT >= 0) {
        const skc = f.model.skinModelo && window.CF_SKM_COMPORT && CF_SKM_COMPORT[f.model.skinModelo], alt = skc && skc.clip ? skc.clip(shName, ch.id) : null;   // skin del juego: su propio idle, entrada y lucimiento
        const altT = alt && (SH.kf ? Math.min(alt.clip.length, SH.kfT / (SH.kf[SH.kf.length - 1][0] + .7) * alt.clip.length) : SH.t % alt.clip.length);   // la entrada dura lo que dura la del personaje
        if (alt && alt.clip.ojos) f.model.skmOjosAnim = { v: alt.clip.ojos(altT), at: performance.now() };
        f.anim.bbR6 = true; if (alt) f.anim.play(alt.track, altT, dt, true); else f.anim.play(javiBBTrack(shName, ch.id), SH.kf ? SH.kfT : SH.t % shD[shName].length, dt, true);
        { const cl = shD[shName], tt = SH.kf ? SH.kfT : SH.t % cl.length; if (cl.boca && window.CF_BOCA_SAMPLE) f.bocaAnim = CF_BOCA_SAMPLE(cl.boca, tt);
          f.alasAnim = null; if (SH.kf && cl.alas) for (const k of cl.alas) if (tt >= k[0]) f.alasAnim = k[1]; }
      } else { f.anim.bbR6 = false; if (useTrack && SH.track) f.anim.play(SH.track, SH.kfT, dt); else f.anim.update(dt, pose, k, .62); }
    }
    if (!SH.kf) f.alasAnim = null;
    if (ch.wings && window.CF_ALAS_UPDATE) CF_ALAS_UPDATE(f, f.model, dt, SH.t);   // alas de Sekza: se ven durante la intro (pista `alas` del clip)
    if (!SH.kf && SH.landed) jlLocomotion(f, dt, 0, true);
    f.model.root.rotation.y = .35 + SH.spinY + (SH.dragOn ? 0 : Math.sin(SH.t * .45) * .08);
    if (f.model.gripRot) f.model.gripRot.rotation.x = f.anim.x.sx + twirlAngle(f, dt);
    if (SH.landed && !SH.kf && f.spearOut && Math.random() < dt * .25) startTwirl(f, 1, .4);
    eyeGlow(f.model, !!(SH.kf && SH.kfT > .1 && SH.kfT < .7), SH.t);
    f.action = SH.kf ? { name: 'flourish', t: SH.kfT } : null; updateFace(f, dt);

    // Chispas sutiles bordeando el aro del suelo (sin tapar al personaje!)
    if (Math.random() < dt * 11) {
      const a = rand(0, TAU), r = rand(1.15, 1.75);
      SH.parts.emit(Math.cos(a) * r, .14, Math.sin(a) * r, 0, rand(.5, 1.3), 0, Math.random() < .3 ? '#ffffff' : ch.color, rand(.024, .055), rand(.9, 1.5), -.01, .2);
    }
    SH.parts.update(dt);
    SH.bgTex.offset.x += dt * .010;
    SH.ring.rotation.z += dt * .35; if (SH.ring2) SH.ring2.rotation.z -= dt * .22;
    if (SH.floorGlow) {
      const gp = 1 + Math.sin(SH.t * 2.2) * .045;
      SH.floorGlow.scale.set(gp, gp, 1);
      SH.floorGlow.material.opacity = .30 + Math.sin(SH.t * 2.2) * .07;
    }

    const menuEl = $('menu'), isDetail = menuEl && menuEl.dataset.view === 'detail';
    const keyWant = SH.faceZoom ? .5 : (ZZZ_U.beta.value > .5 ? 1.02 : .92);
    SH.key.intensity += (keyWant - SH.key.intensity) * Math.min(1, dt * 4);
    const targetZ = SH.faceZoom ? 3.1 : isDetail ? 4.85 : 5.45;
    SH.camZ += (targetZ - SH.camZ) * Math.min(1, dt * 4.2);
    const ox = SH.faceZoom ? (innerWidth > 960 ? .7 : 0) : (innerWidth > 960 ? (isDetail ? .92 : 1.05) : 0);
    SH.cam.position.set(ox + Math.sin(SH.t * .3) * .12, SH.faceZoom ? 1.78 : (isDetail ? 1.34 : 1.38), SH.camZ);
    SH.cam.lookAt(ox, SH.faceZoom ? 1.72 : 1.04, 0);
  }

  return { SH, ZZZ_RANK, drawBackdrop, renderZzzSkills, showSelect, syncStudioBeta, triggerPose, updateShow };
};
