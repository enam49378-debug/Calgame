/* Emote: Karate · id: 6 */
CF_EMOTE.definir({ id: 6, n: 'Karate', ico: '', k: 12, dur: 3.2, seq: (() => { const G0 = { by: -4, ix: .1, tx: .15, alx: -1.3, alz: .15, arx: -1.0, arz: -.15, llx: -.7, lrx: .5, llz: .35, lrz: -.35, hx: .05 }; const o = [[.25, Object.assign({}, G0, { by: -4.6 })]];
  [[.5, 1], [.9, -1], [1.3, 1], [1.62, -1]].forEach(([t, s]) => { o.push([t, Object.assign({}, G0, { ty: .55 * s, hy: -.4 * s, alx: s > 0 ? -1.6 : -.7, alz: s > 0 ? .02 : .2, arx: s > 0 ? -.7 : -1.6, arz: s > 0 ? -.2 : -.02, by: -4.3 })]); o.push([+(t + .22).toFixed(3), Object.assign({}, G0, { ty: .2 * s })]); });
  o.push([2.05, Object.assign({}, G0, { by: -2, ix: -.15, ty: -.3, lrx: -1.6, lrz: -.1, llx: .1, alx: -1.0, arx: -.5, hx: -.1 })], [2.3, Object.assign({}, G0, { by: -1.5, ix: -.2, ty: -.35, lrx: -1.75, llx: .15, alx: -1.1, arx: -.5 })], [2.55, G0]);
  return o.concat([[2.85, { by: -.6, ix: .45, hx: .3, alx: -.15, alz: .1, arx: -.15, arz: -.1 }], [3.2, REST]]); })() });
