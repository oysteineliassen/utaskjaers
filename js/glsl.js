// Shared uniforms and GLSL used by water, land, buildings, trees, cockpit and spray,
// so that every surface sees the same sky, sun, shadow and haze.
import * as THREE from 'three';
// the map in use right now; engine.setWorld() swaps the numbers and the textures
export const WORLD = { id: 'main', W: 2306, H: 1583, res: 2.5, sx: 2306 * 2.5, sz: 1583 * 2.5, ox: 0, oz: 0 };
const v3 = () => new THREE.Vector3();
export const U = {
  uTime: { value: 0 }, uCam: { value: v3() },
  tSkyA: { value: null }, tSkyB: { value: null }, uSkyMix: { value: 0 }, uSkB: { value: 0 },
  uSunDir: { value: v3() }, uSunCol: { value: v3() }, uSunTan: { value: .1 }, uLit: { value: v3() }, uLitT: { value: .1 },
  uSH: { value: Array.from({ length: 9 }, v3) },
  uFog: { value: new THREE.Vector2(.0002, 1) }, uSko: { value: new THREE.Vector4(0, 1, 1e5, 0) }, uMane: { value: 0 }, uWet: { value: 0 }, uStorm: { value: 0 }, uAmp: { value: 1 },
  tHeight: { value: null }, tNormal: { value: null }, tLight: { value: null }, tMats: { value: null }, tSea: { value: null }, iHeight: { value: null }, iNormal: { value: null }, iLight: { value: null }, iMats: { value: null }, uMO: { value: new THREE.Vector4(0, 0, 0, 0) }, uTF: { value: 1e5 }, uWin: { value: new THREE.Vector4(0, 0, -1, -1) }, uGr: { value: new THREE.Vector4(5120, 12.5, 0, 0) }, uFn: { value: new THREE.Vector4(0, 0, -1, -1) }, uRW: { value: new THREE.Vector4(0, 0, -1, -1) },
  tBr: { value: null }, uBr: { value: new THREE.Vector4(0, 0, 1, 0) }, uLamp: { value: 0 }, uSnow: { value: 0 }, uNaer: { value: 0 }, uHus: { value: new THREE.Vector4(0, 0, 0, 0) }, uKas: { value: new THREE.Vector4(0, 0, 0, 0) }, tRoad: { value: null }, uRO: { value: new THREE.Vector4(0, 0, 1, 0) }, uNr: { value: 0 }, uHLp: { value: v3() }, uHLd: { value: new THREE.Vector4(0, 0, -1, 0) }, uWS: { value: new THREE.Vector2(WORLD.sx, WORLD.sz) }, uDet: { value: 0 }, uEve: { value: 0 }, uNight: { value: 0 }, uMor: { value: 1 }, uFV: { value: 0 }, uRoom: { value: 0 }, uRc: { value: new THREE.Vector4(0, 0, 1, 0) }, uRy: { value: 0 }, uRs: { value: new THREE.Vector2(0, 0) }, uRo: { value: 0 }, uRw: { value: new THREE.Vector4() }, uRt: { value: new THREE.Vector4() }, uIx: { value: 1 }, uCut: { value: new THREE.Vector4(0, 0, 0, 0) }, uTn: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uTy: { value: new THREE.Vector4(0, 0, 0, 0) }, uPn: { value: 0 }, uFy: { value: new THREE.Vector4() }, uFyC: { value: new THREE.Vector3() }, uPL: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, uSkR: { value: new THREE.Vector3(0, 1, 0) }, uWk: { value: new THREE.Vector4(0, 0, 0, 1) }, uWl: { value: new THREE.Vector4() }, uSw: { value: new THREE.Vector4(0, 0, 1, 0) }, uUw: { value: new THREE.Vector4(0, 0, 1, 0) }, tShS: { value: null }, tShD: { value: null }, uShN: { value: new THREE.Matrix4() }, uShF: { value: new THREE.Matrix4() }, uShD: { value: new THREE.Matrix4() }, uShK: { value: new THREE.Vector4(0, 0, 0, 0) },
};
export const COMMON = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; precision highp sampler2DShadow;
uniform float uSnow; uniform float uMane; uniform vec4 uSko,uTn[2],uTy,uHus,uKas,uPL[4],uRc,uCut,uRw,uRt,uUw,uHLd; uniform vec3 uHLp,uFyC; uniform vec4 uFy; uniform float uNight,uMor,uFV,uPn,uRoom,uRy,uRo,uIx;
uniform vec3 uLit; uniform float uTime,uSkyMix,uSunTan,uLitT,uWet,uStorm,uAmp,uLamp,uDet,uEve; uniform vec3 uSkR; uniform float uSkB; uniform vec2 uWS,uRs; uniform vec3 uCam,uSunDir,uSunCol,uSH[9]; uniform vec2 uFog;
uniform vec4 uMO; uniform float uTF; uniform sampler2D tSkyA,tSkyB,tHeight,tNormal,tLight,tMats,tSea,iHeight,iNormal,iLight,iMats;
#define WS uWS
float sat(float x){return clamp(x,0.,1.);}
vec2 skyUV(vec3 d){float e=asin(clamp(d.y,.0005,1.))/1.5707963;return vec2(atan(d.x,-d.z)/6.2831853-uSkR.x,clamp((-.3+sqrt(.09+2.8*e))/1.4,.002,.998));}
vec3 sky(vec3 d,float lod){vec2 u=skyUV(d);vec3 a=textureLod(tSkyA,u,lod).rgb,b=textureLod(tSkyB,vec2(u.x+uSkB,u.y),lod).rgb;a=pow(a,vec3(2.4))*5.;b=pow(b,vec3(2.4))*5.;return mix(a,b,uSkyMix);}
vec3 irr(vec3 n){n=vec3(n.x*uSkR.y+n.z*uSkR.z,n.y,n.z*uSkR.y-n.x*uSkR.z);vec3 r=uSH[0]*.886227+2.*.511664*(uSH[1]*n.y+uSH[2]*n.z+uSH[3]*n.x)+2.*.429043*(uSH[4]*n.x*n.y+uSH[5]*n.y*n.z+uSH[7]*n.x*n.z)+uSH[6]*(.743125*n.z*n.z-.247708)+.429043*uSH[8]*(n.x*n.x-n.y*n.y);return max(r,vec3(0));}
vec2 wuv(vec2 p){return (p-uMO.xy)/WS;}
// In the full-size world the t-maps are a sheet of 2.5 m that wraps round and holds what lies near you (uWin says where it is
// whole), and the i-maps are one sheet with the nearest fine place at 0.5 m and beside it a coarse map of everything.
// uGr: width of the wrapping sheet (m), step of the coarse map (m), where the coarse map starts in the i-sheet. uFn: the fine place in it
uniform vec4 uWin,uGr,uFn;
float insW(vec2 p){if(uMO.z<.5)return 0.;vec2 q=min(p-uFn.xy,uFn.xy+uFn.zw-p);return clamp((min(q.x,q.y)-3.)/24.,0.,1.);}
float winW(vec2 p){vec2 q=min(p-uWin.xy,uWin.zw-p);return clamp((min(q.x,q.y)-20.)/70.,0.,1.);}
vec2 iuv(vec2 p){return (p-uFn.xy)*2./vec2(textureSize(iHeight,0));}
vec2 cuv(vec2 p){return ((clamp(p,uMO.xy+uGr.y*2.2,uMO.xy+WS-uGr.y*2.2)-uMO.xy)/uGr.y+vec2(uGr.z,0.))/vec2(textureSize(iHeight,0));}
vec2 tuv(vec2 p){return (p-uMO.xy)/uGr.x;}
float hTex(vec2 p){if(uMO.z<.5)return textureLod(tHeight,wuv(p),0.).r;float w=insW(p),a=0.;if(w<1.){float f=winW(p);if(f<1.)a=textureLod(iHeight,cuv(p),0.).r;if(f>0.)a=mix(a,textureLod(tHeight,tuv(p),0.).r,f);}if(w>0.)a=mix(a,textureLod(iHeight,iuv(p),0.).r,w);return a;}
#define MAPF(N,T,I) vec4 N(vec2 p,float px){float n=float(textureSize(T,0).x);if(uMO.z<.5)return textureLod(T,wuv(p),log2(max(px*n/WS.x,1.)));float w=insW(p),k=float(textureSize(I,0).x)/float(textureSize(iHeight,0).x);vec4 a=vec4(0.);if(w<1.){float f=winW(p);if(f<1.)a=textureLod(I,cuv(p),log2(max(px*k/uGr.y,1.)));if(f>0.)a=mix(a,textureLod(T,tuv(p),log2(max(px*n/uGr.x,1.))),f);}if(w>0.)a=mix(a,textureLod(I,iuv(p),log2(max(px*k*2.,1.))),w);return a;}
MAPF(nTx,tNormal,iNormal)
vec3 nTex(vec2 p,float px){vec2 n=nTx(p,px).rg*2.-1.;return normalize(vec3(n.x,sqrt(max(1.-dot(n,n),.02)),n.y));}
MAPF(lTex,tLight,iLight)
MAPF(mTex,tMats,iMats)
float sunVisL(vec2 p,float y,float px){vec3 l=lTex(p,px).rgb;float h=mix(l.r,l.b,uDet*uEve)*.8;h-=max(y,0.)*mix(.012,.045,uDet);float w=.018+max(h,0.)*.10;return smoothstep(h-w,h+w,uLitT);}
float sunVis(vec2 p,float y){return sunVisL(p,y,0.);}
// shadows thrown by houses, trees, cars and boats (skygge.js). shs: only what stands still
uniform sampler2DShadow tShS,tShD; uniform mat4 uShN,uShF,uShD; uniform vec4 uShK;
float shs(vec3 p,vec3 n){if(uShK.x<.01)return 1.;vec3 a=(uShN*vec4(p+n*uShK.y,1.)).xyz;vec2 e=abs(vec2(a.x*2.-.5,a.y-.5));float m=max(e.x,e.y),v=1.;
 if(m<.492){vec2 t=.8/vec2(textureSize(tShS,0));a.z-=.0004;v=(textureLod(tShS,vec3(a.xy+t*vec2(.4,1.),a.z),0.)+textureLod(tShS,vec3(a.xy+t*vec2(-1.,.4),a.z),0.)+textureLod(tShS,vec3(a.xy+t*vec2(-.4,-1.),a.z),0.)+textureLod(tShS,vec3(a.xy+t*vec2(1.,-.4),a.z),0.))*.25;}
 if(m>.44){vec3 b=(uShF*vec4(p+n*uShK.z,1.)).xyz;e=abs(vec2(b.x*2.-1.5,b.y-.5));float q=max(e.x,e.y);if(q<.495){float f=mix(textureLod(tShS,vec3(b.xy,b.z-.0007),0.),1.,smoothstep(.40,.49,q));v=mix(v,f,smoothstep(.44,.49,m));}}
 return mix(1.,v,uShK.x);}
float shm(vec3 p,vec3 n){if(uShK.x<.01)return 1.;float v=shs(p,n);vec3 d=(uShD*vec4(p+n*uShK.w,1.)).xyz;vec2 e=abs(d.xy-.5);float m=max(e.x,e.y);if(m<.495&&v>.01){vec2 t=.7/vec2(textureSize(tShD,0));d.z-=.0005;float q=(textureLod(tShD,vec3(d.xy+t*vec2(.5,1.),d.z),0.)+textureLod(tShD,vec3(d.xy+t*vec2(-1.,.0),d.z),0.)+textureLod(tShD,vec3(d.xy+t*vec2(.5,-1.),d.z),0.))/3.;v*=mix(1.,mix(q,1.,smoothstep(.42,.49,m)),uShK.x);}return v;}
vec3 fogc(vec3 d){return sky(normalize(vec3(d.x,max(d.y,0.)*.8+.03,d.z)),5.)*uFog.y;}
// Below the surface. uUw: 1 when the eye is under, the level of the sea above it, how murky it is, the torch
// uwc: the colour of the water itself in a direction. uwf: how it swallows what lies far off, red first. caus: the net of light on the bottom
vec3 uwc(vec3 d){float D=max(uUw.y-uCam.y,0.);vec3 E=uSH[0]*2.6+uSunCol*max(uSunDir.y,.05)*.9,s=normalize(vec3(uSunDir.x*.75,max(uSunDir.y,.15)+.62,uSunDir.z*.75));float u=d.y*.5+.5,g=max(dot(d,s),0.);g*=g;return mix(vec3(.015,.092,.118),vec3(.038,.076,.052),uFV)*E*exp(-D*mix(vec3(.13,.036,.032),vec3(.085,.042,.058),uFV))*(.24+1.15*u*u*u+.70*g*g);}
vec3 uwf(vec3 c,vec3 d,float dist){return c*exp(-dist*uUw.z*mix(vec3(.145,.055,.055),vec3(.115,.075,.098),uFV))+uwc(d)*(1.-exp(-dist*uUw.z*mix(.078,.100,uFV)));}
float caus(vec2 p){p=mod(p*2.7,6.28318)-250.;vec2 i=p;float c=1.;for(int n=0;n<3;n++){float t=uTime*.85*(1.-3.5/float(n+1));i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x));c+=1./length(vec2(p.x/(sin(i.x+t)/.005),p.y/(cos(i.y+t)/.005)));}c/=3.;c=1.17-pow(c,1.4);return min(pow(abs(c),8.),4.);}
vec3 uwh(vec3 c,vec3 d,float dist){float D=max(uUw.y-uCam.y-d.y*dist,0.),t=uUw.w*smoothstep(.84,.975,dot(d,uHLd.xyz))/(1.+dist*dist*.02),k=smoothstep(24.,6.,dist)*exp(-D*.09)*smoothstep(0.,.7,D);float ca=k>.01?caus(uCam.xz+d.xz*dist+uSunDir.xz*D*.6)*k:0.;return uwf(c*mix(vec3(.86,1.,1.13),vec3(.96,1.,.95),uFV)*mix(exp(-D*mix(vec3(.115,.034,.032),vec3(.080,.038,.052),uFV))*(.92+ca*.95*sat(uSunCol.r*.3)),vec3(1.),sat(t)),d,dist);}
// a bank of fog that comes in from the sea. uSko: the way to the sea, how far off its front is, how thick it is. It lies 75 m high and you can fly above it
float skodde(vec3 d,float dist){float z=uSko.z+min(60.,abs(uSko.z)*.12)*sin(atan(d.x,d.z)*9.+uTime*.03),k=dot(d.xz,uSko.xy),a=0.,b=dist;if(k>1e-4)a=max(0.,z/k);else if(k<-1e-4)b=min(b,z/k);else if(z>0.)return 0.;float h=75.-uCam.y;if(d.y>1e-4)b=min(b,h/d.y);else if(d.y<-1e-4)a=max(a,h/d.y);else if(h<0.)return 0.;return 1.-exp(-max(b-a,0.)*uSko.w);}
vec3 skoc(vec3 d){vec3 c=irr(normalize(vec3(d.x*.6,.75+d.y*.35,d.z*.6)))*.318;return mix(vec3(dot(c,vec3(.3,.45,.25))),c,.30+.35*uNight)*uFog.y*1.32;}
vec3 haze(vec3 c,vec3 d,float dist){if(uUw.x>.5)return uwh(c,d,dist);float f=1.-exp(-pow(dist*uFog.x,1.25));c=mix(c,fogc(d),f);if(uSko.w>0.)c=mix(c,skoc(d),skodde(d,dist));return c;}
float ggx(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(3.14159*d*d);}
// one lighting model for solid things. rough 0..1, met 0/1
vec3 shade(vec3 alb,vec3 n,vec3 v,float rough,float met,float ao,float vis){
  float nv=max(dot(n,v),1e-3),nl=max(dot(n,uLit),0.);vec3 h=normalize(v+uLit);float nh=max(dot(n,h),0.),vh=max(dot(v,h),0.);
  vec3 f0=mix(vec3(.04),alb,met);float a=max(rough*rough,.02);
  vec3 F=f0+(1.-f0)*pow(1.-vh,5.);float k=a*.5+.01;float G=1./((nv*(1.-k)+k)*(nl*(1.-k)+k)*4.);
  vec3 dif=alb*(1.-met)*.31831;
  vec3 c=dif*(irr(n)*ao+uSunCol*nl*vis);
  c+=F*min(ggx(nh,a)*G,60.)*nl*vis*uSunCol;
  vec3 r=reflect(-v,n);float dn=sat(-r.y*3.6);r.y=abs(r.y);vec3 Fe=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.);
  vec3 env=sky(normalize(r),rough*7.5);env=mix(env,uSH[0]*.22,dn);
  return c+env*Fe*ao*mix(1.,.55,rough);}
// the road map: signed distance to the edge of road and of path, and how gravelly it is
uniform sampler2D tRoad; uniform vec4 uRO,uRW;
// how far inside the road map you are: beyond it roads are only a grey tone
float roadW(vec2 p){if(uRO.w<.5)return 1.;vec2 b=min(p-uRW.xy,uRW.zw-p);return clamp((min(b.x,b.y)-6.)/40.,0.,1.);}
vec3 roadT(vec2 p,float px){if(uRO.w<.5)return vec3(-9.,-9.,0.);vec2 b=min(p-uRW.xy,uRW.zw-p);if(min(b.x,b.y)<4.)return vec3(-9.,-9.,0.);vec2 q=(p-uRO.xy)*uRO.z;vec3 t=textureLod(tRoad,q,log2(max(px*float(textureSize(tRoad,0).x)*uRO.z,1.))).rgb;return vec3((t.r*255.-127.5)*.05,(t.g*255.-127.5)*.05,t.b);}
// the car's own headlights
// lamps close by
vec3 lamps(vec3 p,vec3 n){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec3 d=uPL[i].xyz-p;float q=dot(d,d);c+=uPL[i].w*max(dot(n,d)/sqrt(q)*.8+.2,0.)/(.8+q*(.55+q*.004));}return c*vec3(1.,.60,.27)*2.1;}
vec3 beam0(vec3 p,vec3 n);
vec3 beam(vec3 p,vec3 n){vec3 c=beam0(p,n);if(uPn>.5)c+=lamps(p,n);if(uFy.w>.5){vec3 d=uFy.xyz-p;float q=length(d);c+=uFyC*max(dot(n,d/q)*.8+.2,0.)*2.6/(1.+q*q*.00004);}return c;}
vec3 beam0(vec3 p,vec3 n){if(uHLd.w<.01)return vec3(0.);if(uUw.x>.5){vec3 q=p-uHLp;float l=length(q);q/=l;return vec3(1.,.95,.86)*uHLd.w*smoothstep(.84,.975,dot(q,uHLd.xyz))/(1.+l*l*.07)*(max(dot(n,-q),0.)*.9+.12);}vec3 d=p-uHLp;float L=length(d);d/=L;vec3 f=uHLd.xyz;float lat=dot(d,normalize(vec3(-f.z,0.,f.x))),up=d.y-f.y,fw=dot(d,f);if(fw<.2)return vec3(0.);float c=smoothstep(.62,.10,abs(lat))*smoothstep(.045,-.02,up)+.05*smoothstep(.5,.1,abs(lat))*smoothstep(.4,.0,up);return vec3(1.,.95,.86)*uHLd.w*c*smoothstep(1.,5.,L)*smoothstep(110.,25.,L)/(1.+L*L*.0042)*(max(dot(n,-d),0.)*1.6+.10);}
// waves coming in to the shore. shz: what makes them arrive unevenly. brk: s metres from the edge -> phase; the crest is at .30
float shz(vec2 p){return (sin(p.x*.11+1.7*sin(p.y*.07))+.6*sin(p.y*.19+1.3*sin(p.x*.13+2.)))*.55+.18*sin(p.x*.61+p.y*.47);}
float brp(vec2 p,float s){return s/7.+uTime*.27+shz(p);}
/* inside the ground floor of Atrium (uKas: corner of the drawing in x and z, up to this height, on). What belongs to the outside of it, and the ground under it, is left out while you are in there */
bool kas(vec3 w){if(uKas.w<.5||w.y>uKas.z)return false;vec2 d=w.xz-uKas.xy,q=vec2(d.x*.970452-d.y*.241296,d.x*.241296+d.y*.970452);if(q.y>-.45)return q.x>-46.3&&q.x<39.3&&q.y<51.&&!(q.x>32.4&&q.y>41.7)&&q.y<47.15+(32.15-q.x)*.53;return q.y>-27.9&&q.x>-.45&&q.x<29.35+(q.y+21.2)*.349&&q.y>-27.5+(q.x-23.2)*.625;}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
// winter. sno: how much snow lies on something that faces n. snc: its colour, a little uneven. glit: crystals that flash in the sun
float sno(vec3 p,vec3 n){if(uSnow<.01)return 0.;float w=sin(p.x*1.7+2.*sin(p.z*.9))*.5+sin(p.z*2.3+1.7*sin(p.x*1.1))*.5;return uSnow*smoothstep(.50,.70,n.y+w*.07);}
vec3 snc(vec2 p){float w=sin(p.x*.23+1.7*sin(p.y*.17))*.5+sin(p.y*.31+1.3*sin(p.x*.21))*.5;return vec3(.66,.705,.77)*(1.+.045*w);}
float glit(vec3 p,vec3 v,float d){if(d>9.)return 0.;vec2 q=floor(p.xz*130.);return step(.9970,hash(q*.013+floor(v.xz*26.)*.37))*smoothstep(9.,2.,d);}
`;
// smooth (B-spline) height lookup, four bilinear taps
export const HEIGHT = /* glsl */`
float hgtS(sampler2D T,vec2 uv){vec2 s=vec2(textureSize(T,0));vec2 u=uv*s-.5;vec2 i=floor(u),f=u-i;vec2 f2=f*f,f3=f2*f;
 vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3;vec2 g0=w0+w1,g1=w2+w3;vec2 a=(i-.5+w1/g0)/s,b=(i+1.5+w3/g1)/s;
 return g0.y*(g0.x*textureLod(T,vec2(a.x,a.y),0.).r+g1.x*textureLod(T,vec2(b.x,a.y),0.).r)+g1.y*(g0.x*textureLod(T,vec2(a.x,b.y),0.).r+g1.x*textureLod(T,vec2(b.x,b.y),0.).r);}
float hgt(vec2 p){if(uMO.z<.5)return hgtS(tHeight,clamp(wuv(p),vec2(.0005),vec2(.9995)));float w=insW(p),a=0.;if(w<1.){float f=winW(p);if(f<1.)a=hgtS(iHeight,cuv(p));if(f>0.)a=mix(a,hgtS(tHeight,tuv(p)),f);}if(w>0.)a=mix(a,hgtS(iHeight,iuv(p)),w);return a;}
`;
export function mat(vs, fs, uniforms = {}, opt = {}) {
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'uniform mat4 projectionMatrix,viewMatrix,modelMatrix;\n' + vs, fragmentShader: fs, ...opt });
  m.vertexShader = vs; m.uniforms = { ...U, ...uniforms }; return m;
}
export const VPRE = COMMON + /* glsl */`uniform mat4 projectionMatrix,viewMatrix,modelMatrix;uniform vec3 cameraPosition;
/* from a place on the map to the picture. Measured from the eye first: Vennesla lies 20 km from the origin, and there a phone rounds off so much that two surfaces a centimetre apart swap places from one picture to the next */
vec4 sted(vec3 w){return projectionMatrix*vec4(mat3(viewMatrix)*(w-cameraPosition),1.);}\n`;
