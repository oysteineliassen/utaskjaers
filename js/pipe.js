// The chimney of the old paper mill at Hunsfoss: 90 metres of slip-cast concrete, nearly the same width all the way up, with a dark
// belt painted round the top, red lights for aircraft, and three flues of sheet steel from the boiler house and the filter. A caged
// ladder runs up the side that faces the river, to a deck of gratings with a paraglider standing ready. Place, height, width and the
// flues follow the laser scan and photographs; the ladder and the deck are added.
import { Geo } from './objects.js';
import { motor } from './parked.js';
export const PIPE = { x: -2510.1, z: -19417.9, y: 1.5, H: 90 }, TANK = { x: -2516.6, z: -19435.2, r: 2.45, h: 22.6 };
const P = PIPE, H = P.H, R = h => 3.44 - .28 * h / H, IN = 2.86, RAIL = .30, WING = [-.35, -1.35], OUT = .46; // RAIL: south of this the shaft is open
const rnd = i => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); }, clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const STAL = [.60, .61, .62], GALV = [.47, .48, .49], ROD = [1, .07, .035], MORK = [.175, .155, .142], GUL = [.80, .60, .08];
const FLUE = [[-.98, 1.36, 1.02, 1.45], [1.27, 1.44, .74, .52]]; // x, z, radius and how far above the rim

export function pipe() {
  const g = new Geo(), f = new Geo();
  // the shaft, cast three metres at a time
  { const prof = [], tone = (h, k) => { if (h >= 80) return MORK.map(v => v * (.94 + .12 * rnd(k))); const s = .965 + .06 * rnd(k) - .09 * clamp((h - 68) / 12, 0, 1); return [.665 * s, .640 * s, .580 * s]; }; prof.push([R(0) + .02, -4, tone(0, 0)]); for (let k = 0; k < 31; k++) { const h = [80, 83.3, 86.7][k - 27] ?? (k < 27 ? k * 2.963 : 0); if (k > 29) break; prof.push([R(h), h, tone(h + .01, k)]); } prof.push([R(H) - .02, H, MORK], [IN, H, MORK], [IN, H - 7, [.05, .045, .04]], [.02, H - 7]); g.lathe(P.x, P.y, P.z, prof, [.66, .63, .57], 20, 40); }
  // the flues up through it, one with a lid
  for (const [x, z, r, t] of FLUE) { g.lathe(P.x + x, P.y + H, P.z + z, t > 1 ? [[r, -6.5], [r, t], [r - .05, t], [r - .05, t - 3, [.05, .05, .05]], [.02, t - 3]] : [[r, -6.5], [r, t - .10], [r + .10, t - .10], [r + .10, t - .02], [.02, t + .06]], STAL, 7, 24); f.lathe(P.x + x, P.y + H, P.z + z, [[r + .001, t - .5], [r + .05, t - .5], [r + .05, t - .42], [r, t - .42]], GALV, 7, 24); }
  // gratings over the north half, a yellow kerb where there is nothing beyond, a rail towards the open shaft
  { const Y = P.y + H, n = 22, e = z => Math.sqrt(Math.max(0, IN * IN - z * z)); for (let i = 0; i < n; i++) { const z0 = -IN + (IN + RAIL) * i / n, z1 = z0 + (IN + RAIL) / n - .035, w = 2 * e(Math.abs(z0 + z1) / 2 * .999); if (w > .4) (i & 1 ? f : g).box(P.x, Y - .07, P.z + (z0 + z1) / 2, w + .06, .06, z1 - z0, i & 1 ? [.40, .41, .42] : [.43, .44, .45], 7); } for (const x of [-1.9, 0, 1.9]) g.box(P.x + x, Y - .22, P.z - 1.2, .09, .15, 2 * 1.45, GALV, 7);
    for (let i = 0; i < 26; i++) { const a = Math.PI + .06 + (Math.PI - .30) * i / 26, b = a + (Math.PI - .30) / 26, q = (t, r, y) => [P.x + Math.cos(t) * r, Y + y, P.z + Math.sin(t) * r], c = i % 4 < 2 ? GUL : [.09, .09, .09]; g.quad(q(b, 3.15, .035), q(a, 3.15, .035), q(a, 2.95, .035), q(b, 2.95, .035), c, 0); g.quad(q(a, 3.15, -.05), q(a, 3.15, .035), q(b, 3.15, .035), q(b, 3.15, -.05), c, 0); }
    const w = e(RAIL) + .1; for (const y of [.55, 1.1]) f.rod([P.x - w, Y + y, P.z + RAIL], [P.x + w, Y + y, P.z + RAIL], .022, GALV, 7, 6); for (let i = 0; i <= 4; i++) { const x = P.x - w + 2 * w * i / 4; f.rod([x, Y - .06, P.z + RAIL], [x, Y + 1.1, P.z + RAIL], .022, GALV, 7, 6); }
    // lightning rods and the four lamps under the rim
    for (const a of [.7, 2.4]) f.rod([P.x + Math.cos(a) * 3.0, Y - .1, P.z + Math.sin(a) * 3.0], [P.x + Math.cos(a) * 3.0, Y + 2.6, P.z + Math.sin(a) * 3.0], .016, GALV, 7, 5); }
  for (const [x, y, z, a] of lys()) { const c = Math.cos(a), s = Math.sin(a), h = y - P.y, r = R(h); g.rod([P.x + c * (r - .05), y - .16, P.z + s * (r - .05)], [x, y - .16, z], .035, GALV, 7, 5); f.rod([P.x + c * (r - .05), y - .75, P.z + s * (r - .05)], [x - c * .08, y - .18, z - s * .08], .02, GALV, 7, 5); g.lathe(x, y, z, [[.13, -.20], [.13, -.12], [.11, -.12]], [.16, .16, .17], 7, 10); g.lathe(x, y, z, [[.12, -.12], [.135, .04], [.10, .15], [.01, .19]], [1, .10, .06], 14, 10); }
  // the ladder with its cage
  { const at = (h, u, t) => [P.x + R(h) + u, P.y + h, P.z + t], T = H + 1.15, seg = [0, 30, 60, T]; for (const t of [-.21, .21]) for (let i = 0; i < 3; i++) g.rod(at(seg[i] + (i ? 0 : -.2), .24, t), at(seg[i + 1], .24, t), .026, GALV, 7, 5); for (let h = .3; h < H - .05; h += .3) f.rod(at(h, .24, -.21), at(h, .24, .21), .013, GALV, 7, 4); for (let h = .6; h < H; h += 3) for (const t of [-.21, .21]) f.rod(at(h, -.02, t), at(h, .24, t), .018, GALV, 7, 4);
    const ring = i => { const a = -1.95 + 3.9 * i / 8; return [.60 + Math.cos(a) * .40, Math.sin(a) * .40]; }; for (let h = 2.5; h < T; h += .92) for (let i = 0; i < 8; i++) { const [a, b] = ring(i), [c, d] = ring(i + 1); f.rod(at(h, a, b), at(h, c, d), .011, GALV, 7, 3); } for (const i of [1, 2.5, 4, 5.5, 7]) { const [a, b] = ring(i); g.rod(at(2.5, a, b), at(T - .1, a, b), .011, GALV, 7, 3); } for (const t of [-.21, .21]) { f.rod(at(T, .24, t), at(T, -.5, t * 1.5), .024, GALV, 7, 5); f.rod(at(T, -.5, t * 1.5), at(H - .05, -.5, t * 1.5), .024, GALV, 7, 5); }
    g.box(P.x + R(0) + .8, P.y - .6, P.z, 1.9, .66, 1.7, [.55, .54, .51], 20); }
  // a steel door at the foot
  f.at(P.x, P.y, P.z, -.62); f.box(R(0) + .02, -.1, 0, .12, 2.25, 1.15, [.20, .30, .27], 0); f.box(R(0) + .10, 1.0, .40, .06, .05, .16, [.7, .7, .7], 7); f.at(0, 0, 0);
  // three flues of sheet steel, with a flange every few metres: to the filter, and down through the roof of the boiler house
  const elbow = p => g.lathe(p[0], p[1], p[2], [[.02, -1.04], [.55, -.88], [.90, -.52], [1.04, 0], [.90, .52], [.55, .88], [.02, 1.04]], STAL, 7, 16), duct = (...p) => { for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(L / 2.6)); g.rod(a, b, 1.02, STAL, 7, 16); if (i) elbow(a); for (let k = i ? 1 : 0; k < n + (i === p.length - 2 ? 1 : 0); k++) { const q = t => a.map((v, j) => v + (b[j] - v) * t), t = clamp(k / n, .02, .98); g.rod(q(t - .05 / L), q(t + .05 / L), 1.12, GALV, 7, 16); } } };
  const wall = (a, h) => [P.x + Math.cos(a) * (R(h) - .25), P.y + h, P.z + Math.sin(a) * (R(h) - .25)];
  duct(wall(-1.931, 26.4), [TANK.x + .55, P.y + TANK.h + 3.2, TANK.z + 1.5], [TANK.x, P.y + TANK.h + 1.0, TANK.z]); duct(wall(2.745, 29.4), [-2523.2, P.y + 24.6, -19411.2], [-2523.2, P.y + 18.5, -19411.2]); duct(wall(1.754, 25.2), [-2512.9, P.y + 23.4, -19405.4], [-2512.9, P.y + 18.5, -19405.4]); for (const [x, z] of [[-2523.2, -19411.2], [-2512.9, -19405.4]]) g.lathe(x, P.y + 20.1, z, [[1.5, 0], [1.5, .34], [1.0, .5]], GALV, 7, 20);
  for (const [a, h] of [[-1.931, 26.4], [2.745, 29.4], [1.754, 25.2]]) { const c = Math.cos(a), s = Math.sin(a), r = R(h); g.at(P.x, P.y + h, P.z, -a); g.box(r + .02, -1.35, 0, .16, 2.7, 2.7, [.52, .53, .54], 7); g.at(0, 0, 0); }
  // the filter: a round tank of steel on a ring of concrete
  { const T = TANK; g.lathe(T.x, P.y, T.z, [[T.r + .25, -1.5], [T.r + .25, .5], [T.r, .5]], [.55, .54, .51], 20, 28); g.lathe(T.x, P.y, T.z, [[T.r, .5], [T.r, T.h], [1.1, T.h + 1.0], [1.02, T.h + 1.3]], [.64, .65, .66], 7, 28); for (let h = 3.2; h < T.h; h += 3.2) f.lathe(T.x, P.y + h, T.z, [[T.r, -.05], [T.r + .07, -.05], [T.r + .07, .05], [T.r, .05]], GALV, 7, 28); f.lathe(T.x, P.y + T.h, T.z, [[T.r + .02, -.1], [T.r + .10, -.1], [T.r + .10, .06], [T.r - .1, .06]], GALV, 7, 28); for (const t of [-.2, .2]) f.rod([T.x + 1.2 + t, P.y + .5, T.z - T.r - .12 + Math.abs(t) * .2], [T.x + 1.2 + t, P.y + T.h + .9, T.z - T.r - .12 + Math.abs(t) * .2], .022, GALV, 7, 5); }
  return [f, g];
}
// the red lights: four under the rim and four at two thirds of the height
export function lys() { const o = []; for (const h of [88.6, 58]) for (let i = 0; i < 4; i++) { const a = .72 + i * Math.PI / 2, r = R(h) + .42; o.push([P.x + Math.cos(a) * r, P.y + h, P.z + Math.sin(a) * r, a]); } return o; }
export const lamp = ([x, y, z]) => [x, y, z, 3.2, ROD, .9];
// the wing gathered up like a flower beside the motor: there is no room to spread it up here
export function klar() {
  const g = new Geo(), X = P.x + WING[0], Z = P.z + WING[1], Y = P.y + H; motor(g, X, Y, Z, 0); const MAG = [.72, .06, .36], CR = [.93, .92, .89], NV = [.10, .14, .24], YE = [.93, .70, .20], cx = X - 1.25, cz = Z + .55, n = 44, m = 9, v0 = g.p.length / 3;
  const Q = (i, j) => { const a = i / n * 6.28319, t = j / m, fold = Math.sin(a * 9 + 2.2 * Math.sin(a * 2)) * .5 + .5, r = (.70 + .10 * Math.sin(a * 3 + 1) + .09 * fold) * Math.pow(1 - t, .62); return [cx + Math.cos(a) * r * 1.12, Y + .01 + (.34 + .10 * Math.sin(a * 2 + .6)) * Math.pow(Math.sin(Math.PI / 2 * t), .8) * (.86 + .22 * fold * (1 - t)), cz + Math.sin(a) * r * .86]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = (i + j * .7) % 11, c = q < 5 ? MAG : q < 6.5 ? CR : q < 9 ? NV : YE; g.quad(Q(i, j), Q(i, j + 1), Q(i + 1, j + 1), Q(i + 1, j), c, 10); } g.smooth(v0, .5);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const a = [X + s * .24, Y + .55, Z - .05], b = [cx + .25 + k * .1, Y + .22 + k * .03, cz - .25 - k * .06 * s], o = [(a[0] + b[0]) / 2 + .05 * s, Y + .02 + .01 * k, (a[2] + b[2]) / 2 - .08 * s]; g.rod(a, o, .006, [.72, .72, .70], 0, 3); g.rod(o, b, .006, [.72, .72, .70], 0, 3); }
  return g;
}

export class Pipe {
  constructor() { this.wing = [P.x + WING[0], P.z + WING[1]]; this.deck = [P.x + 2.35, P.z - .5]; }
  d(x, z) { return Math.hypot(x - P.x, z - P.z); }
  // up on the deck
  on(c) { return c.y > P.y + H - 1.5 && c.y < P.y + H + 6 && this.d(c.x, c.z) < 3.6; }
  floor(x, z, y) { return y > P.y + H - 1.4 && this.d(x, z) < 3.16 ? P.y + H : null; }
  near(x, z, out, y = 1e3) {
    if (this.d(x, z) > 40) return out; if (y < P.y + H - .8) out.push({ x: P.x, z: P.z, r: R(clamp(y - P.y, 0, H)), len: 0, fx: 0, fz: 1 }); else if (y < P.y + H + .8) out.push({ x: P.x, z: P.z + RAIL + .05, r: .06, len: 3.2, fx: 1, fz: 0 }); return out; }
  // where you hang on the ladder at height h, and how it goes
  at(h) { return [P.x + R(h) + .24 + OUT, P.y + h, P.z]; }
  foot(c) { return c.y < P.y + 1.5 && Math.hypot(c.x - P.x - R(0) - 1.0, c.z - P.z) < 1.25; }
  topp(c) { return this.on(c) && Math.hypot(c.x - this.deck[0] - .2, c.z - P.z + .2) < 1.0; }
  start(c) { c.stige = { v: 0, s: 0, h: 0 }; const b = this.at(.35); c.climb = { a: [c.x, c.y, c.z], b, t: 0, d: .7 }; c.yaw = -Math.PI / 2; c.pitch = .25; }
  ned(c) { c.stige = { v: 0, s: 0, h: H - .9 }; c.climb = { a: [c.x, c.y, c.z], b: this.at(H - .9), t: 0, d: 1.5 }; c.yaw = -Math.PI / 2; c.pitch = -.2; }
  climb(c, dt, inp) {
    const L = c.stige, f = inp.fwd || 0, a = Math.abs(f), v = a > .06 ? f * (inp.run || a > .93 ? 2.9 : 1.6) : 0; L.v += (v - L.v) * (1 - Math.exp(-dt * 7)); const s0 = L.s; L.s += Math.abs(L.v) * dt / .6; if (Math.floor(s0) !== Math.floor(L.s)) c.ev = 'trinn'; L.h = clamp(c.y - P.y, 0, H) + L.v * (1 + .5 * Math.sin(L.s * 6.28319)) * dt;
    if (L.h > H - .75 && L.v > 0) { c.stige = null; c.climb = { a: [c.x, c.y, c.z], b: [this.deck[0], P.y + H, this.deck[1]], t: 0, d: 1.3 }; c.ev = 'topp'; return; } if (L.h < .12 && L.v < 0) { c.stige = null; c.x += .25; c.vx = c.vz = c.vy = 0; return; }
    const q = this.at(L.h); c.x = q[0]; c.y = q[1]; c.z = q[2] + .025 * Math.sin(L.s * 3.14159); c.vx = c.vz = 0; c.vy = L.v; c.speed = Math.abs(L.v); c.roll = 0;
  }
}
