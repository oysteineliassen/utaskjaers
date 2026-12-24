// Fine models close to you, light ones farther off. The fine ones are made the first time they are needed, one at a time.
import * as THREE from 'three';
import { Geo } from './objects.js';
import { boat } from './bater.js';
export class Fine { // a small store of fine models
  constructor() { this.g = {}; this.q = new Map(); this.w = 0; }
  get(k, make) { const g = this.g[k]; if (!g && !this.q.has(k)) this.q.set(k, make); return g; }
  tick() { if (!this.q.size || ++this.w < 12) return; this.w = 0; const [k, make] = this.q.entries().next().value; this.q.delete(k); this.g[k] = make().build([[0, 0, 0, 0]]); }
}
export class Fleet { // R: how near the fine model takes over from the ordinary one, and that one from the light one
  constructor(objects, fine, R) { this.o = objects; this.fine = fine; this.R = R; this.I = []; this.S = []; for (const k of ['open', 'jolle', 'cuddy', 'trukket']) this.geo(k, 2); }
  geo(k, l) { return this.fine.get(k + l, () => boat(k, l)); }
  at(d, on) { const [a, b] = this.R; return d < a + (on === 2 ? 5 : 0) ? 2 : d < b + (on > 0 ? 9 : 0) ? 1 : 0; }
  one(m, k) { if (k !== 'ferry' && k !== 'konge') this.S.push({ m, k, lo: m.geometry, on: 0 }); }
  many(m, k) { const n = m.geometry.instanceCount, S = m.geometry.getAttribute('iS').array; this.I.push({ m, k, n, on: new Uint8Array(n), s: Float32Array.from({ length: n }, (_, i) => S[i * 4]), c: [0, 0, 0], near: [] }); }
  drop(m) { const i = this.I.findIndex(q => q.m === m); if (i < 0) return; for (const q of this.I[i].near) if (q) { q.parent?.remove(q); q.geometry.dispose(); } this.I.splice(i, 1); }
  // one boat out of many is gone for a while, because somebody borrowed it
  hide(m, i, on) { const q = this.I.find(q => q.m === m), B = m.geometry.getAttribute('iS'); if (q) { q.s0 ||= q.s.slice(); q.s[i] = on ? 0 : q.s0[i]; B.array[i * 4] = q.on[i] ? 0 : q.s[i]; } else { const s = m.userData.s0 ||= B.array.slice(); B.array[i * 4] = on ? 0 : s[i * 4]; } B.needsUpdate = true; }
  update(p) {
    if (this.S.length) { let gone = false; for (const q of this.S) { const m = q.m; if (!m.parent) { gone = true; continue; } const on = this.at(Math.hypot(m.position.x - p.x, m.position.y - p.y, m.position.z - p.z), q.on); if (on === q.on) continue; const g = on ? this.geo(q.k, on) : q.lo; if (!g) continue; m.geometry = g; q.on = on; } if (gone) this.S = this.S.filter(q => q.m.parent); }
    for (const q of this.I) {
      const m = q.m, g = m.geometry, b = g.boundingSphere, any = !!m.parent && (!b || Math.hypot(b.center.x - p.x, b.center.z - p.z) < b.radius + this.R[1] + 12); if (!any && !q.c[1] && !q.c[2]) continue;
      const A = g.getAttribute('iP').array, B = g.getAttribute('iS'), S = B.array, c = [0, 0, 0], ok = [1, 0, 0]; let turn = false;
      for (let i = 0; i < q.n; i++) { let on = any ? this.at(Math.hypot(A[i * 4] - p.x, A[i * 4 + 1] - p.y, A[i * 4 + 2] - p.z), q.on[i]) : 0; if (on === 2 && c[2] >= 10) on = 1; while (on && !(ok[on] ||= this.geo(q.k, on) ? 1 : 2) || ok[on] === 2) on--; c[on]++; if (on !== q.on[i]) { turn = true; q.on[i] = on; } }
      if (turn) { for (let i = 0; i < q.n; i++) S[i * 4] = q.on[i] ? 0 : q.s[i]; B.needsUpdate = true; } q.c = c;
      for (const l of [1, 2]) {
        let w = q.near[l]; if (!c[l]) { if (w) w.visible = false; continue; }
        if (!w || w.userData.n < c[l]) { if (w) { w.parent?.remove(w); w.geometry.dispose(); } const n = Math.min(q.n, c[l] + 6); w = q.near[l] = new THREE.Mesh(Geo.inst(this.geo(q.k, l), Array.from({ length: n }, () => [0, -99, 0, 0])), m.material); w.userData.n = n; w.frustumCulled = false; w.renderOrder = m.renderOrder; m.parent.add(w); }
        w.visible = true; const P = w.geometry.getAttribute('iP'), T = w.geometry.getAttribute('iS'); let k = 0; for (let i = 0; i < q.n; i++) if (q.on[i] === l) { P.setXYZW(k, A[i * 4], A[i * 4 + 1], A[i * 4 + 2], A[i * 4 + 3]); T.setXYZW(k, q.s[i], S[i * 4 + 1], S[i * 4 + 2], S[i * 4 + 3]); k++; } w.geometry.instanceCount = k; P.needsUpdate = T.needsUpdate = true;
      }
    }
  }
}
