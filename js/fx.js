// Spray, rain and the foam trail behind hulls.
import * as THREE from 'three';
import { VPRE, COMMON, U } from './glsl.js';
const BL = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
export class Spray {
  constructor(n, tex) {
    this.n = n; this.p = Array.from({ length: n }, () => ({ l: 0 })); this.i = 0; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); this.B = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', this.A); g.setAttribute('iB', this.B); g.instanceCount = 0; this.g = g;
    this.mesh = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, ...BL, uniforms: { ...U, tSp: { value: tex } }, vertexShader: VPRE + /* glsl */`
in vec3 position; in vec4 iA,iB; out vec2 vU; out vec3 vW; out float vA,vK,vD; uniform sampler2D tSp;
void main(){vec3 rel=iA.xyz-uCam;vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);float c=cos(iB.x),s=sin(iB.x);vec2 q=mat2(c,s,-s,c)*position.xy;vec3 p=rel+(r*q.x+u*q.y)*iA.w;vW=iA.xyz;vD=step(9.5,iB.z);float t=iB.z-10.*vD;vU=(vec2(mod(t,4.),floor(t/4.))+position.xy*.49+.5)/vec2(4.,2.);vU.y=1.-vU.y;vK=step(3.5,t);float d=length(rel);vA=iB.y*smoothstep(.45,1.3,d);gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(p,1.);}`, fragmentShader: COMMON + /* glsl */`
in vec2 vU; in vec3 vW; in float vA,vK,vD; out vec4 o; uniform sampler2D tSp;
void main(){vec3 t=texture(tSp,vU).rgb;float m=t.r*mix(.62,.46,vK),d=smoothstep(.12,.70,t.g);float a=sat((m+d*mix(.35,.95,vK))*vA);if(a<.003)discard;vec3 V=normalize(uCam-vW);float ph=pow(max(dot(-V,uSunDir),0.),6.);float vis=sunVis(vW.xz,2.);
 vec3 c=uSH[0]*(.30+.15*uStorm)*(.75+.4*t.b)+uSunCol*vis*(.070+.24*ph+d*.04);c=mix(c,vec3(dot(c,vec3(.3,.55,.15))),.48);c=mix(c,vec3(.20,.150,.100)*(uSH[0]*.62+uSunCol*vis*.16)*(.6+.8*t.b),vD);c+=vec3(.02,.42,.60)*uNight*uMor*(.10+.55*t.g*t.g)*(1.-vD);c=haze(c,-V,length(uCam-vW));o=vec4(c*a,a);}` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 30;
  }
  emit(x, y, z, vx, vy, vz, size, grow, life, a, kind, dirt = 0) { const p = this.p[this.i = (this.i + 1) % this.n]; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.s = size; p.g = grow; p.l = p.L = life; p.a = a; p.r = Math.random() * 6.28; p.w = (Math.random() - .5) * 1.6; p.t = (kind ? 4 : 0) + (Math.random() * 4 | 0) + (dirt ? 10 : 0); p.k = kind; }
  update(dt, cam, sea, wind) {
    let c = 0; const L = this._l || (this._l = []); L.length = 0;
    for (const p of this.p) { if (p.l <= 0) continue; p.l -= dt; if (p.l <= 0) continue; const dr = Math.exp(-dt * (p.k ? .9 : 1.7)); p.vx = wind[0] + (p.vx - wind[0]) * dr; p.vz = wind[1] + (p.vz - wind[1]) * dr; p.vy = p.vy * dr - (p.k ? 8.8 : 4.2) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.s += p.g * dt; p.r += p.w * dt; if (p.y < sea - .7) { p.l = Math.min(p.l, .12); p.y = sea - .7; p.vy = 0; } p.d = (p.x - cam.x) ** 2 + (p.z - cam.z) ** 2; L.push(p); }
    L.sort((a, b) => b.d - a.d); for (const p of L) { const t = p.l / p.L, o = c * 4; this.A.array[o] = p.x; this.A.array[o + 1] = p.y; this.A.array[o + 2] = p.z; this.A.array[o + 3] = p.s; this.B.array[o] = p.r; this.B.array[o + 1] = p.a * Math.min(1, (1 - t) * 9) * Math.min(1, t * 1.7); this.B.array[o + 2] = p.t; c++; }
    this.g.instanceCount = c; this.A.clearUpdateRanges(); this.A.addUpdateRange(0, c * 4); this.A.needsUpdate = true; this.B.clearUpdateRanges(); this.B.addUpdateRange(0, c * 4); this.B.needsUpdate = true; this.mesh.visible = c > 0;
  }
}
export class Rain {
  constructor(n) {
    const g = new THREE.InstancedBufferGeometry(), R = new Float32Array(n * 3).map(() => Math.random()); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iR', new THREE.InstancedBufferAttribute(R, 3)); g.instanceCount = n;
    this.uni = { uOff: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3() }, uRain: { value: 0 } };
    this.mesh = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, ...BL, uniforms: { ...U, ...this.uni }, vertexShader: VPRE + /* glsl */`
in vec3 position,iR; uniform vec3 uOff,uVel; out float vA,vX,vY; 
void main(){vec3 B=uSnow>.5?vec3(9.,5.5,9.):vec3(18.,11.,18.);vec3 p=mod(iR*B+uOff,B)-B*.5;vec3 e=uVel*.030;vec3 q=p+e*(position.y-.5);vec3 s=normalize(cross(e,p)+1e-5);float d=length(p);if(uSnow>.5){vec3 f=normalize(p),r=normalize(cross(f,vec3(.02,1.,.01))),u=cross(r,f);float z=.006+.007*iR.x+d*.0022;q=p+vec3(sin(uTime*1.3+iR.y*40.),0.,cos(uTime*1.1+iR.x*40.))*.10+r*position.x*z+u*(position.y*2.-1.)*z+e*.35*(position.y-.5);}else q+=s*position.x*(.0030+d*.0007);vY=position.y*2.-1.;vA=smoothstep(.7,2.,d)*(uSnow>.5?smoothstep(5.6,3.6,d):smoothstep(9.,5.,d));vX=position.x;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(q,1.);}`, fragmentShader: COMMON + `in float vA,vX,vY;out vec4 o;uniform float uRain;void main(){if(uSnow>.5){float s=vA*smoothstep(1.,.25,length(vec2(vX,vY)))*min(uRain*1.6,1.)*.85;o=vec4((uSH[0]*.95+uSunCol*.04)*s,s*.9);return;}float a=vA*(1.-vX*vX)*.30*uRain;o=vec4(uSH[0]*.62*a,a*.6);}` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 31;
  }
  update(dt, vel, amt) { const w = U.uSnow.value > .5, v = this.uni.uVel.value.set((w ? 1.5 : 3.6) - vel.x, (w ? -1.35 : -9.5) - vel.y * (w ? 1 : .5), (w ? -1.1 : -2.6) - vel.z), o = this.uni.uOff.value; o.addScaledVector(v, dt); o.x %= 18; o.y %= 11; o.z %= 18; this.uni.uRain.value = amt; this.mesh.visible = amt > .02; }
}
export class Trail {
  constructor(r) {
    this.r = r; const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; this.a = new THREE.WebGLRenderTarget(512, 512, o); this.b = new THREE.WebGLRenderTarget(512, 512, o); this.size = 180; this.c = new THREE.Vector2(); this.seg = [];
    this.uni = { t: { value: null }, uShift: { value: new THREE.Vector2() }, uC: { value: new THREE.Vector3() }, uDt: { value: 0 }, uA: { value: Array.from({ length: 10 }, () => new THREE.Vector4()) }, uB: { value: Array.from({ length: 10 }, () => new THREE.Vector4()) }, uN: { value: 0 } };
    this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const m = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: this.uni, vertexShader: `precision highp float;in vec3 position;out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`, fragmentShader: /* glsl */`precision highp float;in vec2 v;out vec4 o;uniform sampler2D t;uniform vec2 uShift;uniform vec3 uC;uniform float uDt;uniform vec4 uA[10],uB[10];uniform int uN;
void main(){vec2 u=v+uShift;vec2 e=vec2(1./512.,0.);vec4 c=texture(t,u);vec4 b=(texture(t,u+e.xy)+texture(t,u-e.xy)+texture(t,u+e.yx)+texture(t,u-e.yx))*.25;c=mix(c,b,min(uDt*2.6,.5));if(max(abs(u.x-.5),abs(u.y-.5))>.497)c=vec4(0);c.r*=exp(-uDt*.34);c.r=max(c.r-uDt*.035,0.);c.g*=exp(-uDt*.17);
 vec2 p=(v-.5)*uC.z+uC.xy;for(int i=0;i<10;i++){if(i>=uN)break;vec2 a=uA[i].xy,d=uA[i].zw-a;float h=clamp(dot(p-a,d)/max(dot(d,d),1e-4),0.,1.);float r=length(p-a-d*h);float k=smoothstep(uB[i].x,uB[i].x*.35,r);c.r=max(c.r,k*uB[i].y);c.g=max(c.g,k*uB[i].z);}o=c;}` })); m.frustumCulled = false; this.scene.add(m);
  }
  add(x0, z0, x1, z1, w, foam, air) { if (this.seg.length < 10) this.seg.push([x0, z0, x1, z1, w, foam, air]); }
  update(cam, dt) {
    const q = this.size / 512, nx = Math.round(cam.x / q) * q, nz = Math.round(cam.z / q) * q, u = this.uni; u.uShift.value.set((nx - this.c.x) / this.size, (nz - this.c.y) / this.size); this.c.set(nx, nz); u.uC.value.set(nx, nz, this.size); u.uDt.value = dt; u.uN.value = this.seg.length;
    this.seg.forEach((s, i) => { u.uA.value[i].set(s[0], s[1], s[2], s[3]); u.uB.value[i].set(s[4], s[5], s[6], 0); }); this.seg.length = 0; u.t.value = this.a.texture; this.r.setRenderTarget(this.b); this.r.render(this.scene, this.cam); this.r.setRenderTarget(null);[this.a, this.b] = [this.b, this.a]; return this.a.texture;
  }
}
