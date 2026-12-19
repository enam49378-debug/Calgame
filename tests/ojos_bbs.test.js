// Ojos BBS: ojoPoner (juego) debe dejar cada pieza donde la deja BBS (matriz T(piv)·T(d)·R·S·T(-piv), la punta de ceja hija de la ceja).
// node tests/ojos_bbs.test.js
const fs = require('fs'), src = fs.readFileSync(__dirname + '/../js/graficos/expresiones.js', 'utf8');
const corte = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
const PX = 1 / 16;
const code = corte('const OJOS_PIV', '// pone una pieza') + corte('function ojoPoner', '// boca de las cabezas');
const ojoPoner = new Function('PX', code + '\nreturn { ojoPoner, OJOS_PIV };')(PX).ojoPoner;
// BBS (x como en BBS, giro como en BBS)
function bbs(p, piv, w) { const c = Math.cos(w.rz), s = Math.sin(w.rz), ux = (p[0] - piv[0]) * w.sx, uy = (p[1] - piv[1]) * w.sy; return [piv[0] + w.tx + c * ux - s * uy, piv[1] + w.ty + s * ux + c * uy]; }
let mal = 0;
for (let i = 0; i < 200; i++) {
  const R = () => Math.random() * 2 - 1;
  const hijo = { tx: R(), ty: R(), rz: R(), sx: 1 + R() * .4, sy: 1 + R() * .4 }, padre = { tx: R(), ty: R(), rz: R(), sx: 1, sy: 1 };
  const yoff = -2, centro = [3.475, 4.475];                         // centro del cubo de eyebrow_er en BBS
  let p = bbs(centro, [3.5, 4.475], hijo); p = bbs(p, [2, 5.5], padre);
  const esperado = [-p[0] * PX, (p[1] + yoff) * PX];                // al juego: x -> -x
  const o = { userData: { base: { x: -centro[0] * PX, y: (centro[1] + yoff) * PX, z: 0 }, yoff }, position: { set(x, y) { this.x = x; this.y = y; } }, rotation: {}, scale: { set() { } } };
  ojoPoner(o, 'eyebrow_er', [-hijo.tx, hijo.ty, hijo.sy, -hijo.rz, hijo.sx], [-padre.tx, padre.ty, 1, -padre.rz, 1]);
  if (Math.abs(o.position.x - esperado[0]) > 1e-9 || Math.abs(o.position.y - esperado[1]) > 1e-9 || Math.abs(o.rotation.z + hijo.rz + padre.rz) > 1e-9) mal++;
}
console.log(mal ? `FALLA: ${mal}/200` : 'ok: 200/200 iguales a BBS'); process.exit(mal ? 1 : 0);
