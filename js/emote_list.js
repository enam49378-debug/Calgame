// GENERADO por tools/actualizar_emotes.py · NO editar a mano
// Cada emote vive en emotes/<nombre>/emote.js (con animacion.json y assets/<cancion> opcionales).
(window.CF_EMOTE_MODULES = window.CF_EMOTE_MODULES || []).push(function (A) {
  with (A) {
    let _curEmoteMeta = null;
    const CF_EMOTE = { definir(def) { _REG_EMOTE(def, _curEmoteMeta); } };

/* ===== emotes/saludo/emote.js ===== */
_curEmoteMeta = {"folder": "saludo", "audio": null};
/* Emote: Saludo · id: 0 */
CF_EMOTE.definir({ id: 0, n: 'Saludo', ico: '', k: 0, dur: 2.6, seq: (() => { const B = { hy: .28, hz: -.1, alx: -.15, alz: .28, arx: -2.75, llx: -.08, lrx: .1, tz: .06 }; const o = [[.16, { by: -.9, arx: -.35, arz: .12, hy: .08, tx: .06, alz: .12 }], [.4, Object.assign({}, B, { arx: -2.95, arz: -.75, by: .1 })], [.52, Object.assign({}, B, { arz: -.55, by: -.45 })]];
  for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1; o.push([+(.68 + i * .19).toFixed(3), Object.assign({}, B, { arz: s > 0 ? -1.08 : -.22, hz: -.1 + .07 * s, ty: .07 * s, tz: .06 - .03 * s, by: i % 2 ? -.35 : -.6 })]); }
  return o.concat([[2.2, { arx: -1.5, arz: -.35, hy: .12, by: -.4 }], [2.38, { arx: .18, arz: .06, alx: .05, by: -.75, hy: .04 }], [2.6, REST]]); })() });

/* ===== emotes/baile/emote.js ===== */
_curEmoteMeta = {"folder": "baile", "audio": null};
/* Emote: Baile · id: 1 */
CF_EMOTE.definir({ id: 1, n: 'Baile', ico: '', k: 0, dur: 3.4, seq: kf(3.4, .4, i => { const s = i % 2 ? 1 : -1; return { ix: .08, tx: .1 * s, ty: .55 * s, hy: -.3 * s, hx: .1, by: i % 2 ? -3 : -1.2, alx: s > 0 ? -2.7 : -.5, alz: .4, arx: s > 0 ? -.5 : -2.7, arz: -.4, llx: s > 0 ? -.5 : .1, lrx: s > 0 ? .1 : -.5, llz: .2 * s, lrz: .2 * s }; }).concat([[3.4, REST]]) });

/* ===== emotes/risa/emote.js ===== */
_curEmoteMeta = {"folder": "risa", "audio": null};
/* Emote: Risa · id: 2 */
CF_EMOTE.definir({ id: 2, n: 'Risa', ico: '', k: 0, dur: 2.4, seq: (() => { const o = [[.14, { by: -1.2, hx: .15, ix: .06 }], [.34, { ix: -.24, tx: -.32, hx: -.62, by: -.5, alx: -1.05, alz: -.55, arx: -1.05, arz: .55, llx: -.15, lrx: .18 }]];
  for (let i = 0; i < 7; i++) o.push([+(.44 + i * .1).toFixed(3), { ix: -.22, tx: i % 2 ? -.34 : -.26, hx: i % 2 ? -.66 : -.5, by: i % 2 ? -1.3 : -.6, alx: -1.0, alz: -.5, arx: -1.0, arz: .5, hz: i % 3 ? .06 : -.06, llx: -.15, lrx: .18 }]);
  o.push([1.25, { ix: .38, tx: .32, hx: .15, by: -2.4, alx: -.5, alz: .1, arx: -.2, arz: .15, llx: -.35, lrx: .25 }]);
  for (let i = 0; i < 6; i++) o.push([+(1.38 + i * .13).toFixed(3), { ix: .36, tx: i % 2 ? .38 : .28, hx: i % 2 ? .25 : .05, hy: i % 2 ? .12 : -.08, by: i % 2 ? -2.7 : -2.1, alx: -.5, alz: .1, arx: i % 2 ? -.95 : -.12, arz: .2, llx: -.35, lrx: .25 }]);
  return o.concat([[2.18, { ix: .05, tx: .05, hx: -.2, by: -.8, alx: -.2, arx: -.2 }], [2.4, REST]]); })() });

/* ===== emotes/flexion_de_poder/emote.js ===== */
_curEmoteMeta = {"folder": "flexion_de_poder", "audio": null};
/* Emote: Flexión de poder · id: 3 */
CF_EMOTE.definir({ id: 3, n: 'Flexión de poder', ico: '', k: 3, dur: 2.8, seq: [[.35, { by: -2, tx: -.15, alx: -.9, alz: 1.1, arx: -.9, arz: -1.1, llz: .3, lrz: -.3 }], ...kf(2.5, .3, i => ({ by: i % 2 ? -3 : -2, tx: -.15, ix: .05, alx: -.9, alz: 1.1, arx: -.9, arz: -1.1, llz: .3, lrz: -.3, hx: .05 })), [2.8, REST]] });

/* ===== emotes/reverencia/emote.js ===== */
_curEmoteMeta = {"folder": "reverencia", "audio": null};
/* Emote: Reverencia · id: 4 */
CF_EMOTE.definir({ id: 4, n: 'Reverencia', ico: '', k: 5, dur: 2.4, seq: [[.3, { by: -.6, hy: .1, arx: -1.0, arz: .5, alx: .45, alz: .15, lrx: .35, llx: -.1 }], [.8, { ix: 1.05, tx: .45, hx: .25, by: -2.6, arx: -1.35, arz: .75, alx: .75, alz: .1, lrx: .55, llx: -.35 }], [1.6, { ix: 1.12, tx: .5, hx: .3, by: -2.8, arx: -1.35, arz: .75, alx: .75, alz: .1, lrx: .55, llx: -.35 }], [2.05, { ix: -.05, hx: -.12, by: -.3, arx: -.6, arz: .2, alx: .2, lrx: .1 }], [2.4, REST]] });

/* ===== emotes/meditar/emote.js ===== */
_curEmoteMeta = {"folder": "meditar", "audio": null};
/* Emote: Meditar · id: 5 */
CF_EMOTE.definir({ id: 5, n: 'Meditar', ico: '', k: 8, dur: 3.8, seq: (() => { const M = { ix: .1, tx: .05, hx: .05, alx: -.9, alz: .95, arx: -.9, arz: -.95, llx: -1.5, lrx: -1.5, llz: .55, lrz: -.55 }; const o = [[.35, Object.assign({}, M, { by: -5, ix: .25, alx: -.5, arx: -.5 })], [.75, Object.assign({}, M, { by: -9.2 })]];
  for (let i = 0; i < 4; i++) { o.push([+(1.1 + i * .66).toFixed(3), Object.assign({}, M, { by: -8.8, hx: -.05, tx: 0, alz: 1.0, arz: -1.0 })]); o.push([+(1.43 + i * .66).toFixed(3), Object.assign({}, M, { by: -9.3, hx: .1, tx: .08 })]); }
  return o.concat([[3.8, REST]]); })(), fx: 'aura' });

/* ===== emotes/karate/emote.js ===== */
_curEmoteMeta = {"folder": "karate", "audio": null};
/* Emote: Karate · id: 6 */
CF_EMOTE.definir({ id: 6, n: 'Karate', ico: '', k: 12, dur: 3.2, seq: (() => { const G0 = { by: -4, ix: .1, tx: .15, alx: -1.3, alz: .15, arx: -1.0, arz: -.15, llx: -.7, lrx: .5, llz: .35, lrz: -.35, hx: .05 }; const o = [[.25, Object.assign({}, G0, { by: -4.6 })]];
  [[.5, 1], [.9, -1], [1.3, 1], [1.62, -1]].forEach(([t, s]) => { o.push([t, Object.assign({}, G0, { ty: .55 * s, hy: -.4 * s, alx: s > 0 ? -1.6 : -.7, alz: s > 0 ? .02 : .2, arx: s > 0 ? -.7 : -1.6, arz: s > 0 ? -.2 : -.02, by: -4.3 })]); o.push([+(t + .22).toFixed(3), Object.assign({}, G0, { ty: .2 * s })]); });
  o.push([2.05, Object.assign({}, G0, { by: -2, ix: -.15, ty: -.3, lrx: -1.6, lrz: -.1, llx: .1, alx: -1.0, arx: -.5, hx: -.1 })], [2.3, Object.assign({}, G0, { by: -1.5, ix: -.2, ty: -.35, lrx: -1.75, llx: .15, alx: -1.1, arx: -.5 })], [2.55, G0]);
  return o.concat([[2.85, { by: -.6, ix: .45, hx: .3, alx: -.15, alz: .1, arx: -.15, arz: -.1 }], [3.2, REST]]); })() });

/* ===== emotes/sentadillas/emote.js ===== */
_curEmoteMeta = {"folder": "sentadillas", "audio": null};
/* Emote: Sentadillas · id: 7 */
CF_EMOTE.definir({ id: 7, n: 'Sentadillas', ico: '', k: 16, dur: 3.2, seq: kf(3.0, .4, i => i % 2 ? { by: -1, llx: -.2, lrx: -.2, alx: -1.5, arx: -1.5, alz: .1, arz: -.1 } : { by: -8, tx: .35, ix: .1, hx: -.3, llx: -1.5, lrx: -1.5, llz: .3, lrz: -.3, alx: -1.55, arx: -1.55, alz: .1, arz: -.1 }).concat([[3.2, REST]]) });

/* ===== emotes/breakdance/emote.js ===== */
_curEmoteMeta = {"folder": "breakdance", "audio": null};
/* Emote: Breakdance · id: 8 */
CF_EMOTE.definir({ id: 8, n: 'Breakdance', ico: '', k: 22, dur: 3.4, spin: 6, seq: kf(3.2, .3, i => ({ by: -9, ix: .9, tx: .3, hx: -.5, llx: i % 2 ? -1.4 : 1.0, lrx: i % 2 ? 1.0 : -1.4, llz: .8, lrz: -.8, alx: -.4, alz: 1.2, arx: -.4, arz: -1.2 })).concat([[3.4, REST]]) });

/* ===== emotes/facepalm/emote.js ===== */
_curEmoteMeta = {"folder": "facepalm", "audio": null};
/* Emote: Facepalm · id: 9 */
CF_EMOTE.definir({ id: 9, n: 'Facepalm', ico: '', k: 28, dur: 2.6, seq: (() => { const B = { ix: .1, tx: .12, hx: .55, by: -1, arx: -2.5, arz: -.12, alx: -.15, alz: .62, llx: -.1, lrx: .12 }; const o = [[.18, { arx: -1.1, arz: -.25, hx: -.12, by: -.4, alz: .35 }], [.3, Object.assign({}, B, { arx: -2.7, hx: .2, ix: -.04, by: -.5 })], [.42, Object.assign({}, B, { hx: .7, by: -1.4 })], [.6, B]];
  for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; o.push([+(.95 + i * .32).toFixed(3), Object.assign({}, B, { hy: .32 * s, hz: -.05 * s, ty: .08 * s })]); }
  return o.concat([[2.15, Object.assign({}, B, { hx: .35, ix: .02, by: -1.6, tx: -.05 })], [2.38, { arx: -.4, arz: -.1, alz: .3, by: -.6, hx: .2 }], [2.6, REST]]); })() });

/* ===== emotes/victoria/emote.js ===== */
_curEmoteMeta = {"folder": "victoria", "audio": null};
/* Emote: Victoria · id: 10 */
CF_EMOTE.definir({ id: 10, n: 'Victoria', ico: '', k: 35, dur: 3.0, seq: [[.2, { by: -3.4, ix: .2, tx: .2, hx: .2, alx: .35, alz: .2, arx: .35, arz: -.2, llx: -.6, lrx: -.6 }], [.42, { by: 3.2, ix: -.1, hx: -.35, alx: -3.0, alz: .45, arx: -3.0, arz: -.45, llx: .25, lrx: -.35 }], [.6, { by: 2.0, hx: -.3, alx: -2.9, alz: .55, arx: -2.9, arz: -.55, llx: -.4, lrx: .2 }], [.76, { by: -2.6, ix: .12, hx: -.1, alx: -2.7, alz: .5, arx: -2.7, arz: -.5, llx: -.55, lrx: -.55 }],
  ...[.95, 1.15, 1.35].map((t, i) => [t, { by: i % 2 ? -.4 : -1.6, hx: -.25, alx: i % 2 ? -2.95 : -2.55, alz: .5, arx: i % 2 ? -2.55 : -2.95, arz: -.5, ty: i % 2 ? .12 : -.12, llx: -.15, lrx: -.15 }]),
  [1.6, { by: -1.0, ty: .3, hy: .25, hx: -.2, alx: -.2, alz: .9, arx: -2.9, arz: -.35, llx: -.2, lrx: .25, llz: .1 }], [1.8, { by: -.6, ty: .34, hy: .28, hx: -.24, alx: -.15, alz: .95, arx: -3.05, arz: -.3, llx: -.2, lrx: .25, llz: .1 }], [2.6, { by: -.8, ty: .3, hy: .25, hx: -.2, alx: -.15, alz: .9, arx: -2.95, arz: -.32, llx: -.2, lrx: .25, llz: .1 }], [3.0, REST]], fx: 'confetti' });

/* ===== emotes/moonwalk/emote.js ===== */
_curEmoteMeta = {"folder": "moonwalk", "audio": null};
/* Emote: Moonwalk · id: 11 */
CF_EMOTE.definir({ id: 11, n: 'Moonwalk', ico: '', k: 45, dur: 3.0, moon: true, seq: kf(2.8, .22, i => ({ ix: -.05, tx: -.1, by: -1, alx: i % 2 ? -.6 : -1.2, arx: i % 2 ? -1.2 : -.6, alz: .3, arz: -.3, llx: i % 2 ? .35 : -.35, lrx: i % 2 ? -.35 : .35 })).concat([[3.0, REST]]) });

/* ===== emotes/llorar/emote.js ===== */
_curEmoteMeta = {"folder": "llorar", "audio": null};
/* Emote: Llorar · id: 12 */
CF_EMOTE.definir({ id: 12, n: 'Llorar', ico: '', k: 60, dur: 3.0, seq: (() => { const B = { ix: .15, tx: .3, hx: .8, alx: -2.35, alz: .35, arx: -2.35, arz: -.35, llx: -.2, lrx: .12, llz: .08, lrz: -.08 }; const o = [[.12, { by: -.6, hx: -.2, alx: -.6, arx: -.6 }], [.34, Object.assign({}, B, { by: -2.3, hx: .9 })]];
  const t = [.5, .62, .74, .98, 1.1, 1.22, 1.34, 1.66, 1.78, 2.0, 2.12, 2.24, 2.36, 2.6]; t.forEach((x, i) => { const big = i === 6 || i === 12, s = i % 2 ? 1 : -1; o.push([x, Object.assign({}, B, { tx: big ? .12 : .3 + .06 * s, hx: big ? .55 : .8 + .05 * s, by: big ? -1.2 : -2 - .35 * s, hy: .18 * Math.sin(i * .9), ix: big ? .05 : .15 })]); });
  return o.concat([[2.8, Object.assign({}, B, { hx: .5, by: -1.4, alx: -1.2, arx: -1.2 })], [3.0, REST]]); })() });

/* ===== emotes/pose_final/emote.js ===== */
_curEmoteMeta = {"folder": "pose_final", "audio": null};
/* Emote: Pose final · id: 13 */
CF_EMOTE.definir({ id: 13, n: 'Pose final', ico: '', k: 80, dur: 3.4, seq: (() => { const P = { ix: -.12, tx: -.25, hx: -.3, ty: .5, hy: -.5, by: -2, alx: -2.9, alz: .1, arx: .4, arz: -.9, llx: -.4, lrx: .3, llz: .3, lrz: -.1 }; const o = [[.15, { by: -1.2, ty: -.6, hy: .3, alx: -.5, arx: -.3, arz: -.3 }], [.38, Object.assign({}, P, { ty: .7, hy: -.7, by: -1.4, alx: -3.05 })], [.55, Object.assign({}, P, { by: -2.3 })]];
  for (let i = 0; i < 5; i++) o.push([+(.95 + i * .42).toFixed(3), Object.assign({}, P, { by: i % 2 ? -2.0 : -2.35, hx: i % 2 ? -.3 : -.26, alz: i % 2 ? .1 : .14 })]);
  return o.concat([[3.08, P], [3.4, REST]]); })(), fx: 'fire' });

/* ===== emotes/leyenda/emote.js ===== */
_curEmoteMeta = {"folder": "leyenda", "audio": null};
/* Emote: Leyenda · id: 14 */
CF_EMOTE.definir({ id: 14, n: 'Leyenda', ico: '', k: 120, dur: 3.6, seq: [[.4, { ix: -.05, tx: -.1, hx: -.28, by: -1, alx: -1.4, alz: -.8, arx: -1.4, arz: .8, llx: -.1, lrx: .15 }], [3.2, { ix: -.05, tx: -.1, hx: -.28, by: -1.4, alx: -1.4, alz: -.8, arx: -1.4, arz: .8, llx: -.1, lrx: .15 }], [3.6, REST]], fx: 'gold' });

/* ===== emotes/baile_cruzado/emote.js ===== */
_curEmoteMeta = {"folder": "baile_cruzado", "audio": null};
/* Emote: Baile cruzado · id: 100 */
CF_EMOTE.definir({"id": 100, "n": "Baile cruzado", "ico": "🕺", "k": 0, "clip": "em_100", "len": 2.5, "loop": true});

/* ===== emotes/sentarse/emote.js ===== */
_curEmoteMeta = {"folder": "sentarse", "audio": null};
/* Emote: Sentarse · id: 101 */
CF_EMOTE.definir({"id": 101, "n": "Sentarse", "ico": "🪑", "k": 0, "clip": "em_101", "len": 1.0, "loop": true});

/* ===== emotes/aplaudir/emote.js ===== */
_curEmoteMeta = {"folder": "aplaudir", "audio": null};
/* Emote: Aplaudir · id: 102 */
CF_EMOTE.definir({"id": 102, "n": "Aplaudir", "ico": "👏", "k": 0, "clip": "em_102", "len": 0.7, "loop": true});

/* ===== emotes/pies_alegres/emote.js ===== */
_curEmoteMeta = {"folder": "pies_alegres", "audio": null};
/* Emote: Pies alegres · id: 103 */
CF_EMOTE.definir({"id": 103, "n": "Pies alegres", "ico": "🦶", "k": 0, "clip": "em_103", "len": 1.5, "loop": true});

/* ===== emotes/baile_suave/emote.js ===== */
_curEmoteMeta = {"folder": "baile_suave", "audio": null};
/* Emote: Baile suave · id: 104 */
CF_EMOTE.definir({"id": 104, "n": "Baile suave", "ico": "🎶", "k": 2, "clip": "em_104", "len": 5.0, "loop": true});

/* ===== emotes/adorar/emote.js ===== */
_curEmoteMeta = {"folder": "adorar", "audio": null};
/* Emote: Adorar · id: 105 */
CF_EMOTE.definir({"id": 105, "n": "Adorar", "ico": "🙏", "k": 4, "clip": "em_105", "len": 2.0, "loop": true});

/* ===== emotes/baile_cruzado_2/emote.js ===== */
_curEmoteMeta = {"folder": "baile_cruzado_2", "audio": null};
/* Emote: Baile cruzado 2 · id: 106 */
CF_EMOTE.definir({"id": 106, "n": "Baile cruzado 2", "ico": "💃", "k": 6, "clip": "em_106", "len": 1.5, "loop": true});

/* ===== emotes/pirueta/emote.js ===== */
_curEmoteMeta = {"folder": "pirueta", "audio": null};
/* Emote: Pirueta · id: 107 */
CF_EMOTE.definir({"id": 107, "n": "Pirueta", "ico": "🩰", "k": 9, "clip": "em_107", "len": 2.0, "loop": true});

/* ===== emotes/dab/emote.js ===== */
_curEmoteMeta = {"folder": "dab", "audio": null};
/* Emote: Dab · id: 108 */
CF_EMOTE.definir({"id": 108, "n": "Dab", "ico": "😎", "k": 12, "clip": "em_108", "len": 0.6, "loop": true});

/* ===== emotes/shuffle/emote.js ===== */
_curEmoteMeta = {"folder": "shuffle", "audio": null};
/* Emote: Shuffle · id: 109 */
CF_EMOTE.definir({"id": 109, "n": "Shuffle", "ico": "🔀", "k": 15, "clip": "em_109", "len": 3.9583, "loop": true});

/* ===== emotes/griddy/emote.js ===== */
_curEmoteMeta = {"folder": "griddy", "audio": null};
/* Emote: Griddy · id: 110 */
CF_EMOTE.definir({"id": 110, "n": "Griddy", "ico": "🏈", "k": 18, "clip": "em_110", "len": 3.0, "loop": true});

/* ===== emotes/baile_buzo/emote.js ===== */
_curEmoteMeta = {"folder": "baile_buzo", "audio": null};
/* Emote: Baile buzo · id: 111 */
CF_EMOTE.definir({"id": 111, "n": "Baile buzo", "ico": "🤿", "k": 22, "clip": "em_111", "len": 1.25, "loop": true});

/* ===== emotes/baile_3_fps/emote.js ===== */
_curEmoteMeta = {"folder": "baile_3_fps", "audio": null};
/* Emote: Baile 3 fps · id: 112 */
CF_EMOTE.definir({"id": 112, "n": "Baile 3 fps", "ico": "🎞️", "k": 26, "clip": "em_112", "len": 1.25, "loop": true});

/* ===== emotes/baile_anime/emote.js ===== */
_curEmoteMeta = {"folder": "baile_anime", "audio": null};
/* Emote: Baile anime · id: 113 */
CF_EMOTE.definir({"id": 113, "n": "Baile anime", "ico": "🌸", "k": 30, "clip": "em_113", "len": 2.9333, "loop": true});

/* ===== emotes/baile_homero/emote.js ===== */
_curEmoteMeta = {"folder": "baile_homero", "audio": null};
/* Emote: Baile Homero · id: 114 */
CF_EMOTE.definir({"id": 114, "n": "Baile Homero", "ico": "🍩", "k": 35, "clip": "em_114", "len": 1.3333, "loop": true});

/* ===== emotes/meditar_largo/emote.js ===== */
_curEmoteMeta = {"folder": "meditar_largo", "audio": null};
/* Emote: Meditar (largo) · id: 115 */
CF_EMOTE.definir({"id": 115, "n": "Meditar (largo)", "ico": "🧘", "k": 40, "clip": "em_115", "len": 5.0, "loop": true});

/* ===== emotes/acurrucarse/emote.js ===== */
_curEmoteMeta = {"folder": "acurrucarse", "audio": null};
/* Emote: Acurrucarse · id: 116 */
CF_EMOTE.definir({"id": 116, "n": "Acurrucarse", "ico": "🥶", "k": 45, "clip": "em_116", "len": 1.5, "loop": true});

/* ===== emotes/dormir/emote.js ===== */
_curEmoteMeta = {"folder": "dormir", "audio": null};
/* Emote: Dormir · id: 117 */
CF_EMOTE.definir({"id": 117, "n": "Dormir", "ico": "😴", "k": 50, "clip": "em_117", "len": 4.0, "loop": true});

/* ===== emotes/baile_burla/emote.js ===== */
_curEmoteMeta = {"folder": "baile_burla", "audio": null};
/* Emote: Baile burla · id: 118 */
CF_EMOTE.definir({"id": 118, "n": "Baile burla", "ico": "🤪", "k": 56, "clip": "em_118", "len": 1.7917, "loop": true});

/* ===== emotes/gusano/emote.js ===== */
_curEmoteMeta = {"folder": "gusano", "audio": null};
/* Emote: Gusano · id: 119 */
CF_EMOTE.definir({"id": 119, "n": "Gusano", "ico": "🐛", "k": 62, "clip": "em_119", "len": 1.2, "loop": true});

/* ===== emotes/baile_buzo_viejo/emote.js ===== */
_curEmoteMeta = {"folder": "baile_buzo_viejo", "audio": null};
/* Emote: Baile buzo viejo · id: 120 */
CF_EMOTE.definir({"id": 120, "n": "Baile buzo viejo", "ico": "🕶️", "k": 68, "clip": "em_120", "len": 2.0, "loop": true});

/* ===== emotes/travesura/emote.js ===== */
_curEmoteMeta = {"folder": "travesura", "audio": null};
/* Emote: Travesura · id: 121 */
CF_EMOTE.definir({"id": 121, "n": "Travesura", "ico": "😈", "k": 75, "clip": "em_121", "len": 5.0, "loop": true});

/* ===== emotes/rascar_oreja/emote.js ===== */
_curEmoteMeta = {"folder": "rascar_oreja", "audio": null};
/* Emote: Rascar oreja · id: 122 */
CF_EMOTE.definir({"id": 122, "n": "Rascar oreja", "ico": "🙉", "k": 82, "clip": "em_122", "len": 3.7333, "loop": false});

/* ===== emotes/celular/emote.js ===== */
_curEmoteMeta = {"folder": "celular", "audio": null};
/* Emote: Celular · id: 123 */
CF_EMOTE.definir({"id": 123, "n": "Celular", "ico": "📱", "k": 90, "clip": "em_123", "len": 9.7917, "loop": true});

/* ===== emotes/67/emote.js ===== */
_curEmoteMeta = {"folder": "67", "audio": null};
/* Emote: 67 · id: 124 */
CF_EMOTE.definir({"id": 124, "n": "67", "ico": "6️⃣", "k": 98, "clip": "em_124", "len": 0.8333, "loop": true});

/* ===== emotes/rueda/emote.js ===== */
_curEmoteMeta = {"folder": "rueda", "audio": null};
/* Emote: Rueda · id: 125 */
CF_EMOTE.definir({"id": 125, "n": "Rueda", "ico": "🤸", "k": 106, "clip": "em_125", "len": 2.7, "loop": false});

/* ===== emotes/salto_atras/emote.js ===== */
_curEmoteMeta = {"folder": "salto_atras", "audio": null};
/* Emote: Salto atrás · id: 126 */
CF_EMOTE.definir({"id": 126, "n": "Salto atrás", "ico": "🔄", "k": 115, "clip": "em_126", "len": 1.6667, "loop": false});

/* ===== emotes/risa_malvada/emote.js ===== */
_curEmoteMeta = {"folder": "risa_malvada", "audio": null};
/* Emote: Risa malvada · id: 127 */
CF_EMOTE.definir({"id": 127, "n": "Risa malvada", "ico": "😈", "k": 124, "clip": "em_127", "len": 1.85, "loop": false});

/* ===== emotes/aullar/emote.js ===== */
_curEmoteMeta = {"folder": "aullar", "audio": null};
/* Emote: Aullar · id: 128 */
CF_EMOTE.definir({"id": 128, "n": "Aullar", "ico": "🐺", "k": 134, "clip": "em_128", "len": 6.5333, "loop": false});

/* ===== emotes/spiderman/emote.js ===== */
_curEmoteMeta = {"folder": "spiderman", "audio": null};
/* Emote: Spiderman · id: 129 */
CF_EMOTE.definir({"id": 129, "n": "Spiderman", "ico": "🕷️", "k": 144, "clip": "em_129", "len": 4.0, "loop": true});

/* ===== emotes/breakdance_pro/emote.js ===== */
_curEmoteMeta = {"folder": "breakdance_pro", "audio": null};
/* Emote: Breakdance pro · id: 130 */
CF_EMOTE.definir({"id": 130, "n": "Breakdance pro", "ico": "🌀", "k": 155, "clip": "em_130", "len": 7.25, "loop": false});

/* ===== emotes/enojo_anime/emote.js ===== */
_curEmoteMeta = {"folder": "enojo_anime", "audio": null};
/* Emote: Enojo anime · id: 131 */
CF_EMOTE.definir({"id": 131, "n": "Enojo anime", "ico": "😡", "k": 166, "clip": "em_131", "len": 5.833, "loop": false});

/* ===== emotes/amor_anime/emote.js ===== */
_curEmoteMeta = {"folder": "amor_anime", "audio": null};
/* Emote: Amor anime · id: 132 */
CF_EMOTE.definir({"id": 132, "n": "Amor anime", "ico": "💖", "k": 178, "clip": "em_132", "len": 11.0, "loop": false});

/* ===== emotes/tektonik/emote.js ===== */
_curEmoteMeta = {"folder": "tektonik", "audio": null};
/* Emote: Tektonik · id: 133 */
CF_EMOTE.definir({"id": 133, "n": "Tektonik", "ico": "⚡", "k": 190, "clip": "em_133", "len": 9.0, "loop": true});

/* ===== emotes/vuelta_con_pose/emote.js ===== */
_curEmoteMeta = {"folder": "vuelta_con_pose", "audio": null};
/* Emote: Vuelta con pose · id: 134 */
CF_EMOTE.definir({"id": 134, "n": "Vuelta con pose", "ico": "🧍", "k": 203, "clip": "em_134", "len": 2.25, "loop": false});

/* ===== emotes/thriller/emote.js ===== */
_curEmoteMeta = {"folder": "thriller", "audio": null};
/* Emote: Thriller · id: 135 */
CF_EMOTE.definir({"id": 135, "n": "Thriller", "ico": "🧟", "k": 216, "clip": "em_135", "len": 10.4583, "loop": true});

/* ===== emotes/carga_oscura/emote.js ===== */
_curEmoteMeta = {"folder": "carga_oscura", "audio": null};
/* Emote: Carga oscura · id: 136 */
CF_EMOTE.definir({"id": 136, "n": "Carga oscura", "ico": "🌑", "k": 230, "clip": "em_136", "len": 13.333, "loop": false});

/* ===== emotes/susto/emote.js ===== */
_curEmoteMeta = {"folder": "susto", "audio": null};
/* Emote: Susto · id: 137 */
CF_EMOTE.definir({"id": 137, "n": "Susto", "ico": "😱", "k": 245, "clip": "em_137", "len": 2.8333, "loop": false});

/* ===== emotes/correr_con_terror/emote.js ===== */
_curEmoteMeta = {"folder": "correr_con_terror", "audio": null};
/* Emote: Correr con terror · id: 138 */
CF_EMOTE.definir({"id": 138, "n": "Correr con terror", "ico": "🏃", "k": 260, "clip": "em_138", "len": 5.7917, "loop": false});

/* ===== emotes/hyperpop/emote.js ===== */
_curEmoteMeta = {"folder": "hyperpop", "audio": null};
/* Emote: Hyperpop · id: 139 */
CF_EMOTE.definir({"id": 139, "n": "Hyperpop", "ico": "🎧", "k": 275, "clip": "em_139", "len": 10.1667, "loop": true});

/* ===== emotes/salto_arana/emote.js ===== */
_curEmoteMeta = {"folder": "salto_arana", "audio": null};
/* Emote: Salto araña · id: 140 */
CF_EMOTE.definir({"id": 140, "n": "Salto araña", "ico": "🕸️", "k": 290, "clip": "em_140", "len": 1.5, "loop": false});

/* ===== emotes/carga_anime/emote.js ===== */
_curEmoteMeta = {"folder": "carga_anime", "audio": null};
/* Emote: Carga anime · id: 141 */
CF_EMOTE.definir({"id": 141, "n": "Carga anime", "ico": "🔥", "k": 310, "clip": "em_141", "len": 10.0, "loop": false});

/* ===== emotes/necromancia/emote.js ===== */
_curEmoteMeta = {"folder": "necromancia", "audio": null};
/* Emote: Necromancia · id: 142 */
CF_EMOTE.definir({"id": 142, "n": "Necromancia", "ico": "💀", "k": 335, "clip": "em_142", "len": 12.6667, "loop": false});

/* ===== emotes/verguenza/emote.js ===== */
_curEmoteMeta = {"folder": "verguenza", "audio": null};
/* Emote: Vergüenza · id: 143 */
CF_EMOTE.definir({"id": 143, "n": "Vergüenza", "ico": "🙈", "k": 360, "clip": "em_143", "len": 13.0, "loop": true});

/* ===== emotes/caer_derrotado/emote.js ===== */
_curEmoteMeta = {"folder": "caer_derrotado", "audio": null};
/* Emote: Caer derrotado · id: 144 */
CF_EMOTE.definir({"id": 144, "n": "Caer derrotado", "ico": "☠️", "k": 390, "clip": "em_144", "len": 1.5, "loop": false});

/* ===== emotes/furia_del_kraken/emote.js ===== */
_curEmoteMeta = {"folder": "furia_del_kraken", "audio": null};
/* Emote: Furia del Kraken · id: 200 */
CF_EMOTE.definir({ id: 200, n: 'Furia del Kraken', ico: '', k: 1e9, boss: 'Kraken', dur: 3.4, fx: 'abyss', seq: [[.3, { ix: -.15, tx: -.3, hx: -.5, alx: -2.9, alz: .9, arx: -2.9, arz: -.9, llx: -.5, lrx: .3, by: -3 }], ...kf(3.0, .18, i => ({ ix: -.15, tx: -.3, hx: -.5 + (i % 2) * .12, alx: -2.9, alz: .9 + (i % 2) * .15, arx: -2.9, arz: -.9 - (i % 2) * .15, llx: -.5, lrx: .3, by: -3 - (i % 2) * .6 })), [3.4, REST]] });

/* ===== emotes/tentaculos/emote.js ===== */
_curEmoteMeta = {"folder": "tentaculos", "audio": null};
/* Emote: Tentáculos · id: 201 */
CF_EMOTE.definir({ id: 201, n: 'Tentáculos', ico: '', k: 1e9, boss: 'Kraken', dur: 3.6, fx: 'abyss', seq: kf(3.4, .22, i => ({ ix: .05, tx: .1 * Math.sin(i), ty: .5 * Math.sin(i * 1.3), hy: -.3 * Math.sin(i), by: -1.5, alx: -1.6 + Math.sin(i * 1.1) * 1.1, alz: .5 + Math.cos(i) * .4, arx: -1.6 - Math.sin(i * 1.1) * 1.1, arz: -.5 - Math.cos(i) * .4, llx: Math.sin(i) * .25, lrx: -Math.sin(i) * .25 })).concat([[3.6, REST]]) });

/* ===== emotes/rey_del_abismo/emote.js ===== */
_curEmoteMeta = {"folder": "rey_del_abismo", "audio": null};
/* Emote: Rey del abismo · id: 202 */
CF_EMOTE.definir({ id: 202, n: 'Rey del abismo', ico: '', k: 1e9, boss: 'Kraken', dur: 3.8, fx: 'abyss', seq: [[.5, { ix: -.08, tx: -.15, hx: -.3, by: -1, alx: -1.4, alz: -.8, arx: -1.4, arz: .8, llx: -.2, lrx: .25 }], [3.4, { ix: -.08, tx: -.15, hx: -.3, by: -1.4, alx: -1.4, alz: -.8, arx: -1.4, arz: .8, llx: -.2, lrx: .25 }], [3.8, REST]] });

/* ===== emotes/teto_birdbrain/emote.js ===== */
_curEmoteMeta = {"folder": "teto_birdbrain", "audio": "emotes/teto_birdbrain/assets/cancion.ogg"};
/* Emote: Teto Birdbrain · carpeta: emotes/teto_birdbrain · id: 300 */
CF_EMOTE.definir({
  id: 300,
  n: 'Teto Birdbrain',
  ico: '💃',
  k: 185,
  clip: 'em_300',
  len: 23.8,
  dur: 3600,
  loop: true,
  sound: 'emotes/teto_birdbrain/assets/cancion.ogg',
  exact: true,
  freeCam: true,          // Sin Shift Lock no fuerza f.yaw hacia la cámara: la cámara orbita libre y mira hacia donde iba el personaje
  useRoute: true,         // Usa `route` (transform de BBS) para mover físicamente f.pos por código
  onStart(f, a, clip) {
    a.emRouteInit = false;
    a.emRoutePrev = [0, 0, 0];
    a.emLastLt = 0;
    a.emRoute = !!(clip && clip.route && clip.route.length);
  },
  onTick(f, a, t, dt, H) {
    // Movemos la posición real en el mundo siguiendo el transform exportado de BBS
    if (a.emRoute && !f.remote) H.applyClipRoute(f, a, t, dt);
  },
  onEnd(f) {
    if (f.model && f.model.jlBirdFace) f.model.jlBirdFace.visible = false;
  },
});

/* ===== emotes/wait/emote.js ===== */
_curEmoteMeta = {"folder": "wait", "audio": "emotes/wait/assets/musica.ogg"};
/* Emote: Wait · carpeta: emotes/wait · id: 301 · hecho con tools/emote_rapido.py */
CF_EMOTE.definir({"id": 301, "n": "Wait", "ico": "⏳", "k": 110, "clip": "em_301", "len": 7.6, "loop": true, "exact": true, "sound": "emotes/wait/assets/musica.ogg"});

/* ===== emotes/aura/emote.js ===== */
_curEmoteMeta = {"folder": "aura", "audio": "emotes/aura/assets/musica.ogg"};
/* Emote: Aura · carpeta: emotes/aura · id: 302 · intro (Aura.dat) + bucle (Aura_parteloop.dat) en un solo clip: `loopFrom` marca donde empieza a repetirse.
   El sillon (Calgame/Emotes/Aura de BBS) sale del suelo con la intro y queda bajo el luchador mientras dura el emote. */
(function () {
  const CUBOS = [[[-9,0,-8],[3,4,3],[[19,28,22,32],[19,28,22,32],[23,28,26,31],[23,28,26,31],[19,28,22,32],[19,28,22,32]]],[[6,0,-8],[3,4,3],[[19,28,22,32],[19,28,22,32],[23,28,26,31],[23,28,26,31],[19,28,22,32],[19,28,22,32]]],[[-9,0,5],[3,4,3],[[19,28,22,32],[19,28,22,32],[23,28,26,31],[23,28,26,31],[19,28,22,32],[19,28,22,32]]],[[6,0,5],[3,4,3],[[19,28,22,32],[19,28,22,32],[23,28,26,31],[23,28,26,31],[19,28,22,32],[19,28,22,32]]],[[-9,4,-8],[18,2,16],[[0,31,16,33],[0,31,16,33],[0,34,18,50],[0,34,18,50],[0,28,18,30],[0,28,18,30]]],[[-7,6,-9],[14,4,14],[[0,15,14,19],[0,15,14,19],[0,0,14,14],[0,0,14,14],[0,15,14,19],[0,15,14,19]]],[[-10,6,-8],[3,7,16],[[0,20,16,27],[0,20,16,27],[47,22,50,38],[47,22,50,38],[35,6,38,13],[39,6,42,13]]],[[-11,13,-9],[4,2,17],[[35,0,52,2],[35,0,52,2],[30,0,34,17],[30,0,34,17],[35,3,39,5],[35,3,39,5]]],[[7,6,-8],[3,7,16],[[0,20,16,27],[0,20,16,27],[47,22,50,38],[47,22,50,38],[35,6,38,13],[39,6,42,13]]],[[7,13,-9],[4,2,17],[[35,0,52,2],[35,0,52,2],[30,0,34,17],[30,0,34,17],[35,3,39,5],[35,3,39,5]]],[[-7,6,5],[14,17,3],[[43,3,46,20],[43,3,46,20],[17,20,31,23],[17,20,31,23],[15,0,29,17],[15,0,29,17]]],[[-8,6,8],[16,17,1],[[63,3,64,20],[63,3,64,20],[20,39,36,40],[20,39,36,40],[47,3,63,20],[47,3,63,20]]],[[-8,15,6],[1,8,2],[[38,22,40,30],[38,22,40,30],[41,31,42,33],[41,31,42,33],[41,22,42,30],[41,22,42,30]]],[[7,15,6],[1,8,2],[[38,22,40,30],[38,22,40,30],[41,31,42,33],[41,31,42,33],[41,22,42,30],[41,22,42,30]]],[[-8,23,5],[16,1,4],[[37,39,41,40],[37,39,41,40],[20,34,36,38],[20,34,36,38],[20,39,36,40],[20,39,36,40]]],[[-5,24,6],[10,2,3],[[31,41,34,43],[31,41,34,43],[20,44,30,47],[20,44,30,47],[20,41,30,43],[20,41,30,43]]]];
  const lerp = (a, b, u) => a + (b - a) * u, sm = u => u * u * (3 - 2 * u);
  // transform del sillon en BBS (bloques): sube con rebote (back_out) en .2 s y se asienta en .5 s; el modelo ademas «pop» de escala (emote_aparicion)
  function pose(t) {
    let y, s = 1, rx = 0;
    if (t < .2) { const u = t / .2, c1 = 1.70158, c3 = c1 + 1, v = 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); y = lerp(-1.5625, .0625, v); }
    else if (t < .5) y = lerp(.0625, -.125, sm((t - .2) / .3)); else y = -.125;
    if (t < .5) { const k = [[0, .1], [.22, 1.1], [.36, .97], [.5, 1]]; for (let i = 0; i < 3; i++) if (t >= k[i][0] && t <= k[i + 1][0]) s = lerp(k[i][1], k[i + 1][1], (t - k[i][0]) / (k[i + 1][0] - k[i][0])); }
    if (t < .45) rx = -.2967 * Math.sin(Math.PI * Math.min(1, t / .45));
    return { y, s, rx };
  }

  // ================= AURA NEGRA =================
  // Estilo "AAA": la aura no es un cono ni humo encima, sino una piel de llamas oscuras PEGADA a la silueta del luchador
  // (una copia inflada de cada parte del cuerpo con un shader de ruido). De frente es transparente (fresnel), asi el personaje se ve
  // y la oscuridad se concentra en los bordes, con lenguas que suben. Detras, un halo violeta muy tenue. En el suelo, un charco
  // oscuro con un sello fino que aparece despacio; brasas pequenas y una sola onda de polvo oscuro al sentarse.
  const TX = {};
  function tex(nombre, dibujar, n = 128) {
    if (TX[nombre]) return TX[nombre];
    const c = document.createElement('canvas'); c.width = c.height = n; dibujar(c.getContext('2d'), n);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace || t.colorSpace; t.anisotropy = 4; return (TX[nombre] = t);
  }
  const texBrasa = () => tex('brasa', (g, n) => {
    const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    r.addColorStop(0, 'rgba(240,210,255,1)'); r.addColorStop(.18, 'rgba(170,90,255,.8)'); r.addColorStop(.5, 'rgba(90,20,170,.22)'); r.addColorStop(1, 'rgba(40,0,90,0)');
    g.fillStyle = r; g.fillRect(0, 0, n, n);
  }, 64);
  const texHumo = () => tex('humo2', (g, n) => {
    const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    r.addColorStop(0, 'rgba(8,2,16,.55)'); r.addColorStop(.55, 'rgba(8,2,16,.22)'); r.addColorStop(1, 'rgba(8,2,16,0)');
    g.fillStyle = r; g.fillRect(0, 0, n, n);
  }, 64);
  const texPiso = () => tex('piso2', (g, n) => {
    const c = n / 2, R = c - 8;
    const r = g.createRadialGradient(c, c, 0, c, c, c);                 // charco oscuro profundo
    r.addColorStop(0, 'rgba(4,0,12,.86)'); r.addColorStop(.52, 'rgba(10,2,24,.62)'); r.addColorStop(.82, 'rgba(24,4,52,.22)'); r.addColorStop(1, 'rgba(8,0,18,0)');
    g.fillStyle = r; g.fillRect(0, 0, n, n);
    g.lineCap = 'round';
    const linea = (al, w, blur, col = '195,125,255') => { g.strokeStyle = 'rgba(' + col + ',' + al + ')'; g.lineWidth = w; g.shadowColor = 'rgba(165,75,255,.95)'; g.shadowBlur = blur; };
    linea(.96, 5.2, 18, '220,160,255'); g.beginPath(); g.arc(c, c, R * .82, 0, Math.PI * 2); g.stroke();
    linea(.72, 2.8, 10, '180,105,255'); g.beginPath(); g.arc(c, c, R * .74, 0, Math.PI * 2); g.stroke();
    linea(.48, 2.2, 8, '150,80,255'); g.beginPath(); g.arc(c, c, R * .48, 0, Math.PI * 2); g.stroke();
    // marcas finas y glifos rúnicos entre los dos anillos
    linea(.82, 2.8, 10, '210,145,255');
    for (let i = 0; i < 48; i++) {
      const a = i * Math.PI / 24, l = i % 4 ? .032 : .064;
      g.beginPath(); g.moveTo(c + Math.cos(a) * R * .752, c + Math.sin(a) * R * .752);
      g.lineTo(c + Math.cos(a) * R * (.752 + l), c + Math.sin(a) * R * (.752 + l)); g.stroke();
    }
    // doble estrella hexagonal arcana
    linea(.55, 2.4, 8, '190,110,255');
    for (const o of [-Math.PI / 2, Math.PI / 6]) {
      g.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = o + i * 2 * Math.PI / 3, x = c + Math.cos(a) * R * .74, y = c + Math.sin(a) * R * .74;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    }
  }, 1024);
  const texPolvo = () => tex('polvo', (g, n) => {
    const c = n / 2, r = g.createRadialGradient(c, c, n * .30, c, c, c);
    r.addColorStop(0, 'rgba(6,0,12,0)'); r.addColorStop(.62, 'rgba(10,3,20,.55)'); r.addColorStop(.8, 'rgba(40,12,70,.35)'); r.addColorStop(1, 'rgba(10,3,20,0)');
    g.fillStyle = r; g.fillRect(0, 0, n, n);
  }, 128);

  const RUIDO = `
    float h31(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
      return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
  const VERT_PIEL = `uniform float uT, uK, uInf, uLame; varying vec3 vW; varying vec3 vN; ${RUIDO}
    void main(){
      vec3 d = normalize(position + vec3(1e-5));
      vec4 w = modelMatrix * vec4(position + d * uInf, 1.);
      vec3 nW = normalize(mat3(modelMatrix) * d);
      float n = vn(w.xyz * 3.2 + vec3(0., -uT * 2.4, 0.));
      float up = clamp(nW.y * .5 + .5, 0., 1.);
      w.xyz += nW * (n - .35) * .05 * uK;                    // la piel ondula
      w.y += up * up * n * uLame * uK;                       // y las caras de arriba se estiran hacia arriba como lenguas de fuego
      vW = w.xyz; vN = nW; gl_Position = projectionMatrix * viewMatrix * w;
    }`;
  const FRAG_PIEL = `uniform float uT, uK, uGlow; varying vec3 vW; varying vec3 vN; ${RUIDO}
    void main(){
      vec3 V = normalize(cameraPosition - vW);
      float nv = abs(dot(normalize(vN), V)), fr = 1. - nv;
      float n = vn(vW * vec3(5., 2.2, 5.) + vec3(0., -uT * 3.0, 0.)) * .6 + vn(vW * vec3(11., 5., 11.) + vec3(0., -uT * 4.6, 0.)) * .4;
      if (uGlow > .5) {                                       // halo violeta HDR detras de la silueta (caras traseras, mezcla aditiva)
        float g = pow(nv, 1.85) * smoothstep(.16, .78, n) * uK;
        gl_FragColor = vec4(vec3(.58, .18, 1.25) * g * 1.15, 1.);
        return;
      }
      float e = smoothstep(.18, .82, fr + (n - .48) * .92);   // llamas oscuras con filo violeta neon en los bordes
      vec3 col = mix(vec3(.012, .003, .03), vec3(.52, .14, .95), pow(fr, 3.6) * smoothstep(.38, .88, n));
      gl_FragColor = vec4(col, min(1., e * uK * .88));
    }`;

  // ================= PRESENCIA EN PANTALLA =================
  // Quien este cerca de alguien con el Aura (o uno mismo) siente la presion: los bordes de la pantalla se oscurecen con zarcillos
  // de humo violeta que se arrastran hacia adentro, la imagen pierde color y late como un corazon. Depende de la distancia
  // de la camara al que hace el emote; con varios Auras cerca manda el mas fuerte. Todo en DOM/CSS: no toca el render 3D.
  const PRES = { fuentes: new Map(), k: 0, el: null, cv: null, g: null, raf: 0, t0: 0, last: 0, zar: [] };
  function presMontar() {
    if (PRES.el || typeof document === 'undefined') return !!PRES.el;
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:1;opacity:0;transition:none';
    const vin = document.createElement('div');
    vin.style.cssText = 'position:absolute;inset:0;background:radial-gradient(ellipse 75% 70% at 50% 52%,rgba(0,0,0,0) 40%,rgba(22,4,44,.42) 72%,rgba(6,0,14,.88) 100%)';
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 180;
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;filter:blur(6px)';
    const brillo = document.createElement('canvas'); brillo.width = 320; brillo.height = 180;
    brillo.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;filter:blur(4px)';
    el.append(vin, cv, brillo);
    const lienzo = (typeof renderer !== 'undefined' && renderer && renderer.domElement) || document.querySelector('canvas');
    (lienzo && lienzo.parentNode ? lienzo.parentNode : document.body).insertBefore(el, lienzo ? lienzo.nextSibling : null);
    PRES.el = el; PRES.vin = vin; PRES.cv = cv; PRES.g = cv.getContext('2d'); PRES.gb = brillo.getContext('2d'); PRES.lienzo = lienzo;
    for (let i = 0; i < 18; i++) PRES.zar.push(nuevoZarcillo(Math.random()));
    return true;
  }
  function nuevoZarcillo(edad) {
    const lado = Math.floor(Math.random() * 4), u = Math.random();
    const x = lado === 0 ? u * 320 : lado === 1 ? 320 : lado === 2 ? u * 320 : 0, y = lado === 0 ? 0 : lado === 1 ? u * 180 : lado === 2 ? 180 : u * 180;
    return { x, y, ang: Math.atan2(90 - y, 160 - x) + (Math.random() - .5) * .9, vida: 2.4 + Math.random() * 2.2, edad: edad * 3, r: 9 + Math.random() * 14, ond: Math.random() * 6.28 };
  }
  function presTick(now) {
    PRES.raf = 0;
    const dt = Math.min(.05, PRES.last ? (now - PRES.last) / 1000 : .016); PRES.last = now;
    let obj = 0; for (const v of PRES.fuentes.values()) obj = Math.max(obj, v);
    PRES.k += (obj - PRES.k) * Math.min(1, dt * (obj > PRES.k ? 1.6 : 2.4));
    const k = PRES.k, T = now / 1000;
    if (!PRES.el) return;
    if (k < .004 && !PRES.fuentes.size) {
      PRES.el.style.opacity = 0; if (PRES.lienzo) PRES.lienzo.style.filter = ''; PRES.k = 0; PRES.last = 0; return;
    }
    // latido doble (lub-dub) cada 1.4 s
    const ph = (T % 1.41) / 1.41, lat = Math.exp(-Math.pow((ph - .06) / .035, 2)) + .6 * Math.exp(-Math.pow((ph - .2) / .04, 2));
    PRES.el.style.opacity = Math.min(1, k * (.9 + .1 * lat));
    PRES.vin.style.transform = 'scale(' + (1.04 - .05 * lat * k).toFixed(4) + ')';
    if (PRES.lienzo) PRES.lienzo.style.filter = 'saturate(' + (1 - .42 * k).toFixed(3) + ') contrast(' + (1 + .08 * k).toFixed(3) + ') brightness(' + (1 - .05 * k - .04 * lat * k).toFixed(3) + ')';
    // zarcillos afilados estilo anime que reptan desde los bordes (en lugar de círculos borrosos)
    const g = PRES.g, gb = PRES.gb;
    g.clearRect(0, 0, 320, 180);
    gb.clearRect(0, 0, 320, 180);
    for (let i = 0; i < PRES.zar.length; i++) {
      let z = PRES.zar[i]; z.edad += dt;
      if (z.edad >= z.vida) { z = PRES.zar[i] = nuevoZarcillo(0); }
      const u = z.edad / z.vida, alc = (14 + 34 * k) * Math.sin(Math.PI * Math.min(1, u * 1.25));
      const a = z.ang + Math.sin(T * 1.8 + z.ond) * .28;
      const px = z.x + Math.cos(a) * alc, py = z.y + Math.sin(a) * alc;
      const mx = (z.x + px) * .5 + Math.sin(T * 2.1 + z.ond) * 10, my = (z.y + py) * .5 + Math.cos(T * 1.9 + z.ond) * 10;
      const al = Math.sin(Math.PI * u) * k;
      const nx = -Math.sin(a) * (z.r * .45), ny = Math.cos(a) * (z.r * .45);
      // lengua de sombra afilada
      g.fillStyle = 'rgba(10,2,22,' + (.72 * al).toFixed(3) + ')';
      g.beginPath();
      g.moveTo(z.x - nx, z.y - ny);
      g.quadraticCurveTo(mx - nx * .4, my - ny * .4, px, py);
      g.quadraticCurveTo(mx + nx * .4, my + ny * .4, z.x + nx, z.y + ny);
      g.closePath(); g.fill();
      // filo eléctrico violeta en la punta del zarcillo
      gb.strokeStyle = 'rgba(168,85,247,' + (.55 * al * (.65 + .35 * lat)).toFixed(3) + ')';
      gb.lineWidth = 2.2; gb.lineCap = 'round';
      gb.beginPath(); gb.moveTo(z.x, z.y); gb.quadraticCurveTo(mx, my, px, py); gb.stroke();
    }
    PRES.raf = requestAnimationFrame(presTick);
  }
  function presFuente(a, v) {
    if (!presMontar()) return;
    if (v > 0) PRES.fuentes.set(a, v); else PRES.fuentes.delete(a);
    if (!PRES.raf && typeof requestAnimationFrame === 'function') PRES.raf = requestAnimationFrame(presTick);
  }
  function presCerca(f, kk) {
    const c = (typeof camera !== 'undefined' && camera) ? camera.position : null; if (!c) return 0;
    const d = Math.hypot(c.x - f.pos.x, c.y - (f.pos.y + 1), c.z - f.pos.z);
    const u = Math.min(1, Math.max(0, (17 - d) / 11));            // a 6 m o menos: completo; desde 17 m: nada
    return u * u * (3 - 2 * u) * kk;
  }

  // zarcillos oscuros en el suelo que salen del sello hacia afuera
  const VERT_PISO = `varying vec2 vU; void main(){ vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
  const FRAG_PISO = `uniform float uT, uK; varying vec2 vU;
    float h1(float n){ return fract(sin(n) * 43758.5453); }
    float vn1(float x){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h1(i), h1(i + 1.), f); }
    void main(){
      float r = length(vU), a = atan(vU.y, vU.x);
      float s = a * 2.86;                                       // 18 sectores
      float lin = vn1(s * 1.0 + 3.) * .6 + vn1(s * 2.3 + uT * .2) * .4;
      float largo = .32 + .5 * pow(lin, 2.2) * uK;
      float w = .05 + .12 * (1. - r / max(largo, .01));
      float zar = smoothstep(w, w * .3, abs(fract(s + (vn1(r * 5. - uT * .5 + floor(s) * 7.) - .5) * .9) - .5));
      float m = zar * smoothstep(largo, largo - .22, r) * smoothstep(.18, .28, r);
      float filo = m * smoothstep(largo - .12, largo - .02, r);
      vec3 col = mix(vec3(.02, .0, .04), vec3(.45, .14, .9), filo * (.6 + .4 * sin(uT * 2.2 + a * 3.)));
      gl_FragColor = vec4(col, m * .55 * uK);
    }`;
  const PARTES = ['torso', 'head', 'armL', 'armR', 'legL', 'legR'];
  function construirAura(f) {
    const T = THREE, grupo = new T.Group(), brasas = [], humo = [], piel = [];
    const mk = (glow, inf, lame) => new T.ShaderMaterial({
      vertexShader: VERT_PIEL, fragmentShader: FRAG_PIEL, transparent: true, depthWrite: false,
      side: glow ? T.BackSide : T.FrontSide, blending: glow ? T.AdditiveBlending : T.NormalBlending,
      uniforms: { uT: { value: 0 }, uK: { value: 0 }, uInf: { value: inf }, uLame: { value: lame }, uGlow: { value: glow ? 1 : 0 } }
    });
    const mPiel = mk(false, .07, .42), mHalo = mk(true, .14, .5);
    const m = f.model;
    if (m) for (const nm of PARTES) {
      const g = m[nm]; if (!g) continue;
      for (const c of [...g.children]) {
        if (!c.isMesh || !c.geometry || c.isSkinnedMesh || c.userData.auraPiel) continue;
        const mt = Array.isArray(c.material) ? c.material[0] : c.material;
        if (!mt || (m.mats && m.mats[0] && mt !== m.mats[0])) continue;      // solo la piel base (no el segundo capa, ni ojos, ni brillos)
        for (const [mat, ord] of [[mPiel, 7], [mHalo, 8]]) {
          const t = new T.Mesh(c.geometry, mat); t.position.copy(c.position); t.quaternion.copy(c.quaternion); t.scale.copy(c.scale);
          t.renderOrder = ord; t.frustumCulled = false; t.castShadow = false; t.userData.auraPiel = true; g.add(t); piel.push(t);
        }
      }
    }
    const sp = (m_, o) => { const s = new T.Sprite(m_.clone()); s.visible = false; s.renderOrder = o; grupo.add(s); return s; };
    const mB = new T.SpriteMaterial({ map: texBrasa(), transparent: true, depthWrite: false, blending: T.AdditiveBlending });
    const mH = new T.SpriteMaterial({ map: texHumo(), transparent: true, depthWrite: false });
    for (let i = 0; i < 28; i++) brasas.push({ s: sp(mB, 10), vida: 0, edad: 0 });
    for (let i = 0; i < 16; i++) humo.push({ s: sp(mH, 5), vida: 0, edad: 0 });
    const suelo = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: texPiso(), transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -2 }));
    suelo.rotation.x = -Math.PI / 2; suelo.position.y = .03; suelo.renderOrder = 2; grupo.add(suelo);
    // Segundo anillo arcano contrarrotatorio con mezcla aditiva (brillo neon violeta)
    const suelo2 = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: texPiso(), color: 0xc084fc, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0, polygonOffset: true, polygonOffsetFactor: -3 }));
    suelo2.rotation.x = -Math.PI / 2; suelo2.position.y = .038; suelo2.renderOrder = 3; grupo.add(suelo2);
    const zarc = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ vertexShader: VERT_PISO, fragmentShader: FRAG_PISO, transparent: true, depthWrite: false,
      uniforms: { uT: { value: 0 }, uK: { value: 0 } }, polygonOffset: true, polygonOffsetFactor: -4 }));
    zarc.rotation.x = -Math.PI / 2; zarc.position.y = .042; zarc.renderOrder = 2; grupo.add(zarc);
    const polvo = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: texPolvo(), transparent: true, depthWrite: false, opacity: 0 }));
    polvo.rotation.x = -Math.PI / 2; polvo.position.y = .05; polvo.renderOrder = 3; polvo.visible = false; grupo.add(polvo);
    // 2 espirales 3D de energia violeta subiendo alrededor del trono
    const helices = [];
    const mkHelix = (r0, r1, h, w) => {
      const seg = 36, pos = [], idx = [];
      for (let i = 0; i <= seg; i++) {
        const u = i / seg, ang = u * Math.PI * 3.2, rr = r0 + (r1 - r0) * u, ww = w * Math.sin(u * Math.PI);
        const cx = Math.cos(ang) * rr, cz = Math.sin(ang) * rr, cy = u * h;
        pos.push(cx, cy - ww * .5, cz, cx, cy + ww * .5, cz);
        if (i < seg) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx);
      const mat = new T.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending });
      const mesh = new T.Mesh(geo, mat); mesh.renderOrder = 6; grupo.add(mesh);
      return mesh;
    };
    helices.push(mkHelix(1.15, 1.95, 3.1, .22), mkHelix(1.55, .95, 2.7, .16));
    // 8 fragmentos de piedra/obsidiana levitando por la presion espiritual del trono
    const rocas = [];
    const rGeo = new T.DodecahedronGeometry(.14, 0);
    const rMat = new T.MeshLambertMaterial({ color: 0x1b122b, emissive: 0x581c87, emissiveIntensity: .65 });
    for (let i = 0; i < 8; i++) {
      const rm = new T.Mesh(rGeo, rMat);
      rm.visible = false; rm.castShadow = false; grupo.add(rm);
      rocas.push({ m: rm, a: (i / 8) * Math.PI * 2, r: 1.55 + (i % 3) * .42, h: .35 + (i % 4) * .42, sp: .35 + (i % 3) * .18, sc: .65 + (i % 3) * .35, ph: i * 1.1 });
    }
    return { grupo, brasas, humo, piel, mats: [mPiel, mHalo], suelo, suelo2, zarc, polvo, helices, rocas, rGeo, rMat, tPolvo: -1, accB: 0, accH: 0, accBolt: 0 };
  }
  function animarAura(A, f, t, dt) {
    const k = Math.min(1, Math.max(0, (t - .4) / 1.6)), kk = k * k * (3 - 2 * k);     // crece despacio desde que te sentas
    A.grupo.position.set(f.pos.x, f.pos.y, f.pos.z); A.kk = kk;
    const resp = 1 + .07 * Math.sin(t * 2.4) + .04 * Math.sin(t * 5.6);               // respira con fuerza
    for (const mt of A.mats) { mt.uniforms.uT.value = t; mt.uniforms.uK.value = kk * resp; }
    // suelo: doble sello arcano girando en direcciones opuestas
    A.suelo.scale.setScalar(.6 + 4.8 * kk); A.suelo.rotation.z = t * .15; A.suelo.material.opacity = kk * (.94 + .06 * Math.sin(t * 1.8));
    A.suelo2.scale.setScalar(.4 + 3.4 * kk); A.suelo2.rotation.z = -t * .32; A.suelo2.material.opacity = kk * (.42 + .18 * Math.sin(t * 3.2));
    A.zarc.scale.setScalar(8.4 * kk + .01); A.zarc.material.uniforms.uT.value = t; A.zarc.material.uniforms.uK.value = kk;
    // helices 3D girando y respirando alrededor del trono
    for (let i = 0; i < A.helices.length; i++) {
      const hx = A.helices[i];
      hx.rotation.y = (i === 0 ? 1 : -1.35) * t * 1.45 + i * 2.1;
      hx.scale.set(kk, kk * (.85 + .18 * Math.sin(t * 2.6 + i)), kk);
      hx.material.opacity = kk * (i === 0 ? .42 : .32);
    }
    // rocas levitando lentamente alrededor del sello
    for (const rc of A.rocas) {
      rc.m.visible = kk > .06;
      if (!rc.m.visible) continue;
      const ang = rc.a + t * rc.sp;
      rc.m.position.set(Math.cos(ang) * rc.r, rc.h * kk + Math.sin(t * 2.2 + rc.ph) * .18, Math.sin(ang) * rc.r);
      rc.m.rotation.set(t * .9 + rc.ph, t * 1.3, t * .7);
      rc.m.scale.setScalar(rc.sc * kk);
    }
    // onda de impacto oscura + estallido de chispas al sentarse
    if (A.tPolvo < 0 && t >= .42) {
      A.tPolvo = 0; A.polvo.visible = true;
      if (window.CF_RBX_EM) window.CF_RBX_EM.emit('emote_abyss', new THREE.Vector3(f.pos.x, f.pos.y + .45, f.pos.z), { scale: 1.35 });
    }
    if (A.tPolvo >= 0 && A.polvo.visible) {
      A.tPolvo += dt; const u = A.tPolvo / 1.4;
      if (u >= 1) A.polvo.visible = false;
      else { A.polvo.scale.setScalar(1 + 7.5 * (1 - Math.pow(1 - u, 3))); A.polvo.material.opacity = (1 - u) * (1 - u) * .92; }
    }
    // rayos Sakuga violetas y chispas periodicas alrededor del trono (usan bolt.png y star.png HD)
    A.accBolt += dt * kk;
    if (A.accBolt >= .52 && window.CF_RBX_EM) {
      A.accBolt = 0;
      const ang = Math.random() * 6.283, rr = .85 + Math.random() * 1.35;
      const bp = new THREE.Vector3(f.pos.x + Math.cos(ang) * rr, f.pos.y + .5 + Math.random() * 1.3, f.pos.z + Math.sin(ang) * rr);
      window.CF_RBX_EM.emit('elec', bp, { scale: .38, tint: [.68, .25, 1] });
    }
    // hilos de humo finos que se desprenden de hombros y cabeza
    A.accH += dt * 11 * kk;
    while (A.accH >= 1) { A.accH -= 1; const p = A.humo.find(x => x.vida <= 0); if (!p) break;
      Object.assign(p, { vida: 1.6 + Math.random() * .9, edad: 0, x: (Math.random() - .5) * .9, z: (Math.random() - .5) * .6, h: .9 + Math.random() * .9, vy: .55 + Math.random() * .5, dx: (Math.random() - .5) * .25, z0: .35 + Math.random() * .25, rot: Math.random() * 6.28 }); p.s.visible = true; }
    for (const p of A.humo) if (p.vida > 0) {
      p.edad += dt; const u = p.edad / p.vida; if (u >= 1) { p.vida = 0; p.s.visible = false; continue; }
      p.s.position.set(p.x + p.dx * p.edad, p.h + p.vy * p.edad, p.z); p.s.scale.set(p.z0 * (.7 + u), p.z0 * (1 + u * 1.6), 1);
      p.s.material.rotation = p.rot + p.edad * .3; p.s.material.opacity = Math.sin(Math.PI * u) * .75 * kk;
    }
    // brasas: pocas, chicas y lentas
    A.accB += dt * 12 * kk;
    while (A.accB >= 1) { A.accB -= 1; const p = A.brasas.find(x => x.vida <= 0); if (!p) break; const a = Math.random() * 6.283, r = .3 + Math.random() * .55;
      Object.assign(p, { vida: 1.6 + Math.random() * 1.4, edad: 0, a, r, h: .2 + Math.random() * 1.4, vy: .45 + Math.random() * .7, w: (Math.random() < .5 ? -1 : 1) * (.3 + Math.random() * .6), z: .05 + Math.random() * .06, fase: Math.random() * 6.28 }); p.s.visible = true; }
    for (const p of A.brasas) if (p.vida > 0) {
      p.edad += dt; const u = p.edad / p.vida; if (u >= 1) { p.vida = 0; p.s.visible = false; continue; }
      const a = p.a + p.w * p.edad;
      p.s.position.set(Math.cos(a) * p.r, p.h + p.vy * p.edad, Math.sin(a) * p.r); p.s.scale.setScalar(p.z * (1 - .5 * u));
      p.s.material.opacity = Math.sin(Math.PI * u) * (.6 + .4 * Math.sin(p.edad * 9 + p.fase)) * kk;
    }
  }
  function liberarAura(A) {
    if (A.grupo.parent) A.grupo.parent.remove(A.grupo);
    for (const t of A.piel) if (t.parent) t.parent.remove(t);
    for (const mt of A.mats) mt.dispose();
    for (const s of [...A.brasas, ...A.humo]) s.s.material.dispose();
    A.suelo.geometry.dispose(); A.suelo.material.dispose();
    if (A.suelo2) { A.suelo2.geometry.dispose(); A.suelo2.material.dispose(); }
    if (A.helices) for (const hx of A.helices) { hx.geometry.dispose(); hx.material.dispose(); }
    if (A.rGeo) A.rGeo.dispose(); if (A.rMat) A.rMat.dispose();
    A.zarc.geometry.dispose(); A.zarc.material.dispose(); A.polvo.geometry.dispose(); A.polvo.material.dispose();
  }
  function construir(A) {
    const T = THREE, grupo = new T.Group(), interior = new T.Group(); grupo.add(interior);
    const tex = new T.TextureLoader().load('emotes/aura/assets/sillon.png?v=1'); tex.magFilter = tex.minFilter = T.NearestFilter; tex.colorSpace = T.SRGBColorSpace || tex.colorSpace;
    const mat = new T.MeshLambertMaterial({ map: tex }), K = 1 / 16;
    for (const [f, sz, uv] of CUBOS) {
      const g = new T.BoxGeometry(sz[0] * K, sz[1] * K, sz[2] * K), uvA = g.attributes.uv;
      for (let c = 0; c < 6; c++) {
        const [u0, v0, u1, v1] = uv[c], q = [[u0, v1], [u1, v1], [u0, v0], [u1, v0]];   // esquina sup-izq, sup-der, inf-izq, inf-der (v hacia abajo en la imagen)
        for (let i = 0; i < 4; i++) uvA.setXY(c * 4 + i, q[i][0] / 64, 1 - q[i][1] / 64);
      }
      const m = new T.Mesh(g, mat); m.position.set((f[0] + sz[0] / 2) * K, (f[1] + sz[1] / 2) * K, (f[2] + sz[2] / 2) * K); m.castShadow = m.receiveShadow = true; interior.add(m);
    }
    return { grupo, interior, geos: interior.children.map(m => m.geometry), mat, tex };
  }
  CF_EMOTE.definir({
    id: 302, n: 'Aura', ico: '🪑', k: 300, clip: 'em_302', len: 5.3, dur: 3600, loop: true, exact: true,
    sound: 'emotes/aura/assets/musica.ogg?v=1',
    soundLoop: [3.42, 9.055],   // la cancion suena entera una vez y despues repite solo este tramo (sin la intro); el final ya viene fundido con el inicio del tramo
    onStart(f, a) {
      if (!f.pos) return;
      a.auraSilla = construir();
      const sc = (typeof scene !== 'undefined') ? scene : null; if (sc) sc.add(a.auraSilla.grupo);
      a.auraSilla.sc = sc;
      const au = a.auraNegra = construirAura(f); if (sc) sc.add(au.grupo);
    },
    onTick(f, a, t, dt) {
      const S = a.auraSilla; if (!S) return;
      if (a.auraNegra) { animarAura(a.auraNegra, f, t, dt); presFuente(a, presCerca(f, a.auraNegra.kk || 0)); }
      const p = pose(t);
      // sonidos del sillon: aparece (whoosh), cae al suelo (golpe) y el luchador se sienta (golpe suave del cojin)
      const pos = f.pos, z = S.sfx || (S.sfx = {});
      if (!z.a && t >= .02) { z.a = 1; sfx('an_swing_heavy', pos, .55); }
      if (!z.b && t >= .2) { z.b = 1; sfx('an_hit_mid', pos, .6); }
      if (!z.c && t >= .46) { z.c = 1; sfx('an_hit_light', pos, .7); sfx('an_body_fall', pos, .22); }
      S.grupo.position.set(f.pos.x, f.pos.y, f.pos.z); S.grupo.rotation.y = f.yaw + Math.PI;   // el sillon mira hacia donde mira el luchador (BBS mira a -Z, el juego a +Z)
      const o = window.__auraOff || {}; /* signo del desfase invertido a proposito: el sillon va DETRAS del luchador (probado en el juego) */ S.interior.position.set(o.x || 0, p.y + (o.y || 0), (o.z != null ? o.z : .53125)); S.interior.rotation.x = p.rx; S.interior.scale.setScalar(p.s);
    },
    onEnd(f, a) {
      if (a) presFuente(a, 0);
      if (a && a.auraNegra) { liberarAura(a.auraNegra); a.auraNegra = null; }
      const S = a && a.auraSilla; if (!S) return;
      if (S.sc) S.sc.remove(S.grupo);
      for (const g of S.geos) g.dispose(); S.mat.dispose(); S.tex.dispose(); a.auraSilla = null;
    },
  });
})();

/* ===== emotes/dare/emote.js ===== */
_curEmoteMeta = {"folder": "dare", "audio": "emotes/dare/assets/musica_gorillaz.ogg"};
/* Emote: Dare · carpeta: emotes/dare · id: 303 · hecho con tools/emote_rapido.py */
CF_EMOTE.definir({"id": 303, "n": "Dare", "ico": "😏", "k": 400, "clip": "em_303", "len": 23.5, "loop": true, "exact": true, "sound": "emotes/dare/assets/musica_variante.ogg?v=91b7f8", "vivo": 1.0, "soundPrivate": "dare", "pistas": [{"n": "Opción 1", "sound": "emotes/dare/assets/musica_gorillaz.ogg?v=1", "priv": "dare_original"}, {"n": "Opción 2", "sound": "emotes/dare/assets/musica_variante.ogg?v=91b7f8", "priv": "dare"}]});

/* ===== emotes/mini_auto/emote.js ===== */
_curEmoteMeta = {"folder": "mini_auto", "audio": "emotes/mini_auto/assets/musica.mp3"};
/* Emote: Mini Auto (Traversal estilo Fortnite) · id: 304 */
(function () {
  const TREE = {"n":"mini_auto","o":[0,0,0],"r":[0,0,0],"c":[],"s":[{"n":"chasis","o":[0,3.5,0],"r":[0,0,0],"c":[[-8,2.5,-12,8,3.8,12,0.0,3.15,0.0,0,0,0,[3,3,3,3,3,3]],[-9,3.5,-6,-7.2,9.2,7.5,-8.1,6.35,0.75,0,0,0,[2,2,2,2,2,2]],[7.2,3.5,-6,9,9.2,7.5,8.1,6.35,0.75,0,0,0,[2,2,2,2,2,2]],[-9.4,7.4,1.0,-9.0,8.1,3.2,-9.2,7.75,2.1,0,0,0,[4,4,4,4,4,4]],[9.0,7.4,1.0,9.4,8.1,3.2,9.2,7.75,2.1,0,0,0,[4,4,4,4,4,4]],[-8.8,3.5,-13.2,8.8,8.2,-5.8,0.0,5.85,-9.5,0,0,0,[0,0,1,0,0,0]],[-7.2,8.2,-12.4,7.2,9.5,-5.8,0.0,8.85,-9.1,0,0,0,[0,0,1,0,0,1]],[-5.5,4.2,-13.5,5.5,7.0,-13.0,0.0,5.6,-13.25,0,0,0,[11,11,11,11,11,11]],[-9.3,2.8,-14.0,9.3,4.4,-12.6,0.0,3.6,-13.3,0,0,0,[4,4,4,4,4,4]],[-2.6,3.1,-14.2,2.6,4.7,-13.9,0.0,3.9,-14.05,0,0,0,[13,13,13,13,13,13]],[-8.0,5.8,-13.6,-5.8,7.9,-13.0,-6.9,6.85,-13.3,0,0,0,[5,5,5,5,5,5]],[5.8,5.8,-13.6,8.0,7.9,-13.0,6.9,6.85,-13.3,0,0,0,[5,5,5,5,5,5]],[-8.6,4.8,-13.5,-7.2,5.6,-13.0,-7.9,5.2,-13.25,0,0,0,[7,7,7,7,7,7]],[7.2,4.8,-13.5,8.6,5.6,-13.0,7.9,5.2,-13.25,0,0,0,[7,7,7,7,7,7]],[-8.8,3.5,7.2,8.8,9.2,12.8,0.0,6.35,10.0,0,0,0,[0,0,1,0,0,0]],[-7.6,9.2,7.4,7.6,10.2,12.2,0.0,9.7,9.8,0,0,0,[0,0,1,0,0,0]],[-9.3,2.8,12.2,9.3,4.4,13.6,0.0,3.6,12.9,0,0,0,[4,4,4,4,4,4]],[-2.6,5.0,12.7,2.6,6.8,13.1,0.0,5.9,12.9,0,0,0,[13,13,13,13,13,13]],[-8.2,6.4,12.6,-5.4,8.3,13.2,-6.8,7.35,12.9,0,0,0,[6,6,6,6,6,6]],[5.4,6.4,12.6,8.2,8.3,13.2,6.8,7.35,12.9,0,0,0,[6,6,6,6,6,6]],[-5.8,10.0,10.2,-4.8,12.2,11.4,-5.3,11.1,10.8,0,0,0,[3,3,3,3,3,3]],[4.8,10.0,10.2,5.8,12.2,11.4,5.3,11.1,10.8,0,0,0,[3,3,3,3,3,3]],[-8.8,12.0,9.6,8.8,13.0,12.4,0.0,12.5,11.0,0,0,0,[0,0,1,0,0,0]],[-9.2,11.4,9.4,-8.6,13.5,12.6,-8.9,12.45,11.0,0,0,0,[15,15,15,15,15,15]],[8.6,11.4,9.4,9.2,13.5,12.6,8.9,12.45,11.0,0,0,0,[15,15,15,15,15,15]],[-9.8,7.2,-11.5,-8.5,8.4,-4.5,-9.15,7.8,-8.0,0,0,0,[15,15,15,15,15,15]],[8.5,7.2,-11.5,9.8,8.4,-4.5,9.15,7.8,-8.0,0,0,0,[15,15,15,15,15,15]],[-9.8,7.2,4.0,-8.5,8.4,11.0,-9.15,7.8,7.5,0,0,0,[15,15,15,15,15,15]],[8.5,7.2,4.0,9.8,8.4,11.0,9.15,7.8,7.5,0,0,0,[15,15,15,15,15,15]],[-7.4,9.4,-6.2,7.4,14.4,-5.5,0,9.4,-5.8,26,0,0,[10,10,10,10,10,10]],[-8.4,9.2,-6.3,-7.4,14.8,-5.3,0,9.4,-5.8,26,0,0,[3,3,3,3,3,3]],[7.4,9.2,-6.3,8.4,14.8,-5.3,0,9.4,-5.8,26,0,0,[3,3,3,3,3,3]],[-8.4,14.3,-6.3,8.4,15.2,-5.3,0,9.4,-5.8,26,0,0,[0,0,0,0,0,0]],[-10.6,9.2,-5.6,-8.8,10.6,-4.4,-9.7,9.9,-5.0,0,0,0,[0,0,0,0,10,0]],[8.8,9.2,-5.6,10.6,10.6,-4.4,9.7,9.9,-5.0,0,0,0,[0,0,0,0,10,0]],[-7.2,6.2,-6.2,7.2,9.2,-3.4,0.0,7.7,-4.8,0,0,0,[12,12,12,12,12,12]],[-5.8,3.8,-1.0,5.8,5.4,6.2,0.0,4.6,2.6,0,0,0,[14,14,14,14,14,14]],[-5.8,5.2,4.8,5.8,12.2,6.8,0,5.2,5.8,-12,0,0,[14,14,14,14,14,14]],[-3.6,12.0,5.2,3.6,14.2,7.0,0,5.2,5.8,-12,0,0,[14,14,14,14,14,14]]],"s":[{"n":"volante","o":[0,9.8,-2.6],"r":[25,0,0],"c":[[-0.7,8.6,-4.2,0.7,9.8,-2.2,0,9.8,-2.6,-28,0,0,[3,3,3,3,3,3]],[-2.6,11.4,-2.9,2.6,12.3,-2.0,0,9.8,-2.6,0,0,0,[3,3,3,3,3,3]],[-2.6,7.6,-2.9,2.6,8.5,-2.0,0,9.8,-2.6,0,0,0,[3,3,3,3,3,3]],[-2.8,8.2,-2.9,-1.9,11.7,-2.0,0,9.8,-2.6,0,0,0,[3,3,3,3,3,3]],[1.9,8.2,-2.9,2.8,11.7,-2.0,0,9.8,-2.6,0,0,0,[3,3,3,3,3,3]],[-1.8,9.3,-2.8,1.8,10.3,-2.1,0,9.8,-2.6,0,0,0,[0,0,0,0,0,0]]],"s":[]},{"n":"escape","o":[4.8,3.2,13.0],"r":[0,0,0],"c":[[4.0,2.4,12.2,5.8,4.0,14.4,4.8,3.2,13.0,0,0,0,[4,4,4,4,4,4]],[-5.8,2.4,12.2,-4.0,4.0,14.4,4.8,3.2,13.0,0,0,0,[4,4,4,4,4,4]]],"s":[]}]},{"n":"rueda_fi","o":[-9.2,3.4,-8.2],"r":[0,0,0],"c":[[-10.9,0.0,-11.6,-7.5,6.8,-4.8,-9.2,3.4,-8.2,0,0,0,[9,9,8,8,8,8]],[-11.1,1.3,-10.3,-7.8,5.5,-6.1,-9.2,3.4,-8.2,0,0,0,[9,9,9,9,9,9]]],"s":[]},{"n":"rueda_fd","o":[9.2,3.4,-8.2],"r":[0,0,0],"c":[[7.5,0.0,-11.6,10.9,6.8,-4.8,9.2,3.4,-8.2,0,0,0,[9,9,8,8,8,8]],[7.8,1.3,-10.3,11.1,5.5,-6.1,9.2,3.4,-8.2,0,0,0,[9,9,9,9,9,9]]],"s":[]},{"n":"rueda_ti","o":[-9.2,3.4,7.6],"r":[0,0,0],"c":[[-10.9,0.0,4.2,-7.5,6.8,11.0,-9.2,3.4,7.6,0,0,0,[9,9,8,8,8,8]],[-11.1,1.3,5.5,-7.8,5.5,9.7,-9.2,3.4,7.6,0,0,0,[9,9,9,9,9,9]]],"s":[]},{"n":"rueda_td","o":[9.2,3.4,7.6],"r":[0,0,0],"c":[[7.5,0.0,4.2,10.9,6.8,11.0,9.2,3.4,7.6,0,0,0,[9,9,8,8,8,8]],[7.8,1.3,5.5,11.1,5.5,9.7,9.2,3.4,7.6,0,0,0,[9,9,9,9,9,9]]],"s":[]}]};
  const TEX_URL = 'emotes/mini_auto/assets/texture.png?v=1';
  let sharedTex = null, sharedMat = null;

  function getMat() {
    if (sharedMat) return sharedMat;
    sharedTex = new THREE.TextureLoader().load(TEX_URL);
    sharedTex.magFilter = THREE.NearestFilter;
    sharedTex.minFilter = THREE.NearestFilter;
    if ('colorSpace' in sharedTex) sharedTex.colorSpace = THREE.SRGBColorSpace;
    else sharedTex.encoding = THREE.sRGBEncoding;
    sharedMat = new THREE.MeshStandardMaterial({
      map: sharedTex,
      roughness: 0.55,
      metalness: 0.12,
      transparent: true,
      alphaTest: 0.08,
    });
    return sharedMat;
  }

  function buildMiniCar() {
    const mat = getMat();
    const parts = Object.create(null);
    const disposables = [];
    const DEG = Math.PI / 180;

    function buildNode(node, parentPivot) {
      const grp = new THREE.Group();
      const ox = node.o[0] * PX, oy = node.o[1] * PX, oz = node.o[2] * PX;
      grp.position.set(ox - parentPivot[0], oy - parentPivot[1], oz - parentPivot[2]);
      grp.rotation.order = 'ZYX';
      grp.rotation.set(node.r[0] * DEG, node.r[1] * DEG, node.r[2] * DEG);
      parts[node.n] = grp;

      for (const c of node.c) {
        const sx = Math.max(0.01, (c[3] - c[0]) * PX);
        const sy = Math.max(0.01, (c[4] - c[1]) * PX);
        const sz = Math.max(0.01, (c[5] - c[2]) * PX);
        const geo = new THREE.BoxGeometry(sx, sy, sz);
        const uvAttr = geo.attributes.uv;
        const tiles = c[12];
        for (let fi = 0; fi < 6; fi++) {
          const ti = tiles[fi];
          const gx = ti & 7, gy = ti >> 3;
          const ua = (gx * 16 + 0.5) / 128, ub = (gx * 16 + 15.5) / 128;
          const vb = 1 - (gy * 16 + 0.5) / 128, va = 1 - (gy * 16 + 15.5) / 128;
          const base = fi * 4;
          uvAttr.setXY(base + 0, ua, vb);
          uvAttr.setXY(base + 1, ub, vb);
          uvAttr.setXY(base + 2, ua, va);
          uvAttr.setXY(base + 3, ub, va);
        }
        uvAttr.needsUpdate = true;
        disposables.push(geo);

        const mesh = new THREE.Mesh(geo, mat);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const cx = ((c[0] + c[3]) * 0.5) * PX;
        const cy = ((c[1] + c[4]) * 0.5) * PX;
        const cz = ((c[2] + c[5]) * 0.5) * PX;
        const rx = c[9] * DEG, ry = c[10] * DEG, rz = c[11] * DEG;
        if (rx || ry || rz) {
          const piv = new THREE.Group();
          const pox = c[6] * PX, poy = c[7] * PX, poz = c[8] * PX;
          piv.position.set(pox - ox, poy - oy, poz - oz);
          piv.rotation.order = 'ZYX';
          piv.rotation.set(rx, ry, rz);
          mesh.position.set(cx - pox, cy - poy, cz - poz);
          piv.add(mesh);
          grp.add(piv);
        } else {
          mesh.position.set(cx - ox, cy - oy, cz - oz);
          grp.add(mesh);
        }
      }

      for (const s of node.s) grp.add(buildNode(s, [ox, oy, oz]));
      return grp;
    }

    const root = new THREE.Group();
    const carTree = buildNode(TREE, [0, 0, 0]);
    // En el .bbmodel el frente es -Z; en CalFight el frente del personaje es +Z -> rotar 180° en Y
    carTree.rotation.y = Math.PI;
    root.add(carTree);
    return { root, parts, disposables };
  }

  // Pose base sentado conduciendo con rebote alegre al ritmo de la música (ciclo 1.0s)
  const DRIVE_SEQ = kf(2.0, .25, i => {
    const b = i % 2 === 0 ? 1 : -1;
    return {
      by: -4.2 + (b > 0 ? .28 : -.12),
      tx: .06 + b * .03,
      ty: b * .04,
      hx: .04 - b * .05,
      hy: b * .06,
      hz: b * .05,
      alx: -1.16 + b * .04,
      arx: -1.16 - b * .04,
      alz: .20,
      arz: -.20,
      aly: -.18,
      ary: .18,
      llx: -1.36,
      lrx: -1.36,
      llz: -.10,
      lrz: .10,
    };
  });

  CF_EMOTE.definir({
    id: 304,
    n: 'Mini Auto',
    ico: '🚗',
    k: 0,
    dur: 2.0,
    loop: true,
    drive: true,
    sound: 'emotes/mini_auto/assets/musica.mp3?v=1',
    seq: DRIVE_SEQ,
    onStart(f, a) {
      if (!f || !f.model || !f.model.root) return;
      const car = buildMiniCar();
      f.model.root.add(car.root);
      a._car = car;
      a._steer = 0;
      a._wheelRot = 0;
      a._puffT = 0;
      a._baseChasisY = car.parts.chasis ? car.parts.chasis.position.y : 0;
    },
    onTick(f, a, t, dt) {
      let steerIn = 0, spd = 5.6;
      if (f.isPlayer && !f.remote) {
        const c = playerCtl();
        steerIn = clamp(c.mx || 0, -1, 1);
        // Siempre avanza naturalmente hacia adelante; W acelera un poco, S frena suavemente sin detenerse
        if (c.mz < -0.15) spd = 7.4;
        else if (c.mz > 0.15) spd = 3.2;
        if (Math.abs(steerIn) > 0.05) f.yaw -= steerIn * 2.25 * dt;
        const F = fwd(f.yaw);
        f.vel.x = F.x * spd;
        f.vel.z = F.z * spd;
      } else if (f.remote) {
        spd = Math.max(3.5, Math.hypot(f.vel ? f.vel.x : 0, f.vel ? f.vel.z : 0));
      }

      a._steer = (a._steer || 0) + (steerIn - (a._steer || 0)) * Math.min(1, dt * 10);
      a._wheelRot = (a._wheelRot || 0) + spd * dt * 4.2;

      const car = a._car;
      if (!car) return;
      const P = car.parts;
      const bounce = Math.abs(Math.sin(t * 7.8)) * 0.055;
      if (P.chasis) {
        P.chasis.position.y = (a._baseChasisY || 0) + bounce;
        P.chasis.rotation.z = -a._steer * 0.10 + Math.sin(t * 7.8) * 0.025;
        P.chasis.rotation.x = Math.sin(t * 15.6) * 0.022;
      }
      if (P.volante) {
        P.volante.rotation.z = -a._steer * 0.55 + Math.sin(t * 3.9) * 0.08;
      }
      if (P.escape) {
        P.escape.rotation.x = Math.sin(t * 32) * 0.08;
      }
      for (const wn of ['rueda_fi', 'rueda_fd', 'rueda_ti', 'rueda_td']) {
        if (!P[wn]) continue;
        P[wn].rotation.x = -a._wheelRot;
        if (wn === 'rueda_fi' || wn === 'rueda_fd') P[wn].rotation.y = -a._steer * 0.42;
      }

      // Pequeñas nubecitas de humo desde los escapes traseros
      a._puffT = (a._puffT || 0) + dt;
      if (a._puffT >= 0.18 && f.pos) {
        a._puffT = 0;
        const F = fwd(f.yaw), R = rightOf(f.yaw);
        const side = (Math.floor(t * 6) % 2 === 0) ? 0.28 : -0.28;
        const ex = new V3(
          f.pos.x - F.x * 0.92 + R.x * side,
          f.pos.y + 0.22,
          f.pos.z - F.z * 0.92 + R.z * side
        );
        burst(ex, 2, '#e6eef8', 1.4, 0.08, 0.35, 0.55);
      }
    },
    onEnd(f, a) {
      if (a && a._car) {
        if (a._car.root && a._car.root.parent) a._car.root.parent.remove(a._car.root);
        for (const g of a._car.disposables) try { g.dispose(); } catch (e) {}
        a._car = null;
      }
    },
  });
})();

  }
});
