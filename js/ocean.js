import * as THREE from 'three';
import { VPRE, COMMON, HEIGHT, U } from './glsl.js';
import { WAVE_GLSL } from './waves.js';
const VS = VPRE + WAVE_GLSL + /* glsl */`
in vec3 position; uniform vec2 uYaw; uniform float uRatio,uWide; out vec2 vP; out vec3 vW; out float vA;
void main(){
  float r=position.x; vec2 d=position.yz; if(uWide>1.){float a=atan(d.x,-d.y)*uWide;d=vec2(sin(a),-cos(a));} d=vec2(d.x*uYaw.x-d.y*uYaw.y,d.x*uYaw.y+d.y*uYaw.x);
  vec2 p=uCam.xz+d*r-vec2(-uYaw.y,uYaw.x)*-0.; float sp=max(r*uRatio*uWide,.05); float A=seaAmp(p);
  vec3 o=(arr(tD0,p/LL.x,16.,64.,log2(max(sp/1.46,1.))).xyz*2.-1.)*uDs0*A; float f1=1.-smoothstep(40.,130.,r);
  if(f1>0.)o+=(arr(tD1,p/LL.y,6.,64.,log2(max(sp/.242,1.))).xyz*2.-1.)*uDs1*min(A*1.2,1.)*f1;
  {vec3 sg;o+=swell(p,A,sg);o.y+=wake(p,sg)*(uWl.w>0.&&uWl.w<1.?1.:min(1.,A*2.4));} if(!(dot(o,o)<1e4))o=vec3(0.);
  float far=length(p-uCam.xz); vec3 w=vec3(p.x+o.x,o.y-far*far*3.2e-7,p.y+o.z);
  vP=p;vW=w;vA=A;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
}`;
const FS = COMMON + WAVE_GLSL + /* glsl */`
in vec2 vP; in vec3 vW; in float vA; out vec4 o;
uniform sampler2D tFoam,tTrail,tRefl; uniform vec4 uTrail,uSkr; uniform float uSkO; uniform vec2 uRes; uniform float uReflOn; uniform mat4 viewMatrix;
float lod(vec2 g,float t){return log2(max(length(g)*128./t,1e-4));}
void main(){
  vec3 V=uCam-vW; float dist=length(V); V/=dist; vec2 g=fwidth(vP);
  if(uSkO>.5){vec2 h=vW.xz-uSkr.xy;h=vec2(h.x*uSkr.z+h.y*uSkr.w,-h.x*uSkr.w+h.y*uSkr.z);if(abs(h.x)<12.4&&abs(h.y)<105.)discard;} // no sea inside the ferry when you stand on her car deck
  float l0=max(lod(g,187.),0.),l1=max(lod(g,31.),0.),l2=max(lod(g,5.3),0.);
  float A=vA, a1=min(A*1.25+.18,1.15), gust=.72+.56*texture(tFoam,vP*.0011+uTime*.0012).b, a2=(.45+.75*min(A*1.3,1.))*gust;
  vec4 s0=arrg(tS0,vP/187.,16.,64.),s1=arrg(tS1,vP/31.,6.,64.),s2=arrg(tS2,vP/5.3,2.,48.);
  vec2 S=(s0.xy-.502)*1.4*A+(s1.xy-.502)*2.2*a1+(s2.xy-.502)*2.2*a2;
  vec3 sW;swell(vP,vA,sW);S+=sW.xy;vec3 wK;wake(vP,wK);wK*=uWl.w>0.&&uWl.w<1.?1.:min(1.,vA*2.4);S+=wK.xy;
  // slope variance that the mip levels average away comes back as roughness
  float var=uMss0*A*A*(1.-exp2(-l0*.9))+uMss1*a1*a1*(1.-exp2(-l1*.8))+uMss2*a2*a2*(1.-exp2(-l2*.7))+.0030*a2;
  // rain rings
  if(uWet>.01&&dist<45.){vec2 q=vP*3.1;for(int i=0;i<2;i++){vec2 c=floor(q);vec2 f=fract(q)-.5;float h=hash(c+float(i)*17.);float t=fract(uTime*1.7+h);vec2 k=f-(vec2(hash(c+3.),hash(c+7.))-.5)*.5;float r=length(k);S+=k/(r+.02)*sin((r-t*.45)*42.)*smoothstep(.09,0.,abs(r-t*.45))*(1.-t)*.42*uWet*(1.-dist/45.);q=q*1.73+5.2;}}
  // foam trail from hulls
  vec2 tu=(vW.xz-uTrail.xy)/uTrail.z+.5; vec4 tr=vec4(0); float tm=step(max(abs(tu.x-.5),abs(tu.y-.5)),.49); if(tm>0.){tr=texture(tTrail,tu);if(!(dot(tr,tr)<1e4))tr=vec4(0.);vec2 e=vec2(1./512.,0.);S+=vec2(texture(tTrail,tu-e.xy).r-texture(tTrail,tu+e.xy).r,texture(tTrail,tu-e.yx).r-texture(tTrail,tu+e.yx).r)*.55;var+=tr.r*.02;}
  if(uUw.x>.5){ // seen from below: a round window up to the sky, and outside it the sea mirrors itself
   vec3 I=-V,m=normalize(vec3(-S.x*1.15,1.,-S.y*1.15));if(dot(I,m)<.03)m=normalize(m+I*(.03-dot(I,m))*1.02);vec3 r=refract(I,-m,1.33);float ct=dot(r,r)<.01?0.:max(dot(r,m),0.),T=1.-(.02+.98*pow(1.-ct,5.));T*=step(.001,ct);
   vec3 sk=T>0.?sky(normalize(r+vec3(0.,.004,0.)),1.2)*vec3(.80,.97,.96):vec3(0.);if(T>0.){float q=max(dot(r,uSunDir),0.);sk+=uSunCol*(smoothstep(.9975,.9997,q)*18.+pow(q,260.)*1.1);}
   vec3 q=reflect(I,-m);vec3 c=mix(uwc(q)*(.75+.5*sat(S.x*2.+.5)),sk,T);float f=sat(tr.r*1.3+tr.g*.35);c=mix(c,uSH[0]*.30+uSunCol*.02,f*.55);o=vec4(clamp(uwf(c,I,dist),0.,80.),1.);return;}
  float bed=hTex(vW.xz); if(any(greaterThan(abs(wuv(vW.xz)-.5),vec2(.5))))bed=-26.;
  float depth=max(vW.y-bed,0.); vec3 br=vec3(0.);
  if(uDet>.5&&depth<6.&&bed>-7.&&dist<320.&&vA>.04){ // breakers: a steep front toward land, a long back, foam on the crest and lace left behind
   vec2 gd=vec2(hTex(vW.xz+vec2(1.6,0.))-hTex(vW.xz-vec2(1.6,0.)),hTex(vW.xz+vec2(0.,1.6))-hTex(vW.xz-vec2(0.,1.6)))/3.2;float gl=max(length(gd),.03),s=max(-bed,0.)/max(gl,.11);vec2 to=gd/gl;
   float q=brp(vW.xz,s),f=fract(q),k=.45+.55*hash(vec2(floor(q),floor(shz(vW.xz*.6)*2.)+3.)),A2=min(vA*1.25,1.1)*k,en=smoothstep(13.,5.,s)*smoothstep(-.2,.8,s)*smoothstep(320.,200.,dist),fr=smoothstep(.14,.30,f),bk=exp(-max(f-.30,0.)*5.5),pr=fr*bk;
   float dp=(f<.30?(fr*(1.-fr)*6.)/.16:-5.5*bk)/7.;S-=to*dp*A2*.42*en;
   br=vec3(sat(pr*1.5-.25)*en*smoothstep(8.5,3.5,s)*A2,pr*en*A2,en*A2*smoothstep(.26,.36,f)*exp(-max(f-.30,0.)*2.2)*smoothstep(7.,1.5,s));}
  vec3 n=normalize(vec3(-S.x,1.,-S.y)); float nv=dot(n,V); if(nv<.02){n=normalize(n+V*(.02-nv)*1.02);nv=.02;}
  float vis=sunVis(vW.xz,vW.y); if(uShK.x>.01&&dist<500.)vis*=shm(vec3(vW.x,max(vW.y,0.)+.05,vW.z)-vec3(S.x,0.,S.y)*.6,vec3(0.));
  // fresnel, softened by roughness
  float sg=sqrt(var); float F=.02+.98*pow(1.-nv,5.*exp(-2.69*sg))/(1.+22.7*pow(var,.75));
  vec3 R=reflect(-V,n); R.y=abs(R.y)+sg*.28; R=normalize(R);
  float lod=clamp(log2(1.+sg*100.),0.,6.5);
  vec3 sk=sky(R,lod);
  if(uReflOn>.5){vec2 q=gl_FragCoord.xy/uRes;q+=vec2(-n.x*viewMatrix[0][0]-n.z*viewMatrix[2][0],0.)*.10;q.y+=clamp((n.x*V.x+n.z*V.z),-.4,.5)*.16;q=clamp(q,.002,.998);vec4 rf=textureLod(tRefl,q,clamp(log2(1.+sg*30.),0.,4.));float k=rf.a*smoothstep(900.,200.,dist)*.92;sk=mix(sk,rf.rgb/max(rf.a,.02),k);}
  // light from inside the water
  vec3 E=uSH[0]*2.6+uSunCol*max(uSunDir.y,.05)*vis*.9;
  vec3 deep=mix(vec3(.0040,.0190,.0215),vec3(.0055,.0170,.0205),uStorm);deep=mix(deep,vec3(.0075,.0095,.0062),uFV*.85);
  float crest=sat(((s0.z-.5)*2.4*2.*A+(s1.z-.5)*.5*2.*a1)*.55+.30+.42*max(sW.z,0.)+br.y*.9);
  float back=pow(sat(dot(-V,normalize(uSunDir*vec3(1,.4,1)))*.5+.5),3.);
  vec3 teal=mix(vec3(.010,.105,.088),vec3(.008,.070,.072),uDet);teal=mix(teal,vec3(.030,.052,.026),uFV*.8);
  vec3 body=deep*E*1.35+teal*(crest*crest*(.35+1.7*back)*(1.-nv*.5))*(uSunCol*.115*vis+uSH[0]*.30);
  // sea bed through clear shallow water
  float far=smoothstep(140.,460.,dist),dep=far>0.?mix(depth,1.6*pow(depth,1.6),far*insW(vW.xz)):depth; vec3 tint=exp(-dep*(1.+.7/max(nv,.25))*mix(vec3(.42,.095,.13),vec3(.55,.17,.19),uDet));
  vec3 bedc=mix(1.,.55,uDet)*mix(vec3(.17,.165,.12),vec3(.07,.075,.035),mix(sat(texture(tFoam,vW.xz*.03).b*1.8-.5),.42,far*.92)); float ca=texture(tFoam,vP*.09+S*.15+uTime*.02).r*texture(tFoam,vP*.12-S*.15-uTime*.017).r;
  body=mix(body,bedc*.3183*(uSH[0]*2.8+uSunCol*max(uSunDir.y,.08)*vis*(1.2+ca*4.)),dot(tint,vec3(.2,.5,.3))*step(-20.,bed)*vec3(1.)*tint/max(max(tint.r,tint.g),tint.b));
  // sun
  vec3 H=normalize(V+uSunDir); float nh=max(dot(n,H),0.); float al=clamp(sqrt(var*1.35+.00035),.018,.6);
  float vh=max(dot(V,H),0.); float D=ggx(nh,al); float spec=D*(.02+.98*pow(1.-vh,5.))/(4.*max(nv,.10)); spec=min(spec,90.);
  vec3 c=body*(1.-F)+sk*F+uSunCol*spec*vis*step(0.,uSunDir.y)*max(dot(n,uSunDir),0.)*(1.6+uMane);
  // foam: whitecaps, shore wash and wakes
  vec3 f1=texture(tFoam,vP*.115+S*.05).rgb,f2=texture(tFoam,vP*.031-uTime*.004).rgb,f3=texture(tFoam,vP*.43+S*.08).rgb;
  float cap=smoothstep(.62,1.05,s0.a*A*1.10+s1.a*.42*a1-.16+max(uStorm-1.,0.)*1.0+(f2.b-.5)*.55)*smoothstep(.30,.75,A);
  float wash=sin(uTime*.9-depth*3.2+f2.b*7.)*.5+.5; float shore=smoothstep(1.5+A*1.7,.05,depth+(f2.b-.5)*1.2)*(.40+.6*wash)*smoothstep(.02,.3,A+.12)+smoothstep(.30,.0,depth)*.45;
  shore*=mix(1.,(.30+.70*smoothstep(.16,.42,A))*.55,uDet); shore=max(shore,sat(br.x*1.9)+br.z*.62);
  float am=sat(cap*.85+shore*.95+smoothstep(.34,.95,wK.z+(f2.b-.5)*.5+(f1.r-.5)*.3)*.75+smoothstep(.50,.98,sW.z+(f2.b-.5)*.55+(f1.r-.5)*.25)*smoothstep(.5,1.4,uSw.w)*.80); float lace=f1.r*.62+f3.r*.42+f2.r*.12;
  float foam=smoothstep(1.02-am,1.42-am*1.05,lace+.12)*step(.01,am); float t2=sat(tr.r); foam=max(foam,smoothstep(1.04-t2,1.35-t2*1.0,lace+.16+f3.g*.10)*step(.01,t2)); foam=max(foam,t2*t2*t2*.72);
  float under=sat(am*.55+tr.g*.75); c=mix(c,c*.72+teal*(uSH[0]*.75+uSunCol*.05*vis),under*.55*(1.-foam));
  vec3 fn=normalize(n+vec3(f3.g-.5,0.,f3.r-.5)*.5); vec3 fc=vec3(.74,.77,.78)*.3183*(irr(fn)*1.05+uSunCol*(max(dot(fn,uLit),0.)*.75+.10)*vis)*(.70+.42*f3.g);
  c=mix(c,fc,foam*.93);
  if(uNight>.01){float gl=sat(tr.r*1.25)*(.35+.9*lace)+sat(tr.g*tr.g*1.5)*(.42+.5*f3.b)+foam*am*.10; // sea sparkle where the water is stirred: an even glow, and points in it that flash
   float gn=smoothstep(.50,.86,f3.r)*smoothstep(.35,.8,f1.g);c+=(vec3(.006,.30,.50)*(gl*gl*.62+gl*.05)+vec3(.10,.85,1.)*gn*gl*.95)*uNight*uMor;
   if(uFy.w>.5){vec3 l=uFy.xyz-vW;float q=length(l);l/=q;vec3 h=normalize(V+l);float sp=ggx(max(dot(n,h),0.),clamp(al*1.1,.05,.6))*(.02+.98*pow(1.-max(dot(V,h),0.),5.))/(4.*max(nv,.12));c+=uFyC*(min(sp,14.)*.6+.003)/(1.+q*q*.0000045);}
   if(uPn>.5)for(int i=0;i<4;i++){vec3 d=uPL[i].xyz-vW;float q=dot(d,d);vec3 l=d/sqrt(q),h=normalize(V+l);float sp=ggx(max(dot(n,h),0.),clamp(al*1.1,.05,.6))*(.02+.98*pow(1.-max(dot(V,h),0.),5.))/(4.*max(nv,.12));c+=vec3(1.,.60,.27)*uPL[i].w*(min(sp,14.)*1.4+.006)/(1.+q*.020);}}
  o=vec4(clamp(haze(c,-V,dist),0.,80.),1.);
}`;
// Lighter ways of drawing the same sea, for cards that draw nothing at all when a surface asks for too many pictures at once
// (PowerVR in the Pixel 10). 1: no map of the whole coast, no shadows on the water. 2: sky, foam and colour alone
const LEAN = s => s.replace(/float hTex\(vec2 p\)\{[^\n]*/, 'float hTex(vec2 p){if(uMO.z<.5)return textureLod(tHeight,wuv(p),0.).r;float f=winW(p);return f<.02?-26.:mix(-26.,textureLod(tHeight,tuv(p),0.).r,f);}').replace(/float vis=sunVis\(vW\.xz,vW\.y\);[^\n]*/, 'float vis=1.;');
const FS2 = COMMON + /* glsl */`
in vec2 vP; in vec3 vW; in float vA; out vec4 o; uniform sampler2D tFoam;
void main(){ vec3 V=uCam-vW; float dist=length(V); V/=dist; if(uUw.x>.5){o=vec4(clamp(uwf(mix(uwc(-V),sky(-V,2.),.4),-V,dist),0.,80.),1.);return;}
  vec3 a=texture(tFoam,vP*.031+uTime*.006).rgb,b=texture(tFoam,vP*.17-uTime*.013).rgb,d=texture(tFoam,vP*.71+uTime*.021).rgb; float k=smoothstep(400.,20.,dist); vec2 S=((a.xy-.4)*.10+(b.xy-.4)*.16+(d.xy-.4)*.12*k)*(.5+vA);
  vec3 n=normalize(vec3(-S.x,1.,-S.y)); float nv=max(dot(n,V),.03),F=.02+.98*pow(1.-nv,5.)*.75; vec3 R=reflect(-V,n);R.y=abs(R.y)+.02;
  vec3 c=vec3(.0045,.0185,.021)*(uSH[0]*3.5+uSunCol*max(uSunDir.y,.05))*(1.-F)+sky(normalize(R),2.2)*F; vec3 H=normalize(V+uSunDir);c+=uSunCol*min(ggx(max(dot(n,H),0.),.10)*.02/(4.*max(nv,.1)),40.)*step(0.,uSunDir.y);
  float cap=smoothstep(.55,.95,vA+a.b*.6-.35)*smoothstep(.62,.95,b.r+d.g*.4);c=mix(c,vec3(.23)*(irr(n)+uSunCol*max(n.y*uLit.y,0.)),cap*.8);o=vec4(clamp(haze(c,-V,dist),0.,80.),1.); }`;
// 3: and not even waves lifted by pictures, only a few long swells worked out on the spot
const VS3 = VPRE + /* glsl */`
in vec3 position; uniform vec2 uYaw; uniform float uWide; out vec2 vP; out vec3 vW; out float vA;
void main(){ float r=position.x; vec2 d=position.yz; if(uWide>1.){float a=atan(d.x,-d.y)*uWide;d=vec2(sin(a),-cos(a));} d=vec2(d.x*uYaw.x-d.y*uYaw.y,d.x*uYaw.y+d.y*uYaw.x); vec2 p=uCam.xz+d*r; float y=(sin(p.x*.21+uTime*1.1)+sin(p.y*.17-uTime*.9+p.x*.05))*.05*smoothstep(200.,40.,r),f=length(p-uCam.xz); vP=p;vA=.35;vW=vec3(p.x,y-f*f*3.2e-7,p.y);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`;
export class Ocean {
  setMode(m) { if (m === this.mode) return; this.mode = m; this.mat.vertexShader = m > 2 ? VS3 : VS; this.mat.fragmentShader = m > 1 ? FS2 : m ? LEAN(FS) : FS; this.mat.needsUpdate = true; }
  constructor(waves, q) {
    const rings = q.rings, seg = q.segs, r0 = .5, r1 = 9000, ratio = Math.pow(r1 / r0, 1 / rings), half = 1.45, P = [], I = [];
    for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) { const a = (j / seg * 2 - 1) * half; P.push(i === 0 ? 0 : r0 * ratio ** i, Math.sin(a), -Math.cos(a)); }
    for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    this.uni = { ...waves.uniforms, uYaw: { value: new THREE.Vector2(1, 0) }, uRatio: { value: Math.max(ratio - 1, 2 * half / seg) }, uWide: { value: 1 }, tFoam: { value: null }, tTrail: { value: null }, tRefl: { value: null }, uTrail: { value: new THREE.Vector4(0, 0, 200, 0) }, uRes: { value: new THREE.Vector2(1, 1) }, uReflOn: { value: q.refl ? 1 : 0 }, uSkr: { value: new THREE.Vector4(0, 0, 1, 0) }, uSkO: { value: 0 } };
    this.mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: { ...U, ...this.uni }, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.mode = 0;
  }
  // a fan ahead of you; opened to a full circle when you look steeply down or up, so that no edge comes into view
  update(yaw, level = 1) { this.uni.uYaw.value.set(Math.cos(yaw), Math.sin(yaw)); const w = this.uni.uWide; w.value = level < (w.value > 1 ? .76 : .7) ? Math.PI / 1.45 : 1; }
}
