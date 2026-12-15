/* Emote: Pose final · id: 13 */
CF_EMOTE.definir({ id: 13, n: 'Pose final', ico: '', k: 80, dur: 3.4, seq: (() => { const P = { ix: -.12, tx: -.25, hx: -.3, ty: .5, hy: -.5, by: -2, alx: -2.9, alz: .1, arx: .4, arz: -.9, llx: -.4, lrx: .3, llz: .3, lrz: -.1 }; const o = [[.15, { by: -1.2, ty: -.6, hy: .3, alx: -.5, arx: -.3, arz: -.3 }], [.38, Object.assign({}, P, { ty: .7, hy: -.7, by: -1.4, alx: -3.05 })], [.55, Object.assign({}, P, { by: -2.3 })]];
  for (let i = 0; i < 5; i++) o.push([+(.95 + i * .42).toFixed(3), Object.assign({}, P, { by: i % 2 ? -2.0 : -2.35, hx: i % 2 ? -.3 : -.26, alz: i % 2 ? .1 : .14 })]);
  return o.concat([[3.08, P], [3.4, REST]]); })(), fx: 'fire' });
