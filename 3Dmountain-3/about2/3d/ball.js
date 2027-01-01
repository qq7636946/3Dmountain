/* 水滴（2026-12-26；2026-12-29 重做光學）：一顆真的水滴，浮在早晨的河上。
   在最後一道之後直接畫在畫面上，每顆只算自己那一小框。
   清水：視線折進去、穿過、再折出來，看到的山谷是倒的；表面的反射越靠邊越強；太陽在迎光那一側留一個小亮點，在另一側聚成一片柔光。
   裡面有圖：圖躺在水滴深處的一個碗面上，被水放大，靠邊化進折射進來的山和天，亮暗跟著太陽。
   球外面的世界有兩份：正後方看這一格的畫面；畫面以外（旁邊、頭上、鏡頭背後）看沿路九個地方事先拍好的全景（../valley/drop-env.webp，capture_env.cjs 一個指令重拍）。
   失焦是真的鏡頭散景：先把這一顆清楚地畫在一小張圖上，再照光圈的圓盤化開。 */
import * as THREE from "three";
import { fullscreen, feed, breathe, LIGHTS } from "./gpu.js";
import { AWAY } from "./post.js";
import { GLASS } from "./glass.glsl.js";

const FS = `precision highp float; precision highp sampler2D; in vec2 v; out vec4 C; uniform vec4 uBox; uniform float uClear,uTile,uPx; vec2 sv;
uniform sampler2D s0,s1,s2,s3,envT; uniform float uVig,uEye; uniform vec3 uSunD,uSunC,uSkU,uSkL; uniform mat3 uVR,uCM; uniform vec4 uPc; uniform float uAir,uFar; uniform vec4 KA,KB,KC,KD;
${GLASS}
${LIGHTS}
${AWAY}
/* 要上螢幕的樣子(還沒開根號);暗角和山谷同一個 */
vec3 show(vec3 c){ float g=1.-uVig*smoothstep(.34,.94,length((sv-.5)*vec2(1.05,.98))); return T(max(c,0.))*g*g; }
float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
/* 圖的顏色 → 場景裡要多亮;直直看過去剛好是原來的顏色 */
vec3 lit(vec3 p){ return E(min(p,1.)); }
/* 全景（八面體，y 朝上） */
vec3 env(vec3 w,float l){ w/=abs(w.x)+abs(w.y)+abs(w.z); vec2 p=w.y>=0.?w.xz:(1.-abs(w.zx))*vec2(w.x>=0.?1.:-1.,w.z>=0.?1.:-1.); return textureLod(envT,(p*ENV_IN+.5*ENV_N)/ENV_N,l).rgb; }
vec2 onto(vec3 q){ return (vec2(q.x/uPc.x,q.y/uPc.y)/-q.z-uPc.zw)*.5+.5; }
vec3 pyr(vec2 c,float l){ l=clamp(l,0.,3.); vec3 a=l<1.?mix(E(textureLod(s0,c,0.).rgb),textureLod(s1,c,0.).rgb,l):l<2.?mix(textureLod(s1,c,0.).rgb,textureLod(s2,c,0.).rgb,l-1.):mix(textureLod(s2,c,0.).rgb,textureLod(s3,c,0.).rgb,l-2.); return min(a,vec3(12.)); }
/* 從球上的 p 往 d 看出去。fp：畫面一點對到幾弧度（決定讀多小的那一層，所以不會有彩色雜點、不會閃） */
vec3 seen(vec3 p,vec3 d,vec2 off,float fp){ vec3 w=uVR*d, far=env(w,clamp(log2(fp*ENV_K)-.3,0.,6.)); vec3 o=uBc.xyz+p*uBc.w; float y=uEye+(uVR*o).y, D=w.y<-.02?clamp(y/-w.y,.2,26.):26.; vec3 q=uCM*(o+d*D); if(q.z>-.05) return far;
  float ls=log2(max(fp*uSz.y*.28/uPj.y*D/length(q),1.)), k=1.-smoothstep(3.4,4.6,ls); if(k<=0.) return far; vec2 u=onto(q)+off, e=min(u,1.-u); k*=smoothstep(0.,.11,min(e.x,e.y)); if(k<=0.) return far; return mix(far,pyr(clamp(u,.002,.998),ls),k); }
/* 折進去、穿過去、再折出來 */
vec3 thru(vec3 n,vec3 e,float ior,out vec3 p2){ vec3 d=refract(e,n,1./ior); p2=normalize(n-2.*dot(n,d)*d); vec3 o=refract(d,-p2,ior); return dot(o,o)<.01?d:o; }
/* 前面的草、石頭擋住多少：看旁邊九點有幾點在球前面，邊緣是順的 */
float cover(float t){ ivec2 p=ivec2(sv*uSz), m=ivec2(uSz)-1; float s=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) s+=(1.-smoothstep(-.06,.05,away(sv,texelFetch(dT,clamp(p+ivec2(x,y),ivec2(0),m),0).r)-t))*(2.-float(abs(x)))*(2.-float(abs(y))); return smoothstep(.15,.85,s/16.); }
void main(){
  sv=uBox.xy+v*uBox.zw; Ball k=ballAt(sv); if(k.a<=0.&&uK.y<=0.) discard; vec4 o=vec4(0.);
  if(uK.x<=.5&&uTile<.5) k.a*=1.-cover(k.t);
#ifdef OPEN
  vec3 WD=world(k);
#endif
  if(uK.y<1.&&k.a>0.){ vec3 e=k.e, n=k.n; float px=1./k.R, m=min(k.m,1.-clamp(.9*px,.0015,.03)), m2=m*m, c=clamp(-dot(e,n),sqrt(1.-m2),1.), still=1.-smoothstep(0.,.6,uK.x);      /* 最外面那一點用同一個角度算，輪廓才不會一亮一暗像虛線 */
    float c2=sqrt(1.-(1.-c*c)/1.777), rs=(c-1.333*c2)/(c+1.333*c2), rp=(1.333*c-c2)/(1.333*c+c2), F=.5*(rs*rs+rp*rp), T=(1.-F)*(1.-F), soft=1.+uSoft;
    vec2 off=sv-onto(uCM*e); vec3 sB=uSunD*uVR; float up=smoothstep(.6,1.8,lum(env(uSunD,1.6)));      /* 這裡照不照得到太陽 */
    /* bk：-1 迎光那一側、1 背光那一側；back：太陽在不在水滴後面 */
    vec2 ax=sB.xy/max(length(sB.xy),1e-3); float bk=dot(k.l,-ax)/max(m,.05), back=mix(.55,1.,smoothstep(-.2,.6,-sB.z));
#if defined(CLEAR)&&defined(PIC)
    float fill=1.-uClear; if(uClear>0.&&uClear<1.){ float t=uT*.35, s=n1(k.l*2.2+vec2(t,-t)); fill=smoothstep(0.,1.,((1.-uClear)*(1.+KD.x+KD.y)-k.m*KD.x-s*KD.y)/KD.z); }
#elif defined(PIC)
    const float fill=1.;
#else
    const float fill=0.;
#endif
    /* 圖露出多少：幾乎到邊，最外面那一圈才是折射進來的山、天、河 */
    float in_=fill*mix(1.,1.-smoothstep(mix(KA.x,.86,uFar),mix(KA.y,.985,uFar),m),still);
    /* 折射：1 點對到幾弧度＝偏折角對半徑的微分 */
    float i1=1./sqrt(1.-m2), i2=1./sqrt(1.777-m2), fr=2.*(i1-i2)*px*soft*.72; vec3 g=vec3(0.), p2; float way=1.;
    if(in_<.995){ vec3 d=thru(n,e,1.333,p2); g=seen(p2,d,off,fr); way=length(p2-n)*.5;
      /* 水是透明的：山水縮小以後明暗會被平均掉，照它四周的亮度拉回來，才會清楚 */
      g*=clamp(pow((lum(g)+.012)/(lum(env(uVR*d,clamp(log2(fr*ENV_K)+3.,2.4,6.)))+.012),KA.z),.5,1.9);
      /* 靠邊一圈深色：光在那裡折得最兇、反射走最多，水滴才有輪廓 */
      g*=pow(vec3(.93,.975,.99),vec3(way))*(1.-mix(KB.x,KB.y,fill)*(1.-.9*uFar)*exp(-sq((c-KB.z)/KB.w)));
      /* 太陽穿過水滴：縮小、上下顛倒的一點 */
      float a2=2.-2.*dot(uVR*d,uSunD), w=max(.020,1.15*fr); g+=uSunC*up*(1.-.75*fill)*(9.*exp(-a2/(w*w))+.50*exp(-a2/.006)+.07*exp(-a2/.05)); }
#ifdef PIC
    if(in_>.005){
  #ifdef OPEN
      vec3 w=WD;
  #else
      vec3 w=world(k);
  #endif
      /* 圖上的光：迎光那一側在影子裡、越靠邊越深，對面被水滴聚起來的光打亮。用乘的，顏色才不會變白 */
      float cu=exp(-sq((m-.80)/.13))*pow(max(bk,0.),2.4), core=exp(-dot(k.l+ax*.60,k.l+ax*.60)/.11);
      vec3 li=vec3(mix(KC.x,KC.y,smoothstep(-1.,.75,bk*m))*(1.-KC.z*smoothstep(.50,.97,m)*(1.-.8*smoothstep(-.15,.75,bk))))+uSunC*up*back*(cu*KC.w+core*.42);
      li=mix(vec3(1.),mix(li,vec3(1.62-.30*k.l.y*sign(ax.y)),uFar*.8),still); vec3 pc=lit(w)*li+uSunC*up*still*(1.-uFar)*(cu*.045+core*.010); pc=max(mix(vec3(lum(pc)),pc,1.+.22*uFar),0.);
      g=mix(g,pc,in_); }
#endif
    /* 表面：反射（菲涅耳）、水滴裡面彈一次的光、太陽的小亮點 */
    vec3 r=uVR*reflect(e,n); float fl=2.*i1*px*soft*.72; vec3 R=env(r,clamp(log2(fl*ENV_K),0.,6.)); g=g*mix(1.,T,still)+R*F*KA.w*still*(1.+1.6*uFar);
    if(uSoft<1.5&&still>0.){ vec3 d=refract(e,n,.7502), a=normalize(n-2.*dot(n,d)*d), b=reflect(d,-a), p3=normalize(a-2.*dot(a,b)*b), x=refract(b,-p3,1.333); if(dot(x,x)>.01) g+=env(uVR*x,2.2)*F*T*still*(1.-uFar); }
    /* 太陽的小亮點：位置是算出來的（反射剛好對到太陽的那一點），大小至少一兩個點，所以滑過去不會閃 */
    vec3 h=normalize(sB-uBc.xyz/length(uBc.xyz)); vec2 hd=normalize(h.xy+1e-5), at=k.l-h.xy; float hc=clamp(h.z,.05,1.), hF=.02+.98*pow(1.-hc,5.), dr=dot(at,hd), dt=dot(at,vec2(-hd.y,hd.x)), b1=max(.014,1.2*px*soft), b2=max(.050,2.0*px*soft);
    g+=uSunC*up*still*(1.-.72*uFar)*(.35+hF)*(16./soft*exp(-sq(dr/b1)-sq(dt/b2))+.32*exp(-dot(at,at)/.0045)+.05*exp(-dot(at,at)/.05));
    if(uAir>0.) g=mix(g,mix(uSkL,uSkU,.45)*.62,uAir*.22);
    float y=lum(g); g=show(g);
    if(uTile>.5){ C=vec4(g*(1.+1.5*smoothstep(1.2,5.,y))*k.a,k.a); return; }
    o=vec4(sqrt(clamp(g,0.,1.))*k.a,k.a); }
#ifdef OPEN
  if(uK.y>0.){ vec4 q=wet(k,WD); o=mix(o,q,uK.y); }
#endif
  C=o; }`;

/* 全景：把前後兩個地方的照片照走到哪裡混在一起，放進一張有縮圖的小圖；照片還沒到，先用天、岩、水三個顏色 */
const ENV = `precision highp float; precision highp sampler2D; in vec2 v; out vec4 C; uniform sampler2D s; uniform vec2 uA,uB; uniform float uM,uHave; uniform vec3 uSkU,uSkL;
vec3 cell(vec2 a){ vec2 h=vec2(.5/ENV_N); vec3 e=textureLod(s,(a+clamp(v,h,1.-h))/3.,0.).rgb; e*=e; return e/max(1.-e,vec3(.045)); }
vec3 around(vec3 w){ vec3 up=mix(uSkL,uSkU,1.-exp(-max(w.y,0.)*3.)), wat=uSkU*vec3(.055,.080,.105), wall=uSkU*vec3(.13,.13,.125); return mix(mix(wat,wall,smoothstep(-.30,-.02,w.y)),up,smoothstep(.10,.46,w.y)); }
void main(){ if(uHave>.5){ C=vec4(mix(cell(uA),cell(uB),uM),1.); return; } vec2 p=(v*ENV_N-.5*ENV_N)/ENV_IN; if(abs(p.x)>1.) p=vec2(sign(p.x)*2.-p.x,-p.y); if(abs(p.y)>1.) p=vec2(-p.x,sign(p.y)*2.-p.y); vec3 d=vec3(p.x,1.-abs(p.x)-abs(p.y),p.y); if(d.y<0.) d.xz=(1.-abs(d.zx))*vec2(d.x>=0.?1.:-1.,d.z>=0.?1.:-1.); C=vec4(around(normalize(d)),1.); }`;
/* 照片是在第幾頁拍的（和 capture_env.cjs 的 PLACES 同一排）；ENV_N 一格幾點、ENV_IN 扣掉外圍一圈之後的一半 */
const PLACES = [0, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5], ENV_N = 336, ENVD = { ENV_N: ENV_N + ".", ENV_IN: (ENV_N / 2 - 8) + ".", ENV_K: ((ENV_N - 16) / 3.5449).toFixed(3) };

/* 散景：把上面那一小張照光圈的圓盤化開（黃金角的點，每一圈一樣密）。圓盤的邊稍微亮一點點，像真的鏡頭 */
const BLUR = `precision highp float; precision highp sampler2D; in vec2 v; out vec4 C; uniform sampler2D s; uniform vec4 uBox; uniform vec2 uRad,uSz; uniform float uDist,uA,uTurn,uLim;
${AWAY}
float cover(vec2 q,float t){ ivec2 p=ivec2(q*uSz), m=ivec2(uSz)-1; float s=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) s+=(1.-smoothstep(-.06,.05,away(q,texelFetch(dT,clamp(p+ivec2(x,y),ivec2(0),m),0).r)-t))*(2.-float(abs(x)))*(2.-float(abs(y))); return smoothstep(.15,.85,s/16.); }
void main(){ vec2 q=(v-uBox.xy)/uBox.zw; vec4 c=vec4(0.); float W=0., t=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); for(int i=0;i<TAPS;i++){ float r=sqrt((float(i)+.5)/float(TAPS)), a=float(i)*2.39996+uTurn+t; float w=.80+.42*r*r*r; vec2 p=q+vec2(cos(a),sin(a))*r*uRad; if(p.x>0.&&p.y>0.&&p.x<uLim&&p.y<uLim) c+=textureLod(s,p,0.)*w; W+=w; } c/=W; if(c.a<.002) discard; vec3 g=sqrt(clamp(c.rgb/c.a,0.,1.)); float a=c.a*uA; if(uDist>0.) a*=1.-cover(v,uDist); float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5; C=vec4((g+n/255.)*a,a); }`;

export function createBalls({ renderer, post, tier }) {
  const f = post.u, V = (...a) => ({ value: new THREE["Vector" + a.length](...a) }), none = new THREE.DataTexture(new Uint8Array([24, 60, 92, 255]), 1, 1); none.needsUpdate = true; const flatMap = new THREE.DataTexture(new Uint8Array([0, 128, 0, 255]), 1, 1); flatMap.needsUpdate = true;
  const u = { s0: f.s0, s1: f.s1, s2: f.s2, s3: f.s3, dT: f.dT, uPr: f.uPr, uNF: f.uNF, uUp: f.uUp, uVig: f.uVig, uSunD: V(0, .4, -1), uSunC: { value: new THREE.Color(1, .955, .87) }, uSkU: { value: new THREE.Color(.3, .4, .5) }, uSkL: { value: new THREE.Color(.6, .7, .75) }, uVR: { value: new THREE.Matrix3() },
    pic: { value: none }, map: { value: flatMap }, uBc: V(0, 0, -4, 1), uPj: V(1, 1, 0, 0), uFit: V(.5, .5, .94, 1.7778), uK: V(0, 0, 1, 100), uLook: V(0, 0), uSz: V(4, 4), uFl: V(1, 1080, 0, 0), uT: { value: 0 }, uSeed: { value: 0 }, uLive: { value: 1 }, uSoft: { value: 0 }, uAir: { value: 0 }, uFar: { value: 0 }, KA: V(.865, .955, .60, 1.05), KB: V(.62, .52, .34, .19), KC: V(.66, 1.10, .50, 1.25), KD: V(.66, .08, .64, 0), uEye: { value: .86 }, uCM: { value: new THREE.Matrix3() }, uPc: V(1, 1, 0, 0), envT: { value: null }, uBox: V(0, 0, 1, 1), uClear: { value: 0 }, uTile: { value: 0 }, uPx: { value: 100 } };
  /* 2026-12-29 水滴的調整值。KA：圖的邊從哪裡開始化開、到哪裡、清晰度、表面反射；KB：深色邊（清水、有圖、位置、寬度）；KC：圖的暗面、亮面、邊緣變暗、聚光；KD：清水變成圖的快慢 */
  /* 2026-12-29 進場不卡：原本一支程式包辦四種樣子，光是交給顯示卡編譯就要兩秒多，而且排在最後。現在拆開：進場只要「清水」和「裝著圖」兩支（各 0.3 秒左右、和其他的一起先編），
     「清水變成圖」「點開」的等進場完、手停著的時候才在背景編。畫出來一模一樣 */
  const KIND = { clear: { CLEAR: 1 }, pic: { PIC: 1 }, both: { CLEAR: 1, PIC: 1 }, open: { PIC: 1, OPEN: 1 }, all: { CLEAR: 1, PIC: 1, OPEN: 1 } }, made = {}, kind = k => made[k] ||= (() => { const p = fullscreen(FS, u, { ...KIND[k], ...ENVD }); p.m.transparent = true; Object.assign(p.m, OVER); return p; })(), OVER = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
  kind("clear"); kind("pic"); const pick = b => kind(b.open > 0 || b.wet > 0 ? (b.clear > 0 ? "all" : "open") : b.clear >= 1 ? "clear" : b.clear > 0 ? "both" : "pic");

  /* 沿路的全景：照片（一張 webp）→ 走到哪裡就混成一張有縮圖的小圖。走動的時候才重畫（十一萬點，很輕） */
  const envRT = new THREE.WebGLRenderTarget(ENV_N, ENV_N, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }), envU = { s: { value: none }, uA: V(0, 0), uB: V(0, 0), uM: { value: 0 }, uHave: { value: 0 }, uSkU: u.uSkU, uSkL: u.uSkL }, envPass = fullscreen(ENV, envU, ENVD); u.envT.value = envRT.texture; let envAt = -9;
  const ready = (async () => { const u = new URL("../valley/drop-env.webp", import.meta.url).href, r = await window.__VAL__?.[u] || await fetch(u, { priority: "high" }); if (!r.ok) throw new Error(r.status); const t = new THREE.Texture(await createImageBitmap(await r.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" })); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; await feed(renderer, t, breathe); envU.s.value = t; envU.uHave.value = 1; envAt = -9; })().catch(e => console.warn("水滴的全景沒有載到：", e.message));
  function around(q = 0) { if (Math.abs(q - envAt) < .004) return; envAt = q; let i = 0; while (i < PLACES.length - 2 && q > PLACES[i + 1]) i++; const m = Math.min(1, Math.max(0, (q - PLACES[i]) / (PLACES[i + 1] - PLACES[i]))); envU.uA.value.set(i % 3, i / 3 | 0); envU.uB.value.set((i + 1) % 3, (i + 1) / 3 | 0); envU.uM.value = m * m * (3 - 2 * m); envPass.draw(renderer, envRT); renderer.setRenderTarget(null); }

  /* 失焦的那一顆先畫在這裡 */
  const side = tier === "low" ? 256 : tier === "mid" ? 512 : 1024, tile = new THREE.WebGLRenderTarget(side, side, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const bu = { s: { value: tile.texture }, dT: f.dT, uPr: f.uPr, uNF: f.uNF, uUp: f.uUp, uBox: V(0, 0, 1, 1), uRad: V(0, 0), uSz: u.uSz, uDist: { value: 0 }, uA: { value: 1 }, uTurn: { value: 0 }, uLim: { value: 1 } }, bokeh = fullscreen(BLUR, bu, { TAPS: tier === "high" ? 64 : tier === "mid" ? 36 : 22 }); bokeh.m.transparent = true; Object.assign(bokeh.m, { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  /* 弱顯示卡：很糊的那幾顆先在一半大的圖上化開，再放大蓋上去（本來就是糊的，看不出來），省四分之三 */
  const half = tier === "high" ? null : new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), lay = half && fullscreen(`precision highp float; in vec2 v; out vec4 C; uniform sampler2D s; void main(){ vec4 c=textureLod(s,v,0.); if(c.a<.002) discard; C=vec4(c.rgb+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.*c.a,c.a); }`, { s: { value: half.texture } }); if (lay) { lay.m.transparent = true; Object.assign(lay.m, OVER); }
  /* 倒影和下面那一排用的小圖：十二格拼成一張（最多十二站） */
  const sheet = document.createElement("canvas"); sheet.width = 1024; sheet.height = 768; const cx = sheet.getContext("2d", { willReadFrequently: true }); cx.imageSmoothingQuality = "high"; cx.fillStyle = "#1a4468"; cx.fillRect(0, 0, 1024, 768); const atlas = new THREE.CanvasTexture(sheet); atlas.flipY = false; atlas.colorSpace = THREE.NoColorSpace; atlas.generateMipmaps = true; atlas.minFilter = THREE.LinearMipmapLinearFilter; 
  function stamp(i, img, focus, zoom = .94) { const w = img.width, h = img.height, s = Math.min(w, h) * zoom, x = clamp(focus[0] * w - s / 2, 0, w - s), y = clamp((1 - focus[1]) * h - s / 2, 0, h - s); cx.drawImage(img, x, y, s, s, (i % 4) * 256, (i / 4 | 0) * 256, 256, 256); atlas.needsUpdate = true; return [sheet, (i % 4) * 256, (i / 4 | 0) * 256, 256]; }
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), c = new THREE.Vector3(), keep = new THREE.Vector4(), look = new THREE.Matrix4(), turn = new THREE.Matrix4(), quat = new THREE.Quaternion(), O = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0); let W = 4, H = 4;

  /* 一顆：b = {x y z r tex map focus zoom look open wet a}；回傳畫面上的位置（給文字、點擊用） */
  function project(cam, b, o = {}) { c.set(b.x, b.y, b.z).applyMatrix4(cam.matrixWorldInverse); return spot(cam, b.r, c.x, c.y, c.z, o); }
  function spot(cam, r, x, y, zz, o = {}) { c.set(x, y, zz); const e = cam.projectionMatrix.elements, z = -c.z, D = c.length(); o.cx = c.x; o.cy = c.y; o.cz = c.z; o.d = D; if (z < .02 && D > r * 1.02) { o.on = false; return o; }
    o.x = (e[0] * c.x / z - e[8]) * .5 + .5; o.y = (e[5] * c.y / z - e[9]) * .5 + .5; const k = Math.min(.985, r / Math.max(D, 1e-3)); o.r = D > r * 1.02 ? k / Math.sqrt(1 - k * k) * e[5] * .5 : 9; const q = o.r * H / W; o.on = o.x + q > -.01 && o.x - q < 1.01 && o.y + o.r > -.01 && o.y - o.r < 1.01; return o; }     /* 永遠是正圓：球用「正對著看」的角度畫，不會因為在畫面旁邊被拉扁 */
  function draw(cam, b, o) { if (!o.on || !b.tex && !(b.clear >= 1) || b.a <= 0) return; const r = renderer, e = cam.projectionMatrix.elements; u.pic.value = b.tex || none; u.uClear.value = b.clear || 0; u.uPx.value = o.r * 900; u.map.value = b.map || flatMap; u.uBc.value.set(0, 0, -o.d, b.r); u.uPj.value.set(1 / e[0], 1 / e[5], 1 - 2 * o.x, 1 - 2 * o.y); look.lookAt(O, c.set(o.cx, o.cy, o.cz).applyQuaternion(cam.quaternion), Y); u.uVR.value.setFromMatrix4(look); u.uEye.value = cam.position.y; u.uPc.value.set(1 / e[0], 1 / e[5], -e[8], -e[9]); u.uCM.value.setFromMatrix4(turn.makeRotationFromQuaternion(quat.copy(cam.quaternion).invert()).multiply(look)); { const A = b.aspect || 1.7778, z = (b.zoom || .94) * Math.min(1, A), hx = Math.min(.5, z / A / 2), hy = z / 2; u.uFit.value.set(clamp(b.focus[0], hx, 1 - hx), clamp(b.focus[1], hy, 1 - hy), z, A); }   /* 圓不超出圖的邊；直的圖用寬度算 */
     u.uK.value.set(b.open || 0, b.wet || 0, b.a ?? 1, Math.max(2, o.r * H)); u.uLook.value.set(b.look?.[0] || 0, b.look?.[1] || 0); u.uSeed.value = b.i * 1.7; { const A = b.aspect || 1.7778, f = A * H / W * .975; u.uFl.value.set(.975, b.tex?.image?.height || 1080, 0, A < 1 && f < .975 ? clamp(b.focus[1], f / 2, 1 - f / 2) - .5 : 0); }   /* 直的圖放在比較寬的畫面（平板）：上下會切掉，留住重點那一段 */
     u.uLive.value = b.live ?? 1; const blur = far(b, o);      /* 點：和畫布同一種點 */ u.uSoft.value = blur; u.uAir.value = b.air || 0; u.uFar.value = b.bead ? 0 : clamp((o.d - 4.8) / 2.4, 0, 1) * clamp((blur / Math.max(1, o.r * H) - .06) / .10, 0, 1);
    if (blur >= Math.max(.8, (2.04 * o.r * H / side - 1) * 1.2 + .8) && !(b.open > 0) && !(b.wet > 0) && o.d > b.r * 1.3) return soft(b, o, blur);
    const p = r.getPixelRatio(), wet = b.wet || 0, R = o.r * 1.01 + (wet > 0 ? .12 : .006) + blur / H, full = wet >= 1 || o.d < b.r * 1.3, x0 = full ? 0 : Math.max(0, Math.floor(o.x * W - R * H)), x1 = full ? W : Math.min(W, Math.ceil(o.x * W + R * H)), y0 = full ? 0 : Math.max(0, Math.floor((o.y - R) * H)), y1 = full ? H : Math.min(H, Math.ceil((o.y + R) * H)); if (x1 <= x0 || y1 <= y0) return;
    const ac = r.autoClear, st = r.getScissorTest(); r.autoClear = false; r.getScissor(keep); r.setScissor(x0 / p, y0 / p, (x1 - x0) / p, (y1 - y0) / p); r.setScissorTest(true); pick(b).draw(r, null); r.setScissorTest(st); r.setScissor(keep); r.autoClear = ac; }
  /* 失焦的一顆：小圖剛好框住它，再照光圈化開蓋回畫面。小圖的一點不會比畫面的一點還細，遠的小水滴只要幾十點 */
  function soft(b, o, blur) {
    const r = renderer, e = o.r * 1.02 + 2 / H, bx = o.x - e * H / W, by = o.y - e, bw = 2 * e * H / W, bh = 2 * e, n = Math.max(24, Math.min(side, Math.ceil(2 * e * H * Math.min(1, 6.5 / blur)))), k = blur / H;
    u.uSoft.value = 0; u.uTile.value = 1; u.uBox.value.set(bx, by, bw, bh); u.uK.value.z = 1; u.uK.value.w = Math.max(2, o.r / e * n / 2);
    tile.viewport.set(0, 0, n, n); tile.scissor.set(0, 0, n + 1, n + 1); /* 多清一格（2027-01-01）：化開的時候右邊和上面會多讀到一格，留著上一顆的畫面就是一圈方框細線 */ tile.scissorTest = true; const old = r.autoClear; r.autoClear = true; r.getClearColor(cc); const ca = r.getClearAlpha(); r.setClearColor(0, 0); pick(b).draw(r, tile); r.setClearColor(cc, ca); r.autoClear = false;
    u.uTile.value = 0; u.uBox.value.set(0, 0, 1, 1);
    /* 小圖只用了左下角 n×n 那一塊 */
    const q = n / side; bu.uLim.value = q; bu.uBox.value.set(bx, by, bw / q, bh / q); bu.uRad.value.set(k / bh * q, k / bh * q); bu.uDist.value = o.d > b.r * 2.2 ? o.d : 0; bu.uA.value = b.a ?? 1; bu.uTurn.value = b.i * 1.3;
    const p = r.getPixelRatio(), x0 = Math.max(0, Math.floor((bx - k * H / W) * W) - 1), x1 = Math.min(W, Math.ceil((bx + bw + k * H / W) * W) + 1), y0 = Math.max(0, Math.floor((by - k) * H) - 1), y1 = Math.min(H, Math.ceil((by + bh + k) * H) + 1);
    if (x1 > x0 && y1 > y0) { const st = r.getScissorTest(); r.getScissor(keep); r.setScissor(x0 / p, y0 / p, (x1 - x0) / p, (y1 - y0) / p); if (half && blur > 5) { const hx = Math.max(0, (x0 >> 1) - 2), hy = Math.max(0, (y0 >> 1) - 2);      /* 多清兩格:放大的時候會讀到框外面一格,留著上一顆的畫面就是一條細線 */  half.scissorTest = true; half.scissor.set(hx, hy, (x1 + 7 >> 1) - hx, (y1 + 7 >> 1) - hy); r.autoClear = true; r.getClearColor(cc); const ca = r.getClearAlpha(); r.setClearColor(0, 0); bokeh.draw(r, half); r.setClearColor(cc, ca); r.autoClear = false; r.setScissorTest(true); lay.draw(r, null); } else { r.setScissorTest(true); bokeh.draw(r, null); } r.setScissorTest(st); r.setScissor(keep); } r.autoClear = old;
  }
  const cc = new THREE.Color();
  /* 焦點後面那幾顆：再怎麼糊也不超過自己的五分之一，看得出是一顆有顏色的水滴，不是一團灰 */
  function far(b, o) { const k = b.blur || 0, m = Math.max(.8, o.r * H * .2); return b.bead || o.d < 4.6 || k <= m ? k : k + (m - k) * Math.min(1, (o.d - 4.6) / 1.2); }
  return { u, kind, bokeh, tile, panorama: [ENV_N, ENV_N / 2 - 8], ready, envPass, around, attach(valley) { u.uSunD.value = valley.U.uSunDir.value; }, sky(valley) { const g = (o, c, k = 1) => { const e = x => x * x / (1 - .84 * x * x) * k; o.value.setRGB(e(c.x ?? c.r), e(c.y ?? c.g), e(c.z ?? c.b)); }; g(u.uSkU, valley.U.uSkyUp.value); g(u.uSkL, valley.U.uSkyLow.value); }, atlas, stamp, project, spot, draw, none, size(w, h) { W = w; H = h; half?.setSize(w + 1 >> 1, h + 1 >> 1); u.uSz.value.set(w, h); }, time(t, q) { u.uT.value = t; around(q ?? 0); } };
}
