// Geiderøy bru (1988): a concrete deck on two arches over Skibbusundet, from the laser scan and a photograph.
// The ground under it is sea, so everything that rolls asks deck() first.
import * as THREE from 'three';
import { Geo } from './objects.js';
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, CONC = [.545, .53, .49], CONC2 = [.47, .46, .43], ASPH = [.36, .36, .365], GALV = [.50, .51, .52];
export class Bridge {
  constructor(e, B, group) {
    this.e = e; this.w = B.w; const P = this.P = B.p.map(([x, z, y]) => ({ x, z, y })), n = P.length; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z); p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; }); this.bb = [Math.min(...P.map(p => p.x)) - 4, Math.min(...P.map(p => p.z)) - 4, Math.max(...P.map(p => p.x)) + 4, Math.max(...P.map(p => p.z)) + 4]; this.i = 0;
    const at = z => { let k = 0; P.forEach((p, i) => { if (Math.abs(p.z - z) < Math.abs(P[k].z - z)) k = i; }); return k; }; this.arch = [at(1341.2), at(1370.6)]; this.feet = this.arch.map(k => ({ x: P[k].x, z: P[k].z, r: 1.5 }));
    const [far, fine] = this.build(at); this.far = far; this.fine = fine; for (const g of [far, fine]) { const m = new THREE.Mesh(g.build([[0, 0, 0, 0]]), e.objects.mat); m.renderOrder = 2; group.add(m); if (g === fine) this.det = m; else this.mesh = m; }
  }
  // height of the carriageway at x, z, or null beside the bridge
  deck(x, z, pad = .15) {
    const b = this.bb; if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) return null; const P = this.P; let k = 0, d = 1e9; for (let i = 0; i < P.length; i += 4) { const q = (P[i].x - x) ** 2 + (P[i].z - z) ** 2; if (q < d) { d = q; k = i; } } for (let i = Math.max(0, k - 4), m = Math.min(P.length - 1, k + 4); i <= m; i++) { const q = (P[i].x - x) ** 2 + (P[i].z - z) ** 2; if (q < d) { d = q; k = i; } }
    const p = P[k], dx = x - p.x, dz = z - p.z, al = dx * p.tx + dz * p.tz, u = dx * -p.tz + dz * p.tx; if (Math.abs(u) > this.w / 2 + pad || k === 0 && al < -.5 || k === P.length - 1 && al > .5) return null; const o = P[clamp(k + (al > 0 ? 1 : -1), 0, P.length - 1)]; this.u = u; return lerp(p.y, o.y, clamp(Math.abs(al), 0, 1));
  }
  // the rails, for whoever is up on the deck
  rails(x, z, y, out) { const b = this.bb; if (x < b[0] - 4 || x > b[2] + 4 || z < b[1] - 4 || z > b[3] + 4) return out; const P = this.P; for (let i = 0; i < P.length - 1; i += 3) { const p = P[i], q = P[Math.min(P.length - 1, i + 3)]; if (y < p.y - 1.4 || Math.hypot(p.x - x, p.z - z) > 9) continue; const L = Math.hypot(q.x - p.x, q.z - p.z), fx = (q.x - p.x) / L, fz = (q.z - p.z) / L, h = this.w / 2 - .18; for (const s of [-1, 1]) out.push({ x: (p.x + q.x) / 2 - p.tz * h * s, z: (p.z + q.z) / 2 + p.tx * h * s, r: .07, len: L / 2, fx, fz, y0: p.y, h: 1.1, rail: 1 }); } return out; }
  near(x, z, out) { for (const f of this.feet) if (Math.abs(f.x - x) < 12 && Math.abs(f.z - z) < 12) out.push(f); return out; }
  build(at) {
    const g = new Geo(), f = new Geo(), P = this.P, n = P.length, e = this.e, W = this.w / 2, V = (p, u, y) => [p.x - p.tz * u, y, p.z + p.tx * u], gnd = p => e.hAt(p.x, p.z);
    // the cross-section, swept along the line: [from u, v, to u, v, colour, material]
    const X = [[-W + .45, 0, W - .45, 0, ASPH, 26], [W - .45, 0, W - .45, .20, CONC, 20], [W - .45, .20, W, .20, CONC, 20], [W, .20, W, -.42, CONC, 20], [W, -.42, 1.75, -.42, CONC2, 20], [1.75, -.42, 1.75, -.92, CONC2, 20], [1.75, -.92, 1.25, -.92, CONC2, 20], [1.25, -.92, 1.25, -.42, CONC2, 20], [1.25, -.42, -1.25, -.42, CONC2, 20], [-1.25, -.42, -1.25, -.92, CONC2, 20], [-1.25, -.92, -1.75, -.92, CONC2, 20], [-1.75, -.92, -1.75, -.42, CONC2, 20], [-1.75, -.42, -W, -.42, CONC2, 20], [-W, -.42, -W, .20, CONC, 20], [-W, .20, -W + .45, .20, CONC, 20], [-W + .45, .20, -W + .45, 0, CONC, 20]];
    for (let i = 0; i < n - 1; i += 2) { const a = P[i], b = P[Math.min(n - 1, i + 2)]; for (const [u0, v0, u1, v1, col, id] of X) g.quad(V(a, u0, a.y + v0), V(a, u1, a.y + v1), V(b, u1, b.y + v1), V(b, u0, b.y + v0), col, id, [u0 + v0, i, u1 + v1 + .001, i + 2]); }
    // a prism between two stations: abutments, columns, cross beams
    const block = (G, c, t, hu, hs, y0, y1, col = CONC2, u = 0) => { const Q = (a, b, y) => [c.x + t[0] * a - t[1] * (u + b), y, c.z + t[1] * a + t[0] * (u + b)], A = [[-hs, -hu], [-hs, hu], [hs, hu], [hs, -hu]]; for (let k = 0; k < 4; k++) { const p = A[k], q = A[(k + 1) % 4]; G.quad(Q(...q, y0), Q(...p, y0), Q(...p, y1), Q(...q, y1), col, 20); } G.quad(Q(...A[0], y1), Q(...A[1], y1), Q(...A[2], y1), Q(...A[3], y1), col, 20); };
    const low = (p, r) => { let m = 99; for (const u of [-r, 0, r]) for (const s of [-r, 0, r]) m = Math.min(m, e.hAt(p.x + p.tx * s - p.tz * u, p.z + p.tz * s + p.tx * u)); return m; };
    const nA = at(1322.5), sA = at(1376.4); for (const [k0, k1] of [[1, nA], [sA, n - 2]]) for (let k = k0; k < k1; k += 2) { const a = P[k], b = P[Math.min(k1, k + 2)]; block(g, { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, [a.tx, a.tz], W - .12, Math.hypot(b.x - a.x, b.z - a.z) / 2 + .04, low(a, 3.2) - 1.2, Math.min(a.y, b.y) - .40, CONC); }
    // two arch ribs from the waterline to the deck and down again
    const [aN, aS] = this.arch, pN = P[aN], pS = P[aS], yN = Math.max(.9, gnd(pN) + .1), yS = Math.max(.9, gnd(pS) + .1), M = 22, mid = P[(aN + aS) / 2 | 0], crown = mid.y - 1.02, st = t => { const q = aN + (aS - aN) * t, i = Math.min(n - 2, q | 0), k = q - i, a = P[i], b = P[i + 1]; return { x: lerp(a.x, b.x, k), z: lerp(a.z, b.z, k), y: lerp(a.y, b.y, k), tx: a.tx, tz: a.tz }; }, top = t => { const F = crown - (yN + yS) / 2; return Math.min(lerp(yN, yS, t) + 4 * F * t * (1 - t), st(t).y - .90); };
    for (const s of [-1, 1]) for (let i = 0; i < M; i++) { const t0 = i / M, t1 = (i + 1) / M, a = st(t0), b = st(t1), u0 = s * 1.5 - .42, u1 = s * 1.5 + .42, th = t => .58 + .42 * (2 * t - 1) ** 2, A = top(t0), B = top(t1), A1 = A - th(t0), B1 = B - th(t1); g.quad(V(a, u1, A), V(a, u0, A), V(b, u0, B), V(b, u1, B), CONC, 20); g.quad(V(a, u0, A1), V(a, u1, A1), V(b, u1, B1), V(b, u0, B1), CONC2, 20); g.quad(V(a, u0, A1), V(b, u0, B1), V(b, u0, B), V(a, u0, A), CONC, 20); g.quad(V(b, u1, B1), V(a, u1, A1), V(a, u1, A), V(b, u1, B), CONC, 20); }
    for (const [p, y] of [[pN, yN], [pS, yS]]) block(g, p, [p.tx, p.tz], 2.5, .95, Math.min(low(p, 2.4), -1) - 1.4, y + .25, CONC2); // footings
    for (const t of [0, .17, .34, .66, .83, 1]) { const p = st(t), y0 = t === 0 || t === 1 ? (t ? yS : yN) : top(t) - .1; if (p.y - .92 - y0 > .25) { for (const s of [-1, 1]) block(g, p, [p.tx, p.tz], .30, .36, y0, p.y - .60, CONC, s * 1.5); } block(g, p, [p.tx, p.tz], 2.05, .30, p.y - 1.02, p.y - .42, CONC2); }
    for (const z of [1334, 1328]) { const p = P[at(z)], y0 = low(p, 1.6) - 1; for (const s of [-1, 1]) block(g, p, [p.tx, p.tz], .30, .36, y0, p.y - .60, CONC, s * 1.5); block(g, p, [p.tx, p.tz], 2.05, .30, p.y - 1.02, p.y - .42, CONC2); }
    // steel railing: a post every two metres, three pipes and a flat guard rail
    for (const s of [-1, 1]) { const u = s * (W - .20); for (let i = 0; i < n - 1; i += 2) { const a = P[i], b = P[Math.min(n - 1, i + 2)]; g.rod(V(a, u, a.y + .1), V(a, u, a.y + 1.22), .032, GALV, 7, 5); g.rod(V(a, u, a.y + 1.22), V(b, u, b.y + 1.22), .034, GALV, 7, 5); for (const h of [.98, .42]) f.rod(V(a, u, a.y + h), V(b, u, b.y + h), .017, GALV, 7, 4); const v = u - s * .06; g.quad(V(a, v, a.y + .60), V(b, v, b.y + .60), V(b, v, b.y + .82), V(a, v, a.y + .82), [.58, .59, .60], 7); } }
    // lamps on the west side
    for (const z of [1330.5, 1361.5]) { const p = P[at(z)], b = V(p, -(W - .12), p.y), q = V(p, -(W - 1.3), 0); g.rod(b, [b[0], p.y + 3.6, b[2]], .070, GALV, 7, 8); g.rod([b[0], p.y + 3.6, b[2]], [b[0], p.y + 7.2, b[2]], .048, GALV, 7, 8); g.rod([b[0], p.y + 7.15, b[2]], [q[0], p.y + 7.4, q[2]], .030, GALV, 7, 6); const ry = -Math.atan2(p.tx, -p.tz) + Math.PI / 2; g.box(q[0], p.y + 7.36, q[2], .26, .07, .58, [.20, .21, .22], 0, ry); g.box(q[0], p.y + 7.346, q[2], .18, .012, .44, [1, .80, .52], 14, ry); }
    // expansion joints, and drain pipes under the edge
    for (const z of [1322.6, 1376.3]) { const p = P[at(z)]; f.quad(V(p, -W + .46, p.y + .006), V(p, W - .46, p.y + .006), V(P[at(z) + 1], W - .46, P[at(z) + 1].y + .006 - .0), V(P[at(z) + 1], -W + .46, P[at(z) + 1].y + .006), [.10, .10, .105], 0, [0, 0, .1, .1]); }
    for (let i = 6; i < n - 6; i += 9) for (const s of [-1, 1]) f.rod(V(P[i], s * (W - .52), P[i].y - .40), V(P[i], s * (W - .52), P[i].y - .72), .045, [.30, .30, .30], 7, 6);
    return [g, f];
  }
}
