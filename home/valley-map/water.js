/* 圓形水面開口（2026-12-24，山谷地圖這裡只用打開的那一邊，另一張照片可以不給）：首頁換頁的那一圈水面，改成跟著捲動開合，往前、往回、停在半路都可以。
   enter(t)　0＝整片水底（首頁第一幕）→ 1＝只剩地形　　leave(t)　0＝只剩地形 → 1＝整片海
   t 直接給捲動的比例就好，起步慢、中段快、落點輕已經做在裡面（和首頁同一條曲線），外面不要再加一次。
   邊緣的顆粒、水紋、陽光閃點和數字照首頁 page-turn.js；只有最細的顆粒改成平滑的，因為這裡會停在半路，小方塊看得出來。
   點章節會讓 t 一格就從 0 跳到 1：這時自己用首頁的速度把水面打開，不會硬切；兩片水同時要換，先收完一片再開另一片。 */

const T = {
  rate: 1 / 950,        /* 每毫秒最多開多少（跳章節時的速度，一般捲動不會碰到）*/
  gap: 1000 / 30 - 4,   /* 沒有在捲動時，一秒最多畫 30 格 */
  dpr: 1.25, area: 2.2e6
};

const VS = `#version 300 es
out vec2 v; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); v=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;

const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 C;
uniform sampler2D pic; uniform vec2 hole; uniform vec3 crop; /* 照片比例、放大、上下 */
uniform float aspect,ap,o,clock,rev,born,full,life;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y); }
/* 陽光在小波浪上的閃點：斜斜的細條，和幾個比較圓的 */
float spark(vec2 q,float t,vec2 sc,float s){ q=mat2(.819,.574,-.574,.819)*q; vec2 g=q*sc; g.x+=g.y*.3; vec2 i=floor(g); float h=hash(i+s);
  vec2 d=(fract(g)-.5-(vec2(hash(i+s+3.1),hash(i+s+7.7))-.5)*.5)/vec2(.17,.19+.14*h); return exp(-dot(d,d))*pow(max(0.,sin(t*(1.7+2.6*h)+h*41.)),3.)*step(.42,h); }
float blob(vec2 q,float t,vec2 sc,float s){ vec2 g=q*sc,i=floor(g); float h=hash(i+s);
  vec2 d=(fract(g)-.5-(vec2(hash(i+s+2.3),hash(i+s+5.9))-.5)*.45)/vec2(.11,.15); return exp(-dot(d,d))*pow(max(0.,sin(t*(1.2+1.8*h)+h*23.)),3.)*step(.7,h); }

/* 照片鋪滿畫面；超出邊界就鏡射，不會拉出條紋 */
vec2 fit(vec2 u){ vec2 p=u-.5; p*=aspect>crop.x?vec2(1.,crop.x/aspect):vec2(aspect/crop.x,1.); return p*crop.y+vec2(.5,.5+crop.z); }
vec3 tap(vec2 p){ p=1.-abs(1.-abs(p)); return texture(pic,vec2(p.x,1.-p.y)).rgb; }

/* 水底。水面：有遠近的波從遠處往鏡頭走，照片跟著彎一點點，永遠是清楚的；光束：原本就有的那幾道輕輕明暗；沙地：光紋微晃；再加幾顆慢慢往上飄的小點 */
float specks(vec2 p){ float s=0.; for(int i=0;i<2;i++){ float f=float(i); vec2 g=p*vec2(crop.x,1.)*(7.+f*5.)+vec2(sin(clock*.13+f*2.1+p.y*3.)*.22+f*4.7,-clock*(.085+f*.05)),c=floor(g); float h=hash(c+f*31.);
  float r=length(fract(g)-.2-.6*vec2(hash(c+2.7),hash(c+6.1)))/(.010+.024*fract(h*7.3)); s+=smoothstep(1.,.1,r)*step(.62,h)*(.10+.22*fract(h*3.1)); } return s; }
vec3 under(vec2 p){
  if(life<=0.) return tap(p);
  float h=p.y-.61,bed=smoothstep(.26,.06,p.y),k,tw; vec2 q;
  if(h>0.){ float z=1./(h+.055); q=vec2((p.x-.42)*z*1.5,z*1.1)+vec2(clock*.10,clock*.26); k=(.0014+.030*h)*smoothstep(0.,.08,h); tw=.46*smoothstep(.02,.16,h); }
  else { q=p*vec2(13.,34.)+vec2(clock*.30,clock*.17); k=(.0010+.0018*bed)*smoothstep(0.,-.10,h); tw=.6*bed; }
  vec2 n=vec2(vnoise(q),vnoise(q*1.13+vec2(9.7-clock*.21,4.1)))-.5; vec3 c=tap(p+n*vec2(1.,.62)*k*life); float m=n.x*tw*life*smoothstep(.30,.75,c.g); c*=1.+min(m,m*(1.12-c.g));
  vec2 e=(p-vec2(.2275,1.088))*vec2(crop.x,1.); float an=atan(e.x,-e.y),ray=smoothstep(.14,.30,an)*smoothstep(1.12,.86,an)*smoothstep(.03,.30,p.y)*smoothstep(.76,.60,p.y);
  c*=1.+(vnoise(vec2(an*12.+clock*.11,clock*.17))-.5)*.36*ray*life; return c+vec3(.62,.80,.86)*specks(p)*life;
}
/* 俯視的海：雲很慢地飄；再調成首頁換頁那片深藍 */
vec3 above(vec2 p){ vec2 w=vec2(vnoise(p*2.7+vec2(clock*.052,3.)),vnoise(p*2.7+vec2(8.,clock*.061)))-.5; return tap(p+(w*.014+vec2(sin(clock*.083),cos(clock*.067))*.011)*life); }
vec3 deep(vec3 c){ vec2 q=(v-vec2(.5,.52))/vec2(.62,.66); c=pow(c,vec3(1.66,1.50,1.42))*vec3(.74,.92,.98);
  return mix(c,vec3(.010,.040,.075),.42*smoothstep(1.15,0.,length(q))+.30*smoothstep(.78,1.,v.y)+.22*smoothstep(.24,0.,v.y)); }
vec3 raw(vec2 u){ return rev>.5?under(fit(u)):above(fit(u)); }
vec3 tint(vec3 c){ return rev>.5?c:deep(c); }

void main(){
  float dither=(hash(gl_FragCoord.xy*.37)-.5)/255.;
  if(full>.5){ C=vec4(tint(raw(v))+dither,1.); return; }
  vec2 asp=vec2(aspect,1.),q=(v-.5)*asp,qc=q-hole,cu=.5+hole/asp,wn=vec2(0.);
  float r=length(qc),live=1.-smoothstep(.88,1.,o),fw=mix(.03,.06,o),ang=atan(qc.y,qc.x+1e-6),cr=.5,grit=.5,L=0.;
  float n=.5*sin(ang*2.+clock*.31)+.3*sin(ang*3.-clock*.23+1.3)+.2*sin(ang*5.+clock*.41+2.1),ring=sin(r*80.-clock*2.6);
  float d=(ap-r*(1.+.07*n)-.006*ring*live)/fw,band=exp(-abs(d)/1.6)*live*born; bool near=abs(d)<9.;
  if(!near&&(d>0.)==(rev>.5)){ C=vec4(0.); return; } /* 離邊緣夠遠的地形：完全不用算 */
  if(near){
    cr=vnoise(q*vec2(22.,14.)+vec2(clock*.2,-clock*.3))*.6+vnoise(q*vec2(55.,34.)-vec2(clock*.45,clock*.15))*.4;
    wn=vec2(vnoise(q*28.+vec2(clock*.35,0.)),vnoise(q*28.+vec2(4.7,clock*.3)))-.5;
    grit=vnoise(q*38.+vec2(0.,clock*.5))*.65+vnoise(q*120.-vec2(clock*.4,0.))*.35+(vnoise(q*260.)-.5)*.17;
  }
  vec2 fe=abs(v-.5); float bulge=mix(.22,0.,o)*smoothstep(0.,.15,.5-max(fe.x,fe.y)),z=sqrt(max(.06,1.-r*r/max(.0004,ap*ap)));
  vec2 u=rev>.5?v+(qc/max(r,.001))*ring*.006*band/asp+wn*.016*band/asp:cu+(v-cu)*(1.+bulge*(2./(1.+z)-1.))+wn*.012*band/asp;
  vec3 c=raw(u); float glint=smoothstep(.42,.9,dot(c,vec3(.24,.57,.19))),calm=rev>.5?1.-glint:1.; /* 水底照片的水面本來就很亮：那裡的邊緣收柔、不再加白，不然像撕開的白紙 */
  float inner=smoothstep(0.,1.,d+(grit-.5)*(.45+.65*calm)+glint*(rev>.5?-.6:.6)+(cr-.5)*.5),side=rev>.5?1.-inner:inner,land=1.-side;
  if(near){
    float edge=inner*(1.-inner)*4.,crest=smoothstep(.44,.72,cr+.22*max(0.,ring)*band),zone=band*(.25+.75*side)+edge*.9;
    float sp=(spark(q,clock,vec2(150.,50.),0.)+.75*spark(q,clock*1.27,vec2(235.,78.),17.)+.6*blob(q,clock*.9,vec2(70.,46.),29.))*crest*zone;
    L=(sp*2.+smoothstep(.42,.82,cr)*band*.13+edge*smoothstep(.6,.85,cr)*(.08+.24*calm)+glint*glint*edge*(rev>.5?.06:.6)+max(0.,ring)*band*(1.-inner)*.08)*born;
  }
  float a=clamp(side+(L+band*land*.2)*land,0.,1.);
  C=vec4(min((tint(c)+dither)*side+vec3(.80,.90,1.)*L+vec3(.03,.13,.23)*band*land*land*.2,a*(rev>.5?vec3(.93,.985,1.):vec3(1.))),a); /* 水底的最亮處帶一點青，不然在水光旁邊看起來偏粉 */
}`;
const NAMES = ["hole", "crop", "aspect", "ap", "o", "clock", "rev", "born", "full", "life"];

export function createWaterEdge({ host = document.body, entryPicture, exitPicture, zIndex = 1, x = .5, y = .5 } = {}) {
  const doc = document, less = matchMedia("(prefers-reduced-motion: reduce)"), warn = e => console.warn("water-edge:", e?.message || e), wait = ms => new Promise(r => setTimeout(r, ms));
  /* 兩片水。want、cur＝水佔多少（0 只有地形、1 整片是水）：want 是外面要的，cur 是畫出來的 */
  const side = (url, rev, crop, rgb, css = "") => ({ url, rev, crop, rgb, css, want: 0, cur: 0, tex: null, blob: null, img: null });
  const E = side(entryPicture, 1, [16 / 9, .985, 0], [72, 101, 123]), L = side(exitPicture, 0, [16 / 9, .90, .016], [34, 60, 84], ";transform:scale(1.111) translateY(1.6%);filter:brightness(.62) contrast(1.16) saturate(1.45)");
  const at = { x, y }, box = { w: 1, h: 1, dpr: 1 };
  let gl = null, U = null, bound = null, on = null; /* on＝現在畫面上的那一片 */
  let begun = false, alive = false, dead = false, shown = false, plainly = false, dirty = false, redo = false, queued = false, raf = 0, anim = null, heard = -1e9, snap = 0, since = 0, late = false, movedAt = -1e9, drawnAt = -1e9, frame = -1;

  const el = doc.createElement("div"), cv = doc.createElement("canvas"), root = el.attachShadow({ mode: "open" }); el.setAttribute("aria-hidden", "true"); el.dataset.waterEdge = "";
  el.style.cssText = `position:fixed;left:0;right:0;top:0;bottom:0;height:100lvh;z-index:${zIndex};pointer-events:none;visibility:hidden;overflow:hidden;contain:strict`;
  cv.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%"; cv.width = cv.height = 1; root.append(cv); host.append(el);

  /* ---------- 準備：著色器、兩張照片 ---------- */
  async function build() {
    const p = gl.createProgram(), sh = [VS, FS].map((s, i) => { const k = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(k, s); gl.compileShader(k); gl.attachShader(p, k); return k; }); gl.linkProgram(p);
    const later = gl.getExtension("KHR_parallel_shader_compile"); while (later && !gl.isContextLost() && !gl.getProgramParameter(p, later.COMPLETION_STATUS_KHR)) await wait(12);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("shader: " + gl.getProgramInfoLog(p) + sh.map(k => gl.getShaderInfoLog(k)).join(""));
    sh.forEach(k => gl.deleteShader(k)); gl.useProgram(p); U = Object.fromEntries(NAMES.map(k => [k, gl.getUniformLocation(p, k)])); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); bound = null;
  }
  async function load(s) {
    let im; try { if (!s.blob) { const r = await fetch(s.url); if (!r.ok) throw new Error(s.url + " " + r.status); s.blob = await r.blob(); } im = await createImageBitmap(s.blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" }); }
    catch (e) { warn(e); im = new ImageData(new Uint8ClampedArray([...s.rgb, 255]), 1, 1); } /* 照片沒來：用那片水的顏色，開口照樣能動 */
    if (dead || gl.isContextLost()) return; const D = gl.TEXTURE_2D, t = gl.createTexture(); gl.bindTexture(D, t); bound = null;
    gl.texImage2D(D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(D); gl.texParameteri(D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (im.width > 1) s.crop[0] = im.width / im.height; im.close?.(); s.tex = t; if (alive) touch(true);
  }
  async function start() {
    await build(); const second = exitPicture ? load(L) : null; await load(E); if (second) await Promise.race([second, wait(2500)]); if (dead || gl.isContextLost()) throw new Error("context lost");
    size(); for (const s of [E, L]) if (s.tex) paint(s, .5); clear(); alive = true; /* 先在看不到的地方各畫一次，捲到的時候才不會頓 */
  }

  /* ---------- 大小：只在視窗改變時量一次 ---------- */
  function measure(w = el.clientWidth, h = el.clientHeight) { if (!w || !h || w === box.w && h === box.h) return; box.w = w; box.h = h; size(); touch(true); }
  function size() {
    box.dpr = window.devicePixelRatio || 1; const k = Math.min(box.dpr, T.dpr, Math.sqrt(T.area / (box.w * box.h))), w = Math.max(1, Math.round(box.w * k)), h = Math.max(1, Math.round(box.h * k));
    if (gl && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
  }

  /* ---------- 畫一格 ---------- */
  function paint(s, c) {
    if (bound !== s) { bound = s; gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.uniform1f(U.rev, s.rev); }
    const a = box.w / box.h, t = s.rev ? 1 - c : c, far = Math.hypot((Math.abs(at.x - .5) + .5) * a, Math.abs(at.y - .5) + .5), k = t - .1035 * Math.sin(2 * Math.PI * t); /* 首頁 page-turn.js 的 open() */
    gl.uniform2f(U.hole, (at.x - .5) * a, .5 - at.y); gl.uniform3f(U.crop, ...s.crop); gl.uniform1f(U.aspect, a); gl.uniform1f(U.full, c >= 1 ? 1 : 0); gl.uniform1f(U.o, Math.min(k, .9999)); gl.uniform1f(U.ap, -.03 + (far * 1.07 + .19) * k);
    gl.uniform1f(U.born, Math.min(1, t * 10)); gl.uniform1f(U.life, less.matches ? 0 : 1); gl.uniform1f(U.clock, (performance.now() - since) / 1e3); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const clear = () => { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }, show = v => { if (v !== shown) { shown = v; el.style.visibility = v ? "visible" : "hidden"; } };

  /* ---------- 不開洞的兩種情形 ----------
     減少動態：過一半時 0.24 秒淡入淡出。沒有 WebGL2、或繪圖環境被系統收走：照片跟著 t 直接淡 */
  function picture(s) {
    for (const k of [E, L]) if (k.img || k === s) { if (!k.img) { k.img = new Image; k.img.alt = ""; k.img.src = k.url; k.img.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover" + k.css; root.append(k.img); } k.img.style.display = k === s ? "" : "none"; }
    cv.style.display = s ? "none" : ""; el.style.background = s ? `rgb(${s.rgb})` : "";
  }
  function fade(first) {
    const soft = less.matches, line = soft ? .5 : 0, s = L.want > line ? L : E.want > line ? E : null, to = s ? soft ? 1 : s.want * s.want * (3 - 2 * s.want) : 0; E.cur = E.want; L.cur = L.want; plainly = true;
    if (s && (s !== on || redo)) { on = s; if (alive && s.tex) { picture(null); paint(s, 1); } else picture(s); } redo = false;
    if (!soft || first) { anim?.cancel(); anim = null; el.style.opacity = to; show(!!s); if (!s) on = null; return; }
    if (+el.style.opacity === to && (shown || !to)) return; const from = shown ? +getComputedStyle(el).opacity : 0; anim?.cancel(); el.style.opacity = to; show(true); anim = el.animate([{ opacity: from }, { opacity: to }], { duration: 240 }); anim.onfinish = () => { anim = null; if (!to) { on = null; show(false); } };
  }

  /* ---------- 什麼時候畫 ---------- */
  function advance(f) { /* 畫面上那一片往 want 走；收完了才輪到另一片 */
    for (let i = 0; i < 2; i++) {
      on ||= L.want > 0 ? L : E.want > 0 ? E : null; if (!on || !on.tex) return false;
      const d = on.want - on.cur, max = Math.min(34, f - movedAt) * T.rate; if (d) { movedAt = f; on.cur = Math.abs(d) <= max ? on.want : on.cur + Math.sign(d) * max; dirty = true; }
      if (on.cur > 0 || on.want > 0) return true; on = null;
    } return false;
  }
  function run(f) {
    if (!begun || dead) return; const first = frame < 0 && !shown && drawnAt < 0;
    if (less.matches || !alive) { if (dirty) { dirty = false; frame = drawnAt = f; fade(first); } return; }
    if (plainly) { plainly = false; anim?.cancel(); anim = null; el.style.opacity = ""; picture(null); dirty = true; }
    if (!advance(f)) { if (shown) { clear(); show(false); } dirty = late = false; return; } /* 只剩地形：藏起來，也不再排下一格 */
    if (!on.cur) { if (shown) { clear(); show(false); } }
    else if (dirty || f - drawnAt >= T.gap && f - movedAt > 60) { /* 外面每格都在動 t 的時候，由那一次來畫 */
      if (window.devicePixelRatio !== box.dpr) size(); if (!shown) since = performance.now() - 2e4; paint(on, on.cur); drawnAt = frame = f; dirty = redo = false; show(true);
      if (late) { late = false; anim = el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: "ease-out" }); anim.onfinish = () => { anim = null; }; } /* 照片很晚才到：淡進來，不要突然蓋上 */
    }
    ask();
  }
  const clockOf = () => { const t = doc.timeline?.currentTime; return t == null ? performance.now() : +t; }, now = () => { const f = clockOf(); f === frame ? ask() : run(f); }, ask = () => { raf ||= requestAnimationFrame(() => { raf = 0; now(); }); };
  /* 同一格裡 center、enter、leave 都設定完才畫：一格只畫一次，和地形同一格出現 */
  function touch(force) { dirty = true; if (force) { redo = true; frame = -1; } if (!queued) { queued = true; queueMicrotask(() => { queued = false; now(); }); } }
  function put(s, c) {
    if (c !== c) return; c = Math.min(1, Math.max(0, c)); const t = performance.now(); if (t - heard > 250) snap = t + 12; heard = t; /* 有一陣子沒叫了（剛開頁、截圖）：直接到位 */
    if (t < snap && s.cur !== c) { s.cur = c; if (on && !on.cur) on = null; } else if (s.want === c) return; s.want = c; touch();
  }

  const lost = e => { e.preventDefault(); alive = false; U = bound = E.tex = L.tex = null; touch(true); }, back = () => start().then(() => touch(true)).catch(warn), again = () => touch(true), seen = new ResizeObserver(r => measure(r[0].contentRect.width, r[0].contentRect.height));
  cv.addEventListener("webglcontextlost", lost); cv.addEventListener("webglcontextrestored", back); less.addEventListener?.("change", again); measure(); seen.observe(el);
  const ready = (async () => {
    try { gl = cv.getContext("webgl2", { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" }); if (!gl) throw new Error("no WebGL2, plain fade"); await start(); }
    catch (e) { warn(e); alive = false; picture(E); await E.img.decode().catch(() => { }); }
    late = heard > 0; begun = true; touch(true);
  })();

  return {
    ready,
    enter(t) { put(E, 1 - t); },
    leave(t) { put(L, +t); },
    center(px, py) { const nx = Math.min(1, Math.max(0, px / box.w)), ny = Math.min(1, Math.max(0, py / box.h)); if (!(Math.abs(nx - at.x) + Math.abs(ny - at.y) > 2e-4)) return; at.x = nx; at.y = ny; if (on) touch(); },
    resize() { measure(); },
    dispose() { dead = true; cancelAnimationFrame(raf); anim?.cancel(); seen.disconnect(); less.removeEventListener?.("change", again); cv.removeEventListener("webglcontextlost", lost); gl?.getExtension("WEBGL_lose_context")?.loseContext(); el.remove(); },
    get active() { return shown; },                           /* 畫面上看得到水 */
    get covered() { return shown && !anim && !!on && on.cur >= 1; }    /* 整個畫面都是水：底下的地形可以先不畫 */
  };
}
