// Boats that give way: a boat that is hit is pushed, turns, heels over and is drawn back by its moorings.
// Everything lies still and costs nothing until something touches it.
export const MASS = { jet: 450, bat: 1450, jolle: 260, open: 650, trukket: 800, rib: 900, cuddy: 1300, snekke: 1900, cruiser: 4200, redning: 7800, seil: 2300, sjofly: 1700, heli: 1400, sail: 4600, sjark: 8500, skute: 38000, ferry: 9e6, konge: 2e7, redflaate: 1400 };
import { LEN } from './mooring.js';
export const HALF = { ...LEN, jet: [1.6, .60], bat: [2.95, 1.2], sail: [5.4, 1.6], skute: [8.4, 2.2], ferry: [52, 6.5], konge: [105, 13], redflaate: [2.62, 2.5] };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, live = new Set();
export class Float {
  // o: kind, x, z, yaw (home), c (its collider), put(x, z, yaw, roll), hold: pull of the moorings, near(x, z): colliders round it, free(x, z): is it water
  constructor(o) { Object.assign(this, { hold: .85, slack: .45, s: 1 }, o); const [l, b] = HALF[o.k]; this.hl = l * this.s; this.hb = b * this.s; this.m = (MASS[o.k] || 1500) * this.s ** 3; this.I = this.m * (this.hl * this.hl + this.hb * this.hb) / 3 * 1.35; this.still(); const c = this.c; c.m = this.m; c.float = this; }
  still() { this.dx = this.dz = this.da = this.r = 0; this.vx = this.vz = this.w = this.vr = 0; this.t = 0; this.wall = null; }
  // an impulse j (kg m/s) along -n, met at px, pz
  hit(j, nx, nz, px, pz) {
    if (this.m > 1e6) return; const x = this.x + this.dx, z = this.z + this.dz, y = this.yaw + this.da, ix = -nx * j, iz = -nz * j, rx = Math.cos(y), rz = Math.sin(y), side = (ix * rx + iz * rz) / this.m; this.vx += ix / this.m; this.vz += iz / this.m; this.w = clamp(this.w + ((px - x) * iz - (pz - z) * ix) / this.I, -1.6, 1.6); this.vr = clamp(this.vr - side * .45 / Math.max(.8, this.hb), -1.7, 1.7);
    if (!live.has(this)) { live.add(this); this.wall = null; } this.t = 0; }
  walls() { // the moorings lie tight: whatever it already touches at rest is not a collision
    const L = []; for (const c of this.near?.(this.x, this.z) || []) if (c !== this.c && !c.gone && c.x > -9000 && Math.hypot(c.x - this.x, c.z - this.z) < this.hl + (c.len || 0) + c.r + 5) L.push([c, Math.max(0, ...this.pen(c, this.x, this.z, this.yaw).map(p => p[0]))]); return this.wall = L; }
  pen(c, x, z, y) { const fx = Math.sin(y), fz = -Math.cos(y), e = this.hl - this.hb, o = []; for (const s of [-1, -.5, 0, .5, 1]) { const px = x + fx * e * s, pz = z + fz * e * s; let ox = px - c.x, oz = pz - c.z; if (c.len) { const t = clamp(ox * c.fx + oz * c.fz, -c.len, c.len); ox -= c.fx * t; oz -= c.fz * t; } const L = Math.hypot(ox, oz) || 1e-3; o.push([this.hb + c.r - L, ox / L, oz / L, px - ox / L * this.hb, pz - oz / L * this.hb]); } return o; }
  step(dt) {
    const y = this.yaw + this.da, fx = Math.sin(y), fz = -Math.cos(y), vl = this.vx * fx + this.vz * fz, vs = -this.vx * fz + this.vz * fx, kl = Math.exp(-dt * (.28 + Math.abs(vl) * .10)), ks = Math.exp(-dt * (.75 + Math.abs(vs) * .45)); this.vx = fx * vl * kl - fz * vs * ks; this.vz = fz * vl * kl + fx * vs * ks; this.w *= Math.exp(-dt * (.9 + Math.abs(this.w) * .8));
    // lines go tight past their slack, and lie nearly loose inside it
    const d = Math.hypot(this.dx, this.dz), pull = d < 1e-4 ? 0 : (Math.max(0, d - this.slack) * this.hold * 2.2 + Math.min(d, this.slack) * this.hold * .35) / d; this.vx -= this.dx * pull * dt; this.vz -= this.dz * pull * dt; if (d > this.slack) { const q = Math.exp(-dt * this.hold * .9); this.vx *= q; this.vz *= q; } this.w -= this.da * this.hold * 1.5 * dt; this.vr += (-this.r * 7.5 - this.vr * 1.05) * dt; this.r = clamp(this.r + this.vr * dt, -.42, .42);
    let nx = this.x + this.dx + this.vx * dt, nz = this.z + this.dz + this.vz * dt, na = y + this.w * dt; const gx = Math.sin(na), gz = -Math.cos(na); // aground?
    if (this.free) for (const s of [1, -1, 0]) if (!this.free(nx + gx * this.hl * .9 * s, nz + gz * this.hl * .9 * s) && this.free(this.x + Math.sin(this.yaw) * this.hl * .9 * s, this.z - Math.cos(this.yaw) * this.hl * .9 * s)) { nx = this.x + this.dx; nz = this.z + this.dz; na = y; this.vx *= -.25; this.vz *= -.25; this.w *= -.3; break; }
    for (const [c, rest] of this.wall || this.walls()) { let b = null; for (const p of this.pen(c, nx, nz, na)) if (!b || p[0] > b[0]) b = p; const over = b[0] - rest; if (over <= 0) continue; const [, mx, mz, px, pz] = b, o = c.float, M = o ? o.m / (o.m + this.m) : 1; nx += mx * over * M; nz += mz * over * M; const vn = (this.vx - (c.vx || 0)) * mx + (this.vz - (c.vz || 0)) * mz; if (vn < -.02) { const j = -1.2 * vn * (o ? this.m * M : this.m); this.vx += mx * j / this.m; this.vz += mz * j / this.m; this.w = clamp(this.w + ((px - nx) * mz * j - (pz - nz) * mx * j) / this.I, -1.6, 1.6); if (o && -vn > .12) { o.hit(j, mx, mz, px, pz); this.knock?.(-vn); } } }
    this.dx = nx - this.x; this.dz = nz - this.z; this.da = na - this.yaw; this.t += dt; if (this.t > 1.5 && Math.hypot(this.dx, this.dz) < .02 && Math.abs(this.da) < .006 && Math.abs(this.r) < .004 && Math.hypot(this.vx, this.vz) < .03 && Math.abs(this.vr) < .02) { this.still(); live.delete(this); }
    this.show(); }
  show() { const x = this.x + this.dx, z = this.z + this.dz, y = this.yaw + this.da, c = this.c; c.x = x; c.z = z; if (c.len) { c.fx = Math.sin(y); c.fz = -Math.cos(y); } if (!this.own) { c.vx = this.vx; c.vz = this.vz; } this.put?.(x, z, y, this.r); }
}
// one boat among many drawn together: iP holds x, y, z and turn, iS.w holds 1 + heel
export const inst = (mesh, i) => (x, z, y, r) => { const P = mesh.geometry.getAttribute('iP'), S = mesh.geometry.getAttribute('iS'); P.setX(i, x); P.setZ(i, z); P.setW(i, -y); S.setW(i, 1 + r); P.needsUpdate = S.needsUpdate = true; };
let left = 0; export function drift(dt) { if (!live.size) return; left = Math.min(left + dt, .1); while (left > 1 / 90) { left -= 1 / 60; for (const f of [...live]) f.step(1 / 60); } }
export const drop = f => live.delete(f), moving = () => live.size, calm = () => { for (const f of [...live]) { f.still(); f.show(); } live.clear(); };
