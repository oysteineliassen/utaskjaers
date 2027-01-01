// Keeps an eye on the ground. If the graphics card has let go of the height pictures (it happens on phones short of memory,
// and the land then sinks into the sea), a point read back from the card no longer matches what the page knows, and the
// ground is laid out again without a restart.
import * as THREE from 'three';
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

// A few small squares laid a little under the ground (or under the sea), drawn just before it and leaving no mark. If the card says that one
// of them shows, nothing stands in the way, and then the ground above it must show too. If none does, a wall or a boat hides the view,
// and the question means nothing.
class Prove {
  constructor(e, order) { this.g = e.r.getContext(); this.n = 0; this.live = false; const N = 15, P = this.P = new THREE.BufferAttribute(new Float32Array(N * 12), 3).setUsage(THREE.DynamicDrawUsage), I = []; for (let i = 0; i < N; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', P); g.setIndex(I); g.setDrawRange(0, 0); this.geo = g; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const m = this.m = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, colorWrite: false, depthWrite: false, vertexShader: 'precision highp float;in vec3 position;uniform mat4 projectionMatrix,viewMatrix;void main(){gl_Position=projectionMatrix*(viewMatrix*vec4(position,1.));}', fragmentShader: 'precision mediump float;out vec4 o;void main(){o=vec4(1.);}' })); m.frustumCulled = false; m.renderOrder = order; m.visible = false; e.scene.add(m);
    m.onBeforeRender = () => { if (this.live) { this.g.beginQuery(this.g.ANY_SAMPLES_PASSED, this.q = this.g.createQuery()); this.on = true; } }; m.onAfterRender = () => { if (this.on) { this.g.endQuery(this.g.ANY_SAMPLES_PASSED); this.on = this.live = false; } }; }
  // squares that face the camera, as large as a thumb nail at arm's length
  put(L, c) { const A = this.P.array, n = Math.min(15, L.length), R = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 0), V = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 1); for (let i = 0; i < n; i++) { const [x, y, z, d] = L[i], s = .012 * d; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], k) => { const o = (i * 4 + k) * 3; A[o] = x + (R.x * a + V.x * b) * s; A[o + 1] = y + (R.y * a + V.y * b) * s - d * d * 3.2e-7; A[o + 2] = z + (R.z * a + V.z * b) * s; }); } this.P.needsUpdate = true; this.geo.setDrawRange(0, n * 6); this.n = n; }
  open(yes) { this.live = this.m.visible = !!yes && !this.q && this.n > 0; } shut() { this.live = this.m.visible = false; }
  // null: the card has not answered yet
  ans() { if (!this.q) return false; if (!this.g.getQueryParameter(this.q, this.g.QUERY_RESULT_AVAILABLE)) return null; const v = !!this.g.getQueryParameter(this.q, this.g.QUERY_RESULT); this.g.deleteQuery(this.q); this.q = null; return v; }
}

// Watches the picture itself: is the land that ought to be in view really drawn? The card is asked how much of the ground it put
// on the screen, and the page works out whether there should be any. If not, the ground is drawn a simpler way, and that way is
// remembered for this card. PowerVR (Pixel 10) starts one step down at once.
export class Eye {
  constructor(e, store) {
    this.e = e; this.store = store; this.g = e.r.getContext(); this.t = 1.5; this.miss = 0; this.q = null; this.live = false; if (store.get('vakt', 0) < 46) { store.set('vakt', 46); store.set('bakke', null); store.set('sjo', null); } /* before version 46 a house wall close by was taken for missing ground, and the plainest way was kept for good */ const m = store.get('bakke', null); this.pr = new Prove(e, 5.5); this.start = m && m[0] === e.gpu ? m[1] : /powervr|imagination|img /i.test(e.gpu) ? 1 : 0; if (this.start) e.terrain.setMode(this.start, e); e.eye = this;
    e.terrain.group.children.forEach((o, l) => { if (l > 5) return; o.onBeforeRender = () => { if (this.live && this.want === l) { this.g.beginQuery(this.g.ANY_SAMPLES_PASSED, this.q = this.g.createQuery()); this.on = true; } }; o.onAfterRender = () => { if (this.on) { this.g.endQuery(this.g.ANY_SAMPLES_PASSED); this.on = false; this.live = false; } }; }); { const o = e.sky.mesh; o.onBeforeRender = () => { if (this.live && this.want < 0) { this.g.beginQuery(this.g.ANY_SAMPLES_PASSED, this.q = this.g.createQuery()); this.on = true; } }; o.onAfterRender = () => { if (this.on) { this.g.endQuery(this.g.ANY_SAMPLES_PASSED); this.on = false; this.live = false; } }; } this.want = -1; this.sea = new SeaEye(e, store, this); this.sure = 0; /* first asked about the sky, which is always there: a card that says no to that cannot be asked */ }
  open() { this.live = this.arm && !this.q; this.pr.open(this.live && this.want >= 0); this.sea.open(); } shut() { this.live = false; this.pr.shut(); this.sea.live = false; this.sea.pr.shut(); }
  // directions, of five ahead, in which dry land stands above the sea and inside the picture
  land() { const e = this.e, c = e.cam, d = c.getWorldDirection(c.position.clone()), a0 = Math.atan2(d.x, -d.z), p0 = Math.asin(Math.max(-1, Math.min(1, d.y))), v = c.fov * .0087 - .04, P = c.position, L = this.pts = []; let n = 0; for (const o of [-.30, -.14, 0, .14, .30]) { const sx = Math.sin(a0 + o), sz = -Math.cos(a0 + o); let top = -9; for (let t = 4; t < 620; t *= 1.13) { const h = e.hAt(P.x + sx * t, P.z + sz * t), a = Math.atan2(Math.max(h, 0) - P.y, t); if (a > top) { top = a; if (a > p0 - v && a < p0 + v) { const y = h - .25 - t * .015; if (y > .5 && L.length < 15) L.push([P.x + sx * t, y, P.z + sz * t, t]); if (h > 2) { n++; break; } } } } } return n; }
  tick(dt, busy) {
    this.sea.tick(busy); const now = performance.now(); dt = Math.min(1, (now - (this.at || now)) / 1000); this.at = now; // by the clock: a slow phone draws few frames
    const g = this.g; if (g.isContextLost()) { this.q = null; return; } if (this.q && !this.on) { if (!g.getQueryParameter(this.q, g.QUERY_RESULT_AVAILABLE)) return; const free = this.want < 0 || this.pr.ans(); if (free === null) return; const hit = g.getQueryParameter(this.q, g.QUERY_RESULT); g.deleteQuery(this.q); this.q = null; if (this.want < 0) { this.arm = false; this.sure += hit ? 9 : -1; this.t = .3; return; } if (hit) { this.arm = false; this.miss = 0; this.seen = true; this.t = 4; } else if (!free) { this.arm = false; this.t = .8; } else if (++this.want > 5) { this.arm = false; this.miss++; this.t = .5; if (this.miss >= 4) this.down(); } return; }
    if (this.sure < -8) return; if (busy) { this.arm = false; this.miss = 0; return; } if (this.arm) { if ((this.age += dt) > 2) this.arm = false; return; } this.t -= dt; if (this.t > 0) return; this.t = .5; if (this.land() < 3) return; this.pr.put(this.pts, this.e.cam); this.arm = true; this.age = 0; this.want = this.sure > 0 ? 0 : -1; }
  down() { const T = this.e.terrain; this.miss = 0; this.seen = false; this.t = 2; if (T.mode >= 3) { this.lost = true; return; } T.setMode(T.mode + 1, this.e); this.store.set('bakke', [this.e.gpu, T.mode]); console.warn('Bakken ble ikke tegnet. Prøver måte', T.mode); }
  // for the pause card: what the phone draws with, so that a picture of it says what is going on
  line() { const m = /(PowerVR|Adreno|Mali|Xclipse|Immortalis|Apple|Intel|NVIDIA|AMD|SwiftShader)[^,()]*/i.exec(this.e.gpu); return (m ? m[0].trim() : this.e.gpu.slice(0, 40)) + ' · bakke ' + this.e.terrain.mode + (this.lost ? ' mangler' : this.seen ? ' ok' : this.sure < -8 ? ' ukjent' : '') + (this.bad || '') + this.sea.line(); }
}

// The same watch over the sea: if there is open water in the picture and the card put none of it on the screen, a lighter way is taken
export class SeaEye {
  constructor(e, store, eye) {
    this.e = e; this.store = store; this.eye = eye; this.g = eye.g; this.q = null; this.t = 1; this.miss = 0; this.at = 0; this.pr = new Prove(e, 4.9); const m = store.get('sjo', null), M = e.ocean.mesh; e.ocean.setMode(m && m[0] === e.gpu ? m[1] : /powervr|imagination|img /i.test(e.gpu) ? 1 : 0);
    M.onBeforeRender = () => { if (this.live) { this.g.beginQuery(this.g.ANY_SAMPLES_PASSED, this.q = this.g.createQuery()); this.on = true; } }; M.onAfterRender = () => { if (this.on) { this.g.endQuery(this.g.ANY_SAMPLES_PASSED); this.on = this.live = this.arm = false; } }; }
  open() { this.live = this.arm && !this.q; this.pr.open(this.live); }
  // how many of fifteen points in the picture are surely open water, with nothing in between
  sea() { const e = this.e, c = e.cam, P = c.position, d = c.getWorldDirection(P.clone()), a0 = Math.atan2(d.x, -d.z), p0 = Math.asin(Math.max(-1, Math.min(1, d.y))), v = c.fov * .0087 - .05, S = e.stream?.group.visible ? e.stream : null, L = this.pts = []; let n = 0; if (P.y < .4) return 0;
    for (const o of [-.28, -.14, 0, .14, .28]) for (const k of [-.7, -.35, 0, .35, .7]) { const p = p0 + v * k; if (p > -.012) continue; const t = P.y / Math.tan(-p); if (t < 3 || t > 700) continue; const X = Math.sin(a0 + o) * t, Z = -Math.cos(a0 + o) * t; let ok = e.hAt(P.x + X, P.z + Z) < -1.2; for (const s of [.15, .3, .45, .6, .75, .9]) { if (!ok) break; const x = P.x + X * s, z = P.z + Z * s, y = P.y * (1 - s) - .25; if (e.hAt(x, z) > y || S && (S.roofAt(x, z) > y || S.kaiAt(x, z) > y)) ok = false; } if (ok) { n++; L.push([P.x + X, -1 - t * .02, P.z + Z, t]); } } return n; }
  tick(busy) {
    const g = this.g, now = performance.now(), dt = Math.min(1, (now - (this.at || now)) / 1000); this.at = now; if (g.isContextLost()) { this.q = null; return; }
    if (this.q && !this.on) { if (!g.getQueryParameter(this.q, g.QUERY_RESULT_AVAILABLE)) return; const free = this.pr.ans(); if (free === null) return; const hit = g.getQueryParameter(this.q, g.QUERY_RESULT); g.deleteQuery(this.q); this.q = null; if (hit) { this.miss = 0; this.seen = true; this.t = 4; } else if (!free) this.t = .8; else { this.miss++; this.t = .4; if (this.miss >= 4) this.down(); } return; }
    if (busy || this.eye.sure < 1) { this.arm = false; if (busy) this.miss = 0; return; } if (this.arm) { if ((this.age += dt) > 2) this.arm = false; return; } this.t -= dt; if (this.t > 0) return; this.t = .5; if (this.sea() < 4) return; this.pr.put(this.pts, this.e.cam); this.arm = true; this.age = 0; }
  down() { const O = this.e.ocean; this.miss = 0; this.seen = false; this.t = 2; if (O.mode >= 3) { this.lost = true; return; } O.setMode(O.mode + 1); this.store.set('sjo', [this.e.gpu, O.mode]); console.warn('Sjøen ble ikke tegnet. Prøver måte', O.mode); }
  line() { return ' · sjø ' + this.e.ocean.mode + (this.lost ? ' mangler' : this.seen ? ' ok' : ''); }
}
