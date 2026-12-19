// Ojos animados para los emotes que no los traen de BBS (los de Blockbench y los hechos en el juego).
// Cada emote (por nombre de carpeta) tiene una línea de tiempo de expresiones: [fracción del clip 0..1, 'expresión'].
// Sale en el formato de los ojos de Javi (f.eyeAnim: párpados, pupilas, cejas), así lo usan TODOS los ojos 3D del juego
// (Javi, gato, skins con ojos, Jesuluto) y las skins del juego con modelo (Ali) por skmExpresion en materiales_peleador.js.
// Agregar un emote: sumarlo a LINEAS. Expresiones: ver CARAS. Opciones: baile (las pupilas siguen el ritmo), sinParpadeo.
(function () {
  'use strict';
  // cada cara: arriba (párpado de arriba, -1 = cerrado), abajo (párpado de abajo, +1 = cerrado: ojos chinos),
  // ceja (alto), punta (punta exterior de la ceja: + enojada, - triste), px/py (pupilas), pupila (tamaño), y por ojo con _i (izquierdo) / _d (derecho)
  const CARAS = {
    normal: {},
    sonrisa: { abajo: .4, ceja: .15 },
    feliz: { arriba: -.2, abajo: .75, ceja: .3 },
    risa: { arriba: -.85, abajo: .5, ceja: .35 },
    cerrados: { arriba: -1, abajo: .1, ceja: -.05 },
    dormido: { arriba: -1, ceja: -.2, punta: -.25 },
    enojado: { arriba: -.35, ceja: -.45, punta: .75 },
    furia: { arriba: -.1, ceja: -.55, punta: .95, pupila: .7 },
    triste: { arriba: -.35, ceja: .25, punta: -.7, py: -.35 },
    llanto: { arriba: -.75, abajo: .3, ceja: .3, punta: -.85 },
    susto: { arriba: .25, ceja: .7, pupila: .7 },
    burla: { arriba_d: -.5, abajo_d: .2, ceja_i: .6, ceja_d: -.15, px: .4 },
    duda: { ceja_i: .55, ceja_d: -.2, punta_d: .3, px: -.35, py: .3 },
    guino: { arriba_i: -1, abajo_i: .4, abajo_d: .5, ceja: .2 },
    concentrado: { arriba: -.3, ceja: -.3, punta: .5 },
    verguenza: { arriba: -.25, ceja: .2, punta: -.5, px: .5, py: -.45 },
    abajo: { arriba: -.4, py: -.6 },
    malvado: { arriba: -.45, abajo: .25, ceja: -.5, punta: .9 },
    presumido: { arriba: -.42, ceja: .12, punta: .3, px: .15 },
    zombi: { arriba: -.5, pupila: .55, py: -.15 },
    arriba: { ceja: .3, py: .6 },
  };
  const L = (...k) => k;   // atajo: L([0,'feliz'], [.5,'guino'])
  const LINEAS = {
    '67': { l: L([0, 'burla'], [.5, 'guino'], [.62, 'burla']), baile: 1 },
    acurrucarse: { l: L([0, 'triste'], [.45, 'cerrados']) },
    adorar: { l: L([0, 'feliz'], [.4, 'cerrados'], [.6, 'feliz']) },
    amor_anime: { l: L([0, 'feliz'], [.45, 'guino'], [.6, 'feliz']) },
    aplaudir: { l: L([0, 'feliz']) },
    aullar: { l: L([0, 'normal'], [.15, 'cerrados'], [.8, 'normal']) },
    baile: { l: L([0, 'feliz']), baile: 1 },
    baile_3_fps: { l: L([0, 'presumido']), baile: 1 },
    baile_anime: { l: L([0, 'feliz'], [.5, 'guino'], [.6, 'feliz']), baile: 1 },
    baile_burla: { l: L([0, 'burla']), baile: 1 },
    baile_buzo: { l: L([0, 'sonrisa']), baile: 1 },
    baile_buzo_viejo: { l: L([0, 'sonrisa']), baile: 1 },
    baile_cruzado: { l: L([0, 'feliz']), baile: 1 },
    baile_cruzado_2: { l: L([0, 'feliz']), baile: 1 },
    baile_homero: { l: L([0, 'risa'], [.5, 'feliz']), baile: 1 },
    baile_suave: { l: L([0, 'presumido'], [.5, 'sonrisa']), baile: 1 },
    breakdance: { l: L([0, 'concentrado']) },
    breakdance_pro: { l: L([0, 'concentrado'], [.85, 'presumido']) },
    caer_derrotado: { l: L([0, 'susto'], [.3, 'cerrados']) },
    carga_anime: { l: L([0, 'concentrado'], [.5, 'furia']) },
    carga_oscura: { l: L([0, 'concentrado'], [.4, 'malvado']) },
    celular: { l: L([0, 'abajo'], [.6, 'sonrisa'], [.75, 'abajo']) },
    correr_con_terror: { l: L([0, 'susto']) },
    dab: { l: L([0, 'presumido']) },
    dormir: { l: L([0, 'dormido']), sinParpadeo: 1 },
    enojo_anime: { l: L([0, 'enojado'], [.3, 'furia']) },
    facepalm: { l: L([0, 'cerrados'], [.6, 'triste']) },
    flexion_de_poder: { l: L([0, 'presumido'], [.45, 'enojado']) },
    furia_del_kraken: { l: L([0, 'furia']) },
    griddy: { l: L([0, 'presumido']), baile: 1 },
    gusano: { l: L([0, 'feliz']) },
    hyperpop: { l: L([0, 'feliz'], [.5, 'guino'], [.6, 'feliz']), baile: 1 },
    karate: { l: L([0, 'concentrado'], [.5, 'furia']) },
    leyenda: { l: L([0, 'presumido']) },
    llorar: { l: L([0, 'llanto']) },
    meditar: { l: L([0, 'cerrados']), sinParpadeo: 1 },
    mini_auto: { l: L([0, 'presumido'], [.45, 'feliz'], [.75, 'guino']), baile: 1 },
    meditar_largo: { l: L([0, 'cerrados']), sinParpadeo: 1 },
    moonwalk: { l: L([0, 'presumido']), baile: 1 },
    necromancia: { l: L([0, 'concentrado'], [.35, 'malvado']) },
    pies_alegres: { l: L([0, 'feliz']), baile: 1 },
    pirueta: { l: L([0, 'feliz'], [.8, 'guino']) },
    pose_final: { l: L([0, 'presumido'], [.6, 'guino']) },
    rascar_oreja: { l: L([0, 'duda']) },
    reverencia: { l: L([0, 'sonrisa'], [.3, 'cerrados'], [.75, 'sonrisa']) },
    rey_del_abismo: { l: L([0, 'malvado']) },
    risa: { l: L([0, 'risa']) },
    risa_malvada: { l: L([0, 'malvado'], [.3, 'risa'], [.8, 'malvado']) },
    rueda: { l: L([0, 'feliz']) },
    salto_arana: { l: L([0, 'concentrado']) },
    salto_atras: { l: L([0, 'concentrado'], [.4, 'feliz']) },
    saludo: { l: L([0, 'sonrisa'], [.4, 'feliz']) },
    sentadillas: { l: L([0, 'concentrado']) },
    sentarse: { l: L([0, 'sonrisa'], [.5, 'arriba'], [.7, 'sonrisa']) },
    shuffle: { l: L([0, 'feliz']), baile: 1 },
    spiderman: { l: L([0, 'concentrado']) },
    susto: { l: L([0, 'normal'], [.12, 'susto']) },
    tektonik: { l: L([0, 'presumido']), baile: 1 },
    tentaculos: { l: L([0, 'malvado']) },
    thriller: { l: L([0, 'zombi']), baile: 1, sinParpadeo: 1 },
    travesura: { l: L([0, 'burla'], [.5, 'malvado']) },
    verguenza: { l: L([0, 'verguenza'], [.45, 'abajo'], [.8, 'verguenza']) },
    victoria: { l: L([0, 'sonrisa'], [.25, 'feliz'], [.65, 'risa'], [.88, 'feliz']) },
    vuelta_con_pose: { l: L([0, 'concentrado'], [.55, 'feliz'], [.75, 'guino'], [.92, 'sonrisa']) },
    aura: { l: L([0, 'cerrados'], [.22, 'cerrados'], [.38, 'presumido'], [.62, 'malvado'], [.85, 'presumido']), sinParpadeo: 1 },
    wait: { l: L([0, 'duda'], [.28, 'abajo'], [.55, 'presumido'], [.8, 'guino'], [.92, 'sonrisa']), baile: 1 },
    teto_birdbrain: { l: L([0, 'feliz'], [.4, 'guino'], [.7, 'risa']), baile: 1 },
  };
  const FALLBACK = { l: L([0, 'sonrisa'], [.5, 'feliz']) };
  const BOCA_CARA = { risa: .75, furia: .8, susto: .85, susto2: .95, feliz: .35, sonrisa: .2, malvado: .4, llanto: .55, enojado: .35, burla: .25 };
  // gesto de acento: cada tanto la cara exagera su expresión un momento (feliz → risa, enojado → furia...)
  const ACENTO = { normal: 'arriba', sonrisa: 'feliz', feliz: 'risa', risa: 'feliz', enojado: 'furia', furia: 'enojado', triste: 'llanto', llanto: 'cerrados',
    susto: 'susto2', burla: 'guino', duda: 'duda2', guino: 'feliz', concentrado: 'enojado', verguenza: 'cerrados', abajo: 'sonrisa', malvado: 'risa',
    presumido: 'guino', zombi: 'zombi2', arriba: 'sonrisa' };
  Object.assign(CARAS, { susto2: { arriba: .35, ceja: .9, pupila: .5, py: .2 }, duda2: { ceja_d: .55, ceja_i: -.2, punta_i: .3, px: .35, py: .3 }, zombi2: { arriba: -.25, pupila: .45, py: .2, px: -.3 } });
  const SIN_MOVER = { cerrados: 1, dormido: 1 };
  const suave = u => { u = u < 0 ? 0 : u > 1 ? 1 : u; return u * u * (3 - 2 * u); };
  const v = (c, k, lado, def = 0) => { const x = c[k + lado]; return x != null ? x : c[k] != null ? c[k] : def; };
  const hash = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
  // mezcla de dos caras
  const mezcla = (A, B, w, k, lado, def) => v(A, k, lado, def) + (v(B, k, lado, def) - v(A, k, lado, def)) * w;
  // mov (opcional): velocidades del cuerpo { by, hy, hx } para que los ojos acompañen suavemente saltos y giros
  function muestra(carpeta, t, len, mov) {
    const D = LINEAS[carpeta] || FALLBACK;
    const key = typeof carpeta === 'string' && carpeta ? carpeta : 'baile';
    const lin = D.l, u = len > 0 ? (t % len) / len : 0, tr = Math.min(.1, 0.28 / Math.max(.5, len)), sem = key.length * 1.37 + key.charCodeAt(0);
    let i = 0; while (i < lin.length - 1 && lin[i + 1][0] <= u) i++;
    const nom = lin[i][1], A0 = CARAS[nom] || {}, prev = i > 0 ? CARAS[lin[i - 1][1]] || {} : A0, w = i > 0 ? suave((u - lin[i][0]) / tr) : 1;
    // Sin acentos ni saltos de mirada aleatorios: sigue fielmente la línea de tiempo coreografiada del emote
    const get = (k, lado, def = 0) => mezcla(prev, A0, w, k, lado, def);
    // parpadeo natural espaciado (~3.2 s) solo cuando los ojos están abiertos
    let parp = 0;
    if (!D.sinParpadeo && !SIN_MOVER[nom]) {
      const per = 3.2 + (hash(sem, 1) * .9), ph = (t + hash(sem, 2) * 1.2) % per;
      if (ph < .13) parp = Math.sin(ph / .13 * Math.PI);
    }
    // en bailes las pupilas acompañan muy suavemente el compás; en el resto miran exactamente donde dicta la pose del emote
    const gx = !SIN_MOVER[nom] && D.baile ? Math.sin(t * Math.PI * 2 * .75) * .14 : 0;
    const gy = 0;
    // acompañamiento sutil al movimiento físico del clip (saltos/giros)
    let abre = 0, aprieta = 0, mx = 0, my = 0;
    if (mov && !SIN_MOVER[nom]) {
      const vy = mov.by || 0; abre = Math.max(0, Math.min(1, (vy - 8) / 16)); aprieta = Math.max(0, Math.min(1, (-vy - 10) / 16));
      mx = -Math.max(-.18, Math.min(.18, (mov.hy || 0) * .025)); my = Math.max(-.12, Math.min(.12, (mov.hx || 0) * .02));
    }
    const out = {};
    for (const [lado, s] of [['_d', 'r'], ['_i', 'l']]) {
      let a0 = get('arriba', lado); a0 = a0 + (Math.min(.22, a0 + .2) - a0) * abre * .5; a0 = a0 + (-.45 - a0) * aprieta * .45;
      const arriba = Math.max(-.92, Math.min(.22, a0 + (-.92 - a0) * parp));
      // evita que el párpado superior y el inferior se choquen o se solapen
      let abajo = Math.max(0, Math.min(.62, (get('abajo', lado) + aprieta * .15) * (1 - parp * .75)));
      const cierreSup = Math.max(0, -arriba);
      if (cierreSup + abajo > .92) abajo = Math.max(0, .92 - cierreSup);
      out['eyelid_' + s + 't'] = [0, arriba, 1];
      out['eyelid_' + s + 'b'] = [0, abajo, 1];
      // pupilas fijas en la dirección coreografiada del emote (sin saltar de un lado a otro)
      const px = Math.max(-.45, Math.min(.45, get('px', lado) + gx + mx));
      const py = Math.max(-.32, Math.min(.32, get('py', lado) + gy + my));
      out['pupil_' + s] = [px, py, Math.max(.7, Math.min(1.05, get('pupila', lado, 1)))];
      const resp = SIN_MOVER[nom] ? Math.sin(t * 1.3 + (s === 'r' ? 0 : .4)) * .05 : 0;
      out['eyebrow_' + s] = [0, Math.max(-.45, Math.min(.45, get('ceja', lado) * .8 + abre * .15 - aprieta * .1 + resp)), 1];
      out['eyebrow_e' + s] = [0, Math.max(-.4, Math.min(.4, get('punta', lado) * .55)), 1];
    }
    const b0 = BOCA_CARA[nom] || 0, bPrev = i > 0 ? (BOCA_CARA[lin[i - 1][1]] || 0) : b0;
    out.boca = bPrev + (b0 - bPrev) * w;
    return out;
  }
  window.CF_EMOTE_OJOS = { muestra, CARAS, LINEAS };
})();
