// On foot: walk, climb a step, go in through doors, up on the loft, and off the end of the pier if you do not look out.
import { LOFT, F, CX } from './indoor.js';
import { stepY } from './oksoy.js';
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, R = .24;
export class Walker {
  constructor(e) { this.e = e; this.p = { kind: 'fot' }; this.colliders = []; this.extra = []; this.reset(0, 0, 0); }
  dir() { return [Math.sin(this.yaw), -Math.cos(this.yaw)]; }
  // what is under you: rock and road, bridge, quays and decks, the floors of the boathouse
  floor(x, z, y) { const e = this.e; if (e.room) return e.room.floor ? e.room.floor(x, z, y) : e.room.y; const s = x > 2260 && z > 2075 && x < 2280 && z < 2092 ? stepY((a, b) => e.gS(a, b), x, z) : null; return Math.max(e.bua ? e.bua.floor(x, z, y) : -99, e.gS(x, z, y), s !== null && s <= y + .1 ? s : -99); }
  reset(x, z, yaw, y) { Object.assign(this, { x, z, yaw, pitch: 0, vx: 0, vy: 0, vz: 0, speed: 0, roll: 0, steer: 0, thr: 0, rpm: 0, br: 0, hit: 0, slam: 0, air: 0, inW: false, bob: 0, amp: 0, ev: null, climb: null, sink: 0, eye: 1.62, land: 0, on: 'fjell', stepped: 0, wet: 0, t2: 0 }); this.y = this.e.worlds?.paulen ? this.floor(x, z, y ?? 99) : 0; this.safe = this.y > -.7 ? [x, z, yaw, this.y] : [278.2, 621, 0, 1.3]; }
  step(dt, inp) {
    this.hit = 0; this.slam = 0; const e = this.e, b = e.bua; this.yaw += (inp.turn || 0) * dt * 2.3; this.land *= Math.exp(-dt * 9);
    if (this.climb) { const c = this.climb; c.t = Math.min(1, c.t + dt / (c.d || 1.5)); const t = c.t, k = t * t * (3 - 2 * t), up = c.b[1] > c.a[1], v = up ? Math.min(1, k * 1.25) : Math.max(0, k * 1.25 - .25), h = up ? Math.max(0, k * 1.6 - .6) : Math.min(1, k * 1.6); this.x = c.a[0] + (c.b[0] - c.a[0]) * h; this.z = c.a[2] + (c.b[2] - c.a[2]) * h; this.y = c.a[1] + (c.b[1] - c.a[1]) * v; this.bob += dt * 3; this.vx = this.vz = this.vy = 0; if (t >= 1) this.climb = null; this.headroom(dt); return; }
    // sideways and forwards; push the stick all the way to run
    const m = Math.min(1, Math.hypot(inp.steer, inp.fwd || 0)), run = inp.run || m > .93 && (inp.fwd || 0) > .6 && !this.inn ? 1 : 0, top = this.sink > .3 ? 1.1 : this.inn ? 1.9 : run ? 5.2 : 2.3, v = top * m, [fx, fz] = this.dir(), k = m > .05 ? v / Math.max(.05, Math.hypot(inp.steer, inp.fwd || 0)) : 0, wx = (fx * (inp.fwd || 0) - fz * inp.steer) * k, wz = (fz * (inp.fwd || 0) + fx * inp.steer) * k, g = 1 - Math.exp(-dt * (this.air > .05 ? 1.2 : 11)); this.vx += (wx - this.vx) * g; this.vz += (wz - this.vz) * g;
    const x0 = this.x, z0 = this.z, y0 = this.y; let x = x0 + this.vx * dt, z = z0 + this.vz * dt; [x, z] = this.push(x, z, y0);
    let f = this.floor(x, z, y0 + .5); const rise = f - y0, d = Math.hypot(x - x0, z - z0);
    // too steep to walk up: slide along instead
    if (rise > .12 && rise > d * 1.5 + .22 || y0 < .5 && f < -1.02 && this.floor(x0, z0, y0 + .5) > f + .02) { const a = this.floor(x, z0, y0 + .5), c = this.floor(x0, z, y0 + .5), ok = q => q - y0 <= .34 && q > -1.0; if (ok(a) && Math.abs(x - x0) > 1e-5) { z = z0; f = a; } else if (ok(c) && Math.abs(z - z0) > 1e-5) { x = x0; f = c; } else { x = x0; z = z0; f = this.floor(x0, z0, y0 + .5); } }
    if (e.room?.turn) this.yaw += e.room.turn(x0, z0, x, z, y0);
    this.x = x; this.z = z; this.vy -= 9.81 * dt; let y = y0 + this.vy * dt;
    if (y <= f || this.vy <= 0 && y - f < .34 && this.air < .05) { if (this.air > .22) { this.land = Math.min(.22, this.air * .22); this.ev = 'ned'; } const s = y < f ? 1 - Math.exp(-dt * 16) : 1 - Math.exp(-dt * 22); y = Math.abs(y0 - f) < .002 ? f : y0 + (f - y0) * s; if (y0 - f > .6) y = Math.min(y, y0); this.vy = 0; this.air = 0; } else this.air += dt;
    this.y = y; const w = Math.max(e.waterY(x, z), -.2); this.sink = Math.max(0, w - y); this.inW = this.sink > .15;
    if (this.sink > 1.15 && !this.wet) { this.wet = 1; this.t2 = 0; this.ev = 'plask'; } if (this.wet) { this.t2 += dt; this.y = Math.max(this.y, w - 1.45 + Math.sin(this.t2 * 3) * .05); this.vy = Math.max(this.vy, -.6); this.vx *= Math.exp(-dt * 3); this.vz *= Math.exp(-dt * 3); if (this.t2 > 1.5) { const s = this.safe; this.wet = 0; this.reset(...s); this.ev = 'opp'; return; } }
    else if (!this.inW && !this.air && y > .5) { this.sT = (this.sT || 0) + dt; if (this.sT > .6) { this.sT = 0; const q = this.floor(x + 1.0 * Math.sign(this.vx || 1), z, y + .5), r = this.floor(x, z + 1.0 * Math.sign(this.vz || 1), y + .5); if (Math.min(q, r) > y - .5) this.safe = [x, z, this.yaw, y + .3]; } }
    this.speed = Math.hypot(this.x - x0, this.z - z0) / dt; this.inn = e.room ? e.room.inn : b ? b.inside(x, z, y) : false; const st = this.speed / (run ? 1.05 : .74), pb = this.bob; if (!this.air) this.bob += st * dt * Math.PI; this.amp += ((this.air ? 0 : Math.min(1, this.speed / 2.3)) - this.amp) * (1 - Math.exp(-dt * 8)); if (Math.floor(this.bob / Math.PI) !== Math.floor(pb / Math.PI) && this.speed > .4) { this.stepped = run ? 1 : .6; const deck = b && b.floor(x, z, y + .1) > y - .1; this.on = this.inW ? 'vann' : this.inn ? 'gulv' : deck || e.bridge?.deck(x, z) != null && y > 4 ? 'brygge' : e.roads && Math.max(...e.roads.at(x, z)) > -.3 ? 'grus' : 'fjell'; }
    this.headroom(dt);
  }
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
