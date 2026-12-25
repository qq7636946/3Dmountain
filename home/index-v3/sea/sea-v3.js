/* WHY 的海，第三版（2026-12-25）
   一支往下看的鏡頭（離正下方 24 度），沿著海岸往右飛。和前段最後一個鏡頭同一個角度、同一種海浪、同一個太陽。
   水：一個平面，三次讀圖。島：先用前段的地形工具做好、從這個鏡頭烘成一張圖（光、影子、岩層都在圖裡），再貼在一張粗的高低網格上，
   所以鏡頭走過去的時候崖頂比崖腳快，近的比遠的快。岸邊的淺灘、浪花、影子另外畫一小塊，只在島的周圍。
   中間那一排和點線路同速：圓照片躺在水裡不會滑。明暗、柔焦、文字後面要靜的地方都在頂點算，像素幾乎不用算。 */
import * as THREE from "three";
const HERE = import.meta.url, FILE = n => new URL("./" + n, HERE).href, RAD = Math.PI / 180;
const Q = (() => { try { return new URLSearchParams(location.search); } catch { return new URLSearchParams(); } })();
export const V3 = (() => { const on = Q.get("sea") !== "old"; return { on }; })();
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* 可以調的值；window.__SEA3__.dial 可以即時改 */
export const DIAL = { tilt: 24.2, fov: 42, wide: 90, off: [.0345, .0700, .1150], deep: 1, sculpt: 1.12, silk: .25, glit: .36, exp: .80, vig: .48, blue: .40, pool: .52, poolR: .34, dir: .13, shelf: .95, foam: .95, shade: .62, speed: 1, ribbon: .62, isle: 1 };

/* 島放在哪裡。s＝路上的位置（vw）、y＝螢幕高度 %、at＝路走到哪裡時對這個位置（q 0–1）、edge＝對齊島的上緣 t 或下緣 b、k 大小 */
const WIDE = [
  { n: "h", s: 3, y: 12.5, q: 0, edge: "b", k: .74 },
  { n: "c", s: 47, y: 19, q: 0, edge: "b", k: 1 },
  { n: "f", s: 83, y: 82, q: .2, edge: "t", k: .98 },
  { n: "a", s: 105, y: 14, q: .5, edge: "b", k: .68 },
  { n: "g", s: 139, y: 80, q: .86, edge: "t", k: 1.12 },
  { n: "b", s: 170, y: 17, q: 1, edge: "b", k: 1.0 },
];
const NARROW = [
  { n: "c", s: 6, y: 15, q: 0, edge: "b", k: .84 }, { n: "b", s: 104, y: 14, q: .3, edge: "b", k: .74 },
  { n: "g", s: 18, y: 90, q: 0, edge: "t", k: .90 }, { n: "f", s: 122, y: 91, q: .6, edge: "t", k: .78 }, { n: "h", s: 184, y: 13, q: .85, edge: "b", k: .74 },
];
const LIGHT = /* glsl */`
precision highp float;
uniform vec4 uCam;      // camera x, height, z, one over the aspect
uniform vec4 uAx;       // sin, cos of the tilt, focal length, bias of the soft edges
uniform vec4 uPool;     // centre of the sunlight (screen 0-1), radius, amount
uniform vec4 uLit;      // vignette, slope of the light towards the sun, all, -
vec4 view(vec3 p){ vec3 d=p-uCam.xyz; float ze=-d.y*uAx.y-d.z*uAx.x; return vec4(d.x*uAx.z*uCam.w,(d.y*uAx.x-d.z*uAx.y)*uAx.z,0.,ze); }
/* 光：左上亮、右下暗，加一塊柔的陽光；越靠邊越暗。k.x＝線性的光，k.y＝柔焦 */
vec2 lightAt(vec2 c){ vec2 u=c*.5; float v=1.-uLit.x*smoothstep(.34,.92,length(u*vec2(1.05,.98))); vec2 q=(c*.5+.5-uPool.xy)*vec2(1./max(uCam.w,.62),1.); float p=exp(-dot(q,q)/(uPool.z*uPool.z));
  float l=v*(1.+uLit.y*dot(u,vec2(-.80,.62))*2.)*mix(1.,.80+.62*p,uPool.w)*uLit.z; float e=abs(c.y); return vec2(l,uAx.w*smoothstep(.80,1.06,e)); }
`;
const TONE = /* glsl */`
vec3 grade(vec3 c,float bl){ c=clamp((c*(2.43*c+.03))/(c*(2.32*c+.62)+.14),0.,1.); float l=dot(c,vec3(.3,.59,.11)); c=mix(c,c*vec3(.93,.99,1.07)+vec3(0.,.004,.012)*(1.-l),bl); return pow(c,vec3(1./2.2)); }
`;
const SHOCK = /* glsl */`
uniform vec4 uShockA[2], uShockB[2]; uniform float uShockOn;
vec2 seaShock(vec2 p,out float lk,out float ck){ vec2 off=vec2(0.); lk=0.; ck=0.; const vec2 LI=vec2(-.62,.78);
  for(int i=0;i<2;i++){ vec4 A=uShockA[i]; if(A.w<=0.) continue; float lam=max(uShockB[i].x,.002); vec2 v=p-A.xy; float d=length(v), x=(d-A.z)/lam; if(x>1.||x<-7.) continue;
    vec2 di=v/max(d,1e-4); float env=smoothstep(.8,-.35,x)*exp(min(x,0.)*.32)*smoothstep(lam*.8,lam*3.,d), ph=6.2831853*x, h=sin(ph)*env, s=cos(ph)*env; off+=di*s*uShockB[i].y*A.w; lk+=dot(di,LI)*s*uShockB[i].w*A.w; ck+=pow(max(h,0.),4.)*uShockB[i].z*A.w; } return off; }
`;

/* ---------- 水 ---------- */
const WATER_VS = /* glsl */`in vec2 position; out vec3 vD; out vec4 vK; out vec2 vP; uniform vec4 uBox[4]; uniform vec4 uBoxA;
${"" /* LIGHT is put in front */}
float box(vec2 p,vec4 b){ vec2 d=max(max(b.xy-p,p-b.zw),0.); return 1.-smoothstep(0.,.13,length(d*vec2(1./uCam.w,1.))); }
void main(){ gl_Position=vec4(position,0.,1.); vec2 e=vec2(position.x/(uAx.z*uCam.w),position.y/uAx.z); vD=vec3(e.x,-uAx.y+e.y*uAx.x,-uAx.x-e.y*uAx.y); vec2 L=lightAt(position); vec2 s=vec2(position.x*.5+.5,.5-position.y*.5);
  float c=0.; for(int i=0;i<4;i++) c=max(c,box(s,uBox[i])*uBoxA[i]); vP=position*vec2(.5/uCam.w,.5);
  /* 太陽在水面的碎光只在左邊一片 */ vec3 V=normalize(-vD), H=normalize(V+vec3(-.616,.559,-.555)); float g=H.x*H.x+H.z*H.z; L.x*=1.-.15*c; vK=vec4(L,c,smoothstep(.27,.06,s.x+.05*sin(s.y*9.+1.))*smoothstep(-.1,.18,s.y)*(1.-.5*smoothstep(.75,1.05,s.y))); }`;
const WATER_FS = /* glsl */`
precision highp float; precision highp sampler2D;
in vec3 vD; in vec4 vK; in vec2 vP; out vec4 C; uniform vec4 uCam; uniform float uT,uL; uniform sampler2D seaT,foamT; uniform vec3 uOff; uniform vec4 uSea; // sculpt, silk, glitter, blue
${TONE}${SHOCK}
void main(){
  float t=uCam.y/-vD.y, lk=0., ck=0.; vec3 D=vD; vec2 w=uCam.xz+D.xz*t; if(uShockOn>.5){ vec2 o=seaShock(vP,lk,ck); w+=vec2(o.x,-o.y)*t*.84; }
  const mat2 A=mat2(.966,-.259,.259,.966), B=mat2(.940,.342,-.342,.940); float bi=vK.y;
  vec3 b=texture(seaT,A*w/223.+vec2(-.0012,.0052)*uT+.31,bi).rgb, c=texture(seaT,B*w/101.+vec2(.0011,.0083)*uT+.57,bi).rgb, a=texture(seaT,w/47.+vec2(.0016,.0150)*uT,bi).rgb;
  vec2 g=(a.rg-.5)*.34+((b.rg-.5)*A)*.38+((c.rg-.5)*B)*.44; float z=b.b*.6+c.b*.4, calm=vK.z;
  float sc=clamp(1.+uSea.x*(2.3*dot(g,vec2(.616,.555))+.5*g.y),.35,2.3), silk=(smoothstep(.34,.76,z)-.35)*uSea.y;
  vec3 col=uOff*1.27*mix(1.,sc,.75); col*=max(1.+2.6*min(silk,0.),.45); col+=vec3(.065,.143,.211)*max(silk,0.)*(1.-.45*calm)*1.25+vec3(.0040,.0074,.0112);
  /* 2026-12-25 太陽的反光：只用浪的斜面，柔的一片，沒有碎點，少讀兩次圖 */
  float gl=vK.w*uSea.z*(1.-.9*calm); if(gl>.004){ vec3 H=normalize(normalize(-D)+vec3(-.616,.559,-.555)); float c2=max(dot(normalize(vec3(-g.x*.9,1.,-g.y*.9)),H),0.); c2*=c2; col+=vec3(.80,1.,1.16)*gl*.17*exp(-(1.-c2)/(c2*.075)); }
  col*=vK.x*(1.+lk); col+=vec3(.06,.10,.13)*ck; col=grade(col,uSea.w); float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5; C=vec4(col+n/255.,1.);
}`;

/* ---------- 島的周圍：影子、淺灘、浪花 ---------- */
const APRON_VS = /* glsl */`in vec4 position; out vec2 vU; out vec2 vW; out vec2 vL; void main(){ vW=position.xy; vU=position.zw; vec4 c=view(vec3(vW.x,0.,vW.y)); gl_Position=c; vL=lightAt(c.xy/c.w); vL.x=pow(max(vL.x,0.),.4545); }`;
const APRON_FS = /* glsl */`
precision highp float; precision highp sampler2D;
in vec2 vU,vW,vL; out vec4 C; uniform sampler2D shoreT,foamT,seaT; uniform float uT,uL; uniform vec4 uSh; // shelf, foam, shade, show
void main(){
  vec3 m=texture(shoreT,vU).rgb; float e=12.-m.r*16.; if(e>5.2&&m.g>.97) discard;
  float t=uT, rim=smoothstep(11.5,7.,e), a=(1.-m.g)*uSh.z*mix(rim,1.,smoothstep(.98,.7,m.g))*smoothstep(-1.,-.1,e); vec4 o=vec4(vec3(.018,.040,.072)*a,a);
  if(e<5.2){ /* 淺灘，再來是浪花：一層一層疊成一個帶透明度的顏色 */
    vec4 L=textureLod(foamT,vW.yx/vec2(19.,9.5)+vec2(t*.0035,0.),max(4.75+uL,0.)+vL.y); float d=max(e,0.), s=clamp((exp(-d/1.35)*.86+exp(-d/2.9)*.60)*uSh.x*(.72+.7*(L.a-.4)),0.,.92)*smoothstep(5.2,3.0,d); vec3 sc=mix(vec3(.205,.505,.625),vec3(.36,.68,.74),exp(-d/.7)*.75)*mix(.60,1.,m.g); o=vec4(sc*s,s)+o*(1.-s);
    /* 2026-12-25 浪花改成半透明的水沫：只在迎浪面，寬窄不一，底下一層淺藍綠，讀圖少一次 */
    if(e<4.8&&m.b>.12){ float g1=textureLod(seaT,vW/29.+vec2(.13,.62)+t*vec2(.0008,.0016),max(4.7+uL,0.)).b, n=g1-.5, face=smoothstep(.16,.86,m.b+n*.55), w=.40+face*(1.2+3.1*smoothstep(.30,.80,g1))*(1.+.16*sin(t*.42+g1*15.)), b=smoothstep(1.,0.,max(e,0.)/w)*face*smoothstep(-1.5,-.4,e);
      if(b>.01){ vec4 F=textureLod(foamT,vW.yx/vec2(15.,8.)+vec2(-t*.0040+n*.10,t*.0016),max(5.0+uL,0.)+vL.y); float milk=b*(.34+.30*L.r); o=vec4(vec3(.40,.665,.755)*mix(.62,1.,m.g)*milk,milk)+o*(1.-milk);
        float th=b*(.74+.52*smoothstep(.25,.75,g1))+(F.g*1.05+F.b*.24+L.r*.36)-1.07, fo=smoothstep(.02,1.14,th)*smoothstep(0.,.25,b)*uSh.y; o=vec4(mix(vec3(.60,.76,.83),vec3(.86,.93,.96),smoothstep(.25,1.0,th))*mix(vec3(.62,.72,.80),vec3(1.),m.g)*fo,fo)+o*(1.-fo); } } }
  o.rgb*=vL.x; C=o*uSh.w; }`;

/* ---------- 島 ---------- */
const ISLE_VS = /* glsl */`in vec3 position; in vec2 uv; out vec2 vU; out vec2 vL; void main(){ vU=uv; vec4 c=view(position); gl_Position=c; vL=lightAt(c.xy/c.w); vL.x=pow(max(vL.x,0.),.4545); }`;
const ISLE_FS = /* glsl */`
precision highp float; precision highp sampler2D;
in vec2 vU,vL; out vec4 C; uniform sampler2D isleT; uniform float uShow;
void main(){ vec4 t=texture(isleT,vU,vL.y*.45-.35); if(t.a<.004) discard; float a=smoothstep(.02,.98,t.a)*uShow; C=vec4(t.rgb*vL.x*a,a); }`;

/* ---------- 路底下的光：前段河裡那道光 ---------- */
const RUN_VS = /* glsl */`in vec4 position; uniform vec4 uRun; uniform vec2 uWH; out vec3 vR; out float vF; void main(){ vec2 s=vec2(position.x+uRun.x,position.y+uRun.y); vR=vec3(position.z,position.w,(uRun.z-position.x)/uWH.y); vF=smoothstep(-.10,.02,s.x/uWH.x)*smoothstep(1.06,.92,s.x/uWH.x); gl_Position=vec4(s.x/uWH.x*2.-1.,1.-s.y/uWH.y*2.,0.,1.); }`;
const RUN_FS = /* glsl */`
precision highp float; precision highp sampler2D;
in vec3 vR; in float vF; out vec4 C; uniform sampler2D foamT; uniform float uT; uniform vec4 uRun;
void main(){ float y=vR.y, q=vR.z-.05*y*y, on=smoothstep(-.01,.46,q); if(on<=0.) discard; vec4 a=texture(foamT,vec2(vR.x*1.10-uT*.030,y*.30+.21)), b=texture(foamT,vec2(vR.x*2.3-uT*.062,y*.42+.63));
  float w=y+(b.b-.5)*.50, core=exp(-w*w*16.), body=exp(-w*w*3.4), silk=smoothstep(.34,.86,a.r)*.75+smoothstep(.45,.9,b.r)*.45, head=.52*exp(-max(q-.2,0.)/.62)+.62;
  float l=(silk*body*1.05+core*(.10+.34*b.r))*head*on*vF*uRun.w; vec3 c=vec3(.40,.66,.84)*l; C=vec4(c,clamp(l*.30,0.,.6)); }`;

export function createSeaV3({ renderer, scene, small = false, mobile = false, reducedMotion = false, shockA, shockB }) {
  const G3 = THREE.GLSL3, V2 = THREE.Vector2, V4 = THREE.Vector4, an = 1;
  const px = new V2(), blank = new THREE.DataTexture(new Uint8Array([128, 128, 128, 0]), 1, 1); blank.needsUpdate = true;
  const U = { uCam: { value: new V4(0, 60, 27, 1) }, uAx: { value: new V4() }, uPool: { value: new V4(.42, .52, .34, .5) }, uLit: { value: new V4(.56, .2, 1, 0) }, uT: { value: 0 }, uL: { value: -4 }, seaT: { value: blank }, foamT: { value: blank }, isleT: { value: blank }, shoreT: { value: blank }, 
    uOff: { value: new THREE.Vector3(...DIAL.off) }, uSea: { value: new V4() }, uSh: { value: new V4() }, uShow: { value: 0 }, uBox: { value: [new V4(), new V4(), new V4(), new V4()] }, uBoxA: { value: new V4() }, uShockA: { value: shockA }, uShockB: { value: shockB }, uShockOn: { value: 0 }, uRun: { value: new V4() }, uWH: { value: new V2(1, 1) } };
  const over = { side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
  const mat = (vs, fs, o = {}) => new THREE.RawShaderMaterial({ glslVersion: G3, vertexShader: LIGHT + vs, fragmentShader: fs, uniforms: U, depthTest: false, depthWrite: false, ...o });
  const grid = (nx, ny, clip) => { const p = [], ix = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) p.push(clip ? i / nx * 2 - 1 : i / nx, clip ? j / ny * 2 - 1 : j / ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const o = j * (nx + 1) + i; ix.push(o, o + 1, o + nx + 1, o + nx + 1, o + 1, o + nx + 2); } return { p: new Float32Array(p), ix }; };
  const mesh = (g, m, order, name) => { const o = new THREE.Mesh(g, m); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); o.frustumCulled = false; o.renderOrder = order; o.visible = false; o.name = name; scene.add(o); return o; };
  const wg = grid(40, 24, true), waterG = new THREE.BufferGeometry(); waterG.setAttribute("position", new THREE.BufferAttribute(wg.p, 2)); waterG.setIndex(wg.ix);
  const water = mesh(waterG, mat(WATER_VS, WATER_FS), 4, "sea v3 water");
  let apron = null, isles = null, run = null, meta = null, relief = null, spans = [], ready = false, job = null, dead = false, tex = [], placed = "", list = [], show = 0, t0 = 0, runKey = "", zoom = 1, late = false, retry = 0;

  /* 灰階疊圖 → 一張四格的圖（畫一次） */
  function stack(src, n, ch, w, h) { const rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: an }), m = new THREE.RawShaderMaterial({ glslVersion: G3, vertexShader: "in vec2 position; void main(){ gl_Position=vec4(position,0.,1.); }", fragmentShader: `precision highp float; precision highp sampler2D; uniform sampler2D s; out vec4 C; void main(){ ivec2 p=ivec2(gl_FragCoord.xy); C=vec4(${ch.map(c => c < 0 ? "1." : `texelFetch(s,p+ivec2(0,${h * c}),0).r`).join(",")}); }`, uniforms: { s: { value: src } }, depthTest: false, depthWrite: false }), g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 3, -1, -1, 3]), 2)); const q = new THREE.Mesh(g, m), sc = new THREE.Scene(); q.frustumCulled = false; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9); /* 2026-12-25 固定範圍 */ sc.add(q); const prev = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(sc, new THREE.Camera()); renderer.setRenderTarget(prev); m.dispose(); g.dispose(); src.dispose(); tex.push(rt); return rt.texture; }
  const pic = async (url, o = {}) => { const r = await fetch(url); if (!r.ok) throw new Error(r.status + " " + url); const b = await createImageBitmap(await r.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none", imageOrientation: "none" }), t = new THREE.Texture(b); t.flipY = false; t.premultiplyAlpha = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = !!o.mip; t.minFilter = o.mip ? THREE.LinearMipmapLinearFilter : o.near ? THREE.NearestFilter : THREE.LinearFilter; t.magFilter = o.near ? THREE.NearestFilter : THREE.LinearFilter; t.anisotropy = o.mip ? an : 1; t.needsUpdate = true; return t; };

  function load() {
    if (job) return job; return job = (async () => {
      const sm = small ? "-small" : ""; const [m, bin, is, sh, sw, fo] = await Promise.all([fetch(FILE(`isles-v3${sm}.json`)).then(r => r.json()), fetch(FILE(`isles-v3${sm}.bin`)).then(r => r.arrayBuffer()), pic(FILE(`isles-v3${sm}.webp`), { mip: true }), pic(FILE(`shore-v3${sm}.webp`)), pic(FILE("swell-v3.webp"), { near: true }), pic(FILE("foam-v3.webp"), { near: true })]);
      if (dead) return; meta = m; const S = sw.image.width, F = fo.image; U.seaT.value = stack(sw, 3, [0, 1, 2, -1], S, sw.image.height / 3); U.foamT.value = stack(fo, 5, [0, 1, 2, 4], F.width, F.height / 5); U.isleT.value = is; U.shoreT.value = sh; tex.push(is, sh); renderer.initTexture(is); renderer.initTexture(sh);
      relief = new Uint8Array(bin);
      build(); ready = true; placed = "";
    })().catch(e => { console.warn("[sea v3] pictures could not load", e); job = null; retry = performance.now() + 2500; });
  }
  function build() {
    apron = mesh(new THREE.BufferGeometry(), mat(APRON_VS, APRON_FS, over), 4.2, "sea v3 shore"); isles = mesh(new THREE.BufferGeometry(), mat(ISLE_VS, ISLE_FS, over), 4.5, "sea v3 islands");
  }
  /* 地面上的一點：螢幕 (sx vw, sy %) 看到海面的哪裡 */
  const ground = (sx, sy, cx) => { const a = U.uAx.value, c = U.uCam.value, ex = (sx / 50 - 1) / (a.z * c.w), ey = (1 - sy / 50) / a.z, dy = -a.y + ey * a.x, dz = -a.x - ey * a.y, t = c.y / -dy; return [cx + ex * t, base.z + dz * t]; };
  const base = { z: 27, unit: .9 };
  /* 路的位移（和 why-road.js 同一條算式） */
  const roadOff = q => { const land = smooth(.74, 1, q); return -(q * (133 - 62) + 12 * land); };   // vw
  function camera(asp, narrow) { const D = DIAL, th = D.tilt * RAD, f = 1 / Math.tan(D.fov * .5 * RAD), wide = narrow ? 46 : D.wide, dist = wide * .5 * f / asp; U.uAx.value.set(Math.sin(th), Math.cos(th), f, mobile ? 1.2 : 1.9); base.z = dist * Math.sin(th); base.unit = wide / 100; U.uCam.value.set(0, dist * Math.cos(th), base.z, 1 / asp); }
  function place(asp, narrow) {
    const key = asp.toFixed(3) + narrow + JSON.stringify(DIAL.tilt + DIAL.fov + DIAL.wide) + (list.rev || 0); if (key === placed) return; placed = key; list = Object.assign((narrow ? NARROW : WIDE).filter(o => o.n in meta.isles), { rev: list.rev }); const ap = [], ai = [], [aw, ah] = meta.atlas, [sw, sh] = meta.shore, pos = [], uvs = [], ix = [], rev = 1;
    spans = []; list.sort((p, q) => p.s - q.s).forEach((o, i) => { const m = meta.isles[o.n], sT = Math.sin(m.t * RAD), cT = Math.cos(m.t * RAD), cx = -(narrow ? narrowOff(o.q) : roadOff(o.q)) * base.unit, sx = o.s + (narrow ? narrowOff(o.q) : roadOff(o.q)), [gx, gz] = ground(sx, o.y, cx), zb = o.edge === "b" ? (m.v0 + m.h) / cT : (m.v0 + 3 * sT) / cT, ox = gx - (m.x0 + m.w * .5) * o.k, oz = gz - zb * o.k, from = ix.length, fa = ai.length; let x0 = 1e9, x1 = -1e9;
      /* 遠的先畫、近的後畫：同一座島裡崖面蓋住後面 */
      for (const p of [...(m.bits || []), m]) { const [a, b, at] = p.g, v = pos.length / 3; for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const u = i / (a - 1), w = j / (b - 1), h = relief[at + j * a + i] / 255 * 11, z = (p.v0 + w * p.h + h * sT) / cT; pos.push(ox + (p.x0 + u * p.w) * o.k, h * o.k, oz + z * o.k); uvs.push((p.r[0] + .5 + u * (p.r[2] - 1)) / aw, (p.r[1] + .5 + w * (p.r[3] - 1)) / ah); } for (let j = 0; j < b - 1; j++) for (let i = 0; i < a - 1; i++) { const k = v + j * a + i; ix.push(k, k + 1, k + a, k + a, k + 1, k + a + 1); } x0 = Math.min(x0, ox + p.x0 * o.k); x1 = Math.max(x1, ox + (p.x0 + p.w) * o.k); }
      /* 岸邊：只鋪有東西的格子 */
      const [nx, nz, on] = m.m, [bx, bz, bw, bh] = m.b, node = new Map(), at = (i, j) => { const k = j * 999 + i; if (!node.has(k)) { const u = Math.min(1, i * 2 / bw), w = Math.min(1, j * 2 / bh); node.set(k, ap.length / 4); ap.push(ox + (bx + u * bw) * o.k, oz + (bz + w * bh) * o.k, (m.s[0] + .5 + u * (m.s[2] - 1)) / sw, (m.s[1] + .5 + w * (m.s[3] - 1)) / sh); } return node.get(k); };
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (on[j * nx + i] === "1") { const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1); ai.push(a, b, c, c, b, d); }
      o.at = [ox, oz]; spans.push([ox + bx * o.k, ox + (bx + bw) * o.k, from, ix.length, fa, ai.length]); });
    const far = new THREE.Sphere(new THREE.Vector3(), 1e4), h = new THREE.BufferGeometry(); h.setAttribute("position", new THREE.BufferAttribute(new Float32Array(ap), 4)); h.setIndex(ai); h.boundingSphere = far; apron.geometry.dispose(); apron.geometry = h;
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(uvs), 2)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); isles.geometry.dispose(); isles.geometry = g;
  }
  /* 只畫看得到的島 */
  function cull() { const half = base.unit * 50 * 1.24 * zoom, x = U.uCam.value.x, r = [1e9, 0, 1e9, 0]; for (const [x0, x1, f, t, fa, ta] of spans) if (x1 > x - half && x0 < x + half) { r[0] = Math.min(r[0], f); r[1] = Math.max(r[1], t); r[2] = Math.min(r[2], fa); r[3] = Math.max(r[3], ta); } if (!r[1]) return false; isles.geometry.setDrawRange(r[0], r[1] - r[0]); apron.geometry.setDrawRange(r[2], r[3] - r[2]); return true; }
  const narrowOff = q => -q * 100;   // 手機：四張卡走完，海只走一個螢幕寬
  /* 路底下的光：跟著點線的彎，一條帶子 */
  function ribbon(W, H) { const key = W + "x" + H; if (key === runKey) return; runKey = key; const X = [40, 71, 102, 133], Y = [.035, -.06, .025, -.07, .02], vw = W / 100, P = [[-4 * vw, H * .72], ...X.map((x, i) => [x * vw, H * (.5 + Y[i])]), [176 * vw, H * (.5 + Y[4])]], pts = [];
    for (let i = 0; i < P.length - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)], c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]; for (let k = 0; k < 28; k++) { const t = k / 28, s = 1 - t; pts.push([0, 1].map(j => s * s * s * p1[j] + 3 * s * s * t * c1[j] + 3 * s * t * t * c2[j] + t * t * t * p2[j])); } } pts.push(P[P.length - 1]);
    const hw = H * .062, pos = [], ix = []; let l = 0; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy); if (i) l += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) / H; for (const s of [-1, 1]) pos.push(p[0] - dy / n * s * hw, p[1] + dx / n * s * hw, l, s); if (i) { const o = i * 2; ix.push(o - 2, o - 1, o, o, o - 1, o + 1); } });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 4)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); if (run) { run.geometry.dispose(); run.geometry = g; } else run = mesh(g, new THREE.RawShaderMaterial({ glslVersion: G3, vertexShader: "precision highp float;\n" + RUN_VS, fragmentShader: RUN_FS, uniforms: U, ...over }), 4.3, "sea v3 light under the road"); }

  /* 每一格：o＝world-ocean 的狀態；q 0–1＝路走到哪裡；W H＝畫面大小（CSS px）；time 秒 */
  function render({ q = 0, W, H, time, cam = 1, alpha = 1, shocks = 0, road = true }) {
    if (!ready) { late = true; if (!job && performance.now() > retry) load(); return false; } const D = DIAL, asp = W / H, narrow = W < 761; camera(asp, narrow); place(asp, narrow); zoom = cam; const off = narrow ? narrowOff(q) : roadOff(q), land = narrow ? 0 : smooth(.74, 1, q), un = base.unit, C = U.uCam.value;
    C.x = -off * un; C.y *= cam; C.z = base.z * cam - (narrow ? 0 : .07 * land * (100 * un / asp) / Math.cos(D.tilt * RAD)); if (!t0) { t0 = time; if (!late) show = 1; } const now = reducedMotion ? 0 : (time - t0) * D.speed; U.uT.value = now; renderer.getDrawingBufferSize(px); U.uL.value = Math.log2(cam * un * 100 / Math.max(1, px.x)); show = Math.min(1, show + .04); U.uShow.value = D.isle * (show < 1 ? smooth(0, 1, show) : 1);
    /* 光停在正在讀的那張照片上，跟著捲動慢慢走 */
    const k = q * 3, i = Math.min(2, Math.floor(k)), f = smooth(0, 1, k - i), PX = [40, 47.3, 54.7, 50], PY = [.535, .44, .525, .50]; if (narrow) U.uPool.value.set(.5, .62, D.poolR * 1.1, D.pool * .8); else U.uPool.value.set(mix(PX[i], PX[i + 1], f) / 100, 1 - mix(PY[i], PY[i + 1], f), D.poolR, D.pool); U.uLit.value.set(D.vig, D.dir, D.exp, 0);
    U.uOff.value.set(...D.off).multiplyScalar(D.deep); U.uSea.value.set(D.sculpt, D.silk, D.glit, D.blue); U.uSh.value.set(D.shelf, D.foam, D.shade, U.uShow.value);
    /* 字的後面靜一點 */
    const T = window.__WHY_ROAD_TEXT__, B = U.uBox.value, BA = U.uBoxA.value; let n = 0; BA.set(0, 0, 0, 0); if (narrow) { B[0].set(.04, .46, .96, .92); BA.x = .8; } else if (T) for (const b of T) { if (!b || n > 3 || !(b[4] > .02) || b[2] < -40 || b[0] > W + 40) continue; B[n].set(b[0] / W, b[1] / H, b[2] / W, b[3] / H); BA.setComponent(n, Math.min(1, b[4])); n++; }
    U.uShockOn.value = shocks ? 1 : 0; U.uWH.value.set(W, H);
    const vis = alpha > .002; water.visible = vis; apron.visible = isles.visible = vis && U.uShow.value > .01; if (isles.visible) apron.visible = isles.visible = cull();
    if (road && !narrow && D.ribbon > 0) { ribbon(W, H); const head = q * (133 - 62) + 62, F = window.__WHY_ROAD_FLOCK__, ent = window.__WHY_ROAD__?.state?.enter ?? 1; U.uRun.value.set(off * W / 100, -Y3 * H * land, (F?.a > 0 ? Math.min(head, mix(-4, head, ent)) : head) * W / 100, D.ribbon * (1 - smooth(.10, .60, window.__NEWS_EARTH__?.state?.P || 0))); run.visible = vis && U.uRun.value.w > .01; } else if (run) run.visible = false;
    return true;
  }
  const Y3 = -.07;
  function hide() { water.visible = false; for (const m of [apron, isles, run]) if (m) m.visible = false; }
  const parts = () => [water, apron, isles, run].filter(Boolean);
  function dispose() { dead = true; for (const m of parts()) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } for (const t of tex) t.dispose(); blank.dispose(); }
  const api = { load, render, hide, dispose, parts, dial: DIAL, U, get ready() { return ready; }, get list() { return list; }, relayout() { list.rev = (list.rev || 0) + 1; placed = ""; }, layouts: { WIDE, NARROW } };
  window.__SEA3__ = api; return api;
}
