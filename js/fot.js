// On foot: walk, climb a step, go in through doors, up on the loft, and off the end of the pier if you do not look out.
import { LOFT, F, CX } from './indoor.js';
import { stepY } from './oksoy.js';
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, R = .24;
export class Walker {
  constructor(e) { this.e = e; this.p = { kind: 'fot' }; this.colliders = []; this.extra = []; this.reset(0, 0, 0); }
  dir() { return [Math.sin(this.yaw), -Math.cos(this.yaw)]; }
  // what is under you: rock and road, bridge, quays and decks, the floors of the boathouse
  floor(x, z, y) { const e = this.e; if (e.room) return e.room.floor ? e.room.floor(x, z, y) : e.room.y; const s = x > 2260 && z > 2075 && x < 2280 && z < 2092 ? stepY((a, b) => e.gS(a, b), x, z) : null; return Math.max(e.bua ? e.bua.floor(x, z, y) : -99, e.kanon && x < -2640 && x > -2840 && z > -206 && z < -8 ? e.kanon.floor(x, z, y) : -99, e.gS(x, z, y), s !== null && s <= y + .1 ? s : -99); }
  reset(x, z, yaw, y) { Object.assign(this, { x, z, yaw, pitch: 0, vx: 0, vy: 0, vz: 0, speed: 0, roll: 0, steer: 0, thr: 0, rpm: 0, br: 0, hit: 0, slam: 0, air: 0, inW: false, bob: 0, amp: 0, ev: null, climb: null, sink: 0, eye: 1.62, land: 0, on: 'fjell', stepped: 0, wet: 0, t2: 0, swim: 0, surf: 0, rise: 0, duck: 0, D: 0 }); this.y = this.e.worlds?.paulen ? this.floor(x, z, y ?? 99) : 0; this.safe = this.y > -.7 ? [x, z, yaw, this.y] : [278.2, 621, 0, 1.3]; }
  step(dt, inp) {
    this.hit = 0; this.slam = 0; const e = this.e, b = e.bua; this.yaw += (inp.turn || 0) * dt * 2.3; this.land *= Math.exp(-dt * 9);
    if (this.climb) { const c = this.climb; c.t = Math.min(1, c.t + dt / (c.d || 1.5)); const t = c.t, k = t * t * (3 - 2 * t), up = c.b[1] > c.a[1], v = up ? Math.min(1, k * 1.25) : Math.max(0, k * 1.25 - .25), h = up ? Math.max(0, k * 1.6 - .6) : Math.min(1, k * 1.6); this.x = c.a[0] + (c.b[0] - c.a[0]) * h; this.z = c.a[2] + (c.b[2] - c.a[2]) * h; this.y = c.a[1] + (c.b[1] - c.a[1]) * v; this.bob += dt * 3; this.vx = this.vz = this.vy = 0; if (t >= 1) this.climb = null; this.headroom(dt); return; }
    if (this.swim) return this.stroke(dt, inp); if (this.o2 < 1) this.o2 = Math.min(1, this.o2 + dt / 7);
    // sideways and forwards; push the stick all the way to run
    const m = Math.min(1, Math.hypot(inp.steer, inp.fwd || 0)), run = inp.run || m > .93 && (inp.fwd || 0) > .6 && !this.inn ? 1 : 0, top = this.sink > .3 ? 1.1 : this.inn ? 1.9 : run ? 5.2 : 2.3, v = top * m, [fx, fz] = this.dir(), k = m > .05 ? v / Math.max(.05, Math.hypot(inp.steer, inp.fwd || 0)) : 0, wx = (fx * (inp.fwd || 0) - fz * inp.steer) * k, wz = (fz * (inp.fwd || 0) + fx * inp.steer) * k, g = 1 - Math.exp(-dt * (this.air > .05 ? 1.2 : 11)); this.vx += (wx - this.vx) * g; this.vz += (wz - this.vz) * g;
    const x0 = this.x, z0 = this.z, y0 = this.y; let x = x0 + this.vx * dt, z = z0 + this.vz * dt; [x, z] = this.push(x, z, y0);
    let f = this.floor(x, z, y0 + .5); const rise = f - y0, d = Math.hypot(x - x0, z - z0);
    // too steep to walk up: slide along instead
    if (rise > .12 && rise > d * 1.5 + .22) { const a = this.floor(x, z0, y0 + .5), c = this.floor(x0, z, y0 + .5), ok = q => q - y0 <= .34; if (ok(a) && Math.abs(x - x0) > 1e-5) { z = z0; f = a; } else if (ok(c) && Math.abs(z - z0) > 1e-5) { x = x0; f = c; } else { x = x0; z = z0; f = this.floor(x0, z0, y0 + .5); } }
    if (e.room?.turn) this.yaw += e.room.turn(x0, z0, x, z, y0);
    this.x = x; this.z = z; this.vy -= 9.81 * dt; let y = y0 + this.vy * dt; const vy0 = this.vy;
    if (y <= f || this.vy <= 0 && y - f < .34 && this.air < .05) { if (this.air > .22) { this.land = Math.min(.22, this.air * .22); this.ev = 'ned'; } const s = y < f ? 1 - Math.exp(-dt * 16) : 1 - Math.exp(-dt * 22); y = Math.abs(y0 - f) < .002 ? f : y0 + (f - y0) * s; if (y0 - f > .6) y = Math.min(y, y0); this.vy = 0; this.air = 0; } else this.air += dt;
    this.y = y; const w = Math.max(e.waterY(x, z), -.2); this.sink = Math.max(0, w - y); this.inW = this.sink > .15;
    if (!e.room && this.sink > 1.0) { this.dip(vy0 < -2.2 ? 1 : 0); return; }
    if (!this.inW && !this.air && y > .5) { this.sT = (this.sT || 0) + dt; if (this.sT > .6) { this.sT = 0; const q = this.floor(x + 1.0 * Math.sign(this.vx || 1), z, y + .5), r = this.floor(x, z + 1.0 * Math.sign(this.vz || 1), y + .5); if (Math.min(q, r) > y - .5) this.safe = [x, z, this.yaw, y + .3]; } }
    this.speed = Math.hypot(this.x - x0, this.z - z0) / dt; this.inn = e.room ? e.room.inn : b ? b.inside(x, z, y) : false; const st = this.speed / (run ? 1.05 : .74), pb = this.bob; if (!this.air) this.bob += st * dt * Math.PI; this.amp += ((this.air ? 0 : Math.min(1, this.speed / 2.3)) - this.amp) * (1 - Math.exp(-dt * 8)); if (Math.floor(this.bob / Math.PI) !== Math.floor(pb / Math.PI) && this.speed > .4) { this.stepped = run ? 1 : .6; const deck = b && b.floor(x, z, y + .1) > y - .1; this.on = this.inW ? 'vann' : this.inn ? 'gulv' : deck || e.bridge?.deck(x, z) != null && y > 4 ? 'brygge' : e.roads && Math.max(...e.roads.at(x, z)) > -.3 ? 'grus' : 'fjell'; }
    this.headroom(dt);
  }
  // into the water. deep: with a splash, down under for a moment. The body lies flat: y is now your chest, the eye just above it
  dip(deep, y) { const w = this.e.waterY(this.x, this.z); this.y = y ?? this.y + this.eye - .25; this.eye = .25; this.swim = 1; this.o2 ??= 1; this.climb = null; this.surf = !deep && this.y > w - .7 ? 1 : 0; this.vy = deep ? clamp(this.vy * .45, -3, -1.2) : 0; this.rise = deep === 1 ? 1.6 : 0; this.duck = deep ? .7 : 0; this.air = 0; this.land = 0; this.ev = deep ? 'plask' : 'uti'; }
  // swimming: where you look is where you go. On the surface you stay there until you look down or let yourself sink
  stroke(dt, inp) {
    const e = this.e, x0 = this.x, y0 = this.y, z0 = this.z, w = e.waterY(x0, z0), U = e.under, fwd = inp.fwd || 0, m = Math.min(1, Math.hypot(inp.steer, fwd)), fast = inp.run || m > .93 ? 1 : 0, empty = this.o2 <= 0, [fx, fz] = this.dir(); let up = inp.up || 0; if (this.rise > 0) { this.rise -= dt; up = Math.max(up, .7); } if (empty) up = 1; this.duck = Math.max(0, this.duck - dt);
    if (this.surf && !empty && (up < -.1 || this.pitch < -.34 && fwd > .25)) { this.surf = 0; this.duck = .8; this.vy = -.7; this.ev = 'ned2'; }
    const s = this.surf, cp = s ? 1 : Math.cos(this.pitch), sp = s ? 0 : Math.sin(this.pitch), kick = 1 + .22 * Math.sin(this.bob * 2), k = m > .05 ? (fast ? 3.1 : 1.9) * m * kick * (s ? .82 : 1) / Math.max(.05, Math.hypot(inp.steer, fwd)) : 0, g = 1 - Math.exp(-dt * 2.8), wx = (fx * cp * fwd - fz * inp.steer) * k, wz = (fz * cp * fwd + fx * inp.steer) * k; this.vx += (wx - this.vx) * g; this.vz += (wz - this.vz) * g;
    if (s) { this.vy = 0; this.y += (w - .09 - y0) * (1 - Math.exp(-dt * 10)); } else { this.vy += (sp * fwd * k + up * 1.9 - this.vy) * g; this.y = y0 + this.vy * dt; if (this.y > w - .24 && this.vy > -.06 && !this.duck) { this.surf = 1; this.ev = 'opp2'; } this.y = Math.min(this.y, w - .09); }
    let x = x0 + this.vx * dt, z = z0 + this.vz * dt; [x, z] = this.shove(x, z, this.y, w); const F = (a, b) => (U ? U.floor(a, b, y0) : e.hS(a, b)) + .42; let f = F(x, z); const lim = Math.max(y0, this.y) + .10 + 2.2 * Math.hypot(x - x0, z - z0);
    if (f > lim) { if (F(x, z0) <= lim) { z = z0; this.vz *= .5; } else if (F(x0, z) <= lim) { x = x0; this.vx *= .5; } else { x = x0; z = z0; this.vx *= .5; this.vz *= .5; } f = F(x, z); } if (f > this.y) { this.y = Math.min(Math.max(f, this.y), Math.max(this.y, y0 + dt * 4)); if (this.vy < 0) this.vy = 0; }
    this.x = x; this.z = z; const D = this.D = Math.max(0, w - this.y - .25); if (D > .12) this.o2 = Math.max(0, this.o2 - dt / (900 * (this.tank || 1)) * (1 + D / 10) * (fast ? 1.5 : 1)); if (empty && this.surf) this.dry = 1;
    this.speed = Math.hypot(x - x0, this.y - y0, z - z0) / dt; this.inW = true; this.sink = 0; this.air = 0; this.inn = false; this.on = 'vann'; this.bob += dt * (.7 + m * (fast ? 3.4 : 2.4)); this.amp += (m - this.amp) * (1 - Math.exp(-dt * 3));
    // shallow enough to stand
    const b = this.floor(x, z, w + .3); if (w - b < .80 && this.y < b + .75) { const h = this.y + this.eye; this.y = b; this.eye = clamp(h - b, .5, 1.62); this.swim = 0; this.surf = 0; this.vy = 0; this.vx *= .5; this.vz *= .5; this.land = 0; this.ev = 'opp3'; }
  }
  // out of quays, piles, hulls and wrecks
  shove(x, z, y, w) { const r = .32; for (const o of this.extra) { if (o.gone || (o.float || o.k) && y < w - (o.r > 3 ? 6 : 1.35)) continue; const dx = x - o.x, dz = z - o.z; let ox = dx, oz = dz; if (o.len) { const t = clamp(dx * o.fx + dz * o.fz, -o.len, o.len); ox -= o.fx * t; oz -= o.fz * t; } const L = Math.hypot(ox, oz), q = o.r + r; if (L < q && L > 1e-4) { x += ox / L * (q - L); z += oz / L * (q - L); } } const b = this.e.bua; if (b && b.near(x, z, 16)) for (const s of b.solid) { if (s[5] < y - .2 || s[4] > y + .4) continue; const cx = clamp(x, s[0], s[1]), cz = clamp(z, s[2], s[3]), dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz); if (d < r && d > 1e-5) { x = cx + dx / d * r; z = cz + dz / d * r; } } return this.e.under ? this.e.under.push(x, z, y) : [x, z]; }
  // a quay or a rock you can pull yourself up on
  ledge() { if (!this.swim || !this.surf) return null; const w = this.e.waterY(this.x, this.z), keep = this.extra; this.extra = []; let q = null; for (const a of [0, .45, -.45, .9, -.9, 1.4, -1.4]) { for (let r = .7; r < 2.3 && !q; r += .25) { const s = this.yaw + a, x = this.x + Math.sin(s) * r, z = this.z - Math.cos(s) * r, f = this.floor(x, z, w + 2.7); if (f < w + .12 || f > w + 2.2) continue; const [X, Z] = this.push(x, z, f); if (Math.hypot(X - x, Z - z) < .05) q = [x, f, z]; } if (q) break; } this.extra = keep; return q; }
  haul(q) { this.climb = { a: [this.x, this.y, this.z], b: q, t: 0, d: 1.2 }; this.swim = this.surf = 0; this.ev = 'opp3'; }
  headroom(dt) { const b = this.e.bua, t = Math.min(1.62, (b && !this.e.room ? b.roof(this.x, this.z, this.y) : 99) - this.y - .30); this.eye += (Math.max(.75, t) - this.eye) * (1 - Math.exp(-dt * 7)); }
  // out of walls, furniture, trunks, posts and parked cars
  push(x, z, y) {
    if (this.e.room) return this.e.room.push(x, z, y, this.x, this.z);
    const e = this.e, b = e.bua, lo = y + .36, hi = y + 1.5;
    for (let it = 0; it < 3; it++) {
      if (b && b.near(x, z, 16)) for (const s of b.solid) { if (s[5] < lo || s[4] > hi) continue; const cx = clamp(x, s[0], s[1]), cz = clamp(z, s[2], s[3]), dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz); if (d >= R) continue; if (d > 1e-5) { x = cx + dx / d * R; z = cz + dz / d * R; } else { const q = [x - s[0], s[1] - x, z - s[2], s[3] - z], m = Math.min(...q), i = q.indexOf(m); if (!i) x = s[0] - R; else if (i === 1) x = s[1] + R; else if (i === 2) z = s[2] - R; else z = s[3] + R; } }
      for (const h of this.boxes || []) { if (h.home || h[5] > y + 2.2 || h[5] + h[6] < y + .5) continue; if (h.rund) { const dx = x - h[0], dz = z - h[1], L = Math.hypot(dx, dz) || 1, r = (y > h[5] + 2 ? 4.02 : 4.40) + R; if (L < r) { x = h[0] + dx / L * r; z = h[1] + dz / L * r; } continue; } const dx = x - h[0], dz = z - h[1], c = Math.cos(h[4]), t = Math.sin(h[4]), p = dx * c - dz * t, q = dx * t + dz * c, W = h[2] / 2, D = h[3] / 2, cp = clamp(p, -W, W), cq = clamp(q, -D, D); let mp = p - cp, mq = q - cq, L = Math.hypot(mp, mq), o; if (L >= R) continue; if (L > 1e-5) { mp /= L; mq /= L; o = R - L; } else { const a = W - Math.abs(p), g = D - Math.abs(q); if (a < g) { mp = Math.sign(p) || 1; mq = 0; o = a + R; } else { mp = 0; mq = Math.sign(q) || 1; o = g + R; } } x += (mp * c + mq * t) * o; z += (-mp * t + mq * c) * o; }
      for (const o of this.extra) { if (o.gone) continue; const dx = x - o.x, dz = z - o.z; let ox = dx, oz = dz; if (o.len) { const t = clamp(dx * o.fx + dz * o.fz, -o.len, o.len); ox -= o.fx * t; oz -= o.fz * t; } const L = Math.hypot(ox, oz), r = o.r + R; if (L < r && L > 1e-4) { x += ox / L * (r - L); z += oz / L * (r - L); } }
    }
    return [x, z];
  }
  ladder() { const lx = CX - .32; if (Math.abs(this.x - lx) > .75) return null; if (this.y < F + .5 && Math.abs(this.z - 627.5) < .75) return { up: 1, a: [this.x, this.y, this.z], b: [lx, LOFT, 628.95] }; if (this.y > LOFT - .3 && this.z > 628 && this.z < 629.4) return { up: 0, a: [this.x, this.y, this.z], b: [lx - .1, F, 627.15] }; return null; }
}
