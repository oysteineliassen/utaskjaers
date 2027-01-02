// Vennesla: what is built by hand there. The church from 1830, the platform, the railway with its wires and a train that runs, the
// dam at Hunsfoss (the chimney of the old paper mill is in pipe.js). Lines and heights are from the map and the laser scan.
import * as THREE from 'three';
import { Geo } from './objects.js';
import { rbox } from './rigs.js';
import { TANK } from './pipe.js';
const loc = (L, u, v) => { const c = Math.cos(L.ry), s = Math.sin(L.ry); return [L.x + u * c + v * s, L.z - u * s + v * c]; };
export const KIRKE = { x: -2313.5, z: -20694.6, y: 10.2, ry: -.368 };
const PLAT = { a: [-1893, -19742], b: [-1897.4, -19610] };
const HVIT = [.90, .89, .86], TEGL = [.52, .20, .13], IRR = [.33, .47, .40], BET = [.56, .55, .52], GAL = [.50, .51, .52];
// white walls of stone under a roof of red tile, a wooden tower in two stages with roofs of green copper
export function kirke(h) {
  const g = new Geo(), f = new Geo(), L = KIRKE; for (const q of [g, f]) q.at(L.x, L.y, L.z, L.ry);
  g.gable(21.6, 10.6, 4.9, 5.7, HVIT, TEGL, { id: 4, chim: 0, ov: .4, f: .5 });
  // the choir, clad in boards, with a roof that falls three ways
  { const a = 10.8, b = 16.8, w = 4.6, e = 4.9, t = 10.2; g.box((a + b) / 2, -2, 0, b - a, 2 + e, w * 2, HVIT, 5); g.quad([a - .2, e - .1, w + .5], [b + .4, e - .1, w + .5], [b - 4.2, t, 0], [a - .2, t, 0], TEGL, 2); g.quad([b + .4, e - .1, -w - .5], [a - .2, e - .1, -w - .5], [a - .2, t, 0], [b - 4.2, t, 0], TEGL, 2); g.tri([b + .4, e - .1, w + .5], [b + .4, e - .1, -w - .5], [b - 4.2, t, 0], TEGL, 2); for (const s of [1, -1]) for (const x of [12.6, 14.6]) f.window(x, 2.6, s * (w + .01), 1.0, 1.7, s > 0 ? 0 : Math.PI, HVIT, 1, 2); f.window(b + .01, 3.9, 1.6, .8, 1.1, Math.PI / 2, HVIT, 1, 1); f.box(b + .03, 0, -1.4, .1, 2.2, 1.1, [.82, .81, .78], 5); }
  for (const s of [1, -1]) for (const x of [-7.4, -3.2, 1.0, 5.2]) f.window(x, 2.6, s * 5.33, 1.05, 2.2, s > 0 ? 0 : Math.PI, HVIT, 2, 3);
  // the tower
  const T = -13.3; g.box(T, -2, 0, 5.4, 12.6, 5.4, HVIT, 5); g.lathe(T, 10.5, 0, [[4.45, 0], [2.7, 1.9]], IRR, 7, 4); g.box(T, 11.4, 0, 3.9, 5.0, 3.9, HVIT, 5); g.lathe(T, 16.2, 0, [[3.35, 0], [2.5, .75], [1.55, 3.3], [.7, 6.6], [.08, 9.6]], IRR, 7, 4); g.rod([T, 25.6, 0], [T, 28.2, 0], .05, [.10, .10, .10], 7, 6); g.lathe(T, 26.0, 0, [[0, 0], [.28, .12], [0, .26]], [.12, .12, .12], 7, 8); f.box(T + .45, 27.2, 0, .95, .34, .03, [.10, .10, .10], 0);
  for (let r = 0; r < 4; r++) { const a = r * Math.PI / 2, S = Math.sin(a), C = Math.cos(a); f.box(T + S * 1.96, 12.6, C * 1.96, r & 1 ? .08 : 1.0, 1.9, r & 1 ? 1.0 : .08, [.70, .69, .66], 5); if (r !== 1) f.window(T + S * 2.71, 7.6, C * 2.71, .75, 1.3, a, HVIT, 1, 2); }
  f.box(T - 2.73, 0, 0, .1, 2.5, 1.7, [.30, .17, .10], 5); for (const s of [1, -1]) { g.box(T + .9, -1.5, s * 4.4, 5.2, 4.6, 3.4, HVIT, 5); s > 0 ? g.quad([T - 2, 3.0, 6.4], [T + 3.8, 3.0, 6.4], [T + 3.8, 5.3, 2.5], [T - 2, 5.3, 2.5], TEGL, 2) : g.quad([T + 3.8, 3.0, -6.4], [T - 2, 3.0, -6.4], [T - 2, 5.3, -2.5], [T + 3.8, 5.3, -2.5], TEGL, 2); }
  // the churchyard: headstones in rows, none on the path or the road
  let n = 0; f.at(0, 0, 0); for (let r = 0; r < 15; r++) for (let k = 0; k < 24; k++) { const w = Math.sin(r * 12.9 + k * 78.2) * 43758.5, q = w - Math.floor(w); if (q < .24) continue; const u = -34 + k * 3.1 + (r & 1) * .8, v = (r - 7) * 5.2; if (Math.abs(v) < 8.8 && u > -21 && u < 21) continue; const [x, z] = loc(L, u, v), y = h(x, z); if (y < 6 || Math.abs(y - L.y) > 3.5) continue; const c = q > .75 ? [.16, .16, .17] : q > .5 ? [.42, .42, .41] : [.56, .55, .53], H = .7 + q * .45; f.box(x, y - .2, z, .62 + q * .3, H + .2, .17, c, 4, L.ry + Math.PI / 2); n++; }
  return [f, g];
}
// The culture house: to the square it shows a roof of weathered boards, folded down to a low eave on one side and lifted over a wall of
// glass on the other (Helen & Hard, 2011). u runs along the front from its north end, v out over the square
export const KULTUR = { x: -2211.5, z: -20056.1, y: 9.75 };
export function kulturhus(h) {
  const g = new Geo(), f = new Geo(), K = KULTUR, W = (u, v, y) => [K.x + u * .514 + v * .857, K.y + 1.35 + y, K.z + u * .857 - v * .514], SP = [.52, .485, .425], LYS = [.86, .74, .57], MO = [.035, .037, .04], RU = Math.atan2(-.857, .514), q = (a, b, c, d, C, id) => g.quad(W(...a), W(...b), W(...c), W(...d), C, id), wall = (u0, u1, y0, y1, v, C, id, G = g) => G.quad(W(u1, v, y0), W(u0, v, y0), W(u0, v, y1), W(u1, v, y1), C, id);
  // u, v, y of the corners of the fold
  const F = [15, 1.9, 3.95], S = [31, 1.9, 4.05], S2 = [31, -1.2, 6.6], M = [20, -1.6, 8.4], T = [10.6, 1.7, 9.6], N = [-1.2, 1.5, 5.75], N2 = [-1.2, -1.5, 6.6], T2 = [10.6, -2.4, 9.9];
  q(S, F, M, S2, SP, 5); g.tri(W(...F), W(...T), W(...M), SP, 5); q(T, N, N2, T2, SP, 5); g.tri(W(...T), W(...T2), W(...M), SP, 5);
  // the dark edge that follows the fold, and the warm wood under the deep eaves
  const kant = (a, b, t, e0, e1) => { const d = [a[0], a[1] - .02, a[2] - t], e = [b[0], b[1] - .02, b[2] - t]; q(b, a, d, e, [.17, .145, .125], 0); q(e, d, e0, e1, LYS, 5); }; kant(S, F, .26, [31, .1, 3.25], [15, .1, 3.25]); kant(F, T, .30, [14.6, .1, 3.5], [10.6, .1, 8.7]); kant(T, N, .30, [10.6, .1, 8.7], [-1.2, .1, 4.95]); q([31, 1.9, 3.1], [31, 1.9, 4.05], [31, -1.2, 6.6], [31, -1.2, 3.1], SP, 5); q([-1.2, 1.5, 0], [-1.2, 1.5, 5.75], [-1.2, -1.5, 6.6], [-1.2, -1.5, 0], LYS, 5);
  // wood above, and under it glass to the ground in the shape of the first rib
  const D = [.017, .022, .024], GL = [[-1.0, 4.2], [.4, 5.3], [3.5, 6.35], [6.5, 7.1], [9.4, 7.6], [10.9, 7.35], [15.2, 3.1]], top = u => { for (let i = 0; i < GL.length - 1; i++) if (u <= GL[i + 1][0]) return GL[i][1] + (GL[i + 1][1] - GL[i][1]) * (u - GL[i][0]) / (GL[i + 1][0] - GL[i][0]); return 3.1; }, tak = u => u < 10.6 ? 4.95 + (u + 1.2) / 11.8 * 3.75 : 8.7 - (u - 10.6) / 4.4 * 5.5;
  for (let i = 0; i < GL.length - 1; i++) { const [a, y0] = GL[i], [b, y1] = GL[i + 1]; q([b, .12, 0], [a, .12, 0], [a, .12, y0], [b, .12, y1], D, 9); q([b, .11, y1], [a, .11, y0], [a, .11, tak(a) + .1], [b, .11, tak(b) + .1], LYS, 5); if (a < 10.6 && b > 10.6) g.tri(W(a, .11, tak(a)), W(10.6, .11, 8.8), W(b, .11, tak(b)), LYS, 5); }
  wall(15.2, 31, .95, 3.1, .12, D, 9); wall(15.2, 31, -.4, .95, .30, [.84, .81, .75], 5); wall(15.2, 31, 3.08, 3.3, .13, LYS, 5); for (let u = -1; u < 31; u += 1.32) { if (u > 11.2 && u < 14.7) { f.rod(W(u, .18, 3.5), W(u, .18, Math.max(3.5, top(u))), .032, MO, 7, 4); continue; } f.rod(W(u, .18, u < 15.2 ? 0 : .95), W(u, .18, u < 15.2 ? top(u) : 3.1), .032, MO, 7, 4); }
  // what you see through it after dark: the ribs, one inside the other, and the light along them
  { const R_ = [[-1.0, .2], [-1.0, 1.0], [-.5, 2.1], [-.05, 2.6], [.5, 3.6], [1.35, 5.0], [3.5, 5.9], [6.5, 6.75], [9.3, 7.3], [12, 7.1], [14.6, 6.7], [15.6, 6.1], [15.9, 5.2], [15.9, 3.2], [15.9, 1.6], [15.9, .2]], R = R_.length - 1, VX = 6.6, VY = 2.2, ring = (z, i, w = 1) => { const [u, y] = R_[i], s = 5.5 / (5.5 + z); return [VX + (u - VX) * s * w, .16, VY + (y - VY) * s * (y > VY ? w : 1)]; }, bit = (z0, z1, i, C_, w0 = 1, w1 = 1) => q(ring(z0, i, w0), ring(z0, i + 1, w0), ring(z1, i + 1, w1), ring(z1, i, w1), C_, 33);
    for (let k = 0; k < 13; k++) for (let i = 0; i < R; i++) { const z = k * 1.7, lav = i < 2, f = 1 - k * .022, lys = i > 2 && i < 13 && !(i > 6 && i < 9), hy = lav ? [[.44, .22, .16], [.24, .34, .40], [.46, .40, .28]][(k * 5 + i) % 3] : [.62, .50, .34]; bit(z, z, i, (lys ? [1, .93, .80] : [.74, .62, .46]).map(v => v * f), 1, .965); bit(z, z, i, [.56 * f, .44 * f, .29 * f], .965, .90); bit(z, z + 1.7, i, hy.map(v => v * f), .90, 1); }
    const e = 13 * 1.7; for (let i = 0; i < R; i++) g.tri(W(...ring(e, i, .95)), W(VX, .16, 2.4), W(...ring(e, i + 1, .95)), [.56, .43, .29], 33); g.tri(W(...ring(e, 0, .95)), W(VX, .16, 2.4), W(...ring(e, R, .95)), [.50, .39, .26], 33); wall(15.35, 30.9, .95, 2.55, .125, [.52, .42, .30], 33); wall(15.35, 30.9, 2.55, 3.1, .125, [.80, .68, .50], 33); for (let u = 16.2; u < 30; u += 2.1) wall(u, u + .5, 2.86, 2.96, .13, [1, .95, .85], 33); wall(19.5, 20.9, .95, 2.4, .13, [.10, .09, .08], 33); wall(22.5, 24.5, .95, 1.5, .13, [.16, .30, .40], 33); for (let k = 0; k < 10; k++) { const z0 = k * 2.2, z1 = z0 + 2.2, L = (z, u) => { const s = 5.5 / (5.5 + z); return [VX + (u - VX) * s, .155, VY + (.15 - VY) * s]; }; q(L(z0, -1), L(z0, 15.9), L(z1, 15.9), L(z1, -1), [.52, .41, .28], 33); } }
  // the pale box over the tables outside the café, and somewhere to sit under it
  { const c = W(4.95, .75, 2.85); g.box(c[0], c[1], c[2], 12.3, .44, 1.3, LYS, 5, RU); for (const [u, L, v] of [[7.9, 6.2, 1.0], [23.4, 14.2, .75]]) { const b = W(u, v, 0); f.box(b[0], b[1] - .3, b[2], L, .76, .58, [.84, .80, .73], 5, RU); f.box(b[0], b[1] + .46, b[2], L + .1, .05, .64, [.72, .58, .42], 5, RU); } for (const u of [1.9, 2.75, 3.6]) f.rod(W(u, .22, 0), W(u, .22, 2.85), .04, MO, 7, 4); const p = W(31, .8, 0); g.box(p[0], p[1] - .8, p[2], .5, 4.1, 1.5, LYS, 20, RU); }
  // the way in: a black porch with glass doors, where the roof comes down
  { for (const u of [11.3, 12.1, 13.8, 14.6]) { const p = W(u, .95, .1); f.box(p[0], p[1], p[2], u > 12 && u < 14 ? .07 : .12, 2.72, .10, MO, 0, RU); } const p = W(12.95, .56, 2.80); f.box(p[0], p[1], p[2], 3.42, .74, .92, MO, 0, RU); wall(11.3, 14.6, .12, 2.8, .93, [.045, .055, .06], 9, f); for (const u of [11.3, 14.6]) f.quad(W(u, .1, .1), W(u, .95, .1), W(u, .95, 2.8), W(u, .1, 2.8), [.045, .055, .06], 9); f.rod(W(12.95, .97, .12), W(12.95, .97, 2.8), .03, MO, 7, 4); for (const u of [12.78, 13.12]) f.rod(W(u, 1.01, .85), W(u, 1.01, 1.75), .018, [.70, .71, .72], 7, 6); }
  // flower boxes, benches and lamps on the square
  for (const [u, v, L] of [[4, 21, 5.5], [13, 24, 7], [22, 21, 5.5]]) { const p = W(u, v, 0), y = h(p[0], p[2]); f.box(p[0], y - .3, p[2], L, .85, 1.9, [.55, .54, .51], 20, RU); for (let k = 0; k < L * 13; k++) { const a = Math.sin(k * 12.9 + u) * 43758.5, b = Math.sin(k * 78.2 + u) * 23421.6, s = a - Math.floor(a), t = b - Math.floor(b), c = W(u + (s - .5) * (L - .5), v + (t - .5) * 1.4, 0), C = [[.10, .20, .06], [.12, .23, .07], [.55, .04, .16], [.80, .78, .74], [.34, .07, .40], [.09, .18, .06]][k % 6]; f.lathe(c[0], y + .5, c[2], [[0, 0], [.10 + s * .06, .07], [.07, .17 + t * .10], [0, .21 + t * .12]], C, 11, 5); } }
  return [f, g];
}
// words on a dark board, lit a little from within after dark
export function skilt(t, w, hgt, x, y, z, ry, o = {}) { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * hgt / w); const q = c.getContext('2d'); q.fillStyle = o.bg || '#0c0e10'; q.fillRect(0, 0, c.width, c.height); q.fillStyle = o.fg || '#ece8e0'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `600 ${c.height * .62}px "Barlow",system-ui,sans-serif`; if ('letterSpacing' in q) q.letterSpacing = o.ls || '6px'; q.fillText(t, 256, c.height * .54, 486); const T = new THREE.CanvasTexture(c); T.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hgt), new THREE.MeshBasicMaterial({ map: T, color: 0xe0e0e0 })); m.position.set(x, y, z); m.rotation.y = ry; return m; }
// the platform with its rail and shelters
export function perrong(h) {
  const g = new Geo(), f = new Geo(), [ax, az] = PLAT.a, [bx, bz] = PLAT.b, L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, Y = (h(ax, az) + h(bx, bz)) / 2 + .62, P = (t, o, y) => [ax + ux * t - uz * o, y, az + uz * t + ux * o], M = (t, o) => P(t, o, 0), ry = Math.atan2(ux, uz);
  const c = M(L / 2, 0); g.box(c[0], Y - 1.6, c[2], 3.4, 1.6, L, BET, 4, ry); g.box(c[0], Y, c[2], 3.36, .02, L - .1, [.33, .33, .335], 15, ry); { const e = M(L / 2, -1.25); f.box(e[0], Y + .015, e[2], .22, .02, L - .4, [.80, .66, .20], 0, ry); }
  for (let t = 2; t < L - 2; t += 2.2) { const a = M(t, 1.55), b = M(t + 2.05, 1.55); f.rod([a[0], Y, a[2]], [a[0], Y + 1.02, a[2]], .035, GAL, 7, 5); for (const q of [1.02, .55]) f.rod([a[0], Y + q, a[2]], [b[0], Y + q, b[2]], .032, GAL, 7, 5); }
  for (const t of [L * .30, L * .72]) { const q = M(t, .95), C = [.22, .23, .24]; g.box(q[0], Y + 2.45, q[2], 1.9, .10, 5.4, C, 7, ry); for (const s of [-2.4, 0, 2.4]) { const a = M(t + s, 1.4); f.rod([a[0], Y, a[2]], [a[0], Y + 2.5, a[2]], .05, C, 7, 6); } const b = M(t, 1.44); f.box(b[0], Y + .3, b[2], .04, 2.0, 4.8, [.35, .42, .44], 9, ry); const s = M(t, 1.05); f.box(s[0], Y + .42, s[2], .42, .06, 3.2, [.45, .30, .18], 5, ry); }
  for (let t = 8; t < L; t += 24) { const a = M(t, 1.45); f.rod([a[0], Y, a[2]], [a[0], Y + 4.6, a[2]], .05, GAL, 7, 6); const b = M(t, .5); f.box(b[0], Y + 4.5, b[2], .9, .08, .28, [.20, .21, .22], 0, ry); }
  return [f, g];
}
// Hunsfoss: the chimney with its flues, the dam at the head of the lagoon and the one by the power station
export function hunsfoss(h) {
  const g = new Geo(), f = new Geo();
  const dam = (p, top, w) => { for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = Math.atan2(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 6.5)); g.box((a[0] + b[0]) / 2, -7, (a[1] + b[1]) / 2, w, 7 + top, L + .5, BET, 20, ry); for (let k = 0; k <= n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; g.box(x, -6, z, w + 1.6, 7.2 + top, 1.0, [.50, .49, .46], 20, ry); f.rod([x, top, z], [x, top + 1.05, z], .035, GAL, 7, 5); if (k < n) { const u = (k + 1) / n; f.rod([x, top + 1.05, z], [a[0] + (b[0] - a[0]) * u, top + 1.05, a[1] + (b[1] - a[1]) * u], .03, GAL, 7, 5); } } } };
  dam(DAM[0], 1.9, 2.4); dam(DAM[1], 1.9, 2.4); return [f, g];
}
export const DAM = [[[-2506, -19492], [-2478, -19477], [-2434, -19452]], [[-2224, -19102], [-2215, -19044]]];
export const boxes = () => { const o = [], put = (L, u, v, w, d, H) => { const [x, z] = loc(L, u, v); o.push([x, z, w, d, L.ry, L.y, H, 0, 0, 2, 1]); }; put(KIRKE, 0, 0, 22, 11, 8.5); put(KIRKE, 13.8, 0, 6, 9.4, 7); put(KIRKE, -13.3, 0, 5.4, 5.4, 17); o.push([TANK.x, TANK.z, TANK.r * 1.8, TANK.r * 1.8, 0, 1.5, TANK.h, 0, 0, 2, 1]); return o; };
// what a wheel, a foot or a hull runs against
export function vegger() { const o = []; for (const p of DAM) for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); o.push({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, r: 1.5, len: L / 2, fx: (b[0] - a[0]) / L, fz: (b[1] - a[1]) / L }); } return o; }
export const HOLD = [[-2100, -19900], [-2290, -20210], [KULTUR.x, KULTUR.z], [KIRKE.x, KIRKE.z], [-1893, -19742], [-1897, -19610], [-2574, -19791], [-1915, -21362]];

