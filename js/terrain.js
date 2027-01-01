import * as THREE from 'three';
import { VPRE, COMMON, HEIGHT, U, WORLD } from './glsl.js';
import { Land } from './land.js';
const DET = /* glsl */`
uniform sampler2D tRockN;
float rockH(vec2 p,float s){float l=log2(max(s*1024./26.,1.));float a=textureLod(tRockN,p/26.,l).b-.5;float b=textureLod(tRockN,(p*mat2(.8,-.6,.6,.8))/61.,max(l-1.2,0.)).b-.5;return a*1.15+b*2.1;}
`;
const VS = VPRE + HEIGHT + DET + /* glsl */`
in vec2 position; uniform vec4 uOrg; uniform vec3 uFine; uniform float uHalf,uNr; out vec3 vW,vR;
void main(){
  float s=uOrg.z; vec2 w=uOrg.xy+position*s; vec2 d=abs(w-uCam.xz)/(uHalf*s); float a=clamp((max(d.x,d.y)-.70)/.20,0.,1.); vec2 odd=fract(position*.5)*2.; w-=odd*s*a*sign(position+.5)*0.+odd*s*a;
  vec2 lo=uMO.xy,hi=lo+WS; vec2 cu=clamp(w,lo+3.,hi-3.); float h=hgt(cu); vec3 nb=nTex(cu,s); vec4 m=mTex(cu,s); float urb=mix(lTex(cu,s).b,smoothstep(.72,.9,m.b),uDet); float lawn=uDet*smoothstep(.12,.4,m.b);
  float keep=(1.-urb)*smoothstep(-3.,.3,h)*(1.-.75*m.g); vec3 rd=roadT(cu,s);keep*=1.-smoothstep(-2.4,-.5,max(rd.x,rd.y));float dt=rockH(cu,s)*keep*mix(.62,.18+.34*smoothstep(.90,.66,nb.y),uDet)*(1.-lawn)*smoothstep(-.2,2.2,h); dt*=1.-uNr*.92*smoothstep(48.,9.,length(cu-uCam.xz)); // ground under the wheels lies where the wheels think it is
  vec3 q=vec3(w.x,h,w.y)+nb*dt; if(s<1.2)q.y+=.085*smoothstep(-.2,.2,rd.y)*smoothstep(.0,-.25,rd.x)*step(-3.2,rd.x);
  float inland=smoothstep(.72,.95,m.b)*(1.-uDet); q.y+=m.r*inland*(6.+3.5*(textureLod(tRockN,cu/47.,3.).b-.5));
  // outside the map: hills to the north, open sea to the south
  vec2 ov=max(lo-w,w-hi); float od=max(max(ov.x,ov.y),0.); if(od>0.){float land=step(1.5,h);q.y=mix(h-od*.05,h+(1.-uDet)*(min(od*.03,26.)*(.6+.8*textureLod(tRockN,w/2600.,4.).b)+12.*(textureLod(tRockN,w/900.,4.).b-.5)),land);if((w.y>hi.y&&uDet<.5)||land<.5)q.y=min(q.y,-6.);}
  // hide the coarse level under the finer one
  vec2 f=abs(w-uFine.xy); if(uFine.z>0.&&max(f.x,f.y)<uFine.z-s*.6)q.y-=2.5+s*.8;
  float far=length(w-uCam.xz); q.y+=uDet*m.r*smoothstep(uTF*.62,uTF*.98,far)*(4.5+5.*(textureLod(tRockN,cu/47.,2.).b-.4)); q.y-=far*far*3.2e-7;
  vW=q;vR=q-uCam;gl_Position=sted(q);
}`;
// heights handed over ready made (land.js): [height, height at the even neighbour, grain of the rock, forest far off]
const VS1 = /* glsl */`precision highp float;
uniform mat4 projectionMatrix,viewMatrix; uniform vec3 cameraPosition; vec4 sted(vec3 w){return projectionMatrix*vec4(mat3(viewMatrix)*(w-cameraPosition),1.);} uniform vec3 uCam; uniform float uTF,uDet,uHalf,uNr; uniform vec4 uOrg; uniform vec3 uFine; in vec2 position; in vec4 aY; out vec3 vW,vR;
void main(){ float s=uOrg.z; vec2 w=uOrg.xy+position*s; vec2 d=abs(w-uCam.xz)/(uHalf*s); float a=clamp((max(d.x,d.y)-.70)/.20,0.,1.); w-=fract(position*.5)*2.*s*a;
  vec3 q=vec3(w.x,mix(aY.x+aY.z*(1.-uNr*.92*smoothstep(48.,9.,length(w-uCam.xz))),aY.y,a),w.y);
  vec2 f=abs(w-uFine.xy); if(uFine.z>0.&&max(f.x,f.y)<uFine.z-s*.6)q.y-=2.5+s*.8;
  float far=length(w-uCam.xz); q.y+=uDet*aY.w*smoothstep(uTF*.62,uTF*.98,far); q.y-=far*far*3.2e-7; vW=q; vR=q-uCam; gl_Position=sted(q); }`;
const FS = COMMON + DET + /* glsl */`
in vec3 vW,vR; out vec4 o; uniform sampler2D tRock,tHeath; uniform float uQ,uClip;
float swA(vec2 p){return uAmp*.42;}
bool hull(vec3 p){if(uTy.z<.5)return false;for(int i=0;i<2;i++){vec2 d=p.xz-uTn[i].xy;float a=dot(d,uTn[i].zw),u=abs(dot(d,vec2(-uTn[i].w,uTn[i].z)));if(a>-1.2&&a<16.&&u<2.95&&p.y<(i==0?uTy.x:uTy.y)+6.8-u*u*.20)return true;}return false;}
void main(){
  if(vW.y<-1.6&&uUw.x<.5||vW.y<uClip||(uCut.z>0.&&vW.y>uCut.w&&distance(vW.xz,uCut.xy)<uCut.z)||(uCut.z<0.&&vW.y>uCut.w&&dot(vW.xz-uHus.xy,uHus.zw)<0.&&distance(vW.xz,uHus.xy)<45.)||hull(vW)||kas(vW))discard;
  vec2 cu=clamp(vW.xz,uMO.xy+3.,uMO.xy+WS-3.); vec2 fx=dFdx(vR.xz),fy=dFdy(vR.xz); float px=sqrt(max(dot(fx,fx),dot(fy,fy))); vec3 V=uCam-vW; float dist=length(V); V/=dist;
  vec3 nb=nTex(cu,px);
  vec4 m=mTex(cu,px); vec3 L=lTex(cu,px).rgb; float ao=L.g; float urb=mix(L.b,smoothstep(.70,.86,m.b),uDet), lawn=uDet*smoothstep(.10,.34,m.b)*(1.-urb)*smoothstep(mix(.75,.10,uFV),mix(1.25,.45,uFV),vW.y); urb*=mix(1.,smoothstep(.45,.8,vW.y),uDet);
  vec3 g=normalize(cross(dFdx(vR),dFdy(vR))); if(g.y<0.)g=-g; vec3 nm=normalize(mix(nb,g,.35*smoothstep(160.,20.,dist)));
  vec3 w=pow(abs(nm),vec3(5.)); w/=w.x+w.y+w.z; w.y=min(w.y*1.2,1.);
  vec2 uy=vW.xz/26., ux=vec2(vW.z,-vW.y*1.25)/19.+.31, uz=vec2(vW.x,-vW.y*1.25)/19.+.67;
  vec3 a=vec3(0),n=vec3(0); float hh=0.;
  if(w.y>.04){vec3 t=texture(tRockN,uy).rgb,t2=texture(tRockN,uy*6.3+.2).rgb;a+=w.y*texture(tRock,uy).rgb*(.55+.9*texture(tRock,uy*5.7+.4).g);vec2 d=(t.xy-.5)*2.86+(t2.xy-.5)*1.7;n+=w.y*vec3(-d.x,0.,-d.y);hh+=w.y*t.b;}
  if(w.x>.04){vec3 t=texture(tRockN,ux).rgb,t2=texture(tRockN,ux*4.7+.2).rgb;a+=w.x*texture(tRock,ux).rgb*(.55+.9*texture(tRock,ux*5.1+.4).g);vec2 d=(t.xy-.5)*3.6+(t2.xy-.5)*2.;n+=w.x*vec3(0.,d.y,-d.x);hh+=w.x*t.b;}
  if(w.z>.04){vec3 t=texture(tRockN,uz).rgb,t2=texture(tRockN,uz*4.7+.2).rgb;a+=w.z*texture(tRock,uz).rgb*(.55+.9*texture(tRock,uz*5.1+.4).g);vec2 d=(t.xy-.5)*3.6+(t2.xy-.5)*2.;n+=w.z*vec3(-d.x,d.y,0.);hh+=w.z*t.b;}
  float nd=smoothstep(60.,8.,dist); if(nd>.01){vec2 k=w.y>.5?vW.xz:w.x>w.z?vW.zy:vW.xy;vec3 t=texture(tRockN,k*.9).rgb-.5;float c=texture(tRock,k*.62+.3).g;a*=mix(1.,.62+.95*c+t.b*.5,nd);n+=nd*.8*(w.y>.5?vec3(-t.x,0.,-t.y):w.x>w.z?vec3(0.,-t.y,-t.x):vec3(-t.x,-t.y,0.));}
  a=pow(a*1.04,vec3(2.45))*mix(vec3(1.02,1.04,1.05),vec3(.60,.63,.625),uDet); n=normalize(nm+n*.74);
  // stains: rust streaks and dark lichen running down steep faces
  float big=texture(tRockN,vW.xz/173.).b, big2=texture(tRockN,vW.xz/83.+.4).b; float st=texture(tRockN,vec2((vW.x+vW.z)*.045,vW.y*.006)).b;
  a*=mix(vec3(1.),vec3(1.12,.93,.80),sat(big*2.4-.9)); a*=mix(1.,.60,smoothstep(.50,.63,texture(tRockN,vW.xz/47.+.13).b+(hh-.5)*.35)*smoothstep(3.,8.,vW.y)); a*=mix(vec3(1.),vec3(.58,.56,.55),smoothstep(.50,.66,st)*(1.-w.y)*.8);
  // the coast's own bands: black algae at the waterline, pale scoured rock above
  float y=vW.y*(1.+.55*uDet)+((big2-.5)*1.3+(hh-.5)*.7)*(1.-.35*uDet); float sv=1.-uFV,alg=mix(smoothstep(.30,-.05,y)*.7,smoothstep(1.75,.65,y),sv), weed=smoothstep(.35,-.05,y)*sv, pale=smoothstep(1.1,2.2,y)*smoothstep(5.6,2.6,y)*sv;
  a=mix(a,a*1.18+.018,pale*mix(.6,.35,uDet)); a=mix(a,vec3(.020,.020,.018)*(.6+hh),alg*.90); a=mix(a,vec3(.040,.038,.012),weed*.7);
  float rough=mix(.86,.34,max(alg*.8,uWet*.72)); a*=mix(1.,.56,uWet*(1.-alg));
  // heather and moss settle in the hollows
  float hm=sat(m.g*mix(1.6,1.75,uDet)-.12+(.56-hh)*1.7+(big2-.5)*1.4+(.62-ao)*1.1)*smoothstep(mix(.72,.55,uDet),mix(.90,.80,uDet),nb.y)*step(mix(mix(1.8,1.0,uDet),.10,uFV),vW.y); hm=smoothstep(.32,.62,hm);
  if(hm>.01){vec3 h=pow(texture(tHeath,vW.xz/11.).rgb,vec3(2.2))*(.7+.75*texture(tHeath,vW.xz/2.9).g*1.8);if(uDet>.5){float gg=texture(tHeath,vW.zx/5.3).g;vec3 gr=mix(vec3(.050,.062,.019),vec3(.158,.150,.056),sat(gg*1.7-.1+(big-.5)))*(.6+.9*texture(tHeath,vW.xz/1.7).g)*(.52+1.45*texture(tHeath,vW.zx/.71).g);h=mix(h*1.12,gr,smoothstep(.30,.62,big2+(gg-.35)*.5+.12));}h*=mix(1.,.66,uWet);a=mix(a,h,hm);rough=mix(rough,.94,hm);n=normalize(mix(n,nb+vec3(texture(tHeath,vW.xz/2.3).g-.3,0.,texture(tHeath,vW.zx/2.3).g-.3)*.8,hm));hh=mix(hh,.55,hm*uDet);}
  float inland=smoothstep(.72,.95,m.b)*(1.-uDet); float fo=smoothstep(.12,.6,m.r+(texture(tHeath,vW.xz/29.).g-.35)*.9);
  if(fo>.01){float t1=uDet>.5?textureLod(tRockN,vW.xz/19.,5.).b:texture(tRockN,vW.xz/19.).b,t2=texture(tHeath,vW.xz/7.).g;
   if(uDet>.5){ // needles and leaves, moss in the damp, low shrubs in between
     float nr=smoothstep(34.,8.,dist),p1=textureLod(tRockN,vW.zx/31.+.2,5.2).b*1.25-.125,p2=texture(tHeath,vW.zx/23.+.3).g;vec3 q1=texture(tHeath,vW.xz/2.1).rgb;float q2=mix(.36,texture(tHeath,vW.zx/.57).g,nr),q3=texture(tHeath,vW.xz/.93+.4).g;
     vec3 li=mix(vec3(.058,.037,.020),vec3(.185,.120,.062),sat(q2*1.25+q1.g*.6-.22)),mo=mix(vec3(.040,.058,.012),vec3(.125,.155,.034),sat(q1.g*1.1+q3*.7-.18)),ly=mix(vec3(.030,.043,.015),vec3(.098,.116,.038),sat(q3*1.3+q1.r*.5-.25));
     float km=smoothstep(.46,.60,p1+(q1.g-.36)*.55),kl=smoothstep(.36,.50,p2+(q1.r-.33)*.45+(t1-.5)*.3)*(1.-km*.6); vec3 h=mix(mix(li,mo,km),ly,kl*.85)*mix(.80,1.15,sat(q2*1.6)); h*=mix(1.,.62,uWet); a=mix(a,h,fo); rough=mix(rough,.95,fo);
     n=normalize(mix(n,normalize(nb+vec3(q3-.36,0.,q1.g-.36)*1.1+vec3(q2-.36,0.,texture(tHeath,vW.xz/.57+.5).g-.36)*.9*nr),fo)); hh=mix(hh,.50+.22*(q3-.3),fo); ao=mix(ao,1.25*sqrt(ao),fo*.8);
   } else {vec3 h=mix(vec3(.020,.031,.012),vec3(.052,.066,.020),t2*1.6)*(.45+t1*1.15);a=mix(a,h,fo);rough=mix(rough,.95,fo);n=normalize(mix(n,normalize(nb+vec3(t1-.5,0.,t2-.35)*2.6*inland),fo));ao*=mix(1.,.55+.7*t1,fo);}}
  if(lawn>.01){float g1=texture(tHeath,vW.xz/3.1).g,g2=texture(tHeath,vW.zx/17.).g;vec3 g=mix(vec3(.050,.078,.016),vec3(.105,.125,.034),sat(g1*1.5+g2*.9-.35))*(.65+.9*g1)*mix(1.,1.4,uDet);g*=mix(1.,.7,uWet);float k=smoothstep(.25,.62,lawn+(g2-.35)*.8+(.5-hh)*.5);a=mix(a,g,k);rough=mix(rough,.95,k);n=normalize(mix(n,nb+vec3(g1-.3,0.,texture(tHeath,vW.xz/2.2+.4).g-.3)*.35,k));}
  if(urb>.02){float c=texture(tRock,vW.xz/7.).g;vec3 u=mix(vec3(.105,.103,.10),vec3(.30,.285,.255),uDet*smoothstep(.985,.93,m.b))*(.6+.8*c)*mix(1.,.72+.56*texture(tRock,vW.xz/1.3).g,uDet);a=mix(a,u,urb);rough=mix(rough,mix(.9,.3,uWet),urb);n=normalize(mix(n,nb,sat(urb*1.4)));}
  float snd=uFV*smoothstep(.51,.55,m.b)*smoothstep(.66,.62,m.b)*smoothstep(2.6,1.9,vW.y); if(uFV<.5&&uDet>.5&&abs(vW.x+285.)<95.&&abs(vW.z+6162.)<80.){vec2 bp=vW.xz-vec2(-322.,-6140.);snd=smoothstep(48.,43.,length(bp-vec2(77.,-36.)*clamp(dot(bp,vec2(77.,-36.))/7225.,0.,1.)))*(1.-urb)*(1.-sat(lawn*4.))*smoothstep(5.,4.,vW.y);} if(snd>.01){float s1=texture(tRock,vW.xz*.9).g,s2=texture(tRock,vW.xz*4.1).g; vec3 sc=vec3(.40,.335,.235)*(.62+.45*s1)*mix(1.,.72+.55*s2,smoothstep(.05,.01,px)); sc*=mix(.52,1.,smoothstep(.02,.34,vW.y)); a=mix(a,sc,snd); rough=mix(rough,.93,snd); n=normalize(mix(n,nb+vec3(s2-.4,0.,s1-.4)*.12,snd)); hh=mix(hh,.55,snd);}
  float far=(1.-roadW(cu))*lTex(cu,px).a; if(far>.01){a=mix(a,vec3(.062,.062,.063)*(.7+.6*texture(tRock,vW.xz/9.).g),far);rough=mix(rough,.92,far);}
  float rk=0.,wt2=0.; vec3 rd=roadT(cu,px); if(rd.x>-1.6||rd.y>-.6){
    float e=max(px*.75,.018),g1=texture(tRock,vW.xz*1.7).g,g2=texture(tRock,vW.xz*.31+.2).g,g3=texture(tRockN,vW.xz/37.).b,g4=texture(tRockN,vW.xz/9.7+.4).b,fine=smoothstep(26.,5.,dist),g5=texture(tRock,vW.xz*6.3).g;
    float R=smoothstep(-e,e,rd.x+(g2-.5)*.16),K=smoothstep(-e,e,rd.y+(g2-.5)*.06)*(1.-R),v=smoothstep(-1.25,-.1,rd.x+(g2-.5)*1.1)*(1.-R)*(1.-K);
    vec3 grv=vec3(.205,.190,.165)*(.45+1.0*g1)*mix(1.,.6+.8*g5,fine); float jo=uFV*smoothstep(.25,.75,rd.z)*smoothstep(.30,.62,m.r); grv*=1.+.38*uFV*smoothstep(.25,.75,rd.z); grv=mix(grv,mix(vec3(.098,.060,.036),vec3(.165,.112,.070),sat(g2*1.6-.25))*(.45+1.1*g1)*mix(1.,.55+.9*g5,fine),jo); a=mix(a,grv,v*.80); hh=mix(hh,.55,v);
    float gv=smoothstep(.25,.75,rd.z); vec3 as=mix(vec3(.052,.053,.056),vec3(.098,.097,.094),sat(g3*1.7-.35))*(.74+.46*g1)*mix(1.,.62+.76*g5,fine*.8);
    as*=1.-.16*smoothstep(.55,.15,abs(rd.x-.95)); as*=mix(1.,.72,smoothstep(.605,.625,texture(tRockN,vW.xz/71.+.3).b)); float ck=smoothstep(.030,.0,abs(g4-.52))*smoothstep(.52,.70,g3)*fine; as*=1.-.55*ck; as=mix(as,vec3(.150,.138,.115)*(.6+.8*g1),smoothstep(.55,.0,rd.x+(g2-.5)*.5)*.55);
    vec3 dirt=mix(grv*mix(1.,.92,1.-jo),vec3(.055,.075,.022)*(.5+g1),smoothstep(.95,1.3,rd.x+(g2-.5)*.5)*.75); as=mix(as,dirt,gv);
    vec3 side=vec3(.112,.110,.107)*(.72+.52*g1)*mix(1.,.65+.7*g5,fine*.7);float cty=uDet*smoothstep(.80,.85,m.b)*smoothstep(.97,.94,m.b);if(cty>.01){vec2 sq=vec2(vW.x+vW.z,vW.x-vW.z)*.7071;float gw=99.,gl=0.;if(uFV>.5&&abs(vW.x+2170.)<100.){vec2 A=vW.z<-20028.8?vec2(-2192.1,-20028.8):vW.z<-19911.6?vec2(-2130.4,-19911.6):vec2(-2104.9,-19873.1),e=vW.z<-20028.8?vec2(.4037,.9149):vW.z<-19911.6?vec2(.4660,.8848):vec2(.5522,.8337),w=vW.xz-A;gl=dot(w,e);gw=dot(w,vec2(e.y,-e.x));if(vW.z<-20152.||vW.z>-19838.)gw=99.;if(abs(gw)<13.)sq=vec2(gl,gw);}sq/=vec2(.60,.40);sq.x+=.5*mod(floor(sq.y),2.);vec2 se=(.5-abs(fract(sq)-.5))*vec2(.60,.40);float sj=smoothstep(.010+px*.6,.002,min(se.x,se.y))*smoothstep(.10,.02,px);side=mix(side,vec3(.205,.200,.190)*(.66+.42*g1)*mix(1.,.86+.26*hash(floor(sq)),smoothstep(.25,.06,px))*(.86+.24*g3)*(1.-.45*sj),cty);if(abs(gw)<13.){float c5=smoothstep(.02+px,.0,abs(abs(abs(gw)-2.6)-.0)-.24),c6=smoothstep(.02+px,.0,abs(fract(gl/9.)-.5)*9.-.24)*step(abs(gw),2.6),bd=max(c5,c6);side*=mix(vec3(1.),vec3(1.16,1.06,.94),step(abs(gw),2.6));vec2 cb=vec2(gl,gw)/.105;cb.x+=.5*mod(floor(cb.y),2.);vec2 ce=abs(fract(cb)-.5);float cj=smoothstep(.34,.47,max(ce.x,ce.y))*smoothstep(.05,.012,px);side=mix(side,vec3(.36,.35,.33)*(.70+.4*g1)*(1.-.45*cj)*mix(1.,.8+.4*hash(floor(cb)),smoothstep(.06,.02,px)),bd*cty*.92);}} float kb=smoothstep(.065+e*.6,.065-e*.6,abs(rd.x+.05))*smoothstep(-.55,-.25,rd.y)*(1.-gv);
    vec3 rn=vec3(0.); if(uFV>.5&&jo*gv*R>.2&&uSnow<.5){ float bred=smoothstep(1.2,2.2,rd.x),nr=smoothstep(75.,22.,dist);
      vec3 js=mix(vec3(.088,.058,.036),vec3(.205,.146,.092),sat(g3*1.5-.30+(g2-.4)*.5))*(.55+.9*g1)*mix(1.,.62+.8*g5,fine);
      if(nr>.01){vec2 gd=vec2(roadT(cu+vec2(1.25,0.),0.).x-roadT(cu-vec2(1.25,0.),0.).x,roadT(cu+vec2(0.,1.25),0.).x-roadT(cu-vec2(0.,1.25),0.).x)*.4;float gl=length(gd);gd/=max(gl,.2);float ph=(rd.x+(g4-.5)*.55+(texture(tRockN,vW.xz/4.3).b-.5)*.10)*15.7,sp=smoothstep(.12,.045,px),am=(.35+.65*smoothstep(.40,.60,texture(tRockN,vW.zx/23.).b))*mix(.45,1.,bred)*sp*nr*smoothstep(.35,.8,gl),hr=sin(ph)*.7+sin(ph*.5+1.)*.3;js*=mix(1.,.74+.42*(hr*.5+.5),am);rn=vec3(gd.x,0.,gd.y)*(-cos(ph)*.62-cos(ph*.5+1.)*.18)*am;}
      as=mix(as,js,jo*gv*mix(.55,1.,bred)); }
    float C=max(R,K); a=mix(a,as,R); a=mix(a,side,K); a=mix(a,vec3(.225,.22,.212)*(.65+.6*g1),kb*smoothstep(.35,.05,px)); C=max(C,kb);
    float pud=smoothstep(.60,.72,1.-g3+(g2-.5)*.25)*smoothstep(.35,.9,uWet)*R; a=mix(a,a*mix(1.,.50,uWet),C); rough=mix(rough,mix(mix(.90,.96,gv),.30-.24*pud,uWet*(1.-gv*.6)),C); vec3 bn=nb+vec3(g1-.42,0.,g2-.42)*.10*(1.-pud)*(1.+gv*2.); n=normalize(mix(n,normalize(bn+rn),C)); hh=mix(hh,.52,C); rk=C;
  }
  // snow: deep on the flat, blown off the steep, thin under the trees, driven and trodden down where people go
  float sn=0.; if(uSnow>.01&&uUw.x<.5){float s1=texture(tRockN,vW.xz/7.3).b,s2=texture(tRock,vW.xz*.9).g,s3=texture(tRockN,vW.xz/1.9).b;sn=smoothstep(.56,.76,nb.y+(hh-.5)*.22+(big2-.5)*.22+(s1-.5)*.10)*smoothstep(mix(.35,.06,uFV),mix(1.2,.30,uFV),vW.y+(big-.5)*.8);sn*=1.-.30*fo*smoothstep(.62,.38,s1+(s3-.5)*.5);
   float gv=smoothstep(.25,.75,rd.z),R=smoothstep(-.10,.18,rd.x+(s2-.5)*.2),K=smoothstep(-.05,.12,rd.y)*(1.-R),tk=max(smoothstep(.34,.10,abs(rd.x-.85+(s1-.5)*.25)),smoothstep(.34,.10,abs(rd.x-2.35+(s1-.5)*.25)))*R;
   float cov=mix(1.,mix(.97-.80*tk-.22*smoothstep(.45,.62,s2),.96-.16*tk,gv),R);cov=mix(cov,.94-.34*smoothstep(.52,.70,s2+(s3-.5)*.4),K);sn*=cov*uSnow;
   float pk=max(R,K);vec3 sc=snc(vW.xz)*mix(1.,.86+.10*s2,pk);sc=mix(sc,sc*vec3(.90,.87,.82),pk*(1.-gv)*.7);a=mix(a,sc,sn);rough=mix(rough,mix(.72,.50,pk),sn);
   vec3 sb=nb+vec3(s1-.5,0.,texture(tRockN,vW.zx/7.3).b-.5)*.22+vec3(s3-.5,0.,texture(tRockN,vW.zx/1.9).b-.5)*mix(.10,.20,pk)*smoothstep(60.,10.,dist)+vec3(s2-.5,0.,texture(tRock,vW.zx*.9).g-.5)*.06;n=normalize(mix(n,sb,sn));ao=mix(ao,mix(ao,1.,.45),sn);hh=mix(hh,.56,sn);wt2=sn*(1.-pk);}
  float sea=0.; if(uUw.x>.5&&vW.y<.6){ // the sea bed: sand where it lies flat, elsewhere rock with a skin of weed and pink crust
    float D=-vW.y,s1=texture(tRock,vW.xz*.9).g,s2=texture(tRock,vW.xz*.21+.3).g,s3=texture(tRockN,vW.xz/5.3).b,al=texture(tHeath,vW.xz/2.7).g,co=texture(tRockN,vW.xz/3.1+.4).b; sea=smoothstep(.6,-.2,vW.y);
    float fl=smoothstep(.88,.955,nb.y+(big2-.5)*.10+(s3-.5)*.10)*smoothstep(-.4,.9,D),rip=sin(dot(vW.xz,vec2(.82,.57))*9.+2.4*sin(vW.x*.33+vW.z*.19)+1.9*sin(vW.z*.47-vW.x*.23)+.8*sin(vW.x*1.7+1.3*sin(vW.z*1.1))+s2*1.5)*.5+.5; rip=mix(.5,rip,smoothstep(.30,.07,px));
    vec3 sa=mix(vec3(.40,.375,.31),vec3(.27,.26,.215),sat(D/16.))*(.55+.62*s1)*(.78+.32*rip)*(.75+.5*s2); sa=mix(sa,vec3(.50,.47,.40),smoothstep(.74,.80,texture(tRock,vW.xz*2.3).g)*.5*sv); sa*=mix(vec3(1.),vec3(.78,.73,.64),uFV);
    vec3 ro=mix(vec3(.062,.060,.038),vec3(.150,.132,.098),sat(hh*1.5-.2))*(.55+.95*s1); ro=mix(ro,vec3(.230,.090,.100)*(.5+s1),smoothstep(.53,.66,co)*smoothstep(1.5,6.,D)*.85*sv); ro=mix(ro,vec3(.050,.064,.018)*(.5+1.4*al),smoothstep(.32,.6,al)*smoothstep(11.,3.,D));
    a=mix(a,mix(ro,sa,fl),sea); rough=mix(rough,.92,sea); n=normalize(mix(n,normalize(nm+(n-nm)*mix(.6,.10,fl)+vec3(rip-.5,0.,(rip-.5)*.65)*.22*fl),sea)); hh=mix(hh,.58,sea*fl); }
  // the last of each wave runs up the rock, turns and drains off, with a rim of foam
  float wsh=0.; if(uDet>.5&&uUw.x<.5&&vW.y<1.5&&vW.y>-.9&&dist<240.){float A=swA(vW.xz),q=fract(brp(vW.xz,0.)),k=.45+.55*hash(vec2(floor(brp(vW.xz,0.)),floor(shz(vW.xz*.6)*2.)+3.)),up=smoothstep(.16,.40,q)*(1.-smoothstep(.40,1.,q)),L=.05+min(A*1.25,1.1)*k*.80*up*mix(1.,.30,uFV)+(hh-.5)*.22*mix(1.,.4,uFV),e=L-vW.y,in1=smoothstep(-.02,.05,e)*smoothstep(240.,150.,dist);
   float la=texture(tRockN,vW.xz*.83+uTime*vec2(.010,.006)).b*.6+texture(tRockN,vW.xz*2.9-uTime*vec2(.012,.0)).b*.5; wsh=in1*sat(smoothstep(.13,.0,e)*(.25+1.1*la)*(.5+.6*up)+smoothstep(.50,.72,la)*(.22+.55*up)*smoothstep(-.1,.3,A))*smoothstep(.03,.14,A)*mix(1.,.28,uFV);
   float wt=max(in1,smoothstep(.95,.35,(vW.y-.1)/(.12+min(A,.9)*1.0)));a=mix(a,a*.42,wt*.8);rough=mix(rough,.16,wt*.85);a=mix(a,vec3(.70,.73,.74),wsh*.92);rough=mix(rough,.8,wsh);}
  float vis=sunVisL(vW.xz-uSunDir.xz*mix(3.,.6,uDet),max(vW.y-hTex(cu),0.),px);
  // a rock face turned from the sun gets none of it, not even on the edges of its cracks
  vis*=smoothstep(-.10,.05,dot(nm,uLit));
  if(uShK.x>.01&&dist<900.)vis*=shm(vW,nb);
  vis=mix(vis,max(vis,.75),sea);
  ao*=.50+.95*sat(hh);
  // and it cannot mirror a sky that lies behind the rock itself: such a glance is turned back out along the face
  {vec3 r=reflect(-V,n);float k=dot(r,nm);if(k<.04&&dot(V,nm)>0.){n=normalize(V+normalize(r+nm*(.04-k)));ao*=mix(1.,.55,sat(-k*2.5));}}
  vec3 c=shade(a,n,V,rough,0.,clamp(ao,0.,1.2),vis); if(wt2>.2)c+=uSunCol*vis*glit(vW,V,dist)*smoothstep(.18,.38,px*130.)*.55*wt2;
  // light thrown back from the sea onto low faces
  c+=a*.3183*(uSH[0]*.45+uSunCol*.035*vis)*smoothstep(9.,0.,vW.y)*sat(1.-n.y);
  c+=a*.3183*beam(vW,n);
  o=vec4(min(haze(c,-V,dist),60.),1.);
}`;
// the same with fewer pictures at once: only the sheet round you, plain cover beyond it
const SHEET = s => s.replace(/#define MAPF[^\n]*/, `#define MAPF(N,T,I) vec4 N(vec2 p,float px){float n=float(textureSize(T,0).x);if(uMO.z<.5)return textureLod(T,wuv(p),log2(max(px*n/WS.x,1.)));return mix(I,textureLod(T,tuv(p),log2(max(px*n/uGr.x,1.))),winW(p));}`).replace('MAPF(nTx,tNormal,iNormal)', 'MAPF(nTx,tNormal,vec4(.5,.5,0.,0.))').replace('MAPF(lTex,tLight,iLight)', 'MAPF(lTex,tLight,vec4(0.,1.,0.,0.))').replace('MAPF(mTex,tMats,iMats)', 'MAPF(mTex,tMats,vec4(0.,.55,.15,0.))');
const LEAN = s => SHEET(s).replace('float swA(vec2 p){return uAmp*.42;}', 'float swA(vec2 p){return texture(tSea,wuv(p)).r*1.6*uAmp;}').replace(/float hTex\(vec2 p\)\{[^\n]*/, 'float hTex(vec2 p){return 9e3;}' /* the ground is never above itself: a low figure here lit it as if it hung in the air, with no shadow */);
// and the plainest of all, should everything else fail: rock, heath, grass and shade, and of maps only two, so that roads and towns are still there
const FS3 = SHEET(COMMON) + /* glsl */`
in vec3 vW,vR; out vec4 o; uniform float uClip;
bool hull(vec3 p){if(uTy.z<.5)return false;for(int i=0;i<2;i++){vec2 d=p.xz-uTn[i].xy;float a=dot(d,uTn[i].zw),u=abs(dot(d,vec2(-uTn[i].w,uTn[i].z)));if(a>-1.2&&a<16.&&u<2.95&&p.y<(i==0?uTy.x:uTy.y)+6.8-u*u*.20)return true;}return false;}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);}
void main(){ if(vW.y<-1.6&&uUw.x<.5||vW.y<uClip||(uCut.z>0.&&vW.y>uCut.w&&distance(vW.xz,uCut.xy)<uCut.z)||(uCut.z<0.&&vW.y>uCut.w&&dot(vW.xz-uHus.xy,uHus.zw)<0.&&distance(vW.xz,uHus.xy)<45.)||hull(vW)||kas(vW))discard; vec3 V=uCam-vW;float d=length(V);V/=d;vec2 fx=dFdx(vR.xz),fy=dFdy(vR.xz);float px=sqrt(max(dot(fx,fx),dot(fy,fy)));vec3 n=normalize(cross(dFdx(vR),dFdy(vR)));if(n.y<0.)n=-n;
  float n1=mix(.5,vn(vW.xz*4.3),smoothstep(.25,.05,px)),n2=mix(.5,vn(vW.xz*.83+7.),smoothstep(1.2,.3,px)),n3=vn(vW.xz*.11+3.),g=n1*.18+n2*.20+n3*.12;
  vec2 cu=clamp(vW.xz,uMO.xy+3.,uMO.xy+WS-3.);vec4 m=mTex(cu,px);float urb=uDet*smoothstep(.70,.86,m.b)*smoothstep(.45,.8,vW.y),lawn=uDet*smoothstep(.10,.34,m.b)*(1.-urb)*smoothstep(.4,1.2,vW.y);
  float he=smoothstep(.80,.93,n.y+g*.12)*smoothstep(1.2,3.,vW.y);vec3 a=mix(vec3(.30,.29,.28)*(.7+g),mix(vec3(.075,.090,.030),vec3(.13,.115,.055),n3*.7+g*.6)*(.75+g),he);
  a=mix(a,mix(mix(vec3(.070,.046,.026),vec3(.165,.108,.058),n1*.7+n2*.4),mix(vec3(.040,.058,.014),vec3(.112,.138,.034),n1*.6+n2*.5),smoothstep(.40,.62,n3+(n2-.5)*.35))*(.75+g*.7),uDet*smoothstep(.12,.6,m.r)); a=mix(a,mix(vec3(.060,.092,.020),vec3(.112,.135,.038),n3*.6+n2*.4)*(.8+.5*n1),lawn); a=mix(a,mix(vec3(.105,.103,.10),vec3(.27,.26,.235),smoothstep(.985,.93,m.b))*(.72+g*1.1),urb);
  float snd=uFV*smoothstep(.51,.55,m.b)*smoothstep(.66,.62,m.b)*smoothstep(2.6,1.9,vW.y);if(uFV<.5&&uDet>.5&&abs(vW.x+285.)<95.&&abs(vW.z+6162.)<80.){vec2 bp=vW.xz-vec2(-322.,-6140.);snd=smoothstep(48.,43.,length(bp-vec2(77.,-36.)*clamp(dot(bp,vec2(77.,-36.))/7225.,0.,1.)))*(1.-urb)*(1.-sat(lawn*4.))*smoothstep(5.,4.,vW.y);}
  a=mix(a,vec3(.03),smoothstep(1.1,.3,vW.y)*(1.-urb)*(1.-snd));a=mix(a,vec3(.38,.32,.225)*(.75+g)*mix(.55,1.,smoothstep(.02,.34,vW.y)),snd);if(uUw.x>.5)a=mix(a,mix(vec3(.10,.09,.065),vec3(.27,.255,.21),smoothstep(.88,.96,n.y))*(.7+g*1.2),smoothstep(.3,-.4,vW.y));
  vec3 rd=roadT(cu,px);if(rd.x>-1.6||rd.y>-.6){float e=max(px*.75,.02),R=smoothstep(-e,e,rd.x+(n2-.5)*.14),K=smoothstep(-e,e,rd.y)*(1.-R),v=smoothstep(-1.1,-.1,rd.x+(n2-.5)*.8)*(1.-R)*(1.-K),gv=smoothstep(.25,.75,rd.z);
    vec3 grv=mix(vec3(.205,.190,.165),vec3(.135,.090,.056),uFV*gv*smoothstep(.30,.62,m.r))*(.62+g*1.2),as=mix(mix(vec3(.056,.057,.060),vec3(.090,.089,.087),n3)*(.80+g*.7),grv*.9,gv),side=vec3(.118,.116,.112)*(.78+g*.8);float cty=smoothstep(.80,.85,m.b)*smoothstep(.97,.94,m.b);
    if(cty>.01){vec2 q=vec2(vW.x+vW.z,vW.x-vW.z)*.7071/vec2(.60,.40);q.x+=.5*mod(floor(q.y),2.);vec2 se=(.5-abs(fract(q)-.5))*vec2(.60,.40);side=mix(side,vec3(.195,.185,.172)*(.75+g*.9)*(1.-.42*smoothstep(.014+px*.6,.002,min(se.x,se.y))*smoothstep(.10,.02,px)),cty);}
    float jo=uFV*gv*smoothstep(.30,.62,m.r)*step(uSnow,.5);if(jo*R>.2){vec3 js=mix(vec3(.095,.062,.038),vec3(.205,.146,.092),smoothstep(.3,.7,n3+(n2-.5)*.4))*(.72+g*1.1);float nr=smoothstep(75.,22.,d)*smoothstep(.12,.045,px);if(nr>.01){vec2 gd=vec2(roadT(cu+vec2(1.25,0.),0.).x-roadT(cu-vec2(1.25,0.),0.).x,roadT(cu+vec2(0.,1.25),0.).x-roadT(cu-vec2(0.,1.25),0.).x)*.4;float gl=length(gd);gd/=max(gl,.2);float ph=(rd.x+(vn(vW.xz*.21+1.)-.5)*.5)*15.7,am=(.35+.65*smoothstep(.35,.6,vn(vW.zx*.09+5.)))*mix(.45,1.,smoothstep(1.2,2.2,rd.x))*nr*smoothstep(.35,.8,gl),hr=sin(ph)*.7+sin(ph*.5+1.)*.3;js*=mix(1.,.74+.42*(hr*.5+.5),am);n=normalize(n+vec3(gd.x,0.,gd.y)*(-cos(ph)*.55-cos(ph*.5+1.)*.16)*am*R);}as=mix(as,js,jo);}
    a=mix(a,grv,v*.75);a=mix(a,as,R);a=mix(a,side,K);a=mix(a,vec3(.225,.22,.212),smoothstep(.065+e*.6,.065-e*.6,abs(rd.x+.05))*smoothstep(-.55,-.25,rd.y)*(1.-gv)*smoothstep(.35,.05,px));}
  a*=mix(1.,.66,uWet);
  if(uSnow>.01&&uUw.x<.5){float s=smoothstep(.60,.80,n.y+(g-.25)*.35)*smoothstep(mix(.35,.06,uFV),mix(1.2,.30,uFV),vW.y),R=smoothstep(-.10,.18,rd.x+(n2-.5)*.2),K=smoothstep(-.05,.12,rd.y)*(1.-R),gv=smoothstep(.25,.75,rd.z),tk=max(smoothstep(.34,.10,abs(rd.x-.85)),smoothstep(.34,.10,abs(rd.x-2.35)))*R;s*=mix(1.,mix(.95-.78*tk-.15*n1,.95-.15*tk,gv),R)*(1.-K*.42*n2)*uSnow;s*=1.-.28*uDet*smoothstep(.25,.7,m.r)*step(.55,n2);a=mix(a,snc(vW.xz)*mix(1.,.86,max(R,K))*(.93+g*.28),s);}
  vec3 c=a*.3183*(irr(n)+uSunCol*max(dot(n,uLit),0.))+a*.3183*beam(vW,n);o=vec4(min(haze(c,-V,d),60.),1.);}`;
export class Terrain {
  // 0: the card finds the heights. 1: the page does (land.js). 2: and fewer pictures. 3: and no maps at all
  setMode(m, e) {
    if (m === this.mode) return; this.mode = m; if (m && !this.land) { this.land = new Land(e, this); this.land.rock = this.grain; } this.group.children.forEach((o, l) => { const M = o.material; M.vertexShader = m ? VS1 : VS; M.fragmentShader = m > 2 ? FS3 : m > 1 ? LEAN(FS) : FS; M.needsUpdate = true; o.geometry = m ? this.land.L[l].g : l ? this.g1 : this.g0; }); if (m) this.land.place(e.worlds[WORLD.id], e.assets); }
  constructor(q) { this.mode = 0;
    this.group = new THREE.Group(); this.lv = []; const N = q.grid, h = N / 2; this.N = N; this.s0 = q.s0;
    const mk = hole => { const P = [], I = [], id = new Map(), v = (x, z) => { const k = x * 4096 + z; let i = id.get(k); if (i === undefined) { i = P.length / 2; P.push(x, z); id.set(k, i); } return i; };
      for (let z = -h; z < h; z++) for (let x = -h; x < h; x++) { if (hole && x >= -h / 2 + 2 && x < h / 2 - 2 && z >= -h / 2 + 2 && z < h / 2 - 2) continue; const a = v(x, z), b = v(x + 1, z), c = v(x, z + 1), d = v(x + 1, z + 1); if ((x + z) & 1) I.push(a, c, b, b, c, d); else I.push(a, c, d, a, d, b); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 2)); g.setIndex(I); return g; };
    const g0 = mk(false), g1 = mk(true); this.g0 = g0; this.g1 = g1; g0.boundingSphere = g1.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    this.shared = { tRock: { value: null }, tRockN: { value: null }, tHeath: { value: null }, uQ: { value: q.level }, uHalf: { value: h }, uClip: { value: -99 } };
    for (let l = 0; l < q.levels; l++) {
      const u = { ...U, ...this.shared, uOrg: { value: new THREE.Vector4() }, uFine: { value: new THREE.Vector3() } };
      const m = new THREE.Mesh(l ? g1 : g0, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: u, side: THREE.DoubleSide }));
      m.frustumCulled = false; m.renderOrder = 6 + l; this.group.add(m); this.lv.push(u);
    }
  }
  update(cam) {
    const h = this.N / 2; let pf = null;
    this.lv.forEach((u, l) => { const s = this.s0 * 2 ** l, g = s * 2, x = Math.round(cam.x / g) * g, z = Math.round(cam.z / g) * g; if (this.mode) { const q = this.land.L[l]; if (q.x !== x || q.z !== z || q.s !== s || q.id !== WORLD.id) this.land.move(q, x, z, s); } u.uOrg.value.set(x, z, s, 0); if (pf) u.uFine.value.set(pf[0], pf[1], pf[2]); else u.uFine.value.set(0, 0, 0); pf = [x, z, h * s]; }); if (this.mode) this.land.update();
  }
}
