// A slow start for old tablets: the graphics programs are made one at a time, with a word on the screen in between.
// All of them at once kept an old iPad standing still at the end of the bar, without a word. Only for the lightest grade.
const pust = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 20)));
export async function varm(e, si, store) {
  const r = e.r, gl = r.getContext(), cam = e.cam, sc = e.scene, navn = new Map([[e.sky.mesh, 'himmel'], [e.ocean.mesh, 'hav'], [e.terrain.group, 'terreng'], [e.objects.group, 'hus og båter'], [e.trees, 'trær'], [e.cock.root, 'cockpit'], [e.spray.mesh, 'sjøsprut'], [e.rain.mesh, 'regn'], [e.spor.mesh, 'spor'], [e.skog.g, 'skog'], [e.grass.mesh, 'gress'], [e.dark.mesh, 'under vann']]);
  const L = [], sett = new Set(); for (const top of sc.children) if (navn.has(top) && (top !== e.grass.mesh || e.grass.on)) top.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) if (!sett.has(m)) { sett.add(m); L.push([navn.get(top), o]); } });
  const alt = [...L.map(([n, o]) => [n, () => ett(o)]), ['spor i sjøen', () => e.trail.update(cam.position, .016)], ['skygge i cockpiten', () => e.cock.shadow(r, cam)], ['lys og farger', () => e.post.render(cam, .016)]], N = alt.length + 1, tid = []; cam.updateMatrixWorld(); sc.updateMatrixWorld(true);
  // one mesh alone, in the same kind of picture as in the game. The question at the end makes the browser finish before we go on
  function ett(o) { const v = [], f = o.frustumCulled; for (let p = o; p; p = p.parent) { v.push([p, p.visible]); p.visible = true; } o.layers.enable(30); o.frustumCulled = false; cam.layers.set(30); try { r.setRenderTarget(e.post.rt); r.render(sc, cam); } finally { cam.layers.set(0); o.layers.disable(30); o.frustumCulled = f; for (const [p, w] of v) p.visible = w; } }
  const steg = async (n, i, f) => { si(i / N, `Gjør klar grafikken, ${i + 1} av ${N}: ${n}`); store.set('steg', `${i + 1}/${N} ${n}`); await pust(); const t = performance.now(); try { f(); } catch (x) { console.error('Varm ' + n, x); } gl.getError(); tid.push([Math.round(performance.now() - t), n]); if (gl.isContextLost()) throw new Error(`WebGL ble borte ved ${n}`); };
  for (let i = 0; i < alt.length; i++) await steg(alt[i][0], i, alt[i][1]); r.setRenderTarget(null);
  return { siste: f => steg('hele bildet', N - 1, f), // what is left is the first whole picture
    ferdig() { store.set('steg', null); tid.sort((a, b) => b[0] - a[0]); store.set('starttid', `${Math.round(tid.reduce((s, v) => s + v[0], 0) / 1000)} s, tyngst ${tid[0][1]} ${(tid[0][0] / 1000).toFixed(1)} s`); } };
}
