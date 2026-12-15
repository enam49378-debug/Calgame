/* Emote: Facepalm · id: 9 */
CF_EMOTE.definir({ id: 9, n: 'Facepalm', ico: '', k: 28, dur: 2.6, seq: (() => { const B = { ix: .1, tx: .12, hx: .55, by: -1, arx: -2.5, arz: -.12, alx: -.15, alz: .62, llx: -.1, lrx: .12 }; const o = [[.18, { arx: -1.1, arz: -.25, hx: -.12, by: -.4, alz: .35 }], [.3, Object.assign({}, B, { arx: -2.7, hx: .2, ix: -.04, by: -.5 })], [.42, Object.assign({}, B, { hx: .7, by: -1.4 })], [.6, B]];
  for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; o.push([+(.95 + i * .32).toFixed(3), Object.assign({}, B, { hy: .32 * s, hz: -.05 * s, ty: .08 * s })]); }
  return o.concat([[2.15, Object.assign({}, B, { hx: .35, ix: .02, by: -1.6, tx: -.05 })], [2.38, { arx: -.4, arz: -.1, alz: .3, by: -.6, hx: .2 }], [2.6, REST]]); })() });
