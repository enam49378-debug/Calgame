/* Emote: Moonwalk · id: 11 */
CF_EMOTE.definir({ id: 11, n: 'Moonwalk', ico: '', k: 45, dur: 3.0, moon: true, seq: kf(2.8, .22, i => ({ ix: -.05, tx: -.1, by: -1, alx: i % 2 ? -.6 : -1.2, arx: i % 2 ? -1.2 : -.6, alz: .3, arz: -.3, llx: i % 2 ? .35 : -.35, lrx: i % 2 ? -.35 : .35 })).concat([[3.0, REST]]) });
