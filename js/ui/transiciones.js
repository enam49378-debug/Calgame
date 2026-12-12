/* Tema "Boceto" (ver css/ui_boceto.css). Va detrás de CF_BETA.
   - Íconos dibujados a mano para cada habilidad (elegidos por palabras del nombre).
   - Fondo de stickers tenues y plataforma de alambre del menú (SVG generados aquí, sin imágenes externas).
   - Color del tema = color del personaje elegido.
   - Barrido diagonal con título al pasar entre portada, menú y pelea; "pop" de habilidad lista; entrada de pestañas. */
(function () {
  const on = () => !window.CF_BETA || CF_BETA.on;
  const suena = n => { try { window.CF_SONIDO_UI && CF_SONIDO_UI.tocar(n); } catch (e) { } };   // js/ui/sonidos_ui.js
  const $ = id => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';

  // ---------------------------------------------------------------- íconos dibujados
  // Cada ícono son trazos en una caja de 32×32. Se dibujan dos veces (el segundo corrido y finito) para que parezca a mano.
  const I = {
    ojo: ['M3 16 Q14 6 25 16 Q14 26 3 16Z', 'M14 12.5a3.5 3.5 0 1 0 .1 0', '!M24 16 L31 16', '!M25 11 L30 8', '!M25 21 L30 24'],
    lanza: ['M5 27 L22 10', 'M22 10 L28 4 L26.5 11.5 Z', 'M17 11 L21 15', '!M3 22 L8 17'],
    tridente: ['M5 27 L20 12', 'M17 9 L23 15', 'M20 12 L28 4', 'M17 9 L21 3', 'M23 15 L29 11', '!M28 4 L29.5 2.5'],
    cuchillo: ['M9 23 L25 5 L27 7 L11 25 Z', 'M6 20 L12 26', 'M5 27 L8 24', '!M4 9 Q14 1 29 5'],
    guadana: ['M8 29 L20 5', 'M20 5 Q30 6 29 17 Q25 10 18 9', '!M3 18 Q8 12 14 14'],
    paso: ['!M3 11 L12 11', '!M1 16 L10 16', '!M4 21 L12 21', 'M15 8 L28 16 L15 24 L18 16 Z'],
    rebote: ['M3 7 L11 24 L19 8 L27 22', 'M22 22 L27 22 L28 17', '!M9 27 L13 27'],
    cadena: ['M4 20 a5 4 -35 1 0 9 -6 a5 4 -35 1 0 -9 6', 'M19 18 a5 4 -35 1 0 9 -6 a5 4 -35 1 0 -9 6', '!M12 15 L20 13'],
    lluvia: ['M8 3 L8 19 M4.5 15.5 L8 19 L11.5 15.5', 'M16 7 L16 25 M12.5 21.5 L16 25 L19.5 21.5', 'M24 3 L24 19 M20.5 15.5 L24 19 L27.5 15.5', '!M4 29 L28 29'],
    clon: ['M10 9a3.5 3.5 0 1 0 .1 0', 'M4 26 Q10 13 16 26', 'M21 9a3.5 3.5 0 1 0 .1 0', '!M15 26 Q21 13 27 26'],
    puno: ['M8 12 Q8 8 12 8 L22 8 Q26 8 26 13 L26 20 Q26 26 19 26 L13 26 Q8 26 8 21 Z', 'M13 8 L13 14 M18 8 L18 14 M8 15 L20 15', '!M28 6 L31 3', '!M29 12 L31.5 11'],
    jaula: ['M6 6 L26 6 L26 27 L6 27 Z', 'M11 6 L11 27 M16 6 L16 27 M21 6 L21 27', '!M2 16 L30 16'],
    arbol: ['M16 29 L16 15', 'M16 21 L10 16 M16 18 L22 13', 'M16 15 Q6 15 8 8 Q10 2 16 4 Q22 2 24 8 Q26 15 16 15', '!M9 29 Q16 25 23 29'],
    caida: ['M8 4 L22 20', 'M22 20 L22 13 M22 20 L15 20', '!M7 27 L25 27', '!M12 24 L9 21', '!M20 24 L23 21'],
    salto: ['M24 24 Q24 6 10 8', 'M10 8 L15 3 M10 8 L15 13', '!M6 26 L28 26'],
    garra: ['M6 26 Q10 12 20 4', 'M12 28 Q16 15 26 8', 'M19 29 Q22 20 29 15'],
    rayo: ['M19 3 L8 18 L15 18 L12 29 L25 12 L17 12 Z', '!M4 8 L8 10 M26 22 L29 24'],
    corona: ['M5 24 L5 11 L11 17 L16 7 L21 17 L27 11 L27 24 Z', '!M5 28 L27 28'],
    mascara: ['M5 8 Q16 4 27 8 Q27 20 21 25 Q16 28 11 25 Q5 20 5 8', 'M9 14 Q11 12 14 14 M18 14 Q21 12 23 14', '!M12 21 Q16 23 20 21'],
    capa: ['M10 4 L22 4 L28 28 L4 28 Z', 'M10 4 Q16 10 22 4', '!M16 10 L16 26'],
    hombrera: ['M3 20 Q4 8 16 7 Q28 8 29 20 L24 24 L8 24 Z', 'M16 7 L16 24', '!M6 16 L10 16 M22 16 L26 16'],
    aura: ['M16 3 Q10 12 16 17 Q22 12 16 3', 'M9 14 Q3 20 9 27 Q10 21 14 22', 'M23 14 Q29 20 23 27 Q22 21 18 22', '!M16 22 L16 29'],
    llama: ['M16 29 Q6 26 8 17 Q9 12 14 6 Q14 12 18 14 Q19 9 17 3 Q27 10 25 20 Q24 27 16 29', '!M16 27 Q12 24 14 19 Q16 22 18 21 Q20 24 16 27'],
    ala: ['M4 24 Q6 10 20 5 Q26 4 29 6 Q24 8 22 11 Q27 10 29 12 Q23 14 21 17 Q25 17 26 19 Q18 22 14 24 Q10 26 4 24', '!M8 22 Q13 15 21 11'],
    pluma: ['M5 28 Q8 12 22 5 Q28 3 29 4 Q28 12 22 20 Q14 26 5 28', 'M5 28 L19 13', '!M12 20 L9 17 M16 16 L14 12 M20 12 L19 8'],
    espiral: ['M16 16 Q20 15 20 19 Q20 25 13 24 Q6 22 7 14 Q9 6 18 6 Q27 7 27 16', '!M25 22 L29 27 M22 25 L26 29'],
    onda: ['M3 16 Q7 8 11 16 Q15 24 19 16 Q23 8 27 16', 'M3 23 Q7 17 11 23 Q15 29 19 23', '!M24 4 Q30 9 30 15 M21 7 Q25 10 25 14'],
    bota: ['M8 6 L8 18 L6 24 L24 24 Q28 24 28 20 Q28 17 22 16 L16 14 L14 6 Z', '!M3 12 L6 12 M2 17 L5 17'],
    bomba: ['M14 29a9 9 0 1 0 .1 0', 'M19 13 L22 9 Q25 6 28 8', '!M26 3 L28 6 M23 3 L24 7 M30 9 L27 10'],
    telarana: ['M16 3 L16 29 M4 9 L28 23 M28 9 L4 23', 'M16 9 L22 12.5 L22 19.5 L16 23 L10 19.5 L10 12.5 Z', '!M16 5 L25 10.5 L25 21.5 L16 27 L7 21.5 L7 10.5 Z'],
    gota: ['M16 3 Q25 15 25 20 Q25 28 16 28 Q7 28 7 20 Q7 15 16 3', '!M12 21 Q12 25 16 25', '!M24 5 L28 3'],
    misil: ['M12 20 L24 8 Q28 4 29 3 Q28 8 24 12 L12 24 Z', 'M10 22 L6 22 L9 18 M14 26 L14 30 L18 26', '!M3 29 L9 23'],
    ventana: ['M4 6 L28 6 L28 26 L4 26 Z', 'M4 11 L28 11', '!M13 15 L19 22 M19 15 L13 22', 'M7 8.5 L8 8.5 M10 8.5 L11 8.5'],
    escudo: ['M16 3 L27 7 L26 17 Q24 25 16 29 Q8 25 6 17 L5 7 Z', '!M16 9 L16 22 M10 14 L22 14'],
    copa: ['M7 5 L25 5 L19 17 L19 25 L23 28 L9 28 L13 25 L13 17 Z', '!M9 9 L23 9', '!M25 3 L21 9'],
    huellas: ['M9 18 q3 -4 6 0 q2 5 -3 7 q-5 -2 -3 -7', 'M7 11 L7.5 8 M11.5 9 L12 6 M14 12 L16 9', '!M20 24 q3 -4 6 0 q2 5 -3 6 q-5 -1 -3 -6', '!M19 17 L19.5 14 M23 15 L23.5 12 M26 18 L28 15'],
    martillo: ['M9 10 L24 5 L27 12 L12 17 Z', 'M17 14 L23 28', '!M4 25 L10 25 M2 29 L12 29 M6 21 L8 21'],
    gancho: ['M16 3 L16 18 Q16 27 8 26 Q5 25 5 21', 'M3 22 L5 18 L8 22', '!M22 6 Q28 10 24 15 Q21 17 19 13'],
    sol: ['M16 9a7 7 0 1 0 .1 0', '!M16 2 L16 6 M16 26 L16 30 M2 16 L6 16 M26 16 L30 16 M6 6 L9 9 M23 23 L26 26 M26 6 L23 9 M9 23 L6 26'],
    estrella: ['M16 3 L19.5 12 L29 12.5 L21.5 18.5 L24 28 L16 22.5 L8 28 L10.5 18.5 L3 12.5 L12.5 12 Z', '!M16 13 L16 17'],
    chispa: ['M16 3 L18 13 L29 16 L18 19 L16 29 L14 19 L3 16 L14 13 Z', '!M25 6 L27 4', '!M5 26 L7 24'],
  };
  const REGLAS = [
    [/retroceso/i, 'salto'],
    [/furia del visor|quemarropa|unirrayo|destellos? encadenados/i, 'rayo'],
    [/óptic|optic|rayo|láser|laser|visor|ojo|mirada/i, 'ojo'],
    [/tridente/i, 'tridente'],
    [/lanza|jabalina|estocada/i, 'lanza'],
    [/puñal|daga|cuchill|navaja|espalda/i, 'cuchillo'],
    [/pluma/i, 'pluma'],
    [/parry|armadura|reforzada/i, 'escudo'],
    [/ctrl|ventana|error|pantalla|virus|formatear|no responde|protocolo/i, 'ventana'],
    [/patada|barrido/i, 'bota'],
    [/gancho/i, 'gancho'],
    [/misil|dron|salva|teledirig/i, 'misil'],
    [/bomba|explosi/i, 'bomba'],
    [/fuego|llama|ígneo|igneo|fénix|fenix/i, 'llama'],
    [/\balas?\b|vuelo|halc|águila|aguila|cóndor|condor|paloma/i, 'ala'],
    [/ciclón|ciclon|viento|corriente|spin|torbellino|vórtice/i, 'espiral'],
    [/onda|sónic|sonic/i, 'onda'],
    [/veneno|picadura|capullo/i, 'gota'],
    [/telara|seda|trampas|\bred\b|tejedora|enjambre/i, 'telarana'],
    [/perro|cuy|estampida|patas|huella|cacer/i, 'huellas'],
    [/pisco|sour|sándwich|sandwich/i, 'copa'],
    [/rompe suelo|paliza|verity|marat/i, 'martillo'],
    [/solar|destello|\bsol\b/i, 'sol'],
    [/guadaña|tajo|corte|filo|espada/i, 'guadana'],
    [/rebote|ricochet|zigzag/i, 'rebote'],
    [/cadena|lazo|látigo/i, 'cadena'],
    [/lluvia|tormenta|granizo/i, 'lluvia'],
    [/ejército|ilusi|clon|copia|fantasma|sombra/i, 'clon'],
    [/furia|puño|golpe|agarr|embest|combo/i, 'puno'],
    [/prisión|jaula|barrera|escudo|muro/i, 'jaula'],
    [/yggdrasil|árbol|raíz|bosque/i, 'arbol'],
    [/dominio|cúpula|estudio del animador/i, 'ventana'],
    [/caída|meteor|picad|desciend|impacto/i, 'caida'],
    [/retroceso|salto|vuelta|mortal/i, 'salto'],
    [/paso|dash|carrera|impulso|veloz/i, 'paso'],
    [/garra|zarpazo|araña/i, 'garra'],
  ];
  const iconoDe = (nombre, ult) => {
    if (ult) return 'estrella';
    for (const [re, k] of REGLAS) if (re.test(nombre || '')) return k;
    return 'chispa';
  };
  const svgIcono = (k, cls = 'bk-ico') => {
    const trazos = I[k] || I.chispa;
    const lin = (d, extra) => `<path d="${d.replace(/^!/, '')}"${d[0] === '!' ? ' class="acc"' : ''}${extra || ''}/>`;
    return `<svg class="${cls}" viewBox="0 0 32 32" aria-hidden="true">` +
      `<g filter="url(#bk-rough)">${trazos.map(d => lin(d)).join('')}</g>` +
      `<g transform="translate(.7 -.6) rotate(1.6 16 16)" opacity=".45" style="stroke-width:1.1">${trazos.map(d => lin(d, ' style="stroke-width:1.1"')).join('')}</g></svg>`;
  };
  // ---------------------------------------------------------------- escenario dibujado detrás del personaje (lienzo 1024×512 del selector)
  function fondo(g, w, h, ch) {
    const acc = ch.color || '#ffd21e';
    let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    g.fillStyle = '#1c1d22'; g.fillRect(0, 0, w, h);
    // collage de stickers tenues
    const pal = ['K.O.', 'COMBO', 'CALFIGHT', '¡PUM!', 'RIVAL', 'NO TE RINDAS', 'x3', 'GG', 'DESPERTAR'];
    g.font = '900 30px "Arial Black", Arial, sans-serif'; g.textBaseline = 'middle'; g.lineWidth = 3;
    for (let i = 0; i < 16; i++) {
      const t = pal[i % pal.length], x = rnd() * w, y = rnd() * h, a = (rnd() - .5) * .5, tw = g.measureText(t).width;
      g.save(); g.translate(x, y); g.rotate(a);
      g.globalAlpha = .06; g.strokeStyle = '#fff'; g.beginPath(); g.roundRect ? g.roundRect(-10, -24, tw + 20, 48, 8) : g.rect(-10, -24, tw + 20, 48); g.stroke();
      g.globalAlpha = .045; g.fillStyle = '#fff'; g.fillText(t, 0, 2); g.restore();
    }
    // losa de color detrás del personaje + filo blanco
    const slab = (x0, x1, a, col) => { g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.moveTo(x0 + 120, 0); g.lineTo(x1 + 120, 0); g.lineTo(x1 - 120, h); g.lineTo(x0 - 120, h); g.closePath(); g.fill(); };
    slab(w * .30, w * .50, .9, acc);
    slab(w * .515, w * .53, .8, '#f3f1ec');
    slab(w * .255, w * .265, .55, acc);
    // semitono en el borde de la losa
    g.fillStyle = '#1c1d22';
    for (let j = 0; j < 14; j++) for (let i = 0; i < 9; i++) {
      const x = w * .30 + i * 14 - j * 6.6 + 120 - j * 0, y = j * 37 + 10, rr = Math.max(0, 5.5 - i * .6);
      g.globalAlpha = .5; g.beginPath(); g.arc(x + 20 - (y / h) * 240, y, rr, 0, Math.PI * 2); g.fill();
    }
    // nombre gigante tipo grafiti
    g.save(); g.translate(w * .70, h * .44); g.rotate(-.08); g.transform(1, 0, -.18, 1, 0, 0);
    g.font = 'italic 900 170px "Arial Black", Impact, sans-serif'; g.textAlign = 'center';
    g.globalAlpha = .16; g.lineWidth = 3; g.strokeStyle = '#f3f1ec'; g.strokeText(ch.name.toUpperCase(), 0, 0);
    g.globalAlpha = .07; g.strokeText(ch.name.toUpperCase(), 7, 6);
    g.restore();
    // garabatos a mano: dos pasadas con temblor
    const garabato = (pts, col, a, lw) => {
      for (let k = 0; k < 2; k++) {
        g.globalAlpha = a * (k ? .5 : 1); g.strokeStyle = col; g.lineWidth = k ? lw * .6 : lw; g.lineCap = g.lineJoin = 'round';
        g.beginPath(); pts.forEach(([x, y], i) => { const jx = x + (rnd() - .5) * 3 + k * 2, jy = y + (rnd() - .5) * 3 - k * 1.5; i ? g.lineTo(jx, jy) : g.moveTo(jx, jy); }); g.stroke();
      }
    };
    const estrella = (cx, cy, s, col, a) => { const p = []; for (let i = 0; i <= 10; i++) { const an = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? s * .45 : s; p.push([cx + Math.cos(an) * rr, cy + Math.sin(an) * rr]); } garabato(p, col, a, 3); };
    estrella(w * .84, h * .2, 26, acc, .7); estrella(w * .14, h * .78, 18, '#f3f1ec', .35); estrella(w * .6, h * .86, 14, acc, .5);
    const ruleta = []; for (let i = 0; i <= 40; i++) { const an = i / 40 * Math.PI * 2.15; ruleta.push([w * .9 + Math.cos(an) * (40 + i * .4), h * .68 + Math.sin(an) * (26 + i * .3)]); }
    garabato(ruleta, '#f3f1ec', .28, 3);
    garabato([[w * .08, h * .22], [w * .16, h * .14], [w * .22, h * .2]], '#f3f1ec', .3, 3);
    garabato([[w * .2, h * .17], [w * .22, h * .2], [w * .19, h * .22]], '#f3f1ec', .3, 3);
    garabato([[w * .66, h * .74], [w * .7, h * .8]], acc, .55, 4); garabato([[w * .7, h * .74], [w * .66, h * .8]], acc, .55, 4);
    for (let i = 0; i < 5; i++) garabato([[w * .76 + i * 16, h * .9], [w * .79 + i * 16, h * .84]], '#f3f1ec', .25, 3);
    g.restore();
  }

  // ---------------------------------------------------------------- ficha fija del personaje (menú)
  function ficha(ch, rank, nombresStats) {
    const right = $('zzz-right'), roster = $('roster'); if (!right || !roster) return;
    let el = $('bk-ficha');
    if (!el) {
      el = document.createElement('div'); el.id = 'bk-ficha'; el.className = 'cf-beta-only';
      roster.after(el);
      el.addEventListener('click', e => {
        const b = e.target.closest('[data-bk-abrir]'); if (!b) return;
        const p = document.querySelector(`#zzz-roster-pills [data-open="${b.dataset.bkAbrir}"]`); if (p) p.click();
      });
    }
    const habs = (ch.skills || []).map((s, i) => ({ k: String(i + 1), n: s.n, ic: iconoDe(s.n) }));
    if (ch.ult) habs.push({ k: 'G', n: ch.ult.n, ic: 'estrella', u: true });
    const stats = (ch.stats || []).map((v, i) => `<div class="bk-st"><span>${esc(String((nombresStats || [])[i] || ''))}</span><i style="--v:${Math.max(0, Math.min(5, +v || 0)) / 5}"></i><b>${esc(String(v))}</b></div>`).join('');
    el.innerHTML =
      `<div class="bk-fh"><span>${esc(String(ch.role || 'Peleador'))}</span><b>Rango ${esc(String(rank || 'A'))}</b></div>` +
      `<p class="bk-desc">${esc(String(ch.desc || ''))}</p>` +
      `<div class="bk-stats">${stats}</div>` +
      `<div class="bk-habs">${habs.map((h, i) => `<button type="button" class="bk-h${h.u ? ' u' : ''}" data-bk-abrir="skills" style="--i:${i}" title="${esc(h.n)}"><span class="bk-hi">${svgIcono(h.ic)}</span><small>${h.k}</small><em>${esc(h.n)}</em></button>`).join('')}</div>` +
      `<div class="bk-fbtns"><button type="button" data-bk-abrir="skills">Habilidades ▸</button><button type="button" data-bk-abrir="base">Perfil ▸</button><button type="button" data-bk-abrir="skin">Skin ▸</button></div>`;
    el.classList.remove('bk-nueva'); void el.offsetWidth; el.classList.add('bk-nueva'); suena('ficha');
  }

  // ---------------------------------------------------------------- salida de la carga inicial: sus piezas se vuelven la portada
  // logo → logo de la portada, lema → lema, banda "CARGANDO" → botón JUGAR, losa de color → raya del panel, fondo → panel izquierdo.
  // Devuelve true si se encarga (game.js entonces no hace su fundido viejo).
  function salirCarga(el, fin) {
    if (!el || !on() || document.body.classList.contains('cf-reducir') || !document.body.classList.contains('cf-beta')) return false;
    const title = $('title');
    const aPortada = title && !title.classList.contains('hidden');
    const body = document.body;
    if (aPortada) body.classList.add('bk-desde-carga');   // la portada aparece ya armada debajo, sin sus animaciones de entrada
    const E = 'cubic-bezier(.65,0,.2,1)';
    const vuelos = [];
    // copia fija de una pieza, fuera de la pantalla de carga (así no la recorta su corte)
    const copia = (src, estilo) => {
      const r = src.getBoundingClientRect(), cs = getComputedStyle(src), c = src.tagName === 'IMG' ? new Image() : document.createElement('div');
      if (src.tagName === 'IMG') c.src = src.currentSrc || src.src; else c.textContent = src.textContent;
      Object.assign(c.style, {
        position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', margin: 0, zIndex: 100002, pointerEvents: 'none',
        boxSizing: 'border-box', font: cs.font, letterSpacing: cs.letterSpacing, color: cs.color, padding: cs.padding, whiteSpace: 'nowrap', overflow: 'hidden',
        background: cs.backgroundColor, clipPath: cs.clipPath === 'none' ? '' : cs.clipPath, filter: cs.filter, display: 'flex', alignItems: 'center'
      }, estilo || {});
      src.style.visibility = 'hidden'; body.appendChild(c); return [c, r];
    };
    const volar = (src, dst, ms, delay, estilo, alLlegar) => {
      if (!src || !dst) return;
      const b = dst.getBoundingClientRect(); if (!b.width) return;
      const [c, a] = copia(src, estilo);
      vuelos.push(c);
      // con transform (lo mueve la tarjeta de video, no se traba aunque el juego esté ocupado)
      c.style.transformOrigin = '0 0'; c.style.willChange = 'transform, opacity';
      const sx = b.width / a.width, sy = b.height / a.height;
      const an = c.animate([{ transform: 'none' }, { transform: `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${sx}, ${sy})` }],
        { duration: ms, delay, easing: E, fill: 'forwards' });
      if (alLlegar) an.finished.then(() => alLlegar(c)).catch(() => { });
    };
    // 0) esperar a que la portada ya dibuje fluido: al empezar prepara toda la escena 3D y los primeros cuadros se traban
    const suave = () => new Promise(res => {
      let last = performance.now(), ok = 0; const t0 = last;
      const f = now => { const d = now - last; last = now; ok = d < 34 ? ok + 1 : 0; if (ok >= 8 || now - t0 > 2500) res(); else requestAnimationFrame(f); };
      requestAnimationFrame(f); setTimeout(res, 3000);   // pestaña oculta: sin cuadros, igual sigue
    });
    let corrio = false;
    const run = () => {
      // 1) se completa la barra y se van las piezas que no tienen pareja
      // capa de fondo propia (carbón + stickers) que se puede desvanecer; reemplaza al fondo opaco de la carga
      if (!el.querySelector('.bk-ld-fondo')) { const f = document.createElement('i'); f.className = 'bk-ld-fondo'; f.setAttribute('aria-hidden', 'true'); el.prepend(f); }
      el.classList.add('bk-morph');
      const logo = el.querySelector('.ld-logo img'), tag = el.querySelector('.ld-tag'), banda = el.querySelector('.ld-title');
      const tLogo = aPortada && (title.querySelector('.tlogo img') || title.querySelector('.tlogo'));
      const tLema = aPortada && title.querySelector('.bk-lema'), tPlay = aPortada && $('tplay');
      // 2) vuelos (después de que se fueron la barra y el consejo). Al llegar, la copia se funde con la pieza real de la portada.
      let aterrizo = false;
      const llega = dst => c => {
        if (dst) dst.classList.add('bk-llego');
        if (!aterrizo) { aterrizo = true; suena('aterriza'); }
        c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease', fill: 'forwards' });
      };
      const tLogoBox = aPortada && title.querySelector('.tlogo');
      setTimeout(() => {
        suena('vuela');
        volar(logo, tLogo, 760, 0, { objectFit: 'contain', background: 'transparent', display: 'block' }, llega(tLogoBox));
        volar(tag, tLema, 700, 60, { background: 'transparent' }, llega(tLema));
        volar(banda, tPlay, 720, 120, { color: 'rgba(17,17,17,0)', transition: 'color .2s' }, llega(tPlay));
        // si alguna pieza no tiene pareja, igual aparece su destino
        setTimeout(() => [tLogoBox, tLema, tPlay].forEach(d => d && d.classList.add('bk-llego')), 900);
      }, 330);
      // 3) el fondo se recoge en el panel izquierdo; el resto de la portada aparece de a poco, escalonada
      setTimeout(() => { el.classList.add('bk-morph2'); }, 520);
      setTimeout(() => { body.classList.add('bk-revela'); [0, 140, 280, 420].forEach(ms => setTimeout(() => suena('aparece'), ms + 120)); }, 680);
      // 4) la pantalla de carga se funde lento sobre el panel real (mismo carbón y stickers alineados): no se nota el cambio
      setTimeout(() => { el.style.transition = 'opacity .7s ease'; el.style.opacity = '0'; }, 1250);
      setTimeout(() => {
        vuelos.forEach(c => c.remove()); fin && fin();
        [logo, tag, banda].forEach(x => x && (x.style.visibility = ''));
        // las clases se quitan cuando la portada se esconde (así no se repiten sus animaciones de entrada a la vista)
        if (aPortada) {
          const sacar = () => { body.classList.remove('bk-desde-carga', 'bk-revela'); title.querySelectorAll('.bk-llego').forEach(x => x.classList.remove('bk-llego')); $('tplay') && $('tplay').classList.remove('bk-llego'); };
          const mo = new MutationObserver(() => { if (title.classList.contains('hidden')) { sacar(); mo.disconnect(); } }); mo.observe(title, { attributes: true, attributeFilter: ['class'] });
        } else body.classList.remove('bk-desde-carga', 'bk-revela');
      }, 2000);
    };
    suave().then(() => { if (!corrio) { corrio = true; run(); } });
    return true;
  }

  window.CF_BOCETO = { svgIcono, iconoDe, fondo, ficha, salirCarga };

  // ---------------------------------------------------------------- stickers de fondo y plataforma de alambre
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  function patronStickers() {
    const pal = ['K.O.', 'COMBO', 'CALFIGHT', '¡PUM!', 'RIVAL', 'PELIGRO', 'NO TE RINDAS', 'DESPERTAR', 'x3', 'GG', 'CIUDAD', 'FRÁGIL'];
    let s = `<svg xmlns="${NS}" width="520" height="520" viewBox="0 0 520 520"><g fill="none" stroke="#fff" stroke-opacity=".05" stroke-width="3" font-family="Arial Black,Arial,sans-serif" font-weight="900">`;
    const pos = [[30, 60, -8], [270, 40, 6], [120, 170, 4], [360, 190, -10], [20, 300, 9], [250, 320, -5], [90, 450, -4], [340, 460, 8], [180, 250, -14], [430, 330, 12], [200, 110, 15], [400, 90, -6]];
    pos.forEach(([x, y, r], i) => {
      const w = pal[i % pal.length];
      s += `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-8" y="-30" width="${w.length * 21 + 16}" height="42" rx="7"/><text x="0" y="0" font-size="30" fill="#fff" fill-opacity=".045" stroke="none">${esc(w)}</text></g>`;
    });
    // garabatos: estrellas, círculos y flechas
    s += `<path d="M470 30 l8 18 20 2-15 13 5 20-18-11-18 11 5-20-15-13 20-2z"/><circle cx="60" cy="230" r="26"/><circle cx="60" cy="230" r="14"/>` +
      `<path d="M300 400 q40-30 80 0 M370 390 l12 10-14 6"/><path d="M150 380 l20 20 M170 380 l-20 20"/><path d="M480 250 q-20 30 0 60 q20 30 0 60"/></g></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
  }
  function patronAlambre() {
    // plataforma isométrica de alambre (como la de la selección de la referencia)
    let s = `<svg xmlns="${NS}" width="600" height="300" viewBox="0 0 600 300"><g fill="none" stroke="#fff" stroke-width="1.6" stroke-opacity=".8">`;
    s += `<path d="M40 150 L300 40 L560 150 L300 260 Z"/><path d="M40 170 L300 60 L560 170 L300 280 Z" stroke-opacity=".5"/>`;
    s += `<path d="M40 150 L40 170 M560 150 L560 170 M300 260 L300 280"/>`;
    for (let i = 1; i < 6; i++) { const k = i / 6; s += `<path d="M${40 + 260 * k} ${150 - 110 * k} L${300 + 260 * k} ${260 - 110 * k}" stroke-opacity=".25"/><path d="M${300 - 260 * k} ${40 + 110 * k} L${560 - 260 * k} ${150 + 110 * k}" stroke-opacity=".25"/>`; }
    s += `</g></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
  }

  // ---------------------------------------------------------------- opción "Reducir animaciones" (Ajustes → HUD); se guarda en este equipo
  const KEY_RED = 'cf_reducir_anim';
  const leerRed = () => { try { return localStorage.getItem(KEY_RED) === '1'; } catch (e) { return false; } };
  document.body.classList.toggle('cf-reducir', leerRed());

  // ---------------------------------------------------------------- ventana de CUENTA: layout propio del tema
  // js/red/cuentas_social.js arma #acctdlg y re-dibuja #acct-body en cada pestaña; acá se agrega el panel lateral
  // (logo, título grande y lo que ganás con cuenta) y se marca qué vista está abierta para el CSS (css/ui_boceto.css).
  function cuentaBoceto() {
    const LADO = '<div class="bk-cl-logo"><img src="assets/calfight_logo.png" alt=""></div>'
      + '<div class="bk-cl-gran" aria-hidden="true">CUENTA</div>'
      + '<p class="bk-cl-sub">Tu peleador, en cualquier compu.</p>'
      + '<ol class="bk-cl-lista">'
      + '<li><b>Guardá tu progreso</b><span>Niveles, rangos y skins en la nube.</span></li>'
      + '<li><b>Jugá con amigos</b><span>Salas privadas, invitaciones y chat.</span></li>'
      + '<li><b>Tu perfil</b><span>Banner, foto y estadísticas propias.</span></li>'
      + '</ol><div class="bk-cl-pie">CALFIGHT · ID</div>';
    const marcar = d => {
      const box = d.querySelector('.box'), body = $('acct-body'); if (!box || !body) return;
      if (!box.querySelector('.bk-cl-lado')) { const a = document.createElement('aside'); a.className = 'bk-cl-lado'; a.innerHTML = LADO; box.insertBefore(a, box.firstChild); }
      const login = !!$('acct-em');
      // perfil: la ficha se reparte en dos columnas (identidad + acciones | estadísticas + vitrina). Solo se mueven nodos (no se pierden eventos)
      const card = !login && body.querySelector('.acct-card');
      if (card && !card.querySelector('.bk-pf-izq')) {
        const izq = document.createElement('div'), der = document.createElement('div'); izq.className = 'bk-pf-izq'; der.className = 'bk-pf-der';
        const q = sel => card.querySelector(':scope > ' + sel);
        ['.public-head', '.public-badges', '.acct-discord-actions', '#acct-name-box', '.acct-discord-notice', '.acct-discord-footer'].forEach(sel => { const n = q(sel); if (n) izq.appendChild(n); });
        ['.public-stats', '.profile-extras', '.pf-more', '.public-career', '.public-actions'].forEach(sel => { const n = q(sel); if (n) der.appendChild(n); });
        const bn = q('.public-banner'); if (bn) bn.after(izq, der); else card.append(izq, der);
      }
      box.classList.toggle('bk-cl-login', login); box.classList.toggle('bk-cl-crear', login && !!$('acct-nm')); box.classList.toggle('bk-cl-perfil', !login); box.classList.toggle('bk-cl-editor', !!body.querySelector('.profile-editor'));
      // al cambiar de pestaña el formulario vuelve a entrar escalonado
      body.classList.remove('bk-cl-entra'); void body.offsetWidth; body.classList.add('bk-cl-entra');
    };
    const enganchar = d => {
      if (d.__bk) return; d.__bk = true; marcar(d);
      const body = $('acct-body'); if (body) new MutationObserver(() => marcar(d)).observe(body, { childList: true });
    };
    const d0 = $('acctdlg'); if (d0) enganchar(d0);
    else { const mo = new MutationObserver(() => { const d = $('acctdlg'); if (d) { mo.disconnect(); enganchar(d); } }); mo.observe(document.body, { childList: true }); }
  }

  function init() {
    cuentaBoceto();
    const chk = $('opt-reducir');
    if (chk) {
      chk.checked = leerRed();
      chk.addEventListener('change', () => {
        try { localStorage.setItem(KEY_RED, chk.checked ? '1' : '0'); } catch (e) { }
        document.body.classList.toggle('cf-reducir', chk.checked);
      });
    }
    const hud = $('hud'), menu = $('menu'), title = $('title'), skills = $('skills');
    if (!hud || !menu) return;
    const body = document.body;

    // filtro de trazo tembloroso (para los íconos)
    const defs = document.createElementNS(NS, 'svg');
    defs.setAttribute('width', '0'); defs.setAttribute('height', '0'); defs.setAttribute('aria-hidden', 'true');
    defs.style.position = 'absolute';
    defs.innerHTML = '<filter id="bk-rough" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="1.6"/></filter>';
    body.appendChild(defs);
    body.style.setProperty('--bk-stickers', patronStickers());
    body.style.setProperty('--bk-alambre', patronAlambre());

    // ---------- color del tema = color del personaje ----------
    let accPrev = '';
    const ponerColor = () => {
      let c = '';
      if (!hud.classList.contains('hidden')) c = getComputedStyle(hud).getPropertyValue('--c').trim();
      if (!c) { const sel = document.querySelector('#roster .rc.sel'); if (sel) c = getComputedStyle(sel).getPropertyValue('--rcc').trim(); }
      if (!c) c = getComputedStyle(hud).getPropertyValue('--c').trim() || '#ffd21e';
      if (c && c !== accPrev) { accPrev = c; body.style.setProperty('--bk-acc', c); }
    };
    setInterval(ponerColor, 250); ponerColor();

    // ---------- barrido diagonal con título ----------
    const wipe = document.createElement('div');
    wipe.id = 'bk-wipe'; wipe.setAttribute('aria-hidden', 'true');
    wipe.innerHTML = '<div class="p a"></div><div class="p b"></div><div class="t"></div>';
    body.appendChild(wipe);
    let tW = 0;
    const barrer = (texto, icono) => {
      if (!on() || document.body.classList.contains('cf-reducir')) return;
      // si una pantalla de carga se está yendo con su propio corte diagonal, no se encima otro barrido
      const ld2 = $('ld2'), ld1 = $('loading-screen');
      if ((ld2 && /\b(on|out)\b/.test(ld2.className)) || (ld1 && ld1.style.display !== 'none' && !window.__bkLd1Fuera)) return;
      ponerColor();
      wipe.querySelector('.t').innerHTML = texto ? svgIcono(icono || 'chispa') + `<span>${esc(texto)}</span>` : '';
      wipe.classList.remove('on'); void wipe.offsetWidth; wipe.classList.add('on'); suena('barrido');
      clearTimeout(tW); tW = setTimeout(() => wipe.classList.remove('on'), 1000);
    };
    const visible = el => el && !el.classList.contains('hidden');
    const est = { hud: visible(hud), menu: visible(menu), title: visible(title) };
    new MutationObserver(() => {
      const a = { hud: visible(hud), menu: visible(menu), title: visible(title) };
      if (a.hud && !est.hud) barrer('Pelea', 'estrella');
      else if (a.menu && !est.menu) barrer('Personajes', 'clon');
      else if (a.title && !est.title && (est.menu || est.hud)) barrer('CalFight', 'chispa');
      Object.assign(est, a);
    }).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['class'] });

    // ---------- íconos de habilidades ----------
    const marcar = () => {
      if (!skills) return;
      for (const s of skills.children) {
        const sn = s.querySelector('.sn'); if (!sn) continue;
        const k = iconoDe(sn.textContent, s.classList.contains('ult'));
        let ic = s.querySelector('.bk-i');
        if (ic && ic.dataset.k === k) continue;
        if (!ic) { ic = document.createElement('span'); ic.className = 'bk-i'; s.appendChild(ic); /* al final: el juego usa el primer hijo (.cd) para el enfriamiento */ }
        ic.dataset.k = k; ic.innerHTML = svgIcono(k);
      }
    };
    if (skills) { new MutationObserver(marcar).observe(skills, { childList: true, subtree: true, characterData: true }); marcar(); }

    // ---------- "pop" cuando una habilidad vuelve a estar lista ----------
    const prev = new WeakMap();
    setInterval(() => {
      if (!on() || !visible(hud) || !skills) return;
      for (const s of skills.children) {
        const cd = s.querySelector('.cd'); if (!cd) continue;
        const h = parseFloat(cd.style.height) || 0, a = prev.get(s);
        if (a > 0 && h <= 0) { suena('lista'); s.classList.remove('bk-listo'); void s.offsetWidth; s.classList.add('bk-listo'); setTimeout(() => s.classList.remove('bk-listo'), 380); }
        prev.set(s, h);
      }
    }, 120);

    // ---------- portada: raya de color y lema sobre el menú vertical ----------
    if (title && !title.querySelector('.bk-raya')) {
      const raya = document.createElement('i'); raya.className = 'bk-raya cf-beta-only'; raya.setAttribute('aria-hidden', 'true');
      const lema = document.createElement('div'); lema.className = 'bk-lema cf-beta-only'; lema.setAttribute('aria-hidden', 'true');
      lema.innerHTML = 'Peleas anime <b>·</b> ciudad de bloques';
      title.append(raya, lema);
    }

    // ---------- pestañas del menú ----------
    menu.addEventListener('click', e => {
      if (!on() || !e.target.closest('.tabs button, #zzz-bottom-tabs button, [data-tab]')) return;
      menu.classList.remove('bk-tab'); void menu.offsetWidth; menu.classList.add('bk-tab');
      setTimeout(() => menu.classList.remove('bk-tab'), 450);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
