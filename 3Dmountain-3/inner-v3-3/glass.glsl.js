/* 一顆水球怎麼畫（頁內和換頁共用，2026-12-26）
   uBc 球心（鏡頭座標）＋半徑；uPj 投影；uFit 圖的中心 x y、縮放、圖的寬高比；
   uK：x＝攤平多少（0 球、1 整個畫面）、y＝水邊多少（0 玻璃、1 帶水光的水邊）、z＝顯現、w＝半徑幾個點；
   uFl：x＝攤平之後圖放大多少（1＝剛好蓋滿）、y＝圖有幾個點高（算縮圖要用哪一層，不靠顯示卡猜：猜的寫法在 Windows 上會讓編譯器當掉）、zw＝攤平的時候往哪邊挪一點（平板直拿）；
   uSoft 失焦：邊緣暈開幾個點（0＝對到焦，和原來一樣）；
   uWob 上下拉長多少（水滴晃動的時候；負的是壓扁）；uLook 看進去的角度（鏡頭經過時裡面的世界會轉一點）；map：紅＝會像水一樣動、綠＝遠近（亮＝近）、藍＝會閃光的地方 */
export const GLASS = /* glsl */`
uniform sampler2D pic,map; uniform vec4 uBc,uPj,uFit,uK,uFl; uniform vec2 uLook,uSz; uniform float uT,uSeed,uLive,uWob,uSoft;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n1(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y); }
struct Ball{ vec3 e,n; vec2 l; float m,a,t,R; };
/* 這個點的視線碰到球的哪裡：l 是球面上的位置（圓盤座標），m 離中心多遠（1＝邊）；球面有一點點水的晃動 */
Ball ballAt(vec2 v){ Ball k; k.e=normalize(vec3((v*2.-1.+uPj.zw)*uPj.xy,-1.)); float b=dot(uBc.xyz,k.e); vec3 q=(k.e*b-uBc.xyz)/uBc.w, cd=normalize(uBc.xyz), rt=normalize(cross(cd,vec3(0.,1.,0.))), up=cross(rt,cd); k.l=vec2(dot(q,rt),dot(q,up)); float m=length(q), an=atan(k.l.y,k.l.x), wb=(sin(an*2.+uT*1.1+uSeed)*.55+sin(an*3.-uT*.83+uSeed*2.)*.30+sin(an*5.+uT*1.37)*.15)*.0065*uLive+uWob*cos(an*2.);
  k.m=m*(1.+wb); k.R=uK.w; k.a=(b>0.||dot(uBc.xyz,uBc.xyz)<uBc.w*uBc.w)?(uSoft>.5?smoothstep(-uSoft,uSoft,(1.-k.m)*k.R):clamp((1.-k.m)*k.R+.5,0.,1.))*uK.z:0.; float h=sqrt(max(0.,1.-min(k.m*k.m,1.))); k.t=b-h*uBc.w; k.n=normalize(q-k.e*h); return k; }
vec2 flat_(vec2 v){ float a=uSz.x/uSz.y; vec2 p=(v-.5)*(a>uFit.w?vec2(1.,uFit.w/a):vec2(a/uFit.w,1.)); return .5+p*uFl.x+uFl.zw; }
vec2 bulb(Ball k){ float m=min(k.m,.9999), f=m<1e-3?.6366:asin(m)/m*.6366; vec2 p=k.l/max(length(k.l),1e-4)*m*mix(1.,f,.72); return uFit.xy+vec2(p.x/uFit.w,p.y)*.5*uFit.z; }
vec2 fold2(vec2 p){ return 1.-abs(1.-abs(p)); }
/* 圖的一點對到畫面幾點 → 用哪一層縮圖 */
float lodAt(Ball k){ float m=min(k.m,.985), a=uSz.x/uSz.y, ball=uFl.y*uFit.z*.5*mix(1.,.6366/sqrt(1.-m*m),.72)/max(k.R,1.), full=uFl.y*uFl.x*(a>uFit.w?uFit.w/a:1.)/uSz.y; return log2(max(mix(ball,full,uK.x),.001)); }
/* 裡面的世界：遠近分開動（往裡看的角度變了，近的走得多）、水面慢慢晃、亮的地方閃光 */
vec3 peek(vec2 p,float amp,float lod){ vec2 q=fold2(p); vec3 M=textureLod(map,vec2(q.x,1.-q.y),0.).rgb; float z=M.g-.35; p+=uLook*(.35+z*1.1); float t=uT+uSeed*7.;
  vec2 w=vec2(n1(p*vec2(8.,27.)+vec2(t*.24,-t*.36)),n1(p*vec2(11.,33.)+vec2(5.-t*.19,t*.31)))-.5; p+=w*vec2(.0115,.0052)*M.r*amp; p+=(z*.0045)*vec2(sin(t*.23),cos(t*.19))*amp;
  q=fold2(p); vec3 c=textureLod(pic,vec2(q.x,1.-q.y),lod).rgb; if(M.b>.05){ vec2 g=p*vec2(210.,120.); vec2 i=floor(g); float h=h1(i+uSeed); vec2 d=(fract(g)-.5-(vec2(h1(i+3.1),h1(i+7.7))-.5)*.5)/vec2(.40,.28); c+=exp(-dot(d,d))*pow(max(0.,sin(t*(1.4+2.2*h)+h*41.)),4.)*step(.74,h)*M.b*.24*amp*smoothstep(.25,.7,dot(c,vec3(.3,.59,.11))); }
  return c; }
/* 失焦的時候裡面的圖：圓圓的一圈取九點，像真的鏡頭化開（看不出水在晃，那些就不算） */
vec3 haze(vec2 p,float L){ p+=uLook*.35; float T=exp2(L)*uSoft*.62, l=log2(max(T*.9,1.)); vec2 r=T/(uFl.y*vec2(uFit.w,1.)); vec3 c=vec3(0.); for(int i=0;i<9;i++){ float a=float(i)*2.4; vec2 q=fold2(p+vec2(cos(a),sin(a))*sqrt(float(i)/8.)*r); c+=textureLod(pic,vec2(q.x,1.-q.y),l).rgb; } return c/9.; }
/* 邊緣還沒過的地方像水一樣彎，三個顏色分開一點點 */
vec3 world(Ball k){ float o=uK.x, z=smoothstep(.55,1.,k.m); vec2 a=bulb(k), b=flat_(gl_FragCoord.xy/uSz), p=mix(a,b,o); float L=lodAt(k), dim=mix(mix(1.,.72,smoothstep(.45,.97,k.m))*(1.+.10*k.l.y*(1.-k.m)),1.,min(o*2.5,1.));
  vec2 d=normalize(k.l+1e-5)/vec2(uFit.w,1.); float s=z*z*(1.-uK.y*.35)*.060*step(o,.9999)*smoothstep(0.,.06,o); if(uSoft>1.5) return haze(p,L)*dim; vec3 c=peek(p-d*s,uLive,L); if(uSoft>.5) c=mix(c,haze(p,L),uSoft-.5); if(s>.0005){ c.r=peek(p-d*s*.80,uLive,L).r; c.b=peek(p-d*s*1.22,uLive,L).b; } return c*dim; }
/* 玻璃上的光：外圈細白邊（左上、右下亮，其他地方淡）、裡面再一道、左上彎彎的窗光、下緣聚起來的藍光、太陽的小亮點 */
float sq(float x){ return x*x; }
vec3 shine(Ball k,mat3 VR,vec3 sun){ float px=1./k.R, s1=max(.0026,1.15*px), s2=max(.0050,1.05*px), sf=uSoft*px*.62, w1_=sqrt(s1*s1+sf*sf), w2_=sqrt(s2*s2+sf*sf), ed=sf*1.6; vec2 u=k.l/max(k.m,1e-3); float hi=max(dot(u,vec2(-.62,.785)),0.), lo=max(dot(u,vec2(.50,-.866)),0.), e1=exp(-sq((k.m-1.+1.5*px)/w1_))*mix(1.,s1/w1_,.72), e2=exp(-sq((k.m-.946)/w2_))*s2/w2_;
  float a=atan(k.l.x,k.l.y), win=smoothstep(.735-ed,.775+ed,k.m)*(1.-smoothstep(.872-ed,.900+ed,k.m)), w1=win*smoothstep(-1.20-ed,-1.12+ed,a)*(1.-smoothstep(-.60-ed,-.52+ed,a)), w2=win*smoothstep(-.46-ed,-.40+ed,a)*(1.-smoothstep(-.26-ed,-.18+ed,a));
  float low=smoothstep(.62,.92,k.m)*(1.-smoothstep(.94,.99,k.m))*lo*lo, cu=exp(-sq((k.m-.80)/.075))*pow(lo,5.);
  vec3 r=VR*reflect(k.e,k.n); float s=max(dot(r,sun),0.);
  return vec3(1.)*(e1*(.20+.62*hi*hi+.44*lo*lo)+e2*(.05+.26*hi*hi+.12*lo))+vec3(.88,.95,1.)*(w1*.26+w2*.15)+vec3(.42,.74,.95)*(low*.46+cu*.20)+vec3(1.)*(pow(s,520./(1.+sf*40.))*.9/(1.+sf*12.)+pow(s,70.)*.10); }
/* 水邊：客戶認可的那一種（有顆粒、水紋、陽光閃點） */
float spark(vec2 q,float t,vec2 sc,float s){ q=mat2(.819,.574,-.574,.819)*q; vec2 g=q*sc; g.x+=g.y*.3; vec2 i=floor(g); float h=h1(i+s); vec2 d=(fract(g)-.5-(vec2(h1(i+s+3.1),h1(i+s+7.7))-.5)*.5)/vec2(.17,.19+.14*h); return exp(-dot(d,d))*pow(max(0.,sin(t*(1.7+2.6*h)+h*41.)),3.)*step(.42,h); }
float blob(vec2 q,float t,vec2 sc,float s){ vec2 g=q*sc,i=floor(g); float h=h1(i+s); vec2 d=(fract(g)-.5-(vec2(h1(i+s+2.3),h1(i+s+5.9))-.5)*.45)/vec2(.11,.15); return exp(-dot(d,d))*pow(max(0.,sin(t*(1.2+1.8*h)+h*23.)),3.)*step(.7,h); }
vec4 wet(Ball k){ float R=k.R/uSz.y, live=1.-smoothstep(.92,1.,uK.x), fw=mix(.020,.055,uK.x), an=atan(k.l.y,k.l.x), ck=uT; vec2 q=(gl_FragCoord.xy/uSz-.5)*vec2(uSz.x/uSz.y,1.);
  float r=k.m*R, n=.5*sin(an*2.+ck*.31)+.3*sin(an*3.-ck*.23+1.3)+.2*sin(an*5.+ck*.41+2.1), ring=sin(r*80.-ck*2.6), d=(R-r*(1.+.05*n)-.006*ring*live)/fw, band=exp(-abs(d)/1.6)*live;
  float cr=n1(q*vec2(22.,14.)+vec2(ck*.2,-ck*.3))*.6+n1(q*vec2(55.,34.)-vec2(ck*.45,ck*.15))*.4, grit=n1(q*38.+vec2(0.,ck*.5))*.65+n1(q*120.-vec2(ck*.4,0.))*.35+(n1(q*260.)-.5)*.17; vec3 c=world(k); float gl=smoothstep(.42,.9,dot(c,vec3(.24,.57,.19)));
  float side=smoothstep(0.,1.,d+(grit-.5)*1.1+gl*.6+(cr-.5)*.5), out_=1.-side, L=0.; if(abs(d)<9.){ float edge=side*out_*4., crest=smoothstep(.44,.72,cr+.22*max(0.,ring)*band), zone=band*(.25+.75*side)+edge*.9, sp=(spark(q,ck,vec2(150.,50.),0.)+.75*spark(q,ck*1.27,vec2(235.,78.),17.)+.6*blob(q,ck*.9,vec2(70.,46.),29.))*crest*zone; L=sp*2.+smoothstep(.42,.82,cr)*band*.13+edge*smoothstep(.6,.85,cr)*.32+gl*gl*edge*.6+max(0.,ring)*band*out_*.08; }
  float a=clamp(side+(L+band*out_*.2)*out_,0.,1.)*uK.z; return vec4(min(c*side+vec3(.80,.90,1.)*L+vec3(.03,.13,.23)*band*out_*out_*.2,vec3(1.))*uK.z,a); }
`;
