/* Emote: Victoria · id: 10 */
CF_EMOTE.definir({ id: 10, n: 'Victoria', ico: '', k: 35, dur: 3.0, seq: kf(2.8, .3, i => ({ by: i % 2 ? -.5 : -3, hx: -.2, alx: -2.95, alz: .5, arx: -2.95, arz: -.5, llx: i % 2 ? -.1 : -.5, lrx: i % 2 ? -.1 : -.5 })).concat([[3.0, REST]]), fx: 'confetti' });
