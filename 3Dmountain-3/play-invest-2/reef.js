/* 投資項目的水下（2026-12-29，第三版）
   一條真的海底峽谷，鏡頭一路往前游，礁石從兩側滑過，中間沒有換景。
     礁石、沙地、鏡頭走的路   和 12-24 影片那一版同一套模型（images/units/go-2/sea）
     水面                     首頁（index-v5-live-card）那張海的水面攤平成一塊，可以一直接下去（ceil.webp，做法在 bake/ceil.py）
     光束                     只有一點點：全部順著同一個太陽平行照下來，越深越散越淡，碰到石頭或沙地就停；固定在水裡，往前游會穿過去
     長浪                     和首頁同一條算式：每 7.5 秒從遠處走到眼前，水面、光束、礁石上的光網一起亮
   海只算到畫面看得出差別的大小；玻璃球、LOGO、字用螢幕的完整解析度。

   要調的在 MOODS（每一站的水色和光）、EYE（每一站游多深）、LOOK（整體質感）。 */
(() => {
  "use strict";
  const ME = new URL(document.currentScript.src), HERE = new URL("./", ME).href, VER = ME.search, MODEL = new URL("../images/units/go-2/sea/", HERE).href;      // 改了檔案就把頁面裡的 ?v= 加一，手機才不會拿到舊的
  const PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, inout = x => x * x * x * (x * (x * 6 - 15) + 10);

  /* 每一站的水：h 平看過去的水、d 往下看、u 往上看；k 水吃掉多少光（紅 綠 藍，每公尺）；sun 日光、amb 環境光、ray 光束、net 光網、win 水面有多亮 */
  const MOODS = {
    open:   { h: "#385b76", d: "#182e47", u: "#5a8aa6", k: [.100, .062, .047], sun: 1.42, amb: .60, ray: 1.05, net: 1.10, win: 1.00 },
    quant:  { h: "#355f79", d: "#17334b", u: "#548ea9", k: [.102, .060, .046], sun: 1.46, amb: .62, ray: .90, net: 1.25, win: 1.02 },
    equity: { h: "#3f6782", d: "#1c3a53", u: "#6394ae", k: [.100, .060, .046], sun: 1.46, amb: .64, ray: 1.00, net: 1.10, win: 1.06 },
    ipo:    { h: "#305869", d: "#152f42", u: "#4e8294", k: [.106, .060, .049], sun: 1.34, amb: .58, ray: .90, net: 1.10, win: .92 },
    deriv:  { h: "#2a4966", d: "#12263d", u: "#44708f", k: [.106, .066, .049], sun: 1.12, amb: .48, ray: .90, net: 1.00, win: .78 },
    end:    { h: "#3e6781", d: "#1b3850", u: "#6399b3", k: [.098, .060, .046], sun: 1.48, amb: .62, ray: 1.02, net: 1.05, win: 1.14 }
  };
  const ORDER = ["open", "open", "quant", "equity", "ipo", "deriv", "end", "end", "end"];      // 從第一站前面 30 公尺開始，每 27 公尺一格
  const EYE = [-6.6, -6.6, -6.4, -5.6, -7.4, -9.6, -6.6, -5.6, -5.6];                            // 每一站離水面多深（公尺）
  const LOOK = { fov: 45, pitch: .070, exposure: 1.55, beam: [.42, .80, 1.0], ray: .34, ahead: 18, near: [2.3, .13] };      // 視角、抬頭多少、曝光；光束的顏色、多濃（0 ＝ 沒有）、從鏡頭前面幾公尺的水面穿進來；直的畫面往右靠幾公尺、往右轉多少
  /* 每一站的光從水面的這幾個地方穿進來，寫的是「落在沙地上的哪裡」：離中線幾公尺、前後幾公尺、多粗、多強。中間 ±5 公尺都是空沙地，不會穿過石頭 */
  const SPOTS = [[-3.5, 1.6, .70, .80], [-1.3, -1.4, 1.00, 1.15], [.9, 1.2, .62, .85], [2.7, -2.2, .90, 1.05], [4.3, .8, .55, .65]], DEEP = 10;
  const STEP = 27, AT = ORDER.map((_, i) => i ? (i - 1) * STEP : -30);
  const lin = s => [1, 3, 5].map(i => Math.pow(parseInt(s.substr(i, 2), 16) / 255, 2.2)); for (const m of Object.values(MOODS)) for (const k of "hdu") { const c = lin(m[k]); m[k] = c.map(v => -Math.log(1 - v) / LOOK.exposure); }      // 寫的是螢幕上看到的顏色，換算成光
  const leg = (s, hold, soft) => { let i = 0; while (i < AT.length - 2 && s >= AT[i + 1]) i++; const t = clamp((clamp((s - AT[i]) / (AT[i + 1] - AT[i])) - hold / 2) / (1 - hold)); return [i, soft ? t * t * (3 - 2 * t) : inout(t)]; };
  const mood = s => { const [i, t] = leg(s + 3, 0, true), a = MOODS[ORDER[i]], b = MOODS[ORDER[i + 1]], o = {}; for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((v, j) => mix(v, b[k][j], t)) : mix(a[k], b[k], t); return o; };
  const curve = s => 3 * Math.sin(2 * PI * s / 94) + Math.sin(2 * PI * s / 49 + 1) - Math.sin(1), deep = s => { const [i, t] = leg(s, .16); return mix(EYE[i], EYE[i + 1], t); };
  const swellAt = (x, z, t) => { const a = z * .3696 + x * .07 - t * .8378 + .9 * Math.sin(x * .19 + t * .11), e = .5 + .5 * Math.sin(a), b = .5 + .5 * Math.sin(z * .113 - x * .05 - t * .3307); return e * e * (.62 + .38 * b) + .10 * b; };

  /* ---- 著色器 ---- */
  const V3 = `#version 300 es
precision highp float; precision highp sampler2D; precision highp sampler2DArray;
`;
  const WATER = `
uniform vec3 uCam, uS, uK, uBH, uBD, uBU; uniform vec4 uL; /* 日光 環境 光網 水面 */ uniform float uT;
vec3 bg(vec3 d){ float y=d.y; vec3 c=mix(uBH,uBD,smoothstep(.12,-.36,y)); c=mix(c,uBU,smoothstep(-.04,.42,y)); float g=max(dot(d,uS),0.); return c+uBU*(g*g*g)*.42*uL.w; }
/* 水有多透：貼著沙地濁一點，遠到看不見的地方慢慢收掉 */
vec3 thru(float d,float h){ float k=exp(-max(h,0.)*.55), e=d*d/(d+5.5)*(1.+.40*k); return exp(-uK*e)*(1.-smoothstep(24.-10.*k,48.-13.*k,d)); }
vec3 tone(vec3 c){ return pow(1.-exp(-c*${LOOK.exposure}),vec3(1./2.2)); }
float hash(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
vec3 dith(vec3 c,vec2 f){ return c+(hash(f)+hash(f+71.7)-1.)/255.; }
/* 長浪：0–1。q 是順著陽光推回水面的位置，同一束光從水面走到沙地 q 都一樣，所以一起亮 */
float swell(vec2 q){ float a=q.y*.3696+q.x*.07-uT*.8378+.9*sin(q.x*.19+uT*.11), e=.5+.5*sin(a), b=.5+.5*sin(q.y*.113-q.x*.05-uT*.3307); return e*e*(.62+.38*b)+.10*b; }
/* 光從水面的哪幾個地方穿進來（x z 半徑 強度）。水面、光束、沙地、礁石讀的是同一份，所以亮的地方上下對得起來 */
uniform vec4 uSpot[10];
float pool(vec3 p,float wide){ vec2 q=p.xz-uS.xz/uS.y*p.y; float r=0.; for(int i=0;i<10;i++){ vec4 b=uSpot[i]; vec2 e=(q-b.xy)/(b.z*wide); r+=b.w*exp(-dot(e,e)); } return r; }
`;
  const NET = `uniform sampler2D uNet, uWav; uniform float uNT;
float net(vec3 p,float dist,float sun){ vec2 q=(p.xz-uS.xz/uS.y*p.y)/uNT, gx=dFdx(q), gy=dFdy(q); if(dist>27.||sun<.02)return 1.; const mat2 M=mat2(.79,.61,-.61,.79)*1.71; float a=textureGrad(uNet,q,gx,gy).r, b=textureGrad(uNet,M*q+.37,M*gx,M*gy).r, w=textureLod(uWav,q*.17+vec2(.0031,-.0023)*uT,3.5).w, c=.58*a+.42*b+.30*(a-1.)*(b-1.); return max(1.+(c-1.)*mix(.35,1.55,smoothstep(.36,.64,w))*(1.-smoothstep(9.,27.,dist)),0.); }
`;
  const FULL = V3 + `out vec2 v; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); v=p; gl_Position=vec4(p*2.-1.,1.,1.); }`;
  /* 光網：22 道水波把一張網格推歪，擠在一起的地方就亮 */
  const WAVES = 22, NET_V = V3 + `uniform int uM; uniform vec4 uW[${WAVES}]; uniform float uD; out vec2 vO; void main(){ int n=uM+1; vec2 o=vec2(gl_VertexID%n,gl_VertexID/n)/float(uM)*1.36-.18, s=vec2(0.); for(int i=0;i<${WAVES};i++){ vec4 w=uW[i]; s+=w.xy*w.z*cos(6.2831853*dot(w.xy,o)+w.w); } vO=o; gl_Position=vec4((o+s*uD)*2.-1.,0.,1.); }`;
  const NET_F = V3 + `in vec2 vO; uniform float uR; out vec4 o; void main(){ vec2 a=dFdx(vO), b=dFdy(vO); o=vec4(min(abs(a.x*b.y-a.y*b.x)*uR*uR,9.)); }`;
  /* 模型的貼圖把四種資料拼在一張圖的四格裡（才壓得小），載入時疊回一張 */
  const PACK4 = V3 + `in vec2 v; uniform sampler2D uP; out vec4 o; void main(){ vec2 h=vec2(textureSize(uP,0))*.5, q=clamp(v*h,vec2(.5),h-.5)/(h*2.); o=vec4(texture(uP,q).r,texture(uP,q+vec2(.5,0.)).r,texture(uP,q+vec2(0.,.5)).r,texture(uP,q+.5).r); }`;
  const PACK2 = V3 + `in vec2 v; uniform sampler2D uP; out vec4 o; void main(){ vec2 h=vec2(textureSize(uP,0))*vec2(.5,1.), q=clamp(v*h,vec2(.5),h-.5)/vec2(h.x*2.,h.y); o=vec4(texture(uP,q).r,texture(uP,q+vec2(.5,0.)).r,0.,1.); }`;

  const ROCK_V = V3 + WATER + `
layout(location=0) in vec4 aP; layout(location=1) in vec4 aN; layout(location=2) in vec4 aT; layout(location=3) in vec4 i0; layout(location=4) in vec4 i1; layout(location=5) in vec4 i2; layout(location=6) in vec4 i3;
uniform mat4 uVP; uniform float uM; uniform vec3 uLM; uniform sampler2D uGU; uniform vec3 uG0; out vec3 vP, vN, vT, vB; out vec2 vUV, vL; flat out float vK; out float vH, vA;
float ground(vec2 q){ vec2 n=vec2(textureSize(uGU,0)); return textureLod(uGU,(vec2(q.x/uG0.z*.5+.5,(q.y-uG0.x)/(uG0.y-uG0.x))*(n-1.)+.5)/n,0.).r; }
float curve(float s){ return 3.*sin(6.2831853*s/94.)+sin(6.2831853*s/49.+1.)-.841471; }
void main(){ mat3 A=mat3(i1.xyz,i2.xyz,i3.xyz); vec3 p=A*(aP.xyz*i1.w)+i0.xyz, nn=aN.xyz, tt=aT.xyz; int n=int(uM); vUV=vec2(gl_VertexID%n,gl_VertexID/n)/(uM-1.);
  vN=(cross(A[1],A[2])*nn.x+cross(A[2],A[0])*nn.y+cross(A[0],A[1])*nn.z)*sign(dot(cross(A[0],A[1]),A[2])); vT=A*tt; vB=A*cross(nn,tt); vP=p; vK=i0.w;
  float id=i2.w; vL=id<0.?vec2(-1.):(vec2(mod(id,uLM.x),floor(id/uLM.x))+(vUV*(uLM.z-1.)+.5)/uLM.z)/uLM.xy; vH=p.y-ground(vec2(p.x-curve(-p.z),-p.z)); vA=pool(p,1.9-.13*p.y); gl_Position=uVP*vec4(p,1.); }`;
  const ROCK_F = V3 + WATER + NET + `
in vec3 vP, vN, vT, vB; in vec2 vUV, vL; flat in float vK; in float vH, vA; uniform sampler2DArray uRock; uniform sampler2D uDet, uLR; uniform float uRN; out vec4 o;
void main(){ vec3 v=vP-uCam; float dist=length(v); v/=dist; vec4 a=texture(uRock,vec3((vUV*(uRN-1.)+.5)/uRN,vK)); vec2 t=a.xy*2.-1.; vec3 N0=normalize(vN), N=normalize(normalize(vT)*t.x+normalize(vB)*t.y+N0*sqrt(max(.04,1.-dot(t,t))));
  /* 石頭的細節：三個方向各貼一次，遠了就不讀 */
  vec3 w=abs(N0); w=w*w; w*=w; w=max(w-.02,0.); w/=w.x+w.y+w.z; vec3 q=vP/1.7, qx=dFdx(q), qy=dFdy(q); const vec4 E=vec4(.5,.5,.47,.82); vec4 dx=E, dy=E, dz=E;
  if(dist<26.){ if(w.x>0.)dx=textureGrad(uDet,q.zy,qx.zy,qy.zy); if(w.y>0.)dy=textureGrad(uDet,q.xz+.37,qx.xz,qy.xz); if(w.z>0.)dz=textureGrad(uDet,q.xy+.71,qx.xy,qy.xy); float f=smoothstep(17.,26.,dist); dx=mix(dx,E,f); dy=mix(dy,E,f); dz=mix(dz,E,f); }
  vec4 d=dx*w.x+dy*w.y+dz*w.z; N=normalize(N+1.25*exp(-dist*.040)*(vec3(0.,dx.y-.5,dx.x-.5)*w.x+vec3(dy.x-.5,0.,dy.y-.5)*w.y+vec3(dz.x-.5,dz.y-.5,0.)*w.z));
  vec2 L=vL.x<0.?vec2(.8,.9):texture(uLR,vL).rg; float base=smoothstep(-.10,.55,vH), up=N.y*.5+.5, lum=clamp(a.z*1.08+(d.z-.47)*1.35,0.,1.), G=swell(vP.xz-uS.xz/uS.y*vP.y); L.x*=.55+.45*base;
  /* 顏色：裂縫深、朝上的面淺，凹的地方和頂上長著青苔 */
  vec3 alb=mix(vec3(.018,.025,.032),vec3(.60,.64,.65),lum*lum*1.30); float moss=clamp(a.w*.80+smoothstep(.50,.95,N0.y)*smoothstep(.40,.62,d.z*.55+a.z*.45)*.42,0.,1.)*base; alb=mix(alb,vec3(.075,.190,.098)*(.18+2.3*lum),moss*.80); alb*=.50+.50*d.w; alb=mix(vec3(.24,.265,.28),alb,clamp(base*1.5+(d.z-.5)*1.4,0.,1.));
  vec3 col=exp(-uK*-vP.y*.40), lit=uL.y*L.x*L.x*(vec3(.62,.80,.93)*(up*up*1.15)+uBH*1.4*(1.1-up)+uBU*.6)+uL.y*uBU*(.55+.9*L.x)*pow(max(dot(N,-v),0.),1.5)*.7;
  float nd=max(dot(N,uS),0.), cn=net(vP+N0*.02,dist,L.y*nd); vec3 sun=uL.x*L.y*vec3(1.50,1.60,1.66)*(.68+.62*G+.42*vA); lit+=sun*nd*mix(.40,cn,clamp(uL.z*.80,0.,1.));
  /* 濕潤的反光 */
  float sp=pow(max(dot(N,normalize(uS-v)),0.),26.)*(.25+.75*lum)*exp(-dist*.05); vec3 c=(alb*lit+sun*sp*.30*mix(.5,cn,.7))*col, T=thru(dist,vH);
  c=c*T+bg(v)*(1.-mix(T,T.bbb,.8)); o=vec4(dith(tone(c),gl_FragCoord.xy),1.-exp(-dist/22.)); }`;

  const SAND_V = V3 + WATER + `
uniform mat4 uVP; uniform sampler2D uGH; uniform vec3 uG0; uniform vec2 uG1; uniform ivec2 uGN; out vec3 vP, vN; out vec2 vL; out float vA;
float curve(float s){ return 3.*sin(6.2831853*s/94.)+sin(6.2831853*s/49.+1.)-.841471; }
vec3 P(ivec2 g){ g=clamp(g,ivec2(0),uGN-1); float a=float(g.x)/float(uGN.x-1)*2.-1., b=abs(a), l=sign(a)*(.45*b+.55*pow(b,2.4))*uG0.z, s=mix(uG0.x,uG0.y,float(g.y)/float(uGN.y-1)); return vec3(l+curve(s),texelFetch(uGH,g,0).r*(uG1.y-uG1.x)+uG1.x,-s); }
void main(){ ivec2 g=ivec2(gl_VertexID%uGN.x,gl_VertexID/uGN.x); vec3 p=P(g); vN=normalize(cross(P(g+ivec2(1,0))-P(g-ivec2(1,0)),P(g+ivec2(0,1))-P(g-ivec2(0,1)))); vP=p; vA=pool(p,1.9-.13*p.y); vL=vec2((p.x-curve(-p.z))/uG0.z*.5+.5,(-p.z-uG0.x)/(uG0.y-uG0.x)); gl_Position=uVP*vec4(p,1.); }`;
  const SAND_F = V3 + WATER + NET + `
in vec3 vP, vN; in vec2 vL; in float vA; uniform sampler2D uSand, uLG, uDet; out vec4 o;
void main(){ vec3 v=vP-uCam; float dist=length(v); v/=dist; vec2 q=vP.xz; vec4 a=texture(uSand,q/4.6), b=texture(uSand,mat2(.83,.56,-.56,.83)*q/11.3+.31); vec2 L=texture(uLG,vL).rg;
  vec2 n2=(a.xy-.5)*2.1+(b.xy-.5)*.8; vec3 N=normalize(normalize(vN)+vec3(n2.x,0.,n2.y)*1.1*exp(-dist*.03)); float lum=.5+(a.z-.53)*1.9+(b.z-.53)*1.4; vec3 alb=mix(vec3(.105,.122,.134),vec3(.40,.435,.445),clamp(lum,0.,1.)); alb=mix(alb,alb*vec3(.80,.85,.84),b.w*.6);
  /* 兩側岩壁的底：沙地慢慢變成石頭 */
  float wd=abs(vL.x-.5)*60.; if(wd>5.){ vec4 r1=texture(uDet,q/2.6), r2=texture(uDet,mat2(.6,-.8,.8,.6)*q/7.9); float rk=smoothstep(-.25,.25,(wd-7.6)*.22+(r2.z-.47)*1.6+(r1.z-.47)*.7); vec3 ra=mix(vec3(.030,.042,.050),vec3(.33,.37,.385),clamp(r1.z*.7+r2.z*.5-.12,0.,1.)); ra=mix(ra,vec3(.07,.145,.085),smoothstep(.45,.7,r2.z)*.45); alb=mix(alb,ra,rk); N=normalize(N+vec3(r1.x+r2.x-1.,0.,r1.y+r2.y-1.)*rk*.9); }
  float up=N.y*.5+.5, cn=net(vP,dist,L.y), G=swell(vP.xz-uS.xz/uS.y*vP.y); vec3 col=exp(-uK*-vP.y*.40), lit=uL.y*L.x*L.x*(vec3(.62,.80,.93)*up*.80+uBU*.6); lit+=uL.x*L.y*max(dot(N,uS),0.)*vec3(1.50,1.60,1.66)*mix(.42,cn,clamp(uL.z*.78,0.,.95)*L.y)*.66*(.62+.62*G+.60*vA);
  vec3 c=alb*lit*col, T=thru(dist,0.); c=c*T+bg(v)*(1.-mix(T,T.bbb,.8)); o=vec4(dith(tone(c),gl_FragCoord.xy),1.-exp(-dist/22.)); }`;

  /* 遠處的水和頭上的水面。水面的紋路是首頁那張海攤平的，兩層用不同的速度往眼前流，挑著接，所以看不出重複 */
  const BACK_F = V3 + WATER + `
in vec2 v; uniform vec3 uR, uU, uF; uniform vec2 uTan; uniform sampler2D uWav, uCeil; out vec4 o;
void main(){ vec2 e=(v*2.-1.)*uTan; vec3 d=normalize(uF+uR*e.x+uU*e.y), c=bg(d); float al=1.;
  float y=max(d.y,.008), t=-uCam.y/y; vec2 p=uCam.xz+d.xz*t, gx=dFdx(p), gy=dFdy(p); float show=smoothstep(.010,.045,d.y);
  if(d.y>.010){ vec2 w=textureLod(uWav,p.yx/13.7+vec2(-.011,.013)*uT,1.6).yx-.5; w+=(textureLod(uWav,p/5.1+vec2(.024,-.017)*uT,1.5).xy-.5)*.45; float a0=p.y*.3696+p.x*.07-uT*.8378, G=swell(p); vec2 q=p+w*.62; q.y+=.50*sin(a0);
    const vec2 S=vec2(.150,.236); const mat2 M=mat2(.94,.34,-.34,.94)*.62; float s0=textureGrad(uCeil,(q-vec2(.05,.20)*uT)*S,gx*S,gy*S).r, s1=textureGrad(uCeil,(M*(q-vec2(-.04,.31)*uT))*S+.41,M*gx*S,M*gy*S).r;
    float pick=smoothstep(.30,.70,textureLod(uWav,p/19.+vec2(.004,.009)*uT,2.).z+(s1-s0)*.38), k=mix(s0,s1,pick), s2=textureGrad(uCeil,(q*vec2(1.,-1.)-vec2(.10,.42)*uT)*S*2.7+.23,gx*S*2.7,gy*S*2.7).r;
    vec2 foot=p-(uCam.xz+normalize(uS.xz)*(-uCam.y*1.90)); float win=exp(-dot(foot,foot)/210.), in0=pool(vec3(p.x,0.,p.y),2.4), far=smoothstep(14.,40.,t);
    k=clamp(k*.98+(s2-.5)*.34+.27*win+(G-.40)*.22+.05*in0-.13,0.,1.); k=k*k*(1.6-.6*k); vec3 low=bg(vec3(d.x,-d.y*.3,d.z))*.86+uBU*.06, sky=mix(vec3(.15,.33,.49),vec3(.40,.66,.80),win)*(.44+1.34*win+.14*in0)*uL.w, s=mix(low,sky,k*(.44+.56*win)*(1.-.30*far))+vec3(.66,.86,.98)*pow(k,4.)*(.10+win)*(.34+.60*G)*uL.w;
    vec3 A=exp(-uK*t*.46); c=mix(c,s*A+c*(1.-A),show); al=mix(1.,1.-exp(-t/22.),show); }
  o=vec4(dith(tone(c),gl_FragCoord.xy),max(al,.02)); }`;

  /* 光束（畫面的 1/4 大小就夠）：太陽很遠，所以每一道都平行，順著 uS 斜斜照下來；因為透視，看起來會從水面最亮的地方散開。
     每一道是一根越深越寬、越深越淡的光柱，一條視線穿過它多長是直接解出來的，不用一步一步走；碰到石頭或沙地就停 */
  const BEAM_F = V3 + WATER + `
in vec2 v; uniform vec3 uR, uU, uF; uniform vec2 uTan, uMid[2]; uniform sampler2D uWav, uA; out vec4 o;
void main(){ vec2 e=(v*2.-1.)*uTan; vec3 d=normalize(uF+uR*e.x+uU*e.y); float D=min(-22.*log(max(1.-textureLod(uA,v,0.).a,.02)),40.), Z=D/42.; if(d.y>.001)D=min(D,-uCam.y/d.y);
  vec2 sl=uS.xz/uS.y, w=d.xz-d.y*sl, q=uCam.xz-uCam.y*sl; float ww=max(dot(w,w),1e-3), sum=0.;
  for(int g=0;g<2;g++){ if(uSpot[g*5+1].w<.002)continue; vec2 f=q-uMid[g]; f-=w*dot(f,w)/ww; f+=uMid[g];      /* 同一道光上的每一點 f 都一樣，所以絲是順著光走的 */
    float fine=smoothstep(.36,.70,.52*textureLod(uWav,f*.115+vec2(uT*.0021,.13),1.).w+.48*textureLod(uWav,f.yx*.31+vec2(.37,uT*.0026),0.).w);
    for(int i=g*5;i<g*5+5;i++){ vec4 b=uSpot[i]; vec2 s=q-b.xy; float hit=clamp(-dot(s,w)/ww,0.,D), m=max(0.,-uCam.y-d.y*hit), wide=b.z*(1.+.13*m); s/=wide; vec2 k=w/wide; float sp=max(length(k),.001), c=dot(s,k)/sp, ch=(smoothstep(-1.8,1.8,c+sp*D)-smoothstep(-1.8,1.8,c))/sp, side=max(0.,dot(s,s)-c*c);
      sum+=b.w*(exp(-side)*.78+.22*exp(-side*.27))*(ch/(.80+ch))*smoothstep(0.,1.6,m)*exp(-m*.15-hit*.045)*mix(.75,.20+1.35*fine,exp(-m*.11)); } }
  float g=max(dot(d,uS),0.); o=vec4(sum*(.55+.45*g*g),Z,0.,1.); }`;

  /* 合起來：光束加進去、四周壓暗一點、調色 */
  const OUT_F = V3 + `
in vec2 v; uniform sampler2D uA, uB; uniform vec3 uCalm, uBeam; out vec4 o;
float hash(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
void main(){ vec4 a=textureLod(uA,v,0.); float D=clamp(-22.*log(max(1.-a.a,.02)),0.,40.)/42.; vec2 h=vec2(textureSize(uB,0)), q=v*h-.5, f=fract(q); ivec2 i=ivec2(floor(q)), n=ivec2(h)-1;
  /* 光束是小圖：放大時看遠近，石頭的邊緣才不會糊一圈 */
  vec2 s0=texelFetch(uB,clamp(i,ivec2(0),n),0).rg, s1=texelFetch(uB,clamp(i+ivec2(1,0),ivec2(0),n),0).rg, s2=texelFetch(uB,clamp(i+ivec2(0,1),ivec2(0),n),0).rg, s3=texelFetch(uB,clamp(i+1,ivec2(0),n),0).rg;
  vec4 w=vec4((1.-f.x)*(1.-f.y),f.x*(1.-f.y),(1.-f.x)*f.y,f.x*f.y)/(.02+abs(vec4(s0.y,s1.y,s2.y,s3.y)-D)); float r=dot(w,vec4(s0.x,s1.x,s2.x,s3.x))/dot(w,vec4(1.));
  vec2 cq=(v-uCalm.xy)/vec2(.27,.36), e=v*2.-1.; float calm=uCalm.z*smoothstep(1.,0.,dot(cq,cq)); r*=1.-.68*calm;
  vec3 c=a.rgb*a.rgb; c+=uBeam*r*(1.-.55*c); c*=1.-vec3(.16,.12,.09)*calm; c*=mix(vec3(1.),vec3(.40,.50,.58),(1.-(1.-.55*smoothstep(.40,1.25,abs(e.x)))*(1.-.62*smoothstep(-.10,-1.10,e.y))*(1.-.10*smoothstep(.80,1.05,e.y)))); c=sqrt(c);
  c=mix(c,c*c*(3.-2.*c),.26); c=mix(vec3(dot(c,vec3(.25,.6,.15))),c,.90); o=vec4(c+(hash(gl_FragCoord.xy+9.)+hash(gl_FragCoord.xy+80.7)-1.)/255.,1.); }`;

  /* 水裡的細塵、礁石縫裡冒出來的氣泡 */
  const DUST_V = V3 + `layout(location=0) in vec4 aP; uniform mat4 uVP; uniform vec3 uCam, uF, uBox; uniform float uT, uPx; out float vA;
void main(){ vec3 q=aP.xyz*uBox+vec3(.10*sin(uT*.21+aP.w*40.),.13*sin(uT*.17+aP.x*60.)-.02*uT,.1*cos(uT*.19+aP.y*50.)), r=mod(q-uCam,uBox)-uBox*.5, p=uCam+r+uF*uBox.z*.34; r=p-uCam; float d=length(r), z=dot(r,uF); vec3 e=abs(mod(q-uCam,uBox)/uBox-.5); float edge=smoothstep(.5,.40,max(e.x,max(e.y,e.z))), w=fract(aP.w*7.13), R=mix(.0042,.0150,w*w*w), px=2.*R*uPx/max(z,.3), blur=1.+2.2*smoothstep(2.6,.7,z); px*=blur; float s=max(px,1.7);
  vA=edge*(px/s)*(px/s)/(blur*blur*.75+.25)*exp(-d*.075)*smoothstep(.45,1.1,z)*(.35+.65*fract(aP.w*3.7)); gl_PointSize=min(s+1.,46.); gl_Position=p.y>-.05||z<.3?vec4(2.,2.,2.,1.):uVP*vec4(p,1.); }`;
  const DUST_F = V3 + `in float vA; uniform vec3 uC; out vec4 o; void main(){ o=vec4(uC*vA*smoothstep(1.,0.,length(gl_PointCoord-.5)*2.)*.95,0.); }`;
  const BUB_V = V3 + `layout(location=0) in vec4 aP; layout(location=1) in vec4 aQ; uniform mat4 uVP; uniform vec3 uCam, uF; uniform float uT, uPx; out float vA;
void main(){ float H=aP.w, ph=fract(aQ.x+uT*aQ.y/H), y=ph*H, w=.03+.10*ph; vec3 p=aP.xyz+vec3(sin(y*3.1+aQ.z*6.3+uT*.7)*w+aQ.w*.10*ph,y,cos(y*2.7+aQ.z*9.1+uT*.6)*w); float z=dot(p-uCam,uF), R=(.007+.016*aQ.z*aQ.z)*(.75+.6*ph), px=2.*R*uPx/max(z,.3), s=max(px,2.);
  vA=smoothstep(0.,.14,ph)*smoothstep(1.,.80,ph)*(px/s)*(px/s)*exp(-max(z,0.)*.055)*smoothstep(1.2,2.4,z)*(aQ.x>9.?smoothstep(9.5,6.,z):1.); gl_PointSize=min(s+1.,60.); gl_Position=z<1.?vec4(2.,2.,2.,1.):uVP*vec4(p,1.); }`;
  const BUB_F = V3 + `in float vA; uniform vec3 uC; out vec4 o; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=length(q); if(r>1.)discard; float rim=smoothstep(.62,.93,r)*smoothstep(1.,.93,r), up=.45+.55*smoothstep(.5,-.8,q.y), hi=smoothstep(.30,0.,length(q-vec2(-.32,-.38))), lo=smoothstep(.4,0.,length(q-vec2(.25,.5)))*.25; o=vec4(uC*vA*(rim*up*.85+hi+lo+.05),0.); }`;

  async function unzip(r) {
    if (typeof DecompressionStream === "function" && r.body) return new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    const m = await import(new URL("../versions/rise-smooth-20261215/prototypes/index1-5/js/rise-gunzip.js", HERE).href), u = m.gunzip(new Uint8Array(await r.arrayBuffer())); return u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength);      // iOS 16.4 以前
  }
  /* LOGO 的輪廓（gather.js 用）：每張存「和旁邊差多少」，分成高低兩個位元組再壓縮（做法在 bake/field.py） */
  function unpack(buf) {
    const u = new Uint8Array(buf), jl = new DataView(buf).getUint32(0, true), meta = JSON.parse(new TextDecoder().decode(u.subarray(4, 4 + jl))); let at = 4 + jl; const g = meta.field, n = g.w * g.h;
    g.px = g.p.map(([, lo, hi, bits]) => { const q = new Int32Array(n), f = new Float32Array(n), s = (hi - lo) / (2 ** bits - 1); for (let i = 0; i < n; i++) { const z = u[at + i] | u[at + n + i] << 8, x = i % g.w, l = x ? q[i - 1] : 0, t = i >= g.w ? q[i - g.w] : 0, c = x && i >= g.w ? q[i - g.w - 1] : 0; q[i] = (z >> 1 ^ -(z & 1)) + l + t - c; f[i] = lo + q[i] * s; } at += 2 * n; return f; }); return meta;
  }

  (window.GO_ENV ||= {}).sea = async (gl, o) => {
    const phone = !!o.phone, SM = phone ? "-m" : "", T2 = gl.TEXTURE_2D, TA = gl.TEXTURE_2D_ARRAY, MIP = gl.LINEAR_MIPMAP_LINEAR; let W = 0, H = 0;
    const env = { length: 162, stops: [0, 1, 2, 3, 4, 5].map(i => i * STEP), fov: LOOK.fov * PI / 180, water: null, tex: null, size, draw, path, bind, need() { }, ready: null, dispose() { }, LOOK, MOODS };
    /* 先用頁面一開始就去拿的那一份（__EARLY__）；中途斷線就再拿，最多三次 */
    const EARLY = window.__EARLY__ || {}, take = async (u, how) => { for (let i = 0; ; i++) try { const e = EARLY[u]; delete EARLY[u]; const r = await e || await fetch(u); if (!r.ok) throw Error(u.split("/").pop() + " " + r.status); return await how(r); } catch (e) { if (i > 1) throw e; await new Promise(k => setTimeout(k, 300 + i * 500)); } };
    const pic = u => take(u, r => r.blob()).then(b => createImageBitmap(b, { imageOrientation: "none", premultiplyAlpha: "none", colorSpaceConversion: "none" }));
    const F = { bin: take(MODEL + "sea.bin", r => r.arrayBuffer()), logo: take(HERE + "scene.bin" + VER, unzip).then(unpack), ceil: pic(HERE + "ceil.webp" + VER), det: pic(MODEL + `detail${SM}.webp`), sand: pic(MODEL + `sand${SM}.webp`), wav: pic(MODEL + "waves.webp"), lr: pic(MODEL + "light-rock.webp"), lg: pic(MODEL + "light-ground.webp"), rk: [0, 1, 2, 3, 4, 5].map(i => pic(MODEL + `rock-${i}${SM}.webp`)) };
    for (const p of [...Object.values(F).flat()]) p.catch(() => { });

    const make = (vs, fs) => { const p = gl.createProgram(), a = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, s]) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); return x; }); gl.linkProgram(p); return { p, a, u: null }; };
    const done = async P => { const x = gl.getExtension("KHR_parallel_shader_compile"); while (x && !gl.isContextLost() && !gl.getProgramParameter(P.p, x.COMPLETION_STATUS_KHR)) await new Promise(r => setTimeout(r, 8)); if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) throw Error("sea: " + (gl.getShaderInfoLog(P.a[0]) || "") + (gl.getShaderInfoLog(P.a[1]) || "") + gl.getProgramInfoLog(P.p)); P.u = {}; for (let i = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(P.p, i).name.replace("[0]", ""); P.u[n] = gl.getUniformLocation(P.p, n); } return P; };
    const use = (n, t, k = T2) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(k, t); };
    const HF = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"), AN = gl.getExtension("EXT_texture_filter_anisotropic"), sharp = (n, k = T2) => AN && gl.texParameterf(k, AN.TEXTURE_MAX_ANISOTROPY_EXT, n);
    const tex = (min, wrap, mag = gl.LINEAR) => { const t = gl.createTexture(); use(15, t); gl.texParameteri(T2, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(T2, gl.TEXTURE_MAG_FILTER, mag); gl.texParameteri(T2, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(T2, gl.TEXTURE_WRAP_T, wrap); return t; };
    const store = (w, h, f, mips, wrap = gl.CLAMP_TO_EDGE, min, mag) => { const t = tex(min || (mips ? MIP : gl.LINEAR), wrap, mag); gl.texStorage2D(T2, mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, f, w, h); return t; };
    const plain = () => { for (const k of [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST]) gl.disable(k); gl.colorMask(true, true, true, true); gl.depthMask(true); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); };
    const vao = gl.createVertexArray(), fb = gl.createFramebuffer(), full = () => { gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, 3); }, into = (f, t, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (t) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, t, 0); gl.viewport(0, 0, w, h); }, breathe = () => new Promise(r => setTimeout(r, 0));
    env.make = make; env.done = done; env.use = use;
    const P = { net: make(NET_V, NET_F), pack4: make(FULL, PACK4), pack2: make(FULL, PACK2), rock: make(ROCK_V, ROCK_F), sand: make(SAND_V, SAND_F), back: make(FULL, BACK_F), beam: make(FULL, BEAM_F), out: make(FULL, OUT_F), dust: make(DUST_V, DUST_F), bub: make(BUB_V, BUB_F) };

    const [bin, logo] = await Promise.all([F.bin, F.logo]); await Promise.all(Object.values(P).map(done)); plain();
    const jl = new DataView(bin).getUint32(0, true), I = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, jl))), at = 4 + jl, M = I.m;

    /* ---- 貼圖 ---- */
    const unfold = (im, prog, t, w, h, layer = -1) => { plain(); const s = store(im.width, im.height, gl.R8); gl.texSubImage2D(T2, 0, 0, 0, gl.RED, gl.UNSIGNED_BYTE, im); im.close(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); layer < 0 ? gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, t, 0) : gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, 0, layer); gl.viewport(0, 0, w, h); gl.useProgram(prog.p); use(0, s); gl.uniform1i(prog.u.uP, 0); full(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteTexture(s); };
    const four = async (job, an) => { const im = await job, n = im.width / 2, m = im.height / 2, t = store(n, m, gl.RGBA8, true, gl.REPEAT); unfold(im, P.pack4, t, n, m); use(15, t); sharp(an); gl.generateMipmap(T2); await breathe(); return t; }, two = async job => { const im = await job, n = im.width / 2, m = im.height, t = store(n, m, gl.RG8); unfold(im, P.pack2, t, n, m); return t; };
    const tWav = await four(F.wav, 8), tSand = await four(F.sand, phone ? 4 : 8), tDet = await four(F.det, phone ? 2 : 4), tLR = await two(F.lr), tLG = await two(F.lg);
    const ce = await F.ceil, tCeil = tex(MIP, gl.REPEAT); plain(); gl.texImage2D(T2, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, ce); ce.close(); gl.generateMipmap(T2); sharp(phone ? 4 : 8);
    const RN = (await F.rk[0]).width / 2, tRock = gl.createTexture(); use(15, tRock, TA); gl.texStorage3D(TA, Math.log2(RN) + 1, gl.RGBA8, RN, RN, 6); gl.texParameteri(TA, gl.TEXTURE_MIN_FILTER, MIP); gl.texParameteri(TA, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(TA, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(TA, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); sharp(phone ? 2 : 4, TA);
    for (let i = 0; i < 6; i++) { unfold(await F.rk[i], P.pack4, tRock, RN, RN, i); await breathe(); } use(15, tRock, TA); gl.generateMipmap(TA); gl.bindTexture(TA, null);
    const gu = new Uint16Array(bin.slice(at + I.ground.o, at + I.ground.o + I.nl * I.ns * 2)), tGH = store(I.nl, I.ns, gl.R16F); plain(); use(15, tGH); gl.texSubImage2D(T2, 0, 0, 0, I.nl, I.ns, gl.RED, gl.FLOAT, new Float32Array(gu).map(v => v / 65535));
    /* 同一片地，左右平均分格、直接存公尺：礁石要知道自己離地多高，查一次就好 */
    const GU = 161, tGU = store(GU, I.ns, gl.R16F); { const l = I.ground.l, a = new Float32Array(GU * I.ns); for (let i = 0; i < GU; i++) { const x = (i / (GU - 1) * 2 - 1) * I.hl; let k = 0; while (k < l.length - 2 && l[k + 1] < x) k++; const f = clamp((x - l[k]) / (l[k + 1] - l[k])); for (let j = 0; j < I.ns; j++) a[j * GU + i] = mix(gu[j * I.nl + k], gu[j * I.nl + k + 1], f) / 65535 * (I.ground.y1 - I.ground.y0) + I.ground.y0; } gl.texSubImage2D(T2, 0, 0, 0, GU, I.ns, gl.RED, gl.FLOAT, a); }
    /* 玻璃側壁的方向存得省，直接用會有一格一格的條紋：抹順再用（只抹方向，輪廓不動） */
    const R1 = logo.field, soft = a => { const w = R1.w, h = R1.h, b = new Float32Array(a.length); for (let n = 6; n--;) { for (let i = 0; i < a.length; i++) { const x = i % w; b[i] = (a[x ? i - 1 : i] + 2 * a[i] + a[x < w - 1 ? i + 1 : i]) / 4; } for (let i = 0; i < a.length; i++) a[i] = (b[i >= w ? i - w : i] + 2 * b[i] + b[i < w * h - w ? i + w : i]) / 4; } return a; }, [nx, ny, wd, leaf, dist] = R1.px; soft(nx); soft(ny);
    { const n = R1.w * R1.h, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { a[i * 4] = nx[i]; a[i * 4 + 1] = ny[i]; a[i * 4 + 2] = wd[i]; a[i * 4 + 3] = leaf[i]; } 
      /* 筆劃的中線：從圓心往外，順時針轉到第幾圈（0 ＝ 正上方，1 ＝ 轉完一圈），中線離圓心多遠、那裡多寬。水沿著它流（gather.js） */
      const C0 = [.012, -.077], [bx, by, bw, bh] = R1.box, NR = 160, ride = blue => { const a = []; for (let i = 0; i < NR; i++) { const th = i / (NR - 1) * 2 * PI; let best = [.43, 0]; for (let q = .2; q < .66; q += .002) { const u = Math.round((C0[0] + q * Math.sin(th) - bx) / bw * R1.w - .5), v = Math.round((C0[1] + q * Math.cos(th) - by) / bh * R1.h - .5); if (u < 0 || v < 0 || u >= R1.w || v >= R1.h) continue; const k = v * R1.w + u; if ((leaf[k] > .5) === blue && dist[k] > best[1]) best = [q, dist[k]]; } a.push(best); } return a; };
      env.field = { half: logo.half, meet: logo.meet, box: R1.box, c: C0, ring: ride(false), sail: ride(true), a: tex(gl.LINEAR, gl.CLAMP_TO_EDGE) }; gl.texImage2D(T2, 0, gl.RGBA16F, R1.w, R1.h, 0, gl.RGBA, gl.FLOAT, a); env.field.d = tex(gl.LINEAR, gl.CLAMP_TO_EDGE); gl.texImage2D(T2, 0, gl.R16F, R1.w, R1.h, 0, gl.RED, gl.FLOAT, dist); }

    /* ---- 模型 ---- */
    const buffer = (k, d, u = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(k, b); gl.bufferData(k, d, u); return b; }; gl.bindVertexArray(null);
    /* 每顆石頭四種粗細，遠的用粗的 */
    const E = M - 1, LV = []; { const all = []; for (const t of [1, 2, 4, 8]) { const at = all.length; for (let r = 0; r < E; r += t) for (let n = 0; n < E; n += t) { const a = r * M + n, b = a + t, c = a + t * M, d = c + t; n < E / 2 == r < E / 2 ? all.push(a, b, c, b, d, c) : all.push(a, b, d, a, d, c); } LV.push([at * 2, all.length - at]); } var iBuf = buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(all)); }
    const MAX = 460, sent = new Float32Array(MAX * 16), src = new Float32Array(bin.slice(at + I.inst, at + I.inst + I.n * 56)), dyn = buffer(gl.ARRAY_BUFFER, sent.byteLength, gl.DYNAMIC_DRAW), rocks = [];
    for (let i = 0; i < I.n; i++) { const s = src.subarray(i * 14, i * 14 + 14), r = I.rocks[s[0]].r, a = s.subarray(5); rocks.push({ k: s[0], m: a[0] * (a[4] * a[8] - a[5] * a[7]) + a[1] * (a[5] * a[6] - a[3] * a[8]) + a[2] * (a[3] * a[7] - a[4] * a[6]) < 0 ? 1 : 0, x: s[2], y: s[3], z: s[4], R: r * 1.15 * Math.max(Math.hypot(a[0], a[1], a[2]), Math.hypot(a[3], a[4], a[5]), Math.hypot(a[6], a[7], a[8])), d: 0, l: 0, f: new Float32Array([s[2], s[3], s[4], s[0], a[0], a[1], a[2], r, a[3], a[4], a[5], s[1], a[6], a[7], a[8], 0]) }); }
    const vRock = I.rocks.map(t => { const v = gl.createVertexArray(); gl.bindVertexArray(v); buffer(gl.ARRAY_BUFFER, new Uint8Array(bin, at + t.o, M * M * 16)); [[4, gl.SHORT, 0], [4, gl.BYTE, 8], [4, gl.BYTE, 12]].forEach(([n, k, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, k, true, 16, o); }); for (let i = 3; i < 7; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, iBuf); return v; });
    const vSand = gl.createVertexArray(); { gl.bindVertexArray(vSand); const t = [], n = I.nl; for (let r = 0; r < I.ns - 1; r++) for (let i = 0; i < n - 1; i++) { const a = r * n + i; t.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); } buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(t)); }
    /* 光網 */
    const NS = phone ? 256 : 512, NG = phone ? 80 : 128, NT = 3, tNet = store(NS, NS, HF ? gl.R16F : gl.R8, true, gl.REPEAT); sharp(phone ? 4 : 8); env.net = tNet;
    const vNet = gl.createVertexArray(); let nNet = 0;
    const rng = s => () => (s = s * 48271 % 2147483647) / 2147483647, waves = [], wU = new Float32Array(WAVES * 4); { let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (const [a, b] of [[1, 1], [2, 0], [1, 2], [2, -1], [0, 2], [3, 1], [2, 2], [1, -3], [3, -2], [4, 0], [0, 4], [3, 3], [4, 2], [2, -4], [5, 1], [1, 5], [4, -3], [5, -2], [6, 1], [3, 5], [6, -3], [2, 7]]) { const m = Math.hypot(a, b); waves.push([a, b, Math.pow(m, -2.15) * (.7 + .6 * r()), Math.sqrt(9.81 * 2 * PI * m / NT) * .42, r() * 6.283]); } }
    /* 網格比畫面大一圈，水波推歪了也蓋得滿。推到底（所有波同時最高）也碰不到畫面的最外圈不畫（2027-01-02） */
    { gl.bindVertexArray(vNet); const n = NG + 1, t = [], out = k => { const d = .036 * waves.reduce((a, w) => a + Math.abs(w[k]) * w[2], 0); return [i => (i + 1) / NG * 1.36 - .18 >= -d, i => i / NG * 1.36 - .18 <= 1 + d]; }, [x0, x1] = out(0), [y0, y1] = out(1); for (let r = 0; r < NG; r++) for (let i = 0; i < NG; i++) if (x0(i) && x1(i) && y0(r) && y1(r)) { const a = r * n + i; t.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); } nNet = t.length; buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(t)); }
    function weave(t) { waves.forEach(([a, b, h, w, p], i) => wU.set([a, b, h, (p - w * t) % (2 * PI)], i * 4)); const u = P.net.u; into(fb, tNet, NS, NS); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.net.p); gl.uniform1i(u.uM, NG); gl.uniform4fv(u.uW, wU); gl.uniform1f(u.uD, .036); gl.uniform1f(u.uR, NS); gl.bindVertexArray(vNet); gl.drawElements(gl.TRIANGLES, nNet, gl.UNSIGNED_SHORT, 0); gl.disable(gl.BLEND); use(0, tNet); gl.generateMipmap(T2); }
    /* 細塵和氣泡 */
    const nDust = phone ? 320 : 640, vDust = gl.createVertexArray(); gl.bindVertexArray(vDust); buffer(gl.ARRAY_BUFFER, new Float32Array(nDust * 4).map(rng(99))); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    const JETS = [[11.5, -2.7, 1], [13, 5.6], [38.5, 2.6, 1], [41, -4.8], [65.5, -2.6, 1], [68, 4.9], [92.5, 2.6, 1], [95, -4.7], [119.5, -2.5, 1], [122, 5], [141.4, 4], [150, -4.6]], nBub = JETS.length * 15, vBub = gl.createVertexArray(); { const r = rng(31), t = new Float32Array(nBub * 8), l = I.ground.l; let k = 0; for (const [s, m, mid] of JETS) { let a = 0; while (a < l.length - 2 && l[a + 1] < m) a++; const g = gu[clamp(Math.round((s - I.z0) / (I.z1 - I.z0) * (I.ns - 1)), 0, I.ns - 1) * I.nl + a] / 65535 * (I.ground.y1 - I.ground.y0) + I.ground.y0, y = mid ? deep(s) - 2.1 : g + .05; for (let i = 0; i < 15; i++, k += 8) t.set([curve(s) + m, y, -s, mid ? 4.3 : Math.max(1, -y - .15), (mid ? 10 : 0) + (i + r() * .8) / 15 * .62 + i % 3 * .11, .34 + .1 * r(), mid ? .45 + .75 * r() : r(), r() * 2 - 1], k); } gl.bindVertexArray(vBub); buffer(gl.ARRAY_BUFFER, t); for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); } } gl.bindVertexArray(null);

    /* ---- 畫布：海算多大。不超過這麼多點，放大到畫面的那一步是平滑的，水下看不出來 ---- */
    const fMS = gl.createFramebuffer(), fA = gl.createFramebuffer(), fB = gl.createFramebuffer(), fO = gl.createFramebuffer(); let rC, rD, tA, tB, BW = 1, BH = 1;
    function size(w, h) { const k = Math.min(1, Math.sqrt((/[?&]poster\b/.test(location.search) ? 9e6 : phone ? 90e4 : 19e5) / (w * h))), a = Math.max(8, Math.round(w * k)), b = Math.max(8, Math.round(h * k)); if (a === W && b === H) return; W = env.w = a; H = env.h = b; for (const t of [tA, tB, env.tex]) t && gl.deleteTexture(t); if (rC) { gl.deleteRenderbuffer(rC); gl.deleteRenderbuffer(rD); }
      BW = Math.ceil(W / 4); BH = Math.ceil(H / 4); tA = store(W, H, gl.RGBA8); into(fA, tA, W, H); tB = store(BW, BH, HF ? gl.RG16F : gl.RG8, false, gl.CLAMP_TO_EDGE, gl.NEAREST, gl.NEAREST); into(fB, tB, BW, BH); env.tex = store(W, H, gl.RGBA8, true); into(fO, env.tex, W, H);
      const n = Math.min(gl.getParameter(gl.MAX_SAMPLES), W * H > 15e5 || phone ? 2 : 4); rC = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rC); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, W, H); rD = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rD); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, fMS); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rC); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rD); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindRenderbuffer(gl.RENDERBUFFER, null); }

    /* ---- 鏡頭走的路：彎彎的峽谷，每一站深一點淺一點。直的畫面很窄，靠右邊岩壁游，礁石才一直看得到 ---- */
    function path(s) { const a = curve(s + 6) - 2 * curve(s) + curve(s - 6), k = ss(1.1, .62, W / H || 1); return { pos: [curve(s) + LOOK.near[0] * k, deep(s) + .16 * Math.sin(s * .21 + .6), -s], yaw: -Math.atan2(curve(s + 8) - curve(s - 1), 9) * .82 - LOOK.near[1] * k, pitch: LOOK.pitch + Math.atan((deep(s + 5) - deep(s - 1)) / 6) * .55 + .006 * Math.sin(s * .17), roll: clamp(-a * .012, -.026, .026) }; }
    const basis = c => { const f = Math.cos(c.yaw), v = Math.sin(c.yaw), p = Math.cos(c.pitch), e = Math.sin(c.pitch), C = Math.cos(c.roll || 0), S = Math.sin(c.roll || 0), r = [f, 0, -v], u = [v * e, p, f * e]; return { f: [-v * p, e, -f * p], r: r.map((x, i) => x * C + u[i] * S), u: u.map((x, i) => x * C - r[i] * S) }; };
    const matrix = (c, B, asp, n, z) => { const e = 1 / Math.tan(c.fov / 2), F = e / asp, dot = a => -(a[0] * c.pos[0] + a[1] * c.pos[1] + a[2] * c.pos[2]), d = (z + n) / (z - n), t = 2 * z * n / (z - n), { r, u, f } = B, x = dot(r), y = dot(u), w = dot(f); return new Float32Array([F * r[0], e * u[0], d * f[0], f[0], F * r[1], e * u[1], d * f[1], f[1], F * r[2], e * u[2], d * f[2], f[2], F * x, e * y, d * w - t, w]); };
    /* 字在的地方光束淡一點，才好讀 */
    const quiet = (s, asp) => { const i = clamp(Math.round(s / STEP), 0, 5), k = ss(0, 1, clamp((13 - Math.abs(s - i * STEP)) / 9)), end = i === 0 || i === 5; return [asp < 1 || end ? .5 : i % 2 ? .715 : .27, asp < 1 ? .3 : end ? .27 : .5, k]; };

    const SL = [I.sun[0] / I.sun[1], I.sun[2] / I.sun[1]], spot = new Float32Array(40), mid = new Float32Array(4); let now = { m: mood(0) }; const vis = [], runs = [], BANDS = [7, 13, 22, 1e9], stat = env.stat = {};
    /* 看得見表（2027-01-02）：鏡頭的路固定，沿路每一小段有哪幾顆石頭真的露得出來（其他的整顆被前面的石頭或沙地擋住）先算好了，擋住的不送進顯示卡。
       滑鼠只會讓鏡頭轉一點點、不會移動，算的時候視野已經多留了一圈。寬、直、中間三種畫面各一份；表頭和這份模型對不上、或視野比算的還大，就照原本的方式全部送。?see=0＝不用表。重算：docs/內頁-效能-0102/tools */
    const SEE = { on: !/[?&]see=0\b/.test(location.search), lim: [[.55, .78], [.70, .40], [.61, .59]], tab: null, row: 1, n: 0, at: -1, list: rocks };
    /* 記號：石頭的位置、鏡頭的路和視角。改了任何一個，表就不能用了（要重算） */
    { let m = 0; const add = v => { m = Math.imul(m, 31) + v >>> 0; }; for (const v of new Uint32Array(src.buffer, 0, src.length)) add(v); for (const v of [...EYE, STEP, ...LOOK.near, LOOK.pitch, LOOK.fov, ...BANDS.slice(0, 3), ...[0, 13, 29, 47, 71, 97, 131, 160].map(curve)]) add(Math.round(v * 1e4)); env.seeMark = m; }
    if (SEE.on) fetch(HERE + "see.bin" + VER).then(r => r.ok ? r.arrayBuffer() : null).then(b => { if (!b) return; const h = new DataView(b), d = new Uint8Array(b); if (h.getUint32(0, true) !== env.seeMark || h.getUint16(4, true) !== rocks.length) return; const n = h.getUint8(6); let at = 12; SEE.row = h.getFloat32(8, true); SEE.n = n; SEE.tab = [0, 1, 2].map(() => { const L = Array.from({ length: n }, () => []); for (const r of rocks) for (let k = d[at++]; k > 0; k--) { const a = d[at++], e = d[at++]; for (let j = a; j <= e; j++) L[j].push(r); } return L; }); }).catch(() => { });
    const seen = (s, asp, th, tw) => { if (!SEE.tab) return rocks; const k = ss(1.1, .62, asp), id = k === 0 ? 0 : k === 1 ? 1 : 2, l = SEE.lim[id], j = Math.floor(s / SEE.row); return th + .0147 * (1 + th * th) < l[0] && tw + .021 * (1 + tw * tw) < l[1] && j >= 0 && j < SEE.n ? SEE.tab[id][j] : rocks; };
    function draw(cam, t) {
      const asp = W / H, B = basis(cam), s = -cam.pos[2], m = mood(s), VP = matrix(cam, B, asp, .25, 160), th = Math.tan(cam.fov / 2), tw = th * asp; now = { m, t }; plain(); weave(t);
      /* 看得到的石頭：由近到遠，近的細、遠的粗 */
      const dw = Math.hypot(1, tw), dh = Math.hypot(1, th); vis.length = 0;
      for (const r of seen(s, asp, th, tw)) { const x = r.x - cam.pos[0], y = r.y - cam.pos[1], z = r.z - cam.pos[2], d = x * B.f[0] + y * B.f[1] + z * B.f[2]; if (d < -r.R || d > 46 + r.R || r.R < .5 && d > 26) continue; if (Math.abs(x * B.r[0] + y * B.r[1] + z * B.r[2]) - d * tw > r.R * dw || Math.abs(x * B.u[0] + y * B.u[1] + z * B.u[2]) - d * th > r.R * dh) continue; const q = r.R / Math.max(d, .5); r.d = d; r.l = q > .40 ? 0 : q > .14 ? 1 : q > .046 ? 2 : 3; r.b = d <= BANDS[0] ? 0 : d <= BANDS[1] ? 1 : d <= BANDS[2] ? 2 : 3; r.s = (r.b * 24 + r.k * 4 + r.l) * 2 + r.m; vis.push(r); }
      if (vis.length > MAX) { vis.sort((a, b) => a.d - b.d); vis.length = MAX; } vis.sort((a, b) => a.s - b.s || a.d - b.d); runs.length = 0; for (let i = 0; i < vis.length; i++) { const r = vis[i]; sent.set(r.f, i * 16); if (!i || vis[i - 1].s !== r.s) runs.push({ i, j: i + 1, d: r.d, b: r.b, r }); else runs[runs.length - 1].j = i + 1; }
      runs.sort((a, b) => a.b - b.b || a.d - b.d);      /* 同一段距離裡也由近到遠畫：後面的石頭被擋住就不用再算一次（2027-01-02） */ gl.bindBuffer(gl.ARRAY_BUFFER, dyn); gl.bufferSubData(gl.ARRAY_BUFFER, 0, sent, 0, vis.length * 16);

      /* 光從哪裡進來：最近的兩組。後面那組走到身後才換掉，換的時候看不到 */
      const g0 = Math.ceil((s - 5 - LOOK.ahead) / STEP - 1e-6); for (let n = 0; n < 2; n++) { const g = g0 + n, w = g * STEP + LOOK.ahead, side = g % 2 ? -1 : 1, fade = 1 - ss(34, 47, w - s); mid[n * 2] = curve(w); mid[n * 2 + 1] = -w; SPOTS.forEach(([l, a, r, k], i) => { const at = w + SL[1] * DEEP + a + 1.2 * Math.sin(g * 3.3 + i * 2.3), x = curve(at) + side * l + .5 * Math.sin(g * 2.1 + i * 1.7) + SL[0] * DEEP, z = -at + SL[1] * DEEP; spot.set([x, z, r, k * fade * (.70 + .75 * swellAt(x, z, t))], (n * 5 + i) * 4); }); }
      const common = p => { const u = p.u; gl.useProgram(p.p); gl.uniform3fv(u.uCam, cam.pos); gl.uniform3fv(u.uS, I.sun); gl.uniform3fv(u.uK, m.k); gl.uniform3fv(u.uBH, m.h); gl.uniform3fv(u.uBD, m.d); gl.uniform3fv(u.uBU, m.u); gl.uniform4f(u.uL, m.sun, m.amb, m.net, m.win); gl.uniform1f(u.uT, t); if (u.uWav) gl.uniform1i(u.uWav, 7); if (u.uSpot) gl.uniform4fv(u.uSpot, spot); return u; }, eye = u => { gl.uniform3fv(u.uR, B.r); gl.uniform3fv(u.uU, B.u); gl.uniform3fv(u.uF, B.f); gl.uniform2f(u.uTan, tw, th); }, land = u => { gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform3f(u.uG0, I.z0, I.z1, I.hl); if (u.uG1) gl.uniform2f(u.uG1, I.ground.y0, I.ground.y1); if (u.uGH) gl.uniform1i(u.uGH, 4); if (u.uGU) gl.uniform1i(u.uGU, 9); gl.uniform1i(u.uNet, 0); gl.uniform1f(u.uNT, NT); gl.uniform1i(u.uDet, 1); };
      into(fMS, null, W, H); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); use(0, tNet); use(1, tDet); use(2, tLR); use(3, tRock, TA); use(4, tGH); use(5, tSand); use(6, tLG); use(7, tWav); use(8, tCeil); use(9, tGU);
      { const u = common(P.rock); land(u); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);      /* 石頭背對鏡頭的那一面不畫（2027-01-02）；左右翻過的石頭正反面相反，分開送 */
        gl.uniform1f(u.uM, M); gl.uniform3f(u.uLM, I.cols, I.rows, I.t); gl.uniform1i(u.uLR, 2); gl.uniform1i(u.uRock, 3); gl.uniform1f(u.uRN, RN); let tris = 0; for (const { i, j, r: { k, l, m } } of runs) { gl.frontFace(m ? gl.CCW : gl.CW); gl.bindVertexArray(vRock[k]); gl.bindBuffer(gl.ARRAY_BUFFER, dyn); for (let a = 0; a < 4; a++) gl.vertexAttribPointer(3 + a, 4, gl.FLOAT, false, 64, i * 64 + a * 16); gl.drawElementsInstanced(gl.TRIANGLES, LV[l][1], gl.UNSIGNED_SHORT, LV[l][0], j - i); tris += LV[l][1] / 3 * (j - i); } stat.rocks = vis.length; stat.runs = runs.length; stat.tris = tris; gl.frontFace(gl.CCW); gl.disable(gl.CULL_FACE); }
      { const u = common(P.sand); land(u); gl.uniform2i(u.uGN, I.nl, I.ns); gl.uniform1i(u.uSand, 5); gl.uniform1i(u.uLG, 6); const h = (I.z1 - I.z0) / (I.ns - 1), a = clamp(Math.floor((s - 3 - I.z0) / h), 0, I.ns - 2), b = clamp(Math.ceil((s + 50 - I.z0) / h), a + 1, I.ns - 1), n = (I.nl - 1) * 6; gl.bindVertexArray(vSand); gl.drawElements(gl.TRIANGLES, (b - a) * n, gl.UNSIGNED_SHORT, a * n * 2); }
      { const u = common(P.back); eye(u); gl.uniform1i(u.uCeil, 8); gl.depthMask(false); full(); gl.depthMask(true); gl.disable(gl.DEPTH_TEST); }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fMS); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fA); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
      { const u = common(P.beam); into(fB, null, BW, BH); eye(u); use(0, tA); gl.uniform1i(u.uA, 0); gl.uniform2fv(u.uMid, mid); full(); }
      { const u = P.out.u; into(fO, null, W, H); gl.useProgram(P.out.p); use(0, tA); use(1, tB); gl.uniform1i(u.uA, 0); gl.uniform1i(u.uB, 1); gl.uniform3fv(u.uCalm, quiet(s, asp)); gl.uniform3fv(u.uBeam, LOOK.beam.map(c => c * m.ray * LOOK.ray)); full(); }
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_COLOR, gl.ZERO, gl.ONE); const dots = (p, v, n, c) => { const u = p.u; gl.useProgram(p.p); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform3fv(u.uCam, cam.pos); gl.uniform3fv(u.uF, B.f); gl.uniform1f(u.uT, t); gl.uniform1f(u.uPx, H / 2 / th); gl.uniform3fv(u.uC, c); if (u.uBox) gl.uniform3f(u.uBox, 15, 8.5, 17); gl.bindVertexArray(v); gl.drawArrays(gl.POINTS, 0, n); };
      dots(P.bub, vBub, nBub, [.66, .84, .90].map(c => c * (.5 + .24 * m.sun))); dots(P.dust, vDust, nDust, [.60, .78, .84].map(c => c * .85 * (.45 + .36 * m.sun))); gl.disable(gl.BLEND);
      gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); use(0, env.tex); gl.generateMipmap(T2);
    }
    /* 玻璃球裡外共用的水色：遠的球淡進同一片水裡 */
    env.glsl = `uniform vec3 goK, goBH;
vec2 goRipple(vec2 uv, float t){ return vec2(0.); }
vec3 goAir(vec3 c, float m){ vec3 T=exp(-goK*m), l=pow(max(c,0.),vec3(2.2)); l=-log(max(1.-l,.004))/${LOOK.exposure}; l=l*T+goBH*(1.-T); return pow(1.-exp(-l*${LOOK.exposure}),vec3(1./2.2)); }
`;
    function bind(g, p) { const m = p.__sea ||= { k: g.getUniformLocation(p, "goK"), h: g.getUniformLocation(p, "goBH") }; g.uniform3fv(m.k, now.m.k); g.uniform3fv(m.h, now.m.h); }
    /* 小水滴用的：這一點是不是在石頭裡、沙地下；畫面上每一點離鏡頭多遠的那張圖 */
    env.solid = (x, y, z, r) => { const l = I.ground.l, m = x - curve(-z); let a = 0; while (a < l.length - 2 && l[a + 1] < m) a++; const g = gu[clamp(Math.round((-z - I.z0) / (I.z1 - I.z0) * (I.ns - 1)), 0, I.ns - 1) * I.nl + a] / 65535 * (I.ground.y1 - I.ground.y0) + I.ground.y0; if (y < g + r + .15 || y > -.6) return true; return rocks.some(o => Math.hypot(o.x - x, o.y - y, o.z - z) < o.R * .82 + r); };
    env.depth = () => tA;
    env.swell = t => swellAt(0, -9, t); env.ready = Promise.resolve(true); return env;
  };
})();
