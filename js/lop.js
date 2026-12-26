// Racing against others: three cups of three races, five rivals, points, prizes and trophies on the shelf.
import * as THREE from 'three';
import { Geo } from './objects.js';
import { Craft, JET, BOAT } from './craft.js';
import { boat } from './bater.js';
import { PB, mann } from './laan.js';
import { jetOut } from './parked.js';
import { chassis, fork, sving, bars, mcWheel, rider } from './moto.js';
import { tube } from './rigs.js';
import { F } from './indoor.js';
import { LINJE } from './loyper.js';
import { KROSS } from './krossdata.js';
import { Seiler, Rigg, LUFT } from './seil.js';
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), D = 180 / Math.PI;
export const CUP = {
  jet: { n: 'Scootercupen', k: 'Vannscooter', L: [
    { id: 'j1', n: 'Suderholmen', d: 'Tre runder rundt holmene utenfor Paulen', laps: 3, loop: 1, w: [2, 2.2] }, { id: 'j2', n: 'Langøya', d: 'To runder gjennom sundene ved Langøya', laps: 2, loop: 1, w: [.9, 1.6] }, { id: 'j3', n: 'Oksøy', d: 'Langt ut, rundt Oksøy og hjem til Paulen', laps: 1, w: [2, 2.9] }] },
  bat: { n: 'Båtcupen', k: 'Båt', L: [
    { id: 'b1', n: 'Kinn', d: 'Åttetall rundt Kinn og Store Risøya', laps: 1, loop: 1, w: [2, 2.2] }, { id: 'b2', n: 'Odderøya', d: 'Fra Østre havn rundt Odderøya', laps: 1, w: [1.1, 1.9] }, { id: 'b3', n: 'Byfjorden', d: 'Fra byfjorden forbi Kinn og hjem til Paulen', laps: 1, w: [2, 2.9] }] },
  seil: { n: 'Regattaen', k: 'Seilbåt', L: [
    { id: 's1', n: 'Paulen', d: 'Ut av bukta, rundt Vasskjær og hjem', laps: 1, w: [2, 2.1] }, { id: 's2', n: 'Kinn', d: 'Rundt Kinn og tilbake', laps: 1, w: [2, 2.2] }, { id: 's3', n: 'Oksøy', d: 'Hele veien rundt Oksøy', laps: 1, w: [2, 2.8] }] },
  mc: { n: 'Motocrosscupen', k: 'Motocross', L: [
    { id: 'm3', n: 'Berge', d: 'To runder i lyngheia på vestsida', laps: 2, loop: 1, w: [2, 2.1] }, { id: 'm1', n: 'Vardefjellet', d: 'To runder over fjellet', laps: 2, loop: 1, w: [1.2, 2] }, { id: 'kr', n: 'Crossbanen', d: 'Tre runder på jordbanen ved Vennesla', laps: 3, loop: 1, w: [2, 2], dag: 1 }] }
};
LINJE.kr = KROSS.split(' ').map(Number).filter((_, i) => i % 3 < 2).map(v => v / 10).join(' ');
const NAVN = ['Reidar', 'Synnøve', 'Tobben', 'Gunhild', 'Kalle'], COL = [[.05, .20, .52], [.95, .66, .04], [.04, .34, .16], [.70, .05, .05], [.42, .13, .48]], GOD = [1, .985, .965, .945, .92];
export const POENG = [10, 8, 6, 4, 3, 2]; const PREMIE = [1500, 1000, 700, 400, 250, 150], SUM = [5000, 2500, 1500], STEG = { jet: 190, bat: 260, mc: 95, seil: 330 }, HALV = { jet: 15, bat: 19, mc: 6.5, seil: 46 }, BREI = { jet: 3.4, bat: 5.2, mc: 2.1, seil: 7 };
/* ---- the line ---- */
export function line(id, loop, laps) { // evenly spaced points with length, direction and bend, for one lap or the whole way
  const v = LINJE[id].split(' ').map(Number), P = [[v[0], v[1]]]; for (let i = 2; i < v.length; i += 2) { const a = P[P.length - 1]; P.push([a[0] + v[i], a[1] + v[i + 1]]); } if (loop) P.push(P[0]);
  const n = P.length - 1, at = i => loop ? P[(i + n) % n] : i < 0 ? [2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1]] : i > n ? [2 * P[n][0] - P[n - 1][0], 2 * P[n][1] - P[n - 1][1]] : P[i], Q = [], st = 4; // finer, with a curve through the points
  for (let i = 0; i < n; i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], m = Math.max(1, Math.round(hyp(c[0] - b[0], c[1] - b[1]) / st)); for (let k = 0; k < m; k++) { const t = k / m, t2 = t * t, t3 = t2 * t, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3); Q.push([f(0), f(1)]); } } if (!loop) Q.push(P[n]);
  const N = Q.length, S = [0]; for (let i = 1; i < N; i++) S.push(S[i - 1] + hyp(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); const LEN = loop ? S[N - 1] + hyp(Q[0][0] - Q[N - 1][0], Q[0][1] - Q[N - 1][1]) : S[N - 1];
  const o = { Q, S, LEN, loop: !!loop, all: LEN * laps }; o.i = s => { if (loop) s = (s % LEN + LEN) % LEN; else s = clamp(s, 0, LEN); let a = 0, b = N - 1; while (b - a > 1) { const m = a + b >> 1; if (S[m] > s) b = m; else a = m; } if (S[b] <= s) a = b; return [a, s - S[a]]; };
  o.at = s => { const [a, r] = o.i(s), p = Q[a], q = a + 1 < N ? Q[a + 1] : loop ? Q[0] : [2 * p[0] - Q[a - 1][0], 2 * p[1] - Q[a - 1][1]], l = hyp(q[0] - p[0], q[1] - p[1]) || 1, x = (q[0] - p[0]) / l, z = (q[1] - p[1]) / l; return [p[0] + x * r, p[1] + z * r, x, z]; };
  o.near = (x, z, s, back, fwd) => { let b = s, d = 1e9; for (let u = s - back; u <= s + fwd; u += 4) { const p = o.at(u), e = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (e < d) { d = e; b = u; } } return b; };
  o.bend = (s, to) => { let k = 0, p = o.at(s); for (let u = 12; u <= to; u += 12) { const q = o.at(s + u), a = Math.abs(wrap(Math.atan2(q[2], -q[3]) - Math.atan2(p[2], -p[3]))) / 12; if (a > k) k = a; p = q; } return k; }; return o;
}
/* ---- the rivals' looks ---- */
const kule = (g, x, y, z, r, c) => g.lathe(x, y, z, [[0, -r], [r * .7, -r * .7], [r, 0], [r * .7, r * .7], [0, r]], c, 10, 12);
function styrer(g, J) { // astride a jet ski
  const S = [.80, .60, .47], W = [.07, .09, .12], H = [0, .88, .42]; tube(g, [H, [0, 1.14, .38], [0, 1.40, .28], [0, 1.50, .25]], [.17, .17, .19, .07], J, 10, 12); kule(g, 0, 1.68, .20, .115, S); g.lathe(0, 1.70, .21, [[.120, 0], [.115, .06], [.07, .11], [0, .125]], W, 10, 12);
  for (const s of [1, -1]) { tube(g, [[s * .10, .86, .40], [s * .31, .80, .02], [s * .34, .40, .22]], [.09, .075, .055], W, 10, 9); tube(g, [[s * .19, 1.40, .26], [s * .40, 1.18, .12], [s * .36, 1.06, -.10]], [.06, .05, .04], J, 10, 8); kule(g, s * .36, 1.06, -.10, .045, [.06, .06, .065]); } }
function tint(b, from, to) { const a = b.getAttribute('color'); for (let i = 0; i < a.count; i++) { const f = from.find(f => Math.abs(a.getX(i) * 255 - f[0]) < 8 && Math.abs(a.getY(i) * 255 - f[1]) < 8 && Math.abs(a.getZ(i) * 255 - f[2]) < 8); if (f) a.setXYZ(i, ...to); } return b; }
export function pokal(g, x, y, z, c, id = 49) { g.lathe(x, y, z, [[.062, 0], [.062, .022], [.050, .030], [.018, .040], [.014, .095], [.022, .115], [.058, .150], [.074, .205], [.078, .250], [.070, .252], [.060, .210], [0, .170]], c, id, 18); for (const s of [1, -1]) for (let i = 0; i < 8; i++) { const P = t => [x + s * (.066 + Math.sin(t * 3.14) * .045), y + .150 + t * .080, z]; g.rod(P(i / 8), P((i + 1) / 8), .007, c, id, 6); } g.box(x, y - .028, z, .13, .028, .13, [.10, .07, .05], 49); }

export class Lop {
  constructor(G) { this.G = G; this.cup = G.store.get('cup', {}); this.R = []; this.on = false; }
  st(k) { return this.cup[k] ||= { i: 0, P: {}, lv: 1, won: 0 }; }
  // the race that comes next in a cup, in the shape the rest of the game knows races by
  race(k) {
    const C = CUP[k], c = this.st(k), q = C.L[c.i], l = this.lines ||= {}, L = l[q.id] ||= line(q.id, q.loop, q.laps), a = L.at(0), n = Math.max(3, Math.round(L.LEN / STEG[k])), g = [];
    for (let lap = 0; lap < q.laps; lap++) for (let i = 1; i <= n; i++) { const s = (lap + i / n) * L.LEN, p = L.at(i === n && !q.loop ? s - .5 : s); g.push([p[0], p[1], p[2], p[3], s]); }
    const back = k === 'bat' ? 16 : k === 'mc' ? 5 : k === 'seil' ? 14 : 9; return { id: 'cup_' + k, vs: k, q, n: q.n, d: q.d, w: q.w, dag: q.dag, g, laps: q.laps, per: n, half: HALV[k], L, start: [a[0] - a[2] * back, a[1] - a[3] * back, Math.atan2(a[2], -a[3]) * D], path: [...L.Q, ...(q.loop ? [L.Q[0]] : [])], world: 'paulen', medal: [0, 0, 0] };
  }
  /* ---- before the start ---- */
  geo(k, i) { const id = k + i, S = this.shell ||= {}; if (S[id]) return S[id]; const g = new Geo(), C = COL[i]; g.at(0, 0, 0); if (k === 'jet') { const o = jetOut(); styrer(o, C); return S[id] = tint(o.build([[0, 0, 0, 0]]), [[235, 235, 235], [235, 236, 235]], C); }
    if (k === 'bat') { const o = boat('rib', 1); const m = mann([0, .86, .96], [-.16, 1.10, .40], [.36, 1.22, .21], 0, C), n0 = o.p.length / 3; for (const a of ['p', 'n', 'c', 'u']) for (const v of m[a]) o[a].push(v); for (const v of m.i) o.i.push(v + n0); return S[id] = tint(o.build([[0, 0, 0, 0]]), RIB, C); }
    if (k === 'seil') { const o = boat('seil', 1); return S[id] = tint(o.build([[0, 0, 0, 0]]), [[14, 41, 56]], C); }
    chassis(g); fork(g); fork(g, 0, 1); sving(g); bars(g); for (const z of [-.765, .70]) { const w = mcWheel(false), n0 = g.p.length / 3; for (let j = 0; j < w.p.length; j += 3) g.p.push(w.p[j], w.p[j + 1] + .345, w.p[j + 2] + z); for (const a of ['n', 'c', 'u']) for (const v of w[a]) g[a].push(v); for (const v of w.i) g.i.push(v + n0); } const r = rider(), n0 = g.p.length / 3; for (const a of ['p', 'n', 'c', 'u']) for (const v of r[a]) g[a].push(v); for (const v of r.i) g.i.push(v + n0); return S[id] = tint(g.build([[0, 0, 0, 0]]), [[176, 24, 104]], C); }
  begin(r) {
    const { e, cols, mat } = this.G, E = e(), k = r.vs, c = this.st(k); this.end(); this.on = true; this.r = r; this.k = k; this.T = 0; this.sP = -9; this.pl = 6; this.done = []; this.out = null; const lv = c.lv; this.grp ||= new THREE.Group(); if (!this.grp.parent) E.scene.add(this.grp); const pl = k === 'mc' ? 0 : 0; // you start on the inside of the second row
    NAVN.forEach((n, i) => { const w = BREI[k], row = i < 3 ? 0 : 1, lane = (i < 3 ? i - 1 : i === 3 ? -1 : 1) * w, s = -(k === 'bat' || k === 'seil' ? 4 : k === 'mc' ? 1 : 2) - row * (k === 'bat' || k === 'seil' ? 12 : k === 'mc' ? 4 : 7), p = r.L.loop ? r.L.at(s) : (() => { const a = r.L.at(0); return [a[0] + a[2] * s, a[1] + a[3] * s, a[2], a[3]]; })(), sk = GOD[i] * (.985 + .03 * Math.random()), m = new THREE.Mesh(this.geo(k, i), mat()); m.renderOrder = 2; m.frustumCulled = false; this.grp.add(m);
      const o = { i, n, k, s, lane, off: lane, sk, m, x: p[0] - p[3] * lane, z: p[1] + p[2] * lane, yaw: Math.atan2(p[2], -p[3]), v: 0, vy: 0, t: 0, lap: 0, ph: Math.random() * 9 };
      if (k === 'mc') { o.y = E.gS(o.x, o.z, 1e3); o.pitch = o.roll = 0; } else if (k === 'seil') { o.p = PB.seil; const q = o.c = new Seiler(E, { ...PB.seil }); q.auto = 1; q.up = 1; q.reset(o.x, o.z, o.yaw); q.colliders = cols(); q.extra = []; o.tack = i & 1 ? 1 : -1; o.rig = new Rigg(this.G, COL[i]); this.grp.add(o.rig.g); o.sol = { x: o.x, z: o.z, r: 1.2, len: 2.7, fx: 0, fz: 1, vx: 0, vz: 0, bump: (vn, mx, mz) => { q.vx -= mx * vn * .4; q.vz -= mz * vn * .4; q.vf *= .8; } }; }
      else { const base = k === 'jet' ? JET : { ...PB.rib, vm: BOAT.vm, acc: BOAT.acc * 1.06 }; o.p = base; const q = o.c = new Craft(E, { ...base }); q.reset(o.x, o.z, o.yaw); q.colliders = cols(); q.extra = []; o.sol = { x: o.x, z: o.z, r: k === 'jet' ? .5 : 1.15, len: k === 'jet' ? 1 : 1.9, fx: 0, fz: 1, vx: 0, vz: 0, bump: (vn, mx, mz) => { q.vx -= mx * vn * .7; q.vz -= mz * vn * .7; q.wy += (Math.random() - .5) * .5; } }; }
      this.R.push(o); });
    if (!this.mk) this.mk = {}; const M = this.mk[k === 'mc' ? 'mc' : 'sj'] ||= Array.from({ length: 6 }, (_, i) => { let m; if (k === 'mc') { m = this.G.M(flagg(i & 1)); this.grp.add(m); } else m = E.objects.spawn('race', E.paulen.group); m.visible = false; const c = { x: -9999, z: -9999, r: k === 'mc' ? .06 : 1.1, soft: .3 }; if (k !== 'mc') cols().push(c); return { m, c }; }); this.marks = M;
  }
  end() { for (const o of this.R) { o.m.parent?.remove(o.m); if (o.rig) { o.rig.g.parent?.remove(o.rig.g); o.rig.g.traverse(m => m.geometry?.dispose()); } } this.R = []; this.on = false; for (const k in this.mk || {}) for (const b of this.mk[k]) { b.m.visible = false; b.c.x = -9999; } }
  solid() { return this.R.map(o => o.sol).filter(Boolean); }
  pins() { return this.R.filter(o => o.t === 0).map(o => ({ x: o.x, z: o.z, riv: COL[o.i] })); }
  /* ---- the race itself ---- */
  tick(dt, go) {
    if (!this.on) return; const { e, craft, S } = this.G, E = e(), c = craft(), L = this.r.L, cam = E.cam.position; if (go) this.T += dt;
    { const g = this.r.g, a = S.gate ? g[S.gate - 1][4] : 0, b = g[Math.min(S.gate, g.length - 1)][4]; if (this.k === 'seil') { const A = S.gate ? g[S.gate - 1] : [this.r.start[0], this.r.start[1]], B = g[Math.min(S.gate, g.length - 1)]; this.sP = S.state === 'done' ? L.all + 1 : clamp(b - hyp(c.x - B[0], c.z - B[1]) * (b - a) / Math.max(1, hyp(B[0] - A[0], B[1] - A[1])), a, b - .4); } else this.sP = S.state === 'done' ? L.all + 1 : clamp(L.near(c.x, c.z, clamp(this.sP, a - 20, b), 24, 40), a - 30, b + 2); if (!go && S.state !== 'done') this.sP = -9; }
    const rub = this.st(this.k).lv, lv = Math.min(1.20, .90 + .035 * (rub - 1));
    for (const o of this.R) {
      const lead = o.s - this.sP, k = lv * o.sk * (1 - clamp(lead / 260, 0, 1) * .085 + clamp(-lead / 260, 0, 1) * .07) * (o.t ? .8 : 1), dc = hyp(o.x - cam.x, o.z - cam.z); o.far = dc > 420;
      if (o.k === 'seil') this.sail(o, dt, go, k, L, E, dc); else if (o.k === 'mc') this.bike(o, dt, go, this.r.q.id === 'kr' ? k * .87 : k, L, E); else this.hull(o, dt, go, k, L, E); if (!o.t && o.s >= L.all) { o.t = this.T; this.done.push(o); }
      o.m.visible = dc < 1300 && !(o.t && this.T - o.t > 6 && dc > 60); if (!o.far) this.fx(o, dt, dc, E);
    }
    const pl = 1 + this.R.filter(o => o.s > this.sP && !(this.tP && !o.t)).length; if (go && S.state === 'ride' && pl !== this.pl && this.T > 4) { this.hold = (this.hold || 0) + dt; if (this.hold > .5) { if (pl === 1) this.G.toast('Du leder', 'good', 1300); this.pl = pl; this.hold = 0; } } else this.hold = 0; if (this.T <= 4) this.pl = pl;
  }
  lane(o, dt) { // keep to a lane, and give room to whoever is just ahead or beside
    let w = Math.sin(this.T * .23 + o.ph) * (o.k === 'bat' ? 4 : 2.4) + (this.T < 6 ? o.lane * (1 - this.T / 6) : 0), slow = 1; const c = this.G.craft(), gap = o.k === 'bat' ? 11 : o.k === 'mc' ? 4 : 7, side = o.k === 'bat' ? 4.4 : o.k === 'mc' ? 1.7 : 2.6; const look = (x, z, v, s) => { const p = this.r.L.at(o.s), dx = x - o.x, dz = z - o.z, al = dx * p[2] + dz * p[3], la = -dx * p[3] + dz * p[2]; if (al > -gap * .4 && al < gap * 1.6 && Math.abs(la) < side) { w = o.off + (la > 0 ? -1 : 1) * side * 1.1; if (al > 1 && al < gap * .7 && Math.abs(la) < side * .5) slow = Math.min(slow, .82); } };
    for (const q of this.R) if (q !== o) look(q.x, q.z); look(c.x, c.z); const m = o.k === 'mc' ? 3.4 : o.k === 'bat' ? 9 : 7; w = clamp(w, -m, m); o.off += clamp(w - o.off, -dt * m * .7, dt * m * .7); return slow; }
  hull(o, dt, go, k, L, E) {
    const c = o.c, S = this.G.S; if (o.far && go) { o.v += (o.p.vm * k * .86 * Math.min(1, Math.sqrt(9 / Math.max(L.bend(o.s, 60), 1e-4)) / (o.p.vm * k)) - o.v) * (1 - Math.exp(-dt * .5)); o.s += o.v * dt; const p = L.at(o.s); if (o.s > L.all && !L.loop) return; o.x = p[0]; o.z = p[1]; o.yaw = Math.atan2(p[2], -p[3]); o.off = 0; o.was = 1; o.m.position.set(o.x, .1, o.z); o.m.rotation.set(0, -o.yaw, 0); return; }
    if (o.was) { o.was = 0; c.reset(o.x, o.z, o.yaw); c.vx = Math.sin(o.yaw) * o.v; c.vz = -Math.cos(o.yaw) * o.v; }
    const slow = this.lane(o, dt), v = c.speed, fin = !L.loop && o.s > L.all, la = 9 + v * .85, p = L.at(o.s + la); let off = o.off; { const h = (q => E.hAt(p[0] - p[3] * q, p[1] + p[2] * q)); if (h(off) > (o.k === 'bat' ? -1.5 : -1)) off *= .3; } let tx = p[0] - p[3] * off, tz = p[1] + p[2] * off;
    const err = wrap(Math.atan2(tx - c.x, -(tz - c.z)) - c.yaw), lim = Math.sqrt((o.k === 'bat' ? 7.5 : 11) * k * k / Math.max(1e-4, L.bend(o.s + v * .3, 18 + v * 1.7))); c.p.vm = o.p.vm * k * slow; c.p.acc = o.p.acc * (.9 + .15 * o.sk);
    const inp = { steer: clamp(err * 2.4 - c.wy * .12, -1, 1), gas: !go ? 0 : fin || o.t && L.loop && this.T - o.t > 4 ? 0 : v < lim ? 1 : v > lim * 1.12 ? 0 : .45 }; if (Math.abs(err) > 1.1) inp.gas = Math.min(inp.gas, .5);
    if ((o.nT = (o.nT || 0) - dt) < 0) { o.nT = .35; o.ex = E.stream ? E.stream.near(c.x, c.z, []) : []; } c.extra = [...(o.ex || []), ...this.R.filter(q => q !== o).map(q => q.sol)]; const n = Math.max(1, Math.ceil(dt / (1 / 62))); for (let i = 0; i < n; i++) c.step(dt / n, inp); if (!go) { c.vx *= .97; c.vz *= .97; }
    if (go) { o.s = Math.max(o.s, L.near(c.x, c.z, o.s, 8, 30)); if (!o.t && c.speed < 2.2 && this.T > 5) { o.stk = (o.stk || 0) + dt; if (o.stk > 2.4) { o.stk = 0; o.s += 6; const q = L.at(o.s); o.off = 0; c.reset(q[0], q[1], Math.atan2(q[2], -q[3])); } } else o.stk = 0; }
    o.x = c.x; o.z = c.z; o.v = c.speed; o.yaw = c.yaw; const s = o.sol; s.x = c.x; s.z = c.z; s.fx = Math.sin(c.yaw); s.fz = -Math.cos(c.yaw); s.vx = c.vx; s.vz = c.vz; o.m.position.set(c.x, c.y, c.z); o.m.rotation.set(c.pitch, -c.yaw, -c.roll, 'YXZ');
  }
  // under sail: straight for the next mark when the wind allows it, and otherwise as close to the wind as she goes, first one way and then the other
  sail(o, dt, go, k, L, E, dc) {
    const c = o.c, g = this.r.g, i = o.g ??= 0, m = g[Math.min(i, g.length - 1)], fin = i >= g.length; o.far = dc > 700; let brg = Math.atan2(m[0] - c.x, -(m[1] - c.z)); const d = hyp(m[0] - c.x, m[1] - c.z); if (!fin) { const al = (c.x - m[0]) * m[2] + (c.z - m[1]) * m[3]; if (al > 0 && d < 60 || al > 0 && o.al <= 0 && d < 90 || d < 28) { o.g++; o.al = -1; } else o.al = al; }
    const wf = LUFT.fra, HI = .80; let h = brg, off = wrap(wf - brg); o.tt = (o.tt || 0) - dt; if (Math.abs(off) < HI) { if (o.tt <= 0 && Math.abs(off) > .30 && Math.sign(off) !== o.tack) { o.tack = Math.sign(off); o.tt = 14; } h = wf - o.tack * HI; } else o.tack = Math.sign(off);
    const dep = (a, r) => E.hAt(c.x + Math.sin(a) * r, c.z - Math.cos(a) * r); if ((o.dt = (o.dt || 0) - dt) < 0) { o.dt = .3; o.av = 0; let bad = 0; for (const r of [14, 26, 42]) if (dep(h, r) > -1.7) bad = r; if (bad) { let best = null; for (let q = .2; q < 2.6; q += .2) for (const s of [1, -1]) { const a = h + q * s; if (Math.abs(wrap(wf - a)) < HI - .06) continue; if ([14, 26, 42, 58].every(r => dep(a, r) < -1.7)) { best = q * s; break; } if (best !== null) break; } if (best !== null) { o.av = best; const t = Math.sign(wrap(wf - (h + best))); if (t !== o.tack) { o.tack = t; o.tt = 10; } } } } h += o.av || 0;
    if (go && !fin) { if (o.s > (o.top || 0) + 4) { o.top = o.s; o.still = 0; } else o.still = (o.still || 0) + dt; if (o.still > 16) { o.still = 0; o.led = 14; } if (o.led > 0) { o.led -= dt; const u = L.near(c.x, c.z, o.s, 90, 90), q = L.at(u + 30); h = Math.atan2(q[0] - c.x, -(q[1] - c.z)); } } c.hjelp = o.led > 0 ? 4.5 : 0; // caught in a corner: along the marked course for a while, whatever the wind says
    if (o.sync !== this.T) { const q = this.R.filter(q => q !== o && hyp(q.x - o.x, q.z - o.z) < 13); for (const n of q) { const b = wrap(Math.atan2(n.x - o.x, -(n.z - o.z)) - c.yaw); if (Math.abs(b) < 1.3) h -= Math.sign(b || 1) * .22; } }
    c.kraft = go ? k * 1.02 : 0; const e = wrap(h - c.yaw), n = Math.max(1, Math.ceil(dt / (1 / 50))); if (o.far) { o.acc = (o.acc || 0) + dt; } if ((o.nT = (o.nT || 0) - dt) < 0) { o.nT = .5; o.ex = E.stream ? E.stream.near(c.x, c.z, []) : []; } c.extra = [...(o.ex || []), ...this.R.filter(q => q !== o).map(q => q.sol)]; for (let j = 0; j < n; j++) c.step(dt / n, { steer: go ? clamp(e * 2.2, -1, 1) : 0, gas: 0 }); if (!go) { c.vf *= .97; c.vx *= .97; c.vz *= .97; }
    const a = i ? g[i - 1][4] : 0, b = m[4], A = i ? g[i - 1] : [this.r.start[0], this.r.start[1]]; if (go) o.s = Math.max(o.s, fin ? L.all + 1 : clamp(b - d * (b - a) / Math.max(1, hyp(m[0] - A[0], m[1] - A[1])), a, b - .5)); if (go && !o.t && c.speed < .8 && this.T > 8) { o.stk = (o.stk || 0) + dt; if (o.stk > 7) { o.stk = 0; const q = L.at(o.s); c.reset(q[0], q[1], h); } } else o.stk = 0;
    o.x = c.x; o.z = c.z; o.v = c.speed; o.yaw = c.yaw; const s = o.sol; Object.assign(s, { x: c.x, z: c.z, fx: Math.sin(c.yaw), fz: -Math.cos(c.yaw), vx: c.vx, vz: c.vz }); o.m.position.set(c.x, c.y, c.z); o.m.rotation.set(c.pitch, -c.yaw, -c.roll, 'YXZ'); o.rig.g.visible = o.m.visible; o.rig.put(o.m); o.rig.update(dt, c, dc < 320 || this.T < 2 || Math.random() < .04); }
  bike(o, dt, go, k, L, E) { // follows the ground, and leaves it where the ground falls away
    const slow = o.far ? 1 : this.lane(o, dt), p = L.at(o.s), lim = Math.min(21.5 * k, Math.sqrt(7.2 / Math.max(1e-4, L.bend(o.s, 16 + o.v * 1.1))) * (.6 + .4 * k)) * slow * (1 - clamp((o.gp || 0) * .55, -.12, .45)); const tg = !go || o.t && this.T - o.t > 3 ? 0 : lim; if (!(o.air > .05)) o.v += clamp(tg - o.v, -8 * dt, 6.6 * dt * (1 - o.v / 40)); o.s += o.v * dt;
    const x = p[0] - p[3] * o.off, z = p[1] + p[2] * o.off, yaw = Math.atan2(p[2], -p[3]); o.x = x; o.z = z; const G = (a, b) => E.gS(a, b, (o.y ?? 0) + 2.5), f = G(x + p[2] * .73, z + p[3] * .73), b = G(x - p[2] * .73, z - p[3] * .73), g = (f + b) / 2; o.gp = Math.atan2(f - b, 1.46); if (o.y === undefined || Math.abs(o.y - g) > 9) { o.y = g; o.vy = 0; }
    o.vy -= 9.81 * dt; const y = o.y + o.vy * dt; if (y > g + .03) { o.y = y; o.air = (o.air || 0) + dt; o.pitch += (clamp(o.gp, -.5, .3) - o.pitch) * (1 - Math.exp(-dt * 2)); } else { o.vy = clamp((g - (o.g0 ?? g)) / Math.max(dt, .004), -7, 6.5); o.y = g; o.air = 0; o.pitch += (o.gp - o.pitch) * (1 - Math.exp(-dt * 14)); } o.g0 = g;
    const w = wrap(yaw - (o.y0 ?? yaw)) / Math.max(dt, .004); o.y0 = yaw; o.roll += (clamp(w * o.v / 9.8, -.75, .75) - o.roll) * (1 - Math.exp(-dt * 6)); o.yaw = yaw; o.m.position.set(x, o.y, z); o.m.rotation.set(o.pitch, -yaw, -o.roll, 'YXZ');
  }
  fx(o, dt, d, E) { // wake, spray and dust, only for those near you
    if (d > 150) return; const fx = Math.sin(o.yaw), fz = -Math.cos(o.yaw), sp = E.spray; if (o.k === 'mc') { if (o.v > 4 && !(o.air > .05)) { const jd = this.r.q.id === 'kr', R = Math.random; if (R() < dt * (jd ? 26 : 16)) sp.emit(o.x - fx * .85, o.y + .08, o.z - fz * .85, fx * o.v * (.2 + .4 * R()) + (R() - .5) * 1.6, 1 + R() * 3, fz * o.v * (.2 + .4 * R()) + (R() - .5) * 1.6, .035 + .05 * R(), .04, .8, .95, 1, 1); if (R() < dt * (jd ? 13 : 5)) sp.emit(o.x - fx * .9, o.y + .15, o.z - fz * .9, fx * o.v * .2 + R() - .5, .5 + R() * .7, fz * o.v * .2 + R() - .5, .25, 1.4, 1.7, .20 * (1 - .8 * E.sky.cur.wet), 0, 1); } return; }
    if (o.v < 3 || !o.c?.inW) { o.lx = undefined; return; } const B = o.k === 'bat' ? 2.9 : 1.5, w = o.k === 'bat' ? 1.9 : .9, k = clamp(o.v / 28, 0, 1), bx = o.x - fx * B, bz = o.z - fz * B; if (o.lx !== undefined && hyp(bx - o.lx, bz - o.lz) < 12) E.trail.add(o.lx, o.lz, bx, bz, (.5 + k * .35) * w * 1.7, .5 + .5 * k, 1); o.lx = bx; o.lz = bz;
    o.eA = (o.eA || 0) + dt * 46 * k * k; while (o.eA > 1) { o.eA--; const s = Math.random() < .5 ? 1 : -1, u = (Math.random() - .3) * B; sp.emit(o.x - fx * u - fz * s * w * .3, o.c.y + .05, o.z - fz * u + fx * s * w * .3, fx * o.v * .3 - fz * s * (2 + 3 * Math.random()) * k, 1 + 2.6 * Math.random() * k, fz * o.v * .3 + fx * s * (2 + 3 * Math.random()) * k, .16, .8, .9, .6, 1); }
  }
  place(r, gate) { // flags or buoys at the next three gates
    for (let k = 0; k < 3; k++) { const i = gate + k; for (let s = 0; s < 2; s++) { const b = this.marks[k * 2 + s]; if (i >= r.g.length) { b.m.visible = false; b.c.x = -9999; continue; } const g = this.G.gate(r, i), q = s ? g.r : -g.l; b.m.visible = true; b.c.x = g.x + g.px * q; b.c.z = g.z + g.pz * q; b.m.userData.y = undefined; if (this.k === 'mc') { b.m.position.set(b.c.x, this.G.e().gS(b.c.x, b.c.z, 1e3) - .05, b.c.z); b.m.rotation.y = -Math.atan2(g.dx, -g.dz); } } } }
  float(dt) { if (this.k !== 'mc') for (const b of this.marks) if (b.m.visible) this.G.floaty(b.m, b.c.x, b.c.z, b.c.x * .1, .9, .9, dt, .8); }
  /* ---- over the line ---- */
  finish(t) {
    const k = this.k, c = this.st(k), L = this.r.L, me = { n: 'Du', me: 1, t }, all = [me, ...this.R.map(o => ({ n: o.n, i: o.i, t: o.t || t + Math.max(.3, (L.all - o.s) / (this.k === 'seil' ? 4.6 : Math.max(8, .8 * o.p?.vm || 15))) }))].sort((a, b) => a.t - b.t), pl = all.indexOf(me) + 1; this.tP = 0;
    const old = c.prev?.i === c.i && c.prev.lv === c.lv ? c.prev : null, P0 = old ? old.P : { ...c.P }, paid = old ? old.paid : 0; const P = { ...P0 }; all.forEach((q, i) => { q.p = POENG[i]; P[q.n] = (P[q.n] || 0) + q.p; q.sum = P[q.n]; }); const prize = Math.round(PREMIE[pl - 1] * (1 + .15 * (c.lv - 1)) / 10) * 10, pay = Math.max(0, prize - paid); c.prev = { i: c.i, lv: c.lv, P: P0, paid: Math.max(paid, prize) }; c.now = P;
    this.keep(); const last = c.i === 2; let sum = null; if (last) { const R = Object.entries(P).sort((a, b) => b[1] - a[1] || (a[0] === 'Du' ? -1 : 0)), at = R.findIndex(q => q[0] === 'Du') + 1; sum = { at, R }; }
    return this.out = { all, pl, prize, pay, last, sum, t, n: c.i + 1 };
  }
  // carry the result over to the next race; after the third the cup is settled
  next() { const k = this.k, c = this.st(k), o = this.out; if (!o) return null; this.out = null; delete c.prev; c.P = c.now || c.P; delete c.now; let won = null; if (o.last) { const at = o.sum.at; c.best = Math.min(c.best || 9, at); won = { at, pay: SUM[at - 1] ? Math.round(SUM[at - 1] * (1 + .15 * (c.lv - 1)) / 100) * 100 : 0 }; if (at === 1) { c.lv++; c.won++; } c.P = {}; c.i = 0; this.shelf = null; } else c.i++; this.keep(); return won; }
  keep() { this.G.store.set('cup', this.cup); }
  row(k) { const C = CUP[k], c = this.st(k), q = C.L[c.i], R = Object.entries(c.P).sort((a, b) => b[1] - a[1]), at = R.findIndex(q => q[0] === 'Du') + 1; return { n: C.n, d: `Løp ${c.i + 1} av 3: ${q.n}. ${q.d}`, a: `Nivå ${c.lv}`, b: at ? `${at}. plass` : c.won ? `Vunnet ${c.won === 1 ? 'én gang' : c.won + ' ganger'}` : 'Ny cup' }; }
  /* ---- the shelf in the boathouse ---- */
  hylle(on) { const { M, e } = this.G; if (!this.shelf) { this.sh0?.parent?.remove(this.sh0); const g = new Geo(); g.at(0, 0, 0); let n = 0; const C = [0, [.86, .62, .16], [.80, .82, .84], [.62, .36, .18]]; ['jet', 'bat', 'mc', 'seil'].forEach((k, i) => { const b = this.cup[k]?.best; if (b && b < 4) { n++; pokal(g, 278.92 + i * .28, F + 2.10, 628.09, C[b]); } }); this.shelf = 1; this.sh0 = null; if (n) { g.box(279.34, F + 2.03, 628.09, 1.23, .045, .22, [.90, .90, .88], 40); this.sh0 = M(g); e().scene.add(this.sh0); } } if (this.sh0) this.sh0.visible = on; }
}
const RIB = [[84, 88, 92]];
function flagg(r) { const g = new Geo(); g.at(0, 0, 0); g.rod([0, 0, 0], [0, 2.3, 0], .022, [.90, .90, .88], 0, 6); const c = r ? [.69, .12, .44] : [.95, .70, .06]; for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const X = i * .15, Y = X + .15, w = a => Math.sin(a * 7) * .04 + s * .004, p = [[X, 1.62, w(X)], [Y, 1.62, w(Y)], [Y, 2.26, w(Y)], [X, 2.26, w(X)]]; s > 0 ? g.quad(...p, c, 10) : g.quad(p[1], p[0], p[3], p[2], c, 10); } return g; }
