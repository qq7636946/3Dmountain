/* 河岸的石頭與草（2026-12-25）
   沿著四條河找出真正的水邊：窄的岸堆碎石、寬的岸長草，岩腳有落石，岩台上有短草，花很少。
   全部分格存好，每格只送「看得到、夠近」的；越遠越疏、越小，鏡頭升高就自然不見（俯視圖靠烘好的顏色）。 */
import * as THREE from "three";
const GLSL3 = THREE.GLSL3, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rnd = a => { let s = a; const f = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.at = n => { s = a + Math.imul(n, 0x6D2B79F5) | 0; }; return f; };   /* .at(n)：跳到第 n 個 */
const hs = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (hs(i, j) * (1 - a) + hs(i + 1, j) * a) * (1 - b) + (hs(i, j + 1) * (1 - a) + hs(i + 1, j + 1) * a) * b; };

/* 多遠還留多少：[開始變疏, 變少, 全部不見]（以 52 度視角、900 點高的畫面換算的距離） */
const FAR = { grass: [9, 27, 52], ledge: [5, 12, 21], flower: [9, 22, 40], stone: [12, 34, 62] };
const keep = (q, f) => mix(1, .38, ss(f[0], f[1], q)) * (1 - ss(f[1], f[2], q)), EDGE = .16;

/* ---------- 著色：和地面用同一套光 ---------- */
const SHARED = /* glsl */`
uniform sampler2D colT,shT; uniform float uRock,uGreen,uSat,uZoom,uPx; uniform vec3 uFar;
float keep(float q){ return mix(1.,.38,smoothstep(uFar.x,uFar.y,q))*(1.-smoothstep(uFar.y,uFar.z,q)); }
float grow(float rank,float d){ return clamp((keep(d*uZoom)*1.16-rank)/.16,0.,1.); }
vec3 landTint(vec3 a,float rock){ float l=dot(a,vec3(.3,.59,.11)); a=mix(vec3(l)*vec3(.94,1.02,1.),a,uSat*mix(.80,1.,rock)); a=mix(a,a*vec3(.82,.98,1.10)+vec3(0.,.002,.006),uBlue*.75); return a*mix(uGreen,uRock*mix(1.,.80,uDay),rock); }
vec3 sunC(float pool){ return mix(uSunCool,uSunWarm,pool)*mix(1.-uPool*.80,1.14,pool)*uSun; }
float openC(float b){ return mix(mix(mix(.52,.40,uDay),.74,uFirst),1.,b); }                                /* 天光照得進來多少 */
vec3 skyC(float hem,float ao,float pool,float y){ vec3 k=mix(uSkyLow*.40,uSkyUp*.74,hem); k=mix(k,vec3(dot(k,vec3(.3,.5,.2)))*mix(vec3(.94,1.,1.10),vec3(.96,1.02,1.03),uFirst),.62-.22*uDay+.16*uFirst)*mix(1.,1.55,uDay); return uAmb*k*ao*mix(1.-uPool*.34,1.,pool)+uSkyUp*vec3(.08,.12,.17)*(1.-.6*hem)*exp(-max(y,0.)*.28); }`;

/* 草：每片葉子是一條彎弧，顏色從腳下的地面長出來；葉尖的影子往太陽的反方向查，影子邊上只亮葉尖 */
const GRASS_VS = /* glsl */`
in vec3 position; in vec4 aB; in vec4 aC; in vec4 iA, iB; uniform mat4 projectionMatrix, viewMatrix; uniform float uMin; out vec4 vC;
void main(){
  float d0=distance(uCam,vec3(iA.x,iA.y*uRelief,iA.z)), g=grow(iB.z,d0), sd=iB.w, t=position.y, ear=aC.w, dn=keep(d0*uZoom);
  if(g<=0.){ gl_Position=vec4(0.,0.,2.,1.); vC=vec4(0.); return; }
  float a=aB.x+sd*6.2832, L=iA.w*aB.z*g; vec2 dir=vec2(cos(a),sin(a)), rt=iA.xz+vec2(cos(a+aC.y),sin(a+aC.y))*aB.y*iA.w*mix(.55,.85,sd);
  float gy=texture(hT,huv(rt)).r*uRelief; L*=smoothstep(-.01,.055,gy);
  /* 風：一陣一陣輕輕推過去 */
  float gust=vn(rt*.42+vec2(-uTime*.42,uTime*.23)), fl=sin(uTime*2.1+rt.x*3.1+rt.y*2.3+aB.x*5.)*.5+sin(uTime*3.7+aB.x*9.+rt.y*4.)*.25;
  vec2 bend=dir*aB.w+iB.xy+vec2(.80,-.30)*(gust-.38)*.62+dir*fl*.055; float k=max(length(bend),.06); vec2 nb=bend/k; float t0=.10*k, th=t0+k*t;
  vec3 P=vec3(rt.x,gy-.02,rt.y)+vec3(nb.x,0.,nb.y)*L*(cos(t0)-cos(th))/k+vec3(0.,1.,0.)*L*(sin(th)-sin(t0))/k;
  vec3 T=vec3(nb.x*sin(th),cos(th),nb.y*sin(th)), nu=vec3(-nb.x*cos(th),sin(th),-nb.y*cos(th)), V=normalize(uCam-P), s1=vec3(-nb.y,0.,nb.x), s2=normalize(cross(T,V)+1e-4); s1=normalize(mix(s1*sign(dot(s1,s2)+1e-4),s2,mix(.55,1.,ear)));
  float d=distance(uCam,P), w=aC.x*position.z*mix(1.7,1.,dn)*mix(.8,1.2,sd); w=max(w,uMin*d/uPx*min(position.z*3.,1.)*mix(1.,.8,t));
  P+=s1*position.x*w; gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
  /* 光 */
  vec2 u=iuv(rt), lh=uSunDir.xz/max(length(uSunDir.xz),.01); float el=max(uSunDir.y,.02)/max(length(uSunDir.xz),.01); vec3 gr=textureLod(colT,u,1.5).rgb, sh=texture(shT,u).rgb, s2h=textureLod(shT,iuv(rt-lh*min(max(P.y-gy,0.)/el,.7)),0.).rgb; float pool=poolAt(rt), s=max(mix(sh.r,sh.g,uDay)*.55,mix(s2h.r,s2h.g,uDay)), v1=fract(sd*13.7+aC.z), v2=fract(sd*3.7+aC.z*.35), tone=(.70+.58*v1)*mix(.74,1.18,vn(rt*1.15+5.));
  float pt=vn(rt*.31+17.); vec3 al=landTint(gr,0.), leaf=landTint(mix(mix(vec3(.126,.228,.108),vec3(.172,.254,.104),pt),vec3(.250,.285,.146),smoothstep(.62,1.,v2*.7+pt*.42)),0.); leaf=mix(leaf,landTint(vec3(.345,.305,.185),0.),step(.93,fract(v2*7.3+aB.x))); al=mix(al*.8,mix(al,leaf,.70)*tone,smoothstep(0.,.30,t)); al=mix(al,al*1.30+vec3(.060,.067,.041),t*t*.9); al=mix(al,landTint(mix(vec3(.31,.34,.22),vec3(.34,.30,.24),v2),0.)*tone,ear*smoothstep(.76,.84,t));
  vec3 nf=nu*sign(dot(nu,V)+1e-4), n=normalize(mix(nf,vec3(0.,1.,0.),.45)+s1*position.x*.35); float ao=mix(.14,1.,smoothstep(-.04,.86,t)), nl=dot(n,uSunDir), back=max(dot(-V,uSunDir),0.), thru=max(-dot(nf,uSunDir),0.); vec3 sun=sunC(pool)*s*ao;
  vec3 c=al*(sun*max((nl+.25)/1.25,0.)*2.6+skyC(.62+.38*t,openC(sh.b)*ao,pool,P.y)*vec3(1.74,1.62,1.18))+al*mix(vec3(1.08,1.16,.76),vec3(.98,1.13,.94),uDay)*sun*(thru*mix(1.9,1.4,uDay)+pow(back,3.)*2.2)*mix(vec3(1.),vec3(.40,.52,.50),uFirst)*smoothstep(.22,.95,t);
  c*=mix(1.,.55,smoothstep(.86,1.,t)*(1.-ear))*mix(vec3(1.),vec3(.88,.86,.90),uFirst); float h; c=hazeOn(c,P,h); vC=vec4(c,d);
}`;
const PLAIN_FS = `in vec4 vC; out vec4 C; void main(){ C=vC; }`;

/* 花：一枝五朵，很小；一片裡大多同一種顏色 */
const FLOWER_VS = /* glsl */`
in vec3 position; in vec4 aB; in vec4 iA, iB; uniform mat4 projectionMatrix, viewMatrix; uniform float uMin; out vec4 vC;
void main(){
  float d0=distance(uCam,vec3(iA.x,iA.y*uRelief,iA.z)), g=grow(iB.z,d0); if(g<=0.){ gl_Position=vec4(0.,0.,2.,1.); vC=vec4(0.); return; }
  float sd=iB.w, a=sd*6.2832+aB.x, L=iA.w*aB.y*g; vec2 dir=vec2(cos(a),sin(a)), rt=iA.xz+dir*iA.w*.26; float gust=vn(rt*.42+vec2(-uTime*.42,uTime*.23)); vec2 lean=dir*.30+vec2(.80,-.30)*(gust-.38)*.34+iB.xy*.35;
  float t=aB.z, y=texture(hT,huv(rt)).r*uRelief, px=d0/uPx; vec3 P=vec3(rt.x+lean.x*L*t*t,y+L*t*(1.-.7*t*dot(lean,lean)),rt.y+lean.y*L*t*t), V=normalize(uCam-P);
  vec3 ax=normalize(vec3(lean.x,.9,lean.y)+V*.75), r=normalize(cross(ax,vec3(.3,.1,1.))), q=cross(ax,r); float S=max(.0128*mix(.8,1.25,fract(sd*17.+aB.x)),px*1.10)*g;
  if(aB.w<.5) P+=normalize(cross(vec3(0.,1.,0.),V))*position.x*max(.0022,px*.35); else P+=(r*position.x+q*position.y+ax*position.z)*S;
  vec2 u=iuv(rt); vec3 sh=texture(shT,u).rgb; float pool=poolAt(rt), s=mix(sh.r,sh.g,uDay), k=vn(iA.xz*.23+40.)*.62+.19+(fract(sd*7.7+aB.x*.13)-.5)*.62;
  vec3 al=aB.w<.5?landTint(vec3(.20,.28,.13),0.):aB.w<1.5?mix(mix(vec3(.74,.78,.80),vec3(.74,.64,.27),smoothstep(.55,.58,k)),vec3(.50,.45,.76),smoothstep(.40,.37,k))*(aB.w>1.2?.70:1.04):vec3(.58,.46,.17);
  vec3 c=al*(sunC(pool)*s*(max(dot(ax,uSunDir),0.)*.7+.40+pow(max(dot(-V,uSunDir),0.),3.)*.5)*1.9+skyC(.9,openC(sh.b),pool,P.y)*1.25); float h; c=hazeOn(c,P,h); vC=vec4(c,distance(uCam,P)); gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;

/* 石頭：板岩的紋理貼三面，水邊濕、上面乾，頂上偶爾有青苔 */
const STONE_VS = /* glsl */`
in vec3 position, normal; in vec4 iA, iB, iC; uniform mat4 projectionMatrix, viewMatrix; out vec3 vP, vN, vL, vM; out vec4 vS; out vec3 vH, vG; out float vR;
vec3 qr(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
void main(){
  vec3 o=vec3(iA.x,iA.y*uRelief,iA.z); float d=distance(uCam,o), g=grow(iA.w,d); if(g<=0.){ gl_Position=vec4(0.,0.,2.,1.); vP=vN=vL=vM=vH=vG=vec3(0.); vR=1.; vS=vec4(0.); return; }
  vec3 s=iC.xyz*g; vL=position*iC.xyz; vM=normalize(normal/iC.xyz); vN=qr(iB,vM); vP=o+qr(iB,position*s); vec2 u=iuv(mix(iA.xz,vP.xz,.8)); vH=texture(shT,u).rgb; vec3 g0=textureLod(colT,u,3.).rgb; vG=landTint(g0,.4); vR=mix(.56,1.42,smoothstep(.022,.19,dot(g0,vec3(.3,.59,.11)))); vS=vec4(texture(hT,huv(iA.xz)).r*uRelief,max(iC.x,iC.z),iC.w,poolAt(iA.xz));
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`;
const STONE_FS = /* glsl */`
in vec3 vP, vN, vL, vM, vH, vG; in vec4 vS; in float vR; out vec4 C; uniform sampler2D rockT, slateT, grassT, relT; uniform float uFine;
void main(){
  float d=distance(uCam,vP), sd=vS.z; vec3 N=normalize(vN), w=pow(abs(vM),vec3(4.)); w/=w.x+w.y+w.z; vec3 L=vL*(.50+.085/max(vS.y,.04))+sd*vec3(3.1,5.3,7.7);
  float a=texture(slateT,L.zy).r*w.x+(texture(slateT,L.xz).r+texture(slateT,L.zx*.83+.37).r)*.5*w.y+texture(slateT,L.xy).r*w.z-.5; vec3 b=texture(rockT,L.zy*2.3).rgb*w.x+texture(rockT,L.xz*2.3).rgb*w.y+texture(rockT,L.xy*2.3).rgb*w.z-.5, g=texture(grassT,vP.xz*1.9+vP.y*.7+sd).rgb-.5; float det=1.-smoothstep(14.,46.,d*uZoom);
  float cv=1.; if(uFine>.5&&det>.01){ vec3 K=L*1.45+.13; cv=texture(relT,K.zy).g*w.x+texture(relT,K.xz).g*w.y+texture(relT,K.xy).g*w.z; cv=mix(1.,clamp(.42+cv*.80,.55,1.08),det); }   /* 石頭自己的裂縫：暗的地方是真的凹進去 */
  N=normalize(N+(vec3(b.g,b.b,-b.g)*mix(.50,.62,uFine)+vec3(a,-a,a)*.16)*det); vec3 Ns=N;
  vec3 al=mix(vec3(.098,.126,.136),vec3(.200,.224,.216),fract(sd*7.1)*.66)*clamp(1.+(a*.80+b.r*.75+g.r*.45)*mix(.45,1.,det),.3,1.9)*mix(.90,1.22,fract(sd*3.3))*mix(vR,1.,smoothstep(.10,-.05,vP.y));
  /* 青苔：從頂面往下爬，邊緣是碎的 */
  float moss=smoothstep(.50,.72,N.y*.62+(fract(sd*11.3)-.62)*.70+g.r*.85+a*.45)*smoothstep(.10,.34,vP.y)*smoothstep(.09,.2,vS.y); N=normalize(N+vec3(g.g,0.,g.b)*.55*moss*det); al=mix(al,vec3(.054,.096,.046)*(1.+1.7*g.r)*mix(.75,1.25,fract(sd*5.9)),moss*.88); al=landTint(al,1.-moss)*cv;
  float wet=1.-smoothstep(.012,mix(.085,.25,uFine),vP.y+a*.05), gnd=vP.y-max(vS.x,0.), ao=mix(.55,1.,smoothstep(-.12,.70,gnd/max(vS.y,.02)))*mix(1.,.60,smoothstep(.0,-.5,a)); al*=mix(1.,.42,wet); if(uFine>.5) Ns=normalize(mix(N,normalize(vN),.75*wet));   /* 濕的石頭有一層水膜，反光是平滑的，不是一粒一粒 */
  vec3 V=normalize(uCam-vP), R=reflect(-V,Ns); float s=mix(vH.r,vH.g,uDay), nl=max(dot(N,uSunDir),0.), occ=openC(vH.b)*ao; vec3 sun=sunC(vS.w)*s;
  vec3 c=al*(sun*(nl*2.6*mix(.75,1.,ao)+vG*(1.-.62*N.y)*1.15*mix(.55,1.,ao))+skyC(N.y*.5+.5,occ,vS.w,vP.y)*mix(vec3(1.84,1.69,1.42),vec3(2.0,1.64,1.24),uDay)*(1.+.50*pow(max(N.y,0.),2.))); float F=pow(1.-max(dot(Ns,V),0.),4.);
  c+=mix(uSkyLow,uSkyUp,.5)*(F*.10+.02)*mix(.35,mix(2.2,1.3,uFine),wet)*ao*vH.b+sun*pow(max(dot(R,uSunDir),0.),mix(16.,60.,wet))*mix(.03,.26,wet);
  c+=sun*F*pow(max(dot(-V,uSunDir),0.),3.)*.35;
  c*=mix(vec3(1.),vec3(.45,.62,.70),smoothstep(.02,-.25,vP.y)); float h; c=hazeOn(c,vP,h); C=vec4(c,d);
}`;

/* 接觸陰影：石頭腳下暗一圈，太陽照得到的地方往背光面拖長 */
const SHADE_VS = /* glsl */`
in vec3 position; in vec4 iA, iC; uniform mat4 projectionMatrix, viewMatrix; out vec2 vQ; out float vA;
void main(){ vec3 o=vec3(iA.x,iA.y*uRelief,iA.z); float d=distance(uCam,o), g=grow(iA.w,d); if(g<=0.){ gl_Position=vec4(0.,0.,2.,1.); vQ=vec2(2.); vA=0.; return; }
  vec3 sh=texture(shT,iuv(iA.xz)).rgb; float s=mix(sh.r,sh.g,uDay), r=max(iC.x,iC.z)*g; vec2 L=-normalize(uSunDir.xz+1e-4); vec2 q=position.xy, w=iA.xz+q*r*1.6+L*r*s*(.30+max(dot(q,L),0.)*.8);
  float e=max(r*1.2,.12), hx=texture(hT,huv(iA.xz+vec2(e,0.))).r-texture(hT,huv(iA.xz-vec2(e,0.))).r, hz=texture(hT,huv(iA.xz+vec2(0.,e))).r-texture(hT,huv(iA.xz-vec2(0.,e))).r, sl=length(vec2(hx,hz))*uRelief/(2.*e);
  vec3 P=vec3(w.x,texture(hT,huv(w)).r*uRelief+.010+sl*r*.10+d*.0008,w.y); vQ=q; vA=mix(.42,.66,s)*g*(1.-smoothstep(.55,1.,d*uZoom/uFar.y))*smoothstep(-.09,-.01,P.y)*(1.-smoothstep(.45,.95,sl)); gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`;
const SHADE_FS = `in vec2 vQ; in float vA; out vec4 C; void main(){ float r=length(vQ), a=vA*(1.-smoothstep(.30,1.,r)); C=vec4(0.,0.,0.,a); }`;

/* 石頭映在水裡：從石頭腳下往鏡頭的方向拉長（長度照真的倒影算），邊緣被水波切碎；只給精細版 */
const MIRROR_VS = /* glsl */`
in vec3 position; in vec4 iA, iC; uniform mat4 projectionMatrix, viewMatrix; out vec3 vQ; out vec4 vK;
void main(){ vec3 o=vec3(iA.x,iA.y*uRelief,iA.z); float d=distance(uCam,o), g=grow(iA.w,d), r=max(iC.x,iC.z)*g, top=iA.y*uRelief+iC.y*.62*g, bed=texture(hT,huv(iA.xz)).r; vec2 t=uCam.xz-iA.xz; float D=max(length(t),.01); t/=D;
  if(g<=0.||top<.04||bed>.0||D<r*1.5){ gl_Position=vec4(0.,0.,2.,1.); vQ=vec3(2.); vK=vec4(0.); return; }
  float l=position.y*.5+.5, len=min(D*top/(uCam.y+top),D*.6); vec2 w=iA.xz+t*(r*mix(-.10,.50,l)+len*l)+vec2(-t.y,t.x)*position.x*r*mix(1.22,.80,l); vec3 P=vec3(w.x,.003,w.y), V=normalize(uCam-P), sh=texture(shT,iuv(iA.xz)).rgb; float pool=poolAt(iA.xz), nv=clamp(V.y,.03,1.), F=.02+.98*pow(1.-nv,5.)*.82;
  vec3 c=landTint(vec3(.150,.176,.176)*mix(.80,1.2,fract(iC.w*3.3)),1.)*(sunC(pool)*mix(sh.r,sh.g,uDay)*.55+skyC(.42,openC(sh.b)*.62,pool,.2)*1.15)*mix(.16,1.,smoothstep(.10,.55,l)); float h; c=hazeOn(c,P,h); vQ=vec3(position.x,l,dot(w,t)); vK=vec4(c,smoothstep(.0,-.10,bed)*clamp(F*1.2+.22*(1.-l),0.,.62)*(1.-smoothstep(.6,1.,d*uZoom/uFar.z))*smoothstep(-.02,.02,top)); gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`;
const MIRROR_FS = /* glsl */`in vec3 vQ; in vec4 vK; out vec4 C; void main(){ float n=vn(vec2(vQ.z*9.+uTime*1.1,vQ.x*1.3+4.))-.5, m=vn(vec2(vQ.z*23.+uTime*1.9,vQ.x*2.1))-.5, e=1.-abs(vQ.x+(n*.55+m*.35)*vQ.y)-(n+m*.7)*mix(.12,.75,vQ.y)-vQ.y*.22; float a=vK.a*smoothstep(.0,.34,e)*(1.-smoothstep(.35,1.,vQ.y+n*.35)); C=vec4(vK.rgb*a,a); }`;

/* ---------- 形狀 ---------- */
/* 一叢草：每片葉子的角度、離中心多遠、長度、彎度。三種粗細用同一組葉子（遠的只是少幾片、少幾節），換的時候葉子不會跳。ear：抽穗的細莖 */
function tuftGeo(blades, use, ts, wide = 1, ear = 0) {
  const R = rnd(77 + ear), p = [], b = [], c = [], ix = [], W = ear ? [.40, .32, .26, .80, 1, 0] : ts.map(t => (.55 + .45 * ss(0, .28, t)) * Math.sqrt(1 - t));
  for (let i = 0; i < blades; i++) {
    const f = (i + .5) / blades, an = i * 2.39996 + R() * .8, rr = ear ? .1 + .5 * R() : .05 + .50 * Math.sqrt(f), len = ear ? .78 + .42 * R() : mix(1, .52, f * R() + (1 - f) * .15), bend = ear ? .16 + .30 * R() : mix(.28, 1.45, f) * (.7 + .6 * R()), w = (ear ? .0042 : .0050 + .0036 * R()) * wide, off = (R() - .5) * 1.4, ph = R(), o = p.length / 3;
    if ((i * 7 + 3) % blades >= use) continue;
    ts.forEach((t, k) => { const tip = k === ts.length - 1; for (const s of tip ? [0] : [-1, 1]) { p.push(s, t, tip ? .0 : W[k]); b.push(an, rr, len, bend); c.push(w, off, ph, ear); } });
    for (let k = 0; k < ts.length - 2; k++) { const a = o + k * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } const a = o + (ts.length - 2) * 2; ix.push(a, a + 1, a + 2);
  }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("aB", new THREE.Float32BufferAttribute(b, 4)); g.setAttribute("aC", new THREE.Float32BufferAttribute(c, 4)); g.setIndex(ix); return g;
}
function flowerGeo() {
  const p = [], b = [], ix = []; [[0, 1.18, 1], [1.3, 1.0, .9], [2.6, .9, .8], [3.8, 1.08, .95], [5.1, .82, .75]].forEach(([an, len, k]) => {
    let o = p.length / 3; for (const t of [0, 1]) for (const s of [-1, 1]) { p.push(s, 0, 0); b.push(an, len, t, 0); } ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
    o = p.length / 3; p.push(0, 0, 0); b.push(an, len, 1, 2); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832 + an, r = (i & 1 ? .90 : 1.03) * k; p.push(Math.cos(a) * r, Math.sin(a) * r, i & 1 ? .10 : .26); b.push(an, len, 1, i & 1 ? 1.4 : 1); ix.push(o, o + 1 + i, o + 1 + (i + 1) % 10); }
  });
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("aB", new THREE.Float32BufferAttribute(b, 4)); g.setIndex(ix); return g;
}
/* 石頭：用幾個平面切出來的塊，稜角磨掉一點；面是平的，光在磨掉的邊上轉過去 */
function cut(planes) {
  const V = [], F = planes.map(() => []); for (let i = 0; i < planes.length; i++) for (let j = i + 1; j < planes.length; j++) for (let k = j + 1; k < planes.length; k++) {
    const [a, b, c] = [planes[i], planes[j], planes[k]], D = a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]); if (Math.abs(D) < 1e-5) continue;
    const x = (a[3] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[3] * c[2] - b[2] * c[3]) + a[2] * (b[3] * c[1] - b[1] * c[3])) / D, y = (a[0] * (b[3] * c[2] - b[2] * c[3]) - a[3] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[3] - b[3] * c[0])) / D, z = (a[0] * (b[1] * c[3] - b[3] * c[1]) - a[1] * (b[0] * c[3] - b[3] * c[0]) + a[3] * (b[0] * c[1] - b[1] * c[0])) / D;
    if (planes.every(p => p[0] * x + p[1] * y + p[2] * z <= p[3] + 1e-5)) { const n = V.length; V.push([x, y, z]); F[i].push(n); F[j].push(n); F[k].push(n); }
  }
  return { V, F: F.map((f, i) => { if (f.length < 3) return null; const p = planes[i], c = [0, 1, 2].map(k => f.reduce((s, v) => s + V[v][k], 0) / f.length), u = V[f[0]].map((v, k) => v - c[k]), w = [p[1] * u[2] - p[2] * u[1], p[2] * u[0] - p[0] * u[2], p[0] * u[1] - p[1] * u[0]], an = v => { const d = V[v].map((q, k) => q - c[k]); return Math.atan2(d[0] * w[0] + d[1] * w[1] + d[2] * w[2], d[0] * u[0] + d[1] * u[1] + d[2] * u[2]); }; return { n: p, c, v: [...f].sort((a, b) => an(a) - an(b)) }; }).filter(Boolean) };
}
function stoneGeo(seed, { box = [1, .5, .75], cuts = 5, worn = .10, soft = .22 }) {
  const R = rnd(seed), P = [], nrm = (x, y, z, d) => { const l = Math.hypot(x, y, z); P.push([x / l, y / l, z / l, d]); };
  { const j = () => (R() - .5) * .66; for (const s of [-1, 1]) { nrm(s, j() * .8 + .20, j(), .86 + .14 * R()); nrm(j() * .7, s, j() * .7, .86 + .14 * R()); nrm(j(), j() * .8 + .20, s, .86 + .14 * R()); } for (let i = 0; i < cuts; i++) { const a = i * 2.39996 * 1.3 + R() * .9; nrm(Math.cos(a), (R() - .06) * 1.3, Math.sin(a), .78 + .26 * R()); } }
  const { V, F } = cut(P), S = [box[0], box[1], box[2]], O = [], N = [], ix = [], id = new Map(), at = (x, n) => { O.push(...x.map((v, k) => v * S[k])); const m = n.map((v, k) => v / S[k]), l = Math.hypot(...m); N.push(...m.map(v => v / l)); return O.length / 3 - 1; };
  const tri = (a, b, c) => { const g = i => [O[i * 3], O[i * 3 + 1], O[i * 3 + 2]], A = g(a), B = g(b), D = g(c), u = B.map((v, k) => v - A[k]), w = D.map((v, k) => v - A[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; n[0] * (A[0] + B[0] + D[0]) + n[1] * (A[1] + B[1] + D[1]) + n[2] * (A[2] + B[2] + D[2]) > 0 ? ix.push(a, b, c) : ix.push(a, c, b); };
  const edge = new Map(), corner = V.map(() => []);
  F.forEach((f, fi) => { const inr = Math.min(...f.v.map(v => Math.hypot(...V[v].map((q, k) => q - f.c[k])))), q = Math.min(.45, worn * (.7 + .6 * R()) / inr), ids = f.v.map(v => { const x = V[v].map((p, k) => p + (f.c[k] - p) * q), o = x.map((p, k) => p - f.c[k]), l = Math.hypot(...o) || 1, e = .97 + .05 * R(); const i = at(x.map(p => p * e), f.n.slice(0, 3).map((p, k) => p + o[k] / l * soft)); corner[v].push(i); id.set(fi + "," + v, i); return i; });
    for (let k = 1; k < ids.length - 1; k++) tri(ids[0], ids[k], ids[k + 1]); f.v.forEach((v, k) => { const w = f.v[(k + 1) % f.v.length], key = Math.min(v, w) + "," + Math.max(v, w); edge.has(key) ? edge.get(key).push([fi, v, w]) : edge.set(key, [[fi, v, w]]); }); });
  for (const e of edge.values()) if (e.length === 2) { const [[f, v, w], [g]] = e, a = id.get(f + "," + v), b = id.get(f + "," + w), c = id.get(g + "," + v), d = id.get(g + "," + w); tri(a, b, c); tri(b, d, c); }
  for (const c of corner) if (c.length === 3) tri(...c);
  /* 遠的用沒有磨邊的 */
  const o2 = [], n2 = [], i2 = []; F.forEach(f => { const b = o2.length / 3; f.v.forEach(v => { o2.push(...V[v].map((q, k) => q * S[k] * .985)); const o = V[v].map((p, k) => p - f.c[k]), l = Math.hypot(...o) || 1, m = f.n.slice(0, 3).map((p, k) => (p + o[k] / l * .30) / S[k]), z = Math.hypot(...m); n2.push(...m.map(q => q / z)); }); for (let k = 1; k < f.v.length - 1; k++) i2.push(b, b + k, b + k + 1); });
  const G = (p, n, i) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); g.setIndex(i); return g; };
  return [G(O, N, ix), G(o2, n2, i2)];
}
const FORMS = [[11, { box: [1, .40, .78], cuts: 5, worn: .07 }], [23, { box: [1, .62, .80], cuts: 5, worn: .08 }], [37, { box: [.86, .84, .72], cuts: 6, worn: .09 }], [41, { box: [1, .62, .84], cuts: 8, worn: .08, soft: .13 }], [58, { box: [.94, .74, .88], cuts: 9, worn: .09, soft: .14 }], [67, { box: [.94, .52, .68], cuts: 6, worn: .07 }], [79, { box: [1, .50, .78], cuts: 7, worn: .08, soft: .13 }], [97, { box: [.92, .58, .9], cuts: 7, worn: .09 }], [113, { box: [1, .56, .72], cuts: 2 }], [131, { box: [.9, .66, .8], cuts: 3 }]], BIG = 8; /* 0 1 2 5 7 石塊、3 4 6 大石頭、8 9 小碎石 */

/* ========================================================================================= */
export async function createProps({ renderer, land, base, tier, mask, COMMON, LIGHT, FOGU, LU }) {
  const { scene, heightAt, landU, info, T } = land, low = tier === "low", mid = tier === "mid", D = low ? .30 : mid ? .62 : 1, T0 = performance.now();
  let list = { stones: [], riffles: {} }; try { const r = await fetch(base + "stones.json"); if (r.ok) list = await r.json(); } catch { }
  /* 材質先建好，讓顯示卡一邊編譯，這裡一邊排石頭和草 */
  const U = { ...LU, uRock: landU.uRock, uGreen: landU.uGreen, uSat: landU.uSat, colT: { value: T.colT }, shT: { value: T.shT }, rockT: { value: T.rockT }, slateT: { value: T.slateT }, grassT: { value: T.grassT }, relT: { value: T.relT }, uFine: T.uFine, uZoom: { value: 1 }, uPx: { value: 900 }, uMin: { value: low ? .95 : mid ? .68 : .58 } }, HEAD = COMMON + FOGU + LIGHT + SHARED;
  const mat = (vs, fs, far, o = {}) => new THREE.RawShaderMaterial({ glslVersion: GLSL3, vertexShader: HEAD + vs, fragmentShader: (fs === PLAIN_FS || fs === SHADE_FS ? "precision highp float;" : HEAD) + fs, uniforms: { ...U, uFar: { value: new THREE.Vector3(...far) } }, side: THREE.DoubleSide, ...o });
  const gm = mat(GRASS_VS, PLAIN_FS, FAR.grass), lm = mat(GRASS_VS, PLAIN_FS, FAR.ledge), zl = lm.uniforms.uZoom = { value: 1 }, fm = mat(FLOWER_VS, PLAIN_FS, FAR.flower), sm = mat(STONE_VS, STONE_FS, FAR.stone, { side: THREE.FrontSide }), dm = mat(SHADE_VS, SHADE_FS, FAR.stone, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const xm = T.uFine.value > .5 ? mat(MIRROR_VS, MIRROR_FS, FAR.stone, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }) : null;
  let warm = null; { const sc = new THREE.Scene(), g = new THREE.BufferGeometry(); for (const m of [gm, fm, sm, dm, xm]) if (m) sc.add(new THREE.Mesh(g, m)); warm = renderer.compileAsync(sc, new THREE.PerspectiveCamera()).catch(() => { }).then(() => performance.now() - T0); }
  /* 分成小段做，每段最多十幾毫秒 */
  let t0 = performance.now(), work = 0; const rest = async () => { const t = performance.now(); if (t - t0 < 12) return; work += t - t0; await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); t0 = performance.now(); };
  const MK = (() => { const c = document.createElement("canvas"), n = 1024; c.width = c.height = n; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(mask, 0, 0, n, n); return x.getImageData(0, 0, n, n).data; })(), mk = (x, z, k) => MK[((clamp((z + 128) * 4 | 0, 0, 1023) << 10) + clamp((x + 128) * 4 | 0, 0, 1023) << 2) + k] / 255;
  await rest();

  /* 分格 */
  const CS = 4, NC = 64, cells = new Map(), cell = (x, z) => { const i = clamp((x + 128) / CS | 0, 0, NC - 1), j = clamp((z + 128) / CS | 0, 0, NC - 1), k = j * NC + i; let c = cells.get(k); if (!c) cells.set(k, c = { x: i * CS - 128, z: j * CS - 128, lo: 99, hi: -99, grass: [], ledge: [], stalk: [], flower: [], stone: FORMS.map(() => []) }); return c; };
  const R = rnd(2026), OC = [], oc = (x, z, set) => { const X = (x + 128) * 12 | 0, Z = (z + 128) * 12 | 0, k = (Z / 48 | 0) * NC + (X / 48 | 0); let a = OC[k]; if (!a) { if (!set) return 0; a = OC[k] = new Uint8Array(2304); } const i = Z % 48 * 48 + X % 48; return set ? a[i] = 1 : a[i]; }; /* 哪裡已經有石頭（每單位 12 格） */
  const free = (x, z, r) => !(oc(x, z) || oc(x + r, z) || oc(x - r, z) || oc(x, z + r) || oc(x, z - r)), mark = (x, z, r) => { for (let b = -r; b <= r; b += .083) for (let a = -r; a <= r; a += .083) if (a * a + b * b <= r * r) oc(x + a, z + b, 1); };
  /* B 河低飛的那一段改寬以後，用掉的亂數個數不同了。過了那一段（第 126 點），在幾個固定的點跳回原來的第幾個，下游和其他三條河的石頭就都站在原來的地方。
     每一輪一列：第幾個亂數（第 1、2 輪再加「離那一排的尾巴多遠」）。數字是在原來的地形上量的，那一段以後怎麼改都不用重量 */
  const STEPS = [126, 126.5, 127, 127.5, 128, 128.5, 129, 129.5, 130, 131, 132, 133, 134, 136, 138, 141, 145, 150, 156, 160];
  const SAME = low ? [[1871], [6620,201.444107], [7502,193.084241], [36420,36475,36525,36583,36646,36705,36763,36818,36872,37029,37154,37283,37395,37556,37737,38039,38444,38942,39631,40145], [173079,173299,173584,173829,174099,174327,174553,174769,175007,175414,175836,176231,176544,177373,178215,179237,180653,182528,185206,186937], [333824,333825,333826,333827,333828,333829,333830,333831,333832,333847,333869,333894,333912,333912,333933,333957,334061,334240,334455,334504], [390914,390987,391051,391107,391180,391274,391345,391432,391516,391644,391803,391947,392080,392568,392945,393562,394308,396181,397055,397480]]
    : mid ? [[1871], [6658,197.315145], [7725,174.713704], [43814,43896,43978,44048,44134,44217,44304,44378,44461,44601,44730,44866,44991,45184,45426,45795,46326,46901,47847,48513], [222370,222674,223031,223328,223638,223931,224232,224558,224808,225339,225858,226322,226716,227713,228796,230215,232039,234334,237884,240283], [432540,432541,432542,432543,432544,432545,432546,432547,432548,432570,432595,432643,432660,432660,432700,432717,432843,433047,433319,433371], [540519,540696,540850,540997,541146,541296,541479,541647,541818,542133,542444,542759,543054,544115,544876,546229,547622,551040,552837,553692]]
    : [[1871], [6258,207.138773], [7173,184.430418], [51922,52016,52099,52197,52296,52394,52500,52566,52657,52837,53010,53142,53279,53513,53831,54258,54958,55746,56909,57832], [274672,275012,275467,275920,276335,276764,277071,277455,277872,278462,279044,279673,280172,281375,282663,284216,286535,289264,293446,296241], [534151,534152,534153,534154,534155,534156,534157,534158,534164,534204,534249,534287,534315,534315,534352,534352,534479,534737,535013,535068], [704605,704909,705127,705351,705624,705875,706128,706404,706667,707187,707702,708219,708766,710499,711799,713920,716424,722076,724994,726312]];
  const join = (k, s, L, next) => { const q = SAME[k]; if (!q || s.id !== "B" || s.i < 126) return next; if (L) { if (q.on) return next; q.on = true; R.at(q[0]); return L.length - q[1]; } const g = k ? s.sd < 0 && q[STEPS.indexOf(s.i)] : s.i === 137 && q[0]; if (g) R.at(g); };
  let nS = 0, nG = 0, nF = 0;
  function stone(x, z, r, o = {}) {
    const e = r * .75, h0 = heightAt(x, z), a = heightAt(x + e, z), b = heightAt(x - e, z), d = heightAt(x, z + e), g = heightAt(x, z - e), lo = Math.min(h0, a, b, d, g), hi = Math.max(h0, a, b, d, g); if (o.y === undefined && (h0 > 1.1 || hi - lo > (h0 < (LOWER(x, z) < 1 ? .08 : .26) ? Math.max(1.55 * r, .07) : r * .95 + .008))) return;   /* 太陡的地方不放；低飛那一段看得近，再嚴一點 */
    const h = mix(h0, lo, .55), f = r < .052 ? BIG + (R() * 2 | 0) : o.form ?? (R() * BIG | 0), c = cell(x, z), sx = r * (.86 + .3 * R()), sz = r * (.86 + .3 * R()), sy = o.sy ?? r * (.90 + .42 * R()), y = o.y ?? h + sy * FORMS[f][1].box[1] * (-.12 + .32 * R()) - r * .04 + (o.up || 0) * R() + (o.lift || 0), ya = R() * 6.2832, ti = (o.tilt ?? .30) * (R() - .5) * 2, ta = R() * 6.2832, cy = Math.cos(ya / 2), sn = Math.sin(ya / 2), ct = Math.cos(ti / 2), st = Math.sin(ti / 2), ax = Math.cos(ta), az = Math.sin(ta);
    c.stone[f].push([r, x, y, z, 0, ax * st * cy - az * st * sn, sn * ct, az * st * cy + ax * st * sn, ct * cy, sx, sy, sz, hs(x * 91 | 0, z * 97 | 0)]); c.lo = Math.min(c.lo, y - r); c.hi = Math.max(c.hi, y + r); nS++;
    mark(x, z, r * .8);
  }
  const LOWER = (x, z) => 1 - .24 * ss(44, 56, z) * (1 - ss(-6, 4, x)) * ss(-100, -88, x);   /* 低飛那一段的草矮一點：鏡頭貼著水面，草太高會蓋住岩壁和標題後面的水 */
  function tuft(x, z, h, size, lx, lz, k, grp) { size *= LOWER(x, z); const c = cell(x, z); c[k].push([x, h, z, size, lx, lz, grp ?? 0, R()]); c.lo = Math.min(c.lo, h - .1); c.hi = Math.max(c.hi, h + size * 1.4); nG++; }

  /* 水裡的石頭（和水面的浪花共用同一張清單），旁邊跟著幾顆小的 */
  for (const [x, z, r, id, i] of list.stones) { join(0, { id, i }); const dep = Math.max(0, -heightAt(x, z)), f = [3, 6, 4, 3, 1][R() * 5 | 0], top = r * (.34 + .30 * R()), half = clamp((dep + top) * .5, r * .42, r * .85); stone(x, z, r * 1.12, { form: f, sy: half * 1.12 / FORMS[f][1].box[1], y: top - half, tilt: .20 });
    const n = 1 + R() * 3.6 | 0; for (let i = 0; i < n; i++) { const a = R() * 6.2832, v = r * (.16 + .36 * R() * (.3 + .7 * R())), q = r * 1.14 + v * (1.05 + 2.2 * R() * R()), X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q, H = heightAt(X, Z); if (H > .4) continue; const T = v * (.25 + .5 * R()), hf = clamp((Math.max(0, -H) + T) * .5, v * .45, v * .9); stone(X, Z, v, { form: [6, 7, 3][i % 3], sy: hf * 1.1 / .58, y: Math.max(H, 0) + T - hf, tilt: .25 }); } }

  /* 沿岸一站一站走：先找水邊，再找岩腳 */
  const ST = []; for (const [id, P] of Object.entries(info.rivers)) { for (let i = 1; i < P.length - 2; i += .5) {
    const k = i | 0, f = i - k, A = P[k], B = P[k + 1], x = mix(A[0], B[0], f), z = mix(A[1], B[1], f), w = mix(A[2], B[2], f); if (Math.abs(x) > 127 || Math.abs(z) > 127) continue; const q = P[k - 1], p = P[k + 2], l = Math.hypot(p[0] - q[0], p[1] - q[1]), tx = (p[0] - q[0]) / l, tz = (p[1] - q[1]) / l;
    for (const sd of [-1, 1]) { const nx = -tz * sd, nz = tx * sd, H = o => heightAt(x + nx * o, z + nz * o); let a = w * .22, hit = false; if (H(a) > 0) continue; for (; a < w * .5 + 2.6; a += .16) if (H(a) > 0) { hit = true; break; } if (!hit) continue; let lo = a - .16; for (let m = 0; m < 4; m++) { const c = (lo + a) / 2; H(c) > 0 ? a = c : lo = c; }
      let foot = .1, hp = 0; for (let o = .2; o < 3.7; o += .2) { const g = H(a + o); if (g - hp > .20) break; foot = o; hp = g; } ST.push({ id, i, sd, x, z, nx, nz, tx, tz, e: a, foot, rif: (list.riffles[id] || [])[k] || 0, sn: sd * 40 + id.charCodeAt(0) * 17 }); } } await rest(); }

  /* 石頭：一段岸是一整條堆石、一段岸是草、草岸前面隔一段有一群大石頭；岩腳有落石 */
  const AT = (s, o, j) => [s.x + s.nx * (s.e + o) + s.tx * j, s.z + s.nz * (s.e + o) + s.tz * j], put = (s, o, j, r, opt) => { const [X, Z] = AT(s, o, j); if (Math.abs(X) < 127.5 && Math.abs(Z) < 127.5) stone(X, Z, r, opt); };
  const line = {}; for (const s of ST) (line[s.id + s.sd] ||= []).push(s);
  for (const L of Object.values(line)) for (let next = 2 + R() * 9; next < L.length; next += 11 + 17 * R()) { next = join(L[0].sd < 0 ? 1 : 2, L[next | 0], L, next); const s = L[next | 0], r = .22 + .30 * R() * (.4 + .6 * R()) + (R() < .16 ? .14 : 0), o = r * mix(-.55, .55, R()); put(s, o, 0, r, { form: [3, 6, 4][R() * 3 | 0], tilt: .30 });
    let n = 2 + R() * 3 | 0; for (let i = 0; i < n; i++) { const v = r * (.32 + .40 * R()), a = (R() < .5 ? -1 : 1) * (r * .85 + v * (.6 + .5 * R())), b = o + (R() - .55) * r * 1.3; put(s, b, a * (1 + (i >> 1) * .7), v, { form: [6, 1, 3, 0][R() * 4 | 0], tilt: .42 }); } await rest(); }
  /* 堆石：大的先放，中的塞在旁邊（有幾顆疊在上面），小碎石填縫 */
  const lay = (s, n, r0, r1, pw, o0, o1, forms) => { n = (n | 0) + (R() < n % 1 ? 1 : 0); for (let i = 0; i < n; i++) { const r = mix(r0, r1, Math.pow(R(), pw)), [X, Z] = AT(s, mix(o0, o1, R()), (R() - .5) * .62); if (Math.abs(X) > 127.4 || Math.abs(Z) > 127.4) continue; const ok = free(X, Z, r * .72); if (!ok && (r < .07 || R() > .20)) continue; stone(X, Z, r, { tilt: ok ? .34 : .55, up: ok ? .25 * r : 0, lift: ok ? 0 : .62 * r, form: forms && forms[R() * forms.length | 0] }); } }, BLK = [0, 1, 5, 7, 2, 1, 0, 6];
  for (const s of ST) { join(3, s); const a = vn(s.i * .11, s.sn) * .60 + vn(s.i * .43, s.sn + 5) * .40, u = s.rub = clamp(ss(.44, .60, a) + (s.foot < .7 ? .55 : 0) + s.rif * .35), w = (.50 + .62 * vn(s.i * .27, s.sn + 3)) * mix(.6, 1, ss(.3, 1.2, s.foot)), k = mix(.35, 1, D);
    lay(s, 7 * u * k, .095, .205, 2.0, -.15, w * .8, BLK); }
  await rest();
  for (const s of ST) { join(4, s); const u = s.rub, w = (.50 + .62 * vn(s.i * .27, s.sn + 3)) * mix(.6, 1, ss(.3, 1.2, s.foot)), k = mix(.35, 1, D), loose = ss(.42, .70, vn(s.i * .75 + 60, s.sn + 2));
    lay(s, 12 * u * k + loose, .052, .100, 1.3, -.18, w, BLK); lay(s, (13 * u + 4 * loose + 1) * k, .020, .050, 1, -.18, w + .15);
    const tal = ss(.46, .78, vn(s.i * .19 + 31, s.sn) * .6 + vn(s.i * .7, s.sn + 9) * .4); lay(s, tal * 2.1 * mix(.5, 1, D), .05, .34, 3, s.foot - .70, s.foot + .06, [1, 7, 3, 6, 5]);
    await rest(); }

  /* 岩壁直接落進水裡的地方：腳下淺水裡是塌下來的石頭，一堆一堆，大的靠牆、小的往外散 */
  for (const s of ST) { join(5, s); if (s.foot > .55) continue; const g = ss(.40, .60, vn(s.i * .12 + 11, s.sn + 7) * .64 + vn(s.i * .46 + 3, s.sn) * .36) + s.rif * .3; let n = 4.6 * g * mix(.45, 1, D); n = (n | 0) + (R() < n % 1 ? 1 : 0);
    for (let i = 0; i < n; i++) { const r = mix(.055, .13 + .22 * g, Math.pow(R(), 2.1)), [X, Z] = AT(s, -r * .30 - .62 * Math.pow(R(), 1.6) * (1.25 - r * 2), (R() - .5) * .62); if (Math.abs(X) > 127.4 || Math.abs(Z) > 127.4 || !free(X, Z, r * .62)) continue; const bed = heightAt(X, Z); if (bed > .12) continue;
      const f = [3, 6, 4, 1, 7, 2][R() * 6 | 0], half = clamp((r * (.22 + .60 * R()) - bed) * .5 + .02, r * .45, r * .92), top = Math.min(r * .85, Math.min(bed, 0) + 2 * half - .03); if (top < .015) continue; stone(X, Z, r, { form: f, sy: half / FORMS[f][1].box[1], y: top - half, tilt: .26 }); } await rest(); }

  /* 草：離水越近越密，一叢一叢；石頭佔住的地方不長 */
  for (const s of ST) { join(6, s); const W = s.foot + .42; let n = 17 * D * W; n = (n | 0) + (R() < n % 1 ? 1 : 0);
    for (let i = 0; i < n; i++) { const o = .05 + W * R(), j = (R() - .5) * .56, x = s.x + s.nx * (s.e + o) + s.tx * j, z = s.z + s.nz * (s.e + o) + s.tz * j; if (Math.abs(x) > 127.4 || Math.abs(z) > 127.4) continue; const h = heightAt(x, z); if (h < .05 || h > 2.6) continue;
      const nr = 1 - ss(.3, 2.8, o), pt = vn(x * .62 + 7, z * .62) * .6 + vn(x * 1.9, z * 1.9 + 3) * .4; const pv = Math.max(LOWER(x, z) < 1 && h > .15 ? .40 : 0, pt + nr * .20 - (h < .1 ? .10 : 0) - s.rub * .30 * (1 - ss(.10, .55, o))); if (R() > ss(.24, .42, pv)) continue; const gx = (heightAt(x + .15, z) - heightAt(x - .15, z)) / .3, gz = (heightAt(x, z + .15) - heightAt(x, z - .15)) / .3, sl = Math.hypot(gx, gz); if (sl > 1.25 || (mk(x, z, 0) > .62 && R() > .16) || oc(x, z)) continue;
      const tall = ss(.35, .85, vn(x * .5 + 3, z * .5 + 9)), over = o < .34 && R() < .55 ? .55 + .55 * R() : 0, size = (.17 + .23 * tall + .11 * R()) * (.82 + .30 * nr) * (s.foot < .6 ? .78 : 1) * mix(.34, 1, ss(.28, .60, pv)) * mix(.74, 1.20, vn(x * 2.1 + 30, z * 2.1)) * (over ? 1.12 : 1) * (low ? 1.22 : mid ? 1.08 : 1), k = .26 + .32 * nr + over * 1.5; tuft(x, z, h, size, -s.nx * k * .55 - gx * .35, -s.nz * k * .55 - gz * .35, "grass");
      if (R() < .02 + .20 * ss(.5, .8, vn(x * .45 + 80, z * .45))) cell(x, z).stalk.push([x, h, z, size * 1.28, -s.nx * k * .25, -s.nz * k * .25, 0, R()]);
      if (R() < .005 + .060 * ss(.60, .80, vn(x * .33 + 50, z * .33))) { cell(x, z).flower.push([x, h, z, size * 1.12, 0, 0, 0, R()]); nF++; } }
    /* 岩台上的短草：一墊一墊，不是一根一根 */
    n = 7 * D * ss(.50, .62, vn(s.i * .16 + 90, s.sn)); n = (n | 0) + (R() < n % 1 ? 1 : 0); for (let i = 0; i < n; i++) { const [X, Z] = AT(s, s.foot + .4 + 4.5 * R(), (R() - .5) * .6); if (Math.abs(X) > 126 || Math.abs(Z) > 126 || mk(X, Z, 1) < .55) continue; const H = heightAt(X, Z); if (H < .6 || H > 3.4) continue; const gx = (heightAt(X + .3, Z) - heightAt(X - .3, Z)) / .6, gz = (heightAt(X, Z + .3) - heightAt(X, Z - .3)) / .6; if (Math.hypot(gx, gz) > .8) continue;
      const m = 6 + 7 * R() | 0, grp = R(); for (let q = 0; q < m; q++) { const a = R() * 6.2832, f = .46 * Math.sqrt(R()), x = X + Math.cos(a) * f, z = Z + Math.sin(a) * f, h = heightAt(x, z); if (Math.abs(h - H) > .34 || oc(x, z)) continue; tuft(x, z, h, (.075 + .085 * R()) * (1.25 - f), -gx * .5, -gz * .5, "ledge", grp + R() * .02); } }
    await rest(); }

  /* 收成緊密的陣列；草隨機排、石頭大的先，畫的時候只取前面一段 */
  const pack = (a, at, bySize) => { const n = a.length; if (!n) return null; if (bySize === true) a.sort((p, q) => q[0] - p[0]); else if (bySize === 1) a.sort((p, q) => p[6] - q[6]); else for (let i = n - 1; i > 0; i--) { const j = R() * (i + 1) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } const w = bySize === true ? 12 : a[0].length, o = new Float32Array(n * w); a.forEach((v, i) => { if (bySize === true) { const [r, x, y, z, , q0, q1, q2, q3, sx, sy, sz, sd] = v; o.set([x, y, z, clamp(1.02 - r * 4.6 - .04 * sd, .0, .98), q0, q1, q2, q3, sx, sy, sz, sd], i * w); } else { v[at] = (i + .5) / n; o.set(v, i * w); } }); if (bySize === true) { /* 依消失的先後排好 */ const id = [...Array(n).keys()].sort((p, q) => o[p * w + 3] - o[q * w + 3]), c = o.slice(); id.forEach((s, i) => o.set(c.subarray(s * w, s * w + w), i * w)); } return { a: o, n, w }; };
  const CL = []; for (const c of cells.values()) { c.grass = pack(c.grass, 6); c.ledge = pack(c.ledge, 6, 1); c.stalk = pack(c.stalk, 6); c.flower = pack(c.flower, 6); c.stone = c.stone.map(s => pack(s, 3, true)); c.box = new THREE.Box3(new THREE.Vector3(c.x - .4, c.lo, c.z - .4), new THREE.Vector3(c.x + CS + .4, c.hi, c.z + CS + .4)); CL.push(c); await rest(); }

  /* 畫的批次 */
  const batches = [];
  function batch(name, geo, m, w, attrs, max, order = 0) { const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(max * w), w, 1); buf.setUsage(THREE.DynamicDrawUsage); attrs.forEach(([k, n, o]) => geo.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, n, o))); geo.instanceCount = 0; const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = order; mesh.name = name; scene.add(mesh); const b = { name, mesh, geo, buf, w, max, n: 0, tri: geo.index.count / 3, add(l, k) { k = Math.min(k, max - this.n); if (k > 0) { buf.array.set(l.a.subarray(0, k * w), this.n * w); this.n += k; } }, flush() { geo.instanceCount = this.n; mesh.visible = this.n > 0; if (this.n) { buf.clearUpdateRanges(); buf.addUpdateRange(0, this.n * w); buf.needsUpdate = true; } } }; batches.push(b); return b; }
  const GA = [["iA", 4, 0], ["iB", 4, 4]], SA = [["iA", 4, 0], ["iB", 4, 4], ["iC", 4, 8]], K = low ? .4 : mid ? .7 : 1, G3 = (low ? [[17, 8, [0, .5, 1], 1.7], [17, 5, [0, 1], 2.2], [17, 3, [0, 1], 3]] : mid ? [[17, 13, [0, .60, 1], 1.15], [17, 8, [0, .60, 1], 1.6], [17, 5, [0, 1], 2.5]] : [[17, 17, [0, .42, .82, 1]], [17, 13, [0, .60, 1], 1.15], [17, 8, [0, 1], 2]]).map(a => () => tuftGeo(...a));
  const grass = G3.map((g, i) => batch("grass" + i, g(), gm, 8, GA, [2600, 5200, 7000][i] * K | 0)), ledge = [G3[1], G3[2]].map((g, i) => batch("ledge" + i, g(), lm, 8, GA, 4200 * K | 0)), stalk = batch("stalk", tuftGeo(4, 4, [0, .5, .78, .85, .92, 1], 1, 1), gm, 8, GA, 900 * K | 0), flower = batch("flower", flowerGeo(), fm, 8, GA, 700 * K | 0);
  const stones = FORMS.map(f => stoneGeo(...f)).map((g, i) => g.map((q, l) => batch(`stone${i}-${l}`, q, sm, 12, SA, (l ? 900 : i < BIG ? 260 : 1) * K + 1 | 0)));
  const pad = new THREE.InstancedBufferGeometry(); { const p = [], ix = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) p.push(i / 1.5 - 1, j / 1.5 - 1, 0); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const a = j * 4 + i; ix.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); } pad.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); pad.setIndex(ix); }
  const shade = batch("shade", pad, dm, 12, [["iA", 4, 0], ["iC", 4, 8]], 700 * K | 0, 1.5); let twin = null; if (xm) { twin = new THREE.Mesh(pad, xm); twin.frustumCulled = false; twin.renderOrder = 2.05; twin.name = "mirror"; scene.add(twin); }   /* 倒影和腳下的影子用同一份名單 */
  await rest();

  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), stats = { cells: CL.length, stones: nS, tufts: nG, flowers: nF, build: 0, wall: 0, drawn: {}, triangles: 0, cpu: 0 }, cntOf = (l, q, f) => l ? Math.min(l.n, Math.ceil(l.n * keep(q, f) * (1 + EDGE))) : 0;
  /* 一格裡有一部分用細的、一部分用粗的，慢慢換過去 */
  const split = (l, n, e, a, b) => { const k = Math.round(n * e); if (k) a.add(l, k); if (n > k) b.add(k ? { a: l.a.subarray(k * 8) } : l, n - k); };
  /* 太多的時候，把「多遠」整個拉近一點，慢慢地、不會跳；鏡頭沒動就不重排 */
  const CAP = low ? 34e3 : mid ? 88e3 : 176e3, FQ = low ? .66 : mid ? .84 : 1, was = new Float32Array(33); let load = 1;
  function update(cam, v, H = 900) {
    const t = performance.now(), h = (H || 900) / (2 * Math.tan(cam.fov * Math.PI / 360)), px = h * renderer.getPixelRatio(), z = 922.6 / h * load / FQ, E = cam.matrixWorld.elements, F = cam.projectionMatrix.elements; let same = was[32] === Math.fround(z * px); for (let i = 0; i < 16; i++) { if (was[i] !== E[i] || was[i + 16] !== F[i]) same = false; was[i] = E[i]; was[i + 16] = F[i]; } if (same) { stats.cpu = 0; return stats; }
    was[32] = z * px; for (let i = 0; i < 32; i++) was[i] = i < 16 ? E[i] : F[i - 16]; U.uPx.value = px; U.uZoom.value = z; const zL = zl.value = z * (1 + Math.max(0, cam.position.y - 4) * .35); /* 岩台的短草只給低飛看 */ for (const b of batches) b.n = 0;
    const far = FAR.stone[2] / z; if (cam.position.y < far + 6) { pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm);
      const X = cam.position.x, Y = cam.position.y, Z = cam.position.z, f2 = far * far; for (const c of CL) { const lo = c.box.min, hi = c.box.max, dx = Math.max(lo.x - X, 0, X - hi.x), dz = Math.max(lo.z - Z, 0, Z - hi.z); if (dx * dx + dz * dz > f2) continue; const dy = Math.max(lo.y - Y, 0, Y - hi.y), d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > far || !fr.intersectsBox(c.box)) continue; const q = d * z;
        if (c.grass) { const n = cntOf(c.grass, q, FAR.grass); q < 10 ? split(c.grass, n, 1 - ss(2.6, 6.4, q), grass[0], grass[1]) : split(c.grass, n, 1 - ss(13, 22, q), grass[1], grass[2]); } if (c.ledge) ledge[q < 12 ? 0 : 1].add(c.ledge, cntOf(c.ledge, d * zL, FAR.ledge)); if (c.stalk && q < 30) stalk.add(c.stalk, cntOf(c.stalk, q, FAR.grass)); if (c.flower) flower.add(c.flower, cntOf(c.flower, q, FAR.flower));
        const cut = keep(q, FAR.stone) * 1.16, fine = low || q > 12 ? -1 : 1 - Math.max(.05, q * (mid ? .022 : .0155)) * 4.6; c.stone.forEach((l, i) => { if (!l) return; let k = 0, b = 0; while (k < l.n && l.a[k * 12 + 3] < cut) k++; if (i < BIG) while (b < k && l.a[b * 12 + 3] < fine) b++; if (b) stones[i][0].add(l, b); if (k > b) stones[i][1].add(b ? { a: l.a.subarray(b * 12) } : l, k - b); if (q < 22) { let m = 0; while (m < k && l.a[m * 12 + 3] < .56) m++; shade.add(l, m); } }); } }
    let tr = 0; for (const b of batches) { b.flush(); tr += b.n * b.tri; } if (twin) twin.visible = shade.n > 0 && T.uFine.value > .5; const r = tr / CAP; load = r > 1 ? Math.min(2.4, load * Math.min(1.03, 1 + (r - 1) * .3)) : r < .88 ? Math.max(1, load * .997) : load; stats.triangles = tr; stats.load = load; stats.cpu = performance.now() - t; return stats;
  }
  work += performance.now() - t0; stats.build = Math.round(work); stats.laid = Math.round(performance.now() - T0); stats.compile = Math.round(await Promise.race([warm, new Promise(r => setTimeout(r, 2500, -1))])); stats.wall = Math.round(performance.now() - T0);
  return { update, stats, batches, cells: CL, uniforms: U, reset() { load = 1; was[32] = 0; }, get drawn() { return Object.fromEntries(batches.filter(b => b.n).map(b => [b.name, b.n])); } };
}
