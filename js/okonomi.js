// Money: what the work pays, what the workshop sells, and what the things you buy do to the craft.
import * as THREE from 'three';
import { JET, BOAT } from './craft.js';
import { NAVN } from './laan.js';
import { PRIS, ender } from './jakt.js';
import { TING } from './buadi.js';
const hyp = Math.hypot, $ = s => document.querySelector(s);
export const kr = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\u00a0') + '\u00a0kr';
/* ---- wages ---- */
export const LONN = { h1: 600, h2: 700, h3: 700, h4: 800, h5: 900, h6: 1200, h7: 500, h8: 5000, harry: 600, rorgjenger: 1100, stamgjest: 800, stormtur: 1400, nyttar: 900, drosje: 200, turist: 600, vogn: 500, avis: 200, badstu: 650, brud: 300, kake: 400, skogbrann: 1200, skogbrannv: 1200, heis: 1000, blink: 700, last: 900, seks: 700, savnet: 900, utfor: 500, elgjakt: 700, handel: 300, middag: 250, slep: 700, leting: 600, solnedgang: 400, reker: 400, bolger: 800, jakt: 350, sel: 300, skyss: 450, skjell: 400, vannski: 600, klokka: 700, taake: 800, fyret: 700, redning: 1200, luftpost: 900, foto: 800, blink: 600, harpun: 700, krabbe: 500, hummer: 800, enduro: 500, kross: 600, orret: 350, ved: 400, lokf: 600 };
export const KILO = { makrell: 70, sei: 50, torsk: 110, hvitting: 60, hyse: 90, orret: 160, brunorret: 120, abbor: 90, lysing: 120, krabbe: 120, lyr: 70, flyndre: 90, berggylt: 80, breiflabb: 140 }; // kroner a kilo
const FUNN = 200, TOPP = 100, KAI = { x: -905, z: -5690, r: 120, k: 1.4 }; // the fish market in town pays better than the shop on the island
/* ---- the workshop ---- */
const P3 = [1500, 4000, 9000], P2 = [1200, 3500];
export const SAL = {
  jet: { n: 'Vannscooter', o: [['motor', 'Motor', ['Toppfart 114 km/t', 'Toppfart 121 km/t', 'Toppfart 130 km/t'], P3], ['skrog', 'Skrog', ['Svinger skarpere', 'Sitter som på skinner'], P2]] },
  bat: { n: 'Båt', o: [['motor', 'Motor', ['Toppfart 48 knop', 'Toppfart 52 knop', 'Toppfart 56 knop'], P3], ['skrog', 'Propell', ['Raskere opp i plan', 'Mye raskere opp i plan'], P2]] },
  bil: { n: 'Bil', o: [['motor', 'Motor', ['15 % mer kraft', '30 % mer kraft', '50 % mer kraft'], P3], ['skrog', 'Dekk', ['Bedre feste', 'Løpsdekk'], P2]] },
  mc: { n: 'Motocross', o: [['motor', 'Motor', ['12 % mer kraft', '25 % mer kraft', '40 % mer kraft'], P3], ['skrog', 'Demping', ['Tåler hardere landinger', 'Tåler nesten alt'], P2]] },
  fly: { n: 'Paraglider', o: [['motor', 'Motor', ['Stiger 15 % raskere', 'Stiger 30 % raskere', 'Stiger 50 % raskere'], P3], ['skrog', 'Vinge', ['Litt raskere vinge', 'Rask vinge'], P2]] } };
export const LAKK = { blaa: ['Havblå', [.05, .20, .46]], roed: ['Signalrød', [.70, .05, .05]], gul: ['Solgul', [.95, .68, .05]], groenn: ['Flaskegrønn', [.04, .27, .15]], oransje: ['Oransje', [.93, .33, .03]], svart: ['Svart', [.05, .055, .065]], hvit: ['Hvit', [.93, .93, .92]], roys: ['Bringebær', [.69, .10, .43]] }, LP = 500;
export const UTST = { flaske: ['Stor dykkerflaske', 'Dobbelt så mye luft', 900], stang: ['Proffstang', 'Napper fortere, og snøret tåler mer', 700], teiner: ['Fire teiner til', 'Åtte teiner i sjøen på én gang', 600], lykt: ['Kraftig hodelykt', 'Lyser dobbelt så langt', 400] };
export const BATER = { jolle: ['Jolle', '15 knop', 2500], open: ['Skjærgårdsjeep', '32 knop, kan dra ski og tube', 6000], rib: ['Ribb', '44 knop, kan dra ski og tube', 11000], cuddy: ['Daycruiser', '29 knop, med køyplass', 14000], cruiser: ['Cabincruiser', '28 knop, styrehus og lugar', 24000] };
export const PLASS = { x: 283.3, kai: 616.35, yaw: Math.PI, bort: [[283.8, 613.7], [281.2, 613.4]] }; // your own bought boat lies in front of the boathouse; the two that lay there have moved
const LEN = { jolle: 4.5, open: 5.5, rib: 6.2, cuddy: 6.6, cruiser: 9.6 }, FRA = { bil: [[143, 33, 13]], jet: [[192, 192, 192], [235, 236, 235]], bat: [[242, 242, 240]], mc: [[176, 24, 104]], fly: [[176, 24, 104], [165, 36, 104]] };

export class Kasse {
  constructor(G) {
    this.G = G; const S = G.store; this.kr = S.get('kroner', null); this.eier = S.get('eier', {}); this.betalt = S.get('betalt', {});
    if (this.kr === null) { const L = Object.keys(S.get('oppdrag', {})), F = Object.keys(S.get('funn', {})), T = Object.keys(S.get('topper', {})); let n = 1000; for (const k of L) { n += LONN[k] || 300; this.betalt['o_' + k] = 1; } for (const k of F) { n += FUNN; this.betalt['f_' + k] = 1; } for (const k of T) { n += TOPP; this.betalt['t_' + k] = 1; } n += Object.keys(S.get('beste', {})).length * 200; this.kr = n; this.ny = 1; this.keep(); }
  }
  keep() { const S = this.G.store; S.set('kroner', this.kr); S.set('eier', this.eier); S.set('betalt', this.betalt); }
  /* ---- in and out ---- */
  pay(n, quiet) { n = Math.round(n / 10) * 10; if (n <= 0) return 0; this.kr += n; this.keep(); this.flash('+ ' + kr(n)); if (!quiet) { const s = this.G.snd; s.tone(1480, .07, .09, .32); s.tone(1980, .20, .09, .40); } return n; }
  // the whole wage the first time, a good half after that
  once(k, n, again = .5) { const f = !this.betalt[k]; this.betalt[k] = 1; return this.pay(f ? n : n * again); }
  job(id) { return this.once('o_' + id, LONN[id] || 300, .6); }
  find(id) { return this.once('f_' + id, FUNN, 0); }
  top(id) { return this.once('t_' + id, TOPP, 0); }
  flash(t) { const n = this.el ||= $('#kr'); n.children[0].textContent = kr(this.kr); n.children[1].textContent = t; n.classList.add('on'); clearTimeout(this.ft); this.ft = setTimeout(() => n.classList.remove('on'), 4500); }
  /* ---- selling the catch ---- */
  worth(box) { return box.reduce((a, [k, , w]) => a + (KILO[k] || 0) * w, 0); }
  buyer(c) { return hyp(c.x - KAI.x, c.z - KAI.z) < KAI.r ? KAI.k : 0; }
  sell(box, k, v = []) { const n = box.length, m = v.length, sum = Math.max(10, (this.worth(box) + v.reduce((a, q) => a + (PRIS[q] || 0), 0)) * k); box.length = 0; this.G.store.set('botte', box); if (m) { v.length = 0; this.G.store.set('sekk', v); } const p = this.pay(sum); this.G.toast(`${!n ? ender(m) : m ? 'Fangsten og ' + ender(m) : n === 1 ? 'Fisken' : n + ' stykker'} solgt for ${kr(p)}`, 'good', 3000); }
  /* ---- what you own ---- */
  lv(k, w) { return this.eier[k + '_' + w] || 0; }
  has(k) { return !!this.eier['u_' + k]; }
  tune(k, c) { // put the bought parts into a craft
    if (!c || c.L) return; if (k === 'fot') { c.tank = this.has('flaske') ? 2 : 1; return; } const m = this.lv(k, 'motor'), s = this.lv(k, 'skrog'); if (k === 'jet') c.p = { ...JET, vm: JET.vm * [1, 1.07, 1.14, 1.22][m], acc: JET.acc * [1, 1.08, 1.18, 1.30][m], turn: JET.turn * [1, 1.08, 1.16][s], drift: JET.drift * [1, 1.25, 1.6][s] };
    if (k === 'bat') c.p = { ...BOAT, vm: BOAT.vm * [1, 1.07, 1.16, 1.25][m], acc: BOAT.acc * [1, 1.06, 1.12, 1.20][m] * [1, 1.18, 1.38][s], hump: BOAT.hump * [1, .8, .6][s] };
    if (k === 'bil') Object.assign(c.p, { pw: [1, 1.15, 1.30, 1.50][m], gr: [1, 1.10, 1.22][s] }); if (k === 'mc') Object.assign(c.p, { pw: [1, 1.12, 1.25, 1.40][m], dm: [0, 2.5, 5.5][s] }); if (k === 'fly') Object.assign(c.p, { mo: [1, 1.15, 1.30, 1.50][m], vi: [1, 1.10, 1.22][s] }); }
  // new paint: only the panels that carry the colour change, and the first colours are kept so that you can go back
  farge(k) { return LAKK[this.eier['l_' + k] || '']?.[1]; }
  paint(k, ...L) { const id = this.eier['l_' + k] || '', C = LAKK[id]?.[1], F = FRA[k]; if (!F) return; for (const o of L) o?.traverse(m => { const a = m.isMesh && m.geometry.getAttribute('color'), u = m.geometry?.userData; if (!a || (u.lakk || '') === id) return; if (!u.panel) { const L = []; let hit = 0; for (let i = 0; i < a.count; i++) for (const f of F) if (Math.abs(a.getX(i) * 255 - f[0]) < 7 && Math.abs(a.getY(i) * 255 - f[1]) < 7 && Math.abs(a.getZ(i) * 255 - f[2]) < 7) { L.push(i, a.getX(i), a.getY(i), a.getZ(i)); hit++; break; } u.panel = Float32Array.from(L); if (!hit) { u.lakk = id; return; } }
      const P = u.panel; for (let i = 0; i < P.length; i += 4) { if (C) { a.setXYZ(P[i], ...C); } else a.setXYZ(P[i], P[i + 1], P[i + 2], P[i + 3]); } u.lakk = id; a.needsUpdate = true; }); }
  bil() { const id = this.eier.l_bil; return id ? LAKK[id][1] : null; }
  /* ---- the bought boat ---- */
  berth(k) { return [PLASS.x, PLASS.kai - LEN[k] / 2, PLASS.yaw]; }
  mine() { return this.G.laan().L.find(q => q.mine); }
  launch(k) { const L = this.G.laan(), old = this.mine(); if (old) L.back(old); this.eier.baat = k; this.keep(); const [x, z, yaw] = this.berth(k); L.make({ kind: 'bat', k, x, z, yaw, mine: 1, src: PLASS.bort[0], more: PLASS.bort.slice(1) }); L.save(); }
  fetch(c) { const q = this.mine(); if (!q || c.inn || c.y > 3.4) return null; const [x, z] = this.berth(q.k); return hyp(c.x - x, c.z - PLASS.kai - 1.2) < 3 && hyp(q.c.x - x, q.c.z - z) > 14 ? { t: `Hent ${NAVN[q.k]} hit`, f: () => { this.home(); this.G.dip(); this.G.toast('Båten ligger ved brygga', 'good'); } } : null; }
  home() { const q = this.mine(); if (!q) return; const [x, z, yaw] = this.berth(q.k); Object.assign(q.c, { x, z, yaw, vx: 0, vz: 0 }); q.raw = 1; }
  /* ---- the card ---- */
  cost(what) { const [k, w, v] = what.split(':'); if (w === 'motor' || w === 'skrog') { const i = w === 'motor' ? 0 : 1; return SAL[k].o[i][3][this.lv(k, w)]; } if (w === 'lakk') return !v || this.eier[`e_${k}_${v}`] ? 0 : LP; if (k === 'utst') return UTST[w][2]; if (k === 'bua') return TING[w][2]; if (k === 'baat') return this.eier['b_' + w] ? 0 : BATER[w][2]; }
  buy(what) {
    const [k, w, v] = what.split(':'), c = this.cost(what); if (c === undefined) return false; if (c > this.kr) { this.G.snd.tone(220, .16, .12); this.say = `Du mangler ${kr(c - this.kr)}`; return false; } this.kr -= c; this.say = ''; const E = this.eier;
    if (w === 'motor' || w === 'skrog') { E[k + '_' + w] = this.lv(k, w) + 1; this.tune(k, this.G.crafts[k]); this.say = 'Montert og klart'; } else if (w === 'lakk') { if (v) E[`e_${k}_${v}`] = 1; E['l_' + k] = v || ''; this.G.repaint(k); this.say = v ? `Lakkert i ${LAKK[v][0].toLowerCase()}` : 'Tilbake til første farge'; } else if (k === 'bua') { E['v_' + w] = 1; this.say = TING[w][0] + ' er på plass'; } else if (k === 'utst') { E['u_' + w] = 1; this.tune('fot', this.G.crafts.fot); this.say = UTST[w][0] + ' er kjøpt'; } else if (k === 'baat') { E['b_' + w] = 1; this.launch(w); this.say = 'Ligger klar ved brygga'; }
    this.keep(); const s = this.G.snd; s.tone(990, .08, .1); s.tone(1320, .18, .1, .09); return true; }
  tabs() { return [...Object.entries(SAL).map(([k, q]) => [k, q.n]), ['baat', 'Ny båt'], ['utst', 'Utstyr'], ['bua', 'Bua di']]; }
  html(tab) {
    const row = (id, n, d, c, state) => `<li><b>${n}</b><span>${d}</span>${state ? `<i>${state}</i>` : `<button data-buy="${id}"${c > this.kr ? ' class="dyr"' : ''}>${c ? kr(c) : 'Velg'}</button>`}</li>`; let h = '';
    if (SAL[tab]) { for (const [w, n, D, P] of SAL[tab].o) { const l = this.lv(tab, w), top = l >= P.length; h += row(`${tab}:${w}`, `${n} <u>${D.map((_, i) => i < l ? '●' : '○').join('')}</u>`, top ? D[l - 1] : D[l], P[l], top ? 'Ferdig trimmet' : ''); }
      const on = this.eier['l_' + tab] || ''; h += `<li class="lakk"><b>Lakk</b><span>${on ? LAKK[on][0] : 'Første farge'}. Nye farger koster ${kr(LP)}, og er din for alltid.</span><div>${['', ...Object.keys(LAKK)].map(k => { const c = k ? LAKK[k][1] : null, own = !k || this.eier[`e_${tab}_${k}`]; return `<button data-buy="${tab}:lakk:${k}" aria-label="${k ? LAKK[k][0] + (own ? '' : ', ' + LP + ' kroner') : 'Første farge'}" aria-pressed="${on === k}" class="${own ? 'eid' : ''}" style="${c ? `--c:rgb(${c.map(v => Math.round(v * 255)).join()})` : '--c:conic-gradient(#e8ecec 0 50%,#8f1f12 0)'}"></button>`; }).join('')}</div></li>`; }
    else if (tab === 'baat') for (const [k, [n, d, p]] of Object.entries(BATER)) { const own = this.eier['b_' + k], out = this.eier.baat === k; h += own && !out ? row('baat:' + k, n, 'Din. Ligger på land', 0, '').replace('Velg', 'Legg ut') : row('baat:' + k, n, d, p, out ? 'Din, ligger ute' : ''); }
    else if (tab === 'bua') for (const [k, [n, d, p]] of Object.entries(TING)) h += row('bua:' + k, n, d, p, this.eier['v_' + k] ? 'Din' : '');
    else for (const [k, [n, d, p]] of Object.entries(UTST)) h += row('utst:' + k, n, d, p, this.has(k) ? 'Kjøpt' : ''); return h; }
}
