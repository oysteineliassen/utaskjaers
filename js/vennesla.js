// Vennesla: what is built by hand there. The church from 1830, the platform, the railway with its wires and a train that runs, the
// dam at Hunsfoss and the chimney of the old paper mill. Lines and heights are from the map and the laser scan.
import * as THREE from 'three';
import { Geo } from './objects.js';
import { rbox } from './rigs.js';
const loc = (L, u, v) => { const c = Math.cos(L.ry), s = Math.sin(L.ry); return [L.x + u * c + v * s, L.z - u * s + v * c]; };
export const KIRKE = { x: -2313.5, z: -20694.6, y: 10.2, ry: -.368 }, PIPE = { x: -2511, z: -19418, y: 2.0 };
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
  const g = new Geo(), f = new Geo(), K = KULTUR, W = (u, v, y) => [K.x + u * .514 + v * .857, K.y + y, K.z + u * .857 - v * .514], SP = [.52, .485, .425], LYS = [.86, .79, .69], RU = Math.atan2(-.857, .514), q = (a, b, c, d, C, id) => g.quad(W(...a), W(...b), W(...c), W(...d), C, id), wall = (u0, u1, y0, y1, v, C, id, G = g) => G.quad(W(u1, v, y0), W(u0, v, y0), W(u0, v, y1), W(u1, v, y1), C, id);
  // u, v, y of the corners of the fold
  const F = [15, 1.9, 3.35], S = [31, 1.9, 3.35], S2 = [31, -1.2, 7.6], M = [20, -1.6, 9.6], T = [10.6, 1.3, 9.5], N = [-1.2, 1.3, 7.7], N2 = [-1.2, -1.5, 8.5], T2 = [10.6, -2.4, 10.6];
  q(S, F, M, S2, SP, 5); g.tri(W(...F), W(...T), W(...M), SP, 5); q(T, N, N2, T2, SP, 5); g.tri(W(...T), W(...T2), W(...M), SP, 5);
  // the pale edge that follows the fold, and the soffit behind it
  const kant = (a, b, t) => { const d = [a[0], a[1], a[2] - t], e = [b[0], b[1], b[2] - t]; q(b, a, d, e, LYS, 0); q(e, d, [d[0], -.05, d[2] + .02], [e[0], -.05, e[2] + .02], LYS, 5); }; kant(S, F, .36); kant(F, T, .62); kant(T, N, .55); q([31, 1.9, 2.99], [31, 1.9, 3.35], [31, -1.2, 7.6], [31, -1.2, 2.99], SP, 5);
  // glass to the ground, a beam across it, benches of concrete and wood along the low side
  const D = [.017, .022, .024]; g.quad(W(15.4, .12, 0), W(-1.0, .12, 0), W(-1.0, .12, 7.3), W(15.4, .12, 3.0), D, 9); g.tri(W(15.4, .12, 3.0), W(-1.0, .12, 7.3), W(10.6, .12, 9.0), D, 9); wall(15.4, 31, 0, 3.02, .12, D, 9); for (let u = -1; u < 31; u += 1.65) { const t = u < 10.6 ? 7.6 + (u + 1.2) / 11.8 * 1.2 : u < 15 ? 9.0 - (u - 10.6) / 4.4 * 5.7 : 3.0; f.rod(W(u, .16, 0), W(u, .16, t), .035, [.05, .052, .055], 7, 4); }
  { const c = W(6.6, .55, 3.15); g.box(c[0], c[1], c[2], 16.4, .30, .9, LYS, 5, RU); for (const u of [15.4, 31]) { const p = W(u, .8, 0); g.box(p[0], p[1] - .5, p[2], .5, 3.5, 1.5, LYS, 20, RU); } const b = W(23.6, 1.0, 0); f.box(b[0], b[1], b[2], 13.6, .44, .62, [.80, .74, .66], 5, RU); f.box(b[0], b[1] + .44, b[2], 13.7, .07, .7, [.62, .53, .42], 5, RU); }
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
  const g = new Geo(), f = new Geo(), P = PIPE; g.lathe(P.x, P.y - 2, P.z, [[3.7, 0], [3.3, 24], [2.75, 56], [2.35, 90], [2.1, 90.05], [2.1, 88]], [.66, .63, .555], 20, 26); for (const y of [30, 60, 86]) f.lathe(P.x, P.y + y, P.z, [[3.6 - y * .013, 0], [3.9 - y * .013, .1], [3.9 - y * .013, .22], [3.4 - y * .013, .3]], GAL, 7, 20);
  for (const [dx, dz, y] of [[17, 7, 15], [-14, -13, 13]]) { const a = [P.x + dx, P.y + y - 5, P.z + dz], b = [P.x + dx * .14, P.y + y + 9, P.z + dz * .14]; g.rod(a, b, 1.05, [.60, .61, .62], 7, 12); }
  const dam = (p, top, w) => { for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = Math.atan2(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 6.5)); g.box((a[0] + b[0]) / 2, -7, (a[1] + b[1]) / 2, w, 7 + top, L + .5, BET, 20, ry); for (let k = 0; k <= n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; g.box(x, -6, z, w + 1.6, 7.2 + top, 1.0, [.50, .49, .46], 20, ry); f.rod([x, top, z], [x, top + 1.05, z], .035, GAL, 7, 5); if (k < n) { const u = (k + 1) / n; f.rod([x, top + 1.05, z], [a[0] + (b[0] - a[0]) * u, top + 1.05, a[1] + (b[1] - a[1]) * u], .03, GAL, 7, 5); } } } };
  dam(DAM[0], 1.9, 2.4); dam(DAM[1], 1.9, 2.4); return [f, g];
}
export const DAM = [[[-2506, -19492], [-2478, -19477], [-2434, -19452]], [[-2224, -19102], [-2215, -19044]]];
export const boxes = () => { const o = [], put = (L, u, v, w, d, H) => { const [x, z] = loc(L, u, v); o.push([x, z, w, d, L.ry, L.y, H, 0, 0, 2, 1]); }; put(KIRKE, 0, 0, 22, 11, 8.5); put(KIRKE, 13.8, 0, 6, 9.4, 7); put(KIRKE, -13.3, 0, 5.4, 5.4, 17); o.push([PIPE.x, PIPE.z, 6.4, 6.4, 0, PIPE.y, 88, 0, 0, 2, 1]); return o; };
// what a wheel, a foot or a hull runs against
export function vegger() { const o = []; for (const p of DAM) for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); o.push({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, r: 1.5, len: L / 2, fx: (b[0] - a[0]) / L, fz: (b[1] - a[1]) / L }); } return o; }
export const HOLD = [[-2100, -19900], [-2290, -20210], [KULTUR.x, KULTUR.z], [KIRKE.x, KIRKE.z], [-1893, -19742], [-1897, -19610]];

// The line itself, in stretches of 200 m, and the train
const STEP = 4, RUST = [.30, .20, .15], STAL = [.60, .60, .60], SVILL = [.30, .285, .265], PUKK = [.36, .345, .33];
export class Bane {
  constructor(e, P, group) {
    this.e = e; this.P = P.map(([x, z, y, t]) => ({ x, z, y: y + .14, t })); const n = this.P.length; this.P.forEach((p, i) => { const a = this.P[Math.max(0, i - 1)], b = this.P[Math.min(n - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z); p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; });
    this.group = new THREE.Group(); group.add(this.group); this.biter = []; for (let i = 0; i < n - 1; i += 50) this.biter.push({ a: i, b: Math.min(n - 1, i + 50), x: this.P[Math.min(n - 1, i + 25)].x, z: this.P[Math.min(n - 1, i + 25)].z, m: null, d: null });
    this.s = 620; this.v = 0; this.dir = 1; this.hold = 0; this.stopp = 0; this.max = (n - 1) * STEP; this.halt = this.near0(-1895, -19676); this.vogn = []; this.kol = [];
  }
  near0(x, z) { let b = 1e9, k = 0; this.P.forEach((p, i) => { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < b) { b = d; k = i; } }); return k * STEP; }
  at(s) { const q = Math.max(0, Math.min(this.max - .01, s)) / STEP, i = q | 0, t = q - i, a = this.P[i], b = this.P[i + 1]; return [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t, a.t && b.t]; }
  bygg(q) {
    const g = new Geo(), f = new Geo(), P = this.P, V = (p, u, y) => [p.x - p.tz * u, p.y + y, p.z + p.tx * u]; for (let i = q.a; i < q.b; i++) { const a = P[i], b = P[i + 1]; if (a.t && b.t) continue; for (const [u0, y0, u1, y1] of [[-2.9, -.75, -1.75, 0], [-1.75, 0, 1.75, 0], [1.75, 0, 2.9, -.75]]) g.quad(V(a, u0, y0), V(a, u1, y1), V(b, u1, y1), V(b, u0, y0), PUKK, 15);
      for (const s of [-.7175, .7175]) { g.quad(V(a, s - .036, .17), V(a, s + .036, .17), V(b, s + .036, .17), V(b, s - .036, .17), STAL, 7); for (const o of [-1, 1]) { const u = s + o * .037; o > 0 ? g.quad(V(a, u, .02), V(b, u, .02), V(b, u, .17), V(a, u, .17), RUST, 7) : g.quad(V(b, u, .02), V(a, u, .02), V(a, u, .17), V(b, u, .17), RUST, 7); } }
      for (let k = 0; k < 6; k++) { const t = (k + .5) / 6, p = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, tx: a.tx, tz: a.tz }, W = (u, l) => [p.x - p.tz * u + p.tx * l, p.y + .035, p.z + p.tx * u + p.tz * l]; f.quad(W(-1.25, -.13), W(1.25, -.13), W(1.25, .13), W(-1.25, .13), SVILL, 4); }
      // the wire, and a mast every 52 m
      g.rod(V(a, 0, 5.6), V(b, 0, 5.6), .022, [.16, .14, .12], 7, 3); g.rod(V(a, 0, 6.7), V(b, 0, 6.7), .022, [.16, .14, .12], 7, 3); if (i % 13 === 0) { const m = V(a, 3.1, -.8); g.rod(m, [m[0], a.y + 7.6, m[2]], .13, [.36, .30, .23], 5, 7); g.rod([m[0], a.y + 6.9, m[2]], V(a, -.2, 6.7), .045, GAL, 7, 5); f.rod([m[0], a.y + 5.9, m[2]], V(a, .1, 5.65), .03, GAL, 7, 5); }
      // the mouth of the tunnel
      if (!a.t !== !b.t) { const p = a.t ? b : a, s = a.t ? -1 : 1, ry = Math.atan2(p.tx, p.tz), B = (u, y, w, H) => { const c = V(p, u, y); g.box(c[0], c[1], c[2], w, H, 1.4, BET, 20, ry); }; B(-3.7, -1, 1.6, 7.4); B(3.7, -1, 1.6, 7.4); B(0, 6.0, 9, 2.6); const k = V(p, 0, -.6), dx = p.tx * s, dz = p.tz * s; g.box(k[0] + dx * .5, k[1], k[2] + dz * .5, 6.2, 6.8, .3, [.012, .012, .013], 0, ry); } }
    const mk = G => { const m = new THREE.Mesh(G.build([[0, 0, 0, 0]]), this.e.objects.mat); m.renderOrder = 2; this.group.add(m); return m; }; q.m = mk(g); q.d = mk(f); }
  // the train: three cars, dark window band, pale sides
  tog() {
    const N = 3; for (let i = 0; i < N; i++) { const g = new Geo(), W = 1.48, L = 11.6, end = i === 0 ? -1 : i === N - 1 ? 1 : 0, S = [.80, .81, .82], M = [.055, .06, .068], R = [.62, .10, .12]; const sek = end ? [[-end * L, 1], [end * (L - 2.6), 1], [end * (L - 1.2), .93], [end * (L - .3), .74], [end * L, .55]] : [[-L, 1], [L, 1]]; if (end < 0) sek.reverse();
      const ring = k => [[-W * k, .55], [-W * k, 1.55], [-W * k, 2.75], [-W * k * .97, 3.35], [-W * k * .62, 3.75], [W * k * .62, 3.75], [W * k * .97, 3.35], [W * k, 2.75], [W * k, 1.55], [W * k, .55]].map(([x, y]) => [x, .55 + (y - .55) * (.45 + .55 * k)]), col = [S, M, S, S, S, S, S, M, S, M]; for (let a = 0; a < sek.length - 1; a++) { const [z0, k0] = sek[a], [z1, k1] = sek[a + 1], A = ring(k0), B = ring(k1); for (let j = 0; j < 10; j++) { const n = (j + 1) % 10; g.quad([A[j][0], A[j][1], z0], [B[j][0], B[j][1], z1], [B[n][0], B[n][1], z1], [A[n][0], A[n][1], z0], k0 < 1 || k1 < 1 ? j === 1 || j === 7 || j > 2 && j < 6 && k1 !== 1 && j !== 4 ? M : R : col[j], j === 1 || j === 7 ? 9 : 7); } }
      for (const s of [0, sek.length - 1]) { const [z, k] = sek[s], A = ring(k), c = [0, 2, z]; for (let j = 0; j < 10; j++) { const n = (j + 1) % 10; s ? g.tri([A[j][0], A[j][1], z], c, [A[n][0], A[n][1], z], k < 1 ? M : [.09, .09, .10], k < 1 ? 9 : 0) : g.tri(c, [A[j][0], A[j][1], z], [A[n][0], A[n][1], z], k < 1 ? M : [.09, .09, .10], k < 1 ? 9 : 0); } }
      for (const s of [-1, 1]) { for (const z of [-5.2, 5.2]) g.box(s * (W + .012), .7, z, .03, 2.25, 1.5, R, 9); g.box(0, .18, s * 8.2, 2.1, .5, 3.0, [.07, .07, .075], 0); for (const z of [-.95, .95]) for (const t of [-.72, .72]) { g.rod([t - .06, .45, s * 8.2 + z], [t + .06, .45, s * 8.2 + z], .44, [.20, .19, .18], 7, 12); } } if (end) for (const s of [-1, 1]) g.box(s * .55, 1.05, end * (L - .35), .28, .14, .5, [1, .93, .75], 14); if (!end) { g.rod([-.5, 3.75, 0], [0, 5.3, .9], .03, [.12, .12, .12], 7, 4); g.rod([0, 5.3, .9], [0, 5.72, .1], .03, [.12, .12, .12], 7, 4); g.box(0, 5.68, .1, 1.5, .05, .1, [.12, .12, .12], 7); }
      const m = new THREE.Mesh(g.build([[0, 0, 0, 0]]), this.e.objects.mat); m.renderOrder = 2; m.frustumCulled = false; m.rotation.order = 'YXZ'; this.group.add(m); this.vogn.push(m); this.kol.push({ x: 0, z: 0, r: 1.5, len: 10.2, fx: 0, fz: 1, vx: 0, vz: 0, tung: 1 }); } }
  update(p, dt, on) {
    if (!on) { if (this.group.visible) this.group.visible = false; return; } this.group.visible = true; const f = this.e.q.level ? 260 : 130, F = this.e.q.level ? 2200 : 1300; let ny = 0; for (const q of this.biter) { const d = Math.hypot(q.x - p.x, q.z - p.z) - 100; if (!q.m && d < F && !ny) { this.bygg(q); ny = 1; } if (q.m) { q.m.visible = d < F; q.d.visible = d < f; } }
    if (!this.vogn.length) this.tog(); dt = Math.min(dt, .1); // stops at the station for a while, and turns at each end of the line
    if (this.hold > 0) { this.hold -= dt; if (this.hold <= 0 && this.ende) { this.dir *= -1; this.ende = 0; this.stopp = 0; } } else { const til = this.dir > 0 ? this.max - 40 - this.s : this.s - 40, st = (this.halt - this.s) * this.dir, rest = !this.stopp && st > -2 ? Math.min(til, st) : til, vm = Math.min(24, Math.sqrt(Math.max(0, 2 * .75 * rest)) + .25); this.v = Math.min(vm, this.v + .7 * dt); this.s += this.v * this.dir * dt; if (rest < .6) { this.v = 0; if (rest === til) { this.ende = 1; this.hold = 35; } else { this.stopp = 1; this.hold = 22; } } }
    this.vogn.forEach((m, i) => { const s = this.s + (i - 1) * 23.6, a = this.at(s - 8.2), b = this.at(s + 8.2), k = this.kol[i], L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, inne = a[3] || b[3]; m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .17, (a[2] + b[2]) / 2); m.rotation.y = Math.atan2(b[0] - a[0], b[2] - a[2]); m.rotation.x = -Math.atan2(b[1] - a[1], L); m.visible = !(a[3] && b[3]) && Math.hypot(m.position.x - p.x, m.position.z - p.z) < 2600; k.x = inne ? 1e5 : m.position.x; k.z = m.position.z; k.fx = (b[0] - a[0]) / L; k.fz = (b[2] - a[2]) / L; k.vx = k.fx * this.v * this.dir * (this.hold > 0 ? 0 : 1); k.vz = k.fz * this.v * this.dir * (this.hold > 0 ? 0 : 1); }); }
  near(x, z, out) { for (const k of this.kol) if (Math.abs(k.x - x) < 26 && Math.abs(k.z - z) < 26) out.push(k); return out; }
  lyd(p) { if (!this.vogn.length || !this.group.visible) return [0, 0]; const m = this.vogn[1].position; return [Math.hypot(m.x - p.x, m.z - p.z), this.hold > 0 ? 0 : this.v]; }
}
