// Keeps an eye on the ground. If the graphics card has let go of the height pictures (it happens on phones short of memory,
// and the land then sinks into the sea), a point read back from the card no longer matches what the page knows, and the
// ground is laid out again without a restart.
import { WORLD, U } from './glsl.js';
export class Guard {
  constructor(e) { this.e = e; this.t = 0; this.bad = 0; this.fixes = 0; this.ask = null; }
  // [texture, x, y, height that should be there]
  point() {
    const e = this.e; if (WORLD.id === 'main') { const m = e.worlds.main; if (!m.h) return null; const i = Math.random() * m.W | 0, j = Math.random() * m.H | 0; return [e.r.properties.get(m.tHeight).__webglTexture, i, j, m.h[j * m.W + i] * .02 - 32]; }
    const g = e.ground; if (!g?.tHeight || !g.sheet) return null; if (Math.random() < .35) { const i = Math.random() * g.gw | 0, j = Math.random() * g.gh | 0; return [g.sheet[0].gl, g.x0 + i, j, g.grov[j * g.gw + i] * .02 - 32]; }
    const L = g.slot.filter(k => k !== null && g.cpu.has(k)); if (!L.length) return null; const k = L[Math.random() * L.length | 0], [i, j] = g.un(k), a = Math.random() * 256 | 0, b = Math.random() * 256 | 0, n = g.n; return [g.tHeight.gl, ((i % n + n) % n) * 256 + a, ((j % n + n) % n) * 256 + b, g.cpu.get(k)[(b + 1) * 258 + a + 1] * .02 - 32]; }
  // the answer is fetched some frames later, so the card is never kept waiting
  put() { const G = this.e.r.getContext(), p = this.point(); if (!p || !p[0]) return; const st = this.e.r.state; this.fb ||= G.createFramebuffer(); this.pb ||= G.createBuffer(); st.bindFramebuffer(G.FRAMEBUFFER, this.fb); G.framebufferTexture2D(G.FRAMEBUFFER, G.COLOR_ATTACHMENT0, G.TEXTURE_2D, p[0], 0); if (G.checkFramebufferStatus(G.FRAMEBUFFER) !== G.FRAMEBUFFER_COMPLETE) { st.bindFramebuffer(G.FRAMEBUFFER, null); this.off = G.isTexture(p[0]); if (!this.off) this.bad = 9; return; }
    G.bindBuffer(G.PIXEL_PACK_BUFFER, this.pb); G.bufferData(G.PIXEL_PACK_BUFFER, 16, G.STREAM_READ); G.readPixels(p[1], p[2], 1, 1, G.RGBA, G.FLOAT, 0); G.bindBuffer(G.PIXEL_PACK_BUFFER, null); st.bindFramebuffer(G.FRAMEBUFFER, null); this.ask = { f: G.fenceSync(G.SYNC_GPU_COMMANDS_COMPLETE, 0), h: p[3], ver: this.e.ground?.ver, id: WORLD.id }; }
  get() { const G = this.e.r.getContext(), a = this.ask, s = G.clientWaitSync(a.f, 0, 0); if (s === G.TIMEOUT_EXPIRED) return; G.deleteSync(a.f); this.ask = null; if (s === G.WAIT_FAILED || a.id !== WORLD.id) return; const o = this.o ||= new Float32Array(4); G.bindBuffer(G.PIXEL_PACK_BUFFER, this.pb); G.getBufferSubData(G.PIXEL_PACK_BUFFER, 0, o); G.bindBuffer(G.PIXEL_PACK_BUFFER, null); this.seen = [o[0], a.h]; if (Math.abs(o[0] - a.h) > .25) { this.bad++; this.t = Math.min(this.t, .4); } else this.bad = 0; }
  update(dt) {
    if (this.off || this.e.r.getContext().isContextLost()) return; if (this.ask) { this.get(); return; } this.t -= dt; if (this.bad >= 3) { this.bad = 0; this.t = 3; this.fix(); return; } if (this.t > 0) return; this.t = 5; this.put(); }
  soon() { this.t = 0; }
  fix() { const e = this.e; this.fixes++; console.warn('Terrenget var borte og legges inn på nytt', this.seen); if (WORLD.id === 'main') { e.letGo('main'); e.need('main').then(() => WORLD.id === 'main' && e.apply(e.worlds.main)); } else { e.ground.again(); e.roadMap?.again(); } }
}
