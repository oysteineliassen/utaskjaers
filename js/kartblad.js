// The big chart as drawing instead of a picture, so it stays sharp however close you go: land, depths, contours, quays, railway and houses are
// traced beforehand (kartv/lag_kart.py), the roads come from the net the cars drive on.
const RUTE = 500;
export class Blad {
  constructor(file, C, roads, part) { this.file = file; this.C = C; this.roads = roads; this.part = part; this.ok = false; this.cell = new Map(); }
  load() { return this.p ||= fetch(new URL('../assets/' + this.file, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => this.read(b)).catch(() => { this.p = null; }); }
  read(b) {
    const u = new Uint32Array(b, 0, b.byteLength >> 2), s = new Uint16Array(b, 0, b.byteLength >> 1); let o = 0; const L = this.lag = [];
    for (let k = 0; k < 6; k++) { const P = new Path2D(), n = u[o++]; for (let i = 0; i < n; i++) { const m = u[o++]; let q = o * 2; P.moveTo(s[q] / 2, s[q + 1] / 2); for (let j = 1; j < m; j++) { q += 2; P.lineTo(s[q] / 2, s[q + 1] / 2); } if (k !== 3 && k !== 5) P.closePath(); o += m; } L.push(P); }
    const n = u[o++]; this.hus = new Uint16Array(b, o * 4, n * 5); this.ix = new Map(); for (let i = 0; i < n; i++) { const k = (this.hus[i * 5] / (RUTE * 4) | 0) * 64 + (this.hus[i * 5 + 1] / (RUTE * 4) | 0), e = this.ix.get(k); if (e) e[1] = i + 1; else this.ix.set(k, [i, i + 1]); } this.ok = true;
  }
  // the houses in one square, as one shape
  ruta(i, j) { const k = i * 64 + j; let P = this.cell.get(k); if (P !== undefined) return P; const r = this.ix.get(k); P = null; if (r) { P = new Path2D(); const H = this.hus; for (let q = r[0]; q < r[1]; q++) { const x = H[q * 5] / 4, z = H[q * 5 + 1] / 4, a = H[q * 5 + 2] / 8, b = H[q * 5 + 3] / 8, t = H[q * 5 + 4] / 1e4 - Math.PI / 2, c = Math.cos(t), s = Math.sin(t); P.moveTo(x - a * c - b * s, z + a * s - b * c); P.lineTo(x + a * c - b * s, z - a * s - b * c); P.lineTo(x + a * c + b * s, z - a * s + b * c); P.lineTo(x - a * c + b * s, z + a * s + b * c); P.closePath(); } } this.cell.set(k, P); return P; }
  // houses between x0, z0 and x1, z1 (from the corner of the sheet); the drawing is already set to metres
  husene(x, x0, z0, x1, z1) { for (let i = Math.max(0, x0 / RUTE | 0); i <= x1 / RUTE; i++) for (let j = Math.max(0, z0 / RUTE | 0); j <= z1 / RUTE; j++) { const P = this.ruta(i, j); if (P) x.fill(P); } }
  vei() { const E = this.roads()?.E; if (!E) return []; if (this.vE === E.length && this.V) return this.V; this.vE = E.length; const M = new Map(), { ox, oz } = this.C; for (const e of E) { if (!this.part(e)) continue; const w = Math.max(2.2, Math.round(e.w)); let P = M.get(w); if (!P) M.set(w, P = new Path2D()); e.p.forEach((p, i) => i ? P.lineTo(p[0] - ox, p[1] - oz) : P.moveTo(p[0] - ox, p[1] - oz)); } return this.V = [...M].sort((a, b) => a[0] - b[0]); }
  draw(x, k, ox, oy, w, h, p) {
    const C = this.C, L = this.lag, X = ox + C.ox * k, Z = oy + C.oz * k, u = p / k; x.save(); x.setTransform(k, 0, 0, k, X, Z); x.lineJoin = x.lineCap = 'round'; x.beginPath(); x.rect(0, 0, C.sx, C.sz); x.clip(); x.fillStyle = '#f0f6f6'; x.fillRect(0, 0, C.sx, C.sz); x.fillStyle = '#c9e2ec'; x.fill(L[2], 'evenodd'); x.fillStyle = '#96c6de'; x.fill(L[1], 'evenodd'); x.fillStyle = '#ecd392'; x.fill(L[0], 'evenodd'); if (k > .16 * p) { x.strokeStyle = '#d3b26d'; x.lineWidth = .8 * u; x.stroke(L[3]); } x.strokeStyle = '#4a3e28'; x.lineWidth = u; x.stroke(L[0]);
    x.fillStyle = '#8d8a84'; x.fill(L[4]); const V = this.vei(), fin = k > .22 * p; if (fin) { x.strokeStyle = '#b39f72'; for (const [b, P] of V) { x.lineWidth = Math.max(b, 1.5 * u) + 1.5 * u; x.stroke(P); } } x.strokeStyle = fin ? '#fdfaf2' : '#fbf4e2'; for (const [b, P] of V) { x.lineWidth = Math.max(b, (fin ? 1.5 : .8) * u); x.stroke(P); }
    x.strokeStyle = '#3d3028'; x.lineWidth = Math.max(2.2, 1.5 * u); x.stroke(L[5]); if (k > .5 * p) { x.strokeStyle = '#f6efe0'; x.lineWidth *= .5; x.lineCap = 'butt'; x.setLineDash([9, 9]); x.stroke(L[5]); x.setLineDash([]); }
    x.fillStyle = '#5a4632'; this.husene(x, -X / k, -Z / k, (w - X) / k, (h - Z) / k); x.restore();
  }
}
