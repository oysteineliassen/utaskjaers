// Northern lights on clear winter nights. They are drawn into the night sky's own picture, a quarter at a time, so the sea,
// wet roads and windows mirror them without knowing. Nothing is made, and nothing is spent, before the first clear night of winter.
import * as THREE from 'three';
import { U } from './glsl.js';
const FS = /* glsl */`precision highp float;in vec2 u;out vec4 o;uniform sampler2D n;uniform float t,k,ut;
float h1(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);} float n1(float x){float i=floor(x),f=x-i;f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
// how much light there is above one spot on the ground, x along the curtain and y across it. Units of a hundred kilometres
vec2 slor(vec2 p,float j){float q=p.x*.42+j*7.3;p.y+=1.15*sin(q+t*.021)+.52*sin(p.x*1.05-t*.034+j*2.)+.30*sin(p.x*2.3+t*.052+j)+.16*sin(p.x*4.6-t*.09);float d=p.y;return vec2(exp(-abs(d)*(d>0.?5.5:9.)),p.x);}
void main(){float az=u.x*6.2831853,q=1.4*u.y+.3,el=(q*q-.09)/2.8*1.5707963,ce=cos(el);vec3 d=vec3(sin(az)*ce,sin(el),-cos(az)*ce);vec3 c=pow(texture(n,u).rgb,vec3(2.4))*5.,a=vec3(0.);
 if(d.y>.012){vec2 e=d.xz/(d.y+.075);float jt=.65*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  for(int i=0;i<N;i++){float s=(float(i)+jt)/float(N),h=1.+1.55*s*s+.25*s;vec2 p=e*h;float far=1./(1.+dot(p,p)*.012);
   for(int j=0;j<3;j++){float J=float(j);vec2 w=slor(vec2(p.x,p.y+(j==0?2.7:j==1?.7:-1.9)),J);if(w.x<.02)continue;
    float R=n1(w.y*7.+J*31.-t*.11)*.55+n1(w.y*19.-t*.23+J*9.)*.45,L=.35+.65*n1(w.y*.55+t*.03+J*17.),top=mix(.10,.95,R*R)*(.55+.75*ut),f=exp(-max(h-1.,0.)/top)*smoothstep(1.,1.035,h);
    float m=w.x*f*L*(.25+1.1*R*R)*(j==0?1.:ut*(j==1?.9:.65))*far;
    vec3 g=mix(vec3(.08,1.,.36),vec3(.42,.16,.78),smoothstep(1.18,2.1,h));g=mix(vec3(.85,.22,.42)*ut+vec3(.08,.9,.36)*(1.-ut),g,smoothstep(1.0,1.075,h));a+=g*m;}}
  a*=k*1.15/float(N)*smoothstep(.012,.16,d.y);a+=vec3(.0010,.0105,.0045)*k*(.4+ut)*smoothstep(.0,.25,d.y)*(.6+.4*max(-d.z,0.));}
 o=vec4(pow(max(c+a,0.)/5.,vec3(1./2.4)),1.);}`;
export class Nordlys {
  constructor(G) { this.G = G; this.v = 0; this.T = 0; this.i = 0; }
  lag() { const e = this.G.e(), W = e.q.level ? 1024 : e.qname === 'enkel' ? 384 : 768; this.rt = new THREE.WebGLRenderTarget(W, W / 2, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping, generateMipmaps: true }); this.rt.texture.colorSpace = THREE.NoColorSpace;
    this.uni = { n: { value: null }, t: { value: 0 }, k: { value: 0 }, ut: { value: 0 } }; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.m = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: this.uni, vertexShader: 'in vec3 position;out vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: FS.replace(/\bN\b/g, e.q.level ? '32' : '26') })); this.m.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.m); this.cam = new THREE.Camera(); this.fersk = 0; }
  slipp() { if (!this.rt) return; this.rt.dispose(); this.m.material.dispose(); this.m.geometry.dispose(); this.rt = null; }
  // right after the sky has been set: is this a night for it, and how strong is it now
  tick(dt, vinter) { const c = this.G.e().sky.cur, natt = U.uNight.value, vil = vinter && natt > .3 && c.rain + (c.sno || 0) < .08 && c.storm < .12 && this.G.on() ? 1 : 0; this.v += Math.max(-dt / 5, Math.min(dt / 7, vil - this.v)); if (this.v <= 0) { this.v = 0; this.T = 0; if (!vil && this.rt && (this.bort = (this.bort || 0) + dt) > 20) this.slipp(); return; } this.bort = 0; this.T += dt;
    const T = this.T, s = .5 + .5 * Math.sin(T * .052 + 1.1), r = .5 + .5 * Math.sin(T * .017 + .9); this.ut = Math.min(1, .18 + .95 * s * s * (.45 + .55 * r)); this.k = this.v * (.62 + .75 * this.ut); // quiet arcs, then an outbreak every couple of minutes
    const g = this.k * natt, sh = U.uSH.value; sh[0].x += .0015 * g; sh[0].y += .0125 * g; sh[0].z += .0055 * g; sh[1].y += .004 * g; if (!this.sagt && this.v > .6 && T > 9) { this.sagt = 1; const n = this.G.store.get('nordlys', 0) + 1; this.G.store.set('nordlys', n); if (n < 4) this.G.toast('Nordlys! Se opp.', 'good', 3200); } }
  // before the picture is drawn: one quarter more, and our picture in the place of the plain night
  tegn(r) { if (!this.v || U.uUw.value.x > .5) return; const e = this.G.e(), t = e.sky.tex.natt; if (!t || U.tSkyA.value !== t && U.tSkyB.value !== t) return; if (!this.rt) this.lag(); const n = this.rt, H = n.height / 4, X = this.uni, alt = !this.fersk; if (!this.i) { X.t.value = this.T; X.k.value = this.k; X.ut.value = this.ut; } X.n.value = t; n.scissorTest = true; const fr = alt ? 0 : this.i, til = alt ? 4 : this.i + 1; for (let i = fr; i < til; i++) { n.scissor.set(0, i * H, n.width, H); n.texture.generateMipmaps = i === 3 || alt && !i; r.setRenderTarget(n); r.render(this.sc, this.cam); } n.texture.generateMipmaps = true; r.setRenderTarget(null); this.i = alt ? 0 : (this.i + 1) % 4; this.fersk = 1;
    if (U.tSkyA.value === t) U.tSkyA.value = n.texture; if (U.tSkyB.value === t) U.tSkyB.value = n.texture; }
}
