// Measurements of the boathouse, and how light falls inside it.
export const F = 1.80, CX = 277.675, HW = 2.435, SL = .82, APEX = F + 2 + HW * SL, LOFT = F + 2.18, TERR = 1.74, DECK = 1.08; // floors and roof slope, metres above the sea
/* ---- light indoors, shared by the object shader: what comes in through each window, plus the lamps ---- */
export const GLSL = /* glsl */`
const float BF=${F.toFixed(2)};
float opn(vec3 p,vec3 n,vec3 c,vec3 wn,float A){vec3 d=c-p;float l2=dot(d,d);d/=sqrt(l2);return A*max(dot(n,d)*.86+.14,0.)*max(-dot(wn,d),0.)/(l2+A*.45);}
float lmp(vec3 p,vec3 n,vec3 c,float s){vec3 d=c-p;float l2=dot(d,d);return s*max(dot(n,d)/sqrt(l2)*.75+.25,0.)/(l2+.35);}
float inbox(vec2 a,vec2 lo,vec2 hi,float s){vec2 q=smoothstep(lo-s,lo+s,a)*smoothstep(hi+s,hi-s,a);return q.x*q.y;}
// the shop and the lighthouse: steady light from above, the same to the eye whatever the weather
vec3 room(vec3 a,vec3 p,vec3 n,vec3 V,float r){
  vec2 d=p.xz-uRc.xy,l=vec2(d.x*uRc.z-d.y*uRc.w,d.x*uRc.w+d.y*uRc.z);float y=p.y-uRy;vec3 R=reflect(-V,n);float F=.04+.96*pow(1.-max(dot(n,V),0.),5.),g=clamp(1.-r*1.2,0.,1.);
  if(uRoom<1.5){float k=abs(fract((l.x+6.6)/3.2+.5)-.5)*3.2;float E=.50+.42*max(n.y,0.)+.16*max(-n.y,0.);E*=.70+.30*smoothstep(0.,1.5,y);E+=.34*exp(-k*k*1.1)*(n.y*.5+.5);vec3 c=a*E*vec3(1.,.985,.95)*uIx*.98;
   if(R.y>.05&&g>.02){vec2 rl=vec2(R.x*uRc.z-R.z*uRc.w,R.x*uRc.w+R.z*uRc.z),h=l+rl*(3.2-y)/R.y;float s=.10+r*.55,q=abs(fract((h.x+6.6)/3.2+.5)-.5)*3.2;c+=uIx*F*g*(.35+2.6*smoothstep(s+.09,.02,q));}return c;}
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
