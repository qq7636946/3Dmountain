/* 峽谷新樣式：一塊完整的地形（2026-12-24）
   一張高度圖＋一張顏色圖；法線、影子、天光遮蔽在載入時由顯示卡算好，之後每格只查圖。
   地形分塊、遠近用不同密度（CDLOD），畫面裡大約 15–25 萬個三角形。
   座標：x 右、z 小＝遠方（海的方向）、水面 y＝0。 */
import * as THREE from "three";
import { createProps } from "./props.js";
import { createDrop } from "./drop.js";

export const SIZE = 256, HALF = 128;
const GLSL3 = THREE.GLSL3, V3 = THREE.Vector3;

/* ---------- 共用的著色片段 ---------- */
const COMMON = /* glsl */`
precision highp float; precision highp sampler2D;
const float SIZE=256., HALF=128.;
uniform float uHN;                       /* 高度圖一邊幾格 */
uniform sampler2D hT;
uniform float uRelief;
float side_(float x){ return mod(x+HALF,2.*SIZE)>SIZE?-1.:1.; }
vec2 fold(vec2 w){ return vec2(HALF-abs(mod(w.x+HALF,2.*SIZE)-SIZE),w.y); }           /* 左右超出的部分照鏡子延續 */
vec2 huv(vec2 w){ return ((fold(w)+HALF)/SIZE*(uHN-1.)+.5)/uHN; }
vec2 iuv(vec2 w){ return (fold(w)+HALF)/SIZE; }
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return .5*vn(p)+.27*vn(p*2.03+7.1)+.15*vn(p*4.1+3.7)+.08*vn(p*8.3+1.9); }`;

const LIGHT = /* glsl */`
uniform vec3 uCam, uSunDir, uSunWarm, uSunCool, uSkyUp, uSkyLow, uHaze, uGlow, uPoolC; uniform float uSun, uPool, uDay, uMist, uTime, uBlue, uFirst; uniform vec4 uPool2;
/* 陽光落在哪裡：跟著鏡頭焦點的一大片，加上慢慢飄的幾小片 */
float poolAt(vec2 w){
  vec2 q=w-uPoolC.xy; float n=fb(w*.045+vec2(uTime*.006,-uTime*.004))-.5, a=length(q*vec2(1.,1.18))/uPoolC.z+n*.9;
  float m=1.-smoothstep(.45,1.25,a);
  vec2 q2=w-uPool2.xy; m=max(m,uPool2.w*(1.-smoothstep(.45,1.25,length(q2)/uPool2.z+n*.9)));
  float dr=smoothstep(.60,.76,fb(w*.021+vec2(-uTime*.0045,uTime*.003)+4.2)); return max(m,dr*.55);
}
vec3 skyAt(vec3 d){
  float y=max(d.y,0.), s=max(dot(d,uSunDir),0.);
  vec3 c=mix(uSkyLow,uSkyUp,1.-exp(-y*3.4)); float low=exp(-y*7.);
  c=mix(c,uGlow,low*pow(s,3.)*.75); c+=uGlow*(1.-uFirst*.92)*(pow(s,18.)*.32*(1.-.55*uDay)+pow(s,220.)*.9+pow(s,2600.)*14.*(1.-.7*uDay)); return c;
}
vec3 hazeOn(vec3 col, vec3 P, out float a){
  vec3 v=P-uCam; float d=length(v); v/=max(d,1e-3); float hy=exp(-max(P.y,0.)*.16);
  float x=max(d-uFogNear,0.)*uFogK; a=1.-exp(-x*x*(.45+.55*hy)*uMist); vec3 h=mix(uHaze,uGlow,pow(max(dot(v,uSunDir),0.),5.)*.65*(1.-.6*uDay));
  return mix(col,h,a);
}`;
const FOGU = `uniform float uFogNear, uFogK;`;

/* ---------- 載入 ---------- */
async function gunzip(buf) {
  if (typeof DecompressionStream === "undefined") throw new Error("這個瀏覽器太舊，無法解開地形");
  return new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
}
export async function loadHeights(url, n, step, off) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + " " + r.status);
  const raw = await gunzip(await r.arrayBuffer()), M = n * n, q = new Int32Array(M), H = new Float32Array(M);
  for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o++) {
    const z = raw[o] << 8 | raw[M + o], v = z & 1 ? ~(z >> 1) : z >> 1;
    q[o] = v + (i ? j ? q[o - 1] + q[o - n] - q[o - n - 1] : q[o - 1] : j ? q[o - n] : 0); H[o] = q[o] * step - off;
  }
  return H;
}
const image = async (url, o) => { const r = await fetch(url); if (!r.ok) throw new Error(url + " " + r.status); return createImageBitmap(await r.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none", ...o }); };
function pic(bmp, { srgb = false, wrap = false, aniso = 8, mip = true } = {}) {
  const t = new THREE.Texture(bmp); t.flipY = false; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = aniso;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.premultiplyAlpha = false; t.needsUpdate = true; return t;
}

/* ---------- 全螢幕小工作：一塊一塊算，不卡畫面 ---------- */
const TRI = new THREE.BufferGeometry(); TRI.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const FSV = `in vec3 position; out vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
export function fullscreen(frag, uniforms, defines) {
  const m = new THREE.RawShaderMaterial({ glslVersion: GLSL3, vertexShader: FSV, fragmentShader: frag, uniforms, defines, depthTest: false, depthWrite: false }), mesh = new THREE.Mesh(TRI, m), scene = new THREE.Scene(); mesh.frustumCulled = false; scene.add(mesh);
  const cam = new THREE.Camera(); return { m, u: uniforms, draw(r, target) { r.setRenderTarget(target || null); r.render(scene, cam); } };
}

const NORMAL_FS = COMMON + /* glsl */`
in vec2 v; out vec4 C; uniform float uCrag;
float T(ivec2 p){ return texelFetch(hT,clamp(p,ivec2(0),ivec2(int(uHN)-1)),0).r; }
float bic(vec2 w){ vec2 g=(w+HALF)/SIZE*(uHN-1.), f=fract(g); ivec2 i=ivec2(floor(g)); vec4 X,Y; vec2 a=1.-f;
  X=vec4(a.x*a.x*a.x,4.-6.*f.x*f.x+3.*f.x*f.x*f.x,4.-6.*a.x*a.x+3.*a.x*a.x*a.x,f.x*f.x*f.x)/6.; Y=vec4(a.y*a.y*a.y,4.-6.*f.y*f.y+3.*f.y*f.y*f.y,4.-6.*a.y*a.y+3.*a.y*a.y*a.y,f.y*f.y*f.y)/6.;
  float s=0.; for(int j=0;j<4;j++) for(int k=0;k<4;k++) s+=X[k]*Y[j]*T(i+ivec2(k-1,j-1)); return s; }
/* 細小的沖蝕溝：沿著下坡方向的條紋，疊三層 */
float gully(vec2 p, vec2 dir){ vec2 ip=floor(p),fp=fract(p); float s=0.,wt=0.; for(int j=-1;j<=2;j++) for(int i=-1;i<=2;i++){ vec2 o=vec2(i,j), r=vec2(hash(ip+o),hash(ip+o+19.7)), d=fp-o-r*.9+.2; float w=exp(-dot(d,d)*2.1); s+=cos(dot(d,dir)*6.4+r.x*6.28)*w; wt+=w; } return s/wt; }
float full(vec2 w, vec2 dir, float k){ return bic(w)+k*(.105*gully(w*1.15,dir)+.055*gully(w*2.3+5.,dir)+.030*gully(w*4.6+9.,dir)+.05*(fb(w*2.4)-.5)); }
void main(){ vec2 w=v*SIZE-HALF; float e=.11; vec2 g0=vec2(bic(w+vec2(.3,0))-bic(w-vec2(.3,0)),bic(w+vec2(0,.3))-bic(w-vec2(0,.3)))/.6;
  float sl=length(g0), k=uCrag*smoothstep(.22,.85,sl); vec2 dir=sl>1e-4?vec2(-g0.y,g0.x)/sl:vec2(1,0);
  vec2 g=k>.004?vec2(full(w+vec2(e,0),dir,k)-full(w-vec2(e,0),dir,k),full(w+vec2(0,e),dir,k)-full(w-vec2(0,e),dir,k))/(2.*e):g0;
  vec3 n=normalize(vec3(-g.x,1.,-g.y)); C=vec4(n.xz*.5+.5,0.,1.); }`;

/* R 清晨的影子、G 白天的影子、B 天光能照進來多少 */
const SHADE_FS = COMMON + /* glsl */`
in vec2 v; out vec4 C; uniform vec4 uS1,uS2; /* 水平方向 x,z、仰角正切、柔邊 */
float hh(vec2 w){ return max(texture(hT,huv(w)).r,0.); }
float shade(vec2 w,float y,vec4 s){ float t=.10,k=1.; for(int i=0;i<84;i++){ vec2 q=w+s.xy*t; if(abs(q.y)>HALF) break; float d=y+t*s.z-hh(q); k=min(k,.5+d/(s.w*t+.05)); if(k<=0.||y+t*s.z>16.) break; t+=.09+t*.036; } return smoothstep(0.,1.,clamp(k,0.,1.)); }
void main(){ vec2 w=v*SIZE-HALF; float y=hh(w)+.03; float a=0.; for(int i=0;i<10;i++){ float an=(float(i)+.5*hash(w*3.1))*.62832; vec2 d=vec2(cos(an),sin(an)); float m=0.,t=.22; for(int j=0;j<9;j++){ m=max(m,(hh(w+d*t)-y)/t); t*=1.62; } a+=1.-m/sqrt(1.+m*m); }
  C=vec4(shade(w,y,uS1),shade(w,y,uS2),a/10.,1.); }`;

/* ---------- 地面 ---------- */
const LAND_VS = COMMON + /* glsl */`
in vec3 position; in vec4 aTile; uniform mat4 projectionMatrix, viewMatrix; uniform vec3 uCam; uniform float uRange[8], uP; out vec3 vP;
float H(vec2 w){ return texture(hT,huv(w)).r; }
void main(){ vec2 g=position.xy; vec2 w=aTile.xy+g*aTile.z; float h=H(w); int l=int(aTile.w); float r=uRange[l], d=distance(uCam,vec3(w.x,h*uRelief,w.y)), k=l==0?0.:clamp((d/r-.62)/.33,0.,1.);
  vec2 f=fract(g*uP*.5)*2./uP; w-=f*aTile.z*k; h=mix(h,H(w),k>0.?1.:0.); vP=vec3(w.x,h*uRelief,w.y); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;

const LAND_FS = COMMON + FOGU + LIGHT + /* glsl */`
in vec3 vP; out vec4 C; uniform sampler2D colT,nrmT,shT,maskT,rockT,grassT; uniform float uRock,uGreen,uSat,uDetail,uRingA; uniform vec4 uRing; uniform vec3 uRingC;
void main(){
  vec2 u=iuv(vP.xz); vec3 alb=texture(colT,u).rgb, sh=texture(shT,u).rgb, mk=texture(maskT,u).rgb; vec2 nn=texture(nrmT,u).xy*2.-1.; nn.x*=side_(vP.x); float d=distance(uCam,vP), rock=mk.r;
  vec3 N=vec3(nn.x*uRelief,sqrt(max(.02,1.-dot(nn,nn))),nn.y*uRelief); N=normalize(N);
  float nr=uDetail*(1.-smoothstep(26.,92.,d));
  if(nr>.01){ /* 近看才有的岩石與草的細紋 */
    float sz=vP.y; vec2 px=vec2(vP.z,sz),pz=vec2(vP.x,sz); vec3 w3=pow(abs(N),vec3(3.)); w3/=w3.x+w3.y+w3.z; float s1=.31,s2=1.13;
    vec3 ra=texture(rockT,px*s1).rgb*w3.x+texture(rockT,pz*s1).rgb*w3.z+texture(rockT,vP.xz*s1).rgb*w3.y, rb=texture(rockT,px.yx*s2+.3).rgb*w3.x+texture(rockT,pz.yx*s2+.3).rgb*w3.z+texture(rockT,vP.zx*s2).rgb*w3.y, ga=texture(grassT,vP.xz*.42).rgb, gb=texture(grassT,vP.zx*1.37).rgb;
    float close=1.-smoothstep(10.,40.,d); vec3 dr=(ra-.5)+(rb-.5)*close, dg=(ga-.5)+(gb-.5)*close, dd=mix(dg,dr,rock); alb*=clamp(1.+dd.r*nr*mix(1.5,1.9,rock),.3,2.);
    vec2 b=dd.gb*nr*mix(.55,1.05,rock); N=normalize(N+vec3(b.x,0.,b.y));
  }
  vec3 mv=texture(grassT,vP.xz*.0171+.37).rgb, mw=texture(grassT,vP.zx*.071).rgb; float mk2=clamp((mv.r-.5)*2.6+(mw.r-.5)*1.5,-1.,1.)*(1.-rock); alb*=1.+mk2*.42; alb=mix(alb,alb*vec3(.74,.98,.86),(1.-rock)*.62);
  float lum=dot(alb,vec3(.3,.59,.11)); alb=mix(vec3(lum),alb,uSat); vec3 cool=vec3(lum)*vec3(.52,.86,1.06)+alb*vec3(.18,.24,.34); alb=mix(alb,mix(cool,alb*vec3(.90,.97,1.10),rock*.85),uBlue*.72);
  alb*=mix(uGreen,uRock,rock);
  float under=smoothstep(.02,-.25,vP.y), pool=poolAt(vP.xz), ndl=max(dot(N,uSunDir),0.), s=mix(sh.r,sh.g,uDay);
  vec3 sunC=mix(uSunCool,uSunWarm,pool)*mix(1.-uPool*.86,1.18,pool)*uSun; float hem=N.y*.5+.5;
  vec3 amb=mix(uSkyLow*.20,uSkyUp*.50,hem)*(.25+.75*sh.b)*mix(1.-uPool*.46,1.,pool); vec3 bounce=uSunWarm*.055*(1.-hem)*pool*uSun;
  vec3 col=alb*(sunC*ndl*s*2.9+amb+bounce);
  /* 逆光時山稜邊緣的一層薄光 */
  vec3 V=normalize(uCam-vP); float rim=pow(1.-max(dot(N,V),0.),3.)*pow(max(dot(-V,uSunDir),0.),4.); col+=uGlow*rim*.35*s*(1.-uDay);
  if(uRingA>.002){ float r=length(vP.xz-uRing.xy)-uRing.z, fw=max(fwidth(r),1e-4); float an=atan(vP.z-uRing.y,vP.x-uRing.x)/6.28318+.5, on=smoothstep(uRing.w,uRing.w-.02,fract(an+.25)); col=mix(col,uRingC,on*uRingA*(1.-smoothstep(.6,1.6,abs(r)/fw/1.1))*.95); col+=uRingC*.05*uRingA*on*exp(-abs(r)*2.2); }
  col*=mix(vec3(1.),vec3(.45,.62,.70),under); float a; col=hazeOn(col,vP,a); C=vec4(col,d);
}`;

/* ---------- 水 ---------- */
const WATER_VS = COMMON + /* glsl */`in vec3 position; uniform mat4 projectionMatrix, viewMatrix; out vec3 vP; void main(){ vP=vec3(position.x,0.,position.z); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
const WATER_FS = COMMON + FOGU + LIGHT + /* glsl */`
in vec3 vP; out vec4 C; uniform sampler2D ripT,rivT,colT,shT; uniform float uRiver,uSteps,uFocusId; uniform vec3 uDeep,uShallow,uFlowC; uniform vec4 uFlow, uDropP, uTrail;
void main(){
  vec2 w=vP.xz; bool in_=abs(w.y)<HALF-.2&&abs(w.x)<HALF*3.; float dep=in_?-texture(hT,huv(w)).r:3.2; if(in_&&w.y<-105.) dep=mix(dep,3.2,smoothstep(-105.,-126.,w.y)); if(dep<=0.) discard;
  float d=distance(uCam,vP); vec3 V=(uCam-vP)/d; vec4 rv=in_?texture(rivT,iuv(w)):vec4(0.); float id=in_?texelFetch(rivT,ivec2(iuv(w)*vec2(textureSize(rivT,0))),0).b*255.:255.;
  float t=uTime; vec2 r1=texture(ripT,w*.115+vec2(t*.012,-t*.019)).rg-.5, r2=texture(ripT,w.yx*.37+vec2(-t*.031,t*.022)).rg-.5, r3=texture(ripT,w*.026+vec2(t*.003,t*.004)).rg-.5; float far=1.-smoothstep(30.,170.,d), fp=max(length(dFdx(w)),length(dFdy(w))), near=max(1.-smoothstep(9.,46.,d),(1.-smoothstep(5.,13.,uCam.y))*far)/(1.+fp*fp*9.);
  vec3 N=normalize(vec3((r1*.55+r2*.5)*near*.42+r3*mix(.045,.17,near),1.).xzy);
  if(uDropP.w>.001){ vec2 dq=w-uDropP.xy; float ql=length(dq), q=ql/uDropP.z; N=normalize(N+vec3(dq.x,0.,dq.y)/max(ql,.01)*sin(q*3.1-t*4.2)*exp(-q*.34)*smoothstep(.7,1.6,q)*.30*uDropP.w); } /* 水滴腳下的漣漪 */ vec3 R=reflect(-V,N); R.y=abs(R.y); float F=.022+.978*pow(1.-max(dot(N,V),0.),5.);
  vec3 ref=skyAt(R);
  if(in_&&F>.05&&uSteps>.5){ /* 岸邊山的倒影：順著反射方向在高度圖上走幾步 */
    vec3 q=vP; float s=.35; for(int i=0;i<18;i++){ if(float(i)>=uSteps) break; q+=R*s; s*=1.28; if(abs(q.z)>HALF) break; float h=texture(hT,huv(q.xz)).r*uRelief; if(h>q.y){ float k=mix(textureLod(shT,iuv(q.xz),2.).r,textureLod(shT,iuv(q.xz),2.).g,uDay); vec3 m=textureLod(colT,iuv(q.xz),2.).rgb*(uSunCool*uSun*k*.9+uSkyUp*.42); float a; ref=mix(hazeOn(m,q,a),ref,.12); break; } } }
  float ab=1.-exp(-dep*1.75), pool=in_?poolAt(w):.35; vec3 body=mix(uShallow,uDeep,1.-exp(-dep*1.1))*mix(1.-uPool*.45,1.,pool); vec3 col=mix(body,ref,F);
  float s=in_?mix(texture(shT,iuv(w)).r,texture(shT,iuv(w)).g,uDay):1.; float spec=pow(max(dot(R,uSunDir),0.),mix(90.,340.,far)/(1.+fp*2.5)); col+=mix(uSunCool,uSunWarm,pool)*spec*s*uSun*mix(2.2,5.,far)*(1.-uFirst)/(1.+fp*1.2);
  /* 往湖裡流的光：兩層不同速度的細長光紋 */
  if(in_&&id<220.){ float L=rv.r*140., side=(rv.g-.5)*2.; float a=texture(ripT,vec2(L*.05-t*.045,side*.16+id*.013)).b, b=texture(ripT,vec2(L*.021-t*.028,side*.09+.4+id*.021)).g; float st=smoothstep(.50,.86,a*.55+b*.55)*(1.-smoothstep(.35,1.,abs(side)));
    float pul=exp(-pow(fract(rv.r*1.6-t*.055+id*.004)-.5,2.)*26.); float on=abs(id-uFocusId)<30.?1.:uFlow.y; float end_=(1.-smoothstep(.86,.975,rv.r))*smoothstep(0.,.05,rv.r); col+=uFlowC*(st*.30+pul*exp(-side*side*6.)*.20)*uRiver*uFlow.x*on*end_*(.35+.65*ab); }
  if(in_&&abs(id-uTrail.x)<8.){ float bk=(uTrail.y-rv.r)*sign(uTrail.z), sd=(rv.g-.5)*2.; col+=uFlowC*smoothstep(0.,.012,bk)*exp(-bk/abs(uTrail.z))*exp(-sd*sd*4.)*uTrail.w*uRiver*(.26+.16*texture(ripT,vec2(rv.r*9.-t*.1,sd*.2)).b); } /* 水滴後面的光 */
  float foam=exp(-dep*22.)*smoothstep(.42,.62,texture(ripT,w*.32+vec2(t*.02,0.)).b); col=mix(col,vec3(.62,.72,.74)*(uSkyUp+uSunCool*s*uSun),foam*.22);
  float h; col=hazeOn(col,vP,h); float al=clamp(ab*1.05+F+foam*.3,0.,1.)*smoothstep(0.,.05,dep); al=max(al,h); C=vec4(col*al,al);
}`;

/* ---------- 天空 ---------- */
const SKY_VS = `in vec3 position; out vec2 v; void main(){ v=position.xy; gl_Position=vec4(position.xy,.999999,1.); }`;
const SKY_FS = COMMON + FOGU + LIGHT + /* glsl */`in vec2 v; out vec4 C; uniform mat4 uInv; void main(){ vec4 a=uInv*vec4(v,1.,1.); vec3 d=normalize(a.xyz/a.w-uCam); vec3 c=skyAt(vec3(d.x,max(d.y,0.),d.z)); float k=exp(-max(d.y,0.)*26.); c=mix(c,mix(uHaze,uGlow,pow(max(dot(d,uSunDir),0.),5.)*.65*(1.-.6*uDay)),k*min(1.,uMist*1.2)); C=vec4(c,400.); }`;

/* ---------- 躺在地上的名字 ---------- */
const NAME_VS = `in vec3 position; in vec2 uv; uniform mat4 projectionMatrix, viewMatrix; uniform float uRelief,uLift; out vec2 vU; out vec3 vP; void main(){ vU=uv; vP=vec3(position.x,position.y*uRelief+uLift,position.z); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
const NAME_FS = `precision highp float; in vec2 vU; in vec3 vP; out vec4 C; uniform sampler2D map; uniform float uA,uIn; uniform vec3 uTint,uCam; void main(){ vec4 t=texture(map,vU); float w=smoothstep(0.,.35,uIn*1.35-vU.x*.35), a=t.g*uA*w, k=t.r*uA*w*.62; if(a+k<.004) discard; C=vec4(uTint*a,max(a,k)); }`;

/* ========================================================================================= */
export async function createLand({ renderer, base = "canyon-map/land/", tier = "high", onLoad = () => {} }) {
  const gl = renderer.getContext(), low = tier === "low", mid = tier === "mid";
  const cfg = low ? { n: 513, col: 2048, nrm: 1024, sh: 1024, baseR: 17, steps: 0 } : mid ? { n: 1025, col: 2048, nrm: 2048, sh: 1024, baseR: 22, steps: 10 } : { n: 2049, col: 4096, nrm: 4096, sh: 2048, baseR: 30, steps: 16 };
  const maxT = renderer.capabilities.maxTextureSize; cfg.nrm = Math.min(cfg.nrm, maxT); cfg.col = Math.min(cfg.col, maxT);
  let got = 0; const parts = 7, tick = x => { got++; onLoad(got / (parts + 2)); return x; };
  const info = await (await fetch(base + "land.json")).json();
  const [H, cB, mB, rB, rockB, grassB, ripB] = await Promise.all([
    loadHeights(base + `height-${cfg.n}.bin`, cfg.n, info.step, info.offset).then(tick), image(base + `color-${cfg.col}.webp`).then(tick), image(base + "mask-1024.webp").then(tick), image(base + "river-1024.png").then(tick),
    image(base + "detail-rock.webp").then(tick), image(base + "detail-grass.webp").then(tick), image(base + "ripple-512.webp").then(tick)]);
  const N = cfg.n, fl = gl.getExtension("OES_texture_float_linear");
  let hT; if (fl) hT = new THREE.DataTexture(H, N, N, THREE.RedFormat, THREE.FloatType); else { const h16 = new Uint16Array(H.length); for (let i = 0; i < H.length; i++) h16[i] = THREE.DataUtils.toHalfFloat(H[i]); hT = new THREE.DataTexture(h16, N, N, THREE.RedFormat, THREE.HalfFloatType); }
  hT.minFilter = hT.magFilter = THREE.LinearFilter; hT.generateMipmaps = false; hT.needsUpdate = true;
  const an = Math.min(low ? 4 : 8, renderer.capabilities.getMaxAnisotropy()), colT = pic(cB, { srgb: true, aniso: an }), maskT = pic(mB, { aniso: 4 }), rivT = pic(rB, { mip: false }), rockT = pic(rockB, { wrap: true, aniso: 4 }), grassT = pic(grassB, { wrap: true, aniso: 4 }), ripT = pic(ripB, { wrap: true, aniso: 4 });

  /* 查高度（CPU）：放名字、鏡頭避山、圓點位置 */
  const heightAt = (x, z) => { let u = (x + HALF) / SIZE * (N - 1), v = (z + HALF) / SIZE * (N - 1); u = Math.min(N - 1.001, Math.max(0, u)); v = Math.min(N - 1.001, Math.max(0, v)); const i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * N + i; return (H[o] * (1 - a) + H[o + 1] * a) * (1 - b) + (H[o + N] * (1 - a) + H[o + N + 1] * a) * b; };
  const softHeight = (x, z, r = 3) => { let s = 0, w = 0, m = 0; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const h = Math.max(0, heightAt(x + i * r / 3, z + j * r / 3)), k = Math.exp(-(i * i + j * j) * .22); s += h * k; w += k; m = Math.max(m, h * k); } return Math.max(s / w, 0); };

  /* 共用的數值 */
  const U = { hT: { value: hT }, uHN: { value: N }, uRelief: { value: 1 }, uCam: { value: new V3() }, uSunDir: { value: new V3(0, .3, -1).normalize() }, uSunWarm: { value: new THREE.Color(1, .8, .5) }, uSunCool: { value: new THREE.Color(.8, .86, .95) }, uSkyUp: { value: new THREE.Color(.35, .48, .62) }, uSkyLow: { value: new THREE.Color(.75, .78, .78) },
    uHaze: { value: new THREE.Color(.6, .66, .7) }, uGlow: { value: new THREE.Color(1, .82, .58) }, uPoolC: { value: new V3(0, 0, 34) }, uPool2: { value: new THREE.Vector4(0, 0, 20, 0) }, uSun: { value: 1 }, uPool: { value: .6 }, uDay: { value: 1 }, uMist: { value: .5 }, uTime: { value: 0 }, uBlue: { value: .5 }, uFirst: { value: 0 }, uFogNear: { value: 20 }, uFogK: { value: .006 },
    uRock: { value: 1 }, uGreen: { value: 1 }, uSat: { value: 1 }, uDetail: { value: 1 }, uRiver: { value: 1 } };
  const pickU = (...k) => Object.fromEntries(k.map(n => [n, U[n]])), LU = pickU("hT", "uHN", "uRelief", "uCam", "uSunDir", "uSunWarm", "uSunCool", "uSkyUp", "uSkyLow", "uHaze", "uGlow", "uPoolC", "uPool2", "uSun", "uPool", "uDay", "uMist", "uTime", "uBlue", "uFirst", "uFogNear", "uFogK");

  /* 載入時算一次：法線、影子 */
  const rt = (n, o) => new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, stencilBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: an, colorSpace: THREE.NoColorSpace, ...o });
  const nrmRT = rt(cfg.nrm, { format: THREE.RGFormat }), shRT = rt(cfg.sh, {}), autoMip = (t, v) => { t.texture.generateMipmaps = v; };
  const nPass = fullscreen(NORMAL_FS, { hT: U.hT, uHN: U.uHN, uRelief: { value: 1 }, uCrag: { value: 1 } }), sPass = fullscreen(SHADE_FS, { hT: U.hT, uHN: U.uHN, uRelief: { value: 1 }, uS1: { value: new THREE.Vector4() }, uS2: { value: new THREE.Vector4() } });
  const frame = () => new Promise(r => { let d = false; const f = () => { if (!d) { d = true; r(); } }; requestAnimationFrame(f); setTimeout(f, 60); });
  async function tiles(pass, target, rows, wait = true) { const n = target.width, h = Math.ceil(n / rows), ac = renderer.autoClear; renderer.autoClear = false; autoMip(target, false); target.scissorTest = true;
    for (let k = 0; k < rows; k++) { target.scissor.set(0, k * h, n, h); if (k === rows - 1) autoMip(target, true); const a = renderer.autoClear; renderer.autoClear = false; pass.draw(renderer, target); renderer.autoClear = a; renderer.setRenderTarget(null); if (wait) await frame(); }
    target.scissorTest = false; renderer.autoClear = ac; }
  const sunVec = (az, el, out) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return out.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };
  const dawn = new V3(), dayv = new V3(), sun = { dawnAz: 9, dawnEl: 9.5, az: -62, el: 27 }; let baking = null, again = false;
  function aim() { sunVec(sun.dawnAz, sun.dawnEl, dawn); sunVec(sun.az, sun.el, dayv); const p = (v, o, k) => { const l = Math.hypot(v.x, v.z); o.set(v.x / l, v.z / l, v.y / l, k); }; p(dawn, sPass.u.uS1.value, .10); p(dayv, sPass.u.uS2.value, .085); }
  async function bakeSun() { if (baking) { again = true; return baking; } baking = (async () => { do { again = false; aim(); await tiles(sPass, shRT, low ? 6 : 14); } while (again); baking = null; })(); return baking; }
  await tiles(nPass, nrmRT, low ? 2 : 8); onLoad(8 / 9); await bakeSun(); nPass.m.dispose(); onLoad(1);

  /* 地面分塊 */
  const P = 32, geo = new THREE.InstancedBufferGeometry(), vp = new Float32Array((P + 1) ** 2 * 3), ix = new Uint16Array(P * P * 6);
  for (let j = 0, o = 0; j <= P; j++) for (let i = 0; i <= P; i++) { vp[o++] = i / P; vp[o++] = j / P; vp[o++] = 0; }
  for (let j = 0, o = 0; j < P; j++) for (let i = 0; i < P; i++) { const a = j * (P + 1) + i, b = a + 1, c = a + P + 1, d = c + 1; if ((i + j) & 1) { ix[o++] = a; ix[o++] = c; ix[o++] = b; ix[o++] = b; ix[o++] = c; ix[o++] = d; } else { ix[o++] = a; ix[o++] = c; ix[o++] = d; ix[o++] = a; ix[o++] = d; ix[o++] = b; } }
  geo.setAttribute("position", new THREE.BufferAttribute(vp, 3)); geo.setIndex(new THREE.BufferAttribute(ix, 1)); const MAXI = 900, tileA = new THREE.InstancedBufferAttribute(new Float32Array(MAXI * 4), 4); tileA.setUsage(THREE.DynamicDrawUsage); geo.setAttribute("aTile", tileA);
  const LMAX = low ? 4 : 5, ranges = new Float32Array(8), white = new THREE.Color(1, 1, 1);
  const landU = { ...LU, ...pickU("uRock", "uGreen", "uSat", "uDetail"), colT: { value: colT }, nrmT: { value: nrmRT.texture }, shT: { value: shRT.texture }, maskT: { value: maskT }, rockT: { value: rockT }, grassT: { value: grassT }, uRange: { value: ranges }, uP: { value: P }, uRing: { value: new THREE.Vector4(0, 0, 6, 0) }, uRingA: { value: 0 }, uRingC: { value: new THREE.Color(.86, .95, 1) } };
  const landM = new THREE.RawShaderMaterial({ glslVersion: GLSL3, vertexShader: LAND_VS, fragmentShader: LAND_FS, uniforms: landU }), land = new THREE.Mesh(geo, landM); land.frustumCulled = false; land.name = "land";
  /* 每一格的高低（用來判斷看不看得到） */
  const Q = 32, lo = new Float32Array(Q * Q).fill(1e9), hi = new Float32Array(Q * Q).fill(-1e9); for (let j = 0; j < N; j += 2) for (let i = 0; i < N; i += 2) { const c = Math.min(Q - 1, i * Q / (N - 1) | 0) + Math.min(Q - 1, j * Q / (N - 1) | 0) * Q, h = H[j * N + i]; if (h < lo[c]) lo[c] = h; if (h > hi[c]) hi[c] = h; }
  const box = new THREE.Box3(), fr = new THREE.Frustum(), pm = new THREE.Matrix4(); let cnt = 0, cam3 = new V3(), rel = 1;
  function bounds(X, z, s) { const x = X >= HALF ? SIZE - X - s : X < -HALF ? -SIZE - X - s : X; const a = Math.max(0, ((x + HALF) / SIZE * Q) | 0), b = Math.max(0, ((z + HALF) / SIZE * Q) | 0), c = Math.min(Q - 1, Math.ceil((x + s + HALF) / SIZE * Q) - 1), d = Math.min(Q - 1, Math.ceil((z + s + HALF) / SIZE * Q) - 1); let l = 1e9, h = -1e9; for (let j = b; j <= d; j++) for (let i = a; i <= c; i++) { const o = j * Q + i; if (lo[o] < l) l = lo[o]; if (hi[o] > h) h = hi[o]; } box.min.set(X, l * rel - .1, z); box.max.set(X + s, h * rel + .1, z + s); }
  const put = (x, z, s, l) => { if (cnt < MAXI) { const o = cnt++ * 4, a = tileA.array; a[o] = x; a[o + 1] = z; a[o + 2] = s; a[o + 3] = l; } };
  function pickT(x, z, s, l) { bounds(x, z, s); const d = box.distanceToPoint(cam3); if (l > 0 && d > ranges[l]) return false; if (!fr.intersectsBox(box)) return true; const h = s / 2;
    if (l === LMAX || d > ranges[l + 1]) { put(x, z, h, l); put(x + h, z, h, l); put(x, z + h, h, l); put(x + h, z + h, h, l); return true; }
    for (let k = 0; k < 4; k++) { const cx = x + (k & 1) * h, cz = z + (k >> 1) * h; if (!pickT(cx, cz, h, l + 1)) put(cx, cz, h, l); } return true; }
  function cull(cam) { cam3.copy(cam.position); rel = U.uRelief.value; pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm); for (let l = 0; l <= LMAX; l++) ranges[l] = cfg.baseR * lodK * 2 ** (LMAX - l); cnt = 0; pickT(-HALF, -HALF, SIZE, 0); pickT(-HALF - SIZE, -HALF, SIZE, 0); pickT(HALF, -HALF, SIZE, 0); geo.instanceCount = cnt; tileA.clearUpdateRanges(); tileA.addUpdateRange(0, cnt * 4); tileA.needsUpdate = true; return cnt; }
  let lodK = 1;

  /* 水面：中間密、外面大片到天邊 */
  const wg = new THREE.PlaneGeometry(2400, 2400, 1, 1); wg.rotateX(-Math.PI / 2);
  const waterU = { ...LU, uRiver: U.uRiver, ripT: { value: ripT }, rivT: { value: rivT }, colT: { value: colT }, shT: { value: shRT.texture }, uSteps: { value: cfg.steps }, uDeep: { value: new THREE.Color("#08263a") }, uShallow: { value: new THREE.Color("#1b4a58") }, uFlowC: { value: new THREE.Color("#8fd8f0") }, uFlow: { value: new THREE.Vector4(1, 1, 0, 0) }, uFocusId: { value: -100 }, uDropP: { value: new THREE.Vector4(0, 0, .3, 0) }, uTrail: { value: new THREE.Vector4(-100, 0, .16, 0) } };
  const water = new THREE.Mesh(wg, new THREE.RawShaderMaterial({ glslVersion: GLSL3, vertexShader: WATER_VS, fragmentShader: WATER_FS, uniforms: waterU, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
  water.frustumCulled = false; water.renderOrder = 2; water.name = "water";
  const skyU = { ...LU, uInv: { value: new THREE.Matrix4() } }, sky = new THREE.Mesh(TRI, new THREE.RawShaderMaterial({ glslVersion: GLSL3, vertexShader: SKY_VS, fragmentShader: SKY_FS, uniforms: skyU, depthWrite: false, depthFunc: THREE.LessEqualDepth })); sky.frustumCulled = false; sky.renderOrder = 1; sky.name = "sky";
  const scene = new THREE.Scene(); scene.matrixWorldAutoUpdate = false; scene.add(land, sky, water);

  /* 名字：畫在小畫布上，鋪在地面的一條帶子 */
  const names = new Map();
  function addName({ id, en, zh, line, size = 3, tint = "#dff0f6", track = .34, lift = .35 }) {
    const c = document.createElement("canvas"), x = c.getContext("2d"), px = 104, pad = 40; const fe = `400 ${px}px "DM Sans","Noto Sans TC",sans-serif`, fz = `500 ${px * .46}px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif`;
    x.font = fe; x.letterSpacing = px * track + "px"; const wE = x.measureText(en).width - px * track; c.width = Math.min(2048, Math.ceil(wE + pad * 2)); c.height = zh ? 224 : 150; const k = (c.width - pad * 2) / wE; x.font = fe; x.letterSpacing = px * track + "px"; x.textBaseline = "alphabetic"; x.fillStyle = "#fff"; x.save(); x.scale(Math.min(1, k), 1); x.fillText(en, pad / Math.min(1, k), 112); x.restore();
    if (zh) { x.font = fz; x.letterSpacing = px * .26 + "px"; const wZ = x.measureText(zh).width - px * .26; x.fillText(zh, (c.width - wZ) / 2, 190); }
    const c2 = document.createElement("canvas"); c2.width = c.width; c2.height = c.height; const y = c2.getContext("2d"); y.fillStyle = "#000"; y.fillRect(0, 0, c.width, c.height); /* 紅＝柔邊、綠＝字 */
    const paint = (col, f, n) => { const q = document.createElement("canvas"); q.width = c.width; q.height = c.height; const z = q.getContext("2d"); z.drawImage(c, 0, 0); z.globalCompositeOperation = "source-in"; z.fillStyle = col; z.fillRect(0, 0, c.width, c.height); y.globalCompositeOperation = "lighter"; y.filter = f; for (let i = 0; i < n; i++) y.drawImage(q, 0, 0); y.filter = "none"; }; paint("#f00", "blur(15px)", 2); paint("#0f0", "none", 1);
    const t = new THREE.CanvasTexture(c2); t.anisotropy = an; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.flipY = false; t.colorSpace = THREE.NoColorSpace;
    /* line：[[x,z],[x,z],…] 從左到右；帶子沿著它彎 */
    const L = new THREE.CatmullRomCurve3(line.map(p => new V3(p[0], 0, p[1]))), len = size * c.width / px, sg = 48, rows = 6, pos = [], uv = [], id_ = [], total = L.getLength(), mid = .5, a0 = mid - len / total / 2;
    for (let i = 0; i <= sg; i++) { const f = i / sg, s = Math.min(1, Math.max(0, a0 + f * len / total)), p = L.getPointAt(s), g = L.getTangentAt(s); const nx = -g.z, nz = g.x, hh = size * c.height / px; for (let j = 0; j <= rows; j++) { const o = (j / rows - .5) * hh, X = p.x + nx * o, Z = p.z + nz * o; pos.push(X, softHeight(X, Z, 3.4), Z); uv.push(f, j / rows); } }
    for (let i = 0; i < sg; i++) for (let j = 0; j < rows; j++) { const a = i * (rows + 1) + j, b = a + rows + 1; id_.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id_);
    const m = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: GLSL3, vertexShader: NAME_VS, fragmentShader: NAME_FS, uniforms: { map: { value: t }, uA: { value: 0 }, uIn: { value: 1 }, uTint: { value: new THREE.Color(tint) }, uCam: U.uCam, uRelief: U.uRelief, uLift: { value: lift } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
    m.frustumCulled = false; m.renderOrder = 4; m.visible = false; scene.add(m); names.set(id, m); return m;
  }
  const setName = (id, a, k = 1) => { const m = names.get(id); if (!m) return; m.visible = a > .004; m.material.uniforms.uA.value = a; m.material.uniforms.uIn.value = k; };

  const S = { warm: .56, blue: .5, day: 1, mist: .55, first: 0 }, C = (h) => new THREE.Color(h), P0 = { dawn: { up: C("#5f7f9c"), low: C("#d9c3a4"), haze: C("#b9ab98"), glow: C("#ffcf93"), warm: C("#ffbd78"), cool: C("#c5c3c6") }, first: { up: C("#2b4a67"), low: C("#7d9bad"), haze: C("#567489"), glow: C("#a8c4d1"), warm: C("#a9bfcc"), cool: C("#8aa6ba") }, day: { up: C("#7d9db6"), low: C("#cfd9dc"), haze: C("#a3b4bd"), glow: C("#ffe6bd"), warm: C("#ffe0b2"), cool: C("#c9d6e2") } }, tmp = new THREE.Color();
  /* 白天與清晨之間、暖與冷之間 */
  function mood() { const d = S.day, w = S.warm, b = S.blue, set = (u, k, warmTo, coolTo, wa, ba) => { U[u].value.copy(P0.dawn[k]).lerp(P0.day[k], d).lerp(P0.first[k], S.first).lerp(tmp.set(warmTo), wa).lerp(tmp.set(coolTo), ba); };
    set("uSkyUp", "up", "#8c9aa0", "#5f8db4", w * .18, b * .45); set("uSkyLow", "low", "#ecd2a6", "#a9c8dc", w * .22, b * .30); set("uHaze", "haze", "#c9b48f", "#86a6bd", w * .16, b * .52); set("uGlow", "glow", "#ffc574", "#e3f0f7", w * .35, b * .22 * (1 - w * .5)); set("uSunWarm", "warm", "#ffb75c", "#eaf3f7", w * .55, Math.max(0, b - w) * .62); set("uSunCool", "cool", "#d6cbb6", "#a9c3d8", w * .16, b * .45);
    U.uDay.value = d; U.uMist.value = S.mist; U.uBlue.value = b; U.uFirst.value = S.first; U.uSunDir.value.copy(dawn).lerp(dayv, d); U.uSunDir.value.y -= .09 * S.first; U.uSunDir.value.normalize(); }
  mood();
  const props = createProps({ land: { scene, heightAt, U, landU }, tier, mask: mB, COMMON, LIGHT, FOGU, LU });
  const drop = createDrop({ land: { scene, info, U, landU, waterU, heightAt }, COMMON, LIGHT, FOGU, LU });
  const api = { props, drop, scene, U, info, heightAt, softHeight, addName, setName, names, sun, bakeSun, mood, state: S, cfg, landU, waterU, water, land, sky, get tiles() { return cnt; }, get triangles() { return cnt * P * P * 2; }, set lod(v) { lodK = v; },
    setRing(x, z, r, turn, a) { landU.uRing.value.set(x, z, r, turn); landU.uRingA.value = a; },
    update(cam, t) { U.uTime.value = t; U.uCam.value.copy(cam.position); skyU.uInv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); cull(cam); } };
  return api;
}
