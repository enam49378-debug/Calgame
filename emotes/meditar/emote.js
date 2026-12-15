/* Emote: Meditar · id: 5 */
CF_EMOTE.definir({ id: 5, n: 'Meditar', ico: '', k: 8, dur: 3.8, seq: (() => { const M = { ix: .1, tx: .05, hx: .05, alx: -.9, alz: .95, arx: -.9, arz: -.95, llx: -1.5, lrx: -1.5, llz: .55, lrz: -.55 }; const o = [[.35, Object.assign({}, M, { by: -5, ix: .25, alx: -.5, arx: -.5 })], [.75, Object.assign({}, M, { by: -9.2 })]];
  for (let i = 0; i < 4; i++) { o.push([+(1.1 + i * .66).toFixed(3), Object.assign({}, M, { by: -8.8, hx: -.05, tx: 0, alz: 1.0, arz: -1.0 })]); o.push([+(1.43 + i * .66).toFixed(3), Object.assign({}, M, { by: -9.3, hx: .1, tx: .08 })]); }
  return o.concat([[3.8, REST]]); })(), fx: 'aura' });
