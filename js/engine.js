// Loads everything and draws one frame.
import * as THREE from 'three';
import { SEA, WAKE } from './donning.js';
import { U, WORLD } from './glsl.js';
import { Waves } from './waves.js';
import { Ocean } from './ocean.js';
import { Terrain } from './terrain.js';
import { chan } from './land.js';
import { Sky, KEYS } from './sky.js';
import { Objects, trees, Geo, boat } from './objects.js';
import { Cockpit } from './cockpit.js';
import { Spray, Rain, Trail } from './fx.js';
import { Post } from './post.js';
import { build as buildPaulen, ORIGIN, PARKED } from './paulen.js';
import { Float, inst } from './flyt.js';
import { FINE } from './fine.js';
import { Ground } from './ruter.js';
import { RoadMap } from './veikart.js';
import { canPack, packed, small } from './bilder.js';
import { Stream } from './stream.js';
import { Roads } from './roads.js';
import { Bridge } from './bridge.js';
import { Bruer } from './bruer.js';
import { Bua } from './bua.js';
import { nearTrail, sight } from './parked.js';
import { nightSky, Lamps } from './night.js';
import { OKS, GRN, QUAYS, GQUAY } from './oksoy.js';
import { ansten, ANSTEN, FLASH, Lights } from './landmarks.js';
import { Fine, Fleet } from './flate.js';
export const QUALITY = {
  hoy: { level: 2, rings: 300, segs: 230, grid: 128, s0: .7, levels: 8, msaa: 4, refl: .5, reflEvery: 1, mblur: 8, shadow: 1024, spray: 900, rain: 900, sky: '', px: 1.5, max: 2000 * 1200, houseFar: 2600, treeFar: 2600, a2c: true, ring: 2900, fTree: 2100, near: 270 },
  middels: { level: 1, rings: 230, segs: 170, grid: 112, s0: .8, levels: 8, msaa: 4, refl: .35, reflEvery: 2, mblur: 5, shadow: 768, spray: 560, rain: 600, sky: '', px: 1.25, max: 1600 * 900, houseFar: 1700, treeFar: 1900, a2c: true, ring: 2300, fTree: 1400, near: 190 },
  mobil: { level: 0, rings: 170, segs: 118, grid: 88, s0: 1.0, levels: 8, msaa: 2, refl: .25, reflEvery: 2, mblur: 4, shadow: 512, spray: 330, rain: 380, sky: '_s', px: 1.3, max: 1280 * 620, houseFar: 1100, treeFar: 1300, a2c: true, ring: 1700, fTree: 850, near: 110 },
};
const A = new URL('../assets/', import.meta.url).href;
const img = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Fikk ikke lastet ' + n)); i.src = A + n; });
const fa = [0, 0], tick = () => new Promise(r => setTimeout(r, 0));
export class Engine {
  constructor(canvas, qname) {
    this.q = QUALITY[qname]; this.qname = qname; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
    if (!r.capabilities.isWebGL2) throw new Error('WebGL2 mangler'); r.autoClear = false; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.getContext().getExtension('EXT_color_buffer_float'); r.getContext().getExtension('EXT_color_buffer_half_float'); r.getContext().getExtension('OES_texture_float_linear'); r.info.autoReset = false; r.sortObjects = true;
    { const g = r.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); this.gpu = String(x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)); } this.assets = A; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(62, 1, .35, 12000); this.cam.rotation.order = 'YXZ'; this.projC = new THREE.PerspectiveCamera(62, 1, .05, 6); this.t = 0; this.frame = 0; this.scale = 1;
  }
  tex(im, o = {}) { const t = new THREE.Texture(im); t.wrapS = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.wrapT = o.clampT || o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.flipY = o.flip ?? true; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = o.mip ?? true; t.minFilter = o.mip === false ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter; t.anisotropy = o.an ?? 1; t.needsUpdate = true; if (!o.keep) t.onUpdate = () => { t.image = null; t.onUpdate = null; }; return t; }
  async load(progress) {
    const q = this.q, pk = q.level === 0 && canPack(this.r) ? '.e.webp' : '.jpg', names = ['height.webp', 'light.webp', 'mats.webp', 'sea.png', 'rock_c' + pk, 'rock_n.jpg', 'heath' + pk, 'foam.jpg', 'tree_c' + pk, 'tree_n.jpg', 'spray.jpg', ...KEYS.filter(k => k.n !== 'natt').map(k => `sky_${k.n}${q.sky}` + '.jpg')]; let n = 0; const tot = names.length + 2, step = x => { n++; progress(n / tot * .55); return x; };
    const [im, world, cock] = await Promise.all([Promise.all(names.map(f => img(f).then(step))), fetch(A + 'world.json').then(r => r.json()).then(step), fetch(A + 'cockpit.json').then(r => r.json()).then(step)]);
    this.world = world; const I = Object.fromEntries(names.map((f, i) => [f.split('.')[0], im[i]])), an = Math.min(q.level ? 8 : 4, this.r.capabilities.getMaxAnisotropy());
    const main = { id: 'main', W: WORLD.W, H: WORLD.H, res: WORLD.res, sx: WORLD.sx, sz: WORLD.sz, ox: 0, oz: 0, det: 0, s0: q.s0 }; this.maps(main, I.height, I.light, I.mats, I.sea); this.worlds = { main }; this.apply(main); progress(.62); await tick();
    const foam = this.tex(I.foam, { an }), rockN = this.tex(I.rock_n, { an }), tx = (n, W, H, o) => pk === '.jpg' ? this.tex(I[n], { an, ...o }) : packed(this.r, I[n], W, H, an), rock = tx('rock_c', 1024, 1024), heath = tx('heath', 1024, 1024);
    this.sky = new Sky(); this.sky.load(this.r, Object.fromEntries(KEYS.map(k => { const n = `sky_${k.n}${q.sky}`; return [k.n, k.n === 'natt' ? nightSky : () => this.tex(I[n], { clampT: 1, keep: 1 })]; })));
    this.waves = new Waves(); let l = performance.now(); for (const p of this.waves.bake(this.r)) { if (performance.now() - l > 30) { progress(.62 + p * .24); await tick(); l = performance.now(); } }
    this.ocean = new Ocean(this.waves, q); this.ocean.uni.tFoam.value = foam; this.terrain = new Terrain(q); Object.assign(this.terrain.shared.tRock, { value: rock }); this.terrain.shared.tRockN.value = rockN; this.terrain.shared.tHeath.value = heath; try { this.terrain.grain = chan(I.rock_n, 64, 64, 2); } catch { this.terrain.grain = null; } this.rock = [rock, rockN];
    progress(.88); await tick(); const L = world.land, near = (x, z) => { let b = [1e9, x, z]; for (let j = -40; j < 41; j++) for (let i = -40; i < 41; i++) { const X = x + i * 3, Z = z + j * 3, hh = this.hAt(X, Z); if (hh > 1.6 && hh < 5) { const d = Math.hypot(i, j); if (d < b[0]) b = [d, X, Z]; } } return [b[1], b[2]]; }; L.nyfyr = near(1235, 3225);
    this.objects = new Objects(world, (x, z) => this.hAt(x, z), q, foam); this.fine = new Fine(); this.objects.fleet = new Fleet(this.objects, this.fine, [[32, 85], [55, 140], [90, 220]][this.q.level]); this.objects.shared.tRock.value = this.rock[0]; this.objects.shared.tRockN.value = this.rock[1]; this.trees = trees(world.trees, tx('tree_c', 2048, 1024), q.level ? this.tex(I.tree_n, { an }) : small(this.r, I.tree_n, an), q.a2c && q.msaa > 0, q.treeFar);
    progress(.93); await tick(); this.cock = new Cockpit(cock, q, foam); this.spray = new Spray(q.spray, this.tex(I.spray)); this.rain = new Rain(q.rain); this.trail = new Trail(this.r); this.post = new Post(this.r, q);
    { const at = { x: 3054, z: 3027 }, h = (x, z) => this.hAt(x, z); for (const g of ansten(h, at)) { const m = new THREE.Mesh(g.build([[0, 0, 0, 0]]), this.objects.mat); m.renderOrder = 2; this.objects.group.add(m); } const O = L.oksoy, G = L.gron; this.lights = { main: new Lights([{ x: at.x, y: at.Y + 4.72, z: at.z, f: FLASH.ansten }, { x: O[0], y: h(...O) + 61.5, z: O[1], f: FLASH.oksoy }, { x: G[0] - 5.27, y: h(...G) + 13.8, z: G[1] + 7.24, f: FLASH.gron }]) }; this.objects.group.add(this.lights.main.mesh); }
    this.scene.add(this.sky.mesh, this.ocean.mesh, this.terrain.group, this.objects.group, this.trees, this.cock.root, this.spray.mesh, this.rain.mesh);
    this.camR = new THREE.PerspectiveCamera(); this.camR.matrixAutoUpdate = false; this.camR.matrixWorldAutoUpdate = false; this.flip = new THREE.Matrix4().makeScale(1, -1, 1); this.resize(); progress(.96); await tick();
  }
  // collision heights stay on the CPU, the same numbers go to the GPU as half floats, slopes as a normal map
  // heights are kept as the picture's own 16-bit steps (2 cm), normals as two bytes: half the memory of before.
  // (the small chart of the whole coast; the full-size world has its own way, ruter.js)
  maps(w, im, light, mats, sea) {
    const { W, H, res } = w, drop = t => { t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t; }, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0); const h = w.h = new Uint16Array(W * H), hf = new Uint16Array(W * H); for (let y = 0; y < H; y += 330) { const n = Math.min(330, H - y), px = cx.getImageData(0, y, W, n).data; for (let i = 0, o = y * W; i < W * n; i++, o++) { h[o] = px[i * 4] * 256 + px[i * 4 + 1]; hf[o] = THREE.DataUtils.toHalfFloat(h[o] * .02 - 32); } } cv.width = cv.height = 1;
    const dt = (d, f, ty, mip) => { const t = new THREE.DataTexture(d, W, H, f, ty); t.magFilter = THREE.LinearFilter; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = !!mip; t.needsUpdate = true; return drop(t); }; w.tHeight = dt(hf, THREE.RedFormat, THREE.HalfFloatType);
    const nm = new Uint8Array(W * H * 2), k = .02 / (2 * res); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, a = x ? -1 : 0, b = x < W - 1 ? 1 : 0, c = y ? -W : 0, d = y < H - 1 ? W : 0; const gx = (h[i + b] - h[i + a]) * .5 + (h[i + b + c] - h[i + a + c] + h[i + b + d] - h[i + a + d]) * .25, gz = (h[i + d] - h[i + c]) * .5 + (h[i + d + a] - h[i + c + a] + h[i + d + b] - h[i + c + b]) * .25; const nx = -gx * k, nz = -gz * k, l = 1 / Math.hypot(nx, nz, 1), o = i * 2; nm[o] = nx * l * 127.5 + 127.5; nm[o + 1] = nz * l * 127.5 + 127.5; }
    w.tNormal = dt(nm, THREE.RGFormat, THREE.UnsignedByteType, true); w.tLight = this.tex(light, { clamp: 1, flip: false }); w.tMats = this.tex(mats, { clamp: 1, flip: false }); if (!sea) return; w.tSea = this.tex(sea, { clamp: 1, flip: false, mip: false });
    w.sea = this.seaMap(sea); }
  seaMap(sea) { const c2 = document.createElement('canvas'), sw = c2.width = sea.width, sh = c2.height = sea.height, x = c2.getContext('2d'); x.drawImage(sea, 0, 0); const d = x.getImageData(0, 0, sw, sh).data; return { w: sw, h: sh, d: new Float32Array(sw * sh).map((_, i) => d[i * 4] / 255 * 1.6) };
  }
  apply(w) { for (const k of ['id', 'W', 'H', 'res', 'sx', 'sz', 'ox', 'oz']) WORLD[k] = w[k]; this.h = w.h; this.sea = w.sea; U.tSea.value = w.tSea; if (w.det) { this.ground.open(); this.roadMap?.open(); this.ground.use(); } else { this.ground && (this.ground.on = false); for (const k of ['tHeight', 'tNormal', 'tLight', 'tMats']) U[k].value = w[k]; } U.uMO.value.set(w.ox, w.oz, w.det ? 1 : 0, 0); U.uWS.value.set(w.sx, w.sz); U.uDet.value = w.det; U.uRO.value.w = w.det && this.roads ? 1 : 0; U.uTF.value = w.det ? this.q.fTree : 1e5; this.reach(1); this.reflOk = false; if (this.terrain?.mode) this.terrain.land.place(w, A); }
  // only one of the two worlds is held in memory. fetches the small one back when it is asked for
  async need(id) { if (id !== 'main' || this.worlds.main.h) return; this.back ||= Promise.all(['height.webp', 'light.webp', 'mats.webp', 'sea.png'].map(img)).then(I => { this.maps(this.worlds.main, ...I); this.back = null; }, e => { this.back = null; throw e; }); return this.back; }
  letGo(id) { if (id === 'main') { const m = this.worlds.main; if (!m.h) return; for (const k of ['tHeight', 'tNormal', 'tLight', 'tMats']) { m[k].dispose(); m[k] = null; } m.h = null; } else { this.ground?.close(); this.roadMap?.close(); } }
  reach(k) { if (this.terrain) this.terrain.s0 = this.worlds[WORLD.id].s0 * k; } // coarser ground mesh that carries further, for flying
  setWorld(id) { if (WORLD.id === id) return; this.apply(this.worlds[id]); this.letGo(id === 'main' ? 'paulen' : 'main'); this.objects.group.visible = this.trees.visible = id === 'main'; if (this.paulen) { this.paulen.group.visible = id === 'paulen'; this.stream.group.visible = id === 'paulen'; } if (this.post) this.post.first = true; }
  // Flekkerøya in full size: a 2.5 m map of the whole island at once, Paulen inside it at 0.5 m,
  // and houses, quays and trees in 500 m tiles that come and go as you move (stream.js)
  async loadPaulen(progress = () => { }) {
    if (this.worlds.paulen) return; let n = 0; const st = x => { progress(++n / 7); return x; }, js = f => fetch(A + f).then(r => { if (!r.ok) throw new Error(f); return r.json(); }), q = this.q; const [G, D, ix, RD, bs] = await Promise.all([js('g/rute.json'), js('paulen.json'), js('f_index.json'), js('f_road.json'), img('f_sea.png')].map(p => p.then(st))); G.fine = A; const ground = this.ground = new Ground(this.r, A + 'g/', G, [6, 8, 8][q.level]);
    // a few things are built once and for all: the heights they stand on are fetched first and let go of afterwards
    await ground.hold([[-790, 1620], [-790, 1720], [-900, 1575], [87, 1350], [-2533, 3446], [4340, 1080], [4380, 1130], [-893, -5307], [-930, -5400], [-1031, -6181], [-517, -5960], [-852, -7000], [-852, -7150], [-740, -7150], [-395, -6574], [-330, -6500], [-460, -6650], [3459, -5871], [-906, -5671], [-953, -5514], [4319, -4384], [-1417, -2097]], FINE).then(st);
    const w = { id: 'paulen', W: G.sx / 2.5, H: G.sz / 2.5, res: 2.5, sx: G.sx, sz: G.sz, ox: G.ox, oz: G.oz, lim: G.lim, det: 1, s0: q.s0 * .5, sea: this.seaMap(bs), tSea: this.tex(bs, { clamp: 1, flip: false, mip: false }) }; const rm = this.roadMap = new RoadMap(this.r, A + 'g/', G); await tick();
    const keep = this.h; this.h = w.h; const old = { ...WORLD }; this.worlds.paulen = w; for (const k of ['id', 'W', 'H', 'res', 'sx', 'sz', 'ox', 'oz']) WORLD[k] = w[k]; ground.amp = (x, z) => { const s = w.sea, u = Math.max(0, Math.min(s.w - 1, (x - w.ox) / w.sx * s.w | 0)), v = Math.max(0, Math.min(s.h - 1, (z - w.oz) / w.sz * s.h | 0)); return s.d[v * s.w + u]; }; const o = buildPaulen(this, D), group = new THREE.Group(); group.visible = false; const add = g => { const m = new THREE.Mesh(g, this.objects.mat); m.renderOrder = 2; group.add(m); return m; };
    o.geos.forEach(g => { const m = add(g); m.userData.far = q.level ? 1500 : 620; m.userData.r = g.boundingSphere; }); add(o.far);
    const by = {}; o.boats.forEach((b, i) => { b.i = (by[b.k] ||= []).push([b.x, -.02, b.z, -b.r, b.s, .93 + .1 * (i % 3) / 3, i, 1]) - 1; }); const KG = k => this.objects.kinds[k] ||= boat(k).build([[0, 0, 0, 0]]); { const near = (x, z) => o.colliders.filter(c => Math.abs(c.x - x) < 24 && Math.abs(c.z - z) < 24), free = (x, z) => this.hAt(x, z) < -.12; for (const k in by) { const m = add(Geo.inst(KG(k), by[k])); this.objects.fleet?.many(m, k); m.geometry.boundingSphere && (m.geometry.boundingSphere.radius += 8); for (const b of o.boats) if (b.k === k) new Float({ k, x: b.x, z: b.z, yaw: b.r, s: b.s, c: b.c, put: inst(m, b.i), at: [m, b.i], rope: b.rope, near, free }); } } for (const k of ['cuddy', 'jolle']) KG(k);
    const buoy = new Geo(); buoy.lathe(0, -.22, 0, [[0, 0], [.17, .05], [.25, .22], [.17, .40], [.05, .46], [.05, .56], [0, .56]], [.85, .07, .05], 9, 10); const fl = []; for (let i = 0; i < 400 && fl.length < 34; i++) { const r = n => { const x = Math.sin((i * 2 + n) * 91.7 + 3.1) * 9341.7; return x - Math.floor(x); }, x = 195 + r(0) * 330, z = 520 + r(1) * 150; if (this.hAt(x, z) < -1.1 && [0, 1, 2, 3].every(a => this.hAt(x + [5, -5, 0, 0][a], z + [0, 0, 5, -5][a]) < -.5) && !fl.some(f => Math.hypot(f[0] - x, f[2] - z) < 9)) fl.push([x, .02, z, 0, i % 4 ? 1 : 1.3, i % 5 ? 1 : 1.25, 0, 1]); } add(Geo.inst(buoy.build([[0, 0, 0, 0]]), fl));
    const u = this.trees.material.uniforms, t = trees(D.trees, u.tC.value, u.tN.value, q.a2c && q.msaa > 0, q.fTree); { const P = t.geometry.getAttribute('iP'); for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); if (x > 269 && x < 282 && z > 619 && z < 634.6 || x > 325 && x < 332.5 && z > 673 && z < 681 || Math.abs(x - 304) < 6 && z > 650 && z < 680 || Math.abs(x - 304) < 9 && z >= 680 && z < 701 || nearTrail(x, z, 2.3) || sight(x, z, 2.6)) P.setW(i, 0); } } group.add(t); this.trees2 = t; group.traverse(m => { m.frustumCulled = m !== t && m !== group; }); this.scene.add(group); this.stream = new Stream(this, ix, A, t.material, D); this.scene.add(this.stream.group); { const O = ORIGIN.oksoy, G = ORIGIN.gron; this.lights.paulen = new Lights([{ x: ANSTEN.x, y: ANSTEN.Y + 4.72, z: ANSTEN.z, f: FLASH.ansten }, { x: O[0], y: OKS.y + 32, z: O[1], f: FLASH.oksoy }, { x: G[0], y: GRN.y + 12.6, z: G[1], f: FLASH.gron }]); this.stream.group.add(this.lights.paulen.mesh); } await tick(); this.bridge = new Bruer(this, new Bridge(this, RD.br[0], this.stream.group), RD.br.slice(1), this.stream.group); this.stream.bridge = this.bridge; this.bua = new Bua(this, [...o.floors, ...QUAYS.map(p => ({ p, y: 1.14 })), { p: GQUAY, y: 1.14 }]); group.add(this.bua.group); this.lamps = new Lamps(this); for (const [x, z] of [[158, 577], [176, 579], [220, 576], [150, 548], [146, 520], [168, 610], [140, 600]]) this.lamps.add(x + .42, this.hAt(x, z) + 4.40, z - .15, 2.6, undefined, .42); this.lamps.add(277.675, 5.22, 623.98, 1.0); this.lamps.add(278.82, 3.52, 631.9, .8); for (const q of PARKED) if (this.hAt(q[0], q[1]) > .4) RD.p.push(q); this.roads = new Roads(this, RD, rm, this.stream.group); this.paulen = { group, D, colliders: o.colliders, trees: t }; Object.assign(WORLD, old); this.h = keep; st(ground.letGo());
  }
  // a place mapped at half a metre: [how much it counts, its height], smooth: as it is drawn
  fineAt(x, z, smooth) {
    for (const q of FINE) { if (!q.H) continue; const m = Math.min(x - q.x, q.x + q.w - x, z - q.z, q.z + q.d - z) - 3; if (m <= 0) continue; const W = q.w * 2, h = q.H, k = m >= 24 ? 1 : m / 24, u = (x - q.x) * 2 - .5, v = (z - q.z) * 2 - .5, i = u | 0, j = v | 0, a = u - i, b = v - j; fa[0] = k; if (!smooth) { const o = j * W + i; fa[1] = ((h[o] * (1 - a) + h[o + 1] * a) * (1 - b) + (h[o + W] * (1 - a) + h[o + W + 1] * a) * b) * .02 - 32; return fa; }
      const f = t => { const t2 = t * t, t3 = t2 * t, s = 1 - t; return [s * s * s / 6, (4 - 6 * t2 + 3 * t3) / 6, (1 + 3 * t + 3 * t2 - 3 * t3) / 6, t3 / 6]; }, X = f(a), Z = f(b); let y = 0; for (let q = 0; q < 4; q++) { const o = (j - 1 + q) * W + i - 1; y += Z[q] * (h[o] * X[0] + h[o + 1] * X[1] + h[o + 2] * X[2] + h[o + 3] * X[3]); } fa[1] = y * .02 - 32; return fa; }
    return null; }
  hAt(x, z) {
    if (WORLD.id === 'paulen') { const f = this.fineAt(x, z), w = this.worlds.paulen; if (f && f[0] === 1) return f[1]; if (x < w.ox || z < w.oz || x > w.ox + w.sx || z > w.oz + w.sz) { const y = this.ground.hc(x, z); return y > 0 ? y : -26; } const y = this.ground.h(x, z); return f ? y + (fa[1] - y) * fa[0] : y; }
    const { W, H, res } = WORLD, h = this.h; let u = x / res - .5, v = z / res - .5; if (!h) return -26; if (u < 0 || v < 0 || u >= W - 1 || v >= H - 1) { if (v < 0 || u < 0 && z < 2700 || u >= W - 1 && z < 1500) { u = Math.max(0, Math.min(W - 1.01, u)); v = Math.max(0, Math.min(H - 1.01, v)); } else return -26; }
    const i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * W + i; return ((h[o] * (1 - a) + h[o + 1] * a) * (1 - b) + (h[o + W] * (1 - a) + h[o + W + 1] * a) * b) * .02 - 32; }
  // the ground exactly as it is drawn (smoothed between the map's points), for wheels
  hS(x, z) { const f = this.fineAt(x, z, 1); if (f && f[0] === 1) return f[1]; const y = this.ground.hs(x, z); return f ? y + (fa[1] - y) * fa[0] : y; }
  // the same, or the bridge deck for whoever is up there (y: where you are now)
  gS(x, z, y = 1e3) { const d = this.bridge ? this.bridge.deck(x, z) : null, g = this.hS(x, z); return d !== null && y > d - 1.6 ? Math.max(d, g) : g; }
  seaAmp(x, z) { const s = this.sea; let u = (x - WORLD.ox) / WORLD.sx * s.w - .5, v = (z - WORLD.oz) / WORLD.sz * s.h - .5; u = Math.max(0, Math.min(s.w - 1.01, u)); v = Math.max(0, Math.min(s.h - 1.01, v)); const i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * s.w + i, d = s.d; return ((d[o] * (1 - a) + d[o + 1] * a) * (1 - b) + (d[o + s.w] * (1 - a) + d[o + s.w + 1] * a) * b) * U.uAmp.value; }
  waterY(x, z) { return this.waves.height(x, z, this.t, this.seaAmp(x, z)); }
  resize() {
    const c = this.r.domElement, w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight; let p = Math.min(devicePixelRatio || 1, this.q.px); if (w * h * p * p > this.q.max) p = Math.sqrt(this.q.max / (w * h)); p *= this.scale; const W = Math.max(64, Math.round(w * p)), H = Math.max(64, Math.round(h * p)); this.r.setPixelRatio(1); this.r.setSize(W, H, false); this.post.size(W, H); this.W = W; this.H = H; this.asp = w / h;
    this.refl?.dispose(); if (this.q.refl) { const s = this.q.refl; this.refl = new THREE.WebGLRenderTarget(Math.max(32, W * s | 0), Math.max(32, H * s | 0), { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true }); this.ocean.uni.tRefl.value = this.refl.texture; }
    this.ocean.uni.uRes.value.set(W, H); this.reflOk = false;
  }
  fov(kick = 0) { const a = this.asp, c = this.cam; let v = 60; const h = 2 * Math.atan(Math.tan(v * Math.PI / 360) * a) * 57.2958; if (h < 62) v = 2 * Math.atan(Math.tan(31 * Math.PI / 180) / a) * 57.2958; v = Math.min(v, 84) + kick; c.fov = v - (this.zoom || 0); c.aspect = a; c.updateProjectionMatrix(); this.projC.fov = v; this.projC.aspect = a; this.projC.updateProjectionMatrix(); this.cock.uni.uProjC.value.copy(this.projC.projectionMatrix); }
  render(dt, o) {
    const r = this.r, cam = this.cam, s = this.sky.cur; this.frame++; cam.updateMatrixWorld(); U.uCam.value.copy(cam.position); U.uTime.value = this.t; SEA.on = WORLD.id === 'paulen'; U.uSw.value.set(SEA.x, SEA.z, SEA.R, SEA.on ? SEA.h : 0); U.uWk.value.set(WAKE.x, WAKE.z, WAKE.fx, WAKE.fz); U.uWl.value.set(WAKE.on ? WAKE.A : 0, WAKE.L, WAKE.B, 0); r.info.reset();
    const d = cam.getWorldDirection(new THREE.Vector3()); this.ocean.update(Math.atan2(d.x, -d.z), Math.hypot(d.x, d.z)); this.terrain.update(cam.position); this.objects.cull(cam.position, 1); this.fine.tick(); this.objects.fleet.update(cam.position); if (this.stream?.group.visible) { this.stream.update(cam.position, d); this.roads.update(cam.position); } if (this.bua && this.paulen.group.visible) this.bua.lod(cam.position); if (this.paulen?.group.visible) for (const m of this.paulen.group.children) if (m.userData.far) { const c = m.userData.r; m.visible = Math.hypot(c.center.x - cam.position.x, c.center.z - cam.position.z) - c.radius < m.userData.far; }
    { const s = this.sky.cur; this.lights[WORLD.id === 'paulen' ? 'paulen' : 'main']?.update(this.t, cam.position, Math.max(U.uLamp.value, (s.storm || 0) * .6), U.uFog.value.x); }
    this.lamps?.update(dt, cam.position);
    this.ocean.uni.tTrail.value = this.trail.update(cam.position, dt); this.ocean.uni.uTrail.value.set(this.trail.c.x, this.trail.c.y, this.trail.size, 0);
    const ck = o.cockpit !== false; this.cock.root.visible = ck; if (ck) { this.cock.root.updateMatrixWorld(true); this.cock.shadow(r, cam); }
    if (this.refl && (!this.reflOk || this.frame % (this.q.reflEvery * (this.inland ? 3 : 1)) === 0)) {
      const R = this.camR; R.projectionMatrix.copy(cam.projectionMatrix); R.projectionMatrixInverse.copy(cam.projectionMatrixInverse); R.matrixWorldInverse.multiplyMatrices(cam.matrixWorldInverse, this.flip); R.matrixWorld.multiplyMatrices(this.flip, cam.matrixWorld);
      const hide = [this.sky.mesh, this.ocean.mesh, this.cock.root, this.spray.mesh, this.rain.mesh]; if (this.roads) hide.push(this.roads.group); if (this.paulen?.group.visible) { const R = this.q.level ? 420 : 170; this.stream.mirror(hide, cam.position, R); for (const m of this.paulen.group.children) { const c = m.userData.r; if (m.visible && c?.center && Math.hypot(c.center.x - cam.position.x, c.center.z - cam.position.z) - c.radius > R) hide.push(m); } } const was = hide.map(m => m.visible); hide.forEach(m => m.visible = false); U.uCam.value.y = -cam.position.y; const c = [this.terrain.shared.uClip, this.objects.shared.uClip, this.trees.material.uniforms.uClip]; if (this.trees2) c.push(this.trees2.material.uniforms.uClip, this.stream.uClip); c.forEach(u => u.value = -.35);
      r.setRenderTarget(this.refl); r.setClearColor(0, 0); r.clear(); r.render(this.scene, R); hide.forEach((m, i) => m.visible = was[i]); c.forEach(u => u.value = -99); U.uCam.value.y = cam.position.y; this.reflOk = true;
    }
    r.setRenderTarget(this.post.rt); r.setClearColor(0, 1); r.clear(); this.eye?.open(); r.render(this.scene, cam); this.eye?.shut();
    const f = this.post.final.uniforms, sun = U.uSunDir.value.clone().multiplyScalar(1000).add(cam.position).project(cam), front = d.dot(U.uSunDir.value) > 0; f.uSun.value.set(sun.x * .5 + .5, sun.y * .5 + .5); const inside = front ? Math.max(0, 1 - Math.max(0, Math.max(Math.abs(sun.x), Math.abs(sun.y)) - .9) * 2.4) : 0; const vis = o.sunVis ?? 1; f.uFlare.value.copy(U.uSunCol.value).multiplyScalar(s.disc * inside * vis * .16);
    f.uExp.value = s.exp * (o.exp ?? 1); U.uIx.value = 1 / f.uExp.value; f.uT.value = this.t % 100; f.uDrops.value = o.drops ?? 0; f.uSat.value = s.sat; f.uFade.value = o.fade ?? 1; f.uMB.value = o.mb ?? .55; this.post.render(cam, dt, o.target || null);
  }
}
