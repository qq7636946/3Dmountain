/* 峽谷新樣式：一塊完整的地形（2026-12-24）
   一張高度圖＋一張顏色圖；法線、影子、天光遮蔽在載入時由顯示卡算好，之後每格只查圖。
   地形分塊、遠近用不同密度（CDLOD），畫面裡大約 15–25 萬個三角形。
   座標：x 右、z 小＝遠方（海的方向）、水面 y＝0。 */
import * as THREE from "three";
import { createProps } from "./props.js";
import { LAND_VS, LAND_FS, landUniforms } from "./ground.js";
import { createWater, waterFiles } from "./water.js";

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
uniform sampler2D noiT;   /* 雜訊的格點先算成一張 512 的圖（同一條公式）：原本每一次要現算四個格點，現在讀一下就好 */
float vn(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return textureLod(noiT,(i+f+.5)/512.,0.).r; }
float fb(vec2 p){ return .5*vn(p)+.27*vn(p*2.03+7.1)+.15*vn(p*4.1+3.7)+.08*vn(p*8.3+1.9); }`;

const LIGHT = /* glsl */`
uniform vec3 uCam, uSunDir, uSunWarm, uSunCool, uSkyUp, uSkyLow, uHaze, uGlow, uPoolC; uniform float uSun, uPool, uDay, uMist, uTime, uBlue, uFirst, uAmb, uAir; uniform vec4 uPool2;
uniform sampler2D poolT; float poolAt(vec2 w){ return textureLod(poolT,w/512.+.5,0.).r; }   /* 陽光落在哪裡（POOL_FS，每一格先算一次） */
vec3 skyAt(vec3 d){
  float y=max(d.y,0.), s=max(dot(d,uSunDir),0.);
  vec3 c=mix(uSkyLow,uSkyUp,1.-exp(-y*mix(3.4,2.5,uFirst))); float low=exp(-y*7.);
  c=mix(c,uGlow,low*pow(s,3.)*mix(.75,.32,uFirst)); float g=0.; if(uFirst<1.) g=(1.-uFirst)*(pow(s,14.)*.17*(1.-.3*uDay)+pow(s,90.)*.20+pow(s,700.)*.55+pow(s,9000.)*16.*(1.-.7*uDay));
  if(uFirst>0.){ float a=sqrt(max(2.-2.*s,0.)); float k=a/.0092; k*=k; g+=uFirst*(.40*exp(-a*6.5)+.50*exp(-a*22.)+.95*exp(-a*62.)+6.*exp(-k*k)); }   /* 山道的太陽：邊緣是柔的，外面一圈慢慢散開的光 */
  return c+uGlow*g;
}
vec3 hazeOn(vec3 col, vec3 P, out float a){
  vec3 v=P-uCam; float d=length(v); v/=max(d,1e-3); float hy=exp(-max(P.y,0.)*.16), s=max(dot(v,uSunDir),0.), s2=s*s, s5=s2*s2*s;
  float x=max(d-uFogNear,0.)*uFogK*(1.-.30*uDay); a=1.-exp(-x*x*(.45+.55*hy)*uMist); vec3 h=mix(uHaze,uGlow,s5*.65*(1.-.6*uDay));
  col=mix(col,h,a);
  if(uFirst>0.){ float x=max(d-6.,0.)/uAir, q=uFirst*(1.-exp(-x*sqrt(sqrt(x))*(.55+.45*hy))); col=mix(col,mix(mix(uHaze,uSkyLow,.35),uGlow,s5*s2*.34),q); a=a+q-a*q; }   /* 岩壁之間的藍色空氣：越遠越淡 */
  return col;
}`;
const FOGU = `uniform float uFogNear, uFogK;`;
const NOISE_FS = `precision highp float; out vec4 C; float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } void main(){ vec2 i=floor(gl_FragCoord.xy); i-=512.*step(256.,i); C=vec4(hash(i),0.,0.,1.); }`;
/* 陽光落在哪裡：跟著鏡頭焦點的一大片，加上慢慢飄的幾小片。一格算一次，地面、草、石頭都來這裡拿 */
const POOL_FS = COMMON + /* glsl */`
in vec2 v; out vec4 C; uniform vec3 uPoolC; uniform vec4 uPool2; uniform float uTime;
void main(){ vec2 w=v*512.-256., q=w-uPoolC.xy; float n=fb(w*.045+vec2(uTime*.006,-uTime*.004))-.5, a=length(q*vec2(1.,1.18))/uPoolC.z+n*.9;
  float m=1.-smoothstep(.45,1.25,a);
  vec2 q2=w-uPool2.xy; m=max(m,uPool2.w*(1.-smoothstep(.45,1.25,length(q2)/uPool2.z+n*.9)));
  float dr=smoothstep(.60,.76,fb(w*.021+vec2(-uTime*.0045,uTime*.003)+4.2)); C=vec4(max(m,dr*.55),0.,0.,1.); }`;

/* ---------- 載入 ---------- */
export const frame = () => new Promise(r => { let d = false; const f = () => { if (!d) { d = true; r(); } }; requestAnimationFrame(f); setTimeout(f, 60); });
/* 大張的貼圖切成一條一條送到顯示卡（一格一條，約一百萬點）：4096 的一整張一次送要 50 毫秒以上，正在看的水下會頓一下 */
export async function feed(renderer, x, wait = frame) {
  const b = x.image, w = b?.width || 0, h = b?.height || 0, gl = renderer.getContext(), data = x.isDataTexture, one = async () => { renderer.initTexture(x); await wait(); };
  if (w * h < 1.3e6 || !x.source || !data && !(typeof ImageBitmap !== "undefined" && b instanceof ImageBitmap)) return one();
  const mips = x.generateMipmaps; if (mips) { x.generateMipmaps = false; x.mipmaps = Array.from({ length: Math.floor(Math.log2(Math.max(w, h))) + 1 }, () => ({ width: w, height: h })); }   /* 先只要空位，內容和縮圖等一下自己填 */
  x.source.dataReady = false; renderer.initTexture(x); x.source.dataReady = true; if (mips) { x.mipmaps = []; x.generateMipmaps = true; } const T = renderer.properties.get(x).__webglTexture; if (!T) return one(); await wait();
  const rows = Math.max(32, Math.round((1 << 20) / w / (data ? 2 : 1))), F = x.format === THREE.RedFormat ? gl.RED : gl.RGBA, K = data ? x.type === THREE.FloatType ? gl.FLOAT : gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
  for (let y = 0; y < h; y += rows) { const n = Math.min(rows, h - y), s = data ? b.data.subarray(y * w, (y + n) * w) : await createImageBitmap(b, 0, y, w, n, { colorSpaceConversion: "none", premultiplyAlpha: "none" });
    renderer.state.bindTexture(gl.TEXTURE_2D, T); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_ALIGNMENT, data ? 1 : 4);
    if (data) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, w, n, F, K, s); else { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, F, K, s); s.close(); } await wait(); }
  if (mips) { renderer.state.bindTexture(gl.TEXTURE_2D, T); gl.generateMipmap(gl.TEXTURE_2D); await wait(); }
}
/* 高度檔在另一條執行緒解開（壓縮檔 → 一千六百萬位元組的高度），正在看的水下不會頓；那條執行緒開不起來才在這裡自己解 */
const DECODE = async (url, n, step, off) => {
  const r = await fetch(url); if (!r.ok) throw new Error(url + " " + r.status);
  const raw = new Uint8Array(await new Response(new Blob([await r.arrayBuffer()]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()), M = n * n, q = new Int32Array(M), H = new Float32Array(M);
  for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o++) {
    const z = raw[o] << 8 | raw[M + o], v = z & 1 ? ~(z >> 1) : z >> 1;
    q[o] = v + (i ? j ? q[o - 1] + q[o - n] - q[o - n - 1] : q[o - 1] : j ? q[o - n] : 0); H[o] = q[o] * step - off;
  }
  return H;
};
export async function loadHeights(url, n, step, off) {
  if (typeof DecompressionStream === "undefined") throw new Error("這個瀏覽器太舊，無法解開地形");
  const a = [new URL(url, document.baseURI).href, n, step, off]; let w = null, src = "";
  try { src = URL.createObjectURL(new Blob([`const f=${DECODE};onmessage=e=>f(...e.data).then(H=>postMessage(H,[H.buffer]),x=>postMessage(String(x&&x.message||x)))`], { type: "text/javascript" })); w = new Worker(src); } catch { return DECODE(...a); }
  try { return await new Promise((ok, no) => { w.onmessage = e => typeof e.data === "string" ? no(new Error(e.data)) : ok(e.data); w.onerror = e => { e.preventDefault(); DECODE(...a).then(ok, no); }; w.postMessage(a); }); } finally { w.terminate(); URL.revokeObjectURL(src); }
}
/* 檔案沒接到就隔一秒再要一次，兩次都不行才算失敗 */
const twice = f => f(0).catch(() => new Promise(r => setTimeout(r, 900)).then(() => f(1)));
const image = (url, o) => twice(async again => { const r = await fetch(url, again ? { cache: "reload" } : { priority: "low" }); if (!r.ok) throw new Error(url + " " + r.status); return createImageBitmap(await r.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none", ...o }); });
function pic(bmp, { srgb = false, wrap = false, aniso = 8, mip = true, red = false } = {}) {
  const t = new THREE.Texture(bmp); t.flipY = false; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = aniso;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.premultiplyAlpha = false; if (red) t.format = THREE.RedFormat; t.needsUpdate = true; return t;
}

/* ---------- 全螢幕小工作：一塊一塊算，不卡畫面 ---------- */
const TRI = new THREE.BufferGeometry(); TRI.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const FSV = `in vec3 position; out vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
export const PASSES = [];   /* 還在用的全螢幕小工作（每一個的場景）：頁面可以先請顯示卡在背景編譯 */
export function fullscreen(frag, uniforms, defines) {
  const m = new THREE.RawShaderMaterial({ glslVersion: GLSL3, vertexShader: FSV, fragmentShader: frag, uniforms, ...(defines && { defines }), depthTest: false, depthWrite: false }), mesh = new THREE.Mesh(TRI, m), scene = new THREE.Scene(); mesh.frustumCulled = false; scene.add(mesh); PASSES.push(scene); m.addEventListener("dispose", () => { const i = PASSES.indexOf(scene); if (i >= 0) PASSES.splice(i, 1); });
  const cam = new THREE.Camera(); return { m, u: uniforms, ready: r => r.compileAsync(scene, cam).catch(() => { }), draw(r, target) { r.setRenderTarget(target || null); r.render(scene, cam); } };
}

/* 法線：烘好的灰階圖（上半 x、下半 z）拼回一張 */
const UNPACK_FS = `precision highp float; precision highp sampler2D; in vec2 v; out vec4 C; uniform sampler2D s; void main(){ vec2 u=vec2(v.x,v.y*.5); C=vec4(texture(s,u).r,texture(s,u+vec2(0.,.5)).r,0.,1.); }`;

/* R 清晨的影子、G 白天的影子、B 天光能照進來多少 */
const SHADE_FS = COMMON + /* glsl */`
in vec2 v; out vec4 C; uniform vec4 uS1,uS2; /* 水平方向 x,z、仰角正切、柔邊 */
float hh(vec2 w){ return max(texture(hT,huv(w)).r,0.); }
float shade(vec2 w,float y,vec4 s){ float t=.10,k=1.; for(int i=0;i<84;i++){ vec2 q=w+s.xy*t; if(abs(q.y)>HALF) break; float d=y+t*s.z-hh(q); k=min(k,.5+d/(s.w*t+.05)); if(k<=0.||y+t*s.z>16.) break; t+=.09+t*.036; } return smoothstep(0.,1.,clamp(k,0.,1.)); }
void main(){ vec2 w=v*SIZE-HALF; float y=hh(w)+.03; float a=0.; for(int i=0;i<10;i++){ float an=(float(i)+.5*hash(w*3.1))*.62832; vec2 d=vec2(cos(an),sin(an)); float m=0.,t=.22; for(int j=0;j<9;j++){ m=max(m,(hh(w+d*t)-y)/t); t*=1.62; } a+=1.-m/sqrt(1.+m*m); }
  C=vec4(shade(w,y,uS1),shade(w,y,uS2),a/10.,1.); }`;

/* 影子有多高（精細版）：每個位置記「太陽被擋到幾公尺高」和「擋的東西有多遠」。畫的時候拿那一點自己的高度去比，直立岩壁上的影子邊才是一條真的線；
   上面那張是由上往下看的，貼在直壁上會拉成一根一根的尖牙 */
const TALL_FS = COMMON + /* glsl */`
in vec2 v; out vec4 C; uniform vec4 uS1,uS2;
vec2 tall(vec2 w,vec4 s){ float t=.10; vec2 b=vec2(-9.,.1); for(int i=0;i<96;i++){ vec2 q=w+s.xy*t; if(abs(q.y)>HALF||20.-t*s.z<b.x) break; float k=max(texture(hT,huv(q)).r,0.)-t*s.z; if(k>b.x) b=vec2(k,t); t+=.08+t*.032; } return b; }
void main(){ vec2 w=v*SIZE-HALF; C=vec4(tall(w,uS1),tall(w,uS2)); }`;
export const LIT = /* glsl */`
uniform sampler2D tallT; uniform float uFine;
float lit1(vec4 h,float y){ vec2 k=clamp(.5+(y+.03-h.xz)/(vec2(.14,.15)*h.yw+.05),0.,1.); k=k*k*(3.-2.*k); return mix(k.x,k.y,uDay); }
float litAt(vec3 P){ return lit1(texture(tallT,iuv(P.xz)),P.y/uRelief); }`;   /* 先把高度補順再比：先比再補順的話，和陽光平行的岩壁會出現一格一格的亮點 */

/* ---------- 天空 ---------- */
const SKY_VS = `in vec3 position; out vec2 v; void main(){ v=position.xy; gl_Position=vec4(position.xy,.999999,1.); }`;
const SKY_FS = COMMON + FOGU + LIGHT + /* glsl */`in vec2 v; out vec4 C; uniform mat4 uInv; uniform vec2 uRidge; uniform sampler2D ridT;   /* ridT：峽谷盡頭後面的遠山，真的山形算好光影再烘成一長條；上半是亮度、下半是濃淡。橫向方位 -60…120 度、直向仰角的正切 -.02….42 */
/* 山道的薄雲：一絲一絲平平拉開的卷雲，有幾片濃、幾片幾乎沒有。az 方位、e 仰角的正切 */
float cirrus(float az,float e){ az+=uTime*.0007; float big=.60*vn(vec2(az*1.9+2.3,e*3.4+az*.7+1.7))+.40*vn(vec2(az*4.3+7.,e*9.+3.)); if(big<.40) return 0.;
  vec2 w=vec2(vn(vec2(az*3.3+11.,e*8.)),vn(vec2(az*2.7+27.,e*6.+4.)))-.5; vec2 p=vec2(az*3.4+w.y*1.6,(e-.10*az+.085*w.x)*30.);
  float f=.44*vn(p)+.31*vn(p*vec2(2.1,2.4)+w*2.+5.)+.25*vn(p*vec2(4.7,5.2)+9.); return smoothstep(.40,.86,big)*smoothstep(.40,.96,f)*(.55+.45*vn(vec2(az*9.,e*22.)+13.)); }
void main(){ vec4 a=uInv*vec4(v,1.,1.); vec3 d=normalize(a.xyz/a.w-uCam); vec3 c=skyAt(vec3(d.x,max(d.y,0.),d.z));
  if(d.y>.02&&uFirst<1.){ vec2 q=d.xz/(d.y+.22)*1.1; q=mat2(.86,.5,-.5,.86)*q; float w=fb(q*vec2(.7,2.6)+fb(q*1.3)*.9+vec2(uTime*.002,0.)); c=mix(c,mix(uSkyLow,vec3(1.),.45),smoothstep(.48,.88,w)*.42*smoothstep(.05,.30,d.y)*(1.-uFirst)); }
  if(d.y>.02&&uFirst>0.){ float s=max(dot(d,uSunDir),0.); c+=(mix(uSkyLow,vec3(.80,.86,.93),.6)*.32+uGlow*pow(s,24.)*.16)*cirrus(atan(d.x,-d.z),d.y/max(length(d.xz),.2))*smoothstep(.05,.22,d.y)*uFirst; }
  float k=exp(-max(d.y,0.)*14.); c=mix(c,mix(uHaze,uGlow,pow(max(dot(d,uSunDir),0.),5.)*.65*(1.-.6*uDay)),k*min(1.,uMist*2.3)*(1.-.6*uFirst));
  if(uRidge.x>.002){ vec2 q=vec2((atan(d.x,-d.z)*57.29578+60.)/180.,(d.y/max(length(d.xz),.01)+uRidge.y+.02)/.44); float lo=log2(max(fwidth(q.y)*448.,1.));
    if(q.x>0.&&q.x<1.&&q.y<1.){ float y=clamp(1.-q.y,.003,.997)*.5, li=textureLod(ridT,vec2(q.x,y),lo).r*1.3, de=max(textureLod(ridT,vec2(q.x,y+.5),lo).r*1.02-.02,0.); vec3 rock=mix(uSkyUp*1.35+uSkyLow*.16,mix(uSkyLow,vec3(.80,.86,.93),.66),li); c=mix(c,rock,de*mix(.20,.78,smoothstep(.035,.15,q.y*.44-.02))*uRidge.x); /* 山腳化在霧裡，只露出山頭 */ } }
  C=vec4(c,400.); }`;

/* ---------- 躺在地上的名字 ---------- */
const NAME_VS = `in vec3 position; in vec2 uv; uniform mat4 projectionMatrix, viewMatrix; uniform float uRelief,uLift; out vec2 vU; out vec3 vP; void main(){ vU=uv; vP=vec3(position.x,position.y*uRelief+uLift,position.z); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
const NAME_FS = `precision highp float; in vec2 vU; in vec3 vP; out vec4 C; uniform sampler2D map; uniform float uA,uIn; uniform vec3 uTint,uCam; void main(){ vec4 t=texture(map,vU); float w=smoothstep(0.,.35,uIn*1.35-vU.x*.35), a=t.g*uA*w, k=t.r*uA*w*.62; if(a+k<.004) discard; C=vec4(uTint*a,max(a,k)); }`;

/* ========================================================================================= */
export async function createLand({ renderer, base = "canyon-map-v2/coast/", tier = "high", fine = false, knoll = true, onLoad = () => {}, gate = null, calm = frame }) {
  const gl = renderer.getContext(), low = tier === "low", mid = tier === "mid";
  const cfg = low ? { n: 513, col: 2048, nrm: 2048, sh: 1024, baseR: 38, steps: 0 } : mid ? { n: 1025, col: 2048, nrm: 2048, sh: 1024, baseR: 28, steps: 10 } : { n: 2049, col: 4096, nrm: 4096, sh: 2048, baseR: 30, steps: 16 };
  const maxT = renderer.capabilities.maxTextureSize; if (maxT < 8192) cfg.nrm = 2048;
  let got = 0; const parts = 9, tick = x => { got++; onLoad(got / (parts + 2)); return x; };
  /* 載入時算一次的兩件事（法線、影子）和水的圖都先開始：著色器在背景編譯，檔案一起下載 */
  const hU = { value: null }, nU = { value: null }, nPass = fullscreen(UNPACK_FS, { s: nU }), sPass = fullscreen(SHADE_FS, { hT: hU, uHN: { value: cfg.n }, uRelief: { value: 1 }, uS1: { value: new THREE.Vector4() }, uS2: { value: new THREE.Vector4() } }), tPass = fine ? fullscreen(TALL_FS, sPass.u) : null, rU = { value: null }, rPass = fine ? fullscreen(UNPACK_FS, { s: rU }) : null, built = Promise.all([nPass, sPass, tPass, rPass].map(p => p?.ready(renderer))), wet = waterFiles(image, base); wet.catch(() => { });
  const info = await twice(async again => { const r = await fetch(base + "land.json", again ? { cache: "reload" } : {}); if (!r.ok) throw new Error("land.json " + r.status); return r.json(); });
  const [H, cB, mB, nB, rockB, grassB, ripB, slateB, farB, relB, meadB] = await Promise.all([
    twice(() => loadHeights(base + `height-${cfg.n}.bin`, cfg.n, info.step, info.offset)).then(tick), image(base + `color-${cfg.col}.webp`).then(tick), image(base + "mask-1024.webp").then(tick), image(base + `normal-${cfg.nrm}.webp`).then(tick),
    image(base + "detail-cliff.webp").then(tick), image(base + "detail-grass.webp").then(tick), image(base + "ripple-512.webp").then(tick), image(base + "detail-slate.webp").then(tick), image(base + "far-range.webp").then(tick), ...(fine ? [image(base + "detail-cliff-relief.webp"), image(base + "detail-meadow.webp")] : [])]);
  const N = cfg.n, fl = gl.getExtension("OES_texture_float_linear");
  let hT; if (fl) hT = new THREE.DataTexture(H, N, N, THREE.RedFormat, THREE.FloatType); else { const h16 = new Uint16Array(H.length); for (let i = 0; i < H.length; i++) h16[i] = THREE.DataUtils.toHalfFloat(H[i]); hT = new THREE.DataTexture(h16, N, N, THREE.RedFormat, THREE.HalfFloatType); }
  hT.minFilter = hT.magFilter = THREE.LinearFilter; hT.generateMipmaps = false; hT.needsUpdate = true; hU.value = hT;
  const an = Math.min(low ? 4 : 8, renderer.capabilities.getMaxAnisotropy()), colT = pic(cB, { srgb: true, aniso: an }), maskT = pic(mB, { aniso: 4 }), rockT = pic(rockB, { wrap: true, aniso: 4 }), grassT = pic(grassB, { wrap: true, aniso: 4 }), ripT = pic(ripB, { wrap: true, aniso: 4 }), slateT = pic(slateB, { wrap: true, aniso: 4 }), meadT = fine ? pic(meadB, { wrap: true, aniso: an }) : grassT, ridT = pic(farB, { aniso: 1, red: true });

  /* 查高度（CPU）：放名字、鏡頭避山、圓點位置 */
  const heightAt = (x, z) => { let u = (x + HALF) / SIZE * (N - 1), v = (z + HALF) / SIZE * (N - 1); u = Math.min(N - 1.001, Math.max(0, u)); v = Math.min(N - 1.001, Math.max(0, v)); const i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * N + i; return (H[o] * (1 - a) + H[o + 1] * a) * (1 - b) + (H[o + N] * (1 - a) + H[o + N + 1] * a) * b; };
  const softHeight = (x, z, r = 3) => { let s = 0, w = 0, m = 0; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const h = Math.max(0, heightAt(x + i * r / 3, z + j * r / 3)), k = Math.exp(-(i * i + j * j) * .22); s += h * k; w += k; m = Math.max(m, h * k); } return Math.max(s / w, 0); };

  /* 共用的數值 */
  const U = { hT: hU, uHN: { value: N }, uRelief: { value: 1 }, uCam: { value: new V3() }, uSunDir: { value: new V3(0, .3, -1).normalize() }, uSunWarm: { value: new THREE.Color(1, .8, .5) }, uSunCool: { value: new THREE.Color(.8, .86, .95) }, uSkyUp: { value: new THREE.Color(.35, .48, .62) }, uSkyLow: { value: new THREE.Color(.75, .78, .78) },
    uHaze: { value: new THREE.Color(.6, .66, .7) }, uGlow: { value: new THREE.Color(1, .82, .58) }, uPoolC: { value: new V3(0, 0, 34) }, uPool2: { value: new THREE.Vector4(0, 0, 20, 0) }, uSun: { value: 1 }, uPool: { value: .6 }, uDay: { value: 1 }, uMist: { value: .5 }, uTime: { value: 0 }, uBlue: { value: .5 }, uFirst: { value: 0 }, uFogNear: { value: 20 }, uFogK: { value: .006 },
    uRock: { value: 1 }, uGreen: { value: 1 }, uSat: { value: 1 }, uDetail: { value: 1 }, uRiver: { value: 1 }, uAmb: { value: 1 }, uAir: { value: 78 } };
  /* 雜訊只算一次；光池每一格算一小張（512 公尺見方、384 點） */
  const small = (n, w) => new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, format: THREE.RedFormat, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: w, wrapT: w, colorSpace: THREE.NoColorSpace }), noiRT = small(512, THREE.RepeatWrapping), poolRT = small(384, THREE.MirroredRepeatWrapping);
  U.noiT = { value: noiRT.texture }; U.poolT = { value: poolRT.texture }; { const p = fullscreen(NOISE_FS, {}); p.draw(renderer, noiRT); renderer.setRenderTarget(null); p.m.dispose(); }
  let poolAt = -1; const poolPass = fullscreen(POOL_FS, { noiT: U.noiT, uPoolC: U.uPoolC, uPool2: U.uPool2, uTime: U.uTime });
  const pickU = (...k) => Object.fromEntries(k.map(n => [n, U[n]])), LU = pickU("noiT", "poolT", "hT", "uHN", "uRelief", "uCam", "uSunDir", "uSunWarm", "uSunCool", "uSkyUp", "uSkyLow", "uHaze", "uGlow", "uPoolC", "uPool2", "uSun", "uPool", "uDay", "uMist", "uTime", "uBlue", "uFirst", "uFogNear", "uFogK", "uAmb", "uAir");

  /* 載入時算一次：法線、影子 */
  const rt = (n, o) => new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, stencilBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: an, colorSpace: THREE.NoColorSpace, ...o });
  const nrmRT = rt(cfg.nrm, { format: THREE.RGFormat }), shRT = rt(cfg.sh, {}), tallRT = new THREE.WebGLRenderTarget(fine ? 2048 : 1, fine ? 2048 : 1, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, colorSpace: THREE.NoColorSpace }), relRT = fine ? rt(1024, { format: THREE.RGFormat, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }) : null, autoMip = (t, v) => { t.texture.generateMipmaps = v; };
  const nT = nU.value = pic(nB, { mip: false });
  async function tiles(pass, target, rows, wait = true) { const n = target.width, h = Math.ceil(n / rows), ac = renderer.autoClear; renderer.autoClear = false; const mips = target.texture.generateMipmaps; autoMip(target, false); target.scissorTest = true;
    for (let k = 0; k < rows; k++) { target.scissor.set(0, k * h, n, h); if (k === rows - 1) autoMip(target, mips); const a = renderer.autoClear; renderer.autoClear = false; pass.draw(renderer, target); renderer.autoClear = a; renderer.setRenderTarget(null); if (wait) await frame(); }
    target.scissorTest = false; renderer.autoClear = ac; }
  const sunVec = (az, el, out) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return out.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };
  const dawn = new V3(), dayv = new V3(), sun = { dawnAz: 31, dawnEl: 23, az: -48, el: 34 }; let baking = null, again = false;
  function aim() { sunVec(sun.dawnAz, sun.dawnEl, dawn); sunVec(sun.az, sun.el, dayv); const p = (v, o, k) => { const l = Math.hypot(v.x, v.z); o.set(v.x / l, v.z / l, v.y / l, k); }; p(dawn, sPass.u.uS1.value, .14); p(dayv, sPass.u.uS2.value, .15); }
  async function bakeSun() { if (baking) { again = true; return baking; } baking = (async () => { do { again = false; aim(); await tiles(sPass, shRT, low ? 6 : 14); if (tPass) await tiles(tPass, tallRT, 10); } while (again); baking = null; })(); return baking; }
  await gate?.(); await built; await feed(renderer, nT, calm); await feed(renderer, hT, calm); await tiles(nPass, nrmRT, low ? 1 : 4); nT.dispose(); nB.close?.(); const paint = feed(renderer, colT, calm);   /* 顏色那一大張和後面的工作同時送 */
  await bakeSun(); if (rPass) { const t = rU.value = pic(relB, { mip: false }); await feed(renderer, t, calm); await tiles(rPass, relRT, 1); t.dispose(); relB.close?.(); rPass.m.dispose(); } nPass.m.dispose(); onLoad(1);

  /* 地面分塊 */
  /* 每一格中間多一個點，高度取兩條對角線裡比較平的那一條（ground.js）：崖頂的稜線才不會有一排鋸齒。從高處往下看用不到，換成後半段那組簡單的 */
  const P = 32, V1 = (P + 1) ** 2, geo = new THREE.InstancedBufferGeometry(), vp = new Float32Array((V1 + P * P) * 3), FINE = P * P * 12, ix = new Uint16Array(FINE + P * P * 6);
  for (let j = 0, o = 0; j <= P; j++) for (let i = 0; i <= P; i++) { vp[o++] = i / P; vp[o++] = j / P; vp[o++] = 0; }
  for (let j = 0, o = V1 * 3; j < P; j++) for (let i = 0; i < P; i++) { vp[o++] = (i + .5) / P; vp[o++] = (j + .5) / P; vp[o++] = 1; }
  for (let j = 0, o = 0; j < P; j++) for (let i = 0; i < P; i++) { const a = j * (P + 1) + i, b = a + 1, c = a + P + 1, d = c + 1, e = V1 + j * P + i; ix.set([a, c, e, c, d, e, d, b, e, b, a, e], o); ix.set((i + j) & 1 ? [a, c, b, b, c, d] : [a, c, d, a, d, b], FINE + o / 2); o += 12; }
  geo.setAttribute("position", new THREE.BufferAttribute(vp, 3)); geo.setIndex(new THREE.BufferAttribute(ix, 1)); const MAXI = 900, tileA = new THREE.InstancedBufferAttribute(new Float32Array(MAXI * 4), 4); tileA.setUsage(THREE.DynamicDrawUsage); geo.setAttribute("aTile", tileA);
  const LMAX = low ? 4 : 5, ranges = new Float32Array(8), white = new THREE.Color(1, 1, 1);
  /* 粗細兩塊的交接：細的那塊最遠會伸到「範圍＋一格的對角線」，粗的那塊要等過了那裡才開始變形，接縫才會完全密合 */
  const far0 = .5 + Math.hypot(SIZE / 2 ** LMAX * Math.SQRT2, 10) / (2 * cfg.baseR), morph = new THREE.Vector2(far0, 1 / (.985 - far0));
  const T = { hT, colT, nrmT: nrmRT.texture, shT: shRT.texture, tallT: tallRT.texture, relT: relRT?.texture || rockT, maskT, rockT, grassT, slateT, meadT, ripT, uFine: { value: fine ? 1 : 0 }, uKnoll: { value: knoll ? 1 : 0 } };
  const landU = { ...LU, ...pickU("uRock", "uGreen", "uSat", "uDetail"), uRange: { value: ranges }, uP: { value: P }, uMorph: { value: morph }, ...landUniforms(T) };
  const landM = new THREE.RawShaderMaterial({ glslVersion: GLSL3, vertexShader: COMMON + LAND_VS, fragmentShader: COMMON + FOGU + LIGHT + LIT + LAND_FS, uniforms: landU }), land = new THREE.Mesh(geo, landM); land.frustumCulled = false; land.name = "land";
  /* 每一格的高低（用來判斷看不看得到） */
  const Q = 32, lo = new Float32Array(Q * Q).fill(1e9), hi = new Float32Array(Q * Q).fill(-1e9), Q2 = 64, lo2 = new Float32Array(Q2 * Q2).fill(1e9), hi2 = new Float32Array(Q2 * Q2).fill(-1e9); { const cs = (N - 1) / Q2, sk = N > 1025 ? 2 : 1; for (let q = 0; q < Q2 * Q2; q++) { const X = q % Q2, Y = q / Q2 | 0, x0 = X * cs, y0 = Y * cs, w = (Y >> 1) * Q + (X >> 1); let l = 1e9, m = -1e9; for (let j = y0; j <= y0 + cs; j += sk) for (let i = x0, r = j * N; i <= x0 + cs; i += sk) { const h = H[r + i]; if (h < l) l = h; if (h > m) m = h; } lo2[q] = l; hi2[q] = m; if (l < lo[w]) lo[w] = l; if (m > hi[w]) hi[w] = m; } }   /* 邊界上的點兩格都要算到，不然懸崖剛好在邊上時，粗細兩塊會裂出一條縫 */
  const box = new THREE.Box3(), fr = new THREE.Frustum(), pm = new THREE.Matrix4(); let cnt = 0, cam3 = new V3(), rel = 1;
  /* 每一級地塊的高低先收好一份（格子對得整整齊齊），每一格畫面查一次就好，不用再把裡面的小格掃一遍 */
  const PYR = []; PYR[6] = [lo2, hi2]; PYR[5] = [lo, hi]; for (let k = 4; k >= 0; k--) { const n = 1 << k, m = n * 2, [a, b] = PYR[k + 1], l = new Float32Array(n * n), h = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * 2 * m + i * 2; l[j * n + i] = Math.min(a[o], a[o + 1], a[o + m], a[o + m + 1]); h[j * n + i] = Math.max(b[o], b[o + 1], b[o + m], b[o + m + 1]); } PYR[k] = [l, h]; }
  function bounds(X, z, s, k) { const x = X >= HALF ? SIZE - X - s : X < -HALF ? -SIZE - X - s : X, o = (Math.round((z + HALF) / s) << k) + Math.round((x + HALF) / s), t = PYR[k]; box.min.set(X, t[0][o] * rel - .1, z); box.max.set(X + s, t[1][o] * rel + .1, z + s); }
  const put = (x, z, s, l) => { if (cnt < MAXI) { const o = cnt++ * 4, a = tileA.array; a[o] = x; a[o + 1] = z; a[o + 2] = s; a[o + 3] = l; } };
  function pickT(x, z, s, l) { bounds(x, z, s, l); const d = Math.hypot(Math.max(x - cam3.x, 0, cam3.x - x - s), Math.max(box.min.y - cam3.y, 0, cam3.y - box.max.y), Math.max(z - cam3.z, 0, cam3.z - z - s)); if (l > 0 && d > ranges[l]) return false; if (!fr.intersectsBox(box)) return true; const h = s / 2;
    const n = (cam3.x > x + h ? 1 : 0) | (cam3.z > z + h ? 2 : 0), end = l === LMAX || d > ranges[l + 1];   /* 四塊裡離鏡頭近的先畫，被擋住的就不用算顏色 */
    for (let q = 0; q < 4; q++) { const k = n ^ q, cx = x + (k & 1) * h, cz = z + (k >> 1) * h; if (end || !pickT(cx, cz, h, l + 1)) put(cx, cz, h, l); } return true; }
  /* 山道裡：由近到遠排好（擋在後面的先不算顏色），再把整塊被岩壁擋住的拿掉。rim[] 是每個方位目前最高擋到哪裡（仰角的正切），
     擋的人用最低的高度、最遠的距離算，被擋的人用最高的高度、最近的距離算，所以不會誤刪 */
  const BINS = 256, rim = new Float32Array(BINS), TAU = Math.PI * 2, order = [], sorted = new Float32Array(MAXI * 4), wrap = a => a - TAU * Math.round(a / TAU);
  function hide() { const A = tileA.array, X = cam3.x, Y = cam3.y, Z = cam3.z; while (order.length < cnt) order.push({ i: 0, near: 0, far: 0, lo: 0, hi: 0 }); order.length = cnt;
    for (let n = 0; n < cnt; n++) { const o = order[n], x = A[n * 4], z = A[n * 4 + 1], s = A[n * 4 + 2]; bounds(x, z, s, A[n * 4 + 3] + 1); const dx = Math.max(x - X, 0, X - x - s), dz = Math.max(z - Z, 0, Z - z - s), ex = Math.max(Math.abs(x - X), Math.abs(x + s - X)), ez = Math.max(Math.abs(z - Z), Math.abs(z + s - Z)); o.i = n; o.near = Math.hypot(dx, dz); o.far = Math.hypot(ex, ez); o.lo = box.min.y - Y; o.hi = box.max.y - Y; }
    order.sort((a, b) => a.near - b.near); rim.fill(-1e9); let k = 0;
    for (const o of order) { const n = o.i * 4, x = A[n] - X, z = A[n + 1] - Z, s = A[n + 2]; let show = true;
      if (o.near > .5) { const mid = Math.atan2(x + s / 2, -(z + s / 2)); let a0 = 9, a1 = -9; for (let c = 0; c < 4; c++) { const a = wrap(Math.atan2(x + (c & 1) * s, -(z + (c >> 1) * s)) - mid); if (a < a0) a0 = a; if (a > a1) a1 = a; }
        const b0 = Math.floor((mid + a0) / TAU * BINS), b1 = Math.floor((mid + a1) / TAU * BINS), top = o.hi / (o.hi > 0 ? o.near : o.far) + .004, low = o.lo / (o.lo > 0 ? o.far : o.near); show = false;
        for (let b = b0; b <= b1; b++) if (rim[b & BINS - 1] < top) { show = true; break; } if (show) for (let b = b0 + 1; b < b1; b++) if (rim[b & BINS - 1] < low) rim[b & BINS - 1] = low; }
      if (show) { sorted[k++] = A[n]; sorted[k++] = A[n + 1]; sorted[k++] = s; sorted[k++] = A[n + 3]; } }
    A.set(sorted.subarray(0, k)); cnt = k / 4; }
  function cull(cam) { cam3.copy(cam.position); rel = U.uRelief.value; pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm); for (let l = 0; l <= LMAX; l++) ranges[l] = cfg.baseR * lodK * 2 ** (LMAX - l); cnt = 0; pickT(-HALF, -HALF, SIZE, 0); { const L = cam3.x < 0; pickT(L ? -HALF - SIZE : HALF, -HALF, SIZE, 0); pickT(L ? HALF : -HALF - SIZE, -HALF, SIZE, 0); } const plain = cam.position.y > (cull.top || 20); if (!plain && !hide.off) hide(); geo.instanceCount = cnt; geo.setDrawRange(plain ? FINE : 0, plain ? P * P * 6 : FINE); tileA.clearUpdateRanges(); tileA.addUpdateRange(0, cnt * 4); tileA.needsUpdate = true; return cnt; }
  let lodK = 1;

  const skyU = { ...LU, uInv: { value: new THREE.Matrix4() }, uRidge: { value: new THREE.Vector2() }, ridT: { value: ridT } }, sky = new THREE.Mesh(TRI, new THREE.RawShaderMaterial({ glslVersion: GLSL3, vertexShader: SKY_VS, fragmentShader: SKY_FS, uniforms: skyU, depthWrite: false, depthFunc: THREE.LessEqualDepth })); sky.frustumCulled = false; sky.renderOrder = 1; sky.name = "sky";
  const scene = new THREE.Scene(); scene.matrixWorldAutoUpdate = false; scene.add(land, sky);
  const early = new THREE.PerspectiveCamera(); renderer.compile(scene, early);   /* 地面和天空的著色器先交給顯示卡，等一下就不用等 */
  const water = await createWater({ renderer, scene, base, files: wet, tier, cfg, info, T, U, LU, COMMON, LIGHT, FOGU, heightAt, tools: { pic, image, fullscreen, loadHeights, feed, frame: calm } });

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

  const S = { warm: .56, blue: .5, day: 1, mist: .55, first: 0 }, C = (h) => new THREE.Color(h), P0 = { dawn: { up: C("#2c4f82"), low: C("#6f8fba"), haze: C("#5f7ea6"), glow: C("#dfe9f5"), warm: C("#f4f1ea"), cool: C("#dbe6f2") }, first: { up: C("#2c4b76"), low: C("#7a9ac0"), haze: C("#55749a"), glow: C("#d6e4f2"), warm: C("#dfe8f0"), cool: C("#c3d5e4") }, day: { up: C("#3b6499"), low: C("#8babcd"), haze: C("#7d9dbf"), glow: C("#eef4f9"), warm: C("#fff1df"), cool: C("#cddded") } }, tmp = new THREE.Color();
  /* 白天與清晨之間、暖與冷之間 */
  function mood() { const d = S.day, w = S.warm, b = S.blue, set = (u, k, warmTo, coolTo, wa, ba) => { U[u].value.copy(P0.dawn[k]).lerp(P0.day[k], d).lerp(P0.first[k], S.first).lerp(tmp.set(warmTo), wa).lerp(tmp.set(coolTo), ba); };
    set("uSkyUp", "up", "#8c9aa0", "#5f8db4", w * .18, b * .45); set("uSkyLow", "low", "#ecd2a6", "#a9c8dc", w * .22, b * .30); set("uHaze", "haze", "#c9b48f", "#86a6bd", w * .16, b * .52); set("uGlow", "glow", "#ffc574", "#e3f0f7", w * .35, b * .22 * (1 - w * .5)); set("uSunWarm", "warm", "#ffb75c", "#eaf3f7", w * .55, Math.max(0, b - w) * .62); set("uSunCool", "cool", "#d6cbb6", "#a9c3d8", w * .16, b * .45);
    U.uAmb.value = (3.1 - 1.45 * d) * (1 + .10 * S.first); for (const k of ["uSunWarm", "uSunCool"]) U[k].value.multiplyScalar(.40 + .60 * d + .36 * S.first * (1 - d)); /* 峽谷裡：太陽弱、天光多，暗面看得到石頭 */
    U.uDay.value = d; U.uMist.value = S.mist; U.uBlue.value = b; U.uFirst.value = S.first; for (const k in WC) water.u[k].value.copy(WC[k][0]).lerp(WC[k][1], S.first); U.uSunDir.value.copy(dawn).lerp(dayv, d); U.uSunDir.value.y -= .035 * S.first; U.uSunDir.value.normalize(); }
  const L3 = (r, g, b) => new THREE.Color().setRGB(r, g, b), WC = { uDeep: [water.u.uDeep.value.clone(), L3(.0120, .0275, .0530)], uTeal: [water.u.uTeal.value.clone(), L3(.0150, .0390, .0590)] };   /* 山道的水：再深一點、再藍一點，接得上水底 */
  mood();
  renderer.compile(scene, early); const props = await createProps({ renderer, land: { scene, heightAt, softHeight, U, landU, info, T }, base, tier, mask: mB, COMMON, LIGHT, FOGU, LU, tools: { pic, image, feed, frame: calm } });
  await paint; const api = { hide, cull, props, scene, U, info, heightAt, softHeight, addName, setName, names, sun, bakeSun, mood, state: S, cfg, landU, water, land, sky, get tiles() { return cnt; }, get triangles() { return cnt * P * P * 2; }, set lod(v) { lodK = v; },
    setRing(x, z, r, turn, a) { landU.uRing.value.set(x, z, r, turn); landU.uRingA.value = a; },
    update(cam, t) { U.uTime.value = t; U.uCam.value.copy(cam.position); skyU.uInv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); const y = cam.position.y; U.uAir.value = 78 + 110 * Math.min(1, Math.max(0, (y - 4) / 26)); { const k = Math.min(1, Math.max(0, (y - 3.2) / 5.6)); skyU.uRidge.value.set((1 - S.day) ** 2 * (1 - k * k * (3 - 2 * k)), Math.max(0, y - .6) / 90); } cull(cam); if (!(t > poolAt && t - poolAt < .011)) { poolAt = t; poolPass.draw(renderer, poolRT); }   /* 光慢慢移：120Hz 的螢幕每兩格算一次就夠 */
       water.update(cam, t); } };
  return api;
}
