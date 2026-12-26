// The jet ski as the rider sees it: hull, bars, gloves, sleeves, watch, mirrors and display.
import * as THREE from 'three';
import { VPRE, COMMON, U } from './glsl.js';
const dec = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
export const EYE = new THREE.Vector3(0, .285, .655);
import { boatRig, paraRig, GLASS_FS } from './rigs.js';
import { carRig } from './car.js';
import { motoRig } from './moto.js';
const VS = VPRE + /* glsl */`
in vec3 position; in vec3 normal; in vec4 color; in vec4 mt; uniform mat4 modelViewMatrix,uProjC,uShM; uniform mat3 uRot; uniform vec3 uLo; uniform float uSc;
out vec3 vL,vN,vV,vO; out vec4 vC,vM; out vec3 vS;
void main(){vec3 p=position*uSc+uLo;vO=p;vec4 e=modelViewMatrix*vec4(p,1.);vV=-(transpose(mat3(viewMatrix))*e.xyz);vN=uRot*normal;vC=color;vM=mt;vS=(uShM*vec4(-vV,1.)).xyz;vL=normal;gl_Position=uProjC*e;}`;
const FS = COMMON + /* glsl */`
in vec3 vL,vN,vV,vO; in vec4 vC,vM; in vec3 vS; out vec4 o; uniform sampler2D tShadow,tFoam; uniform float uSpray,uOwn,uIn;
uniform float uShR; float shad(vec3 s){vec3 q=s*.5+.5;if(any(greaterThan(abs(q-.5),vec3(.495))))return 1.;float r=hash(gl_FragCoord.xy)*6.283,a=0.;for(int i=0;i<7;i++){float t=r+float(i)*2.4;vec2 d=vec2(cos(t),sin(t))*sqrt((float(i)+.5)/7.)*.0058*uShR;a+=step(q.z-.0055,texture(tShadow,q.xy+d).r);}return a/7.;}
void main(){
  vec3 n=normalize(vN),V=normalize(vV); if(uOwn>.5&&dot(n,V)<0.)n=-n; vec3 a=pow(max(vC.rgb,0.),vec3(2.2)); float r=sat(vM.r); int ty=int(vM.g*255./40.+.5);
  vec3 an=abs(vL); vec2 q=an.y>an.x&&an.y>an.z?vO.xz:an.x>an.z?vO.zy:vO.xy; float met=0.,clr=0.; vec3 nc=n;
  vec3 b=texture(tFoam,q*7.).rgb-.5,b2=texture(tFoam,q*23.).rgb-.5; vec3 bump=vec3(b.r+b2.g,b.b*.6+b2.r,b.g+b2.b);
  if(ty==1){clr=1.;}
  else if(ty==2){float w=sin(q.x*2600.)*sin(q.y*2600.);n=normalize(n+bump*.16);a*=1.+b2.g*.7+w*.05;}
  else if(ty==3){n=normalize(n+bump*.10);a*=1.+b.r*.3;}
  else if(ty==4){met=1.;n=normalize(n+bump*.03);r+=b.r*.12;}
  else if(ty==6){vec2 k=abs(fract(vO.xz/vec2(.115,2.7))-.5);a*=(.80+.55*b2.g+.3*b.r)*(1.-.55*step(.47,k.x)*step(.5,an.y));n=normalize(n+bump*.05);}
  // beads of water
  float wet=max(uWet,uSpray*.8); if(uIn<-.5)wet=uWet;else if(uIn>1.5)wet=ty==1&&(vO.z<-1.98||vO.z>1.8)?uWet:0.;else if(uIn>.5)wet=ty==1&&(vO.z<-.95||abs(vO.x)>.86)?uWet:0.;
  if(wet>.02&&(ty==1||ty==3||ty==5)&&vL.y>-.2){vec2 g=q*vec2(118.,118.);for(int i=0;i<2;i++){vec2 c=floor(g),f=fract(g)-.5;float h=hash(c+float(i)*31.),h2=hash(c+5.7+float(i));vec2 d=f-(vec2(h,h2)-.5)*.5;float R=.10+.30*h2*h2;float l=length(d);if(h<wet*.62&&l<R){vec3 t=vec3(d.x,0.,d.y)/R;n=normalize(n+t*1.1);r=.06;clr=1.;nc=n;a*=.8;}g=g*.47+13.1;}}
  float sh=shad(vS+0.); vec3 wp=uCam-vV; float vis=sunVis(wp.xz,1.)*sh*shs(wp+uLit*1.2,vec3(0.)); float ao=sat(vC.a);
  vec3 c=shade(a,n,V,clamp(r,.05,1.),met,ao,vis);
  if(clr>.5){float f=.04+.96*pow(1.-max(dot(nc,V),0.),5.);vec3 R=reflect(-V,nc);float up=smoothstep(-.12,.04,R.y);vec3 e=mix(uSH[0]*.045+teal0(),sky(normalize(vec3(R.x,max(R.y,.01),R.z)),1.6),up);vec3 H=normalize(V+uSunDir);float nh=max(dot(nc,H),0.);f*=.34;c=c*(1.-f)+e*f*mix(ao,1.,.2)+uSunCol*vis*ggx(nh,.0045)*.012*step(0.,dot(nc,uSunDir));}
  // light bounced up from the sea under chin, arms and bars
  c+=a*.3183*(uSH[0]*.24+uSunCol*.05*sunVis(wp.xz,1.))*sat(.35-n.y)*ao;
  c+=a*uSH[0]*.10*sat(uIn)*step(-.95,vO.z);
  if(uUw.x>.5&&uHLd.w>.01)c+=a*.3183*beam0(wp,n)*.40; // the torch on what you hold under water
  c*=1.-.88*uTy.w;
  o=vec4(clamp(c,0.,60.),0.);
}`.replace('void main(){', 'vec3 teal0(){return vec3(.004,.03,.028)*uSH[0];}\nvoid main(){');
const GL = COMMON + /* glsl */`
in vec3 vV,vN; in vec2 vU; out vec4 o; uniform sampler2D tMap; uniform float uKind,uSpray; uniform vec2 uClock;
void main(){vec3 n=normalize(vN),V=normalize(vV);
 if(uKind<.5){vec3 c=texture(tMap,vU).rgb;c=pow(c,vec3(2.2))*(.55+uSH[0].g*.62)*1.25;float f=.03+.97*pow(1.-max(dot(n,V),0.),5.);vec3 R=reflect(-V,n);o=vec4(c+sky(normalize(vec3(R.x,abs(R.y)+.01,R.z)),4.)*f*.55,0.);}
 else if(uKind<1.5){vec2 q=vU*2.-1.;vec2 g=vU*vec2(13.,7.);vec2 c0=floor(g),f=fract(g)-.5;float h=hash(c0);vec2 d=f-(vec2(h,hash(c0+3.))-.5)*.6;float w=smoothstep(.22,.12,length(d))*step(h,max(uWet,uSpray)*.6);n=normalize(n+vec3(q*.20+d*w*2.4,0.));vec3 R=reflect(-V,n);vec3 c=R.y>0.?sky(normalize(vec3(R.x,R.y+.005,R.z)),1.2):mix(fogc(R),vec3(.010,.045,.048)*uSH[0]*1.6,sat(-R.y*9.));o=vec4(c*.80,0.);if(dot(q,q)>1.)discard;}
 else if(uKind>2.5){vec3 R=reflect(-V,n);vec3 c=R.y>0.?sky(normalize(vec3(R.x,R.y+.005,R.z)),2.):mix(fogc(R)*.6,vec3(.050,.056,.046)*uSH[0]*1.3,sat(-R.y*7.));float az=atan(R.x,R.z),tl=.045+.022*sin(az*9.)+.016*sin(az*23.+2.)+.010*sin(az*61.);c=mix(vec3(.020,.028,.013)*uSH[0]*2.2+fogc(R)*.12,c,max(smoothstep(tl-.008,tl+.008,R.y),smoothstep(-.03,-.05,R.y)));vec2 e=abs(vU-.5);o=vec4(c*.72*smoothstep(.5,.47,max(e.x,e.y)),0.);}
 else {vec2 q=vU*2.-1.;float r=length(q);if(r>1.)discard;float an=atan(q.x,q.y);float tk=smoothstep(.30,.22,abs(fract(an/6.2831853*12.+.5)-.5)*12.*r*.5)*step(.76,r)*step(r,.92);float H=uClock.x,M=uClock.y;vec2 hd=vec2(sin(H),cos(H)),md=vec2(sin(M),cos(M)),sd=vec2(sin(floor(uTime)*.1047),cos(floor(uTime)*.1047));
  float hn=step(0.,dot(q,hd))*step(dot(q,hd),.5)*smoothstep(.07,.04,abs(q.x*hd.y-q.y*hd.x)),mn=step(0.,dot(q,md))*step(dot(q,md),.74)*smoothstep(.055,.03,abs(q.x*md.y-q.y*md.x)),sn=step(-.15,dot(q,sd))*step(dot(q,sd),.8)*smoothstep(.025,.01,abs(q.x*sd.y-q.y*sd.x));
  vec3 a=mix(vec3(.010,.013,.020),vec3(.75),max(tk,max(hn,mn)));a=mix(a,vec3(.8,.18,.02),sn);float f=.04+.96*pow(1.-max(dot(n,V),0.),5.);vec3 R=reflect(-V,n);vec3 c=a*.3183*(irr(n)+uSunCol*max(dot(n,uLit),0.)*.8)+sky(normalize(vec3(R.x,abs(R.y)+.01,R.z)),1.5)*f;o=vec4(c,0.);}
}`;
// a flat pane with rounded corners
const plate = (w, h, r) => { const P = [[0, 0]], I = [], n = 6; for (let c = 0; c < 4; c++) for (let i = 0; i <= n; i++) { const a = (c + i / n) * Math.PI / 2, sx = c === 0 || c === 3 ? 1 : -1, sy = c < 2 ? 1 : -1; P.push([sx * (w / 2 - r) + Math.cos(a) * r, sy * (h / 2 - r) + Math.sin(a) * r]); } const m = P.length - 1; for (let i = 1; i <= m; i++) I.push(0, i, i % m + 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap(p => [p[0], p[1], 0]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.flatMap(() => [0, 0, 1]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(P.flatMap(p => [p[0] / w + .5, p[1] / h + .5]), 2)); g.setIndex(I); return g; };
export class Cockpit {
  constructor(data, q, tFoam) {
    this.root = new THREE.Group(); const jet = this.jet = new THREE.Group(); this.root.add(jet); this.bars = new THREE.Group(); jet.add(this.bars); const parts = {}; this.data = data; this.steer = 0;
    this.sh = { cam: new THREE.OrthographicCamera(-.8, .8, .8, -.8, 0, 4), rt: new THREE.WebGLRenderTarget(q.shadow, q.shadow, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), scene: new THREE.Scene() };
    this.uni = { uProjC: { value: new THREE.Matrix4() }, uShM: { value: new THREE.Matrix4() }, tShadow: { value: this.sh.rt.texture }, tFoam: { value: tFoam }, uSpray: { value: 0 }, uShR: { value: 1 }, uIn: { value: 0 }, uClock: { value: new THREE.Vector2(5, 1) } };
    const geo = p => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Uint16Array(dec(p.p)), 3, true)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(dec(p.nr)), 4, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(dec(p.c)), 4, true)); g.setAttribute('mt', new THREE.BufferAttribute(new Uint8Array(dec(p.m)), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(dec(p.i)), 1)); return g; };
    this.meshes = [];
    const add = this.add = (name, parent, flip) => { const own = typeof name !== 'string', p = own ? { lo: [0, 0, 0], s: 1 } : data.parts[name], g = own ? name : parts[name] ||= geo(p), u = { ...U, ...this.uni, uRot: { value: new THREE.Matrix3() }, uLo: { value: new THREE.Vector3(...p.lo) }, uSc: { value: p.s }, uOwn: { value: own ? 1 : 0 } };
      const m = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: u, side: own ? THREE.DoubleSide : flip ? THREE.BackSide : THREE.FrontSide })); m.frustumCulled = false; m.renderOrder = 0;
      this.hook(m, u); parent.add(m); this.meshes.push(m);
      const d = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { uLo: u.uLo, uSc: u.uSc }, vertexShader: `precision highp float;in vec3 position;uniform mat4 modelViewMatrix,projectionMatrix;uniform vec3 uLo;uniform float uSc;out float z;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position*uSc+uLo,1.);z=gl_Position.z*.5+.5;}`, fragmentShader: `precision highp float;in float z;out vec4 o;void main(){o=vec4(z);}` })); d.frustumCulled = false; d.matrixAutoUpdate = false; m.userData.sh = d; this.sh.scene.add(d); return m; };
    add('body', jet); add('pod', jet); add('bar', this.bars);
    this.WR = new THREE.Vector3(...data.WR); this.EL = new THREE.Vector3(...data.EL); this.hR = this.arm(jet, 1, 'grep'); this.hL = this.arm(jet, -1, 'grep'); this.aL = this.hL.a;
    // display
    const cv = this.cv = document.createElement('canvas'); cv.width = 512; cv.height = 296; this.cx = cv.getContext('2d'); this.tex = new THREE.CanvasTexture(cv); this.tex.anisotropy = 4;
    const glass = (w, h, kind, map) => { const g = kind === 2 ? new THREE.PlaneGeometry(w, h) : plate(w, h, Math.min(w, h) * (kind === 0 ? .07 : .30)), u = { ...U, ...this.uni, uRot: { value: new THREE.Matrix3() }, tMap: { value: map || null }, uKind: { value: kind } }; const m = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: u, vertexShader: VPRE + `in vec3 position,normal;in vec2 uv;uniform mat4 modelViewMatrix,uProjC;uniform mat3 uRot;out vec3 vV,vN;out vec2 vU;void main(){vec4 e=modelViewMatrix*vec4(position,1.);vV=-(transpose(mat3(viewMatrix))*e.xyz);vN=uRot*normal;vU=uv;gl_Position=uProjC*e;}`, fragmentShader: GL })); m.frustumCulled = false; this.hook(m, u); this.meshes.push(m); return m; };
    const s = glass(.158, .088, 0, this.tex); s.position.set(0, .0648, -.1470); s.rotation.x = -Math.PI / 2 + .95; jet.add(s); this.screen = s;
    for (const k of [-1, 1]) { const m = glass(.112, .058, 1); m.position.set(.238 * k, .045, -.2203); m.rotation.y = -.16 * k; jet.add(m); }
    const [c, up, ax, sx] = data.watch.map(a => new THREE.Vector3(...a)), w = glass(.034, .034, 2); w.position.copy(c).addScaledVector(up, .0016); w.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(sx.clone().multiplyScalar(-1), new THREE.Vector3().crossVectors(up, sx.clone().multiplyScalar(-1)), up)); this.aL.add(w);
    this.axis = new THREE.Vector3(0, Math.cos(.42), Math.sin(.42)); this.drawT = -1; this.lcd(0, 0, ''); this.glass = glass; this.kind = 'jet'; this.rigs = { jet: { g: jet, eye: EYE, y: .88, sh: .8 } }; this.gl = (g, a, fs = GLASS_FS, ex = {}, own = false) => { const u = { ...U, ...this.uni, uRot: { value: new THREE.Matrix3() }, uA: { value: a }, ...ex }; const m = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: u, vertexShader: VPRE + `in vec3 position,normal;${own ? 'in vec2 gu;' : ''}uniform mat4 modelViewMatrix,uProjC;uniform mat3 uRot;out vec3 vV,vN;out vec2 vU;void main(){vec4 e=modelViewMatrix*vec4(position,1.);vV=-(transpose(mat3(viewMatrix))*e.xyz);vN=uRot*normal;vU=${own ? 'gu' : 'position.xy'};gl_Position=uProjC*e;}`, fragmentShader: COMMON + fs })); m.frustumCulled = false; this.hook(m, u); this.meshes.push(m); m.renderOrder = 30; return m; };
  }
  // boat and paraglider are built the first time they are chosen
  use(kind, make) { if (!this.rigs[kind]) { const r = this.rigs[kind] = make ? make(this) : kind === 'bat' ? boatRig(this) : kind === 'bil' ? carRig(this) : kind === 'mc' ? motoRig(this) : paraRig(this); this.root.add(r.g); } this.kind = kind; for (const k in this.rigs) this.rigs[k].g.visible = k === kind; const s = this.rigs[kind].sh, c = this.sh.cam; c.left = c.bottom = -s; c.right = c.top = s; c.updateProjectionMatrix(); this.uni.uShR.value = .8 / s; this.uni.uIn.value = kind === 'bil' ? 1 : this.rigs[kind].inn ? 2 : this.rigs[kind].ute ? -1 : 0; return this.rigs[kind]; }
  hands(on) { for (const o of this.rigs[this.kind].g.userData.arms || []) o.visible = on; }
  // a gloved hand with its sleeve: the hand sits in a frame that its rig moves, the elbow stays with the body. which: 'hand' has a finger
  // on the lever, 'grep' is a closed fist, 'stotte' and 'avtrekk' hold a gun
  arm(parent, side, which = 'hand', sleeve = null) {
    const D = this.data, h = new THREE.Group(), mir = new THREE.Group(), a = new THREE.Group(), am = new THREE.Group(); if (side < 0) { mir.scale.x = -1; am.scale.x = -1; } h.userData.side = side; parent.add(h, am); (parent.userData.arms ||= []).push(h, am); h.add(mir); am.add(a); const own = which !== 'hand' && D.parts[which], gun = own && which !== 'grep', hm = this.add(own ? which : 'hand', mir), B = D.R; const qB = new THREE.Quaternion(); if (B) qB.setFromRotationMatrix(new THREE.Matrix4().set(...B[0], 0, ...B[1], 0, ...B[2], 0, 0, 0, 0, 1)); if (gun) qB.invert(); else if (own) hm.quaternion.copy(qB); else hm.position.set(-D.GC[0], -D.GC[1], -D.GC[2]); this.add(sleeve || (side > 0 ? 'armR' : 'armL'), a);
    const V = () => new THREE.Vector3(), w0 = gun ? new THREE.Vector3(...D.W) : this.WR.clone().sub(new THREE.Vector3(...D.GC)), t = V(), u = V(), v = V(), f = V(), z = V(), y = V(), x = V(), q = new THREE.Quaternion(), s = new THREE.Quaternion(), ax = [0, 1, 2].map(i => B && !gun ? new THREE.Vector3(side * B[0][i], B[1][i], B[2][i]) : new THREE.Vector3(...[0, 1, 2].map(j => +(i === j)))), r0 = V(), e = V(); w0.x *= side; let first = true;
    // The wrist only takes a small bend. The rest is taken up where you hold: the fist turns a little round the grip (slip) and across it
    const mild = (elbow, o) => {
      const [La, Ya, Lb, Yb] = o || (own ? [.16, .52, .34, .70] : [.14, .40, .30, .30]); for (const k of [0, 1]) { f.copy(w0).applyQuaternion(h.quaternion).add(h.position); f.subVectors(elbow, f).normalize(); x.copy(ax[0]).applyQuaternion(h.quaternion); y.copy(ax[1]).applyQuaternion(h.quaternion); z.copy(ax[2]).applyQuaternion(h.quaternion); const p = k ? y : x, b = k ? Math.atan2(f.dot(y), Math.hypot(f.dot(x), f.dot(z))) : Math.atan2(f.dot(x), f.dot(z)), L = k ? Lb : La, Y = k ? Yb : Ya, over = Math.sign(b) * Math.max(0, Math.abs(b) - L), d = Y * Math.tanh(over / Y); if (Math.abs(d) < 1e-4) continue; u.copy(z).multiplyScalar(Math.cos(d)).addScaledVector(p, Math.sin(d)); q.setFromUnitVectors(z, u); h.quaternion.premultiply(q); } };
    return { h, a, place: (elbow, o) => { if (first) { r0.copy(h.position); first = false; } e.subVectors(h.position, r0).multiplyScalar(.45).add(elbow); if (o !== 0) mild(e, o); t.copy(w0).applyQuaternion(h.quaternion).add(h.position); t.x *= side; v.copy(e); v.x *= side; u.subVectors(this.EL, this.WR).normalize(); v.sub(t).normalize(); s.copy(h.quaternion); if (side < 0) { s.y *= -1; s.z *= -1; } if (gun) s.multiply(qB); u.applyQuaternion(s); q.setFromUnitVectors(u, v).multiply(s); a.quaternion.copy(q); a.position.copy(this.WR).applyQuaternion(q).multiplyScalar(-1).add(t); } }; }
  hook(m, u) { m.onBeforeRender = r => { r.getContext().depthRange(0, .02); const e = m.matrixWorld.elements; u.uRot.value.setFromMatrix4(m.matrixWorld); const a = u.uRot.value.elements; for (let i = 0; i < 3; i++) { const l = Math.hypot(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]) || 1; a[i * 3] /= l; a[i * 3 + 1] /= l; a[i * 3 + 2] /= l; } m.material.uniformsNeedUpdate = true; }; m.onAfterRender = r => r.getContext().depthRange(0, 1); }
  lcd(speed, rpm, text) {
    const x = this.cx, W = 512, H = 296; x.fillStyle = '#04070a'; x.fillRect(0, 0, W, H); x.fillStyle = '#0b1116'; x.fillRect(8, 8, W - 16, H - 16);
    const n = 40, on = Math.round(rpm * n); for (let i = 0; i < n; i++) { x.fillStyle = i < on ? (i > 33 ? '#ff4a1c' : '#ff9a2e') : '#1a2126'; const h = 14 + i * .35; x.fillRect(38 + i * 11, 50 - h, 8, h); }
    const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' }, s = String(Math.round(speed)), w = 74, h = 142, gap = 26, tw = s.length * w + (s.length - 1) * gap; let ox = (W - tw) / 2 - 8; const oy = 78;
    const bar = (a, b, c, d) => { const L = Math.hypot(c - a, d - b), ux = (c - a) / L, uy = (d - b) / L, t = 8; x.beginPath(); x.moveTo(a, b); x.lineTo(a + ux * t - uy * t, b + uy * t + ux * t); x.lineTo(c - ux * t - uy * t, d - uy * t + ux * t); x.lineTo(c, d); x.lineTo(c - ux * t + uy * t, d - uy * t - ux * t); x.lineTo(a + ux * t + uy * t, b + uy * t - ux * t); x.fill(); };
    for (const ch of s) { const sk = y => (oy + h - y) * .10, m = 3, P = { a: [m, 0, w - m, 0], b: [w, m, w, h / 2 - m], c: [w, h / 2 + m, w, h - m], d: [m, h, w - m, h], e: [0, h / 2 + m, 0, h - m], f: [0, m, 0, h / 2 - m], g: [m, h / 2, w - m, h / 2] };
      for (const k in P) { const [a, b, c, d] = P[k]; x.fillStyle = SEG[ch].includes(k) ? '#f2f7fa' : '#10181d'; bar(ox + a + sk(oy + b), oy + b, ox + c + sk(oy + d), oy + d); } ox += w + gap; }
    x.fillStyle = '#9fb2bc'; x.font = '600 26px system-ui,sans-serif'; x.textAlign = 'right'; x.fillText('km/t', W - 30, 218); x.textAlign = 'center'; x.fillStyle = '#ffb060'; x.font = '600 25px system-ui,sans-serif'; x.fillText(text, W / 2, 268); this.tex.needsUpdate = true;
  }
  pose(steer, thumb) {
    this.steer = steer; this.bars.quaternion.setFromAxisAngle(this.axis, -steer);
    for (const [H, s] of [[this.hR, 1], [this.hL, -1]]) { const G = this.data.GC, E = this.EL; H.h.position.set(G[0] * s, G[1], G[2]).applyQuaternion(this.bars.quaternion); H.h.quaternion.copy(this.bars.quaternion); H.place((this.vE ||= new THREE.Vector3()).set(E.x * s, E.y, E.z)); }
  }
  shadow(r, cam) {
    const c = this.sh.cam, o = (this.rigs[this.kind].at || new THREE.Vector3()).clone().applyMatrix4(this.root.matrixWorld).sub(cam.position), d = U.uLit.value; // everything relative to the eye
    c.position.copy(o).addScaledVector(d, 2); c.up.set(0, 1, 0); c.lookAt(o); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert(); this.uni.uShM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    const inv = new THREE.Matrix4().makeTranslation(-cam.position.x, -cam.position.y, -cam.position.z); this.meshes.forEach(m => { const s = m.userData.sh; if (s) { let p = m, on = true; while (p) { on &&= p.visible; p = p.parent; } s.visible = on; if (!on) return; s.matrix.multiplyMatrices(inv, m.matrixWorld); s.matrixWorldNeedsUpdate = true; } });
    r.setRenderTarget(this.sh.rt); r.setClearColor(0xffffff, 1); r.clear(); r.render(this.sh.scene, c); r.setRenderTarget(null);
  }
}
