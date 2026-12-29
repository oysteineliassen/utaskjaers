// The lift on board M/S Harrytur. It goes between the car deck and the saloon, it plays music, and there is always a man in it.
import { Geo } from './objects.js';
import { tube, rbox } from './rigs.js';
import { text } from './landmarks.js';
const rnd = (a, b) => a + (b - a) * Math.random(), hyp = Math.hypot;
export const HE = { x: 6.8, y: 11.0, z: -3.2, w: .92, h: 2.38 }; // the middle of the floor, half width, height
const ST = [.62, .63, .64], MO = [.40, .41, .42], SV = [.06, .06, .065], TRE = [.46, .28, .14], GL = [.80, .86, .88];
export function heis() { const g = new Geo(), { x, y, z, w, h } = HE, S = 47, T = .06; g.at(x, y, z); g.box(0, -.04, 0, w * 2 + .2, .04, w * 2 + .2, [.10, .10, .11], 40); for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) g.lathe(i * .16, 0, j * .16, [[.028, 0], [.022, .004], [0, .004]], [.15, .15, .16], 40, 8);
  // walls: a wooden panel below, brushed steel above, a rail between; the back wall has a mirror that has seen most things
  for (const s of [1, -1]) { g.box(s * (w + T / 2), 0, 0, T, h, w * 2 + T * 2, ST, S); for (let i = 0; i < 4; i++) rbox(g, s * (w - .008), .50, -w + .23 + i * .46, .016, .84, .43, .006, TRE, 68); for (let i = 0; i < 4; i++) rbox(g, s * (w - .006), 1.62, -w + .23 + i * .46, .012, 1.20, .43, .005, ST, S); tube(g, [[s * (w - .055), .98, -w + .12], [s * (w - .055), .98, w - .12]], .019, [.80, .81, .82], S, 10); for (const u of [-.7, 0, .7]) g.rod([s * (w - .055), .98, u], [s * w, .98, u], .009, [.80, .81, .82], S, 7); g.box(s * (w - .01), 0, 0, .02, .09, w * 2, SV, 40); }
  g.box(0, 0, w + T / 2, w * 2 + T * 2, h, T, ST, S); rbox(g, 0, .50, w - .008, w * 2 - .06, .84, .016, .006, TRE, 68); rbox(g, 0, 1.60, w - .006, w * 2 - .20, 1.10, .012, .005, [.86, .88, .89], S); g.quad([w - .14, 1.09, w - .014], [-w + .14, 1.09, w - .014], [-w + .14, 2.11, w - .014], [w - .14, 2.11, w - .014], GL, 49); tube(g, [[-w + .12, .98, w - .055], [w - .12, .98, w - .055]], .019, [.80, .81, .82], S, 10);
  // the doors, with a sign on each side of the crack
  g.box(0, 0, -w - T / 2, w * 2 + T * 2, h, T, MO, S); for (const s of [1, -1]) rbox(g, s * .275, 1.04, -w + .008, .54, 2.06, .02, .006, [.70, .71, .72], S); g.box(0, .01, -w + .017, .008, 2.06, .006, SV, 40); g.box(0, 0, -w + .03, 1.16, .012, .06, [.80, .81, .82], S); for (const s of [1, -1]) rbox(g, s * .70, 1.19, -w + .01, .26, 2.36, .02, .006, MO, S);
  { const F = -w + .021; rbox(g, .70, 1.30, F, .15, .62, .014, .006, [.78, .79, .80], S); [['7', 1.50], ['5', 1.40], ['3', 1.30]].forEach(([t, v], i) => { g.lathe(.735, 0, 0, [[0, 0]], SV, 40, 3); const n = 16; for (let k = 0; k < n; k++) { const a = k / n * 6.28319, b = (k + 1) / n * 6.28319, q = c => [.735 + Math.cos(c) * .026, v + Math.sin(c) * .026, F + .012]; g.tri([.735, v, F + .012], q(a), q(b), i === 0 ? [1, .80, .36] : [.94, .94, .92], i === 0 ? 14 : 49); } text(g, t, (u, q) => [x * 0 + .660 + u, v + q, F + .010], .040, SV, 40); }); g.lathe(.70, 1.115, F + .010, [[0, 0]], SV, 40, 3); rbox(g, .70, 1.13, F + .006, .055, .055, .012, .008, [.72, .06, .05], 49);
    rbox(g, 0, 2.21, -w + .012, .34, .15, .02, .008, SV, 49); text(g, 'DEKK 5', (u, v) => [-.105 + u, 2.21 + v, -w + .0235], .065, [1, .46, .10], 14); }
  // a poster and a certificate
  { const X = -w + .017; g.quad([X, 1.28, .10], [X, 1.28, -.34], [X, 1.86, -.34], [X, 1.86, .10], [.96, .88, .66], 40); text(g, 'SVELER', (u, v) => [X + .002, 1.77 + v, .045 - u], .066, [.60, .20, .08], 40); text(g, 'dekk 7', (u, v) => [X + .002, 1.36 + v, -.02 - u], .055, [.24, .16, .10], 40); g.lathe(0, 0, 0, [[0, 0]], SV, 40, 3); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.28319, b = (i + 1) / 20 * 6.28319, q = c => [X + .002, 1.56 + Math.sin(c) * .105, -.12 + Math.cos(c) * .14]; g.tri([X + .003, 1.56, -.12], q(b), q(a), [.74, .46, .18], 40); } rbox(g, X + .004, 1.58, -.12, .008, .05, .11, .003, [.56, .32, .12], 40);
    const Y = w - .017; g.quad([Y, 1.44, -.32], [Y, 1.44, .12], [Y, 1.86, .12], [Y, 1.86, -.32], [.94, .94, .90], 40); text(g, 'Maks 8 personer', (u, v) => [Y - .002, 1.78 + v, -.285 + u], .034, [.12, .12, .14], 40); text(g, 'eller 640 sveler', (u, v) => [Y - .002, 1.71 + v, -.285 + u], .034, [.12, .12, .14], 40); text(g, 'Kontrollert 1998', (u, v) => [Y - .002, 1.52 + v, -.285 + u], .030, [.42, .10, .08], 40); }
  g.box(0, h, 0, w * 2 + .2, .05, w * 2 + .2, [.80, .80, .78], 40); for (const s of [1, -1]) g.box(s * .42, h - .012, 0, .34, .012, 1.3, [1, .95, .84], 14); return g; }
// what is said in a lift
const SVAR = [['Jo, da.', 'Ja, ja.', 'Sånn er det.'], ['Det er nå det.', 'Akkurat.', 'Tja.'], ['Ja, ja, ja.', 'Jo. Da.', 'Nei, nei.']];
const VALG = [['Ja, ja.', 'Jo, da.', 'Så det ...'], ['Sånn er det.', 'Nei, nei.', 'Tja.'], ['Vi får vel det.', 'Ja, da.', 'Mm.']];
const MEL = [[0, 392], [1, 494], [2, 587], [3, 554], [5, 494], [6, 440], [8, 392], [9, 440], [10, 494], [12, 370], [14, 330], [16, 330], [17, 415], [18, 494], [19, 466], [21, 440], [22, 392], [24, 440], [25, 392], [26, 370], [28, 392]];
export class Heis {
  constructor(G, H) { this.G = G; this.H = H; this.on = false; this.n = 0; }
  // now and then the stairs turn out to be a lift
  tar(fra, til) { return !this.on && [fra, til].every(k => k === 'salong' || k === 'bildekk') && (!this.n || Math.random() < .5); }
  start(til) { const { G, H } = this; this.on = true; this.til = til; this.n++; this.t = 0; this.r = 0; this.venter = 0; this.stille = 0; this.sagt = 0; this.neste = 0; this.i = 0; this.ned = til[0] === 'bildekk'; H.dor0('heis', HE.x, HE.z + .30, 0); G.snd.tone(880, .5, .12); G.snd.tone(659, .7, .12, .28); }
  get mann() { return this.H.pp?.find(p => p.rom === 'heis'); }
  si(t, k = 'tip', ms = 0) { const q = this.mann; if (q?.P) q.P.talk = 1.2; this.G.toast('«' + t + '»', k, ms || 2100); }
  offer() { if (!this.on || this.venter > 0 || this.r >= 3 || this.t < 2.2) return null; const V = VALG[this.r], f = i => ({ t: '«' + V[i] + '»', f: () => this.svar(i) }); this.G.S.alt = f(1); this.G.S.tre = f(2); return f(0); }
  svar(i) { const r = this.r; this.venter = 2.6; this.stille = 0; this.G.toast('«' + VALG[r][i] + '»', '', 1100); setTimeout(() => { if (this.on) this.si(SVAR[r][i]); }, 1200); this.r++; }
  tick(dt) {
    if (!this.on) return; const { G, H } = this, o = H.o, s = G.snd; if (!o || o.rom !== 'heis') { this.on = false; return; } this.t += dt; this.venter = Math.max(0, this.venter - dt); const c = G.craft(), lengde = this.r ? 12 + this.r * 1.2 : 15; if (this.t < .5) c.land = .03 * Math.sin(this.t / .5 * Math.PI);
    if (this.t > 1.6 && !this.sagt) { this.sagt = 1; this.si(this.n > 2 ? ['Deg igjen, ja.', 'Ja, ja. Heisen.', 'Samme vei i dag også.'][this.n % 3] : 'Ja, ja.'); }
    // the music: a tune that never quite ends
    if (s.ok) { const T = this.t * 3.1; while (this.i < 400) { const k = MEL[this.i % MEL.length], b = k[0] + Math.floor(this.i / MEL.length) * 32; if (b > T + .4) break; const at = Math.max(0, (b - T) / 3.1); s.tone(k[1], .30, .030, at); if (this.i % 3 === 0) { s.tone(k[1] / 2, .45, .022, at); s.burst(.010, 6500, .05, at); } this.i++; } }
    { const d = Math.min(2, Math.floor(this.t / lengde * 3)), D = this.ned ? [7, 5, 3] : [3, 5, 7]; if (d !== this.d) { this.d = d; if (this.t > 1) s.tone(1046, .18, .06); } void D; }
    if (this.t > lengde && !(this.venter > 0)) { const r = this.r; this.on = false; s.tone(880, .5, .12); s.tone(1175, .7, .12, .25); s.burst(.25, 700, .3, .2); H.dor0(...this.til); G.toast(r >= 3 ? ['Det var det lengste noen har snakket på denne ferja', 'Dere nikker. Dette var fint.', 'Han sier «ha det» til døra'][this.n % 3] : r ? 'Dere kom ikke helt i mål med samtalen' : 'Ingen sa noe. Det var nesten best.', 'tip', 3800); if (r >= 3 && !G.store.get('heis', 0)) { G.store.set('heis', 1); setTimeout(() => { G.vinn(40); G.toast('Han stakk til deg 40 kroner. «Til en svele.»', 'good', 3200); }, 4200); } } }
}
