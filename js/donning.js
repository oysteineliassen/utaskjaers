// The big swell: a patch of open sea with long, steep waves to jump. The same sum of three trochoids runs here
// (for hulls and buoys) and in the water shader (for what you see).
export const SEA = { x: 1400, z: 625, R: 305, h: 0, max: 2.25 }; // h: half height of the largest waves, metres
const A0 = -.62, W = [[0, 47, .50, 0], [.21, 38, .28, 1.7], [-.27, 61, .22, 4.1]].map(([a, L, m, ph]) => { const k = 6.283185 / L; return { x: Math.cos(A0 + a), z: Math.sin(A0 + a), k, w: Math.sqrt(9.81 * k), a: m, ph }; });
export const DIR = [W[0].x, W[0].z]; // the way they run
const Q = .82, sm = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
export const env = (x, z) => sm((1 - Math.hypot(x - SEA.x, z - SEA.z) / SEA.R) / .5);
export function swell(x, z, t, o) { // where the water that rests at x,z is now
  o[0] = o[1] = o[2] = 0; const E = env(x, z) * SEA.h; if (E < .003) return o; const p = x - SEA.x, q = z - SEA.z; for (const w of W) { const f = (w.x * p + w.z * q) * w.k - w.w * t + w.ph, s = Math.sin(f) * w.a * E * Q; o[1] += Math.cos(f) * w.a * E; o[0] -= w.x * s; o[2] -= w.z * s; } return o; }
const f = v => v.toFixed(6);
export const SWELL_GLSL = `
uniform vec4 uSw;
vec3 swell(vec2 p,out vec3 g){g=vec3(0.);if(uSw.w<.003)return vec3(0.);vec2 q=p-uSw.xy;float r=1.-length(q)/uSw.z;if(r<=0.)return vec3(0.);float E=smoothstep(0.,.5,r)*uSw.w,J=1.,s,c;vec3 o=vec3(0.);vec2 D;
${W.map(w => `D=vec2(${f(w.x)},${f(w.z)});{float a=dot(D,q)*${f(w.k)}-${f(w.w)}*uTime+${f(w.ph)};s=sin(a)*${f(w.a)}*E;c=cos(a)*${f(w.a)}*E;}o+=vec3(-D.x*s*${Q},c,-D.y*s*${Q});g.xy-=D*s*${f(w.k)};J-=c*${f(w.k)}*${Q};g.z+=c;`).join('\n')}
g.xy/=max(J,.3);g.z=clamp(g.z/max(uSw.w,.4),-1.,1.);return o;}
`;
