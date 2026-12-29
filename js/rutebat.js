// The timetable of M/S Harrytur: she lies stern to at the terminal in Kristiansand, goes out by Østergapet, is away in Denmark
// for a little while, comes back, swings round in the harbour and backs in to the ramp.
const PATH = [[-1542, -5845], [-1507.4, -5769], [-1474, -5696], [-1456, -5630], [-1457, -5550], [-1446, -5430], [-1408, -5300], [-1330, -5060], [-1140, -4730], [-880, -4440], [-480, -4205], [60, -3980], [900, -3400], [2000, -2200], [2950, -800], [3380, 500], [3330, 1300], [3260, 2300], [3300, 3300], [3420, 4150], [3560, 5200], [3700, 6600]], TURN = 640, V = 13.9, clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export class Rutebat {
  constructor() { const P = PATH, Q = [P[0].map((v, k) => 2 * v - P[1][k]), ...P, P[P.length - 1].map((v, k) => 2 * v - P[P.length - 2][k])]; this.q = []; for (let i = 1; i < Q.length - 2; i++) { const [a, b, c, d] = Q.slice(i - 1, i + 3), n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 12); for (let k = 0; k < n; k++) { const t = k / n; this.q.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); } } this.q.push(P[P.length - 1]); this.L = [0]; for (let i = 1; i < this.q.length; i++) this.L.push(this.L[i - 1] + Math.hypot(this.q[i][0] - this.q[i - 1][0], this.q[i][1] - this.q[i - 1][1])); this.n = this.L[this.L.length - 1]; this.s = 9000; this.v = V; this.st = 'inn'; this.t = 0; this.w = 0; }
  at(s) { s = clamp(s, 0, this.n); let a = 0, b = this.L.length - 1; while (b - a > 1) { const m = a + b >> 1; if (this.L[m] > s) b = m; else a = m; } const t = (s - this.L[a]) / (this.L[b] - this.L[a] || 1), p = this.q[a], q = this.q[b]; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }
  ax(s) { if (s >= 0) return this.at(s); const a = this.at(0), b = this.at(40); return [a[0] + (b[0] - a[0]) * s / 40, a[1] + (b[1] - a[1]) * s / 40]; }
  dir(s) { const a = this.ax(s - 55), b = this.ax(s + 55); return Math.atan2(b[0] - a[0], -(b[1] - a[1])); }
  kai(t = 25) { this.fri = null; this.st = 'kai'; this.s = 0; this.v = 0; this.t = t; }
  // moves on by dt and says where she is: [x, z, heading, speed along the heading, out of sight]
  step(dt) {
    if (this.fri) return this.sist = this.fri.steg(dt); this.t += dt; const to = (v, a) => { this.v += clamp(v - this.v, -a * dt, a * dt); }, st = this.st, go = s => { this.st = s; this.t = 0; }; let turn = 0;
    if (st === 'kai') { this.v = 0; this.s = 0; if (this.t > 95) { go('ut'); this.tut = 1; } }
    else if (st === 'ut') { to(Math.min(this.maks || V, 1.6 + this.s * .0125), .16); this.s += this.v * dt; if (this.s >= this.n) go('borte'); }
    else if (st === 'borte') { this.s = this.n; if (this.t > 70) { this.v = V; go('inn'); } }
    else if (st === 'inn') { to(clamp((this.s - TURN) * .0125, .8, this.maks || V), .16); this.s -= this.v * dt; turn = 1; if (this.s <= TURN + 1) go('snu'); }
    else if (st === 'snu') { this.v = 0; turn = 1 - clamp(this.t / 75, 0, 1); turn = turn * turn * (3 - 2 * turn); if (this.t > 77) go('bakk'); }
    else { to(-clamp(this.s * .03, .4, 4.2), .12); this.s += this.v * dt; if (this.s <= .4) go('kai'); }
    const [x, z] = this.at(this.s); return this.sist = [x, z, this.dir(this.s) + Math.PI * turn, st === 'inn' ? this.v : st === 'ut' || st === 'bakk' ? this.v : 0, this.st === 'borte']; }
}
