// The ground mesh with its heights worked out by the page instead of by the graphics card. Some cards (PowerVR in Pixel 10 among
// them) lose a mesh that reads its heights from pictures, and the land then vanishes. Here each corner is handed over ready made.
import * as THREE from 'three';
import { WORLD } from './glsl.js';
import { pic } from './bilder.js';
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, fr = x => x - Math.floor(x);
export const chan = (im, w, h, c) => { const v = document.createElement('canvas'); v.width = w; v.height = h; const x = v.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, o = new Uint8Array(w * h); for (let i = 0; i < o.length; i++) o[i] = d[i * 4 + c]; v.width = 1; return o; };
export class Land {
  constructor(e, T) {
    this.e = e; this.T = T; this.M = T.N + 1; this.rock = null; this.fo = null; this.L = []; this.ver = -1; this.job = null; const N = T.N, h = N / 2, M = this.M, P = new Float32Array(M * M * 2); for (let z = 0, i = 0; z < M; z++) for (let x = 0; x < M; x++) { P[i++] = x - h; P[i++] = z - h; } const pos = new THREE.BufferAttribute(P, 2);
    const idx = hole => { const I = []; for (let z = -h; z < h; z++) for (let x = -h; x < h; x++) { if (hole && x >= -h / 2 + 2 && x < h / 2 - 2 && z >= -h / 2 + 2 && z < h / 2 - 2) continue; const a = (z + h) * M + x + h, b = a + 1, c = a + M, d = c + 1; if ((x + z) & 1) I.push(a, c, b, b, c, d); else I.push(a, c, d, a, d, b); } return new THREE.BufferAttribute(M * M > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1); }, i0 = idx(false), i1 = idx(true);
    for (let l = 0; l < T.lv.length; l++) { const g = new THREE.BufferGeometry(), a = new THREE.BufferAttribute(new Float32Array(M * M * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', pos); g.setAttribute('aY', a); g.setIndex(l ? i1 : i0); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); this.L.push({ g, a, x: 1e9, z: 1e9, s: 0, id: '' }); } this.tmp = new Float32Array(M * M * 4);
  }
  // the grain of the rock and where the forest stands, read once
  place(w, base) { this.fo = null; const k = w.id === 'main' ? .5 : 1, oz = w.oz; pic(base + (k < 1 ? 'mats.webp' : base.endsWith('/v') ? '/mgrov.webp' : 'g/mgrov.webp')).then(im => { if (WORLD.id !== w.id || WORLD.oz !== oz) return; this.fw = im.width * k | 0; this.fh = im.height * k | 0; this.fo = chan(im, this.fw, this.fh, 0); this.ver = -1; }, () => 0); }
  rk(x, y) { const R = this.rock; if (!R) return 0; x = fr(x) * 64; y = fr(y) * 64; const i = x | 0, j = y | 0, a = x - i, b = y - j, k = (i + 1) & 63, l = ((j + 1) & 63) * 64, o = j * 64; return ((R[o + i] * (1 - a) + R[o + k] * a) * (1 - b) + (R[l + i] * (1 - a) + R[l + k] * a) * b) / 255 - .5; }
  main(x, z) { const { W, H, res } = WORLD, h = this.e.h; if (!h) return -26; const u = Math.max(1, Math.min(W - 3.01, x / res - .5)), v = Math.max(1, Math.min(H - 3.01, z / res - .5)), i = u | 0, j = v | 0, f = u - i, g = v - j, w = t => { const s = 1 - t; W4[0] = s * s * s / 6; W4[1] = (4 - 6 * t * t + 3 * t * t * t) / 6; W4[3] = t * t * t / 6; W4[2] = 1 - W4[0] - W4[1] - W4[3]; }; w(f); const a0 = W4[0], a1 = W4[1], a2 = W4[2], a3 = W4[3]; w(g); let y = 0; for (let q = 0; q < 4; q++) { const o = (j - 1 + q) * W + i - 1; y += W4[q] * (h[o] * a0 + h[o + 1] * a1 + h[o + 2] * a2 + h[o + 3] * a3); } return y * .02 - 32; }
  // corner i of a mesh with step s: [height, the coarser mesh's height at the even neighbour, grain, far forest]
  set(Y, k, x, z, s, ev) { if (ev) { if (s < 6) { this.one(Y, k, x, z, s * 2); const t = Y[k] + Y[k + 2]; this.one(Y, k, x, z, s); Y[k + 1] = t; return; } this.one(Y, k, x, z, s); Y[k + 1] = Y[k] + Y[k + 2]; return; } this.one(Y, k, x, z, s); }
  one(Y, k, x, z, s) {
    const e = this.e, det = WORLD.id !== 'main', x0 = WORLD.ox, z0 = WORLD.oz, x1 = x0 + WORLD.sx, z1 = z0 + WORLD.sz, X = Math.max(x0 + 3, Math.min(x1 - 3, x)), Z = Math.max(z0 + 3, Math.min(z1 - 3, z)), od = Math.max(x0 - x, x - x1, z0 - z, z - z1, 0), at = det ? s < 3 ? (a, b) => e.hS(a, b) : (a, b) => e.hAt(a, b) : (a, b) => this.main(a, b);
    let y = at(X, Z), d = 0, f = 0; if (od > 0) { if (det) y = y > 1.5 ? y : Math.min(y - od * .05, -6); else { y = y > 1.5 ? y + Math.min(od * .03, 26) * (1 + .8 * this.rk(x / 2600, z / 2600)) + 12 * this.rk(x / 900, z / 900) : Math.min(y - od * .05, -6); if (z > z1) y = Math.min(y, -6); } }
    if (y > -.2 && s < 6 && !od) { const q = Math.max(1.2, s), gx = (at(X + q, Z) - y) / q, gz = (at(X, Z + q) - y) / q, ny = 1 / Math.sqrt(1 + gx * gx + gz * gz), r = this.rk(x / 26, z / 26) * 1.15 + this.rk((x * .8 + z * .6) / 61, (-x * .6 + z * .8) / 61) * 2.1; d = r * (det ? .18 + .34 * ss(.90, .66, ny) : .62) * ss(-.2, 2.2, y) * ss(.995, .95, ny) * (s < 3 ? 1 : .6); if (det && Math.abs(d) > .02 && e.roadMap) { const q = e.roadMap.at(x, z); d *= 1 - ss(-2.4, -.5, Math.max(q[0], q[1])); } }
    const F = this.fo; if (F && y > 1 && !od) { const u = Math.min(this.fw - 1, (x - x0) / WORLD.sx * this.fw | 0), v = Math.min(this.fh - 1, (z - z0) / WORLD.sz * this.fh | 0), m = F[v * this.fw + u] / 255; if (det) f = m * (4.5 + 5 * (this.rk(x / 47, z / 47) + .1)); else y += m * (6 + 3.5 * this.rk(x / 47, z / 47)); }
    Y[k] = y; Y[k + 2] = d; Y[k + 3] = f; }
  // a corner between two of the coarser mesh slides toward its even neighbour: its height there
  even(Y, i, j) { const M = this.M; if ((i | j) & 1) Y[(j * M + i) * 4 + 1] = Y[((j - (j & 1)) * M + i - (i & 1)) * 4 + 1]; }
  // move one mesh to a new middle, keeping the corners both have
  move(q, x, z, s) {
    const M = this.M, h = this.T.N / 2, dx = Math.round((x - q.x) / s), dz = Math.round((z - q.z) / s), keep = q.s === s && q.id === WORLD.id && Math.abs(dx) < M && Math.abs(dz) < M, A = q.a.array, B = this.tmp; const i0 = keep ? Math.max(0, -dx) : 0, i1 = keep ? Math.min(M, M - dx) : 0, j0 = keep ? Math.max(0, -dz) : 0, j1 = keep ? Math.min(M, M - dz) : 0;
    for (let j = j0; j < j1; j++) { const o = ((j + dz) * M + i0 + dx) * 4; B.set(A.subarray(o, o + (i1 - i0) * 4), (j * M + i0) * 4); } for (let p = 0; p < 2; p++) for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { if (j >= j0 && j < j1 && i >= i0 && i < i1) { i = i1 - 1; continue; } if (p) this.even(B, i, j); else this.set(B, (j * M + i) * 4, x + (i - h) * s, z + (j - h) * s, s, !((i | j) & 1)); }
    q.a.array = B; this.tmp = A; q.x = x; q.z = z; q.s = s; q.id = WORLD.id; q.a.needsUpdate = true; }
  // the ground itself has changed (a square has come in): go over the meshes again, a little a frame
  *again() { const M = this.M, h = this.T.N / 2; for (const q of this.L) { for (let j = 0; j < M; j++) { const A = q.a.array; for (let i = 0; i < M; i++) this.set(A, (j * M + i) * 4, q.x + (i - h) * q.s, q.z + (j - h) * q.s, q.s, !((i | j) & 1)); for (let i = 0; i < M; i++) this.even(A, i, j); if (j % 4 === 3) yield; } q.a.needsUpdate = true; yield; } }
  update() { const v = WORLD.id === 'main' ? (this.e.h ? 1e6 : -2) : this.e.ground.ver * 8 + this.e.ground.fine + 1 + (this.e.roadMap?.rv || 0) * 1e6; if (v !== this.ver) { this.ver = v; this.job = this.again(); } if (this.job) { const end = performance.now() + 1.6; while (performance.now() < end) if (this.job.next().done) { this.job = null; break; } } }
}
const W4 = [0, 0, 0, 0];
