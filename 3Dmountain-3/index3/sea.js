/* index3：從上往下看的海，和球落水以後張開的圓（2026-12-29）
   一支離正下方 24 度的鏡頭沿著路往右飛。水是一個平面；島是烘好的圖貼在粗的高低網格上，崖頂和崖腳快慢不同；淺灘、浪花只畫在島的周圍。
   路底下的光和點線都躺在水裡：同一組浪去推它們，所以照片、點線、海三者不會滑開。
   開口：先畫海，再把海岸那張圖蓋在圓的外面。圓就是落水的第一圈浪：有厚度、有浪花、折射外面的海岸。
   對外：createSea3 → size、update、draw、place、warm、dispose。長度單位＝一個螢幕高（plan）；海裡一個螢幕高＝ U.uH 單位。 */
import * as THREE from "three";
import { CAM } from "./plan.js?v=mid-1";
import { lipAt } from "./route.js";
const HERE = import.meta.url, FILE = n => new URL("./sea/" + n + (/^(isles|shore)/.test(n) ? "?v=1229h" : ""), HERE).href, RAD = Math.PI / 180, G3 = THREE.GLSL3;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* 可以調的值：window.SEA3.dial */
export const DIAL = { tilt: CAM.tilt, fov: CAM.fov, unit: 48, off: [.0345, .0700, .1150], sculpt: 1.12, silk: .25, glit: .36, exp: .80, vig: .48, blue: .40, pool: .52, poolR: .34, dir: .13, shelf: .74, foam: 1.02, shade: .62, speed: 1, run: .62, dots: .6, birds: 1, lip: 1, lace: 1, glow: 1 };

/* 島：s＝第幾站（0 標題，1–4 四站，可以是小數）、y 螢幕高、edge 對齊島的上緣 t 或下緣 b、k 大小 */
const WIDE = [
  { n: "h", s: -.06, y: .10, edge: "b", k: .66 }, { n: "c", s: 1.23, y: .19, edge: "b", k: 1 }, { n: "f", s: 1.94, y: .82, edge: "t", k: .98 },
  { n: "a", s: 3.25, y: .14, edge: "b", k: .68 }, { n: "g", s: 4.0, y: .80, edge: "t", k: 1.12 }, { n: "b", s: 5.30, y: .17, edge: "b", k: 1 },
];
const NARROW = [
  { n: "c", s: .9, y: .15, edge: "b", k: .84 }, { n: "g", s: 1.1, y: .93, edge: "t", k: .9 }, { n: "b", s: 2.4, y: .14, edge: "b", k: .74 }, { n: "f", s: 3.0, y: .93, edge: "t", k: .78 }, { n: "h", s: 4.0, y: .13, edge: "b", k: .74 },
];

const HEAD = /* glsl */`precision highp float; precision highp sampler2D;
uniform vec4 uCam;   // 鏡頭 x、高、z、1/寬高比
uniform vec4 uAx;    // 傾角 sin、cos、焦距、上下緣柔焦
uniform vec4 uPool;  // 一片陽光：中心、半徑、多少
uniform vec4 uLit;   // 四周壓暗、往太陽的明暗、整體
uniform float uT, uL;`;
const VIEW = /* glsl */`
vec4 view(vec3 p){ vec3 d=p-uCam.xyz; float ze=-d.y*uAx.y-d.z*uAx.x; return vec4(d.x*uAx.z*uCam.w,(d.y*uAx.x-d.z*uAx.y)*uAx.z,0.,ze); }
vec2 lightAt(vec2 c){ vec2 u=c*.5; float v=1.-uLit.x*smoothstep(.34,.92,length(u*vec2(1.05,.98))); vec2 q=(c*.5+.5-uPool.xy)*vec2(1./max(uCam.w,.62),1.); float p=exp(-dot(q,q)/(uPool.z*uPool.z));
  return vec2(v*(1.+uLit.y*dot(u,vec2(-.80,.62))*2.)*mix(1.,.80+.62*p,uPool.w)*uLit.z,uAx.w*smoothstep(.80,1.06,abs(c.y))); }`;
const TONE = /* glsl */`
vec3 grade(vec3 c,float bl){ c=clamp((c*(2.43*c+.03))/(c*(2.32*c+.62)+.14),0.,1.); float l=dot(c,vec3(.3,.59,.11)); c=mix(c,c*vec3(.93,.99,1.07)+vec3(0.,.004,.012)*(1.-l),bl); return pow(c,vec3(1./2.2)); }`;
/* 三種大小的浪：長湧、浪、碎波；最細的一層是迎風面上的皺紋，浪頭多、浪谷少 */
const WAVES = /* glsl */`uniform sampler2D seaT;
const mat2 WA=mat2(.966,-.259,.259,.966), WB=mat2(.940,.342,-.342,.940), WC=mat2(.978,.208,-.208,.978);
vec3 waves(vec2 w,float bi){ vec3 b=texture(seaT,WA*w/223.+vec2(-.0012,.0052)*uT+.31,bi).rgb, c=texture(seaT,WB*w/101.+vec2(.0011,.0083)*uT+.57,bi).rgb, a=texture(seaT,w/47.+vec2(.0016,.0150)*uT,bi-.4).rgb; float z=b.b*.6+c.b*.4; vec2 f=texture(seaT,WC*w/14.5+vec2(-.006,.034)*uT+b.rg*.03+.17,bi+.1).rg-.5;
  return vec3((a.rg-.5)*.34+((b.rg-.5)*WA)*.38+((c.rg-.5)*WB)*.44+(f*WC)*mix(.10,.36,smoothstep(.30,.72,z)),z); }`;
/* 圓：螢幕 → 以落水點為中心的水面座標（單位＝那裡的一個螢幕高）；s＝多少已經變成螢幕的圓 */
const RING = /* glsl */`uniform mat3 uHm; uniform vec4 uRing; /* 半徑、浪寬、透視 0-1、開多少 */ uniform vec4 uMid; /* 中心 x y（高＝1，y 往下）、寬高比、- */
vec2 onWater(vec2 s){ vec2 a=(s-vec2(.5))*vec2(uMid.z,1.)-uMid.xy; if(uRing.z>=1.) return a; vec3 h=uHm*vec3(a,1.); vec2 b=h.z>1e-3?h.xy/h.z:vec2(99.,99.); return mix(b,a,uRing.z); }`;

/* 長湧和一塊一塊走過去的陽光：在格點上算（41×25 點），畫素只多一個加法 */
const WATER_VS = /* glsl */`in vec2 position; out vec2 vG; out vec3 vD; out vec4 vK; out vec2 vS; uniform vec4 uBox[4]; uniform vec4 uBoxA;${VIEW}
float box(vec2 p,vec4 b){ vec2 d=max(max(b.xy-p,p-b.zw),0.); return 1.-smoothstep(0.,.13,length(d*vec2(1./uCam.w,1.))); }
void main(){ gl_Position=vec4(position,0.,1.); vec2 e=vec2(position.x/(uAx.z*uCam.w),position.y/uAx.z); vD=vec3(e.x,-uAx.y+e.y*uAx.x,-uAx.x-e.y*uAx.y); vec2 L=lightAt(position), s=vec2(position.x*.5+.5,.5-position.y*.5); vS=s;
  float c=0.; for(int i=0;i<4;i++) c=max(c,box(s,uBox[i])*uBoxA[i]); L.x*=1.-.15*c;
  vec2 w=uCam.xz-vD.xz*(uCam.y/vD.y); float a=.5+.5*sin(dot(w,vec2(.047,.029))-uT*.13), b=.5+.5*sin(dot(w,vec2(-.036,.051))+uT*.10+2.); vG=(vec2(-.30,-.954)*cos(dot(w,vec2(-.30,-.954))*.299-uT*.66)*(.014+.034*a)+vec2(.06,-.998)*cos(dot(w,vec2(.06,-.998))*.455-uT*.82+1.)*(.008+.026*b)+vec2(-.52,-.854)*cos(dot(w,vec2(-.52,-.854))*.196-uT*.53+2.4)*.026)*(1.-.45*c);
  L.x*=1.+.10*sin(dot(w,vec2(.066,.040))-uT*.12+1.5*sin(dot(w,vec2(-.031,.058))+uT*.07))*(1.-.5*c); vK=vec4(L,c,(1.-smoothstep(.06,.27,s.x+.05*sin(s.y*9.+1.)))*smoothstep(-.1,.18,s.y)*(1.-.5*smoothstep(.75,1.05,s.y))); }`;
const WATER_FS = /* glsl */`in vec2 vG; in vec3 vD; in vec4 vK; in vec2 vS; out vec4 C; uniform vec3 uOff; uniform vec4 uSea, uPulse, uRim;${TONE}${WAVES}${RING}
void main(){ float t=uCam.y/-vD.y, crest=0.; vec2 w=uCam.xz+vD.xz*t; vec3 V=waves(w,vK.y); vec2 g=V.xy+vG; float z=V.z, calm=vK.z, up=0.;
  if(uRing.w<1.){ vec2 q=onWater(vS); float r=length(q), d=(r-uRing.x)/uRing.y; /* 圓裡面跟著走的幾圈浪 */
    if(d>-9. && d<.9){ float e=exp(d*.42)*(1.-smoothstep(-.3,.9,d)), p=d*2.6; g+=q/max(r,1e-3)*cos(p)*e*.17; crest=pow(max(sin(p)*e,0.),3.)*.6; } up=uRim.z*(1.+.30*exp(min(d,0.)*.35)); } /* 打開的時候，光從圓裡透上來 */
  if(uPulse.w>0.){ vec2 v=w-uPulse.xy; float r=length(v), d=(r-uPulse.z)/1.5; if(d<1.&&d>-7.){ float e=(1.-smoothstep(-.3,.9,d))*exp(d*.4)*uPulse.w, p=d*3.; g+=v/max(r,.1)*cos(p)*e*.34; crest+=pow(max(sin(p)*e,0.),3.)*.7; } } /* 照片到了：一圈很靜的浪 */
  float sc=clamp(1.+uSea.x*(2.3*dot(g,vec2(.616,.555))+.5*g.y),.35,2.3), silk=(smoothstep(.34,.76,z)-.35)*uSea.y;
  vec3 col=uOff*1.27*mix(1.,sc,.75); col*=max(1.+2.6*min(silk,0.),.45); col+=vec3(.065,.143,.211)*max(silk,0.)*(1.-.45*calm)*1.25+vec3(.0040,.0074,.0112)+vec3(.05,.09,.12)*crest;
  float gl=vK.w*uSea.z*(1.-.9*calm); if(gl>.004){ vec3 H=normalize(normalize(-vD)+vec3(-.616,.559,-.555)); float c2=max(dot(normalize(vec3(-g.x*.9,1.,-g.y*.9)),H),0.); c2*=c2; col+=vec3(.80,1.,1.16)*gl*.17*exp((c2-1.)/max(.0001,c2*.075)); }
  col=grade(col*vK.x,uSea.w); col=col*(1.+.12*up)+vec3(.004,.026,.034)*up; C=vec4(col+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.,1.); }`;

const SHORE_VS = /* glsl */`in vec4 position; in vec2 aE; out vec2 vU,vW,vL,vE;${VIEW} void main(){ vW=position.xy; vU=position.zw; vE=aE; vec4 c=view(vec3(vW.x,0.,vW.y)); gl_Position=c; vL=lightAt(c.xy/c.w); vL.x=pow(max(vL.x,0.),.4545); }`;
/* 島的周圍：影子、淺灘、浪。岸邊圖 R＝離岸多遠（順著水底深淺伸縮）、G＝光、B＝浪晚多少到；vE＝浪的行程、這一段岸迎不迎浪。
   浪從外海一道一道進來，在淺的地方慢下來、順著島彎過去（烘好的，不花力氣）→ 前面陡、背面緩 → 迎浪的地方翻白 → 白沫留在後面，散成一張網、退掉 → 撞上岩石再推出來一次。
   讀圖最多四次 */
const SHORE_FS = /* glsl */`in vec2 vU,vW,vL,vE; out vec4 C; uniform sampler2D shoreT,foamT,seaT; uniform vec4 uSh;
float rnd(float i){ return fract(sin(i*12.9898+4.1)*43758.5453); }
void main(){ vec3 m=texture(shoreT,vU).rgb; float e=12.-m.r*16.; if(e>5.8&&m.g>.97) discard;
  float t=uT, a=(1.-m.g)*uSh.z*smoothstep(11.5,8.,e)*smoothstep(-1.,-.1,e); vec4 o=vec4(vec3(.010,.028,.050)*a,a);
  if(e<5.8){ float in0=smoothstep(-3.4,-2.2,e), d=max(e,0.), lit=mix(.52,1.,m.g), en=vE.y, n=textureLod(seaT,vW/21.+vec2(.13,.62)+t*vec2(.0011,.0021),max(5.1+uL,0.)).b-.5;
    /* 淺灘：越淺越綠，水的紋路還看得到 */
    float dd=d*(1.-.6*n), far=smoothstep(5.8,3.0,d), s1=exp(-dd/2.5)*far, s2=exp(-dd/.9), al=(.30*s1+.30*s2)*uSh.x; o=vec4((vec3(.016,.150,.215)*s1+vec3(.050,.190,.225)*s2)*lit*uSh.x,al)+o*(1.-al);
    /* 現在是第幾道浪：q 0＝剛過去、1＝下一道到了 */
    if(in0>0.){ float P=t/6.6-(vE.x+m.b*14.)/4.3+n*.30, id=floor(P), q=P-id, front=step(.5,q), x=q-front, A0=mix(.45,1.,rnd(id)), S0=smoothstep(5.8,2.2,d)*(.25+.75*en)*in0, S=S0*mix(A0,mix(.45,1.,rnd(id+1.)),front);
    float up=exp(-x*x/(x>0.?.020:.0056)), dn=exp(-(x+.135)*(x+.135)/.0095)*.42; o=vec4(vec3(.012,.05,.085)*dn*S*.5,dn*S*.5)+o*(1.-dn*S*.5); o+=vec4(vec3(.105,.170,.175)*up*S*lit*.75,.0);
    /* 浪花：貼著岩石一圈柔的白沫（index-v3 的寬窄和質地），跟著每一道浪推出來、退回去；外面只留一點點翻白 */
    if(d<4.8){ vec4 F=textureLod(foamT,vW.yx/vec2(15.,8.)+vec2(-t*.0040+n*.10,t*.0016),max(5.0+uL,0.)+vL.y), G=textureLod(foamT,vW.yx/vec2(19.,9.5)+vec2(t*.0035,0.),max(4.75+uL,0.)+vL.y);
      float wide=smoothstep(-.20,.30,n), face=smoothstep(.10,.78,en+n*.55), run=exp(-q*1.25)*(1.-exp(-q*9.))*(1.-smoothstep(.7,1.,q)), w=.38+face*(.85+2.2*wide)*(.70+.80*run*(.6+.4*A0)), b=smoothstep(1.,0.,d/w)*(.22+.78*face)*in0;
      float h=exp(-x*x/(x>0.?.016:.0011))*smoothstep(.10,.62,S*1.2+1.4*n-.10)*smoothstep(4.2,1.6,d)*.62; b=max(b,h);
      float milk=b*(.26+.32*G.r); o=vec4(vec3(.34,.60,.72)*lit*milk,milk)+o*(1.-milk);
      float th=b*(.78+.50*wide)+(F.g*1.05+F.b*.24+G.r*.36)-1.12, fo=min(smoothstep(.02,1.10,th)*smoothstep(0.,.25,b)*(.58+.56*G.r)*uSh.y,1.); o=vec4(mix(vec3(.60,.77,.86),vec3(.92,.965,.99),smoothstep(.22,.92,th))*mix(vec3(.60,.70,.80),vec3(1.),m.g)*fo,fo)+o*(1.-fo); } } }
  o.rgb*=vL.x; C=o*uSh.w; }`;
const ISLE_VS = /* glsl */`in vec3 position; in vec2 uv; in vec3 aE; out vec2 vU,vL; out vec3 vE;${VIEW} void main(){ vU=uv; vE=aE; vec4 c=view(position); gl_Position=c; vL=lightAt(c.xy/c.w); vL.x=pow(max(vL.x,0.),.4545); vL.x=mix(1.,vL.x,.62)*1.06; }`;
/* 圖的透明度＝離水面多高：浪到的時候水漫上岩石、白沫貼著石頭往下流，退掉以後露出濕的那一圈。跟 SHORE_FS 同一道浪 */
const ISLE_FS = /* glsl */`in vec2 vU,vL; in vec3 vE; out vec4 C; uniform sampler2D isleT; uniform vec4 uSh;
void main(){ vec4 t=texture(isleT,vU,vL.y*.45-.35); if(t.a<.01) discard; /* 顏色都算在圖裡（docs…/bake-島嶼-第三版/tint.py） */ float q=fract(uT/6.6-vE.x/4.3), low=smoothstep(2.8,1.,vE.z), up=(1.-exp(-q*11.))*exp(-q*2.5)*(1.-smoothstep(.9,1.,q))*(.25+vE.y)*low, w=.24+.40*up, a=smoothstep(w-.13,w+.15,t.a)*uSh.w;
  float f=smoothstep(w+.55,w+.05,t.a)*exp(-q*2.2)*smoothstep(0.,.06,q)*(1.-smoothstep(.8,1.,q))*(.15+.85*vE.y)*low*.55; t.rgb=mix(t.rgb,vec3(.80,.89,.92)*(.55+.45*t.g/(t.g+.25)*1.5),f); C=vec4(t.rgb*vL.x*a,a); }`;

/* 路底下的光和點線：一條貼著水面的帶子 */
const RUN_VS = /* glsl */`in vec4 position; out vec4 vR; out vec2 vW; out float vF; uniform vec4 uRun;${VIEW} void main(){ vR=vec4(position.zw,uRun.x-position.z,0.); vW=position.xy; vec4 c=view(vec3(vW.x,0.,vW.y)); gl_Position=c; float s=c.x/c.w*.5+.5; vF=smoothstep(-.06,.03,s)*smoothstep(1.06,.94,s); }`;
const RUN_FS = /* glsl */`in vec4 vR; in vec2 vW; in float vF; out vec4 C; uniform sampler2D foamT; uniform vec4 uRun, uDot; /* 點距、點半徑（螢幕高）、點線、每高幾點 */${WAVES}
void main(){ float y=vR.y, l=vR.x, q=vR.z-.05*y*y, on=smoothstep(-.01,.46,q); vec3 V=waves(vW,0.); vec4 o=vec4(0.);
  if(on>0.&&uRun.w>0.){ vec4 a=texture(foamT,vec2(l*1.10-uT*.030,y*.30+.21)), b=texture(foamT,vec2(l*2.3-uT*.062,y*.42+.63)); float w=y+(b.b-.5)*.50+V.x*.9, lit=clamp(1.+2.6*dot(V.xy,vec2(.616,.555)),.3,2.);
    float k=(smoothstep(.34,.86,a.r)*.75+smoothstep(.45,.9,b.r)*.45)*exp(-w*w*3.4)*1.05+exp(-w*w*16.)*(.10+.34*b.r); k*=(.52*exp(-max(q-.2,0.)/.62)+.62)*on*vF*uRun.w*lit; o=vec4(vec3(.40,.66,.84)*k,clamp(k*.30,0.,.6)); }
  float lt=smoothstep(-.004,.03,vR.z); vec2 p=vec2((fract(l/uDot.x)-.5)*uDot.x,y*uRun.y); float pt=clamp(.5-(length(p)-uDot.y*(1.+.25*lt))*uDot.w,0.,1.)*uDot.z*vF*mix(.42,1.,lt); vec3 dc=mix(vec3(.80,.89,.95),vec3(.74,.90,.98),lt); o=vec4(dc*pt,pt)+o*(1.-pt); if(o.a+o.r<.002) discard; C=o; }`;

/* 海鷗：跟 index-v3.html 一模一樣（2026-12-29）。畫法、大小、隊形、速度、拍翅、影子都是那一頁的數值，不要另外調。
   aA：x、y（以螢幕中心為 0，單位＝螢幕高，y 往上）、翼展、濃度；aB：頭的方向 cos sin、翅膀張多開、是不是影子；aC：亮度 */
const GULL_VS = /* glsl */`in vec2 position; in vec4 aA,aB; in float aC; out vec2 vL; flat out vec4 vB;
void main(){ vec2 c=position*1.15; vL=c; vec2 f=aB.xy, r=vec2(aB.y,-aB.x), p=aA.xy+(c.x*r+c.y*f)*aA.z; gl_Position=vec4(p.x*2.*uCam.w,p.y*2.,0.,1.); vB=vec4(aB.z,aB.w,aC,aA.w); }`;
const GULL_FS = /* glsl */`in vec2 vL; flat in vec4 vB; out vec4 C; uniform float uBird;
float seg(vec2 p,vec2 a,vec2 b,float ra,float rb,out float t){ vec2 pa=p-a, ba=b-a; t=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*t)-mix(ra,rb,t); }
void main(){ vec2 p=vL, q=vec2(abs(p.x),p.y); float s=vB.x,t1,t2,tb,tt; vec2 S=vec2(.02,.03), W=vec2(.2*mix(.72,1.,s),.1+.03*(1.-s)), T=vec2(.5*s,-.1-.06*(1.-s));
  float arm=seg(q,S,W,.07,.05,t1), hand=seg(q,W,T,.05,.007,t2), body=seg(p,vec2(0.,-.1),vec2(0.,.05),.036,.042,tb), head=length(p-vec2(0.,.1))-.028, tail=seg(p,vec2(0.,-.09),vec2(0.,-.17),.026,.038,tt);
  float wing=min(arm,hand), bod=min(min(body,head),tail), d=min(wing,bod); bool sh=vB.y>.5; float aa=fwidth(d)*(sh?2.5:.9), a=1.-smoothstep(-aa,aa,d); if(a<=0.) discard;
  vec3 col=vec3(.97,.975,.98); if(wing<bod-.004) col=mix(vec3(.8,.84,.88),vec3(.07,.08,.1),step(hand,arm)*smoothstep(.55,.7,t2)); col*=vB.z; if(sh){ col=vec3(.0392,.0863,.149); a*=.34; } a*=vB.w*uBird; C=vec4(col*a,a); }`;

/* 開口：海岸那張圖蓋在圓的外面。邊是一道圓圓的水：外面陡、裡面緩，像玻璃一樣把海岸折彎；朝太陽的那幾段亮、背光的那幾段深，
   白沫只在幾段碎開，其他地方是乾淨的水。uMid.w：剛打開時水滴（海岸那張圖）還留幾成 */
const RIM_FS = /* glsl */`in vec2 vS; out vec4 C; uniform sampler2D film,foamT,seaT; uniform vec4 uRim; /* 浪邊、浪花、裡面的光、一個螢幕高幾點 */${RING}
const float TAU=6.2831853; float an,rd;
/* 沿著圓的花紋：圓長大時一層換一層，粗細在畫面上不變 */
vec4 lap(float N,vec2 o,float side){ float P=TAU*uRing.x/N, l=max(log2(512./(P*uRim.w))+side,0.); vec2 u=side>.5?vec2(rd*3.2/P+o.x,an/TAU*N*4.+o.y):vec2(an/TAU*N,rd*2./P)+o; return textureLod(foamT,u,l); }
void main(){ vec2 q=onWater(vS); float r=length(q), w=uRing.y, R=uRing.x, keep=uMid.w; vec2 n=q/max(r,1e-4), uv=vec2(vS.x,1.-vS.y); float d=(r-R)/w; if(d<-6.5){ if(keep<.004) discard; C=vec4(texture(film,uv).rgb,1.)*keep; return; }
  float dim=1.-.08*uRim.z*smoothstep(7.,.5,d); /* 外面靠近圓的海暗一點，裡面的光才顯得出來 */
  if(d>7.5){ C=vec4(texture(film,uv).rgb,1.); return; }
  an=atan(n.y,n.x+1e-6); d+=(sin(an*7.+uT*.21+1.)*.20+sin(an*11.-uT*.27)*.20+sin(an*17.+uT*.35+2.)*.16+sin(an*29.-uT*.4)*.10)*min(R*.024/w,.8); /* 邊的起伏：最多半徑的 3%，沒有大波，永遠是圓的 */
  rd=d*w; float per=5./(TAU*R); vec3 s2=textureLod(seaT,vec2(an/TAU*5.,rd*per)+uT*vec2(.004,-.012)+.4,max(log2(512.*per/uRim.w),0.)+1.4).rgb; vec2 sw=vec2(-n.y,n.x)*(s2.r-.5)+n*(s2.g-.5); /* 湧浪順著圓走，浪脊跟邊平行，不會變成一根一根放射的毛 */
  float lv=max(log2(R*9.),0.), N=exp2(floor(lv)), kf=smoothstep(0.,1.,fract(lv)); vec2 dr=vec2(uT*.006,-uT*.004);
  float str=mix(lap(N,dr+.13,0.).r,lap(N*2.,dr+.61,0.).r,kf); vec4 net=mix(lap(N,dr.yx+vec2(.42,.2),1.),lap(N*2.,dr.yx+vec2(.42,.7),1.),kf);
  d+=(str-.5)*.05+(s2.b-.5)*.50; float x=max(d,0.), hill=d>0.?exp(-d*d*.70):exp(-d*d*.26);
  float slope=(d>0.?-1.15*d*hill:-.46*d*hill)-.24*cos(x*1.7)*exp(-x*.30)*smoothstep(.3,1.3,x); vec2 g=n*slope*(.95+.10*str)+sw*(.62*hill+.20*exp(-x*.4)); g*=1.-keep;
  vec3 c=texture(film,uv-g*w*.54*vec2(1./uMid.z,-1.)).rgb*dim; float lit=dot(g,vec2(.62,.78)); /* 光從左上來 */
  float pa=smoothstep(.22,.80,.5+.27*sin(an*3.+.7+1.3*sin(an*2.-uT*.04))+.20*sin(an*8.+2.1*sin(an*3.+1.)+uT*.06)+.16*sin(an*19.-uT*.08)); /* 哪幾段有白沫 */
  float sea_=smoothstep(.04,.22,c.b-c.r); c*=1.+clamp(lit*.50,-.20,.24*sea_)*uRim.x; c+=vec3(.010,.042,.063)*hill*uRim.x*(.74+.20*str)*(.80+.70*clamp(lit,-.5,.9))*sea_; /* 水牆裡透過來的光；只加在海水上，岩石、草、白沫保持原來的顏色（dull：是不是藍的水） */
  vec3 H=normalize(vec3(-.349,-.314,.883)); float sp=max(dot(normalize(vec3(-g*1.05,1.)),H),0.); sp*=sp; sp*=sp; sp*=sp; sp*=sp; sp*=sp; c+=vec3(.34,.48,.58)*sp*uRim.x*(.20+.80*str)*smoothstep(4.5,1.5,abs(d))*sea_; /* 浪頭上那一道細細的天光 */
  float a=max(smoothstep(-1.25,.10,d),keep); vec4 o=vec4(c*a,a);
  float sd=(1.-a)*.20*exp(d*.50)*uRim.x*(1.-.7*clamp(lit*2.,-1.,1.)); o+=vec4(vec3(.018,.070,.118)*sd,sd)*(1.-o.a); /* 圓裡面靠邊：浪投下來的一層薄薄的影子 */
  float back=d>0.?exp(-d*1.05):exp(d*.36)*smoothstep(-6.2,-4.2,d), m=clamp(back*uRim.y*mix(.12,1.,pa),0.,1.), milk=m*(.04+.13*smoothstep(.25,.85,str)), dots=.30+.70*smoothstep(.34,.80,net.a*.85+net.b*.32); o=vec4(vec3(.42,.66,.78)*milk,milk)+o*(1.-milk);
  float th=net.g*.62+net.b*.24+str*.34+m*.62-1.10, lace=smoothstep(0.,.42,th)*.50*dots*m/max(back,.01)*step(.01,back), thr=smoothstep(.55,.95,str)*exp(-d*d*(d>0.?1.3:.42))*.30*dots*uRim.y*mix(.10,1.,pa);
  float dl=d+.12, line=exp(-dl*dl*(d>0.?38.:20.))*(.05+.48*smoothstep(.30,.82,str+net.b*.3-.1))*dots*uRim.y*mix(.14,1.,pa), fo=1.-(1.-lace)*(1.-thr)*(1.-line);
  o=vec4(mix(vec3(.58,.77,.87),vec3(.92,.965,.985),fo)*fo,fo)+o*(1.-fo);
  float gl=smoothstep(.32,.80,net.a)*(d>0.?exp(-d*2.4):exp(d*.85))*uRim.y*(.16+1.04*pa)*(.55+.9*clamp(.5-dot(n,vec2(.62,.78))*.6,0.,1.)); o=vec4(vec3(.90,.97,1.)*gl,gl)+o*(1.-gl); C=vec4(min(o.rgb,vec3(1.)),o.a); }`;

export async function createSea3({ renderer, tier = "high", phone = false, still = false, plan, myTurn, rush = null, trim = false }) {   /* myTurn（2026-12-29）：圖下載好、解好以後等它，才開始上傳到顯示卡 */
  const V2 = THREE.Vector2, V3 = THREE.Vector3, V4 = THREE.Vector4, scene = new THREE.Scene(), eye = new THREE.Camera(), low = tier === "low", D = DIAL;
  scene.matrixWorldAutoUpdate = false; const blank = new THREE.DataTexture(new Uint8Array([128, 128, 128, 0]), 1, 1); blank.needsUpdate = true;
  const u = v => ({ value: v }), U = { uCam: u(new V4(0, 60, 27, 1)), uAx: u(new V4()), uPool: u(new V4()), uLit: u(new V4()), uT: u(0), uL: u(-4), seaT: u(blank), foamT: u(blank), isleT: u(blank), shoreT: u(blank), film: u(null), uOff: u(new V3(...D.off)), uSea: u(new V4()), uSh: u(new V4()), uBox: u([0, 1, 2, 3].map(() => new V4())), uBoxA: u(new V4()), uRun: u(new V4()), uDot: u(new V4()), uBird: u(1), uPulse: u(new V4()), uHm: u(new THREE.Matrix3()), uRing: u(new V4(0, .05, 1, 1)), uMid: u(new V4(0, 0, 1, 0)), uRim: u(new V4(1, 1, 0, 0)) };
  const over = { side: THREE.DoubleSide, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
  const mat = (vs, fs, o = {}) => new THREE.RawShaderMaterial({ glslVersion: G3, vertexShader: HEAD + vs, fragmentShader: HEAD + fs, uniforms: U, depthTest: false, depthWrite: false, ...o });
  const geo = (a, ix) => { const g = new THREE.BufferGeometry(); for (const [k, [v, n]] of Object.entries(a)) g.setAttribute(k, new THREE.BufferAttribute(v instanceof Float32Array ? v : new Float32Array(v), n)); if (ix) g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new V3(), 1e4); return g; };
  const mesh = (g, m, order) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = order; scene.add(o); return o; };
  const wp = [], wi = []; for (let j = 0; j <= 24; j++) for (let i = 0; i <= 40; i++) wp.push(i / 20 - 1, j / 12 - 1); for (let j = 0; j < 24; j++) for (let i = 0; i < 40; i++) { const o = j * 41 + i; wi.push(o, o + 1, o + 41, o + 41, o + 1, o + 42); }
  const water = mesh(geo({ position: [wp, 2] }, wi), mat(WATER_VS, WATER_FS), 1), shore = mesh(geo({ position: [[0, 0, 0, 0], 4] }), mat(SHORE_VS, SHORE_FS, over), 2), run = mesh(geo({ position: [[0, 0, 0, 0], 4] }), mat(RUN_VS, RUN_FS, over), 3), isles = mesh(geo({ position: [[0, 0, 0], 3], uv: [[0, 0], 2] }), mat(ISLE_VS, ISLE_FS, over), 4);
  const FREE = phone ? 11 : 18, NF = 8, NB = FREE + NF, birds = new THREE.InstancedBufferGeometry(), bA = new THREE.InstancedBufferAttribute(new Float32Array(NB * 8), 4), bB = new THREE.InstancedBufferAttribute(new Float32Array(NB * 8), 4); birds.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5]), 2)); birds.setIndex([0, 1, 2, 2, 1, 3]); birds.setAttribute("aA", bA); birds.setAttribute("aB", bB); const bC = new THREE.InstancedBufferAttribute(new Float32Array(NB * 2), 1); bC.setUsage(THREE.DynamicDrawUsage); birds.setAttribute("aC", bC); birds.instanceCount = NB * 2; birds.boundingSphere = new THREE.Sphere(new V3(), 1e4); bA.setUsage(THREE.DynamicDrawUsage); bB.setUsage(THREE.DynamicDrawUsage);
  const gulls = mesh(birds, mat(GULL_VS, GULL_FS, over), 5), rim = mesh(geo({ position: [[-1, -1, 3, -1, -1, 3], 2] }), mat("in vec2 position; out vec2 vS; void main(){ vS=vec2(position.x*.5+.5,.5-position.y*.5); gl_Position=vec4(position,0.,1.); }", RIM_FS, { ...over, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }), 9);
  let W = 1600, H = 900, asp = 16 / 9, uH = 48, P = null, narrow = false, zc = 0, hc = 1, rise = 1, onX = 0, onUp = 0, dist = 1, wayNow = 0, newsNow = 0, ready = false, dead = false, tex = [], meta = null, relief = null, spans = [], T = 0, len = 1, arc = null; let ringAt = -99; let lead = null, amount = 1; const texts = [];

  /* ---------- 圖 ---------- */
  async function stack(src, ch, w, h) { const rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }), m = new THREE.RawShaderMaterial({ glslVersion: G3, vertexShader: "in vec2 position; void main(){ gl_Position=vec4(position,0.,1.); }", fragmentShader: `precision highp float; precision highp sampler2D; uniform sampler2D s; out vec4 C; void main(){ ivec2 p=ivec2(gl_FragCoord.xy); C=vec4(${ch.map(c => c < 0 ? "1." : `texelFetch(s,p+ivec2(0,${h * c}),0).r`).join(",")}); }`, uniforms: { s: { value: src } }, depthTest: false, depthWrite: false }), sc = new THREE.Scene(), q = new THREE.Mesh(geo({ position: [[-1, -1, 3, -1, -1, 3], 2] }), m); q.frustumCulled = false; sc.add(q); await strips(src); try { await renderer.compileAsync(sc, eye); } catch { } await calm(); if (dead) return blank; const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(sc, eye); renderer.setRenderTarget(old); m.dispose(); q.geometry.dispose(); src.dispose(); tex.push(rt); return rt.texture; }
  const pic = async (n, o = {}) => { const r = await fetch(FILE(n)); if (!r.ok) throw new Error(r.status + " " + n); const b = await createImageBitmap(await r.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" }), t = new THREE.Texture(b); t.flipY = false; t.premultiplyAlpha = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = !!o.mip; t.minFilter = o.mip ? THREE.LinearMipmapLinearFilter : o.near ? THREE.NearestFilter : THREE.LinearFilter; t.magFilter = o.near ? THREE.NearestFilter : THREE.LinearFilter; t.needsUpdate = true; return t; };
  const get = (n, k) => fetch(FILE(n)).then(r => { if (!r.ok) throw new Error(r.status + " " + n); return r[k](); }), sm = phone || low || innerWidth < innerHeight * .9 ? "-small" : ""   /* 直的窗：上面的島整座看得到，要用完整的那一張 */, idle = () => new Promise(r => (window.requestIdleCallback || setTimeout)(r, { timeout: 120 }));
  /* 人已經快到海了（rush）：一直在捲的時候瀏覽器沒有空檔，每一小條等 0.12 秒，加起來就把人擋在門口。改成每一格固定做 4 毫秒（2026-12-31）*/
  let sliceAt = 0; const turn = () => new Promise(r => { let d = false; const go = () => { if (d) return; d = true; sliceAt = performance.now(); r(); }; requestAnimationFrame(() => setTimeout(go)); setTimeout(go, 80); }), rest = () => !rush?.() ? idle() : performance.now() - sliceAt < 4 ? null : turn();
  /* 大圖切成小條，一格傳一條，不會卡住一格 */
  async function strips(t) {
    const gl = renderer.getContext(), im = t.image, w = im.width, h = im.height, step = Math.max(64, Math.floor(26e4 / w)), bind = () => { renderer.state.activeTexture(gl.TEXTURE0); renderer.state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(t).__webglTexture); };
    t.isDataTexture = true; t.image = { width: w, height: h, data: null }; t.source.dataReady = false; t.needsUpdate = true; renderer.initTexture(t);
    for (let y = 0; y < h && !dead; y += step) { const k = Math.min(step, h - y), b = await createImageBitmap(im, 0, y, w, k, { premultiplyAlpha: "none", colorSpaceConversion: "none" }); await rest(); bind(); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, gl.RGBA, gl.UNSIGNED_BYTE, b); b.close?.(); }
    if (t.generateMipmaps) { await rest(); bind(); gl.generateMipmap(gl.TEXTURE_2D); } im.close?.(); await calm(); return t; }
  /* 等顯示卡把前面的事做完，後面的查詢才不會卡住 */
  async function calm() { const gl = renderer.getContext(), f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); for (let i = 0; f && i < 90; i++) { await new Promise(r => setTimeout(r, 16)); if (gl.getSyncParameter(f, gl.SYNC_STATUS) === gl.SIGNALED) break; } if (f) gl.deleteSync(f); await rest(); }
  const loaded = (async () => {
    const [m, bin, is, sh, sw, fo] = await Promise.all([get(`isles${sm}.json`, "json"), get(`isles${sm}.bin`, "arrayBuffer"), pic(`isles${sm}.webp`, { mip: true }), pic(`shore${sm}.webp`), pic("swell.webp", { near: true }), pic("foam.webp", { near: true })]); await myTurn?.(); if (dead) return;
    meta = m; relief = new Uint8Array(bin); tex.push(is, sh); await rest(); U.seaT.value = await stack(sw, [0, 1, 2, -1], sw.image.width, sw.image.height / 3); await rest(); U.foamT.value = await stack(fo, [0, 1, 2, 4], fo.image.width, fo.image.height / 5); await rest(); U.isleT.value = await strips(is); await rest(); U.shoreT.value = await strips(sh); ready = true; size(W, H);
  })();

  /* ---------- 鏡頭：路上 pan 走多少，鏡頭就走多少 ---------- */
  function camera() { const th = D.tilt * RAD, f = 1 / Math.tan(D.fov * .5 * RAD); dist = uH * .5 * f; zc = dist * Math.sin(th); hc = dist * Math.cos(th); U.uAx.value.set(Math.sin(th), Math.cos(th), f, phone ? 1.2 : 1.9); U.uCam.value.set(0, hc, zc, 1 / asp); }
  /* 平常的高度時，螢幕上的那一列看到海面的哪裡（z）；島、路、照片都照這個位置擺，鏡頭升高也不會動 */
  const rowZ = y => { const a = U.uAx.value, ey = (1 - 2 * y) / a.z, dy = -a.y + ey * a.x, dz = -a.x - ey * a.y; return zc - dz * hc / dy; };
  /* 路上的 (x, y) 現在在螢幕哪裡；rise＝鏡頭升到平常的幾倍高（往後退，畫面正中央不動） */
  function place(x, y, out = {}) { const a = U.uAx.value, c = U.uCam.value, dz = rowZ(y) - c.z, ze = c.y * a.y - dz * a.x, k = dist / ze; out.k = k; out.x = W * .5 + (x * uH - c.x) * k * H / uH; out.y = rise === 1 ? y * H : H * (.5 + .5 * a.z * (c.y * a.x + dz * a.y) / ze); return out; }
  /* 第 s 站在路上的 x */
  function at(s) { const S = P.stops, t = narrow ? 0 : S[0].x - (S[1].x - S[0].x); const X = [t, ...S.map(o => o.isle ?? o.x)], i = clamp(Math.floor(s), 0, X.length - 2), k = s - i; return X[i] + (X[i + 1] - X[i]) * k; }

  function size(w = W, h = H) {
    W = w; H = h; asp = W / H; narrow = asp < .9; uH = narrow ? Math.min(100, 46 / asp) : D.unit; P = plan(W, H); camera(); road(); fences(); if (ready) lay();
  }
  /* 路：把 plan 的彎放到水面上 */
  function road() { const pts = P.line, n = pts.length - 1;
    const hw = .062, pos = [], ix = []; arc = pts.map(p => [p[0], p[2]]); pts.forEach((p, i) => { const l = p[2], a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy); for (const s of [-1, 1]) pos.push((p[0] - dy / m * s * hw) * uH, rowZ(p[1] + dx / m * s * hw), l, s); if (i) { const o = i * 2; ix.push(o - 2, o - 1, o, o, o - 1, o + 1); } }); len = P.length; run.geometry.dispose(); run.geometry = geo({ position: [pos, 4] }, ix); U.uRun.value.y = hw; }
  const arcAt = x => { if (x <= arc[0][0]) return x - arc[0][0]; for (let i = 1; i < arc.length; i++) if (arc[i][0] >= x) return mix(arc[i - 1][1], arc[i][1], (x - arc[i - 1][0]) / (arc[i][0] - arc[i - 1][0])); return len + x - arc[arc.length - 1][0]; };
  /* 島放好 */
  function lay() { const list = (P.isles || (narrow ? NARROW : WIDE)).filter(o => o.n in meta.isles), ap = [], ae = [], ai = [], kd = meta.k, [aw, ah] = meta.atlas, [sw, sh] = meta.shore, pos = [], uvs = [], wet = [], ix = [], late = relief.length / 2, q = uH / 48; spans = [];
    list.map(o => ({ ...o, x: o.x ?? at(o.s) })).sort((a, b) => a.x - b.x).forEach(o => { const m = meta.isles[o.n], kk = o.k * (narrow ? 1 : q), sT = Math.sin(m.t * RAD), cT = Math.cos(m.t * RAD), gx = o.x * uH, gz = rowZ(o.y), zb = o.edge === "b" ? (m.v0 + m.h) / cT : (m.v0 + 3 * sT) / cT, ox = gx - (m.x0 + m.w * .5) * kk, oz = gz - zb * kk, from = ix.length, fa = ai.length, from0 = wet.length; let x0 = 1e9, x1 = -1e9;
      for (const p of [...(m.bits || []), m]) { const [a, b, g0] = p.g, v = pos.length / 3; for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const uu = i / (a - 1), ww = j / (b - 1), h = relief[g0 + j * a + i] / 255 * 11 * (m.t < 20 ? .10 : o.edge === "t" ? .42 : .80), z = (p.v0 + ww * p.h + h * sT) / cT; pos.push(ox + (p.x0 + uu * p.w) * kk, h * kk, oz + z * kk); wet.push(g0 + j * a + i, uu, ww); uvs.push((p.r[0] + .5 + uu * (p.r[2] - 1)) / aw, (p.r[1] + .5 + ww * (p.r[3] - 1)) / ah); } for (let j = 0; j < b - 1; j++) for (let i = 0; i < a - 1; i++) { const k = v + j * a + i; ix.push(k, k + 1, k + a, k + a, k + 1, k + a + 1); } x0 = Math.min(x0, ox + p.x0 * kk); x1 = Math.max(x1, ox + (p.x0 + p.w) * kk); }
      const [nx, nz, on] = m.m, [bx, bz, bw, bh] = m.b, node = new Map(), en = (i, j) => { let s = 0, c = 0; for (const [a, b] of [[i, j], [i - 1, j], [i, j - 1], [i - 1, j - 1]]) { const v = a >= 0 && b >= 0 && a < nx && b < nz ? +on[b * nx + a] : 0; if (v) s += v, c++; } return c ? (s / c - 1) / 8 : 0; }, nd = (i, j) => { const k = j * 999 + i; if (!node.has(k)) { const uu = Math.min(1, i * 2 / bw), ww = Math.min(1, j * 2 / bh); const tw = m.f ? 1 - ww : ww; node.set(k, ap.length / 4); ap.push(ox + (bx + uu * bw) * kk, oz + (bz + ww * bh) * kk, (m.s[0] + .5 + uu * (m.s[2] - 1)) / sw, (m.s[1] + .5 + tw * (m.s[3] - 1)) / sh); ae.push(uu * bw * kd[0] + tw * bh * kd[1], en(i, j)); } return node.get(k); };
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (on[j * nx + i] !== "0") { const a = nd(i, j), b = nd(i + 1, j), c = nd(i, j + 1), d = nd(i + 1, j + 1); ai.push(a, b, c, c, b, d); }
      for (let v = from0; v < wet.length; v += 3) { const H9 = relief[wet[v]] / 255 * 11, x = m.x0 + wet[v + 1] * m.w - bx, z = (m.v0 + wet[v + 2] * m.h + H9 * sT) / cT - bz; wet[v] = x * kd[0] + (m.f ? bh - z : z) * kd[1] + relief[late + wet[v]] / 255 * kd[2]; wet[v + 1] = en(Math.round(x / 2), Math.round(z / 2)); wet[v + 2] = H9; }
      spans.push([ox + bx * kk, ox + (bx + bw) * kk, from, ix.length, fa, ai.length]); });
    shore.geometry.dispose(); shore.geometry = geo({ position: [ap, 4], aE: [ae, 2] }, ai); isles.geometry.dispose(); isles.geometry = geo({ position: [pos, 3], uv: [uvs, 2], aE: [wet, 3] }, ix); }
  const shoreRange = [0,0,0,0];
  function cull() {
    const half = uH * asp * .5 * 1.24 * rise, x = U.uCam.value.x, r = shoreRange;
    r[0]=r[2]=1e9; r[1]=r[3]=0; for (const [x0, x1, f, t, fa, ta] of spans) if (x1 > x - half && x0 < x + half) { r[0] = Math.min(r[0], f); r[1] = Math.max(r[1], t); r[2] = Math.min(r[2], fa); r[3] = Math.max(r[3], ta); } if (!r[1]) return false; isles.geometry.setDrawRange(r[0], r[1] - r[0]); shore.geometry.setDrawRange(r[2], r[3] - r[2]); return true; }

  /* ---------- 海鷗：index-v3.html 那一套（world-ocean.js 的 birds／FLOCK／updateGulls／flockGulls），數值照抄 ----------
     八隻跟著路上的光，排在光的後面；其他的在整片海上自己飛，不跟著捲動 */
  const rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }, SPAN = .034, SX = -.616 / .559, SY = .555 / .559, SUN = .8;
  const free = Array.from({ length: FREE }, (_, i) => { const h = k => rnd(i * 13 + k), trio = i < 3, heading = trio ? Math.PI * (1.12 + (i - 1) * .015) : h(1) < .62 ? Math.PI * (.9 + h(2) * .3) : Math.PI * (-.12 + h(2) * .3); return { x0: trio ? .35 + i * .055 : (h(3) - .5) * 3, y0: trio ? .1 - i * .05 + (i === 1 ? .04 : 0) : (h(4) - .5) * 1.4, heading, speed: trio ? .052 : .036 + h(5) * .03, alt: trio ? .21 + i * .008 : .1 + h(6) * .17, weave: .02 + h(7) * .04, rate: .25 + h(8) * .3, ph: h(9) * 6.28, hz: 2.6 + h(10) * .9, cyc: 3.5 + h(11) * 3.5, on: 1.1 + h(12) * 1.4, off: h(13) * 20, sz: .9 + h(14) * .25, x: 0, y: 0, h: 0 }; });
  const pack = [[0, 0, 1.05], [.075, .055, .97], [.08, -.05, 1], [.15, .1, .93], [.155, -.095, .96], [.225, .14, .9], [.13, .005, .94], [.22, -.13, .88]].map(([d, r, sz], i) => ({ d, r, sz, ph: rnd(700 + i * 9) * 6.28, ph2: rnd(701 + i * 9) * 6.28, hz: 2.7 + rnd(702 + i * 9) * .8, cyc: 2.2 + rnd(703 + i * 9) * 1.8, on: .8 + rnd(704 + i * 9) * 1, off: rnd(705 + i * 9) * 9, alt: .18 + rnd(706 + i * 9) * .06, x: NaN, y: NaN, h: 0 }));
  const B = [...free, ...pack], flk = { x: null, dir: 1 }; let low0 = .8;
  function fences() { low0 = Math.max(...P.boxes.slice(1).map(b => b[3])) + .02; flk.x = null; }
  const lineY = x => P.kind === "wide" ? P.curve(x) : Math.min(.94, low0 + .055);
  /* 字旁邊淡掉，不擋字 */
  function clear(x, y, k) { const X = W / 2 + x * H, Y = H / 2 - y * H; for (const b of texts) { const w = b[4] ?? 1; if (!(w > .001)) continue; const dx = Math.max(b[0] - X, X - b[2], 0), dy = Math.max(b[1] - Y, Y - b[3], 0), d = Math.sqrt(dx * dx + dy * dy); if (d < H * .09) k *= 1 - .88 * w * (1 - smooth(H * .02, H * .09, d)); } return k; }
  function put(i, b, x, y, h, span, a, cam) {
    const flap = (T + b.off) % b.cyc < b.on, lift = flap ? Math.sin((T + b.off) * b.hz * Math.PI * 2) * .95 : .18, spread = .45 + .55 * Math.abs(Math.cos(lift)), c = Math.cos(h), s = Math.sin(h), gx = (x * (cam - b.alt) - SX * b.alt) / cam, gy = (y * (cam - b.alt) - SY * b.alt) / cam, A = bA.array, F = bB.array, L = bC.array, k = i * 4, j = (i + NB) * 4;
    A[k] = gx; A[k + 1] = gy; A[k + 2] = span * (cam - b.alt) / cam; A[k + 3] = clear(gx, gy, a * SUN); A[j] = x; A[j + 1] = y; A[j + 2] = span; A[j + 3] = clear(x, y, a); F[k] = F[j] = c; F[k + 1] = F[j + 1] = s; F[k + 2] = F[j + 2] = spread; F[k + 3] = 1; F[j + 3] = 0; L[i] = 1; L[i + NB] = 1 + .09 * Math.sin(lift);
  }
  function flock(dt, news) {
    const cam = rise, hx = .5 * asp + .12, hy = .62;
    free.forEach((b, i) => {
      const perp = b.heading + Math.PI / 2, wv = Math.sin(T * b.rate + b.ph) * b.weave, k = 1 / Math.max(.05, cam - b.alt); let x = (b.x0 + Math.cos(b.heading) * b.speed * T + Math.cos(perp) * wv) * k, y = (b.y0 + Math.sin(b.heading) * b.speed * T + Math.sin(perp) * wv) * k;
      x = ((x + hx) % (2 * hx) + 2 * hx) % (2 * hx) - hx; y = ((y + hy) % (2 * hy) + 2 * hy) % (2 * hy) - hy; b.x = x; b.y = y; b.h = b.heading + Math.atan2(Math.cos(T * b.rate + b.ph) * b.weave * b.rate, b.speed); put(i, b, x, y, b.h, SPAN * b.sz * k * (1 - b.alt), .58, cam);
    });
    /* 光的頭在哪裡；往前捲排在左邊、往回捲排在右邊 */
    const head = lead ?? (P.pan(wayNow) + asp * .62), first = flk.x === null; if (!first && Math.abs(head - flk.x) > 2e-5) flk.dir = head > flk.x ? 1 : -1; if (first || Math.abs(head - flk.x) > 1.6) for (const b of pack) b.x = NaN; flk.x = head;
    const a = smooth(-.08, .01, -(1 - amount) * 1.1 * Math.max(1, asp * .6)) * (1 - smooth(.15, .7, news)), kf = dt > 0 ? 1 - Math.exp(-dt * 6) : 0, kh = dt > 0 ? 1 - Math.exp(-dt * 5) : 0; if (a <= 0) for (const b of pack) b.x = NaN;
    pack.forEach((b, i) => {
      const dd = Math.max(0, b.d + Math.sin(T * .43 + b.ph) * .014), rr = b.r + Math.sin(T * .61 + b.ph2) * .013, x = head - flk.dir * dd, p = place(x, lineY(x)), x0 = p.x / H, y0 = p.y / H, tY = (lineY(x + flk.dir * .006) - lineY(x)) / .006, l = Math.hypot(1, tY), tx = flk.dir / l, ty = tY / l, X = x0 - ty * rr / cam - asp * .5, Y = .5 - (y0 + tx * rr / cam), hT = Math.atan2(-ty, tx) + Math.sin(T * .9 + b.ph) * .09;
      if (Number.isFinite(b.x)) { b.x += (X - b.x) * kf; b.y += (Y - b.y) * kf; b.h += ((hT - b.h + Math.PI * 3) % (Math.PI * 2) - Math.PI) * kh; } else { b.x = X; b.y = Y; b.h = hT; }
      b.h = Math.atan2(Math.sin(b.h), Math.cos(b.h)); put(FREE + i, b, b.x, b.y, b.h, SPAN * b.sz * (1 - b.alt) / Math.max(.05, cam - b.alt), a * .85, cam);
    });
    bA.needsUpdate = bB.needsUpdate = bC.needsUpdate = true; }

  /* ---------- 每一格 ---------- */
  const px = new V2(), sunPoint={}, restore=[];
  function update(dt, { way = 0, news = 0, time } = {}) {
    if (!P) size(W, H); wayNow = way; newsNow = news; if (!still) T += Math.min(dt || 0, .05) * D.speed; U.uT.value = T; const c = U.uCam.value; rise = 1 + onUp; c.set((P.pan(way) + onX + asp * .5) * uH, hc * rise, zc * rise, 1 / asp);
    const S = P.stops; let sx = 0, sy = 0, sw = 0; for (const s of S) { const p = place(s.x, s.y, sunPoint), g = Math.exp(-(((p.x / W - .46) / .20) ** 2)); sx += g * p.x / W; sy += g * s.y; sw += g; } const g0 = .12; U.uPool.value.set((sx + g0 * .42) / (sw + g0), 1 - (sy + g0 * .5) / (sw + g0), D.poolR, D.pool);
    U.uLit.value.set(D.vig, D.dir, D.exp, 0); U.uOff.value.set(...D.off); U.uSea.value.set(D.sculpt, D.silk, D.glit, D.blue); U.uSh.value.set(D.shelf, D.foam, D.shade, 1);
    /* 字的後面靜一點 */
    const L = texts, BA = U.uBoxA.value; BA.set(0, 0, 0, 0); for (let i = 0; i < 4 && i < L.length; i++) { const b = L[i]; U.uBox.value[i].set(b[0] / W, b[1] / H, b[2] / W, b[3] / H); BA.setComponent(i, clamp(b[4] ?? 1)); }
    { const a = (T - ringAt) / 3.4, q = U.uPulse.value; q.z = (.08 + .36 * a) * uH; q.w = a > 0 && a < 1 ? smooth(0, .12, a) * (1 - a) * (1 - a) : 0; } const last = P.stops[P.stops.length - 1].x, head = lead ?? (narrow ? P.pan(way) + asp * .5 : Math.min(P.pan(way) + asp * .62, last)), q = 1 - smooth(.1, .6, news);
    /* 光從左邊流進來（amount 0–1），不是原地亮起來 */
    U.uRun.value.x = arcAt(head) - (1 - amount) * 1.1 * Math.max(1, asp * .6); U.uRun.value.w = D.run * q * smooth(0, .3, amount); U.uDot.value.z = D.dots * q; run.visible = q > .01;
    gulls.visible = D.birds > 0 && news < .7 && !still; if (gulls.visible) flock(Math.min(dt || 0, .05), news); U.uBird.value = D.birds * (1 - smooth(.3, .7, news)); if (!gulls.visible) flk.x = null; if (ready) { isles.visible = shore.visible = cull(); } }

  /* 海岸鏡頭看到的水面 → 以落水點為中心、一個螢幕高為 1 的座標 */
  const m4 = new THREE.Matrix4(), h3 = new THREE.Matrix3(), nm = new THREE.Matrix3();
  function lens(cam, p, mx, my) { m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); const e = m4.elements, y = p.y; /* 水面 (x,z,1) → 裁切座標 x y w */
    h3.set(e[0], e[8], e[4] * y + e[12], e[1], e[9], e[5] * y + e[13], e[3], e[11], e[7] * y + e[15]); const w0 = e[3] * p.x + e[7] * y + e[11] * p.z + e[15], k = 2 * w0 / Math.abs(cam.projectionMatrix.elements[5]); /* 落水點那裡，一個螢幕高有多少單位 */
    const cx = e[0] * cam.matrixWorld.elements[0], S = cam.matrixWorld.elements, rx = S[0], rz = S[2], rn = Math.hypot(rx, rz) || 1, c = rx / rn, s = rz / rn;
    /* 水面座標＝點 + k(右 a + 近 b)；a 是畫面的右，b 是往鏡頭 */ nm.set(k * c, -k * s, p.x, k * s, k * c, p.z, 0, 0, 1); h3.multiply(nm); /* a,b,1 → clip */
    nm.set(asp * .5, 0, -mx, 0, -.5, -my, 0, 0, 1); /* 裁切 → 高＝1、y 往下、以中心為 0 */ nm.multiply(h3); return U.uHm.value.copy(nm).invert().multiplyScalar(1 / nm.elements[8] ** 0); }
  const sea5 = [water, shore, run, isles, gulls], was = { vp: new V4(), sc: new V4() };
  function draw({ open = 1, x = W / 2, y = H / 2, film = null, cam = null, at: hit = null, veil = 0 } = {}) {
    if (!ready) return false; const opening = open < 1 && film; renderer.getDrawingBufferSize(px); U.uL.value = Math.log2(uH * asp * rise / Math.max(1, px.x)); U.uDot.value.set(7.2 * P.u / H, .85 * P.u / H, U.uDot.value.z, px.y);
    { const o = opening ? smooth(.45, .85, open) : 1; U.uDot.value.z *= opening ? smooth(.22, .60, open) : 1; U.uBird.value *= o; gulls.visible &&= o > .01; }
    const mx = x / H - asp * .5, my = y / H - .5; U.uMid.value.set(mx, my, asp, veil); rim.visible = !!opening;
    if (opening) { const far = Math.hypot(Math.abs(mx) + asp * .5, Math.abs(my) + .5), o = clamp(open), w = lipAt(o); U.film.value = film; U.uRing.value.set((far + w * 8) * o, w, cam && hit ? smooth(.06, .42, o) : 1, o); const bare = 1 - veil; U.uRim.value.set(D.lip * bare * smooth(0, .03, o) * (1 - smooth(.93, 1, o)), D.lace * bare * smooth(0, .05, o) * (1 - .6 * smooth(.9, 1, o)), D.glow * bare * smooth(0, .07, o) * (1 - smooth(.42, .95, o)), px.y); if (cam && hit) lens(cam, hit, mx, my); } else { U.uRing.value.set(9, .05, 1, 1); U.uRim.value.z = 0; }
    if(trim && U.uRun.value.w===0 && U.uDot.value.z===0) run.visible=false;
    const ac = renderer.autoClear; renderer.autoClear = false;
    if (opening && !renderer.getRenderTarget()) { /* 圓還小的時候，海只畫圓的那一塊 */
      // 透視未結束時沿用原包圍框。正圓時，RIM_FS 的位移至多 0.803 個浪寬，
      // 離外緣一個浪寬後就完全遮住新海面。預留兩個浪寬與四個實體像素。
      const ring=U.uRing.value;
      const R = trim && ring.z>=1 ? (ring.x+ring.y*2)*H+4*H/Math.max(1,px.y) :
        (ring.x+ring.y*9)*(ring.z<1 ? 1.45 : 1)*H, x0 = Math.max(0, x - R), y0 = Math.max(0, H - y - R), x1 = Math.min(W, x + R), y1 = Math.min(H, H - y + R); rim.visible = false; renderer.getScissor(was.sc); const st = renderer.getScissorTest(); renderer.setScissorTest(true); renderer.setScissor(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)); renderer.render(scene, eye); renderer.setScissor(was.sc); renderer.setScissorTest(st);
      for(let j=0;j<sea5.length;j++){const m=sea5[j]; restore[j]=m.visible; m.visible=false;} rim.visible = true; renderer.render(scene, eye); for(let j=0;j<sea5.length;j++) sea5[j].visible=restore[j];
    } else renderer.render(scene, eye);
    renderer.autoClear = ac; U.film.value = null; return true; }
  async function warm() { await loaded; const keep = renderer.getRenderTarget(), rt = new THREE.WebGLRenderTarget(16, 16), all = [water, shore, run, isles, gulls, rim]; update(0, { way: 0 }); try { await renderer.compileAsync(scene, eye); } catch { renderer.compile(scene, eye); } const vis = all.map(m => m.visible); await calm(); const chk = renderer.debug.checkShaderErrors; for (const m of all) { await calm(); renderer.debug.checkShaderErrors = false; all.forEach(k => k.visible = k === m); U.film.value = blank; const old = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.setRenderTarget(rt); renderer.autoClear = false; renderer.render(scene, eye); renderer.autoClear = ac; renderer.setRenderTarget(old); renderer.debug.checkShaderErrors = chk; } all.forEach((m, i) => m.visible = vis[i]); rt.dispose(); return true; }
  function dispose() { dead = true; for (const m of [...scene.children]) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } for (const t of tex) t.dispose(); blank.dispose(); }
  const api = { /* 最後一站以後：鏡頭再往前 x（螢幕高）、升高 up 倍 */ onward(x, up) { onX = x; onUp = up; }, size, update, draw, place, warm, dispose, head(x, a = 1) { lead = x; amount = a; }, calm(l) { texts.length = 0; if (l) for (const b of l) b && b[4] > .02 && b[2] > -40 && b[0] < W + 40 && texts.push(b); }, shock(x, y) { ringAt = T; U.uPulse.value.set(x * uH, rowZ(y), 0, 0); }, dial: D, U, loaded, get ready() { return ready; }, relay: () => { size(W, H); }, parts: { water, shore, run, isles, gulls, rim } }; api.flock = B; api.radius = o => { const w = lipAt(o); return ((Math.hypot(asp, 1) * .5 + w * 8) * o - w * 2) * H; }; /* 圓裡面乾淨的地方到哪裡（css px，圓心在正中央） */ window.SEA3 = api; return api;
}
