/* Emote: Saludo · id: 0 */
CF_EMOTE.definir({ id: 0, n: 'Saludo', ico: '', k: 0, dur: 2.6, seq: (() => { const B = { hy: .28, hz: -.1, alx: -.15, alz: .28, arx: -2.75, llx: -.08, lrx: .1, tz: .06 }; const o = [[.16, { by: -.9, arx: -.35, arz: .12, hy: .08, tx: .06, alz: .12 }], [.4, Object.assign({}, B, { arx: -2.95, arz: -.75, by: .1 })], [.52, Object.assign({}, B, { arz: -.55, by: -.45 })]];
  for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1; o.push([+(.68 + i * .19).toFixed(3), Object.assign({}, B, { arz: s > 0 ? -1.08 : -.22, hz: -.1 + .07 * s, ty: .07 * s, tz: .06 - .03 * s, by: i % 2 ? -.35 : -.6 })]); }
  return o.concat([[2.2, { arx: -1.5, arz: -.35, hy: .12, by: -.4 }], [2.38, { arx: .18, arz: .06, alx: .05, by: -.75, hy: .04 }], [2.6, REST]]); })() });
