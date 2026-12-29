// Wind sea from a real wave spectrum. Three looping patches are computed once at load
// with an FFT: a big one that moves the surface (and carries the jet ski), and two finer
// ones that only shape the light.
import * as THREE from 'three';
import { SEA, swell, env, SWELL_GLSL, WAKE, wake } from './donning.js';
const TAU = Math.PI * 2, G = 9.81;
export const N = 128;
export const CAS = [
  { L: 187, T: 16, F: 64, lo: 0, hi: TAU / 7, seed: 3 },
  { L: 31, T: 6, F: 64, lo: TAU / 7, hi: TAU / .95, seed: 11 },
  { L: 5.3, T: 2, F: 48, lo: TAU / .95, hi: 1e9, seed: 23 },
];
const WDIR = [Math.cos(-.62), Math.sin(-.62)]; // waves run towards the north-east, in from the Skagerrak
const rev = new Uint16Array(N), cs = new Float32Array(N / 2), sn = new Float32Array(N / 2);
for (let i = 0, b = Math.log2(N); i < N; i++) { let r = 0; for (let k = 0; k < b; k++) if (i >> k & 1) r |= 1 << (b - 1 - k); rev[i] = r; }
for (let i = 0; i < N / 2; i++) { cs[i] = Math.cos(TAU * i / N); sn[i] = Math.sin(TAU * i / N); }
const tr = new Float32Array(N), ti = new Float32Array(N);
function fft1(re, im, o, st) {
  for (let i = 0; i < N; i++) { const j = o + rev[i] * st; tr[i] = re[j]; ti[i] = im[j]; }
  for (let s = 1; s < N; s <<= 1) { const w = N / 2 / s;
    for (let k = 0; k < s; k++) { const c = cs[k * w], d = sn[k * w];
      for (let i = k; i < N; i += 2 * s) { const j = i + s, x = tr[j] * c - ti[j] * d, y = tr[j] * d + ti[j] * c; tr[j] = tr[i] - x; ti[j] = ti[i] - y; tr[i] += x; ti[i] += y; } } }
  for (let i = 0; i < N; i++) { const j = o + i * st; re[j] = tr[i]; im[j] = ti[i]; }
}
function fft2(re, im) { for (let y = 0; y < N; y++) fft1(re, im, y * N, 1); for (let x = 0; x < N; x++) fft1(re, im, x, N); }
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function phillips(kx, kz) { // developed sea at about 9 m/s plus a longer swell
  const k = Math.hypot(kx, kz); if (k < 1e-5) return 0;
  const c = (kx * WDIR[0] + kz * WDIR[1]) / k, Lw = 8.8 * 8.8 / G, w = Math.exp(-1 / (k * Lw) ** 2) / k ** 4;
  const spread = c > 0 ? .12 + .88 * c ** 4 : .05, sw = TAU / 48, s2 = Math.exp(-(((k - sw) / (.32 * sw)) ** 2)) * (c > .8 ? 1 : 0) * 62;
  return w * spread * Math.exp(-k * k * .000004) + s2;
}
import { stack } from './bilder.js';
const Q = 8000; // the sea's shape is kept in whole steps of an eighth of a millimetre
export class Waves {
  constructor() { this.disp = CAS.map(c => null); this.uniforms = {}; }
  // generator so that the page can show progress while it works
  *bake(r) {
    let done = 0; const total = CAS.reduce((a, c) => a + c.F, 0);
    for (let ci = 0; ci < 3; ci++) {
      const C = CAS[ci], R = rng(C.seed), n2 = N * N, h0r = new Float32Array(n2), h0i = new Float32Array(n2), KX = new Float32Array(n2), KZ = new Float32Array(n2), OM = new Float32Array(n2);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const i = y * N + x, kx = TAU * (x < N / 2 ? x : x - N) / C.L, kz = TAU * (y < N / 2 ? y : y - N) / C.L, k = Math.hypot(kx, kz); KX[i] = kx; KZ[i] = kz;
        const u = Math.sqrt(-2 * Math.log(R() + 1e-9)), a = TAU * R(); OM[i] = Math.round(Math.sqrt(G * k) / (TAU / C.T)) * TAU / C.T;
        if (k < C.lo || k >= C.hi || x === N / 2 || y === N / 2) continue;
        const s = Math.sqrt(phillips(kx, kz) / 2) * TAU / C.L; h0r[i] = u * Math.cos(a) * s; h0i[i] = u * Math.sin(a) * s;
      }
      // scale the big patch to a known height; the finer ones follow the same spectrum
      if (ci === 0) { let e = 0; for (let i = 0; i < n2; i++) e += h0r[i] ** 2 + h0i[i] ** 2; this.k = .40 / Math.sqrt(e * 2); }
      const gain = this.k * [1, 1.25, 1.7][ci], chop = [1.15, 1.0, .8][ci];
      const D = ci < 2 ? new Int16Array(n2 * C.F * 3) : null; let top = .01; const S = new Uint8Array(n2 * C.F * 4);
      const ar = new Float32Array(n2), ai = new Float32Array(n2), br = new Float32Array(n2), bi = new Float32Array(n2), sS = [.7, 1.1, 1.1][ci], cell = C.L / N; let mss = 0;
      for (let f = 0; f < C.F; f++) {
        const t = f / C.F * C.T;
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          const i = y * N + x, j = ((N - y) % N) * N + (N - x) % N, k = Math.hypot(KX[i], KZ[i]); if (k < 1e-6) { ar[i] = ai[i] = br[i] = bi[i] = 0; continue; }
          const c = Math.cos(OM[i] * t), s = -Math.sin(OM[i] * t), c2 = c, s2 = -s;
          const hr = h0r[i] * c - h0i[i] * s + h0r[j] * c2 + h0i[j] * s2, hi = h0r[i] * s + h0i[i] * c + h0r[j] * s2 - h0i[j] * c2;
          const nx = KX[i] / k, nz = KZ[i] / k, xr = hi * nx, xi = -hr * nx, zr = hi * nz, zi = -hr * nz; // -i k/|k| h
          ar[i] = hr - xi; ai[i] = hi + xr; br[i] = zr; bi[i] = zi; // h + i*dx , dz
        }
        fft2(ar, ai); fft2(br, bi);
        const o = f * n2;
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          const i = y * N + x, xp = y * N + (x + 1) % N, xm = y * N + (x + N - 1) % N, yp = ((y + 1) % N) * N + x, ym = ((y + N - 1) % N) * N + x, q = gain * chop / (2 * cell);
          const h = ar[i] * gain, dx = -ai[i] * gain * chop, dz = -br[i] * gain * chop;
          const jxx = 1 - (ai[xp] - ai[xm]) * q, jzz = 1 - (br[yp] - br[ym]) * q, jxz = -(ai[yp] - ai[ym]) * q;
          const g2 = gain / (2 * cell), sx = (ar[xp] - ar[xm]) * g2 / Math.max(jxx, .35), sz = (ar[yp] - ar[ym]) * g2 / Math.max(jzz, .35), J = jxx * jzz - jxz * jxz;
          if (D) { const p = (o + i) * 3; D[p] = Math.max(-32000, Math.min(32000, dx * Q)); D[p + 1] = Math.max(-32000, Math.min(32000, h * Q)); D[p + 2] = Math.max(-32000, Math.min(32000, dz * Q)); top = Math.max(top, Math.abs(dx), Math.abs(h), Math.abs(dz)); }
          const p = (o + i) * 4; mss += sx * sx + sz * sz;
          S[p] = Math.max(0, Math.min(255, sx / sS * 127.5 + 128)); S[p + 1] = Math.max(0, Math.min(255, sz / sS * 127.5 + 128)); S[p + 2] = Math.max(0, Math.min(255, h / [2.4, .5, .06][ci] * 127.5 + 128)); S[p + 3] = Math.max(0, Math.min(255, (1.15 - J) * 170));
        }
        if (++done % 4 === 0) yield done / total;
      }
      const g = r.getContext(); this.uniforms['tS' + ci] = { value: stack(r, N, C.F, g.RGBA8, g.UNSIGNED_BYTE, S, 8) };
      if (D) { const P = new Uint32Array(n2 * C.F), k = 1023 / (2 * top * Q); for (let i = 0; i < P.length; i++) P[i] = (Math.round(D[i * 3] * k + 511.5) | Math.round(D[i * 3 + 1] * k + 511.5) << 10 | Math.round(D[i * 3 + 2] * k + 511.5) << 20) >>> 0; this.uniforms['tD' + ci] = { value: stack(r, N, C.F, g.RGB10_A2, g.UNSIGNED_INT_2_10_10_10_REV, P) }; this.uniforms['uDs' + ci] = { value: top }; }
      this.uniforms['uMss' + ci] = { value: mss / (n2 * C.F) }; if (ci === 0) this.D = D;
    }
  }
  // displaced position of the surface particle that rests at (px,pz)
  part(px, pz, t, out) {
    const C = CAS[0], D = this.D, fr = ((t / C.T) % 1 + 1) % 1 * C.F, f0 = Math.floor(fr) % C.F, f1 = (f0 + 1) % C.F, w = fr - Math.floor(fr);
    let u = px / C.L * N, v = pz / C.L * N; const iu = Math.floor(u), iv = Math.floor(v); u -= iu; v -= iv;
    const x0 = (iu % N + N) % N, y0 = (iv % N + N) % N, x1 = (x0 + 1) % N, y1 = (y0 + 1) % N, n2 = N * N;
    const a = (1 - u) * (1 - v), b = u * (1 - v), c = (1 - u) * v, d = u * v;
    for (let k = 0; k < 3; k++) { const g = o => D[(o + y0 * N + x0) * 3 + k] * a + D[(o + y0 * N + x1) * 3 + k] * b + D[(o + y1 * N + x0) * 3 + k] * c + D[(o + y1 * N + x1) * 3 + k] * d; out[k] = (g(f0 * n2) * (1 - w) + g(f1 * n2) * w) / Q; }
    return out;
  }
  height(x, z, t, amp) { return WAKE.on ? this.height0(x, z, t, amp) + wake(x, z) * (WAKE.k && WAKE.k < 1 ? 1 : Math.min(1, amp * 2.4)) : this.height0(x, z, t, amp); }
  height0(x, z, t, amp) { const o = this._o || (this._o = [0, 0, 0]); if (SEA.h > .01 && SEA.on && (SEA.gale ? amp / SEA.amp > .30 : Math.hypot(x - SEA.x, z - SEA.z) < SEA.R)) { const s = this._s || (this._s = [0, 0, 0]); let px = x, pz = z; for (let i = 0; i < 4; i++) { this.part(px, pz, t, o); swell(px, pz, t, s, amp); px = x - o[0] * amp - s[0]; pz = z - o[2] * amp - s[2]; } this.part(px, pz, t, o); swell(px, pz, t, s, amp); return o[1] * amp + s[1]; } let px = x, pz = z; for (let i = 0; i < 3; i++) { this.part(px, pz, t, o); px = x - o[0] * amp; pz = z - o[2] * amp; } this.part(px, pz, t, o); return o[1] * amp; }
}
export const WAVE_GLSL = SWELL_GLSL + /* glsl */`
uniform sampler2DArray tD0,tD1,tS0,tS1,tS2; uniform float uMss0,uMss1,uMss2,uDs0,uDs1;
const vec3 LL=vec3(187.,31.,5.3);
vec4 arr(sampler2DArray t,vec2 u,float T,float F,float lod){float f=fract(uTime/T)*F,a=floor(f);return mix(textureLod(t,vec3(u,mod(a,F)),lod),textureLod(t,vec3(u,mod(a+1.,F)),lod),f-a);}
vec4 arrg(sampler2DArray t,vec2 u,float T,float F){float f=fract(uTime/T)*F,a=floor(f);return mix(texture(t,vec3(u,mod(a,F))),texture(t,vec3(u,mod(a+1.,F))),f-a);}
float seaAmp(vec2 p){vec2 u=wuv(p);float e=texture(tSea,clamp(u,vec2(.002),vec2(.998))).r;return uAmp*e*1.6;}
`;
