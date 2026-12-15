/* Emote: Risa · id: 2 */
CF_EMOTE.definir({ id: 2, n: 'Risa', ico: '', k: 0, dur: 2.4, seq: (() => { const o = [[.14, { by: -1.2, hx: .15, ix: .06 }], [.34, { ix: -.24, tx: -.32, hx: -.62, by: -.5, alx: -1.05, alz: -.55, arx: -1.05, arz: .55, llx: -.15, lrx: .18 }]];
  for (let i = 0; i < 7; i++) o.push([+(.44 + i * .1).toFixed(3), { ix: -.22, tx: i % 2 ? -.34 : -.26, hx: i % 2 ? -.66 : -.5, by: i % 2 ? -1.3 : -.6, alx: -1.0, alz: -.5, arx: -1.0, arz: .5, hz: i % 3 ? .06 : -.06, llx: -.15, lrx: .18 }]);
  o.push([1.25, { ix: .38, tx: .32, hx: .15, by: -2.4, alx: -.5, alz: .1, arx: -.2, arz: .15, llx: -.35, lrx: .25 }]);
  for (let i = 0; i < 6; i++) o.push([+(1.38 + i * .13).toFixed(3), { ix: .36, tx: i % 2 ? .38 : .28, hx: i % 2 ? .25 : .05, hy: i % 2 ? .12 : -.08, by: i % 2 ? -2.7 : -2.1, alx: -.5, alz: .1, arx: i % 2 ? -.95 : -.12, arz: .2, llx: -.35, lrx: .25 }]);
  return o.concat([[2.18, { ix: .05, tx: .05, hx: -.2, by: -.8, alx: -.2, arx: -.2 }], [2.4, REST]]); })() });
