// GENERADO por tools/actualizar_emotes.py · NO editar a mano
// Cada emote vive en emotes/<nombre>/emote.js (con animacion.json y assets/<cancion> opcionales).
(window.CF_EMOTE_MODULES = window.CF_EMOTE_MODULES || []).push(function (A) {
  with (A) {
    let _curEmoteMeta = null;
    const CF_EMOTE = { definir(def) { _REG_EMOTE(def, _curEmoteMeta); } };

/* ===== emotes/saludo/emote.js ===== */
_curEmoteMeta = {"folder": "saludo", "audio": null};
/* Emote: Saludo · id: 0 */
CF_EMOTE.definir({ id: 0, n: 'Saludo', ico: '', k: 0, dur: 2.6, seq: [[.25, { hy: .25, alx: -.3, alz: .3, arx: -2.55, arz: -.5, llx: -.1, lrx: .1, by: -.6 }], ...kf(2.3, .28, i => ({ hy: .25, alx: -.3, alz: .3, arx: -2.55, arz: i % 2 ? -.95 : -.15, llx: -.1, lrx: .1, by: -.6 })), [2.6, REST]] });

/* ===== emotes/baile/emote.js ===== */
_curEmoteMeta = {"folder": "baile", "audio": null};
/* Emote: Baile · id: 1 */
CF_EMOTE.definir({ id: 1, n: 'Baile', ico: '', k: 0, dur: 3.4, seq: kf(3.4, .4, i => { const s = i % 2 ? 1 : -1; return { ix: .08, tx: .1 * s, ty: .55 * s, hy: -.3 * s, hx: .1, by: i % 2 ? -3 : -1.2, alx: s > 0 ? -2.7 : -.5, alz: .4, arx: s > 0 ? -.5 : -2.7, arz: -.4, llx: s > 0 ? -.5 : .1, lrx: s > 0 ? .1 : -.5, llz: .2 * s, lrz: .2 * s }; }).concat([[3.4, REST]]) });

/* ===== emotes/risa/emote.js ===== */
_curEmoteMeta = {"folder": "risa", "audio": null};
/* Emote: Risa · id: 2 */
CF_EMOTE.definir({ id: 2, n: 'Risa', ico: '', k: 0, dur: 2.4, seq: kf(2.2, .14, i => ({ ix: -.18, tx: -.28, hx: -.55, by: i % 2 ? -2.4 : -1, alx: -1.0, alz: -.5, arx: -1.0, arz: .5, llx: -.15, lrx: .15 })).concat([[2.4, REST]]) });

/* ===== emotes/flexion_de_poder/emote.js ===== */
_curEmoteMeta = {"folder": "flexion_de_poder", "audio": null};
/* Emote: Flexión de poder · id: 3 */
CF_EMOTE.definir({ id: 3, n: 'Flexión de poder', ico: '', k: 3, dur: 2.8, seq: [[.35, { by: -2, tx: -.15, alx: -.9, alz: 1.1, arx: -.9, arz: -1.1, llz: .3, lrz: -.3 }], ...kf(2.5, .3, i => ({ by: i % 2 ? -3 : -2, tx: -.15, ix: .05, alx: -.9, alz: 1.1, arx: -.9, arz: -1.1, llz: .3, lrz: -.3, hx: .05 })), [2.8, REST]] });

/* ===== emotes/reverencia/emote.js ===== */
_curEmoteMeta = {"folder": "reverencia", "audio": null};
/* Emote: Reverencia · id: 4 */
CF_EMOTE.definir({ id: 4, n: 'Reverencia', ico: '', k: 5, dur: 2.4, seq: [[.55, { ix: 1.15, tx: .5, hx: .25, by: -3, alx: .3, alz: .2, arx: .3, arz: -.2, llx: -.2, lrx: -.2 }], [1.7, { ix: 1.15, tx: .5, hx: .25, by: -3, alx: .3, alz: .2, arx: .3, arz: -.2, llx: -.2, lrx: -.2 }], [2.4, REST]] });

/* ===== emotes/meditar/emote.js ===== */
_curEmoteMeta = {"folder": "meditar", "audio": null};
/* Emote: Meditar · id: 5 */
CF_EMOTE.definir({ id: 5, n: 'Meditar', ico: '', k: 8, dur: 3.8, seq: [[.7, { by: -9, ix: .1, tx: .05, hx: .05, alx: -.9, alz: .95, arx: -.9, arz: -.95, llx: -1.5, lrx: -1.5, llz: .55, lrz: -.55 }], ...kf(3.4, .8, i => ({ by: i % 2 ? -9.6 : -9, ix: .1, tx: .05, hx: .05, alx: -.9, alz: .95, arx: -.9, arz: -.95, llx: -1.5, lrx: -1.5, llz: .55, lrz: -.55 })), [3.8, REST]], fx: 'aura' });

/* ===== emotes/karate/emote.js ===== */
_curEmoteMeta = {"folder": "karate", "audio": null};
/* Emote: Karate · id: 6 */
CF_EMOTE.definir({ id: 6, n: 'Karate', ico: '', k: 12, dur: 3.2, seq: kf(3.0, .3, i => ({ by: -4, ix: .1, tx: .15, ty: i % 2 ? .5 : -.5, hy: i % 2 ? -.4 : .4, alx: i % 2 ? -1.57 : -.9, alz: .1, arx: i % 2 ? -.9 : -1.57, arz: -.1, llx: -.7, lrx: .5, llz: .35, lrz: -.35 })).concat([[3.2, REST]]) });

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
CF_EMOTE.definir({ id: 9, n: 'Facepalm', ico: '', k: 28, dur: 2.6, seq: [[.35, { ix: .08, tx: .1, hx: .55, by: -1, arx: -2.5, arz: -.1, alx: -.5, alz: .2, llx: -.1, lrx: .1 }], ...kf(2.2, .26, i => ({ ix: .08, tx: .1, hx: .55, hy: i % 2 ? .35 : -.35, by: -1, arx: -2.5, arz: -.1, alx: -.5, alz: .2, llx: -.1, lrx: .1 })), [2.6, REST]] });

/* ===== emotes/victoria/emote.js ===== */
_curEmoteMeta = {"folder": "victoria", "audio": null};
/* Emote: Victoria · id: 10 */
CF_EMOTE.definir({ id: 10, n: 'Victoria', ico: '', k: 35, dur: 3.0, seq: kf(2.8, .3, i => ({ by: i % 2 ? -.5 : -3, hx: -.2, alx: -2.95, alz: .5, arx: -2.95, arz: -.5, llx: i % 2 ? -.1 : -.5, lrx: i % 2 ? -.1 : -.5 })).concat([[3.0, REST]]), fx: 'confetti' });

/* ===== emotes/moonwalk/emote.js ===== */
_curEmoteMeta = {"folder": "moonwalk", "audio": null};
/* Emote: Moonwalk · id: 11 */
CF_EMOTE.definir({ id: 11, n: 'Moonwalk', ico: '', k: 45, dur: 3.0, moon: true, seq: kf(2.8, .22, i => ({ ix: -.05, tx: -.1, by: -1, alx: i % 2 ? -.6 : -1.2, arx: i % 2 ? -1.2 : -.6, alz: .3, arz: -.3, llx: i % 2 ? .35 : -.35, lrx: i % 2 ? -.35 : .35 })).concat([[3.0, REST]]) });

/* ===== emotes/llorar/emote.js ===== */
_curEmoteMeta = {"folder": "llorar", "audio": null};
/* Emote: Llorar · id: 12 */
CF_EMOTE.definir({ id: 12, n: 'Llorar', ico: '', k: 60, dur: 3.0, seq: [[.3, { ix: .15, tx: .3, hx: .8, by: -2, alx: -2.35, alz: .35, arx: -2.35, arz: -.35, llx: -.2, lrx: .1 }], ...kf(2.7, .12, i => ({ ix: .15, tx: i % 2 ? .36 : .26, hx: .8, by: i % 2 ? -2.5 : -1.7, alx: -2.35, alz: .35, arx: -2.35, arz: -.35, llx: -.2, lrx: .1 })), [3.0, REST]] });

/* ===== emotes/pose_final/emote.js ===== */
_curEmoteMeta = {"folder": "pose_final", "audio": null};
/* Emote: Pose final · id: 13 */
CF_EMOTE.definir({ id: 13, n: 'Pose final', ico: '', k: 80, dur: 3.4, seq: [[.3, { ix: -.12, tx: -.25, hx: -.3, ty: .5, hy: -.5, by: -2, alx: -2.9, alz: .1, arx: .4, arz: -.9, llx: -.4, lrx: .3, llz: .3, lrz: -.1 }], [3.0, { ix: -.12, tx: -.25, hx: -.3, ty: .5, hy: -.5, by: -2.4, alx: -2.9, alz: .1, arx: .4, arz: -.9, llx: -.4, lrx: .3, llz: .3, lrz: -.1 }], [3.4, REST]], fx: 'fire' });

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
  k: 0,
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
CF_EMOTE.definir({"id": 301, "n": "Wait", "ico": "⏳", "k": 0, "clip": "em_301", "len": 7.6, "loop": true, "exact": true, "sound": "emotes/wait/assets/musica.ogg"});

  }
});
