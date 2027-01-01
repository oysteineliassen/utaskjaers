// Measurements of the boathouse, and how light falls inside it.
export const F = 1.80, CX = 277.675, HW = 2.435, SL = .82, APEX = F + 2 + HW * SL, LOFT = F + 2.18, TERR = 1.74, DECK = 1.08; // floors and roof slope, metres above the sea
/* ---- light indoors, shared by the object shader: what comes in through each window, plus the lamps ---- */
export const GLSL = /* glsl */`
const float BF=${F.toFixed(2)};
float opn(vec3 p,vec3 n,vec3 c,vec3 wn,float A){vec3 d=c-p;float l2=dot(d,d);d/=sqrt(l2);return A*max(dot(n,d)*.86+.14,0.)*max(-dot(wn,d),0.)/(l2+A*.45);}
float lmp(vec3 p,vec3 n,vec3 c,float s){vec3 d=c-p;float l2=dot(d,d);return s*max(dot(n,d)/sqrt(l2)*.75+.25,0.)/(l2+.35);}
float gZone=2.; // which kind of place inside Atrium: 0 the walk, 1 the food hall, 2 a shop, 3 somewhere to sit
float inbox(vec2 a,vec2 lo,vec2 hi,float s){vec2 q=smoothstep(lo-s,lo+s,a)*smoothstep(hi+s,hi-s,a);return q.x*q.y;}
// the shop and the lighthouse: steady light from above, the same to the eye whatever the weather
vec3 room(vec3 a,vec3 p,vec3 n,vec3 V,float r){
  vec2 d=p.xz-uRc.xy,l=vec2(d.x*uRc.z-d.y*uRc.w,d.x*uRc.w+d.y*uRc.z);float y=p.y-uRy;vec3 R=reflect(-V,n);float F=.04+.96*pow(1.-max(dot(n,V),0.),5.),g=clamp(1.-r*1.2,0.,1.);
  if(uRoom<1.5){float k=abs(fract((l.x+6.6)/3.2+.5)-.5)*3.2;float E=.50+.42*max(n.y,0.)+.16*max(-n.y,0.);E*=.70+.30*smoothstep(0.,1.5,y);E+=.34*exp(-k*k*1.1)*(n.y*.5+.5);vec3 c=a*E*vec3(1.,.985,.95)*uIx*.98;
   if(R.y>.05&&g>.02){vec2 rl=vec2(R.x*uRc.z-R.z*uRc.w,R.x*uRc.w+R.z*uRc.z),h=l+rl*(3.2-y)/R.y;float s=.10+r*.55,q=abs(fract((h.x+6.6)/3.2+.5)-.5)*3.2;c+=uIx*F*g*(.35+2.6*smoothstep(s+.09,.02,q));}return c;}
  // the ground floor of Atrium: each place has its own rows of lamps, and the floors are polished. uRt.x: how high the ceilings are lifted at the top of the ramp
  if(uRoom>7.5){vec3 q=vec3(l.x,y,l.y),N=vec3(n.x*uRc.z-n.z*uRc.w,n.y,n.x*uRc.w+n.z*uRc.z),skl=uSH[0]*6.6+uSunCol*.05,RL=vec3(R.x*uRc.z-R.z*uRc.w,R.y,R.x*uRc.w+R.z*uRc.z);float day=0.;
   for(int i=0;i<3;i++){vec3 d=(i==0?vec3(0.,1.3,-2.9):i==1?vec3(25.6,2.,-25.6):vec3(32.1,1.3,44.5))-q;float d2=dot(d,d);day+=(max(dot(N,d)/sqrt(d2+.01),0.)*.65+.15)/(1.+d2/9.);}
   if(gZone>.5&&gZone<1.5){float k=abs(fract(q.z/2.4+.5)-.5)*2.4;vec3 W=vec3(1.,.985,.95);float E=.46+.36*max(N.y,0.)+.12*max(-N.y,0.)+.10*abs(N.z);E*=.72+.28*smoothstep(0.,1.4,y);E+=.13*exp(-k*k*1.6)*(N.y*.5+.5);vec3 c=a*(E*W*uIx+skl*day*.5);if(R.y>.05&&g>.02){vec2 h=q.xz+RL.xz*(3.5-y)/RL.y;float s=.10+r*.6,e=abs(fract(h.y/2.4+.5)-.5)*2.4;c+=uIx*F*g*(.30+1.0*smoothstep(s+.30,.0,e));}return c;}
   vec2 gs=gZone<.5?vec2(3.,2.8):gZone<2.5?vec2(2.4,2.4):vec2(3.,2.6);float hh=gZone<.5?3.25+uRt.x*smoothstep(-17.,-23.,q.z):gZone<2.5?2.95:2.7,st=gZone<.5?.62:gZone<2.5?.66:.80,am=gZone<.5?.30:gZone<2.5?.40:.25;vec3 W=gZone<.5?vec3(1.,.935,.83):gZone<2.5?vec3(1.,.955,.89):vec3(1.,.79,.53);
   vec2 g0=floor(q.xz/gs);float lam=0.;for(int i=0;i<4;i++){vec2 k=(g0+vec2(float(i&1),float(i>>1)))*gs;lam+=lmp(q+N*.04,N,vec3(k.x,hh,k.y),1.);}
   vec3 c=a*(skl*day*.8+W*(lam*st+am*(1.+.45*max(N.y,0.)))*uIx);if(g>.02){c+=W*uIx*F*g*(st*.22+am*.3);if(R.y>.08){vec2 h=q.xz+RL.xz*(hh-y)/RL.y,e=(fract(h/gs+.5)-.5)*gs;float s=.07+r*.9;c+=W*uIx*F*g*1.15*exp(-dot(e,e)/(s*s*1.7+.010));}}return c;}
  // rooms on board the ferry, in her own axes (bow toward -z). uRw: half width out to the side windows, where the front windows stand, their lower and upper edge.
  // uRt: ceiling height, strength of the lamps, what is left between them, colour (0 warm, 1 red for the night on the bridge, 2 dance floor)
  if(uRoom>6.5){y-=dot(l,uRs);l+=y*uRs;vec3 q=vec3(l.x,y,l.y),N=vec3(n.x*uRc.z-n.z*uRc.w,n.y,n.x*uRc.w+n.z*uRc.z),skl=uSH[0]*6.6+uSunCol*.05;float hw=uRw.w-uRw.z,day=0.;
   if(hw>.1){for(int i=0;i<3;i++){vec3 w=i<2?vec3(i==0?uRw.x:-uRw.x,clamp(y,uRw.z,uRw.w),q.z):vec3(clamp(q.x,-uRw.x,uRw.x),clamp(y,uRw.z,uRw.w),uRw.y);vec3 d3=w-q;float d2=dot(d3,d3);d3/=sqrt(d2+1e-3);day+=(max(dot(N,d3),0.)*.70+.16)/(1.+d2/11.);}day*=.40*hw;}
   vec3 W=uRt.w>.5&&uRt.w<1.5?vec3(1.,.16,.06):vec3(1.,.90,.76);vec2 gs=vec2(3.4,3.2),g0=floor(q.xz/gs);float lam=0.;for(int i=0;i<4;i++){vec2 k=(g0+vec2(float(i&1),float(i>>1)))*gs;lam+=lmp(q+N*.04,N,vec3(k.x,uRt.x,k.y),1.);}
   vec3 c=a*(skl*day*.9+W*(lam*uRt.y+uRt.z*(1.+.4*max(N.y,0.)))*uIx);
   if(hw>.1){vec3 S=vec3(uSunDir.x*uRc.z-uSunDir.z*uRc.w,uSunDir.y,uSunDir.x*uRc.w+uSunDir.z*uRc.z);float ns=dot(N,S);if(ns>0.&&S.y>.01){float t=abs(S.x)>1e-3?(sign(S.x)*uRw.x-q.x)/S.x:1e3,f=S.z<-1e-3?(uRw.y-q.z)/S.z:1e3;bool s=t<f;vec3 h=q+S*min(t,f);float m=smoothstep(uRw.z-.02,uRw.z+.03,h.y)*smoothstep(uRw.w+.02,uRw.w-.03,h.y),u=s?h.z:h.x;m*=smoothstep(.05,.09,abs(fract(u/1.9+.5)-.5)*1.9)*step(min(t,f),30.);c+=a*.3183*uSunCol*ns*m;}}
   if(uRt.w>1.5){for(int i=0;i<4;i++){float k=float(i),T=uTime*(.7+.13*k)+k*1.7;vec2 o=vec2(sin(T)*2.6,uRo+cos(T*.83)*2.2);float d2=dot(q.xz-o,q.xz-o);vec3 cc=.5+.5*cos(vec3(0.,2.1,4.2)+k*1.57+uTime*.4);c+=a*cc*cc*exp(-d2*1.5)*(.35+.65*max(N.y,0.))*1.5*uIx*(1.-.75*smoothstep(0.,2.,y));}}
   if(g>.02){vec3 R2=vec3(R.x*uRc.z-R.z*uRc.w,R.y,R.x*uRc.w+R.z*uRc.z);if(hw>.1){float t=abs(R2.x)>1e-3?(sign(R2.x)*uRw.x-q.x)/R2.x:1e3,f=R2.z<-1e-3?(uRw.y-q.z)/R2.z:1e3;vec3 h=q+R2*min(t,f);float s=.06+r;c+=sky(normalize(vec3(R.x,max(R.y,.05),R.z)),3.)*F*g*.6*smoothstep(uRw.z-s,uRw.z+s,h.y)*smoothstep(uRw.w+s,uRw.w-s,h.y);}c+=W*uIx*F*g*(uRt.y*.35+uRt.z*.3);}
   return c;}
  // the library: a wall of glass toward the square, and light from covers between the ribs (uRw: middle and half width of the glass, where it stands, its height)
  if(uRoom>5.5){vec3 q=vec3(l.x,y,l.y),N=vec3(n.x*uRc.z-n.z*uRc.w,n.y,n.x*uRc.w+n.z*uRc.z),skl=uSH[0]*6.6+uSunCol*.05;vec3 d3=vec3(clamp(q.x,uRw.x-uRw.y,uRw.x+uRw.y)-q.x,clamp(y,.6,uRw.w)-y,uRw.z-q.z);float d2=dot(d3,d3);d3/=sqrt(d2+1e-4);float day=(max(dot(N,d3),0.)*.62+.20)/(1.+d2/34.)*.55;
   float hi=smoothstep(0.,4.5,y),E=(.30+.30*max(N.y,0.)+.20*max(-N.y,0.)+.13*(1.-abs(N.y)))*mix(1.,.86,hi);vec3 W=vec3(1.,.935,.83);vec3 c=a*(skl*day*.85+W*E*uIx*1.02);vec3 R2=vec3(R.x*uRc.z-R.z*uRc.w,R.y,R.x*uRc.w+R.z*uRc.z);
   if(g>.02&&R2.z<-.03){vec3 h=q+R2*(uRw.z-q.z)/R2.z;float s=.05+r*1.4;c+=sky(normalize(vec3(R.x,max(R.y,.06),R.z)),3.)*F*g*.55*inbox(h.xy,vec2(uRw.x-uRw.y,.05),vec2(uRw.x+uRw.y,uRw.w),s);}
   if(g>.02&&R.y>.1)c+=W*uIx*F*g*.42;return c;}
  // the bunker and the gun shield: no daylight, only lamps in the ceiling in even rows (uRw: distance between, where they start. uRt: height, strength, what is left between them)
  if(uRoom>4.5){vec3 q=vec3(l.x,y,l.y),N=vec3(n.x*uRc.z-n.z*uRc.w,n.y,n.x*uRc.w+n.z*uRc.z),W=vec3(1.,.80,.54);q+=N*.04;vec2 g0=floor((q.xz-uRw.zw)/uRw.xy);float lam=0.;for(int i=0;i<4;i++){vec2 c=(g0+vec2(float(i&1),float(i>>1)))*uRw.xy+uRw.zw;lam+=lmp(q,N,vec3(c.x,uRt.x,c.y),uRt.y);}vec3 c=a*W*(lam*1.15+uRt.z*(1.+.5*max(N.y,0.)))*uIx;c+=W*F*g*uIx*(.10+.5*lam);
   if(R.y>.05&&g>.05){vec2 rl=vec2(R.x*uRc.z-R.z*uRc.w,R.x*uRc.w+R.z*uRc.z),h=q.xz+rl*(uRt.x-y)/R.y;vec2 e=(fract((h-uRw.zw)/uRw.xy+.5)-.5)*uRw.xy;float s=.08+r*.7;c+=W*uIx*F*g*2.2*exp(-dot(e,e)/(s*s));}return c;}
  // towers with windows one above the other (uRw: first window, distance between, how many, radius. uRt: middle, windows round, angle), and the living room at Grønningen
  if(uRoom>2.5){vec3 q=vec3(l.x,y,l.y),N=vec3(n.x*uRc.z-n.z*uRc.w,n.y,n.x*uRc.w+n.z*uRc.z),skl=uSH[0]*6.6+uSunCol*.04;float day=0.,lam=0.;vec3 warm=vec3(1.,.74,.46);q+=N*.04;
   if(uRoom>3.5&&l.x>-3.3){day=opn(q,N,vec3(3.4,1.65,4.55),vec3(0,0,-1),1.2)+opn(q,N,vec3(0.,1.65,4.55),vec3(0,0,-1),1.2)+opn(q,N,vec3(3.4,1.65,-4.55),vec3(0,0,1),1.2)+opn(q,N,vec3(5.55,1.65,-2.6),vec3(-1,0,0),1.2)+opn(q,N,vec3(5.55,1.65,2.6),vec3(-1,0,0),1.2)+.045;
    lam=lmp(q,N,vec3(2.7,1.66,2.65),1.0)+lmp(q,N,vec3(-2.42,.5,3.3),.42)+lmp(q,N,vec3(-2.6,2.3,-1.4),.35)+.05;warm=vec3(1.,.62,.32);}
   else if(y>uRo){day=.12+.16*max(N.y,0.)+.10*max(dot(n,uSunDir),0.);lam=lmp(q,N,vec3(uRt.x,uRo+1.2,uRt.y),.4)+.03;}
   else{vec3 p=q-vec3(uRt.x,0.,uRt.y);float k=clamp(floor((y-uRw.x)/uRw.y+.5),0.,uRw.z-1.);for(int i=0;i<2;i++){float kk=clamp(k+(i==0?0.:(y>uRw.x+k*uRw.y?1.:-1.)),0.,uRw.z-1.);for(int j=0;j<3;j++){if(float(j)>uRt.z-.5)break;float a=uRt.w+float(j)*1.5708;vec3 w=vec3(sin(a),0.,-cos(a));day+=opn(p,N,w*(uRw.w+.12)+vec3(0.,uRw.x+kk*uRw.y,0.),-w,.42)*(i==0||kk!=k?1.:0.);}}
    day+=.045;float sp=uRt.z>1.5?uRw.y:uRw.y*2.,h=uRw.x+.55+floor(max(y-uRw.x+1.4,0.)/sp)*sp,a=uRt.z>1.5?2.4:uRt.w+1.1;lam=lmp(p,N,vec3(sin(a)*uRw.w*.8,h,-cos(a)*uRw.w*.8),.95)+lmp(p,N,vec3(sin(a)*uRw.w*.8,h-sp,-cos(a)*uRw.w*.8),.95)+.07;}
   vec3 c=a*(skl*day*(uRoom>3.5&&l.x<=-3.3?.55:.80)+warm*(lam*(uRoom>3.5&&l.x<=-3.3?.85:1.25)+.055+.06*max(N.y,0.)+.05*max(N.x*.6+N.z*.8,0.))*uIx*(.95+.2*uLamp));vec3 R2=reflect(-V,n);c+=F*g*(sky(normalize(vec3(R2.x,max(R2.y,.06),R2.z)),4.)*.18*day+warm*uIx*.05);return c;}
  vec3 L=vec3(0.,2.42,0.)-vec3(l.x,y,l.y);float q=dot(L,L);float E=1.5*(max(dot(n,L)/sqrt(q),0.)*.75+.25)/(q+.75)+.10;return a*E*vec3(1.,.80,.55)*uIx+F*g*.05*uIx*vec3(1.,.8,.55);}
vec3 indoor(vec3 a,vec3 p,vec3 n,vec3 V,float r){
  if(uRoom>.5)return room(a,p,n,V,r);
  vec3 q=p+n*.05,skl=uSH[0]*6.6+uSunCol*.04,warm=vec3(1.,.60,.29);float day=0.,lam=0.,on=max(uLamp,.0),amb=1.;
  bool wing=q.z>630.73,bath=wing&&q.x>277.22&&q.z>631.93,hall=wing&&!bath&&q.x>276.45&&q.z<631.93,bunk=wing&&!bath&&!hall,bed=!wing&&q.z>628.25&&q.x>277.40&&q.y<BF+2.1;
  vec3 sun=vec3(0);
  if(bed){day=opn(q,n,vec3(279.44,BF+1.47,630.72),vec3(0,0,-1),.50)*1.5+.035;lam=lmp(q,n,vec3(279.85,BF+1.2,629.86),.55)+.05;on=max(on,.22);
    if(uSunDir.z>.02&&dot(n,uSunDir)>0.){vec3 h=q+uSunDir*(630.70-q.z)/uSunDir.z;sun=uSunCol*dot(n,uSunDir)*inbox(h.xy,vec2(279.26,BF+.94),vec2(279.62,BF+2.01),.03);}}
  else if(hall){lam=lmp(q,n,vec3(277.6,BF+2.05,631.4),.8)+.10;on=max(on,.62);day=.03;}
  else if(bunk){lam=lmp(q,n,vec3(275.42,BF+1.95,631.05),.45)+lmp(q,n,vec3(276.6,BF+2.0,632.7),.40)+.05;on=max(on,.55);day=.02;}
  else if(bath){lam=lmp(q,n,vec3(277.95,BF+2.0,632.7),.75)+.14;on=max(on,.62);day=opn(q,n,vec3(278.62,BF+1.47,632.19),vec3(-1,0,0),.28)*1.4+.03;warm=vec3(1.,.80,.58);}
  else{bool up=q.y>BF+2.1&&q.z>628.2;float und=(!up&&q.z>628.25)?1.:0.;
    day=opn(q,n,vec3(276.02,BF+1.37,625.22),vec3(0,0,1),1.19)+opn(q,n,vec3(277.65,BF+1.08,625.22),vec3(0,0,1),2.35)+opn(q,n,vec3(279.24,BF+1.37,625.22),vec3(0,0,1),1.15);day*=1.-und*.25;
    day+=(opn(q,n,vec3(280.18,BF+1.63,626.38),vec3(-1,0,0),.33)+opn(q,n,vec3(280.18,BF+1.63,627.38),vec3(-1,0,0),.33))*.45;
    if(und<.5){day+=opn(q,n,vec3(278.60,5.04,629.4),vec3(-.634,-.773,0),.55)*1.8;
      if(uSunDir.x*.634+uSunDir.y*.773>.03&&dot(n,uSunDir)>0.){float t=(4.481-dot(q-vec3(277.675,0.,0.),vec3(.634,.773,0.)))/dot(uSunDir,vec3(.634,.773,0.));vec3 h=q+uSunDir*t;if(t>0.)sun=uSunCol*dot(n,uSunDir)*inbox(vec2(h.x,h.z),vec2(278.32,629.07),vec2(278.87,629.73),.03);}}
    day+=.032+.03*step(BF+2.,q.y);lam=(lmp(q,n,vec3(278.55,BF+1.44,626.55),.85)+lmp(q,n,vec3(276.9,BF+2.9,627.0),.55))*(1.-.65*und)+lmp(q,n,vec3(276.23,BF+1.86,629.5),.65)*(up?0.:.35+.65*und)+(up?lmp(q,n,vec3(276.4,BF+2.75,630.45),.25)+lmp(q,n,vec3(278.9,BF+2.75,630.45),.25):0.)+.035;}
  vec3 L=skl*day+warm*lam*on*2.7+sun*1.0; vec3 c=a*L*.3183;
  // the bright windows mirrored in floor, worktop and paint
  vec3 R=reflect(-V,n);float F0=.04+.96*pow(1.-max(dot(n,V),0.),5.);float g=clamp(1.-r*1.25,0.,1.);if(!wing&&!bed&&g>.02&&R.z<-.05){vec3 h=q+R*(625.22-q.z)/R.z;float s=.02+r*.45;float w=inbox(h.xy,vec2(276.98,BF+.18),vec2(278.32,BF+1.97),s)+inbox(h.xy,vec2(275.58,BF+.78),vec2(276.47,BF+1.97),s)+inbox(h.xy,vec2(278.81,BF+.78),vec2(279.67,BF+1.97),s);c+=sky(normalize(vec3(R.x,max(R.y,.06),R.z)),2.)*F0*g*w;}
  return c;}
`;
