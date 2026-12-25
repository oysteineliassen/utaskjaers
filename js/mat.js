// Supper in the boathouse: what lies in the fridge goes in the pan, skin side first. Turn it in time, and eat it at the table by the window.
import { Geo } from './objects.js';
import { F } from './indoor.js';
import { ARTER } from './fiske.js';
import { ART } from './jakt.js';
const hyp = Math.hypot, IN = 40, STEEL = IN + 7, GLOSS = IN + 9, BLK = [.055, .055, .06];
const PANNE = [275.70, F + .915, 629.52], KOMFYR = [275.72, 629.62], KJOL = [275.72, 630.30], BORD = [278.345, F + .731, 626.27];
const KLAR = { and: [9, 7], fisk: [7, 5] }, SVI = 12, SLUTT = 40; // seconds a side needs, how much longer before it burns, and when the plate switches itself off
/* ---- the pan, what is in it, and the plate ---- */
const lump = (g, x, y, z, a, b, c, ry, col) => { g.at(x, y, z, ry); const v0 = g.p.length / 3, N = 16, K = 6, P = (i, j) => { const t = i / N * 6.2832, f = j / K * Math.PI / 2, w = 1 - .22 * Math.cos(t); return [Math.sin(f) * Math.cos(t) * a, Math.cos(f) * b, Math.sin(f) * Math.sin(t) * c * w]; }; for (let j = 0; j < K; j++) for (let i = 0; i < N; i++) { const q = col(i, j); j ? g.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), q, GLOSS) : g.tri(P(i, 0), P(i + 1, 1), P(i, 1), q, GLOSS); } g.smooth(v0, .3); g.at(0, 0, 0); };
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), TONE = { // raw, done, burnt: the flesh, then the skin
  and: [[[.37, .105, .09], [.40, .22, .17], [.19, .15, .125]], [[.78, .68, .52], [.50, .31, .16], [.17, .125, .10]]], fisk: [[[.82, .74, .69], [.84, .78, .68], [.20, .16, .135]], [[.52, .54, .53], [.58, .45, .27], [.18, .135, .105]]] };
function panne() { const g = new Geo(); g.at(0, 0, 0); g.lathe(...PANNE, [[.02, 0], [.106, 0], [.130, .044], [.124, .044], [.102, .006], [.01, .006]], BLK, STEEL, 26); const a = .32, c = Math.cos(a), s = Math.sin(a), p = (r, y) => [PANNE[0] + c * r, PANNE[1] + y, PANNE[2] + s * r]; g.rod(p(.122, .036), p(.18, .050), .009, [.55, .56, .57], STEEL, 7); g.rod(p(.175, .049), p(.315, .064), .0125, BLK, IN, 8); return g; }
function kjott(k, side, st) { // two pieces in the pan; the skin of the duck is scored crosswise
  const g = new Geo(), T = TONE[k][side][st], col = (i, j) => mix(T, BLK, side && k === 'and' && (i + j) % 3 === 0 ? .38 : .10 * ((i * 7 + j * 5) % 4) / 3), y = PANNE[1] + .007; for (const [x, z, r, m] of [[-.026, -.040, .5, 1], [.022, .046, .3, .94]]) k === 'and' ? lump(g, PANNE[0] + x, y, PANNE[2] + z, .066 * m, .024, .038 * m, r, col) : lump(g, PANNE[0] + x, y, PANNE[2] + z, .074 * m, .014, .034 * m, r, col); return g; }
function tallerken(k, svidd) {
  const g = new Geo(), [x, y, z] = BORD, W = [.93, .93, .92]; g.at(0, 0, 0); g.lathe(x, y, z, [[.05, 0], [.08, .004], [.128, .017], [.126, .020], [.080, .008], [.01, .008]], W, GLOSS, 28);
  const inn = svidd ? [.13, .09, .07] : k === 'and' ? [.52, .25, .21] : [.90, .85, .76], ut = TONE[k][1][svidd ? 2 : 1]; for (let i = 0; i < 6; i++) lump(g, x - .040 + i * .0145, y + .009, z - .028 + (i % 2) * .003, .013, .021 - Math.abs(i - 2.5) * .002, .034, .22, (a, j) => j > 3 ? ut : a % 8 > 5 || a % 8 < 3 ? inn : ut);
  for (const [a, b, r] of [[-.052, .040, .019], [-.018, .058, .021], [-.030, .026, .017]]) lump(g, x + a, y + .008, z + b, r, r * 1.35, r * .9, a * 40, () => [.84, .68, .30]); for (let i = 0; i < 9; i++) lump(g, x + .030 + (i % 3) * .011, y + .009, z + .030 + (i / 3 | 0) * .011, .0062, .0095, .0062, 0, () => [.55, .03, .04]); for (let i = 0; i < 5; i++) g.rod([x + .060 + i * .006, y + .013, z - .040], [x + .066 + i * .005, y + .014, z + .018], .0032, [.16, .30, .08], IN, 5);
  for (const s of [-1, 1]) { g.at(x, y + .001, z + s * .158, 0); g.box(0, 0, 0, .19, .0025, s < 0 ? .016 : .010, [.74, .75, .76], STEEL); if (s < 0) g.box(.07, 0, 0, .055, .003, .024, [.74, .75, .76], STEEL); g.at(0, 0, 0); } return g;
}
export class Mat {
  constructor(G) { this.G = G; this.p = this.tal = null; this.m = {}; }
  mesh(k, f) { return this.m[k] ||= (() => { const m = this.G.M(f()); this.G.e().scene.add(m); return m; })(); }
  // what there is to fry: from the fridge first, then straight from the bag
  har(k) { const { jakt, fisk } = this.G, spis = q => q[0] !== 'krabbe'; return k === 'and' ? jakt().fridge.length + jakt().loose().length : fisk().fridge.filter(spis).length + fisk().box.filter(spis).length; }
  stek(k) { const a = this.G[k === 'and' ? 'jakt' : 'fisk']().mat(); if (!a) return; this.p = { k, a, s: 0, t: [0, 0], d: 0 }; const s = this.G.snd; s.thud(.10); s.burst(.22, 5200, .9); this.G.toast(k === 'and' ? 'Skinnsida ned. Snu når skinnet er sprøtt.' : 'Skinnsida ned. Snu når den slipper panna.', 'tip', 3200); }
  st(i) { const p = this.p, t = p.t[i], n = KLAR[p.k][i]; return t < n - .6 ? 0 : t < n + SVI ? 1 : 2; }
  komfyr() { // the button at the stove, or nothing
    const p = this.p; if (p) return p.s ? { t: 'Ta av panna', hot: this.st(1) === 1, f: () => this.server() } : { t: 'Snu', hot: this.st(0) === 1, f: () => { p.s = 1; p.d = 0; this.G.snd.burst(.30, 4600, .5); this.G.snd.thud(.05); } }; if (this.tal) return null;
    const a = this.har('and'), f = this.har('fisk'), K = { t: 'Stek fisk', f: () => this.stek('fisk') }; return a ? { t: 'Stek and', f: () => this.stek('and'), alt: f ? K : null } : f ? K : null; }
  server() { const p = this.p, a = this.st(0), b = this.st(1); this.tal = { k: p.k, a: p.a, q: a === 2 || b === 2 ? 'svidd' : !a || !b ? 'raa' : 'god' }; this.p = null; this.G.snd.thud(.06); this.G.snd.tone(1900, .05, .05); this.G.toast('Middagen står på bordet ved vinduet', 'good', 2800); }
  // facing the stove rather than the fridge beside it
  offer(c, skap) {
    if (!c.inn || c.y > 2.4) return null; const [fx, fz] = c.dir(), s = ([x, z]) => { const dx = x - c.x, dz = z - c.z; return (dx * fx + dz * fz) / (hyp(dx, dz) || 1); }, nk = hyp(c.x - 276.35, c.z - 629.55) < 1.0, ns = hyp(c.x - 276.35, c.z - 630.1) < 1.0; if (!nk && !ns) return null;
    const k = nk ? this.komfyr() : null, q = ns ? skap() : null; if (!k || !q) return k || q; return s(KOMFYR) >= s(KJOL) ? { ...k, alt: k.alt || (this.p ? null : q) } : { ...q, alt: { t: k.t, f: k.f } }; }
  bord(c) { const T = this.tal; if (!T || !c.inn || c.y > 2.4 || hyp(c.x - BORD[0], c.z - BORD[2]) > 1.35) return null; return { t: 'Spis middag', f: () => { this.tal = null; const n = (T.k === 'and' ? ART : ARTER)[T.a].n, sek = { god: 600, raa: 240, svidd: 120 }[T.q]; c.mett = Math.max(c.mett || 0, sek); this.G.dip(); const s = this.G.snd; [.0, .5, 1.0].forEach(t => s.tone(2100 + 300 * t, .04, .05, t)); this.G.toast({ god: T.a === 'siland' ? 'Siland smaker litt tran, men den ble perfekt stekt.' : `${n}, perfekt stekt.`, raa: 'Litt for kort i panna.', svidd: 'Svidd, men du ble mett.' }[T.q] + ' Du løper fortere en stund.', 'good', 4200); } }; }
  tick(dt) {
    const G = this.G, c = G.craft(), on = G.paulen() && hyp(c.x - 277, c.z - 628) < 40, p = this.p, near = on && c.inn; for (const k in this.m) this.m[k].visible = false; if (p) {
      const t = p.t[p.s] += dt, a = this.st(p.s); if (a > p.d) { p.d = a; if (near) { if (a === 1) { G.snd.tone(1320, .10, .10); G.snd.tone(1760, .18, .10, .12); G.toast(!p.s ? 'Sprøtt skinn. Snu!' : p.k === 'and' ? 'Rosa inni. Ta den av panna!' : 'Den flaker seg. Ta den av panna!', 'good', 2600); } else G.toast('Det lukter svidd', 'bad', 2600); } }
      if (t > SLUTT) { this.p = null; if (near) G.toast('Middagen ble til kull. Plata er slått av.', 'bad', 3200); return; }
      if (near) { this.l = (this.l || 0) - dt; if (this.l < 0) { this.l = .09 + Math.random() * .10; G.snd.burst(.035 + Math.random() * .035, 4200 + Math.random() * 2600, .14); const S = G.e().spray, r = () => (Math.random() - .5) * .12; S.emit(PANNE[0] + r(), PANNE[1] + .05, PANNE[2] + r(), 0, a === 2 ? 2.3 : 1.9, 0, .06, .40, a === 2 ? .9 : .65, a === 2 ? .95 : .60, 0); } } }
    if (!on) return; if (p) { this.mesh('panne', panne).visible = true; const x = p.s ? 1 : 0, w = p.s ? this.st(0) : this.st(0) === 2 ? 1 : p.t[0] > KLAR[p.k][0] * .6 ? 1 : 0; this.mesh(p.k + x + w, () => kjott(p.k, x, w)).visible = true; } if (this.tal) { const T = this.tal, s = T.q === 'svidd'; this.mesh('tal' + T.k + s, () => tallerken(T.k, s)).visible = true; }
  }
}
