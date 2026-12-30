/* 結尾：四個投資領域匯聚成 LOGO（2026-12-29，立體版）
   四顆玻璃球從鏡頭後面游過來，繞著同一個斜斜的圓往裡轉（真的有前後：轉到前面變大、轉到後面變小），球裡的圖化成清水，
   落到圓上就變成水流：三顆順著圓環、一顆順著上面的藍色葉子往前流，流過的地方留下玻璃，接起來的時候一圈水波盪開，周圍的小水滴也捲進來。
   圓一邊合一邊轉正，合好就是首頁手機第一幕那顆玻璃 LOGO。

   整顆是真的立體：每一點順著視線走進去，碰到玻璃就折進去、在裡面走到另一面再折出來（走不出來就在裡面彈一次），看到的是後面真正的海。
   沒有模型檔：輪廓是一張「離邊緣多遠」的小圖（scene.bin），加上厚度和圓角就是立體；球和水流是算的，黏在一起。

   整段只看 p（最後一段走到幾成，0–1，由捲動帶著走，page.js 給的），沒有自己的時鐘，所以往回捲就是原路倒回四顆球。
   快慢在 page.js 的 last（這一段多久）和 back（倒回去快幾倍）；這裡的 TIME 是「走到幾成時做什麼」，PLACE 是 LOGO 的大小和位置。 */
(() => {
  "use strict";
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, inout = x => x * x * x * (x * (x * 6 - 15) + 10), TAU = Math.PI * 2;
  const TIME = {
    lag: .035,                    // 前三顆一顆比一顆晚多少出現
    join: .34,                    // 最後一顆球（還在畫面上的那顆）滑進圓裡
    clear: [.30, .45],            // 球裡的圖化成清水
    land: .47,                    // 落到圓上，開始流
    pour: .80,                    // 流到接起來（落下到合好的幾成）
    done: .95,                    // 完全合好
    turn: [.16, .93],             // 圓從斜的轉到正面
    words: [.72, .96],            // 標題升起
    flash: [.93, 1.6]             // 走到幾成以後，一道光沿著圓環走一圈；走幾秒
  };
  const TILT = { pitch: -1.02, yaw: .50 };     // 一開始圓有多斜（弧度）：上緣往後倒、往左偏
  const PLACE = {                 // LOGO 的大小和位置：畫面高、寬的幾成（電腦 / 手機直式 / 手機橫放）
    wide: { h: .455, w: .40, y: .366 }, tall: { h: .345, w: .70, y: .385 }, low: { h: .41, w: .4, y: .272 }
  };
  /* 三顆在圓環上各從哪裡開始流、第四顆從葉子的尖端開始（順時針轉幾圈，0 ＝ 正上方）；各流多遠 */
  const FROM = [-.015, 1 / 3, 2 / 3, .772], RUN = [.372, .357, .325, .222], EVEN = [0, .25, .5, .75];
  const EYE = 3.248, BOX = 1.04, SIZE = .104;      // 眼睛多遠、畫的方塊多大、落下時的球多大（LOGO 的高 ＝ 1）

  const VERT = `#version 300 es
uniform vec4 uBox; out vec2 v; void main(){ vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1); v=mix(uBox.xy,uBox.zw,p); gl_Position=vec4(v*2.-1.,0.,1.); }`;
  const FRAG = o => `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 v; out vec4 C;
uniform sampler2D uPic,uFa,uFd,uNet; uniform vec4 uG,uL,uOrb[4],uFl,uK,uW; uniform vec3 uEye; uniform mat3 uR; uniform vec2 uS,uUnit; uniform float uT,uPx,uLod,uWave; uniform ivec3 uN;
const float H=${o.half.toFixed(5)}, IOR=1.50, TAU=6.28318530718, CUT=-.0203; const vec4 FB=vec4(${o.box.map(n => n.toFixed(4)).join(",")}); const vec2 RC=vec2(${o.c}), MEET=vec2(${o.meet.map(n => n.toFixed(4)).join(",")});
const vec3 L=vec3(-.147,.898,-.415), SUNC=vec3(.842,.961,1.), BLUEA=vec3(.150,.540,.900), BLUEB=vec3(.018,.170,.600), DEEP=vec3(.42,.68,.83);
float leaf, Hh, rr, deepIn, safe;
/* 輪廓。f：xy 往外的方向（中間 0、邊緣 1）、z 離邊緣多遠（外面是負的）、w 那裡的半寬 */
vec4 raw(vec2 p){ vec2 c=clamp(p,FB.xy+.004,FB.xy+FB.zw-.004), u=(c-FB.xy)/FB.zw; vec4 a=textureLod(uFa,u,0.); leaf=a.a; return vec4(a.xy,textureLod(uFd,u,0.).r-length(p-c),max(a.z,.006)); }
vec4 fld(vec2 p){
  vec4 f=raw(p); Hh=H; rr=min(.024,f.w*.85); safe=9.; if(uK.y>.5)return f;
  safe=max(-f.z,.045); if(p.y>.04)safe=min(safe,abs(p.x-CUT)+.012);      // 還沒長出來的地方旁邊可能已經有玻璃：一步不能跨太大
  /* 水流到哪裡，玻璃才長到哪裡：剛流過的地方細細圓圓的，過一會兒才漲成 LOGO 的筆劃 */
  vec2 c=p-RC; float R=max(length(c),.16), th=atan(c.x,c.y)/TAU, k=TAU*R, g, age, sd; th=th<0.?th+1.:th;
  if(leaf>.5){ if(th<.4)th+=1.; float a=uL.w-th, b=th-${(FROM[3] - .02).toFixed(4)}; age=a*k; sd=clamp((b-a)*k*14.,-1.,1.); g=min(a,b)*k; }
  else { if(c.y>0.&&p.x<RC.x&&(p.x>CUT?p.y>MEET.y:p.y<MEET.x&&p.y-MEET.y>CUT-p.x))th-=1.; vec3 b=th-vec3(-.06,${FROM[1].toFixed(4)},${FROM[2].toFixed(4)}), a=uL.xyz-th, m=min(a,b)*k; float q=.045, h1=clamp(.5+.5*(m.x-m.y)/q,0.,1.), x1=mix(m.y,m.x,h1)+q*h1*(1.-h1), h2=clamp(.5+.5*(x1-m.z)/q,0.,1.); g=mix(m.z,x1,h2)+q*h2*(1.-h2);
    /* 每一段的開頭跟著前一段：前一段流到了才漲起來，接縫才不會有一條線 */
    age=(b.z>0.?min(a.z,max(a.y,0.)+b.z*2.6):b.y>0.?min(a.y,max(a.x,0.)+b.y*2.6):a.x)*k; vec3 e=clamp((b-a)*k*14.,-1.,1.); sd=mix(e.z,mix(e.y,e.x,h1),h2); }
  age+=uK.w; float u=smoothstep(-.03,.36,age), st=smoothstep(.12,.72,age), we=f.w*mix(.42,1.,u), md=f.w-f.z; f.xy*=min(f.w/we,1./max(length(f.xy),.02)); f.z=we-md; f.w=we;
  Hh=mix(min(H,we*1.10+.010),H,st); rr=mix(min(we,Hh)*.90,rr,st);
  float k1=.05, h=clamp(.5+.5*(f.z-g)/k1,0.,1.); vec2 n=vec2(c.y,-c.x)/R*sd*(1.-clamp(g/f.w,0.,1.)); f.xy=mix(f.xy,n,h); f.z=mix(f.z,g,h)-k1*h*(1.-h);
  return f; }
/* 立體：輪廓加厚度、圓角，再和球黏在一起 */
float solid(vec4 f,float z){ vec2 e=vec2(-f.z,abs(z)-Hh)+rr; return length(max(e,0.))+min(max(e.x,e.y),0.)-rr; }
float map(vec3 p){ float d=solid(fld(p.xy),p.z); if(uK.y>.5)return d; for(int i=0;i<4;i++){ if(uOrb[i].w<.0005)continue; float s=length(p-uOrb[i].xyz)-uOrb[i].w, h=clamp(.5+.5*(d-s)/uK.x,0.,1.); d=mix(d,s,h)-uK.x*h*(1.-h); } return d; }
vec3 skin(vec4 f,float s){ float a=min(length(f.xy),1.), b=1.-clamp(f.z/min(.028,max(f.w,.008)),0.,1.), k=1.-(1.-.95*a)*(1.-b); vec2 n=f.xy/max(a,1e-4)*min(k,.985); return vec3(n,s*sqrt(1.-dot(n,n))); }
vec3 norm(vec3 p,out vec4 f,out float face){
  f=fld(p.xy); vec2 e=vec2(-f.z,abs(p.z)-Hh)+rr, g=e.x>0.&&e.y>0.?normalize(e):e.x>e.y?vec2(1.,0.):vec2(0.,1.); float sz=p.z<0.?-1.:1.; face=smoothstep(.05,.6,g.y);
  vec3 N=normalize(mix(vec3(f.xy/max(length(f.xy),1e-3)*g.x,g.y*sz),skin(f,sz),face));
  /* 接起來時盪開的水波 */
  if(uW.x>.002){ vec2 c=p.xy-RC; float R=max(length(c),.16), th=fract(atan(c.x,c.y)/TAU+1.), s=min(min(abs(th-${FROM[1].toFixed(4)}),abs(th-${FROM[2].toFixed(4)})),min(th,1.-th))*TAU*R, q=(s-uW.y)/uW.z; float side=th<${(FROM[1] / 2).toFixed(4)}||(th>${FROM[1].toFixed(4)}&&th<.5)||(th>${FROM[2].toFixed(4)}&&th<.8333)?1.:-1.; N=normalize(N+vec3(vec2(c.y,-c.x)/R*side*sin(q*2.6)*exp(-q*q)*uW.x,0.)); }
  if(uK.y<.5){ float d=solid(f,p.z); for(int i=0;i<4;i++){ float r=uOrb[i].w; if(r<.0005)continue; vec3 o=p-uOrb[i].xyz; float s=length(o)-r, h=clamp(.5+.5*(d-s)/uK.x,0.,1.); d=mix(d,s,h)-uK.x*h*(1.-h); N=normalize(mix(N,o/max(length(o),1e-4),h)); f=mix(f,vec4(o.xy/r,r-length(o.xy),r),h); face=mix(face,1.,h); leaf=mix(leaf,i==3?1.:0.,h); } }
  return N; }
vec2 off(vec3 d){ return d.xy/(abs(d.z)+.42); }
/* 從玻璃出去的光看到什麼：照方向在海的畫面上找；紅綠藍折得不一樣多，邊緣才有一點點彩色 */
vec3 sea(vec3 d,vec2 ov,float m){
  vec2 q=(off(d)-ov)*1.6; float l=length(q), n=min(l*2.5,1.); q+=n*.035*vec2(sin(d.y*21.+uT*2.1+d.x*8.),sin(d.x*17.-uT*1.7+d.y*9.)); vec2 o=q*uUnit, e=o*.042; o+=v; m=max(m,2.4*smoothstep(0.,1.3,l)); float far=exp2(m)*.55; m+=uLod;
  vec3 A=textureLod(uPic,o-e,m).rgb, M=textureLod(uPic,o,m).rgb, B=textureLod(uPic,o+e,m).rgb, c=vec3(A.r,M.g,B.b); c*=c;
  float up=smoothstep(0.,.8,d.y), s=max(dot(d,L),0.), calm=1./(1.+far*far*.012); c*=1.+up*1.05*(1.+.35*uWave); c+=c*c*.9*calm; c*=mix(vec3(1.),DEEP,smoothstep(.1,-.7,d.y))*mix(1.,.62,smoothstep(-.2,.6,d.z));
  return c+SUNC*pow(s,46.)*1.9*calm*(.7+.3*sin(d.x*31.+uT*1.9)*sin(d.y*27.-uT*1.4)); }
vec3 haze(vec3 d,vec2 ov,float m){ vec2 q=(off(d)-ov)*1.6; vec3 c=textureLod(uPic,v+q*uUnit,m+uLod).rgb; c*=c; c*=1.+smoothstep(0.,.8,d.y)*1.2*(1.+.35*uWave); c+=c*c*.8; return c*mix(vec3(1.),DEEP,smoothstep(.1,-.7,d.y))*mix(1.,.62,smoothstep(-.2,.6,d.z)); }
vec3 glass(vec3 P,float net){
  vec4 f; float face; vec3 V=normalize(P-uEye), Pw=uR*P, N=norm(P,f,face); float lf=leaf, c=-dot(N,V); deepIn=f.z*face; if(c<.05){ N=normalize(N-V*(.05-c)); c=max(-dot(N,V),.05); }
  float F0=(IOR-1.)/(IOR+1.); F0*=F0; float F=F0+(1.-F0)*pow(1.-c,5.); vec2 ov=off(uR*V);
  float up=clamp(dot((P.xy-vec2(-.4036,-.0215))/vec2(.3833,.5211),vec2(.7,.3)),0.,1.); vec3 blue=mix(BLUEA,BLUEB,up), ab=mix(vec3(1.70,.66,.40),-log(blue)*2.5,lf);
  /* 在玻璃裡面走：碰到另一面，一部分折出去，一部分彈回來再走一次 */
  vec3 t=refract(V,N,1./IOR), p=P, g=vec3(0.), thr=vec3(1.); float first=1.;
  for(int b=0;b<uN.z;b++){
    float s=.004; for(int i=0;i<uN.y;i++){ float h=-map(p+t*s); if(h<.0014)break; s+=max(h,.0035); if(s>1.2)break; }
    p+=t*s; vec4 h; float fc; vec3 n=norm(p,h,fc); float dn=dot(t,n); if(dn<.03){ n=normalize(n+t*(.03-dn)); dn=max(dot(t,n),.03); }
    thr*=exp(-ab*(s+.045*first)); vec3 o=refract(t,-n,IOR); float w=0.; if(dot(o,o)>0.)w=(1.-(F0+(1.-F0)*pow(1.-clamp(dot(o,n),0.,1.),5.)))*smoothstep(0.,.35,dot(o,n));
    if(w>0.)g+=thr*w*sea(uR*o,ov,mix(3.2,mix(1.1,2.8,smoothstep(.55,.97,length(f.xy))),face)+(1.-first)*1.6); thr*=1.-w; t=reflect(t,n); first=0.; if(max(thr.g,thr.b)<.04)break; }
  g+=thr*haze(uR*t,ov,3.2)*mix(.85,.62,uK.y);
  float jn=min(length(P.xy-vec2(CUT,MEET.x)),length(P.xy-vec2(CUT,MEET.y))); vec3 j=textureLod(uPic,v,2.+uLod).rgb; g=mix(j*j*1.3*mix(vec3(1.),blue,lf),g,mix(1.,smoothstep(.012,.05,jn),uFl.z));
  g+=blue*blue*.10*lf*(.4+.6*c)+vec3(.60,.86,.95)*.030*(1.-lf)*smoothstep(0.,.05,f.w)*(.35+.65*smoothstep(-.5,.45,Pw.y));
  vec3 Nw=uR*N, rd=uR*reflect(V,N), r=(haze(rd,ov,mix(3.,2.2,face))+SUNC*pow(max(dot(rd,L),0.),60.)*2.0)*1.3, col=g*(1.-F)+r*F;
  vec2 e=normalize((uR*vec3(f.xy,0.)).xy+1e-4); float rim=pow(1.-c,3.4), low=smoothstep(.95,.1,f.z/max(f.w,.01))*pow(max(dot(e,vec2(.2,-.98)),0.),1.5);
  col+=mix(vec3(.80,.95,1.),blue*1.3+.16,lf*.5)*rim*.92*(.22+.78*smoothstep(-.35,.8,Nw.y));
  /* 稜線：正面和側面交界那一圈，薄薄一條亮邊 */
  float ed=f.z/max(uPx*1.5,.0032), line=exp(-(ed-1.6)*(ed-1.6)*.55)*face; col+=mix(vec3(.86,.97,1.),blue*1.2+.35,lf*.45)*line*(.10+.62*pow(max(dot(e,normalize(vec2(-.42,.91))),0.),1.6)+.30*pow(max(dot(e,vec2(.35,-.937)),0.),3.));
  col+=mix(vec3(.585,.813,.871),blue*1.2+.06,lf*.8)*low*.10*(.45+1.3*net+.35*uWave)*face;
  col+=mix(vec3(.75,.95,1.),blue*1.4+.12,lf*.7)*net*.55*(.3+.7*clamp(Nw.y+.45,0.,1.))*smoothstep(-.6,.35,Pw.y)*(1.+.8*uWave);
  /* 合起來以後，一道光沿著筆劃走一圈 */
  if(uFl.y>.002){ vec2 q=P.xy-RC; float th=lf>.5?1.02+.22*(P.x+.40)/.38:fract(atan(q.x,q.y)/TAU+1.), d=(th-uFl.x)/.075; col+=mix(vec3(.72,.93,1.),blue*1.3+.25,lf*.6)*exp(-d*d)*uFl.y*(.14+1.5*rim+.55*smoothstep(.5,1.,1.-f.z/f.w)); }
  col*=mix(.74,1.,smoothstep(-.6,.4,Pw.y));
  return mix(col,1.03-.45*exp(-(col-.58)/.45),step(.58,col)); }
vec4 shade(vec2 q,out float near){
  vec3 d=normalize(vec3(q,-${EYE}))*uR; float zb=uK.z, sg=d.z<0.?1.:-1., dz=abs(d.z)<1e-3?-sg*1e-3:d.z, t=(sg*zb-uEye.z)/dz, te=(-sg*zb-uEye.z)/dz, m=1e3, tm=t; bool hit=false;
  for(int i=0;i<uN.x;i++){ float h=map(uEye+d*t); if(h<m){ m=h; tm=t; } if(h<uPx*.15){ hit=true; break; } t+=max(min(h*.94,safe),uPx*.5); if(t>te)break; }
  near=m; float cov=hit?1.:clamp(1.-m/uPx,0.,1.); vec4 o=vec4(0.);
  /* 玻璃旁邊的水：貼著邊亮一點，外面落一片很淡的影子，LOGO 才浮得起來 */
  if(cov<1.){ float g=max(m,0.), e=smoothstep(${BOX},.66,max(abs(q.x),abs(q.y))), A=.25*exp(-g*mix(26.,7.5,uW.w))*e*uG.w, B=.15*exp(-g*mix(34.,17.,uW.w))*e*uG.w; vec3 dk=vec3(.018,.070,.145), lt=vec3(.43,.78,.90); o=vec4(dk*A*(1.-B)+lt*B*.8,A+B*.55-A*B*.55); }
  if(cov>0.){ vec3 P=uEye+d*tm, c; float nl=max(log2(.8*uPx*float(textureSize(uNet,0).x)),0.), net=clamp(min(textureLod(uNet,(uR*P).xy*.62+uT*vec2(.017,.012),nl).r,textureLod(uNet,(uR*P).yx*.87-uT*vec2(.013,.019),nl).r)-.80,0.,2.)*.60;
    c=glass(P,net);
    vec3 w0=textureLod(uPic,v,5.+uLod).rgb; w0*=w0; c=mix(c,w0,clamp(.06*(1.-1.1*(uR*P).y),0.,.6)); o=mix(o,vec4(sqrt(max(c,0.)),1.),cov); }
  return o; }
const vec2 AA[4]=vec2[4](vec2(.125,.375),vec2(-.125,-.375),vec2(.375,-.125),vec2(-.375,.125));
void main(){
  vec2 s=vec2(v.x,1.-v.y)*uS, q=vec2(s.x-uG.x,uG.y-s.y)/uG.z; if(max(abs(q.x),abs(q.y))>${BOX})discard;
  float m, x; deepIn=0.; vec4 o=shade(q+AA[0]*uPx,m); int n=int(uFl.w); if(deepIn>uPx*9.)n=min(n,2); if(m<uPx*1.6&&n>1){ for(int i=1;i<n;i++)o+=shade(q+AA[i]*uPx,x); o/=float(n); }
  C=o*uG.w; }`;

  window.GO_GATHER = (gl, env) => {
    const Fd = env.field, P = env.make(VERT, FRAG(Fd)), vao = gl.createVertexArray();
    const G = { p: 0, on: false, busy: false, ready: false, words: 0, TIME, PLACE, TILT, room: [0, 0, 0, 0], beads: [], quality: 1 };
    env.done(P).then(() => { gl.useProgram(P.p); gl.uniform1i(P.u.uPic, 0); gl.uniform1i(P.u.uFa, 1); gl.uniform1i(P.u.uFd, 2); gl.uniform1i(P.u.uNet, 3); G.ready = true; }).catch(e => console.warn("gather:", e));
    let W = 1, H = 1, cx = 0, cy = 0, unit = 100, live = 0, glow = 0, shine = 0, R = [1, 0, 0, 0, 1, 0, 0, 0, 1], full = false; const RC = Fd.c;
    const balls = FROM.map(() => ({ x: 0, y: 0, R: 1, a: 0, k: 1, on: false, o: [0, 0, 0, 0] })), head = [0, 0, 0, 0];
    /* 中線：轉到哪裡，離圓心多遠、多寬 */
    const ride = (T, th) => { const x = clamp(th) * (T.length - 1), i = Math.min(T.length - 2, Math.floor(x)), f = x - i; return [mix(T[i][0], T[i + 1][0], f), mix(T[i][1], T[i + 1][1], f)]; }, even = T => { for (let n = 0; n < 5; n++) { const a = T.map(v => [...v]); for (let i = 1; i < T.length - 1; i++) if (a[i][1] > 0 && a[i - 1][1] > 0 && a[i + 1][1] > 0) T[i] = [0, 1].map(k => (a[i - 1][k] + 2 * a[i][k] + a[i + 1][k]) / 4); } return T; };
    const ring = even(Fd.ring), sail = even(Fd.sail), line = (i, th) => { const T = i === 3 ? sail : ring; return ride(T, clamp(th, i === 3 ? .785 : .004, i === 3 ? .965 : .975)); };
    const at = (th, q, z = 0) => [RC[0] + q * Math.sin(th * TAU), RC[1] + q * Math.cos(th * TAU), z], spin = o => [0, 1, 2].map(k => R[k] * o[0] + R[3 + k] * o[1] + R[6 + k] * o[2]), seen = w => { const s = EYE / (EYE - w[2]); return [cx + w[0] * s * unit, cy - w[1] * s * unit, s]; };
    const span = TIME.done - TIME.land, SPEED = 2 / (TIME.pour * span), flow = h => 1 - (1 - h) * (1 - h);      // 落下那一刻，轉的速度和流的速度接得上
    /* 捲進來的小水滴：每一滴等水流過了才落下去 */
    let seed = 77; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647, dew = Array.from({ length: 46 }, (_, n) => { const i = n % 5 === 4 ? 3 : n % 3, e = .08 + .84 * rnd(), th = FROM[i] + RUN[i] * e; return { i, th, p: Math.min(.93, TIME.land + span * TIME.pour * (1 - Math.sqrt(1 - e)) + .02 + .10 * rnd()), r: mix(.007, .026, Math.pow(rnd(), 1.8)), z: rnd() * 2 - 1, w: rnd(), id: rnd(), len: mix(.22, .40, rnd()), lit: 1 }; });

    /* dt 秒；p ＝ 最後一段走到幾成（0–1）；look ＝ 滑鼠（-1–1） */
    G.step = (dt, p, w, h, still, look) => {
      W = w; H = h; const pl = w / h < 1 ? PLACE.tall : h < 520 ? PLACE.low : PLACE.wide; unit = Math.min(pl.h * h, pl.w * w / .807); cx = w / 2; cy = pl.y * h;
      G.p = p; G.on = G.ready && p > 0; G.words = ss(...TIME.words, p); G.beads.length = 0; if (!G.on) { glow = 0; G.busy = false; return; }
      const q = clamp((p - TIME.land) / span), h0 = clamp(q / TIME.pour); G.q = q; full = q >= 1;
      /* 光走一圈是合起來以後的事，用自己的時間；一往回捲就跟著淡掉 */
      shine = ss(TIME.flash[0] - .06, TIME.flash[0], p); glow = shine > 0 ? clamp(glow + (p >= TIME.flash[0] ? dt / TIME.flash[1] : 0)) : 0; if (still) glow = 1; G.busy = glow > 0 && glow < 1;
      /* 轉正；合起來以後輕輕地晃、跟著滑鼠：幅度跟著 p 長出來，所以倒回去的時候也是慢慢擺正，不會跳 */
      live += dt; const calm = still ? 0 : ss(.62, 1, q), T = live * TAU, tip = 1 - inout(clamp((p - TIME.turn[0]) / (TIME.turn[1] - TIME.turn[0]))), yaw = TILT.yaw * tip + calm * (.13 + .17 * Math.sin(T / 14) + look[0] * .24), pitch = TILT.pitch * tip + calm * (.028 * Math.sin(T / 9) + look[1] * .12);
      const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch); R = [a, d * b, -c * b, 0, c, d, b, -d * a, c * a];   // 一欄一欄；Rx(pitch) Ry(yaw)
      G.room = [cx, cy, unit * .60, ss(.22, .5, p)];
      const s = Math.max(0, TIME.land - p), wide = w / h < 1 ? .62 : 1;
      FROM.forEach((th0, i) => { const o = balls[i], last = i === 3;
        /* 還沒落下：順時針繞著圓轉，越轉越近 */
        const come = last ? 1 : clamp((p - .015 - i * TIME.lag) / (TIME.land - .03 - i * TIME.lag)), far = 1 - come;
        const th = th0 - SPEED * RUN[i] * s + (EVEN[i] - (th0 < 0 ? 0 : th0)) * ss(.03, .30, s), e = flow(h0); head[i] = th0 + RUN[i] * e - .09 * (1 - ss(0, .07, q)) + (i > 1 ? .13 * ss(.72, .97, q) : 0);      // 最後兩股流過切口一點，切口才會是利的
        const now = s > 0 ? th : th0 + (RUN[i] - (last ? .03 : .028)) * e, [rho, half] = line(i, s > 0 ? th0 : now), lift = s > 0 ? wide * (1.05 * Math.pow(s / TIME.land, 1.7)) : 0;
        const r = s > 0 ? mix(SIZE, SIZE * 1.5, ss(0, .30, s)) : mix(SIZE, Math.min(half, .072) * .62, ss(.05, .97, h0));
        const obj = at(now, rho + lift), wo = spin(obj), z = last ? 0 : 4.3 * Math.pow(far, 2.1); wo[1] += z * .34; wo[2] += z * .94;
        const back = [0, 1, 2].map(k => R[k * 3] * wo[0] + R[k * 3 + 1] * wo[1] + R[k * 3 + 2] * wo[2]);
        o.o = [...back, full ? 0 : r]; o.on = p > TIME.clear[0] - .02 && !full;
        if (wo[2] > EYE - .25) { o.a = 0; o.x = o.y = -1e4; o.R = 1; } else { const m = seen(wo); o.x = m[0]; o.y = m[1]; o.R = r * unit * EYE / Math.sqrt(Math.max((EYE - wo[2]) ** 2 - r * r, .01)); o.a = 1 - ss(TIME.clear[0] + i * .012, TIME.clear[1] - (3 - i) * .012, p); }
        o.k = last ? inout(clamp(p / TIME.join)) : 1; });
      if (!still) for (const m of dew) { const x = m.p - p; if (x <= 0 || x > m.len) continue; const f = x / m.len, [rho] = line(m.i, m.th), wo = spin(at(m.th - .62 * f * m.len / .3, rho + wide * 1.15 * Math.pow(f, 1.5) * (.5 + m.w), (.04 + .9 * Math.pow(f, 1.2)) * m.z)), g = seen(wo); m.x = g[0]; m.y = g[1]; m.r0 ??= m.r; G.beads.push({ x: g[0], y: g[1], r: m.r0 * unit * g[2], d: 11 * (EYE - wo[2]) / EYE * (1 + 1.4 * (wo[2] > 0 ? -.3 : .2) * f), a: (1 - ss(.72, 1, f)) * ss(0, .05, f), id: m.id }); }
    };
    G.ball = i => balls[i];
    /* 畫一個方塊，剛好蓋住 LOGO。畫布上已經有海 */
    G.draw = (S, dpr, time, wave) => {
      if (!G.on || !G.ready) return; const vis = ss(TIME.clear[0] - .02, TIME.clear[0], G.p); if (vis <= 0) return; const u = P.u, B = BOX * unit, x0 = clamp((cx - B) / W), x1 = clamp((cx + B) / W), y0 = clamp(1 - (cy + B) / H), y1 = clamp(1 - (cy - B) / H), q = G.q;
      const wet = 1 - ss(.55, .98, q), meet = clamp((q - TIME.pour * .86) / (1 - TIME.pour * .86)), sharp = dpr < 1.7 ? 4 : 2;
      gl.useProgram(P.p); env.use(0, env.tex); env.use(1, Fd.a); env.use(2, Fd.d); env.use(3, env.net);
      gl.uniform4f(u.uBox, x0, y0, x1, y1); gl.uniform4f(u.uG, cx, cy, unit, vis); gl.uniform2f(u.uS, W, H); gl.uniformMatrix3fv(u.uR, false, R); gl.uniform3f(u.uEye, R[2] * EYE, R[5] * EYE, R[8] * EYE);
      gl.uniform4f(u.uL, ...head); gl.uniform4f(u.uK, .095 * wet + .0006, full ? 1 : 0, full ? Fd.half + .001 : Math.max(Fd.half, ...balls.map(o => Math.abs(o.o[2]) + o.o[3])) + .03, 1.3 * ss(.60, 1, q)); gl.uniform4fv(u.uOrb, balls.flatMap(o => o.on ? o.o : [0, 0, 0, 0]));
      gl.uniform4f(u.uW, meet > 0 && meet < 1 ? .42 * Math.pow(1 - meet, 1.6) * ss(0, .12, meet) : 0, meet * .62, .045 + .05 * meet, ss(.80, 1, q));
      gl.uniform4f(u.uFl, mix(-.1, 1.35, glow), Math.sin(Math.PI * glow) * 1.1 * shine, ss(.8, 1, q), Math.max(1, (q > .92 ? sharp : sharp / 2) / (G.slow ? 2 : 1))); gl.uniform3i(u.uN, full ? 48 : 56, full ? 18 : 20, 2);
      gl.uniform1f(u.uT, time); gl.uniform1f(u.uPx, 1 / unit / dpr); gl.uniform1f(u.uWave, wave); gl.uniform2f(u.uUnit, unit / W, unit / H); gl.uniform1f(u.uLod, Math.log2(Math.max(.25, env.h * unit / H / 571)));
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null); gl.disable(gl.BLEND);
    };
    return G;
  };
})();
