// Picture chain: HDR frame -> glare -> motion blur, drops on the lens, film look.
import * as THREE from 'three';
const VS = `in vec3 position; out vec2 v; void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
const H = `precision highp float; in vec2 v; out vec4 o; uniform sampler2D t; uniform vec2 px;\n`;
export class Post {
  constructor(r, q) {
    this.r = r; this.q = q; this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.quad = new THREE.Mesh(g); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const m = (fs, u) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'precision highp float;\n' + VS, fragmentShader: H + fs, uniforms: { t: { value: null }, px: { value: new THREE.Vector2() }, ...u }, depthTest: false, depthWrite: false });
    this.down = m(`uniform float first; uniform vec2 uS,uL; vec3 s(vec2 d){vec3 c=min(texture(t,min(max(v+d*px,0.)*uS,uL)).rgb,vec3(24.));return first>.5?c/(1.+max(c.r,max(c.g,c.b))*.12):c;} void main(){vec3 c=s(vec2(0))*4.+s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1))+ (s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,-2))+s(vec2(0,2)))*.5;o=vec4(c/10.,1.);}`, { first: { value: 0 }, uS: { value: new THREE.Vector2(1, 1) }, uL: { value: new THREE.Vector2(1, 1) } });
    this.up = m(`uniform sampler2D b; uniform float k; void main(){vec3 c=texture(t,v+px*vec2(-1,-1)).rgb+texture(t,v+px*vec2(1,-1)).rgb+texture(t,v+px*vec2(-1,1)).rgb+texture(t,v+px*vec2(1,1)).rgb+2.*(texture(t,v+px*vec2(-1,0)).rgb+texture(t,v+px*vec2(1,0)).rgb+texture(t,v+px*vec2(0,1)).rgb+texture(t,v+px*vec2(0,-1)).rgb)+4.*texture(t,v).rgb;o=vec4(c/16.*k+texture(b,v).rgb,1.);}`, { b: { value: null }, k: { value: .9 } });
    this.final = m(`uniform sampler2D b,b1; uniform vec2 uS,uL,uN; vec4 T(vec2 u){return texture(t,min(max(u,0.)*uS,uL));} uniform float uGr,uExp,uT,uDrops,uVig,uSat,uFade,uAsp,uBloom; uniform mat4 uInv,uPrev; uniform vec3 uC; uniform float uMB; uniform vec2 uSun; uniform vec3 uFlare;
    float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    vec3 h3(float n){vec3 p=fract(vec3(n)*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract(vec3((p.x+p.y)*p.z,(p.x+p.z)*p.y,(p.y+p.z)*p.x));}
    vec2 beads(vec2 u,float sc,float amt,float age){vec2 q=u*sc,c=floor(q),f=fract(q)-.5;vec3 r=h3(c.x*107.45+c.y*3543.654+floor(uT*.13+h1(c)*7.)*13.);vec2 p=(r.xy-.5)*.62;vec2 d=f-p;d.y*=.86;float life=fract(uT*.13+h1(c)*7.);float rad=(.05+.24*r.z*r.z)*smoothstep(0.,.03,life)*(1.-smoothstep(.45,1.,life));float on=step(1.-amt,h1(c+9.1));float l=length(d);float m=smoothstep(rad,rad*.35,l)*on;return d/max(rad,.01)*m;}
    vec3 aces(vec3 x){const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=A*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(B*x,0.,1.);}
    void main(){
      vec2 c=v-.5; float r2=dot(c*vec2(uAsp,1.),c*vec2(uAsp,1.)); float rm=.25*(uAsp*uAsp+1.); vec2 u=.5+c*(1.-.055*(1.-r2/rm));
      vec2 drop=vec2(0);
      if(uDrops>.01){vec2 w=vec2(v.x*uAsp,v.y);drop+=beads(w+vec2(0.,uT*.004),5.5,uDrops*.26,0.)*.9;drop+=beads(w*1.+3.7,13.,uDrops*.30,0.)*.75;drop+=beads(w+9.1,31.,uDrops*.42,0.)*.5;}
      float wet=clamp(length(drop)*1.3,0.,1.); u-=drop*vec2(.030/uAsp,.030);
      vec4 s0=T(u); vec3 col=s0.rgb;
      ${q.mblur ? `
      // blur along the path each point of sea or sky took since the last frame
      if(s0.a>.5&&uMB>0.){vec4 e=uInv*vec4(u*2.-1.,1.,1.);vec3 d=normalize(e.xyz/e.w-uC);float k=d.y<-.002?min(uC.y/-d.y,4000.):4000.;vec4 q=uPrev*vec4(uC+d*k,1.);vec2 pv=q.xy/q.w*.5+.5;vec2 vel=(u-pv)*uMB;float L=length(vel*vec2(uAsp,1.));vel*=min(1.,.085/max(L,1e-5));
        float j=h1(gl_FragCoord.xy+fract(uT)*61.)-.5;vec3 a=col;float n=1.;for(int i=0;i<${q.mblur};i++){float f=(float(i)+.5+j)/float(${q.mblur})-.5;vec4 s=T(u+vel*f);a+=s.rgb*s.a;n+=s.a;}col=a/n;}` : ''}
      // edges are drawn a little crisper, since the picture is made smaller than the screen
      {vec2 px=1./uN;vec3 a=T(u+vec2(px.x,0.)).rgb,b2=T(u-vec2(px.x,0.)).rgb,c2=T(u+vec2(0.,px.y)).rgb,d=T(u-vec2(0.,px.y)).rgb,lo=min(min(a,b2),min(c2,d)),hi=max(max(a,b2),max(c2,d));col=clamp(col+(s0.rgb*4.-a-b2-c2-d)*.20*(1.-wet),min(lo,col)*.85,max(hi,col)*1.12);}
      float ca=r2*.0011*step(.5,s0.a); col.r+=.5*(T(u+c*ca*2.).r-s0.r)*(1.-min(uMB,1.)*.7); col.b+=.5*(T(u-c*ca*2.).b-s0.b)*(1.-min(uMB,1.)*.7); col=max(col,0.);
      vec3 bl=texture(b,u).rgb; col=mix(col,texture(b1,u).rgb*.9,wet*.78); col+=bl*uBloom; 
      vec2 sd=(v-uSun)*vec2(uAsp,1.); col+=uFlare*(exp(-dot(sd,sd)*5.)*.10+exp(-abs(sd.y)*26.)*exp(-abs(sd.x)*2.6)*.05);
      vec2 g=(v-(1.-uSun))*vec2(uAsp,1.); col+=uFlare*vec3(.35,.8,.7)*smoothstep(.115,.095,length(g))*.012; g=(v-mix(uSun,vec2(.5),1.42))*vec2(uAsp,1.);col+=uFlare*vec3(1.,.6,.3)*smoothstep(.05,.035,length(g))*.018;
      col*=uExp; float vg=1.-uVig*smoothstep(.12,1.05,r2*1.25); col*=vg;
      float lu=dot(col,vec3(.2126,.7152,.0722)); col=max(mix(vec3(lu),col,uSat),0.);
      col=aces(col*1.38); col=pow(col,vec3(1./2.2)); col=mix(col,col*col*(3.-2.*col),.38*smoothstep(.02,.42,col)); col+=.055*col*exp(-col*7.)*7.*.42;
      {float m=max(col.r,max(col.g,col.b)),n=min(col.r,min(col.g,col.b)),l2=dot(col,vec3(.30,.59,.11));col=clamp(mix(vec3(l2),col,1.+.30*(1.-(m-n))),0.,1.);} // dull colours are lifted most
      col+=(vec3(-.006,.004,.012))*(1.-col)*(1.-smoothstep(0.,.5,lu));
      float gr=h1(gl_FragCoord.xy+fract(uT*7.13)*113.)-.5; col+=gr*uGr*(1.-.5*clamp(lu,0.,1.));
      o=vec4(col*uFade,1.);}`, { b: { value: null }, b1: { value: null }, uS: { value: new THREE.Vector2(1, 1) }, uL: { value: new THREE.Vector2(1, 1) }, uN: { value: new THREE.Vector2(1, 1) }, uGr: { value: .026 }, uExp: { value: 1 }, uT: { value: 0 }, uDrops: { value: 0 }, uVig: { value: .32 }, uSat: { value: 1.06 }, uFade: { value: 1 }, uAsp: { value: 1 }, uBloom: { value: .06 }, uInv: { value: new THREE.Matrix4() }, uPrev: { value: new THREE.Matrix4() }, uC: { value: new THREE.Vector3() }, uMB: { value: 0 }, uSun: { value: new THREE.Vector2(9, 9) }, uFlare: { value: new THREE.Vector3() } });
    // From the size it is drawn at to the size of the screen. Every new point looks at the twelve around it, finds which way an edge runs there
    // and weighs them along it, so masts, eaves and shorelines come out as lines and not as steps. After the edge-adaptive upscaling
    // in AMD FidelityFX Super Resolution 1.0 (MIT License, (c) 2021 Advanced Micro Devices, Inc.), then a sharpening that leaves grain and hard edges alone.
    if (q.ut) { this.opp = m(`uniform vec2 uN; uniform float uT,uGr,uSk; ivec2 M; vec3 F(ivec2 p){return texelFetch(t,clamp(p,ivec2(0),M),0).rgb;} float L(vec3 c){return c.g+.5*(c.r+c.b);}
      float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      void S(inout vec2 d,inout float l,float w,float a,float b,float c,float r,float e){float x=max(abs(r-c),abs(c-b)),g=r-b;d.x+=g*w;x=clamp(abs(g)/max(x,1e-5),0.,1.);l+=x*x*w;float y=max(abs(e-c),abs(c-a)),h=e-a;d.y+=h*w;y=clamp(abs(h)/max(y,1e-5),0.,1.);l+=y*y*w;}
      vec2 D,Q; float lob,clp; void K(inout vec3 s,inout float n,vec2 o,vec3 c){vec2 v=vec2(o.x*D.x+o.y*D.y,o.y*D.x-o.x*D.y)*Q;float e=min(dot(v,v),clp),b=.4*e-1.,a=lob*e-1.;b=1.5625*b*b-.5625;float w=b*a*a;s+=c*w;n+=w;}
      void main(){M=ivec2(uN)-1;vec2 p=v*uN-.5,b0=floor(p),f=p-b0;ivec2 q=ivec2(b0);
        vec3 b=F(q+ivec2(0,-1)),c=F(q+ivec2(1,-1)),e=F(q+ivec2(-1,0)),ff=F(q),g=F(q+ivec2(1,0)),h=F(q+ivec2(2,0)),i=F(q+ivec2(-1,1)),j=F(q+ivec2(0,1)),k=F(q+ivec2(1,1)),l=F(q+ivec2(2,1)),n=F(q+ivec2(0,2)),oo=F(q+ivec2(1,2));
        float bL=L(b),cL=L(c),eL=L(e),fL=L(ff),gL=L(g),hL=L(h),iL=L(i),jL=L(j),kL=L(k),lL=L(l),nL=L(n),oL=L(oo);vec2 d=vec2(0.);float len=0.;
        S(d,len,(1.-f.x)*(1.-f.y),bL,eL,fL,gL,jL);S(d,len,f.x*(1.-f.y),cL,fL,gL,hL,kL);S(d,len,(1.-f.x)*f.y,fL,iL,jL,kL,nL);S(d,len,f.x*f.y,gL,jL,kL,lL,oL);
        float r=dot(d,d);if(r<3e-5)d=vec2(1.,0.);else d*=inversesqrt(r);len*=.5;len*=len;float st=1./max(abs(d.x),abs(d.y));D=d;Q=vec2(1.+(st-1.)*len,1.-.5*len);lob=.5-.29*len;clp=1./lob;
        vec3 s=vec3(0.);float w=0.;K(s,w,vec2(0.,-1.)-f,b);K(s,w,vec2(1.,-1.)-f,c);K(s,w,vec2(-1.,1.)-f,i);K(s,w,vec2(0.,1.)-f,j);K(s,w,-f,ff);K(s,w,vec2(-1.,0.)-f,e);K(s,w,vec2(1.,1.)-f,k);K(s,w,vec2(2.,1.)-f,l);K(s,w,vec2(2.,0.)-f,h);K(s,w,vec2(1.,0.)-f,g);K(s,w,vec2(1.,2.)-f,oo);K(s,w,vec2(0.,2.)-f,n);
        vec3 lo=min(min(ff,g),min(j,k)),hi=max(max(ff,g),max(j,k)),x=s/w;
        vec3 ro=mix(mix(b+e+g+j,c+ff+h+k,f.x),mix(ff+i+k+n,g+j+l+oo,f.x),f.y)*.25;float sp=clamp(1.-(L(hi)-L(lo))*.9,0.,1.);x=clamp(x+(x-ro)*uSk*sp,lo-.02-.06*(hi-lo),hi+.02+.06*(hi-lo));
        float lu=dot(x,vec3(.3,.59,.11));x+=(h1(gl_FragCoord.xy+fract(uT*7.13)*113.)-.5)*uGr*(1.-.5*lu);o=vec4(clamp(x,0.,1.),1.);}`, { uN: { value: new THREE.Vector2(1, 1) }, uT: { value: 0 }, uGr: { value: .020 }, uSk: { value: .45 } }); }
    this.prev = new THREE.Matrix4(); this.first = true;
  }
  // w, h: the largest it is drawn at. utW: drawn small, then built up to the canvas
  size(w, h, opp = false) {
    this.bw = w; this.bh = h; const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: true, stencilBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
    this.rt?.dispose(); this.mips?.forEach(m => { m.a.dispose(); m.b.dispose(); });
    this.rt = new THREE.WebGLRenderTarget(w, h, { ...o, samples: this.q.msaa }); this.ut?.dispose(); this.ut = opp && this.opp ? new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }) : null; this.sub(w, h); this.mips = []; let a = w, b = h; const oo = { ...o, depthBuffer: false };
    for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.mips.push({ w: a, h: b, a: new THREE.WebGLRenderTarget(a, b, oo), b: new THREE.WebGLRenderTarget(a, b, oo) }); }
  }
  // only this much of it is used from now on: nothing is made anew, so it can change from one picture to the next
  sub(w, h) { this.w = w; this.h = h; for (const t of [this.rt, this.ut]) if (t) { t.viewport.set(0, 0, w, h); t.scissor.set(0, 0, w, h); t.scissorTest = true; } this.sx = w / this.bw; this.sy = h / this.bh; this.lx = (w - .5) / this.bw; this.ly = (h - .5) / this.bh; }
  pass(m, target) { this.quad.material = m; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }
  render(cam, dt, toScreen = null) {
    const d = this.down, M = this.mips; let src = this.rt.texture, sw = this.w, sh = this.h;
    M.forEach((m, i) => { d.uniforms.t.value = src; d.uniforms.px.value.set(1 / sw, 1 / sh); d.uniforms.first.value = i ? 0 : 1; d.uniforms.uS.value.set(i ? 1 : this.sx, i ? 1 : this.sy); d.uniforms.uL.value.set(i ? 1 : this.lx, i ? 1 : this.ly); this.pass(d, m.a); src = m.a.texture; sw = m.w; sh = m.h; });
    let up = M[5].a.texture, uw = M[5].w, uh = M[5].h; const u = this.up;
    for (let i = 4; i >= 0; i--) { u.uniforms.t.value = up; u.uniforms.b.value = M[i].a.texture; u.uniforms.px.value.set(1 / uw, 1 / uh); this.pass(u, M[i].b); up = M[i].b.texture; uw = M[i].w; uh = M[i].h; }
    const f = this.final.uniforms; f.t.value = this.rt.texture; f.b.value = up; f.b1.value = M[1].a.texture; f.uAsp.value = this.w / this.h; f.uS.value.set(this.sx, this.sy); f.uL.value.set(this.lx, this.ly); f.uN.value.set(this.w, this.h);
    const vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); f.uInv.value.copy(vp).invert(); f.uPrev.value.copy(this.first ? vp : this.prev); f.uC.value.setFromMatrixPosition(cam.matrixWorld); this.prev.copy(vp); this.first = false;
    const op = this.ut && !toScreen; f.uGr.value = op ? 0 : .026; this.pass(this.final, op ? this.ut : toScreen); if (op) { const u = this.opp.uniforms; u.t.value = this.ut.texture; u.uN.value.set(this.w, this.h); u.uT.value = f.uT.value; this.pass(this.opp, null); } this.r.setRenderTarget(null);
  }
}
