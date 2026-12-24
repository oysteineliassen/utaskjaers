// The big swell: a patch of open sea with long, steep waves to jump. The same sum of three trochoids runs here
// (for hulls and buoys) and in the water shader (for what you see).
export const SEA = { x: 1400, z: 625, R: 305, h: 0, max: 2.25, gale: 0, ex: null, amp: 1 }; // h: half height of the largest waves, metres. In a gale they run everywhere that lies open to the sea
const A0 = -.62, W = [[0, 47, .50, 0], [.21, 38, .28, 1.7], [-.27, 61, .22, 4.1]].map(([a, L, m, ph]) => { const k = 6.283185 / L; return { x: Math.cos(A0 + a), z: Math.sin(A0 + a), k, w: Math.sqrt(9.81 * k), a: m, ph }; });
export const DIR = [W[0].x, W[0].z]; // the way they run
const Q = .82, sm = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
const open = q => sm((q - .30) / .26);
export const env = (x, z) => SEA.gale ? open(SEA.ex(x, z) / SEA.amp) : sm((1 - Math.hypot(x - SEA.x, z - SEA.z) / SEA.R) / .5);
export function swell(x, z, t, o, amp) { // where the water that rests at x,z is now
  o[0] = o[1] = o[2] = 0; const E = (SEA.gale && amp !== undefined ? open(amp / SEA.amp) : env(x, z)) * SEA.h; if (E < .003) return o; const p = x - SEA.x, q = z - SEA.z; for (const w of W) { const f = (w.x * p + w.z * q) * w.k - w.w * t + w.ph, s = Math.sin(f) * w.a * E * Q; o[1] += Math.cos(f) * w.a * E; o[0] -= w.x * s; o[2] -= w.z * s; } return o; }
/* The wake of the ferry: a V of steep waves that spreads from the bow and follows her, and rollers right behind. Made
   shorter and steeper than the real thing, so there is something to jump. */
export const WAKE = { on: false, k: 0, x: 0, z: 0, fx: 0, fz: 1, A: 0, L: 100, B: 13 }, KW = 6.283185 / 27, KR = 6.283185 / 44;
export function wake(x, z) { if (!WAKE.on) return 0; const K = WAKE.k || 1 /* a small boat makes the same pattern, smaller */, dx = (x - WAKE.x) / K, dz = (z - WAKE.z) / K, HL = WAKE.L / K, a = HL - (dx * WAKE.fx + dz * WAKE.fz); if (a < 0 || a > 1000) return 0; const b = Math.abs(dz * WAKE.fx - dx * WAKE.fz), u = b - WAKE.B / K - .30 * a + 14; if (u > 60 || b > 330) return 0; const s = WAKE.A * sm(a / 90) / Math.sqrt(1 + a / 150) * (1 - sm((a - 650) / 350)), w = u / (19 + a * .022), q = a - 2 * HL, r = q > 0 ? sm(q / 40) * sm((900 - a) / 400) * Math.exp(-((b / (16 + q * .09)) ** 2)) * .42 : 0; return s * (Math.exp(-w * w) * Math.cos(u * KW) + r * Math.cos(q * KR)); }
const f = v => v.toFixed(6);
export const SWELL_GLSL = `
uniform vec4 uSw,uWk,uWl;
vec3 swell(vec2 p,float A,out vec3 g){g=vec3(0.);if(uSw.w<.003)return vec3(0.);vec2 q=p-uSw.xy;float r=uSw.z<0.?smoothstep(.30,.56,A/uAmp)*.5:1.-length(q)/uSw.z;if(r<=0.)return vec3(0.);float E=(uSw.z<0.?r*2.:smoothstep(0.,.5,r))*uSw.w,J=1.,s,c;vec3 o=vec3(0.);vec2 D;
${W.map(w => `D=vec2(${f(w.x)},${f(w.z)});{float a=dot(D,q)*${f(w.k)}-${f(w.w)}*uTime+${f(w.ph)};s=sin(a)*${f(w.a)}*E;c=cos(a)*${f(w.a)}*E;}o+=vec3(-D.x*s*${Q},c,-D.y*s*${Q});g.xy-=D*s*${f(w.k)};J-=c*${f(w.k)}*${Q};g.z+=c;`).join('\n')}
g.xy/=max(J,.3);g.z=clamp(g.z/max(uSw.w,.4),-1.,1.);return o;}
float wake(vec2 p,out vec3 g){g=vec3(0.);if(uWl.x<.01)return 0.;float K=uWl.w>0.?uWl.w:1.,hl=uWl.y/K;vec2 d=(p-uWk.xy)/K,F=uWk.zw;float a=hl-dot(d,F);if(a<0.||a>1000.)return 0.;float c=d.y*F.x-d.x*F.y,b=abs(c),u=b-uWl.z/K-.30*a+14.;if(u>60.||b>330.)return 0.;
float s=uWl.x*smoothstep(0.,90.,a)/sqrt(1.+a/150.)*(1.-smoothstep(650.,1000.,a)),wd=19.+a*.022,w=u/wd,e=exp(-w*w),q=a-2.*hl,r=q>0.?smoothstep(0.,40.,q)*smoothstep(0.,400.,900.-a)*exp(-pow(b/(16.+q*.09),2.))*.42:0.;
float C=cos(u*${f(KW)}),S=sin(u*${f(KW)}),du=s*e*(-S*${f(KW)}-2.*w/wd*C),dq=-s*r*sin(q*${f(KR)})*${f(KR)};vec2 sd=vec2(-F.y,F.x)*(c<0.?-1.:1.);g.xy=(sd*du+F*(.30*du-dq))/K;g.z=s*(e*C+r*cos(q*${f(KR)}));return g.z;}
`;
