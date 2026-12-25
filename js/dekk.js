// The deck of a boat to walk on. What can be stood on and what stands in the way is measured from the same model you see from the helm:
// it is cut into small cubes once, and each column of them remembers from where to where it is solid. u runs to starboard, w aft, y up.
import * as THREE from 'three';
export const STEP = .44; const Q = .08, HODE = 1.42, R = .17, v = new THREE.Vector3(), RING = Array.from({ length: 10 }, (_, i) => [Math.cos(i * .6283), Math.sin(i * .6283)]);
// where a rail begins so close to the house that there would be no way past: [x from, to, z from, to, y from, to], on both sides
const PORT = { cruiser: [[1.32, 1.70, -2.3, -1.3, 1.44, 2.0]] }; PORT.redning = PORT.cruiser;
// from a wheelhouse you step out on the deck behind it
const UT = { cruiser: [0, 2.3], redning: [0, 2.3], sjark: [0, 1.5] };
export class Dekk {
  constructor(rig, k) {
    rig.g.updateWorldMatrix(true, true); const inv = rig.g.matrixWorld.clone().invert(), skip = new Set(rig.g.userData.arms || []), T = [], lo = [1e9, 1e9], hi = [-1e9, -1e9], m = new THREE.Matrix4();
    const visit = o => { if (skip.has(o)) return; const g = o.geometry; if (g?.index) { m.multiplyMatrices(inv, o.matrixWorld); const P = g.getAttribute('position'), n = P.count, A = new Float32Array(n * 3); for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); A[i * 3] = v.x; A[i * 3 + 1] = v.y; A[i * 3 + 2] = v.z; } T.push([A, g.index.array]); for (const i of g.index.array) if (A[i * 3 + 1] < 3.4) { lo[0] = Math.min(lo[0], A[i * 3]); hi[0] = Math.max(hi[0], A[i * 3]); lo[1] = Math.min(lo[1], A[i * 3 + 2]); hi[1] = Math.max(hi[1], A[i * 3 + 2]); } } for (const c of o.children) visit(c); }; visit(rig.g);
    const W = this.W = Math.ceil((hi[0] - lo[0]) / Q) + 3, L = this.L = Math.ceil((hi[1] - lo[1]) / Q) + 3, H = 66; this.x0 = lo[0] - Q; this.z0 = lo[1] - Q; const B = new Uint8Array(W * L * H), top = new Float32Array(W * L * H), s = Q * .55;
    for (const [A, I] of T) for (let k = 0; k < I.length; k += 3) { const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3, X = A[a], Y = A[a + 1], Z = A[a + 2], ux = A[b] - X, uy = A[b + 1] - Y, uz = A[b + 2] - Z, wx = A[c] - X, wy = A[c + 1] - Y, wz = A[c + 2] - Z, n = Math.max(1, Math.ceil(Math.max(Math.hypot(ux, uy, uz), Math.hypot(wx, wy, wz), Math.hypot(ux - wx, uy - wy, uz - wz)) / s)); if (Math.min(Y, Y + uy, Y + wy) > H * Q) continue;
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const p = i / n, q = j / n, y = Y + uy * p + wy * q, h = (y + .16) / Q | 0; if (y < -.16 || h >= H) continue; const o = (((X + ux * p + wx * q - this.x0) / Q | 0) + ((Z + uz * p + wz * q - this.z0) / Q | 0) * W) * H + h; if (!B[o] || y > top[o]) top[o] = y; B[o] = 1; } }
    for (const [a, b, c, d, y0, y1] of PORT[k] || []) for (const s of [1, -1]) for (let x = a; x < b; x += Q / 2) for (let z = c; z < d; z += Q / 2) { const o = (((s * x - this.x0) / Q | 0) + ((z - this.z0) / Q | 0) * W) * H; for (let h = (y0 + .16) / Q | 0; h < (y1 + .16) / Q; h++) B[o + h] = 0; }
    this.C = Array.from({ length: W * L }, (_, i) => { const o = i * H, r = []; let a = -1; for (let h = 0; h <= H; h++) { const b = h < H && B[o + h]; if (b && a < 0) a = h; else if (!b && a >= 0) { r.push([a * Q - .16, top[o + h - 1]]); a = -1; } } return r; }); }
  col(x, z) { const i = (x - this.x0) / Q | 0, j = (z - this.z0) / Q | 0; return x < this.x0 || z < this.z0 || i >= this.W || j >= this.L ? null : this.C[i + j * this.W]; }
  // clear of the hull altogether
  out(x, z) { const c = this.col(x, z); return !c || !c.length || c[c.length - 1][1] < .1; }
  // the highest place to stand at x, z that is not above lim, with room for you over it
  floor(x, z, lim) { const c = this.col(x, z); let f = null; if (c) for (let i = 0; i < c.length; i++) { const y = c[i][1]; if (y > lim || y < .02) continue; if (i + 1 < c.length && c[i + 1][0] - y < HODE) continue; f = y; } return f; }
  // does anything between knee and head stand within reach
  stop(x, z, y) { let n = 0; for (const r of [R, R * .5]) for (const [a, b] of RING) { const c = this.col(x + a * r, z + b * r); if (c) for (const s of c) if (s[1] > y + STEP && s[0] < y + HODE) { n += r === R ? 1 : 4; break; } } return n; }
  // from x0, z0 at height y to x, z: the floor there, or null. One who came down close to a wall may always walk away from it
  ok(x, z, y, x0, z0) { const f = this.floor(x, z, y + STEP); if (f === null || f < y - 1.3) return null; const h = Math.max(f, y), n = this.stop(x, z, h); return n < 4 || x0 !== undefined && n <= this.stop(x0, z0, h) && n < 30 ? f : null; }
  // how high up it is open above y
  roof(x, z, y) { const c = this.col(x, z); if (c) for (const s of c) if (s[0] > y + .9) return s[0]; return 99; }
  // everywhere you can get to from x, z: [[x, z, y] ...]
  reach(x, z, y) { const s = .16, seen = new Set([0]), o = [[x, z, y, 0, 0]]; for (let i = 0; i < o.length && i < 6000; i++) { const [a, b, h, I, J] = o[i]; for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (I + p) * 4096 + J + q; if (seen.has(n)) continue; const f = this.ok(a + p * s, b + q * s, h, a, b); if (f === null) continue; seen.add(n); o.push([a + p * s, b + q * s, f, I + p, J + q]); } } return o; }
  // where you come to stand when you let go of the wheel: the nearest spot from which most of the deck can be reached
  spot(eye, k) { if (UT[k]) { const [x, z] = UT[k], f = this.floor(x, z, 1.2); if (f !== null && this.stop(x, z, f) < 4) return { p: [x, f, z], n: 9 }; } let best = null; const T = [], K = q => Math.round(q[0] / .32) * 4096 + Math.round(q[1] / .32); for (let r = 0; r < 2.6; r += .16) for (let i = 0; i < (r ? 16 : 1); i++) { const x = eye.x + Math.cos(i * .3927) * r, z = eye.z + .12 + Math.sin(i * .3927) * r, f = this.floor(x, z, eye.y - .55); if (f === null || f < eye.y - 2.3 || this.stop(x, z, f) > 3) continue; if (T.some(t => t.has(K([x, z])))) continue; const R = this.reach(x, z, f); T.push(new Set(R.map(K))); const n = R.length * .0256, w = Math.min(n, 5) - r * 1.3; if (!best || w > best.w) best = { w, p: [x, f, z], n }; } return best; }
}
