// What happens after the bang: bodies that tumble, a rider who is thrown off, dents, broken glass and loose bits.
import * as THREE from 'three';
import { Geo } from './objects.js';
import { rbox, tube } from './rigs.js';
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = v3(0, 1, 0), G = 9.81;
const T = Array.from({ length: 16 }, () => v3()), iq = new THREE.Quaternion(), dq = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), m4 = new THREE.Matrix4();
// centre: height of the centre of mass over the ground, c: middle of the box from there, half: its half sizes. Points: [x, y, z, 1 = wheel]
const mirror = p => p.flatMap(q => q[0] ? [q, [-q[0], ...q.slice(1)]] : [q]);
export const CARB = { m: 1250, com: .55, c: [0, .25, 0], half: [.87, .64, 2.05], k: 60e3, d: 4600, tr: .17, I: [1.15, 1.25, .9], pts: mirror([[.74, -.55, -1.3, 1], [.74, -.55, 1.3, 1], [.80, -.34, -2.0], [.80, -.34, 2.0], [.87, .06, -1.9], [.87, .06, 1.95], [.87, .10, 0], [.66, .42, -1.45], [.58, .90, -.35], [.58, .90, .95], [.66, .55, 1.9]]) };
export const MCB = { m: 118, com: .52, c: [0, .08, 0], half: [.24, .50, 1.05], k: 9e3, d: 520, tr: .12, I: [1.1, 1.2, 1.5], pts: [[0, -.52, -.73, 1], [0, -.52, .73, 1], ...mirror([[.40, .58, -.36], [.22, -.14, .02], [.16, .30, -.30], [.07, -.18, -1.08], [.07, -.18, 1.04], [.12, .38, .55]]), [0, .42, 1.0], [0, .36, -1.1]] };
export class Body {
  constructor(D) { this.D = D; this.im = 1 / D.m; const [a, b, c] = D.half, M = D.m / 3; this.ii = v3(1 / (M * (b * b + c * c) * D.I[0]), 1 / (M * (a * a + c * c) * D.I[1]), 1 / (M * (a * a + b * b) * D.I[2])); this.p = v3(); this.q = new THREE.Quaternion(); this.v = v3(); this.w = v3(); this.t = 0; this.still = 0; this.wheels = 0; this.sleep = false; this.hits = []; this.up = 1; this.scrape = 0; }
  // yaw grows clockwise like a compass
  place(x, y, z, yaw, pitch = 0, roll = 0) { this.q.setFromEuler(eu.set(pitch, -yaw, -roll, 'YXZ')); this.p.set(0, this.D.com, 0).applyQuaternion(this.q); this.p.x += x; this.p.y += y; this.p.z += z; return this; }
  origin(o) { return o.set(0, -this.D.com, 0).applyQuaternion(this.q).add(this.p); }
  world(o, x, y, z) { return o.set(x, y, z).applyQuaternion(this.q).add(this.p); }
  local(o, P) { return o.copy(P).sub(this.p).applyQuaternion(iq.copy(this.q).conjugate()); }
  iI(o) { return o.applyQuaternion(iq.copy(this.q).conjugate()).multiply(this.ii).applyQuaternion(this.q); }
  at(o, r) { return o.crossVectors(this.w, r).add(this.v); }
  den(r, n) { return this.im + this.iI(T[12].crossVectors(r, n)).cross(r).dot(n); }
  push(P, J) { this.v.addScaledVector(J, this.im); this.w.add(this.iI(T[13].subVectors(P, this.p).cross(J))); this.sleep = false; this.still = 0; }
  // one contact: P in the world, n away from what was hit. Returns the closing speed
  contact(P, n, pen, e, mu, B = null, sep = 5) {
    const r = T[0].subVectors(P, this.p), vr = this.at(T[1], r); let rb = null; if (B) { rb = T[2].subVectors(P, B.p); vr.sub(B.at(T[3], rb)); } const vn = vr.dot(n), dv = (vn < 0 ? -vn * (vn < -1 ? 1 + e : 1) : 0) + Math.max(0, Math.min(pen * sep, 1.6) - Math.max(0, vn)); if (dv <= 0) return 0;
    const k = this.den(r, n) + (B ? B.den(rb, n) : 0), j = dv / k, J = T[4].copy(n).multiplyScalar(j), vt = T[5].copy(vr).addScaledVector(n, -vn), s = vt.length(); if (s > .01) { vt.divideScalar(s); const kt = this.den(r, vt) + (B ? B.den(rb, vt) : 0); J.addScaledVector(vt, -Math.min(mu * j, s / kt)); }
    this.push(P, J); if (B) B.push(P, J.negate()); return Math.max(0, -vn);
  }
  note(P, n, v) { if (v < 1.2) return; const l = this.local(v3(), P), d = n.clone().applyQuaternion(iq.copy(this.q).conjugate()); this.hits.push({ l, d, v, P: P.clone() }); if (this.hits.length > 12) this.hits.shift(); }
  step(dt, env) {
    if (this.sleep) return; const D = this.D, P = T[6], n = T[7]; this.t += dt; this.v.y -= G * dt; this.p.addScaledVector(this.v, dt); const w = this.w.length(); if (w > 1e-5) { if (w > 14) this.w.multiplyScalar(14 / w); this.q.premultiply(dq.setFromAxisAngle(T[8].copy(this.w).divideScalar(w), Math.min(w, 14) * dt)).normalize(); } this.w.multiplyScalar(Math.exp(-dt * .35)); this.wheels = 0; this.scrape = 0;
    const fw = T[9].set(0, 0, -1).applyQuaternion(this.q), up = T[10].copy(UP).applyQuaternion(this.q); this.up = up.y;
    for (const q of D.pts) {
      this.world(P, q[0], q[1], q[2]); const g = env.h(P.x, P.z, P.y), dep = g - P.y; if (dep <= 0) continue; const a = .3, gx = env.h(P.x + a, P.z, P.y) - env.h(P.x - a, P.z, P.y), gz = env.h(P.x, P.z + a, P.y) - env.h(P.x, P.z - a, P.y); n.set(-gx, 2 * a, -gz).normalize(); const pen = dep * n.y;
      if (q[3] && up.dot(n) > .35) { // a tyre on its spring: it rolls along, and grips sideways
        this.wheels++; const r = T[0].subVectors(P, this.p), vr = this.at(T[1], r), vn = vr.dot(n), F = Math.max(0, D.k * Math.min(pen, D.tr) - D.d * vn), J = T[4].copy(n).multiplyScalar(F * dt), f = T[5].copy(fw).addScaledVector(n, -fw.dot(n)).normalize(), s = T[11].crossVectors(f, n); const vl = vr.dot(s), vf = vr.dot(f), mu = env.mu ?? .8; J.addScaledVector(s, -clamp(vl / this.den(r, s), -mu * F * dt, mu * F * dt)); J.addScaledVector(f, -clamp(vf / this.den(r, f), -(env.roll ?? .06) * F * dt, (env.roll ?? .06) * F * dt)); this.push(P, J); if (pen > D.tr) { const v = this.contact(P, n, pen - D.tr, .05, .5); this.p.addScaledVector(n, (pen - D.tr) * .3); if (v > 3) this.note(P, n, v * .4); } continue; }
      const v = this.contact(P, n, pen, .16, env.gr ?? .55); this.p.addScaledVector(n, Math.min(.12, pen * .25)); this.scrape = Math.max(this.scrape, this.v.length()); this.note(P, n, v);
    }
    if (env.ext) for (const o of env.ext) this.pole(o, env); if (env.boxes) for (const b of env.boxes) this.wall(b);
    if (env.bodies) for (const B of env.bodies) if (B !== this && B.p.distanceToSquared(this.p) < 25) this.meet(B);
    if (this.v.lengthSq() < .12 && this.w.lengthSq() < .16) { this.still += dt; if (this.still > .8) { this.sleep = !env.awake; this.v.multiplyScalar(.5); this.w.multiplyScalar(.5); } } else this.still = 0;
  }
  // trunks, posts, rails: an upright cylinder, or a low wall between two ends
  pole(o, env) {
    if (o.kick || o.gone) return; const D = this.D, dx = this.p.x - o.x, dz = this.p.z - o.z, R = D.half[2] + 1; if (Math.abs(dx) > R + (o.len || 0) || Math.abs(dz) > R + (o.len || 0)) return; const y0 = o.y0 ?? -99, y1 = o.h ? o.y0 + o.h : 999, c = T[6], l = T[7], k = T[8], n = T[9], P = T[10]; let t = o.len ? clamp(dx * o.fx + dz * o.fz, -o.len, o.len) : 0;
    for (let i = 0; i < 2; i++) { c.set(o.x + (o.fx || 0) * t, clamp(this.p.y, y0, y1), o.z + (o.fz || 0) * t); this.local(l, c); l.x -= D.c[0]; l.y -= D.c[1]; k.set(clamp(l.x, -D.half[0], D.half[0]), clamp(l.y, -D.half[1], D.half[1]), clamp(l.z, -D.half[2], D.half[2])); if (o.len && !i) { this.world(P, k.x + D.c[0], k.y + D.c[1], k.z); t = clamp((P.x - o.x) * o.fx + (P.z - o.z) * o.fz, -o.len, o.len); } }
    const d = k.distanceTo(l); let pen; if (d > o.r) return; if (d > 1e-4) { n.subVectors(k, l).divideScalar(d); pen = o.r - d; } else { const ax = D.half[0] - Math.abs(l.x), az = D.half[2] - Math.abs(l.z); if (ax < az) { n.set(-Math.sign(l.x) || 1, 0, 0); pen = ax + o.r; } else { n.set(0, 0, -Math.sign(l.z) || 1); pen = az + o.r; } } this.world(P, k.x + D.c[0], k.y + D.c[1], k.z); n.applyQuaternion(this.q); n.y = 0; if (n.lengthSq() < .01) return; n.normalize(); const v0 = -this.at(T[1], T[0].subVectors(P, this.p)).dot(n);
    if (o.brk && v0 > o.brk && D.m > 500) { const j = T[4].copy(n).multiplyScalar(v0 * .22 / this.den(T[0].subVectors(P, this.p), n)); this.push(P, j); this.note(P, n, v0 * .5); o.snap(-n.x, -n.z, v0); return; }
    const A = P.clone(), N = n.clone(), v = this.contact(A, N, pen, .12, .32); this.p.addScaledVector(N, Math.min(.2, pen * .5)); this.note(A, N, v * (o.rail ? .6 : 1)); if (o.rail) this.scrape = Math.max(this.scrape, this.v.length());
  }
  wall(b) {
    if (this.p.y - 1.6 > b[5] + b[6]) return; const c = Math.cos(b[4]), s = Math.sin(b[4]), w = b[2] / 2, d = b[3] / 2, X = this.p.x - b[0], Z = this.p.z - b[1]; if (Math.abs(X * c - Z * s) > w + 2.6 || Math.abs(X * s + Z * c) > d + 2.6) return; const P = v3(), n = v3();
    for (const q of this.D.pts) { this.world(P, q[0], q[1], q[2]); if (P.y > b[5] + b[6]) continue; const x = P.x - b[0], z = P.z - b[1], u = x * c - z * s, v = x * s + z * c, ex = w - Math.abs(u), ez = d - Math.abs(v); if (ex <= 0 || ez <= 0) continue; const su = Math.sign(u) || 1, sv = Math.sign(v) || 1; if (ex < ez) n.set(su * c, 0, -su * s); else n.set(sv * s, 0, sv * c); const pen = Math.min(ex, ez), k = this.contact(P, n, pen, .12, .4); this.p.addScaledVector(n, Math.min(.25, pen * .4)); this.note(P, n, k); }
    for (const [u, v] of [[w, d], [w, -d], [-w, d], [-w, -d]]) this.pole({ x: b[0] + u * c + v * s, z: b[1] - u * s + v * c, r: .03, y0: b[5] - 9, h: b[6] + 9 });
  }
  meet(B) { for (const [a, b] of [[this, B], [B, this]]) for (const q of a.D.pts) { const P = a.world(v3(), q[0], q[1], q[2]), l = b.local(T[7], P), D = b.D, h = D.half; l.x -= D.c[0]; l.y -= D.c[1]; const ex = h[0] - Math.abs(l.x), ey = h[1] - Math.abs(l.y), ez = h[2] - Math.abs(l.z); if (ex <= 0 || ey <= 0 || ez <= 0) continue; const n = v3(); let pen; if (ey < .12 && ey < ex && ey < ez && l.y > 0) { n.set(0, 1, 0); pen = ey; } else if (ex < ez) { n.set(Math.sign(l.x) || 1, 0, 0); pen = ex; } else { n.set(0, 0, Math.sign(l.z) || 1); pen = ez; } n.applyQuaternion(b.q); const v = a.contact(P, n, pen, .16, .35, b), k = Math.min(.15, pen * .3); a.p.addScaledVector(n, k * a.im / (a.im + b.im)); b.p.addScaledVector(n, -k * b.im / (a.im + b.im)); a.note(P, n, v); if (v > 1.2) b.note(P, n.clone().negate(), v); a.sleep = b.sleep = false; } }
  // heading, pitch and roll as the vehicles count them
  angles() { eu.setFromQuaternion(this.q, 'YXZ'); return [-eu.y, eu.x, -eu.z]; }
}
/* ---- the rider, once off the bike: thirteen joints that keep their distances ---- */
const J = { head: [0, 1.565, -.05], sL: [-.17, 1.38, .04], sR: [.17, 1.38, .04], hL: [-.11, .97, .24], hR: [.11, .97, .24], eL: [-.36, 1.24, -.10], eR: [.36, 1.24, -.10], aL: [-.33, 1.115, -.35], aR: [.33, 1.115, -.35], kL: [-.175, .73, -.16], kR: [.175, .73, -.16], fL: [-.165, .42, .04], fR: [.165, .42, .04] }, JN = Object.keys(J), RAD = [.15, .11, .11, .13, .13, .06, .06, .06, .06, .075, .075, .07, .07];
const BONES = [['sL', 'sR'], ['hL', 'hR'], ['sL', 'hL'], ['sR', 'hR'], ['sL', 'hR'], ['sR', 'hL'], ['head', 'sL'], ['head', 'sR'], ['sL', 'eL'], ['sR', 'eR'], ['eL', 'aL'], ['eR', 'aR'], ['hL', 'kL'], ['hR', 'kR'], ['kL', 'fL'], ['kR', 'fR']], KEEP = [['head', 'hL', .52], ['head', 'hR', .52], ['aL', 'sL', .24], ['aR', 'sR', .24], ['fL', 'hL', .36], ['fR', 'hR', .36], ['kL', 'kR', .16], ['kL', 'sL', .34], ['kR', 'sR', .34], ['fL', 'fR', .14]];
export class Ragdoll {
  constructor() { this.x = JN.map(() => v3()); this.o = JN.map(() => v3()); const d = (a, b) => Math.hypot(J[a][0] - J[b][0], J[a][1] - J[b][1], J[a][2] - J[b][2]), i = n => JN.indexOf(n); this.b = BONES.map(([a, b]) => [i(a), i(b), d(a, b)]); this.k = KEEP.map(([a, b, l]) => [i(a), i(b), l]); this.dt = 1 / 110; }
  start(B, v, spin = 0) { const w = B.w; JN.forEach((n, i) => { const p = this.x[i]; B.world(p, J[n][0], J[n][1] - B.D.com, J[n][2]); const r = T[0].subVectors(p, B.p), u = T[1].crossVectors(w, r).multiplyScalar(.5).add(v); u.x += (Math.random() - .5) * .7; u.y += (Math.random() - .5) * .5; u.z += (Math.random() - .5) * .7; if (spin) { const f = T[2].set(0, 0, -1).applyQuaternion(B.q); u.addScaledVector(f, spin * (p.y - B.p.y - .4)); } this.o[i].copy(p).addScaledVector(u, -this.dt); }); this.slow = 0; this.knock = 0; }
  mid(o) { return o.copy(this.x[3]).add(this.x[4]).multiplyScalar(.5); }
  step(dt, env) {
    const k = dt / this.dt, X = this.x, O = this.o, d = T[0]; this.dt = dt; this.knock = 0; let sp = 0;
    for (let i = 0; i < X.length; i++) { const x = X[i], o = O[i], w = x.y < -.05 && env.h(x.x, x.z, x.y) < -.3; d.subVectors(x, o).multiplyScalar(k * (w ? 1 - 3 * dt : 1 - .08 * dt)); d.y -= (w ? G * (1 - Math.min(2.2, -x.y * 5)) : G) * dt * dt; o.copy(x); x.add(d); sp = Math.max(sp, d.length() / dt); }
    for (let it = 0; it < 7; it++) {
      for (const [a, b, l] of this.b) { d.subVectors(X[b], X[a]); const L = d.length() || 1e-5; d.multiplyScalar((L - l) / L * .5); X[a].add(d); X[b].sub(d); }
      for (const [a, b, l] of this.k) { d.subVectors(X[b], X[a]); const L = d.length() || 1e-5; if (L < l) { d.multiplyScalar((L - l) / L * .5); X[a].add(d); X[b].sub(d); } }
      if (it > 4) for (let i = 0; i < X.length; i++) { const x = X[i], o = O[i], r = RAD[i], g = env.h(x.x, x.z, x.y); if (x.y < g + r) { const vy = x.y - o.y; if (vy / dt < -2.5) this.knock = Math.max(this.knock, -vy / dt); x.y = g + r; o.y = x.y + Math.min(0, vy) * .22; const hx = x.x - o.x, hz = x.z - o.z, L = Math.hypot(hx, hz); if (L > 1e-6) { const m = Math.max(0, L - 13 * dt * dt) / L; o.x = x.x - hx * m; o.z = x.z - hz * m; } } }
    }
    const out = (x, o, nx, nz, p, i) => { x.x += nx * p; x.z += nz * p; const vx = x.x - o.x, vz = x.z - o.z, vn = vx * nx + vz * nz; if (vn < 0) { this.knock = Math.max(this.knock, -vn / dt); o.x += nx * vn * 1.15; o.z += nz * vn * 1.15; } };
    for (let i = 0; i < X.length; i++) { const x = X[i], o = O[i], r = RAD[i];
      if (env.ext) for (const c of env.ext) { if (c.gone || c.h && x.y > c.y0 + c.h) continue; let ax = x.x - c.x, az = x.z - c.z; if (Math.abs(ax) > 6 || Math.abs(az) > 6) continue; if (c.len) { const t = clamp(ax * c.fx + az * c.fz, -c.len, c.len); ax -= c.fx * t; az -= c.fz * t; } const L = Math.hypot(ax, az), R = c.r + r; if (c.kick && x.y > (env.h(c.x, c.z) + 1.45)) continue; if (L < R && L > 1e-4) out(x, o, ax / L, az / L, R - L, i); }
      if (env.boxes) for (const b of env.boxes) { if (x.y > b[5] + b[6]) continue; const c = Math.cos(b[4]), s = Math.sin(b[4]), dx = x.x - b[0], dz = x.z - b[1], u = dx * c - dz * s, v = dx * s + dz * c, ex = b[2] / 2 + r - Math.abs(u), ez = b[3] / 2 + r - Math.abs(v); if (ex <= 0 || ez <= 0) continue; const su = Math.sign(u) || 1, sv = Math.sign(v) || 1; if (ex < ez) out(x, o, su * c, -su * s, ex, i); else out(x, o, sv * s, sv * c, ez, i); } }
    this.slow = sp < .7 ? this.slow + dt : 0;
  }
}
const WHT = [.88, .885, .88], MAG = [.69, .10, .42], BLK = [.12, .125, .14], GLV = [.06, .06, .065];
// one piece per limb, each running from 0 along +y to its length
export function limbs() {
  const seg = (L, r, col, end) => { const g = new Geo(); tube(g, r.map((q, i) => [0, L * i / (r.length - 1), 0]), r, col, 10, 10); end?.(g, L); return g; }, len = (a, b) => Math.hypot(...J[a].map((q, i) => q - J[b][i]));
  const torso = new Geo(), H = .43; for (const s of [-1, 1]) tube(torso, [[s * .08, -.06, 0], [s * .085, .10, 0], [s * .10, .28, 0], [s * .10, H + .02, 0]], [.115, .115, .135, .085], MAG, 10, 12); tube(torso, [[-.17, H - .02, 0], [.17, H - .02, 0]], [.085, .085], MAG, 10, 10); tube(torso, [[-.11, -.02, 0], [.11, -.02, 0]], [.125, .125], WHT, 10, 10); tube(torso, [[0, H, 0], [0, H + .12, 0]], [.065, .055], [.10, .10, .10], 10, 8);
  const head = new Geo(), v0 = 0, N = 14, Q = (i, j) => { const t = i / N * 6.28319, f = j / 9 * Math.PI; return [Math.sin(f) * Math.cos(t) * .125, Math.cos(f) * .140, Math.sin(f) * Math.sin(t) * .150]; }; for (let j = 0; j < 9; j++) for (let i = 0; i < N; i++) head.quad(Q(i, j), Q(i + 1, j), Q(i + 1, j + 1), Q(i, j + 1), WHT, 9); head.smooth(v0, .2); rbox(head, 0, -.06, -.135, .16, .10, .11, .035, WHT, 9); rbox(head, 0, .01, -.115, .175, .070, .06, .022, [.03, .035, .045], 9); rbox(head, 0, .10, -.15, .20, .018, .20, .008, MAG, 9, -.18);
  const arm = seg(len('sL', 'eL'), [.062, .058, .048], MAG), fore = seg(len('eL', 'aL'), [.048, .040, .034], MAG, (g, L) => rbox(g, 0, L + .035, 0, .085, .11, .05, .022, GLV, 0)), thigh = seg(len('hL', 'kL'), [.098, .085, .064], WHT), shin = seg(len('kL', 'fL'), [.064, .058, .050], BLK, (g, L) => rbox(g, 0, L + .02, -.07, .095, .085, .27, .03, BLK, 0));
  return { torso, head, arm, fore, thigh, shin };
}
const X0 = v3(), Y0 = v3(), Z0 = v3(), A0 = v3(), B0 = v3();
export function poseRag(rag, m) { // m: meshes { torso, head, arm: [L, R], fore, thigh, shin }
  const X = rag.x, set = (o, a, dir, side) => { Y0.copy(dir).normalize(); X0.copy(side).addScaledVector(Y0, -side.dot(Y0)); if (X0.lengthSq() < 1e-6) X0.set(1, 0, 0); X0.normalize(); Z0.crossVectors(X0, Y0); m4.makeBasis(X0, Y0, Z0); o.quaternion.setFromRotationMatrix(m4); o.position.copy(a); };
  const sh = A0.addVectors(X[1], X[2]).multiplyScalar(.5).clone(), hp = B0.addVectors(X[3], X[4]).multiplyScalar(.5).clone(), side = v3().subVectors(X[2], X[1]).add(X[4]).sub(X[3]).normalize(), up = v3().subVectors(sh, hp); set(m.torso, hp, up, side); set(m.head, X[0], v3().subVectors(X[0], sh), side);
  for (const [k, i] of [[0, 0], [1, 1]]) { set(m.arm[k], X[1 + i], v3().subVectors(X[5 + i], X[1 + i]), side); set(m.fore[k], X[5 + i], v3().subVectors(X[7 + i], X[5 + i]), side); set(m.thigh[k], X[3 + i], v3().subVectors(X[9 + i], X[3 + i]), side); set(m.shin[k], X[9 + i], v3().subVectors(X[11 + i], X[9 + i]), side); }
}
/* ---- dents: vertices near the blow are pushed in, further for harder blows ---- */
export function dent(mesh, h) { // h: { l: place from the centre of mass, d: direction in, v: speed }
  const g = mesh.geometry, a = g.getAttribute('position'); let b = mesh.userData.base; if (!b) { b = mesh.userData.base = a.array.slice(); if (mesh.userData.shared) { const c = new THREE.InstancedBufferGeometry(); for (const k in g.attributes) c.setAttribute(k, k === 'position' ? new THREE.BufferAttribute(a.array.slice(), 3) : g.attributes[k]); c.setIndex(g.index); c.instanceCount = g.instanceCount; c.boundingSphere = g.boundingSphere; mesh.geometry = c; mesh.userData.shared = false; return dent(mesh, h); } }
  const P = a.array, R = .34 + Math.min(.55, h.v * .040), D = Math.min(.34, Math.max(0, h.v - 2) * .021), x = h.l.x, y = h.l.y + (h.com ?? .55), z = h.l.z, d = h.d; if (D < .012) return false; for (let i = 0; i < P.length; i += 3) { const r = Math.hypot(P[i] - x, P[i + 1] - y, P[i + 2] - z); if (r > R) continue; const n = Math.sin(P[i] * 23 + P[i + 1] * 31) * Math.sin(P[i + 2] * 27 + 1), q = 1 - r / R, k = D * q * q * (3 - 2 * q) * (1 + .5 * n); const w = Math.hypot(P[i] - b[i], P[i + 1] - b[i + 1], P[i + 2] - b[i + 2]); if (w > .42) continue; P[i] += d.x * k; P[i + 1] += d.y * k * .6 - k * .10; P[i + 2] += d.z * k; } a.needsUpdate = true; return true;
}
export function mend(mesh) { const b = mesh.userData.base; if (!b) return; const a = mesh.geometry.getAttribute('position'); a.array.set(b); a.needsUpdate = true; }
/* ---- loose bits ---- */
export class Bits {
  constructor(mat, group, paint) { this.n = 22; this.sets = [[[.05, .05, .055], 0, .11], [paint, 12, .13], [[.55, .60, .62], 13, .06]].map(([c, id, s]) => { const g = new Geo(); g.box(0, -s * .15, 0, s, s * .3, s * 1.5, c, id, .4); g.box(s * .5, 0, s * .2, s * .4, s * .25, s * .7, c, id, 1.1); const q = Geo.inst(g.build([[0, 0, 0, 0]]), Array.from({ length: this.n }, () => [0, -99, 0, 0])); q.boundingSphere = new THREE.Sphere(v3(), 1e5); const m = new THREE.Mesh(q, mat); m.renderOrder = 2; m.frustumCulled = false; m.visible = false; group.add(m); return { m, a: q.getAttribute('iP'), p: Array.from({ length: this.n }, () => ({ l: 0 })), i: 0 }; }); }
  burst(P, v, n, k = 1) { for (const [i, s] of this.sets.entries()) for (let c = 0; c < n * (i === 2 ? 1.3 : 1); c++) { const p = s.p[s.i = (s.i + 1) % this.n], a = Math.random() * 6.28, r = (1 + Math.random() * 3) * k; Object.assign(p, { x: P.x, y: P.y + Math.random() * .3, z: P.z, vx: v.x * .55 + Math.cos(a) * r, vy: 1 + Math.random() * 3.4 * k, vz: v.z * .55 + Math.sin(a) * r, l: 7, r: a, w: (Math.random() - .5) * 18 }); } }
  update(dt, h) { for (const s of this.sets) { let on = false; for (let i = 0; i < this.n; i++) { const p = s.p[i]; if (p.l <= 0) continue; on = true; p.l -= dt; if (p.vy !== 0) { p.vy -= G * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.w * dt; const g = h(p.x, p.z, p.y) + .02; if (p.y < g) { p.y = g; if (p.vy > -1) { p.vy = 0; p.w = 0; } else { p.vy *= -.35; p.vx *= .55; p.vz *= .55; p.w *= .5; } } } s.a.setXYZW(i, p.x, p.l > 0 ? p.y - Math.max(0, .4 - p.l) * .5 : -99, p.z, p.r); } s.m.visible = on; if (on) s.a.needsUpdate = true; } }
}
