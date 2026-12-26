// Where the roads run: signed distance to the edge of carriageway and of path, and how gravelly it is, 1.25 m a point.
// Sixteen squares of 320 m round you lie in one sheet that wraps round, as the ground does; the wheels read the same squares.
import { U } from './glsl.js';
import { blank, write, pic } from './ruter.js';
const T = 256, S = 320, mod = (a, n) => (a % n + n) % n;
export class RoadMap {
  constructor(r, base, D, n = 4) { this.r = r; this.base = base; this.D = D; this.n = n; this.all = new Set(D.r); this.cpu = new Map(); this.busy = new Map(); this.jobs = []; this.files = new Map(); this.slot = new Array(n * n).fill(null); this.rect = [0, 0, -1, -1]; const c = document.createElement('canvas'); c.width = c.height = T; this.cx = c.getContext('2d', { willReadFrequently: true }); this.cx.globalCompositeOperation = 'copy'; }
  open() { if (this.tex) return; const g = this.r.getContext(), N = this.n * T; this.tex = blank(this.r, N, N, g.RGBA8, 1, 1); U.tRoad.value = this.tex; U.uRO.value.set(this.D.ox, this.D.oz, 1 / (this.n * S), 1); this.slot.fill(null); this.b = null; }
  close() { if (!this.tex) return; this.tex.free(); this.tex = null; U.tRoad.value = null; U.uRO.value.w = 0; this.cpu.clear(); this.jobs.length = 0; this.busy.clear(); this.files.clear(); this.slot.fill(null); this.b = null; U.uRW.value.set(0, 0, -1, -1); }
  again() { if (this.tex) { this.close(); this.open(); } }
  bytt(base, D) { this.close(); this.base = base; this.D = D; this.all = new Set(D.r); this.p = this.q = null; }
  key(i, j) { return i * 1024 + j; }
  file(n) { let f = this.files.get(n); if (!f) { this.files.set(n, f = pic(this.base + 'r' + n + '.webp')); f.catch(() => this.files.delete(n)); if (this.files.size > 5) this.files.delete(this.files.keys().next().value); } return f; }
  want(i, j) { const b = this.b; return !!b && i >= b[0] && j >= b[1] && i < b[0] + this.n && j < b[1] + this.n; }
  has(i, j) { const k = this.key(i, j); return this.slot[mod(i, this.n) * this.n + mod(j, this.n)] === k && this.cpu.has(k); }
  *lay(i, j, I) {
    const g = this.r.getContext(), k = this.key(i, j), n = this.n, s = mod(i, n) * n + mod(j, n); let d; if (I) { this.cx.drawImage(I, -(i & 3) * T, -(j & 3) * T); d = new Uint8Array(this.cx.getImageData(0, 0, T, T).data.buffer); const m = new Uint8Array(T * T * 2); for (let a = 0, b = 0; b < m.length; a += 4, b += 2) { m[b] = d[a]; m[b + 1] = d[a + 1] & 254 | d[a + 2] >> 7; } this.cpu.set(k, m); } else { d = new Uint8Array(T * T * 4); this.cpu.set(k, null); } yield; if (!this.want(i, j)) { this.cpu.delete(k); return; }
    if (this.slot[s] !== null) { this.slot[s] = null; this.fit(); } write(this.r, this.tex, mod(i, n) * T, mod(j, n) * T, T, T, g.RGBA, g.UNSIGNED_BYTE, d); write(this.r, this.tex); this.slot[s] = k; this.fit(); if (this.jobs.length < 2 && this.busy.size < 2) this.rv = (this.rv || 0) + 1; }
  fit() { const [px, pz] = this.p || [0, 0], ok = (i0, i1, j0, j1) => { for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) if (!this.want(i, j) || !this.has(i, j)) return false; return true; }; let a = px, b = pz, c = px, d = pz; if (!ok(a, a, b, b)) { U.uRW.value.set(0, 0, -1, -1); return; } for (let go = 1; go;) { go = 0; if (ok(a - 1, a - 1, b, d)) { a--; go = 1; } if (ok(c + 1, c + 1, b, d)) { c++; go = 1; } if (ok(a, c, b - 1, b - 1)) { b--; go = 1; } if (ok(a, c, d + 1, d + 1)) { d++; go = 1; } } U.uRW.value.set(this.D.ox + a * S, this.D.oz + b * S, this.D.ox + (c + 1) * S, this.D.oz + (d + 1) * S); }
  update(x, z, ms = 2) {
    if (!this.tex) return; const n = this.n, u = (x - this.D.ox) / S, v = (z - this.D.oz) / S, h = n / 2, b = this.b, far = (a, c) => Math.abs(a - h - c) > .7; this.p = [Math.floor(u), Math.floor(v)]; if (!b || far(u, b[0]) || far(v, b[1])) { this.b = [!b || far(u, b[0]) ? Math.round(u - h) : b[0], !b || far(v, b[1]) ? Math.round(v - h) : b[1]]; for (const k of [...this.cpu.keys()]) { const i = Math.floor(k / 1024 + .25); if (!this.want(i, k - i * 1024)) this.cpu.delete(k); } this.fit(); } else if (!this.q || this.q[0] !== this.p[0] || this.q[1] !== this.p[1]) this.fit(); this.q = this.p;
    if (this.busy.size < 4) { const L = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = this.b[0] + i, c = this.b[1] + j, k = this.key(a, c); if (!this.has(a, c) && !this.busy.has(k)) L.push([Math.hypot(a + .5 - u, c + .5 - v), a, c, k]); } L.sort((a, b) => a[0] - b[0]); for (const [, a, c, k] of L.slice(0, 4 - this.busy.size)) { const f = (a >> 2) + '_' + (c >> 2), job = {}; this.busy.set(k, job); (this.all.has(f) ? this.file(f) : Promise.resolve(null)).then(I => { if (this.busy.get(k) === job) this.jobs.push([k, this.lay(a, c, I)]); }, () => setTimeout(() => this.busy.delete(k), 3000)); } }
    const end = performance.now() + ms; while (this.jobs.length && performance.now() < end) if (this.jobs[0][1].next().done) this.busy.delete(this.jobs.shift()[0]); }
  ready(x, z) { return this.cpu.has(this.key(Math.floor((x - this.D.ox) / S), Math.floor((z - this.D.oz) / S))); }
  px(i, j, c) { const a = Math.floor(i / T), b = Math.floor(j / T), m = this.cpu.get(a * 1024 + b); return m ? m[((j - b * T) * T + i - a * T) * 2 + c] : 0; }
  // is the way made of gravel or earth?
  grus(x, z) { return (this.px(Math.floor((x - this.D.ox) / 1.25), Math.floor((z - this.D.oz) / 1.25), 1) & 1) === 1; }
  // [distance to the edge of the carriageway, of path or car park]; inside is positive
  at(x, z) { const u = (x - this.D.ox) / 1.25 - .5, v = (z - this.D.oz) / 1.25 - .5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, f = c => ((this.px(i, j, c) * (1 - a) + this.px(i + 1, j, c) * a) * (1 - b) + (this.px(i, j + 1, c) * (1 - a) + this.px(i + 1, j + 1, c) * a) * b - 127.5) * .05; return [f(0), f(1)]; }
}
