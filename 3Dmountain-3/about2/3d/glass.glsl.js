/* 一顆水滴怎麼算（2026-12-29 重寫）：正圓、不晃；光照真的水走：折進去、穿過、折出來，表面的反射越靠邊越強。
   uBc 球心（這顆球自己的座標：鏡頭在原點、球在正前方）＋半徑；uPj 投影；uFit 圖的中心 x y、縮放、圖的寬高比；
   uK：x＝攤平多少（0 球、1 整個畫面）、y＝水邊多少、z＝顯現、w＝半徑幾個點；
   uFl：x＝攤平之後圖放大多少、y＝圖有幾個點高、zw＝攤平的時候往哪邊挪一點；uSoft 失焦幾個點；
   uLook 看進去的角度（鏡頭經過的時候，裡面的圖相對水滴的邊挪一點）；map：紅＝會像水一樣動、綠＝遠近、藍＝會閃光的地方 */
export const GLASS = /* glsl */`
uniform sampler2D pic,map; uniform vec4 uBc,uPj,uFit,uK,uFl; uniform vec2 uLook,uSz; uniform float uT,uSeed,uLive,uSoft;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n1(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y); }
float sq(float x){ return x*x; }
struct Ball{ vec3 e,n; vec2 l; float m,a,t,R; };
/* 這個點的視線碰到球的哪裡：l 圓盤座標，m 離中心多遠（1＝邊） */
Ball ballAt(vec2 v){ Ball k; k.e=normalize(vec3((v*2.-1.+uPj.zw)*uPj.xy,-1.)); float b=dot(uBc.xyz,k.e); vec3 q=(k.e*b-uBc.xyz)/uBc.w; k.l=q.xy; k.m=length(q); k.R=uK.w; k.a=(b>0.||dot(uBc.xyz,uBc.xyz)<uBc.w*uBc.w)?(uSoft>.5?smoothstep(-uSoft,uSoft,(1.-k.m)*k.R):clamp((1.-k.m)*k.R+.5,0.,1.))*uK.z:0.; float h=sqrt(max(0.,1.-min(k.m*k.m,1.))); k.t=b-h*uBc.w; k.n=normalize(q-k.e*h); return k; }
vec2 flat_(vec2 v){ float a=uSz.x/uSz.y; vec2 p=(v-.5)*(a>uFit.w?vec2(1.,uFit.w/a):vec2(a/uFit.w,1.)); return .5+p*uFl.x+uFl.zw; }
/* 圖在水滴深處：像隔著一顆水球看出去，中間放大、越靠邊越擠（和光穿過水球同一種曲線，收斂一點，圖才看得清楚）。z＝離表面多深（邊上 0、中間 1） */
#define LA .56
#define LB .552
vec3 bowl(Ball k){ float m2=min(k.m*k.m,1.); return vec3(k.l*(LA/(1.-LB*m2)),sqrt(1.-m2)); }
vec2 bulb(vec3 s){ return uFit.xy+vec2(s.x/uFit.w,s.y)*.5*uFit.z; }
vec2 fold2(vec2 p){ return 1.-abs(1.-abs(p)); }
float lodAt(Ball k){ float a=uSz.x/uSz.y, m2=min(k.m*k.m,1.), ball=uFl.y*uFit.z*.5*LA*(1.+LB*m2)/sq(1.-LB*m2)*.82/max(k.R,1.), full=uFl.y*uFl.x*(a>uFit.w?uFit.w/a:1.)/uSz.y; return log2(max(mix(ball,full,uK.x),.001)); }
/* 裡面的世界：遠近分開動（近的走得多）、水面慢慢晃、亮的地方閃光。dp＝這裡離表面多深：邊上不動、中間動最多 */
vec3 peek(vec2 p,float amp,float lod,float dp){ vec2 q=fold2(p); vec3 M=textureLod(map,vec2(q.x,1.-q.y),0.).rgb; float z=M.g-.35; p+=uLook*(.62+z*1.1)*dp; float t=uT+uSeed*7.;
  vec2 w=vec2(n1(p*vec2(8.,27.)+vec2(t*.24,-t*.36)),n1(p*vec2(11.,33.)+vec2(5.-t*.19,t*.31)))-.5; p+=w*vec2(.0115,.0052)*M.r*amp; p+=(z*.0045)*vec2(sin(t*.23),cos(t*.19))*amp;
  q=fold2(p); vec3 c=textureLod(pic,vec2(q.x,1.-q.y),lod).rgb; if(M.b>.05){ vec2 g=p*vec2(210.,120.); vec2 i=floor(g); float h=h1(i+uSeed); vec2 d=(fract(g)-.5-(vec2(h1(i+3.1),h1(i+7.7))-.5)*.5)/vec2(.40,.28); c+=exp(-dot(d,d))*pow(max(0.,sin(t*(1.4+2.2*h)+h*41.)),4.)*step(.74,h)*M.b*.24*amp*smoothstep(.25,.7,dot(c,vec3(.3,.59,.11))); }
  return c; }
/* 失焦的時候裡面的圖：圓圓的一圈取九點，像真的鏡頭化開 */
vec3 haze(vec2 p,float L){ float T=exp2(L)*uSoft*.62, l=log2(max(T*.9,1.)); vec2 r=T/(uFl.y*vec2(uFit.w,1.)); vec3 c=vec3(0.); for(int i=0;i<9;i++){ float a=float(i)*2.4; vec2 q=fold2(p+vec2(cos(a),sin(a))*sqrt(float(i)/8.)*r); c+=textureLod(pic,vec2(q.x,1.-q.y),l).rgb; } return c/9.; }
#ifdef OPEN
/* 攤平：邊緣還沒過的地方像水一樣彎，三個顏色分開一點點 */
vec3 world(Ball k){ float o=uK.x, z=smoothstep(.55,1.,k.m); vec3 s=bowl(k); vec2 a=bulb(s), b=flat_(gl_FragCoord.xy/uSz), p=mix(a,b,o); float L=lodAt(k), dp=mix(s.z,1.,o);
  vec2 d=normalize(k.l+1e-5)/vec2(uFit.w,1.); float w=z*z*(1.-uK.y*.35)*.060*step(o,.9999)*smoothstep(0.,.06,o); vec3 H=vec3(0.), c=H; if(uSoft>.5) H=haze(p+uLook*.4*dp,L); if(uSoft>1.5) return H;
  int n=w>.0005?3:1; vec3 x=vec3(0.); for(int i=0;i<3;i++){ if(i>=n) break; vec3 q=peek(p-d*w*(i==0?1.:i==1?.94:1.07),uLive,L,dp); if(i==0) x=q; else if(i==1) x.r=q.r; else x.b=q.b; } c=x; if(uSoft>.5){ vec3 y=mix(c,H,uSoft-.5); if(n>1){ y.r=c.r; y.b=c.b; } c=y; } return c; }
#else
vec3 world(Ball k){ vec3 s=bowl(k); vec2 p=bulb(s); float L=lodAt(k); vec3 H=vec3(0.); if(uSoft>.5) H=haze(p+uLook*.4*s.z,L); if(uSoft>1.5) return H; vec3 c=peek(p,uLive,L,s.z); if(uSoft>.5) c=mix(c,H,uSoft-.5); return c; }
#endif
/* 水邊（點開的時候）：客戶認可的那一種，有顆粒、水紋、陽光閃點 */
float spark(vec2 q,float t,vec2 sc,float s){ q=mat2(.819,.574,-.574,.819)*q; vec2 g=q*sc; g.x+=g.y*.3; vec2 i=floor(g); float h=h1(i+s); vec2 d=(fract(g)-.5-(vec2(h1(i+s+3.1),h1(i+s+7.7))-.5)*.5)/vec2(.17,.19+.14*h); return exp(-dot(d,d))*pow(max(0.,sin(t*(1.7+2.6*h)+h*41.)),3.)*step(.42,h); }
float blob(vec2 q,float t,vec2 sc,float s){ vec2 g=q*sc,i=floor(g); float h=h1(i+s); vec2 d=(fract(g)-.5-(vec2(h1(i+s+2.3),h1(i+s+5.9))-.5)*.45)/vec2(.11,.15); return exp(-dot(d,d))*pow(max(0.,sin(t*(1.2+1.8*h)+h*23.)),3.)*step(.7,h); }
vec4 wet(Ball k,vec3 c){ float R=k.R/uSz.y, live=1.-smoothstep(.92,1.,uK.x), fw=mix(.020,.055,uK.x), an=atan(k.l.y,k.l.x), ck=uT; vec2 q=(gl_FragCoord.xy/uSz-.5)*vec2(uSz.x/uSz.y,1.);
  float r=k.m*R, n=.5*sin(an*2.+ck*.31)+.3*sin(an*3.-ck*.23+1.3)+.2*sin(an*5.+ck*.41+2.1), ring=sin(r*80.-ck*2.6), d=(R-r*(1.+.05*n)-.006*ring*live)/fw, band=exp(-abs(d)/1.6)*live;
  float cr=n1(q*vec2(22.,14.)+vec2(ck*.2,-ck*.3))*.6+n1(q*vec2(55.,34.)-vec2(ck*.45,ck*.15))*.4, grit=n1(q*38.+vec2(0.,ck*.5))*.65+n1(q*120.-vec2(ck*.4,0.))*.35+(n1(q*260.)-.5)*.17; float gl=smoothstep(.42,.9,dot(c,vec3(.24,.57,.19)));
  float side=smoothstep(0.,1.,d+(grit-.5)*1.1+gl*.6+(cr-.5)*.5), out_=1.-side, L=0.; if(abs(d)<9.){ float edge=side*out_*4., crest=smoothstep(.44,.72,cr+.22*max(0.,ring)*band), zone=band*(.25+.75*side)+edge*.9, sp=(spark(q,ck,vec2(150.,50.),0.)+.75*spark(q,ck*1.27,vec2(235.,78.),17.)+.6*blob(q,ck*.9,vec2(70.,46.),29.))*crest*zone; L=sp*2.+smoothstep(.42,.82,cr)*band*.13+edge*smoothstep(.6,.85,cr)*.32+gl*gl*edge*.6+max(0.,ring)*band*out_*.08; }
  float a=clamp(side+(L+band*out_*.2)*out_,0.,1.)*uK.z; return vec4(min(c*side+vec3(.80,.90,1.)*L+vec3(.03,.13,.23)*band*out_*out_*.2,vec3(1.))*uK.z,a); }
`;
