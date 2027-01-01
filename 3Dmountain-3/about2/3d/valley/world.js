/* 山谷的地形:和首頁山道(index3)同一座、同一套光和材質(2026-12-29)。烘焙資料直接讀 index-v4/world,不另外放一份 */
import * as THREE from "three";
import { LIGHT, TALL, DAY, CAPE } from "./light.js";
import { landscape, highCloud } from "./look.js";
import { pathAt } from "./path.js";
import { grab } from "./feed.js";

/* 地形：光影全部先算好烤在貼圖裡，這裡只負責載入、挑出看得見的塊、貼上去（2026-12-26）
   貼圖一張一張在背景壓好再分小條上傳，走動時每一格最多花大約 1.5 毫秒；山道要用的先到，其他的後到。
   createWorld(ctx) → { object, ready 山道可以看了, full 全部到齊, update(f), stats() } */

const VERT = /* glsl */`precision highp float; precision highp sampler2D; in vec3 position, nuv; uniform mat4 viewMatrix, projectionMatrix; uniform vec4 uOrg; uniform sampler2D tCloud, tSeaCloud; uniform float uFine, uEstuary; ${LIGHT} ${TALL}
out vec3 P, N; out vec2 vUv; out float vSun; out vec4 vAir;
void main(){ P=position*uOrg.w+uOrg.xyz; P.y=tall(P); vUv=nuv.yz; float k=floor(nuv.x*65535.+.5), h=floor(k/256.); vec2 e=vec2(h,k-h*256.)/127.5-1.; N=vec3(e.x,1.-abs(e.x)-abs(e.y),e.y); float t=max(-N.y,0.); N.xz+=mix(vec2(t),vec2(-t),step(0.,N.xz));
  /* 雲影：沿著白天的陽光落下來（方向固定，太陽換位置的時候影子才不會滑動），跟著風慢慢走；很柔，每個頂點讀一次就夠 */
  vec2 cloudUV=(P.xz-vec2(${(DAY.x / DAY.y).toFixed(4)},${(DAY.z / DAY.y).toFixed(4)})*P.y)/150.;
  float shade=0.;
  if(uEstuary<1.) shade=textureLod(tCloud,cloudUV+uTime*vec2(.0028,.00155),2.15).r;
  if(uEstuary>0.) shade=mix(shade,textureLod(tSeaCloud,cloudUV+uTime*vec2(.0016,.0009),0.).r,uEstuary);
  vSun=uFine<0.? .84 : 1.-uShade*shade; vAir=airMix(P);
  /* 谷底懸霧：以已讀取的雲影調節空氣，只在中遠景顯現。 */
  float mist=(1.-uEstuary)*clamp((.989-vAir.a)*.51,0.,.23)*clamp(.93-.066*P.y,0.,1.)*(1.06-.59*vSun);
  vAir.rgb+=mix(uHaze,uGlow,.23)*(vAir.a*mist); vAir.a*=1.-mist; gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`;
/* 調色：岩石壓暗一點、不要像粉筆，草收掉一點鮮豔，明暗拉開。山道裡只用一部分，飛上去以後全用 */
const GRADE = /* glsl */`uniform float uGrade; vec3 grade(vec3 c){ float rk=1.-smoothstep(-.01,.06,c.g-c.b); c*=mix(vec3(1.),mix(vec3(.95),vec3(.77,.78,.77),rk),uGrade); c=mix(c,c*c*(3.-2.*c),.5*uGrade); return mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.-.12*uGrade); }`;
/* 同一套烘焙明暗圖。以兩個固定的斜向平面交錯鋪細節，
   近景漸入細的一層，牆角和鏡頭跨過 12.5 時都不用切換座標。 */
const FRAG = /* glsl */`precision highp float; precision highp sampler2D;
in vec3 P, N; in vec2 vUv; in float vSun; in vec4 vAir; out vec4 o;
uniform sampler2D tMap, tSun, tDetail;
const bool SIMPLE=__MOBILE__;
uniform float uSize, uFine, uLod, uEstuary;
${GRADE}
${LIGHT}
void main(){
  // 倒影只需要顏色，不讀日照貼圖，也不走細節材質的分支。
  vec3 c=texture(tMap,vUv,uLod).rgb;
  if(uFine<0.){
    c*=mix(vec3(.84,.94,.87),vec3(.74,.818,.90),rockOf(c))*sqrt(.62*ambK()+.36*uSun);
    o=vec4(c*vAir.a+vAir.rgb,1.);return;
  }
  vec2 e=texture(tSun,vUv).rg;
  float rock=rockOf(c), h=max(1.-e.x-e.y,0.), s=2.*mix(e.x,e.y,uDay);
  float k=s/(h+s+.001), sun=sunK(rock)*vSun;
  vec3 n=normalize(N);
  float d=length(P-uCam), up=clamp(n.y,0.,1.);
  // 岸石與崖壁的紋理固定在世界座標。斜交的兩層分別表現層理和近岸細碎的斷面。
  bool channel=P.z>34. && P.x<4.;
  vec2 coarse=channel ? mat3x2(.153,.024, .038,-.206, .229,-.033)*P
                      : mat3x2(.044,.021, .012,-.009, .021,-.044)*P;
  vec2 dx=dFdx(coarse), dy=dFdy(coarse);
  vec2 fine=mat3x2(.637,.431, -.136,1.064, .898,-.176)*P;
  vec2 fx=dFdx(fine), fy=dFdy(fine);
  float footprint=abs(dFdx(vUv.x)*dFdy(vUv.y)-dFdx(vUv.y)*dFdy(vUv.x))*uSize*uSize;
  float nearWeight=(1.-smoothstep(.47,2.40,footprint))*(1.-smoothstep(79.,125.,d));
  float weight=uFine*mix(nearWeight,1.-smoothstep(80.,174.,d),uEstuary)*smoothstep(-.13,.06,P.y);
  float grain=0., patchTone=0.;
  if(weight>.005){
    float footprint2=max(dot(dx,dx),dot(dy,dy));
    vec3 r=textureLod(tDetail,coarse,.5*log2(max(1.,footprint2*207936.))).rgb-.5;
    float project=abs(dot(n,channel?vec3(.917,.205,-.361):vec3(-.143,.956,-.260)));
    float fit=smoothstep(.080,.465,project);
    float micro=mix(r.g,r.r,rock)*fit;
    float near=1.-smoothstep(4.,9.5,d);
    if(near>.01 && !SIMPLE){
      vec2 t=textureGrad(tDetail,fine,fx,fy).rg-.5;
      micro+=near*(mix(t.g,t.r,rock)*(.74+.46*rock*(1.-fit))-micro*.24);
    }
    grain=micro*weight;
    patchTone=weight*r.b*fit;
    c*=1.+grain*mix(1.51,1.061,uEstuary)-.16*abs(grain);
  }
  // 迎光草坡、背光石壁與潮濕的岩腳共用法線、烘焙日照與地表高度（零額外貼圖取樣：複用距離 d 與細節 grain 計算濕岩水膜 Fresnel 與植被天鵝絨邊緣透光）。
  vec3 V=(uCam-P)/max(d,1e-3), nw=normalize(n+vec3(grain*.34,0.,-grain*.28)), hw=normalize(V+uSunDir);
  float nv=clamp(dot(n,V),0.,1.), fres=1.-nv, fres3=fres*fres*fres;
  float wetView=1.-clamp(dot(nw,V),0.,1.); wetView*=wetView;
  float wFres=wetView*wetView, wSpec=pow(max(dot(nw,hw),0.),44.);
  float face=clamp(dot(n,uSunDir)*.74+.26,0.,1.);
  float lit=clamp(k*vSun,0.,1.);
  vec3 estuaryColor=c;
  if(uEstuary>0.){
    vec3 coast=c*sqrt(max(ambK()*h+sun*s,0.));
    float moss=(1.-rock)*(.50+.50*up);
    float warm=clamp(.71*lit+.55*face-.18+.46*grain,0.,1.);
    float lum=dot(coast,vec3(.26,.63,.11));
    // 天光偏青，日照落在草坡的高點，石層只吃到少量暖光。
    vec3 shale=mix(vec3(.68,.854,1.036),vec3(1.064,1.052,.982),warm);
    vec3 herb=mix(vec3(.495,.898,.809),vec3(1.004,1.069,.652),warm);
    herb+=patchTone*vec3(.232,.076,-.192);
    coast=mix(coast,lum*mix(shale,herb,moss),.644+.36*uTone);
    coast*=mix(1.,uT.y,rock*uTone)*(.845+.19*face+.055*lit-.083*rock);
    coast+=vec3(.052,.076,.026)*fres3*moss*lit;
    coast=clamp(coast,0.,1.);
    coast+=coast*(1.-coast)*(2.*coast-1.)*(.33*uGrade+.40*uTone*uT.z);
    float tide=P.y+.44*grain+.17*(lum-.37);
    float wet=1.-smoothstep(.02,.63,tide);
    coast*=vec3(1.)-wet*vec3(.39,.305,.205);
    coast+=vec3(.157,.22,.227)*(1.-smoothstep(.02,.135,abs(tide-.045)))*(.42+.56*up+face+.8*grain);
    coast+=(uSkyLow*(.17*wFres)+uGlow*(.22*wSpec*lit))*wet*rock;
    estuaryColor=mix(coast,dot(coast,vec3(.32,.52,.16))*vec3(.82,.98,1.2),uBlue*.38);
    if(uEstuary>=1.){o=vec4(estuaryColor*vAir.a+vAir.rgb,1.);return;}
  }
  // 近景保留山道原有的晨光與潮汐。
  c*=sqrt(ambK()*h+sun*s)*( .845+.17*up+.18*face-uDay*(.14+.067*up-.158*face));
  c*=vec3(.936,1.,1.065)+(k-e.x-e.y)*vec3(.37,-.01,-.28)+lit*vec3(.226,.04,-.178);
  float l=dot(c,vec3(.27,.61,.12));
  vec3 stone=mix(vec3(.86,.996,1.13),vec3(1.118,1.026,.896),lit);
  vec3 leaf=mix(vec3(.51,1.055,.876),vec3(1.095,1.081,.611),clamp(face*.34+lit*.65+.16*smoothstep(4.,17.,P.y)+.30*patchTone,0.,1.));
  c=mix(c,l*mix(leaf,stone,rock),uTone*mix(.65,.91,rock));
  c+=vec3(.048,.070,.024)*fres3*(1.-rock)*lit;
  // 岩腳乾濕交界以層理打散。波峰掠過時，朝光面才有細亮的水痕與薄水膜天光反射。
  float band=P.y+.13*(l-.38)+.145*grain;
  // 下部濕石的凹部偏暗，積水的平面反射較多天光。
  c*=1.+rock*(.32*grain-.26*max(-n.y,0.))*clamp(1.22-.095*d,0.,1.);
  float wet=rock*(1.-smoothstep(.012,.39,band));
  c*=vec3(1.)-wet*vec3(.365,.291,.218);
  c+=(uSkyLow*(.16*wFres)+uGlow*(.24*wSpec*lit))*wet*clamp(1.35-.022*d,0.,1.);
  if(band<.22 && band>-.22) {
    float tide=.017+.023*sin(dot(P.xz,vec2(2.23,-1.02))+uTime*.97+3.1);
    // 隨像素覆蓋範圍收斂岸線亮邊，遠岸不閃爍。
    float span=clamp(d*.0016,0.,.074);
    float edge=(1.-smoothstep(.006,.06+span,abs(band-tide)))*(.06/(.06+span));
    c+=vec3(.084,.137,.156)*edge*wet*(.25+up+face*.38);
  }
  c*=mix(1.,uT.y,rock*uTone)*mix(1.,.888-.098*rock,uGrade);
  c=clamp(c,0.,1.);
  c+=c*(1.-c)*(2.*c-1.)*(.25*uGrade+uT.z*uTone*.71);
  c=mix(c,dot(c,vec3(.32,.52,.16))*vec3(.82,.98,1.2),uBlue*.38);
  o=vec4(mix(c,estuaryColor,uEstuary)*vAir.a+vAir.rgb,1.);
}`;

/* 墊底的粗地面：只在自由探索時畫 */
const BED = [VERT.slice(0, VERT.indexOf("in vec3 position")) + "in vec3 position, normal; uniform mat4 viewMatrix, projectionMatrix; " + TALL + " out vec3 P, N; void main(){ P=position; P.y=tall(P); N=normal; gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }",
  `precision highp float; precision highp sampler2D; in vec3 P, N; out vec4 o; uniform sampler2D tDetail; ${LIGHT} ${GRADE}\nvoid main(){ vec3 n=normalize(N); float g=texture(tDetail,P.xz*.06).g-.5+texture(tDetail,P.zx*.013).r-.5; vec3 c=mix(vec3(.35,.37,.40),mix(vec3(.30,.41,.31),vec3(.46,.46,.35),clamp(.4+g*1.6,0.,1.)),smoothstep(.55,.85,n.y))*(.66+.5*max(dot(n,uSunDir),0.))*(1.+g*.9); c=grade(c*sqrt(mix(ambK(),sunK(0.),.6))); c=mix(c,dot(c,vec3(.32,.52,.16))*vec3(.82,.98,1.2),uBlue*.38); o=vec4(airOn(toneOn(c),P),1.); }`];
async function createWorld(ctx) {
  const { renderer } = ctx, gl = renderer.getContext(), Q = new URLSearchParams(location.search), calm = ctx.calm || (() => new Promise(r => setTimeout(r)));
  /* ---- 這台機器能讀哪些壓縮格式(engine.js 已經先問過,這裡馬上有答案) ---- */
  const X = n => gl.getExtension(n), s3 = X("WEBGL_compressed_texture_s3tc"), b7 = X("EXT_texture_compression_bptc"), rg = X("EXT_texture_compression_rgtc"), as = X("WEBGL_compressed_texture_astc"), can = typeof OffscreenCanvas !== "undefined" && typeof Worker !== "undefined";
  const GLF = { bc1: s3 && s3.COMPRESSED_RGB_S3TC_DXT1_EXT, bc7: b7 && b7.COMPRESSED_RGBA_BPTC_UNORM_EXT, bc5: rg && rg.COMPRESSED_RED_GREEN_RGTC2_EXT, astc: as && as.COMPRESSED_RGBA_ASTC_4x4_KHR, rgba: gl.RGBA8 }, pick = l => can && l.find(k => GLF[k]) || "rgba";
  const colorFmt = Q.get("wfmt") || pick(ctx.tier === "high" && !ctx.phone ? ["bc7", "bc1", "astc"] : ["bc1", "astc"]), sunFmt = Q.get("wfmt") === "rgba" ? "rgba" : pick(["bc5", "bc1", "astc"]);
  /* ---- 工人:清單還在路上就先叫起來(開畫布、編著色器要時間) ---- */
  const wait = new Map(); let hands = null, seq = 0, broken = false;
  const hire = () => { if (hands) return; hands = window.__VAL__?.hands || new Worker(new URL("./compress.js?v=98facfac7", import.meta.url)); if (window.__VAL__) delete window.__VAL__.hands; hands.onmessage = e => { const w = wait.get(e.data.id); if (!w) return; wait.delete(e.data.id); e.data.error ? w[1](Error(e.data.error)) : w[0](e.data); }; hands.onerror = e => { broken = true; for (const w of wait.values()) w[1](Error(e.message || "worker")); wait.clear(); }; hands.postMessage({ warm: [[colorFmt], [sunFmt, true]] }); };
  const askWorker = m => new Promise((ok, no) => { hire(); const id = ++seq; wait.set(id, [ok, no]); hands.postMessage({ ...m, id }, m.bmp ? [m.bmp] : []); }); try { hire(); } catch { broken = true; }
  let digger = null; try { digger = new Worker(new URL("./unpack.js?v=5b952cd2d", import.meta.url)); } catch { }
  const dir = ctx.base + (Q.get("wt") ? "dev/" + Q.get("wt") : "world") + "/", again = async (u, o) => { for (let i = 0; ; i++) try { const r = await (i ? fetch(u, o) : grab(u, o)); if (!r.ok) throw Error(r.status + " " + u); return r; } catch (e) { if (i > 1) throw e; await new Promise(k => setTimeout(k, 250 + i * 500)); } }, res = await again(dir + "world.json");   /* ?wt=資料夾：開發時看 dev/ 裡的別份地景 */
  const meta = await res.json(), object = new THREE.Group(); object.name = "world"; object.matrixAutoUpdate = false;

  /* 貼圖大小：電腦用 4096，慢的電腦和手機用 2048；不能壓縮的手機用 1024 */
  const tier = Q.get("wtier") || (colorFmt === "rgba" ? ctx.phone ? "low" : "mid" : ctx.phone || ctx.tier === "low" ? "mid" : "high");
  const files = (k, t) => meta[k][t], aniso = X("EXT_texture_filter_anisotropic"), AF = Math.min(ctx.tier === "high" ? 8 : 4, aniso ? gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) : 1);

  /* <head> 先抓好的檔案:拿來直接交給工人;沒有就讓工人自己去抓 */
  const held = async (u, as) => { const V = window.__VAL__, k = new URL(u, document.baseURI).href, p = V?.[k]; if (!p) return; delete V[k]; try { const r = await p; return r && as ? await r[as]() : r || undefined; } catch { } };
  const geo = (async () => { const url = !Q.get("wt") && meta.bin==="world.bin" && meta.len?.[6]===347046 ? new URL("../index3/shore-1228.bin",ctx.base).href : dir + meta.bin, m = { url, chunks: meta.chunks.map(c => ({ ...c, box: c.box.slice() })), enc: meta.enc, len: meta.len }, buf = await held(url, "arrayBuffer"), w = digger || new Worker(new URL("./unpack.js?v=5b952cd2d", import.meta.url)); return new Promise((ok, no) => { w.onmessage = e => e.data.error ? no(Error(e.data.error)) : ok(e.data); w.onerror = e => no(Error(e.message)); w.postMessage({ ...m, buf }, buf ? [buf] : []); }); })(); geo.catch(() => { });

  /* ---- 上傳：排隊，一次一小條 ---- */
  const line = []; let bytesOn = 0, moving = false;
  function put(it) { renderer.state.bindTexture(gl.TEXTURE_2D, it.tex); if (it.bmp) { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, it.y); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, it.y, it.w, it.h, gl.RGBA, gl.UNSIGNED_BYTE, it.bmp); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); } else if (it.data) gl.compressedTexSubImage2D(gl.TEXTURE_2D, it.l, 0, it.y, it.w, it.h, it.f, it.data); it.end && it.end(); }
  function pump(ms, max) { const t = performance.now(); let b = 0; while (line.length && b < max && performance.now() - t < ms) { const it = line.shift(); put(it); b += it.b; } }
  /* 還沒有人叫 update 的時候（載入中）自己動 */
  let lastUpdate = 0; (async function self() { for (;;) { if (line.length && performance.now() - lastUpdate > 120) pump(6, 9e6);      /* 載入中:還沒有畫面在動,一次多送一點 */ await new Promise(r => setTimeout(r, line.length ? 8 : 30)); if (done && !line.length) return; } })(); let done = false;
  /* 壓縮失敗就拿原圖（縮到 2048） */
  const halves = b => { const w = b.width, h = b.height, W = w > h ? w >> 1 : w, c = Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d"); c.drawImage(b, 0, 0); b.close(); const a = c.getImageData(0, 0, w, h).data, o = new ImageData(W, h), d = o.data; for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < W; x++, k += 4) { const i = (y * w + x) * 4; d[k] = W < w ? a[i] : a[i] >> 1; d[k + 1] = W < w ? a[i + W * 4] : a[i] >> 1; d[k + 3] = 255; } return createImageBitmap(o); };   /* 舊瀏覽器的工人沒有畫布，左右兩半在這裡放進紅、綠 */
  const plain = async (url, two) => { const f = await fetch(url); if (!f.ok) throw Error(f.status + " " + url); const o = { premultiplyAlpha: "none", colorSpaceConversion: "none" }, k = await f.blob(); let bmp = await createImageBitmap(k, o); const cap = ctx.phone ? 1024 : 2048; if (bmp.width > cap && !two) { bmp.close(); bmp = await createImageBitmap(k, { ...o, resizeWidth: cap, resizeHeight: cap, resizeQuality: "high" }); } return { fmt: "rgba", bmp, w: bmp.width, h: bmp.height, side: two, bytes: 0 }; };   /* 工人跑不起來時，在頁面上直接解開 */
  async function load(url, fmt, pri, two) { const r = broken ? await plain(url, two) : await held(url).then(h => askWorker({ url, fmt, pri, two, bmp: h?.bmp, size: h?.size })).catch(e => { if (fmt === "rgba") throw e; console.warn("world", e.message); return broken ? plain(url, two) : askWorker({ url, fmt: "rgba", pri, two }).catch(e => { if (broken) return plain(url, two); throw e; }); }); if (r.side) { r.bmp = await halves(r.bmp); r.w = r.bmp.width; r.h = r.bmp.height; } const n = Math.log2(r.w) + 1 | 0, tex = gl.createTexture(), T = gl.TEXTURE_2D, F = GLF[r.fmt];
    renderer.state.bindTexture(T, tex); gl.texStorage2D(T, n, F, r.w, r.h); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); aniso && gl.texParameterf(T, aniso.TEXTURE_MAX_ANISOTROPY_EXT, two ? 1 : AF);
    const mem = r.bmp ? r.w * r.h * 16 / 3 : r.levels.reduce((s, l) => s + l.data.length, 0); bytesOn += mem;
    await new Promise(end => { if (r.bmp) { const H = 128; for (let y = 0; y < r.h; y += H) line.push({ tex, bmp: r.bmp, y, w: r.w, h: Math.min(H, r.h - y), b: r.w * H * 4 }); line.push({ tex, b: 4e6, end: () => { gl.generateMipmap(T); r.bmp.close(); end(); } }); }
      else { for (let l = n - 1; l >= 0; l--) { const L = r.levels[l], rows = L.h + 3 >> 2, row = L.data.length / rows, H = Math.max(1, Math.min(rows, 524288 / row | 0)); for (let y = 0; y < rows; y += H) { const h = Math.min(H, rows - y); line.push({ tex, l, f: F, y: y * 4, w: L.w, h: Math.min(h * 4, L.h - y * 4), data: L.data.subarray(y * row, (y + h) * row), b: h * row }); } } line.push({ tex, b: 0, end }); } });
    if (r.levels) { for (const L of r.levels) try { L.data.buffer.transfer?.(0); } catch { } r.levels = null; } r.bmp = null;   /* 已經在顯示卡上了：記憶體裡那一份馬上放掉（八張約 180 MB）*/
    const t = new THREE.Texture(); t.colorSpace = THREE.NoColorSpace; const p = renderer.properties.get(t); p.__webglTexture = tex; p.__webglInit = true; t.gl = tex; t.size = r.w; t.mem = mem; t.bytes = r.bytes; t.free = () => { gl.deleteTexture(tex); bytesOn -= mem; renderer.properties.remove(t); }; return t; }
  const small = async (f, plain) => { try { const b = await createImageBitmap(await (await grab(new URL("../../valley/" + (f === "detail.webp" ? "detail.webp" : f === "sea-cloud.webp" ? "sea-weather.webp" : "weather.webp"), import.meta.url))).blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" }), t = new THREE.Texture(b); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.flipY = false; t.anisotropy = Math.min(2,AF); t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; ctx.feed ? await ctx.feed(t) : renderer.initTexture(t); return t; } catch (e) { console.warn("world", e.message); const t = new THREE.DataTexture(new Uint8Array([plain, plain, plain, 255]), 1, 1); t.needsUpdate = true; return t; } };   /* 拿不到就用一格素色：沒有細節或雲影，地景照樣出來 */

  /* ---- 形狀：一張貼圖一個網格，看得見的塊用一次指令畫完 ---- */
  const pages = [], stat = { ready: 0, full: 0, kB: 0 }, shared = { ...landscape, tSeaCloud: { value: null }, uOrg: { value: new THREE.Vector4() }, tCloud: highCloud, tDetail: { value: null }, uFine: { value: 1 }, uLod: { value: Q.has("lod") ? +Q.get("lod") : -.39 }, uGrade: { value: 1 } }, fine = Q.has("fine") ? +Q.get("fine") : ctx.tier === "low" ? .83 : 1.00, mat4 = new THREE.Matrix4(), PL = new Float64Array(24), count = { draws: 0, tris: 0, chunks: 0 }; let nowP = 0, free = false, warm = false, road = 0;   /* road：0 電腦的路線、1 手機直拿的路線，兩邊看得到的塊不一樣，各有各的名單（p／q 直接看，m／n 水面倒影） */
  const seen = { h: 1, w: 1, d: 1 }, CO = new Float64Array(16);
  /* 「這一段看不到」只在烘焙時試過的視角裡算數。手機、平板、超寬螢幕看得比較寬：伸到那個視角外面的塊，不管段落都畫 */
  const cone = (E, P, main) => { let out = false; for (let k = 0; k < 4; k++) { const r = k >> 1, g = k & 1 ? -1 : 1, n = Math.min(4, (r ? seen.h * (k === 2 && main ? seen.d : 1) * P[5] : seen.w * P[0]) + g * P[8 + r]); if (n < .999) out = true; for (let j = 0; j < 4; j++) CO[k * 4 + j] = E[3 + j * 4] * n + E[r + j * 4] * g; } return out; };   /* P[8]、P[9]：畫面往旁邊、往上讓卡片時的位移 */
  const poke = b => { for (let i = 0; i < 16; i += 4) if (CO[i] * (CO[i] > 0 ? b[0] : b[3]) + CO[i + 1] * (CO[i + 1] > 0 ? b[1] : b[4]) + CO[i + 2] * (CO[i + 2] > 0 ? b[2] : b[5]) + CO[i + 3] < 0) return true; return false; };
  const inP = (p, m) => { if (!p.length) return true; for (let i = 0; i < p.length; i += 2) if (nowP >= p[i] - m && nowP <= p[i + 1] + m) return true; return false; };
  // 手機直幅在四條河間轉向時，舊的大地塊大半可能在畫面外。
  // 輸出連續的索引範圍，原頂點、面、UV、貼圖、取樣率與繪製順序不變。
  const section = 144 * 3;
  function divide(q, g) {
    const {index,vert}=q, {org,step}=g;
    const total=q.chunks.reduce((sum,c)=>sum+Math.ceil(c.count/section),0);
    const boxes=new Float32Array(total*6), ends=q.ends=new Uint32Array(total+1); ends[total]=index.length;
    let n=0;
    for(const c of q.chunks) {
      c.lo=n;
      for(let j=c.start,end=c.start+c.count;j<end;j+=section) {
        let a=65535,b=65535,d=65535,A=0,B=0,D=0;
        for(let i=j,limit=Math.min(j+section,end);i<limit;i++) {
          const k=index[i]*6,x=vert[k],y=vert[k+1],z=vert[k+2];
          if(x<a)a=x;if(x>A)A=x;if(y<b)b=y;if(y>B)B=y;if(z<d)d=z;if(z>D)D=z;
        }
        // 向外保留容差；山稜抬升套用與主地塊一致的最大高度。
        a=org[0]+step*a-.012; b=org[1]+step*b-.012; d=org[2]+step*d-.012;
        A=org[0]+step*A+.012; B=org[1]+step*B+.012; D=org[2]+step*D+.012;
        if(D>38 && a<26 && B>0) {
          // tall() 的上界取盒內最大的 z、最小的 x；保留整個山高控制範圍。
          const u=Math.min(1,(D-38)/22), v=Math.max(0,a/26);
          B+=B*B/(B+2)*(u*u*(3-2*u))*(1-v*v*(3-2*v));
        }
        ends[n/6]=j; boxes[n++]=a; boxes[n++]=b; boxes[n++]=d; boxes[n++]=A; boxes[n++]=B; boxes[n++]=D;
      }
      c.hi=n;
    }
    return boxes;
  }

  // 主畫面和倒影各記一份「看得見的地塊」。名單用放寬一點的視野算（走 .8～3 公尺、轉 2 度以內都包含在內），
  // 鏡頭還在放寬的範圍裡就直接沿用，不用每格重算；真正的邊界由顯示卡裁，畫面一點都不變（2026-12-30）。
  const nativeMulti=!!X("WEBGL_multi_draw"), WIDER=1/1.054, P_SLACK=.0015, U_SLACK=.3;
  const newView=()=>({ok:false,cam:null,p:0,road:0,free:false,order:false,d:0,w:0,h:0,x:0,y:0,z:0,slack:0,st:[],ct:[],n:[],near:[],shown:[],tris:[]});
  const mainView=newView(), wetView=newView(), chunkMask=new Uint8Array(2048);
  /* 看得見表（2027-01-02，和首頁同一個方法）：這一頁鏡頭的路是固定的，所以每走半公尺，哪些小塊（144 個三角形）真的會出現在畫面上、出現在水面倒影裡，都先用兩倍細的畫面算好了。
     被山擋住的小塊不送進顯示卡，畫出來的每一個點都一樣。沒有表、表對不上（路線、站數或地形改過）的時候，照原本的方式全部畫。
     改過 stations.js、track.js 或地形以後要重算：docs/內頁-效能-0102/tools。?see=0＝不用表 */
  const see={on:Q.get("see")!=="0",tab:[],now:null,u:0};
  async function seeLoad(id) {
    see.tab[id]=null;
    try {
      const r=await fetch(new URL("./see-"+(id?"tall":"wide")+".bin?v=1",import.meta.url)); if(!r.ok)return;
      const buf=await r.arrayBuffer(), d=new Uint8Array(buf); await calm();
      const last=d[0], n=d[1]|d[2]<<8, head=new Uint32Array(buf,4,2), way=new Float32Array(buf,12,155), words=n+31>>5;
      let all=0,chunks=0,mark=0; for(const m of pages){ m.seeAt=all; m.seeChunk=chunks; all+=m.boxes.length/6; chunks+=m.chunks.length; for(let i=0;i<m.ends.length;i++)mark=mark*31+m.ends[i]>>>0; for(let i=0;i<m.boxes.length;i++)mark=mark*31+Math.round(m.boxes[i]*64)>>>0; }
      let code=0; for(let i=0;i<TALL.length;i++)code=code*31+TALL.charCodeAt(i)>>>0;
      const o={}, plan=ctx.plan?.(); let same=!!plan && all===n && mark===head[0] && code===head[1];
      for(let i=0;same && i<31;i++){ plan.pose(i*3,o); ["x","y","z","yaw","pitch"].forEach((k,j)=>{ if(Math.abs(o[k]-way[i*5+j])>.004)same=false; }); }
      if(!same){ console.warn("看得見表和現在的路線或地形對不上，這次照原本的方式畫"); return; }
      const T={id,last,words,chunks,sets:[]}; let at=632;
      for(let w=0;w<2;w++){
        const rows=new Uint32Array((last+1)*words), any=new Uint8Array((last+1)*chunks);
        for(let i=0;i<n;i++)for(let k=d[at++];k>0;k--){ const a=d[at++],b=d[at++]; for(let j=a;j<=b;j++)rows[j*words+(i>>5)]|=1<<(i&31); }
        for(const m of pages){ await calm(); m.chunks.forEach((c,k)=>{ for(let j=0;j<=last;j++)for(let i=m.seeAt+c.lo/6,e=m.seeAt+c.hi/6;i<e;i++)if(rows[j*words+(i>>5)]>>>(i&31)&1){ any[j*chunks+m.seeChunk+k]=1; break; } }); }
        T.sets.push({rows,any});
      }
      see.tab[id]=T; (ctx.seen||=[])[id]=true;      /* 草也可以用它的表了（grass.js） */
    } catch(e) { console.warn("看得見表：",e.message); }
  }
  const TIGHT=new Float64Array(16), front=b=>{ for(let i=0;i<16;i+=4)if(TIGHT[i]*(TIGHT[i]>0?b[3]:b[0])+TIGHT[i+1]*(TIGHT[i+1]>0?b[4]:b[1])+TIGHT[i+2]*(TIGHT[i+2]>0?b[5]:b[2])+TIGHT[i+3]<0)return false; return true; };   /* 沒有放寬的視野：只用來排先後，在畫面裡的近的先畫 */
  const positive=new Uint8Array(15), negative=new Uint8Array(15);   /* 左右上下和近處五個面；遠處不用裁 */
  let wideView=false, view=mainView; const nativeOrder=false;
  // 現在的視野還在放寬過的範圍裡嗎：位移不超過，四個角的視線也都在四個側面以內
  function holds(V,cam) {
    const e=cam.matrixWorld.elements,dx=e[12]-V.x,dy=e[13]-V.y,dz=e[14]-V.z;
    if(dx*dx+dy*dy+dz*dz>V.slack*V.slack)return false;
    const P=cam.projectionMatrix.elements,S=V.side;
    for(let c=0;c<4;c++){
      const u=((c&1?1:-1)+P[8])/P[0],v=((c&2?1:-1)+P[9])/P[5];
      const a=e[0]*u+e[4]*v-e[8],b=e[1]*u+e[5]*v-e[9],d=e[2]*u+e[6]*v-e[10];
      for(let i=0;i<12;i+=3)if(S[i]*a+S[i+1]*b+S[i+2]*d<0)return false;
    }
    return true;
  }
  function prepareView(cam,main) {
    const V=view=main?mainView:wetView;
    shared.uFine.value=main ? Math.max(0,fine) : 0;
    const T=see.now, key=T ? T.id+1 : 0;
    if(V.ok && V.see===key && (!T || Math.abs(see.u-V.u)<=U_SLACK) && V.cam===cam && V.free===free && V.order===nativeOrder && (free || Math.abs(nowP-V.p)<=P_SLACK && V.road===road &&
        V.d===seen.d && V.w===seen.w && V.h===seen.h) && holds(V,cam))return;
    const eye=cam.matrixWorld.elements,P=cam.projectionMatrix.elements,E=mat4.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).elements;
    V.ok=true; V.see=key; V.u=see.u; V.cam=cam; V.free=free; V.order=nativeOrder; V.p=nowP; V.road=road;
    V.d=seen.d; V.w=seen.w; V.h=seen.h;
    V.x=eye[12]; V.y=eye[13]; V.z=eye[14]; V.slack=Math.min(2.56,.68+.035*Math.abs(V.y));
    V.side||=new Float64Array(12);
    for(let i=0;i<5;i++){
      const a=i>>1,s=(i&1?1:-1)*(i<4?WIDER:-1);
      let x=E[3]+s*E[a],y=E[7]+s*E[4+a],z=E[11]+s*E[8+a],d=E[15]+s*E[12+a];const l=1/Math.hypot(x,y,z);
      x*=l;y*=l;z*=l;d=d*l+V.slack+(i<4?0:.2);
      PL[i*4]=x;PL[i*4+1]=y;PL[i*4+2]=z;PL[i*4+3]=d;
      if(i<4){const g=i&1?1:-1;for(let k=0;k<4;k++)TIGHT[i*4+k]=E[3+k*4]+g*E[a+k*4];V.side[i*3]=x;V.side[i*3+1]=y;V.side[i*3+2]=z;}
    }
    wideView=!free && cone(E,P,main);
    if(wideView)for(let k=0;k<16;k+=4){ const l=Math.hypot(CO[k],CO[k+1],CO[k+2]); for(let j=0;j<4;j++)CO[k+j]=CO[k+j]-.05*E[3+j*4]; CO[k+3]-=V.slack*l; }   /* 伸出去的塊也提早一點算進來 */
    for(let i=0,j=0;i<20;i+=4)for(let k=0;k<3;k++,j++){
      const hi=PL[i+k]>0;
      positive[j]=hi?k+3:k;
      negative[j]=hi?k:k+3;
    }
    const row=T ? Math.min(T.last,see.u*2|0) : 0, S=T ? T.sets[main?0:1] : null;
    for(let i=0;i<pages.length;i++)list(pages[i],i,V,main,T,row,S);
  }
  // 父區塊整塊在視野內就直接沿用，只有跨在邊界上的才檢查子範圍。只剔除整盒都在平面外的面。
  function intersects(b) {
    let mask=0;
    for(let i=0,j=0;i<20;i+=4,j+=3) {
      const x=PL[i],y=PL[i+1],z=PL[i+2],d=PL[i+3];
      if(x*b[positive[j]]+y*b[positive[j+1]]+z*b[positive[j+2]]+d<0)return -1;
      if(x*b[negative[j]]+y*b[negative[j+1]]+z*b[negative[j+2]]+d<.025)mask|=1<<(i>>2);
    }
    return mask;
  }
  const GAP=144*3*1;   /* 中間只隔幾小塊看不到的就一起送：分太多段，顯示卡的驅動反而累 */
  function list(mesh,at,V,main,T,row,S) {
    const x=V.x,y=V.y,z=V.z,by=mesh.bytes,runs=mesh.runs,C=mesh.chunks,B=mesh.boxes,ends=mesh.ends;
    const st=V.st[at]||=new Int32Array(mesh._multiDrawStarts.length),ct=V.ct[at]||=new Int32Array(st.length),phoneOrder=main && nativeOrder;
    let n=0,near=1e9,run=null,shown=0;
    const any=S && S.any, seenAt=T ? row*T.chunks+mesh.seeChunk : 0, bits=S && S.rows, word=T ? row*T.words : 0;
    for(let k=0;k<C.length;k++) {
      const c=C[k],b=c.box;
      if(!free && !inP(road ? main ? c.q : c.n : main ? c.p : c.m,.006+P_SLACK) && !(wideView && poke(b))) {run=null;continue;}
      const mask=intersects(b);
      if(mask<0) {run=null;continue;}
      if(!run) { run=runs[n] || (runs[n]={}); run.first=k; run.d=Infinity; n++; }
      // 手機河口使用原始繪製順序，不重算用不到的距離與第二組視錐測試。
      if(!phoneOrder){
        const dx=Math.max(b[0]-x,0,x-b[3]),dy=Math.max(b[1]-y,0,y-b[4]),dz=Math.max(b[2]-z,0,z-b[5]);
        let dist=dx*dx+dy*dy+dz*dz;
        if(dist<run.d || dist<near) {
          if(!front(b))dist+=1e6;else if(dist<near)near=dist;
          if(dist<run.d)run.d=dist;
        }
      }
      run.last=k;chunkMask[k]=mask;shown++;
    }
    if(!phoneOrder) for(let i=1;i<n;i++) {
      const r=runs[i];let j=i;
      while(j && runs[j-1].d>r.d){runs[j]=runs[j-1];j--;}
      runs[j]=r;
    }
    let total=0,items=0,stop=-1;
    for(let i=0;i<n;i++)for(let k=runs[i].first,last=runs[i].last;k<=last;k++) {
      if(any && !any[seenAt+k])continue;   /* 順序照舊，只在最後一步略過：同一個深度的點才會由同一塊來畫 */
      const c=C[k],mask=chunkMask[k];
      if(!B || !mask && !T) {
        if(c.start===stop)ct[items-1]+=c.count;else {st[items]=c.start*by;ct[items++]=c.count;}
        stop=c.start+c.count;total+=c.count;continue;
      }
      for(let m=c.lo,s=T ? mesh.seeAt+c.lo/6 : 0,from=ends[c.lo/6];m<c.hi;m+=6,s++){
        if(T && !(bits[word+(s>>5)]>>>(s&31)&1))continue;
        let possible=mask;
        while(possible){
          const side=31-Math.clz32(possible),a=side*4,j=side*3;
          if(PL[a]*B[m+positive[j]]+PL[a+1]*B[m+positive[j+1]]+PL[a+2]*B[m+positive[j+2]]+PL[a+3]<0)break;
          possible^=1<<side;
        }
        if(possible)continue;
        const pos=ends[m/6],size=ends[m/6+1]-pos;
        if(pos===stop)ct[items-1]+=size;
        else if(T && stop>=from && pos>stop && pos-stop<=GAP){ct[items-1]+=pos-stop+size;total+=pos-stop;}
        else {st[items]=pos*by;ct[items++]=size;}
        stop=pos+size;total+=size;
      }
    }
    V.n[at]=items;V.shown[at]=shown;V.tris[at]=total/3;V.near[at]=near;
  }
  function cull(mesh,at,main) {
    const n=mesh._multiDrawCount=view.n[at];
    mesh._multiDrawStarts=view.st[at];mesh._multiDrawCounts=view.ct[at];
    if(main && !nativeOrder)mesh.near=view.near[at];
    mesh.shown=view.shown[at]; mesh.tris=view.tris[at]; count.chunks+=view.shown[at];count.tris+=view.tris[at];if(n)count.draws++;
    mesh.material.visible=n>0;
  }
  for (const c of meta.chunks) if (c.box[5] > 38 && c.box[0] < 26 && c.box[4] > 0) c.box[4] += c.box[4] * c.box[4] / (c.box[4] + 2) * 1;   /* 山往上拉過，挑哪幾塊看得見的盒子也要跟著高 */
  let bed = null;
  const skin = () => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG.replace("__MOBILE__",String(ctx.tier === "low")), uniforms: { ...shared, tMap: { value: null }, tSun: { value: null }, uSize: { value: 4096 } }, side: Q.get("side") === "2" ? THREE.DoubleSide : THREE.FrontSide });
  ctx.early?.(Object.assign(new THREE.Mesh(ctx.blank, skin()), { isBatchedMesh: true, _multiDrawInstances: null }));
  async function shape(g) { shared.uOrg.value.set(...g.org, g.step * 65535);
    { const n = 65, ge = new THREE.PlaneGeometry(256, 256, n - 1, n - 1).rotateX(-Math.PI / 2), a = ge.attributes.position; for (let i = 0; i < n * n; i++) a.setY(i, g.low[i]); ge.computeVertexNormals(); ge.deleteAttribute("uv"); bed = new THREE.Mesh(ge, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: BED[0], fragmentShader: BED[1], uniforms: shared })); bed.name = "world-bed"; bed.frustumCulled = bed.matrixAutoUpdate = bed.visible = false; bed.renderOrder = .5; object.add(bed); }
    for (const q of g.pages) { const ge = new THREE.BufferGeometry(), ib = new THREE.InterleavedBuffer(q.vert, 6); ge.setAttribute("position", new THREE.InterleavedBufferAttribute(ib, 3, 0, true)); ge.setAttribute("nuv", new THREE.InterleavedBufferAttribute(ib, 3, 3, true)); const ix = new THREE.BufferAttribute(q.index, 1); ge.setIndex(ix); ge.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); ib.onUpload(function () { this.array = new Uint16Array(0); }); ix.onUpload(function () { this.array = new this.array.constructor(0); });
      const mat = skin(), mesh = new THREE.Mesh(ge, mat);
      const boxes=nativeMulti?divide(q,g):null, capacity=Math.max(1,boxes?boxes.length/6:q.chunks.length);
      Object.assign(mesh, { boxes, ends: q.ends, name: "world-" + q.page, isBatchedMesh: true, _multiDrawInstances: null, _multiDrawStarts: new Int32Array(capacity), _multiDrawCounts: new Int32Array(capacity), _multiDrawCount: 0, chunks: q.chunks.filter(c => c.box[5] >= CAPE.gone), runs: [], bytes: q.index.BYTES_PER_ELEMENT, near: 0, visible: false, frustumCulled: false, matrixAutoUpdate: false, page: q.page, late: 0 });
      pages.push(mesh); object.add(mesh); }
    /* 先決定哪些地形頁要畫，空的那幾頁完全不進入排序和設定（和首頁一樣） */
    ctx.scene.onBeforeRender = (_, scene, cam) => { if (warm || !object.visible) return; const main = cam === ctx.camera; prepareView(cam, main); for (let i = 0; i < pages.length; i++) if (pages[i].visible) cull(pages[i], i, main); };
    /* 先編好著色器、把形狀送上顯示卡：之後第一次看到時就不會頓 */
    await renderer.compileAsync(object, ctx.camera, ctx.scene); const rt = new THREE.WebGLRenderTarget(8, 8), keep = renderer.getRenderTarget(), cam = ctx.camera.clone(); cam.position.set(0, 4000, 0); cam.lookAt(0, 9000, 0); cam.updateMatrixWorld();
    warm = true; for (const m of [...pages, bed]) { if (m !== bed) { m._multiDrawStarts[0] = 0; m._multiDrawCounts[0] = m.geometry.index.count; m._multiDrawCount = 1; } m.visible = true; const k = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(m, cam); renderer.setRenderTarget(k); m.visible = false; await calm(); } warm = false; rt.dispose(); renderer.setRenderTarget(keep); return pages; }

  /* ---- 順序(2026-12-29,照這一頁的路重排)：每一張貼圖在路上各個位置佔畫面幾成(直接量畫面)。先拿眼前佔最多的那一張清楚的,其他的先拿小張墊著;
     接著照「多快會走到、到時候佔多大」一張一張換成清楚的。12-29 改成山道出去就是外海:第 5 張只剩水邊幾塊石頭,用一半大的;第 6、7 張只有山稜上一點點,小張就夠(少 2.7 MB 下載) ---- */
  const AT = [0, 8, 16, 24, 32, 42, 54, 66, 78, 90, 106], COVER = [[10, 14, 20, 13, 1, 0, 3, 0, 0, 0, 0], [37, 27, 14, 14, 3, 3, 8, 0, 0, 0, 0], [10, 8, 20, 19, 32, 33, 13, 1, 0, 0, 0], [0, 0, 14, 31, 44, 5, 8, 12, 0, 0, 0], [0, 0, 0, 0, 2, 18, 25, 22, 0, 0, 0]];
  const from = Math.max(0, ctx.from?.() || 0), part = (i, u) => { const r = COVER[i] || []; let k = 0; while (k < AT.length - 2 && u > AT[k + 1]) k++; const t = Math.min(1, Math.max(0, (u - AT[k]) / (AT[k + 1] - AT[k]))); return (r[k] || 0) * (1 - t) + (r[k + 1] || 0) * t; };
  let full; const pathOf = [0, 1].map(i => ({ at: (p, o) => pathAt(p, o, !!i) })), walk = pathOf, w = {};
  function plan() { return meta.color.low.map((_, i) => { let s = 0; for (let u = Math.max(0, from - 6); u <= 106; u += 2) s = Math.max(s, part(i, u) * Math.exp(-Math.max(0, u - from) / 13)); return [i, s]; }).sort((a, b) => b[1] - a[1] || a[0] - b[0]); }
  function show(m, map, sun) { const old = m.visible && [m.material.uniforms.tMap.value, m.material.uniforms.tSun.value]; m.material.uniforms.tMap.value = map; m.material.uniforms.tSun.value = sun; m.material.uniforms.uSize.value = map.size; m.visible = true;
    if (old) { m.late = Math.log2(map.size / old[0].size); m.fade = map; old[0] !== map && old[0].free(); old[1].free(); lod(m); } }
  /* 後來才到的清楚版：從糊的那一級慢慢變清楚 */
  function lod(m) { renderer.state.bindTexture(gl.TEXTURE_2D, m.fade.gl); gl.texParameterf(gl.TEXTURE_2D, gl.TEXTURE_MIN_LOD, m.late > .01 ? m.late : -1000); if (m.late <= .01) { m.fade = null; m.late = 0; } }
  const solid = (...c) => { const tex = gl.createTexture(), T = gl.TEXTURE_2D, t = new THREE.Texture(), p = renderer.properties.get(t); renderer.state.bindTexture(T, tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(T, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([...c, 255])); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.NEAREST); p.__webglTexture = tex; p.__webglInit = true; return Object.assign(t, { gl: tex, size: 1, mem: 0, bytes: 0, free: () => { gl.deleteTexture(tex); renderer.properties.remove(t); } }); };   /* 大小兩種都拿不到：一格素色，不要破洞 */
  const pair = (page, t, pri) => Promise.all([load(dir + files("color", t)[page], colorFmt, pri), load(dir + files("sun", t)[page], sunFmt, pri, true)]).catch(e => { console.warn("world page", page, e.message); return t === "low" ? [solid(84, 96, 108), solid(30, 60, 0)] : pair(page, "low", pri); }), by = page => pages.find(m => m.page === page);
  const ready = (async () => { const t0 = performance.now(), fx = Promise.all([small("cloud.webp", 0), small("detail.webp", 128), small("sea-cloud.webp", 0)]), order = plan(), sharp = o => tier === "low" || o === order[0], got = new Map();
    const ask = o => { const p = pair(o[0], sharp(o) ? tier : "low", sharp(o) ? "high" : "auto"); p.catch(() => { }); got.set(o, p); return p; }; order.forEach(ask);   /* 貼圖不等形狀。八張都要先有(小張也好):少一張,遠處的山稜和水面倒影會缺一塊 */
    let bytes = 0; const put1 = async o => { try { const [a, b] = await got.get(o); bytes += a.bytes + b.bytes; show(by(o[0]), a, b); } catch (e) { console.warn("world page", o[0], e.message); } };   /* 有一張真的拿不到：其他的照樣出來，後面還會再試一次 */
    await shape(await geo); const [cl, de, seaCloud] = await fx; shared.tCloud.value = cl; shared.tDetail.value = de; shared.tSeaCloud.value = seaCloud;
    for (const o of order) await put1(o); stat.ready = Math.round(performance.now() - t0); stat.kB = bytes >> 10;
    full = (async () => { hands && hands.postMessage({ pace: 5 }); await ctx.shown?.(); for (const k in window.__VAL__) window.__VAL__[k].then?.(r => r?.bmp?.close()), delete window.__VAL__[k];      /* 猜錯而沒用到的圖:放掉 */   /* 等第一張 3D 畫面亮出來再繼續,不跟它搶 */
      const rest = order.filter(o => !sharp(o) && o[0] < 6).map(o => by(o[0])), size = m => tier === "high" && m.page === 5 ? "mid" : tier; let k = 0;
      await Promise.all([0, 1].map(async () => { while (k < rest.length) { const m = rest[k++]; try { const [a, b] = await pair(m.page, size(m), "low"); show(m, a, b); stat.kB += a.bytes + b.bytes >> 10; } catch (e) { console.warn("world page", m.page, e.message); } } }));
      hands && hands.postMessage({ end: 1 }); hands = null; done = true; stat.full = Math.round(performance.now() - t0); })(); return true; })();

  /* ---- 每一格 ---- */
  const SWEEP_A = .395, SWEEP_B = 9;   /* 2026-12-29：.455 → .395，從山道升起來就走新的路，舊名單不能用 */
  const off = f => { const o = f.pose; if (f.explore) return true; if (!o || f.p === undefined) return false; for (let k = 0; k < 2; k++) { const i = f.w < f.h ? 1 - k : k; walk[i].at(f.p, w); if (Math.hypot(o.x - w.x, o.y - w.y, o.z - w.z) < 2.5 && Math.abs(Math.sin((o.yaw - w.yaw) / 2)) < .12 && Math.abs(o.pitch - w.pitch) < .2) { const c = (meta.cov || [[1.08, 2.1], [1.08, .5625]])[i]; seen.h = Math.tan(w.fov * Math.PI / 360) * c[0]; seen.w = seen.h * c[1]; road = i; const l = meta.cov[2]; seen.d = i && l && f.p >= l[1] && f.p <= l[2] ? l[0] : 1; return false; } } return true; };
  let lastP = 0;
  function update(f) { nowP = f.p; object.visible = !(f.pose?.u > CAPE.away); free = off(f) || f.pose?.u > CAPE.open;   /* 四條河到海岸：鏡頭走新的路，舊名單不能用 */ { const g = Math.min(1, Math.max(0, ((f.q ?? f.p) - .33) / .13)); shared.uGrade.value = Q.has("grade") ? +Q.get("grade") : .4 + .6 * g * g * (3 - 2 * g); } moving = Math.abs(f.p - lastP) > 1e-5; lastP = f.p; Object.assign(stat, { draws: count.draws, tris: count.tris | 0, chunks: count.chunks, free }); count.draws = count.tris = count.chunks = 0; lastUpdate = performance.now(); if (bed) bed.visible = false && free || (road === 1 || f.w > f.h * 2.2) && f.p > .6 && f.p < 1.02; if (line.length) f.rest || !moving ? pump(3.2, 4.5e6) : pump(.65, 786432);
    { const id = stat.ready && see.on && nativeMulti && !f.explore && f.pose ? f.w < f.h ? 1 : 0 : -1, T = id < 0 ? null : see.tab[id]; if (T === undefined) seeLoad(id); see.u = f.pose?.u ?? 0; see.now = T && see.u * 2 < T.last + 1 ? T : null; }
    for (const m of pages) { m.renderOrder = -1 / (1 + m.near) * .001; if (m.fade) { m.late = Math.max(0, m.late - (f.dt || .016) * 2.6); lod(m); } } }
  const all = { object, ready, full: null, update, stats: () => ({ ...stat, dir: dir.slice(-12), color: colorFmt, sun: sunFmt, tier, pages: pages.length, pagesIn: pages.filter(m => m.visible).length, MB: +(bytesOn / 1048576).toFixed(1), queue: line.length }), uniforms: shared };
  all.full = ready.then(() => full); return all;
}
export { createWorld };
