// Five creatures, five lighting models. Each is a distance field with its own way of turning light into a picture.
(function (root) {
const HEAD = `#version 300 es
precision highp float; out vec4 O; uniform vec2 uR; uniform float uT,uY;
#define PI 3.14159265
float h1(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return ns(p)*.55+ns(p*2.1)*.3+ns(p*4.3)*.15;}
mat2 ro2(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float el(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/b;}
float cap(vec3 p,vec3 a,vec3 b,float r,float s){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r,s,h);}
vec3 tone(vec3 x){return pow(clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.),vec3(.4545));}
`;
const CAM = `
void main(){vec2 uv=(gl_FragCoord.xy*2.-uR)/min(uR.x,uR.y);vec3 at=vec3(0,AT,0),ro=at+vec3(sin(uY)*D,H,cos(uY)*D),f=normalize(at-ro),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f),rd=normalize(f+(uv.x*r+uv.y*u)*Z);O=vec4(pic(ro,rd,uv),1);}`;
const NOR = `vec3 nor(vec3 p){vec2 e=vec2(1,-1)*.0018;return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}`;
const def = (at, d, h, z) => `#define AT ${at}\n#define D ${d}\n#define H ${h}\n#define Z ${z}\n`;

/* Glass: light bends on the way in, picks up colour inside, and glows from living organs. */
const glass = HEAD + def('.02', '5.', '.55', '.33') + `
vec3 env(vec3 d){float t=d.y*.5+.5;vec3 c=mix(vec3(.02,.03,.13),vec3(.09,.05,.32),t);c+=vec3(.2,.75,1.)*pow(max(dot(d,normalize(vec3(-.5,.8,.3))),0.),14.)*2.6;c+=vec3(1.,.25,.7)*pow(max(dot(d,normalize(vec3(.9,.1,-.4))),0.),7.)*1.1;c+=vec3(.1,.5,.7)*smoothstep(.02,.0,abs(fract(d.x*2.+d.y*3.)-.5)-.03)*.25*t;return c;}
float body(vec3 p){
  p.y-=.06*sin(uT*1.4);float pulse=1.+.05*sin(uT*1.4+1.);
  vec3 q=p-vec3(0,.42,0);float bell=el(q,vec3(.74*pulse,.6,.68*pulse));bell=max(bell,-el(q+vec3(0,.55,0),vec3(.62*pulse,.5,.56*pulse)));
  float a=atan(q.x,q.z),rr=length(q.xz);float d=smin(bell,el(q+vec3(0,.1,0),vec3(.36,.34,.33)),.22);
  // ruffled skirt
  float ry=-.2-.06*sin(a*9.+uT*2.);float sk=length(vec2(rr-.66*pulse-.05*sin(a*9.+uT*2.),q.y-ry))-.055;d=smin(d,sk,.12);
  // streaming arms
  float n=7.,k=floor(a/(2.*PI)*n+.5)*2.*PI/n;vec3 s=q;s.xz=ro2(-k)*s.xz;float yy=clamp(-s.y,0.,1.5);s.z-=.4-.1*yy+.1*sin(yy*5.-uT*2.4+k*2.);s.x-=.09*sin(yy*4.-uT*1.8+k*3.);float arm=length(vec2(length(s.xz),max(-s.y-1.35-.2*sin(k*5.),0.)+max(s.y,0.)))-mix(.085,.014,yy/1.5);d=smin(d,arm*.7,.1);
  // wing fins
  vec3 w=vec3(abs(q.x),q.yz);w-=vec3(.6,.05,-.05);w.xy=ro2(-.5-.25*sin(uT*1.4))*w.xy;float fin=el(w-vec3(.36,0,0),vec3(.46,.05,.26));return smin(d,fin,.12);}
vec2 map(vec3 p){return vec2(body(p),0.);}
${NOR}
float eye(vec3 p){p.y-=.06*sin(uT*1.4);return length(vec3(abs(p.x)-.25,p.y-.36,p.z-.6))-.115;}
vec3 organs(vec3 p){p.y-=.06*sin(uT*1.4);vec3 c=vec3(0);float b=.6+.4*pow(.5+.5*sin(uT*2.8),3.);c+=vec3(1.,.22,.4)*b*.3/(.02+pow(length(p-vec3(0,.46,-.05)),2.)*9.);float s=length(vec2(p.x-.06*sin(p.y*9.+uT*2.),p.z))-.02;c+=vec3(.25,1.,.85)*.012/(.004+s*s)*smoothstep(.35,.1,p.y)*smoothstep(-.9,.1,p.y)*.35;for(int i=0;i<5;i++){float a=float(i)*1.256+uT*.3;c+=vec3(1.,.85,.35)*.0025/(.0012+dot(p-vec3(cos(a)*.42,.42+.1*sin(a*2.+uT),sin(a)*.38),p-vec3(cos(a)*.42,.42+.1*sin(a*2.+uT),sin(a)*.38)));}return c;}
vec3 back(vec2 uv){vec3 c=mix(vec3(.02,.03,.12),vec3(.08,.07,.34),smoothstep(-1.,1.1,uv.y));c+=vec3(.05,.3,.5)*pow(max(0.,1.-length(uv-vec2(-.5,1.1))*.55),2.);for(int i=0;i<3;i++){float s=float(i);vec2 g=uv*(5.+s*3.)+vec2(s*4.,-uT*(.12+.05*s));vec2 c0=floor(g);float h=h2(c0+s*9.);c+=vec3(.4,.9,1.)*smoothstep(.06,.0,length(fract(g)-.2-.6*vec2(h,fract(h*7.))))*step(.72,h)*.5;}return c;}
vec3 pic(vec3 ro,vec3 rd,vec2 uv){
  vec3 c=back(uv);float t=3.3;bool hit=false;for(int i=0;i<90;i++){float d=body(ro+rd*t);if(d<.0012){hit=true;break;}t+=d*.75;if(t>7.)break;}
  float te=3.3;bool he=false;for(int i=0;i<40;i++){float d=eye(ro+rd*te);if(d<.002){he=true;break;}te+=d;if(te>7.)break;}
  if(hit){vec3 p=ro+rd*t,n=nor(p),v=-rd;float fr=.03+.97*pow(1.-max(dot(n,v),0.),4.);
    vec3 rf=env(reflect(rd,n));vec3 q=refract(rd,n,.72),g=vec3(0);float s=.03,th=0.;
    for(int i=0;i<34;i++){vec3 x=p+q*s;float d=body(x);if(d>.004&&s>.06)break;float st=max(-d*.8,.03);g+=organs(x)*st*2.2;th+=st;s+=st;}
    vec3 x=p+q*s,m=nor(x),o=refract(q,-m,1.38);if(dot(o,o)<.1)o=reflect(q,-m);
    vec3 thru=mix(env(o),back(uv+n.xy*.25),.4)*exp(-th*vec3(1.5,.45,.25));
    float bt=.55+.45*pow(.5+.5*sin(uT*2.8),3.);vec3 hc=vec3(0,.3+.06*sin(uT*1.4),.05)-p;float hd=length(hc-q*dot(hc,q));c=thru*(1.-.55*exp(-hd*hd*22.))+vec3(1.5,.12,.34)*exp(-hd*hd*90.)*(.7+bt)+vec3(1.,.2,.5)*exp(-hd*hd*16.)*.5*bt+g+vec3(.12,.5,.7)*(1.-exp(-th*1.3))*.4;c=mix(c,rf*1.6,fr);c+=vec3(.5,.95,1.)*pow(1.-max(dot(n,v),0.),2.5)*.45;c+=pow(max(dot(reflect(rd,n),normalize(vec3(-.5,.8,.5))),0.),120.)*2.5;}
  if(he&&te<t+.35){vec3 p=ro+rd*te;p.y-=.06*sin(uT*1.4);vec3 e=(vec3(abs(p.x),p.yz)-vec3(.25,.36,.6))/.115;c=mix(vec3(.01,.01,.05),vec3(.1,.35,.6),pow(max(-e.y,0.),2.));c+=smoothstep(.34,.24,length(e.xy-vec2(-.25,.38)))*1.6+smoothstep(.17,.1,length(e.xy-vec2(.32,-.3)))*.7;}
  return tone(c*1.15);}` + CAM;

/* Chrome: no colour of its own at all. Everything you see is a reflected studio, tinted by a soap-thin film. */
const chrome = HEAD + def('-.12', '5.6', '1.5', '.365') + `
vec3 env(vec3 d){float y=d.y;vec3 c=y>0.?mix(vec3(1.,.62,.42),vec3(.32,.2,.62),smoothstep(0.,.65,y)):mix(vec3(.95,.45,.4),vec3(.1,.04,.16),smoothstep(0.,-.5,y));
  c+=3.2*smoothstep(.03,.0,max(abs(d.x+.35)-.28,abs(d.y-.7)-.09))+2.4*smoothstep(.03,0.,max(abs(d.z-.5)-.35,abs(d.y-.42)-.05));c*=1.-.75*smoothstep(.05,.0,abs(y+.02));c+=vec3(.1,.7,.9)*smoothstep(.2,.0,abs(d.x-.75))*.9*step(-.3,y);return c;}
float g(vec3 p){
  float fl=sin(uT*1.7);p.y-=.1*sin(uT*1.7-1.);vec3 q=vec3(abs(p.x),p.yz);
  float w=q.x;q.y-=fl*.24*w*w-.05*w;                                        // wings beat
  float sp=smoothstep(0.,1.75,w);float d=el(q-vec3(0,0,-.1*w),vec3(1.75,.13+.12*(1.-sp),.72*(1.-.62*sp)+.05))*.6;
  d=smin(d,el(p-vec3(0,.06,.12),vec3(.4,.25,.72)),.25);
  d=smin(d,cap(q,vec3(.17,.02,.68),vec3(.27,.13+.05*fl,1.05),.09,.03),.12);  // head fins
  vec3 r=p;for(int i=0;i<4;i++){float s=float(i);vec3 a=vec3(.12*sin(s*1.2-uT*2.),.02,-.55-s*.32),b=vec3(.12*sin((s+1.)*1.2-uT*2.)*(1.+s*.4),.02+.04*s,-.87-s*.32);d=smin(d,cap(r,a,b,.09-.018*s,.072-.018*s),.08);}
  d=smin(d,cap(vec3(abs(p.x-.2*sin(4.8-uT*2.)),p.yz),vec3(0,.12,-1.85),vec3(.28,.26,-2.1),.04,.012),.1);
  for(int i=0;i<4;i++){float s=float(i),k=fract(uT*.28+s*.25);vec3 c=vec3(sin(s*2.4)*.7*(1.-.3*k),-.2-k*1.05,cos(s*2.4)*.35);d=smin(d,length(p-c)-.1*sin(k*PI)*(.7+.3*sin(s*3.)),.22*(1.-k)+.01);}   // it drips and re-forms
  return d-.012*ns(p*3.5+uT*.5);}
vec2 map(vec3 p){return vec2(g(p),0.);}
${NOR}
vec3 pic(vec3 ro,vec3 rd,vec2 uv){
  vec3 c=mix(vec3(.62,.12,.1),vec3(.75,.3,.1),smoothstep(1.,-.6,uv.y));c=mix(c,vec3(.25,.04,.2),smoothstep(.2,1.4,uv.y)*.8);c*=1.-.2*exp(-dot(uv-vec2(0,-.72),(uv-vec2(0,-.72))*vec2(2.,30.))*1.5);
  float t=2.8;bool hit=false;for(int i=0;i<110;i++){float d=g(ro+rd*t);if(d<.0015){hit=true;break;}t+=d*.7;if(t>8.5)break;}
  if(hit){vec3 p=ro+rd*t,n=nor(p),r=reflect(rd,n);float nv=max(dot(n,-rd),0.);
    vec3 e=env(r);float t2=.05;for(int i=0;i<22;i++){float d=g(p+n*.02+r*t2);if(d<.004){vec3 m=nor(p+n*.02+r*t2);e=env(reflect(r,m))*.7;break;}t2+=d;if(t2>2.)break;}
    vec3 film=.5+.5*cos(6.283*(nv*1.35+vec3(.0,.33,.62)+.25*ns(p*2.+uT*.2)));c=pow(e,vec3(1.25))*mix(vec3(.93),film*1.35,.5+.3*(1.-nv));
    vec3 q=p;q.y-=.1*sin(uT*1.7-1.);vec2 k=vec2(abs(q.x)-.19,q.y-.17);float ez=step(.45,q.z);k=ro2(.45)*k;float ey=length(k*vec2(1.,1.6))-.12;c=mix(c,vec3(.02,.0,.05),smoothstep(.022,.0,ey)*ez);c=mix(c,vec3(.55,1.8,2.),smoothstep(.0,-.02,ey+.03)*ez);c+=vec3(.1,.8,1.)*.004/(.003+max(ey,0.)*max(ey,0.)*8.)*.12*ez;}
  return tone(c*.95);}` + CAM;

/* Fur: thousands of separate strands, traced through a volume and lit root to tip. */
const fur = HEAD + def('.06', '5.2', '.5', '.345') + `
const vec3 R=vec3(.8,.74,.72);const float L=.42;
float walk;
float feet(vec3 p){vec3 q=vec3(abs(p.x)-.34,p.y+1.,p.z-.18);return smin(el(q-vec3(0,0,.1),vec3(.2,.13,.28)),cap(q,vec3(0,0,0),vec3(0,.4,-.1),.12,.14),.1);}
float hard(vec3 p){vec3 q=vec3(abs(p.x),p.yz);float d=feet(p);
  float a=.45*smoothstep(0.,1.,0.);vec3 h0=vec3(.5,.55,.1),h1a=vec3(.98,.72,.16),h2a=vec3(1.18,1.18,.26),h3=vec3(1.02,1.4,.36);d=min(d,cap(q,h0,h1a,.15,.12));d=smin(d,cap(q,h1a,h2a,.12,.075),.05);d=smin(d,cap(q,h2a,h3,.075,.02),.04);
  d=min(d,el(p-vec3(0,-.08,1.06),vec3(.23,.16,.14)));d=min(d,cap(q,vec3(.2,-.34,.98),vec3(.27,-.1,1.17),.055,.02));return d;}
float eyes(vec3 p){return length(vec3(abs(p.x)-.33,p.y-.17,p.z-.93))-.135;}
vec2 map(vec3 p){return vec2(min(hard(p),eyes(p)),0.);}
${NOR}
// Density of hair at p, and how far along the strand we are.
vec2 hair(vec3 p){
  float br=1.+.015*sin(uT*2.);vec3 q=p/(R*br);float r=length(q);float h=(r-1.)/(L/.75);if(h>1.||h<0.)return vec2(0,h);
  vec3 n=q/r;n=normalize(n+vec3(.05*sin(uT*1.6+p.y*3.)*h,h*h*.62+h*.12,-.12*h*h));                            // gravity and a little wind
  float part=smoothstep(.0,.3,length((p.xy-vec2(0,.02))*vec2(.72,1.)));                                          // parted around the face
  float a=atan(n.x,n.z),b=acos(clamp(n.y,-1.,1.));vec2 g=vec2(a*sin(b)*26.,b*30.);
  float clump=ns(vec3(a*3.2,b*4.5,2.))*.65+ns(vec3(a*7.,b*9.,5.))*.35;g+=(clump-.5)*3.2*h;
  vec2 c=floor(g),f=fract(g)-.5;float d=0.;for(int i=0;i<2;i++){vec2 o=c+(i==0?vec2(0):sign(f)*vec2(1,0));float k=h2(o);vec2 e=f-(o-c)-(vec2(k,fract(k*37.))-.5)*.6;float len=(.55+.45*k)*(.62+.6*clump);float front=smoothstep(.55,1.,n.z)*(1.-part);len*=1.-.75*front;if(h<len){float w=.42*(1.-h/len)+.06;d+=smoothstep(w,w*.35,length(e));}}
  return vec2(clamp(d,0.,1.),h);}
vec3 pic(vec3 ro,vec3 rd,vec2 uv){
  vec3 c=mix(vec3(1.,.78,.2),vec3(1.,.63,.16),smoothstep(.9,-.9,uv.y));c=mix(c,vec3(1.,.9,.5),smoothstep(1.1,.0,length(uv-vec2(-.2,.25)))*.7);c=mix(c,vec3(.96,.5,.12),smoothstep(-.52,-.62,uv.y));c*=1.-.45*exp(-dot((uv-vec2(.03,-.66))*vec2(1.3,7.),(uv-vec2(.03,-.66))*vec2(1.3,7.))*1.3);
  vec3 sun=normalize(vec3(-.5,.8,.55));float t=3.2,th=9.;for(int i=0;i<80;i++){float d=map(ro+rd*t).x;if(d<.002){th=t;break;}t+=d*.9;if(t>7.)break;}
  vec3 sc=c;if(th<8.){vec3 p=ro+rd*th,n=nor(p);if(eyes(p)<.01){vec3 e=(vec3(abs(p.x),p.yz)-vec3(.33,.17,.93))/.135;sc=mix(vec3(.02,.01,.02),vec3(.45,.2,.08),smoothstep(.2,-.9,e.y)*.8);sc+=smoothstep(.36,.26,length(e.xy-vec2(-.25,.4)))*1.5+smoothstep(.18,.1,length(e.xy-vec2(.3,-.35)))*.6;}
    else{bool ho=p.y>.4,no=p.z>1.0&&p.y>-.25;vec3 b=ho?mix(vec3(.35,.2,.14),vec3(.95,.86,.66),smoothstep(.6,1.4,p.y))*(.8+.2*sin((p.y+abs(p.x))*60.)):no?vec3(.95,.36,.42):p.y<-.6?vec3(.25,.12,.3):vec3(.98,.93,.82);float nl=max(dot(n,sun),0.);sc=b*(vec3(1.6,1.45,1.2)*nl+vec3(.4,.36,.5)*(n.y*.5+.6))+pow(max(dot(reflect(rd,n),sun),0.),30.)*.5;}}
  // March the coat.
  vec3 o=ro/(R+L),d=rd/(R+L);float A=dot(d,d),B=dot(o,d),C=dot(o,o)-1.05,disc=B*B-A*C;float al=0.;vec3 ac=vec3(0);
  if(disc>0.){float s=(-B-sqrt(disc))/A,e=min((-B+sqrt(disc))/A,th),st=.019;s+=st*h2(gl_FragCoord.xy);for(int i=0;i<72;i++){if(s>e||al>.97)break;vec3 p=ro+rd*s;if(length(p/R)<1.){vec3 n=normalize(p/R);vec3 k=vec3(.06,.03,.12);ac+=(1.-al)*k;al=1.;break;}vec2 q=hair(p);if(q.x>.02){vec3 n=normalize(p/(R*R));float sh=.3+.7*q.y;float nl=max(dot(n,sun)*.6+.4,0.);float band=smoothstep(-.7,.75,p.y+.25*sin(p.x*3.));vec3 k=mix(vec3(.05,.42,.5),vec3(.42,.12,.55),band);k=mix(k,mix(vec3(.3,.95,.8),vec3(1.,.5,.62),band),pow(q.y,1.4));vec3 lit=k*(vec3(1.75,1.6,1.35)*nl+vec3(.32,.3,.48))*sh;lit+=pow(1.-max(dot(n,-rd),0.),3.)*k*.9*q.y;float a=q.x*.62;ac+=(1.-al)*a*lit;al+=(1.-al)*a;}s+=st;}}
  c=mix(sc,c,step(8.,th));c=ac+(1.-al)*c;return tone(c*.95);}` + CAM;

/* Comic: light in three flat steps, ink lines, and printed dots in the shade. */
const comic = HEAD + def('-.12', '6.', '1.5', '.31') + `
float leg(vec3 p,vec3 a){return smin(cap(p,a,a+vec3(.1,-.42,.04),.24,.19),el(p-a-vec3(.12,-.48,.12),vec3(.23,.12,.28)),.1);}
vec2 map(vec3 p){
  float br=.02*sin(uT*2.2);vec3 q=vec3(abs(p.x),p.yz);
  float d=el(p-vec3(0,-.02+br,-.2),vec3(.78,.5,1.));d=smin(d,leg(q,vec3(.5,-.18,.42)),.1);d=smin(d,leg(q,vec3(.52,-.18,-.72)),.1);
  float nod=.05*sin(uT*2.2-.6);vec3 h=p-vec3(0,.02+nod,.98);d=smin(d,el(h,vec3(.46,.36,.44)),.12);d=smin(d,el(h-vec3(0,-.12,.3),vec3(.34,.2,.26)),.1);
  float sw=sin(uT*1.6)*.35;d=smin(d,cap(p,vec3(0,-.02,-1.),vec3(sw*.5,.12,-1.55),.27,.15),.15);d=smin(d,cap(p,vec3(sw*.5,.12,-1.55),vec3(sw,.42,-1.9),.15,.12),.08);
  vec2 r=vec2(d,1.);
  // rock plates down the back
  float pl=9.;for(int i=0;i<4;i++){float s=float(i),z=.42-s*.42;float w=.42+.14*sin(s*1.3+.6);vec3 a=vec3(0,.37+br+.08*sin(s*1.05+.3),z);pl=min(pl,max(el(p-a,vec3(w,.22,.26)),-p.y+.12)-.015);vec3 b=vec3(.5,.2+br,z-.05);pl=min(pl,el(q-b,vec3(.2,.17,.2)));pl=min(pl,cap(q,vec3(.24,.48+br,z),vec3(.3,.78+br-.05*s,z-.12),.1,.015));}
  pl=min(pl,el(h-vec3(0,.24,-.02),vec3(.36,.13,.3)));pl=min(pl,cap(vec3(abs(h.x),h.yz),vec3(.3,.24,-.08),vec3(.58,.5,-.22),.12,.02));pl=min(pl,cap(h,vec3(0,.02,.52),vec3(0,.3,.66),.09,.015));
  if(pl<r.x)r=vec2(pl,2.);
  float cl=el(p-vec3(sw,.5,-1.98),vec3(.26,.24,.26));if(cl<r.x)r=vec2(cl,2.);
  return r;}
${NOR}
float eyeM(vec3 p){float nod=.05*sin(uT*2.2-.6);vec3 h=p-vec3(0,.02+nod,.98);return length(vec3(abs(h.x)-.23,h.y-.05,h.z-.33))-.135;}
float fire(vec2 q,float s){q.x+=(ns(vec3(q.x*3.,q.y*3.-uT*3.,s))-.5)*.25*(q.y+.3);return length(q*vec2(1.5,1.)-vec2(0,.12))-.2*(1.-q.y*.9);}
vec3 pic(vec3 ro,vec3 rd,vec2 uv){
  float an=atan(uv.y+.05,uv.x);vec3 c=mix(vec3(.12,.75,.78),vec3(.2,.85,.84),step(.5,fract(an*3.82+uT*.02)));float dt=length(fract((ro2(.6)*gl_FragCoord.xy)/uR.y*46.)-.5);c=mix(c,vec3(.06,.6,.68),smoothstep(.04,-.02,dt-.42*smoothstep(.35,1.35,length(uv))));
  vec3 g=ro+rd*(-(ro.y+.78)/rd.y);if(rd.y<0.&&length(g.xz*vec2(1.,.62)+vec2(0,.2))<1.12)c=vec3(.05,.33,.44);
  float t=3.4,edge=9.;vec2 m;bool hit=false;for(int i=0;i<110;i++){m=map(ro+rd*t);float e=eyeM(ro+rd*t);if(e<m.x)m=vec2(e,3.);if(m.x<.0018){hit=true;break;}edge=min(edge,m.x/t);t+=m.x*.8;if(t>9.)break;}
  vec3 ink=vec3(.09,.03,.1);
  // tail flame, drawn flat like a comic
  float sw=sin(uT*1.6)*.35;vec3 fp=vec3(sw,.62,-1.98),dq=fp-ro;vec3 f=normalize(vec3(0,AT,0)-ro),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);float dz=dot(dq,f);vec2 fs=uv-vec2(dot(dq,r),dot(dq,u))/dz/Z;fs*=.72;float fl=fire(fs*1.35,1.);
  bool ff=!hit||t>dz-.1;
  if(!hit){if(edge<.0052)c=ink;}
  else{vec3 p=ro+rd*t,n=m.y>2.5?normalize(p-vec3(sign(p.x)*.23,.07+.05*sin(uT*2.2-.6),1.31)):nor(p),l=normalize(vec3(-.55,.85,.5));float nl=dot(n,l);
    float s=.03;float sh=1.;for(int i=0;i<16;i++){float d=map(p+n*.03+l*s).x;if(d<.004){sh=0.;break;}s+=max(d,.04);if(s>2.)break;}nl=min(nl,sh>.5?1.:.05);
    vec3 a,b,h;if(m.y<1.5){a=vec3(.99,.42,.2);b=vec3(.72,.16,.24);h=vec3(1.,.72,.36);float bl=smoothstep(-.1,-.14,n.y+.3-n.z*.12);if(bl>.5){a=vec3(1.,.82,.5);b=vec3(.88,.5,.32);h=a;}}else{a=vec3(.36,.29,.44);b=vec3(.19,.13,.28);h=vec3(.62,.55,.7);}
    c=nl>.72?h:nl>.2?a:b;float ht=length(fract((ro2(.78)*gl_FragCoord.xy)/uR.y*62.)-.5);if(nl>.0&&nl<=.34)c=mix(c,b,smoothstep(.05,-.03,ht-.62*(1.-smoothstep(.05,.36,nl))));
    if(m.y>1.5&&m.y<2.5){float k=abs(fb(p*3.1+3.)-.47);float w=.022+.012*sin(uT*2.5+p.z*3.);if(k<w)c=k<w*.5?vec3(1.,.95,.5):vec3(1.,.52,.1);}
    if(m.y>2.5){vec3 e=(vec3(abs(p.x),p.yz)-vec3(.23,.07+.05*sin(uT*2.2-.6),1.31))/.135;c=vec3(1.);float bl=step(.985,sin(uT*1.1));if(e.y>.42-.5*e.x*0.+.35*(-e.x)||bl>.5)c=ink;else{if(length(e.xy-vec2(-.12,-.05))<.62)c=vec3(.98,.75,.1);if(length((e.xy-vec2(-.12,-.05))*vec2(1.7,1.))<.5)c=ink;if(length(e.xy-vec2(-.3,.2))<.18)c=vec3(1);}}
    float nod=.05*sin(uT*2.2-.6);vec3 hh=p-vec3(0,.02+nod,.98);if(m.y<1.5&&hh.z>.38){float my=-.16-.05*cos(hh.x*9.);if(abs(hh.y-my)<.013&&abs(hh.x)<.27)c=ink;float tx=abs(abs(hh.x)-.15);if(tx<.035*(1.-(my-hh.y)/.075)&&hh.y<my&&hh.y>my-.075)c=vec3(1.);}
    float nv=dot(n,-rd);if(nv<.21&&m.y<2.5)c=ink;if(m.y<2.5){float e=.013;vec2 a1=map(p+r*e),a2=map(p-r*e),a3=map(p+u*e),a4=map(p-u*e);if(max(max(a1.y,a2.y),max(a3.y,a4.y))!=min(min(a1.y,a2.y),min(a3.y,a4.y)))c=ink;}
  }
  if(ff&&fl<.03){c=fl>0.?ink:fl>-.055?vec3(1.,.36,.1):fl>-.11?vec3(1.,.74,.15):vec3(1.,.97,.7);}
  return c;}` + CAM;

/* Engraving: one ink. Tone comes only from how thick each line swells, as on a banknote. */
const engrave = HEAD + def('.02', '5.6', '.8', '.37') + `
vec2 map(vec3 p){
  float br=.012*sin(uT*1.8);
  vec3 s=p-vec3(0,.3+br,-.42);vec2 z=s.zy;float r=length(z),a=atan(z.y,z.x);float w=.42*sqrt(max(0.,1.-r*r/.8))+.05;float sh=el(s,vec3(.52,.86,.86));
  float sp=fract(a/(2.*PI)-log(max(r,.03))*1.05);sh+=.055*pow(abs(sp-.5)*2.,6.)*smoothstep(.9,.5,r)*smoothstep(.0,.12,r)+.006*sin(a*46.)*smoothstep(.15,.5,r);vec2 o=vec2(sh*.75,2.);
  float wave=.035*sin(p.z*9.-uT*3.);float d=el(p-vec3(0,-.72,.1),vec3(.46+wave,.2,1.45));d=smin(d,cap(p,vec3(0,-.6,.85),vec3(0,.12+br,1.12),.33,.24),.25);
  vec3 h=p-vec3(0,.3+br*2.,1.22);vec3 q=vec3(abs(h.x),h.yz);d=smin(d,el(h,vec3(.33,.31,.38)),.12);d=smin(d,el(h-vec3(0,-.12,.3),vec3(.21,.18,.2)),.12);
  d=smin(d,cap(q,vec3(.13,.2,.06),vec3(.2,.56+.03*sin(uT*2.),.16),.06,.045),.06);d=smin(d,cap(p,vec3(0,-.75,-1.1),vec3(0,-.84,-1.8),.17,.03),.2);
  if(d<o.x)o=vec2(d,1.);
  float hr=9.;vec3 k=vec3(.26,.16,-.06);for(int i=0;i<7;i++){float t=1.75+float(i)*.86,rr=.36-float(i)*.036;vec3 v=vec3(.4+float(i)*.055-.02,.02+sin(t)*rr,-.12+cos(t)*rr*.85);hr=min(hr,cap(q,k,v,.135-float(i)*.016,.12-float(i)*.016));k=v;}hr+=.01*sin((q.y*1.2+q.z)*48.);if(hr<o.x)o=vec2(hr*.85,3.);
  return o;}
${NOR}
float eyeE(vec3 p){vec3 h=p-vec3(0,.3+.024*sin(uT*1.8),1.22);return length(vec3(abs(h.x)-.2,h.y-.6-.03*sin(uT*2.),h.z-.17))-.115;}
float line(float v,float w){float f=abs(fract(v)-.5);float aa=fwidth(v)*.8;return smoothstep(w*.5+aa,w*.5-aa,f);}
vec3 pic(vec3 ro,vec3 rd,vec2 uv){
  vec3 paper=vec3(.93,.94,.86)-.03*ns(vec3(uv*60.,1.)),ink=vec3(.05,.23,.2);float k=0.;
  // guilloche rosette
  float a=atan(uv.y,uv.x),r=length(uv);float g=0.;for(int i=0;i<5;i++){float s=float(i);float q=r-(.98+.1*sin(a*12.+s*1.256+uT*.05)*cos(a*3.+s));g=max(g,smoothstep(.008,.002,abs(q)));q=r-(.8+.07*sin(a*18.+s*1.256));g=max(g,smoothstep(.007,.002,abs(q)));}
  k=g*.45;k=max(k,line(uv.y*34.,.08+.32*smoothstep(-.3,-1.,uv.y))*step(uv.y,-.36)*.55*smoothstep(1.05,.75,r));
  float t=3.2,ed=9.;vec2 m;bool hit=false;for(int i=0;i<120;i++){vec3 p=ro+rd*t;m=map(p);float e=eyeE(p);if(e<m.x)m=vec2(e,4.);if(m.x<.0018){hit=true;break;}ed=min(ed,m.x/t);t+=m.x*.75;if(t>9.)break;}
  if(!hit){if(ed<.003)k=1.;}
  else{vec3 p=ro+rd*t,l=normalize(vec3(-.6,.75,.55));
    if(m.y>3.5){vec3 h=p-vec3(0,.3+.024*sin(uT*1.8),1.22);vec3 e=(vec3(abs(h.x),h.yz)-vec3(.2,.6+.03*sin(uT*2.),.17))/.115;float f=step(0.,e.z+.4);k=step(.86,length(e.xy))*.9;k=max(k,step(length(e.xy-vec2(-.05,0)),.62)*f);k*=1.-step(length(e.xy-vec2(-.25,.25)),.2);}
    else{vec3 n=nor(p);float nl=clamp(dot(n,l)*.62+.52,0.,1.);float s=.03,sh=1.;for(int i=0;i<18;i++){float d=map(p+n*.03+l*s).x;sh=min(sh,8.*d/s);s+=max(d,.04);if(sh<.02||s>2.)break;}nl*=.58+.42*clamp(sh,0.,1.);float nv=max(dot(n,-rd),0.);float tn=1.-nl*(.55+.45*nv);
      float v;if(m.y<1.5)v=p.z*15.+p.y*8.+n.x*1.2;else if(m.y<2.5){vec3 q=p-vec3(0,.3,-.42);v=length(q.zy)*19.+n.x*1.5;}else v=(p.y*1.3+p.z)*20.+n.x*1.5;
      k=line(v,clamp(tn*1.02,.06,.94));if(tn>.6)k=max(k,line(p.y*20.-p.z*13.+n.x*9.,(tn-.6)*1.6));if(tn>.8)k=max(k,line(p.x*24.+p.y*14.,(tn-.8)*2.4));if(nv<.17)k=1.;
      vec3 h=p-vec3(0,.3+.024*sin(uT*1.8),1.22);if(m.y<1.5&&h.z>.2&&h.y<.1){float my=-.17-.1*abs(h.x)+.05*cos(h.x*12.);if(abs(h.y-my)<.012&&abs(h.x)<.19)k=1.;if(length(vec2(abs(h.x)-.07,(h.y+.03)*1.4))<.024)k=1.;}}
  }
  return mix(paper,ink,k);}` + CAM;

  root.SHADERS = { glass, chrome, fur, comic, engrave };
})(self);
