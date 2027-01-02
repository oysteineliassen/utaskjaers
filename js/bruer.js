// The bridges round Kristiansand: straight decks on piers, their heights from the laser scan. One object answers for them all.
import * as THREE from 'three';
import { Geo } from './objects.js';
import { Bridge } from './bridge.js';
const CONC = [.56, .55, .52], CONC2 = [.46, .455, .435], ASPH = [.30, .30, .305], GALV = [.50, .51, .52];
export class Bru extends Bridge {
  constructor(e, B, group) { super(e, B, group); this.feet = this.pier; const P = this.P, m = P[P.length >> 1]; this.mid = [m.x, m.z]; }
  build() {
    const g = new Geo(), f = new Geo(), P = this.P, n = P.length, W = this.w / 2, V = (p, u, y) => [p.x - p.tz * u, y, p.z + p.tx * u], gnd = p => this.e.hAt(p.x, p.z), gang = this.w < 4, D = gang ? .42 : this.w > 16 ? 1.7 : .95, K = gang ? .12 : this.w > 20 ? 1.6 : .5, top = gang ? [.40, .34, .27] : ASPH; this.pier = [];
    const X = [[-W + K, 0, W - K, 0, top, gang ? 5 : 26], [W - K, 0, W - K, .20, CONC, 20], [W - K, .20, W, .20, CONC, 20], [W, .20, W, -.5, CONC, 20], [W, -.5, W * .62, -D, CONC2, 20], [W * .62, -D, -W * .62, -D, CONC2, 20], [-W * .62, -D, -W, -.5, CONC2, 20], [-W, -.5, -W, .20, CONC, 20], [-W, .20, -W + K, .20, CONC, 20], [-W + K, .20, -W + K, 0, CONC, 20]];
    for (let i = 0; i < n - 1; i += 2) { const a = P[i], b = P[Math.min(n - 1, i + 2)]; for (const [u0, v0, u1, v1, c, id] of X) g.quad(V(a, u0, a.y + v0), V(a, u1, a.y + v1), V(b, u1, b.y + v1), V(b, u0, b.y + v0), c, id, [u0 + v0, i, u1 + v1 + .001, i + 2]); if (this.w > 20) for (const s of [-.35, .35]) g.box((a.x + b.x) / 2 - a.tz * s, a.y, (a.z + b.z) / 2 + a.tx * s, .22, .75, 2.05, CONC, 20, -Math.atan2(a.tx, -a.tz)); }
    // piers where there is room under the deck
    const L = n - 1, k = gang ? 1 : Math.max(1, Math.round(L / (this.w > 16 ? 34 : 24))); for (let j = 1; j < k; j++) { const p = P[Math.round(L * j / k)], y0 = gnd(p); if (p.y - D - y0 < 1.2) continue; const ry = -Math.atan2(p.tx, -p.tz), c = Math.min(W * .7, 8); for (const s of this.w > 16 ? [-1, 1] : [0]) { const q = V(p, s * c * .62, 0); g.at(q[0], 0, q[2], ry); g.box(0, y0 - 1.5, 0, this.w > 16 ? 3.4 : W * 1.1, p.y - D - y0 + 1.55, 1.3, CONC2, 4); if (y0 < .5) g.box(0, -1.6, 0, (this.w > 16 ? 3.4 : W * 1.1) + 1.4, 2.1, 2.8, CONC, 4); g.at(0, 0, 0); if (y0 < .8) this.pier.push({ x: q[0], z: q[2], r: 1.9 }); } }
    for (const s of [-1, 1]) { const u = s * (W - .2); for (let i = 0; i < n - 1; i += 2) { const a = P[i], b = P[Math.min(n - 1, i + 2)]; g.rod(V(a, u, a.y + .1), V(a, u, a.y + 1.2), .032, GALV, 7, 4); g.rod(V(a, u, a.y + 1.2), V(b, u, b.y + 1.2), .036, GALV, 7, 4); f.rod(V(a, u, a.y + .72), V(b, u, b.y + .72), .018, GALV, 7, 4); f.rod(V(a, u, a.y + .42), V(b, u, b.y + .42), .018, GALV, 7, 4); } }
    return [g, f];
  }
}
export class Bruer {
  constructor(e, main, L, group, egne = {}) { this.main = main; this.L = L.map(b => new (egne[b.n] || Bru)(e, b, group)); this.all = [main, ...this.L]; }
  get P() { return this.main.P; } get det() { return this.main.det; } get mesh() { return this.main.mesh; } get w() { return this.main.w; }
  deck(x, z, pad) { for (const b of this.all) { const d = b.deck(x, z, pad); if (d !== null) { this.u = b.u; return d; } } return null; }
  rails(x, z, y, out) { for (const b of this.all) b.rails(x, z, y, out); return out; }
  near(x, z, out) { for (const b of this.all) b.near(x, z, out); return out; }
  lod(p, f) { for (const b of this.L) { const d = Math.hypot(b.mid[0] - p.x, b.mid[1] - p.z); b.det.visible = d < f + 100; b.mesh.visible = d < 3000; } }
}
