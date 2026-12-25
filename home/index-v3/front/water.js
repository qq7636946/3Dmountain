/* 四條河與外海（2026-12-25）
   河：四條沿著河道彎的帶子，貼圖座標就是「水走過的路」：順流方向＝走了多久，橫向＝哪一條流線（會繞過石頭和岸）。
   水面切成幾條重疊的水道，各走各的速度（中間快、岸邊慢），花紋真的往下游走，不會重來、不會一閃一閃。
   海：同一套水的算法，換成三種大小的浪；河口的帶子慢慢變成純海，看不出接縫。
   貼圖都是灰階圖上下疊：river-map（流線、泡沫、靜水、河的比例、立浪）、river-flow（絲、泡沫）、river-ripple（水紋）、sea-swell（海浪）。 */
import * as THREE from "three";
const GLSL3 = THREE.GLSL3, KEY = "ABCD", IDS = { ai: 0, derivatives: 1, private: 2, public: 3 }, EXT = 28;

/* ---------- 河道的帶子：和烘圖程式同一組算法 ---------- */
export function ribbon(P) {
  P = P.map(p => p.slice()); const n0 = P.length, e = P[n0 - 1], q = P[n0 - 7], a0 = Math.atan2(e[1] - q[1], e[0] - q[0]), a1 = -Math.PI / 2 + (e[0] - 2) * .0085;
  for (let k = 1; k <= EXT; k++) { const b = a0 + (a1 - a0) * Math.min(1, k / 10), l = P[P.length - 1]; P.push([l[0] + Math.cos(b), l[1] + Math.sin(b), l[2] + .06]); }
  for (let r = 0; r < 3; r++) P = P.map((p, i) => i && i < P.length - 1 ? p.map((v, c) => (P[i - 1][c] + 2 * v + P[i + 1][c]) / 4) : p);
  const n = P.length, Q = [], at = i => P[Math.min(n - 1, Math.max(0, i))]; for (let i = 0; i < n; i++) { Q.push(P[i]); if (i < n - 1) Q.push(P[i].map((v, c) => (-at(i - 1)[c] + 9 * v + 9 * P[i + 1][c] - at(i + 2)[c]) / 16)); }
  const m = Q.length, T = Q.map((_, i) => { const a = Q[Math.min(i + 3, m - 1)], b = Q[Math.max(i - 3, 0)], x = a[0] - b[0], z = a[1] - b[1], l = Math.hypot(x, z); return [x / l, z / l]; }); return { Q, T, hw: Q.map(p => p[2] * .5 + 1.25) };
}
const travel = (Q, rif, t = 0) => { const r = i => { const s = i * .5, a = s | 0; return a >= rif.length - 1 ? 0 : rif[a] + (rif[a + 1] - rif[a]) * (s - a); }, U = Q.map((p, i) => (1 + .75 * r(i)) * Math.min(1.15, Math.max(.72, 4.6 / p[2])) ** .8); return Q.map((_, i) => i ? t += 1 / (U[i] + U[i - 1]) : t); };

/* ---------- 共用：水的顏色 ---------- */
const LIB = /* glsl */`
uniform sampler2D colT,nrmT,shT,seaT; uniform float uSteps,uRefl,uRiver; uniform vec3 uDeep,uTeal,uSilk,uOff; float plume=0.,lead=0.;
/* 帶路的水滴：uDrop 位置與半徑；uDropA＝倒影、水面那道光、停著時的細圈、碰到水的亮；uRing＝圓心 x z、圈跑到多遠、多高 */
uniform vec4 uDrop,uDropA,uRing; uniform vec3 uRunC;
vec2 rings(vec2 w,vec2 a){ vec2 g=vec2(0.); if(uDropA.z>.002){ vec2 q=w-uDrop.xz; float r=length(q)+1e-3; if(r<3.) g+=q/r*uDropA.z*sin(r*13.-uTime*3.4)*smoothstep(3.,.5,r)*smoothstep(0.,.25,r)*.16; }
  if(uRing.w>.002){ vec2 q=w-uRing.xy+a*.32; float r=length(q)+1e-3, e=r-uRing.z; if(e<.9&&e>-3.){ float k=uRing.w*(e>0.?exp(-e*e*12.):exp(-e*e*2.2))*smoothstep(0.,.3,r); g+=q/r*k*cos(e*8.5)*.9; lead+=k*pow(max(sin(e*8.5+.35),0.),5.)*.05; } lead+=uDropA.w*exp(-dot(q,q)*3.6); } return g; }
/* 水滴映在水裡（顛倒的那一顆）＋一道被小浪切開的光 */
vec3 dropRef(vec3 ref,vec3 P,vec3 V,vec3 R,vec2 g,inout float glow){ vec3 L=uDrop.xyz-P; float d=length(L); if(d>24.) return ref; float b=dot(L,R), m=sqrt(max(d*d-b*b,0.))/uDrop.w;
  if(b>0.&&m<1.5){ float y=(R.y*b-L.y)/uDrop.w; vec3 q=mix(uSkyLow*.95,uSkyUp*.16,smoothstep(-.42,.10,y)); q=mix(q,uSkyLow*1.15,smoothstep(.62,.95,m)*.7); ref=mix(ref,q,(1.-smoothstep(.72,1.25,m))*uDropA.x); }
  vec3 H=normalize(V+L/d), n=normalize(vec3(-g.x*.85,1.,-g.y*.85)); float c=max(dot(n,H),0.); c*=c; float t=(1.-c)/max(c,.05); glow=(exp(-t/.0035)*1.0+exp(-t/.018)*.32)*uDropA.y*smoothstep(24.,12.,d); return ref; }
/* 倒影裡的天空：不含太陽的小亮點（那會閃） */
vec3 skyR(vec3 d){ float y=max(d.y,0.), s=max(dot(d,uSunDir),0.); vec3 c=mix(uSkyLow,uSkyUp,1.-exp(-y*3.4)); c=mix(c,uGlow,exp(-y*7.)*pow(s,3.)*.75*(1.-uFirst*.9)); return c+uGlow*pow(s,14.)*.17*(1.-uFirst*.92)*(1.-.3*uDay); }
/* 岸邊的山映在水裡：低的鏡頭才走這幾步。記下「山比視線高多少」，邊緣是柔的，不會有鋸齒；貼著河面時，岩壁受光的邊取粗一點、暗一點，不然水面會多出一條細細的亮線 */
vec3 mirror(vec3 P,vec3 R,float ao,vec3 amb,vec3 sun){ vec3 sky=skyR(R), wall=amb*vec3(.050,.056,.060); vec3 far=mix(wall,sky,max(smoothstep(.66,.97,ao),smoothstep(.10,.70,R.y)*.92)); if(uRefl<.01) return far;   /* 沒有走步時：峽谷裡低低看過去是暗的岩壁，往上才是天 */
  float t=.22,st=.24,km=-1.,pt=0.,pd=0.,hit=0.; vec3 q=P,hp=P,mp=P; for(int i=0;i<18;i++){ if(float(i)>=uSteps) break; q=P+R*t; if(abs(q.z)>HALF||q.y>19.5) break; float dh=texture(hT,huv(q.xz)).r*uRelief-q.y, k=dh/t; if(k>km){ km=k; if(hit<.5) mp=q; } if(dh>0.&&hit<.5){ hit=1.; hp=P+R*mix(pt,t,clamp(pd/(pd+dh),0.,1.)); } pt=t; pd=max(-dh,0.); t+=st; st*=uSteps>12.?1.27:1.46; }
  float cover=smoothstep(-.05,.04,km); hp=hit>.5?mix(mp,hp,smoothstep(.0,.05,km)):mp; vec3 near=sky; if(cover>.01){ vec2 u=iuv(hp.xz); vec3 b=textureLod(shT,u,3.2).rgb; vec2 n=textureLod(nrmT,u,3.2).xy*2.-1.; vec3 N=normalize(vec3(n.x*side_(hp.x),.35,n.y)); near=textureLod(colT,u,2.2).rgb*(sun*max(dot(N,uSunDir),0.)*mix(b.r,b.g,uDay)*mix(.8,2.4,uDay)+amb*(.35+.65*b.b)); float a; near=mix(sky,hazeOn(near,hp,a),cover); }
  return mix(far,near,uRefl); }
/* 海浪：三種大小、方向各偏一點，看不出重複。回傳斜率；z＝大片明暗 */
vec4 swell(vec2 w,float t,float d){
  const mat2 A=mat2(.966,-.259,.259,.966), B=mat2(.875,.485,-.485,.875), D=mat2(.940,.342,-.342,.940); float n1=1.-smoothstep(28.,110.,d);
  vec3 a=texture(seaT,w/64.-vec2(.0016,.0125)*t).rgb, b=texture(seaT,A*w/223.-vec2(-.0012,.0052)*t+.31).rgb, c=texture(seaT,D*w/101.-vec2(.0011,.0083)*t+.57).rgb; vec2 g=(a.rg-.5)*.44+((b.rg-.5)*A)*.36+((c.rg-.5)*D)*.38;
  if(n1>.01){ vec3 e=texture(seaT,B*w/21.-vec2(-.012,.043)*t+.7).rgb; g+=((e.rg-.5)*B)*.50*n1; }
  return vec4(g,b.b*.6+c.b*.4,a.b); }
/* 外海的碎光和大片的明暗：河口的帶子也用同一份，才接得起來 */
vec4 seaSpark(vec2 w,float d,float z,sampler2D ripT){ vec2 q=w.yx; float n1=1.-smoothstep(30.,95.,d), f1=texture(ripT,q/vec2(29.,13.)+vec2(.021,.004)*uTime).a, f2=texture(ripT,q.yx/vec2(41.,19.)+vec2(-.009,.013)*uTime+.3).a, f3=texture(ripT,(q+w*.3)/vec2(9.,4.3)+vec2(.05,-.012)*uTime).a, sp=f1*.55+f2*.55+f1*f2*3.+f3*n1*.6; return vec4(smoothstep(.60,.80,z)*.10*sp,sp,(smoothstep(.34,.76,z)-.35)*(.10+.23*smoothstep(-70.,-120.,w.y))*smoothstep(-40.,-90.,w.y),0.); }
/* 一點水的最後顏色。dep 深度、g 斜率、gm 倒影用的緩斜率、foam 泡沫、silk 絲光、gl 閃光、calm 靜 */
vec4 water(vec2 w,float dep,vec2 g,vec2 gm,vec2 fm,float silk,vec2 gl,float calm,float river,vec3 sh,bool in_,float bright){ float foam=fm.x;
  vec3 P=vec3(w.x,0.,w.y); float d=distance(uCam,P); vec3 V=(uCam-P)/d; float s=mix(sh.r,sh.g,uDay), ao=sh.b;
  vec3 sun=uSunCool*uSun, amb=uAmb*mix(uSkyUp*.74,vec3(dot(uSkyUp,vec3(.3,.5,.2)))*vec3(.70,.75,.84),.62*(1.-uDay)), light=sun*s*1.25+amb*(.30+.70*ao);
  vec3 N=normalize(vec3(-g.x,1.,-g.y)), M=normalize(vec3(-gm.x,1.,-gm.y)); float nv=clamp(dot(N,V),.03,1.), F=.02+.98*pow(1.-nv,5.)*.82; vec3 R=reflect(-V,M); R.y=abs(R.y)+.01; R=normalize(R);
  /* 水底和水色：淺的地方看得到石子，深了變藏青 */
  vec2 rf=w-g*min(dep,1.)*.45; vec3 bed=in_?texture(colT,iuv(rf)).rgb:vec3(0.); float way=dep*(1.+.55/(.35+V.y)); vec3 tr=exp(-vec3(3.1,1.72,1.34)*way);
  float sculpt=clamp(1.+2.3*dot(g,-uSunDir.xz)+.5*g.y,.35,2.3), full=1.-exp(-dep*2.6); float off=(1.-river)*smoothstep(-62.,-124.,w.y); vec3 body=mix(mix(uTeal,uDeep,1.-exp(-dep*2.7)),uOff,off*.85)*full*(.62+.55*s+.10*ao)*mix(1.,sculpt,.75);
  body*=max(1.+2.6*min(silk,0.),.45); body+=uTeal*plume*.42*(.5+.5*s); vec3 col=bed*light*tr*(1.+1.4*dot(g,-uSunDir.xz))+body; col+=uSilk*mix(vec3(1.),vec3(.62,1.02,1.14),off)*max(silk,0.)*(.45+.75*s)*(.5+.5*ao);
  vec3 ref=in_?mirror(P,R,ao,amb,sun):skyR(R); float gd=0.; if(uDropA.x+uDropA.y>.002) ref=dropRef(ref,P,V,R,g,gd); col+=uRunC*lead; col=mix(col,ref,F*(1.-foam*.8)); col+=uSkyLow*gd*(1.-foam*.7);
  /* 太陽在水面的碎光：一大片很寬的反光，被小浪切成細點 */
  vec3 H=normalize(V+uSunDir); float c2=max(dot(normalize(vec3(-g.x*.7,1.,-g.y*.7)),H),0.); c2*=c2; float lobe=exp(-(1.-c2)/(c2*.030)), tight=exp(-(1.-c2)/(c2*.008)); col+=sun*s*(1.-foam)*(gl.y*(lobe*1.0+tight*1.5)+tight*.10);
  col+=gl.x*mix(vec3(.60,.76,.90)*(.55+.75*s),sun*vec3(1.02,1.10,1.16)*(.05+.95*s*s)*.95,uDay)*1.25;
  /* 2026-12-25 泡沫是有氣泡的水：薄的地方透出水色，厚的地方才是淡藍 */
  col=mix(col,mix(vec3(.30,.55,.68),vec3(.64,.82,.93),fm.y)*((sun*s*1.25+mix(amb,vec3(dot(amb,vec3(.3,.5,.2))),.55)*(.34+.66*ao))*mix(.86,.68,uDay)+.02)*mix(.72,1.,fm.y)*clamp(1.+1.9*dot(g,-uSunDir.xz),.50,1.45),foam*.80); col*=bright;
  float h; col=hazeOn(col,P,h); float al=smoothstep(0.,.075,dep); return vec4(col*al,al); }
/* 往岸邊推的浪：深度告訴我們離岸多遠；每一道只有幾段會碎，後面拖一片慢慢散掉的泡沫 */
vec2 surf(vec2 w,float dep,float t,sampler2D flowT,inout vec2 g){ float e=(dep-.10)/.45; if(e>9.5||w.y>-30.) return vec2(0.); float n=texture(seaT,w/83.).b*.65+texture(seaT,w.yx/29.+.4).b*.35, ph=e/3.1+t*.075+n*1.7, k=floor(ph), f=ph-k; vec4 L=texture(flowT,w.yx/vec2(30.,11.)+vec2(t*.004,0.));
  vec2 gd=vec2(texture(hT,huv(w+vec2(.45,0.))).r-texture(hT,huv(w-vec2(.45,0.))).r,texture(hT,huv(w+vec2(0.,.45))).r-texture(hT,huv(w-vec2(0.,.45))).r); gd/=max(length(gd),.03); float face=mix(.08,1.,smoothstep(-.45,.75,gd.y+.25*sin(w.x*.31+n*9.)));   /* 浪從外海來：背海的那一面只剩一點 */
  float brk=smoothstep(.34,.66,texture(seaT,w/67.+vec2(k*.37,k*.71)).b+.10*smoothstep(5.,.5,e))*face, env=smoothstep(9.,3.,e)*smoothstep(-.3,.6,e)*smoothstep(-30.,-44.,w.y), wv=.5+.5*sin(t*.5+n*19.), a=smoothstep(0.,.16,f)*(1.-smoothstep(.08,.45+.50*L.a,f))*.98*brk*env*(.65+.35*wv)+smoothstep(.5+1.5*wv*L.a,.0,e)*.62*face*smoothstep(.20,.70,L.a);
  g+=gd*env*.16*(smoothstep(.0,.10,f)*(1.-smoothstep(.10,.28,f))*1.3-smoothstep(.72,.90,f)*(1.-smoothstep(.90,1.,f))*.9)*(.10+.90*brk);
  /* 2026-12-25 一層會來會去的薄水花：蕾絲狀、寬窄不一、背浪面幾乎沒有 */ plume=max(plume,a*(.9+1.5*L.a)); float th=clamp((L.r*.22+L.g*.42+L.b*.30-.80+a)/.86,0.,1.); return vec2(th*th*(3.-2.*th)*.95,smoothstep(.10,.85,th)); }`;

/* ---------- 河 ---------- */
const RIVER_VS = /* glsl */`in vec2 aP; in vec4 aA; in vec3 aB; uniform mat4 projectionMatrix, viewMatrix; uniform float uLift; out vec2 vP; out vec4 vA; out vec2 vT; flat out float vR; void main(){ vP=aP; vA=aA; vT=aB.xy; vR=aB.z; vec4 p=viewMatrix*vec4(aP.x,0.,aP.y,1.); gl_Position=projectionMatrix*p; if(uLift>0.){ p.z+=uLift*smoothstep(90.,150.,-p.z); vec4 q=projectionMatrix*p; gl_Position.z=q.z/q.w*gl_Position.w; } }`;   /* uLift：手機從很高的地方看，地面的格子太粗會蓋住河；只把河的「前後」往前挪，位置不動 */
const RIVER_FS = /* glsl */`
in vec2 vP; in vec4 vA; in vec2 vT; flat in float vR; out vec4 C; uniform sampler2D mapA,mapB,flowT,ripT; uniform vec4 uPh,uFo,uRun,uRunL; uniform vec3 uRunA;
const float LW=1.15, SP=1.55; /* 水道寬、中間的流速（單位／秒） */
void main(){
  vec2 w=vP; int id=int(vR+.5); float d=distance(uCam,vec3(w.x,0.,w.y)), dep=-texture(hT,huv(w)).r; vec3 sh=texture(shT,iuv(w)).rgb; vec2 mu=vec2(vA.x,(vR+.5+vA.y*.496)/4.); vec4 m=texture(mapA,mu); vec2 st=texture(mapB,mu).rg-.5; float W=m.a, amt=pow(m.g,1.333), calm=m.b, t=uPh[id], fo=uFo[id];
  vec2 X=vec2(vA.z,vA.y*vA.w+(m.r-.5)*3.6), dx=dFdx(X), dy=dFdy(X); float fp=sqrt(max(dot(dx,dx),dot(dy,dy)));
  /* 兩條相鄰的水道，各自的速度與起點 */
  float l=X.y/LW+.30*sin(X.x*.23+vR*1.7)+.16*sin(X.x*.61+vR*3.1), i=floor(l), f=smoothstep(.10,.90,l-i), y0=i*LW, y1=y0+LW, nn=1./sqrt(f*f+(1.-f)*(1.-f)); vec2 q0=X+vec2(fract(sin(i*12.99+vR*78.2)*4375.5)*48.-t*SP*mix(.40,1.,exp(-y0*y0*.15)),i*2.7), q1=X+vec2(fract(sin((i+1.)*12.99+vR*78.2)*4375.5)*48.-t*SP*mix(.40,1.,exp(-y1*y1*.15)),i*2.7+2.7);
  #define LANE(T,S,A) (A+(mix(textureGrad(T,q0/S,dx/S,dy/S),textureGrad(T,q1/S,dx/S,dy/S),f)-A)*nn)
  vec4 R0=LANE(ripT,vec2(23.,10.),vec4(.5,.5,.5,.1)), R1=LANE(ripT,vec2(9.,4.2),vec4(.5,.5,.5,.1)); vec2 wo=(R0.rg-.5)*vec2(1.1,.42)+(R1.rg-.5)*vec2(.5,.16); wo*=mix(.08,1.,smoothstep(.004,.030,fp)); q0+=wo; q1+=wo;   /* 很近的水面不要扭太多，不然花紋會摺成大理石的細線 */
  vec4 Fl=LANE(flowT,vec2(48.,12.),vec4(.42,.44,.44,.5)); float nr=1.-smoothstep(5.,20.,d), nf=1.-smoothstep(.02,.06,fp); if(nf>.01){ vec4 F2=LANE(flowT,vec2(26.,3.6),vec4(.42,.44,.44,.5)); Fl.gb+=(F2.gb-.44)*vec2(.55,.75)*nf; Fl.r=mix(Fl.r,Fl.r*(.42+1.15*F2.r),nf*.85); }
  float rough=clamp(amt*1.6,0.,1.), am=mix(1.,.34,calm)*(1.+.7*rough); vec2 a0=(R0.rg-.5)*.62, a1=(R1.rg-.5)*.62, a=a0*.95+a1*.75; float gn=.5; if(nr>.0){ vec4 R2=LANE(ripT,vec2(2.9,1.5),vec4(.5,.5,.5,.1)); a+=(R2.rg-.5)*.62*.75*nr; gn=R2.b; }
  a=a*am+st/.55*.55; vec2 nv=vec2(-vT.y,vT.x), g=vT*a.x+nv*a.y, gm=vT*(a0.x*.6+a1.x*.22)*am+nv*(a0.y*.6+a1.y*.22)*am;
  /* 泡沫：該有多少（river-map）× 帶著走的花紋；岸邊一條細細碎碎的 */
  float e=max(dep-.10,0.)/.42, lap=.045*sin(t*1.25+vA.z*1.3+4.*Fl.a), bank=smoothstep(.30,.0,e+lap+.22*(Fl.b-.45))*smoothstep(.30,.66,Fl.a+.4*(R0.r-.5)), al=clamp(amt*(1.+.16*uDay)+bank*mix(.52-.32*nr,.70,uDay)*(1.-.40*calm),0.,1.), pat=Fl.r*.50+(Fl.g*.60+Fl.b*.40)*.50, lod=clamp(log2(max(fp,1e-4)*8.)/3.2,0.,1.);
  /* 2026-12-25 順流拉長的細絲，邊緣全部是柔的，中間透水 */
  float th=clamp((pat-.93+al*.92)/.86,0.,1.); vec2 fm=mix(vec2(th*th*(3.-2.*th)*.92,smoothstep(.10,.80,th)),vec2(al*al*.42,.6),lod*.6); float foam=fm.x, open_=smoothstep(4.4,6.6,vA.w);
  /* 絲光：細長的亮紋，中間的水流最明顯，靜水裡很淡；很近的地方只留在小波的受光面，不然會像浮著一層煙 */
  float silk=(smoothstep(.36,1.,Fl.r)*.9*(1.+1.1*(R1.r-.5))+smoothstep(.60,.85,R0.r)*.14)*mix(1.,.25,calm)*(.35+.65*smoothstep(.15,.9,e))*uRiver*W*(1.-open_)*mix(1.,1.8,smoothstep(.03,.10,fp))*mix(.16+.95*smoothstep(.42,.74,gn*.55+R1.b*.45),1.,smoothstep(1.5,9.,d)), dark=smoothstep(.46,.10,Fl.r)*.30*(1.-calm)*(1.-open_);
  /* 一大片一大片的碎光，跟著水走。片裡越往中間光點越密；遠近換不同大小的水紋來切，光點在畫面上永遠是細碎的 */
  float ar=max(abs(dx.x*dy.y-dx.y*dy.x),1e-9), fs=pow(fp,.65)*pow(ar/fp,.35), o=clamp(log(fs/.0052)/1.02-.22*uDay,mix(.10,.75,smoothstep(2.,7.,d))*(1.-uDay),3.), o0=smoothstep(.5-.32,.5+.32,o), o1=smoothstep(1.5-.32,1.5+.32,o), o2=smoothstep(2.5-.32,2.5+.32,o); vec4 k=vec4(1.-o0,o0*(1.-o1),o1*(1.-o2),o2); float big=.5; if(o2>.01) big=LANE(ripT,vec2(58.,25.),vec4(.5,.5,.5,.1)).b;
  /* 2026-12-25 碎光改成跟著流線的細亮絲，不再是一片一片的白紙 */
  float pot=.5+dot(k,vec4(gn,R1.b,R0.b,big)-.5)/length(k)*.42+(Fl.r-.48)*.62, pf=Fl.a+.45*(R0.r-.5)+.05*fo+.085*(1.-uDay), pa=smoothstep(.53,.82,pf)*mix(1.,.45,calm)*(1.-.8*open_)*smoothstep(.35,1.3,e), fk=clamp((pot-.98+.60*pa)/(.55+.30*pa),0.,1.); fk=fk*fk*(3.-2.*fk)*smoothstep(0.,.45,pa)*.34; fk=mix(fk,pa*.10,smoothstep(.14,.30,fs))*mix(.24,1.,smoothstep(1.2,6.,d)); vec2 gl=vec2(fk,mix(R1.a,R0.a,o1)*mix(1.,.5,calm))*(1.-foam)*W;
  if(open_>.01){ vec2 S1=vec2(74.,21.), S2=vec2(31.,9.5), qo=X+vec2(vR*13.-t*SP*.62,vR*5.)+(R0.rg-.5)*vec2(4.,2.2); float bl=max(3.,.36/fp); vec4 A1=textureGrad(flowT,qo/S1,dx/S1*bl,dy/S1*bl), A2=textureGrad(flowT,(qo+vec2(t*SP*.10,3.))/S2,dx/S2*bl*.8,dy/S2*bl*.8);   /* 看粗一級的圖：河口外的紋要柔，不要一根一根的線 */ float st1=smoothstep(.26,.95,A1.r)*.62+smoothstep(.36,.95,A2.r)*.38*smoothstep(.25,.70,A1.a); float wd=W*W*open_; silk+=st1*.15*wd*uRiver; plume=wd*(.30+1.3*st1); }   /* 河水是「裡面」比較亮的藍綠，不是浮在上面的白煙 */
  plume=max(plume,(amt*1.5+al*.9)*(.55+.9*Fl.a)); /* 泡沫底下的水有氣泡，會亮一點、綠一點 */
  float lively=1.+.70*max(fo,0.)-.34*max(-fo,0.), Wn=W*(1.-.42*open_);
  float sk=(silk-dark*.25)*lively; if(Wn<.995){ vec4 sw=swell(w,uTime,d), sp=seaSpark(w,d,sw.z,ripT); g=mix(sw.xy,g,Wn); gm=mix(sw.xy*.55,gm,Wn); gl=mix(sp.xy,gl,Wn); sk+=sp.z*(1.-W); if(open_>.01){ float p0=plume, k2=open_*(1.-W); vec2 s2=surf(w,dep,uTime,flowT,g)*k2; plume=mix(p0,plume,k2); fm=max(fm,s2); } }
  if(uDropA.z+uRing.w>.002){ vec2 r=rings(w,g); g+=r; gm+=r*.22;  }
  /* 水滴落進河裡以後，它的光順著水流往前跑：只是原來的流線變亮，前緣柔、後面拖長 */
  float ra=id==1?uRunA.x:uRunA.y; if(ra>.002){ float q=(uRun[id]-vA.x)*uRunL[id]; if(q>-3.&&q<60.){ float b=max(q,0.), en=smoothstep(-2.4,.8,q)*(1.35*exp(-b/4.)+.75*exp(-b/17.))*(id==1?smoothstep(3.,8.,(vA.x-uRunA.z)*uRunL.y):1.), tw=max(.20,fp*1.5)+.9*open_, cy=X.y+.7*(R0.r-.5); lead+=ra*en*(exp(-cy*cy*1.3)*smoothstep(.34,.80,Fl.r)*1.3+exp(-cy*cy/(tw*tw))*(.35+.75*smoothstep(.2,.7,Fl.a)))*mix(1.,.34,open_); } }
  C=water(w,dep,g,gm,fm,sk,gl*lively,calm*W,W,sh,true,1.+.14*max(fo,0.)-.10*max(-fo,0.));
}`;

/* ---------- 海 ---------- */
const SEA_VS = /* glsl */`in vec3 position; uniform mat4 projectionMatrix, viewMatrix; out vec2 vP; void main(){ vP=position.xz; gl_Position=projectionMatrix*viewMatrix*vec4(position.x,0.,position.z,1.); }`;
const SEA_FS = /* glsl */`
in vec2 vP; out vec4 C; uniform sampler2D flowT,ripT;
void main(){
  vec2 w=vP; bool in_=abs(w.y)<HALF-.1&&abs(w.x)<HALF*3.; float d=distance(uCam,vec3(w.x,0.,w.y)), dep=in_?-texture(hT,huv(w)).r:9.; vec3 sh=in_?texture(shT,iuv(w)).rgb:vec3(1.); vec4 sw=swell(w,uTime,d);
  vec2 g=sw.xy, fm=in_?surf(w,dep,uTime,flowT,g):vec2(0.); vec4 sp=seaSpark(w,d,sw.z,ripT); C=water(w,dep,g,sw.xy*.55,fm,sp.z,sp.xy*(1.-fm.x),0.,0.,sh,in_,1.);
}`;

/* ---------- 灰階圖拼回一張 ---------- */
const packFS = (n, k) => `precision highp float; precision highp sampler2D; out vec4 C; uniform sampler2D s; void main(){ ivec2 p=ivec2(gl_FragCoord.xy)*${k}; int h=textureSize(s,0).y/uN; vec4 c=vec4(0.); for(int y=0;y<${k};y++) for(int x=0;x<${k};x++){ ivec2 q=p+ivec2(x,y); ${n.map((ch, i) => ch < 0 ? "" : `c.${"rgba"[i]}+=texelFetch(s,q+ivec2(0,h*${ch}),0).r;`).join(" ")} } C=c/float(${k * k}); }`;

export const waterFiles = (image, base) => Promise.all([...["river-map", "river-flow", "river-ripple", "sea-swell"].map(n => image(base + n + ".webp")), fetch(base + "stones.json").then(r => r.json()).catch(() => ({ riffles: {} }))]);
export async function createWater({ renderer, scene, base, tier, cfg, info, T, U, LU, COMMON, LIGHT, FOGU, tools, files }) {
  const low = tier === "low", k = low ? 2 : 1, an = Math.min(low ? 4 : 8, renderer.capabilities.getMaxAnisotropy()), [bm, bf, br, bs, rocks] = await (files || waterFiles(tools.image, base));
  const pack = ([src, N, chs, wrap, q = k]) => { const w = src.image.width / q, h = src.image.height / N / q, t = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: an, colorSpace: THREE.NoColorSpace, wrapS: wrap, wrapT: wrap }); return { t, p: tools.fullscreen(packFS(chs, q).replace("uN", N), { s: { value: src } }) }; };
  const src = b => tools.pic(b, { mip: false, aniso: 1 }), CL = THREE.ClampToEdgeWrapping, RP = THREE.RepeatWrapping, sm = src(bm), sf = src(bf), sr = src(br), ss = src(bs);
  const jobs = [[sm, 6, [0, 1, 2, 3], CL], [sm, 6, [4, 5], CL], [sf, 4, [0, 1, 2, 3], RP], [sr, 4, [0, 1, 2, 3], RP], [ss, 3, [0, 1, 2], RP]].map(pack); await Promise.all(jobs.map(j => j.p.ready(renderer)));   /* 先在背景編譯，再一格做一件 */
  for (const s of [sm, sf, sr, ss]) await tools.feed(renderer, s, tools.frame); for (const { p, t } of jobs) { p.draw(renderer, t); renderer.setRenderTarget(null); p.m.dispose(); await tools.frame(); } const [mapA, mapB, flowT, ripT, seaT] = jobs.map(j => j.t.texture); for (const t of [sm, sf, sr, ss]) t.dispose(); for (const b of [bm, bf, br, bs]) b.close?.();

  /* 四條帶子 */
  const K = 8, pos = [], A = [], B = [], ix = [];
  KEY.split("").forEach((c, r) => { const { Q, T: D, hw } = ribbon(info.rivers[c]), tau = travel(Q, rocks.riffles[c] || [0, 0], info.run?.[c] || 0), m = Q.length, o = pos.length / 2;
    Q.forEach((p, i) => { for (let j = 0; j <= K; j++) { const v = j / K * 2 - 1; pos.push(p[0] - D[i][1] * v * hw[i], p[1] + D[i][0] * v * hw[i]); A.push(i / (m - 1), v, tau[i], hw[i]); B.push(D[i][0], D[i][1], r); if (i < m - 1 && j < K) { const a = o + i * (K + 1) + j, b = a + K + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } } }); });
  const rg = new THREE.BufferGeometry(); rg.setAttribute("aP", new THREE.Float32BufferAttribute(pos, 2)); rg.setAttribute("aA", new THREE.Float32BufferAttribute(A, 4)); rg.setAttribute("aB", new THREE.Float32BufferAttribute(B, 3)); rg.setIndex(ix); rg.setDrawRange(0, ix.length);
  const lin = (r, g, b) => ({ value: new THREE.Color().setRGB(r, g, b) }), v = x => ({ value: x });
  const u = { ...LU, uRiver: U.uRiver, colT: v(T.colT), nrmT: v(T.nrmT), shT: v(T.shT), seaT: v(seaT), mapA: v(mapA), mapB: v(mapB), flowT: v(flowT), ripT: v(ripT), uSteps: v(cfg.steps), uRefl: v(0), uLift: v(low ? 6 : 0), uPh: v(new THREE.Vector4()), uFo: v(new THREE.Vector4()), uDrop: v(new THREE.Vector4(0, 9, 0, .4)), uDropA: v(new THREE.Vector4()), uRing: v(new THREE.Vector4()), uRun: v(new THREE.Vector4(-1, -1, -1, -1)), uRunL: v(new THREE.Vector4(...KEY.split("").map(c => info.rivers[c].length + EXT - 1))), uRunA: v(new THREE.Vector3()), uRunC: lin(.27, .50, .68), uDeep: lin(.0155, .0310, .0540), uTeal: lin(.0215, .0500, .0615), uOff: lin(.0395, .0730, .1040), uSilk: lin(.080, .138, .180) };
  const mat = (vs, fs, o) => new THREE.RawShaderMaterial({ glslVersion: GLSL3, vertexShader: COMMON + vs, fragmentShader: COMMON + FOGU + LIGHT + LIB + fs, uniforms: u, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, ...o });
  const river = new THREE.Mesh(rg, mat(RIVER_VS, RIVER_FS, { depthWrite: true })); river.frustumCulled = false; river.renderOrder = 2; river.name = "river";
  /* 海：陸地範圍內一塊（河先畫，這裡不重畫），外面一圈到天邊 */
  const grid = () => { const a = [], g = new THREE.BufferGeometry(), p = [], ix = []; for (let x = -192; x <= 192; x += 12) a.push(x); a.push(260, 400, 760, 1300); a.unshift(-1300, -760, -400, -260); const n = a.length; for (const z of a) for (const x of a) p.push(x, 0, z); for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const o = j * n + i; ix.push(o, o + n, o + 1, o + 1, o + n, o + n + 1); } g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; };   /* 切成小格：只用兩個大三角形時，遠近會算不準，某些角度海會蓋掉河 */
  const seaM = mat(SEA_VS, SEA_FS, { depthWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 24 }), sea = new THREE.Mesh(grid(), seaM); sea.frustumCulled = false; sea.renderOrder = 2.1; sea.name = "sea";
  /* 只寫「多遠」（移軸模糊用）：不寫的話，模糊會看到水底，甚至看到水底後面的天空 */
  const far = new THREE.Mesh(sea.geometry, new THREE.RawShaderMaterial({ glslVersion: GLSL3, vertexShader: "precision highp float;\n" + SEA_VS, fragmentShader: "precision highp float; in vec2 vP; out vec4 C; uniform vec3 uCam; void main(){ C=vec4(0.,0.,0.,distance(uCam,vec3(vP.x,0.,vP.y))); }", uniforms: { uCam: LU.uCam }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -24, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.ZeroFactor })); far.frustumCulled = false; far.renderOrder = 2.2; far.name = "water-distance"; scene.add(river, sea, far);

  let on = -1, last = 0; const spd = [1, 1, 1, 1];
  return { mesh: river, sea, u, focus(id) { on = id ? IDS[id] ?? -1 : -1; },
    update(cam, t) { const dt = t - last, jump = dt < 0 || dt > .5, e = jump ? 1 : 1 - Math.exp(-dt * 6), f = u.uFo.value, p = u.uPh.value, day = u.uDay.value; last = t; u.uRefl.value = cfg.steps ? 1 - THREE.MathUtils.smoothstep(cam.position.y, 9, 19) : 0;
      for (let i = 0; i < 4; i++) { const c = "xyzw"[i], want = on < 0 ? 0 : on === i ? 1 : -1; f[c] += (want - f[c]) * e; spd[i] += ((want > 0 ? 1.3 : want < 0 ? .8 : 1) - spd[i]) * e; p[c] = jump ? t : p[c] + dt * spd[i] * (.9 + .4 * day); } } };
}
