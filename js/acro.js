// Aerobatics under the paraglider. The pilot is a pendulum of length R below a centre that keeps drifting on
// and sinks: height is what pays for the speed. First a swing the other way, then through the bottom and over the top.
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, TAU = Math.PI * 2, G = 9.81, R = 8.5, TOP = 2.75, LOW = 45;
const ease = (k, dt) => 1 - Math.exp(-dt * k);
// which way the lines point, from the pilot to the wing
export function up(g) { const p = g.pitch, r = g.roll, y = g.yaw, a = Math.sin(r), b = Math.cos(r) * Math.sin(p); return [a * Math.cos(y) - b * Math.sin(y), Math.cos(r) * Math.cos(p), a * Math.sin(y) + b * Math.cos(y)]; }
const pick = i => { const s = i.steer || 0, l = i.lean || 0; if (Math.max(Math.abs(s), Math.abs(l)) < .42) return null; return Math.abs(s) > Math.abs(l) ? { ax: 1, s: Math.sign(s), n: 'Rull' } : l > 0 ? { ax: 0, s: 1, n: 'Looping' } : { ax: 0, s: -1, n: 'Tumbling' }; };
const say = (g, n, k) => { const c = g.chain ||= { all: 0, kinds: new Set() }; c.all++; c.kinds.add(n); g.tr = { n, k, all: c.kinds.size > 1 ? c.all : 0 }; g.ev = 'triks'; };
const begin = (g, o) => { const U = up(g); g.ac = { ...o, ph: 0, t: 0, k: 0, C: [g.x + U[0] * R, g.y + U[1] * R, g.z + U[2] * R], V: g.ac ? g.ac.V : [g.vx, g.vy, g.vz], a: [g.pitch, g.roll], w: g.ac ? g.ac.w : [g.wp, g.wr] }; g.hold = null; };
// called while in the air; true while a manoeuvre has the controls
export function acro(g, dt, inp) {
  const on = !!inp.trick; if (!on) g.tw = 0; g.lowT = Math.max(0, (g.lowT || 0) - dt);
  if (!g.ac) {
    if (!on) return false; if (g.agl < LOW) { if (!g.lowT) { g.ev = 'lavt'; g.lowT = 3; } return false; } g.tw = (g.tw || 0) + dt; const p = pick(inp); if (!p && g.tw < .38) return false; g.chain = null; begin(g, p || { heli: Math.sign(g.steer) || 1, n: 'Helikopter' }); g.sp = g.wo = 0;
  }
  const o = g.ac, V = o.V, [fx, fz] = g.dir(), W = g.wind; o.t += dt; let sink, run, kv = 2.2;
  g.Y = (g.Y || 0) + ((o.heli && o.ph < 2 ? o.heli * 2.7 : 0) - (g.Y || 0)) * ease(o.heli ? 2.4 : 4, dt); g.yaw += g.Y * dt;
  const rest = (i, k, c) => { o.w[i] += (-k * Math.sin(o.a[i]) - c * o.w[i]) * dt; };
  if (o.heli) { // flat spin right under the wing, like a maple seed
    const p = on ? pick(inp) : null; if (p && o.t > .5) { begin(g, p); return acro(g, dt, inp); }
    o.w[0] += ((.12 - o.a[0]) * 8 - o.w[0] * 4) * dt; o.w[1] += ((-o.heli * .10 - o.a[1]) * 8 - o.w[1] * 4) * dt; sink = -4.6; run = .8; kv = 1.5; o.n2 = (o.n2 || 0) + Math.abs(g.Y) * dt; if (o.n2 >= TAU) { o.n2 -= TAU; say(g, o.n, ++o.k); }
    if ((!on || g.agl < 24) && o.ph < 2) { o.ph = 2; o.t = 0; o.w[0] -= 1.5; } if (o.ph === 2) { run = 9; sink = -2; if (o.t > .9) return done(g); }
  } else if (o.ph < 2) {
    const i = o.ax, s = o.s, a = o.a[i] * s; let w = o.w[i] * s; sink = -6.5; run = i ? 10 : 5;
    if (o.ph === 0) { w += ((-1.0 - a) * 10 - w * 4.6) * dt; sink = -10; if (a < -.62 || o.t > 1.3) o.ph = 1; }
    else { const E = .5 * w * w * R * R + G * R * (1 - Math.cos(a)), T = .5 * (TOP * R) ** 2; w += -G / R * Math.sin(a) * dt + clamp((T - E) * 1.7 / (R * R * Math.max(w, .6)), 0, 8) * dt; }
    o.w[i] = w * s; rest(1 - i, 9, 4.5);
    if (a > TAU - .02 && w > 0) { o.a[i] -= TAU * s; say(g, o.n, ++o.k); const p = on && g.agl > LOW - 6 ? pick(inp) || o : null; if (!p) { o.ph = 2; o.t = 0; } else if (p.n !== o.n || p.s !== o.s) { o.ax = p.ax; o.s = p.s; o.n = p.n; o.ph = 0; o.t = 0; o.k = 0; } }
  } else { // out again: what is left of the swing carries you up
    rest(0, 1.9, 2); rest(1, 1.9, 2); sink = o.t < .9 ? 3.5 : -1; run = 10; if (o.t > 2.4 || o.t > .5 && Math.abs(o.a[0]) + Math.abs(o.a[1]) < .32 && Math.abs(o.w[0]) + Math.abs(o.w[1]) < .7) return done(g);
  }
  for (const i of [0, 1]) o.a[i] += o.w[i] * dt; g.pitch = o.a[0]; g.roll = o.a[1]; g.wp = o.w[0]; g.wr = o.w[1];
  V[0] += (fx * run + W[0] * .5 - V[0]) * ease(1.3, dt); V[2] += (fz * run + W[1] * .5 - V[2]) * ease(1.3, dt); V[1] += (sink - V[1]) * ease(kv, dt); for (let i = 0; i < 3; i++) o.C[i] += V[i] * dt;
  const U = up(g), x = o.C[0] - U[0] * R, y = o.C[1] - U[1] * R, z = o.C[2] - U[2] * R; g.vx = (x - g.x) / dt; g.vy = (y - g.y) / dt; g.vz = (z - g.z) / dt; g.x = x; g.y = y; g.z = z; const v = Math.hypot(g.vx, g.vy, g.vz); g.speed = g.va = v; g.load = o.heli ? 1.2 : (o.w[0] ** 2 + o.w[1] ** 2) * R / G + U[1];
  g.vario *= Math.exp(-dt * 3); g.thr *= Math.exp(-dt * 3); g.br += ((o.ph < 2 ? .75 : .15) - g.br) * ease(5, dt); g.rpm += (.22 - g.rpm) * ease(3, dt); const cl = Math.sin(o.t * 21) * .02; g.wing[0] += (clamp(-o.w[0] * .05, -.16, .16) + cl - g.wing[0]) * ease(6, dt); g.wing[1] += (clamp(o.w[1] * .06, -.2, .2) - g.wing[1]) * ease(6, dt); g.ears = 0;
  // pilot or sail against ground, roofs and sea
  const lo = g.ground(x, z); g.agl = y - 1.02 - Math.max(lo, 0); const wx = x + U[0] * 6.9, wy = y + U[1] * 6.9 - 1.6, wz = z + U[2] * 6.9, wl = g.ground(wx, wz); if (g.agl < 0 || wy < Math.max(wl, 0)) { const sea = g.agl < 0 ? lo < .15 : wl < .15; g.ev = sea ? 'sjo' : 'krasj'; g.slam = sea ? .7 : 0; g.hit = sea ? 0 : 1; g.mode = 'ut'; g.t2 = 0; g.ac = null; }
  return true;
}
function done(g) { const [fx, fz] = g.dir(); g.ac = null; g.Y = 0; g.va = clamp(g.vx * fx + g.vz * fz, 8.5, 17); const W = g.wind, y = clamp(g.vy, -6, 6); g.ex = [g.vx - fx * g.va - W[0] * .5, g.vy - y, g.vz - fz * g.va - W[1] * .5]; g.vy = y; g.hold = null; g.tw = 0; g.lowT = Math.max(g.lowT, 1); return true; }
