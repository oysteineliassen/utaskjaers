import * as THREE from 'three';
import { VPRE, COMMON, U, WORLD } from './glsl.js';
export const SH = {"storm":[[0.2207,0.2495,0.2939],[0.0975,0.1064,0.131],[0.0203,0.0216,0.0246],[-0.0243,-0.0251,-0.0295],[-0.0205,-0.0235,-0.029],[0.0206,0.023,0.0267],[0.0185,0.0162,0.0158],[0.0025,0.0025,0.002],[0.0311,0.0276,0.0281]],"brk":[[1.384,1.1696,0.8954],[0.4127,0.4027,0.3615],[0.1642,0.1003,0.0487],[-0.2688,-0.1462,-0.0423],[-0.0896,-0.0493,-0.0103],[0.072,0.0456,0.0229],[0.1032,0.0892,0.0738],[-0.2695,-0.1676,-0.0827],[0.6193,0.4048,0.2089]],"gold":[[1.3759,1.2037,1.128],[0.4295,0.4154,0.497],[0.0945,0.0494,0.0308],[-0.5047,-0.2577,-0.0688],[-0.3701,-0.2009,-0.059],[0.0089,0.0186,0.0401],[-0.0388,0.029,0.0466],[-0.1585,-0.1214,-0.0945],[0.657,0.4693,0.2532]],"set":[[1.0032,0.8374,0.8412],[0.2795,0.2819,0.3807],[0.1831,0.0654,0.0044],[-0.2282,-0.0774,-0.0131],[-0.1218,-0.0544,-0.0179],[0.1506,0.0684,0.0158],[0.1093,0.0925,0.0519],[-0.206,-0.0913,-0.0329],[0.458,0.2944,0.1564]]};
// weather runs along four painted-in-advance skies: storm, clearing, golden hour, last light
export const KEYS = [
  { n: 'storm', el: 11, sun: [.10, .10, .11], disc: 0, fog: 1 / 1500, fg: .78, wet: 1, rain: 1, storm: 1, amp: 1.22, exp: 2.15, lamp: 1, sat: .92 },
  { n: 'brk', el: 8, sun: [5.0, 3.15, 1.5], disc: .35, fog: 1 / 3600, fg: .85, wet: .75, rain: .12, storm: .45, amp: 1.05, exp: .74, lamp: .5, sat: 1.06 },
  { n: 'gold', el: 6, sun: [9.9, 5.25, 1.9], disc: 1, fog: 1 / 9500, fg: .92, wet: .30, rain: 0, storm: 0, amp: .88, exp: .70, lamp: .35, sat: 1.14 },
  { n: 'set', el: 2.6, sun: [7.6, 2.5, .42], disc: 1, fog: 1 / 8500, fg: .95, wet: .15, rain: 0, storm: 0, amp: .72, exp: .74, lamp: 1, sat: 1.12 },
  { n: 'natt', el: 21, sun: [.125, .158, .225], disc: 1, fog: 1 / 8500, fg: .95, wet: .06, rain: 0, storm: 0, amp: .56, exp: 2.7, lamp: .50, sat: 1.0 }, // moonlight
  { n: 'dag', el: 33, sun: [17.0, 14.9, 12.0], disc: 1, fog: 1 / 12000, fg: .92, wet: .02, rain: 0, storm: 0, amp: .74, exp: .36, lamp: 0, sat: 1.10 }, // the middle of a fine day: lies beside the golden hour, not after the night
];
SH.dag = [[1.735,2.338,3.204],[0.4615,0.7097,1.2302],[-0.0447,0.0038,0.0762],[-0.2076,-0.2284,-0.2642],[-0.1473,-0.1782,-0.2387],[0.0033,0.0355,0.0901],[0.5334,0.5386,0.4381],[-0.0984,-0.1252,-0.1617],[0.6812,0.8423,0.8806]];
SH.natt = [[.034, .050, .092], [.004, .006, .010], [-.003, -.006, -.008], [.001, .001, .001], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
export const SUN_AZ = 247 * Math.PI / 180;
const FS = COMMON + /* glsl */`
in vec3 vD; out vec4 o; uniform float uDisc,uStar;
float h31(vec3 p){p=fract(p*vec3(.1031,.1130,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 stars(vec3 d,float px){vec3 c=vec3(0.);float mw=exp(-pow(dot(d,normalize(vec3(.62,.44,-.65)))*3.4,2.)),nb=vn(d*5.)*.6+vn(d*13.)*.4;mw*=smoothstep(.22,.75,nb);
 for(int i=0;i<2;i++){float K=i==0?70.:150.;vec3 p=d*K,q=floor(p);float h=h31(q+float(i)*41.);float th=i==0?.985:.972-.05*mw;if(h>th){vec3 s=normalize(q+.5+(vec3(h31(q+7.),h31(q+13.),h31(q+29.))-.5)*.5);float a=length(d-s),r=max(px*.85,.0010);float b=pow((h-th)/(1.-th),i==0?3.:5.)*(i==0?1.7:.55)+.04;b*=.80+.20*sin(uTime*(2.+5.*h31(q+3.))+h*90.);c+=mix(vec3(1.,.82,.62),vec3(.72,.84,1.),h31(q+19.))*b*smoothstep(r,r*.25,a)*min(1.,.0016*.0016/(r*r)*2.2);}}
 return c*1.5+vec3(.62,.70,1.)*mw*.012*(.5+nb);}
vec3 moon(vec3 d,vec3 m,float a){float R=.0125;vec3 u=normalize(cross(vec3(0,1,0),m)),v=cross(m,u);vec2 q=vec2(dot(d,u),dot(d,v))/R;float l=length(q),f=smoothstep(1.,.93,l);float mr=vn(vec3(q*1.7+4.,2.))*.6+vn(vec3(q*4.1,7.))*.4;return vec3(1.,.96,.88)*(f*(.52+.62*smoothstep(.62,.30,mr))*sqrt(max(1.-l*l*.45,0.))*.95+exp(-a*46.)*.075+exp(-a*9.)*.016);}
uniform vec3 uS0,uS1;uniform vec2 uSk; // a shooting star: from, to, how far it has come and how bright it is
vec3 skudd(vec3 d){vec3 n=normalize(cross(uS0,uS1)),t=cross(n,uS0);float h=dot(d,n),L=acos(clamp(dot(uS0,uS1),-1.,1.)),s=atan(dot(d,t),dot(d,uS0))/L,q=uSk.x-s;if(abs(h)>.03||q<-.03||q>.62)return vec3(0.);float k=1.-sat(q/.60),w=mix(.0004,.0016,k*k)*(1.+6.*smoothstep(.0,-.02,q)),l=exp(-h*h/(w*w))*k*k*k*smoothstep(-.012,.0,q);return (mix(vec3(.45,.75,1.),vec3(1.,.95,.85),k)*l*2.6+vec3(.7,.85,1.)*exp(-(h*h+q*q*L*L)*70000.)*.9)*uSk.y;}
void main(){vec3 d=normalize(vD);if(uUw.x>.5){o=vec4(uwc(d),1.);return;}vec3 c=sky(vec3(d.x,max(d.y,.0),d.z),0.);float f=smoothstep(.10,-.01,d.y);c=mix(c,fogc(d),f*(1.-exp(-9000.*uFog.x))*.65);
 c=mix(c,fogc(d),sat((uFog.x-.004)*70.)*smoothstep(1.15,.10,d.y));
 float a=acos(clamp(dot(d,uSunDir),-1.,1.));if(uStar>.001){vec3 m=moon(d,uSunDir,a);float lum=dot(c,vec3(.33));c+=stars(d,length(fwidth(d)))*uStar*smoothstep(.01,.22,d.y)*smoothstep(.10,.02,lum)*step(.0135,a)+m*uStar;}vec3 s=uSunCol*uDisc*(1.-uStar);c+=s*(smoothstep(.0072,.0058,a)*46.+exp(-a*a*2600.)*1.5+exp(-a*30.)*.35);if(uSk.y>0.)c+=skudd(d);if(uSko.w>0.)c=mix(c,skoc(d),skodde(d,4e4));o=vec4(min(c,vec3(400.)),1.);}`;
export class Sky {
  constructor() {
    this.uni = { uDisc: { value: 0 }, uStar: { value: 0 }, uS0: { value: new THREE.Vector3(0, 1, 0) }, uS1: { value: new THREE.Vector3(1, 0, 0) }, uSk: { value: new THREE.Vector2() } };
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.BackSide, depthWrite: false, uniforms: { ...U, ...this.uni },
      vertexShader: VPRE + `in vec3 position; out vec3 vD; void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww*vec4(1.,1.,.99999,1.);}`, fragmentShader: FS }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 20; this.cur = { ...KEYS[0] }; this.az = SUN_AZ;
  }
  // (a packed sky shows its blocks, so skies stay whole.) only the skies in use lie in the graphics card's memory; one more is made ready while the weather turns
  load(r, make) { this.make = make; this.r = r; this.tex = {}; this.used = {}; }
  get(n) { this.used[n] = performance.now(); let t = this.tex[n]; if (!t) { t = this.tex[n] = this.make[n](); if (!t.free) { this.r.initTexture(t); const d = t; t.free = () => d.dispose(); } } return t; }
  drop(keep) { const now = performance.now(); for (const n in this.tex) if (!keep.includes(n) && now - this.used[n] > 6000) { this.tex[n].free(); delete this.tex[n]; } }
  // w: 0 storm .. 3 last light. d: from the golden hour (w = 2) up to the middle of the day
  set(w, d = 0) {
    w = Math.max(0, Math.min(4, w)); const i = d > 0 ? 2 : Math.min(3, Math.floor(w)); let f = d > 0 ? Math.min(1, d) : w - i; const a = KEYS[i], b = d > 0 ? KEYS[5] : KEYS[i + 1], m = f * f * (3 - 2 * f), L = (x, y) => x + (y - x) * m, c = this.cur;
    U.tSkyA.value = this.get(a.n); U.tSkyB.value = m > 0 ? this.get(b.n) : U.tSkyA.value; U.uSkyMix.value = m; if ((this.n = (this.n || 0) + 1) % 90 === 0) this.drop([a.n, b.n]);
    for (const k of ['disc', 'fg', 'wet', 'rain', 'storm', 'amp', 'lamp', 'sat']) c[k] = L(a[k], b[k]); c.el = L(a.el, b.el); c.fog = Math.exp(L(Math.log(a.fog), Math.log(b.fog)));
    const lum = k => { const s = SH[k.n][0], g = (s[0] + s[1] + s[2]) / 3; return g; }; const g = L(lum(a), lum(b)); // keep brightness steady while the skies cross over
    c.exp = Math.exp(L(Math.log(a.exp * lum(a)), Math.log(b.exp * lum(b)))) / g;
    U.uSunCol.value.set(...a.sun.map((x, k) => L(x, b.sun[k]))); let az = this.az; this.uni.uStar.value = 0; U.uNight.value = 0;
    if (i === 3) { // the sun goes under first, then the moon takes over from the other side
      const t = Math.abs(f * 2 - 1); U.uNight.value = Math.max(0, Math.min(1, (f - .35) / .5)); this.uni.uStar.value = Math.max(0, Math.min(1, (f - .5) / .4)); if (f < .5) { c.el = a.el - (a.el + 3) * f * 2; U.uSunCol.value.set(...a.sun.map(x => x * Math.pow(t, 1.5))); } else { c.el = 12 + (b.el - 12) * t; U.uSunCol.value.set(...b.sun.map(x => x * t)); if (WORLD.id === 'paulen') { az = 108 * Math.PI / 180; U.uEve.value = 0; } } }
    const e = c.el * Math.PI / 180;
    // each sky stands still with the sun where it was photographed; one fades into the other, only the light itself moves
    const r = this.az - SUN_AZ, rA = (this.aA ?? this.az) - SUN_AZ; U.uSkR.value.set(rA / 6.2831853, Math.cos(r), Math.sin(r)); U.uSkB.value = d > 0 ? (rA - (this.aB ?? this.az) + SUN_AZ) / 6.2831853 : 0; U.uSunDir.value.set(Math.sin(az) * Math.cos(e), Math.sin(e), -Math.cos(az) * Math.cos(e)); U.uSunTan.value = Math.tan(e); { // what the light falls on is lit from a little higher than where the sun is seen: gardens and roads are not all in the dark, and shadows stay three to four times the height
      const up = c.el <= 0 ? 0 : 9 * Math.min(1, c.el / 5) * Math.max(0, Math.min(1, (22 - c.el) / 9)), l = (c.el + up) * Math.PI / 180; U.uLit.value.set(Math.sin(az) * Math.cos(l), Math.sin(l), -Math.cos(az) * Math.cos(l)); U.uLitT.value = Math.tan(l) * (d > 0 ? 1 + .7 * Math.min(1, d) : 1); } // the shadows painted in advance are those of a low sun
    for (let k = 0; k < 9; k++) U.uSH.value[k].set(...[0, 1, 2].map(j => L(SH[a.n][k][j], SH[b.n][k][j])));
    U.uFog.value.set(c.fog, c.fg); U.uWet.value = c.wet; U.uStorm.value = c.storm; U.uAmp.value = c.amp; U.uLamp.value = c.lamp; this.uni.uDisc.value = c.disc; return c;
  }
}
